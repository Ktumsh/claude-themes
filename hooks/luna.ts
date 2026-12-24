import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, recorrido, retrasoTarea, sombra, VELOCIDAD, zetas, cuadrilla, type Tarea } from './clawd.ts'
import { AMBAR, azar, defsLuna, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relieveLunar, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado, unCompas } from './comun.ts'
import { CERROS, N0, N1, N2, N5, NR, ORILLA } from './lago-relieve.ts'

const { r } = azar(6113)
const u = (a: number, b: number) => a + r() * (b - a)
const q = Math.round
const f1 = (v: number) => +v.toFixed(1)
type P = [number, number]

const H = 640
const K = 2.6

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

const mancha = (cx: number, cy: number, rx: number, ry: number, k = 8, desv = 0.25) =>
  suave(
    Array.from({ length: k }, (_, i): P => {
      const a = ((i + r() * 0.4) / k) * Math.PI * 2
      const f = 1 + (r() - 0.5) * 2 * desv
      return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]
    }),
  )

const z = azar(7307)
const v = (a: number, b: number) => a + z.r() * (b - a)

function estrato(w: number, alto: number) {
  const d = Array.from({ length: 4 }, (_, i) => {
    const L = w * (i === 0 ? 1 : v(0.3, 0.7))
    const x0 = i === 0 ? 0 : v(0, w - L)
    const dy = i === 0 ? 0 : v(-alto * 0.7, alto * 0.3)
    const g = alto * (i === 0 ? 0.5 : v(0.25, 0.45))
    const sesgo = v(0.3, 0.7)
    const [a, b, c] = [v(0, 6), v(0, 6), v(0, 6)]
    const arriba: P[] = []
    const abajo: P[] = []
    for (let x = 0; x <= L; x += 8) {
      const t = x / L
      const e = Math.pow(Math.sin(Math.PI * Math.pow(t, Math.log(0.5) / Math.log(sesgo))), 0.8)
      arriba.push([x0 + x, dy - g * e * (1 + 0.3 * Math.sin(x / 41 + a) + 0.18 * Math.sin(x / 13 + b))])
      abajo.push([x0 + x, dy + g * 0.4 * e * (1 + 0.4 * Math.sin(x / 31 + c))])
    }
    return trazo([...arriba, ...abajo.reverse()])
  }).join('')
  return d
}
const quema = (n: number) => Array.from({ length: n }, r)
for (let i = 0; i < 690; i++) z.r()
const LARGA = estrato(640, 30)
const ALTA = estrato(360, 22)
const NUBES = [
  { n: N0, w: 660, y: 340, D: 300, ex: 210, o: 1 },
  { n: N1, w: 420, y: 200, D: 240, ex: 40, o: 1 },
  { n: N2, w: 300, y: 456, D: 210, ex: 150, o: 0.95 },
  { d: LARGA, h: 30, w: 640, y: 552, D: 270, ex: 90, o: 0.75 },
  { d: ALTA, h: 22, w: 360, y: 116, D: 230, ex: 95, o: 0.7 },
  { n: N5, w: 380, y: 274, D: 220, ex: 20, o: 1 },
].map((c, i) => ({ ...c, id: `n${i}`, h: c.n?.h ?? c.h! }))
// conserva la secuencia de azar de la escena
quema(1491)
const SIERRA = (() => {
  const pts: P[] = []
  for (let x = -20; x <= 1630; x += 14) {
    const h = 22 + 16 * Math.sin(x / 190 + 0.4) + 10 * Math.sin(x / 71 + 2.2) + 4 * Math.sin(x / 29) + 52 * Math.exp(-(((x - 380) / 240) ** 2)) + 30 * Math.exp(-(((x - 980) / 180) ** 2)) - 26 * Math.exp(-(((x - 1300) / 170) ** 2))
    pts.push([x, 606 - h + u(-2, 2)])
  }
  return `${suave(pts, false)}V${H + 2}H-20Z`
})()

quema(811)
const textura = (a: number) => `<g class="xb" opacity="${(1 - a).toFixed(4)}">${relieveLunar(56, '#5d6478')}</g><g class="xa" opacity="${a.toFixed(4)}">${relieveLunar(56, '#8a5a44')}</g>`
const NIEBLA = [mancha(330, 636, 300, 9, 10, 0.3), mancha(1180, 640, 260, 7, 9, 0.3), mancha(760, 650, 200, 6, 8, 0.3)].join('')

const ESTRELLAS = Array.from({ length: 12 }, () => '')
for (let i = 0; i < 110; i++) {
  const [x, y, e] = [f1(u(0, 1600)), f1(600 * r() ** 1.3), f1(u(0.5, 1.6))]
  ESTRELLAS[i % 12] += `M${f1(x - e)} ${y}a${e} ${e} 0 1 0 ${f1(2 * e)} 0a${e} ${e} 0 1 0 ${f1(-2 * e)} 0`
}

const brillos = (k: number, ancho: number) =>
  [0, 1, 2].map(g =>
    Array.from({ length: k }, () => {
      const t = r()
      const y = 360 * t ** 1.35 + 3
      const media = 5 + ancho * t
      const x = u(-media, media) * (r() < 0.6 ? 0.55 : 1)
      const w = (3 + 30 * t) * u(0.5, 1.3)
      const h = 0.8 + 1.4 * t
      return `M${f1(x - w / 2)} ${f1(y)}q${f1(w / 2)} ${f1(-h)} ${f1(w)} 0q${f1(-w / 2)} ${f1(h)} ${f1(-w)} 0Z`
    }).join(''),
  )
const BRILLOS = brillos(26, 66)
const BRILLOS_EXTRA = brillos(10, 80).join('')

// Reflejo de la luna: un abanico difuso que se abre hacia el frente, roto en ondas anchas.
const ABANICO = 'M-7 0C-9 60-34 170-92 390H92C34 170 9 60 7 0Z'
const RIZOS = (() => {
  const k = azar(4409)
  const w = (a: number, b: number) => a + k.r() * (b - a)
  return Array.from({ length: 46 }, (_, i) => {
    const t = ((i + k.r()) / 46) ** 1.25
    const media = 6 + 74 * t ** 1.3
    const L = (7 + 62 * t) * w(0.6, 1.3)
    const h = 0.9 + 3.4 * t
    return `M${f1(w(-media, media) * w(0.3, 1) - L / 2)} ${f1(2 + 372 * t)}q${f1(L * w(0.35, 0.65))} ${f1(-h)} ${f1(L)} 0q${f1(-L * w(0.35, 0.65))} ${f1(h)} ${f1(-L)} 0Z`
  }).join('')
})()

const VETAS = Array.from({ length: 34 }, () => {
  const t = r() ** 1.5
  const y = H + 4 + 350 * t
  const x = u(-40, 1600)
  const w = u(40, 240) * (1 - 0.5 * t)
  return `M${q(x)} ${f1(y)}q${q(w / 2)} ${f1(-0.6 - t)} ${q(w)} 0q${q(-w / 2)} ${f1(0.6 + t)} ${q(-w)} 0Z`
}).join('')

const lejos = (x: number) => x < 420 || x > 1190
const ONDAS = Array.from({ length: 9 }, () => {
  let x = u(60, 1560)
  while (!lejos(x)) x = u(60, 1560)
  const y = u(686, 880)
  const s = 0.6 + ((y - 680) / 200) * 0.7
  return { x: q(x), y: q(y), rx: q(36 * s), ry: f1(7 * s), D: f1(u(4.5, 7)), ex: f1(u(0, 7)) }
})

const petalo = (a: number, L: number, W: number, k: number) => {
  const rad = (a * Math.PI) / 180
  const [tx, ty] = [Math.cos(rad) * L, Math.sin(rad) * L * k]
  const l = Math.hypot(tx, ty) || 1
  const [px, py] = [(-ty / l) * W, (tx / l) * W]
  return `M0 0Q${f1(tx / 2 + px)} ${f1(ty / 2 + py)} ${f1(tx)} ${f1(ty)}Q${f1(tx / 2 - px)} ${f1(ty / 2 - py)} 0 0Z`
}
const FLOR =
  `<path d="${[-172, -150, -127, -103, -79, -55, -31, -9].map(a => petalo(a, 17, 4.6, 0.6)).join('')}" fill="#aaa6d2"/>` +
  `<path d="${[-138, -114, -90, -66, -42].map(a => petalo(a, 14, 4.2, 1)).join('')}" fill="#e2e0f6"/>` +
  `<path d="${[168, 142, 116, 90, 64, 38, 12].map(a => petalo(a, 16, 5, 0.32)).join('')}" fill="#f8f7ff"/>` +
  `<ellipse cy="-3" rx="4" ry="2.2" fill="#f0c968"/>`
const BOTON =
  `<path d="M0 1C-5-1-5.5-9 0-18C5.5-9 5-1 0 1Z" fill="#6c5a80"/><path d="M0 1C3-2 4-9 0-18C4.5-9 4.5-2 0 1Z" fill="#a693bd" fill-opacity=".7"/>` +
  `<path d="M0 1C-5 0-7-6-6-11C-3-6-1-3 0 1ZM0 1C5 0 7-6 6-11C3-6 1-3 0 1Z" fill="#1d3a2c"/>`

const NINFEAS = ([[342, 742], [1398, 724], [382, 716], [1214, 748], [1366, 756], [1240, 726], [1462, 744], [1528, 718]] as P[]).map(([x, y]) => {
  const s = f1(0.92 + ((y - 710) / 50) * 0.3)
  const a = u(0, Math.PI * 2)
  const [rx, ry] = [27, 7.5]
  const pt = (b: number) => `${f1(rx * Math.cos(b))} ${f1(ry * Math.sin(b))}`
  const hoja = `M0 0L${pt(a + 0.42)}A${rx} ${ry} 0 1 1 ${pt(a)}Z`
  const [dx, dy] = [u(22, 32) * (r() < 0.5 ? -1 : 1), u(-4, 5)]
  return { x, y, s, hoja, extra: `<ellipse cx="${f1(dx)}" cy="${f1(dy)}" rx="${f1(rx * 0.62)}" ry="${f1(ry * 0.6)}"/>`, ex: f1(u(0, 6)) }
})

function juncal(x0: number, x1: number, k: number, hMin: number, hMax: number, grupos: number) {
  return Array.from({ length: grupos }, (_, g) => {
    const [a, b] = [x0 + ((x1 - x0) * g) / grupos, x0 + ((x1 - x0) * (g + 1)) / grupos]
    let hojas = ''
    let tallos = ''
    let cabezas = ''
    for (let i = 0; i < k; i++) {
      const x = u(a, b)
      const base = 1012 + u(0, 16)
      const h = u(hMin, hMax) * (0.55 + 0.45 * r())
      const w = u(6, 13)
      const lean = h * u(-0.05, 0.22) + u(-10, 10)
      if (r() < 0.12) {
        const tip: P = [x + lean + u(20, 45) * (lean > 0 ? 1 : -1), base - h * u(0.7, 0.85)]
        const c: P = [x + lean * 0.5, base - h * 1.02]
        hojas += `M${q(x - w / 2)} ${q(base)}Q${q(c[0] - w * 0.4)} ${q(c[1])} ${q(tip[0])} ${q(tip[1])}Q${q(c[0] + w * 0.4)} ${q(c[1] + w)} ${q(x + w / 2)} ${q(base)}Z`
      } else {
        const tip: P = [x + lean, base - h]
        const c: P = [x + lean * 0.15, base - h * 0.55]
        hojas += `M${q(x - w / 2)} ${q(base)}Q${q(c[0] - w * 0.35)} ${q(c[1])} ${q(tip[0])} ${q(tip[1])}Q${q(c[0] + w * 0.35)} ${q(c[1])} ${q(x + w / 2)} ${q(base)}Z`
      }
      if (i % 3 === 1) {
        const ht = u(hMax * 0.75, hMax * 1.08)
        const lt = ht * u(-0.04, 0.12)
        const top: P = [x + lt, base - ht]
        tallos += `M${q(x - 2.5)} ${q(base)}Q${q(x + lt * 0.2)} ${q(base - ht * 0.5)} ${q(top[0])} ${q(top[1])}l3 0Q${q(x + lt * 0.2 + 3)} ${q(base - ht * 0.5)} ${q(x + 2.5)} ${q(base)}Z`
        const ang = f1((Math.atan2(lt * 0.8, ht * 0.5) * 180) / Math.PI)
        const largo = u(26, 40)
        cabezas += `<g transform="translate(${q(top[0] + 1.5)} ${q(top[1])}) rotate(${ang})"><path d="M-0.6 ${-q(largo + 18)}h1.2v${q(18)}h-1.2Z" fill="#05080f"/><rect x="-4.2" y="${-q(largo + 2)}" width="8.4" height="${q(largo)}" rx="4.2" fill="url(#cola)"/></g>`
      }
    }
    return { ox: q((a + b) / 2), hojas, tallos, cabezas, D: f1(u(6, 9)), ex: f1(u(0, 6)) }
  })
}
const JUNCOS = [...juncal(-30, 230, 12, 150, 300, 3), ...juncal(1440, 1640, 12, 140, 280, 3)]

const ESPEJO_ESTRELLAS = ESTRELLAS.join('')
const BOTE = {
  casco: 'M-28-8C-22-5.5-12-4.6 0-4.6C10-4.6 19-5.2 26-6.4L25 0H-21C-24-2-26-5-28-8Z',
  borda: 'M-28-8C-22-5.5-12-4.6-3-4.6V-3.8C-12-3.8-22-4.6-27.4-7Z',
  remero: 'M-6-4.6C-6.5-8-6-12-4.5-14.2C-3.5-15.2-1.2-15.2-.4-14C.6-12.6 1.2-11 4.6-9.6L4.8-8.4C2-8.8 .4-9.6-.2-10.4C-.4-8.4 0-6.4 1-4.6ZM-4.4-16.6a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0',
  palo: 'M-25.6-7.4L-27.6-19.4H-26.8L-24.6-7Z',
  remo: 'M-.4-3H.4L.5 9L1.3 13.6H-1.3L-.5 9Z',
  estela: 'M26-.5C42-1.3 60-1.9 86-2.2C60-1.3 42-.6 26 .3ZM25 1C42 2.8 62 4.4 92 5.6C62 4.6 42 3 25 2.1Z',
  destello: [4, 8.5, 13, 18, 23.5, 29, 35, 41.5].map((y, i) => {
    const w = [7, 9, 6, 8, 5, 6.5, 4, 4.5][i]!
    const x = -27.5 + [0, -1.2, .8, -.6, 1.4, -1, .6, -.4][i]!
    return `M${f1(x - w / 2)} ${y}q${f1(w / 2)}-.9 ${w} 0q${f1(-w / 2)} .9 ${-w} 0Z`
  }).join(''),
}
const BOYA: P = [314, 680]
const BOYA_D = 'M-10 0C-9.4-3-6.6-4.8-3.6-5.2H3.6C6.6-4.8 9.4-3 10 0ZM-4.2-5.2L-1.9-17.6H-.8L-2.8-5.2ZM4.2-5.2L1.9-17.6H.8L2.8-5.2ZM-3.6-9.6h7.2v.9h-7.2ZM-2.8-13.9h5.6v.8h-5.6ZM-2.4-17.6h4.8v-1h-4.8ZM-2.3-21.6L0-23.8L2.3-21.6ZM-1.9-21.6h.5v3h-.5ZM1.4-21.6h.5v3h-.5Z'
const PEZ = 'M13 0C8-5-3-6-9-2L-15-6L-14 0L-15 6L-9 2C-3 6 8 5 13 0Z'
const ESQUINA = esquina('ind', 164)
// Letrero de la misma madera del muelle: dos tablones amarrados a dos pilotes que siguen bajo el agua.
const LETRERO = (() => {
  const k = azar(8807)
  const w = (a: number, b: number) => a + k.r() * (b - a)
  const pilote = (x: number, y: number) =>
    `<path d="M${x} ${y}L${x + 13} ${y - 1}V460H${x}Z" fill="url(#pil)"/><path d="M${x + 9} ${y}L${x + 13} ${y - 1}V170H${x + 9}Z" fill="#8d95bd" opacity=".34"/><path d="M${x} ${y}Q${x + 6} ${y - 4} ${x + 13} ${y - 1}Q${x + 7} ${y + 2.4} ${x} ${y}Z" fill="#7d7893"/>`
  let vetas = ''
  let brillo = ''
  for (const y0 of [4, 60])
    for (let i = 0; i < 5; i++) {
      const [x, y, L, s] = [w(2, 110), y0 + 7 + i * 9.6 + w(-2, 2), w(70, 150), w(-2, 2)]
      vetas += `M${q(x)} ${f1(y)}q${q(L / 2)} ${f1(s)} ${q(L)} ${f1(s / 3)}q${q(-L / 2)} ${f1(1.1 + s / 4)} ${q(-L)} ${f1(-s / 3)}Z`
      if (i % 2) brillo += `M${q(x + 30)} ${f1(y + 2)}q${q(L / 3)} ${f1(s)} ${q(L * 0.6)} 0`
    }
  const soga = (x: number, y: number) => { const d = [0, 3.1, 6.2].map((v, i) => `M${x - 0.6} ${f1(y + v)}q${7 + (i % 2)} 3 14.4-1`).join('') + `M${x + 2} ${y + 7}l-3.4 6.4`; return `<path d="${d}" stroke="#14111b" stroke-width="3.6" fill="none"/><path d="${d}" stroke="#8b7f80" stroke-width="2" fill="none"/>` }
  return (
    pilote(29, -18) + pilote(206, -15) +
    '<path d="M-3 3L252 1L254 55L249 57L253 60L251 116L-1 118L-4 62L0 58L-5 55Z" fill="#0c0a12"/>' +
    '<path d="M-3 1.6L251 0L253 53.6L-4 55Z" fill="url(#tab)"/><path d="M-3 59.4L252 58.4L250 113L-1 114.6Z" fill="url(#tab)"/>' +
    '<path d="M-3 1.6L251 0L251.2 3L-3 4.6ZM-3 59.4L252 58.4L251.9 60.6L-3 61.6Z" fill="#a39dbd" opacity=".55"/><path d="M247.6 3L251 3L252.8 53.6L249.6 53.6ZM248.4 60.8L251.8 60.8L250 113L246.6 113Z" fill="#a9b3dc" opacity=".3"/>' +
    `<path d="${vetas}" fill="#15121d" opacity=".42"/><path d="${brillo}" stroke="#a39dbd" stroke-opacity=".16" stroke-width=".7" fill="none"/>` +
    soga(29, -8.4) + soga(206, -7.4) +
    '<g fill="#100d16"><circle cx="35.5" cy="49" r="1.9"/><circle cx="212.5" cy="48" r="1.9"/><circle cx="35.5" cy="108" r="1.9"/><circle cx="212.5" cy="107" r="1.9"/></g><path d="M34.6 48.2a1.2 1.2 0 0 1 1.8 0M211.6 47.2a1.2 1.2 0 0 1 1.8 0M34.6 107.2a1.2 1.2 0 0 1 1.8 0M211.6 106.2a1.2 1.2 0 0 1 1.8 0" stroke="#a9b3dc" stroke-opacity=".5" stroke-width=".6" fill="none"/>'
  )
})()
const surco = (y: number) => `M22 ${y}H228${Array.from({ length: 11 }, (_, k) => `M${f1(22 + 20.6 * k)} ${y}v${k % 5 === 0 ? 6 : 3.5}`).join('')}`

const U = 3.2
const UA = 2.3
const CASA: P = [1276, 766]
const PUNTA: P = [1253, 766]
const AMARRE: P = [1252, 797]
const LEJOS: P = [1356, 797]
const D_TAREA = 18
const REMA = 26
type K = number[]
const PUNTOS: [number, number, number, number][] = [
  [0, ...CASA, -1], [0.03, ...CASA, -1], [0.045, ...PUNTA, -1], [0.075, ...AMARRE, -1], [0.085, AMARRE[0], AMARRE[1] + 1.5, -1], [0.1, ...AMARRE, -1],
  [0.33, ...LEJOS, -1], [0.38, ...LEJOS, 1], [0.4, ...LEJOS, 1], [0.63, ...AMARRE, 1], [0.66, ...AMARRE, 1], [0.69, ...PUNTA, 1], [0.705, ...CASA, 1], [0.75, ...CASA, -1], [1, ...CASA, -1],
]
const TAREA = recorrido('kt', PUNTOS, D_TAREA)
const BOTE_K: K[] = [[0, 0, 0], [0.075, 0, 0], [0.085, 0, 1.5], [0.1, 0, 0], [0.33, LEJOS[0] - AMARRE[0], 0], [0.4, LEJOS[0] - AMARRE[0], 0], [0.63, 0, 0], [1, 0, 0]]
const PIE_K: K[] = [[0, 1], [0.045, 1], [0.075, 0], [0.66, 0], [0.69, 1], [1, 1]]
const REPOSO_REMO = [-1, 0, 15]
const golpes = (t0: number, t1: number, n: number, sx: number): K[] =>
  Array.from({ length: n }, (_, i) => {
    const L = (t1 - t0) / n
    const s = t0 + i * L
    return [[s + 0.58 * L, sx, 0, 52], [s + 0.66 * L, sx, -4, 47], [s + L, sx, 0, 15]]
  }).flat()
const REMO_K: K[] = [[0, ...REPOSO_REMO], [0.075, ...REPOSO_REMO], [0.1, 1, 0, 15], ...golpes(0.1, 0.33, 3, 1), [0.34, 1, 0, 15], [0.4, -1, 0, 15], ...golpes(0.4, 0.63, 3, -1), [1, ...REPOSO_REMO]]
const en = (ks: K[], f: number) => {
  const k = ks.findIndex(p => p[0]! > f)
  const b = ks[k < 0 ? ks.length - 1 : k]!
  const a = ks[k <= 0 ? 0 : k - 1]!
  const w = b[0] === a[0] ? 0 : (f - a[0]!) / (b[0]! - a[0]!)
  return a.slice(1).map((v, i) => v + (b[i + 1]! - v) * w)
}
const mover = ([x, y]: K) => `transform:translate(${f1(x!)}px,${f1(y!)}px)`
const remar = ([sx, l, a]: K) => `transform:scale(${f1(sx!)},1) translate(0px,${f1(l!)}px) rotate(${q(a!)}deg)`
const pisa = ([o]: K) => `opacity:${+o!.toFixed(2)}`
const cuadros = (nombre: string, ks: K[], decl: (v: K) => string, anim: string) =>
  `.${nombre}{animation:${nombre} ${anim}}@keyframes ${nombre}{${ks.map(k => `${+(k[0]! * 100).toFixed(2)}%{${decl(k.slice(1))}}`).join('')}}`
const CSS_TAREA =
  TAREA.css + cuadros('ktb', BOTE_K, mover, `${D_TAREA}s linear infinite`) + cuadros('kts', PIE_K, pisa, `${D_TAREA}s linear infinite`) + cuadros('ktr', REMO_K, remar, `${D_TAREA}s linear infinite`)
const SALIDA = 1690
// Reflejo del farol: ondas ahusadas que se ensanchan hacia el frente; las sueltas van aparte para moverse a otro ritmo.
const [ONDAS_FAROL, ONDAS_SUELTAS] = (() => {
  const k = azar(6151)
  const w = (a: number, b: number) => a + k.r() * (b - a)
  const onda = (x: number, y: number, L: number, h: number) => `M${f1(x - L / 2)} ${f1(y)}q${f1(L * w(0.35, 0.65))} ${f1(-h)} ${f1(L)} 0q${f1(-L * w(0.35, 0.65))} ${f1(h)} ${f1(-L)} 0Z`
  const serie = (n: number, y0: number, y1: number, abre: number, largo: number) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i + w(0.15, 0.85)) / n
      return onda(w(-1, 1) * abre * (0.4 + t), y0 + (y1 - y0) * t ** 1.15, largo * (0.7 + 0.5 * t) * w(0.6, 1.25), 0.5 + 0.3 * t)
    }).join('')
  return [serie(11, 22.4, 39, 1.8, 6), serie(11, 25, 52, 4, 5.2)]
})()
const TAREAS: Tarea[] = [
  {
    sitio: [1432, 766],
    ciclo: 4.2,
    mano: '<g class="wa yb0"><g id="yt0"><circle cx="-3.4" cy="-6" r="20" fill="url(#kfg)"/><path d="M.4 8V-12.4H-4V-11.4H-.6V8Z" fill="#6f5140"/><path d="M-6-8.4L-4.8-10.4H-2L-.8-8.4V-2.8H-6Z" fill="#ffdf9a"/><path d="M-4.4-7.6h2v4h-2z" fill="#fff6d8"/><path d="M-6.4-8.8H-.4L-1.8-10.8H-5ZM-6.4-3.2H-.4V-2H-6.4Z" fill="#2a2a30"/></g></g>',
    efecto: `<g transform="translate(-3.4 0)"><g class="wb yb0"><ellipse cy="33" rx="8" ry="17" fill="url(#kfg)" opacity=".75"/><path d="${ONDAS_FAROL}" fill="#ffd58c" opacity=".8"/></g><path class="wk yb0" d="${ONDAS_SUELTAS}" fill="#ffb860" opacity=".45"/></g>`,
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,94%,100%{transform:none}26%,40%{transform:translateX(-1px)rotate(-4deg)}60%,76%{transform:translateX(1px)rotate(4deg)}}.wa{animation-name:wa;transform-origin:0 6px}@keyframes wa{0%,8%,94%,100%{transform:none}26%,40%{transform:translateY(-4px)rotate(-14deg)}60%,76%{transform:translateY(-4px)rotate(12deg)}}.wb{animation-name:wb}@keyframes wb{0%,8%,94%,100%{transform:none}26%,40%{transform:translateX(-4px)}60%,76%{transform:translateX(4px)}}.wk{animation-name:wk}@keyframes wk{0%,100%{opacity:.45;transform:none}20%{opacity:.25}40%{opacity:.5;transform:translateX(-3px)}56%{opacity:.25}76%{opacity:.5;transform:translateX(3px)}}',
  },
  {
    sitio: [1511, 766],
    ciclo: 6.4,
    mano: '<g class="wc yb1"><g id="yt1"><path d="M3.6 8.6L-10.5-14" stroke="#a87b4c" stroke-width=".9" stroke-linecap="round"/><path d="M3.8 8.9L-1.4 .6" stroke="#5c3f2a" stroke-width="1.5" stroke-linecap="round"/><circle cx=".6" cy="5.4" r="1.3" fill="#c3cbe0"/></g></g><path class="wd yb1" d="M-10.5-14V19.5" stroke="#dfe6f7" stroke-width=".35" stroke-opacity=".85"/><path class="we yb1" opacity="0" d="M-10.5 19.2C-8.5 20.6-8.2 23.8-10 26.2L-8.4 28.8H-12.6L-11 26.2C-12.8 23.8-12.5 20.6-10.5 19.2Z" fill="#cfdcf6"/>',
    efecto: '<g class="wf yb1"><circle cx="-10.5" cy="19.6" r="1.3" fill="#f2f0ea"/><path d="M-11.8 19.6a1.3 1.3 0 0 0 2.6 0Z" fill="#e0533d"/></g><ellipse class="wg yb1" opacity="0" cx="-10.5" cy="20.4" rx="6" ry="1.3" fill="none" stroke="#dfe6f7" stroke-width=".5"/>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,40%,90%,100%{transform:none}20%{transform:scale(1.02,.97)}48%{transform:translateX(-.8px)}60%,74%{transform:translateX(1.4px)rotate(3deg)}67%{transform:translateX(1.4px)rotate(5deg)}}.wc{animation-name:wc;transform-origin:1px 5px}@keyframes wc{0%,48%,90%,100%{transform:none}60%,76%{transform:rotate(6deg)}}.wd{animation-name:wd;transform-origin:-10.5px -14px}@keyframes wd{0%,48%,90%,100%{transform:none}60%,76%{transform:translate(2.1px,-1px)scaleY(.5)}}.we{animation-name:we}@keyframes we{0%,47.9%{opacity:0;transform:none}48%{opacity:1;transform:none}60%,76%{opacity:1;transform:translate(2.1px,-17.7px)}89.9%{opacity:1;transform:none}90%,100%{opacity:0;transform:none}}.wf{animation-name:wf}@keyframes wf{0%,24%,94%,100%{opacity:1;transform:none}12%{opacity:1;transform:translateY(-.6px)}34%{opacity:1;transform:translateY(-.4px)}38%{opacity:1;transform:translateY(1px)}42%{opacity:1;transform:none}47%{opacity:1;transform:translateY(1.6px)}48%,89%{opacity:0;transform:translateY(1.6px)}}.wg{animation-name:wg;transform-origin:-10.5px 20.4px}@keyframes wg{0%,47%{opacity:0;transform:scale(.2)}49%{opacity:.9;transform:scale(.4)}62%{opacity:0;transform:none}63%,87%{opacity:0;transform:scale(.2)}89%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:none}}',
  },
  {
    sitio: [1579, 766],
    ciclo: 4.6,
    mano: '<g class="wh yb2"><g id="yt2"><path d="M.5 8.6V-7.4H1.5V8.6Z" fill="#a87b4c"/><path d="M-3-11.6C-2.8-4.6 4.8-4.6 5-11.6C4.6-9.4-2.6-9.4-3-11.6Z" fill="#dfe6f7" fill-opacity=".5"/><ellipse cx="1" cy="-11.6" rx="4.2" ry="1.7" fill="none" stroke="#eef2fc" stroke-width=".8"/></g></g>',
    efecto: '<g class="wj yb2" fill="#ffe08a"><circle cx="-1" cy="-15" r="4" fill="url(#kfg)"/><circle cx="-1" cy="-15" r=".9"/><circle cx="13" cy="-13" r="4" fill="url(#kfg)"/><circle cx="13" cy="-13" r=".9"/></g><g class="wi yb2" fill="#ffe08a"><circle cx="7" cy="-18" r="4" fill="url(#kfg)"/><circle cx="7" cy="-18" r=".9"/><circle cx="15" cy="-6" r="4" fill="url(#kfg)"/><circle cx="15" cy="-6" r=".9"/></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,10%,92%,100%{transform:none}22%{transform:translateX(-1px)rotate(-5deg)}36%{transform:translate(1px,-4px)rotate(4deg)}48%,58%{transform:rotate(5deg)}76%{transform:translateY(-3px)}}.wh{animation-name:wh;transform-origin:1px 5px}@keyframes wh{0%,10%,92%,100%{transform:none}22%{transform:rotate(-14deg)}44%,56%{transform:rotate(38deg)}76%{transform:rotate(8deg)}}.wi{animation-name:wi}@keyframes wi{0%,100%{opacity:1;transform:none}30%{opacity:.5;transform:translate(1px,-2px)}46%{opacity:0;transform:translate(2px,2px)}70%{opacity:0;transform:translate(-1px,-3px)}}.wj{animation-name:wj}@keyframes wj{0%,100%{opacity:.4;transform:none}40%{opacity:1;transform:translate(2px,-3px)}75%{opacity:.7;transform:translate(-1px,1px)}}',
  },
]
const CSS_TROPIEZO = (bote: boolean) =>
  (bote
    ? `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}10%{transform:rotate(-16deg);animation-timing-function:ease-in-out}24%{transform:rotate(9deg)}38%{transform:rotate(-5deg)}52%,100%{transform:none}}`
    : `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:rotate(-14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}20%{transform:translate(-8px,-21px) rotate(-82deg)}62%{transform:translate(-8px,-21px) rotate(-82deg);animation-timing-function:ease-out}76%{transform:translate(-4px,-10px) rotate(-18deg)}88%,100%{transform:none}}`) +
  `.kxp{opacity:0;animation:kxp 1.4s ease-out 1 both}@keyframes kxp{0%{opacity:0;transform:scale(.3)}12%{opacity:.9}100%{opacity:0;transform:translate(var(--x),-14px) scale(1.4)}}`
const CSS_FIESTA = (h: number) =>
  `.kxh{animation:kxh 1.8s 1 both}@keyframes kxh{0%,32%,64%{transform:translateY(0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}16%,48%,80%{transform:translateY(-${h}px);animation-timing-function:cubic-bezier(.6,0,.8,.3)}96%,100%{transform:none}}` +
  `.kxs{opacity:0;animation:kxs .9s ease-out 1 both}@keyframes kxs{0%{opacity:0;transform:translate(0,0) scale(.4)}25%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1)}}`

const MUELLE = (() => {
  const k = azar(5021)
  const w = (a: number, b: number) => a + k.r() * (b - a)
  let pilotes = ''
  let fondo = ''
  let reflejo = ''
  let roce = ''
  let tablas = ''
  for (let x = 1236 + w(0, 6); x < 1640; x += w(34, 52)) {
    const a = w(3.6, 5)
    const b = 784 + w(-0.6, 0.8)
    pilotes += `M${f1(x)} 772H${f1(x + a)}L${f1(x + a + w(-0.4, 0.4))} ${f1(b)}H${f1(x + w(-0.4, 0.4))}Z`
    fondo += `M${f1(x + w(9, 14))} 772h${f1(a * 0.8)}v${f1(w(8.5, 9.5))}h${f1(-a * 0.8)}Z`
    reflejo += `M${f1(x)} ${f1(b)}h${f1(a)}l-.6 ${f1(w(7, 12))}h${f1(1.2 - a)}Z`
    roce += `M${f1(x - w(2, 4))} ${f1(b + 0.4)}h${f1(a + w(4, 8))}`
  }
  for (let x = 1233 + w(0, 3); x < 1620; x += w(4.5, 8.5)) tablas += `M${f1(x)} 764.4v3.2`
  return `<path d="M1226 784.6H1640V790C1520 792.4 1380 791.6 1226 789.4Z" fill="#03050c" opacity=".4"/><path d="${reflejo}" fill="#0b0d16" opacity=".55"/><path d="${roce}" stroke="#c6d2f4" stroke-opacity=".28" stroke-width=".8"/>` +
    `<path d="${fondo}" fill="#110e16"/><path d="${pilotes}" fill="#1b1720"/>` +
    `<path d="M1229 768H1640V773.4H1229Z" fill="#27222c"/><path d="M1229 764H1640V768H1229Z" fill="#575062"/><path d="${tablas}" stroke="#36313f" stroke-width=".7"/><path d="M1229 764.2H1640" stroke="#8d86a0" stroke-opacity=".45" stroke-width=".6"/>` +
    `<path d="M1229.6 754.4h5.2l.3 30h-5.6Z" fill="#1d1922"/><path d="M1229 753.6h6.4v1.6H1229Z" fill="#4a4454"/>`
})()

const BOTE_DEFS =
  `<path id="kbh" d="M-44-12C-30-9.5-12-8.6 0-8.6C12-8.6 30-9.5 44-12C42-7 40-3 36 0H-36C-40-3-42-7-44-12Z"/>` +
  `<linearGradient id="kbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e4738"/><stop offset=".45" stop-color="#2c2018"/><stop offset="1" stop-color="#110c09"/></linearGradient>` +
  `<clipPath id="kbc"><rect x="-90" y="-60" width="180" height="60.4"/></clipPath>` +
  `<path id="krm" d="M-15-.9H26L28-1.8H38V1.8H28L26 .9H-15Z" fill="#7d5a3a"/>` +
  `<radialGradient id="kfg"><stop offset="0" stop-color="#ffc56c" stop-opacity=".55"/><stop offset=".4" stop-color="#ffb055" stop-opacity=".16"/><stop offset="1" stop-color="#ffb055" stop-opacity="0"/></radialGradient>`
const BOTE_ATRAS =
  `<use href="#kbh" transform="scale(1 -1)" fill="#06080f" opacity=".45"/><ellipse cy=".6" rx="47" ry="1.8" fill="#c6d2f4" opacity=".14"/>` +
  `<path d="M-44-12C-30-13.6-12-14.2 0-14.2C12-14.2 30-13.6 44-12C30-9.5 12-8.6 0-8.6C-12-8.6-30-9.5-44-12Z" fill="#1d1510"/><path d="M-43-12.2C-30-13.6-12-14.2 0-14.2C12-14.2 30-13.6 43-12.2" fill="none" stroke="#8c7a6a" stroke-opacity=".45" stroke-width=".8"/>`
const BOTE_FRENTE =
  `<use href="#kbh" fill="url(#kbg)"/><path d="M-41-6C-26-4.4-12-4 0-4C12-4 26-4.4 41-6" fill="none" stroke="#0f0a07" stroke-opacity=".55" stroke-width=".7"/>` +
  `<path d="M-44-12C-30-9.5-12-8.6 0-8.6C12-8.6 30-9.5 44-12" fill="none" stroke="#b9c4ea" stroke-opacity=".38" stroke-width=".9"/>`

const lado = (clase: string, html: string) => `<g transform="translate(${AMARRE[0]} ${AMARRE[1]})"><g${clase ? ` class="${clase}"` : ''}>${html}</g></g>`
const bote = (clase: string, remoClase: string, remo: K) => [
  lado(clase, BOTE_ATRAS),
  lado(clase, `${BOTE_FRENTE}<g clip-path="url(#kbc)"><g transform="translate(0 -9)"><g${remoClase ? ` class="${remoClase}"` : ''} style="${remar(remo)}"><use href="#krm"/></g></g></g>`),
]
const andando = (n: number | string) => `<use class="kw1" href="#k1" style="animation-iteration-count:${n}"/><use class="kw2" href="#k2" opacity="0" style="animation-iteration-count:${n}"/>`

// Vuelta al muelle: si estaba en el bote, rema hasta el amarre, sube por la punta y camina a casa.
function vuelta(s: Estado, ahoraMs: number) {
  const f = faseAlParar(s, D_TAREA)
  const pos = TAREA.lugar(f)
  const nodos: K[] = [[0, ...pos, ...en(BOTE_K, f), ...en(PIE_K, f)]]
  const ir = (p: P, v: number) => {
    const a = nodos.at(-1)!
    nodos.push([a[0]! + Math.max(0.3, Math.hypot(p[0] - a[1]!, p[1] - a[2]!) / v), ...p, 0, 0, 1])
  }
  const enBote = f >= 0.075 && f <= 0.66
  if (enBote) {
    ir(AMARRE, REMA * 1.5)
    nodos.at(-1)![5] = 0
  }
  if (f > 0.045 && f < 0.69) ir(PUNTA, 60)
  ir(CASA, VELOCIDAD)
  const T = nodos.at(-1)![0]!
  const Tb = enBote ? nodos[1]![0]! : 0
  const remo: K[] = [[0, ...en(REMO_K, f)], [Math.min(0.6, Tb) || T, ...REPOSO_REMO]]
  if (Tb > 2) remo.push(...golpes(0.6, Tb, Math.max(1, Math.floor((Tb - 0.6) / 1.38)), -1))
  if (remo.at(-1)![0]! < T) remo.push([T, ...REPOSO_REMO])
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const anim = `${T.toFixed(2)}s linear ${(-t).toFixed(3)}s 1 both`
  const rel = (ks: K[], i: number[]) => ks.map(k => [k[0]! / T, ...i.map(j => k[j]!)])
  const mira = pos[0] < CASA[0] - 1 ? 1 : (PUNTOS.filter(p => p[0] <= f).at(-1)?.[3] ?? -1)
  return {
    vivo: t < T,
    boteHastaMs: s.tareaMs + Tb * 1000,
    restante: Math.max(0, T - t),
    mira,
    css: cuadros('kv', rel(nodos, [1, 2]), mover, anim) + cuadros('kvb', rel(nodos, [3, 4]), mover, anim) + cuadros('kvs', rel(nodos, [5]), pisa, anim) + cuadros('kvr', remo.map(k => [k[0]! / T, ...k.slice(1)]), remar, anim),
  }
}

const CSS_COMPAS =
  `.hl{transform-box:fill-box;transform-origin:center;animation:hl 2.7s ease-out 1 both}@keyframes hl{0%{opacity:0;transform:scale(.8)}30%{opacity:1;transform:scale(1)}70%{opacity:.85}100%{opacity:0;transform:scale(1.04)}}` +
  `.me{animation:me 1.1s ease-out 1 both}@keyframes me{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(-300px,156px)}}` +
  `.px{animation:px 1.3s linear 1 both}@keyframes px{from{transform:translateX(1238px)}to{transform:translateX(1304px)}}` +
  `.py{animation:py 1.3s 1 both}@keyframes py{0%{transform:translateY(726px);animation-timing-function:cubic-bezier(.2,.6,.4,1)}50%{transform:translateY(664px);animation-timing-function:cubic-bezier(.6,0,.8,.4)}100%{transform:translateY(728px)}}` +
  `.pr{animation:pr 1.3s linear 1 both}@keyframes pr{from{transform:rotate(-60deg)}to{transform:rotate(60deg)}}` +
  `.ar{transform-box:fill-box;transform-origin:center;animation:ar 1.2s ease-out 1 both}@keyframes ar{0%{opacity:0;transform:scale(.1)}12%{opacity:.8}100%{opacity:0;transform:scale(1)}}` +
  `.go{fill:#d6e0ff;animation:go .8s ease-out 1 both}@keyframes go{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}50%{transform:translate(calc(var(--dx)*.6),-18px)}100%{opacity:0;transform:translate(var(--dx),4px)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const tarea = enTarea(s)
  const v = !tarea && s.tareaMs > 0 ? vuelta(s, ahoraMs) : null
  const fEv = ((((s.eventoMs - s.tareaMs) / 1000 / D_TAREA) % 1) + 1) % 1
  const enBote = tarea ? fEv > 0.06 && fEv < 0.675 : !!v?.vivo && s.eventoMs < v.boteHastaMs
  const enCasa = tarea ? fEv < 0.03 || fEv > 0.705 : !v?.vivo
  const cssEv = ev === 'cometa' || ev === 'envio' ? CSS_FIESTA(enBote ? 5 : 16) : ev === 'rayo' ? CSS_TROPIEZO(!enCasa) : ''
  const compas = unCompas(s, ahoraMs, cssEv)
  const salto = ev === 'cometa' || ev === 'envio' ? retrasoEvento(s, ahoraMs)() : ''
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const polvo = enBote ? '' : [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#8f88a0"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  let barca: string[]
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA, `.kt,.kto,.ktq,.ktm,.ktb,.kts,.ktr{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="kts"><g class="ktq"><use href="#k1"/></g><g class="ktm">${andando('infinite')}</g></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    principal = `<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt"><g class="kts">${escala(U, sombra())}</g>${evento(escala(U, cuerpo))}</g></g>`
    barca = bote('ktb', 'ktr', REPOSO_REMO)
  } else if (v?.vivo) {
    reglas.push(v.css)
    const cuerpo = `<g class="kvs">${andando(Math.max(1, Math.ceil(v.restante / 0.5)))}</g><use href="#kb"/><use href="#ko" x="${v.mira}"/>`
    principal = figura(CASA, `<g class="kvs">${escala(U, sombra())}</g>${evento(escala(U, cuerpo))}`, 'kv')
    barca = bote('kvb', 'kvr', REPOSO_REMO)
  } else {
    const ojos = s.inactivo ? 'c' : 'o'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 2}px)`))
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const cara = `<use href="#kb"/><use href="#k${ojos}" x="-1"/>`
    const globo = s.espera ? GLOBO : ''
    const respira = s.inactivo || s.espera ? cara : `<g class="kr" style="transform-origin:8.5px 10px">${cara}</g>`
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 2 : 0})"><use href="#k1"/>${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}</g>`
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, cuerpo))}`)
    barca = bote('', '', REPOSO_REMO)
  }

  reglas.push(compas.css(cssEv))

  return `<defs>${BOTE_DEFS}</defs>${MUELLE}${cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, salto)}${barca[0]}${principal}${barca[1]}`
}

export function luna(s: Estado, ahoraMs: number): string {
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
  const compas = unCompas(s, ahoraMs, CSS_COMPAS)

  const astro = (v: number | null) => {
    const c = unidad(v, 3)
    const y = 500 - 270 * c
    return { x: 1330 - 60 * c, y, e: (60 - 14 * c) / 56, a: (1 - c) ** 2.2, sy: ((H - y) * 1.2) / 360 }
  }
  const M = astro(s.contexto)
  const Ma = astro(antesC)
  const mueveM = Ma.y !== M.y
  const posLuna = (m: typeof M) => `transform:translate(${f1(m.x)}px,${f1(m.y)}px) scale(${m.e.toFixed(4)})`
  const posReflejo = (m: typeof M) => `transform:translate(${f1(m.x)}px,${H}px) scale(1,${m.sy.toFixed(4)})`
  if (mueveM) reglas.push(pasoC('xm', posLuna(Ma)), pasoC('xr', posReflejo(Ma)), pasoC('xa', `opacity:${Ma.a.toFixed(4)}`), pasoC('xb', `opacity:${(1 - Ma.a).toFixed(4)}`))

  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)
  const ni = unionItems(NINFEAS.length, E, Ea, E !== Ea)
  if (ni.total > ni.desde)
    reglas.push(ni.sale ? pasoL('xfo', 'opacity:1;transform:scale(1)') + pasoL('xbi', 'opacity:0') : pasoL('xfi', 'opacity:0;transform:scale(.3)') + pasoL('xbo', 'opacity:1'))
  const ninfeas = NINFEAS.map((p, i) => {
    const flor = `<circle class="fg" cy="-6" r="34" fill="url(#flor)" style="${fase(9, 1, p.ex, 2)}"/><ellipse cy="5" rx="17" ry="3" fill="#dcdaf5" opacity=".22"/><use href="#fl"/>`
    const hoja = `<g fill="url(#hoja)"><path d="${p.hoja}"/>${p.extra}</g>`
    let cima: string
    if (i < ni.desde) cima = flor
    else if (i >= ni.total) cima = '<use href="#bo"/>'
    else if (ni.sale) cima = `<g class="xfo" opacity="0" style="transform:scale(.3)">${flor}</g><g class="xbi"><use href="#bo"/></g>`
    else cima = `<g class="xfi">${flor}</g><g class="xbo" opacity="0"><use href="#bo"/></g>`
    return `<g transform="translate(${p.x} ${p.y}) scale(${p.s})">${hoja}${cima}</g>`
  }).join('')

  const extras = s.trabajando || hayTrabajo
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))

  const estrellas = ESTRELLAS.map((d, i) => `<path class="es" d="${d}" style="${fase([5, 7, 9][i % 3]!, 1, (i >> 2) * 2.1 + (i % 3) * 0.7)}"/>`).join('')

  const tonos = (n: typeof N0, masa: string, velo: string, [a, b, c]: string[]) =>
    `<path d="${n.velo}" fill="${velo}" opacity=".62" filter="url(#nv)"/><g filter="url(#bl1)">${masa}</g><g filter="url(#nt)"><path d="${n.medio}" fill="${a}" opacity=".6"/><path d="${n.luz}" fill="${b}" opacity=".42"/><path d="${n.brillo}" fill="${c}" opacity=".42"/></g>`
  const nubeHtml = (c: (typeof NUBES)[number]) => {
    const masa = `<use href="#${c.id}" fill="url(#${c.id}g)"/>${c.n ? '' : `<use href="#${c.id}" fill="url(#nLz)" opacity=".5"/>`}<use href="#${c.id}" class="xa" opacity="${M.a.toFixed(4)}" fill="url(#nAm)"/>`
    return `<g class="nb" style="--dx:${c.w + 1680}px;${fase(c.D, K, c.ex)}"><g transform="translate(${-c.w - 40} ${c.y})" opacity="${c.o}">${c.n ? tonos(c.n, masa, '#20294f', ['#343b66', '#565f93', '#a9b1d6']) : `<g filter="url(#bl1)">${masa}</g>`}</g></g>`
  }
  const nubes = NUBES.slice(0, 5).map(nubeHtml).join('') + (extras ? conFundido(nubeHtml(NUBES[5]!)) : '')

  const onda = (o: (typeof ONDAS)[number]) =>
    [0, 0.5].map(k => `<ellipse class="rz" fill="url(#onda)" cx="${o.x}" cy="${o.y}" rx="${o.rx}" ry="${o.ry}" style="${fase(o.D, K, o.ex + k * o.D)}"/>`).join('')
  const ondas = ONDAS.slice(0, 3).map(onda).join('') + (extras ? conFundido(ONDAS.slice(3).map(onda).join('')) : '')

  const velo = (espera: boolean, calma: boolean) => [espera ? 0 : calma ? 0.3 : 1, espera ? 0.35 : calma ? 0.6 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xw${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xw${i}" opacity="${veloAhora[i]}">${html}</g>`)

  const brillo = (color: string) =>
    conVelo(1, [0, 1, 2].map(g => `<use href="#b${g}" class="tw" fill="${color}" style="${fase([2.6, 3.4, 4.2][g]!, K, g * 0.9, 2)}"/>`).join(''))
  const estela = (g: string, color: string) => `<path d="${ABANICO}" fill="url(#${g})" filter="url(#ab)"/><path d="${RIZOS}" fill="${color}" opacity=".12" filter="url(#sv)"/>`
  const reflejo = `<g class="xr" style="${posReflejo(M)}"><g class="sw" style="${fase(14, K, 0, 2)}">
<g class="xb" opacity="${(1 - M.a).toFixed(4)}">${estela('colP', '#c9d6ff')}${brillo('#e6ecff')}</g>
<g class="xa" opacity="${M.a.toFixed(4)}">${estela('colA', '#ffb466')}${brillo('#ffc77c')}</g>
${extras ? conFundido(conVelo(1, `<path class="tw" d="${BRILLOS_EXTRA}" fill="#fffaf0" style="${fase(1.8, K, 0.4, 2)}"/>`)) : ''}</g></g>`

  const juncos = JUNCOS.map(j => `<g class="jc" style="transform-origin:${j.ox}px 1020px;${fase(j.D, K, j.ex, 2)}"><path d="${j.hojas}${j.tallos}" fill="#02040a"/>${j.cabezas}</g>`).join('')

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const marca = (v: number | null) => f1(206 * unidad(v, 0))
  if (s.contexto !== null && marca(antesC) !== marca(s.contexto)) reglas.push(pasoC('xp0', `transform:translateX(${marca(antesC)}px)`))
  if (s.limite !== null && marca(antesL) !== marca(s.limite)) reglas.push(pasoL('xp1', `transform:translateX(${marca(antesL)}px)`))
  const fila = (y: number, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean, color: string) =>
    `<text x="22" y="${y + 17}" class="ie">${etiqueta}</text>` +
    `<text x="228" y="${y + 21}" class="iv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="228" y="${y + 21}" class="iv xo${i}" opacity="0">${pct(previo)}</text>` : ''}` +
    `<path d="${surco(y + 34)}" stroke="#0d0a13" stroke-width="2" fill="none"/><path d="${surco(y + 35.2)}" stroke="#aaa5c4" stroke-opacity=".5" stroke-width=".7" fill="none"/>` +
    (v === null ? '' : `<g class="xp${i}" style="transform:translateX(${marca(v)}px)"><circle cx="22" cy="${y + 34}" r="9" fill="url(#chispa)"/><circle cx="22" cy="${y + 34}" r="3.6" fill="${color}"/></g>`)
  const indicador = `<g class="ind">${LETRERO}
${fila(9, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC, '#eef1ff')}${fila(66, etq.limite, s.limite, s.limiteTxt, 1, fundeL, '#f3e9ff')}</g>`

  const ret = `style="animation-delay:${retraso()}"`
  const gotas = (x: number, y: number, desfase: number) =>
    [-9, -4, 2, 7].map((dx, i) => `<circle class="go ${compas.en('go', desfase + i * 0.03)}" cx="${x + dx}" cy="${y}" r="${1.6 - (i % 2) * 0.5}" style="--dx:${dx * 1.8}px"/>`).join('')
  const anillos = (x: number, y: number, desfase: number) =>
    [0, 0.22, 0.44].map((d, i) => `<ellipse class="ar ${compas.en('ar', desfase + d)}" fill="url(#onda)" cx="${x}" cy="${y}" rx="${30 + i * 8}" ry="${6 + i * 1.6}"/>`).join('')
  const meteoro = (x: number, y: number, desfase: number) =>
    `<g class="me ${compas.en('me', desfase)}"><path d="M${x} ${y}l170-88" stroke="url(#meG)" stroke-width="2.2" stroke-linecap="round"/></g>`
  const R = 56 * M.e
  const evento =
    ev === 'fugaz'
      ? `<g clip-path="url(#sobre)"><g class="px ${compas.en('px')}"><g class="py ${compas.en('py')}"><g class="pr ${compas.en('pr')}"><path d="${PEZ}" transform="scale(1.5)" fill="url(#pz)"/></g></g></g></g>${anillos(1240, 707, 0.06)}${anillos(1302, 708, 1.12)}${gotas(1240, 704, 0.04)}${gotas(1302, 704, 1.1)}`
      : ev === 'cometa'
        ? `<circle class="hl ${compas.en('hl')}" cx="${f1(M.x)}" cy="${f1(M.y)}" r="${f1(R * 4.4)}" fill="url(#anillo)"/>${meteoro(330, 250, 0.15)}${meteoro(150, 150, 0.75)}${meteoro(1400, 120, 1.25)}`
        : ev === 'rayo'
          ? `<rect class="lr" ${ret} y="0" width="1600" height="${H}" fill="#04050b"/><rect class="lt" ${ret} width="1600" height="${H}" fill="url(#rojoC)"/><g class="ns" ${ret}><g transform="translate(${q(M.x - 330)} ${q(M.y + 125)})"><g filter="url(#bl6)" mask="url(#nrM)">${tonos(NR, `<path d="${NR.masa}" fill="url(#nrG)"/>`, '#12131f', ['#1b1d2d', '#2b2d44', '#474a68'])}</g></g></g>`
          : ''
  const posEspejo = (m: typeof M) => `transform:translate(${f1(m.x)}px,${f1(H + 300 * Math.tanh((H - m.y) / 300))}px) scale(${m.e.toFixed(4)},${(-m.e).toFixed(4)})`
  if (ev === 'compacta' && mueveM) reglas.push(pasoC('xq', posEspejo(Ma)))
  const espejo =
    ev === 'compacta'
      ? `<g class="ep" ${ret}><g transform="matrix(1 0 0 -1 0 ${2 * H})"><rect y="280" width="1600" height="${H - 280}" fill="url(#cielo)" opacity=".8"/><path d="${ESPEJO_ESTRELLAS}" fill="#dfe6ff" opacity=".55"/><use href="#si" fill="#161e3a"/><use href="#or" fill="#05080f"/></g><rect y="${H}" width="1600" height="${1000 - H}" fill="url(#espF)"/></g>` +
        `<g class="ep" ${ret}><g opacity=".6"><g class="xq" style="${posEspejo(M)}"><circle r="200" fill="url(#haloP)" opacity=".7"/><circle r="56" fill="url(#lunag)"/><circle class="xa" r="56" fill="url(#ambar)" opacity="${M.a.toFixed(4)}"/>${textura(M.a)}</g></g></g>`
      : ''
  const quieto = (html: string) => (ev === 'compacta' ? `${espejo}<g class="qt" ${ret}>${html}</g>` : html)
  const bote =
    ev === 'envio'
      ? `<defs><clipPath id="btC"><rect x="-60" y="-40" width="200" height="40.4"/></clipPath>` +
        `<linearGradient id="btL" x1="-28" y1="0" x2="-4" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4c3320"/><stop offset=".45" stop-color="#1a1512"/><stop offset="1" stop-color="#06080f"/></linearGradient>` +
        `<linearGradient id="btB" x1="-28" y1="0" x2="-3" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffc480" stop-opacity=".75"/><stop offset="1" stop-color="#ffc480" stop-opacity="0"/></linearGradient>` +
        `<linearGradient id="btW" x1="26" y1="0" x2="92" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c6d2f4" stop-opacity=".34"/><stop offset="1" stop-color="#c6d2f4" stop-opacity="0"/></linearGradient>` +
        `<linearGradient id="btR" x1="0" y1="2" x2="0" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd08c" stop-opacity=".95"/><stop offset=".5" stop-color="#ffb064" stop-opacity=".4"/><stop offset="1" stop-color="#ffb064" stop-opacity="0"/></linearGradient>` +
        `<radialGradient id="btG"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".85"/><stop offset=".1" stop-color="#ffbe72" stop-opacity=".4"/><stop offset=".3" stop-color="#ff9e4c" stop-opacity=".12"/><stop offset=".6" stop-color="#ff9e4c" stop-opacity=".03"/><stop offset="1" stop-color="#ff9e4c" stop-opacity="0"/></radialGradient></defs>` +
        `<g transform="translate(0 694)"><g class="bt" ${ret}><path d="${BOTE.estela}" fill="url(#btW)"/>` +
        `<g transform="scale(1 -1)" opacity=".5"><g clip-path="url(#btC)" fill="url(#btL)"><g transform="translate(3 -6.5)"><path class="ro" d="${BOTE.remo}" ${ret}/></g><use href="#btF"/></g></g><path d="${BOTE.destello}" fill="url(#btR)"/>` +
        `<circle cx="-27.2" cy="-16.4" r="40" fill="url(#btG)"/>` +
        `<g clip-path="url(#btC)" fill="url(#btL)"><g transform="translate(3 -6.5)"><path class="ro" d="${BOTE.remo}" ${ret}/></g><path id="btF" d="${BOTE.casco}${BOTE.remero}${BOTE.palo}"/></g>` +
        `<path d="${BOTE.borda}" fill="url(#btB)"/><path d="M-29-18.6h3.4v4.2h-3.4Z" fill="#ffe6bc"/><path d="M-29.4-19.4h4.2v.9h-4.2Z" fill="#1a1512"/></g></g>`
      : ''
  // Tests: el farol de la boya destella en verde si pasan o parpadea en rojo si fallan.
  const tono = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (tono)
    reglas.push(
      ev === 'aprueba'
        ? '.bq{opacity:0;animation:bq 2.4s ease-in-out 1 both}@keyframes bq{0%{opacity:0}14%,24%{opacity:1}40%{opacity:.1}54%,64%{opacity:.9}100%{opacity:0}}'
        : '.bq{opacity:0;animation:bq 2.4s 1 both}@keyframes bq{0%,100%{opacity:0}6%,16%{opacity:1}22%,30%{opacity:.06}36%,46%{opacity:1}52%,60%{opacity:.06}66%,76%{opacity:1}92%{opacity:0}}',
    )
  const boya =
    `<g transform="translate(${BOYA[0]} ${BOYA[1]})"><path d="${BOYA_D}" fill="#060810" opacity=".4" transform="scale(1 -.8)" filter="url(#sv)"/><ellipse cy=".5" rx="12" ry="1.5" fill="#c6d2f4" opacity=".16"/><path d="${BOYA_D}" fill="url(#by)"/><path d="M-1.5-21.6h3v3h-3Z" fill="#1d212c"/>` +
    (tono
      ? `<defs><radialGradient id="bqG"><stop offset="0" stop-color="${tono}" stop-opacity=".8"/><stop offset=".12" stop-color="${tono}" stop-opacity=".42"/><stop offset=".4" stop-color="${tono}" stop-opacity=".1"/><stop offset="1" stop-color="${tono}" stop-opacity="0"/></radialGradient><radialGradient id="bqR"><stop offset="0" stop-color="${tono}" stop-opacity=".5"/><stop offset="1" stop-color="${tono}" stop-opacity="0"/></radialGradient></defs>` +
        `<g class="bq" ${ret}><ellipse cy="22" rx="3.4" ry="22" fill="url(#bqR)" opacity=".85"/><path filter="url(#sv)" d="M-3 6h6.4v1.1h-6.4ZM-4.2 11h7.6v1h-7.6ZM-1.8 16.2h4.6v.9h-4.6ZM-3.6 22h6.2v.9h-6.2ZM-1.6 28.4h3.8v.8h-3.8ZM-2.6 35h4.4v.7h-4.4Z" fill="${tono}" opacity=".45"/><ellipse cy="1" rx="22" ry="3" fill="url(#bqR)"/><circle cy="-20" r="34" fill="url(#bqG)"/><path d="M-1.5-21.6h3v3h-3Z" fill="${tono}"/></g>`
      : '') +
    luzEspera(s, ahoraMs, reglas, 'translate(0 -20)', 95, `<ellipse cy="46" rx="5" ry="30" fill="url(#leg)"/><ellipse cy="21" rx="34" ry="4" fill="url(#leg)"/><path d="M-1.7-1.8h3.4v3.4h-3.4Z" fill="${AMBAR}"/><path d="M-.8-1h1.6v1.8h-1.6Z" fill="#fff0cc"/>`) +
    '</g>'
  const tinte = ev === 'rayo' ? `<rect class="lt" ${ret} y="${H}" width="1600" height="${1000 - H}" fill="url(#rojo)"/>` : ''
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas) : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#04060f"/><stop offset=".55" stop-color="#0c1430"/><stop offset="1" stop-color="#22305a"/></linearGradient>
<linearGradient id="lago" x1="0" y1="${H}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c2850"/><stop offset=".3" stop-color="#0f1834"/><stop offset="1" stop-color="#050812"/></linearGradient>
<radialGradient id="haloP"><stop offset="0" stop-color="#c9d6ff" stop-opacity=".42"/><stop offset=".3" stop-color="#9fb2f0" stop-opacity=".14"/><stop offset="1" stop-color="#9fb2f0" stop-opacity="0"/></radialGradient>
<radialGradient id="haloA"><stop offset="0" stop-color="#ffc27a" stop-opacity=".5"/><stop offset=".3" stop-color="#e88a4a" stop-opacity=".16"/><stop offset="1" stop-color="#e88a4a" stop-opacity="0"/></radialGradient>
${defsLuna('#ebeffa', '#d1d7ea')}
<radialGradient id="ambar" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#ffd48e" stop-opacity=".82"/><stop offset="1" stop-color="#ee9a50" stop-opacity=".92"/></radialGradient>
<radialGradient id="brasa"><stop offset="0" stop-color="#d88a4e" stop-opacity=".34"/><stop offset="1" stop-color="#d88a4e" stop-opacity="0"/></radialGradient>
<linearGradient id="colP" x1="0" y1="0" x2="0" y2="380" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c9d6ff" stop-opacity="0.3"/><stop offset=".3" stop-color="#c9d6ff" stop-opacity="0.16"/><stop offset=".6" stop-color="#c9d6ff" stop-opacity="0.055"/><stop offset="1" stop-color="#c9d6ff" stop-opacity="0"/></linearGradient>
<linearGradient id="colA" x1="0" y1="0" x2="0" y2="380" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb466" stop-opacity="0.36"/><stop offset=".3" stop-color="#ffb466" stop-opacity="0.19"/><stop offset=".6" stop-color="#ffb466" stop-opacity="0.06"/><stop offset="1" stop-color="#ffb466" stop-opacity="0"/></linearGradient>
<radialGradient id="flor"><stop offset="0" stop-color="#efeaff" stop-opacity=".5"/><stop offset=".4" stop-color="#cfc6ff" stop-opacity=".16"/><stop offset="1" stop-color="#cfc6ff" stop-opacity="0"/></radialGradient>
<radialGradient id="chispa"><stop offset="0" stop-color="#dfe6ff" stop-opacity=".7"/><stop offset="1" stop-color="#dfe6ff" stop-opacity="0"/></radialGradient>
<radialGradient id="anillo"><stop offset=".6" stop-color="#ff9a78" stop-opacity="0"/><stop offset=".69" stop-color="#ffa784" stop-opacity=".1"/><stop offset=".75" stop-color="#ffe2c8" stop-opacity=".17"/><stop offset=".82" stop-color="#e8eeff" stop-opacity=".12"/><stop offset=".91" stop-color="#b4c4ff" stop-opacity=".045"/><stop offset="1" stop-color="#b4c4ff" stop-opacity="0"/></radialGradient>
<linearGradient id="sierra" x1="0" y1="520" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#18213f"/><stop offset="1" stop-color="#121a33"/></linearGradient>
<linearGradient id="tab"><stop offset="0" stop-color="#2b2737"/><stop offset=".6" stop-color="#38334a"/><stop offset="1" stop-color="#4c4661"/></linearGradient><linearGradient id="pil" x1="0" y1="110" x2="0" y2="250" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2534"/><stop offset="1" stop-color="#090a13"/></linearGradient>
<linearGradient id="meG" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="${H - 120}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a3a6a" stop-opacity="0"/><stop offset="1" stop-color="#2a3a6a" stop-opacity=".5"/></linearGradient>
<filter color-interpolation-filters="sRGB" id="bl1" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter color-interpolation-filters="sRGB" id="bl3" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="2.5 4"/></filter>
<filter color-interpolation-filters="sRGB" id="ab" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="19 6"/></filter>
<filter color-interpolation-filters="sRGB" id="bl8" x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="8"/></filter>
${NUBES.map(c => `<path id="${c.id}" d="${c.n ? c.n.masa : c.d}"/><linearGradient id="${c.id}g" x1="0" y1="${-c.h}" x2="0" y2="${f1(c.h * 0.25)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b3561"/><stop offset=".45" stop-color="#1e264a"/><stop offset=".78" stop-color="#151c3a"/><stop offset="1" stop-color="#131934" stop-opacity="${c.n ? 0 : 1}"/></linearGradient>`).join('')}
<radialGradient id="nLz" cx=".8" cy="-.15" r=".95"><stop offset="0" stop-color="#b3bfe8" stop-opacity=".95"/><stop offset=".3" stop-color="#8391c2" stop-opacity=".6"/><stop offset=".55" stop-color="#4c588a" stop-opacity=".18"/><stop offset=".78" stop-color="#4c588a" stop-opacity="0"/></radialGradient>
<radialGradient id="nAm" cx=".8" cy="-.15" r=".95"><stop offset="0" stop-color="#ffb877" stop-opacity=".42"/><stop offset=".5" stop-color="#e88a4a" stop-opacity=".14"/><stop offset="1" stop-color="#e88a4a" stop-opacity="0"/></radialGradient>
<filter color-interpolation-filters="sRGB" id="nt" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="2.8"/></filter><filter color-interpolation-filters="sRGB" id="nv" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="7 4"/></filter><filter color-interpolation-filters="sRGB" id="sv" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.1"/></filter>
<linearGradient id="cola" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f0907"/><stop offset=".65" stop-color="#1c120e"/><stop offset="1" stop-color="#2e221d"/></linearGradient>
<linearGradient id="pz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c4ea"/><stop offset="1" stop-color="#4f5a84"/></linearGradient>
<linearGradient id="by" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b0a11"/><stop offset=".6" stop-color="#1c1a25"/><stop offset="1" stop-color="#474257"/></linearGradient>
<radialGradient id="hoja" cx=".6" cy=".3" r=".8"><stop offset="0" stop-color="#1d4034"/><stop offset="1" stop-color="#0f261f"/></radialGradient>
${ev === 'compacta' ? `<linearGradient id="espF" x1="0" y1="${H}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset=".15" stop-color="#03050c" stop-opacity="0"/><stop offset="1" stop-color="#03050c" stop-opacity=".55"/></linearGradient>` : ''}<radialGradient id="onda"><stop offset=".6" stop-color="#b6c4ee" stop-opacity="0"/><stop offset=".82" stop-color="#c2cef4" stop-opacity=".6"/><stop offset="1" stop-color="#b6c4ee" stop-opacity="0"/></radialGradient>
${ev === 'rayo' ? `<linearGradient id="nrF" x1="0" y1="-30" x2="0" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="nrM" maskUnits="userSpaceOnUse" x="-120" y="-360" width="900" height="440"><rect x="-120" y="-360" width="900" height="440" fill="url(#nrF)"/></mask><linearGradient id="nrG" x1="0" y1="-280" x2="0" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c1e2e"/><stop offset=".5" stop-color="#10111b"/><stop offset="1" stop-color="#07080d"/></linearGradient><radialGradient id="rojoC" cx="${f1(M.x)}" cy="${H}" r="820" gradientTransform="translate(0 ${H}) scale(1 .5) translate(0 ${-H})" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#93374a" stop-opacity=".55"/><stop offset=".35" stop-color="#6c2834" stop-opacity=".26"/><stop offset=".7" stop-color="#4a1e2a" stop-opacity=".07"/><stop offset="1" stop-color="#4a1e2a" stop-opacity="0"/></radialGradient><filter color-interpolation-filters="sRGB" id="bl6" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="6"/></filter><radialGradient id="rojo" cx="${f1(M.x)}" cy="${H + 70}" r="760" gradientTransform="translate(0 ${H + 70}) scale(1 .42) translate(0 ${-(H + 70)})" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8e3444" stop-opacity=".62"/><stop offset=".3" stop-color="#6c2834" stop-opacity=".36"/><stop offset=".65" stop-color="#4a1e2a" stop-opacity=".12"/><stop offset="1" stop-color="#4a1e2a" stop-opacity="0"/></radialGradient>` : ''}${BRILLOS.map((d, i) => `<path id="b${i}" d="${d}"/>`).join('')}<path id="si" d="${SIERRA}"/><clipPath id="siC"><use href="#si"/></clipPath><linearGradient id="siS" x1="0" y1="556" x2="0" y2="606" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0f1632"/><stop offset="1" stop-color="#0f1632" stop-opacity="0"/></linearGradient><linearGradient id="siL" x1="0" y1="556" x2="0" y2="606" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a4573"/><stop offset="1" stop-color="#3a4573" stop-opacity="0"/></linearGradient><path id="or" d="${ORILLA.bosque}" transform="scale(.5)"/><g id="fl">${FLOR}</g><g id="bo">${BOTON}</g>
<clipPath id="sobre"><rect x="1100" y="560" width="300" height="147"/></clipPath>
</defs><style>
.es{fill:#fff;animation-name:es;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes es{0%,100%{opacity:.25}50%{opacity:.95}}
.nb{animation-name:nb;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes nb{0%{transform:translateX(0);opacity:0}3%,97%{opacity:1}100%{transform:translateX(var(--dx));opacity:0}}
.tw{animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes tw{from{opacity:.3}to{opacity:1}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:translateX(-5px)}to{transform:translateX(5px)}}
.ve{animation:ve 26s ease-in-out infinite alternate}@keyframes ve{from{transform:translateX(-14px)}to{transform:translateX(14px)}}
.nl{animation:nl 50s ease-in-out infinite alternate}@keyframes nl{from{transform:translateX(-30px)}to{transform:translateX(30px)}}
.rz{transform-box:fill-box;transform-origin:center;animation-name:rz;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes rz{0%{transform:scale(.12);opacity:0}15%{opacity:.45}100%{transform:scale(1);opacity:0}}
.fg{animation-name:fg;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes fg{from{opacity:.65}to{opacity:1}}
.jc{animation-name:jc;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes jc{from{transform:rotate(-1deg)}to{transform:rotate(1.6deg)}}
.ns{animation:ns 2.7s 1 both}@keyframes ns{0%{transform:translateX(760px);animation-timing-function:cubic-bezier(.2,.7,.3,1)}32%{transform:translateX(0)}75%{transform:translateX(-30px);opacity:1}100%{transform:translateX(-90px);opacity:0}}
.lr{animation:lr 2.7s 1 both}@keyframes lr{0%{opacity:0}30%{opacity:.4}75%{opacity:.3}100%{opacity:0}}
.lt{animation:lt 2.7s 1 both}@keyframes lt{0%{opacity:0}30%{opacity:1}75%{opacity:.75}100%{opacity:0}}
.bz{animation:bz 3s 1 both}@keyframes bz{0%{transform:translateX(0);opacity:1;animation-timing-function:cubic-bezier(.45,0,.75,.6)}42%{transform:translateX(210px);opacity:0}43%{transform:translateX(-90px);opacity:0;animation-timing-function:linear}70%{transform:translateX(-50px);opacity:0;animation-timing-function:cubic-bezier(.2,.6,.4,1)}100%{transform:translateX(0);opacity:1}}
.qt{animation:qt 3s ease-in-out 1 both}@keyframes qt{0%,16%{opacity:1}40%,72%{opacity:.1}100%{opacity:1}}
.ep{opacity:0;animation:ep 3s ease-in-out 1 both}@keyframes ep{0%,20%{opacity:0}44%,70%{opacity:1}100%{opacity:0}}
.bt{opacity:0;animation:bt 3s linear 1 both}@keyframes bt{0%{transform:translateX(1392px);opacity:0}16%{opacity:1}76%{opacity:1}100%{transform:translateX(1238px);opacity:0}}
.ro{animation:ro 1.5s 2 both}@keyframes ro{0%{transform:translate(0,0) rotate(-34deg);animation-timing-function:cubic-bezier(.3,0,.6,1)}58%{transform:translate(0,0) rotate(28deg);animation-timing-function:ease-in-out}66%{transform:translate(0,-2.4px) rotate(24deg)}100%{transform:translate(0,0) rotate(-34deg)}}
.ie{font:600 10.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:2.2px;fill:#c9cde6}.iv{font:400 23px Georgia,'Times New Roman',serif;fill:#f1f3fb;text-anchor:end}
${ev === 'fugaz' || ev === 'cometa' ? compas.css(CSS_COMPAS) : ''}${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="${H}" fill="url(#cielo)"/>${estrellas}
<ellipse class="xa" cx="1320" cy="${H - 30}" rx="460" ry="110" fill="url(#brasa)" opacity="${M.a.toFixed(4)}"/>
<g class="xm" style="${posLuna(M)}"><circle r="240" fill="url(#haloP)"/><circle class="xa" r="240" fill="url(#haloA)" opacity="${M.a.toFixed(4)}"/><circle r="56" fill="url(#lunag)"/><circle class="xa" r="56" fill="url(#ambar)" opacity="${M.a.toFixed(4)}"/>${textura(M.a)}</g>
${ev === 'cometa' ? evento : ''}${ev === 'compacta' ? `<g class="bz" ${ret}>${nubes}</g>` : nubes}${ev === 'rayo' ? evento : ''}
<use href="#si" fill="url(#sierra)"/><g clip-path="url(#siC)"><g filter="url(#sv)"><path d="${CERROS.sombra}" fill="url(#siS)" opacity=".55"/><path d="${CERROS.luz}" fill="url(#siL)" opacity=".32"/></g></g>
<rect y="${H - 120}" width="1600" height="120" fill="url(#bruma)"/>
<path d="${ORILLA.fondo}" transform="scale(.5)" fill="#0f1630"/><use href="#or" fill="#070b18"/>
<rect y="${H}" width="1600" height="${1000 - H}" fill="url(#lago)"/>
<g opacity=".55" filter="url(#bl3)" transform="matrix(1 0 0 -1 0 ${2 * H})"><use href="#si" fill="#141c36"/><use href="#or" fill="#060914"/></g>
<g class="nl" style="${fase(100, 1, 0, 2)}"><path d="${NIEBLA}" fill="#8796c8" opacity=".14" filter="url(#bl8)"/></g>
${quieto(`<g class="ve" style="${fase(52, 1, 0, 2)}"><path d="${VETAS}" fill="#8ea0d8" opacity=".16"/></g>
${reflejo}${conVelo(0, ondas)}`)}${bote}${boya}${ninfeas}${ev === 'fugaz' ? evento : ''}${tinte}${clawd}${juncos}${indicador}
</svg>`
}

