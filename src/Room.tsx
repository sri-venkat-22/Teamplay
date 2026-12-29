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
import { avatars, games, modes } from '../shared/model'
import type { State } from '../shared/model'
import { Art, QR } from './Art'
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
        title: 'Canteen Chaos',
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
function Lobby({ s, send }: GameProps) {
  const mode = modes[s.mode]
  const needs = 2 - s.standings.length
  const away = s.standings.some((p) => !p.online)
  return (
    <>
      <div className={'game-name ' + s.game}>
        <Art kind={s.game} />
        <div>
          <h2>{games[s.game].name}</h2>
          <p>
            {mode.name} · {s.mode === 'cup' ? '4 rounds per stage' : '8 rounds'}
          </p>
        </div>
      </div>
      <Invite s={s} />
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
            {avatars[p.avatar]} {p.name}
            {s.me?.name === p.name ? ' (you)' : ''}
            {!p.online ? ' · away' : ''}
            {p.name === s.hostName && <Crown size={15} />}
            {s.host && p.name !== s.me?.name && (
              <button
                aria-label={'Remove ' + p.name}
                onClick={() => {
                  if (confirm('Remove ' + p.name + ' from this lobby?'))
                    send({ action: 'remove', name: p.name })
                }}
              >
                <X size={15} />
              </button>
            )}
          </span>
        ))}
        {!s.standings.length && <p>Invite players with the code or QR.</p>}
      </div>
      {s.host ? (
        <button
          className="button coral"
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
        <small>One winner advances per table. Scores reset each stage. Everyone else can watch.</small>
      )}
    </>
  )
}

export function Board({ s }: { s: State }) {
  const active = s.standings.filter((p) => p.active)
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
          <h3>{s.mode === 'cup' ? 'Players still in' : 'Standings'}</h3>
          <ol className="list">
            {active.map((p) => (
              <li key={p.name} className={s.me?.name === p.name ? 'mine' : ''}>
                <span>{s.mode === 'cup' ? 'T' + (p.table + 1) : '#' + p.rank}</span>
                <b>
                  {avatars[p.avatar]} {p.name}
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
      {done &&
        (s.host ? (
          <button className="button coral" onClick={() => send({ action: 'reset' })}>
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
  return (
    <section className="panel room flow">
      {!lobby && (
        <div className="room-header">
          <strong>{games[s.game].name}</strong>
          <span>{s.mode === 'practice' ? 'Practice · 4 bots' : 'Room ' + s.code}</span>
        </div>
      )}
      {lobby ? (
        <Lobby s={s} send={send} />
      ) : (
        <>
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
          <button
            className="link"
            onClick={() => {
              if (
                done ||
                (!s.host && lobby) ||
                confirm(
                  s.mode === 'practice'
                    ? 'Leave this practice game?'
                    : 'Leave this room and pass hosting to another player, if available?',
                )
              )
                send({ action: 'leave' })
            }}
          >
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
            onClick={() => {
              if (confirm('End this game for everyone and clear scores?')) send({ action: 'reset' })
            }}
          >
            End game
          </button>
        )}
      </div>
    </section>
  )
}
