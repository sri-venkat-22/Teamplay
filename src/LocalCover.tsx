import { useId } from 'react'
import type { LocalId } from './catalog'
import { ChessPiece } from './ChessPiece'

const ink = '#241c37'
const ivory = '#fff9e7'
const spark = 'M0-32Q5-5 29 0Q5 5 0 32Q-5 5-29 0Q-5-5 0-32Z'

function SudokuPad() {
  return (
    <g transform="translate(197 91) rotate(-10) scale(.93)">
      <rect x="-72" y="-63" width="144" height="136" rx="10" fill="#186c7e" />
      <rect x="-72" y="-69" width="144" height="136" rx="10" fill={ivory} />
      <g strokeWidth="2.6">
        <path d="M-60-51h120V57H-60Z" fill="white" />
        <path d="M-20-51h40v36h-40ZM-60 21h40v36h-40ZM20-15h40v36H20Z" fill="#ffd144" />
        <path d="M-20-51V57M20-51V57M-60-15H60M-60 21H60" fill="none" />
        {[-45, -15, 15, 45].map((x) => (
          <rect key={x} x={x - 4} y="-76" width="8" height="18" rx="4" fill="#ff8562" />
        ))}
      </g>
      {[5, 3, 8, 2, 7, 9, 4, 6, 1].map((n, i) => (
        <text
          key={n}
          textAnchor="middle"
          x={((i % 3) - 1) * 40}
          y={Math.floor(i / 3) * 36 - 23}
          fontFamily="DM,sans-serif"
          fontSize="28"
          fontWeight="900"
          stroke="none"
          fill={ink}
        >
          {n}
        </text>
      ))}
      <g transform="translate(85 8) rotate(46)">
        <rect x="-12" y="-66" width="24" height="28" rx="7" fill="#ff6664" />
        <path d="M-12-48H12V34L0 60L-12 34Z" fill="#ffc43c" />
        <path d="M-6-37V30" stroke="#fff4ad" strokeWidth="6" />
        <path d="M5-37V30" stroke="#ee831b" strokeWidth="6" />
        <path d="M-12 34L-6 30L0 34L6 30L12 34L0 60Z" strokeWidth="2.5" fill="#ffd6aa" />
        <path d="M-4 51H4L0 60Z" fill={ink} />
        <rect x="-13" y="-50" width="26" height="12" rx="2" fill="#f8f4ef" />
      </g>
    </g>
  )
}

function CrossAndCircle() {
  return (
    <>
      <g transform="translate(261 89) rotate(13)" fill="none">
        <ellipse cy="7" rx="46" ry="52" strokeWidth="43" />
        <ellipse cy="7" rx="46" ry="52" strokeWidth="34" stroke="#e35d25" />
        <ellipse rx="46" ry="52" strokeWidth="43" />
        <ellipse rx="46" ry="52" strokeWidth="34" stroke="#ffcf42" />
        <path d="M-56 -9Q-51-47 -19-58M-8-61L-6-61" stroke={ivory} strokeWidth="6" />
      </g>
      <g transform="translate(161 86) rotate(-13)" fill="none">
        {(
          [
            [8, 44, ink],
            [8, 35, '#4895ba'],
            [0, 44, ink],
            [0, 35, '#fff7dc'],
          ] as const
        ).map(([y, width, color]) => (
          <path
            key={color + '-' + y}
            d="M-39-42L39 42M39-42L-39 42"
            transform={'translate(0 ' + y + ')'}
            stroke={color}
            strokeWidth={width}
          />
        ))}
        <path d="M-39-51Q-36-51-24-38M14 0L43 29M-39 52L-29 42" stroke="#bce6e7" strokeWidth="5" />
      </g>
      <path d="M89 47L75 39M100 32L89 13M347 125L362 132M339 139L348 152" fill="none" />
    </>
  )
}

function PrismCards() {
  return (
    <g transform="translate(210 86)">
      {[
        { x: -65, y: 11, angle: -22, color: '#34bddd', symbol: 'M9-30A30 30 0 1 0 27 14Q-10 16 9-30Z' },
        { x: 65, y: 11, angle: 22, color: '#ff7295', symbol: 'M0 29C-57-6-22-40 0-19C22-40 57-6 0 29Z' },
        { x: 0, y: -5, angle: -4, color: '#ff5d43', symbol: spark },
      ].map(({ x, y, angle, color, symbol }) => (
        <g key={x} transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}>
          <rect x="-44" y="-57" width="88" height="124" rx="12" fill={ink} />
          <rect x="-44" y="-62" width="88" height="124" rx="12" fill={ivory} />
          <rect x="-37" y="-55" width="74" height="110" rx="7" fill={color} strokeWidth="2" />
          <path d="M-28-45V-36M-22-45V-36M22 36V45M28 36V45" strokeWidth="3" stroke={ivory} />
          <path d={symbol} fill={x === 0 ? '#ffdc55' : ivory} strokeWidth="3" />
        </g>
      ))}
    </g>
  )
}

function BoostTiles() {
  return (
    <>
      {[
        { x: 129, y: 91, angle: -15, fill: '#62e5c4', side: '#1d9082', number: 8 },
        { x: 291, y: 91, angle: 15, fill: '#ff876a', side: '#d24451', number: 8 },
        { x: 210, y: 78, angle: -4, fill: '#ffd448', side: '#f49430', number: 16 },
      ].map(({ x, y, angle, fill, side, number }) => (
        <g
          key={x}
          transform={
            'translate(' +
            x +
            ' ' +
            y +
            ') rotate(' +
            angle +
            ') scale(' +
            (number === 16 ? 1.2 : 0.94) +
            ')'
          }
        >
          <rect x="-46" y="-37" width="92" height="92" rx="18" fill={side} />
          <rect x="-46" y="-46" width="92" height="92" rx="18" fill={fill} />
          <path d="M-38-21Q-40-38-22-38H-10M-2-38H2" stroke={ivory} strokeWidth="5" fill="none" />
          <text
            y="24"
            textAnchor="middle"
            fontFamily="Lilita, sans-serif"
            fontSize="69"
            fill={ink}
            stroke="none"
          >
            {number}
          </text>
        </g>
      ))}
      <path d="M137 25L131 14M118 33L101 23M288 24L295 13M305 34L322 24" />
    </>
  )
}

function ChessCover() {
  return (
    <>
      <ellipse stroke="none" cx="211" cy="151" rx="112" ry="15" fill="#1c3750" opacity=".33" />
      <g transform="translate(177 -2) scale(3.63) rotate(8 24 24)">
        <ChessPiece type="r" color="b" />
      </g>
      <g transform="translate(74 -1) scale(3.8) rotate(-9 24 24)">
        <ChessPiece type="n" color="w" />
      </g>
      <path d="M90 65L76 56M103 48L90 33M91 87L80 87" fill="none" />
    </>
  )
}

const covers = {
  boost: {
    Art: BoostTiles,
    background: '#86cfff',
    shade: '#347adb',
    sparks: [
      [40, 69, 0.48],
      [60, 133, 0.24],
      [350, 39, 0.28],
      [374, 112, 0.45],
    ],
  },
  chess: {
    Art: ChessCover,
    background: '#ffdc69',
    shade: '#ed9231',
    sparks: [
      [51, 113, 0.43],
      [204, 21, 0.32],
      [349, 73, 0.52],
      [375, 116, 0.22],
    ],
  },
  sudoku: {
    Art: SudokuPad,
    background: '#75e1ce',
    shade: '#159e96',
    sparks: [
      [51, 98, 0.46],
      [98, 47, 0.28],
      [348, 134, 0.36],
    ],
  },
  xox: {
    Art: CrossAndCircle,
    background: '#ff9072',
    shade: '#ec4b54',
    sparks: [
      [47, 81, 0.42],
      [87, 142, 0.3],
      [320, 23, 0.24],
      [374, 97, 0.38],
    ],
  },
  prism: {
    Art: PrismCards,
    background: '#bda6ff',
    shade: '#7754c7',
    sparks: [
      [57, 63, 0.55],
      [100, 24, 0.25],
      [35, 99, 0.24],
      [344, 84, 0.32],
      [368, 133, 0.52],
    ],
  },
}

// The same illustrated pieces appear on the shelf, in the rules and in the score history.
export function LocalCover({ id }: { id: LocalId }) {
  const { Art, background, shade, sparks } = covers[id]
  const pattern = useId().replace(/[^a-z0-9]/gi, '')
  return (
    <svg viewBox="0 0 420 180" preserveAspectRatio="xMidYMid slice" focusable="false">
      <defs>
        <pattern
          id={pattern + 'dots'}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(30)"
        >
          <circle cx="3" cy="3" r="1.25" fill={shade} />
        </pattern>
        {id === 'sudoku' && (
          <pattern
            id={pattern + 'grid'}
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(12)"
          >
            <path d="M0 40V0H40" stroke={shade} strokeWidth="4" fill="none" />
          </pattern>
        )}
        {id === 'chess' && (
          <pattern
            id={pattern + 'checks'}
            width="88"
            height="88"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-12)"
          >
            <path d="M0 0H44V44H0ZM44 44H88V88H44Z" fill={shade} />
          </pattern>
        )}
      </defs>
      <rect width="420" height="180" fill={background} />
      {id === 'chess' && (
        <rect width="420" height="180" fill={'url(#' + pattern + 'checks)'} opacity=".48" />
      )}
      {id === 'boost' && (
        <path
          d="M0 56L97 91L0 126ZM420 56L323 91L420 126ZM0 0L130 48L95 0ZM420 0L290 48L325 0ZM0 180L116 136L79 180ZM420 180L304 136L341 180Z"
          fill={shade}
          opacity=".59"
        />
      )}
      {id === 'sudoku' && (
        <rect width="420" height="180" fill={'url(#' + pattern + 'grid)'} opacity=".55" />
      )}
      {id === 'xox' && (
        <path
          fill={shade}
          opacity=".6"
          d="M-1 112L207 88L-1 176ZM23 181L210 88L122 181ZM263 181L211 88L363 181ZM421 167L210 88L421 116ZM421 35L210 88L377 -1H421ZM326 -1L210 88L258 -1ZM159 -1L210 88L70 -1ZM-1 5L210 88L-1 54Z"
        />
      )}
      {id === 'prism' && (
        <g fill={shade}>
          <path opacity=".34" d="M0 149L268 0H420L105 180H0ZM134 180L420 16V45L178 180Z" />
          <path opacity=".6" d="M0 0H105L0 58ZM420 180H220L420 69Z" />
        </g>
      )}
      <path
        d="M0 0H176Q84 33 55 180H0ZM420 0H344Q347 122 262 180H420Z"
        fill={'url(#' + pattern + 'dots)'}
        opacity=".8"
      />
      <g stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <g className="piece">
          <Art />
        </g>
        {sparks.map(([x, y, k], i) => (
          <path
            key={x}
            d={spark}
            fill={i % 2 ? '#ffe46a' : ivory}
            strokeWidth="6"
            transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'}
          />
        ))}
      </g>
    </svg>
  )
}
