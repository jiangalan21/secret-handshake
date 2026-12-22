import { useEffect, useRef, useState } from 'react'
import { sendAnswer } from '../api'
import { questions } from '../data/handshake'
import { MAX_CHARS, nameFor } from '../lib/judge'
import { receiveAnswer } from '../server'
import type { Action, Application } from '../state'
import type { Move } from '../types'
import { Hands } from './Hands'

interface Props {
  id: string
  company: string
  recruiter: string
  job: string
  app: Application
  dispatch: (action: Action) => void
}

export function HandshakeGame({ id, company, recruiter, job, app, dispatch }: Props) {
  const { moves, deadline } = app

  if (deadline !== null) {
    return (
      <section className="game" aria-label="Secret Handshake">
        <Progress moves={moves} />
        <Ask key={moves.length} id={id} app={app} deadline={deadline} dispatch={dispatch} />
      </section>
    )
  }

  const last = moves.at(-1)
  const done = moves.length === questions.length
  return (
    <section className="game" aria-label="Secret Handshake">
      {last && (
        <Landed
          key={moves.length}
          move={last}
          moves={moves}
          button={done ? 'See your handshake' : 'Next question'}
          company={company}
          recruiter={recruiter}
          job={job}
          done={done}
          onNext={() => dispatch(done ? { type: 'finish', id } : { type: 'next-question', id, now: Date.now() })}
        />
      )}
    </section>
  )
}

function Progress({ moves }: { moves: Move[] }) {
  return (
    <ol className="progress" aria-label={`Question ${Math.min(moves.length + 1, questions.length)} of ${questions.length}`}>
      {questions.map((q, i) => {
        const move = moves[i]
        return (
          <li key={q.prompt} className={move ? 'filled' : i === moves.length ? 'current' : ''}>
            {move ? <Hands level={move.level} still /> : i + 1}
          </li>
        )
      })}
    </ol>
  )
}

function Ask({ id, app, deadline, dispatch }: { id: string; app: Application; deadline: number; dispatch: Props['dispatch'] }) {
  const index = app.moves.length
  const question = questions[index]!
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [status, setStatus] = useState<'ready' | 'checking' | 'failed'>('ready')
  const [pending, setPending] = useState<{ text: string; sentAt: number } | null>(null)
  const [left, setLeft] = useState(() => Math.max(0, deadline - Date.now()))
  const input = useRef<HTMLInputElement>(null)

  // The clock stops while an answer is on its way.
  useEffect(() => {
    if (status !== 'ready') return
    input.current?.focus()
    const tick = () => {
      const remaining = Math.max(0, deadline - Date.now())
      setLeft(remaining)
      if (remaining === 0) dispatch({ type: 'answer', id, request: { index, text: '' }, sentAt: Date.now(), now: Date.now() })
    }
    tick()
    const timer = setInterval(tick, 200)
    return () => clearInterval(timer)
  }, [deadline, dispatch, id, index, status])

  function submit() {
    if (status === 'ready') void send({ text, sentAt: Date.now() })
  }

  async function send(answer: { text: string; sentAt: number }) {
    setNote('')
    setPending(answer)
    setStatus('checking')
    try {
      await sendAnswer(index)
    } catch {
      setStatus('failed')
      return
    }
    const request = { index, text: answer.text }
    dispatch({ type: 'answer', id, request, sentAt: answer.sentAt, now: Date.now() })
    const response = receiveAnswer(app, request, answer.sentAt)
    if (response.kind !== 'retry') return
    setStatus('ready')
    if (response.why === 'empty') setNote('Type an answer first.')
    if (response.why === 'not-allowed') setNote('Use only letters, numbers and simple punctuation.')
    if (response.why === 'too-long') setNote('Keep it to one to three words.')
    if (response.why === 'unknown') setNote(`"${answer.text.trim()}" isn't an answer this prototype knows. Try another.`)
    input.current?.select()
  }

  const seconds = Math.ceil(left / 1000)
  return (
    // Not a <form>: sandboxed previews block form submission, which silently killed the button.
    <div className="ask">
      <h3>{question.prompt}</h3>
      <div className={`clock${seconds <= 5 ? ' low' : ''}`}>
        <div className="track"><i style={{ transform: `scaleX(${left / (app.seconds * 1000)})` }} /></div>
        <span role="timer">{seconds}s</span>
      </div>
      <div className="answer">
        <input
          ref={input}
          value={text}
          onChange={(e) => { setText(e.target.value); setNote('') }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) submit() }}
          enterKeyHint="done"
          aria-invalid={note !== ''}
          readOnly={status !== 'ready'}
          maxLength={MAX_CHARS}
          aria-label="Your answer"
          placeholder="One to three words"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <button className="dark" type="button" onClick={submit} disabled={status !== 'ready'}>{status === 'checking' ? 'Checking' : 'Enter'}</button>
      </div>
      {status === 'failed' && pending ? (
        <div className="failed" role="alert">
          <p><strong>Your answer didn't go through.</strong> It's saved and the clock is stopped.</p>
          <button className="plain" autoFocus onClick={() => void send(pending)}>Send again</button>
        </div>
      ) : (
        <p className="note" role="status">{note}</p>
      )}
    </div>
  )
}

function Landed(props: { move: Move; moves: Move[]; button: string; company: string; recruiter: string; job: string; done: boolean; onNext: () => void }) {
  const { move, moves } = props
  const [finale, setFinale] = useState(false)
  const next = useRef<HTMLButtonElement>(null)

  // A short wait, so the Enter that sent the answer can't also skip the move.
  useEffect(() => {
    const timer = setTimeout(() => next.current?.focus({ preventScroll: true }), 500)
    return () => clearTimeout(timer)
  }, [finale])

  if (finale) {
    return (
      <div className="card invite finale">
        <Playback moves={moves} />
        <div>
          <h4>Your Secret Handshake with {props.company}</h4>
          <p>You're done. These three moves will be added to your {props.job} application, where {props.recruiter} can see them along with your answers.</p>
          <p><strong>It can only help you.</strong> Nothing here counts against your application.</p>
        </div>
        <MoveList moves={moves} />
        <button ref={next} className="dark" onClick={props.onNext}>Add to my application</button>
      </div>
    )
  }
  return (
    <>
      <Progress moves={moves} />
      <div className="landed" aria-live="polite">
        <Hands level={move.level} />
        <h3>{nameFor(move.level)}</h3>
        <p>{move.level ? <>for "{move.answer}"</> : 'Time ran out on this one.'}</p>
        <button ref={next} className="dark" onClick={() => (props.done ? setFinale(true) : props.onNext())}>{props.button}</button>
      </div>
    </>
  )
}

/** Plays the moves in order once, then rests on the last one. */
export function Playback({ moves }: { moves: Move[] }) {
  const [at, setAt] = useState(0)
  useEffect(() => {
    if (at >= moves.length - 1) return
    const timer = setTimeout(() => setAt(at + 1), 1300)
    return () => clearTimeout(timer)
  }, [at, moves.length])
  return <Hands key={at} level={moves[at]?.level ?? null} />
}

export function MoveList({ moves }: { moves: Move[] }) {
  return (
    <ol className="movelist">
      {moves.map((m, i) => (
        <li key={i}>
          <p>{questions[i]?.prompt}</p>
          <Hands level={m.level} still />
          <strong>{nameFor(m.level)}</strong>
          <span>{m.answer || 'No answer'}</span>
        </li>
      ))}
    </ol>
  )
}
