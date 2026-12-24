/** Girasol que gana un pétalo por casilla abierta. */
export function Flor({ petals, open }: { petals: boolean[]; open: boolean }) {
  const n = petals.length || 1, w = Math.min(20, 250 / n)
  return (
    <svg viewBox="-110 -110 220 220" aria-hidden>
      {petals.map((on, i) => (
        <g key={i} transform={`rotate(${(360 / n) * i})`}>
          <path className={'rg-p' + (on ? ' on' : '')} d={`M0 -40C${-w} -58 ${-w * 0.9} -88 0 -106C${w * 0.9} -88 ${w} -58 0 -40Z`} />
        </g>
      ))}
      <circle r="44" fill="#6B3F1D" stroke="#2A1763" strokeWidth="2.5" />
      {Array.from({ length: 60 }, (_, i) => { const r = 4.9 * Math.sqrt(i + 0.5), a = i * 2.39996; return <circle key={i} cx={r * Math.cos(a)} cy={r * Math.sin(a)} r="1.7" fill={open ? '#FFD75E' : '#A8703C'} /> })}
      {open && <text textAnchor="middle" dominantBaseline="central" fontSize="38">💜</text>}
    </svg>
  )
}
