import type { Person } from '../../data/types'
import { useChecks, useHabits } from '../../logic/habits'
import { useMoods } from '../../logic/mood'
import { awards, type Award } from '../../logic/trophies'
import { Section } from '../../ui/kit'
import { PageHead } from '../../ui/PageHead'

/** Juanda: vitrina de copas metálicas. Saimar: los mismos logros como stickers. */
export function Trofeos({ who }: { who: Person }) {
  const list = awards(useHabits(), useChecks(), useMoods(), who)
  const got = list.filter(a => a.got).length
  const groups = ['Carrera', 'Hábitos', 'Constancia', 'Juntos'] as const
  return (
    <>
      <PageHead title={who === 'j' ? 'Vitrina' : 'Mis stickers'} />
      <p className="subtitle">{got} de {list.length} conseguidos</p>
      {groups.map(g => (
        <Section key={g} title={g}>
          <div className={'awards ' + (who === 'j' ? 'cups' : 'stickers')}>
            {list.filter(a => a.group === g).map(a => <AwardTile key={a.id} a={a} />)}
          </div>
        </Section>
      ))}
    </>
  )
}

function AwardTile({ a }: { a: Award }) {
  return (
    <div className={'award' + (a.got ? ' got' : '')} title={a.desc}>
      <span className="ai">{a.icon}</span>
      <b>{a.name}</b>
      <span className="sub">{a.desc}</span>
      {a.got && a.count && a.count > 1 ? <span className="badge num">×{a.count}</span> : null}
    </div>
  )
}
