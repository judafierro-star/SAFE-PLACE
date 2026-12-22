import { useProfiles } from '../auth/session'
import { setDoc, useDoc } from '../data/store'
import type { Person } from '../data/types'
import { addDays, mondayOf, today, weekday } from '../logic/dates'
import { championship, gp, gpName, pastGPs, useChecks, useHabits, type GP } from '../logic/habits'
import '../styles/juanda.css'

const other = (p: Person): Person => (p === 'j' ? 's' : 'j')

/** Resultado de la semana: domingo desde las 18:00 (provisional) y lunes (definitivo). */
export function GPResult({ who }: { who: Person }) {
  const habits = useHabits(), c = useChecks(), names = useProfiles()
  const closed = useDoc<Record<string, boolean>>('gpclosed', {})
  const t = today(), wd = weekday(t)
  const show = wd === 6 ? new Date().getHours() >= 18 : wd === 0
  if (!show) return null
  const mon = wd === 6 ? mondayOf(t) : addDays(mondayOf(t), -7)
  if (closed[mon]) return null
  const g = gp(habits, c, mon)
  if (g.total.j + g.total.s <= 0) return null

  const winner = g.total.j === g.total.s ? 'empate' : g.total.j > g.total.s ? 'j' : 's'
  const pts = { ...g.points }
  const gps: GP[] = pastGPs(habits, c)
  if (!g.finished) {   // domingo: resultado provisional con las mismas reglas
    const w = winner === 'empate' ? null : winner
    pts.j = winner === 'empate' ? 22 : w === 'j' ? 25 : 18
    pts.s = winner === 'empate' ? 22 : w === 's' ? 25 : 18
    if (g.fastest) pts[g.fastest] += 1
    if (g.pole) pts[g.pole] += 1
    gps.push({ ...g, points: pts })
  }
  const season = championship(gps, x => x.mon.startsWith(mon.slice(0, 4)))
  const order: Person[] = g.total.j >= g.total.s ? ['j', 's'] : ['s', 'j']
  const leader: Person | 'empate' = season.j === season.s ? 'empate' : season.j > season.s ? 'j' : 's'
  const myPos = leader === 'empate' ? 'P1 (empate)' : leader === who ? 'P1' : 'P2'
  const close = () => setDoc('gpclosed', { ...closed, [mon]: true })

  return (
    <div className="gpr" role="region" aria-label="Resultado del Gran Premio">
      <button className="gpr-x" onClick={close} aria-label="Cerrar">✕</button>
      <p className="gpr-h">{g.finished ? 'Resultado final' : 'Resultado provisional'}</p>
      <h2 className="gpr-t">🏁 {gpName(mon)}</h2>
      <div className="gpr-pod">
        {order.map((p, i) => (
          <div key={p} className={i === 0 ? 'p1' : ''}>
            <b>P{i + 1}</b>{names[p].name}<br /><span>{g.total[p]} pts · +{pts[p]} camp.</span>
          </div>
        ))}
      </div>
      <div className="gpr-meta">
        <span>🏆 Ganador: <b>{winner === 'empate' ? 'Empate' : names[winner].name}</b></span>
        <span>🚦 Pole: <b>{g.pole ? names[g.pole].name : '—'}</b></span>
        <span>⏱️ Vuelta rápida: <b>{g.fastest ? names[g.fastest].name : '—'}</b></span>
        <span>📊 Campeonato: {names[who].name} {myPos} · {season[who]} vs {season[other(who)]}</span>
      </div>
    </div>
  )
}
