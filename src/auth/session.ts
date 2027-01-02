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

/* ---------- espera tras varias claves incorrectas ---------- */
/** Fallos seguidos por perfil. Vive solo en este teléfono y aguanta cerrar la app; acertar lo borra. */
const INTENTOS = 'intentos'
type Intentos = Partial<Record<Who, { n: number; at: number }>>
const SIN_FALLOS: Intentos = {}
const ESPERAS = [30, 60, 120, 300, 900] // segundos: quinto fallo, sexto… y de ahí en adelante el tope
const fallos = (who: Who) => {
  const f = getDoc<Intentos>(INTENTOS, SIN_FALLOS)?.[who]
  return { n: Number(f?.n) || 0, at: Number(f?.at) || 0 }
}
const anotar = (who: Who, n: number) => setDoc<Intentos>(INTENTOS, { ...getDoc<Intentos>(INTENTOS, SIN_FALLOS), [who]: { n, at: Date.now() } })
const olvidarFallos = (who: Who) => { tecleo = null; if (fallos(who).n) anotar(who, 0) }

/** Milisegundos que faltan para poder probar otra clave de ese perfil. */
export function waitLeft(who: Who): number {
  const { n, at } = fallos(who)
  if (n < 5) return 0
  return Math.max(0, Math.min(at, Date.now()) + ESPERAS[Math.min(n - 5, ESPERAS.length - 1)] * 1000 - Date.now())
}

/** Si atrasaron el reloj del teléfono, la espera empieza de nuevo: ni se salta ni se vuelve eterna. */
const ajustarReloj = (who: Who) => { const { n, at } = fallos(who); if (Date.now() < at) anotar(who, n) }

/** La espera en pantalla: se actualiza cada segundo y cuando cambian los fallos. */
export function useWait(who: Who): number {
  const f = useDoc<Intentos>(INTENTOS, SIN_FALLOS)
  const [left, setLeft] = useState(() => waitLeft(who))
  useEffect(() => {
    const tick = () => { ajustarReloj(who); const l = waitLeft(who); setLeft(l); if (!l) clearInterval(t) }
    const t = setInterval(tick, 1000)
    tick()
    return () => clearInterval(t)
  }, [who, f])
  return left
}

/**
 * Última clave probada en el teclado. El teclado prueba desde el cuarto número: seguir escribiendo la misma
 * clave es el mismo intento; borrar y probar otro número ya es uno nuevo.
 */
let tecleo: { who: Who; pin: string } | null = null
/** Anota el fallo antes de revisar (así cerrar la app a la mitad no lo borra). Falso: toca esperar. */
function intento(who: Who, pin?: string): boolean {
  const sigue = !!pin && tecleo?.who === who && pin.length > tecleo.pin.length && pin.startsWith(tecleo.pin)
  if (!sigue) {
    ajustarReloj(who)
    if (waitLeft(who)) return false
    anotar(who, fallos(who).n + 1)
  }
  tecleo = pin ? { who, pin } : null
  return true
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
  if (!validPin(pin) || !intento(who, pin) || !(await checkPin(who, pin))) return false
  olvidarFallos(who)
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
  olvidarFallos(who)
  savePin(who, pinHash)
  open(who)
}

/** Cambia la clave propia: hay que saber la actual. */
export async function changePin(who: Who, current: string, next: string): Promise<boolean> {
  if (!validPin(next)) throw new Error('La clave lleva de 4 a 6 números')
  if (!intento(who)) return false
  const pinHash = await hashPin(who, next)
  if (!(await checkPin(who, current))) return false
  olvidarFallos(who)
  savePin(who, pinHash)
  return true
}
