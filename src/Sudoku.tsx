import { useEffect, useState, type KeyboardEvent } from 'react'
import { Eraser, Lightbulb, Pencil, Plus, Undo2 } from 'lucide-react'
import { Dialog } from './Dialog'
import { stored, store } from './Library'
import { puzzle, levels, related, type Level, type Puzzle } from './localRules'
import type { LocalResult } from './catalog'

const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const solved = (p: Puzzle) => p.values.every((v, i) => v === p.solution[i])
function resume() {
  const previous = stored<Puzzle | null>('sudoku', null)
  if (
    previous &&
    [previous.values, previous.notes, previous.givens, previous.solution].every(
      (a) => Array.isArray(a) && a.length === 81,
    ) &&
    !solved(previous)
  )
    return previous
  return puzzle('Easy')
}

export function Sudoku({ onFinish }: { onFinish: (result: LocalResult) => void }) {
  const [game, setGame] = useState(resume)
  const [past, setPast] = useState<Puzzle[]>([])
  const [selected, select] = useState(() => {
    const empty = game.values.indexOf(0)
    return empty >= 0 ? empty : game.values.findIndex((v, i) => v !== game.solution[i])
  })
  const [notes, setNotes] = useState(false)
  const [chooseLevel, setChooseLevel] = useState(false)
  const { values, givens, solution, level, hints } = game
  const complete = solved(game)
  const points = Math.max(0, { Easy: 60, Medium: 90, Hard: 120 }[level] - hints * 5)
  const filled = values.filter(Boolean).length
  const conflict = (i: number) =>
    !!values[i] && values.some((n, j) => i !== j && n === values[i] && related(i, j))
  const errors = values.some((_, i) => conflict(i))

  useEffect(() => store('sudoku', complete ? null : game), [game, complete])

  function start(next: Level) {
    const fresh = puzzle(next)
    setGame(fresh)
    select(fresh.values.indexOf(0))
    setPast([])
    setNotes(false)
    setChooseLevel(false)
  }
  function input(n: number, hint = false) {
    if (givens[selected] || complete) return
    const next = { ...game, values: [...values], notes: [...game.notes] }
    if (hint) {
      if (values[selected] === solution[selected]) return
      next.hints++
      n = solution[selected]
    }
    if (notes && !hint && n) {
      if (values[selected]) return
      next.notes[selected] ^= 1 << n
    } else {
      if (n === values[selected] && !game.notes[selected]) return
      next.values[selected] = n
      next.notes[selected] = 0
      if (n)
        next.notes.forEach((mask, i) => {
          if (related(selected, i)) next.notes[i] = mask & ~(1 << n)
        })
    }
    setPast((prev) => [...prev.slice(-99), game])
    setGame(next)
    if (solved(next))
      onFinish({ game: 'sudoku', mode: 'solo', scores: [Math.max(0, points - (hint ? 5 : 0))] })
  }
  function undo() {
    const previous = past.at(-1)
    if (!previous) return
    setGame({ ...previous, hints })
    setPast(past.slice(0, -1))
  }
  function keydown(event: KeyboardEvent<HTMLDivElement>) {
    if (complete || event.metaKey || event.ctrlKey || event.altKey) return
    const { key } = event
    const delta: Record<string, number> = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }
    if (/^[0-9]$/.test(key)) input(+key)
    else if (key === 'Backspace' || key === 'Delete') input(0)
    else if (Object.hasOwn(delta, key)) {
      const index = Math.max(0, Math.min(80, selected + delta[key]))
      select(index)
      event.currentTarget.querySelectorAll('button')[index].focus()
    } else return
    event.preventDefault()
  }
  const fixed = !!givens[selected]
  return (
    <>
      <div className="puzzle-top">
        <span>
          {level} · {filled}/81 filled
        </span>
        <button className="link" onClick={() => setChooseLevel(true)}>
          <Plus size={16} />
          New puzzle
        </button>
      </div>
      <div className="sudoku-board" role="group" aria-label="Sudoku board" onKeyDown={keydown}>
        {values.map((v, i) => (
          <button
            key={i}
            tabIndex={i === selected ? 0 : -1}
            aria-label={
              'Row ' +
              (Math.floor(i / 9) + 1) +
              ', column ' +
              ((i % 9) + 1) +
              ', ' +
              (v || 'empty') +
              (givens[i] ? ', given' : '') +
              (conflict(i) ? ', duplicate' : '')
            }
            className={[
              givens[i] ? 'given' : '',
              related(i, selected) ? 'peer' : '',
              v && v === values[selected] ? 'same' : '',
              conflict(i) ? 'invalid' : '',
            ].join(' ')}
            onClick={() => select(i)}
            onFocus={() => select(i)}
            aria-pressed={i === selected}
          >
            {v ||
              (game.notes[i] ? (
                <span className="pencil">
                  {digits.map((n) => (
                    <span key={n}>{game.notes[i] & (1 << n) ? n : ''}</span>
                  ))}
                </span>
              ) : null)}
          </button>
        ))}
      </div>
      {complete ? (
        <div className="local-finish" role="status">
          <h2>Puzzle solved! +{points} pts</h2>
          <button className="button primary" onClick={() => start(level)}>
            Play again
          </button>
        </div>
      ) : (
        <>
          <div className="digits-pad">
            {digits.map((n) => (
              <button key={n} disabled={fixed || (notes && !!values[selected])} onClick={() => input(n)}>
                {n}
              </button>
            ))}
          </div>
          <div className="puzzle-actions">
            <button disabled={!past.length} onClick={undo}>
              <Undo2 />
              Undo
            </button>
            <button
              disabled={fixed || !(values[selected] || game.notes[selected])}
              onClick={() => input(0)}
            >
              <Eraser />
              Erase
            </button>
            <button aria-pressed={notes} onClick={() => setNotes(!notes)}>
              <Pencil />
              Notes
            </button>
            <button
              disabled={fixed || values[selected] === solution[selected]}
              title="Fill the selected square for 5 points"
              onClick={() => input(0, true)}
            >
              <Lightbulb />
              Hint
            </button>
          </div>
          <small role="status">
            {errors
              ? 'Check the duplicate numbers in red.'
              : fixed
                ? 'This number is fixed. Pick another cell.'
                : notes
                  ? 'Notes on. Select an empty cell to mark possibilities.'
                  : 'Fill every row, column and box with 1–9.'}{' '}
            · {points} pts
          </small>
        </>
      )}
      {chooseLevel && (
        <Dialog title="New puzzle" close={() => setChooseLevel(false)}>
          <p>Choose a difficulty. Starting a new puzzle replaces this grid.</p>
          {levels.map((l) => (
            <button key={l} className="choice" onClick={() => start(l)}>
              {l}
            </button>
          ))}
        </Dialog>
      )}
    </>
  )
}
