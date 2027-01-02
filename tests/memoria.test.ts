// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { beforeAll, expect, it, vi } from 'vitest'
import { applyRemote, readRaw, setDoc, setRemoteHook } from '../src/data/store'
import { ToastHost, toast } from '../src/ui/kit'

beforeAll(() => { (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true })

it('con la memoria llena avisa una sola vez y no lo tapa otro mensaje', () => {
  const box = document.body.appendChild(document.createElement('div')), root = createRoot(box)
  act(() => root.render(createElement(ToastHost)))
  const aviso = () => box.querySelectorAll('[role=alert]')
  act(() => setDoc('prueba', 1))
  expect(aviso()).toHaveLength(0)

  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('llena', 'QuotaExceededError') })
  const nube = vi.fn()
  setRemoteHook(nube)
  act(() => { setDoc('prueba', 2); toast('Publicado') })
  act(() => { setDoc('prueba', 3); applyRemote('otra', 4) })
  expect(aviso()).toHaveLength(1)
  expect(aviso()[0].textContent).toContain('Más → Cuenta en la nube')
  expect(box.textContent).toContain('Publicado')
  expect(readRaw('prueba', 0)).toBe(3) // en pantalla se sigue viendo
  expect(nube).toHaveBeenLastCalledWith('prueba', 3, 2) // y se sigue enviando a la nube

  act(() => box.querySelector<HTMLButtonElement>('[role=alert] button')!.click())
  act(() => setDoc('prueba', 5))
  expect(aviso()).toHaveLength(0)
  vi.restoreAllMocks(); act(() => root.unmount()); box.remove()
})
