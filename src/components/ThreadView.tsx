import { Archive, ArchiveRestore, ArrowLeft, Banknote, CalendarDays, Check, MapPin, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { questions } from '../data/handshake'
import { student } from '../data/threads'
import { bestMove } from '../lib/judge'
import { applicationFor, EXTRA_SECONDS, NORMAL_SECONDS, type Action, type State } from '../state'
import type { Match, Thread } from '../types'
import { Hands } from './Hands'
import { HandshakeGame, MoveList, Playback } from './HandshakeGame'
import { initials, labelNames } from './ThreadList'

interface Props {
  thread: Thread
  match: Match
  state: State
  dispatch: (action: Action) => void
  onBack: () => void
}

export function ThreadView({ thread: t, match, state, dispatch, onBack }: Props) {
  const app = applicationFor(state, t.id)
  const first = t.sender.split(' ')[0]!
  const reached = (phase: typeof app.phase) => order.indexOf(app.phase) >= order.indexOf(phase)
  const archived = state.archived.includes(t.id)

  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (app.phase !== 'none' && app.phase !== 'applying') end.current?.scrollIntoView({ block: 'end' })
  }, [app.phase])

  return (
    <section className="thread" aria-label={`Conversation with ${t.sender}`}>
      <header>
        <button className="icon back" onClick={onBack} aria-label="Back to messages"><ArrowLeft size={18} /></button>
        <div>
          <h2>{t.sender}</h2>
          <p>{t.title} · {t.company}</p>
        </div>
        {app.phase !== 'playing' && (
          <button className="icon" onClick={() => dispatch({ type: 'toggle-archive', id: t.id })} aria-label={archived ? 'Move to inbox' : 'Archive'} title={archived ? 'Move to inbox' : 'Archive'}>
            {archived ? <ArchiveRestore size={17} strokeWidth={1.7} /> : <Archive size={17} strokeWidth={1.7} />}
          </button>
        )}
      </header>

      {app.phase === 'playing' ? (
        <HandshakeGame id={t.id} company={t.company} recruiter={first} job={t.job.title} app={app} dispatch={dispatch} />
      ) : (
        <div className="messages">
          <Fit match={match} onCorrect={(label) => dispatch({ type: 'correct', id: t.id, label })} />
          <Message from={t.sender} color={t.color}>
            <p>{t.body}</p>
            <JobCard thread={t} phase={app.phase} onApply={() => dispatch({ type: 'apply', id: t.id })} />
          </Message>

          {reached('applied') && (
            <Message from={student.name} color="var(--chip)" tag="Sent when you applied">
              <p>Hi {first}, I just applied for {t.job.title}.</p>
            </Message>
          )}

          {app.phase === 'invited' && (
            <Message from={t.company} color={t.color} tag="Automatic reply">
              <p>Hi {student.first}, your application is in. If you'd like, here is an optional Secret Handshake.</p>
              <Invite company={t.company} recruiter={first} onSkip={() => dispatch({ type: 'skip', id: t.id })} onStart={(seconds) => dispatch({ type: 'start', id: t.id, seconds, now: Date.now() })} />
            </Message>
          )}

          {app.phase === 'skipped' && (
            <p className="status" role="status">
              You skipped the Secret Handshake. Your application is unchanged.
              <button className="link" onClick={() => dispatch({ type: 'unskip', id: t.id })}>Bring it back</button>
            </p>
          )}

          {reached('connected') && (
            <>
              <Message from={t.company} color={t.color} tag="Automatic reply">
                <p>Your Secret Handshake is now part of your application.</p>
                <div className="card result">
                  <ReplayableHandshake company={t.company} moves={app.moves} />
                </div>
              </Message>
              <p className="status" role="status">
                <Check size={15} /> {reached('seen') ? `Seen by ${first}` : `Connected with ${first}`}
              </p>
            </>
          )}

          {reached('replied') && (
            <Message from={t.sender} color={t.color}>
              <Reply best={bestMove(app.moves)?.answer} />
            </Message>
          )}
          <div ref={end} />
        </div>
      )}
    </section>
  )
}

const order = ['none', 'applying', 'applied', 'invited', 'skipped', 'playing', 'connected', 'seen', 'replied']

function Reply({ best }: { best: string | undefined }) {
  return best ? (
    <p>Hi {student.first}, it's Mina, writing this one myself. I liked "{best}" and I'd like to hear where you ran into it. Are you free for 20 minutes on Thursday?</p>
  ) : (
    <p>Hi {student.first}, it's Mina, writing this one myself. The clock got you, but that's fine. I read your application and I'd still like to talk. Are you free for 20 minutes on Thursday?</p>
  )
}

function Message({ from, color, tag, children }: { from: string; color: string; tag?: string; children: ReactNode }) {
  return (
    <article className="message">
      <span className="avatar" style={{ background: color }} aria-hidden>{initials(from)}</span>
      <div>
        <h3>{from}{tag && <small>{tag}</small>}</h3>
        {children}
      </div>
    </article>
  )
}

function Fit({ match, onCorrect }: { match: Match; onCorrect: (label: 'strong' | 'unlikely') => void }) {
  return (
    <div className={`fit ${match.label}`}>
      <p><strong>{labelNames[match.label]}</strong> {match.reason}</p>
      {match.label === 'unlikely'
        ? <button onClick={() => onCorrect('strong')}>This fits me</button>
        : <button onClick={() => onCorrect('unlikely')}>Not a fit</button>}
    </div>
  )
}

function JobCard({ thread: t, phase, onApply }: { thread: Thread; phase: string; onApply: () => void }) {
  const { job } = t
  return (
    <div className="card job">
      <div className="jobtop">
        <span className="company" style={{ background: t.color }} aria-hidden>{t.company[0]}</span>
        <div><h4>{job.title}</h4><p>{t.company} · {t.industry}</p></div>
      </div>
      <ul>
        <li><Banknote size={16} strokeWidth={1.7} /> ${job.pay}/hr</li>
        <li><MapPin size={16} strokeWidth={1.7} /> {job.place}</li>
        <li><CalendarDays size={16} strokeWidth={1.7} /> {job.dates}</li>
      </ul>
      {phase === 'none' || phase === 'applying' ? (
        <div className="jobfoot">
          <button className="dark" onClick={onApply} disabled={phase === 'applying'}>{phase === 'applying' ? 'Applying' : 'Quick apply'}</button>
          {job.handshake && <p>{t.company} offers an optional Secret Handshake after you apply.</p>}
        </div>
      ) : (
        <p className="applied"><Check size={16} /> Applied today</p>
      )}
    </div>
  )
}

function Invite({ company, recruiter, onStart, onSkip }: { company: string; recruiter: string; onStart: (seconds: number) => void; onSkip: () => void }) {
  const [extra, setExtra] = useState(false)
  return (
    <div className="card invite">
      <Hands level="grip" />
      <div>
        <h4>Secret Handshake <small>Optional</small></h4>
        <p>{questions.length} questions, {extra ? EXTRA_SECONDS : NORMAL_SECONDS} seconds each, one to three words per answer. AI reads each answer in the context of the question, and stronger answers earn better moves.</p>
        <p><strong>It can only help you.</strong> Skip it and your application stays the same. If you play, you get one try, and the clock keeps running if you leave.</p>
        <label className="check"><input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} /> Give me extra time ({company} won't be told)</label>
        <div className="actions">
          <button className="dark" onClick={() => onStart(extra ? EXTRA_SECONDS : NORMAL_SECONDS)}>Shake on it</button>
          <button className="plain" onClick={onSkip}>Skip</button>
        </div>
        <details>
          <summary>How recruiters see this</summary>
          <p>It's meant to be fun, like a curveball question in a job description. {recruiter} sees your moves and answers as something extra to talk about. It isn't used to screen anyone out.</p>
        </details>
      </div>
    </div>
  )
}

function ReplayableHandshake({ company, moves }: { company: string; moves: State['applications'][string]['moves'] }) {
  const [plays, setPlays] = useState(0)
  return (
    <>
      <div className="resulthead">
        <h4>Your handshake with {company}</h4>
        <button className="plain" onClick={() => setPlays(plays + 1)}><RotateCcw size={15} /> Replay</button>
      </div>
      {plays > 0 && <Playback key={plays} moves={moves} />}
      <MoveList moves={moves} />
    </>
  )
}
