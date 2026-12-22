import { expect, it, vi } from 'vitest'
import { applyRemote, getDoc, setDoc, setRemoteHook } from '../src/data/store'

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
