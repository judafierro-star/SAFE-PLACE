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
/** Lo que se arma con las diez letras. */
export const PALABRA = 'SOPLAVELAS'

// --- la palabra: 2 en su sitio, 1 en otro, 0 no está
export function puntua(clave: string, intento: string): number[] {
  const r = [...intento].map((c, i) => clave[i] === c ? 2 : 0), libres = [...clave].filter((_, i) => r[i] !== 2)
  return r.map((x, i) => { if (x) return x; const j = libres.indexOf(intento[i]); if (j < 0) return 0; libres.splice(j, 1); return 1 })
}

// --- la fila de regalos: deducir el orden con claves
export type Clave = { k: 'pegada' | 'antes' | 'lejos' | 'no' | 'dos'; a: number; b: number }
export const COSAS = ['roja', 'amarilla', 'verde', 'azul', 'morada', 'naranja']
export function cumple({ k, a, b }: Clave, o: number[]): boolean {
  const x = o.indexOf(a), y = o.indexOf(b)
  return k === 'no' ? x !== b : k === 'antes' ? x < y : k === 'pegada' ? Math.abs(x - y) === 1 : k === 'dos' ? Math.abs(x - y) === 2 : Math.abs(x - y) > 1
}
const PUESTO = ['de primera', 'de segunda', 'de tercera', 'de cuarta', 'de quinta', 'de sexta']
export const dice = ({ k, a, b }: Clave) => `La ${COSAS[a]} ${k === 'no' ? `no va ${PUESTO[b]}` : `${k === 'antes' ? 'va antes que' : k === 'pegada' ? 'va pegada a' : k === 'dos' ? 'tiene una sola caja entre ella y' : 'no va pegada a'} la ${COSAS[b]}`}`
export const ordenes = (n: number): number[][] => { const o: number[][] = [], f = (s: number[]) => { if (s.length === n) { o.push(s); return } for (let i = 0; i < n; i++) if (!s.includes(i)) f([...s, i]) }; f([]); return o }

// --- las luces en frascos: juntar cada color
export const CABEN = 4
export function vierte(f: number[][], a: number, b: number): number[][] | null {
  const x = f[a], y = f[b], c = x[x.length - 1]
  if (a === b || !x.length || y.length === CABEN || (y.length && y[y.length - 1] !== c)) return null
  let n = 0; while (n < CABEN - y.length && n < x.length && x[x.length - 1 - n] === c) n++
  return f.map((q, i) => i === a ? q.slice(0, q.length - n) : i === b ? [...q, ...Array<number>(n).fill(c)] : q)
}
export const listos = (f: number[][]) => f.every(q => !q.length || (q.length === CABEN && q.every(c => c === q[0])))
/** Movidas para terminar desde aquí, o null si ya no se puede. */
export function resuelveFrascos(f: number[][]): [number, number][] | null {
  const vis = new Set<string>()
  const ir = (g: number[][]): [number, number][] | null => {
    if (listos(g)) return []
    const k = g.map(q => q.join('')).sort().join('|'); if (vis.has(k) || vis.size > 40000) return null; vis.add(k)
    for (let a = 0; a < g.length; a++) for (let b = 0; b < g.length; b++) {
      if (!g[b].length && new Set(g[a]).size < 2) continue
      const h = vierte(g, a, b); if (!h) continue
      const r = ir(h); if (r) return [[a, b], ...r]
    }
    return null
  }
  return ir(f)
}
export function frascos(n: number, az = Math.random): number[][] {
  for (;;) {
    const c = mezcla(Array.from({ length: n * CABEN }, (_, i) => i / CABEN | 0), az)
    const f = [...Array.from({ length: n }, (_, i) => c.slice(i * CABEN, i * CABEN + CABEN)), [], []]
    if (f.every(q => new Set(q).size !== 1) && resuelveFrascos(f)) return f
  }
}

// --- el rompecabezas de 3x3 (0 es el hueco; armado: 1..8,0)
export const junto = (a: number, b: number) => Math.abs(a % 3 - b % 3) + Math.abs((a / 3 | 0) - (b / 3 | 0)) === 1
export const corre = (t: number[], i: number) => { const z = t.indexOf(0); if (!junto(i, z)) return t; const q = [...t];[q[i], q[z]] = [q[z], q[i]]; return q }
const lejos = (t: number[]) => t.reduce((s, v, i) => v ? s + Math.abs(i % 3 - (v - 1) % 3) + Math.abs((i / 3 | 0) - ((v - 1) / 3 | 0)) : s, 0)
/** Casillas que hay que tocar para armarlo por el camino más corto. */
export function arma(t0: number[]): number[] {
  const cam: number[] = []
  const ir = (t: number[], g: number, tope: number, prev: number): number => {
    const h = lejos(t); if (g + h > tope) return g + h; if (!h) return -1
    let min = Infinity; const z = t.indexOf(0)
    for (const i of [z - 3, z + 3, z - 1, z + 1]) {
      if (i < 0 || i > 8 || i === prev || !junto(i, z)) continue
      cam.push(i); const r = ir(corre(t, i), g + 1, tope, z); if (r < 0) return -1
      cam.pop(); min = Math.min(min, r)
    }
    return min
  }
  let tope = lejos(t0); while (tope >= 0 && tope < 40) { const r = ir(t0, 0, tope, -1); if (r < 0) break; tope = r }
  return cam
}

// --- un solo trazo: pasar por todas las casillas sin repetir
export const pegadas = (n: number, a: number, b: number) => Math.abs(a % n - b % n) + Math.abs((a / n | 0) - (b / n | 0)) === 1

// --- niveles fijos de los juegos nuevos
export const SECRETAS = [['BANJO', 'DISCO'], ['MORAT', 'NOCHE']]
const cl = (s: string): Clave[] => s.split(' ').map(x => ({ k: ({ a: 'antes', p: 'pegada', l: 'lejos', n: 'no', d: 'dos' } as const)[x[0] as 'a'], a: +x[1], b: +x[2] }))
export const FILAS = [{ sol: [4, 0, 2, 1, 3], c: cl('l23 p13 n02 a03 n32 a40') }, { sol: [3, 5, 4, 1, 0, 2], c: cl('a40 a34 n11 p02 d15 a02 l04') }]
export const ROMPE = [[2, 7, 0, 1, 6, 3, 5, 4, 8], [1, 2, 4, 8, 5, 3, 6, 7, 0], [0, 3, 1, 8, 4, 6, 5, 7, 2]]
/** Recorridos completos; las casillas que no están son macetas. */
export const TRAZOS: [number, number[]][] = [
  [5, [4, 3, 2, 1, 0, 5, 10, 15, 20, 21, 22, 23, 24, 19, 14, 9, 8, 7, 6, 11, 16, 17]],
  [6, [26, 32, 33, 34, 35, 29, 23, 17, 11, 5, 4, 3, 2, 1, 0, 6, 7, 8, 14, 13, 12, 18, 24, 25, 19, 20, 21, 27, 28, 22, 16]],
  [7, [21, 28, 35, 42, 43, 36, 29, 22, 15, 14, 7, 0, 1, 8, 9, 2, 3, 10, 17, 18, 11, 4, 5, 6, 13, 12, 19, 26, 27, 34, 33, 40, 41, 48, 47, 46, 39, 32, 25, 24, 31]],
]
