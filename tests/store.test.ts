import { expect, it, vi } from 'vitest'
import { applyRemote, exportAll, getDoc, importAll, list, setDoc, setRemoteHook } from '../src/data/store'

it('sends to the cloud what changed before connecting, once per key', () => {
  localStorage.setItem('sp:checks', JSON.stringify({ a: 1 }))
  setDoc('checks', { a: 1, b: 1 })
  setDoc('checks', { a: 1, b: 2 })
  const hook = vi.fn()
  setRemoteHook(hook)
  expect(hook.mock.calls).toEqual([['checks', { a: 1, b: 2 }, { a: 1 }]])
})
it('ignores identical data coming from the cloud and never sends it back', () => {
  const hook = vi.fn(); setRemoteHook(hook)
  const before = getDoc('checks', {})
  applyRemote('checks', { a: 1, b: 2 })
  expect(getDoc('checks', {})).toBe(before)
  applyRemote('checks', { a: 1, b: 3 })
  expect(getDoc('checks', {})).toEqual({ a: 1, b: 3 })
  expect(hook).not.toHaveBeenCalled()
})

const copy = (data: Record<string, unknown>) => JSON.stringify({ app: 'safe-place', version: 1, data })
it('importing only fills gaps in loose documents and never touches PINs or the session', () => {
  setRemoteHook(null)
  setDoc('session', 'j')
  setDoc('profiles', { j: { name: 'Uno' }, s: { name: 'Dos', pinHash: 'actual' } })
  setDoc('checks', { d1_j: { a: 0 } }); setDoc('moods', { d1_j: { v: 5 } })
  importAll(copy({
    session: 's', profiles: { j: { name: 'X', pinHash: 'copia' }, s: { name: 'Y', pinHash: 'copia' }, m: { name: 'Z', pinHash: 'copia' } },
    checks: { d1_j: { a: 1, b: 1 }, d0_j: { a: 1 } }, moods: { d1_j: { v: 1, note: 'copia' }, d0_j: { v: 2 } }, penalties: { w: 'helado' },
  }))
  expect(getDoc('session', null)).toBe('j')
  expect(getDoc('profiles', {})).toEqual({ j: { name: 'Uno' }, s: { name: 'Dos', pinHash: 'actual' }, m: { name: 'Z' } })
  expect(getDoc('checks', {})).toEqual({ d1_j: { a: 0, b: 1 }, d0_j: { a: 1 } })
  expect(getDoc('moods', {})).toEqual({ d1_j: { v: 5 }, d0_j: { v: 2 } })
  expect(getDoc('penalties', {})).toEqual({ w: 'helado' })
})
it('a copy imported into an empty phone restores both people, and importing twice adds nothing', () => {
  const c = copy({ 'c:songs': [{ id: '1', by: 'j', vis: 'juntos', ts: 1, updated: 1 }, { id: '2', by: 's', vis: 'juntos', ts: 2, updated: 1 }, null, {}], 'c:tx': 'mal' })
  expect(importAll(c)).toBe(2); expect(importAll(c)).toBe(0)
  expect(list('songs').map(i => i.id)).toEqual(['1', '2'])
  expect(() => importAll('{"app":"otra"}')).toThrow('Archivo no reconocido')
})
it('exporting skips plain-text phone marks instead of failing', () => {
  localStorage.setItem('sp:celebrated', '2027-01-01')
  const { data } = JSON.parse(exportAll())
  expect(data).not.toHaveProperty('celebrated'); expect(data['c:songs']).toHaveLength(2)
})
