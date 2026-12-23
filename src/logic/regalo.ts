/** Calendario de casillas con hora. El contenido vive solo en Firestore (gift/giftpics), nunca en el código: el repositorio es público. */
import type { Base } from '../data/types'

export interface Pic { id: string; cap: string }
export interface Card {
  id: string; ch: string; title: string; icon: string; date: string; time: string; hint: string
  text: string; video: string; coupon: boolean; pics: Pic[]; at: number
}
/** Lo único que se ve de una casilla cerrada: ni título ni contenido. */
export interface Door { id: string; at: number; ch: string; icon: string; hint: string }
export interface Meta { cards: Door[]; off: number }
/** Lo que hace quien recibe: abrir, responder o usar un cupón. */
export interface GiftLog extends Base { card: string; title: string; kind: 'visto' | 'mensaje' | 'cupon'; text?: string }

export const DAY = '2026-12-31'
/** Antes de esto no puede ser el día en ningún lugar del mundo: ni se pregunta a la nube. */
export const EARLIEST = Date.UTC(2026, 11, 30, 10)
export const ZONES: [number, string][] = [[-5, 'Colombia'], [-4, 'Venezuela'], [-6, 'México'], [-3, 'Argentina'], [1, 'España o Alemania']]

export function atOf(date: string, time: string, off: number) {
  const [y, m, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number)
  return Date.UTC(y, m - 1, d, h - off, mi)
}
/** Hora local de quien recibe, en formato 12 horas. */
export function hourLabel(at: number, off: number) {
  const d = new Date(at + off * 3600e3), h = d.getUTCHours()
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`
}
export function dayLabel(at: number, off: number) {
  return new Date(at + off * 3600e3).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}
export const isReady = (c: Pick<Card, 'text' | 'video' | 'pics'>) => !!(c.text.trim() || c.video.trim() || c.pics.length)
export const byTime = (a: { at: number; id: string }, b: { at: number; id: string }) => a.at - b.at || a.id.localeCompare(b.id)

export function metaOf(cards: Card[], off: number): Meta {
  return { off, cards: cards.filter(isReady).sort(byTime).map(({ id, at, ch, icon, hint }) => ({ id, at, ch, icon, hint })) }
}
/** Agrupa en capítulos seguidos, en orden de apertura. */
export function chapters<T extends { ch: string }>(cards: T[]) {
  const out: { ch: string; cards: T[] }[] = []
  for (const c of cards) {
    const g = out.find(x => x.ch === c.ch)
    if (g) g.cards.push(c); else out.push({ ch: c.ch, cards: [c] })
  }
  return out
}
/** Id de un video de YouTube desde cualquier forma de enlace. */
export function youtubeId(url: string) {
  return /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/.exec(url)?.[1] ?? ''
}

type T = [ch: string, time: string, icon: string, title: string, hint: string, coupon?: boolean]
/** Punto de partida editable. Genérico a propósito. */
export const TEMPLATE: T[] = [
  ['Ya eres legal', '00:01', '💜', 'Mi mensaje', 'Lo primero de tu día'],
  ['Ya eres legal', '00:01', '💌', 'Mi carta', 'Para leer despacito'],
  ['Ya eres legal', '00:01', '🎟️', 'Tu primer cupón', 'Vale por algo rico', true],
  ['De dónde vengo', '07:00', '🏡', 'Papá y mamá', 'Quienes te vieron primero'],
  ['De dónde vengo', '07:00', '👯', 'Tu hermana', 'Tu cómplice'],
  ['Mi niña chiquita', '10:00', '🧸', 'Cuando eras chiquita', 'Mira esos cachetes'],
  ['Mi niña chiquita', '10:00', '🩰', 'La bailarina', 'Ponte de puntitas'],
  ['Mi niña chiquita', '10:00', '🌱', 'Carta para tu niña', 'Ella siempre va a estar'],
  ['Mis primeras veces', '13:00', '👣', 'Tus primeras veces', 'Paso a paso'],
  ['Mis primeras veces', '13:00', '📸', 'Tu recorrido', 'Año por año'],
  ['Mis primeras veces', '13:00', '🎟️', 'Otro cupón', 'Vale por un plan', true],
  ['Mi gente', '16:00', '✈️', 'Desde lejos', 'Cruzó el mar para llegar'],
  ['Mi gente', '16:00', '🫶', 'Tus amigos', 'Los de siempre'],
  ['Mi gente', '16:00', '🌻', 'Más gente que te quiere', 'Y son muchos'],
  ['Todo lo que has logrado', '18:00', '🎓', 'Tu esfuerzo en la U', 'Mira todo lo que pudiste'],
  ['Todo lo que has logrado', '18:00', '⭐', 'Lo que admiramos de ti', 'Créetelo'],
  ['Lo que viene', '20:00', '🎬', 'Mi video', 'El cierre'],
  ['Lo que viene', '20:00', '🎟️', 'Cupones para los dos', 'Para el año que empieza', true],
]
export const fromTemplate = (off: number): Card[] => TEMPLATE.map(([ch, time, icon, title, hint, coupon], i) => ({
  id: `c${String(i + 1).padStart(2, '0')}`, ch, time, icon, title, hint, coupon: !!coupon, date: DAY, text: '', video: '', pics: [], at: atOf(DAY, time, off),
}))
