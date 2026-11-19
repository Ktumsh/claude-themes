// node tools/scan.mjs [theme...]  Static checks on every theme in several states. No browser. Exit 1 on any failure.
import { XMLValidator } from 'fast-xml-parser'
import { escena, kit, resolverTemas, registro, T0, textos } from './lib.mjs'

// The app refuses a backdrop over 131 072 characters; this keeps a margin under it.
const MAX_CHARS = 122_000
const ids = await resolverTemas(process.argv.slice(2))
const { ESTADO_INICIAL, normalizar, siguiente, f, medio, trabajando, evento, espera, inactivo, ayudantes, salen } = await kit()

const estados = [
  ['null', ESTADO_INICIAL, 0],
  ['low 5/10', f(5, 10), 0],
  ['mid 45/50', medio, 0],
  ['high 90/95', f(90, 95), 0],
  ['working', trabajando, 0],
  ['working starts', siguiente(medio, T0, { trabajando: true }), 1000],
  ...['fugaz', 'cometa', 'rayo', 'compacta', 'envio'].map(e => [`event ${e}`, evento(e), 500]),
  ...[0, 1000, 3000].map(d => [`rise 10>80 20>90 +${d}`, siguiente(f(10, 20), T0, { contexto: 80, limite: 90 }), d]),
  ...[0, 1000, 3000].map(d => [`fall 80>10 90>20 +${d}`, siguiente(f(80, 90), T0, { contexto: 10, limite: 20 }), d]),
  ...[[100, 5, 3, 100, 'compacta'], [95, 5, 20, 90, 'compacta'], [0, 100, 100, 0, 'envio'], [0, 0, 100, 100, 'rayo']].map(([c0, l0, c1, l1, e]) => [
    `extreme working ${c0}>${c1} ${l0}>${l1} ${e}`,
    siguiente(siguiente(f(c0, l0), T0 - 10_000, { trabajando: true }), T0, { contexto: c1, limite: l1, evento: e }),
    500,
  ]),
  ['waiting', espera, 0],
  ['idle', inactivo, 0],
  ['3 helpers walking in', ayudantes, 1000],
  ['3 helpers walking out', salen, 1000],
  ['3 helpers, event and transition', siguiente(siguiente(siguiente(f(10, 20), T0 - 20_000, { trabajando: true, ayudantes: 3 }), T0 - 500, { espera: true }), T0, { contexto: 90, limite: 95, evento: 'rayo', ayudantes: 1 }), 500],
  ['working, Clawd off', { ...trabajando, clawd: false }, 0],
  ['old shape', normalizar({ contexto: 45, limite: 50, trabajando: false, evento: null }), 0],
  ['old shape, null context', normalizar({ contexto: null, limite: 30, trabajando: true, evento: 'rayo' }), 0],
]

function keyframesConVariable(css) {
  const malos = []
  const re = /@keyframes\s+([\w-]+)\s*\{/g
  let m
  while ((m = re.exec(css))) {
    let prof = 1
    let i = re.lastIndex
    while (prof > 0 && i < css.length) {
      if (css[i] === '{') prof++
      else if (css[i] === '}') prof--
      i++
    }
    if (/(?<![\w(])--[\w-]+\s*:/.test(css.slice(re.lastIndex, i))) malos.push(m[1])
  }
  return malos
}

// Features that freeze the whole backdrop in the desktop app (seen in other mods).
const CONGELAN = [
  [/light-dark\(/, 'light-dark()'],
  [/color-scheme/, 'color-scheme'],
  [/\spathLength=/, 'pathLength'],
  [/<animateMotion/, '<animateMotion>'],
  [/<image/, '<image>'],
]

function revisar(svg) {
  const fallos = []
  const raiz = svg.match(/<svg\b[^>]*>/)?.[0] ?? ''
  const css = [...svg.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(x => x[1]).join('')
  if (/@property/.test(svg)) fallos.push('@property')
  for (const [re, nombre] of CONGELAN) if (re.test(svg)) fallos.push(`${nombre} freezes the scene`)
  if (/url\(/.test(css)) fallos.push('url() inside <style> freezes the scene; use the fill or filter attribute')
  const malos = keyframesConVariable(css)
  if (malos.length > 0) fallos.push(`@keyframes animates a custom property (${malos.join(', ')})`)
  if (/\s(?:class|style)=/.test(raiz)) fallos.push('root <svg> has class or style')
  if (!/viewBox="0 0 1600 1000"/.test(raiz) || !/preserveAspectRatio="xMidYMid slice"/.test(raiz) || !/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(raiz)) fallos.push('root <svg> needs xmlns, viewBox="0 0 1600 1000" and preserveAspectRatio="xMidYMid slice"')
  if (/NaN|undefined|Infinity/.test(svg)) fallos.push('NaN, undefined or Infinity in the output')
  if (svg.length >= MAX_CHARS) fallos.push(`${svg.length} characters (limit ${MAX_CHARS})`)
  if (!/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(css)) fallos.push('missing prefers-reduced-motion rule')
  const xml = XMLValidator.validate(svg)
  if (xml !== true) fallos.push(`invalid XML: ${xml.err.msg} (line ${xml.err.line})`)
  return fallos
}

let total = 0
let malos = 0
const resumen = []
for (const id of ids) {
  const fn = await escena(id)
  let peor = 0
  const vistos = new Set()
  for (const [nombre, s, dt] of estados) {
    const svg = fn(s, T0 + dt)
    peor = Math.max(peor, svg.length)
    total++
    for (const fallo of revisar(svg)) {
      const clave = `${id}|${fallo}`
      if (vistos.has(clave)) continue
      vistos.add(clave)
      malos++
      console.log(`FAIL ${id} [${nombre}]: ${fallo}`)
    }
  }
  resumen.push(`${id.padEnd(11)} max ${String(peor).padStart(6)} chars`)
}

const T = await textos()
const registrados = Object.keys(await registro())
if (process.argv.length <= 2) {
  for (const id of registrados)
    for (const idioma of ['es', 'en'])
      if (!T[idioma].temas[id]?.nombre || !T[idioma].temas[id]?.descripcion) {
        malos++
        console.log(`FAIL ${id}: missing ${idioma} name or description in textos.ts`)
      }
}

console.log(resumen.join('\n'))
console.log(malos === 0 ? `OK: ${ids.length} themes, ${total} renders` : `${malos} failure(s)`)
process.exit(malos === 0 ? 0 : 1)
