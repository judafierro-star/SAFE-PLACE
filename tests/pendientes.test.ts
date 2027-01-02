import { act, createElement, type ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { list, setDoc } from '../src/data/store'
import { DEFAULT_SETTINGS } from '../src/data/settings'
import { pendientesTodo, SECCIONES, seccionesVisibles } from '../src/logic/pendientes'
import { Pendientes } from '../src/screens/vida/Pendientes'
import { Maestro } from '../src/screens/Maestro'
import { getDoc } from '../src/data/store'
import { MiVida } from '../src/screens/vida/MiVida'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
let root: Root, box: HTMLElement
beforeEach(() => { box = document.body.appendChild(document.createElement('div')); root = createRoot(box); seed(); hide([]) })
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })
const show = (C: ComponentType<any>, props: object) => act(() => root.render(createElement(C, props)))
const tap = (text: string) => act(() => [...document.querySelectorAll('button')].find(b => b.textContent!.includes(text))!.click())
const text = () => box.textContent!
const hide = (j: string[]) => setDoc('settings', { ...DEFAULT_SETTINGS, hide: { j, s: [] } })

const base = (id: string, vis = 'compartido', by = 'j') => ({ id, by: by as 'j', vis: vis as 'compartido', ts: 1, updated: 1 })
const tasks = [
  { ...base('t1'), area: 'Trabajo', text: 'Informe vencido', due: '2020-01-01' },
  { ...base('t2'), area: 'Trabajo', text: 'Sin fecha', due: '' },
  { ...base('t3'), area: 'Trabajo', text: 'Ya hecho', due: '2020-01-01', done: true },
  { ...base('t4', 'privado'), area: 'Iglesia', text: 'Secreto iglesia', due: '2099-01-01' },
  { ...base('t5'), area: 'Iglesia', text: 'Ensayo', due: '2098-01-01' },
  { ...base('t6', 'compartido', 's'), area: 'Iglesia', text: 'De la otra persona', due: '' },
]
const projects = [
  { ...base('p1'), name: 'Meta activa', status: 'Activo', due: '2050-01-01' },
  { ...base('p2'), name: 'Meta pausada', status: 'En pausa', due: '' },
  { ...base('p3'), name: 'Meta lista', status: 'Terminado', due: '' },
  { ...base('p4', 'privado'), name: 'Meta secreta', status: 'Activo', due: '' },
]
function seed() { setDoc('c:tasks', tasks); setDoc('c:projects', projects) }
const todo = (viewer: 'j' | 's', secciones = seccionesVisibles()) =>
  pendientesTodo({ tasks, projects, owner: 'j', viewer, secciones }).map(x => x.item.id)

describe('Todo', () => {
  it('trae lo sin terminar: vencido y próximo primero, sin fecha al final', () => {
    expect(todo('j').slice(0, 4)).toEqual(['t1', 'p1', 't5', 't4'])
    expect(todo('j').slice(4).sort()).toEqual(['p2', 'p4', 't2'])
  })
  it('a la otra persona no le da lo privado', () => {
    expect(todo('s').sort()).toEqual(['p1', 'p2', 't1', 't2', 't5'])
  })
  it('respeta las secciones ocultas', () => {
    expect(seccionesVisibles(['Iglesia'])).toEqual(['Trabajo', 'Proyectos'])
    expect(todo('j', ['Iglesia'])).toEqual(['t5', 't4'])
    expect(todo('j', [])).toEqual([])
  })
})

describe('pantalla', () => {
  const j = { who: 'j', owner: 'j' }
  it('todo lo que había en las tres sigue apareciendo en sus pestañas', () => {
    show(Pendientes, j)
    const vistos: string[] = []
    for (const t of SECCIONES) { tap(t); vistos.push(text()) }
    const all = vistos.join()
    for (const x of tasks.filter(t => t.by === 'j')) expect(all).toContain(x.text)
    for (const x of projects) expect(all).toContain(x.name)
    expect(all).not.toContain('De la otra persona')
  })
  it('en modo lectura no muestra lo privado en ninguna pestaña ni deja agregar', () => {
    show(Pendientes, { who: 's', owner: 'j' })
    for (const t of ['Todo', ...SECCIONES]) { tap(t); expect(text()).not.toMatch(/Secreto iglesia|Meta secreta|＋/) }
  })
  it('oculta la pestaña y sus cosas', () => {
    hide(['Iglesia'])
    show(Pendientes, j)
    expect([...box.querySelectorAll('.segmented button')].map(b => b.textContent)).toEqual(['Todo', 'Trabajo', 'Proyectos'])
    expect(text()).not.toContain('Ensayo')
  })
  it('desde Todo abre la hoja de edición y guarda en la misma colección', () => {
    show(Pendientes, j); tap('Ensayo'); tap('Guardar')
    const t = list<any>('tasks').find(x => x.id === 't5')!
    expect([t.area, t.text, t.due, t.vis]).toEqual(['Iglesia', 'Ensayo', '2098-01-01', 'compartido'])
  })
})

describe('Mi vida', () => {
  const casillas = () => [...box.querySelectorAll('.jtile b')].map(b => b.textContent).filter(n => /Pendientes|Trabajo|Iglesia|Proyectos/.test(n!))
  it('una sola casilla, propia y en «Seguir a»', () => {
    show(MiVida, { who: 'j' }); expect(casillas()).toEqual(['Pendientes'])
    show(MiVida, { who: 's' }); expect(casillas()).toEqual(['Pendientes'])
  })
  it('sigue con una oculta; se va con las tres ocultas o con «Pendientes»', () => {
    for (const [h, n] of [[['Trabajo'], 1], [[...SECCIONES], 0], [['Pendientes'], 0]] as const) {
      hide([...h]); show(MiVida, { who: 'j' }); expect(casillas()).toHaveLength(n)
    }
  })
})

describe('Maestro', () => {
  const ocultas = () => getDoc('settings', DEFAULT_SETTINGS).hide.j
  /** El interruptor «Pendientes» del primer perfil (j). */
  const interruptor = () => [...box.querySelectorAll('label')].find(l => l.textContent === 'Pendientes')!.querySelector('input')!
  const tocar = () => act(() => interruptor().click())
  it('muestra un solo interruptor en vez de las tres', () => {
    show(Maestro, {})
    expect([...box.querySelectorAll('label')].filter(l => /^(Trabajo|Iglesia|Proyectos)$/.test(l.textContent!))).toHaveLength(0)
    expect(interruptor().checked).toBe(true); expect(text()).not.toContain('Mostrar todo')
  })
  it('apagar oculta la casilla; encender muestra las tres', () => {
    show(Maestro, {}); tocar(); expect(ocultas()).toEqual(['Pendientes']); expect(interruptor().checked).toBe(false)
    tocar(); expect(ocultas()).toEqual([])
  })
  it('con las tres ocultas se ve apagada y encenderla las borra', () => {
    hide(['Muro', ...SECCIONES]); show(Maestro, {})
    expect(interruptor().checked).toBe(false); tocar(); expect(ocultas()).toEqual(['Muro'])
  })
  it('con una oculta ofrece «Mostrar todo»', () => {
    hide(['Muro', 'Iglesia']); show(Maestro, {})
    expect(interruptor().checked).toBe(true); expect(text()).toContain('Oculto en Pendientes: Iglesia')
    tap('Mostrar todo'); expect(ocultas()).toEqual(['Muro']); expect(text()).not.toContain('Mostrar todo')
  })
})
