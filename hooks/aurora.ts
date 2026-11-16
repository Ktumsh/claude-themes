import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, type Estado } from './comun.ts'

const { r, n } = azar(79)

type P = [number, number]
const lim = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (t: number) => {
  const x = lim(t)
  return x * x * (3 - 2 * x)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const e0 = (v: number) => Math.round(v).toString()
const e1 = (v: number) => (Math.round(v * 10) / 10).toString()
const bz = (t: number, a: number, b: number, c: number, d: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d

function cresta(pts: P[]) {
  const seg = (i: number): [P, P, P, P] => {
    const p0 = pts[Math.max(0, i - 1)]!
    const p1 = pts[i]!
    const p2 = pts[i + 1]!
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!
    return [p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]
  }
  let d = `M${pts[0]!.join(' ')}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [, c1, c2, p2] = seg(i)
    d += `C${e1(c1[0])} ${e1(c1[1])} ${e1(c2[0])} ${e1(c2[1])} ${p2.join(' ')}`
  }
  const yAt = (x: number) => {
    let i = pts.findIndex((_, k) => k < pts.length - 1 && x <= pts[k + 1]![0])
    if (i < 0) i = pts.length - 2
    const [a, b, c, e] = seg(i)
    let lo = 0
    let hi = 1
    for (let k = 0; k < 30; k++) {
      const t = (lo + hi) / 2
      if (bz(t, a[0], b[0], c[0], e[0]) < x) lo = t
      else hi = t
    }
    return bz((lo + hi) / 2, a[1], b[1], c[1], e[1])
  }
  return { d, yAt, cierre: `${d}V1000H${pts[0]![0]}Z` }
}

const ESTRELLAS = Array.from({ length: 34 }, (_, i) => ({ x: n(0, 1600), y: n(0, 600) * (0.35 + 0.65 * r()) + 0, r: n(0.5, 1.7), c: i % 3, i, d: n(0, 9) }))

const LEJOS = cresta([[-20, 640], [60, 590], [170, 540], [260, 528], [350, 552], [470, 596], [620, 624], [800, 632], [980, 618], [1140, 606], [1300, 616], [1440, 592], [1530, 584], [1620, 596]])
const MEDIO = cresta([[-20, 712], [160, 700], [360, 690], [560, 706], [760, 726], [960, 716], [1100, 690], [1240, 676], [1380, 684], [1520, 704], [1620, 706]])
const CERCA = cresta([[-20, 792], [140, 780], [300, 786], [460, 806], [620, 820], [780, 818], [920, 800], [1040, 782], [1140, 768], [1260, 764], [1360, 766], [1460, 776], [1560, 770], [1620, 764]])

function laderas(h: ReturnType<typeof cresta>, escala: number) {
  const pts: P[] = []
  for (let x = -20; x <= 1620; x += 5) pts.push([x, h.yAt(x)])
  const ex = [0]
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1]![1], pts[i]![1], pts[i + 1]![1]]
    if ((b - a) * (c - b) < 0 && i - ex[ex.length - 1]! > 8) ex.push(i)
  }
  ex.push(pts.length - 1)
  let luz = ''
  let sombra = ''
  for (let k = 0; k < ex.length - 1; k++) {
    const [i0, i1] = [ex[k]!, ex[k + 1]!]
    const dy = pts[i1]![1] - pts[i0]![1]
    if (Math.abs(dy) < 10 || i1 - i0 < 10) continue
    const xm = (pts[i0]![0] + pts[i1]![0]) / 2
    const alto = Math.min(80, (Math.abs(dy) * 0.9 + 10) * escala)
    const paso = Math.max(3, Math.round((i1 - i0) / 14))
    const ida: P[] = []
    for (let i = i0; i < i1; i += paso) ida.push(pts[i]!)
    ida.push(pts[i1]!)
    const vuelta = ida.map(([x, y], j): P => [x, y + alto * Math.abs(Math.sin((Math.PI * j) / (ida.length - 1))) ** 0.9]).reverse()
    const d = `M${ida.map(p => `${e0(p[0])} ${e0(p[1])}`).join('L')}L${vuelta.map(p => `${e0(p[0])} ${e0(p[1])}`).join('L')}Z`
    if ((dy > 0) === (xm < 800)) luz += d
    else sombra += d
  }
  return { luz, sombra }
}
const SOMBRAS = [laderas(LEJOS, 2.4), laderas(MEDIO, 1.9), { ...laderas(CERCA, 1.1), luz: '' }]

const DERIVAS = Array.from({ length: 4 }, () => {
  const x = n(-40, 1500)
  const y = n(830, 985)
  const w = n(140, 360)
  return `<path d="M${e0(x)} ${e0(y)}q${e0(w / 2)} ${e0(-n(6, 14))} ${e0(w)} 0q${e0(-w / 2)} ${e0(n(3, 6))} ${e0(-w)} 0Z" fill="#c4e6f5" fill-opacity="${n(0.07, 0.12)}"/>`
}).join('')

const MONTICULOS = ([[1098, 790, 56, 10], [1300, 802, 96, 12], [1432, 790, 44, 8], [1200, 812, 64, 9], [1010, 808, 70, 9], [1500, 818, 80, 10]] as const)
  .map(([x, y, rx, ry]) => `<path d="M${x - rx} ${y}C${x - rx * 0.5} ${y - ry * 1.7} ${x + rx * 0.5} ${y - ry * 1.7} ${x + rx} ${y}C${x + rx * 0.5} ${e1(y + ry * 0.6)} ${x - rx * 0.5} ${e1(y + ry * 0.6)} ${x - rx} ${y}Z" fill="#6c9dba" fill-opacity=".38"/><path d="M${x} ${e1(y - ry * 1.25)}C${e1(x + rx * 0.45)} ${e1(y - ry * 1.15)} ${e1(x + rx * 0.85)} ${e1(y - ry * 0.5)} ${x + rx} ${y}C${e1(x + rx * 0.5)} ${e1(y + ry * 0.6)} ${e1(x + rx * 0.2)} ${e1(y + ry * 0.4)} ${x} ${y}Z" fill="#0f3550" fill-opacity=".26"/>`)
  .join('')

const HUELLAS = Array.from({ length: 10 }, (_, i) => {
  const t = i / 9
  const sc = 0.7 + 0.9 * t
  const x = 1329 - 110 * t - 20 * Math.sin(t * 3) + (i % 2 ? 5 : -5) * sc
  const y = 796 + 112 * t ** 1.1
  return `<ellipse cx="${e0(x)}" cy="${e0(y)}" rx="${e1(3.6 * sc)}" ry="${e1(1.9 * sc)}" transform="rotate(${i % 2 ? 12 : -8} ${e0(x)} ${e0(y)})"/>`
}).join('')

function abeto(x: number, y: number, h: number) {
  const nT = lim(Math.round(h / 40), 4, 6)
  const wMax = h * n(0.4, 0.5)
  const yb = Array.from({ length: nT }, (_, j) => -h * 0.96 + h * 0.86 * ((j + 1) / nT) + n(-2, 2))
  const lado = (sg: number) => {
    const w = yb.map((_, j) => (sg * wMax * (0.3 + 0.7 * ((j + 1) / nT) ** 0.95) * n(0.9, 1.1)) / 2)
    const seg: [P, P][] = [[[w[0]! * 0.15, lerp(-h, yb[0]!, 0.5)], [w[0]!, yb[0]!]]]
    for (let j = 0; j < nT - 1; j++) {
      const tip = seg[seg.length - 1]![1]
      const alto = yb[j]! - (yb[j - 1] ?? -h)
      const notch: P = [w[j]! * 0.24, yb[j]! - alto * 0.22]
      seg.push([[(tip[0] + notch[0]) / 2, tip[1] + 2.5], notch])
      const sig: P = [w[j + 1]!, yb[j + 1]!]
      seg.push([[lerp(notch[0], sig[0], 0.75), notch[1] + (sig[1] - notch[1]) * 0.12], sig])
    }
    return seg
  }
  const q = (c: P, p: P) => `Q${e0(c[0])} ${e0(c[1])} ${e0(p[0])} ${e0(p[1])}`
  const L = lado(-1)
  const R = lado(1)
  const tb = Math.max(2.5, h * 0.018)
  const yU = yb[nT - 1]!
  let d = `M0 ${e0(-h)}${L.map(([c, p]) => q(c, p)).join('')}L${e1(-tb)} ${e0(yU)}V0H${e1(tb)}V${e0(yU)}L${R[R.length - 1]![1].map(e0).join(' ')}`
  for (let i = R.length - 1; i >= 0; i--) d += q(R[i]![0], i === 0 ? [0, -h] : R[i - 1]![1])
  let rim = ''
  if (h >= 150) {
    for (let i = 0; i < L.length; i += 2) {
      const ini: P = i === 0 ? [0, -h] : L[i - 1]![1]
      const [c, p] = L[i]!
      const t = 0.4
      const a: P = [(1 - t) ** 2 * ini[0] + 2 * (1 - t) * t * c[0] + t * t * p[0], (1 - t) ** 2 * ini[1] + 2 * (1 - t) * t * c[1] + t * t * p[1]]
      rim += `M${e0(a[0])} ${e0(a[1])}${q([lerp(c[0], p[0], t), lerp(c[1], p[1], t)], p)}`
    }
  }
  const rx = h * 0.26 + 8
  return `<g transform="translate(${e0(x)} ${e0(y)}) rotate(${e1(n(-1.6, 1.6))})"><ellipse cy="2" rx="${e0(rx)}" ry="${e0(h * 0.035 + 3)}" fill="#46779a" fill-opacity=".85"/><path d="${d}Z" fill="#04121a"/>${rim ? `<path d="${rim}" fill="none" stroke="#8cc3da" stroke-opacity=".32" stroke-width="1.3" stroke-linecap="round"/>` : ''}</g>`
}

const PRIMEROS: [number, number, number][] = [
  [84, 826, 238], [152, 834, 170], [38, 820, 124], [226, 824, 96],
  [356, 830, 170], [414, 835, 116], [312, 819, 82],
  [1100, 790, 130], [1140, 784, 92],
]
const DELANTE: [number, number, number][] = [
  [1436, 802, 150], [1478, 884, 262], [1544, 902, 318], [1586, 850, 188],
]
const enRama = (xs: number[], base: typeof MEDIO, hs: number[]) => xs.map((x, i) => abeto(x, base.yAt(x) + 3, hs[i]!)).join('')
const ARBOLES_LEJOS = enRama([232, 254, 1340, 1444], LEJOS, [22, 28, 20, 24])
const ARBOLES_MEDIO = enRama([140, 172, 560, 590, 1490, 1530], MEDIO, [44, 56, 40, 50, 52, 62])
const ordenados = [...PRIMEROS, ...DELANTE].sort((a, b) => a[1] - b[1]).map(([x, y, h]) => ({ y, svg: abeto(x, y, h) }))
const ARBOLES = ordenados.map(a => a.svg).join('')

const TRONCOS = [0, 1, 2, 3]
  .map(i => `<rect x="1180" y="${776 + i * 11}" width="200" height="11.4" rx="5.7" fill="${i % 2 ? '#43302a' : '#4d372e'}" stroke="#221510" stroke-width=".9"/>`)
  .join('')

const CABANA = `${TRONCOS}
<rect x="1180" y="776" width="200" height="44" rx="5" fill="#0a2a3a" fill-opacity=".22"/>
<rect x="1316" y="789" width="26" height="33" fill="#2c1b15" stroke="#160d09" stroke-width="1.2"/><path d="M1329 790V822M1322 790V822M1336 790V822" stroke="#160d09" stroke-opacity=".6" stroke-width="1"/><circle cx="1337" cy="806" r="1.6" fill="#b98a4a"/>
<rect x="1222" y="786" width="44" height="31" rx="1.5" fill="#2b1a12" stroke="#160d09" stroke-width="1"/><rect x="1226" y="790" width="36" height="23" fill="#0b1b22"/>
<g transform="translate(0 -8)"><rect x="1316" y="722" width="26" height="42" fill="#3a3b46"/><path d="M1316 732H1342M1316 742H1342M1316 752H1342M1324 722V732M1334 732V742M1322 742V752M1332 752V762" stroke="#1d1e26" stroke-width="1.2" fill="none"/><path d="M1316 722V764" stroke="#5a6070" stroke-opacity=".5" stroke-width="1.4"/>
<path d="M1170 778L1202 745H1358L1390 778Z" fill="#2a1b17"/>
<path d="M1160 781C1164 772 1186 756 1202 744H1358C1374 756 1396 772 1400 781C1394 788 1386 783 1378 787C1368 792 1360 785 1350 789C1338 793 1330 786 1318 790C1304 793 1296 786 1282 790C1268 794 1258 786 1244 790C1230 793 1222 786 1208 790C1194 793 1186 786 1176 788C1168 787 1164 785 1160 781Z" fill="url(#tn)"/>
<path d="M1166 783C1186 776 1196 760 1206 750M1394 783C1374 776 1364 760 1354 750" stroke="#fff" stroke-opacity=".28" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M1312 724C1314 715 1344 715 1346 724C1340 728 1334 725 1328 728C1322 727 1316 728 1312 724Z" fill="#e1f3f9"/></g>
<rect x="1219" y="815" width="50" height="5" rx="2.5" fill="#d3e9f1"/>
<path d="M1158 824C1180 813 1206 819 1236 817C1262 815 1290 821 1320 818C1346 816 1376 813 1404 822C1414 830 1394 840 1340 841C1290 843 1220 842 1180 838C1156 835 1148 829 1158 824Z" fill="#6c9db9"/>
<path d="M1158 824C1180 813 1206 819 1236 817C1262 815 1290 821 1320 818C1346 816 1376 813 1404 822" fill="none" stroke="#c4e5f3" stroke-opacity=".55" stroke-width="1.6"/>`

const ESQUINA = esquina('ind', 150)
const K_ONDA = 3
const CENTRO_CORONA: P = [330, 250]

const CORT = [
  { pos: (u: number): P => [70 + 1460 * u, 410 - 120 * Math.sin(Math.PI * u ** 0.75) ** 0.9 + 26 * Math.sin(u * 9 + 0.7)], N: 10, R: 180, H: 230, D: 11, ini: -1, ful: 0, hMin: 0.22, bMin: 0.55 },
  { pos: (u: number): P => [870 + 640 * u + 36 * Math.sin(u * 5.5), 410 + 58 * Math.sin(u * 6.6 + 0.6) - 20 * u], N: 6, R: 84, H: 330, D: 12.6, ini: 0.2, ful: 0.38, hMin: 0.45, bMin: 0.6 },
  { pos: (u: number): P => [60 + 640 * u + 40 * Math.sin(u * 6), 340 + 70 * Math.sin(u * 5.2 + 0.5)], N: 6, R: 84, H: 310, D: 13.8, ini: 0.5, ful: 0.66, hMin: 0.5, bMin: 0.6 },
  { pos: (u: number): P => [360 + 780 * u, 322 - 38 * Math.sin(Math.PI * u) + 34 * Math.sin(u * 5.4 + 0.4)], N: 6, R: 86, H: 250, D: 15.2, ini: 0.62, ful: 0.78, hMin: 0.5, bMin: 0.6 },
  { pos: (u: number): P => [740 + 660 * u + 56 * Math.sin(u * 7.5 + 1), 300 + 40 * Math.sin(u * 4.2 + 3) + 16 * u], N: 5, R: 76, H: 270, D: 10.4, ini: 0.74, ful: 0.88, hMin: 0.5, bMin: 0.6 },
]

const env = (u: number) => 0.04 + 0.96 * Math.sin(Math.PI * lim(u)) ** 1.1

const FADE = CORT.map(q => {
  const xs = Array.from({ length: 41 }, (_, i) => q.pos(i / 40)[0])
  const [xa, xb] = [Math.min(...xs), Math.max(...xs)]
  const w = Math.max(1, (xb - xa) * lim(170 / (xb - xa), 0, 0.45))
  return (x: number) => (lim((x - xa) / w) * lim((xb - x) / w)) ** 1.6
})

function tramo(q: (typeof CORT)[number], ua: number, ub: number) {
  let [a, b] = [q.pos(ua), q.pos(ub)]
  if (b[0] < a[0]) [a, b] = [b, a]
  const dx = Math.max(40, b[0] - a[0])
  const ang = lim((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, -75, 75)
  const [x0, y0] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const t = Math.tan((ang * Math.PI) / 180)
  const local = (u: number): P => {
    const [x, y] = q.pos(lim(u))
    return [x - x0, y - y0 - (x - x0) * t]
  }
  return { dx, local, c: [x0, y0] as P, t, ang, tr: `translate(${e0(x0)} ${e0(y0)}) skewY(${e1(ang)})` }
}

function suavizada(p: P[], hs = 1) {
  p = p.map(([x, y]): P => [x, y * hs])
  let d = `M${e0(p[1]![0])} ${e0(p[1]![1])}`
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1]!, p[i]!, p[i + 1]!, p[i + 2]!]
    d += `C${e0(p1[0] + (p2[0] - p0[0]) / 6)} ${e0(p1[1] + (p2[1] - p0[1]) / 6)} ${e0(p2[0] - (p3[0] - p1[0]) / 6)} ${e0(p2[1] - (p3[1] - p1[1]) / 6)} ${e0(p2[0])} ${e0(p2[1])}`
  }
  return d
}

const SEGMENTOS = CORT.map((q, k) => {
  const m = q.H / 250
  return Array.from({ length: q.N }, (_, j) => {
    const [ua, ub] = [j / q.N, (j + 1) / q.N]
    const { dx, local, c, tr } = tramo(q, ua, ub)
    const h = (ub - ua) / 5
    const pts = Array.from({ length: 8 }, (_, i) => local(ua + (i - 1) * h))
    const [xa, xb] = [pts[1]![0], pts[6]![0]]
    const baseEn = (X: number) => {
      let i = 1
      while (i < 5 && pts[i + 1]![0] < X) i++
      const [p1, p2] = [pts[i]!, pts[i + 1]!]
      return lerp(p1[1], p2[1], lim((X - p1[0]) / Math.max(1, p2[0] - p1[0])))
    }
    const cb: [number, number, number, number, number][] = []
    for (let i = 0; i < Math.round(q.R / q.N); i++) {
      const f = r()
      const w = n(6, 16)
      const X = xa + f * (xb - xa)
      const largo = (60 + 200 * r() ** 1.4) * m * (0.05 + 0.95 * Math.abs(Math.sin(Math.PI * lim(ua + f * (ub - ua)))) ** 1.1) * FADE[k]!(X + c[0])
      const yb = baseEn(X)
      cb.push([X, yb, largo, w, r() < 0.5 ? 0 : 1])
    }
    const [d, v, lo] = [j * 0.5 + n(-0.1, 0.1), j % 3 === 2 ? 'gt' : 'gv', n(0.6, 0.95)]
    const ms = Array.from({ length: 6 }, (_, i) => FADE[k]!(c[0] + lerp(xa, xb, i / 5)))
    const lg = Math.min(...ms) > 0.999 ? '' : `<linearGradient id="lg${k}_${j}" gradientUnits="userSpaceOnUse" x1="${e0(xa)}" y1="0" x2="${e0(xb)}" y2="0">${ms.map((m, i) => `<stop offset="${(i / 5).toFixed(1)}" stop-color="#d8fff0" stop-opacity="${m.toFixed(2)}"/>`).join('')}</linearGradient>`
    return { tr, c, d, v, lo, om: FADE[k]!(c[0]).toFixed(2), lg: lg ? `url(#lg${k}_${j})` : '#d8fff0', def: lg, ancho: dx, linea: suavizada(pts), pts, cb }
  })
})

const VELOS = CORT.map((q, k) => {
  const m = q.H / 250
  const nv = Math.ceil(q.N / 2)
  return Array.from({ length: nv }, (_, j) => {
    const [ua, ub] = [j / nv, (j + 1) / nv]
    const { dx, tr, c, t, ang } = tramo(q, ua, ub)
    const L = dx / 2 + 14
    const ts = [0, 1, 2, 3].map(i => (150 + 150 * r()) * m * env(ua + ((ub - ua) * i) / 3) * FADE[k]!(q.pos(ua + ((ub - ua) * i) / 3)[0]))
    const xs = [-L, -L, -L / 3, L / 3, L, L]
    const pt = (i: number, hs: number, mundo: boolean) => {
      const [x, y] = [xs[i]!, i === 0 || i === 5 ? 0 : -ts[i - 1]! * hs]
      return mundo ? `${e0(x + c[0])} ${e0(y + c[1] + x * t)}` : `${e0(x)} ${e0(y)}`
    }
    const d = (hs: number, mundo: boolean) => `M${[0, 1, 2, 3, 4, 5].map(i => pt(i, hs, mundo)).join('L')}Z`
    const om = [0, 1, 2, 3, 4, 5].reduce((a, i) => a + FADE[k]!(c[0] + lerp(-L, L, i / 5)), 0) / 6
    return { tr, d, om, alto: Math.max(...ts), tf: `translate(${e0(c[0])} ${e0(c[1])}) skewY(${e1(ang)})` }
  })
})

const EXTRAS = CORT.map((q, k) =>
  Array.from({ length: 3 }, () => {
    const u = n(0.08, 0.92)
    const [x, y] = q.pos(u)
    const w = n(3, 6)
    const largo = q.H * env(u) * n(0.9, 1.1) * FADE[k]!(x)
    return { x, y, w, largo, d: n(0, 12) }
  }),
)

const STOPS_VELO = [[0, '#b48cf5', 0], [0.3, '#b48cf5', 0.12], [0.6, '#5fe8b0', 0.3], [1, '#b8ffe0', 0.55]] as const
const OP_VELO = 0.8
const GRUPOS = [3, 2, 2, 2, 2]
const GR = CORT.map((_, k) => {
  const [sg, ex] = [SEGMENTOS[k]!, EXTRAS[k]!]
  const G = GRUPOS[k]!
  const grupos = Array.from({ length: G }, (_, g) => {
    const rs = sg.map((x, i) => ({ x, i })).filter(({ i }) => Math.floor((i * G) / sg.length) === g)
    const ox = rs.reduce((a, { x }) => a + x.c[0], 0) / rs.length
    const oy = rs.reduce((a, { x }) => a + x.c[1], 0) / rs.length
    return { rs, ox, oy, d: rs[0]!.x.d, ex: [] as (typeof ex)[number][] }
  })
  for (const x of ex) grupos.reduce((m, g) => (Math.abs(g.ox - x.x) < Math.abs(m.ox - x.x) ? g : m)).ex.push(x)
  return grupos
})
const LINEAS = SEGMENTOS.flat().map(x => x.def).join('')

const rayoC = (L: number, w: number, b: number) =>
  `M0 -3C${e0(L * 0.35)} ${e0(-w * 0.18 + b * 0.12)} ${e0(L * 0.7)} ${e0(-w * 0.4 + b * 0.5)} ${e0(L)} ${e0(-w / 2 + b)}L${e0(L)} ${e0(w / 2 + b)}C${e0(L * 0.7)} ${e0(w * 0.4 + b * 0.5)} ${e0(L * 0.35)} ${e0(w * 0.18 + b * 0.12)} 0 3Z`

const CORONA = Array.from({ length: 12 }, (_, i) => ({
  a: 38 + (i * 104) / 11 + n(-4, 4),
  d: rayoC(n(380, 560), n(55, 115), n(-40, 40)),
  v: i % 2 ? 'cv' : 'cr',
  t: n(0, 0.8),
}))

const BRILLOS = Array.from({ length: 5 }, (_, i) => `<circle class="${i < 2 ? 'e' : 'f'}" cx="${n(10, 1590)}" cy="${n(835, 990)}" r="${n(0.7, 1.3)}" style="animation-delay:-${n(0, 9)}s;animation-duration:${n(4, 8)}s"/>`).join('')

const ICE_O: P[] = [[13, 0], [249, 0], [262, 13], [262, 137], [249, 150], [13, 150], [0, 137], [0, 13]]
const ICE_I: P[] = [[20, 7], [242, 7], [255, 20], [255, 130], [242, 143], [20, 143], [7, 130], [7, 20]]
const CARAS: [string, number][] = [['#e4fff9', 0.36], ['#cfeee8', 0.22], ['#0a2530', 0.28], ['#06202a', 0.36], ['#06202a', 0.4], ['#0a2a33', 0.28], ['#cdeee8', 0.24], ['#e4fff9', 0.3]]
const pol = (ps: P[]) => ps.map(p => p.join(' ')).join('L')

function escarcha(x: number, y: number, ang: number, largo: number) {
  const a = (ang * Math.PI) / 180
  const pt = (px: number, py: number, rad: number, l: number): P => [px + Math.cos(rad) * l, py + Math.sin(rad) * l]
  let d = `M${e1(x)} ${e1(y)}L${pt(x, y, a, largo).map(e1).join(' ')}`
  for (const t of [0.2, 0.42, 0.64, 0.86]) {
    const b = pt(x, y, a, largo * t)
    const l = largo * 0.36 * (1 - t * 0.55)
    for (const s of [-1, 1]) d += `M${e1(b[0])} ${e1(b[1])}L${pt(b[0], b[1], a + s * 0.85, l).map(e1).join(' ')}`
  }
  return `<path d="${d}" fill="none" stroke="#eafffb" stroke-opacity=".62" stroke-width="1" stroke-linecap="round"/>`
}

const PUNTOS_HIELO = Array.from({ length: 28 }, () => `<circle cx="${n(12, 250)}" cy="${n(10, 140)}" r="${n(0.4, 1.1)}"/>`).join('')

const HIELO = `<path d="${'M' + pol(ICE_O)}Z" fill="#031017" fill-opacity=".38" transform="translate(0 5)"/>
<path d="${'M' + pol(ICE_I)}Z" fill="url(#hielo)"/>
<ellipse cx="131" cy="86" rx="118" ry="56" fill="url(#ihalo)"/>
<g fill="#eafffb" fill-opacity=".26">${PUNTOS_HIELO}</g>
<g clip-path="url(#hc)"><circle cx="249" cy="13" r="50" fill="url(#fog)"/><circle cx="13" cy="137" r="50" fill="url(#fog)"/><circle cx="14" cy="14" r="30" fill="url(#fog)"/></g>
${CARAS.map(([c, a], k) => `<path d="M${pol([ICE_O[k]!, ICE_O[(k + 1) % 8]!, ICE_I[(k + 1) % 8]!, ICE_I[k]!])}Z" fill="${c}" fill-opacity="${a}"/>`).join('')}
<path d="${'M' + pol(ICE_O)}Z" fill="none" stroke="#c9fff3" stroke-opacity=".55" stroke-width="1.2"/>
<path d="M0 13L13 0H249" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M${pol(ICE_I.slice(0, 5))}" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="1"/>
${escarcha(247, 15, 135, 30)}${escarcha(13, 137, -45, 26)}${escarcha(16, 16, 45, 16)}
<path d="M26 82H236" stroke="#06202a" stroke-opacity=".5" stroke-width="1"/><path d="M26 83H236" stroke="#d9fff7" stroke-opacity=".22" stroke-width="1"/>
<path d="M205 22l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#fff" fill-opacity=".55"/>`

const estadoC = (k: number, v: number) => {
  const q = CORT[k]!
  const base = Math.max(q.ini, 0)
  const p = lim((v - base) / (1 - base))
  const vis = q.ini < 0 ? 1 : suave((v - q.ini) / (q.ful - q.ini))
  return { ap: vis * (q.bMin + (1 - q.bMin) * p ** 0.6), hs: q.hMin + (1 - q.hMin) * p ** 0.85 }
}
const reflejo = (v: number) => 0.1 + 0.9 * v ** 1.3
const brillo = (w: number) => 0.7 + 0.3 * w
const humoEscala = (e: number) => 0.38 + 0.62 * e
const humoOpaco = (e: number) => lim(e * 1.25) ** 0.8

const HUMOS = [
  { d: 'M-4 0C-12 -16 6 -26 -2 -44C-8 -58 8 -66 3 -84C10 -66 18 -56 10 -42C2 -26 18 -16 4 0Z', dur: 8, t: 0 },
  { d: 'M-5 0C-2 -14 -14 -24 -8 -40C-3 -54 -14 -66 -6 -82C0 -68 10 -58 4 -44C-2 -30 12 -18 5 0Z', dur: 10, t: 3.4 },
  { d: 'M-3 0C-14 -12 2 -30 -6 -46C-10 -60 4 -70 0 -88C8 -72 16 -60 8 -46C0 -30 14 -14 3 0Z', dur: 9, t: 6.1 },
  { d: 'M-4 0C-8 -18 8 -24 -1 -42C-6 -56 6 -62 2 -80C9 -64 15 -54 9 -40C3 -24 15 -14 4 0Z', dur: 12, t: 8.7 },
]

export function aurora(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const reloj = relojFase(s, ahoraMs)
  const fase = (...a: Parameters<typeof reloj>) => reloj(...a).replace(/(\.\d\d)\d\d/g, '$1')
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
  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)
  const ret = `style="animation-delay:${retraso()}"`

  const estrellas = ESTRELLAS.map(e =>
    e.c === 0 && e.i % 2 === 0 ? `<circle class="e" cx="${e.x}" cy="${e.y.toFixed(1)}" r="${e.r}" style="${fase(6 + e.d / 3, 1, e.d)}"/>` : `<circle class="f" cx="${e.x}" cy="${e.y.toFixed(1)}" r="${e.r}"/>`,
  ).join('')

  const extras = s.trabajando || hayTrabajo
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`), pasoT('xt', `opacity:${brillo(w0).toFixed(3)}`))

  const bw = hayTrabajo ? 1 : brillo(w1)
  const degradados: string[] = []
  const cortina = (k: number): [string, string] => {
    const q = CORT[k]!
    const { ap, hs } = estadoC(k, c)
    const { ap: apA, hs: hsA } = estadoC(k, cA)
    if (Math.max(ap, apA) < 0.002) return ['', '']
    const mueveAp = ap.toFixed(3) !== apA.toFixed(3)
    const mueveH = hs.toFixed(3) !== hsA.toFixed(3)
    if (mueveAp) reglas.push(muestraC(`cv${k}`, p => `opacity:${(estadoC(k, mezcla(cA, c, p)).ap * bw).toFixed(3)}`, 8), muestraC(`cf${k}`, p => `fill-opacity:${(estadoC(k, mezcla(cA, c, p)).ap * bw * OP_VELO).toFixed(3)}`, 8))
    if (mueveH) reglas.push(muestraC(`ch${k}`, p => `transform:scaleY(${estadoC(k, mezcla(cA, c, p)).hs.toFixed(3)})`, 8), muestraC(`cl${k}`, p => `transform:scaleY(${(estadoC(k, mezcla(cA, c, p)).hs / hs).toFixed(3)})`, 8))
    const hCls = mueveH ? ` class="ch${k}"` : ''
    const escala = `style="transform:scaleY(${hs.toFixed(3)})"`
    const apB = (ap * bw).toFixed(3)
    const apV = (ap * bw * OP_VELO).toFixed(3)
    const cubos = (sg: (typeof SEGMENTOS)[number][number]) => {
      const h = mueveH ? 1 : hs
      const p = ['', '']
      for (const [X, yb, largo, w, g] of sg.cb) p[g] += `M${e0(X - w / 2)} ${e0(yb * h)}L${e0(X)} ${e0((yb - largo) * h)}L${e0(X + w / 2)} ${e0(yb * h)}Z`
      const fill = mueveH ? `url(#${sg.v})` : `url(#h${sg.v === 'gv' ? 'v' : 't'}${k})`
      const dos = `<path fill-opacity=".22" d="${p[0]}"/><path fill-opacity=".42" d="${p[1]}"/>`
      return `<g${mueveH ? ` class="ch${k}" ${escala}` : ''} fill="${fill}">${dos}</g>`
    }
    if (!mueveH) degradados.push(`<linearGradient id="hv${k}" href="#gv" gradientTransform="scale(1 ${hs.toFixed(3)})"/><linearGradient id="ht${k}" href="#gt" gradientTransform="scale(1 ${hs.toFixed(3)})"/>`)
    if (!mueveH) degradados.push(...VELOS[k]!.map((v, j) => `<linearGradient id="vu${k}_${j}" gradientUnits="userSpaceOnUse" x1="0" y1="${e0(-v.alto * hs)}" x2="0" y2="0" gradientTransform="${v.tf}">${STOPS_VELO.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${(a * v.om).toFixed(3)}"/>`).join('')}</linearGradient>`))
    const deEvento = (sg: (typeof SEGMENTOS)[number][number], i: number) =>
      ev === 'fugaz' && k === 0
        ? `<g class="fb" style="animation-delay:${retraso(0.05 + (1.5 * i) / (q.N - 1))}"><ellipse cy="${e0(-q.H * 0.35 * hs)}" rx="${e0(sg.ancho * 1.1)}" ry="${e0(q.H * 0.85 * hs)}" fill="url(#pul)"/><path class="lb" d="${sg.linea}"/></g>`
        : ''
    const velos = VELOS[k]!.map((v, j) => mueveH
          ? `<g transform="${v.tr}"><g class="ch${k}" ${escala}><path${mueveAp ? ` class="cf${k}"` : ''} fill-opacity="${apV}" d="${v.d(1, false)}" fill="url(#vel)"/></g></g>`
          : `<path${mueveAp ? ` class="cf${k}"` : ''} fill-opacity="${apV}" d="${v.d(hs, true)}" fill="url(#vu${k}_${j})"/>`).join('')
    const rayos = GR[k]!
      .map(g => {
        const segs = g.rs
          .map(
            ({ x: sg, i }) =>
              `<g transform="${sg.tr}"><ellipse rx="${e0(sg.ancho * 0.75)}" ry="14" fill="url(#hem)" opacity="${sg.om}"/>${cubos(sg)}<path class="ln${mueveH ? ` cl${k}` : ''}" stroke="${sg.lg}" stroke-opacity="${sg.lo}" d="${suavizada(sg.pts, hs)}"/>${deEvento(sg, i)}</g>`,
          )
          .join('')
        const finos = g.ex
          .map(x =>
            mueveH
              ? `<g transform="translate(${e0(x.x)} ${e0(x.y)})"><g class="ch${k}" ${escala}><path fill="url(#gx)" fill-opacity=".9" d="M${e1(-x.w / 2)} 0L0 ${e0(-x.largo)}L${e1(x.w / 2)} 0Z"/></g></g>`
              : `<path fill="url(#gx)" fill-opacity=".9" d="M${e0(x.x - x.w / 2)} ${e0(x.y)}L${e0(x.x)} ${e0(x.y - x.largo * hs)}L${e0(x.x + x.w / 2)} ${e0(x.y)}Z"/>`,
          )
          .join('')
        return `<g transform="translate(${e0(g.ox)} ${e0(g.oy)})"><g class="on" style="${fase(q.D, K_ONDA, g.d, 2)}"><g transform="translate(${e0(-g.ox)} ${e0(-g.oy)})"><g${mueveAp ? ` class="cv${k}"` : ''} opacity="${apB}" filter="url(#bl)">${segs}${extras ? conFundido(finos) : ''}</g></g></g></g>`
      })
      .join('')
    return [velos, rayos]
  }
  const cortinas = CORT.map((_, k) => cortina(k))
  const capasHtml = `<g filter="url(#bv)">${cortinas.map(x => x[0]).join('')}</g>${cortinas.map(x => x[1]).join('')}`
  const capas = hayTrabajo ? `<g class="xt" opacity="${brillo(w1).toFixed(3)}">${capasHtml}</g>` : capasHtml

  const rf = reflejo(c)
  const rfA = reflejo(cA)
  if (rf.toFixed(3) !== rfA.toFixed(3)) reglas.push(muestraC('xr', p => `opacity:${reflejo(mezcla(cA, c, p)).toFixed(3)}`, 8))
  const claseR = rf.toFixed(3) !== rfA.toFixed(3) ? ' class="xr"' : ''
  const capa = (cap: typeof LEJOS, fondo: string, som: (typeof SOMBRAS)[number]) =>
    `<path d="${cap.cierre}" fill="url(#${fondo})"/><g filter="url(#sg)"><path d="${som.sombra}" fill="#0b2740" fill-opacity=".5"/><g${claseR} opacity="${rf.toFixed(3)}"><path d="${som.luz}" fill="#5af0b4" fill-opacity=".2"/></g></g>`

  const luzA = E.toFixed(3) !== Ea.toFixed(3)
  if (luzA) reglas.push(pasoL('lz', `opacity:${Ea.toFixed(3)}`), muestraL('hm', p => `opacity:${humoOpaco(mezcla(Ea, E, p)).toFixed(3)};transform:scale(${humoEscala(mezcla(Ea, E, p)).toFixed(3)})`, 8))
  const lz = luzA ? ' class="lz"' : ''
  const ventana = `<g${lz} opacity="${E.toFixed(3)}"><g class="vl" style="${fase(2.6, 1, 0.4, 2)}"><circle cx="1244" cy="801" r="64" fill="url(#hal)"/><rect x="1226" y="790" width="36" height="23" fill="url(#luz)"/><path d="M1244 790V813M1226 801.5H1262" stroke="#2b1a12" stroke-width="2.2"/></g></g>`
  const parche = `<g filter="url(#sf)"><g${lz} opacity="${E.toFixed(3)}"><path d="M1226 828H1262L1300 860H1190Z" fill="url(#par)"/><ellipse cx="1244" cy="842" rx="78" ry="13" fill="url(#hal)" fill-opacity=".7"/></g></g>`
  const humo = `<g transform="translate(1329 713)"><g class="hm${luzA ? '' : '0'}" style="transform:scale(${humoEscala(E).toFixed(3)})" opacity="${humoOpaco(E).toFixed(3)}">${HUMOS.map(h => `<g class="hu" style="${fase(h.dur, 1, h.t)}"><path filter="url(#hb)" d="${h.d}" fill="#d3e5ee"/></g>`).join('')}</g></g>`

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const mueveC = s.contexto !== null && antesC !== s.contexto
  const mueveL = s.limite !== null && antesL !== s.limite
  const barra = (v: number | null) => Math.max(0.001, unidad(v, 0))

  const fila = (y: number, etiqueta: string, v: number | null, previo: number | null, antes: number | null, i: number, mueve: boolean, cruce: boolean, paso: typeof pasoC) => {
    if (mueve && barra(antes) !== barra(v)) reglas.push(paso(`bb${i}`, `transform:scaleX(${barra(antes).toFixed(3)})`))
    const anim = mueve && barra(antes) !== barra(v) ? ` class="bb${i}"` : ''
    return `<text x="26" y="${y}" class="ie">${etiqueta}</text><text x="236" y="${y + 7}" class="iv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="236" y="${y + 7}" class="iv xo${i}" opacity="0">${pct(previo)}</text>` : ''}<rect x="26" y="${y + 19}" width="210" height="6" rx="3" fill="#031a22" fill-opacity=".8" stroke="#a6f3e6" stroke-opacity=".4"/><rect${anim} x="26" y="${y + 19}" width="210" height="6" rx="3" fill="url(#barra)" style="transform-origin:26px ${y + 22}px;transform:scaleX(${barra(v).toFixed(3)})"/>`
  }
  const indicador = `<g class="ind">${HIELO}${fila(40, etq.contexto, s.contexto, s.contextoTxt, antesC, 0, mueveC, fundeC, pasoC)}${fila(104, etq.limite, s.limite, s.limiteTxt, antesL, 1, mueveL, fundeL, pasoL)}</g>`

  const eventoFondo =
    ev === 'cometa'
      ? `<g transform="translate(${CENTRO_CORONA.join(' ')})" filter="url(#bc)"><g class="cr" ${ret}><circle r="150" fill="url(#nuc)" class="cg" ${ret}/>${CORONA.map(
          k => `<g transform="rotate(${e1(k.a)})"><path class="cw" style="animation-delay:${retraso(k.t)},${retraso(k.t)}" d="${k.d}" fill="url(#${k.v})"/></g>`,
        ).join('')}</g></g>`
      : ev === 'rayo'
        ? `<rect class="rr" ${ret} width="1600" height="720" fill="url(#lavar)"/>`
        : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="660" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#01060b"/><stop offset=".45" stop-color="#06131b"/><stop offset=".8" stop-color="#0b2431"/><stop offset="1" stop-color="#143a4c"/></linearGradient>
<linearGradient id="gv" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="0"><stop offset="0" stop-color="#ff9bd8" stop-opacity="0"/><stop offset=".12" stop-color="#f48be6" stop-opacity=".6"/><stop offset=".3" stop-color="#b48cf5" stop-opacity=".6"/><stop offset=".55" stop-color="#62f0b4" stop-opacity=".7"/><stop offset=".88" stop-color="#a6ffd6" stop-opacity=".95"/><stop offset="1" stop-color="#f0fff8" stop-opacity="1"/></linearGradient>
<linearGradient id="vel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b48cf5" stop-opacity="0"/><stop offset=".3" stop-color="#b48cf5" stop-opacity=".12"/><stop offset=".6" stop-color="#5fe8b0" stop-opacity=".3"/><stop offset="1" stop-color="#b8ffe0" stop-opacity=".55"/></linearGradient>
<linearGradient id="gt" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="0"><stop offset="0" stop-color="#e59bff" stop-opacity="0"/><stop offset=".12" stop-color="#d58cff" stop-opacity=".6"/><stop offset=".3" stop-color="#8a9cf5" stop-opacity=".6"/><stop offset=".55" stop-color="#4fe0c8" stop-opacity=".7"/><stop offset=".88" stop-color="#9ffbe6" stop-opacity=".95"/><stop offset="1" stop-color="#effffa" stop-opacity="1"/></linearGradient>
<linearGradient id="gx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd6f4" stop-opacity="0"/><stop offset=".1" stop-color="#ffd6f4" stop-opacity=".6"/><stop offset=".5" stop-color="#c8fff0" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>
<radialGradient id="pul"><stop offset="0" stop-color="#f2fff9" stop-opacity="1"/><stop offset=".5" stop-color="#9affd0" stop-opacity=".5"/><stop offset="1" stop-color="#6bffc8" stop-opacity="0"/></radialGradient>
<radialGradient id="hem"><stop offset="0" stop-color="#9affd0" stop-opacity=".4"/><stop offset="1" stop-color="#5fe8b0" stop-opacity="0"/></radialGradient>
<linearGradient id="cv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9a0ff" stop-opacity="0"/><stop offset=".18" stop-color="#bf94ff" stop-opacity=".5"/><stop offset=".55" stop-color="#a982ff" stop-opacity=".42"/><stop offset="1" stop-color="#9a6cff" stop-opacity="0"/></linearGradient>
<linearGradient id="cr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb0de" stop-opacity="0"/><stop offset=".18" stop-color="#ff9fd6" stop-opacity=".5"/><stop offset=".55" stop-color="#ff86c8" stop-opacity=".42"/><stop offset="1" stop-color="#ff6fb8" stop-opacity="0"/></linearGradient>
<radialGradient id="nuc"><stop offset="0" stop-color="#ffe9fb" stop-opacity=".55"/><stop offset=".4" stop-color="#ff9ee0" stop-opacity=".28"/><stop offset="1" stop-color="#b98cff" stop-opacity="0"/></radialGradient>
<linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8ffe8" stop-opacity="0"/><stop offset=".3" stop-color="#d6ffee" stop-opacity=".6"/><stop offset="1" stop-color="#f4fff9" stop-opacity=".95"/></linearGradient>
<linearGradient id="rsu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3347" stop-opacity="0"/><stop offset=".3" stop-color="#ff3347" stop-opacity=".2"/><stop offset="1" stop-color="#ff3347" stop-opacity=".2"/></linearGradient>
<radialGradient id="lavar" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ff2638" stop-opacity=".5"/><stop offset="1" stop-color="#ff2638" stop-opacity="0"/></radialGradient>
<linearGradient id="lej" x1="0" y1="525" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4b7c98"/><stop offset="1" stop-color="#20435a"/></linearGradient>
<linearGradient id="med" x1="0" y1="670" x2="0" y2="800" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#33617c"/><stop offset="1" stop-color="#1b3f55"/></linearGradient>
<linearGradient id="cer" x1="0" y1="760" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3b6c88"/><stop offset="1" stop-color="#15374a"/></linearGradient>
<linearGradient id="tn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf7fb"/><stop offset="1" stop-color="#8fb7cc"/></linearGradient>
<linearGradient id="luz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeab5"/><stop offset="1" stop-color="#ffab4a"/></linearGradient>
<radialGradient id="hal"><stop offset="0" stop-color="#ffc46b" stop-opacity=".6"/><stop offset="1" stop-color="#ffc46b" stop-opacity="0"/></radialGradient>
<linearGradient id="par" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc86e" stop-opacity=".6"/><stop offset="1" stop-color="#ffc86e" stop-opacity="0"/></linearGradient>
<linearGradient id="hielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b7082" stop-opacity=".93"/><stop offset=".5" stop-color="#14465a" stop-opacity=".95"/><stop offset="1" stop-color="#0a2c3a" stop-opacity=".97"/></linearGradient>
<radialGradient id="ihalo"><stop offset="0" stop-color="#5fe8c0" stop-opacity=".3"/><stop offset="1" stop-color="#5fe8c0" stop-opacity="0"/></radialGradient>
<radialGradient id="fog"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="barra" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#43d9b0"/><stop offset="1" stop-color="#9ffbe0"/></linearGradient>
<clipPath id="hc"><path d="${'M' + pol(ICE_O)}Z"/></clipPath>
<filter id="bl"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="bv" filterUnits="userSpaceOnUse" x="-100" y="-50" width="1800" height="650"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="rm" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="-60" y="0" width="1720" height="720"><feColorMatrix type="matrix" values="0.2 1.15 0.1 0 0  0.4 0.05 0 0 0  0 0 0.3 0 0  0 0 0 1 0"/></filter>
<filter id="sg" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="18"/></filter>
<filter id="bc" filterUnits="userSpaceOnUse" x="-500" y="-400" width="1300" height="1200"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="sf" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="hb" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.8"/></filter>
${LINEAS}${degradados.join('')}</defs><style>
.f{fill:#fff;opacity:.75}.e{fill:#fff;opacity:.7;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.on{animation-name:on;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes on{from{transform:translate(-9px,5px) skewX(-3.5deg);opacity:1}to{transform:translate(9px,-8px) skewX(3.5deg);opacity:.6}}
.pu{animation-name:pu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pu{from{opacity:1}to{opacity:.45}}
.hu{opacity:.4;animation-name:hu;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes hu{0%{opacity:0;transform:translate(0,0) scale(.55)}14%{opacity:.5}70%{opacity:.18}100%{opacity:0;transform:translate(-48px,-120px) scale(1.7)}}
.vl{animation-name:vl;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes vl{from{opacity:.84}to{opacity:1}}
.cr{animation:cr 2.6s cubic-bezier(.2,.7,.3,1) 1 forwards}@keyframes cr{0%{transform:scale(.55) rotate(-4deg)}100%{transform:scale(1.08) rotate(4deg)}}
.cw{opacity:0;animation:cy 2.4s ease-out 1 forwards,cs 2.4s ease-in-out 1 forwards}@keyframes cy{0%{opacity:0}22%{opacity:.9}60%{opacity:.7}100%{opacity:0}}@keyframes cs{0%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}100%{transform:rotate(-2deg)}}
.ln{fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.lb{fill:none;stroke:#f4fff9;stroke-width:4;stroke-linecap:round}
.rg{animation:rg 2.4s linear 1 forwards}@keyframes rg{0%{opacity:1}9%{opacity:.1}22%{opacity:.4}34%{opacity:.1}60%{opacity:.45}100%{opacity:1}}
.fb{opacity:0;animation:fb 1.1s ease-in-out 1 forwards}@keyframes fb{0%{opacity:0}35%{opacity:1}100%{opacity:0}}
.cg{opacity:0;animation:cg 2.4s ease-out 1 forwards}@keyframes cg{0%{opacity:0;transform:scale(.4)}25%{opacity:1}100%{opacity:0;transform:scale(1.6)}}
.rr{opacity:0;animation:rr 2.4s linear 1 forwards}@keyframes rr{0%{opacity:0}9%{opacity:1}22%{opacity:.6}34%{opacity:1}60%{opacity:.55}100%{opacity:0}}
.ie{font:600 11px 'Segoe UI',system-ui,sans-serif;letter-spacing:2.2px;fill:#aaeadf}.iv{font:700 26px 'Segoe UI',system-ui,sans-serif;fill:#effffb;text-anchor:end;paint-order:stroke;stroke:#082a33;stroke-width:3px;stroke-linejoin:round}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}
<g${ev === 'rayo' ? ` class="rg" ${ret}` : ''}><g id="cts">${capas}</g></g>${ev === 'rayo' ? `<use class="rr" ${ret} href="#cts" filter="url(#rm)"/>` : ''}
${eventoFondo}
${capa(LEJOS, 'lej', SOMBRAS[0]!)}
${ARBOLES_LEJOS}
${capa(MEDIO, 'med', SOMBRAS[1]!)}
${ARBOLES_MEDIO}
${capa(CERCA, 'cer', SOMBRAS[2]!)}${ev === 'rayo' ? `<rect class="rr" ${ret} y="520" width="1600" height="480" fill="url(#rsu)"/>` : ''}
${DERIVAS}${MONTICULOS}<g fill="#0f3149" fill-opacity=".4">${HUELLAS}</g>${BRILLOS}
<g transform="translate(0 -50)">${CABANA.replace('<rect x="1219" y="815"', `${ventana}<rect x="1219" y="815"`)}${parche}${humo}</g>
${ARBOLES}
${indicador}
</svg>`
}
