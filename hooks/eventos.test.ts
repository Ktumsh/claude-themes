import { expect, mock, test } from 'claude-code/testing'
import { acortar, ESTADO_INICIAL, esquina, siguiente, unCompas } from './comun.ts'
import { nevada } from './nevada.ts'
import { TEMAS } from './temas.ts'

type Cuerpo = Extract<Parameters<typeof test>[1], (...a: never[]) => unknown>
type Motor = Parameters<Cuerpo>[0]
type On = Parameters<Cuerpo>[1]

const LLEGA = (i: number) => `class="yzw${i}" opacity="0"`
const SE_VA = (i: number) => `class="yzo${i}" opacity="0"`

async function fondo($: Motor, scene = 'nevada', surface = 'desktop') {
  const ui = await $.ui.mount({ plugin: 'themes', component: 'Backdrop', requestId: 'f', surface, props: { scene, plugin: 'themes', glass: false } } as never)
  const svg = await ui.find({ type: 'Svg' })
  await ui.unmount()
  return String((svg as { props?: { source?: string } } | undefined)?.props?.source ?? '')
}

const cifras = (svg: string) => [...svg.matchAll(/>(\d+)%/g)].map(m => m[1])

async function iniciar($: Motor, on: On, antes = () => {}, tema = 'nevada', falla = (_: string) => true) {
  antes()
  mock.store(on, { ajustes: { tema } })
  const reloj = mock.clock(on, { now: 1_000 })
  on('command.register', () => ({ value: { command: 'tema' } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r' } }))
  on('session.id', () => ({ value: 's1' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', (_, e) => ({ isError: falla(String((e as { command?: string }).command)), result: '' }) as never)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return reloj
}

test('un error dentro de un subagente no lanza el rayo; uno del loop principal sí', { timeoutMs: 15_000 }, async ($, on) => {
  await iniciar($, on)
  await $.tool.call({ tool: 'Bash', command: 'false', agentId: 'a1' } as never)
  expect(await fondo($)).not.toContain('@keyframes ab{')
  await $.tool.call({ tool: 'Bash', command: 'false' } as never)
  expect(await fondo($)).toContain('@keyframes ab{')
})

test('los tests que pasan o fallan destellan en verde o rojo, y un merge cuenta como envío', { timeoutMs: 15_000 }, async ($, on) => {
  await iniciar($, on, () => {}, 'oceano', c => c.includes('rojo'))
  await $.tool.call({ tool: 'Bash', command: 'cat jest.config.js' } as never)
  expect(await fondo($, 'oceano')).not.toContain('class="sc"')
  await $.tool.call({ tool: 'Bash', command: 'npm test' } as never)
  expect(await fondo($, 'oceano')).toContain('#7dffb0')
  await $.tool.call({ tool: 'PowerShell', command: 'npx vitest run rojo' } as never)
  const rojo = await fondo($, 'oceano')
  expect(rojo).toContain('#ff5a48')
  expect(rojo).not.toContain('class="ti"')
  await $.tool.call({ tool: 'Bash', command: 'gh pr merge 12 --squash' } as never)
  expect(await fondo($, 'oceano')).toContain('url(#lejana)')
})

test('con el turno principal terminado, el subagente en segundo plano es el ayudante y Clawd descansa', { timeoutMs: 15_000 }, async ($, on) => {
  await iniciar($, on, () => {
    on('agent.spawn', () => ({ model: 'm', agentId: 'bg' }))
    on('turn.start', (_, e) => ({ turnId: e.turnId }))
    on('turn.complete', () => ({ text: '' }))
    on('session.usage', () => ({ value: { context: { percent: 45 }, rateLimits: [] } as never }))
  })
  await $.turn.start({ text: 'x', turnId: 't' } as never)
  await $.agent.spawn({ tool_use_id: 'u', prompt: 'x' } as never)
  expect(await fondo($)).toContain('class="kt"')
  await $.turn.complete({ reason: 'answer' } as never)
  const svg = await fondo($)
  expect(svg).not.toContain('class="kt"')
  expect(svg).toContain(LLEGA(0))
  await $.turn.complete({ reason: 'answer', agentId: 'bg' } as never)
  expect(await fondo($)).not.toContain(LLEGA(0))
})

test('tras recargar, la actividad de un subagente desconocido trae de vuelta a su ayudante', { timeoutMs: 15_000 }, async ($, on) => {
  await iniciar($, on, () => {
    on('agent.list', () => ({ value: [{ id: 'viejo', status: 'running' }] as never }))
    on('turn.complete', () => ({ text: '' }))
    on('session.usage', () => ({ value: { context: { percent: 45 }, rateLimits: [] } as never }))
  })
  expect(await fondo($)).not.toContain(LLEGA(0))
  await $.tool.call({ tool: 'Read', agentId: 'viejo' } as never)
  expect(await fondo($)).toContain(LLEGA(0))
  await $.turn.complete({ reason: 'answer', agentId: 'viejo' } as never)
  expect(await fondo($)).not.toContain(LLEGA(0))
})

test('al compactar, el evento y el contexto nuevo salen cuando la conversación ya cambió', { timeoutMs: 15_000 }, async ($, on) => {
  let instalada = false
  const mensaje = { role: 'user', text: 'x', toolUses: [], toolResults: [] } as never
  const reloj = await iniciar($, on, () => {
    on('ui.panes', () => ({ value: [] }))
    on('session.compact', () => ({ messages: [mensaje] }))
    on('session.usage', (_, e) => ({
      value: { context: instalada ? { window: 1000, ...((e as { breakdown?: string }).breakdown ? { breakdown: { totalTokens: 140 } } : {}) } : { window: 1000, percent: 72 }, rateLimits: [] } as never,
    }))
  }, 'cordillera')
  const ver = async () => {
    const svg = await fondo($, 'cordillera')
    return { evento: svg.includes('class="pe '), contexto: cifras(svg) }
  }
  await reloj.advance(10_000)
  expect(await ver()).toEqual({ evento: false, contexto: ['72'] })
  await $.session.compact({ trigger: 'manual', messages: [mensaje] })
  expect((await ver()).evento).toBe(false)
  instalada = true
  await reloj.advance(2_000)
  expect((await ver()).evento).toBe(true)
  await reloj.advance(5_000)
  expect(await ver()).toEqual({ evento: false, contexto: ['14'] })
})

test('el contexto sube con cada herramienta y el límite vuelve a 0 al reiniciarse la ventana', { timeoutMs: 15_000 }, async ($, on) => {
  let percent = 20
  const reloj = await iniciar($, on, () => {
    on('ui.panes', () => ({ value: [] }))
    on('session.usage', () => ({
      value: { context: { window: 1000, percent }, rateLimits: [{ kind: 'five_hour', percentUsed: 80.4, resetsAt: new Date(90_000).toISOString() }] } as never,
    }))
  }, 'cordillera', () => false)
  await reloj.advance(10_000)
  expect(cifras(await fondo($, 'cordillera'))).toEqual(['20', '80'])
  percent = 35
  await $.tool.call({ tool: 'Read', agentId: 'a1' } as never)
  await reloj.advance(4_000)
  expect(cifras(await fondo($, 'cordillera'))).toEqual(['20', '80'])
  await $.tool.call({ tool: 'Read' } as never)
  await reloj.advance(4_000)
  expect(cifras(await fondo($, 'cordillera'))).toEqual(['35', '80'])
  await reloj.advance(120_000)
  expect(cifras(await fondo($, 'cordillera'))).toEqual(['35', '0'])
})

test('la escena reacciona a la espera, a la inactividad y a los subagentes', () => {
  const t = 10_000
  const base = siguiente(ESTADO_INICIAL, 0, { contexto: 45, limite: 50 })
  expect(nevada(siguiente(base, t, { inactivo: true }), t + 5_000)).toContain('class="kz"')
  expect(nevada(siguiente(base, t, { espera: true }), t + 5_000)).toContain('class="kb3"')
  const tres = siguiente(base, t, { ayudantes: 3 })
  expect(tres.ayudantesAntes).toBe(0)
  for (const i of [0, 1, 2]) expect(nevada(tres, t + 500)).toContain(LLEGA(i))
  expect(nevada(tres, t + 60_000)).not.toContain(LLEGA(0))
  expect(nevada({ ...tres, clawd: false }, t + 500)).not.toContain(LLEGA(0))
  const juntos = siguiente(siguiente(siguiente(base, t, { ayudantes: 1 }), t + 1, { ayudantes: 2 }), t + 2, { ayudantes: 3 })
  for (const i of [0, 1, 2]) expect(nevada(juntos, t + 500)).toContain(LLEGA(i))
  const salen = siguiente(siguiente(siguiente(juntos, t + 60_000, { ayudantes: 2 }), t + 60_001, { ayudantes: 1 }), t + 60_002, { ayudantes: 0 })
  for (const i of [0, 1, 2]) expect(nevada(salen, t + 60_500)).toContain(SE_VA(i))
})

test('en toda escena una luz ámbar late mientras Claude te espera, y se apaga al responder', () => {
  const t = 10_000
  const base = siguiente(ESTADO_INICIAL, 0, { contexto: 45, limite: 50, trabajando: true })
  const espera = siguiente(base, t, { espera: true })
  const responde = siguiente(espera, t + 60_000, { espera: false })
  const luz = /class="leb"(?: opacity="(\d)")?><radial/g
  const luces = (id: string, s: typeof base, ms: number) => [...TEMAS[id]!.escena({ ...s, idioma: 'es', clawd: ms % 2 === 0 }, ms).matchAll(luz)].map(m => m[1] ?? '1').join()
  for (const id of Object.keys(TEMAS)) {
    expect([id, luces(id, base, t)]).toEqual([id, ''])
    for (const ms of [t + 5_000, t + 5_001]) expect([id, luces(id, espera, ms)]).toEqual([id, '1'])
    expect([id, luces(id, responde, t + 60_300)]).toEqual([id, '0'])
    expect([id, luces(id, responde, t + 62_000)]).toEqual([id, ''])
  }
})

test('los bucles de los ayudantes siguen el reloj aunque la escena se redibuje', () => {
  const base = siguiente(siguiente(ESTADO_INICIAL, 0, { contexto: 45, limite: 50 }), 0, { ayudantes: 1 })
  const retardo = (t: number) => Number(/\.yb0\{animation:5s ease-in-out (-[\d.]+)s/.exec(nevada(base, t))?.[1])
  const a = retardo(60_000)
  const b = retardo(61_000)
  expect(((a - b + 5) % 5).toFixed(2)).toBe('1.00')
})

test('el letrero queda entero y cerca del borde en toda proporción de ventana', () => {
  const [, base, cortes] = /^\.ind\{(.*?)\}(.*)$/.exec(esquina('ind', 100))!
  const reglas = [...cortes!.matchAll(/min-aspect-ratio:(\d+)\/100\)\{\.ind\{(.*?)\}/g)].map(m => [Number(m[1]), m[2]!] as const)
  for (let a = 70; a < 400; a++) {
    const regla = reglas.filter(([min]) => min <= a).at(-1)?.[1] ?? base!
    const pie = Number(/,(-?\d+)px/.exec(regla)![1]) + 100
    const visible = a > 160 ? 500 + 80_000 / a : 1000
    expect(pie <= visible + 1 && pie > visible - 50).toBe(true)
  }
})

test('acortar conserva los valores', () => {
  expect(acortar('<path d="M7.0.5h10" fill="#102030" fill-opacity=".5"/>')).toBe('<path d="M7.0.5h10" fill="#10203080"/>')
  expect(acortar('<g class="a" opacity="1" style="animation-delay:-.00s;transform:translate(0px,10px)">')).toBe('<g class="a" style="animation-delay:-.00s;transform:translate(0,10px)">')
  expect(acortar('@keyframes a{0%{opacity:0}5.50%{opacity:0}100%{opacity:1}}')).toBe('@keyframes a{0%,5.5%{opacity:0}100%{opacity:1}}')
})

test('unCompas mete el desfase en los keyframes y da a todo el mismo inicio y fin', () => {
  const hoja = '.go{opacity:0;animation:go 1s linear 1 both}@keyframes go{0%{opacity:0}50%{opacity:1}100%{opacity:0}}'
  const compas = unCompas({ ...ESTADO_INICIAL, evento: 'rayo', eventoMs: 1_000 }, 1_000, hoja)
  const css = (compas.en('go', 0.33), compas.en('go', 1.65), compas.css(hoja))
  expect(css).toContain('@keyframes go_33{0%,10%{opacity:0}25.15%{opacity:1}40.3%,100%{opacity:0}}')
  expect(css).toContain('@keyframes go_165{0%,50%{opacity:0}')
  expect(css.match(/animation:/g)?.length).toBe(1)
  expect(css).not.toContain('@keyframes go{')
})

test('los eventos no usan clases de unCompas sin sus keyframes', () => {
  for (const [id, tema] of Object.entries(TEMAS))
    for (const evento of ['fugaz', 'cometa', 'rayo', 'envio'] as const) {
      const svg = tema.escena(siguiente(ESTADO_INICIAL, 1_000, { evento }), 1_000)
      for (const [, clase] of svg.matchAll(/ class="[a-z]+ ([a-z]+\d?_\d+(?:_\d+)?)"/gi)) expect(`${id} ${svg.includes(`@keyframes ${clase}{`)}`).toBe(`${id} true`)
    }
})

test('el fondo de escritorio llega con lo quieto guardado y el del móvil no', { timeoutMs: 15_000 }, async ($, on) => {
  await iniciar($, on, () => {}, 'cordillera')
  const escritorio = await fondo($, 'cordillera')
  expect(escritorio).toContain('<pattern id="qt0"')
  expect(escritorio).toContain('</svg>')
  const movil = await fondo($, 'cordillera', 'mobile')
  expect(movil).toContain('</svg>')
  expect(movil).not.toContain('<pattern id="qt0"')
})
