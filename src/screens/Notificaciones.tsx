import { useState } from 'react'
import { useDoc, useList } from '../data/store'
import type { Person } from '../data/types'
import { enablePush, isIOS, isStandalone, pushState, savePrefs, testLocal, type Device } from '../firebase/push'
import { useFbUser } from '../firebase/app'
import { DEFAULT_PREFS, type Prefs } from '../logic/notify'
import { webcalUrl } from '../logic/ical'
import { Section, toast } from '../ui/kit'

const TYPES: [keyof Prefs, string, string][] = [
  ['muro', 'Muro', 'Mensajes, fotos, retos y sorpresas del otro'],
  ['habits', 'Hábitos', 'A la hora que pusiste en cada hábito'],
  ['agenda', 'Agenda', '30 minutos antes de cada evento'],
  ['resumen', 'Resumen de la mañana', 'A las 7:00, tu día y lo que viene'],
  ['respuestas', 'Respuestas en el muro', 'Cuando el otro responde a tus publicaciones'],
  ['ore', 'Oraron por ti', 'Cuando el otro marca que oró por ti 🙏'],
  ['presupuesto', 'Presupuesto', 'Al llegar al 80% de una categoría'],
  ['diezmo', 'Diezmo', 'Recordatorio los días 5 y 20 si no lo has registrado'],
  ['animo', 'Ánimo del otro', 'Si lleva varios días difíciles (sin detalles)'],
]

export function CalendarioSection({ who }: { who: Person }) {
  const links = useDoc<Record<string, string>>('icallinks', {})
  const url = webcalUrl(links[who] || '')
  return (
    <Section title="Calendario en el iPhone" footer={url ? 'Se actualiza solo cada pocas horas. Incluye tus eventos, los de juntos y los compartidos del otro; los privados no salen.' : 'Falta configurar los secretos ICAL_TOKEN_J e ICAL_TOKEN_S en GitHub (y ejecutar el workflow "Calendario webcal") para activar la suscripción.'}>
      <div className="group">
        <div className="row"><span className="grow">Ajustes → Calendario → Cuentas → Añadir cuenta → Otra → Añadir calendario suscrito, y pega el enlace.</span></div>
        {url ? <>
          <div className="row"><span className="grow det" style={{ wordBreak: 'break-all' }}>{url}</span></div>
          <button className="row" onClick={() => { navigator.clipboard?.writeText(url).then(() => toast('Enlace copiado'), () => toast('No se pudo copiar')) }}><span className="grow" style={{ color: 'var(--accent)' }}>Copiar enlace</span></button>
          <a className="row" href={url}><span className="grow" style={{ color: 'var(--accent)' }}>Suscribirme ahora</span></a>
        </> : <div className="row"><span className="grow det">Aún no hay enlace disponible.</span></div>}
      </div>
    </Section>
  )
}

export function NotificacionesSection({ who }: { who: Person }) {
  const u = useFbUser()
  const devices = useList<Device>('devices').filter(d => d.by === who)
  const prefs: Prefs = { ...DEFAULT_PREFS, ...devices[0]?.prefs }
  const [busy, setBusy] = useState(false)
  const [perm, setPerm] = useState(pushState())
  const set = (p: Partial<Prefs>) => savePrefs(who, { ...prefs, ...p })
  const on = perm === 'granted' && devices.length > 0

  const enable = async () => {
    setBusy(true)
    try { await enablePush(who); toast('Notificaciones activadas 🔔') } catch (e) { toast((e as Error).message) }
    setPerm(pushState()); setBusy(false)
  }

  let footer = 'Llegan aunque la app esté cerrada. Se revisan cada 20 minutos.'
  if (isIOS() && !isStandalone()) footer = 'En iPhone primero agrega Safe Place a la pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde el ícono.'
  else if (!u) footer = 'Entra con Google (arriba) para recibir notificaciones.'

  return (<>
    <Section title="Notificaciones" footer={footer}>
      <div className="group">
        {!on ? (
          <button className="row" disabled={busy || !u || (isIOS() && !isStandalone())} onClick={enable}>
            <span className="grow" style={{ color: 'var(--accent)' }}>{busy ? 'Activando…' : perm === 'denied' ? 'Permiso bloqueado: actívalo en Ajustes' : '🔔 Activar notificaciones'}</span>
          </button>
        ) : <>
          <div className="row"><span className="grow">Estado<span className="sub">{devices.length} {devices.length === 1 ? 'dispositivo' : 'dispositivos'}</span></span><span className="det">Activas ✓</span></div>
          {TYPES.map(([k, l, d]) => (
            <label key={k} className="row"><span className="grow">{l}<span className="sub">{d}</span></span>
              <input type="checkbox" className="toggle" checked={prefs[k] !== false} onChange={e => set({ [k]: e.target.checked })} /></label>
          ))}
          <label className="row"><span className="grow">Silencio desde</span><input className="field" type="time" value={prefs.quietFrom} onChange={e => set({ quietFrom: e.target.value })} /></label>
          <label className="row"><span className="grow">Hasta</span><input className="field" type="time" value={prefs.quietTo} onChange={e => set({ quietTo: e.target.value })} /></label>
          <button className="row" onClick={() => testLocal().catch(e => toast(e.message))}><span className="grow" style={{ color: 'var(--accent)' }}>Probar en este teléfono</span></button>
          <button className="row" onClick={enable}><span className="grow det">Registrar este dispositivo otra vez</span></button>
        </>}
      </div>
    </Section>
    <CalendarioSection who={who} />
  </>)
}
