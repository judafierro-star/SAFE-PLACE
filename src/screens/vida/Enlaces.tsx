import { useState } from 'react'
import { add, remove, update, useList } from '../../data/store'
import type { Base, Person } from '../../data/types'
import { Section } from '../../ui/kit'
import { FormSheet, type Field } from '../juntos/Form'
import '../../styles/juanda.css'

export interface Link extends Base { title: string; url: string; tag: string; note: string; pin?: boolean }

export const fixUrl = (u: string) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : 'https://' + u.trim())
export const hostOf = (u: string) => { try { return new URL(fixUrl(u)).hostname } catch { return '' } }

export const LINK_FIELDS: Field[] = [
  { k: 'title', label: 'Título', type: 'text', req: true },
  { k: 'url', label: 'Enlace', type: 'url', req: true, ph: 'https://' },
  { k: 'tag', label: 'Etiqueta', type: 'text', ph: 'estudio, música…' },
  { k: 'pin', label: 'Fijar arriba', type: 'toggle' },
  { k: '_shared', label: 'El otro lo ve', type: 'toggle' },
  { k: 'note', label: 'Nota', type: 'area' },
]

export function Enlaces({ who, owner }: { who: Person; owner: Person }) {
  const all = useList<Link>('links')
  const ro = owner !== who
  const [q, setQ] = useState(''), [tag, setTag] = useState(''), [ed, setEd] = useState<Link | 'new' | null>(null)
  const mine = all.filter(i => i.by === owner && (!ro || i.vis !== 'privado'))
  const tags = [...new Set(mine.map(i => i.tag).filter(Boolean))].sort()
  const s = q.trim().toLowerCase()
  const items = mine
    .filter(i => (!tag || i.tag === tag) && (!s || [i.title, i.url, i.tag, i.note].some(x => x?.toLowerCase().includes(s))))
    .sort((a, b) => Number(!!b.pin) - Number(!!a.pin) || b.ts - a.ts)
  return <>
    <div className="group"><label className="row"><input className="field" style={{ textAlign: 'left' }} type="search" placeholder="Buscar enlaces" value={q} onChange={e => setQ(e.target.value)} /></label></div>
    {tags.length > 0 && <div className="chips" style={{ margin: '10px 0' }}>
      <button className="chip" aria-pressed={!tag} onClick={() => setTag('')}>Todos</button>
      {tags.map(t => <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(tag === t ? '' : t)}>{t}</button>)}
    </div>}
    <Section footer="Privados por defecto. Activa «El otro lo ve» para compartir uno.">
      <div className="group">
        {items.map(i => (
          <div key={i.id} className="row">
            <img src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostOf(i.url))}&sz=64`} alt="" width={28} height={28} loading="lazy" style={{ borderRadius: 6 }} />
            <a className="grow" href={fixUrl(i.url)} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none', minWidth: 0 }}>
              <b>{i.pin ? '📌 ' : ''}{i.title}</b>
              <span className="sub" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{hostOf(i.url)}{i.tag ? ` · ${i.tag}` : ''}{i.note ? ` · ${i.note}` : ''}</span>
            </a>
            {!ro && i.vis === 'privado' && <span className="det" title="Privado">🔒</span>}
            {!ro && <button className="btn plain" aria-label="Editar" onClick={() => setEd(i)}>✎</button>}
          </div>
        ))}
        {!items.length && <div className="row"><span className="grow det">{ro ? 'Nada compartido todavía' : 'Sin enlaces'}</span></div>}
        {!ro && <button className="row" onClick={() => setEd('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Enlace</span></button>}
      </div>
    </Section>
    {ed && <FormSheet title={ed === 'new' ? 'Nuevo enlace' : 'Editar enlace'} fields={LINK_FIELDS}
      initial={ed === 'new' ? { _shared: false } : { ...ed, _shared: ed.vis !== 'privado' }}
      onClose={() => setEd(null)} onDelete={ed !== 'new' ? () => remove('links', ed.id) : undefined}
      onSave={({ _shared, ...v }) => {
        const vis = _shared ? 'compartido' : 'privado'
        const d = { ...v, url: fixUrl(v.url) }
        if (ed === 'new') add<Link>('links', d as any, who, vis); else update<Link>('links', ed.id, { ...d, vis } as any)
      }} />}
  </>
}
