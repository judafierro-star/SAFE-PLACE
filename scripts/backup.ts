/**
 * Respaldo cifrado de Firestore (colecciones docs, items y meta).
 *
 * Uso:
 *   Respaldar:  FIREBASE_SERVICE_ACCOUNT='{...}' BACKUP_KEY='frase-larga' npx tsx --import ./scripts/shim.mjs scripts/backup.ts [--out archivo.enc]
 *   A JSON:     BACKUP_KEY='...' npx tsx --import ./scripts/shim.mjs scripts/backup.ts --decrypt archivo.enc [--out salida.json]
 *   Restaurar:  CONFIRM=yes FIREBASE_SERVICE_ACCOUNT='{...}' BACKUP_KEY='...' npx tsx --import ./scripts/shim.mjs scripts/backup.ts --decrypt archivo.enc --restore
 *               (reescribe Firestore con el contenido del respaldo; sin CONFIRM=yes no hace nada)
 *
 * Crear el secreto BACKUP_KEY: genera una frase aleatoria (p. ej. `openssl rand -base64 32`),
 * guárdala en GitHub > Settings > Secrets and variables > Actions > New repository secret
 * con el nombre BACKUP_KEY, y guárdala TAMBIÉN en un gestor de contraseñas: sin ella el respaldo no se puede abrir.
 * El repo es público: nunca subas el .enc ni la clave al repo.
 *
 * Formato del .enc: "SPBK1" (5 bytes) | salt (16) | iv (12) | tag GCM (16) | datos (JSON gzip, AES-256-GCM, clave scrypt).
 */
import { cert, initializeApp } from 'firebase-admin/app'
import { getFirestore, Timestamp, type Firestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'

const MAGIC = Buffer.from('SPBK1')
const COLLECTIONS = ['docs', 'items', 'meta', 'gift', 'giftpics']
type Dump = Record<string, Record<string, unknown>>
const BUCKET = 'safe-place-d8586.firebasestorage.app'
type Archivo = { base64: string; contentType?: string; metadata?: Record<string, unknown> }

/** Archivos de las fotos (Storage). Si Storage aún no está activado no hay nada que copiar. */
async function exportFotos(): Promise<Record<string, Archivo>> {
  const out: Record<string, Archivo> = {}
  // Si algo de Storage falla, Firestore se respalda igual y la tarea termina en rojo.
  const fallo = (e: any) => { console.error('Error al copiar fotos:', e?.message ?? e); process.exitCode = 1 }
  try {
    const bucket = getStorage().bucket(BUCKET)
    if (!(await bucket.exists())[0]) { console.error('Storage sin activar: no hay fotos que respaldar aparte.'); return out }
    for (const f of (await bucket.getFiles({ prefix: 'fotos/' }))[0]) {
      try {
        const [buf] = await f.download()
        out[f.name] = { base64: buf.toString('base64'), contentType: f.metadata.contentType, metadata: f.metadata.metadata as Record<string, unknown> }
      } catch (e) { fallo(e) }
    }
  } catch (e) { fallo(e) }
  return out
}

const die = (msg: string): never => { console.error('Error: ' + msg); process.exit(1) }
const arg = (name: string) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined }
const has = (name: string) => process.argv.includes(name)

function key(salt: Buffer) {
  const pass = process.env.BACKUP_KEY
  if (!pass) die('falta la variable BACKUP_KEY (frase para cifrar/descifrar).')
  return scryptSync(pass!, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 128 * 1024 * 1024 })
}

export function encrypt(json: string): Buffer {
  const salt = randomBytes(16), iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key(salt), iv)
  const data = Buffer.concat([c.update(gzipSync(Buffer.from(json))), c.final()])
  return Buffer.concat([MAGIC, salt, iv, c.getAuthTag(), data])
}

export function decrypt(buf: Buffer): string {
  if (buf.length < 49 || !buf.subarray(0, 5).equals(MAGIC)) die('el archivo no es un respaldo válido de Safe Place.')
  const salt = buf.subarray(5, 21), iv = buf.subarray(21, 33), tag = buf.subarray(33, 49)
  try {
    const d = createDecipheriv('aes-256-gcm', key(salt), iv)
    d.setAuthTag(tag)
    return gunzipSync(Buffer.concat([d.update(buf.subarray(49)), d.final()])).toString()
  } catch { return die('no se pudo descifrar: BACKUP_KEY incorrecta o archivo dañado.') }
}

function getDb(): Firestore {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) die('falta FIREBASE_SERVICE_ACCOUNT (JSON de la cuenta de servicio de Firebase).')
  let sa: any
  try { sa = JSON.parse(raw!) } catch { return die('FIREBASE_SERVICE_ACCOUNT no es un JSON válido.') }
  if (!sa.project_id || !sa.private_key) die('FIREBASE_SERVICE_ACCOUNT no parece una cuenta de servicio (faltan project_id/private_key).')
  initializeApp({ credential: cert(sa), projectId: sa.project_id })
  return getFirestore()
}

// Timestamps de Firestore <-> JSON
const replacer = (_: string, v: any) => v instanceof Timestamp ? { __ts: v.toDate().toISOString() } : v
const reviver = (_: string, v: any) => v && typeof v === 'object' && Object.keys(v).length === 1 && typeof v.__ts === 'string' ? Timestamp.fromDate(new Date(v.__ts)) : v

async function exportAll(db: Firestore): Promise<string> {
  const dump: Dump = {}
  for (const c of COLLECTIONS) {
    dump[c] = {}
    for (const d of (await db.collection(c).get()).docs) if (!d.id.startsWith('caja_') && !(c === 'docs' && d.id.startsWith('papel'))) dump[c][d.id] = d.data() // el paquete pesa mucho y ya va cifrado; los papeles del viaje no salen a ningún respaldo
  }
  const counts = COLLECTIONS.map(c => `${c}=${Object.keys(dump[c]).length}`).join(' ')
  console.error(`Exportado: ${counts}`)
  const fotos = await exportFotos()
  console.error(`Fotos en Storage: ${Object.keys(fotos).length}`)
  return JSON.stringify({ app: 'safe-place', at: new Date().toISOString(), data: dump, fotos }, replacer)
}

async function restore(json: string) {
  if (process.env.CONFIRM !== 'yes') die('--restore reescribe Firestore. Repite con CONFIRM=yes si estás seguro.')
  const db = getDb()
  const { data: dump, fotos = {} } = JSON.parse(json, reviver) as { data: Dump; fotos?: Record<string, Archivo> }
  for (const [name, f] of Object.entries(fotos))
    await getStorage().bucket(BUCKET).file(name).save(Buffer.from(f.base64, 'base64'), { contentType: f.contentType, metadata: { metadata: f.metadata as Record<string, string> } })
  console.error(`Restauradas ${Object.keys(fotos).length} fotos.`)
  let n = 0
  for (const c of COLLECTIONS) for (const [id, data] of Object.entries(dump[c] ?? {})) { await db.collection(c).doc(id).set(data as any); n++ }
  console.error(`Restaurados ${n} documentos.`)
}

async function main() {
  if (has('--help') || has('-h')) {
    console.log('Uso: backup.ts [--out archivo.enc] | --decrypt archivo.enc [--out salida.json] [--restore]\nVer el comentario al inicio del archivo. Variables: FIREBASE_SERVICE_ACCOUNT, BACKUP_KEY, CONFIRM=yes (solo --restore).')
    return
  }
  const dec = arg('--decrypt')
  if (has('--decrypt') && !dec) die('--decrypt necesita un archivo.')
  if (dec) {
    let buf: Buffer
    try { buf = readFileSync(dec) } catch { return die(`no se puede leer ${dec}.`) }
    const json = decrypt(buf)
    if (has('--restore')) return restore(json)
    const out = arg('--out') ?? dec.replace(/\.enc$/, '') + '.json'
    writeFileSync(out, JSON.stringify(JSON.parse(json), null, 2), { mode: 0o600 })
    console.error(`Descifrado en ${out} (contiene datos privados: no lo subas al repo).`)
    return
  }
  if (!process.env.BACKUP_KEY) die('falta la variable BACKUP_KEY.')
  const db = getDb()
  const out = arg('--out') ?? `safe-place-backup-${new Date().toISOString().slice(0, 10)}.enc`
  writeFileSync(out, encrypt(await exportAll(db)), { mode: 0o600 })
  console.error(`Respaldo cifrado en ${out}`)
}
main().catch(e => { console.error('Error:', e?.message ?? e); process.exit(1) })
