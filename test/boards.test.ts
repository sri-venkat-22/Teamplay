import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import {
  boostOutcome,
  directions,
  newBoost,
  slide,
  swipeDirection,
  validBoost,
} from '../src/boostRules.ts'
import { chessBot, chessResult, replay, resumeChess } from '../src/chessRules.ts'

const puzzle = (...values: number[]) => ({
  cells: values.concat(Array(16 - values.length).fill(0)),
  score: 12,
  next: 4,
})

test('Boost starts with two tiles and validates saved boards', () => {
  const fresh = newBoost()
  assert.equal(fresh.cells.filter(Boolean).length, 2)
  assert.ok(validBoost(fresh))
  assert.ok(!validBoost(puzzle(2, 6)))
  assert.ok(!validBoost({ ...fresh, cells: [4, 4] }))
  assert.ok(!validBoost({ ...fresh, next: 8 }))
  assert.ok(!validBoost({ ...fresh, score: -1 }))
})

test('Boost does not consume a preview tile on a blocked move or a double merge', () => {
  assert.equal(slide(puzzle(2, 4), 'left'), null)
  const original = puzzle(2, 2, 2, 2)
  const next = slide(original, 'left')!
  assert.equal(next.boosted, true)
  assert.equal(next.spawn, -1)
  assert.deepEqual(next.board, { ...puzzle(4, 4), score: 20 })
  assert.deepEqual(next.sources.slice(0, 2), [
    [0, 1],
    [2, 3],
  ])
  assert.deepEqual(original, puzzle(2, 2, 2, 2))
})

test('Boost lines merge once per tile in the direction of travel, then add the preview', () => {
  for (const direction of directions) {
    const board =
      direction === 'up' || direction === 'down' ? puzzle(2, 0, 0, 0, 2, 0, 0, 0, 2) : puzzle(2, 2, 2)
    const { board: next, gain, spawn, sources } = slide(board, direction)!
    const leading = { up: 0, down: 12, left: 0, right: 3 }[direction]
    assert.equal(gain, 4)
    assert.equal(next.score, 16)
    assert.equal(next.cells[leading], 4)
    assert.equal(sources[leading].length, 2)
    assert.equal(next.cells[spawn], board.next)
    assert.equal(next.cells.filter(Boolean).length, 3)
  }
  assert.deepEqual(slide(puzzle(2, 2, 4), 'left')!.board.cells.slice(0, 2), [4, 4])
})

test('Boost ends at the target or when all four directions are blocked', () => {
  const won = slide(puzzle(1024, 1024), 'right')!.board
  assert.equal(boostOutcome(won.cells), 'won')
  assert.equal(slide(won, 'left'), null)
  const full = puzzle(2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2)
  assert.equal(boostOutcome(full.cells), 'stuck')
  assert.equal(validBoost(full), false)
  full.cells[15] = 4
  assert.equal(boostOutcome(full.cells), null)
  assert.ok(slide(full, 'down'))
})

test('Swipe input ignores taps and chooses the dominant direction', () => {
  assert.equal(swipeDirection(3, -10), null)
  assert.equal(swipeDirection(80, -15), 'right')
  assert.equal(swipeDirection(-95, 67), 'left')
  assert.equal(swipeDirection(42, -60), 'up')
  assert.equal(swipeDirection(-7, 55), 'down')
})

test('Chess bot takes mate and leaves the live board and history untouched', () => {
  const { game } = replay(['f2f3', 'e7e5', 'g2g4'])
  const before = game.fen()
  const move = chessBot(game)!
  assert.equal(move.san, 'Qh4#')
  assert.equal(game.fen(), before)
  assert.equal(game.history().length, 3)
  game.move(move)
  assert.deepEqual(chessResult(game, 'w'), { reason: 'Checkmate', winner: 1, scores: [0, 60] })
  assert.deepEqual(chessResult(game, 'b')?.scores, [60, 0])
  assert.equal(chessBot(game), null)
})

test('Chess bot makes legal replies as either colour and avoids mate in one', () => {
  const game = new Chess()
  game.move(chessBot(game)!)
  game.move(chessBot(game)!)
  assert.equal(game.history().length, 2)
  const threat = replay(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4']).game
  threat.move(chessBot(threat)!)
  assert.ok(!threat.moves().includes('Qxf7#'))
})

test('Chess saves retain castling, en passant and promotion choices', () => {
  const opening = ['e2e4', 'a7a6', 'e4e5', 'd7d5']
  const save = { first: 'b', moves: opening } as const
  assert.deepEqual(resumeChess(save, 'w'), save)
  const { game } = replay([...opening, 'e5d6'])
  assert.equal(game.get('d5'), undefined)
  assert.equal(game.get('d6')?.type, 'p')
  const castled = replay(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'e1g1'])
  assert.equal(castled.history.at(-1)?.san, 'O-O')
  assert.equal(castled.game.get('f1')?.type, 'r')
  const promotion = replay(['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2', 'b7a8n'])
  assert.equal(promotion.game.get('a8')?.type, 'n')
  assert.deepEqual(resumeChess({ first: 'w', moves: ['e2e5'] }, 'w'), { first: 'w', moves: [] })
})

test('Chess draws score once for each player and finished matches do not resume', () => {
  const cycle = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
  const moves = [...cycle, ...cycle]
  const { game } = replay(moves)
  assert.deepEqual(chessResult(game, 'w'), {
    reason: 'Threefold repetition',
    winner: null,
    scores: [20, 20],
  })
  assert.deepEqual(resumeChess({ first: 'w', moves }, 'b'), { first: 'b', moves: [] })
  const stalemate = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')
  assert.equal(chessResult(stalemate, 'w')?.reason, 'Stalemate')
  const kings = new Chess('7k/8/6K1/8/8/8/8/8 w - - 0 1')
  assert.equal(chessResult(kings, 'w')?.reason, 'Insufficient material')
  const fifty = new Chess('7k/8/6K1/8/8/8/8/R7 w - - 100 77')
  assert.equal(chessResult(fifty, 'w')?.reason, 'Fifty-move rule')
})
