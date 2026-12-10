import { getDoc, setDoc, useDoc } from '../data/store'
import type { Person } from '../data/types'
import { addDays, today } from './dates'

export const MOODS = [
  { v: 1, e: '😫', label: 'Muy mal' },
  { v: 2, e: '😔', label: 'Triste' },
  { v: 3, e: '😐', label: 'Normal' },
  { v: 4, e: '🙂', label: 'Bien' },
  { v: 5, e: '😊', label: 'Muy bien' },
  { v: 6, e: '🤩', label: 'Feliz' },
]
export const REASONS = ['U', 'Trabajo', 'Pareja', 'Salud', 'Fe', 'Familia', 'Amigos', 'Dinero', 'Descanso']

export interface MoodDay { v: number; reasons: string[]; note: string; shareDetail: boolean; log: { t: number; v: number }[] }
export type Moods = Record<string, MoodDay>
export const useMoods = () => useDoc<Moods>('moods', {})

export function setMood(p: Person, m: Omit<MoodDay, 'log'>, date = today()) {
  const all = getDoc<Moods>('moods', {})
  const k = `${date}_${p}`
  const log = [...(all[k]?.log || []), { t: Date.now(), v: m.v }]
  setDoc('moods', { ...all, [k]: { ...m, log } })
}
export const moodOf = (all: Moods, p: Person, date = today()) => all[`${date}_${p}`]
export const moodInfo = (v?: number) => MOODS.find(m => m.v === v)

/** Días seguidos (hasta hoy o ayer) con ánimo bajo (1 o 2). */
export function lowDays(all: Moods, p: Person) {
  let n = 0
  let d = moodOf(all, p) ? today() : addDays(today(), -1)
  while (moodOf(all, p, d) && moodOf(all, p, d)!.v <= 2) { n++; d = addDays(d, -1) }
  return n
}
