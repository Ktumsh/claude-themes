import { expect, test } from 'claude-code/testing'

const BANDA = { plugin: 'themes', component: 'AbovePrompt', requestId: 'b', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 80, scroll: { offset: 0, bodyRows: 20 }, view: {} } } as const

test('/tema sin nombre abre el selector sobre el prompt y elegir aplica el tema', { timeoutMs: 15_000 }, async ($, on) => {
  const guardado = new Map<string, unknown>()
  const sets: { backdrop?: { scene?: string } }[] = []
  on('store.get', (_, e) => ({ value: guardado.get(e.key) }))
  on('store.set', (_, e) => { guardado.set(e.key, e.value); return { value: undefined } })
  on('store.keys', () => ({ value: [...guardado.keys()] }))
  on('store.delete', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', (_, e) => { sets.push(e as never); return { value: { isDrawn: true, requestId: 'r' } } })
  on('session.id', () => ({ value: 's1' }))
  on('clock.now', () => ({ value: 0 }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const cerrado = await $.ui.mount({ ...BANDA, surface: 'desktop' })
  expect(await cerrado.find({ key: 'sel-neon' })).toBeUndefined()
  await cerrado.unmount()

  await $.command.run({ command: 'tema', args: '' } as never)
  const ui = await $.ui.mount({ ...BANDA, surface: 'desktop' })
  for (let k = 0; k < 3 && (await ui.find({ key: 'sel-neon' })) === undefined; k++) await ui.press({ key: 'sel-sig' })
  await ui.press({ key: 'sel-neon' })
  expect(sets.at(-1)?.backdrop?.scene).toBe('neon')
  await ui.press({ key: 'sel-azar' })
  expect(sets.at(-1)?.backdrop?.scene).not.toBe('neon')
  await ui.press({ key: 'sel-cerrar' })
  await ui.unmount()

  const otra = await $.ui.mount({ ...BANDA, surface: 'desktop' })
  expect(await otra.find({ key: 'sel-neon' })).toBeUndefined()
  await otra.unmount()
})

test('la banda del chat se dibuja por defecto y se apaga desde los ajustes', { timeoutMs: 15_000 }, async ($, on) => {
  const guardado = new Map<string, unknown>([['ajustes', { tema: 'oceano' }]])
  on('store.get', (_, e) => ({ value: guardado.get(e.key) }))
  on('store.set', (_, e) => { guardado.set(e.key, e.value); return { value: undefined } })
  on('store.keys', () => ({ value: [...guardado.keys()] }))
  on('store.delete', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r' } }))
  on('session.id', () => ({ value: 's1' }))
  on('clock.now', () => ({ value: 0 }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const fuente = async (columns?: number) => {
    const ui = await $.ui.mount({ plugin: 'themes', component: 'Backdrop', requestId: 'f', surface: 'desktop', props: { scene: 'oceano', plugin: 'themes', glass: false }, ...(columns ? { viewport: { columns, rows: 50 } } : {}) })
    const svg = await ui.find({ type: 'Svg' })
    await ui.unmount()
    return String((svg as { props?: { source?: string } } | undefined)?.props?.source ?? '')
  }
  const con = await fuente()
  expect(con).toContain('banda-chat')
  expect(con.trimEnd().endsWith('</svg>')).toBe(true)
  expect(con).not.toContain('.ind{display:none}')
  expect(await fuente(72)).not.toContain('.ind{display:none}')

  const panel = await $.ui.mount({ plugin: 'themes', component: 'Pane', requestId: 'themes-ajustes', surface: 'desktop', props: { title: 'Temas', isFocused: true, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await panel.press({ key: 'aj-banda-off' })
  await panel.unmount()
  expect(guardado.get('ajustes')).toMatchObject({ banda: 'off' })
  expect(await fuente()).not.toContain('banda-chat')
})

test('en la galería, Usar aplica el tema', { timeoutMs: 15_000 }, async ($, on) => {
  const sets: { backdrop?: { scene?: string } }[] = []
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('store.keys', () => ({ value: [] }))
  on('store.delete', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', (_, e) => { sets.push(e as never); return { value: { isDrawn: true, requestId: 'r' } } })
  on('session.id', () => ({ value: 's1' }))
  on('clock.now', () => ({ value: 0 }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const panel = await $.ui.mount({ plugin: 'themes', component: 'Pane', requestId: 'themes', surface: 'desktop', props: { title: 'Temas', isFocused: true, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  const destino = sets.at(-1)?.backdrop?.scene === 'neon' ? 'oceano' : 'neon'
  await panel.press({ key: `usar-${destino}` })
  expect(sets.at(-1)?.backdrop?.scene).toBe(destino)
  await panel.unmount()
})
