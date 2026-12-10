import type { SVGProps } from 'react'
const S = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p} />
)
export const IcHoy = (p: SVGProps<SVGSVGElement>) => <S {...p}><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" /></S>
export const IcAgenda = (p: SVGProps<SVGSVGElement>) => <S {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></S>
export const IcNosotros = (p: SVGProps<SVGSVGElement>) => <S {...p}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z" /></S>
export const IcVida = (p: SVGProps<SVGSVGElement>) => <S {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></S>
export const IcMas = (p: SVGProps<SVGSVGElement>) => <S {...p}><circle cx="5.5" cy="12" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /><circle cx="18.5" cy="12" r="1.4" fill="currentColor" /></S>
export const IcLock = (p: SVGProps<SVGSVGElement>) => <S {...p}><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></S>
export const IcBack = (p: SVGProps<SVGSVGElement>) => <S {...p}><path d="M15 5l-7 7 7 7" /></S>
