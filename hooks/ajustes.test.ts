import { expect, mock, test } from 'claude-code/testing'

const PANE = { plugin: 'themes', component: 'Pane', requestId: 'themes', props: { title: 'Temas', isFocused: true, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } } as const

test('los ajustes del panel se guardan y se marcan', { timeoutMs: 15_000 }, async ($, on) => {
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

  const ui = await $.ui.mount({ ...PANE, requestId: 'themes-ajustes', surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Ajustes|Settings/ })).toBeDefined()
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.press({ key: 'aj-vidrio-strong' })
  await ui.press({ key: 'aj-animaciones-false' })
  expect(guardado.get('ajustes')).toMatchObject({ vidrio: 'strong', animaciones: false, eventos: true, clawd: true, inactivo: 10 })
  await ui.press({ key: 'aj-clawd-false' })
  await ui.press({ key: 'aj-inactivo-20' })
  expect(guardado.get('ajustes')).toMatchObject({ clawd: false, inactivo: 20 })
  await ui.unmount()
  const temas = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await temas.press({ key: 'azar-neon' })
  expect(guardado.get('ajustes')).toMatchObject({ excluidos: ['neon'] })
  await temas.press({ key: 'azar-neon' })
  expect(guardado.get('ajustes')).toMatchObject({ excluidos: [] })
  await temas.unmount()
})

type Cuerpo = Extract<Parameters<typeof test>[1], (...a: never[]) => unknown>

async function cielo($: Parameters<Cuerpo>[0], scene: string) {
  const ui = await $.ui.mount({ plugin: 'themes', component: 'Backdrop', requestId: 'f', surface: 'desktop', props: { scene, plugin: 'themes', glass: false } } as never)
  const svg = await ui.find({ type: 'Svg' })
  await ui.unmount()
  return String((svg as { props?: { source?: string } } | undefined)?.props?.source ?? '')
}

for (const [hora, minuto, tinte] of [[6, 45, true], [19, 15, true], [12, 0, false], [5, 0, false]] as const)
  test(`a las ${hora}:${minuto} el cielo ${tinte ? 'se tiñe' : 'queda igual'}, salvo en temas sin horizonte o con el ajuste apagado`, { timeoutMs: 15_000 }, async ($, on) => {
    mock.store(on, { ajustes: { tema: 'cordillera' } })
    mock.clock(on, { now: new Date(2026, 11, 13, hora, minuto).getTime() })
    on('command.register', () => ({ value: { command: 'tema' } }))
    on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r' } }))
    on('session.id', () => ({ value: 's1' }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    const svg = await cielo($, 'cordillera')
    expect(svg.includes('tinte-hora')).toBe(tinte)
    if (tinte) expect(svg.indexOf('tinte-hora')).toBeLessThan(svg.indexOf('class="au"'))
    expect(await cielo($, 'galaxia')).not.toContain('tinte-hora')
    const ui = await $.ui.mount({ ...PANE, requestId: 'themes-ajustes', surface: 'desktop' })
    await ui.press({ key: 'aj-hora-false' })
    await ui.unmount()
    expect(await cielo($, 'cordillera')).not.toContain('tinte-hora')
  })

test('la banda del chat es más fuerte en las escenas claras y desaparece con el ajuste en Sin', { timeoutMs: 15_000 }, async ($, on) => {
  const guardado: { ajustes: Record<string, unknown> } = { ajustes: { tema: 'bosque', hora: false } }
  mock.store(on, guardado)
  mock.clock(on, { now: new Date(2026, 11, 13, 12).getTime() })
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r' } }))
  on('session.id', () => ({ value: 's1' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const maxima = (svg: string) => Math.max(0, ...[...(/id="banda-chat">(.*?)<\/linearGradient>/.exec(svg)?.[1] ?? '').matchAll(/stop-opacity="([\d.]+)"/g)].map(m => Number(m[1])))
  expect(maxima(await cielo($, 'luna'))).toBe(0.4)
  expect(maxima(await cielo($, 'bosque'))).toBe(0.65)
  const ui = await $.ui.mount({ ...PANE, requestId: 'themes-ajustes', surface: 'desktop' })
  await ui.press({ key: 'aj-banda-off' })
  await ui.unmount()
  expect(await cielo($, 'bosque')).not.toContain('banda-chat')
})
