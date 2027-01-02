import type { ComponentType } from 'react'
import { useProfiles } from '../../auth/session'
import { useSettings } from '../../data/settings'
import type { Person } from '../../data/types'
import { seccionesVisibles } from '../../logic/pendientes'
import { useNav, type Page } from '../../ui/nav'
import { PageHead } from '../../ui/PageHead'
import { Section } from '../../ui/kit'
import { Enlaces } from './Enlaces'
import { Finanzas } from './Finanzas'
import { Pendientes } from './Pendientes'
import { Amigos, Fe, Paddock, Revision, Salud, Taller, Universidad, type M } from './modules'

interface Mod { id: string; name: string; icon: string; color: string; desc: string; C: ComponentType<M>; privateOnly?: boolean }
const LinkMod: ComponentType<M> = ({ who, owner }) => <Enlaces who={who} owner={owner} />
const ENLACES: Mod = { id: 'enlaces', name: 'Enlaces', icon: '🔗', color: '#6366F1', desc: 'Páginas que quiero guardar', C: LinkMod }
const FinMod: ComponentType<M> = ({ who }) => <Finanzas who={who} />
export const VIDA: Record<Person, Mod[]> = {
  s: [
    { id: 'universidad', name: 'Universidad', icon: '🎓', color: '#2563EB', desc: 'Materias, notas y entregas', C: Universidad },
    { id: 'finanzas', name: 'Finanzas', icon: '💰', color: '#16A34A', desc: 'Solo tú las ves', C: FinMod, privateOnly: true },
    { id: 'fe', name: 'Fe', icon: '🙏', color: '#7B5CD6', desc: 'Devocional y oración', C: Fe },
    { id: 'taller', name: 'Taller', icon: '🎨', color: '#EC4899', desc: 'Lo que estás creando', C: Taller },
    ENLACES,
  ],
  j: [
    { id: 'finanzas', name: 'Finanzas', icon: '💰', color: '#16A34A', desc: 'Cuentas, presupuesto, deudas', C: FinMod, privateOnly: true },
    { id: 'salud', name: 'Salud', icon: '❤️‍🩹', color: '#DC2626', desc: 'Ejercicio, peso, sueño', C: Salud },
    { id: 'pendientes', name: 'Pendientes', icon: '✅', color: '#475569', desc: 'Trabajo, Iglesia y proyectos', C: Pendientes },
    { id: 'amigos', name: 'Amigos', icon: '🤝', color: '#14B8A6', desc: 'No perder contacto', C: Amigos },
    { id: 'paddock', name: 'Paddock', icon: '🏁', color: '#E10600', desc: 'F1 y Barça', C: Paddock },
    { id: 'revision', name: 'Revisión', icon: '📝', color: '#0EA5E9', desc: 'Domingo: mi semana', C: Revision },
    ENLACES,
  ],
}

function Tiles({ mods, owner }: { mods: Mod[]; owner: Person }) {
  const { push } = useNav()
  return <div className="jgrid">{mods.map(m => (
    <button key={m.id} className="jtile card" onClick={() => push(`v:${m.id}:${owner}` as Page)}>
      <span className="jic" style={{ background: m.color }}>{m.icon}</span><b>{m.name}</b><span className="sub">{m.desc}</span>
    </button>
  ))}</div>
}

export function MiVida({ who }: { who: Person }) {
  const settings = useSettings(), profiles = useProfiles()
  const other: Person = who === 'j' ? 's' : 'j'
  const visible = (p: Person) => VIDA[p].filter(m => !settings.hide[p]?.includes(m.name)
    && (m.id !== 'pendientes' || seccionesVisibles(settings.hide[p]).length > 0))
  return <>
    <h1 className={'large-title' + (who === 's' ? ' hand' : '')}>Mi vida</h1>
    <p className="subtitle">Lo tuyo. Lo que marques como compartido lo puede seguir {profiles[other].name}.</p>
    <Tiles mods={visible(who)} owner={who} />
    <Section title={`Seguir a ${profiles[other].name}`} footer="Solo lo que eligió compartir. Sus finanzas nunca se muestran.">
      <Tiles mods={visible(other).filter(m => !m.privateOnly)} owner={other} />
    </Section>
  </>
}

export function VidaPage({ id, owner, who }: { id: string; owner: Person; who: Person }) {
  const m = VIDA[owner].find(x => x.id === id)
  const profiles = useProfiles()
  if (!m || (m.privateOnly && owner !== who)) return null
  return <><PageHead title={owner === who ? m.name : `${m.name} de ${profiles[owner].name}`} /><m.C who={who} owner={owner} /></>
}
