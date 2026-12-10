import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/base.css'
import './styles/themes.css'
import App from './App'
import './pwa'
import { initSync } from './firebase/sync'
initSync()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
