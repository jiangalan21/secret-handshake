import { questions } from './data/handshake'
import { defaultPreferences, threads } from './data/threads'
import { receiveAnswer, rescore, type AnswerRequest } from './server'
import type { MatchLabel, Move, Preferences } from './types'

/**
 * One application moves through these phases in order. A student can skip the
 * Secret Handshake and return to it, but once it starts there is no way back,
 * which is what makes it a single attempt.
 */
export type Phase =
  | 'none'
  | 'applying'
  | 'applied'
  | 'invited'
  | 'skipped'
  | 'playing'
  | 'connected'
  | 'seen'
  | 'replied'

export interface Application {
  phase: Phase
  moves: Move[]
  /** Seconds per question. */
  seconds: number
  /** When the current question runs out. Stored so a reload cannot buy time. */
  deadline: number | null
}

export interface State {
  prefs: Preferences
  corrections: Record<string, MatchLabel>
  read: string[]
  archived: string[]
  applications: Record<string, Application>
}

export const NORMAL_SECONDS = 25
export const EXTRA_SECONDS = 50

export const freshApplication: Application = { phase: 'none', moves: [], seconds: NORMAL_SECONDS, deadline: null }

export const initialState: State = {
  prefs: defaultPreferences,
  corrections: {},
  read: threads.filter((t) => !t.unread).map((t) => t.id),
  archived: [],
  applications: {},
}

export type Action =
  | { type: 'set-prefs'; prefs: Preferences }
  | { type: 'correct'; id: string; label: MatchLabel }
  | { type: 'open'; id: string }
  | { type: 'toggle-archive'; id: string }
  | { type: 'apply'; id: string }
  | { type: 'advance'; id: string; from: Phase }
  | { type: 'skip'; id: string }
  | { type: 'unskip'; id: string }
  | { type: 'start'; id: string; seconds: number; now: number }
  | { type: 'answer'; id: string; request: AnswerRequest; now: number }
  | { type: 'next-question'; id: string; now: number }
  | { type: 'finish'; id: string }
  | { type: 'reset' }

const NEXT: Partial<Record<Phase, Phase>> = {
  applying: 'applied',
  applied: 'invited',
  connected: 'seen',
  seen: 'replied',
}

export const applicationFor = (state: State, id: string) => state.applications[id] ?? freshApplication

export function reducer(state: State, action: Action): State {
  if (action.type === 'reset') return initialState
  if (action.type === 'set-prefs') return { ...state, prefs: action.prefs }

  const app = applicationFor(state, action.id)
  const update = (change: Partial<Application>): State => ({
    ...state,
    applications: { ...state.applications, [action.id]: { ...app, ...change } },
  })

  switch (action.type) {
    case 'correct':
      return { ...state, corrections: { ...state.corrections, [action.id]: action.label } }
    case 'open':
      return state.read.includes(action.id) ? state : { ...state, read: [...state.read, action.id] }
    case 'toggle-archive':
      return {
        ...state,
        archived: state.archived.includes(action.id)
          ? state.archived.filter((id) => id !== action.id)
          : [...state.archived, action.id],
      }
    case 'apply':
      return app.phase === 'none' ? update({ phase: 'applying' }) : state
    case 'advance': {
      const next = NEXT[app.phase]
      return next && app.phase === action.from ? update({ phase: next }) : state
    }
    case 'skip':
      return app.phase === 'invited' ? update({ phase: 'skipped' }) : state
    case 'unskip':
      return app.phase === 'skipped' ? update({ phase: 'invited' }) : state
    case 'start':
      return app.phase === 'invited'
        ? update({ phase: 'playing', seconds: action.seconds, deadline: action.now + action.seconds * 1000 })
        : state
    case 'answer': {
      const response = receiveAnswer(app, action.request, action.now)
      return response.kind === 'accepted' ? update({ moves: [...app.moves, response.move], deadline: null }) : state
    }
    case 'next-question':
      return app.phase === 'playing' && app.deadline === null && app.moves.length < questions.length
        ? update({ deadline: action.now + app.seconds * 1000 })
        : state
    case 'finish':
      return app.phase === 'playing' && app.moves.length === questions.length ? update({ phase: 'connected' }) : state
  }
}

const KEY = 'secret-handshake-v1'

export function load(): State {
  try {
    const saved = localStorage.getItem(KEY)
    if (!saved) return initialState
    const state = { ...initialState, ...(JSON.parse(saved) as Partial<State>) }
    const applications = Object.fromEntries(
      Object.entries(state.applications).map(([id, app]) => [id, { ...app, moves: rescore(app.moves) }]),
    )
    return { ...state, applications }
  } catch {
    return initialState
  }
}

export function save(state: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Private windows can refuse storage. The prototype still works for this visit.
  }
}
