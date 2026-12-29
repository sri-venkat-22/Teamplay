import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Room, splitTables } from '../server/room.ts'
import { Player } from '../server/games.ts'
import { games, seats } from '../shared/model.ts'
import type { Choice, GameId, Mode } from '../shared/model.ts'

function setup(game: GameId, n = 5, mode: Mode = 'quick') {
  const r = new Room('123456', game, mode, null)
  const keys = Array.from({ length: n }, (_, i) => r.join({ name: 'Guest ' + i, avatar: i % 12 }))
  r.act(r.host, { action: 'start', turn: r.turn })
  const order = (i: number, value: Choice, pass = false, lock = true) =>
    r.act(keys[i], { action: 'choose', value, pass, lock, turn: r.turn })
  return { r, keys, order }
}
test('Host permissions, name validation, room limits and offline lobbies', () => {
  const r = new Room('345678', 'lunch', 'quick', { name: 'Host', avatar: 3 })
  assert.throws(() => r.join({ name: 'host', avatar: 1 }))
  assert.throws(() => r.join({ name: '<bad>', avatar: 1 }))
  assert.throws(() => r.start())
  const guest = r.join({ name: 'Chris', avatar: 2 })
  assert.throws(() => r.act(guest, { turn: 0, action: 'start' }))
  for (let i = 0; i < 8; i++) r.join({ name: 'Player ' + i, avatar: 0 })
  assert.throws(() => r.join({ name: 'Too many', avatar: 3 }))
  r.players.get(guest)!.online = false
  assert.throws(() => r.start())
  r.act(r.host, { turn: 0, action: 'remove', name: 'Chris' })
  r.start()
  assert.equal(r.tables[0].length, 9)
  assert.throws(() => r.join({ name: 'Late', avatar: 1 }))
})
test('Lunch Rush hides orders, freezes counts and spends passes only at scoring', () => {
  const { r, order, keys } = setup('lunch')
  order(0, 0)
  assert.throws(() => order(0, 2))
  assert.deepEqual(r.view(keys[1]).play, {})
  assert.deepEqual(r.view(r.host).play, {})
  ;[0, 1, 1, 2].forEach((x, i) => order(i + 1, x))
  assert.equal(r.phase, 'second')
  order(0, 0, true)
  order(4, 1)
  assert.deepEqual(r.view(keys[3]).play, { lines: [2, 2, 1] })
  assert.ok(!JSON.stringify(r.view(keys[3])).includes(keys[1]))
  assert.throws(() => r.act(keys[1], { action: 'choose', value: 2, turn: r.turn - 1 }))
  order(1, 0)
  order(2, 1)
  order(3, 1)
  assert.deepEqual(
    keys.map((k) => r.view(k).me?.score),
    [5, 0, 0, 0, 0],
  )
  assert.equal(r.view(keys[0]).me?.passes, 1)
  assert.deepEqual(seats(10), [2, 5, Infinity])
  r.advance()
  r.advance()
  order(0, 0, true)
  r.advance()
  r.advance()
  r.advance()
  assert.throws(() => order(0, 0, true))
})
test('Poll preferences remain private, missed predictions score zero', () => {
  const { r, order, keys } = setup('poll')
  ;[0, 1, 0, 0, 1].forEach((v, i) => order(i, v))
  assert.equal(r.view(keys[4]).play.percent, undefined)
  assert.throws(() => order(0, 101))
  order(0, 65)
  order(1, 60)
  order(2, 0)
  order(3, 100)
  r.advance()
  assert.deepEqual(
    keys.map((k) => r.view(k).me?.score),
    [95, 100, 40, 60, 0],
  )
  assert.equal(r.view(keys[1]).play.percent, 60)
  assert.ok(!JSON.stringify(r.view(r.host)).includes('first'))
})
test('Emoji messages lose exactly one symbol, then award both players', () => {
  const { r, order, keys } = setup('emoji', 2)
  assert.throws(() => order(0, [1, 1, 2]))
  assert.throws(() => order(0, [1, 2]))
  order(0, [0, 1, 2])
  order(1, [3, 4, 5])
  const views = keys.map((k) => r.view(k).play)
  assert.equal(views[0].clue?.length, 2)
  assert.ok(views[0].clue?.every((i) => [3, 4, 5].includes(i)))
  assert.equal(views[0].answer, undefined)
  for (let i = 0; i < 2; i++) order(i, views[i].options!.indexOf(views[1 - i].mission!))
  assert.deepEqual(
    keys.map((k) => r.view(k).me?.score),
    [5, 5],
  )
})
test('Balanced knockout tables for 2 through 100 players', () => {
  for (let n = 2; n <= 100; n++) {
    const players = Array.from({ length: n }, (_, i) => new Player({ name: String(i), avatar: 0 }))
    const tables = splitTables([...players], true)
    const sizes = tables.map((t) => t.length)
    assert.ok(Math.min(...sizes) >= 2 && Math.max(...sizes) <= 5)
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1)
    assert.equal(new Set(tables.flat()).size, n)
  }
})
test('In Sync hides answers until reveal and scores the guess and both matches', () => {
  const { r, order, keys } = setup('sync', 2)
  assert.throws(() => order(0, [0, 0]))
  assert.throws(() => order(0, [0, 6]))
  assert.throws(() => order(0, [1]))
  assert.throws(() => order(0, [0, 1, 2]))
  order(0, [0, 2])
  assert.deepEqual(r.view(keys[1]).play, { sync: { prompt: r.question } })
  order(1, [0, 2])
  const { hint, options, partner, reveal } = r.view(keys[0]).play.sync!
  assert.equal(reveal, undefined)
  assert.deepEqual(r.view(r.host).play, {})
  assert.deepEqual(partner, { name: 'Guest 1', avatar: 1 })
  assert.ok([0, 2].includes(hint!))
  assert.equal(new Set([hint, ...options!]).size, 4)
  assert.throws(() => order(0, 3))
  order(0, options!.indexOf(2 - hint!))
  order(
    1,
    r.view(keys[1]).play.sync!.options!.findIndex((i) => i !== 2 && i !== 0),
  )
  const result = r.view(keys[0]).play.sync!.reveal!
  assert.equal(result.hidden, 2 - hint!)
  assert.deepEqual(result.shared, [0, 2])
  assert.equal(result.favourite?.votes, 2)
  assert.deepEqual(
    keys.map((k) => r.view(k).me?.score),
    [5, 2],
  )
})
test('In Sync rotates partners and never attributes a missing pair to a player', () => {
  const { r, order, keys } = setup('sync', 5)
  const partners = new Set<string>()
  for (let round = 0; round < 4; round++) {
    keys.forEach((_, i) => order(i, [0, 1]))
    partners.add(r.view(keys[0]).play.sync!.partner!.name)
    r.advance()
    r.advance()
  }
  assert.equal(partners.size, 4)
  assert.ok(!partners.has('Guest 0'))
  order(0, [0, 1])
  order(1, [2], false, false)
  r.advance()
  const play = r.view(keys[0]).play.sync!
  assert.equal(play.partner, undefined)
  assert.equal(play.options?.length, 3)
  r.advance()
  assert.deepEqual(r.view(keys[0]).play.sync!.reveal!.shared, [])
  assert.equal(r.view(keys[0]).me!.gain, 0)
})
test('In Sync keeps a personal conversation starter only for the finished match', () => {
  const { r, order, keys } = setup('sync', 2)
  const firstPrompt = r.question
  for (let i = 0; i < 8; i++) {
    order(0, [1, 3])
    order(1, i ? [2, 3] : [3, 1])
    order(0, 0)
    order(1, 0)
    assert.equal(r.view(keys[0]).me?.icebreaker, undefined)
    r.advance()
  }
  assert.deepEqual(r.view(keys[0]).me?.icebreaker, {
    prompt: firstPrompt,
    partner: { name: 'Guest 1', avatar: 1 },
    shared: [1, 3],
  })
  assert.ok(!JSON.stringify(r.view(r.host)).includes('icebreaker'))
  r.reset()
  assert.equal(r.players.get(keys[0])!.icebreaker, undefined)
})
function firstPick(game: GameId) {
  if (game === 'sync') return [0, 1]
  return game === 'emoji' || game === 'pitch' ? [0, 1, 2] : 0
}
function finalPick(game: GameId) {
  if (game === 'meeting') return [0, 1, 2]
  if (game === 'poll') return 100
  return game === 'lunch' ? 2 : 0
}
for (const game of Object.keys(games) as GameId[]) {
  test(game + ' completes eight casual rounds on timeouts', () => {
    const { r } = setup(game, 10)
    let now = Date.now()
    r.now = () => now
    for (let i = 0; i < 24; i++) {
      now = r.until
      assert.equal(r.tick(), true)
    }
    assert.equal(r.phase, 'done')
    assert.ok(r.standings().every((row) => row.score === 0))
  })
  test(game + ' completes practice with 4 bots and supports a rematch', () => {
    const r = new Room('333333', game, 'practice', null)
    assert.equal(r.players.size, 5)
    for (let i = 0; i < 3; i++) {
      r.act(r.host, {
        action: 'choose',
        turn: r.turn,
        value: firstPick(game),
        lock: true,
      })
      r.act(r.host, { action: 'choose', turn: r.turn, value: finalPick(game), lock: true })
      r.act(r.host, { action: 'next', turn: r.turn })
    }
    assert.equal(r.phase, 'done')
    r.act(r.host, { action: 'reset', turn: r.turn })
    assert.equal(r.round, 1)
    assert.ok(r.standings().every((p) => !p.score))
  })
  test(game + ' knockout advances 20 → 4 → 1 with no replay from eliminated seats', () => {
    const { r, keys, order } = setup(game, 100, 'cup')
    const questions = new Set()
    for (const numTables of [20, 4, 1]) {
      assert.equal(r.tables.length, numTables)
      for (let i = 0; i < 4; i++) {
        questions.add(r.question)
        const active = keys.map((k, i) => (r.players.get(k)!.active ? i : -1)).filter((x) => x >= 0)
        active.forEach((i) => order(i, firstPick(game)))
        active.forEach((i) => order(i, finalPick(game)))
        assert.equal(r.phase, 'result')
        r.advance()
      }
      assert.equal(r.standings().filter((p) => p.active).length, numTables)
      if (numTables > 1) {
        assert.equal(r.phase, 'break')
        r.advance()
        const out = keys.findIndex((k) => !r.players.get(k)?.active)
        assert.throws(() => order(out, 1))
        assert.deepEqual(r.view(keys[out]).play, {})
      }
    }
    assert.equal(questions.size, 12)
    assert.equal(r.phase, 'done')
    assert.deepEqual(
      r.history.map((h) => h.length),
      [20, 4, 1],
    )
    r.act(r.host, { action: 'reset', turn: r.turn })
    assert.ok(r.standings().every((p) => p.active && p.score === 0))
    assert.equal(r.phase, 'lobby')
  })
}
test('Leaving the results screen never rewrites the winner', () => {
  const { r, keys, order } = setup('lunch', 2)
  for (let i = 0; i < 8; i++) {
    order(0, 0)
    order(1, 1)
    order(0, 0)
    order(1, 1)
    r.advance()
  }
  r.act(keys[0], { turn: r.turn, action: 'leave' })
  assert.equal(r.view(keys[1]).standings[0].score, 40)
  r.act(r.host, { turn: r.turn, action: 'reset' })
  assert.equal(r.standings().length, 1)
  assert.equal(r.standings()[0].score, 0)
})
