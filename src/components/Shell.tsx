import {
  Bell, Building2, Calendar, Compass, GraduationCap, IdCard, Inbox, Newspaper, Rocket, Sparkles, UsersRound,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { student } from '../data/threads'

const groups = [
  [['Home', Compass], ['Jobs', Building2], ['Career center', GraduationCap], ['Jobs toolkit', Sparkles]],
  [['Inbox', Inbox], ['Events', Calendar], ['People', UsersRound], ['Employers', IdCard], ['Feed', Newspaper]],
  [['Showcase', Rocket]],
] as const

export const Logo = () => (
  <svg className="logo" viewBox="0 0 28 28" aria-label="Handshake" role="img">
    <rect width="28" height="28" rx="6" />
    <path d="M10.5 6h3.6l-1 6.2h3.2l1-6.2h3.6l-2.8 16h-3.6l1.2-6.6h-3.2L11.3 22H7.7z" />
  </svg>
)

export function Shell({ unread, failing, onFailing, onReset, children }: {
  unread: number
  failing: boolean
  onFailing: (on: boolean) => void
  onReset: () => void
  children: ReactNode
}) {
  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Main">
        <Logo />
        {groups.map((items, i) => (
          <ul key={i}>
            {items.map(([name, Icon]) => (
              <li key={name}>
                {name === 'Inbox' ? (
                  <span className="navitem active" aria-current="page">
                    <Icon size={17} strokeWidth={1.7} /> {name}
                    {unread > 0 && <span className="badge" aria-label={`${unread} unread`}>{unread}</span>}
                  </span>
                ) : (
                  <span className="navitem" title="Not part of this prototype">
                    <Icon size={17} strokeWidth={1.7} /> {name}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ))}
      </nav>
      <header className="topbar">
        <Logo />
        <h1>Inbox</h1>
        <span className="topright">
          <Bell size={19} strokeWidth={1.7} aria-hidden />
          <span className="avatar small" title={student.name}>{student.initials}</span>
        </span>
      </header>
      <main>{children}</main>
      <aside className="prototype">
        <span><i /> Prototype with made-up data</span>
        <label><input type="checkbox" checked={failing} onChange={(e) => onFailing(e.target.checked)} /> Simulate errors</label>
        <button onClick={onReset}>Reset demo</button>
      </aside>
    </div>
  )
}
