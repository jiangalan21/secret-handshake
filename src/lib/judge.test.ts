import { describe, expect, it } from 'vitest'
import { LEVELS, questions } from '../data/handshake'
import { bestMove, judge, MAX_CHARS, MAX_WORDS, normalize } from './judge'

const [page, ship, api] = questions as [typeof questions[0], typeof questions[0], typeof questions[0]]

describe('judge', () => {
  it('scores deeper answers higher', () => {
    expect(judge(page, 'ads')).toEqual({ kind: 'scored', level: 'wave' })
    expect(judge(page, 'Images')).toEqual({ kind: 'scored', level: 'bump' })
    expect(judge(page, 'cache')).toEqual({ kind: 'scored', level: 'grip' })
    expect(judge(page, 'render-blocking')).toEqual({ kind: 'scored', level: 'dap' })
    expect(judge(page, 'N+1')).toEqual({ kind: 'scored', level: 'secret' })
  })
  it('ignores case, articles, punctuation and plurals', () => {
    expect(judge(ship, 'a Rollback!')).toEqual({ kind: 'scored', level: 'dap' })
    expect(judge(api, 'timeouts')).toEqual({ kind: 'scored', level: 'grip' })
  })
  it('forgives one typo in longer words only', () => {
    expect(judge(api, 'idempotancy')).toEqual({ kind: 'scored', level: 'secret' })
    expect(judge(api, 'tiemout')).toEqual({ kind: 'scored', level: 'grip' })
    expect(judge(page, 'abs')).toEqual({ kind: 'unknown' })
  })
  it('reads past extra words', () => {
    expect(judge(page, 'slow database query')).toEqual({ kind: 'scored', level: 'grip' })
    expect(judge(ship, 'have a rollback')).toEqual({ kind: 'scored', level: 'dap' })
  })
  it('turns away sentences, blanks and unrelated answers without scoring them', () => {
    expect(judge(page, 'because the images are too big').kind).toBe('too-long')
    expect(judge(page, '  ').kind).toBe('empty')
    expect(judge(page, 'banana').kind).toBe('unknown')
  })
})

describe('answer key', () => {
  it('has many valid answers, none listed at two levels', () => {
    for (const q of questions) {
      const all = LEVELS.flatMap(({ id }) => [...new Set(q.answers[id].map(normalize))])
      expect(all.length).toBeGreaterThan(40)
      expect(all.filter((a, i) => all.indexOf(a) !== i)).toEqual([])
    }
  })
  it('only has answers a student can actually type', () => {
    for (const q of questions)
      for (const { id } of LEVELS)
        for (const a of q.answers[id]) {
          expect(a.length).toBeLessThanOrEqual(MAX_CHARS)
          expect(judge(q, a), a).toEqual({ kind: 'scored', level: id })
        }
    expect(MAX_WORDS).toBe(3)
  })
})

it('finds the best answer', () => {
  const moves = [
    { answer: 'ads', level: 'wave' as const },
    { answer: '', level: null },
    { answer: 'idempotency', level: 'secret' as const },
  ]
  expect(bestMove(moves)?.answer).toBe('idempotency')
  expect(bestMove([{ answer: '', level: null }])).toBeUndefined()
})
