import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { delimiter, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import puppeteer from 'puppeteer-core'

export const ROOT = resolve(import.meta.dirname, '..')
export const OUT = join(ROOT, 'out')
export const T0 = 1_763_300_000_000

const hooks = file => import(pathToFileURL(join(ROOT, 'hooks', file)).href)
export const comun = () => hooks('comun.ts')
export const registro = async () => (await hooks('temas.ts')).TEMAS
export const textos = async () => (await hooks('textos.ts')).TEXTOS

// Writes a file of traced outlines with every path in its shortest form.
export async function escribeRelieve(archivo, texto) {
  const { compacto } = await comun()
  writeFileSync(join(ROOT, 'hooks', archivo), texto.replace(/'(M[^']+)'/g, (_, d) => `'${compacto(d)}'`))
}

export async function escena(id) {
  const tema = (await registro())[id]
  if (tema === undefined) throw new Error(`Unknown theme "${id}". Available: ${Object.keys(await registro()).join(', ')}`)
  return tema.escena
}

// The chat band register.ts lays over a scene on desktop, at the default strength.
export async function conBanda(id, svg, nivel = 0.4) {
  const { banda } = await comun()
  const { muestra, refuerzo } = (await registro())[id]
  return svg.replace(/<\/svg>\s*$/, banda(muestra[0], nivel, refuerzo) + "</svg>")
}

export async function resolverTemas(ids) {
  const todos = Object.keys(await registro())
  const lista = ids.length === 0 || ids.includes('all') ? todos : ids
  for (const id of lista) if (!todos.includes(id)) throw new Error(`Unknown theme "${id}". Available: ${todos.join(', ')}`)
  return lista
}

export async function kit() {
  const { ESTADO_INICIAL, normalizar, siguiente } = await comun()
  const f = (contexto, limite, extra = {}) => normalizar({ contexto, contextoAntes: contexto, limite, limiteAntes: limite, ...extra })
  const medio = f(45, 50)
  const trabajando = siguiente(medio, T0 - 10_000, { trabajando: true })
  const evento = e => siguiente(medio, T0, { evento: e })
  const espera = siguiente(trabajando, T0 - 4_000, { espera: true })
  const inactivo = siguiente(medio, T0 - 4_000, { inactivo: true })
  const ayudantes = siguiente(trabajando, T0, { ayudantes: 3 })
  const salen = siguiente(siguiente(trabajando, T0 - 20_000, { ayudantes: 3 }), T0, { ayudantes: 0 })
  return { ESTADO_INICIAL, normalizar, siguiente, f, medio, trabajando, evento, espera, inactivo, ayudantes, salen }
}

export async function estados() {
  const k = await kit()
  return {
    nulo: k.ESTADO_INICIAL,
    bajo: k.f(5, 10),
    medio: k.medio,
    alto: k.f(90, 95),
    trabajando: k.trabajando,
    arranque: k.siguiente(k.medio, T0, { trabajando: true }),
    fugaz: k.evento('fugaz'),
    cometa: k.evento('cometa'),
    rayo: k.evento('rayo'),
    compacta: k.evento('compacta'),
    envio: k.evento('envio'),
    aprueba: k.evento('aprueba'),
    reprueba: k.evento('reprueba'),
    transicion: k.siguiente(k.f(10, 20), T0, { contexto: 80, limite: 90 }),
    espera: k.espera,
    inactivo: k.inactivo,
    ayudantes: k.ayudantes,
    salen: k.salen,
    sinclawd: { ...k.trabajando, clawd: false },
  }
}

const RUTAS = {
  win32: [
    ['PROGRAMFILES', 'Google/Chrome/Application/chrome.exe'],
    ['PROGRAMFILES(X86)', 'Google/Chrome/Application/chrome.exe'],
    ['LOCALAPPDATA', 'Google/Chrome/Application/chrome.exe'],
    ['PROGRAMFILES', 'Microsoft/Edge/Application/msedge.exe'],
    ['PROGRAMFILES(X86)', 'Microsoft/Edge/Application/msedge.exe'],
  ].map(([v, r]) => process.env[v] && join(process.env[v], r)),
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ],
  linux: ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable'].flatMap(n =>
    (process.env.PATH ?? '').split(delimiter).map(d => join(d, n)),
  ),
}

export function findChrome() {
  const env = process.env.CHROME_PATH
  if (env) {
    if (!existsSync(env)) throw new Error(`CHROME_PATH points to a missing file: ${env}`)
    return env
  }
  const hallado = (RUTAS[process.platform] ?? []).find(p => p && existsSync(p))
  if (!hallado) throw new Error('No Chrome or Edge found. Install one or set CHROME_PATH to its executable.')
  return hallado
}

export const lanzar = (args = []) =>
  puppeteer.launch({ executablePath: findChrome(), headless: true, args: ['--hide-scrollbars', ...(process.env.CI ? ['--no-sandbox'] : []), ...args] })

const GUIAS = `<div style="position:fixed;left:50%;top:0;bottom:0;width:760px;transform:translateX(-50%);border-left:1px dashed #fff4;border-right:1px dashed #fff4"></div><div style="position:fixed;left:50%;bottom:24px;width:760px;height:120px;transform:translateX(-50%);border:1px dashed #fff6;border-radius:14px"></div>`

export const pagina = (svg, guias = false) =>
  `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#000;overflow:hidden"><div style="width:100vw;height:100vh">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div>${guias ? GUIAS : ''}</body></html>`

export async function foto(browser, svg, { w = 1600, h = 1013, t = 0, guias = false, escala = 1, formato = 'png', calidad = 85, ruta, recorte } = {}) {
  const p = await browser.newPage()
  try {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: escala })
    await p.setContent(pagina(svg, guias), { waitUntil: 'load' })
    await p.evaluate(ms => {
      for (const a of document.getAnimations()) {
        a.pause()
        a.currentTime = ms
      }
      return new Promise(r => setTimeout(r, 60))
    }, t)
    const opciones = { type: formato, ...(formato === 'jpeg' ? { quality: calidad } : {}), ...(recorte ? { clip: recorte } : {}), ...(ruta ? { path: ruta } : {}) }
    return await p.screenshot(opciones)
  } finally {
    await p.close()
  }
}

export const carpeta = ruta => {
  mkdirSync(ruta, { recursive: true })
  return ruta
}
