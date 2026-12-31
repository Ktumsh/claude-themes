// node tools/perf.mjs [theme[:medio|trabajando|espera|fugaz|cometa|rayo|arranque|compacta|envio|aprueba|reprueba|transicion]...] [--seconds 5] [--no-fail] [--band] [--tint]
// Runs each scene in a sandboxed iframe (as the app does) at 1920x1080 and reports thread cost per second and compositor layers.
// Budget (fails): main thread <= 10 ms/s in that iframe. Layers (> 40) and layer area (>= 8 screens) only warn.
// The app itself (20.10192) draws the scene as an <img> on a canvas up to 60 times a second, whether or not anything moved. The three
// `app` columns imitate that with the output of hooks/quietas.ts: renderer and GPU process CPU time, and the probe, a 64x40 software
// draw the app repeats every 200 ms or so. Around 4.5 ms of probe, sustained, it holds the scene still. Warns above 3.
// --tint adds the time-of-day glow at its dusk peak (19:15) to every theme that declares a horizon.
// Numbers depend on the machine; compare against a known theme such as oceano.
import { parseArgs } from 'node:util'
import { guardarQuietas } from '../hooks/quietas.ts'
import { comun, conBanda, escena, kit, lanzar, pagina, registro, resolverTemas, T0 } from './lib.mjs'

const BUDGET = { main: 10, sonda: 3, capas: 40, pantallas: 8 }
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

async function comoApp(browser, svg) {
  const [w, h] = [1920, 1080]
  const p = await browser.newPage()
  await p.setViewport({ width: w, height: h })
  await p.setContent('<body style="margin:0;background:#000"><canvas id="c"></canvas></body>')
  await p.evaluate(
    async (svg, w, h) => {
      const d = new DOMParser().parseFromString(svg, 'image/svg+xml')
      d.documentElement.setAttribute('width', w)
      d.documentElement.setAttribute('height', h)
      const img = new Image()
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(d))}`
      await img.decode()
      const c = document.getElementById('c')
      ;[c.width, c.height] = [w, h]
      const visible = c.getContext('2d', { alpha: false })
      const hoja = new OffscreenCanvas(w, h).getContext('2d', { alpha: false })
      const chica = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      chica.setTransform(64 / w, 0, 0, 40 / h, 0, 0)
      window.sondas = []
      let [ultimo, sondeo] = [0, 0]
      requestAnimationFrame(function cuadro(t) {
        requestAnimationFrame(cuadro)
        if (t - ultimo < 16) return
        ultimo = t
        hoja.drawImage(img, 0, 0, w, h)
        visible.drawImage(hoja.canvas, 0, 0)
        if (t - sondeo < 300) return
        sondeo = t
        const a = performance.now()
        chica.drawImage(img, 0, 0, w, h)
        chica.getImageData(0, 0, 64, 40)
        window.sondas.push(performance.now() - a)
      })
    },
    svg,
    w,
    h,
  )
  await new Promise(r => setTimeout(r, 1000))
  const cdp = await browser.target().createCDPSession()
  const cpu = async tipo => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.filter(x => x.type === tipo).reduce((a, x) => a + x.cpuTime * 1000, 0)
  const antes = [await cpu('renderer'), await cpu('GPU')]
  await new Promise(r => setTimeout(r, seg * 1000))
  const [main, gpu] = [((await cpu('renderer')) - antes[0]) / seg, ((await cpu('GPU')) - antes[1]) / seg]
  const sondas = (await p.evaluate(() => window.sondas)).sort((a, b) => a - b)
  await p.close()
  return { 'app main ms/s': main, 'app gpu ms/s': gpu, 'app probe ms': sondas[sondas.length >> 1] ?? 0 }
}

const browser = await lanzar()
const conGpu = await lanzar(['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])])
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
    await p.close()
    Object.assign(fila, await comoApp(conGpu, guardarQuietas(svg)))
    fila.ok = fila['main ms/s'] <= BUDGET.main
    fila.warn = fila.layers > BUDGET.capas || area >= BUDGET.pantallas
    fila.lento = fila['app probe ms'] > BUDGET.sonda
    filas.push(fila)
  }
} finally {
  await browser.close()
  await conGpu.close()
}

console.table(filas.map(f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(1) : v]))))
const fuera = filas.filter(f => !f.ok)
for (const f of filas) if (f.warn) console.log(`warning: ${f.scene} has ${f.layers} layers and ${f['area (screens)'].toFixed(1)} screens of layer area (informational: > ${BUDGET.capas} layers or >= ${BUDGET.pantallas} screens)`)
for (const f of filas) if (f.lento) console.log(`warning: ${f.scene} takes ${f['app probe ms'].toFixed(1)} ms in the app's probe (> ${BUDGET.sonda}); around 4.5 the app holds it still, and slower machines get there first`)
console.log(fuera.length === 0 ? `OK: main thread within ${BUDGET.main} ms/s` : `Over budget (main thread > ${BUDGET.main} ms/s): ${fuera.map(f => f.scene).join(', ')}`)
process.exit(fuera.length === 0 || o['no-fail'] ? 0 : 1)
