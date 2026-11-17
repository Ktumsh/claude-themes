// node tools/loops.mjs [theme...]  Finds infinite animations that jump when the cycle restarts. Exit 1 if any is not in loops-allow.json.
// Static: infinite, not alternate, 0% != 100% and opacity not 0 at both ends. Dynamic: transform/opacity compared 16 ms before and at the cycle end.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { escena, kit, lanzar, pagina, resolverTemas, T0 } from './lib.mjs'

const permitidos = JSON.parse(readFileSync(join(import.meta.dirname, 'loops-allow.json'), 'utf8'))
const ids = await resolverTemas(process.argv.slice(2))
const { f, medio, siguiente, evento } = await kit()
const estados = [
  medio,
  f(5, 0),
  siguiente(medio, T0 - 10_000, { trabajando: true }),
  siguiente(f(10, 20), T0, { contexto: 80, limite: 90 }),
  ...['fugaz', 'cometa', 'rayo', 'compacta', 'envio'].map(evento),
]

function bloques(css) {
  const out = {}
  const re = /@keyframes\s+([\w-]+)\s*\{/g
  let m
  while ((m = re.exec(css))) {
    let p = 1
    let i = re.lastIndex
    while (p > 0) {
      if (css[i] === '{') p++
      else if (css[i] === '}') p--
      i++
    }
    const pasos = {}
    for (const [, sel, dec] of css.slice(re.lastIndex, i - 1).matchAll(/([^{}]+)\{([^{}]*)\}/g))
      for (const s of sel.split(',').map(x => x.trim())) pasos[s === 'from' ? '0%' : s === 'to' ? '100%' : s] = dec.replace(/\s+/g, '').replace(/;$/, '')
    out[m[1]] = pasos
  }
  return out
}

const reglas = css =>
  [...css.replace(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map(([, sel, dec]) => ({ sel: sel.trim(), dec }))

function estatico(css, marcas) {
  const kf = bloques(css)
  for (const { sel, dec } of reglas(css)) {
    if (!/infinite/.test(dec) || /alternate/.test(dec)) continue
    const nombres = [...dec.matchAll(/animation-name:\s*([\w-]+)/g)].map(x => x[1])
    const corto = dec.match(/animation:\s*([^;]+)/)
    if (corto) nombres.push(...corto[1].split(/\s+/).filter(t => kf[t]))
    for (const n of nombres) {
      const k = kf[n]
      if (!k) continue
      const a = k['0%'] ?? ''
      const b = k['100%'] ?? ''
      const cero = x => /opacity:0(?![.\d])/.test(x)
      if ((a === b && a !== '') || (cero(a) && cero(b))) continue
      marcas.set(n, `static: ${sel} 0%{${a}} 100%{${b}}`)
    }
  }
}

function sonda() {
  const num = s => (s.match(/-?[0-9.]+(e-?[0-9]+)?/g) || []).map(Number)
  const r = []
  for (const a of document.getAnimations()) {
    const t = a.effect.getTiming()
    if (t.iterations !== Infinity) continue
    const el = a.effect.target
    const P = t.duration * (t.direction === 'alternate' ? 2 : 1)
    const fin = (Math.ceil(-t.delay / P) + 1) * P + t.delay
    const lee = x => {
      for (const b of document.getAnimations()) b.pause()
      a.currentTime = x
      const c = getComputedStyle(el)
      return [...num(c.transform === 'none' ? 'matrix(1,0,0,1,0,0)' : c.transform), +c.opacity]
    }
    const u = lee(fin - Math.min(16, P * 0.01))
    const v = lee(fin)
    const oculto = lee(fin - 1)[6] < 0.02 && v[6] < 0.01
    const d = oculto ? 0 : Math.max(...u.map((x, i) => Math.abs(x - v[i]) / (i < 4 ? 0.002 : i < 6 ? 0.5 : 0.02)))
    r.push([a.animationName, d])
  }
  return r
}

const browser = await lanzar()
const fallos = new Map()
const aceptados = new Set()
try {
  const p = await browser.newPage()
  await p.setViewport({ width: 1600, height: 1000 })
  for (const id of ids) {
    const fn = await escena(id)
    const marcas = new Map()
    const peor = new Map()
    for (const s of estados) {
      const svg = fn(s, T0 + 400)
      estatico([...svg.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(x => x[1]).join(''), marcas)
      await p.setContent(pagina(svg), { waitUntil: 'load' })
      for (const [n, d] of await p.evaluate(sonda)) peor.set(n, Math.max(peor.get(n) ?? 0, Number.isNaN(d) ? 99 : d))
    }
    for (const [n, d] of peor) if (d > 1) marcas.set(n, `${marcas.get(n) ? marcas.get(n) + '; ' : ''}jump at cycle end ${d.toFixed(1)}x the threshold`)
    for (const [n, motivo] of marcas) {
      const clave = `${id}|${n}`
      if (permitidos[clave]) aceptados.add(clave)
      else fallos.set(clave, motivo)
    }
  }
} finally {
  await browser.close()
}

for (const [clave, motivo] of fallos) console.log(`JUMP ${clave}: ${motivo}`)
console.log(`${aceptados.size} accepted in loops-allow.json`)
console.log(fallos.size === 0 ? 'OK: every infinite animation closes its cycle' : `${fallos.size} infinite animation(s) jump when the cycle restarts`)
process.exit(fallos.size === 0 ? 0 : 1)
