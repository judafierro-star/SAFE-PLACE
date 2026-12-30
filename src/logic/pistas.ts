/** Reglas de los cinco juegos de pistas (sin pantalla, para poder probarlas). */
export type Dir = 'u' | 'd' | 'l' | 'r'
const PASO: Record<Dir, [number, number]> = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }
export const DIRS = Object.keys(PASO) as Dir[]

/** El velero resbala hasta chocar con una roca (#) o el borde; si pasa por el faro (F) se queda ahí. */
export function desliza(m: string[], p: number, d: Dir): number {
  const w = m[0].length, [dx, dy] = PASO[d]
  let x = p % w, y = p / w | 0
  while (m[y][x] !== 'F') {
    const c = m[y + dy]?.[x + dx]
    if (!c || c === '#') break
    x += dx; y += dy
  }
  return y * w + x
}
export const busca = (m: string[], c: string) => m.join('').indexOf(c)
/** Camino más corto hasta el faro, o null si no hay. */
export function ruta(m: string[], de: number): Dir[] | null {
  const fin = busca(m, 'F'), vis = new Set([de])
  let cola: [number, Dir[]][] = [[de, []]]
  while (cola.length) {
    const sig: [number, Dir[]][] = []
    for (const [p, c] of cola) {
      if (p === fin) return c
      for (const d of DIRS) { const q = desliza(m, p, d); if (!vis.has(q)) { vis.add(q); sig.push([q, [...c, d]]) } }
    }
    cola = sig
  }
  return null
}

/** Candado: cuántos dígitos están en su puesto y cuántos están pero en otro. */
export function compara(clave: number[], intento: number[]): [number, number] {
  const bien = intento.filter((x, i) => clave[i] === x).length
  return [bien, intento.filter(x => clave.includes(x)).length - bien]
}

/** Casillas que cambian al tocar una ventana: ella y sus vecinas. */
export const vecinas = (n: number, i: number) => [i, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter(j => j >= 0 && j < n * n)
export const toca = (n: number, l: boolean[], i: number) => { const v = vecinas(n, i); return l.map((x, j) => v.includes(j) ? !x : x) }

export const mezcla = <T,>(a: T[], az = Math.random): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = az() * (i + 1) | 0;[b[i], b[j]] = [b[j], b[i]] } return b }
/** Número que le toca a cada letra de la frase. Es fijo para que no cambie si vuelve a entrar. */
export function cifra(frase: string): Record<string, number> {
  const l = [...new Set(frase.replace(/ /g, ''))].sort((a, b) => (a.charCodeAt(0) * 37) % 101 - (b.charCodeAt(0) * 37) % 101)
  return Object.fromEntries(l.map((c, i) => [c, i + 1]))
}

export const CIFRADAS = [{ t: 'NO PREGUNTES TANTO', da: 'E' }, { t: 'HAY GENTE GUARDANDO UN SECRETO', da: 'EN' }]
/** Mapas con el camino más corto en 9, 11 y 14 movidas. V: velero, F: faro, #: roca. */
export const RUTAS = [
  ['#......', '...#...', '#....#.', '......#', 'F#.....', '#......', '#V#....'],
  ['...V#...', '...#...#', '..##....', '.....#..', '.##...#.', '.#.F....', '...#....', '.....#..'],
  ['..#..##..', '..###....', '..F......', '.........', '#........', '..#..#..#', '.##.#.#..', '..#...#..', '.....#..V'],
]
/** Lo que salga al ordenar las cinco letras. */
export const PALABRA = 'VELAS'
export const CASI: Record<string, string> = { VALES: 'También hay, pero esa es otra sorpresa', SELVA: 'Tan lejos no vamos', SALVE: 'Amén, pero no es', LAVES: 'Los platos, después', VALSE: 'Eso era a los 15' }
