import { describe, expect, it } from 'vitest'
import { mergeDays, mergeList, planMigration, type OldExport } from '../src/logic/migrate'

const old: OldExport = {
  app: 'un-mundo-compartido',
  config: { avatars: { s: 'data:image/png;base64,x' } },
  cols: {
    habits: [
      { id: 'agua', name: 'Tomar agua', cat: 'cuerpo', pts: 1, order: 1 },
      { id: 'par', name: 'Orar juntos', cat: 'fe', pts: 2, team: true, order: 2 },
      { id: 'lee', name: 'Leer', cat: 'raro', pts: 9, only: 's', order: 3 },
    ],
    checks: [
      { id: '2026-10-01_s', date: '2026-10-01', who: 's', done: { agua: true, par: true, lee: false } },
      { id: '2026-10-01_j', date: '2026-10-01', who: 'j', done: { agua: true } },
    ],
    moods: [{ id: '2026-10-01_s', date: '2026-10-01', who: 's', v: 5, log: [{ id: 'm', t: 10 }] }],
    notes: [{ id: 'n1', by: 's', kind: 'mensaje', text: 'hola', ts: 5 }, { id: 'n2', by: 'j', text: 'x' }],
    events: [{ id: 'e1', by: 's', title: 'Cumple', date: '2026-12-01', kind: 'esp', for: 'b', yearly: true }],
    uni: [
      { id: 'psi', type: 'materia', name: 'Neuro', credits: '2', teacher: 'T' },
      { id: 'g1', type: 'eval', mat: 'psi', name: 'Corte 1', g: 4.5, p: 30 },
      { id: 'i1', type: 'item', k: 'parcial', title: 'Parcial', date: '2026-10-29' },
    ],
    prayers: [{ id: 'p1', by: 's', text: 'Familia', cat: 'familia', answered: true, at: '2026-10-08' }],
  },
}

describe('migración desde Un mundo compartido', () => {
  const s = planMigration(old, 's', 1)
  const j = planMigration(old, 'j', 1)
  it('copia hábitos comunes por persona y deja los de equipo a Juanda', () => {
    expect(s.cols.habits.map(h => h.id)).toEqual(['old-agua-s', 'old-lee'])
    expect(j.cols.habits.map(h => h.id)).toEqual(['old-agua-j', 'old-par'])
    expect((s.cols.habits[1] as any).cat).toBe('mente')
    expect((s.cols.habits[1] as any).pts).toBe(5)
  })
  it('convierte checks y ánimo solo de quien importa', () => {
    expect(s.checks).toEqual({ '2026-10-01_s': { 'old-agua-s': 1, 'old-par': 1 } })
    expect(j.checks).toEqual({ '2026-10-01_j': { 'old-agua-j': 1 } })
    expect(s.moods['2026-10-01_s'].v).toBe(5)
    expect(j.counts.moods).toBe(0)
  })
  it('lleva muro, agenda, universidad privada y oraciones', () => {
    expect(s.cols.posts).toHaveLength(1)
    expect(s.cols.events.find(e => e.id === 'old-e1')).toMatchObject({ vis: 'juntos', kind: 'especial', rep: 'y' })
    expect(s.cols.courses[0]).toMatchObject({ vis: 'privado', credits: 2 })
    expect(s.cols.grades[0]).toMatchObject({ course: 'old-psi', grade: 4.5, weight: 30 })
    expect(s.cols.events.find(e => e.id === 'old-i1')).toMatchObject({ kind: 'u', vis: 'privado' })
    expect(s.cols.prayers[0]).toMatchObject({ vis: 'privado', answered: '2026-10-08' })
    expect(j.cols.courses).toBeUndefined()
    expect(s.avatar).toBeTruthy()
  })
  it('no duplica al importar dos veces', () => {
    const once = mergeList([], s.cols.posts)
    expect(mergeList(once, s.cols.posts)).toHaveLength(1)
    expect(mergeDays({ a: 1 }, { a: 2, b: 3 })).toEqual({ a: 1, b: 3 })
  })
})
