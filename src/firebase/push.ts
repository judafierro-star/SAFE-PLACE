import { getMessaging, getToken, isSupported } from 'firebase/messaging'
import { add, list, update } from '../data/store'
import type { Base, Person } from '../data/types'
import { DEFAULT_PREFS, type Prefs } from '../logic/notify'
import { fbApp } from './app'
import { VAPID_KEY } from './config'

export interface Device extends Base { token: string; ua: string; prefs: Prefs; seenAt: number }

export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
export const pushState = () => typeof Notification === 'undefined' ? 'unsupported' : Notification.permission

export const myDevices = (who: Person) => list<Device>('devices').filter(d => d.by === who)
export const myPrefs = (who: Person): Prefs => ({ ...DEFAULT_PREFS, ...myDevices(who)[0]?.prefs })

/** Pide permiso, obtiene el token de FCM y lo guarda como dispositivo privado. */
export async function enablePush(who: Person) {
  if (!(await isSupported())) throw new Error(isIOS() && !isStandalone() ? 'Abre Safe Place desde el ícono de la pantalla de inicio' : 'Este navegador no admite notificaciones')
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('No diste permiso. Actívalo en Ajustes → Notificaciones → Safe Place')
  const reg = await navigator.serviceWorker.ready
  const token = await getToken(getMessaging(fbApp), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg })
  if (!token) throw new Error('No se pudo registrar el dispositivo')
  const mine = myDevices(who), same = mine.find(d => d.token === token)
  if (same) update<Device>('devices', same.id, { seenAt: Date.now() })
  else add<Device>('devices', { token, ua: navigator.userAgent.slice(0, 120), prefs: myPrefs(who), seenAt: Date.now() }, who, 'privado')
  return token
}

export function savePrefs(who: Person, prefs: Prefs) {
  for (const d of myDevices(who)) update<Device>('devices', d.id, { prefs })
}

/** Notificación local para comprobar que el permiso funciona. */
export async function testLocal() {
  const reg = await navigator.serviceWorker.ready
  await reg.showNotification('Safe Place 🔔', { body: 'Así te llegarán los avisos', icon: '/icon-v2-192.png', tag: 'test' })
}
