import { addDays } from './dates'

/** Días buenos juntos necesarios para llegar a cada etapa. */
export const TREE_TH = [0, 1, 7, 30, 90, 180, 270, 365]
export const TREE_NAMES = ['Semilla', 'Brote', 'Plántula', 'Tallo firme', 'Arbolito', 'Ramas fuertes', 'Árbol en flor', 'Árbol con frutos']

export interface TreeDoc { planted?: string }

/** Cuenta los días buenos de ambos desde la siembra. Hoy cuenta si ambos ya hicieron algún hábito. */
export function goodDaysTogether(
  planted: string, today: string,
  isGood: (date: string) => boolean,
  anyDone: (date: string) => boolean,
): number {
  let n = 0
  for (let d = planted, i = 0; d <= today && i < 4000; d = addDays(d, 1), i++) {
    if (isGood(d) && (d < today || anyDone(d))) n++
  }
  return n
}

export function treeStage(n: number): number {
  let st = 0
  TREE_TH.forEach((x, i) => { if (n >= x) st = i })
  return st
}

export interface TreeInfo { stage: number; name: string; next: string | null; missing: number; pct: number }
export function treeInfo(n: number): TreeInfo {
  const stage = treeStage(n), last = stage >= TREE_TH.length - 1
  const prev = TREE_TH[stage], nx = last ? null : TREE_TH[stage + 1]
  return {
    stage, name: TREE_NAMES[stage], next: last ? null : TREE_NAMES[stage + 1],
    missing: nx === null ? 0 : nx - n,
    pct: nx === null ? 100 : Math.round(((n - prev) / (nx - prev)) * 100),
  }
}

export const missingText = (i: TreeInfo) =>
  i.next ? `Faltan ${i.missing} ${i.missing === 1 ? 'día bueno' : 'días buenos'} para «${i.next}»` : '¡Un año de constancia! Su árbol ya da frutos.'
