import { useEffect, useState, type ReactNode } from 'react'
import { changePin, confirmOwner, dropGrant, enter, needsFor, newPin, prepareConfirm, useAccount, useProfiles, useWait, validPin } from '../auth/session'
import type { Who } from '../data/types'
import { IcLock } from '../ui/icons'
import { Sheet, toast } from '../ui/kit'

/** Puerta de un perfil o de Maestro: escribir la clave, crearla si falta o recuperarla con Google. */
export function Clave({ who, onBack }: { who: Who; onBack: () => void }) {
  const p = useProfiles()[who]
  const account = useAccount()
  const [forgot, setForgot] = useState(false)
  const back = () => (forgot ? setForgot(false) : onBack())

  if (who === 'm' && account !== 'j') {
    if (account === undefined) return <Panel title={p.name} text="Revisando la cuenta…" onBack={onBack} />
    return <Panel title={p.name} onBack={onBack} text={account === 'error'
      ? 'No se pudo revisar la cuenta de Google. Cierra la app y vuelve a abrirla.'
      : 'Maestro solo abre con la cuenta de Google de quien administra. Se conecta entrando a su perfil, en Más → Cuenta en la nube.'} />
  }
  if (p.pinHash && !forgot) return <PinPad who={who} name={p.name} onBack={onBack} onForgot={() => setForgot(true)} />
  if (account === undefined) return <Panel title={p.name} text="Revisando la cuenta…" onBack={back} />
  if (account === 'error') return <Panel title={p.name} text="No se pudo revisar la cuenta de Google. Cierra la app y vuelve a abrirla." onBack={back} />
  return <NuevaClave who={who} name={p.name} google={needsFor(who, account, !!p.pinHash) !== 'nada'} forgot={forgot} onBack={back} />
}

function Panel({ title, text, onBack, children }: { title: string; text: string; onBack: () => void; children?: ReactNode }) {
  return (
    <main className="chooser">
      <IcLock width={34} height={34} />
      <h1 style={{ fontSize: 22, fontWeight: 600, margin: '14px 0 4px' }}>{title}</h1>
      <p className="subtitle" role="status" style={{ maxWidth: 340 }}>{text}</p>
      {children}
      <button className="btn plain" style={{ marginTop: 16 }} onClick={onBack}>Volver</button>
    </main>
  )
}

function NuevaClave({ who, name, google, forgot, onBack }: { who: Who; name: string; google: boolean; forgot: boolean; onBack: () => void }) {
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [a, setA] = useState(''), [b, setB] = useState('')
  useEffect(() => { if (google) prepareConfirm() }, [google])
  useEffect(() => dropGrant, [])

  const confirmar = async () => {
    setBusy(true); setErr('')
    try {
      if (await confirmOwner(who)) setConfirmed(true)
      else setErr(who === 'm' ? 'Esa no es la cuenta que administra.' : `Esa no es la cuenta de ${name}.`)
    } catch (e) {
      const code = (e as { code?: string }).code
      setErr(code === 'auth/network-request-failed' ? 'Necesitas internet para confirmar con Google.'
        : code === 'auth/popup-blocked' ? 'El teléfono bloqueó la ventana de Google. Toca otra vez o abre la app en el navegador.'
        : code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' ? 'Se cerró la ventana de Google antes de terminar.'
        : 'No se pudo confirmar con Google. Inténtalo de nuevo.')
    }
    setBusy(false)
  }
  const guardar = async () => {
    setBusy(true); setErr('')
    try { await newPin(who, a); toast('Clave guardada') }
    catch (e) { setErr((e as Error).message); setConfirmed(false); setBusy(false) }
  }

  if (google && !confirmed) return (
    <Panel title={forgot ? `Recuperar la clave de ${name}` : `Crear la clave de ${name}`} onBack={onBack}
      text={err || (who === 'm' ? 'Confirma que eres quien administra con tu cuenta de Google.' : `Confirma que eres ${name} con tu cuenta de Google.`)}>
      <button className="btn filled" style={{ marginTop: 20 }} disabled={busy} onClick={confirmar}>Confirmar con Google</button>
    </Panel>
  )
  return (
    <Panel title={forgot ? `Clave nueva de ${name}` : `Crea tu clave, ${name}`} onBack={onBack}
      text={err || 'De 4 a 6 números. La pedirá la app para entrar a este perfil.'}>
      <form style={{ width: '100%', maxWidth: 340, marginTop: 16 }} onSubmit={e => { e.preventDefault(); if (validPin(a) && a === b && !busy) guardar() }}>
        <div className="group" style={{ textAlign: 'left' }}>
          <Campo label="Nueva clave" value={a} onChange={setA} />
          <Campo label="Repetir" value={b} onChange={setB} />
        </div>
        {b.length >= 4 && a !== b && <p className="section-f" style={{ color: 'var(--red)' }}>Las claves no coinciden</p>}
        <button className="btn filled block" type="submit" style={{ marginTop: 16 }} disabled={busy || !validPin(a) || a !== b}>Guardar y entrar</button>
      </form>
    </Panel>
  )
}

function Campo({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <label className="row"><span className="grow">{label}</span><input className="field" inputMode="numeric" type="password" autoComplete="off" maxLength={6} placeholder="4 a 6 números" value={value} onChange={e => onChange(e.target.value.replace(/\D/g, ''))} /></label>
}

/** «30 s», «2 min»… */
const falta = (ms: number) => { const s = Math.ceil(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` }

function PinPad({ who, name, onBack, onForgot }: { who: Who; name: string; onBack: () => void; onForgot: () => void }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  const left = useWait(who)
  const espera = left > 0 && pin.length < 4 // con cuatro números o más se deja terminar la clave que ya empezó
  const press = async (d: string) => {
    const next = (pin + d).slice(0, 6)
    setErr(false); setPin(next)
    if (next.length >= 4 && (await enter(who, next))) return
    if (next.length === 6) { setErr(true); setPin('') }
  }
  return (
    <main className="chooser">
      <IcLock width={34} height={34} />
      <h1 style={{ fontSize: 22, fontWeight: 600, margin: '14px 0 4px' }}>Clave de {name}</h1>
      <p className="subtitle" role="status">{espera ? `Varias claves incorrectas. Espera ${falta(left)}` : err ? 'Clave incorrecta' : 'Escribe tu clave'}</p>
      <div className="dots" aria-hidden>{[0, 1, 2, 3, 4, 5].map(i => <i key={i} className={i < pin.length ? 'on' : ''} />)}</div>
      <div className="pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => <button key={d} disabled={espera} onClick={() => press(d)}>{d}</button>)}
        <button className="btn plain" onClick={onBack}>Volver</button>
        <button disabled={espera} onClick={() => press('0')}>0</button>
        <button className="btn plain" onClick={() => setPin(left > 0 ? '' : pin.slice(0, -1))} aria-label="Borrar">⌫</button>
      </div>
      <button className="btn plain" style={{ marginTop: 20 }} onClick={onForgot}>Olvidé mi clave</button>
    </main>
  )
}

/** Cambiar la clave desde dentro: pide la actual. Para recuperarla hay que salir y usar «Olvidé mi clave». */
export function CambiarClave({ who, onClose }: { who: Who; onClose: () => void }) {
  const [cur, setCur] = useState(''), [a, setA] = useState(''), [b, setB] = useState('')
  const [bad, setBad] = useState(false)
  const left = useWait(who)
  const ok = validPin(cur) && validPin(a) && a === b && !left
  const save = async () => {
    if (await changePin(who, cur, a)) { toast('Clave guardada'); onClose() }
    else { setBad(true); setCur('') }
  }
  return (
    <Sheet title="Cambiar clave" onClose={onClose} action={<button className="btn plain" disabled={!ok} onClick={save} style={{ fontWeight: 600 }}>Guardar</button>}>
      <div className="group">
        <Campo label="Clave actual" value={cur} onChange={v => { setBad(false); setCur(v) }} />
        <Campo label="Nueva clave" value={a} onChange={setA} />
        <Campo label="Repetir" value={b} onChange={setB} />
      </div>
      {left > 0 ? <p className="section-f" role="status" style={{ color: 'var(--red)' }}>Varias claves incorrectas. Espera {falta(left)}</p>
        : bad && <p className="section-f" role="status" style={{ color: 'var(--red)' }}>La clave actual no es correcta</p>}
      {b.length >= 4 && a !== b && <p className="section-f" style={{ color: 'var(--red)' }}>Las claves no coinciden</p>}
      <p className="section-f">¿La olvidaste? Sal del perfil y toca «Olvidé mi clave».</p>
    </Sheet>
  )
}
