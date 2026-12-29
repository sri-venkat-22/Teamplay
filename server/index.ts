import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createReadStream, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { randomInt } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import { Room } from './room.ts'
import { check } from './games.ts'
import type { Packet, Command, Entry } from '../shared/model.ts'

const types: Record<string, string> = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
}
const root = fileURLToPath(new URL('../dist/', import.meta.url))
const adapters = Object.entries(networkInterfaces()).sort(
  ([a], [b]) => Number(b === 'en0') - Number(a === 'en0'),
)
const lan = adapters
  .flatMap(([, list]) => list ?? [])
  .find((ip) => ip.family === 'IPv4' && !ip.internal)?.address
const isLocal = (hostname: string) => ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(hostname)
function invite(origin: string, code: string) {
  const url = new URL(process.env.PUBLIC_URL || origin)
  if (!process.env.PUBLIC_URL && isLocal(url.hostname) && lan) url.hostname = lan
  url.searchParams.set('join', code)
  return url.href
}

type Session = {
  room: Room
  sockets: Map<string, WebSocket>
  touched: number
  hostLost: number
  invite: string
}
function send(ws: WebSocket, message: Packet) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message))
}
function broadcast(session: Session, newToken?: string) {
  const { room, sockets } = session
  const standings = room.standings()
  for (const [id, socket] of sockets) {
    if (!room.players.has(id) && room.host !== id) {
      send(socket, { error: 'Your seat was removed. You can join another room.', fatal: true })
      sockets.delete(id)
      socket.close()
      continue
    }
    const ticket = id === newToken ? { code: room.code, token: id } : undefined
    send(socket, { state: room.view(id, session.invite, standings), ticket })
  }
}
function expire(session: Session, message: string) {
  for (const ws of session.sockets.values()) {
    send(ws, { error: message, fatal: true })
    ws.close()
  }
  session.sockets.clear()
}

export function createGameServer() {
  const rooms = new Map<string, Session>()
  const server = createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    )
    const path = (req.url ?? '').split('?')[0]
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
    const type = types[extname(file)]
    if (
      !file.startsWith(root.endsWith(sep) ? root : root + sep) ||
      !type ||
      !statSync(file, { throwIfNoEntry: false })?.isFile()
    ) {
      res.writeHead(404).end('Page not found')
      return
    }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': path === '/' ? 'no-store' : 'no-cache' })
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  })
  const sockets = new WebSocketServer({
    server,
    path: '/play',
    maxPayload: 2048,
    perMessageDeflate: false,
  })
  const waiting = new Set<WebSocket>()
  sockets.on('connection', (ws, request) => {
    let session: Session | undefined
    let token = ''
    let origin: string
    try {
      const url = new URL(request.headers.origin || 'http://' + request.headers.host)
      check(
        url.host === request.headers.host && ['https:', 'http:'].includes(url.protocol),
        'Invalid origin',
      )
      origin = url.origin
    } catch {
      ws.close(1008)
      return
    }
    let allowance = 60,
      since = Date.now()
    const joinTimer = setTimeout(() => {
      if (!session) ws.close()
    }, 15000)
    ws.on('error', () => ws.terminate())
    ws.on('pong', () => waiting.delete(ws))
    ws.on('close', () => {
      clearTimeout(joinTimer)
      waiting.delete(ws)
      if (!session || session.sockets.get(token) !== ws) return
      session.sockets.delete(token)
      const player = session.room.players.get(token)
      if (player) player.online = false
      if (token === session.room.host) session.hostLost = Date.now()
      broadcast(session)
    })
    ws.on('message', (raw) => {
      try {
        if (Date.now() - since > 1000) {
          allowance = 60
          since = Date.now()
        }
        if (--allowance < 0) {
          ws.close(1008)
          return
        }
        const data = JSON.parse(raw.toString())
        check(data && typeof data.action === 'string', 'Invalid message.')
        if (!session) {
          const entry = data as Entry
          if (entry.action === 'create') {
            check(rooms.size < 500, 'Too many rooms. Try again later.')
            let code
            do {
              code = String(randomInt(100000, 1000000))
            } while (rooms.has(code))
            const room = new Room(code, entry.game, entry.mode, entry.profile)
            token = room.host
            session = {
              room,
              sockets: new Map(),
              touched: Date.now(),
              hostLost: 0,
              invite: invite(origin, code),
            }
            rooms.set(code, session)
          } else {
            const match = rooms.get(entry.code)
            check(match, 'Room not found. Check your six-digit code.')
            if (entry.action === 'resume') {
              token = entry.token
              check(
                match.room.players.has(token) || (token && token === match.room.host),
                'Seat unavailable. Rejoin the room.',
              )
              const player = match.room.players.get(token)
              check(!player?.bot, 'Seat unavailable.')
              if (player) player.online = true
              if (token === match.room.host) match.hostLost = 0
              const old = match.sockets.get(token)
              if (old) {
                send(old, { error: 'Your seat opened in another tab.', fatal: true })
                old.close()
              }
            } else {
              check(entry.action === 'join', 'Join a room first.')
              token = match.room.join(entry.profile)
            }
            session = match
          }
          clearTimeout(joinTimer)
          session.touched = Date.now()
          session.sockets.set(token, ws)
          broadcast(session, token)
          return
        }
        const { room } = session
        check(session.sockets.get(token) === ws, 'Connection replaced.')
        if (room.tick()) broadcast(session)
        const before = room.turn
        room.act(token, data as Command)
        session.touched = Date.now()
        if (data.action === 'leave') {
          send(ws, { left: true })
          session.sockets.delete(token)
          ws.close()
          if (!room.host || room.mode === 'practice') {
            expire(session, 'The room closed.')
            rooms.delete(room.code)
            return
          }
        }
        // Private selections only need an acknowledgement. Fan out at phase changes.
        if (data.action === 'choose' && before === room.turn)
          send(ws, { state: room.view(token, session.invite) })
        else broadcast(session)
      } catch (error) {
        send(ws, { error: error instanceof Error ? error.message : 'Try again.', fatal: !session })
        if (!session) ws.close()
        else if (session.sockets.get(token) === ws) broadcast(session)
      }
    })
  })

  const timer = setInterval(() => {
    const now = Date.now()
    for (const [code, s] of rooms) {
      const ttl = s.sockets.size ? 2 * 60 * 60 * 1000 : 10 * 60 * 1000
      if (now - s.touched > ttl) {
        expire(s, 'Room expired. Create a new game.')
        rooms.delete(code)
        continue
      }
      // Allow a phone to reconnect before assigning a new host.
      if (s.hostLost && now - s.hostLost > 30000 && s.room.transferHost()) {
        s.hostLost = 0
        broadcast(s)
      }
      if (s.room.tick()) {
        s.touched = now
        broadcast(s)
      }
    }
  }, 150)
  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (waiting.has(ws)) ws.terminate()
      else {
        waiting.add(ws)
        ws.ping()
      }
    }
  }, 15000)
  server.on('close', () => {
    clearInterval(timer)
    clearInterval(heartbeat)
    sockets.close()
  })
  return { server, rooms }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173)
  createGameServer().server.listen(port, process.env.HOST || '0.0.0.0', () => {
    console.log('Canteen Chaos  http://localhost:' + port)
    if (lan) console.log('On the same Wi-Fi  http://' + lan + ':' + port)
  })
}
