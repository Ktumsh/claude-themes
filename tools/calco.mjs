// node tools/calco.mjs [theme...] [--states trabajando,...|all] [--sizes 1920x1040,2560x1400] [--limit 5]
// Draws each scene as the app does (an <img> on a canvas) with and without hooks/quietas.ts, animations paused, and compares.
// Fails when a 16x16 block differs by more than --limit levels on average, or when something animated ended up in the cache.
// At widths other than 1920 and 2560 the cached parts are resampled: expect up to about 15 there, a slight softening.
import { parseArgs } from 'node:util'
import { envolver } from '../hooks/quietas.ts'
import { conBanda, escena, estados, lanzar, resolverTemas, T0 } from './lib.mjs'

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { states: { type: 'string', default: 'trabajando' }, sizes: { type: 'string', default: '1920x1040' }, limit: { type: 'string', default: '5' } },
})
const todos = await estados()
const nombres = o.states === 'all' ? Object.keys(todos) : o.states.split(',')
const pausa = svg => svg.replace('</style>', '*{animation-play-state:paused!important}</style>')

const browser = await lanzar()
const filas = {}
let malos = 0
let n = 0
try {
  const p = await browser.newPage()
  await p.evaluate(() => {
    const pinta = async (svg, w, h) => {
      const d = new DOMParser().parseFromString(svg, 'image/svg+xml')
      d.documentElement.setAttribute('width', w)
      d.documentElement.setAttribute('height', h)
      const img = new Image()
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(d))}`
      await img.decode()
      const g = new OffscreenCanvas(w, h).getContext('2d', { alpha: false })
      g.drawImage(img, 0, 0, w, h)
      return g.getImageData(0, 0, w, h).data
    }
    window.compara = async (antes, luego, w, h) => {
      const [a, b] = [await pinta(antes, w, h), await pinta(luego, w, h)]
      const L = 16
      let [suma, peor, donde] = [0, 0, '']
      for (let y = 0; y + L <= h; y += L)
        for (let x = 0; x + L <= w; x += L) {
          let k = 0
          for (let j = 0; j < L; j++)
            for (let i = 0, q = ((y + j) * w + x) * 4; i < L * 4; i++, q++) k += Math.abs(a[q] - b[q])
          suma += k
          if (k / (L * L * 3) > peor) [peor, donde] = [k / (L * L * 3), `${x},${y}`]
        }
      return { mean: +(suma / (w * h * 3)).toFixed(3), 'worst block': +peor.toFixed(1), at: donde }
    }
    window.animados = svg => {
      const d = document.createElement('div')
      d.innerHTML = svg
      document.body.append(d)
      const malos = [...d.querySelectorAll('pattern[id^=qt] *')].filter(e => getComputedStyle(e).animationName !== 'none' || getComputedStyle(e).mixBlendMode !== 'normal').length
      d.remove()
      return malos
    }
  })
  for (const id of await resolverTemas(positionals))
    for (const e of nombres) {
      const antes = await conBanda(id, (await escena(id))(todos[e], T0))
      const luego = envolver(antes)
      const animados = await p.evaluate(s => animados(s), luego)
      for (const t of o.sizes.split(',')) {
        const [w, h] = t.split('x').map(Number)
        const r = await p.evaluate((a, b, w, h) => compara(a, b, w, h), pausa(antes), pausa(luego), w, h)
        const mal = r['worst block'] > Number(o.limit) || animados > 0
        n++
        malos += mal
        if (mal || nombres.length === 1) filas[`${id}:${e} ${t}`] = { cached: (luego.match(/<pattern id="qt/g) ?? []).length, animated: animados, ...r, ok: !mal }
      }
    }
} finally {
  await browser.close()
}
if (Object.keys(filas).length > 0) console.table(filas)
console.log(malos === 0 ? `OK: ${n} comparisons` : `${malos} of ${n} comparisons differ`)
process.exit(malos === 0 ? 0 : 1)
