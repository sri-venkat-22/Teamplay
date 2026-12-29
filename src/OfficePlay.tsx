import { useState } from 'react'
import { ArrowRight, Check, FileSearch, Forward, LockKeyhole, Send, Vote } from 'lucide-react'
import { modes, type Choice } from '../shared/model'
import { compose, people, props, type OfficeView } from '../shared/office'
import type { GameProps } from './Play'
import { Meeting } from './Meeting'

function Results({ s, send, view }: GameProps & { view: OfficeView }) {
  const me = s.me!
  const marks = Array.isArray(me.choice) ? me.choice : []
  return (
    <div className="play flow result office-result">
      <h2 aria-live="polite">
        {me.gain === 0 ? 'No points this round' : '+' + me.gain + (me.gain === 1 ? ' point' : ' points')}
      </h2>
      {view.kind === 'meeting' && (
        <>
          <p>You spotted {me.gain / 2} of 3 changes.</p>
          <Meeting
            screens={view.screens}
            marks={marks}
            changes={view.changes}
            disabled
            select={() => {}}
          />
          <div className="recap">
            {view.changes!.map((i) => (
              <div key={i}>
                <b>{people[view.screens[i].person]}</b> {props[view.original![i].prop]}{' '}
                <ArrowRight size={15} /> {props[view.screens[i].prop]}
              </div>
            ))}
          </div>
        </>
      )}
      {view.kind === 'pitch' && (
        <>
          <p>
            {Array.isArray(me.first) && !me.first.includes(-1)
              ? 'Your pitch received ' + me.gain + (me.gain === 1 ? ' vote.' : ' votes.')
              : 'You didn’t submit a complete pitch.'}
          </p>
          <ol className="list pitch-results">
            {view.ballot!.map(({ text, votes }, i) => (
              <li
                key={i}
                className={
                  Array.isArray(me.first) && text === compose(view.hand, me.first) ? 'mine' : ''
                }
              >
                <strong>{votes}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {view.kind === 'mystery' && (
        <>
          <div className="case-note">
            <small>{view.title}</small>
            <h3>{view.suspects![view.answer!].name}</h3>
            <p>
              {view.personal} The matching entry was {view.suspects![view.answer!].zone} at{' '}
              {view.suspects![view.answer!].shift}.
            </p>
          </div>
          <div className="audit">
            <span>
              {me.first === view.correctRecord
                ? 'Correct record passed'
                : 'Record recovered by the archive'}
            </span>
            <b>+{me.first === view.correctRecord ? 2 : 0}</b>
          </div>
          <div className="audit">
            <span>
              {me.choice === view.answer
                ? 'Case solved'
                : me.choice === null
                  ? 'No answer'
                  : 'Incorrect match'}
            </span>
            <b>+{me.choice === view.answer ? 3 : 0}</b>
          </div>
        </>
      )}
      {s.mode === 'practice' ? (
        <button className="button primary" onClick={() => send({ action: 'next' })}>
          {s.round === modes[s.mode].rounds ? 'See results' : 'Next round'}
          <ArrowRight size={18} />
        </button>
      ) : (
        <p className="muted">
          {s.round === modes[s.mode].rounds ? 'Results coming up…' : 'Next round starts automatically.'}
        </p>
      )}
    </div>
  )
}

export function OfficePlay({ s, send }: GameProps) {
  const view = s.play.office!
  const me = s.me!
  const first = s.phase === 'first'
  const [value, setValue] = useState<Choice | null>(me.choice)
  const [pending, setPending] = useState(false)
  const locked = pending || me.locked
  const marks = Array.isArray(value) ? value : []
  const cards = marks.length ? marks : [-1, -1, -1]
  const ready =
    view.kind === 'meeting'
      ? first || marks.length === 3
      : view.kind === 'pitch' && first
        ? !cards.includes(-1)
        : typeof value === 'number'
  function select(choice: Choice) {
    if (locked) return
    setValue(choice)
    send({ action: 'choose', value: choice })
  }
  function lock() {
    if (!ready || locked) return
    setPending(true)
    send({ action: 'choose', value: value ?? 0, lock: true })
  }
  if (s.phase === 'result') return <Results s={s} send={send} view={view} />
  return (
    <div className={'play flow office-play ' + view.kind}>
      {view.kind === 'meeting' && (
        <>
          <h2>{first ? 'Study the call' : 'What changed?'}</h2>
          <p>
            {first
              ? 'Remember the object beside each person. Three will change.'
              : 'Select three screens with a different object.'}
          </p>
          <Meeting screens={view.screens} marks={marks} select={select} disabled={locked || first} />
          {!first && <small>{marks.length} of 3 selected · 2 points per match</small>}
        </>
      )}
      {view.kind === 'pitch' &&
        (first ? (
          <>
            <h2>Build your pitch</h2>
            <div className="pitch-preview" aria-live="polite">
              {cards.map((card, i) => (
                <span key={i}>
                  {['', ' for ', ' that '][i]}
                  <b className={card < 0 ? 'blank' : ''}>
                    {view.hand[i][card] ?? ['A product', 'an audience', 'solves a problem'][i]}
                  </b>
                </span>
              ))}
              .
            </div>
            {view.hand.map((row, i) => (
              <fieldset className="deck" key={i}>
                <legend>{['Product', 'Audience', 'Promise'][i]}</legend>
                <div>
                  {row.map((card, j) => (
                    <button
                      key={j}
                      disabled={locked}
                      aria-pressed={cards[i] === j}
                      onClick={() => select(cards.map((n, k) => (i === k ? j : n)))}
                    >
                      {card}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
          </>
        ) : (
          <>
            <h2>Which idea wins?</h2>
            <p>
              Vote anonymously. Your pitch stays off your ballot.
              {view.house ? ' A house pitch joins small ballots.' : ''}
            </p>
            <div className="options ballots">
              {view.ballot!.map(({ text }, i) => (
                <button
                  key={i}
                  disabled={locked}
                  className="choice"
                  aria-pressed={value === i}
                  onClick={() => select(i)}
                >
                  <Vote size={18} />
                  {text}
                </button>
              ))}
            </div>
          </>
        ))}
      {view.kind === 'mystery' &&
        (first ? (
          <>
            <h2>Pass a lead</h2>
            <p>Read your teammate’s request and send the matching record.</p>
            <div className="case-note">
              <small>
                <FileSearch size={16} /> {view.recipient} · {view.request.split(' · ')[0]}
              </small>
              <h3>{view.request.split(' · ')[1]}</h3>
            </div>
            <div className="options">
              {view.records.map(({ reference, detail }, i) => (
                <button
                  key={i}
                  className="choice record"
                  aria-pressed={value === i}
                  disabled={locked}
                  onClick={() => select(i)}
                >
                  <b>{reference}</b>
                  <span>{detail}</span>
                  <Forward size={18} />
                </button>
              ))}
            </div>
            <small>A correct handoff earns 2 points.</small>
          </>
        ) : (
          <>
            <h2>{view.title}</h2>
            <p>{view.story}</p>
            <div className="evidence">
              <div>
                <small>Your time log</small>
                <b>{view.personal}</b>
              </div>
              <div>
                <small>{view.recovered ? 'Archive backup' : 'From ' + view.sender}</small>
                <b>
                  {view.incoming!.reference} · {view.incoming!.detail}
                </b>
              </div>
            </div>
            <small>Match both clues to one person.</small>
            <div className="suspects">
              {view.suspects!.map(({ name, shift, zone }, i) => (
                <button
                  key={i}
                  className="choice"
                  aria-pressed={value === i}
                  disabled={locked}
                  onClick={() => select(i)}
                >
                  <b>{name}</b>
                  <span>
                    {shift} · {zone}
                  </span>
                </button>
              ))}
            </div>
          </>
        ))}
      <button className="button primary" disabled={!ready || locked} onClick={lock}>
        {locked ? (
          <>
            <Check />
            Waiting for others…
          </>
        ) : (
          <>
            {first && view.kind !== 'meeting' ? <Send size={18} /> : <LockKeyhole size={18} />}
            {view.kind === 'meeting'
              ? first
                ? 'Ready'
                : 'Lock in picks'
              : view.kind === 'pitch'
                ? first
                  ? 'Submit pitch'
                  : 'Cast vote'
                : first
                  ? 'Pass record'
                  : 'Solve case'}
          </>
        )}
      </button>
      {s.mode === 'cup' && <small>Table {me.table + 1} · One winner advances</small>}
    </div>
  )
}
