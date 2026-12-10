import { describe, expect, it } from 'vitest'
import { dayScore, dayStatus, gp, streak, type Checks, type Habit } from '../src/logic/habits'
import { addDays, mondayOf, today } from '../src/logic/dates'

const H = (p: Partial<Habit>): Habit => ({ id: 'h', by: 'j', vis: 'compartido', ts: 0, updated: 0, name: 'x', cat: 'fe', pts: 2, days: [0, 1, 2, 3, 4, 5, 6], team: false, order: 1, start: '2026-01-01', ...p })

describe('puntos y día bueno', () => {
  const hs = [H({ id: 'a', pts: 3 }), H({ id: 'b', pts: 2, goal: { n: 8, unit: 'vasos' } })]
  it('meta numérica suma proporcional', () => {
    const c: Checks = { '2026-12-01_j': { a: 1, b: 4 } }
    expect(dayScore(hs, c, 'j', '2026-12-01')).toMatchObject({ pts: 4, max: 5, done: 1 })
  })
  it('60 % = día bueno', () => {
    expect(dayStatus(hs, { '2026-12-01_j': { a: 1 } }, 'j', '2026-12-01')).toBe('bueno')   // 3/5
    expect(dayStatus(hs, { '2026-12-01_j': { b: 8 } }, 'j', '2026-12-01')).toBe('malo')    // 2/5
  })
  it('días libres pausan la racha', () => {
    const t = today(), y = addDays(t, -1), y2 = addDays(t, -2)
    const h = [H({ id: 'a', days: [0, 1, 2, 3, 4, 5, 6].filter(d => d !== ((new Date(y + 'T00:00').getDay() + 6) % 7)), start: addDays(t, -10) })]
    const c: Checks = { [`${y2}_j`]: { a: 1 }, [`${t}_j`]: { a: 1 } }
    expect(streak(h, c, 'j')).toBe(2)
  })
  it('equipo suma solo si los dos cumplen', () => {
    const t = [H({ id: 'e', team: true, pts: 2 })]
    expect(dayScore(t, { '2026-12-01_j': { e: 1 } }, 'j', '2026-12-01').pts).toBe(0)
    expect(dayScore(t, { '2026-12-01_j': { e: 1 }, '2026-12-01_s': { e: 1 } }, 'j', '2026-12-01').pts).toBe(2)
  })
})

describe('Gran Premio', () => {
  it('25/18 + vuelta rápida + pole', () => {
    const mon = addDays(mondayOf(today()), -7)
    const hs = [H({ id: 'a', by: 'j', pts: 3, start: addDays(mon, -1) }), H({ id: 'b', by: 's', pts: 3, start: addDays(mon, -1) })]
    const c: Checks = {}
    for (let i = 0; i < 7; i++) { const d = addDays(mon, i); c[`${d}_j`] = { a: 1 }; if (i < 3) c[`${d}_s`] = { b: 1 } }
    const g = gp(hs, c, mon)
    expect(g.finished).toBe(true)
    expect(g.winner).toBe('j')
    expect(g.points.j).toBe(25)   // empate en mejor día (3 = 3) y en el lunes: sin extras
    expect(g.points.s).toBe(18)
  })
})
