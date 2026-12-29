import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Bot,
  Circle,
  Diamond,
  Heart,
  Moon,
  RotateCcw,
  Sparkle,
  UsersRound,
  X,
} from 'lucide-react'
import { localGames, type LocalId, type LocalResult } from './catalog'
import {
  colours,
  shapes,
  matches,
  newPrism,
  playCard,
  prismBot,
  prismTurns,
  valueOfCard,
  winner,
  xoxBot,
  type Mark,
  type Card,
} from './localRules'
import { Sudoku } from './Sudoku'
import { Boost } from './Boost'
import { ChessGame } from './ChessGame'
import { chessSlot } from './chessRules'
import { store, stored } from './Library'
import { Dialog } from './Dialog'

type Finish = (result: LocalResult) => void
type DuelProps = { bot: boolean; starter: number; finish: Finish; again: () => void }
const sides = (bot: boolean) => (bot ? ['You', 'Bot'] : ['Player 1', 'Player 2'])

function Scores({
  bot,
  scores,
  turn,
  marks = false,
}: {
  bot: boolean
  scores: number[]
  turn: number
  marks?: boolean
}) {
  return (
    <div className="duel-scores">
      {sides(bot).map((name, i) => (
        <div key={i} className={turn === i ? 'current' : ''}>
          {marks && (i ? <Circle /> : <X />)} {name}
          <b>{scores[i]} pts</b>
        </div>
      ))}
    </div>
  )
}

function FinishLine({ bot, scores, again }: Pick<DuelProps, 'bot' | 'again'> & { scores: number[] }) {
  const winning = scores[0] > scores[1] ? 0 : 1
  return (
    <div role="status" className="local-finish">
      <h2>
        {scores[0] === scores[1]
          ? 'It’s a draw!'
          : bot && winning === 0
            ? 'You win!'
            : sides(bot)[winning] + ' wins!'}
      </h2>
      <button className="button primary" onClick={again}>
        <RotateCcw size={18} />
        Play again
      </button>
    </div>
  )
}

function Xox({ bot, starter, finish, again }: DuelProps) {
  const [board, setBoard] = useState<Mark[]>(() => Array(9).fill(''))
  const line = winner(board)
  const done = !!line || !board.includes('')
  const turn = (starter + board.filter(Boolean).length) % 2
  const waiting = bot && turn === 1
  const scores = line ? (board[line[0]] === 'X' ? [10, 0] : [0, 10]) : done ? [3, 3] : [0, 0]
  useEffect(() => {
    if (done) {
      finish({ game: 'xox', mode: bot ? 'bot' : 'local', scores })
    } else if (waiting) {
      const timer = setTimeout(() => {
        const choice = xoxBot(board)
        setBoard(board.map((mark, i) => (choice === i ? 'O' : mark)))
      }, 480)
      return () => clearTimeout(timer)
    }
  }, [board])
  return (
    <>
      <Scores bot={bot} scores={scores} turn={done ? -1 : turn} marks />
      {!done && (
        <p role="status">
          {waiting
            ? 'Bot is thinking…'
            : bot
              ? 'Your turn · Place an X'
              : sides(bot)[turn] + '’s turn · ' + (turn ? 'O' : 'X')}
        </p>
      )}
      <div className="xox-board">
        {board.map((mark, i) => (
          <button
            key={i}
            disabled={done || waiting || !!mark}
            aria-label={'Square ' + (i + 1) + (mark ? ', ' + mark : '')}
            className={line?.includes(i) ? 'won' : ''}
            onClick={() => setBoard(board.map((m, j) => (j === i ? (turn ? 'O' : 'X') : m)))}
          >
            {mark === 'X' ? (
              <X size={74} strokeWidth={3} />
            ) : mark === 'O' ? (
              <Circle size={62} strokeWidth={3} />
            ) : null}
          </button>
        ))}
      </div>
      {done ? (
        <FinishLine bot={bot} scores={scores} again={again} />
      ) : (
        <small>Three in a row wins 10 points. A draw earns 3 each.</small>
      )}
    </>
  )
}

const sigils = [Moon, Heart, Sparkle, Diamond]
function cardLabel(c: Card) {
  return colours[c.colour] + ' ' + shapes[c.shape]
}
export function PrismCard({ card }: { card: Card }) {
  const Icon = sigils[card.shape]
  return (
    <span aria-hidden="true" className={'prism-card hue' + card.colour}>
      <i>{'Ⅰ'.repeat(card.colour + 1)}</i>
      <Icon fill="currentColor" size={42} />
    </span>
  )
}

function Prism({ bot, starter, finish, again }: DuelProps) {
  const [board, setBoard] = useState(newPrism)
  const [index, select] = useState<number | null>(null)
  const { targets, hand, turn } = board
  const active = (turn + starter) % 2
  const scores = starter ? [...board.scores].reverse() : board.scores
  const done = turn === prismTurns
  const waiting = bot && active === 1
  const selected = index === null ? null : hand[index]
  useEffect(() => {
    if (done) {
      finish({ game: 'prism', mode: bot ? 'bot' : 'local', scores })
    } else if (waiting) {
      const timer = setTimeout(() => setBoard(prismBot(board)), 850)
      return () => clearTimeout(timer)
    }
  }, [board])
  return (
    <>
      <Scores bot={bot} turn={done ? -1 : active} scores={scores} />
      <div className="prism-table">
        <small>{done ? 'Final score' : 'Round ' + (Math.floor(turn / 2) + 1) + ' of 6'}</small>
        <div className="crystals">
          {targets.map((c, i) => (
            <button
              key={i}
              aria-label={'Crystal ' + (i + 1) + ', ' + cardLabel(c)}
              disabled={!selected || !matches(c, selected) || waiting || done}
              onClick={() => {
                setBoard(playCard(board, index!, i))
                select(null)
              }}
            >
              <PrismCard card={c} />
              <span>{cardLabel(c)}</span>
            </button>
          ))}
        </div>
        <p role="status">
          {done
            ? 'All cards played'
            : waiting
              ? 'Bot is choosing…'
              : selected
                ? 'Pick a glowing crystal to replace'
                : bot
                  ? 'Your turn · Pick a card'
                  : sides(bot)[active] + ' · Pick a card'}
        </p>
      </div>
      {done ? (
        <FinishLine bot={bot} scores={scores} again={again} />
      ) : (
        <>
          <div className="hand">
            {hand.map((c, i) => {
              const pts = valueOfCard(c, targets)
              return (
                <button
                  key={i}
                  disabled={waiting || !pts}
                  aria-label={cardLabel(c) + ', ' + pts + ' points'}
                  aria-pressed={index === i}
                  onClick={() => select(index === i ? null : i)}
                >
                  <PrismCard card={c} />
                  <b>{pts ? '+' + pts : '—'}</b>
                </button>
              )
            })}
          </div>
          <small>
            {board.refreshed && 'No match, so the hand refreshed. '}Match a colour or symbol for 1 point.
            Fit both crystals for 3.
          </small>
        </>
      )}
    </>
  )
}

export function LocalGame({ id, onFinish, back }: { id: LocalId; onFinish: Finish; back: () => void }) {
  const [bot, setBot] = useState(() => id !== 'chess' || stored<string>('chess-mode', 'bot') !== 'local')
  const [round, setRound] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const Game = id === 'xox' ? Xox : id === 'chess' ? ChessGame : Prism
  function restart(change: boolean) {
    if (id === 'boost') store('boost', null)
    if (id === 'chess') {
      if (change) store('chess-mode', bot ? 'local' : 'bot')
      else store(chessSlot(bot), null)
    }
    if (change) setBot(!bot)
    setRound(round + 2 - (round % 2))
    setConfirm(false)
  }
  return (
    <section className={'panel flow local-game ' + id}>
      <div className="panel-title">
        <button className="icon" onClick={back} aria-label="Back to games">
          <ArrowLeft />
        </button>
        <h1>{localGames[id].name}</h1>
        {id !== 'sudoku' && (
          <button className="icon right" onClick={() => setConfirm(true)} aria-label="Restart game">
            <RotateCcw />
          </button>
        )}
      </div>
      {id === 'sudoku' ? (
        <Sudoku onFinish={onFinish} />
      ) : id === 'boost' ? (
        <Boost key={round} finish={onFinish} again={() => restart(false)} />
      ) : (
        <>
          <div className="mode-switch">
            <button aria-pressed={bot} onClick={() => !bot && restart(true)}>
              <Bot />
              Vs bot
            </button>
            <button aria-pressed={!bot} onClick={() => bot && restart(true)}>
              <UsersRound />
              Pass &amp; play
            </button>
          </div>
          <Game
            key={round}
            starter={round % 2}
            bot={bot}
            finish={onFinish}
            again={() => setRound(round + 1)}
          />
        </>
      )}
      {confirm && (
        <Dialog title="Restart game?" close={() => setConfirm(false)}>
          <p>This clears the current board. Completed games stay on the leaderboard.</p>
          <div className="grid2">
            <button className="button secondary" onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button className="button primary" onClick={() => restart(false)}>
              Restart
            </button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
