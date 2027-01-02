/** Copia en el teléfono de las fotos de la nube (IndexedDB), para verlas sin internet. */
const DB = 'safe-place-fotos', ST = 'fotos'
const memoria = new Map<string, string>()
let abierta: Promise<IDBDatabase | null> | null = null

function abrir() {
  return abierta ??= new Promise<IDBDatabase | null>(ok => {
    if (typeof indexedDB === 'undefined') return ok(null)
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(ST)
    r.onsuccess = () => ok(r.result)
    r.onerror = () => ok(null)
  })
}

export async function leerCopia(ref: string): Promise<string | undefined> {
  if (memoria.has(ref)) return memoria.get(ref)
  const db = await abrir()
  if (!db) return undefined
  return new Promise(ok => {
    const r = db.transaction(ST).objectStore(ST).get(ref)
    r.onsuccess = () => { if (r.result) memoria.set(ref, r.result); ok(r.result) }
    r.onerror = () => ok(undefined)
  })
}

export async function guardarCopia(ref: string, dataUrl: string) {
  memoria.set(ref, dataUrl)
  const db = await abrir()
  if (!db) return
  try { db.transaction(ST, 'readwrite').objectStore(ST).put(dataUrl, ref) } catch { /* sin espacio: se vuelve a bajar */ }
}

export async function quitarCopia(ref: string) {
  memoria.delete(ref)
  const db = await abrir()
  db?.transaction(ST, 'readwrite').objectStore(ST).delete(ref)
}
