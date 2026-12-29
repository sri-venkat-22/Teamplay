// The standalone demo runs the same game rules and timers locally. The live
// build uses src/connection.ts and never ships this engine to players.
import { useEffect, useRef, useState } from 'react'
import type { Entry, Move, State } from '../shared/model'
import type { useRoom as useNetworkRoom } from '../src/connection'
import { Room } from '../server/room'

export const multiplayer = false
export const invite = ''

export function useRoom(): ReturnType<typeof useNetworkRoom> {
  const room = useRef<Room | null>(null)
  const [state, setState] = useState<State | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const current = room.current
    if (!current || !state?.until) return
    const timer = window.setTimeout(
      () => {
        current.tick()
        setState(current.view(current.host))
      },
      Math.max(0, state.until - Date.now()) + 5,
    )
    return () => window.clearTimeout(timer)
  }, [state])

  function clear() {
    setError('')
    room.current = null
    setState(null)
  }

  function connect(entry: Entry) {
    if (entry.action !== 'create' || entry.mode !== 'practice') return
    const current = new Room(crypto.randomUUID(), entry.game, 'practice', null)
    room.current = current
    setState(current.view(current.host))
  }

  function send(move: Move) {
    const current = room.current
    if (!current || !state) return
    if (move.action === 'leave') return clear()
    try {
      current.act(current.host, { ...move, turn: state.turn })
      setError('')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Try again.')
    }
    setState(current.view(current.host))
  }
  return { state, send, busy: false, error, offset: 0, connect, clear, setError }
}
