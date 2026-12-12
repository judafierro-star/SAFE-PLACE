import { toast } from './kit'

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const COLORS = ['#F25C8B', '#F6C026', '#34C759', '#007AFF', '#AF52DE', '#FF9500']

/** Lluvia de confeti. No hace nada si el usuario prefiere menos movimiento. */
export function confetti(n = 60) {
  if (reduced() || typeof document === 'undefined') return
  const box = document.createElement('div')
  box.className = 'confetti-box'; box.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i')
    p.style.cssText = `left:${Math.random() * 100}%;background:${COLORS[i % COLORS.length]};animation-delay:${Math.random() * 0.5}s;animation-duration:${1.6 + Math.random() * 1.4}s;--dx:${(Math.random() - 0.5) * 160}px`
    box.appendChild(p)
  }
  document.body.appendChild(box)
  setTimeout(() => box.remove(), 3600)
}

export function celebrate(msg: string) { confetti(); toast(msg) }

const CK = 'sp-celebrated-goals'
const seen = (): string[] => { try { return JSON.parse(localStorage.getItem(CK) || '[]') } catch { return [] } }

/** Celebra la meta de ahorro una sola vez. Devuelve true si celebró. */
export function celebrateGoalOnce(id: string) {
  const s = seen()
  if (s.includes(id)) return false
  try { localStorage.setItem(CK, JSON.stringify([...s, id])) } catch { /* sin espacio */ }
  celebrate('¡Lograste tu meta de ahorro! 🐷')
  return true
}
/** Marca como ya celebrada una meta (p. ej. si ya estaba completa antes). */
export function markGoalSeen(id: string) {
  const s = seen(); if (!s.includes(id)) try { localStorage.setItem(CK, JSON.stringify([...s, id])) } catch { /* */ }
}
