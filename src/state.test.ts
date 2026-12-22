import { describe, expect, it } from 'vitest'
import { applicationFor, initialState, reducer, type Action, type State } from './state'

const id = 'fernway'
const run = (actions: Action[], from: State = initialState) => actions.reduce(reducer, from)
const answer = (index: number): Action => ({ type: 'answer', id, index, move: { answer: 'ads', level: 'wave' } })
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
