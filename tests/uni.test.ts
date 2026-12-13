import { describe, expect, it } from 'vitest'
import { alertFor, classesOn, courseStats, needText, nextTask, semesterAvg, studyPhrase, studyProgress, cheer, clashes, clashText, dayPlan, inText, type TaskLike } from '../src/logic/uni'

describe('notas', () => {
  it('promedio ponderado y lo que falta', () => {
    const s = courseStats([{ weight: 30, grade: 4 }, { weight: 30, grade: 2 }, { weight: 40 }])
    expect(s.avg).toBeCloseTo(3)
    expect(s.left).toBe(40)
    expect(s.need).toBeCloseTo((300 - 180) / 40)
    expect(needText(s)).toContain('3.0')
  })
  it('imposible y ya aprobada', () => {
    expect(needText(courseStats([{ weight: 80, grade: 1 }, { weight: 20 }]))).toContain('no alcanza')
    expect(needText(courseStats([{ weight: 80, grade: 5 }, { weight: 20 }]))).toContain('Ya pasaste')
  })
  it('promedio por créditos', () => {
    expect(semesterAvg([{ avg: 4, credits: 3 }, { avg: 2, credits: 1 }, { avg: null, credits: 5 }])).toBeCloseTo(3.5)
    expect(semesterAvg([])).toBeNull()
  })
})
describe('horario', () => {
  it('clases del día ordenadas', () => {
    const cs = [{ n: 'a', slots: [{ day: 0, start: '10:00', end: '12:00' }] }, { n: 'b', slots: [{ day: 0, start: '08:00', end: '10:00' }, { day: 2, start: '08:00', end: '10:00' }] }]
    // 2026-12-14 es lunes
    expect(classesOn(cs, '2026-12-14').map(x => x.c.n)).toEqual(['b', 'a'])
    expect(classesOn(cs, '2026-12-16').length).toBe(1)
    expect(classesOn(cs, '2026-12-15').length).toBe(0)
  })
})
describe('pendientes', () => {
  const t = (kind: TaskLike['kind'], date: string, done = false): TaskLike => ({ kind, date, done })
  it('avisos', () => {
    expect(alertFor([t('parcial', '2026-12-12')], '2026-12-12').text).toBe('¡Parcial hoy!')
    expect(alertFor([t('parcial', '2026-12-13')], '2026-12-12').text).toBe('Parcial mañana')
    expect(alertFor([t('parcial', '2026-12-17')], '2026-12-12').text).toBe('Parcial en 5 días')
    expect(alertFor([t('parcial', '2026-12-30')], '2026-12-12').level).toBe('libre')
    expect(alertFor([t('parcial', '2026-12-12', true)], '2026-12-12').text).toBe('¡Al día!')
    expect(alertFor([], '2026-12-12').text).toBe('¡Al día!')
  })
  it('siguiente', () => {
    expect(nextTask([t('tarea', '2026-12-20'), t('quiz', '2026-12-14'), t('tarea', '2026-12-13', true)], '2026-12-12')?.kind).toBe('quiz')
    expect(nextTask([], '2026-12-12')).toBeNull()
  })
  it('ánimo', () => { expect(cheer(0.99).length).toBeGreaterThan(0) })
})
describe('estudio', () => {
  it('frases', () => {
    expect(studyPhrase(0)).toMatch(/Empecemos/)
    expect(studyPhrase(30)).toMatch(/encaminada/)
    expect(studyPhrase(60)).toMatch(/casi/)
    expect(studyPhrase(100)).toMatch(/confiar/)
    expect(studyProgress([{ done: true }, {}]).pct).toBe(50)
  })
})

describe('choques', () => {
  const cs = [
    { id: 'a', name: 'Neuroanatomía', slots: [{ day: 1, start: '08:00', end: '10:00' }, { day: 3, start: '08:00', end: '10:00' }] },
    { id: 'b', name: 'Salud Pública', slots: [{ day: 1, start: '09:00', end: '11:00' }, { day: 3, start: '10:00', end: '12:00' }] },
  ]
  it('detecta solapes y no los roces', () => {
    const r = clashes(cs)
    expect(r.length).toBe(1)
    expect(clashText(r[0])).toBe('Neuroanatomía y Salud Pública el martes 9:00–10:00')
    expect(r[0].a.slot).toBe(0)
  })
  it('dentro de la misma materia', () => {
    const r = clashes([{ id: 'x', name: 'Cálculo', slots: [{ day: 0, start: '08:00', end: '10:00' }, { day: 0, start: '09:30', end: '11:00' }] }])
    expect(clashText(r[0])).toContain('consigo misma')
    expect(clashes([])).toEqual([])
  })
})
describe('Mi día', () => {
  const courses = [{ id: 'a', name: 'Cálculo', color: '#f00', slots: [{ day: 0, start: '08:00', end: '10:00', room: '301', building: 'Bloque 2' }] }]
  const occs = [{ id: 'e1', title: 'Cita', time: '12:00', ev: { place: 'Clínica' } }, { id: 'h', title: 'Festivo', auto: true }, { id: 'e2', title: 'Llamar a mamá' }]
  const tasks = [
    { id: 't1', title: 'Quiz', kind: 'quiz' as const, date: '2026-12-14', time: '11:00' },
    { id: 't2', title: 'Parcial 2', kind: 'parcial' as const, date: '2026-12-17' },
    { id: 't3', title: 'Hecha', kind: 'tarea' as const, date: '2026-12-14', done: true },
  ]
  it('ordena, separa sin hora y destaca parciales', () => {
    const p = dayPlan({ date: '2026-12-14', nowMin: 9 * 60, courses, occs, tasks })
    expect(p.timed.map(i => i.title)).toEqual(['Cálculo', 'Quiz', 'Cita'])
    expect(p.timed[0].place).toBe('301 · Bloque 2')
    expect(p.untimed.map(i => i.title).sort()).toEqual(['Hecha', 'Llamar a mamá'])
    expect(p.upcoming[0]).toMatchObject({ title: 'Parcial 2', days: 3 })
    expect(p.current).toBe(p.timed[0].id)
    expect(p.next?.item.title).toBe('Quiz')
    expect(p.next?.inMin).toBe(120)
  })
  it('vacío y sin ahora', () => {
    const p = dayPlan({ date: '2026-12-15', nowMin: null, courses, occs: [], tasks: [] })
    expect(p.timed.length + p.untimed.length).toBe(0)
    expect(p.current).toBeNull(); expect(p.next).toBeNull()
    expect(inText(25)).toBe('25 min'); expect(inText(90)).toBe('1 h 30 min')
  })
})
