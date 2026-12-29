const random = (size: number) => Math.floor(Math.random() * size)
function shuffled<T>(values: T[]) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}

// Sudoku. Shuffle rows within each band and columns within each stack.
const row = (i: number) => Math.floor(i / 9)
const col = (i: number) => i % 9
const box = (i: number) => 3 * Math.floor(row(i) / 3) + Math.floor(col(i) / 3)
export function related(i: number, j: number) {
  return row(i) === row(j) || col(i) === col(j) || box(i) === box(j)
}
const indices = Array.from({ length: 81 }, (_, i) => i)
const groups = () => shuffled([0, 1, 2]).flatMap((g) => shuffled([0, 1, 2]).map((n) => g * 3 + n))

// Stop on the second solution. Try the cell with the fewest candidates first.
export function solutionCount(board: number[]) {
  const rows = Array(9).fill(0),
    columns = Array(9).fill(0),
    boxes = Array(9).fill(0)
  const blanks: number[] = []
  for (const i of indices) {
    if (!board[i]) {
      blanks.push(i)
      continue
    }
    const bit = 1 << board[i]
    if ((rows[row(i)] | columns[col(i)] | boxes[box(i)]) & bit) return 0
    rows[row(i)] |= bit
    columns[col(i)] |= bit
    boxes[box(i)] |= bit
  }
  function count(start: number): number {
    if (start === blanks.length) return 1
    let best = start,
      fewest = 10,
      options = 0
    for (let pos = start; pos < blanks.length; pos++) {
      const i = blanks[pos]
      const available = 1022 & ~(rows[row(i)] | columns[col(i)] | boxes[box(i)])
      if (!available) return 0
      let n = 0
      for (let m = available; m; m &= m - 1) n++
      if (n < fewest) {
        best = pos
        options = available
        fewest = n
        if (n === 1) break
      }
    }
    ;[blanks[start], blanks[best]] = [blanks[best], blanks[start]]
    const i = blanks[start],
      r = row(i),
      c = col(i),
      b = box(i)
    let total = 0
    while (options && total < 2) {
      const bit = options & -options
      options ^= bit
      rows[r] |= bit
      columns[c] |= bit
      boxes[b] |= bit
      total += count(start + 1)
      rows[r] ^= bit
      columns[c] ^= bit
      boxes[b] ^= bit
    }
    ;[blanks[start], blanks[best]] = [blanks[best], blanks[start]]
    return Math.min(2, total)
  }
  return count(0)
}

export const levels = ['Easy', 'Medium', 'Hard'] as const
export type Level = (typeof levels)[number]
export function puzzle(level: Level) {
  const rows = groups(),
    cols = groups(),
    digits = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9])
  const solution = indices.map((i) => {
    const r = rows[row(i)]
    return digits[(r * 3 + Math.floor(r / 3) + cols[col(i)]) % 9]
  })
  const givens = [...solution]
  let remaining = { Easy: 36, Medium: 45, Hard: 52 }[level]
  for (const i of shuffled([...indices])) {
    givens[i] = 0
    if (solutionCount(givens) !== 1) givens[i] = solution[i]
    else if (--remaining === 0) break
  }
  return { level, givens, solution, values: [...givens], notes: indices.map(() => 0), hints: 0 }
}
export type Puzzle = ReturnType<typeof puzzle>

// XOX
export type Mark = '' | 'X' | 'O'
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]
export function winner(board: Mark[]) {
  return lines.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c])
}
export function xoxBot(board: Mark[]) {
  const empty = board.flatMap((v, i) => (v ? [] : [i]))
  for (const mark of ['O', 'X'] as const) {
    const move = empty.find((i) => winner(board.map((v, j) => (i === j ? mark : v))))
    if (move !== undefined) return move
  }
  if (!board[4]) return 4
  const corners = empty.filter((i) => i % 2 === 0)
  return corners.length ? corners[random(corners.length)] : empty[random(empty.length)]
}

// Prism Rush. Four colours, four symbols and a shared hand of five.
export const colours = ['Azure', 'Rose', 'Amber', 'Violet']
export const shapes = ['Moon', 'Heart', 'Star', 'Diamond']
export type Card = { colour: number; shape: number }
export type PrismBoard = {
  targets: Card[]
  hand: Card[]
  scores: number[]
  turn: number
  refreshed: boolean
}
export const prismTurns = 12
const deck = colours.flatMap((_, colour) => shapes.map((_, shape) => ({ colour, shape })))
function available(used: Card[]) {
  return deck.filter((c) => !used.some((u) => u.colour === c.colour && u.shape === c.shape))
}
export function matches(a: Card, b: Card) {
  return a.colour === b.colour || a.shape === b.shape
}
export function valueOfCard(card: Card, targets: Card[]) {
  const hits = targets.filter((target) => matches(card, target)).length
  return hits === 2 ? 3 : hits
}
function deal(targets: Card[]) {
  const pool = shuffled(available(targets))
  // Offer a choice between a link and two single matches whenever a link exists.
  const link = pool.filter((c) => valueOfCard(c, targets) === 3).slice(0, 1)
  const singles = pool.filter((c) => valueOfCard(c, targets) === 1).slice(0, 2)
  const hand = [...link, ...singles]
  return shuffled([...hand, ...pool.filter((c) => !hand.includes(c))].slice(0, 5))
}
export function newPrism(): PrismBoard {
  const first = deck[random(deck.length)]
  const others = deck.filter((c) => !matches(c, first))
  const targets = [first, others[random(others.length)]]
  return { targets, hand: deal(targets), refreshed: false, scores: [0, 0], turn: 0 }
}
export function playCard(board: PrismBoard, index: number, destination: number): PrismBoard {
  const selected = board.hand[index]
  if (
    board.turn >= prismTurns ||
    !selected ||
    !board.targets[destination] ||
    !matches(selected, board.targets[destination])
  )
    return board
  const points = valueOfCard(selected, board.targets)
  const scores = [...board.scores]
  scores[board.turn % 2] += points
  const targets = board.targets.map((t, i) => (i === destination ? selected : t))
  const pool = available([...board.targets, ...board.hand])
  const hand = board.hand.map((c, i) => (i === index ? pool[random(pool.length)] : c))
  const refreshed = !hand.some((c) => valueOfCard(c, targets))
  return { targets, hand: refreshed ? deal(targets) : hand, refreshed, scores, turn: board.turn + 1 }
}
export function prismBot(board: PrismBoard) {
  const best = Math.max(...board.hand.map((c) => valueOfCard(c, board.targets)))
  const index = board.hand.findIndex((c) => valueOfCard(c, board.targets) === best)
  const destinations = board.targets.flatMap((t, i) => (matches(t, board.hand[index]) ? [i] : []))
  return playCard(board, index, destinations[random(destinations.length)])
}
