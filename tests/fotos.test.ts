// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { list } from '../src/data/store'
import { PHOTO_LIMIT, PHOTO_TOO_BIG, PHOTO_UNREADABLE, shrinkImage } from '../src/logic/posts'
import { Stickers } from '../src/screens/juntos/modules'
import { ToastHost } from '../src/ui/kit'

beforeAll(() => { (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true })

// jsdom no dibuja: imagen y lienzo falsos. El peso depende de los píxeles, la calidad y lo "difícil" de la foto.
let size = { width: 4000, height: 3000 }, broken = false, weight = 1
let calls: { w: number; h: number; q: number }[] = []
beforeEach(() => {
  size = { width: 4000, height: 3000 }; broken = false; weight = 1; calls = []
  URL.createObjectURL = () => 'blob:falsa'; URL.revokeObjectURL = () => {}
  vi.stubGlobal('Image', class {
    onload = () => {}; onerror = () => {}; width = size.width; height = size.height
    set src(_: string) { queueMicrotask(() => (broken ? this.onerror() : this.onload())) }
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: () => {} } as any)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (this: HTMLCanvasElement, _t?: string, q?: any) {
    calls.push({ w: this.width, h: this.height, q })
    return 'data:image/jpeg;base64,' + 'A'.repeat(Math.round(this.width * this.height * q * weight))
  })
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })
const file = new File(['x'], 'foto.jpg', { type: 'image/jpeg' })

it('una foto normal queda igual que antes: un solo intento con las medidas y calidad pedidas', async () => {
  weight = 0.2
  const out = await shrinkImage(file)
  expect(calls).toEqual([{ w: 1280, h: 960, q: 0.82 }])
  expect(out.length).toBeLessThan(PHOTO_LIMIT)
})

it('una foto pesada se achica hasta caber', async () => {
  weight = 3
  const out = await shrinkImage(file)
  expect(calls.length).toBeGreaterThan(1)
  expect(out.length).toBeLessThanOrEqual(PHOTO_LIMIT)
  expect(new Blob([JSON.stringify({ img: out })]).size).toBeLessThan(1_048_576)
})

it('respeta un tope menor (foto de perfil)', async () => {
  expect((await shrinkImage(file, 320, 0.8, 30_000)).length).toBeLessThanOrEqual(30_000)
})

it('avisa si no cabe o no se puede leer', async () => {
  weight = 100
  await expect(shrinkImage(file)).rejects.toThrow(PHOTO_TOO_BIG)
  broken = true
  await expect(shrinkImage(file)).rejects.toThrow(PHOTO_UNREADABLE)
})

it('en pantalla muestra el aviso y no guarda nada', async () => {
  const box = document.body.appendChild(document.createElement('div')), root = createRoot(box)
  act(() => root.render(createElement('div', null, createElement(ToastHost), createElement(Stickers, { who: 'j' } as any))))
  const input = box.querySelector<HTMLInputElement>('input[type=file]')!
  Object.defineProperty(input, 'files', { value: [file] })
  for (const [isBroken, msg] of [[true, PHOTO_UNREADABLE], [false, PHOTO_TOO_BIG]] as const) {
    broken = isBroken; weight = 100
    await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 20)) })
    expect(box.textContent).toContain(msg)
    expect(list('stickers')).toHaveLength(0)
  }
  act(() => root.unmount()); box.remove()
})
