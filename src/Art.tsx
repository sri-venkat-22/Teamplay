import type { GameId } from '../shared/model'
import { useMemo } from 'react'

export function Title() {
  return (
    <h1 className="logo" aria-label="Canteen Chaos">
      <svg viewBox="0 0 560 229" aria-hidden="true">
        <defs>
          <path id="arc" d="M40 122 Q280 52 520 122" />
          <path id="tilt" d="M63 204 Q275 170 497 186" />
          <linearGradient id="sunny" x2="0" y2="100%">
            <stop stopColor="#ffe854" />
            <stop offset="1" stopColor="#ffad13" />
          </linearGradient>
        </defs>
        {['Canteen', 'Chaos'].map((text, i) => (
          <g
            key={text}
            fontSize={i ? 123 : 98}
            letterSpacing={i ? -4 : -3}
            strokeLinejoin="round"
            textAnchor="middle"
          >
            {[
              ['#412437', 24, 9],
              ['#412437', 21, 0],
              ['#fff9e2', 13, 0],
              ['#472133', 7, 0],
              ['#472133', 0, 0],
            ].map(([color, width, y], j) => (
              <text
                key={j}
                transform={'translate(0 ' + y + ')'}
                stroke={String(color)}
                strokeWidth={width}
                fill={j === 4 ? (i ? 'url(#sunny)' : '#fff9e2') : String(color)}
              >
                <textPath href={i ? '#tilt' : '#arc'} startOffset="50%">
                  {text}
                </textPath>
              </text>
            ))}
          </g>
        ))}
        <g stroke="#452338" strokeWidth="4" strokeLinejoin="round" fill="#ffda36">
          <path d="M55 112l5 15 15 5-15 6-5 16-6-16-16-6 16-5Z" />
          <path d="M503 125l6 19 18 6-18 6-6 20-7-20-18-6 18-6Z" />
          <path d="M492 31l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" />
        </g>
      </svg>
    </h1>
  )
}
function Smile() {
  return (
    <>
      <g stroke="none" fill="#422237">
        <ellipse cx="49" cy="62" rx="3.6" ry="6" />
        <ellipse cx="80" cy="62" rx="3.6" ry="6" />
        <ellipse cx="39" cy="69" rx="6" ry="3.5" fill="#ff9186" />
        <ellipse cx="90" cy="69" rx="6" ry="3.5" fill="#ff9186" />
      </g>
      <path d="M58 68q6 9 13 0" fill="none" strokeWidth="3.5" />
    </>
  )
}
export function Art({ kind }: { kind: GameId | 'pizza' | 'toast' }) {
  if (kind === 'lunch') return <img className="art" src="/dumpling.svg" alt="" draggable={false} />
  return (
    <svg className="art" aria-hidden="true" viewBox="0 0 130 114">
      <ellipse cx="65" cy="100" rx="38" ry="6" fill="#592535" opacity=".18" />
      <g stroke="#422237" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'pizza' && (
          <g transform="rotate(-10 65 57)">
            <path d="M17 28Q63 6 114 29L72 98Q67 104 61 98L17 28Z" fill="#ffb341" />
            <path
              d="M22 32Q65 15 110 33L94 57Q91 61 91 66V77Q88 84 82 78V74L67 96L22 32"
              fill="#ffe586"
              strokeWidth="3"
            />
            <path
              d="M14 28Q11 20 25 16Q67 1 111 20Q123 28 112 36Q109 38 101 34C68 22 43 27 25 34Q16 39 14 28Z"
              fill="#ec9050"
            />
            <g fill="#ff7462" strokeWidth="2.8">
              <circle cx="44" cy="43" r="8" />
              <circle cx="85" cy="40" r="8" />
              <circle cx="64" cy="48" r="5" />
            </g>
            <Smile />
          </g>
        )}
        {kind === 'toast' && (
          <g transform="rotate(9 65 57)">
            <path
              d="M27 49Q11 28 31 17Q69 2 99 20Q118 32 104 49L105 84Q105 94 93 94H36Q23 94 25 83Z"
              fill="#e89a57"
            />
            <path
              d="M34 45Q21 28 38 22Q69 13 95 27Q105 34 96 46L97 82Q97 86 91 86H38Q32 86 33 79Z"
              fill="#ffe8aa"
              stroke="none"
            />
            <rect
              x="53"
              y="27"
              width="30"
              height="20"
              rx="5"
              fill="#ffcb34"
              transform="rotate(-17 68 37)"
              strokeWidth="3"
            />
            <Smile />
            <path d="M118 37l6-3M112 23l4-6M12 58l-6 2" strokeWidth="3" />
          </g>
        )}
        {kind === 'poll' && (
          <g transform="rotate(7 65 56)">
            <path d="M59 17A39 39 0 1 0 98 56H59Z" fill="#7b72e9" />
            <path d="M59 17A39 39 0 1 0 98 56H59Z" transform="translate(0 -6)" fill="#ff8eac" />
            <path d="M59 11A39 39 0 0 0 22 62L59 50Z" fill="#7fe4ff" />
            <path d="M70 6A40 40 0 0 1 110 46V51H70Z" fill="#ffae0d" />
            <path d="M70 6A40 40 0 0 1 110 46H70Z" fill="#ffe260" />
            <path d="M102 16l6-7m3 16 9-3M26 22l-9-5" fill="none" />
            <g transform="translate(-6 2)">
              <Smile />
            </g>
          </g>
        )}
        {kind === 'emoji' && (
          <g transform="rotate(-9 65 57)">
            <path
              d="M17 56Q17 37 36 37H79Q99 37 99 56V71Q99 90 80 90H53L31 101L33 89Q17 86 17 70Z"
              fill="#fffdf6"
            />
            <path
              d="M24 75Q32 83 46 83H90Q84 89 77 88H51L34 97L36 87Q26 84 24 75Z"
              fill="#cdcef8"
              stroke="none"
            />
            <g fill="#422237" stroke="none">
              {[36, 51, 66].map((x) => (
                <circle key={x} cx={x} cy="64" r="4.5" />
              ))}
            </g>
            <g transform="rotate(20 85 40)">
              <circle cx="86" cy="40" r="30" fill="#ffaf22" />
              <ellipse cx="86" cy="36" rx="28" ry="25" stroke="none" fill="#ffe456" />
              <path d="M72 37q4-8 9 0m11 0q4-8 9 0" strokeWidth="3.5" fill="none" />
              <path d="M75 46H97Q86 67 75 46Z" fill="#f16b62" strokeWidth="3.5" />
            </g>
            <path d="M20 33l-7-6m20-3-4-10m15 7 2-7" fill="none" />
          </g>
        )}
      </g>
    </svg>
  )
}
declare global {
  interface Window {
    qrcode: (
      version: number,
      level: string,
    ) => {
      addData: (v: string) => void
      make: () => void
      getModuleCount: () => number
      isDark: (x: number, y: number) => boolean
    }
  }
}
export function QR({ link }: { link: string }) {
  const qr = useMemo(() => {
    const code = window.qrcode(0, 'M')
    code.addData(link)
    code.make()
    const n = code.getModuleCount()
    let path = ''
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) if (code.isDark(i, j)) path += 'M' + j + ' ' + i + 'h1v1h-1z'
    return { path, size: n + 8 }
  }, [link])
  return (
    <svg
      className="qr"
      role="img"
      aria-label="Scan to join"
      shapeRendering="crispEdges"
      viewBox={'-4 -4 ' + qr.size + ' ' + qr.size}
    >
      <path d={qr.path} />
    </svg>
  )
}
