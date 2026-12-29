import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Trophy, Undo2, Zap } from 'lucide-react'
import { stored, store } from './Library'
import {
  boostOutcome,
  directions,
  newBoost,
  slide,
  swipeDirection,
  validBoost,
  type BoostBoard,
  type Direction,
} from './boostRules'
import type { LocalResult } from './catalog'

const arrows = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown }
const keys: Record<string, Direction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  d: 'right',
  w: 'up',
  s: 'down',
}

function resume() {
  const saved = stored<BoostBoard | null>('boost', null)
  return saved && validBoost(saved) ? saved : newBoost()
}

function slideOffset(from: number, to: number) {
  return {
    '--dx': (from % 4) - (to % 4),
    '--dy': Math.floor(from / 4) - Math.floor(to / 4),
  } as CSSProperties
}

export function Boost({ finish, again }: { finish: (result: LocalResult) => void; again: () => void }) {
  const [board, setBoard] = useState(resume)
  const [previous, setPrevious] = useState<BoostBoard | null>(null)
  const [transition, setTransition] = useState<ReturnType<typeof slide>>(null)
  const [turn, setTurn] = useState(0)
  const [best, setBest] = useState(() => Math.max(Number(stored('boost-best', 0)) || 0, board.score))
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  const result = boostOutcome(board.cells)

  useEffect(() => store('boost', result ? null : board), [board, result])
  useEffect(() => store('boost-best', best), [best])

  function move(direction: Direction) {
    const next = slide(board, direction)
    if (!next) return
    setPrevious(board)
    setBoard(next.board)
    setTransition(next)
    setTurn(turn + 1)
    setBest(Math.max(best, next.board.score))
    if (boostOutcome(next.board.cells)) {
      finish({ game: 'boost', mode: 'solo', scores: [next.board.score] })
    }
  }

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]'))
        return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (Object.hasOwn(keys, key) && !result) {
        event.preventDefault()
        move(keys[key])
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })

  return (
    <>
      <div className="boost-stats">
        <div>
          Score<strong>{board.score}</strong>
        </div>
        <div>
          <span>
            <Trophy size={15} /> Best
          </span>
          <strong>{best}</strong>
        </div>
        {!result && (
          <div className="boost-preview">
            Next
            <b className="number-tile" data-value={board.next}>
              {board.next}
            </b>
          </div>
        )}
      </div>
      <div
        className="boost-board"
        role="group"
        aria-label="Number board"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          start.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        }}
        onLostPointerCapture={() => {
          start.current = null
        }}
        onPointerUp={(event) => {
          if (start.current?.id !== event.pointerId) return
          const direction = swipeDirection(
            event.clientX - start.current.x,
            event.clientY - start.current.y,
          )
          start.current = null
          if (direction) move(direction)
        }}
      >
        {board.cells.map((value, i) => {
          const sources = transition?.sources[i] ?? []
          const merged = sources.length === 2
          return (
            <div
              className="boost-cell"
              key={turn + '-' + i}
              role="img"
              aria-label={
                'Row ' +
                (Math.floor(i / 4) + 1) +
                ', column ' +
                ((i % 4) + 1) +
                ', ' +
                (value || 'empty')
              }
            >
              {merged &&
                sources.map((from) => (
                  <b
                    key={from}
                    className="number-tile sliding outgoing"
                    aria-hidden="true"
                    data-value={value / 2}
                    style={slideOffset(from, i)}
                  >
                    {value / 2}
                  </b>
                ))}
              {!!value && (
                <b
                  className={
                    'number-tile ' +
                    (merged
                      ? 'merged'
                      : transition?.spawn === i
                        ? 'spawned'
                        : sources[0] !== undefined && sources[0] !== i
                          ? 'sliding'
                          : '')
                  }
                  style={slideOffset(sources[0] ?? i, i)}
                  data-value={value}
                >
                  {value}
                </b>
              )}
            </div>
          )
        })}
      </div>
      {result ? (
        <div className="local-finish" role="status">
          <h2>
            {result === 'won' ? 'You reached 2048!' : 'No more moves'} · {board.score} pts
          </h2>
          <button className="button primary" onClick={again}>
            <RotateCcw size={18} />
            Play again
          </button>
        </div>
      ) : (
        <>
          <div className="boost-actions">
            {directions.map((direction) => {
              const Arrow = arrows[direction]
              return (
                <button
                  className="icon"
                  key={direction}
                  aria-label={'Slide ' + direction}
                  onClick={() => move(direction)}
                >
                  <Arrow />
                </button>
              )
            })}
            <button
              className="link"
              disabled={!previous}
              onClick={() => {
                if (!previous) return
                setBoard(previous)
                setPrevious(null)
                setTransition(null)
                setTurn(turn + 1)
              }}
            >
              <Undo2 size={17} />
              Undo
            </button>
          </div>
          <small role="status">
            {transition?.boosted ? (
              <strong className="boost-bonus">
                <Zap size={16} fill="currentColor" /> Double merge! +{transition.gain} · No new tile
              </strong>
            ) : transition?.gain ? (
              '+' + transition.gain + ' points. Merge two pairs in one slide to skip a new tile.'
            ) : (
              'Swipe or use the arrows to merge matching tiles into 2048.'
            )}
          </small>
        </>
      )}
    </>
  )
}
