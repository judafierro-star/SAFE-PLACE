/** Fechas locales en formato YYYY-MM-DD (la app se usa en Colombia, hora del dispositivo). */
export const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parse = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
export const today = () => key(new Date())
export const addDays = (k: string, n: number) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d) }
/** 0 = lunes … 6 = domingo */
export const weekday = (k: string) => (parse(k).getDay() + 6) % 7
export const mondayOf = (k: string) => addDays(k, -weekday(k))
export const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
export const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const fmt = (k: string, o: Intl.DateTimeFormatOptions) => parse(k).toLocaleDateString('es-CO', o)
