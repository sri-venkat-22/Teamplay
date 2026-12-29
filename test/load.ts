// Run the clients separately from the server. Loopback also works via an SSH tunnel.
import { parseArgs } from 'node:util'
import { setTimeout as sleep } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { decoder, protocol } from '../shared/wire.ts'
import { games, type Choice, type Entry, type GameId, type State, type Ticket } from '../shared/model.ts'

const { values } = parseArgs({
  options: {
    port: { type: 'string', default: '4173' },
    players: { type: 'string', default: '100' },
    size: { type: 'string', default: '10' },
    rounds: { type: 'string', default: '2' },
    spread: { type: 'string', default: '1000' },
    game: { type: 'string', default: 'sync' },
    legacy: { type: 'boolean', default: false },
  },
})
function integer(value: string, min: number, max: number) {
  const n = Number(value)
  if (!Number.isInteger(n) || n < min || n > max)
    throw new Error('Expected an integer from ' + min + ' to ' + max)
  return n
}
const port = integer(values.port, 1, 65535)
const players = integer(values.players, 2, 5000)
const size = integer(values.size, 2, 100)
const rounds = integer(values.rounds, 1, size > 10 ? 4 : 8)
const spread = integer(values.spread, 0, 3000)
const game = values.game as GameId
if (!Object.hasOwn(games, game)) throw new Error('Unknown game')
if (players % size || players / size > 500) throw new Error('Use whole rooms, up to 500 rooms')
const url = 'ws://127.0.0.1:' + port + '/play'
const started = performance.now()
const joins: number[] = []
const moves: number[] = []
const starts: number[] = []
const phones: Phone[] = []
const hosts: Phone[] = []
let bytes = 0
let closing = false
let failure = ''
const profile = (index: number) => ({ name: 'Player ' + index, avatar: index % 12 })

class Phone {
  ws: WebSocket
  state?: State
  ticket?: Ticket
  pending?: { sent: number; turn: number; lock: boolean; value: Choice }
  constructor(entry: Entry) {
    const decode = decoder()
    const sent = performance.now()
    this.ws = new WebSocket(url, values.legacy ? [] : [protocol], { perMessageDeflate: false })
    this.ws.on('open', () => this.ws.send(JSON.stringify(entry)))
    this.ws.on('error', (err) => {
      if (!closing) failure ||= err.message
    })
    this.ws.on('close', () => {
      if (!closing) failure ||= 'Unexpected disconnect'
    })
    this.ws.on('message', (raw) => {
      if (closing) return
      const text = raw.toString()
      bytes += Buffer.byteLength(text)
      const packet = decode(JSON.parse(text))
      if ('error' in packet) {
        failure ||= packet.error
        return
      }
      if (!('state' in packet)) return
      const now = performance.now()
      const { state, ticket } = packet
      if (ticket) {
        joins.push(now - sent)
        this.ticket = ticket
      }
      if (this.state?.phase === 'lobby' && state.phase === 'first') starts.push(now - startSignal)
      const move = this.pending
      if (
        move &&
        (state.turn > move.turn ||
          (state.turn === move.turn &&
            state.me?.locked === move.lock &&
            JSON.stringify(state.me.choice) === JSON.stringify(move.value)))
      ) {
        if (state.turn !== move.turn && !move.lock) failure ||= 'Draft missed the timer'
        moves.push(now - move.sent)
        this.pending = undefined
      }
      this.state = state
    })
    phones.push(this)
  }
  choose(value: Choice, lock: boolean) {
    const turn = this.state!.turn
    this.pending = { sent: performance.now(), turn, lock, value }
    this.ws.send(JSON.stringify({ action: 'choose', value, turn, lock }))
  }
  command(action: 'start' | 'reset' | 'leave') {
    this.ws.send(JSON.stringify({ action, turn: this.state!.turn }))
  }
}

async function wait(label: string, condition: () => boolean) {
  const deadline = performance.now() + 18000
  while (!failure && !condition()) {
    if (performance.now() >= deadline) throw new Error('Timeout during ' + label)
    await sleep(5)
  }
  if (failure) throw new Error(label + ': ' + failure)
}

function latency(samples: number[]) {
  samples.sort((a, b) => a - b)
  const quantile = (p: number) => Math.round(samples[Math.ceil(p * samples.length) - 1])
  return {
    count: samples.length,
    p50: quantile(0.5),
    p95: quantile(0.95),
    p99: quantile(0.99),
    max: quantile(1),
  }
}

const picks: Record<GameId, [Choice[], Choice[]]> = {
  sync: [[[1], [1, 2]], [0]],
  lunch: [[2], [2]],
  pitch: [
    [
      [0, -1, -1],
      [0, 1, -1],
      [0, 1, 2],
    ],
    [0],
  ],
  meeting: [[0], [[1], [1, 2], [1, 2, 3]]],
  mystery: [[1], [0]],
  emoji: [[[1], [1, 2], [1, 2, 3]], [0]],
  poll: [[1], [50]],
}

let startSignal = 0
async function run() {
  for (let i = 0; i < players / size; i++) {
    hosts.push(
      new Phone({ action: 'create', game, mode: size > 10 ? 'cup' : 'quick', profile: profile(0) }),
    )
  }
  await wait('create', () => hosts.every((p) => p.ticket))
  for (let i = 1; i < size; i++) {
    for (const host of hosts) {
      new Phone({ action: 'join', code: host.ticket!.code, profile: profile(i) })
      if (phones.length % 100 === 0) await sleep(50)
    }
  }
  await wait('lobby', () => phones.every((p) => p.ticket && p.state?.standings.length === size))
  const lobbyBytes = bytes
  startSignal = performance.now()
  for (const host of hosts) host.command('start')
  for (let round = 1; round <= rounds; round++) {
    for (const phase of ['first', 'second'] as const) {
      await wait(phase, () => phones.every((p) => p.state?.round === round && p.state.phase === phase))
      const choices = picks[game][phase === 'first' ? 0 : 1]
      // Vary reaction time across clients, then send the same draft and lock messages as the UI.
      await Promise.all(
        phones.map(async (phone, i) => {
          if (spread) await sleep(Math.floor((spread * ((i * 7919) % players)) / players))
          for (const value of choices) {
            phone.choose(value, false)
            await wait('draft', () => !phone.pending)
            await sleep(150)
          }
          phone.choose(choices.at(-1)!, true)
          await wait('lock', () => !phone.pending)
        }),
      )
    }
    await wait('results', () =>
      phones.every((p) => p.state?.round === round && p.state.phase === 'result'),
    )
  }
  const expected = players * rounds * (picks[game][0].length + picks[game][1].length + 2)
  if (moves.length !== expected || joins.length !== players || starts.length !== players)
    throw new Error('Missing responses')
  console.log(
    JSON.stringify({
      players,
      size,
      game,
      rounds,
      spread,
      legacy: values.legacy,
      elapsedSeconds: +((performance.now() - started) / 1000).toFixed(2),
      joinMs: latency(joins),
      startMs: latency(starts),
      moveMs: latency(moves),
      lobbyMB: +(lobbyBytes / 1e6).toFixed(3),
      playMB: +((bytes - lobbyBytes) / 1e6).toFixed(3),
    }),
  )
  for (const host of hosts) host.command('reset')
  await wait('reset', () => phones.every((p) => p.state?.phase === 'lobby'))
  closing = true
  for (const phone of phones) if (!phone.state!.host) phone.command('leave')
  await wait('guests leaving', () =>
    phones.every((p) => p.state!.host || p.ws.readyState === WebSocket.CLOSED),
  )
  for (const host of hosts) host.command('leave')
  await wait('hosts leaving', () => hosts.every((p) => p.ws.readyState === WebSocket.CLOSED))
}
try {
  await run()
} finally {
  closing = true
  for (const phone of phones) phone.ws.terminate()
}
