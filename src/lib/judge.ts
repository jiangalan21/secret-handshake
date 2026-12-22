import { LEVELS } from '../data/handshake'
import type { LevelId, Move, Question } from '../types'

export const MAX_WORDS = 3
export const MAX_CHARS = 28

export function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[-_/]/g, ' ')
    .replace(/[^a-z0-9+ ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(a|an|the|my|your) /, '')
}

const singular = (s: string) => (s.length > 3 ? s.replace(/([^s])s$/, '$1') : s)

/** True when the two words are at most one edit or one swapped pair apart. */
export function nearlyEqual(a: string, b: string): boolean {
  if (a === b) return true
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const restA = a.slice(i)
  const restB = b.slice(i)
  return (
    restA.slice(1) === restB.slice(1) ||
    restA === restB.slice(1) ||
    restA.slice(1) === restB ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  )
}

export type Verdict =
  | { kind: 'scored'; level: LevelId }
  | { kind: 'empty' }
  | { kind: 'too-long' }
  | { kind: 'unknown' }

export function judge(question: Question, input: string): Verdict {
  const text = normalize(input)
  if (!text) return { kind: 'empty' }
  if (text.split(' ').length > MAX_WORDS && !isListed(question, text)) return { kind: 'too-long' }

  const key = singular(text)
  for (const { id } of LEVELS) {
    if (question.answers[id].some((a) => singular(normalize(a)) === key)) return { kind: 'scored', level: id }
  }
  // Forgive one typo, but only in words long enough that it can't change the meaning.
  if (key.length >= 6) {
    for (const { id } of LEVELS) {
      if (question.answers[id].some((a) => nearlyEqual(singular(normalize(a)), key))) return { kind: 'scored', level: id }
    }
  }
  // Read past extra words: "slow database query" still means "slow query".
  const words = key.split(' ').map(singular)
  for (const { id } of [...LEVELS].reverse()) {
    const found = question.answers[id].some((a) => normalize(a).split(' ').every((w) => words.includes(singular(w))))
    if (found) return { kind: 'scored', level: id }
  }
  return { kind: 'unknown' }
}

function isListed(question: Question, text: string) {
  return LEVELS.some(({ id }) => question.answers[id].some((a) => normalize(a) === text))
}

export const pointsFor = (level: LevelId | null) => LEVELS.find((l) => l.id === level)?.points ?? 0

export const nameFor = (level: LevelId | null) => LEVELS.find((l) => l.id === level)?.name ?? 'Left hanging'

export function bestMove(moves: Move[]): Move | undefined {
  return moves.filter((m) => m.level).sort((a, b) => pointsFor(b.level) - pointsFor(a.level))[0]
}
