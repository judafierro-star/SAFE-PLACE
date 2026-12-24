/** Calendario de casillas con hora. El contenido vive solo en Firestore (gift/giftpics), nunca en el código: el repositorio es público. */
import type { Base } from '../data/types'

/** Con `age` la foto se vuelve juego: adivinar la edad. */
export interface Pic { id: string; cap: string; age?: number }
export interface Card {
  id: string; ch: string; title: string; icon: string; date: string; time: string; hint: string
  text: string; video: string; coupon: boolean; pics: Pic[]; at: number
  /** Casilla final: se abre al completar la flor, y nunca antes de su hora. */
  secret?: boolean
}
/** Lo único que se ve de una casilla cerrada: ni título ni contenido. */
export interface Door { id: string; at: number; ch: string; icon: string; hint: string; secret?: boolean }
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
  return { off, cards: cards.filter(isReady).sort(byTime).map(({ id, at, ch, icon, hint, secret }) => ({ id, at, ch, icon, hint, ...(secret ? { secret } : {}) })) }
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
/** Tres opciones de edad cercanas, siempre con la correcta. */
export function ageOptions(age: number, seed = 0) {
  const near = [age - 2, age + 2, age - 4, age + 3, age + 5].filter(n => n >= 0 && n <= 18)
  const i = seed % near.length
  return [age, near[i], near[(i + 1) % near.length]].sort((a, b) => a - b)
}
export const ageLabel = (n: number) => n === 0 ? 'Era bebé' : n === 1 ? '1 año' : `${n} años`

/** Id de un video de YouTube desde cualquier forma de enlace. */
export function youtubeId(url: string) {
  return /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/.exec(url)?.[1] ?? ''
}

type T = [ch: string, time: string, icon: string, title: string, hint: string, guide: string, coupon?: boolean]
/** Punto de partida editable. Genérico a propósito: nada personal en el código. */
export const TEMPLATE: T[] = [
  ['Ya eres legal', '00:01', '💜', 'Mi mensaje', 'Lo primero de tu día', 'Corto, 3 o 4 líneas: felicítala y cuéntale que hoy se abre algo cada cierto tiempo.'],
  ['Ya eres legal', '00:01', '💌', 'Mi carta', 'Para leer despacito', 'Un recuerdo, algo que admiras de ella y algo que quieres vivir juntos.'],
  ['Ya eres legal', '00:01', '🎟️', 'Tu primer cupón', 'Vale por algo rico', 'Algo fácil de cumplir hoy mismo, aunque estén lejos.', true],
  ['De dónde vengo', '07:00', '🏡', 'El día que naciste', 'Quienes te vieron primero', 'Video o audio de sus papás y una foto de bebé.'],
  ['De dónde vengo', '07:00', '🌎', 'Tu nombre y tu tierra', 'Todo tiene un porqué', 'Por qué la llamaron así, su comida y sus costumbres.'],
  ['De dónde vengo', '07:00', '👯', 'Tu hermana', 'Tu cómplice', 'Video con una anécdota que solo ellas sepan.'],
  ['Mi niña chiquita', '10:00', '🧸', 'Tus fotos, año por año', 'Mira esos cachetes', 'De 8 a 12 fotos en orden. Si pones la edad, ella juega a adivinarla.'],
  ['Mi niña chiquita', '10:00', '🩰', 'La bailarina', 'Ponte de puntitas', 'Fotos de danza, sus zapatillas y una frase de quien la vio bailar.'],
  ['Mi niña chiquita', '10:00', '🌱', 'Carta a tu niña', 'Ella siempre va a estar', 'Háblale a la niña que fue: qué le gustaría saber de quien es hoy.'],
  ['Lo que me hace yo', '13:00', '🐾', 'Tus cosas favoritas', 'Tu mundo de todos los días', 'Fotos de sus mascotas, su comida, sus colores. Que sea divertida.'],
  ['Lo que me hace yo', '13:00', '🎧', 'Tu música', 'Dale play', 'Enlace de una playlist en Video y una frase por canción en Mensaje.'],
  ['Lo que me hace yo', '13:00', '🙏', 'Tu fe', 'Lo que te sostiene', 'Su versículo leído en voz alta por alguien que ama, o una oración.'],
  ['Mi gente', '16:00', '✈️', 'Desde lejos', 'Cruzó el mar para llegar', 'Video de quienes viven en otro país.'],
  ['Mi gente', '16:00', '🫶', 'Tus amigos', 'Los de siempre', 'Un solo video con todos, o el mejor aquí y los demás en otras casillas.'],
  ['Lo que he logrado', '18:00', '🎓', 'Todo lo que superaste', 'Mira todo lo que pudiste', 'La U y sus procesos, contados desde el orgullo.'],
  ['Lo que he logrado', '18:00', '⭐', '18 razones para admirarte', 'Créetelo', 'Una frase por persona, con su nombre. Numéralas del 1 al 18.'],
  ['Lo que viene', '20:00', '🎬', 'Mi video', 'El cierre', 'Un minuto mirando a la cámara. Imperfecto está bien.'],
  ['Lo que viene', '20:00', '🎟️', 'Cupones para los dos', 'Para el año que empieza', 'Un plan para el próximo año. Invítala a escribir aquí abajo una carta a la Sai de 25.', true],
]
/** Títulos de la primera distribución que ya no se usan. */
const OLD = ['Papá y mamá', 'Cuando eras chiquita', 'Carta para tu niña', 'Tus primeras veces', 'Tu recorrido', 'Otro cupón', 'Más gente que te quiere', 'Tu esfuerzo en la U', 'Lo que admiramos de ti']
export const guideFor = (title: string) => title === 'Floreció' ? 'Lo más especial del día. Se abre cuando ella complete todos los pétalos, y nunca antes de su hora.' : TEMPLATE.find(t => t[3] === title)?.[5] ?? ''
export const isOldLayout = (cards: Card[]) => cards.some(c => !isReady(c) && OLD.includes(c.title))
/** Pasa a la distribución nueva solo las casillas vacías; las que ya tienen algo no se tocan. */
export const relayout = (cards: Card[], off: number) => { const t = fromTemplate(off); return cards.map(c => isReady(c) ? c : t.find(x => x.id === c.id) ?? c) }
export const fromTemplate = (off: number): Card[] => TEMPLATE.map(([ch, time, icon, title, hint, , coupon], i) => ({
  id: `c${String(i + 1).padStart(2, '0')}`, ch, time, icon, title, hint, coupon: !!coupon, date: DAY, text: '', video: '', pics: [], at: atOf(DAY, time, off),
}))
/** La 19: el centro de la flor. */
export const secretCard = (off: number): Card => ({
  id: 'c19', ch: 'Secreta', time: '20:00', icon: '🌻', title: 'Floreció', hint: 'Solo cuando florezca', coupon: false, date: DAY, text: '', video: '', pics: [], at: atOf(DAY, '20:00', off), secret: true,
})
/** Rellena las vacías con ejemplos para ver el diseño antes de tener el contenido. No se guarda. */
export const withSamples = (cards: Card[]): Card[] => cards.map(c => isReady(c) ? c : {
  ...c,
  text: c.coupon ? 'un ejemplo de cupón' : `(Ejemplo) ${guideFor(c.title) || 'Aquí va lo más especial.'}`,
  pics: c.title.startsWith('Tus fotos') ? [2, 6, 11].map(age => ({ id: `demo-${age}`, cap: 'Una frase de ejemplo', age })) : [],
})
export const samplePic = () => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#CDB9F7"/><circle cx="200" cy="200" r="70" fill="#FFF"/><path d="M80 420q0-120 120-120t120 120z" fill="#FFF"/><text x="200" y="475" font-family="sans-serif" font-size="26" text-anchor="middle" fill="#3E2183">Foto de ejemplo</text></svg>`)
