import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, puestos, type Tarea } from './clawd.ts'
import { acortar, apretar, compacto, AMBAR, azar, ease, enCurso, enTarea, esquina, etiquetas, EVENTO_MS, eventoVigente, luzEspera, mezcla, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, TRANS_MS, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'
import * as R from './volcan-relieve.ts'

let { r, n } = azar(152958526)

type P = [number, number]
const xy = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
const linea = (pts: P[]) => pts.map(xy).join('L')
const al = (a: number) => (r() * 2 - 1) * a
const acota = (v: number) => Math.min(1, Math.max(0, v))
const suave = (v: number) => {
  const g = acota(v)
  return g * g * (3 - 2 * g)
}

const suavizar = (pts: P[]) => {
  const m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  return pts.reduce((d, p, i) => d + `Q${xy(p)} ${xy(m(p, pts[(i + 1) % pts.length]!))}`, `M${xy(m(pts[pts.length - 1]!, pts[0]!))}`) + 'Z'
}

const alturaEn = (pts: P[], x: number) => {
  const k = pts.findIndex(p => p[0] >= x)
  const i = k < 0 ? pts.length - 1 : Math.max(1, k)
  const [a, b] = [pts[i - 1]!, pts[i]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1)
}

const CX = 1264
const CY = 376
const ORILLA = 712
const K_TRABAJO = 1.5

const PERFIL: P[] = R.PERFIL
const yCono = (x: number) => alturaEn(PERFIL, x)
const PRE = 60
const LAVA = [R.LAVA0, R.LAVA1, R.LAVA2, R.LAVA3]
const RIOS = [
  { a: 0.04, b: 0.6 },
  { a: 0.16, b: 0.78 },
  { a: 0.32, b: 0.94 },
  { a: 0.5, b: 0.9 },
].map((rio, i) => {
  const centro: P[] = R.CURSOS[i]!
  const [p0, p1] = [centro[0]!, centro[1]!]
  const d0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1
  const ext: P = [p0[0] - ((p1[0] - p0[0]) / d0) * PRE, p0[1] - ((p1[1] - p0[1]) / d0) * PRE]
  const recorrido = (l: P[]) => l.reduce((a, p, k) => (k ? a + Math.hypot(p[0] - l[k - 1]![0], p[1] - l[k - 1]![1]) : 0), 0)
  return { ...rio, eje: `M${xy(ext)}L${linea(centro)}`, largo: recorrido(centro), trazo: recorrido([ext, ...centro].map((p): P => [Math.round(p[0]), Math.round(p[1])])), puntos: [ext, ...centro] }
})
const yOrilla = (x: number) => ORILLA + 1.5 * Math.sin(x / 70) + (x > 1170 && x < 1280 ? 4 * Math.sin(((x - 1170) / 110) * Math.PI) : 0)
type Luz = { x: number; y: number; refleja: boolean; farol: boolean }
const LUCES: Luz[] = []
const MUROS = ['', '']
const TECHOS = ['', '']
let CASAS = ''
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
    // Hueco entre casas.
    if (r() < 0.22) void [r(), r()]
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
CASAS = apretar(`<path d="${MUROS[0]}" fill="#1d1826"/><path d="${TECHOS[0]}" fill="#3a2a30"/><path d="${MUROS[1]}" fill="#2b2232"/><path d="${TECHOS[1]}" fill="#3a2a30"/>${CASAS}`)
const ORDEN = LUCES.map((_, i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map(o => o.i)
const puntos = (ids: number[]) => apretar(` d="${[...ids].sort((a, b) => LUCES[a]!.x - LUCES[b]!.x).map(i => `M${+LUCES[i]!.x.toFixed(1)} ${+LUCES[i]!.y.toFixed(1)}h0`).join('')}"`)
const POSTES = LUCES.filter(l => l.farol).map(l => `M${Math.round(l.x)} ${Math.round(yOrilla(l.x))}V${Math.round(l.y)}`).join('')

const copa = (cx: number, cy: number, rx: number, ry: number) => {
  const f = n(0, 6)
  return suavizar(
    Array.from({ length: 30 }, (_, k): P => {
      const t = (k / 30) * Math.PI * 2
      const g = 1 + 0.1 * Math.sin(t * 5 + f) + 0.08 * Math.sin(t * 11 + f * 2) + al(0.05) + (Math.sin(t) > 0.3 ? -0.12 : 0)
      return [cx + Math.cos(t) * rx * g, cy + Math.sin(t) * ry * g]
    }),
  )
}
const alCielo = azar(97)
const astros = (cuantos: number, y1: number) => apretar(` d="${Array.from({ length: cuantos }, () => [alCielo.n(0, 1600), 10 + (y1 - 10) * alCielo.r() ** 1.2] as P).sort((a, b) => a[0] - b[0]).map(p => `M${xy(p)}h0`).join('')}"`)
const ASTROS = [astros(26, 560), astros(16, 500), astros(8, 440)]
const POLVO = astros(64, 640)
;({ r, n } = azar(1374606338))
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

;({ r, n } = azar(1238783298))
const BOMBAS = Array.from({ length: 9 }, (_, i) => {
  const lado = i % 2 ? 1 : -1
  const dx = lado * n(50, 270)
  const ly = yCono(CX + dx) - CY + 2
  const h = n(80, 170)
  n(1.3, 1.7)
  n(0, 0.3)
  // Tres relojes para nueve bombas: cada uno trae sus propios keyframes.
  return { dx, h, ly, dur: 1.35 + 0.15 * (i % 3), d: 0.12 * ((i * 2) % 3), r: n(2.2, 3.6) }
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
  [[0, -12, 14, 11], [-9, -22, 10, 9], [8, -26, 11, 9], [-1, -37, 8, 7]].map(([x, y, a, b]) => `<path d="${compacto(copa(x! + al(3), y! + al(3), a! * n(0.85, 1.2), b! * n(0.85, 1.2)))}"/>`).join(''),
)
const borde = (rx: number, ry: number, cy: number, a: number) => {
  const [f1, f2] = [n(0, 6), n(0, 6)]
  return suavizar(Array.from({ length: 40 }, (_, k): P => {
    const t = (k / 40) * Math.PI * 2
    const g = 1 + a * (0.6 * Math.sin(t * 3 + f1) + 0.4 * Math.sin(t * 7 + f2))
    return [Math.cos(t) * rx * g, cy + Math.sin(t) * ry * g]
  }))
}
const ANILLO = borde(64, 24, 0, 0.05) + borde(38, 7, 3, 0.08)
const NUCLEO = borde(56, 18, 1, 0.07) + borde(46, 11, 2.5, 0.08)
const GRUMOS = Array.from({ length: 16 }, (_, k) => {
  const t = (k / 16) * Math.PI * 2 + al(0.15)
  return `<circle cx="${(Math.cos(t) * 51).toFixed(1)}" cy="${(1.5 + Math.sin(t) * 16).toFixed(1)}" r="${n(9, 14)}"${Math.sin(t) > 0.35 ? ' fill="url(#grumoc)"' : ''} fill-opacity="${(0.35 + 0.35 * Math.max(0, Math.sin(t)) + al(0.1)).toFixed(2)}"/>`
}).join('')

// Rayo por desplazamiento de puntos medios; las ramas salen de su propio trazado y son más finas.
const chispazo = azar(577)
const quiebre = (a: P, b: P, amp: number): P[] => {
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 11) return [b]
  const k = chispazo.n(0.38, 0.62)
  const g = chispazo.n(-amp, amp)
  const m: P = [a[0] + (b[0] - a[0]) * k + g, a[1] + (b[1] - a[1]) * k - g * 0.25]
  return [...quiebre(a, m, amp * 0.56), ...quiebre(m, b, amp * 0.56)]
}
const rama = (a: P, b: P, amp: number) => [a, ...quiebre(a, b, amp)]
const descarga = (a: P, b: P, amp: number, ramas: [number, number, number][]) => {
  const eje = rama(a, b, amp)
  const lados = ramas.map(([k, dx, dy]) => {
    const p = eje[Math.round(k * (eje.length - 1))]!
    return `M${linea(rama(p, [p[0] + dx, p[1] + dy], amp * 0.4))}`
  })
  return { eje: `M${linea(eje)}`, ramas: lados.join('') }
}
const RAYOS = [descarga([1222, 168], [1266, 392], 34, [[0.28, 46, 62], [0.5, -34, 52], [0.72, 26, 34]]), descarga([1288, 214], [1228, 348], 26, [[0.4, 34, 40], [0.66, -26, 30]])]

const NIVELES = ['#3fd16b', '#ffd23a', '#ff8a1f', '#ff3b26']
const nivelDe = (c: number) => Math.min(3, Math.floor(c * 4))
const opCeniza = (l: number) => 0.12 + 0.78 * l
const ESQUINA = esquina('ind', 192)
const CSS_BOMBA = `.bx,.px{animation-name:bx;animation-timing-function:linear;animation-fill-mode:forwards}@keyframes bx{from{transform:translateX(0)}to{transform:translateX(var(--dx))}}.by,.py,.bm{animation-delay:inherit;animation-duration:inherit}.by,.py{animation-name:by;animation-fill-mode:forwards}@keyframes by{0%{transform:translateY(0);animation-timing-function:cubic-bezier(.15,.6,.4,1)}45%{transform:translateY(var(--h));animation-timing-function:cubic-bezier(.6,0,.85,.45)}100%{transform:translateY(var(--ly))}}.bm{opacity:0;animation-name:bm;animation-fill-mode:forwards}@keyframes bm{0%{opacity:0}5%{opacity:1}92%{opacity:1}100%{opacity:0}}.sp{opacity:0;animation:sp .7s ease-out 1 forwards}@keyframes sp{0%{opacity:0}20%{opacity:1}100%{opacity:0}}`
const CSS_COMETA = `.ft{opacity:0;transform:scaleY(0);animation:ft 2.6s 1 forwards}@keyframes ft{0%{transform:scaleY(0);opacity:0}18%{transform:scaleY(1);opacity:1}60%{transform:scaleY(.85);opacity:.9}100%{transform:scaleY(.25);opacity:0}}.ff{opacity:0;animation:ff 2.6s 1 forwards}@keyframes ff{0%{opacity:0}18%{opacity:.9}70%{opacity:.5}100%{opacity:0}}.fs{fill:#ffc25a;opacity:0;animation:fs 2.4s 1 forwards}@keyframes fs{0%{opacity:0;transform:translate(0,0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}8%{opacity:1}50%{transform:translate(calc(var(--dx)*.62),var(--dy));animation-timing-function:cubic-bezier(.6,0,.9,.5)}100%{opacity:0;transform:translate(var(--dx),calc(var(--dy)*-.3))}}`
const CSS_RAYO = `.bs{animation:bs 1.6s cubic-bezier(.15,.6,.4,1) 1 both}@keyframes bs{0%{transform:translateY(0)}45%{transform:translateY(var(--h));animation-timing-function:cubic-bezier(.6,0,.85,.45)}100%{transform:translateY(var(--ly))}}.bo{animation:bo 1.6s linear 1 both}@keyframes bo{0%{opacity:0;transform:translateX(0)}2%{opacity:.7}5%,92%{opacity:1;animation-timing-function:ease}100%{opacity:0;transform:translateX(var(--dx))}}.rn{opacity:0;animation:rn 2.4s 1 forwards}@keyframes rn{0%{opacity:0}10%{opacity:1}85%{opacity:.9}100%{opacity:0}}.rl{opacity:0;animation:rl 1.6s 1 forwards}@keyframes rl{0%{opacity:0}8%{opacity:1}18%{opacity:.1}30%{opacity:.9}55%,100%{opacity:0}}.rf{opacity:0;animation:rf 1.6s 1 forwards}@keyframes rf{0%{opacity:0}8%{opacity:.14}18%{opacity:0}30%{opacity:.1}50%,100%{opacity:0}}.rb{opacity:0;animation:rb 1.6s 1 forwards}@keyframes rb{0%{opacity:0}8%{opacity:1}18%{opacity:0}30%{opacity:.85}50%,100%{opacity:0}}.tb{animation:tb 2.2s linear 1 forwards}@keyframes tb{0%,100%{transform:translate(0,0)}3%{transform:translate(-5px,1.5px)}7%{transform:translate(5px,-1.5px)}11%{transform:translate(-4px,1px)}16%{transform:translate(3.5px,-1px)}22%{transform:translate(-2.6px,.6px)}29%{transform:translate(1.8px,0)}37%{transform:translate(-1px,0)}46%{transform:translate(0,0)}}.pc{animation:pc 2.2s 1 forwards}@keyframes pc{0%{opacity:1}6%{opacity:0}9%{opacity:1}13%,58%{opacity:0}70%,100%{opacity:1}}`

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

const HILERAS = [['LADERA1', '#1e1a30', '#2b2644'], ['LADERA2', '#161427', '#221e3a'], ['ORILLA_I1', '#181a35', '#111227'], ['ORILLA_I2', '#0c0d1c', '#0c0d1c'], ['ORILLA_D1', '#0f0f1f', '#0f0f1f'], ['ORILLA_D2', '#0b0b17', '#0b0b17']] as [keyof typeof R.BOSQUE, string, string][]
const TOPE_HILERA: Record<string, number> = { LADERA1: 540, LADERA2: 590, ORILLA_I1: 620 }
const hileras = (desde: number, hasta: number) => HILERAS.slice(desde, hasta).map(([k, a, b]) => `<use href="#${k}" fill="${b === a ? a : `url(#h${k})`}"/>`).join('')
const tierra = (p: { masa: string; sombra: string; luz: string }) => `<path d="${p.masa}" fill="#0d0d18"/><path d="${p.luz}" fill="#1e1d30"/><path d="${p.sombra}" fill="#06060c"/>`
const planta = (p: { masa: string; luz: string; calor?: string }, id: string) => `<g id="${id}"><path d="${p.masa}" fill="#0b0b18"/><path d="${p.luz}" fill="#1f2040"/></g>${p.calor ? `<path id="${id}c" d="${p.calor}"/>` : ''}`
const piedra = (p: { masa: string; medio: string; claro: string }, id: string) => `<g id="${id}"><path d="${p.masa}" fill="#0b0a17"/><path d="${p.medio}" fill="#24223d"/></g><path id="${id}c" d="${p.claro}"/>`
// Un reflejo por luz, en tres grupos que se apagan junto con sus luces.
const ESTELAS = ['', '', '']
ORDEN.forEach((q, i) => {
  const { x, y, refleja } = LUCES[q]!
  if (refleja) ESTELAS[Math.floor((3 * i) / ORDEN.length)] += `M${Math.round(x)} ${Math.round(1424 - y)}v${24 + ((i * 17 + q * 5) % 44)}`
})
const ZAPATA = '<path d="M-22 26Q0 20 24 26L20 33Q0 38-19 33Z" fill="#06060c" fill-opacity=".75"/><path d="M-15 16L-12 11H13L16 16V26Q0 31-15 26Z" fill="#22242b"/><path d="M-12 11H13L16 16H-15Z" fill="#383a43"/><path d="M7 16H16V26L8 28Z" fill="#46322e"/>'
const PIE = `<g id="zap" transform="translate(46 161)">${ZAPATA}</g><use href="#zap" x="156"/><path d="M20 190q-3-9-8-14q8 5 10 14zM24 190q0-12-3-19q7 8 6 19zM70 190q3-11 9-15q-5 8-6 16zM176 190q-1-10-7-16q8 6 9 16zM224 189q3-12 9-16q-5 8-6 17zM229 190q5-8 11-10q-6 5-8 11z" fill="#1c1b2e"/>`
const PATAS = '<path d="M46 148H58V178H46ZM202 148H214V178H202Z" fill="url(#poste)"/><path d="M43 150H61V156H43ZM199 150H217V156H199Z" fill="#14171b"/><path d="M58 160L202 172V175.5L58 163.5Z" fill="#1b1e23"/>'
type Pieza = [id: string, x: number, y: number, k: number, espejo?: boolean]
const DER_ATRAS: Pieza[] = [['coi', 1572, 800, 0.6, true], ['coi', 1594, 846, 1]]
const DER: Pieza[] = [['hel', 1618, 852, 1], ['hel', 1580, 850, 0.62, true], ['ra', 1494, 942, 0.5], ['rb', 1452, 966, 0.5], ['rc', 1530, 960, 0.6], ['rb', 1508, 868, 0.34], ['hel', 1558, 968, 1.25, true], ['ra', 1592, 990, 0.8]]
const IZQ: Pieza[] = [['ra', 318, 958, 0.46, true], ['rb', 362, 972, 0.44, true], ['rc', 238, 935, 0.4, true], ['rb', 140, 908, 0.36, true], ['hel', 14, 900, 0.8, true], ['hel', 62, 906, 0.6], ['rb', 402, 996, 0.4, true]]
const pon = (l: Pieza[], sufijo = '') => l.map(([id, x, y, k, m]) => `<use href="#${id}${sufijo}" transform="translate(${x} ${y})scale(${m ? -k : k} ${k})"/>`).join('')
// El espejo del lago: el paisaje dado vuelta y un poco aplastado, con y = 712 como eje.
const K_ESPEJO = 0.8
const ESPEJO = `matrix(1 0 0 -${K_ESPEJO} 0 ${(ORILLA * (1 + K_ESPEJO)).toFixed(1)})`
const uso = (id: string, color: string, op = '') => `<use href="#${id}" fill="${color}"${op && ` fill-opacity="${op}"`}/>`
const NUBES_CENIZA = [R.NUBE0, R.NUBE1, R.NUBE2, R.NUBE3, R.NUBE4, R.NUBE5]
const T_NUBE = [-0.4, -0.3, -0.12, 0.12, 0.34, 0.56]
const DEFS = `<path id="lej" d="${R.LEJANO.silueta}"/><path id="lejn" d="${R.LEJANO.nieve}"/><path id="conon" d="${R.VOLCAN.nieve}"/>${HILERAS.map(([k]) => `<path id="${k}" d="${R.BOSQUE[k]}"/>`).join('')}${ESTELAS.map((d, i) => `<path id="es${i}" d="${compacto(d)}"/>`).join('')}
<linearGradient id="glej" x1="0" y1="490" x2="0" y2="680" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#22234a"/><stop offset="1" stop-color="#2d2a55"/></linearGradient><clipPath id="lejc"><use href="#lej"/></clipPath><clipPath id="lagoc"><path d="M-60 ${ORILLA}H1660V1000H-60z"/></clipPath>
${HILERAS.filter(([, a, b]) => a !== b).map(([k, a, b]) => `<linearGradient id="h${k}" x1="0" y1="${TOPE_HILERA[k]}" x2="0" y2="712" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}
<radialGradient id="lumbre" cx="1246" cy="606" r="250" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff7a30" stop-opacity=".5"/><stop offset=".3" stop-color="#c8481e" stop-opacity=".28"/><stop offset="1" stop-color="#b03a1a" stop-opacity="0"/></radialGradient>
<radialGradient id="ascua" cx="1264" cy="392" r="330" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff9e4c"/><stop offset=".22" stop-color="#ec6c2e"/><stop offset=".6" stop-color="#8e3a28"/><stop offset="1" stop-color="#4c2d38"/></radialGradient>
<linearGradient id="lago" x1="0" y1="366" x2="0" y2="402" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a1712"/><stop offset=".45" stop-color="#a83a16"/><stop offset=".85" stop-color="#ff9440"/><stop offset="1" stop-color="#ffd07a"/></linearGradient>
<linearGradient id="hondura" x1="0" y1="${ORILLA}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1a1834" stop-opacity=".18"/><stop offset=".5" stop-color="#14122b" stop-opacity=".42"/><stop offset="1" stop-color="#0f0e22" stop-opacity=".62"/></linearGradient>
<linearGradient id="estela" x1="0" y1="${ORILLA}" x2="0" y2="780" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffcf82" stop-opacity=".9"/><stop offset="1" stop-color="#e09040" stop-opacity="0"/></linearGradient>
<linearGradient id="ceni" x1="0" y1="0" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1b1822"/><stop offset=".6" stop-color="#1d1a26" stop-opacity=".75"/><stop offset="1" stop-color="#1d1a26" stop-opacity="0"/></linearGradient>
<filter id="ola" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3 2"/></filter><filter id="olita" x="-60%" y="-15%" width="220%" height="130%"><feGaussianBlur stdDeviation="3 11"/></filter><filter id="bruno" x="-20%" y="-15%" width="140%" height="130%"><feGaussianBlur stdDeviation="9 14"/></filter>
${planta(R.COIHUE, 'coi')}${planta(R.HELECHO, 'hel')}${piedra(R.ROCA_A, 'ra')}${piedra(R.ROCA_B, 'rb')}${piedra(R.ROCA_C, 'rc')}`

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
  return `<path d="${pilotes.map(x => `M${x} 831h5v17h-5Z`).join('')}" fill="url(#ceniza)"/><path d="${pilotes.map(x => `M${x} 806h5v25h-5Z`).join('')}" fill="#120c10"/><path d="M1201 798H1700v9H1201Z" fill="#1d1519"/><path d="M1201 797.4H1700v1.8H1201Z" fill="#46322d"/><g id="tina">${TINA_PIEZAS}</g><use href="#tina" transform="translate(1453 798)scale(.65)translate(-1290-798)"/>`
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

  const cieloLibre = (v: number) => 1 - 0.85 * v
  if (mueveL) reglas.push(pasoL('xfo', `opacity:${cieloLibre(lA).toFixed(3)}`))
  const estrellas = `<g class="xfo" opacity="${cieloLibre(l).toFixed(3)}" fill="none" stroke="#dfe6ff" stroke-linecap="round"><path stroke-width="1" stroke-opacity=".5"${POLVO}/>${ASTROS.map((d, i) => `<path class="e" stroke-width="${[1.5, 2, 2.9][i]}" style="${fase([5, 7, 9][i]!, 1, i * 2.3)}"${d}/>`).join('')}</g>`

  const crece = (id: string, i: number, t: number, hijo: string) => {
    const f = escalaNube(l, t)
    const fA = escalaNube(lA, t)
    if (f <= 0 && fA <= 0) return ''
    const anima = f !== fA
    const estilo = (v: number) => `transform:scale(${(0.82 + 0.18 * v).toFixed(3)});opacity:${v.toFixed(3)}`
    if (anima) reglas.push(pasoL(`${id}${i}`, estilo(fA)))
    return `<g${anima ? ` class="${id}${i}"` : ''} style="transform-origin:${CX}px ${CY}px;${estilo(f)}">${hijo}</g>`
  }
  const ceniza = (v: number) => 0.92 * v
  if (mueveL) reglas.push(pasoL('xcn', `opacity:${ceniza(lA).toFixed(3)}`))
  const nubes = `<rect class="xcn" width="1600" height="640" fill="url(#ceni)" opacity="${ceniza(l).toFixed(3)}"/>`
  const penacho = NUBES_CENIZA.map((m, i) => {
    const forma = 'velo' in m
      ? `<g filter="url(#hz${i})"><path d="${m.velo}" fill="#231f2f" fill-opacity=".6"/><path d="${m.masa}" fill="#2a2638"/><path d="${m.luz}" fill="#474159" fill-opacity=".8"/></g>`
      : `<g${i > 1 ? ' filter="url(#hz2)"' : ''}><path d="${m.masa}" fill="#262233"/><path d="${m.luz}" fill="#3f3a53"/></g><g class="xh" opacity="${opHalo(c).toFixed(3)}" fill="url(#ascua)"><path d="${m.calor}" fill-opacity=".62"/><path class="la" style="${fase(1.7 + 0.6 * i, K_TRABAJO, i, 2)}" d="${m.brasa}"/></g>`
    return crece('xp', i, T_NUBE[i]!, `<g class="${i > 2 ? 'dn' : 'bo'}" style="${i > 2 ? '--a:9px;' : ''}${fase(i > 2 ? 50 + i * 7 : 7 + i, i > 2 ? 1 : 1.8, i * 1.7, 2)}">${forma}</g>`)
  }).reverse().join('')
  // Bocanadas que nacen tras el borde del cráter y suben por la columna.
  const bolas = `<g id="bl"><path d="${R.BOLA.masa}" fill="#262233"/><path d="${R.BOLA.luz}" fill="#3f3a53"/><path d="${R.BOLA.calor}" fill="#a84e2e" fill-opacity=".55"/></g>`
  const suben = [0, 3, 6].map(d => `<use class="sb" href="#bl" style="${fase(9, 1.8, d)}"/>`).join('')

  if (mueveC) reglas.push(pasoC('xs', `opacity:${opLadera(cA).toFixed(3)}`), pasoC('xh', `opacity:${opHalo(cA).toFixed(3)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${opTrabajo(w0).toFixed(3)}`), pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const trabajo = (hijo: string) => `<g class="xt" opacity="${opTrabajo(w1).toFixed(3)}">${hijo}</g>`

  const brasa = (b: (typeof BRASAS)[number]) =>
    `<circle${b.c ? ' class="b1"' : ''} cx="${Math.round(b.x - CX)}" r="${b.r}" style="--dx:${Math.round(b.dx)}px;--dy:${Math.round(b.dy)}px"/>`
  // Cada cuatro brasas comparten reloj: salen como una salpicadura.
  const brasero = (l: typeof BRASAS) => `<g class="br" transform="translate(${CX} ${CY})">${Array.from({ length: l.length / 4 }, (_, k) => `<g style="${fase(l[k * 4]!.dur, K_TRABAJO, l[k * 4]!.d)}">${l.slice(k * 4, k * 4 + 4).map(brasa).join('')}</g>`).join('')}</g>`
  const extras = s.trabajando || hayTrabajo
  const velo = (espera: boolean, calma: boolean) => (espera ? 0 : calma ? 0.3 : 1)
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (veloAhora !== veloAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xw', `opacity:${veloAntes}`))
  const brasas =
    brasero(BRASAS.slice(0, N_BASE)) +
    (extras
      ? `<g class="xe" opacity="${w1}"><g class="fk" style="transform-origin:${CX}px ${CY}px;${fase(4.4, 1, 0.4)}"><ellipse cx="${CX}" cy="${CY - 26}" rx="120" ry="90" fill="url(#res)" fill-opacity=".7"/></g><g transform="translate(${CX} ${CY + 26})">${COLUMNAS.map(k => `<g class="fj" style="${fase(k.dur, 1, k.d)}"><path filter="url(#fuente)" d="${columna(k)}" fill="url(#chorro)"/></g>`).join('')}<g class="fj" style="${fase(2.1, 1, 0.45)}"><path filter="url(#fuente)" d="${columna({ h: 38, w: 5, ladeo: 1, dur: 0, d: 0 })}" fill="#fff6d6" fill-opacity=".85"/></g>${COAGULOS.map(g => `<g class="gx" style="--dx:${g.dx}px;${fase(g.dur, 1, g.d)}"><circle class="gy" cy="-8" r="${g.r}" fill="${g.c}" style="--h:${g.h}px"/></g>`).join('')}</g>${brasero(BRASAS.slice(N_BASE))}</g>`
      : '')

  const mascaras: string[] = []
  const ejes = RIOS.map((rio, i) => `<path id="e${i}" d="${rio.eje}" fill="none" stroke="#fff" stroke-width="70" stroke-linecap="round" filter="url(#borde)"/>`)

  const compacta = ev === 'compacta'
  const envio = ev === 'envio'
  // Todos los soplos ya corren al pintar (esperan en el 0–50 % del ciclo) y la iteración parcial los hace terminar junto con la transición.
  const clasesVapor = new Map<string, string>()
  const vapor = (x: number, y: number, k: number, d: number, dur: number, dx: number, dy: number, e: number) => {
    const st = `--dx:${dx}px;--dy:${dy}px;--s:${e};animation:vp ${+(4 * dur).toFixed(2)}s ${retraso(d - 2 * dur)} ${+((TRANS_MS / 1000 - d + 2 * dur) / (4 * dur)).toFixed(3)} both`
    if (!clasesVapor.has(st)) clasesVapor.set(st, `v${clasesVapor.size}`)
    return `<g class="vp ${clasesVapor.get(st)}"><use href="#bo${k % 3}" x="${x.toFixed(0)}" y="${y.toFixed(0)}"/></g>`
  }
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
    const lava = (m: string) => `<g mask="url(#${m})"><use href="#cu${i}" fill="#ff4a12" opacity=".8" filter="url(#halo)"/><use href="#cu${i}" fill="#4a130b"/><use href="#cn${i}" fill="url(#cmedio)"/><g fill="url(#cnucleo)">${compacta ? `<path d="${LAVA[i]!.nucleo}"/>` : `<g class="fl f0"><path id="cf${i}" d="${LAVA[i]!.nucleo}"/></g><use class="fl f1" href="#cf${i}"/>`}</g></g>`
    if (!compacta && f === fA) {
      mascaras.push(`<mask id="m${i}" maskUnits="userSpaceOnUse" width="1600" height="1000"><use href="#e${i}" ${descubre(rio.trazo, revela(rio, f))}/></mask>`)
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
    const claves = sinRedundancia(ts, ruta, 4.5)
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
      if (y > 610 - 65 * acota((x - 1300) / 80)) continue
      const t = 0.3 + 1.3 * q
      vahos.push(vapor(x, y + 6, i + j, t, 1.4, -8 - 6 * j, -64, 1.9), vapor(x + 2, y + 4, i + j + 1, t + 0.35, 1.2, -15, -52, 1.6))
    }
    return `<g class="cg"><g mask="url(#mk${i})"><use href="#cu${i}" fill="#1b171f"/><g class="cr"><use href="#cn${i}" fill="#8a2410"/></g></g></g>${movil}`
  }).join('')

  const luz = luzDe(l)
  const lu = unionItems(LUCES.length, luz, luzDe(lA), mueveL)
  if (lu.total > lu.desde) reglas.push(lu.sale ? pasoL('xlo', 'opacity:1') : pasoL('xli', 'opacity:0'))
  const encendidas = ORDEN.slice(0, lu.total)
  const ventanas = (d: string, id: string, atributos = '') => `<path id="${id}"${d}/><g${atributos}><use href="#${id}" stroke-width="9" stroke-opacity=".17"/><use href="#${id}" stroke-width="5" stroke-opacity=".4"/><use href="#${id}" stroke="#ffe7b8" stroke-width="1.7"/></g>`
  const luces = ventanas(puntos(encendidas.slice(0, lu.desde)), 'lu') + (lu.total > lu.desde ? ventanas(puntos(encendidas.slice(lu.desde)), 'lv', lu.sale ? ' class="xlo" opacity="0"' : ' class="xli"') : '')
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
        ? `${chispas}`
        : rayo
          ? `<g class="rn ${compas.en('rn')}"><ellipse class="rl ${compas.en('rl')}" cx="1245" cy="250" rx="210" ry="190" fill="url(#chispa)"/></g><g fill="none" stroke-linejoin="round" stroke-linecap="round">${RAYOS.map((q, k) => `<g class="rb ${compas.en('rb', k * 0.5)}"><g stroke="#9a80ff" stroke-width="8" stroke-opacity=".6" filter="url(#brillo)"><path id="ry${k}" d="${q.eje}"/><path id="rz${k}" d="${q.ramas}"/></g><use href="#rz${k}" stroke="#ddd2ff" stroke-width="1.2"/><use href="#ry${k}" stroke="#fbf8ff" stroke-width="${2.6 - k * 0.5}"/></g>`).join('')}</g>${BOMBAS.map((b, i) => bomba(b, i, 'p')).join('')}<rect class="rf ${compas.en('rf')}" width="1600" height="1000" fill="#ffd9c0"/>`
          : ''

  const crater = (cuantos: number, e: number, dur: number, alto: number) => '<g fill="url(#vap)">' + Array.from({ length: cuantos }, (_, k) => vapor(CX - 12 + ((k * 7) % 24), CY + 14, k, k * 0.16, dur, -16 - 3 * k, -alto - 8 * (k % 3), e)).join('') + '</g>'
  const fondo = compacta
    ? crater(6, 3.2, 1.65, 150)
    : ev === 'cometa'
    ? `<ellipse class="ff ${compas.en('ff')}" cx="${CX}" cy="${CY - 70}" rx="240" ry="180" fill="url(#res)"/><g filter="url(#fuente)"><g class="ft ${compas.en('ft')}" style="transform-origin:${CX}px ${CY + 26}px"><path d="M${CX - 14} ${CY + 26}C${CX - 14} ${CY - 62} ${CX - 10} ${CY - 122} ${CX - 3} ${CY - 192}C${CX} ${CY - 212} ${CX + 4} ${CY - 212} ${CX + 7} ${CY - 192}C${CX + 14} ${CY - 122} ${CX + 18} ${CY - 62} ${CX + 18} ${CY + 26}Z" fill="url(#chorro)"/></g></g>`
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
      `.cg{opacity:0;animation:cg 3.5s linear 1 both}@keyframes cg{0%,65%{opacity:1}83%,100%{opacity:0}}.cr{animation:cr 3.5s ease-out 1 both}@keyframes cr{0%,13%{opacity:.85}60%,100%{opacity:.12}}.cg,.cr{animation-delay:${retraso()}}`
    : envio
      ? `.am{animation:am 3.3s cubic-bezier(.3,.55,.4,1) 1 both}@keyframes am{from{transform:translate(0,0)}to{transform:translate(-16px,-185px)}}.as{animation:as 3.3s cubic-bezier(.3,.55,.4,1) 1 both}@keyframes as{from{transform:rotate(-2deg) scale(.32)}to{transform:rotate(-7deg) scale(1)}}.a1{opacity:0;animation:a1 3.3s linear 1 both}@keyframes a1{0%{opacity:0}12%{opacity:.8}50%{opacity:.75}86%,100%{opacity:0}}.a2{opacity:0;animation:a2 3.3s linear 1 both}@keyframes a2{0%,38%{opacity:0}68%{opacity:.55}90%,100%{opacity:0}}`
      : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  if (l !== lA) reglas.push(pasoL('xcz', `opacity:${opCeniza(lA).toFixed(3)}`))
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
      (k ? `<use href="#vis" y="${30 * k}"/>` : '<path id="vis" d="M21 20C23 11 45 11 47 20V17C44 8 24 8 21 17Z" fill="#2a2f36"/>')
  }
  const perno = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#2a2e33"/><circle cx="${x - 0.5}" cy="${y - 0.6}" r="1" fill="#8e949b" fill-opacity=".6"/>`
  const caliente = (hijo: string) => trabajo(`<g class="xs" opacity="${opLadera(c).toFixed(3)}">${hijo}</g>`)
  const isla = `<path d="${R.ISLOTE.masa}" fill="#0d0d18"/><path d="M-60 214q40-9 92-4t70 2-30 9-90 2-42-9zM128 224q50-10 104-3t-14 12-90-9z" fill="#1b1a2b"/>${pon([['rb', 262, 208, 0.42, true], ['ra', 292, 224, 0.4, true]])}<g transform="scale(.92)">${PIE}</g>`
  const cielo = (v: number) => 1 - 0.6 * v
  if (mueveL) reglas.push(pasoL('xcl', `opacity:${cielo(lA).toFixed(3)}`))
  const tercio = (v: number, k: number) => acota(3 * luzDe(v) - k)
  const lucesAgua = ESTELAS.map((_, k) => {
    const [a, b] = [tercio(l, k), tercio(lA, k)]
    if (!a && !b) return ''
    if (a !== b) reglas.push(pasoL(`xll${k}`, `opacity:${b.toFixed(3)}`))
    return `<g class="xll${k}" opacity="${a.toFixed(3)}"><use href="#es${k}" stroke-width="7.5" stroke-opacity=".55" stroke-dasharray="1.2 5.3 1.4 3.9 1 7.2 1.3 4.4"/><use href="#es${k}"/></g>`
  }).join('')
  // Solo el río del centro se refleja entero; los de los lados quedan en los destellos.
  const opRio = (v: number) => suave(avance(v, RIOS[0]!.a, RIOS[0]!.b) / 0.7)
  if (opRio(c) !== opRio(cA)) reglas.push(pasoC('xq', `opacity:${opRio(cA).toFixed(3)}`))
  const f0 = avance(c, RIOS[0]!.a, RIOS[0]!.b) || avance(cA, RIOS[0]!.a, RIOS[0]!.b)
  if (f0) mascaras.push(`<mask id="w" maskUnits="userSpaceOnUse" x="1100" y="300" width="300" height="500"><use href="#e0" ${descubre(RIOS[0]!.trazo, revela(RIOS[0]!, f0))}/></mask>`)
  const rios = f0 ? `<g class="xq" opacity="${opRio(c).toFixed(3)}"><g filter="url(#olita)" mask="url(#w)"><use href="#cu0" fill="#a8320f" fill-opacity=".6"/><use href="#cn0" fill="#e8702a" fill-opacity=".6"/></g></g>` : ''
  const espejo = `<g clip-path="url(#lagoc)"><g transform="${ESPEJO}"><g filter="url(#ola)">${uso('lej', '#25264c')}${uso('conop', '#2c2943')}</g><g filter="url(#bruno)"><g clip-path="url(#lejc)">${uso('lejn', '#74789f', '.4')}</g><g clip-path="url(#conoc)">${uso('conon', '#8f88ab', '.4')}</g></g>${rios}<g filter="url(#ola)">${uso('LADERA1', '#1f1b33')}${uso('LADERA2', '#18152a')}${uso('ORILLA_I1', '#0d0e1f')}${uso('ORILLA_D1', '#0b0b18')}</g></g><rect x="-60" y="${ORILLA}" width="1720" height="${1000 - ORILLA}" fill="url(#hondura)"/></g>`

  const tablero =
    PATAS +
    `<path d="M4 4H252L258 9V146L252 151H4Z" fill="#0f1215"/><path d="M252 4L258 9V146L252 151Z" fill="url(#canto)"/>${caliente('<path d="M252 4L258 9V146L252 151Z" fill="#c8562c" fill-opacity=".55"/>')}` +
    `<rect x="4" y="4" width="248" height="147" rx="3" fill="url(#gabinete)"/><path d="M4 7Q4 4 7 4H249Q252 4 252 7V12H4Z" fill="#8a8f96" fill-opacity=".14"/>` +
    `<rect x="4" y="4" width="248" height="147" rx="3" fill="url(#lava)"/>` +
    `<rect x="14" y="10" width="40" height="122" rx="4" fill="#15181c"/>${[0, 1, 2, 3].map(lampara).join('')}` +
    `<rect x="64" y="14" width="178" height="114" rx="2" fill="#050607"/>${fila(60, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC)}<path d="M74 72H232" stroke="#ff9a2a" stroke-opacity=".14" stroke-dasharray="2 2"/>${fila(114, etq.limite, s.limite, s.limiteTxt, 1, fundeL)}` +
    `<rect x="64" y="14" width="178" height="114" rx="2" fill="url(#matriz)"/><rect x="64" y="14" width="178" height="114" rx="2" fill="url(#vidrio)"/>` +
    perno(9, 9) + perno(247, 9) + perno(9, 146) + perno(247, 146) +
    `<path class="xcz" opacity="${opCeniza(l).toFixed(3)}" d="M3 5C22 1 52 2 80 1C112 0 146 2 178 1C206 0 236 1 255 6L256 9H2Z" fill="#9a9093"/>`

  const indicador = `<g class="ind"><g transform="scale(.92)">${tablero}</g>${isla}</g>`
  const halo = trabajo(`<g class="xh" opacity="${opHalo(c).toFixed(3)}"><g class="pu" style="transform-origin:${CX}px ${CY}px;${fase(4.8, K_TRABAJO, 0, 2)}"><ellipse cx="${CX}" cy="${CY - 12}" rx="230" ry="150" fill="url(#res)"/></g></g>`)
  const laderas = trabajo(`<g class="xs" opacity="${opLadera(c).toFixed(3)}"><ellipse cx="${CX}" cy="${CY + 150}" rx="330" ry="250" fill="url(#resl)"/></g>`)
  const foso = `<g fill="#2a161a"><path id="pared" d="${R.VOLCAN.pared}"/></g>${trabajo(`<g class="xh" opacity="${opHalo(c).toFixed(3)}"><use href="#pared" fill="url(#lago)"/></g>`)}<path d="${R.VOLCAN.vetas}" fill="#1c0e12" fill-opacity=".5"/>`
  const paisaje = `<g clip-path="url(#lejc)"><use href="#lej" fill="url(#glej)"/><path d="${R.LEJANO.luz}" fill="#363863"/><use href="#lejn" fill="#8286ae"/><path d="${R.LEJANO.sombra}" fill="#14142f" fill-opacity=".55"/>${caliente(`<path d="${R.LEJANO.calor}" fill="#d0683f" fill-opacity=".3"/>`)}</g>
<rect x="-60" y="540" width="1720" height="180" fill="url(#bruma)"/>
<g clip-path="url(#conoc)"><use href="#conop" fill="url(#cono)"/><path d="${R.VOLCAN.luz}" fill="#4a4468"/><path d="${R.VOLCAN.hondo}" fill="#100e1c"/><use href="#conon" fill="url(#nieve)"/><path d="${R.VOLCAN.sombra}" fill="#1b1734" fill-opacity=".48"/><rect x="-80" y="280" width="1800" height="480" fill="url(#luz)"/>${laderas}<path d="${R.VOLCAN.tizne}" fill="#33242f"/>${coladas}</g>
${hileras(0, 2)}${caliente(uso('LADERA1', 'url(#lumbre)'))}<rect x="-60" y="610" width="1720" height="110" fill="url(#bruma2)"/>${hileras(2, 6)}
${CASAS}<path d="${POSTES}" stroke="#0a0a12" stroke-width="1"/>`

  // El campanario del pueblo grande.
  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(1325 692)', 135, `<ellipse cy="62" rx="10" ry="44" fill="url(#leg)"/><circle r="4.2" fill="${AMBAR}"/><circle r="2.2" fill="#ffe9a8"/>`)
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  const fiesta = ev === 'cometa' || ev === 'envio'
  // La loma y el coihue tapan el muelle: quien trabaja en la loma va delante de ellos.
  const [bombea = '', barre = '', retrata = ''] = s.clawd ? puestos(s, ahoraMs, reglas, TAREAS, SALIDA, UA, fiesta ? retraso() : '') : []
  if (s.clawd && fiesta) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)
  const cTb = ev === 'rayo' ? compas.en('tb') : ''
  const cPc = ev === 'rayo' ? compas.en('pc') : ''
  return acortar(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#03040b"/><stop offset=".38" stop-color="#090b1e"/><stop offset=".62" stop-color="#171535"/><stop offset=".72" stop-color="#2a1e40"/></linearGradient>
<linearGradient id="cono" x1="900" y1="0" x2="1650" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2c2a44"/><stop offset=".45" stop-color="#211f33"/><stop offset="1" stop-color="#141320"/></linearGradient>
<linearGradient id="nieve" x1="0" y1="300" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a99cb4"/><stop offset=".4" stop-color="#8f8fb0"/><stop offset="1" stop-color="#6c7096"/></linearGradient>
<linearGradient id="luz" x1="700" y1="0" x2="1700" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d8d2f4" stop-opacity=".08"/><stop offset=".5" stop-color="#d8d2f4" stop-opacity="0"/><stop offset=".62" stop-color="#05040c" stop-opacity=".14"/><stop offset="1" stop-color="#05040c" stop-opacity=".5"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e2a52" stop-opacity="0"/><stop offset="1" stop-color="#2e2a52" stop-opacity=".8"/></linearGradient>
<linearGradient id="bruma2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2548" stop-opacity="0"/><stop offset=".8" stop-color="#2a2548" stop-opacity=".55"/><stop offset="1" stop-color="#2a2548" stop-opacity=".3"/></linearGradient>
<linearGradient id="agua" x1="0" y1="${ORILLA}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#383259"/><stop offset=".3" stop-color="#262245"/><stop offset="1" stop-color="#17152f"/></linearGradient>
<linearGradient id="poste" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b0d10"/><stop offset=".55" stop-color="#2a2f35"/><stop offset="1" stop-color="#3a2a24"/></linearGradient>
<linearGradient id="canto" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c1f24"/><stop offset="1" stop-color="#4a2c20"/></linearGradient>
<linearGradient id="gabinete" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3036"/><stop offset="1" stop-color="#171a1e"/></linearGradient>
<linearGradient id="lava" x1="1" y1=".2" x2=".35" y2=".6"><stop offset="0" stop-color="#ff6a22" stop-opacity=".2"/><stop offset="1" stop-color="#ff6a22" stop-opacity="0"/></linearGradient>
<linearGradient id="vidrio" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#cfd8e6" stop-opacity=".07"/><stop offset=".45" stop-color="#cfd8e6" stop-opacity="0"/></linearGradient>
<pattern id="matriz" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><path d="M0 0H2.6V2.6H0Z" fill="none"/><path d="M0 2.1H2.6V2.6H0ZM2.1 0H2.6V2.6H2.1Z" fill="#050607" fill-opacity=".75"/></pattern>
${NIVELES.map((col, k) => `<radialGradient id="lz${k}"><stop offset=".3" stop-color="${col}" stop-opacity=".55"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`).join('')}
<linearGradient id="cmedio" x1="0" y1="390" x2="0" y2="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb648"/><stop offset=".35" stop-color="#ff7420"/><stop offset="1" stop-color="#c9330d"/></linearGradient>
<linearGradient id="cnucleo" x1="0" y1="390" x2="0" y2="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#ffc65a"/><stop offset="1" stop-color="#ff8a2e"/></linearGradient>
<linearGradient id="chorro" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#ff9a30"/><stop offset="1" stop-color="#ff4a10" stop-opacity="0"/></linearGradient>

<radialGradient id="bomba0"><stop offset=".3" stop-color="#ffd58a"/><stop offset=".42" stop-color="#ff7a2a" stop-opacity=".5"/><stop offset="1" stop-color="#ff4a14" stop-opacity="0"/></radialGradient><radialGradient id="bomba1"><stop offset=".3" stop-color="#ff8a2a"/><stop offset=".42" stop-color="#ff5a1f" stop-opacity=".45"/><stop offset="1" stop-color="#ff4a14" stop-opacity="0"/></radialGradient><radialGradient id="res"><stop offset="0" stop-color="#ff9a4a" stop-opacity=".9"/><stop offset=".4" stop-color="#ff5a1f" stop-opacity=".4"/><stop offset="1" stop-color="#ff4a14" stop-opacity="0"/></radialGradient>
<radialGradient id="resl"><stop offset="0" stop-color="#ff5a22" stop-opacity=".42"/><stop offset=".6" stop-color="#c8300f" stop-opacity=".14"/><stop offset="1" stop-color="#c8300f" stop-opacity="0"/></radialGradient>
<radialGradient id="resn"><stop offset="0" stop-color="#ff5a2a" stop-opacity=".5"/><stop offset=".55" stop-color="#c8250f" stop-opacity=".18"/><stop offset="1" stop-color="#c8250f" stop-opacity="0"/></radialGradient>
${[[2, 2], [3, '14 5'], [4, 12], [5, 15]].map(([i, b]) => `<filter id="hz${i}" x="-.2" y="-.3" width="1.4" height="1.6" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${b}"/></filter>`).join('')}<linearGradient id="ceniza" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="#1a1216" stop-opacity=".55"/><stop offset="1" stop-color="#1a1216" stop-opacity="0"/></linearGradient>

<radialGradient id="chispa"><stop offset="0" stop-color="#e8dcff" stop-opacity=".7"/><stop offset="1" stop-color="#a58bff" stop-opacity="0"/></radialGradient>
<filter id="brillo" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>
<filter id="borde" filterUnits="userSpaceOnUse" x="860" y="280" width="880" height="540"><feGaussianBlur stdDeviation="12"/></filter>${ejes.length ? '<filter id="tb" filterUnits="userSpaceOnUse" x="600" y="-150" width="1300" height="1250"><feGaussianBlur stdDeviation="12"/></filter>' : ''}
<filter id="halo" x="-40%" y="-15%" width="180%" height="130%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="fuente" x="-100%" y="-20%" width="300%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
<path id="conop" d="${R.VOLCAN.silueta}"/><clipPath id="conoc"><use href="#conop"/></clipPath>
${s.clawd ? CLAWD_DEFS + BALDE + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}${bolas}${defsEv}${ejes.join('')}${mascaras.join('')}${LAVA.map((q, i) => `<path id="cu${i}" d="${q.cuerpo}"/><path id="cn${i}" d="${q.canal}"/>`).join('')}
${DEFS}
</defs><style>
.e,.dn,.bo,.pu,.la,.lg,.fj,.fk{animation-timing-function:ease-in-out;animation-iteration-count:infinite}.dn,.bo,.pu,.la,.lg{animation-direction:alternate}
.e{animation-name:tw}@keyframes tw{0%,100%{opacity:.4}50%{opacity:.9}}
.dn{animation-name:dn}@keyframes dn{from{transform:translateX(calc(var(--a)*-1))}to{transform:translateX(var(--a))}}
.bo{transform-box:fill-box;transform-origin:50% 90%;animation-name:bo}@keyframes bo{from{transform:none}to{transform:translate(-1px,-5px)scale(1.035)}}
.sb{transform-box:fill-box;transform-origin:center;animation-name:sb;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes sb{0%{transform:translateY(84px)scale(.5);opacity:0}12%,62%{opacity:1}100%{transform:translate(-16px,-90px)scale(1.35);opacity:0}}
.la{animation-name:la}@keyframes la{from{opacity:.62}to{opacity:1}}
.lg{animation-name:lg}@keyframes lg{from{opacity:.5;transform:translateX(-4px)}to{opacity:1;transform:translateX(4px)}}
.fl{animation-name:fl;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes fl{0%{transform:translateY(-7px);opacity:0}50%{transform:none;opacity:1}100%{transform:translateY(7px);opacity:0}}.f0{${fase(3.2, K_TRABAJO)}}.f1{${fase(3.2, K_TRABAJO, 1.6)}}
.br circle{opacity:.7;transform:translate(calc(var(--dx)*.35),calc(var(--dy)*.45));animation-delay:inherit;animation-duration:inherit;animation-name:br;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes br{0%{transform:translate(0,0);opacity:0}8%{opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}
.br{fill:#ffb347}.b1{fill:#ff6a2b}
.pu{animation-name:pu}.fj{animation-name:fj}@keyframes fj{0%,100%{transform:scale(1,.82)}14%{transform:scale(.9,1.18)}31%{transform:scale(1.08,.9)}47%{transform:scale(.94,1.26)}63%{transform:scale(1.05,.86)}81%{transform:scale(.96,1.1)}}.gx{animation-name:gx;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes gx{0%{transform:translateX(0);opacity:0}8%{opacity:1}78%{opacity:.9}100%{transform:translateX(var(--dx));opacity:0}}.gy{animation:gy 1s infinite;animation-duration:inherit;animation-delay:inherit}@keyframes gy{0%{transform:translateY(0);animation-timing-function:cubic-bezier(.2,.65,.45,1)}50%{transform:translateY(var(--h));animation-timing-function:cubic-bezier(.55,0,.8,.35)}100%{transform:translateY(0)}}.fk{animation-name:fk}@keyframes fk{0%,100%{opacity:.85;transform:scale(1)}30%{opacity:1;transform:scale(1.08)}62%{opacity:.75;transform:scale(.96)}}@keyframes pu{from{transform:scale(1)}to{transform:scale(1.12)}}
.et{font:700 13.5px 'Consolas','Cascadia Mono',monospace;letter-spacing:1.2px;fill:#ffa640}
.vn,.vd{font:700 30px 'Consolas','Cascadia Mono',monospace;text-anchor:end}.vn{fill:#ffc266}.vd{fill:#ff8a1a;fill-opacity:.7}
${compas.css((ev === 'fugaz' ? CSS_BOMBA : ev === 'cometa' ? CSS_COMETA : '') + (rayo ? CSS_RAYO : '') + reglas.join(''))}${cssEv}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}${nubes}
${trabajo(`<g class="xh" opacity="${opHalo(c).toFixed(3)}"><ellipse cx="${CX}" cy="${CY - 30}" rx="420" ry="260" fill="url(#resn)"/></g>`)}
${halo}${foso}${penacho}${suben}${veloAhora === 1 && veloAntes === 1 ? brasas : `<g class="xw" opacity="${veloAhora}">${brasas}</g>`}${fondo}
<g${rayo ? ` class="tb ${cTb}"` : ''}>${paisaje}<g fill="none" stroke="#ffc870" stroke-linecap="round"${rayo ? ` class="pc ${cPc}"` : ''}>${luces}</g></g>${vahos.length ? `<g fill="url(#vap)">${vahos.join('')}</g>` : ''}

<rect x="-60" y="${ORILLA}" width="1720" height="${1000 - ORILLA}" fill="url(#agua)"/>${espejo}${trabajo(`<g class="xh" opacity="${opHalo(c).toFixed(3)}"><ellipse cx="${CX}" cy="930" rx="210" ry="200" fill="url(#resn)" fill-opacity=".75"/></g>`)}<g fill="none" stroke="url(#estela)" stroke-width="3.8" stroke-dasharray="1.9 1.7 1.4 2.4 2.1 1.5 1.2 2.9"${rayo ? ` class="pc ${cPc}"` : ''}>${lucesAgua}</g><path d="M1201 852H1590v10H1201z" fill="#0b0a15" fill-opacity=".55" filter="url(#ola)"/><path class="dn" style="--a:12px;${fase(9, 1, 0, 2)}" d="${R.ONDAS.oscura}" fill="#0c0c1c" fill-opacity=".62"/><g class="xcl" opacity="${cielo(l).toFixed(3)}"><path class="dn" style="--a:-16px;${fase(7, 1, 2, 2)}" d="${R.ONDAS.clara}" fill="#5a5684" fill-opacity=".38"/></g>${caliente(`<path class="lg" style="${fase(2.3, 1, 0, 2)}" d="${R.DESTELLOS.tibio}" fill="#d2562a" fill-opacity=".7"/><path class="lg" style="${fase(1.7, 1, 1, 2)}" d="${R.DESTELLOS.vivo}" fill="#ffac5c" fill-opacity=".85"/>`)}
${llamada}${clawd}${bombea}${barre}${pon(DER_ATRAS.slice(0, 1))}${tierra(R.DERECHA)}${pon(DER_ATRAS.slice(1))}${pon(DER)}
${tierra(R.IZQUIERDA)}${pon(IZQ)}${caliente(`<g fill="#a8452a"><path d="${R.DERECHA.calor}${R.IZQUIERDA.calor}" fill-opacity=".6"/>${pon([...DER_ATRAS, ...DER, ...IZQ].filter(q => q[0] !== 'hel'), 'c')}</g>`)}${retrata}

${evento}
${indicador}
</svg>`)
}
