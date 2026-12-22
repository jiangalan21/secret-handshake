import type { Job, Match, MatchLabel, Preferences } from '../types'

const list = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const same = (label: MatchLabel, reason: string): Match => ({ label, reason, short: reason })

/**
 * Rules standing in for the AI matcher. Role and work authorization decide
 * whether a message is worth showing; place, pay and skills decide how high.
 */
export function matchJob(job: Job, prefs: Preferences, skills: string[]): Match {
  const shared = job.skills.filter((s) => skills.includes(s))
  const where = job.place === 'Remote' ? 'remote' : `in ${job.place}`

  if (prefs.needsSponsorship && !job.sponsors) {
    return same('unlikely', 'Does not sponsor work visas, which you need.')
  }

  const wantsRole = prefs.roles.includes(job.family)
  if (!wantsRole) {
    if (job.family !== 'Other' && shared.length > 0) {
      return same('maybe', `Uses your ${list(shared)}, but it is a ${job.family.toLowerCase()} role.`)
    }
    return same('unlikely', 'Not one of the roles you picked.')
  }

  const misses: string[] = []
  if (!prefs.places.includes(job.place)) misses.push(`it is ${where}`)
  if (job.pay < prefs.minPay) misses.push(`it pays $${job.pay}/hr, under your $${prefs.minPay}`)
  if (shared.length === 0) misses.push(`it asks for ${list(job.skills)}, which is not on your profile`)

  if (misses.length === 0) {
    return {
      label: 'strong',
      reason: `Uses your ${list(shared)}, ${where}, and pays $${job.pay}/hr.`,
      short: `Uses your ${list(shared)}.`,
    }
  }
  if (misses.length === 3) {
    return same('unlikely', `${cap(list(misses))}.`)
  }
  return same('maybe', `Right role, but ${list(misses)}.`)
}

/** A student's own correction always wins over the matcher. */
export function applyCorrection(match: Match, correction: MatchLabel | undefined): Match {
  if (!correction || correction === match.label) return match
  return same(correction, correction === 'strong' ? 'You said this fits you.' : 'You said this is not a fit.')
}
