import { isLocal, type LibraryId } from './catalog'
import { LocalCover } from './LocalCover'
import { useMemo } from 'react'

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
export function Cover({ game }: { game: LibraryId }) {
  return (
    <span className={'cover ' + game} aria-hidden="true">
      {isLocal(game) && <LocalCover id={game} />}
    </span>
  )
}
export function Food({ kind }: { kind: 'lunch' | 'pizza' | 'toast' }) {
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
