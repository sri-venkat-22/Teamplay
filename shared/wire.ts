import type { Packet, Row, State, Ticket } from './model.ts'

// Only WebSockets negotiate this format. HTTP, the demo and older clients use full packets.
export const protocol = 'teamplays.v1'
type ScoreRow = [string, number, number, boolean, boolean, boolean, number, number, number]
export type Selection = Pick<NonNullable<State['me']>, 'first' | 'choice' | 'pass' | 'locked'>
export type WirePacket =
  | Packet
  | { update: Omit<State, 'standings'>; rows: ScoreRow[]; ticket?: Ticket }
  | { selection: Selection; turn: number; now: number }

export function packRows(standings: Row[]) {
  return standings.map(({ name, avatar, score, online, active, bot, table, gain, rank }): ScoreRow => [
    name,
    avatar,
    score,
    online,
    active,
    bot,
    table,
    gain,
    rank,
  ])
}

// Keep this decoder per connection. A reconnect always starts with a fresh snapshot.
export function decoder() {
  let state: State | undefined
  return (message: WirePacket): Packet => {
    if ('selection' in message) {
      if (!state?.me || message.turn !== state.turn) throw new Error('Out of sync')
      state = { ...state, now: message.now, me: { ...state.me, ...message.selection } }
      return { state }
    }
    if ('update' in message) {
      const standings = message.rows.map(
        ([name, avatar, score, online, active, bot, table, gain, rank]) => ({
          name,
          avatar,
          score,
          online,
          active,
          bot,
          table,
          gain,
          rank,
        }),
      )
      state = { ...message.update, standings }
      return { state, ticket: message.ticket }
    }
    if ('state' in message) state = message.state
    return message
  }
}
