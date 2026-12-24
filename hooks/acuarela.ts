import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'
import { CERCA, LEJOS, ORILLA, PIEDRA1, PIEDRA2 } from './acuarela-relieve.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala as escalaK, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'

const { r } = azar(8231)
const u = (a: number, b: number) => a + r() * (b - a)
const q = Math.round
const f1 = (v: number) => +v.toFixed(1)
type P = [number, number]
// conserva la secuencia de azar de la escena
const quema = (n: number) => { for (let i = 0; i < n; i++) r() }
const g = (x: number, c: number, s: number) => Math.exp(-(((x - c) / s) ** 2))
const pico = (x: number, c: number, s: number) => 0.55 * g(x, c, s) + 0.45 * Math.exp(-Math.abs(x - c) / (s * 0.55))
const paso01 = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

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
  const k = (i: number) => p[cerrado ? ((i % m) + m) % m : Math.min(m - 1, Math.max(0, i))]!
  let d = `M${q(k(0)[0])} ${q(k(0)[1])}c`
  const nums: number[] = []
  for (let i = 0; i < (cerrado ? m : m - 1); i++) {
    const [p0, p1, p2, p3] = [k(i - 1), k(i), k(i + 1), k(i + 2)]
    const [ox, oy] = [q(p1[0]), q(p1[1])]
    nums.push(q(p1[0] + (p2[0] - p0[0]) / 6) - ox, q(p1[1] + (p2[1] - p0[1]) / 6) - oy, q(p2[0] - (p3[0] - p1[0]) / 6) - ox, q(p2[1] - (p3[1] - p1[1]) / 6) - oy, q(p2[0]) - ox, q(p2[1]) - oy)
  }
  d += nums.join(' ').replace(/ -/g, '-')
  return cerrado ? d + 'Z' : d
}

const mancha = (cx: number, cy: number, rx: number, ry: number, k = 8, desv = 0.25) =>
  suave(
    Array.from({ length: k }, (_, i): P => {
      const a = ((i + r() * 0.4) / k) * Math.PI * 2
      const f = 1 + (r() - 0.5) * 2 * desv
      return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]
    }),
  )

function aguada(claves: P[], paso = 6, jit = 1.3) {
  const pts: P[] = []
  claves.forEach((a, i) => {
    const b = claves[(i + 1) % claves.length]!
    const L = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(L / paso))
    const [nx, ny] = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]
    for (let k = 0; k < n; k++) {
      const t = k / n
      const j = k === 0 ? 0 : u(-jit, jit)
      pts.push([a[0] + (b[0] - a[0]) * t + nx * j, a[1] + (b[1] - a[1]) * t + ny * j])
    }
  })
  return suave(pts)
}

const num = (v: number[]) => v.map(f1).join(' ').replace(/ -/g, '-').replace(/(^|[ -])0\./g, '$1.')
const lente = (x: number, y: number, w: number, h: number) => `M${num([x - w, y])}q${num([w, -h, 2 * w, 0])}q${num([-w, h, -2 * w, 0])}Z`
const hoja = (s: P, c1: P, t: P, c2: P, e: P) => `M${num(s)}q${num([c1[0] - s[0], c1[1] - s[1], t[0] - s[0], t[1] - s[1]])}q${num([c2[0] - t[0], c2[1] - t[1], e[0] - t[0], e[1] - t[1]])}Z`

function mata(x: number, y: number, n: number, h: number, ancho: number) {
  let d = ''
  for (let i = 0; i < n; i++) {
    const bx = x + u(-ancho, ancho)
    const hh = h * u(0.45, 1)
    const incl = u(-0.5, 0.5) * hh
    const w = u(1.1, 2.3)
    d += hoja([bx - w, y], [bx + incl * 0.25, y - hh * 0.6], [bx + incl, y - hh], [bx + incl * 0.25 + w * 0.6, y - hh * 0.55], [bx + w, y])
  }
  return d
}

const punto = (x: number, y: number, rr: number) => `M${f1(x - rr)} ${f1(y)}a${rr} ${rr} 0 1 0 ${f1(2 * rr)} 0a${rr} ${rr} 0 1 0-${f1(2 * rr)} 0`
const ESTRELLAS = Array.from({ length: 5 }, (_, k) => ({ D: [4, 5.4, 6.6, 8, 9.6][k]!, d: k * 1.7, p: Array.from({ length: 19 }, () => punto(q(u(0, 1600)), q(8 + 380 * r() ** 1.4), f1(u(0.5, 1.5)))).join('') }))

const GX = 1360
const AGUA = 535

function jiron(cx: number, cy: number, w: number, h: number) {
  const [a, b, c] = [u(0, 6), u(0, 6), u(0, 6)]
  const sesgo = u(0.35, 0.65)
  const arriba: P[] = []
  const abajo: P[] = []
  for (let x = 0; x <= w; x += 9) {
    const e = Math.pow(Math.sin(Math.PI * Math.pow(x / w, Math.log(0.5) / Math.log(sesgo))), 0.8)
    arriba.push([cx - w / 2 + x, cy - h * e * (1 + 0.3 * Math.sin(x / 41 + a) + 0.18 * Math.sin(x / 13 + b))])
    abajo.push([cx - w / 2 + x, cy + h * 0.38 * e * (1 + 0.4 * Math.sin(x / 31 + c))])
  }
  return trazo([...arriba, ...abajo.reverse()])
}
const NUBES_LUZ = ([[1320, 398, 360, 12], [1488, 348, 280, 10], [1236, 312, 300, 13], [1430, 236, 400, 16], [1560, 430, 200, 7]] as const).map(([x, y, w, h]) => jiron(x, y, w, h)).join('')
const NUBES_LEJOS = ([[170, 330, 300, 12], [70, 250, 220, 9], [350, 404, 230, 8], [760, 282, 360, 10], [940, 380, 260, 7], [600, 190, 300, 9]] as const).map(([x, y, w, h]) => jiron(x, y, w, h)).join('')

quema(1617)
// Casas en perspectiva: fachada, muro del costado izquierdo y faldones. tipo 0 hastial al frente, 1 cumbrera paralela a la orilla, 2 cuatro aguas.
type Casa = [x: number, w: number, h: number, t: number, tipo: number, tinte: number, p: number, chimenea?: number]
const FILAS: { b: number; e: number; muros: [string, string, string]; costado: string; techo: string; claro: string; casas: Casa[] }[] = [
  { b: 510, e: 0.7, muros: ['#2c2b50', '#332c50', '#282a50'], costado: '#212145', techo: '#29244a', claro: '#443a62', casas: [[1230, 15, 15, 8, 0, 1, 5], [1254, 20, 13, 9, 1, 0, 5, 0.7], [1296, 15, 18, 9, 0, 2, 5], [1368, 17, 17, 10, 0, 0, 5], [1399, 21, 14, 8, 2, 1, 4, 0.3], [1434, 14, 13, 8, 0, 2, 4]] },
  { b: 522, e: 0.85, muros: ['#302f57', '#3a3054', '#2b2e57'], costado: '#22224a', techo: '#2a2448', claro: '#4a3d64', casas: [[1210, 17, 19, 10, 0, 0, 6], [1238, 25, 15, 10, 1, 2, 5, 0.25], [1279, 17, 24, 11, 0, 1, 6], [1307, 17, 17, 9, 1, 0, 5], [1385, 26, 19, 11, 1, 2, 6, 0.75], [1424, 18, 21, 10, 0, 1, 6]] },
  { b: 533, e: 1, muros: ['#36355f', '#43365a', '#2f335e'], costado: '#25244c', techo: '#2c2547', claro: '#524266', casas: [[1200, 21, 16, 12, 0, 1, 7], [1226, 22, 12, 9, 1, 0, 0, 0.7], [1268, 18, 26, 12, 0, 2, 7], [1291, 27, 17, 11, 1, 1, 0, 0.3], [1346, 31, 20, 15, 1, 0, 0], [1390, 19, 27, 13, 0, 1, 7], [1414, 25, 14, 10, 2, 0, 0, 0.6], [1447, 17, 21, 11, 0, 2, 6]] },
]
const LOMA = 'M1184 536C1192 524 1206 512 1222 505C1250 497 1290 496 1330 497C1376 496 1420 499 1442 507C1458 514 1466 526 1474 536Z'
const pano = (c: Casa, i: number, j: number, b: number, e: number): P => {
  const n = Math.max(1, Math.round(c[1] / (9 * e)))
  return [f1(c[0] + ((i + 0.5) * c[1]) / n - 1.5 * e), f1(b - c[2] + 3.6 * e + 8.4 * e * j)]
}
const PANOS = FILAS.flatMap(({ b, e, casas }, k) =>
  casas.flatMap((c, m) => {
    const n = Math.max(1, Math.round(c[1] / (9 * e)))
    return Array.from({ length: n * Math.floor((c[2] - 3) / (8.4 * e)) }, (_, i) => ({ k, m, p: pano(c, i % n, Math.floor(i / n), b, e) }))
  }),
).filter(({ k, p: [x, y] }) => FILAS.every((f, q) => q <= k || f.casas.every(([cx, w, h, t]) => x < cx - 7 || x > cx + w + 1 || y < f.b - h - t)) && (k === 2 || x < 1318 || x > 1347))
const VENTANAS = (() => {
  const z = azar(977)
  const v = PANOS.map(a => ({ ...a, o: z.r() + 0.55 * PANOS.filter(b => b.k === a.k && b.m === a.m).indexOf(a) })).sort((a, b) => a.o - b.o)
  return v.slice(0, 21).map(({ p, k }): [number, number, number] => [...p, FILAS[k]!.e])
})()
const cuadro = (x: number, y: number, w: number, h: number) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`
const PUEBLO = `<path d="${LOMA}" fill="#1a1b38"/>` + FILAS.map((f, k) => {
  const d = { muros: ['', '', ''], costado: '', techo: '', claro: '', filo: '' }
  for (const [x, w, h, t, tipo, tinte, p, ch] of f.casas) {
    const y = f.b - h
    const dy = p * 0.3
    const pt = num([x, y])
    d.muros[tinte] += tipo === 0 ? `M${num([x, f.b])}V${y}l${num([w / 2, -t, w / 2, t])}V${f.b}Z` : cuadro(x, y, w, h)
    if (p) d.costado += `M${num([x, f.b])}V${y}${tipo === 1 ? `l${num([-p / 2, -t, -p / 2, t - dy])}` : `l${num([-p, -dy])}`}V${f.b}Z`
    if (tipo === 0) {
      d.techo += `M${pt}m-1 1l${num([w / 2 + 1, -t - 1.6, -p, -dy, -w / 2 - 1.4, t + 1.6])}Z`
      d.filo += `M${pt}m-1.2 .8l${num([w / 2 + 1.2, -t - 1, w / 2 + 1.2, t + 1])}`
    } else {
      const m = tipo === 2 ? w * 0.24 : 0
      d.claro += `M${pt}m-1.5 .8h${f1(w + 3)}l${num([-1.5 - (tipo === 2 ? m : p / 2), -t - 0.8])}h${f1(-w + (tipo === 2 ? 2 * m : 0))}Z`
      d.filo += `M${num([x + (tipo === 2 ? m : -p / 2), y - t])}h${f1(w - 2 * m)}`
    }
    if (ch) d.techo += cuadro(x + w * ch, y - t - 3.4, 3, 6)
  }
  const oscuros = PANOS.filter(a => a.k === k).map(a => cuadro(a.p[0], a.p[1], 2.6 * f.e, 3.8 * f.e)).join('')
  return `<path d="${d.costado}" fill="${f.costado}"/>${d.muros.map((m, i) => `<path d="${m}" fill="${f.muros[i]}"/>`).join('')}<path d="${oscuros}" fill="#1b1b3a"/><path d="${d.techo}" fill="${f.techo}"/><path d="${d.claro}" fill="${f.claro}"/><path d="${d.filo}" fill="none" stroke="#a37c86" stroke-opacity="${f.e * 0.55}" stroke-width=".8"/>`
}).join('') +
  '<path d="M1321 533V466H1327V533Z" fill="#232349"/><path d="M1327 533V466H1344V533Z" fill="#38365f"/><path d="M1320 466L1334 437L1327 467.5Z" fill="#2a2347"/><path d="M1326.5 467.5L1334 437L1346 467.5Z" fill="#54426a"/><path d="M1320 466H1327L1345.6 467.4V469.6H1326.6L1320 468ZM1321 494H1327L1344 495V496.6H1327L1321 495.6Z" fill="#241f42"/><path d="M1331.4 488v-9a4.4 4.4 0 0 1 8.8 0v9Z" fill="#14152b"/><path d="M1334 437L1346 467.5" stroke="#b58a8c" stroke-opacity=".6" stroke-width=".9"/><path d="M1334 438v-6" stroke="#54426a"/>' +
  '<path d="M1190 531.4H1468V535.6H1190Z" fill="#1c1b37"/><path d="M1196 531.6H1462" stroke="#8a6f86" stroke-opacity=".4" stroke-width=".9"/><path d="M1172 536C1174 528 1179 526 1183 527C1184 519 1192 518 1194 524C1199 523 1201 528 1200 532L1204 536ZM1456 536C1457 530 1461 528 1464 530C1465 520 1474 517 1478 523C1484 521 1489 526 1488 531L1492 536Z" fill="#14162e"/>'

const SIEMPRE = 6

const MUELLE_P: [string, string][] = [
  ['M1250 536L1240 600V605L1250 539Z', '#241c2c'],
  ['M1250 536H1262L1290 600H1240Z', '#4a3b52'],
  ['M1240 600H1290V605H1240Z', '#1d1626'],
  ['M1249 543H1263M1247 552H1266M1245 563H1271M1243 576H1278M1241 590H1284', ''],
  ['M1242 605h3v13h-3ZM1285 605h3v13h-3ZM1246 578h2v10h-2ZM1283.2 600V562h1.8V600Z', '#120e19'],
]
const MUELLE = MUELLE_P.map(([d, c]) => (c ? `<path d="${d}" fill="${c}"/>` : `<path d="${d}" stroke="#2c2234" stroke-width=".8"/>`)).join('')
const MUELLE_SIL = MUELLE_P.filter(([, c]) => c).map(([d]) => d).join('')
const PUNTA: P = [1266, 598]
const bote = (x: number, y: number, w: number) => `M${x - w / 2} ${y}Q${x} ${f1(y + w * 0.3)} ${x + w / 2} ${y}L${x + w / 2 - 2} ${y - 3}Q${x} ${f1(y - 1)} ${x - w / 2 + 2} ${y - 3}Z`
const BOTES = [[1212, 578, 26], [1318, 592, 32]] as const
const BOTES_D = BOTES.map(([x, y, w]) => bote(x, y, w)).join('')
const BOTES_INT = BOTES.map(([x, y, w]) => `M${x - w / 2 + 2} ${y - 3}Q${x} ${f1(y - 1)} ${x + w / 2 - 2} ${y - 3}Q${x} ${y - 4.4} ${x - w / 2 + 2} ${y - 3}Z`).join('')
const BOTES_REF = BOTES.map(([x, y, w]) => lente(x, y + 4, w * 0.45, 2.6)).join('') + lente(1243.5, 622, 1.4, 9) + lente(1286.5, 622, 1.4, 9) + lente(1247, 594, 1, 6)

const yS = (x: number) => 712 + 300 * paso01((x - 450) / 1000) ** 1.5 + 4 * Math.sin(x / 83 + 1) + 2 * Math.sin(x / 29)
quema(900)
const k2 = azar(5519)
const w2 = (a: number, b: number) => a + k2.r() * (b - a)
const SUELO = (() => {
  const pts: P[] = []
  for (let x = -20; x <= 1500; x += 38) pts.push([x, yS(x) + w2(-1.6, 1.6)])
  return `${suave(pts, false)}V1010H-20Z`
})()
// Tres franjas anchas de pasto, con manchones altos y claros, del color del suelo para que se fundan con su silueta.
const FRANJA = Array.from({ length: 3 }, (_, m) => {
  const [a, b] = [w2(0, 6), w2(0, 6)]
  let d = ''
  for (let x = -46; x < 46; x += w2(2.2, 5.6)) {
    const manchon = 0.5 + 0.5 * Math.sin(x / (9 + 2 * m) + a) * Math.sin(x / 23 + b)
    const h = (3 + 13 * manchon ** 1.5) * w2(0.6, 1.25) * Math.min(1, (47 - Math.abs(x)) / 9)
    const ox = h * w2(-0.35, 0.6)
    d += `M${num([x - 1.3, 9])}q${num([ox * 0.1 + 0.4, -h * 0.7 - 6, ox + 1.3, -h - 9])}q${num([-ox * 0.7 + 1, h * 0.45 + 3, 1.3, h + 9])}Z`
  }
  return d
})
const PASTO = ([[-20, 470, 0.9, '#19232f'], [470, 760, 0.95, '#18212d'], [760, 960, 1.15, '#141d29'], [960, 1200, 1.35, '#111823'], [1200, 1480, 1.6, '#0d131c']] as const).map(([x0, x1, e, color]) => {
  const m = (yS(x1) - yS(x0)) / (x1 - x0)
  let d = ''
  for (let x = x0 + 30 * e; x < x1 + 20 * e; x += w2(44, 66) * e) d += `<use href="#h${Math.floor(k2.r() * 3)}" x="${q(x / e)}" y="${f1((yS(x) - m * x) / e + 1.5)}"/>`
  return `<g fill="${color}" transform="skewY(${f1((Math.atan(m) * 180) / Math.PI)})scale(${e})">${d}</g>`
}).join('')

quema(366)
// Destellos cortos que se juntan en ondas: densos bajo el resplandor y sueltos hacia los lados y el frente.
const destellos = (n: number, cx: number, ancho: (t: number) => number, y0: number, alto: number, curva: number) => {
  const largo = (t: number) => (2.5 + 13 * t) * w2(0.5, 1.4)
  return Array.from({ length: n }, () => {
    const t = k2.r() ** curva
    const x = cx + (k2.r() + k2.r() + k2.r() - 1.5) * ancho(t)
    const y = y0 + alto * t
    return Array.from({ length: k2.r() < 0.45 ? 2 : 1 }, (_, i) => lente(x + i * w2(-14, 14) * (0.4 + t), y + i * w2(2, 4.5) * (0.4 + t), largo(t), 0.45 + 1.1 * t)).join('')
  }).join('')
}
const BRILLOS_CALIDOS = ['#ffd3a6', '#f3ad8e', '#e59aa6'].map((c, gi) => ({ c, D: [4.2, 5.6, 7][gi]!, d: destellos(26, GX, t => 60 + 190 * t, AGUA + 72, 340, 1.5) }))
const BRILLOS_FRIOS = ['#a6b0dc', '#c4b6dc'].map((c, gi) => ({ c, D: [6.4, 8.2][gi]!, d: destellos(15, [760, 980][gi]!, () => 760, AGUA + 8, 300, 1.5) }))
const RIZOS = ['#7f79b4', '#141736'].map((c, gi) => ({
  c,
  d: Array.from({ length: 26 }, () => {
    const t = k2.r() ** 1.5
    const [x, y, a] = [w2(380, 1640), AGUA + 44 + 400 * t, w2(26, 90) * (0.6 + t)]
    const k = w2(0.3, 0.7) * 2
    return `M${num([x - a, y])}q${num([a * k, -(1 + 2.6 * t), 2 * a, 0])}q${num([-a * k, 1 + 2.6 * t, -2 * a, 0])}Z`
  }).join(''),
  o: [0.16, 0.34][gi]!,
}))
const BRUMA = ([[250, 548, 440, 16], [820, 556, 400, 12], [1420, 546, 380, 18]] as const).map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="url(#br)"/>`).join('')

quema(153)
const PIEDRAS = ([[606, 0.5, 0], [752, 0.8, 1], [858, 0.6, 0], [972, 1.1, 0], [1004, 0.5, 1], [1120, 0.75, 0], [1196, 1.35, 1], [1236, 0.7, 0]] as const).map(([x, e, m]) => `<use href="#p${m}" transform="translate(${x} ${q(yS(x + 12 * e) + 1)})scale(${e})"/>`).join('')
const DEFS_PIEDRAS = [PIEDRA1, PIEDRA2].map((p, i) => `<g id="p${i}" transform="scale(.5)"><path d="${p.masa}" fill="#141722"/><path d="${p.medio}" fill="#212437"/><path d="${p.claro}" fill="#353751"/></g>`).join('')

const FLORES = (() => {
  const tallos: string[] = []
  const cabezas = ['', '', '']
  const grupos = Array.from({ length: 8 }, () => { const x = u(20, 760); const y0 = yS(x) + 30; return [x, y0 + (1000 - y0) * r() ** 0.8] as P })
  for (let i = 0; i < 36; i++) {
    const [gx, gy] = grupos[i % 8]!
    const esc = 0.5 + (gy - 700) / 300
    const x = gx + u(-40, 40) * esc
    const y = Math.max(yS(x) + 18, gy + u(-14, 14) * esc)
    const cerca = (y - 700) / 300
    const h = (8 + 20 * r()) * (0.6 + cerca)
    const lean = u(-3, 3)
    tallos.push(`M${num([x, y])}q${num([lean * 0.3, -h * 0.5, lean, -h])}`)
    const c = r() < 0.5 ? 0 : r() < 0.6 ? 1 : 2
    cabezas[c] += punto(x + lean, y - h, f1(1.2 + 2.4 * cerca))
  }
  return { tallos: tallos.join(''), cabezas }
})()
quema(466)
// Hojas sueltas que recogen algo de luz sobre el prado.
const MATAS = Array.from({ length: 10 }, () => {
  const x0 = w2(10, 1120)
  const y0 = yS(x0) + 14 + (980 - yS(x0)) * k2.r() ** 1.6
  const e = 0.55 + (y0 - 700) / 260
  return Array.from({ length: 4 }, () => {
    const [x, h] = [x0 + w2(-13, 13) * e, w2(6, 15) * e]
    const ox = h * w2(-0.5, 0.6)
    return `M${num([x, y0 + w2(-2, 2)])}q${num([ox * 0.1 - 0.7 * e, -h * 0.6, ox, -h])}q${num([-ox * 0.7 + 0.8 * e, h * 0.5, -ox, h])}Z`
  }).join('')
}).join('')
const BRIZNAS = mata(318, 934, 9, 16, 12)

const entera = (d: string) => d.replace(/-?\d*\.\d+/g, v => String(q(+v))).replace(/ -/g, '-')
const JUNCOS = (() => {
  let atras = ''
  let frente = ''
  let tallos = ''
  let cabezas = ''
  for (let i = 0; i < 90; i++) {
    const x = 1290 + 350 * r() ** 0.6
    const base = 1012 + u(0, 30)
    const h = u(140, 360) * (x > 1440 ? 1 : 0.7)
    const lean = u(-0.12, 0.34) * h
    const w = u(3, 6.5)
    const cv = u(0.15, 0.45)
    const d = hoja([x - w, base], [x + lean * cv, base - h * 0.55], [x + lean, base - h], [x + lean * cv + w * 0.7, base - h * 0.52], [x + w, base])
    if (r() < 0.38) atras += d
    else frente += d
  }
  for (let i = 0; i < 6; i++) {
    const x = u(1330, 1600)
    const top = u(690, 800)
    const dx = u(-4, 12)
    tallos += `M${f1(x)} 1040L${f1(x + dx - 0.8)} ${f1(top - 12)}h1.6L${f1(x + 1.6)} 1040Z`
    cabezas += `M${f1(x + dx - 3)} ${f1(top)}a3 3 0 0 1 6 0v20a3 3 0 0 1-6 0Z`
  }
  return { atras: entera(atras), frente: entera(frente), tallos, cabezas }
})()

const X0 = 232
const Y0 = 316
const pw = (x: number, y: number): P => [X0 + x, Y0 + y]
const perfil = (f: (x: number) => number, paso = 5, jit = 0.6): P[] => {
  const pts: P[] = []
  for (let x = -2; x <= 232; x += paso) pts.push(pw(x, f(x) + u(-jit, jit)))
  return pts
}
const PINTURA_CIELO = `<path d="${aguada([[216, 319], [296, 316], [376, 318], [377, 400], [376, 491], [296, 494], [215, 492], [216, 400]], 7, 1.5)}" fill="url(#pc)"/><ellipse cx="348" cy="468" rx="32" ry="17" fill="url(#pgw)"/><ellipse cx="266" cy="344" rx="38" ry="16" fill="url(#pvl)"/><path d="${mancha(262, 384, 22, 14, 9, 0.3)}${mancha(330, 404, 17, 11, 8, 0.3)}" fill="url(#pbl)"/><path d="${lente(262, 450, 38, 2.6)}${lente(338, 438, 30, 2.2)}${lente(308, 410, 24, 1.8)}" fill="#f6c2ae" fill-opacity=".5"/>`
const fP2 = (x: number) => 118 - 16 * pico(x, 14, 26) - 8 * pico(x, 66, 20) - 5 * pico(x, 128, 18) - 9 * pico(x, 228, 18) - 1.2 * Math.sin(x / 5)
const ARBOLES_P = (() => {
  const pts = perfil(x => (x > 148 && x < 214 ? 127.5 : 125.5 + Math.sin(x / 6) * 0.8 - (Math.floor(x / 3) % 2 ? u(1.5, 5) : u(0, 1.5))), 3, 0)
  return suave([...pts, pw(232, 132), pw(-2, 132)])
})()
const CASAS_P = (() => {
  let muros = ''
  let techos = ''
  let reflejos = ''
  const luces: P[] = []
  for (let x = 150; x < 210; ) {
    const w = u(5, 8.5)
    const h = u(4, 7)
    const b = 128.5
    if (x > 180 && x < 190) {
      x = 190
      continue
    }
    muros += `M${f1(X0 + x)} ${f1(Y0 + b)}v${f1(-h)}h${f1(w)}v${f1(h)}Z`
    const th = f1(u(2.4, 3.6))
    techos += `M${f1(X0 + x - 0.6)} ${f1(Y0 + b - h)}l${f1(w / 2 + 0.6)} ${-th}l${f1(w / 2 + 0.6)} ${th}Z`
    reflejos += lente(X0 + x + w / 2, Y0 + b + 3 + h / 2, 0.9, h * 0.7)
    if (r() < 0.7) luces.push([X0 + x + w * u(0.25, 0.6), Y0 + b - h * 0.6])
    x += w + u(0.4, 2)
  }
  muros += `M${X0 + 183} ${Y0 + 128.5}v-16h3.6v16Z`
  techos += `M${X0 + 182.4} ${Y0 + 112.5}l2.4-6l2.4 6Z`
  return { muros, techos, reflejos, luces }
})()
const PINTURA = [
  `<path d="${suave([...perfil(x => 106 - 34 * pico(x, 36, 30) - 12 * pico(x, 92, 18) - 8 * pico(x, 130, 18) - 18 * pico(x, 228, 20) + 4 * g(x, 192, 20) - 1.5 * Math.sin(x / 7)), pw(232, 136), pw(-2, 136)])}" fill="url(#pm)"/>`,
  `<path d="${suave([...perfil(fP2, 4, 0.5), pw(232, 134), pw(-2, 134)])}" fill="#3a4377" fill-opacity=".88"/>`,
  `<path d="${aguada([pw(-1, 126), pw(115, 125), pw(231, 126), pw(232, 256), pw(115, 256), pw(-1, 256)], 8, 1.2)}" fill="url(#pl)"/>`,
  `<path d="${suave([...perfil(x => 127 + (127 - fP2(x)) * 0.55, 5, 0.4), pw(232, 127), pw(-2, 127)])}" fill="#2e3a6a" fill-opacity=".55"/><path d="${[[40, 146, 18], [118, 152, 26], [70, 162, 14], [26, 172, 12], [136, 176, 22], [94, 186, 16]].map(([x, y, w]) => lente(X0 + x!, Y0 + y!, w!, 0.9)).join('')}" fill="#f3e4ea" fill-opacity=".55"/><path d="${[[194, 134, 10, 1.4], [198, 141, 16, 1.2], [190, 149, 13, 1.4], [200, 158, 20, 1.3], [188, 168, 17, 1.5], [198, 180, 24, 1.4], [192, 194, 22, 1.6]].map(([x, y, w, h]) => lente(X0 + x!, Y0 + y!, w!, h!)).join('')}" fill="#ffd2aa" fill-opacity=".6"/><path d="${mancha(X0 + 60, Y0 + 170, 20, 8, 8, 0.3)}${mancha(X0 + 120, Y0 + 188, 14, 6, 8, 0.3)}" fill="url(#pbl)"/>`,
  `<path d="${ARBOLES_P}" fill="#212b4f" fill-opacity=".92"/>`,
  `<path d="${CASAS_P.muros}" fill="#e2c6a2" fill-opacity=".92"/><path d="${CASAS_P.techos}" fill="#784a58" fill-opacity=".9"/><path d="${CASAS_P.reflejos}" fill="#e2c6a2" fill-opacity=".32"/>`,
  `<path d="${suave([...perfil(x => 172 + 6 * Math.sin(x / 40) + 90 * paso01((x - 70) / 180) ** 1.5 - (Math.floor(x / 3) % 3 === 0 ? u(0, 3) : 0), 3, 0.5), pw(234, 262), pw(-4, 262)])}" fill="url(#pf)"/><path d="${mancha(X0 + 50, Y0 + 182, 44, 5, 8, 0.3)}" fill="#a0a26a" fill-opacity=".28"/><path d="${[[118, 196, 4], [146, 206, 5], [168, 218, 6], [186, 232, 7]].map(([x, y, s]) => mancha(X0 + x!, Y0 + y!, s!, s! * 0.55, 7, 0.2)).join('')}" fill="#3a3a48" fill-opacity=".85"/><path d="${Array.from({ length: 12 }, () => lente(X0 + u(4, 150), Y0 + u(205, 248), u(5, 12), u(0.8, 1.5))).join('')}" fill="#25301f" fill-opacity=".55"/>`,
  `<path d="${Array.from({ length: 12 }, () => {
    const x = u(186, 232)
    const h = u(26, 64)
    const l = u(-2, 9)
    return `M${f1(X0 + x - 1)} ${Y0 + 258}Q${f1(X0 + x + l * 0.3)} ${f1(Y0 + 258 - h * 0.5)} ${f1(X0 + x + l)} ${f1(Y0 + 258 - h)}Q${f1(X0 + x + l * 0.3 + 0.8)} ${f1(Y0 + 258 - h * 0.5)} ${f1(X0 + x + 1)} ${Y0 + 258}Z`
  }).join('')}" fill="#1d2a26" fill-opacity=".85"/><path d="M${X0 + 204} ${Y0 + 206}a1.6 1.6 0 0 1 3.2 0v9a1.6 1.6 0 0 1-3.2 0ZM${X0 + 218} ${Y0 + 214}a1.6 1.6 0 0 1 3.2 0v9a1.6 1.6 0 0 1-3.2 0Z" fill="#3a2a26" fill-opacity=".9"/>`,
  `<path d="${CASAS_P.luces.map(([x, y]) => `M${f1(x)} ${f1(y)}h1.4v1.6h-1.4Z`).join('')}" fill="#ffc568"/><path d="${CASAS_P.luces.map(([x, y]) => lente(x + 0.7, 2 * (Y0 + 128.5) - y + 4, 0.6, 3)).join('')}" fill="#ffc568" fill-opacity=".6"/><path d="${[[60, 150], [132, 160], [40, 178]].map(([x, y]) => lente(X0 + x!, Y0 + y!, 7, 0.6)).join('')}" fill="#fff" fill-opacity=".6"/><circle cx="${X0 + 196}" cy="${Y0 + 46}" r="1.3" fill="#fff6e4"/><path d="${Array.from({ length: 14 }, () => punto(X0 + u(6, 130), Y0 + u(196, 248), 0.9)).join('')}" fill="#efe2f0" fill-opacity=".8"/><path d="${Array.from({ length: 8 }, () => lente(X0 + u(6, 140), Y0 + u(222, 248), u(4, 9), 0.7)).join('')}" fill="#1c2417" fill-opacity=".6"/>`,
]
const PINTURA_CIELO_HTML = `<g filter="url(#fpa)">${PINTURA_CIELO}</g>`
const AREA_P = aguada([pw(-2, -2), pw(232, -2), pw(232, 254), pw(-2, 254)], 12, 1.4)

const FUEGOS = [
  { b: [1236, 334] as P, R: 50, c: '#ffd58a', c2: '#fff3d0', d: 0 },
  { b: [1318, 252] as P, R: 56, c: '#ff93b0', c2: '#ffe2ea', d: 0.35 },
  { b: [1372, 380] as P, R: 26, c: '#94f0d6', c2: '#e6fff7', d: 0.7 },
].map(f => {
  const n = 22
  let rayos = ''
  let puntas = ''
  for (let i = 0; i < n; i++) {
    const a = ((i + u(-0.32, 0.32)) / n) * Math.PI * 2
    const l = f.R * u(0.68, 1.04)
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const w = u(1.1, 1.8)
    rayos += `M${f1(c * l * 0.3)} ${f1(s * l * 0.3)}L${f1(c * l - s * w)} ${f1(s * l + c * w)}L${f1(c * l + s * w)} ${f1(s * l - c * w)}Z`
    puntas += punto(c * l, s * l, 1.8)
  }
  const [dx, dy] = [f.b[0] - PUNTA[0], f.b[1] - PUNTA[1]]
  const ang = f1((Math.atan2(dy, dx) * 180) / Math.PI + 90)
  return { ...f, rayos, puntas, dx, dy, ang }
})

const GOTEO = Array.from({ length: 5 }, (_, i) => ({ x: f1(274 + i * 5 + u(-2, 2)), d: f1(0.95 + i * 0.12 + u(0, 0.05)), e: f1(u(0.8, 1.2)) }))

const VELERO = (() => {
  const casco = 'M-20-5L20-6.5Q17-1 11 1.6L-16 1.6Q-19.5 0-20-5Z'
  const velas = '<path d="M-.6-50Q-13-34-17-11.4L-.6-11.4Z" fill="url(#vv)"/><path d="M1.6-46L19-7Q10-8.5 2-10.5Z" fill="url(#vv)" fill-opacity=".85"/>'
  const palo = '<path d="M-.4-5.5L.1-52H.9L1.4-5.5ZM.5-11.2L-17.5-10.4V-9.4L.5-10Z" fill="#221d2e"/>'
  const barco = `${velas}${palo}<path d="${casco}" fill="#1a1729"/><path d="M-20-5L20-6.5L19.4-5.3L-19.8-3.9Z" fill="#7a6270" fill-opacity=".55"/>`
  return `<path d="${lente(-40, 1.2, 22, 0.8)}${lente(-50, 3.4, 18, 0.6)}${lente(19, 1.2, 5, 0.7)}" fill="url(#vw)"/><g transform="scale(1 -1)" opacity=".17">${barco}</g><path d="${lente(-2, 6, 18, 0.5)}${lente(4, 12, 22, 0.6)}${lente(-6, 19, 20, 0.6)}" fill="#3a3666" fill-opacity=".8"/>${barco}<use href="#vg" transform="translate(2 -18) scale(.7)"/>`
})()

const LAMINA = '<rect x="206" y="306" width="180" height="272" fill="url(#pa)"/>'
const RIZO = 'M386 484Q335 475 312 489.8Q284.7 517.3 274 578Q335.1 537.1 386 484Z'

const PIGMENTOS = ['#3a4c98', '#4a82ae', '#2c7466', '#5b7a3a', '#c7a046', '#d8bb4c', '#9a5532', '#6c4c32', '#9a3045', '#b6627c', '#5a4888', '#3b4452']
const caja = (uu: number, t: number): P => [12 + (224 - 12) * uu + (2 + (234 - 2) * uu - (12 + (224 - 12) * uu)) * t, 94 + 30 * t]
const PASTILLAS = PIGMENTOS.map((c, i) => {
  const col = i % 6
  const fil = Math.floor(i / 6)
  const [u0, u1] = [0.05 + col * 0.152, 0.05 + col * 0.152 + 0.13]
  const [t0, t1] = fil === 0 ? [0.12, 0.46] : [0.56, 0.92]
  const quad = (a: number, b: number, c0: number, c1: number) => trazo([caja(a, c0), caja(b, c0), caja(b, c1), caja(a, c1)])
  const k = 0.012
  return `<path d="${quad(u0, u1, t0, t1)}" fill="#cfc8b8" fill-opacity=".55"/><path d="${quad(u0 + k, u1 - k, t0 + 0.07, t1 - 0.06)}" fill="${c}"/>`
}).join('')

const ESQUINA = esquina('ind', 150)
const K_BRILLO = 3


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

const CSS_COMPAS =
  `.fr{transform-origin:245px 609px;animation:fr 2.5s ease-in-out 1 both}@keyframes fr{0%{transform:rotate(0)}16%{transform:rotate(9deg)}30%{transform:rotate(33deg)}40%{transform:rotate(37deg);animation-timing-function:ease-in}53%{transform:rotate(0)}61%{transform:rotate(4deg)}69%{transform:rotate(0)}76%{transform:rotate(1.2deg)}83%,100%{transform:rotate(0)}}` +
  `.fa{transform-origin:245px 609px;animation:fa 2.5s ease-in-out 1 both}@keyframes fa{0%{transform:rotate(0)}16%{transform:rotate(-9deg)}30%{transform:rotate(-33deg)}40%{transform:rotate(-37deg);animation-timing-function:ease-in}53%{transform:rotate(0)}61%{transform:rotate(-4deg)}69%{transform:rotate(0)}76%{transform:rotate(-1.2deg)}83%,100%{transform:rotate(0)}}` +
  `.fs{transform-origin:272px 566px;opacity:0;animation:fs 2.5s linear 1 both}@keyframes fs{0%,26%{transform:scaleY(.1);opacity:0}32%{opacity:.9}42%{transform:scaleY(1);opacity:.9}55%,100%{transform:scaleY(1);opacity:0}}` +
  `.fp{opacity:0;animation:fp 2.5s linear 1 both}@keyframes fp{0%,30%{opacity:0}44%{opacity:1}100%{opacity:0}}` +
  `.fd{opacity:0;animation:fd 1s cubic-bezier(.5,0,1,1) 1 both}@keyframes fd{0%{transform:translateY(0);opacity:0}6%{opacity:1}100%{transform:translateY(430px);opacity:1}}` +
  `.fh{transform-origin:296px 306px;animation:fh 2.4s ease-in-out 1 both}@keyframes fh{0%{transform:skewX(0) scaleY(1)}12%{transform:skewX(2.2deg) scaleY(.986)}24%{transform:skewX(-1.6deg) scaleY(1)}36%{transform:skewX(1.2deg) scaleY(.992)}50%{transform:skewX(-.8deg) scaleY(1)}64%{transform:skewX(.5deg) scaleY(1)}80%{transform:skewX(-.2deg) scaleY(1)}100%{transform:skewX(0) scaleY(1)}}` +
  `.fl{transform-origin:245px 229px;animation:fl 2.5s ease-in-out 1 both}@keyframes fl{0%{transform:rotate(0)}14%{transform:rotate(15deg)}30%{transform:rotate(-10deg)}46%{transform:rotate(7deg)}62%{transform:rotate(-4deg)}78%{transform:rotate(2deg)}100%{transform:rotate(0)}}` +
  `.fy{transform-origin:1460px 1012px;animation:fy 2.6s ease-in-out 1 both}@keyframes fy{0%{transform:skewX(0)}20%{transform:skewX(-8deg)}40%{transform:skewX(2deg)}58%{transform:skewX(-4deg)}78%{transform:skewX(1deg)}100%{transform:skewX(0)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], k: EscenaK, compas: Compas) {
  reglas.push(CLAWD_CSS)
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="${k.polvo}"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${polvo}`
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
    const fase = `style="animation-delay:${enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)}"`
    const cuerpo = `<g class="khq" ${fase}><use href="#k1"/></g><g class="khm" ${fase}><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g class="kho" ${fase} transform="translate(1 0)"><use href="#ko"/></g><g class="khb" ${fase}>${k.carga}</g>`
    return `<g transform="translate(${est[0]} ${est[1]})">${escalaK(KUA, PILA_HOJAS)}<g class="kh" ${fase}>${escalaK(KUA, sombra())}<g class="khc" ${fase}>${evento(escalaK(KUA, cuerpo), true)}</g></g>${escalaK(KUA, HOJA_TENDIDA)}</g>`
  }).map((h, i) => [k.estaciones[i]![1], h] as const).sort((a, b) => a[0] - b[0]).map(([, h]) => h).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)

  return principal + ayudantes
}
const TABLA = 607
const ATRIL: P = [285, TABLA]
const FRASCO_K = 265
const PALETA_K = 360
const LIENZO_K = 330
const D_TAREA = 12
const TAREA = recorrido('kt', [[0, ...ATRIL, -1], [0.05, ...ATRIL, -1], [0.1, FRASCO_K, TABLA, -1], [0.15, FRASCO_K, TABLA, 1], [0.27, PALETA_K, TABLA, 1], [0.37, PALETA_K, TABLA, -1], [0.43, LIENZO_K, TABLA, -1], [0.66, LIENZO_K, TABLA, -1], [0.74, FRASCO_K, TABLA, -1], [0.86, FRASCO_K, TABLA, 1], [0.92, ...ATRIL, 1], [0.95, ...ATRIL, -1], [1, ...ATRIL, -1]], D_TAREA)
const GIRO_KF = [[0, -33], [15, -33], [20, -21], [27, -21], [30, -110], [34, -110], [37, -21], [43, -21], [46, -13], [49, -21], [52, -13], [55, -21], [58, -12], [61, -21], [74, -21], [77, -33], [100, -33]]
const PINCEL_KF = [[0, 0], [10, 0], [13, 1], [84, 1], [86, 0], [100, 0]]
const PUNTA_KF = [[0, 0], [29, 0], [31, 1], [78, 1], [82, 0], [100, 0]]
const PINCELADAS = ['M289 566q5-2.4 11-.6q-5 1.4-11 .6Z', 'M292 571q4-1.6 9 .4q-4 1-9-.4Z', 'M287 561q4-1.8 8-.2q-4 1.2-8 .2Z']
const TRAZO_KF = PINCELADAS.map((_, i) => [[0, 0], [46 + i * 6, 0], [48 + i * 6, 0.75], [95, 0], [100, 0]])
const opa = ([o]: number[]) => `opacity:${o}`
const pincel = (punta: string) => `<path d="M-.3 1h.6v-6h-.6z" fill="#6b4a2c"/><path d="M-.35-5h.7v-1.4h-.7z" fill="#b9b3a6"/><path d="M-.4-6.4h.8l-.4-2.6z" fill="#3a2c22"/><path ${punta} d="M-.4-6.4h.8l-.4-2.6z" fill="#5b6fc0"/>`
const enMano = ([x, y]: P, a: number, o: number) => `transform:translate(${+(x - 23.4).toFixed(1)}px,${y - 16}px) rotate(${+a.toFixed(1)}deg);opacity:${+o.toFixed(2)}`
const FRASCO_P: P = [FRASCO_K, TABLA]
const CLAWD_ATRIL: EscenaK = {
  reposo: ATRIL,
  chat: 1,
  dur: D_TAREA,
  tarea: TAREA,
  css:
    `.ktp{transform-origin:0 0;animation:ktp ${D_TAREA}s linear infinite}@keyframes ktp{${kfs(GIRO_KF, ([a]) => `transform:rotate(${a}deg)`)}}` +
    `.ktk{animation:ktk ${D_TAREA}s linear infinite}@keyframes ktk{${kfs(PINCEL_KF, opa)}}` +
    `.ktn{animation:ktn ${D_TAREA}s linear infinite}@keyframes ktn{${kfs(PUNTA_KF, opa)}}` +
    TRAZO_KF.map((kf, i) => `.ktr${i}{animation:ktr${i} ${D_TAREA}s linear infinite}@keyframes ktr${i}{${kfs(kf, opa)}}`).join(''),
  mano: `<g class="ktk" transform="translate(1.2 5)"><g class="ktp">${pincel('class="ktn"')}</g></g>`,
  suelto: `<g fill="#8f9ad6">${PINCELADAS.map((d, i) => `<path class="ktr${i}" d="${d}" opacity="0"/>`).join('')}</g>`,
  paso: f => (muestra(PINCEL_KF, f)[0]! > 0 ? FRASCO_P : null),
  suelta: (f, d1, t) => {
    const a = muestra(GIRO_KF, f)[0]!
    const o = muestra(PINCEL_KF, f)[0]!
    const trazos = PINCELADAS.map((d, i) => [d, muestra(TRAZO_KF[i]!, f)[0]!] as const).filter(([, v]) => v > 0)
    return {
      frente:
        `<g class="kvb"><g transform="scale(${KU})">${pincel(`opacity="${+muestra(PUNTA_KF, f)[0]!.toFixed(2)}"`)}</g></g>` +
        (trazos.length ? `<g class="kvs" fill="#8f9ad6">${trazos.map(([d, v]) => `<path d="${d}" opacity="${+v.toFixed(2)}"/>`).join('')}</g>` : ''),
      css:
        unaVez('kvb', t, [[0, enMano(TAREA.lugar(f), a, o)], [d1, enMano(FRASCO_P, a, o)], [d1 + 0.3, enMano(FRASCO_P, -33, o)], [d1 + 0.7, enMano(FRASCO_P, -33, 0)]]) +
        (trazos.length ? unaVez('kvs', t, [[0, 'opacity:1'], [1.5, 'opacity:0']]) : ''),
      fin: Math.max(d1 + 0.7, trazos.length ? 1.5 : 0),
    }
  },
  estaciones: [[96, 750], [152, 768], [212, 750]],
  salida: -60,
  carga: '<use href="#khj"/>',
  polvo: '#c9b9a0',
}
const DEFS_HOJA = '<g id="khj"><path d="M3-2.4h11v2.4H3z" fill="#e8e2d0"/><path d="M5-1.8h4v1H5z" fill="#8f9ad6" fill-opacity=".7"/></g>'
// Ciclo del ayudante: orea su hoja recién pintada, la tiende en el pasto a secar, retrocede a su pila, toma la siguiente y vuelve.
const D_AYUDA = 6
const hojaEn = (x: number, y: number, e = 0.55) => `<use href="#khj" transform="translate(${x} ${y})skewX(-40)scale(1 ${e})translate(-8.5 0)"/>`
const PILA_HOJAS = hojaEn(-6, 9.57) + hojaEn(-6.6, 8.97) + hojaEn(-6.3, 8.37)
const HOJA_TENDIDA = hojaEn(9.4, 12.6, 0.7)
const FAENA = recorrido('kh', [[0, 0, 0, 1], [0.34, 0, 0, 1], [0.35, 0, 0, -1], [0.37, 0, 0, -1], [0.44, -6, 0, -1], [0.55, -6, 0, -1], [0.56, -6, 0, 1], [0.57, -6, 0, 1], [0.65, 0, 0, 1], [1, 0, 0, 1]], D_AYUDA)
const enAlto = (x: number, y: number, r: number, e: number, o = 1, k = 0) => `transform:translate(${x}px,${y}px) rotate(${r}deg) skewX(${k}deg) scale(1,${e});opacity:${o}`
const CSS_AYUDA =
  FAENA.css +
  `.khc{animation:khc ${D_AYUDA}s ease-in-out infinite}@keyframes khc{0%,24%{transform:none}28%,31%{transform:scale(1.06,.88)}34%,45%{transform:none}48%,50%{transform:scale(1.06,.88)}53%,100%{transform:none}}` +
  `.khb{transform-origin:8.5px 0;animation:khb ${D_AYUDA}s ease-in-out infinite}@keyframes khb{0%,8%{${enAlto(0, 0, 0, 1)}}11%{${enAlto(0, -1.5, -14, 1)}}14%{${enAlto(0, -1.5, 12, 1)}}17%{${enAlto(0, -1.5, -12, 1)}}20%{${enAlto(0, -1.5, 10, 1)}}23%{${enAlto(0, -0.5, 0, 1)}}26%{${enAlto(1.5, 5.5, 10, 0.8, 1, -15)}}30%,33.9%{${enAlto(0.9, 12.6, 0, 0.7, 1, -40)}}34%,45.9%{${enAlto(-12.2, 8.37, 0, 0.55, 0, -40)}}46%{${enAlto(-12.2, 8.37, 0, 0.55, 1, -40)}}49%{${enAlto(-9, 5, -8, 0.7, 1, -15)}}53%,100%{${enAlto(0, 0, 0, 1)}}}`

export function acuarela(s: Estado, ahoraMs: number): string {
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
  const w1 = s.trabajando ? 1 : 0
  const w0 = s.trabajoAntes
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const reglas: string[] = []
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + CSS_COMPAS)
  const calma = sosiego(s, ahoraMs, reglas, [[0, 0.35]])

  const c = unidad(s.contexto, 3)
  const cA = unidad(hayC ? s.contextoAntes : s.contexto, 3)
  const n = unidad(s.limite, 0)
  const nA = unidad(hayL ? s.limiteAntes : s.limite, 0)

  const escala = (v: number) => (1 - 0.62 * v ** 1.8).toFixed(4)
  const brillo = (v: number) => (1 - 0.94 * v ** 2.2).toFixed(4)
  const estrellasOp = (v: number) => (0.12 + 0.88 * v).toFixed(4)
  if (nA !== n) reglas.push(pasoL('xg', `transform:scaleY(${escala(nA)});opacity:${brillo(nA)}`), pasoL('xv', `opacity:${nA.toFixed(4)}`), pasoL('xe', `opacity:${estrellasOp(nA)}`), pasoL('xb', `opacity:${brillo(nA)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))

  const estrellas = ESTRELLAS.map(e => `<path class="es" d="${e.p}" style="${fase(e.D, 1, e.d, 2)}"/>`).join('')
  const resplandor = (cy: number, rx: number, ry: number, op = 1, oy = cy) =>
    `<g class="xg" style="transform-origin:${GX}px ${oy}px;transform:scaleY(${escala(n)})" opacity="${brillo(n)}"><ellipse cx="${GX}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#gw)" opacity="${op}"/><ellipse cx="${GX}" cy="${cy + 30}" rx="${rx * 0.42}" ry="${ry * 0.34}" fill="url(#gw)" opacity="${op}"/></g>`

  const vi = unionItems(VENTANAS.length - SIEMPRE, n, nA, n !== nA)
  if (vi.total > vi.desde) reglas.push(vi.sale ? pasoL('xwo', 'opacity:1') : pasoL('xwi', 'opacity:0'))
  const estela = (cx: number, y0: number, largo: number, e: number, semilla: number) => {
    const tira = (k0: number, k1: number) =>
      Array.from({ length: k1 - k0 }, (_, j) => {
        const k = k0 + j
        return lente(cx + 0.9 * Math.sin(semilla * 1.7 + k * 2.3), y0 + largo * (k / 7) ** 1.15 + 0.8 * Math.sin(semilla + k * 1.9), (1.5 + 0.55 * k + 0.5 * Math.sin(semilla * 0.9 + k)) * e, 0.9 + 0.1 * k)
      }).join('')
    return `<g class="sv" style="${fase(2.6 + (semilla % 1.4), K_BRILLO, semilla % 3, 2)}"><path d="${tira(0, 3)}" fill="#ffc878" fill-opacity=".8"/><path d="${tira(3, 8)}" fill="#ffb870" fill-opacity=".38"/></g>`
  }
  const ventana = ([x, y, e]: [number, number, number]) => `<use href="#vg" transform="translate(${x} ${y}) scale(${e})"/>${estela(x + 1.5 * e, 2 * AGUA - y - 4 * e + 2, Math.max(14, (AGUA - y) * 0.95), e, x)}`
  const ventanas = VENTANAS.slice(0, SIEMPRE + vi.total)
    .map((v, i) => {
      const k = i - SIEMPRE
      return k < vi.desde ? ventana(v) : vi.sale ? `<g class="xwo" opacity="0">${ventana(v)}</g>` : `<g class="xwi">${ventana(v)}</g>`
    })
    .join('')

  const pi = unionItems(PINTURA.length, c, cA, c !== cA)
  if (pi.total > pi.desde) reglas.push(pi.sale ? pasoC('xpo', 'opacity:1') : pasoC('xpi', 'opacity:0'))
  const capa = (html: string) => `<g transform="matrix(.704 0 0 .704 51.67 168.54)"><g filter="url(#fpa)"><g clip-path="url(#kp)">${html}</g></g></g>`
  const compacta = ev === 'compacta'
  const viejas = Math.round(cA * PINTURA.length)
  const capaN = (i: number) => (compacta ? `<use href="#pk${i}"/>` : capa(PINTURA[i]!))
  const capas = PINTURA.slice(0, pi.total)
    .map((_, i) => (i < pi.desde ? capaN(i) : pi.sale ? `<g class="xpo" opacity="0">${capaN(i)}</g>` : `<g class="xpi">${capaN(i)}</g>`))
    .join('')

  const ret = (d = 0) => `animation-delay:${retraso(d)}`
  const gota =
    ev === 'fugaz'
      ? `<g transform="translate(270 372)"><path class="gt" style="${ret()}" d="M-.9 0Q0-1.4.9 0L1.5 226Q0 229-1.5 226Z" fill="#e6edf8" fill-opacity=".24"/><g class="gd" style="${ret()}"><path d="M0-4.6Q2.7 0 2.7 1.6A2.7 2.7 0 0 1-2.7 1.6Q-2.7 0 0-4.6Z" fill="#dce7f5" fill-opacity=".85"/><circle cx="-.9" cy=".8" r=".8" fill="#fff"/></g></g>`
      : ''
  const salpicon = ev === 'fugaz' ? `<g transform="translate(272 604)"><g class="gs" style="${ret()}"><ellipse rx="6" ry="1.5" fill="#d8e2f2" fill-opacity=".7"/><path d="M-5-1l-2-4M5-1l2-4M0-1.5v-5" stroke="#d8e2f2" stroke-width="1" stroke-linecap="round"/></g></g>` : ''

  const fuegos = (reflejo: boolean) =>
    FUEGOS.map(
      (f, i) =>
        `<g transform="translate(${PUNTA[0]} ${PUNTA[1]})"><g class="rk" style="--dx:${f.dx}px;--dy:${f.dy}px;${ret(f.d)}"><g transform="rotate(${f.ang})"><path d="M-1.2 0L0 26L1.2 0Z" fill="${f.c}" fill-opacity=".6"/><circle r="2" fill="${f.c2}"/></g></g></g>` +
        `<g transform="translate(${f.b[0]} ${f.b[1]})"><g class="bu" style="${ret(f.d)}"><circle r="${f.R * 0.5}" fill="url(#fg${reflejo ? 'r' : ''})" opacity=".35"/><use href="#fw${i}"/></g></g>`,
    ).join('')
  const cielo = ev === 'cometa' ? `<defs>${FUEGOS.map((f, i) => `<g id="fw${i}"><path d="${f.rayos}" fill="${f.c}"/><path d="${f.puntas}" fill="${f.c2}"/></g>`).join('')}</defs>` + fuegos(false) : ''
  const reflejoFuegos = ev === 'cometa' ? `<g mask="url(#kl)"><g transform="matrix(1 0 0 -1 0 ${2 * AGUA})" opacity=".45">${fuegos(true)}</g><ellipse class="fx" style="${ret()}" cx="1300" cy="590" rx="220" ry="50" fill="url(#gx)"/></g>` : ''

  const rafaga = ev === 'rayo'
  const cls = (k: string, d = 0) => (rafaga ? ` class="${k} ${compas.en(k, d)}"` : '')
  const goteo = rafaga
    ? `<path class="fs ${compas.en('fs', 0.1)}" d="M271 566Q278 566 282 576Q286 590 290 604Q284 606 280 602Q277 586 273 574Z" fill="#9fb0d4" fill-opacity=".75"/><ellipse class="fp ${compas.en('fp', 0.1)}" cx="288" cy="607" rx="16" ry="3" fill="#8e9ec4" fill-opacity=".55"/>` +
      GOTEO.map(k => `<g transform="translate(${k.x} 614)"><g class="fd ${compas.en('fd', k.d)}"><path d="M0 0Q${k.e * 1.6} ${4 * k.e} ${k.e * 1.6} ${6 * k.e}A${k.e * 1.6} ${k.e * 1.6} 0 0 1-${k.e * 1.6} ${6 * k.e}Q-${k.e * 1.6} ${4 * k.e} 0 0Z" fill="#b6c4e2" fill-opacity=".85"/></g></g>`).join('')
    : ''

  const luzFarol = `<circle cx="245" cy="258" r="66" fill="url(#lh)"/><rect x="235" y="246" width="20" height="30" fill="#ffc06a" fill-opacity=".42"/><g class="ll" style="${fase(1.1, 1, 0, 2)}"><path d="M245 249Q249 255 248 259A3 3 0 0 1 242 259Q241 255 245 249Z" fill="#ffd98e"/><path d="M245 253Q247 257 246.4 259A1.4 1.4 0 0 1 243.6 259Q243 257 245 253Z" fill="#fff4cf"/></g>`
  const farol = `<g${cls('fl')}><path d="M237 244Q245 223 253 244" fill="none" stroke="#6f7382" stroke-width="1.3"/><rect x="235" y="244" width="20" height="32" fill="#9aa6c2" fill-opacity=".16"/><rect x="241" y="262" width="8" height="14" fill="#d6ccb6" fill-opacity=".8"/><path d="M245 262v-3" stroke="#2a2a30" stroke-width=".8"/><g class="xt" opacity="${w1}">${luzFarol}</g><path d="M235 244h1.6v32H235ZM244.2 244h1.6v32h-1.6ZM253.4 244h1.6v32h-1.6Z" fill="#262832"/><path d="M232 245H258L254 238Q245 232 236 238Z" fill="#2b2d37"/><circle cx="245" cy="233" r="1.8" fill="#2b2d37"/><path d="M231 276H259L257 283H233Z" fill="#2b2d37"/><path d="M234 277.5H256" stroke="#4a4d5a" stroke-width=".8"/></g>`
  const polilla = (k: string, j: string, Dx: number, Dy: number, d: number) =>
    `<g transform="translate(245 258)"><g class="${k}" style="${fase(Dx, 1, d, 2)}"><g class="${j}" style="${fase(Dy, 1, d * 1.7, 2)}"><g class="mw" style="${fase(0.22, 1, d, 2)}"><path d="M0 0L-5.5-3.5Q-6.5 1-1 1.6ZM0 0L5.5-3.5Q6.5 1 1 1.6Z" fill="#e2d9c6" fill-opacity=".9"/></g><ellipse rx=".9" ry="2.4" fill="#8b8270"/></g></g></g>`
  const polillas = s.trabajando || hayTrabajo ? `<g class="xt" opacity="${w1}">${polilla('mxa', 'mya', 3.4, 2.3, 0.4)}${polilla('mxb', 'myb', 2.7, 3.9, 1.9)}</g>` : ''

  const tablero = `<path d="M196 300Q196 296 200 296H392Q396 296 396 300V601H196Z" fill="url(#mt)"/><g class="xt" opacity="${w1}"><path d="M196 296H396V621H176V612L186 600H196Z" fill="url(#lz)"/></g>`
  const grano = `<rect x="206" y="306" width="180" height="272" filter="url(#gra)" opacity=".65"/><g class="xt" opacity="${w1}"><rect x="206" y="306" width="180" height="272" fill="url(#lz)"/></g>`
  const pintado = compacta ? `<g class="na" style="${ret()}">${PINTURA_CIELO_HTML}</g><g class="nb" style="${ret()}">${capas}</g>` : PINTURA_CIELO_HTML + capas
  const hoja = `<g${cls('fh')}>${LAMINA}${pintado}${grano}${gota}</g>`
  const fq = (d: string) => `<g class="fq" style="${ret()}">${d}</g>`
  const sombraRizo = fq(`<path d="${RIZO}" transform="translate(-4 -5)" fill="#0a0a16" fill-opacity=".5" filter="url(#fb4)"/>`)
  const rizo = fq(`<path d="${RIZO}" fill="url(#qr)"/>`)
  const sombraHueco = `<path class="fq" style="${ret()}" d="M386 578H274L386 484Z" fill="url(#qs)"/>`
  const arranque = compacta
    ? `<defs>${PINTURA.slice(0, Math.max(viejas, pi.total)).map((h, i) => `<g id="pk${i}">${capa(h)}</g>`).join('')}<g id="pv">${LAMINA}${PINTURA_CIELO_HTML}${PINTURA.slice(0, viejas).map((_, i) => `<use href="#pk${i}"/>`).join('')}</g><clipPath id="kq"><path d="M200 300H392V479L266.8 584H200Z"/></clipPath></defs>` +
      `<g class="sx" style="${ret()}">${sombraHueco}</g>` +
      `<g class="v1" style="${ret()}"><use href="#pv"/><path class="fq" style="${ret()}" d="M386 578H274L386 484Z" fill="url(#qp)"/>${grano}${sombraHueco}${sombraRizo}${rizo}</g>` +
      `<g class="v2" style="${ret()}"><g class="lv" style="${ret()}"><g clip-path="url(#kq)"><use href="#pv"/>${grano}${sombraRizo}</g>${rizo}</g></g>`
    : ''
  // Tests: el farol del muelle se tiñe de verde o destella en rojo, como una luz de puerto.
  const colorPuerto = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (colorPuerto)
    reglas.push(
      ev === 'aprueba'
        ? '.tz{opacity:0;animation:tz 2.4s ease-in-out 1 both}@keyframes tz{0%{opacity:0}28%,52%{opacity:1}100%{opacity:0}}'
        : '.tz{opacity:0;animation:tz 2.4s ease-in-out 1 both}@keyframes tz{0%{opacity:0}8%,18%{opacity:1}28%{opacity:.08}38%,50%{opacity:1}74%,100%{opacity:0}}',
    )
  const puerto = colorPuerto
    ? `<defs><radialGradient id="tzg"><stop offset="0" stop-color="${colorPuerto}" stop-opacity=".7"/><stop offset=".3" stop-color="${colorPuerto}" stop-opacity=".2"/><stop offset="1" stop-color="${colorPuerto}" stop-opacity="0"/></radialGradient></defs><g class="tz" style="${ret()}"><circle cx="1284.6" cy="559.6" r="26" fill="url(#tzg)"/><ellipse cx="1286" cy="662" rx="8" ry="26" fill="url(#tzg)" opacity=".7"/>${estela(1285, 646, 30, 0.9, 1284).replace(/#ffc878|#ffb870/g, colorPuerto)}<path d="M1283.4 558h2.4v3.2h-2.4Z" fill="${colorPuerto}"/></g>`
    : ''
  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(245 258)', 135, `<path d="M-10-12h20v30h-20Z" fill="${AMBAR}" fill-opacity=".45"/><path d="M0-9Q4-3 3 1A3 3 0 0 1-3 1Q-4-3 0-9Z" fill="#fff0cc"/>`)
  const velero = ev === 'envio' ? `<g class="vb" style="${ret()}"><g class="vo" style="${ret()}">${VELERO}${estela(3, 13, 16, 0.7, 7)}</g></g>` : ''
  const pinzas = [240, 352].map(x => `<path d="M${x - 9} 301H${x + 9}L${x + 7} 314H${x - 7}Z" fill="#17181d"/><path d="M${x - 6} 301L${x - 4} 290H${x + 4}L${x + 6} 301" fill="none" stroke="#9ca1ae" stroke-width="1.4"/><path d="M${x - 7} 303H${x + 7}" stroke="#3a3c46" stroke-width="1"/>`).join('')
  const bandeja = `<path d="M186 600H406L416 612H176Z" fill="#5a4231"/><path d="M176 612H416V621H176Z" fill="#3a2a1d"/><path d="M176 612H416" stroke="#7a5c43" stroke-opacity=".5" stroke-width="1"/>`
  const paleta = `<path d="M302 601H388L390 609H300Z" fill="#b9b7c3"/><path d="M300 609H390V613H300Z" fill="#6b6a78"/><ellipse cx="314" cy="605" rx="8" ry="2.2" fill="#3a4f98" fill-opacity=".8"/><ellipse cx="335" cy="605.4" rx="7" ry="2" fill="#a0583a" fill-opacity=".75"/><ellipse cx="355" cy="604.8" rx="8" ry="2.2" fill="#c7a250" fill-opacity=".7"/><ellipse cx="375" cy="605" rx="6" ry="2" fill="#9a3550" fill-opacity=".7"/>`
  const pinceles = `<path d="M224 596L206.4 508L209.6 507.4L227.4 595.4Z" fill="#6a2a2c"/><path d="M229 597L251 519.6L254 520.4L232.4 597.6Z" fill="#1b1c22"/><path d="M226 598L220.4 526L223 525.8L229 598Z" fill="#8a6640"/>`
  const frasco = `<g${cls('fr')}>${pinceles}<g clip-path="url(#kf)"><g${cls('fa')}><rect x="192" y="569" width="70" height="50" fill="#5d6890" fill-opacity=".62"/><ellipse cx="226" cy="569" rx="18" ry="3" fill="#8e95ba" fill-opacity=".75"/></g></g><path d="M208 559C207 566 207 590 207 600Q207 610 226 610Q245 610 245 600C245 590 245 566 244 559Z" fill="url(#vd)"/><ellipse cx="226" cy="559" rx="18" ry="3.6" fill="#c9d3e6" fill-opacity=".3"/><ellipse cx="226" cy="559.4" rx="16" ry="2.8" fill="#1d2338" fill-opacity=".35"/><path d="M210.5 566Q209.6 584 210.5 602" stroke="#e6ecf7" stroke-opacity=".45" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`
  const patas = `<path d="M293 624L299 624L322 934L314 934Z" fill="#33251a"/><ellipse cx="318" cy="935" rx="12" ry="3" fill="#06080c" opacity=".5"/><path d="${BRIZNAS}" fill="#121822"/><path d="M285 624L294 624L140 1040L126 1040Z" fill="url(#mp)"/><path d="M300 624L309 624L470 1040L456 1040Z" fill="url(#mp)"/><path d="M210 820L221 822L218 830L207 828ZM374 820L385 818L388 826L377 828Z" fill="#8c744a"/><path d="M280 619H314V634H280Z" fill="#2a1d14"/>`
  const mastil = `<path d="M292 222H300V300H292Z" fill="#3e2d20"/><path d="M243 224H296V227.5H243Z" fill="#5c6070"/><path d="M245 227.5V231Q245 233 247 233" fill="none" stroke="#5c6070" stroke-width="1.3"/><path d="M286 286H306V303H286Z" fill="#2d2118"/><circle cx="296" cy="292" r="3.2" fill="#8c744a"/>`

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="214" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="214" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const indicador = `<g class="ind"><path d="M4 6Q4 0 10 0H226Q232 0 232 6V94H4Z" fill="url(#ma)"/><path d="M13 13Q13 9 17 9H219Q223 9 223 13V84H13Z" fill="#24170e" fill-opacity=".62"/><path d="M13 9H223V20Q118 14 13 20Z" fill="#000" fill-opacity=".18"/><path d="M24 50C80 48 150 52 212 50" stroke="#c9a676" stroke-opacity=".3" stroke-width="1" fill="none"/>
<text x="24" y="38" class="et">${etq.contexto}</text>${valor(40, s.contexto, s.contextoTxt, 0, fundeC)}<text x="24" y="72" class="et">${etq.limite}</text>${valor(74, s.limite, s.limiteTxt, 1, fundeL)}
<path d="M12 94H224L234 124H2Z" fill="#2a1c12"/>${PASTILLAS}<path d="M30 89h16v8H30ZM190 89h16v8h-16Z" fill="#a88a52"/><path d="M2 124H234V190H2Z" fill="url(#mf)"/><path d="M2 124H234V127H2Z" fill="#8a6440" fill-opacity=".6"/><path d="M111 125h14v9h-14Z" fill="#b39258"/></g>`

  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, CLAWD_ATRIL, compas) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const cFy = cls('fy')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') + (s.ayudantes || s.ayudantesAntes ? DEFS_HOJA : '') : ''}
<linearGradient id="ci" x1="0" y1="0" x2="0" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#070b24"/><stop offset=".3" stop-color="#111a48"/><stop offset=".52" stop-color="#212c66"/><stop offset=".68" stop-color="#363c7c"/><stop offset=".8" stop-color="#584e88"/><stop offset=".9" stop-color="#8e668c"/><stop offset=".97" stop-color="#bf8088"/><stop offset="1" stop-color="#d29486"/></linearGradient>
<radialGradient id="gw"><stop offset="0" stop-color="#ffdcaa"/><stop offset=".22" stop-color="#f8ae88" stop-opacity=".66"/><stop offset=".55" stop-color="#c47a90" stop-opacity=".24"/><stop offset="1" stop-color="#c27890" stop-opacity="0"/></radialGradient>
<linearGradient id="nb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2c60" stop-opacity=".9"/><stop offset=".55" stop-color="#6c5888" stop-opacity=".9"/><stop offset="1" stop-color="#ffb698"/></linearGradient>
<linearGradient id="nb2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2250" stop-opacity=".85"/><stop offset="1" stop-color="#7c6896" stop-opacity=".9"/></linearGradient>
<radialGradient id="br"><stop offset="0" stop-color="#a896b6" stop-opacity=".3"/><stop offset="1" stop-color="#a896b6" stop-opacity="0"/></radialGradient>
<linearGradient id="gc" x1="0" y1="440" x2="0" y2="535" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1b1e3c"/><stop offset="1" stop-color="#14172f"/></linearGradient>
<linearGradient id="te" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c3c60"/><stop offset="1" stop-color="#1a1b34"/></linearGradient>
<radialGradient id="lg"><stop offset="0" stop-color="#ffbf72" stop-opacity=".28"/><stop offset="1" stop-color="#ffbf72" stop-opacity="0"/></radialGradient>
<radialGradient id="pgw"><stop offset="0" stop-color="#ffd8b0" stop-opacity=".8"/><stop offset=".5" stop-color="#f3a890" stop-opacity=".35"/><stop offset="1" stop-color="#f3a890" stop-opacity="0"/></radialGradient>
<radialGradient id="pvl"><stop offset="0" stop-color="#2f4590" stop-opacity=".22"/><stop offset="1" stop-color="#2f4590" stop-opacity="0"/></radialGradient><radialGradient id="pbl"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="nv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02040b" stop-opacity=".9"/><stop offset="1" stop-color="#070b20" stop-opacity=".72"/></linearGradient>
<linearGradient id="ga" x1="0" y1="320" x2="0" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3b3f70"/><stop offset="1" stop-color="#30345f"/></linearGradient>
<linearGradient id="gb" x1="0" y1="400" x2="0" y2="530" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2c3159"/><stop offset="1" stop-color="#1f2447"/></linearGradient>
<linearGradient id="bz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d406f" stop-opacity="0"/><stop offset="1" stop-color="#3d406f" stop-opacity=".7"/></linearGradient>
<linearGradient id="bz2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3159" stop-opacity="0"/><stop offset="1" stop-color="#2c3159" stop-opacity=".75"/></linearGradient>
<linearGradient id="la" x1="0" y1="${AGUA}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7c6488"/><stop offset=".08" stop-color="#554a7a"/><stop offset=".3" stop-color="#323766"/><stop offset="1" stop-color="#151a3a"/></linearGradient>
<linearGradient id="sl" x1="0" y1="690" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1b2533"/><stop offset=".35" stop-color="#121a26"/><stop offset="1" stop-color="#090c13"/></linearGradient>
<g id="vg"><circle cx="1.5" cy="2" r="9" fill="url(#vh)"/><rect width="3" height="4" fill="#ffcf7c"/></g><radialGradient id="vh"><stop offset="0" stop-color="#ffb35a" stop-opacity=".5"/><stop offset="1" stop-color="#ffb35a" stop-opacity="0"/></radialGradient>
<radialGradient id="fg"><stop offset="0" stop-color="#fff2d8" stop-opacity=".5"/><stop offset="1" stop-color="#ffd6b0" stop-opacity="0"/></radialGradient>
<radialGradient id="fgr"><stop offset="0" stop-color="#fff2d8" stop-opacity=".35"/><stop offset="1" stop-color="#ffd6b0" stop-opacity="0"/></radialGradient>
<radialGradient id="gx"><stop offset="0" stop-color="#ffd2b0" stop-opacity=".22"/><stop offset="1" stop-color="#ffd2b0" stop-opacity="0"/></radialGradient>
<radialGradient id="lh"><stop offset="0" stop-color="#ffd08a" stop-opacity=".55"/><stop offset=".35" stop-color="#ffb866" stop-opacity=".2"/><stop offset="1" stop-color="#ffb866" stop-opacity="0"/></radialGradient>
<radialGradient id="lz" cx="245" cy="300" r="250" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffc47c" stop-opacity=".4"/><stop offset=".5" stop-color="#ffb870" stop-opacity=".16"/><stop offset="1" stop-color="#ffb870" stop-opacity="0"/></radialGradient>
<linearGradient id="pa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#aeadbf"/><stop offset="1" stop-color="#9697ac"/></linearGradient>
<linearGradient id="pc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34509e" stop-opacity=".9"/><stop offset=".4" stop-color="#6f7cc0" stop-opacity=".8"/><stop offset=".7" stop-color="#b58cb0" stop-opacity=".76"/><stop offset=".88" stop-color="#e8a596" stop-opacity=".76"/><stop offset="1" stop-color="#f2c09e" stop-opacity=".6"/></linearGradient>
<linearGradient id="pm" x1="0" y1="${Y0 + 70}" x2="0" y2="${Y0 + 136}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6b6aa6" stop-opacity=".9"/><stop offset="1" stop-color="#6b6aa6" stop-opacity=".3"/></linearGradient>
<linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfa8b2" stop-opacity=".78"/><stop offset=".3" stop-color="#7a8bbd" stop-opacity=".82"/><stop offset="1" stop-color="#47598f" stop-opacity=".9"/></linearGradient>
<linearGradient id="pf" x1="0" y1="${Y0 + 176}" x2="0" y2="${Y0 + 252}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#66744c" stop-opacity=".9"/><stop offset="1" stop-color="#2e3a2a" stop-opacity=".95"/></linearGradient>
<linearGradient id="mt" x1="0" y1="296" x2="0" y2="601" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5b4331"/><stop offset="1" stop-color="#46321f"/></linearGradient>
<linearGradient id="mp" x1="0" y1="620" x2="0" y2="1040" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4a3626"/><stop offset="1" stop-color="#2a1e15"/></linearGradient>
<linearGradient id="vd" x1="207" y1="0" x2="245" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#cdd8ec" stop-opacity=".34"/><stop offset=".22" stop-color="#cdd8ec" stop-opacity=".08"/><stop offset=".78" stop-color="#cdd8ec" stop-opacity=".08"/><stop offset="1" stop-color="#cdd8ec" stop-opacity=".3"/></linearGradient>
<linearGradient id="ma" x1="0" y1="0" x2="0" y2="94" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6e4c30"/><stop offset="1" stop-color="#553923"/></linearGradient>
<linearGradient id="mf" x1="0" y1="124" x2="0" y2="170" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5c3f27"/><stop offset="1" stop-color="#3c2817"/></linearGradient>
<clipPath id="kp"><path d="${AREA_P}"/></clipPath>
<path id="su" d="${SUELO}"/>${FRANJA.map((d, i) => `<path id="h${i}" d="${d}"/>`).join('')}${DEFS_PIEDRAS}<path id="or" d="${ORILLA.bosque}"/><path id="mA" d="${LEJOS.masa}"/><path id="mB" d="${CERCA.masa}"/><clipPath id="kcb"><use href="#mB"/></clipPath><mask id="kl"><rect y="${AGUA}" width="1600" height="480" fill="#fff"/><use href="#su" fill="#000"/></mask>
<clipPath id="kv"><use href="#mA"/></clipPath>
<clipPath id="kf"><path d="M209 559C208 566 208 590 208 600Q208 609 226 609Q244 609 244 600C244 590 244 566 243 559Z"/></clipPath>
${compacta ? `<linearGradient id="qr" x1="337" y1="528" x2="306" y2="482" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d0cad6"/><stop offset=".3" stop-color="#b3afc2"/><stop offset="1" stop-color="#7f7c96"/></linearGradient><linearGradient id="qp" x1="206" y1="306" x2="386" y2="578" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#aeadbf"/><stop offset="1" stop-color="#9697ac"/></linearGradient><linearGradient id="qs" x1="386" y1="578" x2="340" y2="523" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0c0b18" stop-opacity="0"/><stop offset=".6" stop-color="#0c0b18" stop-opacity=".1"/><stop offset="1" stop-color="#0c0b18" stop-opacity=".34"/></linearGradient>` : ''}${ev === 'envio' ? `<linearGradient id="vv" x1="0" y1="-50" x2="0" y2="-8" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4a4870"/><stop offset=".55" stop-color="#7c7194"/><stop offset="1" stop-color="#c79e86"/></linearGradient><linearGradient id="vw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c8bce0" stop-opacity="0"/><stop offset="1" stop-color="#c8bce0" stop-opacity=".5"/></linearGradient>` : ''}
<filter id="fpa" x="-.05" y="-.05" width="1.1" height="1.1"><feGaussianBlur stdDeviation=".7"/></filter>
<filter id="fre" x="-.05" y="-.2" width="1.1" height="1.4"><feGaussianBlur stdDeviation=".6 1.8"/></filter>
<filter id="fri" x="-.05" y="-.05" width="1.1" height="1.1"><feGaussianBlur stdDeviation="1.6 .7"/></filter>
<filter id="fca" x="-.3" y="-.1" width="1.6" height="1.2"><feGaussianBlur stdDeviation="26 12"/></filter>
<linearGradient id="ca" x1="0" y1="600" x2="0" y2="960" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e59a8e" stop-opacity=".2"/><stop offset=".4" stop-color="#c98299" stop-opacity=".11"/><stop offset="1" stop-color="#a5709c" stop-opacity="0"/></linearGradient>
<filter id="fnu" x="-.05" y="-.5" width="1.1" height="2"><feGaussianBlur stdDeviation="1"/></filter>
<filter id="fb4" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="gra" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .16  0 0 0 0 .24  1.7 0 0 0 -.78"/></filter>
</defs><style>
.es{fill:#fff;animation-name:es;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes es{from{opacity:.2}to{opacity:1}}
.sh{animation-name:sh;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sh{from{opacity:.12}to{opacity:1}}
.sv{animation-name:sv;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sv{from{opacity:.62}to{opacity:1}}
.ll{transform-origin:245px 259px;animation-name:ll;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ll{from{transform:scale(1,1)}to{transform:scale(.9,.84)}}
.mxa,.mxb,.mya,.myb,.mw{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}
.mxa{animation-name:mxa}@keyframes mxa{from{transform:translateX(-36px)}to{transform:translateX(34px)}}
.mxb{animation-name:mxb}@keyframes mxb{from{transform:translateX(30px)}to{transform:translateX(-26px)}}
.mya{animation-name:mya}@keyframes mya{from{transform:translateY(-30px)}to{transform:translateY(22px)}}
.myb{animation-name:myb}@keyframes myb{from{transform:translateY(20px)}to{transform:translateY(-34px)}}
.mw{animation-name:mw}@keyframes mw{from{transform:scaleX(1)}to{transform:scaleX(.25)}}
.gd{opacity:0;animation:gd 2.6s linear 1 both}@keyframes gd{0%{transform:translate(0,0) scale(0);opacity:0}8%{transform:translate(0,0) scale(1);opacity:1}28%{transform:translate(.5px,18px) scale(1)}48%{transform:translate(1.5px,66px) scale(1)}68%{transform:translate(2px,150px) scale(1)}78%{transform:translate(2px,206px) scale(1)}84%{transform:translate(2px,229px) scale(1);opacity:1}85%,100%{transform:translate(2px,229px) scale(1);opacity:0}}
.gt{transform-origin:0 0;opacity:0;animation:gt 2.6s linear 1 both}@keyframes gt{0%,8%{transform:scaleY(0);opacity:.9}28%{transform:scaleY(.08)}48%{transform:scaleY(.29)}68%{transform:scaleY(.66)}78%{transform:scaleY(.91)}84%{transform:scaleY(1);opacity:.9}100%{transform:scaleY(1);opacity:0}}
.gs{opacity:0;animation:gs 2.6s linear 1 both}@keyframes gs{0%,83%{transform:scale(.2);opacity:0}86%{opacity:.9}100%{transform:scale(1.8);opacity:0}}
.rk{opacity:0;animation:rk 2s linear 1 both}@keyframes rk{0%{transform:translate(0,0);opacity:0;animation-timing-function:cubic-bezier(.2,.6,.4,1)}3%{opacity:1}38%{transform:translate(var(--dx),var(--dy));opacity:1}41%,100%{transform:translate(var(--dx),var(--dy));opacity:0}}
.bu{opacity:0;animation:bu 2s linear 1 both}@keyframes bu{0%,38%{transform:scale(.1);opacity:0;animation-timing-function:cubic-bezier(.1,.7,.3,1)}41%{transform:scale(.45);opacity:1}72%{transform:translateY(7px) scale(.96);opacity:.85}100%{transform:translateY(22px) scale(1.06);opacity:0}}
.fx{opacity:0;animation:fx 2.7s linear 1 both}@keyframes fx{0%,15%{opacity:0}22%{opacity:1}40%{opacity:.5}50%{opacity:1}70%{opacity:.7}100%{opacity:0}}
.v1{animation:v1 3s step-end 1 both}@keyframes v1{0%{opacity:1}40%,100%{opacity:0}}.v2{opacity:0;animation:v2 3s step-end 1 both}@keyframes v2{0%{opacity:0}40%,100%{opacity:1}}
.fq{transform-origin:386px 578px;animation:fq 3s 1 both}@keyframes fq{0%,3%{transform:scale(0);animation-timing-function:cubic-bezier(.5,0,.3,1)}36%,100%{transform:scale(1)}}
.lv{transform-origin:296px 442px;animation:lv 3s 1 both}@keyframes lv{0%,40%{transform:translate(0,0) rotate(0);opacity:1;animation-timing-function:cubic-bezier(.45,0,.8,.6)}56%{opacity:1}72%,100%{transform:translate(-240px,40px) rotate(-14deg);opacity:0}}
.sx{animation:sx 3s linear 1 both}@keyframes sx{0%,40%{opacity:1}50%,100%{opacity:0}}.na{opacity:0;animation:na 3s linear 1 both}@keyframes na{0%,50%{opacity:0}74%,100%{opacity:1}}.nb{opacity:0;animation:nb 3s linear 1 both}@keyframes nb{0%,60%{opacity:0}92%,100%{opacity:1}}
.vb{animation:vb 3s cubic-bezier(.4,0,.7,1) 1 both}@keyframes vb{from{transform:translate(1300px,614px)}to{transform:translate(1478px,604px) scale(.86)}}.vo{opacity:0;animation:vo 3s linear 1 both}@keyframes vo{0%{opacity:0}12%,72%{opacity:1}96%,100%{opacity:0}}
.jn,.nd,.nr{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.jn{transform-origin:1460px 1012px;animation-name:jn}@keyframes jn{from{transform:skewX(-1.4deg)}to{transform:skewX(1.1deg)}}.nd{animation-name:nd}@keyframes nd{from{transform:translateX(-24px)}to{transform:translateX(24px)}}.nr{animation-name:nr}@keyframes nr{from{transform:translateX(30px)}to{transform:translateX(-30px)}}
.et{font-family:'Segoe UI',system-ui,sans-serif;font-size:12px;letter-spacing:1.6px;fill:#e8d3ae}.va{font-family:'Segoe UI',system-ui,sans-serif;font-size:21px;font-weight:700;fill:#fff1d6;text-anchor:end}
${compas.css(CSS_COMPAS + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#ci)"/>${resplandor(440, 820, 250, 1, 480)}
<g class="nd" style="${fase(150, 1, 0, 2)}"><g filter="url(#fnu)"><path d="${NUBES_LEJOS}" fill="url(#nb2)"/><path d="${NUBES_LUZ}" fill="url(#nb)"/></g></g>
<rect class="xv" width="1600" height="560" fill="url(#nv)" opacity="${n.toFixed(4)}"/>
<g class="xe" opacity="${estrellasOp(n)}">${estrellas}</g><circle cx="1510" cy="300" r="2.2" fill="#fff6e4" opacity=".9"/>
<use href="#mA" fill="url(#ga)"/><g clip-path="url(#kv)"><g filter="url(#fnu)"><path d="${LEJOS.sombra}" fill="#262a55" opacity=".5"/><path d="${LEJOS.luz}" fill="#6a5a86" opacity=".26"/></g></g><rect y="380" width="1600" height="150" fill="url(#bz)"/>
<use href="#mB" fill="url(#gb)"/><g clip-path="url(#kcb)"><g filter="url(#fnu)"><path d="${CERCA.sombra}" fill="#191c3b" opacity=".55"/><path d="${CERCA.luz}" fill="#544a72" opacity=".28"/></g></g><rect y="450" width="1600" height="90" fill="url(#bz2)"/>
<g class="xb" opacity="${brillo(n)}"><ellipse cx="${GX}" cy="505" rx="560" ry="60" fill="url(#gw)" opacity=".55"/></g>
<rect y="${AGUA - 1}" width="1600" height="${1001 - AGUA}" fill="url(#la)"/>${resplandor(AGUA + 40, 380, 150, 0.85, AGUA)}
<g filter="url(#fre)"><g transform="matrix(1 0 0 -1 0 ${2 * AGUA})"><use href="#or" fill="#10132a" fill-opacity=".72"/><use href="#pb" opacity=".74"/></g></g>
<g class="xb" opacity="${brillo(n)}"><path d="M1330 600C1310 720 1262 830 1205 960H1515C1458 830 1410 720 1390 600Z" fill="url(#ca)" filter="url(#fca)"/></g>
${RIZOS.map(b => `<path d="${b.d}" fill="${b.c}" opacity="${b.o}" filter="url(#fri)"/>`).join('')}
${calma(0, `<g class="xb" opacity="${brillo(n)}">${BRILLOS_CALIDOS.map(b => `<path class="sh" style="${fase(b.D, K_BRILLO, b.D * 0.37, 2)}" d="${b.d}" fill="${b.c}" fill-opacity=".8"/>`).join('')}</g>${BRILLOS_FRIOS.map(b => `<path class="sh" style="${fase(b.D, K_BRILLO, b.D * 0.21, 2)}" d="${b.d}" fill="${b.c}" fill-opacity=".32"/>`).join('')}`)}
<path d="${BOTES_REF}" fill="#0f1024" fill-opacity=".55"/>
<g class="nr" style="${fase(110, 1, 30, 2)}">${BRUMA}</g>
<use href="#or" fill="url(#gc)"/><g id="pb">${PUEBLO}</g>
${PASTO}${PIEDRAS}<use href="#su" fill="url(#sl)"/>

<path d="${FLORES.tallos}" fill="none" stroke="#18212b" stroke-width=".9"/><path d="${FLORES.cabezas[0]}" fill="#cfc8e2" fill-opacity=".8"/><path d="${FLORES.cabezas[1]}" fill="#e2a2b6" fill-opacity=".75"/><path d="${FLORES.cabezas[2]}" fill="#e0cc84" fill-opacity=".7"/><path d="${MATAS}" fill="#212d3b" opacity=".8"/>
<rect class="xv" width="1600" height="1000" fill="#04060f" fill-opacity=".5" clip-path="url(#kv)" opacity="${n.toFixed(4)}"/>
${ventanas}${estela(1285, 646, 30, 0.9, 1284)}${MUELLE}<path d="${BOTES_D}" fill="#16142a"/><path d="${BOTES_INT}" fill="#3e3350"/><path class="xv" d="${MUELLE_SIL}${BOTES_D}" fill="#04060f" fill-opacity=".5" opacity="${n.toFixed(4)}"/><use href="#vg" transform="translate(1283.4 558) scale(.8)"/>${puerto}${cielo}${reflejoFuegos}${velero}
<g${cFy}><g class="jn" style="${fase(9, 1, 0, 2)}"><path d="${JUNCOS.atras}" fill="#191b33"/><path d="${JUNCOS.tallos}" fill="#100f1c"/><path d="${JUNCOS.cabezas}" fill="#2a1d22"/><path d="${JUNCOS.frente}" fill="#0a0b16"/></g></g>
<g class="xt" opacity="${w1}"><ellipse cx="310" cy="845" rx="230" ry="70" fill="url(#lg)"/></g>
${patas}${mastil}${tablero}<path d="M210 312H390V582H210Z" fill="#000" fill-opacity=".22" filter="url(#fpa)"/>${hoja}${arranque}${pinzas}${bandeja}${paleta}${frasco}${clawd}${goteo}${salpicon}${farol}${llamada}${polillas}
${indicador}
</svg>`
}
