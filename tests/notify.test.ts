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

  it('notifies replies, prayers (not own)', () => {
    const post = { ...base, id: 'p1', by: 'j' as const, kind: 'mensaje' as const, text: 'hola', rx: {}, seen: {}, replies: [{ by: 's' as const, text: 'qué lindo', ts: D('2026-12-10T10:10').getTime() }, { by: 'j' as const, text: 'yo', ts: D('2026-12-10T10:11').getTime() }] }
    const prayed = [{ date: '2026-12-10', to: 's' as const, by: 'j' as const, ts: D('2026-12-10T10:12').getTime() }]
    const n = compute(data({ posts: [post], prayed }), D('2026-12-10T10:20'), D('2026-12-10T10:00'))
    expect(n.filter(x => x.type === 'respuestas').map(x => [x.who, x.body])).toEqual([['j', 'qué lindo']])
    expect(n.filter(x => x.type === 'ore').map(x => [x.who, x.title])).toEqual([['s', 'Juanda oró por ti hoy 🙏']])
  })
  it('budget at 80% once per category and month', () => {
    const budgets = [{ by: 'j' as const, cat: 'Comida', amount: 100 }]
    const txs = [{ by: 'j' as const, type: 'gasto', cat: 'Comida', amount: 85, date: '2026-12-03' }, { by: 's' as const, type: 'gasto', cat: 'Comida', amount: 500, date: '2026-12-03' }]
    const n = compute(data({ budgets, txs }), D('2026-12-10T12:00'), D('2026-12-10T11:40'))
    expect(n).toHaveLength(1)
    expect(n[0]).toMatchObject({ who: 'j', type: 'presupuesto', mark: 'bud-2026-12-j-Comida' })
    expect(compute(data({ budgets, txs, marks: { [n[0].mark!]: 1 } }), D('2026-12-10T12:00'), D('2026-12-10T11:40'))).toEqual([])
    expect(compute(data({ budgets, txs: [{ ...txs[0], amount: 50 }] }), D('2026-12-10T12:00'), D('2026-12-10T11:40'))).toEqual([])
  })
  it('tithe reminder on day 5 at 9:00 only with income and no tithe', () => {
    const inc = { by: 'j' as const, type: 'ingreso', cat: 'Salario', amount: 1000, date: '2026-12-01' }
    const run = (txs: any[], day = '2026-12-05') => compute(data({ txs }), D(`${day}T09:05`), D(`${day}T08:45`)).filter(x => x.type === 'diezmo')
    expect(run([inc]).map(x => x.who)).toEqual(['j'])
    expect(run([inc, { by: 'j', type: 'gasto', cat: 'Diezmo y ofrendas', amount: 100, date: '2026-12-02' }])).toEqual([])
    expect(run([inc, { by: 'j', type: 'gasto', cat: 'Otros', note: 'Diezmo', amount: 100, date: '2026-12-02' }])).toEqual([])
    expect(run([])).toEqual([])
    expect(run([inc], '2026-12-06')).toEqual([])
    expect(run([inc], '2026-12-20')).toHaveLength(1)
  })
  it('low mood streak of Saimar warns Juanda once per streak', () => {
    const moods = { '2026-12-09_s': { v: 2 }, '2026-12-10_s': { v: 1 } }
    const n = compute(data({ moods }), D('2026-12-10T12:00'), D('2026-12-10T11:40'))
    expect(n).toHaveLength(1)
    expect(n[0]).toMatchObject({ who: 'j', type: 'animo', mark: 'mood-s-2026-12-09', body: 'Escríbele, un mensaje tuyo ayuda' })
    expect(compute(data({ moods, marks: { 'mood-s-2026-12-09': 1 } }), D('2026-12-10T12:00'), D('2026-12-10T11:40'))).toEqual([])
    expect(compute(data({ moods: { '2026-12-10_s': { v: 1 } } }), D('2026-12-10T12:00'), D('2026-12-10T11:40'))).toEqual([])
  })
})

describe('late runs', () => {
  const ev = { ...base, id: 'e1', by: 'j' as const, vis: 'privado' as const, title: 'Cita', date: '2026-12-10', time: '19:30', kind: 'yo' as const, rep: '' as const, warn: 0 } as any
  it('says the real minutes left and skips events that already started', () => {
    expect(compute(data({ events: [ev] }), D('2026-12-10T19:20'), D('2026-12-10T14:00')).map(n => n.title)).toEqual(['📅 En 10 min: Cita'])
    expect(compute(data({ events: [ev] }), D('2026-12-10T20:00'), D('2026-12-10T14:00'))).toEqual([])
  })
})
