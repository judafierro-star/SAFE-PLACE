/**
 * Capa de datos. Hoy guarda en el navegador (localStorage) y avisa a las
 * pantallas por suscripcion. En la Parte 7 se cambia el adaptador por
 * Firestore sin tocar las pantallas: mismas funciones list/get/put/remove/subscribe.
 */
import { useSyncExternalStore } from 'react'
import type { Base, Person, Visibility } from './types'

type Listener = () => void
const PREFIX = 'sp:'
const listeners = new Map<string, Set<Listener>>()
const cache = new Map<string, unknown>()

function read<T>(key: string, fallback: T): T {
  if (cache.has(key)) return cache.get(key) as T
  let v = fallback
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw) v = JSON.parse(raw)
  } catch { /* datos corruptos: se usa el valor por defecto */ }
  cache.set(key, v)
  return v
}

/** Escucha de escrituras locales (la usa la sincronizacion con Firestore). */
type RemoteHook = (key: string, value: unknown, prev: unknown) => void
let remoteHook: RemoteHook | null = null
/** Cambios hechos antes de que la nube esté lista (al abrir la app): se envían al conectar. */
let pending: Map<string, { value: unknown; prev: unknown }> | null = new Map()
export function setRemoteHook(h: RemoteHook | null) {
  remoteHook = h
  if (!h) { pending ??= new Map(); return }
  const queued = pending; pending = null
  queued?.forEach((p, key) => h(key, p.value, p.prev))
}
/** Sin cuenta conectada no hay a quién enviar: no se acumulan cambios. */
export function dropPending() { pending = null }

/** Memoria del navegador llena: se avisa una sola vez por apertura de la app, hasta que lo cierren. */
let full: 'no' | 'avisar' | 'visto' = 'no'
const fullListeners = new Set<Listener>()
const setFull = (v: typeof full) => { full = v; fullListeners.forEach(l => l()) }
export const dismissStorageFull = () => setFull('visto')
export const useStorageFull = () => useSyncExternalStore(l => { fullListeners.add(l); return () => { fullListeners.delete(l) } }, () => full === 'avisar')

function write<T>(key: string, value: T, fromRemote = false) {
  const prev = read<unknown>(key, undefined)
  if (fromRemote && prev !== undefined && JSON.stringify(prev) === JSON.stringify(value)) return // nada nuevo: no redibujar
  cache.set(key, value)
  if (!fromRemote) {
    if (remoteHook) remoteHook(key, value, prev)
    else pending?.set(key, { value, prev: pending.has(key) ? pending.get(key)!.prev : prev })
  }
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)) } catch { if (full === 'no') setFull('avisar') } // sin espacio
  listeners.get(key)?.forEach(l => l())
}

function subscribe(key: string, l: Listener) {
  if (!listeners.has(key)) listeners.set(key, new Set())
  listeners.get(key)!.add(l)
  return () => { listeners.get(key)!.delete(l) }
}

// Otra pestana del mismo navegador cambio algo: refrescar.
window.addEventListener('storage', e => {
  if (!e.key?.startsWith(PREFIX)) return
  const key = e.key.slice(PREFIX.length)
  cache.delete(key)
  listeners.get(key)?.forEach(l => l())
})

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

/** Aplica un valor que llego de la nube, sin devolverlo a la nube. */
export function applyRemote(key: string, value: unknown) { write(key, value, true) }
export function readRaw<T>(key: string, fallback: T): T { return read(key, fallback) }

/* ---------- documentos sueltos (ajustes, perfiles) ---------- */
export function getDoc<T>(key: string, fallback: T): T { return read(key, fallback) }
export function setDoc<T>(key: string, value: T) { write(key, value) }
export function patchDoc<T extends object>(key: string, fallback: T, patch: Partial<T>) {
  write(key, { ...read(key, fallback), ...patch })
}
export function useDoc<T>(key: string, fallback: T): T {
  return useSyncExternalStore(l => subscribe(key, l), () => read(key, fallback))
}

export const subscribeDoc = (key: string, l: () => void) => subscribe(key, l)

/* ---------- colecciones ---------- */
const EMPTY: never[] = []
export function list<T extends Base>(col: string): T[] { return read<T[]>('c:' + col, EMPTY) }

/** Lo que `viewer` puede ver: lo suyo, y del otro solo lo compartido o en conjunto. */
export function visibleTo<T extends Base>(items: T[], viewer: Person | 'm'): T[] {
  if (viewer === 'm') return items
  return items.filter(i => i.by === viewer || i.vis !== 'privado')
}

export function add<T extends Base>(col: string, data: Omit<T, keyof Base>, by: Person, vis: Visibility): T {
  const now = Date.now()
  const item = { ...data, id: uid(), by, vis, ts: now, updated: now } as T
  write('c:' + col, [...list<T>(col), item])
  return item
}

/** Actualiza campos de un registro. Fusiona objetos anidados para no pisar lo del otro. */
export function update<T extends Base>(col: string, id: string, patch: Partial<T>) {
  write('c:' + col, list<T>(col).map(i => (i.id === id ? deepMerge(i, { ...patch, updated: Date.now() }) : i)))
}

/** Solo borra quien lo creó: la nube rechaza el borrado del otro y lo borrado volvería. */
export const canDelete = (item: { by?: Person }, who: Person) => item.by === who

/** «Quién lo ve» solo lo cambia quien lo creó: la nube rechaza el cambio completo si lo hace el otro. */
export const canSetVis = (item: { by?: Person } | undefined, who: Person) => !item || item.by === who

export function remove(col: string, id: string) {
  write('c:' + col, list<Base>(col).filter(i => i.id !== id))
}

export function useList<T extends Base>(col: string): T[] {
  return useSyncExternalStore(l => subscribe('c:' + col, l), () => list<T>(col))
}

function deepMerge<T>(a: T, b: Partial<T>): T {
  const out: any = Array.isArray(a) ? [...(a as any)] : { ...a }
  for (const [k, v] of Object.entries(b)) {
    const cur = out[k]
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && cur && typeof cur === 'object' && !Array.isArray(cur)
      ? deepMerge(cur, v as any) : v
  }
  return out
}

/* ---------- respaldo ---------- */
export function exportAll(): string {
  const data: Record<string, unknown> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!
    if (!k.startsWith(PREFIX)) continue
    try { data[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k)!) } catch { /* marcas sueltas del teléfono (texto, no datos) */ }
  }
  // La huella de una clave corta se puede adivinar: no sale en la copia.
  if (isMap(data.profiles)) data.profiles = Object.fromEntries(Object.entries(data.profiles).map(([k, v]) => {
    if (!isMap(v)) return [k, v]
    const { pinHash: _, ...rest } = v
    return [k, rest]
  }))
  return JSON.stringify({ app: 'safe-place', version: 1, exported: new Date().toISOString(), data }, null, 2)
}

/** Propios de cada teléfono o de la cuenta: una copia nunca los cambia. */
const NOT_IMPORTED = ['session', 'intentos', 'pomo', 'fotos-cola', 'c:devices', 'c:icallinks']
const isMap = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v)
const isItem = (i: any): i is Base => isMap(i) && typeof i.id === 'string' && (i.by === 'j' || i.by === 's')
const newer = (a: Base, b: Base) => (Number(a.updated) || 0) > (Number(b.updated) || 0)

/** Junta registros: conserva todo lo actual, suma lo que falta y, si están en ambos, deja el más reciente. */
function mergeItems(now: Base[], copy: Base[], me?: Person) {
  const byId = new Map(now.map(i => [i.id, i]))
  let n = 0
  for (const c of copy) {
    if (!isItem(c)) continue
    const cur = byId.get(c.id)
    // Con cuenta conectada, la nube no acepta crear a nombre del otro ni cambiarle quién lo ve.
    const allowed = cur ? cur.by === c.by && (!me || c.by === me || c.vis === cur.vis) : !me || c.by === me
    if (allowed && (!cur || newer(c, cur))) { byId.set(c.id, c); n++ }
  }
  return { n, value: [...byId.values()].sort((a, b) => a.ts - b.ts) }
}

/** Junta un documento suelto: gana lo actual; la copia solo llena las entradas que faltan. */
function mergeDoc(key: string, now: unknown, copy: unknown) {
  if (now !== undefined && !(isMap(now) && isMap(copy))) return { n: 0, value: now }
  if (!isMap(copy)) return { n: 1, value: copy }
  const out: Record<string, any> = { ...(now as object | undefined) }
  let n = 0
  for (const [k, v] of Object.entries(copy)) {
    if (!(k in out)) {
      if (key === 'profiles' && isMap(v)) { const { pinHash: _, ...rest } = v; out[k] = rest } // la clave nunca viene de una copia
      else out[k] = v
      n++
    } else if (key === 'checks' && isMap(v) && isMap(out[k])) { // un mismo día: se suman los hábitos que falten
      if (Object.keys(v).some(h => !(h in out[k]))) { out[k] = { ...v, ...out[k] }; n++ }
    }
  }
  return { n, value: out }
}

/**
 * Junta una copia con lo que hay, sin borrar nada aquí ni en la nube. Devuelve cuántos datos entraron.
 * `me`: dueño de la cuenta conectada, si la hay.
 */
export function importAll(json: string, me?: Person): number {
  const parsed = JSON.parse(json)
  if (parsed?.app !== 'safe-place' || !isMap(parsed.data)) throw new Error('Archivo no reconocido')
  let total = 0
  for (const [k, v] of Object.entries(parsed.data)) {
    if (NOT_IMPORTED.includes(k) || v == null) continue
    if (k.startsWith('c:') && !Array.isArray(v)) continue
    const { n, value } = k.startsWith('c:') ? mergeItems(list(k.slice(2)), v as Base[], me) : mergeDoc(k, read<unknown>(k, undefined), v)
    if (n) { write(k, value); total += n }
  }
  return total
}
