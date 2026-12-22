/**
 * Calendario .ics por persona para suscribirse desde Apple Calendar (webcal).
 * Lo genera scripts/ical.ts en GitHub Actions. Puro: sin acceso a datos del navegador.
 * Zona horaria fija America/Bogota (UTC-5, sin horario de verano).
 */
import type { Person } from '../data/types'
import { addDays } from './dates'
import { KINDS, type Ev, type Repeat } from './agenda'

const blen = (s: string) => new TextEncoder().encode(s).length
const TZ = 'America/Bogota'
export const RRULES: Record<Repeat, string> = { '': '', w: 'FREQ=WEEKLY', w2: 'FREQ=WEEKLY;INTERVAL=2', m: 'FREQ=MONTHLY', y: 'FREQ=YEARLY' }

export const icsEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** Pliega líneas a 75 octetos (RFC 5545), sin partir caracteres multibyte. */
export function fold(line: string) {
  if (blen(line) <= 75) return line
  const parts: string[] = []
  let cur = '', len = 0, max = 75
  for (const ch of line) {
    const b = blen(ch)
    if (len + b > max) { parts.push(cur); cur = ''; len = 0; max = 74 }
    cur += ch; len += b
  }
  parts.push(cur)
  return parts.join('\r\n ')
}

/** Eventos que `viewer` puede ver: los suyos + los no privados del otro. */
export const visibleEvents = (events: Ev[], viewer: Person) => events.filter(e => e.by === viewer || e.vis !== 'privado')

const compact = (d: string) => d.replace(/-/g, '')
const hhmm = (t: string) => t.replace(':', '') + '00'
const stampOf = (d: Date) => d.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'

export function eventLines(e: Ev, stamp: string): string[] {
  const d = compact(e.date)
  const l = ['BEGIN:VEVENT', `UID:${e.id}@safeplace`, `DTSTAMP:${stamp}`]
  if (e.time) {
    const endT = e.end && e.end > e.time ? e.end : `${String(Math.min(23, Number(e.time.slice(0, 2)) + 1)).padStart(2, '0')}${e.time.slice(2)}`
    l.push(`DTSTART;TZID=${TZ}:${d}T${hhmm(e.time)}`, `DTEND;TZID=${TZ}:${d}T${hhmm(endT)}`)
  } else {
    l.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`)
  }
  l.push(`SUMMARY:${icsEscape(e.title)}`, `CATEGORIES:${icsEscape(KINDS[e.kind]?.label ?? 'Otro')}`)
  if (e.place) l.push(`LOCATION:${icsEscape(e.place)}`)
  if (e.notes) l.push(`DESCRIPTION:${icsEscape(e.notes)}`)
  if (e.rep && RRULES[e.rep]) l.push(`RRULE:${RRULES[e.rep]}`)
  if (e.warn) l.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(e.title)}`, `TRIGGER:-P${e.warn}D`, 'END:VALARM')
  l.push('END:VEVENT')
  return l
}

export function buildICS(events: Ev[], viewer: Person, name: string, now = new Date()) {
  const stamp = stampOf(now)
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Safe Place//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEscape(name)}`, `X-WR-TIMEZONE:${TZ}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
    'BEGIN:VTIMEZONE', `TZID:${TZ}`, 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0500', 'TZNAME:-05', 'END:STANDARD', 'END:VTIMEZONE',
    ...visibleEvents(events, viewer).flatMap(e => eventLines(e, stamp)),
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n') + '\r\n'
}

/** Enlace webcal a partir de VITE_ICAL_*: acepta una URL completa o solo el token. */
export function webcalUrl(v: string | undefined, host = 'safe-place-d8586.web.app') {
  const s = (v ?? '').trim()
  if (!s) return ''
  if (/^(webcal|https?):\/\//.test(s)) return s.replace(/^https?:/, 'webcal:')
  return `webcal://${host}/cal/${s}.ics`
}
