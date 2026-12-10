import { useDoc, getDoc, setDoc, patchDoc } from '../data/store'
import type { Profile, Who } from '../data/types'

export const DEFAULT_PROFILES: Record<Who, Profile> = {
  j: { who: 'j', name: 'Juanda', short: 'JF', theme: 'pitwall' },
  s: { who: 's', name: 'Saimar', short: 'SA', theme: 'girasol' },
  m: { who: 'm', name: 'Maestro', short: 'M', theme: 'maestro' },
}

export const useProfiles = () => useDoc<Record<Who, Profile>>('profiles', DEFAULT_PROFILES)

/** Quien esta usando este dispositivo (se guarda solo en este navegador). */
const SESSION = 'session'
export const useSession = () => useDoc<Who | null>(SESSION, null)
export const signIn = (w: Who) => setDoc(SESSION, w)
export const signOut = () => setDoc(SESSION, null)

export async function hashPin(who: Who, pin: string) {
  const data = new TextEncoder().encode(`safeplace:${who}:${pin}`)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function checkPin(who: Who, pin: string) {
  const p = getDoc('profiles', DEFAULT_PROFILES)[who]
  return !p.pinHash || p.pinHash === (await hashPin(who, pin))
}

export async function setPin(who: Who, pin: string | null) {
  const all = getDoc('profiles', DEFAULT_PROFILES)
  const pinHash = pin ? await hashPin(who, pin) : undefined
  patchDoc('profiles', DEFAULT_PROFILES, { [who]: { ...all[who], pinHash } } as Partial<Record<Who, Profile>>)
}
