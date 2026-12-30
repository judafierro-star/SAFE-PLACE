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
/** Pistas del día, cada una es un juego por niveles que al ganarse entrega una frase y una letra. `s`: segundos que faltan cuando se abre. Sin nombres ni detalles: el repositorio es público. */
export type Juego = { s: number; h: string; tipo: 'cifra' | 'luces' | 'velero' | 'candado' | 'casa'; n: string; regla: string; t: string; letra: string }
export const PISTAS: Juego[] = [
  { s: 16 * 3600, h: '8 a. m.', tipo: 'cifra', n: 'El mensaje cifrado', regla: 'Cada número es siempre la misma letra. Toca una casilla y luego su letra', t: 'Hay gente guardando un secreto. Y son bastantes', letra: 'S' },
  { s: 12 * 3600, h: '12 m.', tipo: 'luces', n: 'La memoria', regla: 'Mira en qué orden se prenden y repítelo', t: 'Alguien cercano lleva semanas disimulando. Le sale pésimo', letra: 'E' },
  { s: 8 * 3600, h: '4 p. m.', tipo: 'velero', n: 'El velero sin freno', regla: 'Resbala hasta chocar con una roca o la orilla. Llévalo al faro', t: 'Esta noche te subes a algo que no es un carro ni un avión', letra: 'L' },
  { s: 5 * 3600, h: '7 p. m.', tipo: 'candado', n: 'El candado', regla: 'Descubre la clave. Los dígitos no se repiten', t: 'Hay otra clave, de seis números. Tú estabas ahí', letra: 'V' },
  { s: 2.25 * 3600, h: '9:45 p. m.', tipo: 'casa', n: 'Apaga la casa', regla: 'Cada ventana cambia también las de al lado. Deja todo a oscuras', t: 'No te duermas. A las doce abre la app', letra: 'A' },
]
/** Cuántos papelitos ya se pueden abrir. */
export const abiertas = (seg: number) => PISTAS.filter(p => seg <= p.s).length
