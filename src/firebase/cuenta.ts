/** Cuenta de Google de este teléfono y confirmación de identidad para las claves. Se carga aparte: trae Firebase. */
import { initializeApp } from 'firebase/app'
import { browserPopupRedirectResolver, GoogleAuthProvider, inMemoryPersistence, initializeAuth, onAuthStateChanged, signInWithPopup, signOut, type Auth } from 'firebase/auth'
import type { Person } from '../data/types'
import { auth } from './app'
import { firebaseConfig } from './config'
import { UIDS } from './sync'

/** null: sin cuenta · 'otra': una cuenta sin acceso a la app. Funciona sin internet: la sesión de Google queda en el teléfono. */
export type Cuenta = Person | 'otra' | null
const quien = (u: { uid: string } | null): Cuenta => (u ? UIDS[u.uid] ?? 'otra' : null)

export async function phoneAccount(): Promise<Cuenta> {
  await auth.authStateReady()
  return quien(auth.currentUser)
}
export const watchAccount = (cb: (c: Cuenta) => void) => onAuthStateChanged(auth, u => cb(quien(u)))

// La confirmación usa una conexión aparte, solo en memoria: no cambia la cuenta conectada en el teléfono.
let check: Auth | null = null
/** Se llama al mostrar la pantalla: así la ventana de Google abre en el mismo toque y el iPhone no la bloquea. */
export const prepareConfirm = () => (check ??= initializeAuth(initializeApp(firebaseConfig, 'confirmar'), { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver }))

/** Abre Google y dice de quién es la cuenta con la que se entró. */
export async function confirmGoogle(): Promise<Cuenta> {
  const a = prepareConfirm(), p = new GoogleAuthProvider()
  p.setCustomParameters({ prompt: 'select_account' })
  const { user } = await signInWithPopup(a, p)
  await signOut(a)
  return quien(user)
}
