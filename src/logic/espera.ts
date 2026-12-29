/** Cuenta regresiva de un solo día. No dice qué es: el repositorio es público. */
export const FIN = Date.UTC(2026, 11, 31, 5)
export const DIA = 24 * 3600e3
export const enEspera = (now: number) => now >= FIN - DIA && now < FIN
/** Segundos que faltan. En vista previa se repite cada 24 horas, para poder verla antes. */
export const faltan = (now: number, previa = false) => Math.ceil((previa ? (((FIN - now) % DIA) + DIA) % DIA : Math.max(0, FIN - now)) / 1000)
/** Un bombillo por cada hora que ya pasó. */
export const encendidos = (seg: number) => Math.min(23, Math.max(0, 24 - Math.ceil(seg / 3600)))
const HORAS: [number, string][] = [[1, 'Ya casi. No te vayas'], [3, 'Falta muy poquito. No te duermas'], [6, 'Esta noche no te acuestes temprano'], [11, 'Va por la mitad del día y sigue en camino'], [17, 'Hoy no es un día cualquiera']]
export const titulo = (seg: number) => HORAS.find(([h]) => seg <= h * 3600)?.[1] ?? 'Algo muy importante viene en camino'
export const partes = (seg: number) => [Math.floor(seg / 3600), Math.floor(seg / 60) % 60, seg % 60].map(n => String(n).padStart(2, '0'))
export const NO = ['Todavía no', 'No, tampoco así', 'No preguntes, nadie te va a decir', 'Que no', 'Pero sí, es para ti', 'Es importante. Muy importante', 'Guarda la noche', 'Bueno, tócalo otra vez si quieres', 'Está bien cerrado, ya lo revisamos']
