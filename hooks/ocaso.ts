import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, recorrido, retrasoTarea, sombra, sprite, VELOCIDAD, zetas, cuadrilla, type Tarea } from './clawd.ts'
import { compacto, apretar, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(83)

type P = [number, number]
const f1 = (v: number) => +v.toFixed(1)
const xy = (p: P) => `${f1(p[0])} ${f1(p[1])}`

const LEJANA: P[] = [[-60, 630], [140, 606], [250, 640], [640, 598], [735, 638], [905, 622], [960, 641], [1240, 568], [1375, 634], [1560, 604], [1700, 628]]
const MEDIA: P[] = [[-60, 712], [80, 690], [170, 722], [475, 664], [600, 736], [835, 702], [905, 742], [1050, 722], [1110, 748], [1335, 660], [1470, 734], [1600, 704], [1700, 740]]
const CERCANA: P[] = [[-60, 846], [260, 770], [420, 880], [650, 852], [712, 864], [1112, 736], [1192, 752], [1352, 745], [1392, 753], [1664, 688], [1760, 760]]

const xy0 = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
const subida = (u: number) => (1 - Math.cos(Math.PI * u ** 1.1)) / 2
const bajada = (v: number) => (1 + Math.cos(Math.PI * v ** 0.8)) / 2

function tramo(a: P, b: P, u: number, i: number) {
  const x = a[0] + (b[0] - a[0]) * u
  const y = b[1] < a[1] ? a[1] + (b[1] - a[1]) * subida(u) + 3 * Math.sin(Math.PI * u) * Math.sin(u * 5 + i * 1.7) : b[1] + (a[1] - b[1]) * bajada(u)
  return [x, y] as P
}
const muestras = (a: P, b: P, i: number, paso: number) => {
  const k = Math.max(8, Math.round((b[0] - a[0]) / (b[1] < a[1] ? paso : paso / 2)))
  return Array.from({ length: k + 1 }, (_, j) => tramo(a, b, j / k, i))
}

function suave(pts: P[]) {
  let d = ''
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i]!, pts[i]!, pts[i + 1]!, pts[i + 2] ?? pts[i + 1]!]
    d += `C${xy0([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${xy0([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${xy0(p2)}`
  }
  return d
}

function campo(nodos: P[], paso: number) {
  const pts: P[] = []
  nodos.slice(0, -1).forEach((a, i) => pts.push(...muestras(a, nodos[i + 1]!, i, paso).slice(0, -1)))
  pts.push(nodos[nodos.length - 1]!)
  const H = (x: number) => {
    const i = Math.max(1, pts.findIndex(p => p[0] >= x))
    const [a, b] = [pts[i - 1]!, pts[i]!]
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
  }
  const borde = `M${xy0(pts[0]!)}${suave(pts)}`
  const crestas = nodos.map((p, i) => ({ p, i })).filter(({ i }) => i % 2 === 1)
  let luz = '', lee = ''
  for (const { p, i } of crestas) {
    const [a, b] = [nodos[i - 1]!, nodos[i + 1]!]
    const W = muestras(a, p, i - 1, paso), S = muestras(p, b, i, paso)
    const D = Math.max(34, (b[1] - p[1]) * 1.7 + 12), kx = D * (0.24 + ((i * 7) % 5) * 0.03)
    const E: P = [p[0] - kx, p[1] + D]
    const c1: P = [p[0] + D * 0.26, p[1] + D * 0.24], c2: P = [p[0] - kx * 0.1, p[1] + D * 0.72]
    const filo = `C${xy0(c1)} ${xy0(c2)} ${xy0(E)}`
    const fondo = W.map(([x, y], j) => {
      const u = j / (W.length - 1)
      return [x - kx * u, y + D * u ** 1.4] as P
    }).reverse()
    luz += `<path d="M${xy0(W[0]!)}${suave(W)}${filo}L${xy0(fondo[0]!)}${suave(fondo)}Z"/>`
    const pie: P = [b[0] + D * 0.15, p[1] + D * 1.25]
    lee += `<path d="M${xy0(p)}${suave(S)}Q${xy0([b[0] + D * 0.2, (b[1] + pie[1]) / 2])} ${xy0(pie)}Q${xy0([(pie[0] + E[0]) / 2, pie[1] + D * 0.1])} ${xy0(E)}C${xy0(c2)} ${xy0(c1)} ${xy0(p)}Z"/>`
  }
  return { H, cuerpo: compacto(`${borde}L1700 1010L-60 1010Z`), luz: apretar(luz), lee: apretar(lee), crestas: crestas.map(c => c.p) }
}

const CAMPOS = [campo(LEJANA, 24), campo(MEDIA, 22), campo(CERCANA, 20)]
const ESTILO = [
  { base: ['#4d2446', '#24112a'], luz: '#c8686a', lee: '#1d0c22', bruma: [600, 770] },
  { base: ['#44203a', '#1c0d1d'], luz: '#d77e62', lee: '#180915', bruma: [690, 920] },
  { base: ['#4e2830', '#170a10'], luz: '#e3955f', lee: '#16080e', bruma: [0, 0] },
]
const HZ = CAMPOS[0]!.H(364)
const CRESTAS = CAMPOS.flatMap((c, capa) => c.crestas.map(p => ({ p, capa })))

function mancha(rx: number, ry: number, k = 8, var0 = 0.72, var1 = 0.5) {
  const p = Array.from({ length: k }, (_, i) => {
    const a = (i / k) * Math.PI * 2, f = var0 + r() * var1
    return [Math.cos(a) * rx * f, Math.sin(a) * ry * f] as P
  })
  const m = (i: number): P => [(p[i % k]![0] + p[(i + 1) % k]![0]) / 2, (p[i % k]![1] + p[(i + 1) % k]![1]) / 2]
  let d = `M${xy(m(0))}`
  for (let i = 1; i <= k; i++) d += `Q${xy(p[i % k]!)} ${xy(m(i))}`
  return `${d}Z`
}

const ESTRELLAS = Array.from({ length: 34 }, (_, i) => {
  const x = i % 3 === 0 ? n(620, 1580) : n(0, 1600)
  const y = x > 120 && x < 640 ? n(10, 160) : n(10, 330)
  return { x, y, r: n(0.5, 1.6), c: i % 3, d: n(0, 9) }
})

const NUBES = Array.from({ length: 10 }, (_, i) => {
  const x0 = i < 6 ? n(-120, 760) : n(980, 1560), y = n(452, 572), w = n(160, 420), h = n(4, 11)
  const a = n(0.15, 0.35), b = n(0.55, 0.75)
  return `<path d="M${x0} ${y}C${f1(x0 + w * a)} ${f1(y - h * 1.2)} ${f1(x0 + w * (a + 0.12))} ${f1(y - h * 1.5)} ${f1(x0 + w * 0.5)} ${f1(y - h * 0.9)}C${f1(x0 + w * b)} ${f1(y - h * 1.4)} ${f1(x0 + w * 0.88)} ${f1(y - h * 0.7)} ${f1(x0 + w)} ${f1(y + n(-3, 3))}C${f1(x0 + w * 0.7)} ${f1(y + h * 0.45)} ${f1(x0 + w * 0.3)} ${f1(y + h * 0.3)} ${x0} ${y}Z"/>`
}).join('')

const PLUMA = 'M0 0C24-5 58-9 96-20C134-30 176-31 222-42C182-20 136-8 90-2C56 2 26 4 0 2Z'
const PLUMAS = [
  [1, 475, 0.9, true], [0, 1240, 0.75, true],
  [2, 260, 1.2, false], [1, 1335, 1, false], [1, 835, 0.8, false], [1, 1050, 0.7, false], [0, 640, 0.7, false], [0, 905, 0.65, false], [0, 1560, 0.7, false],
  [1, 475, 1.1, false], [2, 260, 0.85, false], [1, 1335, 0.8, false],
].map(([capa, x, e, base]) => {
  const cr = CAMPOS[capa as number]!.crestas.find(p => p[0] === x)!
  return { capa: capa as number, x: cr[0], y: cr[1], e: e as number, base: base as boolean, dur: n(3.2, 5.4), d: n(0, 6) }
})

const ONDAS = Array.from({ length: 16 }, (_, i) => {
  const x = i % 3 === 0 ? n(-40, 300) : i % 3 === 1 ? n(560, 1000) : n(1180, 1560)
  const L = n(50, 130), y0 = CAMPOS[2]!.H(x) + n(14, 110), b = n(5, 11)
  return `M${x} ${f1(y0)}q${f1(L * 0.45)} ${f1(-b)} ${f1(L)} ${f1(n(-3, 5))}`
}).join('')

const RACHAS = Array.from({ length: 12 }, (_, i) => {
  const x = i % 2 ? n(0, 380) : n(1150, 1520)
  const y = CAMPOS[2]!.H(x + 100) + n(6, 70)
  return { x, y: f1(y), l: n(140, 260), dur: n(2.6, 4.2), d: n(0, 5) }
})

const POZO: P = [1350, 778]
// La poza usa su propio azar; se saltan 140 valores para que las palmeras no cambien.
for (let i = 0; i < 140; i++) r()
const { r: rp, n: np } = azar(149)
const [f0, f1_, f2, bahia] = [np(0, 6), np(0, 6), np(0, 6), 2.2]
function orilla(rx: number, ry: number, k = 22) {
  const p = Array.from({ length: k }, (_, i): P => {
    const a = (i / k) * Math.PI * 2
    const f = 0.96 + 0.05 * Math.sin(2 * a + f0) + 0.05 * Math.sin(3 * a + f1_) + 0.03 * Math.sin(5 * a + f2) - 0.12 * Math.exp(-(((a - bahia) / 0.35) ** 2))
    return [Math.cos(a) * rx * f, Math.sin(a) * ry * f * (Math.sin(a) > 0 ? 1.1 : 0.9)]
  })
  const m = (i: number): P => [(p[i % k]![0] + p[(i + 1) % k]![0]) / 2, (p[i % k]![1] + p[(i + 1) % k]![1]) / 2]
  let d = `M${xy(m(0))}`
  for (let i = 1; i <= k; i++) d += `Q${xy(p[i % k]!)} ${xy(m(i))}`
  return `${d}Z`
}
const [RX, RY] = [116, 22]
const LECHO = orilla(RX, RY)
const AGUA = orilla(RX * 0.97, RY * 0.95)
const HUMEDO = orilla(RX * 1.1, RY * 1.14, 14)
// Barro cuarteado: panal irregular cuyas filas se abren hacia el frente.
const nudo = (() => {
  const m = new Map<string, P>()
  return (f: number, c: number): P => {
    const id = `${f},${c}`
    if (!m.has(id)) m.set(id, [(c - 9) * 14 * (0.86 + 0.045 * f) + np(-6, 6), -RY + (2 * RY * (f / 7) ** 1.25) + (((f + c) & 1) ? 1 : -1) * (0.7 + 0.22 * f) + np(-0.3, 0.3) * (2 + f)])
    return m.get(id)!
  }
})()
const GRIETAS = Array.from({ length: 7 }, (_, f) => {
  const fila = Array.from({ length: 19 }, (_, c) => ({ p: nudo(f, c), b: nudo(f + 1, c), baja: (f + c) % 2 === 1 && f < 6 && rp() < 0.8 }))
    .filter(({ p }) => Math.abs(p[0]) < 16 + RX * Math.sqrt(Math.max(0, 1 - (p[1] / RY) ** 2)))
  const q = (p: P) => `${Math.round(p[0])} ${f1(p[1])}`
  return `M${fila.map(({ p }) => q(p)).join('L')}${fila.map(({ p, b, baja }) => (baja ? `M${q(p)}L${q(b)}` : '')).join('')}`
}).join('')
const onda = (x: number, y: number, w: number, h: number) => `M${f1(x - w)} ${y}Q${x} ${f1(y - h)} ${f1(x + w)} ${y}Q${x} ${f1(y + h)} ${f1(x - w)} ${y}Z`
const BRILLO = Array.from({ length: 8 }, () => {
  const y = np(-15, 18)
  return onda(np(-80, 80), y, np(8, 26), np(0.5, 1.1))
}).join('')
const JUNCOS = [-112, -103, -94, 96, 106, -84, 88]
  .map((dx, i) => {
    const x = POZO[0] + dx, y = POZO[1] + RY * Math.sqrt(1 - Math.min(1, (dx / 114) ** 2)) * (i < 5 ? -1 : 1) + np(-1, 2)
    return Array.from({ length: 5 }, (_, j) => {
      const h = np(8, 20), lado = (j - 2) * 2.2 + np(-1.5, 1.5)
      return `M${f1(x + j * 2.4 - 5)} ${f1(y)}q${f1(lado * 0.3)} ${f1(-h * 0.6)} ${f1(lado * 1.6 + (i % 2 ? 3 : -3))} ${f1(-h)}`
    }).join('')
  })
  .join('')

type Palma = { x: number; h: number; lean: number; e: number; c: number; dur: number; d: number; k: number }
const PALMAS: Palma[] = [
  { x: 1300, h: 214, lean: 8, e: 0.9, c: 0.82, dur: 7.4, d: 0, k: 17 },
  { x: 1268, h: 150, lean: -42, e: 0.8, c: 0.74, dur: 6.6, d: 2.1, k: 15 },
  { x: 1348, h: 118, lean: 9, e: 0.7, c: 0.62, dur: 5.8, d: 3.7, k: 13 },
  { x: 1232, h: 16, lean: 2, e: 0.5, c: 0.42, dur: 5.2, d: 1.3, k: 9 },
]
const bez = (a: P, c: P, b: P, t: number): P => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]

function relativo(pts: P[]) {
  let [x0, y0] = [f1(pts[0]![0]), f1(pts[0]![1])]
  let d = `M${x0} ${y0}l`
  for (const [x, y] of pts.slice(1)) {
    const [x1, y1] = [f1(x), f1(y)]
    const dy = f1(y1 - y0)
    d += `${d.endsWith('l') ? '' : ' '}${f1(x1 - x0)}${dy < 0 ? '' : ' '}${dy}`
    ;[x0, y0] = [x1, y1]
  }
  return `${d}Z`
}

function fronda(base: P, a: number, L: number, caida: number) {
  const rad = (a * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad)
  const tip: P = [base[0] + c * L, base[1] + s * L * 0.8 + caida]
  const ct: P = [base[0] + c * L * 0.55, base[1] + s * L * 0.66 - L * 0.18 * Math.abs(c)]
  const W = L * 0.15, M = 30
  const sup: P[] = [], inf: P[] = []
  for (let j = 0; j <= M; j++) {
    const t = j / M
    const [x, y] = bez(base, ct, tip, t)
    const [xa, ya] = bez(base, ct, tip, Math.min(1, t + 0.02))
    const [xb, yb] = bez(base, ct, tip, Math.max(0, t - 0.02))
    const ll = Math.hypot(xa - xb, ya - yb), tx = (xa - xb) / ll, ty = (ya - yb) / ll
    let [nx, ny] = [-ty, tx]
    if (ny > 0) [nx, ny] = [-nx, -ny]
    const u = Math.max(0, (t - 0.14) / 0.86)
    const w = W * (0.08 + 0.92 * Math.sin(Math.PI * u ** 0.85) ** 0.7)
    const punta = j % 2 === 1 && t > 0.14
    const fs = punta ? 0.45 * n(0.6, 1.2) : 0.06, fi = punta ? 1.3 * n(0.6, 1.2) : 0.08, av = punta ? w * 1.3 : 0
    sup.push([x + nx * w * fs + tx * av, y + ny * w * fs + ty * av])
    inf.push([x - nx * w * fi + tx * av, y - ny * w * fi + ty * av])
  }
  return `<path d="${relativo([...sup, ...inf.reverse()])}"/>`
}

function palma(p: Palma) {
  const raiz: P = [p.x, CAMPOS[2]!.H(p.x) + 3]
  const cima: P = [p.x + p.lean, raiz[1] - p.h]
  const ctl: P = [p.x + p.lean * 0.65, raiz[1] - p.h * 0.5]
  const K = 16
  const izq: P[] = [], der: P[] = []
  const ancho = (t: number) => (4.3 - 0.5 * t + (t < 0.06 ? (0.06 - t) * 40 : 0)) * p.e
  for (let j = 0; j <= K; j++) {
    const t = j / K
    const [x, y] = bez(raiz, ctl, cima, t)
    const [x2, y2] = bez(raiz, ctl, cima, Math.min(1, t + 0.01))
    const [x1, y1] = bez(raiz, ctl, cima, Math.max(0, t - 0.01))
    const L = Math.hypot(x2 - x1, y2 - y1)
    const nx = -(y2 - y1) / L, ny = (x2 - x1) / L
    const w = ancho(t)
    izq.push([x - nx * w, y - ny * w])
    der.push([x + nx * w, y + ny * w])
  }
  const tronco = `M${izq.map(xy).join('L')}L${der.reverse().map(xy).join('L')}Z`
  const N = Math.max(2, Math.round(p.h / 9))
  const anillos = Array.from({ length: N }, (_, j) => {
    const t = 0.05 + ((j + n(0.1, 0.9)) / N) * 0.9
    const [x, y] = bez(raiz, ctl, cima, t)
    const w = ancho(t)
    return `M${f1(x - w)} ${f1(y)}q${f1(w)} ${f1(-n(1.4, 2.8))} ${f1(w * 2)} ${f1(n(-0.8, 0.8))}`
  }).join('')
  const hojas = Array.from({ length: p.k }, (_, i) => {
    const v = (i / (p.k - 1)) * 2 - 1
    const a = -90 + 86 * Math.sign(v) * Math.abs(v) ** 0.95 + n(-6, 6)
    const L = n(46, 66) * p.c, ca = Math.abs(Math.cos((a * Math.PI) / 180))
    return fronda(cima, a, L, L * (0.14 + 0.8 * ca ** 1.3) * n(0.8, 1.2))
  }).join('')
  const falda = [n(14, 40), n(140, 166), n(60, 120)]
    .map(a => fronda([cima[0], cima[1] + 3 * p.e], a, n(30, 42) * p.c, 6 * p.c))
    .join('')
  const monticulo = `M${f1(raiz[0] - 20 * p.e)} ${f1(raiz[1] + 2)}Q${f1(raiz[0])} ${f1(raiz[1] - 6 * p.e)} ${f1(raiz[0] + 22 * p.e)} ${f1(raiz[1] + 2)}Z`
  return { tronco, anillos, hojas, falda, cima, monticulo }
}
const COPAS = PALMAS.map(palma)
// Palmeras y farol vueltos hacia abajo desde la orilla del fondo, acortados para que quepan en la poza.
const Y_ESPEJO = 755
const K_ESPEJO = 0.2
const REFLEJO = `<g transform="matrix(1 0 0 -${K_ESPEJO} 0 ${Y_ESPEJO * (1 + K_ESPEJO)})">${[0, 1, 2].map(i => `<use href="#t${i}"/><use href="#h${i}"/>`).join('')}<path d="M1383 758V726H1395V738H1391V729H1385V758Z"/></g>`

function contorno(alto: number, frente: number, seg: [number, number], hinchado: [number, number]) {
  const pts: P[] = []
  for (let x = 1160; x > frente + 100; x -= n(seg[0], seg[1])) pts.push([x, -alto + n(-22, 22) + (x - frente) * 0.05 - 80 * Math.exp(-(((x - frente - 230) / 140) ** 2)) - 26 * Math.sin(x / 150 + alto)])
  for (let u = 0; u < 0.97; u += n(0.11, 0.17)) pts.push([frente + 100 - 130 * Math.sin(Math.PI * u * 0.72) - 40 * u * u, -alto - 30 + (alto + 54) * u])
  pts.push([frente - 40, 40])
  let d = `M1160 40L${xy(pts[0]!)}`
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!]
    const rr = f1(Math.hypot(b[0] - a[0], b[1] - a[1]) * n(hinchado[0], hinchado[1]))
    d += `A${rr} ${rr} 0 0 0 ${xy(b)}`
  }
  return `${d}Z`
}
const FAROL = xy([1384, CAMPOS[2]!.H(1384) + 6])
const HABOOB = {
  fondo: contorno(440, 70, [70, 180], [0.55, 0.75]),
  cuerpo: contorno(390, 0, [40, 150], [0.52, 0.72]),
  medio: contorno(300, 30, [34, 120], [0.52, 0.7]),
  base: contorno(190, 50, [36, 70], [0.52, 0.66]),
  falda: `M-250 44C-200 30-130 0-60-30C-20-60 10-80 40-90L60 44Z`,
}

// Medio grado de cielo con algo de licencia: el disco es chico y casi plano; el tamaño aparente lo da el resplandor.
const R_SOL = 27
const limbo = (fuera: number, dentro: number) => {
  const ext: P[] = [], int: P[] = []
  for (let j = 0; j <= 28; j++) {
    const a = Math.PI * (1.06 + (0.88 * j) / 28), k = Math.max(0, -Math.sin(a)) ** 3
    ext.push([Math.cos(a) * (R_SOL - 0.4 + fuera * k), Math.sin(a) * (R_SOL - 0.4 + fuera * k)])
    int.push([Math.cos(a) * (R_SOL - 0.4 - dentro * k), Math.sin(a) * (R_SOL - 0.4 - dentro * k)])
  }
  return `M${ext.map(xy).join('L')}L${int.reverse().map(xy).join('L')}Z`
}
const DESTELLO = limbo(1.8, 2.6)
const AURA_VERDE = limbo(5, 5)

const BANDADA = [[0, 0, 1], [24, 12, 0.85], [46, 22, 0.75], [20, -14, 0.9], [44, -24, 0.7], [72, 30, 0.65], [66, -6, 0.6]].map(([x, y, e], i) => ({ x: x!, y: y!, e: e!, d: i * 0.07 }))

const CAMELLO = {
  cuerpo: 'M-7.6-16.4C-7-18.2-5.6-18.6-4.2-19.6C-2.6-23 1.6-23.4 3.4-20.4C4.4-19.2 5.6-19.4 6.6-18.8C8.6-17.6 9.6-14.6 11.4-14.4C12.8-14.3 13.4-17.6 14.8-18.3C15.6-18.7 17.2-18.2 18.4-17.6C19.3-17.2 19.8-16.6 19.4-16.1C18.8-15.6 17.2-15.7 16.2-15.5C14.8-15.2 13.6-13.2 12.4-12.2C10.8-11 8.4-11.6 6.8-10.6C6-10 5-9.4 4-9.8C1.5-10.6-2.5-10.6-4.8-10.8C-6.6-11-8.2-12.4-8.3-14.2C-8.3-15.2-8-16-7.6-16.4ZM-7.9-16C-8.6-14-8.6-11.8-8.4-10.4L-8.9-9.4L-8-9.6C-7.9-11.8-7.8-14-7.4-15.8Z',
  mano: 'M-.9-12.5H.8C.9-9.5.6-7.5.62-6.2C.8-5.6.75-5 .48-4.5L.36-1.3C.5-.6 1.2-.3 1.5 0H-1C-.7-.4-.48-.8-.46-1.3L-.5-4.5C-.72-5-.75-5.6-.6-6.2C-.75-8-1.1-10-.9-12.5Z',
  pata: 'M-1.8-13H1.4C1.3-10 .9-8.2.55-6.4L.42-1.3C.56-.6 1.2-.3 1.5 0H-1C-.7-.4-.5-.8-.48-1.3L-.62-4.4C-1.1-4.9-1.15-5.8-1-6.6C-1.5-8.8-2-10.6-1.8-13Z',
  jinete: 'M-2.2-21.6C-1.8-23.4-1.6-25.4-1-27.2C-.7-27.9-.3-28.2 0-28.3C-.5-28.8-.5-30.4.6-30.7C1.6-30.9 2-30 1.9-29.2C1.9-28.8 1.7-28.5 1.5-28.3C1.9-27.9 2.2-27.2 2.3-26.5C2.8-25.6 3.4-25 3.6-24.6C3.4-24.3 2.9-24.4 2.5-24.3C2.4-24 2.5-23.6 2.8-23.5C3.3-23.4 3.8-23.3 4-23C4.3-22.2 4.5-21 4.6-20L4.9-19.7L4.2-19.6C3.9-20.8 3.4-21.9 3-22.4C2-22.6 0-22.4-1-22C-1.6-21.7-2-21.5-2.2-21.6ZM3.5-24.8Q11-19.6 18.6-17L18.5-16.6Q11-19.1 3.4-24.4Z',
  carga: 'M-7-17.6C-7.6-20.4-5.2-21.8-2.4-21.4L-1.9-19.4C-2.8-17.4-5.4-16.8-7-17.6ZM-5.4-17.4C-5.8-15.6-5.6-14-5-13.2C-4.2-13.6-3.8-15.4-4-17.6Z',
}
const PASO_CAMELLO = 23
const CARAVANA = [
  { x: 380, e: 0.9, d: 0, carga: false },
  { x: 349, e: 0.86, d: 0.37, carga: true },
  { x: 318, e: 0.92, d: 0.81, carga: false },
  { x: 286, e: 0.84, d: 0.19, carga: true },
].map(k => {
  const H = (x: number) => CAMPOS[0]!.H(x) + 0.8
  const giro = (Math.atan2(H(k.x + 8) - H(k.x - 8), 16) * 180) / Math.PI
  return { ...k, y: H(k.x), giro, dy: H(k.x + PASO_CAMELLO) - H(k.x) }
})
const SUBE_CARAVANA = CARAVANA.reduce((a, k) => a + k.dy, 0) / CARAVANA.length

const ZIGZAG = (y: number, dir: number) => {
  let d = `M20 ${y}`
  for (let x = 20; x < 228; x += 10) d += `L${x + 5} ${y - 6 * dir}L${x + 10} ${y}`
  return d
}
const FLECOS = Array.from({ length: 30 }, (_, i) => `M${21 + i * 7} 109v${n(6, 11)}`).join('')
const ESQUINA = esquina('ind', 158)
const K_VIENTO = 2.4

const t9 = (c: number) => c / 0.9
const solEn = (c: number): P => [320 + 44 * t9(c), 330 + (HZ - 330) * t9(c)]
const rojo = (c: number) => Math.min(1, t9(c))
const angulo = (c: number) => 2 + 24 * Math.max(0, 1 - t9(c))
// Cerca del horizonte la refracción achata el disco.
const achate = (c: number) => +(1 - 0.12 * Math.max(0, (t9(c) - 0.72) / 0.28) ** 1.5).toFixed(3)
const luzDe = (c: number) => 1 - 0.8 * Math.min(1, t9(c))
const estrellasDe = (c: number) => Math.min(1, Math.max(0, (c - 0.3) / 0.6))
const pozoDe = (l: number) => 1 - 0.84 * l
const verdeDe = (l: number) => Math.max(0, 1 - 1.1 * l)

const U = 3.2
const UA = 2.3
const REPOSO: P = [1196, 788]
// La luz difumina el filo de la duna media: el suelo que se ve queda hasta 14 px bajo H en la ladera.
const H1 = (x: number): P => [x, f1(CAMPOS[1]!.H(x) + 5 + 9 * Math.min(1, Math.max(0, (1300 - x) / 45)))]
const LADERA: P[] = [[1198, 775], [1205, 762], [1213, 750], [1229, 728], H1(1250), H1(1270), H1(1290), H1(1308)]
const CRESTA = H1(1324)
type Paso = [number, number, number?, number?]
// Nodos [fracción, x, y, mira]; la mirada sigue al próximo tramo salvo en las pausas que la fijan.
function bucle(pasos: Paso[], vel: number) {
  const nodos: [number, number, number, number][] = []
  let t = 0
  pasos.forEach(([x, y, pausa = 0, mira = 0], i) => {
    if (i) t += Math.hypot(x - pasos[i - 1]![0], y - pasos[i - 1]![1]) / vel
    nodos.push([t, x, y, mira])
    if (pausa) nodos.push([(t += pausa), x, y, 0])
  })
  nodos.forEach((m, i) => {
    const sig = nodos.slice(i + 1).find(q => q[1] !== m[1])
    if (!m[3]) m[3] = sig ? Math.sign(sig[1] - m[1]) : -1
  })
  return { dur: +t.toFixed(2), nodos: nodos.map(([s, x, y, m]) => [+(s / t).toFixed(4), x, y, m] as [number, number, number, number]) }
}
const PASO = 34
const CAMINO = bucle([[...REPOSO, 0.8, -1], ...LADERA, [...CRESTA, 2, -1], ...[...LADERA].reverse(), [...REPOSO, 1.4, 1], [...REPOSO, 0.5, -1]], PASO)
const D_TAREA = CAMINO.dur
const TAREA = recorrido('kt', CAMINO.nodos, D_TAREA)

const largo = (pts: P[]) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]), 0)
// paseo() de clawd.ts por varios tramos: sigue el terreno en vez de cruzar el aire.
function ruta(nombre: string, pts: P[], desdeMs: number, ahoraMs: number, retardo = 0, ojos = false, vel = VELOCIDAD) {
  const total = largo(pts)
  const dur = Math.max(0.3, total / vel)
  const t = transcurrido(desdeMs, ahoraMs) / 1000 - retardo
  const vivo = total >= 1 && enCurso(desdeMs, ahoraMs, (dur + retardo) * 1000)
  let acc = 0
  const pct_ = pts.map((p, i) => +(((acc += i ? Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]) : 0) / total) * 100).toFixed(1))
  const anim = (n: string, pasos = '') => `.${n}{animation:${n} ${dur.toFixed(2)}s ${pasos || 'linear'} ${(-t).toFixed(3)}s 1 both}`
  const css = vivo
    ? anim(nombre) + `@keyframes ${nombre}{${pts.map((p, i) => `${pct_[i]}%{transform:translate(${f1(p[0])}px,${f1(p[1])}px)}`).join('')}}` +
      (ojos ? anim(`${nombre}o`, 'steps(1)') + `@keyframes ${nombre}o{${pts.slice(1).map((p, i) => `${pct_[i]}%{transform:translateX(${Math.sign(p[0] - pts[i]![0]) || 1}px)}`).join('')}}` : '')
    : ''
  return { vivo, css, restante: Math.max(0, dur - t) }
}
// Raíces de las palmeras: con los pies más abajo Clawd va delante; en la duna, detrás. La copia delantera se funde al cruzar.
const RAIZ_Y = 754
function delante(nombre: string, puntos: [number, number][], dur: number, retraso: string, vueltas: string) {
  const e = 0.12 / dur
  const pc = (v: number) => +(Math.min(1, Math.max(0, v)) * 100).toFixed(2)
  const kf = [`0%{opacity:${+(puntos[0]![1] > RAIZ_Y)}}`]
  puntos.slice(1).forEach(([t, y], i) => {
    const [t0, y0] = puntos[i]!
    if (y0 > RAIZ_Y === y > RAIZ_Y) return
    const tc = t0 + ((t - t0) * (y0 - RAIZ_Y)) / (y0 - y)
    kf.push(`${pc(tc - e)}%{opacity:${+(y0 > RAIZ_Y)}}`, `${pc(tc + e)}%{opacity:${+(y > RAIZ_Y)}}`)
  })
  if (kf.length === 1) return `.${nombre}{opacity:${+(puntos[0]![1] > RAIZ_Y)}}`
  kf.push(`100%{opacity:${+(puntos.at(-1)![1] > RAIZ_Y)}}`)
  return `.${nombre}{animation:${nombre} ${dur}s linear ${retraso} ${vueltas}}@keyframes ${nombre}{${kf.join('')}}`
}
function vueltaDe(f: number): P[] {
  const k = CAMINO.nodos.findIndex(q => q[0] > f)
  const pos = (q: (typeof CAMINO.nodos)[number]): P => [q[1], q[2]]
  const sin = (pts: P[]) => pts.filter((p, i) => !i || p[0] !== pts[i - 1]![0] || p[1] !== pts[i - 1]![1])
  const aqui = TAREA.lugar(f)
  if (k < 0) return [aqui, REPOSO]
  const ade = sin([aqui, ...CAMINO.nodos.slice(k).map(pos)])
  const atr = sin([aqui, ...CAMINO.nodos.slice(0, k).reverse().map(pos)])
  return largo(ade) <= largo(atr) ? ade : atr
}

const SALIDA = 1690
const BROTE = '<ellipse cx="-8" cy="10.4" rx="5.4" ry="1.2" fill="#5c3226"/>'
const HOJAS = '<path d="M-8 10.4Q-8.4 5-14.4 3.4M-8 10.4Q-8.6 3-11.4-.6M-8 10.4Q-7.6 2.4-5.4-.8M-8 10.4Q-7 5.6-1.8 4.2M-8 10.4Q-11 8-15 8.4" fill="none" stroke="#8fa04e" stroke-width="1.3" stroke-linecap="round"/><path d="M-8 10.4Q-8.2 5-8.2 .4" stroke="#66703e" stroke-width="1.2" stroke-linecap="round"/>'
const MESA = '<path d="M-14.4 7V10.8H-13V7ZM-5.4 7V10.8H-4V7Z" fill="#5a2e22"/><ellipse cx="-9.2" cy="6.8" rx="7.4" ry="1.6" fill="#a8663a"/><ellipse cx="-9.2" cy="6.4" rx="7.4" ry="1.5" fill="#d9a04f"/><path d="M-13.4 3.8H-10.8L-11.2 6.6H-13ZM-7.6 3.8H-5L-5.4 6.6H-7.2Z" fill="#cfe3d6" fill-opacity=".85"/><path d="M-13.2 5H-11L-11.2 6.6H-13ZM-7.4 5H-5.2L-5.4 6.6H-7.2Z" fill="#c9722c"/>'
const TAREAS: Tarea[] = [
  {
    sitio: [1300, 838],
    ciclo: 5,
    cabeza: [16.5, -11],
    carga: BROTE + HOJAS,
    faena: `<ellipse class="wb yb0" opacity="0" cx="-8" cy="10.6" rx="7.4" ry="1.7" fill="#8e4a55"/>${BROTE}<g class="wa yb0">${HOJAS}</g>`,
    mano: '<g class="wc yb0"><g id="yt0"><path d="M-2.6 1.6C-4.8 2.6-5 7.6-2.4 9.4H2C4.6 7.6 4.4 2.6 2.2 1.6L2.6-1H-3Z" fill="#c9743f"/><path d="M.6 9.4H2C4.6 7.6 4.4 2.6 2.2 1.6L2.6-1H1.2C2 3 2.2 6.4 .6 9.4Z" fill="#8a4426"/><path d="M-3.4-1.6H3V-.4H-3.4ZM-4.3 4.4H3.9V5.4H-4.3Z" fill="#eab16a"/></g></g>',
    efecto: '<path class="wd yb0" transform="scale(1 0)" d="M-7.6-4H-6.6V8H-7.6Z" fill="#cfe0ec" fill-opacity=".9"/>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,74%,100%{transform:none}24%,58%{transform:translateX(-1.4px)rotate(-7deg)}84%{transform:translateY(-2px)}92%{transform:scale(1.04,.92)}}.wc{animation-name:wc;transform-origin:0 4px}@keyframes wc{0%,8%,74%,100%{transform:none}24%{transform:translate(-1.6px,-5px)rotate(-82deg)}40%,58%{transform:translate(-1.6px,-5px)rotate(-104deg)}}.wd{animation-name:wd;transform-origin:-7.1px -4px}@keyframes wd{0%,24%{transform:scale(1,0)}30%,56%{transform:none}61%{transform:translateY(12px)scale(1,0)}62%,100%{transform:scale(1,0)}}.wb{animation-name:wb;transform-origin:-8px 10.6px}@keyframes wb{0%,28%{opacity:0;transform:scale(.5)}56%{opacity:.8;transform:none}76%{opacity:.6;transform:none}100%{opacity:0;transform:none}}.wa{animation-name:wa;transform-origin:-8px 10.4px}@keyframes wa{0%,100%{transform:scale(1,.84)}34%{transform:scale(1.04,.8)}62%{transform:scale(1.02,1.08)}80%{transform:none}}',
  },
  {
    sitio: [1410, 872],
    ciclo: 3.2,
    faena: '<path d="M-27 10.8C-24.6 7.2-21.8 5-19.6 5.4C-17.6 5.2-15.2 7.8-14 10.8C-17 11.8-23.6 11.8-27 10.8Z" fill="#b3704a"/><path d="M-27 10.8C-22 9.8-19.8 8.4-19.6 5.4C-17.6 5.2-15.2 7.8-14 10.8C-17 11.8-23.6 11.8-27 10.8Z" fill="#6e3a34"/><path d="M-12.6 10.6C-12.6 9-3 9-3 10.6C-3 12.6-12.6 12.6-12.6 10.6Z" fill="#050104"/><path d="M-10.8 10.8L-9.8 5.4L-11 3.8L-7.4 2.4L-7 4.4C-4.4 5.8-4 8.6-5 11.2Z" fill="#c9743f"/><path d="M-7 4.4C-4.4 5.8-4 8.6-5 11.2H-7.4C-6.4 8.8-6.4 6.6-7.8 4.6Z" fill="#8a4426"/><path d="M-10.2 7.4L-5 6.2L-4.8 7.2L-10.4 8.5Z" fill="#eab16a"/>',
    mano: '<g class="we yb1"><g id="yt1"><path d="M5-1.4L5.8-.5L-3.6 7.8L-4.4 6.9Z" fill="#b98a55"/><path d="M3.8-2.4L6.2 .2L6.9-.5L4.5-3Z" fill="#8a5f38"/><path d="M-3 5.8L-6 6.6L-10 9.8C-9.6 10.8-8.2 11.4-6.8 11.2L-3.4 9L-2.2 6.9Z" fill="#d6cfd6"/><path d="M-10 9.8C-9.6 10.8-8.2 11.4-6.8 11.2L-3.4 9L-6 9.6Z" fill="#8d8290"/></g></g>',
    efecto: '<path class="wf yb1" opacity="0" d="M-10.4 8.8C-10.2 6.6-8.4 5.4-6.8 6C-5.2 5.6-4 7-4.4 8.4C-5.8 10-8.8 10.2-10.4 8.8Z" fill="#d08a5a"/>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,8%,92%,100%{transform:none}22%,32%{transform:translateX(-1.6px)rotate(-6deg)}50%,58%{transform:rotate(7deg)}72%{transform:none}}.we{animation-name:we;transform-origin:2px 4px}@keyframes we{0%,8%,92%,100%{transform:none}22%,32%{transform:translate(-1px,.6px)rotate(-5deg)}50%{transform:rotate(44deg)}58%{transform:rotate(34deg)}74%{transform:none}}.wf{animation-name:wf}@keyframes wf{0%,31%{opacity:0;transform:translate(-2px,1px)}33%{opacity:1;transform:translate(-2px,0)}50%{opacity:1;transform:translate(1px,-9px)}60%{opacity:1;transform:translate(-7px,-11px)}72%{opacity:1;transform:translate(-12px,-3px)}75%,100%{opacity:0;transform:translate(-12px,-2px)}}',
  },
  {
    sitio: [1534, 842],
    ciclo: 4.6,
    cabeza: [17.7, -10.8],
    carga: MESA,
    faena: MESA,
    mano: '<g class="wg yb2"><g id="yt2"><path d="M-3.6 3.4C-4.4 7-2.4 8.8 .2 8.8C2.8 8.8 4.8 7 4 3.4Z" fill="#e7b45c"/><path d="M1 8.8C3.2 8.6 4.6 6.8 4 3.4H1.8C2.6 5.6 2.2 7.6 1 8.8Z" fill="#a8762c"/><path d="M-3 3.4C-2.4 1.4 2.8 1.4 3.4 3.4ZM-.4 .4H.8V2H-.4Z" fill="#f4d18a"/><path d="M-3.6 7L-7 3.4L-6 2.8L-3.6 5Z" fill="#e7b45c"/><path d="M4 4Q7.4 4.2 4 7.6" fill="none" stroke="#e7b45c" stroke-width=".8"/></g></g>',
    efecto: '<path class="wh yb2" transform="scale(1 0)" d="M-12.6-5.4H-11.7V5H-12.6Z" fill="#e08a3a"/><path class="wi yb2" opacity="0" d="M-12 2.6C-13.6 .6-10.8-.4-12.2-2.6M-6.4 2.6C-8 .6-5.2-.4-6.6-2.6" fill="none" stroke="#f6e6dc" stroke-width=".7" stroke-linecap="round"/>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,8%,76%,100%{transform:none}26%,58%{transform:translate(-1.6px,-1.6px)rotate(-5deg)}86%{transform:scale(1.04,.9)}}.wg{animation-name:wg;transform-origin:0 6px}@keyframes wg{0%,8%,76%,100%{transform:none}26%,58%{transform:translate(-1.9px,-13px)rotate(-30deg)}}.wh{animation-name:wh;transform-origin:-12.1px -5.4px}@keyframes wh{0%,26%{transform:scale(1,0)}32%,55%{transform:none}60%{transform:translateY(10.4px)scale(1,0)}61%,100%{transform:scale(1,0)}}.wi{animation-name:wi}@keyframes wi{0%,100%{opacity:.25;transform:translateY(-2px)}10%,40%{opacity:0;transform:translateY(-3px)}41%{opacity:0;transform:none}66%{opacity:.8;transform:translateY(-.6px)}}',
  },
]
const CSS_TROPIEZO =
  `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:rotate(14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}20%{transform:translate(16px,0) rotate(82deg)}62%{transform:translate(16px,0) rotate(82deg);animation-timing-function:ease-out}76%{transform:translate(6px,-8px) rotate(18deg)}88%,100%{transform:none}}` +
  `.kxp{opacity:0;animation:kxp 1.4s ease-out 1 both}@keyframes kxp{0%{opacity:0;transform:scale(.3)}12%{opacity:.9}100%{opacity:0;transform:translate(var(--x),-14px) scale(1.4)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const salto = ev === 'cometa' || ev === 'envio' ? retrasoEvento(s, ahoraMs)() : ''
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const polvo = [34, 24, 40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp" style="--x:${6 + i * 5}px;animation-delay:${retrasoEvento(s, ahoraMs)(0.42 + i * 0.06)}" rx="${7 + i * 2}" ry="${4 + i}" fill="#c98a5e"/></g>`).join('')
      return `<g class="kxr" ${retEv}>${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  let atras = ''
  const tarea = enTarea(s)
  const pasosVuelta = !tarea && s.tareaMs > 0 ? vueltaDe(faseAlParar(s, D_TAREA)) : []
  const vuelta = pasosVuelta.length ? ruta('kv', pasosVuelta, s.tareaMs, ahoraMs, 0, true, PASO) : null
  if (tarea) {
    reglas.push(TAREA.css, CSS_RESPIRA, `.kt,.kto,.ktq,.ktm{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    reglas.push(delante('kd', CAMINO.nodos.map(q => [q[0], q[2]]), D_TAREA, retrasoTarea(s, ahoraMs), 'infinite'))
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    atras = `<g transform="translate(${REPOSO[0]} ${REPOSO[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g>`
    principal = `<g class="kd">${atras}</g>`
  } else if (vuelta?.vivo) {
    const total = largo(pasosVuelta)
    let acc = 0
    const fr = pasosVuelta.map((p, i): [number, number] => [(acc += i ? Math.hypot(p[0] - pasosVuelta[i - 1]![0], p[1] - pasosVuelta[i - 1]![1]) : 0) / total, p[1]])
    reglas.push(vuelta.css, delante('kd', fr, +Math.max(0.3, total / PASO).toFixed(2), `${(-transcurrido(s.tareaMs, ahoraMs) / 1000).toFixed(3)}s`, '1 both'))
    atras = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante }).replace('<use href="#ko"/>', '<g class="kvo"><use href="#ko"/></g>')))}`, 'kv')
    principal = `<g class="kd">${atras}</g>`
  } else {
    const mira = -1
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${mira}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? `<g transform="translate(-6 -6)"><path d="M0 0h7v3H5v1H4V3H0z" fill="#f3e4d6" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#4a2232"/></g>` : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }

  return { atras, principal, ayudantes: cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, salto) }
}

export function ocaso(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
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
  const l = unidad(s.limite, 0)
  const lA = unidad(antesL, 0)
  const mueveL = l !== lA

  const [sx, sy] = solEn(c)
  const rj = rojo(c)
  if (mueveC) {
    const [ax, ay] = solEn(cA)
    reglas.push(
      pasoC('xso', `transform:translate(${f1(ax)}px,${f1(ay)}px)`),
      pasoC('xrj', `opacity:${rojo(cA).toFixed(3)}`),
      pasoC('xor', `opacity:${(1 - rojo(cA)).toFixed(3)}`),
      pasoC('xlu', `opacity:${luzDe(cA).toFixed(3)}`),
      pasoC('xsa', `transform:scale(1,${achate(Math.min(1, cA))})`),
    )
  }
  const posSol = `style="transform:translate(${f1(sx)}px,${f1(sy)}px)"`

  const NE = ESTRELLAS.length
  const es = unionItems(NE, estrellasDe(c), estrellasDe(cA), mueveC)
  if (es.total > es.desde) reglas.push(es.sale ? pasoC('sfo', 'opacity:1') : pasoC('sfi', 'opacity:0'))
  const estrellas = ESTRELLAS.slice(0, es.total)
    .map((e, i) => {
      const html = `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase([5, 7, 9][e.c]!, 1, e.d)}"/>`
      return i < es.desde ? html : es.sale ? `<g class="sfo" opacity="0">${html}</g>` : `<g class="sfi">${html}</g>`
    })
    .join('')

  const th = angulo(c)
  const sombras = ['', '', '']
  CRESTAS.forEach((k, i) => {
    if (mueveC) reglas.push(pasoC(`xh${i}`, `transform:rotate(${angulo(cA).toFixed(2)}deg)`))
    const sombra = `<path class="xh${i}" style="transform:rotate(${th.toFixed(2)}deg)" d="M0 0C500 6 1100 30 1900 64V1400H1300Z"/>`
    sombras[k.capa] += `<g transform="translate(${xy(k.p)})">${sombra}</g>`
  })

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  const plumas = ['', '', '']
  const plumasExtra = ['', '', '']
  PLUMAS.forEach(p => {
    const html = `<g transform="translate(${p.x} ${p.y - 1})"><g class="pm" style="${fase(p.dur, K_VIENTO, p.d)}"><path d="${PLUMA}" transform="scale(${p.e})" fill="url(#pm)" filter="url(#fp)"/></g></g>`
    if (p.base) plumas[p.capa] += html
    else if (extras) plumasExtra[p.capa] += html
  })
  const rachas = extras
    ? conFundido(RACHAS.map(a => `<g transform="translate(${a.x} ${a.y})"><g class="ra" style="${fase(a.dur, K_VIENTO, a.d)}"><path d="M0 0C${f1(a.l * 0.3)}-3 ${f1(a.l * 0.7)}-5 ${a.l}-2" stroke="url(#rg)" stroke-width="2.2" fill="none" stroke-linecap="round"/></g></g>`).join(''))
    : ''
  const velo = (espera: boolean, calma: boolean) => [espera ? 0 : 1, espera ? 0 : calma ? 0.3 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xw${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (!html || (veloAhora[i] === 1 && veloAntes[i] === 1) ? html : `<g class="xw${i}" opacity="${veloAhora[i]}">${html}</g>`)

  const capas = CAMPOS.map((k, i) => {
    const [z0, z1] = ESTILO[i]!.bruma as [number, number]
    const bruma = z1 > z0 ? `<rect y="${z0}" width="1600" height="${z1 - z0}" fill="url(#z${i})"/>` : ''
    return `<use href="#d${i}" fill="url(#b${i})"/><g clip-path="url(#m${i})"><g class="xlu" opacity="${luzDe(c).toFixed(3)}"><g fill="url(#l${i})" filter="url(#fl)"><use href="#u${i}"/></g>${i === 2 ? `<path d="${ONDAS}" stroke="#ffc794" stroke-opacity=".16" stroke-width="1.2" fill="none"/>` : ''}</g><g fill="url(#e${i})" filter="url(#fe)">${k.lee}</g><g fill="url(#so)" opacity=".62" filter="url(#fs)">${sombras[i]}</g>${bruma}</g>${ev === 'compacta' ? `<g clip-path="url(#m${i})" fill="url(#wl)" opacity="${[0.45, 0.6, 0.68][i]}"><g class="lv" style="animation-delay:${retraso(i * 0.3)}"><use href="#u${i}" filter="url(#fl)"/></g></g>` : ''}${conVelo(1, plumas[i]!)}${conVelo(0, plumasExtra[i] ? conFundido(plumasExtra[i]!) : '')}`
  })

  const [pz, pzA] = [pozoDe(l), pozoDe(lA)]
  const ve = verdeDe(l)
  if (mueveL) reglas.push(pasoL('xpo', `transform:scale(${pzA.toFixed(4)})`), muestreada(s.limiteMs, ahoraMs)('xpi', p => `transform:scale(${(1 / mezcla(pzA, pz, p)).toFixed(4)})`), pasoL('xve', `opacity:${verdeDe(lA).toFixed(3)}`))
  const penumbra = (v: number) => (0.62 * (1 - luzDe(v))).toFixed(3)
  const pn = penumbra(c)
  if (mueveC) reglas.push(pasoC('xpn', `opacity:${penumbra(cA)}`))
  const palmas = PALMAS.map((p, i) => {
    const k = COPAS[i]!
    return `<path d="${k.monticulo}" fill="#2a1418"/><use href="#t${i}" fill="url(#tr)"/><path d="${k.anillos}" stroke="#120808" stroke-opacity=".3" stroke-width="1" fill="none"/><use class="xpn" href="#t${i}" fill="#140a10" opacity="${pn}"/><g class="sw" style="transform-origin:${f1(k.cima[0])}px ${f1(k.cima[1])}px;${fase(p.dur * 2, K_VIENTO, p.d, 2)}"><g fill="url(#sd${i})"><use href="#f${i}"/><use href="#h${i}"/></g><g class="xve" opacity="${ve.toFixed(3)}"><use href="#h${i}" fill="url(#vd${i})"/></g><g class="xpn" fill="#140a10" opacity="${pn}"><use href="#f${i}"/><use href="#h${i}"/></g></g>`
  }).join('')
  const agua =
    `<g clip-path="url(#qa)"><g class="xpi" style="transform:scale(${(1 / pz).toFixed(4)})"><rect x="-120" y="-24" width="240" height="50" fill="url(#ag)"/><rect class="xrj" x="-120" y="-24" width="240" height="50" fill="url(#agb)" opacity="${rj.toFixed(3)}"/>` +
    `<g transform="translate(${-POZO[0]} ${-POZO[1]})" fill="#1c0c1c" opacity=".62" filter="url(#fq)">${REFLEJO}</g><g class="bri" style="${fase(6, 1, 0, 2)}"><path d="${BRILLO}" fill="#ffc79a" opacity=".42"/></g></g></g>`
  const oasis = `<g clip-path="url(#m2)"><ellipse cx="1330" cy="758" rx="150" ry="26" fill="url(#hs)"/></g><g transform="translate(${xy(POZO)})"><use href="#hu" fill="#2a151a" opacity=".8" filter="url(#fo)"/><use href="#le" fill="url(#ba)" filter="url(#fn)"/><g clip-path="url(#ql)"><path d="${GRIETAS}" stroke="url(#gt)" stroke-width="1.1" stroke-linejoin="round" fill="none"/></g><use class="xpn" href="#le" fill="#140a10" fill-opacity=".7" opacity="${pn}"/></g>
<g class="xpo" style="transform-origin:${POZO[0]}px ${POZO[1]}px;transform:scale(${pz.toFixed(4)})"><g transform="translate(${xy(POZO)})"><use href="#hu" fill="#1a0b12" opacity=".7" filter="url(#fp)"/>${agua}</g></g>
<use href="#jn" stroke="#7a5634"/><g class="xve" opacity="${ve.toFixed(3)}"><use href="#jn" stroke="#66703e"/></g>`
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas) : null
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const ret = `style="animation-delay:${retraso()}"`
  const aves = BANDADA.map(b => `<g transform="translate(${b.x} ${b.y}) scale(${b.e})"><g class="al" style="animation-delay:${retraso(b.d - 0.6)}"><path d="M-12 2Q-6-6 0 0Q6-6 12 2"/></g></g>`).join('')
  const evCielo = ev === 'fugaz' ? `<g class="bv" ${ret}><g fill="none" stroke="#14050d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${aves}</g></g>` : ''
  const evSol =
    ev === 'cometa'
      ? `<g class="xso" ${posSol}><g class="gf" ${ret}><ellipse cy="-31" rx="50" ry="18" fill="url(#gv)"/><path d="${AURA_VERDE}" fill="#3ad480" opacity=".5" filter="url(#fg)"/><path d="${DESTELLO}" fill="url(#gl)" filter="url(#fq)"/></g></g>`
      : ev === 'compacta'
        ? `<radialGradient id="sbg"><stop offset="0" stop-color="#ffd59a" stop-opacity=".55"/><stop offset=".35" stop-color="#ffb070" stop-opacity=".22"/><stop offset="1" stop-color="#ff9a5c" stop-opacity="0"/></radialGradient><linearGradient id="wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd8a0"/><stop offset=".45" stop-color="#ffb878" stop-opacity=".6"/><stop offset="1" stop-color="#ffb46e" stop-opacity="0"/></linearGradient><g class="xso" ${posSol}><g class="sbl" ${ret}><circle r="190" fill="url(#sbg)"/></g></g>`
        : ''
  const evPolvo = ev === 'rayo' ? `<g transform="translate(1030 770)"><g class="hb" ${ret}><path d="${HABOOB.fondo}" fill="#b06a44" opacity=".55" filter="url(#fk)"/><path d="${HABOOB.falda}" fill="#7a3a24" opacity=".7" filter="url(#fk)"/><g filter="url(#fh)"><path d="${HABOOB.cuerpo}" fill="url(#hbv)"/><path d="${HABOOB.cuerpo}" fill="url(#hbl)"/></g><g filter="url(#fm)"><path d="${HABOOB.medio}" fill="#6a3120" opacity=".5"/><path d="${HABOOB.base}" fill="#3e1a12" opacity=".6"/></g></g></g>` : ''
  const evCaravana =
    ev === 'envio'
      ? `<defs>${Object.entries(CAMELLO).map(([k, d]) => `<path id="c${k}" d="${d}"/>`).join('')}</defs><g class="cm" ${ret} fill="#33152d">${CARAVANA.map((k, i) => {
          const guia = CARAVANA[i - 1]
          const L = guia ? (guia.x - 8.2 * guia.e - k.x) / k.e : 0
          const cuerda = guia ? `<path d="M19.2-16.2Q${f1((19.2 + L) / 2)}-12.6 ${f1(L)} ${f1(-15 + (guia.y - k.y) / k.e)}l.1.5Q${f1((19.2 + L) / 2)}-12 19.1-15.8Z"/>` : ''
          const patas = (fm: number, fp: number, d: number) =>
            `<g class="pt" style="transform-origin:0 -10px;animation-delay:${retraso(d)}"><use href="#cmano" x="${fm}"/><use href="#cpata" x="${fp}"/></g>`
          return `<g transform="translate(${f1(k.x)} ${f1(k.y)}) rotate(${(k.giro * 0.55).toFixed(1)}) scale(${k.e})">${patas(4.1, -4.6, k.d - 1.8)}<use href="#ccuerpo" y="-1"/>${patas(5.4, -5.9, k.d - 1.2)}<g transform="translate(0 -1)"><use href="#cjinete"/>${k.carga ? '<use href="#ccarga"/>' : ''}${cuerda}</g></g>`
        }).join('')}</g>`
      : ''
  // Tests: el farol del pozo se enciende en verde si pasan o parpadea en rojo si fallan.
  const luzFarol = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (luzFarol) reglas.push(`.fz{opacity:0;animation:fz 2.6s ease-in-out 1 both}@keyframes fz{${ev === 'aprueba' ? '0%,100%{opacity:0}30%,58%{opacity:1}' : '0%,100%{opacity:0}8%,18%,38%,48%,68%,76%{opacity:1}28%,58%{opacity:.12}'}}`)
  const farol = `<g transform="translate(${FAROL})">${luzFarol ? `<radialGradient id="fzg"><stop offset="0" stop-color="${luzFarol}" stop-opacity=".9"/><stop offset=".2" stop-color="${luzFarol}" stop-opacity=".22"/><stop offset="1" stop-color="${luzFarol}" stop-opacity="0"/></radialGradient><g class="fz" ${ret} fill="url(#fzg)"><ellipse cx="7" cy="1" rx="30" ry="4.5"/><circle cx="9.4" cy="-23.8" r="34"/></g>` : ''}<path d="M-1.5 2-1-31h2l.5 33ZM-1-30.6q6-2.2 10.6-.4v1.2q-4.6-1.4-10.6.6ZM9-30h.8v3H9ZM7.2-27h4.4l-.8-1.4H8ZM7.4-26.8h4v6h-4ZM7-21h4.8v1.3H7Z" fill="#211016"/><path d="M8.1-26h2.6v4.4H8.1Z" fill="#46262a"/>${luzFarol ? `<path class="fz" ${ret} d="M8.1-26h2.6v4.4H8.1Z" fill="${luzFarol}"/>` : ''}${luzEspera(s, ahoraMs, reglas, 'translate(9.4-23.8)', 125, `<ellipse cy="25" rx="110" ry="12" fill="url(#leg)"/><path d="M-1.3-2.2h2.6v4.4h-2.6Z" fill="#fff0cc"/>`)}</g>`
  const evTinte = ev === 'rayo' ? `<rect class="ht" ${ret} x="640" width="960" height="1000" fill="url(#ht)"/>` : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="226" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="226" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const estaca = (x: number, y0: number) => `<path d="M${x - 4} ${y0 + 3}Q${x} ${y0 - 3} ${x + 4} ${y0 + 3}L${x + 4.6} 175H${x - 4.6}Z" fill="url(#es)"/>`
  const indicador = `<g class="ind">${estaca(12, -2)}${estaca(240, 3)}
<path d="M-140 152C-90 142 -40 134 -10 131C2 125 22 125 34 131C80 136 150 140 214 137C228 131 252 131 266 137C310 141 350 148 400 168C440 190 470 330 490 560H-140Z" fill="url(#du)"/><path d="M-60 140C-20 133 0 129 20 128C80 132 160 138 230 134C270 133 300 136 330 142C290 141 250 139 230 140C160 145 80 139 20 134C0 135 -30 139 -60 140Z" fill="#c98a5e" fill-opacity=".3" filter="url(#fn)"/>
<path d="M14 9L22 15M238 13L230 19M14 106L22 104M238 108L230 105" stroke="#d6b07a" stroke-width="1.8" stroke-linecap="round"/>
<path d="M20 14Q126 21 232 18L231 108Q126 113 21 106Z" fill="url(#te)" stroke="#1e0912" stroke-width="1.2"/>
<path d="M22 19Q126 26 230 23V32Q126 35 22 28ZM22 92Q126 96 230 94V103Q126 107 22 101Z" fill="#250b17"/>
<path d="${ZIGZAG(29, 1)}${ZIGZAG(93, -1)}" stroke="#d99a4c" stroke-width="1.6" fill="none" stroke-linejoin="round"/>
<path d="M30 64H222" stroke="#d99a4c" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="2 5"/>
<path d="${FLECOS}" stroke="#d9a05a" stroke-opacity=".8" stroke-width="1.6" stroke-linecap="round"/>
<text x="30" y="53" class="et">${etq.contexto}</text>${valor(56, s.contexto, s.contextoTxt, 0, fundeC)}<text x="30" y="84" class="et">${etq.limite}</text>${valor(87, s.limite, s.limiteTxt, 1, fundeL)}</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="ca" x1="0" y1="0" x2="0" y2="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#170a20"/><stop offset=".4" stop-color="#2b1034"/><stop offset=".64" stop-color="#4e1a3e"/><stop offset=".8" stop-color="#8a3446"/><stop offset=".9" stop-color="#cf6040"/><stop offset="1" stop-color="#f08a4a"/></linearGradient>
<linearGradient id="cb" x1="0" y1="0" x2="0" y2="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0c0612"/><stop offset=".42" stop-color="#1a0a22"/><stop offset=".66" stop-color="#36102c"/><stop offset=".82" stop-color="#6c1a2c"/><stop offset=".92" stop-color="#a42a2a"/><stop offset="1" stop-color="#c8402e"/></linearGradient>
<radialGradient id="ga"><stop offset="0" stop-color="#ffae6a" stop-opacity=".5"/><stop offset=".5" stop-color="#f07a50" stop-opacity=".18"/><stop offset="1" stop-color="#f07a50" stop-opacity="0"/></radialGradient>
<radialGradient id="gb"><stop offset="0" stop-color="#ff5a3a" stop-opacity=".5"/><stop offset=".5" stop-color="#c8302a" stop-opacity=".18"/><stop offset="1" stop-color="#c8302a" stop-opacity="0"/></radialGradient>
<radialGradient id="ha"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".6"/><stop offset=".35" stop-color="#ff9a5c" stop-opacity=".22"/><stop offset="1" stop-color="#ff9a5c" stop-opacity="0"/></radialGradient>
<radialGradient id="sa"><stop offset="0" stop-color="#fffef6"/><stop offset=".8" stop-color="#fff6d8"/><stop offset="1" stop-color="#ffe6aa"/></radialGradient><radialGradient id="sc"><stop offset=".3" stop-color="#ffeec4" stop-opacity=".75"/><stop offset=".42" stop-color="#ffcf8a" stop-opacity=".38"/><stop offset=".65" stop-color="#ffa868" stop-opacity=".12"/><stop offset="1" stop-color="#ff9a5c" stop-opacity="0"/></radialGradient><filter id="fsl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
<radialGradient id="sb"><stop offset="0" stop-color="#ffc894"/><stop offset=".8" stop-color="#ff9a60"/><stop offset="1" stop-color="#ff7a48"/></radialGradient><linearGradient id="sx" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#9a1e30" stop-opacity="0"/><stop offset="1" stop-color="#9a1e30" stop-opacity=".55"/></linearGradient>
<linearGradient id="na" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3462" stop-opacity=".25"/><stop offset="1" stop-color="#ffa07a" stop-opacity=".8"/></linearGradient>
<linearGradient id="nb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a1838" stop-opacity=".3"/><stop offset="1" stop-color="#d8464a" stop-opacity=".75"/></linearGradient>
${ESTILO.map((k, i) => `<linearGradient id="b${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.base[0]}"/><stop offset=".4" stop-color="${k.base[1]}"/></linearGradient><linearGradient id="l${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.luz}" stop-opacity=".9"/><stop offset="1" stop-color="${k.luz}" stop-opacity="0"/></linearGradient><linearGradient id="e${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.lee}" stop-opacity=".8"/><stop offset=".55" stop-color="${k.lee}" stop-opacity=".55"/><stop offset="1" stop-color="${k.lee}" stop-opacity="0"/></linearGradient><linearGradient id="z${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8464c" stop-opacity="0"/><stop offset=".62" stop-color="#a8464c" stop-opacity=".32"/><stop offset="1" stop-color="#a8464c" stop-opacity="0"/></linearGradient><path id="d${i}" d="${CAMPOS[i]!.cuerpo}"/><g id="u${i}">${CAMPOS[i]!.luz}</g><clipPath id="m${i}"><use href="#d${i}"/></clipPath>`).join('')}
<linearGradient id="pm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffcf9a" stop-opacity=".85"/><stop offset=".55" stop-color="#f0a878" stop-opacity=".35"/><stop offset="1" stop-color="#f0a878" stop-opacity="0"/></linearGradient>
<linearGradient id="rg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6c08a" stop-opacity="0"/><stop offset=".4" stop-color="#f6c08a" stop-opacity=".55"/><stop offset="1" stop-color="#f6c08a" stop-opacity="0"/></linearGradient>
<linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f09a62"/><stop offset=".3" stop-color="#c8626a"/><stop offset=".65" stop-color="#84406c"/><stop offset="1" stop-color="#4a2858"/></linearGradient><linearGradient id="agb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8483a"/><stop offset=".35" stop-color="#8c2c40"/><stop offset="1" stop-color="#381638"/></linearGradient><radialGradient id="hs"><stop offset=".45" stop-color="#1a0c14" stop-opacity=".86"/><stop offset=".75" stop-color="#1a0c14" stop-opacity=".5"/><stop offset="1" stop-color="#1a0c14" stop-opacity="0"/></radialGradient><radialGradient id="ba"><stop offset=".3" stop-color="#74483c"/><stop offset=".75" stop-color="#5c3832"/><stop offset="1" stop-color="#341c20"/></radialGradient><radialGradient id="gt" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(118 23)"><stop offset=".6" stop-color="#1c0c12" stop-opacity=".85"/><stop offset="1" stop-color="#1c0c12" stop-opacity=".15"/></radialGradient><path id="le" d="${LECHO}"/><path id="hu" d="${HUMEDO}"/><clipPath id="ql"><use href="#le"/></clipPath><clipPath id="qa"><path d="${AGUA}"/></clipPath><filter id="fo" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="4"/></filter>
<linearGradient id="tr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6246"/><stop offset=".45" stop-color="#43291f"/><stop offset="1" stop-color="#1e1213"/></linearGradient>
${COPAS.map((k, i) => {
  const e = PALMAS[i]!.e, lado = `gradientUnits="userSpaceOnUse" x1="${f1(k.cima[0] - 70 * e)}" x2="${f1(k.cima[0] + 60 * e)}" y1="0" y2="0"`
  return `<linearGradient id="vd${i}" ${lado}><stop offset="0" stop-color="#7c7a44"/><stop offset=".5" stop-color="#404828"/><stop offset="1" stop-color="#1c2116"/></linearGradient><linearGradient id="sd${i}" ${lado}><stop offset="0" stop-color="#a67848"/><stop offset=".5" stop-color="#5e3f2a"/><stop offset="1" stop-color="#2a1a15"/></linearGradient>`
}).join('')}
<linearGradient id="te" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a2a3a"/><stop offset="1" stop-color="#3e1626"/></linearGradient>
<linearGradient id="du" gradientUnits="userSpaceOnUse" x1="0" y1="128" x2="0" y2="300"><stop offset="0" stop-color="#4f2832"/><stop offset=".25" stop-color="#28121c"/><stop offset="1" stop-color="#12070d"/></linearGradient><linearGradient id="es" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a3a"/><stop offset="1" stop-color="#3a2216"/></linearGradient>
<radialGradient id="gv"><stop offset="0" stop-color="#7cf0b0" stop-opacity=".28"/><stop offset="1" stop-color="#7cf0b0" stop-opacity="0"/></radialGradient>
<linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cf5b4"/><stop offset=".6" stop-color="#86f88a"/><stop offset="1" stop-color="#d8ff9a" stop-opacity=".6"/></linearGradient>
<linearGradient id="hbv" x1="0" y1="-450" x2="0" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c47e50"/><stop offset=".45" stop-color="#8c4c30"/><stop offset="1" stop-color="#36140e"/></linearGradient>
<linearGradient id="hbl" x1="-60" y1="0" x2="420" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e8a874" stop-opacity=".5"/><stop offset="1" stop-color="#e8a874" stop-opacity="0"/></linearGradient>
<linearGradient id="ht" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a2416" stop-opacity="0"/><stop offset=".55" stop-color="#5a2416" stop-opacity=".3"/><stop offset="1" stop-color="#5a2416" stop-opacity=".62"/></linearGradient>
<linearGradient id="so" x1="0" y1="0" x2="0" y2="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#12060f"/><stop offset=".45" stop-color="#12060f"/><stop offset="1" stop-color="#12060f" stop-opacity="0"/></linearGradient>
<filter id="fp" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="2.4"/></filter>
<filter id="fn" x="-10%" y="-100%" width="120%" height="300%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="fl" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="3"/></filter><filter id="fs" filterUnits="userSpaceOnUse" x="-100" y="400" width="1800" height="700"><feGaussianBlur stdDeviation="7"/></filter><filter id="fe" filterUnits="userSpaceOnUse" x="-100" y="400" width="1800" height="700"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="fh" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="4"/></filter><filter id="fm" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="9"/></filter><filter id="fk" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="12"/></filter><filter id="fq" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation=".8"/></filter><filter id="fg" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
<g id="nu">${NUBES}</g>
${COPAS.map((k, i) => `<g id="h${i}">${k.hojas}</g><g id="f${i}">${k.falda}</g><path id="t${i}" d="${k.tronco}"/>`).join('')}
<path id="jn" d="${JUNCOS}" fill="none" stroke-width="1.3" stroke-linecap="round"/>
</defs><style>
.e{fill:#ffe9d6;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
.hl{animation-name:hl;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes hl{from{transform:scale(.93)}to{transform:scale(1.07)}}
.nd{animation-name:nd;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nd{from{transform:translateX(-26px)}to{transform:translateX(26px)}}
.pm,.ra{animation-timing-function:linear;animation-iteration-count:infinite}.pm{animation-name:pm}.ra{animation-name:ra}
@keyframes pm{0%{opacity:0;transform:translate(0,0) scale(.35,.6)}30%{opacity:.85}100%{opacity:0;transform:translate(70px,-16px) scale(1.05,1)}}
@keyframes ra{0%{opacity:0;transform:translateX(0)}35%{opacity:1}100%{opacity:0;transform:translateX(190px)}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:rotate(-2.6deg)}to{transform:rotate(2.6deg)}}
.bri{animation-name:bri;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes bri{from{opacity:.35}to{opacity:1}}
.bv{opacity:0;animation:bv 2.7s linear 1 both}@keyframes bv{0%{opacity:0;transform:translate(1700px,560px) scale(1.7)}8%{opacity:1}75%{opacity:1}100%{opacity:0;transform:translate(1060px,400px) scale(.7)}}
.al{animation:al .3s ease-in-out infinite alternate}@keyframes al{from{transform:scaleY(1)}to{transform:scaleY(-.55)}}
.gf{opacity:0;animation:gf 2.4s ease-in-out 1 both}@keyframes gf{0%{opacity:0}10%{opacity:.9}17%{opacity:.5}26%{opacity:1}60%{opacity:.85}100%{opacity:0}}
.hb{opacity:0;animation:hb 2.8s 1 both}@keyframes hb{0%{opacity:0;transform:translateX(720px);animation-timing-function:cubic-bezier(.2,.6,.3,1)}15%{opacity:.95}62%{opacity:.9;transform:translateX(0)}100%{opacity:0;transform:translateX(-60px)}}
.ht{opacity:0;animation:ht 2.8s 1 both}@keyframes ht{0%{opacity:0}35%,62%{opacity:1}100%{opacity:0}}
.cm{opacity:0;animation:cm 3s linear 1 both}@keyframes cm{0%{opacity:0;transform:translate(0,0)}16%,76%{opacity:1}100%{opacity:0;transform:translate(${PASO_CAMELLO}px,${f1(SUBE_CARAVANA)}px)}}
.lv{opacity:0;animation:lv 1.4s ease-in-out 1 both}@keyframes lv{0%{opacity:0}35%{opacity:1}100%{opacity:0}}
.sbl{opacity:0;animation:sbl 2.8s ease-out 1 both}@keyframes sbl{0%{opacity:0}30%{opacity:1}100%{opacity:0}}
.pt{animation:pt 1.2s linear 4 both}@keyframes pt{0%,100%{transform:skewX(17deg) scaleY(1)}60%{transform:skewX(-17deg) scaleY(1);animation-timing-function:ease-in-out}80%{transform:skewX(0deg) scaleY(.86);animation-timing-function:ease-in-out}}
.et{font:600 12px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.6px;fill:#f1d9bc}.va{font:800 22px 'Segoe UI',system-ui,sans-serif;fill:#fff2df;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#ca)"/><rect class="xrj" width="1600" height="1000" fill="url(#cb)" opacity="${rj.toFixed(3)}"/>
${estrellas}
<ellipse class="xor" cx="380" cy="640" rx="820" ry="250" fill="url(#ga)" opacity="${(1 - rj).toFixed(3)}"/><ellipse class="xrj" cx="380" cy="640" rx="820" ry="230" fill="url(#gb)" opacity="${rj.toFixed(3)}"/>
<g class="xso" ${posSol}><g class="hl" style="${fase(14, 1, 0, 2)}"><circle r="170" fill="url(#ha)"/></g><g class="xsa" style="transform:scale(1,${achate(Math.min(1, c))})"><circle r="${R_SOL * 2.6}" fill="url(#sc)"/><g filter="url(#fsl)"><circle r="${R_SOL}" fill="url(#sa)"/><g class="xrj" opacity="${rj.toFixed(3)}"><circle r="${R_SOL}" fill="url(#sb)"/><circle r="${R_SOL}" fill="url(#sx)"/></g></g></g></g>${evSol}
<g class="nd" style="${fase(160, 1, 0, 2)}" filter="url(#fn)"><g class="xor" opacity="${(1 - rj).toFixed(3)}"><use href="#nu" fill="url(#na)"/></g><g class="xrj" opacity="${rj.toFixed(3)}"><use href="#nu" fill="url(#nb)"/></g></g>
${evCielo}
${evCaravana}${capas[0]}${capas[1]}${evPolvo}${capas[2]}
${conVelo(0, rachas)}${oasis}${farol}${clawd?.atras ?? ''}${palmas}${clawd?.principal ?? ''}${clawd?.ayudantes ?? ''}${evTinte}
${indicador}
</svg>`
}
