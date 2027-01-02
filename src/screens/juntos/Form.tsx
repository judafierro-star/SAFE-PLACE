import { useRef, useState } from 'react'
import { Sheet } from '../../ui/kit'
import { readPhoto } from '../../ui/photo'
import { Foto } from '../../ui/Foto'

export type Field =
  | { k: string; label: string; type: 'text' | 'url' | 'date' | 'number'; ph?: string; req?: boolean }
  | { k: string; label: string; type: 'area'; ph?: string; req?: boolean }
  | { k: string; label: string; type: 'select'; options: string[]; req?: boolean }
  | { k: string; label: string; type: 'img' }
  | { k: string; label: string; type: 'stars' }
  | { k: string; label: string; type: 'toggle' }

type Vals = Record<string, any>

/** Hoja de formulario genérica para los módulos de Juntos. */
export function FormSheet({ title, fields, initial = {}, onSave, onDelete, onClose, saveLabel = 'Guardar' }: {
  title: string; fields: Field[]; initial?: Vals; onSave: (v: Vals) => void; onDelete?: () => void; onClose: () => void; saveLabel?: string
}) {
  const [v, setV] = useState<Vals>(() => {
    const o: Vals = { ...initial }
    for (const f of fields) if (f.type === 'select' && o[f.k] == null) o[f.k] = f.options[0]
    return o
  })
  const file = useRef<HTMLInputElement>(null)
  const set = (k: string, x: unknown) => setV(s => ({ ...s, [k]: x }))
  const ok = fields.every(f => !('req' in f && f.req) || String(v[f.k] ?? '').trim())
  const save = () => {
    const out: Vals = {}
    for (const f of fields) { const x = v[f.k]; out[f.k] = typeof x === 'string' ? x.trim() : x }
    onSave(out); onClose()
  }
  const imgField = fields.find(f => f.type === 'img')
  const rest = fields.filter(f => f.type !== 'img' && f.type !== 'area')
  const areas = fields.filter(f => f.type === 'area')
  return (
    <Sheet title={title} onClose={onClose} action={<button className="btn plain" style={{ fontWeight: 600 }} disabled={!ok} onClick={save}>{saveLabel}</button>}>
      <div className="group">
        {rest.map(f => (
          <label key={f.k} className="row">
            <span className="grow">{f.label}</span>
            {f.type === 'select' ? (
              <select className="field" value={v[f.k] ?? ''} onChange={e => set(f.k, e.target.value)}>{f.options.map(o => <option key={o}>{o}</option>)}</select>
            ) : f.type === 'toggle' ? (
              <input type="checkbox" className="toggle" checked={!!v[f.k]} onChange={e => set(f.k, e.target.checked)} />
            ) : f.type === 'stars' ? (
              <span className="stars">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" aria-label={`${n} estrellas`} onClick={e => { e.preventDefault(); set(f.k, v[f.k] === n ? 0 : n) }}>{n <= (v[f.k] ?? 0) ? '★' : '☆'}</button>)}</span>
            ) : (
              <input className="field" type={f.type === 'number' ? 'text' : f.type} inputMode={f.type === 'number' ? 'decimal' : undefined} placeholder={'ph' in f ? f.ph : ''} value={v[f.k] ?? ''} onChange={e => set(f.k, e.target.value)} />
            )}
          </label>
        ))}
      </div>
      {areas.map(f => (
        <div key={f.k} style={{ marginTop: 14 }}>
          <p className="section-h">{f.label}</p>
          <div className="group"><textarea className="field" style={{ padding: 14, minHeight: 90, resize: 'none', textAlign: 'left', width: '100%' }} placeholder={'ph' in f ? f.ph : ''} value={v[f.k] ?? ''} onChange={e => set(f.k, e.target.value)} /></div>
        </div>
      ))}
      {imgField && (
        <div className="group" style={{ marginTop: 14 }}>
          {v[imgField.k] && <Foto src={v[imgField.k]} alt="" style={{ width: '100%', maxHeight: 240, objectFit: 'cover', display: 'block' }} />}
          <button className="row" onClick={() => file.current?.click()}><span className="grow" style={{ color: 'var(--accent)' }}>📷 {v[imgField.k] ? 'Cambiar foto' : imgField.label}</span></button>
          {v[imgField.k] && <button className="row" onClick={() => set(imgField.k, undefined)}><span className="grow" style={{ color: 'var(--red)' }}>Quitar foto</span></button>}
          <input ref={file} type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; const img = f && await readPhoto(f, 900, 0.8); if (img) set(imgField.k, img) }} />
        </div>
      )}
      {onDelete && <button className="btn block danger" style={{ marginTop: 18 }} onClick={() => { if (confirm('¿Borrar?')) { onDelete(); onClose() } }}>Borrar</button>}
    </Sheet>
  )
}
