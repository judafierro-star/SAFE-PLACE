// Sube firestore.rules con la cuenta de servicio (API de Firebase Rules).
// Uso: FIREBASE_SERVICE_ACCOUNT='{...}' node scripts/deploy-rules.mjs
import { readFileSync } from 'node:fs'
import { GoogleAuth } from 'google-auth-library'

const credentials = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}')
const P = `projects/${credentials.project_id}`, B = 'https://firebaserules.googleapis.com/v1/'
const c = await new GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/firebase'] }).getClient()
const rs = await c.request({ url: B + P + '/rulesets', method: 'POST', data: { source: { files: [{ name: 'firestore.rules', content: readFileSync('firestore.rules', 'utf8') }] } } })
const name = `${P}/releases/cloud.firestore`
await c.request({ url: B + name, method: 'PATCH', data: { release: { name, rulesetName: rs.data.name } } })
console.log('Rules released:', rs.data.name)
