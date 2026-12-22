import { ChevronDown, ChevronRight, SlidersHorizontal, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { threads } from '../data/threads'
import { applicationFor, type Action, type State } from '../state'
import type { Match, MatchLabel, Thread } from '../types'
import { Preferences } from './Preferences'

export const initials = (name: string) => name.split(' ').map((w) => w[0]).join('').slice(0, 2)

export const labelNames: Record<MatchLabel, string> = { strong: 'Strong match', maybe: 'Maybe', unlikely: 'Unlikely' }

const tabs = ['Matched', 'All', 'Unread', 'Archived'] as const
type Tab = (typeof tabs)[number]

export type InboxStatus = 'loading' | 'ready' | 'failed'

interface Props {
  status: InboxStatus
  onRetry: () => void
  state: State
  matches: Record<string, Match>
  selected: string | null
  onSelect: (id: string) => void
  dispatch: (action: Action) => void
}

export function ThreadList({ status, onRetry, state, matches, selected, onSelect, dispatch }: Props) {
  const [tab, setTab] = useState<Tab>('Matched')
  const [editing, setEditing] = useState(false)
  const [showUnlikely, setShowUnlikely] = useState(false)

  const isArchived = (t: Thread) => state.archived.includes(t.id)
  const inbox = threads.filter((t) => !isArchived(t))
  const isWaiting = (t: Thread) => ['invited', 'playing'].includes(applicationFor(state, t.id).phase)

  const row = (t: Thread, showReason: boolean) => (
    <Row
      key={t.id} thread={t} state={state} match={matches[t.id]!} showReason={showReason}
      selected={selected === t.id} onSelect={() => onSelect(t.id)}
    />
  )

  const waiting = inbox.filter(isWaiting)
  const rest = inbox.filter((t) => !isWaiting(t))
  const group = (label: MatchLabel) => rest.filter((t) => matches[t.id]!.label === label)
  const strong = group('strong')
  const maybe = group('maybe')
  const unlikely = group('unlikely')
  const strongTotal = inbox.filter((t) => matches[t.id]!.label === 'strong').length

  const flat: Record<Exclude<Tab, 'Matched'>, Thread[]> = {
    All: inbox,
    Unread: inbox.filter((t) => !state.read.includes(t.id)),
    Archived: threads.filter(isArchived),
  }

  return (
    <section className="list" aria-label="Messages">
      <div className="listhead">
        <div className="tabs" role="group" aria-label="Filter messages">
          {tabs.map((name) => (
            <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
          ))}
        </div>
        <button
          className="icon" aria-label="Match preferences" title="Match preferences" aria-expanded={editing}
          onClick={() => { setEditing(!editing); setTab('Matched') }}
        >
          <SlidersHorizontal size={17} strokeWidth={1.7} />
        </button>
      </div>
      <div className="scroll">
        {tab === 'Matched' && status === 'loading' ? (
          <Loading />
        ) : tab === 'Matched' && status === 'failed' ? (
          <>
            <div className="failed" role="alert">
              <p><strong>We couldn't sort your messages.</strong> Here they are, newest first.</p>
              <button className="plain" onClick={onRetry}>Try again</button>
            </div>
            {inbox.map((t) => row(t, false))}
          </>
        ) : tab === 'Matched' ? (
          <>
            {editing && (
              <Preferences prefs={state.prefs} onChange={(prefs) => dispatch({ type: 'set-prefs', prefs })} onClose={() => setEditing(false)} />
            )}
            <p className="summary" role="status">
              {inbox.length === 0 ? 'Your inbox is empty. New messages will be sorted here.'
                : strongTotal === 0 ? 'No strong matches right now.'
                : `${strongTotal} of ${inbox.length} messages ${strongTotal === 1 ? 'is a strong match' : 'are strong matches'}. AI reads each message against your profile and preferences.`}
            </p>
            {inbox.length > 0 && strongTotal === 0 && !editing && (
              <div className="nudge">
                <p>Try adding a role or location, or lowering your minimum pay.</p>
                <button className="plain" onClick={() => setEditing(true)}>Change preferences</button>
              </div>
            )}
            {waiting.length > 0 && <><h2 className="grouphead">Ready for you</h2>{waiting.map((t) => row(t, true))}</>}
            {strong.length > 0 && <><h2 className="grouphead">Strong match</h2>{strong.map((t) => row(t, true))}</>}
            {maybe.length > 0 && <><h2 className="grouphead">Maybe</h2>{maybe.map((t) => row(t, true))}</>}
            {unlikely.length > 0 && (
              <>
                <button className="fold" aria-expanded={showUnlikely} onClick={() => setShowUnlikely(!showUnlikely)}>
                  {showUnlikely ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
                  Unlikely to fit <span>{unlikely.length}</span>
                </button>
                {showUnlikely && unlikely.map((t) => row(t, true))}
              </>
            )}
          </>
        ) : flat[tab].length > 0 ? (
          flat[tab].map((t) => row(t, false))
        ) : (
          <p className="summary">{tab === 'Unread' ? 'You have read everything.' : 'Nothing archived yet.'}</p>
        )}
      </div>
    </section>
  )
}

function Loading() {
  return (
    <div className="loading" role="status">
      <p className="summary">Reading your messages</p>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="bones" aria-hidden><i /><span><b /><b /><b /></span></div>
      ))}
    </div>
  )
}

function Row(props: { thread: Thread; state: State; match: Match; showReason: boolean; selected: boolean; onSelect: () => void }) {
  const { thread: t, state, match } = props
  const phase = applicationFor(state, t.id).phase
  const unread = !state.read.includes(t.id)
  const preview =
    phase === 'invited' || phase === 'playing' ? 'Optional: your Secret Handshake'
    : phase === 'replied' ? `${t.sender.split(' ')[0]} replied to you`
    : phase === 'connected' || phase === 'seen' ? 'Connected'
    : phase === 'applied' || phase === 'skipped' ? 'You applied'
    : t.body
  return (
    <button className={`row${props.selected ? ' selected' : ''}${unread ? ' unread' : ''}`} onClick={props.onSelect} aria-current={props.selected || undefined}>
      <span className="avatar" style={{ background: t.color }}>{initials(t.sender)}</span>
      <span className="rowtext">
        <span className="rowtop"><strong>{t.sender}</strong><time>{t.date}</time></span>
        <span className="line">{t.job.title} · {t.company}</span>
        {props.showReason && phase === 'none'
          ? <span className="reason"><Sparkles size={13} aria-label="AI summary" /> {t.summary} {match.short}</span>
          : <span className={`line${phase === 'none' ? ' soft' : ' news'}`}>{preview}</span>}
      </span>
      {unread && <span className="dot" aria-label="Unread" />}
    </button>
  )
}
