import { threads } from './data/threads'
import { rescore } from './server'
import { EXTRA_SECONDS, initialState, NORMAL_SECONDS, PHASES, type Application, type State } from './state'
import { PLACES, ROLES, type MatchLabel, type Move } from './types'

/**
 * Saved progress can be edited by the user or by a script, so it is treated
 * like any other untrusted input: only known values are copied out of it, and
 * anything else falls back to the starting state.
 */

const KEY = 'secret-handshake-v1'
const LABELS: MatchLabel[] = ['strong', 'maybe', 'unlikely']

type Loose = Record<string, unknown>

const asObject = (value: unknown): Loose =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Loose) : {}

const only = <T>(allowed: readonly T[], value: unknown): T[] =>
  Array.isArray(value) ? allowed.filter((item) => value.includes(item)) : []

function cleanApplication(value: unknown, now: number): Application | undefined {
  const raw = asObject(value)
  const phase = PHASES.find((p) => p === raw.phase)
  if (!phase) return undefined

  const answers = Array.isArray(raw.moves) ? raw.moves.map((m) => asObject(m).answer) : []
  const moves = rescore(answers.map((answer): Move => ({ answer: typeof answer === 'string' ? answer : '', level: null })))
  const seconds = raw.seconds === EXTRA_SECONDS ? EXTRA_SECONDS : NORMAL_SECONDS
  // A deadline further away than a full turn would mean someone gave themselves extra time.
  const deadline =
    typeof raw.deadline === 'number' && Number.isFinite(raw.deadline) ? Math.min(raw.deadline, now + seconds * 1000) : null

  if (phase === 'playing' && deadline === null && moves.length === 0) return undefined
  return { phase, moves, seconds, deadline }
}

export function parse(saved: string | null, now: number): State {
  if (!saved) return initialState
  let raw: Loose
  try {
    raw = asObject(JSON.parse(saved))
  } catch {
    return initialState
  }

  const ids = threads.map((t) => t.id)
  const applications: State['applications'] = {}
  const corrections: State['corrections'] = {}
  for (const id of ids) {
    const app = cleanApplication(asObject(raw.applications)[id], now)
    if (app) applications[id] = app
    const label = LABELS.find((l) => l === asObject(raw.corrections)[id])
    if (label) corrections[id] = label
  }

  const prefs = asObject(raw.prefs)
  const hasPrefs = Array.isArray(prefs.roles) && Array.isArray(prefs.places)
  return {
    prefs: hasPrefs
      ? {
          roles: only(ROLES, prefs.roles),
          places: only(PLACES, prefs.places),
          minPay: typeof prefs.minPay === 'number' && prefs.minPay >= 15 && prefs.minPay <= 60 ? prefs.minPay : initialState.prefs.minPay,
          needsSponsorship: prefs.needsSponsorship === true,
        }
      : initialState.prefs,
    corrections,
    read: Array.isArray(raw.read) ? only(ids, raw.read) : initialState.read,
    archived: only(ids, raw.archived),
    applications,
  }
}

export function load(): State {
  try {
    return parse(localStorage.getItem(KEY), Date.now())
  } catch {
    // Private windows and locked-down frames can refuse storage.
    return initialState
  }
}

export function save(state: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // The prototype still works for this visit.
  }
}
