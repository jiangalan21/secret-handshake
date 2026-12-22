import { afterEach, describe, expect, it, vi } from 'vitest'
import { rescore } from './server'
import { applicationFor, initialState, load, reducer, type Action, type State } from './state'

const id = 'fernway'
const run = (actions: Action[], from: State = initialState) => actions.reduce(reducer, from)
const answer = (index: number): Action => ({ type: 'answer', id, request: { index, text: ['ads', 'typos', 'wifi'][index]! }, now: 3000 })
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
  afterEach(() => vi.unstubAllGlobals())

  it('ignores a level sent along with an answer', () => {
    const forged = { index: 0, text: 'ads', level: 'secret', move: { answer: 'ads', level: 'secret' } }
    expect(firstMove(run([{ type: 'answer', id, request: forged, now: 3000 }], playing))).toEqual({ answer: 'ads', level: 'wave' })
  })
  it('does not count an answer sent after time ran out', () => {
    const late: Action = { type: 'answer', id, request: { index: 0, text: 'waterfall' }, now: 26000 }
    expect(firstMove(run([late], playing))).toEqual({ answer: '', level: null })
  })
  it('does not advance on an answer it cannot place', () => {
    expect(run([{ type: 'answer', id, request: { index: 0, text: 'banana' }, now: 3000 }], playing)).toBe(playing)
  })
  it('works levels out again when saved progress is edited', () => {
    expect(rescore([{ answer: 'ads', level: 'secret' }, { answer: '', level: 'secret' }])).toEqual([
      { answer: 'ads', level: 'wave' },
      { answer: '', level: null },
    ])
    const app = { ...applicationFor(playing, id), moves: [{ answer: 'ads', level: 'secret' }] }
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ ...playing, applications: { [id]: app } }) })
    expect(firstMove(load())).toEqual({ answer: 'ads', level: 'wave' })
  })
})
