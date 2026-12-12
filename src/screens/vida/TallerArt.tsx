import type { ReactElement } from 'react'
/** Dibujos decorativos de manualidades (aria-hidden por el contenedor). */
const A = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const ART: Record<string, ReactElement> = {
  spool: <g {...A}><rect x="14" y="6" width="28" height="6" rx="2" /><rect x="14" y="44" width="28" height="6" rx="2" /><rect x="18" y="12" width="20" height="32" fill="#F25C8B33" /><path d="M18 20l20 4M18 28l20 4M18 36l20 4" /><path d="M38 40c8 4 10 8 16 6" /></g>,
  hoop: <g {...A}><circle cx="28" cy="28" r="20" /><circle cx="28" cy="28" r="16" strokeDasharray="2 3" /><rect x="24" y="2" width="8" height="6" rx="1" /><path d="M20 30c4-8 8-8 8 0s4 8 8 0" stroke="#F25C8B" /></g>,
  palette: <g {...A}><path d="M28 6C14 6 5 16 5 28s9 22 19 22c5 0 5-5 2-8s-1-7 4-7h8c8 0 13-4 13-10C51 14 41 6 28 6z" fill="#F6C02633" /><circle cx="17" cy="24" r="3" fill="#F25C8B" /><circle cx="27" cy="16" r="3" fill="#7B5CD6" /><circle cx="39" cy="19" r="3" fill="#52B788" /></g>,
  jar: <g {...A}><rect x="14" y="4" width="28" height="8" rx="2" /><path d="M16 12v34a6 6 0 006 6h12a6 6 0 006-6V12" /><path d="M22 38l-2-24M28 38V10M34 38l3-22" stroke="#7B5CD6" /></g>,
  gun: <g {...A}><path d="M8 20h30a8 8 0 018 8v2H22l-4 14h-8l2-14H8z" fill="#F6C02633" /><path d="M46 30l4 10" /><circle cx="52" cy="44" r="3" fill="#F25C8B" /></g>,
  bow: <g {...A}><path d="M28 28C14 14 6 18 8 28s14 6 20 0zM28 28c14-14 22-10 20 0s-14 6-20 0z" fill="#F25C8B33" /><circle cx="28" cy="28" r="4" fill="#F25C8B" /><path d="M26 32l-6 16M30 32l6 16" /></g>,
  washi: <g {...A}><circle cx="28" cy="28" r="20" fill="#7B5CD622" /><circle cx="28" cy="28" r="7" /><path d="M10 40l-6 6 12-2" stroke="#F6C026" /></g>,
}
export function TallerArt({ only }: { only?: string }) {
  const keys = only ? [only] : ['spool', 'hoop', 'palette', 'jar', 'gun', 'bow', 'washi']
  return <>{keys.map(k => <svg key={k} viewBox="0 0 56 56" width={only ? 64 : 44} height={only ? 64 : 44} aria-hidden="true" focusable="false">{ART[k]}</svg>)}</>
}
