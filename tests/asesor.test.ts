import { expect, it } from 'vitest'
import { atiende, huella, lugar, pendiente, respuesta } from '../functions/src/ruta'
import { compute } from '../src/logic/notify'

const T = 'a'.repeat(44), AHORA = Date.UTC(2027, 0, 3)
const v = { ini: '2027-07-10', noc: 30, niv: 0, casa: 'x', st: { a: { id: 'a', p: 'prado', n: 'Museo del Prado', d: '2027-07-12' } }, pe: { q1: { q: '¿Qué día voy?', by: 'j', ts: 2 }, q2: { q: 'ya', by: 's', ts: 1, r: '{}' } } }
const base = () => {
  const sets: any[] = []
  return { sets, doc: (k: string) => ({ get: async () => ({ data: () => (k === 'docs/rutaclave' ? { h: huella(T) } : { v }) }), set: async (x: any, o: any) => { sets.push([k, x, o]) } }) }
}
const req = (method: string, t?: string, body?: any) => ({ method, body, get: () => t && `Bearer ${t}` })

it('sin clave o con otra no deja ver ni escribir', async () => {
  const d = base()
  expect((await atiende(d as any, req('GET')))[0]).toBe(401)
  expect((await atiende(d as any, req('POST', 'b'.repeat(44), {})))[0]).toBe(401)
  expect(d.sets).toEqual([])
})
it('muestra solo lo pendiente y nada de dónde duermen', () => {
  const p = pendiente(v, AHORA)
  expect(p.pedidos.map(x => x.id)).toEqual(['q1'])
  expect(p.revisar).toEqual([{ id: 'prado', nombre: 'Museo del Prado', dia: '2027-07-12' }])
  expect(JSON.stringify(p)).not.toContain('casa')
})
it('guarda la respuesta y descarta lo que no existe', async () => {
  const d = base()
  const [c, r] = await atiende(d as any, req('POST', T, { respuestas: [{ id: 'q1', texto: 'El martes', lugares: [{ nombre: 'X', lat: 40, lng: -3, precio: 5 }, { nombre: 'sin lugar' }] }, { id: 'otro', texto: 'no' }], actualiza: [{ id: 'prado', precio: 15 }, { id: 'fuera', precio: 1 }] }), AHORA)
  expect([c, r]).toEqual([200, { contestados: 1, actualizados: 1 }])
  const [k, x, o] = d.sets[0]
  expect([k, o]).toEqual(['docs/ruta', { merge: true }])
  expect(JSON.parse(x.v.pe.q1.r).lugares).toHaveLength(1)
  expect(Object.keys(x.v).sort()).toEqual(['ac', 'avr', 'pe', 'rv'])
})
it('limpia enlaces raros y números fuera de rango', () => {
  expect(lugar({ nombre: 'X', web: 'javascript:alert(1)', precio: -4, lat: 99, fuentes: ['http://a.b', 'https://a.b'] })).toEqual({ nombre: 'X', precio: 0, lat: 71, fuentes: ['https://a.b'] })
  expect(respuesta({}, null, AHORA).n).toBe(0)
})
it('el aviso del viaje sale una vez, a su hora y para los dos', () => {
  const d: any = { habits: [], events: [], posts: [], checks: {}, names: { j: 'A', s: 'B' }, since: '2024-12-14', ruta: { a: { t: AHORA, ti: 'Salgan', tx: 'ya' } } }
  const n = (a: number, b: number) => compute(d, new Date(AHORA + b), new Date(AHORA + a)).filter(x => x.type === 'viaje').map(x => x.who)
  expect(n(-60e3, 1000)).toEqual(['j', 's'])
  expect(n(1000, 60e3)).toEqual([])
})
