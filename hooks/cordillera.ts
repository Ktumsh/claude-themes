import { CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'
import { azar, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, fundidoFijo, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unionItems, type Estado, type Compas, unCompas } from './comun.ts'

const { n, r } = azar(19)

const ESTRELLAS = Array.from({ length: 110 }, (_, i) => ({ x: n(0, 1600), y: n(0, 560), r: n(0.5, 1.8), c: i % 3, d: n(0, 9) }))
const COPOS = Array.from({ length: 130 }, () => ({ x: n(-80, 1680), r: n(1, 3.2), dx: n(-70, 70), dur: n(9, 20), d: n(0, 20) }))

type P = [number, number]
const xy = (p: P) => `${+p[0].toFixed(1)} ${+p[1].toFixed(1)}`
const linea = (pts: P[]) => pts.map(xy).join('L')
const al = (a: number) => (r() * 2 - 1) * a

// Dos pasadas de desplazamiento del punto medio: la clave k queda en el índice 4k.
function quebrar(claves: P[], amp: number): P[] {
  let pts = claves
  for (let k = 0; k < 2; k++) {
    const sig: P[] = [pts[0]!]
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1])
      sig.push([(a[0] + b[0]) / 2 + al(0.06 * largo), (a[1] + b[1]) / 2 + al(amp * largo)], b)
    }
    pts = sig
  }
  return pts
}
const alturaEn = (pts: P[], x: number) => {
  const i = Math.max(1, pts.findIndex(p => p[0] >= x))
  const [a, b] = [pts[i - 1]!, pts[i]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}

// Manto de nieve: todo lo que queda sobre y=0. La roca asoma en `muescas` (aristas) y la nieve baja en paños entre ellas.
function manto(muescas: [number, number][], ola: number, aspereza = 5, caida = 0) {
  const f = r() * 6
  const xs = [-60, ...muescas.map(m => m[0]), 1720]
  const base = (x: number) => {
    const k = xs.findIndex(v => v > x)
    const [a, b] = [xs[k - 1]!, xs[k]!]
    const panio = caida * Math.pow(Math.sin((Math.PI * (x - a)) / (b - a)), 1.6) * Math.min(1, (b - a) / 160)
    return panio + ola * (Math.sin(x / 150 + f) + 0.6 * Math.sin(x / 61 + f * 3) + 0.3 * Math.sin(x / 23 + f * 5))
  }
  const borde: P[] = []
  let i = 0
  for (let x = -60; x < 1680; ) {
    const muesca = muescas[i]
    if (muesca && x > muesca[0] - 26) {
      const [mx, h] = muesca
      const w = 10 + r() * 7
      const y0 = base(mx)
      borde.push([mx - w * 1.6, base(mx - w * 1.6)], [mx - w * 0.9, y0 - h * 0.3], [mx - w * 0.5, y0 - h * 0.45], [mx - w * 0.2, y0 - h * 0.85], [mx + al(2), y0 - h], [mx + w * 0.25, y0 - h * 0.7], [mx + w * 0.55, y0 - h * 0.5], [mx + w, y0 - h * 0.2], [mx + w * 1.6, base(mx + w * 1.6)])
      x = mx + w * 1.6 + 10
      i++
      continue
    }
    borde.push([x, base(x) + al(aspereza)])
    x += 11 + r() * 14
  }
  return `M-60 -1400H1720V0L${linea(borde.reverse())}Z`
}

// Cara en sombra a la izquierda de cada cumbre lejana; su cierre queda oculto tras el macizo y la bruma.
function sombras(claves: P[], pts: P[]) {
  let d = ''
  for (let k = 1; k < claves.length - 1; k++) {
    const [izq, cima, der] = [claves[k - 1]!, claves[k]!, claves[k + 1]!]
    if (!(cima[1] < izq[1] && cima[1] < der[1])) continue
    const alto = 900 - cima[1]
    const espolon = [0.15, 0.4, 1].map((t): P => [cima[0] + alto * 0.42 * t + al(3), cima[1] + t * alto])
    d += `M${linea(pts.slice(4 * (k - 1), 4 * k + 1))}L${linea(espolon)}L${izq[0] - (900 - izq[1]) * 0.6} 900Z`
  }
  return d
}

const LEJANA_K: P[] = [[-40, 600], [60, 570], [150, 588], [250, 536], [340, 566], [430, 548], [520, 576], [610, 520], [700, 556], [790, 536], [880, 572], [960, 512], [1050, 560], [1130, 548], [1210, 584], [1300, 556], [1400, 590], [1490, 560], [1640, 596]]
const LEJANA = quebrar(LEJANA_K, 0.07)
const SOMBRA_LEJANA = sombras(LEJANA_K, LEJANA)

const MACIZO: P[] = [[-40, 690], [0, 668], [50, 642], [90, 614], [130, 594], [160, 566], [190, 552], [222, 522], [245, 484], [262, 472], [282, 446], [300, 420], [318, 402], [330, 392], [344, 400], [352, 410], [362, 404], [372, 400], [392, 414], [410, 430], [432, 446], [452, 452], [470, 448], [490, 466], [505, 482], [540, 500], [575, 530], [610, 546], [650, 578], [700, 600], [760, 640], [820, 656], [880, 690], [940, 702], [1000, 700], [1060, 662], [1110, 642], [1150, 604], [1190, 586], [1225, 550], [1262, 530], [1290, 512], [1306, 520], [1318, 524], [1336, 514], [1350, 516], [1385, 540], [1430, 562], [1470, 590], [1520, 602], [1570, 630], [1640, 650]]
const CIMA = MACIZO[13]!

const ARISTAS: Record<string, P[]> = {
  borde: [[-40, 690], [-40, 900]],
  a5: [[222, 522], [206, 570], [184, 620], [176, 680], [136, 770], [92, 880]],
  a1: [[330, 392], [318, 448], [296, 506], [288, 560], [264, 612], [256, 680], [232, 760], [206, 880]],
  a2: [[372, 400], [386, 452], [414, 500], [420, 560], [452, 624], [466, 700], [506, 790], [532, 880]],
  a3: [[470, 448], [492, 500], [500, 560], [530, 620], [546, 690], [590, 780], [624, 880]],
  a4: [[575, 530], [598, 580], [604, 640], [640, 700], [660, 770], [716, 880]],
  b0: [[1000, 700], [982, 760], [962, 840], [952, 880]],
  b3: [[1190, 586], [1178, 640], [1160, 700], [1148, 760], [1112, 880]],
  b1: [[1290, 512], [1280, 560], [1262, 610], [1264, 670], [1240, 740], [1206, 880]],
  b2: [[1350, 516], [1364, 566], [1388, 610], [1392, 670], [1428, 750], [1468, 880]],
  fin: [[1640, 650], [1640, 900]],
}
const tramoMacizo = (a: P, b: P) => MACIZO.slice(MACIZO.indexOf(a), MACIZO.indexOf(b) + 1)
const cara = (a: string, b: string) => {
  const [ea, eb] = [ARISTAS[a]!, ARISTAS[b]!]
  const cresta = tramoMacizo(MACIZO.find(p => p[0] === ea[0]![0])!, MACIZO.find(p => p[0] === eb[0]![0])!)
  return `M${linea([...ea].reverse())}L${linea(cresta)}L${linea(eb)}Z`
}
const CARAS = [
  { d: cara('borde', 'a5') + cara('b0', 'b3'), fill: '#06051a', op: 0.5 },
  { d: cara('a5', 'a1') + cara('b3', 'b1'), fill: '#06051a', op: 0.36 },
  { d: cara('a3', 'a4'), fill: '#06051a', op: 0.22 },
  { d: cara('a1', 'a2') + cara('b1', 'b2') + cara('a4', 'b0'), fill: '#c3c8f0', op: 0.06 },
  { d: cara('a2', 'a3') + cara('b2', 'fin'), fill: '#c3c8f0', op: 0.13 },
]
const MUESCAS_MACIZO: [number, number][] = [[212, 46], [291, 64], [417, 58], [497, 44], [584, 38], [1182, 40], [1284, 56], [1357, 50]]
const MUESCAS_LEJANA: [number, number][] = [[268, 26], [628, 30], [806, 22], [978, 30], [1146, 22], [1318, 26], [1506, 22]]

const HX = 1300
const HY = 774
const CERCANA = quebrar([[-40, 860], [60, 830], [160, 806], [260, 788], [330, 782], [420, 786], [500, 806], [600, 836], [720, 856], [860, 866], [1000, 858], [1120, 828], [1200, 798], [1260, 776], [1340, 774], [1420, 790], [1520, 808], [1640, 824]], 0.025).map((p): P => (Math.abs(p[0] - HX) < 40 ? [p[0], HY] : p))

const CAPAS = [
  { id: 0, d: `M${linea(LEJANA)}V900H-40Z`, manto: manto(MUESCAS_LEJANA, 9, 4, 26), linea: (c: number) => 462 + 140 * c, nieve: '#aab0dc', opN: 0.5 },
  { id: 1, d: `M${linea(MACIZO)}V900H-40Z`, manto: manto(MUESCAS_MACIZO, 10, 4, 52), linea: (c: number) => 360 + 290 * Math.pow(c, 0.9), nieve: '#dfe3f2', opN: 0.92 },
  { id: 2, d: `M${linea(CERCANA)}V1000H-40Z`, manto: manto([], 9, 1), linea: (c: number) => 700 + 300 * Math.max(0, c - 0.45), nieve: '#a9aec6', opN: 0.55 },
]

const SENDA: P[] = [[286, 752], [282, 712], [292, 676], [287, 642], [298, 606], [294, 574], [304, 540], [306, 506], [314, 474], [318, 446]]
const largos = SENDA.slice(1).map((p, i) => Math.hypot(p[0] - SENDA[i]![0], p[1] - SENDA[i]![1]))
const TOTAL = largos.reduce((a, b) => a + b, 0)
const KF_SENDA = SENDA.map((p, i) => {
  const pc = (100 * largos.slice(0, i).reduce((a, b) => a + b, 0)) / TOTAL
  const op = i === 0 || i === SENDA.length - 1 ? 0 : 1
  return `${+pc.toFixed(2)}%{transform:translate(${p[0]}px,${p[1]}px);opacity:${op}}`
}).join('')
const ANDINISTAS = [0, 0.23, 0.31, 0.62, 0.7].map(d => ({ d, en: SENDA[1 + Math.floor((1 - d) * (SENDA.length - 3))]! }))

const bezier = (c: P[], t: number): P => {
  const u = 1 - t
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [0, 1].map(j => c.reduce((a, p, i) => a + k[i]! * p[j]!, 0)) as P
}
// Franja que se ensancha a lo largo de una curva; su cierre lejano queda donde el degradado ya es transparente.
function pluma(c: P[], w0: number, w1: number) {
  const a: P[] = []
  const b: P[] = []
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    const [p, q] = t < 1 ? [bezier(c, t), bezier(c, t + 0.01)] : [bezier(c, 0.99), bezier(c, 1)]
    const largo = Math.hypot(q[0] - p[0], q[1] - p[1])
    const w = (w0 + (w1 - w0) * Math.sin((t * Math.PI) / 2)) / 2
    const [nx, ny] = [((p[1] - q[1]) / largo) * w, ((q[0] - p[0]) / largo) * w]
    const c0 = bezier(c, t)
    a.push([c0[0] + nx, c0[1] + ny])
    b.push([c0[0] - nx, c0[1] - ny])
  }
  return `M${linea(a)}L${linea(b.reverse())}Z`
}

const CURVA_PENACHO: P[] = [[0, 1], [-80, -2], [-170, -16], [-280, -8]]
const PENACHO = [
  { d: pluma(CURVA_PENACHO, 10, 90), op: 0.28, f: 'bruma' },
  { d: pluma([[-4, 2], [-40, 14], [-100, 28], [-190, 30]], 6, 50), op: 0.26, f: 'bruma' },
  { d: pluma(CURVA_PENACHO, 6, 40), op: 0.42, f: 'velo' },
  { d: pluma([[0, 0], [-30, -1], [-70, -5], [-110, -5]], 4, 14), op: 0.45, f: 'velo' },
].map(p => `<path d="${p.d}" fill="url(#pn)" fill-opacity="${p.op}" filter="url(#${p.f})"/>`).join('')
const GRANOS = Array.from({ length: 9 }, (_, i) => ({ y: n(-4, 4), gx: n(-280, -170), gy: n(-24, 6), r: n(0.7, 1.3), d: 0.15 + i * 0.15 }))
const PENACHOS: [P, number, number][] = [[[CIMA[0] + 1, CIMA[1]], 1, 0], [[1291, 512], 0.75, 0.2]]

const ruta = (pts: [number, P][], fin: number) =>
  pts.map(([t, p], i) => `${t}%{transform:translate(${p[0]}px,${p[1]}px);opacity:${i === 0 ? 0 : 1}}`).join('') + `${fin}%{opacity:1}100%{transform:translate(${pts.at(-1)![1].join('px,')}px);opacity:0}`
const KF_CUMBRE = [
  ruta([[0, [324, 412]], [32, [330, 392]]], 86),
  ruta([[0, [315, 430]], [50, [319, 401.5]]], 88),
]
const ANDINISTA = `<path d="M-1.2 0L-.9-2.6L-1.5-3L-1.4-4.9Q-.3-5.9 1-5.1L1.1-2.7L.7 0H.1L0-2.2L-.5 0Z" fill="#141226"/><circle cy="-6.1" r=".95" fill="#141226"/><circle cx=".7" cy="-6.2" r=".55" fill="#ffe2a8"/>`
const PORTADOR = `${ANDINISTA}<path d="M.6-5L2.4-9.4L3-9.1L1.3-4.6Z" fill="#141226"/>`
const [FX, FY] = [CIMA[0] + 2.8, CIMA[1] - 9.6]
const HUMO = [
  { d: pluma([[0, 0], [-6, -30], [-30, -62], [-74, -84]], 6, 72), op: 0.5, f: 'bruma' },
  { d: pluma([[0, 0], [2, -34], [-14, -72], [-42, -108]], 4, 42), op: 0.45, f: 'velo' },
  { d: pluma([[0, 0], [-2, -20], [-10, -40], [-24, -56]], 3, 16), op: 0.7, f: 'velo' },
].map(p => `<path d="${p.d}" fill-opacity="${p.op}" filter="url(#${p.f})"/>`).join('')

const ARAUCARIAS = [[1214, 72], [1384, 62], [1456, 92]].map(([x, h]) => {
  const y = alturaEn(CERCANA, x!) + 4
  const w = h! * 0.36
  const pisos = [[0.74, 1], [0.84, 0.85], [0.93, 0.62], [1, 0.32]].map(([f, a]) => {
    const [py, pw] = [-h! * f!, w * a!]
    return `<path d="M0 ${py}Q${-pw * 0.6} ${py + 2} ${-pw} ${py - 6}M0 ${py}Q${pw * 0.6} ${py + 2} ${pw} ${py - 6}" fill="none" stroke="#05050a" stroke-width="2"/><ellipse cx="${-pw}" cy="${py - 7}" rx="${(pw * 0.32 + 2).toFixed(1)}" ry="3.6"/><ellipse cx="${pw}" cy="${py - 7}" rx="${(pw * 0.32 + 2).toFixed(1)}" ry="3.6"/>`
  })
  return `<g transform="translate(${x} ${y.toFixed(1)})"><path d="M-2.4 0L-1.1 ${-h!}H1.1L2.4 0Z"/>${pisos.join('')}<ellipse cy="${-h! - 5}" rx="${(w * 0.22).toFixed(1)}" ry="4"/></g>`
}).join('')

// Cara visible de la luna vista desde el hemisferio sur (girada 180°): mares, Copérnico y Tycho con sus rayos.
const LUNA = discoLunar(44, { mar: '#9a937f', opMar: '.42', raya: '#fff8e6', ancho: '.8', brillo: '#fffaf0', aro: '#fff6e0', crater: '#9a907a' })

const ESQUINA = esquina('ind', 190)

const K_AURORA = 40 / 9

const unidadC = (v: number | null) => Math.min(1, Math.max(0, (v ?? 3) / 100))
const luzDe = (v: number | null) => (v === null ? 1 : Math.min(1, Math.max(0, 1 - v / 100)))

const nieveDe = (c: number) => {
  const h = 3 + c * 11
  return `M-6 6Q-6 ${-h} 20 ${-h}H226Q252 ${-h} 252 6Q236 ${8 + c * 6} 222 4Q200 ${10 + c * 8} 178 4Q130 ${7 + c * 4} 90 4Q60 ${9 + c * 7} 36 4Q14 ${7 + c * 5} -6 6Z`
}

// ---------- Clawd: sube con los andinistas desde la cresta cercana ----------

const U = 3.2
const UA = 2.3
const suelo = (x: number): P => [x, +(alturaEn(CERCANA, x) + 1).toFixed(1)]
const CASA = suelo(360)
const PIE: P = [339, 755]
const ALTO: P = [311, 753]
const D_TAREA = 16
const TAREA = recorrido('kt', [[0, ...CASA, 1], [0.06, ...CASA, -1], [0.22, ...PIE, -1], [0.25, ...PIE, -1], [0.32, ...ALTO, -1], [0.4, ...ALTO, 1], [0.54, ...ALTO, 1], [0.58, ...ALTO, -1], [0.62, ...ALTO, 1], [0.69, ...PIE, 1], [0.72, ...PIE, 1], [0.86, ...CASA, 1], [1, ...CASA, 1]], D_TAREA)
// Uno en el hueco libre al pie del lomo, delante de Clawd; los otros dos en la repisa, donde estaban, detrás de él.
const ESTACIONES: P[] = [[305, 799], [333, 753], [300, 754]]
const ENTRADA = (y: number): P => [-60, y < 770 ? 860 : y + 64]
// Ciclo del ayudante: gira hacia la cumbre, enciende su frontal, barre la subida con el haz mientras da un paso, la apaga y vuelve.
const D_AYUDA = 9
const FAENA = recorrido('kh', [[0, 0, 0, 0], [0.08, 0, 0, 0], [0.081, 0, 0, -1], [0.24, 0, 0, -1], [0.3, -4, 0, -1], [0.4, -4, 0, -1], [0.46, 0, 0, -1], [0.56, 0, 0, -1], [0.561, 0, 0, 0], [1, 0, 0, 0]], D_AYUDA)
const CSS_AYUDA =
  FAENA.css +
  `.khc{animation:khc ${D_AYUDA}s ease-in-out infinite}@keyframes khc{0%,10%{transform:none}12%{transform:scale(1.04,.94)}14%,100%{transform:none}}` +
  `.khe{animation:khe ${D_AYUDA}s linear infinite}@keyframes khe{0%,13.9%{opacity:0}14%,50%{opacity:1}50.1%,100%{opacity:0}}` +
  `.khv{animation:khv ${D_AYUDA}s ease-in-out infinite}@keyframes khv{0%,14%{opacity:0;transform:none}17%{opacity:1;transform:none}26%{transform:rotate(9deg)}36%{transform:rotate(-4deg)}46%{opacity:1;transform:none}49%,100%{opacity:0;transform:none}}`
const HAZ = '<linearGradient id="khaz" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-26" y2="0"><stop offset="0" stop-color="#ffd59a" stop-opacity=".34"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></linearGradient>'
const CHISPAS_K = [[-32, -10], [-22, -26], [-6, -34], [10, -30], [22, -16]] as const
const CINTA = '<path d="M2 1h13v.7H2z" fill="#262436"/>'
const FRONTAL = (encendido: boolean) => `${encendido ? '<circle cx="8.5" cy="1.1" r="3.2" fill="url(#frontal)"/>' : ''}<path d="M7.7.3h1.6v1.6H7.7z" fill="${encendido ? '#ffe2a8' : '#6a6458'}"/>`

// Lomo de roca al pie de la ruta: la ladera derecha sube desde el campamento y arriba queda una repisa nevada.
const LOMO = '<g transform="translate(-10 0)"><path d="M258 792C268 776 279 761 291 755C305 749 335 749 347 754C357 759 369 775 380 790Z" fill="#1b1a30"/><path d="M258 792C268 776 279 761 291 755C296 753 300 752 304 752C296 760 290 774 288 792Z" fill="#100f1e"/><path d="M286 760C300 750 336 749 349 755C357 760 363 768 368 776C358 767 351 761 341 758C321 754 302 755 286 760Z" fill="#cfd3e6" fill-opacity=".85"/></g>'

// Caminata de varias rectas: los ayudantes de la repisa bajan por la ladera del lomo antes de seguir por la cresta.
function tramo(nombre: string, pts: P[], desdeMs: number, ahoraMs: number, retardo = 0) {
  const largos = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]))
  const total = largos.reduce((a, b) => a + b, 0)
  const dur = Math.max(0.3, total / 70)
  const t = transcurrido(desdeMs, ahoraMs) / 1000 - retardo
  const vivo = enCurso(desdeMs, ahoraMs, (dur + retardo) * 1000)
  let acc = 0
  const kf = pts.map((p, i) => `${+((100 * (acc += i ? largos[i - 1]! : 0)) / total).toFixed(1)}%{transform:translate(${p[0]}px,${p[1]}px)}`).join('')
  return { vivo, restante: Math.max(0, dur - t), css: vivo ? `.${nombre}{animation:${nombre} ${dur.toFixed(2)}s linear ${(-t).toFixed(3)}s 1 both}@keyframes ${nombre}{${kf}}` : '' }
}
const PIE_LOMO = suelo(252)


const CSS_COMPAS =
  `.se{opacity:0;animation:se .9s ease-in 1 forwards}@keyframes se{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(-30px,110px) rotate(140deg)}}` +
  `.al{opacity:0;transform-origin:0 0;animation:al 2.6s cubic-bezier(.45,0,.75,1) 1 forwards}@keyframes al{0%{opacity:0;transform:scale(.5,.04)}10%{opacity:.95}62%{opacity:.85;transform:scale(1,1)}100%{opacity:0;transform:scale(1.4,1.1)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#dfe3f2"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  const tarea = enTarea(s)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), CASA, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(TAREA.css, CSS_RESPIRA)
    reglas.push(`.kt,.kto,.ktq,.ktm{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/>${CINTA}<g class="kto"><use href="#ko"/>${FRONTAL(true)}</g></g>`
    principal = `<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const mira = TAREA.lugar(faseAlParar(s, D_TAREA))[0] < CASA[0] ? 1 : -1
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira }) + CINTA + `<g transform="translate(${mira} 0)">${FRONTAL(true)}</g>`))}`, 'kv')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/>${CINTA}<g transform="translate(1 0)"><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}"/>${FRONTAL(!s.inactivo)}</g></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? `<g transform="translate(9 -7)"><path d="M0 0h7v3H3v1H2V3H0z" fill="#e6e9f6" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#2c2a50"/></g>` : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? `<g transform="translate(-8 0)">${zetas(-((ahoraMs - s.inactivoMs) / 1000))}</g>` : ''}`))}`)
  }

  const ayudantes = ESTACIONES.map((est, i) => {
    const fuera = ENTRADA(est[1])
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const ruta = est[1] < 770 ? [fuera, PIE_LOMO, est] : [fuera, est]
    const p = entra ? tramo(`kae${i}`, ruta, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? tramo(`kas${i}`, ruta.reverse(), s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    if (p?.vivo) {
      reglas.push(p.css)
      const m = sale ? -1 : 1
      return figura(sale ? fuera : est, `${escala(UA, sombra())}${evento(escala(UA, sprite({ anda: p.restante, mira: m })), true)}`, entra ? `kae${i}` : `kas${i}`) + figura(sale ? fuera : est, evento(escala(UA, `${CINTA}<g transform="translate(${m} 0)">${FRONTAL(false)}</g>`), true), entra ? `kae${i}` : `kas${i}`)
    }
    const retraso = enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)
    const fase = `style="animation-delay:${retraso}"`
    const haz = `<g transform="translate(8.5 1.1)"><g class="khv" opacity="0" ${fase}><g transform="rotate(24)"><path d="M0-.4L-26-5.5V5.5L0 .4Z" fill="url(#khaz)"/><path d="M0-.3L-22-2.4V2.4L0 .3Z" fill="url(#khaz)"/></g></g></g>`
    const cuerpo = `<g class="khq" ${fase}><use href="#k1"/></g><g class="khm" ${fase}><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/>${CINTA}<g class="kho" ${fase}><use href="#ko"/>${FRONTAL(false)}<g class="khe" opacity="0" ${fase}>${FRONTAL(true)}</g>${haz}</g>`
    return `<g transform="translate(${est[0]} ${est[1]})"><g class="kh" ${fase}>${escala(UA, sombra())}<g class="khc" ${fase}>${evento(escala(UA, cuerpo), true)}</g></g></g>`
  })
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)
  const capa = (atras: boolean) => ayudantes.filter((_, i) => ESTACIONES[i]![1] < CASA[1] === atras).join('')

  return `${ayudantes.some(h => h.includes('url(#khaz)')) ? `<defs>${HAZ}</defs>` : ''}${capa(true)}${principal}${capa(false)}`
}

export function cordillera(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const muestra = muestreada(s.contextoMs, ahoraMs)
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

  const c = unidadC(s.contexto)
  const cA = unidadC(antesC)
  const luz = luzDe(s.limite)
  const luzA = luzDe(antesL)

  const nieve = (i: number) => {
    const k = CAPAS[i]!
    if (cA !== c) reglas.push(muestra(`xc${i}`, p => `transform:translateY(${k.linea(mezcla(cA, c, p)).toFixed(1)}px)`))
    return `<g clip-path="url(#m${i})"><path class="xc${i}" d="${k.manto}" fill="${k.nieve}" fill-opacity="${k.opN}" style="transform:translateY(${k.linea(c).toFixed(1)}px)"/>`
  }
  const lejana = `<use href="#s0" fill="url(#gl)"/>${nieve(0)}<path d="${SOMBRA_LEJANA}" fill="#0c0b26" fill-opacity=".3"/></g>`
  const macizo = `<use href="#s1" fill="url(#gm)"/>${nieve(1)}${CARAS.map(f => `<path d="${f.d}" fill="${f.fill}" fill-opacity="${f.op}"/>`).join('')}</g>`
  const cercana = `<use href="#s2" fill="url(#gc)"/>${nieve(2)}</g>`

  const NC = COPOS.length
  const co = unionItems(NC, c, cA, c !== cA)
  if (co.total > co.desde) reglas.push(co.sale ? pasoC('xfo', 'opacity:1') : pasoC('xfi', 'opacity:0'))
  const coposHtml = COPOS.slice(0, co.total)
    .map((f, i) => {
      const copo = `<circle class="co" cx="${f.x}" cy="-20" r="${f.r}" style="--dx:${f.dx}px;${fase(f.dur, 1, f.d)}"/>`
      return i < co.desde ? copo : co.sale ? `<g class="xfo" opacity="0">${copo}</g>` : `<g class="xfi">${copo}</g>`
    })
    .join('')

  const estrellas = ESTRELLAS.map(e => {
    const dur = [5, 7, 9][e.c]!
    return `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase(dur, 2, e.d)}"/>`
  }).join('')

  const fugaz = (x: number, y: number, desfase: number) =>
    `<g class="fz" style="animation-delay:${retraso(desfase)}"><line x1="${x}" y1="${y}" x2="${x + 150}" y2="${y - 78}" stroke="url(#fzg)" stroke-width="2.6" stroke-linecap="round"/></g>`
  const estela = ev === 'fugaz' ? fugaz(1150, 130, 0.2) : ev === 'cometa' ? fugaz(1150, 120, 0.1) + fugaz(900, 200, 0.6) + fugaz(1350, 250, 1.1) : ''
  const alud =
    ev === 'rayo'
      ? `<g clip-path="url(#m1)"><g transform="translate(${CIMA[0] - 12} ${CIMA[1] + 20})"><path class="se ${compas.en('se')}" d="M-5-4L4-6L7 1L1 6L-6 3Z" fill="#eef1fa"/><g transform="rotate(19)"><g class="al ${compas.en('al', 0.15)}"><path d="M-4 0C-8 60-13 120-19 180C-25 228-36 262-34 286C-30 302-17 302-12 296C-6 308 8 308 12 298C20 306 34 298 31 282C33 258 24 226 18 180C12 120 8 60 4 0Z" fill="url(#alud)" filter="url(#polvo)"/></g></g></g></g>`
      : ''
  const penachos =
    ev === 'compacta'
      ? PENACHOS.filter(([p]) => CAPAS[1]!.linea(cA) > p[1]).map(
          ([p, e, d]) =>
            `<g transform="translate(${p[0]} ${p[1]}) scale(${e})"><g class="pe" style="animation-delay:${retraso(d)}">${PENACHO}</g><g fill="#eef1fa">${GRANOS.map(
              g => `<circle class="pg" cy="${g.y}" r="${g.r}" style="--gx:${g.gx}px;--gy:${g.gy}px;animation-delay:${retraso(d + g.d)}"/>`,
            ).join('')}</g></g>`,
        ).join('')
      : ''
  const bengala =
    ev === 'envio'
      ? `<g class="hu" style="transform-origin:${FX}px ${FY}px;animation-delay:${retraso()}"><g transform="translate(${FX} ${FY})" fill="url(#hm)">${HUMO}</g></g><g class="bg" style="animation-delay:${retraso()}"><circle cx="${FX}" cy="${FY}" r="190" fill="url(#bgl)"/><circle clip-path="url(#m1)" cx="${FX}" cy="${FY + 40}" r="130" fill="url(#bgn)"/></g>${[PORTADOR, ANDINISTA].map((a, i) => `<g class="cu${i}" style="animation-delay:${retraso()}">${a}</g>`).join('')}<g class="bg" style="animation-delay:${retraso()}"><circle cx="${FX}" cy="${FY}" r="5" fill="url(#bgc)"/><circle cx="${FX}" cy="${FY}" r="1.3" fill="#fff"/></g>`
      : ''

  const opVentana = (v: number) => (0.1 + 0.9 * v).toFixed(4)
  if (luzA !== luz) reglas.push(pasoL('xl', `opacity:${opVentana(luzA)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))
  const ventana = (x: number) => `<circle cx="${x}" cy="-9" r="13" fill="url(#tibia)"/><rect x="${x - 3}" y="-12" width="6" height="6" fill="#ffd58a"/>`
  const luces = `<g class="xl" opacity="${opVentana(luz)}"><ellipse cy="5" rx="50" ry="8" fill="url(#tibia)" opacity=".55"/>${ventana(-14)}</g><g class="xt" opacity="${w1}">${ventana(14)}</g>`
  const refugio = `<g transform="translate(${HX} ${HY}) scale(1.1)"><rect x="12" y="-38" width="6" height="16" fill="#08070f"/><path d="M-24 6V-17H24V6Z" fill="#191725"/><path d="M-24-5H24M-24-11H24" stroke="#08070f" stroke-opacity=".55"/><rect x="-17" y="-12" width="6" height="6" fill="#08070f"/><rect x="11" y="-12" width="6" height="6" fill="#08070f"/><rect x="-4" y="-13" width="8" height="13" fill="#08070f"/><path d="M-2-17.6h4v4.4h-4Z" fill="#08070f"/><path d="M-30-15L0-37L30-15Z" fill="#0c0b15"/><path d="M-31-14.5L0-38.5L31-14.5L27.5-13.6L0-34.2L-27.5-13.6Z" fill="#d6daea" fill-opacity=".85"/>${luces}</g>`

  // Tests: el farol del refugio destella dos veces en verde si pasan o en rojo si fallan.
  const colorBaliza = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (colorBaliza) reglas.push('.rz{opacity:0;animation:rz 2.4s ease-in-out 1 both}@keyframes rz{0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}}')
  const baliza = colorBaliza
    ? `<g transform="translate(${HX} ${HY}) scale(1.1)"><g class="rz" style="animation-delay:${retraso()}"><ellipse cy="5" rx="60" ry="9" fill="url(#rzg)" opacity=".7"/><circle cy="-15.4" r="42" fill="url(#rzg)"/><path d="M-1.2-16.8h2.4v2.8h-2.4Z" fill="${colorBaliza}"/></g></g>`
    : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${HX} ${HY - 17})scale(1.1)`, 90, `<ellipse cy="21" rx="86" ry="11" fill="url(#leg)"/><path d="M-1.2-1.4h2.4v2.8h-2.4Z" fill="#fff0cc"/>`)
  const andinistas =
    s.trabajando || hayTrabajo
      ? `<g class="xt" opacity="${w1}">${ANDINISTAS.map(({ d, en }) => `<g class="an" transform="translate(${en[0]} ${en[1]})" style="${fase(90, 1, d * 90)}"><circle r="4.5" fill="url(#frontal)"/><circle r="2.1" fill="#1a1830" fill-opacity=".55"/><circle r="1.1" fill="#ffe2a8"/></g>`).join('')}</g>`
      : ''

  const velo = (espera: boolean, calma: boolean) => [espera ? 0.35 : calma ? 0.55 : 1, espera ? 0 : calma ? 0.3 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xq${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xq${i}" opacity="${veloAhora[i]}">${html}</g>`)
  if (s.espera) reglas.push('.an{animation-play-state:paused}')
  const fiesta = ev === 'cometa' || ev === 'envio'
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  if (s.clawd && fiesta) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valorTexto = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="224" y="${y + 33}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="224" y="${y + 33}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const fila = (y: number, etiqueta: string, valor: string) =>
    `<rect x="0" y="${y}" width="246" height="48" rx="5" fill="url(#madera)" stroke="#2a190d" stroke-width="2"/>` +
    `<path d="M10 ${y + 15}C70 ${y + 11} 150 ${y + 19} 236 ${y + 14}M10 ${y + 33}C90 ${y + 37} 160 ${y + 29} 236 ${y + 35}" stroke="#2a190d" stroke-opacity=".28" stroke-width="1.2" fill="none"/>` +
    `<circle cx="9" cy="${y + 24}" r="2.2" fill="#2a190d"/><circle cx="237" cy="${y + 24}" r="2.2" fill="#2a190d"/>` +
    `<text x="22" y="${y + 30}" class="et">${etiqueta}</text>${valor}`
  const opNieve = (v: number) => Math.min(1, Math.max(0, (v - 0.08) * 400)).toFixed(3)
  const nN = cA === c ? 0 : Math.ceil(Math.abs(c - cA) * 8)
  if (nN) reglas.push(fundidoFijo('xd', nN, transcurrido(s.contextoMs, ahoraMs)))
  const capa = (v: number, k: number) => +opNieve(v) ? `<path${nN ? ` class="xd${k}" opacity="${+(k === nN)}"` : ''} d="${nieveDe(v)}" fill-opacity="${(0.92 * +opNieve(v)).toFixed(3)}"/>` : ''
  const nieveLetrero = `<g${nN ? ' class="xd" style="isolation:isolate"' : ''} fill="#e3e6f1">${Array.from({ length: nN + 1 }, (_, k) => capa(nN ? mezcla(cA, c, k / nN) : c, k)).join('')}</g>`
  const letrero = `<g class="ind">
<rect x="58" y="96" width="11" height="400" fill="#3a2414"/><rect x="177" y="96" width="11" height="400" fill="#3a2414"/>
${fila(0, etq.contexto, valorTexto(0, s.contexto, s.contextoTxt, 0, fundeC))}${fila(52, etq.limite, valorTexto(52, s.limite, s.limiteTxt, 1, fundeL))}
${nieveLetrero}
</g>`

  const nF = luzA === luz ? 0 : Math.ceil(Math.abs(luz - luzA) * 22)
  if (nF) reglas.push(fundidoFijo('xm', nF, transcurrido(s.limiteMs, ahoraMs)))
  if (luzA !== luz) reglas.push(pasoL('xh', `opacity:${(0.25 + 0.75 * luzA).toFixed(4)}`))
  const opAurora = (w: number) => (0.16 + 0.14 * w) / 0.3
  if (hayTrabajo) reglas.push(pasoT('xa', `opacity:${opAurora(w0).toFixed(4)}`))

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (fiesta ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a16"/><stop offset=".5" stop-color="#121834"/><stop offset=".72" stop-color="#2b2550"/><stop offset=".9" stop-color="#4a3058"/><stop offset="1" stop-color="#5a3552"/></linearGradient>
<linearGradient id="gl" x1="0" y1="500" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4b4a7c"/><stop offset="1" stop-color="#3a3866"/></linearGradient>
<linearGradient id="gm" x1="0" y1="390" x2="0" y2="780" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#34335e"/><stop offset="1" stop-color="#1f1d3a"/></linearGradient>
<linearGradient id="gc" x1="0" y1="770" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#121120"/><stop offset="1" stop-color="#07070d"/></linearGradient>
<linearGradient id="bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d3b6a" stop-opacity="0"/><stop offset="1" stop-color="#3d3b6a" stop-opacity=".75"/></linearGradient>
<linearGradient id="bm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2a50" stop-opacity="0"/><stop offset=".45" stop-color="#2c2a50" stop-opacity=".5"/><stop offset=".75" stop-color="#2c2a50" stop-opacity=".85"/><stop offset="1" stop-color="#2c2a50" stop-opacity=".92"/></linearGradient>
<radialGradient id="jiron" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4a4878" stop-opacity=".4"/><stop offset="1" stop-color="#4a4878" stop-opacity="0"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#f6ecd2" stop-opacity=".62"/><stop offset=".15" stop-color="#f1e4c6" stop-opacity=".4"/><stop offset=".3" stop-color="#d9cdb8" stop-opacity=".17"/><stop offset=".5" stop-color="#b8b2b0" stop-opacity=".065"/><stop offset=".75" stop-color="#9a9aae" stop-opacity=".018"/><stop offset="1" stop-color="#9a9aae" stop-opacity="0"/></radialGradient>
${colorBaliza ? `<radialGradient id="rzg"><stop offset="0" stop-color="${colorBaliza}" stop-opacity=".75"/><stop offset=".25" stop-color="${colorBaliza}" stop-opacity=".22"/><stop offset="1" stop-color="${colorBaliza}" stop-opacity="0"/></radialGradient>` : ''}<radialGradient id="tibia" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffc870" stop-opacity=".6"/><stop offset="1" stop-color="#ffc870" stop-opacity="0"/></radialGradient>
<radialGradient id="frontal" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd59a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></radialGradient>
${Array.from({ length: nF + 1 }, (_, k) => `<mask id="fase${k}"><rect width="1600" height="1000" fill="#000"/><circle cx="1330" cy="170" r="44" fill="#fff"/><circle cx="${(1330 - 88 * (nF ? mezcla(luzA, luz, k / nF) : luz)).toFixed(1)}" cy="170" r="46" fill="#000" filter="url(#terminador)"/></mask>`).join('')}
<radialGradient id="lunag" cx=".44" cy=".42" r=".6"><stop offset="0" stop-color="#fbf4e2"/><stop offset=".7" stop-color="#efe5ca"/><stop offset="1" stop-color="#d6c9a6"/></radialGradient>
<filter id="fau" filterUnits="userSpaceOnUse" x="-300" y="60" width="2200" height="480"><feGaussianBlur stdDeviation="30 26"/></filter><filter id="suave" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.1"/></filter><filter id="terminador" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.6"/></filter>
<linearGradient id="au" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5fd3b0" stop-opacity="0"/><stop offset=".5" stop-color="#5fd3b0" stop-opacity=".3"/><stop offset="1" stop-color="#8b7ae6" stop-opacity="0"/></linearGradient>
<linearGradient id="fzg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e472b"/><stop offset="1" stop-color="#4f311c"/></linearGradient>
<linearGradient id="alud" x1="0" y1="0" x2="0" y2="300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e8ebf5" stop-opacity=".25"/><stop offset=".75" stop-color="#e8ebf5" stop-opacity=".85"/><stop offset="1" stop-color="#f4f6fb"/></linearGradient>
<filter id="polvo" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3"/></filter><filter id="bruma" x="-.3" y="-1" width="1.6" height="3"><feGaussianBlur stdDeviation="7"/></filter><filter id="velo" x="-.3" y="-1" width="1.6" height="3"><feGaussianBlur stdDeviation="3.5"/></filter>
<linearGradient id="pn" x1="0" y1="0" x2="-280" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#eef1fa" stop-opacity=".95"/><stop offset=".3" stop-color="#e2e6f4" stop-opacity=".6"/><stop offset="1" stop-color="#d6daee" stop-opacity="0"/></linearGradient>
<radialGradient id="hm" cx="0" cy="0" r="125" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd2dc" stop-opacity=".8"/><stop offset=".3" stop-color="#d6a9bd" stop-opacity=".5"/><stop offset="1" stop-color="#8d86a6" stop-opacity="0"/></radialGradient>
<radialGradient id="bgl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff6b86" stop-opacity=".55"/><stop offset=".08" stop-color="#ff4d6d" stop-opacity=".3"/><stop offset=".3" stop-color="#e8406a" stop-opacity=".1"/><stop offset="1" stop-color="#e8406a" stop-opacity="0"/></radialGradient>
<radialGradient id="bgn" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff9ab0" stop-opacity=".45"/><stop offset=".45" stop-color="#ff8fa6" stop-opacity=".15"/><stop offset="1" stop-color="#ff8fa6" stop-opacity="0"/></radialGradient>
<radialGradient id="bgc" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#ffd0da" stop-opacity=".95"/><stop offset=".6" stop-color="#ff5c7a" stop-opacity=".5"/><stop offset="1" stop-color="#ff3d63" stop-opacity="0"/></radialGradient>
${CAPAS.map(k => `<path id="s${k.id}" d="${k.d}"/><clipPath id="m${k.id}"><use href="#s${k.id}"/></clipPath>`).join('')}
</defs><style>
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.au{animation:au 40s ease-in-out infinite alternate}@keyframes au{from{transform:translateX(-140px)}to{transform:translateX(140px)}}
.jr{animation:jr 60s ease-in-out infinite alternate}@keyframes jr{from{transform:translateX(-90px)}to{transform:translateX(90px)}}
.co{fill:#fff;opacity:.85;animation-name:co;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes co{to{transform:translate(var(--dx),1060px)}}
.an{animation-name:an;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes an{${KF_SENDA}}
.fz{opacity:0;animation:fz 1.6s ease-out 1 forwards}@keyframes fz{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(-460px,240px)}}
.pe{opacity:0;transform-origin:0 0;animation:pe 2.5s cubic-bezier(.3,.6,.5,1) 1 both}@keyframes pe{0%{opacity:0;transform:scale(.4,.6)}14%{opacity:1}45%{transform:scale(1,1)}70%{opacity:.85}100%{opacity:0;transform:scale(1.15,1.6)}}
.pg{opacity:0;animation:pg 1.3s ease-out 1 both}@keyframes pg{0%{opacity:0;transform:translate(0,0)}15%{opacity:.9}100%{opacity:0;transform:translate(var(--gx),var(--gy))}}
${KF_CUMBRE.map((k, i) => `.cu${i}{opacity:0;animation:cu${i} 3s linear 1 both}@keyframes cu${i}{${k}}`).join('')}
.bg{opacity:0;animation:bg 3s linear 1 both}@keyframes bg{0%,38%{opacity:0}42%{opacity:1}47%{opacity:.82}52%{opacity:1}58%{opacity:.88}65%{opacity:1}72%{opacity:.9}80%{opacity:.96}88%{opacity:.7}100%{opacity:0}}
.hu{opacity:0;animation:hu 3s ease-out 1 both}@keyframes hu{0%,40%{opacity:0;transform:scale(.3,.05)}50%{opacity:.9;transform:scale(.55,.4)}78%{opacity:.75;transform:scale(1,1)}100%{opacity:0;transform:translate(-14px,-12px) scale(1.2,1.25)}}
.et{font-family:'Segoe UI',system-ui,sans-serif;font-size:14px;letter-spacing:1.5px;fill:#e6cfa6}.va{font-family:'Segoe UI',system-ui,sans-serif;font-size:24px;font-weight:700;fill:#fff3da;text-anchor:end}
${compas.css(CSS_COMPAS + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
${conVelo(0, `<g class="xa" opacity="${opAurora(w1).toFixed(4)}"><g class="au" style="${fase(80, K_AURORA, 0, 2)}"><path d="M-200 300C200 200 600 360 1000 250S1600 220 1800 300L1800 380C1400 320 1000 420 600 360S0 330-200 380Z" fill="url(#au)" filter="url(#fau)"/></g></g>`)}
${estrellas}${estela}
<circle class="xh" cx="1330" cy="170" r="300" fill="url(#halo)" opacity="${(0.25 + 0.75 * luz).toFixed(4)}"/><g transform="translate(1330 170)"><circle r="44" fill="#22263b"/><g opacity=".08">${LUNA}</g></g>${nF ? `<g class="xm" style="isolation:isolate">` : ''}${Array.from({ length: nF + 1 }, (_, k) => `<g mask="url(#fase${k})"><g${nF ? ` class="xm${k}" opacity="${+(k === nF)}"` : ''} transform="translate(1330 170)">${LUNA}</g></g>`).join('')}${nF ? '</g>' : ''}
${lejana}<rect y="540" width="1600" height="180" fill="url(#bl)"/>
${macizo}${andinistas}${alud}${penachos}${bengala}<rect y="600" width="1600" height="300" fill="url(#bm)"/>
<g class="jr" style="${fase(120, 1, 0, 2)}" opacity=".7"><ellipse cx="520" cy="752" rx="230" ry="16" fill="url(#jiron)"/><ellipse cx="830" cy="728" rx="170" ry="11" fill="url(#jiron)"/><ellipse cx="1150" cy="744" rx="210" ry="14" fill="url(#jiron)"/></g>
${cercana}${LOMO}${clawd}<g fill="#05050a">${ARAUCARIAS}</g>${refugio}${baliza}${llamada}${conVelo(1, coposHtml)}${letrero}
</svg>`
}
