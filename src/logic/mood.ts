import { useMemo } from 'react'
import { add, getDoc, list, setDoc, update, useDoc, useList } from '../data/store'
import type { Base } from '../data/types'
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
/** Motivos y nota cuando NO se comparten: registro privado, solo lo lee su autor. */
interface MoodNote extends Base { date: string; reasons: string[]; note: string }

export function useMoods(): Moods {
  const all = useDoc<Moods>('moods', {})
  const notes = useList<MoodNote>('moodnotes')
  return useMemo(() => {
    const out = { ...all }
    for (const n of notes) {
      const k = `${n.date}_${n.by}`
      if (out[k] && !out[k].shareDetail) out[k] = { ...out[k], reasons: n.reasons, note: n.note }
    }
    return out
  }, [all, notes])
}

export function setMood(p: Person, m: Omit<MoodDay, 'log'>, date = today()) {
  const all = getDoc<Moods>('moods', {})
  const k = `${date}_${p}`
  const log = [...(all[k]?.log || []), { t: Date.now(), v: m.v }]
  const shared = m.shareDetail ? m : { ...m, reasons: [], note: '' }
  setDoc('moods', { ...all, [k]: { ...shared, log } })
  const prev = list<MoodNote>('moodnotes').find(n => n.by === p && n.date === date)
  const detail = { reasons: m.shareDetail ? [] : m.reasons, note: m.shareDetail ? '' : m.note }
  if (prev) update<MoodNote>('moodnotes', prev.id, detail)
  else if (!m.shareDetail) add<MoodNote>('moodnotes', { date, ...detail }, p, 'privado')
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
