import { useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, Dices } from 'lucide-react'
import { catalog, gameIds, type LibraryId } from './catalog'

const route =
  'M430 538Q511 449 623 458C755 467 782 371 725 347S658 428 789 415L1310 300Q1388 281 1432 213C1509 93 1289 85 1361 158Q1404 202 1543 32'
function Trail() {
  return (
    <svg className="play-trail" viewBox="0 0 1500 500" preserveAspectRatio="none" aria-hidden="true">
      <g className="trail-edge">
        <path
          className="trail-route"
          d="M-35 62Q72 45 67 137C63 225 -41 170 23 132Q69 104 108 80Q152 53 152 0"
        />
        <circle className="trail-stop" cx="67" cy="137" r="7" />
      </g>
      <path className="trail-route" d={route} />
      <g className="trail-stop">
        <circle cx="623" cy="458" r="7" />
        <circle cx="1432" cy="213" r="7" />
      </g>
      <g className="trail-token" style={{ offsetPath: 'path("' + route + '")' }}>
        <circle r="6" />
        <circle r="3" fill="white" />
      </g>
    </svg>
  )
}

function Dice() {
  return (
    <svg viewBox="0 0 100 100" className="play-die" aria-hidden="true">
      <g stroke="#27212c" strokeWidth="3.5" strokeLinejoin="round">
        <path
          d="M10 29Q9 22 15 19L44 6Q50 3 56 6L85 19Q91 22 90 29V67Q90 72 84 75L55 93Q50 96 45 93L16 75Q10 72 10 67Z"
          fill="#ff854a"
        />
        <path d="M50 43V94L85 75Q90 72 90 67V26Z" fill="#ec5527" />
        <path d="M10 25Q11 21 15 19L44 6Q50 3 56 6L85 19Q89 21 90 25L50 43Z" fill="#ffc178" />
      </g>
      <g fill="#292333">
        <ellipse cx="50" cy="23" rx="7" ry="4" />
        <g transform="translate(30 59) skewY(29)">
          <ellipse cx="-8" cy="-11" rx="4.7" ry="5.2" />
          <ellipse cx="8" cy="11" rx="4.7" ry="5.2" />
        </g>
        <g transform="translate(70 59) skewY(-29)">
          {[-1, 1].map((i) => (
            <g key={i}>
              <ellipse cx="8" cy={i * 11} rx="4.5" ry="5.1" />
              <ellipse cx="-8" cy={i * 11} rx="4.5" ry="5.1" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}

const deck: LibraryId[] = ['sync', ...gameIds.filter((id) => id !== 'sync')]

export function Spotlight({ card, offline }: { card: (id: LibraryId) => ReactNode; offline: boolean }) {
  const [index, setIndex] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  function step(delta: number) {
    setIndex((i) => (i + delta + deck.length) % deck.length)
  }
  function browse() {
    const heading = document.getElementById('game-library')
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return (
    <section
      className="featured"
      aria-label="Featured game"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const bounds = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--mx', String((e.clientX - bounds.left) / bounds.width - 0.5))
        e.currentTarget.style.setProperty('--my', String((e.clientY - bounds.top) / bounds.height - 0.5))
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty('--mx')
        e.currentTarget.style.removeProperty('--my')
      }}
    >
      <Trail />
      <div className="feature-inner">
        <div className="feature-copy">
          <h1>
            Take a break.
            <br />
            Play together.
            <svg aria-hidden="true" viewBox="0 0 300 18" preserveAspectRatio="none">
              <path
                d="M3 15Q138 -6 296 10Q225 5 149 11"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          </h1>
          <p>
            {offline
              ? 'Try a team game with bots or play a solo puzzle. This demo works offline.'
              : 'Play a quick game with your team or unwind with a solo puzzle. No sign-up needed.'}
          </p>
          <div className="feature-actions">
            <button className="button browse-games" onClick={browse}>
              Browse games <ArrowDown size={18} />
            </button>
            <button
              className="button shuffle-games"
              onClick={() => step(1 + Math.floor(Math.random() * (deck.length - 1)))}
            >
              <Dices size={20} /> Surprise me
            </button>
          </div>
        </div>
        <div
          className="game-deck"
          aria-label="Game picker"
          role="group"
          onTouchStart={(e) => {
            const touch = e.touches[0]
            start.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
          }}
          onTouchEnd={(e) => {
            if (!start.current) return
            const touch = e.changedTouches[0]
            const dx = touch.clientX - start.current.x
            const dy = touch.clientY - start.current.y
            if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) step(dx < 0 ? 1 : -1)
            start.current = null
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              e.currentTarget
                .querySelector<HTMLButtonElement>(e.key === 'ArrowLeft' ? '.deck-prev' : '.deck-next')
                ?.focus()
              step(e.key === 'ArrowLeft' ? -1 : 1)
            }
          }}
        >
          <Dice />
          <svg className="play-spark" viewBox="0 0 100 100" aria-hidden="true">
            <path
              d="M49 3Q54 43 96 48Q56 56 51 97Q43 55 4 51Q46 44 49 3Z"
              fill="#a690ff"
              stroke="#292333"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </svg>
          <button className="deck-prev" aria-label="Previous game" onClick={() => step(-1)}>
            <ArrowLeft />
          </button>
          <div className="game-stack">
            <div key={index} className="top-card">
              {card(deck[index])}
            </div>
          </div>
          <button className="deck-next" aria-label="Next game" onClick={() => step(1)}>
            <ArrowRight />
          </button>
          <span className="spoken" role="status">
            {catalog[deck[index]].name}, game {index + 1} of {deck.length}
          </span>
        </div>
      </div>
    </section>
  )
}
