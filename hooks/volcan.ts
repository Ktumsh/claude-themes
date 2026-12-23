import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, puestos, type Tarea } from './clawd.ts'
import { compacto, AMBAR, azar, ease, enCurso, enTarea, esquina, etiquetas, EVENTO_MS, eventoVigente, luzEspera, mezcla, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, TRANS_MS, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'

const { r, n } = azar(41)

type P = [number, number]
const xy = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
const linea = (pts: P[]) => pts.map(xy).join('L')
const al = (a: number) => (r() * 2 - 1) * a
const acota = (v: number) => Math.min(1, Math.max(0, v))
const suave = (v: number) => {
  const g = acota(v)
  return g * g * (3 - 2 * g)
}

const suavizar = (pts: P[], cerrado: boolean) => {
  const m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  if (cerrado) {
    let d = `M${xy(m(pts[pts.length - 1]!, pts[0]!))}`
    pts.forEach((p, i) => (d += `Q${xy(p)} ${xy(m(p, pts[(i + 1) % pts.length]!))}`))
    return d + 'Z'
  }
  let d = `M${xy(pts[0]!)}L${xy(m(pts[0]!, pts[1]!))}`
  for (let i = 1; i < pts.length - 1; i++) d += `Q${xy(pts[i]!)} ${xy(m(pts[i]!, pts[i + 1]!))}`
  return d + `L${xy(pts[pts.length - 1]!)}`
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
const alturaEn = (pts: P[], x: number) => {
  const k = pts.findIndex(p => p[0] >= x)
  const i = k < 0 ? pts.length - 1 : Math.max(1, k)
  const [a, b] = [pts[i - 1]!, pts[i]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1)
}

// Copas de árboles sobre una línea de base: lomos de ancho y alto variables, con algún ciprés más alto.
function copas(base: (x: number) => number, x0: number, x1: number, hMin: number, hMax: number) {
  let d = `M${x0} ${Math.round(base(x0) + 40)}L${x0} ${Math.round(base(x0))}`
  for (let x = x0; x < x1; ) {
    const w = n(5, 13)
    const alto = r() < 0.12 ? n(hMax, hMax * 1.8) : n(hMin, hMax)
    const y = base(x + w / 2)
    d += r() < 0.12 ? `L${Math.round(x + w * 0.45)} ${Math.round(y - alto)}L${Math.round(x + w)} ${Math.round(base(x + w))}` : `Q${Math.round(x + w / 2)} ${Math.round(y - alto * 2)} ${Math.round(x + w)} ${Math.round(base(x + w))}`
    x += w
  }
  return d + `L${x1} ${Math.round(base(x1))}V800H${x0}Z`
}

const CX = 1264
const CY = 376
const ORILLA = 712
const K_TRABAJO = 1.5

const PERFIL = quebrar(
  [[-80, 700], [100, 688], [260, 672], [400, 654], [520, 638], [640, 620], [760, 596], [870, 566], [960, 536], [1040, 504], [1100, 476], [1150, 446], [1190, 418], [1212, 396], [1226, 384], [1242, 381], [1258, 385], [1276, 380], [1296, 377], [1314, 383], [1332, 398], [1362, 418], [1404, 438], [1452, 466], [1500, 490], [1540, 506], [1566, 508], [1590, 506], [1620, 514], [1660, 528], [1720, 548]],
  0.02,
)
const yCono = (x: number) => alturaEn(PERFIL, x)
const CONO = `M${linea(PERFIL)}L1720 760L-80 760Z`

const SEG = 12
const LINEAS = Array.from({ length: 24 }, () => r())
  .sort()
  .map(u => {
    const xt = 1196 + 136 * u
    const xb = 760 + 1000 * u ** 1.1 + al(50)
    const yt = yCono(xt) + 5
    const fase = n(0, 6)
    const amp = n(4, 14)
    const pts: P[] = []
    for (let k = 0; k <= SEG; k++) {
      const t = k / SEG
      const x = xt + (xb - xt) * t ** 1.35 + amp * Math.sin(t * 6 + fase) * t + (k ? al(1.5) : 0)
      pts.push([x, Math.max(yt + (760 - yt) * t, yCono(x) + 5)])
    }
    return { pts, xt }
  })

// Cuña afinada a lo largo de un tramo de línea: ancho máximo al centro o en la cabeza.
const cuna = (pts: P[], w: number, dx = 0, cabeza = false) => {
  const m = pts.length - 1
  const ancho = (j: number) => w * (cabeza ? (1 - j / m) ** 0.8 : Math.sin((Math.PI * j) / m) ** 0.7)
  const izq = pts.map((p, j): P => [p[0] + dx - ancho(j), p[1]])
  const der = pts.map((p, j): P => [p[0] + dx + ancho(j), p[1]]).reverse()
  return suavizar([...izq, ...der], true)
}
const tramo = (pts: P[], t0: number, t1: number) => pts.slice(Math.round(t0 * SEG), Math.max(Math.round(t0 * SEG) + 3, Math.round(t1 * SEG) + 1))

const nieveEn = (x: number) => 520 + 22 * Math.sin(x / 70 + 1.3) + 12 * Math.sin(x / 23) - 0.03 * (x - CX)
const NIEVE = compacto((() => {
  const bordes: P[] = []
  for (let x = 1000; x < 1720; x += n(6, 13)) bordes.push([x, nieveEn(x) + 4 * Math.sin(x / 9) + al(2.5)])
  let d = `M1000 200H1720V${Math.round(bordes[bordes.length - 1]![1])}L${linea(bordes.reverse())}Z`
  for (const l of LINEAS) {
    if (r() < 0.35) continue
    const t0 = l.pts.findIndex(p => p[1] > nieveEn(p[0]) - 14) / SEG
    if (t0 <= 0) continue
    d += cuna(tramo(l.pts, t0, Math.min(1, t0 + n(0.06, 0.24))), n(3, 8), 0, true)
  }
  return d
})())
const ROCA = LINEAS.filter(() => r() < 0.55)
  .map(l => {
    const t1 = l.pts.findIndex(p => p[1] > nieveEn(p[0]) + n(-6, 14)) / SEG
    return t1 > 0.08 ? cuna(tramo(l.pts, Math.max(0.03, t1 - n(0.06, 0.2)), t1), n(1.6, 4)) : ''
  })
  .join('')
const SURCOS = compacto(LINEAS.map(l => {
  const t0 = n(0.02, 0.3)
  return cuna(tramo(l.pts, t0, Math.min(1, t0 + n(0.25, 0.7))), n(1.5, 5), 0)
}).join(''))
const LUCES_LADERA = LINEAS.filter(() => r() < 0.5)
  .map(l => {
    const t0 = n(0.05, 0.4)
    return cuna(tramo(l.pts, t0, Math.min(1, t0 + n(0.15, 0.45))), n(1.5, 3.5), -n(3, 6))
  })
  .join('')

function colada(eje: P[], w0: number, w1: number) {
  const N = eje.length - 1
  const fase = n(0, 6)
  const m = eje.map((c, i) => {
    const a = eje[Math.max(0, i - 1)]!
    const b = eje[Math.min(N, i + 1)]!
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const t = i / N
    return { c, nx: -(b[1] - a[1]) / l, ny: (b[0] - a[0]) / l, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l,  w: (w0 + (w1 - w0) * t ** 1.5) * (1 - 0.35 * Math.max(0, (t - 0.8) / 0.2) ** 2) * (1 + 0.3 * Math.sin(t * 13 + fase) + 0.14 * Math.sin(t * 31 + fase * 2)), a: n(0.8, 1.2), b: n(0.8, 1.2) }
  })
  const forma = (k: number, hasta = 1) => {
    const s = m.slice(0, Math.round(N * hasta) + 1)
    const izq = s.map((q): P => [q.c[0] + (q.nx * q.w * q.a * k) / 2, q.c[1] + (q.ny * q.w * q.a * k) / 2])
    const der = s.map((q): P => [q.c[0] - (q.nx * q.w * q.b * k) / 2, q.c[1] - (q.ny * q.w * q.b * k) / 2]).reverse()
    const u = s[s.length - 1]!
    const L = u.w * k
    const punta: P[] = [
      [u.c[0] + u.dx * L * 0.3 + u.nx * L * 0.4, u.c[1] + u.dy * L * 0.3 + u.ny * L * 0.4],
      [u.c[0] + u.dx * L * 0.45 + u.nx * L * 0.08, u.c[1] + u.dy * L * 0.45 + u.ny * L * 0.08],
      [u.c[0] + u.dx * L * 0.25 - u.nx * L * 0.42, u.c[1] + u.dy * L * 0.25 - u.ny * L * 0.42],
    ]
    return suavizar([...izq, ...punta, ...der], true)
  }
  return { cuerpo: forma(1), canal: forma(0.45, 0.9), nucleo: forma(0.2, 0.55) }
}
const remuestrear = (pts: P[], hasta: number, k: number): P[] => {
  const f = n(0, 6)
  const amp = n(8, 16)
  return Array.from({ length: k + 1 }, (_, i) => {
    const t = (i / k) * hasta * (pts.length - 1)
    const j = Math.min(pts.length - 2, Math.floor(t))
    const [a, b] = [pts[j]!, pts[j + 1]!]
    const u = i / k
    return [a[0] + (b[0] - a[0]) * (t - j) + amp * u * Math.sin(u * 7 + f) + (i ? al(1.5) : 0), a[1] + (b[1] - a[1]) * (t - j)]
  })
}

const PRE = 60
const RIOS = [
  { x: 1266, hasta: 0.6, w1: 40, a: 0.04, b: 0.6 },
  { x: 1310, hasta: 0.55, w1: 32, a: 0.16, b: 0.78 },
  { x: 1222, hasta: 0.62, w1: 34, a: 0.32, b: 0.94 },
  { x: 1288, hasta: 0.44, w1: 22, a: 0.5, b: 0.9 },
].map(rio => {
  const guia = [...LINEAS].sort((a, b) => Math.abs(a.xt - rio.x) - Math.abs(b.xt - rio.x))[0]!
  const centro = remuestrear(guia.pts, rio.hasta, 18)
  const [p0, p1] = [centro[0]!, centro[1]!]
  const d0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1
  const ext: P = [p0[0] - ((p1[0] - p0[0]) / d0) * PRE, p0[1] - ((p1[1] - p0[1]) / d0) * PRE]
  const largo = centro.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - centro[i - 1]![0], p[1] - centro[i - 1]![1]) : 0), 0)
  const fondo = centro.slice(Math.round(centro.length * 0.4))
  const reflejo = Array.from({ length: 16 }, () => {
    const p = fondo[Math.floor(r() * fondo.length)]!
    const y = 2 * ORILLA - p[1] + al(6)
    const k = (y - ORILLA) / 200
    return { x: p[0] + al(16), y, rx: n(3, 16) * (1.2 - k), o: (0.8 - k).toFixed(2) }
  }).filter(q => q.y < 900 && q.y > ORILLA + 4)
  const vertices = [ext, ...centro].map((p): P => [Math.round(p[0]), Math.round(p[1])])
  const trazo = vertices.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - vertices[i - 1]![0], p[1] - vertices[i - 1]![1]) : 0), 0)
  return { ...rio, ...colada(centro, 4, rio.w1), eje: `M${xy(ext)}L${linea(centro)}`, largo, trazo, reflejo, puntos: [ext, ...centro] }
})

const LADERA_BOSQUE = compacto((() => {
  const base = (x: number) => Math.max(yCono(x) + 6, 650 + 26 * Math.sin(x / 83) + 14 * Math.sin(x / 29) - 0.08 * (x - 650)) + Math.max(0, 560 - x) * 0.5
  return copas(base, 380, 1720, 3, 9)
})())
const LANIN = quebrar([[40, 660], [130, 630], [200, 596], [250, 560], [286, 524], [308, 496], [320, 482], [334, 480], [348, 492], [372, 520], [410, 556], [470, 590], [540, 620], [640, 652]], 0.03)
const NIEVE_LANIN = (() => {
  const b: P[] = []
  for (let x = 150; x < 520; x += n(6, 12)) b.push([x, 552 + 8 * Math.sin(x / 19) + (r() < 0.3 ? n(10, 34) : 0)])
  return `M150 380H520V${Math.round(b[b.length - 1]![1])}L${linea(b.reverse())}Z`
})()
const SOMBRA_LANIN = `M328 470Q338 500 334 524T350 570Q348 600 362 626T380 680L620 680V430Z`
const LEJANA = quebrar([[-60, 628], [40, 612], [110, 624], [180, 640], [240, 634], [330, 646], [430, 632], [520, 650], [610, 644], [700, 664], [820, 670]], 0.05)
const LOMA_I = quebrar([[-60, 650], [20, 640], [90, 646], [160, 664], [230, 684], [300, 698], [380, 704], [440, 696], [500, 686], [560, 690], [620, 700], [690, 698], [760, 706], [840, 712]], 0.03)
const baseLomaI = (x: number) => alturaEn(LOMA_I, x)
const COLINAS = compacto(copas(baseLomaI, -60, 840, 3, 8))
const baseBosqueD = (x: number) => (x < 1450 ? 703 - 9 * Math.max(0, Math.sin((x - 880) / 60)) ** 2 * (x < 1140 ? 1 : 0.3) + 2 * Math.sin(x / 31) : 703 - 70 * ((x - 1450) / 220) ** 1.3)
const BOSQUE_D = compacto(copas(baseBosqueD, 900, 1680, 4, 10))
const yOrilla = (x: number) => ORILLA + 1.5 * Math.sin(x / 70) + (x > 1170 && x < 1280 ? 4 * Math.sin(((x - 1170) / 110) * Math.PI) : 0)
const ORILLA_D = (() => {
  const pts: P[] = []
  for (let x = -60; x <= 1680; x += 20) pts.push([x, yOrilla(x)])
  return linea(pts)
})()

type Luz = { x: number; y: number; refleja: boolean; farol: boolean }
const LUCES: Luz[] = []
const MUROS = ['', '']
const TECHOS = ['', '']
let CASAS = ''
const ARBOLITOS: string[] = []
const casa = (x: number, b: number, w: number, h: number, frente: boolean) => {
  const t = n(3, 6)
  const plano = r() < 0.2
  const f = frente ? 1 : 0
  MUROS[f] += `M${x} ${b}V${b - h}H${x + w}V${b}Z`
  TECHOS[f] += plano ? `M${x - 0.6} ${b - h}H${x + w + 0.6}V${b - h - 1.6}H${x - 0.6}Z` : `M${x - 1.2} ${b - h + 0.6}L${x + w / 2} ${b - h - t}L${x + w + 1.2} ${b - h + 0.6}Z`
  const k = 1 + Math.floor(r() * (w > 11 ? 3 : 2))
  for (let i = 0; i < k; i++) LUCES.push({ x: x + w * ((i + 0.5) / k) + al(1) - 1, y: b - h * n(0.35, 0.7), refleja: frente && r() < 0.6, farol: false })
}
const pueblo = (x0: number, x1: number, iglesia: number, tamano: number) => {
  for (let x = x0 + n(0, 8); x < x1; ) {
    const w = n(7, 13) * tamano
    if (Math.abs(x + w / 2 - iglesia) < 22) {
      x = iglesia + 20
      continue
    }
    casa(Math.round(x), Math.round(yOrilla(x) - 9), Math.round(w * 0.8), Math.round(n(4, 7) * tamano), false)
    x += w + n(2, 9)
  }
  for (let x = x0; x < x1; ) {
    const w = n(8, 14) * tamano
    if (Math.abs(x + w / 2 - iglesia) < 16) {
      x = iglesia + 14
      continue
    }
    if (r() < 0.22) ARBOLITOS.push(`<ellipse cx="${Math.round(x + 4)}" cy="${Math.round(yOrilla(x) - 7)}" rx="${n(4, 6)}" ry="${n(5, 8)}"/>`)
    else casa(Math.round(x), Math.round(yOrilla(x) - 1), Math.round(w), Math.round(n(6, 11) * tamano), true)
    x += w + n(1, 6)
  }
  const b = Math.round(yOrilla(iglesia) - 2)
  CASAS += `<path d="M${iglesia - 10} ${b}V${b - 9}L${iglesia - 2} ${b - 15}L${iglesia + 6} ${b - 9}V${b}Z" fill="#2b2232"/><path d="M${iglesia + 5} ${b}V${b - 22}L${iglesia + 8} ${b - 31}L${iglesia + 11} ${b - 22}V${b}Z" fill="#3a2a30"/>`
  LUCES.push({ x: iglesia + 7, y: b - 18, refleja: true, farol: false })
  for (let x = x0 + n(4, 12); x < x1; x += n(14, 34)) LUCES.push({ x, y: yOrilla(x) - 5, refleja: true, farol: true })
}
pueblo(1150, 1446, 1318, 1)
pueblo(298, 428, 352, 0.85)
CASAS = `<path d="${MUROS[0]}" fill="#1d1826"/><path d="${TECHOS[0]}" fill="#3a2a30"/><path d="${MUROS[1]}" fill="#2b2232"/><path d="${TECHOS[1]}" fill="#3a2a30"/>${CASAS}`
const ORDEN = LUCES.map((_, i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map(o => o.i)
const LUZ = LUCES.map(q => `<circle cx="${+q.x.toFixed(1)}" cy="${+q.y.toFixed(1)}" r="${q.farol ? '6" fill="url(#farol)' : 4.6}"/>`)
const REFLEJO_LUZ = LUCES.map(q => {
  const html = `<ellipse cx="${+q.x.toFixed(1)}" cy="${+(2 * yOrilla(q.x) - q.y + 6).toFixed(1)}" rx="${n(1.6, 2.6)}" ry="${n(4, 7)}"/>`
  return q.refleja ? html : ''
})
const POSTES = LUCES.filter(l => l.farol).map(l => `M${Math.round(l.x)} ${Math.round(yOrilla(l.x))}V${Math.round(l.y)}`).join('')

const copa = (cx: number, cy: number, rx: number, ry: number) => {
  const f = n(0, 6)
  return suavizar(
    Array.from({ length: 30 }, (_, k): P => {
      const t = (k / 30) * Math.PI * 2
      const g = 1 + 0.1 * Math.sin(t * 5 + f) + 0.08 * Math.sin(t * 11 + f * 2) + al(0.05) + (Math.sin(t) > 0.3 ? -0.12 : 0)
      return [cx + Math.cos(t) * rx * g, cy + Math.sin(t) * ry * g]
    }),
    true,
  )
}
const coihue = (x: number, base: number, alto: number) => {
  const g = alto * 0.028
  let d = `M${x - g} ${base}Q${x - g * 0.2} ${base - alto * 0.4} ${x - g * 3} ${base - alto * 0.7}L${x} ${base - alto * 0.62}L${x + g * 2.5} ${base - alto * 0.8}Q${x + g * 0.6} ${base - alto * 0.4} ${x + g * 1.3} ${base}Z`
  d += copa(x - alto * 0.08, base - alto * 0.7, alto * 0.22, alto * 0.13)
  d += copa(x + alto * 0.1, base - alto * 0.82, alto * 0.18, alto * 0.11)
  d += copa(x - alto * 0.02, base - alto * 0.93, alto * 0.12, alto * 0.08)
  return d
}
const ORILLA_CERCA_I = `M-60 1000V890Q20 870 90 884T200 900Q250 905 300 930T420 1000Z`
const JUNCOS = Array.from({ length: 34 }, () => {
  const x = n(-40, 330)
  const y = alturaEn([[-60, 893], [90, 884], [200, 900], [300, 930], [420, 1000]], x) + 4
  const h = n(14, 40)
  return `M${Math.round(x)} ${Math.round(y)}Q${Math.round(x + al(4))} ${Math.round(y - h * 0.6)} ${Math.round(x + al(10))} ${Math.round(y - h)}`
}).join('')
const ORILLA_CERCA_D = `M1430 1000Q1470 900 1530 860T1700 830V1000Z`
const ARBOLES_D = compacto(coihue(1556, 872, 300) + coihue(1622, 846, 240))

const ESTRELLAS = Array.from({ length: 52 }, () => ({ x: n(0, 1600), y: n(10, 620), r: n(0.5, 1.6), c: Math.floor(r() * 3), d: n(0, 9) }))
const BRASAS = Array.from({ length: 40 }, () => ({ x: n(CX - 16, CX + 16), r: n(1.2, 3), dx: n(-160, 160), dy: n(-300, -120), dur: n(3.5, 7), d: n(0, 8), c: r() < 0.55 ? 0 : 1 }))
const N_BASE = 20
const COLUMNAS = [
  { h: 92, w: 9, ladeo: 3, dur: 3.7, d: 0 },
  { h: 64, w: 13, ladeo: -4, dur: 2.9, d: 1.1 },
  { h: 120, w: 6, ladeo: 6, dur: 5.3, d: 2.4 },
  { h: 44, w: 16, ladeo: 0, dur: 2.3, d: 0.6 },
]
const columna = ({ h, w, ladeo }: (typeof COLUMNAS)[number]) =>
  `M${-w} 4C${-w * 0.9} ${-h * 0.25} ${-w * 0.5 + ladeo * 0.4} ${-h * 0.55} ${ladeo - w * 0.22} ${-h * 0.82}C${ladeo - w * 0.12} ${-h * 0.95} ${ladeo + w * 0.08} ${-h} ${ladeo + w * 0.2} ${-h * 0.84}C${w * 0.5 + ladeo * 0.4} ${-h * 0.56} ${w * 0.9} ${-h * 0.25} ${w} 4Z`
const COAGULOS = Array.from({ length: 12 }, () => ({ dx: n(-46, 46), h: -n(46, 128), r: n(1.3, 2.6), dur: n(3, 4.6), d: n(0, 4.6), c: r() < 0.6 ? '#ffd27a' : '#ff8a32' }))

const LOBULOS = Array.from({ length: 48 }, (_, i) => {
  const s = (i + n(0, 1)) / 48
  const col = s < 0.38
  const u = col ? s / 0.38 : (s - 0.38) / 0.62
  const rad = col ? 46 + 44 * u : 70 + 110 * u ** 0.9
  const x = col ? CX - 24 * u + al(18 + 40 * u) : CX - 50 - 960 * u ** 1.1 + al(60)
  const y = col ? CY - 30 - 200 * u + al(26) : 96 + 30 * u + al(20 + 70 * u)
  const radio = rad * n(col ? 0.8 : 0.4, 1.35)
  return { x: Math.round(x), y: Math.round(y), rx: Math.round(radio * n(0.95, 1.4)), ry: Math.round(radio * (col ? n(0.65, 0.95) : n(0.32, 0.5))), rot: Math.round(col ? al(35) : al(9)), t: 0.02 + 0.6 * s + al(0.04), g: s < 0.12 ? 'R' : s < 0.38 ? 'M' : 'G', dur: n(5, 9), d: n(0, 9), o: s + al(0.2) }
}).sort((a, b) => b.o - a.o)

const NUBES = Array.from({ length: 14 }, (_, i) => {
  const x = 120 + (i % 5) * 330 + n(-70, 70)
  const y = [90, 250, 400][Math.floor(i / 5)]! + n(-40, 40)
  const t = 0.35 + 0.5 * Math.min(1, Math.hypot(x - CX, (y - CY) * 1.3) / 1300) + n(0, 0.06)
  const blobs = Array.from({ length: 3 }, () => ({ dx: n(-120, 120), dy: n(-34, 34), rx: n(170, 290), ry: n(60, 110) }))
  return { x, y, t, tono: i % 2, blobs, amp: n(14, 40), dur: n(40, 80), d: n(0, 80) }
})

const grupos = <T extends { t: number }>(items: T[], k: number) =>
  Array.from({ length: Math.ceil(items.length / k) }, (_, i) => {
    const g = items.slice(i * k, (i + 1) * k)
    return { t: g.reduce((a, x) => a + x.t, 0) / g.length, g }
  })
const GRUPOS_P = grupos(LOBULOS, 6)
const GRUPOS_N = grupos([...NUBES].sort((a, b) => a.t - b.t), 4)

const ONDAS = Array.from({ length: 16 }, () => {
  const y = ORILLA + 8 + 280 * r() ** 1.6
  return `<ellipse cx="${n(-40, 1640)}" cy="${Math.round(y)}" rx="${Math.round(n(20, 80) * (0.5 + (y - ORILLA) / 300))}" ry="${(0.6 + (y - ORILLA) / 200).toFixed(1)}"/>`
}).join('')

const BOMBAS = Array.from({ length: 9 }, (_, i) => {
  const lado = i % 2 ? 1 : -1
  const dx = lado * n(50, 270)
  const ly = yCono(CX + dx) - CY + 2
  return { dx, h: n(80, 170), ly, dur: n(1.3, 1.7), d: n(0, 0.3), r: n(2.2, 3.6) }
})
const BOMBAS_FUGAZ = [-78, 96, -132].map((dx, i) => ({ dx, h: [96, 120, 74][i]!, ly: yCono(CX + dx) - CY + 2, dur: 1.3 + i * 0.12, d: i * 0.18, r: 3.2 - i * 0.4 }))
const CHISPAS = Array.from({ length: 26 }, () => ({ x: n(-8, 8), r: n(1.6, 3.4), dx: n(-170, 170), dy: n(-300, -170), d: n(0, 0.8) }))

const enEje = (pts: P[], s: number): P => {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const t = Math.min(1, s / d)
    if (t < 1 || i === pts.length - 1) return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    s -= d
  }
  return pts[0]!
}
const BOCANADAS = Array.from({ length: 3 }, () =>
  [[0, -12, 14, 11], [-9, -22, 10, 9], [8, -26, 11, 9], [-1, -37, 8, 7]].map(([x, y, a, b]) => `<path d="${copa(x! + al(3), y! + al(3), a! * n(0.85, 1.2), b! * n(0.85, 1.2))}"/>`).join(''),
)
const borde = (rx: number, ry: number, cy: number, a: number) => {
  const [f1, f2] = [n(0, 6), n(0, 6)]
  return suavizar(Array.from({ length: 40 }, (_, k): P => {
    const t = (k / 40) * Math.PI * 2
    const g = 1 + a * (0.6 * Math.sin(t * 3 + f1) + 0.4 * Math.sin(t * 7 + f2))
    return [Math.cos(t) * rx * g, cy + Math.sin(t) * ry * g]
  }), true)
}
const ANILLO = borde(64, 24, 0, 0.05) + borde(38, 7, 3, 0.08)
const NUCLEO = borde(56, 18, 1, 0.07) + borde(46, 11, 2.5, 0.08)
const GRUMOS = Array.from({ length: 16 }, (_, k) => {
  const t = (k / 16) * Math.PI * 2 + al(0.15)
  return `<circle cx="${(Math.cos(t) * 51).toFixed(1)}" cy="${(1.5 + Math.sin(t) * 16).toFixed(1)}" r="${n(9, 14)}"${Math.sin(t) > 0.35 ? ' fill="url(#grumoc)"' : ''} fill-opacity="${(0.35 + 0.35 * Math.max(0, Math.sin(t)) + al(0.1)).toFixed(2)}"/>`
}).join('')

const NIVELES = ['#3fd16b', '#ffd23a', '#ff8a1f', '#ff3b26']
const nivelDe = (c: number) => Math.min(3, Math.floor(c * 4))
const opCeniza = (l: number) => 0.12 + 0.78 * l
const ORILLA_IND = 'M-70 198C-30 184 30 178 98 180C160 182 222 176 312 192L330 420H-70Z'
const PIEDRAS_IND = 'M96 186L104 179L116 178L122 185L114 190L100 190ZM140 188L146 182L158 183L161 189L150 192ZM-6 192L4 184L18 186L20 194L6 196ZM214 186L222 181L234 183L236 190L222 192Z'
const PASTO_IND = 'M110 182Q108 170 104 162Q111 170 113 181ZM115 182Q117 168 122 160Q118 172 118 182ZM142 186Q139 176 134 170Q142 177 145 186ZM30 188Q27 176 22 170Q30 177 33 188ZM36 188Q39 176 44 170Q40 179 39 188Z'

const ESQUINA = esquina('ind', 192)
const CSS_BOMBA = `.bx,.px{animation-name:bx;animation-timing-function:linear;animation-fill-mode:forwards}@keyframes bx{from{transform:translateX(0)}to{transform:translateX(var(--dx))}}.by,.py,.bm{animation-delay:inherit;animation-duration:inherit}.by,.py{animation-name:by;animation-fill-mode:forwards}@keyframes by{0%{transform:translateY(0);animation-timing-function:cubic-bezier(.15,.6,.4,1)}45%{transform:translateY(var(--h));animation-timing-function:cubic-bezier(.6,0,.85,.45)}100%{transform:translateY(var(--ly))}}.bm{opacity:0;animation-name:bm;animation-fill-mode:forwards}@keyframes bm{0%{opacity:0}5%{opacity:1}92%{opacity:1}100%{opacity:0}}.sp{opacity:0;animation:sp .7s ease-out 1 forwards}@keyframes sp{0%{opacity:0}20%{opacity:1}100%{opacity:0}}`
const CSS_COMETA = `.ft{opacity:0;transform:scaleY(0);animation:ft 2.6s 1 forwards}@keyframes ft{0%{transform:scaleY(0);opacity:0}18%{transform:scaleY(1);opacity:1}60%{transform:scaleY(.85);opacity:.9}100%{transform:scaleY(.25);opacity:0}}.ff{opacity:0;animation:ff 2.6s 1 forwards}@keyframes ff{0%{opacity:0}18%{opacity:.9}70%{opacity:.5}100%{opacity:0}}.fs{fill:#ffc25a;opacity:0;animation:fs 2.4s 1 forwards}@keyframes fs{0%{opacity:0;transform:translate(0,0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}8%{opacity:1}50%{transform:translate(calc(var(--dx)*.62),var(--dy));animation-timing-function:cubic-bezier(.6,0,.9,.5)}100%{opacity:0;transform:translate(var(--dx),calc(var(--dy)*-.3))}}`
const CSS_RAYO = `.bs{animation:bs 1.6s cubic-bezier(.15,.6,.4,1) 1 both}@keyframes bs{0%{transform:translateY(0)}45%{transform:translateY(var(--h));animation-timing-function:cubic-bezier(.6,0,.85,.45)}100%{transform:translateY(var(--ly))}}.bo{animation:bo 1.6s linear 1 both}@keyframes bo{0%{opacity:0;transform:translateX(0)}2%{opacity:.7}5%,92%{opacity:1;animation-timing-function:ease}100%{opacity:0;transform:translateX(var(--dx))}}.rn{opacity:0;animation:rn 2.4s 1 forwards}@keyframes rn{0%{opacity:0}10%{opacity:1}85%{opacity:.9}100%{opacity:0}}.rl{opacity:0;animation:rl 1.6s 1 forwards}@keyframes rl{0%{opacity:0}8%{opacity:1}18%{opacity:.1}30%{opacity:.9}55%,100%{opacity:0}}.rf{opacity:0;animation:rf 1.6s 1 forwards}@keyframes rf{0%{opacity:0}8%{opacity:.14}18%{opacity:0}30%{opacity:.1}50%,100%{opacity:0}}.rb{opacity:0;animation:rb 1.6s 1 forwards}@keyframes rb{0%{opacity:0}8%{opacity:1}18%{opacity:0}30%{opacity:.85}50%,100%{opacity:0}}.tb{animation:tb 2.2s linear 1 forwards}@keyframes tb{0%,100%{transform:translate(0,0)}3%{transform:translate(-5px,1.5px)}7%{transform:translate(5px,-1.5px)}11%{transform:translate(-4px,1px)}16%{transform:translate(3.5px,-1px)}22%{transform:translate(-2.6px,.6px)}29%{transform:translate(1.8px,0)}37%{transform:translate(-1px,0)}46%{transform:translate(0,0)}}.pc{animation:pc 2.2s 1 forwards}@keyframes pc{0%{opacity:1}6%{opacity:0}9%{opacity:1}13%,58%{opacity:0}70%,100%{opacity:1}}`

const tramos = (html: string[], u: { desde: number; total: number; sale: boolean }, clase: string) => {
  const resto = html.slice(u.desde).join('')
  return html.slice(0, u.desde).join('') + (resto ? (u.sale ? `<g class="${clase}o" opacity="0">${resto}</g>` : `<g class="${clase}i">${resto}</g>`) : '')
}
const avance = (c: number, a: number, b: number) => suave((c - a) / (b - a))
const escalaNube = (l: number, t: number) => suave((l - t) / 0.3)
const opHalo = (c: number) => 0.3 + 0.7 * c
const opLadera = (c: number) => 0.1 + 0.9 * c
const opTrabajo = (w: number) => 0.62 + 0.38 * w
const descubre = (trazo: number, f: number) => {
  const d = (trazo * 1.03).toFixed(2)
  return `stroke-dasharray="${d} ${d}" stroke-dashoffset="${f >= 1 ? 0 : (+d - f * trazo).toFixed(2)}"`
}
const revela = (rio: { largo: number }, f: number) => acota((PRE - 75 + f * (rio.largo + 75)) / (PRE + rio.largo))
const luzDe = (l: number) => 0.12 + 0.88 * (1 - l)
const sobreEje = (pts: P[], s: number): [P, P] => {
  let i = 1
  for (; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1])
    if (s <= d) break
    s -= d
  }
  const [a, b] = [pts[i - 1]!, pts[i]!]
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const u: P = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
  return [[a[0] + u[0] * s, a[1] + u[1] * s], u]
}
// ease-in-out de CSS acotado a [0, 1]: la curva es simétrica, basta bisección sobre x(t).
const enCurva = (x: number) => {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const b = (t: number, p: number, q: number) => 3 * p * (1 - t) ** 2 * t + 3 * q * (1 - t) * t ** 2 + t ** 3
  let [lo, hi] = [0, 1]
  for (let k = 0; k < 40; k++) (b((lo + hi) / 2, 0.42, 0.58) < x ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2))
  return b((lo + hi) / 2, 0, 1)
}
// Índices mínimos para que la interpolación lineal en el tiempo no se aparte más de `tol` px del recorrido.
const sinRedundancia = (ts: number[], ps: P[], tol: number): number[] => {
  const parte = (a: number, b: number): number[] => {
    let [peor, k] = [0, -1]
    for (let j = a + 1; j < b; j++) {
      const u = (ts[j]! - ts[a]!) / (ts[b]! - ts[a]!)
      const e = Math.hypot(ps[a]![0] + (ps[b]![0] - ps[a]![0]) * u - ps[j]![0], ps[a]![1] + (ps[b]![1] - ps[a]![1]) * u - ps[j]![1])
      if (e > peor) [peor, k] = [e, j]
    }
    return peor > tol ? [...parte(a, k), ...parte(k, b).slice(1)] : [a, b]
  }
  return parte(0, ts.length - 1)
}

const U = 3.2
const UA = 2.3
const CASA: P = [1350, 798]
const FIN: P = [1222, 798]
const TINA: P = [1334, 798]
const D_TAREA = 12
const TAREA = recorrido('kt', [[0, ...CASA, -1], [0.055, ...CASA, -1], [0.21, ...FIN, -1], [0.49, ...FIN, -1], [0.495, ...FIN, 1], [0.62, ...TINA, 1], [0.76, ...TINA, 1], [0.785, ...CASA, 1], [0.86, ...CASA, -1], [1, ...CASA, -1]], D_TAREA)
const CSS_TAREA =
  TAREA.css +
  `.ktb{animation:ktb ${D_TAREA}s linear infinite}@keyframes ktb{0%,4%{opacity:0;transform:none}4.1%{opacity:1}23%{transform:none}24%{transform:translate(-1px,0)}31%{transform:translate(-1px,10.6px)}34.5%{transform:translate(-1px,11px)}38%{transform:translate(-1px,10.6px)}47%{transform:translate(-1px,0)}48%,64%{transform:none}67.5%{transform:translate(-4px,-5px) rotate(-30deg)}70%,73%{transform:translate(-4px,-5px) rotate(-100deg)}76%{transform:none}80.9%{opacity:1}81%,100%{opacity:0;transform:none}}` +
  `.ktr{animation:ktr ${D_TAREA}s linear infinite}@keyframes ktr{0%,23.9%{transform:scaleY(0)}24%{transform:scaleY(.2)}31%{transform:scaleY(10.8)}34.5%{transform:scaleY(11.2)}38%{transform:scaleY(10.8)}47%{transform:scaleY(.2)}47.1%,100%{transform:scaleY(0)}}` +
  `.ktd{animation:ktd ${D_TAREA}s linear infinite}@keyframes ktd{0%,4%{opacity:1}4.1%,80.9%{opacity:0}81%,100%{opacity:1}}` +
  `.ktw{animation:ktw ${D_TAREA}s linear infinite}@keyframes ktw{0%,69%{transform:scaleY(0)}70.2%,72.4%{transform:none}73.4%{transform:translateY(16px) scaleY(0)}73.5%,100%{transform:scaleY(0)}}`
const SALIDA = 1690
const BOMBA = (palanca = '') =>
  `<path d="M-6.4 10H-1.4V8.6H-6.4Z" fill="#59616e"/><path d="M-5.2 8.8V-1.6H-2.6V8.8Z" fill="#b4412f"/><path d="M-3.6 8.8V-1.6H-2.6V8.8Z" fill="#7a2620"/><path d="M-5.2 .6H-10.4V4.2H-8.8V2.2H-5.2Z" fill="#b4412f"/><path d="M-5.8-2.8H-2V-1.4H-5.8Z" fill="#59616e"/><g${palanca}><path d="M-7.6-3.4L-3.6-3.6C-.4-3.6 1.8-.6 1.9 5.4H.5C.4 .6-1.2-1.8-3.9-1.9L-7.6-2.2Z" fill="#a3abb8"/><circle cx="-3.9" cy="-2.7" r="1.2" fill="#d9dfe8"/></g>`
const CAMARA = '<path d="M-10.2 1L-14.6 10.8H-13.2L-9.4 3L-5.6 10.8H-4.2L-8.6 1Z" fill="#a8764a"/><path d="M-9.9 1.4h1v9h-1z" fill="#c8945e"/><g transform="translate(-9.4-1.4)rotate(24)"><path d="M-3.2-3.4H4V3.2H-3.2Z" fill="#8a5a3c"/><path d="M-3.2-3.4H4V-2H-3.2Z" fill="#c8945e"/><path d="M-6-2.2L-3.2-3V2.8L-6 2Z" fill="#3b3440"/><path d="M-8-1.8H-6V1.6H-8Z" fill="#d9b25c"/></g>'
const TAREAS: Tarea[] = [
  {
    sitio: [1409, 798],
    espejo: true,
    ciclo: 2.8,
    cabeza: [-11.4, -11],
    carga: `<g transform="matrix(-1 0 0 1 17 0)">${BOMBA()}</g>`,
    faena: `<path d="M-4.6 13.9V24.3H-3.2V13.9Z" fill="#59616e"/><path d="M-7.4 24.4Q-3.9 23-.4 24.4" fill="none" stroke="#a9c4dc" stroke-opacity=".6" stroke-width=".5"/>${BOMBA(' class="wa yb0"')}`,
    mano: '',
    efecto: '<g class="wb yb0"><path d="M-10.2 4H-8.9V7.4H-10.2Z" fill="#a9c4dc"/><path d="M-11.8 7.4Q-11.6 5.6-10.6 6.8M-8.4 6.8Q-7.4 5.6-7.2 7.4" fill="none" stroke="#a9c4dc" stroke-width=".6" stroke-linecap="round"/></g>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,50%,100%{transform:none}25%,75%{transform:translate(1.4px,-2.2px)rotate(4deg)}42%,92%{transform:translateX(-.6px)scale(1.04,.88)}}.wa{animation-name:wa;transform-origin:-3.9px -2.7px}@keyframes wa{0%,50%,100%{transform:none}25%,75%{transform:rotate(-24deg)}42%,92%{transform:rotate(9deg)}}.wb{animation-name:wb;transform-origin:-9.5px 4px}@keyframes wb{0%,50%,100%{opacity:.75;transform:none}25%,75%{opacity:.2;transform:scale(.5,.8)}42%,92%{opacity:1;transform:scale(1.2,1)}}',
  },
  {
    sitio: [1518, 798],
    ciclo: 2.6,
    mano: '<g class="wc yb1"><g id="yt1" transform="translate(1.8 0)"><path d="M4.6-3.4L5.6-2.9L-3.6 7.4L-4.4 6.7Z" fill="#c8945e"/><path d="M-3 6L-5.4 5.2L-9.6 9.6C-7.4 11-4.4 11-2 10Z" fill="#e2bd6a"/><path d="M-5.4 5.2L-3 6L-2.8 7.2L-6.4 6.3Z" fill="#a33b2c"/><path d="M-7.6 10.4L-5.2 7M-5.2 10.8L-4 7.4" stroke="#a3803a" stroke-width=".5"/></g></g>',
    efecto: '<g class="wd yb1" opacity="0"><path d="M-10 10C-10.6 8-8.6 7-7.6 8C-6.6 6.6-4.4 7.4-4.8 9.2L-5.4 10Z" fill="#a79ea9"/><path d="M-13 9h1.4v1.2H-13z" fill="#8b8390"/></g>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,6%,96%,100%{transform:none}20%,66%{transform:translateX(1.6px)rotate(5deg)}42%,86%{transform:translateX(-1.6px)rotate(-5deg)}}.wc{animation-name:wc;transform-origin:3px -1px}@keyframes wc{0%,6%,96%,100%{transform:none}20%,66%{transform:rotate(-14deg)}42%,86%{transform:translateX(-2px)rotate(16deg)}}.wd{animation-name:wd}@keyframes wd{0%,24%,58%,68%,100%{opacity:0;transform:none}34%,78%{opacity:.9;transform:translateX(-2px)}44%,88%{opacity:.7;transform:translate(-6px,-2px)}54%,97%{opacity:0;transform:translate(-9px,-4px)}}',
  },
  {
    sitio: [1564, 886],
    ciclo: 5,
    cabeza: [17.9, -11],
    carga: CAMARA,
    faena: CAMARA,
    mano: '',
    efecto: '<radialGradient id="kfl"><stop offset="0" stop-color="#fff3cf" stop-opacity=".8"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient><g class="we yb2" opacity="0"><circle cx="-16" cy="-4.4" r="20" fill="url(#kfl)"/><path d="M-16-13L-15-5.4L-7.4-4.4L-15-3.4L-16 4.2L-17-3.4L-24.6-4.4L-17-5.4Z" fill="#fffdf2"/></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,8%,94%,100%{transform:none}20%,46%{transform:translateX(-2.2px)rotate(-8deg)}33%{transform:translateX(-2.2px)rotate(-5deg)}56%,62%{transform:translateX(.8px)}66%{transform:translate(1.8px,-3.6px)}72%{transform:translateX(2px)scale(1.05,.88)}80%{transform:translate(1.4px,-2px)}}.we{animation-name:we;transform-origin:-16px -4.4px}@keyframes we{0%,60%{opacity:0;transform:scale(.3)}62.5%{opacity:1;transform:none}66%{opacity:.8;transform:scale(1.05)}74%,100%{opacity:0;transform:scale(.7)}}',
  },
]
const BALDE = `<g id="kbu"><path d="M-1.8 1.6Q0-.5 1.8 1.6" fill="none" stroke="#2c2f35" stroke-width=".28"/><path d="M-2 1.4h4l-.4 3.4h-3.2z" fill="#5d626b"/><path d="M-2 1.4h4v.5h-4z" fill="#8a909a"/><path d="M-1.8 3.2h3.6v.3h-3.6z" fill="#454950"/></g>`
// Muelle del pueblo sobre pilotes con su reflejo, la tina de agua y el balde en reposo sobre las tablas.
const TINA_PIEZAS = '<path d="M1276 784Q1273.6 791 1277.4 798h25.2Q1306.4 791 1304 784Z" fill="#3a271d"/><path d="M1278 785.2Q1276.4 791 1279 797h3.2Q1280 791 1281.2 785.2Z" fill="#57402f" fill-opacity=".6"/><path d="M1275.2 787.6h29.6v1.3h-29.6ZM1276 793.8h28v1.3h-28Z" fill="#20150f"/><path d="M1276 784h28v1.1h-28Z" fill="#6a4a35"/>'
const MUELLE = (() => {
  const pilotes = [1206, 1259, 1327, 1392, 1466, 1538, 1612]
  return `<path d="${pilotes.map(x => `M${x} 831h5v17h-5Z`).join('')}" fill="url(#ceniza)"/><path d="${pilotes.map(x => `M${x} 806h5v25h-5Z`).join('')}" fill="#120c10"/><path d="M1201 798H1700v9H1201Z" fill="#1d1519"/><path d="M1201 797.4H1700v1.8H1201Z" fill="#46322d"/>${TINA_PIEZAS}<g transform="translate(1453 798)scale(.65)translate(-1290-798)">${TINA_PIEZAS}</g>`
})()
const enMano = '<g transform="translate(1 5.2)"><use href="#kbu"/></g>'

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const ceniza = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#7d7680"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${ceniza}`
    }
    return html
  }
  const baldeQuieto = (clase = '') => `<g${clase ? ` class="${clase}"` : ''} transform="translate(${CASA[0] - 24} ${CASA[1]})scale(${U})"><use href="#kbu" y="-4.8"/></g>`

  let principal: string
  let balde = baldeQuieto()
  const tarea = enTarea(s)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), CASA, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA, `.kt,.kto,.ktq,.ktm,.ktb,.ktr,.ktd,.ktw{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g><g transform="translate(-.11 5)"><rect class="ktr" width=".22" height="1" fill="#a8977c"/></g><g transform="translate(1 5.2)"><g class="ktb"><use href="#kbu"/></g></g>`
    principal = `<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g>`
    balde = `${baldeQuieto('ktd')}<g transform="translate(1292 769)"><rect class="ktw" width="2.6" height="16" rx="1.3" fill="#8fa6bb" fill-opacity=".7" transform="scale(1 0)"/></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const destino = TAREA.lugar(faseAlParar(s, D_TAREA))
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira: destino[0] < CASA[0] ? 1 : -1 }) + enMano))}`, 'kv')
    balde = ''
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}" x="-1"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? GLOBO : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }

  return `${MUELLE}${balde}${principal}`
}

export function volcan(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const reloj = relojFase(s, ahoraMs)
  const fase = (...a: Parameters<typeof reloj>) => reloj(...a).replace(/\d+\.\d+/g, v => String(+(+v).toFixed(3)))
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')

  const hayC = enCurso(s.contextoMs, ahoraMs)
  const hayL = enCurso(s.limiteMs, ahoraMs)
  const w0 = s.trabajoAntes
  const w1 = s.trabajando ? 1 : 0
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const reglas: string[] = []
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + CSS_COMETA + CSS_RAYO + CSS_BOMBA)

  const c = unidad(s.contexto, 3)
  const cA = unidad(hayC ? s.contextoAntes : s.contexto, 3)
  const l = unidad(s.limite, 0)
  const lA = unidad(hayL ? s.limiteAntes : s.limite, 0)
  const mueveC = c !== cA
  const mueveL = l !== lA
  const ret = `style="animation-delay:${retraso()}"`

  const es = unionItems(ESTRELLAS.length, 1 - 0.9 * l, 1 - 0.9 * lA, mueveL)
  if (es.total > es.desde) reglas.push(es.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const estrellas = tramos(ESTRELLAS.slice(0, es.total).map(e => `<circle class="e e${e.c}" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase([5, 7, 9][e.c]!, 1, e.d).split(';')[1]}"/>`), es, 'xf')

  const crece = (id: string, i: number, t: number, hijo: string) => {
    const f = escalaNube(l, t)
    const fA = escalaNube(lA, t)
    if (f <= 0 && fA <= 0) return ''
    const anima = f !== fA
    const estilo = (v: number) => `transform:scale(${(0.82 + 0.18 * v).toFixed(3)});opacity:${v.toFixed(3)}`
    if (anima) reglas.push(pasoL(`${id}${i}`, estilo(fA)))
    return `<g${anima ? ` class="${id}${i}"` : ''} style="transform-origin:${CX}px ${CY}px;${estilo(f)}">${hijo}</g>`
  }
  const nubes = GRUPOS_N.map((gr, i) =>
    crece('xk', i, gr.t, gr.g.map(nb => `<g class="dn" style="--a:${nb.amp}px;${fase(nb.dur, 1, nb.d, 2)}">${nb.blobs.map(b => `<ellipse cx="${Math.round(nb.x + b.dx)}" cy="${Math.round(nb.y + b.dy)}" rx="${Math.round(b.rx)}" ry="${Math.round(b.ry)}" fill="url(#nb${nb.tono})"/>`).join('')}</g>`).join('')),
  ).join('')
  const penacho = GRUPOS_P.map((gr, i) =>
    crece('xp', i, gr.t, gr.g.map(lb => `<ellipse${lb.g === 'G' ? '' : ` class="bo" style="${fase(lb.dur, 1.8, lb.d, 2)}"`} cx="${lb.x}" cy="${lb.y}" rx="${lb.rx}" ry="${lb.ry}"${lb.rot && lb.g === 'G' ? ` transform="rotate(${lb.rot} ${lb.x} ${lb.y})"` : ''} fill="url(#lob${lb.g})"/>`).join('')),
  ).join('')

  if (mueveC) reglas.push(pasoC('xs', `opacity:${opLadera(cA).toFixed(4)}`), pasoC('xh', `opacity:${opHalo(cA).toFixed(4)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${opTrabajo(w0).toFixed(4)}`), pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const trabajo = (hijo: string) => `<g class="xt" opacity="${opTrabajo(w1).toFixed(4)}">${hijo}</g>`

  const brasa = (b: (typeof BRASAS)[number]) =>
    `<circle class="br b${b.c}" cx="${b.x}" cy="${CY}" r="${b.r}" transform="translate(${Math.round(b.dx * 0.35)} ${Math.round(b.dy * 0.45)})" style="--dx:${b.dx}px;--dy:${b.dy}px;${fase(b.dur, K_TRABAJO, b.d)}"/>`
  const extras = s.trabajando || hayTrabajo
  const velo = (espera: boolean, calma: boolean) => (espera ? 0 : calma ? 0.3 : 1)
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (veloAhora !== veloAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xw', `opacity:${veloAntes}`))
  const brasas =
    BRASAS.slice(0, N_BASE).map(brasa).join('') +
    (extras
      ? `<g class="xe" opacity="${w1}"><g class="fk" style="transform-origin:${CX}px ${CY}px;${fase(4.4, 1, 0.4)}"><ellipse cx="${CX}" cy="${CY - 26}" rx="120" ry="90" fill="url(#res)" fill-opacity=".7"/></g><g transform="translate(${CX} ${CY})">${COLUMNAS.map(k => `<g class="fj" style="${fase(k.dur, 1, k.d)}"><path filter="url(#fuente)" d="${columna(k)}" fill="url(#chorro)"/></g>`).join('')}<g class="fj" style="${fase(2.1, 1, 0.45)}"><path filter="url(#fuente)" d="${columna({ h: 38, w: 5, ladeo: 1, dur: 0, d: 0 })}" fill="#fff6d6" fill-opacity=".85"/></g>${COAGULOS.map(g => `<g class="gx" style="--dx:${g.dx}px;${fase(g.dur, 1, g.d)}"><circle class="gy" cy="-8" r="${g.r}" fill="${g.c}" style="--h:${g.h}px"/></g>`).join('')}</g>${BRASAS.slice(N_BASE).map(brasa).join('')}</g>`
      : '')

  const mascaras: string[] = []
  const ejes: string[] = []
  const compacta = ev === 'compacta'
  const envio = ev === 'envio'
  // Todos los soplos ya corren al pintar (esperan en el 0–50 % del ciclo) y la iteración parcial los hace terminar con el evento.
  const clasesVapor = new Map<string, string>()
  const vapor = (x: number, y: number, k: number, d: number, dur: number, dx: number, dy: number, e: number) => {
    const st = `--dx:${dx}px;--dy:${dy}px;--s:${e};animation:vp ${+(4 * dur).toFixed(2)}s ${retraso(d - 2 * dur)} ${+((EVENTO_MS / 1000 - d + 2 * dur) / (4 * dur)).toFixed(4)} both`
    if (!clasesVapor.has(st)) clasesVapor.set(st, `v${clasesVapor.size}`)
    return `<g class="vp ${clasesVapor.get(st)}" fill="url(#vap)"><use href="#bo${k % 3}" x="${x.toFixed(0)}" y="${y.toFixed(0)}"/></g>`
  }
  const mascara = (id: string, d: string, cuerpo: string) => mascaras.push(`<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000">${cuerpo.replace('$', `d="${d}" fill="none" stroke-width="70" stroke-linecap="round" filter="url(#borde)"`)}</mask>`)
  const vahos: string[] = []
  const tramoC = hayC && c !== cA
  // La línea de tiempo de la punta empieza ahora: lo ya transcurrido no necesita fotogramas.
  const desdeT = ahoraMs
  const durT = Math.max(tramoC ? s.contextoMs + TRANS_MS : -Infinity, compacta ? s.eventoMs + EVENTO_MS : -Infinity) - desdeT
  const coladas = RIOS.map((rio, i) => {
    const f = avance(c, rio.a, rio.b)
    const fA = avance(cA, rio.a, rio.b)
    if (f <= 0 && fA <= 0) return ''
    const L = PRE + rio.largo
    const lava = (m: string) => `<g mask="url(#${m})"><use href="#cu${i}" fill="#ff4a12" opacity=".8" filter="url(#halo)"/><use href="#cu${i}" fill="#86200c"/>${compacta ? `<use href="#cn${i}" fill="url(#cmedio)"/>` : `<path d="${rio.canal}" fill="url(#cmedio)"/>`}<path d="${rio.nucleo}" fill="url(#cnucleo)"/></g>`
    if (!compacta && f === fA) {
      mascara(`m${i}`, rio.eje, `<path $ ${descubre(rio.trazo, revela(rio, f))} stroke="#fff"/>`)
      return lava(`m${i}`)
    }
    const r0 = revela(rio, Math.max(f, fA)) * L
    const v0 = PRE + 10
    const fin = Math.max(v0 + 0.2 * (r0 - v0), Math.min(revela(rio, f) * L, v0 + 0.5 * (r0 - v0)))
    // Mismo muestreo que tenía la máscara animada (8 tramos lineales sobre la curva) para que la colada avance igual.
    const R = (k: number) => revela(rio, avance(mezcla(cA, c, ease(k / 8)), rio.a, rio.b)) * L
    const rx = (t: number) => {
      const u = acota((t - s.contextoMs) / TRANS_MS) * 8
      const k = Math.min(7, Math.floor(u))
      return mezcla(R(k), R(k + 1), u - k)
    }
    // Frente visible: la colada (contexto) y, en la compactación, el enfriamiento que sube desde la punta y luego vuelve a bajar.
    const frente = (t: number) => {
      const r = rx(t)
      if (!compacta) return r
      const e = (t - s.eventoMs) / EVENTO_MS
      const q = mezcla(r0, fin - 35, enCurva((e - 0.08) / 0.52))
      return q < r ? mezcla(q, r, enCurva((e - 0.76) / 0.21)) : r
    }
    const ts = Array.from({ length: Math.ceil(durT / 5) + 1 }, (_, k) => Math.min(durT, k * 5))
    // Cerca del final de la banda la punta se adelanta y deja que el remate de la banda dibuje el frente, como en reposo.
    const gs = ts.map(t => frente(desdeT + t)).map(g => g + 50 * acota((g - L + 45) / 45))
    const [pG, uG] = sobreEje(rio.puntos, gs[gs.length - 1]!)
    const ruta = gs.map((g): P => {
      const [p] = sobreEje(rio.puntos, g)
      return [p[0] - pG[0], p[1] - pG[1]]
    })
    const claves = sinRedundancia(ts, ruta, 3)
    if (claves.some(k => Math.round(ruta[k]![0]) || Math.round(ruta[k]![1])))
      for (const [id, sg] of [[`xm${i}`, 1], [`xn${i}`, -1]] as const) {
        const kf = claves.map(k => `${+((ts[k]! / durT) * 100).toFixed(1)}%{transform:translate(${Math.round(sg * ruta[k]![0])}px,${Math.round(sg * ruta[k]![1])}px)}`).join('')
        reglas.push(`.${id}{animation:${id} ${Math.round(durT)}ms linear both}@keyframes ${id}{${kf}}`)
      }
    const [a0, a1] = [rio.puntos[0]!, rio.puntos[rio.puntos.length - 1]!]
    const dl = Math.hypot(a1[0] - a0[0], a1[1] - a0[1])
    const d: P = [(a1[0] - a0[0]) / dl, (a1[1] - a0[1]) / dl]
    const en = (k: number, j: number): P => [pG[0] + d[0] * k - d[1] * j, pG[1] + d[1] * k + d[0] * j]
    // Regiones ajustadas a la colada (y a su recorrido en la máscara de la punta) para que las capas sean pequeñas.
    const xs = rio.puntos.map(p => p[0])
    const ys = rio.puntos.map(p => p[1])
    const [bx0, by0, bx1, by1] = [Math.min(...xs) - 75, Math.min(...ys) - 75, Math.max(...xs) + 75, Math.max(...ys) + 75]
    const caja = (x0: number, y0: number, x1: number, y1: number) => `maskUnits="userSpaceOnUse" x="${Math.round(x0)}" y="${Math.round(y0)}" width="${Math.round(x1 - x0)}" height="${Math.round(y1 - y0)}"`
    mascaras.push(`<mask id="m${i}" ${caja(bx0, by0, bx1, by1)}><use href="#e${i}"/></mask>`)
    ejes.push(`<path id="e${i}" d="${rio.eje}" fill="none" stroke="#fff" stroke-width="70" stroke-linecap="round" filter="url(#borde)"/>`)
    const atras = [en(-100, 200), en(-100, -200), en(-900, -200), en(-900, 200)]
    const tx = ruta.map(p => -p[0])
    const ty = ruta.map(p => -p[1])
    mascaras.push(`<mask id="t${i}" ${caja(bx0 + Math.min(...tx), by0 + Math.min(...ty), bx1 + Math.max(...tx), by1 + Math.max(...ty))}><path d="M${atras.map(xy).join('L')}Z" fill="#fff"/><g filter="url(#tb)" fill="#fff"><path d="M${xy([pG[0] - uG[0] * 200, pG[1] - uG[1] * 200])}L${xy([pG[0] - uG[0] * 8, pG[1] - uG[1] * 8])}" stroke="#fff" stroke-width="300"/><circle cx="${Math.round(pG[0])}" cy="${Math.round(pG[1])}" r="35"/></g></mask>`)
    // La máscara de la punta viaja con transform y la colada se contrarresta dentro: todo se compone sin repintar.
    const movil = `<g class="xm${i}"><g mask="url(#t${i})"><g class="xn${i}">${lava(`m${i}`)}</g></g></g>`
    if (!compacta) return movil
    mascaras.push(`<mask id="mk${i}" ${caja(bx0, by0, bx1, by1)}><use href="#e${i}" ${descubre(rio.trazo, r0 / L)}/></mask>`)
    for (let j = 0; j < 3; j++) {
      const q = (j + 0.4) / 3
      const [x, y] = enEje(rio.puntos, r0 - (r0 - fin) * q)
      if (y > 640) continue
      const t = 0.3 + 1.3 * q
      vahos.push(vapor(x, y + 6, i + j, t, 1.4, -8 - 6 * j, -64, 1.9), vapor(x + 3, y + 4, i + j + 1, t + 0.25, 1.25, -14, -56, 1.6), vapor(x - 2, y + 6, i + j + 2, t + 0.5, 1.05, -18, -44, 1.4))
    }
    return `<g class="cg"><g mask="url(#mk${i})"><use href="#cu${i}" fill="#1b171f"/><g class="cr"><use href="#cn${i}" fill="#8a2410"/></g></g></g>${movil}`
  }).join('')

  const reflejos = RIOS.map((rio, i) => {
    const f = avance(c, rio.a, rio.b)
    const fA = avance(cA, rio.a, rio.b)
    const op = (v: number) => suave((v - 0.55) / 0.45)
    if (op(f) <= 0 && op(fA) <= 0) return ''
    if (op(f) !== op(fA)) reglas.push(pasoC(`xq${i}`, `opacity:${op(fA).toFixed(3)}`))
    return `<g class="xq${i}" opacity="${op(f).toFixed(3)}">${rio.reflejo.map(q => `<ellipse cx="${+q.x.toFixed(1)}" cy="${+q.y.toFixed(1)}" rx="${+q.rx.toFixed(1)}" ry="1.2" fill-opacity="${q.o.replace(/^0./, '.')}"/>`).join('')}</g>`
  }).join('')

  const luz = luzDe(l)
  const lu = unionItems(LUCES.length, luz, luzDe(lA), mueveL)
  if (lu.total > lu.desde) reglas.push(lu.sale ? pasoL('xlo', 'opacity:1') : pasoL('xli', 'opacity:0'))
  const encendidas = ORDEN.slice(0, lu.total)
  const luces = tramos(encendidas.map(i => LUZ[i]!), lu, 'xl')
  const lucesAgua = tramos(encendidas.map(i => REFLEJO_LUZ[i]!), lu, 'xl')

  const bomba = (b: (typeof BOMBAS)[number], i: number, clase: string) => {
    const enBomba = (n: string) => (clase === 'p' ? ` ${compas.en(n, b.d, b.dur)}` : '')
    const d = clase === 'p' ? '' : `;animation-delay:${retraso(b.d)};animation-duration:${b.dur.toFixed(2)}s`
    return `<g class="${clase}x${enBomba('bo')}" style="--dx:${b.dx.toFixed(0)}px${d}"><g class="${clase}y${enBomba('bs')}" style="--h:${(-b.h).toFixed(0)}px;--ly:${b.ly.toFixed(0)}px"><circle${clase === 'p' ? '' : ' class="bm"'} cx="${CX}" cy="${CY}" r="${(b.r * 2.6).toFixed(1)}" fill="url(#bomba${i % 3 ? 1 : 0})"/></g></g><ellipse class="sp ${compas.en('sp', b.d + b.dur * 0.97)}" cx="${(CX + b.dx).toFixed(0)}" cy="${(CY + b.ly).toFixed(0)}" rx="9" ry="3.5" fill="url(#res)"/>`
  }
  const chispas = ev !== 'cometa' ? '' : CHISPAS.map(p => `<circle class="fs ${compas.en('fs', 0.1 + p.d)}" cx="${CX + p.x}" cy="${CY}" r="${p.r}" style="--dx:${p.dx}px;--dy:${p.dy}px"/>`).join('')
  const rayo = ev === 'rayo'
  const evento =
    ev === 'fugaz'
      ? BOMBAS_FUGAZ.map((b, i) => bomba(b, i, 'b')).join('')
      : ev === 'cometa'
        ? `<ellipse class="ff ${compas.en('ff')}" cx="${CX}" cy="${CY - 70}" rx="240" ry="180" fill="url(#res)"/><g filter="url(#fuente)"><g class="ft ${compas.en('ft')}" style="transform-origin:${CX}px ${CY}px"><path d="M${CX - 14} ${CY + 6}C${CX - 14} ${CY - 62} ${CX - 10} ${CY - 122} ${CX - 3} ${CY - 192}C${CX} ${CY - 212} ${CX + 4} ${CY - 212} ${CX + 7} ${CY - 192}C${CX + 14} ${CY - 122} ${CX + 18} ${CY - 62} ${CX + 18} ${CY + 6}Z" fill="url(#chorro)"/></g></g>${chispas}`
        : rayo
          ? `<g class="rn ${compas.en('rn')}"><ellipse class="rl ${compas.en('rl')}" cx="${CX + 30}" cy="${CY - 120}" rx="170" ry="110" fill="url(#chispa)"/></g><g fill="none" stroke-linejoin="round"><g class="rb ${compas.en('rb')}"><polyline points="1238,214 1256,260 1240,266 1270,310 1254,314 1276,350" stroke="#a58bff" stroke-width="7" stroke-opacity=".5" filter="url(#brillo)"/><polyline points="1238,214 1256,260 1240,266 1270,310 1254,314 1276,350" stroke="#f6f2ff" stroke-width="2.4"/><polyline points="1256,260 1288,276 1300,304" stroke="#f6f2ff" stroke-width="1.6"/></g><g class="rb ${compas.en('rb', 0.5)}"><polyline points="1330,234 1318,268 1338,274 1324,314" stroke="#a58bff" stroke-width="6" stroke-opacity=".5" filter="url(#brillo)"/><polyline points="1330,234 1318,268 1338,274 1324,314" stroke="#f6f2ff" stroke-width="2"/></g></g>${BOMBAS.map((b, i) => bomba(b, i, 'p')).join('')}<rect class="rf ${compas.en('rf')}" width="1600" height="1000" fill="#ffd9c0"/>`
          : ''

  const crater = (cuantos: number, e: number, dur: number, alto: number) => Array.from({ length: cuantos }, (_, k) => vapor(CX - 12 + ((k * 7) % 24), CY + 14, k, k * 0.16, dur, -16 - 3 * k, -alto - 8 * (k % 3), e)).join('')
  const fondo = compacta
    ? crater(8, 3.2, 1.65, 150)
    : envio
      ? `<g transform="translate(${CX} ${CY + 6})"><g class="am" ${ret}><g class="as" ${ret}><g class="a1" filter="url(#fan)" ${ret}><path d="${ANILLO}" fill="url(#ang)" fill-rule="evenodd"/><g fill="url(#grumo)">${GRUMOS}</g><path d="${NUCLEO}" fill="#f4eff6" fill-opacity=".35" fill-rule="evenodd"/></g><path class="a2" d="${ANILLO}" fill="#d8d0dc" fill-rule="evenodd" filter="url(#fan2)" ${ret}/></g></g></g>`
      : ''
  const defsEv = compacta
    ? BOCANADAS.map((b, k) => `<g id="bo${k}" filter="url(#vah)">${b}</g>`).join('') + `<filter id="vah" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter><radialGradient id="vap" fy=".62"><stop offset="0" stop-color="#f2e2de" stop-opacity=".5"/><stop offset=".55" stop-color="#cfc2cc" stop-opacity=".26"/><stop offset="1" stop-color="#aaa2bc" stop-opacity="0"/></radialGradient>`
    : envio
      ? `<linearGradient id="ang" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a49cba"/><stop offset=".55" stop-color="#d9cfd8"/><stop offset="1" stop-color="#f2c4aa"/></linearGradient><radialGradient id="grumoc"><stop offset="0" stop-color="#ffd2b4"/><stop offset=".6" stop-color="#f0b494" stop-opacity=".5"/><stop offset="1" stop-color="#f0b494" stop-opacity="0"/></radialGradient><radialGradient id="grumo"><stop offset="0" stop-color="#f6eef0"/><stop offset=".6" stop-color="#e2d6de" stop-opacity=".5"/><stop offset="1" stop-color="#e2d6de" stop-opacity="0"/></radialGradient><filter id="fan" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3"/></filter><filter id="fan2" x="-40%" y="-120%" width="180%" height="340%"><feGaussianBlur stdDeviation="8"/></filter>`
      : ''
  const cssEv = compacta
    ? `.vp{opacity:0;transform-box:fill-box;transform-origin:50% 100%}@keyframes vp{0%,50%{opacity:0;transform:translate(0,0) scale(.4);animation-timing-function:cubic-bezier(.25,.6,.4,1)}56.25%{opacity:1;animation-timing-function:cubic-bezier(.25,.6,.4,1)}63.75%{opacity:.75;animation-timing-function:cubic-bezier(.25,.6,.4,1)}75%,100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(var(--s))}}` +
      [...clasesVapor].map(([st, k]) => `.${k}{${st}}`).join('') +
      `.cg{opacity:0;animation:cg 3s linear 1 both}@keyframes cg{0%{opacity:1}76%{opacity:1}97%,100%{opacity:0}}.cr{animation:cr 3s ease-out 1 both}@keyframes cr{0%,15%{opacity:.85}70%,100%{opacity:.12}}.cg,.cr{animation-delay:${retraso()}}`
    : envio
      ? `.am{animation:am 3s cubic-bezier(.3,.55,.4,1) 1 both}@keyframes am{from{transform:translate(0,0)}to{transform:translate(-16px,-185px)}}.as{animation:as 3s cubic-bezier(.3,.55,.4,1) 1 both}@keyframes as{from{transform:rotate(-2deg) scale(.32)}to{transform:rotate(-7deg) scale(1)}}.a1{opacity:0;animation:a1 3s linear 1 both}@keyframes a1{0%{opacity:0}12%{opacity:.8}50%{opacity:.75}86%,100%{opacity:0}}.a2{opacity:0;animation:a2 3s linear 1 both}@keyframes a2{0%,38%{opacity:0}68%{opacity:.55}94%,100%{opacity:0}}`
      : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  if (l !== lA) reglas.push(pasoL('xcz', `opacity:${opCeniza(lA).toFixed(4)}`))
  const numero = (y: number, t: string, atributos: string) =>
    `<g${atributos}><text x="234" y="${y}" class="vd" filter="url(#brillo)">${t}</text><text x="234" y="${y}" class="vn">${t}</text></g>`
  const fila = (y: number, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="74" y="${y - 2}" class="et">${etiqueta}</text>${numero(y, pct(v), cruce ? ` class="xi${i}"` : '')}${cruce ? numero(y, pct(previo), ` class="xo${i}" opacity="0"`) : ''}`
  const nv = nivelDe(c)
  const nvA = nivelDe(cA)
  // Tests: el semáforo de alerta destella su lámpara verde si pasan o parpadea la roja si fallan.
  const kTest = ev === 'aprueba' ? 3 : ev === 'reprueba' ? 0 : -1
  if (kTest >= 0) reglas.push(kTest ? '.tq{opacity:0;animation:tq 2.6s ease-in-out 1 both}@keyframes tq{0%{opacity:0}14%,24%{opacity:1}40%{opacity:.15}52%,60%{opacity:.9}90%,100%{opacity:0}}' : '.tq{opacity:0;animation:tq 2.6s linear 1 both}@keyframes tq{0%,24%,46%,68%{opacity:0}4%,16%,28%,40%,50%,62%{opacity:1}88%,100%{opacity:0}}')
  const lampara = (k: number) => {
    const y = 26 + k * 30
    const on = (n: number) => (n === 3 - k ? 1 : 0)
    if (on(nv) !== on(nvA)) reglas.push(pasoC(`xa${k}`, `opacity:${on(nvA)}`))
    const luz = `<circle cx="34" cy="${y}" r="9" fill="${NIVELES[3 - k]}"/><circle cx="31.5" cy="${y - 3}" r="3.4" fill="#fff" fill-opacity=".55"/>`
    return `<circle cx="34" cy="${y}" r="11" fill="#07090b"/><circle cx="34" cy="${y}" r="9" fill="${NIVELES[3 - k]}" fill-opacity=".16"/>` +
      `<g class="xa${k}" opacity="${on(nv)}"><circle cx="34" cy="${y}" r="20" fill="url(#lz${3 - k})"/>${luz}</g>` +
      (k === kTest ? `<g class="tq" style="animation-delay:${retraso()}"><circle cx="34" cy="${y}" r="30" fill="url(#lz${3 - k})"/>${luz}</g>` : '') +
      `<path d="M21 ${y - 6}C23 ${y - 15} 45 ${y - 15} 47 ${y - 6}L47 ${y - 9}C44 ${y - 18} 24 ${y - 18} 21 ${y - 9}Z" fill="#1d2126"/>`
  }
  const perno = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#2a2e33"/><circle cx="${x - 0.5}" cy="${y - 0.6}" r="1" fill="#8e949b" fill-opacity=".6"/>`
  const tablero =
    `<path d="M120 150H134V320H120Z" fill="url(#poste)"/><path d="M118 150H136V156H118Z" fill="#14171b"/>` +
    `<path d="M4 4H252L258 9V146L252 151H4Z" fill="#0f1215"/><path d="M252 4L258 9V146L252 151Z" fill="url(#canto)"/>` +
    `<rect x="4" y="4" width="248" height="147" rx="3" fill="url(#gabinete)"/><path d="M4 7Q4 4 7 4H249Q252 4 252 7V12H4Z" fill="#8a8f96" fill-opacity=".14"/>` +
    `<rect x="4" y="4" width="248" height="147" rx="3" fill="url(#lava)"/>` +
    `<rect x="14" y="10" width="40" height="122" rx="4" fill="#15181c"/>${[0, 1, 2, 3].map(lampara).join('')}` +
    `<rect x="64" y="14" width="178" height="114" rx="2" fill="#050607"/>${fila(60, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC)}<path d="M74 72H232" stroke="#ff9a2a" stroke-opacity=".14" stroke-dasharray="2 2"/>${fila(114, etq.limite, s.limite, s.limiteTxt, 1, fundeL)}` +
    `<rect x="64" y="14" width="178" height="114" rx="2" fill="url(#matriz)"/><rect x="64" y="14" width="178" height="114" rx="2" fill="url(#vidrio)"/>` +
    perno(9, 9) + perno(247, 9) + perno(9, 146) + perno(247, 146) +
    `<path class="xcz" opacity="${opCeniza(l).toFixed(4)}" d="M3 5C22 1 52 2 80 1C112 0 146 2 178 1C206 0 236 1 255 6L256 9H2Z" fill="#9a9093"/>`

  const indicador = `<g class="ind"><g transform="scale(.92)">${tablero}<path d="${ORILLA_IND}" fill="url(#orilla)"/><path d="${ORILLA_IND}" fill="url(#lava)" opacity=".22"/><path d="${PIEDRAS_IND}" fill="#231b19"/><path d="${PASTO_IND}" fill="#0c0a09"/></g></g>`
  const halo = trabajo(`<g class="xh" opacity="${opHalo(c).toFixed(4)}"><g class="pu" style="transform-origin:${CX}px ${CY}px;${fase(4.8, K_TRABAJO, 0, 2)}"><ellipse cx="${CX}" cy="${CY - 12}" rx="230" ry="150" fill="url(#res)"/></g></g>`)
  const laderas = trabajo(`<g class="xs" opacity="${opLadera(c).toFixed(4)}"><ellipse cx="${CX}" cy="${CY + 150}" rx="330" ry="250" fill="url(#resl)"/><rect x="1150" y="360" width="230" height="60" fill="url(#brasa)"/></g>`)
  const reflejoLago = trabajo(`<g class="xs" opacity="${opLadera(c).toFixed(4)}"><ellipse cx="${CX - 10}" cy="${ORILLA + 26}" rx="300" ry="34" fill="url(#resl)"/><g fill="#ff8a3a">${reflejos}</g></g>`)

  const paisaje = `<use href="#lanin" fill="#24253f"/><g clip-path="url(#laninc)"><path d="${NIEVE_LANIN}" fill="#8c8fb3" fill-opacity=".42"/><path d="${SOMBRA_LANIN}" fill="#0a0a1c" fill-opacity=".35"/></g>
<use href="#lejana" fill="#1b1c34"/><rect x="-60" y="560" width="1720" height="160" fill="url(#bruma)"/>
<use href="#conop" fill="url(#cono)"/><g clip-path="url(#conoc)"><path d="${NIEVE}" fill="url(#nieve)"/><path d="${ROCA}" fill="url(#cono)"/><path d="${SURCOS}" fill="#06050e" fill-opacity=".3"/><path d="${LUCES_LADERA}" fill="#e4defa" fill-opacity=".12"/><rect x="-80" y="280" width="1800" height="480" fill="url(#luz)"/><rect x="1150" y="360" width="230" height="70" fill="url(#ceniza)"/>${laderas}${coladas}<path d="${LADERA_BOSQUE}" fill="#11111f"/></g>
<rect x="-60" y="610" width="1720" height="110" fill="url(#bruma2)"/>
<use href="#colinas" fill="#0e0f1d"/><use href="#bosqued" fill="#0b0c17"/>
<g fill="#0b0c17">${ARBOLITOS.join('')}</g>${CASAS}<path d="${POSTES}" stroke="#0a0a12" stroke-width="1"/>`

  // El campanario del pueblo grande.
  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(1326 697)', 125, `<ellipse cy="52" rx="9" ry="40" fill="url(#leg)"/><path d="M-2-4h4v7h-4Z" fill="${AMBAR}"/><path d="M-1-2.6h2v4.4h-2Z" fill="#fff0cc"/>`)
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  const fiesta = ev === 'cometa' || ev === 'envio'
  // La loma y el coihue tapan el muelle: quien trabaja en la loma va delante de ellos.
  const [bombea = '', barre = '', retrata = ''] = s.clawd ? puestos(s, ahoraMs, reglas, TAREAS, SALIDA, UA, fiesta ? retraso() : '') : []
  if (s.clawd && fiesta) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)
  const cTb = ev === 'rayo' ? compas.en('tb') : ''
  const cPc = ev === 'rayo' ? compas.en('pc') : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#03040b"/><stop offset=".38" stop-color="#090b1e"/><stop offset=".62" stop-color="#171535"/><stop offset=".72" stop-color="#2a1e40"/></linearGradient>
<linearGradient id="cono" x1="900" y1="0" x2="1650" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2c2a44"/><stop offset=".45" stop-color="#211f33"/><stop offset="1" stop-color="#141320"/></linearGradient>
<linearGradient id="nieve" x1="0" y1="300" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a99cb4"/><stop offset=".4" stop-color="#8f8fb0"/><stop offset="1" stop-color="#6c7096"/></linearGradient>
<linearGradient id="reflejo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb85a" stop-opacity=".55"/><stop offset=".25" stop-color="#ffb85a" stop-opacity=".1"/><stop offset=".45" stop-color="#ffb85a" stop-opacity=".35"/><stop offset=".7" stop-color="#ffb85a" stop-opacity=".05"/><stop offset=".85" stop-color="#ffb85a" stop-opacity=".2"/><stop offset="1" stop-color="#ffb85a" stop-opacity="0"/></linearGradient>
<linearGradient id="luz" x1="700" y1="0" x2="1700" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d8d2f4" stop-opacity=".08"/><stop offset=".5" stop-color="#d8d2f4" stop-opacity="0"/><stop offset=".62" stop-color="#05040c" stop-opacity=".14"/><stop offset="1" stop-color="#05040c" stop-opacity=".5"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e2a52" stop-opacity="0"/><stop offset="1" stop-color="#2e2a52" stop-opacity=".8"/></linearGradient>
<linearGradient id="bruma2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2548" stop-opacity="0"/><stop offset=".8" stop-color="#2a2548" stop-opacity=".55"/><stop offset="1" stop-color="#2a2548" stop-opacity=".3"/></linearGradient>
<linearGradient id="agua" x1="0" y1="${ORILLA}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c1836"/><stop offset=".3" stop-color="#120f26"/><stop offset="1" stop-color="#06060e"/></linearGradient>
<linearGradient id="velo" x1="0" y1="${ORILLA}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0a0a18" stop-opacity=".25"/><stop offset="1" stop-color="#05050c" stop-opacity=".85"/></linearGradient>
<linearGradient id="orilla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141012"/><stop offset=".2" stop-color="#0b0909"/><stop offset="1" stop-color="#050404"/></linearGradient>
<linearGradient id="poste" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b0d10"/><stop offset=".55" stop-color="#2a2f35"/><stop offset="1" stop-color="#3a2a24"/></linearGradient>
<linearGradient id="canto" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c1f24"/><stop offset="1" stop-color="#4a2c20"/></linearGradient>
<linearGradient id="gabinete" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3036"/><stop offset="1" stop-color="#171a1e"/></linearGradient>
<linearGradient id="lava" x1="1" y1=".2" x2=".35" y2=".6"><stop offset="0" stop-color="#ff6a22" stop-opacity=".2"/><stop offset="1" stop-color="#ff6a22" stop-opacity="0"/></linearGradient>
<linearGradient id="vidrio" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#cfd8e6" stop-opacity=".07"/><stop offset=".45" stop-color="#cfd8e6" stop-opacity="0"/></linearGradient>
<pattern id="matriz" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><path d="M0 0H2.6V2.6H0Z" fill="none"/><path d="M0 2.1H2.6V2.6H0ZM2.1 0H2.6V2.6H2.1Z" fill="#050607" fill-opacity=".75"/></pattern>
${NIVELES.map((col, k) => `<radialGradient id="lz${k}"><stop offset=".3" stop-color="${col}" stop-opacity=".55"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`).join('')}
<linearGradient id="cmedio" x1="0" y1="300" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb84a"/><stop offset=".5" stop-color="#ff6a1c"/><stop offset="1" stop-color="#c8360e"/></linearGradient>
<linearGradient id="cnucleo" x1="0" y1="300" x2="0" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff4c8"/><stop offset="1" stop-color="#ffb04a"/></linearGradient>
<linearGradient id="chorro" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#ff9a30"/><stop offset="1" stop-color="#ff4a10" stop-opacity="0"/></linearGradient>
<radialGradient id="lobR" fy=".62"><stop offset="0" stop-color="#c8562e" stop-opacity=".9"/><stop offset=".45" stop-color="#7a3428" stop-opacity=".7"/><stop offset=".8" stop-color="#3a2228" stop-opacity=".3"/><stop offset="1" stop-color="#2a1c22" stop-opacity="0"/></radialGradient>
<radialGradient id="lobM" fy=".58"><stop offset="0" stop-color="#7a4236" stop-opacity=".88"/><stop offset=".5" stop-color="#4a2e33" stop-opacity=".66"/><stop offset=".82" stop-color="#36292f" stop-opacity=".28"/><stop offset="1" stop-color="#36292f" stop-opacity="0"/></radialGradient>
<radialGradient id="lobG" fy=".42"><stop offset="0" stop-color="#4e4c68" stop-opacity=".9"/><stop offset=".5" stop-color="#3a374c" stop-opacity=".7"/><stop offset=".82" stop-color="#2c2938" stop-opacity=".3"/><stop offset="1" stop-color="#2c2938" stop-opacity="0"/></radialGradient>
<radialGradient id="bomba0"><stop offset=".3" stop-color="#ffd58a"/><stop offset=".42" stop-color="#ff7a2a" stop-opacity=".5"/><stop offset="1" stop-color="#ff4a14" stop-opacity="0"/></radialGradient><radialGradient id="bomba1"><stop offset=".3" stop-color="#ff8a2a"/><stop offset=".42" stop-color="#ff5a1f" stop-opacity=".45"/><stop offset="1" stop-color="#ff4a14" stop-opacity="0"/></radialGradient><radialGradient id="res"><stop offset="0" stop-color="#ff9a4a" stop-opacity=".9"/><stop offset=".4" stop-color="#ff5a1f" stop-opacity=".4"/><stop offset="1" stop-color="#ff4a14" stop-opacity="0"/></radialGradient>
<radialGradient id="resl"><stop offset="0" stop-color="#ff5a22" stop-opacity=".42"/><stop offset=".6" stop-color="#c8300f" stop-opacity=".14"/><stop offset="1" stop-color="#c8300f" stop-opacity="0"/></radialGradient>
<radialGradient id="resn"><stop offset="0" stop-color="#ff5a2a" stop-opacity=".5"/><stop offset=".55" stop-color="#c8250f" stop-opacity=".18"/><stop offset="1" stop-color="#c8250f" stop-opacity="0"/></radialGradient>
<linearGradient id="ceniza" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="#1a1216" stop-opacity=".55"/><stop offset="1" stop-color="#1a1216" stop-opacity="0"/></linearGradient><linearGradient id="brasa" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="#ff7a30" stop-opacity=".55"/><stop offset=".5" stop-color="#ff5a1f" stop-opacity=".12"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></linearGradient>
<radialGradient id="ventana"><stop offset=".16" stop-color="#ffd27e"/><stop offset=".24" stop-color="#ffc870" stop-opacity=".45"/><stop offset="1" stop-color="#ffc870" stop-opacity="0"/></radialGradient><radialGradient id="farol"><stop offset=".13" stop-color="#ffeac0"/><stop offset=".2" stop-color="#ffd890" stop-opacity=".5"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>
<radialGradient id="nb0"><stop offset="0" stop-color="#17151e" stop-opacity=".96"/><stop offset=".6" stop-color="#17151e" stop-opacity=".7"/><stop offset="1" stop-color="#17151e" stop-opacity="0"/></radialGradient>
<radialGradient id="nb1"><stop offset="0" stop-color="#221f2c" stop-opacity=".92"/><stop offset=".6" stop-color="#221f2c" stop-opacity=".66"/><stop offset="1" stop-color="#221f2c" stop-opacity="0"/></radialGradient>
<radialGradient id="chispa"><stop offset="0" stop-color="#e8dcff" stop-opacity=".7"/><stop offset="1" stop-color="#a58bff" stop-opacity="0"/></radialGradient>
<filter id="brillo" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>
<filter id="borde" filterUnits="userSpaceOnUse" x="860" y="280" width="880" height="540"><feGaussianBlur stdDeviation="12"/></filter>${ejes.length ? '<filter id="tb" filterUnits="userSpaceOnUse" x="600" y="-150" width="1300" height="1250"><feGaussianBlur stdDeviation="12"/></filter>' : ''}
<filter id="halo" x="-40%" y="-15%" width="180%" height="130%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="fuente" x="-100%" y="-20%" width="300%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
<path id="conop" d="${CONO}"/><clipPath id="conoc"><use href="#conop"/></clipPath>
<path id="lanin" d="M${linea(LANIN)}V700H90Z"/><clipPath id="laninc"><use href="#lanin"/></clipPath>
<path id="lejana" d="M${linea(LEJANA)}V720H-60Z"/>
<path id="colinas" d="${COLINAS}"/><path id="bosqued" d="${BOSQUE_D}"/>
<clipPath id="lagoc"><path d="M${ORILLA_D}V1000H-60Z"/></clipPath>
${s.clawd ? CLAWD_DEFS + BALDE + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}${defsEv}${ejes.join('')}${mascaras.join('')}${RIOS.map((rio, i) => `<path id="cu${i}" d="${rio.cuerpo}"/>${compacta ? `<path id="cn${i}" d="${rio.canal}"/>` : ''}`).join('')}
</defs><style>
.e0{animation-duration:5s}.e1{animation-duration:7s}.e2{animation-duration:9s}.e{fill:#dfe6ff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.15}50%{opacity:.8}}
.dn{animation-name:dn;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes dn{from{transform:translateX(calc(var(--a)*-1))}to{transform:translateX(var(--a))}}
.bo{transform-box:fill-box;transform-origin:center;animation-name:bo;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes bo{from{transform:scale(1)}to{transform:scale(1.05)}}
.br{opacity:.7;animation-name:br;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes br{0%{transform:translate(0,0);opacity:0}8%{opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}
.b0{fill:#ffb347}.b1{fill:#ff6a2b}
.pu{animation-name:pu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.fj{animation-name:fj;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes fj{0%,100%{transform:scale(1,.82)}14%{transform:scale(.9,1.18)}31%{transform:scale(1.08,.9)}47%{transform:scale(.94,1.26)}63%{transform:scale(1.05,.86)}81%{transform:scale(.96,1.1)}}.gx{animation-name:gx;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes gx{0%{transform:translateX(0);opacity:0}8%{opacity:1}78%{opacity:.9}100%{transform:translateX(var(--dx));opacity:0}}.gy{animation:gy 1s infinite;animation-duration:inherit;animation-delay:inherit}@keyframes gy{0%{transform:translateY(0);animation-timing-function:cubic-bezier(.2,.65,.45,1)}50%{transform:translateY(var(--h));animation-timing-function:cubic-bezier(.55,0,.8,.35)}100%{transform:translateY(0)}}.fk{animation-name:fk;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes fk{0%,100%{opacity:.85;transform:scale(1)}30%{opacity:1;transform:scale(1.08)}62%{opacity:.75;transform:scale(.96)}}@keyframes pu{from{transform:scale(1)}to{transform:scale(1.12)}}
.et{font:700 12px 'Consolas','Cascadia Mono',monospace;letter-spacing:1.6px;fill:#ff9a2a;fill-opacity:.8}.vn,.vd{font:700 30px 'Consolas','Cascadia Mono',monospace;text-anchor:end}.vn{fill:#ffc266}.vd{fill:#ff8a1a;fill-opacity:.7}
${compas.css((ev === 'fugaz' ? CSS_BOMBA : ev === 'cometa' ? CSS_COMETA : '') + (rayo ? CSS_RAYO : '') + reglas.join(''))}${cssEv}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}${nubes}
${trabajo(`<g class="xh" opacity="${opHalo(c).toFixed(4)}"><ellipse cx="${CX}" cy="${CY - 30}" rx="420" ry="260" fill="url(#resn)"/></g>`)}
${penacho}${halo}${fondo}
<g${rayo ? ` class="tb ${cTb}"` : ''}>${paisaje}<g fill="url(#ventana)"${rayo ? ` class="pc ${cPc}"` : ''}>${luces}</g></g>${vahos.join('')}
<g clip-path="url(#lagoc)"><rect x="-60" y="${ORILLA - 10}" width="1720" height="${1010 - ORILLA}" fill="url(#agua)"/><g transform="matrix(1 0 0 -1 0 ${2 * ORILLA})" opacity=".8"><use href="#lanin" fill="#191a30"/><use href="#lejana" fill="#121326"/><use href="#conop" fill="#14131f"/><use href="#colinas" fill="#09091a"/><use href="#bosqued" fill="#08081a"/></g><rect x="-60" y="${ORILLA - 10}" width="1720" height="${1010 - ORILLA}" fill="url(#velo)"/>${reflejoLago}<g fill="url(#reflejo)">${rayo ? `<g class="pc ${cPc}">${lucesAgua}</g>` : lucesAgua}</g><g fill="#05050c" fill-opacity=".35">${ONDAS}</g></g>
${llamada}${clawd}${bombea}${barre}<path d="${ORILLA_CERCA_I}" fill="#040409"/><path d="${JUNCOS}" fill="none" stroke="#040409" stroke-width="1.6" stroke-linecap="round"/><path d="${ORILLA_CERCA_D}" fill="#040409"/><path d="${ARBOLES_D}" fill="#040409"/>${retrata}
${veloAhora === 1 && veloAntes === 1 ? brasas : `<g class="xw" opacity="${veloAhora}">${brasas}</g>`}
${evento}
${indicador}
</svg>`
}
