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
export type Juego = { s: number; h: string; tipo: 'cifra' | 'luces' | 'velero' | 'candado' | 'casa' | 'palabra' | 'trazo' | 'frascos' | 'fila' | 'rompe'; n: string; regla: string; t: string; letra: string }
export const PISTAS: Juego[] = [
  { s: 16 * 3600, h: '8 a. m.', tipo: 'cifra', n: 'El mensaje cifrado', regla: 'Cada número es siempre la misma letra. Toca una casilla y luego su letra', t: 'Hay gente guardando un secreto. Y son bastantes', letra: 'S' },
  { s: 14.5 * 3600, h: '9:30 a. m.', tipo: 'palabra', n: 'La palabra oculta', regla: 'Adivínala en seis intentos', t: 'Si hoy alguien se ríe solo, ya sabes por qué', letra: 'A' },
  { s: 13 * 3600, h: '11 a. m.', tipo: 'luces', n: 'La memoria', regla: 'Mira en qué orden se prenden y repítelo', t: 'Alguien cercano lleva semanas disimulando. Le sale pésimo', letra: 'E' },
  { s: 11.5 * 3600, h: '12:30 p. m.', tipo: 'trazo', n: 'Sin levantar el dedo', regla: 'Pasa por todas las casillas una sola vez, esquivando las macetas', t: 'Alguien ladró y casi lo daña todo', letra: 'L' },
  { s: 10 * 3600, h: '2 p. m.', tipo: 'velero', n: 'El velero sin freno', regla: 'Resbala hasta chocar con una roca o la orilla. Llévalo al faro', t: 'Esta noche te subes a algo que no es un carro ni un avión', letra: 'V' },
  { s: 8.5 * 3600, h: '3:30 p. m.', tipo: 'frascos', n: 'Cada color en su frasco', regla: 'Toca un frasco y luego otro para pasar las luces', t: 'Vas a necesitar un dedo, audífonos y tal vez pañuelos', letra: 'O' },
  { s: 7 * 3600, h: '5 p. m.', tipo: 'fila', n: 'La fila de regalos', regla: 'Ponlos en orden para que se cumplan todas las claves', t: 'No todo lo que viene se puede envolver', letra: 'P' },
  { s: 5.5 * 3600, h: '6:30 p. m.', tipo: 'rompe', n: 'El rompecabezas', regla: 'Desliza las piezas hasta armar el dibujo', t: 'Pon a cargar el celular. En serio', letra: 'A' },
  { s: 4 * 3600, h: '8 p. m.', tipo: 'candado', n: 'El candado', regla: 'Descubre la clave. Los dígitos no se repiten', t: 'Hay otra clave, de seis números. Tú estabas ahí', letra: 'L' },
  { s: 2.25 * 3600, h: '9:45 p. m.', tipo: 'casa', n: 'Apaga la casa', regla: 'Cada ventana cambia también las de al lado. Deja todo a oscuras', t: 'No te duermas. A las doce abre la app', letra: 'S' },
]
/** Cuántos papelitos ya se pueden abrir. */
export const abiertas = (seg: number) => PISTAS.filter(p => seg <= p.s).length
