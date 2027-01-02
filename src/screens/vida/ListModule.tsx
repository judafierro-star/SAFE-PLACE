import { useState, type ReactNode } from 'react'
import { add, remove, update, useList } from '../../data/store'
import type { Base, Person } from '../../data/types'
import { Section } from '../../ui/kit'
import { FormSheet, type Field } from '../juntos/Form'

export interface ListCfg<T extends Base> {
  col: string
  fields: Field[]
  title: (i: T) => ReactNode
  sub?: (i: T) => ReactNode
  right?: (i: T) => ReactNode
  icon?: (i: T) => string
  sort?: (a: T, b: T) => number
  groups?: { label: string; test: (i: T) => boolean }[]
  addLabel: string
  empty?: string
  defaults?: () => Record<string, unknown>
  shared?: boolean            // valor por defecto de "El otro lo ve"
  footer?: string
}

/** Lista propia (o del otro en modo lectura) con hoja de edición. */
export function ListModule<T extends Base>({ cfg, who, owner, header }: { cfg: ListCfg<T>; who: Person; owner: Person; header?: (items: T[]) => ReactNode }) {
  const all = useList<T>(cfg.col)
  const ro = owner !== who
  const items = all.filter(i => i.by === owner && (!ro || i.vis !== 'privado')).sort(cfg.sort ?? ((a, b) => b.ts - a.ts))
  const [ed, setEd] = useState<T | 'new' | null>(null)
  const groups = cfg.groups ?? [{ label: '', test: () => true }]
  const row = (i: T) => <ItemRow key={i.id} cfg={cfg} item={i} ro={ro} onOpen={() => setEd(i)} />
  return (
    <>
      {header?.(items)}
      {groups.map((g, gi) => {
        const gs = items.filter(g.test)
        if (g.label && !gs.length && gi > 0) return null
        return (
          <Section key={g.label || 'all'} title={g.label || undefined} footer={gi === groups.length - 1 ? cfg.footer : undefined}>
            <div className="group">
              {gs.map(row)}
              {!gs.length && <div className="row"><span className="grow det">{ro ? 'Nada compartido todavía' : cfg.empty ?? 'Nada todavía'}</span></div>}
              {!ro && gi === 0 && <button className="row" onClick={() => setEd('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ {cfg.addLabel}</span></button>}
            </div>
          </Section>
        )
      })}
      {ed && <ItemSheet cfg={cfg} who={who} item={ed} onClose={() => setEd(null)} />}
    </>
  )
}

/** Fila de una cosa de la lista. `tag` va antes del detalle (para mezclar listas). */
export function ItemRow<T extends Base>({ cfg, item: i, ro, tag, onOpen }: { cfg: ListCfg<T>; item: T; ro: boolean; tag?: string; onOpen: () => void }) {
  const sub = cfg.sub?.(i)
  return (
    <button className="row" disabled={ro} onClick={onOpen}>
      {cfg.icon && <span style={{ fontSize: 20 }}>{cfg.icon(i)}</span>}
      <span className="grow">{cfg.title(i)}{(sub || tag) && <span className="sub">{tag && <span className="ltag">{tag}</span>}{sub}</span>}</span>
      {cfg.right?.(i)}
      {!ro && i.vis === 'privado' && <span className="det" title="Privado">🔒</span>}
    </button>
  )
}

/** Hoja para crear (`item="new"`) o editar una cosa de la lista. */
export function ItemSheet<T extends Base>({ cfg, who, item: ed, onClose }: { cfg: ListCfg<T>; who: Person; item: T | 'new'; onClose: () => void }) {
  const fields: Field[] = [...cfg.fields, { k: '_shared', label: 'El otro lo ve', type: 'toggle' }]
  return <FormSheet title={ed === 'new' ? cfg.addLabel : 'Editar'} fields={fields}
    initial={ed === 'new' ? { ...cfg.defaults?.(), _shared: cfg.shared ?? true } : { ...ed, _shared: ed.vis !== 'privado' }}
    onClose={onClose} onDelete={ed !== 'new' ? () => remove(cfg.col, ed.id) : undefined}
    onSave={({ _shared, ...v }) => {
      const vis = _shared ? 'compartido' : 'privado'
      if (ed === 'new') add<T>(cfg.col, v as any, who, vis)
      else update<T>(cfg.col, ed.id, { ...v, vis } as any)
    }} />
}
