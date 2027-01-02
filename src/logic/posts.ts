import { getDoc, list, update, useList } from '../data/store'
import type { Base, Person } from '../data/types'
import { addDays, key, parse, today } from './dates'

export type PostKind = 'mensaje' | 'foto' | 'gratitud' | 'reto'
export type RetoSt = 'propuesto' | 'aceptado' | 'cumplido'
export interface Reply { by: Person; text: string; ts: number }
export interface Post extends Base {
  kind: PostKind
  text: string
  img?: string
  place?: string
  color?: string             // color del post-it
  until?: string             // sorpresa: el otro la ve desde esta fecha
  opened?: boolean           // el otro ya abrió el sobre
  rx: Partial<Record<Person, string>>
  replies: Reply[]
  pin?: boolean
  seen: Partial<Record<Person, number>>
  st?: RetoSt
  sticker?: string           // emoji o imagen pequeña
}
export const usePosts = () => useList<Post>('posts')
export const RX = ['❤️', '😂', '🥺', '🔥', '🙏', '🌻']
export const NOTE_COLORS = ['#FFE58A', '#FFC9D6', '#C9E8FF', '#D7F5C8', '#E4D6FF', '#FFD8B5']

/** Lo que `viewer` puede ver del muro: sorpresas ocultas hasta su fecha. */
export function visiblePost(p: Post, viewer: Person) {
  return p.by === viewer || !p.until || p.until <= today()
}
/** Sobre cerrado para `viewer`: antes de la fecha, o desde ella mientras no lo abra. No mostrar su contenido. */
export const isSealed = (p: Post, viewer: Person) => p.by !== viewer && !!p.until && (!p.opened || p.until > today())

export function markSeen(viewer: Person) {
  const t = Date.now()
  for (const p of list<Post>('posts')) if (p.by !== viewer && !p.seen?.[viewer] && visiblePost(p, viewer) && !isSealed(p, viewer)) update<Post>('posts', p.id, { seen: { [viewer]: t } })
}
export function unseenCount(posts: Post[], viewer: Person) {
  return posts.filter(p => p.by !== viewer && !p.seen?.[viewer] && visiblePost(p, viewer)).length
}

/** Días seguidos en que los dos dejaron al menos un mensaje. */
export function carinoStreak(posts: Post[]) {
  const by = new Set(posts.map(p => `${key(new Date(p.ts))}_${p.by}`))
  const both = (d: string) => by.has(`${d}_j`) && by.has(`${d}_s`)
  let n = 0, d = both(today()) ? today() : addDays(today(), -1)
  while (both(d)) { n++; d = addDays(d, -1) }
  return n
}

export const PREGUNTAS = [
  '¿Cuál fue el mejor momento de tu semana?', '¿Qué es algo que te hizo sonreír hoy?', '¿Qué lugar te gustaría que conociéramos juntos?',
  '¿Qué canción te recuerda a nosotros?', '¿Qué admiras de mí que no te he escuchado decir?', '¿Qué sueño tienes para este año?',
  '¿Cuál es tu recuerdo favorito de nosotros?', '¿Qué puedo hacer esta semana para que te sientas amado/a?', '¿Por qué le das gracias a Dios hoy?',
  '¿Qué plan te gustaría para el próximo fin de semana?', '¿Qué te preocupa y quieres que oremos juntos?', '¿Qué comida te recuerda a tu infancia?',
  '¿Qué es lo más bonito que alguien hizo por ti?', '¿Cómo te imaginas nuestra vida en 5 años?', '¿Qué aprendiste esta semana?',
  '¿Qué pequeño detalle mío te gusta?', '¿Qué serie o película deberíamos ver juntos?', '¿Qué te gustaría que hiciéramos más seguido?',
]
export const RETOS = [
  'Escríbele una carta a mano', 'Cocinen algo nuevo juntos', 'Oren juntos 3 noches seguidas', 'Una cita sin celulares',
  'Recuerden su primera cita en el mismo lugar', 'Hagan una lista de 10 cosas que aman del otro', 'Caminata al atardecer',
  'Lean juntos un capítulo de la Biblia', 'Planeen una sorpresa pequeña', 'Hagan un picnic en casa',
]
export const doy = () => { const d = parse(today()); return Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5) }
export const preguntaHoy = () => PREGUNTAS[doy() % PREGUNTAS.length]
export const retoSemana = () => RETOS[Math.floor(doy() / 7) % RETOS.length]

/** Firestore rechaza documentos de más de 1 MB: la foto deja margen para el texto. */
export const PHOTO_LIMIT = 850_000
export const PHOTO_UNREADABLE = 'No pude leer esa foto. Prueba con otra.'
export const PHOTO_TOO_BIG = 'Esa foto pesa demasiado. Prueba con otra.'

/** Reduce una foto a JPEG de máx. `max` px; si pesa más de `limit`, baja calidad y medidas hasta que quepa. Si no puede, lanza un error con mensaje para la persona. */
export async function shrinkImage(file: File, max = 1280, q = 0.82, limit = PHOTO_LIMIT): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error(PHOTO_UNREADABLE)); i.src = url })
    const long = Math.max(img.width, img.height)
    if (!long) throw new Error(PHOTO_UNREADABLE)
    const fit = Math.min(1, max / long)
    const c = document.createElement('canvas')
    for (const step of [1, 0.85, 0.7, 0.55, 0.4, 0.3]) {
      c.width = Math.max(1, Math.round(img.width * fit * step)); c.height = Math.max(1, Math.round(img.height * fit * step))
      const ctx = c.getContext('2d')
      if (!ctx) throw new Error(PHOTO_UNREADABLE)
      ctx.drawImage(img, 0, 0, c.width, c.height)
      for (const quality of [q, ...[0.7, 0.6, 0.5].filter(x => x < q)]) {
        const out = c.toDataURL('image/jpeg', quality)
        if (!out.startsWith('data:image/')) throw new Error(PHOTO_UNREADABLE)
        if (out.length <= limit) return out
      }
    }
    throw new Error(PHOTO_TOO_BIG)
  } finally { URL.revokeObjectURL(url) }
}
export { getDoc }
