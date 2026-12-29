import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { Server } from 'node:http'
import { createRequire } from 'node:module'
import type { AddressInfo } from 'node:net'
import { test } from 'node:test'
import { CreateTableCommand, DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { dynamoRooms } from '../hosting/aws/dynamo.ts'
import { handlePlay } from '../hosting/http.ts'
import type { Ticket } from '../shared/model.ts'

const dynalite = createRequire(import.meta.url)('dynalite') as (options: {
  createTableMs: number
}) => Server

test('DynamoDB room lifecycle, conditional writes and parallel play', async (t) => {
  const server = dynalite({ createTableMs: 0 }).listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const client = new DynamoDBClient({
    endpoint: 'http://127.0.0.1:' + (server.address() as AddressInfo).port,
    region: 'ap-south-1',
    credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
  })
  t.after(() => client.destroy())
  const TableName = 'rooms'
  await client.send(
    new CreateTableCommand({
      TableName,
      KeySchema: [{ AttributeName: 'code', KeyType: 'HASH' }],
      AttributeDefinitions: [{ AttributeName: 'code', AttributeType: 'S' }],
      ProvisionedThroughput: { ReadCapacityUnits: 10, WriteCapacityUnits: 10 },
    }),
  )
  const store = dynamoRooms(TableName, client)
  const now = Date.now()
  const expires = now + 60000
  const code = '123456'
  assert.equal(await store.save(code, 0, 'old', now - 2000), true)
  assert.equal(await store.read(code, now), null)
  assert.equal(await store.save(code, 0, 'new 🔔', expires), true)
  assert.equal(await store.save(code, 0, 'duplicate', expires), false)
  assert.deepEqual(await store.read(code, now), { revision: 1, body: 'new 🔔' })
  assert.equal(await store.save(code, 1, 'updated', expires), true)
  assert.equal(await store.save(code, 1, 'stale', expires), false)
  assert.equal(await store.remove(code, 1), false)
  assert.equal(await store.read(code, expires + 1000), null)
  assert.equal(await store.remove(code, 2), true)

  const origin = 'https://example.org'
  const request = (message: object, from = origin) =>
    handlePlay(
      new Request(origin + '/play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: from },
        body: JSON.stringify(message),
      }),
      store,
    )
  assert.equal((await request({}, 'https://elsewhere.example')).status, 403)
  const visit = async (message: object) => {
    const res = await request(message)
    assert.equal(res.status, 200)
    const packet = await res.json()
    assert.ok(packet.state)
    return packet
  }
  const host = await visit({
    action: 'create',
    game: 'poll',
    mode: 'quick',
    profile: { name: 'Host', avatar: 0 },
  })
  const guest = await visit({
    action: 'join',
    code: host.ticket.code,
    profile: { name: 'Guest', avatar: 1 },
  })
  const start = await visit({ ...host.ticket, action: 'start', turn: 0 })
  const choose = (ticket: Ticket, value: number) =>
    visit({ ...ticket, action: 'choose', turn: start.state.turn, value, lock: true })
  await Promise.all([choose(host.ticket, 0), choose(guest.ticket, 1)])
  const resumed = await visit({ ...guest.ticket, action: 'resume' })
  assert.equal(resumed.state.phase, 'second')
  assert.equal(resumed.state.me.first, 1)
  assert.ok(!JSON.stringify(resumed).includes(host.ticket.token))
})

test('Lambda accepts game requests from this distribution and the direct URL only', async (t) => {
  const { handler } = await import('../hosting/aws/index.ts')
  const domainName = 'example.lambda-url.ap-south-1.on.aws'
  const site = 'https://dexample.cloudfront.net'
  const previous = process.env.TEAMPLAY_SITE_ORIGIN
  t.after(() => {
    if (previous === undefined) delete process.env.TEAMPLAY_SITE_ORIGIN
    else process.env.TEAMPLAY_SITE_ORIGIN = previous
  })
  process.env.TEAMPLAY_SITE_ORIGIN = site
  const request = (origin: string, method: string) =>
    handler({
      rawPath: '/play',
      headers: { origin, 'content-type': 'application/json', 'access-control-request-method': 'POST' },
      requestContext: { domainName, http: { method } },
      // Invalid JSON verifies that origin checks ran first, without calling DynamoDB.
      body: '{',
    })
  const options = await request(site, 'OPTIONS')
  assert.equal(options.statusCode, 204)
  const headers = (response: typeof options) => new Headers(response.headers)
  assert.equal(headers(options).get('Access-Control-Allow-Origin'), site)
  const post = await request(site, 'POST')
  assert.equal(post.statusCode, 400)
  assert.equal(headers(post).get('Access-Control-Allow-Origin'), site)
  assert.equal((await request('https://' + domainName, 'POST')).statusCode, 400)
  for (const method of ['OPTIONS', 'POST']) {
    const other = await request('https://different.cloudfront.net', method)
    assert.equal(other.statusCode, 403)
    assert.equal(headers(other).get('Access-Control-Allow-Origin'), null)
  }
})
