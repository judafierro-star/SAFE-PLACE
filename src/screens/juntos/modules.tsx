import { useMemo, useState } from 'react'
import { useProfiles } from '../../auth/session'
import { add, canDelete, remove, setDoc, update, useDoc, useList } from '../../data/store'
import type { Base, Person } from '../../data/types'
import { addDays, fmt, parse, today } from '../../logic/dates'
import { dayStatus, useChecks, useHabits } from '../../logic/habits'
import { goodDaysTogether, missingText, treeInfo, TREE_NAMES, type TreeDoc } from '../../logic/tree'
import { usePosts, type Post } from '../../logic/posts'
import { Section, toast } from '../../ui/kit'
import { readPhoto } from '../../ui/photo'
import { Foto } from '../../ui/Foto'
import { subirFoto } from '../../data/fotos'
import { FOTOS_NUBE, esTexto, metaDe } from '../../logic/fotos'
import { FormSheet, type Field } from './Form'

type P = { who: Person }
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const dayOf = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const longDate = (k: string) => fmt(k, { day: 'numeric', month: 'long', year: 'numeric' })

/** Lista con hoja de edición: patrón común de casi todos los módulos. */
function useEditor<T extends Base>(col: string, who: Person) {
  const [ed, setEd] = useState<T | 'new' | null>(null)
  const save = (v: Partial<T>) => ed === 'new' ? add<T>(col, v as any, who, 'juntos') : ed && update<T>(col, ed.id, v)
  const del = ed && ed !== 'new' && canDelete(ed, who) ? () => remove(col, ed.id) : undefined
  return { ed, setEd, save, del }
}
function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return <button className="row" onClick={onClick}><span className="grow" style={{ color: 'var(--accent)' }}>＋ {label}</span></button>
}
function Empty({ children }: { children: string }) { return <div className="row"><span className="grow det">{children}</span></div> }
const Stars = ({ n }: { n?: number }) => n ? <span className="starline">{'★'.repeat(n)}</span> : null

/* ---------------- Biblioteca ---------------- */
interface Book extends Base { kind: string; title: string; author: string; st: string; note: string; rating: Partial<Record<Person, number>> }
const BOOK_ST = ['Queremos', 'En curso', 'Terminado']
export function Biblioteca({ who }: P) {
  const items = useList<Book>('library'), names = useProfiles()
  const [kind, setKind] = useState('Todo')
  const e = useEditor<Book>('library', who)
  const shown = items.filter(i => kind === 'Todo' || i.kind === kind)
  const fields: Field[] = [
    { k: 'title', label: 'Título', type: 'text', req: true }, { k: 'kind', label: 'Tipo', type: 'select', options: ['Libro', 'Serie', 'Película'] },
    { k: 'author', label: 'Autor o plataforma', type: 'text' }, { k: 'st', label: 'Estado', type: 'select', options: BOOK_ST },
    { k: 'mine', label: 'Mi calificación', type: 'stars' }, { k: 'note', label: 'Nota', type: 'area', ph: 'Qué nos dejó…' },
  ]
  const cur = e.ed && e.ed !== 'new' ? e.ed : undefined
  return (
    <>
      <div className="segmented" style={{ marginBottom: 12 }}>{['Todo', 'Libro', 'Serie', 'Película'].map(k => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{k === 'Todo' ? k : k + 's'}</button>)}</div>
      {BOOK_ST.map(st => (
        <Section key={st} title={st}>
          <div className="group">
            {shown.filter(i => i.st === st).map(i => (
              <button key={i.id} className="row" onClick={() => e.setEd(i)}>
                <span className="ic" style={{ background: i.kind === 'Libro' ? '#8B5E3C' : i.kind === 'Serie' ? '#2563EB' : '#DC2626' }}>{i.kind === 'Libro' ? '📖' : i.kind === 'Serie' ? '📺' : '🎬'}</span>
                <span className="grow">{i.title}<span className="sub">{[i.author, ...(['j', 's'] as Person[]).filter(p => i.rating?.[p]).map(p => `${names[p].name} ${'★'.repeat(i.rating[p]!)}`)].filter(Boolean).join(' · ')}</span></span>
              </button>
            ))}
            {!shown.some(i => i.st === st) && <Empty>Nada aquí</Empty>}
            {st === 'Queremos' && <AddRow label="Agregar" onClick={() => e.setEd('new')} />}
          </div>
        </Section>
      ))}
      {e.ed && <FormSheet title={cur ? 'Editar' : 'Agregar'} fields={fields} initial={cur ? { ...cur, mine: cur.rating?.[who] ?? 0 } : {}} onDelete={e.del} onClose={() => e.setEd(null)}
        onSave={({ mine, ...v }) => e.save({ ...v, rating: { ...(cur?.rating ?? {}), [who]: mine ?? 0 } } as Partial<Book>)} />}
    </>
  )
}

/* ---------------- Salidas ---------------- */
interface Outing extends Base { title: string; place: string; cat: string; cost: string; doneOn?: string; rating?: number; note: string }
const OUT_CATS = ['Comida', 'Aire libre', 'Cultura', 'En casa', 'Viaje', 'Iglesia', 'Deporte']
export function Salidas({ who }: P) {
  const items = useList<Outing>('outings')
  const [tab, setTab] = useState<'ideas' | 'hechas'>('ideas')
  const [idea, setIdea] = useState<Outing | null>(null)
  const e = useEditor<Outing>('outings', who)
  const ideas = items.filter(i => !i.doneOn), done = items.filter(i => i.doneOn).sort((a, b) => b.doneOn!.localeCompare(a.doneOn!))
  const fields: Field[] = [
    { k: 'title', label: 'Plan', type: 'text', req: true, ph: 'Picnic en el parque' }, { k: 'place', label: 'Lugar', type: 'text' },
    { k: 'cat', label: 'Tipo', type: 'select', options: OUT_CATS }, { k: 'cost', label: 'Costo', type: 'select', options: ['Gratis', '$', '$$', '$$$'] },
    { k: 'doneOn', label: 'Lo hicimos el', type: 'date' }, { k: 'rating', label: 'Cómo estuvo', type: 'stars' }, { k: 'note', label: 'Nota', type: 'area' },
  ]
  return (
    <>
      <div className="segmented" style={{ marginBottom: 12 }}>
        <button aria-pressed={tab === 'ideas'} onClick={() => setTab('ideas')}>Ideas ({ideas.length})</button>
        <button aria-pressed={tab === 'hechas'} onClick={() => setTab('hechas')}>Hechas ({done.length})</button>
      </div>
      {tab === 'ideas' && <>
        <button className="btn filled block" disabled={!ideas.length} onClick={() => setIdea(pick(ideas))}>🎲 Sorpréndenos</button>
        {idea && <div className="card pickcard"><span className="kpi-l">Hoy toca</span><b>{idea.title}</b><span className="sub">{[idea.cat, idea.place, idea.cost].filter(Boolean).join(' · ')}</span>
          <button className="btn" onClick={() => { update<Outing>('outings', idea.id, { doneOn: today() }); setIdea(null); toast('¡Disfrútenlo! Quedó en Hechas') }}>Lo hacemos hoy</button></div>}
        <Section><div className="group">
          {ideas.map(i => <button key={i.id} className="row" onClick={() => e.setEd(i)}><span className="grow">{i.title}<span className="sub">{[i.cat, i.place, i.cost].filter(Boolean).join(' · ')}</span></span></button>)}
          {!ideas.length && <Empty>Anoten planes que quieran hacer</Empty>}
          <AddRow label="Nueva idea" onClick={() => e.setEd('new')} />
        </div></Section>
      </>}
      {tab === 'hechas' && <Section footer={`${done.length} salidas juntos`}><div className="group">
        {done.map(i => <button key={i.id} className="row" onClick={() => e.setEd(i)}><span className="grow">{i.title}<span className="sub">{fmt(i.doneOn!, { day: 'numeric', month: 'short', year: 'numeric' })}{i.place ? ' · ' + i.place : ''}</span></span><Stars n={i.rating} /></button>)}
        {!done.length && <Empty>Aún no marcan ninguna</Empty>}
      </div></Section>}
      {e.ed && <FormSheet title={e.ed === 'new' ? 'Nueva idea' : 'Editar'} fields={fields} initial={e.ed === 'new' ? {} : e.ed} onDelete={e.del} onClose={() => e.setEd(null)} onSave={v => e.save({ ...v, doneOn: v.doneOn || undefined } as Partial<Outing>)} />}
    </>
  )
}

/* ---------------- Música ---------------- */
interface Song extends Base { title: string; artist: string; url: string; why: string; ours?: boolean }
export function Musica({ who }: P) {
  const items = useList<Song>('songs'), names = useProfiles()
  const e = useEditor<Song>('songs', who)
  const ours = items.find(s => s.ours)
  const fields: Field[] = [{ k: 'title', label: 'Canción', type: 'text', req: true }, { k: 'artist', label: 'Artista', type: 'text' }, { k: 'url', label: 'Enlace', type: 'url', ph: 'Spotify, YouTube…' }, { k: 'why', label: 'Por qué me recuerda a ti', type: 'area' }]
  const setOurs = (s: Song) => { items.filter(x => x.ours && x.id !== s.id).forEach(x => update<Song>('songs', x.id, { ours: false })); update<Song>('songs', s.id, { ours: !s.ours }) }
  return (
    <>
      {ours && <div className="card ours"><span className="kpi-l">Nuestra canción</span><b>🎵 {ours.title}</b><span className="sub">{ours.artist}</span>{ours.url && <a className="btn" href={ours.url} target="_blank" rel="noreferrer">Escuchar</a>}</div>}
      <Section footer="Toca ☆ para elegir nuestra canción."><div className="group">
        {[...items].reverse().map(s => (
          <div key={s.id} className="row">
            <button className="grow" style={{ textAlign: 'left' }} onClick={() => e.setEd(s)}>{s.title}<span className="sub">{[s.artist, `de ${names[s.by].name}`, s.why].filter(Boolean).join(' · ')}</span></button>
            {s.url && <a className="btn plain" href={s.url} target="_blank" rel="noreferrer" aria-label="Escuchar">▶︎</a>}
            <button className="btn plain" aria-label="Nuestra canción" onClick={() => setOurs(s)}>{s.ours ? '★' : '☆'}</button>
          </div>
        ))}
        {!items.length && <Empty>Dedíquense canciones</Empty>}
        <AddRow label="Dedicar una canción" onClick={() => e.setEd('new')} />
      </div></Section>
      {e.ed && <FormSheet title={e.ed === 'new' ? 'Nueva canción' : 'Editar'} fields={fields} initial={e.ed === 'new' ? {} : e.ed} onDelete={e.del} onClose={() => e.setEd(null)} onSave={e.save} />}
    </>
  )
}

/* ---------------- Frases ---------------- */
interface Quote extends Base { text: string; said: string; context: string }
export function Frases({ who }: P) {
  const items = useList<Quote>('quotes'), names = useProfiles()
  const [shown, setShown] = useState<Quote | null>(null)
  const e = useEditor<Quote>('quotes', who)
  const q = shown ?? items[items.length - 1]
  const fields: Field[] = [{ k: 'text', label: 'Frase', type: 'area', req: true, ph: 'Lo que dijo…' }, { k: 'said', label: 'La dijo', type: 'select', options: [names.j.name, names.s.name, 'Los dos', 'Otra persona'] }, { k: 'context', label: 'Contexto', type: 'text', ph: 'Cuándo o por qué' }]
  return (
    <>
      {q && <div className="card quote"><p className="hand">“{q.text}”</p><span className="sub">— {q.said}{q.context ? `, ${q.context}` : ''}</span>
        {items.length > 1 && <button className="btn" onClick={() => { let n = pick(items); if (n.id === q.id) n = items.find(x => x.id !== q.id)!; setShown(n) }}>Otra frase</button>}</div>}
      <Section><div className="group">
        {[...items].reverse().map(x => <button key={x.id} className="row" onClick={() => e.setEd(x)}><span className="grow">“{x.text}”<span className="sub">{x.said}{x.context ? ` · ${x.context}` : ''}</span></span></button>)}
        {!items.length && <Empty>Guarden sus frases y chistes internos</Empty>}
        <AddRow label="Nueva frase" onClick={() => e.setEd('new')} />
      </div></Section>
      {e.ed && <FormSheet title={e.ed === 'new' ? 'Nueva frase' : 'Editar'} fields={fields} initial={e.ed === 'new' ? {} : e.ed} onDelete={e.del} onClose={() => e.setEd(null)} onSave={e.save} />}
    </>
  )
}

/* ---------------- Cápsulas del tiempo ---------------- */
interface Capsule extends Base { title: string; text: string; img?: string; openOn: string; opened?: boolean }
export function Capsulas({ who }: P) {
  const items = useList<Capsule>('capsules'), names = useProfiles()
  const [open, setOpen] = useState<Capsule | null>(null)
  const [nw, setNw] = useState(false)
  const [draft, setDraft] = useState<object>() // lo escrito, si la foto no pudo subir
  const t = today()
  const fields: Field[] = [{ k: 'title', label: 'Título', type: 'text', req: true, ph: 'Para nuestro aniversario' }, { k: 'openOn', label: 'Se abre el', type: 'date', req: true }, { k: 'text', label: 'Mensaje', type: 'area', req: true, ph: 'Querido nosotros del futuro…' }, { k: 'img', label: 'Agregar foto', type: 'img' }]
  const sorted = [...items].sort((a, b) => a.openOn.localeCompare(b.openOn))
  return (
    <>
      <p className="subtitle">Escriban algo hoy y se abre en la fecha que elijan. Ni quien la escribe puede leerla antes.</p>
      <div className="capsules">
        {sorted.map(c => {
          const ready = c.openOn <= t
          const days = Math.ceil((parse(c.openOn).getTime() - parse(t).getTime()) / 864e5)
          return (
            <button key={c.id} className={'capsule' + (ready ? ' ready' : '')} onClick={() => ready ? (setOpen(c), !c.opened && update<Capsule>('capsules', c.id, { opened: true })) : toast(`Faltan ${days} días`)}>
              <span className="cap-ic">{ready ? (c.opened ? '📜' : '🎁') : '🔒'}</span>
              <b>{c.title}</b>
              <span className="sub">{ready ? (c.opened ? 'Abierta' : '¡Ya se puede abrir!') : `Se abre en ${days} ${days === 1 ? 'día' : 'días'}`}</span>
              <span className="sub">de {names[c.by].name}</span>
            </button>
          )
        })}
        <button className="capsule add" onClick={() => setNw(true)}><span className="cap-ic">＋</span><b>Nueva cápsula</b></button>
      </div>
      {nw && <FormSheet title="Nueva cápsula" saveLabel="Sellar" fields={fields} initial={draft ?? { openOn: addDays(t, 365) }} onClose={() => setNw(false)}
        onSave={async v => {
          if (v.openOn <= t) return toast('Elige una fecha futura')
          // La foto se sube antes de guardar: así el otro teléfono no la recibe antes de la fecha.
          if (FOTOS_NUBE && esTexto(v.img) && (await import('../../firebase/app')).auth.currentUser) {
            toast('Subiendo la foto…')
            try { v.img = await subirFoto(who, v.img, metaDe({ id: '', by: who, vis: 'juntos', ts: 0, updated: 0, openOn: v.openOn })) }
            catch { setDraft(v); setNw(true); return toast('Para sellar una cápsula con foto necesitas internet') }
          }
          add<Capsule>('capsules', v as any, who, 'juntos'); setDraft(undefined); toast('Cápsula sellada 🔒')
        }} />}
      {open && (
        <div className="scrim" onClick={() => setOpen(null)} style={{ display: 'grid', placeItems: 'center', padding: 20 }}>
          <div className="card letter" onClick={e => e.stopPropagation()}>
            <span className="kpi-l">Sellada el {longDate(dayOf(open.ts))} por {names[open.by].name}</span>
            <h2>{open.title}</h2>
            {open.img && <Foto src={open.img} />}
            <p className="hand">{open.text}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              {canDelete(open, who) ? <button className="btn plain danger" onClick={() => { if (confirm('¿Borrar la cápsula?')) { remove('capsules', open.id); setOpen(null) } }}>Borrar</button> : <span />}
              <button className="btn filled" onClick={() => setOpen(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/* ---------------- Ruleta ---------------- */
interface Wheel extends Base { name: string; opts: string[] }
const WHEEL_DEFAULTS: Record<string, string[]> = {
  '¿Qué comemos?': ['Pizza', 'Sushi', 'Hamburguesa', 'Arepas', 'Comida china', 'Cocinamos'],
  '¿Qué hacemos?': ['Cine', 'Caminar', 'Juegos de mesa', 'Café', 'Peli en casa', 'Visitar familia'],
  '¿Quién lava?': ['Juanda', 'Saimar'],
}
const WCOL = ['#E10600', '#7B5CD6', '#F5B700', '#22C55E', '#2563EB', '#EC4899', '#F97316', '#14B8A6']
export function Ruleta({ who }: P) {
  const saved = useList<Wheel>('wheels')
  const wheels: { id?: string; by?: Person; name: string; opts: string[] }[] = [...Object.entries(WHEEL_DEFAULTS).filter(([n]) => !saved.some(w => w.name === n)).map(([name, opts]) => ({ name, opts })), ...saved]
  const [i, setI] = useState(0)
  const [rot, setRot] = useState(0)
  const [res, setRes] = useState<string | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [ed, setEd] = useState<'edit' | 'new' | null>(null)
  const w = wheels[Math.min(i, wheels.length - 1)]
  const n = w.opts.length, seg = 360 / n
  const bg = `conic-gradient(${w.opts.map((_, k) => `${WCOL[k % WCOL.length]} ${k * seg}deg ${(k + 1) * seg}deg`).join(',')})`
  const spin = () => {
    if (spinning || n < 2) return
    const k = Math.floor(Math.random() * n)
    // la flecha está arriba: el centro del segmento k debe quedar en 0°
    const target = rot - (rot % 360) + 360 * 5 + (360 - (k * seg + seg / 2))
    setRes(null); setSpinning(true); setRot(target)
    setTimeout(() => { setRes(w.opts[k]); setSpinning(false); navigator.vibrate?.(30) }, 4100)
  }
  const saveWheel = (v: Record<string, any>) => {
    const data = { name: v.name, opts: String(v.opts).split(/\n|,/).map((s: string) => s.trim()).filter(Boolean).slice(0, 12) }
    if (data.opts.length < 2) return toast('Pon al menos 2 opciones')
    if (ed === 'edit' && w.id) update<Wheel>('wheels', w.id, data)
    else { add<Wheel>('wheels', data as any, who, 'juntos'); setI(wheels.length) }
  }
  return (
    <>
      <div className="chips" style={{ marginBottom: 14 }}>
        {wheels.map((x, k) => <button key={x.name} className="chip" aria-pressed={k === i} onClick={() => { setI(k); setRes(null) }}>{x.name}</button>)}
        <button className="chip" onClick={() => setEd('new')}>＋ Nueva</button>
      </div>
      <div className="wheel-wrap">
        <span className="wheel-arrow">▼</span>
        <div className="wheel" style={{ background: bg, transform: `rotate(${rot}deg)` }}>
          {w.opts.map((o, k) => <span key={k} className="wheel-l" style={{ transform: `rotate(${k * seg + seg / 2}deg) translateY(-38%)` }}><em>{o}</em></span>)}
        </div>
        <button className="wheel-btn" onClick={spin} disabled={spinning}>{spinning ? '…' : 'Girar'}</button>
      </div>
      <div className="wheel-res">{res ? <><span className="kpi-l">Salió</span><b>{res}</b></> : <span className="sub">{w.name}</span>}</div>
      <button className="btn plain block" onClick={() => setEd('edit')}>Editar opciones</button>
      {ed && <FormSheet title={ed === 'new' ? 'Nueva ruleta' : 'Editar ruleta'} fields={[{ k: 'name', label: 'Pregunta', type: 'text', req: true }, { k: 'opts', label: 'Opciones (una por línea)', type: 'area', req: true }]}
        initial={ed === 'edit' ? { name: w.name, opts: w.opts.join('\n') } : {}} onClose={() => setEd(null)} onSave={saveWheel}
        onDelete={ed === 'edit' && w.id && canDelete(w, who) ? () => { remove('wheels', w.id!); setI(0) } : undefined} />}
    </>
  )
}

/* ---------------- Nuestro árbol ---------------- */
interface Water extends Base { date: string }
function TreeSvg({ n }: { n: number }) {
  const g = '#4FA25B', gd = '#2F7D3E', tr = '#8A5A2B'
  const ground = <ellipse cx="30" cy="64" rx="22" ry="5" fill="#8A5A2B" opacity=".85" />
  if (n === 0) return <svg viewBox="0 0 60 70" aria-hidden="true">{ground}<circle cx="30" cy="61" r="2.6" fill="#5A3A1B" /></svg>
  const th = [0, 8, 16, 24, 30, 34, 36, 38][n], w = [0, 1.6, 2.2, 3.2, 4.6, 5.6, 6, 6.4][n], top = 62 - th
  if (n <= 2) return (
    <svg viewBox="0 0 60 70" aria-hidden="true">{ground}
      <path d={`M30 62V${top}`} stroke={g} strokeWidth={w} strokeLinecap="round" />
      <path d={`M30 ${top + 4}Q19 ${top - 2} 15 ${top - 6}Q27 ${top - 6} 30 ${top + 4}z`} fill={g} />
      {n >= 2 && <path d={`M30 ${top + 7}Q41 ${top + 1} 45 ${top - 3}Q33 ${top - 3} 30 ${top + 7}z`} fill={g} />}
    </svg>)
  const R = [0, 0, 0, 9, 13, 17, 19, 20][n], cy = top - 2
  const flowers: [number, number][] = [[-.5, -.2], [.4, -.5], [.1, .35], [-.15, -.65], [.62, .2]]
  const fruits: [number, number][] = [[-.55, 0], [.45, -.35], [.15, .45], [-.1, -.6], [.62, .25], [-.5, .5]]
  return (
    <svg viewBox="0 0 60 70" aria-hidden="true">{ground}
      <path d={`M30 62V${top}`} stroke={tr} strokeWidth={w} strokeLinecap="round" />
      {n >= 5 && <path d={`M30 ${top + 10}Q20 ${top + 4} 15 ${top}M30 ${top + 12}Q40 ${top + 6} 45 ${top + 2}`} stroke={tr} strokeWidth="2.6" fill="none" strokeLinecap="round" />}
      <g fill={g}><circle cx="30" cy={cy} r={R} /><circle cx={30 - R * .7} cy={cy + R * .35} r={R * .7} /><circle cx={30 + R * .7} cy={cy + R * .35} r={R * .7} /></g>
      <circle cx={30 + R * .2} cy={cy + R * .2} r={R * .45} fill={gd} opacity=".35" />
      {n === 6 && flowers.map(([x, y], i) => <g key={i} transform={`translate(${30 + x * R} ${cy + y * R})`}><circle r="2.1" fill="#F9B4C6" /><circle r=".9" fill="#F6C026" /></g>)}
      {n === 7 && fruits.map(([x, y], i) => <circle key={i} cx={30 + x * R} cy={cy + y * R} r="2.3" fill={i % 2 ? '#F6C026' : '#D9322E'} stroke="#3A2A40" strokeWidth=".6" />)}
    </svg>)
}

export function Jardin({ who }: P) {
  const water = useList<Water>('water'), posts = usePosts(), habits = useHabits(), checks = useChecks(), names = useProfiles()
  const tree = useDoc<TreeDoc>('tree', {})
  const t = today()
  const postDays = useMemo(() => new Set(posts.map(p => `${dayOf(p.ts)}_${p.by}`)), [posts])
  const watered = new Set(water.map(w => `${w.date}_${w.by}`))
  const care = (d: string, p: Person) => watered.has(`${d}_${p}`) || postDays.has(`${d}_${p}`)
  const good = (d: string) => dayStatus(habits, checks, 'j', d) === 'bueno' && dayStatus(habits, checks, 's', d) === 'bueno'
  const anyDone = (d: string, p: Person) => Object.values(checks[`${d}_${p}`] ?? {}).some(v => v > 0)
  const n = tree.planted ? goodDaysTogether(tree.planted, t, good, d => anyDone(d, 'j') && anyDone(d, 's')) : 0
  const info = treeInfo(n)
  const mine = watered.has(`${t}_${who}`), other = who === 'j' ? 's' : 'j'
  if (!tree.planted) return (
    <div className="card tree-hero">
      <div className="tree-pic"><TreeSvg n={0} /></div>
      <div className="grow">
        <b>🌳 Nuestro árbol</b>
        <p className="sub" style={{ margin: '4px 0 10px' }}>Una semilla para los dos que tarda un año en ser árbol. Crece con cada día bueno de los dos juntos.</p>
        <button className="btn filled" onClick={() => { setDoc<TreeDoc>('tree', { planted: t }); toast('Plantaron su árbol 🌱') }}>Plantar nuestro árbol</button>
      </div>
    </div>
  )
  return (
    <>
      <div className="card tree-hero">
        <div className="tree-pic"><TreeSvg n={info.stage} /></div>
        <div className="grow">
          <b>{info.name}</b>
          <span className="sub" style={{ display: 'block' }}>{n} {n === 1 ? 'día bueno juntos' : 'días buenos juntos'} · desde {fmt(tree.planted, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <div className="tree-bar" role="img" aria-label={`Progreso hacia la siguiente etapa: ${info.pct}%`}><i style={{ width: `${info.pct}%` }} /></div>
          <span className="sub">{missingText(info)}</span>
        </div>
      </div>
      <div className="tree-stages">{TREE_NAMES.map((nm, i) => <span key={nm} className={i <= info.stage ? 'on' : ''}>{i + 1}. {nm}</span>)}</div>
      <p className="subtitle" style={{ marginTop: 14 }}>Cuenta un día cuando los dos tienen un día bueno de hábitos (hoy cuenta si los dos ya hicieron algo).</p>
      <button className="btn filled block" style={{ marginTop: 6 }} disabled={mine} onClick={() => { add<Water>('water', { date: t }, who, 'juntos'); toast('Regaste el árbol 💧') }}>{mine ? 'Ya regaste hoy ✓' : '💧 Regar hoy'}</button>
      <p className="section-f" style={{ textAlign: 'center' }}>{care(t, other) ? `${names[other].name} ya lo cuidó hoy` : `${names[other].name} aún no lo cuida hoy`}</p>
    </>
  )
}

/* ---------------- Manada ---------------- */
interface Pal extends Base { name: string; rel: string; bday: string; img?: string; note: string }
const REL_IC: Record<string, string> = { Familia: '🏡', Amigos: '🤝', Iglesia: '⛪', Mascota: '🐾', Trabajo: '💼', U: '🎓' }
const nextBday = (b: string) => { if (!b) return null; const t = today(); let d = `${t.slice(0, 4)}${b.slice(4)}`; if (d < t) d = `${Number(t.slice(0, 4)) + 1}${b.slice(4)}`; return d }
export function Manada({ who }: P) {
  const items = useList<Pal>('people')
  const e = useEditor<Pal>('people', who)
  const [rel, setRel] = useState('Todos')
  const t = today()
  const soon = items.map(p => ({ p, d: nextBday(p.bday) })).filter(x => x.d && x.d <= addDays(t, 30)).sort((a, b) => a.d!.localeCompare(b.d!))
  const fields: Field[] = [{ k: 'name', label: 'Nombre', type: 'text', req: true }, { k: 'rel', label: 'Grupo', type: 'select', options: Object.keys(REL_IC) }, { k: 'bday', label: 'Cumpleaños', type: 'date' }, { k: 'img', label: 'Agregar foto', type: 'img' }, { k: 'note', label: 'Para no olvidar', type: 'area', ph: 'Gustos, regalos, cosas importantes…' }]
  return (
    <>
      <p className="subtitle">Nuestra gente: familia, amigos y mascotas.</p>
      {soon.length > 0 && <Section title="Cumpleaños próximos"><div className="group">
        {soon.map(({ p, d }) => <div key={p.id} className="row"><span>🎂</span><span className="grow">{p.name}<span className="sub">{d === t ? '¡Hoy!' : fmt(d!, { weekday: 'long', day: 'numeric', month: 'long' })}</span></span></div>)}
      </div></Section>}
      <div className="chips" style={{ margin: '14px 0 4px' }}>{['Todos', ...Object.keys(REL_IC)].map(r => <button key={r} className="chip" aria-pressed={rel === r} onClick={() => setRel(r)}>{r}</button>)}</div>
      <div className="pals">
        {items.filter(p => rel === 'Todos' || p.rel === rel).sort((a, b) => a.name.localeCompare(b.name)).map(p => (
          <button key={p.id} className="pal card" onClick={() => e.setEd(p)}>
            {p.img ? <Foto src={p.img} /> : <span className="pal-ic">{REL_IC[p.rel] ?? '🙂'}</span>}
            <b>{p.name}</b><span className="sub">{p.rel}{p.bday ? ` · ${fmt(p.bday, { day: 'numeric', month: 'short' })}` : ''}</span>
          </button>
        ))}
        <button className="pal card add" onClick={() => e.setEd('new')}><span className="pal-ic">＋</span><b>Agregar</b></button>
      </div>
      {e.ed && <FormSheet title={e.ed === 'new' ? 'Nueva persona' : 'Editar'} fields={fields} initial={e.ed === 'new' ? {} : e.ed} onDelete={e.del} onClose={() => e.setEd(null)} onSave={e.save} />}
    </>
  )
}

/* ---------------- Stickers ---------------- */
interface Sticker extends Base { img: string }
const EMOJI_ST = ['🌻', '🏎️', '❤️', '🥺', '🙏', '😘', '🔥', '🤗', '💪', '🍕', '😴', '🎉', '☕', '📚', '⚽', '💌']
export function Stickers({ who }: P) {
  const custom = useList<Sticker>('stickers'), names = useProfiles()
  const other = names[who === 'j' ? 's' : 'j'].name
  const send = (s: { emoji?: string; img?: string }) => {
    add<Post>('posts', { kind: 'mensaje', text: '', sticker: s.emoji ?? s.img, rx: {}, replies: [], seen: {} }, who, 'compartido')
    toast(`Sticker enviado a ${other}`)
  }
  const create = async (f?: File) => {
    const img = f && await readPhoto(f, 256, 0.85, 150_000) // el sticker se copia dentro de cada publicación
    if (img) { add<Sticker>('stickers', { img }, who, 'juntos'); toast('Sticker creado') }
  }
  return (
    <>
      <p className="subtitle">Toca un sticker para mandárselo a {other} en el muro. Pueden crear los suyos con fotos.</p>
      <Section title="Emojis"><div className="stickerboard">{EMOJI_ST.map(s => <button key={s} onClick={() => send({ emoji: s })}>{s}</button>)}</div></Section>
      <Section title="Nuestros stickers" footer="Mantén presionado uno tuyo para borrarlo.">
        <div className="stickerboard">
          {custom.map(s => <button key={s.id} onClick={() => send({ img: s.img })} onContextMenu={ev => { ev.preventDefault(); if (canDelete(s, who) && confirm('¿Borrar sticker?')) remove('stickers', s.id) }}><Foto src={s.img} alt="" /></button>)}
          <label className="st-add">＋<input type="file" accept="image/*" hidden onChange={ev => create(ev.target.files?.[0])} /></label>
        </div>
      </Section>
    </>
  )
}

/* ---------------- Momentos ---------------- */
interface Moment extends Base { title: string; date: string; img?: string; text: string }
const ago = (d: string) => {
  const a = parse(d), b = parse(today())
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(); if (b.getDate() < a.getDate()) m--
  if (m >= 12) return `hace ${Math.floor(m / 12)} ${Math.floor(m / 12) === 1 ? 'año' : 'años'}`
  if (m >= 1) return `hace ${m} ${m === 1 ? 'mes' : 'meses'}`
  const dd = Math.round((b.getTime() - a.getTime()) / 864e5)
  return dd <= 0 ? (dd === 0 ? 'hoy' : 'próximamente') : `hace ${dd} ${dd === 1 ? 'día' : 'días'}`
}
export function Momentos({ who }: P) {
  const items = useList<Moment>('moments')
  const e = useEditor<Moment>('moments', who)
  const fields: Field[] = [{ k: 'title', label: 'Momento', type: 'text', req: true, ph: 'Nuestra primera cita' }, { k: 'date', label: 'Fecha', type: 'date', req: true }, { k: 'img', label: 'Agregar foto', type: 'img' }, { k: 'text', label: 'Lo que recordamos', type: 'area' }]
  const t = today()
  const anniv = items.filter(m => m.date.slice(5) === t.slice(5) && m.date < t)
  return (
    <>
      {anniv.map(m => <div key={m.id} className="card ours"><span className="kpi-l">Un día como hoy</span><b>✨ {m.title}</b><span className="sub">{ago(m.date)}</span></div>)}
      <div className="timeline">
        {[...items].sort((a, b) => b.date.localeCompare(a.date)).map(m => (
          <button key={m.id} className="tl-item" onClick={() => e.setEd(m)}>
            <span className="tl-dot" />
            <span className="kpi-l">{longDate(m.date)} · {ago(m.date)}</span>
            <b>{m.title}</b>
            {m.img && <Foto src={m.img} />}
            {m.text && <span className="sub">{m.text}</span>}
          </button>
        ))}
        {!items.length && <div className="empty">Su historia empieza aquí: agreguen el primer momento</div>}
      </div>
      <button className="btn filled block" onClick={() => e.setEd('new')}>＋ Agregar momento</button>
      {e.ed && <FormSheet title={e.ed === 'new' ? 'Nuevo momento' : 'Editar'} fields={fields} initial={e.ed === 'new' ? { date: t } : e.ed} onDelete={e.del} onClose={() => e.setEd(null)} onSave={e.save} />}
    </>
  )
}
