import type { Person } from '../../data/types'
import { useNav, type Page } from '../../ui/nav'
import { PageHead } from '../../ui/PageHead'
import { Biblioteca, Capsulas, Frases, Jardin, Manada, Momentos, Musica, Ruleta, Salidas, Stickers } from './modules'

export const MODULES = [
  { id: 'momentos', name: 'Momentos', icon: '✨', color: '#F59E0B', C: Momentos, desc: 'Nuestra historia' },
  { id: 'salidas', name: 'Salidas', icon: '🗺️', color: '#22C55E', C: Salidas, desc: 'Planes y citas' },
  { id: 'biblioteca', name: 'Biblioteca', icon: '📚', color: '#8B5E3C', C: Biblioteca, desc: 'Libros, series, pelis' },
  { id: 'musica', name: 'Música', icon: '🎵', color: '#EC4899', C: Musica, desc: 'Canciones dedicadas' },
  { id: 'frases', name: 'Frases', icon: '💬', color: '#2563EB', C: Frases, desc: 'Lo que nos decimos' },
  { id: 'capsulas', name: 'Cápsulas', icon: '⏳', color: '#7B5CD6', C: Capsulas, desc: 'Cartas al futuro' },
  { id: 'ruleta', name: 'Ruleta', icon: '🎡', color: '#E10600', C: Ruleta, desc: 'Que decida la suerte' },
  { id: 'jardin', name: 'Nuestro árbol', icon: '🌳', color: '#16A34A', C: Jardin, desc: 'Crece con días buenos' },
  { id: 'manada', name: 'Manada', icon: '🐾', color: '#F97316', C: Manada, desc: 'Nuestra gente' },
  { id: 'stickers', name: 'Stickers', icon: '🎨', color: '#14B8A6', C: Stickers, desc: 'Para el muro' },
] as const

export function JuntosGrid() {
  const { push } = useNav()
  return (
    <div className="jgrid">
      {MODULES.map(m => (
        <button key={m.id} className="jtile card" onClick={() => push(`j:${m.id}` as Page)}>
          <span className="jic" style={{ background: m.color }}>{m.icon}</span>
          <b>{m.name}</b><span className="sub">{m.desc}</span>
        </button>
      ))}
    </div>
  )
}

export function JuntosPage({ id, who }: { id: string; who: Person }) {
  const m = MODULES.find(x => x.id === id)
  if (!m) return null
  return <><PageHead title={m.name} /><m.C who={who} /></>
}
