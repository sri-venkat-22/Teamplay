import { isOffice } from '../shared/office.ts'
import { OfficeRound } from './office.ts'
import { cases } from './office-content.ts'
import { randomUUID } from 'node:crypto'
import { games, modes } from '../shared/model.ts'
import type { Command, GameId, Match, Mode, Phase, Profile, Row, State } from '../shared/model.ts'
import type { Selection } from '../shared/wire.ts'
import {
  botChoice,
  check,
  choose,
  Player,
  roundView,
  scoreTable,
  secondPhase,
  shuffle,
} from './games.ts'
import { missions, polls } from './content.ts'
import { prompts } from '../shared/sync.ts'

// Distribute the remainder across the tables instead of leaving one player alone.
export function splitTables(pool: Player[], knockout: boolean) {
  const count = knockout ? Math.ceil(pool.length / 5) : 1
  return Array.from({ length: count }, (_, i) => {
    const table = pool.splice(0, Math.ceil(pool.length / (count - i)))
    table.forEach((p) => p.startStage(i))
    return table
  })
}

function compare(a: Player, b: Player) {
  if (a.score !== b.score) return b.score - a.score
  const best = (p: Player) => [...p.gains].sort((x, y) => y - x)
  const left = best(a),
    right = best(b)
  for (let i = 0; i < left.length; i++) if (left[i] !== right[i]) return right[i] - left[i]
  return 0
}

export class Room {
  players = new Map<string, Player>()
  host: string
  phase: Phase = 'lobby'
  turn = 0
  round = 0
  stage = 0
  until = 0
  tables: Player[][] = []
  history: Match[][] = []
  finalScores?: Row[]
  pollDeck: number[] = []
  missionDeck: number[] = []
  question = 0
  office: OfficeRound[] = []
  caseDeck: number[] = []
  constructor(
    public code: string,
    public game: GameId,
    public mode: Mode,
    host: Profile | null,
    public now = Date.now,
  ) {
    check(Object.hasOwn(games, game) && Object.hasOwn(modes, mode), 'Choose a game and format.')
    if (mode === 'practice') host = { name: 'You', avatar: 0 }
    this.host = host === null ? randomUUID() : this.join(host)
    if (mode === 'practice') {
      for (const [i, name] of ['Milo', 'Ada', 'Bao', 'Coco'].entries())
        this.join({ name, avatar: i + 1 }, true)
      this.start()
    }
  }
  join(profile: Profile, bot = false) {
    check(this.phase === 'lobby', 'This game is underway. Join when the lobby reopens.')
    check(this.players.size < modes[this.mode].limit, 'The room is full.')
    check(profile && typeof profile === 'object', 'Enter your nickname.')
    const p = new Player(profile, bot)
    check(
      ![...this.players.values()].some((a) => a.name.toLowerCase() === p.name.toLowerCase()),
      'That nickname is taken. Try another.',
    )
    const id = randomUUID()
    this.players.set(id, p)
    return id
  }
  setPhase(phase: Phase) {
    this.phase = phase
    this.turn++
    const seconds = {
      lobby: 0,
      first: { sync: 17, meeting: 8, pitch: 23, mystery: 14, emoji: 20, lunch: 16, poll: 16 }[this.game],
      second: {
        sync: 12,
        meeting: 16,
        pitch: this.tables[0]?.length > 5 ? 30 : 19,
        mystery: 21,
        emoji: 13,
        lunch: 13,
        poll: 13,
      }[this.game],
      result: isOffice(this.game) ? 10 : 8,
      break: 12,
      done: 0,
    }[phase]
    this.until = seconds ? this.now() + seconds * 1000 : 0
    if (phase === 'first' || phase === 'second') {
      for (const table of this.tables)
        for (const p of table)
          if (p.bot) {
            if (isOffice(this.game)) this.office[p.table].bot(p, phase)
            else botChoice(this.game, table, p, phase)
          }
    }
  }
  start() {
    check(this.phase === 'lobby', 'The game is already running.')
    check(this.players.size >= 2, 'You need at least two players.')
    check(
      [...this.players.values()].every((p) => p.online),
      'Wait for offline players or remove them to start.',
    )
    this.caseDeck = shuffle(cases.map((_, i) => i))
    this.pollDeck = shuffle((this.game === 'sync' ? prompts : polls).map((_, i) => i))
    this.missionDeck = shuffle(missions.map((_, i) => i))
    this.newStage(shuffle([...this.players.values()]))
  }
  newStage(pool: Player[]) {
    this.stage++
    this.round = 0
    this.tables = splitTables(pool, this.mode === 'cup')
    this.newRound()
  }
  newRound() {
    this.round++
    const index = (this.stage - 1) * modes[this.mode].rounds + this.round - 1
    this.question = this.pollDeck[index]
    for (const table of this.tables) {
      table.forEach((p, i) => p.startRound(this.missionDeck[(index + i) % this.missionDeck.length]))
    }
    this.office = []
    const game = this.game
    if (isOffice(game))
      this.office = this.tables.map((t) => new OfficeRound(game, t, this.caseDeck, index))
    this.setPhase('first')
  }
  finishStage() {
    if (this.mode !== 'cup') {
      // Leaving the results screen must not change who won the match.
      this.finalScores = this.standings()
      return this.setPhase('done')
    }
    const matches = this.tables.map((table) => {
      // Shuffle first so an exact tie is a fair draw, independent of join order.
      const [winner, second] = shuffle([...table]).sort(compare)
      for (const p of table) p.active = p === winner
      return {
        players: table.map((p) => p.name),
        winner: winner.name,
        score: winner.score,
        drawn: compare(winner, second) === 0,
      }
    })
    this.history.push(matches)
    this.setPhase(matches.length === 1 ? 'done' : 'break')
  }
  advance() {
    switch (this.phase) {
      case 'first':
        if (isOffice(this.game)) this.office.forEach((o) => o.nextPhase())
        else for (const table of this.tables) secondPhase(this.game, table, this.round)
        this.setPhase('second')
        break
      case 'second':
        if (isOffice(this.game)) this.office.forEach((o) => o.score())
        else for (const table of this.tables) scoreTable(this.game, table, this.question)
        this.setPhase('result')
        break
      case 'result':
        if (this.round === modes[this.mode].rounds) this.finishStage()
        else this.newRound()
        break
      case 'break':
        this.newStage(this.tables.flat().filter((p) => p.active))
        break
    }
  }
  tick() {
    if (!this.until || this.now() < this.until) return false
    this.advance()
    return true
  }
  reset() {
    this.office = []
    this.tables = []
    this.history = []
    this.finalScores = undefined
    this.stage = this.round = 0
    for (const p of this.players.values()) {
      p.icebreaker = undefined
      p.startStage(0)
      p.startRound(0)
      p.active = true
    }
    this.setPhase('lobby')
    if (this.mode === 'practice') this.start()
  }
  transferHost() {
    const replacement = [...this.players].find(([, p]) => p.online && !p.bot)
    if (replacement) this.host = replacement[0]
    return Boolean(replacement)
  }
  act(token: string, data: Command) {
    this.tick()
    const p = this.players.get(token)
    check(this.turn === data.turn, 'The round has moved on.')
    check(p || token === this.host, 'Your seat is no longer available.')
    if (data.action === 'choose') {
      check(p, 'Spectators cannot play.')
      if (isOffice(this.game)) {
        check(p.active && this.office[p.table], 'Your table is no longer playing.')
        this.office[p.table].choose(p, this.phase, data.value, data.lock)
      } else choose(p, this.game, this.phase, data.value, data.pass, data.lock)
      if (p.locked && this.tables.every((table) => table.every((a) => a.locked))) this.advance()
      return
    }
    if (data.action === 'leave') {
      check(
        this.phase === 'lobby' || this.phase === 'done' || this.mode === 'practice' || (p && !p.active),
        'Wait for the game to finish.',
      )
      this.players.delete(token)
      if (this.host === token && !this.transferHost()) this.host = ''
      return
    }
    check(token === this.host, 'Only the host can do that.')
    switch (data.action) {
      case 'start':
        return this.start()
      case 'remove': {
        check(this.phase === 'lobby', 'Only remove players in the lobby.')
        const entry = [...this.players].find(([, other]) => other.name === data.name)
        check(entry && entry[0] !== token, 'Player unavailable.')
        this.players.delete(entry[0])
        break
      }
      case 'reset':
        check(this.phase !== 'lobby', 'Already in the lobby.')
        return this.reset()
      case 'next':
        check(this.mode === 'practice' && this.phase === 'result', 'Wait for the timer.')
        return this.advance()
      default:
        throw new Error('Unknown action.')
    }
  }
  standings(): Row[] {
    if (this.finalScores) return this.finalScores
    const all = [...this.players.values()].sort(
      (a, b) => Number(b.active) - Number(a.active) || b.score - a.score,
    )
    let rank = 1
    return all.map(({ name, avatar, score, active, table, gain, bot, online }, i) => {
      if (i && all[i - 1].score !== score) rank = i + 1
      return { name, avatar, score, active, table, gain, bot, online, rank }
    })
  }
  selection(p: Player): Selection {
    const office =
      p.active && (this.phase === 'second' || this.phase === 'result') && this.office[p.table]
    return {
      first: p.first,
      choice:
        this.phase === 'first'
          ? p.first
          : office && office.game === 'meeting'
            ? office.desks[office.table.indexOf(p)].marks
            : p.second,
      pass: p.pass,
      locked: p.locked,
    }
  }
  view(token: string, invite = '', standings = this.standings()): State {
    const p = this.players.get(token)
    check(p || token === this.host, 'Your seat is no longer available.')
    const row = standings.find((r) => r.name === p?.name)
    const inGame = p && p.active && ['first', 'second', 'result'].includes(this.phase)
    const office = inGame && p ? this.office[p.table] : undefined
    return {
      code: this.code,
      game: this.game,
      mode: this.mode,
      phase: this.phase,
      stage: this.stage,
      round: this.round,
      turn: this.turn,
      until: this.until,
      now: this.now(),
      host: token === this.host,
      hostName: this.players.get(this.host)?.name,
      tables: this.tables.length,
      standings,
      history: this.history,
      invite,
      me:
        p && row
          ? {
              ...row,
              ...(this.phase === 'done' && p.icebreaker && { icebreaker: p.icebreaker }),
              ...this.selection(p),
              passes: p.passes,
            }
          : undefined,
      play: inGame
        ? office
          ? { office: office.view(p, this.phase) }
          : roundView(this.game, this.tables[p.table], p, this.phase, this.question)
        : {},
    }
  }
}
