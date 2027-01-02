import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useDoc, getDoc, setDoc, patchDoc } from '../data/store'
import type { Person, Profile, Who } from '../data/types'
import type { Cuenta } from '../firebase/cuenta'

export const DEFAULT_PROFILES: Record<Who, Profile> = {
  j: { who: 'j', name: 'Juanda', short: 'JF', theme: 'pitwall' },
  s: { who: 's', name: 'Saimar', short: 'SA', theme: 'girasol' },
  m: { who: 'm', name: 'Maestro', short: 'M', theme: 'maestro' },
}

type Profiles = Record<Who, Profile>
const profilesNow = (): Profiles => ({ ...DEFAULT_PROFILES, ...getDoc<Partial<Profiles>>('profiles', DEFAULT_PROFILES) })
export function useProfiles(): Profiles {
  const p = useDoc<Partial<Profiles>>('profiles', DEFAULT_PROFILES)
  return useMemo(() => ({ ...DEFAULT_PROFILES, ...p }), [p])
}

/* ---------- quién está usando este dispositivo ---------- */
/** El perfil abierto se guarda en este navegador. Maestro no: vive en memoria y se cierra al salir de la app. */
const SESSION = 'session'
let maestro = false
const maestroListeners = new Set<() => void>()
const setMaestro = (v: boolean) => { maestro = v; maestroListeners.forEach(l => l()) }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && maestro) setMaestro(false) })

export function useSession(): Who | null {
  const saved = useDoc<Who | null>(SESSION, null)
  const m = useSyncExternalStore(l => { maestroListeners.add(l); return () => { maestroListeners.delete(l) } }, () => maestro)
  return m ? 'm' : saved === 'j' || saved === 's' ? saved : null
}
const open = (w: Who) => { if (w === 'm') setMaestro(true); else setDoc(SESSION, w) }
export const signOut = () => { setMaestro(false); setDoc(SESSION, null) }

/* ---------- cuenta de Google (se carga aparte para no frenar el arranque) ---------- */
const cloud = () => import('../firebase/cuenta')
/** De quién es la cuenta que manda sobre cada clave. */
const ownerOf = (w: Who): Person => (w === 'm' ? 'j' : w)

/** Cuenta conectada en este teléfono; undefined mientras se averigua. */
export function useAccount(): Cuenta | undefined | 'error' {
  const [c, setC] = useState<Cuenta | undefined | 'error'>()
  useEffect(() => {
    let off = () => {}, gone = false
    cloud().then(m => { if (!gone) off = m.watchAccount(setC) }).catch(() => setC('error'))
    return () => { gone = true; off() }
  }, [])
  return c
}

/* ---------- claves ---------- */
/**
 * La clave es un seguro de pantalla. Lo que protege los datos en la nube es la cuenta de Google y firestore.rules.
 * Nadie entra sin clave, y una clave solo se reemplaza con la actual o confirmando con la cuenta de Google de su dueño.
 */
export const validPin = (pin: string) => /^\d{4,6}$/.test(pin)

export async function hashPin(who: Who, pin: string) {
  const data = new TextEncoder().encode(`safeplace:${who}:${pin}`)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function checkPin(who: Who, pin: string) {
  const h = await hashPin(who, pin)
  return profilesNow()[who].pinHash === h
}

/** Qué falta para poner una clave nueva: nada, confirmar con Google, o que el teléfono tenga la cuenta que administra. */
export function needsFor(who: Who, account: Cuenta, hasPin: boolean): 'nada' | 'google' | 'cuenta' {
  if (who === 'm') return account === 'j' ? 'google' : 'cuenta'
  if (hasPin) return 'google'
  // Sin una cuenta de la app, lo de este teléfono no llega a la nube: se puede crear. En el teléfono del otro, no.
  return account === 'j' || account === 's' ? (account === who ? 'nada' : 'google') : 'nada'
}

/** Permiso de un solo uso que deja la confirmación con Google. */
let granted: { who: Who; until: number } | null = null
export const dropGrant = () => { granted = null }
export const prepareConfirm = () => { cloud().then(m => m.prepareConfirm()).catch(() => {}) }
export async function confirmOwner(who: Who): Promise<boolean> {
  granted = null
  const account = await (await cloud()).confirmGoogle()
  if (account !== ownerOf(who)) return false
  granted = { who, until: Date.now() + 5 * 60e3 }
  return true
}

const savePin = (who: Who, pinHash: string) =>
  patchDoc<Profiles>('profiles', DEFAULT_PROFILES, { [who]: { ...profilesNow()[who], pinHash } } as Partial<Profiles>)

/** Entra a un perfil o a Maestro. Maestro exige además la cuenta que administra. */
export async function enter(who: Who, pin: string): Promise<boolean> {
  if (!(await checkPin(who, pin))) return false
  if (who === 'm' && (await (await cloud()).phoneAccount()) !== 'j') return false
  open(who)
  return true
}

/** Crea la primera clave o reemplaza la olvidada, y entra. */
export async function newPin(who: Who, pin: string) {
  if (!validPin(pin)) throw new Error('La clave lleva de 4 a 6 números')
  const account = await (await cloud()).phoneAccount(), pinHash = await hashPin(who, pin)
  // Desde aquí sin esperas: si la clave llegó de la nube mientras tanto, se respeta.
  const need = needsFor(who, account, !!profilesNow()[who].pinHash)
  const ok = granted?.who === who && granted.until > Date.now()
  if (need === 'cuenta') throw new Error('Este teléfono no tiene la cuenta que administra')
  if (need === 'google' && !ok) throw new Error('Confirma primero con Google')
  granted = null
  savePin(who, pinHash)
  open(who)
}

/** Cambia la clave propia: hay que saber la actual. */
export async function changePin(who: Who, current: string, next: string): Promise<boolean> {
  if (!validPin(next)) throw new Error('La clave lleva de 4 a 6 números')
  const pinHash = await hashPin(who, next)
  if (!(await checkPin(who, current))) return false
  savePin(who, pinHash)
  return true
}
