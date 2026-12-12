/**
 * Migración desde el artefacto anterior "Un mundo compartido".
 * El archivo de exportación tiene la forma { app: 'un-mundo-compartido', cols: { habits: [{ id, ...data }], ... }, config }.
 * Cada persona importa solo lo suyo (las reglas de Firestore solo dejan crear registros propios);
 * los ids nuevos son deterministas (`old-…`), así que importar dos veces no duplica nada.
 */
import type { Base, Person, Visibility } from '../data/types'
import type { Cat, Checks, Habit } from './habits'
import type { MoodDay, Moods } from './mood'
import type { Kind, Repeat } from './agenda'

type Doc = { id: string; [k: string]: any }
export interface OldExport { app: string; cols: Record<string, Doc[]>; config?: Record<string, any> }

export interface MigrationPlan {
  cols: Record<string, Base[]>
  checks: Checks
  moods: Moods
  avatar?: string
  counts: Record<string, number>
}

const CATS: Cat[] = ['fe', 'cuerpo', 'creativo', 'nosotros', 'mente', 'trabajo']
const KINDS: Record<string, Kind> = { dep: 'deportes', nos: 'nosotros', ig: 'iglesia', otro: 'personal', esp: 'especial', fes: 'especial', uni: 'u', tra: 'trabajo', ami: 'amigos' }
const REPS: Repeat[] = ['', 'w', 'w2', 'm', 'y']
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]
const oid = (id: string) => `old-${id}`

export function isOldExport(x: any): x is OldExport {
  return x?.app === 'un-mundo-compartido' && x.cols && typeof x.cols === 'object'
}

/** Id del hábito nuevo para un hábito viejo visto por `p`. Los de equipo son uno solo; los demás se copian por persona. */
function habitIdFor(h: Doc, p: Person) { return h.team || h.only ? oid(h.id) : `${oid(h.id)}-${p}` }

export function planMigration(old: OldExport, me: Person, now = Date.now()): MigrationPlan {
  const c = old.cols
  const cols: Record<string, Base[]> = {}
  const push = (col: string, item: Base) => { (cols[col] ||= []).push(item) }
  const base = (id: string, vis: Visibility, ts?: number) => ({ id, by: me, vis, ts: ts || now, updated: now })

  // Hábitos: los "solo de X" y los propios de equipo; los comunes se copian para cada uno.
  const habits = c.habits || []
  const checksIn = c.checks || []
  const firstCheck = checksIn.map(x => x.date).filter(Boolean).sort()[0] || '2026-01-01'
  const habitMap = new Map<string, string>()
  for (const h of habits) {
    if (h.only && h.only !== me) continue
    if (h.team && me !== 'j') { habitMap.set(h.id, habitIdFor(h, me)); continue } // los de equipo los crea Juanda
    const id = habitIdFor(h, me)
    habitMap.set(h.id, id)
    push('habits', {
      ...base(id, 'compartido'),
      name: String(h.name || 'Hábito'), cat: CATS.includes(h.cat) ? h.cat : 'mente',
      pts: Math.min(5, Math.max(1, Number(h.pts) || 1)),
      days: Array.isArray(h.days) && h.days.length ? h.days : ALL_DAYS,
      team: !!h.team, order: Number(h.order) || 0, archived: !!h.archived, start: firstCheck,
    } as Habit)
  }

  const checks: Checks = {}
  for (const k of checksIn) {
    if (k.who !== me || !k.date) continue
    const out: Record<string, number> = {}
    for (const [hid, on] of Object.entries(k.done || {})) if (on && habitMap.has(hid)) out[habitMap.get(hid)!] = 1
    if (Object.keys(out).length) checks[`${k.date}_${me}`] = out
  }

  const moods: Moods = {}
  for (const m of c.moods || []) {
    if (m.who !== me || !m.date) continue
    const v = Math.min(6, Math.max(1, Math.round(Number(m.v) || 3)))
    const log = Array.isArray(m.log) && m.log.length ? m.log.map((l: any) => ({ t: Number(l.t) || now, v })) : [{ t: now, v }]
    moods[`${m.date}_${me}`] = { v, reasons: [], note: '', shareDetail: false, log } as MoodDay
  }

  for (const n of c.notes || []) {
    if (n.by !== me) continue
    const kind = ['mensaje', 'foto', 'gratitud', 'reto'].includes(n.kind) ? n.kind : 'mensaje'
    const replies = (Array.isArray(n.replies) ? n.replies : [])
      .filter((r: any) => r && r.text && (r.by === 'j' || r.by === 's'))
      .map((r: any) => ({ by: r.by, text: String(r.text), ts: Number(r.ts) || now }))
    push('posts', {
      ...base(oid(n.id), 'compartido', n.ts), kind: n.img ? 'foto' : kind,
      text: String(n.text || n.cap || ''), ...(n.img ? { img: n.img } : {}), ...(n.until ? { until: n.until } : {}),
      rx: {}, replies, pin: !!n.pin, seen: { j: now, s: now },
    } as Base)
  }

  for (const e of c.events || []) {
    if (e.by !== me || !e.date || !e.title) continue
    const rep: Repeat = e.yearly ? 'y' : REPS.includes(e.rep) ? e.rep : ''
    push('events', {
      ...base(oid(e.id), e.for === 'b' ? 'juntos' : 'compartido'),
      title: String(e.title), date: e.date, ...(e.time ? { time: e.time } : {}), ...(e.end ? { end: e.end } : {}),
      ...(e.place ? { place: e.place } : {}), ...(e.notes ? { notes: e.notes } : {}),
      kind: KINDS[e.kind] || 'personal', rep, warn: Number(e.warn) || 0,
    } as Base)
  }

  // Universidad (era de Saimar): privada por defecto.
  if (me === 's') {
    for (const u of c.uni || []) {
      if (u.type === 'materia') {
        const sched = (Array.isArray(u.slots) ? u.slots : []).map((s: any) => `${['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][s.d] || ''} ${s.s || ''}${s.e ? '–' + s.e : ''}`.trim()).join(', ')
        push('courses', { ...base(oid(u.id), 'privado', u.ts), name: String(u.name || 'Materia'), credits: Number(u.credits) || 0, prof: String(u.teacher || ''), sched } as Base)
      } else if (u.type === 'eval') {
        push('grades', { ...base(oid(u.id), 'privado', u.ts), course: oid(u.mat), name: String(u.name || u.title || 'Nota'), weight: Number(u.p) || 0, ...(u.g != null ? { grade: Number(u.g) } : {}) } as Base)
      } else if (u.type === 'item' && u.date) {
        const tag = u.k === 'parcial' ? 'Parcial' : u.k === 'tarea' ? 'Tarea' : 'Pendiente'
        push('events', { ...base(oid(u.id), 'privado', u.ts), title: `${tag}: ${u.title || ''}`.trim(), date: u.date, ...(u.time ? { time: u.time } : {}), ...(u.note ? { notes: u.note } : {}), kind: 'u', rep: '', warn: u.k === 'parcial' ? 3 : 1 } as Base)
      }
    }
  }

  for (const p of c.prayers || []) {
    if (p.by !== me || !p.text) continue
    push('prayers', { ...base(oid(p.id), 'privado', p.ts), text: String(p.text), for: String(p.cat || ''), ...(p.answered ? { answered: p.at || 'sí' } : {}), note: '' } as Base)
  }

  const avatar = old.config?.avatars?.[me]
  const counts = Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, v.length]))
  counts.checks = Object.keys(checks).length
  counts.moods = Object.keys(moods).length
  return { cols, checks, moods, ...(typeof avatar === 'string' && avatar ? { avatar } : {}), counts }
}

/** Junta el plan con lo que ya existe sin pisar nada: solo añade ids o días que no estén. */
export function mergeList<T extends Base>(existing: T[], incoming: T[]): T[] {
  const have = new Set(existing.map(i => i.id))
  return [...existing, ...incoming.filter(i => !have.has(i.id))]
}
export function mergeDays<T>(existing: Record<string, T>, incoming: Record<string, T>): Record<string, T> {
  const out = { ...existing }
  for (const [k, v] of Object.entries(incoming)) if (!(k in out)) out[k] = v
  return out
}
