import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  levels,
  newPrism,
  playCard,
  prismBot,
  prismTurns,
  puzzle,
  related,
  solutionCount,
  valueOfCard,
  winner,
  xoxBot,
  type PrismBoard,
} from '../src/localRules.ts'

test('Sudoku has exactly one solution at every difficulty and preserves all clues', () => {
  for (const level of levels) {
    const { givens, solution, values, notes } = puzzle(level)
    assert.deepEqual(values, givens)
    assert.notEqual(values, givens)
    assert.ok(notes.every((n) => !n))
    assert.equal(solutionCount(givens), 1)
    assert.equal(solutionCount(solution), 1)
    assert.ok(givens.includes(0))
    solution.forEach((digit, i) => {
      assert.ok(digit >= 1 && digit <= 9)
      if (givens[i]) assert.equal(givens[i], digit)
      for (let j = 0; j < i; j++) if (related(i, j)) assert.notEqual(solution[j], digit)
    })
  }
})

test('Sudoku detects ambiguous boards and rejects duplicates in rows, columns and boxes', () => {
  const grid = Array(81).fill(0)
  assert.equal(solutionCount(grid), 2)
  grid[0] = 4
  for (const i of [6, 54, 20]) {
    grid[i] = 4
    assert.equal(solutionCount(grid), 0)
    grid[i] = 0
  }
})

test('XOX recognises wins in each direction and a full draw', () => {
  assert.deepEqual(winner(['X', 'X', 'X', 'O', '', 'O', '', '', '']), [0, 1, 2])
  assert.deepEqual(winner(['X', 'O', 'X', '', 'O', '', '', 'O', 'X']), [1, 4, 7])
  assert.deepEqual(winner(['X', 'O', 'O', '', 'X', '', '', '', 'X']), [0, 4, 8])
  assert.deepEqual(winner(['X', 'X', 'O', '', 'O', '', 'O', '', 'X']), [2, 4, 6])
  assert.equal(winner(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']), undefined)
})

test('XOX bot takes a win before blocking, blocks a threat and takes the centre', () => {
  assert.equal(xoxBot(['X', 'X', '', 'O', 'O', '', 'X', '', '']), 5)
  assert.equal(xoxBot(['X', 'X', '', '', 'O', '', '', '', '']), 2)
  assert.equal(xoxBot(['X', '', '', '', '', '', '', '', '']), 4)
})

test('Prism Rush rejects invalid moves and replaces only the chosen crystal', () => {
  const board: PrismBoard = {
    hand: [
      { colour: 0, shape: 1 },
      { colour: 2, shape: 0 },
      { colour: 3, shape: 2 },
      { colour: 0, shape: 2 },
      { colour: 1, shape: 3 },
    ],
    targets: [
      { colour: 0, shape: 0 },
      { colour: 1, shape: 1 },
    ],
    refreshed: false,
    turn: 0,
    scores: [0, 0],
  }
  assert.deepEqual(
    board.hand.map((c) => valueOfCard(c, board.targets)),
    [3, 1, 0, 1, 1],
  )
  assert.equal(playCard(board, 1, 1), board)
  assert.equal(playCard(board, 2, 0), board)
  assert.equal(playCard(board, 5, 1), board)
  const next = playCard(board, 0, 1)
  assert.deepEqual(next.targets, [board.targets[0], board.hand[0]])
  assert.deepEqual(next.scores, [3, 0])
  assert.deepEqual(board.scores, [0, 0])
  assert.equal(next.turn, 1)
})

test('Prism Rush keeps five distinct cards, a legal move and six turns per player', () => {
  for (let n = 0; n < 40; n++) {
    let board = newPrism()
    assert.ok(board.hand.some((c) => valueOfCard(c, board.targets) === 3))
    for (let turn = 0; turn < 12; turn++) {
      assert.equal(board.turn, turn)
      assert.equal(board.hand.length, 5)
      assert.equal(new Set([...board.targets, ...board.hand].map((c) => c.colour * 4 + c.shape)).size, 7)
      const best = Math.max(...board.hand.map((c) => valueOfCard(c, board.targets)))
      assert.ok(best > 0)
      const expected = [...board.scores]
      expected[turn % 2] += best
      board = prismBot(board)
      assert.deepEqual(board.scores, expected)
    }
    assert.equal(board.turn, prismTurns)
    assert.equal(prismBot(board), board)
  }
})
