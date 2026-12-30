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
export type Juego = { s: number; h: string; tipo: 'cifra' | 'luces' | 'velero' | 'candado' | 'casa' | 'palabra' | 'trazo' | 'frascos' | 'fila' | 'rompe'; n: string; regla: string; t: string; letra: string; /** Lo que dice la notificación. */ av: string; ti?: string }
export const PISTAS: Juego[] = [
  { s: 24 * 3600, h: '12 a. m.', tipo: 'cifra', n: 'El mensaje cifrado', regla: 'Cada número es siempre la misma letra. Toca una casilla y luego su letra', t: 'Hay gente guardando un secreto. Y son bastantes', letra: 'S', ti: '🎁 Te llegó una caja', av: 'Todavía no se abre, pero ya trae el primer juego' },
  { s: 14.5 * 3600, h: '9:30 a. m.', tipo: 'palabra', n: 'La palabra oculta', regla: 'Adivínala en seis intentos', t: 'Si hoy alguien se ríe solo, ya sabes por qué', letra: 'A', av: 'Hay otra pista. Esta se gana letra por letra' },
  { s: 13 * 3600, h: '11 a. m.', tipo: 'luces', n: 'La memoria', regla: 'Mira en qué orden se prenden y repítelo', t: 'Alguien cercano lleva semanas disimulando. Le sale pésimo', letra: 'E', av: 'Tercera pista. A ver qué tal esa memoria' },
  { s: 11.5 * 3600, h: '12:30 p. m.', tipo: 'trazo', n: 'Sin levantar el dedo', regla: 'Pasa por todas las casillas una sola vez, esquivando las macetas', t: 'Alguien ladró y casi lo daña todo', letra: 'L', av: 'Nueva pista. Se juega sin levantar el dedo' },
  { s: 10 * 3600, h: '2 p. m.', tipo: 'velero', n: 'El velero sin freno', regla: 'Resbala hasta chocar con una roca o la orilla. Llévalo al faro', t: 'Esta noche te subes a algo que no es un carro ni un avión', letra: 'V', av: 'Ya abrió la quinta. Vas por la mitad' },
  { s: 8.5 * 3600, h: '3:30 p. m.', tipo: 'frascos', n: 'Cada color en su frasco', regla: 'Toca un frasco y luego otro para pasar las luces', t: 'Vas a necesitar un dedo, audífonos y tal vez pañuelos', letra: 'O', av: 'Otra pista. Hay un reguero de colores por ordenar' },
  { s: 7 * 3600, h: '5 p. m.', tipo: 'fila', n: 'La fila de regalos', regla: 'Ponlos en orden para que se cumplan todas las claves', t: 'No todo lo que viene se puede envolver', letra: 'P', av: 'Séptima pista. Aquí toca pensar, sin afán' },
  { s: 5.5 * 3600, h: '6:30 p. m.', tipo: 'rompe', n: 'El rompecabezas', regla: 'Desliza las piezas hasta armar el dibujo', t: 'Pon a cargar el celular. En serio', letra: 'A', av: 'Nueva pista. Está en pedacitos, tú la armas' },
  { s: 4 * 3600, h: '8 p. m.', tipo: 'candado', n: 'El candado', regla: 'Descubre la clave. Los dígitos no se repiten', t: 'Hay otra clave, de seis números. Tú estabas ahí', letra: 'L', av: 'Penúltima pista, y tiene candado' },
  { s: 2.25 * 3600, h: '9:45 p. m.', tipo: 'casa', n: 'Apaga la casa', regla: 'Cada ventana cambia también las de al lado. Deja todo a oscuras', t: 'No te duermas. A las doce abre la app', letra: 'S', av: 'La última pista. Después de esta, solo falta la medianoche' },
]
/** Cuántos papelitos ya se pueden abrir. */
export const abiertas = (seg: number) => PISTAS.filter(p => seg <= p.s).length
/** La pista que toca avisar ahora: la última que abrió, si fue hace menos de hora y media. */
export function porAvisar(now: number): { i: number; ti: string; av: string } | null {
  const i = PISTAS.findLastIndex(p => FIN - p.s * 1000 <= now)
  return i >= 0 && now < FIN && now - (FIN - PISTAS[i].s * 1000) < 80 * 60e3 ? { i, ti: PISTAS[i].ti ?? '🎁 Se abrió una pista', av: PISTAS[i].av } : null
}
