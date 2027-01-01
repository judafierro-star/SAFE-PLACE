/**
 * Puerta de Nuestra ruta para Claude. GET: lo pendiente. POST: las respuestas.
 * Solo toca docs/ruta. Pide una clave que la app crea y de la que aquí solo se guarda la huella (docs/rutaclave).
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import type { Firestore } from 'firebase-admin/firestore'

const DIA = 864e5
const txt = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '')
const num = (v: unknown, a: number, b: number) => (v !== null && v !== '' && Number.isFinite(+(v as number)) ? Math.min(b, Math.max(a, +(v as number))) : undefined)
const url = (v: unknown) => (/^https:\/\/[^\s"'<>]+$/.test(String(v ?? '')) ? String(v).slice(0, 300) : '')
const id = (v: unknown) => (/^[\w:-]{1,40}$/.test(String(v ?? '')) && !/^__/.test(String(v)) ? String(v) : '')
const lista = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : [])
const horas = (v: unknown) => lista(v, 10).map((x: any) => ({ dias: txt(x?.dias, 7).replace(/[^0-6]/g, ''), desde: txt(x?.desde, 5), hasta: txt(x?.hasta, 5) })).filter(x => x.dias && /^\d\d?:\d\d$/.test(x.desde) && /^\d\d?:\d\d$/.test(x.hasta))
const limpio = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)))

/** Deja solo los campos conocidos de un lugar, con límites. */
export const lugar = (v: any) => limpio({
  nombre: txt(v?.nombre, 70), ciudad: txt(v?.ciudad, 40), pais: txt(v?.pais, 40), lat: num(v?.lat, 30, 71), lng: num(v?.lng, -25, 42),
  como_llegar: txt(v?.como_llegar, 120), que: txt(v?.que, 300), precio: num(v?.precio, 0, 5000), precio_nota: txt(v?.precio_nota, 200), precio_estudiante: num(v?.precio_estudiante, 0, 5000),
  duracion_min: num(v?.duracion_min, 15, 600), abre: horas(v?.abre), gratis: horas(v?.gratis), mejor_hora: txt(v?.mejor_hora, 5), aire_libre: typeof v?.aire_libre === 'boolean' ? v.aire_libre : undefined,
  reservar: txt(v?.reservar, 60), tipo: txt(v?.tipo, 12), pasos: lista(v?.pasos, 5).map(x => txt(x, 300)).filter(Boolean), consejo: txt(v?.consejo, 300), web: url(v?.web), fuentes: lista(v?.fuentes, 4).map(url).filter(Boolean),
  ciudad_desde_madrid: v?.ciudad_desde_madrid ? limpio({ ida_y_vuelta_eur: num(v.ciudad_desde_madrid.ida_y_vuelta_eur, 5, 900), tiempo: txt(v.ciudad_desde_madrid.tiempo, 60), noches: num(v.ciudad_desde_madrid.noches, 1, 5), grados_agosto: num(v.ciudad_desde_madrid.grados_agosto, 8, 42) }) : undefined,
})

export function pendiente(v: any, ahora: number) {
  const pe = Object.entries(v.pe ?? {}) as [string, any][], ac = v.ac ?? {}
  const visto = (p: string) => { try { return JSON.parse(ac[p]).ts ?? 0 } catch { return 0 } }
  const st = (Object.values(v.st ?? {}) as any[]).filter(x => x?.p)
  return {
    viaje: { salida: v.ini ?? 'de prueba', noches: v.noc ?? 45, nivel: ['económico', 'intermedio', 'darse gusto'][v.niv ?? 0] },
    pedidos: pe.filter(([, x]) => x?.q && !x.r).sort((a, b) => a[1].ts - b[1].ts).slice(0, 12).map(([i, x]) => ({ id: i, texto: txt(x.q, 1800) })),
    revisar: [...new Map(st.filter(x => ahora - visto(x.p) > 30 * DIA).map(x => [x.p, { id: x.p, nombre: txt(x.n, 80) || x.p, dia: x.d }])).values()].slice(0, 6),
    paradas: st.slice(0, 120).map(x => ({ id: x.p, nombre: txt(x.n, 80) || x.p, dia: x.d, noches: x.no })),
  }
}

/** Arma lo que se guarda. Solo contesta pedidos que existen y solo actualiza lugares que están en la ruta. */
export function respuesta(v: any, b: any, ahora: number) {
  const pe: Record<string, any> = {}, ac: Record<string, string> = {}, enRuta = new Set((Object.values(v.st ?? {}) as any[]).map(x => x?.p))
  for (const r of lista(b?.respuestas, 12)) {
    const i = id(r?.id); if (!i || !v.pe?.[i]?.q) continue
    const lugares = lista(r.lugares, 4).map(lugar).filter((x: any) => x.nombre && x.lat !== undefined && x.lng !== undefined)
    const texto = txt(r.texto, 900); if (!texto && !lugares.length) continue
    pe[i] = { r: JSON.stringify({ texto, lugares, fuentes: lista(r.fuentes, 4).map(url).filter(Boolean), ts: ahora }) }
  }
  for (const r of lista(b?.actualiza, 12)) { const i = id(r?.id); if (i && enRuta.has(i)) ac[i] = JSON.stringify({ ...lugar(r), ts: ahora }) }
  const n = Object.keys(pe).length
  return { n, a: Object.keys(ac).length, v: { rv: ahora, ...(n ? { pe, avr: { respuesta: { t: ahora + 60e3, ti: 'Claude les contestó', tx: n === 1 ? 'Hay una respuesta en Nuestra ruta' : `Hay ${n} respuestas en Nuestra ruta` } } } : {}), ...(Object.keys(ac).length ? { ac } : {}) } }
}

export const huella = (s: string) => createHash('sha256').update(s).digest('hex')
const igual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export async function atiende(db: Firestore, req: { method: string; get: (h: string) => string | undefined; body: any }, ahora = Date.now()): Promise<[number, unknown]> {
  const t = /^Bearer ([\w-]{40,80})$/.exec(req.get('authorization') ?? '')?.[1]
  if (!t) return [401, { error: 'falta la clave' }]
  const h = (await db.doc('docs/rutaclave').get()).data()?.h
  if (typeof h !== 'string' || !igual(h, huella(t))) return [401, { error: 'clave equivocada' }]
  const ref = db.doc('docs/ruta'), v = (await ref.get()).data()?.v ?? {}
  if (req.method === 'GET') return [200, pendiente(v, ahora)]
  if (req.method !== 'POST') return [405, { error: 'método' }]
  const r = respuesta(v, req.body, ahora)
  await ref.set({ v: r.v }, { merge: true })
  return [200, { contestados: r.n, actualizados: r.a }]
}
