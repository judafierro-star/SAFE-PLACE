import { expect, it } from 'vitest'
import { abiertas, encendidos, enEspera, faltan, FIN, partes, PISTAS, titulo } from '../src/logic/espera'
import { arma, busca, cifra, CIFRADAS, compara, corre, cumple, desliza, FILAS, frascos, listos, ordenes, PALABRA, pegadas, puntua, resuelveFrascos, ROMPE, ruta, RUTAS, SECRETAS, toca, TRAZOS, vierte } from '../src/logic/pistas'

it('shows only during December 30 in Colombia', () => {
  expect(enEspera(Date.parse('2026-12-29T23:59:59-05:00'))).toBe(false)
  expect(enEspera(Date.parse('2026-12-30T00:00:00-05:00'))).toBe(true)
  expect(enEspera(Date.parse('2026-12-30T23:59:59-05:00'))).toBe(true)
  expect(enEspera(Date.parse('2026-12-31T00:00:00-05:00'))).toBe(false)
})
it('counts down to midnight and lights one bulb per hour', () => {
  expect(partes(faltan(Date.parse('2026-12-30T08:00:01-05:00')))).toEqual(['15', '59', '59'])
  expect(faltan(FIN + 5000)).toBe(0)
  expect([86400, 16 * 3600, 3600, 1].map(encendidos)).toEqual([0, 8, 23, 23])
  expect(titulo(86400)).not.toBe(titulo(60))
  expect(faltan(Date.parse('2026-12-29T20:00:00-05:00'), true)).toBe(4 * 3600)
})
it('opens one hint at each hour', () => {
  const a = (h: string) => abiertas(faltan(Date.parse(`2026-12-30T${h}-05:00`)))
  expect(['00:00:00', '07:59:59', '08:00:00', '09:30:00', '11:00:00', '12:30:00', '14:00:00', '15:30:00', '17:00:00', '18:30:00', '20:00:00', '21:44:59', '21:45:00'].map(a)).toEqual([0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 10])
})
it('gives the ten letters of the last words, one per hint', () => {
  expect(PISTAS.map(p => p.letra).sort().join('')).toBe([...PALABRA].sort().join(''))
})
it('every boat map can be solved, each one longer', () => {
  expect(RUTAS.map(m => ruta(m, busca(m, 'V'))?.length)).toEqual([9, 11, 14])
  for (const m of RUTAS) { let p = busca(m, 'V'); for (const d of ruta(m, p)!) p = desliza(m, p, d); expect(p).toBe(busca(m, 'F')) }
})
it('scores the lock and toggles the windows', () => {
  expect(compara([1, 2, 3, 4], [1, 3, 5, 2])).toEqual([1, 2])
  const v = Array(25).fill(false)
  expect(toca(5, v, 0).filter(Boolean)).toHaveLength(3)
  expect([12, 3, 12, 3].reduce((l, i) => toca(5, l, i), v)).toEqual(v)
  for (const { t } of CIFRADAS) { const c = Object.values(cifra(t)); expect(new Set(c).size).toBe(c.length) }
})
it('scores hidden words, also with repeated letters', () => {
  expect(puntua('MAGIA', 'ALGAS')).toEqual([1, 0, 2, 1, 0])
  expect(SECRETAS.flat().every(w => w.length === 5)).toBe(true)
})
it('the gift rows have exactly one answer', () => {
  for (const { sol, c } of FILAS) expect(ordenes(sol.length).filter(o => c.every(x => cumple(x, o)))).toEqual([sol])
})
it('jars, sliding pieces and garden paths can be finished', () => {
  for (const n of [5, 6, 7]) { let f = frascos(n); for (const [a, b] of resuelveFrascos(f)!) f = vierte(f, a, b)!; expect(listos(f)).toBe(true) }
  expect(ROMPE.map(t => arma(t).length)).toEqual([12, 18, 24])
  for (const t of ROMPE) expect(arma(t).reduce(corre, t)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 0])
  for (const [n, c] of TRAZOS) { expect(new Set(c).size).toBe(c.length); expect(c.every((x, i) => !i || pegadas(n, x, c[i - 1]))).toBe(true) }
})
