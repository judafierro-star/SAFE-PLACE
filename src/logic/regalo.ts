/** Calendario de casillas con hora. El contenido vive solo en Firestore (gift/giftpics), nunca en el código: el repositorio es público. */
import type { Base } from '../data/types'

/** Con `age` la foto se vuelve juego: adivinar la edad. */
export interface Pic { id: string; cap: string; age?: number }
export interface Card {
  id: string; ch: string; title: string; icon: string; date: string; time: string; hint: string
  text: string; video: string; coupon: boolean; pics: Pic[]; at: number
  /** Casilla final: se abre al completar la flor, y nunca antes de su hora. */
  secret?: boolean
  /** Quién habla en esa pantalla, su escena y una frase que se ve sin abrirla. */
  who?: string; esc?: string; nota?: string
}
/** Lo único que se ve de una casilla cerrada: ni título ni contenido. */
export interface Door { id: string; at: number; ch: string; icon: string; hint: string; secret?: boolean; who?: string; esc?: string; nota?: string }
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
  return { off, cards: cards.filter(isReady).sort(byTime).map(({ id, at, ch, icon, hint, secret, who, esc, nota }) => ({ id, at, ch, icon, hint, ...(secret ? { secret } : {}), ...(who ? { who } : {}), ...(esc ? { esc } : {}), ...(nota ? { nota } : {}) })) }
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

/** Escenas que se pueden elegir para cada pantalla. */
export const ESCENAS: Record<string, string> = { '': 'Según la hora', linternas: 'Linternas en el cielo', nacer: 'Cuna de luna', venezuela: 'Venezuela', crecer: 'Una flor que crece', vitral: 'Danza en la iglesia', infancia: 'Campo de su niñez', cielo: 'El cielo y la cruz', mapa: 'Viaje en el mapa', noche: 'Noche', amanecer: 'Amanecer', danza: 'Escenario', jardin: 'Campo de girasoles', gente: 'Entre nubes', logro: 'La montaña', fiesta: 'Fuegos artificiales' }

type T = [ch: string, time: string, icon: string, title: string, hint: string, guide: string, who: string, esc: string, coupon?: boolean]
/** Punto de partida editable: una pantalla por persona. Genérico a propósito: nada personal en el código. */
export const TEMPLATE: T[] = [
  ['Ya eres legal', '00:01', '💜', 'Mi mensaje', 'Lo primero de tu día', 'Corto, 3 o 4 líneas: felicítala y cuéntale que hoy se abre algo cada cierto tiempo.', 'Juanda', 'linternas'],
  ['Ya eres legal', '00:01', '💌', 'Mi carta', 'Para leer despacito', 'Un recuerdo, algo que admiras de ella y algo que quieres vivir juntos.', 'Juanda', 'noche'],
  ['Ya eres legal', '00:01', '🎟️', 'Tu primer cupón', 'Vale por algo rico', 'Algo fácil de cumplir hoy mismo, aunque estén lejos.', 'De Juanda para ti', 'gente', true],
  ['De dónde vengo', '07:00', '🏡', 'El día que naciste', 'Quienes te vieron primero', 'Video o audio de sus papás: cómo fue ese día. Una foto de bebé.', 'Tus papás', 'nacer'],
  ['De dónde vengo', '07:00', '🌎', 'Tu tierra', 'Todo tiene un porqué', 'De dónde viene su familia, su comida, sus costumbres y por qué la llamaron así.', 'Tus raíces', 'venezuela'],
  ['De dónde vengo', '07:00', '👯', 'Tu hermana', 'Tu cómplice', 'Video con una anécdota de niñas que solo ellas sepan.', 'Tu hermana', 'amanecer'],
  ['Mi niña chiquita', '10:00', '🧸', 'Tus fotos, año por año', 'Mírate crecer', 'De 8 a 12 fotos en orden. Si pones la edad, ella juega a adivinarla.', 'La niña que fuiste', 'crecer'],
  ['Mi niña chiquita', '10:00', '🩰', 'Danzar para Dios', 'Tu forma de adorar', 'Fotos o video danzando en la iglesia y una frase de quien la vio.', 'La que danza', 'vitral'],
  ['Mi niña chiquita', '10:00', '🌱', 'Carta a tu niña', 'Ella siempre va a estar', 'Háblale a la niña que fue: qué le dolió, qué soñaba y qué le gustaría saber de quien es hoy.', 'Para la Sai chiquita', 'infancia'],
  ['Cómo crecí', '13:00', '⭐', 'Las veces que fuiste valiente', 'Mira cuánto has crecido', 'Tres o cuatro momentos difíciles y qué aprendió en cada uno.', 'La que se levantó', 'logro'],
  ['Cómo crecí', '13:00', '🐾', 'Tus cosas favoritas', 'Los que te hacen reír', 'Fotos de sus mascotas, su comida, su música. Que sea divertida.', 'Tus consentidos', 'jardin'],
  ['Cómo crecí', '13:00', '🙏', 'Tu fe', 'Lo que te sostiene', 'Su versículo leído en voz alta por alguien que ama, y una oración por sus 18.', 'Lo que Dios dice de ti', 'cielo'],
  ['Mi gente', '16:00', '✈️', 'Desde lejos', 'Un viaje muy largo', 'Video de quien vive en otro país. Antes se ve el viaje en el mapa.', 'Desde Alemania', 'mapa'],
  ['Mi gente', '16:00', '🎧', 'Primer amigo', 'Tiene algo que decirte', 'Escribe su nombre en «Quién habla» y pega su video.', 'Alguien que te quiere', 'gente'],
  ['Mi gente', '16:00', '🎈', 'Segundo amigo', 'Se acuerda de todo', 'Escribe su nombre en «Quién habla» y pega su video.', 'Otra persona que te quiere', 'danza'],
  ['Mi gente', '16:00', '🫶', 'Tercer amigo', 'Los de siempre', 'Escribe su nombre en «Quién habla» y pega su video.', 'Y alguien más', 'noche'],
  ['Lo que viene', '18:00', '🎓', 'Todo lo que superaste', 'Mira todo lo que pudiste', 'La U y sus procesos, contados desde el orgullo.', 'La universitaria', 'logro'],
  ['Lo que viene', '20:00', '🎬', 'Mi video', 'El cierre', 'Un minuto mirando a la cámara. Imperfecto está bien.', 'Juanda', 'fiesta'],
]
const OLD = ['Papá y mamá', 'Cuando eras chiquita', 'Carta para tu niña', 'Tus primeras veces', 'Tu recorrido', 'Otro cupón', 'Más gente que te quiere', 'Tu esfuerzo en la U', 'Lo que admiramos de ti', 'Tu nombre y tu tierra', 'La bailarina', 'Tu música', 'Tus amigos', '18 razones para admirarte', 'Cupones para los dos']
export const guideFor = (title: string) => title === 'Floreció' ? 'Lo más especial del día. Se abre cuando ella complete todos los pétalos, y nunca antes de su hora.' : TEMPLATE.find(t => t[3] === title)?.[5] ?? ''
export const isOldLayout = (cards: Card[]) => cards.some(c => !isReady(c) && OLD.includes(c.title))
/** Pasa a la distribución nueva solo las casillas vacías; las que ya tienen algo no se tocan. */
export const relayout = (cards: Card[], off: number) => { const t = fromTemplate(off); return cards.map(c => isReady(c) ? c : t.find(x => x.id === c.id) ?? c) }
export const fromTemplate = (off: number): Card[] => TEMPLATE.map(([ch, time, icon, title, hint, , who, esc, coupon], i) => ({
  id: `c${String(i + 1).padStart(2, '0')}`, ch, time, icon, title, hint, who, esc, ...(esc === 'fiesta' ? { nota: 'Suben con sonido, pero explotan en silencio.' } : {}), coupon: !!coupon, date: DAY, text: '', video: '', pics: [], at: atOf(DAY, time, off),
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
