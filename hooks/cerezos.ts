import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala as escalaK, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'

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
function simplificar(p: P[], eps = 1): P[] {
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

type Arbol = { madera: string[]; puntas: P[]; yemas: string[]; ganchos: P[] }

function crece(t: Arbol, a: P, ang: number, len: number, w: number, prof: number, rumbo: number) {
  const b: P = [a[0] + Math.cos(ang) * len, a[1] + Math.sin(ang) * len]
  const k = u(-0.22, 0.22) * len
  const c: P = [(a[0] + b[0]) / 2 - Math.sin(ang) * k, (a[1] + b[1]) / 2 + Math.cos(ang) * k]
  const w1 = Math.max(0.9, w * u(0.5, 0.64))
  t.madera.push(rama([a, bz(a, c, b, 0.5), b], w, w1, w > 5 ? 18 : 28))
  if (w > 3 && w < 9 && Math.abs(Math.sin(ang)) < 0.6) t.ganchos.push(bz(a, c, b, 0.55))
  if (prof === 0) {
    t.puntas.push(b)
    t.yemas.push(`M${q(b[0])} ${q(b[1])}l${q(Math.cos(ang) * 3)} ${q(Math.sin(ang) * 3)}`.replace(/ -/g, '-'))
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
  const t: Arbol = { madera: [rama(tronco, anchos[0], anchos[1], 16)], puntas: [], yemas: [], ganchos: [] }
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
    for (let i = 0; i < b.pts.length - 1; i++) {
      const [pa, pb] = [b.pts[i]!, b.pts[i + 1]!]
      if (Math.abs(pb[1] - pa[1]) < Math.abs(pb[0] - pa[0]) * 1.2) t.ganchos.push([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 2])
    }
  }
  return t
}

const LUNA: P = [300, 436]
const BASE_I: P = [76, 920]
const BASE_D: P = [1536, 904]
const IZQ = arbol([[60, 940], [80, 850], [92, 760], [90, 670], [76, 592]], [100, 46], [
  { pts: [[78, 596], [46, 508], [12, 430], [-44, 370]], w0: 38, w1: 14, prof: 2, largo: 76 },
  { pts: [[80, 594], [130, 482], [214, 386], [318, 312], [452, 262]], w0: 40, w1: 13, prof: 2, largo: 80 },
  { pts: [[90, 700], [150, 676], [214, 660], [262, 640]], w0: 24, w1: 9, prof: 1, largo: 50 },
  { pts: [[78, 592], [96, 480], [92, 380], [118, 280], [160, 180]], w0: 30, w1: 10, prof: 2, largo: 72 },
  { pts: [[214, 388], [262, 300], [300, 214], [372, 150]], w0: 18, w1: 8, prof: 2, largo: 64 },
])
const DER = arbol([[1550, 920], [1530, 830], [1500, 744], [1462, 670], [1420, 612]], [100, 48], [
  { pts: [[1420, 616], [1462, 538], [1520, 474], [1596, 430]], w0: 40, w1: 15, prof: 2, largo: 82 },
  { pts: [[1424, 614], [1360, 548], [1296, 502], [1214, 470]], w0: 38, w1: 13, prof: 2, largo: 78 },
  { pts: [[1418, 610], [1398, 520], [1408, 436], [1384, 356]], w0: 30, w1: 10, prof: 2, largo: 74 },
  { pts: [[1478, 668], [1404, 628], [1326, 604], [1250, 572]], w0: 26, w1: 10, prof: 2, largo: 64 },
  { pts: [[1500, 742], [1564, 708], [1626, 692], [1690, 682]], w0: 28, w1: 12, prof: 2, largo: 56 },
])
const ARBOLES = [IZQ, DER]

// Copa de flor: borde festoneado de racimos pequeños, cada uno de tamaño distinto.
function feston(cx: number, cy: number, rx: number, ry: number, k = 1) {
  const [fa, fb] = [u(0, 6), u(0, 6)]
  const R = (a: number): P => {
    const k = 1 + 0.16 * Math.sin(a * 2 + fa) + 0.09 * Math.sin(a * 5 + fb)
    return [Math.cos(a) * rx * k, Math.sin(a) * ry * k * (Math.sin(a) > 0 ? 0.78 : 1)]
  }
  const pts: number[] = []
  let [px, py] = [q(cx + R(0)[0]), q(cy + R(0)[1])]
  const ini = `M${px} ${py}q`
  for (let a = 0; a < Math.PI * 2 - 0.05; ) {
    const largo = u(13, 25) * k * (Math.sin(a) > 0.3 ? 1.4 : 1)
    const a1 = Math.min(Math.PI * 2, a + largo / Math.hypot(...R(a)))
    const [x, y] = R((a + a1) / 2)
    const m = Math.hypot(x, y) || 1
    const h = largo * u(0.45, 0.85) * (Math.sin(a) > 0.3 ? 0.6 : 1)
    const [ex, ey] = R(a1)
    const [X1, Y1, X2, Y2] = [q(cx + x + (x / m) * h), q(cy + y + (y / m) * h), q(cx + ex), q(cy + ey)]
    pts.push(X1 - px, Y1 - py, X2 - px, Y2 - py)
    ;[px, py] = [X2, Y2]
    a = a1
  }
  return ini + pts.join(' ').replace(/ -/g, '-') + 'Z'
}

const FLOR = Array.from({ length: 5 }, (_, i) => {
  const a = (i / 5) * Math.PI * 2 - Math.PI / 2
  const p = (rad: number, da: number) => `${f1(Math.cos(a + da) * rad)} ${f1(Math.sin(a + da) * rad)}`
  return `M0 0C${p(3.4, -0.75)} ${p(6, -0.32)} ${p(5.5, -0.09)}L${p(4.7, 0)}L${p(5.5, 0.09)}C${p(6, 0.32)} ${p(3.4, 0.75)} 0 0Z`
}).join('')

type Masa = { d: string; luz: string; brillo: string; flores: string; arbol: number; atras: boolean }
const MASAS: Masa[] = []
ARBOLES.forEach((t, ai) => {
  const centros: P[] = []
  const orden = [...t.puntas].sort(() => r() - 0.5)
  for (const p of orden) if (centros.every(c => Math.hypot(c[0] - p[0], (c[1] - p[1]) * 1.5) > 46)) centros.push([p[0], p[1] - 4])
  for (const [cx, cy] of centros) {
    if (Math.hypot(cx - LUNA[0], cy - LUNA[1]) < 96 || Math.hypot(cx - 300, cy - 560) < 70) continue
    const cerca = t.puntas.filter(p => Math.hypot(p[0] - cx, p[1] - cy) < 72).length
    const rx = Math.min(cy > 540 ? 46 : 92, 40 + cerca * 4.6) * u(0.85, 1.15)
    const ry = rx * u(0.5, 0.66)
    const atras = r() < 0.3
    const flores = Array.from({ length: Math.round(rx / 26) }, () => {
      const a = u(Math.PI * 1.05, Math.PI * 1.95)
      const d = u(0.3, 0.9)
      return `<use href="#f${Math.floor(r() * 4)}" x="${q(cx + Math.cos(a) * rx * d)}" y="${q(cy + Math.sin(a) * ry * d)}"/>`
    }).join('')
    const d = feston(cx, cy, rx, ry)
    const luz = atras ? '' : feston(cx - rx * u(-0.08, 0.1), cy - ry * u(0.12, 0.22), rx * u(0.82, 0.9), ry * u(0.72, 0.8), 1.3)
    const brillo = !atras && rx > 50 ? feston(cx - rx * u(0.05, 0.25), cy - ry * u(0.32, 0.45), rx * u(0.42, 0.55), ry * u(0.32, 0.42), 1.8) : ''
    MASAS.push({ d, luz, brillo, flores: atras ? '' : flores, arbol: ai, atras })
  }
})
const NE = 12
const barajar = <T,>(v: T[]) => {
  for (let i = v.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[v[i], v[j]] = [v[j]!, v[i]!]
  }
  return v
}
const ETAPAS = (() => {
  const por = [0, 1].map(a => barajar(MASAS.filter(m => m.arbol === a)))
  return Array.from({ length: NE }, (_, e) => {
    return [0, 1].map(a => {
      const m = por[a]!.filter((_, k) => Math.floor((k * NE) / por[a]!.length) === e)
      const f = m.filter(x => !x.atras)
      return { atras: m.filter(x => x.atras).map(x => x.d).join(''), sombra: f.map(x => x.d).join(''), luz: f.map(x => x.luz).join(''), brillo: f.map(x => x.brillo).join(''), flores: f.map(x => x.flores).join('') }
    })
  })
})()
const FLORES_V = `<path id="fl" d="${FLOR}"/>` + Array.from({ length: 4 }, (_, i) => `<g id="f${i}" transform="rotate(${q(u(0, 72))}) scale(${f1(0.55 + i * 0.18)})" fill="${i % 2 ? '#ffe4ee' : '#f6c6da'}"><use href="#fl"/></g>`).join('')

const ganchos = (t: Arbol, xs: number[], y0: number, y1: number) => xs.map(x => t.ganchos.filter(p => p[1] > y0 && p[1] < y1).reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m), [9999, 0] as P))
const FAROLES = [...ganchos(IZQ, [140, 200, 250], 600, 720).map(p => ({ p, arbol: 0 })), ...ganchos(DER, [1214, 1282, 1350, 1440], 440, 680).map(p => ({ p, arbol: 1 }))].map(f => ({
  ...f,
  cuerda: q(f.arbol ? u(30, 64) : u(16, 34)),
  s: f1(u(0.85, 1.05)),
  dur: f1(u(5, 7.5)),
  d: f1(u(0, 6)),
  pulso: f1(u(1.6, 2.6)),
  onda: Array.from({ length: 6 }, (_, k) => {
    const w = q(14 - k * 1.6 + u(-3, 3))
    return `M${q(f.p[0] - w + u(-4, 4))} ${q(800 + k * 13 + u(-2, 2))}q${w}-2 ${w * 2} 0q${-w} 2 ${-w * 2} 0Z`.replace(/ -/g, '-')
  }).join(''),
}))
const ORDEN_LUZ = [1, 5, 3, 0, 6, 2, 4]

const ESTRELLAS = Array.from({ length: 42 }, (_, i) => ({ x: q(u(0, 1600)), y: q(u(10, 440)), r: f1(u(0.5, 1.4)), c: i % 3, d: f1(u(0, 9)) }))

const PETALO = 'M0 4.2C-3.6 2.6-4.4-2.2-1.6-4.6L0-3.4L1.6-4.6C4.4-2.2 3.6 2.6 0 4.2Z'
const PETALOS = Array.from({ length: 6 }, (_, i) => `<path id="p${i}" d="${PETALO}" transform="rotate(${q(i * 60 + u(0, 40))}) scale(${f1(u(0.7, 1.25))},${f1(u(0.75, 1.2))})" fill="${i % 3 ? '#e9a6c4' : '#ffd8e6'}"/>`).join('')
const petalos = (k: number, ancho: number, alto: number) => Array.from({ length: k }, () => `<use href="#p${Math.floor(r() * 6)}" x="${q(u(-ancho, ancho))}" y="${q(u(-alto, alto))}"/>`).join('')

const NC = 10
const CAIDAS = Array.from({ length: NC + 8 }, (_, i) => {
  const izq = i % 2 === 0
  const x = izq ? u(60, 470) : u(1180, 1560)
  const y = u(380, 520)
  const suelo = izq ? u(860, 960) : x > 1440 ? u(880, 960) : u(820, 980)
  return { x: q(x), y: q(y), dx: q(u(60, 220) * (i >= NC ? 1.8 : 1)), dy: q(suelo - y), dur: f1(u(11, 17)), d: f1(u(0, 17)), sub: [0].map(() => ({ html: petalos(4, 80, 70), dur: f1(u(2.2, 3.6)), d: f1(u(0, 3)) })) }
})

const ORILLA_I: P[] = [[908, 636], [950, 650], [1030, 676], [1110, 712], [1144, 760], [1152, 830], [1138, 910], [1120, 1010]]
const ORILLA_D: P[] = [[1470, 1010], [1456, 920], [1462, 850], [1446, 794], [1400, 744], [1300, 700], [1150, 666], [1010, 644], [944, 634]]
const RIO = `${suave([...ORILLA_I, ...ORILLA_D], true)}`
const RIO_EJE: P[] = [[928, 636], [1010, 654], [1150, 692], [1250, 734], [1300, 794], [1306, 874], [1296, 1060]]

const largoDe = (pts: P[]) => pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]))
const KF_RIO = (() => {
  const l = largoDe(RIO_EJE)
  const tot = l.reduce((a, b) => a + b, 0)
  return RIO_EJE.map((p, i) => {
    const pc = (100 * l.slice(0, i).reduce((a, b) => a + b, 0)) / tot
    const e = 0.35 + 0.65 * Math.pow(i / (RIO_EJE.length - 1), 1.3)
    return `${f1(pc)}%{transform:translate(${q(p[0])}px,${q(p[1])}px) scale(${e.toFixed(2)});opacity:${i === 0 ? 0 : 1}}`
  }).join('')
})()
const BALSAS = Array.from({ length: 9 }, () => {
  const k = q(u(4, 9))
  return { html: Array.from({ length: k }, () => `<use href="#p${Math.floor(r() * 6)}" transform="translate(${q(u(-26, 26))} ${q(u(-5, 5))}) scale(${f1(u(0.9, 1.4))},${f1(u(0.5, 0.75))})"/>`).join(''), dx: q(u(-60, 60)), d: f1(u(0, 40)) }
})

const BRILLOS = Array.from({ length: 11 }, () => {
  const t = u(0.05, 0.95)
  const i = Math.min(RIO_EJE.length - 2, Math.floor(t * (RIO_EJE.length - 1)))
  const [a, b] = [RIO_EJE[i]!, RIO_EJE[i + 1]!]
  const f = t * (RIO_EJE.length - 1) - i
  const ancho = 30 + 180 * t
  const x = a[0] + (b[0] - a[0]) * f + u(-0.4, 0.4) * ancho
  const y = a[1] + (b[1] - a[1]) * f
  const w = q(u(10, 34) * (0.5 + t))
  return { d: `M${q(x - w)} ${q(y)}q${w} ${f1(-u(1, 2.4))} ${w * 2} 0q${-w} ${f1(u(0.6, 1.4))} ${-w * 2} 0Z`.replace(/ -/g, '-'), dur: f1(u(4, 7)), d2: f1(u(0, 5)) }
})

const CRESTA_LEJ: P[] = Array.from({ length: 18 }, (_, i) => [-40 + i * 100 + u(-20, 20), 566 - 22 * Math.sin(i * 0.7 + 1) - u(0, 18)])
const CRESTA_MED: P[] = Array.from({ length: 15 }, (_, i) => [-40 + i * 120 + u(-25, 25), 604 - 14 * Math.sin(i * 0.9 + 2.3) - u(0, 12)])
const enLinea = (pts: P[], x: number) => {
  for (let i = 1; i < pts.length; i++)
    if (x <= pts[i]![0]) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
    }
  return pts[pts.length - 1]![1]
}
const LOMA_LEJ = `${suave(CRESTA_LEJ, false)}V700H-40Z`
const ARBOLEDA = (() => {
  let d = ''
  for (let x = u(-20, 20); x < 1640; x += u(26, 80)) {
    const rx = u(12, 30)
    d += mancha(x, enLinea(CRESTA_MED, x) - rx * 0.3 + u(2, 8), rx, rx * u(0.45, 0.7), 6)
  }
  return d
})()
const LOMA_MED = `${suave(CRESTA_MED, false)}V700H-40Z`

const ORILLA_LEJ: P[] = [[-40, 646], [200, 640], [420, 650], [640, 642], [860, 640], [1100, 646], [1340, 650], [1640, 642]]
const SUELO = `${suave(ORILLA_LEJ, false)}V1000H-40Z`

const CEREZOS_LEJ = [[176, 0.8], [436, 1], [540, 0.7], [660, 0.86], [790, 0.62], [1200, 0.66], [1280, 0.52]].map(([x, s]) => {
  const y = enLinea(ORILLA_LEJ, x!) + u(4, 10)
  const h = 58 * s!
  const tronco = rama([[x! + u(-2, 2), y], [x!, y - h * 0.3], [x! + u(-4, 4), y - h * 0.55]], 6 * s!, 2.5 * s!, 6)
  const copa = Array.from({ length: 3 }, (_, j) => feston(x! + (j - 1) * 14 * s! + u(-4, 4), y - h * (0.62 + (j === 1 ? 0.1 : 0) + u(0, 0.08)), u(13, 19) * s!, u(9, 12) * s!)).join('')
  return { tronco, copa }
})

const PUENTE = (() => {
  const deck = (t: number, dy: number): P => bz([1104, 772 + dy], [1276, 652 + dy], [1438, 764 + dy], t)
  const postes = Array.from({ length: 13 }, (_, i) => {
    const t = 0.03 + (i / 12) * 0.94 + (i % 3 === 1 ? 0.006 : 0)
    const [a, b] = [deck(t, -1), deck(t, -32)]
    return `M${f1(a[0] - 1.6)} ${f1(a[1])}L${f1(b[0] - 1.6)} ${f1(b[1])}h3.2L${f1(a[0] + 1.6)} ${f1(a[1])}Z`
  }).join('')
  const pilas = [0.2, 0.4, 0.6, 0.8].map(t => {
    const p = deck(t, 10)
    const fondo = 790 - Math.abs(t - 0.5) * 10
    return `M${q(p[0] - 5)} ${q(p[1])}h10V${q(fondo)}h-10Z`
  }).join('')
  const banda = (d0: number, d1: number) => {
    const A = Array.from({ length: 17 }, (_, i) => deck(i / 16, d0))
    const B = Array.from({ length: 17 }, (_, i) => deck(1 - i / 16, d1))
    return trazo([...A, ...B])
  }
  const giboshi = [0.02, 0.98].map(t => {
    const p = deck(t, 0)
    return `M${q(p[0] - 4.5)} ${q(p[1])}V${q(p[1] - 38)}Q${q(p[0] - 6)} ${q(p[1] - 46)} ${q(p[0])} ${q(p[1] - 54)}Q${q(p[0] + 6)} ${q(p[1] - 46)} ${q(p[0] + 4.5)} ${q(p[1] - 38)}V${q(p[1])}Z`
  }).join('')
  return { postes, pilas, tablero: banda(0, 13), canto: banda(9, 13), baranda: banda(-36, -31), media: banda(-19, -16.5), giboshi }
})()

const FAROL_CUERPO = 'M-8 4C-17 7-17 37-8 40H8C17 37 17 7 8 4Z'
const FAROL_COSTILLAS = 'M-13 11Q0 13 13 11M-15 18Q0 20 15 18M-15 26Q0 28 15 26M-13 33Q0 35 13 33'
const FAROL_TAPAS = 'M-7 0h14v5h-14ZM-7 39h14v5h-14ZM-1 44h2v7h-2Z'

const TORO: P = [372, 884]
const MANTOS = [[170, 936, 230, 38], [430, 958, 170, 26], [30, 980, 140, 28], [660, 880, 150, 20], [860, 830, 90, 14], [700, 760, 120, 12], [1550, 952, 120, 26], [1520, 1004, 170, 28], [380, 700, 150, 12]].map(([x, y, rx, ry]) => mancha(x!, y!, rx!, ry!, 9, 0.32)).join('')
const SUELTOS = Array.from({ length: 46 }, () => {
  const izq = r() < 0.82
  const x = izq ? u(0, 1000) : u(1460, 1640)
  const y = izq ? u(700, 1000) : u(900, 1000)
  const e = 0.5 + ((y - 700) / 300) * 0.7
  return `<use href="#p${Math.floor(r() * 6)}" transform="translate(${q(x)} ${q(y)}) scale(${f1(e * u(0.8, 1.2))},${f1(e * u(0.35, 0.55))})"/>`
}).join('')
const SENDERO = suave([[420, 1010], [580, 930], [760, 858], [940, 806], [1076, 782], [1104, 778], [1126, 786], [1024, 820], [940, 870], [900, 940], [890, 1010]])
const ROCAS_P = [[1154, 812, 22, 12], [1130, 880, 32, 18], [1164, 846, 15, 9], [1112, 948, 30, 16], [1458, 832, 22, 13], [1470, 882, 28, 15], [944, 646, 14, 6], [1146, 744, 16, 9]]
const ROCAS = ROCAS_P.map(([x, y, rx, ry]) => mancha(x!, y!, rx!, ry!, 7, 0.2)).join('')
const ROCAS_LUZ = ROCAS_P.map(([x, y, rx, ry]) => mancha(x! - rx! * 0.12, y! - ry! * 0.32, rx! * 0.72, ry! * 0.5, 6, 0.2)).join('')
// Cada subtrazo cierra con Z y el punto vuelve a su inicio: los M siguientes pueden ir relativos.
const relativo = (d: string) => {
  let p: P | null = null
  return d.replace(/M(-?[\d.]+) ?(-?[\d.]+)/g, (m, a: string, b: string) => {
    const r = p ? `m${+(+a - p[0]).toFixed(1)} ${+(+b - p[1]).toFixed(1)}` : m
    p = [+a, +b]
    return r
  }).replace(/ -/g, '-')
}

const HIERBA = [[0, 1000, 640], [1452, 1000, 200]].map(([x0, y0, ancho]) => {
  let d = ''
  for (let x = x0!; x < x0! + ancho!; x += u(6, 18)) {
    const h = q(u(6, 20))
    const l = q(u(-5, 5))
    d += `M${q(x)} ${y0}q${q(l * 0.4)}-${q(h * 0.6)} ${l}-${h}q${q(-l * 0.1)} ${q(h * 0.5)} ${q(2.4 - l * 0.4)} ${h}Z`.replace(/ -/g, '-')
  }
  return d
}).join('')

const MARES = [mancha(-12, -8, 15, 11, 7), mancha(10, -14, 9, 7, 6), mancha(4, 10, 13, 8, 7), mancha(-16, 14, 6, 5, 6)].join('')
function jiron(cx: number, cy: number, w: number, h: number) {
  const n = 9
  const arriba = Array.from({ length: n + 1 }, (_, i): P => [cx - w / 2 + (w * i) / n, cy - h * Math.pow(Math.sin((Math.PI * i) / n), 0.7) * u(0.5, 1.3)])
  const abajo = Array.from({ length: n - 1 }, (_, i): P => [cx + w / 2 - (w * (i + 1)) / n, cy + h * 0.35 * Math.sin((Math.PI * (i + 1)) / n) * u(0.4, 1.2)])
  return suave([...arriba, ...abajo])
}
const NUBES = [[330, 446, 380, 16], [170, 330, 260, 11], [620, 380, 320, 13], [1240, 250, 320, 14], [1000, 300, 240, 10]].map(([x, y, w, h]) => jiron(x!, y!, w!, h!))
const CRESTA_MONTE: P[] = [[-40, 512], [80, 498], [200, 504], [300, 496], [380, 486], [440, 474], [520, 460], [640, 480], [760, 512], [880, 506], [1000, 494], [1100, 478], [1200, 462], [1290, 448], [1350, 452], [1440, 476], [1540, 500], [1640, 516]].map(([x, y]) => [x! + u(-8, 8), y! + u(-6, 6)])
const MONTE = `${suave(CRESTA_MONTE, false)}V700H-40Z`
const PAGODA = (() => {
  const [x, y] = [300, enLinea(CRESTA_MED, 300) + 6]
  let d = ''
  let base = y
  for (let i = 0; i < 5; i++) {
    const w = 30 - i * 4.4
    const cuerpo = w * 0.62
    d += `M${f1(x - cuerpo / 2)} ${f1(base)}v-8h${f1(cuerpo)}v8Z`
    base -= 8
    const [L, R] = [f1(x - w / 2), f1(x + w / 2)]
    d += `M${f1(L - 3)} ${f1(base - 4)}Q${f1(L + 2)} ${f1(base)} ${f1(L + 6)} ${f1(base)}H${f1(R - 6)}Q${f1(R - 2)} ${f1(base)} ${f1(R + 3)} ${f1(base - 4)}Q${f1(x + w * 0.25)} ${f1(base - 5)} ${x} ${f1(base - 8)}Q${f1(x - w * 0.25)} ${f1(base - 5)} ${f1(L - 3)} ${f1(base - 4)}Z`
    base -= 6
  }
  return d + `M${f1(x - 1.2)} ${f1(base)}v-22h2.4v22Z`
})()
const LUCES = Array.from({ length: 34 }, () => {
  const x = r() < 0.7 ? u(150, 440) : u(1180, 1290)
  return { x: q(x), y: q(enLinea(ORILLA_LEJ, x) - u(4, 16)), w: f1(u(1.4, 3)), o: f1(u(0.35, 0.95)), d: f1(u(0, 6)), tw: r() < 0.25 }
})
const BRUMAS = [[600, 640, 1100, 20], [1100, 690, 800, 16], [300, 760, 700, 22]].map(([x, y, w, h]) => jiron(x!, y!, w!, h!))

const RAFAGAS = [0, 1, 2, 3].map(() => Array.from({ length: 13 }, () => `<use href="#p${Math.floor(r() * 6)}" transform="translate(${q(u(-70, 70))} ${q(u(-40, 40))}) scale(${f1(u(1.3, 2))})"/>`).join(''))
const ESQUINA = esquina('ind', 136)
const K_VIENTO = 2.6

const { r: r2 } = azar(3302)
const v = (a: number, b: number) => a + r2() * (b - a)
const disco = (k: number, rx: number, ry: number) =>
  Array.from({ length: k }, () => {
    const [a, d] = [v(0, Math.PI * 2), Math.sqrt(r2())]
    return `<use href="#p${Math.floor(r2() * 6)}" x="${q(Math.cos(a) * rx * d)}" y="${q(Math.sin(a) * ry * d)}"/>`
  }).join('')
const SOLTADA_DEFS = `<defs><g id="ns">${disco(18, 54, 38)}</g><linearGradient id="nw" x1="1" x2=".44"><stop offset="0" stop-color="#ffc48e" stop-opacity=".28"/><stop offset="1" stop-color="#ffc48e" stop-opacity="0"/></linearGradient></defs>`
const SOLTADA = [[1290, 580, -40, 250, 0, 0.9, 0], [1360, 556, -64, 292, 70, 1, 0.08], [1440, 600, -84, 262, 140, 1.05, 0.04], [1540, 662, -128, 220, 210, 1, 0.16], [1236, 624, -22, 236, 280, 0.8, 0.12], [1490, 566, -150, 314, 330, 1.1, 0.22], [1400, 500, -110, 350, 250, -0.95, 0.3]]
const BALSA_EV = [[1250, 852, 20, 0.9], [1318, 866, -6, 1], [1392, 884, -30, 0.95], [1290, 838, 6, 0.85]]

const BARCA = (() => {
  const [C, S, K] = [Math.cos(0.7), Math.sin(0.7), 0.5]
  const pr = (x: number, y: number, z: number): P => [x * C - y * S, (x * S + y * C) * K - z]
  const xs = Array.from({ length: 13 }, (_, i) => -72 + i * 12)
  const h = (x: number) => 20 * Math.sqrt(Math.max(0, 1 - ((x + 10) / 82) ** 2))
  const zg = (x: number) => 9 + Math.max(0, x - 20) ** 2 * 0.004 + Math.max(0, -x - 45) ** 2 * 0.006
  const trazo = (pts: P[]) => `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}Z`.replace(/ -/g, '-')
  const linea = (lado: number, f: number, z: (x: number) => number) => xs.map(x => pr(x, lado * h(x) * f, z(x)))
  const cerca = linea(1, 1, zg)
  const lejos = linea(-1, 1, zg)
  const agua = linea(1, 0.84, () => 0)
  const banco = (x: number) => trazo([pr(x - 3, -h(x) * 0.95, zg(x) - 2), pr(x + 3, -h(x) * 0.95, zg(x) - 2), pr(x + 3, h(x) * 0.95, zg(x) - 2), pr(x - 3, h(x) * 0.95, zg(x) - 2)])
  const [pa, pb] = [pr(-50, 0, 0), pr(48, 0, 0)]
  const poste = ([x, y]: P) => `M${f1(x - 1.2)} ${f1(y - 2)}V${f1(y - 64)}h2.4V${f1(y - 2)}Z`
  const ta: P = [pa[0], pa[1] - 62]
  const tb: P = [pb[0], pb[1] - 62]
  const tc: P = [(ta[0] + tb[0]) / 2, (ta[1] + tb[1]) / 2 + 22]
  const centro = bz(ta, tc, tb, 0.5)
  const lent = (x: number, y: number, w: number) => `M${f1(x - w)} ${f1(y)}q${f1(w)}-1.6 ${f1(w * 2)} 0q${f1(-w)} 1.3 ${f1(-w * 2)} 0Z`.replace(/ -/g, '-')
  const faroles: string[] = []
  let reflejo = ''
  ;[0.14, 0.32, 0.5, 0.68, 0.86].forEach((t, i) => {
    const [x, y] = bz(ta, tc, tb, t)
    const fondo = pa[1] + (pb[1] - pa[1]) * t
    faroles.push(`<path d="M${f1(x - 0.4)} ${f1(y)}h.8v4h-.8Z" fill="#1a0e0c"/><g transform="translate(${f1(x)} ${f1(y + 3)}) scale(${i % 2 ? 0.3 : 0.34})"><path d="${FAROL_CUERPO}" fill="url(#lu)"/><path d="${FAROL_TAPAS}" fill="#170c12"/></g>`)
    const yr = 2 * fondo - y - 8
    for (let yy = fondo + 7; yy < yr + 20; yy += v(2.6, 3.6)) reflejo += lent(x + v(-2, 2), yy, (1.6 + 4.4 * Math.exp(-(((yy - yr) / 16) ** 2))) * v(0.6, 1.25))
  })
  const estela = [[52, 1, 6], [30, 1, 8], [6, 1, 9], [44, -1, 5], [18, -1, 7]].map(([x, l, w]) => lent(...pr(x!, l! * (h(x!) * 0.84 + 4), 0), w!)).join('')
  return {
    reflejo: `<path d="${trazo([...agua, ...linea(1, 1, x => -zg(x) * 1.2).reverse()])}" fill="url(#brf)"/><path d="${relativo(reflejo)}" fill="url(#brl)"/><path d="${relativo(estela)}" fill="#d9c4f0" opacity=".22"/>`,
    casco: `<path d="${trazo([...cerca, ...[...lejos].reverse()])}" fill="#22120d"/><path d="${trazo([...linea(-1, 1, zg), ...linea(-1, 0.7, () => 3).reverse()])}" fill="#7a4630"/><path d="${banco(-28) + banco(16)}" fill="#5e3622"/><path d="${trazo([...cerca, ...[...agua].reverse()])}" fill="url(#bca)"/><path d="${trazo([...linea(1, 1, x => zg(x) + 1.8), ...linea(1, 1, zg).reverse()])}" fill="#a86c42"/><path d="${trazo([...linea(-1, 1, x => zg(x) + 1.6), ...linea(-1, 1, zg).reverse()])}" fill="#6e4028"/>`,
    luz: `<circle cx="${f1(centro[0])}" cy="${f1(centro[1] + 6)}" r="80" fill="url(#ha)"/><path d="${poste(pa) + poste(pb)}" fill="#2a1810"/><path d="M${f1(ta[0])} ${f1(ta[1])}Q${f1(tc[0])} ${f1(tc[1])} ${f1(tb[0])} ${f1(tb[1])}" stroke="#1a0e0c" stroke-width=".8" fill="none"/>${faroles.join('')}`,
  }
})()


const KU = 3.2
const KUA = 2.3

type Suelta = { atras?: string; frente?: string; css: string; fin: number; tapa?: boolean }
type EscenaK = {
  reposo: P; chat: number; dur: number; tarea: ReturnType<typeof recorrido>; css: string; mano: string; pasos?: string; suelto?: string; estaciones: P[]; salida: number; carga: string; polvo: string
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
const kfs = (tabla: number[][], decl: (v: number[]) => string) => tabla.map(r => `${r[0]}%{${decl(r.slice(1))}}`).join('')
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
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp" style="--x:${-6 - i * 5}px;animation-delay:${retrasoEvento(s, ahoraMs)(0.42 + i * 0.06)}" rx="${7 + i * 2}" ry="${4 + i}" fill="${k.polvo}"/></g>`).join('')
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
    const globo = !s.espera ? '' : k.chat < 0
      ? `<g transform="translate(-6 -6)"><path d="M0 0h7v3H5v1H4V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>`
      : `<g transform="translate(16 -6)"><path d="M0 0h7v3H3v1H2V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>`
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(k.reposo, `${escalaK(KU, sombra())}${evento(escalaK(KU, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }

  if (!enTarea(s) && k.quieto && !(devuelve && suelta?.tapa)) principal = k.quieto + principal

  const ayudantes = k.estaciones.map((est, i) => {
    const fuera: P = [k.salida, est[1]]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, est, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? paseo(`kas${i}`, est, fuera, s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    const hacia = Math.sign(est[0] - k.salida)
    if (p?.vivo) {
      reglas.push(p.css)
      return figura(sale ? fuera : est, `${escalaK(KUA, sombra())}${evento(escalaK(KUA, sprite({ anda: p.restante, mira: sale ? -hacia : hacia }) + (entra ? k.carga : '')), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const retraso = enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)
    reglas.push(`.ka${i} [class^=kh]{animation-delay:${retraso}}`)
    const cuerpo = `<g class="khq"><use href="#k1"/></g><g class="khm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g class="kho"><use href="#ko" x="1"/></g><g class="khb"><path d="M4.5-2.8h8l-1 2.8h-6z" fill="#5e4232"/><path class="khp" d="M5-3.6h7v1H5z" fill="#f3b5cd"/></g>`
    return `<g class="ka${i}" transform="translate(${est[0]} ${est[1]})${volteado(est) ? 'scale(-1 1)' : ''}"><g class="kh" style="animation-delay:${retraso}">${evento(escalaK(KUA, sombra() + cuerpo), true)}</g>${punado(est)}</g>`
  }).map((h, i) => [k.estaciones[i]![1], h] as const).sort((a, b) => a[0] - b[0]).map(([, h]) => h).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)

  return principal + ayudantes
}
const PRADO = 794
const FAROL_K: P = [300, PRADO]
const CUBO_K: P = [252, PRADO]
const BARRIDO = [306, 288, 270, 252]
const D_TAREA = 15
const TAREA = recorrido('kt', [[0, ...FAROL_K, -1], [0.04, ...FAROL_K, -1], [0.08, ...CUBO_K, -1], [0.12, ...CUBO_K, 1], [0.2, BARRIDO[0]!, PRADO, 1], [0.23, BARRIDO[0]!, PRADO, -1], [0.29, BARRIDO[1]!, PRADO, -1], [0.33, BARRIDO[1]!, PRADO, -1], [0.39, BARRIDO[2]!, PRADO, -1], [0.43, BARRIDO[2]!, PRADO, -1], [0.49, ...CUBO_K, -1], [0.59, ...CUBO_K, 1], [0.66, ...FAROL_K, 1], [0.7, ...FAROL_K, -1], [1, ...FAROL_K, -1]], D_TAREA)
const montonEn = (x: number, op: number, e: number) => `transform:translate(${x - 42}px,${PRADO + 1}px) scale(${e});opacity:${op}`
const ESCOBA_APOYADA = '<path d="M233 795l-3-13" stroke="#3a2a1a" stroke-width="1"/><path d="M230 783l-5-38" stroke="#8a6a3e" stroke-width="2" stroke-linecap="round"/><path d="M228 797l2-15h4l4 15z" fill="#a8864e"/>'
const CUBO_SVG = `<ellipse cx="214" cy="797" rx="17" ry="2.6" fill="#07030699"/><path d="M201 775h26l-2 21h-22z" fill="#4a3226"/><path d="M202 781h24M203 790h22" stroke="#2a1a12" stroke-width="1.4"/><path d="M200 773h28v3h-28z" fill="#5e4232"/><path d="M204 773c3-3 7-4 10-2c3-2 7-1 10 2z" fill="#e9a6c4"/>`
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
  estaciones: [[302, 758], [270, 748], [288, 708]],
  salida: -60,
  carga: '<path d="M4.5-2.8h8l-1 2.8h-6z" fill="#5e4232"/><path d="M5-3.6h7v1H5z" fill="#f3b5cd"/>',
  polvo: '#e9a6c4',
}
// Ciclo del ayudante: vuelca sus pétalos en el cubo, retrocede, recoge con el balde los pétalos caídos y vuelve.
const D_AYUDA = 6
const BOCA_CUBO: P = [214, 773]
const volteado = (est: P) => est[0] > BOCA_CUBO[0]
const FAENA = recorrido('kh', [[0, 0, 0, 0], [0.32, 0, 0, -2], [0.42, -4, 0, -2], [0.57, -4, 0, 0], [0.67, 0, 0, 0], [1, 0, 0, 0]], D_AYUDA)
// La matriz de cada ayudante lleva la recta hasta el cubo; la parábola y el giro de los pétalos son comunes.
const punado = (est: P) => {
  const f = (v: number) => String(+(v / 86).toFixed(3)).replace(/^(-?)0\./, '$1.')
  return `<g transform="matrix(${f(Math.abs(BOCA_CUBO[0] - est[0]) - 4)} ${f(BOCA_CUBO[1] - est[1] + 30)} 0 .7 4 -30)"><g class="khx" opacity="0"><g class="khy"><use href="#p1"/><use href="#p3" x="5" y="-3"/><use href="#p0" x="-4" y="3"/></g></g></g>`
}
const CSS_AYUDA =
  FAENA.css +
  `.khb{transform-origin:8.5px -1.5px;animation:khb ${D_AYUDA}s linear infinite}@keyframes khb{0%,8%,18%,42%,53%,100%{transform:none}11%{transform:rotate(-18deg)}14%{transform:translate(1px,-1px)rotate(75deg)}45%,49%{transform:translate(-8px,9.6px)rotate(-25deg)}}` +
  `.khp{animation:khp ${D_AYUDA}s infinite}@keyframes khp{0%,13.9%{opacity:1}14%,48.9%{opacity:0}49%,100%{opacity:1}}` +
  `.khx{animation:khx ${D_AYUDA}s linear infinite}@keyframes khx{0%,13.9%{opacity:0}14%{opacity:1;transform:none}26%{opacity:1;transform:translateX(86px)}27%,100%{opacity:0;transform:translateX(86px)}}` +
  `.khy{animation:khy ${D_AYUDA}s linear infinite}@keyframes khy{0%,14%,27.1%,100%{transform:none}17%{transform:translateY(-30px)rotate(40deg)}20%{transform:translateY(-40px)rotate(80deg)}23%{transform:translateY(-30px)rotate(120deg)}26%,27%{transform:rotate(160deg)}}`

export function cerezos(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const reloj = relojFase(s, ahoraMs)
  const fase = (...a: Parameters<typeof reloj>) => reloj(...a).replace(/-?\d*\.\d+/g, v => String(+(+v).toFixed(2)).replace(/^(-?)0\./, '$1.'))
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
  const calma = sosiego(s, ahoraMs, reglas, [[0, 0.35]])

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)

  const fl = unionItems(NE, c, cA, c !== cA)
  if (fl.total > fl.desde) reglas.push(fl.sale ? pasoC('xbo', 'opacity:1') : pasoC('xbi', 'opacity:0'))
  const flores = (a: number, atras: boolean) => {
    const capas = ETAPAS.slice(0, fl.total).map(et => {
      const e = et[a]!
      return (
        (atras
          ? e.atras && `<path d="${e.atras}" fill="url(#fa)"/>`
          : e.sombra && `<path d="${e.sombra}" fill="#5a2249"/><path d="${e.luz}" fill="url(#fb${a})"/>${e.brillo && `<path d="${e.brillo}" fill="#f1c6d8" opacity=".38"/>`}${e.flores}`) || ''
      )
    })
    const cambian = capas.slice(fl.desde).join('')
    return capas.slice(0, fl.desde).join('') + (cambian && `<g class="${fl.sale ? 'xbo' : 'xbi'}"${fl.sale ? ' opacity="0"' : ''}>${cambian}</g>`)
  }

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
      const luz = conLuz(i, `<g class="pu" style="${fase(f.pulso * 2, 2, f.d, 2)}"><circle cy="${L + 22}" r="130" fill="url(#ha)"/><path d="${FAROL_CUERPO}" transform="translate(0 ${L})" fill="url(#lu)"/><path d="${FAROL_COSTILLAS}" transform="translate(0 ${L})" stroke="#a8432a" stroke-opacity=".5" fill="none"/></g>`)
      const rojo = ev === 'rayo' ? `<g class="rr" style="animation-delay:${retraso(0.05 * i)}"><circle cy="${L + 22}" r="80" fill="url(#hr)"/><path d="${FAROL_CUERPO}" transform="translate(0 ${L})" fill="#e0283c"/></g>` : ''
      return `<g class="sw${sacude}" style="transform-origin:${q(hx)}px ${q(hy)}px;${ev === 'rayo' ? `animation-delay:${retraso(0.04 * i)}` : fase(f.dur * 2, 2, f.d, 2)}"><g transform="translate(${q(hx)} ${q(hy)}) scale(${f.s})"><path d="M0 0V${L}" stroke="#140a10" stroke-width="1.4"/><path d="${FAROL_CUERPO}" transform="translate(0 ${L})" fill="#3b2131"/><path d="${FAROL_COSTILLAS}" transform="translate(0 ${L})" stroke="#24121d" fill="none"/>${luz}${rojo}<path d="${FAROL_TAPAS}" transform="translate(0 ${L})" fill="#170c12"/></g></g>`
    }).join(''),
  )
  const charcos = FAROLES.map((f, i) => (f.arbol === 0 ? conLuz(i, `<ellipse cx="${q(f.p[0])}" cy="${q(Math.min(960, 820 + f.p[0] * 0.3))}" rx="150" ry="34" fill="url(#charco)"/>`) : '')).join('')
  const reflejos = FAROLES.map((f, i) => {
    const x = f.p[0]
    if (f.arbol === 0 || x < 1110 || x > 1420) return ''
    return conLuz(i, `<path class="dl dw" d="${f.onda}" style="${fase(5, K_VIENTO, i, 2)}"/>`)
  }).join('')

  const opAlfombra = (v: number) => (0.15 + 0.85 * v).toFixed(3)
  if (c !== cA) reglas.push(pasoC('xg', `opacity:${opAlfombra(cA)}`))

  const vc = (v: number) => 0.12 + 0.88 * v
  const cp = unionItems(NC, vc(c), vc(cA), c !== cA)
  if (cp.total > cp.desde) reglas.push(cp.sale ? pasoC('xpo', 'opacity:1') : pasoC('xpi', 'opacity:0'))
  const caida = (k: (typeof CAIDAS)[number]) =>
    `<g transform="translate(${k.x} ${k.y})"><g class="pc" style="--dx:${k.dx}px;--dy:${k.dy}px;${fase(k.dur, K_VIENTO, k.d)}">${k.sub.map(b => `<g class="pf" style="${fase(b.dur * 2, K_VIENTO, b.d, 2)}">${b.html}</g>`).join('')}</g></g>`
  const caidasNuevas = CAIDAS.slice(cp.desde, cp.total).map(caida).join('')
  const caidas = CAIDAS.slice(0, cp.desde).map(caida).join('') + (caidasNuevas && (cp.sale ? `<g class="xpo" opacity="0">${caidasNuevas}</g>` : `<g class="xpi">${caidasNuevas}</g>`))
  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const rafaga = extras ? `<g class="xe" opacity="${w1}">${CAIDAS.slice(NC).map(caida).join('')}</g>` : ''

  const bs = unionItems(BALSAS.length, vc(c), vc(cA), c !== cA)
  if (bs.total > bs.desde) reglas.push(bs.sale ? pasoC('xro', 'opacity:1') : pasoC('xri', 'opacity:0'))
  const balsas = BALSAS.slice(0, bs.total)
    .map((b, i) => {
      const html = `<g class="bl" style="${fase(40, K_VIENTO, b.d)}"><g transform="translate(${b.dx * 0.3} 0)">${b.html}</g></g>`
      return i < bs.desde ? html : bs.sale ? `<g class="xro" opacity="0">${html}</g>` : `<g class="xri">${html}</g>`
    })
    .join('')

  const estrellas = ESTRELLAS.map((e, i) => `<circle${i % 2 ? ' class="eq"' : ` class="e" style="${fase([5, 7, 9][e.c]!, 1, e.d)}"`} cx="${e.x}" cy="${e.y}" r="${e.r}"/>`).join('')
  const brillos = BRILLOS.map(b => `<path class="ag" d="${b.d}" style="${fase(b.dur * 2, K_VIENTO, b.d2, 2)}"/>`).join('')

  const arbolHtml = (a: number, base: P, dur: number) => {
    const t = ARBOLES[a]!
    return `<g class="sa" style="transform-origin:${base[0]}px ${base[1]}px;${fase(dur * 2, K_VIENTO, a * 3, 2)}">
${flores(a, true)}<use href="#t${a}" fill="#1a0d16"/><g clip-path="url(#ct${a})"><use href="#t${a}" fill="#4b3047"/><use href="#t${a}" fill="#1a0d16" transform="translate(${a ? -5 : 5} 4)" filter="url(#sb)"/></g>
<path d="${t.yemas.join('')}" stroke="#b44f7f" stroke-width="3.2" stroke-linecap="round" fill="none"/>${flores(a, false)}${faroles[a]}</g>`
  }

  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))
  // Tests: la cámara de fuego del tōrō brilla verde si pasan o parpadea en rojo si fallan.
  const cPrueba = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : ''
  if (cPrueba) reglas.push(`.tz{opacity:0;animation:tz 2.4s ease-in-out 1 both}@keyframes tz{${ev === 'aprueba' ? '0%{opacity:0}14%,24%{opacity:1}38%{opacity:.25}50%,58%{opacity:.9}80%,100%{opacity:0}' : '0%{opacity:0}7%,13%{opacity:1}21%{opacity:.1}29%,35%{opacity:1}43%{opacity:.1}51%,60%{opacity:1}82%,100%{opacity:0}'}}`)
  const prueba = cPrueba && `<defs><radialGradient id="tzg"><stop offset="0" stop-color="${cPrueba}" stop-opacity=".75"/><stop offset=".3" stop-color="${cPrueba}" stop-opacity=".26"/><stop offset="1" stop-color="${cPrueba}" stop-opacity="0"/></radialGradient></defs><g class="tz" style="animation-delay:${retraso()}"><circle cy="-124" r="70" fill="url(#tzg)"/><path d="M-9-134H5V-114H-9Z" fill="${cPrueba}"/><path d="M-4-117C-6-122-2-127-2-130C0-126 3-122 1-117Z" fill="#fff" opacity=".7"/></g>`
  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(0-124)', 125, `<ellipse cy="126" rx="96" ry="12" fill="url(#leg)"/><path d="M-9-10H5V10H-9Z" fill="${AMBAR}"/><path d="M-4 7C-6 2-2-3-2-6C0-2 3 2 1 7Z" fill="#fff0cc"/>`)
  const toro =`<g transform="translate(${TORO[0]} ${TORO[1]}) scale(1.2)">
<path d="M-40 2C-30-4 34-4 46 2C40 8-32 9-40 2Z" fill="#070407" opacity=".75"/>
<path d="M-30 2L-26-16H22L26 2ZM-9-20L-8-88H6L7-20ZM-11-50h24v6h-24ZM-20-88L-26-102H20L16-88ZM-16-106V-142H12V-106Z" fill="#2c2532"/>
<path d="M26 2L22-16H32L36 0ZM7-20L6-88H11L12-22ZM13-50h4v6h-4ZM16-88L20-102H30L24-90ZM12-106V-142H20V-108Z" fill="#17121b"/>
<path d="M-26-16L-22-20H28L32-16ZM-26-102L-22-106H32L30-102ZM-11-50L-9-53H13L13-50Z" fill="#4a4253"/>
<path d="M-40-132H40L36-127H-36Z" fill="#100c13"/>
<path d="M-44-138C-30-142-14-152-2-170C10-152 26-142 44-138C48-137 52-140 54-144C54-136 48-132 40-132H-40C-48-132-54-136-54-144C-52-140-48-137-44-138Z" fill="#302937"/>
<path d="M-44-138C-30-142-14-152-2-170C-8-156-16-146-26-138Z" fill="#4c4456"/><path d="M-30-142C-22-146-14-152-8-160C-12-150-18-144-22-140Z" fill="#33402c" opacity=".7"/>
<path d="M-7-170h14v3h-14ZM-6-170C-10-176-4-186 0-190C4-186 10-176 6-170Z" fill="#3a3342"/>
<path d="M-9-134H5V-114H-9Z" fill="#0b080d"/>
<g class="xt" opacity="${w1}"><circle cy="-124" r="56" fill="url(#tibia)"/><path d="M-9-134H5V-114H-9Z" fill="#ffc678"/><path d="M-4-117C-6-122-2-127-2-130C0-126 3-122 1-117Z" fill="#fff2cf"/></g>${prueba}${llamada}</g>`

  const ret = `style="animation-delay:${retraso()}"`
  const remolino = (x: number, y: number) =>
    `<g transform="translate(${x} ${y})"><g class="rm" ${ret}><g class="rg" ${ret}><g class="rs" ${ret}>${Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * Math.PI * 2
      const rad = 8 + (i % 4) * 9
      return `<use href="#p${i % 6}" transform="translate(${q(Math.cos(a) * rad)} ${q(Math.sin(a) * rad * 0.45)}) rotate(${i * 47}) scale(1.4)"/>`
    }).join('')}</g></g></g></g>`
  const linterna = (x: number, y: number, dx: number, dy: number, desfase: number) =>
    `<g transform="translate(${x} ${y})"><g class="cl" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${retraso(desfase)}"><g class="cw" style="animation-delay:${retraso(desfase)}"><circle r="90" fill="url(#ha)"/><path d="M-15-21C-5-24 5-24 15-21L12 19C4 21-4 21-12 19Z" fill="url(#lu)"/><path d="M-12 19C-4 21 4 21 12 19L11 22C4 23.5-4 23.5-11 22Z" fill="#7a2a18"/><path d="M-3 22Q0 27 3 22Z" fill="#fff0c4"/></g></g></g>`
  const vendaval = [0, 1, 2, 3].map(j => {
    const y0 = 380 + j * 70
    const pts: P[] = [[300 + j * 50, y0], [520, y0 - 70 + j * 10], [820, y0 + 30 - j * 20], [1120, y0 - 60 + j * 12], [1460, y0 + 10], [1760, y0 - 40]]
    const l = largoDe(pts)
    const tot = l.reduce((a, b) => a + b, 0)
    const kf = pts.map((p, i) => `${f1((100 * l.slice(0, i).reduce((a, b) => a + b, 0)) / tot)}%{transform:translate(${p[0]}px,${p[1]}px) rotate(${i * 140}deg);opacity:${i === 0 ? 0 : 1}}`).join('')
    return { kf: `@keyframes vd${j}{${kf}}`, html: `<g class="vd vd${j}" style="animation-delay:${retraso(j * 0.12)}">${RAFAGAS[j]}</g>` }
  })

  const soltada =
    ev === 'compacta'
      ? `${SOLTADA_DEFS}<g style="--k:${retraso()}"><rect class="nw" width="1600" height="1000" fill="url(#nw)"/>${SOLTADA.map(([x, y, dx, dy, g, e, d]) => `<g transform="translate(${x} ${y})"><g class="nk" style="--dx:${dx}px;--dy:${dy}px;--d:${d}"><use href="#ns" transform="rotate(${g}) scale(${e})"/></g></g>`).join('')}</g>`
      : ''
  const balsaEv = ev === 'compacta' ? `<g style="--k:${retraso()}">${BALSA_EV.map(([x, y, dx, e]) => `<g transform="translate(${x} ${y}) scale(${e})"><g class="nr" style="--dx:${dx}px"><use href="#ns" transform="scale(1.1 .48)"/></g></g>`).join('')}</g>` : ''
  const barca =
    ev === 'envio'
      ? `<defs><linearGradient id="bca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e3322"/><stop offset="1" stop-color="#1c0e0a"/></linearGradient><linearGradient id="brl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc07a" stop-opacity=".7"/><stop offset=".55" stop-color="#ffa86a" stop-opacity=".45"/><stop offset="1" stop-color="#ff986a" stop-opacity=".05"/></linearGradient><linearGradient id="brf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c060a" stop-opacity=".6"/><stop offset="1" stop-color="#0c060a" stop-opacity="0"/></linearGradient></defs><g class="ba" ${ret}>${BARCA.reflejo}${BARCA.casco}<g class="bf" ${ret}>${BARCA.luz}</g></g>`
      : ''
  if (ev === 'compacta')
    reglas.push(
      '.nw{opacity:0;animation:nw 3s ease-out var(--k) 1 both}@keyframes nw{0%{opacity:0}22%{opacity:1}60%{opacity:.7}100%{opacity:0}}',
      '.nk{opacity:0;animation:nk calc(3s - var(--d)*1s) ease-in-out calc(var(--k) + var(--d)*1s) 1 both}@keyframes nk{0%{opacity:0;transform:translate(0,0) scale(.5)}10%{opacity:1}30%{transform:translate(calc(var(--dx)*.4),calc(var(--dy)*.3)) scale(1.05) rotate(-10deg)}52%{opacity:1;transform:translate(var(--dx),var(--dy)) scale(.9,.45) rotate(3deg)}70%,100%{opacity:0;transform:translate(var(--dx),calc(var(--dy) + 30px)) scale(.9,.4) rotate(3deg)}}',
      '.nr{opacity:0;animation:nr 3s linear var(--k) 1 both}@keyframes nr{0%,36%{opacity:0;transform:translate(0,0) scale(.8)}54%{opacity:1}80%{opacity:.9}97%,100%{opacity:0;transform:translate(var(--dx),90px) scale(1.3)}}',
    )
  if (ev === 'envio')
    reglas.push(
      '.ba{opacity:0;animation:ba 3s linear 1 both}@keyframes ba{0%{opacity:0;transform:translate(1250px,814px) scale(1.02)}20%{opacity:1}80%{opacity:1}97%,100%{opacity:0;transform:translate(1320px,878px) scale(1.22)}}',
      '.bf{animation:bf 3s ease-in-out 1 both}@keyframes bf{0%,100%{opacity:.85}30%{opacity:1}55%{opacity:.8}80%{opacity:1}}',
    )

  const evento =
    ev === 'fugaz'
      ? remolino(250, 820)
      : ev === 'cometa'
        ? linterna(300, 720, 40, -480, 0) + linterna(1290, 690, -30, -520, 0.25) + linterna(190, 760, 60, -520, 0.45) + linterna(1210, 716, 20, -560, 0.65) + linterna(1440, 770, -50, -540, 0.8)
        : ev === 'rayo'
          ? `<rect class="ro" ${ret} width="1600" height="1000" fill="url(#rw)"/>${vendaval.map(v => v.html).join('')}`
          : soltada
  if (ev === 'rayo') reglas.push(vendaval.map(v => v.kf).join(''))

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="234" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="234" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const indicador = `<g class="ind">
<path d="M30 118h11v400H30ZM211 118h11v400h-11Z" fill="#24140f"/><path d="M30 118h4v400h-4ZM211 118h4v400h-4Z" fill="#3a2419"/>
<rect x="8" y="28" width="236" height="102" rx="2" fill="url(#tabla)"/>
<path d="M16 79C90 77 170 81 236 78" stroke="#1c0f0c" stroke-opacity=".45" stroke-width="1.4" fill="none"/><path d="M18 46C80 43 170 49 234 45M18 112C90 115 160 109 234 113" stroke="#1c0f0c" stroke-opacity=".22" stroke-width="1.1" fill="none"/>
<path d="M-12 30C12 26 30 16 40 4H212C222 16 240 26 264 30C240 33 12 33-12 30Z" fill="#241218"/><path d="M40 4H212C218 10 224 15 230 19H22C28 15 34 10 40 4Z" fill="#3c2230"/>
<path d="${FLOR}" transform="translate(28 58) scale(1.5)" fill="#f29abd"/><circle cx="28" cy="58" r="1.8" fill="#7a2a50"/>
<g transform="translate(28 92) scale(.5)"><path d="${FAROL_CUERPO}" fill="#ff9a55"/><path d="${FAROL_TAPAS}" fill="#170c12"/></g>
<text x="46" y="63" class="et">${etq.contexto}</text>${valor(66, s.contexto, s.contextoTxt, 0, fundeC)}
<text x="46" y="114" class="et">${etq.limite}</text>${valor(117, s.limite, s.limiteTxt, 1, fundeL)}
</g>`

  const clawd = s.clawd ? CUBO_SVG + escenaClawd(s, ahoraMs, ev, reglas, CLAWD_FAROL) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="650" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#070712"/><stop offset=".4" stop-color="#141026"/><stop offset=".72" stop-color="#2a1a3c"/><stop offset="1" stop-color="#4d2648"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#d9c8f2" stop-opacity=".42"/><stop offset=".18" stop-color="#b9a2e0" stop-opacity=".2"/><stop offset=".5" stop-color="#8a6cb8" stop-opacity=".07"/><stop offset="1" stop-color="#8a6cb8" stop-opacity="0"/></radialGradient>
<radialGradient id="lunag" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#fffaf0"/><stop offset=".72" stop-color="#f1e8f2"/><stop offset="1" stop-color="#d4c6dc"/></radialGradient>
<linearGradient id="nube" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f78ad"/><stop offset=".6" stop-color="#4a3763"/><stop offset="1" stop-color="#2a1d3c"/></linearGradient>
<linearGradient id="monte" x1="0" y1="420" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3c2e57"/><stop offset="1" stop-color="#4a3058"/></linearGradient>
<radialGradient id="pueblo"><stop offset="0" stop-color="#ff9e62" stop-opacity=".22"/><stop offset="1" stop-color="#ff9e62" stop-opacity="0"/></radialGradient>
<filter id="nb" x="-.2" y="-1" width="1.4" height="3"><feGaussianBlur stdDeviation="4"/></filter><filter id="bm" x="-.2" y="-2" width="1.4" height="5"><feGaussianBlur stdDeviation="9"/></filter><filter id="bk" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.4"/></filter>
<linearGradient id="lej" x1="0" y1="540" x2="0" y2="660" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3e2443"/><stop offset="1" stop-color="#4a2a48"/></linearGradient>
<linearGradient id="med" x1="0" y1="570" x2="0" y2="660" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a1830"/><stop offset="1" stop-color="#341d36"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55304f" stop-opacity="0"/><stop offset=".6" stop-color="#55304f" stop-opacity=".55"/><stop offset="1" stop-color="#55304f" stop-opacity="0"/></linearGradient>
<linearGradient id="suelo" x1="0" y1="640" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#22142a"/><stop offset=".3" stop-color="#170d1b"/><stop offset="1" stop-color="#0b060c"/></linearGradient>
<linearGradient id="agua" x1="0" y1="630" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4e3558"/><stop offset=".3" stop-color="#2a1f40"/><stop offset="1" stop-color="#120e24"/></linearGradient>
<linearGradient id="fa" x1="0" y1="260" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9a4f7e"/><stop offset="1" stop-color="#4a1c40"/></linearGradient>
${[0, 1].map(a => `<linearGradient id="fb${a}" x1="${a ? 1000 : 300}" y1="${a ? 300 : 420}" x2="${a ? 1640 : 120}" y2="${a ? 720 : 100}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f0bcd3"/><stop offset=".45" stop-color="#c47596"/><stop offset="1" stop-color="#7a3262"/></linearGradient>`).join('')}
<radialGradient id="lu" cx=".45" cy=".45" r=".65"><stop offset="0" stop-color="#fff0c4"/><stop offset=".45" stop-color="#ffab5c"/><stop offset="1" stop-color="#c24a2c"/></radialGradient>
<radialGradient id="ha"><stop offset="0" stop-color="#ffb06a" stop-opacity=".45"/><stop offset=".3" stop-color="#ff9a6a" stop-opacity=".16"/><stop offset="1" stop-color="#ff8a7a" stop-opacity="0"/></radialGradient>
<linearGradient id="senda" x1="0" y1="780" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2c2033"/><stop offset="1" stop-color="#1a1220"/></linearGradient>
<radialGradient id="charco"><stop offset="0" stop-color="#ff9a5c" stop-opacity=".2"/><stop offset=".5" stop-color="#ff8a5c" stop-opacity=".07"/><stop offset="1" stop-color="#ff8a5c" stop-opacity="0"/></radialGradient>
<radialGradient id="tibia"><stop offset="0" stop-color="#ffbe6a" stop-opacity=".55"/><stop offset="1" stop-color="#ffbe6a" stop-opacity="0"/></radialGradient>
<radialGradient id="hr"><stop offset="0" stop-color="#ff3048" stop-opacity=".7"/><stop offset="1" stop-color="#ff3048" stop-opacity="0"/></radialGradient>
<linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb06a" stop-opacity=".6"/><stop offset="1" stop-color="#ffb06a" stop-opacity="0"/></linearGradient>
<radialGradient id="rw" cx=".5" cy=".45" r=".75"><stop offset=".3" stop-color="#5a0d1c" stop-opacity="0"/><stop offset="1" stop-color="#7a1426"/></radialGradient>
<linearGradient id="piedra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e3546"/><stop offset=".45" stop-color="#241d2a"/><stop offset="1" stop-color="#120d15"/></linearGradient><linearGradient id="mata" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33243a"/><stop offset="1" stop-color="#1a111c"/></linearGradient>
<linearGradient id="tabla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f312a"/><stop offset="1" stop-color="#33201c"/></linearGradient>
<filter id="sb" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="4"/></filter><filter id="sm" x="-.1" y="-.2" width="1.2" height="1.4"><feGaussianBlur stdDeviation="6"/></filter>
<clipPath id="rio"><path d="${RIO}"/></clipPath>
<g id="pt"><path d="${PUENTE.pilas}" fill="#2e1014"/><path d="${PUENTE.tablero}" fill="#7a2624"/><path d="${PUENTE.canto}" fill="#4a1618"/><path d="${PUENTE.postes}" fill="#6a2020"/><path d="${PUENTE.media}" fill="#6a2020"/><path d="${PUENTE.baranda}" fill="#9c3a30"/><path d="${PUENTE.giboshi}" fill="#8a302a"/></g>
${ARBOLES.map((t, i) => `<path id="t${i}" d="${t.madera.join('')}"/><clipPath id="ct${i}"><use href="#t${i}"/></clipPath>`).join('')}
${FLORES_V}${PETALOS}
</defs><style>
.e{fill:#fff;animation:tw 0s ease-in-out infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:.9}}.eq{fill:#fff;opacity:.4}
.sa{animation:sa 0s ease-in-out infinite alternate}@keyframes sa{from{transform:rotate(-.4deg)}to{transform:rotate(.5deg)}}
.sw{animation:sw 0s ease-in-out infinite alternate}@keyframes sw{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg)}}
.sw.sx{animation:sx 2.4s ease-in-out 1}@keyframes sx{0%,100%{transform:rotate(0)}20%{transform:rotate(16deg)}45%{transform:rotate(-7deg)}70%{transform:rotate(9deg)}}
.pu{animation:pu 0s ease-in-out infinite alternate}@keyframes pu{from{opacity:.82}to{opacity:1}}
.pc{animation:pc 0s linear infinite}@keyframes pc{0%{opacity:0;transform:translate(0,0)}12%{opacity:1}84%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.pf{transform-box:fill-box;transform-origin:50% 50%;animation:pf 0s ease-in-out infinite alternate}@keyframes pf{from{transform:translateX(-14px) rotate(-18deg)}to{transform:translateX(14px) rotate(18deg)}}
.bl{opacity:0;animation:bl 0s linear infinite}@keyframes bl{${KF_RIO}96%{opacity:1}100%{opacity:0}}
.ag{fill:#d9c4f0;animation:ag 0s ease-in-out infinite alternate}@keyframes ag{from{opacity:.05;transform:translateX(-8px)}to{opacity:.32;transform:translateX(8px)}}
.rm{animation:rm 2.4s cubic-bezier(.3,.2,.5,1) 1 forwards}@keyframes rm{from{transform:translate(0,0)}to{transform:translate(110px,-300px)}}
.rg{animation:rg 2.4s linear 1 forwards}@keyframes rg{from{transform:rotate(0)}to{transform:rotate(560deg)}}
.rs{opacity:0;animation:rs 2.4s ease-out 1 forwards}@keyframes rs{0%{opacity:0;transform:scale(.4)}15%{opacity:.9}65%{opacity:.75}100%{opacity:0;transform:scale(2)}}
.cl{opacity:0;animation:cl 2s cubic-bezier(.35,.1,.6,1) 1 forwards}@keyframes cl{0%{opacity:0;transform:translate(0,0) scale(1)}14%{opacity:1}70%{opacity:.95}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.45)}}
.cw{animation:cw 2s ease-in-out 1 forwards}@keyframes cw{0%,50%,100%{transform:rotate(0)}25%{transform:rotate(5deg)}75%{transform:rotate(-5deg)}}
.vd{opacity:0;animation-duration:2.3s;animation-timing-function:cubic-bezier(.35,.15,.65,.9);animation-iteration-count:1;animation-fill-mode:forwards}${[0, 1, 2, 3].map(j => `.vd${j}{animation-name:vd${j}}`).join('')}
.ro{opacity:0;animation:ro 2.4s 1}@keyframes ro{0%{opacity:0}15%{opacity:.45}60%{opacity:.22}100%{opacity:0}}
.rr{opacity:0;animation:rr 2.4s linear 1}@keyframes rr{0%{opacity:0}8%{opacity:.95}16%{opacity:.2}26%{opacity:.9}38%{opacity:.3}50%{opacity:.85}75%{opacity:.5}100%{opacity:0}}
.nu{animation:nu 0s ease-in-out infinite alternate}@keyframes nu{from{transform:translateX(-40px)}to{transform:translateX(40px)}}
.bz{animation:bz 0s ease-in-out infinite alternate}@keyframes bz{from{transform:translateX(-70px)}to{transform:translateX(70px)}}
.lt{animation:lt 0s ease-in-out infinite alternate}@keyframes lt{from{opacity:.25}to{opacity:.95}}
.dl{fill:#efe4ff;animation:dl 0s ease-in-out infinite alternate}@keyframes dl{from{opacity:.1}to{opacity:.6}}.dl.dw{fill:#ffb877}
.et{font:600 13px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.5px;fill:#ecc8d8}.va{font:700 23px 'Segoe UI',system-ui,sans-serif;fill:#fff1f6;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}
<circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="420" fill="url(#halo)"/><g transform="translate(${LUNA[0]} ${LUNA[1]})"><circle r="38" fill="url(#lunag)"/><path d="${MARES}" fill="#a497ae" opacity=".22" filter="url(#bk)"/></g>
<g class="nu" style="${fase(90, 1, 0, 2)}"><g filter="url(#nb)" fill="url(#nube)" opacity=".75">${NUBES.map(d => `<path d="${d}"/>`).join('')}</g></g>
<path d="${MONTE}" fill="url(#monte)"/><rect y="440" width="1600" height="200" fill="url(#bruma)"/>
<path d="${LOMA_LEJ}" fill="url(#lej)"/><rect y="560" width="1600" height="110" fill="url(#bruma)"/>
<path d="${ARBOLEDA}" fill="#2c1931"/><path d="${LOMA_MED}" fill="url(#med)"/><path d="${PAGODA}" fill="#26182e"/>
<ellipse cx="300" cy="632" rx="240" ry="42" fill="url(#pueblo)"/>${LUCES.map(l => `<rect${l.tw ? ` class="lt" style="${fase(6, 1, l.d, 2)}"` : ''} x="${l.x}" y="${l.y}" width="${l.w}" height="1.6" fill="#ffcf8a" opacity="${l.o}"/>`).join('')}
<path d="${SUELO}" fill="url(#suelo)"/>
<g fill="#12090f"><path d="${CEREZOS_LEJ.map(a => a.tronco).join('')}"/></g><g class="xg" opacity="${opAlfombra(c)}"><path d="${CEREZOS_LEJ.map(a => a.copa).join('')}" fill="url(#fa)"/></g>
<path d="${RIO}" fill="url(#agua)"/><g clip-path="url(#rio)"><use href="#pt" transform="matrix(1 0 0 -.6 0 1240)" opacity=".26"/>${brillos}${reflejos}${balsas}${balsaEv}</g>
<use href="#pt"/>${barca}
<g class="bz" style="${fase(70, K_VIENTO, 0, 2)}"><g filter="url(#bm)" fill="#a688bd" opacity=".16">${BRUMAS.map(d => `<path d="${d}"/>`).join('')}</g></g>
<path d="${SENDERO}" fill="url(#senda)"/><path d="${ROCAS}" fill="#130d16"/><path d="${ROCAS_LUZ}" fill="#3a3142"/>${charcos}
<g class="xg" opacity="${opAlfombra(c)}"><path d="${MANTOS}" fill="#7a3264" opacity=".5" filter="url(#sm)"/>${SUELTOS}</g>
<path d="${relativo(HIERBA)}" fill="#0a050a"/>
${clawd}${toro}
${arbolHtml(0, BASE_I, 9)}${arbolHtml(1, BASE_D, 11)}
${calma(0, caidas + rafaga)}${evento}
${indicador}
</svg>`
}
