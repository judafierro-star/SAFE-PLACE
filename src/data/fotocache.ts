/** Copia en el teléfono de las fotos de la nube (IndexedDB), para verlas sin internet. */
const DB = 'safe-place-fotos', ST = 'fotos'
const memoria = new Map<string, string>()
/** Solo las últimas: con muchas fotos en memoria el teléfono cierra la app. */
const recordar = (ref: string, d: string) => { memoria.delete(ref); memoria.set(ref, d); if (memoria.size > 30) memoria.delete(memoria.keys().next().value!) }
let abierta: Promise<IDBDatabase | null> | null = null

function abrir() {
  return abierta ??= new Promise<IDBDatabase | null>(ok => {
    if (typeof indexedDB === 'undefined') return ok(null)
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(ST)
    r.onsuccess = () => { r.result.onclose = () => { abierta = null }; ok(r.result) } // Safari la cierra en segundo plano
    r.onerror = () => ok(null)
  })
}

async function usar<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const db = await abrir()
  if (!db) return undefined
  try {
    return await new Promise(ok => {
      const r = f(db.transaction(ST, modo).objectStore(ST))
      r.onsuccess = () => ok(r.result)
      r.onerror = () => ok(undefined)
    })
  } catch { abierta = null; return undefined } // conexión cerrada: la próxima vez se abre otra
}

export async function leerCopia(ref: string): Promise<string | undefined> {
  const d = memoria.get(ref) ?? await usar<string>('readonly', s => s.get(ref))
  if (d) recordar(ref, d)
  return d
}

export async function guardarCopia(ref: string, dataUrl: string) {
  recordar(ref, dataUrl)
  await usar('readwrite', s => s.put(dataUrl, ref)) // sin espacio: se vuelve a bajar
}

export async function quitarCopia(ref: string) {
  memoria.delete(ref)
  await usar('readwrite', s => s.delete(ref))
}
