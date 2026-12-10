import { useState } from 'react'
import { useProfiles } from '../../auth/session'
import type { Person } from '../../data/types'
import { MOODS, REASONS, moodInfo, moodOf, setMood, useMoods } from '../../logic/mood'
import { Sheet, toast } from '../../ui/kit'

export function MoodSheet({ who, onClose }: { who: Person; onClose: () => void }) {
  const cur = moodOf(useMoods(), who)
  const [v, setV] = useState(cur?.v ?? 0)
  const [reasons, setReasons] = useState<string[]>(cur?.reasons ?? [])
  const [note, setNote] = useState(cur?.note ?? '')
  const [share, setShare] = useState(cur?.shareDetail ?? false)
  const save = () => { setMood(who, { v, reasons, note: note.trim(), shareDetail: share }); toast('Ánimo guardado'); onClose() }
  return (
    <Sheet title="¿Cómo te sientes?" onClose={onClose} action={<button className="btn plain" style={{ fontWeight: 600 }} disabled={!v} onClick={save}>Listo</button>}>
      <div className="moods" role="radiogroup" aria-label="Ánimo">
        {MOODS.map(m => (
          <button key={m.v} role="radio" aria-checked={v === m.v} onClick={() => setV(m.v)}>
            <span className="e">{m.e}</span><span className="l">{m.label}</span>
          </button>
        ))}
      </div>
      <h3 className="section-h">¿Por qué?</h3>
      <div className="chips">
        {REASONS.map(r => <button key={r} className="chip" aria-pressed={reasons.includes(r)} onClick={() => setReasons(reasons.includes(r) ? reasons.filter(x => x !== r) : [...reasons, r])}>{r}</button>)}
      </div>
      <h3 className="section-h">Nota</h3>
      <div className="group"><textarea className="field" style={{ padding: 14, minHeight: 90, resize: 'none' }} placeholder="Opcional" value={note} onChange={e => setNote(e.target.value)} /></div>
      <div className="group" style={{ marginTop: 16 }}>
        <label className="row"><span className="grow">Compartir motivo y nota<span className="sub">El otro siempre ve cómo te sientes</span></span>
          <input type="checkbox" className="toggle" checked={share} onChange={e => setShare(e.target.checked)} /></label>
      </div>
    </Sheet>
  )
}

/** Tarjeta pequeña con el ánimo de alguien hoy. */
export function MoodChip({ p, viewer, onClick }: { p: Person; viewer: Person; onClick?: () => void }) {
  const m = moodOf(useMoods(), p)
  const names = useProfiles()
  const info = moodInfo(m?.v)
  const detail = m && (p === viewer || m.shareDetail) && (m.reasons.length > 0 || m.note)
  return (
    <button className="row" onClick={onClick} disabled={!onClick}>
      <span style={{ fontSize: 28 }}>{info?.e ?? '○'}</span>
      <span className="grow">
        {p === viewer ? 'Mi ánimo' : names[p].name}: <b>{info?.label ?? 'sin registrar'}</b>
        {detail && <span className="sub">{[m!.reasons.join(', '), m!.note].filter(Boolean).join(' · ')}</span>}
      </span>
      {onClick && <span className="chev">›</span>}
    </button>
  )
}
