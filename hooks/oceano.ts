import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, paseo, recorrido, retrasoTarea, sprite, zetas } from './clawd.ts'
import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, fundidoFijo, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'

const { r, n } = azar(23)

type P = [number, number]
const f1 = (v: number) => +v.toFixed(1)
const xy = (p: P) => `${f1(p[0])} ${f1(p[1])}`
const linea = (pts: P[]) => pts.map(xy).join('L')
const xi = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
const lineaI = (pts: P[]) => pts.map(xi).join('L')
const al = (a: number) => (r() * 2 - 1) * a
const lente = (x: number, y: number, w: number, h: number) => `M${f1(x - w)} ${f1(y)}Q${f1(x)} ${f1(y - h)} ${f1(x + w)} ${f1(y)}Q${f1(x)} ${f1(y + h)} ${f1(x - w)} ${f1(y)}Z`

const suavizar = (pts: P[]) => {
  const m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  let d = `M${xy(m(pts[pts.length - 1]!, pts[0]!))}`
  pts.forEach((p, i) => (d += `Q${xy(p)} ${xy(m(p, pts[(i + 1) % pts.length]!))}`))
  return d + 'Z'
}

function quebrar(claves: P[], amp: number): P[] {
  let pts = claves
  for (let k = 0; k < 2; k++) {
    const sig: P[] = [pts[0]!]
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1])
      sig.push([(a[0] + b[0]) / 2 + al(amp * largo), (a[1] + b[1]) / 2 + al(amp * largo)], b)
    }
    pts = sig
  }
  return pts
}

const K_TRABAJO = 2.5
const HZ = 34
const LUNA: P = [360, 190]
const BX = 236
const FX = 1330
const FY = 388
const TT = FY - 82
const LY = TT - 11
const ESC = 1.45
const real = (y: number) => f1(FY + (y - FY) * ESC)
const LYR = real(LY)

const ESTRELLAS = Array.from({ length: 74 }, (_, i) => ({ x: n(0, 1600), y: n(8, 560), r: n(0.5, 1.5), c: i % 3, d: n(0, 9) })).filter(e => Math.hypot(e.x - LUNA[0], e.y - LUNA[1]) > 80)
const PLANCTON = Array.from({ length: 70 }, () => ({ x: n(0, 1560), f: n(0, 1), r: n(1, 2), dur: n(4, 9), d: n(0, 9) }))
const BURBUJAS = Array.from({ length: 56 }, () => ({ x: r() < 0.55 ? n(40, 470) : n(900, 1120), r: n(1.2, 3.2), dx: n(-26, 26), dur: n(8, 15), d: n(0, 15) }))

const PEZ = 'M17 0C13-5.6 4-8.4-4-7C-9-6.2-13-3.4-16-1.2L-23-7.5C-22-3.5-21.4-1.2-21.4 0C-21.4 1.2-22 3.5-23 7.5L-16 1.2C-13 3.4-9 6.2-4 7C4 8.4 13 5.6 17 0ZM-3-7.1C-1-10.6 3-11.8 7.4-11.2C5.2-9.8 4-8.5 3.6-7.4Z'
const CARDUMENES = [
  { f: 0.16, esc: 0.5, dur: 58, d: 0, der: true, k: 16, cerca: false },
  { f: 0.58, esc: 0.42, dur: 70, d: 31, der: false, k: 20, cerca: false },
  { f: 0.38, esc: 0.66, dur: 44, d: 12, der: true, k: 13, cerca: true },
  { f: 0.7, esc: 0.58, dur: 50, d: 40, der: false, k: 15, cerca: true },
].map(c => ({
  ...c,
  peces: Array.from({ length: c.k }, () => {
    const x = n(-120, 120)
    return { x, y: f1(al(26) * (1 - Math.abs(x) / 200) + 10 * Math.sin(x / 40)), e: n(0.72, 1.08) }
  }),
}))

const DELFIN = 'M74 2C66-1 58-3 50-3C42-12 26-17 8-17C4-28-6-34-14-34C-10-26-8-19-9-15C-30-12-48-6-60 0L-78-12C-77-4-76 1-72 4C-76 8-78 13-80 20L-60 9C-40 15-14 17 10 15C14 22 22 25 26 20C24 17 23 14 24 12C38 10 50 8 58 6C64 6 70 5 74 2Z'

const TIBURON = 'M-80 4C-74-6-56-12-30-14L-6-16L6-44C10-36 14-24 22-15C40-13 56-9 66-5L92-30C88-14 84-4 84 0L96 16C82 10 72 6 64 5C44 10 20 14-2 14L-10 26C-14 20-18 16-24 13C-46 12-66 10-80 4Z'

const fondo = (x: number) => 926 + 7 * Math.sin(x / 130 + 0.6) + 4 * Math.sin(x / 47 + 2) - Math.max(0, x - 900) * 0.025
const BALLENA = 'M-122 2C-122-12-104-27-66-31C-16-35 34-28 76-15C98-9 110-6 120-4L120 4C100 10 64 20 22 25C-30 31-80 28-104 19C-117 14-122 8-122 2Z'
const ALETA = 'M-62 13C-54 28-38 44-20 52C-30 40-40 26-46 14Z'
const JOROBA = 'M24-27C33-37 42-38 49-25Z'
const COLA = 'M114 0C128-4 146-7 164-4C152 0 144 3 138 4C128 5 120 3 114 0Z'
const BRILLOS_MOJADO = Array.from({ length: 22 }, () => ({ x: n(1170, 1590), f: n(0, 1), w: n(10, 34), op: n(0.25, 0.6) }))

const ARENA = (() => {
  const pts: P[] = []
  for (let x = -20; x <= 1620; x += 20) pts.push([x, fondo(x)])
  return `M${linea(pts)}V1000H-20Z`
})()
const ARRECIFE = (() => {
  const pts = quebrar([[-20, 904], [90, 884], [170, 896], [260, 870], [330, 892], [420, 900], [560, 890], [700, 904], [820, 886], [930, 898], [1010, 880], [1100, 900]], 0.05)
  return `M${linea(pts)}V960H-20Z`
})()
const ONDULAS = Array.from({ length: 12 }, () => {
  const x = n(20, 1560)
  return lente(x, fondo(x) + n(14, 60), n(16, 46), n(0.8, 1.6))
}).join('')
const PIEDRAS = [[300, 34, 24], [588, 22, 14], [966, 30, 20], [1112, 52, 34], [1162, 26, 16], [1392, 30, 20], [1534, 44, 28]].map(([x, w, h]) => {
  const y = fondo(x!) + 8
  const forma: P[] = [[-1, 0.3], [-0.92, -0.4], [-0.6, -0.86], [-0.12, -1], [0.38, -0.9], [0.8, -0.52], [1, 0.3]].map(([u, v]) => [x! + u! * w! + al(w! * 0.08), y + v! * h! + al(h! * 0.08)])
  const borde = forma.slice(0, 5)
  const luz = `M${linea(borde)}L${linea(borde.map((p, k): P => [p[0] + w! * 0.1 * (k < 3 ? 1 : 0.3), p[1] + h! * (k ? 0.2 : 0.05)]).reverse())}Z`
  return { d: `M${linea(forma)}L${x! + w!} ${y + 14}H${x! - w!}Z`, luz }
})

const ROCA_P = quebrar(
  [[990, 1010], [1046, 952], [1090, 902], [1110, 846], [1126, 786], [1140, 724], [1152, 666], [1166, 610], [1178, 556], [1192, 504], [1206, 462], [1224, 430], [1246, 408], [1270, 396], [1290, 390], [1360, 388], [1430, 390], [1462, 380], [1504, 370], [1556, 360], [1614, 352], [1680, 348]],
  0.045,
).map((p): P => (Math.abs(p[0] - 1360) < 76 && p[1] < 410 ? [p[0], FY] : p))
const ROCA = `M${linea(ROCA_P)}L1680 1010Z`
const bordeRoca = (y: number) => {
  for (let i = 1; i < ROCA_P.length; i++) {
    const [a, b] = [ROCA_P[i - 1]!, ROCA_P[i]!]
    if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) return a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])
  }
  return 1600
}
const CARA = ROCA_P.filter(p => p[0] < 1280 && p[1] > 400)
const franja = (ancho: (y: number) => number, desde = 0, hasta = 2000) => {
  const borde = CARA.filter(p => p[1] >= desde && p[1] <= hasta)
  return `M${linea(borde)}L${linea(borde.map((p): P => [p[0] + ancho(p[1]), p[1]]).reverse())}Z`
}
const LUZ_ROCA = franja(y => 20 + 14 * Math.sin(y / 41 + 1) + 8 * Math.sin(y / 13))
const BRILLO_ROCA = franja(y => 6 + 4 * Math.sin(y / 17), 390, 670)
const CIMA = (() => {
  const top = ROCA_P.filter(p => p[1] < 414 && p[0] > 1250)
  return `M${linea(top)}L${linea(top.map((p, i): P => [p[0], p[1] + 5 + 3 * Math.sin(i * 1.7)]).reverse())}Z`
})()
const ARISTAS = ([[1252, 0.36, 0.22], [1300, 0.3, 0.18], [1440, 0.1, 0.2], [1500, 0.24, 0.16], [1570, 0.08, 0.18], [1690, 0.2, 0.2]] as const).map(([x0, s1, s2]) => {
  const i = ROCA_P.reduce((m, p, k) => (p[1] < 450 && Math.abs(p[0] - x0) < Math.abs(ROCA_P[m]![0] - x0) ? k : m), ROCA_P.length - 1)
  const [sx, sy] = ROCA_P[i]!
  const x = (y: number) => sx - s1 * (y - sy) - ((s2 - s1) * (y - sy) ** 2) / 1240
  const pts: P[] = [[sx, sy]]
  for (let y = sy + 34; y < 1010; y += n(30, 56)) pts.push([x(y) + al(12), y])
  pts.push([x(1010), 1010])
  return { i, pts }
})
const CARAS = ARISTAS.slice(1).map((b, k) => {
  const a = ARISTAS[k]!
  return `M${linea([...a.pts].reverse())}L${linea(ROCA_P.slice(a.i, b.i + 1))}L${linea(b.pts)}Z`
})
const CARAS_ROCA = [
  { d: CARAS[0]!, fill: '#a9bde0', op: 0.09 },
  { d: CARAS[2]!, fill: '#a9bde0', op: 0.04 },
  { d: CARAS[1]!, fill: '#04060d', op: 0.16 },
  { d: CARAS[3]!, fill: '#04060d', op: 0.24 },
]

// Torre octogonal de granito sin pintar: base acampanada, tres caras a la vista y cornisa sobre ménsulas.
const anchoTorre = (y: number) => {
  const t = (y - TT) / (FY - TT)
  return 9.6 + 2.8 * t + 6.6 * t ** 5
}
const ladoTorre = (k: number): P[] => Array.from({ length: 13 }, (_, i): P => [FX + k * anchoTorre(TT + (i * (FY - TT)) / 12), TT + (i * (FY - TT)) / 12])
const [CARA_A, CARA_B] = [-0.46, 0.44]
const fino = (pts: P[]) => pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')
const caraTorre = (a: number, b: number) => `M${fino([...ladoTorre(a), ...ladoTorre(b).reverse()])}Z`
const { r: rs, n: ns } = azar(401)
const SILLARES = ['', '']
for (let y = TT + 11; y < FY - 3; y += 4.4) {
  for (const [a, b] of [[-1, CARA_A], [CARA_A, CARA_B], [CARA_B, 1]] as const) {
    if (rs() < 0.42) continue
    const largo = Math.min(b - a, ns(0.2, 0.4))
    const u = a + (b - a - largo) * rs()
    const [w0, w1, alto] = [anchoTorre(y), anchoTorre(y + 3.6), 3.6]
    SILLARES[rs() < 0.5 ? 0 : 1] += `M${f1(FX + u * w0)} ${f1(y)}H${f1(FX + (u + largo) * w0)}L${f1(FX + (u + largo) * w1)} ${f1(y + alto)}H${f1(FX + u * w1)}Z`
  }
}
const MENSULAS = [-11.6, -6, 0, 6, 11.6].map(x => `M${f1(FX + x - 1.7)} ${TT + 7}V${TT + 4.6}Q${f1(FX + x)} ${TT + 2.4} ${f1(FX + x + 1.7)} ${TT + 4.6}V${TT + 7}Z`).join('')
const tronera = (x: number, y: number) => `M${FX + x - 1.4} ${y + 7}V${y + 1.2}Q${FX + x} ${y - 0.6} ${FX + x + 1.4} ${y + 1.2}V${y + 7}Z`
const FARO =
  `<path d="${caraTorre(-1, CARA_A)}" fill="#b3b0ab"/><path d="${caraTorre(CARA_A, CARA_B)}" fill="#85868e"/><path d="${caraTorre(CARA_B, 1)}" fill="#4c5064"/>` +
  `<path d="${SILLARES[0]}" fill="#e2ddd0" fill-opacity=".16"/><path d="${SILLARES[1]}" fill="#14182a" fill-opacity=".17"/>` +
  `<path d="${tronera(-1, TT + 20)}${tronera(1, TT + 44)}M${FX - 4} ${FY}V${FY - 10}Q${FX} ${FY - 15} ${FX + 4} ${FY - 10}V${FY}Z" fill="#1a1c28"/><path d="M${FX - 6} ${FY}h12v-1.6h-12Z" fill="#a5a4a6"/>` +
  `<path d="M${FX - 9.8} ${TT + 10}L${FX - 15.4} ${TT + 2}H${FX - 7}L${FX - 4.5} ${TT + 10}Z" fill="#a5a29e"/><path d="M${FX - 4.5} ${TT + 10}L${FX - 7} ${TT + 2}H${FX + 6.8}L${FX + 4.3} ${TT + 10}Z" fill="#74757e"/><path d="M${FX + 4.3} ${TT + 10}L${FX + 6.8} ${TT + 2}H${FX + 15.4}L${FX + 9.8} ${TT + 10}Z" fill="#414557"/><path d="${MENSULAS}" fill="#1c2032" fill-opacity=".6"/>` +
  `<path d="M${FX - 17} ${TT - 1}H${FX - 7.6}V${TT + 2.6}H${FX - 17}Z" fill="#c0bdb6"/><path d="M${FX - 7.6} ${TT - 1}H${FX + 7.4}V${TT + 2.6}H${FX - 7.6}Z" fill="#8e8f96"/><path d="M${FX + 7.4} ${TT - 1}H${FX + 17}V${TT + 2.6}H${FX + 7.4}Z" fill="#535769"/>` +
  `<path d="M${FX - 16} ${TT - 1}V${TT - 8}M${FX - 11.5} ${TT - 1}V${TT - 8}M${FX + 11.5} ${TT - 1}V${TT - 8}M${FX + 16} ${TT - 1}V${TT - 8}M${FX - 16.4} ${TT - 8}H${FX + 16.4}M${FX - 16} ${TT - 4.6}H${FX + 16}" stroke="#191b27" stroke-width=".8"/>` +
  `<path d="M${FX - 8} ${TT - 1}V${TT - 21}H${FX + 8}V${TT - 1}Z" fill="#30281c"/>`
// Tests: la linterna destella dos veces en verde si pasan o en rojo si fallan, como los sectores de color de un faro.
const SECTOR = { aprueba: '#7dffb0', reprueba: '#ff5a48' } as const
const CSS_SECTOR = '.sc{opacity:0;animation:sc 2.4s ease-in-out 1 both}@keyframes sc{0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}}'
const LINTERNA = `<path d="M${FX - 7} ${TT - 2}V${TT - 20}H${FX + 7}V${TT - 2}Z" fill="#ffe3a0"/><path d="M${FX - 3} ${TT - 2}V${TT - 20}M${FX + 3} ${TT - 2}V${TT - 20}" stroke="#7a5a2a" stroke-width=".8"/>`
// Chapitel de cobre envejecido, con las mismas tres caras de la torre y una veleta.
const CUPULA =
  `<path d="M${FX - 12} ${TT - 20.6}Q${FX - 4.5} ${TT - 28} ${FX} ${TT - 42}Q${FX - 2} ${TT - 29} ${FX - 5} ${TT - 20.6}Z" fill="#6f9a8c"/><path d="M${FX - 5} ${TT - 20.6}Q${FX - 2} ${TT - 29} ${FX} ${TT - 42}Q${FX + 2} ${TT - 29} ${FX + 5} ${TT - 20.6}Z" fill="#47705f"/><path d="M${FX + 12} ${TT - 20.6}Q${FX + 4.5} ${TT - 28} ${FX} ${TT - 42}Q${FX + 2} ${TT - 29} ${FX + 5} ${TT - 20.6}Z" fill="#27443f"/>` +
  `<path d="M${FX - 12.4} ${TT - 21.4}H${FX + 12.4}V${TT - 19.8}H${FX - 12.4}Z" fill="#22332f"/><path d="M${FX - 0.5} ${TT - 40}V${TT - 52}h1V${TT - 40}ZM${FX - 6} ${TT - 48.4}l3.4-1.8v1.3h5.2l2-1.6v4.2l-2-1.6h-5.2v1.3Z" fill="#2a3436"/><circle cx="${FX}" cy="${TT - 42}" r="1.4" fill="#3c5a50"/>`
const CASA = `<path d="M1352 ${FY + 1}V${FY - 16}H1388V${FY + 1}Z" fill="#9da2b4"/><path d="M1352 ${FY + 1}V${FY - 16}H1366V${FY + 1}Z" fill="#c3c7d4"/><path d="M1347 ${FY - 15}L1359 ${FY - 27}H1383L1393 ${FY - 15}Z" fill="#3e242b"/><path d="M1378 ${FY - 33}h5v8h-5Z" fill="#2c1c22"/><path d="M1357 ${FY - 9}h6v10h-6Z" fill="#1a1c28"/><path d="M1372 ${FY - 11}h7v6h-7Z" fill="#2a2a32"/>`

const HAZ = (k: number, largo: number) => `M${FX} ${f1(LYR - 4 * k)}L${FX - largo} ${f1(LYR + 34 - 78 * k)}L${FX - largo} ${f1(LYR + 34 + 78 * k)}L${FX} ${f1(LYR + 4 * k)}Z`

const BRILLOS_LUNA = Array.from({ length: 40 }, () => {
  const t = r() ** 0.7
  const y = -HZ + 2 + t * (HZ - 3)
  return { d: lente(LUNA[0] + al(2 + 30 * t), y, 1.2 + (2 + 13 * t) * n(0.3, 1), 0.35 + 0.8 * t), op: n(0.2, 0.65), g: r() < 0.5 ? 0 : 1 }
})
const nube = (x: number, y: number, largo: number, k: number) => Array.from({ length: k }, (_, i) => lente(x + al(largo * 0.4), y + al(6) + i * 1.5, largo * n(0.18, 0.42), n(2.5, 7))).join('')
const NUBES = [nube(330, 232, 420, 6), nube(1250, 128, 380, 5), nube(860, 300, 200, 3)]
const COSTA = (() => {
  const b = -HZ + 1
  const pts = quebrar([[-20, b - 26], [50, b - 38], [120, b - 33], [196, b - 50], [262, b - 41], [330, b - 27], [420, b - 19], [530, b - 11], [650, b - 5], [780, b + 1]], 0.08)
  return `M${linea(pts)}V${b + 2}H-20Z`
})()
const ESTELAS =Array.from({ length: 14 }, () => lente(n(-20, 1620), -HZ + n(4, HZ - 3), n(18, 110), n(0.5, 1.2))).join('')

const RAYOS = [
  [40, 34, 520, 0.42, 0.8],
  [150, 22, 600, 0.38, 1],
  [214, 48, 560, 0.4, 0.9],
  [318, 30, 640, 0.36, 1],
  [402, 18, 500, 0.4, 0.7],
  [520, 40, 480, 0.44, 0.6],
  [690, 26, 420, 0.42, 0.4],
  [930, 36, 400, 0.46, 0.3],
  [1080, 20, 340, 0.44, 0.25],
]
  .map(([x, w, l, s, o]) => {
    const [bx, bw] = [x! + s! * l!, w! * 2.6]
    return `<path d="M${x} 0H${x! + w!}Q${f1(x! + w! + (s! * l!) / 2 + 8)} ${l! / 2} ${f1(bx + bw)} ${l}H${f1(bx)}Q${f1(x! + (s! * l!) / 2 - 6)} ${l! / 2} ${x} 0Z" fill-opacity="${o}"/>`
  })
  .join('')

type Alga = { lado: number; x: number; h: number; lean: number; amp: number; f: number; esc: number; dur: number; d: number; az: number[] }
const alga = (x: number, h: number, lean: number): Alga => ({ lado: 1, x, h, lean, amp: n(6, 16), f: n(0, 6), esc: n(0.85, 1.15), dur: n(5, 9), d: n(0, 6), az: Array.from({ length: 96 }, () => r()) })
const ALGAS = [alga(64, 0.92, 0.05), alga(88, 0.6, -0.08), alga(150, 1, 0.03), alga(318, 0.66, -0.04), alga(470, 0.52, 0.06), alga(1030, 0.78, -0.06), alga(1064, 1, 0.02), alga(1118, 0.6, 0.08), alga(1450, 0.86, -0.03), alga(1496, 0.58, 0.07)]
const PASTOS = [26, 120, 214, 380, 560, 700, 940, 1170, 1300, 1560].map(x => ({ x, hojas: Array.from({ length: 4 }, () => ({ dx: n(-14, 14), h: n(0.35, 0.8), c: n(-40, 40) })), dur: n(6, 10), d: n(0, 6) }))

function huiro(a: Alga, alto: number) {
  const base = fondo(a.x) + 8
  const h = alto * a.h
  const N = 12
  const eje = Array.from({ length: N + 1 }, (_, i): P => {
    const t = i / N
    return [a.x + a.lean * h * t + a.amp * Math.sin(t * 4.2 + a.f) * t, base - h * t]
  })
  const en = (t: number): P => {
    const k = Math.min(N - 1, Math.floor(t * N))
    const u = t * N - k
    return [eje[k]![0] + (eje[k + 1]![0] - eje[k]![0]) * u, eje[k]![1] + (eje[k + 1]![1] - eje[k]![1]) * u]
  }
  let cuerpo = `M${lineaI(eje.map((p, i): P => [p[0] - 1.8 + (1.2 * i) / N, p[1]]))}L${lineaI(eje.map((p, i): P => [p[0] + 1.8 - (1.2 * i) / N, p[1]]).reverse())}Z`
  let luz = ''
  const k = Math.max(3, Math.min(15, Math.round(h / 25)))
  let lado = a.lado
  for (let i = 0; i < k; i++) {
    const z = a.az.slice(4 * i + 1, 4 * i + 5)
    const t = Math.min(0.97, 0.1 + (0.86 * (i + z[0]! * 0.7)) / k)
    const p = en(t)
    lado = z[1]! < 0.22 ? -a.lado : a.lado
    const largo = (46 - 18 * t) * a.esc * (0.6 + 0.6 * z[2]!)
    const ang = ((lado * (30 + 46 * z[3]!)) * Math.PI) / 180
    const dir: P = [Math.sin(ang), -Math.cos(ang)]
    const punta: P = [p[0] + dir[0] * largo, p[1] + dir[1] * largo + largo * 0.34]
    const w = largo * 0.11
    const [nx, ny] = [-dir[1] * w, dir[0] * w]
    const c = (u: number, s: number, caida: number): P => [p[0] + dir[0] * largo * u + nx * s, p[1] + dir[1] * largo * u + ny * s + largo * caida]
    cuerpo += `M${xi(p)}C${xi(c(0.3, 1.1, 0.02))} ${xi(c(0.7, 1.2, 0.14))} ${xi(punta)}C${xi(c(0.72, -0.6, 0.18))} ${xi(c(0.3, -0.9, 0.04))} ${xi(p)}Z`
    luz += `M${xi(p)}C${xi(c(0.3, -0.9, 0.04))} ${xi(c(0.72, -0.6, 0.18))} ${xi(punta)}C${xi(c(0.7, 0.1, 0.16))} ${xi(c(0.3, 0, 0.03))} ${xi(p)}Z`
  }
  return { cuerpo, luz }
}

const angulo = (v: number | null) => -135 + 270 * (v === null ? 0 : Math.min(1, Math.max(0, v / 100)))

function manometro(cx: number, etiqueta: string, v: number | null, antes: number | null, txtAntes: number | null, i: number, mueve: boolean, fundeTexto: boolean) {
  const marcas = Array.from({ length: 11 }, (_, i) => {
    const a = ((-225 + i * 27) * Math.PI) / 180
    const [r1, r2] = i % 5 === 0 ? [40, 50] : [44, 50]
    return `M${(cx + r1 * Math.cos(a)).toFixed(1)} ${(66 + r1 * Math.sin(a)).toFixed(1)}L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(66 + r2 * Math.sin(a)).toFixed(1)}`
  }).join('')
  const roja = (a: number) => `${(cx + 47 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(66 + 47 * Math.sin((a * Math.PI) / 180)).toFixed(1)}`
  const cruce = fundeTexto && pct(v) !== pct(txtAntes)
  const aguja = mueve && angulo(v).toFixed(1) !== angulo(antes).toFixed(1)
  return `<circle cx="${cx}" cy="66" r="64" fill="url(#laton)" stroke="#3b2a0e" stroke-width="2"/><circle cx="${cx}" cy="66" r="55" fill="#06131c" stroke="#2a1d08" stroke-width="2"/>
<path d="M${roja(-9)}A47 47 0 0 1 ${roja(45)}" stroke="#e0604a" stroke-width="5" fill="none" stroke-opacity=".8"/>
<path d="${marcas}" stroke="#9fd2e6" stroke-width="2" stroke-linecap="round"/>
<text x="${cx}" y="98" class="mv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="${cx}" y="98" class="mv xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}<text x="${cx}" y="113" class="me">${etiqueta}</text>
<g${aguja ? ` class="xn${i}"` : ''} style="transform-origin:${cx}px 66px;transform:rotate(${angulo(v).toFixed(1)}deg)"><path d="M${cx - 3.2} 72L${cx} 24L${cx + 3.2} 72Z" fill="#ffd27a"/></g>
<circle cx="${cx}" cy="66" r="5" fill="url(#laton)" stroke="#3b2a0e"/>
<path d="M${cx - 40} 40A50 50 0 0 1 ${cx + 22} 22" stroke="#fff" stroke-opacity=".12" stroke-width="7" fill="none" stroke-linecap="round"/>`
}

function ola(amp: number, fondoOla?: number) {
  const pts: P[] = []
  for (let x = -400; x <= 2000; x += 20) {
    const u = (2 * Math.PI * x) / 400
    pts.push([x, amp * (0.58 * Math.sin(u) + 0.3 * Math.sin(2 * u + 1.3) + 0.12 * Math.sin(3 * u + 0.4))])
  }
  return fondoOla === undefined ? `M${linea(pts)}L${linea(pts.map((p): P => [p[0], p[1] + 2.4]).reverse())}Z` : `M${linea(pts)}V${fondoOla}H-400Z`
}

const ESQUINA = esquina('ind', 170)

const U = 3.2
const UA = 2.3
const BOTE_X = 319
const D_TAREA = 10.6
const PIES = -3
const MANO: P = [24, -16]
const R_CANA = 67
const TAREA = recorrido('kt', [[0, 0, PIES, 1], [0.05, 0, PIES, 1], [0.09, 5, PIES, 1], [0.7, 5, PIES, -1], [0.76, -4, PIES, -1], [0.86, -4, PIES, 1], [0.92, 0, PIES, 1], [1, 0, PIES, 1]], D_TAREA)
const OCULTO = [-66, 26, 0, 0]
// [fase, ángulo de la caña, flotador (colgando a L de la punta o punto del bote), sedal bajo el flotador, pez [x, y, giro, opacidad]]
const PESCA: [number, number, number | P, number, number[]][] = [
  [0, -78, 9, 3, OCULTO],
  [0.1, -78, 9, 3, OCULTO],
  [0.15, -150, 9, 3, OCULTO],
  [0.19, -70, [44, -98], 3, OCULTO],
  [0.215, -70, [53, -70], 3, OCULTO],
  [0.255, -70, [58, -3], 3, OCULTO],
  [0.31, -70, [58, -3], 3, OCULTO],
  [0.36, -70, [58, -3], 44, OCULTO],
  [0.4, -70, [58, -2], 44, [-58, 22, 0, 1]],
  [0.46, -70, [58, -3.6], 44, [-36, 13, 0, 1]],
  [0.52, -70, [58, -2.2], 44, [-15, 5, 0, 1]],
  [0.565, -70, [58, -3], 44, [0, 0, 0, 1]],
  [0.58, -70, [58, 3], 44, [0, 0, 0, 1]],
  [0.6, -70, [58, -3], 44, [0, 0, -15, 1]],
  [0.63, -96, [52, -3], 40, [0, 0, -50, 1]],
  [0.665, -100, [40, -24], 24, [0, 0, -95, 1]],
  [0.7, -100, 12, 8, [0, 0, -80, 1]],
  [0.73, -125, 12, 8, [0, 0, -100, 1]],
  [0.76, -148, 10, 6, [0, 0, -85, 1]],
  [0.81, -148, 10, 16, [0, 0, -90, 1]],
  [0.83, -148, 10, 16, [0, 0, -90, 0]],
  [0.85, -148, 10, 3, OCULTO],
  [0.86, -148, 9, 3, OCULTO],
  [0.92, -78, 9, 3, OCULTO],
  [1, -78, 9, 3, OCULTO],
]
let fiAntes = 90
const FILAS = PESCA.map(([t, a, f, d, pez]) => {
  const x = TAREA.lugar(t)[0] + MANO[0] + R_CANA * Math.cos((a * Math.PI) / 180)
  const y = PIES + MANO[1] + R_CANA * Math.sin((a * Math.PI) / 180)
  let [fi, L] = typeof f === 'number' ? [90, f] : [(Math.atan2(f[1] - y, f[0] - x) * 180) / Math.PI, Math.hypot(f[0] - x, f[1] - y)]
  // Ángulo continuo para que CSS lo interpole sin vueltas de 360°.
  while (fi - fiAntes > 180) fi -= 360
  while (fi - fiAntes < -180) fi += 360
  fiAntes = fi
  return [t, a, fi, L, d, ...pez] as number[]
})
const REPOSO = FILAS[0]!
const enFase = (f: number) => {
  const k = FILAS.findIndex(v => v[0]! > f)
  const b = FILAS[k < 0 ? FILAS.length - 1 : k]!
  const a = FILAS[k <= 0 ? 0 : k - 1]!
  const u = b[0] === a[0] ? 0 : (f - a[0]!) / (b[0]! - a[0]!)
  return a.map((x, i) => x + (b[i]! - x) * u)
}
const r1 = (v: number) => +v.toFixed(1)
const PISTAS: [string, (v: number[]) => string][] = [
  ['kcr', v => `transform:rotate(${r1(v[1]!)}deg)`],
  ['kcl', v => `transform:rotate(${r1(v[2]! - v[1]!)}deg)`],
  ['kcs', v => `transform:scaleX(${r1(v[3]!)})`],
  ['kcb', v => `transform:translateX(${r1(v[3]!)}px) rotate(${r1(-v[2]!)}deg)`],
  ['kcd', v => `transform:scaleY(${r1(v[4]!)})`],
  ['kcf', v => `transform:translate(${r1(v[5]!)}px,${r1(v[4]! + v[6]!)}px) rotate(${r1(v[7]!)}deg);opacity:${r1(v[8]!)}`],
]
const SEL_PISTAS = PISTAS.map(p => `.${p[0]}`).join(',')
const CSS_TAREA =
  TAREA.css +
  `${SEL_PISTAS}{animation:${D_TAREA}s linear infinite}` +
  PISTAS.map(([n, f]) => {
    const xs = FILAS.map(f)
    return `.${n}{animation-name:${n}}@keyframes ${n}{${FILAS.map((v, i) => (xs[i] === xs[i - 1] && xs[i] === xs[i + 1] ? '' : `${r1(v[0]! * 100)}%{${xs[i]}}`)).join('')}}`
  }).join('')
const cana = (v: number[]) => {
  const st = (i: number) => `style="${PISTAS[i]![1](v)}"`
  return `<g transform="translate(${MANO.join(' ')})"><g class="kcr" ${st(0)}><path d="M-6-1.3H7V1.3H-6Z" fill="#a47c52"/><path d="M7-1L${R_CANA}-.3V.3L7 1Z" fill="#2b2c33"/><circle cx="2" cy="2.8" r="2.2" fill="#5b6270"/><g transform="translate(${R_CANA} 0)"><g class="kcl" ${st(1)}><path class="kln kcs" d="M0 0H1" ${st(2)}/><g class="kcb" ${st(3)}><use href="#kfl"/><g transform="translate(0 6)"><path class="kln kcd" d="M0 0V1" ${st(4)}/><g class="kcf" ${st(5)}><use href="#pez" x="-17" transform="scale(.45)" fill="url(#escama)"/></g></g></g></g></g></g></g>`
}
const DEFS_BOTE =
  `<linearGradient id="kgh" x1="0" y1="-18" x2="0" y2="10" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a5743f"/><stop offset=".2" stop-color="#7a5030"/><stop offset=".63" stop-color="#46301d"/><stop offset=".65" stop-color="#1d4457"/><stop offset="1" stop-color="#0b2536"/></linearGradient>` +
  `<path id="kbh" d="M-55-18C-42-12.5 10-11 55-15L52 3C35 8 0 10-24 8C-40 6-50-2-55-18Z"/><path id="kbp" d="M-30-9C-18-5.4 18-5.4 30-9C29-2 25 3 14 5.2C5 6.2-5 6.2-14 5.2C-25 3-29-2-30-9Z"/>` +
  `<g id="kfl"><path d="M-1.8 3C-1.8 1-.8 0 0 0S1.8 1 1.8 3Z" fill="#d8493a"/><path d="M-1.8 3H1.8C1.8 4.6.8 6 0 6S-1.8 4.6-1.8 3Z" fill="#ece6d6"/></g>`
const BALDE = `<path d="M-43-22H-31L-32.4-9H-41.6Z" fill="#7f8d99"/><path d="M-37-22H-31L-32.4-9H-37Z" fill="#5d6a76"/><path d="M-42.7-19H-31.3V-18H-42.7ZM-42-13H-32V-12H-42Z" fill="#4a5560"/><path d="M-42.6-22Q-37-23.8-31.4-22Q-37-20.6-42.6-22Z" fill="#1d252e"/><path d="M-42.5-21.5Q-37-30-31.5-21.5" fill="none" stroke="#56616c" stroke-width=".8"/>`
const BORDA =
  `<path d="M-55-18C-42-12.5 10-11 55-15V-13C10-9-42-10.5-54.4-16Z" fill="#b88a5a"/><path d="M-51.5-8.5C-36-4.6 10-3.2 53.8-6.4V-5.6C10-2.4-36-3.8-51-7.7Z" fill="#2c1a0e" fill-opacity=".45"/>` +
  `<path d="${lente(1.5, 0.4, 51.5, 1.1)}" fill="#9fdcf5" fill-opacity=".3"/><path d="M-71-1Q-62 1-53.5-12.5" fill="none" stroke="#bfae86" stroke-width="1.1"/>`
const ESTACIONES = [186, 111, 38]
const RETARDOS = [0, 1.05, 2.3]
const CANAS_A = ([[-65, 33], [-58, 36], [-70, 34]] as const).map(([a, bx]) => {
  const x = 13.3 + 37 * Math.cos((a * Math.PI) / 180)
  const y = -12.5 + 37 * Math.sin((a * Math.PI) / 180)
  return { a, L: r1(Math.hypot(bx - x, -2.5 - y)), fi: r1((Math.atan2(-2.5 - y, bx - x) * 180) / Math.PI) }
})
const FUERA = -120
const CSS_AYUDA =
  `.kha,.khs,.khb{animation:.7s linear 1 both}.kha{animation-name:kha}.khs{animation-name:khs}.khb{animation-name:khb}@keyframes kha{0%{transform:rotate(90deg)}40%{transform:rotate(-25deg)}75%{transform:rotate(55deg)}}` +
  `@keyframes khs{0%{transform:scaleX(5)}40%{transform:scaleX(14)}75%{transform:scaleX(33)}}@keyframes khb{0%{transform:translateX(5px) rotate(-90deg)}40%{transform:translateX(14px) rotate(25deg)}75%{transform:translateX(33px) rotate(-55deg)}}` +
  `.kro{animation:kro 1.3s ease-in-out infinite alternate}@keyframes kro{to{transform:rotate(132deg)}}`
const CSS_TROPIEZO =
  `.kxr{animation:kxr 2.4s 1 both}@keyframes kxr{0%,46%{transform:none}51%{transform:translate(-2px,-6px) rotate(-7deg)}57%{transform:translate(1px,8px) rotate(5deg)}62%,78%{transform:translate(1px,6px) rotate(3deg)}94%,100%{transform:none}}` +
  `.kxb{animation:kxb 2.4s 1 both}@keyframes kxb{0%,52%{transform:none}60%{transform:rotate(-4deg)}70%{transform:rotate(3deg)}82%{transform:rotate(-1.5deg)}94%,100%{transform:none}}`

const CSS_COMPAS =
  `.dx{opacity:0;animation:dx 1.6s linear 1 both}@keyframes dx{0%{transform:translateX(0);opacity:0}14%{opacity:1}86%{opacity:1}100%{transform:translateX(var(--dx));opacity:0}}` +
  `.dy{transform:translateY(80px);animation:dy 1.6s 1 both}@keyframes dy{0%{transform:translateY(80px);animation-timing-function:cubic-bezier(.2,.6,.4,1)}50%{transform:translateY(-118px);animation-timing-function:cubic-bezier(.6,0,.8,.4)}100%{transform:translateY(90px)}}` +
  `.dr{transform:rotate(-50deg);animation:dr 1.6s linear 1 both}@keyframes dr{from{transform:rotate(-50deg)}to{transform:rotate(54deg)}}` +
  `.go{fill:#d4eefa;opacity:0;animation:go .8s ease-out 1 forwards}@keyframes go{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}50%{transform:translate(calc(var(--dx)*.6),-30px)}100%{opacity:0;transform:translate(var(--dx),10px)}}` +
  `.ti{transform:translateX(1700px);animation:ti 2.6s linear 1 forwards}@keyframes ti{from{transform:translateX(1700px)}to{transform:translateX(-130px)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], fase: ReturnType<typeof relojFase>, gotas: (x: number, d: number) => string, compas: Compas) {
  reglas.push(CLAWD_CSS, '.kln{fill:none;stroke:#dfe9f0;stroke-opacity:.55;stroke-width:.7}')
  const retraso = retrasoEvento(s, ahoraMs)
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    return ev === 'rayo' && !ayudante ? `<g class="kxr ${compas.en('kxr', 0.55)}">${html}</g>` : html
  }

  let principal: string
  const tarea = enTarea(s)
  if (!tarea && s.tareaMs > 0 && enCurso(s.tareaMs, ahoraMs, 900)) {
    const v = enFase(faseAlParar(s, D_TAREA))
    const paso = pasada(s.tareaMs, ahoraMs, 900)
    PISTAS.forEach(([n, f]) => reglas.push(paso(n, f(v))))
  }
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), [0, PIES], s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, `.kt,.kto,.ktq,.ktm,${SEL_PISTAS}{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    principal = `<g transform="translate(0 ${PIES})"><g class="kt">${evento(escala(U, cuerpo) + cana(REPOSO))}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    principal = `<g class="kv" style="transform:translate(0px,${PIES}px)">${evento(escala(U, sprite({ anda: vuelta.restante, mira: 1 })) + cana(REPOSO))}</g>`
  } else {
    const sentado = s.inactivo
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${sentado ? 0 : U}px)`))
    reglas.push(sentado ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const cara = `<use href="#kb"/><use href="#k${sentado ? 'c' : 'o'}" x="1"/>`
    const globo = s.espera ? `<g transform="translate(23 -6)scale(-1 1)"><path d="M0 0h7v3H5v1H4V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>` : ''
    const patas = sentado && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    const cuerpo = `<g class="ksi" transform="translate(0 ${sentado ? U : 0})">${escala(U, sentado || s.espera ? cara : `<g class="kr" style="transform-origin:8.5px 10px">${cara}</g>`)}${cana(REPOSO)}</g>`
    principal = `<g transform="translate(0 ${PIES})">${evento(escala(U, patas) + cuerpo + escala(U, globo + (sentado ? `<g transform="translate(-4 0)">${zetas(-((ahoraMs - s.inactivoMs) / 1000))}</g>` : '')))}</g>`
  }
  const vaiven = ev === 'rayo' ? ` class="kxb ${compas.en('kxb', 0.55)}"` : ''
  const bote = `<g transform="translate(${BOTE_X} 0)"><g${vaiven}><g class="bo" style="${fase(5.6, 1, 1.3, 2)}">${principal}${BALDE}<use href="#kbh" fill="url(#kgh)"/>${BORDA}</g></g></g>`
  const salpica = ev === 'rayo' ? gotas(BOTE_X - 50, 1.85) + gotas(BOTE_X + 52, 1.92) : ''

  const t = transcurrido(s.ayudantesMs, ahoraMs) / 1000
  let rema = false
  const ayudantes = ESTACIONES.map((c, i) => {
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const r0 = RETARDOS[entra ? i - s.ayudantesAntes : s.ayudantesAntes - 1 - i]!
    const { a, L, fi } = CANAS_A[i]!
    const p = entra ? paseo(`kae${i}`, [FUERA, 0], [c, 0], s.ayudantesMs, ahoraMs, r0) : sale ? paseo(`kas${i}`, [c, 0], [FUERA, 0], s.ayudantesMs, ahoraMs, r0 + 0.7) : null
    if (sale && !p?.vivo) return ''
    let an = ''
    let remo = ''
    if (p?.vivo) {
      rema = true
      reglas.push(p.css)
      const n = Math.max(1, Math.round(p.dur / 2.6))
      an = entra ? `;animation-delay:${(r0 + p.dur - t).toFixed(2)}s` : `;animation-delay:${(r0 - t).toFixed(2)}s;animation-direction:reverse`
      remo = entra ? `;animation-duration:${(p.dur / 2 / n).toFixed(3)}s;animation-delay:${(r0 - t).toFixed(2)}s;animation-iteration-count:${2 * n}` : `;animation-delay:${(r0 + 0.7 - t).toFixed(2)}s`
    }
    const cl = (n: string) => (an ? ` class="${n}"` : '')
    const fig = `<g transform="translate(-4 -1)">${escala(UA, sprite({ mira: sale ? -1 : 1 }))}<g transform="translate(17.3 -11.5)rotate(${a})"><path d="M-3-.8L37-.25V.25L-3 .8Z" fill="#2b2c33"/><g transform="translate(37 0)rotate(${-a})"><g${cl('kha')} style="transform:rotate(${fi}deg)${an}"><path class="kln${an ? ' khs' : ''}" d="M0 0H1" style="transform:scaleX(${L})${an}"/><g${cl('khb')} style="transform:translateX(${L}px) rotate(${-fi}deg)${an}"><use href="#kfl" transform="scale(.8)"/></g></g></g></g></g>`
    return `<g${p?.vivo ? ` class="${entra ? 'kae' : 'kas'}${i}"` : ''} style="transform:translate(${sale ? FUERA : c}px,0px)"><g class="bo" style="${fase(4.6 + i * 0.7, 1, 0.8 + i * 1.9, 2)}">${evento(fig, true)}<use href="#kbp" fill="url(#kgh)"/><path d="M-30-9C-18-5.4 18-5.4 30-9V-7.9C18-4.3-18-4.3-30-7.9Z" fill="#b88a5a"/><g transform="translate(4 -6.5)"><g${remo ? ' class="kro"' : ''} style="transform:rotate(172deg)${remo}"><path d="M-11-.5H24L34-1.7V1.7L24 .5H-11Z" fill="#a87f55"/></g></g></g></g>`
  }).join('')
  if (rema) reglas.push(CSS_AYUDA)

  return `${ayudantes}${bote}${salpica}`
}

export function oceano(s: Estado, ahoraMs: number): string {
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
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + CSS_COMPAS)

  const nivel = (v: number | null) => 700 - unidad(v, 3) * 280
  const W = nivel(s.contexto)
  const Wa = nivel(antesC), Wb = Math.max(W, Wa)
  const mueveW = Wa !== W
  const energia = (v: number | null) => 1 - unidad(v, 0)
  const E = energia(s.limite)
  const Ea = energia(antesL)
  const mueveE = E !== Ea

  const estrellas = ESTRELLAS.map(e => {
    const dur = [5, 7, 9][e.c]!
    return `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase(dur, 1, e.d)}"/>`
  }).join('')

  const NP = PLANCTON.length
  const pl = unionItems(NP, E, Ea, mueveE)
  if (pl.total > pl.desde) reglas.push(pl.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const yPlancton = (f: number, w: number) => w + 50 + f * (870 - w)
  const banda = (f: number) => Math.min(7, Math.floor(f * 8))
  if (mueveW) for (let b = 0; b < 8; b++) reglas.push(pasoC(`xq${b}`, `transform:translateY(${((1 - (b + 0.5) / 8) * (Wa - W)).toFixed(2)}px)`))
  const puntos = (desde: number, hasta: number) =>
    Array.from({ length: 8 }, (_, b) => {
      const html = PLANCTON.slice(desde, hasta)
        .filter(p => banda(p.f) === b)
        .map(p => `<circle class="pl" fill="url(#brillo)" cx="${p.x}" cy="${yPlancton(p.f, W).toFixed(1)}" r="${p.r * 5}" style="${fase(p.dur, 1, p.d)}"/>`)
        .join('')
      return html && mueveW ? `<g class="xq${b}">${html}</g>` : html
    }).join('')
  const cambian = puntos(pl.desde, pl.total)
  const plancton = puntos(0, pl.desde) + (cambian && (pl.sale ? `<g class="xfo" opacity="0">${cambian}</g>` : `<g class="xfi">${cambian}</g>`))

  const burbuja = (b: (typeof BURBUJAS)[number]) =>
    `<circle class="bu" cx="${b.x}" cy="${f1(fondo(b.x) + 2)}" r="${b.r}" style="--dx:${b.dx}px;transform:translate(${f1((b.dx * b.d) / 15)}px,${f1(((Wb - 920) * b.d) / 15)}px);${fase(b.dur, K_TRABAJO, b.d)}"/>`
  const extras = s.trabajando || hayTrabajo
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const burbujas = BURBUJAS.slice(0, 26).map(burbuja).join('') + (extras ? conFundido(BURBUJAS.slice(26).map(burbuja).join('')) : '')

  const cardumen = (k: (typeof CARDUMENES)[number], j: number) => {
    const y = (W + 60 + k.f * (800 - W)).toFixed(1)
    const peces = k.peces.map(p => `<use href="#pez" transform="translate(${p.x} ${p.y}) scale(${p.e})"/>`).join('')
    const pinta = k.cerca ? 'fill="url(#escama)" fill-opacity=".9"' : 'fill="#2d6280" fill-opacity=".55"'
    const nado = `<g class="${k.der ? 'nd' : 'ni'}" style="transform:translateX(${[420, 980, 640, 1080][j]}px);${fase(k.dur, K_TRABAJO, k.d)}"><g transform="translate(0 ${y}) scale(${k.der ? k.esc : -k.esc} ${k.esc})" ${pinta}>${peces}</g></g>`
    if (!mueveW) return nado
    reglas.push(pasoC(`xk${j}`, `transform:translateY(${((1 - k.f) * (Wa - W)).toFixed(2)}px)`))
    return `<g class="xk${j}">${nado}</g>`
  }
  const lejanos = cardumen(CARDUMENES[0]!, 0) + cardumen(CARDUMENES[1]!, 1)
  const cercanos = cardumen(CARDUMENES[2]!, 2) + (extras ? conFundido(cardumen(CARDUMENES[3]!, 3)) : '')

  const alturaAlga = (w: number) => Math.min(330, (930 - w) * 0.66)
  const [hA, hAa] = [alturaAlga(W), alturaAlga(Wa)]
  const crece = hA !== hAa
  if (crece) reglas.push(pasoC('xg', `transform:scaleY(${(hAa / hA).toFixed(4)})`))
  const conCrece = (x: number, html: string) => (crece ? `<g class="xg" style="transform-origin:${x}px ${f1(fondo(x) + 8)}px">${html}</g>` : html)
  const algas = ALGAS.map(a => {
    const { cuerpo, luz } = huiro(a, hA)
    return conCrece(a.x, `<g class="al" style="transform-origin:${a.x}px ${f1(fondo(a.x) + 8)}px;${fase(a.dur * 2, 1, a.d, 2)}"><path d="${cuerpo}" fill="url(#huiro)"/><path d="${luz}" fill="#5f8a52" fill-opacity=".38"/></g>`)
  }).join('')
  const pastos = PASTOS.map(p => {
    const b = fondo(p.x) + 6
    const d = p.hojas
      .map(h => {
        const alto = hA * 0.55 * h.h
        const x = p.x + h.dx
        return `M${f1(x - 3)} ${f1(b)}Q${f1(x - 3 + h.c * 0.5)} ${f1(b - alto * 0.55)} ${f1(x + h.c)} ${f1(b - alto)}Q${f1(x + 3 + h.c * 0.45)} ${f1(b - alto * 0.5)} ${f1(x + 3)} ${f1(b)}Z`
      })
      .join('')
    return conCrece(p.x, `<g class="al" style="transform-origin:${p.x}px ${f1(b)}px;${fase(p.dur * 2, 1, p.d, 2)}"><path d="${d}"/></g>`)
  }).join('')

  const amp = (w: number) => 5 + 4 * w
  // Animar d:path() repinta la escena en cada cuadro: la ola pasa por formas fijas en fundido cruzado.
  const N_OLA = 4
  if (hayTrabajo) reglas.push(fundidoFijo('xola', N_OLA, transcurrido(s.trabajoMs, ahoraMs)))
  const olaK = (k: number, fondoOla?: number) => ola(amp(w0 + ((w1 - w0) * k) / N_OLA), fondoOla)
  const pasosOla = Array.from({ length: N_OLA + 1 }, (_, k) => k)
  const defsOla = hayTrabajo ? pasosOla.map(k => `<path id="olr${k}" d="${olaK(k)}"/>`).join('') : ''
  const olaFija = (fondoOla: number | undefined, attrs: string) =>
    hayTrabajo
      ? `<g class="xola" style="isolation:isolate" ${attrs}>${pasosOla.map(k => (fondoOla === undefined ? `<use href="#olr${k}"` : `<path d="${olaK(k, fondoOla)}"`) + ` class="xola${k}" opacity="${+(k === N_OLA)}"/>`).join('')}</g>`
      : `<path d="${ola(amp(w1), fondoOla)}" ${attrs}/>`
  if (mueveW) reglas.push(pasoC('xw', `transform:translateY(${Wa.toFixed(2)}px)`), pasoC('xc', `transform:scaleY(${((1000 - Wa) / (1000 - W)).toFixed(4)})`))
  const opFarol = (e: number) => (0.04 + 0.96 * e).toFixed(4)
  if (mueveE) reglas.push(pasoL('xb', `opacity:${opFarol(Ea)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))
  const mueveC = s.contexto !== null && antesC !== s.contexto
  const mueveL = s.limite !== null && antesL !== s.limite
  if (mueveC && angulo(antesC) !== angulo(s.contexto)) reglas.push(pasoC('xn0', `transform:rotate(${angulo(antesC).toFixed(1)}deg)`))
  if (mueveL && angulo(antesL) !== angulo(s.limite)) reglas.push(pasoL('xn1', `transform:rotate(${angulo(antesL).toFixed(1)}deg)`))
  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))

  const ret = `style="animation-delay:${retraso()}"`

  const gotas = (x: number, desfase: number) =>
    [-24, -11, 0, 13, 26].map((dx, i) => `<circle class="go ${compas.en('go', desfase + i * 0.04)}" cx="${f1(x + dx * 0.45)}" cy="0" r="${1.6 - (i % 2) * 0.5}" style="--dx:${f1(dx * 0.8)}px"/>`).join('')
  const delfin = (x0: number, x1: number, e: number, desfase: number) => {
    return `<g transform="translate(${x0} 0) scale(${e})"><g class="dx ${compas.en('dx', desfase)}" style="--dx:${f1((x1 - x0) / e)}px"><g class="dy ${compas.en('dy', desfase)}"><g class="dr ${compas.en('dr', desfase)}"><use href="#delfin"/></g></g></g></g>${gotas(x0 + (x1 - x0) * 0.3, desfase + 0.42)}${gotas(x0 + (x1 - x0) * 0.74, desfase + 1.3)}`
  }
  const saltos =
    ev === 'fugaz' ? delfin(330, 440, 0.36, 0) : ev === 'cometa' ? delfin(270, 400, 0.4, 0) + delfin(350, 500, 0.46, 0.3) + delfin(300, 410, 0.33, 0.5) : ''
  const ballena = (x: number, e: number) => {
    const cuerpo = `<g class="bl" style="animation-delay:${retraso()}"><path d="${BALLENA}"/><path d="${ALETA}"/><path d="${JOROBA}"/><path d="${COLA}"/></g>`
    return `<g transform="translate(${x} 0) scale(${e})"><g clip-path="url(#debajo)" fill="#0c3247" fill-opacity=".55">${cuerpo}</g><g clip-path="url(#sobre)" fill="url(#lomo)">${cuerpo}</g>` +
      `<g class="ar" style="transform-origin:-30px 0;animation-delay:${retraso()}"><path d="${lente(-30, 0, 120, 3)}" fill="#d4eefa" fill-opacity=".35"/></g>` +
      `<g transform="translate(-92 -26)"><g class="so" style="animation-delay:${retraso()}"><g fill="#e8f4fb" filter="url(#nube)"><path d="M-3 0C-6-16-12-34-14-50C-6-56 6-56 14-50C12-34 6-16 3 0Z" fill-opacity=".5"/><circle cx="-12" cy="-56" r="14" fill-opacity=".45"/><circle cx="10" cy="-60" r="15" fill-opacity=".42"/><circle cx="-1" cy="-72" r="13" fill-opacity=".35"/></g></g></g></g>`
  }
  const respiro = ev === 'envio' ? ballena(120, 0.6) : ''
  const arriba = Math.min(Wa, W - 90)
  const mojado =
    ev === 'compacta'
      ? `<linearGradient id="mojadoY" x1="0" y1="${f1(arriba)}" x2="0" y2="${f1(W + 40)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050915" stop-opacity="0"/><stop offset=".2" stop-color="#050915" stop-opacity=".45"/><stop offset=".85" stop-color="#050915" stop-opacity=".6"/><stop offset="1" stop-color="#050915" stop-opacity="0"/></linearGradient><g class="mo" ${ret}><use href="#roca1" fill="url(#mojadoY)"/><g fill="#d6e6ff">${BRILLOS_MOJADO.filter(b => b.x > bordeRoca(arriba + 12 + b.f * (W - arriba - 12)) + 8).map(
          b => `<circle cx="${b.x}" cy="${f1(arriba + 12 + b.f * (W - arriba - 12))}" r="${f1(1 + b.op * 1.6)}" fill-opacity="${b.op + 0.3}"/>`,
        ).join('')}</g></g>`
      : ''
  const tiburon =
    ev === 'rayo'
      ? `<g class="ti ${compas.en('ti')}"><path d="${lente(30, 0.4, 30, 1.2)}" fill="#cfe9f5" fill-opacity=".22"/><path d="${lente(12, 0, 16, 1.6)}" fill="#e2f3fb" fill-opacity=".5"/><g transform="translate(0 14) scale(.5)"><use href="#tiburon"/></g></g>`
      : ''

  const posAgua = `style="transform:translateY(${W.toFixed(2)}px)"`
  const sector = ev === 'aprueba' || ev === 'reprueba' ? SECTOR[ev] : null
  if (sector) reglas.push(CSS_SECTOR)
  const destello = sector ? `<g class="sc" ${ret}><circle cx="${FX}" cy="${LY}" r="74" fill="url(#sector)"/><path d="M${FX - 7} ${TT - 2}V${TT - 20}H${FX + 7}V${TT - 2}Z" fill="${sector}"/></g>` : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${FX} ${LY})`, 125, `<path d="M-7 9V-9H7V9Z" fill="${AMBAR}"/><path d="M-2.4 9V-9H2.4V9Z" fill="#fff0cc"/>`)
  const lucesFaro = `<circle cx="${FX}" cy="${LY}" r="60" fill="url(#halo)"/>${LINTERNA}<path d="M1372 ${FY - 11}h7v6h-7Z" fill="#ffd27a"/><circle cx="1375.5" cy="${FY - 8}" r="14" fill="url(#ventana)"/>`
  const haz = extras
    ? `<g class="xt" opacity="${w1}"><g class="hz" style="transform-origin:${FX}px ${LYR}px;${fase(14, K_TRABAJO, 0, 2)}"><g filter="url(#haz)"><path d="${HAZ(1, 1150)}" fill="url(#hazg)" fill-opacity=".55"/><path d="${HAZ(0.4, 1150)}" fill="url(#hazg)" fill-opacity=".7"/></g></g><circle class="de" cx="${FX}" cy="${LYR}" r="120" fill="url(#halo)" style="${fase(14, K_TRABAJO)}"/></g>`
    : ''
  const farol = `<g class="xb" opacity="${opFarol(E)}"><g class="lp" style="${fase(3.2, 1, 0, 2)}"><circle cy="-52" r="40" fill="url(#farol)"/><path d="M-2.6-55.5h5.2v7h-5.2Z" fill="#ffe7a8"/></g></g>`
  const boya = `<g transform="translate(${BX} 0)"><g class="bo" style="${fase(5, 1, 0, 2)}"><g transform="scale(.8)"><path d="M0 13C10 90-14 190 6 330C14 420-6 520 2 640C8 760-4 880 2 1000" stroke="#0a1c27" stroke-width="2" stroke-dasharray="3 2" fill="none"/><path d="M-15 0H15Q15 6 10 10Q0 15-10 10Q-15 6-15 0Z" fill="#2c2433"/><path d="M-15 0L-13.6-7Q0-12 13.6-7L15 0Z" fill="#6e2a32"/><path d="M-15 0L-13.6-7Q-8-10-2-11V0Z" fill="#a24650"/><path d="M-11-9L-4-46M11-9L4-46M0-11V-46" stroke="#3a1d24" stroke-width="2.2"/><path d="M-9.4-18L8.6-27M-7.4-35L6.2-41M9.6-18L-8-31" stroke="#3a1d24" stroke-width="1.1"/><path d="M-7-46H7V-48.4H-7Z" fill="#2a161c"/><path d="M-3-56h6v8h-6Z" fill="#3b3226"/><path d="M-4-56H4L2.4-59.4H-2.4Z" fill="#2a161c"/>${farol}</g></g></g>`

  const velo = (espera: boolean, calma: boolean) => (espera ? 0 : calma ? 0.3 : 1)
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (veloAhora !== veloAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xz', `opacity:${veloAntes}`))
  const conVelo = (html: string) => (veloAhora === 1 && veloAntes === 1 ? html : `<g class="xz" opacity="${veloAhora}">${html}</g>`)

  const clawd = s.clawd ? `<g class="xw" ${posAgua}>${escenaClawd(s, ahoraMs, ev, reglas, fase, gotas, compas)}</g>` : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const glints = (g: number) =>
    `<g class="gl" style="${fase(2.6 + g * 1.3, 1, g * 1.1, 2)}">${BRILLOS_LUNA.filter(b => b.g === g)
      .map(b => `<path d="${b.d}" fill-opacity="${b.op}"/>`)
      .join('')}</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${defsOla}${s.clawd ? CLAWD_DEFS + DEFS_BOTE + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}${sector ? `<radialGradient id="sector"><stop offset="0" stop-color="${sector}" stop-opacity=".85"/><stop offset=".22" stop-color="${sector}" stop-opacity=".3"/><stop offset="1" stop-color="${sector}" stop-opacity="0"/></radialGradient>` : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#02040b"/><stop offset=".55" stop-color="#071328"/><stop offset=".85" stop-color="#0e2240"/><stop offset="1" stop-color="#163250"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3a5a" stop-opacity="0"/><stop offset="1" stop-color="#1d3a5a" stop-opacity=".6"/></linearGradient>
<linearGradient id="plano" x1="0" y1="${-HZ}" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#20405e"/><stop offset=".3" stop-color="#173452"/><stop offset="1" stop-color="#0f2a44"/></linearGradient>
<linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#145a7c"/><stop offset=".1" stop-color="#0d4565"/><stop offset=".5" stop-color="#062842"/><stop offset="1" stop-color="#020b15"/></linearGradient>
<linearGradient id="cresta" x1="0" y1="-10" x2="0" y2="30" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2f7fa4"/><stop offset=".45" stop-color="#17648a"/><stop offset=".65" stop-color="#145a7c"/><stop offset="1" stop-color="#145a7c" stop-opacity="0"/></linearGradient>
<linearGradient id="velo" x1="0" y1="0" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1a6a8e" stop-opacity=".5"/><stop offset=".05" stop-color="#0d4565" stop-opacity=".68"/><stop offset=".5" stop-color="#05253c" stop-opacity=".86"/><stop offset="1" stop-color="#020b15" stop-opacity=".92"/></linearGradient>
<linearGradient id="rayo" x1="0" y1="0" x2="0" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#bfe6ff" stop-opacity=".2"/><stop offset=".4" stop-color="#9fd6f6" stop-opacity=".08"/><stop offset="1" stop-color="#9fd6f6" stop-opacity="0"/></linearGradient>
<linearGradient id="roca" x1="0" y1="340" x2="0" y2="760" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2c3654"/><stop offset="1" stop-color="#151b30"/></linearGradient>
<linearGradient id="sombraRoca" x1="1240" y1="0" x2="1600" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#04060d" stop-opacity="0"/><stop offset="1" stop-color="#04060d" stop-opacity=".55"/></linearGradient>
<linearGradient id="arena" x1="0" y1="900" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#173a4a"/><stop offset=".25" stop-color="#0e2836"/><stop offset="1" stop-color="#050f17"/></linearGradient>
<linearGradient id="huiro" x1="0" y1="560" x2="0" y2="980" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#29452c"/><stop offset="1" stop-color="#0d2219"/></linearGradient>
<linearGradient id="escama" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3448"/><stop offset=".5" stop-color="#3b6680"/><stop offset="1" stop-color="#86aec2"/></linearGradient>
<linearGradient id="gris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2834"/><stop offset=".55" stop-color="#34495a"/><stop offset="1" stop-color="#7d909e"/></linearGradient>
<linearGradient id="lomo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f3b52"/><stop offset=".5" stop-color="#3f6880"/><stop offset="1" stop-color="#a9c7d6"/></linearGradient>
<linearGradient id="mojado" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050915" stop-opacity="0"/><stop offset=".25" stop-color="#050915" stop-opacity=".45"/><stop offset="1" stop-color="#050915" stop-opacity=".6"/></linearGradient>
<linearGradient id="soplo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f4fb" stop-opacity="0"/><stop offset=".45" stop-color="#e8f4fb" stop-opacity=".55"/><stop offset="1" stop-color="#e8f4fb" stop-opacity=".15"/></linearGradient>
<clipPath id="sobre"><rect x="-200" y="-300" width="400" height="300"/></clipPath><clipPath id="debajo"><rect x="-200" y="0" width="400" height="200"/></clipPath>
<linearGradient id="hazg" x1="${FX}" y1="0" x2="${FX - 1150}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2cc" stop-opacity=".75"/><stop offset=".25" stop-color="#ffeec4" stop-opacity=".3"/><stop offset="1" stop-color="#ffeec4" stop-opacity="0"/></linearGradient>
<radialGradient id="brillo"><stop offset=".1" stop-color="#c8fff0"/><stop offset=".2" stop-color="#6fffd8" stop-opacity=".5"/><stop offset="1" stop-color="#6fffd8" stop-opacity="0"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".75"/><stop offset=".25" stop-color="#ffd690" stop-opacity=".25"/><stop offset="1" stop-color="#ffd690" stop-opacity="0"/></radialGradient>
<radialGradient id="farol"><stop offset="0" stop-color="#ffd07a" stop-opacity=".8"/><stop offset=".3" stop-color="#ffc060" stop-opacity=".22"/><stop offset="1" stop-color="#ffc060" stop-opacity="0"/></radialGradient>
<radialGradient id="ventana"><stop offset="0" stop-color="#ffc870" stop-opacity=".5"/><stop offset="1" stop-color="#ffc870" stop-opacity="0"/></radialGradient>
<radialGradient id="lunaHalo"><stop offset="0" stop-color="#e8eefc" stop-opacity=".32"/><stop offset=".35" stop-color="#b8c8ec" stop-opacity=".1"/><stop offset="1" stop-color="#b8c8ec" stop-opacity="0"/></radialGradient>
<radialGradient id="lunag" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#fbf6e8"/><stop offset=".75" stop-color="#ece3cc"/><stop offset="1" stop-color="#cfc4a6"/></radialGradient>
<linearGradient id="laton" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d38c"/><stop offset=".5" stop-color="#b98a35"/><stop offset="1" stop-color="#6e4c17"/></linearGradient>
<filter id="difuso" filterUnits="userSpaceOnUse" x="-100" y="-20" width="1800" height="760"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="haz" filterUnits="userSpaceOnUse" x="${FX - 1200}" y="${LYR - 140}" width="1260" height="320"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="suave" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.2"/></filter>
<filter id="nube" x="-.2" y="-1" width="1.4" height="3"><feGaussianBlur stdDeviation="6"/></filter>
<path id="pez" d="${PEZ}"/><path id="delfin" d="${DELFIN}" fill="url(#lomo)"/><path id="tiburon" d="${TIBURON}" fill="url(#gris)"/><path id="roca1" d="${ROCA}"/>
<clipPath id="bajo"><rect y="2" width="1600" height="800"/></clipPath><clipPath id="croca"><use href="#roca1"/></clipPath>
</defs><style>
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.nu{animation-name:nu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nu{from{transform:translateX(-50px)}to{transform:translateX(50px)}}
.gl{fill:#f3e9c9;animation-name:gl;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes gl{from{opacity:.3}to{opacity:1}}
.ol{animation-name:ol;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes ol{to{transform:translateX(400px)}}
.ry{transform-origin:400px -400px;animation-name:ry;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ry{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
.pl{animation-name:pl;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes pl{0%,100%{opacity:.25;transform:translate(0,0)}50%{opacity:1;transform:translate(6px,-10px)}}
.bu{fill:#8fd0f0;fill-opacity:.08;stroke:#a8dcff;stroke-opacity:.45;animation-name:bu;animation-timing-function:ease-in;animation-iteration-count:infinite}@keyframes bu{0%{transform:translate(0,0);opacity:0}8%{opacity:1}92%{opacity:1}100%{transform:translate(var(--dx),${(Wb - 920).toFixed(2)}px);opacity:0}}
.nd,.ni{animation-timing-function:linear;animation-iteration-count:infinite}.nd{animation-name:nd}.ni{animation-name:ni}@keyframes nd{from{transform:translateX(-260px)}to{transform:translateX(1860px)}}@keyframes ni{from{transform:translateX(1860px)}to{transform:translateX(-260px)}}
.al{animation-name:al;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes al{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
.bo{animation-name:bo;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes bo{from{transform:translateY(-1.5px) rotate(-3deg)}to{transform:translateY(1.5px) rotate(3.5deg)}}
.lp{animation-name:lp;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes lp{from{opacity:.6}to{opacity:1}}
.hz{animation-name:hz;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes hz{from{transform:scaleX(1)}to{transform:scaleX(-1)}}
.de{opacity:0;animation-name:de;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes de{0%,18%{opacity:0}25%{opacity:1}32%,100%{opacity:0}}
.mo{opacity:0;animation:mo 3s linear 1 both}@keyframes mo{0%{opacity:0}10%{opacity:1}70%{opacity:1}100%{opacity:0}}
.bl{transform:translate(0,56px);animation:bl 3s 1 both}@keyframes bl{0%{transform:translate(0,56px) rotate(0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}30%{transform:translate(-16px,4px) rotate(-2deg)}58%{transform:translate(-30px,2px) rotate(1deg);animation-timing-function:cubic-bezier(.5,0,.8,.5)}100%{transform:translate(-50px,70px) rotate(10deg)}}
.so{opacity:0;transform-origin:0 0;animation:so 3s ease-out 1 both}@keyframes so{0%,26%{opacity:0;transform:translate(0,0) scale(.35,.15)}34%{opacity:1;transform:translate(0,0) scale(.8,.85)}62%{opacity:.75;transform:translate(-6px,-6px) scale(1.05,1)}100%{opacity:0;transform:translate(-18px,-16px) scale(1.5,1.15)}}
.ar{opacity:0;animation:ar 3s ease-out 1 both}@keyframes ar{0%,18%{opacity:0;transform:scale(.4,1)}30%{opacity:.7}100%{opacity:0;transform:scale(1.6,1)}}
.me{font:600 9.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.4px;fill:#9fc6d6;text-anchor:middle}.mv{font:700 22px 'Segoe UI',system-ui,sans-serif;fill:#eef9ff;text-anchor:middle}
${compas.css(CSS_COMPAS + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}
<g class="nu" style="${fase(140, 1, 0, 2)}" filter="url(#nube)"><path d="${NUBES[0]}" fill="#30466c" fill-opacity=".42"/><path d="${NUBES[1]}" fill="#22365a" fill-opacity=".4"/><path d="${NUBES[2]}" fill="#22365a" fill-opacity=".3"/></g>
<circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="150" fill="url(#lunaHalo)"/><g transform="translate(${LUNA[0]} ${LUNA[1]})"><circle r="24" fill="url(#lunag)"/><g fill="#9b937f" fill-opacity=".35" filter="url(#suave)"><path d="M-14-8C-12-15-4-17 1-13C5-9 1-4-3-2C-7 1-5 6-9 7C-14 8-16 0-14-8Z"/><path d="M4 2C8-1 14 1 14 6C14 11 9 14 5 12C2 10 1 5 4 2Z"/><path d="M6-12C9-15 13-13 13-10C12-7 8-7 6-12Z"/></g></g>
<g class="xw" ${posAgua}>
<rect x="0" y="${-HZ - 150}" width="1600" height="150" fill="url(#bruma)"/><rect x="-10" y="${-HZ}" width="1620" height="${HZ + 16}" fill="url(#plano)"/><path d="${COSTA}" fill="#0c1b2f"/>
<path d="${ESTELAS}" fill="#9cc4e4" fill-opacity=".09"/><path d="${lente(LUNA[0], -HZ / 2, 34, 12)}" fill="#e8e2c8" fill-opacity=".07" filter="url(#nube)"/><g filter="url(#suave)">${glints(0)}${glints(1)}</g>
<g class="xc" style="transform-origin:0 12px"><rect x="-10" y="12" width="1620" height="${(1000 - W).toFixed(2)}" fill="url(#agua)"/></g>
<g class="ol" style="${fase(11, K_TRABAJO)}">${olaFija(30, 'fill="url(#cresta)"')}${olaFija(undefined, 'fill="#8fd2f0" fill-opacity=".3"')}</g>
<g clip-path="url(#bajo)"><g class="ry" style="${fase(30, 1, 0, 2)}" filter="url(#difuso)" fill="url(#rayo)">${RAYOS}</g></g>
</g>
<path d="${ARRECIFE}" fill="#0a2536" fill-opacity=".9"/>
${lejanos}${conVelo(plancton)}
<use href="#roca1" fill="url(#roca)"/>${mojado}<g clip-path="url(#croca)"><path d="${LUZ_ROCA}" fill="#a9bde0" fill-opacity=".1"/><path d="${BRILLO_ROCA}" fill="#c4d2ee" fill-opacity=".12"/><path d="${CIMA}" fill="#b6c6e6" fill-opacity=".16"/>${CARAS_ROCA.map(c => `<path d="${c.d}" fill="${c.fill}" fill-opacity="${c.op}"/>`).join('')}<rect x="1180" y="300" width="500" height="720" fill="url(#sombraRoca)"/>
<g class="xw" ${posAgua}><g class="ol" style="${fase(11, K_TRABAJO)}">${olaFija(700, 'fill="url(#velo)"')}${olaFija(undefined, 'fill="#8fd2f0" fill-opacity=".3"')}</g></g></g>
${haz}<g transform="matrix(${ESC} 0 0 ${ESC} ${f1(FX * (1 - ESC))} ${f1(FY * (1 - ESC))})">${FARO}${CUPULA}${CASA}${lucesFaro}${destello}${llamada}</g>
<g class="xw" ${posAgua}>${boya}</g>
${cercanos}
<path d="${ARENA}" fill="url(#arena)"/><path d="${ONDULAS}" fill="#3f7690" fill-opacity=".1"/>
<g fill="#0b2d3c" fill-opacity=".85">${pastos}</g>
${PIEDRAS.map(p => `<path d="${p.d}" fill="#071822"/><path d="${p.luz}" fill="#24546a" fill-opacity=".35"/>`).join('')}
${algas}${conVelo(burbujas)}<g class="xw" ${posAgua}>${saltos}${tiburon}${respiro}</g>${clawd}
<g class="ind"><path d="M60 128C62 150 76 168 92 190M190 128C188 150 174 168 158 190" stroke="#0b0f12" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="92" y="58" width="66" height="16" rx="4" fill="url(#laton)" stroke="#3b2a0e"/>${manometro(60, etq.contexto, s.contexto, antesC, s.contextoTxt, 0, mueveC, fundeC)}${manometro(190, etq.limite, s.limite, antesL, s.limiteTxt, 1, mueveL, fundeL)}</g>
</svg>`
}
