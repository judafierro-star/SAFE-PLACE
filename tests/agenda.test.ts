import { describe, expect, it } from 'vitest'
import { holidays, occursOn, toICS, type Ev } from '../src/logic/agenda'

describe('festivos de Colombia', () => {
  it('2026 con Ley Emiliani y Pascua', () => {
    const h = holidays(2026)
    for (const d of ['2026-01-12', '2026-03-23', '2026-04-02', '2026-04-03', '2026-05-18', '2026-06-08', '2026-06-15', '2026-06-29', '2026-08-17', '2026-10-12', '2026-11-02', '2026-11-16', '2026-12-08'])
      expect(h[d], d).toBeTruthy()
    expect(Object.keys(h)).toHaveLength(18)
  })
  it('2027 se calcula solo', () => {
    const h = holidays(2027)
    for (const d of ['2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-10', '2027-05-31', '2027-06-07', '2027-07-05', '2027-08-16', '2027-10-18', '2027-11-01', '2027-11-15'])
      expect(h[d], d).toBeTruthy()
  })
})

const ev = (p: Partial<Ev>): Ev => ({ id: 'x', by: 'j', vis: 'compartido', ts: 0, updated: 0, title: 'T', date: '2026-12-10', kind: 'personal', rep: '', warn: 0, ...p })
describe('repeticiones', () => {
  it('semanal, quincenal, mensual, anual', () => {
    expect(occursOn(ev({ rep: 'w' }), '2026-12-17')).toBe(true)
    expect(occursOn(ev({ rep: 'w2' }), '2026-12-17')).toBe(false)
    expect(occursOn(ev({ rep: 'w2' }), '2026-12-24')).toBe(true)
    expect(occursOn(ev({ rep: 'm' }), '2027-01-10')).toBe(true)
    expect(occursOn(ev({ rep: 'y' }), '2027-12-10')).toBe(true)
    expect(occursOn(ev({ rep: 'y' }), '2025-12-10')).toBe(false)
  })
  it('ICS válido para Calendario de Apple', () => {
    const s = toICS([ev({ time: '19:00', rep: 'y', warn: 1, title: 'Aniversario, 2 años' })])
    expect(s).toContain('DTSTART;TZID=America/Bogota:20261210T190000')
    expect(s).toContain('RRULE:FREQ=YEARLY')
    expect(s).toContain('SUMMARY:Aniversario\\, 2 años')
    expect(s).toContain('TRIGGER:-P1D')
  })
})
