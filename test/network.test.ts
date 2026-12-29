import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { WebSocket } from 'ws'
import type { Command, Entry, Packet, State, Ticket } from '../shared/model.ts'
import { createGameServer } from '../server/index.ts'

class Phone {
  ws: WebSocket
  state!: State
  ticket!: Ticket
  error = ''
  constructor(url: string, entry: Entry) {
    this.ws = new WebSocket(url)
    this.ws.on('open', () => this.ws.send(JSON.stringify(entry)))
    this.ws.on('message', (raw) => {
      const data: Packet = JSON.parse(raw.toString())
      if ('state' in data) {
        this.state = data.state
        if (data.ticket) this.ticket = data.ticket
      }
      if ('error' in data) this.error = data.error
    })
  }
  send(command: Command) {
    this.ws.send(JSON.stringify(command))
  }
}
async function waitFor(test: () => boolean) {
  const limit = Date.now() + 8000
  while (!test()) {
    assert.ok(Date.now() < limit, 'Timed out waiting for the next game state')
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
}

for (const game of ['lunch', 'meeting', 'pitch', 'mystery', 'sync'] as const)
  test(game + ' completes a knockout with 100 WebSocket players and a non-playing host', async (t) => {
    const { server, rooms } = createGameServer()
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address() as AddressInfo
    const url = 'ws://127.0.0.1:' + address.port + '/play'
    const host = new Phone(url, { action: 'create', game, mode: 'cup', profile: null })
    const phones: Phone[] = []
    t.after(() => {
      for (const p of [...phones, host]) p.ws.terminate()
      server.close()
    })
    await waitFor(() => !!host.ticket)
    const { code } = host.ticket
    const room = rooms.get(code)!.room
    assert.equal(host.state.me, undefined)
    for (let i = 0; i < 100; i++)
      phones.push(
        new Phone(url, { action: 'join', code, profile: { name: 'Player ' + i, avatar: i % 12 } }),
      )
    await waitFor(() => [host, ...phones].every((p) => p.state?.standings.length === 100))
    phones[0].send({ action: 'start', turn: 0 })
    await waitFor(() => phones[0].error.includes('host'))
    host.send({ action: 'start', turn: 0 })
    await waitFor(() => phones.every((p) => p.state.phase === 'first'))
    assert.equal(host.state.tables, 20)
    // Reconnect one phone and confirm its private pending order survives.
    const saved = game === 'meeting' ? 0 : game === 'pitch' ? [1, -1, -1] : game === 'sync' ? [1] : 1
    phones[0].send({ action: 'choose', value: saved, turn: phones[0].state.turn })
    await waitFor(() => JSON.stringify(phones[0].state.me?.choice) === JSON.stringify(saved))
    const ticket = phones[0].ticket
    phones[0].ws.close()
    await once(phones[0].ws, 'close')
    phones[0] = new Phone(url, { action: 'resume', ...ticket })
    await waitFor(() => JSON.stringify(phones[0].state?.me?.choice) === JSON.stringify(saved))
    const everyone = [host, ...phones]
    for (let stage = 1; stage <= 3; stage++) {
      for (let round = 1; round <= 4; round++) {
        for (const phase of ['first', 'second']) {
          await waitFor(() =>
            everyone.every(
              (p) => p.state.phase === phase && p.state.stage === stage && p.state.round === round,
            ),
          )
          assert.deepEqual(host.state.play, {})
          for (const p of phones)
            if (p.state.me?.active) {
              const picks =
                game === 'meeting'
                  ? [0, [1, 2, 3]]
                  : game === 'pitch'
                    ? [[0, 1, 2], 0]
                    : game === 'sync'
                      ? [[1, 2], 0]
                      : [2, 2]
              p.send({
                action: 'choose',
                value: picks[phase === 'first' ? 0 : 1],
                turn: p.state.turn,
                lock: true,
              })
            }
        }
        await waitFor(() => everyone.every((p) => p.state.phase === 'result'))
        const active = phones.filter((p) => p.state.me!.active)
        if (game === 'lunch') assert.ok(active.every((p) => p.state.me!.score === round))
        else if (game === 'sync')
          assert.ok(active.every((p) => p.state.play.sync?.reveal?.shared.length === 2))
        else assert.ok(active.every((p) => p.state.play.office?.kind === game))
        if (game === 'pitch')
          assert.equal(
            active.reduce((n, p) => n + p.state.me!.gain, 0),
            active.length,
          )
        // Fast-forward only the waiting periods. No extra endpoints or client privileges.
        room.until = Date.now() - 1
      }
      if (stage < 3) {
        await waitFor(() => everyone.every((p) => p.state.phase === 'break'))
        room.until = Date.now() - 1
      }
    }
    await waitFor(() => everyone.every((p) => p.state.phase === 'done'))
    assert.deepEqual(
      host.state.history.map((stage) => stage.length),
      [20, 4, 1],
    )
    assert.equal(phones.filter((p) => p.state.me!.active).length, 1)
  })
