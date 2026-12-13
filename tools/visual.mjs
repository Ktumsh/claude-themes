// node tools/visual.mjs [theme...] [--save] [--times 0,1400,2800] [--scale 0.5]
// --save writes reference PNGs to out/ref/<theme>/. Without it, renders again and compares: prints where each frame changed and
// writes the new frame, dimmed, with changed pixels in magenta to out/visual/. Exit 1 when something changed or a reference is missing.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { carpeta, escena, estados, foto, lanzar, OUT, resolverTemas, T0 } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { save: { type: 'boolean', default: false }, times: { type: 'string', default: '0,1400,2800' }, scale: { type: 'string', default: '0.5' } },
})
// Chrome's raster moves antialiased edges by up to ~40 levels between identical runs. Compare block means, where that
// averages out: small blocks catch shapes, large ones catch faint tints over an area. [block side, mean change].
const ESCALAS = [[4, 12], [32, 3]]
const escala = Number(o.scale)
const todos = await estados()
const animado = e => todos[e].evento !== null || ['transicion', 'arranque', 'ayudantes', 'salen'].includes(e)

const comparar = async (pagina, ref, nuevo) =>
  pagina.evaluate(
    async (a, b, escalas) => {
      const leer = async src => {
        const img = new Image()
        img.src = `data:image/png;base64,${src}`
        await img.decode()
        const c = new OffscreenCanvas(img.width, img.height)
        const g = c.getContext('2d')
        g.drawImage(img, 0, 0)
        return g.getImageData(0, 0, img.width, img.height)
      }
      const [A, B] = [await leer(a), await leer(b)]
      if (A.width !== B.width || A.height !== B.height) return { tam: `${A.width}x${A.height} -> ${B.width}x${B.height}` }
      const { width: w, height: h } = B
      const salida = new ImageData(w, h)
      for (let i = 0; i < B.data.length; i += 4) salida.data.set([B.data[i] * 0.35, B.data[i + 1] * 0.35, B.data[i + 2] * 0.35, 255], i)
      const marca = new Uint8Array(w * h)
      let n = 0
      let max = 0
      let [x0, y0, x1, y1] = [w, h, -1, -1]
      for (const [L, umbral] of escalas)
        for (let by = 0; by < h; by += L)
          for (let bx = 0; bx < w; bx += L) {
            const suma = [0, 0, 0]
            const px = []
            for (let y = by; y < Math.min(by + L, h); y++)
              for (let x = bx; x < Math.min(bx + L, w); x++) {
                const i = (y * w + x) * 4
                px.push(i)
                for (let c = 0; c < 3; c++) suma[c] += A.data[i + c] - B.data[i + c]
              }
            const d = Math.max(...suma.map(s => Math.abs(s) / px.length))
            max = Math.max(max, d)
            if (d <= umbral) continue
            for (const i of px) n += marca[i / 4] ? 0 : (marca[i / 4] = 1)
            ;[x0, y0, x1, y1] = [Math.min(x0, bx), Math.min(y0, by), Math.max(x1, bx + L - 1), Math.max(y1, by + L - 1)]
            for (const i of px) salida.data.set([255, 0, 255, 255], i)
          }
      max = Math.round(max)
      if (n === 0) return { n }
      const c = new OffscreenCanvas(w, h)
      c.getContext('2d').putImageData(salida, 0, 0)
      const blob = await c.convertToBlob({ type: 'image/png' })
      const bytes = new Uint8Array(await blob.arrayBuffer())
      let bin = ''
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      return { n, max, pct: (100 * n) / (w * h), caja: [x0, y0, x1, y1], w, h, png: btoa(bin) }
    },
    ref,
    nuevo,
    ESCALAS,
  )

const browser = await lanzar()
const p = o.save ? null : await browser.newPage()
let cambios = 0
let faltan = 0
let total = 0
try {
  for (const id of await resolverTemas(positionals)) {
    const fn = await escena(id)
    const dirRef = carpeta(join(OUT, 'ref', id))
    for (const [e, s] of Object.entries(todos))
      for (const t of animado(e) ? o.times.split(',').map(Number) : [0]) {
        const nombre = animado(e) ? `${e}-t${t}` : e
        const ruta = join(dirRef, `${nombre}.png`)
        const png = await foto(browser, fn(s, T0), { w: 1600, h: 1013, t, escala })
        total++
        if (o.save) {
          writeFileSync(ruta, png)
          continue
        }
        if (!existsSync(ruta)) {
          faltan++
          console.log(`MISSING ${id} ${nombre}: run with --save first`)
          continue
        }
        const r = await comparar(p, readFileSync(ruta).toString('base64'), Buffer.from(png).toString('base64'))
        if (r.tam) {
          cambios++
          console.log(`CHANGED ${id} ${nombre}: size ${r.tam}`)
        } else if (r.n > 0) {
          cambios++
          // The 1600x1013 viewport shows the 1600x1000 scene scaled to cover: map back to scene units.
          const k = 1000 / r.h
          const off = (r.w * k - 1600) / 2
          const [x0, y0, x1, y1] = r.caja.map((v, i) => Math.round(i % 2 ? v * k : v * k - off))
          const salida = join(carpeta(join(OUT, 'visual')), `${id}-${nombre}.png`)
          writeFileSync(salida, Buffer.from(r.png, 'base64'))
          console.log(`CHANGED ${id} ${nombre}: ${r.pct.toFixed(2)} % (block delta ${r.max}) in x ${x0}-${x1}, y ${y0}-${y1}  ${salida}`)
        }
      }
  }
} finally {
  await browser.close()
}
if (o.save) console.log(`Saved ${total} references in ${join(OUT, 'ref')}`)
else console.log(cambios + faltan === 0 ? `OK: ${total} frames match the references` : `${cambios} changed, ${faltan} missing, of ${total} frames`)
process.exit(o.save || cambios + faltan === 0 ? 0 : 1)
