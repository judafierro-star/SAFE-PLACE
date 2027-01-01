import { act, createElement, type ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { canDelete, list, setDoc } from '../src/data/store'
import { EventSheet } from '../src/screens/agenda/EventSheet'
import { HabitSheet } from '../src/screens/habits/HabitSheet'
import { Biblioteca, Capsulas, Frases, Manada, Momentos, Musica, Ruleta, Salidas, Stickers } from '../src/screens/juntos/modules'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
let root: Root, box: HTMLElement
beforeEach(() => { box = document.body.appendChild(document.createElement('div')); root = createRoot(box) })
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })
const show = (C: ComponentType<any>, props: object) => act(() => root.render(createElement(C, props)))
const buttons = () => [...document.querySelectorAll('button')]
const tap = (text: string) => act(() => buttons().find(b => b.textContent!.includes(text))!.click())
const offersDelete = () => buttons().some(b => /^Borrar/.test(b.textContent!.trim()))
const base = (by: string) => ({ id: 'x', by, vis: 'juntos', ts: 1, updated: 1 })

it('only the author can delete', () => {
  expect(canDelete({ by: 'j' }, 'j')).toBe(true); expect(canDelete({ by: 's' }, 'j')).toBe(false); expect(canDelete({}, 'j')).toBe(false)
})
for (const [by, can] of [['j', true], ['s', false]] as const) {
  const t = can ? 'offers delete to the author' : 'hides delete from the other person, who can still edit'
  it(`event: ${t}`, () => {
    show(EventSheet, { who: 'j', date: '2026-01-01', onClose() {}, ev: { ...base(by), title: 'Prueba', date: '2026-01-01', kind: 'personal', rep: '', warn: 0 } })
    expect(offersDelete()).toBe(can); expect(buttons().some(b => b.textContent === 'Guardar' && !b.disabled)).toBe(true)
  })
  it(`team habit: ${t}`, () => {
    show(HabitSheet, { who: 'j', onClose() {}, habit: { ...base(by), name: 'Prueba', cat: 'fe', pts: 1, days: [0], team: true } })
    expect(offersDelete()).toBe(can); expect(buttons().some(b => b.textContent === 'Guardar' && !b.disabled)).toBe(true)
  })
  const mods: [string, ComponentType<any>, object][] = [
    ['library', Biblioteca, { title: 'Prueba', kind: 'Libro', st: 'Queremos' }], ['outings', Salidas, { title: 'Prueba' }],
    ['songs', Musica, { title: 'Prueba' }], ['quotes', Frases, { text: 'Prueba', said: '' }],
    ['people', Manada, { name: 'Prueba', rel: 'Amigos' }], ['moments', Momentos, { title: 'Prueba', date: '2026-01-01' }],
  ]
  for (const [col, C, data] of mods) it(`${col}: ${t}`, () => {
    setDoc('c:' + col, [{ ...base(by), ...data }])
    show(C, { who: 'j' }); tap('Prueba')
    expect(offersDelete()).toBe(can); expect(buttons().some(b => b.textContent === 'Guardar' && !b.disabled)).toBe(true)
  })
  it(`wheel: ${t}`, () => {
    setDoc('c:wheels', [{ ...base(by), name: 'Prueba', opts: ['a', 'b'] }])
    show(Ruleta, { who: 'j' }); tap('Prueba'); tap('Editar opciones')
    expect(offersDelete()).toBe(can)
  })
  it(`capsule: ${can ? 'offers' : 'hides'} delete`, () => {
    setDoc('c:capsules', [{ ...base(by), title: 'Prueba', text: '', openOn: '2026-01-01' }])
    show(Capsulas, { who: 'j' }); tap('Prueba')
    expect(offersDelete()).toBe(can)
  })
  it(`sticker: long press ${can ? 'deletes' : 'does nothing'}`, () => {
    vi.stubGlobal('confirm', () => true)
    setDoc('c:stickers', [{ ...base(by), img: 'data:,' }])
    show(Stickers, { who: 'j' })
    act(() => { document.querySelector('.stickerboard img')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })) })
    expect(list('stickers')).toHaveLength(can ? 0 : 1)
  })
}
