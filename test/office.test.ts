import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Room } from '../server/room.ts'
import type { Choice } from '../shared/model.ts'
import { compose, type OfficeId } from '../shared/office.ts'

function create(game: OfficeId, size = 4) {
  const room = new Room('111111', game, 'quick', null)
  for (let i = 0; i < size; i++) room.join({ name: 'Tester ' + i, avatar: i })
  room.start()
  const tokens = room.tables[0].map((p) => [...room.players].find(([, player]) => player === p)![0])
  function view(i: number) {
    const v = room.view(tokens[i]).play.office!
    return v
  }
  function pick(i: number, value: Choice, lock = true) {
    room.act(tokens[i], { turn: room.turn, action: 'choose', value, lock })
  }
  return { room, tokens, view, pick }
}

test('Meeting Mutants hides changes and scores only distinct changed tiles', () => {
  const { room, view, pick, tokens } = create('meeting')
  const a = view(0)
  assert.ok(a.kind === 'meeting' && !a.changes && !a.original)
  assert.equal(new Set(a.screens.map((p) => p.person)).size, 6)
  tokens.forEach((_, i) => pick(i, 0))
  const b = view(1)
  assert.ok(b.kind === 'meeting' && !b.changes && !b.original)
  const changes = b.screens.flatMap((p, i) => (a.screens[i].prop === p.prop ? [] : [i]))
  assert.equal(changes.length, 3)
  assert.throws(() => pick(0, [0, 0, 0]))
  assert.throws(() => pick(0, [1, 2, 3, 4]))
  assert.throws(() => pick(0, [-1, 1, 2]))
  pick(0, changes.slice(0, 2), false)
  assert.deepEqual(room.view(tokens[0]).me!.choice, changes.slice(0, 2))
  pick(0, changes)
  pick(
    1,
    [0, 1, 2, 3, 4, 5].filter((n) => !changes.includes(n)),
  )
  room.advance()
  assert.equal(room.view(tokens[0]).me!.gain, 6)
  assert.equal(room.view(tokens[1]).me!.gain, 0)
})

test('Pitch ballots omit authors, votes and self. Votes are counted once.', () => {
  const { room, view, pick, tokens } = create('pitch', 10)
  const pitches = tokens.map((_, i) => {
    const v = view(i)
    assert.ok(v.kind === 'pitch' && !v.ballot)
    return compose(v.hand, [0, 1, 2])
  })
  assert.equal(new Set(pitches).size, 10)
  assert.throws(() => pick(0, [0, 2, -1]))
  assert.throws(() => pick(0, [0, 2, 3]))
  tokens.forEach((_, i) => pick(i, [0, 1, 2]))
  assert.throws(() => pick(0, 9))
  tokens.forEach((_, i) => {
    const v = view(i)
    assert.ok(v.kind === 'pitch' && v.ballot)
    assert.equal(v.ballot.length, 9)
    assert.ok(v.ballot.every((row) => row.text !== pitches[i] && Object.keys(row).length === 1))
    pick(
      i,
      v.ballot.findIndex((row) => row.text === pitches[i === 0 ? 1 : 0]),
    )
    if (!i) assert.throws(() => pick(0, 0))
  })
  assert.equal(room.view(tokens[0]).me!.gain, 9)
  assert.equal(room.view(tokens[1]).me!.gain, 1)
  const result = view(0)
  assert.ok(result.kind === 'pitch')
  assert.equal(result.ballot?.[0].votes, 9)
  assert.deepEqual(room.view(room.host).play, {})
})
test('A two-person pitch table gets an extra candidate. Missing cards never form a pitch.', () => {
  const { room, pick, view } = create('pitch', 2)
  pick(0, [0, 0, 0])
  pick(1, [1, 1, 1])
  const v = view(0)
  assert.ok(v.kind === 'pitch' && v.house && v.ballot?.length === 2)
  room.advance()
  room.advance()
  pick(0, [0, 1, -1], false)
  pick(1, [0, 0, 0])
  room.advance()
  const ballot = view(1)
  assert.ok(ballot.kind === 'pitch' && ballot.ballot?.length === 1)
})
test('After Hours routes clues to the correct phone. Everyone has one unique solution.', () => {
  const { room, pick, view, tokens } = create('mystery', 10)
  for (let n = 0; n < 8; n++) {
    const requests = tokens.map((_, i) => {
      const v = view(i)
      assert.ok(v.kind === 'mystery' && !v.answer && !v.incoming && !v.suspects)
      const records = v.records.map((r) => Number(r.reference.slice(2)))
      const [ref] = v.request.match(/[A-Z]-\d+/) ?? []
      let target = Number(ref?.slice(2))
      if (v.request.includes('middle')) target = [...records].sort((a, b) => a - b)[1]
      if (v.request.includes('five higher')) target += 5
      if (v.request.includes('two higher')) target += 2
      if (v.request.includes('three lower')) target -= 3
      if (v.request.includes('add up'))
        target = records.find(
          (num) => Math.floor(num / 10) + (num % 10) === Number(v.request.match(/(\d+)\.$/)![1]),
        )!
      assert.ok(records.includes(target))
      return { index: records.indexOf(target), record: v.records[records.indexOf(target)] }
    })
    requests.forEach((req, i) => pick(i, req.index))
    tokens.forEach((_, i) => {
      const v = view(i)
      assert.ok(v.kind === 'mystery' && v.suspects && !v.recovered && v.answer === undefined)
      assert.deepEqual(v.incoming, requests[(i + 9) % 10].record)
      const d = v.incoming!.detail
      const match = v.suspects.find((s) => d.endsWith(' ' + s.name))
      const zone = match?.zone ?? d.replace('Anywhere except ', '')
      const exclude = d.startsWith('Different') || d.startsWith('Anywhere')
      const time = v.personal!
      const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(-2))
      const clock = time.match(/\d\d:\d\d/)?.[0]
      const delta = Number(time.match(/(\d+) min/)?.[1] ?? 0)
      const times = v.suspects.map((s) => toMinutes(s.shift))
      const target = clock
        ? toMinutes(clock) + (time.includes('before') ? -delta : delta)
        : time.includes('earlier')
          ? Math.min(...times)
          : Math.max(...times)
      const compatible = v.suspects.filter(
        (s) => (s.zone === zone) !== exclude && toMinutes(s.shift) === target,
      )
      assert.equal(compatible.length, 1)
      pick(i, v.suspects.indexOf(compatible[0]))
    })
    assert.ok(room.standings().every((p) => p.gain === 5))
    room.advance()
  }
})
test('Missing handoffs are recovered without crediting the absent sender', () => {
  const { room, view, pick, tokens } = create('mystery', 2)
  room.advance()
  const v = view(0)
  assert.ok(v.kind === 'mystery' && v.recovered && v.incoming)
  pick(0, room.office[0].desks[0].file!.answer)
  room.advance()
  assert.equal(room.view(tokens[0]).me?.gain, 3)
  assert.equal(room.view(tokens[1]).me?.gain, 0)
})
