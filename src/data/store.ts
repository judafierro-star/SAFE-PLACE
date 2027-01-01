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

function write<T>(key: string, value: T, fromRemote = false) {
  const prev = read<unknown>(key, undefined)
  if (fromRemote && prev !== undefined && JSON.stringify(prev) === JSON.stringify(value)) return // nada nuevo: no redibujar
  cache.set(key, value)
  if (!fromRemote) {
    if (remoteHook) remoteHook(key, value, prev)
    else pending?.set(key, { value, prev: pending.has(key) ? pending.get(key)!.prev : prev })
  }
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)) } catch { /* sin espacio */ }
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
    if (k.startsWith(PREFIX)) data[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k)!)
  }
  return JSON.stringify({ app: 'safe-place', version: 1, exported: new Date().toISOString(), data }, null, 2)
}

export function importAll(json: string): number {
  const parsed = JSON.parse(json)
  if (parsed?.app !== 'safe-place' || typeof parsed.data !== 'object') throw new Error('Archivo no reconocido')
  let n = 0
  for (const [k, v] of Object.entries(parsed.data)) { write(k, v); n++ }
  return n
}
