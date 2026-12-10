import { useProfiles } from '../../auth/session'
import { getDoc, setDoc, useDoc } from '../../data/store'
import type { Person } from '../../data/types'
import { DAY_LETTERS, fmt, mondayOf, parse, today } from '../../logic/dates'
import { bestStreak, championship, gp, gpName, pastGPs, streak, useChecks, useHabits, type GP } from '../../logic/habits'
import { Section } from '../../ui/kit'
import { PageHead } from '../../ui/PageHead'

const SEC: Record<string, string> = { p: 'var(--sector-p,#A855F7)', g: 'var(--sector-g,#22C55E)', y: 'var(--sector-y,#EAB308)', '-': 'var(--fill)' }

export function Carrera({ who }: { who: Person }) {
  const habits = useHabits(), c = useChecks(), names = useProfiles()
  const pen = useDoc<Record<string, string>>('penalties', {})
  const cur = gp(habits, c, mondayOf(today()))
  const past = pastGPs(habits, c)
  const ym = today().slice(0, 7), y = today().slice(0, 4)
  const month = championship(past, g => g.mon.startsWith(ym))
  const season = championship(past, g => g.mon.startsWith(y))
  const order: Person[] = cur.total.j >= cur.total.s ? ['j', 's'] : ['s', 'j']
  const gap = Math.round(Math.abs(cur.total.j - cur.total.s) * 10) / 10

  return (
    <>
      <PageHead title="Carrera" />
      <p className="kpi-l" style={{ marginTop: 4 }}>{gpName(cur.mon)} · semana del {fmt(cur.mon, { day: 'numeric', month: 'short' })}</p>
      <div className="group" style={{ marginTop: 10 }}>
        {order.map((p, i) => (
          <div key={p} className="row tower">
            <b className="pos num">P{i + 1}</b>
            <span className="grow"><b>{names[p].name}</b><span className="sub">racha {streak(habits, c, p)} · mejor {bestStreak(habits, c, p)}</span></span>
            <span className="num" style={{ fontSize: 22, fontWeight: 700 }}>{cur.total[p]}</span>
            <span className="num det" style={{ width: 54, textAlign: 'right' }}>{i === 0 ? 'líder' : `+${gap}`}</span>
          </div>
        ))}
      </div>

      <Section title="Sectores" footer="Morado: tu mejor día · Verde: sobre tu promedio · Amarillo: por debajo.">
        <div className="card sectors">
          <span />{DAY_LETTERS.map((l, i) => <span key={i} className={'kpi-l' + (cur.days[i] === today() ? ' now' : '')}>{l}</span>)}
          {(['j', 's'] as Person[]).map(p => (
            <Row key={p} name={names[p].name} g={cur} p={p} />
          ))}
        </div>
      </Section>

      <Section title="Penalización de la semana" footer="La define cualquiera de los dos y la paga quien pierda.">
        <div className="group">
          <label className="row"><input className="field" style={{ textAlign: 'left' }} placeholder="Ej.: invitar el helado" value={pen[cur.mon] ?? ''} onChange={e => setDoc('penalties', { ...getDoc('penalties', {}), [cur.mon]: e.target.value })} /></label>
        </div>
      </Section>

      <Section title="Campeonato">
        <div className="grid2">
          <Champ title={parse(today()).toLocaleDateString('es-CO', { month: 'long' })} t={month} names={names} />
          <Champ title={`Temporada ${y}`} t={season} names={names} />
        </div>
      </Section>

      <Section title="Reglas" footer="Día bueno: 60 % de tus puntos. Días sin hábitos no suman ni cortan la racha.">
        <div className="group">
          {[['Ganador', '25'], ['Segundo', '18'], ['Empate', '22 y 22'], ['Vuelta rápida (mejor día)', '+1'], ['Pole (mejor lunes)', '+1']].map(([a, b]) => (
            <div key={a} className="row"><span className="grow">{a}</span><span className="num det">{b}</span></div>
          ))}
        </div>
      </Section>

      <Section title="Semanas anteriores">
        <div className="group">
          {past.length === 0 && <div className="row"><span className="grow det">Aún no termina ninguna semana</span></div>}
          {past.slice(0, 12).map(g => (
            <div key={g.mon} className="row">
              <span className="grow">{gpName(g.mon)}<span className="sub">{fmt(g.mon, { day: 'numeric', month: 'short' })} · {g.winner === 'empate' ? 'empate' : `ganó ${names[g.winner as Person].name}`}{pen[g.mon] ? ` · paga: ${pen[g.mon]}` : ''}</span></span>
              <span className="num det">{g.total.j} – {g.total.s}</span>
            </div>
          ))}
        </div>
      </Section>
      <p className="section-f" style={{ textAlign: 'center', marginTop: 16 }}>{who === 'j' ? 'Box, box.' : '¡Tú puedes! 🌻'}</p>
    </>
  )
}

function Row({ name, g, p }: { name: string; g: GP; p: Person }) {
  return (
    <>
      <b style={{ fontSize: 13 }}>{name.slice(0, 6)}</b>
      {g.sectors[p].map((s, i) => <i key={i} style={{ background: SEC[s] }} title={`${g.pts[p][i]} pts`} />)}
    </>
  )
}

function Champ({ title, t, names }: { title: string; t: Record<Person, number>; names: Record<string, { name: string }> }) {
  return (
    <div className="card" style={{ display: 'grid', gap: 6 }}>
      <span className="kpi-l" style={{ textTransform: 'capitalize' }}>{title}</span>
      {(['j', 's'] as Person[]).map(p => <div key={p} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{names[p].name}</span><b className="num">{t[p]}</b></div>)}
    </div>
  )
}
