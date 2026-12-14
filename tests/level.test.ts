import { describe, expect, it } from 'vitest'
import { LEVEL_NAMES, levelOf, xpFor, xpOf } from '../src/logic/level'
import type { Checks, Habit } from '../src/logic/habits'

const H = (p: Partial<Habit>): Habit => ({ id: 'h', by: 'j', vis: 'compartido', ts: 0, updated: 0, name: 'x', cat: 'fe', pts: 2, days: [0, 1, 2, 3, 4, 5, 6], team: false, order: 1, start: '2026-01-01', ...p })

describe('nivel', () => {
  it('curva creciente', () => {
    expect(xpFor(1)).toBe(0)
    expect(xpFor(2)).toBe(100)
    expect(xpFor(3)).toBeGreaterThan(xpFor(2) * 2)
    expect(xpFor(5) - xpFor(4)).toBeGreaterThan(xpFor(3) - xpFor(2))
  })
  it('nivel y progreso', () => {
    expect(levelOf(0, 'j')).toMatchObject({ level: 1, name: 'Karting', pct: 0 })
    const l = levelOf(150, 'j')
    expect(l.level).toBe(2)
    expect(l.pct).toBeCloseTo(50 / (xpFor(3) - 100))
  })
  it('nombres por persona y tope', () => {
    expect(levelOf(0, 's').name).toBe('Semilla')
    expect(levelOf(1e9, 'j').name).toBe('Leyenda')
    expect(levelOf(1e9, 's').name).toBe(LEVEL_NAMES.s[8])
  })
  it('xp suma puntos de hábitos', () => {
    const hs = [H({ id: 'a', pts: 3 })]
    const c: Checks = { '2026-12-01_j': { a: 1 }, '2026-12-02_j': { a: 1 }, '2026-12-02_s': { a: 1 } }
    expect(xpOf(hs, c, {}, 'j').habits).toBe(6)
  })
})
