import { useEffect, useRef, useState } from 'react'
import { signOut, useProfiles } from '../auth/session'
import { conFotos, recuperarFotos } from '../data/fotos'
import { exportAll, getDoc, importAll, list, patchDoc, setDoc } from '../data/store'
import { isOldExport, mergeDays, mergeList, planMigration } from '../logic/migrate'
import { DEFAULT_PROFILES } from '../auth/session'
import { DEFAULT_SETTINGS, useSettings } from '../data/settings'
import type { Person, Settings } from '../data/types'
import { Avatar, Section, toast } from '../ui/kit'
import { CambiarClave } from './Clave'
import { CuentaSection } from './Cuenta'
import { NotificacionesSection } from './Notificaciones'
import { Cumple } from '../ui/Cumple'
import { RutaTarjeta } from '../ui/RutaTarjeta'
import { lugares } from '../logic/caja'
import { useNav } from '../ui/nav'
import { onSyncStatus, syncStatus, UIDS } from '../firebase/sync'
import { auth } from '../firebase/app'
import { cloudWho } from '../firebase/gift'

const APP: Settings['appearance'][Person][] = ['auto', 'claro', 'oscuro']

const IMPORT_MSG = `¿Juntar esta copia con lo que ya tienes?

• No se borra nada de lo que tienes ahora.
• Se agrega lo que falte.
• Si algo está en los dos lados, queda lo más reciente.
• Las claves no cambian.

Ojo: lo que hayas borrado después de hacer la copia puede volver.`

export function Mas({ who }: { who: Person }) {
  const profiles = useProfiles()
  const settings = useSettings()
  const me = profiles[who]
  const [pinSheet, setPinSheet] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const { push } = useNav()

  const setAppearance = (a: Settings['appearance'][Person]) =>
    patchDoc('settings', DEFAULT_SETTINGS, { appearance: { ...settings.appearance, [who]: a } })

  const download = async () => {
    const { json, faltan } = await conFotos(exportAll())
    if (faltan) toast(`Copia sin ${faltan} foto(s): conéctate a internet y vuelve a exportar`)
    const blob = new Blob([json], { type: 'application/json' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `safe-place-${new Date().toISOString().slice(0, 10)}.json` })
    a.click(); URL.revokeObjectURL(a.href)
  }
  const upload = async (f: File) => {
    try {
      const text = await f.text(), json = JSON.parse(text)
      if (!isOldExport(json) && json?.app !== 'safe-place') throw new Error('Archivo no reconocido')
      // Con cuenta pero sin conexión no se sabe qué hay de nuevo en la nube, y la copia podría pisarlo.
      await auth.authStateReady()
      const account = auth.currentUser ? UIDS[auth.currentUser.uid] : undefined
      if (account && syncStatus() !== 'on') throw new Error('Conéctate a internet para importar y vuelve a intentarlo')
      if (!confirm(IMPORT_MSG)) return
      if (isOldExport(json)) {
        const plan = planMigration(json, who)
        for (const [col, items] of Object.entries(plan.cols)) setDoc('c:' + col, mergeList(list(col), items))
        setDoc('checks', mergeDays(getDoc('checks', {}), plan.checks))
        setDoc('moods', mergeDays(getDoc('moods', {}), plan.moods))
        if (plan.avatar && !me.avatar) patchDoc('profiles', DEFAULT_PROFILES, { [who]: { ...getDoc('profiles', DEFAULT_PROFILES)[who], avatar: plan.avatar } })
        const n = Object.values(plan.counts).reduce((a, b) => a + b, 0)
        toast(`Traídos ${n} registros de Un mundo compartido`)
      } else {
        const n = importAll(text, account) + await recuperarFotos(text)
        toast(n ? `Listo: entraron ${n} datos de la copia` : 'Ya tenías todo lo de la copia')
      }
    } catch (e) { toast((e as Error).message) }
  }

  return (
    <>
      <h1 className={'large-title' + (who === 's' ? ' hand' : '')}>Más</h1>
      <div className="group" style={{ marginTop: 12 }}>
        <div className="row" style={{ padding: '12px 16px' }}>
          <Avatar name={me.name} src={me.avatar} size={56} color={who === 'j' ? '#E10600' : '#7B5CD6'} />
          <span className="grow"><b style={{ fontSize: 20 }}>{me.name}</b><span className="sub">{who === 'j' ? 'Tema Pit Wall' : 'Tema Girasol'}</span></span>
        </div>
      </div>

      {who === 's' && lugares(Date.now()).mas && <div style={{ marginTop: 16 }}><Cumple /></div>}

      <RutaTarjeta onOpen={() => push('ruta')} />

      <Section title="Progreso">
        <div className="group">
          <button className="row" onClick={() => push('trofeos')}><span className="grow">{who === 'j' ? 'Vitrina de trofeos' : 'Mis stickers y logros'}</span><span className="chev">›</span></button>
          <button className="row" onClick={() => push('carrera')}><span className="grow">Carrera y campeonato</span><span className="chev">›</span></button>
          <button className="row" onClick={() => push('habitos')}><span className="grow">Mis hábitos</span><span className="chev">›</span></button>
          {who === 'j' && <Avanzado onOpen={() => push('regalo')} />}
        </div>
      </Section>

      <Section title="Apariencia">
        <div className="group" style={{ padding: 12 }}>
          <div className="segmented" role="group" aria-label="Apariencia">
            {APP.map(a => <button key={a} aria-pressed={settings.appearance[who] === a} onClick={() => setAppearance(a)}>{a[0].toUpperCase() + a.slice(1)}</button>)}
          </div>
        </div>
      </Section>

      <CuentaSection />
      <NotificacionesSection who={who} />

      <Section title="Seguridad" footer="La clave cuida la pantalla y vale en todos tus teléfonos. Tus datos en la nube los cuida tu cuenta de Google.">
        <div className="group">
          <button className="row" onClick={() => setPinSheet(true)}><span className="grow">Cambiar clave</span><span className="chev">›</span></button>
        </div>
      </Section>

      <Section title="Datos" footer="Guarda una copia de todo o trae los datos del artefacto anterior.">
        <div className="group">
          <button className="row" onClick={download}><span className="grow">Exportar todo</span><span className="chev">›</span></button>
          <button className="row" onClick={() => file.current?.click()}><span className="grow">Importar</span><span className="chev">›</span></button>
        </div>
        <input ref={file} type="file" accept="application/json" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f) }} />
      </Section>

      <Section>
        <div className="group"><button className="row" onClick={signOut}><span className="grow" style={{ color: 'var(--red)', textAlign: 'center' }}>Cambiar de perfil</span></button></div>
      </Section>
      <p className="section-f" style={{ textAlign: 'center', marginTop: 20 }}>{settings.appTitle} · versión {__BUILD__}</p>

      {pinSheet && <CambiarClave who={who} onClose={() => setPinSheet(false)} />}
    </>
  )
}

/** Nombre discreto a propósito. Depende de la cuenta de Google, no del perfil elegido en el teléfono. */
function Avanzado({ onOpen }: { onOpen: () => void }) {
  const [ok, setOk] = useState(cloudWho() === 'j')
  useEffect(() => onSyncStatus(() => setOk(cloudWho() === 'j')), [])
  return ok ? <button className="row" onClick={onOpen}><span className="grow">Copias avanzadas</span><span className="chev">›</span></button> : null
}
