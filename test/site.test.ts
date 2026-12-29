import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { site } from '../server/site.ts'

test('serves cached, compressed JS and fresh invite HTML without exposing other files', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'teamplays-site-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const path = '/assets/index-X1234567.js'
  const text = '// sample bundle\n'.repeat(200)
  mkdirSync(join(root, 'assets'))
  writeFileSync(join(root, 'index.html'), '<main>Games</main>')
  writeFileSync(join(root, path), text)
  writeFileSync(join(root, 'private.txt'), 'unpublished')
  const server = createServer(site(root))
  t.after(() => server.close())
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
  const html = await fetch(url + '/?join=123456')
  assert.equal(html.headers.get('cache-control'), 'no-store')
  assert.equal(await html.text(), '<main>Games</main>')
  const js = await fetch(url + path, { headers: { 'Accept-Encoding': 'br, gzip' } })
  assert.equal(js.headers.get('content-encoding'), 'gzip')
  assert.match(js.headers.get('cache-control')!, /immutable/)
  assert.equal(js.headers.get('vary'), 'Accept-Encoding')
  assert.ok(Number(js.headers.get('content-length')) < text.length)
  assert.equal(await js.text(), text)
  const identity = await fetch(url + path, { headers: { 'Accept-Encoding': 'gzip;q=0, identity' } })
  assert.equal(identity.headers.get('content-encoding'), null)
  assert.equal(await identity.text(), text)
  assert.equal((await fetch(url + '/private.txt')).status, 404)
})
