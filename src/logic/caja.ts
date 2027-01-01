/** Paquete cifrado con hora de apertura. No dice qué trae: el repositorio es público. */
import { FIN } from './espera'
/** La clave se deja leer un poco antes, para que la cuenta final ya sea la de adentro. */
export const ABRE = FIN - 5.5 * 60e3
/** Desde aquí se muestra. */
export const ENTRA = FIN - 5 * 60e3
/** Hasta aquí está también en el inicio. Después queda solo en Más. */
export const MUDA = FIN + 24 * 3600e3
/** Dónde va la tarjeta a cada hora. */
export const lugares = (now: number) => ({ inicio: now >= ENTRA && now < MUDA, mas: now >= ENTRA })
/** `c`: pedazos de un grupo de archivos completo. `l`: puede llegar después. */
export interface Grupo { c: string[]; l?: 1 }
export interface Indice { v: number; g: Grupo[] }
/** Horas del día en que se abre algo nuevo adentro; se avisa en cada una. La primera es la entrada. */
export const AVISOS = [ENTRA, ...[7, 10, 13, 16, 18, 20].map(h => FIN + h * 3600e3)]

export const bytesDe = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u }
const cab = (u: Uint8Array, o: number) => { const n = new DataView(u.buffer, u.byteOffset + o, 4).getUint32(0, true); return { j: JSON.parse(new TextDecoder().decode(u.subarray(o + 4, o + 4 + n))), fin: o + 4 + n } }

/** Archivo de subida: "CAJA" | largo | JSON | pedazos cifrados. */
export function lee(u: Uint8Array): Indice & { k: string; aqui: Map<string, Uint8Array> } {
  if (new TextDecoder().decode(u.subarray(0, 4)) !== 'CAJA') throw new Error('ese archivo no es')
  const { j, fin } = cab(u, 4), aqui = new Map<string, Uint8Array>(); let o = fin
  for (const [id, n] of j.aqui as [string, number][]) { aqui.set(id, u.subarray(o, o + n)); o += n }
  if (o !== u.length) throw new Error('el archivo llegó incompleto')
  return { v: j.v, g: j.g, k: j.k, aqui }
}
/** Un grupo ya descifrado: largo | JSON [nombre, tipo, tamaño][] | contenidos. */
export function partes(l: Uint8Array[]): { n: string; t: string; b: Uint8Array }[] {
  const u = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let o = 0
  for (const x of l) { u.set(x, o); o += x.length }
  const { j, fin } = cab(u, 0); o = fin
  return (j as [string, string, number][]).map(([n, t, s]) => { const b = u.slice(o, o + s); o += s; return { n, t, b } })
}
/** "bytes=a-b" → [inicio, fin] incluidos, o null si no aplica. */
export function rango(h: string | null, n: number): [number, number] | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h ?? ''); if (!m || (!m[1] && !m[2])) return null
  const a = m[1] ? +m[1] : Math.max(0, n - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1
  return a <= b && a < n ? [a, b] : null
}
