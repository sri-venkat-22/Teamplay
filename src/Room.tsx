import { OfficePlay } from './OfficePlay'
import { useState } from 'react'
import {
  ArrowRight,
  Copy,
  Crown,
  LogOut,
  Play as PlayIcon,
  RotateCcw,
  Share2,
  Trophy,
  X,
} from 'lucide-react'
import { games, modes, type Move } from '../shared/model'
import type { State } from '../shared/model'
import { Portrait } from './Portrait'
import { ConversationStarter } from './Sync'
import { Dialog } from './Dialog'
import { Cover, QR } from './Art'
import { Play, RoundBar, type GameProps } from './Play'

function Invite({ s }: { s: State }) {
  const [manual, setManual] = useState(false)
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(s.invite)
      setCopied(true)
      setTimeout(() => setCopied(false), 2300)
    } catch {
      setManual(true)
    }
  }
  async function share() {
    try {
      await navigator.share({
        title: 'Teamplays',
        text: 'Join my ' + games[s.game].name + ' room!',
        url: s.invite,
      })
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setManual(true)
    }
  }
  return (
    <div className="invite">
      <QR link={s.invite} />
      <div>
        <strong>Room code</strong>
        <div className="digits">{s.code}</div>
        <div className="row">
          <button className="link" onClick={copy}>
            <Copy size={17} />
            {copied ? 'Copied!' : 'Copy link'}
          </button>
          {typeof navigator.share === 'function' && (
            <button className="link" onClick={share}>
              <Share2 size={17} />
              Share
            </button>
          )}
        </div>
      </div>
      {manual && (
        <input
          aria-label="Invite link"
          readOnly
          autoFocus
          onFocus={(e) => e.target.select()}
          value={s.invite}
        />
      )}
    </div>
  )
}
function Lobby({ s, send, remove }: GameProps & { remove: (name: string) => void }) {
  const mode = modes[s.mode]
  const needs = 2 - s.standings.length
  const away = s.standings.some((p) => !p.online)
  return (
    <>
      <div className="game-name">
        <Cover game={s.game} />
        <div>
          <h2>{games[s.game].name}</h2>
          <p>
            {mode.name} · {s.mode === 'cup' ? '4 rounds per stage' : '8 rounds'}
          </p>
        </div>
      </div>
      <div className="lobby-grid">
        <Invite s={s} />
        <div className="flow guests">
          <p className="muted">{games[s.game].pitch}</p>
          <div className="lobby-count">
            <b>
              Players ({s.standings.length}/{mode.limit})
            </b>
            <span>{!s.me ? 'Hosting as spectator' : s.host ? 'Hosting & playing' : 'You’re in!'}</span>
          </div>
          <div className="roster">
            {s.standings.map((p) => (
              <span key={p.name} className={p.online ? '' : 'offline'}>
                <Portrait index={p.avatar} /> {p.name}
                {s.me?.name === p.name ? ' (you)' : ''}
                {!p.online ? ' · away' : ''}
                {p.name === s.hostName && <Crown size={15} />}
                {s.host && p.name !== s.me?.name && (
                  <button aria-label={'Remove ' + p.name} onClick={() => remove(p.name)}>
                    <X size={15} />
                  </button>
                )}
              </span>
            ))}
            {!s.standings.length && <p>Invite players with the code or QR.</p>}
          </div>
          {s.host ? (
            <button
              className="button primary"
              disabled={needs > 0 || away}
              onClick={() => send({ action: 'start' })}
            >
              {needs > 0 ? (
                'Waiting for ' + needs + ' more'
              ) : away ? (
                'Waiting for offline players'
              ) : (
                <>
                  <PlayIcon fill="currentColor" />
                  Start game
                </>
              )}
            </button>
          ) : (
            <p className="note">Waiting for the host to start…</p>
          )}
          {s.mode === 'cup' && (
            <small>
              One winner advances per table. Scores reset each stage. Everyone else can watch.
            </small>
          )}
        </div>
      </div>
    </>
  )
}

export function Board({ s }: { s: State }) {
  const [showAll, setShowAll] = useState(false)
  const personalTable = s.mode === 'cup' && s.tables > 1 && s.me?.active && !showAll
  const active = s.standings.filter((p) => p.active && (!personalTable || p.table === s.me?.table))
  const last = s.history.at(-1)
  const showWinners = s.phase === 'break' || s.phase === 'done'
  return (
    <div className="standings">
      {s.mode === 'cup' && last && (
        <div className="brackets">
          {s.history.map((stage, i) => (
            <details key={i} open={stage === last && showWinners}>
              <summary>
                {stage.length === 1 ? 'Final' : 'Stage ' + (i + 1) + ' · ' + stage.length + ' winners'}
              </summary>
              <ol className="list">
                {stage.map((match, j) => (
                  <li
                    className={'match ' + (match.players.includes(s.me?.name ?? '') ? 'mine' : '')}
                    key={j}
                  >
                    <span>Table {j + 1}</span>
                    <b>
                      {match.winner}
                      {match.drawn ? ' (draw)' : ''}
                    </b>
                    <strong>
                      {match.score} {match.score === 1 ? 'pt' : 'pts'}
                    </strong>
                    <small>{match.players.join(' · ')}</small>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      )}
      {!['done', 'break'].includes(s.phase) || s.mode !== 'cup' ? (
        <>
          <div className="standing-title">
            <h3>
              {personalTable
                ? 'Table ' + (s.me!.table + 1)
                : s.mode === 'cup'
                  ? 'Players still in'
                  : 'Standings'}
            </h3>
            {s.mode === 'cup' && s.tables > 1 && s.me?.active && (
              <button className="link" onClick={() => setShowAll(!showAll)}>
                {personalTable ? 'All tables' : 'My table'}
              </button>
            )}
          </div>
          <ol className="list">
            {active.map((p) => (
              <li key={p.name} className={s.me?.name === p.name ? 'mine' : ''}>
                {!personalTable && <span>{s.mode === 'cup' ? 'T' + (p.table + 1) : '#' + p.rank}</span>}
                <b className="player">
                  <Portrait index={p.avatar} /> {p.name}
                  {s.me?.name === p.name && s.mode !== 'practice' ? ' (you)' : ''}
                </b>
                <strong>
                  {p.score} {p.score === 1 ? 'pt' : 'pts'}
                </strong>
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </div>
  )
}

function Summary({ s, send }: GameProps) {
  const actions = {
    sync: ['Picking favourites', 'Guessing hidden picks'],
    meeting: ['Studying the call', 'Finding changes'],
    pitch: ['Building pitches', 'Voting'],
    mystery: ['Passing records', 'Solving cases'],
    lunch: ['Choosing stalls', 'Staying or switching'],
    poll: ['Voting', 'Predicting the result'],
    emoji: ['Sending clues', 'Decoding missions'],
  }[s.game]
  const done = s.phase === 'done'
  const pause = s.phase === 'break'
  const winners = s.standings.filter((p) => p.active && p.rank === 1)
  const cup = s.mode === 'cup'
  const champ = cup ? s.history.at(-1)?.[0].winner : winners[0]?.name
  const title = done
    ? cup || winners.length === 1
      ? s.mode === 'practice' && champ === 'You'
        ? 'You win!'
        : champ + ' wins!'
      : 'It’s a tie!'
    : pause
      ? 'Stage ' + s.stage + ' complete'
      : 'Watching live'
  return (
    <>
      <div className="flow summary" role="status">
        {done && <Trophy className="trophy" size={60} />}
        <h2>{title}</h2>
        {done ? (
          <p>
            {cup
              ? 'Office knockout champion'
              : winners.length > 1
                ? winners.length + ' players share first place.'
                : 'Top score · ' + winners[0]?.score + ' points'}
          </p>
        ) : pause ? (
          <p>
            {s.me?.active ? 'You advanced! ' : s.me ? 'You’re spectating now. ' : ''}The next stage
            starts automatically.
          </p>
        ) : (
          <p>
            {s.me && !s.me.active ? 'You’re out of the bracket. ' : ''}
            {s.tables} {s.tables === 1 ? 'table' : 'tables'} ·{' '}
            {s.phase === 'first' ? actions[0] : s.phase === 'second' ? actions[1] : 'Round results'}
          </p>
        )}
      </div>
      {done && <ConversationStarter s={s} />}
      {done &&
        (s.host ? (
          <button className="button primary" onClick={() => send({ action: 'reset' })}>
            <RotateCcw />
            {s.mode === 'practice' ? 'Play again' : 'Reopen lobby'}
          </button>
        ) : (
          <p className="note">Stay for a rematch or return home.</p>
        ))}
      <Board s={s} />
    </>
  )
}

export function Room({ s, send, offset }: GameProps & { offset: number }) {
  const lobby = s.phase === 'lobby'
  const done = s.phase === 'done'
  const playing = s.me?.active && !lobby && !done && s.phase !== 'break'
  const [confirmation, ask] = useState<{
    title: string
    detail: string
    label: string
    move: Move
  } | null>(null)
  function leave() {
    if (done || (!s.host && lobby)) return send({ action: 'leave' })
    ask({
      title: 'Leave ' + (s.mode === 'practice' ? 'practice?' : 'room?'),
      detail:
        s.mode === 'practice'
          ? 'This practice session will end.'
          : s.host
            ? 'Another player takes over as host if one is available.'
            : 'You’ll stop following this tournament.',
      label: 'Leave',
      move: { action: 'leave' },
    })
  }
  return (
    <div className={'arena ' + (playing ? 'in-play' : lobby ? 'lobby' : '')}>
      <section className="panel room flow">
        {lobby ? (
          <Lobby
            s={s}
            send={send}
            remove={(name) =>
              ask({
                title: 'Remove player?',
                detail: name + ' will need to rejoin if you want to play together.',
                label: 'Remove',
                move: { action: 'remove', name },
              })
            }
          />
        ) : (
          <>
            <div className="room-header">
              <Cover game={s.game} />
              <strong>{games[s.game].name}</strong>
              <span>{s.mode === 'practice' ? 'Practice · 4 bots' : 'Room ' + s.code}</span>
            </div>
            {!done && <RoundBar s={s} offset={offset} />}
            {playing ? (
              s.play.office ? (
                <OfficePlay key={s.turn} s={s} send={send} />
              ) : (
                <Play key={s.turn} s={s} send={send} />
              )
            ) : (
              <Summary s={s} send={send} />
            )}
          </>
        )}
        <div className="room-actions">
          {(lobby || done || s.mode === 'practice' || (s.me && !s.me.active)) && (
            <button className="link" onClick={leave}>
              {done ? (
                <>
                  <ArrowRight size={17} />
                  Home
                </>
              ) : (
                <>
                  <LogOut size={17} />
                  Leave
                </>
              )}
            </button>
          )}
          {s.host && !lobby && !done && s.mode !== 'practice' && (
            <button
              className="link"
              onClick={() =>
                ask({
                  title: 'End game?',
                  detail: 'Everyone will return to the lobby and scores will be cleared.',
                  label: 'End game',
                  move: { action: 'reset' },
                })
              }
            >
              End game
            </button>
          )}
        </div>
      </section>
      {playing && (
        <aside className="panel rail flow">
          <Board s={s} />
          <details>
            <summary>Round rules</summary>
            <ol className="how">
              {games[s.game].steps.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ol>
          </details>
        </aside>
      )}
      {confirmation && (
        <Dialog title={confirmation.title} close={() => ask(null)}>
          <p>{confirmation.detail}</p>
          <div className="grid2">
            <button className="button secondary" onClick={() => ask(null)}>
              Cancel
            </button>
            <button
              className="button danger"
              onClick={() => {
                send(confirmation.move)
                ask(null)
              }}
            >
              {confirmation.label}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
