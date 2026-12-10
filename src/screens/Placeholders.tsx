import type { Person } from '../data/types'

const PLAN: Record<string, { title: string; part: string; items: Record<Person, string[]> }> = {
  agenda: { title: 'Agenda', part: 'Parte 3', items: {
    j: ['Semana y mes', 'Eventos con repetición y avisos', 'Festivos de Colombia de cualquier año', 'Contador grande', 'Suscripción en Calendario de Apple'],
    s: ['Semana y mes', 'Clases y entregas de la U', 'Aniversarios y cumpleaños', 'Contador grande', 'Suscripción en Calendario de Apple'] } },
  nosotros: { title: 'Nosotros', part: 'Partes 4 y 5', items: {
    j: ['Muro: notas, fotos, reacciones, retos y sorpresas', 'Trazabilidad lado a lado', 'Frasco, álbum y pregunta del día', 'Juntos: biblioteca, salidas, música, frases, cápsulas, ruleta, jardín, manada, stickers, momentos', 'Metas en pareja'],
    s: ['Muro: notas, fotos, reacciones, retos y sorpresas', 'Trazabilidad lado a lado', 'Frasco, álbum y pregunta del día', 'Juntos: biblioteca, salidas, música, frases, cápsulas, ruleta, jardín, manada, stickers, momentos', 'Metas en pareja'] } },
  vida: { title: 'Mi vida', part: 'Parte 6', items: {
    j: ['Finanzas (privadas)', 'Salud', 'Crecimiento y proyectos', 'Amigos', 'Trabajo e Iglesia', 'Paddock: F1 y Barça', 'Revisión del domingo'],
    s: ['Universidad', 'Finanzas (privadas)', 'Fe', 'Taller'] } },
}

export function Placeholder({ id, who }: { id: keyof typeof PLAN; who: Person }) {
  const p = PLAN[id]
  return (
    <>
      <h1 className={'large-title' + (who === 's' ? ' hand' : '')}>{p.title}</h1>
      <p className="subtitle">Se construye en la {p.part}</p>
      <div className="group">
        {p.items[who].map(t => <div key={t} className="row"><span className="grow">{t}</span><span className="chev">›</span></div>)}
      </div>
    </>
  )
}
