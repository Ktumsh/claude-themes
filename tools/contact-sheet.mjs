// node tools/contact-sheet.mjs <theme> [--transition] [--out dir]
// Default: 16 frames (5/45/90 %, working, no data, 5 events, waiting, idle, subagents in and out, 1200x1000, 2400x900) -> out/sheet-<theme>.png
// --transition: context 10>80 and limit 20>90 in 6 frames -> out/sheet-<theme>-transition.png
import { parseArgs } from 'node:util'
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { carpeta, escena, foto, kit, lanzar, OUT, ROOT, T0 } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { transition: { type: 'boolean', default: false }, out: { type: 'string', default: OUT } },
})
const [id] = positionals
if (!id) {
  console.error('usage: node tools/contact-sheet.mjs <theme> [--transition] [--out dir]')
  process.exit(2)
}

const fn = await escena(id)
const { ESTADO_INICIAL, siguiente, f, medio, evento, espera, inactivo, ayudantes, salen } = await kit()
const cuadros = o.transition
  ? (s => [0, 700, 1400, 2100, 2800, 3500].map(t => [`${t} ms`, s, t]))(siguiente(f(10, 20), T0, { contexto: 80, limite: 90 }))
  : [
      ['5-10', f(5, 10)],
      ['45-50', medio],
      ['90-95', f(90, 95)],
      ['working', siguiente(medio, T0 - 10_000, { trabajando: true })],
      ['no data', ESTADO_INICIAL],
      ['fugaz 600 ms', evento('fugaz'), 600],
      ['cometa 1000 ms', evento('cometa'), 1000],
      ['rayo 1000 ms', evento('rayo'), 1000],
      ['compacta 85 to 20, 1200 ms', siguiente(f(85, 50), T0, { contexto: 20, evento: 'compacta' }), 1200],
      ['envio 1200 ms', evento('envio'), 1200],
      ['waiting for you', espera],
      ['idle', inactivo],
      ['3 subagents walking in, 1500 ms', ayudantes, 1500],
      ['3 subagents leaving, 1000 ms', salen, 1000],
      ['90-95 at 1200x1000', f(90, 95), 0, 1200, 1000],
      ['5-10 at 2400x900', f(5, 10), 0, 2400, 900],
    ]
const ancho = o.transition ? 800 : 1000

const browser = await lanzar()
try {
  const figuras = []
  for (const [nombre, s, t = 0, w = 1600, h = 1013] of cuadros) {
    const png = await foto(browser, fn(s, T0), { w, h, t })
    figuras.push(`<figure><img src="data:image/png;base64,${Buffer.from(png).toString('base64')}"><figcaption>${nombre}</figcaption></figure>`)
  }
  const html = join(carpeta(resolve(ROOT, o.out)), `sheet-${id}${o.transition ? '-transition' : ''}.html`)
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#282828;display:grid;grid-template-columns:repeat(2,${ancho}px);gap:8px;align-items:start}figure{margin:0;position:relative}img{display:block;width:${ancho}px}figcaption{position:absolute;left:0;top:0;padding:4px 8px;background:#000;color:#fff;font:13px monospace}</style>${figuras.join('')}`)
  const p = await browser.newPage()
  await p.setViewport({ width: ancho * 2 + 8, height: 800 })
  await p.goto(pathToFileURL(html).href, { waitUntil: 'load' })
  const png = html.replace(/\.html$/, '.png')
  await p.screenshot({ path: png, fullPage: true })
  console.log(png)
} finally {
  await browser.close()
}
