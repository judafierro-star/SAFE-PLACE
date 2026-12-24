/** Silbido de cohete. La explosión no suena nunca, a propósito. */
let ctx: AudioContext | null = null, on = true
export const suena = () => on
export function setSuena(v: boolean) { on = v; if (v) despertar() }
/** El navegador solo deja sonar después de un toque. */
export function despertar() { try { ctx ??= new AudioContext(); void ctx.resume() } catch { /* sin audio */ } }
export function silbido() {
  if (!on || !ctx || ctx.state !== 'running' || document.hidden) return
  const t = ctx.currentTime, o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(), g = ctx.createGain(), k = 0.85 + Math.random() * 0.3
  o.type = 'sine'; o.frequency.setValueAtTime(620 * k, t); o.frequency.exponentialRampToValueAtTime(2300 * k, t + 1)
  v.frequency.value = 17; vg.gain.value = 26; v.connect(vg).connect(o.frequency)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 0.12); g.gain.linearRampToValueAtTime(0.03, t + 0.7); g.gain.linearRampToValueAtTime(0, t + 1)
  o.connect(g).connect(ctx.destination); o.start(t); v.start(t); o.stop(t + 1.05); v.stop(t + 1.05)
}
