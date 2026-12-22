import type { Place, Preferences as Prefs, RoleFamily } from '../types'

const roles: RoleFamily[] = ['Software', 'Data', 'Design', 'Product']
const places: Place[] = ['San Francisco', 'Los Angeles', 'San Diego', 'Denver', 'New York', 'Remote']

const toggle = <T,>(items: T[], item: T) => (items.includes(item) ? items.filter((i) => i !== item) : [...items, item])

export function Preferences({ prefs, onChange, onClose }: { prefs: Prefs; onChange: (p: Prefs) => void; onClose: () => void }) {
  const chips = <T extends string>(all: T[], chosen: T[], set: (next: T[]) => void) => (
    <div className="chips">
      {all.map((item) => (
        <button key={item} type="button" aria-pressed={chosen.includes(item)} onClick={() => set(toggle(chosen, item))}>
          {item}
        </button>
      ))}
    </div>
  )
  return (
    <section className="prefs" aria-label="Match preferences">
      <fieldset>
        <legend>Roles</legend>
        {chips(roles, prefs.roles, (next) => onChange({ ...prefs, roles: next }))}
      </fieldset>
      <fieldset>
        <legend>Locations</legend>
        {chips(places, prefs.places, (next) => onChange({ ...prefs, places: next }))}
      </fieldset>
      <label className="pay">
        <span>Minimum pay <strong>${prefs.minPay}/hr</strong></span>
        <input
          type="range" min={15} max={60} step={1} value={prefs.minPay}
          onChange={(e) => onChange({ ...prefs, minPay: Number(e.target.value) })}
        />
      </label>
      <label className="check">
        <input
          type="checkbox" checked={prefs.needsSponsorship}
          onChange={(e) => onChange({ ...prefs, needsSponsorship: e.target.checked })}
        />
        I need visa sponsorship
      </label>
      <button className="plain" onClick={onClose}>Done</button>
    </section>
  )
}
