import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Marco } from '../../ui/Caja'
import { uid, useList } from '../../data/store'
import { cloudWho, dropPic, readPic, saveCards, savePic, watchCards } from '../../firebase/gift'
import { onSyncStatus } from '../../firebase/sync'
import { shrinkImage } from '../../logic/posts'
import { DAY, ZONES, atOf, byTime, chapters, fromTemplate, guideFor, hourLabel, isOldLayout, isReady, metaOf, relayout, samplePic, secretCard, withSamples, youtubeId, type Card, type GiftLog, type Pic } from '../../logic/regalo'
import { Section, Sheet, toast } from '../../ui/kit'
import { PageHead } from '../../ui/PageHead'
import { Calendario, type Source } from './Calendario'

const oops = (e: unknown) => toast('No se guardó: ' + ((e as { code?: string }).code ?? (e as Error).message))
const HOURS = ['00:01', '07:00', '10:00', '13:00', '16:00', '18:00', '20:00', '23:59']

export function Editor() {
  const [me, setMe] = useState(cloudWho())
  useEffect(() => onSyncStatus(() => setMe(cloudWho())), [])
  const [cards, setCards] = useState<Card[] | null>(null), [off, setOff] = useState(-5), [err, setErr] = useState('')
  const [edit, setEdit] = useState<Card | null>(null), [sim, setSim] = useState('00:01'), [view, setView] = useState<'' | 'real' | 'demo'>('')
  useEffect(() => me === 'j' ? watchCards((c, o) => { setCards(c.sort(byTime)); setOff(o) }, e => setErr(e.message)) : undefined, [me])
  const logs = useList<GiftLog>('cumple').filter(l => l.by === 's').sort((a, b) => b.ts - a.ts)

  if (me !== 'j') return <><PageHead title="Copias avanzadas" /><p className="subtitle">Entra con tu cuenta de Google en Más → Cuenta en la nube y espera a que diga Sincronizado ✓.</p></>
  if (err) return <><PageHead title="Copias avanzadas" /><p className="subtitle">No se pudo leer: {err}</p></>
  if (!cards) return <><PageHead title="Copias avanzadas" /><p className="subtitle">Cargando…</p><Paquete /></>

  const ready = cards.filter(isReady).length
  const zone = (o: number) => { const all = cards.map(c => ({ ...c, at: atOf(c.date, c.time, o) })); setOff(o); saveCards(all, all, o).then(() => toast('Hora actualizada')).catch(oops) }
  const blank = (): Card => ({ id: 'x' + uid(), ch: cards.at(-1)?.ch ?? 'Sorpresas', title: '', icon: '🎁', date: DAY, time: '12:00', hint: '', text: '', video: '', coupon: false, pics: [], at: 0 })

  return <>
    <PageHead title="Copias avanzadas" />
    <p className="subtitle">Nadie más puede leer esto antes de su hora.</p>
    <Paquete />
    {cards.length === 0 ? <button className="btn filled block" onClick={() => { const t = [...fromTemplate(off), secretCard(off)]; saveCards(t, t, off).catch(oops) }}>Crear las 18 casillas</button> : <>
      <Section footer="Las casillas vacías no le aparecen. En los ejemplos de las 11:59 p. m. la flor empieza casi completa, para que la veas florecer. Las 12:01 son las de la ciudad donde esté ella.">
        <div className="group">
          <div className="row"><span className="grow">Listas</span><span className="det">{ready} de {cards.length}</span></div>
          <label className="row"><span className="grow">Sai va a estar en</span>
            <select className="field" style={{ width: 'auto' }} value={off} onChange={e => zone(Number(e.target.value))}>{ZONES.map(([o, n]) => <option key={o} value={o}>{n}</option>)}</select></label>
          <label className="row"><span className="grow">Ver como ella a las</span>
            <select className="field" style={{ width: 'auto' }} value={sim} onChange={e => setSim(e.target.value)}>{HOURS.map(h => <option key={h} value={h}>{hourLabel(atOf(DAY, h, off), off)}</option>)}</select></label>
          <button className="row" disabled={!ready} onClick={() => setView('real')}><span className="grow" style={{ color: ready ? 'var(--accent)' : 'var(--label3)' }}>{ready ? 'Ver solo lo que ya llené' : 'Llena una casilla para verla de verdad'}</span></button>
          <button className="row" onClick={() => setView('demo')}><span className="grow" style={{ color: 'var(--accent)' }}>Ver el diseño con ejemplos</span></button>
        </div>
      </Section>
      {!cards.some(c => c.secret) && <button className="btn filled block" style={{ marginTop: 16 }} onClick={() => { const x = secretCard(off); saveCards([...cards, x], [x], off).catch(oops) }}>Agregar la casilla secreta 🌻</button>}
      {isOldLayout(cards) && <button className="btn filled block" style={{ marginTop: 16 }} onClick={() => { const n = relayout(cards, off); saveCards(n, n, off).then(() => toast('Distribución nueva lista')).catch(oops) }}>Usar la distribución nueva</button>}
      {chapters(cards).map(g => <Section key={g.ch} title={g.ch}>
        <div className="group">{g.cards.map(c => (
          <button key={c.id} className="row" onClick={() => setEdit(c)}>
            <span style={{ fontSize: 22 }}>{c.icon}</span>
            <span className="grow">{c.title}<span className="sub">{c.date !== DAY ? c.date + ' · ' : ''}{hourLabel(c.at, off)}{c.pics.length ? ` · ${c.pics.length} fotos` : ''}{c.video ? ' · video' : ''}</span></span>
            <span className="det">{isReady(c) ? '✓' : 'Vacía'}</span>
          </button>))}</div>
      </Section>)}
      <button className="btn block" style={{ marginTop: 16 }} onClick={() => setEdit(blank())}>＋ Otra casilla</button>
      {logs.length > 0 && <Section title="Lo que ha hecho Sai"><div className="group">{logs.map(l => (
        <div key={l.id} className="row"><span className="grow">{l.kind === 'visto' ? 'Abrió' : l.kind === 'cupon' ? '🎟️ Usó' : '💬'} {l.kind === 'mensaje' ? l.text : l.title}{l.kind === 'mensaje' && <span className="sub">En {l.title}</span>}</span>
          <span className="det">{hourLabel(l.ts, off)}</span></div>))}</div></Section>}
    </>}
    {edit && <Hoja key={edit.id} card={edit} all={cards} off={off} onClose={() => setEdit(null)} />}
    {view && <Previa cards={view === 'demo' ? withSamples(cards) : cards} almost={view === 'demo' && sim === '23:59'} off={off} time={sim} onClose={() => setView('')} />}
  </>
}

/** Subir el paquete cifrado y verlo como quedó, con selector de hora. */
function Paquete() {
  const [est, setEst] = useState(''), [ocu, setOcu] = useState(false), [ver, setVer] = useState(false), [listo, setListo] = useState(false), [pc, setPc] = useState(0)
  useEffect(() => { import('../../firebase/caja').then(async c => { const i = await c.indice(); setEst(i ? `Arriba desde ${new Date(i.v).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : 'Todavía no has subido nada') }).catch(() => {}) }, [])
  const escoge = async (fs: FileList | null) => {
    if (!fs?.length) return
    setOcu(true); setEst('Revisando los archivos…')
    try {
      const c = await import('../../firebase/caja')
      await c.sube([...fs], (n, t) => setEst(`Subiendo ${Math.floor(n / t * 100)} %. No cierres la app`))
      setEst('Listo, ya está arriba ✓'); setListo(false)
    } catch (e) { setEst('Todavía no quedó: ' + (e as Error).message + '. Escógelos otra vez y sigue donde iba') }
    setOcu(false)
  }
  const prueba = async () => {
    setVer(true); if (listo) return
    try { const c = await import('../../firebase/caja'), i = await c.indice(); if (!i) throw new Error('no hay nada arriba'); const ok = await c.prepara(i, (n, t) => setPc(Math.floor(n / t * 100))); if (ok && await c.atiende()) setListo(true); else throw new Error('cierra la app y vuelve a abrirla') }
    catch (e) { setVer(false); toast('No abrió: ' + (e as Error).message) }
  }
  return <Section title="El paquete" footer={est}>
    <div className="group">
      <label className="row"><span className="grow" style={{ color: 'var(--accent)' }}>{ocu ? 'Subiendo…' : 'Subir los archivos'}</span><input type="file" multiple disabled={ocu} style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} onChange={e => { escoge(e.target.files); }} /></label>
      <button className="row" disabled={ocu} onClick={prueba}><span className="grow" style={{ color: 'var(--accent)' }}>Verlo como quedó</span></button>
    </div>
    {ver && createPortal(<Marco listo={listo} pc={pc} prueba onClose={() => setVer(false)} />, document.body)}
  </Section>
}

function Previa({ cards: given, almost, off, time, onClose }: { cards: Card[]; almost: boolean; off: number; time: string; onClose: () => void }) {
  const [cards] = useState(given)
  const [seen] = useState(() => new Set<string>(almost ? cards.filter(c => !c.secret).slice(1).map(c => c.id) : [])), [used] = useState(() => new Set<string>())
  const src = useMemo<Source>(() => ({
    meta: metaOf(cards, off), now: () => atOf(DAY, time, off), seen, used, pic: async id => id.startsWith('demo-') ? samplePic() : readPic(id),
    card: async id => cards.find(c => c.id === id)!,
    log: (k, c) => { if (k === 'visto') seen.add(c.id); if (k === 'cupon') used.add(c.id); if (k !== 'visto') toast('Vista previa: no se envía') },
  }), [cards, off, time, seen, used])
  return <Calendario src={src} onClose={onClose} />
}

function Hoja({ card, all, off, onClose }: { card: Card; all: Card[]; off: number; onClose: () => void }) {
  const [c, setC] = useState(card), [busy, setBusy] = useState('')
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const added = useRef<string[]>([]), file = useRef<HTMLInputElement>(null)
  const isNew = !all.some(x => x.id === card.id)
  const set = (p: Partial<Card>) => setC(s => ({ ...s, ...p }))
  const setPic = (id: string, cap: string) => set({ pics: c.pics.map(p => p.id === id ? { ...p, cap } : p) })
  const setAge = (id: string, v: string) => set({ pics: c.pics.map(({ age: _, ...p }) => p.id !== id ? (_ == null ? p : { ...p, age: _ }) : /^\d+$/.test(v) && +v <= 18 ? { ...p, age: +v } : p) })
  useEffect(() => { for (const p of card.pics) readPic(p.id).then(i => setThumbs(t => ({ ...t, [p.id]: i }))).catch(() => {}) }, [card])

  const close = () => {
    if (busy) return
    if (JSON.stringify(c) !== JSON.stringify(card) && !confirm('¿Salir sin guardar los cambios?')) return
    added.current.forEach(id => dropPic(id).catch(() => {})); onClose()
  }
  const pick = async (fs: FileList | null) => {
    const list = [...(fs ?? [])]
    for (const [i, f] of list.entries()) {
      setBusy(`Subiendo foto ${i + 1} de ${list.length}…`)
      try {
        let img = await shrinkImage(f, 1200, 0.8)
        if (img.length > 850_000) img = await shrinkImage(f, 900, 0.65) // límite de Firestore: 1 MB por documento
        const p: Pic = { id: 'p' + uid(), cap: '' }
        await savePic(p.id, img, atOf(c.date, c.time, off))
        added.current.push(p.id); setThumbs(t => ({ ...t, [p.id]: img })); setC(s => ({ ...s, pics: [...s.pics, p] }))
      } catch (e) { oops(e) }
    }
    setBusy('')
    if (file.current) file.current.value = ''
  }
  const save = async () => {
    if (c.video && !youtubeId(c.video) && !/^https:\/\//.test(c.video)) return toast('El enlace del video debe empezar por https://')
    setBusy('Guardando…')
    const next = { ...c, title: c.title.trim(), ch: c.ch.trim() || 'Sorpresas', icon: c.icon.trim() || '🎁', video: c.video.trim(), at: atOf(c.date, c.time, off) }
    try {
      await saveCards([...all.filter(x => x.id !== c.id), next], [next], off)
      for (const p of card.pics) if (!next.pics.some(x => x.id === p.id)) await dropPic(p.id)
      toast('Casilla guardada'); onClose()
    } catch (e) { oops(e); setBusy('') }
  }
  const del = async () => {
    if (!confirm('¿Borrar esta casilla y sus fotos?')) return
    try { await saveCards(all.filter(x => x.id !== c.id), [], off, [card]); onClose() } catch (e) { oops(e) }
  }
  const area = { padding: 14, minHeight: 140, textAlign: 'left', width: '100%' } as const
  return (
    <Sheet title={isNew ? 'Nueva casilla' : 'Casilla'} onClose={close} action={<button className="btn plain" style={{ fontWeight: 600 }} disabled={!!busy || !c.title.trim() || !c.date || !c.time} onClick={save}>Guardar</button>}>
      {busy && <p className="section-f" role="status">{busy}</p>}
      {guideFor(c.title) && <p className="section-f" style={{ marginBottom: 12 }}>💡 {guideFor(c.title)}</p>}
      <div className="group">
        <label className="row"><span className="grow">Título</span><input className="field" value={c.title} onChange={e => set({ title: e.target.value })} /></label>
        <label className="row"><span className="grow">Capítulo</span><input className="field" list="rg-chs" value={c.ch} onChange={e => set({ ch: e.target.value })} /></label>
        <datalist id="rg-chs">{chapters(all).map(g => <option key={g.ch} value={g.ch} />)}</datalist>
        <label className="row"><span className="grow">Dibujo</span><input className="field" value={c.icon} onChange={e => set({ icon: e.target.value })} /></label>
        <label className="row"><span className="grow">Día</span><input className="field" type="date" min={DAY} value={c.date} onChange={e => set({ date: e.target.value })} /></label>
        <label className="row"><span className="grow">Hora</span><input className="field" type="time" value={c.time} onChange={e => set({ time: e.target.value })} /></label>
        <label className="row"><span className="grow">Pista</span><input className="field" value={c.hint} onChange={e => set({ hint: e.target.value })} placeholder="Se ve aunque esté cerrada" /></label>
        <label className="row"><span className="grow">Es un cupón</span><input type="checkbox" className="toggle" checked={c.coupon} onChange={e => set({ coupon: e.target.checked })} /></label>
      </div>
      <Section title={c.coupon ? 'Vale por…' : 'Mensaje o carta'}><div className="group"><textarea className="field" style={area} value={c.text} onChange={e => set({ text: e.target.value })} aria-label="Texto" /></div></Section>
      <Section title="Video" footer="Súbelo a YouTube como «No listado» y pega aquí el enlace.">
        <div className="group"><div className="row"><input className="field" style={{ textAlign: 'left' }} type="url" value={c.video} onChange={e => set({ video: e.target.value })} placeholder="https://youtu.be/…" aria-label="Enlace del video" /></div></div></Section>
      <Section title={`Fotos (${c.pics.length})`} footer="Puedes elegir varias a la vez. Escribe una frase en cada una. Si pones la edad, ella la adivina antes de ver la frase.">
        <div className="group">
          {c.pics.map((p, i) => <div key={p.id} className="row">
            {thumbs[p.id] ? <img src={thumbs[p.id]} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8 }} /> : <span style={{ width: 52 }} />}
            <input className="field grow" style={{ textAlign: 'left' }} value={p.cap} onChange={e => setPic(p.id, e.target.value)} placeholder="Año o frase" aria-label={`Frase de la foto ${i + 1}`} />
            <input className="field" style={{ width: 48, textAlign: 'center' }} inputMode="numeric" maxLength={2} value={p.age ?? ''} onChange={e => setAge(p.id, e.target.value)} placeholder="Edad" aria-label={`Edad en la foto ${i + 1}`} />
            {i > 0 && <button aria-label="Subir de puesto" onClick={() => { const a = [...c.pics]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set({ pics: a }) }} style={{ padding: 10 }}>↑</button>}
            <button aria-label="Quitar foto" onClick={() => set({ pics: c.pics.filter(x => x.id !== p.id) })} style={{ padding: 10, color: 'var(--red)' }}>✕</button>
          </div>)}
          <button className="row" disabled={!!busy} onClick={() => file.current?.click()}><span className="grow" style={{ color: 'var(--accent)' }}>📷 Agregar fotos</span></button>
        </div>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={e => pick(e.target.files)} />
      </Section>
      {!isNew && <button className="btn block danger" style={{ marginTop: 18 }} disabled={!!busy} onClick={del}>Borrar casilla</button>}
    </Sheet>
  )
}
