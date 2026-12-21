import { expect, test } from 'claude-code/testing'

test('los paneles usan la paleta, el botón respeta a otros mods y solo Océano lleva la estela', async ($, on) => {
  const guardado = new Map<string, unknown>([['ajustes', { tema: 'oceano' }]])
  const sets: { colors?: { codeTheme?: unknown } }[] = []
  on('store.get', (_, e) => ({ value: guardado.get(e.key) }))
  on('store.set', (_, e) => { guardado.set(e.key, e.value); return { value: undefined } })
  on('store.keys', () => ({ value: [...guardado.keys()] }))
  on('store.delete', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', (_, e) => { sets.push(e as never); return { value: { isDrawn: true, requestId: 'r' } } })
  on('session.id', () => ({ value: 's1' }))
  on('clock.now', () => ({ value: 0 }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { context: { percent: 40 }, rateLimits: [{ kind: 'five_hour', percentUsed: 100 }] } as never }))
  on('ui.panes', () => ({ value: [] }))
  on('ui.render', { component: 'SessionMode' }, ($, e) => $.ui.resolve(e).Text({ children: ['focus'] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(sets.at(-1)?.colors?.codeTheme).toEqual({ dark: 'claude-dark' })

  const modo = await $.ui.mount({ plugin: 'themes', component: 'SessionMode', requestId: 'm', surface: 'desktop', props: { modes: ['focus'] } } as never)
  expect(await modo.find({ text: 'focus' })).toBeDefined()
  expect(await modo.find({ key: 'abrir' })).toBeDefined()
  await modo.unmount()

  const estela = async (scene: string) => {
    const ui = await $.ui.mount({ plugin: 'themes', component: 'Backdrop', requestId: 'f', surface: 'desktop', props: { scene, plugin: 'themes', glass: false } })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    const shader = await ui.find({ type: 'Shader' })
    await ui.unmount()
    return (shader as { props?: { values?: unknown } } | undefined)?.props?.values
  }
  expect(await estela('oceano')).toEqual({ nivel: 0.4, luz: 0.15 })
  expect(await estela('neon')).toBeUndefined()

  const panel = await $.ui.mount({ plugin: 'themes', component: 'Pane', requestId: 'themes', surface: 'desktop', props: { title: 'Temas', isFocused: true, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  await panel.press({ key: 'aj-animaciones-false' })
  await panel.unmount()
  expect(await estela('oceano')).toBeUndefined()
})
