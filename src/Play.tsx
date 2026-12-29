import { useEffect, useState } from 'react'
import { Check, LockKeyhole, Ticket, Timer, Trophy } from 'lucide-react'
import { avatars, modes, seats, stalls, symbols } from '../shared/model'
import type { Choice, Move, State } from '../shared/model'
import { Art } from './Art'

export type GameProps = { s: State; send: (move: Move) => void }
export function Clock({ s, offset }: { s: State; offset: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(interval)
  }, [])
  const seconds = Math.max(0, Math.ceil((s.until - now - offset) / 1000))
  return (
    <span role="timer" className={'clock ' + (seconds <= 5 ? 'urgent' : '')}>
      <Timer size={18} />
      {seconds}s
    </span>
  )
}
export function RoundBar({ s, offset }: { s: State; offset: number }) {
  return (
    <div className="roundbar">
      <b>
        {s.mode === 'cup' ? 'Stage ' + s.stage + ' · ' : ''}Round {s.round}/{modes[s.mode].rounds}
      </b>
      {s.until > 0 && <Clock key={s.turn} s={s} offset={offset} />}
      {s.me?.active && (
        <b>
          <Trophy size={17} />
          {s.me.score} {s.me.score === 1 ? 'pt' : 'pts'}
        </b>
      )}
    </div>
  )
}

export function Play({ s, send }: GameProps) {
  const me = s.me!
  const first = s.phase === 'first',
    reveal = s.phase === 'result'
  const [value, setValue] = useState<Choice | null>(me.choice)
  const [pass, setPass] = useState(me.pass)
  const [pending, setPending] = useState(false)
  useEffect(() => {
    if (me.locked) setPending(false)
  }, [me.locked])
  const locked = me.locked || pending
  const picks = Array.isArray(value) ? value : []
  const table = s.standings.filter((p) => p.active && p.table === me.table)
  const limits = seats(table.length)
  const play = s.play
  const ready = value !== null && (!Array.isArray(value) || picks.length === 3)
  const answer = first ? 'Lock in' : 'Confirm'
  function select(next: Choice, usePass = pass) {
    setValue(next)
    setPass(usePass)
    send({ action: 'choose', value: next, pass: usePass })
  }
  function lock() {
    if (!ready || locked) return
    setPending(true)
    send({ action: 'choose', value: value!, pass, lock: true })
  }
  function symbol(id: number) {
    return (
      <span key={id} title={symbols[id][1]} aria-label={symbols[id][1]} role="img">
        {symbols[id][0]}
      </span>
    )
  }
  function result() {
    if (s.game === 'lunch') {
      return (
        <>
          <p>
            {me.choice === null
              ? 'You missed this order.'
              : me.pass
                ? 'Priority pass used.'
                : me.gain
                  ? 'Your line had room!'
                  : 'Too many people in your line.'}
          </p>
          <div className="counts">
            {stalls.map(({ name }, i) => (
              <span key={name} className={play.lines![i] > limits[i] ? 'crowded' : ''}>
                {name}{' '}
                <b>
                  {play.lines![i]}/{i === 2 ? '∞' : limits[i]}
                </b>
              </span>
            ))}
          </div>
          <ul className="list">
            {play.orders!.map((o) => (
              <li className={o.name === me.name ? 'mine' : ''} key={o.name}>
                <b>{o.name}</b>
                <span>
                  {o.pass && '🎟️ '}
                  {o.choice !== null ? stalls[o.choice].name : 'Skipped'}
                </span>
                <strong>+{o.gain}</strong>
              </li>
            ))}
          </ul>
        </>
      )
    }
    if (s.game === 'poll') {
      return (
        <>
          <p>{play.poll![0]}</p>
          <div className="highlight">{play.percent === null ? 'No votes' : play.percent + '%'}</div>
          {play.percent !== null && (
            <>
              <p>
                chose <b>{play.poll![1]}</b> ({play.votes} {play.votes === 1 ? 'vote' : 'votes'})
              </p>
              <div className="meter">
                <div style={{ width: play.percent + '%' }} />
              </div>
            </>
          )}
          <p>
            {me.first === null
              ? 'You missed the vote.'
              : me.choice === null
                ? 'You missed the prediction.'
                : 'Your prediction was ' + me.choice + '%.'}
          </p>
        </>
      )
    }
    return (
      <>
        <div className="clues">{play.clue!.map(symbol)}</div>
        <p>{play.sender}’s mission</p>
        <h3>{play.options![play.answer!]}</h3>
        <div className="note">
          {me.choice === play.answer ? 'Correct guess! +3' : 'You missed this one. +0'}
        </div>
        <p>
          {play.delivered
            ? play.recipient + ' solved your clue!'
            : play.recipient + ' missed your clue.'}{' '}
          {Array.isArray(me.first) && me.first.length === 3
            ? play.delivered
              ? '+2'
              : '+0'
            : 'Auto clue · +0'}
        </p>
      </>
    )
  }
  if (reveal)
    return (
      <div className="play flow result" aria-live="polite">
        <h2>
          {me.gain ? '+' + me.gain + (me.gain === 1 ? ' point!' : ' points!') : 'No points this round'}
        </h2>
        {result()}
        {s.mode === 'practice' ? (
          <button className="button yellow" onClick={() => send({ action: 'next' })}>
            {s.round === modes[s.mode].rounds ? 'See results' : 'Next round'}
          </button>
        ) : (
          <p className="muted">
            {s.round === modes[s.mode].rounds
              ? 'Results coming up…'
              : 'Next round starts automatically.'}
          </p>
        )}
      </div>
    )
  return (
    <div className="play flow">
      {s.game === 'lunch' && (
        <>
          <h2>{first ? 'Pick your lunch' : 'Stay or switch?'}</h2>
          <p>
            {first
              ? 'Pick in secret. An overcrowded stall pays zero.'
              : 'First counts are in. Your final order stays secret.'}
          </p>
          <div className="tiles">
            {stalls.map(({ name, points }, i) => (
              <button
                className={'tile dish d' + i}
                key={name}
                disabled={locked}
                aria-pressed={value === i}
                onClick={() => select(i)}
              >
                <b>
                  {points} {i === 2 ? 'pt' : 'pts'}
                </b>
                <Art kind={(['lunch', 'pizza', 'toast'] as const)[i]} />
                <b>{name}</b>
                <span>{i === 2 ? 'Unlimited' : limits[i] + (limits[i] === 1 ? ' spot' : ' spots')}</span>
                {!first && (
                  <small className={play.lines![i] > limits[i] ? 'crowded' : ''}>
                    {play.lines![i]} in line
                  </small>
                )}
                {value === i && (
                  <span className="tick">
                    <Check size={16} strokeWidth={4} />
                  </span>
                )}
              </button>
            ))}
          </div>
          {!first && (
            <button
              className="choice priority"
              disabled={locked || !ready || !me.passes}
              aria-pressed={pass}
              onClick={() => select(value!, !pass)}
            >
              <Ticket />
              {pass ? 'Priority on' : 'Use priority pass'} · {me.passes} left
            </button>
          )}
          <small>
            {first
              ? 'Toast always scores 1 point.'
              : 'A pass guarantees points even if your line fills up.'}
          </small>
        </>
      )}
      {s.game === 'poll' &&
        (first ? (
          <>
            <h2>{play.poll![0]}</h2>
            <p>Vote for your favourite. Your vote stays private.</p>
            {play.poll!.slice(1).map((option, i) => (
              <button
                key={option}
                disabled={locked}
                className="choice poll-choice"
                aria-pressed={value === i}
                onClick={() => select(i)}
              >
                <b>{i ? 'B' : 'A'}</b>
                {option}
              </button>
            ))}
          </>
        ) : (
          <>
            <h2>Read the room</h2>
            <p>
              What percentage at your table voted for <b>A · {play.poll![1]}</b>?
            </p>
            {me.first === null ? (
              <p className="note">You missed the vote. You can still guess for fun.</p>
            ) : (
              <p className="muted">Your vote counts too.</p>
            )}
            <output className="highlight">{value ?? 50}%</output>
            <input
              aria-label="Prediction"
              type="range"
              min="0"
              max="100"
              disabled={locked}
              value={Number(value ?? 50)}
              onChange={(e) => {
                const n = Number(e.target.value)
                setValue(n)
              }}
              onPointerCancel={(e) => select(Number(e.currentTarget.value))}
              onPointerUp={(e) => select(Number(e.currentTarget.value))}
              onKeyUp={(e) => select(Number(e.currentTarget.value))}
            />
            <div className="scale">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
            <p className="muted">
              {value === null
                ? 'Move the slider or confirm 50% to save a guess.'
                : '100 points for an exact guess. Each point off costs 1.'}
            </p>
          </>
        ))}
      {s.game === 'emoji' &&
        (first ? (
          <>
            <h2>Send three emojis</h2>
            <div className="note">
              <strong>{play.mission}</strong>
            </div>
            <p>Help {play.recipient} guess. One symbol will disappear!</p>
            <div className="symbols">
              {symbols.map(([icon, label], i) => (
                <button
                  key={i}
                  title={label}
                  aria-label={label}
                  disabled={locked || (picks.length === 3 && !picks.includes(i))}
                  aria-pressed={picks.includes(i)}
                  onClick={() =>
                    select(picks.includes(i) ? picks.filter((x) => x !== i) : [...picks, i])
                  }
                >
                  {icon}
                </button>
              ))}
            </div>
            <small>{picks.length} of 3 selected · Tap again to remove</small>
          </>
        ) : (
          <>
            <h2>Decode the mission</h2>
            <p>From {play.sender} · One emoji went missing.</p>
            <div className="clues">{play.clue!.map(symbol)}</div>
            <div className="options">
              {play.options!.map((label, i) => (
                <button
                  className="choice"
                  key={i}
                  disabled={locked}
                  aria-pressed={value === i}
                  onClick={() => select(i)}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        ))}
      <button
        className="button coral"
        disabled={locked || (!ready && !(s.game === 'poll' && !first))}
        onClick={() => {
          if (value === null && s.game === 'poll' && !first) {
            setValue(50)
            setPending(true)
            send({ action: 'choose', value: 50, lock: true })
          } else lock()
        }}
      >
        {locked ? (
          <>
            <Check />
            Waiting for others…
          </>
        ) : (
          <>
            <LockKeyhole />
            {s.game === 'lunch' && !first ? (value === me.first ? 'Stay here' : 'Switch stall') : answer}
          </>
        )}
      </button>
      <div className="tablemates">
        <b>
          {s.mode === 'cup'
            ? 'Table ' + (me.table + 1)
            : s.mode === 'practice'
              ? 'Practice'
              : 'Your table'}
        </b>
        <div>
          {table.map((p) => (
            <span key={p.name}>
              {avatars[p.avatar]} {p.name === me.name ? 'You' : p.name}
              {!p.online ? ' (away)' : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
