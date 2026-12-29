import { useEffect, useState } from 'react'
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
import type { GameId } from '../shared/model'
import { catalog, gameIds, minutes, isLocal, type LibraryId, type LocalId } from './catalog'
import { Cover } from './Art'
import { Spotlight } from './Spotlight'

const genres = {
  boost: 'Solo puzzle',
  chess: 'Strategy',
  sudoku: 'Solo puzzle',
  xox: 'Two players',
  prism: 'Card game',
  sync: 'Icebreaker',
  meeting: 'Observation',
  pitch: 'Creativity',
  mystery: 'Deduction',
  lunch: 'Strategy',
  poll: 'Prediction',
  emoji: 'Communication',
}
export type Section = 'games' | 'tournaments' | 'saved' | 'leaderboard'
const categories = ['All games', 'Solo', 'Two players', 'Teams'] as const
type Category = (typeof categories)[number]

function inCategory(id: LibraryId, group: Category) {
  switch (group) {
    case 'All games':
      return true
    case 'Solo':
      return id === 'sudoku' || id === 'boost'
    case 'Two players':
      return id === 'xox' || id === 'chess' || id === 'prism'
    case 'Teams':
      return !isLocal(id)
  }
}

const page = {
  games: ['All games', ''],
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
  section: Exclude<Section, 'leaderboard'>
  host?: (game: GameId) => void
  practice: (game: GameId) => void
  playLocal: (game: LocalId) => void
  explain: (game: LibraryId) => void
  showGames: () => void
}
export function Library({ section, host, practice, playLocal, explain, showGames }: LibraryProps) {
  const [saved, setSaved] = useState<LibraryId[]>(() => {
    const list = stored<unknown>('saved', [])
    return Array.isArray(list) ? gameIds.filter((id) => list.includes(id)) : []
  })
  const [layout, setLayout] = useState(() => stored<boolean | null>('list', null))
  const [narrow] = useState(() => window.matchMedia('(max-width: 600px)'))
  const [mobile, setMobile] = useState(narrow.matches)
  useEffect(() => {
    const update = () => setMobile(narrow.matches)
    narrow.addEventListener('change', update)
    return () => narrow.removeEventListener('change', update)
  }, [narrow])
  const list = layout ?? mobile
  const [duration, setDuration] = useState('all')
  const [category, setCategory] = useState<Category>('All games')
  const tournament = section === 'tournaments'
  const items = gameIds.filter(
    (id) => section === 'games' || (tournament ? !isLocal(id) : saved.includes(id)),
  )
  const visible = items.filter(
    (id) =>
      tournament ||
      (inCategory(id, category) &&
        (duration === 'all' || (duration === 'short' ? minutes[id] <= 5 : minutes[id] > 5))),
  )
  function toggle(id: LibraryId) {
    const updated = saved.includes(id) ? saved.filter((g) => g !== id) : [...saved, id]
    setSaved(updated)
    store('saved', updated)
  }
  function changeLayout(next: boolean) {
    setLayout(next)
    store('list', next)
  }
  function bookmark(id: LibraryId) {
    const marked = saved.includes(id)
    return (
      <button
        className="bookmark"
        aria-label={(marked ? 'Unsave ' : 'Save ') + catalog[id].name}
        title={marked ? 'Remove from saved' : 'Save game'}
        aria-pressed={marked}
        onClick={() => toggle(id)}
      >
        <Bookmark size={18} fill={marked ? 'currentColor' : 'none'} />
      </button>
    )
  }
  function gameCard(id: LibraryId, featured = false) {
    const { name, pitch } = catalog[id]
    return (
      <article className={(featured ? 'featured-card ' : 'game-card ') + id} key={id}>
        <div className="card-art">
          <button
            className="show-rules"
            aria-label={featured ? 'How to play featured game' : 'How to play ' + name}
            onClick={() => explain(id)}
          >
            <Cover game={id} />
            <span>
              <Info size={16} />
              How to play
            </span>
          </button>
          {bookmark(id)}
        </div>
        <div className="card-content">
          <div className="meta">
            {featured && !isLocal(id) ? (
              <span>
                <UsersRound />
                {host ? '2–10 players' : '4 bots'}
              </span>
            ) : (
              <span className="genre">{genres[id]}</span>
            )}
            {tournament ? (
              <span>
                <UsersRound />
                2–100 players
              </span>
            ) : (
              <span>
                <Clock3 />
                {featured && !host && !isLocal(id) ? '3 rounds' : minutes[id] + ' min'}
              </span>
            )}
          </div>
          <h2>
            <button onClick={() => explain(id)}>
              {name}
              {featured && <Info size={15} />}
            </button>
          </h2>
          {!featured && <p>{pitch}</p>}
        </div>
        <div className="card-actions">
          {isLocal(id) ? (
            <button
              className="button primary host"
              aria-label={featured ? 'Play featured game' : 'Play ' + name}
              onClick={() => playLocal(id)}
            >
              <Play fill="currentColor" size={16} />
              Play now
            </button>
          ) : (
            <>
              {host && (
                <button
                  className="button primary host"
                  aria-label={featured ? undefined : 'Host ' + name}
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
              )}
              <button
                className={host ? 'button secondary practice' : 'button primary host'}
                aria-label={featured ? undefined : 'Practice ' + name}
                onClick={() => practice(id)}
              >
                <Bot />
                {host && !featured ? 'Practice' : 'Play with bots'}
              </button>
            </>
          )}
        </div>
      </article>
    )
  }
  return (
    <>
      {section === 'games' && <Spotlight offline={!host} card={(id) => gameCard(id, true)} />}
      <div className="library" id="game-library" tabIndex={-1}>
        <div className={tournament ? 'library-head tournament-head' : 'library-head'}>
          <div>
            {section === 'games' ? (
              <div className="category-filter" role="group" aria-label="Filter by players">
                {categories.map((group) => (
                  <button
                    key={group}
                    aria-pressed={category === group}
                    onClick={() => setCategory(group)}
                  >
                    {group}
                  </button>
                ))}
              </div>
            ) : (
              <h1>{page[section][0]}</h1>
            )}
            {page[section][1] && <p>{page[section][1]}</p>}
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
            <h2>{items.length ? 'No games match these filters' : 'No saved games yet'}</h2>
            <p>
              {items.length
                ? 'Try another duration or show all games.'
                : 'Use the bookmark on any game to save it here.'}
            </p>
            <button
              className="button primary"
              onClick={
                items.length
                  ? () => {
                      setDuration('all')
                      setCategory('All games')
                    }
                  : showGames
              }
            >
              {items.length ? 'Show all games' : 'Browse games'}
            </button>
          </div>
        ) : (
          <section className={'shelf ' + (list ? 'rows' : 'grid')} aria-label={page[section][0]}>
            {visible.map((id) => gameCard(id))}
          </section>
        )}
      </div>
    </>
  )
}
