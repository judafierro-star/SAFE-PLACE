import { registerSW } from 'virtual:pwa-register'

// Busca versiones nuevas al abrir, al volver a la app y cada 30 minutos; se recarga sola.
const update = registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return
    const check = () => reg.update().catch(() => {})
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
    setInterval(check, 30 * 60 * 1000)
  },
  onNeedRefresh() { update(true) },
})
