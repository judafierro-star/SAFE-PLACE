/**
 * Un paquete de archivos cifrado que se baja antes y se abre a su hora. El contenido vive solo en Firestore
 * (giftpics/caja_*): los pedazos van cifrados y se pueden bajar antes; la clave solo se deja leer desde su `openAt`.
 * Va por REST y no por el SDK para no llenar la copia local de Firestore.
 */
import { onAuthStateChanged } from 'firebase/auth'
import { ABRE, AVISOS, bytesDe, lee, partes, type Grupo, type Indice } from '../logic/caja'
import { auth } from './app'
import { firebaseConfig } from './config'

const BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/`
const CRUDO = 'caja-cruda', LISTO = 'caja'
const ref = (id: string) => `/caja/_/${id}`
type Campos = Record<string, { stringValue?: string; bytesValue?: string; timestampValue?: string }>

export const sesion = () => new Promise<string | null>(r => { const off = onAuthStateChanged(auth, u => { queueMicrotask(() => off()); r(u?.uid ?? null) }) })
async function pide(ruta: string, init: RequestInit = {}) {
  const t = await auth.currentUser?.getIdToken()
  if (!t) throw new Error('sin sesión')
  return fetch(BASE + ruta, { signal: AbortSignal.timeout(90e3), ...init, headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' } })
}
async function trae(id: string, mask = ''): Promise<Campos | null> {
  const r = await pide(`giftpics/caja_${id}${mask}`)
  if (r.status === 404 || r.status === 403) return null
  if (!r.ok) throw new Error('nube ' + r.status)
  return (await r.json()).fields as Campos
}
async function pon(ruta: string, fields: object) {
  for (let i = 0; ; i++) {
    const r = await pide(ruta, { method: 'PATCH', body: JSON.stringify({ fields }) }).catch(() => null)
    if (r?.ok) return
    if (i > 4 || (r && r.status < 500 && r.status !== 429)) throw new Error('no subió (' + (r?.status ?? 'sin internet') + ')')
    await new Promise(f => setTimeout(f, 800 * 2 ** i))
  }
}
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s) }
async function varios<T>(l: T[], n: number, f: (x: T) => Promise<void>) { const c = [...l]; await Promise.all(Array.from({ length: n }, async () => { for (let x = c.shift(); x !== undefined; x = c.shift()) await f(x) })) }

/** Índice guardado en el celular, para poder abrir sin internet. */
export async function indice(): Promise<Indice | null> {
  const c = await caches.open(LISTO)
  try {
    const f = await trae('indice')
    if (f?.d?.stringValue) { await c.put(ref('indice'), new Response(f.d.stringValue)); return JSON.parse(f.d.stringValue) }
  } catch { /* sin internet: el guardado */ }
  return (await c.match(ref('indice')))?.json() ?? null
}
async function clave(): Promise<CryptoKey | null> {
  const c = await caches.open(LISTO)
  let k = await (await c.match(ref('clave')))?.text()
  if (!k) { k = await trae('clave').then(f => f?.d?.stringValue, () => undefined); if (k) await c.put(ref('clave'), new Response(k)) }
  return k ? crypto.subtle.importKey('raw', bytesDe(k), 'AES-GCM', false, ['decrypt']) : null
}
const abierto = async (c: Cache, g: Grupo) => !!(await c.match(ref('g-' + g.c.join('').slice(0, 48))))

/** Baja lo que falte y, si ya hay clave, lo abre. Avisa el avance de lo indispensable (los videos llegan de últimos). */
export async function prepara(ix: Indice, avance: (hecho: number, total: number, listo: boolean) => void): Promise<boolean> {
  const crudo = await caches.open(CRUDO), listo = await caches.open(LISTO)
  const urg = ix.g.filter(g => !g.l), tot = urg.length
  let k = await clave(), n = 0
  const baja = async (id: string) => {
    const g = await crudo.match(ref(id)); if (g) return new Uint8Array(await g.arrayBuffer())
    for (let i = 0; ; i++) {
      const f = await trae(id).catch(() => null)
      if (f?.b?.bytesValue) { const u = bytesDe(f.b.bytesValue); await crudo.put(ref(id), new Response(u as BodyInit)); return u }
      if (i > 5) throw new Error('falta un pedazo')
      await new Promise(r => setTimeout(r, 700 * 2 ** i))
    }
  }
  const uno = async (g: Grupo) => {
    if (!await abierto(listo, g)) {
      const p: Uint8Array[] = []; for (const id of g.c) p.push(await baja(id))
      k ??= await clave()
      if (k) {
        const cl = await Promise.all(p.map(async u => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, k!, u.slice(12)))))
        for (const f of partes(cl)) await listo.put('/caja/' + f.n, new Response(f.b as BodyInit, { headers: { 'Content-Type': f.t, 'Content-Length': String(f.b.length) } }))
        await listo.put(ref('g-' + g.c.join('').slice(0, 48)), new Response('1'))
        for (const id of g.c) await crudo.delete(ref(id))
      }
    }
    if (!g.l) avance(++n, tot, false)
  }
  await varios(urg, 4, uno)
  const ok = (await Promise.all(urg.map(g => abierto(listo, g)))).every(Boolean)
  avance(n, tot, ok)
  varios(ix.g.filter(g => g.l), 2, uno).catch(() => {})
  return ok
}
/** El iframe solo sirve si el service worker nuevo ya controla la página. */
export async function atiende() {
  for (let i = 0; i < 20; i++) {
    const r = await fetch('/caja/_/ok').catch(() => null)
    if (r?.headers.get('x-caja') === '1') return true
    await navigator.serviceWorker?.getRegistration().then(g => g?.update()).catch(() => {})
    await new Promise(f => setTimeout(f, 500))
  }
  return false
}

/** Quien prepara: sube los archivos, después la clave con su hora, y de último el índice y los avisos. */
export async function sube(files: File[], avance: (hecho: number, total: number) => void) {
  const L = await Promise.all(files.map(async f => lee(new Uint8Array(await f.arrayBuffer()))))
  const c = L.reduce((a, b) => (b.v > a.v ? b : a)), hay = new Map(L.flatMap(x => [...x.aqui])), todos = c.g.flatMap(g => g.c)
  const nuevos: string[] = [], faltan: string[] = []; let n = 0
  await varios(todos, 6, async id => { if (!await trae(id, '?mask.fieldPaths=openAt')) (hay.has(id) ? nuevos : faltan).push(id); else avance(++n, todos.length) })
  const ya = { timestampValue: new Date(Date.now() - 3600e3).toISOString() }
  await varios(nuevos, 3, async id => { await pon('giftpics/caja_' + id, { openAt: ya, b: { bytesValue: b64(hay.get(id)!) } }); avance(++n, todos.length) })
  if (faltan.length) throw new Error('falta escoger los otros archivos')
  await pon('giftpics/caja_clave', { openAt: { timestampValue: new Date(ABRE).toISOString() }, d: { stringValue: c.k } })
  await pon('giftpics/caja_indice', { openAt: ya, d: { stringValue: JSON.stringify({ v: c.v, g: c.g }) } })
  // A esas horas la función manda el aviso «Hay algo para ti»
  const num = (integerValue: number) => ({ integerValue: String(integerValue) }), s = (stringValue: string) => ({ stringValue })
  await pon('gift/_meta', { openAt: { timestampValue: new Date(AVISOS[0]).toISOString() }, data: { mapValue: { fields: { off: num(-5), cards: { arrayValue: { values: AVISOS.map((t, i) => ({ mapValue: { fields: { id: s('caja' + i), at: num(t), ch: s(''), icon: s('🎁'), hint: s('') } } })) } } } } } })
  return c.v
}
