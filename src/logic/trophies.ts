import type { Person } from '../data/types'
import { addDays, today } from './dates'
import type { Moods } from './mood'
import { bestStreak, dayScore, habitStreak, isDone, pastGPs, valueOf, type Checks, type Habit, type Cat } from './habits'

export interface Award { id: string; name: string; desc: string; icon: string; got: boolean; count?: number; group: 'Carrera' | 'Constancia' | 'Hábitos' | 'Juntos' }

/** Calcula todos los trofeos y logros de `p` a partir del historial. */
export function awards(habits: Habit[], c: Checks, moods: Moods, p: Person): Award[] {
  const o: Person = p === 'j' ? 's' : 'j'
  const gps = pastGPs(habits, c)
  const wins = gps.filter(g => g.winner === p).length
  const fast = gps.filter(g => g.fastest === p).length
  const poles = gps.filter(g => g.pole === p).length
  const ties = gps.filter(g => g.winner === 'empate').length
  const best = bestStreak(habits, c, p)
  const mine = habits.filter(h => h.by === p || h.team)

  // por categoría: quién sumó más en la semana
  const catWins = (cat: Cat) => gps.filter(g => {
    const s = (q: Person) => g.days.reduce((a, d) => a + habits.filter(h => h.cat === cat && (h.by === q || h.team)).reduce((x, h) => x + (isDone(h, valueOf(c, q, d, h.id)) ? h.pts : 0), 0), 0)
    return s(p) > s(o)
  }).length
  const goodDays = (g: (typeof gps)[number], q: Person) => g.days.filter(d => { const s = dayScore(habits, c, q, d); return s.max > 0 && s.pts / s.max >= 0.6 }).length
  const doublePodium = gps.filter(g => goodDays(g, 'j') >= 5 && goodDays(g, 's') >= 5).length
  const hardTyre = gps.filter(g => goodDays(g, p) > goodDays(g, o)).length
  const perfectWeeks = gps.filter(g => goodDays(g, p) === 7).length

  let perfectDays = 0, goalHits = 0, teamDone = 0
  const days = new Set(Object.keys(c).filter(k => k.endsWith('_' + p)).map(k => k.slice(0, 10)))
  days.forEach(d => {
    const s = dayScore(habits, c, p, d)
    if (s.total > 0 && s.done === s.total) perfectDays++
    mine.forEach(h => {
      if (h.goal && isDone(h, valueOf(c, p, d, h.id))) goalHits++
      if (h.team && isDone(h, valueOf(c, p, d, h.id)) && isDone(h, valueOf(c, o, d, h.id))) teamDone++
    })
  })
  const hab30 = mine.some(h => habitStreak(h, c, p).best >= 30)
  const hab100 = mine.some(h => habitStreak(h, c, p).best >= 100)
  let moodRun = 0, run = 0
  for (let d = addDays(today(), -365); d <= today(); d = addDays(d, 1)) { if (moods[`${d}_${p}`]) moodRun = Math.max(moodRun, ++run); else run = 0 }

  const A = (id: string, group: Award['group'], icon: string, name: string, desc: string, got: boolean, count?: number): Award => ({ id, group, icon, name, desc, got, count })
  return [
    A('gp', 'Carrera', '🏆', 'Gran Premio', 'Gana una semana', wins > 0, wins),
    A('gp5', 'Carrera', '🏆', 'Campeón de temporada', 'Gana 5 Grandes Premios', wins >= 5),
    A('vr', 'Carrera', '⏱️', 'Vuelta rápida', 'Ten el mejor día de la semana', fast > 0, fast),
    A('pole', 'Carrera', '🚦', 'Pole position', 'Empieza la semana mejor que el otro', poles > 0, poles),
    A('foto', 'Carrera', '📸', 'Foto finish', 'Empata un Gran Premio', ties > 0, ties),
    A('neum', 'Carrera', '🛞', 'Neumático duro', 'Más días constantes que el otro en una semana', hardTyre > 0, hardTyre),
    A('halo', 'Hábitos', '😇', 'El Halo', 'Gana la semana en hábitos de fe', catWins('fe') > 0, catWins('fe')),
    A('v10', 'Hábitos', '🔥', 'Motor V10', 'Gana la semana en hábitos de cuerpo', catWins('cuerpo') > 0, catWins('cuerpo')),
    A('oro', 'Hábitos', '🎨', 'Manos de oro', 'Gana la semana en hábitos creativos', catWins('creativo') > 0, catWins('creativo')),
    A('perf', 'Hábitos', '💯', 'Día perfecto', 'Cumple todos los hábitos de un día', perfectDays > 0, perfectDays),
    A('meta', 'Hábitos', '🎯', 'En la meta', 'Alcanza 10 metas numéricas', goalHits >= 10, goalHits),
    A('h30', 'Hábitos', '📅', 'Un mes firme', '30 días seguidos de un mismo hábito', hab30),
    A('h100', 'Hábitos', '💎', 'Cien de cien', '100 días seguidos de un mismo hábito', hab100),
    A('r7', 'Constancia', '✨', 'Racha de 7', '7 días buenos seguidos', best >= 7),
    A('r30', 'Constancia', '🌟', 'Constancia', '30 días buenos seguidos', best >= 30),
    A('r100', 'Constancia', '👑', 'Imparable', '100 días buenos seguidos', best >= 100),
    A('semp', 'Constancia', '🗓️', 'Semana perfecta', '7 días buenos en una semana', perfectWeeks > 0, perfectWeeks),
    A('anim', 'Constancia', '💭', 'Me conozco', 'Registra tu ánimo 7 días seguidos', moodRun >= 7),
    A('radio', 'Juntos', '📻', 'Radio de equipo', 'Cumplan juntos un hábito de equipo 10 veces', teamDone >= 10, teamDone),
    A('dpod', 'Juntos', '🥂', 'Doble podio', 'Los dos con 5 días buenos en una semana', doublePodium > 0, doublePodium),
  ]
}
