// node tools/render.mjs <theme|all> [--states medio,alto|all] [--sizes main|all] [--times 0,700,1400] [--guides]
//   [--scale 0.75] [--format png|jpeg] [--quality 85] [--out dir] [--plain] [--band]
// States: nulo bajo medio alto trabajando arranque fugaz cometa rayo compacta envio aprueba reprueba transicion espera inactivo ayudantes salen sinclawd. Events, the transition, work starting and helpers walking in or out are frozen at each --times value (ms).
import { parseArgs } from 'node:util'
import { join, resolve } from 'node:path'
import { carpeta, conBanda, escena, estados, foto, lanzar, OUT, resolverTemas, ROOT, T0 } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    states: { type: 'string', default: 'all' },
    sizes: { type: 'string', default: 'main' },
    times: { type: 'string', default: '0,700,1400,2100,2800,3500' },
    guides: { type: 'boolean', default: false },
    scale: { type: 'string', default: '1' },
    format: { type: 'string', default: 'png' },
    quality: { type: 'string', default: '85' },
    out: { type: 'string', default: OUT },
    plain: { type: 'boolean', default: false },
    band: { type: 'boolean', default: false },
  },
})

if (positionals.length === 0) {
  console.error('usage: node tools/render.mjs <theme|all> [options]  (see the header of this file)')
  process.exit(2)
}

const TAM = { main: [[1600, 1013]], all: [[1600, 1013], [1910, 960], [1200, 1000], [2400, 900]] }
const todos = await estados()
const nombres = o.states === 'all' ? Object.keys(todos) : o.states.split(',')
for (const e of nombres) if (!todos[e]) throw new Error(`Unknown state "${e}". Available: ${Object.keys(todos).join(', ')}`)
if (!TAM[o.sizes]) throw new Error('--sizes is main or all')

const ext = o.format === 'jpeg' ? 'jpg' : 'png'
const salida = carpeta(resolve(ROOT, o.out))
const browser = await lanzar()
try {
  for (const id of await resolverTemas(positionals)) {
    const fn = await escena(id)
    for (const e of nombres) {
      const animado = todos[e].evento !== null || ['transicion', 'arranque', 'ayudantes', 'salen'].includes(e)
      const tiempos = animado ? o.times.split(',').map(Number) : [0]
      const tams = ['nulo', 'bajo', 'alto'].includes(e) ? TAM[o.sizes] : TAM.main
      for (const t of tiempos)
        for (const [w, h] of tams) {
          const sufijo = animado ? `-t${t}` : ''
          const ruta = join(salida, o.plain ? `${id}.${ext}` : `${id}-${e}${sufijo}-${w}x${h}.${ext}`)
          const svg = fn(todos[e], T0)
          await foto(browser, o.band ? await conBanda(id, svg) : svg, { w, h, t, guias: o.guides, escala: Number(o.scale), formato: o.format, calidad: Number(o.quality), ruta })
          console.log(ruta)
        }
    }
  }
} finally {
  await browser.close()
}
