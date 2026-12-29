import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  ArrowUpRight,
  DoorOpen,
  Frown,
  Gamepad2,
  Monitor,
  Clock3,
  Trophy,
  Users,
} from 'lucide-react'
import { avatars, games, modes } from '../shared/model'
import type { Entry, GameId, Mode } from '../shared/model'
import { Art } from './Art'
import { officeIds, isOffice } from '../shared/office'
import { invite } from './connection'

const minutes = { meeting: 4, pitch: 7, mystery: 6, lunch: 5, poll: 5, emoji: 5 }
const themes = { meeting: 'Observation', pitch: 'Creativity', mystery: 'Deduction' }
const breaks = ['lunch', 'poll', 'emoji'] as const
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
    function card(id: GameId) {
      const office = isOffice(id)
      return (
        <article className={'game-card ' + (office ? 'feature' : 'compact')} key={id}>
          <div className={'card-art ' + id}>
            <Art kind={id} />
          </div>
          <div className="card-content">
            {office && (
              <div className="meta">
                <span>{themes[id]}</span>
                <span>
                  <Clock3 size={15} />
                  {minutes[id]} min
                </span>
              </div>
            )}
            <h2>{games[id].name}</h2>
            <p>{games[id].pitch}</p>
            <div className="card-actions">
              <button
                disabled={busy}
                className="host"
                aria-label={'Host ' + games[id].name}
                onClick={() => {
                  pick(id)
                  swap('create')
                }}
              >
                Host game <ArrowUpRight size={17} />
              </button>
              <button
                disabled={busy}
                className="practice"
                aria-label={'Practice ' + games[id].name}
                onClick={() => {
                  pick(id)
                  connect({ action: 'create', game: id, mode: 'practice', profile: null })
                }}
              >
                <Bot size={19} />
                Practice
              </button>
            </div>
          </div>
        </article>
      )
    }
    return (
      <div className="library">
        <div className="library-head">
          <div>
            <h1>Team games</h1>
            <p>Play in groups of 2–10 or host a knockout for up to 100.</p>
          </div>
          <button className="join-room" disabled={busy} onClick={() => swap('join')}>
            <DoorOpen size={20} />
            Join room
          </button>
        </div>
        {warning}
        <section aria-label="Team games" className="shelf">
          {officeIds.map(card)}
        </section>
        <h2 className="section-name">Quick breaks</h2>
        <section aria-label="Quick breaks" className="shelf breaks">
          {breaks.map(card)}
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
