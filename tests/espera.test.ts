import { expect, it } from 'vitest'
import { abiertas, encendidos, enEspera, faltan, FIN, partes, PISTAS, revuelve, titulo } from '../src/logic/espera'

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
  expect(['00:00:00', '07:59:59', '08:00:00', '12:00:00', '16:00:00', '19:00:00', '21:44:59', '21:45:00'].map(a)).toEqual([0, 0, 1, 2, 3, 4, 4, 5])
})
it('shuffles every word of the last hint exactly once', () => {
  const n = PISTAS.find(p => p.tipo === 'orden')!.t.split(' ').length
  expect([...revuelve(n)].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i))
  expect(revuelve(n)[0]).not.toBe(0)
})
