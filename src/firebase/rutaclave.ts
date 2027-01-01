/** Clave con la que Claude entra solo a Nuestra ruta. Se muestra una vez; en la nube queda la huella (docs/rutaclave). */
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { cloudWho } from './gift'
import { cloudDb } from './sync'

const ref = () => { const d = cloudDb(); if (!d || !cloudWho()) throw new Error('sin cuenta'); return doc(d, 'docs', 'rutaclave') }

export const claveRuta = {
  puede: () => cloudWho() === 'j',
  hay: async () => !!(await getDoc(ref())).data()?.h,
  crea: async () => {
    const t = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(33)))).replace(/\+/g, '-').replace(/\//g, '_')
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('')
    await setDoc(ref(), { h, ts: Date.now() })
    return t
  },
}
