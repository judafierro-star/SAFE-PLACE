import { useEffect, useMemo, useRef, useState } from 'react'
import { useProfiles } from '../../auth/session'
import { add, patchDoc, update, useList } from '../../data/store'
import type { Base, Person, Profile, Who } from '../../data/types'
import { DEFAULT_PROFILES } from '../../auth/session'
import { DAY_LETTERS, addDays, fmt, key, mondayOf, today } from '../../logic/dates'
import { dayScore, useChecks, useHabits } from '../../logic/habits'
import { moodInfo, moodOf, useMoods } from '../../logic/mood'
import { carinoStreak, isSealed, markSeen, preguntaHoy, usePosts, visiblePost, type Post, type PostKind } from '../../logic/posts'
import { Avatar, Section, Sheet, toast } from '../../ui/kit'
import { HabitList } from '../habits/HabitList'
import { readPhoto } from '../../ui/photo'
import { Foto } from '../../ui/Foto'
import { Composer } from './Composer'
import { JuntosGrid } from '../juntos/Juntos'
import { PostCard } from './PostCard'

export const COLORS: Record<Person, string> = { j: '#E10600', s: '#7B5CD6' }
type View = 'muro' | 'lado' | 'recuerdos' | 'juntos'
let lastView: View = 'muro' // se recuerda al volver de una página de Juntos
type Filter = 'todo' | 'foto' | 'mensaje' | 'reto' | 'sorpresa'

export function Nosotros({ who }: { who: Person }) {
  const [view, setViewS] = useState<View>(lastView)
  const setView = (v: View) => { lastView = v; setViewS(v) }
  const profiles = useProfiles()
  const other: Person = who === 'j' ? 's' : 'j'
  const [me, setMe] = useState(false)
  return (
    <>
      <h1 className={'large-title' + (who === 's' ? ' hand' : '')}>Nosotros</h1>
      <div className="segmented" role="group" aria-label="Vista" style={{ margin: '10px 0 14px' }}>
        {([['muro', 'Muro'], ['lado', 'Lado a lado'], ['recuerdos', 'Recuerdos'], ['juntos', 'Juntos']] as [View, string][]).map(([v, l]) => (
          <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{l}</button>
        ))}
      </div>
      {view === 'muro' && <Muro who={who} other={other} profiles={profiles} onMe={() => setMe(true)} />}
      {view === 'lado' && <LadoALado who={who} profiles={profiles} />}
      {view === 'juntos' && <JuntosGrid />}
      {view === 'recuerdos' && <Recuerdos who={who} profiles={profiles} />}
      {me && <ProfileSheet who={who} p={profiles[who]} onClose={() => setMe(false)} />}
    </>
  )
}

/* ---------------- Muro ---------------- */
function Muro({ who, other, profiles, onMe }: { who: Person; other: Person; profiles: Record<Who, Profile>; onMe: () => void }) {
  const posts = usePosts()
  const moods = useMoods()
  const [compose, setCompose] = useState<{ kind?: PostKind; text?: string } | null>(null)
  const [edit, setEdit] = useState<Post | null>(null)
  const [zoom, setZoom] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('todo')
  const [q, setQ] = useState('')
  const [answer, setAnswer] = useState('')
  useEffect(() => { markSeen(who) }, [who, posts.length])

  const names = { j: profiles.j.name, s: profiles.s.name }
  const avatars = { j: profiles.j.avatar, s: profiles.s.avatar }
  const pregunta = preguntaHoy()
  const shown = useMemo(() => posts
    // Un sobre cerrado sale en el muro, pero no en filtros ni búsquedas que delaten qué trae.
    .filter(p => visiblePost(p, who) || isSealed(p, who))
    .filter(p => filter === 'todo' || (filter === 'sorpresa' ? !!p.until : !isSealed(p, who) && (filter === 'mensaje' ? (p.kind === 'mensaje' || p.kind === 'gratitud') : p.kind === filter)))
    .filter(p => !q.trim() || !isSealed(p, who) && `${p.text} ${p.place ?? ''} ${p.replies?.map(r => r.text).join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => Number(!!b.pin) - Number(!!a.pin) || b.ts - a.ts), [posts, who, filter, q])
  const racha = carinoStreak(posts)
  const answered = posts.some(p => p.by === who && p.text.startsWith('❓ ' + pregunta) && key(new Date(p.ts)) === today())

  const sendAnswer = () => {
    if (!answer.trim()) return
    add<Post>('posts', { kind: 'mensaje', text: `❓ ${pregunta}\n${answer.trim()}`, color: '#E4D6FF', rx: {}, replies: [], seen: {} }, who, 'compartido')
    setAnswer(''); toast('Respuesta publicada')
  }

  return (
    <>
      <div className="stories">
        {([who, other] as Person[]).map(p => {
          const m = moodInfo(moodOf(moods, p)?.v)
          return (
            <button key={p} className="story" onClick={p === who ? onMe : undefined}>
              <span className="story-ring" style={{ borderColor: COLORS[p] }}><Avatar name={names[p]} src={avatars[p]} size={58} color={COLORS[p]} /></span>
              {m && <span className="story-mood">{m.e}</span>}
              <span className="story-n">{p === who ? 'Yo' : names[p]}</span>
            </button>
          )
        })}
        <div className="story-streak"><b className="num">{racha}</b><span>{racha === 1 ? 'día' : 'días'} de cariño</span></div>
      </div>
      {profiles[other].about && <p className="section-f" style={{ marginTop: -4 }}>{names[other]}: “{profiles[other].about}”</p>}

      <div className="card qday">
        <span className="kpi-l">Pregunta del día</span>
        <b>{pregunta}</b>
        {answered ? <span className="sub">Ya respondiste hoy ✓</span> : (
          <div className="reply-box">
            <input className="field" style={{ textAlign: 'left' }} placeholder="Tu respuesta…" value={answer} onChange={e => setAnswer(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendAnswer()} />
            <button className="btn plain" disabled={!answer.trim()} onClick={sendAnswer}>Enviar</button>
          </div>
        )}
      </div>

      <div className="quick">
        {([['mensaje', '💌', 'Mensajito'], ['foto', '📷', 'Foto'], ['gratitud', '🙏', 'Gratitud'], ['reto', '🎯', 'Reto']] as [PostKind, string, string][]).map(([k, i, l]) => (
          <button key={k} onClick={() => setCompose({ kind: k })}><span>{i}</span>{l}</button>
        ))}
      </div>

      <div className="chips" style={{ margin: '14px 0 8px' }}>
        {([['todo', 'Todo'], ['foto', 'Fotos'], ['mensaje', 'Mensajes'], ['reto', 'Retos'], ['sorpresa', 'Sorpresas']] as [Filter, string][]).map(([f, l]) => (
          <button key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>{l}</button>
        ))}
      </div>
      <input className="field search" type="search" placeholder="Buscar en el muro" value={q} onChange={e => setQ(e.target.value)} />

      <div className="feed">
        {shown.length === 0 && <div className="empty">{posts.length ? 'Nada con ese filtro' : `Escríbele algo a ${names[other]} 💌`}</div>}
        {shown.map(p => <PostCard key={p.id} p={p} who={who} names={names} colors={COLORS} avatars={avatars} onEdit={setEdit} onZoom={setZoom} />)}
      </div>

      <button className="fab" aria-label="Nueva publicación" onClick={() => setCompose({})}>＋</button>
      {(compose || edit) && <Composer who={who} other={names[other]} initial={compose ?? undefined} edit={edit ?? undefined} onClose={() => { setCompose(null); setEdit(null) }} />}
      {zoom && <div className="zoom" onClick={() => setZoom(null)}><Foto src={zoom} /></div>}
    </>
  )
}

/* ---------------- Lado a lado ---------------- */
interface Goal extends Base { name: string; target: number; unit: string; icon: string; contribs: Record<string, { by: Person; n: number; ts: number }>; done?: boolean }

function LadoALado({ who, profiles }: { who: Person; profiles: Record<Who, Profile> }) {
  const habits = useHabits(), checks = useChecks(), moods = useMoods()
  const goals = useList<Goal>('goals')
  const [newGoal, setNewGoal] = useState(false)
  const [give, setGive] = useState<Goal | null>(null)
  const mon = mondayOf(today())
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i))
  const order: Person[] = who === 'j' ? ['j', 's'] : ['s', 'j']

  return (
    <>
      <div className="lado">
        {order.map(p => {
          const sc = dayScore(habits, checks, p, today())
          const m = moodOf(moods, p), mi = moodInfo(m?.v)
          return (
            <div key={p} className="card lado-col" style={{ borderTop: `3px solid ${COLORS[p]}` }}>
              <div className="lado-h"><Avatar name={profiles[p].name} src={profiles[p].avatar} size={34} color={COLORS[p]} /><b>{p === who ? 'Yo' : profiles[p].name}</b></div>
              <div className="lado-k"><span className="num">{sc.done}/{sc.total}</span><span className="sub">hábitos</span></div>
              <div className="lado-k"><span className="num">{sc.max ? Math.round(sc.pts / sc.max * 100) : 0}%</span><span className="sub">puntos</span></div>
              <div className="lado-k"><span>{mi ? mi.e : '—'}</span><span className="sub">{mi ? mi.label : 'sin ánimo'}</span></div>
              <div className="week">
                {week.map((d, i) => {
                  const s = dayScore(habits, checks, p, d)
                  const pct = s.max ? s.pts / s.max : 0
                  return <span key={d} className={'wbar' + (d === today() ? ' now' : '')} title={`${Math.round(pct * 100)}%`}><i style={{ height: `${Math.max(4, pct * 100)}%`, background: d > today() ? 'var(--fill)' : COLORS[p] }} /><em>{DAY_LETTERS[i]}</em></span>
                })}
              </div>
            </div>
          )
        })}
      </div>

      {order.map(p => (
        <Section key={p} title={`Hoy de ${p === who ? 'mí' : profiles[p].name}`}>
          <HabitList who={p} readOnly={p !== who} />
        </Section>
      ))}

      <Section title="Metas en pareja" footer="Cada uno suma lo que aporta. Las ven los dos.">
        <div className="group">
          {goals.filter(g => !g.done).map(g => {
            const tot = { j: 0, s: 0 } as Record<Person, number>
            Object.values(g.contribs ?? {}).forEach(c => { tot[c.by] += c.n })
            const sum = tot.j + tot.s, pct = Math.min(1, sum / g.target)
            return (
              <button key={g.id} className="row" onClick={() => setGive(g)}>
                <span className="ic" style={{ background: 'var(--accent)' }}>{g.icon}</span>
                <span className="grow">{g.name}
                  <span className="goalbar"><i style={{ width: `${tot.j / g.target * 100}%`, background: COLORS.j }} /><i style={{ width: `${tot.s / g.target * 100}%`, background: COLORS.s }} /></span>
                  <span className="sub">{fmtN(sum)} de {fmtN(g.target)} {g.unit} · {Math.round(pct * 100)}%</span>
                </span>
              </button>
            )
          })}
          <button className="row" onClick={() => setNewGoal(true)}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Nueva meta</span></button>
        </div>
      </Section>
      {goals.some(g => g.done) && <Section title="Metas cumplidas"><div className="group">{goals.filter(g => g.done).map(g => <div key={g.id} className="row"><span>{g.icon}</span><span className="grow">{g.name}<span className="sub">{fmtN(g.target)} {g.unit}</span></span><span>🏁</span></div>)}</div></Section>}
      {newGoal && <GoalSheet who={who} onClose={() => setNewGoal(false)} />}
      {give && <GiveSheet who={who} g={give} onClose={() => setGive(null)} />}
    </>
  )
}
const fmtN = (n: number) => n.toLocaleString('es-CO')

function GoalSheet({ who, onClose }: { who: Person; onClose: () => void }) {
  const [name, setName] = useState(''), [target, setTarget] = useState(''), [unit, setUnit] = useState('$'), [icon, setIcon] = useState('✈️')
  const ok = name.trim() && Number(target) > 0
  return (
    <Sheet title="Nueva meta" onClose={onClose} action={<button className="btn plain" style={{ fontWeight: 600 }} disabled={!ok} onClick={() => { add<Goal>('goals', { name: name.trim(), target: Number(target), unit: unit.trim(), icon, contribs: {} }, who, 'juntos'); toast('Meta creada'); onClose() }}>Crear</button>}>
      <div className="chips" style={{ marginBottom: 12 }}>{['✈️', '🏠', '💍', '🚗', '📚', '🏃', '🙏', '🎁'].map(i => <button key={i} className="chip" aria-pressed={icon === i} onClick={() => setIcon(i)}>{i}</button>)}</div>
      <div className="group">
        <label className="row"><span className="grow">Meta</span><input className="field" placeholder="Viaje a Cartagena" value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="row"><span className="grow">Objetivo</span><input className="field" inputMode="decimal" placeholder="2000000" value={target} onChange={e => setTarget(e.target.value.replace(/[^\d.]/g, ''))} /></label>
        <label className="row"><span className="grow">Unidad</span><input className="field" placeholder="$, km, libros…" value={unit} onChange={e => setUnit(e.target.value)} /></label>
      </div>
    </Sheet>
  )
}

function GiveSheet({ who, g, onClose }: { who: Person; g: Goal; onClose: () => void }) {
  const [n, setN] = useState('')
  const hist = Object.entries(g.contribs ?? {}).sort((a, b) => b[1].ts - a[1].ts)
  const profiles = useProfiles()
  const sum = hist.reduce((s, [, c]) => s + c.n, 0)
  const save = () => {
    const v = Number(n); if (!v) return
    const id = Date.now().toString(36)
    update<Goal>('goals', g.id, { contribs: { [id]: { by: who, n: v, ts: Date.now() } }, ...(sum + v >= g.target ? { done: true } : {}) })
    toast(sum + v >= g.target ? '¡Meta cumplida! 🏁' : 'Aporte sumado'); onClose()
  }
  return (
    <Sheet title={`${g.icon} ${g.name}`} onClose={onClose} action={<button className="btn plain" style={{ fontWeight: 600 }} disabled={!Number(n)} onClick={save}>Sumar</button>}>
      <div className="group"><label className="row"><span className="grow">Mi aporte ({g.unit})</span><input className="field" inputMode="decimal" autoFocus value={n} onChange={e => setN(e.target.value.replace(/[^\d.]/g, ''))} /></label></div>
      <Section title="Historial">
        <div className="group">
          {hist.length === 0 && <div className="row"><span className="grow det">Aún no hay aportes</span></div>}
          {hist.map(([id, c]) => <div key={id} className="row"><span className="grow">{profiles[c.by].name}<span className="sub">{new Date(c.ts).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}</span></span><span className="num det">+{fmtN(c.n)}</span></div>)}
        </div>
      </Section>
    </Sheet>
  )
}

/* ---------------- Recuerdos ---------------- */
function Recuerdos({ who, profiles }: { who: Person; profiles: Record<Who, Profile> }) {
  const posts = usePosts().filter(p => visiblePost(p, who) && !isSealed(p, who))
  const grat = posts.filter(p => p.kind === 'gratitud')
  const fotos = posts.filter(p => p.img).sort((a, b) => a.ts - b.ts)
  const [paper, setPaper] = useState<Post | null>(null)
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(fotos.length / 2))
  useEffect(() => { setPage(pages - 1) }, [pages])
  const draw = () => {
    if (!grat.length) return toast('El frasco está vacío: escriban una gratitud')
    let p = grat[Math.floor(Math.random() * grat.length)]
    if (grat.length > 1 && p.id === paper?.id) p = grat.find(x => x.id !== paper?.id)!
    setPaper(p)
  }
  return (
    <>
      <Section title="Frasco de gratitud" footer={`${grat.length} papelitos guardados`}>
        <div className="card jar">
          <button className="jar-glass" onClick={draw} aria-label="Sacar un papelito">
            {grat.slice(0, 18).map((p, i) => <i key={p.id} style={{ background: p.color ?? '#FFE58A', transform: `rotate(${(i * 47) % 50 - 25}deg)` }} />)}
          </button>
          {paper ? (
            <div className="postit paper" style={{ background: paper.color ?? '#FFE58A' }}>
              <p>{paper.text}</p>
              <span className="sub">— {profiles[paper.by].name}, {fmt(key(new Date(paper.ts)), { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </div>
          ) : <button className="btn filled" onClick={draw}>Sacar un papelito</button>}
        </div>
      </Section>

      <Section title="Nuestro álbum" footer={fotos.length ? `Página ${page + 1} de ${pages}` : 'Las fotos del muro llegan aquí'}>
        <div className="card album">
          <div className="album-page">
            {fotos.slice(page * 2, page * 2 + 2).map((p, i) => (
              <figure key={p.id} className="polaroid" style={{ transform: `rotate(${i ? 2 : -2}deg)` }}>
                <Foto src={p.img!} alt={p.text} />
                <figcaption className="hand">{p.text || p.place || fmt(key(new Date(p.ts)), { day: 'numeric', month: 'short' })}</figcaption>
              </figure>
            ))}
            {!fotos.length && <div className="empty">📷</div>}
          </div>
          {pages > 1 && <div className="album-nav">
            <button className="btn plain" disabled={page === 0} onClick={() => setPage(page - 1)}>‹ Anterior</button>
            <button className="btn plain" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Siguiente ›</button>
          </div>}
        </div>
      </Section>
    </>
  )
}

/* ---------------- Perfil ---------------- */
function ProfileSheet({ who, p, onClose }: { who: Person; p: Profile; onClose: () => void }) {
  const [about, setAbout] = useState(p.about ?? '')
  const [avatar, setAvatar] = useState(p.avatar)
  const file = useRef<HTMLInputElement>(null)
  const save = () => { patchDoc('profiles', DEFAULT_PROFILES, { [who]: { ...p, about: about.trim(), avatar } }); toast('Perfil guardado'); onClose() }
  return (
    <Sheet title="Mi perfil" onClose={onClose} action={<button className="btn plain" style={{ fontWeight: 600 }} onClick={save}>Guardar</button>}>
      <div style={{ display: 'grid', placeItems: 'center', gap: 8, marginBottom: 16 }}>
        <Avatar name={p.name} src={avatar} size={96} color={COLORS[who]} />
        <button className="btn plain" onClick={() => file.current?.click()}>{avatar ? 'Cambiar foto' : 'Poner foto'}</button>
        {avatar && <button className="btn plain danger" onClick={() => setAvatar(undefined)}>Quitar foto</button>}
        <input ref={file} type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; const img = f && await readPhoto(f, 320, 0.8, 100_000); if (img) setAvatar(img) }} /* va en `profiles` junto a las demás: pequeña */ />
      </div>
      <Section title="Sobre mí">
        <div className="group"><textarea className="field" maxLength={140} style={{ padding: 14, minHeight: 80, resize: 'none', textAlign: 'left' }} placeholder="Algo que el otro vea en el muro" value={about} onChange={e => setAbout(e.target.value)} /></div>
      </Section>
    </Sheet>
  )
}
