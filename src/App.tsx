import { QuickAdd } from './ui/QuickAdd'
import { lazy, Suspense, useEffect, useState } from 'react'
import { LegalBanner } from './ui/Legal'
import { Caja } from './ui/Caja'
import { SinSilencio } from './ui/SinSilencio'
import { signOut, useProfiles, useSession } from './auth/session'
import { useSettings } from './data/settings'
import { Chooser } from './screens/Chooser'
import { Clave } from './screens/Clave'
import { Hoy } from './screens/Hoy'
import { unseenCount, usePosts } from './logic/posts'
import { ToastHost } from './ui/kit'
import { TabBar, type Tab } from './ui/TabBar'
import { NavCtx, type Page } from './ui/nav'

// Cada pantalla se descarga aparte; todas se adelantan cuando la app está quieta.
const load = {
  maestro: () => import('./screens/Maestro'),
  mas: () => import('./screens/Mas'),
  nosotros: () => import('./screens/nosotros/Nosotros'),
  juntos: () => import('./screens/juntos/Juntos'),
  vida: () => import('./screens/vida/MiVida'),
  carrera: () => import('./screens/carrera/Carrera'),
  trofeos: () => import('./screens/carrera/Trofeos'),
  habitos: () => import('./screens/habits/Habitos'),
  agenda: () => import('./screens/agenda/Agenda'),
}
const Maestro = lazy(() => load.maestro().then(m => ({ default: m.Maestro })))
const Mas = lazy(() => load.mas().then(m => ({ default: m.Mas })))
const Nosotros = lazy(() => load.nosotros().then(m => ({ default: m.Nosotros })))
const JuntosPage = lazy(() => load.juntos().then(m => ({ default: m.JuntosPage })))
const MiVida = lazy(() => load.vida().then(m => ({ default: m.MiVida })))
const VidaPage = lazy(() => load.vida().then(m => ({ default: m.VidaPage })))
const Carrera = lazy(() => load.carrera().then(m => ({ default: m.Carrera })))
const Trofeos = lazy(() => load.trofeos().then(m => ({ default: m.Trofeos })))
const Habitos = lazy(() => load.habitos().then(m => ({ default: m.Habitos })))
const Agenda = lazy(() => load.agenda().then(m => ({ default: m.Agenda })))
const Ruta = lazy(() => import('./screens/Ruta').then(m => ({ default: m.Ruta })))
const Regalo = lazy(() => import('./screens/regalo/Editor').then(m => ({ default: m.Editor })))
setTimeout(() => { for (const f of Object.values(load)) f().catch(() => {}) }, 2500)

const TABS: Tab[] = ['hoy', 'agenda', 'nosotros', 'vida', 'mas']
let pendingGo = new URLSearchParams(location.search).get('go') as Tab | null
if (pendingGo) history.replaceState(null, '', location.pathname)
function initialGo(): Tab | undefined {
  const g = pendingGo; pendingGo = null
  return g && TABS.includes(g) ? g : undefined
}

const THEME = { j: 't-pitwall', s: 't-girasol', m: 't-maestro' } as const

function useDark(pref: 'auto' | 'claro' | 'oscuro') {
  const mq = matchMedia('(prefers-color-scheme: dark)')
  const [sys, setSys] = useState(mq.matches)
  useEffect(() => { const f = () => setSys(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f) }, [mq])
  return pref === 'oscuro' || (pref === 'auto' && sys)
}

export default function App() {
  const who = useSession()
  const profiles = useProfiles()
  const settings = useSettings()
  const [tab, setTab] = useState<Tab>('hoy')
  const [stack, setStack] = useState<Page[]>([])
  const page = stack[stack.length - 1]
  const posts = usePosts()
  const nav = { push: (p: Page) => setStack(s => [...s, p]), pop: () => setStack(s => s.slice(0, -1)) }
  const dark = useDark(who === 'j' || who === 's' ? settings.appearance[who] : 'auto')

  useEffect(() => {
    const root = document.documentElement
    root.className = `${who ? THEME[who] : 't-maestro'}${dark ? ' dark' : ''}`
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg'))
    document.title = settings.appTitle
  }, [who, dark, settings.appTitle])
  useEffect(() => { scrollTo(0, 0) }, [tab, page])
  useEffect(() => { if (who) { setTab(initialGo() ?? 'hoy'); setStack([]) } }, [who])
  // Enlaces profundos (?go=agenda) desde notificaciones y atajos de Siri
  useEffect(() => {
    const f = (e: MessageEvent) => { if (TABS.includes(e.data?.go)) { setStack([]); setTab(e.data.go) } }
    navigator.serviceWorker?.addEventListener('message', f)
    return () => navigator.serviceWorker?.removeEventListener('message', f)
  }, [])

  if (!who) return <div className="app"><Chooser /><ToastHost /></div>
  // Sesión abierta de antes y sin clave: primero la crea.
  if (!profiles[who].pinHash) return <div className="app"><Clave who={who} onBack={signOut} /><ToastHost /></div>
  if (who === 'm') return <div className="app"><Suspense><Maestro /></Suspense><ToastHost /></div>

  return (
    <NavCtx.Provider value={nav}>
    <div className="app">
      <main className="screen"><Suspense>
        {page === 'carrera' && <Carrera who={who} />}
        {page === 'trofeos' && <Trofeos who={who} />}
        {page === 'regalo' && who === 'j' && <Regalo />}
        {page === 'ruta' && <Ruta who={who} />}
        {page === 'habitos' && <Habitos who={who} />}
        {page?.startsWith('v:') && <VidaPage id={page.split(':')[1]} owner={page.split(':')[2] as 'j' | 's'} who={who} />}
        {page?.startsWith('j:') && <JuntosPage id={page.slice(2)} who={who} />}
        {!page && tab === 'hoy' && <Hoy who={who} onNosotros={() => setTab('nosotros')} />}
        {!page && tab === 'agenda' && <Agenda who={who} />}
        {!page && tab === 'nosotros' && <Nosotros who={who} />}
        {!page && tab === 'vida' && <MiVida who={who} />}
        {!page && tab === 'mas' && <Mas who={who} />}
      </Suspense></main>
      <TabBar badges={{ nosotros: tab === 'nosotros' ? 0 : unseenCount(posts, who) }} tab={tab} onTab={t => { setStack([]); setTab(t) }} />
      <ToastHost />
      {who === 's' && <LegalBanner />}
      <Caja who={who} />
      <SinSilencio who={who} />
      {!page && tab === 'hoy' && <QuickAdd who={who} />}
    </div>
    </NavCtx.Provider>
  )
}
