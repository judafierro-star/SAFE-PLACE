import { useState } from 'react'
import { checkPin, signIn, useProfiles } from '../auth/session'
import type { Who } from '../data/types'
import { Avatar, Logo } from '../ui/kit'
import { IcLock } from '../ui/icons'

const COLORS: Record<Who, string> = { j: '#E10600', s: '#7B5CD6', m: '#5856D6' }
const TAG: Record<Who, string> = { j: 'Pit Wall', s: 'Girasol', m: 'Administrar' }

export function Chooser() {
  const profiles = useProfiles()
  const [pinFor, setPinFor] = useState<Who | null>(null)
  const pick = (w: Who) => (profiles[w].pinHash ? setPinFor(w) : signIn(w))
  if (pinFor) return <PinPad who={pinFor} name={profiles[pinFor].name} onBack={() => setPinFor(null)} />
  return (
    <main className="chooser">
      <Logo size={88} />
      <h1 className="large-title" style={{ marginTop: 16 }}>Safe Place</h1>
      <p className="subtitle">¿Quién eres?</p>
      <div className="grid2" style={{ width: '100%', maxWidth: 420 }}>
        {(['j', 's'] as const).map(w => (
          <button key={w} className="card who" onClick={() => pick(w)}>
            <Avatar name={profiles[w].name} src={profiles[w].avatar} size={72} color={COLORS[w]} />
            <b>{profiles[w].name}</b>
            <span className="sub">{TAG[w]}{profiles[w].pinHash && <> · <IcLock width={12} height={12} /></>}</span>
          </button>
        ))}
      </div>
      <button className="btn plain" style={{ marginTop: 28, color: 'var(--label2)' }} onClick={() => pick('m')}>
        Maestro · administrar
      </button>
    </main>
  )
}

function PinPad({ who, name, onBack }: { who: Who; name: string; onBack: () => void }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  const press = async (d: string) => {
    const next = (pin + d).slice(0, 6)
    setErr(false); setPin(next)
    if (next.length >= 4 && (await checkPin(who, next))) signIn(who)
    else if (next.length === 6) { setErr(true); setPin('') }
  }
  return (
    <main className="chooser">
      <IcLock width={34} height={34} />
      <h1 style={{ fontSize: 22, fontWeight: 600, margin: '14px 0 4px' }}>Clave de {name}</h1>
      <p className="subtitle" role="status">{err ? 'Clave incorrecta' : 'Escribe tu clave'}</p>
      <div className="dots" aria-hidden>{[0, 1, 2, 3, 4, 5].map(i => <i key={i} className={i < pin.length ? 'on' : ''} />)}</div>
      <div className="pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => <button key={d} onClick={() => press(d)}>{d}</button>)}
        <button className="btn plain" onClick={onBack}>Volver</button>
        <button onClick={() => press('0')}>0</button>
        <button className="btn plain" onClick={() => setPin(pin.slice(0, -1))} aria-label="Borrar">⌫</button>
      </div>
    </main>
  )
}
