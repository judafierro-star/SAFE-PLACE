/** Lógica pura del Taller: enlaces de Pinterest, progreso, compras, retos y paletas. */
import { mondayOf, parse } from './dates'

export type Status = 'Idea' | 'Haciendo' | 'Listo'
export const STATUSES: Status[] = ['Idea', 'Haciendo', 'Listo']
export const TECHS = ['Dibujo', 'Acuarela', 'Tejido', 'Bordado', 'Lettering', 'Origami', 'Collage', 'Bisutería', 'Otro']
export const PIN_TAGS = ['Dibujo', 'Acuarela', 'Tejido', 'Bordado', 'Lettering', 'Origami', 'Collage', 'Bisutería', 'Colores', 'Otro']

/** Estados antiguos ('En proceso', 'Terminado') se leen como los nuevos. */
export function normStatus(s?: string): Status {
  if (s === 'Haciendo' || s === 'En proceso') return 'Haciendo'
  if (s === 'Listo' || s === 'Terminado') return 'Listo'
  return 'Idea'
}

const PIN_HOST = /^(?:[a-z0-9-]+\.)*pinterest\.[a-z]{2,}(?:\.[a-z]{2})?$/i

/** Devuelve la URL limpia si es de Pinterest (https, pinterest.* o pin.it), si no null. */
export function pinterestUrl(raw: string): string | null {
  const s = raw.trim()
  if (!s) return null
  let u: URL
  try { u = new URL(s) } catch { return null }
  if (u.protocol !== 'https:' || u.username || u.password) return null
  const h = u.hostname.toLowerCase()
  if (h === 'pin.it' || PIN_HOST.test(h)) return u.href
  return null
}

/** Cualquier enlace http(s) válido (inspiración por proyecto o imagen por URL). */
export function httpUrl(raw: string): string | null {
  try { const u = new URL(raw.trim()); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null } catch { return null }
}

export interface Step { t: string; done: boolean }
export function progress(steps: Step[] | undefined): { done: number; total: number; pct: number } {
  const total = steps?.length ?? 0
  const done = steps?.filter(s => s.done).length ?? 0
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 }
}

export interface Mat { name: string; qty?: string; have?: boolean }
/** Lo que falta por comprar, ordenado por nombre. */
export function shoppingList<T extends Mat>(ms: T[]): T[] {
  return ms.filter(m => !m.have).sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

export const RETOS = [
  'Dibuja tu taza favorita con lápices de colores',
  'Haz un separador de libros con washi tape',
  'Pinta un atardecer con acuarela en 10 minutos',
  'Escribe tu frase favorita en lettering con tres estilos',
  'Dobla una grulla de origami',
  'Haz un collage con revistas viejas sobre cómo te sientes',
  'Borda una pequeña flor en tela',
  'Crea una pulsera con cuentas de tus colores',
  'Dibuja a tu pareja sin levantar el lápiz',
  'Pinta una paleta de 5 colores y úsala en un dibujo',
  'Haz una tarjeta a mano para alguien especial',
  'Decora un frasco para guardar tus pinceles',
]

/** Índice de semana (lunes a domingo) estable para rotar retos. */
export function weekIndex(date: string): number {
  const m = parse(mondayOf(date))
  return Math.floor(Date.UTC(m.getFullYear(), m.getMonth(), m.getDate()) / (7 * 864e5))
}
export const retoOfWeek = (date: string): { text: string; week: string } => ({ text: RETOS[weekIndex(date) % RETOS.length], week: mondayOf(date) })

export const PALS: { name: string; colors: string[] }[] = [
  { name: 'Girasol', colors: ['#F6C026', '#F59E0B', '#7B5CD6', '#F25C8B', '#FFF4C7'] },
  { name: 'Atardecer', colors: ['#FF6B6B', '#FF9F68', '#FFD166', '#C77DFF', '#4D4C7D'] },
  { name: 'Bosque', colors: ['#2D6A4F', '#52B788', '#B7E4C7', '#8B5E3C', '#F1E9DA'] },
  { name: 'Mar', colors: ['#03045E', '#0077B6', '#00B4D8', '#90E0EF', '#CAF0F8'] },
  { name: 'Algodón', colors: ['#FFC8DD', '#FFAFCC', '#BDE0FE', '#A2D2FF', '#CDB4DB'] },
  { name: 'Tierra', colors: ['#6F4E37', '#A47148', '#D9A066', '#E8D5B5', '#3F2E23'] },
]

export const isHex = (s: string) => /^#[0-9a-f]{6}$/i.test(s.trim())
export const normHex = (s: string) => (isHex(s) ? s.trim().toUpperCase() : null)
