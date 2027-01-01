import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Fila, Filas, Tarea } from '../types'

const vacia: Fila = { activos: 0, haciendo: '', explica: '', detalle: '', terminados: 0, listas: 0, total: 0, sigue: '', minutos: 0 }
const inicial: Filas = { opus: vacia, sonnet: vacia, haiku: vacia }
const filas = atom({ plugin: 'casilla-modelos', key: 'filas' } as const, inicial, { shape: 'filas-4' })
const tareas = atom({ plugin: 'casilla-modelos', key: 'tareas' } as const, [], { shape: 'tareas-3' })
const oculta = atom({ plugin: 'casilla-modelos', key: 'oculta' } as const, false)

const MODELOS = [
  { id: 'opus', nombre: 'Opus', papel: 'dirige y revisa', color: '#E8750A', tonos: ['#E8750A', '#D0731F', '#B87034', '#9F6E4A', '#876B5F'] },
  { id: 'sonnet', nombre: 'Sonnet', papel: 'construye', color: '#2F7DE1', tonos: ['#2F7DE1', '#4279C9', '#5575B0', '#687198', '#7B6E80'] },
  { id: 'haiku', nombre: 'Haiku', papel: 'busca y ordena', color: '#2E9E4F', tonos: ['#2E9E4F', '#419355', '#54885B', '#677D61', '#7A7267'] },
] as const

const PRINCIPAL = 'principal'

const corta = (t: string, n = 60) => {
  const linea = t.replace(/\s+/g, ' ').trim()
  return linea.length > n ? `${linea.slice(0, n - 1)}…` : linea
}

const ZONAS: Record<string, string> = {
  habits: 'Hábitos', mood: 'Ánimo', vida: 'Mi vida', firebase: 'la nube', logic: 'las reglas de la app', lib: 'las reglas de la app', data: 'los datos', auth: 'la entrada', ui: 'piezas de pantalla', components: 'piezas de pantalla', styles: 'el diseño',
  dias: 'Días libres', disenos: 'Diseños', 'gift-cards': 'Gift cards', 'mi-cuenta': 'Mi cuenta', asistencia: 'Asistencia (QR)', escanear: 'Escanear QR',
}

// «…/src/screens/habits/Habitos.tsx» → «Hábitos (Habitos.tsx)». Sirve para cualquier app.
function lugar(v: unknown): string {
  if (typeof v !== 'string') return 'un archivo'
  const nombre = v.split('/').pop() ?? v
  if (nombre === 'firestore.rules') return 'los permisos (firestore.rules)'
  if (/\/public\/ruta\//.test(v)) return `Nuestra ruta (${nombre})`
  if (/\/(?:tests?|e2e)\//.test(v) || /\.test\./.test(nombre)) return `las pruebas (${nombre})`
  if (/\/docs\//.test(v)) return `los documentos del proyecto (${nombre})`
  if (/\/functions\//.test(v)) return `las funciones de la nube (${nombre})`
  const zona = /\/src\/(?:screens\/|pages\/|app\/(?:(?:admin|api)\/)?)?([^/]+)\//.exec(v)?.[1]
  if (zona && !['screens', 'pages', 'app'].includes(zona)) return `${ZONAS[zona] ?? zona.charAt(0).toUpperCase() + zona.slice(1)} (${nombre})`
  return nombre
}

// Lo que se está haciendo en este momento, en palabras sencillas.
function accion(tool: string, e: Record<string, unknown>): string {
  if (tool === 'Read') return `Leyendo ${lugar(e.file_path)}`
  if (tool === 'Edit' || tool === 'Write') return `Escribiendo en ${lugar(e.file_path)}`
  if (tool === 'Grep' || tool === 'Glob') return 'Buscando en los archivos'
  if (tool === 'Bash') return typeof e.description === 'string' ? corta(e.description, 110) : 'Ejecutando un comando'
  if (tool === 'Agent') return typeof e.description === 'string' ? `Encargando: ${corta(e.description, 110)}` : 'Repartiendo trabajo'
  if (tool === 'WebSearch' || tool === 'WebFetch') return 'Consultando en internet'
  return ''
}

let principalTrabaja = false
let principalDesde = 0
let sinPulso = false
let pedido = ''
let reloj: { cancel: () => void } | undefined
const ahora: Record<string, string> = {}

async function refrescar($: EngineInterface) {
  const agentes = await $.agent.list()
  const principal = await $.session.model()
  const lista = await read($, tareas)
  const hora = await $.clock.now()
  const nuevas = { ...inicial }
  for (const { id } of MODELOS) {
    const suyos = agentes.filter(a => a.model?.includes(id))
    const activos = suyos.filter(a => a.status === 'running' || a.status === 'pending' || a.status === 'waiting')
    const esPrincipal = principal.includes(id)
    const dirige = esPrincipal && principalTrabaja
    const quienes = [...(esPrincipal ? [PRINCIPAL] : []), ...activos.map(a => a.id)]
    const mias = lista.filter(t => quienes.includes(t.agente))
    const enCurso = mias.find(t => t.estado === 'en curso')
    const inicios = [...(dirige ? [principalDesde] : []), ...activos.map(a => a.startTime)].filter(t => t > 0)
    const encargos = activos.map(a => corta(a.description, 110))
    nuevas[id] = {
      activos: activos.length + (dirige ? 1 : 0),
      haciendo: enCurso ? corta(enCurso.haciendo || enCurso.texto, 160) : encargos.length > 0 ? encargos.join(' · ') : pedido ? `Atendiendo: «${pedido}»` : 'Atendiendo el mensaje',
      explica: enCurso ? corta(enCurso.explica, 220) : '',
      detalle: quienes.map(q => ahora[q] ?? '').filter(Boolean).join(' · '),
      terminados: suyos.filter(a => a.status === 'completed').length,
      listas: mias.filter(t => t.estado === 'lista').length,
      total: mias.length,
      sigue: corta(mias.find(t => t.estado === 'pendiente')?.texto ?? '', 110),
      minutos: inicios.length > 0 ? Math.max(0, Math.floor((hora - Math.min(...inicios)) / 60000)) : 0,
    }
  }
  if (JSON.stringify(await read($, filas)) !== JSON.stringify(nuevas)) await update($, filas, () => nuevas)
  const sigue = MODELOS.some(({ id }) => nuevas[id].activos > 0)
  if (sigue && !reloj) reloj = $.clock.every(3000, () => void refrescar($))
  if (!sigue && reloj) {
    reloj.cancel()
    reloj = undefined
  }
}

const cuenta = (f: Fila) => {
  const n = f.total - f.listas
  return n === 0 ? `${f.total} de ${f.total} listas` : `${f.listas} de ${f.total} listas · ${n === 1 ? 'falta 1' : `faltan ${n}`}`
}

const ESTADOS: Record<string, Tarea['estado']> = { pending: 'pendiente', in_progress: 'en curso', completed: 'lista' }

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'modelos', description: 'Mostrar u ocultar la casilla de Opus, Sonnet y Haiku' })
    const r = await next(e)
    await refrescar($)
    return r
  })

  on('command.run', { command: 'modelos' }, async $ => {
    const estaba = await read($, oculta)
    await update($, oculta, () => !estaba)
    return { text: estaba ? 'Casilla de modelos visible.' : 'Casilla de modelos oculta.' }
  })

  // Si no hay tarea anotada, el banner dice qué pidió la persona.
  on('prompt.submit', ($, e, next) => {
    pedido = corta(e.text, 110)
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (!e.agentId) {
      principalTrabaja = true
      principalDesde = await $.clock.now()
    }
    await refrescar($)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    delete ahora[e.agentId ?? PRINCIPAL]
    if (!e.agentId) principalTrabaja = false
    const r = await next(e)
    await refrescar($)
    return r
  })

  on('agent.spawn', async ($, e, next) => {
    const r = await next(e)
    await refrescar($)
    return r
  })

  on('tool.call', async ($, e, next) => {
    const quien = e.agentId ?? PRINCIPAL
    const texto = accion(e.tool, e as unknown as Record<string, unknown>)
    if (texto) ahora[quien] = texto
    const r = await next(e)
    if (r.deny !== undefined || r.isError) return r
    if (e.tool === 'TaskCreate') {
      const id = (r.result as { task?: { id?: string } } | undefined)?.task?.id
      if (id) {
        const nueva: Tarea = { id, texto: e.subject, haciendo: e.activeForm ?? '', explica: e.description ?? '', estado: 'pendiente', agente: quien }
        // Si la lista anterior de este modelo ya estaba completa, empieza otra.
        await update($, tareas, l => {
          const acabada = l.filter(t => t.agente === quien).every(t => t.estado === 'lista')
          return [...(acabada ? l.filter(t => t.agente !== quien) : l), nueva].slice(-100)
        })
      }
      await refrescar($)
    }
    if (e.tool === 'TaskUpdate') {
      const { taskId, status, subject, activeForm, description } = e
      await update($, tareas, l => {
        const propia = l.some(t => t.id === taskId && t.agente === quien)
        const es = (t: Tarea) => t.id === taskId && (!propia || t.agente === quien)
        if (status === 'deleted') return l.filter(t => !es(t))
        return l.map(t => (es(t) ? { ...t, texto: subject ?? t.texto, haciendo: activeForm ?? t.haciendo, explica: description ?? t.explica, estado: (status && ESTADOS[status]) || t.estado } : t))
      })
      await refrescar($)
    }
    return r
  })

  // Si el punto animado no se puede dibujar aquí, queda fijo.
  on('ui.fault', async ($, e, next) => {
    sinPulso = true
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, oculta))) return next(e)
    const { Box, Text, Progress } = $.ui.resolve(e)
    const Client = e.surface === 'desktop' || e.surface === 'terminal' ? $.ui.resolve(e).Client : undefined
    const f = await read($, filas)
    const trabajan = MODELOS.filter(({ id }) => f[id].activos > 0)
    const libres = MODELOS.filter(({ id }) => f[id].activos === 0)
    return (
      <Box flexDirection="column" width="100%">
        {trabajan.map(({ id, nombre, papel, color, tonos }) => {
          const m = f[id]
          return (
            <Box flexDirection="column" borderStyle="round" borderColor={color} paddingX={1}>
              <Box gap={1}>
                {Client && !sinPulso ? (
                  <Client key={`pulso-${id}`} module="./pulso.tsx" props={{ tonos: [...tonos] }} width={1} height={1} />
                ) : (
                  <Text bold color={color}>●</Text>
                )}
                <Text bold color={color}>{nombre}</Text>
                <Text dimColor>{papel}{m.minutos > 0 ? ` · lleva ${m.minutos} min` : ''}</Text>
              </Box>
              <Text bold>{m.haciendo}</Text>
              {m.explica !== '' && <Text>{m.explica}</Text>}
              {m.detalle !== '' && <Text color={color}>Ahora: {m.detalle}</Text>}
              {m.total > 0 && <Progress label="Tareas" value={m.listas} max={m.total} valueText={cuenta(m)} color={color} />}
              {m.sigue !== '' && <Text dimColor>Sigue: {m.sigue}</Text>}
            </Box>
          )
        })}
        {libres.length > 0 && (
          <Box gap={2} flexWrap="wrap">
            {libres.map(({ id, nombre, color }) => {
              const m = f[id]
              const estado = m.total > m.listas ? `en espera · ${cuenta(m)}` : m.total > 0 ? `terminó · ${cuenta(m)}` : m.terminados > 0 ? `terminó (${m.terminados})` : 'libre'
              return <Text color={color}>○ {nombre}: {estado}</Text>
            })}
          </Box>
        )}
      </Box>
    )
  })

  // Un solo banner: la casilla anterior sin color («modelos») no se dibuja.
  on('ui.render', { component: 'AbovePromptList' }, ($, e, next) =>
    next({ ...e, props: { ...e.props, rows: e.props.rows.filter(r => r.plugin.split('@')[0] !== 'modelos') } }))
}
