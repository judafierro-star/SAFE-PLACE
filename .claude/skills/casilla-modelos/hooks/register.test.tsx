import { expect, test } from 'claude-code/testing'

const BANDA = { plugin: 'casilla-modelos', component: 'AbovePrompt', requestId: 'above-prompt', props: { hasSurvey: false, isCollapsed: false, isWorking: true, maxRows: 20, bodyColumns: 80, scroll: { offset: 0, bodyRows: 20 }, view: {} } } as const

test('el banner muestra la tarea con detalle', async ($, on) => {
  on('command.register', () => ({ value: { command: 'modelos' } }))
  on('clock.now', () => ({ value: 1000 }))
  on('clock.every', () => ({ value: { cancel: () => {} } }) as never)
  on('agent.list', () => ({ value: [] }))
  on('session.model', () => ({ value: 'claude-opus' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('tool.call', (_, e) => ({ result: e.tool === 'TaskCreate' ? { task: { id: '1' } } : {} }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ turnId: 't1' } as never)
  await $.tool.call({ tool: 'TaskCreate', subject: 'Arreglar botón', description: 'El botón Guardar de Hábitos', activeForm: 'Arreglando el botón' })
  await $.tool.call({ tool: 'TaskUpdate', taskId: '1', status: 'in_progress' })
  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BANDA, surface })
    expect((await ui.find({ type: 'Text', text: /Arreglando/ }))?.text).toBe('Arreglando el botón')
    expect((await ui.find({ type: 'Text', text: /Guardar/ }))?.text).toBe('El botón Guardar de Hábitos')
    await ui.unmount()
  }
})

test('solo se dibuja un banner: la casilla anterior se quita', async ($, on) => {
  let quedan: string[] = []
  on('ui.render', { component: 'AbovePromptList' }, ($, e) => {
    quedan = e.props.rows.map(r => r.plugin)
    const { Text } = $.ui.resolve(e)
    return <Text>banda</Text>
  })
  const fila = (plugin: string) => ({ plugin, tree: { type: 'Text', props: {}, children: [plugin] } })
  const ui = await $.ui.mount({ ...BANDA, component: 'AbovePromptList', surface: 'desktop', props: { ...BANDA.props, rows: [fila('modelos@synced'), fila('casilla-modelos@synced')] } } as never)
  await ui.find({ type: 'Text' })
  expect(quedan.join()).toBe('casilla-modelos@synced')
  await ui.unmount()
})
