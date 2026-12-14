/**
 * Sincronizacion con Firestore.
 * - docs/{key}: documentos compartidos (se fusionan por clave de primer nivel).
 * - items/{col}~{id}: cada registro de una coleccion, con by y vis para las reglas.
 * Lo local (localStorage) sigue siendo la fuente inmediata; Firestore replica.
 */
import { collection, deleteDoc, doc, initializeFirestore, memoryLocalCache, onSnapshot, persistentLocalCache, query, setDoc, where, type Firestore } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { applyRemote, readRaw, setRemoteHook } from '../data/store'
import type { Base, Person } from '../data/types'
import { auth, fbApp } from './app'

export const UIDS: Record<string, Person> = {
  ifIxg50o4aMvbx2t22sFUEW0cVT2: 'j',
  '9qMWj6I6iIU2mjA23A9OsdzqiYd2': 's',
}
export const SYNC_DOCS = ['profiles', 'settings', 'checks', 'moods', 'penalties', 'countdown', 'tree', 'retos']
export const COLS = ['habits', 'events', 'posts', 'goals', 'moodnotes', 'library', 'outings', 'songs', 'quotes', 'capsules', 'wheels', 'water', 'people', 'stickers', 'moments', 'accounts', 'tx', 'budgets', 'debts', 'savings', 'courses', 'grades', 'unitasks', 'prayers', 'devos', 'crafts', 'pins', 'materials', 'palettes', 'health', 'projects', 'friends', 'tasks', 'matches', 'reviews', 'devices']

let db: Firestore | null = null
let stops: (() => void)[] = []
let status: 'off' | 'on' | 'error' = 'off'
let lastError = ''
export const syncError = () => lastError
let current: Person | null = null
const statusListeners = new Set<() => void>()
const setStatus = (s: typeof status) => { status = s; if (s === 'on') lastError = ''; statusListeners.forEach(l => l()) }
export const syncStatus = () => status
export const onSyncStatus = (l: () => void) => { statusListeners.add(l); return () => { statusListeners.delete(l) } }

const clean = (v: unknown) => JSON.parse(JSON.stringify(v ?? null))
const itemId = (col: string, id: string) => `${col}~${id}`

function start(me: Person) {
  if (!db) {
    try { db = initializeFirestore(fbApp, { localCache: persistentLocalCache(), ignoreUndefinedProperties: true }) }
    catch { db = initializeFirestore(fbApp, { localCache: memoryLocalCache(), ignoreUndefinedProperties: true }) }
  }
  const d = db
  current = me
  const fail = (where: string) => (e: unknown) => {
    console.error(where, e)
    lastError = `${where}: ${(e as { code?: string }).code ?? (e as Error).message ?? e}`
    setStatus('error')
  }

  // Local -> nube
  setRemoteHook((key, value, prev) => {
    if (SYNC_DOCS.includes(key)) {
      const cur = (value ?? {}) as Record<string, unknown>, old = (prev ?? {}) as Record<string, unknown>
      const changed: Record<string, unknown> = {}
      for (const k of Object.keys(cur)) if (JSON.stringify(cur[k]) !== JSON.stringify(old[k])) changed[k] = clean(cur[k])
      if (Object.keys(changed).length) setDoc(doc(d, 'docs', key), { v: changed }, { merge: true }).catch(fail(`guardar ${key}`))
    } else if (key.startsWith('c:')) {
      const col = key.slice(2)
      const cur = (value ?? []) as Base[], old = (prev ?? []) as Base[]
      const oldMap = new Map(old.map(i => [i.id, i]))
      for (const i of cur) {
        const o = oldMap.get(i.id); oldMap.delete(i.id)
        if (o && JSON.stringify(o) === JSON.stringify(i)) continue
        if (i.by !== me && i.vis === 'privado') continue
        setDoc(doc(d, 'items', itemId(col, i.id)), { col, by: i.by, vis: i.vis, data: clean(i) }).catch(fail(`guardar ${col}`))
      }
      for (const o of oldMap.values()) if (o.by === me) deleteDoc(doc(d, 'items', itemId(col, o.id))).catch(fail(`borrar ${col}`))
    }
  })

  // Nube -> local: documentos
  for (const key of SYNC_DOCS) {
    let first = true
    stops.push(onSnapshot(doc(d, 'docs', key), snap => {
      const remote = (snap.data()?.v ?? {}) as Record<string, unknown>
      const local = readRaw<Record<string, unknown> | null>(key, null) ?? {}
      if (first) {
        first = false
        const missing: Record<string, unknown> = {}
        for (const k of Object.keys(local)) if (!(k in remote)) missing[k] = clean(local[k])
        if (Object.keys(missing).length) setDoc(doc(d, 'docs', key), { v: missing }, { merge: true }).catch(fail(`subir ${key}`))
        applyRemote(key, { ...local, ...remote })
      } else applyRemote(key, { ...local, ...remote })
      setStatus('on')
    }, fail(`leer ${key}`)))
  }

  // Nube -> local: colecciones (lo compartido + lo mio)
  const remote = new Map<string, Map<string, Base>>()
  const parts = { shared: new Map<string, Base & { _c: string }>(), mine: new Map<string, Base & { _c: string }>() }
  let ready = { shared: false, mine: false }, uploaded = false
  const rebuild = () => {
    if (!ready.shared || !ready.mine) return
    remote.clear()
    for (const m of [parts.shared, parts.mine]) for (const [, it] of m) {
      if (!remote.has(it._c)) remote.set(it._c, new Map())
      const { _c, ...rest } = it; remote.get(_c)!.set(rest.id, rest as Base)
    }
    if (!uploaded) {
      uploaded = true
      for (const col of COLS) for (const i of readRaw<Base[]>('c:' + col, [])) {
        if (i.by === me && !remote.get(col)?.has(i.id)) {
          setDoc(doc(d, 'items', itemId(col, i.id)), { col, by: i.by, vis: i.vis, data: clean(i) }).catch(fail(`guardar ${col}`))
          if (!remote.has(col)) remote.set(col, new Map())
          remote.get(col)!.set(i.id, i)
        }
      }
    }
    for (const col of new Set([...COLS, ...remote.keys()])) applyRemote('c:' + col, [...(remote.get(col)?.values() ?? [])].sort((a, b) => a.ts - b.ts))
  }
  const listen = (which: 'shared' | 'mine', q: ReturnType<typeof query>) => stops.push(onSnapshot(q, snap => {
    parts[which].clear()
    snap.forEach(s => { const x = s.data() as { col: string; data: Base }; parts[which].set(s.id, { ...x.data, _c: x.col }) })
    ready[which] = true; rebuild(); setStatus('on')
  }, fail(`leer ${which === 'shared' ? 'compartido' : 'lo mío'}`)))
  listen('shared', query(collection(d, 'items'), where('vis', 'in', ['compartido', 'juntos'])))
  listen('mine', query(collection(d, 'items'), where('by', '==', me)))
}

function stop() { stops.forEach(s => s()); stops = []; setRemoteHook(null); setStatus('off') }

/** Vuelve a conectar (botón Reintentar). */
export function restartSync() { stop(); if (current) start(current) }

export function initSync() {
  onAuthStateChanged(auth, u => {
    stop()
    const me = u ? UIDS[u.uid] : undefined
    if (me) start(me)
  })
}
