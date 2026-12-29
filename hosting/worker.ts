import { play, type Database } from './rooms.ts'

declare const files: Record<string, [string, string]>

export default {
  async fetch(request: Request, env: { DB: Database }): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/play' && request.method === 'POST') {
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
      return play(env.DB, url.origin, data)
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 })
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    if (!Object.hasOwn(files, path)) return new Response('Page not found', { status: 404 })
    const [type, data] = files[path]
    return new Response(
      request.method === 'HEAD' ? null : Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
      {
        headers: {
          'Content-Type': type,
          'Cache-Control': path === '/index.html' ? 'no-store' : 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
        },
      },
    )
  },
}
