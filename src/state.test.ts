import { describe, expect, it } from 'vitest'
import { rescore } from './server'
import { applicationFor, initialState, reducer, type Action, type State } from './state'
import { parse } from './storage'

const id = 'fernway'
const run = (actions: Action[], from: State = initialState) => actions.reduce(reducer, from)
const answer = (index: number): Action => ({ type: 'answer', id, request: { index, text: ['ads', 'typos', 'wifi'][index]! }, sentAt: 3000, now: 3000 })
const invited: Action[] = [
  { type: 'apply', id },
  { type: 'advance', id, from: 'applying' },
  { type: 'advance', id, from: 'applied' },
]
const start: Action = { type: 'start', id, seconds: 25, now: 1000 }
const next: Action = { type: 'next-question', id, now: 2000 }

describe('secret handshake flow', () => {
  it('cannot start before an application goes through', () => {
    expect(applicationFor(run([start]), id).phase).toBe('none')
    expect(applicationFor(run([{ type: 'apply', id }, start]), id).phase).toBe('applying')
  })
  it('runs once and never restarts', () => {
    const done = run([...invited, start, answer(0), next, answer(1), next, answer(2), { type: 'finish', id }])
    expect(applicationFor(done, id).phase).toBe('connected')
    const again = run([start, { type: 'apply', id }, answer(0), next], done)
    expect(again).toEqual(done)
  })
  it('can be skipped and picked up later, but not once it has started', () => {
    const skipped = run([...invited, { type: 'skip', id }])
    expect(applicationFor(skipped, id).phase).toBe('skipped')
    expect(applicationFor(run([start], skipped), id).phase).toBe('skipped')
    expect(applicationFor(run([{ type: 'unskip', id }, start], skipped), id).phase).toBe('playing')
    expect(applicationFor(run([...invited, start, { type: 'skip', id }]), id).phase).toBe('playing')
  })
  it('ignores a second answer to the same question', () => {
    const app = applicationFor(run([...invited, start, answer(0), answer(0), answer(1)]), id)
    expect(app.moves).toHaveLength(1)
  })
  it('cannot finish early', () => {
    expect(applicationFor(run([...invited, start, answer(0), { type: 'finish', id }]), id).phase).toBe('playing')
  })
  it('sets the deadline from the chosen time', () => {
    expect(applicationFor(run([...invited, start]), id).deadline).toBe(26000)
  })
})

describe('faked results', () => {
  const playing = run([...invited, start])
  const firstMove = (state: State) => applicationFor(state, id).moves[0]

  it('ignores a level sent along with an answer', () => {
    const forged = { index: 0, text: 'ads', level: 'secret', move: { answer: 'ads', level: 'secret' } }
    expect(firstMove(run([{ type: 'answer', id, request: forged, sentAt: 3000, now: 3000 }], playing))).toEqual({ answer: 'ads', level: 'wave' })
  })
  it('does not count an answer sent after time ran out', () => {
    const late: Action = { type: 'answer', id, request: { index: 0, text: 'waterfall' }, sentAt: 26000, now: 26000 }
    expect(firstMove(run([late], playing))).toEqual({ answer: '', level: null })
  })
  it('does not advance on an answer it cannot place', () => {
    expect(run([{ type: 'answer', id, request: { index: 0, text: 'banana' }, sentAt: 3000, now: 3000 }], playing)).toBe(playing)
  })
  it('works levels out again when saved progress is edited', () => {
    expect(rescore([{ answer: 'ads', level: 'secret' }, { answer: '', level: 'secret' }])).toEqual([
      { answer: 'ads', level: 'wave' },
      { answer: '', level: null },
    ])
    const app = { ...applicationFor(playing, id), moves: [{ answer: 'ads', level: 'secret' }] }
    expect(firstMove(parse(JSON.stringify({ ...playing, applications: { [id]: app } }), 3000))).toEqual({ answer: 'ads', level: 'wave' })
  })
})

describe('slow or failed requests', () => {
  const playing = run([...invited, start])
  const send = (text: string, sentAt: number, now: number) =>
    applicationFor(run([{ type: 'answer', id, request: { index: 0, text }, sentAt, now }], playing), id)

  it('counts an answer sent in time even if it arrives late', () => {
    expect(send('waterfall', 20000, 90000).moves).toEqual([{ answer: 'waterfall', level: 'secret' }])
  })
  it('gives waiting time back when the answer needs another try', () => {
    expect(send('banana', 20000, 24000).deadline).toBe(30000)
  })
})

describe('injected code', () => {
  const playing = run([...invited, start])
  const attacks = ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '"><svg/onload=alert(1)>', 'javascript:alert(1)', '{{ads}}']

  it('turns markup away before it is scored or saved', () => {
    for (const text of attacks) {
      const next = run([{ type: 'answer', id, request: { index: 0, text }, sentAt: 3000, now: 3000 }], playing)
      expect(next, text).toBe(playing)
    }
  })
  it('turns away anything that is not short text', () => {
    for (const text of [null, 42, { toString: () => 'ads' }, ['ads'], 'a'.repeat(5000)]) {
      const request = { index: 0, text: text as string }
      expect(run([{ type: 'answer', id, request, sentAt: 3000, now: 3000 }], playing)).toBe(playing)
    }
  })
  it('drops markup from saved progress', () => {
    const app = { phase: 'connected', seconds: 25, deadline: null, moves: attacks.slice(0, 3).map((answer) => ({ answer, level: 'secret' })) }
    const state = parse(JSON.stringify({ applications: { [id]: app, '<img>': app }, corrections: { [id]: '<b>' }, archived: ['<script>'] }), 0)
    expect(JSON.stringify(state)).not.toContain('<')
    expect(applicationFor(state, id).moves.every((m) => m.level === null)).toBe(true)
  })
})

describe('damaged saved progress', () => {
  it('falls back to a fresh start instead of crashing', () => {
    for (const saved of [null, '', '{oops', '[]', 'null', '7', '{"applications":{"fernway":{"phase":"playing"}}}']) {
      expect(parse(saved, 0), String(saved)).toEqual(initialState)
    }
  })
  it('keeps valid progress as it was', () => {
    const state = run([...invited, start, answer(0), { type: 'open', id }, { type: 'correct', id: 'cobalt', label: 'strong' }])
    const saved = parse(JSON.stringify(state), 3000)
    expect({ ...saved, read: [...saved.read].sort() }).toEqual({ ...state, read: [...state.read].sort() })
  })
  it('will not accept a deadline that adds time', () => {
    const app = { ...applicationFor(run([...invited, start]), id), deadline: 9_999_999 }
    expect(applicationFor(parse(JSON.stringify({ applications: { [id]: app } }), 1000), id).deadline).toBe(26000)
  })
})
