/** Avisos: `avisos` revisa cada 5 minutos, todo el día (de noche solo las casillas); `alInstante` avisa apenas se guarda algo. */
import '../../scripts/shim.mjs'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { onDocumentWritten } from 'firebase-functions/v2/firestore'
import { sendDue, sendNow } from './send'

process.env.TZ = 'America/Bogota'
initializeApp()

export const avisos = onSchedule(
  { region: 'us-central1', schedule: '1-59/5 * * * *', timeZone: 'America/Bogota', memory: '256MiB', timeoutSeconds: 60, maxInstances: 1, retryCount: 0 },
  async () => { console.log(await sendDue(getFirestore(), getMessaging())) },
)

export const alInstante = onDocumentWritten(
  { region: 'us-central1', document: 'items/{id}', memory: '256MiB', timeoutSeconds: 30, maxInstances: 2, retry: false },
  async e => { console.log(await sendNow(getFirestore(), getMessaging(), e.data?.before.data() as any, e.data?.after.data() as any)) },
)
