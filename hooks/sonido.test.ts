import { expect, test } from 'claude-code/testing'

import { TEMAS } from './temas.ts'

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

test('cada capa de sonido cabe en los límites de la app', () => {
  type Capa = { wave?: string; gain?: number; scatter?: number; attack?: number; release?: number; step?: number; notes?: readonly unknown[]; drone?: boolean }
  const dura = (l: Capa) => (l.attack ?? 0.005) + (l.release ?? 0.4) + (l.step ?? 0) * ((l.notes?.length ?? 1) - 1)
  for (const [id, t] of Object.entries(TEMAS)) {
    const s = t.look.sound
    expect(s).toBeDefined()
    const capas: [string, Capa][] = [
      ...s!.ambience!.layers.map(l => [`${id} ambiente`, l as Capa] as [string, Capa]),
      ...Object.entries(s!.cues!).flatMap(([c, q]) => q!.layers.map(l => [`${id} ${c}`, l as Capa] as [string, Capa])),
    ]
    for (const [donde, l] of capas) {
      if (!l.drone) expect([donde, dura(l) <= 3.8]).toEqual([donde, true])
      if (l.scatter !== undefined) expect([donde, l.scatter >= 0.02 && l.scatter <= 10]).toEqual([donde, true])
      if (l.scatter !== undefined && ['white', 'pink', 'brown', 'crackle'].includes(l.wave ?? '') && (l.attack ?? 0.005) + (l.release ?? 0.4) < 0.3) expect([donde, 'golpe seco que suena a canica']).toEqual([donde, 'ninguno'])
      expect([donde, (l.gain ?? 0.5) <= 1]).toEqual([donde, true])
      if (l.drone && l.notes !== undefined && !l.notes.every(n => typeof n === 'number' && n < 150)) expect([donde, 'nota sostenida que suena a sintetizador']).toEqual([donde, 'ninguna'])
    }
  }
})
