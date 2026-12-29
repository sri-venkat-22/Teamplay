import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { SQUARES, type Color, type Move, type Square } from 'chess.js'
import { ArrowDownUp, ListOrdered, RotateCcw, Undo2 } from 'lucide-react'
import { ChessPiece, pieceNames } from './ChessPiece'
import { chessBot, chessResult, chessSlot, replay, resumeChess, type ChessSave } from './chessRules'
import { Dialog } from './Dialog'
import { store, stored } from './Library'
import type { LocalResult } from './catalog'

const names = { w: 'White', b: 'Black' }
const opposite = (color: Color) => (color === 'w' ? 'b' : 'w')

type Props = { bot: boolean; finish: (result: LocalResult) => void }

export function ChessGame({ bot, finish }: Props) {
  const slot = chessSlot(bot)
  const [match, setMatch] = useState(() => resumeChess(stored<ChessSave | null>(slot, null), 'w'))
  const { first, moves } = match
  const { game, history } = useMemo(() => replay(moves), [moves])
  const result = useMemo(() => chessResult(game, first), [game, first])
  const turn = game.turn()
  const last = history.at(-1)
  const waiting = !result && bot && turn !== first
  const players = bot ? ['You', 'Bot'] : ['Player 1', 'Player 2']
  const [bottom, setBottom] = useState<Color>(first)
  const [selected, select] = useState<Square | null>(null)
  const [promotion, setPromotion] = useState<Move[] | null>(null)
  const [showMoves, setShowMoves] = useState(false)
  const [focus, setFocus] = useState<Square>(first === 'w' ? 'e2' : 'e7')
  const pointer = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null)
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const squares = bottom === 'w' ? SQUARES : [...SQUARES].reverse()
  const legal = useMemo(
    () => (selected ? game.moves({ square: selected, verbose: true }) : []),
    [selected, game],
  )

  useEffect(() => {
    store(slot, result ? null : match)
    if (result) finish({ game: 'chess', mode: bot ? 'bot' : 'local', scores: result.scores })
  }, [slot, match, result, bot, finish])

  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => {
      const move = chessBot(game)
      if (move) play(move)
    }, 440)
    return () => clearTimeout(timer)
  }, [game, waiting])

  function play(move: Move) {
    select(null)
    setPromotion(null)
    setMatch({ first, moves: [...moves, move.lan] })
  }

  function choose(square: Square) {
    if (waiting || result) return
    const candidates = legal.filter((move) => move.to === square)
    if (candidates.length > 1) setPromotion(candidates)
    else if (candidates.length) play(candidates[0])
    else select(square !== selected && game.get(square)?.color === turn ? square : null)
  }

  function undo() {
    select(null)
    setMatch({ first, moves: moves.slice(0, bot && !waiting ? -2 : -1) })
  }

  function newGame(side: Color) {
    select(null)
    setMatch({ first: side, moves: [] })
    setBottom(side)
    setFocus(side === 'w' ? 'e2' : 'e7')
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    const { key, currentTarget } = event
    if (key === 'Escape') {
      select(null)
      return
    }
    const step: Record<string, number> = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }
    if (!Object.hasOwn(step, key)) return
    event.preventDefault()
    if ((key === 'ArrowLeft' && i % 8 === 0) || (key === 'ArrowRight' && i % 8 === 7)) return
    currentTarget.parentElement?.querySelectorAll('button')[i + step[key]]?.focus()
  }

  function player(color: Color) {
    const active = !result && turn === color
    const index = color === first ? 0 : 1
    return (
      <div className="chess-player">
        <ChessPiece type="k" color={color} />
        <b>{players[index]}</b> <span>{names[color]}</span>
        <div className="chess-captures">
          {history.map(
            (move, i) =>
              move.color === color &&
              move.captured && <ChessPiece key={i} type={move.captured} color={opposite(color)} />,
          )}
        </div>
        <span role="status">
          {active && (
            <strong className={game.isCheck() ? 'check' : ''}>
              {game.isCheck() ? 'In check' : waiting ? 'Thinking…' : bot ? 'Your turn' : 'To move'}
            </strong>
          )}
        </span>
      </div>
    )
  }

  return (
    <>
      {player(opposite(bottom))}
      <div className="chess-board" role="group" aria-label="Chessboard">
        {squares.map((square, i) => {
          const piece = game.get(square)
          const movable = !result && !waiting && piece?.color === turn
          const target = legal.find((move) => move.to === square)
          const checked = piece?.type === 'k' && piece.color === turn && game.isCheck()
          const moving = square === selected && drag
          return (
            <button
              key={square}
              data-square={square}
              className={[
                (Math.floor(i / 8) + i) % 2 ? 'dark' : 'light',
                movable ? 'movable' : '',
                target ? (target.captured ? 'capture' : 'destination') : '',
                last && (last.to === square || last.from === square) ? 'last' : '',
                checked ? 'checked' : '',
                moving ? 'dragging' : '',
              ].join(' ')}
              aria-label={
                square +
                ', ' +
                (piece ? names[piece.color] + ' ' + pieceNames[piece.type] : 'empty') +
                (checked ? ', in check' : '') +
                (target ? (target.captured ? ', capture' : ', legal move') : '')
              }
              aria-pressed={selected === square}
              tabIndex={focus === square ? 0 : -1}
              onFocus={() => setFocus(square)}
              onKeyDown={(e) => navigate(e, i)}
              onClick={(event) => {
                if (!event.detail || !pointer.current?.moved) choose(square)
                pointer.current = null
              }}
              onPointerDown={(event) => {
                pointer.current = null
                if (!movable || !event.isPrimary || event.button !== 0) return
                event.currentTarget.setPointerCapture(event.pointerId)
                pointer.current = {
                  id: event.pointerId,
                  x: event.clientX,
                  y: event.clientY,
                  moved: false,
                }
              }}
              onPointerMove={(event) => {
                const start = pointer.current
                if (
                  !start ||
                  start.id !== event.pointerId ||
                  !event.currentTarget.hasPointerCapture(start.id)
                )
                  return
                const x = event.clientX - start.x
                const y = event.clientY - start.y
                if (!start.moved && Math.hypot(x, y) < 6) return
                start.moved = true
                select(square)
                setDrag({ x, y })
              }}
              onPointerCancel={() => {
                pointer.current = null
                setDrag(null)
              }}
              onPointerUp={(event) => {
                if (!pointer.current?.moved || pointer.current.id !== event.pointerId) return
                setDrag(null)
                const to = document
                  .elementFromPoint(event.clientX, event.clientY)
                  ?.closest<HTMLButtonElement>('button[data-square]')?.dataset.square as
                  Square | undefined
                if (to && to !== square) choose(to)
              }}
            >
              {i % 8 === 0 && <span className="rank">{square[1]}</span>}
              {i >= 56 && <span className="file">{square[0]}</span>}
              {piece && (
                <span
                  className="chess-man"
                  style={
                    moving
                      ? { transform: 'translate(' + moving.x + 'px,' + moving.y + 'px)' }
                      : undefined
                  }
                >
                  <ChessPiece {...piece} />
                </span>
              )}
            </button>
          )
        })}
      </div>
      {player(bottom)}
      {result && (
        <div className="local-finish" role="status">
          <h2>
            {result.winner === null
              ? 'Draw'
              : result.winner === 0 && bot
                ? 'You win!'
                : players[result.winner] + ' wins!'}
          </h2>
          <small>
            {result.reason} ·{' '}
            {result.winner === null
              ? '20 pts each'
              : '60 pts for ' + (result.winner === 0 && bot ? 'you' : players[result.winner])}
          </small>
          <button className="button primary" onClick={() => newGame(opposite(first))}>
            <RotateCcw size={18} />
            Play again
          </button>
        </div>
      )}
      <div className="chess-actions">
        {bot && first === 'w' && !moves.length ? (
          <button className="link" onClick={() => newGame('b')}>
            Play black
          </button>
        ) : (
          <button
            className="link"
            onClick={undo}
            disabled={!!result || moves.length <= (bot && first === 'b' ? 1 : 0)}
          >
            <Undo2 size={17} /> Undo
          </button>
        )}
        <button
          className="link"
          onClick={() => setShowMoves(true)}
          disabled={!last}
          aria-label="Move history"
        >
          <ListOrdered size={17} />{' '}
          {last ? Math.ceil(moves.length / 2) + (last.color === 'w' ? '. ' : '… ') + last.san : 'Moves'}
        </button>
        <button className="link" onClick={() => setBottom(opposite(bottom))}>
          <ArrowDownUp size={17} /> Flip
        </button>
      </div>
      {promotion && (
        <Dialog title="Promote your pawn" close={() => setPromotion(null)}>
          <div className="chess-promote">
            {promotion.map((m) => (
              <button key={m.promotion} onClick={() => play(m)}>
                <ChessPiece type={m.promotion!} color={turn} />
                {pieceNames[m.promotion!]}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {showMoves && (
        <Dialog title="Move history" close={() => setShowMoves(false)}>
          <ol className="chess-history">
            {history.map(
              (move, i) =>
                i % 2 === 0 && (
                  <li key={i}>
                    <span>{i / 2 + 1}.</span>
                    <b>{move.san}</b>
                    <b>{history[i + 1]?.san}</b>
                  </li>
                ),
            )}
          </ol>
        </Dialog>
      )}
    </>
  )
}
