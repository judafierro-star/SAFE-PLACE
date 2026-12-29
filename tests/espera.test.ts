import { expect, it } from 'vitest'
import { encendidos, enEspera, faltan, FIN, partes, titulo } from '../src/logic/espera'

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
