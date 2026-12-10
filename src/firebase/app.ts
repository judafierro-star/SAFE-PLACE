import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut, type User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { firebaseConfig } from './config'

export const fbApp = initializeApp(firebaseConfig)
export const auth = getAuth(fbApp)

export async function googleSignIn() {
  const p = new GoogleAuthProvider()
  try { await signInWithPopup(auth, p) }
  catch (e: unknown) {
    const code = (e as { code?: string }).code
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') await signInWithRedirect(auth, p)
    else throw e
  }
}
export const googleSignOut = () => signOut(auth)

export function useFbUser() {
  const [u, setU] = useState<User | null | undefined>(auth.currentUser ?? undefined)
  useEffect(() => onAuthStateChanged(auth, setU), [])
  return u
}
