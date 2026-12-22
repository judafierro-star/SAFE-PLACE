/**
 * Genera los .ics de cada persona en dist/cal/<token>.ics (se despliegan con el Hosting).
 * Uso: TZ=America/Bogota FIREBASE_SERVICE_ACCOUNT='{...}' ICAL_TOKEN_J=... ICAL_TOKEN_S=... npx tsx --import ./scripts/shim.mjs scripts/ical.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { cert, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import type { Person } from '../src/data/types'
import type { Ev } from '../src/logic/agenda'
import { buildICS } from '../src/logic/ical'

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}')
initializeApp({ credential: cert(sa), projectId: sa.project_id })
const db = getFirestore()
const tokens: Record<Person, string | undefined> = { j: process.env.ICAL_TOKEN_J, s: process.env.ICAL_TOKEN_S }

async function main() {
  const events = (await db.collection('items').where('col', '==', 'events').get()).docs.map(d => { const x = d.data(); return { ...x.data, by: x.by, vis: x.vis ?? x.data?.vis } as Ev })
  mkdirSync('dist/cal', { recursive: true })
  for (const p of ['j', 's'] as Person[]) {
    const tk = tokens[p]
    if (!tk || tk.length < 24) { console.warn(`ICAL_TOKEN_${p.toUpperCase()} ausente o corto (<24): se omite`); continue }
    writeFileSync(`dist/cal/${tk}.ics`, buildICS(events, p, p === 'j' ? 'Safe Place · Juanda' : 'Safe Place · Saimar'))
    // Registro privado: el enlace incluye eventos privados, así que solo lo lee su dueño.
    const now = Date.now()
    await db.doc(`items/icallinks~cal-${p}`).set({ col: 'icallinks', by: p, vis: 'privado', data: { id: `cal-${p}`, by: p, vis: 'privado', ts: now, updated: now, token: tk } })
    console.log(`cal ${p}: ${events.length} eventos en total`)
  }
}
main().catch(e => { console.error(e); process.exit(1) })
