import type { Base } from '../data/types'

export const ACC_TYPES = ['Efectivo', 'Banco', 'Tarjeta de crédito', 'Ahorro', 'Inversión'] as const
export const GASTO_CATS = ['Comida', 'Transporte', 'Hogar', 'Servicios', 'Estudio', 'Salud', 'Ocio', 'Ropa', 'Diezmo y ofrendas', 'Regalos', 'Pareja', 'Otros']
export const INGRESO_CATS = ['Salario', 'Freelance', 'Ventas', 'Regalo', 'Otros']
export const CAT_IC: Record<string, string> = { Comida: '🍽️', Transporte: '🚌', Hogar: '🏠', Servicios: '💡', Estudio: '🎓', Salud: '💊', Ocio: '🎬', Ropa: '👕', 'Diezmo y ofrendas': '⛪', Regalos: '🎁', Pareja: '💑', Otros: '•', Salario: '💼', Freelance: '💻', Ventas: '🛍️', Regalo: '🎁', Transferencia: '🔁' }

export interface Account extends Base { name: string; type: string; initial: number }
export interface Tx extends Base { type: 'gasto' | 'ingreso' | 'transferencia'; amount: number; cat: string; acc: string; to?: string; date: string; note: string }
export interface Budget extends Base { cat: string; amount: number }
export interface Pay { n: number; date: string }
export interface Debt extends Base { name: string; kind: 'Debo' | 'Me deben'; total: number; due?: string; payments: Record<string, Pay> }
export interface Saving extends Base { name: string; target: number; due?: string; deposits: Record<string, Pay> }

export const money = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-CO')
export const paid = (d: { payments?: Record<string, Pay>; deposits?: Record<string, Pay> }) =>
  Object.values(d.payments ?? d.deposits ?? {}).reduce((s, p) => s + p.n, 0)

/** Saldo de una cuenta: saldo inicial más ingresos, menos gastos, con transferencias. */
export function balance(acc: Account, txs: Tx[]) {
  let b = acc.initial || 0
  for (const t of txs) {
    if (t.type === 'ingreso' && t.acc === acc.id) b += t.amount
    else if (t.type === 'gasto' && t.acc === acc.id) b -= t.amount
    else if (t.type === 'transferencia') { if (t.acc === acc.id) b -= t.amount; if (t.to === acc.id) b += t.amount }
  }
  return b
}

/** Ingresos, gastos y gastos por categoría de un mes (YYYY-MM). */
export function monthSummary(txs: Tx[], month: string) {
  let inc = 0, exp = 0
  const byCat: Record<string, number> = {}
  for (const t of txs) {
    if (!t.date.startsWith(month)) continue
    if (t.type === 'ingreso') inc += t.amount
    if (t.type === 'gasto') { exp += t.amount; byCat[t.cat] = (byCat[t.cat] ?? 0) + t.amount }
  }
  return { inc, exp, net: inc - exp, byCat }
}
