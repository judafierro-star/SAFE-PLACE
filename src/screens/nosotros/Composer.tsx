import { useEffect, useRef, useState } from 'react'
import { subirFoto } from '../../data/fotos'
import { add, update } from '../../data/store'
import type { Person } from '../../data/types'
import { addDays, today } from '../../logic/dates'
import { NOTE_COLORS, retoSemana, type Post, type PostKind } from '../../logic/posts'
import { Sheet, toast } from '../../ui/kit'
import { FOTOS_NUBE, esTexto, metaDe } from '../../logic/fotos'
import { Foto } from '../../ui/Foto'
import { readPhoto } from '../../ui/photo'

/** Hay cuenta conectada (sin ella nada sale del teléfono). Firebase se carga solo si hace falta. */
const account = async () => !!(await import('../../firebase/app')).auth.currentUser

const KINDS: { k: PostKind; label: string; ph: string }[] = [
  { k: 'mensaje', label: 'Mensajito', ph: 'Escríbele algo bonito…' },
  { k: 'foto', label: 'Foto', ph: 'Pie de foto' },
  { k: 'gratitud', label: 'Gratitud', ph: 'Hoy le doy gracias a Dios por…' },
  { k: 'reto', label: 'Reto', ph: 'Te reto a…' },
]

export function Composer({ who, other, initial, edit, onClose }: { who: Person; other: string; initial?: Partial<Post>; edit?: Post; onClose: () => void }) {
  const [p, setP] = useState<Partial<Post>>(edit ?? { kind: 'mensaje', text: '', color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)], ...initial })
  const [surprise, setSurprise] = useState(!!edit?.until)
  const file = useRef<HTMLInputElement>(null)
  const set = (x: Partial<Post>) => setP({ ...p, ...x })
  const [saving, setSaving] = useState(false)
  const busy = useRef(false), open = useRef(true)
  useEffect(() => { open.current = true; return () => { open.current = false } }, [])
  const ok = !saving && (p.kind === 'foto' ? !!p.img : !!p.text?.trim())

  const pick = async (f?: File) => {
    const img = f && await readPhoto(f)
    if (img) setP(x => ({ ...x, img, kind: x.kind === 'mensaje' ? 'foto' : x.kind })) // lo escrito mientras se achicaba se conserva
  }
  const save = async () => {
    const data = { kind: p.kind!, text: p.text?.trim() ?? '', img: p.img, place: p.place?.trim() || undefined, color: p.color, until: surprise ? p.until || addDays(today(), 1) : undefined, st: p.kind === 'reto' ? (p.st ?? 'propuesto') : undefined }
    // Una sorpresa con foto se sube antes de guardar: así el otro teléfono no la recibe antes de la fecha.
    if (FOTOS_NUBE && data.until && esTexto(data.img)) {
      if (busy.current) return
      busy.current = true; setSaving(true)
      try { if (await account()) data.img = await subirFoto(who, data.img, metaDe({ ...(edit ?? { id: '', by: who, vis: 'compartido', ts: 0, updated: 0 }), until: data.until })) }
      catch { busy.current = false; setSaving(false); return toast('Para guardar una sorpresa con foto necesitas internet') }
      if (!open.current) return // se canceló mientras subía (el archivo suelto no lo ve nadie más antes de la fecha)
    }
    if (edit) update<Post>('posts', edit.id, data)
    else add<Post>('posts', { ...data, rx: {}, replies: [], seen: {} }, who, 'compartido')
    toast(surprise ? `Sorpresa guardada para ${other}` : 'Publicado'); onClose()
  }

  return (
    <Sheet title={edit ? 'Editar' : 'Nueva publicación'} onClose={onClose} action={<button className="btn plain" style={{ fontWeight: 600 }} disabled={!ok} onClick={save}>{edit ? 'Guardar' : 'Publicar'}</button>}>
      <fieldset disabled={saving} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <div className="segmented" role="group" aria-label="Tipo">
        {KINDS.map(k => <button key={k.k} aria-pressed={p.kind === k.k} onClick={() => set({ kind: k.k })}>{k.label}</button>)}
      </div>

      {(p.kind === 'foto' || p.img) && (
        <button className="photo-pick" onClick={() => file.current?.click()}>
          {p.img ? <Foto src={p.img} alt="Foto elegida" /> : <span>📷 Elegir o tomar foto</span>}
        </button>
      )}
      <input ref={file} type="file" accept="image/*" hidden onChange={e => pick(e.target.files?.[0])} />

      <div className={'compose-note' + (p.kind === 'foto' ? ' cap' : '')} style={{ background: p.kind === 'foto' ? 'var(--bg2)' : p.color }}>
        <textarea autoFocus placeholder={KINDS.find(k => k.k === p.kind)!.ph} value={p.text} onChange={e => set({ text: e.target.value })} />
      </div>
      {p.kind === 'reto' && <button className="btn plain" onClick={() => set({ text: retoSemana() })}>Usar el reto de la semana: “{retoSemana()}”</button>}
      {p.kind !== 'foto' && (
        <div className="chips" style={{ marginTop: 10 }} role="group" aria-label="Color">
          {NOTE_COLORS.map(c => <button key={c} className="swatch" aria-pressed={p.color === c} style={{ background: c }} onClick={() => set({ color: c })} aria-label="Color" />)}
        </div>
      )}

      <div className="group" style={{ marginTop: 16 }}>
        {p.kind !== 'foto' && !p.img && <button className="row" onClick={() => file.current?.click()}><span className="grow" style={{ color: 'var(--accent)' }}>📷 Agregar foto</span></button>}
        {p.kind === 'foto' && <label className="row"><span className="grow">Lugar</span><input className="field" value={p.place ?? ''} onChange={e => set({ place: e.target.value })} placeholder="Opcional" /></label>}
        <label className="row"><span className="grow">Sorpresa<span className="sub">{other} la verá desde la fecha que elijas</span></span>
          <input type="checkbox" className="toggle" checked={surprise} onChange={e => setSurprise(e.target.checked)} /></label>
        {surprise && <label className="row"><span className="grow">Se abre el</span><input className="field" type="date" min={addDays(today(), 1)} style={{ maxWidth: 160 }} value={p.until ?? addDays(today(), 1)} onChange={e => set({ until: e.target.value })} /></label>}
      </div>
      </fieldset>
    </Sheet>
  )
}
