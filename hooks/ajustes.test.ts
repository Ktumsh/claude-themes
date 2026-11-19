import { expect, test } from 'claude-code/testing'

const PANE = { plugin: 'themes', component: 'Pane', requestId: 'themes', props: { title: 'Temas', isFocused: true, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } } as const

test('los ajustes del panel se guardan y se marcan', async ($, on) => {
  const guardado = new Map<string, unknown>()
  on('store.get', (_, e) => ({ value: guardado.get(e.key) }))
  on('store.set', (_, e) => { guardado.set(e.key, e.value); return { value: undefined } })
  on('store.keys', () => ({ value: [...guardado.keys()] }))
  on('store.delete', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r' } }))
  on('session.id', () => ({ value: 's1' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Ajustes|Settings/ })).toBeDefined()
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.press({ key: 'aj-vidrio-strong' })
  await ui.press({ key: 'aj-animaciones-false' })
  expect(guardado.get('ajustes')).toMatchObject({ vidrio: 'strong', animaciones: false, eventos: true, clawd: true, inactivo: 10 })
  await ui.press({ key: 'aj-clawd-false' })
  await ui.press({ key: 'aj-inactivo-20' })
  expect(guardado.get('ajustes')).toMatchObject({ clawd: false, inactivo: 20 })
  await ui.press({ key: 'azar-neon' })
  expect(guardado.get('ajustes')).toMatchObject({ excluidos: ['neon'] })
  await ui.press({ key: 'azar-neon' })
  expect(guardado.get('ajustes')).toMatchObject({ excluidos: [] })
  await ui.unmount()
})
