import { shrinkImage } from '../logic/posts'
import { toast } from './kit'

/** Foto lista para guardar, o `undefined` (con aviso) si no se puede usar. */
export const readPhoto = (file: File, max?: number, q?: number, limit?: number) =>
  shrinkImage(file, max, q, limit).catch((e: Error) => { toast(e.message); return undefined })
