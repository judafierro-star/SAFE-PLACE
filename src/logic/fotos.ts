/**
 * Fotos guardadas en la nube (Firebase Storage). El registro solo lleva una
 * referencia `foto:<dueño>/<id>`; el archivo vive en `fotos/<dueño>/<id>`.
 * Las reglas de quién puede verlas están en `storage.rules`.
 */
import type { Base, Person } from '../data/types'

/**
 * Apagado: la app ya sabe leer referencias, pero sigue guardando las fotos como
 * antes. Se enciende en la segunda publicación, cuando los dos teléfonos se
 * hayan actualizado y Storage esté activado (ver docs/FOTOS.md).
 */
export const FOTOS_NUBE: boolean = false

export const CAMPOS_FOTO = ['img', 'sticker'] as const
export const esRef = (v: unknown): v is string => typeof v === 'string' && /^foto:[js]\/[a-z0-9]+$/.test(v)
export const esTexto = (v: unknown): v is string => typeof v === 'string' && v.startsWith('data:image/')
export const nuevaRef = (dueno: Person, id: string) => `foto:${dueno}/${id}`
export const rutaDe = (ref: string) => 'fotos/' + ref.slice('foto:'.length)

export interface MetaFoto { vis: string; abre: string }
/** `abre`: momento (ms) desde el que la otra persona puede ver una sorpresa; '0' si no lo es. */
export function metaDe(item: Base & { until?: string; openOn?: string }): MetaFoto {
  const dia = item.until || item.openOn // sorpresa del muro o cápsula del tiempo
  const t = dia ? Date.parse(dia + 'T00:00:00-05:00') : NaN
  return { vis: item.vis, abre: String(Number.isFinite(t) ? t : 0) }
}
