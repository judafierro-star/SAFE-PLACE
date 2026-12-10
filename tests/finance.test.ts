import { describe, expect, it } from 'vitest'
import { balance, monthSummary, paid, type Account, type Tx } from '../src/logic/finance'
import { courseStats } from '../src/screens/vida/modules'

const base = { by: 'j' as const, vis: 'privado' as const, ts: 0, updated: 0 }
const acc = (id: string, initial: number): Account => ({ ...base, id, name: id, type: 'Banco', initial })
const tx = (x: Partial<Tx>): Tx => ({ ...base, id: Math.random().toString(), type: 'gasto', amount: 0, cat: 'Otros', acc: 'a', date: '2026-12-01', note: '', ...x })

describe('finance', () => {
  const txs = [
    tx({ type: 'ingreso', amount: 1000, acc: 'a', cat: 'Salario' }),
    tx({ type: 'gasto', amount: 200, acc: 'a', cat: 'Comida' }),
    tx({ type: 'transferencia', amount: 300, acc: 'a', to: 'b' }),
    tx({ type: 'gasto', amount: 50, acc: 'b', cat: 'Comida', date: '2026-11-30' }),
  ]
  it('computes balances with transfers', () => {
    expect(balance(acc('a', 100), txs)).toBe(600)
    expect(balance(acc('b', 0), txs)).toBe(250)
  })
  it('summarizes one month only', () => {
    const s = monthSummary(txs, '2026-12')
    expect(s).toMatchObject({ inc: 1000, exp: 200, net: 800 })
    expect(s.byCat).toEqual({ Comida: 200 })
  })
  it('sums payments', () => { expect(paid({ payments: { a: { n: 10, date: '' }, b: { n: 5, date: '' } } })).toBe(15) })
})

describe('university grades', () => {
  const g = (weight: number, grade?: number) => ({ ...base, id: String(weight) + grade, course: 'c', name: '', weight, grade })
  it('weights the average and computes the grade needed to pass', () => {
    const s = courseStats([g(30, 4), g(30, 2), g(40)])
    expect(s.avg).toBe(3)
    expect(s.acum).toBeCloseTo(1.8)
    expect(s.left).toBe(40)
    expect(s.need).toBeCloseTo(3)   // (300 - 180) / 40
  })
})
