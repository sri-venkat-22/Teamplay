import { randomInt } from 'node:crypto'
import { avatars, seats, stalls, symbols } from '../shared/model.ts'
import type { Choice, GameId, Phase, Profile, RoundView } from '../shared/model.ts'
import type { Icebreaker } from '../shared/sync.ts'
import { missions, polls } from './content.ts'

const syncItems = [0, 1, 2, 3, 4, 5]

export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}
export function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    const value = items[i]
    items[i] = items[j]
    items[j] = value
  }
  return items
}

export class Player {
  name: string
  avatar: number
  online = true
  active = true
  table = 0
  score = 0
  gains: number[] = []
  passes = 2
  first: Choice | null = null
  second: number | null = null
  pass = false
  locked = false
  gain = 0
  mission = 0
  clue: number[] = []
  options: number[] = []
  partner?: number
  icebreaker?: Icebreaker

  constructor(
    { name, avatar }: Profile,
    public bot = false,
  ) {
    check(typeof name === 'string', 'Enter a nickname.')
    this.name = name.normalize('NFC').trim().replace(/\s+/gu, ' ')
    check(
      /^[\p{L}\p{M}\p{N} ._'-]{1,16}$/u.test(this.name) && /[\p{L}\p{N}]/u.test(this.name),
      'Use 1–16 characters, including a letter or number.',
    )
    check(Number.isInteger(avatar) && avatars[avatar], 'Pick an avatar.')
    this.avatar = avatar
  }

  startStage(table: number) {
    this.table = table
    this.score = 0
    this.passes = 2
    this.gains = []
  }
  startRound(mission: number) {
    this.gain = 0
    this.first = this.second = null
    this.pass = this.locked = false
    this.mission = mission
    this.clue = []
    this.options = []
    this.partner = undefined
  }
}

export function choose(
  player: Player,
  game: GameId,
  phase: Phase,
  value: Choice,
  pass = false,
  lock = false,
) {
  check(player.active && (phase === 'first' || phase === 'second'), 'That window has closed.')
  check(!player.locked, 'Your choice is already locked.')
  if (game === 'sync' && phase === 'first') {
    check(
      Array.isArray(value) &&
        value.length <= 2 &&
        new Set(value).size === value.length &&
        value.every((i) => syncItems.includes(i)),
      'Choose two different items.',
    )
    check(!lock || value.length === 2, 'Choose two favourites first.')
    player.first = value
  } else if (game === 'emoji' && phase === 'first') {
    check(
      Array.isArray(value) &&
        value.length <= 3 &&
        value.every((i) => Number.isInteger(i) && symbols[i]) &&
        new Set(value).size === value.length,
      'Choose three different symbols.',
    )
    check(!lock || value.length === 3, 'Choose three symbols first.')
    player.first = value
  } else {
    const max =
      game === 'poll' ? (phase === 'first' ? 1 : 100) : game === 'lunch' || game === 'sync' ? 2 : 3
    check(
      typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max,
      'Invalid choice.',
    )
    if (phase === 'first') player.first = value
    else {
      if (game === 'lunch') {
        check(!pass || player.passes > 0, 'No priority passes left.')
        player.pass = pass === true
      }
      player.second = value
    }
  }
  player.locked = lock === true
}

export function counts(table: Player[], final = false) {
  const result = [0, 0, 0]
  for (const p of table) {
    const choice = final ? p.second : p.first
    if (typeof choice === 'number') result[choice]++
  }
  return result
}

function voteResult(table: Player[]) {
  const [a, b] = counts(table)
  return { votes: a + b, percent: a + b ? Math.round((100 * a) / (a + b)) : null }
}

// All players send clockwise. Each phone gets only its incoming clue and four options.
function neighbour(table: Player[], p: Player, direction: number) {
  return table[(table.indexOf(p) + direction + table.length) % table.length]
}
export function secondPhase(game: GameId, table: Player[], round: number) {
  for (const p of table) {
    p.locked = false
    if (game === 'sync') {
      // Rotate through the other seats before pairing anyone twice.
      const partner = neighbour(table, p, 1 + ((round - 1) % (table.length - 1)))
      if (Array.isArray(partner.first) && partner.first.length === 2) {
        p.partner = table.indexOf(partner)
        p.clue = shuffle([...partner.first])
      } else {
        p.clue = shuffle([...syncItems]).slice(0, 2)
      }
      const decoys = shuffle(syncItems.filter((i) => !p.clue.includes(i)))
      p.options = shuffle([p.clue[1], ...decoys.slice(0, 2)])
    }
    if (game === 'lunch' && typeof p.first === 'number') p.second = p.first
    if (game === 'emoji') {
      const sender = neighbour(table, p, -1)
      const message =
        Array.isArray(sender.first) && sender.first.length === 3
          ? sender.first
          : missions[sender.mission][1]
      const missing = randomInt(3)
      p.clue = message.filter((_, i) => i !== missing)
      const others = shuffle(missions.map((_, i) => i).filter((i) => i !== sender.mission))
      p.options = shuffle([sender.mission, ...others.slice(0, 3)])
    }
  }
}

function solved(player: Player, sender: Player) {
  return player.second !== null && player.options[player.second] === sender.mission
}
function sharedPicks(p: Player) {
  return p.partner !== undefined && Array.isArray(p.first) && p.first.length === 2
    ? p.first.filter((i) => p.clue.includes(i))
    : []
}
function tableFavourite(table: Player[]) {
  const votes = syncItems.map(
    (i) =>
      table.filter(({ first }) => Array.isArray(first) && first.length === 2 && first.includes(i))
        .length,
  )
  const best = Math.max(...votes)
  return best >= 2 ? { index: votes.indexOf(best), votes: best } : undefined
}
export function scoreTable(game: GameId, table: Player[], question: number) {
  const crowd = game === 'lunch' ? counts(table, true) : []
  const result = game === 'poll' ? voteResult(table).percent : null
  for (const p of table) {
    let gain = 0
    const last = p.second
    if (game === 'sync') {
      if (last !== null && p.options[last] === p.clue[1]) gain += 3
      const shared = sharedPicks(p)
      gain += shared.length
      if (
        p.partner !== undefined &&
        Array.isArray(p.first) &&
        p.first.length === 2 &&
        (!p.icebreaker || shared.length > p.icebreaker.shared.length)
      ) {
        const { name, avatar } = table[p.partner]
        p.icebreaker = { prompt: question, partner: { name, avatar }, shared }
      }
    }
    if (game === 'lunch' && last !== null) {
      if (p.pass) p.passes--
      if (p.pass || crowd[last] <= seats(table.length)[last]) gain = stalls[last].points
    }
    if (game === 'poll' && result !== null && p.first !== null && last !== null) {
      gain = 100 - Math.abs(result - last)
    }
    if (game === 'emoji') {
      if (solved(p, neighbour(table, p, -1))) gain += 3
      if (Array.isArray(p.first) && p.first.length === 3 && solved(neighbour(table, p, 1), p)) gain += 2
    }
    p.gain = gain
    p.score += gain
    p.gains.push(gain)
  }
}

export function botChoice(game: GameId, table: Player[], p: Player, phase: Phase) {
  const first = phase === 'first'
  if (game === 'sync') {
    return choose(
      p,
      game,
      phase,
      first ? shuffle([...syncItems]).slice(0, 2) : randomInt(3),
      false,
      true,
    )
  }
  if (game === 'lunch') {
    const order = [0, 0, 1, 1, 1, 2][randomInt(6)]
    if (first) return choose(p, game, phase, order, false, true)
    const initial = Number(p.first)
    const busy = counts(table)[initial] > seats(table.length)[initial]
    const pass = p.passes > 0 && busy && randomInt(2) === 0
    return choose(p, game, phase, busy && !pass ? order : initial, pass, true)
  }
  if (game === 'poll')
    return choose(p, game, phase, first ? randomInt(2) : randomInt(4, 17) * 5, false, true)
  if (first) return choose(p, game, phase, missions[p.mission][1], false, true)
  const matches = p.options.map((i) => missions[i][1].filter((s) => p.clue.includes(s)).length)
  const best = Math.max(...matches)
  const tied = p.options.map((_, i) => i).filter((i) => matches[i] === best)
  choose(p, game, phase, randomInt(5) ? tied[randomInt(tied.length)] : randomInt(4), false, true)
}

// Construct each view explicitly, so answers never travel to other phones before scoring.
export function roundView(
  game: GameId,
  table: Player[],
  p: Player,
  phase: Phase,
  poll: number,
): RoundView {
  const reveal = !['first', 'second'].includes(phase)
  if (game === 'sync') {
    if (phase === 'first') return { sync: { prompt: poll } }
    const other = p.partner !== undefined ? table[p.partner] : undefined
    return {
      sync: {
        prompt: poll,
        partner: other && { name: other.name, avatar: other.avatar },
        hint: p.clue[0],
        options: p.options,
        ...(reveal && {
          reveal: { hidden: p.clue[1], shared: sharedPicks(p), favourite: tableFavourite(table) },
        }),
      },
    }
  }
  if (game === 'lunch') {
    if (phase === 'first') return {}
    return {
      lines: counts(table, reveal),
      ...(reveal && {
        orders: table.map(({ name, second, pass, gain }) => ({ name, choice: second, pass, gain })),
      }),
    }
  }
  if (game === 'poll') return { poll: polls[poll], ...(reveal && voteResult(table)) }
  const next = neighbour(table, p, 1)
  const prev = neighbour(table, p, -1)
  return {
    mission: missions[p.mission][0],
    recipient: next.name,
    ...(phase !== 'first' && {
      sender: prev.name,
      clue: p.clue,
      options: p.options.map((i) => missions[i][0]),
    }),
    ...(reveal && { answer: p.options.indexOf(prev.mission), delivered: solved(next, p) }),
  }
}
