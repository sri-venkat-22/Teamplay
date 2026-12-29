import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Bookmark, CircleHelp, DoorOpen, Gamepad2, Trophy, Volume2, VolumeX, X } from 'lucide-react'
import { games, type GameId } from '../shared/model'
import { invite, useRoom } from './connection'
import { Menu, type Setup } from './Menu'
import { Library, gameIds, store, stored, type Section } from './Library'
import { Board, Room } from './Room'
import { Cover } from './Art'
import { Dialog } from './Dialog'
import './style.css'
import './library.css'
import './game.css'

function Help({ game, close }: { game: GameId; close: () => void }) {
  const [tab, setTab] = useState(game)
  return (
    <Dialog title="How to play" close={close}>
      <div className="help-tabs">
        {gameIds.map((id) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            <Cover game={id} />
            {games[id].name}
          </button>
        ))}
      </div>
      <ol className="how">
        {games[tab].steps.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ol>
      <details>
        <summary>Game formats</summary>
        <p>
          Play three practice rounds against four bots, or play eight quick rounds with colleagues. Tied
          leaders share first place.
        </p>
        <p>
          In tournaments, the top player at each table advances after four rounds. Scores reset each
          stage. Ties go to the best individual rounds, then a random draw. Everyone else can follow the
          scores.
        </p>
      </details>
      <button className="button primary" onClick={close}>
        Got it
      </button>
    </Dialog>
  )
}

// A short click generated on the device. There is no background music.
let audio: AudioContext | undefined
function pop() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const wave = audio.createOscillator(),
      gain = audio.createGain(),
      time = audio.currentTime
    wave.frequency.setValueAtTime(510, time)
    wave.frequency.exponentialRampToValueAtTime(160, time + 0.065)
    gain.gain.setValueAtTime(0.085, time)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085)
    wave.connect(gain).connect(audio.destination)
    wave.start(time)
    wave.stop(time + 0.09)
  } catch {
    /* Audio is optional. */
  }
}
const navigation = [
  ['games', 'Games', Gamepad2],
  ['tournaments', 'Tournaments', Trophy],
  ['saved', 'Saved', Bookmark],
] as const

function App() {
  const [section, setSection] = useState<Section>('games')
  const [step, setStep] = useState<Setup | null>(invite ? 'join' : null)
  const [game, pick] = useState<GameId>('meeting')
  const [help, setHelp] = useState<GameId | null>(null)
  const [scores, setScores] = useState(false)
  const [sound, setSound] = useState(stored('sound', true))
  const { state, send, busy, error, offset, connect, clear, setError } = useRoom()
  const browsing = !state && !step
  const playing = state?.me?.active && ['first', 'second', 'result'].includes(state.phase)
  useEffect(() => {
    if (state) {
      pick(state.game)
      setStep(null)
    }
    setScores(false)
    setHelp(null)
    window.scrollTo(0, 0)
  }, [state?.turn, state?.code, section, step])
  useEffect(() => {
    document.title =
      'Teamplay · ' +
      (state
        ? games[state.game].name
        : step === 'join'
          ? 'Join room'
          : step === 'host'
            ? 'Create room'
            : section === 'games'
              ? 'Game library'
              : section === 'saved'
                ? 'Saved games'
                : 'Tournaments')
  }, [state?.game, section, step])
  function go(to: Section) {
    setError('')
    setStep(null)
    setSection(to)
    if (location.search) history.replaceState(null, '', location.pathname)
  }
  function host(id: GameId) {
    pick(id)
    setError('')
    setStep('host')
  }
  return (
    <div
      className="app"
      onClickCapture={(e) => {
        if (sound && (e.target as HTMLElement).closest('button')) pop()
      }}
    >
      <header className="toolbar">
        <div className="bar-inner">
          <button className="wordmark" disabled={!!state} onClick={() => go('games')}>
            <img alt="" src="/mark.svg" />
            Teamplay
          </button>
          {browsing && (
            <nav aria-label="Main navigation">
              {navigation.map(([id, label, Icon]) => (
                <button
                  key={id}
                  onClick={() => go(id)}
                  aria-current={section === id ? 'page' : undefined}
                >
                  <Icon />
                  {label}
                </button>
              ))}
            </nav>
          )}
          <div className="tools">
            {playing && (
              <button className="scores" onClick={() => setScores(true)}>
                <Trophy />
                Scores
              </button>
            )}
            <button
              className="help"
              aria-label="How to play"
              title="How to play"
              onClick={() => setHelp(state?.game ?? game)}
            >
              <CircleHelp />
              <span>How to play</span>
            </button>
            <button
              className="audio"
              aria-label={sound ? 'Mute sounds' : 'Enable sounds'}
              title={sound ? 'Mute sounds' : 'Enable sounds'}
              onClick={() => {
                if (!sound) pop()
                setSound(!sound)
                store('sound', !sound)
              }}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            {browsing && (
              <button
                className="button primary join-room"
                onClick={() => {
                  setError('')
                  setStep('join')
                }}
              >
                <DoorOpen />
                Join room
              </button>
            )}
          </div>
        </div>
      </header>
      <main className={browsing ? 'browse' : 'inside'}>
        {state ? (
          <Room s={state} send={send} offset={offset} />
        ) : step ? (
          <Menu
            step={step}
            game={game}
            tournament={section === 'tournaments'}
            back={() => go(section)}
            connect={connect}
            busy={busy}
            error={error}
          />
        ) : (
          <Library
            key={section}
            section={section}
            host={host}
            explain={setHelp}
            showGames={() => go('games')}
            practice={(id) => {
              pick(id)
              connect({ action: 'create', game: id, mode: 'practice', profile: null })
            }}
          />
        )}
      </main>
      {error && (state || !step) && (
        <button className="toast" role="alert" onClick={() => setError('')}>
          {error}
          <X />
        </button>
      )}
      {busy && (
        <div className="veil">
          <div className="panel flow" role="status">
            {state ? 'Reconnecting…' : 'Connecting…'}
            <button className="link" onClick={clear}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {help && <Help game={help} close={() => setHelp(null)} />}
      {state && scores && (
        <Dialog title={games[state.game].name} close={() => setScores(false)}>
          <Board s={state} />
          <button className="button primary" onClick={() => setScores(false)}>
            Back to game
          </button>
        </Dialog>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
