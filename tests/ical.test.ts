import { describe, expect, it } from 'vitest'
import type { Ev } from '../src/logic/agenda'
import { buildICS, fold, icsEscape, visibleEvents, webcalUrl } from '../src/logic/ical'

const ev = (x: Partial<Ev>): Ev => ({ id: 'e1', by: 'j', vis: 'compartido', ts: 0, updated: 0, title: 'Cena', date: '2026-12-10', kind: 'nosotros', rep: '', warn: 0, ...x } as Ev)
const now = new Date('2026-12-14T12:00:00Z')

describe('ical', () => {
  it('respects privacy per viewer', () => {
    const evs = [ev({ id: 'a', by: 'j', vis: 'privado' }), ev({ id: 'b', by: 's', vis: 'privado' }), ev({ id: 'c', by: 's', vis: 'juntos' })]
    expect(visibleEvents(evs, 'j').map(e => e.id)).toEqual(['a', 'c'])
    expect(visibleEvents(evs, 's').map(e => e.id)).toEqual(['b', 'c'])
  })
  it('timed events use Bogota TZ, all-day use DATE', () => {
    const t = buildICS([ev({ time: '19:30', end: '21:00' })], 'j', 'Safe Place', now)
    expect(t).toContain('DTSTART;TZID=America/Bogota:20261210T193000')
    expect(t).toContain('DTEND;TZID=America/Bogota:20261210T210000')
    expect(t).toContain('TZID:America/Bogota')
    const d = buildICS([ev({})], 'j', 'x', now)
    expect(d).toContain('DTSTART;VALUE=DATE:20261210')
    expect(d).toContain('DTEND;VALUE=DATE:20261211')
  })
  it('maps repeats to RRULE', () => {
    const r = (rep: Ev['rep']) => buildICS([ev({ rep })], 'j', 'x', now)
    expect(r('w')).toContain('RRULE:FREQ=WEEKLY\r\n')
    expect(r('w2')).toContain('RRULE:FREQ=WEEKLY;INTERVAL=2')
    expect(r('m')).toContain('RRULE:FREQ=MONTHLY')
    expect(r('y')).toContain('RRULE:FREQ=YEARLY')
    expect(r('')).not.toContain('RRULE')
  })
  it('escapes, folds and uses CRLF', () => {
    expect(icsEscape('a,b;c\nd')).toBe('a\\,b\\;c\\nd')
    const long = fold('SUMMARY:' + 'ñ'.repeat(80))
    expect(long.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)).toBe(true)
    const t = buildICS([ev({ warn: 1, place: 'Casa' })], 'j', 'x', now)
    expect(t).toContain('TRIGGER:-P1D')
    expect(t).toContain('LOCATION:Casa')
    expect(t.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })
  it('builds webcal links', () => {
    expect(webcalUrl('')).toBe('')
    expect(webcalUrl('abc')).toBe('webcal://safe-place-d8586.web.app/cal/abc.ics')
    expect(webcalUrl('https://x.app/cal/t.ics')).toBe('webcal://x.app/cal/t.ics')
  })
})
