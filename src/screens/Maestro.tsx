import { useState } from 'react'
import { setPin, signOut, useProfiles, DEFAULT_PROFILES } from '../auth/session'
import { patchDoc } from '../data/store'
import { DEFAULT_SETTINGS, useSettings } from '../data/settings'
import type { Person, Profile, Who } from '../data/types'
import { Section, toast } from '../ui/kit'
import { PinSheet } from './Mas'

const SECTIONS = ['Universidad', 'Finanzas', 'Fe', 'Taller', 'Salud', 'Proyectos', 'Amigos', 'Trabajo', 'Iglesia', 'Paddock', 'Revisión', 'Juntos', 'Muro']

export function Maestro() {
  const s = useSettings()
  const profiles = useProfiles()
  const [pin, setPinOpen] = useState(false)
  const rename = (w: Who, name: string) =>
    patchDoc<Record<Who, Profile>>('profiles', DEFAULT_PROFILES, { [w]: { ...profiles[w], name } })
  const toggle = (p: Person, sec: string) => {
    const cur = s.hide[p]
    patchDoc('settings', DEFAULT_SETTINGS, { hide: { ...s.hide, [p]: cur.includes(sec) ? cur.filter(x => x !== sec) : [...cur, sec] } })
  }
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
      <Section title="Claves" footer="Quita la clave de alguien si la olvidó.">
        <div className="group">
          <button className="row" onClick={() => setPinOpen(true)}><span className="grow">{profiles.m.pinHash ? 'Cambiar clave del Maestro' : 'Poner clave del Maestro'}</span><span className="chev">›</span></button>
          {(['j', 's'] as const).map(w => (
            <button key={w} className="row" disabled={!profiles[w].pinHash} onClick={async () => { await setPin(w, null); toast(`Clave de ${profiles[w].name} quitada`) }}>
              <span className="grow" style={{ color: profiles[w].pinHash ? 'var(--red)' : 'var(--label3)' }}>Quitar clave de {profiles[w].name}</span>
            </button>
          ))}
        </div>
      </Section>
      {(['j', 's'] as const).map(p => (
        <Section key={p} title={`Secciones de ${profiles[p].name}`}>
          <div className="group">
            {SECTIONS.map(sec => (
              <label key={sec} className="row"><span className="grow">{sec}</span>
                <input type="checkbox" className="toggle" checked={!s.hide[p].includes(sec)} onChange={() => toggle(p, sec)} /></label>
            ))}
          </div>
        </Section>
      ))}
      {pin && <PinSheet who="m" onClose={() => setPinOpen(false)} />}
    </div>
  )
}
