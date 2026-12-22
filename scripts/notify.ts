/**
 * Respaldo de los avisos en GitHub Actions: solo actúa si la función de Firebase no ha revisado hace poco.
 * Uso: TZ=America/Bogota FIREBASE_SERVICE_ACCOUNT='{...}' npx tsx --import ./scripts/shim.mjs scripts/notify.ts [--dry]
 */
import { cert, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { sendDue } from '../functions/src/send'

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}')
initializeApp({ credential: cert(sa), projectId: sa.project_id })
sendDue(getFirestore(), getMessaging(), new Date(), { dry: process.argv.includes('--dry'), skipIfWithin: 12 })
  .then(r => console.log(r)).catch(e => { console.error(e); process.exit(1) })
