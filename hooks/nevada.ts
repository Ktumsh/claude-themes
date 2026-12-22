import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'
import { AMBAR, azar, discoLunar, ease, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, tiempoDe, TRANS_MS, transcurrido, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(97)

type P = [number, number]
type G = (x: number) => number

const R = Math.round
const f1 = (v: number) => +v.toFixed(1)
const xy = (p: P) => `${R(p[0])} ${R(p[1])}`
const xy1 = (p: P) => `${f1(p[0])} ${f1(p[1])}`
const linea = (pts: P[]) => pts.map(xy).join('L')
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerpP = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const al = (a: number) => (r() * 2 - 1) * a

const K_VIENTO = 2.4
const RISE = [10, 20, 28, 36]
const LEAN = [-0.8, -1.2, -1.8]
const SWAY = [0, 0.9, 1.2]
const BASE_Y = [640, 712, 770]
const FX = 1252
const FY = 774
const MX = 1236
const MY = 262
const MR = 36

const campana = (t: number) => (t >= 1 ? 0 : (1 - t * t) ** 2)
type Duna = [number, number, number]
const duna = (x: number, [x0, w, h]: Duna) => {
  const u = (x - x0) / w
  return h * campana(u < 0 ? -u / 0.38 : u)
}
const terreno = (base: number, ondas: [number, number, number][], dunas: Duna[], pozos: number[] = []): G => x =>
  base + ondas.reduce((a, [amp, lam, f]) => a + amp * Math.sin(x / lam + f), 0) - dunas.reduce((a, d) => a + duna(x, d), 0) + pozos.reduce((a, p) => a + 6 * campana(Math.abs(x - p) / 50), 0)

const XS_CER = [60, 305, 1105, 1525]
const gf = terreno(624, [[3, 97, 1], [1.5, 37, 4]], [[260, 230, 9], [760, 280, 11], [1240, 240, 8]])
const gm = terreno(690, [[3.5, 113, 2], [1.8, 43, 0]], [[150, 210, 12], [560, 270, 15], [990, 250, 12], [1360, 230, 17]], [230, 700, 1030, 1440])
const gy = terreno(746, [[2.5, 89, 3], [1.6, 35, 1]], [[160, 290, 26], [440, 230, 13], [740, 330, 19], [1010, 190, 15], [1450, 210, 30]], XS_CER)
const gd = terreno(912, [[3, 120, 0.5], [2, 47, 2]], [[300, 420, 72], [1500, 300, 60]])

const muestras = (g: G, paso = 22) => {
  const pts: P[] = []
  for (let x = -40; x <= 1640; x += paso) pts.push([x, g(x)])
  return pts
}
const SUELOS = [gf, gm, gy, gd].map(g => compactar(`M${linea(muestras(g))}L1640 1130L-40 1130Z`))

// Pasa un path absoluto (M L Q C S Z) a comandos relativos para ahorrar caracteres.
function compactar(d: string) {
  let out = ''
  let ultimo = ''
  let [cx, cy, sx, sy] = [0, 0, 0, 0]
  let previo = ''
  const num = (v: number) => {
    const t = String(+v.toFixed(1))
    return t.startsWith('0.') ? t.slice(1) : t.startsWith('-0.') ? '-' + t.slice(2) : t
  }
  const emitir = (t: string, pegado: boolean) => {
    out += pegado || t.startsWith('-') || (t.startsWith('.') && ultimo.includes('.')) ? t : ' ' + t
    ultimo = t
  }
  for (const [, cmd, args] of d.matchAll(/([MLQCSZ])([^MLQCSZ]*)/g)) {
    const v = (args!.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    if (cmd === 'Z') {
      out += 'z'
      ultimo = ''
      ;[cx, cy] = [sx, sy]
      previo = 'z'
      continue
    }
    const paso = cmd === 'C' ? 6 : cmd === 'Q' || cmd === 'S' ? 4 : 2
    for (let k = 0; k < v.length; k += paso) {
      const letra = cmd === 'M' && k === 0 ? (out === '' ? 'M' : 'm') : cmd === 'M' ? 'l' : cmd!.toLowerCase()
      const rel = v.slice(k, k + paso).map((x, i) => num(x - (i % 2 ? cy : cx)))
      if (letra !== 'm' && letra !== 'M' && rel.every(t => +t === 0)) continue
      const implicita = letra === previo || (previo === 'm' && letra === 'l')
      if (!implicita) {
        out += letra
        ultimo = ''
      }
      rel.forEach((t, i) => emitir(t, !implicita && i === 0))
      previo = letra
      cx = v[k + paso - 2]!
      cy = v[k + paso - 1]!
      if (cmd === 'M' && k === 0) [sx, sy] = [cx, cy]
    }
  }
  return out
}

type Rama = { s: number; r0: P; c: P; t: P; len: number; grumos: [number, number, number][] }
type Piso = { sil: string; ramas: Rama[] }
type Item = { x: number; H: number; W: number }

const bez = (a: P, c: P, b: P, u: number): P => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]]
const suaveAbierto = (pts: P[]) => {
  const m = (a: P, c: P): P => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]
  let d = ''
  for (let i = 0; i < pts.length - 1; i++) d += `Q${xy(pts[i]!)} ${xy(m(pts[i]!, pts[i + 1]!))}`
  return d + `L${xy(pts[pts.length - 1]!)}`
}

// Abeto nevado: pisos asimétricos de ramas arqueadas que cuelgan sobre el piso de abajo, punta desnuda.
function arbol(it: Item, base: number, nb: number, festones: number, nucleo = 0.3) {
  const { x: xb, H, W } = it
  const top = base - H
  const inc = n(-0.025, 0.025)
  const xc = (y: number) => xb + inc * (base - y)
  const fondo = base - H * 0.07
  const ancho = (y: number) => (W / 2) * clamp((y - top) / (fondo - top)) ** 1.02
  const pesos = Array.from({ length: nb }, () => n(0.75, 1.25))
  const suma = pesos.reduce((a, b) => a + b, 0)
  const ys: number[] = []
  let acc = 0
  for (const p of pesos) {
    ys.push(top + H * 0.035 + (fondo - top - H * 0.035) * (acc / suma) ** 1.4)
    acc += p
  }
  const tw = Math.max(1.4, W * 0.03)
  const lados: Record<number, P[]> = { [-1]: [], [1]: [] }
  const pisos: Piso[] = ys.map((y0, k) => {
    const sep = k + 1 < nb ? ys[k + 1]! - y0 : (fondo - y0) * 0.9 + 6
    const f = k / (nb - 1)
    let sil = ''
    const ramas: Rama[] = []
    for (const s of [-1, 1]) {
      const y = y0 + al(sep * 0.2)
      const len = Math.max(4, k > 2 ? sep * 0.62 : 0, ancho(y + sep * 0.6) * n(0.84, 1.1))
      const caida = Math.tan(((n(6, 16) + f * n(16, 28)) * Math.PI) / 180)
      const x0 = xc(y)
      const r0: P = [x0, y]
      const t: P = [x0 + s * len, y + len * caida]
      const c: P = [x0 + s * len * n(0.4, 0.55), y + len * caida * 0.3 - len * n(0.06, 0.13)]
      const hondo = Math.max(3, Math.min(len * 1.3, sep * n(1.5, 1.85)))
      let borde = `L${xy([t[0] + s * len * 0.02, t[1] + hondo * 0.05])}`
      const marcas = Array.from({ length: festones }, (_, j) => 1 - (j + n(0.2, 0.8)) / (festones + 0.3))
      for (const u of marcas) {
        const p = bez(r0, c, t, u)
        const prof = hondo * (0.2 + 0.8 * (1 - u) ** 1.1)
        const q = bez(r0, c, t, u + 0.45 / (festones + 0.3))
        borde += `Q${xy([q[0], q[1] + prof * n(0.95, 1.15)])} ${xy([p[0], p[1] + prof * n(0.6, 0.75)])}` + (r() < 0.45 ? `L${xy([p[0] + s * 1.5, p[1] + prof * 0.85])}L${xy([p[0] - s * 1.5, p[1] + prof * 0.55])}` : '')
      }
      sil += `M${xy([x0, y - 1.5])}Q${xy(c)} ${xy(t)}${borde}L${xy([x0, y + hondo])}Z`
      lados[s]!.push([x0 + s * len * n(0.42, 0.52), y + len * caida * 0.45 + hondo * 0.5])
      const ng = 2 + Math.floor(r() * 3)
      ramas.push({ s, r0, c, t, len, grumos: Array.from({ length: ng }, () => [n(0.12, 0.85), n(0.12, 0.3), n(0.55, 1.25)] as [number, number, number]) })
    }
    return { sil: compactar(sil), ramas }
  })
  // Masa interior de follaje que llena el hueco entre pisos: la copa se lee densa y sin cielo entre ramas.
  const pie = (s: number): P => [xc(fondo) + s * ancho(fondo) * Math.max(nucleo, 0.4), fondo + H * 0.02]
  const ralo = (ps: P[]) => ps.filter((_, i) => i % 2 === 1 || i === ps.length - 1)
  const masa: P[] = [[xc(top), top + H * 0.03], ...ralo(lados[-1]!), pie(-1), pie(1), ...ralo(lados[1]!).reverse()]
  let copa = `M${xy(masa[0]!)}`
  for (let i = 1; i <= masa.length; i++) {
    const a = masa[i - 1]!, b = masa[i % masa.length]!
    const ab: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const fuera = -Math.sign(ab[0] - xc(ab[1])) * Math.min(8, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.1)
    copa += `Q${xy([ab[0] + fuera, ab[1]])} ${xy(b)}`
  }
  const tronco = compactar(`M${R(xc(top) - 0.4)} ${R(top + H * 0.012)}L${R(xc(base) - tw)} ${R(base)}L${R(xc(base) + tw)} ${R(base)}L${R(xc(top) + 0.4)} ${R(top + H * 0.012)}Z` + copa + 'Z')
  return { tronco, pisos }
}

// Nieve sobre la rama: grumos que siguen el arco, más gruesa en los dos tercios internos, labio redondo en la punta y bordes que cuelgan.
function nieveRama(b: Rama, v: number, k: number, puntos: number) {
  const T = (1.2 + b.len * k) * v
  const bulto = (u: number) => b.grumos.reduce((a, [cu, w, h]) => a + h * Math.exp(-(((u - cu) / w) ** 2)), 0)
  const arriba: P[] = Array.from({ length: puntos }, (_, i) => {
    const u = (i / (puntos - 1)) * 0.97
    const p = bez(b.r0, b.c, b.t, u)
    return [p[0], p[1] - T * (0.35 + 0.65 * Math.min(1.3, bulto(u))) * (1 - 0.55 * u ** 3)]
  })
  arriba.push([b.t[0] + b.s * T * 0.32, b.t[1] - T * 0.05], [b.t[0] + b.s * T * 0.12, b.t[1] + T * 0.32])
  const abajo: P[] = [0.78, 0.45, 0.12].map(u => {
    const p = bez(b.r0, b.c, b.t, u)
    return [p[0], p[1] + 1 + T * 0.32 * Math.min(1, bulto(u)) * (u > 0.2 ? 1 : 0.3)]
  })
  const ini = bez(b.r0, b.c, b.t, 0)
  return `M${xy([ini[0], ini[1] + 1])}${suaveAbierto([...arriba, ...abajo, [ini[0], ini[1] + 1]])}Z`
}
const nivel = (c: number) => Math.max(0.14, Math.round(c * 4) / 4)

const azarItems = (xs: number[], h: [number, number], w: [number, number]): Item[] =>
  xs.map(x => {
    const H = n(h[0], h[1])
    return { x, H, W: H * n(w[0], w[1]) }
  })
const bosque = (items: Item[], g: G, hundir: number, alto: number, festones: number, nucleo: number) =>
  items.map(it => arbol(it, g(it.x) + hundir, Math.max(6, Math.min(13, Math.round(it.H / alto))), festones, nucleo))
type Bosque = ReturnType<typeof bosque>

const ITEMS_LEJ = azarItems([130, 215, 420, 500, 660, 780, 940, 1190, 1330], [150, 235], [0.36, 0.42])
const LEJ = bosque(ITEMS_LEJ, gf, 14, 42, 1, 0.62)
const ITEMS_MED = azarItems([70, 230, 410, 700, 930, 1030, 1440], [280, 420], [0.4, 0.46])
const MED = bosque(ITEMS_MED, gm, 20, 44, 2, 0.42)
const ITEMS_CER: Item[] = [
  { x: 60, H: 790, W: 300 },
  { x: 305, H: 570, W: 222 },
  { x: 1105, H: 380, W: 148 },
  { x: 1525, H: 800, W: 292 },
]
const CER = ITEMS_CER.map(it => arbol(it, gy(it.x) + 24, Math.max(9, Math.min(12, Math.round(it.H / 62))), 4, 0.36))
const RAMA_ALUD = CER[1]!.pisos[5]!.ramas.find(b => b.s > 0)!
const PUNTA_ALUD: P = [RAMA_ALUD.t[0] - 5, RAMA_ALUD.t[1] - 5]
const PINO_FOGATA = CER[2]!.tronco + CER[2]!.pisos.map(p => p.sil).join('')

// Árboles de atrás hacia adelante. Los cercanos van piso por piso, de abajo hacia arriba, para que el follaje que cuelga tape la nieve del piso inferior.
const nieveDe = (ramas: Rama[], s: number, v: number, k: number, puntos: number) => compactar(ramas.filter(r => r.s === s).map(r => nieveRama(r, v, k, puntos)).join(''))
const dibujarBosque = (b: Bosque, v: number, k: number, puntos: number, [oscuro, follaje]: [string, string], luz: [string, string] | null, porPiso: boolean, extra = '') =>
  b.map(a => {
    const pisos = [...a.pisos].reverse()
    const nieve = (ramas: Rama[]) => (luz ? `<path${extra} d="${nieveDe(ramas, -1, v, k, puntos)}" fill="${luz[0]}"/><path${extra} d="${nieveDe(ramas, 1, v, k, puntos)}" fill="${luz[1]}"/>` : '')
    return porPiso
      ? `<path d="${a.tronco}" fill="${oscuro}"/>` + pisos.map(p => `<path d="${p.sil}" fill="${follaje}"/>${nieve(p.ramas)}`).join('')
      : `<path d="${a.tronco}" fill="${oscuro}"/><path d="${pisos.map(p => p.sil).join('')}" fill="${follaje}"/>${nieve(pisos.flatMap(p => p.ramas))}`
  }).join('')

// Cara de sotavento en sombra, más honda donde la pendiente es mayor.
function relieve(g: G, prof: number) {
  const sombras: string[] = []
  let tipo = 0
  let pts: [number, number, number][] = []
  const cerrar = () => {
    if (tipo < 0 && pts.length > 3) sombras.push(compactar(`M${linea(pts.map(([x, y]) => [x, y]))}L${linea(pts.map(([x, y, d]): P => [x, y + d]).reverse())}Z`))
    pts = []
  }
  for (let x = -40; x <= 1640; x += 16) {
    const s = (g(x + 3) - g(x - 3)) / 6
    const t = s < -0.025 ? -1 : s > 0.025 ? 1 : 0
    if (t !== tipo) {
      cerrar()
      tipo = t
    }
    if (tipo) pts.push([x, g(x) - 0.5, prof * clamp((Math.abs(s) - 0.025) / 0.28)])
  }
  cerrar()
  return { sombras }
}
const RELIEVES = [gy, gd].map((g, i) => relieve(g, [46, 62][i]!))

const sombraArbol = (x: number, g: G, H: number, W: number) => {
  const L = H * 0.62
  const top: P[] = []
  const bot: P[] = []
  for (let i = 0; i <= 7; i++) {
    const u = i / 7
    const xi = x + W * 0.05 - u * (L + W * 0.05)
    const y0 = g(xi) + 3 + u * L * 0.2
    const copa = u < 0.24 ? 0.08 + 0.92 * (u / 0.24) ** 2 : ((1 - u) / 0.76) ** 0.85 * (0.74 + 0.26 * Math.abs(Math.sin(u * 9 + x)))
    top.push([xi, y0 - W * 0.04 * copa])
    bot.push([xi, y0 + W * 0.17 * copa])
  }
  return compactar(`M${linea(top)}L${linea(bot.reverse())}Z`)
}
const SOMBRAS_MED = `<path d="${ITEMS_MED.map(it => sombraArbol(it.x, gm, it.H, it.W)).join('')}"/>`
const SOMBRAS_CER = ITEMS_CER.map(it => `<path d="${sombraArbol(it.x, gy, it.H, it.W)}"/>`).join('')

const suavizar = (pts: P[]) => {
  const m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  let d = `M${xy1(m(pts[pts.length - 1]!, pts[0]!))}`
  pts.forEach((p, i) => (d += `Q${xy1(p)} ${xy1(m(p, pts[(i + 1) % pts.length]!))}`))
  return d + 'Z'
}

function quebrar(claves: P[], amp: number): P[] {
  let pts = claves
  for (let k = 0; k < 2; k++) {
    const sig: P[] = [pts[0]!]
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1])
      sig.push([(a[0] + b[0]) / 2 + al(0.05 * largo), (a[1] + b[1]) / 2 + al(amp * largo)], b)
    }
    pts = sig
  }
  return pts
}
const CLAVES_SIERRA: P[] = [[-40, 500], [30, 476], [95, 458], [190, 412], [250, 384], [330, 338], [360, 350], [418, 380], [490, 416], [560, 446], [600, 452], [700, 430], [770, 452], [880, 474], [950, 446], [1010, 424], [1110, 444], [1170, 432], [1270, 402], [1320, 384], [1386, 364], [1440, 392], [1490, 412], [1575, 450], [1640, 466]]
const SIERRA = quebrar(CLAVES_SIERRA, 0.06)
const CUMBRES = CLAVES_SIERRA.filter((p, k) => k > 0 && k < CLAVES_SIERRA.length - 1 && p[1] < CLAVES_SIERRA[k - 1]![1] && p[1] < CLAVES_SIERRA[k + 1]![1])
const SOMBRA_SIERRA = (() => {
  let d = ''
  for (let k = 1; k < CLAVES_SIERRA.length - 1; k++) {
    const [izq, cima, der] = [CLAVES_SIERRA[k - 1]!, CLAVES_SIERRA[k]!, CLAVES_SIERRA[k + 1]!]
    if (!(cima[1] < izq[1] && cima[1] < der[1])) continue
    const alto = 660 - cima[1]
    const espolon = quebrar([0, 0.3, 0.62, 1].map((t): P => [cima[0] + alto * 0.36 * t + al(6), cima[1] + t * alto]), 0.12).slice(1)
    d += `M${linea(SIERRA.slice(4 * (k - 1), 4 * k + 1))}L${linea(espolon)}L${izq[0] - (660 - izq[1]) * 0.6} 660Z`
  }
  return d
})()
// Nieve sobre la línea de nieves: paños que bajan entre muescas donde asoma la roca.
function manto(nivel: number, muescas: [number, number][], ola: number) {
  const f = r() * 6
  const xs = [-60, ...muescas.map(m => m[0]), 1720]
  const base = (x: number) => {
    const k = xs.findIndex(v => v > x)
    const [a, b] = [xs[k - 1]!, xs[k]!]
    return nivel + 46 * Math.sin((Math.PI * (x - a)) / (b - a)) ** 1.6 * Math.min(1, (b - a) / 160) + ola * (Math.sin(x / 150 + f) + 0.6 * Math.sin(x / 61 + f * 3) + 0.3 * Math.sin(x / 23 + f * 5))
  }
  const borde: P[] = []
  let i = 0
  for (let x = -60; x < 1680; ) {
    const muesca = muescas[i]
    if (muesca && x > muesca[0] - 24) {
      const [mx, h] = muesca
      const w = 9 + r() * 7
      const y0 = base(mx)
      borde.push([mx - w * 1.6, base(mx - w * 1.6)], [mx - w * 0.9, y0 - h * 0.3], [mx - w * 0.5, y0 - h * 0.45], [mx - w * 0.2, y0 - h * 0.85], [mx + al(2), y0 - h], [mx + w * 0.25, y0 - h * 0.7], [mx + w * 0.55, y0 - h * 0.5], [mx + w, y0 - h * 0.2], [mx + w * 1.6, base(mx + w * 1.6)])
      x = mx + w * 1.6 + 10
      i++
      continue
    }
    borde.push([x, base(x) + al(4)])
    x += 11 + r() * 14
  }
  return compactar(`M-60 300L1720 300L1720 ${R(base(1719))}L${linea(borde.reverse())}Z`)
}
const MANTO = manto(468, [[150, 40], [282, 58], [404, 46], [530, 30], [668, 36], [990, 34], [1150, 30], [1300, 52], [1418, 44], [1530, 36]], 8)
const ARISTAS = CUMBRES.flatMap(c => {
  const alto = 600 - c[1]
  return Array.from({ length: 3 + Math.floor(r() * 2) }, (_, i) => {
    const sx = c[0] + (i - 0.6) * n(22, 38) + al(6)
    const sy = SIERRA.reduce((m, p) => (Math.abs(p[0] - sx) < Math.abs(m[0] - sx) ? p : m))[1] + 6
    const len = alto * n(0.25, 0.55)
    const lean = n(0.15, 0.5) * (i > 0 ? 1 : -1)
    const w = n(2.2, 4.5)
    const fin: P = [sx + lean * len, sy + len]
    const med: P = [sx + lean * len * 0.45 + al(5), sy + len * 0.5]
    return `M${sx.toFixed(0)} ${sy.toFixed(0)}Q${xy([med[0] + w, med[1]])} ${xy(fin)}Q${xy([med[0] - w, med[1]])} ${sx.toFixed(0)} ${sy.toFixed(0)}Z`
  })
}).join('')
const espinas = (base: G, fondo: number, wMin: number, wMax: number, hMin: number, hMax: number) => {
  let d = `M-40 ${fondo}L-40 ${R(base(-40))}`
  for (let x = -40; x < 1640; ) {
    const w = n(wMin, wMax)
    const h = r() < 0.14 ? n(hMax, hMax * 1.5) : n(hMin, hMax)
    d += `L${R(x + w / 2)} ${R(base(x + w / 2) - h)}L${R(x + w)} ${R(base(x + w))}`
    x += w
  }
  return compactar(d + `L1640 ${fondo}Z`)
}
const BOSQUE_SIERRA = espinas(x => 552 + 12 * Math.sin(x / 97 + 1) + 6 * Math.sin(x / 41), 660, 10, 19, 6, 15)
const LOMAS = espinas(x => 590 + 14 * Math.sin(x / 170 + 2) + 8 * Math.sin(x / 73), 680, 9, 17, 9, 22)
const VENTISCAS = [...CUMBRES].sort((a, b) => a[1] - b[1]).slice(0, 3).map(([x, y], i) => {
  const l = [170, 130, 110][i]!
  return `M${x} ${y - 1}C${x - l * 0.2} ${y - 16} ${x - l * 0.55} ${y - 26} ${x - l} ${y - 20}C${x - l * 0.7} ${y - 8} ${x - l * 0.35} ${y + 4} ${x} ${y + 8}Z`
})

const ESTRELLAS = Array.from({ length: 36 }, (_, i) => ({ x: n(0, 1600), y: n(6, 450), r: n(0.5, 1.5), c: i % 3, d: n(0, 9) })).filter(e => Math.hypot(e.x - MX, e.y - MY) > 140)

const LUNA = discoLunar(MR, { mar: '#878d9e', opMar: '.45', raya: '#f6f8ff', ancho: '.9', brillo: '#fbfcff', aro: '#f2f5fc', crater: '#8d93a3' })
const SOMBRA_LUNA = `M0 ${-MR - 8}A${MR + 8} ${MR + 8} 0 0 0 0 ${MR + 8}V${MR}A${R(MR * 0.52)} ${MR} 0 0 1 0 ${-MR}Z`

const copos = (k: number, rr: [number, number], dur: [number, number]) =>
  Array.from({ length: k }, () => ({ x: n(-200, 1800), r: n(rr[0], rr[1]), dx: n(-35, 35), dur: n(dur[0], dur[1]), d: n(0, 24) }))
const C_LEJ = copos(18, [0.8, 1.5], [13, 22])
const C_MED = copos(11, [1.6, 2.6], [8, 13])
const C_CER = copos(8, [3, 4.6], [5.5, 8.5])
const X_LEJ = copos(12, [1.2, 2], [12, 20])
const X_MED = copos(8, [2.4, 3.6], [7, 11])
const X_CER = copos(9, [4.6, 6.6], [4.5, 7])

type Copo0 = ReturnType<typeof copos>[number]
const ALTO_NUBE = 300
const CICLO = 1000 + ALTO_NUBE + 40
function agrupar(base: Copo0[], extra: Copo0[], nc: number, ancho: number) {
  const orden = [...base].sort((a, b) => a.x - b.x)
  const tam = Math.ceil(orden.length / nc)
  const prom = (g: Copo0[], f: (c: Copo0) => number) => g.reduce((a, c) => a + f(c), 0) / g.length
  const grupos = Array.from({ length: nc }, (_, i) => orden.slice(i * tam, (i + 1) * tam)).filter(g => g.length)
  const res = grupos.map((g, i) => ({
    cx: prom(g, c => c.x),
    h: ancho / 2,
    k: ancho / Math.max(1, Math.max(...g.map(c => c.x)) - Math.min(...g.map(c => c.x))),
    dur: CICLO / prom(g, c => 1100 / c.dur),
    dx: (prom(g, c => c.dx) * CICLO) / 1100,
    d: g[0]!.d,
    quieto: 520 + ((i * 263) % 520),
    base: g,
    extra: [] as Copo0[],
  }))
  for (const e of extra) res.reduce((m, g) => (Math.abs(g.cx - e.x) < Math.abs(m.cx - e.x) ? g : m)).extra.push(e)
  return res
}
const NUBE_LEJ = agrupar(C_LEJ, X_LEJ, 4, 340)
const NUBE_MED = agrupar(C_MED, X_MED, 3, 380)
const NUBE_CER = agrupar(C_CER, X_CER, 2, 420)

const roca = (x: number, y: number, w: number, h: number) => {
  const cy = y - h * 0.48
  const pts: P[] = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + n(-0.2, 0.2)) / 8) * Math.PI * 2
    const rr = n(0.86, 1.1)
    return [x + (w / 2) * rr * Math.cos(a), Math.min(y + 1, cy + (h / 2) * rr * Math.sin(a))]
  })
  const arriba = pts.filter(p => p[1] < cy - h * 0.12).sort((a, b) => a[0] - b[0])
  const izq = arriba[0]!, der = arriba[arriba.length - 1]!
  const tapa = `M${xy1([izq[0] - 1, izq[1] + 1])}` + arriba.map(p => `L${xy1([p[0], p[1] - 1.6])}`).join('') + `L${xy1([der[0] + 1, der[1] + 1.5])}Q${xy1([(izq[0] + der[0]) * 0.5 + w * 0.14, cy - h * 0.22])} ${xy1([(izq[0] + der[0]) / 2 - w * 0.04, cy - h * 0.3])}Q${xy1([izq[0] + w * 0.12, cy - h * 0.16])} ${xy1([izq[0] - 1, izq[1] + 1])}Z`
  return { cuerpo: compactar(suavizar(pts)), tapa: compactar(tapa) }
}
const ROCAS_ATRAS = ([[-66, -3, 19, 10], [-42, -12, 18, 9], [-13, -15, 17, 8], [17, -14, 18, 9], [45, -10, 19, 10], [68, -1, 18, 10]] as const).map(([x, y, w, h]) => roca(x, y, w, h))
const ROCAS_FRENTE = ([[-58, 11, 24, 12], [-23, 17, 25, 12], [15, 18, 22, 11], [52, 12, 25, 13]] as const).map(([x, y, w, h]) => roca(x, y, w, h))
const piedras = (rs: ReturnType<typeof roca>[], calor: string, nevadas = true) =>
  `<path d="${rs.map(q => q.cuerpo).join('')}" fill="url(#roca)"/>${calor}` + (nevadas ? `<path d="${rs.map(q => q.tapa).join('')}" fill="url(#tapa)"/>` : '')
const MATAS = ([[236, 30], [282, 52], [352, 34], [398, 76], [470, 50], [640, 64], [880, 42], [1350, 34], [1404, 58], [1494, 74]] as const).map(([x, dy]) => {
  const y = gy(x) + dy
  let d = ''
  for (let i = 0, k = 5 + Math.floor(r() * 4); i < k; i++) {
    const bx = x + al(6)
    const h = n(6, 15)
    const lean = al(5) - 2
    d += `M${f1(bx - 1)} ${f1(y)}Q${f1(bx + lean * 0.4)} ${f1(y - h * 0.6)} ${f1(bx + lean)} ${f1(y - h)}Q${f1(bx + lean * 0.4 + 1.3)} ${f1(y - h * 0.55)} ${f1(bx + 1.1)} ${f1(y)}Z`
  }
  return compactar(d)
}).join('')
const ROCAS_SUELO = ([[318, 44, 26, 13], [1372, 46, 22, 11], [1460, 66, 30, 14]] as const).map(([x, dy, w, h]) => roca(x, gy(x) + dy, w, h))

const tronco = (a: P, b: P, rr: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy)
  const [px, py] = [(-dy / l) * rr, (dx / l) * rr]
  const corteza = `M${xy1([a[0] + px, a[1] + py])}L${xy1([b[0] + px * 0.9, b[1] + py * 0.9])}Q${xy1([b[0] + (dx / l) * rr, b[1] + (dy / l) * rr])} ${xy1([b[0] - px * 0.9, b[1] - py * 0.9])}L${xy1([a[0] - px, a[1] - py])}Z`
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI
  const corte = `<g transform="translate(${xy1(a)}) rotate(${ang.toFixed(1)})"><path d="M0 ${-rr}C${f1(-rr * 0.55)} ${-rr} ${f1(-rr * 0.55)} ${rr} 0 ${rr}C${f1(rr * 0.3)} ${f1(rr * 0.9)} ${f1(rr * 0.3)} ${f1(-rr * 0.9)} 0 ${-rr}Z" fill="#9a7650"/><path d="M0 ${f1(-rr * 0.5)}C${f1(-rr * 0.28)} ${f1(-rr * 0.5)} ${f1(-rr * 0.28)} ${f1(rr * 0.5)} 0 ${f1(rr * 0.5)}C${f1(rr * 0.12)} ${f1(rr * 0.4)} ${f1(rr * 0.12)} ${f1(-rr * 0.4)} 0 ${f1(-rr * 0.5)}Z" fill="#6f5234"/></g>`
  return { corteza, corte, brasa: `M${xy1(lerpP(a, b, 0.62))}L${xy1(b)}` }
}
const TRONCOS = [tronco([-60, 4], [26, -10], 7), tronco([60, 5], [-24, -12], 7.5), tronco([-36, -14], [40, -17], 6)]
const TRONCOS_ATRAS = TRONCOS.slice(2)
const TRONCOS_FRENTE = TRONCOS.slice(0, 2)
const troncos = (ts: typeof TRONCOS) => `<path d="${ts.map(t => t.corteza).join('')}" fill="url(#corteza)"/>${ts.map(t => t.corte).join('')}`

// Cuerpos de llama de una pieza: base ancha, lados ondulados y puntas que se separan y se curvan.
const LLAMAS = [
  { fill: 'fg', dur: 1.24, d: 'M-40 0C-48-18-45-40-31-57C-24-66-29-78-39-89C-23-84-14-72-12-61C-12-80-5-101 5-126C8-104 14-89 20-80C24-90 30-99 35-108C35-85 47-62 45-38C45-18 38-6 40 0Q0 10-40 0Z' },
  { fill: 'fg2', dur: 0.96, d: 'M-29 0C-35-14-32-31-22-44C-17-51-20-60-26-68C-13-63-8-54-7-46C-6-62-2-79 4-96C8-79 11-66 15-58C18-65 22-71 25-77C26-58 34-42 32-24C32-11 27-4 29 0Q0 7-29 0Z' },
  { fill: 'fg3', dur: 0.71, d: 'M-17 0C-21-10-18-21-11-30C-8-35-9-41-12-46C-5-42-2-36-1-31C0-42 3-52 6-60C8-49 11-40 13-33C17-24 21-12 18 0Q0 5-17 0Z' },
]
const LENGUETAS = [{ d: 'M0 0C-3-6-3-12 1-19C1-12 5-7 3-1C2 0 1 0 0 0Z', x: -14, y: -96, dur: 1.7, f: 0.2 }, { d: 'M0 0C-2-5-2-10 1-15C2-9 4-5 2-1Z', x: 18, y: -88, dur: 2.3, f: 1.1 }]
const CHISPAS = Array.from({ length: 14 }, () => ({ x: n(-26, 26), y: n(-34, -8), r: n(1, 2.2), dx: n(-34, 40), dur: n(1.6, 3.2), d: n(0, 3.2) }))
const BRASAS = Array.from({ length: 9 }, () => ({ x: n(-38, 38), y: n(-8, 6), r: n(1.1, 2.3) }))
const LECHO = suavizar(Array.from({ length: 10 }, (_, i): P => {
  const a = (i / 10) * Math.PI * 2
  return [50 * n(0.85, 1.1) * Math.cos(a), -3 + 10 * n(0.8, 1.15) * Math.sin(a)]
}))
const HUMOS = [
  'M0-60C12-92-14-124 4-158C18-190-10-218 8-254C16-272 6-288 4-300',
  'M14-58C28-90 4-126 20-164C34-194 8-222 24-256C30-272 22-286 20-296',
]

// Búho visto desde abajo, alas abiertas: cabeza redonda con penachos, alas anchas con primarias abiertas.
const ALA_BUHO = 'M0-6C10-13 25-15 38-10C41-8 43-6 44-3L40-3L42 0L37 0L38 3L33 2L33 5L28 3C20 2 10 3 0 4Z'
const BUHO =
  `<g transform="rotate(-5)"><g transform="translate(6 -2)"><g class="ala" A1><path d="${ALA_BUHO}" fill="#151a26"/><path d="M4-3C13-8 24-9 33-6C24-4 13-3 4 1Z" fill="#56607a" fill-opacity=".45"/></g></g>` +
  `<g transform="translate(-6 -2) scale(-1 1)"><g class="ala" A2><path d="${ALA_BUHO}" fill="#151a26"/><path d="M4-3C13-8 24-9 33-6C24-4 13-3 4 1Z" fill="#56607a" fill-opacity=".45"/></g></g>` +
  `<path d="M0-12C7-12 9-5 8 4C7 12 4 17 0 19C-4 17-7 12-8 4C-9-5-7-12 0-12ZM-4 17L0 24L4 17Z" fill="#131823"/>` +
  `<path d="M-8-14C-8-21-4-23 0-23C4-23 8-21 8-14C8-9 4-7 0-7C-4-7-8-9-8-14ZM-6-21L-8-27L-3-22ZM6-21L8-27L3-22Z" fill="#161b27"/>` +
  `<path d="M-6-14C-6-18-3-20 0-17C3-20 6-18 6-14C5-11 2-10 0-11C-2-10-5-11-6-14Z" fill="#4a5470" fill-opacity=".55"/><circle cx="-2.6" cy="-15" r=".9" fill="#f2c45a"/><circle cx="2.6" cy="-15" r=".9" fill="#f2c45a"/></g>`

const pata = (a: P, k: P, b: P, w: number) =>
  `M${xy1([a[0] - w, a[1]])}Q${xy1([k[0] - w * 0.7, k[1]])} ${xy1([b[0] - w * 0.45, b[1]])}L${xy1([b[0] - w * 1.4, b[1] + 1.2])}L${xy1([b[0] + w * 0.6, b[1] + 1])}Q${xy1([k[0] + w * 0.7, k[1]])} ${xy1([a[0] + w, a[1]])}Z`
const ZORRO_CUERPO =
  `<path d="M20-24C30-27 44-25 56-19C62-16 64-11 60-9C52-8 42-12 32-15C26-17 21-19 20-22Z" fill="#a8532a"/><path d="M52-17C58-16 63-13 60-9C56-9 52-11 49-13Z" fill="#e6e0d4"/>` +
  `<path d="M-24-22C-22-30-10-31 2-30C10-30 18-28 22-23C24-18 20-13 12-13C2-12-10-12-18-13C-23-15-25-18-24-22Z" fill="#b25c2c"/><path d="M-20-28C-8-31 8-31 20-26C10-28-6-28-18-25Z" fill="#7c3a1c"/>` +
  `<path d="M-22-27C-26-33-32-36-38-35L-44-31L-52-29L-50-26C-46-25-40-24-36-24C-30-22-26-21-22-22Z" fill="#b8602e"/><path d="M-26-24C-24-18-20-15-16-15C-20-19-22-23-22-27Z" fill="#ddd5c6"/><path d="M-50-26C-46-25-40-24-34-23C-38-26-44-27-50-27Z" fill="#ddd5c6"/>` +
  `<path d="M-33-35L-30-45L-27-34ZM-38-35L-37-44L-33-35Z" fill="#3a1d10"/><circle cx="-40" cy="-30" r="1.1" fill="#120804"/><circle cx="-52" cy="-28" r="1.3" fill="#120804"/>`
const POSES = {
  a: pata([-18, -15], [-30, -10], [-40, -5], 2.2) + pata([-14, -15], [-24, -8], [-34, -3], 2.2) + pata([14, -16], [26, -12], [38, -7], 2.6) + pata([18, -15], [28, -8], [34, -2], 2.6),
  b: pata([-18, -15], [-14, -6], [-6, -1], 2.2) + pata([-15, -15], [-18, -6], [-12, 0], 2.2) + pata([14, -16], [6, -9], [0, -1], 2.6) + pata([17, -15], [12, -6], [6, 0], 2.6),
}
const ZORRO = `<g transform="scale(.82)"><g class="zA"><path d="${POSES.a}" fill="#2a1a12"/></g><g class="zB"><path d="${POSES.b}" fill="#2a1a12"/></g>${ZORRO_CUERPO}</g>`

const Z_DUR = 2.5
const Z_X0 = 1720
const Z_X1 = -180
const SALTO = [1490, 1290]
const zx = (t: number) => Z_X0 + (Z_X1 - Z_X0) * t
const KF_ZORRO = Array.from({ length: 23 }, (_, i) => {
  const t = i / 22
  const x = zx(t)
  const u = (SALTO[0]! - x) / (SALTO[0]! - SALTO[1]!)
  const enSalto = u > 0 && u < 1
  const y = gy(x) + 3 - (enSalto ? 52 * 4 * u * (1 - u) : 0)
  const pend = (Math.atan((gy(x + 4) - gy(x - 4)) / 8) * 180) / Math.PI
  const giro = enSalto ? 16 * (1 - 2 * u) : pend
  return `${(t * 100).toFixed(1)}%{transform:translate(${f1(x)}px,${f1(y)}px) rotate(${f1(giro)}deg)}`
}).join('')
const T_SALTO = SALTO.map(x => (Z_X0 - x) / (Z_X0 - Z_X1))
const KF_POSE = (() => {
  let a = ''
  let b = ''
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const ext = (i % 2 === 0) || (t > T_SALTO[0]! && t < T_SALTO[1]!)
    a += `${(t * 100).toFixed(1)}%{opacity:${ext ? 1 : 0}}`
    b += `${(t * 100).toFixed(1)}%{opacity:${ext ? 0 : 1}}`
  }
  return `@keyframes zA{${a}}@keyframes zB{${b}}`
})()
const CSS_ZORRO = `.zx{transform:translate(1800px,700px);animation:zx ${Z_DUR}s linear 1 both}@keyframes zx{${KF_ZORRO}}.zA,.zB{animation-duration:${Z_DUR}s;animation-timing-function:steps(1,end);animation-iteration-count:1;animation-fill-mode:both}.zA{animation-name:zA}.zB{animation-name:zB;opacity:0}${KF_POSE}`
const HUELLAS = Array.from({ length: 18 }, (_, i) => {
  const x = Z_X0 - 20 - i * 96 + al(5)
  const t = (Z_X0 - x) / (Z_X0 - Z_X1) * Z_DUR
  return { x, y: gy(x) + 6 + (i % 2 ? 2 : -1), t }
}).filter(h => h.x > -40 && h.x < 1640 && (h.x > SALTO[0]! || h.x < SALTO[1]! - 10))
const HUELLA = 'M-2.6 0C-2.6-1.6-1.2-2.2 0-2.2C1.4-2.2 2.8-1.4 2.6 0C2.4 1.3 1.2 1.8 0 1.8C-1.3 1.8-2.6 1.2-2.6 0Z'

const BLOQUE = 'M-18 4C-20-6-10-13 0-12C10-15 20-8 19 1C21 9 10 13 0 11C-9 13-17 10-18 4Z'
const POLVOS = [
  'M-34 2C-38-22-12-38 8-34C30-40 46-18 40 2C34 16 6 18-12 15C-26 16-32 10-34 2Z',
  'M-30 4C-34-14-18-30 2-28C22-34 40-14 34 4C30 14 4 16-14 14C-24 14-28 10-30 4Z',
  'M-38 0C-36-20-10-30 12-28C34-26 44-10 36 6C20 16-8 14-24 12C-34 10-38 6-38 0Z',
]
const PUFFS = Array.from({ length: 6 }, (_, i) => ({ b: i % 3, vx: n(-55, 55), vy: n(-70, -24), sc: n(0.8, 1.3), d: 0.92 + i * 0.04, dx: n(-16, 16) }))
const ESQUIRLAS = Array.from({ length: 9 }, () => ({ r: n(1.5, 3), vx: n(-130, 130), vy: n(-120, -40), d: n(0.95, 1.15) }))
const LLOVIZNA = Array.from({ length: 7 }, (_, i) => ({ x: n(-10, 12), r: n(1, 2.2), d: 0.18 + i * 0.07 }))

// Semilla aparte: sacar valores de azar(97) aquí movería todo lo que se genera después.
const az = azar(733)

// Ráfaga a ras de suelo: lenguas de nieve con la cabeza a sotavento (izquierda) y la cola larga hacia el viento.
const SUELO_DE = [gf, gm, gy, gd]
const lengua = (L: number, h: number) => {
  const a = L / 2
  return `M${-a} 0C${f1(-a * 0.62)} ${f1(-h * 0.85)} ${f1(-a * 0.2)} ${f1(-h * 1.05)} ${f1(a * 0.15)} ${f1(-h * 0.72)}C${f1(a * 0.45)} ${f1(-h * 0.46)} ${f1(a * 0.75)} ${f1(-h * 0.3)} ${a} 0C${f1(a * 0.3)} ${f1(h * 0.2)} ${f1(-a * 0.4)} ${f1(h * 0.22)} ${-a} 0Z`
}
const V_RAFAGA = 1050
const CORRIENTES = ([
  [3, 1560, 520, 40, 420, 2.3, 4], [3, 1420, 420, 30, 380, 2, 40], [2, 1580, 420, 30, 420, 2.2, 3], [2, 1440, 320, 22, 340, 1.9, 26], [1, 1540, 260, 13, 260, 1.7, 2],
  [2, 640, 400, 28, 460, 1.8, 3], [2, 520, 300, 22, 340, 1.6, 30], [3, 700, 460, 36, 420, 1.7, 6],
] as const).map(([capa, x, L, h, D, T, o]) => ({ capa, x, y: SUELO_DE[capa]!(x) + o, L, h, D, T, t0: Math.max(0, (1600 - x) / V_RAFAGA) }))
// Todas parten y terminan juntas (el retraso va dentro de los keyframes): cada fin escalonado repinta la escena.
const FIN_RAFAGA = TRANS_MS / 1000
const enFin = (t0: number, T: number, t: number) => +(((t0 + t * T) / FIN_RAFAGA) * 100).toFixed(2)
const CSS_RAFAGA = `.rv{opacity:0;animation-timing-function:linear;animation-iteration-count:1;animation-fill-mode:both;animation-duration:${FIN_RAFAGA}s}` + CORRIENTES.map(({ capa, x, D, T, t0 }, i) => {
  const g = SUELO_DE[capa]!
  const kf = [0, 1, 2, 3, 4].map(k => {
    const t = k / 4
    const dx = -D * (1 - (1 - t) ** 2.2)
    const giro = (Math.atan((g(x + dx + 30) - g(x + dx - 30)) / 60) * 60) / Math.PI
    const decl = `transform:translate(${R(dx) || 0}${R(dx) ? 'px' : ''},${R(g(x + dx) - g(x))}px) rotate(${R(giro)}${R(giro) ? 'deg' : ''}) scaleX(${f1(0.75 + 0.45 * t)})${k === 0 || k === 4 ? ';opacity:0' : k === 1 ? ';opacity:1' : k === 3 ? ';opacity:.7' : ''}`
    return `${k === 0 ? '0%,' : ''}${enFin(t0, T, t)}%${k === 4 ? ',100%' : ''}{${decl}}`
  }).join('')
  return `.r${i}{animation-name:r${i}}@keyframes r${i}{${kf}}`
}).join('')
const GRANOS = ([[2, 1460], [3, 1400], [2, 300], [3, 470]] as const).map(([capa, cx]) => ({
  capa, vx: az.n(-300, -200), vy: az.n(-8, 6), d: Math.min(1.65, (1600 - cx) / V_RAFAGA + 0.15),
  pts: Array.from({ length: 6 }, () => { const x = cx + az.n(-130, 130); return { x, y: SUELO_DE[capa]!(x) + az.n(2, 14), r: az.n(0.8, 1.8) } }),
}))
const CSS_GRANOS =
  `.pq{fill:#f2f7ff;opacity:0;animation:${FIN_RAFAGA}s ease-out 1 both}` +
  GRANOS.map(({ d }, j) => `.pq${j}{animation-name:pq${j}}@keyframes pq${j}{0%,${enFin(d, 1.2, 0)}%{opacity:0;transform:translate(0,0)}${enFin(d, 1.2, 0.1)}%{opacity:1}${enFin(d, 1.2, 1)}%,100%{opacity:0;transform:translate(var(--vx),var(--vy))}}`).join('')

// Trineo de un caballo, de perfil hacia la izquierda; suelo en y=0, ~13 px por metro, reducido a .6 en el suelo lejano.
const T_X0 = 1435
const T_X1 = 1140
const T_DUR = 2.9
const PIERNAS = {
  a: [pata([-52, -12], [-53.5, -6.5], [-50, -4], 1), pata([-37.5, -12.5], [-37, -5.5], [-39.5, 0], 1.15), pata([-53.5, -12], [-55, -5.5], [-57, 0], 1.05), pata([-36, -12.5], [-32.5, -6], [-33.8, -2.5], 1.15)],
  b: [pata([-52, -12], [-53.5, -5.5], [-55.5, 0], 1), pata([-37.5, -12.5], [-34, -6], [-35.3, -2.5], 1.15), pata([-53.5, -12], [-55.5, -6.5], [-52, -4], 1.05), pata([-36, -12.5], [-35.5, -5.5], [-38, 0], 1.15)],
}
const pose = (p: string[], c: string) => `<g class="t${c}"><path d="${p[0]}${p[1]}" fill="#0d0d12"/><path d="${p[2]}${p[3]}" fill="#18171e"/></g>`
const CABALLO =
  pose(PIERNAS.a, 'A') + pose(PIERNAS.b, 'B') +
  `<path d="M-51-20.5C-48-19.6-44-19.4-40-19.8C-37.5-20.4-34.8-19.6-34-18C-33.2-16.5-33-15-33.2-13.6C-33.5-12.3-34.1-11.6-35-11.3C-40-11-46-11.1-51-11.5C-53.5-11.8-55.6-12.8-56.6-14.6C-57.6-16.6-58.6-19.6-60-22C-60.8-23.4-61.6-24.3-62.4-24.6C-63.8-23.6-65.4-22-66.8-21.4C-67.8-21.2-68.4-21.9-68.2-22.9C-68-23.8-67.6-24.6-67.2-25.2C-66.4-26.6-65.4-28.2-64.2-29.4C-63.6-30.2-63-30.6-62.4-30.8L-62.3-33.2L-61.2-30.6C-58.6-29.6-56.4-27.4-54.6-24.6C-53.6-22.9-52.4-21.4-51-20.5Z" fill="#18171e"/>` +
  `<path d="M-33.8-18.3C-31.6-16.8-30.5-12.6-30.9-8.2C-32.3-9.8-33-12.6-33.6-15.6Z" fill="#100f15"/>` +
  `<path d="M-33.3-16.6C-32.7-15-32.8-13.2-33.6-11.8C-33.2-13.4-33.3-15-33.8-16.4Z" fill="#ffb466" fill-opacity=".55"/>` +
  `<path d="M-57.6-17C-58.6-20.8-57.8-24.6-55.6-26.6L-54.2-25.4C-56.2-23.4-56.8-20.2-56-16.6Z" fill="#4a2c18"/><g fill="#f0c56e"><circle cx="-57.2" cy="-18.4" r=".55"/><circle cx="-57.4" cy="-21.2" r=".55"/><circle cx="-56.6" cy="-23.8" r=".55"/></g>`
const PERSONAS =
  `<path d="M8.6-10.5C8.4-15 9.2-18.4 11.2-19.5C13-20.3 14.6-19 14.8-16L14.8-10.8Z" fill="#14161e"/><circle cx="10.6" cy="-21.8" r="2.1" fill="#14161e"/><path d="M8.4-22.2C8.6-24.8 12.6-25 12.8-22.4Z" fill="#0e1016"/>` +
  `<path d="M1.5-10.5C1-15 2-19.5 4.5-21.2C6.5-22.4 9.5-22 10.8-20C12.2-17 12-13 12-10.8Z" fill="#1d2130"/><path d="M4.8-21.4C6-21.9 8.4-21.9 9.6-21L9.3-19.8C8-20.5 6-20.4 4.9-20.1Z" fill="#8e2f22"/>` +
  `<circle cx="6.6" cy="-24" r="2.3" fill="#1d2130"/><path d="M4.4-24.6C3.9-23.4 4.4-22.2 5.3-21.9C4.9-22.8 4.8-23.8 5.2-24.6Z" fill="#e3a46e" fill-opacity=".85"/><path d="M4-24.4C3.8-27.6 9.2-27.9 9.4-24.7C7.6-25.4 5.8-25.4 4-24.4Z" fill="#111318"/>` +
  `<path d="M4-19.5C1.5-18.5-1-17.8-2.6-17.4L-2.4-16.2C0-16.5 2.8-16.8 5.2-17Z" fill="#1d2130"/>`
const TRINEO =
  `<path d="M-66-23.2Q-34-17.6-2.2-17.4L-2.2-16.8Q-34-17-66-22.6Z" fill="#2a1d15" fill-opacity=".9"/><path d="M-19.8-7.6L-52.5-15.4L-52.3-14.5L-19.6-6.8Z" fill="#2a1d15"/>` +
  CABALLO + PERSONAS +
  `<path d="M-17-4.5L12-4.5Q14.8-4.8 15-8L15.3-16.5Q15.2-18.3 13.6-18Q11-17.2 10.2-11L-9-10Q-13-10-16-13Q-18.5-16-21-15.8Q-20.8-10.5-19-7.2Q-18.2-4.8-17-4.5Z" fill="url(#tb)"/>` +
  `<path d="M-9-10L10.2-11L10.3-10.3L-9-9.3Z" fill="#f2b474" fill-opacity=".5"/><path d="M-12.6-1.3h1.1v-3.3h-1.1ZM-.6-1.3h1.1v-3.3h-1.1ZM10.4-1.3h1.1v-3.3h-1.1Z" fill="#241a14"/>` +
  `<path d="M16.5-1.3L-17-1.3Q-21.6-1.3-22-5Q-22.2-8.6-20.2-10.6L-21.2-11.2Q-23.5-9-23.2-4.8Q-22.6 0-17 0L16.5 0Q17.5 0 17.5-.6Q17.5-1.3 16.5-1.3Z" fill="#2a1f18"/>` +
  `<path d="M15-16C16-22 16-28 13.5-31.5L13-31C15-27.5 15-22 14.2-16ZM-20.9-15.9L-21.4-18.6L-20.7-18.7L-20.3-16Z" fill="#2a1d15"/>` +
  [[12.6, -31], [-22, -21.4]].map(([x, y]) => `<circle cx="${x! + 0.9}" cy="${y! + 1.8}" r="11" fill="url(#ln)"/><path d="M${x! - 0.4} ${y}h2.6v.9h-2.6ZM${x! - 0.3} ${y! + 3.7}h2.4v.7h-2.4Z" fill="#3a2a18"/><path d="M${x} ${y! + 0.9}h1.8v2.8h-1.8Z" fill="#ffe4a6"/>`).join('')
const pista = gf
const KF_TRINEO = Array.from({ length: 15 }, (_, i) => {
  const t = i / 14
  const x = T_X0 + (T_X1 - T_X0) * t
  const giro = (Math.asin((pista(x) - pista(x - 28)) / 28) * 180) / Math.PI
  return `${f1(t * 100)}%{transform:translate(${f1(x)}px,${f1(pista(x) + 0.6)}px) rotate(${f1(giro)}deg)${i === 0 || i === 14 ? ';opacity:0' : i === 1 || i === 13 ? ';opacity:1' : ''}}`
}).join('')
const KF_TROTE = (() => {
  let a = ''
  let b = ''
  for (let i = 0; i <= 18; i++) {
    a += `${f1((i / 18) * 100)}%{opacity:${i % 2 ? 0 : 1}}`
    b += `${f1((i / 18) * 100)}%{opacity:${i % 2 ? 1 : 0}}`
  }
  return `@keyframes tA{${a}}@keyframes tB{${b}}`
})()
const CSS_TRINEO = `.tr{opacity:0;animation:tr ${T_DUR}s linear 1 both}@keyframes tr{${KF_TRINEO}}.tA,.tB{animation-duration:${T_DUR}s;animation-timing-function:steps(1,end);animation-iteration-count:1;animation-fill-mode:both}.tA{animation-name:tA}.tB{animation-name:tB;opacity:0}${KF_TROTE}`

const yTecho = (x: number) => (x < 125 ? 36 - (32 * (x + 14)) / 139 : 4 + (32 * (x - 125)) / 139)
const nieveTecho = (c: number) => {
  const h = 3 + 19 * c
  const g = 2 + 5 * c
  const t = (x: number, k: number) => `${x} ${f1(yTecho(x) - h * k)}`
  return `M${f1(-17 - 4 * c)} ${f1(37 + g)}C${f1(-23 - 5 * c)} ${f1(36 - h * 0.3)} ${f1(-17)} ${f1(36 - h * 0.95)} ${t(-2, 1)}S${t(44, 1.08)} ${t(62, 1)}S${t(104, 0.94)} ${t(125, 0.82)}S${t(168, 1.04)} ${t(188, 1)}S${t(236, 1.06)} ${t(252, 0.98)}C${f1(266)} ${f1(36 - h * 0.9)} ${f1(271 + 5 * c)} ${f1(36 - h * 0.3)} ${f1(267 + 4 * c)} ${f1(37 + g)}Q${f1(262)} ${f1(38 + g * 0.4)} 257 ${f1(yTecho(257) + 1)}L125 5L-7 ${f1(yTecho(-7) + 1)}Q-12 ${f1(38 + g * 0.4)} ${f1(-17 - 4 * c)} ${f1(37 + g)}Z`
}
const CARAMBANOS: [number, number][] = [[-8, 18], [4, 30], [17, 14], [33, 24], [52, 10], [196, 12], [214, 26], [229, 16], [244, 34], [258, 20]]
const carambano = ([x, l]: [number, number], c: number) => {
  const L = l * (0.1 + 1.1 * c)
  const [a, b] = [x - 2.3, x + 2.1]
  const [ya, yb] = [yTecho(a) + 7, yTecho(b) + 7]
  return `M${f1(a)} ${f1(ya)}L${f1(b)} ${f1(yb)}C${f1(b - 0.8)} ${f1((ya + yb) / 2 + L * 0.45)} ${f1(x + 0.8)} ${f1((ya + yb) / 2 + L * 0.8)} ${x} ${f1((ya + yb) / 2 + L)}C${f1(x - 0.8)} ${f1((ya + yb) / 2 + L * 0.8)} ${f1(a + 0.8)} ${f1((ya + yb) / 2 + L * 0.45)} ${f1(a)} ${f1(ya)}Z`
}
const carambanos = (c: number) => CARAMBANOS.map(k => carambano(k, c)).join('')
const largo = (c: number) => 0.1 + 1.1 * c
const ARRANQUE = CARAMBANOS.map(([x]) => (yTecho(x - 2.3) + yTecho(x + 2.1)) / 2 + 7)
const TOPE_CAR = Math.min(...CARAMBANOS.flatMap(([x]) => [f1(yTecho(x - 2.3) + 7), f1(yTecho(x + 2.1) + 7)]))
const fondoCar = (c: number) => Math.max(...CARAMBANOS.map(([, l], i) => f1(ARRANQUE[i]! + l * largo(c))))
// Escala vertical de la versión más larga; dos copias con el degradado exacto de cada extremo, sumadas con plus-lighter.
function carambanosMoviles(cA: number, c: number, paso: (nombre: string, desde: string) => string) {
  const [lo, hi] = [Math.min(cA, c), Math.max(cA, c)]
  const escala = (k: number) => `transform:scale(1,${+(largo(k) / largo(hi)).toFixed(4)})`
  const peso = (k: number) => +((k - lo) / (hi - lo)).toFixed(4)
  const sLo = largo(lo) / largo(hi)
  const fLo = fondoCar(lo)
  const grad = (id: string, y1: number, y2: number) => `<linearGradient id="${id}" href="#hielo" gradientUnits="userSpaceOnUse" x2="0" y1="${f1(y1)}" y2="${f1(y2)}"/>`
  const css =
    `.xc path{mix-blend-mode:plus-lighter}.xj{${escala(c)}}.xa{opacity:${1 - peso(c)}}.xb{opacity:${peso(c)}}` +
    paso('xj', escala(cA)) + paso('xa', `opacity:${1 - peso(cA)}`) + paso('xb', `opacity:${peso(cA)}`)
  const defs = grad('xcb', TOPE_CAR, fondoCar(hi)) + ARRANQUE.map((y, i) => grad(`xca${i}`, y + (TOPE_CAR - y) / sLo, y + (fLo - y) / sLo)).join('')
  const html = CARAMBANOS.map((k, i) => {
    const d = compactar(carambano(k, hi))
    return `<g class="xj" style="transform-origin:0 ${f1(ARRANQUE[i]!)}px"><path class="xa" fill="url(#xca${i})" d="${d}"/><path class="xb" d="${d}"/></g>`
  }).join('')
  return { css, html: `<g class="xc" style="isolation:isolate" fill="url(#xcb)"><defs>${defs}</defs>${html}</g>` }
}
// Animar `d` repinta todo el SVG en cada cuadro: formas fijas intermedias en fundido cruzado con plus-lighter.
function fundido(id: string, forma: (c: number) => string, fill: string, cA: number, c: number, t: number, porUnidad: number) {
  const N = Math.min(12, Math.max(1, Math.ceil(Math.abs(c - cA) * porUnidad)))
  const [lo, hi] = [Math.min(cA, c), Math.max(cA, c)]
  const qDe = (u: number) => N * (c > cA ? ease(u) : 1 - ease(u))
  const uDe = (q: number) => tiempoDe(c > cA ? q / N : 1 - q / N)
  let css = `.${id}>*{mix-blend-mode:plus-lighter;animation:${TRANS_MS}ms linear -${Math.round(t)}ms 1 both}`
  let html = ''
  for (let k = 0; k <= N; k++) {
    const op = (q: number) => +Math.max(0, 1 - Math.abs(q - k)).toFixed(2)
    const kf = [0, 1, ...[k - 1, k, k + 1].filter(q => q > 0 && q < N).map(uDe)].sort((a, b) => a - b).map(u => [+(u * 100).toFixed(2), op(qDe(u))] as const)
    const sel = kf.filter(([, v], i) => v !== kf[i - 1]?.[1] || v !== kf[i + 1]?.[1]).map(([u, v], i, a) => (v === a[i + 1]?.[1] ? `${u}%,` : `${u}%{opacity:${v}}`))
    css += `.${id}${k}{animation-name:${id}${k}}@keyframes ${id}${k}{${sel.join('')}}`
    html += `<path class="${id}${k}" d="${compactar(forma(k === N ? hi : lo + ((hi - lo) * k) / N))}" opacity="${op(qDe(1))}"/>`
  }
  return { css, html: `<g class="${id}" style="isolation:isolate" fill="${fill}">${html}</g>` }
}
const K_NIEVE = 16
const VETAS = [[62, 0.5, 1.2], [80, -0.8, 0.9], [124, 0.6, 1.4], [142, -0.4, 0.8]].map(([y, cv, w]) => `M14 ${y}C70 ${f1(y! + cv! * 3)} 160 ${f1(y! - cv! * 4)} 236 ${f1(y! + cv!)}L236 ${f1(y! + cv! + w!)}C160 ${f1(y! - cv! * 4 + w!)} 70 ${f1(y! + cv! * 3 + w!)} 14 ${f1(y! + w!)}Z`).join('')
const ESQUINA = esquina('ind', 214)

const U = 3.2
const UA = 2.3
const CASA: P = [1368, 788]
const PILA: P = [1432, 781]
const BRASERO: P = [1340, 793]
const D_TAREA = 9
const TAREA = recorrido('kt', [[0, ...CASA, -1], [0.12, ...CASA, 1], [0.25, ...PILA, 1], [0.33, ...PILA, -1], [0.5, ...BRASERO, -1], [0.58, ...BRASERO, 1], [0.68, ...CASA, -1], [1, ...CASA, -1]], D_TAREA)
const CSS_TAREA =
  TAREA.css +
  `.ktc{animation:ktc ${D_TAREA}s linear infinite}@keyframes ktc{0%,27%{opacity:0;transform:translate(1px,7px)}31%,51.9%{opacity:1;transform:none}52%,100%{opacity:0}}` +
  `.ktv{animation:ktv ${D_TAREA}s linear infinite}@keyframes ktv{0%,52%{opacity:0;transform:translate(${BRASERO[0]}px,${BRASERO[1] - 37}px)}52.1%{opacity:1}56%{transform:translate(1306px,738px) rotate(-40deg)}60%{opacity:1;transform:translate(1268px,770px) rotate(-80deg)}61%,100%{opacity:0;transform:translate(1268px,770px) rotate(-80deg)}}`
const ESTACIONES: P[] = [[1502, 792], [1538, 780], [1569, 790]]
const SALIDA_X = 1690
// Ciclo del ayudante: lanza su tronco a la leñera, da un paso a su atado, carga otro al hombro y vuelve.
const D_AYUDA = 6
const CIMA_PILA: P = [1462, 750]
const ATADO: P = [17, 4]
const FAENA = recorrido('kh', [[0, 0, 0, 0], [0.31, 0, 0, 0], [0.32, 0, 0, 2], [0.41, 6, 0, 2], [0.53, 6, 0, 2], [0.54, 6, 0, 0], [0.63, 0, 0, 0], [1, 0, 0, 0]], D_AYUDA)
const vuelo = (est: P, i: number) => `.kh${i}b{animation-name:kh${i}b}@keyframes kh${i}b{0%,12%{transform:none}24%,27.5%{transform:translate(${f1((CIMA_PILA[0] - est[0]) / UA)}px,${f1((CIMA_PILA[1] - est[1] + 25.3) / UA)}px)}27.6%,100%{transform:none}}`
const [AX, AY] = [f1((ATADO[0] - 6) / UA), 8.4]
const CSS_TRONCO =
  `.kh0b,.kh1b,.kh2b,.khl{animation:kh0b ${D_AYUDA}s linear infinite}.khl{animation-name:khl;transform-origin:8.5px -1px}` +
  `@keyframes khl{0%,12%{opacity:1;transform:none}15%{transform:translateY(-7.5px) rotate(-90deg)}18%{transform:translateY(-10px) rotate(-180deg)}21%{transform:translateY(-7.5px) rotate(-270deg)}24%{transform:rotate(-360deg)}25%{opacity:1;transform:translateY(.4px) rotate(-360deg)}27.5%{opacity:0;transform:translateY(.6px) rotate(-360deg)}27.6%,45%{opacity:0;transform:translate(${AX}px,${AY}px)}46%{opacity:1;transform:translate(${AX}px,${AY}px)}49%{transform:translate(${f1(AX * 0.7)}px,2px)}52%,100%{opacity:1;transform:none}}`
const CSS_AYUDA =
  FAENA.css +
  `.khc{animation:khc ${D_AYUDA}s ease-in-out infinite}@keyframes khc{0%,7%{transform:none}11%{transform:scale(1.06,.88)}13.5%{transform:translateY(-2px) scale(.97,1.05)}17%,43%{transform:none}46%{transform:scale(1.06,.88)}51%,100%{transform:none}}` +
  CSS_TRONCO + ESTACIONES.map(vuelo).join('')
// Atado de troncos recién cortados delante de cada puesto, de punta como los de la leñera y con su capa de nieve.
const ATADO_HTML = `<ellipse cx="1" cy="1" rx="12" ry="2.4" fill="#060a1659"/><use href="#kln" transform="translate(-4.6 -3.6)scale(4)"/><use href="#kln" transform="translate(4.4 -3.4)scale(4.3)"/><use href="#kln" transform="translate(-.2 -10.6)scale(4.1)"/><path d="M-4.6-14.2C-3-16.4 2.6-16.4 4.2-14.2C2-13.4-2.6-13.4-4.6-14.2Z" fill="url(#capa)"/>`
// Leñera: troncos de grosor distinto con la corteza hacia atrás, apilados entre dos estacas, nieve sobre la fila de arriba.
const PILA_LENA = (() => {
  const filas = [
    [[-9, -25, 6.3], [4, -24, 5.8]],
    [[-16, -13, 6.6], [-2, -13, 7], [11, -12.5, 6.2]],
    [[-22, -1, 7.2], [-8, 0, 6.4], [6, 0, 7.6], [20, 0, 6.8]],
  ] as const
  const troncos = filas.flat().map(([x, y, r]) => `<use href="#kln" transform="translate(${x} ${y})scale(${r})"/>`).join('')
  return `<g transform="translate(1466 777)"><defs><g id="kln"><path d="M0-1L1.4-1.2V.9L0 1Z" fill="#3d2716"/><circle r="1" fill="#4f321b"/><circle r=".8" fill="#a77a4c"/><circle r=".3" fill="#8c6238"/></g></defs><ellipse cx="4" cy="7" rx="38" ry="5" fill="#060a1673"/><path d="M-31 7V-24h3V7ZM29 6V-22h3V6Z" fill="#2a1a0e"/>${troncos}<path d="M-15-29C-13-33-4-33-2-31C1-34 9-34 12-30C13-27 10-27 8-28C4-28 1-26-2-28C-6-27-11-26-15-29Z" fill="url(#capa)"/></g>`
})()


function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp" style="--x:${-6 - i * 5}px;animation-delay:${retrasoEvento(s, ahoraMs)(0.42 + i * 0.06)}" rx="${7 + i * 2}" ry="${4 + i}" fill="#e6eeff"/></g>`).join('')
      return `<g class="kxr" ${retEv}>${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  const tarea = enTarea(s)
  const cargaba = !tarea && s.tareaMs > 0 && faseAlParar(s, D_TAREA) > 0.31 && faseAlParar(s, D_TAREA) < 0.52
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), CASA, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA)
    reglas.push(`.kt,.kto,.ktq,.ktm,.ktc,.ktv{animation-delay:${retrasoTarea(s, ahoraMs)}}`)

    reglas.push(CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g><g class="ktc"><use href="#kt" x="4" y="-2"/></g></g>`
    principal = `<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g><g class="ktv"><g transform="scale(${U}) translate(-4.5 -1)"><use href="#kt"/></g></g>`
  } else if (vuelta && (vuelta.vivo || (cargaba && enCurso(s.tareaMs, ahoraMs, (vuelta.dur + 0.8) * 1000)))) {
    reglas.push(vuelta.css)
    const destino = TAREA.lugar(faseAlParar(s, D_TAREA))
    const tronco = cargaba ? `<g class="kvc"><use href="#kt" x="4" y="-2"/></g>` : ''
    if (cargaba) {
      const t = transcurrido(s.tareaMs, ahoraMs) / 1000
      reglas.push(`.kvc{animation:kvc ${vuelta.dur.toFixed(2)}s step-end ${+(-t).toFixed(3)}s 1 both}@keyframes kvc{to{opacity:0}}.kvv{opacity:0;animation:kvv .7s linear ${+(vuelta.dur - t).toFixed(3)}s 1 both}@keyframes kvv{0%{opacity:1;transform:translate(${CASA[0]}px,${CASA[1] - 37}px)}50%{transform:translate(1312px,736px) rotate(-40deg)}99%{opacity:1}100%{opacity:0;transform:translate(1268px,770px) rotate(-80deg)}}`)
    }
    const vuela = cargaba ? `<g class="kvv"><g transform="scale(${U})translate(-4.5-1)"><use href="#kt"/></g></g>` : ''
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira: destino[0] < CASA[0] ? 1 : -1 }) + tronco))}`, 'kv') + vuela
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    const mira = -1
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}" x="${mira}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? GLOBO : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }

  const atados: (readonly [number, string])[] = []
  const ayudantes = ESTACIONES.map((est, i) => {
    const y = est[1]
    const fuera: P = [SALIDA_X, y]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, est, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? paseo(`kas${i}`, est, fuera, s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    const funde = p?.vivo ? ` style="animation:kat${sale ? 's' : 'e'} ${p.dur.toFixed(2)}s linear ${(p.restante - p.dur).toFixed(2)}s 1 both"` : ''
    atados.push([y + ATADO[1], `<g transform="translate(${est[0] + ATADO[0]} ${y + ATADO[1]})"${funde}><use href="#kpa"/></g>`])
    if (p?.vivo) {
      reglas.push(p.css, '@keyframes kate{from{opacity:0}}@keyframes kats{to{opacity:0}}')
      return figura(sale ? fuera : est, `${escala(UA, sombra())}${evento(escala(UA, sprite({ anda: p.restante, mira: sale ? 1 : -1, carga: entra })), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const retardo = enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)
    reglas.push(`.ka${i} [class^=kh]{animation-delay:${retardo}}`)
    const cuerpo = `<g class="khq"><use href="#k1"/></g><g class="khm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g transform="translate(-1 0)"><g class="kho"><use href="#ko"/></g></g><g class="kh${i}b"><g class="khl"><use href="#kt" x="4" y="-2"/></g></g>`
    return `<g class="ka${i}" transform="translate(${est[0]} ${est[1]})"><g class="kh" style="animation-delay:${retardo}">${escala(UA, sombra())}<g class="khc">${evento(escala(UA, cuerpo), true)}</g></g></g>`
  })
  const porProfundidad = [...ayudantes.map((h, i) => [ESTACIONES[i]![1], h] as const), ...atados].sort((a, b) => a[0] - b[0]).map(([, h]) => h).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)

  return `${PILA_LENA}${atados.length ? `<defs><g id="kpa">${ATADO_HTML}</g></defs>` : ''}${principal}${porProfundidad}`
}

const opMata = (c: number) => clamp(1 - c / 0.35)
const fl = (e: number) => clamp((e - 0.08) / 0.92) ** 0.8
const sxLl = (f: number) => 0.55 + 0.45 * f
const syLl = (f: number) => Math.max(f * 0.95, 0.001)
const gs = (e: number) => 0.3 + 0.7 * e
const go = (e: number) => 0.1 + 0.9 * e
const ro = (e: number) => 0.15 + 0.85 * e
const ho = (f: number) => 0.3 + 0.5 * (1 - f)
const ANG_VIENTO = 14
const N_CHISPAS = CHISPAS.length
const GRUPOS_CHISPAS = 5

export function nevada(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const muestraC = muestreada(s.contextoMs, ahoraMs)
  const muestraL = muestreada(s.limiteMs, ahoraMs)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')

  const hayC = enCurso(s.contextoMs, ahoraMs)
  const hayL = enCurso(s.limiteMs, ahoraMs)
  const antesC = hayC ? s.contextoAntes : s.contexto
  const antesL = hayL ? s.limiteAntes : s.limite
  const w0 = s.trabajoAntes
  const w1 = s.trabajando ? 1 : 0
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const reglas: string[] = []

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const mueveC = c !== cA
  const E = 1 - unidad(s.limite, 0)
  const EA = 1 - unidad(antesL, 0)
  const mueveL = E !== EA
  const f1_ = fl(E), f0 = fl(EA)

  const estrellas =
    ESTRELLAS.filter((_, i) => i % 9).map(e => `<circle cx="${e.x}" cy="${e.y}" r="${e.r}" fill="#fff" fill-opacity="${(0.14 + 0.24 * (e.r - 0.5)).toFixed(2)}"/>`).join('') +
    ESTRELLAS.filter((_, i) => !(i % 9)).map(e => `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase([5, 7, 9][e.c]!, 1, e.d)}"/>`).join('')


  if (hayTrabajo) LEAN.forEach((_, i) => reglas.push(pasoT(`xl${i}`, `transform:skewX(${+(w0 * LEAN[i]!).toFixed(3)}deg)`)))
  if (mueveC) {
    RISE.forEach((rz, i) => reglas.push(pasoC(`xg${i}`, `transform:translateY(${(-rz * cA).toFixed(2)}px)`)))
  }

  const envoltura = (i: number, dentro: string) =>
    `<g class="xl${i}" style="transform-origin:0px ${BASE_Y[i]}px;transform:skewX(${+(w1 * LEAN[i]!).toFixed(3)}deg)">${i ? `<g class="s${i}" style="transform-origin:0px ${BASE_Y[i]}px;${fase(9 + i * 1.7, K_VIENTO, i * 3.1, 2)}">${dentro}</g>` : dentro}</g>`
  const sube = (i: number, html: string) => `<g class="xg${i}" style="transform:translateY(${(-RISE[i]! * c).toFixed(2)}px)">${html}</g>`
  const relieveHtml = (i: number) => `<g fill="url(#rs)">${RELIEVES[i]!.sombras.map(d => `<path d="${d}"/>`).join('')}</g>`

  const v = nivel(c), vA = nivel(cA)
  const cambiaNieve = v !== vA
  const sube_ = cambiaNieve && v > vA
  // Durante el cambio el árbol queda con el nivel más bajo y el otro nivel se funde encima en un solo grupo.
  if (cambiaNieve) reglas.push(pasoC('xp', sube_ ? 'opacity:0' : 'opacity:1'))
  const encima = (b: Bosque, k: number, luz: [string, string]) => {
    const ramas = b.flatMap(a => a.pisos.flatMap(p => p.ramas))
    return cambiaNieve ? `<g class="xp" opacity="${sube_ ? 1 : 0}">${[-1, 1].map((s_, i) => `<path d="${nieveDe(ramas, s_, sube_ ? v : vA, k, 2)}" fill="${luz[i]}"/>`).join('')}</g>` : ''
  }
  const arboles = (b: Bosque, k: number, puntos: number, oscuro: [string, string], luz: [string, string], porPiso: boolean) => dibujarBosque(b, Math.min(v, vA), k, puntos, oscuro, luz, porPiso) + encima(b, k, luz)
  const pinosLej = envoltura(0, dibujarBosque(LEJ, v, 0, 0, ['#22344c', '#25374f'], null, false))
  const opNieve = (x: number) => 0.15 + 0.85 * x
  if (mueveC) reglas.push(muestraC('np', p => `opacity:${+opNieve(mezcla(cA, c, p)).toFixed(3)}`, 8))
  const pinosMed = envoltura(1, dibujarBosque(MED, 0, 0, 0, ['#14212d', 'url(#folM)'], null, false) + `<g class="np" opacity="${+opNieve(c).toFixed(3)}">${[-1, 1].map((s_, i) => `<path d="${nieveDe(MED.flatMap(a => a.pisos.flatMap(p => p.ramas)), s_, 0.75, 0.17, 3)}" fill="url(#capaM${i ? 'D' : 'I'})"/>`).join('')}</g>`)
  if (mueveL) reglas.push(pasoL('xgb', `opacity:${+go(EA).toFixed(4)}`))
  const calidoPino = `<g clip-path="url(#cpCer)"><circle class="xgb" cx="${FX}" cy="${FY - 70}" r="230" fill="url(#calido)" opacity="${+go(E).toFixed(4)}"/></g>`
  const pinosCer = envoltura(2, arboles(CER, 0.17, 4, ['#0c151c', 'url(#folC)'], ['url(#capaI)', 'url(#capa)'], true) + calidoPino)

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${+w0.toFixed(3)}`), pasoT('xk', `transform:skewX(${+(w0 * ANG_VIENTO).toFixed(3)}deg)`))
  const viento = (html: string) => `<g class="xk" style="transform-origin:0 500px;transform:skewX(${+(w1 * ANG_VIENTO).toFixed(3)}deg)">${html}</g>`
  const conFundido = (html: string) => (extras ? (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html) : '')
  const nube = (gs_: typeof NUBE_LEJ, op: number, filtro = false) =>
    gs_
      .map(g => {
        const copo = (f: Copo0, i: number) => `<circle cx="${R(g.cx + Math.max(-g.h, Math.min(g.h, (f.x - g.cx) * g.k)))}" cy="${R(((i * 0.618 + 0.1) % 1) * ALTO_NUBE - ALTO_NUBE - 40)}" r="${f.r}"/>`
        const dentro = g.base.map(copo).join('') + conFundido(g.extra.map(copo).join(''))
        return `<g class="co" fill="#fff" fill-opacity="${op}" style="--dx:${R(g.dx)}px;transform:translate(0px,${g.quieto}px);${fase(g.dur, K_VIENTO, g.d)}">${filtro ? `<g filter="url(#bq)">${dentro}</g>` : dentro}</g>`
      })
      .join('')
  const coposAtras = viento(nube(NUBE_LEJ, 0.6))
  const coposFrente = viento(nube(NUBE_MED, 0.8) + nube(NUBE_CER, 0.75, true))
  const velo = (espera: boolean, calma: boolean) => [espera ? 0 : 1, espera ? 0 : calma ? 0.3 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xw${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xw${i}" opacity="${veloAhora[i]}">${html}</g>`)
  if (enCurso(s.inactivoMs, ahoraMs)) reglas.push(pasada(s.inactivoMs, ahoraMs)('xr', `transform:scale(${s.inactivo ? 1 : 0.82})`))

  const ventiscas = conFundido(`<g fill="url(#vs)" filter="url(#bv)">${VENTISCAS.map((d, i) => `<g class="ps" style="${fase(5 + i * 1.3, 1, i * 2.1, 2)}"><path d="${d}"/></g>`).join('')}</g>`)
  const rafagas = conFundido(`<g fill="url(#rf)">${[[1420, 0], [360, 1.4], [980, 2.3]].map(([x, d]) => `<g class="rg" style="transform:translateX(-60px);${fase(3.4, 1, d!)}"><path d="M${x! - 90} ${R(gy(x!) + 8)}C${x! - 40} ${R(gy(x!) - 4)} ${x! + 40} ${R(gy(x!) - 2)} ${x! + 110} ${R(gy(x!) + 10)}C${x! + 40} ${R(gy(x!) + 4)} ${x! - 30} ${R(gy(x!) + 6)} ${x! - 90} ${R(gy(x!) + 8)}Z"/></g>`).join('')}</g>`)

  const pl = unionItems(N_CHISPAS, f1_, f0, mueveL)
  if (pl.total > pl.desde) reglas.push(pl.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const chispas = Array.from({ length: GRUPOS_CHISPAS }, (_, g) => {
    const mias = CHISPAS.slice(0, pl.total).map((p, i) => ({ p, i })).filter(({ i }) => i % GRUPOS_CHISPAS === g)
    if (!mias.length) return ''
    const q = CHISPAS[g]!
    const dentro = mias
      .map(({ p, i }) => {
        const h = `<circle class="sp" cx="${p.x}" cy="${p.y}" r="${p.r}"/>`
        return i < pl.desde ? h : pl.sale ? `<g class="xfo" opacity="0">${h}</g>` : `<g class="xfi">${h}</g>`
      })
      .join('')
    return `<g class="em" style="--dx:${q.dx}px;transform:translate(${R(q.dx * 0.4)}px,-50px);${fase(q.dur, 1, q.d)}">${dentro}</g>`
  }).join('')

  if (mueveL) {
    reglas.push(
      muestraL('xs', p => { const f = fl(mezcla(EA, E, p)); return `transform:scale(${+sxLl(f).toFixed(3)},${+syLl(f).toFixed(3)})` }, 8),
      muestraL('xh', p => `opacity:${+ho(fl(mezcla(EA, E, p))).toFixed(3)}`, 8),
      pasoL('xgf', `transform:scale(${+gs(EA).toFixed(4)});opacity:${+go(EA).toFixed(4)}`),
      pasoL('xo', `opacity:${+ro(EA).toFixed(4)}`),
    )
  }
  if (hayTrabajo) reglas.push(pasoT('xv', `transform:skewX(${+(-12 * w0).toFixed(3)}deg)`))

  const llamas = Math.max(f0, f1_) > 0.02
    ? `<g class="xr" style="transform:scale(${s.inactivo ? 0.82 : 1})"><g class="xs" style="transform:scale(${+sxLl(f1_).toFixed(4)},${+syLl(f1_).toFixed(4)})"><circle cy="-40" r="120" fill="url(#gl1)"/><path d="${LLAMAS[0]!.d}" fill="#ff6a1a" opacity=".55" filter="url(#bf)"/><g class="xv" style="transform:skewX(${+(-12 * w1).toFixed(3)}deg)">${LENGUETAS.map(l => `<g transform="translate(${l.x} ${l.y})"><path class="lg" d="${l.d}" fill="url(#fg)" style="transform:translateY(-10px);${fase(l.dur, 1, l.f)}"/></g>`).join('')}${LLAMAS.map((l, g) => `<g class="fk" style="${fase(l.dur, 1, g * 0.37, 2)}"><path d="${l.d}" fill="url(#${l.fill})"/></g>`).join('')}</g></g></g>`
    : ''
  const humo = `<g class="xh" opacity="${+ho(f1_).toFixed(3)}" filter="url(#bh)">${HUMOS.map((d, i) => `<g class="hm" style="transform:translate(2px,-14px);${fase(i ? 6.5 : 5, 1, i * 2.7)}"><path d="${d}" fill="none" stroke="url(#hum)" stroke-width="${i ? 5 : 7}" stroke-linecap="round" stroke-dasharray="${i ? '72.7 169.7' : '73.6 171.7'}"/></g>`).join('')}</g>`
  const rescoldo = `<g class="xo" opacity="${+ro(E).toFixed(4)}"><path d="${LECHO}" fill="url(#lecho)"/><path d="${TRONCOS.map(t => t.brasa).join('')}" stroke="#ff8d3b" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round" fill="none"/><g fill="#ffb25a">${BRASAS.map(b => `<circle cx="${b.x}" cy="${b.y}" r="${b.r}"/>`).join('')}</g></g>`
  const calorAtras = `<path class="xo" opacity="${+ro(E).toFixed(4)}" d="${ROCAS_ATRAS.map(q => q.cuerpo).join('')}" fill="url(#calor)"/>`
  const calorFrente = `<path class="xo" opacity="${+ro(E).toFixed(4)}" d="${ROCAS_FRENTE.map(q => q.cuerpo).join('')}" fill="url(#borde)"/>`
  const fuego = `<g transform="translate(${FX} ${FY}) scale(1.2)">${piedras(ROCAS_ATRAS, calorAtras, false)}${troncos(TRONCOS_ATRAS)}${rescoldo}${troncos(TRONCOS_FRENTE)}<path class="xo" opacity="${+ro(E).toFixed(4)}" d="${TRONCOS.map(t => t.corteza).join('')}" fill="url(#borde)"/>${llamas}${chispas}${humo}${piedras(ROCAS_FRENTE, calorFrente, false)}</g>`
  const charco = `<ellipse cx="${FX}" cy="${FY + 4}" rx="118" ry="24" fill="url(#humedo)"/><g clip-path="url(#cpG2)"><g class="xgf" style="transform-origin:${FX}px ${FY}px;transform:scale(${+gs(E).toFixed(4)})" opacity="${+go(E).toFixed(4)}"><g class="gf" style="${fase(2.4, 1, 0, 2)}"><ellipse cx="${FX}" cy="${FY + 2}" rx="250" ry="58" fill="url(#gl2)"/></g></g></g>`

  if (mueveC) reglas.push(muestraC('xm', p => `opacity:${+opMata(mezcla(cA, c, p)).toFixed(3)}`, 8))
  const matas = Math.max(opMata(c), opMata(cA)) > 0 ? `<g class="xm" opacity="${+opMata(c).toFixed(3)}"><path d="${MATAS}" fill="#2b2a2c"/>${piedras(ROCAS_SUELO, '')}</g>` : ''

  const sueloMed = sube(1, `<path d="${SUELOS[1]}" fill="url(#su1)"/><g fill="url(#st)" filter="url(#bs)">${SOMBRAS_MED}</g>`)
  const sueloCer = sube(2, `<use href="#g2" fill="url(#su2)"/><g filter="url(#bs)">${relieveHtml(0)}<g fill="url(#st)">${SOMBRAS_CER}</g></g>${matas}${charco}${rafagas}`)
  const sueloFrente = sube(3, `<path d="${SUELOS[3]}" fill="url(#su3)"/><g filter="url(#bs)">${relieveHtml(1)}</g>`)

  const ret = `style="animation-delay:${retraso()}"`
  const buho = ev === 'fugaz' ? `<g class="ow" ${ret}>${BUHO.replace('A1', `style="animation-delay:${retraso()}"`).replace('A2', `style="animation-delay:${retraso(-0.06)}"`)}</g>` : ''
  if (ev === 'cometa') reglas.push(CSS_ZORRO)
  const zorro = ev === 'cometa'
    ? sube(2, `<g fill="#3a4f7e" fill-opacity=".75"><defs><path id="hu" d="${HUELLA}"/></defs>${HUELLAS.map(h => `<use class="ph" href="#hu" x="${R(h.x)}" y="${R(h.y)}" style="animation-delay:${retraso(h.t)}"/>`).join('')}</g>` +
        `<g transform="translate(${SALTO[1]} ${R(gy(SALTO[1]!))})"><path class="du" fill="url(#pf)" d="${POLVOS[0]}" style="--vx:-40px;--vy:-18px;--sc:.9;animation-delay:${retraso(T_SALTO[1]! * Z_DUR)}"/></g>` +
        `<g class="zx" ${ret}>${ZORRO.replace('class="zA"', `class="zA" ${ret}`).replace('class="zB"', `class="zB" ${ret}`)}</g>`)
    : ''

  const tam = 0.55 + 0.9 * c
  const [tipX, tipY] = PUNTA_ALUD
  const piso = gy(tipX + 10) - RISE[2]! * c + 4
  const dist = R(piso - tipY)
  if (ev === 'rayo') reglas.push(`@keyframes ab{0%{transform:translate(0,0) rotate(0);opacity:0}5%{opacity:1}16%{transform:translate(9px,4px) rotate(14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}54%{opacity:1}56%{transform:translate(12px,${dist}px) rotate(70deg);opacity:0}100%{transform:translate(12px,${dist}px);opacity:0}}`)
  const aludRama = ev === 'rayo'
    ? envoltura(2, `<g transform="translate(${R(tipX)} ${R(tipY)})"><path class="du" fill="url(#pf)" d="${POLVOS[1]}" style="--vx:6px;--vy:-8px;--sc:${(0.6 * tam).toFixed(2)};animation-delay:${retraso()}"/><g class="ab" ${ret}><g transform="scale(${tam.toFixed(2)})"><path d="${BLOQUE}" fill="url(#bloque)"/></g></g>` +
        LLOVIZNA.map(q => `<circle class="ap" cx="${q.x}" r="${q.r}" style="--dy:${dist}px;animation-delay:${retraso(q.d)}"/>`).join('') + `</g>`)
    : ''
  const aludSuelo = ev === 'rayo'
    ? sube(2, `<g transform="translate(${R(tipX + 12)} ${R(gy(tipX + 10) + 4)})">${PUFFS.map(p => `<g transform="translate(${p.dx} 0)"><path class="du" fill="url(#pf)" d="${POLVOS[p.b]}" style="--vx:${(p.vx * tam).toFixed(0)}px;--vy:${(p.vy * tam).toFixed(0)}px;--sc:${(p.sc * tam).toFixed(2)};animation-delay:${retraso(p.d)}"/></g>`).join('')}${ESQUIRLAS.map(q => `<circle class="pr" r="${q.r}" style="--vx:${(q.vx * tam).toFixed(0)}px;--vy:${(q.vy * tam).toFixed(0)}px;animation-delay:${retraso(q.d)}"/>`).join('')}</g>`)
    : ''

  if (ev === 'compacta') reglas.push(CSS_RAFAGA, CSS_GRANOS)
  const barrido = (capa: number) => {
    if (ev !== 'compacta') return ''
    const lg = (L: number, h: number, x: number, y: number) => `<use href="#lg" transform="translate(${R(x)} ${R(y)}) scale(${R(L / 2)} ${f1(h)})"/>`
    const hz = (L: number, h: number, x: number, y: number) => `<use href="#hz" transform="translate(${R(x)} ${R(y)}) scale(${R(L / 2)} ${f1(h)})"/>`
    const lenguas = CORRIENTES.map((k, i) => k.capa !== capa ? '' :
      `<g transform="translate(${k.x} ${R(k.y)})"><g class="rv r${i}" style="animation-delay:${retraso()}">` +
      hz(k.L * 1.1, k.h * 0.85, k.L * 0.05, -k.h * 0.35) + hz(k.L * 0.6, k.h * 0.6, -k.L * 0.15, -k.h * 0.3) + lg(k.L * 0.85, Math.max(1.4, k.h * 0.08), k.L * 0.04, -k.h * 0.2) + lg(k.L * 0.5, Math.max(1.1, k.h * 0.06), -k.L * 0.15, -k.h * 0.45)  +
      `</g></g>`).join('')
    const granos = GRANOS.map((g, j) => g.capa !== capa ? '' : `<g class="pq pq${j}" style="--vx:${R(g.vx)}px;--vy:${R(g.vy)}px;animation-delay:${retraso()}">${g.pts.map(q => `<circle cx="${R(q.x)}" cy="${R(q.y)}" r="${q.r}"/>`).join('')}</g>`).join('')
    return sube(capa, `${capa === 1 ? `<defs><path id="lg" d="${lengua(2, 1)}" fill="url(#rv)"/><rect id="hz" x="-1" y="-1" width="2" height="2" fill="url(#vl)"/><linearGradient id="rv"><stop offset="0" stop-color="#eef3ff" stop-opacity="0"/><stop offset=".25" stop-color="#eef3ff" stop-opacity=".6"/><stop offset=".6" stop-color="#eef3ff" stop-opacity=".3"/><stop offset="1" stop-color="#eef3ff" stop-opacity="0"/></linearGradient><radialGradient id="vl"><stop offset="0" stop-color="#e8eefc" stop-opacity=".6"/><stop offset=".4" stop-color="#e8eefc" stop-opacity=".3"/><stop offset="1" stop-color="#e8eefc" stop-opacity="0"/></radialGradient></defs>` : ''}${lenguas}${granos}`)
  }
  if (ev === 'envio') reglas.push(CSS_TRINEO)
  const trineo = ev === 'envio'
    ? sube(0, `<defs><linearGradient id="tb"><stop offset="0" stop-color="#a24a28"/><stop offset=".45" stop-color="#5c2519"/><stop offset="1" stop-color="#2e130e"/></linearGradient><radialGradient id="ln"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".85"/><stop offset=".3" stop-color="#ffb35a" stop-opacity=".3"/><stop offset="1" stop-color="#ffb35a" stop-opacity="0"/></radialGradient><radialGradient id="lp"><stop offset="0" stop-color="#ffb066" stop-opacity=".5"/><stop offset=".5" stop-color="#ffb066" stop-opacity=".16"/><stop offset="1" stop-color="#ffb066" stop-opacity="0"/></radialGradient><clipPath id="cpG0"><path d="${SUELOS[0]}"/></clipPath></defs>` +
        `<g clip-path="url(#cpG0)"><g class="tr" ${ret}><ellipse cx="-10" cy="1" rx="28" ry="5" fill="url(#lp)"/></g></g>` +
        
        `<g class="tr" ${ret}><g transform="scale(.6)">${TRINEO.replace('class="tA"', `class="tA" ${ret}`).replace('class="tB"', `class="tB" ${ret}`)}</g></g>`)
    : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const tC = transcurrido(s.contextoMs, ahoraMs)
  const hielo = mueveC ? carambanosMoviles(cA, c, pasoC) : null
  const nieveT = mueveC ? fundido('xd', nieveTecho, 'url(#nieveT)', cA, c, tC, K_NIEVE) : null
  if (hielo && nieveT) reglas.push(hielo.css, nieveT.css)
  // Tests: el farol del letrero se enciende en verde si pasan o parpadea en rojo si fallan.
  const colorFarol = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (ev === 'aprueba') reglas.push('.lz{opacity:0;animation:lz 2.4s ease-in-out 1 both}@keyframes lz{0%{opacity:0}28%,52%{opacity:1}100%{opacity:0}}')
  if (ev === 'reprueba') reglas.push('.lz{opacity:0;animation:lz 2.4s ease-in-out 1 both}@keyframes lz{0%{opacity:0}8%,18%{opacity:1}28%{opacity:.08}40%,52%{opacity:1}74%,100%{opacity:0}}')
  const farol = `<path d="M244 57h20v1.8h-20ZM244 71l15-12.4 1.2 1.2-15 12.5ZM262 58.8h1v2.6h-1ZM257 67c.6-3 10.4-3 11 0Z" fill="#17110c"/><path d="M258.6 66Q262.5 57.6 266.4 66" stroke="#17110c" stroke-width=".8" fill="none"/><path d="M258.4 65c1.4-2.2 6.8-2.2 8.2 0c-1.6.7-6.6.7-8.2 0Z" fill="#e2eaf8"/><rect x="258" y="67" width="9" height="11.6" rx="2" fill="#1b2232"/><path d="M259.2 68.4h1.2v8.8h-1.2Z" fill="#8fa3c8" fill-opacity=".3"/>` +
    (colorFarol ? `<g class="lz" style="animation-delay:${retraso()}"><circle cx="262.5" cy="73" r="50" fill="url(#lzg)"/><rect x="258" y="67" width="9" height="11.6" rx="2" fill="url(#lzn)"/></g><defs><radialGradient id="lzg"><stop offset="0" stop-color="${colorFarol}" stop-opacity=".7"/><stop offset=".25" stop-color="${colorFarol}" stop-opacity=".24"/><stop offset="1" stop-color="${colorFarol}" stop-opacity="0"/></radialGradient><radialGradient id="lzn" cy=".55"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${colorFarol}"/><stop offset="1" stop-color="${colorFarol}" stop-opacity=".8"/></radialGradient></defs>` : '') +
    luzEspera(s, ahoraMs, reglas, 'translate(262.5 73)', 140, `<rect x="-4.5" y="-6" width="9" height="11.6" rx="2" fill="${AMBAR}"/><rect x="-2" y="-3" width="4" height="7" rx="2" fill="#fff0cc"/>`) +
    `<path d="M260.2 67v11.6M264.8 67v11.6M258 72.8h9" stroke="#17110c" stroke-width=".7"/><path d="M256.8 78.4h11.4v2.2h-11.4Z" fill="#17110c"/>`
  const fila =(y: number, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="26" y="${y + 31}" class="et">${etiqueta}</text><text x="226" y="${y + 36}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="226" y="${y + 36}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const rotulo = `<g class="ind">
<path d="M30 40H42V320H30ZM208 40H220V320H208Z" fill="url(#poste)"/><path d="M39 40H42V320H39ZM217 40H220V320H217Z" fill="#6b4c32" fill-opacity=".6"/>
<path d="M-4 40L125 6L254 40V48H-4Z" fill="#24170e"/>
<rect x="6" y="44" width="238" height="124" rx="5" fill="#26180e"/><rect x="10" y="48" width="230" height="116" rx="4" fill="url(#tabla)"/>
<path d="${VETAS}" fill="#1f130a" fill-opacity=".22"/><rect x="10" y="48" width="230" height="16" fill="url(#alero)"/>
<path d="M16 106.5C80 105.6 170 107.4 234 106.5V108.6C170 109.5 80 107.7 16 108.6Z" fill="#1c1209" fill-opacity=".55"/><path d="M16 108.6C80 107.7 170 109.5 234 108.6V109.6C170 110.5 80 108.7 16 109.6Z" fill="#a07a50" fill-opacity=".25"/>
<path d="M237 48h3v116h-3Z" fill="#a8845a" fill-opacity=".25"/>
<g fill="#1a110a"><circle cx="18" cy="56" r="2.2"/><circle cx="232" cy="56" r="2.2"/><circle cx="18" cy="156" r="2.2"/><circle cx="232" cy="156" r="2.2"/></g>
${fila(56, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC)}${fila(108, etq.limite, s.limite, s.limiteTxt, 1, fundeL)}${farol}
<path d="M-16 37L125 -1L266 37V44L125 6L-16 44Z" fill="url(#techo)"/>
${hielo ? hielo.html : `<path d="${carambanos(c)}" fill="url(#hielo)"/>`}
${nieveT ? nieveT.html : `<path d="${nieveTecho(c)}" fill="url(#nieveT)"/>`}
<path d="M-60 320V218C-24 204 22 198 60 202C104 207 148 200 192 201C232 203 268 210 310 220V320Z" fill="url(#su3)"/></g>`

  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050913"/><stop offset=".45" stop-color="#0b1325"/><stop offset=".78" stop-color="#16233f"/><stop offset="1" stop-color="#22335a"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#d2ddf5" stop-opacity=".34"/><stop offset=".3" stop-color="#a9bbe2" stop-opacity=".12"/><stop offset="1" stop-color="#a9bbe2" stop-opacity="0"/></radialGradient>
<radialGradient id="lunag" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#f6f7fb"/><stop offset=".65" stop-color="#e2e6ef"/><stop offset="1" stop-color="#b4bccd"/></radialGradient>
<filter id="suave" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.1"/></filter>
<filter id="terminador" x="-.3" y="-.3" width="1.6" height="1.6"><feGaussianBlur stdDeviation="1.8"/></filter>
<mask id="fase"><rect width="1600" height="1000" fill="#000"/><circle cx="${MX}" cy="${MY}" r="${MR}" fill="#fff"/><path transform="translate(${MX} ${MY})" d="${SOMBRA_LUNA}" fill="#000" filter="url(#terminador)"/></mask>
<linearGradient id="roca0" x1="0" y1="380" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3e4b74"/><stop offset="1" stop-color="#26315a"/></linearGradient>
<linearGradient id="sierraN" x1="0" y1="340" x2="0" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b6c3e2"/><stop offset=".6" stop-color="#8e9fc8"/><stop offset="1" stop-color="#7486b4"/></linearGradient>
<linearGradient id="lomas" x1="0" y1="560" x2="0" y2="680" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c2846"/><stop offset="1" stop-color="#141c33"/></linearGradient>
<linearGradient id="br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3b63" stop-opacity="0"/><stop offset="1" stop-color="#2a3b63" stop-opacity=".8"/></linearGradient>
<linearGradient id="su0" x1="0" y1="600" x2="0" y2="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5a6f9c"/><stop offset="1" stop-color="#34466f"/></linearGradient>
<linearGradient id="su1" x1="0" y1="670" x2="0" y2="800" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7389b5"/><stop offset="1" stop-color="#43577f"/></linearGradient>
<linearGradient id="su2" x1="0" y1="700" x2="0" y2="960" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9aafd6"/><stop offset=".3" stop-color="#7b91bd"/><stop offset="1" stop-color="#465b86"/></linearGradient>
<linearGradient id="su3" x1="0" y1="830" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#90a6cf"/><stop offset=".4" stop-color="#6178a6"/><stop offset="1" stop-color="#2e3f66"/></linearGradient>
<linearGradient id="rs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3b68" stop-opacity=".34"/><stop offset=".45" stop-color="#2a3b68" stop-opacity=".2"/><stop offset="1" stop-color="#2a3b68" stop-opacity="0"/></linearGradient>
<linearGradient id="st" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#1e2d55" stop-opacity=".5"/><stop offset=".6" stop-color="#1e2d55" stop-opacity=".28"/><stop offset="1" stop-color="#1e2d55" stop-opacity="0"/></linearGradient>
<linearGradient id="capa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5ff"/><stop offset=".6" stop-color="#d5e0f4"/><stop offset="1" stop-color="#a9bbdf"/></linearGradient><linearGradient id="capaI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3d0ea"/><stop offset=".6" stop-color="#a2b3d8"/><stop offset="1" stop-color="#7486b4"/></linearGradient>
<linearGradient id="folC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#070c11"/><stop offset="1" stop-color="#16232e"/></linearGradient><linearGradient id="folM" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0e1a25"/><stop offset="1" stop-color="#1d2e3d"/></linearGradient>
<linearGradient id="capaMD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6d2ea"/><stop offset="1" stop-color="#8fa2c9"/></linearGradient><linearGradient id="capaMI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9eafd1"/><stop offset="1" stop-color="#6b7eab"/></linearGradient>
<linearGradient id="vs" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#e6eeff" stop-opacity=".6"/><stop offset="1" stop-color="#e6eeff" stop-opacity="0"/></linearGradient>
<linearGradient id="rf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#eef3ff" stop-opacity="0"/><stop offset=".5" stop-color="#eef3ff" stop-opacity=".4"/><stop offset="1" stop-color="#eef3ff" stop-opacity="0"/></linearGradient>
<filter id="bv" filterUnits="userSpaceOnUse" x="0" y="250" width="1600" height="300"><feGaussianBlur stdDeviation="3"/></filter>
<linearGradient id="roca" x1=".85" y1=".05" x2=".2" y2=".95"><stop offset="0" stop-color="#6b6870"/><stop offset=".5" stop-color="#37343b"/><stop offset="1" stop-color="#18161b"/></linearGradient>
<linearGradient id="tapa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eaf8" stop-opacity=".95"/><stop offset="1" stop-color="#9fb1d4" stop-opacity=".85"/></linearGradient>
<radialGradient id="calor" cx="0" cy="-14" r="125" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffa04a" stop-opacity=".95"/><stop offset=".55" stop-color="#ff8a3a" stop-opacity=".7"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient><filter id="bf" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="8"/></filter>
<linearGradient id="borde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb062" stop-opacity=".95"/><stop offset=".55" stop-color="#ff9a4a" stop-opacity=".25"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></linearGradient>
<linearGradient id="corteza" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e4a2c"/><stop offset="1" stop-color="#2a190e"/></linearGradient>
<radialGradient id="lecho"><stop offset="0" stop-color="#ffc062"/><stop offset=".5" stop-color="#ff6a1f" stop-opacity=".65"/><stop offset="1" stop-color="#c2410c" stop-opacity="0"/></radialGradient>
<linearGradient id="fg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c8321a"/><stop offset=".5" stop-color="#f6701f"/><stop offset="1" stop-color="#ffae45" stop-opacity=".85"/></linearGradient>
<linearGradient id="fg2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff8f2a"/><stop offset="1" stop-color="#ffd66e"/></linearGradient>
<linearGradient id="fg3" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#fffbe6"/></linearGradient>
<radialGradient id="gl1"><stop offset="0" stop-color="#ff8c3a" stop-opacity=".36"/><stop offset=".45" stop-color="#ff8c3a" stop-opacity=".12"/><stop offset="1" stop-color="#ff8c3a" stop-opacity="0"/></radialGradient>
<radialGradient id="humedo"><stop offset="0" stop-color="#36405f" stop-opacity=".35"/><stop offset=".7" stop-color="#36405f" stop-opacity=".12"/><stop offset="1" stop-color="#36405f" stop-opacity="0"/></radialGradient>
<radialGradient id="gl2"><stop offset="0" stop-color="#ffa055" stop-opacity=".85"/><stop offset=".45" stop-color="#ff8a3a" stop-opacity=".3"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient>
<radialGradient id="calido"><stop offset="0" stop-color="#ff8f3e" stop-opacity=".45"/><stop offset=".55" stop-color="#ff8f3e" stop-opacity=".12"/><stop offset="1" stop-color="#ff8f3e" stop-opacity="0"/></radialGradient>
<linearGradient id="hum" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b9c6de" stop-opacity="0"/><stop offset=".25" stop-color="#b9c6de" stop-opacity=".6"/><stop offset=".8" stop-color="#b9c6de" stop-opacity=".2"/><stop offset="1" stop-color="#b9c6de" stop-opacity="0"/></linearGradient>
<filter id="bs" filterUnits="userSpaceOnUse" x="-60" y="560" width="1720" height="520"><feGaussianBlur stdDeviation="2.6"/></filter>
<filter id="bq"><feGaussianBlur stdDeviation="1.3"/></filter>
<filter id="bh" x="-1" y="-.2" width="3" height="1.4"><feGaussianBlur stdDeviation="2.6"/></filter>
<radialGradient id="pf"><stop offset="0" stop-color="#f0f6ff" stop-opacity=".95"/><stop offset=".55" stop-color="#e2ecff" stop-opacity=".7"/><stop offset="1" stop-color="#e2ecff" stop-opacity="0"/></radialGradient>
<linearGradient id="bloque" x1=".8" y1="0" x2=".2" y2="1"><stop offset="0" stop-color="#f6f9ff"/><stop offset="1" stop-color="#9fb3d8"/></linearGradient>
<linearGradient id="poste" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22160d"/><stop offset="1" stop-color="#3f2a19"/></linearGradient>
<linearGradient id="tabla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3d25"/><stop offset="1" stop-color="#3c2816"/></linearGradient>
<linearGradient id="alero" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140c06" stop-opacity=".6"/><stop offset="1" stop-color="#140c06" stop-opacity="0"/></linearGradient>
<linearGradient id="techo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2817"/><stop offset="1" stop-color="#1b110a"/></linearGradient>
<linearGradient id="hielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2ecfc" stop-opacity=".95"/><stop offset="1" stop-color="#a7bde2" stop-opacity=".55"/></linearGradient>
<linearGradient id="nieveT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f6ff"/><stop offset="1" stop-color="#b8c8e6"/></linearGradient>
<path id="sierra" d="${compactar(`M${linea(SIERRA)}L1640 660L-40 660Z`)}"/><clipPath id="cpSierra"><use href="#sierra"/></clipPath><path id="g2" d="${SUELOS[2]}"/>
<clipPath id="cpCer"><path d="${PINO_FOGATA}"/></clipPath><clipPath id="cpG2"><use href="#g2"/></clipPath>
</defs><style>
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.15}50%{opacity:.9}}
.co{animation-name:co;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes co{0%{opacity:0;transform:translate(0,0)}6%{opacity:1}94%{opacity:1}100%{opacity:0;transform:translate(var(--dx),${CICLO}px)}}
.s1,.s2{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.s1{animation-name:s1}.s2{animation-name:s2}
@keyframes s1{from{transform:skewX(-${SWAY[1]}deg)}to{transform:skewX(${SWAY[1]}deg)}}@keyframes s2{from{transform:skewX(-${SWAY[2]}deg)}to{transform:skewX(${SWAY[2]}deg)}}
.fk{animation-name:fk;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes fk{from{transform:scale(1,.93) skewX(-3deg)}to{transform:scale(1,1.07) skewX(3deg)}}
.lg{animation-name:lg;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes lg{0%{opacity:0;transform:translateY(0) scale(1)}20%{opacity:.9}100%{opacity:0;transform:translateY(-34px) scale(.4)}}
.gf{animation-name:gf;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes gf{from{opacity:.82}to{opacity:1}}
.ps{animation-name:ps;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ps{from{opacity:.55;transform:translateX(6px)}to{opacity:1;transform:translateX(-10px)}}
.rg{animation-name:rg;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes rg{0%{opacity:0;transform:translateX(160px)}25%{opacity:1}75%{opacity:1}100%{opacity:0;transform:translateX(-260px)}}
.sp{fill:#ffb54a}.em{animation-name:em;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes em{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-120px)}}
.hm{animation-name:hm;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes hm{0%{opacity:0;transform:translate(0,0)}25%{opacity:1}70%{opacity:.7}100%{opacity:0;transform:translate(10px,-170px)}}
.ow{transform:translate(1700px,320px);animation:ow 2.6s linear 1 both}@keyframes ow{0%{transform:translate(1560px,326px);opacity:0}4%{opacity:1}35%{transform:translate(1080px,352px)}70%{transform:translate(560px,374px)}96%{opacity:1}100%{transform:translate(64px,404px);opacity:0}}
.ala{animation:ala 2.6s ease-in-out 1 both}@keyframes ala{0%,22%,44%{transform:rotate(-24deg)}11%,33%,55%{transform:rotate(20deg)}66%,100%{transform:rotate(-3deg)}}
.ph{opacity:0;animation:ph 1.1s ease-out 1 both}@keyframes ph{0%{opacity:0}8%{opacity:.85}100%{opacity:0}}
.ab{animation:ab 2s 1 both}
.ap{fill:#eaf1ff;opacity:0;animation:ap 1.1s cubic-bezier(.5,0,.9,.6) 1 both}@keyframes ap{from{opacity:.9;transform:translate(0,0)}85%{opacity:.9}to{opacity:0;transform:translate(6px,var(--dy))}}
.du{opacity:0;animation:du 1.6s ease-out 1 both}@keyframes du{0%{opacity:0;transform:translate(0,0) scale(.25)}10%{opacity:.95}55%{opacity:.7}100%{opacity:0;transform:translate(var(--vx),var(--vy)) scale(var(--sc))}}
.pr{fill:#f2f7ff;opacity:0;animation:pr 1.2s ease-out 1 both}@keyframes pr{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}100%{opacity:0;transform:translate(var(--vx),var(--vy))}}
.et{font:600 11.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.7px;fill:#e9d8b4}.va{font:700 27px 'Segoe UI',system-ui,sans-serif;fill:#fff4dc;text-anchor:end}
${reglas.join('').replace(/([^\w.])0\.(\d)/g, '$1.$2')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}
<circle cx="${MX}" cy="${MY}" r="190" fill="url(#halo)"/><g transform="translate(${MX} ${MY})"><circle r="${MR}" fill="#1a2132"/><g opacity=".1">${LUNA}</g></g><g mask="url(#fase)"><g transform="translate(${MX} ${MY})">${LUNA}</g></g>
<use href="#sierra" fill="url(#roca0)"/><g clip-path="url(#cpSierra)"><path d="${MANTO}" fill="url(#sierraN)"/><path d="${compactar(ARISTAS)}" fill="#3a4874" fill-opacity=".7"/><path d="${compactar(SOMBRA_SIERRA)}" fill="#0f1738" fill-opacity=".4"/></g>${ventiscas}
<path d="${BOSQUE_SIERRA}" fill="#18223d"/><rect y="470" width="1600" height="190" fill="url(#br)"/>
<path d="${LOMAS}" fill="url(#lomas)"/><rect y="560" width="1600" height="100" fill="url(#br)" opacity=".7"/>
${pinosLej}${sube(0, `<path d="${SUELOS[0]}" fill="url(#su0)"/>`)}${trineo}<rect y="600" width="1600" height="130" fill="url(#br)" opacity=".6"/>
${conVelo(0, coposAtras)}
${pinosMed}${sueloMed}${barrido(1)}
${buho}
${pinosCer}${aludRama}${sueloCer}${barrido(2)}
${zorro}
${sube(2, fuego + clawd)}${aludSuelo}
${sueloFrente}${barrido(3)}
${conVelo(1, coposFrente)}
${rotulo}
</svg>`
}
