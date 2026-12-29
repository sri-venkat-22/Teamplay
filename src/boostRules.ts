export const directions = ['left', 'up', 'down', 'right'] as const
export type Direction = (typeof directions)[number]
export type BoostBoard = { cells: number[]; score: number; next: number }

function draw() {
  return Math.random() < 0.9 ? 2 : 4
}

function place(cells: number[], value: number) {
  const empty = cells.flatMap((v, i) => (v ? [] : [i]))
  const index = empty[Math.floor(Math.random() * empty.length)]
  cells[index] = value
  return index
}

export function newBoost(): BoostBoard {
  const cells = Array(16).fill(0)
  place(cells, 2)
  place(cells, draw())
  return { cells, score: 0, next: draw() }
}

export function boostOutcome(cells: number[]) {
  if (cells.includes(2048)) return 'won'
  if (cells.some((v, i) => !v || (i % 4 !== 3 && v === cells[i + 1]) || v === cells[i + 4])) return null
  return 'stuck'
}

export function validBoost(board: BoostBoard) {
  return (
    Array.isArray(board?.cells) &&
    board.cells.length === 16 &&
    board.cells.every(
      (v) => v === 0 || (Number.isInteger(v) && v >= 2 && v <= 1024 && Number.isInteger(Math.log2(v))),
    ) &&
    board.cells.filter(Boolean).length >= 2 &&
    Number.isSafeInteger(board.score) &&
    board.score >= 0 &&
    [2, 4].includes(board.next) &&
    !boostOutcome(board.cells)
  )
}

// Read each line from its leading edge. Keep the source squares for the slide animation.
export function slide(board: BoostBoard, direction: Direction) {
  if (boostOutcome(board.cells)) return null
  const cells: number[] = Array(16).fill(0)
  const sources: number[][] = Array.from({ length: 16 }, () => [])
  let gain = 0
  let pairs = 0
  for (let line = 0; line < 4; line++) {
    const positions = [0, 1, 2, 3].map((i) => {
      switch (direction) {
        case 'left':
          return line * 4 + i
        case 'right':
          return line * 4 + 3 - i
        case 'up':
          return i * 4 + line
        case 'down':
          return (3 - i) * 4 + line
      }
    })
    const occupied = positions.filter((i) => board.cells[i])
    let output = 0
    for (let j = 0; j < occupied.length; j++) {
      const destination = positions[output++]
      const value = board.cells[occupied[j]]
      sources[destination].push(occupied[j])
      cells[destination] = value
      if (value === board.cells[occupied[j + 1]]) {
        sources[destination].push(occupied[++j])
        cells[destination] *= 2
        gain += cells[destination]
        pairs++
      }
    }
  }
  if (cells.every((v, i) => v === board.cells[i])) return null

  // A double merge buys space and preserves the preview for the next turn.
  const boosted = pairs >= 2
  const spawn = boosted ? -1 : place(cells, board.next)
  return {
    board: { cells, score: board.score + gain, next: boosted ? board.next : draw() },
    gain,
    boosted,
    sources,
    spawn,
  }
}

export function swipeDirection(dx: number, dy: number): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return null
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left'
  return dy > 0 ? 'down' : 'up'
}
