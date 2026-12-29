import { randomInt } from 'node:crypto'
import { check, shuffle, type Player } from './games.ts'
import { benefits, cases, customers, locations, products, staff } from './office-content.ts'
import { compose, people, props, type OfficeId, type OfficeView } from '../shared/office.ts'
import type { Choice, Phase } from '../shared/model.ts'

const indices = (size: number) => Array.from({ length: size }, (_, i) => i)
const draw = (size: number) => shuffle(indices(size))
const numberIn = (n: unknown, max: number): n is number =>
  Number.isInteger(n) && Number(n) >= 0 && Number(n) < max

function meeting() {
  const objects = draw(props.length)
  const original = draw(people.length).map((person, i) => ({ person, prop: objects[i] }))
  const changes = draw(people.length).slice(0, 3)
  const altered = original.map((screen, i) =>
    changes.includes(i) ? { ...screen, prop: objects.pop()! } : screen,
  )
  return { original, altered, changes }
}

function adjust(shift: string, delta: number) {
  const [h, m] = shift.split(':').map(Number)
  const minutes = h * 60 + m + delta
  return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0')
}

// A later shift is never ambiguous. Each hour occurs once per zone, and each
// zone contains two hours. One clue narrows the field to two people.
function caseFile(index: number, round: number) {
  const [title, story, source, event] = cases[index]
  const hours = shuffle(['18:20', '18:45', '19:10', '19:35', '20:15', '20:30', '21:45', '22:10'])
    .slice(0, 2)
    .sort()
  const zones = locations[randomInt(locations.length)]
  const names = shuffle([...staff])
  const suspects = shuffle(
    indices(4).map((i) => ({ name: names[i], shift: hours[i % 2], zone: zones[Math.floor(i / 2)] })),
  )
  const answer = randomInt(4)
  const target = suspects[answer]
  const prefix = String.fromCharCode(65 + randomInt(26)) + '-'
  const nums = draw(80)
    .slice(0, 3)
    .map((n) => n + 15)
    .sort((a, b) => a - b)
  const style = round === 0 ? 0 : 1 + ((round - 1) % 4)
  const position = style === 1 ? 1 : randomInt(3)
  const id = nums[position]
  const rules = [
    'Send record ' + prefix + id + '.',
    'Send the middle number, ignoring display order.',
    'Send the reference five higher than ' + prefix + (id - 5) + '.',
    'Send the reference three lower than ' + prefix + (id + 3) + '.',
    'The two digits of the reference add up to ' + (Math.floor(id / 10) + (id % 10)) + '.',
  ]
  const sameSum = (n: number) => Math.floor(n / 10) + (n % 10) === Math.floor(id / 10) + (id % 10)
  const ambiguous = style === 4 && nums.filter(sameSum).length !== 1
  const request = ambiguous
    ? 'Send the reference two higher than ' + prefix + (id - 2) + '.'
    : rules[style]
  const zoneMate = suspects.find((s) => s !== target && s.zone === target.zone)!
  const otherZone = zones.find((z) => z !== target.zone)!
  const otherPerson = suspects.find((s) => s.zone !== target.zone)!
  const locationHint = [
    target.zone,
    target.zone,
    'Same location as ' + zoneMate.name,
    'Anywhere except ' + otherZone,
    'Different location from ' + otherPerson.name,
  ][style]
  const records = shuffle(
    nums.map((n, j) => ({
      reference: prefix + n,
      detail: n === id ? locationHint : j === (position + 1) % 3 ? otherZone : 'Unverified',
    })),
  )
  const correctRecord = records.findIndex((r) => r.reference === prefix + id)
  const delta = [10, 15, 20, 25][randomInt(4)]
  const personal = [
    'The ' + event + ' took place at ' + target.shift + '.',
    'The ' + event + ' was ' + delta + ' min after ' + adjust(target.shift, -delta) + '.',
    'The ' + event + ' was ' + delta + ' min before ' + adjust(target.shift, delta) + '.',
    'The ' + event + ' was at the ' + (target.shift === hours[0] ? 'earlier' : 'later') + ' time.',
    'The ' + event + ' was ' + delta + ' min after ' + adjust(target.shift, -delta) + '.',
  ][style]
  return { title, story, source, request, records, suspects, answer, correctRecord, personal }
}

type Submission = { text: string; author: number; votes: number }
type Desk = {
  hand: string[][]
  ballot: Submission[]
  marks: number[]
  file?: ReturnType<typeof caseFile>
}

// This object lives for a single table and round. No hidden answers are sent with the initial view.
export class OfficeRound {
  scene = meeting()
  desks: Desk[]
  submissions: Submission[] = []
  constructor(
    public game: OfficeId,
    public table: Player[],
    caseDeck: number[],
    index: number,
  ) {
    // A mystery case builds a full set of clues and suspects for every player.
    // Only deal the materials used by this game.
    const items = game === 'pitch' ? shuffle([...products]) : []
    this.desks = table.map((_, i) => ({
      hand:
        game === 'pitch'
          ? [items.splice(0, 3), shuffle([...customers]).slice(0, 3), shuffle([...benefits]).slice(0, 3)]
          : [],
      ballot: [],
      marks: [],
      file: game === 'mystery' ? caseFile(caseDeck[(index + i) % caseDeck.length], index) : undefined,
    }))
  }
  private caseAt(i: number) {
    const file = this.desks[i].file
    check(file, 'Missing case file.')
    return file
  }
  private next(i: number) {
    return (i + 1) % this.table.length
  }
  private previous(i: number) {
    return (i + this.table.length - 1) % this.table.length
  }

  choose(player: Player, phase: Phase, value: Choice, lock = false) {
    const i = this.table.indexOf(player)
    check(
      i >= 0 && player.active && (phase === 'first' || phase === 'second'),
      'That window has closed.',
    )
    check(!player.locked, 'Your choice is already locked.')
    const desk = this.desks[i]
    if (phase === 'first') {
      if (this.game === 'meeting') {
        check(value === 0, 'Study the screens first.')
      } else if (this.game === 'pitch') {
        check(
          Array.isArray(value) &&
            value.length === 3 &&
            value.every((x) => numberIn(x, 3) || (x === -1 && !lock)),
          'Choose one card in each row.',
        )
      } else check(numberIn(value, 3), 'Choose a record.')
      player.first = value
    } else if (this.game === 'meeting') {
      check(
        Array.isArray(value) &&
          value.length <= 3 &&
          (!lock || value.length === 3) &&
          value.every((x) => numberIn(x, people.length)) &&
          new Set(value).size === value.length,
        'Pick three different screens.',
      )
      desk.marks = [...value]
    } else {
      const max = this.game === 'pitch' ? desk.ballot.length : 4
      check(numberIn(value, max), 'Choose an available option.')
      player.second = value
    }
    player.locked = lock === true
  }
  nextPhase() {
    this.table.forEach((p) => (p.locked = false))
    if (this.game !== 'pitch') return
    this.table.forEach((p, i) => {
      if (Array.isArray(p.first) && !p.first.includes(-1)) {
        this.submissions.push({ text: compose(this.desks[i].hand, p.first), author: i, votes: 0 })
      }
    })
    // With two people, always provide a second option to avoid a forced mutual vote.
    if (this.submissions.length < 3) {
      const unused = products.filter((item) =>
        this.submissions.every((s) => !s.text.startsWith(item + ' for ')),
      )
      this.submissions.push({
        text: compose(
          [unused, customers, benefits],
          [randomInt(unused.length), randomInt(customers.length), randomInt(benefits.length)],
        ),
        author: -1,
        votes: 0,
      })
    }
    this.desks.forEach((d, i) => (d.ballot = shuffle(this.submissions.filter((x) => x.author !== i))))
  }
  bot(p: Player, phase: Phase) {
    const i = this.table.indexOf(p)
    const first = phase === 'first'
    let value: Choice
    if (this.game === 'meeting') {
      const remembered = shuffle([...this.scene.changes]).slice(0, randomInt(1, 4))
      value = first ? 0 : [...new Set([...remembered, ...draw(people.length)])].slice(0, 3)
    } else if (this.game === 'pitch') {
      value = first ? [randomInt(3), randomInt(3), randomInt(3)] : randomInt(this.desks[i].ballot.length)
    } else {
      const file = this.caseAt(first ? this.next(i) : i)
      value = first ? file.correctRecord : randomInt(4) === 0 ? randomInt(4) : file.answer
    }
    this.choose(p, phase, value, true)
  }
  score() {
    if (this.game === 'pitch')
      this.table.forEach((p, i) => {
        if (p.second !== null) this.desks[i].ballot[p.second].votes++
      })
    this.table.forEach((p, i) => {
      const desk = this.desks[i]
      if (this.game === 'meeting')
        p.gain = desk.marks.filter((id) => this.scene.changes.includes(id)).length * 2
      if (this.game === 'pitch') p.gain = this.submissions.find((x) => x.author === i)?.votes ?? 0
      if (this.game === 'mystery') {
        const assisted = p.first === this.caseAt(this.next(i)).correctRecord
        p.gain = (assisted ? 2 : 0) + (p.second === this.caseAt(i).answer ? 3 : 0)
      }
      p.score += p.gain
      p.gains.push(p.gain)
    })
  }
  view(p: Player, phase: Phase): OfficeView {
    const i = this.table.indexOf(p)
    const first = phase === 'first',
      reveal = phase === 'result'
    const desk = this.desks[i]
    if (this.game === 'meeting') {
      const { original, altered, changes } = this.scene
      return {
        kind: 'meeting',
        screens: first ? original : altered,
        ...(reveal && { changes, original }),
      }
    }
    if (this.game === 'pitch') {
      const candidates = reveal
        ? [...this.submissions].sort((a, b) => b.votes - a.votes || a.text.localeCompare(b.text))
        : desk.ballot
      return {
        kind: 'pitch',
        hand: desk.hand,
        ...(!first && {
          ballot: candidates.map(({ text, votes }) => ({ text, ...(reveal && { votes }) })),
          house: this.submissions.some((s) => s.author === -1),
        }),
        ...(reveal && { ownVotes: p.gain }),
      }
    }
    const outgoing = this.caseAt(this.next(i))
    const previous = this.table[this.previous(i)]
    const { title, story, records, correctRecord, suspects, answer, personal } = this.caseAt(i)
    const recovered = previous.first !== correctRecord
    const request = outgoing.source + ' · ' + outgoing.request
    return {
      kind: 'mystery',
      title,
      story,
      request,
      recipient: this.table[this.next(i)].name,
      records: outgoing.records,
      ...(!first && {
        sender: previous.name,
        recovered,
        incoming: records[correctRecord],
        personal,
        suspects,
      }),
      ...(reveal && { answer, correctRecord: outgoing.correctRecord }),
    }
  }
}
