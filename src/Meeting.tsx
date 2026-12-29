import { Portrait } from './Portrait'
import { DeskObject } from './DeskObject'
import { Check, MicOff, X } from 'lucide-react'
import { people, props, type Scene } from '../shared/office'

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
            <Portrait index={person} meeting />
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
