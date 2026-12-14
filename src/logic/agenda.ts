import { useList, visibleTo } from '../data/store'
import type { Base, Person } from '../data/types'
import { addDays, key, parse, weekday } from './dates'

export type Kind = 'nosotros' | 'personal' | 'u' | 'trabajo' | 'iglesia' | 'amigos' | 'deportes' | 'especial'
export const KINDS: Record<Kind, { label: string; color: string }> = {
  nosotros: { label: 'Nosotros', color: '#FF2D55' },
  personal: { label: 'Personal', color: '#8E8E93' },
  u: { label: 'U', color: '#007AFF' },
  trabajo: { label: 'Trabajo', color: '#A2845E' },
  iglesia: { label: 'Iglesia', color: '#AF52DE' },
  amigos: { label: 'Amigos', color: '#FF9500' },
  deportes: { label: 'Deportes', color: '#E10600' },
  especial: { label: 'Fechas especiales', color: '#FFCC00' },
}
/** Tipos del artefacto anterior → tipos nuevos (para la importación). */
export const OLD_KIND: Record<string, Kind> = { ani: 'nosotros', cum: 'especial', sem: 'nosotros', rec: 'personal', nos: 'nosotros', ami: 'amigos', ig: 'iglesia', dep: 'deportes', esp: 'especial', fes: 'especial', uni: 'u', tra: 'trabajo', otro: 'personal' }

export type Repeat = '' | 'w' | 'w2' | 'm' | 'y'
export const REPEATS: Record<Repeat, string> = { '': 'Nunca', w: 'Cada semana', w2: 'Cada 2 semanas', m: 'Cada mes', y: 'Cada año' }
export const WARNS = [0, 1, 3, 7, 30]

export interface Ev extends Base {
  title: string
  date: string
  time?: string
  end?: string
  place?: string
  notes?: string
  kind: Kind
  rep: Repeat
  warn: number       // días de aviso antes
}

/** Una aparición concreta de un evento en un día. */
export interface Occ { id: string; ev?: Ev; date: string; title: string; time?: string; kind: Kind; auto?: boolean; by?: Person; vis?: string; sub?: string }

export const useEvents = () => useList<Ev>('events')

export function occursOn(e: Ev, d: string) {
  if (d < e.date) return false
  if (d === e.date) return true
  const a = parse(e.date), b = parse(d)
  switch (e.rep) {
    case 'w': return weekday(d) === weekday(e.date)
    case 'w2': return weekday(d) === weekday(e.date) && Math.round((b.getTime() - a.getTime()) / 864e5) % 14 === 0
    case 'm': return b.getDate() === a.getDate()
    case 'y': return b.getDate() === a.getDate() && b.getMonth() === a.getMonth()
    default: return false
  }
}

/* ---------- festivos de Colombia, cualquier año ---------- */
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1
  return key(new Date(y, month - 1, day))
}
/** Ley Emiliani: se pasa al lunes siguiente si no cae en lunes. */
const monday = (k: string) => { const w = weekday(k); return w === 0 ? k : addDays(k, 7 - w) }
const md = (y: number, m: number, d: number) => key(new Date(y, m - 1, d))
const nthWeekday = (y: number, m: number, wd: number, n: number) => { let d = md(y, m, 1); while (weekday(d) !== wd) d = addDays(d, 1); return addDays(d, 7 * (n - 1)) }

const holCache = new Map<number, Record<string, string>>()
export function holidays(y: number) {
  if (holCache.has(y)) return holCache.get(y)!
  const E = easter(y)
  const h: Record<string, string> = {
    [md(y, 1, 1)]: 'Año Nuevo', [monday(md(y, 1, 6))]: 'Reyes Magos', [monday(md(y, 3, 19))]: 'San José',
    [addDays(E, -3)]: 'Jueves Santo', [addDays(E, -2)]: 'Viernes Santo', [md(y, 5, 1)]: 'Día del Trabajo',
    [addDays(E, 43)]: 'Ascensión del Señor', [addDays(E, 64)]: 'Corpus Christi', [addDays(E, 71)]: 'Sagrado Corazón',
    [monday(md(y, 6, 29))]: 'San Pedro y San Pablo', [md(y, 7, 20)]: 'Independencia', [md(y, 8, 7)]: 'Batalla de Boyacá',
    [monday(md(y, 8, 15))]: 'Asunción de la Virgen', [monday(md(y, 10, 12))]: 'Día de la Raza', [monday(md(y, 11, 1))]: 'Todos los Santos',
    [monday(md(y, 11, 11))]: 'Independencia de Cartagena', [md(y, 12, 8)]: 'Inmaculada Concepción', [md(y, 12, 25)]: 'Navidad',
  }
  holCache.set(y, h); return h
}
export function specialDays(y: number): Record<string, string> {
  return {
    [md(y, 2, 14)]: 'San Valentín', [nthWeekday(y, 5, 6, 2)]: 'Día de la Madre', [nthWeekday(y, 6, 6, 3)]: 'Día del Padre',
    [nthWeekday(y, 9, 5, 3)]: 'Amor y Amistad', [md(y, 10, 31)]: 'Halloween', [md(y, 12, 7)]: 'Noche de velitas',
    [md(y, 12, 24)]: 'Nochebuena', [md(y, 12, 31)]: 'Fin de año',
  }
}

/** Todo lo que pasa un día: eventos propios + automáticos (festivos, fechas especiales, meses juntos). */
export function dayOccs(events: Ev[], viewer: Person, d: string, since: string): Occ[] {
  const y = Number(d.slice(0, 4))
  const out: Occ[] = visibleTo(events, viewer).filter(e => occursOn(e, d))
    .map(e => ({ id: e.id + d, ev: e, date: d, title: e.title, time: e.time, kind: e.kind, by: e.by, vis: e.vis }))
  const hol = holidays(y)[d]; if (hol) out.push({ id: 'h' + d, date: d, title: hol, kind: 'especial', auto: true, sub: 'Festivo' })
  const sp = specialDays(y)[d]; if (sp) out.push({ id: 's' + d, date: d, title: sp, kind: 'especial', auto: true })
  if (since && d > since) {
    const a = parse(since), b = parse(d)
    if (a.getDate() === b.getDate()) {
      const months = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth()
      out.push({ id: 'a' + d, date: d, kind: 'nosotros', auto: true, title: months % 12 === 0 ? `${months / 12} ${months === 12 ? 'año' : 'años'} juntos ❤️` : `${months} ${months === 1 ? 'mes' : 'meses'} juntos` })
    }
  }
  return out.sort((x, z) => (x.time ?? '').localeCompare(z.time ?? ''))
}

/** Eventos con aviso que entran en su ventana de aviso hoy (cuenta regresiva). */
export function warnings(events: Ev[], viewer: Person, t: string) {
  const out: { e: Ev; date: string; days: number }[] = []
  for (const e of visibleTo(events, viewer)) {
    if (!e.warn) continue
    for (let i = 0; i <= e.warn; i++) {
      const d = addDays(t, i)
      if (occursOn(e, d)) { out.push({ e, date: d, days: i }); break }
    }
  }
  return out.sort((a, b) => a.days - b.days)
}

/* ---------- Calendario de Apple (.ics) ---------- */
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
const RR: Record<Repeat, string> = { '': '', w: 'FREQ=WEEKLY', w2: 'FREQ=WEEKLY;INTERVAL=2', m: 'FREQ=MONTHLY', y: 'FREQ=YEARLY' }
export function toICS(evs: Ev[]) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Safe Place//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Safe Place']
  for (const e of evs) {
    const d = e.date.replace(/-/g, '')
    lines.push('BEGIN:VEVENT', `UID:${e.id}@safeplace`, `DTSTAMP:${stamp}`)
    if (e.time) {
      lines.push(`DTSTART;TZID=America/Bogota:${d}T${e.time.replace(':', '')}00`)
      const end = e.end || `${String(Math.min(23, Number(e.time.slice(0, 2)) + 1)).padStart(2, '0')}${e.time.slice(2)}`
      lines.push(`DTEND;TZID=America/Bogota:${d}T${end.replace(':', '')}00`)
    } else {
      lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(e.date, 1).replace(/-/g, '')}`)
    }
    lines.push(`SUMMARY:${esc(e.title)}`, `CATEGORIES:${KINDS[e.kind].label}`)
    if (e.place) lines.push(`LOCATION:${esc(e.place)}`)
    if (e.notes) lines.push(`DESCRIPTION:${esc(e.notes)}`)
    if (e.rep) lines.push(`RRULE:${RR[e.rep]}`)
    if (e.warn) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:-P${e.warn}D`, 'END:VALARM')
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
export function downloadICS(evs: Ev[], name: string) {
  const blob = new Blob([toICS(evs)], { type: 'text/calendar' })
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name + '.ics' })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
