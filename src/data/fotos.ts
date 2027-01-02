/**
 * Movimiento de fotos entre el registro, el teléfono y la nube.
 * Regla de oro: el texto de una foto solo se cambia por su referencia después
 * de subirla y de haberla vuelto a bajar completa.
 */
import { CAMPOS_FOTO, FOTOS_NUBE, esRef, esTexto, metaDe, nuevaRef, type MetaFoto } from '../logic/fotos'
import { guardarCopia, leerCopia, quitarCopia } from './fotocache'
import { list, uid, update } from './store'
import type { Base, Person } from './types'

export interface Nube {
  subir(ref: string, dataUrl: string, meta: MetaFoto): Promise<void>
  bajar(ref: string): Promise<string>
  marcar(ref: string, meta: MetaFoto): Promise<void>
  borrar(ref: string): Promise<void>
}
type Registro = Base & Record<string, any>
type Tarea = { ref: string; meta?: MetaFoto } // sin meta: borrar

let nube: Nube | null = null
let cols: string[] = []
let yo: Person | null = null
const avisar = new Set<() => void>()
export const alCambiarNube = (l: () => void) => { avisar.add(l); return () => { avisar.delete(l) } }

export function conectarFotos(n: Nube | null, me: Person | null = null, colecciones: string[] = [], activo = FOTOS_NUBE) {
  nube = n; yo = me; cols = colecciones.filter(c => c !== 'devices'); encendido = activo
  if (n) avisar.forEach(l => l())
}
let encendido = FOTOS_NUBE

/* ---------- pendientes de borrar o de cambiar permisos ---------- */
const COLA = 'sp:fotos-cola'
const leerCola = (): Tarea[] => { try { return JSON.parse(localStorage.getItem(COLA) || '[]') } catch { return [] } }
const guardarCola = (c: Tarea[]) => { try { localStorage.setItem(COLA, JSON.stringify(c)) } catch { /* sin espacio */ } }
const encolar = (t: Tarea) => guardarCola([...leerCola().filter(x => x.ref !== t.ref), t])

/** Cambios hechos en este teléfono: se anota lo que haya que borrar o volver a marcar. */
export function notarCambios(col: string, cur: Base[], old: Base[], me: Person) {
  const ahora = new Map(cur.map(i => [i.id, i as Registro]))
  for (const o of old as Registro[]) {
    if (o.by !== me) continue
    const n = ahora.get(o.id)
    // Solo se borra el archivo de `img`: los stickers se copian por referencia en mensajes viejos.
    if (col !== 'stickers' && esRef(o.img) && n?.img !== o.img) encolar({ ref: o.img })
    else if (n && esRef(n.img) && JSON.stringify(metaDe(n)) !== JSON.stringify(metaDe(o))) encolar({ ref: n.img, meta: metaDe(n) })
  }
}

const enUso = (ref: string) => cols.some(c => (list(c) as Registro[]).some(i => CAMPOS_FOTO.some(f => i[f] === ref)))
const noExiste = (e: unknown) => (e as { code?: string }).code === 'storage/object-not-found'

async function hacerCola(n: Nube) {
  for (const t of leerCola()) {
    try {
      if (t.meta) await n.marcar(t.ref, t.meta)
      else if (!enUso(t.ref)) { await n.borrar(t.ref); await quitarCopia(t.ref) }
    } catch (e) { if (!noExiste(e)) continue }
    guardarCola(leerCola().filter(x => !(x.ref === t.ref && JSON.stringify(x.meta) === JSON.stringify(t.meta))))
  }
}

/** Sube una foto y comprueba que se puede bajar completa. Devuelve su referencia. */
export async function subirFoto(dueno: Person, dataUrl: string, meta: MetaFoto): Promise<string> {
  if (!nube) throw new Error('sin nube')
  const ref = nuevaRef(dueno, uid())
  await nube.subir(ref, dataUrl, meta)
  if (await nube.bajar(ref) !== dataUrl) throw new Error('la foto no llegó completa')
  await guardarCopia(ref, dataUrl)
  return ref
}

async function mudar(me: Person) {
  let fallos = 0
  for (const col of cols) for (const { id } of list(col).filter(i => i.by === me)) for (const campo of CAMPOS_FOTO) {
    const item = () => (list(col) as Registro[]).find(i => i.id === id)
    const antes = item()
    if (!antes || !esTexto(antes[campo])) continue
    try {
      const meta = metaDe(antes)
      const ref = await subirFoto(me, antes[campo], meta)
      const luego = item()
      if (luego?.[campo] !== antes[campo]) { encolar({ ref }); continue } // cambió o se borró mientras subía
      update<Registro>(col, id, { [campo]: ref })
      if (JSON.stringify(metaDe(luego!)) !== JSON.stringify(meta)) encolar({ ref, meta: metaDe(luego!) })
    } catch (e) {
      console.error('subir foto', e)
      if (++fallos >= 3) return // sin internet o sin permiso: se reintenta en otra ocasión
    }
  }
}

let andando: Promise<void> | null = null, otra = false
/** Hace lo pendiente: borrados, permisos y (si está encendido) mudar fotos a la nube. */
export function pasada(): Promise<void> {
  if (andando) { otra = true; return andando }
  andando = (async () => {
    do {
      otra = false
      if (!nube || !yo) return
      if (encendido) await mudar(yo)
      await hacerCola(nube)
    } while (otra)
  })().finally(() => { andando = null })
  return andando
}

/** La foto lista para mostrar: del teléfono si ya está, si no de la nube. */
export async function cargarFoto(ref: string): Promise<string | undefined> {
  const local = await leerCopia(ref)
  if (local || !nube) return local
  try {
    const d = await nube.bajar(ref)
    await guardarCopia(ref, d)
    return d
  } catch { return undefined } // aún no sube, sin internet o sin permiso
}

/** Para «Exportar todo»: la copia lleva las fotos dentro. `faltan`: las que no se pudieron traer. */
export async function conFotos(json: string): Promise<{ json: string; faltan: number }> {
  const copia = JSON.parse(json)
  let faltan = 0
  for (const [k, v] of Object.entries(copia.data as Record<string, unknown>)) {
    if (!k.startsWith('c:') || !Array.isArray(v)) continue
    for (const item of v) for (const campo of CAMPOS_FOTO) {
      if (!esRef(item?.[campo])) continue
      const d = await cargarFoto(item[campo])
      if (d) item[campo] = d
      else faltan++
    }
  }
  return { json: JSON.stringify(copia, null, 2), faltan }
}
