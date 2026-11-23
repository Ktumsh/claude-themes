import { expect, test } from 'claude-code/testing'

test('si la app rechaza sonido y estilo, el tema se aplica sin ellos', async ($, on) => {
  const sets: Record<string, unknown>[] = []
  on('store.get', (_, e) => ({ value: e.key === 'ajustes' ? { tema: 'oceano' } : undefined }))
  on('store.set', () => ({ value: undefined }))
  on('store.keys', () => ({ value: [] }))
  on('store.delete', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', (_, e) => {
    sets.push(e as never)
    if ('sound' in e || 'style' in e) throw new Error('unknown attribute')
    return { value: { isDrawn: true, requestId: 'r' } }
  })
  on('clock.now', () => ({ value: 0 }))
  on('session.id', () => ({ value: 's1' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(sets.length).toBe(3)
  expect('sound' in sets[0]! && 'style' in sets[0]!).toBe(true)
  expect('sound' in sets[1]! || !('style' in sets[1]!)).toBe(false)
  expect('sound' in sets[2]! || 'style' in sets[2]!).toBe(false)
  expect((sets[2]!.backdrop as { scene?: string }).scene).toBe('oceano')
})
