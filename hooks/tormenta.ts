import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, cuadrilla, type Tarea } from './clawd.ts'
import { compacto, apretar, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, fundidoFijo, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, type Estado } from './comun.ts'

const { r, n } = azar(4021)
const q = Math.round
const u = (a: number, b: number) => a + r() * (b - a)
const f1 = (v: number) => +v.toFixed(1)
type P = [number, number]
type Lobulo = [number, number, number, number]

const LUNA: P = [1250, 250]

function trazo(pts: P[], cerrar = true) {
  let d = ''
  let px = 0
  let py = 0
  const nums: number[] = []
  pts.forEach(([x, y], i) => {
    const X = q(x)
    const Y = q(y)
    if (i === 0) d = `M${X} ${Y}l`
    else if (X !== px || Y !== py) nums.push(X - px, Y - py)
    px = X
    py = Y
  })
  return d + nums.join(' ').replace(/ -/g, '-') + (cerrar ? 'Z' : '')
}

function suave(p: P[], cerrado = true) {
  const m = p.length
  const g = (i: number) => p[cerrado ? ((i % m) + m) % m : Math.min(m - 1, Math.max(0, i))]!
  let d = `M${q(g(0)[0])} ${q(g(0)[1])}`
  for (let i = 0; i < (cerrado ? m : m - 1); i++) {
    const [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    d += `C${q(p1[0] + (p2[0] - p0[0]) / 6)} ${q(p1[1] + (p2[1] - p0[1]) / 6)} ${q(p2[0] - (p3[0] - p1[0]) / 6)} ${q(p2[1] - (p3[1] - p1[1]) / 6)} ${q(p2[0])} ${q(p2[1])}`
  }
  return cerrado ? d + 'Z' : d
}

const mancha = (cx: number, cy: number, rx: number, ry: number, k = 9, desv = 0.28) =>
  suave(
    Array.from({ length: k }, (_, i): P => {
      const a = ((i + r() * 0.4) / k) * Math.PI * 2
      const f = 1 + (r() - 0.5) * 2 * desv
      return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]
    }),
  )

// Rama de ancho decreciente sobre una spline que pasa por los puntos, con punta roma.
function rama(pts: P[], w0: number, w1: number, paso = 7) {
  const m = pts.length
  const g = (i: number) => pts[Math.min(m - 1, Math.max(0, i))]!
  const eje: P[] = []
  for (let i = 0; i < m - 1; i++) {
    const [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    const k = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / paso))
    for (let j = 0; j < k; j++) {
      const t = j / k
      const [t2, t3] = [t * t, t * t * t]
      const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      eje.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  eje.push(pts[m - 1]!)
  const izq: P[] = []
  const der: P[] = []
  eje.forEach(([x, y], i) => {
    const [a, b] = [eje[Math.max(0, i - 1)]!, eje[Math.min(eje.length - 1, i + 1)]!]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    const t = i / (eje.length - 1)
    const w = (w0 + (w1 - w0) * Math.pow(t, 0.8)) / 2
    izq.push([x + nx * w, y + ny * w])
    der.push([x - nx * w, y - ny * w])
  })
  const [a, b] = [eje[eje.length - 2]!, eje[eje.length - 1]!]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return orientado([...izq, [b[0] + ((b[0] - a[0]) / l) * w1 * 1.4, b[1] + ((b[1] - a[1]) / l) * w1 * 1.4], ...der.reverse()])
}
const orientado = (p: P[]) => trazo(p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * y, 0) < 0 ? p.reverse() : p)

// Silueta de una nube: unión de lóbulos elípticos, recortada por abajo con una base irregular.
function silueta(lobs: Lobulo[], base: (x: number) => number, paso = 5) {
  const x0 = Math.min(...lobs.map(l => l[0] - l[2]))
  const x1 = Math.max(...lobs.map(l => l[0] + l[2]))
  const arriba: P[] = []
  const abajo: P[] = []
  for (let x = x0 + 1; x < x1; x += paso) {
    let sup = Infinity
    let inf = -Infinity
    for (const [cx, cy, rx, ry] of lobs) {
      const t = (x - cx) / rx
      if (Math.abs(t) >= 1) continue
      const h = ry * Math.sqrt(1 - t * t)
      sup = Math.min(sup, cy - h)
      inf = Math.max(inf, cy + h)
    }
    const b = Math.min(inf, base(x))
    if (sup === Infinity || b - sup < 1.5) continue
    arriba.push([x, sup])
    abajo.push([x, b])
  }
  return trazo([...arriba, ...abajo.reverse()])
}

type Capa = { id: string; d: string; t1: P; t2: P }
type Nube = { cuerpo: Capa; bultos: Capa[] }

const elipse = (lobs: Lobulo[], x: number, f: (a: number, b: number) => number, ini: number, signo: number) =>
  lobs.reduce((acc, [cx, cy, rx, ry]) => {
    const t = (x - cx) / rx
    return Math.abs(t) < 1 ? f(acc, cy + signo * ry * Math.sqrt(1 - t * t)) : acc
  }, ini)

function luzDe(cx: number, cy: number, luz?: P): P {
  const dist = Math.hypot(LUNA[0] - cx, LUNA[1] - cy) || 1
  const L0 = luz ?? [(LUNA[0] - cx) / dist, (LUNA[1] - cy) / dist]
  const L: P = [L0[0] * 0.7, L0[1] * 0.7 - 0.55]
  const m = Math.hypot(...L)
  return [L[0] / m, L[1] / m]
}
const capa = (id: string, d: string, L: P, k1: number, k2: number): Capa => ({ id, d, t1: [f1(L[0] * k1 * 0.3), -k1], t2: [f1(-L[0] * k2), f1(-L[1] * k2)] })

function cumulo(id: string, x0: number, x1: number, yb: number, alto: number, pico: number, o: { luz?: P; plano?: number; textura?: number; bultos?: number; k?: [number, number]; paso?: number } = {}): Nube {
  const w = x1 - x0
  const xp = x0 + pico * w
  const plano = o.plano ?? 1
  const env = (x: number) => {
    const t = (x - xp) / (x < xp ? xp - x0 : x1 - xp)
    return Math.pow(Math.max(0, 1 - t * t), 0.7)
  }
  const lobs: Lobulo[] = [[(x0 + x1) / 2, yb, w / 2, alto * 0.38]]
  const [ga, gb] = [u(0, 6), u(0, 6)]
  const techo0 = (x: number) => yb - alto * (0.14 + 0.86 * env(x)) + alto * (0.07 * Math.sin(x / 61 + ga) + 0.035 * Math.sin(x / 23 + gb))
  for (let x = x0 + w * 0.03; x < x1 - w * 0.02; ) {
    const e = env(x)
    const rr = alto * (0.07 + 0.4 * r() ** 2.2) * (0.45 + 0.55 * e)
    lobs.push([x, techo0(x) + rr * u(0.75, 0.95), rr * u(1, 1.35) * plano, rr])
    x += rr * u(0.45, 0.85) * plano
  }
  const techo = (x: number) => elipse(lobs, x, Math.min, Infinity, -1)
  const k = Math.round((w / 60) * (o.textura ?? 1))
  for (let i = 0; i < k; i++) {
    const x = u(x0 + w * 0.06, x1 - w * 0.06)
    const s = techo(x)
    if (s === Infinity) continue
    const rr = alto * u(0.03, 0.06)
    lobs.push([x, s + rr * u(0.3, 0.8), rr * u(1, 1.6) * plano, rr])
  }
  const fa = u(0, 6)
  const pend = u(-0.06, 0.06)
  const colgajos = Array.from({ length: Math.max(1, Math.round(w / 110)) }, () => ({ c: u(x0 + w * 0.1, x1 - w * 0.1), s: u(10, 44), a: u(6, 24) * (r() < 0.5 ? 1 : -0.6) }))
  const base = (x: number) =>
    yb + pend * (x - (x0 + x1) / 2) + 8 * Math.sin(x / 83 + fa) + 4 * Math.sin(x / 29 + fa * 2) + 2 * Math.sin(x / 11 + fa) + colgajos.reduce((acc, c) => acc + c.a * Math.exp(-(((x - c.c) / c.s) ** 2)), 0)
  const L = luzDe((x0 + x1) / 2, yb - alto / 2, o.luz)
  const [k1, k2] = o.k ?? [30, 10]
  const nb = o.bultos ?? Math.round(w / 150)
  const bultos: { top: number; d: string }[] = []
  for (let j = 0; j < nb; j++) {
    const bajo = j >= nb - Math.max(1, Math.round(nb / 3))
    const x = x0 + w * (0.1 + (0.8 * (j + u(0.1, 0.9))) / nb)
    const s = techo(x)
    if (s === Infinity) continue
    const bw = w * u(0.14, 0.26)
    const bh = alto * u(0.22, 0.4)
    const top = bajo ? yb - bh * u(0.9, 1.3) : s + alto * u(0.1, 0.28)
    const m = 2 + Math.floor(r() * 3)
    const pl: Lobulo[] = Array.from({ length: m }, (_, i) => {
      const ry = bh * u(0.32, 0.55)
      return [x - bw / 2 + (bw * (i + 0.5)) / m + u(-6, 6), top + ry + u(0, bh * 0.12), (bw / m) * u(1, 1.4), ry]
    })
    bultos.push({ top, d: silueta(pl, () => Infinity, 8) })
  }
  bultos.sort((a, b) => a.top - b.top)
  return { cuerpo: capa(id, silueta(lobs, base, o.paso ?? 8), L, k1, k2), bultos: bultos.map((b, i) => capa(`${id}${i}`, b.d, L, k1 * 0.4, k2 * 0.7)) }
}

type Estilo = { base: string; borde: string; luz: string; cuerpo: string; difusa?: boolean }
const CERCA_E: Estilo = { base: '#0d121b', borde: '#242e43', luz: 'url(#luz)', cuerpo: 'url(#cN)', difusa: true }
const BULTO_E: Estilo = { base: '#141b29', borde: '#2f3b57', luz: 'url(#luz2)', cuerpo: 'url(#cN)', difusa: true }
const LEJOS_E: Estilo = { base: '#1d263a', borde: '#36445f', luz: '#61739a', cuerpo: 'url(#cF)' }

const pintar = (c: Capa, e: Estilo, opR: string) =>
  `<use href="#${c.id}" fill="${e.base}"/><g clip-path="url(#${c.id}c)"><g clip-path="url(#${c.id}k)"><use href="#${c.id}" fill="${e.borde}"/><use href="#${c.id}" class="xr" opacity="${opR}" fill="${e.luz}"/><use href="#${c.id}" transform="translate(${f1(c.t2[0])} ${f1(c.t2[1])})" fill="${e.cuerpo}" filter="url(#sn)"/>${e.difusa ? `<use href="#${c.id}" class="xr" opacity="${opR}" fill="url(#luzC)"/>` : ''}</g></g>`

const bulto = (c: Capa, opR: string) =>
  `<g clip-path="url(#${c.id}c)"><use href="#${c.id}" class="xr" opacity="${opR}" fill="url(#luz2)"/><use href="#${c.id}" transform="translate(${f1(c.t2[0] * 1.6)} ${f1(c.t2[1] * 1.6)})" fill="url(#cN)" filter="url(#sn)"/></g>`

const NUBES = {
  A: cumulo('a', 30, 650, 430, 330, 0.44, { k: [24, 11] }),
  B: cumulo('b', 826, 1150, 372, 176, 0.6, { k: [20, 7], bultos: 3 }),
  C: cumulo('c', 1408, 1800, 300, 196, 0.36, { k: [20, 7], bultos: 3 }),
  D: cumulo('d', 980, 1660, 540, 210, 0.64, { k: [20, 7], bultos: 4 }),
  E0: cumulo('e', -40, 330, 200, 124, 0.42, { k: [22, 8], bultos: 2 }),
  E1: cumulo('h', 520, 990, 238, 172, 0.55, { k: [26, 9], bultos: 3 }),
  E2: cumulo('i', -60, 440, 556, 70, 0.62, { plano: 1.5, k: [16, 6], bultos: 2 }),
  E3: cumulo('j', 570, 1060, 492, 124, 0.45, { k: [22, 8], bultos: 3 }),
}
const LEJANAS = [
  [0, 330, 150, 74, 0.4, 1.1],
  [250, 520, 104, 50, 0.6, 1.1],
  [520, 860, 232, 84, 0.62, 1.1],
  [960, 1230, 120, 62, 0.5, 1.15],
  [1360, 1760, 196, 92, 0.45, 1.05],
  [130, 450, 306, 56, 0.5, 1.2],
  [1080, 1420, 330, 58, 0.4, 1.2],
].map(([x0, x1, yb, alto, pico, plano], i) => cumulo(`f${i}`, x0!, x1!, yb!, alto!, pico!, { luz: [0, -1], plano, textura: 1.4, bultos: 0, k: [16, 4], paso: 10 }).cuerpo)
const TODAS = [...Object.values(NUBES).flatMap(nb => [nb.cuerpo, ...nb.bultos]), ...LEJANAS]

const velo = (x: number, yb: number, w: number, ancho: number) => {
  const dx = -70
  const pts: P[] = [[x - w / 2, yb - 30], [x + w / 2, yb - 30]]
  for (let i = 1; i <= 4; i++) pts.push([x + w / 2 + (dx * i) / 4 + u(-14, 14) + (ancho * i) / 8, yb - 30 + (i * (760 - yb)) / 4])
  pts.push([x - w / 2 + dx - ancho / 3, 770])
  for (let i = 3; i >= 1; i--) pts.push([x - w / 2 + (dx * i) / 4 + u(-14, 14) - (ancho * i) / 10, yb - 30 + (i * (760 - yb)) / 4])
  for (let i = 0; i < 14; i++) r() // conserva la secuencia de azar de la escena
  const nucleo: P[] = [[x - w * 0.15, yb - 10], [x + w * 0.1, yb - 10], [x + w * 0.05 + dx * 0.7, 700], [x - w * 0.22 + dx * 0.75, 700]]
  return { d: suave(pts), nucleo: suave(nucleo) }
}
const VELOS = { A: [velo(250, 452, 150, 40), velo(470, 440, 90, 30)], D: [velo(1440, 536, 130, 30)], E3: [velo(760, 490, 110, 30)] }

function colinas(base: number, amp: number, f0: number, f1_: number, dom: [number, number, number], pts: P[] = []) {
  for (let x = -60; x <= 1700; x += n(55, 120)) {
    const h = 0.5 + 0.32 * Math.sin(x / 310 + f0) + 0.18 * Math.sin(x / 113 + f1_) + dom[2] * Math.exp(-(((x - dom[0]) / dom[1]) ** 2))
    pts.push([x, base - amp * h + n(-3, 3)])
  }
  return suave(pts, false)
}
const PERFIL_CERROS: P[] = []
const CERROS = colinas(716, 34, 2.2, 5, [250, 190, 0.9], PERFIL_CERROS)
const LOMAS = colinas(752, 20, 4.4, 0.7, [1500, 240, 0.5])

const bez = (a: P, b: P, c: P, t: number): P => {
  const v = 1 - t
  return [v * v * a[0] + 2 * v * t * b[0] + t * t * c[0], v * v * a[1] + 2 * v * t * b[1] + t * t * c[1]]
}
function tubo(a: P, b: P, c: P, w0: number, w1: number, m = 8) {
  const izq: P[] = []
  const der: P[] = []
  for (let i = 0; i <= m; i++) {
    const t = i / m
    const [x, y] = bez(a, b, c, t)
    const tx = 2 * (1 - t) * (b[0] - a[0]) + 2 * t * (c[0] - b[0])
    const ty = 2 * (1 - t) * (b[1] - a[1]) + 2 * t * (c[1] - b[1])
    const l = Math.hypot(tx, ty) || 1
    const w = (w0 + (w1 - w0) * t) / 2
    izq.push([x - (ty / l) * w, y + (tx / l) * w])
    der.push([x + (ty / l) * w, y - (tx / l) * w])
  }
  return trazo([...izq, ...der.reverse()])
}

const RAMAS: [P, P, P, number, number][] = [
  [[1306, 802], [1326, 712], [1288, 648], 38, 25],
  [[1288, 650], [1242, 602], [1170, 582], 21, 12],
  [[1170, 582], [1124, 570], [1076, 552], 12, 4],
  [[1288, 652], [1294, 592], [1258, 542], 18, 10],
  [[1258, 542], [1238, 508], [1196, 490], 10, 3.5],
  [[1294, 632], [1330, 612], [1338, 588], 9, 4],
  [[1338, 588], [1338, 568], [1320, 556], 4, 1.5],
  [[1302, 694], [1266, 680], [1224, 676], 10, 3],
  [[1210, 590], [1190, 560], [1150, 546], 6, 2],
  [[1262, 548], [1280, 520], [1270, 498], 6, 2],
  [[1124, 570], [1100, 584], [1060, 590], 5, 1.5],
  [[1236, 512], [1210, 516], [1160, 520], 4, 1.5],
]
const BASE_ARBOL: P = [1306, 802]
const MADERA =
  rama([[1308, 808], [1324, 744], [1308, 690], [1288, 646]], 38, 25) +
  rama([[1298, 800], [1276, 808], [1248, 813]], 13, 1.4) +
  rama([[1318, 800], [1344, 808], [1374, 812]], 11, 1.2) +
  RAMAS.slice(1).map(([a, b, c, w0, w1]) => rama([a, bez(a, b, c, 0.5), c], w0, w1)).join('')

// Masas de follaje [cx, cy, rx, ry, al frente]: borde dentado y jirones hacia la izquierda, a sotavento.
const MASAS: [number, number, number, number, number][] = [
  [1176, 528, 88, 44, 0],
  [1266, 536, 50, 36, 0],
  [1116, 552, 80, 38, 1],
  [1222, 490, 78, 43, 1],
  [1060, 586, 40, 18, 1],
  [1200, 600, 56, 28, 1],
  [1304, 558, 32, 25, 1],
  [1226, 668, 36, 14, 1],
]
function copa(cx: number, cy: number, rx: number, ry: number) {
  const [fa, fb] = [u(0, 6), u(0, 6)]
  const R = (a: number): P => {
    const k = 1 + 0.14 * Math.sin(a * 3 + fa) + 0.08 * Math.sin(a * 5 + fb)
    return [Math.cos(a) * rx * k * (1 + Math.max(0, -Math.cos(a)) * 0.2), Math.sin(a) * ry * k * (Math.sin(a) > 0 ? 0.9 : 1)]
  }
  const p0 = R(0)
  let d = `M${q(cx + p0[0])} ${q(cy + p0[1])}`
  for (let a = 0; a < Math.PI * 2 - 0.03; ) {
    const largo = u(6, 15)
    const a1 = Math.min(Math.PI * 2, a + largo / Math.hypot(...R(a)))
    const izq = -Math.cos(a) > 0.3
    const alto = u(0.28, 0.6) * (izq && r() < 0.3 ? 0.7 + u(1.3, 2.9) * 0.3 : 1) * largo
    const [x, y] = R((a + a1) / 2)
    const m = Math.hypot(x, y) || 1
    const h = alto * 1.7
    const [ex, ey] = R(a1)
    d += `Q${q(cx + x + (x / m) * h - (izq ? h * 0.2 : 0))} ${q(cy + y + (y / m) * h)} ${q(cx + ex)} ${q(cy + ey)}`
    a = a1
  }
  return d + 'Z'
}
const HOJAS_ATRAS = MASAS.filter(m => !m[4]).map(([x, y, a, b]) => copa(x, y, a, b)).join('')
const HOJAS = MASAS.filter(m => m[4]).map(([x, y, a, b]) => copa(x, y, a, b)).join('')
const HOJAS_IN = MASAS.filter(m => m[4] && m[2] > 40)
  .flatMap(([x, y, a, b]) => Array.from({ length: 3 }, () => copa(x + u(-0.45, 0.35) * a, y + u(-0.1, 0.4) * b, a * u(0.28, 0.42), b * u(0.35, 0.5))))
  .join('')

function cercado() {
  const xs = [1112, 1156, 1196, 1242, 1352, 1404, 1450, 1506, 1560]
  const info = xs.map((x, i) => {
    const y = 790 + (x - 1112) * 0.035 + n(-2, 2)
    const h = n(52, 64) * (i === 6 ? 0.55 : 1)
    const tilt = i === 2 ? 0.22 : i === 7 ? -0.16 : n(-0.07, 0.07)
    return { x, y, h, tx: Math.tan(tilt) * h }
  })
  const en = (p: (typeof info)[number], f: number): P => [p.x + p.tx * f, p.y - p.h * f]
  const postes = info.map(p => trazo([[p.x - 4, p.y + 2], [p.x + p.tx - 3.5, p.y - p.h], [p.x + p.tx + 3.5, p.y - p.h + n(0, 5)], [p.x + 4, p.y + 2]])).join('')
  let alambre = ''
  for (const f of [0.42, 0.82]) {
    for (let i = 0; i < info.length - 1; i++) {
      if (i === 3) continue
      const a = en(info[i]!, f)
      const b = en(info[i + 1]!, f)
      if (f > 0.7 && i === 5) {
        alambre += `M${f1(a[0])} ${f1(a[1])}q12 26 6 46`
        continue
      }
      const tramo = `M${f1(a[0])} ${f1(a[1])}Q${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2 + n(3, 8))} ${f1(b[0])} ${f1(b[1])}`
      if (i !== 2) alambre += tramo
    }
  }
  return { postes, alambre }
}
const { postes: POSTES, alambre: ALAMBRE } = cercado()

function macolla(h: number, k: number) {
  let d = ''
  for (let j = 0; j < k; j++) {
    const bx = (j - (k - 1) / 2) * n(3, 7)
    const hj = h * n(0.45, 1.1)
    const dx = -12 * (hj / h) * n(0.5, 1.4) + n(-4, 3)
    d += `M${q(bx - 3)} 0Q${q(bx + dx * 0.2)} ${q(-hj * 0.55)} ${q(bx + dx)} ${q(-hj)}Q${q(bx + dx * 0.55 + 2)} ${q(-hj * 0.45)} ${q(bx + 3)} 0Z`
  }
  return d
}
const MACOLLAS = Array.from({ length: 5 }, () => macolla(60, 5))
const mover = (d: string, tx: number, ty: number, sx: number, sy: number) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${f1(tx + sx * +a)} ${f1(ty + sy * +b)}`)
// Misma forma en comandos relativos (m, q, z): el pasto pesa la mitad.
function relativo(d: string) {
  let [cx, cy, sx, sy] = [0, 0, 0, 0]
  const k = (v: number) => String(+v.toFixed(1)).replace(/^(-?)0\./, '$1.')
  return d.replace(/([MQZ])([^MQZ]*)/g, (_, c: string, a: string) => {
    if (c === 'Z') {
      ;[cx, cy] = [sx, sy]
      return 'z'
    }
    const v = a.trim().split(/\s+/).map(Number)
    const out = v.map((x, i) => k(x - (i % 2 ? cy : cx))).join(' ').replace(/ -/g, '-')
    ;[cx, cy] = [v[v.length - 2]!, v[v.length - 1]!]
    if (c === 'M') [sx, sy] = [cx, cy]
    return c.toLowerCase() + out
  })
}
function pasto(x0: number, x1: number, paso: [number, number], y0: number, y1: number, h0: number, h1: number) {
  const out: { x: number; y: number; usos: string; dur: number; ex: number }[] = []
  for (let x = x0; x < x1; x += n(paso[0], paso[1])) {
    const y = n(y0, y1)
    const usos = [0, 1, 2].map(j => {
      const g = Math.floor(r() * 5)
      const [tx, ty] = [q(x + j * n(18, 30)), q(y + n(-5, 5))]
      const [sx, sy] = [f1(n(0.8, 1.2) * (r() < 0.5 ? -1 : 1)), f1(n(h0, h1) / 60)]
      return mover(MACOLLAS[g]!, tx, ty, sx, sy)
    }).join('')
    out.push({ x: q(x), y: q(y), usos, dur: n(2.5, 4.5), ex: n(0, 4) })
  }
  return out
}
const PASTO_MEDIO = [...pasto(-10, 380, [110, 170], 800, 840, 24, 70), ...pasto(1180, 1640, [95, 150], 806, 846, 24, 74)]
const PASTO_FRENTE = [...pasto(-20, 360, [140, 190], 960, 1010, 70, 130), ...pasto(1260, 1650, [130, 180], 955, 1010, 70, 140)]
const PASTO_PIE = relativo(Array.from({ length: 12 }, (_, i) => {
  const x = i < 6 ? n(1240, 1380) : n(1100, 1580)
  const y = i < 6 ? n(798, 808) : 792 + (x - 1112) * 0.035 + n(0, 6)
  const g = Math.floor(r() * 5)
  const e = f1(n(0.3, 0.55))
  return mover(MACOLLAS[g]!, q(x), q(y), e, e)
}).join(''))

const CHARCO = suave([[-150, 2], [-128, -6], [-92, -8], [-62, -4], [-34, -10], [8, -13], [48, -9], [78, -3], [104, -8], [140, -7], [160, 0], [148, 7], [112, 9], [74, 6], [42, 13], [2, 13], [-38, 9], [-78, 11], [-122, 7]].map(([x, y]): P => [1330 + x!, 893 + y!]))
const CHARCO_IZQ = suave([[-104, 1], [-80, -3], [-44, -4], [-20, -2], [10, -5], [52, -4], [96, -1], [108, 2], [70, 3], [34, 6], [-6, 4], [-46, 5], [-86, 4]].map(([x, y]): P => [520 + x!, 778 + y!]))
const CHARCO_DER = suave([[-58, 1], [-40, -3], [-12, -4], [16, -6], [44, -3], [62, 0], [50, 4], [20, 5], [-14, 6], [-44, 4]].map(([x, y]): P => [1540 + x!, 846 + y!]))
const DESTELLO = Array.from({ length: 6 }, (_, i) => `M${q(1250 - u(6, 20) + i * 1.5)} ${885 + i * 3.4}h${q(u(14, 34))}`).join('')
const ANILLOS = [[1240, 890], [1300, 896], [1388, 892], [1456, 894], [520, 777], [1532, 846], [1196, 893]].map(([x, y], i) => ({ x: x!, y: y!, rx: y! < 800 ? 9 : 16, dur: 1.3 + (i % 3) * 0.45, ex: n(0, 3) })).filter((_, i) => [0, 2].includes(i))
mancha(1290, 806, 110, 7, 8, 0.15) // conserva la secuencia de azar de la escena
const LOMAS_SUELO = [mancha(560, 790, 300, 10, 10, 0.2), mancha(980, 812, 260, 9, 10, 0.2)]

const ESTRELLAS = Array.from({ length: 60 }, () => ({ x: n(0, 1600), y: n(10, 560), r: n(0.5, 1.4) }))
const MARES = [
  'M-39-4C-40-16-34-26-24-28C-14-31-4-27-4-18C-4-11-12-8-14-2C-16 4-8 8-4 13C0 19-6 24-14 22C-20 21-24 26-30 22C-37 16-38 6-39-4Z',
  'M0-18C1-24 10-24 13-19C15-15 13-11 16-9C21-11 26-7 25-1C29 2 32 8 30 14C28 19 22 18 21 13C19 10 16 13 13 13C10 12 11 7 13 4C8 4 3 0 4-6C5-10 0-13 0-18Z',
  'M26-14C27-19 34-19 35-14C36-9 32-7 29-8C27-9 26-11 26-14Z',
]
const LR = 36
const DISCO = `<circle r="${LR}" fill="url(#lunaG)"/><g transform="rotate(180) scale(${(LR / 44).toFixed(3)})"><g fill="#7f8aa6" fill-opacity=".45" filter="url(#mar)">${MARES.map(d => `<path d="${d}"/>`).join('')}</g><g fill="none" stroke="#f5f8ff" stroke-opacity=".35" stroke-width=".9"><path d="M-2 30L-6 14M-2 30L8 16M-2 30L-16 26M-2 30L12 34"/></g><circle cx="-2" cy="30" r="2.2" fill="#fbfcff"/><circle cx="-14" cy="-2" r="2" fill="none" stroke="#f0f4ff" stroke-opacity=".7"/><circle cx="-3" cy="-33" r="1.6" fill="#858fa8" fill-opacity=".5"/><circle cx="24" cy="24" r="2.4" fill="#858fa8" fill-opacity=".4"/><circle cx="-26" cy="30" r="1.8" fill="#858fa8" fill-opacity=".4"/></g>`

const periodoLluvia = (ang: number) => (ang > 15 ? 450 : 750)
const CELDA_LLUVIA = 200
type Gota = [number, number, number]
const RAFAGAS = Array.from({ length: 12 }, (_, i) => {
  const cerca = i % 2 === 1
  const k = i < 10 ? (cerca ? 27 : 45) : cerca ? 36 : 60
  const gotas: Gota[] = []
  for (let j = 0; j < k; j++) gotas.push([q(n(-450, 2050)), q(n(-300, 1300)), q(cerca ? n(18, 54) : n(8, 26))])
  return { gotas, cerca, op: cerca ? u(0.36, 0.58) : u(0.18, 0.36), w: cerca ? u(0.9, 1.4) : u(0.55, 0.85) }
})
const REGION_LOCAL = { x0: -250, x1: 1850, y0: -360, y1: 1360 }
const REGION_PANTALLA = { x0: -8, x1: 1608, y0: -8, y1: 1008 }
const gotasCache = new Map<string, string>()

// Gotas del tile [-300, -300+P) replicadas cada P y giradas `ang` grados sobre (800,500); solo las que la cortina puede mostrar.
function gotasHorneadas(i: number, ang: number) {
  const clave = `${i}|${ang}`
  const hecho = gotasCache.get(clave)
  if (hecho !== undefined) return hecho
  const a = (ang * Math.PI) / 180
  const [sa, ca] = [Math.sin(a), Math.cos(a)]
  const P_LLUVIA = periodoLluvia(ang)
  const reg = ang === 0 ? REGION_LOCAL : REGION_PANTALLA
  const rot = (x: number, y: number): P => [800 + (x - 800) * ca - (y - 500) * sa, 500 + (x - 800) * sa + (y - 500) * ca]
  const dentro = (x: number, y: number) => [0, 0.25, 0.5, 0.75, 1].some(t => {
    const [px, py] = [x - t * P_LLUVIA * sa, y + t * P_LLUVIA * ca]
    return px >= reg.x0 && px <= reg.x1 && py >= reg.y0 && py <= reg.y1
  })
  const celdas = new Map<string, string>()
  for (const [x, y, l] of RAFAGAS[i]!.gotas) {
    if (y >= -300 + P_LLUVIA * 1.25) continue
    const yt = ((y + 300) % P_LLUVIA) - 300
    for (let kk = -2; kk <= 5; kk++) {
      const [x0, y0] = rot(x, yt + kk * P_LLUVIA)
      const [x1, y1] = [x0 - l * sa, y0 + l * ca]
      if (!dentro(x0, y0) && !dentro(x1, y1)) continue
      const c = `${Math.floor(x0 / CELDA_LLUVIA)},${Math.floor(y0 / CELDA_LLUVIA)}`
      celdas.set(c, `${celdas.get(c) ?? ''}M${f1(x0)} ${f1(y0)}${sa ? `l${f1(-l * sa)} ${f1(l * ca)}` : `v${l}`}`)
    }
  }
  const d = [...celdas.values()].map(c => `<path d="${compacto(c)}"/>`).join('')
  gotasCache.set(clave, d)
  return d
}

const HACES = [[-32, 2.4, 0.7], [-21, 3.6, 1], [-12, 1.6, 0.6], [-4, 4.2, 0.9], [7, 2.2, 0.75], [15, 3, 0.55], [26, 1.8, 0.5]].map(([a, g, o]) => {
  const t = Math.tan((g! * Math.PI) / 180)
  return `<path transform="rotate(${a})" d="M0 0L${-q(1000 * t)} 1000L${q(1000 * t * u(0.8, 1.3))} 1000Z" fill-opacity="${o}"/>`
}).join('')

const { n: n2 } = azar(7310)
const yCerro = (x: number) => {
  const i = PERFIL_CERROS.findIndex(p => p[0] >= x)
  const [a, b] = [PERFIL_CERROS[i - 1]!, PERFIL_CERROS[i]!]
  return q(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]))
}
const GRANERO: P = [336, yCerro(336)]
const CASA: P = [392, yCerro(392)]
const MOLINO: P = [296, yCerro(296)]
const BUJE: P = [MOLINO[0], MOLINO[1] - 52]
const ASPAS = Array.from({ length: 14 }, (_, i) => {
  const a = (i * Math.PI) / 7
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return `M${f1(2.5 * c)} ${f1(2.5 * s)}L${f1(11.5 * c - 1.7 * s)} ${f1(11.5 * s + 1.7 * c)}L${f1(11.5 * c + 1.5 * s)} ${f1(11.5 * s - 1.5 * c)}Z`
}).join('')
const en = ([x, y]: P) => `transform="translate(${x} ${y})"`

const RAYO_PTS: P[] = [[386, 392]]
for (let i = 1; i <= 12; i++) {
  const [px] = RAYO_PTS[i - 1]!
  const t = i / 12
  RAYO_PTS.push(i === 12 ? [BUJE[0] - 1, BUJE[1] - 9] : [px + n(-24, 20) + (BUJE[0] - px) * 0.14, 392 + t * (BUJE[1] - 9 - 392) + n(-6, 6)])
}
const RAYO = rama(RAYO_PTS, 5.5, 2.6, 4)
const RAMAS_RAYO = [3, 6, 8].map((v, j) => {
  const dir = j === 1 ? 1 : -1
  const pts: P[] = [RAYO_PTS[v]!]
  for (let i = 0; i < 3; i++) pts.push([pts[i]![0] + dir * n(14, 30), pts[i]![1] + n(16, 32)])
  return rama(pts, 1.8, 0.2, 4)
}).join('')

const RACHAS = [
  { x: 330, y: 380, d: n2(5.6, 6.4), ex: n2(0, 4) },
  { x: 1300, y: 430, d: n2(6.8, 7.6), ex: n2(0, 4) },
].map(({ x, y, d, ex }) => {
  const pts: P[] = [[x - 70, y], [x + 40, y + 6], [x + 70, y + 60], [x + 30, y + 220], [x - 20, 820], [x - 150, 830], [x - 140, y + 240], [x - 100, y + 70]]
  return { d: suave(pts), dur: d, ex }
})

function juncos(x0: number, y0: number, k: number, cabezas: number) {
  let d = ''
  for (let j = 0; j < k; j++) {
    const [bx, h, dx] = [x0 + n2(-12, 12), n2(34, 70), n2(-12, 8)]
    d += `M${q(bx - 1.5)} ${y0}Q${q(bx + dx * 0.3)} ${q(y0 - h * 0.55)} ${q(bx + dx)} ${q(y0 - h)}Q${q(bx + dx * 0.35 + 1)} ${q(y0 - h * 0.5)} ${q(bx + 1.5)} ${y0}Z`
  }
  for (let j = 0; j < cabezas; j++) {
    const [bx, h, ld] = [q(x0 + n2(-8, 8)), q(n2(62, 84)), q(n2(-4, 3))]
    d += `M${bx - 0.8} ${y0}L${bx + ld - 0.5} ${y0 - h + 12}h1L${bx + 0.8} ${y0}ZM${bx + ld - 2.2} ${y0 - h + 12}v-12a2.2 2.2 0 0 1 4.4 0v12a2.2 2.2 0 0 1-4.4 0Z`
  }
  return { x: x0, y: y0, d, dur: n2(2.8, 4.2), ex: n2(0, 3) }
}
const JUNCOS = [juncos(1488, 897, 9, 3), juncos(1192, 895, 6, 2)]

const { r: rg } = azar(9090)
const GOTAS_VIDRIO = [0, 1].map(() =>
  Array.from({ length: 7 }, () => {
    const [x, y, k] = [q(-11 + rg() * 20), q(40 + rg() * 96), +(1 + rg() * 1.2).toFixed(1)]
    return `<path d="M${x} ${y - k * 2.2}C${x + k} ${y - k} ${x + k} ${y + k} ${x} ${y + k}C${x - k} ${y + k} ${x - k} ${y - k} ${x} ${y - k * 2.2}Z" fill="#d8ecff" fill-opacity=".3"/><circle cx="${x - k * 0.35}" cy="${y}" r="${(k * 0.35).toFixed(1)}" fill="#fff" fill-opacity=".7"/>`
  }).join(''),
)
const MARCAS = (cx: number) => Array.from({ length: 11 }, (_, j) => `M${cx + 12} ${(144 - j * 11.2).toFixed(1)}h${j % 5 === 0 ? 7 : 4}`).join('')
function pluviometro(cx: number, etiqueta: string, v: number | null, txtAntes: number | null, i: number, mueve: boolean, fundeTexto: boolean) {
  const nums = [0, 50, 100].map(m => `<text x="${cx + 32}" y="${(147 - m * 1.12).toFixed(1)}" class="mg">${m}</text>`).join('')
  const cruce = fundeTexto && pct(v) !== pct(txtAntes)
  return `<text x="${cx}" y="12" class="me">${etiqueta}</text>
<path d="M${cx - 25} 18h50l-7 10v3h-36v-3Z" fill="url(#zinc)"/><path d="M${cx - 25} 18h50l-1.4 2h-47.2Z" fill="#dbe7f5" fill-opacity=".5"/>
<rect x="${cx - 18}" y="31" width="36" height="117" fill="#9fc0e2" fill-opacity=".22"/><rect x="${cx - 16}" y="31" width="32" height="117" fill="#0a1424" fill-opacity=".55"/>
<g clip-path="url(#t${i})"><g${mueve ? ` class="xn${i}"` : ''} style="transform:translateY(${yAgua(v)}px)"><rect x="${cx - 16}" y="34" width="32" height="116" fill="url(#agua)"/><path d="M${cx - 32} 34q8 -3 16 0t16 0t16 0t16 0t16 0V36.5H${cx - 32}Z" fill="#e2f1ff" fill-opacity=".7"/></g></g>
<rect x="${cx - 13}" y="33" width="5" height="112" fill="url(#vidrio)"/><rect x="${cx + 10}" y="33" width="2" height="112" fill="#e8f3ff" fill-opacity=".22"/>
<path d="${MARCAS(cx)}" stroke="#d6e6f6" stroke-opacity=".8" stroke-width="1.3"/>${nums}
<path d="M${cx - 18} 142h36v5h-36Z" fill="url(#zinc)"/><path d="M${cx - 26} 157h52v3h-52Z" fill="#1d1208" fill-opacity=".55"/><path d="M${cx - 25} 157C${cx - 25} 151 ${cx - 21} 148 ${cx - 15} 148H${cx + 15}C${cx + 21} 148 ${cx + 25} 151 ${cx + 25} 157Z" fill="url(#laton)"/><path d="M${cx - 15} 148H${cx + 15}C${cx + 18} 148 ${cx + 20} 149 ${cx + 21} 150H${cx - 21}C${cx - 20} 149 ${cx - 18} 148 ${cx - 15} 148Z" fill="#f4f8ff" fill-opacity=".8"/><g transform="translate(${cx} 0)">${GOTAS_VIDRIO[i]}</g>
<text x="${cx}" y="189" class="mv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="${cx}" y="189" class="mv xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}`
}


const nivel = (v: number | null) => unidad(v, 0)
const yAgua = (v: number | null) => ((1 - nivel(v)) * 112).toFixed(2)
const ESQUINA = esquina('ind', 206)
const d4 = (v: number) => String(+v.toFixed(4))
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

const K_NUBE = 2.6
const K_LLUVIA = 1.15
const K_VIENTO = 2
const K_RELAMPAGO = 1.4

const DEFS_FIJOS = apretar(`<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="760" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#04070e"/><stop offset=".45" stop-color="#0a111e"/><stop offset=".78" stop-color="#16233a"/><stop offset="1" stop-color="#2a3a58"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#b3c6f0" stop-opacity=".55"/><stop offset=".25" stop-color="#8ea6d8" stop-opacity=".22"/><stop offset=".6" stop-color="#6f88bd" stop-opacity=".08"/><stop offset="1" stop-color="#6f88bd" stop-opacity="0"/></radialGradient>
<radialGradient id="lunaG" cx=".4" cy=".38" r=".7"><stop offset="0" stop-color="#f8faff"/><stop offset=".6" stop-color="#dfe6f7"/><stop offset="1" stop-color="#b6c2dc"/></radialGradient>
<radialGradient id="luzC" cx="1250" cy="250" r="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a4b7e0" stop-opacity=".4"/><stop offset=".45" stop-color="#7f93c0" stop-opacity=".13"/><stop offset="1" stop-color="#7f93c0" stop-opacity="0"/></radialGradient>
<radialGradient id="luz" cx="1250" cy="250" r="1050" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#eef3ff" stop-opacity=".85"/><stop offset=".1" stop-color="#c9d6f3" stop-opacity=".75"/><stop offset=".24" stop-color="#8b9cc2" stop-opacity=".42"/><stop offset=".5" stop-color="#5b6b8e" stop-opacity=".2"/><stop offset="1" stop-color="#5b6b8e" stop-opacity=".12"/></radialGradient>
<radialGradient id="luz2" cx="1250" cy="250" r="1050" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c9d6f3" stop-opacity=".75"/><stop offset=".2" stop-color="#8b9cc2" stop-opacity=".45"/><stop offset=".5" stop-color="#6a7ba0" stop-opacity=".26"/><stop offset="1" stop-color="#5b6b8e" stop-opacity=".16"/></radialGradient>
<linearGradient id="cN" x1="0" y1="80" x2="0" y2="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#29344d"/><stop offset=".5" stop-color="#1b2333"/><stop offset="1" stop-color="#11161f"/></linearGradient>
<linearGradient id="cF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#323f5a"/><stop offset="1" stop-color="#252f45"/></linearGradient>
<radialGradient id="horiz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3d5380" stop-opacity=".7"/><stop offset="1" stop-color="#3a4f78" stop-opacity="0"/></radialGradient>
<linearGradient id="cerro" x1="0" y1="640" x2="0" y2="760" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#121929"/><stop offset="1" stop-color="#111827"/></linearGradient>
<linearGradient id="suelo" x1="0" y1="730" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0e141f"/><stop offset=".4" stop-color="#090d15"/><stop offset="1" stop-color="#040609"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d7299" stop-opacity="0"/><stop offset="1" stop-color="#5d7299" stop-opacity=".3"/></linearGradient>
<linearGradient id="velo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b9ec2" stop-opacity=".3"/><stop offset=".55" stop-color="#8b9ec2" stop-opacity=".14"/><stop offset="1" stop-color="#8b9ec2" stop-opacity="0"/></linearGradient>
<linearGradient id="charco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#40557e"/><stop offset=".55" stop-color="#1f2b42"/><stop offset="1" stop-color="#151d2e"/></linearGradient>
<radialGradient id="sombraT"><stop offset="0" stop-color="#010204" stop-opacity=".8"/><stop offset=".6" stop-color="#010204" stop-opacity=".35"/><stop offset="1" stop-color="#010204" stop-opacity="0"/></radialGradient>
<radialGradient id="tibia"><stop offset="0" stop-color="#ffc56e" stop-opacity=".6"/><stop offset="1" stop-color="#ffc56e" stop-opacity="0"/></radialGradient>
<radialGradient id="fl"><stop offset="0" stop-color="#eef3ff" stop-opacity=".9"/><stop offset=".2" stop-color="#d0dcff" stop-opacity=".58"/><stop offset=".45" stop-color="#b9cbff" stop-opacity=".24"/><stop offset=".72" stop-color="#b9cbff" stop-opacity=".07"/><stop offset="1" stop-color="#b9cbff" stop-opacity="0"/></radialGradient>
<radialGradient id="hg"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="#000" stop-opacity=".92"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<linearGradient id="haz" x1="0" y1="0" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#dfe8ff" stop-opacity="0"/><stop offset=".22" stop-color="#dfe8ff" stop-opacity="0"/><stop offset=".42" stop-color="#dfe8ff" stop-opacity=".26"/><stop offset=".62" stop-color="#d4e0ff" stop-opacity=".16"/><stop offset=".72" stop-color="#d4e0ff" stop-opacity="0"/></linearGradient>
<linearGradient id="racha" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9bbdc" stop-opacity="0"/><stop offset=".3" stop-color="#a9bbdc" stop-opacity=".12"/><stop offset=".75" stop-color="#a9bbdc" stop-opacity=".07"/><stop offset="1" stop-color="#a9bbdc" stop-opacity="0"/></linearGradient>
<linearGradient id="vidrio" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="zinc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8c8dc"/><stop offset="1" stop-color="#55657c"/></linearGradient>
<linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6cbea" stop-opacity=".42"/><stop offset=".35" stop-color="#7fa8cc" stop-opacity=".38"/><stop offset="1" stop-color="#4a76a0" stop-opacity=".6"/></linearGradient>
<linearGradient id="madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5232"/><stop offset="1" stop-color="#4a2f1b"/></linearGradient>
<linearGradient id="laton" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9e2ee"/><stop offset=".35" stop-color="#9aa9bd"/><stop offset="1" stop-color="#55637a"/></linearGradient>
<filter id="nb" color-interpolation-filters="sRGB" x="-5%" y="-9%" width="110%" height="118%"><feGaussianBlur stdDeviation="4.4"/></filter><filter id="nl" color-interpolation-filters="sRGB" x="-1%" y="-7%" width="102%" height="114%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="sb" color-interpolation-filters="sRGB" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="2"/></filter><filter id="sh" color-interpolation-filters="sRGB" x="-.1" y="-.2" width="1.2" height="1.4"><feGaussianBlur stdDeviation="3.5"/></filter>
<filter id="sn" color-interpolation-filters="sRGB" x="-.05" y="-.1" width="1.1" height="1.2"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="mar" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.1"/></filter>
<filter id="difuso" color-interpolation-filters="sRGB" x="-20%" y="-14%" width="140%" height="128%"><feGaussianBlur stdDeviation="12"/></filter><filter id="suave" color-interpolation-filters="sRGB" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="7"/></filter>
${TODAS.map(c => `<path id="${c.id}" d="${c.d}"/><clipPath id="${c.id}c"><use href="#${c.id}"/></clipPath><clipPath id="${c.id}k"><use href="#${c.id}" transform="translate(${c.t1[0]} ${c.t1[1]})"/></clipPath>`).join('')}${LEJANAS.map(k => `<g id="${k.id}a"><use href="#${k.id}" fill="${LEJOS_E.base}"/><use href="#${k.id}" clip-path="url(#${k.id}k)" fill="${LEJOS_E.borde}"/></g><g id="${k.id}b" clip-path="url(#${k.id}k)"><use href="#${k.id}" transform="translate(${k.t2[0]} ${k.t2[1]})" fill="${LEJOS_E.cuerpo}"/></g>`).join('')}
<path id="cerros" d="${CERROS}V790H-60Z"/><path id="lomas" d="${LOMAS}V1000H-60Z"/><clipPath id="cl"><use href="#lomas"/></clipPath>
<path id="madera1" d="${MADERA}"/><path id="hojas" d="${HOJAS}"/><path id="hojas0" d="${HOJAS_ATRAS}"/>
<clipPath id="cm"><use href="#madera1"/></clipPath><clipPath id="ch"><use href="#hojas"/></clipPath><path id="hojasIn" d="${HOJAS_IN}"/><clipPath id="ci"><use href="#hojasIn"/></clipPath>
<path id="charco1" d="${CHARCO}${CHARCO_IZQ}${CHARCO_DER}"/><clipPath id="cc"><use href="#charco1"/></clipPath>
<clipPath id="t0"><rect x="50" y="31" width="32" height="117"/></clipPath><clipPath id="t1"><rect x="170" y="31" width="32" height="117"/></clipPath>`)

const CSS_FIJO = `.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:translateX(-16px)}to{transform:translateX(16px)}}
.rl{animation-name:rl;animation-timing-function:linear;animation-iteration-count:infinite}
.ar{transform-origin:1306px 802px;animation-name:ar;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ar{from{transform:rotate(-1.2deg)}to{transform:rotate(1.2deg)}}
.pa{animation-name:pa;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pa{from{transform:skewX(-3deg)}to{transform:skewX(3deg)}}
.ri2{fill:none;stroke:#a9bde4;stroke-width:1;animation-name:ri2;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes ri2{0%{transform:scale(.15);opacity:0}10%{opacity:.8}100%{transform:scale(1.4);opacity:0}}
.mo{animation-name:mo;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes mo{to{transform:rotate(360deg)}}
.dl{opacity:0;animation-name:dl;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes dl{0%,86%,100%{opacity:0}87.5%{opacity:.9}89%{opacity:.2}90.5%{opacity:.7}94%{opacity:0}}
.gu{opacity:0;animation-name:gu;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes gu{0%{opacity:0;transform:translateX(240px)}25%,70%{opacity:1}100%{opacity:0;transform:translateX(-260px)}}
.pc{animation:pc 2.2s 1 forwards}@keyframes pc{0%{opacity:1}5%{opacity:0}8%{opacity:1}12%,58%{opacity:0}70%,100%{opacity:1}}
.fb{opacity:0;animation:fb 1.7s 1 forwards}@keyframes fb{0%{opacity:0}5%{opacity:.9}11%{opacity:.15}19%{opacity:.75}30%{opacity:.3}44%{opacity:.5}100%{opacity:0}}
.ro{opacity:0;animation:ro 2.2s 1 forwards}@keyframes ro{0%{opacity:0}4%{opacity:.34}9%{opacity:.06}14%{opacity:.26}24%{opacity:.1}45%{opacity:.04}100%{opacity:0}}
.rb{opacity:0;animation:rb 2.2s 1 forwards}@keyframes rb{0%{opacity:0}3%{opacity:1}9%{opacity:.2}13%{opacity:1}40%{opacity:.85}55%{opacity:.25}62%,100%{opacity:0}}
.ri{opacity:0;animation:ri 2.2s 1 forwards}@keyframes ri{0%{opacity:0}4%{opacity:1}35%{opacity:.7}100%{opacity:0}}
.cb{animation:cb 2.8s 1 forwards}@keyframes cb{0%{transform:translate(0,0);animation-timing-function:cubic-bezier(.3,0,.2,1)}35%,62%{transform:translate(-130px,-14px);animation-timing-function:cubic-bezier(.5,0,.4,1)}100%{transform:translate(0,0)}}
.cc{animation:cc 2.8s 1 forwards}@keyframes cc{0%{transform:translate(0,0);animation-timing-function:cubic-bezier(.3,0,.2,1)}35%,62%{transform:translate(140px,-8px);animation-timing-function:cubic-bezier(.5,0,.4,1)}100%{transform:translate(0,0)}}
.cg{opacity:0;animation:cg 2.8s 1 forwards}@keyframes cg{0%{opacity:0}30%,62%{opacity:1}100%{opacity:0}}
.cz{animation:cz 2.8s ease-in-out 1 forwards}@keyframes cz{from{transform:rotate(-16deg)}to{transform:rotate(22deg)}}
.cp{opacity:0;animation:cp 2.8s ease-in-out 1 forwards}@keyframes cp{0%{opacity:0;transform:translateX(260px)}30%{opacity:1}70%{opacity:1}100%{opacity:0;transform:translateX(-300px)}}
.me{font:600 9.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.4px;fill:#d9c9a8;text-anchor:middle}.mv{font:700 24px 'Segoe UI',system-ui,sans-serif;fill:#fff3da;text-anchor:middle}.mg{font:500 8px 'Segoe UI',system-ui,sans-serif;fill:#9fb7d6}`

// Al final del módulo para no alterar la secuencia de azar de la escena.
const FRENTE = cumulo('z', -140, 480, 492, 180, 0.3, { luz: [0.4, -1], k: [18, 6], bultos: 0, textura: 1.2 }).cuerpo
const VELOS_FRENTE = [velo(30, 504, 150, 40), velo(200, 510, 130, 36), velo(370, 498, 80, 26)]
const CSS_FRENTE = `.fa{opacity:0;transform-origin:0 712px;animation:fa 3s 1 both}@keyframes fa{0%{opacity:0;transform:none;animation-timing-function:cubic-bezier(.4,0,.6,1)}14%{opacity:1}50%{opacity:.8}100%{opacity:0;transform:translate(-80px,0) scale(.5)}}`
const ARCO: P = [520, 1130]
const CSS_ARCO = `.ab{opacity:0;animation-name:ab;animation-timing-function:linear;animation-iteration-count:1;animation-fill-mode:both}@keyframes ab{0%{opacity:0}34%,60%{opacity:1}100%{opacity:0}}`
const ARCO_STOPS = [[0.78, '#dfe6ff', 0], [0.86, '#dfe6ff', 0.06], [0.875, '#cbc3f2', 0.11], [0.888, '#bcd6f7', 0.19], [0.9, '#e4f4e8', 0.25], [0.912, '#fbf4d8', 0.25], [0.924, '#f7d4c6', 0.17], [0.937, '#f7d4c6', 0], [0.955, '#03050a', 0.05], [1, '#03050a', 0]] as const
const ARCO_DEFS = `<radialGradient id="arco" cx="${ARCO[0]}" cy="${ARCO[1]}" r="700" gradientUnits="userSpaceOnUse">${ARCO_STOPS.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`
// Cuñas anidadas desde el pie: su suma da la caída hacia la cima sin costuras ni máscara (animada costaba ~40 ms/s).
const caidaArco = (g: number) => (g <= 50 ? 1 : 0.5 * (1 + Math.cos((Math.PI * Math.min(36, g - 50)) / 36)))
const TRAMOS_ARCO = Array.from({ length: 18 }, (_, k) => {
  const [a0, a1] = [34, 50 + 2 * k].map(g => (g * Math.PI) / 180) as [number, number]
  const pt = (R: number, a: number) => `${f1(ARCO[0] - R * Math.cos(a))} ${f1(ARCO[1] - R * Math.sin(a))}`
  return { d: `M${pt(700, a0)}A700 700 0 0 1 ${pt(700, a1)}L${pt(546, a1)}A546 546 0 0 0 ${pt(546, a0)}Z`, op: +(caidaArco(50 + 2 * k) - caidaArco(52 + 2 * k)).toFixed(4) }
})

const U = 3.2
const UA = 2.3
const REPOSO: P = [1222, 795]
const LEJOS: P = [1366, 800]
const GANCHO: P = [1252, 779]
const D_TAREA = 10
const TAREA = recorrido('kt', [[0, ...REPOSO, -1], [0.04, ...REPOSO, 1], [0.1, ...REPOSO, 1], [0.33, ...LEJOS, 1], [0.45, ...LEJOS, 0], [0.49, ...LEJOS, 1], [0.6, ...LEJOS, -1], [0.83, ...REPOSO, -1], [0.85, ...REPOSO, 1], [0.93, ...REPOSO, -1], [1, ...REPOSO, -1]], D_TAREA)
// Farol respecto de Clawd, halo y brazo según la fase (mismas claves que .kl, .kg y .ka).
const tramo = (pts: number[][], f: number) => {
  const k = pts.findIndex(q => q[0]! > f)
  const b = pts[k < 0 ? pts.length - 1 : k]!
  const a = pts[k <= 0 ? 0 : k - 1]!
  const u = b[0] === a[0] ? 0 : (f - a[0]!) / (b[0]! - a[0]!)
  return a.slice(1).map((v, i) => +(v + (b[i + 1]! - v) * u).toFixed(2))
}
const G = [GANCHO[0] - REPOSO[0], GANCHO[1] - REPOSO[1]]
const FAROL_FASES = [[0, ...G, 1, 0], [0.05, ...G, 1, 0], [0.09, 24, -16, 1, 0], [0.35, 24, -16, 1, 0.1], [0.39, 26, -34, 1.35, 1], [0.55, 26, -34, 1.35, 1], [0.59, 24, -16, 1, 0.1], [0.86, 24, -16, 1, 0], [0.9, ...G, 1, 0], [1, ...G, 1, 0]]
const EN_GANCHO = `translate(${GANCHO[0] - REPOSO[0]}px,${GANCHO[1] - REPOSO[1]}px)`
const CSS_TAREA =
  TAREA.css +
  `.kl{animation:kl ${D_TAREA}s linear infinite}@keyframes kl{0%,4.9%{opacity:0}5%,90%{opacity:1}90.1%,100%{opacity:0}0%,5%{transform:${EN_GANCHO}}9%,35%{transform:translate(24px,-16px)}39%,55%{transform:translate(26px,-34px)}59%,86%{transform:translate(24px,-16px)}90%,100%{transform:${EN_GANCHO}}}` +
  `.kgc{animation:kgc ${D_TAREA}s linear infinite}@keyframes kgc{0%,4.9%{opacity:1}5%,90%{opacity:0}90.1%,100%{opacity:1}}` +
  `.ka{opacity:0;animation:ka ${D_TAREA}s linear infinite}@keyframes ka{0%,34.9%{opacity:0;transform:scaleY(.1)}35%{opacity:1;transform:scaleY(.1)}39%,55%{transform:none}59%{opacity:1;transform:scaleY(.1)}59.1%,100%{opacity:0;transform:scaleY(.1)}}` +
  `.kg{animation:kg ${D_TAREA}s linear infinite}@keyframes kg{0%,35%,59%,100%{transform:none}39%,55%{transform:scale(1.35)}}`
const SALIDA = 1690
const LUZ = '<g transform="translate(24 5.4)scale(.46)"><use href="#kfh" opacity=".8"/><use href="#kf"/></g>'
const PUNTAL = '<path d="M-3.4-6L-2-5.2L-10 10.4L-11.6 9.8Z" fill="#a37848"/><path d="M-2.6-5.5L-2-5.2L-10 10.4L-10.8 10.1Z" fill="#6d4c2c"/>'
const TAREAS: Tarea[] = [
  {
    sitio: [1296, 878],
    ciclo: 3.4,
    cabeza: [-15.5, -16.9],
    carga: LUZ,
    faena: LUZ,
    mano: '<g class="wa yb0"><g id="yt0"><path d="M-6.6 3.6Q-3.2-1.6 .2 3.6" fill="none" stroke="#8a93a8" stroke-width=".7"/><path d="M-7.2 3.4H.8L-.2 9.8H-6.2Z" fill="#8d97ae"/><path d="M-2 3.4H.8L-.2 9.8H-2.6Z" fill="#59627a"/><path d="M-7.4 3H1V4.4H-7.4Z" fill="#c3ccdf"/></g></g>',
    efecto: '<g class="wb yb0" opacity="0" fill="#a9c1ea"><path d="M-9-3C-13-8-18-7.6-22-3C-19-5-16.4-5-13.6-1.6C-12-.4-10-1-9-3Z"/><path d="M-20-7.6h1.2v1.4H-20zM-24.4-5h1.3v1.5h-1.3zM-15.6-9h1.1v1.3h-1.1z"/></g><path class="wc yb0" opacity="0" d="M-12 13.6Q-5 11.6 2 13.6M-9 14.8Q-5 13.8-1 14.8" fill="none" stroke="#a9c1ea" stroke-width=".7" stroke-linecap="round"/>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,6%,94%,100%{transform:none}22%,32%{transform:translateX(-1.6px)rotate(-10deg)}50%{transform:translateX(1px)rotate(6deg)}60%,68%{transform:translateX(-1px)rotate(-5deg)}}.wa{animation-name:wa;transform-origin:-1px 5px}@keyframes wa{0%,6%,94%,100%{transform:none}22%{transform:translate(-3px,2.6px)rotate(-48deg)}32%{transform:translate(-3px,1.6px)rotate(-8deg)}50%{transform:translate(1px,-4px)rotate(14deg)}60%,70%{transform:translate(-4px,-7px)rotate(-98deg)}}.wb{animation-name:wb}@keyframes wb{0%,55%{opacity:0;transform:translate(5px,1px)scale(.6)}61%{opacity:1;transform:none}80%{opacity:.9;transform:translate(-7px,9px)}86%,100%{opacity:0;transform:translate(-8px,14px)}}.wc{animation-name:wc;transform-origin:-5px 14px}@keyframes wc{0%,16%{opacity:0;transform:scale(.4)}24%{opacity:.9;transform:none}42%,100%{opacity:0;transform:scale(1.5)}}',
  },
  {
    sitio: [1479, 811],
    ciclo: 2,
    cabeza: [15.3, -11.6],
    carga: PUNTAL,
    faena: PUNTAL,
    mano: '<g class="wd yb1"><g id="yt1" transform="translate(1 5)rotate(74)"><path d="M1.4-.5H-8V.5H1.4Z" fill="#a37848"/><path d="M-11-2.8H-7V2.8H-11Z" fill="#c9a06c"/><path d="M-11 1.6H-7V2.8H-11Z" fill="#7d5a34"/></g></g>',
    efecto: '<path class="we yb1" opacity="0" d="M-4.6-5.4L-6.8-7M-5-3.2L-7.8-3.4M-3.4-7L-4-9.4" stroke="#ffe1a0" stroke-width=".8" stroke-linecap="round"/>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,8%,80%,100%{transform:none}34%{transform:translateX(1.2px)rotate(8deg)}48%,58%{transform:translateX(-1px)rotate(-7deg)}}.wd{animation-name:wd;transform-origin:1px 5px}@keyframes wd{0%,8%,80%,100%{transform:none}34%{transform:rotate(58deg);animation-timing-function:ease-in}48%{transform:rotate(-6deg)}56%{transform:rotate(4deg)}}.we{animation-name:we;transform-origin:-3px -4px}@keyframes we{0%,47%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:none}62%,100%{opacity:0;transform:scale(1.4)}}',
  },
  {
    sitio: [1564, 830],
    ciclo: 5.4,
    mano: '<g class="wf yb2"><g id="yt2"><path d="M1 5Q-7-10-14-28" fill="none" stroke="#c3ccdf" stroke-width=".4"/><path d="M-14-28C-10-26-13-22-9.4-20.6C-7-19.6-8-16.6-5.6-15.4" fill="none" stroke="#e6d3a8" stroke-width=".5"/><path d="M-12-25.6l2.4-.6-.6 2.4zM-9.6-20.6l2.4-.4-.8 2.2zM-7.4-17.4l2.4-.6-.6 2.4z" fill="#e6b04c"/><path d="M-18.4-42.4L-11.4-37.6L-14-28L-21-34.6Z" fill="#d9493f"/><path d="M-18.4-42.4L-11.4-37.6L-21-34.6Z" fill="#f0cf86"/><path d="M-18.4-42.4L-14-28M-11.4-37.6L-21-34.6" stroke="#6b2a2a" stroke-width=".4"/><path d="M-.8 4H2.4V6.4H-.8Z" fill="#a37848"/></g></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,10%,48%,92%,100%{transform:none}24%,34%{transform:translateX(-2px)rotate(-6deg)}58%{transform:translateX(1.4px)rotate(7deg)}68%{transform:translateX(.4px)}78%{transform:translateX(1.6px)rotate(8deg)}}.wf{animation-name:wf;transform-origin:1px 5px}@keyframes wf{0%,100%{transform:none}20%{transform:rotate(-7deg)scale(1.03)}34%{transform:rotate(-3deg)}48%{transform:rotate(-8deg)}62%{transform:rotate(5deg)scale(.96)}80%{transform:rotate(9deg)scale(.98)}}',
  },
]
const CSS_TROPIEZO =
  `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}6%{transform:translateY(-9px) scale(.95,1.06);animation-timing-function:cubic-bezier(.5,0,.9,.6)}15%{transform:translate(-3px,8px) scale(1.12,.76)}21%,64%{transform:translate(-3px,6px) scale(1.06,.84)}64%{animation-timing-function:ease-out}78%{transform:translateY(-4px) scale(.97,1.04)}90%,100%{transform:none}}` +
  `.kxp{opacity:0;animation:kxp .9s 1 both}@keyframes kxp{0%{opacity:0;transform:none;animation-timing-function:cubic-bezier(.2,.6,.4,1)}8%{opacity:.95}45%{transform:translate(calc(var(--x)*.6),var(--y));animation-timing-function:cubic-bezier(.6,0,.9,.5)}100%{opacity:0;transform:translate(var(--x),3px)}}` +
  `.kxm{opacity:0;animation:kxm 2.6s ease-out 1 both}@keyframes kxm{0%,13%{opacity:0;transform:scale(.3,.5)}18%,72%{opacity:1;transform:none}88%,100%{opacity:0}}`
const CSS_FAROL = `.kp{animation:kp 1.3s ease-in-out infinite alternate}@keyframes kp{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}`
const GOTAS_K = [[-48, -14, 1.6, 0], [-40, -22, 2, 1], [-31, -17, 1.4, 0], [-24, -9, 1.8, 1], [25, -12, 1.5, 0], [32, -20, 2, 1], [41, -16, 1.4, 0], [49, -10, 1.7, 1]] as const
// Farol de tormenta (~0.35 m) con el asa en el origen.
const DEFS_FAROL = `<radialGradient id="kfv"><stop offset="0" stop-color="#fff4cf"/><stop offset=".6" stop-color="#ffbe5c"/><stop offset="1" stop-color="#c8742c"/></radialGradient><g id="kf"><path d="M-3 3.4C-3-.9 3-.9 3 3.4h-.8C2.2.1-2.2.1-2.2 3.4Z" fill="#2b2f38"/><path d="M-2.4 3h4.8l1.2 1.8h-7.2Z" fill="#4a3d2a"/><path d="M-2.8 4.8h5.6c1 1.3 1 3.6 0 4.9h-5.6c-1-1.3-1-3.6 0-4.9Z" fill="url(#kfv)"/><path d="M0 5.8c.8 1 .8 2.2 0 2.8c-.8-.6-.8-1.8 0-2.8Z" fill="#fffbea"/><path d="M-1.9 4.8h.5v4.9h-.5ZM1.4 4.8h.5v4.9h-.5Z" fill="#2b2418" fill-opacity=".7"/><path d="M-3.4 9.7h6.8l-.6 1.7h-5.6Z" fill="#4a3d2a"/></g><g id="kfh" fill="url(#tibia)"><circle cy="7" r="70" opacity=".5"/><circle cy="7" r="14"/></g>`
const HALO = (op: number) => `<use href="#kfh" opacity="${op}"/>`
// Tranquera abierta: hoja colgada del poste del portón, plegada hacia el árbol.
// Tests: el foco del granero destella dos veces en verde si pasan o parpadea en rojo si fallan.
const PRUEBA = {
  aprueba: { c: '#7dffb0', kf: '0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}' },
  reprueba: { c: '#ff5a48', kf: '0%{opacity:0}5%{opacity:1}11%{opacity:.15}17%{opacity:1}23%{opacity:.15}29%{opacity:1}55%{opacity:.85}80%,100%{opacity:0}' },
} as const
const PORTON = `<g transform="translate(1246 797) skewX(-5.6)"><path d="M1-36h3v33H1ZM40-36h3v33h-3ZM4-8h36v2.6H4ZM4-17h36v2.6H4ZM4-26h36v2.6H4ZM4-35h36v2.6H4ZM4-8L40-35v3L4-5Z" fill="#18202f"/><path d="M1-36h3v.8H1ZM40-36h3v.8h-3ZM4-35h36v.8H4ZM4-26h36v.8H4ZM4-17h36v.8H4ZM4-8h36v.8H4Z" fill="#2e3c58"/><path d="M-2-33h7v2h-7ZM-2-7h7v2h-7ZM0-19h6v1.4H0Z" fill="#0b1019"/></g>`


function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS, CSS_FAROL)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const salto = ev === 'cometa' || ev === 'envio' ? retrasoEvento(s, ahoraMs)() : ''
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const d = retrasoEvento(s, ahoraMs)
      const barro = `<g class="kxm" style="animation-delay:${d()}"><path d="M-29 3c2-4 11-6 19-5 7-2 15-2 21 0 8 0 15 2 17 5 1 4-5 6-14 6H-15c-9 0-15-2-14-6Z" fill="#2e2219"/><path d="M-22 0c8-2 30-3 42-1l-1 1.4c-12-1-30-1-41 .6Z" fill="#8f7a64" fill-opacity=".35"/></g>`
      const gotas = GOTAS_K.map(([x, y, r_, m], i) => `<circle class="kxp" style="--x:${x - Math.sign(x) * 16}px;--y:${y}px;animation-delay:${d(0.36 + (i % 3) * 0.04)}" cx="${Math.sign(x) * 16}" cy="-1" r="${r_}" fill="${m ? '#9fb4da' : '#4a382a'}"/>`).join('')
      return `<g class="kxr" ${retEv}>${html}</g>${barro}${gotas}`
    }
    return html
  }

  let principal: string
  let colgado = true
  const tarea = enTarea(s)
  const fase = faseAlParar(s, D_TAREA)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(fase), REPOSO, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA, `.kt,.kto,.ktq,.ktm,.kl,.kgc,.ka,.kg{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g><rect class="ka" x="16" y="-.6" width="1.2" height="6.22" fill="#d77757" style="transform-origin:16.6px 5.62px"/></g>`
    const mano = `<g class="kl" opacity="0" style="transform:${EN_GANCHO}"><g class="kg" style="transform-origin:0 7px">${HALO(0.8)}</g><g class="kp"><use href="#kf"/></g></g>`
    principal = `<g transform="translate(${REPOSO[0]} ${REPOSO[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo) + mano)}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const lleva = fase >= 0.05 && fase <= 0.9
    colgado = !lleva
    const destino = TAREA.lugar(fase)
    // El farol vuelve desde donde estaba (en alto, en la mano o camino al gancho) hasta la altura del gancho mientras camina.
    const [fx, fy, fh, fa] = tramo(FAROL_FASES, fase) as [number, number, number, number]
    const anim = (n: string, dur: number, kf: string) => `.${n}{animation:${n} ${dur.toFixed(2)}s linear -${(transcurrido(s.tareaMs, ahoraMs) / 1000).toFixed(2)}s 1 both}@keyframes ${n}{${kf}}`
    const baja = Math.min(0.4, vuelta.dur)
    if (lleva) reglas.push(anim('kvf', vuelta.dur, `from{transform:translate(${fx}px,${fy}px)}`), fh !== 1 ? anim('kvg', baja, `from{transform:scale(${fh})}`) : '', fa > 0 ? anim('kva', baja, `from{opacity:1;transform:scaleY(${fa})}99%{opacity:1}to{opacity:0;transform:scaleY(.1)}`) : '')
    const brazo = lleva && fa > 0 ? `<rect class="kva" x="16" y="-.6" width="1.2" height="6.22" fill="#d77757" opacity="0" style="transform-origin:16.6px 5.62px"/>` : ''
    const farolMano = `<g class="kvf" style="transform:translate(${G[0]}px,${G[1]}px)"><g class="kvg" style="transform-origin:0 7px">${HALO(0.8)}</g><g class="kp"><use href="#kf"/></g></g>`
    principal = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira: destino[0] < REPOSO[0] ? 1 : -1 }) + brazo) + (lleva ? farolMano : ''))}`, 'kv')
  } else {
    const mira = -1
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${mira}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? GLOBO : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }
  if (enCurso(s.inactivoMs, ahoraMs)) reglas.push(pasada(s.inactivoMs, ahoraMs)('kln', `opacity:${s.inactivo ? 1 : 0.4}`))
  const tenue = s.inactivo ? 0.4 : 1
  const gancho = colgado
    ? `<g transform="translate(${GANCHO[0]} ${GANCHO[1]})"><g${tarea ? ' class="kgc"' : ''}><g class="kln" opacity="${tenue}">${HALO(0.8)}</g><g class="kp"><use href="#kf"/></g></g></g>`
    : ''

  return `${gancho}${principal}${cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, salto)}`
}

export function tormenta(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const muestra = muestreada(s.contextoMs, ahoraMs)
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
  const l = unidad(s.limite, 0)
  const lA = unidad(antesL, 0)
  const mueveC = c !== cA
  const mueveL = l !== lA

  const porC = (clase: string, estilo: (v: number) => string) => {
    if (mueveC) reglas.push(pasoC(clase, estilo(cA)))
    return estilo(c)
  }
  const porL = (clase: string, estilo: (v: number) => string) => {
    if (mueveL) reglas.push(pasoL(clase, estilo(lA)))
    return estilo(l)
  }

  const ty = (v: number) => -50 + 170 * v
  const bajaN = porC('xN', v => `transform:translateY(${ty(v).toFixed(2)}px)`)
  const subeN = porC('xNi', v => `transform:translateY(${(-ty(v)).toFixed(2)}px)`)
  const bajaG = porC('xG', v => `transform:translateY(${(ty(v) * 0.25).toFixed(2)}px)`)
  const bajaF = porC('xF', v => `transform:translateY(${(ty(v) * 0.35).toFixed(2)}px)`)
  const opD = (v: number) => d4(0.04 + 0.26 * v)
  const opDF = (v: number) => d4(0.2 * v)
  porC('xd', v => `opacity:${opD(v)}`)
  porC('xdf', v => `opacity:${opDF(v)}`)
  const opE = (v: number) => d4(clamp01(1 - v * 1.3))
  porC('xst', v => `opacity:${opE(v)}`)
  const opO = (v: number) => d4(0.28 * v)
  porC('xo', v => `opacity:${opO(v)}`)
  const opV = (v: number) => d4(clamp01((v - 0.18) / 0.6))
  if (mueveC) reglas.push(muestra('xv', p => `opacity:${opV(mezcla(cA, c, p))}`, 5))

  const g = (v: number) => 1 - 0.8 * v
  porL('xr', v => `opacity:${d4(g(v))}`)
  const opR = d4(g(l))
  const opHalo = (v: number) => d4(0.15 + 0.85 * (1 - v))
  porL('xh', v => `opacity:${opHalo(v)}`)
  const posB = porL('xkB', v => `transform:translate(${(196 * v).toFixed(2)}px,${(-46 * v).toFixed(2)}px)`)
  const posC = porL('xkC', v => `transform:translate(${(-262 * v).toFixed(2)}px,${(14 * v).toFixed(2)}px)`)
  const nHueco = mueveL ? Math.ceil(Math.abs(l - lA) * 4) : 0
  if (nHueco) reglas.push(fundidoFijo('xj', nHueco, transcurrido(s.limiteMs, ahoraMs)))
  const mascaras = Array.from({ length: nHueco + 1 }, (_, k) => `<mask id="claro${k}" maskUnits="userSpaceOnUse" x="-100" y="20" width="1800" height="360">${k ? '<use href="#mr"/>' : '<rect id="mr" x="-100" y="20" width="1800" height="360" fill="#fff"/>'}<circle cx="1250" cy="250" r="${d4(280 * (1 - 0.9 * (nHueco ? mezcla(lA, l, k / nHueco) : l)))}" fill="url(#hg)"/></mask>`).join('')
  const opVentana = (v: number) => d4(0.12 + 0.88 * (1 - v))
  porL('xl', v => `opacity:${opVentana(v)}`)
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))
  const opZ = (v: number) => d4(0.25 + 0.5 * v)
  porC('xz', v => `opacity:${opZ(v)}`)
  const opY = (v: number) => d4(clamp01((v - 0.15) / 0.4))
  porC('xy', v => `opacity:${opY(v)}`)

  const nube = (nb: Nube) =>
    pintar(nb.cuerpo, CERCA_E, opR) + `<g clip-path="url(#${nb.cuerpo.id}c)">${nb.bultos.map(k => bulto(k, opR)).join('')}</g><use href="#${nb.cuerpo.id}" class="xd" opacity="${opD(c)}" fill="#04060b"/>`
  const brillo = (clip: string, cx: number, cy: number, rx: number, ry: number, attrs: string) =>
    `<g ${attrs}><g filter="url(#nb)"><g clip-path="url(#${clip}c)"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#fl)"/></g></g></g>`
  const lejano = (nb: Nube, cx: number, cy: number, D: number, ex: number) =>
    `<g class="xz" opacity="${opZ(c)}">${brillo(nb.cuerpo.id, cx, cy, 210, 110, `class="dl" style="${fase(D, K_RELAMPAGO, ex)}"`)}</g>`
  const meneo = (i: number, html: string, luz = '') => `<g class="sw" style="${fase(16 + i * 3.4, K_NUBE, i * 2.7, 2)}"><g filter="url(#nb)">${html}</g>${luz}</g>`

  const opX = (k: number, v: number) => clamp01((v - [0.06, 0.28, 0.5, 0.7][k]!) / 0.2)
  const extra = (k: number, html: string) => {
    const [o, oA] = [opX(k, c), opX(k, cA)]
    if (o === 0 && oA === 0) return ''
    if (o === 1 && oA === 1) return html
    if (o !== oA) reglas.push(muestra(`xe${k}`, p => `opacity:${opX(k, mezcla(cA, c, p)).toFixed(3)}`, 5))
    return `<g class="xe${k}" opacity="${d4(o)}">${html}</g>`
  }

  const velos = (lista: ReturnType<typeof velo>[]) =>
    `<g class="xv" opacity="${opV(c)}"><g filter="url(#difuso)">${lista.map(v => `<path d="${v.d}" fill="url(#velo)"/><path d="${v.nucleo}" fill="url(#velo)" opacity=".7"/>`).join('')}</g></g>`

  const ret = `style="animation-delay:${retraso()}"`
  const fulgor = (clip: string, cx: number, cy: number, rx: number, ry: number, op: number, clase: string) =>
    `<g opacity="${op}">${brillo(clip, cx, cy, rx, ry, `class="${clase}" ${ret}`)}</g>`
  const A = NUBES.A
  const capasA = nube(A)
  let luzA = ''
  if (ev === 'fugaz') luzA += fulgor(A.cuerpo.id, 330, 280, 260, 180, 0.9, 'fb') + fulgor(A.cuerpo.id, 210, 330, 150, 90, 0.6, 'fb') + A.bultos.filter((_, i) => i % 2).map(k => fulgor(k.id, 330, 290, 220, 150, 0.3, 'fb')).join('')
  if (ev === 'rayo') luzA += fulgor(A.cuerpo.id, 380, 450, 260, 120, 0.85, 'rb')

  const rayo =
    ev === 'rayo'
      ? `<g class="xNi" style="${subeN}"><g class="rb" ${ret}><path d="${RAYO}" fill="none" stroke="#9fbaff" stroke-width="12" stroke-opacity=".45" filter="url(#suave)"/><path d="${RAMAS_RAYO}" fill="#9fbaff" fill-opacity=".55" filter="url(#suave)"/><path d="${RAYO}" fill="#fff"/><path d="${RAMAS_RAYO}" fill="#dfe8ff"/></g></g>`
      : ''

  const cerca = (orden: number, html: string) => extra(orden, html)
  const atras = `<g class="xN" style="${bajaN}">${meneo(0, cerca(2, nube(NUBES.E0)) + cerca(0, nube(NUBES.E1)) + cerca(3, nube(NUBES.E2)), velos(VELOS.A))}${rayo}${meneo(0, capasA, luzA)}</g>`
  const abre = (k: string, html: string) => (ev === 'cometa' ? `<g class="${k}" ${ret}>${html}</g>` : html)
  const puertas = `<g class="xG" style="${bajaG}"><g class="xkB" style="${posB}">${abre('cb', meneo(1, nube(NUBES.B)))}</g><g class="xkC" style="${posC}">${abre('cc', meneo(2, nube(NUBES.C), lejano(NUBES.C, 1590, 230, 17.3, 9)))}</g></g>`
  const frente = `<g class="xN" style="${bajaN}">${meneo(3, cerca(1, nube(NUBES.E3)) + nube(NUBES.D), cerca(1, velos(VELOS.E3)) + velos(VELOS.D) + lejano(NUBES.D, 1400, 450, 13.7, 2))}</g>`

  const lejanas = LEJANAS.map(k => `<use href="#${k.id}a"/><use href="#${k.id}" clip-path="url(#${k.id}k)" class="xr" opacity="${opR}" fill="${LEJOS_E.luz}"/><use href="#${k.id}b"/><use href="#${k.id}" class="xdf" opacity="${opDF(c)}" fill="#04060b"/>`).join('')
  const lejos = (k: number) => `<g mask="url(#claro${k})"><g class="xF" style="${bajaF}"><g filter="url(#nl)"${nHueco ? ` class="xj${k}" opacity="${+(k === nHueco)}"` : ''}>${lejanas}</g></g></g>`
  const capaLejana = nHueco ? `<g class="xj" style="isolation:isolate">${Array.from({ length: nHueco + 1 }, (_, k) => lejos(k)).join('')}</g>` : lejos(0)

  const estrellas = `<g fill="#dfe6ff" fill-opacity=".7">${ESTRELLAS.map(e => `<circle cx="${e.x}" cy="${e.y}" r="${e.r}"/>`).join('')}</g>`

  const ang = hayTrabajo ? 0 : 10 + 12 * w1
  const P_LLUVIA = periodoLluvia(ang)
  reglas.push(`@keyframes rl{to{transform:translate(${(-P_LLUVIA * Math.sin((ang * Math.PI) / 180)).toFixed(2)}px,${(P_LLUVIA * Math.cos((ang * Math.PI) / 180)).toFixed(2)}px)}}`)
  const rafaga = (i: number) => `<g fill="none" stroke="#b9c8e2" stroke-opacity="${RAFAGAS[i]!.op.toFixed(2)}" stroke-width="${RAFAGAS[i]!.w.toFixed(2)}" stroke-linecap="round">${gotasHorneadas(i, ang)}</g>`
  const opQ = (i: number, v: number) => clamp01((2 + 10 * v - i) / 3)
  const cortina = () => {
    const hijos = Array.from({ length: 10 }, (_, i) => {
      const [o, oA] = [opQ(i, c), opQ(i, cA)]
      if (o === 0 && oA === 0) return ''
      if (o === oA) return o === 1 ? rafaga(i) : `<g opacity="${d4(o)}">${rafaga(i)}</g>`
      reglas.push(muestra(`xq${i}`, p => `opacity:${opQ(i, mezcla(cA, c, p)).toFixed(3)}`, 5))
      return `<g class="xq${i}" opacity="${d4(o)}">${rafaga(i)}</g>`
    }).join('')
    const extra = s.trabajando || hayTrabajo ? `<g${hayTrabajo ? ' class="xex"' : ''} opacity="${w1}">${rafaga(10)}${rafaga(11)}</g>` : ''
    return `<g class="rl" style="${fase(P_LLUVIA / 1000, K_LLUVIA, 0)}">${hijos}${extra}</g>`
  }
  const rachas =
    opY(c) === opY(cA) && +opY(c) === 0
      ? ''
      : `<g class="xy" opacity="${opY(c)}">${RACHAS.map(k => `<g class="gu" style="${fase(k.dur, K_VIENTO, k.ex)}"><path d="${k.d}" fill="url(#racha)" filter="url(#difuso)"/></g>`).join('')}</g>`
  const lluvia = cortina()
  if (hayTrabajo) reglas.push(pasoT('xex', `opacity:${w0.toFixed(3)}`))

  const incl = (w: number) => (10 + 12 * w).toFixed(2)
  if (hayTrabajo) reglas.push(pasoT('xw', `transform:rotate(${incl(w0)}deg)`), pasoT('xa', `transform:rotate(${(-3.5 * w0).toFixed(2)}deg)`), pasoT('xg', `transform:rotate(${(-3 * w0).toFixed(2)}deg)`))

  const hierba = (lista: typeof PASTO_MEDIO, relleno: string, origen: string, dur: number) => {
    const yRef = q(lista.reduce((a, p) => a + p.y, 0) / lista.length)
    return `<g class="xg" style="transform-origin:${origen};transform:rotate(${(-3 * w1).toFixed(2)}deg)" fill="${relleno}"><path class="pa" style="transform-origin:0 ${yRef}px;${fase(dur, K_VIENTO, 0, 2)}" d="${relativo(lista.map(p => p.usos).join(''))}"/></g>`
  }

  const cometa =
    ev === 'cometa'
      ? `<g class="cg" ${ret}><circle cx="1250" cy="250" r="260" fill="url(#halo)"/></g><g transform="translate(1250 250)"><g class="cz" ${ret}><g class="cg" ${ret} filter="url(#difuso)" fill="url(#haz)">${HACES}</g></g></g>`
      : ''
  const claroSuelo = ev === 'cometa' ? `<g clip-path="url(#cl)"><g class="cp" ${ret}><path d="M780 770C900 752 1120 756 1260 774C1300 800 1240 836 1120 846C960 856 820 840 760 812C730 796 740 778 780 770Z" fill="#b9cbff" fill-opacity=".14" filter="url(#difuso)"/></g></g>` : ''
  if (ev === 'compacta') reglas.push(CSS_FRENTE)
  if (ev === 'envio') reglas.push(CSS_ARCO)
  const frenteSeAleja =
    ev === 'compacta'
      ? `<g class="fa" ${ret}><g filter="url(#difuso)" opacity=".75">${VELOS_FRENTE.map(v => `<path d="${v.d}" fill="url(#velo)"/><path d="${v.nucleo}" fill="url(#velo)" opacity=".7"/>`).join('')}</g><path d="${FRENTE.d}" fill="url(#cN)" filter="url(#nl)"/></g>`
      : ''
  const arcoLunar =
    ev === 'envio'
      ? `<defs>${ARCO_DEFS}</defs><g fill="url(#arco)">${TRAMOS_ARCO.map((t, k) => `<g opacity="${t.op}"><path class="ab" style="animation-duration:${(3 - 0.035 * k).toFixed(3)}s;animation-delay:${retraso(0.035 * k)}" d="${t.d}"/></g>`).join('')}</g>`
      : ''
  const destello = ev === 'rayo' ?`<rect class="ro" ${ret} width="1600" height="1000" fill="#b9caf4"/>` : ''
  const impacto = ev === 'rayo' ? `<circle class="ri" ${ret} cx="${BUJE[0]}" cy="${BUJE[1]}" r="80" fill="url(#fl)"/>` : ''
  const prueba = ev === 'aprueba' || ev === 'reprueba' ? PRUEBA[ev] : null
  if (prueba) reglas.push(`.tz{opacity:0;animation:tz 2.6s ease-in-out 1 both}@keyframes tz{${prueba.kf}}`)
  const foco = prueba
    ? `<g ${en(GRANERO)}><g class="tz" ${ret}><g clip-path="url(#tzc)"><ellipse cy="-9" rx="17" ry="13" fill="url(#tzw)"/></g><circle cy="-21" r="26" fill="url(#tzg)" opacity=".55"/><path d="M-3-21.2c.4-1.8 1.6-2.6 3-2.6s2.6.8 3 2.6ZM-.4-23.6v-3.6h.8v3.6Z" fill="#0b1019"/><path d="M-1.8-21.2h3.6c-.3 1-1 1.5-1.8 1.5s-1.5-.5-1.8-1.5Z" fill="${prueba.c}"/><path d="M-.8-21.2h1.6c-.2.5-.4.7-.8.7s-.6-.2-.8-.7Z" fill="#fff"/></g></g>`
    : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${GRANERO[0]} ${GRANERO[1] - 21})`, 88, `<ellipse cy="22" rx="70" ry="8" fill="url(#leg)"/><path d="M-3-.2c.4-1.8 1.6-2.6 3-2.6s2.6.8 3 2.6ZM-.4-2.6v-3.6h.8v3.6Z" fill="#0b1019"/><path d="M-2-.2h4c-.3 1.4-1 2-2 2s-1.7-.6-2-2Z" fill="#fff0cc"/>`)
  const charcoFoco = prueba ? `<g ${en(GRANERO)}><g class="tz" ${ret}><ellipse cy="3" rx="22" ry="5" fill="url(#tzg)" opacity=".45"/></g></g>` : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const mueveN0 = nivel(antesC) !== nivel(s.contexto)
  const mueveN1 = nivel(antesL) !== nivel(s.limite)
  if (mueveN0) reglas.push(pasoC('xn0', `transform:translateY(${yAgua(antesC)}px)`))
  if (mueveN1) reglas.push(pasoL('xn1', `transform:translateY(${yAgua(antesL)}px)`))

  const xr = `class="xr" opacity="${opR}"`
  const arbol = `<g class="xa" style="transform-origin:1306px 802px;transform:rotate(${(-3.5 * w1).toFixed(2)}deg)"><g class="ar" style="${fase(5, K_VIENTO, 0, 2)}">
<use href="#hojas0" fill="#111827"/>
<use href="#madera1" fill="#06090e"/><g clip-path="url(#cm)"><use href="#madera1" ${xr} fill="#26324c"/><use href="#madera1" fill="#06090e" transform="translate(4 2.5)" filter="url(#sb)"/></g>
<use href="#hojas" fill="#222e48"/><g clip-path="url(#ch)"><use href="#hojas" ${xr} fill="#3e5079"/><use href="#hojas" fill="#222e48" transform="translate(2 8)" filter="url(#sh)"/><use href="#hojas" fill="#0b111b" transform="translate(3 24)" filter="url(#sh)"/><use href="#hojasIn" fill="#0d1320" fill-opacity=".8" transform="translate(1 5)" filter="url(#sh)"/><use href="#hojasIn" fill="#1d2840"/><g clip-path="url(#ci)"><use href="#hojasIn" ${xr} fill="#34466c"/><use href="#hojasIn" fill="#1d2840" transform="translate(1 6)" filter="url(#sb)"/></g></g></g></g>`

  const ventana = ([x, y]: P) => `<circle cx="${x}" cy="${y}" r="9" fill="url(#tibia)"/><rect x="${x - 2}" y="${y - 2.5}" width="4" height="5" fill="#ffd58a"/>`
  const luces = `<g class="xl" opacity="${opVentana(l)}">${ventana([CASA[0] - 11, CASA[1] - 9])}</g><g class="xt" opacity="${w1}">${ventana([CASA[0] + 10, CASA[1] - 9])}</g>`
  const granja = `<g fill="#0b1019"><path ${en(GRANERO)} d="M-26 10V-22L-20-34L0-44L20-34L26-22V10Z"/><path ${en(CASA)} d="M-25 10V-18H-28L0-34L28-18H25V10ZM10-40h5v15h-5Z"/>
<g ${en(MOLINO)}><path d="M-6.5 8L-1.3-50h2.6L6.5 8H4.2L.6-44h-1.2L-4.2 8ZM-2.5-55h5v6h-5ZM0-53.5h15l3-4.5v10l-3-4H0Z"/><path d="M-5.2 0L4.2-15M5.2 0L-4.2-15M-4.2-15L3.2-30M4.2-15L-3.2-30M-3.2-30L2.2-43M3.2-30L-2.2-43" fill="none" stroke="#0b1019" stroke-width=".9"/><g transform="translate(0 -52)"><g class="mo" style="${fase(6, K_VIENTO, 0)}"><path d="${ASPAS}"/></g></g></g></g>
<g ${xr} fill="#5d7099" fill-opacity=".45"><path ${en(GRANERO)} d="M0-44L20-34L26-22H22.5L17-31.6L0-41.2Z"/><path ${en(CASA)} d="M15-25.4L28-18H24.5L15-23.2Z"/><path ${en(MOLINO)} d="M-1.3-50h1.1L-5.2 8H-6.5Z"/></g>${ev === 'rayo' ? `<g class="pc" ${ret}>${luces}</g>` : luces}`
  const juncos = JUNCOS.map(j => `<g class="xg" style="transform-origin:${j.x}px ${j.y}px;transform:rotate(${(-3 * w1).toFixed(2)}deg)"><path class="pa" style="transform-origin:0 ${j.y}px;${fase(j.dur, K_VIENTO, j.ex, 2)}" d="${j.d}" fill="#05070c"/></g>`).join('')

  const calma = (espera: boolean, inactivo: boolean) => (espera ? 0 : inactivo ? 0.35 : 1)
  const calmaAhora = calma(s.espera, s.inactivo)
  const calmaAntes = calma(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (calmaAhora !== calmaAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('kq', `opacity:${calmaAntes}`))
  const conCalma = (html: string) => (calmaAhora === 1 && calmaAntes === 1 ? html : `<g class="kq" opacity="${calmaAhora}">${html}</g>`)

  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${DEFS_FIJOS}${s.clawd ? CLAWD_DEFS + DEFS_FAROL + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}${prueba ? `<radialGradient id="tzg"><stop offset="0" stop-color="${prueba.c}" stop-opacity=".8"/><stop offset=".3" stop-color="${prueba.c}" stop-opacity=".25"/><stop offset="1" stop-color="${prueba.c}" stop-opacity="0"/></radialGradient><radialGradient id="tzw" fy=".08"><stop offset="0" stop-color="${prueba.c}" stop-opacity=".45"/><stop offset="1" stop-color="${prueba.c}" stop-opacity="0"/></radialGradient><clipPath id="tzc"><path d="M-26 10V-22L-20-34L0-44L20-34L26-22V10Z"/></clipPath>` : ''}
${mascaras}
</defs><style>
${CSS_FIJO}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
<g class="xh" opacity="${opHalo(l)}"><circle cx="1250" cy="250" r="460" fill="url(#halo)"/><circle cx="1250" cy="250" r="130" fill="url(#halo)"/></g>
<g transform="translate(1250 250)">${DISCO}</g>
<rect class="xo" width="1600" height="1000" fill="#03050a" opacity="${opO(c)}"/>
<g class="xst" opacity="${opE(c)}">${estrellas}</g>
${capaLejana}
<ellipse cx="950" cy="705" rx="1050" ry="80" fill="url(#horiz)"/>${frenteSeAleja}${arcoLunar}
${atras}${puertas}${frente}
${granja}${foco}
<use href="#cerros" fill="url(#cerro)"/><path d="${CERROS}V760H-60Z" fill="url(#bruma)"/>
${impacto}${charcoFoco}${llamada}
<use href="#lomas" fill="url(#suelo)"/>
<g fill="#121a27" fill-opacity=".55" filter="url(#suave)">${LOMAS_SUELO.map(d => `<path d="${d}"/>`).join('')}</g>
${claroSuelo}
<use href="#charco1" fill="url(#charco)" opacity=".85"/><g clip-path="url(#cc)"><g ${xr}><path d="${DESTELLO}" stroke="#dbe5ff" stroke-width="2" stroke-opacity=".7" stroke-linecap="round" filter="url(#nb)"/></g><use href="#charco1" fill="#0a0f19" fill-opacity=".5" transform="translate(0 -3)" filter="url(#sb)"/>
${conCalma(ANILLOS.map(a => `<ellipse class="ri2" cx="${a.x}" cy="${a.y}" rx="${a.rx}" ry="${a.rx / 4}" style="transform-origin:${a.x}px ${a.y}px;${fase(a.dur, K_LLUVIA, a.ex)}"/>`).join(''))}</g>
${juncos}
${cometa}
<ellipse cx="1306" cy="808" rx="120" ry="12" fill="url(#sombraT)"/>
<path d="${POSTES}" fill="#151d2c"/><path d="${ALAMBRE}" fill="none" stroke="#2c3a56" stroke-width="1.1"/>${PORTON}
${arbol}
<path d="${PASTO_PIE}" fill="#070a10"/>
${hierba(PASTO_MEDIO, '#080c13', '800px 900px', 3.2)}${clawd}
${hierba(PASTO_FRENTE, '#03050a', '800px 1010px', 3.9)}
${conCalma(`${rachas}<g class="xw" style="transform-origin:800px 500px;transform:rotate(${hayTrabajo ? incl(w1) : 0}deg)">${lluvia}</g>`)}
${destello}
<g class="ind"><path d="M6 154C60 151 190 152 246 154V202C190 204 60 203 6 202Z" fill="#000" fill-opacity=".35" transform="translate(4 4)"/><path d="M4 152C60 148 190 150 248 152V200C190 202 60 201 4 200Z" fill="url(#madera)"/><path d="M12 170C80 166 160 174 240 169M12 188C90 192 170 184 240 189" stroke="#1d1208" stroke-opacity=".3" stroke-width="1.2" fill="none"/><circle cx="12" cy="194" r="2" fill="#1d1208"/><circle cx="240" cy="194" r="2" fill="#1d1208"/>
${pluviometro(66, etq.contexto, s.contexto, s.contextoTxt, 0, mueveN0, fundeC)}${pluviometro(186, etq.limite, s.limite, s.limiteTxt, 1, mueveN1, fundeL)}</g>
</svg>`
  return svg
}
