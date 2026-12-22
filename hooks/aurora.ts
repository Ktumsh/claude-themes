import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'
import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, type Estado } from './comun.ts'

const { r, n } = azar(79)

type P = [number, number]
type G = (x: number) => number
type Cp = [number, number, number]

const R = Math.round
const f1 = (v: number) => +v.toFixed(1)
const xy = (p: P) => `${R(p[0])} ${R(p[1])}`
const xy1 = (p: P) => `${f1(p[0])} ${f1(p[1])}`
const linea = (pts: P[]) => pts.map(xy).join('L')
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const suave = (t: number) => {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}
const al = (a: number) => (r() * 2 - 1) * a

// Pasa un path absoluto (M L Q Z) a comandos relativos para ahorrar caracteres.
function compactar(d: string) {
  let out = ''
  let ultimo = ''
  let [cx, cy, sx, sy] = [0, 0, 0, 0]
  let previo = ''
  const num = (v: number) => {
    const t = String(+v.toFixed(1))
    return t.startsWith('0.') ? t.slice(1) : t.startsWith('-0.') ? '-' + t.slice(2) : t
  }
  const emitir = (t: string, pegado: boolean) => {
    out += pegado || t.startsWith('-') || (t.startsWith('.') && ultimo.includes('.')) ? t : ' ' + t
    ultimo = t
  }
  for (const [, cmd, args] of d.matchAll(/([MLQZ])([^MLQZ]*)/g)) {
    const v = (args!.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    if (cmd === 'Z') {
      out += 'z'
      ultimo = ''
      ;[cx, cy] = [sx, sy]
      previo = 'z'
      continue
    }
    const paso = cmd === 'Q' ? 4 : 2
    for (let k = 0; k < v.length; k += paso) {
      const letra = cmd === 'M' && k === 0 ? (out === '' ? 'M' : 'm') : cmd === 'Q' ? 'q' : 'l'
      const implicita = letra === previo || (previo === 'm' && letra === 'l')
      if (!implicita) {
        out += letra
        ultimo = ''
      }
      v.slice(k, k + paso).forEach((x, i) => emitir(num(x - (i % 2 ? cy : cx)), !implicita && i === 0))
      previo = letra
      cx = v[k + paso - 2]!
      cy = v[k + paso - 1]!
      if (cmd === 'M' && k === 0) [sx, sy] = [cx, cy]
    }
  }
  return out
}

const suavizar = (pts: P[]) => {
  const m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  let d = `M${xy1(m(pts[pts.length - 1]!, pts[0]!))}`
  pts.forEach((p, i) => (d += `Q${xy1(p)} ${xy1(m(p, pts[(i + 1) % pts.length]!))}`))
  return d + 'Z'
}

// ---------- Terreno ----------

const campana = (t: number) => (t >= 1 ? 0 : (1 - t * t) ** 2)
type Duna = [number, number, number]
const duna = (x: number, [x0, w, h]: Duna) => {
  const u = (x - x0) / w
  return h * campana(u < 0 ? -u / 0.55 : u)
}
const terreno = (base: number, ondas: [number, number, number][], dunas: Duna[]): G => x =>
  base + ondas.reduce((a, [amp, lam, f]) => a + amp * Math.sin(x / lam + f), 0) - dunas.reduce((a, d) => a + duna(x, d), 0)

const CX = 1292
const gf = terreno(642, [[2.2, 90, 1], [1.1, 37, 3]], [[250, 330, 92], [400, 130, 16], [720, 300, 34], [1060, 260, 40], [1180, 150, 22], [1340, 330, 108], [1500, 150, 26], [1660, 220, 60]])
const gm = terreno(714, [[2.4, 113, 2], [1.4, 43, 0]], [[110, 300, 30], [560, 320, 12], [960, 280, 16], [1450, 300, 26]])
const gy = terreno(784, [[2, 89, 3], [1.2, 35, 1]], [[90, 330, 34], [700, 400, 12], [CX, 300, 18], [1560, 230, 30]])
const gd = terreno(918, [[2.5, 120, 0.5], [1.6, 47, 2]], [[250, 440, 74], [1520, 330, 60]])

const muestras = (g: G, paso = 20) => {
  const pts: P[] = []
  for (let x = -40; x <= 1640; x += paso) pts.push([x, g(x)])
  return pts
}
const SUELOS = [gf, gm, gy, gd].map(g => compactar(`M${linea(muestras(g, 26))}L1640 1130L-40 1130Z`))
const CRESTAS = [gf, gm, gy].map((g, i) => {
  const pts = muestras(g, 24)
  const prof = [16, 12, 10][i]!
  return compactar(`M${linea(pts.map(([x, y]): P => [x, y + 1]))}L${linea(pts.map(([x, y]): P => [x, y + prof]).reverse())}Z`)
})

// Cara de sotavento en sombra, más honda donde la pendiente es mayor.
function relieve(g: G, prof: number) {
  const sombras: string[] = []
  let tipo = 0
  let pts: [number, number, number][] = []
  const cerrar = () => {
    if (tipo < 0 && pts.length > 5) sombras.push(compactar(`M${linea(pts.map(([x, y]) => [x, y]))}L${linea(pts.map(([x, y, d]): P => [x, y + d]).reverse())}Z`))
    pts = []
  }
  for (let x = -40; x <= 1640; x += 22) {
    const s = (g(x + 3) - g(x - 3)) / 6
    const t = s < -0.025 ? -1 : s > 0.025 ? 1 : 0
    if (t !== tipo) {
      if (tipo) pts.push([x, g(x) - 0.5, 0])
      cerrar()
      tipo = t
      if (tipo) pts.push([x - 22, g(x - 22) - 0.5, 0])
    }
    if (tipo) pts.push([x, g(x) - 0.5, prof * clamp((Math.abs(s) - 0.025) / 0.28)])
  }
  cerrar()
  return sombras.join('')
}
const RELIEVES = [relieve(gm, 26), relieve(gy, 40), relieve(gd, 58), relieve(gf, 30)]

// Bosque lejano: cubre las laderas bajo el límite del bosque; la cumbre de los montes queda pelada.
const LIMITE_BOSQUE = (x: number) => 606 + 9 * Math.sin(x / 131 + 1) + 5 * Math.sin(x / 47) + 2 * Math.sin(x / 17)
const BOSQUE_LEJ = (() => {
  const tope = (x: number) => Math.max(gf(x) + 2, LIMITE_BOSQUE(x))
  let d = `M-40 700L-40 ${R(tope(-40))}`
  for (let x = -40; x < 1640; ) {
    const w = n(4, 9)
    const claro = Math.sin(x / 53 + 2) + Math.sin(x / 19) < -1.1
    const h = claro ? n(0, 1.5) : r() < 0.1 ? n(7, 10) : n(2.5, 6.5)
    d += `L${f1(x + w / 2)} ${f1(tope(x + w / 2) + (claro ? 3 : 0) - h)}L${f1(x + w)} ${f1(tope(x + w) + (claro ? 3 : 0))}`
    x += w
  }
  // Árboles sueltos que trepan por la ladera sobre el límite del bosque.
  for (let i = 0; i < 50; i++) {
    const x = n(-20, 1620)
    const y = n(gf(x) + 5, LIMITE_BOSQUE(x) + 2)
    if (y > LIMITE_BOSQUE(x) - 1) continue
    const h = n(2.5, 5.5)
    d += `M${f1(x - h * 0.35)} ${f1(y)}L${f1(x)} ${f1(y - h)}L${f1(x + h * 0.35)} ${f1(y)}Z`
  }
  return compactar(d.replace('M-40 700', 'M-40 700') + 'L1640 700Z')
})()

// ---------- Árboles ----------
// Abetos a contraluz de la aurora: silueta oscura de pisos irregulares y un filo de luz verde en el borde alto de algunos pisos.

function abeto(x: number, y: number, h: number) {
  const nT = clamp(Math.round(h / 36), 4, 8)
  const wMax = h * n(0.38, 0.48)
  const pesos = Array.from({ length: nT }, () => n(0.7, 1.3))
  const suma = pesos.reduce((a, b) => a + b, 0)
  let acc = 0
  const yb = pesos.map(p => {
    acc += p
    return -h * 0.96 + h * (h > 200 ? 0.91 : 0.87) * (acc / suma) ** 1.08
  })
  const lado = (sg: number) => {
    const w = yb.map((_, j) => (sg * wMax * (0.26 + 0.74 * ((j + 1) / nT) ** 0.95) * n(0.82, 1.12)) / 2)
    const seg: [P, P][] = [[[w[0]! * 0.15, lerp(-h, yb[0]!, 0.5)], [w[0]!, yb[0]! + n(0, 3)]]]
    for (let j = 0; j < nT - 1; j++) {
      const tip = seg[seg.length - 1]![1]
      const alto = yb[j]! - (yb[j - 1] ?? -h)
      const notch: P = [w[j]! * n(0.18, 0.32), yb[j]! - alto * n(0.16, 0.28)]
      seg.push([[(tip[0] + notch[0]) / 2, tip[1] + n(1.5, 3.5)], notch])
      const sig: P = [w[j + 1]!, yb[j + 1]! + n(0, 4)]
      seg.push([[lerp(notch[0], sig[0], n(0.68, 0.8)), notch[1] + (sig[1] - notch[1]) * n(0.06, 0.18)], sig])
    }
    return seg
  }
  const q = (c: P, p: P) => `Q${xy(c)} ${xy(p)}`
  const L = lado(-1)
  const D = lado(1)
  const tb = Math.max(1.6, h * 0.016)
  const yU = yb[nT - 1]!
  let d = `M0 ${R(-h)}${L.map(([c, p]) => q(c, p)).join('')}L${f1(-tb)} ${R(yU)}L${f1(-tb)} 0L${f1(tb)} 0L${f1(tb)} ${R(yU)}L${xy(D[D.length - 1]![1])}`
  for (let i = D.length - 1; i >= 0; i--) d += q(D[i]![0], i === 0 ? [0, -h] : D[i - 1]![1])
  // Nieve: cada piso lleva un copete que cubre su cara alta y deja abajo una franja oscura festoneada, la sombra del piso.
  let nieve = ''
  if (h >= 100)
    for (let j = 0; j < nT; j++) {
      const modo = j === 0 ? 0 : r() < 0.18 ? -9 : r() < 0.5 ? 0 : r() < 0.5 ? -1 : 1
      if (modo === -9) continue
      const curva = (sd: [P, P][], t: number): P => {
        const ini: P = j === 0 ? [0, -h] : sd[2 * j - 1]![1]
        const [c, p] = sd[2 * j]!
        return [(1 - t) ** 2 * ini[0] + 2 * (1 - t) * t * c[0] + t * t * p[0], (1 - t) ** 2 * ini[1] + 2 * (1 - t) * t * c[1] + t * t * p[1]]
      }
      const tL = curva(L, 1)
      const tD = curva(D, 1)
      const yN = (curva(L, 0)[1] + curva(D, 0)[1]) / 2
      const yT = (tL[1] + tD[1]) / 2
      const alto = yT - yN
      const borde = Math.max(0.6, alto * 0.035)
      const ts = [0.95, 0.7, 0.45, 0.2]
      const izq = ts.map(t => curva(L, t)).map(([a, b]): P => [a - borde * 0.3, b - borde])
      const der = [...ts].reverse().map(t => curva(D, t)).map(([a, b]): P => [a + borde * 0.3, b - borde])
      const centro: P[] = j === 0 ? [[0, -h - borde]] : [[curva(L, 0)[0] * 0.5, yN + alto * 0.14], [curva(D, 0)[0] * 0.5, yN + alto * n(0.12, 0.18)]]
      const grosor = (t: number) => alto * (0.3 - 0.2 * t) * n(0.6, 1.3)
      const bajoD = [0.95, 0.7, 0.45, 0.2].map(t => curva(D, t)).map(([a, b], k): P => [a - borde, b + grosor([0.95, 0.7, 0.45, 0.2][k]!)])
      const bajoI = [0.2, 0.45, 0.7, 0.95].map(t => curva(L, t)).map(([a, b], k): P => [a + borde, b + grosor([0.2, 0.45, 0.7, 0.95][k]!)])
      const medio: P = [n(-0.1, 0.1) * (tD[0] - tL[0]) * 0.2, (j === 0 ? -h : yN) + alto * n(0.34, 0.46)]
      const ladoI: P[] = [[tL[0] - borde, tL[1] - borde * 0.2], ...izq]
      const ladoD: P[] = [...der, [tD[0] + borde, tD[1] - borde * 0.2], [tD[0] - borde * 0.5, tD[1] + alto * 0.1], ...bajoD]
      const pts: P[] =
        modo === 0 ? [...ladoI, ...centro, ...ladoD, medio, ...bajoI, [tL[0] + borde * 0.5, tL[1] + alto * 0.1]]
        : modo < 0 ? [...ladoI, centro[0]!, medio, ...bajoI, [tL[0] + borde * 0.5, tL[1] + alto * 0.1]]
        : [centro[centro.length - 1]!, ...ladoD, medio]
      const m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      nieve += `M${xy(m(pts[pts.length - 1]!, pts[0]!))}` + pts.map((q_, k) => `Q${xy(q_)} ${xy(m(q_, pts[(k + 1) % pts.length]!))}`).join('') + 'Z'
    }
  const g = `translate(${R(x)} ${R(y)})rotate(${f1(n(-1.6, 1.6))})`
  return `<g transform="${g}"><path d="${compactar(d + 'Z')}"/>${nieve ? `<path d="${compactar(nieve)}" fill="url(#nvA)"/>` : ''}</g>`
}

const sombraArbol = (x: number, g: G, H: number, base: number) => {
  const L = H * 0.5
  const W = H * 0.42
  const top: P[] = []
  const bot: P[] = []
  for (let i = 0; i <= 7; i++) {
    const u = i / 7
    const xi = x - W * 0.05 + u * (L + W * 0.05)
    const y0 = g(xi) + base - g(x) + 1 + u * L * 0.16
    const copa = u < 0.24 ? 0.08 + 0.92 * (u / 0.24) ** 2 : ((1 - u) / 0.76) ** 0.85 * (0.74 + 0.26 * Math.abs(Math.sin(u * 9 + x)))
    top.push([xi, y0 - W * 0.04 * copa])
    bot.push([xi, y0 + W * 0.15 * copa])
  }
  return compactar(`M${linea(top)}L${linea(bot.reverse())}Z`)
}

type Pino = [number, number, number]
const MEDIOS: Pino[] = ([[140, 56], [172, 70], [560, 50], [590, 64], [1490, 66], [1530, 80]] as const).map(([x, h]) => [x, gm(x) + 4, h])
const JUNTO_CAB: Pino[] = ([[1100, 250], [1150, 186]] as const).map(([x, h]) => [x, gy(x) + 8, h])
const CERCANOS: Pino[] = ([[84, 46, 380], [152, 52, 290], [38, 40, 230], [226, 44, 170], [356, 48, 270], [414, 52, 200], [312, 36, 140], [1456, 30, 260]] as const)
  .map(([x, dy, h]): Pino => [x, gy(x) + dy, h])
  .sort((a, b) => a[1] - b[1])
const DELANTE: Pino[] = ([[1590, -4, 300], [1490, 24, 380], [1552, 42, 460]] as const).map(([x, dy, h]): Pino => [x, gd(x) + dy, h]).sort((a, b) => a[1] - b[1])
const monticulo = ([x, y, h]: Pino) => {
  const w = h * n(0.1, 0.14) + 4
  const k = h * 0.012 + 1.5
  return `M${R(x - w)} ${R(y + 2)}Q${f1(x - w * 0.45)} ${f1(y - k)} ${f1(x + al(1))} ${f1(y - k * 1.1)}Q${f1(x + w * 0.5)} ${f1(y - k * 0.9)} ${R(x + w)} ${R(y + 2)}Z`
}
const pinos = (ps: Pino[], suelo: string) => ps.map(([x, y, h]) => abeto(x, y, h)).join('') + `<path d="${compactar(ps.map(monticulo).join(''))}" fill="url(#${suelo})"/>`
const ARBOLES = [pinos(MEDIOS, 'su1'), pinos(JUNTO_CAB, 'su2'), pinos(CERCANOS, 'su2'), pinos(DELANTE, 'su3')]
const SOMBRAS_MED = MEDIOS.map(([x, y, h]) => sombraArbol(x, gm, h, y)).join('')
const SOMBRAS_CER = [...JUNTO_CAB, ...CERCANOS].map(([x, y, h]) => sombraArbol(x, gy, h, y)).join('')
const SOMBRAS_DEL = DELANTE.map(([x, y, h]) => sombraArbol(x, gd, h, y)).join('')

// ---------- Cielo ----------

const ESTRELLAS = Array.from({ length: 42 }, (_, i) => ({ x: R(n(0, 1600)), y: f1(n(4, 600) * (0.3 + 0.7 * r())), r: f1(n(0.45, 1.5)), c: i % 7, d: f1(n(0, 9)) }))

// ---------- Aurora ----------
// Cada cortina es una cinta que cuelga a altura constante: su base sube en el cielo cuando se acerca (s mayor) y se dobla en pliegues.
// Los rayos se reparten por longitud física, así que se apiñan solos donde la cinta se ve de canto.

type Cortina = { pts: Cp[]; H: number; esp: number; ini: number; ful: number; hMin: number; bMin: number; D: number }
const CORT: Cortina[] = [
  {
    pts: [[-60, 566, 0.4], [150, 526, 0.52], [380, 482, 0.68], [600, 444, 0.8], [820, 410, 0.9], [1000, 384, 0.98], [1150, 360, 1.04], [1262, 342, 1.08], [1302, 324, 1.12], [1240, 302, 1.18], [1188, 284, 1.22], [1228, 262, 1.28], [1360, 244, 1.34], [1500, 230, 1.4], [1700, 218, 1.44]],
    H: 260, esp: 6.2, ini: -1, ful: 0, hMin: 0.3, bMin: 0.6, D: 11,
  },
  {
    pts: [[-60, 336, 1.16], [90, 318, 1.2], [236, 298, 1.24], [334, 280, 1.28], [300, 258, 1.32], [238, 244, 1.36], [272, 224, 1.4], [420, 206, 1.44], [570, 198, 1.46], [700, 212, 1.4], [820, 240, 1.26]],
    H: 230, esp: 6.4, ini: 0.2, ful: 0.4, hMin: 0.42, bMin: 0.62, D: 13,
  },
  {
    pts: [[520, 582, 0.36], [760, 560, 0.44], [980, 532, 0.52], [1160, 506, 0.6], [1330, 478, 0.68], [1480, 452, 0.76], [1700, 418, 0.86]],
    H: 200, esp: 7, ini: 0.52, ful: 0.74, hMin: 0.5, bMin: 0.55, D: 14.5,
  },
]

function trazo(pts: Cp[]) {
  const out: Cp[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!]
    for (let j = 0; j < 24; j++) {
      const t = j / 24
      out.push([0, 1, 2].map(c => 0.5 * (2 * p1[c]! + (-p0[c]! + p2[c]!) * t + (2 * p0[c]! - 5 * p1[c]! + 4 * p2[c]! - p3[c]!) * t * t + (-p0[c]! + 3 * p1[c]! - 3 * p2[c]! + p3[c]!) * t ** 3)) as Cp)
    }
  }
  out.push(pts[pts.length - 1]!)
  const L = [0]
  for (let i = 1; i < out.length; i++) L.push(L[i - 1]! + Math.hypot(out[i]![0] - out[i - 1]![0], out[i]![1] - out[i - 1]![1]) / out[i]![2])
  const total = L[L.length - 1]!
  const en = (a: number) => {
    let i = 1
    while (i < L.length - 1 && L[i]! < a) i++
    const u = clamp((a - L[i - 1]!) / Math.max(1e-6, L[i]! - L[i - 1]!))
    const [p, q] = [out[i - 1]!, out[i]!]
    return { p: [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)] as Cp, dir: Math.sign(q[0] - p[0]) || 1 }
  }
  return { total, en, out }
}

const TOPE = [0.46, 0.72, 1]
const OP_BIN = [0.72, 0.62, 0.55]
type Rayo = { lx: number; res: number; w: number; h: number; b: number; lw: number }
type Panel = { x: number; y: number; ang: number; sp: number; op: number; u: number; rayos: Rayo[]; x0: number; x1: number; dir: number }

const CINTAS = CORT.map(q => {
  const tr = trazo(q.pts)
  const f = [n(1.6, 2.4), n(4.2, 5.6), n(8, 11)]
  const ph = [n(0, 1), n(0, 1), n(0, 1)]
  const brillo = (u: number) => clamp(0.5 + 0.32 * Math.sin(2 * Math.PI * (f[0]! * u + ph[0]!)) + 0.2 * Math.sin(2 * Math.PI * (f[1]! * u + ph[1]!)) + 0.1 * Math.sin(2 * Math.PI * (f[2]! * u + ph[2]!)))
  const extremos = (u: number) => suave(u / 0.14) * suave((1 - u) / 0.14)
  type Crudo = { x: number; y: number; s: number; u: number; dir: number; w: number; b: number; h: number }
  const crudos: Crudo[] = []
  for (let a = n(0, 4); a < tr.total; ) {
    const { p, dir } = tr.en(a)
    const u = a / tr.total
    const e = extremos(u)
    a += q.esp * n(0.5, 1.5) / Math.max(0.35, p[2])
    if (r() > (0.25 + 0.75 * e) * (0.4 + 0.6 * brillo(u))) continue
    const v = (0.2 + 0.8 * brillo(u)) * n(0.6, 1.25) * (0.55 + 0.45 * e)
    const b = v > 0.78 ? 2 : v > 0.46 ? 1 : 0
    crudos.push({ x: p[0], y: p[1] + al(2.5) - (r() < 0.3 ? n(2, 9) : 0), s: p[2], u, dir, w: n(2.2, 8.5) * p[2] * (b === 2 ? 1.15 : 1), b, h: TOPE[b]! * q.H * n(0.8, 1) })
  }
  const paneles: Panel[] = []
  let grupo: Crudo[] = []
  const cerrar = () => {
    if (!grupo.length) return
    const [a, z] = [grupo[0]!, grupo[grupo.length - 1]!]
    const dx = z.x - a.x
    const ang = Math.abs(dx) > 2 ? clamp(Math.atan((z.y - a.y) / dx), -1.2, 1.2) : 0
    const [cx, cy] = [(a.x + z.x) / 2, (a.y + z.y) / 2]
    const um = (a.u + z.u) / 2
    const sp = grupo.reduce((t, g) => t + g.s, 0) / grupo.length * (0.4 + 0.6 * extremos(um))
    const tg = Math.tan(ang)
    const rayos = grupo.map(g => {
      const lx = g.x - cx
      return { lx, res: g.y - cy - lx * tg, w: g.w, h: g.h, b: g.b, lw: (800 - g.x) / 5200 }
    })
    rayos.sort((a, b) => a.lx - b.lx)
    const xs = rayos.map(g => g.lx)
    paneles.push({ x: cx, y: cy, ang: (ang * 180) / Math.PI, sp, op: (0.74 + 0.26 * Math.sin(2 * Math.PI * (f[0]! * um + ph[0]!))) * (0.35 + 0.65 * extremos(um)), u: um, rayos, x0: Math.min(...xs) - 4, x1: Math.max(...xs) + 4, dir: a.dir })
    grupo = []
  }
  for (const c of crudos) {
    const a = grupo[0]
    if (a && (grupo.length >= 20 || Math.abs(c.x - a.x) > 118 || c.dir !== a.dir)) cerrar()
    grupo.push(c)
  }
  cerrar()
  // Donde la cinta da la vuelta se ve de canto: más brillante.
  paneles.forEach((p, i) => {
    if ((paneles[i - 1] && paneles[i - 1]!.dir !== p.dir) || (paneles[i + 1] && paneles[i + 1]!.dir !== p.dir)) p.op = Math.min(1, p.op * 1.25 + 0.08)
  })
  // Rayos extra que se encienden cuando Claude trabaja: haces altos y brillantes.
  const extras = paneles.map(p => (r() < 0.55 ? Array.from({ length: 1 + Math.floor(r() * 2) }, () => ({ ...p.rayos[Math.floor(r() * p.rayos.length)]!, w: n(2.5, 4.5), h: q.H * n(0.85, 1.05) })) : []))
  const borde = (u0: number, u1: number, paso: number) => {
    const pts: Cp[] = []
    for (let a = u0 * tr.total; a <= u1 * tr.total; a += paso) pts.push({ ...tr.en(a).p })
    return pts
  }
  return { paneles, extras, borde, extremos, brillo, total: tr.total }
})

// La base se guarda en píxeles del mundo y se divide por la escala del panel al dibujar, para que siga la curva a cualquier altura.
const rayoD = (g: Rayo, k: number) => {
  const y = g.res / k
  const l = g.lw * g.h * k
  const t = Math.max(1, R(g.w * 0.4))
  return `M${R(g.lx - g.w / 2)} ${R(y)}L${R(g.lx - g.w / 2) + Math.max(2, R(g.w))} ${R(y)}L${R(g.lx + l + t / 2)} ${R(y - g.h)}L${R(g.lx + l + t / 2) - t} ${R(y - g.h)}Z`
}
const PANELES = CINTAS.map(c =>
  c.paneles.map((p, i) => {
    const base = p.rayos.map((g, j, a) => (Math.max(g.res, a[j - 1]?.res ?? g.res, a[j + 1]?.res ?? g.res) * 2 + g.res) / 3)
    return {
      tr: `translate(${R(p.x)} ${R(p.y)})skewY(${f1(p.ang)})scale(1 `,
      sp: p.sp,
      bins: (k: number) => [0, 1, 2].map(b => compactar(p.rayos.filter(g => g.b === b).map(g => rayoD(g, k)).join(''))),
      extra: (k: number) => compactar(c.extras[i]!.map(g => rayoD(g, k)).join('')),
      banda: (k: number, arriba: number, abajo: number) => {
        const xs = p.rayos.map(g => g.lx).filter((_, j, a) => j % 2 === 0 || j === a.length - 1)
        const base_ = base.filter((_, j, a) => j % 2 === 0 || j === a.length - 1)
        const ida = xs.map((x, j): P => [x, (base_[j]! - arriba) / k])
        const vuelta = xs.map((x, j): P => [x, (base_[j]! + abajo) / k]).reverse()
        return compactar(`M${f1(xs[0]! - 9)} ${f1((base_[0]! + abajo) / k)}L${ida.map(xy).join('L')}L${f1(xs[xs.length - 1]! + 9)} ${f1((base_[base_.length - 1]! + abajo) / k)}L${vuelta.map(xy).join('L')}Z`)
      },
      op: p.op.toFixed(2),
      u: p.u,
      x: p.x,
      y: p.y,
    }
  }),
)

// Velo difuso detrás de los rayos: una banda que sigue la base (y un poco bajo ella) y otra más alta, violeta.
const VELOS = CINTAS.map((c, k) => {
  const pts = c.borde(0, 1, 40)
  const q = CORT[k]!
  return (hs: number) => {
    const alto = (p: Cp, i: number, f: number) => q.H * p[2] * hs * f * (0.35 + 0.65 * c.extremos(i / (pts.length - 1)))
    const banda = (f0: number, f1_: number) => compactar(`M${linea(pts.map((p, i): P => [p[0], p[1] - alto(p, i, f0)]))}L${linea(pts.map((p, i): P => [p[0] + ((800 - p[0]) / 5200) * alto(p, i, f1_), p[1] - alto(p, i, f1_)]).reverse())}Z`)
    return [banda(-0.08, 0.5), banda(0.35, 0.95), banda(0.55, 1.75)] as const
  }
})

// ---------- Cabaña ----------

const Y0 = R(gy(CX))
const ANCHO = 156
const ALTO = 46
const tronco = (x0: number, x1: number, y: number, h: number) => {
  const q = h / 2
  return `M${f1(x0 + q)} ${f1(y)}L${f1(x1 - q)} ${f1(y)}Q${f1(x1 + q * 0.3)} ${f1(y)} ${f1(x1 + q * 0.3)} ${f1(y + q)}Q${f1(x1 + q * 0.3)} ${f1(y + h)} ${f1(x1 - q)} ${f1(y + h)}L${f1(x0 + q)} ${f1(y + h)}Q${f1(x0 - q * 0.3)} ${f1(y + h)} ${f1(x0 - q * 0.3)} ${f1(y + q)}Q${f1(x0 - q * 0.3)} ${f1(y)} ${f1(x0 + q)} ${f1(y)}Z`
}
const N_TRONCOS = 6
const H_TRONCO = ALTO / N_TRONCOS
const TRONCOS_CAB = Array.from({ length: N_TRONCOS }, (_, i) => {
  const y = -ALTO + i * H_TRONCO + al(0.25)
  const largo = i % 2 ? ANCHO / 2 + 1 : ANCHO / 2 + 7
  return tronco(-largo + al(1), largo + al(1), y + 0.4, H_TRONCO - 0.8)
}).join('')
const TESTAS = Array.from({ length: N_TRONCOS }, (_, i) => i)
  .filter(i => i % 2)
  .flatMap(i => [-1, 1].map(s => [s * (ANCHO / 2 + 3.2), -ALTO + (i + 0.5) * H_TRONCO] as P))
const ALERO = 15
const TECHO_Y = -ALTO - 2
const CUMBRE_Y = TECHO_Y - 30
// Tests: el farol junto a la puerta se enciende en verde si pasan o parpadea en rojo si fallan.
const FAROL = '<path d="M24.4 -36.5h1.6v4.5h-1.6ZM21.4 -35h3.6v1.1h-3.6ZM21.6 -34h.8v1.6h-.8ZM19.4 -30.4L22 -32.6L24.6 -30.4ZM19.2 -24h5.6v1.2h-5.6Z" fill="#140d09"/><path d="M20 -30.4h4v6.4h-4Z" fill="#0c1820"/><path d="M19.6 -30.4h.5v6.4h-.5ZM23.9 -30.4h.5v6.4h-.5Z" fill="#140d09"/><path d="M19.6 -30.6Q22 -33.4 24.4 -30.6Q22 -31.4 19.6 -30.6Z" fill="#dff1f2"/>'
const FAROL_TONO = { aprueba: '#7dffb0', reprueba: '#ff5a48' } as const
const CSS_FAROL = ['.ft{opacity:0;animation:ft 2.4s ease-in-out 1 both}@keyframes ft{0%{opacity:0}30%,55%{opacity:1}100%{opacity:0}}', '.ft{opacity:0;animation:ft 2.4s ease-in-out 1 both}@keyframes ft{0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}}']
const NIEVE_TECHO = (() => {
  const pts: P[] = []
  const xi = -ANCHO / 2 - ALERO - 3
  const xd = ANCHO / 2 + ALERO + 3
  for (let i = 0; i <= 14; i++) {
    const x = lerp(xd, xi, i / 14)
    pts.push([x, TECHO_Y + 2 + n(1.5, 4.5) + (i === 0 || i === 14 ? -3 : 0)])
  }
  const arriba: P[] = [[xi + 6, TECHO_Y - 8], [xi + 18, CUMBRE_Y - 2], [-40, CUMBRE_Y - 6], [10, CUMBRE_Y - 5], [60, CUMBRE_Y - 7], [xd - 18, CUMBRE_Y - 2], [xd - 6, TECHO_Y - 8]]
  return suavizar([...pts, ...arriba])
})()
const CARAMBANOS = Array.from({ length: 9 }, () => {
  const x = n(-ANCHO / 2 - 6, ANCHO / 2 + 6)
  const l = n(3, 11)
  const w = n(1, 1.8)
  return `M${f1(x - w)} ${TECHO_Y + 4}L${f1(x + w)} ${TECHO_Y + 4}L${f1(x + 0.2)} ${f1(TECHO_Y + 4 + l)}Z`
}).join('')
const DERIVA_CAB = (() => {
  const pts: P[] = []
  for (let i = 0; i <= 16; i++) {
    const x = lerp(-ANCHO / 2 - 26, ANCHO / 2 + 30, i / 16)
    const puerta = Math.abs(x - 38) < 16 ? 4 : 0
    pts.push([x, -5 + puerta + n(-1.5, 1.5) + 8 * (Math.abs(x) / (ANCHO / 2 + 30)) ** 3])
  }
  pts.push([ANCHO / 2 + 56, 8], [ANCHO / 2 + 30, 16], [-ANCHO / 2 - 30, 16], [-ANCHO / 2 - 52, 8])
  return suavizar(pts)
})()

// Huellas que salen de la puerta hacia el frente: pares alternados, cada vez más grandes y separados.
const HUELLAS = (() => {
  const a: P = [CX + 38, Y0 + 4]
  const b: P = [CX + 30, Y0 + 70]
  const c: P = [CX - 90, Y0 + 150]
  const d: P = [CX - 150, 1030]
  const cub = (t: number): P => [0, 1].map(i => (1 - t) ** 3 * a[i]! + 3 * (1 - t) ** 2 * t * b[i]! + 3 * (1 - t) * t * t * c[i]! + t ** 3 * d[i]!) as P
  const huellas: string[] = []
  const brillos: string[] = []
  const surco: P[] = []
  let t = 0.015
  let lado = 1
  while (t < 1) {
    const p = cub(t)
    const q = cub(t + 0.01)
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0])
    const sc = 0.45 + 2.1 * ((p[1] - Y0) / (1000 - Y0))
    const [ux, uy] = [Math.cos(ang), Math.sin(ang)]
    const off = lado * 2.4 * sc
    const cxh = p[0] - uy * off + al(0.6 * sc)
    const cyh = p[1] + ux * off * 0.45
    const L = 4.4 * sc
    const W = 1.9 * sc
    const giro = ang + al(0.18)
    const [gx, gy_] = [Math.cos(giro), Math.sin(giro) * 0.42]
    const pt = (u: number, v: number): P => [cxh + gx * u - gy_ * v * 2.2, cyh + gy_ * u + gx * v * 0.42]
    huellas.push(`M${xy1(pt(-L, 0))}Q${xy1(pt(-L, W))} ${xy1(pt(0, W))}Q${xy1(pt(L, W * 1.05))} ${xy1(pt(L, 0))}Q${xy1(pt(L, -W * 1.05))} ${xy1(pt(0, -W))}Q${xy1(pt(-L, -W))} ${xy1(pt(-L, 0))}Z`)
    brillos.push(`M${f1(cxh - 3.4 * sc)} ${f1(cyh - 1.2 * sc)}Q${f1(cxh)} ${f1(cyh - 3 * sc)} ${f1(cxh + 3.4 * sc)} ${f1(cyh - 1.2 * sc)}Q${f1(cxh)} ${f1(cyh - 1.9 * sc)} ${f1(cxh - 3.4 * sc)} ${f1(cyh - 1.2 * sc)}Z`)
    surco.push(p)
    lado = -lado
    t += (0.022 + 0.03 * t) * n(0.85, 1.15)
  }
  const ancho = (p: P) => 2 + 6.5 * ((p[1] - Y0) / (1000 - Y0))
  const surcoD = compactar(`M${linea(surco.map(p => [p[0] - ancho(p), p[1]]))}L${linea(surco.map((p): P => [p[0] + ancho(p), p[1]]).reverse())}Z`)
  return { huellas: compactar(huellas.join('')), brillos: compactar(brillos.join('')), surco: surcoD }
})()

// Pila de leña contra la pared: testas partidas de tamaño y tono irregular sobre un fondo oscuro, nieve asentada encima.
const LENA = (() => {
  const x0 = -ANCHO / 2 - 34
  const x1 = -ANCHO / 2 - 1
  const tope = (x: number) => -16 - 5 * clamp((x - x0) / (x1 - x0)) ** 0.6
  const tonos = ['', '', '']
  for (let y = -3; y > -19; y -= n(4.4, 5.4))
    for (let x = x0 + n(2, 4); x < x1 - 2; x += n(4.6, 6.2)) {
      if (y < tope(x) + 2.5) continue
      const r0 = n(2, 2.9)
      const corte = r() < 0.45 ? n(0, Math.PI * 2) : null
      const pts: P[] = Array.from({ length: 6 }, (_, k) => {
        const a = (k / 6) * Math.PI * 2
        const d = corte !== null && Math.cos(a - corte) > 0.4 ? 0.35 : n(0.82, 1.08)
        return [x + Math.cos(a) * r0 * d, y + Math.sin(a) * r0 * d * 0.92]
      })
      tonos[Math.floor(r() * 3)] += suavizar(pts)
    }
  const cuerpo = compactar(`M${x0 - 1} 0L${x0} ${R(tope(x0))}L${x1} ${R(tope(x1))}L${x1} 0Z`)
  const capa: P[] = []
  for (let k = 0; k <= 6; k++) {
    const x = lerp(x0 - 1.5, x1, k / 6)
    capa.push([x, tope(x) - n(2.2, 3.6)])
  }
  const nieve = suavizar([...capa, [x1, tope(x1) + 1.5], ...[0.75, 0.45, 0.15].map((t): P => { const x = lerp(x0, x1, t); return [x, tope(x) + n(0.8, 1.6)] }), [x0 - 2.5, tope(x0) + 2.5]])
  return `<path d="${cuerpo}" fill="#1a110b"/>${tonos.map((d, k) => `<path d="${compactar(d)}" fill="${['#9a7754', '#7f6045', '#b0906a'][k]}"/>`).join('')}<path d="${compactar(nieve)}" fill="url(#nt)"/>`
})()

// Columna de humo pegada a la chimenea: se ensancha al subir y se inclina con el viento.
const PENACHO = (() => {
  const eje = (t: number): P => [-42 * t ** 1.6 + 3 * Math.sin(t * 7), -126 * t]
  const ancho = (t: number) => 2.6 + 15 * t ** 1.2
  const ts = Array.from({ length: 9 }, (_, i) => i / 8)
  const izq = ts.map((t): P => [eje(t)[0] - ancho(t), eje(t)[1]])
  const der = ts.map((t): P => [eje(t)[0] + ancho(t) * 0.8, eje(t)[1] + 4 * t]).reverse()
  return suavizar([...izq, ...der])
})()
const HUMOS = [
  'M0 0C-2-12 5-24-1-38C-7-52-2-64-14-80C-24-92-26-104-40-118',
  'M1-2C5-14-1-26 4-40C9-54 0-66-8-80C-16-94-22-106-32-120',
  'M-1 0C-6-10 2-22-4-34C-10-46-6-60-18-72C-28-84-34-98-50-110',
]
const largoCubicas = (d: string) => {
  const v = d.match(/-?\d*\.?\d+/g)!.map(Number)
  let s = 0
  for (let i = 0; i + 7 < v.length; i += 6) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = v.slice(i, i + 8) as [number, number, number, number, number, number, number, number]
    const en = (t: number, a: number, b: number, c: number, e: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * e
    for (let k = 1; k <= 64; k++) s += Math.hypot(en(k / 64, x0, x1, x2, x3) - en((k - 1) / 64, x0, x1, x2, x3), en(k / 64, y0, y1, y2, y3) - en((k - 1) / 64, y0, y1, y2, y3))
  }
  return s
}
const TRAZO_HUMO = HUMOS.map(d => {
  const l = largoCubicas(d)
  return `${(0.275 * l).toFixed(2)} ${(0.725 * l * 1.05).toFixed(2)}`
})

// ---------- Indicador: placa de hielo ----------

const PLACA = suavizar([[8, 12], [40, 7], [92, 10], [146, 4], [200, 8], [242, 5], [252, 22], [249, 74], [254, 120], [249, 150], [186, 154], [120, 151], [58, 156], [6, 151], [3, 104], [0, 52]] as P[])
const BRILLO_PLACA = suavizar([[12, 14], [60, 9], [140, 7], [210, 10], [244, 9], [242, 16], [200, 16], [120, 14], [50, 17], [14, 22]] as P[])
const NIEVE_PLACA = suavizar([[-6, 14], [10, 2], [40, -3], [80, 0], [118, -5], [160, -1], [206, -4], [248, -1], [262, 10], [256, 16], [240, 12], [214, 14], [168, 11], [124, 13], [72, 11], [30, 14], [8, 19]] as P[])
const BURBUJAS = Array.from({ length: 22 }, () => `<circle cx="${f1(n(14, 240))}" cy="${f1(n(24, 140))}" r="${f1(n(0.4, 1.2))}"/>`).join('')
const GRIETAS = compactar(
  [
    [[196, 22], [212, 46], [206, 70], [226, 96]],
    [[30, 118], [52, 132], [48, 146]],
    [[150, 120], [172, 138]],
  ]
    .map(ps => {
      const pts = ps as P[]
      return `M${linea(pts)}L${linea(pts.map(([x, y]): P => [x + 1.4, y + 0.6]).reverse())}Z`
    })
    .join(''),
)
const DERIVA_PLACA = compactar(`M-160 270L-160 168${suavizar([[-100, 156], [-30, 148], [10, 141], [60, 145], [120, 139], [180, 144], [236, 140], [290, 147], [345, 162], [400, 186], [455, 218], [510, 246], [570, 270]] as P[]).replace(/^M[^Q]*/, '').replace(/Q[^Q]*Z$/, '')}L570 270Z`)

// ---------- Eventos de git ----------

// Corona: rayos que convergen en el cenit magnético, sobre la cabaña; los de abajo se ven más largos por perspectiva.
// El borde bajo (verde, brillante) queda sobre un círculo desplazado hacia abajo: el foco del degradado es el cenit.
const CORONA_C: P = [1296, 190]
const CORONA_R = 220
const CORONA_DY = 110
const CORONA = (() => {
  const { r: q } = azar(86)
  const u = (a: number, b: number) => lerp(a, b, q())
  const borde = (a: number) => {
    const uy = Math.cos(a)
    return CORONA_DY * uy + Math.sqrt((CORONA_DY * uy) ** 2 + CORONA_R ** 2 - CORONA_DY ** 2)
  }
  const p = (a: number, rr: number, o = 0): P => [Math.sin(a) * rr - Math.cos(a) * o, Math.cos(a) * rr + Math.sin(a) * o]
  const abanicos = ['', '', '']
  const rayos = ['', '']
  for (let a = u(0, 0.3); a < 2 * Math.PI; ) {
    const ancho = u(0.15, 0.5)
    const peso = 0.15 + 0.85 * ((1 + Math.cos(a + ancho / 2)) / 2) ** 1.5
    const nivel = q() < 0.15 ? -1 : clamp(Math.floor(peso * u(0.6, 3.4)), 0, 2)
    if (nivel >= 0) {
      const lote = u(0.72, 1)
      const r0 = u(30, 50)
      const nt = Math.ceil(ancho / 0.05)
      const ts = Array.from({ length: nt + 1 }, (_, k) => a + (ancho * k) / nt)
      abanicos[nivel] += `M${xy(p(a, r0))}L${linea(ts.map(t => p(t, borde(t) * lote * u(0.94, 1.04))))}L${xy(p(a + ancho, r0))}Z`
      for (let k = Math.round(ancho * 40); k > 0; k--) {
        const t = u(a, a + ancho)
        const L = borde(t) * lote * u(0.9, 1.05)
        const w = u(0.4, 1.4) * (0.4 + L / (CORONA_R + CORONA_DY))
        rayos[q() < 0.5 ? 0 : 1] += `M${xy(p(t, u(r0 * 0.6, r0)))}L${xy1(p(t, L, -w))}L${xy1(p(t, L, w))}Z`
      }
    }
    a += ancho + u(0.03, 0.25)
  }
  return { abanicos: abanicos.map(compactar), rayos: rayos.map(compactar) }
})()

// Arco quieto: banda lisa y ancha que cruza el cielo siguiendo la caída de las cortinas; más delgada hacia los extremos por la distancia.
const ARCO = (() => {
  const u = (x: number) => 1 - ((x - 800) / 900) ** 2
  const base = (x: number) => 540 - (240 * (x + 60)) / 1720 - 170 * u(x)
  const esp = (x: number) => 0.5 + 0.5 * u(x)
  const xs = Array.from({ length: 44 }, (_, i) => -60 + i * 40)
  const banda = (a: number, b: number) => compactar(`M${linea(xs.map((x): P => [x, base(x) - a * esp(x)]))}L${linea(xs.map((x): P => [x, base(x) - b * esp(x)]).reverse())}Z`)
  return { capas: [banda(-6, 10), banda(-8, 26), banda(-10, 50)], velo: banda(-4, 90) }
})()

// ---------- Escena ----------

const ESQUINA = esquina('ind', 214)
const K_ONDA = 3
const estadoC = (k: number, v: number) => {
  const q = CORT[k]!
  const base = Math.max(q.ini, 0)
  const p = clamp((v - base) / (1 - base))
  const vis = q.ini < 0 ? 1 : suave((v - q.ini) / (q.ful - q.ini))
  return { ap: vis * (q.bMin + (1 - q.bMin) * p ** 0.6), hs: q.hMin + (1 - q.hMin) * p ** 0.85 }
}
const reflejo = (v: number) => 0.15 + 0.85 * v ** 1.2
const brillo = (w: number) => 0.78 + 0.22 * w
const humoOpaco = (e: number) => clamp(e * 1.25) ** 0.8

// ---------- Clawd: parte leña junto a la cabaña ----------

const U = 3.2
const UA = 1.7
const CASA: P = [CX + 60, Y0 + 22]
const PILA: P = [CX - 56, Y0 + 12]
const CORTE: P = [CX + 12, Y0 + 26]
const TOCON: P = [CORTE[0] - 44, CORTE[1] + 2]
const D_TAREA = 14
const TAREA = recorrido('kt', [[0, ...CASA, -1], [0.04, ...CASA, -1], [0.15, ...PILA, -1], [0.2, ...PILA, 1], [0.255, ...CORTE, -1], [0.55, ...CORTE, -1], [0.605, ...PILA, -1], [0.66, ...PILA, 1], [0.8, ...CASA, 1], [0.86, ...CASA, -1], [1, ...CASA, -1]], D_TAREA)
const kf = (nombre: string, cuerpo: string) => `.${nombre}{animation:${nombre} ${D_TAREA}s linear infinite}@keyframes ${nombre}{${cuerpo}}`
const MITAD = (lado: number) => `0%,45.9%{opacity:0;transform:none}46%{opacity:1;transform:none;animation-timing-function:cubic-bezier(.4,0,.9,.5)}48.5%,53.9%{opacity:1;transform:translate(${lado * 7}px,6px) rotate(${lado * 84}deg)}54%,100%{opacity:0;transform:translate(${lado * 7}px,6px) rotate(${lado * 84}deg)}`
const CSS_TAREA =
  TAREA.css +
  kf('ktc', '0%,16%{opacity:0;transform:translate(-9px,7px)}18%,26.9%{opacity:1;transform:none}27%,52%{opacity:0;transform:translate(-9px,7px)}54%,61.9%{opacity:1;transform:none}62%,100%{opacity:0}') +
  kf('ktr', '0%,26.9%{opacity:0}27%,45.9%{opacity:1}46%,100%{opacity:0}') +
  kf('ktl', MITAD(-1)) +
  kf('ktd', MITAD(1)) +
  kf('kta', '0%,26.4%{opacity:1}26.5%,51.9%{opacity:0}52%,100%{opacity:1}') +
  kf('kth', '0%,26.4%{opacity:0}26.5%,51.9%{opacity:1}52%,100%{opacity:0}') +
  kf('kti', '0%,28%{transform:rotate(-40deg)}31%,37%,43%{transform:rotate(35deg);animation-timing-function:cubic-bezier(.6,0,1,.6)}34%,40%,46%{transform:rotate(-95deg);animation-timing-function:ease-out}50%,100%{transform:rotate(-40deg)}')
const ESTACIONES: P[] = [[1392, 664], [1300, 671], [1206, 666]]
const VOLTEADO = [false, false, true]
const SALIDA_X = 1690
// Ciclo del ayudante, en la ladera tras la cabaña: lanza su tronco a su montón, escarba la nieve a sus pies y desentierra otro.
const D_AYUDA = 7
const PASO = -3
const MONTON_X = -24
const GROSOR = 2 * UA
const FAENA = recorrido('kh', [[0, 0, 0, -1], [0.12, 0, 0, -1], [0.16, PASO, 0, -1], [0.28, PASO, 0, -1], [0.33, 0, 0, -1], [0.35, 0, 0, 0], [0.54, 0, 0, 0], [0.56, 0, 0, -1], [1, 0, 0, -1]], D_AYUDA)
const VUELO = (() => {
  const [dx, dy] = [(MONTON_X - PASO) / UA, (1 - 2.5 * GROSOR) / UA + 11]
  const fin = 18
  const alto = 7
  const arco = [0, 1, 2, 3, 4].map(j => {
    const u = j / 4
    return `${(12 + (fin - 12) * u).toFixed(1)}%{transform:translate(${(u * dx).toFixed(2)}px,${(u * dy - 4 * alto * u * (1 - u)).toFixed(2)}px) rotate(${(-360 * u).toFixed(0)}deg)}`
  }).join('')
  return `.kha{animation:kha ${D_AYUDA}s linear infinite}@keyframes kha{0%,11%{opacity:1;transform:none}${arco}${fin + 2}%{opacity:0;transform:translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px) rotate(-360deg)}${fin + 2.1}%,52%{opacity:0;transform:none}52.1%,100%{opacity:1;transform:none}}`
})()
const chispa = (cls: string, a: number[], d: string) =>
  `.${cls}{animation:${cls} ${D_AYUDA}s linear infinite}@keyframes ${cls}{0%,${a[0]! - 0.1}%{opacity:0;transform:none}${a.map((t, k) => `${t}%{opacity:.9;transform:none}${t + 3}%{opacity:0;transform:${d}}${t + 3.1}%${k + 1 < a.length ? `,${a[k + 1]! - 0.1}%` : ',100%'}{opacity:0;transform:none}`).join('')}}`
const CSS_AYUDA =
  FAENA.css +
  VUELO +
  `.khc{animation:khc ${D_AYUDA}s ease-in-out infinite}@keyframes khc{0%,8%{transform:none}10.5%{transform:scale(1.06,.88)}12.5%{transform:translateY(-1.5px) scale(.97,1.05)}16%,34%{transform:none}36%,40%,44%{transform:scale(1.04,.9)}38%,42%,46%{transform:none}47.5%{transform:scale(1.06,.88)}50.5%{transform:translateY(-1px) scale(.98,1.03)}53%,100%{transform:none}}` +
  `.khd{animation:khd ${D_AYUDA}s linear infinite}@keyframes khd{0%,45.9%{opacity:0;transform:translate(0,14px)}46%{opacity:1;transform:translate(0,14px)}48.5%{transform:translate(0,11.8px)}50.5%{transform:translate(0,5px)}52%{opacity:1;transform:none}52.1%,100%{opacity:0;transform:none}}` +
  chispa('khs', [36, 40, 44], 'translate(6px,-5px)') +
  chispa('khu', [38, 42], 'translate(-5px,-4.5px)')
const PALADA = (x: number, cls: string, fase: string) => `<g class="${cls}" ${fase} opacity="0"><ellipse cx="${x}" cy="10.4" rx="1.2" ry=".85" fill="#e6f4f6"/><ellipse cx="${x + 1.8}" cy="9.8" rx=".9" ry=".65" fill="#e6f4f6"/></g>`
// Montón propio de cada puesto; el tronco de arriba coincide con donde cae el que lanza el ayudante.
const MONTON_HTML = (() => {
  const log = (x: number, y: number) => `<use href="#kt" transform="translate(${f1(MONTON_X + x - 4.5 * UA)} ${f1(1 + y * GROSOR)})scale(${UA})"/>`
  const testa = (x: number, y: number) => `<ellipse cx="${f1(MONTON_X + x)}" cy="${f1(1 + y * GROSOR)}" rx=".8" ry="${f1(GROSOR / 2)}" fill="#b08a62"/>`
  return `<ellipse cx="${MONTON_X}" cy="1.2" rx="${f1(8.5 * UA)}" ry="1.8" fill="#06141c59"/>${log(-2.9 * UA, -2)}${testa(-8.4 * UA, -1.5)}${log(0.8 * UA, -1)}${testa(6.3 * UA, -0.5)}<path d="M${f1(MONTON_X + 2.4 * UA)} ${f1(1 - GROSOR)}c1-.5 3-.5 ${f1(3.9 * UA - 2.4 * UA)} 0Z" fill="#dff1f2"/>${log(0, -3)}`
})()
const HACHA = `<path d="M-.35 0h.7v-6.6h-.7z" fill="#7a5434"/><path d="M-.35-5.2h-2.3l-.5.8v1.5l.5.5h.6l.2-.9h1.5z" fill="#aeb8c2"/><path d="M-3.15-4.4v1.5l.5.5h.3v-2.8z" fill="#e6eef4"/>`
// Tocón con su rodaja, el hacha clavada mientras descansa y las dos mitades que caen al partirla.
const TOCON_HTML = (tarea: boolean) => {
  const rodaja = (x0: number, w: number, y: number) => `<path d="M${x0} ${y}v-8.2h${w}v8.2Z" fill="#a27c56"/><path d="M${x0} ${y - 8.2}h${w}v1.3h-${w}Z" fill="#d4b48a"/>`
  const mitad = (lado: number, cls: string) => `<g transform="translate(${lado * 2.6} -6.4)"><g class="${cls}" opacity="0">${rodaja(lado < 0 ? -2.6 : 0, 2.6, 0)}</g></g>`
  const hacha = `<g transform="translate(7 -18) rotate(211) scale(${U})"${tarea ? ' class="kta"' : ''}>${HACHA}</g>`
  return `<g transform="translate(${TOCON[0]} ${TOCON[1]})"><ellipse cy=".6" rx="13" ry="2.2" fill="#06141c73"/>${hacha}<path d="M-8.2.4L-7.4-6.4H7.4L8.2.4Z" fill="#3e2818"/><path d="M-7.4-6.4H7.4V-5H-7.4Z" fill="#b08a62"/><path d="M-9 .8C-6-1.6 6-1.6 9 .8C5 1.8-5 1.8-9 .8Z" fill="#dff1f2"/>${tarea ? `<g class="ktr" opacity="0">${rodaja(-5.2, 10.4, -6.4)}</g>${mitad(-1, 'ktl')}${mitad(1, 'ktd')}` : ''}</g>`
}


function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp" style="--x:${-6 - i * 5}px;animation-delay:${retrasoEvento(s, ahoraMs)(0.42 + i * 0.06)}" rx="${7 + i * 2}" ry="${4 + i}" fill="#e6f4f6"/></g>`).join('')
      return `<g class="kxr" ${retEv}>${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  const tarea = enTarea(s)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), CASA, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA)
    reglas.push(`.kt,.kto,.ktq,.ktm,.ktc,.ktr,.ktl,.ktd,.kta,.kth,.kti{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const hacha = `<g class="kth" opacity="0"><g transform="translate(1 5)"><g class="kti">${HACHA}</g></g></g>`
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g><g class="ktc"><use href="#kt" x="4" y="-2"/></g></g>${hacha}`
    principal = `<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const destino = TAREA.lugar(faseAlParar(s, D_TAREA))
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira: destino[0] < CASA[0] ? 1 : -1 })))}`, 'kv')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}" x="-1"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? `<g transform="translate(14 -6)"><path d="M0 0h7v3H3v1H2V3H0z" fill="#e9f6f6" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#2a4a56"/></g>` : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }

  const ayudantes = ESTACIONES.map((est, i) => {
    const fuera: P = [SALIDA_X, est[1]]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, est, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? paseo(`kas${i}`, est, fuera, s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    // El montón se funde al llegar el ayudante y al irse: [inicio, fin] del fundido en ms desde ayudantesMs.
    const [f0, f1_] = sale ? [i * 300, i * 300 + 1500] : [(i * 0.6 + (p?.dur ?? 0)) * 1000 - 1200, (i * 0.6 + (p?.dur ?? 0)) * 1000]
    const t = transcurrido(s.ayudantesMs, ahoraMs)
    const funde = (sale || entra) && t < f1_
    if (funde) reglas.push(`.khp${i}{animation:khp${i} ${Math.round(f1_)}ms linear -${Math.round(t)}ms 1 both}@keyframes khp${i}{0%,${((Math.max(0, f0) / f1_) * 100).toFixed(1)}%{opacity:${sale ? 1 : 0}}100%{opacity:${sale ? 0 : 1}}}`)
    const monton = `<g${funde ? ` class="khp${i}"` : ''} opacity="${sale ? 0 : 1}">${MONTON_HTML}</g>`
    const puesto = (dentro: string) => `<g transform="translate(${est[0]} ${est[1]})${VOLTEADO[i] ? 'scale(-1 1)' : ''}">${monton}${dentro}</g>`
    if (p?.vivo) {
      reglas.push(p.css)
      return puesto('') + figura(sale ? fuera : est, `${escala(UA, sombra())}${evento(escala(UA, sprite({ anda: p.restante, mira: sale ? 1 : -1, carga: entra })), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const fase = `style="animation-delay:${enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)}"`
    const cuerpo = `<g class="khq" ${fase}><use href="#k1"/></g><g class="khm" ${fase}><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g class="kho" ${fase} transform="translate(-1 0)"><use href="#ko"/></g><g class="kha" ${fase}><use href="#kt" x="4" y="-2"/></g><g clip-path="url(#khk)"><g class="khd" ${fase} opacity="0"><use href="#kt" x="4" y="-2"/></g></g>${PALADA(12, 'khs', fase)}${PALADA(4, 'khu', fase)}`
    return puesto(`<g class="kh" ${fase}>${escala(UA, sombra())}<g class="khc" ${fase}>${evento(escala(UA, cuerpo), true)}</g></g>`)
  })
  const porProfundidad = ayudantes.map((h, i) => [ESTACIONES[i]![1], h] as const).sort((a, b) => a[0] - b[0]).map(([, h]) => h).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)
  const recorte = s.ayudantes > 0 ? '<clipPath id="khk"><path d="M-30-40H40V11.8H-30Z"/></clipPath>' : ''

  return [`${recorte}${porProfundidad}`, `${principal}${TOCON_HTML(tarea)}`] as const
}

export function aurora(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const reloj = relojFase(s, ahoraMs)
  const fase = (...a: Parameters<typeof reloj>) => reloj(...a).replace(/(\.\d\d)\d\d/g, '$1')
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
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
    e.c === 0 ? `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase(5 + e.d / 2, 1, e.d)}"/>` : `<circle cx="${e.x}" cy="${e.y}" r="${e.r}" fill-opacity="${(0.25 + 0.4 * (e.r - 0.45)).toFixed(2)}"/>`,
  ).join('')

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`), pasoT('xt', `opacity:${brillo(w0).toFixed(3)}`))
  const bw = hayTrabajo ? 1 : brillo(w1)


  const velos: string[] = []
  const cortina = (k: number) => {
    const q = CORT[k]!
    const { ap, hs } = estadoC(k, c)
    const { ap: apA, hs: hsA } = estadoC(k, cA)
    if (Math.max(ap, apA) < 0.004) return ''
    const mueveAp = ap.toFixed(3) !== apA.toFixed(3)
    const mueveH = hs.toFixed(3) !== hsA.toFixed(3)
    if (mueveAp) reglas.push(muestraC(`cv${k}`, p => `opacity:${(estadoC(k, mezcla(cA, c, p)).ap * bw).toFixed(3)}`, 8))
    if (mueveH) reglas.push(muestraC(`ch${k}`, p => `transform:scaleY(${(estadoC(k, mezcla(cA, c, p)).hs / hs).toFixed(3)})`, 8))
    const velo = (h: number, a: number, cls: string) => {
      const [b0, b1] = VELOS[k]!(h)
      return `<g${cls} opacity="${(a * bw).toFixed(3)}"><path d="${b0}" fill="#2ef09a" fill-opacity=".26"/><path d="${b1}" fill="#9a5ae0" fill-opacity="${(0.07 + 0.12 * c).toFixed(3)}"/></g>`
    }
    if (mueveH || mueveAp) {
      reglas.push(pasoC(`va${k}`, 'opacity:1'), pasoC(`vb${k}`, 'opacity:0'))
      velos.push(`<g class="va${k}" opacity="0">${velo(hsA, apA, '')}</g><g class="vb${k}">${velo(hs, ap, '')}</g>`)
    } else velos.push(velo(hs, ap, ''))
    const pan = PANELES[k]!
    const nGr = Math.max(2, Math.round(pan.length / 6))
    const evento = (p: (typeof pan)[number], K: number, bins: string[]) => {
      if (ev === 'fugaz' && k === 0) return `<path class="fb" style="animation-delay:${retraso(0.05 + 1.15 * p.u)}" d="${p.banda(K, TOPE[0]! * q.H * K, 1)}" fill="url(#a${k}0)" filter="url(#bl)"/>`
      if (ev === 'cometa') return `<path class="fx" style="animation-delay:${retraso(0.15 + 0.9 * Math.abs(p.u - 0.5))}" d="${p.banda(K, TOPE[1]! * q.H * K, 1)}" fill="url(#a${k}1)" filter="url(#bl)"/>`
      if (ev === 'rayo' && bins[2]) return `<g class="rr" ${ret} transform="scale(1 1.3)" filter="url(#bl)"><path d="${bins[2]}" fill="url(#rj${k})"/></g>`
      return ''
    }
    const panel = (p: (typeof pan)[number]) => {
      const K = p.sp * hs
      const bins = p.bins(K)
      const dx = extras ? p.extra(K) : ''
      const extra = dx && !hayTrabajo ? `<path d="${dx}" fill="url(#a${k}x)"/>` : ''
      const extraFunde = dx && hayTrabajo ? `<path class="xe" opacity="${w1}" filter="url(#bl)" d="${dx}" fill="url(#a${k}x)"/>` : ''
      const hem = `<path d="${p.banda(K, 18 * p.sp, 0.5)}" fill="url(#hem)"/>`
      let contenido = `<g filter="url(#bl)">${hem}${bins.map((d, b) => (d ? `<path d="${d}" fill="url(#a${k}${b})"/>` : '')).join('')}${extra}</g>${extraFunde}${evento(p, K, bins)}`
      if (ev === 'cometa') contenido = `<g class="bk" style="animation-delay:${retraso(0.1 + 0.9 * Math.abs(p.u - 0.5))}">${contenido}</g>`
      if (mueveH) contenido = `<g class="ch${k}">${contenido}</g>`
      return `<g transform="${p.tr}${(p.sp * hs).toFixed(3)})" opacity="${p.op}">${contenido}</g>`
    }
    const grupos = Array.from({ length: nGr }, (_, g) => {
      const mios = pan.filter((_, i) => Math.floor((i * nGr) / pan.length) === g)
      const ox = mios.reduce((a, p) => a + p.x, 0) / mios.length
      const oy = mios.reduce((a, p) => a + p.y, 0) / mios.length
      return `<g transform="translate(${R(ox)} ${R(oy)})"><g class="on" style="${fase(q.D + g * 1.3, K_ONDA, g * 2.3 + k, 2)}"><g transform="translate(${-R(ox)} ${-R(oy)})">${mios.map(panel).join('')}</g></g></g>`
    }).join('')
    return `<g${mueveAp ? ` class="cv${k}"` : ''} opacity="${(ap * bw).toFixed(3)}">${grupos}</g>`
  }
  const cortinasHtml = CORT.map((_, k) => cortina(k)).join('')
  const capas = `<g filter="url(#bv)">${velos.join('')}</g>${cortinasHtml}`
  const aurora0 = hayTrabajo ? `<g class="xt" opacity="${brillo(w1).toFixed(3)}">${capas}</g>` : capas
  const aurora_ = ev === 'compacta' ? `<g class="cd" ${ret}>${aurora0}</g>` : aurora0
  const velo = (espera: boolean, calma: boolean) => (espera ? 0.3 : calma ? 0.55 : 1)
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (veloAhora !== veloAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xq', `opacity:${veloAntes}`))
  const cielo = veloAhora === 1 && veloAntes === 1 ? aurora_ : `<g class="xq" opacity="${veloAhora}">${aurora_}</g>`
  const fiesta = ev === 'cometa' || ev === 'envio'
  const [ayudantes, clawd] = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas) : ['', '']
  if (s.clawd && fiesta) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const rf = reflejo(c)
  const rfA = reflejo(cA)
  const mueveR = rf.toFixed(3) !== rfA.toFixed(3)
  if (mueveR) reglas.push(muestraC('xr', p => `opacity:${reflejo(mezcla(cA, c, p)).toFixed(3)}`, 8))
  const luzCresta = (i: number, a: number) => `<g${mueveR ? ' class="xr"' : ''} opacity="${rf.toFixed(3)}"><path d="${CRESTAS[i]}" fill="#7ff0c8" fill-opacity="${a}" filter="url(#bc)"/></g>`

  const luzA = E.toFixed(3) !== Ea.toFixed(3)
  if (luzA) reglas.push(pasoL('lz', `opacity:${Ea.toFixed(3)}`), muestraL('hm0', p => `opacity:${humoOpaco(mezcla(Ea, E, p)).toFixed(3)}`, 8))
  const lz = luzA ? ' class="lz"' : ''
  const enCab = (html: string) => `<g transform="translate(${CX} ${Y0})">${html}</g>`
  const cabana = enCab(`<path d="${compactar(`M${-ANCHO / 2} ${TECHO_Y}L${ANCHO / 2} ${TECHO_Y}L${ANCHO / 2} 0L${-ANCHO / 2} 0Z`)}" fill="#120a07"/>
<path d="${TRONCOS_CAB}" fill="url(#tr)"/><g fill="url(#testa)">${TESTAS.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="3.4"/>`).join('')}</g>
<g${lz} opacity="${E.toFixed(3)}"><path d="M${-ANCHO / 2} ${TECHO_Y}H${ANCHO / 2}V0H${-ANCHO / 2}Z" fill="url(#calW)"/></g>
<path d="M-52 -38H-12V-11H-52Z" fill="#24150d"/><path d="M-49 -35H-15V-14H-49Z" fill="#0c1820"/><g${lz} opacity="${E.toFixed(3)}"><g class="vl" style="${fase(2.8, 1, 0.4, 2)}"><path d="M-49 -35H-15V-14H-49Z" fill="url(#luz)"/></g></g><path d="M-33 -35H-31V-14H-33ZM-49 -25.5H-15V-23.5H-49Z" fill="#24150d"/>
<path d="M-54 -12C-44 -15 -22 -15 -10 -12C-12 -9 -52 -9 -54 -12Z" fill="#dff1f2"/>
${FAROL}<path d="M26 -40H52V0H26Z" fill="#1d110a"/><path d="M28.5 -37.5H49.5V0H28.5Z" fill="#3a2417"/><path d="M33.6 -37.5h1.2V0h-1.2ZM39.6 -37.5h1.2V0h-1.2ZM45 -37.5h1.2V0h-1.2Z" fill="#24160d"/><circle cx="46" cy="-18" r="1.3" fill="#a88452"/>
<path d="M${-ANCHO / 2} ${TECHO_Y}H${ANCHO / 2}V${TECHO_Y + 7}H${-ANCHO / 2}Z" fill="#000" fill-opacity=".45" filter="url(#bs)"/>
<path d="M${-ANCHO / 2 - ALERO} ${TECHO_Y}L${-ANCHO / 2 - ALERO + 4} ${TECHO_Y + 3}H${ANCHO / 2 + ALERO - 4}L${ANCHO / 2 + ALERO} ${TECHO_Y}Z" fill="#1c120c"/>
<path d="M${-ANCHO / 2 - ALERO + 2} ${TECHO_Y}L${-ANCHO / 2 + 2} ${CUMBRE_Y}H${ANCHO / 2 - 2}L${ANCHO / 2 + ALERO - 2} ${TECHO_Y}Z" fill="#2a1d18"/>
<path d="M44 ${CUMBRE_Y + 8}V${CUMBRE_Y - 26}H58V${CUMBRE_Y + 6}Z" fill="#3a3840"/><path d="M43 ${CUMBRE_Y - 26}H59V${CUMBRE_Y - 22}H43Z" fill="#26252b"/><path d="M53 ${CUMBRE_Y - 22}H58V${CUMBRE_Y + 6}L53 ${CUMBRE_Y + 7}Z" fill="#1d1c22"/><path d="M44 ${CUMBRE_Y - 15}H53V${CUMBRE_Y - 14}H44ZM44 ${CUMBRE_Y - 6}H53V${CUMBRE_Y - 5}H44Z" fill="#26252b"/>
<path d="${NIEVE_TECHO}" fill="url(#nt)"/><path d="${CARAMBANOS}" fill="#dff4f6" fill-opacity=".85"/>
<path d="M41 ${CUMBRE_Y - 25}C42 ${CUMBRE_Y - 32} 59 ${CUMBRE_Y - 32} 61 ${CUMBRE_Y - 25}C56 ${CUMBRE_Y - 23} 47 ${CUMBRE_Y - 22} 41 ${CUMBRE_Y - 25}Z" fill="#e8f6f6"/>
<path d="M38 ${CUMBRE_Y + 6}C44 ${CUMBRE_Y} 58 ${CUMBRE_Y} 64 ${CUMBRE_Y + 7}Z" fill="#d6eced"/>
${LENA}
<path d="${DERIVA_CAB}" fill="url(#dc)"/>`)
  const luzSuelo = enCab(`<g${lz} opacity="${E.toFixed(3)}"><g filter="url(#bw)"><path d="M-50 -2H-14L4 26C-14 34-62 34-76 26Z" fill="url(#par)"/><path d="M-90 4C-60 -6 10 -6 40 4C20 14-70 14-90 4Z" fill="#ffb862" fill-opacity=".16"/></g></g>`)
  const humo = enCab(`<g transform="translate(51 ${CUMBRE_Y - 30})"><g class="hm0" opacity="${humoOpaco(E).toFixed(3)}" filter="url(#bh)"><g class="pn" style="${fase(7, 1, 0, 2)}"><path d="${compactar(PENACHO)}" fill="url(#humP)"/></g>${HUMOS.map((d, i) => `<g class="hm" style="transform:translate(-2px,-8px);${fase([5.2, 6.4, 5.8][i]!, 1, i * 1.9)}"><path d="${d}" fill="none" stroke="url(#hum)" stroke-width="${[9, 7, 6][i]}" stroke-linecap="round" stroke-dasharray="${TRAZO_HUMO[i]}"/></g>`).join('')}</g></g>`)

  const tono = ev === 'aprueba' || ev === 'reprueba' ? FAROL_TONO[ev] : null
  if (tono) reglas.push(CSS_FAROL[ev === 'aprueba' ? 0 : 1]!)
  const destello = tono ? enCab(`<g class="ft" ${ret}><ellipse cx="20" cy="3" rx="34" ry="6" fill="url(#ftl)" opacity=".7"/><circle cx="22" cy="-27.2" r="30" fill="url(#ftl)"/><path d="M20 -30.4h4v6.4h-4Z" fill="${tono}"/></g>`) : ''

  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(22 -27.2)', 115, `<ellipse cy="30" rx="110" ry="13" fill="url(#leg)"/><path d="M-2-3.2h4v6.4h-4Z" fill="${AMBAR}"/><path d="M-.9-1.8h1.8v3.6h-1.8Z" fill="#fff0cc"/>`)

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const mueveCi = s.contexto !== null && antesC !== s.contexto
  const mueveLi = s.limite !== null && antesL !== s.limite
  const barra = (v: number | null) => Math.max(0.001, unidad(v, 0))
  const fila = (y: number, etiqueta: string, v: number | null, previo: number | null, antes: number | null, i: number, mueve: boolean, cruce: boolean, paso: typeof pasoL) => {
    const anima = mueve && barra(antes) !== barra(v)
    if (anima) reglas.push(paso(`bb${i}`, `transform:scaleX(${barra(antes).toFixed(3)})`))
    return `<text x="24" y="${y}" class="ie">${etiqueta}</text><text x="232" y="${y + 6}" class="iv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="232" y="${y + 6}" class="iv xo${i}" opacity="0">${pct(previo)}</text>` : ''}<path d="M27 ${y + 16}H229A3.5 3.5 0 0 1 229 ${y + 23}H27A3.5 3.5 0 0 1 27 ${y + 16}Z" fill="#041a22" fill-opacity=".75"/><path d="M27 ${y + 22}H229A3.5 3.5 0 0 1 229 ${y + 23}H27Z" fill="#9fe9df" fill-opacity=".22"/><g${anima ? ` class="bb${i}"` : ''} style="transform-origin:24px ${y + 19.5}px;transform:scaleX(${barra(v).toFixed(3)})"><path d="M27 ${y + 16.5}H229A3 3 0 0 1 229 ${y + 22.5}H27A3 3 0 0 1 27 ${y + 16.5}Z" fill="url(#barra)"/></g>`
  }
  const indicador = `<g class="ind"><path d="${PLACA}" fill="#020c12" fill-opacity=".4" transform="translate(3 6)" filter="url(#bs)"/><path d="${PLACA}" fill="url(#hielo)"/><g clip-path="url(#cpP)"><circle cx="70" cy="40" r="150" fill="url(#ihalo)"/><path d="${BRILLO_PLACA}" fill="#e9fffb" fill-opacity=".28" filter="url(#bs)"/><path d="${PLACA}" fill="none" stroke="#c9fff3" stroke-opacity=".18" stroke-width="5" filter="url(#bs)"/><g fill="#eafffb" fill-opacity=".22">${BURBUJAS}</g><path d="${GRIETAS}" fill="#e6fffa" fill-opacity=".2"/></g><path d="${DERIVA_PLACA}" fill="url(#dp)"/><path d="${NIEVE_PLACA}" fill="url(#nt)"/>${fila(42, etq.contexto, s.contexto, s.contextoTxt, antesC, 0, mueveCi, fundeC, pasoC)}${fila(98, etq.limite, s.limite, s.limiteTxt, antesL, 1, mueveLi, fundeL, pasoL)}</g>`

  const eventoCielo =
    ev === 'rayo'
      ? `<g class="rs" ${ret}><path d="${CORT.map((_, k) => (estadoC(k, c).ap > 0.05 ? VELOS[k]!(estadoC(k, c).hs)[2] : '')).join('')}" fill="#ff2a44" fill-opacity=".28" filter="url(#bR)"/></g>`
      : ev === 'envio'
        ? `<g transform="translate(${xy(CORONA_C)})"><g class="cr" ${ret}><g filter="url(#bCv)" fill="url(#co)">${CORONA.abanicos.map((d, i) => `<path d="${d}" fill-opacity="${[0.3, 0.55, 0.85][i]}"/>`).join('')}</g><g filter="url(#bC)" fill="url(#co)"><path d="${CORONA.rayos[0]}" fill-opacity=".35"/><path class="cp" ${ret} d="${CORONA.rayos[1]}" fill-opacity=".6"/></g></g></g>`
        : ev === 'compacta'
          ? `<g class="ac" ${ret}><g transform="translate(800 380)"><g class="aw" ${ret}><g transform="translate(-800 -380)" filter="url(#bA)"><path d="${ARCO.velo}" fill="url(#arH)" fill-opacity=".25"/></g></g></g><g filter="url(#bB)" fill="url(#arH)">${ARCO.capas.map((d, i) => `<path d="${d}" fill-opacity="${[0.4, 0.24, 0.14][i]}"/>`).join('')}</g></g>`
          : ''

  const binGrad = (b: number, stops: [number, string, number][]) =>
    `<linearGradient id="b${b}" gradientUnits="userSpaceOnUse" x1="0" y1="-1" x2="0" y2="0">${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${f1(a * (OP_BIN[b] ?? 1) * 100) / 100}"/>`).join('')}</linearGradient>`
  const gradCortinas = CORT.map((q, k) => [0, 1, 2].map(b => `<linearGradient id="a${k}${b}" href="#b${b}" gradientTransform="scale(1 ${R(TOPE[b]! * q.H)})"/>`).join('') + `<linearGradient id="a${k}x" href="#bx" gradientTransform="scale(1 ${R(q.H * 1.05)})"/><linearGradient id="rj${k}" href="#brj" gradientTransform="scale(1 ${R(q.H)})"/>`).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (fiesta ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="650" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#01050a"/><stop offset=".5" stop-color="#040e16"/><stop offset=".82" stop-color="#08202a"/><stop offset="1" stop-color="#0f3038"/></linearGradient>
${binGrad(0, [[0, '#2ee890', 0], [0.5, '#38f79a', 0.4], [0.84, '#6dffb0', 0.85], [0.95, '#c8ffe0', 1], [1, '#c8ffe2', 1]])}
${binGrad(1, [[0, '#7c6ce8', 0], [0.3, '#36c2b0', 0.2], [0.62, '#30f090', 0.58], [0.9, '#7affb8', 0.95], [0.97, '#dcffec', 1], [1, '#c8ffe2', 1]])}
${binGrad(2, [[0, '#d052e0', 0], [0.16, '#a05ae6', 0.28], [0.36, '#5a9ee0', 0.26], [0.58, '#2ef09a', 0.55], [0.88, '#70ffb4', 0.95], [0.96, '#e0fff0', 1], [1, '#c8ffe2', 1]])}
${binGrad(3, [[0, '#c890ff', 0], [0.25, '#9df5d8', 0.3], [0.7, '#aaffd6', 0.55], [1, '#eafff4', 0.75]]).replace('id="b3"', 'id="bx"')}
${binGrad(4, [[0, '#ff2a40', 0], [0.2, '#ff3a50', 0.55], [0.5, '#ff3048', 0.32], [0.72, '#ff3048', 0]]).replace('id="b4"', 'id="brj"')}
${gradCortinas}
${tono ? `<radialGradient id="ftl"><stop offset="0" stop-color="${tono}" stop-opacity=".8"/><stop offset=".22" stop-color="${tono}" stop-opacity=".25"/><stop offset="1" stop-color="${tono}" stop-opacity="0"/></radialGradient>` : ''}<linearGradient id="hem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6dffb4" stop-opacity="0"/><stop offset=".75" stop-color="#b4ffd6" stop-opacity=".55"/><stop offset="1" stop-color="#eafff4" stop-opacity=".85"/></linearGradient>
<linearGradient id="rsu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3a50" stop-opacity="0"/><stop offset=".35" stop-color="#ff3a50" stop-opacity=".1"/><stop offset="1" stop-color="#ff3a50" stop-opacity=".06"/></linearGradient>
<linearGradient id="su0" x1="0" y1="540" x2="0" y2="650" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#43707e"/><stop offset="1" stop-color="#21434f"/></linearGradient>
<linearGradient id="su1" x1="0" y1="680" x2="0" y2="790" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4f8193"/><stop offset="1" stop-color="#2a5263"/></linearGradient>
<linearGradient id="su2" x1="0" y1="740" x2="0" y2="980" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#76a7b9"/><stop offset=".3" stop-color="#5a8ca1"/><stop offset="1" stop-color="#2b5062"/></linearGradient>
<linearGradient id="su3" x1="0" y1="840" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6b9db1"/><stop offset=".4" stop-color="#47778d"/><stop offset="1" stop-color="#1d3b4b"/></linearGradient>
<linearGradient id="br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16394a" stop-opacity="0"/><stop offset="1" stop-color="#16394a" stop-opacity=".85"/></linearGradient>
<linearGradient id="rs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#173246" stop-opacity=".42"/><stop offset=".5" stop-color="#173246" stop-opacity=".22"/><stop offset="1" stop-color="#173246" stop-opacity="0"/></linearGradient>
<linearGradient id="st" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#132c3d" stop-opacity=".55"/><stop offset=".6" stop-color="#132c3d" stop-opacity=".28"/><stop offset="1" stop-color="#132c3d" stop-opacity="0"/></linearGradient>
<linearGradient id="tr" x1="0" y1="0" x2="0" y2="${H_TRONCO.toFixed(2)}" gradientUnits="userSpaceOnUse" spreadMethod="repeat"><stop offset="0" stop-color="#6b4c38"/><stop offset=".35" stop-color="#4f3628"/><stop offset="1" stop-color="#26170f"/></linearGradient>
<radialGradient id="testa" cx=".45" cy=".4"><stop offset="0" stop-color="#9c7a58"/><stop offset=".6" stop-color="#7a5a3e"/><stop offset="1" stop-color="#3d2a1c"/></radialGradient>
<radialGradient id="calW" cx="${(17 / ANCHO).toFixed(3)}" cy=".5" r=".5"><stop offset="0" stop-color="#ffb35c" stop-opacity=".32"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
<linearGradient id="dc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7aabbd"/><stop offset=".45" stop-color="#70a1b4"/><stop offset="1" stop-color="#6898ac" stop-opacity="0"/></linearGradient>
<linearGradient id="nvA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eefaf8"/><stop offset=".5" stop-color="#c7e3e6"/><stop offset="1" stop-color="#8db6c4"/></linearGradient>
<linearGradient id="nt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fdfb"/><stop offset=".55" stop-color="#d6ecee"/><stop offset="1" stop-color="#9fc4cf"/></linearGradient>
<linearGradient id="luz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7ae"/><stop offset="1" stop-color="#ffa646"/></linearGradient>
<linearGradient id="par" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffbf66" stop-opacity=".75"/><stop offset="1" stop-color="#ffbf66" stop-opacity="0"/></linearGradient>
<linearGradient id="humP" x1="0" y1="0" x2="0" y2="-126" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c8d8e0" stop-opacity=".55"/><stop offset=".45" stop-color="#b8ccd6" stop-opacity=".25"/><stop offset="1" stop-color="#b8ccd6" stop-opacity="0"/></linearGradient>
<linearGradient id="hum" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b8ccd6" stop-opacity="0"/><stop offset=".2" stop-color="#c4d6de" stop-opacity=".8"/><stop offset=".75" stop-color="#b8ccd6" stop-opacity=".3"/><stop offset="1" stop-color="#b8ccd6" stop-opacity="0"/></linearGradient>
<linearGradient id="hielo" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#4f9eae" stop-opacity=".9"/><stop offset=".5" stop-color="#1c5668" stop-opacity=".93"/><stop offset="1" stop-color="#0b2f3d" stop-opacity=".96"/></linearGradient>
<radialGradient id="ihalo"><stop offset="0" stop-color="#6ff0c4" stop-opacity=".22"/><stop offset="1" stop-color="#6ff0c4" stop-opacity="0"/></radialGradient>
<linearGradient id="barra" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#36cfa0"/><stop offset="1" stop-color="#a6ffe0"/></linearGradient>
<linearGradient id="dp" x1="0" y1="140" x2="0" y2="270" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6496aa"/><stop offset="1" stop-color="#2c4e60"/></linearGradient>
<clipPath id="cpP"><path d="${PLACA}"/></clipPath>
<filter id="bl" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="2 3.5"/></filter>
<filter id="bv" filterUnits="userSpaceOnUse" x="-100" y="-60" width="1800" height="720"><feGaussianBlur stdDeviation="22"/></filter>
<filter id="bR" filterUnits="userSpaceOnUse" x="-100" y="-300" width="1800" height="1000"><feGaussianBlur stdDeviation="34"/></filter>
<filter id="bc" filterUnits="userSpaceOnUse" x="-60" y="480" width="1720" height="420"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="bs" x="-.2" y="-.5" width="1.4" height="2"><feGaussianBlur stdDeviation="2.4"/></filter>
<filter id="bw" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="bh" x="-1" y="-.3" width="3" height="1.6"><feGaussianBlur stdDeviation="3"/></filter>
<radialGradient id="co" gradientUnits="userSpaceOnUse" cx="0" cy="${CORONA_DY}" r="${CORONA_R}" fx="0" fy="0"><stop offset=".16" stop-color="#c8a8ff" stop-opacity="0"/><stop offset=".3" stop-color="#b08cff" stop-opacity=".35"/><stop offset=".52" stop-color="#6fa8e8" stop-opacity=".4"/><stop offset=".7" stop-color="#3ff0a8" stop-opacity=".8"/><stop offset=".85" stop-color="#6dffb6" stop-opacity="1"/><stop offset=".93" stop-color="#a8ffd2" stop-opacity=".35"/><stop offset="1" stop-color="#c4ffe0" stop-opacity="0"/></radialGradient>
<linearGradient id="arH" gradientUnits="userSpaceOnUse" x1="-60" x2="1660" y1="0" y2="0">${[0, 0.35, 0.7, 0.55, 0.95, 0.75, 1, 0.8, 0.9, 0.45, 0].map((o, i) => `<stop offset="${i / 10}" stop-color="${i % 3 ? '#5cffb0' : '#a6ffd4'}" stop-opacity="${o}"/>`).join('')}</linearGradient>
<filter id="bC" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="1"/></filter>
<filter id="bCv" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="bA" filterUnits="userSpaceOnUse" x="-100" y="0" width="1800" height="700"><feGaussianBlur stdDeviation="10"/></filter>
<filter id="bB" filterUnits="userSpaceOnUse" x="-100" y="140" width="1800" height="500"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="bg" filterUnits="userSpaceOnUse" x="-60" y="560" width="1720" height="520"><feGaussianBlur stdDeviation="2.4"/></filter>
</defs><style>
.e{animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:.95}}
.on{animation-name:on;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes on{from{transform:skewX(-2.6deg) translateX(-3px);opacity:1}to{transform:skewX(2.6deg) translateX(3px);opacity:.8}}
.pn{transform-origin:0 0;animation-name:pn;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pn{from{transform:skewX(-6deg) scaleY(.94)}to{transform:skewX(4deg) scaleY(1.04)}}
.vl{animation-name:vl;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes vl{from{opacity:.86}to{opacity:1}}
.hm{animation-name:hm;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes hm{0%{opacity:0;transform:translate(0,0)}25%{opacity:1}70%{opacity:.7}100%{opacity:0;transform:translate(-12px,-64px)}}
.fb{opacity:0;animation:fb 1.6s ease-in-out 1 both}@keyframes fb{0%{opacity:0}35%{opacity:.9}100%{opacity:0}}
.fx{opacity:0;animation:fx 2.2s ease-out 1 both}@keyframes fx{0%{opacity:0}18%{opacity:1}100%{opacity:0}}
.bk{animation:bk 2.4s cubic-bezier(.3,.6,.3,1) 1 both}@keyframes bk{0%{transform:scaleY(1)}22%{transform:scaleY(1.5)}55%{transform:scaleY(1.22)}100%{transform:scaleY(1)}}
.rr,.rs{opacity:0;animation:rr 2.6s linear 1 both}@keyframes rr{0%{opacity:0}10%{opacity:1}24%{opacity:.55}36%{opacity:1}62%{opacity:.6}100%{opacity:0}}
.cr{opacity:0;animation:cr 3s 1 both}@keyframes cr{0%{opacity:0;transform:scale(.62);animation-timing-function:cubic-bezier(.1,.7,.3,1)}13%{opacity:1}45%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.05)}}
.cp{animation:cp 3s ease-in-out 1 both}@keyframes cp{0%,12%{opacity:1}24%{opacity:.45}36%{opacity:1}52%{opacity:.5}66%{opacity:.9}100%{opacity:.4}}
.cd{animation:cd 3s ease-in-out 1 both}@keyframes cd{0%{opacity:1}30%{opacity:.3}62%{opacity:.35}100%{opacity:1}}
.ac{opacity:0;animation:ac 3s ease-in-out 1 both}@keyframes ac{0%{opacity:0}28%{opacity:1}52%{opacity:1}100%{opacity:0}}
.aw{animation:aw 3s cubic-bezier(.3,.6,.3,1) 1 both}@keyframes aw{0%{opacity:.4;transform:scaleY(2.4)}22%{opacity:1}62%{opacity:.6;transform:scaleY(1)}100%{opacity:.3;transform:scaleY(.92)}}
.ie{font:600 11px 'Segoe UI',system-ui,sans-serif;letter-spacing:2.2px;fill:#c6f1e9}.iv{font:700 26px 'Segoe UI',system-ui,sans-serif;fill:#f2fffc;text-anchor:end;paint-order:stroke;stroke:#062630;stroke-width:3px;stroke-linejoin:round}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/><g fill="#fff">${estrellas}</g>
${cielo}${eventoCielo}
<path d="${SUELOS[0]}" fill="url(#su0)"/><path d="${RELIEVES[3]}" fill="url(#rs)" filter="url(#bg)"/>${luzCresta(0, 0.32)}<path d="${BOSQUE_LEJ}" fill="#0b1e26"/><rect y="590" width="1600" height="140" fill="url(#br)"/>
<g fill="#06151d">${ARBOLES[0]}</g>
<path d="${SUELOS[1]}" fill="url(#su1)"/>${luzCresta(1, 0.24)}<g filter="url(#bg)"><path d="${RELIEVES[0]}" fill="url(#rs)"/><path d="${SOMBRAS_MED}" fill="url(#st)"/></g><rect y="690" width="1600" height="110" fill="url(#br)" opacity=".5"/>
<g fill="#04121a">${ARBOLES[1]}</g>
<path d="${SUELOS[2]}" fill="url(#su2)"/>${luzCresta(2, 0.2)}<g filter="url(#bg)"><path d="${RELIEVES[1]}" fill="url(#rs)"/><path d="${SOMBRAS_CER}" fill="url(#st)"/></g>
<g filter="url(#bg)"><path d="${HUELLAS.surco}" fill="#173447" fill-opacity=".22"/></g><path d="${HUELLAS.huellas}" fill="#1a3a4d" fill-opacity=".55"/><path d="${HUELLAS.brillos}" fill="#e2f6f6" fill-opacity=".35"/>
${ayudantes}${luzSuelo}${cabana}${destello}${llamada && enCab(llamada)}${humo}${clawd}
<g fill="#04121a">${ARBOLES[2]}</g>
<path d="${SUELOS[3]}" fill="url(#su3)"/><g filter="url(#bg)"><path d="${RELIEVES[2]}" fill="url(#rs)"/><path d="${SOMBRAS_DEL}" fill="url(#st)"/></g><g fill="#04121a">${ARBOLES[3]}</g>
${ev === 'rayo' ? `<rect class="rs" ${ret} y="520" width="1600" height="480" fill="url(#rsu)"/>` : ''}
${indicador}
</svg>`
}
