export const ROLES = ['Software', 'Data', 'Design', 'Product'] as const
export const PLACES = ['San Francisco', 'Los Angeles', 'San Diego', 'Denver', 'New York', 'Remote'] as const

export type RoleFamily = (typeof ROLES)[number] | 'Other'

export type Place = (typeof PLACES)[number]

export interface Job {
  title: string
  family: RoleFamily
  place: Place
  /** Dollars per hour. */
  pay: number
  skills: string[]
  sponsors: boolean
  dates: string
  /** Whether the company sends a Secret Handshake after an application. */
  handshake?: boolean
}

export interface Thread {
  id: string
  sender: string
  title: string
  company: string
  industry: string
  color: string
  date: string
  unread: boolean
  body: string
  /** Stand-in for the AI's short summary of the message. */
  summary: string
  job: Job
}

export interface Preferences {
  roles: RoleFamily[]
  places: Place[]
  minPay: number
  needsSponsorship: boolean
}

export type MatchLabel = 'strong' | 'maybe' | 'unlikely'

export interface Match {
  label: MatchLabel
  /** Full explanation, shown when the message is open. */
  reason: string
  /** Shorter version for the message list. */
  short: string
}

export type LevelId = 'wave' | 'bump' | 'grip' | 'dap' | 'secret'

export interface Question {
  prompt: string
  answers: Record<LevelId, string[]>
}

export interface Move {
  answer: string
  /** null when time ran out. */
  level: LevelId | null
}
