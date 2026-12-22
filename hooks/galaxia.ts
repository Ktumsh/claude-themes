import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, paseo, recorrido, retrasoTarea, sprite, zetas } from './clawd.ts'
import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(83)

type V = [number, number]
const q = (v: number) => +v.toFixed(1)
const pt = ([x, y]: V) => `${Math.round(x)} ${Math.round(y)}`
const g = () => (r() + r() + r() - 1.5) / 1.5
const ru = (a: number, b: number) => a + r() * (b - a)
const al = (a: number) => (r() * 2 - 1) * a
const sm = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const elige = <T>(l: T[]) => l[Math.floor(r() * l.length)]!

function suave(p: V[]) {
  const k = p.length
  let d = `M${pt(p[0]!)}`
  for (let i = 0; i < k; i++) {
    const [a, b, c, e] = [p[(i - 1 + k) % k]!, p[i]!, p[(i + 1) % k]!, p[(i + 2) % k]!]
    d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
  }
  return d + 'Z'
}

function forma([cx, cy]: V, rx: number, ry: number, rot: number, amp = 0.3, k = 18) {
  const [f1, f2, f3] = [ru(0, 6), ru(0, 6), ru(0, 6)]
  const [co, si] = [Math.cos(rot), Math.sin(rot)]
  return suave(
    Array.from({ length: k }, (_, i): V => {
      const a = (2 * Math.PI * i) / k
      const f = 1 + amp * (0.5 * Math.sin(2 * a + f1) + 0.32 * Math.sin(3 * a + f2) + 0.18 * Math.sin(5 * a + f3)) + al(amp * 0.25)
      const [x, y] = [rx * f * Math.cos(a), ry * f * Math.sin(a)]
      return [cx + x * co - y * si, cy + x * si + y * co]
    }),
  )
}

function puntos(l: V[]) {
  let [x0, y0] = [0, 0]
  return l
    .map((p): V => [Math.round(p[0]), Math.round(p[1])])
    .sort((a, b) => a[0] - b[0])
    .map(([x, y], i) => {
      const d = i ? `m${x - x0} ${y - y0}h0` : `M${x} ${y}h0`
      ;[x0, y0] = [x, y]
      return d
    })
    .join('')
}
type Pto = { x: number; y: number; c: string; w: number }
function capa(l: Pto[], alfa: (w: number) => number) {
  const m = new Map<string, V[]>()
  for (const p of l) {
    const k = `${p.c}|${p.w}`
    if (!m.has(k)) m.set(k, [])
    m.get(k)!.push([p.x, p.y])
  }
  return [...m].map(([k, ps]) => {
    const [c, w] = k.split('|') as [string, string]
    return `<path d="${puntos(ps)}" stroke="${c}" stroke-width="${w}" stroke-opacity="${alfa(+w)}"/>`
  }).join('')
}

const colorEstrella = () => {
  const u = r()
  return u < 0.1 ? '#a8bcff' : u < 0.28 ? '#d4dfff' : u < 0.6 ? '#f6f4ff' : u < 0.82 ? '#fff0dc' : u < 0.95 ? '#ffd6a8' : '#ffb27a'
}

const C: V = [1250, 470]
const INCL = -14
const P = 0.5
const K_GIRO = 8
const D_GIRO = 900
const K_ESTRELLAS = 1.8

const R0 = 34
const B = 0.26
const RMAX = 390
const TM = Math.log(RMAX / R0) / B
const BRAZOS = [0, 1]
const FA = [ru(0, 6), ru(0, 6), ru(0, 6), ru(0, 6)]
const FIN = [TM, TM * 0.93]
const radio = (t: number, a: number) => R0 * Math.exp(B * t) * (1 + 0.04 * Math.sin(1.9 * t + FA[a]!) + 0.025 * Math.sin(4.7 * t + FA[a + 2]!))
const enBrazo = (t: number, a: number, d = 0): V => {
  const th = t + a * Math.PI
  const rr = radio(t, a) + d
  return [rr * Math.cos(th), rr * Math.sin(th)]
}
const ancho = (t: number, a: number) => (0.2 * radio(t, a) + 7) * (1 + 0.22 * Math.sin(1.3 * t + 2 * FA[a]!))

function banda(a: number, t0: number, t1: number, k: number, o: number, ini: number, fin: number, paso: number) {
  if (t1 - t0 < 0.2) return ''
  const [L, R]: [V[], V[]] = [[], []]
  for (let t = t0; ; t += paso / radio(t, a)) {
    const u = Math.min(t, t1)
    const w = ancho(u, a)
    const h = (w * k * sm(u - t0, 0, ini) * sm(t1 - u, 0, fin)) / 2
    L.push(enBrazo(u, a, o * w + h))
    R.push(enBrazo(u, a, o * w - h))
    if (u >= t1) break
  }
  return `M${L.map(pt).join('L')}L${R.reverse().map(pt).join('L')}Z`
}

const camino = (d: string) => (d ? `<path d="${d}"/>` : '')

const FRIAS = ['#d8d4ff', '#e8e6ff', '#bcc4ff', '#f4f2ff', '#c8d4ff']
const CALIDAS = ['#ffe9c4', '#fff3dc', '#ffdcae']
const DOTS = capa(
  BRAZOS.flatMap(a => {
    const out: Pto[] = []
    while (out.length < 760) {
      const t = Math.log(1 + r() * (Math.exp(B * FIN[a]!) - 1)) / B
      const o = g() * 0.62
      if (o > -0.42 && o < -0.2 && r() < 0.85) continue
      const [x, y] = enBrazo(t, a, o * ancho(t, a))
      const c = radio(t, a) < 85 ? elige(CALIDAS) : r() < 0.08 ? '#ffd8a8' : elige(FRIAS)
      out.push({ x, y, c, w: r() < 0.05 ? 1.8 : r() < 0.22 ? 1.2 : 0.8 })
    }
    return out
  }),
  w => (w > 1.5 ? 0.95 : w > 1 ? 0.8 : 0.62),
)
const DISCO = capa(
  Array.from({ length: 300 }, () => {
    const rr = Math.min(RMAX + 20, 30 - 120 * Math.log(1 - 0.97 * r()))
    const th = r() * 2 * Math.PI
    return { x: rr * Math.cos(th), y: rr * Math.sin(th), c: elige(['#f0e2cc', '#dcd4f0', '#c8c8f0']), w: r() < 0.15 ? 1.2 : 0.8 }
  }),
  w => (w > 1 ? 0.55 : 0.4),
)
const CUMULOS = BRAZOS.flatMap(a =>
  Array.from({ length: 14 }, () => {
    const t = FIN[a]! * ru(0.3, 0.97)
    const [x, y] = enBrazo(t, a, ancho(t, a) * ru(0.08, 0.45))
    const k = 0.6 + radio(t, a) / 300
    const ps = Array.from({ length: Math.round(ru(5, 9)) }, (): V => [x + g() * 4 * k, y + g() * 4 * k])
    return `<circle cx="${q(x)}" cy="${q(y)}" r="${q(ru(5, 9) * k)}" fill="url(#cu)"/><path d="${puntos(ps)}" stroke="${elige(['#e4e8ff', '#d0d8ff', '#ffffff'])}" stroke-width="${elige([1.3, 1.7, 2.1])}"/>`
  }),
).join('')
const HII = BRAZOS.flatMap(a =>
  Array.from({ length: 30 }, () => {
    const t = FIN[a]! * ru(0.16, 0.97)
    const [x, y] = enBrazo(t, a, ancho(t, a) * ru(-0.26, 0.04))
    const k = 0.7 + radio(t, a) / 260
    let s = `<circle cx="${q(x)}" cy="${q(y)}" r="${q(ru(2.2, 4.4) * k)}" fill="url(#hii)"/>`
    if (r() < 0.6) s += `<circle cx="${q(x + al(5 * k))}" cy="${q(y + al(5 * k))}" r="${q(ru(1.4, 2.8) * k)}" fill="url(#hii)"/>`
    if (r() < 0.45) s += `<circle cx="${q(x)}" cy="${q(y)}" r=".9" fill="#fff2f6"/>`
    return s
  }),
).join('')
const sesgo = (a: number, t0: number, dth: number, d0: number, d1: number, w: number) => {
  const r0 = radio(t0, a)
  const [L, R]: [V[], V[]] = [[], []]
  for (let k = 0; k <= 10; k++) {
    const u = k / 10
    const th = t0 + a * Math.PI + dth * u
    const rr = r0 + d0 + (d1 - d0) * u
    const h = w * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.02)) ** 0.7 + 0.3
    L.push([(rr + h) * Math.cos(th), (rr + h) * Math.sin(th)])
    R.push([(rr - h) * Math.cos(th), (rr - h) * Math.sin(th)])
  }
  return `<path d="M${L.map(pt).join('L')}L${R.reverse().map(pt).join('L')}Z"/>`
}
const ESPUELAS = BRAZOS.flatMap(a =>
  Array.from({ length: 4 }, (_, i) => {
    const t0 = FIN[a]! * (0.36 + 0.13 * i + al(0.04))
    const w0 = ancho(t0, a)
    return sesgo(a, t0, 0.5, w0 * 0.3, w0 * 0.3 + radio(t0, a) * 0.5, w0 * 0.3)
  }),
).join('')
const PLUMAS = BRAZOS.flatMap(a =>
  Array.from({ length: 12 }, () => {
    const t0 = FIN[a]! * ru(0.3, 0.92)
    const w0 = ancho(t0, a)
    return sesgo(a, t0, ru(0.1, 0.18), -0.32 * w0, w0 * ru(0.05, 0.3), w0 * ru(0.05, 0.09))
  }),
).join('')
const NUDOS_B = BRAZOS.flatMap(a =>
  Array.from({ length: 34 }, () => {
    const t0 = FIN[a]! * ru(0.12, 0.95)
    return camino(banda(a, t0, t0 + ru(0.1, 0.22), ru(0.18, 0.36), ru(-0.05, 0.25), 0.06, 0.06, 6))
  }),
).join('')
const CARRILES = BRAZOS.flatMap(a => {
  const l: string[] = []
  for (let t = 0.3; t < FIN[a]! - 0.3; ) {
    const largo = ru(0.3, 1.1)
    l.push(camino(banda(a, t, Math.min(t + largo, FIN[a]! - 0.1), ru(0.07, 0.15), ru(-0.34, -0.24), 0.2, 0.25, 8)))
    t += largo + ru(0.1, 0.5)
  }
  return l
}).join('')

const BRAZOS_ABAJO =
  `<g filter="url(#bA)" fill="url(#ag)" fill-opacity=".28">${BRAZOS.map(a => camino(banda(a, 0, FIN[a]!, 1.9, 0.05, 1, 1.4, 22))).join('')}</g>` +
  `<g filter="url(#bB)" fill="url(#ag)" fill-opacity=".46">${BRAZOS.map(a => camino(banda(a, 0, FIN[a]!, 0.75, 0.08, 0.8, 1.1, 13))).join('')}<g fill-opacity=".55">${ESPUELAS}</g></g>` +
  `<g filter="url(#bE)" fill="#eceaff" fill-opacity=".3">${NUDOS_B}</g>` +
  `<g fill="none" stroke-linecap="round">${CUMULOS}${DOTS}</g>`
const BRAZOS_ARRIBA =
  `<g filter="url(#bC)" fill="#140810" fill-opacity=".24">${BRAZOS.map(a => camino(banda(a, 0.4, FIN[a]!, 0.5, -0.32, 0.8, 1, 18))).join('')}</g>` +
  `<g filter="url(#bD)" fill="#24101a" fill-opacity=".5">${CARRILES}<g fill-opacity=".45">${PLUMAS}</g></g>${HII}`

const rcDe = (c: number) => 150 + (RMAX + 20 - 150) * c ** 0.8
const opBrazos = (c: number) => 0.45 + 0.55 * sm(c, 0, 0.85)

const SN_CAND = BRAZOS.flatMap(a => Array.from({ length: 70 }, (_, i) => ({ a, t: FIN[a]! * (0.3 + (0.65 * i) / 69) }))).map(c => ({ ...c, p: enBrazo(c.t, c.a) }))
const aPantalla = ([x, y]: V, giro: number): V => {
  const [cg, sg] = [Math.cos(giro), Math.sin(giro)]
  const [u, v] = [x * cg - y * sg, (x * sg + y * cg) * P]
  const i = (INCL * Math.PI) / 180
  return [C[0] + u * Math.cos(i) - v * Math.sin(i), C[1] + u * Math.sin(i) + v * Math.cos(i)]
}

const LUZ: V = [366, 250]
const FUGAZ: V = [304, 448]

const GAS: [string, string, number, string][] = [
  [forma([300, 440], 290, 200, -0.3, 0.3), '#4a1450', 0.6, 'b36'],
  [forma([310, 400], 210, 140, -0.45, 0.35), '#a02c78', 0.45, 'b26'],
  [forma([322, 440], 120, 92, -0.6, 0.3), '#e0588e', 0.3, 'b20'],
  [forma([355, 300], 125, 78, -0.2, 0.3), '#f08ab0', 0.3, 'b20'],
  [forma([396, 300], 90, 50, 0.4, 0.3), '#5fd0d0', 0.14, 'b20'],
]
const NUCLEO_GAS = forma([370, 262], 74, 50, 0.1, 0.3)
const REFLEJO: [string, string, number, string][] = [
  [forma([185, 200], 165, 95, -0.45, 0.35), '#2a5aa8', 0.4, 'b26'],
  [forma([205, 206], 78, 50, -0.3, 0.3), '#6ad0e8', 0.26, 'b16'],
]
const BAHIA = forma([150, 300], 170, 46, -0.55, 0.45, 20) + forma([190, 560], 210, 70, -0.42, 0.45, 20)
const GLOBULOS = [
  [282, 330, 9],
  [418, 372, 6],
  [236, 372, 5],
  [304, 448, 15],
].map(([x, y, s]) => forma([x!, y!], s!, s! * 0.7, ru(0, 3), 0.4, 10)).join('')

const JOVENES = Array.from({ length: 26 }, () => {
  const [x, y] = [330 + g() * 150, 380 + g() * 90]
  return `<circle cx="${q(x)}" cy="${q(Math.min(y, 560))}" r="${q(ru(0.9, 1.8))}" fill="${elige(['#fff4f8', '#ffd2dc', '#ffffff', '#d8e4ff'])}"/>`
})
const CUMULO_NEB = Array.from({ length: 7 }, (_, i) => {
  const [x, y] = i === 0 ? LUZ : [LUZ[0] + g() * 30, LUZ[1] + g() * 22]
  const s = i === 0 ? 1.3 : i < 3 ? 0.8 : 0.5
  return `<g transform="translate(${q(x)} ${q(y)}) scale(${s})"><circle r="16" fill="url(#gl)"/>${i < 2 ? '<path d="M0-26L.9-.9L26 0L.9 .9L0 26L-.9 .9L-26 0L-.9-.9Z" fill="#e6efff" fill-opacity=".7"/>' : ''}<circle r="2.2" fill="#eef4ff"/></g>`
}).join('')

const TENUES = capa(Array.from({ length: 540 }, () => ({ x: n(0, 1600), y: n(0, 1000), c: colorEstrella(), w: 0.9 })), () => 0.5)
const TITILAN = [5.2, 6.8, 8.1, 4.6, 7.3].map((dur, i) => ({
  d: capa(Array.from({ length: 26 }, () => ({ x: n(0, 1600), y: n(0, 1000), c: colorEstrella(), w: r() < 0.3 ? 2.2 : 1.6 })), w => (w > 2 ? 0.95 : 0.8)),
  dur,
  d0: i * 1.7,
}))
const BRILLANTES = Array.from({ length: 40 }, () => ({ x: n(20, 1580), y: n(20, 980), c: colorEstrella() }))
  .filter(e => Math.hypot(e.x - C[0], (e.y - C[1]) * 1.8) > 330 && Math.hypot(e.x - 330, e.y - 360) > 190)
  .slice(0, 16)
  .map((e, i) => {
    const k = i < 3 ? 1.1 : ru(0.6, 0.95)
    const puas = i < 3 ? `<path d="M0-15L.6-.6L15 0L.6 .6L0 15L-.6 .6L-15 0L-.6-.6Z" fill="${e.c}" fill-opacity=".4"/>` : ''
    return `<g transform="translate(${e.x} ${e.y}) scale(${q(k)})"><circle r="9" fill="url(#gl)" fill-opacity=".8"/>${puas}<circle r="1.7" fill="${e.c}"/></g>`
  })
  .join('')

const ARCO_MINI = [0, 1]
  .map(a => {
    const ps = Array.from({ length: 14 }, (_, i): V => {
      const th = (i / 13) * 4.2
      const rr = 0.13 * Math.exp(0.5 * th)
      return [rr * Math.cos(th + a * Math.PI), rr * Math.sin(th + a * Math.PI)]
    })
    return `M${ps.map(([x, y]) => `${q(x * 10) / 10} ${q(y * 10) / 10}`).join('L')}`
  })
  .join('')
const LEJANAS = (
  [
    [640, 170, 's', 16, 30, 0.55],
    [1512, 828, 'b', 26, -32, 1],
    [905, 884, 'e', 10, 20, 0.62],
    [566, 640, 'e', 7, -40, 0.7],
    [112, 468, 'b', 18, 64, 1],
    [1484, 140, 's', 12, -40, 0.45],
    [770, 420, 'e', 6, 10, 0.75],
    [1034, 118, 'b', 12, 8, 1],
    [930, 610, 's', 9, 60, 0.6],
  ] as [number, number, string, number, number, number][]
)
  .map(([x, y, t, l, a, f]) => {
    const pre = `<g transform="translate(${x} ${y}) rotate(${a}) scale(${l} ${q(l * f)})">`
    if (t === 'e') return `${pre}<circle r="1" fill="url(#ge)"/></g>`
    if (t === 'b') return `${pre}<path d="M-1 0C-.4-.17 .4-.17 1 0C.4 .17-.4 .17-1 0Z" fill="url(#gb)"/><path d="M-.75 .03H.75" stroke="#120c16" stroke-width=".035" stroke-opacity=".7"/><circle r=".16" fill="url(#ge)"/></g>`
    return `${pre}<circle r="1" fill="url(#gsp)"/><path d="${ARCO_MINI}" fill="none" stroke="#d6e0ff" stroke-width=".11" stroke-opacity=".5"/><circle r=".2" fill="url(#ge)"/></g>`
  })
  .join('')

const PUAS = 'M0-130L2.4-2.4L130 0L2.4 2.4L0 130L-2.4 2.4L-130 0L-2.4-2.4Z'

const ANILLOS = Array.from({ length: 7 }, (_, i) => {
  const x = i / 6
  return { r: 30 + x * (RMAX - 10), a: -q(6 + 58 * (1 - x) ** 1.6), s: q(1 - 0.1 * x) }
})
const MASCARAS_TW = ANILLOS.map(({ r }, i) => {
  const o = (k: number) => q((ANILLOS[k]?.r ?? 480) / 4.8) / 100
  const stops = i === 0 ? [[0, 1], [o(0), 1], [o(1), 0]] : i === ANILLOS.length - 1 ? [[o(i - 1), 0], [o(i), 1]] : [[o(i - 1), 0], [o(i), 1], [o(i + 1), 0]]
  return `<radialGradient id="twg${i}" cx="0" cy="0" r="480" gradientUnits="userSpaceOnUse">${stops.map(([p, a]) => `<stop offset="${p}" stop-color="#fff" stop-opacity="${a}"/>`).join('')}</radialGradient><mask id="tw${i}" maskUnits="userSpaceOnUse" x="-480" y="-480" width="960" height="960"><rect x="-480" y="-480" width="960" height="960" fill="url(#twg${i})"/></mask>`
}).join('')

const COMETA_K: V = [1480, 690]
const COLA_ION = 'M0-1.6L300-9L300 9L0 1.6Z'
const HALO_ION = 'M0-5L290-30L290 30L0 5Z'
const ESTELAS = 'M6-.8L270-26L272-21L6 .2ZM6 .2L280 18L278 23L6 1Z'
const COLA_POLVO = 'M0-3C90-2 170 20 242 66L214 146C150 96 70 34 0 5Z'
const NUCLEO_POLVO = 'M0-2C90 0 166 18 230 56L216 80C152 46 70 15 0 3Z'

const opNebulosa = (e: number) => 0.12 + 0.88 * e

const PW = 300
const PH = 142
const MARCO = 'M18 0H292L300 8V124L282 142H8L0 134V18Z'
const INTERIOR = 'M21 5H290L295 10V122L280 137H11L5 131V20Z'
const ESQUINA = esquina('ind', PH + 30)
const LINEA = '#b48cff'
const ACENTO = '#5fe0ff'

function fila(y: number, etiqueta: string, v: number | null, txtAntes: number | null, i: number, mueve: boolean, funde: boolean, grad: string) {
  const f = (x: number | null) => Math.max(0.001, Math.min(1, (x ?? 0) / 100)).toFixed(4)
  const ticks = Array.from({ length: 11 }, (_, k) => 18 + k * 26.4)
  return `<text x="18" y="${y}" class="rot">${etiqueta}</text>
<text x="282" y="${y + 6}" class="val${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text x="282" y="${y + 6}" class="val xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}
<path d="${ticks.map(x => `M${q(x)} ${y + 11}v3`).join('')}" stroke="#8fe9ff" stroke-opacity=".45"/>
<rect x="18" y="${y + 16}" width="264" height="8" fill="#fff" fill-opacity=".06" stroke="${LINEA}" stroke-opacity=".4"/>
<rect${mueve ? ` class="xb${i}"` : ''} x="18" y="${y + 16}" width="264" height="8" fill="url(#${grad})" style="transform-origin:18px ${y + 16}px;transform:scaleX(${f(v)})"/>
<path d="${ticks.slice(1, 10).map(x => `M${q(x)} ${y + 16}v8`).join('')}" stroke="#0a0820" stroke-opacity=".85"/>`
}

// ---------- Clawd: flota atado a su módulo con traje espacial ----------

type P = [number, number]
const U = 3.2
const UA = 2.3
const NAVE: P = [1318, 778]
const CASCO_Y = NAVE[1] - 17
const CASA: P = [1300, CASCO_Y]
const ESCOTILLA: P = [1338, CASCO_Y]
const ANCLA: P = [1331, CASCO_Y - 5]
const D_TAREA = 18
const PUNTOS: [number, number, number, number][] = [[0, ...CASA, -1], [0.08, ...CASA, -1], [0.18, 1264, 726, -1], [0.32, 1228, 690, -1], [0.46, 1252, 658, 1], [0.6, 1302, 684, 1], [0.72, 1280, 724, -1], [0.84, ...CASA, -1], [1, ...CASA, -1]]
const TAREA = recorrido('kt', PUNTOS, D_TAREA)
// Cabo de seguridad: un segmento unitario desde el ancla que gira y se estira hasta la cintura de Clawd en cada parada.
const CABO = (() => {
  let previo = 0
  const kf = PUNTOS.map(([t, x, y]) => {
    let a = (Math.atan2(y - 16 - ANCLA[1], x - ANCLA[0]) * 180) / Math.PI
    while (a - previo > 180) a -= 360
    while (a - previo < -180) a += 360
    previo = a
    return `${+(t * 100).toFixed(1)}%{transform:rotate(${a.toFixed(1)}deg) scaleX(${Math.hypot(x - ANCLA[0], y - 16 - ANCLA[1]).toFixed(1)})}`
  }).join('')
  return `.ktt{animation:ktt ${D_TAREA}s ease-in-out infinite}@keyframes ktt{${kf}}`
})()
const CSS_TAREA =
  TAREA.css.slice(0, TAREA.css.indexOf('.ktq')) +
  '.kt{animation-timing-function:ease-in-out}' +
  CABO +
  `.ktv{animation:ktv ${D_TAREA}s linear infinite}@keyframes ktv{0%,9%{opacity:0}10%,81%{opacity:1}82%,100%{opacity:0}}` +
  `.ktw{animation:ktw ${D_TAREA}s ease-in-out infinite}@keyframes ktw{0%,10%{transform:none}30%{transform:rotate(-22deg)}46%{transform:rotate(14deg)}62%{transform:rotate(26deg)}76%{transform:rotate(6deg)}84%,100%{transform:none}}`
const ESTACIONES: P[] = [[1200, CASCO_Y], [1373, CASCO_Y], [1440, CASCO_Y]]
// Ciclo del ayudante: enciende la linterna del casco, se inclina y barre con el haz su panel solar hasta el destello de la celda revisada; apaga y se endereza.
const D_AYUDA = 8
const LAMPARA: P = [19, -17.5]
const BARRIDOS: [P, P][] = [[[20, 17], [-12, 17]], [[44, 17], [70, 17]], [[12, 17], [-20, 17]]]
const FAENA = recorrido('kh', [[0, 0, 0, -1], [0.14, 0, 0, -1], [0.15, 0, 0, 1], [0.16, 0, 0, 1], [0.22, 2, 0, 1], [0.62, 2, 0, 1], [0.63, 2, 0, -1], [0.64, 2, 0, -1], [0.72, 0, 0, -1], [1, 0, 0, -1]], D_AYUDA)
const barrido = ([a, b]: [P, P], i: number) => {
  const haz = (x: number, y: number) => `rotate(${q((Math.atan2(y - LAMPARA[1], x - LAMPARA[0]) * 180) / Math.PI)}deg) scale(${q(Math.hypot(x - LAMPARA[0], y - LAMPARA[1]))})`
  const mancha = (x: number, y: number) => `translate(${q(x)}px,${q(y)}px)`
  const kf = (f: (x: number, y: number) => string) =>
    `0%,25%{opacity:0;transform:${f(...a)}}27%{opacity:1;transform:${f(...a)}}${[0.25, 0.5, 0.75, 1].map(u => `${q(27 + 23 * u)}%{transform:${f(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)}}`).join('')}57%{opacity:1;transform:${f(...b)}}60%{opacity:0;transform:${f(...b)}}60.1%,100%{opacity:0;transform:${f(...a)}}`
  return `.kh${i}b{animation:kh${i}b ${D_AYUDA}s linear infinite}@keyframes kh${i}b{${kf(haz)}}.kh${i}s{animation:kh${i}s ${D_AYUDA}s linear infinite}@keyframes kh${i}s{${kf(mancha)}}`
}
const CSS_AYUDA =
  FAENA.css.slice(0, FAENA.css.indexOf('.khq')) +
  '.kh{animation-timing-function:ease-in-out}' +
  `.khc{animation:khc ${D_AYUDA}s ease-in-out infinite}@keyframes khc{0%,15%{transform:none}22%,60%{transform:rotate(8deg)}68%,100%{transform:none}}` +
  `.khf{animation:khf ${D_AYUDA}s linear infinite}@keyframes khf{0%,23%{opacity:0}25%,58%{opacity:1}60%,100%{opacity:0}}` +
  `.khg{animation:khg ${D_AYUDA}s ease-out infinite}@keyframes khg{0%,49%{opacity:0;transform:scale(.2)}52%{opacity:1;transform:rotate(45deg)}57%{opacity:0;transform:rotate(90deg) scale(.3)}57.1%,100%{opacity:0;transform:scale(.2)}}` +
  BARRIDOS.map(barrido).join('')
const CSS_TROPIEZO = `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:rotate(-14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}20%{transform:translate(-16px,0) rotate(-82deg)}62%{transform:translate(-16px,0) rotate(-82deg);animation-timing-function:ease-out}76%{transform:translate(-6px,-8px) rotate(-18deg)}88%,100%{transform:none}}`
// Traje EVA en celdas de medio píxel: casco blanco con visor por donde se ve la cara, collarín, panel de pecho, guantes,
// botas y linterna al costado del casco. Reemplaza al cuerpo (#kb) y a las patas, así acompaña cada pose y cada respiración.
const TRAJE_DEFS = CLAWD_DEFS.replace(/<path id="kb"[^>]*\/>/, `<g id="kb"><path d="M0 4h17v2h-2v2H2V6H0z" fill="url(#kbs)"/><path d="M0 4h1v2H0zM16 4h1v2h-1z" fill="#a2a6b8"/><path d="M2 7.3h13v.7H2z" fill="#9a9eb0" fill-opacity=".6"/>` +
  `<path d="M3-1.5h11v.5h1v.5h.5v5H1.5v-5H2v-.5h1z" fill="url(#kbh)"/><path d="M3.5.8h10v.5h.5v2.9h-.5v.5h-10v-.5H3V1.3h.5z" fill="#d77757"/><path d="M3.5.8h10v.5h.5v2.9h-.5v.5h-10v-.5H3V1.3h.5z" fill="#9fd0ff" fill-opacity=".16"/><path d="M5.5 1.3h2v.5h-2zM5 1.8h.5v.8H5z" fill="#fff" fill-opacity=".6"/>` +
  `<path d="M2.5 4.5h12v.6h-12z" fill="#868a9e"/><path d="M6 5.4h5v1.8H6z" fill="#7e8498"/><path d="M6.5 5.9h.6v.6h-.6z" fill="#ff6b5a"/><path d="M7.5 5.9h.6v.6h-.6z" fill="#6bffa0"/><path d="M8.6 5.8h1.9v1h-1.9z" fill="#bfe4ff"/>` +
  `<path d="M15.5 1.4h1.4v2h-1.4z" fill="#8a8ea2"/><path d="M16.5 1.7h.5v1.4h-.5z" fill="#fff4d6"/></g>` +
  `<linearGradient id="kbs" x1="2" y1="0" x2="15" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f6f7fb"/><stop offset="1" stop-color="#c4c8d6"/></linearGradient>` +
  `<linearGradient id="kbh" x1="2" y1="-1.5" x2="15" y2="4.5" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e2e5ee"/><stop offset="1" stop-color="#b4b8c8"/></linearGradient>` +
  `<linearGradient id="kbp" x1="0" y1="8" x2="0" y2="10" gradientUnits="userSpaceOnUse"><stop offset=".5" stop-color="#e4e7ef"/><stop offset=".5" stop-color="#8a8ea2"/></linearGradient>`).replace(/(<path id="k[12]" d="[^"]*") fill="[^"]*"/g, '$1 fill="url(#kbp)"')
// Satélite de comunicaciones en tres cuartos: bus forrado en manta térmica dorada y arrugada con radiador blanco arriba (el piso de
// Clawd), alas solares sobre yugos, parabólica orientada hacia la galaxia y antena látigo con la baliza. Luz desde el núcleo, arriba a la izquierda.
const FONDO_NAVE = 42
const BALIZA: P = [-55, -43]
type Cuad = [P, P, P, P]
const ORO = ['#2e1804', '#52320c', '#7c5016', '#a46e22', '#c68e32', '#e0b04e', '#f2cf7c', '#fff0c0']
const xy = (p: P) => `${q(p[0])} ${q(p[1])}`
// Manta arrugada: rejilla con vértices desplazados al azar, triángulos agrupados por tono para dibujar pocos trazados.
function manta(c: Cuad, nx: number, ny: number, semilla: number, luz: (u: number, v: number) => number) {
  const { r } = azar(semilla)
  const pt: P[][] = []
  for (let j = 0; j <= ny; j++) {
    const fila: P[] = []
    for (let i = 0; i <= nx; i++) {
      const borde = i === 0 || j === 0 || i === nx || j === ny
      const u = (i + (borde ? 0 : (r() - 0.5) * 0.9)) / nx
      const v = (j + (borde ? 0 : (r() - 0.5) * 0.9)) / ny
      const k = (n: 0 | 1) => (1 - u) * (1 - v) * c[0][n] + u * (1 - v) * c[1][n] + u * v * c[2][n] + (1 - u) * v * c[3][n]
      fila.push([k(0), k(1)])
    }
    pt.push(fila)
  }
  const tonos = ORO.map(() => '')
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const [a, b, cc, d] = [pt[j]![i]!, pt[j]![i + 1]!, pt[j + 1]![i + 1]!, pt[j + 1]![i]!]
      const tris = (i + j) % 2 ? [[a, b, cc], [a, cc, d]] : [[a, b, d], [b, cc, d]]
      for (const t of tris) {
        const k = Math.max(0, Math.min(ORO.length - 1, Math.round((luz((i + 0.5) / nx, (j + 0.5) / ny) + (r() - 0.5) * 0.42) * (ORO.length - 1))))
        tonos[k] += `M${t.map(xy).join('L')}Z`
      }
    }
  return tonos.map((d, k) => (d ? `<path d="${d}" fill="${ORO[k]}"/>` : '')).join('')
}
const MODULO = (() => {
  const hx = ESCOTILLA[0] - NAVE[0]
  const frente: Cuad = [[-62, -6], [62, -6], [62, 42], [-62, 42]]
  const lado: Cuad = [[62, -6], [78, -22], [78, 26], [62, 42]]
  const techo = 'M-62-6H62L78-22H-46Z'
  const poli = (c: Cuad) => `M${c.map(xy).join('L')}Z`
  const panel = (a: number) => {
    const celdas = [0, 1, 2].flatMap(i => [0, 1, 2, 3, 4].map(j => `M${q(a + 0.8 + i * 6.73)} ${q(-6.2 + j * 6.64)}h5.93v5.84h-5.93z`)).join('')
    return `<path d="M${a} -7h21v34h-21z" fill="#0a1028"/><path d="${celdas}" fill="url(#kqp)"/><path d="M${a} -7h21v34h-21z" fill="url(#kqs)"/>`
  }
  const ala = (s: 1 | -1) => {
    const raiz = s > 0 ? 70 : -62
    const borde = s > 0 ? 92 : -86
    const nudo = s > 0 ? 80 : -72
    const vara = (x1: number, y1: number, x2: number, y2: number) => {
      const l = Math.hypot(x2 - x1, y2 - y1)
      const [nx, ny] = [(-(y2 - y1) / l) * 0.65, ((x2 - x1) / l) * 0.65]
      return `M${q(x1 + nx)} ${q(y1 + ny)}L${q(x2 + nx)} ${q(y2 + ny)}L${q(x2 - nx)} ${q(y2 - ny)}L${q(x1 - nx)} ${q(y1 - ny)}Z`
    }
    const paneles = (s > 0 ? [92, 114.5, 137] : [-107, -129.5, -152]).map(panel).join('')
    return `<path d="M${raiz} 9.1H${s * 159}v1.8H${raiz}z" fill="#8a8ea2"/>${paneles}<path d="${vara(borde, -5, nudo, 10)}${vara(borde, 25, nudo, 10)}" fill="#b4b8c8"/><path d="M${nudo - 2.5} 7.5h5v5h-5z" fill="#9a9eb0"/><path d="M${nudo - 2.5} 7.5h5v1.3h-5z" fill="#e2e4ec"/>`
  }
  const rayas = [1, 2, 3, 4, 5, 6, 7, 8].map(k => `M${q(-62 + k * 13.8)} -6L${q(-46 + k * 13.8)} -22h.8L${q(-61.2 + k * 13.8)} -6Z`).join('')
  const plato = `<g transform="translate(96 -52) rotate(-30)"><path d="M-24 0A24 13 0 0 0 24 0Z" fill="url(#kqb)"/><ellipse rx="24" ry="7" fill="url(#kqc)"/><path d="M-19-2L0-18M19-2L0-18M0 5.5L0-18" stroke="#c4c7d4" stroke-width=".8"/><path d="M-2.2-21h4.4v4.5h-4.4z" fill="#d0d2de"/><path d="M-2.2-16.5h4.4v1h-4.4z" fill="#4a4858"/></g>`
  return `<g transform="translate(${NAVE[0]} ${NAVE[1]})">${ala(-1)}${ala(1)}
<path d="${poli(lado)}" fill="#7c5016"/>${manta(lado, 2, 5, 61, (u, v) => 0.34 - 0.22 * v - 0.08 * u)}<path d="${poli(lado)}" fill="url(#kqd)"/>
<path d="${poli(frente)}" fill="#a46e22"/>${manta(frente, 11, 5, 37, (u, v) => 0.72 - 0.32 * v - 0.14 * u)}<path d="${poli(frente)}" fill="url(#kql)"/><path d="${poli(frente)}" fill="url(#kqa)"/>
<path d="${techo}" fill="url(#kqt)"/><path d="${rayas}" fill="#7e8298" fill-opacity=".22"/><path d="M-62-6H62v-1.1H-62z" fill="#fff" fill-opacity=".75"/><path d="M62-6L78-22v1.4L62-4.6Z" fill="#fff" fill-opacity=".4"/>
<ellipse cx="${hx}" cy="-14.5" rx="9" ry="3" fill="#9a9db0"/><ellipse cx="${hx}" cy="-15" rx="7" ry="2.2" fill="#e2e4ec"/>
<path d="M-58-10h6v3h-6z" fill="#8a8ea2"/><path d="M-55.5-42h1v33h-1z" fill="#c9ccd8"/><circle cx="${BALIZA[0]}" cy="${BALIZA[1]}" r="1.3" fill="#d8dce6"/>
<path d="M68.8-19.6L71.2-22.4L103.2-43L100.8-40.2Z" fill="#a4a8b8"/>${plato}
<path d="M-55 42h6l2 5h-10zM49 42h6l2 5h-10z" fill="#4a4a5a"/><path d="M-57 47h10v.9h-10zM47 47h10v.9h-10z" fill="#24222e"/></g>`
})()
const CORTE_NAVE = `<clipPath id="kcl"><path d="M0 0H1600V1000H0ZM${NAVE[0] - 62} ${CASCO_Y}H${NAVE[0] + 78}V${NAVE[1] + FONDO_NAVE}H${NAVE[0] - 62}Z" clip-rule="evenodd"/></clipPath>
<linearGradient id="kqt" x1="-62" y1="-6" x2="78" y2="-22" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f4f5fa"/><stop offset="1" stop-color="#c6c9d6"/></linearGradient>
<linearGradient id="kqa" x1="0" y1="-6" x2="0" y2="42" gradientUnits="userSpaceOnUse"><stop offset=".5" stop-color="#1a0e04" stop-opacity="0"/><stop offset="1" stop-color="#1a0e04" stop-opacity=".5"/></linearGradient>
<radialGradient id="kql" cx="-62" cy="-6" r="130" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff4d8" stop-opacity=".22"/><stop offset="1" stop-color="#fff4d8" stop-opacity="0"/></radialGradient>
<linearGradient id="kqd" x1="0" y1="-22" x2="0" y2="42" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#140a1e" stop-opacity=".3"/><stop offset="1" stop-color="#140a1e" stop-opacity=".65"/></linearGradient>
<linearGradient id="kqp" x1="-160" y1="-7" x2="160" y2="27" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3048a0"/><stop offset=".5" stop-color="#1a2660"/><stop offset="1" stop-color="#162058"/></linearGradient>
<linearGradient id="kqs" x1="-160" y1="-20" x2="-70" y2="40" gradientUnits="userSpaceOnUse"><stop offset=".3" stop-color="#c8b8ff" stop-opacity="0"/><stop offset=".45" stop-color="#c8b8ff" stop-opacity=".2"/><stop offset=".6" stop-color="#c8b8ff" stop-opacity="0"/></linearGradient>
<linearGradient id="kqb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8e9f0"/><stop offset="1" stop-color="#76788c"/></linearGradient>
<radialGradient id="kqc" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#d0d2de"/><stop offset="1" stop-color="#8a8ca0"/></radialGradient>`

// Salida por la escotilla: sube desde dentro del módulo y avanza por el techo hasta su lugar, flotando con suavidad.
function tramo(nombre: string, pts: P[], desdeMs: number, ahoraMs: number, retardo = 0) {
  const largos = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]))
  const total = largos.reduce((a, b) => a + b, 0)
  const dur = Math.max(0.3, total / 40)
  const t = transcurrido(desdeMs, ahoraMs) / 1000 - retardo
  const vivo = enCurso(desdeMs, ahoraMs, (dur + retardo) * 1000)
  let acc = 0
  const kf = pts.map((p, i) => `${+((100 * (acc += i ? largos[i - 1]! : 0)) / total).toFixed(1)}%{transform:translate(${p[0]}px,${p[1]}px)}`).join('')
  return { vivo, css: vivo ? `.${nombre}{animation:${nombre} ${dur.toFixed(2)}s ease-in-out ${(-t).toFixed(3)}s 1 both}@keyframes ${nombre}{${kf}}` : '' }
}


function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) return `<g class="kxr" ${retEv}>${html}</g>`
    return html
  }

  let principal: string
  const tarea = enTarea(s)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), CASA, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA)
    reglas.push(`.kt,.kto,.ktt,.ktv,.ktw{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="ktw" style="transform-origin:8.5px 5px"><use href="#k1"/><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g></g>`
    const cabo = `<g class="ktv" opacity="0"><g transform="translate(${ANCLA[0]} ${ANCLA[1]})"><g class="ktt"><path d="M0-.55H1V.55H0Z" fill="#e8ecf4" fill-opacity=".8"/></g></g></g>`
    principal = `${cabo}<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt">${evento(escala(U, cuerpo))}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css.replace('linear', 'ease-in-out'))
    const destino = TAREA.lugar(faseAlParar(s, D_TAREA))
    principal = figura(CASA, evento(escala(U, sprite({ mira: destino[0] < CASA[0] ? 1 : -1 }))), 'kv')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}" x="-1"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? `<g transform="translate(-6 -7)"><path d="M0 0h7v3H5v1H4V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a3466"/></g>` : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(CASA, evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`)))
  }

  const dentro: P = [ESCOTILLA[0], NAVE[1] + 26]
  const ayudantes = ESTACIONES.map((est, i) => {
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? tramo(`kae${i}`, [dentro, ESCOTILLA, est], s.ayudantesMs, ahoraMs, i * 1.4) : sale ? tramo(`kas${i}`, [est, ESCOTILLA, dentro], s.ayudantesMs, ahoraMs, i * 1.2) : null
    if (sale && !p?.vivo) return ''
    if (p?.vivo) {
      reglas.push(p.css)
      return figura(sale ? dentro : est, escala(UA, sprite({ mira: est[0] < ESCOTILLA[0] ? (sale ? 1 : -1) : sale ? -1 : 1 })), entra ? `kae${i}` : `kas${i}`)
    }
    const fase = `style="animation-delay:${enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)}"`
    const [a, b] = BARRIDOS[i]!
    const cuerpo = `<use href="#k1"/><use href="#kb"/><g class="kho" ${fase} transform="translate(-1 0)"><use href="#ko"/></g><g class="khf" ${fase} opacity="0"><circle cx="16.75" cy="2.4" r="1.7" fill="#fff4d6" fill-opacity=".35"/><circle cx="16.75" cy="2.4" r=".7" fill="#fffaf0"/></g>`
    const luz = `<g transform="translate(${LAMPARA[0]} ${LAMPARA[1]})"><path class="kh${i}b" ${fase} d="M0-.03L1-.15V.15Z" fill="#fff2cf" fill-opacity=".13" transform="scale(0)"/></g><g class="kh${i}s" ${fase} opacity="0" transform="translate(${a[0]} ${a[1]})"><ellipse rx="10" ry="4" fill="#fff2cf" fill-opacity=".18"/><ellipse rx="5" ry="2" fill="#fff6dc" fill-opacity=".5"/></g><g transform="translate(${b[0]} ${b[1]})"><path class="khg" ${fase} opacity="0" d="M0-3.4L.5-.5L3.4 0L.5.5L0 3.4L-.5.5L-3.4 0L-.5-.5Z" fill="#fffaf0"/></g>`
    return `<g transform="translate(${est[0]} ${est[1]})">${luz}<g class="kh" ${fase}><g class="khc" ${fase}>${evento(escala(UA, cuerpo), true)}</g></g></g>`
  }).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)

  return `${principal}<g clip-path="url(#kcl)">${ayudantes}</g>`
}

export function galaxia(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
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
  const mueveCtx = c !== cA
  if (mueveCtx) reglas.push(pasoC('xao', `opacity:${opBrazos(cA).toFixed(3)}`), pasoC('xan', 'opacity:0'))
  const brazosEn = (id: string) =>
    mueveCtx
      ? `<g class="xao" opacity="0"><g mask="url(#mb0)"><use href="#${id}"/></g></g><g class="xan" opacity="${opBrazos(c).toFixed(3)}"><g mask="url(#mb1)"><use href="#${id}"/></g></g>`
      : `<g opacity="${opBrazos(c).toFixed(3)}"><g mask="url(#mb1)"><use href="#${id}"/></g></g>`
  const enrolla = (capa: string) =>
    ev === 'compacta'
      ? `<g style="isolation:isolate">${ANILLOS.map((a, i) => `<g mask="url(#tw${i})" style="mix-blend-mode:plus-lighter"><g class="tz" style="--a:${a.a}deg;--s:${a.s};animation-delay:${retraso()}">${capa}</g></g>`).join('')}</g>`
      : capa
  const capaA = enrolla(brazosEn('brA'))
  const capaB = enrolla(brazosEn('brB'))
  const mascaraR = (id: string, rc: number) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="-480" y="-480" width="960" height="960"><circle r="${rc.toFixed(1)}" fill="url(#mr)"/></mask>`
  const mascaraBr = `${mueveCtx ? mascaraR('mb0', rcDe(cA)) : ''}${mascaraR('mb1', rcDe(c))}<g id="brA">${BRAZOS_ABAJO}</g><g id="brB">${BRAZOS_ARRIBA}</g>`

  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)
  const mueveE = E !== Ea
  if (mueveE) reglas.push(pasoL('xe', `opacity:${opNebulosa(Ea).toFixed(4)}`))
  const claseE = mueveE ? ' class="xe"' : ''
  const opE = opNebulosa(E).toFixed(4)

  const jv = unionItems(JOVENES.length, E, Ea, mueveE)
  if (jv.total > jv.desde) reglas.push(jv.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const jovenes =
    JOVENES.slice(0, jv.desde).join('') +
    (jv.total > jv.desde ? `<g class="${jv.sale ? 'xfo' : 'xfi'}"${jv.sale ? ' opacity="0"' : ''}>${JOVENES.slice(jv.desde, jv.total).join('')}</g>` : '')

  const capaGas = (l: [string, string, number, string][]) => l.map(([d, col, o, f]) => `<path d="${d}" fill="${col}" fill-opacity="${o}" filter="url(#${f})"/>`).join('')
  const nebulosa = `<g${claseE} opacity="${opE}">${capaGas(REFLEJO)}${capaGas(GAS)}
<g mask="url(#memi)"><rect x="-40" y="40" width="720" height="720" filter="url(#tx1)"/></g><g mask="url(#mref)"><rect x="-40" y="40" width="720" height="720" filter="url(#tx2)"/></g>
<g class="lt" style="${fase(11, 1, 0, 2)}"><path d="${NUCLEO_GAS}" fill="#ffe2ec" fill-opacity=".4" filter="url(#b16)"/></g>
<path d="${BAHIA}" fill="#07040e" fill-opacity=".55" filter="url(#b16)"/><path d="${GLOBULOS}" fill="#06040a" fill-opacity=".7" filter="url(#b6)"/></g>
<g${claseE} opacity="${opE}">${CUMULO_NEB}</g>
<g>${jovenes}</g>`

  const k = K_GIRO
  const giro = `style="${fase(D_GIRO, k)}"`
  const marco = `transform="translate(${C[0]} ${C[1]}) rotate(${INCL}) scale(1 ${P})"`
  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xw', `opacity:${w0.toFixed(3)}`))
  const claseW = hayTrabajo ? ' class="xw"' : ''
  const trabajo = extras
    ? `<g transform="translate(${C[0]} ${C[1]}) rotate(${INCL})"><g${claseW} opacity="${w1}"><g transform="scale(1 .62)"><circle r="120" fill="url(#bu1)" fill-opacity=".45"/></g><g filter="url(#bj16)"><path d="M-30-8C-22-100-36-230-16-340C-2-362 12-362 20-340C38-230 22-100 30-8Z" fill="url(#jt)"/><path d="M-30 8C-22 100-36 230-16 340C-2 362 12 362 20 340C38 230 22 100 30 8Z" fill="url(#jt2)"/></g><g filter="url(#bj9)"><path d="M-9-8C-7-90-12-190-4-300C-1-308 1-308 4-300C12-190 7-90 9-8Z" fill="url(#jt)" fill-opacity=".7"/><path d="M-9 8C-7 90-12 190-4 300C-1 308 1 308 4 300C12 190 7 90 9 8Z" fill="url(#jt2)" fill-opacity=".7"/></g></g></g>`
    : ''

  const galaxiaSvg = `<g ${marco}><circle r="${RMAX + 190}" fill="url(#ha)"/><g class="gi" ${giro}><circle r="${RMAX + 50}" fill="url(#dg)"/><g fill="none" stroke-linecap="round">${DISCO}</g>${capaA}</g></g>
<g transform="translate(${C[0]} ${C[1]}) rotate(${INCL}) scale(1 .62)"><circle r="160" fill="url(#bu0)"/><circle r="66" fill="url(#bu1)"/><circle r="20" fill="url(#bu2)"/>${ev === 'compacta' ? `<g class="cz" style="animation-delay:${retraso()}"><circle r="110" fill="url(#bu1)"/><circle r="40" fill="url(#bu2)"/></g>` : ''}</g>
<g ${marco}><g class="gi" ${giro}>${capaB}</g></g>${trabajo}`

  const mueveC = s.contexto !== null && antesC !== s.contexto
  const mueveL = s.limite !== null && antesL !== s.limite
  const f01 = (x: number | null) => Math.max(0.001, Math.min(1, (x ?? 0) / 100)).toFixed(4)
  if (mueveC) reglas.push(pasoC('xb0', `transform:scaleX(${f01(antesC)})`))
  if (mueveL) reglas.push(pasoL('xb1', `transform:scaleX(${f01(antesL)})`))
  const velo = (espera: boolean, calma: boolean) => [espera ? 0.15 : calma ? 0.4 : 1, espera ? 0.75 : calma ? 0.55 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xq${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xq${i}" opacity="${veloAhora[i]}">${html}</g>`)
  const fiesta = ev === 'cometa' || ev === 'envio'
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas) : ''
  if (s.clawd && fiesta) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))

  const ret = `style="animation-delay:${retraso()}"`
  const con = (d: number) => `style="animation-delay:${retraso(d)}"`
  let evento = ''
  if (ev === 'fugaz')
    evento = `<g transform="translate(${q(FUGAZ[0])} ${q(FUGAZ[1])}) rotate(-30)"><g class="nf" ${ret}><circle r="34" fill="url(#gp)"/><path d="M-2-.8L-26 0L-2 .8ZM2-.8L26 0L2 .8Z" transform="rotate(90)" fill="#ffe2ee" fill-opacity=".8"/><circle r="2.2" fill="#fff"/></g></g>`
  else if (ev === 'cometa') {
    const ms = s.trabajadoMs + (s.desdeMs === null ? 0 : Math.max(0, s.eventoMs - s.desdeMs))
    const v = s.eventoMs / 1000 + ((k - 1) * ms) / 1000
    const giroEv = -2 * Math.PI * ((((v / D_GIRO) % 1) + 1) % 1)
    const meta: V = [1318, 610]
    const elegido = SN_CAND.map(cd => ({ ...cd, s: aPantalla(cd.p, giroEv) }))
      .filter(cd => cd.s[0] > 1195 && cd.s[0] < 1390 && cd.s[1] > 250 && cd.s[1] < 750 && Math.hypot(cd.s[0] - C[0], cd.s[1] - C[1]) > 100)
      .sort((x, y) => Math.hypot(x.s[0] - meta[0], x.s[1] - meta[1]) - Math.hypot(y.s[0] - meta[0], y.s[1] - meta[1]))[0]
    const flash = `<g class="s1" ${ret}><circle r="150" fill="url(#gs)"/></g><g class="sh" ${con(0.3)}><circle r="34" fill="url(#gsh)"/></g><g class="s3" ${ret}><path d="${PUAS}" fill="#e8f2ff"/><path d="${PUAS}" transform="rotate(45) scale(.35)" fill="#d4e6ff"/></g><g class="s2" ${ret}><circle r="24" fill="url(#gw)"/></g>`
    evento = elegido
      ? `<g ${marco}><g class="gi" ${giro}><g transform="translate(${q(elegido.p[0])} ${q(elegido.p[1])})"><g class="gc" ${giro}><g transform="scale(1 ${1 / P}) rotate(${-INCL})">${flash}</g></g></g></g></g>`
      : `<g transform="translate(${meta[0]} ${meta[1]})">${flash}</g>`
  } else if (ev === 'rayo')
    evento = `<g class="rw" ${ret}><rect x="300" y="-200" width="1500" height="1400" fill="url(#rojo)"/></g><g ${marco}><g class="rr" ${ret}><circle r="100" fill="url(#ond)"/></g><g class="rr" ${con(0.35)}><circle r="100" fill="url(#ond)" fill-opacity=".55"/></g></g><g transform="translate(${C[0]} ${C[1]})"><g class="rf" ${ret}><circle r="80" fill="url(#gr)"/></g></g>`
  else if (ev === 'envio')
    evento = `<g transform="translate(${COMETA_K[0]} ${COMETA_K[1]})"><g class="cm" ${ret}><g transform="rotate(-30)"><g class="ct" ${ret}>
<path d="${COLA_POLVO}" fill="url(#kd)" fill-opacity=".72" filter="url(#bk6)"/><path d="${NUCLEO_POLVO}" fill="url(#kd)" fill-opacity=".9" filter="url(#bk3)"/>
<path d="${HALO_ION}" fill="url(#ki)" fill-opacity=".35" filter="url(#bk6)"/><path d="${ESTELAS}" fill="url(#ki)" fill-opacity=".5" filter="url(#bk1)"/><path d="${COLA_ION}" fill="url(#ki)" filter="url(#bk2)"/></g>
<circle r="26" fill="url(#kc)"/><circle r="1.6" fill="#fff"/></g></g></g>`

  // Tests: la baliza de la antena del módulo destella dos veces en verde si pasan o tres en rojo si fallan.
  const colorBaliza = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (colorBaliza)
    reglas.push(
      ev === 'aprueba'
        ? '.bz{opacity:0;animation:bz 2.4s ease-in-out 1 both}@keyframes bz{0%{opacity:0}10%,18%{opacity:1}30%{opacity:0}42%,50%{opacity:1}72%,100%{opacity:0}}'
        : '.bz{opacity:0;animation:bz 2.4s ease-in-out 1 both}@keyframes bz{0%{opacity:0}5%,12%{opacity:1}18%{opacity:0}25%,32%{opacity:1}38%{opacity:0}45%,52%{opacity:1}74%,100%{opacity:0}}',
    )
  const baliza = colorBaliza
    ? `<g transform="translate(${NAVE[0] + BALIZA[0]} ${NAVE[1] + BALIZA[1]})"><g class="bz" ${ret}><circle r="26" fill="url(#bzg)"/><circle r="2.7" fill="${colorBaliza}"/><circle cx="-.6" cy="-.6" r=".8" fill="#fff" fill-opacity=".8"/></g></g>`
    : ''

  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${NAVE[0] + BALIZA[0]} ${NAVE[1] + BALIZA[1]})`, 130, `<circle r="2.9" fill="${AMBAR}"/><circle r="1.3" fill="#fff0cc"/>`)

  // La nave deriva: sube y baja y se mece en ciclos que no coinciden, para que el vaivén nunca se repita igual.
  reglas.push(`.fl{animation:fl 1s ease-in-out infinite alternate}@keyframes fl{from{transform:translate(-2px,5px)}to{transform:translate(2px,-5px)}}.fr{transform-origin:${NAVE[0]}px ${NAVE[1]}px;animation:fr 1s ease-in-out infinite alternate}@keyframes fr{from{transform:rotate(-1.6deg)}to{transform:rotate(1.6deg)}}`)
  const titilan = TITILAN.map(t => `<g class="tw" style="${fase(t.dur, K_ESTRELLAS, t.d0, 2)}">${t.d}</g>`).join('')

  const panel = `<g class="ind"><path d="${MARCO}" fill="url(#vidrio)"/>
<g clip-path="url(#pc)"><rect class="sc" y="-40" width="${PW}" height="40" fill="url(#barrido)" style="${fase(6, 1)}"/></g>
<path d="${MARCO}" fill="none" stroke="${LINEA}" stroke-opacity=".75" stroke-width="1.2"/><path d="${INTERIOR}" fill="none" stroke="${ACENTO}" stroke-opacity=".28"/>
<path d="M18 0H52M0 18V46M282 142H248M300 124V96" stroke="${ACENTO}" stroke-width="2.2" fill="none"/>
${fila(30, etq.contexto, s.contexto, s.contextoTxt, 0, mueveC, fundeC, 'bc')}${fila(84, etq.limite, s.limite, s.limiteTxt, 1, mueveL, fundeL, 'bl')}
<path d="M64 130H250" stroke="${LINEA}" stroke-opacity=".3" stroke-dasharray="3 5"/><g fill="${ACENTO}"><rect x="18" y="127" width="5" height="5" fill-opacity=".8"/><rect class="tw" x="29" y="127" width="5" height="5" style="${fase(3, 1, 0, 2)}"/><rect x="40" y="127" width="5" height="5" fill-opacity=".3"/></g></g>`

  const blur = (id: string, sd: number, x: number, y: number, w: number, h: number) =>
    `<filter id="${id}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feGaussianBlur stdDeviation="${sd}"/></filter>`
  const textura = (id: string, freq: string, semilla: number, color: string) =>
    `<filter id="${id}" filterUnits="userSpaceOnUse" x="-40" y="40" width="720" height="720" color-interpolation-filters="sRGB"><feTurbulence type="turbulence" baseFrequency="${freq}" numOctaves="4" seed="${semilla}"/><feColorMatrix type="matrix" values="${color} -3.6 0 0 0 1.05"/></filter>`
  const mascara = (id: string, l: [string, string, number, string][]) =>
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="-100" y="0" width="800" height="850"><g filter="url(#b26)" fill="#fff" fill-opacity=".6">${l.map(([d]) => `<path d="${d}"/>`).join('')}</g></mask>`
  const radial = (id: string, stops: [number, string, number][], extra = '') =>
    `<radialGradient id="${id}"${extra}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${CORTE_NAVE}${s.clawd ? TRAJE_DEFS + (s.inactivo ? DEFS_SUENO : '') + (fiesta ? DEFS_FIESTA : '') : ''}
${radial('fg', [[0, '#1a1236', 1], [0.55, '#0e0a1c', 1], [1, '#080513', 1]], ` cx="${C[0]}" cy="${C[1]}" r="1150" gradientUnits="userSpaceOnUse"`)}
${radial('fn', [[0, '#2a0f30', 0.6], [0.6, '#1a0a22', 0.3], [1, '#140a1e', 0]], ' cx="320" cy="400" r="560" gradientUnits="userSpaceOnUse"')}
${radial('ha', [[0, '#a888ff', 0.3], [0.5, '#6a4ac8', 0.12], [1, '#4a2a98', 0]])}
${radial('gl', [[0, '#fff', 0.8], [0.25, '#dfe8ff', 0.28], [1, '#cfe0ff', 0]])}
${radial('ge', [[0, '#fff3dc', 0.9], [0.3, '#f0dcc0', 0.45], [1, '#d8c0a0', 0]])}
${radial('gb', [[0, '#f6ead6', 0.75], [0.5, '#c8c4dc', 0.3], [1, '#a8b0d0', 0]])}
${radial('gsp', [[0, '#e8e6f4', 0.55], [0.5, '#a8b8e4', 0.22], [1, '#8aa0d8', 0]])}
${radial('dg', [[0, '#f5dcc0', 0.5], [0.15, '#c9a8e8', 0.24], [0.45, '#7c5cc8', 0.1], [0.8, '#3a2a80', 0.06], [1, '#3a2a80', 0]], ` cx="0" cy="0" r="${RMAX + 50}" gradientUnits="userSpaceOnUse"`)}
${radial('ag', [[0, '#ffe0a0', 1], [0.22, '#fff0e0', 1], [0.45, '#d4c4ff', 1], [0.75, '#9a94ff', 1], [1, '#6a84ff', 1]], ` cx="0" cy="0" r="${RMAX}" gradientUnits="userSpaceOnUse"`)}
${radial('mr', [[0, '#fff', 1], [0.8, '#fff', 1], [1, '#fff', 0]])}
${radial('cu', [[0, '#fff', 0.7], [0.4, '#c4d6ff', 0.32], [1, '#9cb8ff', 0]])}
${radial('hii', [[0, '#ffe8f0', 0.95], [0.35, '#ff7aa8', 0.6], [1, '#e0407a', 0]])}
${radial('bu0', [[0, '#f2d9ac', 0.42], [0.45, '#d9b88a', 0.14], [1, '#b89870', 0]])}
${radial('bu1', [[0, '#fff1d6', 0.9], [0.55, '#f6dcae', 0.35], [1, '#f0cc96', 0]])}
${radial('bu2', [[0, '#fffaf0', 1], [0.5, '#fff4dc', 0.7], [1, '#fff2d8', 0]])}
${radial('gp', [[0, '#fff', 0.95], [0.22, '#ffd0e2', 0.6], [0.6, '#ff7ab0', 0.18], [1, '#ff7ab0', 0]])}
${radial('gs', [[0, '#fff', 1], [0.12, '#eef6ff', 0.85], [0.4, '#a8ccff', 0.35], [1, '#6a96ff', 0]])}
${radial('gw', [[0, '#fff', 1], [0.5, '#fff', 0.8], [1, '#e2f0ff', 0]])}
${radial('gsh', [[0, '#7fe0d8', 0], [0.6, '#7fe0d8', 0.08], [0.82, '#ff9ac4', 0.5], [0.92, '#9ce8ff', 0.3], [1, '#9ce8ff', 0]])}
${radial('gr', [[0, '#ffe0d8', 0.95], [0.3, '#ff4a50', 0.6], [1, '#ff1a30', 0]])}
${radial('rojo', [[0, '#ff2a3c', 0.42], [0.45, '#c01830', 0.18], [1, '#7a0c22', 0]], ` cx="${C[0]}" cy="${C[1]}" r="760" gradientUnits="userSpaceOnUse"`)}
${radial('ond', [[0, '#ff2a3c', 0], [0.55, '#ff2a3c', 0.05], [0.84, '#ff4a5a', 0.55], [0.94, '#e02040', 0.2], [1, '#e02040', 0]])}
<linearGradient id="jt" x1="0" y1="0" x2="0" y2="-360" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2d8" stop-opacity=".38"/><stop offset=".35" stop-color="#d6e4ff" stop-opacity=".18"/><stop offset="1" stop-color="#9cb8ff" stop-opacity="0"/></linearGradient>
<linearGradient id="jt2" x1="0" y1="0" x2="0" y2="360" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2d8" stop-opacity=".38"/><stop offset=".35" stop-color="#d6e4ff" stop-opacity=".18"/><stop offset="1" stop-color="#9cb8ff" stop-opacity="0"/></linearGradient>
<linearGradient id="vidrio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140d33" stop-opacity=".55"/><stop offset="1" stop-color="#0a0820" stop-opacity=".36"/></linearGradient>
<linearGradient id="barrido" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ACENTO}" stop-opacity="0"/><stop offset=".6" stop-color="${ACENTO}" stop-opacity=".14"/><stop offset="1" stop-color="${ACENTO}" stop-opacity="0"/></linearGradient>
<linearGradient id="bc" x1="18" y1="0" x2="282" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8a5cff"/><stop offset="1" stop-color="#5fe0ff"/></linearGradient>
<linearGradient id="bl" x1="18" y1="0" x2="282" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5fe0ff"/><stop offset="1" stop-color="#ff6fc8"/></linearGradient>
${blur('bA', 16, -460, -460, 920, 920)}${blur('bB', 6, -440, -440, 880, 880)}${blur('bC', 5, -440, -440, 880, 880)}${blur('bD', 1.6, -420, -420, 840, 840)}${blur('bE', 3, -440, -440, 880, 880)}
${blur('b36', 36, -200, -100, 1000, 900)}${blur('b26', 26, -200, -100, 1000, 900)}${blur('b20', 20, -100, 0, 800, 800)}${blur('b16', 16, -100, 0, 800, 800)}${blur('b6', 6, -120, 100, 800, 800)}${blur('bj16', 16, -150, -420, 300, 840)}${blur('bj9', 9, -150, -420, 300, 840)}
${textura('tx1', '0.008 0.01', 7, '0 0 0 0 1  0 0 0 0 .62  0 0 0 0 .86')}${textura('tx2', '0.009 0.011', 9, '0 0 0 0 .55  0 0 0 0 .86  0 0 0 0 1')}
${mascara('memi', GAS)}${mascara('mref', REFLEJO)}
${colorBaliza ? radial('bzg', [[0, colorBaliza, 0.85], [0.18, colorBaliza, 0.3], [1, colorBaliza, 0]]) : ''}${ev === 'compacta' ? MASCARAS_TW : ''}${ev === 'envio' ? `${radial('kd', [[0, '#fffaf0', 0.95], [0.2, '#fff0d6', 0.6], [0.55, '#ffdcb0', 0.2], [1, '#ffd0a0', 0]], ' cx="0" cy="0" r="222" gradientUnits="userSpaceOnUse"')}${radial('kc', [[0, '#fff', 1], [0.1, '#f2fcff', 0.85], [0.38, '#b4f0dc', 0.3], [1, '#80dcd0', 0]])}
<linearGradient id="ki" x1="0" y1="0" x2="300" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#eaf6ff" stop-opacity=".9"/><stop offset=".15" stop-color="#a8d0ff" stop-opacity=".55"/><stop offset=".55" stop-color="#6a94ff" stop-opacity=".18"/><stop offset="1" stop-color="#5a78ff" stop-opacity="0"/></linearGradient>
${blur('bk1', 1, -30, -80, 360, 220)}${blur('bk2', 2, -30, -80, 360, 220)}${blur('bk3', 3, -30, -80, 360, 220)}${blur('bk6', 6, -30, -80, 360, 260)}` : ''}${mascaraBr}<clipPath id="pc"><path d="${MARCO}"/></clipPath>
</defs><style>
.gi{animation:gi linear infinite}@keyframes gi{to{transform:rotate(-360deg)}}
.gc{animation:gc linear infinite}@keyframes gc{to{transform:rotate(360deg)}}
.tw{animation:tw ease-in-out infinite alternate}@keyframes tw{from{opacity:.35}to{opacity:1}}
.lt{animation:lt ease-in-out infinite alternate}@keyframes lt{from{opacity:.65}to{opacity:1}}
.sc{animation:sc linear infinite}@keyframes sc{to{transform:translateY(190px)}}
.nf{opacity:0;animation:nf 2.4s ease-out 1 both}@keyframes nf{0%{opacity:0;transform:scale(.15)}25%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.25)}}
.s1{opacity:0;animation:s1 2.6s ease-out 1 both}@keyframes s1{0%{opacity:0;transform:scale(.1)}10%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:scale(1.6)}}
.s2{opacity:0;animation:s2 2.6s ease-out 1 both}@keyframes s2{0%{opacity:0;transform:scale(.2)}6%{opacity:1;transform:scale(1)}40%{opacity:.85;transform:scale(.9)}100%{opacity:0;transform:scale(.4)}}
.s3{opacity:0;animation:s3 2.2s ease-out 1 both}@keyframes s3{0%{opacity:0;transform:scale(.2)}8%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.2)}}
.sh{opacity:0;animation:sh 2.4s cubic-bezier(.15,.6,.3,1) 1 both}@keyframes sh{0%{opacity:0;transform:scale(.4)}15%{opacity:1}100%{opacity:0;transform:scale(3.4)}}
.rw{opacity:0;animation:rw 2.4s ease-out 1 both}@keyframes rw{0%{opacity:0}10%{opacity:1}35%{opacity:.55}100%{opacity:0}}
.rf{opacity:0;animation:rf 2s ease-out 1 both}@keyframes rf{0%{opacity:0;transform:scale(.3)}10%{opacity:1}100%{opacity:0;transform:scale(1.6)}}
.rr{opacity:0;animation:rr 2.4s cubic-bezier(.3,.35,.6,.85) 1 both}@keyframes rr{0%{opacity:0;transform:scale(.15)}12%{opacity:1}75%{opacity:.7}100%{opacity:0;transform:scale(4.6)}}
.tz{animation:tz 3s 1 both}@keyframes tz{0%{transform:rotate(0deg) scale(1);animation-timing-function:cubic-bezier(.45,0,.35,1)}42%{transform:rotate(var(--a)) scale(var(--s));animation-timing-function:cubic-bezier(.45,0,.25,1)}94%,100%{transform:rotate(0deg) scale(1)}}
.cz{opacity:0;animation:cz 3s ease-in-out 1 both}@keyframes cz{0%{opacity:0;transform:scale(.6)}42%{opacity:.65;transform:scale(1)}94%,100%{opacity:0;transform:scale(.8)}}
.cm{opacity:0;animation:cm 3s cubic-bezier(.3,.1,.6,.9) 1 both}@keyframes cm{0%{opacity:0;transform:translate(0,0)}22%{opacity:1}68%{opacity:.95}96%,100%{opacity:0;transform:translate(-280px,76px)}}
.ct{animation:ct 3s ease-out 1 both}@keyframes ct{0%{transform:scale(.75,.9)}100%{transform:scale(1.05,1)}}
.rot{font:600 10.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:2.2px;fill:#8fe9ff;fill-opacity:.9}.val{font:600 22px 'Segoe UI',system-ui,sans-serif;fill:#f0e8ff;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#fg)"/><rect width="1000" height="1000" fill="url(#fn)"/>
${LEJANAS}
<g fill="none" stroke-linecap="round">${TENUES}</g>
${conVelo(1, nebulosa)}
${galaxiaSvg}
${conVelo(0, `<g fill="none" stroke-linecap="round">${titilan}</g>`)}${BRILLANTES}
${evento}<g class="fl" style="${fase(23, 1, 0, 2)}"><g class="fr" style="${fase(31, 1, 7, 2)}">${MODULO}${baliza}${llamada}${clawd}</g></g>
${panel}
</svg>`
}
