import { expect, test } from 'claude-code/testing'

test('el tema aleatorio no repite el anterior y respeta las exclusiones', { timeoutMs: 15_000 }, async ($, on) => {
  const guardado = new Map<string, unknown>([['ultimo', 'oceano']])
  let n = 0
  on('store.get', (_, e) => ({ value: guardado.get(e.key) }))
  on('store.set', (_, e) => { guardado.set(e.key, e.value); return { value: undefined } })
  on('store.keys', () => ({ value: [...guardado.keys()] }))
  on('store.delete', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r' } }))
  on('clock.now', () => ({ value: 0 }))
  on('session.id',() => ({ value: `s${n}` }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  for (; n < 30; n++) {
    const previo = guardado.get('ultimo')
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    expect(guardado.get('ultimo')).not.toBe(previo)
  }
  guardado.set('ajustes', { tema: 'random', excluidos: ['oceano', 'neon', 'volcan', 'tormenta', 'nevada', 'bosque', 'faro', 'luna', 'ocaso', 'lavanda', 'cerezos', 'acuarela', 'servidores', 'reloj', 'abisal', 'biblioteca', 'fragua', 'invernadero', 'astillero', 'galaxia', 'aurora'] })
  for (; n < 50; n++) {
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    expect(['cordillera', 'atacama']).toContain(guardado.get('ultimo'))
  }
})
