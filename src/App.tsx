import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { simulateErrors, sortInbox } from './api'
import { Shell } from './components/Shell'
import { ThreadList, type InboxStatus } from './components/ThreadList'
import { ThreadView } from './components/ThreadView'
import { student, threads } from './data/threads'
import { applyCorrection, matchJob } from './lib/match'
import { reducer, type Phase } from './state'
import { load, save } from './storage'

/** How long each scripted step waits before the next one, in milliseconds. */
const DELAYS: Partial<Record<Phase, number>> = { applying: 900, applied: 1400, connected: 3500, seen: 2500 }

export function App() {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const [selected, setSelected] = useState<string | null>(null)

  const [status, setStatus] = useState<InboxStatus>('loading')
  const [failing, setFailing] = useState(false)

  useEffect(() => save(state), [state])

  const sort = useCallback(() => {
    setStatus('loading')
    sortInbox().then(() => setStatus('ready'), () => setStatus('failed'))
  }, [])
  useEffect(sort, [sort])

  // Plays the company's side: application received, challenge sent, result seen, reply written.
  useEffect(() => {
    const timers = threads.flatMap(({ id, job }) => {
      const phase = state.applications[id]?.phase
      const delay = phase && DELAYS[phase]
      if (!phase || delay === undefined || (phase === 'applied' && !job.handshake)) return []
      return [setTimeout(() => dispatch({ type: 'advance', id, from: phase }), delay)]
    })
    return () => timers.forEach(clearTimeout)
  }, [state.applications])

  const matches = useMemo(
    () => Object.fromEntries(threads.map((t) => [
      t.id,
      applyCorrection(matchJob(t.job, state.prefs, student.skills), state.corrections[t.id]),
    ])),
    [state.prefs, state.corrections],
  )

  const thread = threads.find((t) => t.id === selected)
  const unread = threads.filter((t) => !state.read.includes(t.id) && !state.archived.includes(t.id)).length

  function open(id: string) {
    setSelected(id)
    dispatch({ type: 'open', id })
  }

  return (
    <Shell
      unread={unread}
      failing={failing}
      onFailing={(on) => { setFailing(on); simulateErrors(on); sort() }}
      onReset={() => { dispatch({ type: 'reset' }); setSelected(null); sort() }}
    >
      <div className={`inbox${thread ? ' reading' : ''}`}>
        <ThreadList status={status} onRetry={sort} state={state} matches={matches} selected={selected} onSelect={open} dispatch={dispatch} />
        {thread ? (
          <ThreadView key={thread.id} thread={thread} match={status === 'ready' ? matches[thread.id] : undefined} state={state} dispatch={dispatch} onBack={() => setSelected(null)} />
        ) : (
          <section className="thread empty">
            <svg viewBox="0 0 200 130" aria-hidden>
              <path className="envelope" d="M42 48 H164 L152 122 H30 Z M42 48 L92 92 L164 48" />
              <path className="burst" d="M30 48 L8 28 Q46 34 54 8 Q72 34 96 2 Q104 34 146 26 M166 36 L186 4 M172 50 L198 52" />
            </svg>
            <h2>Start with your matches</h2>
            <p>Messages that fit your profile and preferences are at the top.</p>
          </section>
        )}
      </div>
    </Shell>
  )
}
