import { IcAgenda, IcHoy, IcMas, IcNosotros, IcVida } from './icons'
export type Tab = 'hoy' | 'agenda' | 'nosotros' | 'vida' | 'mas'
const TABS: { id: Tab; label: string; Icon: typeof IcHoy }[] = [
  { id: 'hoy', label: 'Hoy', Icon: IcHoy },
  { id: 'agenda', label: 'Agenda', Icon: IcAgenda },
  { id: 'nosotros', label: 'Nosotros', Icon: IcNosotros },
  { id: 'vida', label: 'Mi vida', Icon: IcVida },
  { id: 'mas', label: 'Más', Icon: IcMas },
]
export function TabBar({ tab, onTab, badges = {} }: { tab: Tab; onTab: (t: Tab) => void; badges?: Partial<Record<Tab, number>> }) {
  return (
    <nav className="tabbar" aria-label="Secciones">
      <div className="tabbar-in">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}>
            <Icon />{label}{!!badges[id] && <span className="tbadge">{badges[id]}</span>}
          </button>
        ))}
      </div>
    </nav>
  )
}
