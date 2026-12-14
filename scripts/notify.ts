/**
 * Envío programado de notificaciones push (GitHub Actions, cada 20 minutos).
 * Lee Firestore con la cuenta de servicio, calcula qué avisar y lo manda por FCM.
 * Uso: TZ=America/Bogota FIREBASE_SERVICE_ACCOUNT='{...}' npx tsx --import ./scripts/shim.mjs scripts/notify.ts [--dry]
 */
import { cert, initializeApp } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import type { Person } from '../src/data/types'
import { DEFAULT_PREFS, allowed, compute, type Prefs } from '../src/logic/notify'

const dry = process.argv.includes('--dry')
const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}')
initializeApp({ credential: cert(sa), projectId: sa.project_id })
const db = getFirestore()

interface Device { token: string; prefs?: Partial<Prefs> }

async function main() {
  const now = new Date()
  const metaRef = db.doc('meta/notify')
  const meta = (await metaRef.get()).data()
  let last = meta?.lastRun ? new Date(meta.lastRun) : new Date(now.getTime() - 25 * 60e3)
  if (now.getTime() - last.getTime() > 2 * 3600e3) last = new Date(now.getTime() - 25 * 60e3) // tras una pausa larga, no inundar

  const items = (await db.collection('items').get()).docs.map(d => d.data() as { col: string; by: Person; data: any })
  const col = (c: string) => items.filter(i => i.col === c).map(i => i.data)
  const doc = async (k: string, fb: any) => (await db.doc(`docs/${k}`).get()).data()?.v ?? fb
  const profiles = await doc('profiles', {}), settings = await doc('settings', {})
  const names = { j: profiles.j?.name ?? 'Juanda', s: profiles.s?.name ?? 'Saimar' } as Record<Person, string>
  const notes = compute({ prayed: col('prayedfor'), budgets: items.filter(i => i.col === 'budgets').map(i => ({ ...i.data, by: i.by })), txs: items.filter(i => i.col === 'tx').map(i => ({ ...i.data, by: i.by })), moods: await doc('moods', {}), marks: meta?.marks ?? {}, habits: col('habits'), events: col('events'), posts: col('posts'), checks: await doc('checks', {}), names, since: settings.since ?? '2024-12-14' }, now, last)

  const devices = items.filter(i => i.col === 'devices').map(i => ({ ...(i.data as Device), who: i.by, docId: `devices~${i.data.id}` }))
  let sent = 0
  const newMarks: Record<string, string> = {}
  for (const n of notes) {
    for (const dv of devices.filter(d => d.who === n.who)) {
      const prefs = { ...DEFAULT_PREFS, ...dv.prefs }
      if (!allowed(n, prefs, now)) continue
      if (dry) { console.log('[dry]', n.who, n.title, '|', n.body); continue }
      try {
        await getMessaging().send({ token: dv.token, webpush: { headers: { Urgency: 'high', TTL: '7200' }, data: { title: n.title, body: n.body, url: n.url, tag: n.tag }, fcmOptions: { link: n.url } } })
        sent++
        if (n.mark) newMarks[n.mark] = now.toISOString()
      } catch (e: any) {
        console.error('send failed', n.who, e.code)
        if (e.code === 'messaging/registration-token-not-registered' || e.code === 'messaging/invalid-argument') await db.doc(`items/${dv.docId}`).delete()
      }
    }
  }
  console.log(`window ${last.toISOString()} → ${now.toISOString()}: ${notes.length} notes, ${sent} sent, ${devices.length} devices`)
  if (!dry) await metaRef.set({ lastRun: now.toISOString(), at: FieldValue.serverTimestamp(), marks: { ...(meta?.marks ?? {}), ...newMarks } })
}
main().catch(e => { console.error(e); process.exit(1) })
