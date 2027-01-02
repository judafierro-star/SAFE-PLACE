import type { Base, Person } from '../data/types'

/** Las tres listas que reúne «Pendientes». El nombre es el mismo que guarda `settings.hide`. */
export const SECCIONES = ['Trabajo', 'Iglesia', 'Proyectos'] as const
export type Seccion = typeof SECCIONES[number]

export const seccionesVisibles = (ocultas: string[] = []) => SECCIONES.filter(s => !ocultas.includes(s))

/** La casilla no sale si está oculta «Pendientes» o si lo están las tres. */
export const pendientesApagada = (ocultas: string[] = []) => ocultas.includes('Pendientes') || !seccionesVisibles(ocultas).length

/** Quita de lo oculto las tres secciones de antes y «Pendientes». */
export const mostrarTodoPendientes = (ocultas: string[]) => ocultas.filter(x => x !== 'Pendientes' && !(SECCIONES as readonly string[]).includes(x))

/** El interruptor de «Pendientes» en Maestro: encender muestra todo; apagar oculta la casilla. */
export const cambiarPendientes = (ocultas: string[]) =>
  pendientesApagada(ocultas) ? mostrarTodoPendientes(ocultas) : [...ocultas, 'Pendientes']

type Tarea = Base & { area: string; due?: string; done?: boolean }
type Proyecto = Base & { due?: string; status?: string }
export type Pendiente<T, P> = { seccion: 'Trabajo' | 'Iglesia'; item: T } | { seccion: 'Proyectos'; item: P }

/**
 * Lo que `viewer` ve sin terminar de `owner` en las secciones dadas:
 * primero lo vencido y lo más próximo; lo que no tiene fecha, al final.
 */
export function pendientesTodo<T extends Tarea, P extends Proyecto>(
  o: { tasks: T[]; projects: P[]; owner: Person; viewer: Person; secciones: readonly Seccion[] },
): Pendiente<T, P>[] {
  const ve = (i: Base) => i.by === o.owner && (o.owner === o.viewer || i.vis !== 'privado')
  const out: Pendiente<T, P>[] = []
  for (const s of o.secciones) {
    if (s === 'Proyectos') for (const p of o.projects) { if (ve(p) && p.status !== 'Terminado') out.push({ seccion: s, item: p }) }
    else for (const t of o.tasks) { if (ve(t) && t.area === s && !t.done) out.push({ seccion: s, item: t }) }
  }
  const fecha = (x: Pendiente<T, P>) => x.item.due || '9999'
  return out.sort((a, b) => fecha(a).localeCompare(fecha(b)) || b.item.ts - a.item.ts)
}
