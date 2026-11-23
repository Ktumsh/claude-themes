import { expect, test } from 'claude-code/testing'

test('el botón del tema abre y cierra el panel con el fondo del tema', async ($, on) => {
  const abiertos: { id: string; backgroundColor?: string }[] = []
  on('store.get', (_, e) => ({ value: e.key === 'ajustes' ? { tema: 'oceano' } : undefined }))
  on('store.set', () => ({ value: undefined }))
  on('store.keys', () => ({ value: [] }))
  on('store.delete', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r' } }))
  on('session.id', () => ({ value: 's1' }))
  on('clock.now', () => ({ value: 0 }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { context: { percent: 10 }, rateLimits: [] } as never }))
  on('ui.open', (_, e) => { abiertos.push(e as never); return { value: { isPlaced: true } } })
  on('ui.panes', () => ({ value: abiertos.map(p => ({ id: p.id, title: '', isShown: true, isFocused: false, isPlaced: true })) }))
  on('ui.close', (_, e) => { abiertos.splice(abiertos.findIndex(p => p.id === (e as { id: string }).id), 1); return { value: undefined } })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const modo = await $.ui.mount({ plugin: 'themes', component: 'SessionMode', requestId: 'm', surface: 'desktop', props: { modes: [] } } as never)
  await modo.press({ key: 'abrir' })
  expect(abiertos.map(p => p.id)).toEqual(['themes'])
  expect(abiertos[0]?.backgroundColor).toMatch(/^#/)
  await modo.press({ key: 'abrir' })
  expect(abiertos).toEqual([])
  await modo.unmount()
})
