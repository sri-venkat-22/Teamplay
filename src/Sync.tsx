import { Check, Bot, UsersRound, MessagesSquare } from 'lucide-react'
import type { State } from '../shared/model'
import { prompts } from '../shared/sync'
import { Portrait } from './Portrait'

export function ConversationStarter({ s }: { s: State }) {
  if (!s.me?.icebreaker) return null
  const { prompt, partner, shared } = s.me.icebreaker
  const { items, ask } = prompts[prompt]
  return (
    <div className="icebreaker">
      <h3>
        <MessagesSquare /> Conversation starter
      </h3>
      <p>
        You and {partner.name}
        {s.mode === 'practice' && ' (bot)'}{' '}
        {shared.length ? (
          <>
            both picked <b>{shared.map((i) => items[i]).join(' and ')}</b>.
          </>
        ) : (
          'picked different things.'
        )}
      </p>
      <strong>{ask}</strong>
    </div>
  )
}

export function Sync({
  s,
  picks,
  guess,
  select,
  locked,
}: {
  s: State
  picks: number[]
  guess: number | null
  select: (value: number | number[]) => void
  locked: boolean
}) {
  const { prompt, partner, hint, options, reveal } = s.play.sync!
  const { title, items } = prompts[prompt]
  const first = s.phase === 'first'
  const name = partner?.name ?? 'The house'
  const correct = guess !== null && options?.[guess] === reveal?.hidden
  if (reveal) {
    const { hidden, shared, favourite } = reveal
    return (
      <>
        <p>{title}</p>
        <div className="sync-reveal">
          <b className="row">
            {partner ? <Portrait index={partner.avatar} /> : <Bot />}
            {name} picked
          </b>
          <div className="grid2">
            {[hint!, hidden].map((i) => (
              <div key={i} className={shared.includes(i) ? 'common' : ''}>
                {items[i]}
                <small>
                  {shared.includes(i) ? 'You both picked this!' : i === hint ? 'Clue' : 'Hidden pick'}
                </small>
              </div>
            ))}
          </div>
        </div>
        <p>
          {correct
            ? 'Correct guess! +3'
            : guess === null
              ? 'No guess this round.'
              : 'You guessed ' + items[options![guess]] + '.'}
          {partner && (
            <>
              <br />
              {shared.length === 2
                ? 'Both picks in common! +2'
                : shared.length
                  ? 'One pick in common! +1'
                  : 'No shared picks this time.'}
            </>
          )}
        </p>
        {favourite && (
          <div className="note row">
            <UsersRound />
            {favourite.votes} at your table picked {items[favourite.index]}
          </div>
        )}
      </>
    )
  }
  return (
    <>
      <h2>{title}</h2>
      {first ? (
        <p>Pick two favourites. A teammate will guess one of them.</p>
      ) : (
        <>
          <p>Can you guess the hidden pick?</p>
          <div className="sync-clue">
            {partner ? <Portrait index={partner.avatar} /> : <Bot />}
            <span>
              <strong>{name}</strong> picked <strong>{items[hint!]}</strong> and…
            </span>
          </div>
          {!partner && <small>Your teammate missed the timer. Guess a house pair for 3 points.</small>}
        </>
      )}
      <div className="tiles sync-items">
        {(first ? items.map((_, i) => i) : options!).map((item, i) => {
          const active = first ? picks.includes(item) : guess === i
          const [icon, ...words] = items[item].split(' ')
          return (
            <button
              key={item}
              className="tile"
              aria-pressed={active}
              disabled={locked || (first && picks.length === 2 && !active)}
              onClick={() =>
                select(first ? (active ? picks.filter((x) => x !== item) : [...picks, item]) : i)
              }
            >
              <span aria-hidden="true">{icon}</span>
              {words.join(' ')}
              {active && <Check size={17} strokeWidth={3} />}
            </button>
          )
        })}
      </div>
      <small aria-live="polite">
        {first ? picks.length + ' of 2 selected · Tap again to remove' : '3 points for a correct guess'}
      </small>
    </>
  )
}
