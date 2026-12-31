// node tools/scan.mjs [theme...]  Static checks on every theme in several states. No browser. Exit 1 on any failure.
import { XMLValidator } from 'fast-xml-parser'
import { envolver } from '../hooks/quietas.ts'
import { escena, kit, resolverTemas, registro, T0, textos } from './lib.mjs'

// The app refuses a backdrop over 131 072 characters; this keeps a margin under it.
const MAX_CHARS = 122_000
// Where a scene shows still, the app rewrites its markup and drops it over 131 072.
const MAX_REWRITTEN = 131_072
const ids = await resolverTemas(process.argv.slice(2))
const { ESTADO_INICIAL, normalizar, siguiente, f, medio, trabajando, evento, espera, inactivo, ayudantes, salen } = await kit()

const estados = [
  ['null', ESTADO_INICIAL, 0],
  ['low 5/10', f(5, 10), 0],
  ['mid 45/50', medio, 0],
  ['high 90/95', f(90, 95), 0],
  ['working', trabajando, 0],
  ['working starts', siguiente(medio, T0, { trabajando: true }), 1000],
  ...['fugaz', 'cometa', 'rayo', 'compacta', 'envio', 'aprueba', 'reprueba'].map(e => [`event ${e}`, evento(e), 500]),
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

// Everything at once: a context jump, a limit jump, work, helpers on the move and an event. Only the length is checked here.
const cruces = []
for (const [c0, c1] of [[65, 35], [45, 90], [85, 95], [60, 50], [95, 25]])
  for (const [l0, l1] of [[15, 85], [85, 5]])
    for (const evento of [null, 'cometa', 'rayo'])
      for (const arranca of [false, true])
        for (const llegan of [true, false]) {
          const antes = siguiente(f(c0, l0), T0 - 20_000, { trabajando: !arranca, ayudantes: llegan ? 0 : 3 })
          const s = siguiente(antes, T0, { contexto: c1, limite: l1, trabajando: true, ayudantes: llegan ? 3 : 0, ...(evento ? { evento } : {}) })
          cruces.push([`${c0}>${c1} ${l0}>${l1} ${evento ?? 'no event'}, ${arranca ? 'work starts' : 'working'}, helpers ${llegan ? 'in' : 'out'}`, s])
        }
// Known to go over in those crossings: they warn until each scene is trimmed.
const AVISAN = []

function keyframes(css) {
  const bloques = []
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
    bloques.push([m[1], css.slice(re.lastIndex, i - 1)])
  }
  return bloques
}

// A keyframes block with 0% and 100% whose every property keeps one value still repaints every frame for nothing.
function sinCambio(cuerpo) {
  const valores = new Map()
  const paradas = new Set()
  for (const [, sel, decl] of cuerpo.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const p of sel.split(',')) paradas.add({ from: '0%', to: '100%' }[p.trim()] ?? p.trim())
    for (const d of decl.split(';')) {
      const i = d.indexOf(':')
      const prop = d.slice(0, i).trim()
      if (i < 0 || prop.startsWith('animation-')) continue
      valores.set(prop, (valores.get(prop) ?? new Set()).add(d.slice(i + 1).trim()))
    }
  }
  return paradas.has('0%') && paradas.has('100%') && valores.size > 0 && [...valores.values()].every(v => v.size === 1)
}

// Classes in a fragment that a rule animates. Only sees rules that name the class; step timing changes a few times a cycle.
const clasesAnimadas = (fragmento, css, conPasos = true) =>
  [...new Set([...fragmento.matchAll(/class="([^"]+)"/g)].flatMap(x => x[1].split(/\s+/)))].filter(c =>
    [...css.matchAll(new RegExp(`\\.${c}(?![\\w-])[^{}]*\\{([^}]*animation[^}]*)\\}`, 'g'))].some(m => conPasos || !/step/.test(m[1])),
  )

function subarbol(svg, id) {
  const i = svg.indexOf(` id="${id}"`)
  if (i < 0) return ''
  const ini = svg.lastIndexOf('<', i)
  const fin = svg.indexOf('>', i)
  if (svg[fin - 1] === '/') return svg.slice(ini, fin + 1)
  const tag = svg.slice(ini + 1).match(/^[\w-]+/)[0]
  const re = new RegExp(`<(/?)${tag}\\b[^>]*?(/?)>`, 'g')
  re.lastIndex = fin + 1
  let prof = 1
  for (let m; (m = re.exec(svg)); ) if ((prof += m[1] ? -1 : m[2] ? 0 : 1) === 0) return svg.slice(ini, re.lastIndex)
  return svg.slice(ini)
}

// Animating anything inside a <mask> re-rasterizes everything it masks on every frame (Storm 1.28.3: 118 ms/s).
function mascaraAnimada(svg, css) {
  const malas = new Set()
  for (const [mascara] of svg.matchAll(/<mask\b[\s\S]*?<\/mask>/g)) {
    const id = mascara.match(/id="([^"]+)"/)?.[1] ?? '?'
    if (/style="[^"]*animation/.test(mascara)) malas.add(id)
    for (const c of clasesAnimadas(mascara, css)) malas.add(`${id} .${c}`)
  }
  return [...malas]
}

// A <use> of content that animates smoothly repaints it every frame (Servers 1.28.5: 44-55 ms/s while work or context changed).
function usoAnimado(svg, css) {
  const malos = new Set()
  for (const id of new Set([...svg.matchAll(/<use\b[^>]*href="#([^"]+)"/g)].map(m => m[1])))
    for (const c of clasesAnimadas(subarbol(svg, id), css, false)) malos.add(`#${id} .${c}`)
  return [...malos]
}

// Features that freeze the whole backdrop in the desktop app (seen in other mods).
const CONGELAN = [
  [/light-dark\(/, 'light-dark()'],
  [/color-scheme/, 'color-scheme'],
  [/\spathLength=/, 'pathLength'],
  [/<animateMotion/, '<animateMotion>'],
  [/<image/, '<image>'],
]

// Estimated length after that rewrite: <rect/> becomes <rect></rect> and CSS is spelled out.
const cssLargo = css =>
  css
    .replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi, (_, h) => `rgb(${(h.length === 3 ? [...h].map(c => c + c) : h.match(/../g)).map(x => parseInt(x, 16)).join(', ')})`)
    .replace(/(?<![\d.])\.(?=\d)/g, '0.')
    .replace(/\s*([:;,{}])\s*/g, (_, c) => ({ '{': ' { ', '}': '; }\n' })[c] ?? `${c} `)
// It runs up to 1.5 % short of Chrome's own, and register.ts adds up to 1 700 (chat band, dusk tint, Clawd's phases).
const reescrito = svg =>
  1700 + Math.ceil(1.015 * svg
    .replace(/<style>([\s\S]*?)<\/style>/g, (_, c) => `<style>${cssLargo(c)}</style>`)
    .replace(/ style="([^"]*)"/g, (_, c) => ` style="${cssLargo(c)};"`)
    .replace(/<([\w-]+)([^<>]*)\/>/g, '<$1$2></$1>').length)

const largos = svg => [
  ...(svg.length >= MAX_CHARS ? [`${svg.length} characters (limit ${MAX_CHARS})`] : []),
  ...(reescrito(svg) >= MAX_REWRITTEN ? [`${reescrito(svg)} characters once the app rewrites it (limit ${MAX_REWRITTEN})`] : []),
]

// Desktop gets the scene with its still runs inside <pattern>s. Over these limits the app leaves it out or holds it still.
function envuelta(svg) {
  let q
  try {
    q = envolver(svg)
  } catch (e) {
    return [`hooks/quietas.ts cannot read this scene, so nothing in it is cached: ${e.message}`]
  }
  if (q === svg || q.length > MAX_CHARS) return []
  let [prof, nivel] = [0, 0]
  for (const [, cierra, sola] of q.matchAll(/<(\/?)[a-zA-Z][^<>]*?(\/?)>/g)) {
    if (cierra) nivel--
    else prof = Math.max(prof, nivel + 1)
    if (!cierra && !sola) nivel++
  }
  const cuenta = re => (q.match(re) ?? []).length
  const pinturas = cuenta(/[<:](?:pattern|mask|clipPath|marker)\b/g)
  const lazos = prof * Math.min(cuenta(/\bid\s*=/g), cuenta(/[<:](?:use|feImage)\b/g) + pinturas)
  return [
    ...(XMLValidator.validate(q) === true ? [] : ['invalid XML once its still runs are cached']),
    ...(reescrito(q) >= MAX_REWRITTEN ? [`${reescrito(q)} characters once cached and rewritten (limit ${MAX_REWRITTEN})`] : []),
    ...(pinturas > 256 ? [`${pinturas} patterns, masks and clip paths (limit 256)`] : []),
    ...(lazos > 4096 ? [`tag depth times links is ${lazos} (limit 4096)`] : []),
  ]
}

function revisar(svg) {
  const fallos = []
  const raiz = svg.match(/<svg\b[^>]*>/)?.[0] ?? ''
  const css = [...svg.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(x => x[1]).join('')
  if (/@property/.test(svg)) fallos.push('@property')
  for (const [re, nombre] of CONGELAN) if (re.test(svg)) fallos.push(`${nombre} freezes the scene`)
  if (/url\(/.test(css)) fallos.push('url() inside <style> freezes the scene; use the fill or filter attribute')
  const bloques = keyframes(css)
  const conVariable = bloques.filter(([, c]) => /(?<![\w(])--[\w-]+\s*:/.test(c)).map(([n]) => n)
  if (conVariable.length > 0) fallos.push(`@keyframes animates a custom property (${conVariable.join(', ')})`)
  const repetidos = [...new Set(bloques.filter(([n, c]) => bloques.some(([m, d]) => m === n && d !== c)).map(([n]) => n))]
  if (repetidos.length > 0) fallos.push(`two different @keyframes share a name (${repetidos.join(', ')}); the last one wins for both`)
  const fijos = bloques.filter(([, c]) => sinCambio(c)).map(([n]) => n)
  if (fijos.length > 0) fallos.push(`@keyframes never changes value (${fijos.join(', ')}); set that value without an animation`)
  if (/\bd\s*:\s*path\(/.test(css)) fallos.push('d:path() repaints every frame; crossfade fixed shapes (fundidoFijo)')
  const mascaras = mascaraAnimada(svg, css)
  if (mascaras.length > 0) fallos.push(`animation inside <mask> (${mascaras.join(', ')}) repaints everything it masks; crossfade fixed masks`)
  const usos = usoAnimado(svg, css)
  if (usos.length > 0) fallos.push(`<use> of animated content (${usos.join(', ')}) repaints every frame; copy the markup or animate the <use> itself`)
  if (/\s(?:class|style)=/.test(raiz)) fallos.push('root <svg> has class or style')
  if (!/viewBox="0 0 1600 1000"/.test(raiz) || !/preserveAspectRatio="xMidYMid slice"/.test(raiz) || !/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(raiz)) fallos.push('root <svg> needs xmlns, viewBox="0 0 1600 1000" and preserveAspectRatio="xMidYMid slice"')
  if (/NaN|undefined|Infinity/.test(svg)) fallos.push('NaN, undefined or Infinity in the output')
  fallos.push(...largos(svg))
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
  let peorReescrito = 0
  const vistos = new Set()
  for (const [nombre, s, dt] of estados) {
    const svg = fn(s, T0 + dt)
    peor = Math.max(peor, svg.length)
    peorReescrito = Math.max(peorReescrito, reescrito(svg))
    total++
    for (const fallo of [...revisar(svg), ...envuelta(svg)]) {
      const clave = `${id}|${fallo}`
      if (vistos.has(clave)) continue
      vistos.add(clave)
      malos++
      console.log(`FAIL ${id} [${nombre}]: ${fallo}`)
    }
  }
  let pasado = [0, '', []]
  for (const [nombre, s] of cruces) {
    const svg = fn(s, T0 + 500)
    const largo = reescrito(svg)
    peor = Math.max(peor, svg.length)
    peorReescrito = Math.max(peorReescrito, largo)
    total++
    const fallos = [...largos(svg), ...envuelta(svg)]
    if (fallos.length > 0 && largo > pasado[0]) pasado = [largo, nombre, fallos]
  }
  if (pasado[0] > 0) {
    const avisa = AVISAN.includes(id)
    if (!avisa) malos++
    console.log(`${avisa ? 'WARN' : 'FAIL'} ${id} [${pasado[1]}]: ${pasado[2].join('; ')}`)
  } else if (AVISAN.includes(id)) console.log(`NOTE ${id} fits in every crossing: take it out of AVISAN`)
  resumen.push(`${id.padEnd(11)} max ${String(peor).padStart(6)} chars, ${String(peorReescrito).padStart(6)} rewritten`)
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
