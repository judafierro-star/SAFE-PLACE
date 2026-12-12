/** Alcancía: el cerdito se llena de rosa de abajo hacia arriba según `pct` (0 a 100). */
export function PigBank({ pct, size = 120 }: { pct: number; size?: number }) {
  const p = Math.max(0, Math.min(100, pct))
  const top = 100 - p * 0.72 - 14 // el cuerpo ocupa de y=28 a y=98 aprox.
  const K = '#C2456F'
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`Alcancía llena al ${Math.round(p)}%`} className="pigbank">
      <defs><clipPath id="pigclip"><ellipse cx="50" cy="62" rx="36" ry="30" /></clipPath></defs>
      <circle cx="50" cy="10" r="8" fill="#F6C026" stroke={K} strokeWidth="2" /><text x="50" y="14" textAnchor="middle" fontSize="11" fontWeight="700" fill="#8A5A00">$</text>
      <path d="M86 58q12-2 8-12q-4-6-9 0" fill="none" stroke={K} strokeWidth="3" strokeLinecap="round" />
      <path d="M26 36Q18 20 36 24Q40 28 40 36z" fill="#F58DB8" stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M74 36Q82 20 64 24Q60 28 60 36z" fill="#F58DB8" stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="30" y="86" width="12" height="10" rx="5" fill="#F58DB8" stroke={K} strokeWidth="2" />
      <rect x="58" y="86" width="12" height="10" rx="5" fill="#F58DB8" stroke={K} strokeWidth="2" />
      <ellipse cx="50" cy="62" rx="36" ry="30" fill="#FFE9F1" />
      <g clipPath="url(#pigclip)"><rect x="10" y={top + 14} width="80" height="80" fill="#F9A8C9" style={{ transition: 'y .6s' }} /></g>
      <ellipse cx="50" cy="62" rx="36" ry="30" fill="none" stroke={K} strokeWidth="2.4" />
      <rect x="40" y="34" width="20" height="4" rx="2" fill={K} />
      <circle cx="36" cy="56" r="3.4" fill={K} /><circle cx="64" cy="56" r="3.4" fill={K} />
      <ellipse cx="50" cy="70" rx="12" ry="8" fill="#F58DB8" stroke={K} strokeWidth="2.2" />
      <ellipse cx="45.5" cy="70" rx="2" ry="3" fill={K} /><ellipse cx="54.5" cy="70" rx="2" ry="3" fill={K} />
    </svg>
  )
}
