/**
 * Calcula y manda los avisos pendientes. Lo usan la función de Firebase (cada 5 minutos)
 * y el respaldo en GitHub Actions (scripts/notify.ts).
 */
import { FieldValue, type Firestore } from 'firebase-admin/firestore'
import type { Messaging } from 'firebase-admin/messaging'
import type { Person } from '../../src/data/types'
import { porAvisar } from '../../src/logic/espera'
import { DEFAULT_PREFS, allowed, compute, hm, inQuiet, type Note, type Prefs } from '../../src/logic/notify'

interface Item { col: string; by: Person; data: any }
interface Options { dry?: boolean; /** No hacer nada si ya se revisó hace menos de estos minutos. */ skipIfWithin?: number }
const MAX = 14 * 3600e3
const GIFT_FROM = Date.UTC(2026, 11, 30, 10)

/** Marca de un aviso que ya salió al instante, para que la revisión no lo repita. */
const instantMark = (n: Note) => `now-${n.tag}`
const message = (token: string, n: Note) => ({ token, webpush: { headers: { Urgency: 'high', TTL: '7200' }, data: { title: n.title, body: n.body, url: n.url, tag: n.tag }, fcmOptions: { link: n.url } } })

/** ¿La ventana (last, now] incluye esta hora de hoy? */
const crosses = (h: number, last: Date, now: Date) => { const d = new Date(now); d.setHours(h, 0, 0, 0); return d > last && d <= now }

export async function sendDue(db: Firestore, messaging: Pick<Messaging, 'send'>, now = new Date(), opt: Options = {}) {
  const metaRef = db.doc('meta/notify')
  const meta = (await metaRef.get()).data()
  let last = meta?.lastRun ? new Date(meta.lastRun) : new Date(now.getTime() - 25 * 60e3)
  if (opt.skipIfWithin && now.getTime() - last.getTime() < opt.skipIfWithin * 60e3) return 'already checked recently'
  if (now.getTime() - last.getTime() > MAX) last = new Date(now.getTime() - MAX)

  const marks: Record<string, string> = {}
  const items = new Map<string, Item>()
  const load = async (cols: string[]) => (await db.collection('items').where('col', 'in', cols).get()).docs.forEach(d => items.set(d.id, d.data() as Item))
  await load(['devices'])
  const devices = [...items].map(([docId, i]) => ({ token: i.data.token as string, prefs: { ...DEFAULT_PREFS, ...i.data.prefs } as Prefs, who: i.by, docId }))
  if (!devices.length) return 'no devices'
  // Casillas que se acaban de abrir: se avisan aunque sea medianoche, una vez por hora de apertura.
  const doors: { at: number; secret?: boolean }[] = now.getTime() < GIFT_FROM ? [] : (await db.doc('gift/_meta').get()).data()?.data?.cards ?? []
  const at = Math.max(0, ...doors.filter(c => !c.secret).map(c => c.at).filter(t => t <= now.getTime() && t > now.getTime() - 3 * 3600e3)), giftMark = `gift-${at}`
  if (at && !meta?.marks?.[giftMark] && !opt.dry) {
    const n = doors.filter(c => c.at === at && !c.secret).length
    let ok = false
    for (const dv of devices.filter(d => d.who === 's')) {
      try {
        await messaging.send({ token: dv.token, webpush: { headers: { Urgency: 'high', TTL: '21600' }, data: { title: '💜 Hay algo para ti', body: n === 1 ? 'Se abrió una casilla' : `Se abrieron ${n} casillas`, url: '/?go=hoy', tag: giftMark }, fcmOptions: { link: '/?go=hoy' } } })
        ok = true
      } catch (e: any) { console.error('gift push failed', e.code) }
    }
    if (ok) { marks[giftMark] = now.toISOString(); await metaRef.set({ marks }, { merge: true }) }
  }

  // Cuenta regresiva del 30: cada pista se avisa una vez a s cuando abre, sin mirar preferencias.
  const pista = porAvisar(now.getTime()), pMark = `pista-${pista?.i}`
  if (pista && !meta?.marks?.[pMark] && !opt.dry) {
    let ok = false
    for (const dv of devices.filter(d => d.who === 's')) {
      try { await messaging.send({ token: dv.token, webpush: { headers: { Urgency: 'high', TTL: '4800' }, data: { title: '🎁 Se abrió una pista', body: pista.av, url: '/?go=hoy', tag: pMark }, fcmOptions: { link: '/?go=hoy' } } }); ok = true } catch (e: any) { console.error('pista push failed', e.code) }
    }
    if (ok) { marks[pMark] = now.toISOString(); await metaRef.set({ marks }, { merge: true }) }
  }

  // En horas de silencio de todos no se avanza la marca: lo de la noche llega en la mañana.
  if (devices.every(d => inQuiet(hm(now), d.prefs))) return 'quiet hours: window kept'

  // Pocas lecturas: hábitos y eventos siempre; del resto, solo lo que cambió desde la última revisión.
  await load(['habits', 'events'])
  ;(await db.collection('items').where('data.updated', '>', last.getTime()).get()).docs.forEach(d => items.set(d.id, d.data() as Item))
  const changed = (c: string) => [...items.values()].some(i => i.col === c)
  if (crosses(7, last, now)) await load(['posts']) // sorpresas programadas para hoy
  if (changed('tx') || changed('budgets') || crosses(9, last, now)) await load(['tx', 'budgets'])

  const col = (c: string) => [...items.values()].filter(i => i.col === c).map(i => ({ ...i.data, by: i.by }))
  const doc = async (k: string, fb: any) => (await db.doc(`docs/${k}`).get()).data()?.v ?? fb
  const [profiles, settings, moods, checks] = await Promise.all([doc('profiles', {}), doc('settings', {}), doc('moods', {}), doc('checks', {})])
  const names = { j: profiles.j?.name ?? 'Juanda', s: profiles.s?.name ?? 'Saimar' } as Record<Person, string>
  const notes = compute({
    habits: col('habits'), events: col('events'), posts: col('posts'), prayed: col('prayedfor'), budgets: col('budgets'), txs: col('tx'),
    giftLogs: col('cumple'), moods, checks, marks: meta?.marks ?? {}, names, since: settings.since ?? '2024-12-14',
  }, now, last)

  let sent = 0
  for (const n of notes) for (const dv of devices.filter(d => d.who === n.who)) {
    if (meta?.marks?.[instantMark(n)]) continue
    if (!allowed(n, dv.prefs, now)) continue
    if (opt.dry) { console.log('[dry]', n.who, n.type); continue }
    try {
      await messaging.send(message(dv.token, n))
      sent++
      if (n.mark) marks[n.mark] = now.toISOString()
    } catch (e: any) {
      console.error('send failed', n.who, e.code)
      if (e.code === 'messaging/registration-token-not-registered' || e.code === 'messaging/invalid-argument') await db.doc(`items/${dv.docId}`).delete()
    }
  }
  // Las marcas de avisos instantáneos solo sirven unos días.
  const old = Object.fromEntries(Object.entries(meta?.marks ?? {}).filter(([k, v]) => !k.startsWith('now-') || now.getTime() - new Date(v as string).getTime() < 2 * 864e5))
  if (!opt.dry) await metaRef.set({ lastRun: now.toISOString(), at: FieldValue.serverTimestamp(), marks: { ...old, ...marks } })
  return `window ${last.toISOString()} → ${now.toISOString()}: ${notes.length} notes, ${sent} sent, ${devices.length} devices`
}

/** Lo que se avisa apenas ocurre; el resto (horas, presupuesto, ánimo) lo ve la revisión programada. */
export const INSTANT = ['posts', 'prayedfor', 'cumple']

/** Aviso inmediato por un dato que se acaba de guardar: mensaje, respuesta, «Oré por ti» o respuesta a una casilla. */
export async function sendNow(db: Firestore, messaging: Pick<Messaging, 'send'>, before: Item | undefined, after: Item | undefined, now = new Date()) {
  if (!after || !INSTANT.includes(after.col)) return 'nothing'
  const newest = (i?: Item) => Math.max(0, ...(i?.data?.replies ?? []).map((r: any) => r.ts))
  const ts: number = !before ? after.data.ts : after.col === 'posts' && newest(after) > newest(before) ? newest(after) : 0
  // Lo viejo (una importación o un celular que estuvo días sin internet) no se avisa como nuevo.
  if (!ts || now.getTime() - ts > 6 * 3600e3) return 'nothing'
  const item = { ...after.data, by: after.by }
  const all = async (col: string) => (await db.collection('items').where('col', 'in', [col]).get()).docs
  const [devs, prof, metaDoc] = await Promise.all([all('devices'), db.doc('docs/profiles').get(), db.doc('meta/notify').get()])
  const profiles = prof.data()?.v ?? {}, sent = metaDoc.data()?.marks ?? {}
  const at = new Date(Math.max(now.getTime(), ts)) // el reloj del celular puede ir un poco adelantado
  const notes = compute({
    habits: [], events: [], checks: {}, since: '2024-12-14', names: { j: profiles.j?.name ?? 'Juanda', s: profiles.s?.name ?? 'Saimar' },
    posts: after.col === 'posts' ? [item] : [], prayed: after.col === 'prayedfor' ? [item] : [], giftLogs: after.col === 'cumple' ? [item] : [],
  }, at, new Date(ts - 1)).filter(n => ['muro', 'respuestas', 'ore'].includes(n.type) && !n.tag.startsWith('g-') && !sent[instantMark(n)])
  let ok = 0
  for (const n of notes) for (const d of devs) {
    const dv = d.data() as Item, prefs = { ...DEFAULT_PREFS, ...dv.data.prefs } as Prefs
    if (dv.by !== n.who || !allowed(n, prefs, now)) continue
    try {
      await messaging.send(message(dv.data.token, n)); ok++
      await db.doc('meta/notify').set({ marks: { [instantMark(n)]: now.toISOString() } }, { merge: true })
    } catch (e: any) { console.error('instant send failed', n.who, e.code) }
  }
  return `${ok} sent`
}
