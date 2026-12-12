import { useMemo, useState } from 'react'
import { add, remove, update, useList } from '../../data/store'
import type { Person } from '../../data/types'
import { fmt, today } from '../../logic/dates'
import { ACC_TYPES, CAT_IC, GASTO_CATS, INGRESO_CATS, balance, money, monthSummary, paid, type Account, type Budget, type Debt, type Saving, type Tx } from '../../logic/finance'
import { Section, toast } from '../../ui/kit'
import { PigBank } from '../../ui/PigBank'
import { celebrateGoalOnce, markGoalSeen } from '../../ui/celebrate'
import { FormSheet, type Field } from '../juntos/Form'

type View = 'resumen' | 'movs' | 'presupuesto' | 'deudas' | 'ahorros'
const mine = <T extends { by: Person }>(xs: T[], who: Person) => xs.filter(x => x.by === who)
const num = (s: unknown) => Number(String(s ?? '').replace(/[^\d.]/g, '')) || 0
const monthName = (m: string) => { const s = fmt(m + '-01', { month: 'long', year: 'numeric' }).replace(' de ', ' '); return s[0].toUpperCase() + s.slice(1) }
const shiftMonth = (m: string, d: number) => { const [y, mo] = m.split('-').map(Number); const x = new Date(y, mo - 1 + d, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}` }

export function useMyFinance(who: Person) {
  const accs = mine(useList<Account>('accounts'), who)
  const txs = mine(useList<Tx>('tx'), who)
  return { accs, txs }
}

export function Finanzas({ who }: { who: Person }) {
  const [view, setView] = useState<View>('resumen')
  const { accs, txs } = useMyFinance(who)
  const budgets = mine(useList<Budget>('budgets'), who)
  const debts = mine(useList<Debt>('debts'), who)
  const savings = mine(useList<Saving>('savings'), who)
  const [month, setMonth] = useState(today().slice(0, 7))
  const [txEd, setTxEd] = useState<Tx | Partial<Tx> | null>(null)
  const [accEd, setAccEd] = useState<Account | 'new' | null>(null)
  const sum = useMemo(() => monthSummary(txs, month), [txs, month])
  const accName = (id?: string) => accs.find(a => a.id === id)?.name ?? '—'
  const total = accs.reduce((s, a) => s + balance(a, txs), 0)
  const owe = debts.filter(d => d.kind === 'Debo').reduce((s, d) => s + Math.max(0, d.total - paid(d)), 0)
  const owed = debts.filter(d => d.kind === 'Me deben').reduce((s, d) => s + Math.max(0, d.total - paid(d)), 0)

  const newTx = (type: Tx['type']) => { if (!accs.length) { toast('Primero crea una cuenta'); setAccEd('new'); return } setTxEd({ type, date: today(), acc: accs[0].id }) }

  return (
    <>
      <p className="subtitle">🔒 Solo tú ves tus finanzas.</p>
      <div className="segmented scroll" style={{ marginBottom: 12 }}>
        {([['resumen', 'Resumen'], ['movs', 'Movimientos'], ['presupuesto', 'Presupuesto'], ['deudas', 'Deudas'], ['ahorros', 'Ahorros']] as [View, string][]).map(([v, l]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{l}</button>)}
      </div>

      {(view === 'resumen' || view === 'movs' || view === 'presupuesto') && (
        <div className="monthnav"><button className="btn plain" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button><b>{monthName(month)}</b><button className="btn plain" onClick={() => setMonth(shiftMonth(month, 1))}>›</button></div>
      )}

      {view === 'resumen' && <>
        <div className="card fin-hero">
          <span className="kpi-l">Patrimonio neto</span>
          <b className="num">{money(total - owe + owed)}</b>
          <span className="sub">Cuentas {money(total)}{owe ? ` · debes ${money(owe)}` : ''}{owed ? ` · te deben ${money(owed)}` : ''}</span>
        </div>
        <div className="grid3">
          <div className="card"><span className="kpi-l">Ingresos</span><b className="num pos">{money(sum.inc)}</b></div>
          <div className="card"><span className="kpi-l">Gastos</span><b className="num neg">{money(sum.exp)}</b></div>
          <div className="card"><span className="kpi-l">Balance</span><b className={'num ' + (sum.net >= 0 ? 'pos' : 'neg')}>{money(sum.net)}</b></div>
        </div>
        <div className="quick" style={{ marginTop: 12, gridTemplateColumns: 'repeat(3,1fr)' }}>
          <button onClick={() => newTx('gasto')}><span>➖</span>Gasto</button>
          <button onClick={() => newTx('ingreso')}><span>➕</span>Ingreso</button>
          <button onClick={() => newTx('transferencia')}><span>🔁</span>Transferir</button>
        </div>
        <Section title="Cuentas">
          <div className="group">
            {accs.map(a => { const b = balance(a, txs); return <button key={a.id} className="row" onClick={() => setAccEd(a)}><span className="grow">{a.name}<span className="sub">{a.type}</span></span><span className={'num ' + (b < 0 ? 'neg' : '')}>{money(b)}</span></button> })}
            <button className="row" onClick={() => setAccEd('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Nueva cuenta</span></button>
          </div>
        </Section>
        {Object.keys(sum.byCat).length > 0 && <Section title="En qué se fue">
          <div className="group">{Object.entries(sum.byCat).sort((a, b) => b[1] - a[1]).map(([c, n]) => (
            <div key={c} className="row"><span>{CAT_IC[c] ?? '•'}</span><span className="grow">{c}<span className="goalbar"><i style={{ width: `${n / sum.exp * 100}%`, background: 'var(--accent)' }} /></span></span><span className="num det">{money(n)}</span></div>
          ))}</div>
        </Section>}
      </>}

      {view === 'movs' && <Movimientos txs={txs.filter(t => t.date.startsWith(month))} accName={accName} onEdit={setTxEd} onNew={newTx} />}
      {view === 'presupuesto' && <Presupuesto who={who} budgets={budgets} byCat={sum.byCat} />}
      {view === 'deudas' && <Deudas who={who} debts={debts} />}
      {view === 'ahorros' && <Ahorros who={who} savings={savings} />}

      {accEd && <FormSheet title={accEd === 'new' ? 'Nueva cuenta' : 'Editar cuenta'}
        fields={[{ k: 'name', label: 'Nombre', type: 'text', req: true, ph: 'Bancolombia' }, { k: 'type', label: 'Tipo', type: 'select', options: [...ACC_TYPES] }, { k: 'initial', label: 'Saldo inicial', type: 'number', ph: 'Negativo si es deuda de tarjeta' }]}
        initial={accEd === 'new' ? {} : { ...accEd, initial: String(accEd.initial) }} onClose={() => setAccEd(null)}
        onDelete={accEd !== 'new' ? () => { if (txs.some(t => t.acc === accEd.id || t.to === accEd.id)) return toast('Tiene movimientos: bórralos primero'); remove('accounts', accEd.id) } : undefined}
        onSave={v => { const d = { name: v.name, type: v.type, initial: (String(v.initial).trim().startsWith('-') ? -1 : 1) * num(v.initial) }; accEd === 'new' ? add<Account>('accounts', d, who, 'privado') : update<Account>('accounts', accEd.id, d) }} />}
      {txEd && <TxSheet who={who} tx={txEd} accs={accs} onClose={() => setTxEd(null)} />}
    </>
  )
}

function TxSheet({ who, tx, accs, onClose }: { who: Person; tx: Partial<Tx>; accs: Account[]; onClose: () => void }) {
  const type = tx.type ?? 'gasto'
  const accOpts = accs.map(a => a.name)
  const fields: Field[] = [
    { k: 'amount', label: 'Valor', type: 'number', req: true, ph: '0' },
    ...(type === 'transferencia' ? [] : [{ k: 'cat', label: 'Categoría', type: 'select' as const, options: type === 'gasto' ? GASTO_CATS : INGRESO_CATS }]),
    { k: 'acc', label: type === 'transferencia' ? 'Desde' : 'Cuenta', type: 'select', options: accOpts },
    ...(type === 'transferencia' ? [{ k: 'to', label: 'Hacia', type: 'select' as const, options: accOpts }] : []),
    { k: 'date', label: 'Fecha', type: 'date', req: true }, { k: 'note', label: 'Nota', type: 'text' },
  ]
  const byName = (n: string) => accs.find(a => a.name === n)?.id ?? accs[0].id
  const nameOf = (id?: string) => accs.find(a => a.id === id)?.name
  const title = { gasto: 'Gasto', ingreso: 'Ingreso', transferencia: 'Transferencia' }[type]
  return <FormSheet title={(tx.id ? 'Editar ' : 'Nuevo ') + title.toLowerCase()} fields={fields}
    initial={{ ...tx, amount: tx.amount ? String(tx.amount) : '', acc: nameOf(tx.acc), to: nameOf(tx.to) ?? accOpts[1] }} onClose={onClose}
    onDelete={tx.id ? () => remove('tx', tx.id!) : undefined}
    onSave={v => {
      const d = { type, amount: num(v.amount), cat: type === 'transferencia' ? 'Transferencia' : v.cat, acc: byName(v.acc), to: type === 'transferencia' ? byName(v.to) : undefined, date: v.date, note: v.note ?? '' }
      if (!d.amount) return toast('Pon un valor')
      if (d.to && d.to === d.acc) return toast('Elige dos cuentas distintas')
      tx.id ? update<Tx>('tx', tx.id, d) : add<Tx>('tx', d, who, 'privado')
    }} />
}

function Movimientos({ txs, accName, onEdit, onNew }: { txs: Tx[]; accName: (id?: string) => string; onEdit: (t: Tx) => void; onNew: (t: Tx['type']) => void }) {
  const days = [...new Set(txs.map(t => t.date))].sort().reverse()
  return <>
    <div className="quick" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 6 }}>
      <button onClick={() => onNew('gasto')}><span>➖</span>Gasto</button><button onClick={() => onNew('ingreso')}><span>➕</span>Ingreso</button><button onClick={() => onNew('transferencia')}><span>🔁</span>Transferir</button>
    </div>
    {!days.length && <div className="empty">Sin movimientos este mes</div>}
    {days.map(d => (
      <Section key={d} title={fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })}>
        <div className="group">{txs.filter(t => t.date === d).sort((a, b) => b.ts - a.ts).map(t => (
          <button key={t.id} className="row" onClick={() => onEdit(t)}>
            <span>{CAT_IC[t.cat] ?? '•'}</span>
            <span className="grow">{t.note || t.cat}<span className="sub">{t.type === 'transferencia' ? `${accName(t.acc)} → ${accName(t.to)}` : `${t.cat} · ${accName(t.acc)}`}</span></span>
            <span className={'num ' + (t.type === 'ingreso' ? 'pos' : t.type === 'gasto' ? 'neg' : 'det')}>{t.type === 'gasto' ? '−' : t.type === 'ingreso' ? '+' : ''}{money(t.amount).replace('$', '$')}</span>
          </button>
        ))}</div>
      </Section>
    ))}
  </>
}

function Presupuesto({ who, budgets, byCat }: { who: Person; budgets: Budget[]; byCat: Record<string, number> }) {
  const [ed, setEd] = useState<Budget | 'new' | null>(null)
  const totalB = budgets.reduce((s, b) => s + b.amount, 0), totalS = budgets.reduce((s, b) => s + (byCat[b.cat] ?? 0), 0)
  return <>
    {budgets.length > 0 && <div className="card fin-hero"><span className="kpi-l">Gastado del presupuesto</span><b className="num">{money(totalS)} <small className="det">de {money(totalB)}</small></b>
      <span className="goalbar" style={{ height: 8 }}><i style={{ width: `${Math.min(100, totalS / totalB * 100)}%`, background: totalS > totalB ? 'var(--red)' : 'var(--green)' }} /></span></div>}
    <Section footer="Presupuesto mensual por categoría. Se reinicia cada mes."><div className="group">
      {budgets.map(b => { const s = byCat[b.cat] ?? 0, pct = s / b.amount; return (
        <button key={b.id} className="row" onClick={() => setEd(b)}><span>{CAT_IC[b.cat]}</span>
          <span className="grow">{b.cat}<span className="goalbar"><i style={{ width: `${Math.min(100, pct * 100)}%`, background: pct > 1 ? 'var(--red)' : pct > .8 ? '#F5B700' : 'var(--green)' }} /></span><span className="sub">{money(s)} de {money(b.amount)}{pct > 1 ? ` · te pasaste ${money(s - b.amount)}` : ` · quedan ${money(b.amount - s)}`}</span></span>
        </button>) })}
      <button className="row" onClick={() => setEd('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ Presupuesto para una categoría</span></button>
    </div></Section>
    {ed && <FormSheet title="Presupuesto" fields={[{ k: 'cat', label: 'Categoría', type: 'select', options: GASTO_CATS.filter(c => ed !== 'new' && c === ed.cat || !budgets.some(b => b.cat === c)) }, { k: 'amount', label: 'Al mes', type: 'number', req: true }]}
      initial={ed === 'new' ? {} : { ...ed, amount: String(ed.amount) }} onClose={() => setEd(null)} onDelete={ed !== 'new' ? () => remove('budgets', ed.id) : undefined}
      onSave={v => { const d = { cat: v.cat, amount: num(v.amount) }; ed === 'new' ? add<Budget>('budgets', d, who, 'privado') : update<Budget>('budgets', ed.id, d) }} />}
  </>
}

function PayList({ col, items, who, kindLabel, newTitle, fields, payLabel, render }: {
  col: 'debts' | 'savings'; items: (Debt | Saving)[]; who: Person; kindLabel: string; newTitle: string; fields: Field[]; payLabel: string
  render: (i: any) => { title: string; sub: string; total: number; done: number; color: string }
}) {
  const [ed, setEd] = useState<any>(null)
  const [pay, setPay] = useState<any>(null)
  const key = col === 'debts' ? 'payments' : 'deposits'
  return <>
    <Section><div className="group">
      {items.map(i => { const r = render(i), pct = Math.min(1, r.done / (r.total || 1)); return (
        <div key={i.id} className="row">
          <button className="grow" style={{ textAlign: 'left' }} onClick={() => setEd(i)}>{r.title}
            <span className="goalbar"><i style={{ width: `${pct * 100}%`, background: r.color }} /></span><span className="sub">{r.sub}</span></button>
          {pct < 1 ? <button className="btn" onClick={() => setPay(i)}>{payLabel}</button> : <span>✅</span>}
        </div>) })}
      {!items.length && <div className="row"><span className="grow det">Nada todavía</span></div>}
      <button className="row" onClick={() => setEd('new')}><span className="grow" style={{ color: 'var(--accent)' }}>＋ {kindLabel}</span></button>
    </div></Section>
    {ed && <FormSheet title={ed === 'new' ? newTitle : 'Editar'} fields={fields} initial={ed === 'new' ? {} : { ...ed, total: String(ed.total ?? ''), target: String(ed.target ?? '') }}
      onClose={() => setEd(null)} onDelete={ed !== 'new' ? () => remove(col, ed.id) : undefined}
      onSave={v => { const d: any = { ...v, total: v.total != null ? num(v.total) : undefined, target: v.target != null ? num(v.target) : undefined, due: v.due || undefined }; ed === 'new' ? add(col, { ...d, [key]: {} }, who, 'privado') : update(col, ed.id, d) }} />}
    {pay && <FormSheet title={payLabel} saveLabel="Guardar" fields={[{ k: 'n', label: 'Valor', type: 'number', req: true }, { k: 'date', label: 'Fecha', type: 'date', req: true }]} initial={{ date: today() }} onClose={() => setPay(null)}
      onSave={v => {
        const amt = num(v.n), before = paid(pay), target = (pay as Saving).target
        update(col, pay.id, { [key]: { [Date.now().toString(36)]: { n: amt, date: v.date } } } as any)
        if (col === 'savings' && target > 0 && before < target && before + amt >= target) celebrateGoalOnce(pay.id)
        else toast('Registrado')
      }} />}
  </>
}

function Deudas({ who, debts }: { who: Person; debts: Debt[] }) {
  return <PayList col="debts" items={debts} who={who} kindLabel="Nueva deuda" newTitle="Nueva deuda" payLabel="Abonar"
    fields={[{ k: 'name', label: 'Con quién / qué', type: 'text', req: true, ph: 'Crédito ICETEX' }, { k: 'kind', label: 'Tipo', type: 'select', options: ['Debo', 'Me deben'] }, { k: 'total', label: 'Total', type: 'number', req: true }, { k: 'due', label: 'Fecha límite', type: 'date' }]}
    render={(d: Debt) => { const p = paid(d); return { title: `${d.kind === 'Debo' ? '🔻' : '🔺'} ${d.name}`, sub: `${d.kind} · pagado ${money(p)} de ${money(d.total)} · falta ${money(Math.max(0, d.total - p))}${d.due ? ' · hasta ' + fmt(d.due, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}`, total: d.total, done: p, color: d.kind === 'Debo' ? 'var(--red)' : 'var(--green)' } }} />
}

function Ahorros({ who, savings }: { who: Person; savings: Saving[] }) {
  // Metas ya completas antes de este cambio no deben celebrarse después.
  savings.forEach(s => { if (s.target > 0 && paid(s) >= s.target) markGoalSeen(s.id) })
  const pct = savings.length ? savings.reduce((a, s) => a + Math.min(1, paid(s) / (s.target || 1)), 0) / savings.length * 100 : 0
  return <><div className="card pig-card"><PigBank pct={pct} /><div className="grow"><b>{Math.round(pct)}%</b><span className="sub" style={{ display: 'block' }}>{savings.length ? 'de todas sus metas de ahorro' : 'Crea una meta y llena la alcancía'}</span></div></div><PayList col="savings" items={savings} who={who} kindLabel="Nueva meta de ahorro" newTitle="Meta de ahorro" payLabel="Ahorrar"
    fields={[{ k: 'name', label: 'Para qué', type: 'text', req: true, ph: 'Fondo de emergencia' }, { k: 'target', label: 'Meta', type: 'number', req: true }, { k: 'due', label: 'Para cuándo', type: 'date' }]}
    render={(s: Saving) => { const p = paid(s); return { title: `🐷 ${s.name}`, sub: `${money(p)} de ${money(s.target)} · ${Math.round(p / (s.target || 1) * 100)}%${s.due ? ' · para ' + fmt(s.due, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}`, total: s.target, done: p, color: 'var(--green)' } }} /></>
}
