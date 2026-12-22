/** Función programada: revisa los avisos cada 5 minutos, de 6:00 a 23:59 en Colombia. */
import '../../scripts/shim.mjs'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { sendDue } from './send'

process.env.TZ = 'America/Bogota'
initializeApp()

export const avisos = onSchedule(
  { region: 'us-central1', schedule: '*/5 6-23 * * *', timeZone: 'America/Bogota', memory: '256MiB', timeoutSeconds: 60, maxInstances: 1, retryCount: 0 },
  async () => { console.log(await sendDue(getFirestore(), getMessaging())) },
)
