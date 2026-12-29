import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, Gamepad2, Monitor, Trophy, UsersRound } from 'lucide-react'
import { avatars, games, modes, type Entry, type GameId } from '../shared/model'
import { invite } from './connection'
import { Cover } from './Art'
import { Portrait } from './Portrait'
import { minutes } from './catalog'

export type Setup = 'host' | 'join'
type Props = {
  step: Setup
  game: GameId
  tournament: boolean
  back: () => void
  connect: (entry: Entry) => void
  busy: boolean
  error: string
}
export function Menu({ game, step, tournament, back, connect, busy, error }: Props) {
  const create = step === 'host'
  const [name, setName] = useState('')
  const [code, setCode] = useState(location.search ? invite.replace(/\D/g, '').slice(0, 6) : '')
  const [avatar, setAvatar] = useState(() => Math.floor(Math.random() * avatars.length))
  const [mode, setMode] = useState<'quick' | 'cup'>(tournament ? 'cup' : 'quick')
  const [spectate, setSpectate] = useState(false)
  function enter(e: FormEvent) {
    e.preventDefault()
    const profile = { name, avatar }
    if (create) connect({ action: 'create', game, mode, profile: spectate ? null : profile })
    else connect({ action: 'join', code, profile })
  }
  return (
    <form className="panel setup flow" onSubmit={enter}>
      <div className="panel-title">
        <button className="icon" type="button" aria-label="Back" disabled={busy} onClick={back}>
          <ArrowLeft />
        </button>
        <h1>{create ? 'Create room' : 'Join room'}</h1>
      </div>
      {create ? (
        <>
          <div className="game-name">
            <Cover game={game} />
            <div>
              <h3>{games[game].name}</h3>
              <p>{games[game].pitch}</p>
            </div>
          </div>
          <fieldset>
            <legend>Game format</legend>
            <div className="grid2">
              {(['quick', 'cup'] as const).map((m) => (
                <button
                  type="button"
                  key={m}
                  className="option"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                >
                  {m === 'quick' ? <UsersRound /> : <Trophy />}
                  <b>{modes[m].name}</b>
                  <span>2–{modes[m].limit} players</span>
                  <span>
                    {m === 'quick' ? '8 rounds · ~' + minutes[game] + ' min' : '4 rounds per stage'}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Host role</legend>
            <div className="grid2">
              <button
                className="choice"
                type="button"
                aria-pressed={!spectate}
                onClick={() => setSpectate(false)}
              >
                <Gamepad2 />
                Play too
              </button>
              <button
                className="choice"
                type="button"
                aria-pressed={spectate}
                onClick={() => setSpectate(true)}
              >
                <Monitor />
                Spectate
              </button>
            </div>
          </fieldset>
        </>
      ) : (
        <>
          <p className="muted">Enter the six-digit code shared by your host.</p>
          <label>
            Room code
            <input
              className="code-input"
              autoFocus={!code}
              required
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]{6}"
              placeholder="000000"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </label>
        </>
      )}
      {!create || !spectate ? (
        <>
          <label>
            Nickname
            <input
              required
              autoFocus={!create && !!code}
              autoComplete="nickname"
              maxLength={16}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your display name"
            />
          </label>
          <fieldset>
            <legend>Choose your avatar</legend>
            <div className="avatars">
              {avatars.map((a, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={a}
                  aria-pressed={avatar === i}
                  onClick={() => setAvatar(i)}
                >
                  <Portrait index={i} />
                  {avatar === i && <Check />}
                </button>
              ))}
            </div>
          </fieldset>
        </>
      ) : (
        <p className="note">Manage the game and display live scores without taking a player seat.</p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="button primary" disabled={busy}>
        {busy ? 'Connecting…' : create ? 'Open lobby' : 'Join game'}
        <ArrowRight />
      </button>
    </form>
  )
}
