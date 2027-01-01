export type Fila = { activos: number; haciendo: string; explica: string; detalle: string; terminados: number; listas: number; total: number; sigue: string; minutos: number }
export type Filas = { opus: Fila; sonnet: Fila; haiku: Fila }
export type Tarea = { id: string; texto: string; haciendo: string; explica: string; estado: 'pendiente' | 'en curso' | 'lista'; agente: string }

declare module 'claude-code' {
  interface PluginState {
    'casilla-modelos': { filas: Shaped<Filas>; tareas: Shaped<Tarea[]>; oculta: boolean }
  }
}
