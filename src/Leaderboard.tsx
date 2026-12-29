import { useCallback, useEffect, useState } from 'react'
import { Crown, Play, Trophy, Zap } from 'lucide-react'
import { catalog, type LibraryId, type LocalMode, type LocalResult } from './catalog'
import { modes, type GameId, type Mode, type Profile, type State } from '../shared/model'
import { Cover } from './Art'
import { Portrait } from './Portrait'

type Score = Profile & { rank: number; score: number }
type Result = {
  id: string
  game: LibraryId
  mode: Mode | LocalMode
  rows: Score[]
  player?: string
}
type Scores = { total: number; recent: Result[] }
const key = 'teamplay-results'
const formats = {
  ...modes,
  solo: { name: 'Solo' },
  bot: { name: 'Vs bot' },
  local: { name: 'Pass & play' },
}

function read(): Scores {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (Number.isFinite(saved?.total) && Array.isArray(saved.recent)) return saved
  } catch {
    // Games still work when storage is unavailable.
  }
  return { total: 0, recent: [] }
}

// A room may resend the final state after a reconnect or a teammate leaving.
// Keep only finished standings in this tab, never the players' answers or seat tokens.
export function useScores(state: State | null) {
  const [scores, setScores] = useState(read)
  useEffect(() => {
    if (state?.phase !== 'done') return
    const { code, turn, game, mode, standings, me } = state
    const id = code + '-' + turn
    setScores((previous) => {
      if (previous.recent.some((match) => match.id === id)) return previous
      const final = state.history.at(-1)?.[0]
      const rows = standings
        .filter((p) => !final || final.players.includes(p.name))
        .map(({ name, avatar, rank, score }, i, finalists) => ({
          name,
          avatar,
          score,
          rank: final && i > 0 ? finalists.findIndex((p, j) => j > 0 && p.score === score) + 1 : rank,
        }))
      const result = { id, game, mode, rows, player: me?.name }
      return {
        total: previous.total + (me?.score ?? 0),
        recent: [result, ...previous.recent].slice(0, 10),
      }
    })
  }, [state])
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(scores))
    } catch {
      /* In-memory only. */
    }
  }, [scores])
  const record = useCallback(({ game, mode, scores }: LocalResult) => {
    const player = mode === 'local' ? 'Player 1' : 'You'
    const rows = scores
      .map((score, i) => ({
        name: i === 0 ? player : mode === 'local' ? 'Player 2' : 'Bot',
        avatar: i,
        score,
        rank: score === Math.max(...scores) ? 1 : 2,
      }))
      .sort((a, b) => b.score - a.score)
    const result = { id: crypto.randomUUID?.() ?? Date.now().toString(), game, mode, rows, player }
    setScores((previous) => ({
      total: previous.total + scores[0],
      recent: [result, ...previous.recent].slice(0, 10),
    }))
  }, [])
  return { scores, record }
}

export function Leaderboard({ scores, practice }: { scores: Scores; practice: (id: GameId) => void }) {
  const [index, select] = useState(0)
  const match = scores.recent[index]
  return (
    <div className="library">
      <div className="library-head">
        <div>
          <h1>Leaderboard</h1>
          <p>Results from the last 10 games you finished in this tab.</p>
        </div>
      </div>
      {!match ? (
        <div className="empty panel flow">
          <Trophy className="trophy" size={52} />
          <h2>Ready for your first score?</h2>
          <p>Play three rounds of In Sync with four bots to try it out.</p>
          <button className="button primary" onClick={() => practice('sync')}>
            <Play size={17} fill="currentColor" /> Play In Sync
          </button>
        </div>
      ) : (
        <div className="score-history">
          <div className="panel flow">
            <h2 className="row">
              <Zap fill="#ffca30" color="#e89e00" /> {scores.total} pts this session
            </h2>
            <small>Points add up across games. Knockouts count your last stage.</small>
            <div className="match-picker">
              {scores.recent.map(({ id, game, mode }, i) => (
                <button key={id} aria-pressed={index === i} onClick={() => select(i)}>
                  <Cover game={game} />
                  <span>
                    {catalog[game].name}
                    <small>
                      {formats[mode].name}
                      {!i && ' · Latest'}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <section className="panel flow">
            <div className="game-name">
              <Cover game={match.game} />
              <div>
                <h2>{catalog[match.game].name}</h2>
                <p>
                  {formats[match.mode].name}
                  {match.mode === 'cup'
                    ? ' · Final table'
                    : match.mode === 'practice'
                      ? ' · 4 bots'
                      : ''}
                </p>
              </div>
            </div>
            <ol className="list">
              {match.rows.map(({ name, score, rank, avatar }) => (
                <li key={name} className={match.player === name ? 'mine' : ''}>
                  <span>#{rank}</span>
                  <b className="player">
                    <Portrait index={avatar} />
                    {name}
                    {match.player === name && name !== 'You' && match.mode !== 'local' ? ' (you)' : ''}
                  </b>
                  {rank === 1 && <Crown fill="#ffd84a" size={18} />}
                  <strong>
                    {score} {score === 1 ? 'pt' : 'pts'}
                  </strong>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </div>
  )
}
