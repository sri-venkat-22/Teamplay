import { useState } from 'react'
import {
  Bookmark,
  Bot,
  ChevronDown,
  Clock3,
  LayoutGrid,
  List,
  Play,
  Trophy,
  UsersRound,
  Info,
  Network,
  Medal,
  ArrowRight,
} from 'lucide-react'
import { games, type GameId } from '../shared/model'
import { Cover } from './Art'

export const gameIds = Object.keys(games) as GameId[]
export const minutes = { meeting: 4, pitch: 7, mystery: 6, lunch: 5, poll: 5, emoji: 5 }
const genres = {
  meeting: 'Observation',
  pitch: 'Creativity',
  mystery: 'Deduction',
  lunch: 'Strategy',
  poll: 'Prediction',
  emoji: 'Communication',
}
export type Section = 'games' | 'tournaments' | 'saved'
const page = {
  games: [
    'Game library',
    'Choose a quick game for 2–10 players or host an office tournament for up to 100.',
  ],
  tournaments: [
    'Tournaments',
    'Choose a game for a knockout tournament. One winner from each table advances.',
  ],
  saved: ['Saved games', 'Your bookmarks are saved in this browser.'],
}
export function stored<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('teamplay-' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
export function store(key: string, value: unknown) {
  try {
    localStorage.setItem('teamplay-' + key, JSON.stringify(value))
  } catch {
    /* Browsers may disable storage. Current selections still work. */
  }
}
function Bracket() {
  const [size, setSize] = useState(100)
  const stages = []
  let players = size
  while (players > 1) {
    const tables = Math.ceil(players / 5)
    stages.push({ players, tables })
    players = tables
  }
  return (
    <section className="planner" aria-label="Tournament preview">
      <div>
        <h2>
          <Network size={19} />
          Plan your bracket
        </h2>
        <label htmlFor="attendance">
          Expected players <output>{size}</output>
        </label>
        <input
          id="attendance"
          type="range"
          min="2"
          max="100"
          value={size}
          onChange={(e) => setSize(+e.target.value)}
        />
      </div>
      <div className="bracket-demo">
        {stages.map(({ players, tables }, i) => (
          <div className="stage" key={i}>
            <div>
              <strong>{players} players</strong>
              <small>{tables === 1 ? 'Final' : tables + ' tables'}</small>
            </div>
            <ArrowRight size={18} />
          </div>
        ))}
        <div className="medal">
          <Medal size={32} />
          <small>Winner</small>
        </div>
      </div>
      <p>Four rounds per stage. The bracket adjusts to the number of players who join.</p>
    </section>
  )
}

type LibraryProps = {
  section: Section
  host: (game: GameId) => void
  practice: (game: GameId) => void
  explain: (game: GameId) => void
  showGames: () => void
}
export function Library({ section, host, practice, explain, showGames }: LibraryProps) {
  const [saved, setSaved] = useState<GameId[]>(() => {
    const list = stored<unknown>('saved', [])
    return Array.isArray(list) ? gameIds.filter((id) => list.includes(id)) : []
  })
  const [list, setList] = useState(stored('list', false))
  const [duration, setDuration] = useState('all')
  const tournament = section === 'tournaments'
  const items = gameIds.filter((id) => section !== 'saved' || saved.includes(id))
  const visible = items.filter(
    (id) =>
      tournament || duration === 'all' || (duration === 'short' ? minutes[id] <= 5 : minutes[id] > 5),
  )
  function toggle(id: GameId) {
    const updated = saved.includes(id) ? saved.filter((g) => g !== id) : [...saved, id]
    setSaved(updated)
    store('saved', updated)
  }
  function changeLayout(next: boolean) {
    setList(next)
    store('list', next)
  }
  return (
    <div className="library">
      <div className={tournament ? 'library-head tournament-head' : 'library-head'}>
        <div>
          <h1>{page[section][0]}</h1>
          <p>{page[section][1]}</p>
        </div>
        {!!items.length && (
          <div className="view-tools">
            {!tournament && (
              <label className="duration">
                <Clock3 size={17} />
                <select
                  aria-label="Quick game duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                >
                  <option value="all">All durations</option>
                  <option value="short">5 min or less</option>
                  <option value="long">Over 5 min</option>
                </select>
                <ChevronDown size={16} />
              </label>
            )}
            <div className="layouts" role="group" aria-label="Game layout">
              <button
                aria-pressed={!list}
                aria-label="Grid view"
                title="Grid view"
                onClick={() => changeLayout(false)}
              >
                <LayoutGrid size={18} />
              </button>
              <button
                aria-pressed={list}
                aria-label="List view"
                title="List view"
                onClick={() => changeLayout(true)}
              >
                <List size={20} />
              </button>
            </div>
          </div>
        )}
      </div>
      {tournament && <Bracket />}
      {!visible.length ? (
        <div className="empty panel flow">
          <Bookmark size={34} />
          <h2>{items.length ? 'No games for this duration' : 'No saved games yet'}</h2>
          <p>
            {items.length
              ? 'Change the duration to see your other games.'
              : 'Use the bookmark on any game to save it here.'}
          </p>
          <button
            className="button primary"
            onClick={items.length ? () => setDuration('all') : showGames}
          >
            {items.length ? 'Show all durations' : 'Browse games'}
          </button>
        </div>
      ) : (
        <section className={'shelf ' + (list ? 'rows' : 'grid')} aria-label={page[section][0]}>
          {visible.map((id) => {
            const { name, pitch } = games[id]
            const marked = saved.includes(id)
            return (
              <article className={'game-card ' + id} key={id}>
                <div className="card-art">
                  <button
                    className="show-rules"
                    aria-label={'How to play ' + name}
                    onClick={() => explain(id)}
                  >
                    <Cover game={id} />
                    <span>
                      <Info size={16} />
                      How to play
                    </span>
                  </button>
                  <button
                    className="bookmark"
                    aria-label={(marked ? 'Unsave ' : 'Save ') + name}
                    title={marked ? 'Remove from saved' : 'Save game'}
                    aria-pressed={marked}
                    onClick={() => toggle(id)}
                  >
                    <Bookmark size={18} fill={marked ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <div className="card-content">
                  <div className="meta">
                    <span className="genre">{genres[id]}</span>
                    {tournament ? (
                      <span>
                        <UsersRound />
                        2–100 players
                      </span>
                    ) : (
                      <span>
                        <Clock3 />
                        {minutes[id]} min
                      </span>
                    )}
                  </div>
                  <h2>
                    <button onClick={() => explain(id)}>{name}</button>
                  </h2>
                  <p>{pitch}</p>
                </div>
                <div className="card-actions">
                  <button
                    className="button primary host"
                    aria-label={'Host ' + name}
                    onClick={() => host(id)}
                  >
                    {tournament ? (
                      <>
                        <Trophy />
                        Host tournament
                      </>
                    ) : (
                      <>
                        <Play fill="currentColor" size={16} />
                        Host game
                      </>
                    )}
                  </button>
                  <button
                    className="button secondary practice"
                    aria-label={'Practice ' + name}
                    onClick={() => practice(id)}
                  >
                    <Bot />
                    Practice
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}
