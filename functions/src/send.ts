/**
 * Calcula y manda los avisos pendientes. Lo usan la función de Firebase (cada 5 minutos)
 * y el respaldo en GitHub Actions (scripts/notify.ts).
 */
import { FieldValue, type Firestore } from 'firebase-admin/firestore'
import type { Messaging } from 'firebase-admin/messaging'
import type { Person } from '../../src/data/types'
import { DEFAULT_PREFS, allowed, compute, hm, inQuiet, type Prefs } from '../../src/logic/notify'

interface Item { col: string; by: Person; data: any }
interface Options { dry?: boolean; /** No hacer nada si ya se revisó hace menos de estos minutos. */ skipIfWithin?: number }
const MAX = 14 * 3600e3
const GIFT_FROM = Date.UTC(2026, 11, 30, 10)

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
    if (!allowed(n, dv.prefs, now)) continue
    if (opt.dry) { console.log('[dry]', n.who, n.type); continue }
    try {
      await messaging.send({ token: dv.token, webpush: { headers: { Urgency: 'high', TTL: '7200' }, data: { title: n.title, body: n.body, url: n.url, tag: n.tag }, fcmOptions: { link: n.url } } })
      sent++
      if (n.mark) marks[n.mark] = now.toISOString()
    } catch (e: any) {
      console.error('send failed', n.who, e.code)
      if (e.code === 'messaging/registration-token-not-registered' || e.code === 'messaging/invalid-argument') await db.doc(`items/${dv.docId}`).delete()
    }
  }
  if (!opt.dry) await metaRef.set({ lastRun: now.toISOString(), at: FieldValue.serverTimestamp(), marks: { ...(meta?.marks ?? {}), ...marks } })
  return `window ${last.toISOString()} → ${now.toISOString()}: ${notes.length} notes, ${sent} sent, ${devices.length} devices`
}
