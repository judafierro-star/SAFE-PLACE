import { useState } from 'react'
import { useList } from '../../data/store'
import { useSettings } from '../../data/settings'
import { pendientesTodo, seccionesVisibles, type Seccion } from '../../logic/pendientes'
import { ItemRow, ItemSheet, ListModule } from './ListModule'
import { T_IGLESIA, T_TRABAJO, projCfg, type M, type Project, type Task } from './modules'

type Tab = 'Todo' | Seccion

export function Pendientes({ who, owner }: M) {
  const settings = useSettings()
  const secciones = seccionesVisibles(settings.hide[owner])
  const [tab, setTab] = useState<Tab>('Todo')
  const actual: Tab = tab !== 'Todo' && secciones.includes(tab) ? tab : 'Todo'
  if (!secciones.length) return null
  return <>
    <div className="segmented pend-tabs">
      {(['Todo', ...secciones] as Tab[]).map(t => <button key={t} aria-pressed={actual === t} onClick={() => setTab(t)}>{t}</button>)}
    </div>
    {actual === 'Todo' && <Todo who={who} owner={owner} secciones={secciones} />}
    {actual === 'Trabajo' && <ListModule key="t" cfg={T_TRABAJO} who={who} owner={owner} />}
    {actual === 'Iglesia' && <ListModule key="i" cfg={T_IGLESIA} who={who} owner={owner} />}
    {actual === 'Proyectos' && <ListModule key="p" cfg={projCfg} who={who} owner={owner} />}
  </>
}

function Todo({ who, owner, secciones }: M & { secciones: Seccion[] }) {
  const tasks = useList<Task>('tasks'), projects = useList<Project>('projects')
  const ro = owner !== who
  const items = pendientesTodo({ tasks, projects, owner, viewer: who, secciones })
  const [ed, setEd] = useState<(typeof items)[number] | null>(null)
  const cfgDe = (s: Seccion) => s === 'Iglesia' ? T_IGLESIA : T_TRABAJO
  return <>
    <div className="group">
      {items.map(x => x.seccion === 'Proyectos'
        ? <ItemRow key={x.item.id} cfg={projCfg} item={x.item} ro={ro} tag="Proyectos" onOpen={() => setEd(x)} />
        : <ItemRow key={x.item.id} cfg={cfgDe(x.seccion)} item={x.item} ro={ro} tag={x.seccion} onOpen={() => setEd(x)} />)}
      {!items.length && <div className="row"><span className="grow det">{ro ? 'Nada compartido todavía' : 'Nada pendiente'}</span></div>}
    </div>
    {ed && (ed.seccion === 'Proyectos'
      ? <ItemSheet cfg={projCfg} who={who} item={ed.item} onClose={() => setEd(null)} />
      : <ItemSheet cfg={cfgDe(ed.seccion)} who={who} item={ed.item} onClose={() => setEd(null)} />)}
  </>
}
