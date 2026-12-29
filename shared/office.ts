export const officeIds = ['meeting', 'pitch', 'mystery'] as const
export type OfficeId = (typeof officeIds)[number]
export function isOffice(game: string): game is OfficeId {
  return officeIds.some((id) => id === game)
}
export const people = ['Anya', 'Omar', 'Jules', 'Kai', 'Bea', 'Dev']
export const props = [
  'a cool sunflower',
  'a coffee mug',
  'a formal cactus',
  'a light bulb',
  'a goldfish',
  'a paper plane',
  'a dapper duck',
  'a birthday cake',
  'a DJ cat',
  'a trophy',
  'a disco ball',
  'a rocket',
]
export type Scene = { person: number; prop: number }
export type Ballot = { text: string; votes?: number }
export type Evidence = { reference: string; detail: string }
export type RecordCard = { name: string; shift: string; zone: string }

export type OfficeView =
  | { kind: 'meeting'; screens: Scene[]; changes?: number[]; original?: Scene[] }
  | { kind: 'pitch'; hand: string[][]; ballot?: Ballot[]; ownVotes?: number; house?: boolean }
  | {
      kind: 'mystery'
      title: string
      story: string
      recipient: string
      request: string
      records: Evidence[]
      sender?: string
      incoming?: Evidence
      recovered?: boolean
      personal?: string
      suspects?: RecordCard[]
      answer?: number
      correctRecord?: number
    }
export function compose(hand: string[][], selections: number[]) {
  const [item, audience, promise] = hand.map((deck, i) => deck[selections[i]])
  return item + ' for ' + audience + ' that ' + promise + '.'
}
