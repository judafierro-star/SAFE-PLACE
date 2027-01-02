import { Fragment, useEffect, useState } from 'react'
import { signOut, useAccount, useProfiles, DEFAULT_PROFILES } from '../auth/session'
import { patchDoc } from '../data/store'
import { DEFAULT_SETTINGS, useSettings } from '../data/settings'
import type { Person, Profile, Who } from '../data/types'
import { cambiarPendientes, mostrarTodoPendientes, pendientesApagada, seccionesVisibles, SECCIONES } from '../logic/pendientes'
import { Section } from '../ui/kit'
import { CambiarClave } from './Clave'

const SECTIONS = ['Universidad', 'Finanzas', 'Fe', 'Taller', 'Salud', 'Pendientes', 'Amigos', 'Paddock', 'Revisión', 'Juntos', 'Muro']

export function Maestro() {
  const s = useSettings()
  const profiles = useProfiles()
  const [pin, setPinOpen] = useState(false)
  const account = useAccount()
  // Si se cierra o cambia la cuenta de Google, Maestro se cierra.
  useEffect(() => { if (account !== undefined && account !== 'j') signOut() }, [account])
  const rename = (w: Who, name: string) =>
    patchDoc<Record<Who, Profile>>('profiles', DEFAULT_PROFILES, { [w]: { ...profiles[w], name } })
  const setHide = (p: Person, list: string[]) => patchDoc('settings', DEFAULT_SETTINGS, { hide: { ...s.hide, [p]: list } })
  const toggle = (p: Person, sec: string) => {
    const cur = s.hide[p]
    setHide(p, sec === 'Pendientes' ? cambiarPendientes(cur) : cur.includes(sec) ? cur.filter(x => x !== sec) : [...cur, sec])
  }
  const shown = (p: Person, sec: string) => sec === 'Pendientes' ? !pendientesApagada(s.hide[p]) : !s.hide[p].includes(sec)
  return (
    <div className="screen">
      <div className="navbar"><span /><button className="btn plain" onClick={signOut}>Salir</button></div>
      <h1 className="large-title">Administrar</h1>
      <Section title="App">
        <div className="group">
          <label className="row"><span className="grow">Nombre</span><input className="field" value={s.appTitle} onChange={e => patchDoc('settings', DEFAULT_SETTINGS, { appTitle: e.target.value })} /></label>
          <label className="row"><span className="grow">Juntos desde</span><input className="field" type="date" value={s.since} onChange={e => patchDoc('settings', DEFAULT_SETTINGS, { since: e.target.value })} /></label>
        </div>
      </Section>
      <Section title="Perfiles">
        <div className="group">
          {(['j', 's'] as const).map(w => (
            <label key={w} className="row"><span className="grow">Nombre {w === 'j' ? 'Pit Wall' : 'Girasol'}</span><input className="field" value={profiles[w].name} onChange={e => rename(w, e.target.value)} /></label>
          ))}
        </div>
      </Section>
      <Section title="Claves" footer="Si alguien olvida su clave, toca «Olvidé mi clave» al entrar y la cambia con su propia cuenta de Google.">
        <div className="group">
          <button className="row" onClick={() => setPinOpen(true)}><span className="grow">Cambiar clave del Maestro</span><span className="chev">›</span></button>
        </div>
      </Section>
      {(['j', 's'] as const).map(p => (
        <Section key={p} title={`Secciones de ${profiles[p].name}`}>
          <div className="group">
            {SECTIONS.map(sec => {
              const faltan = sec === 'Pendientes' && shown(p, sec) && seccionesVisibles(s.hide[p]).length < SECCIONES.length
              return <Fragment key={sec}>
                <label className="row"><span className="grow">{sec}</span>
                  <input type="checkbox" className="toggle" checked={shown(p, sec)} onChange={() => toggle(p, sec)} /></label>
                {faltan && <button className="row" onClick={() => setHide(p, mostrarTodoPendientes(s.hide[p]))}>
                  <span className="grow det">Oculto en Pendientes: {SECCIONES.filter(x => s.hide[p].includes(x)).join(', ')}</span>
                  <span style={{ color: 'var(--accent)' }}>Mostrar todo</span></button>}
              </Fragment>
            })}
          </div>
        </Section>
      ))}
      {pin && <CambiarClave who="m" onClose={() => setPinOpen(false)} />}
    </div>
  )
}
