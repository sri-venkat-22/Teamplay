import { DeskObject } from './DeskObject'
import { Check, MicOff, X } from 'lucide-react'
import { people, props, type Scene } from '../shared/office'

const portraits = [
  ['#e69b6d', '#362644', '#ee7553', '#f7d5a5'],
  ['#9d583e', '#19243c', '#2b7067', '#b4e2dc'],
  ['#f3b990', '#555574', '#54539c', '#d6cff7'],
  ['#ebac76', '#202444', '#bf4e45', '#f3cfcb'],
  ['#975534', '#301f38', '#924777', '#f8d697'],
  ['#cc7845', '#19283d', '#1b567e', '#b4daf6'],
]
export function Meeting({
  screens,
  changes,
  marks,
  select,
  disabled,
}: {
  screens: Scene[]
  changes?: number[]
  marks: number[]
  select: (picks: number[]) => void
  disabled: boolean
}) {
  return (
    <div className="conference">
      {screens.map(({ person, prop }, i) => {
        const [skin, hair, shirt, bg] = portraits[person]
        const picked = marks.includes(i)
        const hit = changes?.includes(i)
        const name = people[person]
        return (
          <button
            key={i}
            aria-label={name + ' with ' + props[prop]}
            className={'screen ' + (hit ? 'hit' : changes && picked ? 'miss' : '')}
            aria-pressed={picked}
            disabled={disabled || (!picked && marks.length === 3)}
            onClick={() => select(picked ? marks.filter((j) => j !== i) : [...marks, i])}
          >
            <svg viewBox="0 0 162 98" aria-hidden="true">
              <rect width="162" height="98" fill={bg} />
              <path d="M0 20L55 0H87L0 52Z" fill="white" opacity=".22" />
              <path d="M104 5h52v59h-52z" fill="#fff" opacity=".3" />
              <path d="M101 66h56" stroke={shirt} opacity=".6" strokeWidth="4" />
              {person === 0 && <path fill={hair} d="M27 84Q10 40 27 18Q39 0 62 10Q84 16 86 55L96 86Z" />}
              {person === 4 && (
                <g fill={hair}>
                  <circle cx="48" cy="14" r="14" />
                  <circle cx="51" cy="34" r="27" />
                </g>
              )}
              <path d="M5 98Q8 69 43 66H62Q95 71 99 98Z" fill={shirt} />
              <path d="M42 52v16q9 18 20 0V52" fill={skin} />
              <ellipse cx="52" cy="40" rx="22" ry="25" fill={skin} />
              <path d="M46 59q10 8 16 0v6q-8 6-16-6Z" fill="#8e3b36" opacity=".33" />
              <ellipse cx="31" cy="43" rx="4" ry="6" fill={skin} />
              <ellipse cx="73" cy="43" rx="4" ry="6" fill={skin} />
              {person === 1 || person === 5 ? (
                <g fill={hair}>
                  <path d="M29 41Q18 13 44 10T75 40L65 26Q44 31 36 26Z" />
                  {[33, 42, 51, 59, 68].map((x, j) => (
                    <circle key={x} cx={x} cy={j % 4 === 0 ? 21 : 15} r={person === 1 ? 10 : 8} />
                  ))}
                  {person === 1 && <path d="M32 45q6 11 20 7q15 5 20-7q-2 22-20 22T32 45Z" />}
                </g>
              ) : (
                <path
                  d={
                    person === 3
                      ? 'M28 42Q12 20 36 15Q54 10 77 4Q83 25 70 28Q41 36 32 30Z'
                      : 'M27 40Q17 8 47 7Q79 5 76 42Q64 40 58 21Q47 36 27 40Z'
                  }
                  fill={hair}
                />
              )}
              <g fill="#1b203d">
                <ellipse cx="43" cy="42" rx="1.9" ry="2.8" />
                <ellipse cx="62" cy="42" rx="1.9" ry="2.8" />
              </g>
              <path d="M46 53q6 8 13 0Z" fill="white" />
              {(person === 1 || person === 2 || person === 4) && (
                <g fill="none" stroke="#172437" strokeWidth="2.2">
                  <circle cx="42" cy="42" r="8" />
                  <circle cx="63" cy="42" r="8" />
                  <path d="M50 41h5" />
                </g>
              )}
              {person === 3 && (
                <g stroke={hair} strokeWidth="5" fill="none">
                  <path d="M25 50V34C24 1 77 2 78 34V50" />
                  <path strokeWidth="10" d="M25 37v14m53-14v14" />
                </g>
              )}
              <path d="M0 89h162v9H0z" fill="#192343" opacity=".2" />
            </svg>
            <DeskObject id={prop} />
            <span className="participant">
              <MicOff size={11} />
              {name}
            </span>
            {(picked || hit) && (
              <span className="marked">{changes && !hit ? <X size={15} /> : <Check size={15} />}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
