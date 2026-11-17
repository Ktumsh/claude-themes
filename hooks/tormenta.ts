import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, type Estado } from './comun.ts'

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
  `<use href="#${c.id}" fill="${e.base}"/><g clip-path="url(#${c.id}c)"><g clip-path="url(#${c.id}k)"><use href="#${c.id}" fill="${e.borde}"/><use href="#${c.id}" class="xr" opacity="${opR}" fill="${e.luz}"/><use href="#${c.id}" transform="translate(${c.t2[0]} ${c.t2[1]})" fill="${e.cuerpo}"/>${e.difusa ? `<use href="#${c.id}" class="xr" opacity="${opR}" fill="url(#luzC)"/>` : ''}</g></g>`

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
  const hilos = Array.from({ length: 6 }, () => {
    const xt = x - w / 2 + w * u(0.05, 0.95)
    const y0 = q(u(yb, yb + 60))
    return `M${q(xt)} ${y0}l${q(dx * ((770 - y0) / (770 - yb)))} ${770 - y0}`
  }).join('')
  n(1.1, 1.6)
  n(0, 3) // conserva la secuencia de azar de la escena
  return { d: suave(pts), hilos }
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
const MADERA = RAMAS.map(([a, b, c, w0, w1]) => tubo(a, b, c, w0, w1)).join('')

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
  const pts: P[] = []
  for (let a = 0; a < Math.PI * 2 - 0.03; ) {
    const largo = u(6, 15)
    const a1 = Math.min(Math.PI * 2, a + largo / Math.hypot(...R(a)))
    const izq = -Math.cos(a) > 0.3
    const alto = u(0.28, 0.6) * (izq && r() < 0.3 ? u(1.3, 2.9) : 1) * largo
    for (const t of [0, 0.3, 0.5, 0.72]) {
      const [x, y] = R(a + (a1 - a) * t)
      const m = Math.hypot(x, y) || 1
      const h = Math.sqrt(1 - (2 * t - 1) ** 2) * alto
      pts.push([cx + x + (x / m) * h - (izq ? h * 0.6 : 0), cy + y + (y / m) * h])
    }
    a = a1
  }
  return trazo(pts)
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
      alambre += `M${f1(a[0])} ${f1(a[1])}Q${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2 + n(3, 8))} ${f1(b[0])} ${f1(b[1])}`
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
const PASTO_PIE = Array.from({ length: 12 }, (_, i) => {
  const x = i < 6 ? n(1240, 1380) : n(1100, 1580)
  const y = i < 6 ? n(798, 808) : 792 + (x - 1112) * 0.035 + n(0, 6)
  const g = Math.floor(r() * 5)
  const e = f1(n(0.3, 0.55))
  return mover(MACOLLAS[g]!, q(x), q(y), e, e)
}).join('')

const CHARCO = suave([[-150, 2], [-128, -6], [-92, -8], [-62, -4], [-34, -10], [8, -13], [48, -9], [78, -3], [104, -8], [140, -7], [160, 0], [148, 7], [112, 9], [74, 6], [42, 13], [2, 13], [-38, 9], [-78, 11], [-122, 7]].map(([x, y]): P => [1330 + x!, 893 + y!]))
const CHARCO_IZQ = suave([[-104, 1], [-80, -3], [-44, -4], [-20, -2], [10, -5], [52, -4], [96, -1], [108, 2], [70, 3], [34, 6], [-6, 4], [-46, 5], [-86, 4]].map(([x, y]): P => [520 + x!, 778 + y!]))
const CHARCO_DER = mancha(1540, 846, 52, 5, 9, 0.3)
const DESTELLO = Array.from({ length: 6 }, (_, i) => `M${q(1250 - u(6, 20) + i * 1.5)} ${885 + i * 3.4}h${q(u(14, 34))}`).join('')
const ANILLOS = [[1240, 890], [1300, 896], [1388, 892], [1456, 894], [520, 777], [1532, 846], [1196, 893]].map(([x, y], i) => ({ x: x!, y: y!, rx: y! < 800 ? 9 : 16, dur: 1.3 + (i % 3) * 0.45, ex: n(0, 3) })).filter((_, i) => [0, 2, 4, 5].includes(i))
const SOMBRA = mancha(1290, 806, 110, 7, 8, 0.15)
const LOMAS_SUELO = [mancha(560, 790, 300, 10, 10, 0.2), mancha(980, 812, 260, 9, 10, 0.2)]

const ESTRELLAS = Array.from({ length: 60 }, () => ({ x: n(0, 1600), y: n(10, 560), r: n(0.5, 1.4) }))
const ESTRELLAS_POR_Y = [...ESTRELLAS].sort((a, b) => a.y - b.y)
const MARES = [mancha(1238, 240, 13, 9, 8, 0.3), mancha(1262, 262, 10, 7, 8, 0.3), mancha(1266, 232, 7, 5, 7, 0.3)]

const periodoLluvia = (ang: number) => (ang > 15 ? 450 : 750)
const CELDA_LLUVIA = 200
type Gota = [number, number, number]
const RAFAGAS = Array.from({ length: 12 }, (_, i) => {
  const cerca = i % 2 === 1
  const k = i < 10 ? (cerca ? 27 : 45) : cerca ? 36 : 60
  const gotas: Gota[] = []
  for (let j = 0; j < k; j++) gotas.push([q(n(-450, 2050)), q(n(-300, 1300)), q(cerca ? n(28, 46) : n(14, 24))])
  return { gotas, cerca }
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
      celdas.set(c, `${celdas.get(c) ?? ''}M${f1(x0)} ${f1(y0)}l${f1(-l * sa)} ${f1(l * ca)}`)
    }
  }
  const d = [...celdas.values()].map(c => `<path d="${c}"/>`).join('')
  gotasCache.set(clave, d)
  return d
}

const RAYO_PTS: P[] = [[226, 380]]
for (let i = 1; i <= 13; i++) {
  const [px] = RAYO_PTS[i - 1]!
  RAYO_PTS.push(i === 13 ? [168, 700] : [px + n(-26, 22) + (168 - px) * 0.1, 380 + (i * 336) / 13 + n(-7, 7)])
}
const RAMAS_RAYO = [3, 6, 9].map((v, j) => {
  const dir = j === 1 ? 1 : -1
  const pts: P[] = [RAYO_PTS[v]!]
  for (let i = 0; i < 3; i++) pts.push([pts[i]![0] + dir * n(16, 34), pts[i]![1] + n(20, 38)])
  return trazo(pts, false)
}).join('')
const RAYO = trazo(RAYO_PTS, false)

const HACES = [[-32, 2.4, 0.7], [-21, 3.6, 1], [-12, 1.6, 0.6], [-4, 4.2, 0.9], [7, 2.2, 0.75], [15, 3, 0.55], [26, 1.8, 0.5]].map(([a, g, o]) => {
  const t = Math.tan((g! * Math.PI) / 180)
  return `<path transform="rotate(${a})" d="M0 0L${-q(1000 * t)} 1000L${q(1000 * t * u(0.8, 1.3))} 1000Z" fill-opacity="${o}"/>`
}).join('')

const { r: r2, n: n2 } = azar(7310)
const yCerro = (x: number) => {
  const i = PERFIL_CERROS.findIndex(p => p[0] >= x)
  const [a, b] = [PERFIL_CERROS[i - 1]!, PERFIL_CERROS[i]!]
  return q(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]))
}
const GRANERO: P = [340, yCerro(340)]
const CASA: P = [380, yCerro(380)]
const MOLINO: P = [302, yCerro(302)]
const ASPAS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6
  return `M${f1(3 * Math.cos(a))} ${f1(3 * Math.sin(a))}L${f1(13 * Math.cos(a))} ${f1(13 * Math.sin(a))}`
}).join('')
const en = ([x, y]: P) => `transform="translate(${x} ${y})"`

const RELAMPAGOS = [[1470, 470, 230, 110, 13.7, 2], [1600, 230, 200, 100, 17.3, 9], [850, 330, 240, 110, 11.1, 5]] as const

for (const cx of [250, 1420]) {
  const gotas: Gota[] = []
  for (let j = 0; j < 11; j++) gotas.push([q(cx + (r2() + r2() + r2() - 1.5) * 90), q(n2(-300, 150)), q(n2(18, 32))])
  RAFAGAS.push({ gotas, cerca: true })
}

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

function pluviometro(cx: number, etiqueta: string, v: number | null, txtAntes: number | null, i: number, mueve: boolean, fundeTexto: boolean, onda: string) {
  const marcas = Array.from({ length: 11 }, (_, j) => `M${cx + 20} ${(146 - j * 11.6).toFixed(1)}h${j % 5 === 0 ? 13 : 8}`).join('')
  const nums = [0, 50, 100].map(m => `<text x="${cx + 36}" y="${(149 - m * 1.16).toFixed(1)}" class="mg">${m}</text>`).join('')
  const cruce = fundeTexto && pct(v) !== pct(txtAntes)
  return `<text x="${cx}" y="17" class="me">${etiqueta}</text>
<g clip-path="url(#t${i})"><g${mueve ? ` class="xn${i}"` : ''} style="transform:translateY(${yAgua(v)}px)"><rect x="${cx - 17}" y="30" width="34" height="118" fill="url(#agua)"/><path class="on" style="${onda}" d="M${cx - 34} 30q8.5 -4 17 0t17 0t17 0t17 0t17 0V44H${cx - 34}Z" fill="#a8d4ff"/></g></g>
<rect x="${cx - 20}" y="28" width="40" height="120" rx="4" fill="#cfe6ff" fill-opacity=".07" stroke="#b6d2ee" stroke-opacity=".6" stroke-width="2"/><rect x="${cx - 14}" y="34" width="4" height="100" rx="2" fill="#fff" fill-opacity=".2"/>
<rect x="${cx - 24}" y="24" width="48" height="6" rx="3" fill="#8fa8c4" fill-opacity=".8"/><rect x="${cx - 24}" y="140" width="48" height="10" rx="3" fill="url(#laton)" stroke="#3b2a0e"/>
<path d="${marcas}" stroke="#cfe3f6" stroke-opacity=".85" stroke-width="1.5"/>${nums}
<text x="${cx}" y="190" class="mv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="${cx}" y="190" class="mv xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}`
}

const nivel = (v: number | null) => unidad(v, 0)
const yAgua = (v: number | null) => ((1 - nivel(v)) * 116).toFixed(2)
const ESQUINA = esquina('ind', 206)
const d4 = (v: number) => v.toFixed(4)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

const K_NUBE = 2.6
const K_LLUVIA = 1.15
const K_VIENTO = 2
const K_RELAMPAGO = 1.4

const DEFS_FIJOS = `<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="760" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#04070e"/><stop offset=".45" stop-color="#0a111e"/><stop offset=".78" stop-color="#16233a"/><stop offset="1" stop-color="#2a3a58"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#b3c6f0" stop-opacity=".55"/><stop offset=".25" stop-color="#8ea6d8" stop-opacity=".22"/><stop offset=".6" stop-color="#6f88bd" stop-opacity=".08"/><stop offset="1" stop-color="#6f88bd" stop-opacity="0"/></radialGradient>
<radialGradient id="lunaG" cx=".4" cy=".38" r=".7"><stop offset="0" stop-color="#f8faff"/><stop offset=".6" stop-color="#dfe6f7"/><stop offset="1" stop-color="#b6c2dc"/></radialGradient>
<radialGradient id="luzC" cx="1250" cy="250" r="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a4b7e0" stop-opacity=".4"/><stop offset=".45" stop-color="#7f93c0" stop-opacity=".13"/><stop offset="1" stop-color="#7f93c0" stop-opacity="0"/></radialGradient>
<radialGradient id="luz" cx="1250" cy="250" r="1050" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#eef3ff" stop-opacity=".85"/><stop offset=".1" stop-color="#c9d6f3" stop-opacity=".75"/><stop offset=".24" stop-color="#8b9cc2" stop-opacity=".42"/><stop offset=".42" stop-color="#5b6b8e" stop-opacity=".1"/><stop offset="1" stop-color="#5b6b8e" stop-opacity="0"/></radialGradient>
<radialGradient id="luz2" cx="1250" cy="250" r="1050" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c9d6f3" stop-opacity=".7"/><stop offset=".2" stop-color="#8b9cc2" stop-opacity=".35"/><stop offset=".45" stop-color="#5b6b8e" stop-opacity=".08"/><stop offset="1" stop-color="#5b6b8e" stop-opacity="0"/></radialGradient>
<linearGradient id="cN" x1="0" y1="80" x2="0" y2="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#29344d"/><stop offset=".5" stop-color="#1b2333"/><stop offset="1" stop-color="#11161f"/></linearGradient>
<linearGradient id="cF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#323f5a"/><stop offset="1" stop-color="#252f45"/></linearGradient>
<radialGradient id="horiz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3d5380" stop-opacity=".7"/><stop offset="1" stop-color="#3a4f78" stop-opacity="0"/></radialGradient>
<linearGradient id="cerro" x1="0" y1="660" x2="0" y2="760" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1b2438"/><stop offset="1" stop-color="#141c2c"/></linearGradient>
<linearGradient id="suelo" x1="0" y1="730" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0e141f"/><stop offset=".4" stop-color="#090d15"/><stop offset="1" stop-color="#040609"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d7299" stop-opacity="0"/><stop offset="1" stop-color="#5d7299" stop-opacity=".3"/></linearGradient>
<linearGradient id="velo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b9ec2" stop-opacity=".3"/><stop offset=".55" stop-color="#8b9ec2" stop-opacity=".14"/><stop offset="1" stop-color="#8b9ec2" stop-opacity="0"/></linearGradient>
<linearGradient id="hilo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3d1e8" stop-opacity=".5"/><stop offset="1" stop-color="#c3d1e8" stop-opacity="0"/></linearGradient>
<linearGradient id="charco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4d74"/><stop offset=".6" stop-color="#1d283e"/><stop offset="1" stop-color="#121a2a"/></linearGradient>
<radialGradient id="tibia"><stop offset="0" stop-color="#ffc56e" stop-opacity=".6"/><stop offset="1" stop-color="#ffc56e" stop-opacity="0"/></radialGradient>
<radialGradient id="brillo"><stop offset="0" stop-color="#4b6496" stop-opacity=".4"/><stop offset="1" stop-color="#4b6496" stop-opacity="0"/></radialGradient>
<radialGradient id="fl"><stop offset="0" stop-color="#eef3ff" stop-opacity=".9"/><stop offset=".2" stop-color="#d0dcff" stop-opacity=".58"/><stop offset=".45" stop-color="#b9cbff" stop-opacity=".24"/><stop offset=".72" stop-color="#b9cbff" stop-opacity=".07"/><stop offset="1" stop-color="#b9cbff" stop-opacity="0"/></radialGradient>
<radialGradient id="hg"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="#000" stop-opacity=".92"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<linearGradient id="haz" x1="0" y1="0" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#dfe8ff" stop-opacity="0"/><stop offset=".22" stop-color="#dfe8ff" stop-opacity="0"/><stop offset=".42" stop-color="#dfe8ff" stop-opacity=".26"/><stop offset=".62" stop-color="#d4e0ff" stop-opacity=".16"/><stop offset=".72" stop-color="#d4e0ff" stop-opacity="0"/></linearGradient>
<linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fc0ff"/><stop offset="1" stop-color="#2a6aa8"/></linearGradient>
<linearGradient id="madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5232"/><stop offset="1" stop-color="#4a2f1b"/></linearGradient>
<linearGradient id="laton" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d38c"/><stop offset=".5" stop-color="#b98a35"/><stop offset="1" stop-color="#6e4c17"/></linearGradient>
<filter id="nb" color-interpolation-filters="sRGB" x="-5%" y="-9%" width="110%" height="118%"><feGaussianBlur stdDeviation="4.4"/></filter><filter id="nl" color-interpolation-filters="sRGB" x="-1%" y="-7%" width="102%" height="114%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="difuso" color-interpolation-filters="sRGB" x="-20%" y="-14%" width="140%" height="128%"><feGaussianBlur stdDeviation="12"/></filter><filter id="suave" color-interpolation-filters="sRGB" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="7"/></filter>
${TODAS.map(c => `<path id="${c.id}" d="${c.d}"/><clipPath id="${c.id}c"><use href="#${c.id}"/></clipPath><clipPath id="${c.id}k"><use href="#${c.id}" transform="translate(${c.t1[0]} ${c.t1[1]})"/></clipPath>`).join('')}
<path id="cerros" d="${CERROS}V790H-60Z"/><path id="lomas" d="${LOMAS}V1000H-60Z"/>
<path id="madera1" d="${MADERA}"/><path id="hojas" d="${HOJAS}"/><path id="hojas0" d="${HOJAS_ATRAS}"/>
<clipPath id="cm"><use href="#madera1"/></clipPath><clipPath id="ch"><use href="#hojas"/></clipPath>
<path id="charco1" d="${CHARCO}"/><clipPath id="cc"><use href="#charco1"/></clipPath>
<clipPath id="t0"><rect x="49" y="30" width="34" height="116" rx="3"/></clipPath><clipPath id="t1"><rect x="169" y="30" width="34" height="116" rx="3"/></clipPath>`

const CSS_FIJO = `.e{fill:#dfe6ff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.3}50%{opacity:1}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:translateX(-16px)}to{transform:translateX(16px)}}
.rl{animation-name:rl;animation-timing-function:linear;animation-iteration-count:infinite}
.ar{transform-origin:1306px 802px;animation-name:ar;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ar{from{transform:rotate(-1.2deg)}to{transform:rotate(1.2deg)}}
.pa{animation-name:pa;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pa{from{transform:skewX(-3deg)}to{transform:skewX(3deg)}}
.ri2{fill:none;stroke:#a9bde4;stroke-width:1;animation-name:ri2;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes ri2{0%{transform:scale(.15);opacity:0}10%{opacity:.8}100%{transform:scale(1.4);opacity:0}}
.mo{animation-name:mo;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes mo{to{transform:rotate(360deg)}}
.dl{opacity:0;animation-name:dl;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes dl{0%,86%,100%{opacity:0}87.5%{opacity:.9}89%{opacity:.2}90.5%{opacity:.7}94%{opacity:0}}
.rf{animation-name:rf;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes rf{from{opacity:.05}to{opacity:1}}
.pc{animation:pc 2.2s 1 forwards}@keyframes pc{0%{opacity:1}5%{opacity:0}8%{opacity:1}12%,58%{opacity:0}70%,100%{opacity:1}}
.on{animation-name:on;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes on{to{transform:translateX(-34px)}}
.fb{opacity:0;animation:fb 1.7s 1 forwards}@keyframes fb{0%{opacity:0}5%{opacity:.9}11%{opacity:.15}19%{opacity:.75}30%{opacity:.3}44%{opacity:.5}100%{opacity:0}}
.ro{opacity:0;animation:ro 2.2s 1 forwards}@keyframes ro{0%{opacity:0}4%{opacity:.34}9%{opacity:.06}14%{opacity:.26}24%{opacity:.1}45%{opacity:.04}100%{opacity:0}}
.rb{opacity:0;animation:rb 2.2s 1 forwards}@keyframes rb{0%{opacity:0}3%{opacity:1}9%{opacity:.2}13%{opacity:1}40%{opacity:.85}55%{opacity:.25}62%,100%{opacity:0}}
.ri{opacity:0;animation:ri 2.2s 1 forwards}@keyframes ri{0%{opacity:0}4%{opacity:1}35%{opacity:.7}100%{opacity:0}}
.cb{animation:cb 2.8s 1 forwards}@keyframes cb{0%{transform:translate(0,0);animation-timing-function:cubic-bezier(.3,0,.2,1)}35%,62%{transform:translate(-130px,-14px);animation-timing-function:cubic-bezier(.5,0,.4,1)}100%{transform:translate(0,0)}}
.cc{animation:cc 2.8s 1 forwards}@keyframes cc{0%{transform:translate(0,0);animation-timing-function:cubic-bezier(.3,0,.2,1)}35%,62%{transform:translate(140px,-8px);animation-timing-function:cubic-bezier(.5,0,.4,1)}100%{transform:translate(0,0)}}
.cg{opacity:0;animation:cg 2.8s 1 forwards}@keyframes cg{0%{opacity:0}30%,62%{opacity:1}100%{opacity:0}}
.cz{animation:cz 2.8s ease-in-out 1 forwards}@keyframes cz{from{transform:rotate(-16deg)}to{transform:rotate(22deg)}}
.cp{opacity:0;animation:cp 2.8s ease-in-out 1 forwards}@keyframes cp{0%{opacity:0;transform:translateX(320px)}30%{opacity:1}70%{opacity:1}100%{opacity:0;transform:translateX(-760px)}}
.me{font:600 9.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.4px;fill:#d9c9a8;text-anchor:middle}.mv{font:700 24px 'Segoe UI',system-ui,sans-serif;fill:#fff3da;text-anchor:middle}.mg{font:500 8px 'Segoe UI',system-ui,sans-serif;fill:#9fb7d6}`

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
  const hueco = porL('xm', v => `transform:scale(${(1 - 0.9 * v).toFixed(4)})`)
  const opVentana = (v: number) => d4(0.12 + 0.88 * (1 - v))
  porL('xl', v => `opacity:${opVentana(v)}`)
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))
  const opZ = (v: number) => d4(0.25 + 0.5 * v)
  porC('xz', v => `opacity:${opZ(v)}`)
  const opY = (v: number) => d4(clamp01((v - 0.15) / 0.4))
  porC('xy', v => `opacity:${opY(v)}`)

  const nube = (nb: Nube) =>
    pintar(nb.cuerpo, CERCA_E, opR) + `<g clip-path="url(#${nb.cuerpo.id}c)">${nb.bultos.map(k => pintar(k, BULTO_E, opR)).join('')}</g><use href="#${nb.cuerpo.id}" class="xd" opacity="${opD(c)}" fill="#04060b"/>`
  const meneo = (i: number, html: string) => `<g class="sw" style="${fase(16 + i * 3.4, K_NUBE, i * 2.7, 2)}"><g filter="url(#nb)">${html}</g></g>`

  const opX = (k: number, v: number) => clamp01((v - [0.06, 0.28, 0.5, 0.7][k]!) / 0.2)
  const extra = (k: number, html: string) => {
    const [o, oA] = [opX(k, c), opX(k, cA)]
    if (o === 0 && oA === 0) return ''
    if (o === 1 && oA === 1) return html
    if (o !== oA) reglas.push(muestra(`xe${k}`, p => `opacity:${opX(k, mezcla(cA, c, p)).toFixed(3)}`, 5))
    return `<g class="xe${k}" opacity="${d4(o)}">${html}</g>`
  }

  const velos = (lista: ReturnType<typeof velo>[]) =>
    `<g class="xv" opacity="${opV(c)}"><g filter="url(#difuso)">${lista.map(v => `<path d="${v.d}" fill="url(#velo)"/>`).join('')}</g>${lista.map(v => `<path d="${v.hilos}" fill="none" stroke="url(#hilo)" stroke-width="1.3" stroke-dasharray="18 56"/>`).join('')}</g>`

  const ret = `style="animation-delay:${retraso()}"`
  const fulgor = (clip: string, cx: number, cy: number, rx: number, ry: number, op: number, clase: string) =>
    `<g clip-path="url(#${clip}c)" opacity="${op}"><ellipse class="${clase}" ${ret} cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#fl)"/></g>`
  const A = NUBES.A
  let capasA = pintar(A.cuerpo, CERCA_E, opR)
  if (ev === 'fugaz') capasA += fulgor(A.cuerpo.id, 330, 280, 260, 180, 0.9, 'fb') + fulgor(A.cuerpo.id, 210, 330, 150, 90, 0.6, 'fb')
  capasA += `<g clip-path="url(#${A.cuerpo.id}c)">${A.bultos.map((k, i) => pintar(k, BULTO_E, opR) + (ev === 'fugaz' && i % 2 ? fulgor(k.id, 330, 290, 220, 150, 0.5, 'fb') : '')).join('')}</g>`
  if (ev === 'rayo') capasA += fulgor(A.cuerpo.id, 300, 470, 280, 120, 0.85, 'rb')
  capasA += `<use href="#${A.cuerpo.id}" class="xd" opacity="${opD(c)}" fill="#04060b"/>`

  const rayo =
    ev === 'rayo'
      ? `<g class="xNi" style="${subeN}"><g class="rb" ${ret}><path d="${RAYO}${RAMAS_RAYO}" fill="none" stroke="#9fbaff" stroke-width="12" stroke-opacity=".5" filter="url(#suave)"/><path d="${RAYO}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/><path d="${RAMAS_RAYO}" fill="none" stroke="#dfe8ff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></g><ellipse class="ri" ${ret} cx="168" cy="700" rx="190" ry="90" fill="url(#fl)"/></g>`
      : ''

  const cerca = (orden: number, html: string) => extra(orden, html)
  const atras = `<g class="xN" style="${bajaN}">${cerca(2, meneo(4, nube(NUBES.E0)))}${cerca(0, meneo(5, nube(NUBES.E1)))}${velos(VELOS.A)}${cerca(3, meneo(7, nube(NUBES.E2)))}${rayo}${meneo(0, capasA)}</g>`
  const abre = (k: string, html: string) => (ev === 'cometa' ? `<g class="${k}" ${ret}>${html}</g>` : html)
  const puertas = `<g class="xG" style="${bajaG}"><g class="xkB" style="${posB}">${abre('cb', meneo(1, nube(NUBES.B)))}</g><g class="xkC" style="${posC}">${abre('cc', meneo(2, nube(NUBES.C)))}</g></g>`
  const frente = `<g class="xN" style="${bajaN}">${cerca(1, `${velos(VELOS.E3)}${meneo(6, nube(NUBES.E3))}`)}${velos(VELOS.D)}${meneo(3, nube(NUBES.D))}</g>`

  const lejanas = LEJANAS.map(k => `<use href="#${k.id}" fill="${LEJOS_E.base}"/><g clip-path="url(#${k.id}k)"><use href="#${k.id}" fill="${LEJOS_E.borde}"/><use href="#${k.id}" class="xr" opacity="${opR}" fill="${LEJOS_E.luz}"/><use href="#${k.id}" transform="translate(${k.t2[0]} ${k.t2[1]})" fill="${LEJOS_E.cuerpo}"/></g><use href="#${k.id}" class="xdf" opacity="${opDF(c)}" fill="#04060b"/>`).join('')
  const capaLejana = `<g mask="url(#claro)"><g class="xF" style="${bajaF}"><g filter="url(#nl)">${lejanas}</g></g></g>`

  const estrellas = [0, 1].map(i => `<g class="e" style="${fase([5, 7, 9][i]!, 1, i * 2.3)}">${ESTRELLAS_POR_Y.slice(i * 30, i * 30 + 30).map(e => `<circle cx="${e.x}" cy="${e.y}" r="${e.r}"/>`).join('')}</g>`).join('')

  const ang = hayTrabajo ? 0 : 10 + 12 * w1
  const P_LLUVIA = periodoLluvia(ang)
  reglas.push(`@keyframes rl{to{transform:translate(${(-P_LLUVIA * Math.sin((ang * Math.PI) / 180)).toFixed(2)}px,${(P_LLUVIA * Math.cos((ang * Math.PI) / 180)).toFixed(2)}px)}}`)
  const rafaga = (i: number) => `<g fill="none" stroke="#b9c8e2" stroke-opacity="${RAFAGAS[i]!.cerca ? 0.5 : 0.32}" stroke-width="${RAFAGAS[i]!.cerca ? 1.1 : 0.7}" stroke-linecap="round">${gotasHorneadas(i, ang)}</g>`
  const opQ = (i: number, v: number) => clamp01((2 + 10 * v - i) / 3)
  const cortina = (cerca: boolean) => {
    const hijos = Array.from({ length: 10 }, (_, i) => {
      if ((i % 2 === 1) !== cerca) return ''
      const [o, oA] = [opQ(i, c), opQ(i, cA)]
      if (o === 0 && oA === 0) return ''
      if (o === oA) return o === 1 ? rafaga(i) : `<g opacity="${d4(o)}">${rafaga(i)}</g>`
      reglas.push(muestra(`xq${i}`, p => `opacity:${opQ(i, mezcla(cA, c, p)).toFixed(3)}`, 5))
      return `<g class="xq${i}" opacity="${d4(o)}">${rafaga(i)}</g>`
    }).join('')
    const extra = s.trabajando || hayTrabajo ? `<g${hayTrabajo ? ' class="xex"' : ''} opacity="${w1}">${rafaga(cerca ? 11 : 10)}</g>` : ''
    return `<g class="rl" style="${fase(P_LLUVIA / (cerca ? 1300 : 800), K_LLUVIA, 0)}">${hijos}${extra}${cerca ? rachas : ''}</g>`
  }
  const rachas =
    opY(c) === opY(cA) && +opY(c) === 0
      ? ''
      : `<g class="xy" opacity="${opY(c)}">${[12, 13].map((i, j) => `<g class="rf" style="${fase([4.6, 6.4][j]!, K_LLUVIA, j * 2.1, 2)}">${rafaga(i)}</g>`).join('')}</g>`
  const lluvia = cortina(false) + cortina(true)
  if (hayTrabajo) reglas.push(pasoT('xex', `opacity:${w0.toFixed(3)}`))

  const incl = (w: number) => (10 + 12 * w).toFixed(2)
  if (hayTrabajo) reglas.push(pasoT('xw', `transform:rotate(${incl(w0)}deg)`), pasoT('xa', `transform:rotate(${(-3.5 * w0).toFixed(2)}deg)`), pasoT('xg', `transform:rotate(${(-3 * w0).toFixed(2)}deg)`))

  const hierba = (lista: typeof PASTO_MEDIO, relleno: string, origen: string, dur: number) => {
    const yRef = q(lista.reduce((a, p) => a + p.y, 0) / lista.length)
    return `<g class="xg" style="transform-origin:${origen};transform:rotate(${(-3 * w1).toFixed(2)}deg)" fill="${relleno}"><path class="pa" style="transform-origin:0 ${yRef}px;${fase(dur, K_VIENTO, 0, 2)}" d="${lista.map(p => p.usos).join('')}"/></g>`
  }

  const cometa =
    ev === 'cometa'
      ? `<g class="cg" ${ret}><circle cx="1250" cy="250" r="260" fill="url(#halo)"/></g><g transform="translate(1250 250)"><g class="cz" ${ret}><g class="cg" ${ret} filter="url(#difuso)" fill="url(#haz)">${HACES}</g></g></g><g class="cp" ${ret}><ellipse cx="1000" cy="840" rx="300" ry="42" fill="url(#fl)" opacity=".32"/></g>`
      : ''
  const destello = ev === 'rayo' ? `<rect class="ro" ${ret} width="1600" height="1000" fill="#b9caf4"/>` : ''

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
<use href="#madera1" fill="#06090e"/><g clip-path="url(#cm)"><use href="#madera1" fill="#253048"/><use href="#madera1" fill="#06090e" transform="translate(2.5 1.5)"/></g>
<use href="#hojas" fill="#2a3856"/><g clip-path="url(#ch)"><use href="#hojas" ${xr} fill="#4a5e88"/><use href="#hojas" fill="#0a0f17" transform="translate(1 3.5)"/><path d="${HOJAS_IN}" fill="#1a2438"/><path d="${HOJAS_IN}" fill="#0a0f17" transform="translate(1 3)"/></g></g></g>`

  const ventana = ([x, y]: P) => `<circle cx="${x}" cy="${y}" r="9" fill="url(#tibia)"/><rect x="${x - 2}" y="${y - 2.5}" width="4" height="5" fill="#ffd58a"/>`
  const luces = `<g class="xl" opacity="${opVentana(l)}">${ventana([CASA[0] - 9, CASA[1] - 8.5])}</g><g class="xt" opacity="${w1}">${ventana([CASA[0] + 7, CASA[1] - 8.5])}</g>`
  const granja = `<g fill="#0b1019"><path ${en(GRANERO)} d="M-13 14V-13H-15L-12-21L0-27L12-21L15-13H13V14Z"/><path ${en(CASA)} d="M-17 14V-15H-20L0-29L8-23.4V-31h4v10.4L20-15H17V14Z"/>
<g ${en(MOLINO)}><path d="M-7 14L-1.6-44h3.2L7 14H4L.8-38h-1.6L-4 14ZM-3-49h6v6h-6ZM0-47h16l3-5v10l-3-4H0Z"/><path d="M-5.5 0L4.6-14M5.5 0L-4.6-14M-4.2-14L3.3-28M4.2-14L-3.3-28" fill="none" stroke="#0b1019"/><g transform="translate(0 -46)"><g class="mo" style="${fase(6, K_VIENTO, 0)}"><path d="${ASPAS}" fill="none" stroke="#0b1019" stroke-width="2.4"/><circle r="9" fill="none" stroke="#0b1019"/></g></g></g></g>
<g ${xr} fill="none" stroke="#6a80aa" stroke-opacity=".35"><path ${en(GRANERO)} d="M0-27L12-21L15-13"/><path ${en(CASA)} d="M12-20.6L20-15V0"/></g>${ev === 'rayo' ? `<g class="pc" ${ret}>${luces}</g>` : luces}`
  const relampagos = `<g class="xz" opacity="${opZ(c)}">${RELAMPAGOS.map(([x, y, rx, ry, D, ex]) => `<ellipse class="dl" style="${fase(D, K_RELAMPAGO, ex)}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#fl)"/>`).join('')}</g>`
  const juncos = JUNCOS.map(j => `<g class="xg" style="transform-origin:${j.x}px ${j.y}px;transform:rotate(${(-3 * w1).toFixed(2)}deg)"><path class="pa" style="transform-origin:0 ${j.y}px;${fase(j.dur, K_VIENTO, j.ex, 2)}" d="${j.d}" fill="#05070c"/></g>`).join('')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${DEFS_FIJOS}
<mask id="claro" maskUnits="userSpaceOnUse" x="-100" y="20" width="1800" height="360"><rect x="-100" y="20" width="1800" height="360" fill="#fff"/><g class="xm" style="transform-origin:1250px 250px;${hueco}"><circle cx="1250" cy="250" r="280" fill="url(#hg)"/></g></mask>
</defs><style>
${CSS_FIJO}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
<g class="xh" opacity="${opHalo(l)}"><circle cx="1250" cy="250" r="460" fill="url(#halo)"/><circle cx="1250" cy="250" r="130" fill="url(#halo)"/></g>
<circle cx="1250" cy="250" r="36" fill="url(#lunaG)"/><g fill="#8191b2" fill-opacity=".28">${MARES.map(d => `<path d="${d}"/>`).join('')}</g>
<rect class="xo" width="1600" height="1000" fill="#03050a" opacity="${opO(c)}"/>
<g class="xst" opacity="${opE(c)}">${estrellas}</g>
${capaLejana}
<ellipse cx="950" cy="705" rx="1050" ry="80" fill="url(#horiz)"/>
${atras}${puertas}${frente}
${relampagos}
${granja}
<use href="#cerros" fill="url(#cerro)"/><g ${xr}><path d="${CERROS}" fill="none" stroke="#6a80aa" stroke-opacity=".4" stroke-width="1.5"/></g><path d="${CERROS}V760H-60Z" fill="url(#bruma)"/>
<use href="#lomas" fill="url(#suelo)"/><g ${xr}><path d="${LOMAS}" fill="none" stroke="#3e5076" stroke-opacity=".5" stroke-width="1.3"/><ellipse cx="1240" cy="808" rx="360" ry="34" fill="url(#brillo)"/></g>
<g fill="#121a27" fill-opacity=".55">${LOMAS_SUELO.map(d => `<path d="${d}"/>`).join('')}</g>
<path d="${CHARCO_IZQ}${CHARCO_DER}" fill="url(#charco)" opacity=".7"/><use href="#charco1" fill="url(#charco)" opacity=".85"/><g clip-path="url(#cc)"><g ${xr}><path d="${DESTELLO}" stroke="#dbe5ff" stroke-width="2" stroke-opacity=".7" stroke-linecap="round" filter="url(#nb)"/></g><use href="#charco1" fill="none" stroke="#6f86b3" stroke-opacity=".35" stroke-width="2" transform="translate(0 2)"/></g>
${ANILLOS.map(a => `<ellipse class="ri2" cx="${a.x}" cy="${a.y}" rx="${a.rx}" ry="${a.rx / 4}" style="transform-origin:${a.x}px ${a.y}px;${fase(a.dur, K_LLUVIA, a.ex)}"/>`).join('')}
${juncos}
${cometa}
<path d="${SOMBRA}" fill="#020306" fill-opacity=".6"/>
<path d="${POSTES}" fill="#111827"/><path d="${ALAMBRE}" fill="none" stroke="#2c3a56" stroke-width="1.2"/><g ${xr}><path d="${POSTES}" fill="none" stroke="#5b6f98" stroke-opacity=".35" stroke-width="1"/></g>
${arbol}
<path d="${PASTO_PIE}" fill="#070a10"/>
${hierba(PASTO_MEDIO, '#080c13', '800px 900px', 3.2)}
${hierba(PASTO_FRENTE, '#03050a', '800px 1010px', 3.9)}
<g class="xw" style="transform-origin:800px 500px;transform:rotate(${hayTrabajo ? incl(w1) : 0}deg)">${lluvia}</g>
${destello}
<g class="ind"><rect x="12" y="204" width="228" height="5" rx="2" fill="#000" fill-opacity=".35"/><rect x="4" y="148" width="244" height="56" rx="6" fill="url(#madera)" stroke="#1d1208" stroke-width="2"/><path d="M12 162C80 158 160 166 240 161M12 180C90 184 170 176 240 181" stroke="#1d1208" stroke-opacity=".3" stroke-width="1.2" fill="none"/><circle cx="12" cy="196" r="2" fill="#1d1208"/><circle cx="240" cy="196" r="2" fill="#1d1208"/>
${pluviometro(66, etq.contexto, s.contexto, s.contextoTxt, 0, mueveN0, fundeC, fase(4.8, 1, 0))}${pluviometro(186, etq.limite, s.limite, s.limiteTxt, 1, mueveN1, fundeL, fase(5.8, 1, 2))}</g>
</svg>`
  return svg
}
