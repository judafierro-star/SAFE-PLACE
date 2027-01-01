import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
const R = new Function('module', readFileSync('public/ruta/nube.js', 'utf8') + ';return RutaDoc')({}) as { sale: (s: any) => any; entra: (d: any) => any }

const S = { ini: '2027-07-29', noc: 45, niv: 0, eur: 3570, vue: 1, casa: '', st: [{ id: 'a', p: 'prado', d: '2027-08-01', h: 600 }], cu: [{ id: 'cabcdefghij12', n: 'X', o: [['012', 540, 600]] }], cc: [], no: ['k'], gu: ['prado'], he: [], tope: 0, est: 0, vo: { prado: { j: 1 } }, pe: { q1: { q: 'hola', by: 'j', ts: 1 } }, av: {}, ac: {}, rv: 0 }
const plano = (v: any): boolean => Array.isArray(v) ? false : v && typeof v === 'object' ? Object.values(v).every(plano) : true

it('va y vuelve igual, sin listas (la base no acepta listas dentro de listas)', () => {
  expect(plano(R.sale(S))).toBe(true)
  expect(R.entra(R.sale(S))).toEqual(S)
})
it('vacío o dañado no rompe la página', () => {
  expect(R.entra({}).st).toEqual([])
  expect(R.entra({ cu: { a: '{mal' } }).cu).toEqual([])
})
it('no deja paradas de un sitio propio que no llegó', () => {
  expect(R.entra({ st: { z: { id: 'z', p: 'cabcdefghij12', d: '2027-08-01', h: 1 } } }).st).toEqual([])
})
