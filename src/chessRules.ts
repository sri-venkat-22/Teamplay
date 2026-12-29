import { Chess, type Color, type Move, type PieceSymbol } from 'chess.js'

export type ChessSave = { first: Color; moves: string[] }
export const chessSlot = (bot: boolean) => (bot ? 'chess-bot' : 'chess-local')

export function replay(moves: string[]) {
  const game = new Chess()
  const history = moves.map((lan) =>
    game.move({
      from: lan.slice(0, 2),
      to: lan.slice(2, 4),
      promotion: lan[4],
    }),
  )
  return { game, history }
}

export function resumeChess(saved: ChessSave | null, first: Color): ChessSave {
  if (saved && (saved.first === 'w' || saved.first === 'b') && Array.isArray(saved.moves)) {
    try {
      if (!replay(saved.moves).game.isGameOver()) return saved
    } catch {
      // A partial or obsolete move list cannot be resumed.
    }
  }
  return { first, moves: [] }
}

export function chessResult(game: Chess, first: Color) {
  if (game.isCheckmate()) {
    const winner = game.turn() === first ? 1 : 0
    return { reason: 'Checkmate', winner, scores: winner === 0 ? [60, 0] : [0, 60] }
  }
  const reason = game.isStalemate()
    ? 'Stalemate'
    : game.isThreefoldRepetition()
      ? 'Threefold repetition'
      : game.isInsufficientMaterial()
        ? 'Insufficient material'
        : game.isDrawByFiftyMoves()
          ? 'Fifty-move rule'
          : null
  return reason ? { reason, winner: null, scores: [20, 20] } : null
}

const values: Record<PieceSymbol, number> = { p: 100, n: 310, b: 325, r: 500, q: 900, k: 20000 }
function gain(move: Move) {
  return (
    (move.captured ? values[move.captured] : 0) + (move.promotion ? values[move.promotion] - 100 : 0)
  )
}

function position(move: Move) {
  const { piece, to, from, color } = move
  if (move.isKingsideCastle() || move.isQueensideCastle()) return 55
  if (piece === 'k') return -25
  const home = color === 'w' ? '1' : '8'
  const central = 'de'.includes(to[0]) && '45'.includes(to[1])
  const developing = (piece === 'n' || piece === 'b') && from[1] === home
  const advance = color === 'w' ? +to[1] - 2 : 7 - +to[1]
  return (
    (central ? 26 : 0) +
    (developing ? 18 : 0) +
    (piece === 'p' ? advance * 4 : 0) +
    (move.san.endsWith('+') ? 12 : 0)
  )
}

// Compare each candidate with the opponent's best immediate reply. Search on a
// separate board so the live move history and repetition counts stay intact.
export function chessBot(current: Chess) {
  if (current.isGameOver()) return null
  const game = new Chess(current.fen())
  const options = game.moves({ verbose: true })
  const mate = options.find((move) => move.san.endsWith('#'))
  if (mate) return mate
  let best = -Infinity
  let choice = options[0]
  for (const move of options) {
    game.move(move)
    let risk = 0
    const replies = game.moves({ verbose: true })
    for (const reply of replies) {
      if (reply.san.endsWith('#')) {
        risk = 100000
        break
      }
      let cost = gain(reply)
      if (reply.captured && game.isAttacked(reply.to, move.color)) {
        cost -= values[reply.piece]
      }
      risk = Math.max(risk, cost)
    }
    const score = replies.length ? gain(move) + position(move) - risk + Math.random() * 10 : -50
    game.undo()
    if (score > best) {
      choice = move
      best = score
    }
  }
  return choice
}
