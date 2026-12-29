import { useEffect, useRef, useState } from 'react'
import { hosted, type Channel } from './hosted'
import type { Entry, Move, Packet, State, Ticket } from '../shared/model'
import { decoder, protocol } from '../shared/wire'

export const multiplayer = true
export const invite = new URLSearchParams(location.search).get('join') ?? ''
const key = 'teamplay-seat'
function readTicket(): Ticket | null {
  try {
    const old = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    return old && (!invite || old.code === invite) ? old : null
  } catch {
    return null
  }
}
function saveTicket(ticket: Ticket | null) {
  try {
    if (ticket) sessionStorage.setItem(key, JSON.stringify(ticket))
    else sessionStorage.removeItem(key)
  } catch {
    /* The live socket still works with storage disabled. */
  }
}

function open(entry: Entry, receive: (packet: Packet) => void, lost: () => void): Channel {
  if (import.meta.env.VITE_HOSTED) return hosted(entry, receive, lost)
  const ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/play',
    protocol,
  )
  const decode = decoder()
  const timeout = window.setTimeout(() => ws.close(), 8500)
  ws.onopen = () => ws.send(JSON.stringify(entry))
  ws.onmessage = (event) => {
    window.clearTimeout(timeout)
    let packet: Packet
    try {
      packet = decode(JSON.parse(event.data))
    } catch {
      // Reopen with the seat ticket to get a full snapshot.
      ws.close()
      return
    }
    receive(packet)
  }
  ws.onclose = () => {
    window.clearTimeout(timeout)
    lost()
  }
  return {
    send: (move) => ws.send(JSON.stringify(move)),
    ready: () => ws.readyState === WebSocket.OPEN,
    close: () => ws.close(),
  }
}

export function useRoom() {
  const [state, setState] = useState<State | null>(null)
  const [busy, setBusy] = useState(Boolean(readTicket()))
  const [error, setError] = useState('')
  const [offset, setOffset] = useState(0)
  const socket = useRef<Channel | null>(null)
  const retry = useRef<number>(0)
  const ticket = useRef<Ticket | null>(readTicket())

  function clear() {
    window.clearTimeout(retry.current)
    const old = socket.current
    socket.current = null
    old?.close()
    ticket.current = null
    saveTicket(null)
    setState(null)
    setBusy(false)
  }

  function connect(entry: Entry) {
    window.clearTimeout(retry.current)
    setBusy(true)
    setError('')
    socket.current?.close()
    const ws = open(
      entry,
      (packet) => {
        if (socket.current !== ws) return
        setBusy(false)
        if ('error' in packet) {
          setError(packet.error)
          if (packet.fatal) clear()
        } else if ('left' in packet) clear()
        else {
          if (packet.ticket) {
            ticket.current = packet.ticket
            saveTicket(packet.ticket)
            history.replaceState(null, '', location.pathname)
          }
          setOffset(packet.state.now - Date.now())
          setState(packet.state)
        }
      },
      () => {
        if (socket.current !== ws) return
        if (ticket.current) {
          setBusy(true)
          retry.current = window.setTimeout(
            () => {
              if (ticket.current) connect({ action: 'resume', ...ticket.current })
            },
            900 + Math.random() * 1200,
          )
        } else {
          setBusy(false)
          setError('Could not reach the game. Check your connection and try again.')
        }
      },
    )
    socket.current = ws
  }
  useEffect(() => {
    if (ticket.current) connect({ action: 'resume', ...ticket.current })
    function reconnect() {
      if (!document.hidden && ticket.current && !socket.current?.ready()) {
        connect({ action: 'resume', ...ticket.current })
      }
    }
    document.addEventListener('visibilitychange', reconnect)
    window.addEventListener('online', reconnect)
    return () => {
      const old = socket.current
      socket.current = null
      old?.close()
      window.clearTimeout(retry.current)
      document.removeEventListener('visibilitychange', reconnect)
      window.removeEventListener('online', reconnect)
    }
  }, [])

  function send(move: Move) {
    const ws = socket.current
    if (!state || !ws?.ready()) return setError('Reconnecting…')
    setError('')
    ws.send({ ...move, turn: state.turn })
  }
  return { state, send, busy, error, offset, connect, clear, setError }
}
