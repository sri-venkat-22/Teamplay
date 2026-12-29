import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { play } from '../hosting/rooms.ts'
import { d1Rooms, type Database } from '../hosting/d1.ts'
import { games, type GameId, type Packet } from '../shared/model.ts'

function setup() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('../drizzle/0001_rooms.sql', import.meta.url), 'utf8'))
  // Exercise the Worker queries using a temporary SQLite database.
  const database: Database = {
    prepare(sql) {
      const query = db.prepare(sql)
      let args: (string | number)[] = []
      return {
        bind(...values) {
          args = values
          return this
        },
        async first() {
          return (query.get(...args) as { revision: number; body: string } | undefined) ?? null
        },
        async run() {
          return { meta: { changes: Number(query.run(...args).changes) } }
        },
      }
    },
  }
  const request = async (body: Parameters<typeof play>[2]) => {
    const response = await play(d1Rooms(database), 'https://example.org', body)
    assert.equal(response.status, 200)
    return (await response.json()) as Packet
  }
  const visit = async (body: Parameters<typeof play>[2]) => {
    const reply = await request(body)
    assert.ok('state' in reply, JSON.stringify(reply))
    return reply
  }
  return { db, visit, request }
}

test('Hosted rooms retain private choices, merge simultaneous moves and revoke removed seats', async (t) => {
  const { db, visit, request } = setup()
  t.after(() => db.close())
  const host = await visit({
    action: 'create',
    game: 'poll',
    mode: 'quick',
    profile: { name: 'Host', avatar: 1 },
  })
  const { code } = host.ticket!
  assert.equal(host.state.invite, 'https://example.org/?join=' + code)
  const other = await visit({ action: 'join', code, profile: { name: 'Second', avatar: 2 } })
  assert.ok(!JSON.stringify(other).includes(host.ticket!.token))
  const start = await visit({ action: 'start', ...host.ticket!, turn: 0 })
  const seats = [host.ticket!, other.ticket!]
  await Promise.all(
    seats.map((ticket, value) =>
      visit({ ...ticket, action: 'choose', value, lock: true, turn: start.state.turn }),
    ),
  )
  const resumed = await visit({ ...other.ticket!, action: 'resume' })
  assert.equal(resumed.state.phase, 'second')
  assert.equal(resumed.state.me?.first, 1)
  assert.equal(resumed.state.play.percent, undefined)
  const lobby = await visit({ action: 'reset', ...host.ticket!, turn: resumed.state.turn })
  await visit({ action: 'remove', ...host.ticket!, turn: lobby.state.turn, name: 'Second' })
  const removed = await request({ action: 'resume', ...other.ticket! })
  assert.ok('error' in removed && removed.fatal)
})

for (const game of Object.keys(games) as GameId[]) {
  test(game + ' practice keeps scores and advances across separate hosted requests', async (t) => {
    const { db, visit, request } = setup()
    t.after(() => db.close())
    const first = await visit({ action: 'create', mode: 'practice', game, profile: null })
    const ticket = first.ticket!
    let current = first.state
    for (let i = 0; i < 3; i++) {
      const value = game === 'sync' ? [0, 1] : game === 'pitch' || game === 'emoji' ? [0, 1, 2] : 0
      const second = await visit({ ...ticket, action: 'choose', value, lock: true, turn: current.turn })
      assert.equal(second.state.phase, 'second')
      const result = await visit({
        ...ticket,
        action: 'choose',
        value: game === 'meeting' ? [0, 1, 2] : 0,
        lock: true,
        turn: second.state.turn,
      })
      assert.equal(result.state.phase, 'result')
      if (game === 'pitch')
        assert.equal(
          result.state.standings.reduce((n, p) => n + p.gain, 0),
          5,
        )
      current = (await visit({ ...ticket, action: 'next', turn: result.state.turn })).state
    }
    assert.equal(current.phase, 'done')
    assert.deepEqual(await request({ ...ticket, action: 'leave', turn: current.turn }), { left: true })
    assert.ok('error' in (await request({ ...ticket, action: 'resume' })))
  })
}
