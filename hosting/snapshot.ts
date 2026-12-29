import { Player } from '../server/games.ts'
import { OfficeRound } from '../server/office.ts'
import { Room } from '../server/room.ts'

export type Presence = Record<string, number>

// A table shares Player instances with the roster. Pitch ballots also share
// Submission objects, so store references as indices and restore them on read.
function snapshot(room: Room, seen: Presence) {
  const players = [...room.players]
  const ids = new Map(players.map(([id, player]) => [player, id]))
  return {
    ...room,
    seen,
    players,
    tables: room.tables.map((table) => table.filter((p) => ids.has(p)).map((p) => ids.get(p)!)),
    office: room.office.map(({ game, scene, submissions, desks }) => ({
      game,
      scene,
      submissions,
      desks: desks.map((d) => ({ ...d, ballot: d.ballot.map((s) => submissions.indexOf(s)) })),
    })),
  }
}

export function encode(room: Room, seen: Presence) {
  return JSON.stringify(snapshot(room, seen))
}

export function decode(body: string): { room: Room; seen: Presence } {
  const { players, tables, office, seen, ...rest } = JSON.parse(body) as ReturnType<typeof snapshot>
  const room: Room = Object.assign(Object.create(Room.prototype), rest, { now: Date.now })
  room.players = new Map(
    players.map(([id, p]) => [id, Object.assign(Object.create(Player.prototype), p)]),
  )
  room.tables = tables.map((table) => table.map((id) => room.players.get(id)!))
  room.office = office.map((o, i) =>
    Object.assign(Object.create(OfficeRound.prototype), o, {
      table: room.tables[i],
      desks: o.desks.map((d) => ({ ...d, ballot: d.ballot.map((j) => o.submissions[j]) })),
    }),
  )
  return { room, seen }
}
