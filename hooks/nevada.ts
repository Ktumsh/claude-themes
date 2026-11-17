import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { n } = azar(97)

type P = [number, number]
type Curva = [P, P, P, P]
type Spec = { t0: number; k: number; mn: number; mx: number; g: number }

const R = Math.round
const xy = (p: P) => `${R(p[0])} ${R(p[1])}`
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerpP = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

const K_VIENTO = 2.4
const RISE = [10, 22, 28]
const LEAN = [-0.8, -1.2, -1.8]
const SWAY = [0, 0.9, 1.2]
const BASE_Y = [640, 712, 760]
const FX = 1250
const FY = 778

const gf = (x: number) => 622 + 8 * Math.sin(x / 100 + 4) + 4 * Math.sin(x / 38 + 1)
const gm = (x: number) => 690 + 9 * Math.sin(x / 120 + 2.2) + 5 * Math.sin(x / 44)
const gy = (x: number) => 735 + 10 * Math.sin(x / 150 + 0.8) + 5 * Math.sin(x / 52 + 2)

const suelo = (g: (x: number) => number) => {
  let d = `M-40 ${R(g(-40))}`
  for (let x = -20; x <= 1640; x += 20) d += `L${x} ${R(g(x))}`
  return `${d}V1130H-40Z`
}
const SUELOS = [suelo(gf), suelo(gm), suelo(gy)]

function cortar(a: P, b: P, c: P, d: P, t: number) {
  const ab = lerpP(a, b, t), bc = lerpP(b, c, t), cd = lerpP(c, d, t)
  const abc = lerpP(ab, bc, t), bcd = lerpP(bc, cd, t)
  const m = lerpP(abc, bcd, t)
  return { izq: [a, ab, abc, m] as Curva, der: [m, bcd, cd, d] as Curva }
}
const tramo = (u: Curva, t0: number): Curva => cortar(u[0], u[1], u[2], u[3], t0).der

type Lado = { up: Curva; cad: { de: P; c: P; a: P }[]; ws: number; dt: number }
type Pino = { sil: string; fundido: string; escala: string; tips: P[] }

function pino(xb: number, base: number, H: number, W: number, nt: number, m: number, inc: number, bomba: number, esc: boolean, spec: Spec): Pino {
  const top = base - H
  const xc = (y: number) => xb + inc * (base - y)
  const yt = top + H * 0.3
  const tw = W * 0.03
  let sil = `M${R(xc(yt) - tw * 0.6)} ${R(yt)}L${R(xc(base) - tw)} ${R(base)}L${R(xc(base) + tw)} ${R(base)}L${R(xc(yt) + tw * 0.6)} ${R(yt)}Z`
  let fundido = ''
  let escala = ''
  const tips: P[] = []
  for (let k = 0; k < nt; k++) {
    const f = (k + 0.35) / nt
    const ya = top + (k / nt) ** 1.08 * H * 0.8 + n(-0.012, 0.012) * H
    const d = ((H * 0.8) / nt) * n(1.25, 1.5)
    const w = W * (0.14 + 0.86 * f ** 0.9) * n(0.9, 1.1)
    const x0 = xc(ya)
    const apex: P = [x0, ya]
    const E: P = [x0, ya + d * 0.9]
    const lados = [-1, 1].map((s): Lado => {
      const ws = w * n(0.9, 1.1)
      const dt = d * n(0.85, 1)
      const up: Curva = [apex, [x0 + s * ws * n(0.32, 0.42), ya + dt * (0.3 - bomba + n(-0.03, 0.03))], [x0 + s * ws * n(0.66, 0.8), ya + dt * (0.6 - bomba * 0.6 + n(-0.03, 0.03))], [x0 + s * ws, ya + dt]]
      const pts: P[] = [up[3]]
      for (let j = 1; j <= m; j++) pts.push([x0 + s * ws * (1 - j / (m + 0.8)), ya + d * n(0.92, 1.06)])
      const cad: Lado['cad'] = []
      for (let j = 1; j <= m; j++) {
        const A = pts[j - 1]!, B = pts[j]!
        const N: P = [(A[0] + B[0]) / 2, ya + d * n(0.5, 0.68)]
        cad.push({ de: A, c: [A[0] + (N[0] - A[0]) * 0.2, N[1] + (A[1] - N[1]) * 0.4], a: N })
        cad.push({ de: N, c: [B[0] - (B[0] - N[0]) * 0.2, N[1] + (B[1] - N[1]) * 0.4], a: B })
      }
      const T = pts[m]!
      cad.push({ de: T, c: [T[0] + (E[0] - T[0]) * 0.3, E[1] + (T[1] - E[1]) * 0.3], a: E })
      return { up, cad, ws, dt }
    })
    const [L, Rr] = lados as [Lado, Lado]
    sil += `M${xy(apex)}C${xy(L.up[1])} ${xy(L.up[2])} ${xy(L.up[3])}`
    for (const q of L.cad) sil += `Q${xy(q.c)} ${xy(q.a)}`
    for (const q of [...Rr.cad].reverse()) sil += `Q${xy(q.c)} ${xy(q.de)}`
    sil += `C${xy(Rr.up[2])} ${xy(Rr.up[1])} ${xy(apex)}Z`
    tips.push(Rr.up[3])
    for (const [s, lado] of [[-1, L], [1, Rr]] as [number, Lado][]) {
      const T = clamp(lado.ws * spec.k, spec.mn, spec.mx)
      const G = spec.g ? clamp(lado.ws * spec.g, 4, 18) : 0
      const [s0, s1, s2, s3] = tramo(lado.up, spec.t0)
      if (esc) {
        const a = Math.atan2(s3[1] - s0[1], s * (s3[0] - s0[0]))
        const [co, si] = [Math.cos(a), Math.sin(a)]
        const loc = (p: P): P => {
          const dx = s * (p[0] - s0[0]), dy = p[1] - s0[1]
          return [dx * co + dy * si, -dx * si + dy * co]
        }
        const [l1, l2, l3] = [loc(s1), loc(s2), loc(s3)]
        const h = T * 1.33
        const out: P = [co, -si], down: P = [si, co]
        const q = (p: P, o: number, dn: number): P => [p[0] + out[0] * o + down[0] * dn, p[1] + out[1] * o + down[1] * dn]
        escala +=
          `<g transform="translate(${xy(s0)})${s < 0 ? 'scale(-1 1)' : ''}rotate(${(a / (Math.PI / 180)).toFixed(1)})"><path class="nn" d="M0 0C${xy([l1[0], l1[1] - h])} ${xy([l2[0], l2[1] - h])} ${xy(l3)}` +
          `Q${xy(q(l3, G * 0.55, G * 0.2))} ${xy(q(l3, G * 0.1, G))}Q${xy(q(l3, -G * 0.35, G * 0.35))} ${xy(l3)}C${xy(l2)} ${xy(l1)} 0 0Z"/></g>`
      } else {
        const h = T * 1.33
        fundido += `M${xy(s0)}C${xy([s1[0], s1[1] - h])} ${xy([s2[0], s2[1] - h])} ${xy(s3)}C${xy(s2)} ${xy(s1)} ${xy(s0)}Z`
      }
    }
  }
  return { sil, fundido, escala, tips }
}

type Item = { x: number; H: number; W: number; nt: number }
function capa(items: Item[], g: (x: number) => number, hundir: number, m: number, bomba: number, esc: boolean, spec: Spec) {
  let sil = '', fundido = '', escala = ''
  const tips: P[][] = []
  for (const it of items) {
    const p = pino(it.x, g(it.x) + hundir, it.H, it.W, it.nt, m, n(-0.04, 0.04), bomba, esc, spec)
    sil += p.sil
    fundido += p.fundido
    escala += p.escala
    tips.push(p.tips)
  }
  return { sil, fundido, escala, tips }
}
const azarItems = (xs: number[], h: [number, number], w: [number, number], nt: (H: number) => number): Item[] =>
  xs.map(x => {
    const H = n(h[0], h[1])
    return { x, H, W: H * n(w[0], w[1]), nt: nt(H) }
  })

const LEJ = capa(azarItems([30, 130, 215, 420, 500, 660, 780, 940, 1190, 1330, 1520], [150, 235], [0.27, 0.34], H => (H > 195 ? 6 : 5)), gf, 14, 0, 0.14, false, { t0: 0.1, k: 0.12, mn: 2.5, mx: 7, g: 0 })
const MED = capa(azarItems([70, 230, 410, 700, 930, 1030, 1440, 1570], [280, 420], [0.27, 0.33], H => (H > 360 ? 7 : H > 310 ? 6 : 5)), gm, 20, 1, 0.12, false, { t0: 0.08, k: 0.13, mn: 5, mx: 16, g: 0 })
const CER = capa(
  [
    { x: 60, H: 790, W: 235, nt: 8 },
    { x: 305, H: 570, W: 175, nt: 7 },
    { x: 1105, H: 380, W: 118, nt: 6 },
    { x: 1525, H: 800, W: 215, nt: 8 },
  ],
  gy,
  24,
  4,
  0.05,
  true,
  { t0: 0.06, k: 0.15, mn: 8, mx: 30, g: 0.1 },
)
const PUNTA_ALUD = CER.tips[1]![2]!

const cresta = (base: number, amp: number) => {
  const ph = [n(0, 6.3), n(0, 6.3), n(0, 6.3)]
  const lam = [n(150, 230), n(70, 110), n(28, 46)]
  let d = ''
  for (let x = -20; x <= 1620; x += 16) {
    const v = [0.58, 0.3, 0.12].reduce((a, k, i) => a + k * (1 - Math.abs(Math.sin(x / lam[i]! + ph[i]!))), 0)
    d += `${d ? 'L' : 'M'}${x} ${R(base - amp * v)}`
  }
  return `${d}V1000H-20Z`
}
const MONTANAS = [cresta(500, 150), cresta(560, 100)]

const ESTRELLAS = Array.from({ length: 42 }, (_, i) => ({ x: n(0, 1600), y: n(10, 420), r: n(0.5, 1.4), c: i % 3, d: n(0, 9) }))

const copos = (k: number, rr: [number, number], dur: [number, number]) =>
  Array.from({ length: k }, () => ({ x: n(-200, 1800), r: n(rr[0], rr[1]), dx: n(-35, 35), dur: n(dur[0], dur[1]), d: n(0, 24) }))
const C_LEJ = copos(28, [0.8, 1.5], [13, 22])
const C_MED = copos(18, [1.6, 2.6], [8, 13])
const C_CER = copos(8, [3, 4.6], [5.5, 8.5])
const X_LEJ = copos(18, [1.2, 2], [12, 20])
const X_MED = copos(14, [2.4, 3.6], [7, 11])
const X_CER = copos(12, [4.6, 6.6], [4.5, 7])

type Copo0 = ReturnType<typeof copos>[number]
const ALTO_NUBE = 300
const CICLO = 1000 + ALTO_NUBE + 40
function agrupar(base: Copo0[], extra: Copo0[], nc: number, ancho: number) {
  const orden = [...base].sort((a, b) => a.x - b.x)
  const tam = Math.ceil(orden.length / nc)
  const prom = (g: Copo0[], f: (c: Copo0) => number) => g.reduce((a, c) => a + f(c), 0) / g.length
  const grupos = Array.from({ length: nc }, (_, i) => orden.slice(i * tam, (i + 1) * tam)).filter(g => g.length)
  const res = grupos.map(g => ({
    cx: prom(g, c => c.x),
    h: ancho / 2,
    k: ancho / Math.max(1, Math.max(...g.map(c => c.x)) - Math.min(...g.map(c => c.x))),
    dur: CICLO / prom(g, c => 1100 / c.dur),
    dx: (prom(g, c => c.dx) * CICLO) / 1100,
    d: g[0]!.d,
    base: g,
    extra: [] as Copo0[],
  }))
  for (const e of extra) res.reduce((m, g) => (Math.abs(g.cx - e.x) < Math.abs(m.cx - e.x) ? g : m)).extra.push(e)
  return res
}
const NUBE_LEJ = agrupar(C_LEJ, X_LEJ, 4, 340)
const NUBE_MED = agrupar(C_MED, X_MED, 3, 380)
const NUBE_CER = agrupar(C_CER, X_CER, 2, 420)

const blob = (cx: number, cy: number, rx: number, ry: number) => {
  const k = 8
  const p: P[] = Array.from({ length: k }, (_, i) => {
    const a = ((i + n(-0.25, 0.25)) / k) * Math.PI * 2
    const rr = n(0.82, 1.12)
    return [cx + rx * rr * Math.cos(a), cy + ry * rr * Math.sin(a)]
  })
  const m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  let d = `M${xy(m(p[k - 1]!, p[0]!))}`
  for (let i = 0; i < k; i++) d += `Q${xy(p[i]!)} ${xy(m(p[i]!, p[(i + 1) % k]!))}`
  return `${d}Z`
}
const PIEDRAS_ATRAS: [number, number, number, number][] = [[-86, 0, 15, 10], [-54, -9, 16, 11], [46, -10, 14, 10], [84, -1, 17, 12]]
const PIEDRAS_FRENTE: [number, number, number, number][] = [[-72, 12, 19, 13], [-30, 19, 15, 10], [24, 20, 17, 11], [70, 13, 20, 14]]
const piedra = ([x, y, rx, ry]: [number, number, number, number]) =>
  `<path d="${blob(x, y, rx, ry)}" fill="#2a3448"/><path d="${blob(x - rx * 0.1, y - ry * 0.35, rx * 0.7, ry * 0.5)}" fill="#6a7ea4" opacity=".55"/><ellipse cx="${x}" cy="${R(y - ry * 0.85)}" rx="${R(rx * 0.65)}" ry="${R(ry * 0.32)}" fill="#dfe9fc" opacity=".85"/>`
const BORDES_PIEDRA = [...PIEDRAS_ATRAS, ...PIEDRAS_FRENTE].map(([x, y, rx, ry]) => `<ellipse cx="${x < 0 ? R(x + rx * 0.7) : R(x - rx * 0.7)}" cy="${R(y + ry * 0.1)}" rx="${R(rx * 0.35)}" ry="${R(ry * 0.6)}"/>`).join('')
const STONES_ATRAS = PIEDRAS_ATRAS.map(piedra).join('')
const STONES_FRENTE = PIEDRAS_FRENTE.map(piedra).join('')

const lengua = (h: number, w: number, lean: number) =>
  `M${-w} 0C${R(-w * 1.15)} ${R(-h * 0.3)} ${R(-w * 0.3)} ${R(-h * 0.5)} ${lean} ${-h}C${R(w * 0.5)} ${R(-h * 0.55)} ${R(w * 1.2)} ${R(-h * 0.3)} ${w} 0Z`
const LLAMAS = [
  { d: lengua(100, 24, 3), x: 0, dur: 0.62, f: 'fg' },
  { d: lengua(62, 17, -9), x: -22, dur: 0.48, f: 'fg' },
  { d: lengua(76, 17, 11), x: 21, dur: 0.74, f: 'fg' },
  { d: lengua(68, 13, 2), x: 0, dur: 0.55, f: 'fg2' },
  { d: lengua(36, 8, 0), x: 1, dur: 0.4, f: 'fg3' },
]
const CHISPAS = Array.from({ length: 14 }, () => ({ x: n(-26, 26), y: n(-34, -8), r: n(1, 2.2), dx: n(-34, 40), dur: n(1.6, 3.2), d: n(0, 3.2) }))
const BRASAS = Array.from({ length: 7 }, () => ({ x: n(-40, 40), y: n(-6, 8), r: n(1.2, 2.4) }))

const BLOQUE = 'M-18 4C-20-8-8-14 2-13C12-17 22-8 20 2C22 10 10 13 0 11C-8 14-16 10-18 4Z'
const POLVOS = [
  'M-34 2C-38-22-12-38 8-34C30-40 46-18 40 2C34 16 6 18-12 15C-26 16-32 10-34 2Z',
  'M-30 4C-34-14-18-30 2-28C22-34 40-14 34 4C30 14 4 16-14 14C-24 14-28 10-30 4Z',
  'M-38 0C-36-20-10-30 12-28C34-26 44-10 36 6C20 16-8 14-24 12C-34 10-38 6-38 0Z',
]
const PUFFS = Array.from({ length: 6 }, (_, i) => ({ b: i % 3, vx: n(-110, 110), vy: n(-90, -30), sc: n(1.4, 2.3), d: 1.05 + i * 0.04, dx: n(-26, 26) }))
const ESQUIRLAS = Array.from({ length: 9 }, () => ({ r: n(1.5, 3), vx: n(-130, 130), vy: n(-120, -40), d: n(1.1, 1.3) }))

const HUELLA = 'M-4 1.5a4 3 0 1 0 8 0a4 3 0 1 0-8 0ZM-5.5-3a1.5 1.8 0 1 0 3 0a1.5 1.8 0 1 0-3 0ZM-1.5-5a1.5 1.8 0 1 0 3 0a1.5 1.8 0 1 0-3 0ZM2.5-3a1.5 1.8 0 1 0 3 0a1.5 1.8 0 1 0-3 0Z'
const HUMOS = [
  { d: 'M0-20C12-52-14-84 4-118C18-150-10-178 8-214C16-232 6-248 4-260' },
  { d: 'M14-18C28-50 4-86 20-124C34-154 8-182 24-216C30-232 22-246 20-256' },
]
const ZORRO_V = 960
const HUELLAS = Array.from({ length: 14 }, (_, i) => {
  const x = 1620 - i * 118 + n(-8, 8)
  return { x: R(x), y: i % 2 ? 4 : -2, t: +((1760 - x) / ZORRO_V + 0.02).toFixed(2) }
})

const ALA = 'M0 0C14-12 40-20 70-12C82-8 92 0 100 12C96 12 92 10 90 12C94 18 90 22 84 20C86 26 80 28 74 24C72 30 64 30 60 24C44 22 24 16 0 12Z'
const BUHO =
  `<g transform="scale(.72)" fill="#04060b" stroke="#9db3de" stroke-opacity=".4" stroke-width="1.4"><g transform="translate(8 -6)"><g class="ala" ALA><path d="${ALA}"/></g></g><g transform="translate(-8 -6) scale(-1 1)"><g class="ala" ALA><path d="${ALA}"/></g></g>` +
  `<path d="M0-19C10-19 14-6 12 8C10 20 5 28 0 32C-5 28-10 20-12 8C-14-6-10-19 0-19ZM-8-28L-12-40L-3-32ZM8-28L12-40L3-32ZM-8 29L-11 46L-3 41L0 47L3 41L11 46L8 29Z"/><circle cx="0" cy="-24" r="11"/></g>`

const ZORRO_PIERNA = 'M0 0L2 12L-1 24'
const ZORRO =
  `<g class="zb" ZB><g transform="translate(-14 -22)"><g class="pa" PA0><path d="${ZORRO_PIERNA}"/></g></g><g transform="translate(36 -22)"><g class="pa" PA1><path d="${ZORRO_PIERNA}"/></g></g>` +
  `<path d="M52-36C72-50 100-46 114-30C102-32 94-24 80-26C68-26 58-22 52-24Z" fill="#c7622b" stroke="none"/><path d="M100-42C108-38 114-34 114-30C108-32 104-30 98-32Z" fill="#f4ecdc" stroke="none"/>` +
  `<path d="M-16-36C-6-46 28-46 46-38C56-34 60-26 56-20C36-16 6-16-12-24C-20-28-20-32-16-36Z" fill="#c9622b" stroke="none"/><path d="M-18-30C-12-34-8-28-12-20C-18-22-20-26-18-30Z" fill="#f4ead8" stroke="none"/>` +
  `<path d="M-14-38C-22-46-36-46-46-38L-66-30C-62-26-52-25-44-26C-34-23-22-26-14-30Z" fill="#cf6a2f" stroke="none"/><path d="M-32-43L-30-58L-22-44ZM-24-44L-18-57L-14-42Z" fill="#a8491d" stroke="none"/><circle cx="-65" cy="-30" r="2" fill="#120804" stroke="none"/>` +
  `<g transform="translate(-14 -22)"><g class="pa" PA2><path d="${ZORRO_PIERNA}"/></g></g><g transform="translate(36 -22)"><g class="pa" PA3><path d="${ZORRO_PIERNA}"/></g></g></g>`

const ICICLOS = ([[16, 18], [44, 30], [70, 14], [98, 24], [152, 26], [178, 12], [204, 32], [230, 20]] as [number, number][]).map(([x, l]) => {
  const w = 9
  return `<path d="M${x} 152L${x + w} 152C${x + w - 1} ${152 + l * 0.5} ${x + w / 2 + 1} ${152 + l * 0.8} ${x + w / 2} ${152 + l}C${x + w / 2 - 1} ${152 + l * 0.8} ${x + 1} ${152 + l * 0.5} ${x} 152Z"/>`
}).join('')

const nieveRotulo = (c: number) => {
  const h = 5 + c * 24
  const g = 6 + c * 8
  const f = (v: number) => R(v)
  return `M-8 46C-8 ${f(40 - h * 0.5)} 4 ${f(40 - h * 0.95)} 30 ${f(40 - h * 0.9)}S92 ${f(40 - h * 1.05)} 130 ${f(40 - h)}S216 ${f(40 - h * 0.95)} 246 ${f(40 - h * 0.8)}C262 ${f(40 - h * 0.35)} 262 42 258 46Q240 ${f(50 + g * 0.6)} 226 47Q208 ${f(52 + g)} 188 48Q166 ${f(50 + g * 0.7)} 148 47Q124 ${f(54 + g * 1.1)} 100 48Q76 ${f(51 + g * 0.8)} 56 47Q28 ${f(53 + g)} 10 48Q-4 ${f(50 + g * 0.5)} -8 46Z`
}

const NUBES: [string, number][] = [
  ['M1150 262C1180 246 1210 262 1250 252C1280 244 1300 258 1340 250C1380 242 1410 256 1460 250C1420 266 1380 262 1340 270C1300 278 1280 264 1240 272C1210 278 1180 276 1150 262Z', -9],
  ['M1250 226C1280 216 1310 226 1340 218C1370 210 1400 220 1440 216C1410 230 1380 228 1350 236C1320 244 1290 236 1250 226Z', 6],
  ['M1230 296C1270 284 1300 298 1350 288C1390 280 1430 292 1480 290C1440 304 1400 300 1360 308C1320 316 1280 306 1230 296Z', -3],
  ['M1262 258C1286 250 1318 258 1348 248C1366 254 1358 264 1334 268C1308 272 1280 270 1262 258Z', 14],
]
const ESQUINA = esquina('ind', 222)

const kx = (c: number) => 0.3 + 0.7 * c
const ky = (c: number) => Math.max(0.03, c ** 1.1)
const opLej = (c: number) => 0.05 + 0.95 * clamp(c / 0.7)
const opMed = (c: number) => 0.04 + 0.96 * clamp(c / 0.7)
const fl = (e: number) => clamp((e - 0.08) / 0.92) ** 0.8
const sxLl = (f: number) => (0.55 + 0.45 * f) * 1.25
const syLl = (f: number) => Math.max(f * 1.35, 0.001)
const gs = (e: number) => 0.3 + 0.7 * e
const go = (e: number) => 0.1 + 0.9 * e
const ro = (e: number) => 0.15 + 0.85 * e
const ho = (f: number) => 0.3 + 0.5 * (1 - f)
const ANG_VIENTO = 14
const N_CHISPAS = CHISPAS.length
const GRUPOS_CHISPAS = 5

export function nevada(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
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
  const mueveC = c !== cA
  const E = 1 - unidad(s.limite, 0)
  const EA = 1 - unidad(antesL, 0)
  const mueveL = E !== EA
  const f1 = fl(E), f0 = fl(EA)

  const estrellas =
    ESTRELLAS.filter((_, i) => i % 11).map(e => `<circle cx="${e.x}" cy="${e.y}" r="${e.r}" fill="#fff" fill-opacity="${(0.15 + 0.25 * (e.r - 0.5)).toFixed(2)}"/>`).join('') +
    ESTRELLAS.filter((_, i) => !(i % 11)).map(e => `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase([5, 7, 9][e.c]!, 1, e.d)}"/>`).join('')

  const opaco = (nombre: string, op: (v: number) => number, d: string, fill: string) => {
    if (mueveC) reglas.push(muestraC(nombre, p => `opacity:${op(mezcla(cA, c, p)).toFixed(3)}`, 12))
    return `<path class="${nombre}" opacity="${op(c).toFixed(3)}" fill="${fill}" d="${d}"/>`
  }

  if (hayTrabajo) LEAN.forEach((_, i) => reglas.push(pasoT(`xl${i}`, `transform:skewX(${(w0 * LEAN[i]!).toFixed(3)}deg)`)))
  if (mueveC) {
    reglas.push(muestraC('nn', p => `transform:scale(${kx(mezcla(cA, c, p)).toFixed(4)},${ky(mezcla(cA, c, p)).toFixed(4)})`, 12))
    RISE.forEach((rz, i) => reglas.push(pasoC(`xg${i}`, `transform:translateY(${(-rz * cA).toFixed(2)}px)`)))
    for (const rz of [8, 22, 26]) reglas.push(pasoC(`xr${rz}`, `transform:translateY(${(-rz * cA).toFixed(2)}px)`))
  }

  const envoltura = (i: number, dentro: string) =>
    `<g class="xl${i}" style="transform-origin:0px ${BASE_Y[i]}px;transform:skewX(${(w1 * LEAN[i]!).toFixed(3)}deg)">${i ? `<g class="s${i}" style="transform-origin:0px ${BASE_Y[i]}px;${fase(9 + i * 1.7, K_VIENTO, i * 3.1, 2)}">${dentro}</g>` : dentro}</g>`
  const suelo = (i: number) => `<g class="xg${i}" style="transform:translateY(${(-RISE[i]! * c).toFixed(2)}px)"><path d="${SUELOS[i]}" fill="url(#su${i})" stroke="#c8d8f4" stroke-opacity="${[0.18, 0.28, 0.4][i]}" stroke-width="2"/></g>`

  const pinosLej = envoltura(0, `<path d="${LEJ.sil}" fill="#2c4257"/>${opaco('nl', opLej, LEJ.fundido, '#7088b2')}`)
  const pinosMed = envoltura(1, `<path d="${MED.sil}" fill="#13242b"/>${opaco('nm', opMed, MED.fundido, '#a4b9dc')}`)
  const pinosCer = envoltura(2, `<path d="${CER.sil}" fill="#060a0d"/><g fill="#e6efff">${CER.escala}</g>`)

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`), pasoT('xk', `transform:skewX(${(w0 * ANG_VIENTO).toFixed(3)}deg)`))
  const viento = (html: string) => `<g class="xk" style="transform-origin:0 500px;transform:skewX(${(w1 * ANG_VIENTO).toFixed(3)}deg)">${html}</g>`
  const conFundido = (html: string) => (extras ? (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html) : '')
  const nube = (gs: typeof NUBE_LEJ, op: number, filtro = false) =>
    gs
      .map(g => {
        const copo = (f: Copo0, i: number) => `<circle class="cp" cx="${R(g.cx + Math.max(-g.h, Math.min(g.h, (f.x - g.cx) * g.k)))}" cy="${R(((i * 0.618 + 0.1) % 1) * ALTO_NUBE - ALTO_NUBE - 40)}" r="${f.r}" fill-opacity="${op}"/>`
        const dentro = g.base.map(copo).join('') + conFundido(g.extra.map(copo).join(''))
        return `<g class="co" style="--dx:${R(g.dx)}px;${fase(g.dur, K_VIENTO, g.d)}">${filtro ? `<g filter="url(#bq)">${dentro}</g>` : dentro}</g>`
      })
      .join('')
  const coposAtras = viento(nube(NUBE_LEJ, 0.6))
  const coposFrente = viento(nube(NUBE_MED, 0.8) + nube(NUBE_CER, 0.75, true))

  const pl = unionItems(N_CHISPAS, f1, f0, mueveL)
  if (pl.total > pl.desde) reglas.push(pl.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const chispas = Array.from({ length: GRUPOS_CHISPAS }, (_, g) => {
    const mias = CHISPAS.slice(0, pl.total).map((p, i) => ({ p, i })).filter(({ i }) => i % GRUPOS_CHISPAS === g)
    if (!mias.length) return ''
    const q = CHISPAS[g]!
    const dentro = mias
      .map(({ p, i }) => {
        const h = `<circle class="sp" cx="${p.x}" cy="${p.y}" r="${p.r}"/>`
        return i < pl.desde ? h : pl.sale ? `<g class="xfo" opacity="0">${h}</g>` : `<g class="xfi">${h}</g>`
      })
      .join('')
    return `<g class="em" style="--dx:${q.dx}px;${fase(q.dur, 1, q.d)}">${dentro}</g>`
  }).join('')

  if (mueveL) {
    reglas.push(
      muestraL('xs', p => { const f = fl(mezcla(EA, E, p)); return `transform:scale(${sxLl(f).toFixed(4)},${syLl(f).toFixed(4)})` }, 12),
      muestraL('xh', p => `stroke-opacity:${ho(fl(mezcla(EA, E, p))).toFixed(3)}`, 12),
      pasoL('xgb', `transform:scale(${gs(EA).toFixed(4)});opacity:${go(EA).toFixed(4)}`),
      pasoL('xgf', `transform:scale(${gs(EA).toFixed(4)});opacity:${go(EA).toFixed(4)}`),
      pasoL('xo', `opacity:${ro(EA).toFixed(4)}`),
    )
  }
  if (hayTrabajo) reglas.push(pasoT('xv', `transform:skewX(${(-12 * w0).toFixed(3)}deg)`))

  const nubes = [0, 1].map(g => `<g class="nu" style="${fase(60 + g * 26, K_VIENTO, g * 17, 2)}"><g filter="url(#bl)">${NUBES.filter((_, i) => i % 2 === g).map(([d, a]) => `<g transform="rotate(${a} 1300 252)"><path d="${d}" fill="#7f93bd" fill-opacity=".5"/><path d="${d}" transform="translate(0 -3)" fill="#e2ebff" fill-opacity=".22"/></g>`).join('')}</g></g>`).join('')
  const llamas = Math.max(f0, f1) > 0.02
    ? `<g class="xs" style="transform:scale(${sxLl(f1).toFixed(4)},${syLl(f1).toFixed(4)})"><ellipse cx="0" cy="-26" rx="52" ry="42" fill="#ff7a1f" opacity=".45" filter="url(#bf)"/><g class="xv" style="transform:skewX(${(-12 * w1).toFixed(3)}deg)">${[0, 1].map(g => `<g class="fk" style="${fase(g ? 0.96 : 1.24, 1, g * 0.37, 2)}">${LLAMAS.filter(l => (l.f === 'fg') === !g).map(l => `<path transform="translate(${l.x} 0)" d="${l.d}" fill="url(#${l.f})"/>`).join('')}</g>`).join('')}</g></g>`
    : ''

  const humo = [0, 1].map(i => `<g class="hm" style="${fase(i ? 6.5 : 5, 1, i * 2.7)}"><path class="xh" filter="url(#bh)" stroke-opacity="${ho(f1).toFixed(3)}" pathLength="400" d="${HUMOS[i]!.d}" fill="none" stroke="url(#hum)" stroke-width="${i ? 5 : 7}" stroke-linecap="round" stroke-dasharray="120 280"/></g>`).join('')

  const elevar = (clase: number, html: string) => `<g class="xr${clase}" style="transform:translateY(${(-clase * c).toFixed(2)}px)">${html}</g>`
  const troncos = `<path d="M-52 3L42-7M-44-7L50 5" stroke="#2a1911" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M-30 10L34 8" stroke="#33201a" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M-52 0L42-10M-44-10L50 2M-30 6L34 4" stroke="#4d3323" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="42" cy="-7" r="7" fill="#5b3d27"/><circle cx="42" cy="-7" r="3.4" fill="#3a2616"/><circle cx="50" cy="5" r="7" fill="#5b3d27"/><circle cx="50" cy="5" r="3.4" fill="#3a2616"/>`
  const rescoldo = `<g class="xo" opacity="${ro(E).toFixed(4)}"><ellipse cx="0" cy="-4" rx="30" ry="7" fill="#ff5a14" opacity=".85" filter="url(#bf)"/><path d="M-52-3L42-13M-44-13L50-1M-30 3L34 1" stroke="#ff8d3b" stroke-width="3" stroke-linecap="round" fill="none"/><g fill="#ffb25a">${BRASAS.map(b => `<circle cx="${b.x}" cy="${b.y}" r="${b.r}"/>`).join('')}</g></g>`
  const fuego = `<g transform="translate(${FX} ${FY})">${elevar(22, troncos + rescoldo + llamas + chispas + humo)}</g>`
  const piedras = (html: string) => `<g transform="translate(${FX} ${FY})">${elevar(8, html)}</g>`
  const luzPiedras = `<g transform="translate(${FX} ${FY})">${elevar(8, `<g class="xo" opacity="${ro(E).toFixed(4)}" fill="#ff9a45" fill-opacity=".55">${BORDES_PIEDRA}</g>`)}</g>`
  const labio = `<g class="xr26" style="transform:translateY(${(-26 * c).toFixed(2)}px)"><path d="M${FX - 150} ${FY + 58}C${FX - 110} ${FY + 40} ${FX - 60} ${FY + 46} ${FX - 20} ${FY + 42}S${FX + 60} ${FY + 38} ${FX + 100} ${FY + 44}S${FX + 140} ${FY + 52} ${FX + 160} ${FY + 60}C${FX + 120} ${FY + 82} ${FX + 40} ${FY + 92} ${FX} ${FY + 92}S${FX - 110} ${FY + 84} ${FX - 150} ${FY + 58}Z" fill="url(#su2)"/><path d="M${FX - 120} ${FY + 49}C${FX - 90} ${FY + 41} ${FX - 60} ${FY + 46} ${FX - 20} ${FY + 42}S${FX + 60} ${FY + 38} ${FX + 100} ${FY + 44}" fill="none" stroke="#d3e0f8" stroke-opacity=".3" stroke-width="2"/></g>`
  const resplandorSuelo = `<g class="xgf" style="transform-origin:${FX}px ${FY + 20}px;transform:scale(${gs(E).toFixed(4)})" opacity="${go(E).toFixed(4)}"><g class="gf" style="${fase(2.4, 1, 0, 2)}"><ellipse cx="${FX}" cy="${FY + 24}" rx="260" ry="64" fill="url(#gl2)"/></g></g>`
  const resplandorArboles = `<g class="xgb" style="transform-origin:${FX}px ${FY}px;transform:scale(${gs(E).toFixed(4)})" opacity="${go(E).toFixed(4)}"><ellipse cx="${FX}" cy="${FY - 60}" rx="340" ry="230" fill="url(#gl1)"/></g>`

  const tamBloque = 1.4 + 0.7 * c
  const tipX = PUNTA_ALUD[0], tipY = PUNTA_ALUD[1]
  const iy = gy(tipX + 8) - RISE[2]! * c + 20
  const dist = Math.round(iy - tipY)
  const ret = `style="animation-delay:${retraso()}"`
  const evento = ev === 'fugaz' ? `<g class="ow" ${ret}><g transform="translate(0 252)"><g class="ob" ${ret}>${BUHO.replace(/ALA/g, `style="animation-delay:${retraso(-0.1)}"`)}</g></g></g>` : ''
  const carrera = ev === 'cometa'
    ? `<g class="zx" ${ret}><g transform="translate(0 ${R(758 - RISE[2]! * c)}) scale(1.05)" fill="none" stroke="#3a1d10" stroke-width="5" stroke-linecap="round">${ZORRO.replace('ZB', `style="animation-delay:${retraso()}"`).replace(/PA(\d)/g, (_, k) => `style="animation-delay:${retraso(k === '0' || k === '3' ? 0 : -0.1)}"`)}</g></g><g fill="#3d5280" fill-opacity=".7">${HUELLAS.map(h => `<path class="ph" transform="translate(${h.x} ${R(758 - RISE[2]! * c + h.y)})" d="${HUELLA}" style="animation-delay:${retraso(h.t)}"/>`).join('')}</g>`
    : ''
  if (ev === 'rayo') reglas.push(`@keyframes ab{0%{transform:translateY(0);animation-timing-function:linear}12%{transform:translateY(0);animation-timing-function:cubic-bezier(.5,0,.9,.6)}97%{opacity:1}100%{transform:translateY(${dist}px);opacity:0}}`)
  const alud = ev === 'rayo'
    ? `<g transform="translate(${R(tipX)} ${R(tipY)})"><g class="ab" ${ret}><g class="ar" ${ret}><g transform="scale(${tamBloque.toFixed(2)})"><path d="${BLOQUE}" fill="#f4f8ff" stroke="#6f86b4" stroke-width="2"/><circle cx="-22" cy="-4" r="5" fill="#eef4ff"/><circle cx="23" cy="6" r="4" fill="#dfe9fb"/></g></g></g>` +
      `<path class="du" fill="url(#pf)" d="${POLVOS[1]}" style="--vx:14px;--vy:-10px;--sc:${(1.1 * tamBloque).toFixed(2)};animation-delay:${retraso(0.06)}"/>` + [-16, 14, 30].map((dx, i) => `<circle class="ap" cx="${i * 5 - 4}" cy="${i * 4}" r="${3 + i}" style="--dx:${dx}px;--dy:${dist - 10 - i * 12}px;animation-delay:${retraso(0.15 + i * 0.06)}"/>`).join('') + `</g>` +
      `<g transform="translate(${R(tipX + 8)} ${R(iy)})"><g>${PUFFS.map(p => `<g transform="translate(${p.dx} 0)"><path class="du" fill="url(#pf)" d="${POLVOS[p.b]}" style="--vx:${(p.vx * tamBloque).toFixed(0)}px;--vy:${(p.vy * tamBloque).toFixed(0)}px;--sc:${(p.sc * tamBloque).toFixed(2)};animation-delay:${retraso(p.d)}"/></g>`).join('')}</g>${ESQUIRLAS.map(q => `<circle class="pr" r="${q.r}" style="--vx:${(q.vx * tamBloque).toFixed(0)}px;--vy:${(q.vy * tamBloque).toFixed(0)}px;animation-delay:${retraso(q.d)}"/>`).join('')}</g>`
    : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  if (mueveC) reglas.push(pasoC('xd', `d:path("${nieveRotulo(cA)}")`), pasoC('xc', `transform:scaleY(${(0.55 + 0.45 * cA).toFixed(4)})`))
  const fila = (y: number, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="24" y="${y - 5}" class="et">${etiqueta}</text><text x="232" y="${y + 6}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="232" y="${y + 6}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const rotulo = `<g class="ind"><rect x="118" y="40" width="14" height="182" fill="#44301f"/><path d="M122 60V220M128 70V220" stroke="#2a1c10" stroke-opacity=".5" stroke-width="1.2"/>
<path d="M60 222C74 207 98 200 125 201C152 200 176 207 190 222Z" fill="#cfdcf3"/><path d="M78 215C92 206 108 204 125 204C142 204 158 206 172 215" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
<g class="xc" style="transform:scaleY(${(0.55 + 0.45 * c).toFixed(4)});transform-origin:0 152px" fill="#bfd4f4" fill-opacity=".9">${ICICLOS}</g>
<rect x="0" y="40" width="250" height="112" rx="14" fill="#ece1bf"/><rect x="7" y="47" width="236" height="98" rx="9" fill="url(#esm)"/><rect x="12" y="52" width="226" height="88" rx="6" fill="none" stroke="#ece1bf" stroke-opacity=".6" stroke-width="1.2"/>
<path d="M12 96H238" stroke="#ece1bf" stroke-opacity=".45" stroke-width="1.2"/><path d="M7 47C60 52 120 80 243 76V47Z" fill="#fff" fill-opacity=".05"/>
<circle cx="10" cy="43" r="2.2" fill="#a89a74"/><circle cx="240" cy="43" r="2.2" fill="#a89a74"/><circle cx="10" cy="149" r="2.2" fill="#a89a74"/><circle cx="240" cy="149" r="2.2" fill="#a89a74"/>
<path d="M2 118L6 114L9 119L5 122ZM244 62L247 59L249 64L245 66Z" fill="#26303f"/><path d="M170 144L174 141L178 145L173 148Z" fill="#23304a"/>
${fila(78, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC)}${fila(124, etq.limite, s.limite, s.limiteTxt, 1, fundeL)}
<g class="xn"><path class="xd" d="${nieveRotulo(c)}" fill="#eaf1ff"/><path d="M6 44C60 38 130 40 244 43" fill="none" stroke="#a7bddf" stroke-width="2" stroke-opacity=".6"/></g></g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#060a15"/><stop offset=".45" stop-color="#0d1422"/><stop offset=".8" stop-color="#18253f"/><stop offset="1" stop-color="#22345a"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#dfe9ff" stop-opacity=".55"/><stop offset=".35" stop-color="#9fb8e8" stop-opacity=".18"/><stop offset="1" stop-color="#9fb8e8" stop-opacity="0"/></radialGradient>
<linearGradient id="m0" x1="0" y1="340" x2="0" y2="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6d82b0"/><stop offset=".3" stop-color="#3a4d78"/><stop offset="1" stop-color="#1f2d4b"/></linearGradient>
<linearGradient id="m1" x1="0" y1="450" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#52688f"/><stop offset=".35" stop-color="#2a3b60"/><stop offset="1" stop-color="#18233d"/></linearGradient>
<linearGradient id="br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2d4d" stop-opacity="0"/><stop offset="1" stop-color="#1d2d4d" stop-opacity=".65"/></linearGradient>
<linearGradient id="su0" x1="0" y1="600" x2="0" y2="790" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4f668f"/><stop offset="1" stop-color="#26354f"/></linearGradient>
<linearGradient id="su1" x1="0" y1="670" x2="0" y2="870" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7087b2"/><stop offset="1" stop-color="#2f4264"/></linearGradient>
<linearGradient id="su2" x1="0" y1="715" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#97afd8"/><stop offset=".5" stop-color="#5d7399"/><stop offset="1" stop-color="#2c3d60"/></linearGradient>
<linearGradient id="lp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8aa3cd"/><stop offset=".35" stop-color="#7f98c3" stop-opacity=".75"/><stop offset="1" stop-color="#7f98c3" stop-opacity="0"/></linearGradient>
<linearGradient id="fg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d9381a"/><stop offset=".5" stop-color="#ff8328"/><stop offset="1" stop-color="#ffc860"/></linearGradient>
<linearGradient id="fg2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff9a2e"/><stop offset="1" stop-color="#fff0a0"/></linearGradient>
<linearGradient id="fg3" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#fffbe6"/></linearGradient>
<radialGradient id="gl1"><stop offset="0" stop-color="#ff8c3a" stop-opacity=".5"/><stop offset="1" stop-color="#ff8c3a" stop-opacity="0"/></radialGradient>
<radialGradient id="gl2"><stop offset="0" stop-color="#ff9a45" stop-opacity=".85"/><stop offset=".5" stop-color="#ff8a3a" stop-opacity=".25"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient>
<linearGradient id="hum" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c6d3ea" stop-opacity="0"/><stop offset=".25" stop-color="#c6d3ea" stop-opacity=".75"/><stop offset=".8" stop-color="#c6d3ea" stop-opacity=".25"/><stop offset="1" stop-color="#c6d3ea" stop-opacity="0"/></linearGradient>
<linearGradient id="esm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f66b8"/><stop offset="1" stop-color="#1b4283"/></linearGradient>
<filter id="bl" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="bq"><feGaussianBlur stdDeviation="1.3"/></filter>
<radialGradient id="pf"><stop offset="0" stop-color="#f0f6ff" stop-opacity=".95"/><stop offset=".55" stop-color="#e2ecff" stop-opacity=".7"/><stop offset="1" stop-color="#e2ecff" stop-opacity="0"/></radialGradient>
<filter id="bf" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="bh" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="2.4"/></filter>
</defs><style>
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.15}50%{opacity:.9}}
.cp{fill:#fff}.co{opacity:0;animation-name:co;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes co{0%{opacity:0;transform:translate(0,0)}6%{opacity:1}94%{opacity:1}100%{opacity:0;transform:translate(var(--dx),${CICLO}px)}}
.s1,.s2{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.s1{animation-name:s1}.s2{animation-name:s2}
@keyframes s1{from{transform:skewX(-${SWAY[1]}deg)}to{transform:skewX(${SWAY[1]}deg)}}@keyframes s2{from{transform:skewX(-${SWAY[2]}deg)}to{transform:skewX(${SWAY[2]}deg)}}
.nu{animation-name:nu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nu{from{transform:translateX(-70px)}to{transform:translateX(70px)}}
.nn{transform:scale(${kx(c).toFixed(4)},${ky(c).toFixed(4)})}
.fk{animation-name:fk;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes fk{from{transform:scale(1,.92) skewX(-3deg)}to{transform:scale(1,1.08) skewX(3deg)}}
.gf{animation-name:gf;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes gf{from{opacity:.82}to{opacity:1}}
.sp{fill:#ffb54a}.em{opacity:0;animation-name:em;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes em{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-120px)}}
.hm{opacity:0;animation-name:hm;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes hm{0%{opacity:0;transform:translate(0,0)}25%{opacity:1}70%{opacity:.7}100%{opacity:0;transform:translate(8px,-190px)}}
.ow{transform:translateX(1720px);animation:ow 2.6s linear 1 both}@keyframes ow{from{transform:translateX(1720px)}to{transform:translateX(960px)}}
.ob{animation:ob 1.3s ease-in-out 2 both}@keyframes ob{0%,100%{transform:translateY(0)}50%{transform:translateY(-16px)}}
.ala{animation:ala .42s ease-in-out infinite alternate}@keyframes ala{from{transform:rotate(-34deg)}to{transform:rotate(22deg)}}
.zx{animation:zx 2.1s linear 1 both}@keyframes zx{from{transform:translateX(1760px)}to{transform:translateX(-260px)}}
.zb{animation:zb .21s ease-in-out infinite alternate}@keyframes zb{from{transform:translateY(0)}to{transform:translateY(-5px)}}
.pa{animation:pa .21s ease-in-out infinite alternate}@keyframes pa{from{transform:rotate(-30deg)}to{transform:rotate(30deg)}}
.ph{opacity:0;animation:ph 1s ease-out 1 both}@keyframes ph{0%{opacity:0}10%{opacity:.8}100%{opacity:0}}
.ab{animation:ab 1.15s 1 both}.ar{animation:ar 1.15s linear 1 both}@keyframes ar{0%{transform:rotate(0)}5%{transform:rotate(-5deg)}9%{transform:rotate(5deg)}12%{transform:rotate(0)}100%{transform:rotate(120deg)}}
.ap{fill:#eaf1ff;animation:ap 1s cubic-bezier(.5,0,.9,.6) 1 both}@keyframes ap{from{opacity:1;transform:translate(0,0)}85%{opacity:1}to{opacity:0;transform:translate(var(--dx),var(--dy))}}
.du{opacity:0;animation:du 1.6s ease-out 1 both}@keyframes du{0%{opacity:0;transform:translate(0,0) scale(.25)}10%{opacity:.95}55%{opacity:.7}100%{opacity:0;transform:translate(var(--vx),var(--vy)) scale(var(--sc))}}
.pr{fill:#f2f7ff;opacity:0;animation:pr 1.2s ease-out 1 both}@keyframes pr{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}100%{opacity:0;transform:translate(var(--vx),var(--vy))}}
.et{font:600 11px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.6px;fill:#f3e9c9}.va{font:700 27px 'Segoe UI',system-ui,sans-serif;fill:#fff8e2;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}
<circle cx="1300" cy="252" r="160" fill="url(#halo)"/><circle cx="1300" cy="252" r="46" fill="#e8f0ff"/><g fill="#c3d1ec" opacity=".55"><ellipse cx="1288" cy="240" rx="9" ry="7"/><ellipse cx="1314" cy="266" rx="11" ry="8"/><ellipse cx="1306" cy="236" rx="5" ry="4"/></g>
${nubes}
<path d="${MONTANAS[0]}" fill="url(#m0)"/><path d="${MONTANAS[1]}" fill="url(#m1)"/>
<rect y="520" width="1600" height="200" fill="url(#br)"/>
${pinosLej}${suelo(0)}<rect y="590" width="1600" height="170" fill="url(#br)" opacity=".7"/>
${coposAtras}
${pinosMed}${suelo(1)}
${pinosCer}${resplandorArboles}${suelo(2)}
${carrera}
${piedras(STONES_ATRAS)}${fuego}${piedras(STONES_FRENTE)}${luzPiedras}${labio}${resplandorSuelo}
${alud}${evento}
${coposFrente}
${rotulo}
</svg>`
}

