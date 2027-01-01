// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { list, setDoc } from '../src/data/store'
import { today } from '../src/logic/dates'
import { carinoStreak, markSeen, preguntaHoy, unseenCount, type Post } from '../src/logic/posts'
import { Nosotros } from '../src/screens/nosotros/Nosotros'

const tz = process.env.TZ
let root: Root, box: HTMLDivElement
beforeAll(() => { process.env.TZ = 'America/Bogota'; (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true })
afterAll(() => { process.env.TZ = tz })
// 8 p. m. en Colombia: en hora UTC ya es el día siguiente.
const NOW = '2027-03-10T20:00:00-05:00'
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(NOW)); box = document.body.appendChild(document.createElement('div')); root = createRoot(box) })
afterEach(() => { act(() => root.unmount()); box.remove(); vi.useRealTimers(); setDoc('c:posts', []) })

const post = (x: Partial<Post>): Post => ({ id: 'p', by: 's', vis: 'compartido', ts: Date.now(), updated: Date.now(), kind: 'mensaje', text: '', rx: {}, replies: [], seen: {}, ...x })
const secreta = (x: Partial<Post> = {}) => post({ id: 'x', text: 'TEXTO-SECRETO', img: 'data:image/png;base64,FOTO', sticker: '🦄', place: 'LUGAR-SECRETO', until: '2027-03-11', ...x })
const show = (posts: Post[]) => { setDoc('c:posts', posts); act(() => root.render(createElement(Nosotros, { who: 'j' }))) }
const click = (label: string) => act(() => { [...box.querySelectorAll('button')].find(b => b.textContent!.includes(label))!.click() })
const noRevela = () => { for (const s of ['TEXTO-SECRETO', 'FOTO', '🦄', 'LUGAR-SECRETO']) expect(box.innerHTML).not.toContain(s) }

it('a las 8 p. m. la fecha sigue siendo la de hoy', () => {
  expect(today()).toBe('2027-03-10')
  expect(carinoStreak([post({ by: 'j' }), post({ by: 's' })])).toBe(1)
  show([post({ by: 'j', text: `❓ ${preguntaHoy()}\nsí` })])
  expect(box.textContent).toContain('Ya respondiste hoy')
})

it('antes de la fecha se ve el sobre cerrado, sin contenido ni lectura', () => {
  show([secreta()])
  expect(box.textContent).toContain('Sorpresa sellada')
  expect(box.querySelector<HTMLButtonElement>('.envelope')!.disabled).toBe(true)
  noRevela()
  for (const f of ['Fotos', 'Mensajes', 'Retos']) { click(f); expect(box.querySelector('.envelope')).toBeNull() }
  click('Sorpresas'); expect(box.querySelector('.envelope')).not.toBeNull(); noRevela()
  click('Recuerdos'); noRevela()
  markSeen('j')
  expect(list<Post>('posts')[0].seen).toEqual({})
  expect(list<Post>('posts')[0].opened).toBeUndefined()
  expect(unseenCount(list<Post>('posts'), 'j')).toBe(0)
  click('Muro'); click('Todo')
})

it('una sorpresa abierta cuya fecha se movió al futuro vuelve a cerrarse', () => {
  show([secreta({ opened: true })])
  expect(box.querySelector('.envelope')).not.toBeNull()
  noRevela()
})

it('en la fecha se puede abrir y entonces muestra el contenido', () => {
  vi.setSystemTime(new Date('2027-03-11T08:00:00-05:00'))
  show([secreta({ img: undefined, sticker: undefined })])
  noRevela()
  expect(unseenCount(list<Post>('posts'), 'j')).toBe(1)
  expect(list<Post>('posts')[0].seen).toEqual({})
  click('Toca para abrirla')
  expect(box.textContent).toContain('TEXTO-SECRETO')
  expect(unseenCount(list<Post>('posts'), 'j')).toBe(0)
})
