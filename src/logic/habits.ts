import { getDoc, setDoc, useDoc, useList, list } from '../data/store'
import type { Base, Person } from '../data/types'
import { addDays, key, mondayOf, parse, today, weekday } from './dates'

export type Cat = 'fe' | 'cuerpo' | 'creativo' | 'nosotros' | 'mente' | 'trabajo'
export const CATS: Record<Cat, { label: string; color: string; icon: string }> = {
  fe: { label: 'Fe', color: '#AF52DE', icon: '✝︎' },
  cuerpo: { label: 'Cuerpo', color: '#34C759', icon: '♥︎' },
  mente: { label: 'Mente', color: '#007AFF', icon: '◉' },
  creativo: { label: 'Creativo', color: '#FF9500', icon: '✎' },
  trabajo: { label: 'Trabajo', color: '#8E8E93', icon: '▣' },
  nosotros: { label: 'Nosotros', color: '#FF2D55', icon: '❤︎' },
}

export interface Habit extends Base {
  name: string
  cat: Cat
  pts: number              // 1 a 5
  days: number[]           // 0 = lunes … 6 = domingo
  team: boolean            // suma solo si los dos lo cumplen
  remindAt?: string        // 'HH:MM'
  goal?: { n: number; unit: string }
  order: number
  archived?: boolean
  start: string            // desde qué día cuenta (no castiga días anteriores)
}

/** checks[`${fecha}_${persona}`][habitId] = valor (1 = hecho, o cantidad si tiene meta) */
export type Checks = Record<string, Record<string, number>>
const CK = 'checks'
export const useChecks = () => useDoc<Checks>(CK, {})
export const useHabits = () => useList<Habit>('habits')

export function setCheck(p: Person, date: string, habitId: string, value: number) {
  const all = getDoc<Checks>(CK, {})
  const k = `${date}_${p}`
  setDoc(CK, { ...all, [k]: { ...(all[k] || {}), [habitId]: Math.max(0, value) } })
}

/* ---------- qué hábitos tocan ---------- */
/** Hábitos de `p` en `date`: los propios y los de equipo de cualquiera de los dos. */
export function habitsFor(habits: Habit[], p: Person, date: string) {
  const wd = weekday(date)
  return habits
    .filter(h => !h.archived && (h.by === p || h.team) && h.days.includes(wd) && h.start <= date)
    .sort((a, b) => a.order - b.order)
}

export const valueOf = (c: Checks, p: Person, date: string, id: string) => c[`${date}_${p}`]?.[id] ?? 0
/** 0 a 1: cuánto del hábito se cumplió. */
export function progress(h: Habit, v: number) {
  return h.goal ? Math.min(v / h.goal.n, 1) : v > 0 ? 1 : 0
}
export const isDone = (h: Habit, v: number) => progress(h, v) >= 1

/* ---------- puntos ---------- */
const other = (p: Person): Person => (p === 'j' ? 's' : 'j')

export function dayScore(habits: Habit[], c: Checks, p: Person, date: string) {
  const hs = habitsFor(habits, p, date)
  let pts = 0, max = 0, done = 0
  for (const h of hs) {
    max += h.pts
    const pr = progress(h, valueOf(c, p, date, h.id))
    if (pr >= 1) done++
    if (h.team) {
      // equipo: suma solo si los dos lo cumplieron completo
      if (pr >= 1 && isDone(h, valueOf(c, other(p), date, h.id))) pts += h.pts
    } else pts += h.pts * pr
  }
  return { pts: Math.round(pts * 10) / 10, max, done, total: hs.length }
}

export type DayStatus = 'libre' | 'bueno' | 'malo' | 'pendiente'
export const GOOD = 0.6
export function dayStatus(habits: Habit[], c: Checks, p: Person, date: string): DayStatus {
  const s = dayScore(habits, c, p, date)
  if (s.total === 0) return 'libre'
  if (s.pts / s.max >= GOOD) return 'bueno'
  return date === today() ? 'pendiente' : 'malo'
}

/** Racha de días buenos. Los días libres pausan. Hoy, si aún no es bueno, no corta. */
export function streak(habits: Habit[], c: Checks, p: Person, from = today()) {
  let n = 0, d = from
  for (let i = 0; i < 1000; i++, d = addDays(d, -1)) {
    const st = dayStatus(habits, c, p, d)
    if (st === 'bueno') n++
    else if (st === 'malo') break
    if (d < firstDay(habits)) break
  }
  return n
}
export function bestStreak(habits: Habit[], c: Checks, p: Person) {
  let best = 0, cur = 0
  for (let d = firstDay(habits); d <= today(); d = addDays(d, 1)) {
    const st = dayStatus(habits, c, p, d)
    if (st === 'bueno') best = Math.max(best, ++cur)
    else if (st === 'malo') cur = 0
  }
  return best
}
const firstDay = (habits: Habit[]) => habits.reduce((m, h) => (h.start < m ? h.start : m), today())

/** Racha de un hábito: días programados seguidos cumplidos. Hoy pendiente no corta. */
export function habitStreak(h: Habit, c: Checks, p: Person) {
  let n = 0, best = 0, cur = 0
  for (let d = h.start; d <= today(); d = addDays(d, 1)) {
    if (!h.days.includes(weekday(d))) continue
    if (isDone(h, valueOf(c, p, d, h.id))) best = Math.max(best, ++cur)
    else if (d !== today()) cur = 0
  }
  n = cur
  return { now: n, best }
}

/* ---------- Gran Premio ---------- */
export const GP_NAMES = ['Mónaco', 'Silverstone', 'Monza', 'Spa', 'Suzuka', 'Interlagos', 'Imola', 'Barcelona', 'Zandvoort', 'Las Vegas', 'Singapur', 'Austin', 'Melbourne', 'México']
export const gpName = (mon: string) => {
  const n = Math.floor(parse(mon).getTime() / (7 * 864e5))
  return 'GP de ' + GP_NAMES[((n % GP_NAMES.length) + GP_NAMES.length) % GP_NAMES.length]
}
export type Sector = 'p' | 'g' | 'y' | '-'

export interface GP {
  mon: string
  days: string[]
  pts: Record<Person, number[]>
  total: Record<Person, number>
  sectors: Record<Person, Sector[]>
  finished: boolean
  winner: Person | 'empate' | null
  points: Record<Person, number>     // puntos de campeonato
  fastest: Person | null
  pole: Person | null
}

export function gp(habits: Habit[], c: Checks, mon: string): GP {
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i))
  const t = today()
  const pts = { j: [] as number[], s: [] as number[] }
  for (const p of ['j', 's'] as Person[]) for (const d of days) pts[p].push(d > t ? 0 : dayScore(habits, c, p, d).pts)
  const sum = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0) * 10) / 10
  const total = { j: sum(pts.j), s: sum(pts.s) }
  const sectors = { j: [] as Sector[], s: [] as Sector[] }
  for (const p of ['j', 's'] as Person[]) {
    const played = days.map((d, i) => (d <= t ? pts[p][i] : null))
    const vals = played.filter((x): x is number => x !== null)
    const best = Math.max(0, ...vals), avg = vals.length ? sum(vals) / vals.length : 0
    sectors[p] = played.map(v => (v === null || v === 0 ? '-' : v === best ? 'p' : v >= avg ? 'g' : 'y'))
  }
  const finished = addDays(mon, 6) < t && total.j + total.s > 0
  const winner = !finished ? null : total.j === total.s ? 'empate' : total.j > total.s ? 'j' : 's'
  const maxJ = Math.max(...pts.j), maxS = Math.max(...pts.s)
  const fastest = maxJ === maxS ? null : maxJ > maxS ? 'j' : 's'
  const pole = pts.j[0] === pts.s[0] ? null : pts.j[0] > pts.s[0] ? 'j' : 's'
  const points = { j: 0, s: 0 }
  if (finished) {
    if (winner === 'empate') { points.j = 22; points.s = 22 }
    else { points[winner as Person] = 25; points[other(winner as Person)] = 18 }
    if (fastest) points[fastest] += 1
    if (pole) points[pole] += 1
  }
  return { mon, days, pts, total, sectors, finished, winner, points, fastest, pole }
}

/** GPs terminados, del más reciente al más viejo. */
export function pastGPs(habits: Habit[], c: Checks) {
  const out: GP[] = []
  const start = mondayOf(firstDay(habits))
  for (let m = addDays(mondayOf(today()), -7); m >= start; m = addDays(m, -7)) {
    const g = gp(habits, c, m)
    if (g.finished) out.push(g)
  }
  return out
}

export function championship(gps: GP[], filter: (g: GP) => boolean) {
  const t = { j: 0, s: 0 }
  gps.filter(filter).forEach(g => { t.j += g.points.j; t.s += g.points.s })
  return t
}

export const nextOrder = () => list<Habit>('habits').reduce((m, h) => Math.max(m, h.order), 0) + 1
export { key }
