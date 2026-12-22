import { useMemo } from 'react'
import type { Person } from '../data/types'
import { useChecks, useHabits } from '../logic/habits'
import { levelOf, xpOf } from '../logic/level'
import { useMoods } from '../logic/mood'
import '../styles/juanda.css'

/** Nivel compacto con barra de progreso al siguiente nivel. */
export function LevelBadge({ who }: { who: Person }) {
  const habits = useHabits(), c = useChecks(), moods = useMoods()
  const info = useMemo(() => levelOf(xpOf(habits, c, moods, who).total, who), [habits, c, moods, who])
  return (
    <div className="lvl" title={`Siguiente: ${info.next}`}>
      <div className="lvl-top"><span className="lvl-n">Nv {info.level}</span><span className="lvl-name">{info.name}</span><span className="lvl-xp">{info.xp - info.from}/{info.to - info.from} XP</span></div>
      <div className="lvl-bar" role="progressbar" aria-valuenow={Math.round(info.pct * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${info.pct * 100}%` }} /></div>
    </div>
  )
}
