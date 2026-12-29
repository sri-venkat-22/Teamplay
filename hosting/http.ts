import { play, type RoomStore } from './rooms.ts'

export async function handlePlay(request: Request, store: RoomStore) {
  const url = new URL(request.url)
  const origin = request.headers.get('Origin')
  if (origin && url.origin !== origin) return new Response(null, { status: 403 })
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json')
    return new Response(null, { status: 415 })
  const raw = await request.text()
  if (raw.length > 2048) return new Response(null, { status: 413 })
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    return new Response(null, { status: 400 })
  }
  return play(store, url.origin, data)
}
