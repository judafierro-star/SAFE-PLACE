import { QuickAdd } from './ui/QuickAdd'
import { useEffect, useState } from 'react'
import { LegalBanner } from './ui/Legal'
import { useSession } from './auth/session'
import { useSettings } from './data/settings'
import { Chooser } from './screens/Chooser'
import { Hoy } from './screens/Hoy'
import { Maestro } from './screens/Maestro'
import { Mas } from './screens/Mas'
import { Nosotros } from './screens/nosotros/Nosotros'
import { JuntosPage } from './screens/juntos/Juntos'
import { MiVida, VidaPage } from './screens/vida/MiVida'
import { unseenCount, usePosts } from './logic/posts'
import { ToastHost } from './ui/kit'
import { TabBar, type Tab } from './ui/TabBar'
import { NavCtx, type Page } from './ui/nav'
import { Carrera } from './screens/carrera/Carrera'
import { Trofeos } from './screens/carrera/Trofeos'
import { Habitos } from './screens/habits/Habitos'
import { Agenda } from './screens/agenda/Agenda'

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
  if (who === 'm') return <div className="app"><Maestro /><ToastHost /></div>

  return (
    <NavCtx.Provider value={nav}>
    <div className="app">
      <main className="screen">
        {page === 'carrera' && <Carrera who={who} />}
        {page === 'trofeos' && <Trofeos who={who} />}
        {page === 'habitos' && <Habitos who={who} />}
        {page?.startsWith('v:') && <VidaPage id={page.split(':')[1]} owner={page.split(':')[2] as 'j' | 's'} who={who} />}
        {page?.startsWith('j:') && <JuntosPage id={page.slice(2)} who={who} />}
        {!page && tab === 'hoy' && <Hoy who={who} onNosotros={() => setTab('nosotros')} />}
        {!page && tab === 'agenda' && <Agenda who={who} />}
        {!page && tab === 'nosotros' && <Nosotros who={who} />}
        {!page && tab === 'vida' && <MiVida who={who} />}
        {!page && tab === 'mas' && <Mas who={who} />}
      </main>
      <TabBar badges={{ nosotros: tab === 'nosotros' ? 0 : unseenCount(posts, who) }} tab={tab} onTab={t => { setStack([]); setTab(t) }} />
      <ToastHost />
      {who === 's' && <LegalBanner />}
      <QuickAdd who={who} />
    </div>
    </NavCtx.Provider>
  )
}
