import { questions } from './data/handshake'
import { judge } from './lib/judge'
import type { Application } from './state'
import type { Move } from './types'

/**
 * Stand-in for the server. The prototype has no backend, so this runs in the
 * browser, but it keeps the line a real one would: the student's side sends
 * what they typed, and only this side decides what it is worth.
 */

/** Everything the student's side may send. There is no field for a level or score. */
export interface AnswerRequest {
  index: number
  text: string
}

export type AnswerResponse =
  | { kind: 'accepted'; move: Move }
  | { kind: 'retry'; why: 'empty' | 'too-long' | 'unknown' }
  | { kind: 'refused' }

export function receiveAnswer(app: Application, request: AnswerRequest, now: number): AnswerResponse {
  const question = questions[request.index]
  if (app.phase !== 'playing' || app.deadline === null || !question || request.index !== app.moves.length) {
    return { kind: 'refused' }
  }
  if (now >= app.deadline) return { kind: 'accepted', move: { answer: '', level: null } }

  const verdict = judge(question, request.text)
  return verdict.kind === 'scored'
    ? { kind: 'accepted', move: { answer: request.text.trim(), level: verdict.level } }
    : { kind: 'retry', why: verdict.kind }
}

/** Works levels out again from the saved answers, so an edited level is ignored. */
export function rescore(moves: Move[]): Move[] {
  return moves.slice(0, questions.length).map(({ answer }, i) => {
    const verdict = judge(questions[i]!, answer)
    return verdict.kind === 'scored' ? { answer, level: verdict.level } : { answer: '', level: null }
  })
}
