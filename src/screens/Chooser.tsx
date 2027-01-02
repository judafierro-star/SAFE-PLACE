import { useState } from 'react'
import { useProfiles } from '../auth/session'
import type { Who } from '../data/types'
import { Avatar, Logo } from '../ui/kit'
import { IcLock } from '../ui/icons'
import { Clave } from './Clave'

const COLORS: Record<Who, string> = { j: '#E10600', s: '#7B5CD6', m: '#5856D6' }
const TAG: Record<Who, string> = { j: 'Pit Wall', s: 'Girasol', m: 'Administrar' }

export function Chooser() {
  const profiles = useProfiles()
  const [pinFor, setPinFor] = useState<Who | null>(null)
  if (pinFor) return <Clave who={pinFor} onBack={() => setPinFor(null)} />
  return (
    <main className="chooser">
      <Logo size={88} />
      <h1 className="large-title" style={{ marginTop: 16 }}>Safe Place</h1>
      <p className="subtitle">¿Quién eres?</p>
      <div className="grid2" style={{ width: '100%', maxWidth: 420 }}>
        {(['j', 's'] as const).map(w => (
          <button key={w} className="card who" onClick={() => setPinFor(w)}>
            <Avatar name={profiles[w].name} src={profiles[w].avatar} size={72} color={COLORS[w]} />
            <b>{profiles[w].name}</b>
            <span className="sub">{TAG[w]}{profiles[w].pinHash && <> · <IcLock width={12} height={12} /></>}</span>
          </button>
        ))}
      </div>
      <button className="btn plain" style={{ marginTop: 28, color: 'var(--label2)' }} onClick={() => setPinFor('m')}>
        Maestro · administrar
      </button>
    </main>
  )
}
