import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFS, allowed, compute, inQuiet, type NotifyData } from '../src/logic/notify'

const base = { vis: 'compartido' as const, ts: 0, updated: 0 }
const data = (x: Partial<NotifyData> = {}): NotifyData => ({ habits: [], events: [], posts: [], checks: {}, names: { j: 'Juanda', s: 'Saimar' }, since: '2024-12-14', ...x })
const D = (s: string) => new Date(s)

describe('notifications', () => {
  const habit = { ...base, id: 'h1', by: 's' as const, name: 'Leer', cat: 'mente' as const, pts: 2, days: [0, 1, 2, 3, 4, 5, 6], team: false, remindAt: '20:00', order: 1, start: '2026-01-01' }
  it('reminds a habit at its time only if not done', () => {
    const n = compute(data({ habits: [habit] }), D('2026-12-10T20:05'), D('2026-12-10T19:45'))
    expect(n.map(x => [x.who, x.title])).toEqual([['s', '⏰ Leer']])
    const done = compute(data({ habits: [habit], checks: { '2026-12-10_s': { h1: 1 } } }), D('2026-12-10T20:05'), D('2026-12-10T19:45'))
    expect(done).toEqual([])
    expect(compute(data({ habits: [habit] }), D('2026-12-10T19:40'), D('2026-12-10T19:20'))).toEqual([])
  })
  it('warns 30 minutes before an event to both when shared', () => {
    const ev = { ...base, id: 'e1', by: 'j' as const, title: 'Cena', date: '2026-12-10', time: '19:30', kind: 'nosotros' as const, rep: '' as const, warn: 0 }
    const n = compute(data({ events: [ev] }), D('2026-12-10T19:05'), D('2026-12-10T18:45'))
    expect(n.filter(x => x.type === 'agenda').map(x => x.who).sort()).toEqual(['j', 's'])
  })
  it('notifies new wall posts from the other, not surprises before their date', () => {
    const post = (id: string, x = {}) => ({ ...base, id, by: 's' as const, kind: 'mensaje' as const, text: 'Te amo', rx: {}, replies: [], seen: {}, ts: D('2026-12-10T10:10').getTime(), ...x })
    const n = compute(data({ posts: [post('p1'), post('p2', { until: '2026-12-12' })] }), D('2026-12-10T10:20'), D('2026-12-10T10:00'))
    expect(n).toHaveLength(1)
    expect(n[0]).toMatchObject({ who: 'j', title: '💌 Saimar te dejó un mensaje', body: 'Te amo' })
  })
  it('respects quiet hours and preferences', () => {
    expect(inQuiet('23:00', DEFAULT_PREFS)).toBe(true)
    expect(inQuiet('06:00', DEFAULT_PREFS)).toBe(true)
    expect(inQuiet('12:00', DEFAULT_PREFS)).toBe(false)
    const note = { who: 'j' as const, type: 'muro' as const, title: '', body: '', url: '', tag: '' }
    expect(allowed(note, { ...DEFAULT_PREFS, muro: false }, D('2026-12-10T12:00'))).toBe(false)
    expect(allowed(note, DEFAULT_PREFS, D('2026-12-10T12:00'))).toBe(true)
  })
})
