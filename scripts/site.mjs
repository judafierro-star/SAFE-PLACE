// Dirección bonita: crea el sitio de Hosting si falta, autoriza su dominio para entrar con Google
// y escribe firebase.site.json (misma configuración que firebase.json, para ese sitio).
// Uso: FIREBASE_SERVICE_ACCOUNT='{...}' node scripts/site.mjs nuestro-safeplace
import { readFileSync, writeFileSync } from 'node:fs'
import { GoogleAuth } from 'google-auth-library'

const site = process.argv[2]
const credentials = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}')
const P = `projects/${credentials.project_id}`
const c = await new GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/cloud-platform', 'https://www.googleapis.com/auth/firebase'] }).getClient()
const die = (what, e) => { console.log(`::error::${what}: ${e.response?.status ?? ''} ${e.response?.data?.error?.message ?? e.message}`); process.exit(1) }

const H = `https://firebasehosting.googleapis.com/v1beta1/${P}/sites`
const sites = (await c.request({ url: H }).catch(e => die('listar sitios', e))).data.sites ?? []
if (!sites.some(s => s.name.endsWith('/' + site))) {
  await c.request({ url: `${H}?siteId=${site}`, method: 'POST', data: {} }).catch(e => die('crear sitio', e))
  console.log('Sitio creado:', site)
}

const A = `https://identitytoolkit.googleapis.com/admin/v2/${P}/config`, domain = `${site}.web.app`
const domains = (await c.request({ url: A }).catch(e => die('leer dominios', e))).data.authorizedDomains
if (!Array.isArray(domains) || !domains.length) die('leer dominios', new Error('lista vacía; no se toca'))
if (!domains.includes(domain)) {
  await c.request({ url: `${A}?updateMask=authorizedDomains`, method: 'PATCH', data: { authorizedDomains: [...domains, domain] } }).catch(e => die('autorizar dominio', e))
  console.log('Dominio autorizado:', domain)
}

const cfg = JSON.parse(readFileSync('firebase.json', 'utf8'))
writeFileSync('firebase.site.json', JSON.stringify({ hosting: { site, ...cfg.hosting } }))
