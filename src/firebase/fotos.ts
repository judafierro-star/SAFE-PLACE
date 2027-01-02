/** Firebase Storage. Se carga solo cuando hace falta una foto. Nunca usa enlaces públicos. */
import { doc, getFirestore, runTransaction } from 'firebase/firestore'
import type { Nube } from '../data/fotos'
import { rutaDe } from '../logic/fotos'
import { fbApp } from './app'

async function sdk() {
  const s = await import('firebase/storage')
  const st = s.getStorage(fbApp)
  st.maxUploadRetryTime = 60_000
  st.maxOperationRetryTime = 30_000
  return { s, en: (ref: string) => s.ref(st, rutaDe(ref)) }
}

const aTexto = (b: Blob) => new Promise<string>((ok, mal) => {
  const r = new FileReader()
  r.onload = () => ok(r.result as string); r.onerror = () => mal(r.error); r.readAsDataURL(b)
})

export const nubeFotos: Nube = {
  async subir(ref, dataUrl, meta) {
    const { s, en } = await sdk()
    const contentType = dataUrl.slice(5, dataUrl.indexOf(';'))
    await s.uploadString(en(ref), dataUrl, 'data_url', { contentType, customMetadata: { ...meta } })
  },
  async bajar(ref) { const { s, en } = await sdk(); return aTexto(await s.getBlob(en(ref))) },
  async marcar(ref, meta) { const { s, en } = await sdk(); await s.updateMetadata(en(ref), { customMetadata: { ...meta } }) },
  async borrar(ref) { const { s, en } = await sdk(); await s.deleteObject(en(ref)) },
  cambiar(col, id, campo, antes, ref, updated) {
    const d = getFirestore(fbApp), registro = doc(d, 'items', `${col}~${id}`)
    return runTransaction(d, async t => {
      if ((await t.get(registro)).data()?.data?.[campo] !== antes) return false
      t.update(registro, { [`data.${campo}`]: ref, 'data.updated': updated })
      return true
    })
  },
}
