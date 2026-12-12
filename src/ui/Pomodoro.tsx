import { useCallback, useEffect, useState } from 'react'
import { today } from '../logic/dates'

type Phase = 'focus' | 'short' | 'long'
const LEN: Record<Phase, number> = { focus: 25, short: 5, long: 15 }
const LABEL: Record<Phase, string> = { focus: 'Enfoque', short: 'Descanso', long: 'Descanso largo' }
interface St { phase: Phase; end?: number; left: number; cycle: number; day: string; count: number }
const KEY = 'sp:pomo'

function load(): St {
  const fresh: St = { phase: 'focus', left: LEN.focus * 60e3, cycle: 0, day: today(), count: 0 }
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') as St | null
    if (s && s.phase) return s.day === today() ? s : { ...s, day: today(), count: 0 }
  } catch { /* se ignora */ }
  return fresh
}
const save = (s: St) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* sin espacio */ } }

function notify(msg: string) {
  try { navigator.vibrate?.([200, 100, 200]) } catch { /* sin vibración */ }
  try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification('Safe Place', { body: msg }) } catch { /* sin permiso */ }
}

/** Pomodoro 25/5/15. Sobrevive a recargar guardando el fin en localStorage 'sp:pomo'. */
export function Pomodoro({ compact }: { compact?: boolean }) {
  const [st, setSt] = useState<St>(load)
  const [now, setNow] = useState(Date.now())

  const commit = useCallback((s: St) => { save(s); setSt(s) }, [])
  const left = st.end ? Math.max(0, st.end - now) : st.left

  // Fin de fase: pasa a la siguiente (sin arrancarla sola)
  useEffect(() => {
    if (!st.end || left > 0) return
    let { cycle, count } = st
    let phase: Phase
    if (st.phase === 'focus') { count++; cycle++; phase = cycle % 4 === 0 ? 'long' : 'short'; notify('¡Pomodoro listo! Toca descansar 💜') }
    else { phase = 'focus'; notify('Descanso terminado: a enfocarse 💪') }
    commit({ phase, left: LEN[phase] * 60e3, cycle, day: today(), count, end: undefined })
  }, [left, st, commit])

  useEffect(() => {
    if (!st.end) return
    const i = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(i)
  }, [st.end])

  const running = !!st.end
  const start = () => {
    try { if (typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission() } catch { /* nada */ }
    const t = Date.now(); setNow(t); commit({ ...st, end: t + st.left })
  }
  const pause = () => commit({ ...st, left: Math.max(0, (st.end ?? 0) - Date.now()), end: undefined })
  const reset = () => commit({ ...st, left: LEN[st.phase] * 60e3, end: undefined })
  const pick = (p: Phase) => commit({ ...st, phase: p, left: LEN[p] * 60e3, end: undefined })

  const sec = Math.ceil(left / 1000), mm = String(Math.floor(sec / 60)).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0')
  const pct = 1 - left / (LEN[st.phase] * 60e3)
  return <div className={'pomo card' + (compact ? ' compact' : '')} data-phase={st.phase}>
    {!compact && <div className="segmented pomo-tabs">
      {(Object.keys(LEN) as Phase[]).map(p => <button key={p} aria-pressed={st.phase === p} onClick={() => pick(p)}>{LABEL[p]}</button>)}
    </div>}
    <div className="pomo-time" role="timer" aria-label={LABEL[st.phase]}>
      <span className="pomo-label">{LABEL[st.phase]}</span>
      <b className="num pomo-clock">{mm}:{ss}</b>
    </div>
    <div className="pomo-bar"><i style={{ width: `${Math.round(pct * 100)}%` }} /></div>
    <div className="pomo-actions">
      {running ? <button className="btn" onClick={pause}>Pausar</button> : <button className="btn" onClick={start}>{left < LEN[st.phase] * 60e3 ? 'Seguir' : 'Iniciar'}</button>}
      <button className="btn plain" onClick={reset}>Reiniciar</button>
    </div>
    <span className="sub pomo-count">🍅 {st.count} {st.count === 1 ? 'pomodoro' : 'pomodoros'} hoy</span>
  </div>
}
