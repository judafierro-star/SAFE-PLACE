import { useEffect, useState } from 'react'

export const vibra = (n: number | number[]) => { navigator.vibrate?.(n) }
export interface P { nv: number; sigue: () => void }
const ESPERA = 40
/** Ayuda que se recarga: así es difícil, pero nadie se queda trancado. */
export function Ayuda({ da }: { da: () => void }) {
  const [s, setS] = useState(ESPERA)
  useEffect(() => { if (s <= 0) return; const id = setTimeout(() => setS(s - 1), 1000); return () => clearTimeout(id) }, [s])
  return <button disabled={s > 0} onClick={() => { da(); setS(ESPERA) }}>{s > 0 ? `Ayuda en ${s} s` : 'Dame una ayuda'}</button>
}
