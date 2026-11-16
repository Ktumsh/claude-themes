// node tools/icon.mjs [theme] [--state medio] [--crop x,y,size] [--out .claude-plugin/icon.png]
// Square 1024x1024 crop of a scene; crop is in scene units (viewBox 1600x1000).
import { parseArgs } from 'node:util'
import { dirname, resolve } from 'node:path'
import { carpeta, escena, estados, foto, lanzar, ROOT, T0 } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { state: { type: 'string', default: 'medio' }, crop: { type: 'string', default: '300,100,800' }, out: { type: 'string', default: '.claude-plugin/icon.png' }, t: { type: 'string', default: '0' } },
})
const id = positionals[0] ?? 'cordillera'
const [x, y, size] = o.crop.split(',').map(Number)
const salida = resolve(ROOT, o.out)
carpeta(dirname(salida))
const browser = await lanzar()
try {
  await foto(browser, (await escena(id))((await estados())[o.state], T0), { w: 1600, h: 1000, escala: 1024 / size, t: Number(o.t), ruta: salida, recorte: { x, y, width: size, height: size } })
  console.log(salida)
} finally {
  await browser.close()
}
