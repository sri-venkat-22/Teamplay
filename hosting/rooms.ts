import { Room } from '../server/room.ts'
import { check } from '../server/games.ts'
import type { Command, Entry, Packet, Ticket } from '../shared/model.ts'
import { decode, encode, type Presence } from './snapshot.ts'
import { randomInt } from './random.ts'

type Message = Entry | (Command & Ticket)
type Row = { revision: number; body: string }
interface Statement {
  bind(...values: (string | number)[]): Statement
  first(): Promise<Row | null>
  run(): Promise<{ meta: { changes: number } }>
}
export interface Database {
  prepare(sql: string): Statement
}

const lifetime = 2 * 60 * 60 * 1000
const reply = (packet: Packet) => Response.json(packet, { headers: { 'Cache-Control': 'no-store' } })
const invalid = (error: unknown, fatal = true) =>
  reply({ error: error instanceof Error ? error.message : 'Please try again.', fatal })

function updatePresence(room: Room, seen: Presence, token: string, now: number) {
  let changed = false
  if (!seen[token] || now - seen[token] >= 10000) {
    seen[token] = now
    changed = true
  }
  for (const [id, p] of room.players) {
    const online = p.bot || now - seen[id] < 30000
    if (online !== p.online) {
      p.online = online
      changed = true
    }
  }
  if (now - seen[room.host] >= 30000 && room.transferHost()) changed = true
  return changed
}

export async function play(db: Database, origin: string, msg: Message): Promise<Response> {
  const now = Date.now()
  if (!msg || typeof msg.action !== 'string') return invalid(new Error('Invalid message.'))
  if (msg.action === 'create') {
    const code = String(randomInt(100000, 1000000))
    let room: Room
    try {
      room = new Room(code, msg.game, msg.mode, msg.profile)
    } catch (error) {
      return invalid(error)
    }
    await db.prepare('DELETE FROM rooms WHERE expires <= ?').bind(now).run()
    const result = await db
      .prepare('INSERT OR IGNORE INTO rooms(code, body, expires) VALUES (?, ?, ?)')
      .bind(code, encode(room, { [room.host]: now }), now + lifetime)
      .run()
    if (!result.meta.changes) return new Response(null, { status: 409 })
    return reply({
      ticket: { code, token: room.host },
      state: room.view(room.host, origin + '/?join=' + code),
    })
  }
  const { code } = msg
  if (typeof code !== 'string' || !/^\d{6}$/.test(code))
    return invalid(new Error('Enter a six-digit room code.'))
  // Only the winning revision is committed, even if phones in different regions
  // lock in simultaneously or both notice that a phase timer has expired.
  for (let attempt = 0; attempt < 5; attempt++) {
    const time = Date.now()
    const row = await db
      .prepare('SELECT revision, body FROM rooms WHERE code = ? AND expires > ?')
      .bind(code, time)
      .first()
    if (!row) return invalid(new Error('Room not found. Check your six-digit code.'))
    const { room, seen } = decode(row.body)
    let token: string
    try {
      if (msg.action === 'join') {
        token = room.join(msg.profile)
      } else {
        token = msg.token
        check(
          typeof token === 'string' &&
            !!token &&
            (room.host === token || room.players.has(token)) &&
            !room.players.get(token)?.bot,
          'Seat unavailable. Rejoin the room.',
        )
      }
    } catch (error) {
      return invalid(error)
    }
    const presenceChanged = updatePresence(room, seen, token, time)
    const advanced = room.tick()
    let error: Response | undefined
    if (msg.action !== 'join' && msg.action !== 'resume') {
      try {
        room.act(token, msg)
      } catch (e) {
        error = invalid(e, false)
      }
    }
    const leaving = msg.action === 'leave' && !error
    if (leaving) delete seen[token]
    if (msg.action !== 'resume' || presenceChanged || advanced) {
      for (const id of Object.keys(seen)) if (id !== room.host && !room.players.has(id)) delete seen[id]
      const result =
        leaving && (!room.host || room.mode === 'practice')
          ? await db
              .prepare('DELETE FROM rooms WHERE code = ? AND revision = ?')
              .bind(code, row.revision)
              .run()
          : await db
              .prepare(
                'UPDATE rooms SET body = ?, revision = revision+1, expires = ? WHERE code = ? AND revision = ?',
              )
              .bind(encode(room, seen), time + lifetime, code, row.revision)
              .run()
      if (!result.meta.changes) continue
    }
    if (error) return error
    if (leaving) return reply({ left: true })
    return reply({
      ticket: msg.action === 'join' ? { code, token } : undefined,
      state: room.view(token, origin + '/?join=' + code),
    })
  }
  // The client retries a busy room with jitter and keeps move ordering intact.
  return new Response(null, { status: 409 })
}
