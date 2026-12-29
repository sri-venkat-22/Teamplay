import type { OfficeView } from './office.ts'
import type { Icebreaker, SyncView } from './sync.ts'
export const games = {
  sync: {
    name: 'In Sync',
    pitch: 'Pick two favourites. Guess a teammate’s hidden pick and see what you have in common.',
    steps: [
      'Pick two favourites from six. One teammate will see one of your picks as a clue.',
      'You get a clue too. Guess the other pick from three options. Your partner changes each round when possible.',
      'Earn 3 points for a correct guess and 1 for each pick in common. If your partner runs out of time, guess a house pair for 3 points.',
    ],
  },
  meeting: {
    name: 'Meeting Mutants',
    pitch: 'Spot three changes in a video call before the clock runs out.',
    steps: [
      'Study the six desks for eight seconds. The people are fictional and your camera stays off.',
      'Three desk objects change. Tap those three colleagues, then lock in your picks.',
      'Each correct screen earns 2 points. Compare the original objects at the reveal.',
    ],
  },
  pitch: {
    name: 'Pitch, Please',
    pitch: 'Turn three cards into a product pitch and vote for your favourite.',
    steps: [
      'Choose one product, one audience and one promise. You can change cards until you submit.',
      'Read the anonymous pitches and vote for a favourite. Your own pitch is excluded. A house pitch fills out a small ballot.',
      'Each vote earns the author one point. The results show totals without naming voters. A partial pitch earns nothing.',
    ],
  },
  mystery: {
    name: 'After Hours',
    pitch: 'Trade clues with a teammate to solve a late-night office mystery.',
    steps: [
      'Each investigator handles a different case. Match the reference in a teammate’s request to the correct record and pass it on.',
      'Combine your own time clue with the location sent to you. Exactly one person matches both records.',
      'Earn 2 points for passing the right record and 3 for solving your case. The archive supplies any missing or incorrect lead.',
    ],
  },
  lunch: {
    name: 'Lunch Rush',
    pitch: 'Read the lunch queues and switch stalls before they fill up.',
    steps: [
      'Pick a stall in secret. Dumplings pay 5 points, pizza pays 3 and toast always pays 1.',
      'Check the first headcount, then stay or switch. If the final line exceeds capacity, everyone there scores zero.',
      'A priority pass guarantees your points, even in a crowd. You still count in the line. Use one of two passes when you lock your final pick.',
    ],
  },
  poll: {
    name: 'The 51% Club',
    pitch: 'Vote on office dilemmas and predict how your teammates voted.',
    steps: [
      'Vote for one of two options. Your vote stays private.',
      'Guess the percentage of voters at your table who picked option A, including yourself.',
      'Start with 100 points and lose one for each percentage point off. A guess of 65% earns 95 if the answer is 60%. You need a vote and a prediction to score.',
    ],
  },
  emoji: {
    name: 'Emoji Dispatch',
    pitch: 'Send a mission in three emojis and decode a missing clue.',
    steps: [
      'Choose three emojis to describe your secret mission to the next person at your table.',
      'One emoji goes missing. Decode the two symbols from another player by picking one of four missions.',
      'Earn 3 points for guessing right and 2 if your message is solved. If someone misses the send timer, the game supplies a clue but the sender earns nothing.',
    ],
  },
} as const
export type GameId = keyof typeof games
export const modes = {
  quick: { name: 'Quick game', limit: 10, rounds: 8 },
  cup: { name: 'Office knockout', limit: 100, rounds: 4 },
  practice: { name: 'Practice', limit: 5, rounds: 3 },
}
export type Mode = keyof typeof modes
export type Phase = 'lobby' | 'first' | 'second' | 'result' | 'break' | 'done'
export const avatars = Array.from({ length: 12 }, (_, i) => 'Portrait ' + (i + 1))
export const stalls = [
  { name: 'Dumplings', points: 5 },
  { name: 'Pizza', points: 3 },
  { name: 'Toast', points: 1 },
]
export function seats(n: number) {
  return [Math.ceil(n / 5), Math.max(1, Math.floor(n / 2)), Infinity]
}
export const symbols = [
  ['🎂', 'Cake'],
  ['☔', 'Umbrella'],
  ['🏃', 'Run'],
  ['☕', 'Coffee'],
  ['🖨️', 'Printer'],
  ['🐈', 'Cat'],
  ['🔑', 'Key'],
  ['🚲', 'Bicycle'],
  ['💻', 'Laptop'],
  ['🔥', 'Fire'],
  ['🌱', 'Plant'],
  ['🚕', 'Taxi'],
  ['🥪', 'Sandwich'],
  ['🧊', 'Ice'],
  ['🔍', 'Search'],
  ['📦', 'Parcel'],
  ['🎈', 'Balloon'],
  ['💤', 'Sleep'],
  ['🤖', 'Robot'],
  ['🎤', 'Microphone'],
] as const

export type Profile = { name: string; avatar: number }
export type Ticket = { code: string; token: string }
export type Entry =
  | { action: 'create'; game: GameId; mode: Mode; profile: Profile | null }
  | { action: 'join'; code: string; profile: Profile }
  | ({ action: 'resume' } & Ticket)
export type Choice = number | number[]
export type Move =
  | { action: 'choose'; value: Choice; pass?: boolean; lock?: boolean }
  | { action: 'start' | 'reset' | 'leave' | 'next' }
  | { action: 'remove'; name: string }
export type Command = Move & { turn: number }
export type Row = Profile & {
  score: number
  online: boolean
  active: boolean
  bot: boolean
  rank: number
  table: number
  gain: number
}
export type Match = { players: string[]; winner: string; score: number; drawn: boolean }
export type RoundView = {
  sync?: SyncView
  office?: OfficeView
  lines?: number[]
  orders?: { name: string; choice: number | null; pass: boolean; gain: number }[]
  poll?: string[]
  percent?: number | null
  votes?: number
  mission?: string
  recipient?: string
  sender?: string
  clue?: number[]
  options?: string[]
  answer?: number
  delivered?: boolean
}
export type State = {
  code: string
  game: GameId
  mode: Mode
  phase: Phase
  stage: number
  round: number
  until: number
  now: number
  turn: number
  host: boolean
  hostName?: string
  standings: Row[]
  tables: number
  history: Match[][]
  invite: string
  me?: Row & {
    icebreaker?: Icebreaker
    first: Choice | null
    choice: Choice | null
    passes: number
    pass: boolean
    locked: boolean
  }
  play: RoundView
}
export type Packet =
  { state: State; ticket?: Ticket } | { error: string; fatal?: boolean } | { left: true }
