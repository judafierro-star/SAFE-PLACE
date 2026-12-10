import { useMemo, useState } from 'react'
import { useProfiles } from '../../auth/session'
import { useSettings } from '../../data/settings'
import { visibleTo } from '../../data/store'
import type { Person } from '../../data/types'
import { addDays, DAY_LETTERS, fmt, key, parse, today, weekday } from '../../logic/dates'
import { KINDS, dayOccs, downloadICS, occursOn, useEvents, warnings, type Ev, type Occ } from '../../logic/agenda'
import { EventSheet } from './EventSheet'
import { CountdownCard } from './Countdown'

type Filter = 'todo' | 'mio' | 'otro' | 'juntos'

export function Agenda({ who }: { who: Person }) {
  const events = useEvents()
  const { since } = useSettings()
  const names = useProfiles()
  const other: Person = who === 'j' ? 's' : 'j'
  const [sel, setSel] = useState(today())
  const [month, setMonth] = useState(today().slice(0, 7))
  const [filter, setFilter] = useState<Filter>('todo')
  const [open, setOpen] = useState<Ev | 'new' | null>(null)

  const pass = (o: Occ) =>
    filter === 'todo' ? true
      : filter === 'juntos' ? o.vis === 'juntos' || (!!o.auto && o.kind === 'nosotros')
      : !o.auto && o.vis !== 'juntos' && o.by === (filter === 'mio' ? who : other)
  const occs = (d: string) => dayOccs(events, who, d, since).filter(pass)

  // celdas del mes (lunes primero)
  const first = parse(month + '-01')
  const startPad = weekday(month + '-01')
  const nDays = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cells = [...Array(startPad).fill(null), ...Array.from({ length: nDays }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)]
  const shift = (n: number) => { const d = new Date(first.getFullYear(), first.getMonth() + n, 1); setMonth(key(d).slice(0, 7)) }

  const upcoming = useMemo(() => {
    // solo la próxima vez de cada evento que se repite
    const out: Occ[] = [], seen = new Set<string>()
    for (let i = 1; i <= 90 && out.length < 15; i++)
      for (const o of dayOccs(events, who, addDays(today(), i), since)) {
        const k = o.ev?.id ?? o.title
        if ((o.auto && o.kind !== 'nosotros') || seen.has(k)) continue
        seen.add(k); out.push(o)
      }
    return out.slice(0, 15)
  }, [events, who, since])
  const warns = warnings(events, who, today())

  const exportMonth = () => {
    const evs = visibleTo(events, who).filter(e => cells.some(d => d && occursOn(e, d)))
    downloadICS(evs, `safe-place-${month}`)
  }

  return (
    <>
      <div className="navbar"><span /><span style={{ display: 'flex', gap: 4 }}>
        <button className="btn plain" onClick={exportMonth} aria-label="Exportar mes a Calendario">Exportar</button>
        <button className="btn plain" style={{ fontSize: 28, fontWeight: 300 }} onClick={() => setOpen('new')} aria-label="Nuevo evento">＋</button>
      </span></div>
      <h1 className={'large-title' + (who === 's' ? ' hand' : '')}>Agenda</h1>

      <div className="segmented" role="group" aria-label="Filtro" style={{ margin: '10px 0 14px' }}>
        {([['todo', 'Todo'], ['mio', 'Mío'], ['otro', names[other].name], ['juntos', 'Juntos']] as [Filter, string][]).map(([f, l]) => (
          <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{l}</button>
        ))}
      </div>

      <div className="card cal">
        <div className="cal-h">
          <b>{(m => m[0].toUpperCase() + m.slice(1))(first.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }).replace(' de ', ' '))}</b>
          <span><button className="btn plain" onClick={() => shift(-1)} aria-label="Mes anterior">‹</button>
            <button className="btn plain" onClick={() => { setMonth(today().slice(0, 7)); setSel(today()) }}>Hoy</button>
            <button className="btn plain" onClick={() => shift(1)} aria-label="Mes siguiente">›</button></span>
        </div>
        <div className="cal-g">
          {DAY_LETTERS.map((l, i) => <span key={i} className="cal-dn">{l}</span>)}
          {cells.map((d, i) => d ? (
            <button key={d} className={'cal-d' + (d === sel ? ' sel' : '') + (d === today() ? ' today' : '')} onClick={() => setSel(d)} aria-label={fmt(d, { day: 'numeric', month: 'long' })}>
              <span>{Number(d.slice(8))}</span>
              <i>{[...new Set(occs(d).map(o => o.kind))].slice(0, 3).map(k => <em key={k} style={{ background: KINDS[k].color }} />)}</i>
            </button>
          ) : <span key={'p' + i} />)}
        </div>
      </div>

      <h2 className="section-h">{sel === today() ? 'Hoy' : fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <OccList list={occs(sel)} who={who} names={names} onOpen={setOpen} empty="Nada este día" />

      {warns.length > 0 && <>
        <h2 className="section-h">Cuenta regresiva</h2>
        <div className="group">{warns.map(w => (
          <button key={w.e.id} className="row" onClick={() => setOpen(w.e)}>
            <span className="dot" style={{ background: KINDS[w.e.kind].color }} />
            <span className="grow">{w.e.title}<span className="sub">{fmt(w.date, { weekday: 'long', day: 'numeric', month: 'short' })}</span></span>
            <b className="num" style={{ color: 'var(--accent)' }}>{w.days === 0 ? 'hoy' : w.days === 1 ? 'mañana' : `${w.days} días`}</b>
          </button>))}</div>
      </>}

      <h2 className="section-h">Contador</h2>
      <CountdownCard />

      <h2 className="section-h">Próximos 90 días</h2>
      <OccList list={upcoming} who={who} names={names} onOpen={setOpen} showDate empty="Sin eventos próximos" />

      {open && <EventSheet who={who} ev={open === 'new' ? undefined : open} date={sel} onClose={() => setOpen(null)} />}
    </>
  )
}

export function OccList({ list, who, names, onOpen, showDate, empty }: { list: Occ[]; who: Person; names: Record<string, { name: string }>; onOpen: (e: Ev) => void; showDate?: boolean; empty: string }) {
  return (
    <div className="group">
      {list.length === 0 && <div className="row"><span className="grow det">{empty}</span></div>}
      {list.map(o => (
        <button key={o.id} className="row" onClick={() => o.ev && onOpen(o.ev)} disabled={!o.ev}>
          <span className="evbar" style={{ background: KINDS[o.kind].color }} />
          <span className="grow">{o.title}
            <span className="sub">{[showDate && fmt(o.date, { weekday: 'short', day: 'numeric', month: 'short' }), o.time ?? (o.auto ? o.sub ?? KINDS[o.kind].label : 'Todo el día'), o.ev?.place,
              o.by && o.by !== who && o.vis !== 'juntos' ? `de ${names[o.by].name}` : o.vis === 'juntos' ? 'de los dos' : o.vis === 'privado' ? 'solo yo' : ''].filter(Boolean).join(' · ')}</span>
          </span>
          {o.ev?.rep && <span className="det" title="Se repite">↻</span>}
        </button>
      ))}
    </div>
  )
}
