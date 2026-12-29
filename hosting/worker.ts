import { d1Rooms, type Database } from './d1.ts'
import { handlePlay } from './http.ts'

declare const files: Record<string, [string, string]>

export default {
  async fetch(request: Request, env: { DB: Database }): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/play' && request.method === 'POST') {
      return handlePlay(request, d1Rooms(env.DB))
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
