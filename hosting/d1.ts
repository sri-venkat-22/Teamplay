import type { RoomStore } from './rooms.ts'

type Row = { revision: number; body: string }
interface Statement {
  bind(...values: (string | number)[]): Statement
  first(): Promise<Row | null>
  run(): Promise<{ meta: { changes: number } }>
}
export interface Database {
  prepare(sql: string): Statement
}

export function d1Rooms(db: Database): RoomStore {
  return {
    read(code, now) {
      return db
        .prepare('SELECT revision, body FROM rooms WHERE code = ? AND expires > ?')
        .bind(code, now)
        .first()
    },
    async save(code, revision, body, expires) {
      if (revision === 0) await db.prepare('DELETE FROM rooms WHERE expires <= ?').bind(Date.now()).run()
      const result =
        revision === 0
          ? await db
              .prepare('INSERT OR IGNORE INTO rooms(code, body, expires) VALUES (?, ?, ?)')
              .bind(code, body, expires)
              .run()
          : await db
              .prepare(
                'UPDATE rooms SET body = ?, revision = revision+1, expires = ? WHERE code = ? AND revision = ?',
              )
              .bind(body, expires, code, revision)
              .run()
      return !!result.meta.changes
    },
    async remove(code, revision) {
      const result = await db
        .prepare('DELETE FROM rooms WHERE code = ? AND revision = ?')
        .bind(code, revision)
        .run()
      return !!result.meta.changes
    },
  }
}
