import '@fontsource/titan-one/latin-400.css'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CircleHelp, Coffee, Trophy, Volume2, VolumeX, X } from 'lucide-react'
import { isOffice } from '../shared/office'
import { games, type GameId } from '../shared/model'
import { useRoom } from './connection'
import { Menu } from './Menu'
import { Board, Room } from './Room'
import { Art } from './Art'
import './style.css'
import './office.css'

function Help({ game, close }: { game: GameId; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState(game)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className="panel"
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
    >
      <div className="flow">
        <div className="panel-title">
          <h2>How to play</h2>
          <button aria-label="Close" className="icon right" onClick={() => ref.current?.close()}>
            <X />
          </button>
        </div>
        <div className="help-tabs">
          {(Object.keys(games) as GameId[]).map((id) => (
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
              <Art kind={id} />
              {games[id].name}
            </button>
          ))}
        </div>
        <ol className="how">
          {games[tab].steps.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ol>
        <p className="muted">
          Choices save as you go. Lock early to speed things up. The highest score after 8 rounds wins a
          quick game.
        </p>
        <details>
          <summary>How knockouts work</summary>
          <p>
            Up to 100 colleagues compete at tables of 2–5. After 4 rounds the leader at each table
            advances with a fresh score. Ties go to the best individual rounds, then a random draw.
            Everyone else can spectate until one champion remains.
          </p>
        </details>
        <button className="button yellow" onClick={() => ref.current?.close()}>
          Got it
        </button>
      </div>
    </dialog>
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
function App() {
  const [game, pick] = useState<GameId>('meeting')
  const [help, setHelp] = useState(false)
  const scores = useRef<HTMLDialogElement>(null)
  const [sound, setSound] = useState(true)
  const { state, send, busy, error, offset, connect, clear, setError } = useRoom()
  useEffect(() => {
    if (state) pick(state.game)
    scores.current?.close()
    window.scrollTo(0, 0)
  }, [state?.turn, state?.code])
  return (
    <div
      className={'app ' + (state && !isOffice(state.game) ? 'classic' : 'studio')}
      onClickCapture={(e) => {
        if (sound && (e.target as HTMLElement).closest('button')) pop()
      }}
    >
      {state?.me?.active && ['first', 'second', 'result'].includes(state.phase) && (
        <>
          <button className="pill scores" onClick={() => scores.current?.showModal()}>
            <Trophy size={19} />
            Scores
          </button>
          <dialog className="panel" ref={scores}>
            <div className="flow">
              <div className="panel-title">
                <h2>{games[state.game].name}</h2>
                <button
                  className="icon right"
                  aria-label="Close scores"
                  onClick={() => scores.current?.close()}
                >
                  <X />
                </button>
              </div>
              <Board s={state} />
              <button className="button yellow" onClick={() => scores.current?.close()}>
                Back to game
              </button>
            </div>
          </dialog>
        </>
      )}
      <header className="toolbar">
        <div className="wordmark">
          <span>
            <Coffee size={22} />
          </span>
          Canteen Chaos
        </div>
        <button className="pill" aria-label="How to play" onClick={() => setHelp(true)}>
          <CircleHelp size={20} />
          <span>How to play</span>
        </button>
        <button
          className="pill audio"
          aria-label={sound ? 'Mute sounds' : 'Enable sounds'}
          onClick={() => {
            if (!sound) pop()
            setSound(!sound)
          }}
        >
          {sound ? <Volume2 size={21} /> : <VolumeX size={21} />}
        </button>
      </header>
      <main>
        {state ? (
          <Room s={state} send={send} offset={offset} />
        ) : (
          <Menu
            game={game}
            pick={pick}
            connect={connect}
            busy={busy}
            error={error}
            dismiss={() => setError('')}
          />
        )}
      </main>
      {state && error && (
        <button className="toast" role="alert" onClick={() => setError('')}>
          {error} <X size={18} />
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
      {help && <Help game={state?.game ?? game} close={() => setHelp(false)} />}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
