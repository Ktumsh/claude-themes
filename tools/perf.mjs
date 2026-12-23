// node tools/perf.mjs [theme[:medio|trabajando|espera|fugaz|cometa|rayo|arranque|compacta|envio|aprueba|reprueba|transicion]...] [--seconds 5] [--no-fail] [--band] [--tint]
// Runs each scene in a sandboxed iframe (as the app does) at 1920x1080 and reports thread cost per second and compositor layers.
// Budget (fails): main thread <= 10 ms/s, because that is what freezes the app. Warns on raster as image > 25 ms/s: the scene drawn
// as an <img> re-rasterizes whole every frame, and Lavender 1.24.0/1.24.1 (47 ms/s) stopped animating in the app a few seconds into
// a turn; 1.24.2 measures 20. Layers (> 40) and layer area (>= 8 screens) also only warn.
// --tint adds the time-of-day glow at its dusk peak (19:15) to every theme that declares a horizon.
// Numbers depend on the machine; compare against a known theme such as oceano.
import { parseArgs } from 'node:util'
import { comun, conBanda, escena, kit, lanzar, pagina, registro, resolverTemas, T0 } from './lib.mjs'

const BUDGET = { main: 10, imagen: 25, capas: 40, pantallas: 8 }
const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { seconds: { type: 'string', default: '5' }, 'no-fail': { type: 'boolean', default: false }, band: { type: 'boolean', default: false }, tint: { type: 'boolean', default: false } },
})
const seg = Number(o.seconds)
const { medio, trabajando, siguiente, f, evento, espera } = await kit()
const ESTADOS = { medio, trabajando, espera, fugaz: evento('fugaz'), cometa: evento('cometa'), rayo: evento('rayo'), arranque: siguiente(medio, T0, { trabajando: true }), compacta: siguiente(f(85, 50), T0, { contexto: 20, evento: 'compacta' }), envio: evento('envio'), aprueba: evento('aprueba'), reprueba: evento('reprueba'), transicion: siguiente(f(10, 20), T0, { contexto: 80, limite: 90 }) }
const CATEGORIAS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel', 'cc', 'viz', 'gpu', 'disabled-by-default-gpu.service']

const objetivos = []
for (const a of positionals.length ? positionals : ['all']) {
  const [t, e = 'medio'] = a.split(':')
  if (!ESTADOS[e]) throw new Error(`State "${e}" is one of ${Object.keys(ESTADOS).join(', ')}`)
  for (const id of await resolverTemas([t])) objetivos.push([id, e])
}

const browser = await lanzar()
const filas = []
try {
  for (const [id, e] of objetivos) {
    const dibujo = (await escena(id))(ESTADOS[e], T0)
    const horizonte = (await registro())[id].horizonte
    const crudo = o.tint && horizonte !== undefined ? (await comun()).conTinte(dibujo, 1155, horizonte) : dibujo
    const svg = o.band ? await conBanda(id, crudo) : crudo
    const p = await browser.newPage()
    await p.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 })
    const cdp = await p.createCDPSession()
    let capas = []
    cdp.on('LayerTree.layerTreeDidChange', ev => {
      if (ev.layers) capas = ev.layers
    })
    await cdp.send('LayerTree.enable')
    await p.setContent('<body style="margin:0;background:#000"><iframe id="f" sandbox style="display:block;border:0;width:100vw;height:100vh"></iframe></body>')
    await p.evaluate(
      html =>
        new Promise(r => {
          const f = document.getElementById('f')
          f.onload = r
          f.srcdoc = html
        }),
      pagina(svg),
    )
    await new Promise(r => setTimeout(r, 2000))

    await p.tracing.start({ categories: CATEGORIAS })
    await new Promise(r => setTimeout(r, seg * 1000))
    const tr = JSON.parse(Buffer.from(await p.tracing.stop()).toString()).traceEvents
    const nombres = new Map(tr.filter(x => x.ph === 'M' && x.name === 'thread_name').map(x => [`${x.pid}:${x.tid}`, x.args.name]))
    const ocupado = re => {
      const porHilo = new Map()
      for (const x of tr)
        if (x.ph === 'X' && x.dur && re.test(nombres.get(`${x.pid}:${x.tid}`) ?? '')) {
          const k = `${x.pid}:${x.tid}`
          if (!porHilo.has(k)) porHilo.set(k, [])
          porHilo.get(k).push([x.ts, x.ts + x.dur])
        }
      let tot = 0
      for (const l of porHilo.values()) {
        l.sort((a, b) => a[0] - b[0])
        let fin = -Infinity
        for (const [a, b] of l)
          if (b > fin) {
            tot += b - Math.max(a, fin)
            fin = b
          }
      }
      return tot / 1000 / seg
    }
    const pantalla = 1920 * 1080
    const area = capas.reduce((a, c) => a + c.width * c.height, 0) / pantalla
    const fila = {
      scene: `${id}:${e}`,
      'main ms/s': ocupado(/^CrRendererMain$/),
      'compositor ms/s': ocupado(/^Compositor$/),
      'raster ms/s': ocupado(/^CompositorTileWorker/),
      'viz ms/s': ocupado(/^VizCompositorThread$/),
      'gpu ms/s': ocupado(/^CrGpuMain$/),
      layers: capas.length,
      'area (screens)': area,
    }
    await p.setContent(`<body style="margin:0;background:#000"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" style="display:block;width:100vw;height:100vh;object-fit:cover"></body>`, { waitUntil: 'load' })
    await new Promise(r => setTimeout(r, 1500))
    await p.tracing.start({ categories: CATEGORIAS })
    await new Promise(r => setTimeout(r, seg * 1000))
    const tr2 = JSON.parse(Buffer.from(await p.tracing.stop()).toString()).traceEvents
    fila['image raster ms/s'] = tr2.filter(x => x.name === 'RasterTask' && x.dur).reduce((a, x) => a + x.dur, 0) / 1000 / seg
    fila.ok = fila['main ms/s'] <= BUDGET.main
    fila.warn = fila.layers > BUDGET.capas || area >= BUDGET.pantallas
    fila.lento = fila['image raster ms/s'] > BUDGET.imagen
    filas.push(fila)
    await p.close()
  }
} finally {
  await browser.close()
}

console.table(filas.map(f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(1) : v]))))
const fuera = filas.filter(f => !f.ok)
for (const f of filas) if (f.warn) console.log(`warning: ${f.scene} has ${f.layers} layers and ${f['area (screens)'].toFixed(1)} screens of layer area (informational: > ${BUDGET.capas} layers or >= ${BUDGET.pantallas} screens)`)
for (const f of filas) if (f.lento) console.log(`warning: ${f.scene} costs ${f['image raster ms/s'].toFixed(1)} ms/s of raster as an image (> ${BUDGET.imagen}); a scene this heavy can stop animating in the app`)
console.log(fuera.length === 0 ? `OK: main thread within ${BUDGET.main} ms/s` : `Over budget (main thread > ${BUDGET.main} ms/s): ${fuera.map(f => f.scene).join(', ')}`)
process.exit(fuera.length === 0 || o['no-fail'] ? 0 : 1)
