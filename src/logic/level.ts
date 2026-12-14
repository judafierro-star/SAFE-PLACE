import type { Person } from '../data/types'
import { awards } from './trophies'
import type { Moods } from './mood'
import { dayScore, pastGPs, type Checks, type Habit } from './habits'

export const TRAMO = 3   // niveles por nombre
export const LEVEL_NAMES: Record<Person, string[]> = {
  j: ['Karting', 'F4', 'F3', 'F2', 'F1 Rookie', 'Piloto titular', 'Ganador de GP', 'Campeón del mundo', 'Leyenda'],
  s: ['Semilla', 'Brote', 'Tallo', 'Hojas', 'Capullo', 'Flor abierta', 'Girasol', 'Campo de girasoles', 'Girasol radiante'],
}
export const XP_PER_CHAMP_POINT = 2
export const XP_PER_TROPHY = 50

/** XP acumulado para llegar al nivel n (nivel 1 = 0). */
export const xpFor = (n: number) => (n <= 1 ? 0 : Math.round(100 * Math.pow(n - 1, 1.5)))

export interface XpBreakdown { habits: number; champ: number; trophies: number; total: number }

/** XP total: puntos de hábitos de todos los días + campeonato + trofeos. */
export function xpOf(habits: Habit[], c: Checks, moods: Moods, p: Person): XpBreakdown {
  const days = new Set(Object.keys(c).filter(k => k.endsWith('_' + p)).map(k => k.slice(0, 10)))
  let h = 0
  days.forEach(d => { h += dayScore(habits, c, p, d).pts })
  const champ = pastGPs(habits, c).reduce((a, g) => a + g.points[p], 0) * XP_PER_CHAMP_POINT
  const trophies = awards(habits, c, moods, p).filter(a => a.got).length * XP_PER_TROPHY
  const r = (n: number) => Math.round(n)
  return { habits: r(h), champ: r(champ), trophies, total: r(h) + r(champ) + trophies }
}

export interface LevelInfo { level: number; name: string; xp: number; from: number; to: number; pct: number; next: string }

export function levelOf(xp: number, p: Person): LevelInfo {
  xp = Math.max(0, Math.round(xp))
  let n = 1
  while (xpFor(n + 1) <= xp) n++
  const names = LEVEL_NAMES[p]
  const nm = (l: number) => names[Math.min(names.length - 1, Math.floor((l - 1) / TRAMO))]
  const from = xpFor(n), to = xpFor(n + 1)
  return { level: n, name: nm(n), xp, from, to, pct: Math.min(1, (xp - from) / (to - from)), next: nm(n + 1) }
}
