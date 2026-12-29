import { games, type GameId } from '../shared/model'

export const localGames = {
  boost: {
    name: '2048 Boost',
    pitch: 'Slide matching tiles together. Merge two pairs at once to keep a space free.',
    steps: [
      'Swipe, tap an arrow or use the arrow keys or WASD to slide every tile. Equal tiles combine once per slide. Two 4s become an 8 and earn 8 points.',
      'The next tile appears in a random empty space after a move. Merge two or more pairs in one slide to skip that tile for a turn.',
      'Reach 2048 to win. If no moves remain, the game ends. Your final score counts toward session points. Unfinished boards and your best score stay in this browser.',
    ],
  },
  chess: {
    name: 'Chess',
    pitch: 'Checkmate a bot or challenge a friend on the same device.',
    steps: [
      'White moves first. Play against a bot or pass the device between turns. Tap a piece to see legal moves, then tap its destination. You can also drag pieces.',
      'To castle, move the king two squares toward a rook. A pawn on the last rank promotes to a piece of your choice. In check, you must protect your king.',
      'Checkmate wins 60 points. A draw earns 20 each. Your unfinished match in each mode stays in this browser. Play again to switch colours.',
    ],
  },
  sudoku: {
    name: 'Sudoku',
    pitch: 'Fill the grid with digits from 1 to 9. Each puzzle has one solution.',
    steps: [
      'Place 1 to 9 once in every row, column and 3×3 box. The starting numbers stay fixed.',
      'Select a square and tap a number or use your keyboard. Notes let you pencil in possibilities. Duplicates appear in red.',
      'Solve the puzzle for 60, 90 or 120 points depending on difficulty. Each hint costs 5 points. You can return to an unfinished puzzle on this device.',
    ],
  },
  xox: {
    name: 'XOX',
    pitch: 'Line up three marks before your rival does. Play a bot or a friend.',
    steps: [
      'Take turns placing X and O on empty squares. Play the bot or pass one device between two people.',
      'Complete a row, column or diagonal of three marks to win 10 points. A full board without a winner earns 3 points each.',
      'The starting player alternates on rematches. The session points badge tracks X’s score.',
    ],
  },
  prism: {
    name: 'Prism Rush',
    pitch: 'Match cards to two crystals. Connect both in one turn for triple points.',
    steps: [
      'Take turns choosing a card from the shared hand. Match a crystal by its colour or symbol. The small bars also identify the colour.',
      'Pick which matching crystal to replace. Score 1 point for a single match or 3 if the card fits both crystals. Only the crystal you choose changes.',
      'A fresh card fills the empty slot. If no card fits, the hand refreshes. The highest score after six turns each wins. The first player earns the session points.',
    ],
  },
} as const

export type LocalId = keyof typeof localGames
export type LibraryId = GameId | LocalId
export const catalog = { ...localGames, ...games }
export const gameIds = Object.keys(catalog) as LibraryId[]
export const isLocal = (id: LibraryId): id is LocalId => Object.hasOwn(localGames, id)

export const minutes = {
  boost: 5,
  chess: 15,
  sudoku: 10,
  xox: 1,
  prism: 3,
  sync: 5,
  meeting: 4,
  pitch: 7,
  mystery: 6,
  lunch: 5,
  poll: 5,
  emoji: 5,
}
export type LocalMode = 'solo' | 'bot' | 'local'
export type LocalResult = {
  game: LocalId
  mode: LocalMode
  scores: number[]
}
