import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  DoorOpen,
  Frown,
  Gamepad2,
  Monitor,
  Plus,
  Trophy,
  Users,
} from 'lucide-react'
import { avatars, games, modes } from '../shared/model'
import type { Entry, GameId, Mode } from '../shared/model'
import { Art, Title } from './Art'
import { invite } from './connection'

function TileName({ game }: { game: GameId }) {
  const title = games[game].name
  const split = title.lastIndexOf(' ')
  return (
    <b>
      {title.slice(0, split)} <span>{title.slice(split + 1)}</span>
    </b>
  )
}

const gameIds = Object.keys(games) as GameId[]
type Props = {
  game: GameId
  pick: (g: GameId) => void
  connect: (entry: Entry) => void
  busy: boolean
  error: string
  dismiss: () => void
}

export function Menu({ game, pick, connect, busy, error, dismiss }: Props) {
  const [step, setStep] = useState<'home' | 'create' | 'join'>(
    invite && location.search ? 'join' : 'home',
  )
  const [name, setName] = useState('')
  const [code, setCode] = useState(invite.replace(/\D/g, '').slice(0, 6))
  const [avatar, setAvatar] = useState(() => Math.floor(Math.random() * avatars.length))
  const [mode, setMode] = useState<Mode>('quick')
  const [spectate, setSpectate] = useState(false)
  function swap(next: typeof step) {
    dismiss()
    setStep(next)
    if (next === 'home') history.replaceState(null, '', location.pathname)
  }
  function enter(e: FormEvent) {
    e.preventDefault()
    const profile = { name, avatar }
    if (step === 'create') connect({ action: 'create', game, mode, profile: spectate ? null : profile })
    else connect({ action: 'join', code, profile })
  }
  const warning = error && (
    <div className="error" role="alert">
      <Frown size={19} />
      {error}
    </div>
  )
  if (step === 'home') {
    return (
      <div className="home">
        <Title />
        <section className="panel menu">
          <h2 className="divider">Pick a game</h2>
          <div className="tiles">
            {gameIds.map((id) => (
              <button
                key={id}
                className={'tile ' + id}
                aria-pressed={game === id}
                onClick={() => {
                  pick(id)
                  dismiss()
                }}
              >
                <Art kind={id} />
                <TileName game={id} />
                {id === game && (
                  <span className="tick">
                    <Check strokeWidth={4} size={16} />
                  </span>
                )}
              </button>
            ))}
          </div>
          <p className="pitch" aria-live="polite">
            {games[game].pitch}
          </p>
          <div className="main-actions">
            <button className="button coral" disabled={busy} onClick={() => swap('create')}>
              <Plus />
              Create room
            </button>
            <button className="button yellow" disabled={busy} onClick={() => swap('join')}>
              <DoorOpen />
              Join room
            </button>
          </div>
          <button
            className="link practice"
            disabled={busy}
            onClick={() => connect({ action: 'create', game, mode: 'practice', profile: null })}
          >
            <Bot />
            {busy ? 'Connecting…' : 'Practice with bots'}
          </button>
          {warning}
        </section>
      </div>
    )
  }
  const create = step === 'create'
  return (
    <form className="panel setup flow" onSubmit={enter}>
      <div className="panel-title">
        <button
          className="icon"
          type="button"
          aria-label="Back"
          disabled={busy}
          onClick={() => swap('home')}
        >
          <ArrowLeft />
        </button>
        <h2>{create ? 'Create room' : 'Join room'}</h2>
      </div>
      {create ? (
        <>
          <div className={'game-name ' + game}>
            <Art kind={game} />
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
                  {m === 'quick' ? <Users /> : <Trophy />}
                  <b>{modes[m].name}</b>
                  <span>2–{modes[m].limit} players</span>
                  <span>{m === 'quick' ? '8 rounds · ~5 min' : '4 rounds per stage'}</span>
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
        <label>
          Room code
          <input
            className="code-input"
            autoFocus={!code}
            required
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9]{6}"
            placeholder="6 digits"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
        </label>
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
              placeholder="Your name"
            />
          </label>
          <fieldset>
            <legend>Choose your avatar</legend>
            <div className="avatars">
              {avatars.map((a, i) => (
                <button key={a} type="button" aria-pressed={avatar === i} onClick={() => setAvatar(i)}>
                  {a}
                </button>
              ))}
            </div>
          </fieldset>
        </>
      ) : (
        <p>Show this screen to the group. You’ll manage the game and watch the scores.</p>
      )}
      {warning}
      <button className="button coral" disabled={busy}>
        {busy ? 'Connecting…' : create ? 'Open lobby' : 'Join game'}
        <ArrowRight />
      </button>
    </form>
  )
}
