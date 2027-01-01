/**
 * Papeles de Nuestra ruta entre los dos teléfonos. Todo llega ya cifrado desde public/ruta/papeles.js: aquí no pasa ni la clave ni nada legible.
 * docs/papeles: { clave, d: { id: { m, f, n, ts } }, r } y docs/papel<letras>: trozos del archivo (un documento admite 1 MB).
 */
import { Bytes, deleteDoc, deleteField, doc, getDoc, onSnapshot, runTransaction, setDoc } from 'firebase/firestore'
import { cloudWho } from './gift'
import { cloudDb } from './sync'

const TROZO = 900_000
const db = () => { const d = cloudDb(); if (!d || !cloudWho()) throw new Error('sin cuenta'); return d }
const indice = () => doc(db(), 'docs', 'papeles')
const trozo = (f: string, i: number) => doc(db(), 'docs', `papel${f}${String.fromCharCode(97 + i)}`)
// Lo que llega viene de otra ventana (el marco): se copia a objetos de esta, o Firestore lo rechaza.
const propio = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
const letras = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), x => String.fromCharCode(97 + x % 26)).join('')

export type Indice = { clave?: unknown; d?: Record<string, { m: unknown; f: string; n: number; ts: number }>; r?: number }

export const papeles = {
  hay: () => !!cloudDb() && !!cloudWho(),
  /** Avisa con el índice. `firme` es true cuando lo confirmó el servidor. */
  escucha: (f: (i: Indice, firme: boolean) => void, mal: () => void) =>
    onSnapshot(indice(), { includeMetadataChanges: true }, s => f((s.data() ?? {}) as Indice, !s.metadata.fromCache && !s.metadata.hasPendingWrites), mal),
  /** Pone la clave solo si todavía no hay una; devuelve la que quedó. */
  clave: (c: unknown) => runTransaction(db(), async t => {
    const s = await t.get(indice()), ya = (s.data() as Indice | undefined)?.clave
    if (ya) return ya
    t.set(indice(), { clave: propio(c) }, { merge: true })
    return c
  }),
  async sube(id: string, m: unknown, crudo: Uint8Array, ts: number) {
    const b = new Uint8Array(crudo)
    const f = letras(), n = Math.max(1, Math.ceil(b.length / TROZO))
    for (let i = 0; i < n; i++) await setDoc(trozo(f, i), { b: Bytes.fromUint8Array(b.slice(i * TROZO, (i + 1) * TROZO)) })
    await setDoc(indice(), { d: { [id]: { m: propio(m), f, n, ts } } }, { merge: true })
  },
  cambia: (id: string, m: unknown, ts: number) => setDoc(indice(), { d: { [id]: { m: propio(m), ts } } }, { merge: true }),
  async baja(f: string, n: number) {
    const l = await Promise.all(Array.from({ length: n }, (_, i) => getDoc(trozo(f, i))))
    const p = l.map(s => { const b = s.data()?.b as Bytes | undefined; if (!b) throw new Error('falta un trozo'); return b.toUint8Array() })
    const r = new Uint8Array(p.reduce((a, x) => a + x.length, 0)); let o = 0
    for (const x of p) { r.set(x, o); o += x.length }
    return r
  },
  async borra(id: string, f: string, n: number) {
    await setDoc(indice(), { d: { [id]: deleteField() } }, { merge: true })
    await Promise.all(Array.from({ length: n }, (_, i) => deleteDoc(trozo(f, i))))
  },
  async vacia() {
    const d = ((await getDoc(indice())).data() as Indice | undefined)?.d ?? {}
    await setDoc(indice(), { r: Date.now() })
    await Promise.all(Object.values(d).flatMap(x => Array.from({ length: x.n }, (_, i) => deleteDoc(trozo(x.f, i)))))
  },
}
