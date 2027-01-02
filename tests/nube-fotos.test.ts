import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { add, exportAll, list, remove, update } from '../src/data/store'
import { ESPERA_BORRADO, conFotos, conectarFotos, notarCambios, pasada, recuperarFotos, reintentarFallidas, type Nube } from '../src/data/fotos'
import { FOTOS_NUBE, esRef, metaDe } from '../src/logic/fotos'

const FOTO = 'data:image/jpeg;base64,QUJD'
type P = { id: string; img?: string; sticker?: string; until?: string }
let archivos: Map<string, { d: string; vis: string; abre: string }>
let nube: Nube
const post = (id: string) => list<any>('posts').find(p => p.id === id) as P
const nuevo = (extra: object = {}, by: 'j' | 's' = 'j') => add<any>('posts', { img: FOTO, ...extra }, by, 'compartido')

beforeEach(() => {
  localStorage.clear()
  for (const p of list<any>('posts')) remove('posts', p.id)
  archivos = new Map()
  nube = {
    subir: async (ref, d, m) => { archivos.set(ref, { d, ...m }) },
    bajar: async ref => { const a = archivos.get(ref); if (!a) throw new Error('no está'); return a.d },
    marcar: async (ref, m) => { Object.assign(archivos.get(ref)!, m) },
    borrar: async ref => { archivos.delete(ref) },
    cambiar: async () => true,
  }
  conectarFotos(nube, 'j', ['posts', 'stickers'], true)
})

describe('fotos en la nube', () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })

  it('llega apagado en la primera publicación', () => { expect(FOTOS_NUBE).toBe(false) })

  it('apagado no mueve nada', async () => {
    conectarFotos(nube, 'j', ['posts'], false)
    const p = nuevo(); await pasada()
    expect(post(p.id).img).toBe(FOTO)
  })

  it('muda solo lo propio, dejando la referencia', async () => {
    const mio = nuevo(), suyo = nuevo({}, 's')
    await pasada()
    expect(esRef(post(mio.id).img)).toBe(true)
    expect(archivos.get(post(mio.id).img!)).toEqual({ d: FOTO, vis: 'compartido', abre: '0' })
    expect(post(suyo.id).img).toBe(FOTO)
  })

  it('si la subida falla o llega incompleta, la foto se queda como estaba', async () => {
    const p = nuevo()
    nube.subir = async () => { throw new Error('sin internet') }
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await pasada()
    expect(post(p.id).img).toBe(FOTO)
    reintentarFallidas()
    nube.subir = async () => {}; nube.bajar = async () => 'data:image/jpeg;base64,QQ=='
    await pasada()
    expect(post(p.id).img).toBe(FOTO)
  })

  it('no pisa una foto cambiada mientras subía', async () => {
    const p = nuevo()
    const otra = 'data:image/jpeg;base64,REVG'
    const subir = nube.subir
    nube.subir = async (...a) => { nube.subir = subir; update<any>('posts', p.id, { img: otra }); await subir(...a) }
    await pasada()
    expect(post(p.id).img).toBe(otra)
    expect(archivos.size).toBe(0) // el archivo sobrante se borra
  })

  it('borrar la publicación borra el archivo; un sticker no', async () => {
    const p = nuevo({ sticker: FOTO })
    await pasada()
    const antes = list<any>('posts')
    const { img, sticker } = post(p.id)
    remove('posts', p.id)
    notarCambios('posts', list('posts'), antes, 'j')
    await pasada()
    expect(archivos.has(img!)).toBe(true) // todavía no: pasa un mes
    vi.useFakeTimers({ now: Date.now() + ESPERA_BORRADO + 1000, toFake: ['Date'] })
    await pasada()
    expect(archivos.has(img!)).toBe(false)
    expect(archivos.has(sticker!)).toBe(true)
  })

  it('cambiar quién la ve actualiza el permiso del archivo', async () => {
    const p = nuevo()
    await pasada()
    const antes = list<any>('posts')
    update<any>('posts', p.id, { vis: 'privado' })
    notarCambios('posts', list('posts'), antes, 'j')
    await pasada()
    expect(archivos.get(post(p.id).img!)!.vis).toBe('privado')
  })

  it('si en la nube el registro ya cambió, no lo pisa', async () => {
    const p = nuevo()
    nube.cambiar = async () => false
    await pasada()
    expect(post(p.id).img).toBe(FOTO)
    expect(archivos.size).toBe(0)
  })

  it('una cápsula también queda sellada', () => {
    const m = metaDe({ id: 'a', by: 'j', vis: 'juntos', ts: 0, updated: 0, openOn: '2027-03-01' })
    expect(m.abre).toBe(String(Date.UTC(2027, 2, 1, 5)))
  })

  it('importar recupera una foto cuyo archivo se perdió', async () => {
    const p = nuevo()
    const copia = exportAll()
    await pasada()
    archivos.clear()
    nube.bajar = async () => { throw { code: 'storage/object-not-found' } }
    expect(await recuperarFotos(copia)).toBe(1)
    expect(post(p.id).img).toBe(FOTO)
  })

  it('una sorpresa queda sellada hasta la medianoche de Colombia', () => {
    const m = metaDe({ id: 'a', by: 'j', vis: 'compartido', ts: 0, updated: 0, until: '2027-03-01' })
    expect(m.abre).toBe(String(Date.UTC(2027, 2, 1, 5)))
  })

  it('exportar mete las fotos dentro de la copia', async () => {
    const p = nuevo(), q = nuevo()
    await pasada()
    archivos.delete(post(q.id).img!)
    const { json } = await conFotos(exportAll())
    const items = JSON.parse(json).data['c:posts']
    expect(items.find((i: P) => i.id === p.id).img).toBe(FOTO)
    expect(json).not.toContain('fotos-cola":[')
  })
})
