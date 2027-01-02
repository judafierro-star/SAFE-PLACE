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

// Reglas de las fotos. Mientras Storage no esté activado solo se avisa y la publicación sigue.
try {
  const st = await c.request({ url: B + P + '/rulesets', method: 'POST', data: { source: { files: [{ name: 'storage.rules', content: readFileSync('storage.rules', 'utf8') }] } } })
  const sn = `${P}/releases/firebase.storage/${credentials.project_id}.firebasestorage.app`
  try { await c.request({ url: B + sn, method: 'PATCH', data: { release: { name: sn, rulesetName: st.data.name } } }) }
  catch (e) {
    if (e.response?.status !== 404) throw e
    await c.request({ url: B + P + '/releases', method: 'POST', data: { name: sn, rulesetName: st.data.name } })
  }
  console.log('Storage rules released:', st.data.name)
} catch (e) {
  console.log('::warning::No se publicaron las reglas de fotos (¿Storage sin activar?):', e.message)
  // Con las fotos encendidas no se publica la app sin sus reglas.
  if (/FOTOS_NUBE: boolean = true/.test(readFileSync('src/logic/fotos.ts', 'utf8'))) process.exit(1)
}
