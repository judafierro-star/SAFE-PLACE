import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/base.css'
import './styles/themes.css'
import './styles/taller.css'
import './styles/alma.css'
import './styles/uni.css'
import './styles/juntos-extra.css'
import App from './App'
import './pwa'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

// La nube se carga después del primer dibujo: la app abre con lo guardado en el teléfono.
import('./firebase/sync').then(m => m.initSync())

// Si una pantalla ya no existe porque salió una versión nueva, recargar (máximo una vez por minuto).
addEventListener('vite:preloadError', e => {
  const last = Number(sessionStorage.getItem('sp-reload') ?? 0)
  if (Date.now() - last < 60e3) return
  e.preventDefault(); sessionStorage.setItem('sp-reload', String(Date.now())); location.reload()
})
