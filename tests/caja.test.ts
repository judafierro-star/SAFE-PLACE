import { expect, it } from 'vitest'
import { ABRE, AVISOS, ENTRA, lee, lugares, MUDA, partes, rango } from '../src/logic/caja'
import { FIN } from '../src/logic/espera'

const caja = (j: object, ...d: number[][]) => { const h = new TextEncoder().encode(JSON.stringify(j)), l = new Uint8Array(4); new DataView(l.buffer).setUint32(0, h.length, true); return Uint8Array.from([...l, ...h, ...d.flat()]) }
it('unlocks the key before showing, and shows before midnight in Colombia', () => {
  expect(ABRE).toBeLessThan(ENTRA); expect(ENTRA).toBeLessThan(FIN)
  expect(new Date(ENTRA).toISOString()).toBe('2026-12-31T04:55:00.000Z')
  expect(AVISOS).toHaveLength(7); expect([...AVISOS].sort((a, b) => a - b)).toEqual(AVISOS)
})
it('reads an upload file and rejects a cut one', () => {
  const u = Uint8Array.from([...new TextEncoder().encode('CAJA'), ...caja({ v: 1, k: 'x', g: [{ c: ['a', 'b'] }], aqui: [['a', 2], ['b', 1]] }, [1, 2], [3])])
  expect([...lee(u).aqui.get('b')!]).toEqual([3])
  expect(() => lee(u.subarray(0, u.length - 1))).toThrow(); expect(() => lee(new Uint8Array(9))).toThrow()
})
it('splits a group into files even when cut in pieces', () => {
  const u = caja([['x.js', 'text/javascript', 2], ['y.webp', 'image/webp', 3]], [1, 2], [3, 4, 5])
  const f = partes([u.subarray(0, 9), u.subarray(9)]); expect(f.map(x => [x.n, ...x.b])).toEqual([['x.js', 1, 2], ['y.webp', 3, 4, 5]])
})
it('answers byte ranges as Safari asks for video', () => {
  expect(rango('bytes=0-1', 10)).toEqual([0, 1]); expect(rango('bytes=4-', 10)).toEqual([4, 9]); expect(rango('bytes=-3', 10)).toEqual([7, 9]); expect(rango('bytes=5-99', 10)).toEqual([5, 9]); expect(rango('bytes=10-', 10)).toBeNull(); expect(rango(null, 10)).toBeNull()
})

it('la tarjeta está en el inicio el primer día y después solo en Más', () => {
  expect(lugares(ENTRA - 1)).toEqual({ inicio: false, mas: false })
  expect(lugares(ENTRA)).toEqual({ inicio: true, mas: true })
  expect(lugares(MUDA)).toEqual({ inicio: false, mas: true })
})
