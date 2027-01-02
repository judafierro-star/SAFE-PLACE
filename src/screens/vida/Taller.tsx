import { useRef, useState } from 'react'
import { useProfiles } from '../../auth/session'
import { add, remove, update, useDoc, setDoc, getDoc, useList } from '../../data/store'
import type { Base, Person, Visibility } from '../../data/types'
import { fmt, today } from '../../logic/dates'
import { readPhoto } from '../../ui/photo'
import { Foto } from '../../ui/Foto'
import { esRef } from '../../logic/fotos'
import { PALS, PIN_TAGS, STATUSES, TECHS, httpUrl, isHex, normHex, normStatus, pinterestUrl, progress, retoOfWeek, shoppingList, type Status, type Step } from '../../logic/taller'
import { Section, Sheet, toast } from '../../ui/kit'
import { TallerArt } from './TallerArt'

type M = { who: Person; owner: Person }
export interface Craft extends Base {
  name: string; status: string; img?: string; note: string; for: string
  tech?: string; due?: string; steps?: Step[]; mats?: string[]; links?: string[]
  surprise?: boolean; deliveredAt?: string
}
interface Pin extends Base { url: string; title: string; note: string; tag: string; img?: string }
interface Material extends Base { name: string; qty: string; have: boolean }
interface Palette extends Base { name: string; colors: string[] }

const ST_IC: Record<Status, string> = { Idea: '💡', Haciendo: '🧵', Listo: '✅' }
const dshort = (d?: string) => d ? fmt(d, { day: 'numeric', month: 'short' }) : ''
const visOf = (shared: boolean): Visibility => shared ? 'compartido' : 'privado'
const TABS = [['proy', 'Proyectos'], ['pins', 'Pinterest'], ['mats', 'Materiales'], ['pal', 'Paletas'], ['reto', 'Reto']] as const
type Tab = typeof TABS[number][0]

/** Lo que el espectador puede ver de `owner`. */
const mine = <T extends Base>(all: T[], owner: Person, who: Person) => all.filter(i => i.by === owner && (owner === who || i.vis !== 'privado'))

function copy(hex: string) {
  navigator.clipboard?.writeText(hex).then(() => toast(`Copiado ${hex}`), () => toast(hex))
}

function ShareToggle({ v, set }: { v: boolean; set: (b: boolean) => void }) {
  return <label className="row"><span className="grow">El otro lo ve</span><input type="checkbox" className="toggle" checked={v} onChange={e => set(e.target.checked)} /></label>
}

export function Taller({ who, owner }: M) {
  const [tab, setTab] = useState<Tab>('proy')
  const ro = owner !== who
  return <div className="taller">
    <div className="taller-hero" aria-hidden="true"><TallerArt /></div>
    <div className="segmented taller-tabs" style={{ marginBottom: 14 }}>
      {TABS.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}
    </div>
    {tab === 'proy' && <Proyectos who={who} owner={owner} ro={ro} />}
    {tab === 'pins' && <Pins who={who} owner={owner} ro={ro} />}
    {tab === 'mats' && <Materiales who={who} owner={owner} ro={ro} />}
    {tab === 'pal' && <Paletas who={who} owner={owner} ro={ro} />}
    {tab === 'reto' && <Reto who={who} owner={owner} ro={ro} />}
  </div>
}
type P = M & { ro: boolean }

/* ---------------- Proyectos ---------------- */
function Proyectos({ who, owner, ro }: P) {
  const profiles = useProfiles()
  const all = useList<Craft>('crafts')
  const items = mine(all, owner, who).sort((a, b) => b.ts - a.ts)
  const mats = useList<Material>('materials')
  const [col, setCol] = useState<Status>('Haciendo')
  const [ed, setEd] = useState<Craft | 'new' | null>(null)
  const cur = items.filter(c => normStatus(c.status) === col)
  const other: Person = who === 'j' ? 's' : 'j'
  const move = (c: Craft, d: number) => {
    const s = STATUSES[Math.max(0, Math.min(2, STATUSES.indexOf(normStatus(c.status)) + d))]
    update<Craft>('crafts', c.id, { status: s })
  }
  const deliver = (c: Craft) => {
    if (!confirm(`¿Entregar la sorpresa a ${profiles[other].name}?`)) return
    update<Craft>('crafts', c.id, { vis: 'compartido', deliveredAt: today(), status: 'Listo' })
    toast('Sorpresa entregada 🎁')
  }
  return <>
    <div className="segmented" style={{ marginBottom: 12 }}>
      {STATUSES.map(s => <button key={s} aria-pressed={col === s} onClick={() => setCol(s)}>{ST_IC[s]} {s} · {items.filter(c => normStatus(c.status) === s).length}</button>)}
    </div>
    <div className="board">
      {cur.map(c => {
        const pr = progress(c.steps)
        const gift = c.surprise && c.deliveredAt && ro
        const names = (c.mats ?? []).map(id => mats.find(m => m.id === id)).filter(Boolean) as Material[]
        return <article key={c.id} className={'craft-card' + (gift ? ' gift' : '')}>
          <span className="tape" aria-hidden="true" />
          {c.img && <Foto className="craft-img" src={c.img} alt="" />}
          <button className="craft-main" disabled={ro} onClick={() => setEd(c)}>
            <b>{gift ? '🎁 ' : ''}{c.name}</b>
            <span className="sub">{[c.tech, c.for && `para ${c.for}`, c.due && `meta ${dshort(c.due)}`].filter(Boolean).join(' · ')}</span>
            {gift && <span className="sub">Regalo de {profiles[owner].name}{c.deliveredAt ? ` · ${dshort(c.deliveredAt)}` : ''}</span>}
            {c.surprise && !ro && !c.deliveredAt && <span className="sub">🔒 Sorpresa para {profiles[other].name} (no la ve)</span>}
            {c.surprise && !ro && c.deliveredAt && <span className="sub">🎁 Entregada el {dshort(c.deliveredAt)}</span>}
            {c.note && <span className="sub">{c.note}</span>}
          </button>
          {pr.total > 0 && <div className="prog" aria-label={`${pr.done} de ${pr.total} pasos`}><i style={{ width: pr.pct + '%' }} /><span>{pr.done}/{pr.total}</span></div>}
          {names.length > 0 && <div className="mchips">{names.map(m => <span key={m.id} className={m.have ? 'ok' : 'miss'}>{m.have ? '✓' : '✗'} {m.name}</span>)}</div>}
          {(c.links?.length ?? 0) > 0 && <div className="mchips">{c.links!.map(l => <a key={l} href={l} target="_blank" rel="noopener noreferrer">🔗 {new URL(l).hostname.replace(/^www\./, '')}</a>)}</div>}
          {!ro && <div className="craft-act">
            {normStatus(c.status) !== 'Idea' && <button className="btn plain" onClick={() => move(c, -1)}>← Atrás</button>}
            {c.surprise && !c.deliveredAt && <button className="btn filled" onClick={() => deliver(c)}>Entregar sorpresa 🎁</button>}
            {normStatus(c.status) !== 'Listo' && <button className="btn plain" onClick={() => move(c, 1)}>Avanzar →</button>}
          </div>}
        </article>
      })}
      {!cur.length && <p className="det" style={{ textAlign: 'center', padding: 18 }}>{ro ? 'Nada compartido aquí todavía' : 'Nada en esta columna. ¡Empieza algo bonito!'}</p>}
    </div>
    {!ro && <button className="btn filled block" style={{ marginTop: 14 }} onClick={() => setEd('new')}>＋ Proyecto</button>}
    {ed && <CraftSheet who={who} initial={ed === 'new' ? null : ed} defaultStatus={col} onClose={() => setEd(null)} />}
  </>
}

function CraftSheet({ who, initial, defaultStatus, onClose }: { who: Person; initial: Craft | null; defaultStatus: Status; onClose: () => void }) {
  const profiles = useProfiles()
  const other: Person = who === 'j' ? 's' : 'j'
  const myMats = useList<Material>('materials').filter(m => m.by === who)
  const [v, setV] = useState({
    name: initial?.name ?? '', status: normStatus(initial?.status ?? defaultStatus) as string, tech: initial?.tech ?? TECHS[0], due: initial?.due ?? '',
    for: initial?.for ?? '', note: initial?.note ?? '', img: initial?.img, steps: initial?.steps ?? [] as Step[], mats: initial?.mats ?? [] as string[],
    links: initial?.links ?? [] as string[], surprise: !!initial?.surprise, shared: initial ? initial.vis !== 'privado' : true,
  })
  const [step, setStep] = useState(''), [link, setLink] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const set = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV(s => ({ ...s, [k]: x }))
  const delivered = !!initial?.deliveredAt
  const addStep = () => { if (step.trim()) { set('steps', [...v.steps, { t: step.trim(), done: false }]); setStep('') } }
  const addLink = () => {
    const u = httpUrl(link)
    if (!u) return toast('Escribe un enlace válido (https://…)')
    if (!v.links.includes(u)) set('links', [...v.links, u]); setLink('')
  }
  const save = () => {
    const { shared, ...rest } = v
    const data = { ...rest, name: v.name.trim(), note: v.note.trim(), for: v.for.trim() }
    const vis: Visibility = v.surprise && !delivered ? 'privado' : visOf(shared)
    if (initial) update<Craft>('crafts', initial.id, { ...data, vis })
    else add<Craft>('crafts', data as any, who, vis)
    onClose()
  }
  return <Sheet title={initial ? 'Editar proyecto' : 'Nuevo proyecto'} onClose={onClose} action={<button className="btn plain" style={{ fontWeight: 600 }} disabled={!v.name.trim()} onClick={save}>Guardar</button>}>
    <div className="group">
      <label className="row"><span className="grow">Proyecto</span><input className="field" value={v.name} onChange={e => set('name', e.target.value)} /></label>
      <label className="row"><span className="grow">Estado</span><select className="field" value={v.status} onChange={e => set('status', e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="row"><span className="grow">Técnica</span><select className="field" value={v.tech} onChange={e => set('tech', e.target.value)}>{TECHS.map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="row"><span className="grow">Fecha objetivo</span><input className="field" type="date" value={v.due} onChange={e => set('due', e.target.value)} /></label>
      <label className="row"><span className="grow">Para</span><input className="field" placeholder="Encargo, regalo…" value={v.for} onChange={e => set('for', e.target.value)} /></label>
      <label className="row"><span className="grow">🎁 Es sorpresa para {profiles[other].name}</span><input type="checkbox" className="toggle" disabled={delivered} checked={v.surprise} onChange={e => set('surprise', e.target.checked)} /></label>
      {!(v.surprise && !delivered) && <ShareToggle v={v.shared} set={b => set('shared', b)} />}
    </div>
    {v.surprise && !delivered && <p className="section-f">Queda privada: {profiles[other].name} no la verá hasta que pulses «Entregar sorpresa».</p>}
    <Section title="Pasos">
      <div className="group">
        {v.steps.map((s, i) => <div key={i} className="row">
          <input type="checkbox" checked={s.done} aria-label={s.t} onChange={e => set('steps', v.steps.map((x, j) => j === i ? { ...x, done: e.target.checked } : x))} />
          <span className="grow" style={s.done ? { textDecoration: 'line-through', opacity: .6 } : undefined}>{s.t}</span>
          <button className="btn plain" aria-label="Quitar paso" onClick={() => set('steps', v.steps.filter((_, j) => j !== i))}>✕</button>
        </div>)}
        <div className="row"><input className="field" style={{ textAlign: 'left' }} placeholder="Nuevo paso…" value={step} onChange={e => setStep(e.target.value)} onKeyDown={e => e.key === 'Enter' && addStep()} /><button className="btn plain" onClick={addStep}>Añadir</button></div>
      </div>
    </Section>
    <Section title="Materiales del proyecto" footer={myMats.length ? undefined : 'Añade materiales en la pestaña Materiales para enlazarlos aquí.'}>
      {myMats.length > 0 && <div className="chips">{myMats.map(m => {
        const on = v.mats.includes(m.id)
        return <button key={m.id} type="button" className="chip" aria-pressed={on} onClick={() => set('mats', on ? v.mats.filter(x => x !== m.id) : [...v.mats, m.id])}>{m.have ? '✓' : '✗'} {m.name}</button>
      })}</div>}
    </Section>
    <Section title="Enlaces de inspiración">
      <div className="group">
        {v.links.map(l => <div key={l} className="row"><span className="grow" style={{ overflowWrap: 'anywhere' }}>{l}</span><button className="btn plain" aria-label="Quitar enlace" onClick={() => set('links', v.links.filter(x => x !== l))}>✕</button></div>)}
        <div className="row"><input className="field" style={{ textAlign: 'left' }} placeholder="https://pinterest.com/pin/…" value={link} onChange={e => setLink(e.target.value)} onKeyDown={e => e.key === 'Enter' && addLink()} /><button className="btn plain" onClick={addLink}>Añadir</button></div>
      </div>
    </Section>
    <Section title="Notas">
      <div className="group"><textarea className="field" style={{ padding: 14, minHeight: 80, resize: 'none', textAlign: 'left' }} placeholder="Ideas, medidas, recordatorios…" value={v.note} onChange={e => set('note', e.target.value)} /></div>
    </Section>
    <div className="group" style={{ marginTop: 14 }}>
      {v.img && <Foto src={v.img} alt="" style={{ width: '100%', maxHeight: 240, objectFit: 'cover', display: 'block' }} />}
      <button className="row" onClick={() => file.current?.click()}><span className="grow" style={{ color: 'var(--accent)' }}>📷 {v.img ? 'Cambiar foto' : 'Agregar foto'}</span></button>
      {v.img && <button className="row" onClick={() => set('img', undefined)}><span className="grow" style={{ color: 'var(--red)' }}>Quitar foto</span></button>}
      <input ref={file} type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; const img = f && await readPhoto(f, 900, 0.8); if (img) set('img', img) }} />
    </div>
    {initial && <button className="btn block danger" style={{ marginTop: 18 }} onClick={() => { if (confirm('¿Borrar?')) { remove('crafts', initial.id); onClose() } }}>Borrar</button>}
  </Sheet>
}

/* ---------------- Pinterest ---------------- */
function Pins({ who, owner, ro }: P) {
  const all = useList<Pin>('pins')
  const [tag, setTag] = useState('Todos')
  const [ed, setEd] = useState<Pin | 'new' | null>(null)
  const items = mine(all, owner, who).sort((a, b) => b.ts - a.ts)
  const tags = ['Todos', ...PIN_TAGS.filter(t => items.some(p => p.tag === t))]
  const shown = tag === 'Todos' ? items : items.filter(p => p.tag === tag)
  return <>
    <div className="chips" style={{ marginBottom: 12 }}>{tags.map(t => <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(t)}>{t}</button>)}</div>
    <div className="masonry">
      {shown.map(p => <figure key={p.id} className="pin">
        {p.img && <Foto src={p.img} alt="" loading="lazy" referrerPolicy="no-referrer" />}
        <figcaption>
          <b>{p.title}</b>
          {p.note && <span className="sub">{p.note}</span>}
          <span className="pin-tag">{p.tag}</span>
          <a className="btn pin-open" href={p.url} target="_blank" rel="noopener noreferrer">Abrir en Pinterest ↗</a>
          {!ro && <button className="btn plain" onClick={() => setEd(p)}>Editar</button>}
        </figcaption>
      </figure>)}
    </div>
    {!shown.length && <p className="det" style={{ textAlign: 'center', padding: 18 }}>{ro ? 'Nada compartido todavía' : 'Guarda aquí tus pines de inspiración'}</p>}
    {!ro && <button className="btn filled block" style={{ marginTop: 14 }} onClick={() => setEd('new')}>＋ Guardar pin</button>}
    {ed && <PinSheet who={who} initial={ed === 'new' ? null : ed} onClose={() => setEd(null)} />}
  </>
}

function PinSheet({ who, initial, onClose }: { who: Person; initial: Pin | null; onClose: () => void }) {
  const [v, setV] = useState({ url: initial?.url ?? '', title: initial?.title ?? '', note: initial?.note ?? '', tag: initial?.tag ?? PIN_TAGS[0], img: initial?.img ?? '', shared: initial ? initial.vis !== 'privado' : true })
  const file = useRef<HTMLInputElement>(null)
  const set = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV(s => ({ ...s, [k]: x }))
  const pin = pinterestUrl(v.url)
  const imgOk = !v.img || v.img.startsWith('data:image/') || esRef(v.img) || !!httpUrl(v.img)
  const save = () => {
    if (!pin) return toast('Usa un enlace de Pinterest (https://pinterest.com/… o pin.it/…)')
    if (!imgOk) return toast('La imagen debe ser un enlace https o una foto subida')
    const { shared, ...rest } = v
    const data = { ...rest, url: pin, title: v.title.trim() || 'Pin sin título', note: v.note.trim(), img: v.img.trim() || undefined }
    if (initial) update<Pin>('pins', initial.id, { ...data, vis: visOf(shared) })
    else add<Pin>('pins', data as any, who, visOf(shared))
    onClose()
  }
  return <Sheet title={initial ? 'Editar pin' : 'Nuevo pin'} onClose={onClose} action={<button className="btn plain" style={{ fontWeight: 600 }} disabled={!v.url.trim()} onClick={save}>Guardar</button>}>
    <div className="group">
      <label className="row"><span className="grow">Enlace</span><input className="field" inputMode="url" placeholder="https://pin.it/…" value={v.url} onChange={e => set('url', e.target.value)} /></label>
      <label className="row"><span className="grow">Título</span><input className="field" value={v.title} onChange={e => set('title', e.target.value)} /></label>
      <label className="row"><span className="grow">Etiqueta</span><select className="field" value={v.tag} onChange={e => set('tag', e.target.value)}>{PIN_TAGS.map(t => <option key={t}>{t}</option>)}</select></label>
      <label className="row"><span className="grow">Imagen (URL)</span><input className="field" inputMode="url" placeholder="opcional" value={v.img.startsWith('data:') || esRef(v.img) ? '' : v.img} onChange={e => set('img', e.target.value)} /></label>
      <ShareToggle v={v.shared} set={b => set('shared', b)} />
    </div>
    {v.url.trim() && !pin && <p className="section-f" style={{ color: 'var(--red)' }}>Ese enlace no parece de Pinterest.</p>}
    <Section title="Nota"><div className="group"><textarea className="field" style={{ padding: 14, minHeight: 70, resize: 'none', textAlign: 'left' }} value={v.note} onChange={e => set('note', e.target.value)} /></div></Section>
    <div className="group" style={{ marginTop: 14 }}>
      {v.img && imgOk && <Foto src={v.img} alt="" referrerPolicy="no-referrer" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', display: 'block' }} />}
      <button className="row" onClick={() => file.current?.click()}><span className="grow" style={{ color: 'var(--accent)' }}>📷 Subir imagen</span></button>
      <input ref={file} type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; const img = f && await readPhoto(f, 700, 0.75); if (img) set('img', img) }} />
    </div>
    {initial && <button className="btn block danger" style={{ marginTop: 18 }} onClick={() => { if (confirm('¿Borrar?')) { remove('pins', initial.id); onClose() } }}>Borrar</button>}
  </Sheet>
}

/* ---------------- Materiales ---------------- */
function Materiales({ who, owner, ro }: P) {
  const items = mine(useList<Material>('materials'), owner, who).sort((a, b) => a.name.localeCompare(b.name, 'es'))
  const [name, setName] = useState(''), [qty, setQty] = useState(''), [shared, setShared] = useState(true)
  const falta = shoppingList(items)
  const addM = () => { if (name.trim()) { add<Material>('materials', { name: name.trim(), qty: qty.trim(), have: true }, who, visOf(shared)); setName(''); setQty('') } }
  const row = (m: Material) => <div key={m.id} className="row">
    <input type="checkbox" checked={m.have} disabled={ro} aria-label={`Tengo ${m.name}`} onChange={e => update<Material>('materials', m.id, { have: e.target.checked })} />
    <span className="grow">{m.name}{m.qty && <span className="sub">{m.qty}</span>}</span>
    <span className={'stock ' + (m.have ? 'ok' : 'miss')}>{m.have ? 'Tengo' : 'Me falta'}</span>
    {!ro && <button className="btn plain" aria-label={`Borrar ${m.name}`} onClick={() => remove('materials', m.id)}>✕</button>}
  </div>
  return <>
    {falta.length > 0 && <Section title={`🛒 Lista de compras · ${falta.length}`}>
      <div className="group shop">{falta.map(m => <div key={m.id} className="row">
        <span className="grow">{m.name}{m.qty && <span className="sub">{m.qty}</span>}</span>
        {!ro && <button className="btn plain" onClick={() => update<Material>('materials', m.id, { have: true })}>Ya lo compré</button>}
      </div>)}</div>
    </Section>}
    <Section title="Inventario" footer="Marca la casilla cuando ya lo tengas.">
      <div className="group">
        {items.map(row)}
        {!items.length && <div className="row"><span className="grow det">{ro ? 'Nada compartido todavía' : 'Pinceles, hilos, papel…'}</span></div>}
        {!ro && <>
          <div className="row"><input className="field" style={{ textAlign: 'left' }} placeholder="Material" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addM()} /><input className="field" style={{ width: 90 }} placeholder="Cantidad" value={qty} onChange={e => setQty(e.target.value)} /></div>
          <ShareToggle v={shared} set={setShared} />
          <button className="row" disabled={!name.trim()} onClick={addM}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Añadir material</span></button>
        </>}
      </div>
    </Section>
  </>
}

/* ---------------- Paletas ---------------- */
function Swatches({ colors }: { colors: string[] }) {
  return <div className="swatches">{colors.map((c, i) => <button key={i} style={{ background: c }} aria-label={`Copiar ${c}`} onClick={() => copy(c)}><span>{c}</span></button>)}</div>
}
function Paletas({ who, owner, ro }: P) {
  const items = mine(useList<Palette>('palettes'), owner, who).sort((a, b) => b.ts - a.ts)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState(''), [cols, setCols] = useState(['#F6C026', '#F25C8B', '#7B5CD6', '#52B788', '#FFF4C7']), [shared, setShared] = useState(true)
  const save = () => {
    const colors = cols.map(normHex)
    if (colors.some(c => !c)) return toast('Revisa los colores')
    add<Palette>('palettes', { name: name.trim() || 'Mi paleta', colors: colors as string[] }, who, visOf(shared))
    setAdding(false); setName('')
  }
  return <>
    <Section title="Mis paletas" footer="Toca un color para copiar su código.">
      {items.map(p => <div key={p.id} className="card pal"><div className="pal-h"><b>{p.name}</b>{!ro && <button className="btn plain" onClick={() => confirm('¿Borrar paleta?') && remove('palettes', p.id)}>Borrar</button>}</div><Swatches colors={p.colors} /></div>)}
      {!items.length && <p className="det" style={{ padding: '4px 2px' }}>{ro ? 'Nada compartido todavía' : 'Aún no guardas paletas.'}</p>}
      {!ro && !adding && <button className="btn filled block" style={{ marginTop: 10 }} onClick={() => setAdding(true)}>＋ Nueva paleta</button>}
      {!ro && adding && <div className="card pal">
        <input className="field" style={{ textAlign: 'left', marginBottom: 10 }} placeholder="Nombre de la paleta" value={name} onChange={e => setName(e.target.value)} />
        <div className="pickers">{cols.map((c, i) => <input key={i} type="color" aria-label={`Color ${i + 1}`} value={isHex(c) ? c : '#000000'} onChange={e => setCols(cols.map((x, j) => j === i ? e.target.value : x))} />)}</div>
        <div className="group" style={{ marginTop: 10 }}><ShareToggle v={shared} set={setShared} /></div>
        <div className="craft-act"><button className="btn plain" onClick={() => setAdding(false)}>Cancelar</button><button className="btn filled" onClick={save}>Guardar</button></div>
      </div>}
    </Section>
    <Section title="Sugeridas">
      {PALS.map(p => <div key={p.name} className="card pal"><div className="pal-h"><b>{p.name}</b>{!ro && <button className="btn plain" onClick={() => { add<Palette>('palettes', { name: p.name, colors: p.colors }, who, 'compartido'); toast('Paleta guardada') }}>Guardar</button>}</div><Swatches colors={p.colors} /></div>)}
    </Section>
  </>
}

/* ---------------- Reto de la semana ---------------- */
function Reto({ who, owner, ro }: P) {
  const r = retoOfWeek(today())
  const all = useDoc<Record<string, string[]>>('retos', {}), done = all[owner] || []
  const save = (l: string[]) => setDoc('retos', { ...getDoc<Record<string, string[]>>('retos', {}), [who]: l })
  const hecho = done.includes(r.week)
  const profiles = useProfiles()
  return <Section title="Reto creativo de la semana" footer="Cambia cada lunes.">
    <div className="card reto">
      <span className="reto-art" aria-hidden="true"><TallerArt only="bow" /></span>
      <b style={{ fontSize: 18 }}>{r.text}</b>
      <span className="sub">Semana del {dshort(r.week)}{ro ? ` · de ${profiles[owner].name}` : ''}</span>
      {hecho ? <p className="reto-ok">¡Lo hiciste! ✓</p> : !ro && <button className="btn filled block" onClick={() => { save([...done, r.week]); toast('¡Reto cumplido! ✓') }}>Lo hice ✓</button>}
      {hecho && !ro && <button className="btn plain" onClick={() => save(done.filter(w => w !== r.week))}>Deshacer</button>}
      <span className="sub">Retos cumplidos: {done.length}</span>
    </div>
  </Section>
}
