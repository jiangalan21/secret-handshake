import { describe, expect, it } from 'vitest'
import { defaultPreferences as prefs, student, threads } from '../data/threads'
import { applyCorrection, matchJob } from './match'

const job = (id: string) => threads.find((t) => t.id === id)!.job
const label = (id: string, p = prefs) => matchJob(job(id), p, student.skills).label

describe('matchJob', () => {
  it('puts roles that meet every preference on top', () => {
    expect(label('fernway')).toBe('strong')
    expect(label('tidepool')).toBe('strong')
  })
  it('keeps the right role in the wrong place as a maybe, and says why', () => {
    const m = matchJob(job('cobalt'), prefs, student.skills)
    expect(m).toMatchObject({ label: 'maybe', reason: 'Right role, but it is in Denver.' })
  })
  it('folds away unrelated roles', () => {
    for (const id of ['harbor', 'summit', 'peakline', 'juniper', 'vela']) expect(label(id)).toBe('unlikely')
  })
  it('responds to changed preferences', () => {
    expect(label('cobalt', { ...prefs, places: [...prefs.places, 'Denver'] })).toBe('strong')
    expect(label('fernway', { ...prefs, minPay: 50 })).toBe('maybe')
    expect(label('northlight', { ...prefs, roles: ['Data'] })).toBe('strong')
    expect(label('tidepool', { ...prefs, needsSponsorship: true })).toBe('unlikely')
  })
  it('lets the student overrule it', () => {
    const m = matchJob(job('larkspur'), prefs, student.skills)
    expect(applyCorrection(m, 'strong').label).toBe('strong')
    expect(applyCorrection(m, undefined)).toBe(m)
  })
})
