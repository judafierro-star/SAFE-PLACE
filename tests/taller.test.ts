import { describe, expect, it } from 'vitest'
import { PALS, RETOS, httpUrl, isHex, normStatus, pinterestUrl, progress, retoOfWeek, shoppingList } from '../src/logic/taller'

describe('pinterestUrl', () => {
  it('acepta dominios de Pinterest y pin.it', () => {
    for (const u of ['https://www.pinterest.com/pin/123/', 'https://pinterest.com.mx/x', 'https://co.pinterest.com/a', 'https://pin.it/abc', 'https://www.pinterest.co.uk/x'])
      expect(pinterestUrl(u)).not.toBeNull()
  })
  it('rechaza lo demás', () => {
    for (const u of ['http://pinterest.com/x', 'https://evilpinterest.com/x', 'https://pinterest.com.evil.io/x', 'https://example.com/pinterest.com', 'hola', '', 'https://u:p@pinterest.com/x', 'javascript:alert(1)'])
      expect(pinterestUrl(u)).toBeNull()
  })
})
describe('httpUrl', () => {
  it('solo http(s)', () => { expect(httpUrl('https://a.co/x')).toBeTruthy(); expect(httpUrl('javascript:1')).toBeNull(); expect(httpUrl('x')).toBeNull() })
})
describe('progress', () => {
  it('calcula', () => {
    expect(progress(undefined)).toEqual({ done: 0, total: 0, pct: 0 })
    expect(progress([{ t: 'a', done: true }, { t: 'b', done: false }, { t: 'c', done: true }])).toEqual({ done: 2, total: 3, pct: 67 })
  })
})
describe('shoppingList', () => {
  it('solo lo que falta, ordenado', () => {
    expect(shoppingList([{ name: 'Pegante', have: true }, { name: 'Hilo' }, { name: 'Acuarelas', have: false }]).map(m => m.name)).toEqual(['Acuarelas', 'Hilo'])
  })
})
describe('retoOfWeek', () => {
  it('es igual dentro de la semana y rota entre semanas', () => {
    expect(retoOfWeek('2026-12-07').text).toBe(retoOfWeek('2026-12-13').text)
    expect(retoOfWeek('2026-12-07').week).toBe('2026-12-07')
    expect(retoOfWeek('2026-12-14').text).not.toBe(retoOfWeek('2026-12-07').text)
    expect(RETOS).toContain(retoOfWeek('2027-03-03').text)
  })
})
describe('varios', () => {
  it('estados antiguos', () => { expect(normStatus('En proceso')).toBe('Haciendo'); expect(normStatus('Terminado')).toBe('Listo'); expect(normStatus(undefined)).toBe('Idea') })
  it('paletas de 5 hex', () => { for (const p of PALS) { expect(p.colors).toHaveLength(5); p.colors.forEach(c => expect(isHex(c)).toBe(true)) } })
})
