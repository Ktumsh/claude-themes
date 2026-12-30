import { AMBAR, apretar, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'
import { AGUA, BOSQUETES, CERROS, NUBES, ORILLA, PIEDRAS, PRADO as MUSGO, RIBERA_D, RIBERA_I, SETOS, VOLCAN } from './cerezos-relieve.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, cuadrilla, DEFS_FIESTA, DEFS_SUENO, escala as escalaK, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, type Tarea, zetas } from './clawd.ts'

const HEX = (o: string) => Math.round(+o * 255).toString(16).padStart(2, '0')
const compacto = (html: string, dec = 1) => apretar(html, dec)
  .replace(/(fill|stroke|stop-color)="(#[0-9a-f]{6})"([^<>]*?) \1-opacity="([\d.]+)"/g, (_, k: string, c: string, m: string, o: string) => `${k}="${c}${HEX(o)}"${m}`)
  .replace(/stop-color="(#[0-9a-f]{6})" stop-opacity="([\d.]+)"/g, (_, c: string, o: string) => `stop-color="${c}${HEX(o)}"`)
  .replace(/(<linearGradient[^>]*?) x1="0"/g, '$1').replace(/(<linearGradient[^>]*?) y1="0"/g, '$1').replace(/(\.\d*[1-9])0+(?=[ "])/g, '$1')
const { r } = azar(3301)
const u = (a: number, b: number) => a + r() * (b - a)
const q = Math.round
const f1 = (v: number) => +v.toFixed(1)
type P = [number, number]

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
  let [px, py] = [q(g(0)[0]), q(g(0)[1])]
  let d = `M${px} ${py}c`
  const nums: number[] = []
  for (let i = 0; i < (cerrado ? m : m - 1); i++) {
    const [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    const [x2, y2] = [q(p2[0]), q(p2[1])]
    nums.push(q(p1[0] + (p2[0] - p0[0]) / 6) - px, q(p1[1] + (p2[1] - p0[1]) / 6) - py, q(p2[0] - (p3[0] - p1[0]) / 6) - px, q(p2[1] - (p3[1] - p1[1]) / 6) - py, x2 - px, y2 - py)
    ;[px, py] = [x2, y2]
  }
  d += nums.join(' ')
  return (cerrado ? d + 'Z' : d).replace(/ -/g, '-')
}

const mancha = (cx: number, cy: number, rx: number, ry: number, k = 8, desv = 0.22) =>
  suave(
    Array.from({ length: k }, (_, i): P => {
      const a = ((i + r() * 0.4) / k) * Math.PI * 2
      const f = 1 + (r() - 0.5) * 2 * desv
      return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]
    }),
  )

// Rama de ancho decreciente sobre una spline que pasa por los puntos, con punta roma.
function rama(pts: P[], w0: number, w1: number, paso = 8) {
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
    const w = (w0 + (w1 - w0) * Math.pow(i / (eje.length - 1), 0.8)) / 2
    izq.push([x + nx * w, y + ny * w])
    der.push([x - nx * w, y - ny * w])
  })
  const [a, b] = [eje[eje.length - 2]!, eje[eje.length - 1]!]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return trazo([...simplificar(izq), [b[0] + ((b[0] - a[0]) / l) * w1 * 0.8, b[1] + ((b[1] - a[1]) / l) * w1 * 0.8], ...simplificar(der.reverse())])
}

// Douglas-Peucker con tolerancia bajo el píxel: quita vértices casi alineados sin cambiar la silueta.
function simplificar(p: P[], eps = 2.5): P[] {
  if (p.length < 3) return p
  const [a, b] = [p[0]!, p[p.length - 1]!]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  let [k, dmax] = [0, 0]
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - p[i]![1]) - (a[0] - p[i]![0]) * (b[1] - a[1])) / l
    if (d > dmax) [k, dmax] = [i, d]
  }
  return dmax <= eps ? [a, b] : [...simplificar(p.slice(0, k + 1), eps).slice(0, -1), ...simplificar(p.slice(k), eps)]
}

const bz = (a: P, c: P, b: P, t: number): P => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]

type Arbol = { madera: string[]; finas: { i: number; pts: P[]; d: string }[]; puntas: P[]; yemas: { pts: P[]; d: string }[] }
const GROSOR = [4, 2.5, 1.5]

function crece(t: Arbol, a: P, ang: number, len: number, w: number, prof: number, rumbo: number) {
  const b: P = [a[0] + Math.cos(ang) * len, a[1] + Math.sin(ang) * len]
  const k = u(-0.22, 0.22) * len
  const c: P = [(a[0] + b[0]) / 2 - Math.sin(ang) * k, (a[1] + b[1]) / 2 + Math.cos(ang) * k]
  const w1 = Math.max(0.9, w * u(0.42, 0.56))
  if (w > 5) t.madera.push(rama([a, bz(a, c, b, 0.5), b], w, w1, 18))
  else {
    t.finas.push({ i: w > 3.4 ? 0 : w > 2 ? 1 : 2, pts: [a, bz(a, c, b, 0.5), b], d: `M${q(a[0])} ${q(a[1])}Q${q(c[0])} ${q(c[1])} ${q(b[0])} ${q(b[1])}` })
  }
  if (prof === 0) {
    t.puntas.push(b)
    t.yemas.push({ pts: [b], d: `M${q(b[0])} ${q(b[1])}l${q(Math.cos(ang) * 3)} ${q(Math.sin(ang) * 3)}`.replace(/ -/g, '-') })
    return
  }
  crece(t, b, ang + u(-0.3, 0.3) + (rumbo - ang) * 0.35, len * u(0.66, 0.84), w1, prof - 1, rumbo)
  let lado = r() < 0.5 ? -1 : 1
  const hijos = r() < 0.55 ? 1 : 2
  for (let i = 0; i < hijos; i++, lado = -lado) {
    const tt = u(0.35, 0.85)
    crece(t, bz(a, c, b, tt), ang + lado * u(0.45, 0.95), len * u(0.48, 0.7), (w + (w1 - w) * tt) * u(0.5, 0.66), prof - 1, rumbo + lado * 0.35)
  }
  if (prof <= 2) t.puntas.push(bz(a, c, b, 0.6))
}

type Brazo = { pts: P[]; w0: number; w1: number; prof: number; largo: number }
function arbol(tronco: P[], anchos: [number, number], brazos: Brazo[]): Arbol {
  const t: Arbol = { madera: [rama(tronco, anchos[0], anchos[1], 16)], finas: [], puntas: [], yemas: [] }
  for (const b of brazos) {
    t.madera.push(rama(b.pts, b.w0, b.w1, 16))
    const [p, z] = [b.pts[b.pts.length - 2]!, b.pts[b.pts.length - 1]!]
    const ang = Math.atan2(z[1] - p[1], z[0] - p[0])
    crece(t, z, ang + u(-0.2, 0.2), b.largo, b.w1, b.prof, ang - Math.sign(Math.cos(ang)) * 0.25)
    crece(t, z, ang + (r() < 0.5 ? -1 : 1) * u(0.5, 0.8), b.largo * 0.75, b.w1 * 0.75, b.prof - 1, ang)
    for (let i = 1; i < b.pts.length - 1; i++) {
      const [pa, pb] = [b.pts[i - 1]!, b.pts[i]!]
      const a0 = Math.atan2(pb[1] - pa[1], pb[0] - pa[0])
      const lado = i % 2 ? -1 : 1
      const w = b.w0 + ((b.w1 - b.w0) * i) / (b.pts.length - 1)
      crece(t, pb, a0 + lado * u(0.5, 0.9) - 0.15, b.largo * 0.7, w * 0.5, Math.max(1, b.prof - 1), a0 - 0.6)
    }
  }
  return t
}

const generador = (semilla: number) => {
  const { r } = azar(semilla)
  return { r, n: (a: number, b: number) => a + r() * (b - a) }
}
// Cada subtrazo cierra con Z y el punto vuelve a su inicio: los M siguientes pueden ir relativos.
const relativo = (d: string) => {
  let p: P | null = null
  return d.replace(/M(-?[\d.]+) ?(-?[\d.]+)/g, (m, a: string, b: string) => {
    const r = p ? `m${+(+a - p[0]).toFixed(1)} ${+(+b - p[1]).toFixed(1)}` : m
    p = [+a, +b]
    return r
  }).replace(/ -/g, '-')
}
const largoDe = (pts: P[]) => pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]))
const LUNA: P = [306, 414]
const LUNA_R = 46
const BASE_I: P = [70, 890]
const BASE_D: P = [1546, 890]
const IZQ = arbol([[60, 900], [76, 826], [91, 744], [92, 664], [78, 592]], [92, 46], [
  { pts: [[78, 596], [46, 508], [12, 430], [-44, 370]], w0: 38, w1: 14, prof: 2, largo: 70 },
  { pts: [[80, 594], [130, 482], [214, 388], [318, 310], [452, 258]], w0: 40, w1: 12, prof: 2, largo: 72 },
  { pts: [[90, 700], [138, 658], [190, 638], [246, 632]], w0: 24, w1: 6, prof: 1, largo: 26 },
  { pts: [[78, 592], [96, 480], [92, 380], [118, 280], [160, 190]], w0: 30, w1: 10, prof: 2, largo: 70 },
  { pts: [[214, 388], [262, 300], [300, 214], [372, 150]], w0: 18, w1: 8, prof: 2, largo: 64 },
])
const DER = arbol([[1556, 900], [1534, 826], [1502, 744], [1464, 670], [1424, 610]], [94, 48], [
  { pts: [[1422, 614], [1462, 538], [1520, 474], [1596, 430]], w0: 40, w1: 15, prof: 2, largo: 78 },
  { pts: [[1426, 612], [1360, 540], [1286, 486], [1196, 448]], w0: 38, w1: 12, prof: 2, largo: 74 },
  { pts: [[1420, 610], [1398, 520], [1410, 430], [1384, 340]], w0: 30, w1: 10, prof: 2, largo: 72 },
  { pts: [[1478, 690], [1404, 640], [1326, 610], [1236, 594]], w0: 26, w1: 7, prof: 2, largo: 38 },
  { pts: [[1504, 744], [1560, 704], [1622, 688], [1690, 680]], w0: 28, w1: 12, prof: 2, largo: 52 },
])
const ARBOLES = [IZQ, DER]
// Raíces: nacen dentro del tronco y se hunden en el pasto.
IZQ.madera.push(...([[[[48, 838], [30, 872], [-4, 892], [-44, 902]], 40], [[[70, 850], [64, 888], [44, 908], [22, 922]], 44], [[[84, 838], [112, 876], [158, 892], [212, 898]], 42], [[[76, 858], [96, 894], [124, 912], [150, 922]], 38]] as [P[], number][]).map(([p, w]) => rama(p, w, 5, 14)))
DER.madera.push(...([[[[1526, 838], [1510, 874], [1478, 894], [1440, 900]], 42], [[[1540, 852], [1532, 892], [1510, 910], [1484, 920]], 40], [[[1558, 844], [1580, 878], [1620, 896], [1660, 902]], 42], [[[1552, 860], [1566, 896], [1586, 914], [1606, 926]], 38]] as [P[], number][]).map(([p, w]) => rama(p, w, 5, 14)))
const CORTEZA = (() => {
  const { n } = generador(3307)
  const tramo = (a: P, b: P, w0: number, w1: number, k: number) => {
    const g = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [ex, ey] = [(b[0] - a[0]) / g, (b[1] - a[1]) / g]
    return Array.from({ length: k }, () => {
      const [t, s] = [n(0, 1), n(-0.92, 0.92)]
      const w = (w0 + (w1 - w0) * t) * 0.5
      const l = n(3, 9) * (1 - 0.6 * s * s) * (n(0, 1) < 0.25 ? 1.9 : 1)
      const [x, y] = [a[0] + (b[0] - a[0]) * t - ey * s * w, a[1] + (b[1] - a[1]) * t + ex * s * w]
      return `M${q(x + ey * l)} ${q(y - ex * l)}l${q(-ey * l * 2)} ${q(ex * l * 2 + n(-1.5, 1.5))}`
    }).join('')
  }
  return [
    tramo([66, 880], [91, 744], 88, 66, 22) + tramo([91, 744], [78, 596], 64, 44, 18) + tramo([84, 590], [214, 388], 34, 20, 12),
    tramo([1550, 880], [1502, 744], 88, 68, 22) + tramo([1502, 744], [1424, 612], 66, 46, 18) + tramo([1420, 606], [1290, 488], 34, 18, 11),
  ].map(d => compacto(`<path d="${d}" stroke="#9a7093" stroke-opacity=".36" stroke-width="1.7" stroke-linecap="round"/>`))
})()

const FLOR = Array.from({ length: 5 }, (_, i) => {
  const a = (i / 5) * Math.PI * 2 - Math.PI / 2
  const p = (rad: number, da: number) => `${f1(Math.cos(a + da) * rad)} ${f1(Math.sin(a + da) * rad)}`
  return `M0 0C${p(3.4, -0.75)} ${p(6, -0.32)} ${p(5.5, -0.09)}L${p(4.7, 0)}L${p(5.5, 0.09)}C${p(6, 0.32)} ${p(3.4, 0.75)} 0 0Z`
}).join('')

// Ramillete: racimo de flores sueltas en tres tonos, cargados hacia la luz (arriba a la izquierda).
const { n: nr } = generador(3310)
function corola(x: number, y: number, R: number) {
  const g = nr(0, 1.26)
  const p = (a: number, rad: number): P => [q(x + Math.cos(a) * rad), q(y + Math.sin(a) * rad)]
  let [px, py] = p(g, R * 0.68)
  let d = `M${px} ${py}q`
  const nums: number[] = []
  for (let k = 0; k < 5; k++) {
    const [c, e] = [p(g + (k + 0.5) * 1.2566, R * 1.42), k === 4 ? p(g, R * 0.68) : p(g + (k + 1) * 1.2566, R * 0.68)]
    nums.push(c[0] - px, c[1] - py, e[0] - px, e[1] - py)
    ;[px, py] = e
  }
  return (d + nums.join(' ') + 'Z').replace(/ -/g, '-')
}
const esparce = (k: number, rx: number, ry: number, cx: number, cy: number, sep: number) => {
  const pts: P[] = []
  for (let i = 0; i < 400 && pts.length < k; i++) {
    const [a, d] = [nr(0, 6.283), Math.sqrt(nr(0, 1))]
    const p: P = [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]
    if (pts.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > sep)) pts.push(p)
  }
  return pts
}
// La app rasteriza la escena entera en cada cuadro y lo que cuesta es cuántos elementos hay, no su detalle: pocos ramilletes, grandes.
// Ninguno va girado ni escalado: Chrome le abriría una capa propia a cada uno.
const RADIOS = [[66, 43], [58, 36], [30, 20]]
const tapada = (x: number, y: number, R: number, por: [number, number, number][]) => Array.from({ length: 13 }, (_, i) => [x + Math.cos(i * 0.524) * (i === 12 ? 0 : R * 0.92), y + Math.sin(i * 0.524) * (i === 12 ? 0 : R * 0.92)] as P).every(p => por.some(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < o[2] * 0.8))
const RAMOS = RADIOS.map(([rx, ry], i) => {
  const k = [18, 16, 10][i]
  const contorno = Array.from({ length: k! }, (_, i): [number, number, number] => {
    const a = ((i + nr(0.1, 0.9)) / k!) * Math.PI * 2
    const d = nr(0.7, 1.02)
    return [Math.cos(a) * rx! * d, Math.sin(a) * ry! * d * (Math.sin(a) > 0 ? 0.8 : 1), nr(8, 13)]
  })
  const sueltas = Array.from({ length: 5 }, (_, j) => {
    const a = j * 1.26 + nr(0, 0.9)
    return corola(Math.cos(a) * rx! * nr(1.12, 1.4), Math.sin(a) * ry! * nr(1.15, 1.45), nr(3.5, 6))
  }).join('')
  const luz = esparce([15, 12, 5][i]!, rx! * 0.72, ry! * 0.55, -rx! * 0.2, -ry! * 0.42, 11)
  const petalos = luz.map(([x, y]): [number, number, number] => [x, y, nr(6, 9)])
  const media = esparce([24, 20, 9][i]!, rx! * 0.95, ry! * 0.86, -rx! * 0.05, -ry! * 0.08, 10).map(([x, y]): [number, number, number] => [x, y, nr(7, 10.5)]).filter(m => !tapada(...m, petalos))
  const nucleo: [number, number, number][] = [[0, 0, Math.min(rx!, ry!) * 0.7]]
  return {
    base: mancha(0, 0, rx! * 0.76, ry! * 0.72, 9, 0.16) + contorno.filter(m => !tapada(...m, [...media, ...nucleo])).map(m => corola(...m)).join('') + sueltas,
    medio: media.map(m => corola(...m)).join(''),
    // el centro de cada flor es un hueco: rombo recorrido al revés
    luz: petalos.map(([x, y, R]) => `${corola(x, y, R)}M${q(x)} ${q(y) - 2}l-2 2 2 2 2-2Z`).join(''),
  }
})
const TONOS_FLOR: Record<string, string[]> = {
  a: ['#3d1c3f', '#542850', '#6e3a66'],
  b: ['#6b325e', '#98507a', '#bd749a'],
  c: ['#a2557f', '#dc95b6', '#ffd6e5'],
}
const BROTES_DEFS = [0, 1].map(i => {
  const pts: P[] = Array.from({ length: 6 }, (_, k) => { const a = k * 1.05 + nr(0, 0.7); return [Math.cos(a) * nr(5, 17), Math.sin(a) * nr(4, 11)] })
  return `<g id="s${i}"><path d="${pts.map(([x, y]) => corola(x, y + 2, nr(6.5, 8.5))).join('')}" fill="#9a4f7a"/><path d="${pts.slice(0, 5).map(([x, y]) => corola(x - 1, y - 1, nr(5, 7))).join('')}" fill="#efb4cd"/></g>`
}).join('')
const RAMOS_DEFS =
  RAMOS.map((m, i) => `<path id="r${i}0" d="${m.base}"/><path id="r${i}1" d="${m.medio}"/><path id="r${i}2" d="${m.luz}"/>`).join('') +
  Object.entries(TONOS_FLOR).map(([t, c]) => RAMOS.map((_, i) => `<g id="${t}${i}">${c.map((f, j) => (j === 2 && t === 'a' ? '' : `<use href="#r${i}${j}" fill="${f}"/>`)).join('')}</g>`).join('')).join('')

// Masas de cada copa: [x, y, radio x, radio y].
const COPAS = [
  [[36, 250, 165, 96], [214, 158, 140, 78], [404, 158, 130, 70], [520, 246, 96, 44], [-14, 402, 104, 66], [270, 262, 60, 40]],
  [[1436, 236, 150, 92], [1296, 344, 110, 62], [1180, 424, 120, 66], [1590, 350, 120, 92], [1330, 478, 80, 40], [1610, 640, 74, 40]],
] as [number, number, number, number][][]
const GANCHOS: { p: P; arbol: number; cuerda: number; s: number }[] = [
  { p: [122, 673], arbol: 0, cuerda: 22, s: 0.95 },
  { p: [166, 651], arbol: 0, cuerda: 12, s: 1 },
  { p: [212, 638], arbol: 0, cuerda: 16, s: 0.86 },
  { p: [1246, 600], arbol: 1, cuerda: 16, s: 0.84 },
  { p: [1306, 611], arbol: 1, cuerda: 30, s: 0.92 },
  { p: [1378, 640], arbol: 1, cuerda: 22, s: 1 },
  { p: [1570, 706], arbol: 1, cuerda: 22, s: 0.98 },
]
type Ramo = { x: number; y: number; t: string; v: number; o: number }
const NE = 12
const FLORACION = (() => {
  const { r: ra, n } = generador(3321)
  return COPAS.map((masas, a) => {
    const t = ARBOLES[a]!
    const cerca = (p: P) => Math.min(...t.puntas.map(o => Math.hypot(o[0] - p[0], o[1] - p[1])))
    const ramos: Ramo[] = []
    const libre = (p: P, sep: number) => ramos.every(o => Math.hypot(o.x - p[0], (o.y - p[1]) * 1.35) > sep)
    const estorba = (p: P, chico: boolean) => {
      const [m, w] = chico ? [32, 42] : [62, 64]
      return Math.hypot(p[0] - LUNA[0], p[1] - LUNA[1]) < LUNA_R + m || (a === 0 && p[1] > 540 && p[0] > 60) || GANCHOS.some(h => Math.abs(h.p[0] - p[0]) < w && p[1] > h.p[1] - w * 0.6 && p[1] < h.p[1] + 100)
    }
    const pone = (p: P, sep: number, pide = false) => {
      const chico = pide || estorba(p, false)
      if (estorba(p, chico) || !libre(p, chico ? sep * 0.8 : sep)) return
      const m = masas.map(([x, y, rx, ry]) => [(p[0] - x) / rx, (p[1] - y) / ry] as P).sort((i, j) => Math.hypot(...i) - Math.hypot(...j))[0]!
      const luz = (a ? -m[0] : m[0]) * 0.5 - m[1] * 0.75 + n(-0.3, 0.3)
      ramos.push({ x: p[0], y: p[1], t: luz > 0.22 ? 'c' : luz > -0.38 ? 'b' : 'a', v: chico ? 2 : q(n(-0.49, 1.49)), o: Math.hypot(...m) + n(0, 0.5) - (cerca(p) < 20 ? 0.25 : 0) })
    }
    const brotes = t.puntas.filter(p => ra() < 0.62 && Math.hypot(p[0] - LUNA[0], p[1] - LUNA[1]) > LUNA_R + 12 && GANCHOS.every(h => Math.abs(h.p[0] - p[0]) > 30 || Math.abs(h.p[1] - p[1]) > 46))
      .reduce((l, p) => (l.some(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < 27) ? l : [...l, p]), [] as P[])
      .map(p => ({ p, html: `<use href="#s${Math.floor(ra() * 2)}" x="${q(p[0])}" y="${q(p[1])}"/>` }))
    for (const p of t.puntas) pone([p[0], p[1] - 3], 44, ra() < 0.35)
    for (const [x, y, rx, ry] of masas)
      for (let i = 0; i < 260; i++) {
        const [an, d] = [n(0, 6.283), Math.sqrt(ra())]
        const p: P = [x + Math.cos(an) * rx * d, y + Math.sin(an) * ry * d]
        if (cerca(p) < 74) pone(p, 50, d > 0.93)
      }
    ramos.sort((i, j) => i.o - j.o)
    const etapa = (k: number) => 1 + Math.floor((k * (NE - 1)) / ramos.length)
    const nucleo = (m: Ramo): P => [RADIOS[m.v]![0]! * 0.78, RADIOS[m.v]![1]! * 0.74]
    const cubre = (p: P, rx: number, ry: number, delante: (m: Ramo, k: number) => boolean) => {
      let peor = 0
      for (let i = 0; i < 17; i++) {
        const [an, d] = [i * 0.7854, i === 16 ? 0 : i < 8 ? 1 : 0.55]
        const [x, y] = [p[0] + Math.cos(an) * rx * d, p[1] + Math.sin(an) * ry * d]
        const k = ramos.findIndex((m, j) => { const [a, b] = nucleo(m); return delante(m, j) && Math.hypot((x - m.x) / a!, (y - m.y) / b!) < 1 })
        if (k < 0) return NE
        peor = Math.max(peor, etapa(k))
      }
      return peor
    }
    return {
      tapa: (pts: P[]) => Math.max(...pts.map(p => cubre(p, 5, 5, m => m.t !== 'a'))),
      brotes: brotes.map(b => ({ html: b.html, tapa: cubre(b.p, 9, 7, m => m.t !== 'a') })),
      ramos: ramos.map((m, k) => {
        const [a, b] = nucleo(m)
        return { t: m.t, etapa: etapa(k), html: `<use href="#${m.t}${m.v}" x="${q(m.x)}" y="${q(m.y)}"/>`, tapa: cubre([m.x, m.y], a * 1.2, b * 1.2, (o, j) => (m.t === 'a' ? o.t !== 'a' || j < k : o.t !== 'a' && j > k)) }
      }),
    }
  })
})()

// Ramitas y yemas que las flores ya cubren no se escriben: ahorra largo justo cuando la copa pesa más.
const TALLOS = ARBOLES.map((t, a) => {
  const visibles = <T extends { pts: P[]; d: string }>(l: T[]) => l.map(o => ({ ...o, tapa: FLORACION[a]!.tapa(o.pts) }))
  const [finas, yemas] = [visibles(t.finas), visibles(t.yemas)]
  return Array.from({ length: NE + 1 }, (_, oculto) => {
    const d = (l: { d: string; tapa: number }[]) => l.filter(o => o.tapa >= oculto).map(o => o.d).join('')
    return {
      finas: `<g stroke="#664765" stroke-linecap="round" fill="none">${compacto(GROSOR.map((w, i) => `<path d="${d(finas.filter(o => o.i === i))}" stroke-width="${w}"/>`).join(''))}</g>`,
      yemas: compacto(`<path d="${d(yemas)}" stroke="#c4608f" stroke-width="2.8" stroke-linecap="round" fill="none"/>`),
    }
  })
})

const { n: nf } = generador(3330)
const FAROLES = GANCHOS.map(h => ({
  ...h,
  dur: f1(nf(5, 7.5)),
  d: f1(nf(0, 6)),
  pulso: f1(nf(1.6, 2.6)),
  onda: relativo(Array.from({ length: 7 }, (_, k) => {
    const w = q((k === 3 ? 13 : 5 + 6 * Math.exp(-(((k - 3) / 1.6) ** 2))) + nf(-2, 2))
    return `M${q(h.p[0] - w + nf(-3, 3))} ${q(812 + k * 11 + nf(-2, 2))}q${w}-3 ${w * 2} 0q${-w} 3 ${-w * 2} 0Z`.replace(/ -/g, '-')
  }).join('')),
}))
const ORDEN_LUZ = [1, 4, 5, 0, 6, 2, 3]

const ESTRELLAS = Array.from({ length: 6 }, (_, g) => ({ w: [1.2, 2.6, 1.6, 2.9, 2, 1.4][g]!, d: Array.from({ length: 9 }, () => `M${q(u(0, 1600))} ${q(u(10, 420) * (r() < 0.5 ? 1 : 0.6))}h0`).join('') }))

const PETALO = 'M0 4.2Q-5.6-.5-1.6-4.6L0-3.4L1.6-4.6Q5.6-.5 0 4.2Z'
const PETALOS = Array.from({ length: 6 }, (_, i) => `<path id="p${i}" d="${PETALO}" transform="rotate(${q(i * 60 + u(0, 40))}) scale(${f1(u(0.7, 1.25))},${f1(u(0.75, 1.2))})" fill="${i % 3 ? '#e9a6c4' : '#ffd8e6'}"/>`).join('')
const petaloEn = (x: number, y: number, giro: number, ex: number, ey: number) => {
  const [c, z] = [Math.cos(giro), Math.sin(giro)]
  return PETALO.replace(/(-?\d*\.?\d+) ?(-?\d*\.?\d+)/g, (_, a: string, b: string) => ` ${f1(x + (+a * c - +b * z) * ex)} ${f1(y + (+a * z + +b * c) * ey)}`)
}
const grupoPetalos = (id: string, k: number, pon: (i: number) => [number, number, number, number, number]) => {
  const d = ['', '']
  for (let i = 0; i < k; i++) d[i % 3 ? 0 : 1] += petaloEn(...pon(i))
  return `<g id="${id}"><path d="${d[0]}" fill="#e9a6c4"/><path d="${d[1]}" fill="#ffd8e6"/></g>`
}
const NC = 9
const CAIDAS_DEFS = Array.from({ length: 3 }, (_, i) => grupoPetalos(`pq${i}`, 5, () => [u(-90, 90), u(-74, 74), u(0, 6.28), u(0.75, 1.2), u(0.8, 1.2)])).join('')
const CAIDAS = Array.from({ length: NC + 6 }, (_, i) => {
  const izq = i % 2 === 0
  const x = izq ? u(60, 470) : u(1180, 1560)
  const y = u(380, 520)
  const suelo = izq ? u(860, 960) : x > 1440 ? u(880, 960) : u(820, 980)
  return { x: q(x), y: q(y), dx: q(u(60, 220) * (i >= NC ? 1.8 : 1)), dy: q(suelo - y), dur: f1(u(11, 17)), d: f1(u(0, 17)), g: Math.floor(u(0, 5)), ds: f1(u(2.2, 3.6)), d2: f1(u(0, 3)) }
})

const enLinea = (pts: P[], x: number) => {
  for (let i = 1; i < pts.length; i++)
    if (x <= pts[i]![0]) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
    }
  return pts[pts.length - 1]![1]
}
const tonos = (ds: string[], colores: string[]) => ds.map((d, i) => `<path d="${d}" fill="${colores[i]}"/>`).join('')
const PAGODA = (() => {
  const [x, y] = [322, 621]
  let d = ''
  let luces = ''
  let claro = ''
  let base = y
  for (let i = 0; i < 5; i++) {
    const w = 46 - i * 6
    const cuerpo = w * 0.56
    d += `M${f1(x - cuerpo / 2)} ${f1(base)}h${f1(cuerpo)}v-13h${f1(-cuerpo)}Z`
    if (i < 3) luces += `M${f1(x - cuerpo * 0.3)} ${base - 2}v-6h${f1(cuerpo * 0.2)}v6ZM${f1(x + cuerpo * 0.1)} ${base - 2}v-6h${f1(cuerpo * 0.2)}v6Z`
    base -= 10
    const [L, R] = [x - w / 2, x + w / 2]
    d += `M${f1(L - 4)} ${f1(base - 4.5)}Q${f1(L + 3)} ${f1(base + 1)} ${f1(L + 9)} ${f1(base + 1)}H${f1(R - 9)}Q${f1(R - 3)} ${f1(base + 1)} ${f1(R + 4)} ${f1(base - 4.5)}Q${f1(x + w * 0.28)} ${f1(base - 5)} ${f1(x + cuerpo * 0.4)} ${f1(base - 9)}H${f1(x - cuerpo * 0.4)}Q${f1(x - w * 0.28)} ${f1(base - 5)} ${f1(L - 4)} ${f1(base - 4.5)}Z`
    claro += `M${f1(L - 4)} ${f1(base - 4.5)}Q${f1(x - w * 0.28)} ${f1(base - 5)} ${f1(x - cuerpo * 0.4)} ${f1(base - 9)}H${f1(x - cuerpo * 0.12)}L${f1(x - w * 0.22)} ${f1(base)}H${f1(L + 9)}Q${f1(L + 3)} ${f1(base)} ${f1(L - 4)} ${f1(base - 4.5)}Z`
    base -= 7
  }
  return { d: d + `M${f1(x - 1.4)} ${f1(base)}L${x - 0.5} ${base - 30}h1L${f1(x + 1.4)} ${f1(base)}ZM${x - 4} ${base - 6}h8v1.6h-8ZM${x - 3} ${base - 12}h6v1.4h-6ZM${x - 2.2} ${base - 18}h4.4v1.4h-4.4Z`, luces, claro }
})()
const BANCO_I = `${suave(RIBERA_I, false)}H-40Z`
const BANCO_D = `${suave(RIBERA_D, false)}H1640Z`
const { r: ro, n: no } = generador(3360)
// Cauce hundido: la pared derecha queda a la vista y recibe la luna; la izquierda solo deja su sombra en el agua.
const caida = (y: number) => 7 + Math.max(0, y - 760) * 0.085
const orilla = (p: P[], kx: number, ky: number) => p.map(([x, y], i): P => [x + caida(y) * kx * (i % 2 ? 1.12 : 0.88), y + caida(y) * ky])
const PARED = RIBERA_D.slice(3)
const MARGEN = RIBERA_I.slice(9)
const cinta = (a: P[], b: P[]) => suave([...a, ...[...b].reverse()])
const CAUCE = (() => {
  const adentro = (p: P[], k: number) => p.map(([x, y], j): P => [x + caida(y) * k * (1 + 0.42 * Math.sin(j * 1.9 + k)), y + caida(y) * 0.3])
  const [i, d] = [adentro(MARGEN, 2.7), adentro(PARED, -3.6)]
  const base = PARED.map(([x, y], i): P => { const [a, b] = [PARED[Math.max(0, i - 1)]![0], PARED[Math.min(PARED.length - 1, i + 1)]![0]]; return [(a + b + x) / 3 - caida(y) * 1.5, y + caida(y) * 0.6] })
  const media = PARED.map(([x, y], i): P => { const k = i % 2 ? 0.34 : 0.62; return [x + (base[i]![0] - x) * k, y + (base[i]![1] - y) * k] })
  return {
    hondo: cinta(i, d),
    sombra: cinta(MARGEN, orilla(MARGEN, 1.7, 0.4)),
    pared: cinta(PARED, base),
    luz: cinta(PARED, media),
  }
})()
const enSuelo = (x: number, y: number) => {
  const lado = (pts: P[], yy: number) => {
    for (let i = 1; i < pts.length; i++) if (yy <= Math.max(pts[i - 1]![1], pts[i]![1]) && yy >= Math.min(pts[i - 1]![1], pts[i]![1])) return pts[i - 1]![0] + ((pts[i]![0] - pts[i - 1]![0]) * (yy - pts[i - 1]![1])) / (pts[i]![1] - pts[i - 1]![1] || 1)
    return NaN
  }
  if (x < 1124) return y > enLinea(RIBERA_I.slice(0, 12), x) + 5
  if (y < 776) return x > 1424 && y > enLinea([...RIBERA_D.slice(0, 5)].reverse(), x) + 5
  return x < 1300 ? x < Math.min(lado(RIBERA_I.slice(11), y), 1112 + Math.max(0, 944 - y) * 0.2) - 6 : x > 1446 + 6
}

const lente = (x: number, y: number, w: number, h: number) => `M${q(x - w)} ${q(y)}q${q(w)} ${-f1(h)} ${q(w) * 2} 0q${-q(w)} ${f1(h * 0.8)} ${-q(w) * 2} 0Z`.replace(/ -/g, '-')
// Estela de la luna: justo debajo de ella, más ancha hacia la orilla.
const ESTELA = [0, 1, 2].map(k => Array.from({ length: 9 }, (_, i) => {
  const t = (i + no(0, 1)) / 9
  return lente(LUNA[0] + no(-1, 1) * (8 + 26 * t), 651 + t * 58, no(6, 20) * (0.6 + t * 0.9), 1.6 + t * 1.6)
}).join('') + (k ? '' : lente(LUNA[0], 650, 26, 2)))
const RIZOS = [0, 1, 2].map(k => Array.from({ length: 8 }, () => {
  const t = Math.pow(ro(), 0.8)
  const y = 654 + t * 340
  const x = y < 716 ? no(-20, 1600) : y < 770 ? no(1090, 1440) : no(1150, 1420)
  return lente(x, y, no(9, 30) * (0.7 + t * 0.8), no(1.2, 2.4) * (0.8 + t))
}).join(''))

const CASAS = ([[1216, 642, 34, 1], [1262, 642, 44, -1], [1306, 643, 30, 1], [1352, 642, 38, 1]] as const).map(([x, y, w, s]) => {
  const [h, t] = [w * 0.24, w * 0.46]
  const p = (a: number, b: number) => `${f1(x + a * w * s)} ${f1(y - b)}`
  return {
    muro: `M${p(-0.42, 0)}L${p(-0.42, h)}L${p(0.42, h)}L${p(0.42, 0)}Z`,
    techo: `M${p(-0.56, h - 1.5)}L${p(-0.3, h + t)}L${p(0.3, h + t)}L${p(0.56, h - 1.5)}Z`,
    luz: `M${p(-0.56, h - 1.5)}L${p(-0.3, h + t)}L${p(-0.12, h + t)}L${p(-0.24, h - 1.5)}Z`,
    ventana: `M${p(-0.26, 1.2)}L${p(-0.26, h - 2.4)}L${p(-0.06, h - 2.4)}L${p(-0.06, 1.2)}ZM${p(0.1, 1.2)}L${p(0.1, h - 2.4)}L${p(0.22, h - 2.4)}L${p(0.22, 1.2)}Z`,
    destello: Array.from({ length: 4 }, (_, i) => lente(x + (i % 2 ? 2 : -3) - 0.1 * w * s, y + 9 + i * 5.5, 6 - i, 1.6)).join(''),
  }
})
const CASAS_SVG = tonos(['muro', 'techo', 'luz', 'ventana'].map(k => CASAS.map(c => c[k as 'muro']).join('')), ['#2c1a35', '#352447', '#5d4672', '#ffbf70'])
const RIO_EJE: P[] = [[900, 668], [1010, 684], [1130, 706], [1230, 744], [1284, 800], [1290, 876], [1284, 1060]]
const KF_RIO = (() => {
  const l = largoDe(RIO_EJE)
  const tot = l.reduce((a, b) => a + b, 0)
  return RIO_EJE.map((p, i) => {
    const pc = (100 * l.slice(0, i).reduce((a, b) => a + b, 0)) / tot
    const e = 0.35 + 0.65 * Math.pow(i / (RIO_EJE.length - 1), 1.3)
    return `${f1(pc)}%{transform:translate(${q(p[0])}px,${q(p[1])}px) scale(${e.toFixed(2)});opacity:${i === 0 ? 0 : 1}}`
  }).join('')
})()
const BALSAS_DEFS = [5, 7].map((k, i) => grupoPetalos(`bo${i}`, k, () => [u(-26, 26), u(-5, 5), u(0, 6.28), u(0.9, 1.4), u(0.5, 0.75)])).join('')
const BALSAS = Array.from({ length: 8 }, (_, i) => ({ g: i % 2, dx: q(u(-20, 20)), d: f1(u(0, 40)) }))

// Puente arqueado en volumen: x a lo largo, z hacia el fondo (0 a 1). Cada pieza sigue la misma curva del tablero.
const PUENTE = (() => {
  const [A, C, B]: [P, P, P] = [[1096, 778], [1268, 640], [1442, 772]]
  const en = ([x, y]: P, h: number, z: number): P => [x + 15 * z, y - h * (1 - 0.06 * z) - 27 * z]
  const sobre = (t: number, h = 0, z = 0) => en(bz(A, C, B, t), h, z)
  const s = (p: P) => `${f1(p[0])} ${f1(p[1])}`
  const corte = (t0: number, t1: number): P[] => { const m = (a: number, b: number): P => [0, 1].map(k => (1 - a) * (1 - b) * A[k]! + ((1 - a) * b + a * (1 - b)) * C[k]! + a * b * B[k]!) as P; return [m(t0, t0), m(t0, t1), m(t1, t1)] }
  const arco = (h0: number, h1: number, z0 = 0, z1 = z0, t0 = h0 > 5 ? 0.008 : 0, t1 = 1 - t0) => {
    const [a, c, b] = corte(t0, t1)
    return `M${s(en(a!, h0, z0))}Q${s(en(c!, h0, z0))} ${s(en(b!, h0, z0))}L${s(en(b!, h1, z1))}Q${s(en(c!, h1, z1))} ${s(en(a!, h1, z1))}Z`
  }
  const TS = [0.015, 0.175, 0.34, 0.5, 0.66, 0.825, 0.985]
  const pie = (t: number, w: number, h0: number, h1: number, z = 0, dx = 0) => { const [x, y] = sobre(t, h0, z); return `M${f1(x - w + dx)} ${f1(y)}V${f1(y - h1 + h0)}h${f1(w * 2)}V${f1(y)}Z` }
  const canto = (t: number, w: number, h0: number, h1: number, z = 0) => { const [x, y] = sobre(t, h0, z); return `M${f1(x + w)} ${f1(y)}v${h0 - h1}l3-2.500v${h1 - h0}Z` }
  const mayores = [TS[0]!, TS[2]!, TS[4]!, TS[6]!]
  const remate = (z: number) => mayores.map(t => { const [x, y] = sobre(t, 40, z); return `M${f1(x - 4)} ${f1(y + 3)}v-3h8v3ZM${f1(x - 2.6)} ${f1(y)}C${f1(x - 8)} ${f1(y - 6)} ${f1(x - 2.5)} ${f1(y - 9)} ${f1(x)} ${f1(y - 14)}C${f1(x + 2.5)} ${f1(y - 9)} ${f1(x + 8)} ${f1(y - 6)} ${f1(x + 2.6)} ${f1(y)}Z` }).join('')
  const brilloR = mayores.map(t => { const [x, y] = sobre(t, 40, 0); return `M${f1(x - 2)} ${f1(y - 2)}C${f1(x - 4.6)} ${f1(y - 6)} ${f1(x - 1.6)} ${f1(y - 8)} ${f1(x - 0.4)} ${f1(y - 11)}L${f1(x - 0.6)} ${f1(y - 2)}Z` }).join('')
  const PT = [0.2, 0.4, 0.6, 0.8]
  const pilar = (t: number, z: number, w: number, dx = 0, an = w * 2) => { const [x, y] = sobre(t, -10, z); return `M${f1(x - w + dx)} ${f1(y)}h${f1(an)}V${806 - 22 * z}h${f1(-an)}Z` }
  const viga = (y: number, z: number, e: number) => { const [a, b] = [sobre(0.2, 0, z)[0] - 11, sobre(0.8, 0, z)[0] + 11]; return `M${f1(a)} ${y - 22 * z}H${f1(b)}v${e}H${f1(a)}Z` }
  const tablas = Array.from({ length: 30 }, (_, i) => (i + 0.5) / 30)
  const cabezas = tablas.filter((_, i) => i % 3 === 1)
  return {
    lejos: `<path d="${PT.map(t => pilar(t, 1, 3.6)).join('')}${viga(766, 1, 4)}" fill="#2a0d18"/>`,
    pilas: `<path d="${PT.map(t => pilar(t, 0, 5.5)).join('')}" fill="url(#pil)"/><path d="${viga(764, 0, 7)}${viga(740, 0, 6).replace(/M[^H]+H[^v]+/, () => `M${f1(sobre(0.4)[0] - 10)} 733H${f1(sobre(0.6)[0] + 10)}`).replace(/H[\d.]+Z$/, `H${f1(sobre(0.4)[0] - 10)}Z`)}" fill="#3a131b"/><path d="${PT.map(t => pilar(t, 0, 5.5, 0, 2.2)).join('')}${viga(764, 0, 1.6)}" fill="#93464a" fill-opacity=".75"/>`,
    atras: `<path d="${arco(26, 23, 1)}${arco(12, 10, 1)}${TS.map(t => pie(t, 2, 0, 37, 1)).join('')}" fill="#571d26"/><path d="${arco(40, 35, 1)}" fill="#74282b"/><path d="${arco(40, 38.6, 1)}" fill="#b35a50"/><path d="${remate(1)}" fill="#6f5136"/>`,
    piso: `<path d="${arco(0, 0, 0, 1)}" fill="url(#tab)"/><path d="${tablas.map(t => { const [a, b] = [sobre(t), sobre(t, 0, 1)]; return `M${q(a[0])} ${q(a[1])}l${q(b[0] - a[0])} ${q(b[1] - a[1])}` }).join('')}" stroke="#2b1118" stroke-width="1.3"/><path d="${arco(5, 0, 0.98)}" fill="#3d141c"/>`,
    reflejo: `<path d="${arco(1, -15)}" fill="url(#vig)"/><path d="${arco(12, 9)}${arco(23, 19.5)}${TS.map(t => pie(t, mayores.includes(t) ? 3.8 : 2.6, -2, 38)).join('')}" fill="url(#ver)"/><path d="${arco(38, 31)}" fill="#ec8468"/>`,
    frente: `<path d="${arco(1, -15)}" fill="url(#vig)"/><path d="${arco(-11, -15)}" fill="#360f17" fill-opacity=".7"/><path d="${arco(2.5, 0)}" fill="#e58a6c"/><path d="${cabezas.map(t => { const [x, y] = sobre(t, -4); return `M${f1(x - 2.6)} ${f1(y)}h5.2v5.200h-5.200Z` }).join('')}" fill="#c98d72"/>` +
      `<path d="${arco(9, 6)}${arco(19.5, 18)}${TS.map(t => canto(t, mayores.includes(t) ? 3.8 : 2.6, 0, mayores.includes(t) ? 40 : 34)).join('')}" fill="#6b2226"/><path d="${arco(12, 9)}${arco(23, 19.5)}" fill="url(#ver)"/><path d="${arco(23, 22)}${arco(12, 11.2)}" fill="#f09a7a" fill-opacity=".6"/><path d="${TS.map(t => pie(t, mayores.includes(t) ? 3.8 : 2.6, -2, mayores.includes(t) ? 40 : 34)).join('')}" fill="url(#ver)"/><path d="${TS.map(t => { const g = mayores.includes(t); const [x, y] = sobre(t, 0); return `M${f1(x - (g ? 3.8 : 2.6))} ${f1(y)}v-${g ? 40 : 32}h1.500V${f1(y)}Z` }).join('')}" fill="#f09a7a" fill-opacity=".6"/>` +
      `<path d="${arco(38, 31)}" fill="url(#pas)"/><path d="${arco(33, 31)}" fill="#5c1c22" fill-opacity=".6"/><path d="${arco(38, 36.4)}" fill="#ffc0a0" fill-opacity=".75"/><path d="${remate(0)}" fill="#a87a45"/><path d="${brilloR}" fill="#f1d08e"/>`,
    aros: PT.flatMap(t => [lente(sobre(t)[0], 806, 14, 3.4), lente(sobre(t, 0, 1)[0], 784, 9, 2.4)]).join(''),
  }
})()

const FAROL_CUERPO = 'M-8 4C-17 7-17 37-8 40H8C17 37 17 7 8 4Z'
const FAROL_COSTILLAS = 'M-13 11Q0 13 13 11M-15 18Q0 20 15 18M-15 26Q0 28 15 26M-13 33Q0 35 13 33'
const FAROL_TAPAS = 'M-7 0h14v5h-14ZM-7 39h14v5h-14ZM-1 44h2v7h-2Z'

const FAROL_DEFS = `<path id="fc" d="${FAROL_CUERPO}"/><path id="fk" d="${FAROL_COSTILLAS}" fill="none"/><path id="ft" d="${FAROL_TAPAS}" fill="#170c12"/><g id="fo"><use href="#fc" fill="#3b2131"/><use href="#fk" stroke="#24121d"/></g><g id="fe"><circle cy="22" r="130" fill="url(#ha)"/><use href="#fc" fill="url(#lu)"/><use href="#fk" stroke="#a8432a" stroke-opacity=".5"/></g>`
const TORO: P = [368, 836]
// Pasto: grupos de matas en <defs> que se repiten a escala según la distancia.
const { r: rg, n: ng } = generador(3370)
const PASTO_DEFS = [0, 1].map(i => {
  let d = ''
  for (let m = 0; m < [4, 3][i]!; m++) {
    const [an, ra] = [ng(0, 6.283), Math.sqrt(ng(0, 1))]
    const [cx, cy, e, k] = [Math.cos(an) * ra * [60, 34][i]!, Math.sin(an) * ra * [15, 8][i]!, ng(0.55, 1.15), Math.round(ng(5, 9))]
    for (let j = 0; j < k; j++) {
      const a = (j - (k - 1) / 2) / k + ng(-0.06, 0.06)
      const [h, l] = [ng(15, 31) * e * (1 - Math.abs(a) * 0.7), a * ng(20, 36) * e]
      const [b, y] = [cx + a * 15 * e, cy + ng(-1, 2) - Math.abs(a) * 4]
      d += `M${q(b - 2)} ${q(y)}Q${q(b + l * 0.25)} ${q(y - h * 0.65)} ${q(b + l)} ${q(y - h)}L${q(b + 2)} ${q(y)}Z`
    }
  }
  return `<path id="h${i}" d="${d}"/>`
}).join('')
const MATA_DEFS = `<path id="h4" d="${Array.from({ length: 6 }, (_, j) => { const [a, h] = [(j - 2.5) / 6, ng(13, 30)]; const [b, l, y] = [a * 5 - 1, a * 36, q(3 - Math.abs(a) * 5)]; return `M${q(b)} ${y}Q${q(b + l * 0.3)} ${q(-h * 0.7)} ${q(b + l)} ${q(-h)}Q${q(b + l * 0.4 + 3)} ${q(-h * 0.4)} ${q(b + 4)} ${y}Z` }).join('')}"/>`
const escalaY = (y: number) => 0.42 + ((y - 700) / 300) * 1.15
const manojo = (x: number, y: number, k = 1) => `<use href="#h${Math.floor(rg() * 2)}" transform="translate(${q(x)} ${q(y)})scale(${+(escalaY(y) * k * 0.5).toFixed(2)})"/>`
const mancha2 = (x: number, y: number) => Math.sin(x * 1.7 + 1.3 * Math.sin(y * 1.1)) * Math.sin(y * 1.9 + 1.1 * Math.sin(x * 0.8 + 2)) 
const ROCAS_RIO = [[1132, 806, 0.5], [1140, 850, 0.34], [1122, 868, 0.62], [1108, 930, 0.86], [1136, 942, 0.42], [1424, 810, 0.4], [1406, 818, 0.24], [1420, 878, 0.56], [1398, 888, 0.28], [1428, 952, 0.76], [1396, 966, 0.4]]
const SITIOS_ROCA = [[536, 711, 0.32], [926, 729, 0.36], [1490, 733, 0.32], [1100, 789, 0.6], [1118, 799, 0.34], [1452, 785, 0.62], ...ROCAS_RIO]
const junto = (x: number, y: number) => SITIOS_ROCA.some(([a, b, e]) => Math.abs(a! - x) < 46 * e! + 10 && y > b! - 30 * e! && y < b! + 26 * e! + 8)
const PASTO = (() => {
  const capas: [number, string][] = [[748, ''], [792, ''], [862, ''], [1010, '']]
  const hechas: P[] = []
  for (let i = 0; i < 4000 && hechas.length < 30; i++) {
    const y = 716 + 284 * Math.pow(rg(), 1.15)
    const x = ng(-20, 1620)
    const e = escalaY(y)
    if (junto(x, y) || !enSuelo(Math.max(-30, x - 50 * e), y) || !enSuelo(x + 50 * e, y) || (x < 420 && x > 60 && y > 860)) continue
    if (mancha2(x / (140 * e), y / (44 * e)) < 0.08 || hechas.some(p => Math.hypot(p[0] - x, (p[1] - y) * 3) < 62 * e)) continue
    hechas.push([x, y])
  }
  hechas.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => { const c = capas.find(c => y < c[0])!; const e = [0.27, 0.36, 0.52, 0.72][capas.indexOf(c)]!; c[1] += `<use href="#h${Math.floor(rg() * 2)}" x="${q(x / e)}" y="${q(y / e)}"/>` })
  return capas.map((c, i) => `<g fill="${['#6b5385', '#574374', '#43325c', '#2c1f42'][i]}" transform="scale(${[0.27, 0.36, 0.52, 0.72][i]})">${c[1]}</g>`).join('')
})()
// Orilla: matas que asoman sobre el agua siguiendo la ribera.
const ORILLA_PASTO = (() => {
  const grupos: Record<string, string> = {}
  ;[RIBERA_I, [...RIBERA_D].reverse()].forEach((p, lado) => {
    const largos = largoDe(p)
    for (let i = 0, d = 0; i < largos.length; d -= largos[i++]!)
      for (; d < largos[i]!; d += (p[i]![1] < 750 ? ng(190, 320) : ng(110, 180))) {
        const [a, b, t] = [p[i]!, p[i + 1]!, d / largos[i]!]
        const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        if (y > 985 || junto(x, y)) continue
        const suelta = y > (lado ? 745 : 762)
        const e = (Math.round(escalaY(y) * (suelta ? ng(0.45, 0.8) : ng(0.42, 0.66)) * 10) / 10 || 0.2).toFixed(1)
        const [px, py] = suelta ? [x + (lado ? 1 : -1) * ng(3, 9), y + 3] : [x, y + 5]
        grupos[e] = (grupos[e] ?? '') + `<use href="#h${suelta ? 4 : Math.floor(rg() * 2)}" x="${q(px / +e)}" y="${q(py / +e)}"/>`
      }
  })
  return Object.entries(grupos).map(([e, h]) => `<g transform="scale(${e})">${h}</g>`).join('')
})()
// Piedras: sombra, canto y cara iluminada desde la luna.
const { n: np } = generador(3380)
const PIEDRAS_DEFS = [0, 1, 2].map(i => {
  const forma = Array.from({ length: 9 }, (_, k): P => {
    const a = (k / 9) * Math.PI * 2
    const f = np(0.82, 1.12)
    return [Math.cos(a) * 40 * f, Math.sin(a) * 24 * f * (Math.sin(a) > 0 ? 0.7 : 1)]
  })
  return `<g id="q${i}"><g transform="translate(0 15)scale(.6)">${tonos(PIEDRAS[i]!, ['#2a1f38', '#54436a', '#8f7ba6'])}</g></g><path id="l${i}" d="${suave(forma.map(([a, b]): P => [a, b * 0.62]))}" fill="url(#losa)"/>`
}).join('')
const pon = (id: string, x: number, y: number, e: number, ey = e) => `<use href="#${id}" transform="translate(${q(x)} ${q(y)})scale(${+e.toFixed(2)}${ey === e ? '' : ` ${+ey.toFixed(2)}`})"/>`
const FONDO_RIO = compacto(
  `<path d="${([[1176, 838, 0.44], [1170, 902, 0.62], [1196, 934, 0.4], [1160, 972, 0.8], [1392, 838, 0.36], [1376, 892, 0.56], [1396, 922, 0.36], [1386, 968, 0.76]] as const).map(([x, y, e]) => mancha(x, y, 40 * e, 13 * e, 7, 0.12)).join('')}" fill="#7c6a92" opacity=".32"/><path d="${CAUCE.sombra}" fill="#0b0719" fill-opacity=".6" filter="url(#sb)"/>`,
)
const MOJADAS = ROCAS_RIO.filter(([x]) => x! > 1127 && x! < 1427)
const REFLEJO_PUENTE = `<use href="#pp"/>${compacto(PUENTE.reflejo)}`
const REFLEJO_ROCAS = compacto(`<path d="${MOJADAS.map(([x, y, e]) => `M${q(x! - 34 * e!)} ${q(y! + 16 * e!)}l${q(16 * e!)} ${q(15 * e!)} ${q(20 * e!)} ${q(4 * e!)} ${q(26 * e!)}-${q(9 * e!)} ${q(10 * e!)}-${q(10 * e!)}Z`).join('')}" fill="#5b4b72" opacity=".45"/><path d="${MOJADAS.map(([x, y, e]) => lente(x! + (x! < 1300 ? 16 : -16) * e!, y! + 19 * e!, 40 * e!, 5 * e!)).join('')}" fill="#cbb2dc" opacity=".3"/>`)
const ROCAS = compacto(`<path d="${SITIOS_ROCA.map(([x, y, e]) => lente(x! + 6 * e!, y! + 15 * e!, 60 * e!, 17 * e!)).join('')}" fill="#0d0714" fill-opacity=".6"/>` + SITIOS_ROCA.map(([x, y, e], i) => pon(`q${i % 3}`, x!, y!, e!)).join(''))
// Losas del sendero hacia el puente, más chicas con la distancia.
const LOSAS = (() => {
  const l = Array.from({ length: 13 }, (_, i) => {
    const [x, y] = bz([470, 1004], [760, 838], [1070, 784], Math.pow(i / 12, 0.82))
    const e = 0.3 + ((y - 776) / 230) * 0.7
    return { i, x: x + (i % 2 ? 18 : -18) * e, y: y + np(-3, 3) * e, a: e * np(0.9, 1.15), e }
  })
  return `<path d="${l.map(o => lente(o.x + o.e, o.y + 6 * o.e, 43 * o.a, 36 * o.e)).join('')}" fill="#150d1d"/>` + l.map(({ i, x, y, a, e }) => pon(`l${i % 3}`, x, y, a * (i % 4 > 1 ? -1 : 1), e) + (i < 9 && i % 2 ? manojo(x - 30 * e, y + 15 * e, 0.6) : '')).join('')
})()
const SENDERO = suave([[400, 1010], [560, 916], [740, 842], [920, 796], [1062, 772], [1094, 780], [960, 822], [820, 872], [690, 946], [620, 1010]])

// Pétalos caídos: mantos de motas que se espesan al centro, bajo las copas y en las orillas.
const { r: rm, n: nm } = generador(3390)
const MANTO_DEFS = (() => {
  const motas = (k: number, abre: number) => {
    let d = ''
    let [px, py] = [0, 0]
    for (let j = 0; j < k; j++) {
      const [a, m] = [nm(0, 6.283), Math.pow(rm(), abre)]
      const [x, y] = [q(Math.cos(a) * 118 * m), q(Math.sin(a) * 25 * m)]
      const [w, h] = [q(nm(0.6, 3.4)), q(nm(-1.4, 1.4))]
      d += `m${x - px} ${y - py}l${w} ${h}`
      ;[px, py] = [x + w, y + h]
    }
    return 'M0 0' + d.replace(/ -/g, '-')
  }
  return `<g id="mt0" fill="none" stroke-width="2.6" stroke-linecap="round"><path d="${motas(50, 0.75)}" stroke="#96507e"/><path d="${motas(40, 0.8)}" stroke="#e2a0be"/></g>`
})()
const NM = 5
const MANTOS = (() => {
  const zonas: [number, number, number, number][] = [
    [150, 906, 1.2, 0], [330, 884, 1.05, 0], [60, 800, 0.95, 1], [230, 838, 1, 0], [1540, 914, 1.15, 0], [1580, 850, 0.9, 1], [420, 930, 1.2, 1], [470, 800, 0.8, 2], [250, 790, 0.8, 1], [130, 748, 0.62, 2],
    [560, 868, 0.9, 3], [360, 744, 0.6, 3], [500, 734, 0.5, 4], [1510, 770, 0.6, 2], [1590, 752, 0.55, 3], [1020, 800, 0.6, 2], [900, 850, 0.8, 3], [1060, 890, 0.8, 1], [1080, 960, 0.9, 2], [1520, 970, 1.2, 1], [240, 960, 1.4, 1], [700, 960, 1.1, 4], [30, 950, 1.2, 2],
  ]
  return Array.from({ length: NM }, (_, e) => zonas.filter(z => z[3] === e).map(([x, y, s]) => `${s >= 1.05 && e < 2 ? `<ellipse cx="${x}" cy="${y}" rx="${q(s * 190)}" ry="${q(s * 34)}" fill="url(#rosa)"/>` : ''}<use href="#mt0" transform="translate(${x} ${y})scale(${rm() < 0.5 ? -s : s} ${f1((rm() < 0.5 ? -s : s) * 0.9)})"/>`).join(''))
})()
// Pétalos detenidos en el agua, pegados a las orillas.
const { n: nq } = generador(3395)
const REMANSO_DEFS = [[34, 8], [17, 24]].map(([rx, ry], i) => `<path id="rq${i}" d="${Array.from({ length: 14 }, () => { const [a, m] = [nq(0, 6.283), Math.pow(nq(0, 1), 0.7)]; return `M${q(Math.cos(a) * rx! * m)} ${q(Math.sin(a) * ry! * m)}l${q(nq(1, 4))} ${q(nq(-1, 1))}` }).join('')}"/>`).join('')
const REMANSO = [[1168, 814, 0.6, 1], [1182, 852, 0.7, 0], [1160, 906, 1, 1], [1184, 938, 0.8, 0], [1150, 976, 1.1, 1], [1408, 812, 0.6, 1], [1392, 884, 0.8, 0], [1412, 918, 0.9, 1], [1420, 976, 1.1, 1], [180, 694, 0.6, 0], [450, 698, 0.8, 0], [620, 711, 0.7, 0], [850, 717, 0.9, 0], [1000, 731, 0.8, 0], [1400, 748, 0.5, 0], [1480, 727, 0.6, 0]].map(([x, y, e, v]) => `<use href="#rq${v}" transform="translate(${x} ${y})scale(${e}${y! < 760 ? ` ${(e! * 0.55).toFixed(2)}` : ''})"/>`).join('')
function jiron(cx: number, cy: number, w: number, h: number) {
  const n = 9
  const arriba = Array.from({ length: n + 1 }, (_, i): P => [cx - w / 2 + (w * i) / n, cy - h * Math.pow(Math.sin((Math.PI * i) / n), 0.7) * u(0.5, 1.3)])
  const abajo = Array.from({ length: n - 1 }, (_, i): P => [cx + w / 2 - (w * (i + 1)) / n, cy + h * 0.35 * Math.sin((Math.PI * (i + 1)) / n) * u(0.4, 1.2)])
  return suave([...arriba, ...abajo])
}
const BRUMAS = [[560, 646, 1100, 18], [1120, 660, 800, 14]].map(([x, y, w, h]) => jiron(x!, y!, w!, h!))
const DISCO = discoLunar(LUNA_R, '#6f5f86')
const PIE_TORO = [[300, 842, 1], [352, 847, 1.1]].map(([x, y, k]) => manojo(x!, y!, k!)).join('')
const PIES = [[-50, 914, 1.3], [20, 930, 1.2], [96, 922, 1.2], [160, 906, 1.1], [1430, 910, 1.1], [1484, 928, 1.2], [1560, 936, 1.2], [1590, 912, 1.2]].map(([x, y, k]) => manojo(x!, y!, k!)).join('')
const PIES_P = [[60, 926, 0.7], [170, 914, 0.6], [1500, 926, 0.7], [1600, 922, 0.6]].map(([x, y, s]) => `<use href="#mt0" transform="translate(${x} ${y})scale(${s})"/>`).join('')

// Error: cinco corrientes de pétalos a distinta altura y distancia. [y, tamaño, parte, llega] en % del evento.
const RACHA_DEFS = grupoPetalos('vn', 18, () => {
  const t = Math.pow(r(), 1.5)
  return [230 - 520 * t, u(-1, 1) * (62 - 34 * t), u(0, 6.28), u(1, 1.8), u(0.7, 1.4)]
})
const CORRIENTES = [[250, 0.7, 4, 76], [430, 1, 0, 60], [590, 1.2, 20, 84], [700, 1.5, 6, 62], [830, 2, 14, 72]] as const
const CSS_RACHA =
  `.vd{opacity:0;animation:vd0 2.6s linear 1 both}${CORRIENTES.map(([y, e, a, b], j) => {
    const en = (t: number) => `${q(a + (b - a) * t)}%`
    const paso = (t: number, dy: number, g: number) => `${en(t)}{transform:translate(${q(-300 * e + (1600 + 600 * e) * t)}px,${y + dy}px)rotate(${g}deg)`
    const s = j % 2 ? 1 : -1
    return `.vd${j}{animation-name:vd${j}}@keyframes vd${j}{${a ? '0%{opacity:0}' : ''}${paso(0, 0, 5 * s)};opacity:1}${paso(0.3, -34 * s, -7 * s)}}${paso(0.62, 22 * s, 6 * s)}}${paso(1, -10 * s, -3 * s)};opacity:1}100%{opacity:0}}`
  }).join('')}` +
  '.ro{opacity:0;animation:ro 2.6s ease-in-out 1 both}@keyframes ro{0%,100%{opacity:0}18%,62%{opacity:.5}}' +
  '.sw.sy{animation:sy 2.6s ease-in-out 1}@keyframes sy{0%,100%{transform:rotate(0)}18%{transform:rotate(-17deg)}33%{transform:rotate(-24deg)}50%{transform:rotate(-12deg)}68%{transform:rotate(7deg)}84%{transform:rotate(-4deg)}}.sw.sx{animation:sx 2.6s ease-in-out 1}@keyframes sx{0%,100%{transform:rotate(0)}14%{transform:rotate(-20deg)}30%{transform:rotate(-9deg)}44%{transform:rotate(-22deg)}62%{transform:rotate(6deg)}80%{transform:rotate(-5deg)}}' +
  '.ap{animation:ap 2.6s linear 1 both}@keyframes ap{0%,10%{opacity:1}15%{opacity:.25}20%{opacity:.8}26%,34%{opacity:.08}39%{opacity:.6}44%,60%{opacity:0}66%{opacity:.5}71%{opacity:.15}84%,100%{opacity:1}}'
const ESQUINA = esquina('ind', 136)
const K_VIENTO = 2.6
// Commit: farolillos que suben por turnos. Un solo reloj para todos: cada animación que termina por su cuenta repinta la escena.
const FAROLILLOS = [[296, 716, 30, -500, 0], [1212, 700, -30, -540, 0.09], [196, 730, 60, -520, 0.16], [1376, 694, 20, -560, 0.23], [1292, 678, -40, -540, 0.285]] as const
const CSS_FAROLILLOS = `.cl{opacity:0;animation:cl0 2.8s linear 1 both}${FAROLILLOS.map(([, , dx, dy, d], j) => {
  const pasos = [[0, 0, 0], [0.14, 1, 3], [0.3, 1, 5], [0.5, 1, 0], [0.75, 0.9, -5], [1, 0, 0]].map(([t, o, g]) => {
    const e = t! * t! * (3 - 2 * t!)
    return `${f1(100 * (d + t! * 0.715))}%{opacity:${o};transform:translate(${q(dx * e)}px,${q(dy * e)}px)rotate(${g}deg)scale(${f1(1 - 0.5 * e)})}`
  })
  return `.cl${j}{animation-name:cl${j}}@keyframes cl${j}{${d ? '0%{opacity:0}' : ''}${pasos.join('')}${d > 0.28 ? '' : '100%{opacity:0}'}}`
}).join('')}`
const CSS_EVENTO: Record<string, string> = {
  fugaz: '.rm{animation:rm 2.4s cubic-bezier(.3,.2,.5,1) 1 forwards}@keyframes rm{from{transform:translate(0,0)}to{transform:translate(-26px,-300px)}}.rg{animation:rg 2.4s linear 1 forwards}@keyframes rg{from{transform:rotate(0)}to{transform:rotate(560deg)}}.rs{opacity:0;animation:rs 2.4s ease-out 1 forwards}@keyframes rs{0%{opacity:0;transform:scale(.4)}15%{opacity:.9}65%{opacity:.75}100%{opacity:0;transform:scale(1.5)}}',
  cometa: CSS_FAROLILLOS,
  rayo: CSS_RACHA,
}

const { r: r2 } = azar(3302)
const v = (a: number, b: number) => a + r2() * (b - a)
const SOLTADA_DEFS = `<defs>${grupoPetalos('ns', 20, i => { const [a, d] = [i * 2.4 + v(-0.5, 0.5), Math.sqrt((i + 0.4) / 20) * v(0.75, 1.3)]; return [Math.cos(a) * 58 * d, Math.sin(a) * 42 * d, v(0, 6.28), v(0.8, 1.3), v(0.8, 1.2)] })}</defs>`
// [x, y, dx, dy, giro, escala, retardo, dx y dy del segundo puñado, que cae con el primero]
const SOLTADA = [[1200, 474, 24, 372, 0, 1.05, 0, 84, 34], [1330, 512, -30, 340, 140, 1.1, 0.12, -78, -24], [1420, 330, -90, 540, 210, 1.15, 0.24, 130, 84], [1552, 640, 24, 262, 250, -0.95, 0.2, 40, -40], [110, 430, 40, 440, 20, 1.05, 0.06, -84, -36], [240, 290, 60, 560, 190, 1.1, 0.18, 120, 26], [430, 260, -80, 610, 300, 1.05, 0.02, 104, 14]]
const BALSA_EV = [[1250, 852, 20, 0.9], [1318, 866, -6, 1], [1392, 884, -30, 0.95], [1290, 838, 6, 0.85]]

// Push o PR: farolitos flotantes. Esperan tapados por el tablero, pasan entre los pilares del medio y salen por el borde de abajo.
const FLOTANTES = [[1236, 0], [1338, 0.07], [1284, 0.14], [1206, 0.21], [1362, 0.27]] as const
const VIAJE = 0.73
const CSS_FLOTANTES = `.na{animation:na0 2.95s linear 1 both}${FLOTANTES.map(([carril, d], j) => {
  const pasos = Array.from({ length: 9 }, (_, k) => {
    const u = k / 8
    const y = 698 + 446 * Math.pow(u, 1.45)
    const giro = (k % 2 ? 3 : -3) * (j % 2 ? 1 : -1) * (k ? 1 : 0)
    return `${f1(100 * (d + VIAJE * u))}%{transform:translate(${f1(1270 + (carril - 1270) * Math.pow(u, 2.2))}px,${f1(y)}px)rotate(${giro}deg)scale(${(0.44 + (y - 698) / 252).toFixed(2)})}`
  })
  if (d) pasos[0] = `0%,${pasos[0]}`
  if (d + VIAJE < 1) pasos[8] = pasos[8]!.replace('%{', '%,100%{')
  return `.na${j}{animation-name:na${j}}@keyframes na${j}{${pasos.join('')}}`
}).join('')}`
const FLOTANTE_DEFS = `<defs><g id="na">${compacto(
  '<ellipse cx="1" cy="20" rx="13" ry="24" fill="url(#ha)"/><path d="M-9 9q10-2.4 20 0q-10 2-20 0ZM-6 16q8-2 15 0q-8 1.600-15 0ZM-7 23q8-1.800 14 0q-7 1.400-14 0ZM-3 30q5-1.400 9 0q-5 1.200-9 0Z" fill="#ffc27c" fill-opacity=".6"/>' +
    '<circle cy="-15" r="46" fill="url(#ha)"/><path d="M-17-3L4 4L19-5L-1-11Z" fill="#2a140f"/><path d="M-17-3L4 4L19-5V-2L4 7.500L-17 0Z" fill="#5e3322"/>' +
    '<path d="M-12-4L4 1V-29L-12-33Z" fill="url(#lu)"/><path d="M4 1L14-5V-34L4-29Z" fill="#d9713c"/><path d="M-12-33L4-29L14-34L-2-38Z" fill="#fff0c4"/><path d="M-12-4L4 1L14-5M-12-33L4-29L14-34L-2-38ZM-12-33V-4M4-29V1M14-34V-5" stroke="#6b2a1a" stroke-width="1.1" stroke-linejoin="round" fill="none"/>',
)}<use href="#fl" transform="translate(-4-16)scale(.9 1)" fill="#c2503a"/></g></defs>`


const KU = 3.2

type Suelta = { atras?: string; frente?: string; css: string; fin: number; tapa?: boolean }
type EscenaK = {
  reposo: P; chat: number; dur: number; tarea: ReturnType<typeof recorrido>; css: string; mano: string; pasos?: string; suelto?: string; polvo: string
  quieto?: string
  paso?: (f: number) => P | null
  suelta?: (f: number, d1: number, t: number) => Suelta
}

// Valores de una tabla de keyframes [porcentaje, ...valores] en la fase f, con la misma interpolación lineal que CSS.
const muestra = (tabla: number[][], f: number) => {
  const p = f * 100
  const i = tabla.findIndex(r => r[0]! >= p)
  if (i <= 0) return tabla[i < 0 ? tabla.length - 1 : 0]!.slice(1)
  const [a, b] = [tabla[i - 1]!, tabla[i]!]
  const u = b[0] === a[0] ? 1 : (p - a[0]!) / (b[0]! - a[0]!)
  return a.slice(1).map((v, j) => v + (b[j + 1]! - v) * u)
}
// Animación de una sola vez que ya lleva t segundos: [segundo, declaraciones].
const unaVez = (nombre: string, t: number, pasos: [number, string][]) => {
  const T = Math.max(0.1, ...pasos.map(p => p[0]))
  return `.${nombre}{animation:${nombre} ${T.toFixed(2)}s linear ${(-t).toFixed(3)}s 1 both}@keyframes ${nombre}{${pasos.map(([seg, d]) => `${+((seg / T) * 100).toFixed(1)}%{${d}}`).join('')}}`
}

// Espera e inactivo atenúan capas de la escena: [opacidad en espera, opacidad en reposo] por capa.
function sosiego(s: Estado, ahoraMs: number, reglas: string[], ops: [number, number][]) {
  const op = (espera: boolean, quieto: boolean) => ops.map(([e, q]) => (espera ? e : quieto ? q : 1))
  const ahora = op(s.espera, s.inactivo)
  const antes = op(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const paso = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  ahora.forEach((o, i) => o !== antes[i] && reglas.push(paso(`xq${i}`, `opacity:${antes[i]}`)))
  return (i: number, html: string) => (ahora[i] === 1 && antes[i] === 1 ? html : `<g class="xq${i}" opacity="${ahora[i]}">${html}</g>`)
}

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], k: EscenaK) {
  reglas.push(CLAWD_CSS)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-duration:1.6s;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp" style="--x:${-6 - i * 5}px;animation-duration:${(2.18 - i * 0.06).toFixed(2)}s;animation-delay:${retrasoEvento(s, ahoraMs)(0.42 + i * 0.06)}" rx="${7 + i * 2}" ry="${4 + i}" fill="${k.polvo}"/></g>`).join('')
      return `<g class="kxr" ${retEv}>${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  const corto = !enTarea(s) && s.tareaMs > 0
  const f = faseAlParar(s, k.dur)
  const desde = k.tarea.lugar(f)
  const paso = corto ? (k.paso?.(f) ?? null) : null
  const t = Math.max(0, (ahoraMs - s.tareaMs) / 1000)
  const ida = paso ? paseo('kv1', [desde[0] - paso[0], desde[1] - paso[1]], [0, 0], s.tareaMs, ahoraMs) : null
  const vuelta = corto ? paseo('kv', paso ?? desde, k.reposo, s.tareaMs, ahoraMs, ida?.dur ?? 0) : null
  const suelta = paso && k.suelta ? k.suelta(f, ida!.dur, t) : null
  const devuelve = !!vuelta?.vivo || (suelta !== null && t < suelta.fin)
  if (enTarea(s)) {
    reglas.push(k.tarea.css + k.css, `[class^=kt]{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm">${k.pasos ?? ''}<use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g>${k.mano}</g>`
    principal = `<g transform="translate(${k.reposo[0]} ${k.reposo[1]})"><g class="kt">${escalaK(KU, sombra())}${evento(escalaK(KU, cuerpo))}</g></g>${k.suelto ?? ''}`
  } else if (devuelve) {
    reglas.push(vuelta!.css + (ida?.css ?? '') + (suelta?.css ?? ''))
    const rumbo = paso && ida!.vivo && Math.abs(paso[0] - desde[0]) > 4 ? paso[0] - desde[0] : k.reposo[0] - (paso ?? desde)[0]
    const cuerpo = `${escalaK(KU, sombra())}${evento(escalaK(KU, sprite({ anda: vuelta!.vivo ? vuelta!.restante : false, mira: Math.sign(rumbo) || k.chat })))}`
    principal = (suelta?.atras ?? '') + figura(k.reposo, ida?.vivo ? `<g class="kv1">${cuerpo}</g>` : cuerpo, vuelta!.vivo ? 'kv' : '') + (suelta?.frente ?? '')
  } else {
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${k.chat}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? `<g transform="translate(-6 -6)"><path d="M0 0h7v3H5v1H4V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>` : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(k.reposo, `${escalaK(KU, sombra())}${evento(escalaK(KU, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }

  if (!enTarea(s) && k.quieto && !(devuelve && suelta?.tapa)) principal = k.quieto + principal

  return principal
}
const PRADO = 757
const FAROL_K: P = [310, PRADO]
const CUBO_K: P = [252, PRADO]
const BARRIDO = [306, 288, 270, 252]
const D_TAREA = 15
const TAREA = recorrido('kt', [[0, ...FAROL_K, -1], [0.04, ...FAROL_K, -1], [0.08, ...CUBO_K, -1], [0.12, ...CUBO_K, 1], [0.2, BARRIDO[0]!, PRADO, 1], [0.23, BARRIDO[0]!, PRADO, -1], [0.29, BARRIDO[1]!, PRADO, -1], [0.33, BARRIDO[1]!, PRADO, -1], [0.39, BARRIDO[2]!, PRADO, -1], [0.43, BARRIDO[2]!, PRADO, -1], [0.49, ...CUBO_K, -1], [0.59, ...CUBO_K, 1], [0.66, ...FAROL_K, 1], [0.7, ...FAROL_K, -1], [1, ...FAROL_K, -1]], D_TAREA)
const montonEn = (x: number, op: number, e: number) => `transform:translate(${x - 42}px,${PRADO + 1}px) scale(${e});opacity:${op}`
const ESCOBA_APOYADA = '<g transform="translate(0 -37)"><path d="M233 795l-3-13" stroke="#3a2a1a" stroke-width="1"/><path d="M230 783l-5-38" stroke="#8a6a3e" stroke-width="2" stroke-linecap="round"/><path d="M228 797l2-15h4l4 15z" fill="#a8864e"/></g>'
const CUBO_SVG = `<g transform="translate(0 -37)"><ellipse cx="214" cy="797" rx="17" ry="2.6" fill="#07030699"/><path d="M201 775h26l-2 21h-22z" fill="#4a3226"/><path d="M202 781h24M203 790h22" stroke="#2a1a12" stroke-width="1.4"/><path d="M200 773h28v3h-28z" fill="#5e4232"/><path d="M204 773c3-3 7-4 10-2c3-2 7-1 10 2z" fill="#e9a6c4"/></g>`
const ESCOBA_KF = [[0, 0], [8, 0], [12, 1], [55, 1], [59, 0], [100, 0]]
const BARRE_KF = [[0, 0], [23, 0], [26, -8], [29, 4], [33, 0], [36, -8], [39, 4], [43, 0], [46, -8], [49, 4], [52, 0], [100, 0]]
const MONTON_KF = [[0, BARRIDO[0]! - 42, 795, 0.4, 0], [20, BARRIDO[0]! - 42, 795, 0.4, 0], [23, BARRIDO[0]! - 42, 795, 0.5, 0.4], [33, BARRIDO[1]! - 42, 795, 0.7, 0.8], [39, BARRIDO[2]! - 42, 795, 0.85, 1], [49, CUBO_K[0] - 42, 795, 1, 1], [52, 214, 778, 1, 1], [55, 214, 782, 0.8, 0], [100, 214, 782, 0.8, 0]]
const ESCOBA_MANO = (giro: number) => `<g transform="rotate(${+giro.toFixed(1)} 1.5 4.5)"><path d="M-2.6 7L2.6-3.6" stroke="#8a6a3e" stroke-width=".6" stroke-linecap="round"/><path d="M-6.8 10l1.4-3.6h2.8l1.2 3.6z" fill="#a8864e"/></g>`
const MONTON = '<use href="#p1" x="-4" y="-2"/><use href="#p3" x="2" y="-3"/><use href="#p0" x="5" y="0"/><use href="#p4" x="-6" y="1"/><use href="#p2" x="0" y="1"/>'
const CLAWD_FAROL: EscenaK = {
  reposo: FAROL_K,
  chat: 1,
  dur: D_TAREA,
  tarea: TAREA,
  css:
    `.ktk{animation:ktk ${D_TAREA}s linear infinite}@keyframes ktk{0%,8%{opacity:0}12%,55%{opacity:1}59%,100%{opacity:0}}` +
    `.ktj{animation:ktj ${D_TAREA}s linear infinite}@keyframes ktj{0%,8%{opacity:1}12%,55%{opacity:0}59%,100%{opacity:1}}` +
    `.ktb{transform-origin:1.5px 4.5px;animation:ktb ${D_TAREA}s linear infinite}@keyframes ktb{0%,23%,33%,43%,52%,100%{transform:none}26%,36%,46%{transform:rotate(-8deg)}29%,39%,49%{transform:rotate(4deg)}}` +
    `.ktf{animation:ktf ${D_TAREA}s linear infinite}@keyframes ktf{0%,20%{${montonEn(BARRIDO[0]!, 0, 0.4)}}23%{${montonEn(BARRIDO[0]!, 0.4, 0.5)}}29%,33%{${montonEn(BARRIDO[1]!, 0.8, 0.7)}}39%,43%{${montonEn(BARRIDO[2]!, 1, 0.85)}}49%{${montonEn(CUBO_K[0], 1, 1)}}52%{transform:translate(214px,778px);opacity:1}55%,100%{transform:translate(214px,782px) scale(.8);opacity:0}}`,
  mano: '<g class="ktk"><g class="ktb"><path d="M-2.6 7L2.6-3.6" stroke="#8a6a3e" stroke-width=".6" stroke-linecap="round"/><path d="M-6.8 10l1.4-3.6h2.8l1.2 3.6z" fill="#a8864e"/></g></g>',
  suelto: `<g class="ktj">${ESCOBA_APOYADA}</g><g class="ktf" opacity="0">${MONTON}</g>`,
  quieto: ESCOBA_APOYADA,
  paso: f => (muestra(ESCOBA_KF, f)[0]! > 0 ? CUBO_K : null),
  suelta: (f, d1, t) => {
    const o = +muestra(ESCOBA_KF, f)[0]!.toFixed(2)
    const [x, y, e, po] = muestra(MONTON_KF, f) as [number, number, number, number]
    const en = (p: P, op: number) => `transform:translate(${+p[0].toFixed(1)}px,${p[1]}px);opacity:${op}`
    const monton = (dx: number, op: number) => `transform:translate(${+(x + dx).toFixed(1)}px,${y - dx / 3}px) scale(${+e.toFixed(2)});opacity:${op}`
    return {
      atras: `<g class="kvj" opacity="${1 - o}">${ESCOBA_APOYADA}</g>`,
      frente: `<g class="kvb"><g transform="scale(${KU})translate(-8.5-10)">${ESCOBA_MANO(muestra(BARRE_KF, f)[0]!)}</g></g>` + (po > 0 ? `<g class="kvm">${MONTON}</g>` : ''),
      css:
        unaVez('kvb', t, [[0, en(TAREA.lugar(f), o)], [d1, en(CUBO_K, o)], [d1 + 0.4, en(CUBO_K, 0)]]) +
        unaVez('kvj', t, [[0, `opacity:${1 - o}`], [d1, `opacity:${1 - o}`], [d1 + 0.4, 'opacity:1']]) +
        (po > 0 ? unaVez('kvm', t, [[0, monton(0, +po.toFixed(2))], [1.2, monton(24, 0)]]) : ''),
      fin: Math.max(d1 + 0.4, po > 0 ? 1.2 : 0),
      tapa: true,
    }
  },
  polvo: '#e9a6c4',
}

// Letrero: cartel de madera con techo de corteza en capas; lo clava `esquina` abajo a la izquierda.
const LETRERO_DEFS =
  `<path id="fl" d="${FLOR}"/>` +
  '<linearGradient id="tabla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#66433f"/><stop offset="1" stop-color="#3d262c"/></linearGradient><linearGradient id="techo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#38283f"/><stop offset=".8" stop-color="#5b4569"/><stop offset="1" stop-color="#443250"/></linearGradient>'
const LETRERO = compacto(
  '<path d="M13 20h12v500H13ZM227 20h12v500H227Z" fill="#23151d"/><path d="M20 20h5v500H20ZM234 20h5v500H234Z" fill="#4a3038"/>' +
  '<path d="M9 30L243 31L244 77L8 78ZM8 82L244 81L243 128L9 127Z" fill="url(#tabla)"/>' +
  '<path d="M9 30H243L243.5 43C160 47 90 46 8.7 42Z" fill="#1d1019" opacity=".55"/>' +
  '<path d="M12 68C70 64 120 72 176 69C120 75 70 68 12 70ZM150 40C190 43 220 39 240 41C218 43 190 47 150 42ZM30 88C80 91 130 86 186 89C130 90 80 95 30 90ZM70 122C130 118 190 125 240 121C190 128 130 122 70 124Z" fill="#2a161c" opacity=".5"/>' +
  '<path d="M20 73C60 72 90 75 130 74.500C90 77 60 75 20 74.500ZM120 84C160 83 200 85 236 84C200 87 160 85 120 85.500Z" fill="#a8786c" opacity=".35"/>' +
  '<path d="M-14 31C8 28 26 19 40 8H212C226 19 244 28 266 31C258 37 244 38 232 37H20C8 38-6 37-14 31Z" fill="#170d18"/>' +
  '<path d="M-14 31C8 28 26 19 40 8H212C226 19 244 28 266 31C246 33.5 238 32 222 31H30C14 32 6 33.5-14 31Z" fill="url(#techo)"/>' +
  '<path d="M2 27C12 23 22 18 30 13H222C230 18 240 23 250 27C236 26.5 228 24.5 218 23.500H34C24 24.5 16 26.5 2 27ZM30 13C34 10 37 8 40 6H212C215 8 218 10 222 13C216 14.5 212 14 206 13.500H46C40 14 36 14.5 30 13Z" fill="#a78bb8" fill-opacity=".2"/><path d="M52 9l-5 14M81 9l-3 14M99 9l-2 14M136 9v14M158 9l1 14M190 9l4 14M206 9l5 14M34 24l-6 6M64 24l-3 7M112 24l-1 7M147 24v7M181 24l2 7M224 24l5 6" stroke="#1c1122" stroke-opacity=".45" stroke-width="1.1" fill="none"/>' +
  '<path d="M36 7C37 2 41 0 46 0H206C211 0 215 2 216 7C212 9 208 9 204 8.500H48C44 9 40 9 36 7Z" fill="#33223f"/><path d="M40 4C42 1.5 44 1 47 1H205C208 1 210 1.5 212 4C160 3 92 3 40 4Z" fill="#75608a"/>' +
  '<use href="#p1" x="66" y="16"/><use href="#p3" x="78" y="21"/><use href="#p0" x="176" y="14"/><use href="#p4" x="236" y="26"/><use href="#p2" x="22" y="24"/>' +
  `<g transform="translate(27 56)"><use href="#fl" transform="scale(1.7)" fill="#d9779f"/><use href="#fl" transform="scale(1.2)" fill="#ffc4d9"/><path d="M0-3.500V0L3.3-1M0 0L2 2.800M0 0L-2 2.800M0 0L-3.3-1" stroke="#b0416f" fill="none"/></g>` +
  '<circle cx="27" cy="105" r="21" fill="url(#ha)"/><g transform="translate(27 92.5)scale(.58)"><use href="#fc" fill="url(#lu)"/><use href="#fk" stroke="#a8432a" stroke-opacity=".6"/><use href="#ft"/></g>',
)

// Detalles sueltos que `podado` puede quitar: van con nombre para citarlos tal como quedan escritos.
const DETALLE = {
  cerros: compacto(`<path d="${CERROS.sombra}" fill="#1f1238" fill-opacity=".36"/><path d="${CERROS.luz}" fill="#a07fc0" fill-opacity=".2"/>`),
  volcan: compacto(`<path d="${VOLCAN.luz}" fill="#cbb6e4" fill-opacity=".2"/>`),
  sombra: compacto(`<path d="${MUSGO.sombra}" fill="#120a1c" fill-opacity=".42"/>`),
  brillo: compacto(`<path d="${MUSGO.brillo}" fill="url(#mu2)"/>`),
  orilla: `<path d="${ORILLA.luz}" fill="#574070"/>`,
  medio: `<path d="${ORILLA.medio}" fill="#33214a"/>`,
  pasto: compacto(PASTO),
}
const nubeDe = (i: number) => tonos([...NUBES[i]!.masa, ...NUBES[i]!.tonos], i % 2 ? ['#6b4f8a55', '#523c70', '#614888', '#7f66a4', '#a78fc6'] : ['#4a386a55', '#33264f', '#43336a', '#625089', '#9583b8'])
const NUBES_HTML = `<g filter="url(#nb)">${nubeDe(0)}${nubeDe(2)}${nubeDe(3)}</g>`
const NUBES_BAJA = `<g filter="url(#nb)">${nubeDe(1)}</g>`
const HORIZONTE = compacto(`<path d="${VOLCAN.masa}" fill="url(#g1)"/><path d="${VOLCAN.nieve}" fill="#a294c6" fill-opacity=".85"/><path d="${VOLCAN.sombra}" fill="#241844" fill-opacity=".34"/>${DETALLE.volcan}${NUBES_BAJA}<rect y="500" width="1600" height="150" fill="url(#nie)"/>` +
  `<path d="${CERROS.masa}" fill="url(#g2)"/>${DETALLE.cerros}<rect y="560" width="1600" height="90" fill="url(#ni2)"/>`)
const COSTA = `<g id="cr"><g id="or"><path d="${ORILLA.masa}" fill="#1e1230"/>${DETALLE.medio}${DETALLE.orilla}</g><use href="#or" x="810"/>` + compacto(CASAS_SVG + `<path d="${PAGODA.d}" fill="#1b0f2c"/><path d="${PAGODA.luces}" fill="#ffc06e"/></g><path d="M293 630l3-7h52l3 7z" fill="#33244a"/><path d="M296 623l3-2.5h46l3 2.5zM313 630l2-9h14l2 9z${PAGODA.claro}" fill="#6a5288"/><path d="M314 627h16M314.6 624.4h14.8" stroke="#33244a" stroke-width=".9"/>`) + tonos([SETOS.masa, SETOS.luz], ['#1a0f2a', '#45315c']) + `<path d="${BOSQUETES.ramas}" fill="#24132e"/>`
const COPAS_L = BOSQUETES.etapas.map((e, i) => `<g id="cl${i}">${tonos(e, ['#8c5078', '#d796b8'])}</g>`).join('')
const COSTA_DEFS = `<g id="co">${COSTA}</g>${COPAS_L}`
// Capas quietas: se arman una sola vez y con los trazos en coordenadas relativas.
const DEFS = compacto(
  `<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="650" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#080814"/><stop offset=".35" stop-color="#171230"/><stop offset=".66" stop-color="#35224e"/><stop offset=".88" stop-color="#5d3560"/><stop offset="1" stop-color="#7a4468"/></linearGradient><radialGradient id="halo"><stop offset="0" stop-color="#efe2ff" stop-opacity=".5"/><stop offset=".13" stop-color="#d3bdf2" stop-opacity=".26"/><stop offset=".32" stop-color="#b295dc" stop-opacity=".12"/><stop offset=".62" stop-color="#9a78c8" stop-opacity=".04"/><stop offset="1" stop-color="#9a78c8" stop-opacity="0"/></radialGradient>${defsLuna('#f6effb', '#e1d5ec')}<linearGradient id="velo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b89ccc" stop-opacity=".5"/><stop offset=".45" stop-color="#7d628f" stop-opacity=".28"/><stop offset="1" stop-color="#5a4272" stop-opacity="0"/></linearGradient><linearGradient id="g1" x1="0" y1="410" x2="0" y2="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4b3870"/><stop offset="1" stop-color="#6f466f"/></linearGradient><linearGradient id="g2" x1="0" y1="525" x2="0" y2="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#38234e"/><stop offset="1" stop-color="#5a3560"/></linearGradient><linearGradient id="g3" x1="0" y1="560" x2="0" y2="645" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#251638"/><stop offset="1" stop-color="#3a2146"/></linearGradient><linearGradient id="nie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4f7c" stop-opacity="0"/><stop offset="1" stop-color="#8a5680" stop-opacity=".85"/></linearGradient><linearGradient id="ni2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a78" stop-opacity="0"/><stop offset="1" stop-color="#93608c" stop-opacity=".7"/></linearGradient><linearGradient id="esp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b4c78" stop-opacity=".25"/><stop offset="1" stop-color="#5c3b6b"/></linearGradient><linearGradient id="mu1" x1="0" y1="700" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7a6291" stop-opacity=".5"/><stop offset="1" stop-color="#5a4570" stop-opacity=".3"/></linearGradient><linearGradient id="mu2" x1="0" y1="700" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a68bbd" stop-opacity=".42"/><stop offset="1" stop-color="#7d6595" stop-opacity=".24"/></linearGradient><filter id="bh" x="-.3" y="-.2" width="1.6" height="1.4"><feGaussianBlur stdDeviation="17"/></filter><filter id="mb" x="0" y="-.1" width="1" height="1.2" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="3.5 1.6"/></filter><filter id="nb" x="-.05" y="-.3" width="1.1" height="1.6" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.6"/></filter><filter id="bm" x="-.2" y="-2" width="1.4" height="5"><feGaussianBlur stdDeviation="9"/></filter><filter id="bs" x="-.1" y="-.2" width="1.2" height="1.4"><feGaussianBlur stdDeviation="9"/></filter><linearGradient id="agua" x1="0" y1="643" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a2347"/><stop offset=".07" stop-color="#7b4c78"/><stop offset=".22" stop-color="#5c3b6b"/><stop offset=".5" stop-color="#45335f"/><stop offset="1" stop-color="#332853"/></linearGradient><linearGradient id="hon" x1="0" y1="740" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#241a44" stop-opacity="0"/><stop offset=".35" stop-color="#1c1539" stop-opacity=".8"/><stop offset="1" stop-color="#0b0820" stop-opacity=".95"/></linearGradient><linearGradient id="par" x1="0" y1="750" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#35274a"/><stop offset="1" stop-color="#1c1329"/></linearGradient><linearGradient id="prado" x1="0" y1="696" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#46355a"/><stop offset=".16" stop-color="#352747"/><stop offset=".5" stop-color="#281c37"/><stop offset="1" stop-color="#170f20"/></linearGradient><linearGradient id="loma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b527f" stop-opacity=".5"/><stop offset=".4" stop-color="#4c3862" stop-opacity=".22"/><stop offset="1" stop-color="#4c3862" stop-opacity="0"/></linearGradient><linearGradient id="losa" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#857096"/><stop offset="1" stop-color="#4b3b5c"/></linearGradient><linearGradient id="senda" x1="0" y1="770" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4c3a58" stop-opacity=".75"/><stop offset="1" stop-color="#2b1f36" stop-opacity=".6"/></linearGradient><radialGradient id="rosa"><stop offset="0" stop-color="#e58bb4" stop-opacity=".34"/><stop offset=".5" stop-color="#d47aa6" stop-opacity=".16"/><stop offset="1" stop-color="#d47aa6" stop-opacity="0"/></radialGradient><radialGradient id="claro"><stop offset="0" stop-color="#e9d2f4" stop-opacity=".3"/><stop offset=".5" stop-color="#c9a8dc" stop-opacity=".11"/><stop offset="1" stop-color="#c9a8dc" stop-opacity="0"/></radialGradient><radialGradient id="pie"><stop offset="0" stop-color="#08040b" stop-opacity=".85"/><stop offset=".55" stop-color="#08040b" stop-opacity=".45"/><stop offset="1" stop-color="#08040b" stop-opacity="0"/></radialGradient><linearGradient id="vig" x1="0" y1="705" x2="0" y2="790" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a83e33"/><stop offset="1" stop-color="#571a1f"/></linearGradient><linearGradient id="ver" x1="1098" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b94a3c"/><stop offset="1" stop-color="#86302c"/></linearGradient><linearGradient id="pas" x1="1098" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ec8468"/><stop offset=".45" stop-color="#d9634c"/><stop offset="1" stop-color="#a03c33"/></linearGradient><linearGradient id="fus"><stop offset="0" stop-color="#77668f"/><stop offset=".2" stop-color="#9a88b3"/><stop offset=".5" stop-color="#4d4062"/><stop offset="1" stop-color="#1e152b"/></linearGradient><linearGradient id="tab" x1="1098" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6e3f3c"/><stop offset=".45" stop-color="#a06a58"/><stop offset="1" stop-color="#54282a"/></linearGradient><linearGradient id="pil" x1="0" y1="715" x2="0" y2="806" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#26090f"/><stop offset="1" stop-color="#4e1b20"/></linearGradient><radialGradient id="lu" cx=".45" cy=".45" r=".65"><stop offset="0" stop-color="#fff0c4"/><stop offset=".45" stop-color="#ffab5c"/><stop offset="1" stop-color="#c24a2c"/></radialGradient><radialGradient id="ha"><stop offset="0" stop-color="#ffb06a" stop-opacity=".45"/><stop offset=".3" stop-color="#ff9a6a" stop-opacity=".16"/><stop offset="1" stop-color="#ff8a7a" stop-opacity="0"/></radialGradient><filter id="sb" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="4"/></filter>${ARBOLES.map((t, i) => `<path id="t${i}" d="${t.madera.join('')}"/><clipPath id="ct${i}"><use href="#t${i}"/></clipPath>`).join('')}` +
  COSTA_DEFS + `<g id="pp">${PUENTE.pilas}</g>` +
  RAMOS_DEFS + BROTES_DEFS + MATA_DEFS + PASTO_DEFS + PIEDRAS_DEFS + MANTO_DEFS + REMANSO_DEFS + PETALOS + CAIDAS_DEFS + BALSAS_DEFS + FAROL_DEFS + LETRERO_DEFS,
)
// Linterna de piedra: prismas hexagonales vistos un poco desde arriba, fuste redondo y techo de aristas curvas. La luna da por la izquierda.
const TORO_HTML = (() => {
  const caras: string[] = ['', '', '', '']
  const X = -2
  const prisma = (y0: number, w0: number, y1: number, w1: number) => {
    const [a, b] = [w0 * 0.15, w1 * 0.15]
    caras[2] += `M${f1(X + w0 / 2)} ${y0}L${f1(X + w0)} ${f1(y0 - a)}L${f1(X + w1)} ${f1(y1 - b)}L${f1(X + w1 / 2)} ${y1}Z`
    caras[1] += `M${f1(X - w0 / 2)} ${y0}H${f1(X + w0 / 2)}L${f1(X + w1 / 2)} ${y1}H${f1(X - w1 / 2)}Z`
    caras[0] += `M${f1(X - w0 / 2)} ${y0}L${f1(X - w0)} ${f1(y0 - a)}L${f1(X - w1)} ${f1(y1 - b)}L${f1(X - w1 / 2)} ${y1}Z`
    caras[3] += `M${f1(X - w1)} ${f1(y1 - b)}L${f1(X - w1 / 2)} ${y1}H${f1(X + w1 / 2)}L${f1(X + w1)} ${f1(y1 - b)}L${f1(X + w1 / 2)} ${f1(y1 - 2 * b)}H${f1(X - w1 / 2)}Z`
  }
  const aro = (y: number, w: number, h: number) => `<path d="M${X - w} ${y}Q${X} ${y + w * 0.34} ${X + w} ${y}V${y - h}H${X - w}Z" fill="url(#fus)"/><path d="M${X - w} ${y - h}Q${X} ${f1(y - h + w * 0.34)} ${X + w} ${y - h}Q${X} ${f1(y - h - w * 0.34)} ${X - w} ${y - h}Z" fill="#75638f"/>`
  prisma(6, 38, -4, 36)
  prisma(-7, 30, -17, 23)
  prisma(-88, 17, -101, 31)
  prisma(-101, 32, -106, 32)
  prisma(-109, 19, -141, 19)
  return compacto(
    `${['#8573a0', '#4d4062', '#261c35', '#75638f'].map((c, i) => `<path d="${caras[i]}" fill="${c}"/>`).reverse().join('')}<path d="M${X - 11} -22C${X - 9} -40 ${X - 9} -70 ${X - 10} -88H${X + 10}C${X + 9} -70 ${X + 9} -40 ${X + 11} -22Q${X} -17 ${X - 11} -22Z" fill="url(#fus)"/>${aro(-21, 14, 4)}${aro(-52, 12.5, 5)}` +
      '<path d="M-11.500-136H7.500V-112H-11.500Z" fill="#2b2039"/><path d="M-9-134H5V-114H-9Z" fill="#0b080d"/><path d="M-18-133l4 2v13l-4-3zM10-131l4-2v12l-4 3z" fill="#150e1e"/>' +
      // alero, faldones y aristas
      '<path d="M-54-145Q-40-137-28-132Q-2-136 24-132Q36-137 50-145L27-140H-31Z" fill="#0e0914"/><path d="M50-149C47-143 38-140 26-135.500L24-132C36-136 47-139 50-149ZM-28-132Q-2-136 24-132L26-136.500Q-2-140-30-136.500Z" fill="#2f243f"/>' +
      '<path d="M-54-150C-51-143-42-140-30-136.500C-19-144-9-156-4-172C-14-157-32-146-48-145C-51-146-53-147-54-150Z" fill="#8d7ba8"/><path d="M-30-136.500Q-2-140 26-136.500C15-144 5-156 0-172H-4C-9-156-19-144-30-136.500Z" fill="#544769"/><path d="M26-136.500C38-140 47-143 50-150C49-147 47-146 44-145C28-146 10-157 0-172C5-156 15-144 26-136.500Z" fill="#2b2039"/>' +
      '<path d="M-30-136.500C-19-144-9-156-4-172L-2.600-171C-8-155-17-143-27-136.800ZM-54-150C-52-144-42-141-28-132L-30-136.500C-42-140-51-143-54-150Z" fill="#b5a4cb"/><path d="M24.500-137C14-144 4-157 0-171" stroke="#77668f" stroke-width="1.2" fill="none"/>' +
      '<path d="M-9-171H5L3-176H-7Z" fill="#544769"/><path d="M-9-171H-3V-176H-7Z" fill="#8d7ba8"/><path d="M-5-176C-12-183-5-190-2-197C1-190 8-183 1-176Z" fill="#4d4062"/><path d="M-5-176C-12-183-5-190-2-197C-3-189-6-183-3-176Z" fill="#9886b2"/>' +
      '<path d="M-24-140Q-16-146-12-153Q-8-149-9-144Q-14-143-16-139.500ZM-36-1Q-30-7-20-3Q-14-6-8-3L-12 1Q-20 0-23 4Q-30 1-36 3Z" fill="#5b6a63" fill-opacity=".62"/><path d="M-14-13l4-1M8-1l3 4M-12-78l3 3" stroke="#1b1226" stroke-opacity=".7" fill="none"/>',
  )
})()
const LUNA_HTML = `<circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="430" fill="url(#halo)"/><g transform="translate(${LUNA[0]} ${LUNA[1]})">${DISCO}</g>`
const LAGO = `<rect y="640" width="1600" height="370" fill="url(#agua)"/>`
const VELO_LAGO = compacto(`<rect y="645" width="1600" height="110" fill="url(#esp)"/><path d="${AGUA.rizada}" fill="#c9a3cf" fill-opacity=".16"/><ellipse cx="${LUNA[0]}" cy="676" rx="150" ry="46" fill="url(#claro)"/><ellipse cx="1260" cy="880" rx="190" ry="120" fill="url(#rosa)"/><ellipse cx="1370" cy="730" rx="130" ry="50" fill="url(#rosa)"/><path d="${CASAS.map(c => c.destello).join('')}" fill="#ffc27c" opacity=".6"/>`)
const BRUMA = compacto(`<g filter="url(#bm)" fill="#d8b0d4" opacity=".2">${BRUMAS.map(d => `<path d="${d}"/>`).join('')}</g>`)
const TIERRA = compacto(
  `<path id="bk" d="${BANCO_I}${BANCO_D}" stroke="#1a1028" stroke-width="9" stroke-opacity=".4" filter="url(#sb)"/><use href="#bk" fill="url(#prado)" stroke="none" filter="none"/><path d="${CAUCE.pared}" fill="url(#par)"/><path d="${CAUCE.luz}" fill="#6b567f" fill-opacity=".34"/><g fill="#3a2b4c">${ORILLA_PASTO}</g>` +
  `<g filter="url(#mb)">${DETALLE.sombra}<path d="${MUSGO.luz}" fill="url(#mu1)"/>${DETALLE.brillo}</g><ellipse cx="300" cy="742" rx="330" ry="60" fill="url(#claro)"/><path d="${SENDERO}" fill="url(#senda)" filter="url(#bs)"/>` +
  `${DETALLE.pasto}<g fill="#46345a">${LOSAS}</g>`,
)
const PUENTE_HTML = compacto(
  `<ellipse cx="1100" cy="796" rx="40" ry="10" fill="url(#pie)"/><ellipse cx="1450" cy="792" rx="40" ry="10" fill="url(#pie)"/><ellipse cx="1098" cy="774" rx="44" ry="13" fill="url(#pie)"/><ellipse cx="1462" cy="768" rx="44" ry="14" fill="url(#pie)"/>${pon('l0', 1080, 770, 0.5) + pon('l2', 1470, 764, 0.52)}<g fill="#574374">${manojo(1064, 786, 1.1) + manojo(1090, 756, 0.9) + manojo(1482, 776, 1)}</g>${PUENTE.lejos}<use href="#pp"/><path d="${PUENTE.aros}" fill="#c9a2cf" opacity=".4"/>${PUENTE.atras}${PUENTE.piso}${PUENTE.frente}`,
)
const RIZOS_D = RIZOS.map(relativo)
const ESTELA_D = ESTELA.map(relativo)

// Ayudantes: uno asa dango con su abanico, otro sacude el farol de piedra y otro caza pétalos con una red.
const BRASERO = '<g transform="translate(-4 0)"><path d="M-9.4 5.4H-.6L-2 10H-8z" fill="#8a5a56"/><path d="M-9.4 5.4H-5V10H-8z" fill="#a9766c"/><path d="M-10 4.2H0V6H-10z" fill="#c4937f"/><path d="M-8.8 3.6H-1.2V4.4H-8.8z" fill="#ff8f45"/><path d="M-11.6 2.3H1v.6H-11.6z" fill="#dcc193"/><circle cx="-8" cy="2.4" r="1.6" fill="#f29abd"/><circle cx="-5" cy="2.4" r="1.6" fill="#fff2ea"/><circle cx="-2" cy="2.4" r="1.6" fill="#a8c787"/></g>'
const TAREAS: Tarea[] = [
  {
    sitio: [284, 713],
    ciclo: 3,
    cabeza: [17.5, -10],
    carga: BRASERO,
    faena: `<circle cx="-9" cy="4" r="15" fill="url(#ha)"/>${BRASERO}`,
    mano: '<g class="ya yb0"><g id="yt0"><path d="M1.6 5.4L.6 6-1.4 2.4-.6 1.8z" fill="#c9a06a"/><path d="M-1-3.4C1 -2 1.4 .6 .2 2.2C-1.4 3.4-4 2.8-5.2 1C-6.4-1.2-5.6-3.6-3.8-4.2C-2.8-4.5-1.8-4.2-1-3.4z" fill="#f6e6ee"/><path d="M-2.4-2.4l.8 1.4 1.4.2-1 1 .2 1.4-1.4-.6-1.4.6.2-1.4-1-1 1.4-.2z" fill="#e27aa4"/></g></g>',
    efecto: '<g class="yh yb0" opacity=".3"><path transform="translate(-4 0)" d="M-6 0C-8-3-4-5-6-8C-8-11-5-12-6-15C-3-12-6-10-4-8C-2-5-6-3-4.6Z" fill="#d9c8e6"/></g>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,50%,100%{transform:none}25%,75%{transform:rotate(-3deg)}}.ya{animation-name:ya;transform-origin:1px 5.6px}@keyframes ya{0%,25%,50%,75%,100%{transform:none}12%,37%,62%,87%{transform:rotate(-34deg)}}.yh{animation-name:yh;transform-origin:-5px 0}@keyframes yh{0%,100%{opacity:.3;transform:none}50%{opacity:.6;transform:translateY(-2px)scale(1.2,1.1)}}',
  },
  {
    sitio: [304, 818],
    ciclo: 2.6,
    espejo: true,
    mano: '<g class="yk yb1"><g id="yt1"><path d="M1.8 5.2L.9 6-6.6-3.2-6-3.8z" fill="#b98c55"/><path d="M-5.6-4.6C-4.8-6.4-6-9.4-8.6-11.4C-8.8-9.6-9.4-9-10.6-10.4C-10.6-8.6-11.4-8-12.8-8.6C-12-7-12.4-6-13.6-5.8C-11.4-3.6-8-2.4-6.4-3.4z" fill="#efe4f4"/><path d="M-13.6-5.8C-11.4-3.6-8-2.4-6.4-3.4C-8.4-4-10-4.8-12.4-6.4z" fill="#b8a3c8"/></g></g>',
    efecto: '<g class="yf yb1" opacity="0"><use href="#p1" transform="translate(-13-7)scale(.42)"/><use href="#p3" transform="translate(-10-10)scale(.36)"/><use href="#p4" transform="translate(-14-2)scale(.4)"/></g>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,100%{transform:none}30%,70%{transform:translateX(-1px)rotate(-5deg)}50%{transform:rotate(2deg)}}.yk{animation-name:yk;transform-origin:1.4px 5.6px}@keyframes yk{0%,100%{transform:none}15%,45%,75%{transform:rotate(-26deg)}30%,60%{transform:rotate(16deg)}}.yf{animation-name:yf}@keyframes yf{0%,14%{opacity:0;transform:none}20%{opacity:1;transform:none}70%{opacity:1;transform:translate(-3px,9px)rotate(-20deg)}84%,100%{opacity:0;transform:translate(-4px,14px)rotate(-30deg)}}',
  },
  {
    sitio: [346, 886],
    ciclo: 3.6,
    mano: '<g class="yn yb2"><g id="yt2"><path d="M1.8 6.4L.8 7-7.2-11-6.4-11.4z" fill="#a87c4a"/><path d="M-12.4-12C-12.4-6-9.6-2.6-7-3C-5-4-3.8-8-2.8-13.6z" fill="#efe2f6" fill-opacity=".42"/><path d="M-12.8-11.6C-12-14.6-4-16.6-2.4-13.8C-2.8-11-10.8-9.4-12.8-11.6zM-11.8-11.8C-10-10.6-4.4-11.8-3.4-13.6C-5-14.8-11-13.4-11.8-11.8z" fill="#d9b27c" fill-rule="evenodd"/></g></g>',
    efecto: '<g class="yp yb2" opacity="0"><use href="#p0" transform="translate(-9-25)scale(.45)"/><use href="#p2" transform="translate(-6-28)scale(.4)"/><use href="#p5" transform="translate(-11-29)scale(.36)"/></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,10%,90%,100%{transform:none}30%{transform:rotate(5deg)}46%{transform:translate(-2px,-3px)rotate(-6deg)}60%{transform:translateX(-1px)}}.yn{animation-name:yn;transform-origin:1.3px 6.7px}@keyframes yn{0%,10%,90%,100%{transform:none}30%{transform:rotate(30deg)}46%{transform:rotate(-14deg)}60%{transform:rotate(-6deg)}}.yp{animation-name:yp}@keyframes yp{0%,8%{opacity:0;transform:none}18%{opacity:1;transform:translateY(2px)}48%{opacity:1;transform:translateY(11px)}58%{opacity:0;transform:translateY(15px)}100%{opacity:0;transform:translateY(15px)}}',
  },
]
const SALIDA = -60

// La app descarta una escena de más de 131 072 caracteres tras reescribir el marcado. Solo un salto de contexto con evento
// y ayudantes a la vez se acerca: ahí se sueltan, en este orden, los detalles que menos se ven.
const TOPE = 129_600
const SOBRA = [REFLEJO_ROCAS, FONDO_RIO, DETALLE.pasto, DETALLE.cerros, CORTEZA[0]!, CORTEZA[1]!, DETALLE.volcan, DETALLE.orilla, DETALLE.brillo, DETALLE.sombra, DETALLE.medio]
const reescrito = (svg: string) => {
  const css = svg.indexOf('</style>') - svg.indexOf('<style>')
  return 1700 + 1.015 * (svg.length + 6.8 * (svg.split('/>').length - 1) + 0.3 * css)
}
function podado(svg: string) {
  for (const pieza of SOBRA) {
    if (reescrito(svg) < TOPE) break
    svg = svg.replace(pieza, '')
  }
  return svg
}

export function cerezos(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const reloj = relojFase(s, ahoraMs)
  const fase = (...a: Parameters<typeof reloj>) => reloj(...a).replace(/-?\d*\.\d+/g, v => String(+(+v).toFixed(2)).replace(/^(-?)0\./, '$1.')).replace('animation-duration', '--t').replace('animation-delay', '--r')
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const ret = `style="animation-delay:${retraso()}"`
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
  const calma = sosiego(s, ahoraMs, reglas, [[0, 0.35]])

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)

  const fl = unionItems(NE, c, cA, c !== cA)
  if (fl.total > fl.desde) reglas.push(fl.sale ? pasoC('xbo', 'opacity:1') : pasoC('xbi', 'opacity:0'))
  // En una transición, cada pieza dispersa abriría su propia capa: un fondo casi invisible junta las que solo están trasladadas.
  const fondo = (zona: string) => `<path d="${zona}" fill-opacity=".002"/>`
  const porEtapa = (un: { desde: number; total: number; sale: boolean }, clase: string, zona: string, html: (e: number) => string, detras = false) => {
    const capas = Array.from({ length: un.total }, (_, e) => html(e))
    const orden = (l: string[]) => (detras ? l.reverse() : l).join('')
    const cambian = orden(capas.slice(un.desde))
    return { quietas: orden(capas.slice(0, un.desde)), cambian: cambian && `<g class="${clase}${un.sale ? 'o' : 'i'}"${un.sale ? ' opacity="0"' : ''}>${fondo(zona)}${cambian}</g>` }
  }
  // Lo que ya está tapado antes y después de la transición no se dibuja.
  const oculto = fl.desde === 0 && !fl.sale && fl.total >= NE - 1 ? fl.total : fl.desde
  const ZONA = ['M-60-40H680V700H-60z', 'M1060 60h560v680h-560z']
  const flores = (a: number, detras: boolean) => {
    const { brotes, ramos } = FLORACION[a]!
    return porEtapa(fl, 'xb', ZONA[a]!, e => (e === 0 ? (detras ? [] : brotes) : ramos.filter(m => (m.t === 'a') === detras && m.etapa === e)).filter(m => m.tapa >= oculto).map(m => m.html).join(''), detras)
  }
  const et = unionItems(5, c, cA, c !== cA)
  if (et.total > et.desde) reglas.push(et.sale ? pasoC('xco', 'opacity:1') : pasoC('xci', 'opacity:0'))
  const copas = porEtapa(et, 'xc', 'M0 590h1520v60H0z', e => `<use href="#cl${e}"/>`)
  const lejanos = copas.quietas + copas.cambian
  const mn = unionItems(NM, c, cA, c !== cA)
  if (mn.total > mn.desde) reglas.push(mn.sale ? pasoC('xmo', 'opacity:1') : pasoC('xmi', 'opacity:0'))
  const suelo = porEtapa(mn, 'xm', 'M-40 710h1680v290H-40z', e => MANTOS[e]!)
  const mantos = suelo.quietas + suelo.cambian

  const lz = unionItems(FAROLES.length, E, Ea, E !== Ea)
  if (lz.total > lz.desde) reglas.push(lz.sale ? pasoL('xlo', 'opacity:1') : pasoL('xli', 'opacity:0'))
  const conLuz = (i: number, html: string) => {
    const rango = ORDEN_LUZ.indexOf(i)
    if (rango >= lz.total) return ''
    return rango < lz.desde ? html : lz.sale ? `<g class="xlo" opacity="0">${html}</g>` : `<g class="xli">${html}</g>`
  }
  const sacude = ev === 'rayo' ? ` sx` : ''
  const faroles = [0, 1].map(a =>
    FAROLES.map((f, i) => {
      if (f.arbol !== a) return ''
      const [hx, hy] = f.p
      const L = f.cuerda
      const luz = conLuz(i, `<g class="pu" style="${fase(f.pulso * 2, 2, f.d, 2)}"><use href="#fe" y="${L}"/></g>`)
      return `<g class="sw${sacude && (i % 2 ? ' sy' : sacude)}" style="transform-origin:${q(hx)}px ${q(hy)}px;${ev === 'rayo' ? `animation-delay:${retraso()}` : fase(f.dur * 2, 2, f.d, 2)}"><g transform="translate(${q(hx)} ${q(hy)})scale(${f.s})"><path d="M0 0V${L}" stroke="#140a10" stroke-width="1.4"/><use href="#fo" y="${L}"/>${luz && ev === 'rayo' ? `<g class="ap" ${ret}>${luz}</g>` : luz}<use href="#ft" y="${L}"/></g></g>`
    }).join(''),
  )
  const charcos = FAROLES.map((f, i) => (f.arbol === 0 || i === 6 ? conLuz(i, `<ellipse cx="${q(f.p[0])}" cy="${f.arbol ? 800 : 776}" rx="140" ry="34" fill="url(#ha)" opacity=".42"/>`) : '')).join('')
  const reflejos = FAROLES.map((f, i) => {
    const x = f.p[0]
    if (f.arbol === 0 || x > 1420) return ''
    return conLuz(i, `<path class="dl dw" d="${f.onda}" style="${fase(5, K_VIENTO, i, 2)}"/>`)
  }).join('')

  const vc = (v: number) => 0.12 + 0.88 * v
  const cp = unionItems(NC, vc(c), vc(cA), c !== cA)
  if (cp.total > cp.desde) reglas.push(cp.sale ? pasoC('xpo', 'opacity:1') : pasoC('xpi', 'opacity:0'))
  const caida = (k: (typeof CAIDAS)[number]) =>
    `<g transform="translate(${k.x} ${k.y})"><g class="pc" style="--dx:${k.dx}px;--dy:${k.dy}px;${fase(k.dur, K_VIENTO, k.d)}"><g class="pf" style="${fase(k.ds * 2, K_VIENTO, k.d2, 2)}"><use href="#pq${k.g % 3}"/></g></g></g>`
  const caidasNuevas = CAIDAS.slice(cp.desde, cp.total).map(caida).join('')
  const caidas = CAIDAS.slice(0, cp.desde).map(caida).join('') + (caidasNuevas && (cp.sale ? `<g class="xpo" opacity="0">${caidasNuevas}</g>` : `<g class="xpi">${caidasNuevas}</g>`))
  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const rafaga = extras ? `<g class="xe" opacity="${w1}">${CAIDAS.slice(NC).map(caida).join('')}</g>` : ''

  const bs = unionItems(BALSAS.length, vc(c), vc(cA), c !== cA)
  if (bs.total > bs.desde) reglas.push(bs.sale ? pasoC('xro', 'opacity:1') : pasoC('xri', 'opacity:0'))
  const balsas = BALSAS.slice(0, bs.total)
    .map((b, i) => {
      const html = `<g class="bl" style="${fase(40, K_VIENTO, b.d)}"><g transform="translate(${b.dx} 0)"><use href="#bo${b.g}"/></g></g>`
      return i < bs.desde ? html : bs.sale ? `<g class="xro" opacity="0">${html}</g>` : `<g class="xri">${html}</g>`
    })
    .join('')

  const estrellas = ESTRELLAS.map((e, g) => `<path class="e" style="${fase([5, 7, 9][g % 3]!, 1, g * 1.7)}" d="${e.d}" stroke-width="${e.w}"/>`).join('')
  const rizos = RIZOS_D.map((d, i) => `<path class="ag" d="${d}" style="${fase([9, 11, 14][i]!, K_VIENTO, i * 2.3, 2)}"/>`).join('')
  const estela = ESTELA_D.map((d, i) => `<path class="es" d="${d}" style="${fase([5, 6.4, 8][i]!, K_VIENTO, i * 1.7, 2)}"/>`).join('')

  const arbolHtml = (a: number, base: P, dur: number) => {
    const [sombra, flor] = [flores(a, true), flores(a, false)]
    const tallos = TALLOS[a]![oculto]!
    const cuerpo = `${sombra.quietas}${tallos.finas}<use href="#t${a}" fill="#1b0f1d"/><g clip-path="url(#ct${a})"><use href="#t${a}" fill="#745173"/><use href="#t${a}" fill="#1b0f1d" transform="translate(${a ? 5 : -5} 4)" filter="url(#sb)"/>${CORTEZA[a]}</g>
${tallos.yemas}${flor.quietas}`
    return `<g class="sa" style="transform-origin:${base[0]}px ${base[1]}px;${fase(dur * 2, K_VIENTO, a * 3, 2)}">${sombra.cambian}${flor.cambian && fondo(ZONA[a]!)}${cuerpo}${flor.cambian}${faroles[a]}</g>`
  }

  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))
  // Tests: la cámara de fuego del tōrō brilla verde si pasan o parpadea en rojo si fallan.
  const cPrueba = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : ''
  if (cPrueba) reglas.push(`.tz{opacity:0;animation:tz 2.4s ease-in-out 1 both}@keyframes tz{${ev === 'aprueba' ? '0%{opacity:0}14%,24%{opacity:1}38%{opacity:.25}50%,58%{opacity:.9}80%,100%{opacity:0}' : '0%{opacity:0}7%,13%{opacity:1}21%{opacity:.1}29%,35%{opacity:1}43%{opacity:.1}51%,60%{opacity:1}82%,100%{opacity:0}'}}`)
  const prueba = cPrueba && `<defs><radialGradient id="tzg"><stop offset="0" stop-color="${cPrueba}" stop-opacity=".75"/><stop offset=".3" stop-color="${cPrueba}" stop-opacity=".26"/><stop offset="1" stop-color="${cPrueba}" stop-opacity="0"/></radialGradient></defs><g class="tz" style="animation-delay:${retraso()}"><circle cy="-124" r="70" fill="url(#tzg)"/><path d="M-9-134H5V-114H-9Z" fill="${cPrueba}"/><path d="M-4-117C-6-122-2-127-2-130C0-126 3-122 1-117Z" fill="#fff" opacity=".7"/></g>`
  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(0-124)', 125, `<ellipse cy="137" rx="104" ry="13" fill="url(#leg)"/><path d="M-9-10H5V10H-9Z" fill="${AMBAR}"/><path d="M-4 7C-6 2-2-3-2-6C0-2 3 2 1 7Z" fill="#fff0cc"/>`)
  const toro =`<g transform="translate(${TORO[0]} ${TORO[1]}) scale(1.12)">
${TORO_HTML}<g class="xt" opacity="${w1}"><circle cy="-124" r="62" fill="url(#ha)"/><path d="M-9-134H5V-114H-9Z" fill="#ffc678"/><path d="M-4-117C-6-122-2-127-2-130C0-126 3-122 1-117Z" fill="#fff2cf"/></g>${prueba}${llamada}</g>`

  const remolino = (x: number, y: number) =>
    `<g transform="translate(${x} ${y})"><g class="rm" ${ret}><g class="rg" ${ret}><g class="rs" ${ret}>${Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * Math.PI * 2
      const rad = 8 + (i % 4) * 9
      return `<use href="#p${i % 6}" transform="translate(${q(Math.cos(a) * rad)} ${q(Math.sin(a) * rad * 0.45)}) rotate(${i * 47}) scale(1.4)"/>`
    }).join('')}</g></g></g></g>`
  const linterna = (x: number, y: number, j: number) =>
    `<g transform="translate(${x} ${y})"><g class="cl cl${j}" ${ret}><circle r="90" fill="url(#ha)"/><path d="M-15-21C-5-24 5-24 15-21L12 19C4 21-4 21-12 19Z" fill="url(#lu)"/><path d="M-12 19C-4 21 4 21 12 19L11 22C4 23.5-4 23.5-11 22Z" fill="#7a2a18"/><path d="M-3 22Q0 27 3 22Z" fill="#fff0c4"/></g></g>`
  const soltada =
    ev === 'compacta'
      ? `${SOLTADA_DEFS}<g style="--k:${retraso()}">${SOLTADA.map(([x, y, dx, dy, g, e, d, x2, y2]) => `<g transform="translate(${x} ${y})"><g class="nk" style="--dx:${dx}px;--dy:${dy}px;--d:${d}"><use href="#ns" transform="rotate(${g}) scale(${e})"/><use href="#ns" transform="translate(${x2} ${y2})rotate(${g! + 130})scale(${e})"/></g></g>`).join('')}</g>`
      : ''
  const balsaEv = ev === 'compacta' ? `<g style="--k:${retraso()}">${BALSA_EV.map(([x, y, dx, e]) => `<g transform="translate(${x} ${y}) scale(${e})"><g class="nr" style="--dx:${dx}px"><use href="#ns" transform="scale(1.1 .48)"/></g></g>`).join('')}</g>` : ''
  const flotantes = ev === 'envio' ? FLOTANTE_DEFS + FLOTANTES.map((_, j) => `<g class="na na${j}" ${ret}><use href="#na"/></g>`).reverse().join('') : ''
  if (ev === 'compacta')
    reglas.push(
      // terminan junto con la transición del contexto (3,5 s): un solo repintado
      '.nk{opacity:0;animation:nk calc(3.5s - var(--d)*1s) ease-in-out calc(var(--k) + var(--d)*1s) 1 both}@keyframes nk{0%{opacity:0;transform:translate(0,0) scale(.5)}9%{opacity:1}26%{transform:translate(calc(var(--dx)*.4),calc(var(--dy)*.3)) scale(1.05) rotate(-10deg)}45%{opacity:1;transform:translate(var(--dx),var(--dy)) scale(.9,.45) rotate(3deg)}62%,100%{opacity:0;transform:translate(var(--dx),calc(var(--dy) + 30px)) scale(.9,.4) rotate(3deg)}}',
      '.nr{opacity:0;animation:nr 3.5s linear var(--k) 1 both}@keyframes nr{0%,31%{opacity:0;transform:translate(0,0) scale(.8)}46%{opacity:1}69%{opacity:.9}83%,100%{opacity:0;transform:translate(var(--dx),90px) scale(1.3)}}',
    )

  const evento =
    ev === 'fugaz'
      ? remolino(322, 806)
      : ev === 'cometa'
        ? FAROLILLOS.map(([x, y], j) => linterna(x, y, j)).join('')
        : ev === 'rayo'
          ? `<defs>${RACHA_DEFS}</defs><rect class="ro" ${ret} width="1600" height="1000" fill="#0b0718"/>${CORRIENTES.map(([, e], j) => `<g class="vd vd${j}" ${ret}><use href="#vn" transform="scale(${j === 1 ? -e : e} ${j % 2 ? e : -e})"/></g>`).join('')}`
          : soltada
  if (ev && CSS_EVENTO[ev]) reglas.push(CSS_EVENTO[ev]!)
  if (ev === 'envio') reglas.push(CSS_FLOTANTES)

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="234" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="234" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const indicador = `<g class="ind">
${LETRERO}
<text x="46" y="63" class="et">${etq.contexto}</text>${valor(66, s.contexto, s.contextoTxt, 0, fundeC)}
<text x="46" y="114" class="et">${etq.limite}</text>${valor(117, s.limite, s.limiteTxt, 1, fundeL)}
</g>`

  const ayuda = s.clawd ? cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, 2.3, ev === 'cometa' || ev === 'envio' ? retraso() : '') : ''
  const clawd = s.clawd ? CUBO_SVG + escenaClawd(s, ahoraMs, ev, reglas, CLAWD_FAROL) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
${DEFS}</defs><style>
.e{stroke:#fff;stroke-linecap:round;animation:tw 0s ease-in-out infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:.9}}
.sa{animation:sa 0s ease-in-out infinite alternate}@keyframes sa{from{transform:rotate(-.4deg)}to{transform:rotate(.5deg)}}
.sw{animation:sw 0s ease-in-out infinite alternate}@keyframes sw{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg)}}
.pu{animation:pu 0s ease-in-out infinite alternate}@keyframes pu{from{opacity:.82}to{opacity:1}}
.pc{animation:pc 0s linear infinite}@keyframes pc{0%{opacity:0;transform:translate(0,0)}12%{opacity:1}84%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.pf{transform-box:fill-box;transform-origin:50% 50%;animation:pf 0s ease-in-out infinite alternate}@keyframes pf{from{transform:translateX(-14px) rotate(-18deg)}to{transform:translateX(14px) rotate(18deg)}}
.bl{opacity:0;animation:bl 0s linear infinite}@keyframes bl{${KF_RIO}96%{opacity:1}100%{opacity:0}}
.ag{fill:#d9c4f0;animation:ag 0s ease-in-out infinite alternate}@keyframes ag{from{opacity:.05;transform:translateX(-8px)}to{opacity:.32;transform:translateX(8px)}}
.es{fill:#fbeeff;animation:es 0s ease-in-out infinite alternate}@keyframes es{from{opacity:.35;transform:translateX(-3px)}to{opacity:.85;transform:translateX(3px)}}
.nu{animation:nu 0s ease-in-out infinite alternate}@keyframes nu{from{transform:translateX(-40px)}to{transform:translateX(40px)}}
.bz{animation:bz 0s ease-in-out infinite alternate}@keyframes bz{from{transform:translateX(-70px)}to{transform:translateX(70px)}}
.dl{fill:#efe4ff;animation:dl 0s ease-in-out infinite alternate}@keyframes dl{from{opacity:.1}to{opacity:.6}}.dl.dw{fill:#ffb877}
.et{font:600 13px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.5px;fill:#ecc8d8}.va{font:700 23px 'Segoe UI',system-ui,sans-serif;fill:#fff1f6;text-anchor:end}
.e,.sa,.sw,.pu,.pc,.pf,.bl,.ag,.es,.nu,.bz,.dl{animation-duration:var(--t);animation-delay:var(--r)}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}
${LUNA_HTML}
<g class="nu" style="${fase(90, 1, 0, 2)}" fill="url(#velo)">${NUBES_HTML}</g>
${HORIZONTE}
${LAGO}<g transform="matrix(1 0 0 -.8 0 1161)"><use href="#cr"/>${copas.quietas}</g>${VELO_LAGO}<use href="#co"/>${lejanos}
<path d="${CAUCE.hondo}" fill="url(#hon)" filter="url(#bh)"/>${estela}<g transform="matrix(1 0 0 -.8 0 1451)" opacity=".36">${REFLEJO_PUENTE}</g>${rizos}${reflejos}
<g stroke="#efb0ca" stroke-width="2.8" stroke-linecap="round" fill="none" opacity=".85">${REMANSO}</g>${balsas}${balsaEv}
<g class="bz" style="${fase(70, K_VIENTO, 0, 2)}">${BRUMA}</g>
${FONDO_RIO}${REFLEJO_ROCAS}${TIERRA}${flotantes}${PUENTE_HTML}
${charcos}${mantos}
${ROCAS}
<ellipse cx="376" cy="838" rx="74" ry="15" fill="url(#pie)"/>${clawd}${toro}${ayuda}<g fill="#3d2d50">${PIE_TORO}</g>
<ellipse cx="86" cy="902" rx="200" ry="30" fill="url(#pie)"/><ellipse cx="1548" cy="904" rx="190" ry="30" fill="url(#pie)"/>
${ev === 'cometa' ? evento : ''}${arbolHtml(0, BASE_I, 9)}${arbolHtml(1, BASE_D, 11)}<circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="330" fill="url(#halo)" opacity=".5"/>
<g fill="#2a1d37">${PIES}</g>${PIES_P}
${calma(0, caidas + rafaga)}${ev === 'cometa' ? '' : evento}
${indicador}
</svg>`
  return podado(svg)
}
