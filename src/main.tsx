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
import { initSync } from './firebase/sync'
initSync()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
