import type { Color, PieceSymbol } from 'chess.js'

export const pieceNames = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

// Shared silhouettes for the board, promotion choices, captured pieces and cover.
export function ChessPiece({ type, color }: { type: PieceSymbol; color: Color }) {
  const white = color === 'w'
  const highlight = white ? '#fffdf2' : '#413857'
  const shadow = white ? '#bedbd4' : '#231f39'
  const line = white ? '#251e37' : '#fff4d2'
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className="chess-piece"
    >
      <g
        fill={highlight}
        stroke="#231d35"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {type === 'p' && (
          <>
            <path d="M14 36Q19 31 19 24C11 18 15 7 24 7S37 18 29 24Q29 31 34 36Z" />
            <path
              fill={shadow}
              stroke="none"
              d="M18 22Q32 23 28 9Q36 16 28 23Q26 28 32 35H27Q24 31 25 24Z"
            />
            <path d="M18 25H30" stroke={line} />
          </>
        )}
        {type === 'r' && (
          <>
            <path d="M11 7H17V13H21V7H27V13H31V7H37V18L33 22L34 36H14L15 22L11 18Z" />
            <path fill={shadow} stroke="none" d="M29 21H32L33 35H27Z" />
            <path d="M15 21H33M13 17H35" stroke={line} strokeWidth="1.8" />
          </>
        )}
        {type === 'n' && (
          <>
            <path d="M12 36C12 28 24 28 25 20L17 23L13 28L7 25L9 19L16 12L15 5L22 9L26 4L28 9Q41 13 38 36Z" />
            <path d="M28 11Q37 13 37 35H28Q36 25 28 11" fill={shadow} stroke="none" />
            <path d="M26 17Q26 25 20 27M11 23L12 22" fill="none" stroke={line} />
            <circle cx="18.5" cy="15.5" r="1.65" stroke="none" fill={line} />
          </>
        )}
        {type === 'b' && (
          <>
            <path d="M12 36Q19 32 18 27Q7 19 24 7Q41 19 30 27Q29 32 36 36Z" />
            <path d="M29 14Q34 21 29 26L30 31L34 35H27L25 27Z" fill={shadow} stroke="none" />
            <circle cx="24" cy="6" r="3.2" />
            <path stroke={line} d="M29 13L23 20M17 27H31" />
          </>
        )}
        {type === 'q' && (
          <>
            <path d="M14 36L8 13L18 22L24 8L30 22L40 13L34 36Z" />
            <path d="M14 29H34L33 35H15Z" stroke="none" fill={shadow} />
            <path stroke={line} d="M15 28Q24 25 33 28" />
            <circle cx="8" cy="12" r="3.2" />
            <circle cx="24" cy="7" r="3.5" />
            <circle cx="40" cy="12" r="3.2" />
          </>
        )}
        {type === 'k' && (
          <>
            <path d="M24 4V16M19 8H29" strokeWidth="3.6" />
            <path d="M14 36L13 29C2 16 14 10 24 16C34 10 46 16 35 29L34 36Z" />
            <path d="M36 16Q41 20 34 29L33 35H28Q29 28 36 16" fill={shadow} stroke="none" />
            <path d="M24 17V26M14 29Q24 25 34 29" fill="none" stroke={line} />
          </>
        )}
        <path
          transform={type === 'p' ? 'translate(4.8 0) scale(.8 1)' : undefined}
          d="M12 35Q24 32 36 35L39 41Q39 43 37 43H11Q9 43 9 41Z"
        />
        <path d="M15 39H33" stroke={white ? shadow : line} strokeWidth="1.8" />
      </g>
    </svg>
  )
}
