import type { Command, Entry, Packet, Ticket } from '../shared/model.ts'

export type Channel = { close(): void; send(move: Command): void; ready(): boolean }

export function hosted(entry: Entry, receive: (packet: Packet) => void, lost: () => void): Channel {
  const controller = new AbortController()
  const pending: Command[] = []
  let timer = 0
  let working = false
  let seat: Ticket | undefined = entry.action === 'resume' ? entry : undefined

  // Serialize one phone's requests. A poll must never overwrite a newer move.
  async function exchange(message: Entry | (Ticket & Command)) {
    working = true
    let delay = 950
    const timeout = window.setTimeout(() => controller.abort(), 10000)
    try {
      let response: Response
      for (;;) {
        response = await fetch(import.meta.env.VITE_PLAY_URL || '/play', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(message),
          signal: controller.signal,
        })
        // A room revision conflict or a throttled Lambda invocation didn't apply the move.
        if (response.status !== 409 && response.status !== 429) break
        await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 300))
      }
      if (!response.ok) throw new Error('Room service unavailable')
      const packet: Packet = await response.json()
      if ('state' in packet) {
        if (packet.ticket) seat = packet.ticket
        const { mode, until, now, phase } = packet.state
        // Practice only needs another request when the timer expires or the player acts.
        if (mode === 'practice') delay = 60000
        else if (phase === 'done' || phase === 'result' || phase === 'break') delay = 2000
        if (until) delay = Math.min(delay, Math.max(80, until - now + 30))
      } else if ('error' in packet) delay = 50
      receive(packet)
    } catch {
      lost()
      return
    } finally {
      window.clearTimeout(timeout)
      working = false
    }
    if (controller.signal.aborted || !seat) return
    if (pending.length) flush()
    else timer = window.setTimeout(flush, delay)
  }
  function flush() {
    if (working || !seat || controller.signal.aborted) return
    window.clearTimeout(timer)
    const move = pending.shift()
    const { code, token } = seat
    void exchange(move ? { code, token, ...move } : { action: 'resume', code, token })
  }
  void exchange(entry)
  return {
    send(move) {
      // Each selection includes the whole answer. Only the latest draft needs sending.
      const last = pending.at(-1)
      if (last?.action === 'choose' && !last.lock && move.action === 'choose' && last.turn === move.turn)
        pending.pop()
      pending.push(move)
      flush()
    },
    ready: () => !!seat && !controller.signal.aborted,
    close() {
      window.clearTimeout(timer)
      controller.abort()
    },
  }
}
