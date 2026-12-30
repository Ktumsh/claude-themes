import { cuadrilla, CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, type Tarea } from './clawd.ts'
import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, type Estado } from './comun.ts'

import { BAJA, CABANA, CASETA, CERRO, FRENTE, LAGO, LEJANO, MEDIO, MUNECO as MUNECO_D, PATIO, PIEDRAS } from './aurora-relieve.ts'

const { r, n } = azar(2135913256)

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

// Pasa un path absoluto (M L Q T Z) a comandos relativos para ahorrar caracteres.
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
  for (const [, cmd, args] of d.matchAll(/([MLQTZ])([^MLQTZ]*)/g)) {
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
      if (cmd === 'L' && num(v[k]! - cx) === '0' && num(v[k + 1]! - cy) === '0') continue
      if ((cmd === 'L' || (cmd === 'M' && k)) && (num(v[k]! - cx) === '0' || num(v[k + 1]! - cy) === '0')) {
        const eje = num(v[k]! - cx) === '0' ? 'v' : 'h'
        if (previo !== eje) out += eje
        emitir(num(eje === 'v' ? v[k + 1]! - cy : v[k]! - cx), previo !== eje)
        previo = eje
        cx = v[k]!
        cy = v[k + 1]!
        continue
      }
      const letra = cmd === 'M' && k === 0 ? (out === '' ? 'M' : 'm') : cmd === 'L' || cmd === 'M' ? 'l' : cmd!.toLowerCase()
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

// Curva cerrada por los puntos medios: con T cada control es el reflejo del anterior y no se escribe.
function redonda(pts: P[], red: (v: number) => number) {
  const cota = ([x, y]: P): P => [red(x), red(y)]
  const n = pts.length
  let c = cota(pts[0]!)
  let d = ''
  for (let i = 0; i < n; i++) {
    const sig = pts[(i + 1) % n]!
    const m = cota([(c[0] + sig[0]) / 2, (c[1] + sig[1]) / 2])
    d += i ? `T${xy1(m)}` : `Q${xy1(c)} ${xy1(m)}`
    c = [2 * m[0] - c[0], 2 * m[1] - c[1]]
    if (i === n - 1) d = `M${xy1(m)}${d}Z`
  }
  return d
}
const suavizar = (pts: P[]) => redonda(pts, f1)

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
const gm = terreno(714, [[2.4, 113, 2], [1.4, 43, 0]], [[110, 300, 30], [560, 320, 12], [960, 280, 16], [1450, 300, 26]])
const gy = terreno(784, [[2, 89, 3], [1.2, 35, 1]], [[90, 330, 34], [700, 400, 12], [CX, 300, 18], [1560, 230, 30]])
const gd = terreno(918, [[2.5, 120, 0.5], [1.6, 47, 2]], [[250, 440, 74], [1520, 330, 60]])

// Curva abierta por los puntos medios, con T como en `redonda`.
function curva(pts: P[]) {
  const cota = ([x, y]: P): P => [R(x), f1(y)]
  let c = cota(pts[1]!)
  let d = `M${xy1(cota(pts[0]!))}L${xy1([(pts[0]![0] + c[0]) / 2, (pts[0]![1] + c[1]) / 2])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const sig = pts[i + 1]!
    const m: P = [f1((c[0] + sig[0]) / 2), f1((c[1] + sig[1]) / 2)]
    d += i > 1 ? `T${xy1(m)}` : `Q${xy1(c)} ${xy1(m)}`
    c = [2 * m[0] - c[0], 2 * m[1] - c[1]]
  }
  return `${d}L${xy1(cota(pts[pts.length - 1]!))}`
}
// Quita los puntos que no se apartan del trazo.
function podar(pts: P[], eps: number): P[] {
  const [a, b] = [pts[0]!, pts[pts.length - 1]!]
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  let [k, lejos] = [0, eps]
  pts.forEach((p, i) => {
    const d = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / largo
    if (d > lejos) [k, lejos] = [i, d]
  })
  return k ? [...podar(pts.slice(0, k + 1), eps).slice(0, -1), ...podar(pts.slice(k), eps)] : [a, b]
}
const muestras = (g: G, paso = 20) => {
  const pts: P[] = []
  for (let x = -40; x <= 1640; x += paso) pts.push([x, g(x)])
  return pts
}
const SUELOS = [gm, gy, gd].map(g => compactar(`${curva(muestras(g, 60))}L1640 1130L-40 1130Z`))

// Ladera nevada donde se apoya el bosque del otro lado del lago.
const LADERA = suavizar([[-60, 690], [180, 696], [330, 694], [470, 697], [600, 695], [730, 698], [850, 695], [980, 697], [1120, 693], [1300, 696], [1660, 690], [1660, 740], [-60, 740]])
const BRUMA = suavizar([[-60, 668], [150, 640], [330, 652], [520, 662], [700, 648], [880, 658], [1080, 640], [1270, 650], [1450, 636], [1660, 652], [1660, 700], [1300, 692], [900, 704], [500, 696], [-60, 706]] as P[])

// ---------- Árboles ----------
// Abetos de taiga: columnas angostas, ramas cortas vencidas por la nieve helada y agujas que asoman debajo.

const ALTO_ABETO = 480
// Se guardan a escala 0,7: menos cifras por punto, sin que el redondeo se note.
const ESC_ABETO = 0.7
const xyA = (p: P) => `${R(p[0] * ESC_ABETO)} ${R(p[1] * ESC_ABETO)}`
const bez = (a: P, c: P, b: P, u: number): P => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]]
const loma = (pts: P[]) => redonda(pts.map(([x, y]): P => [x * ESC_ABETO, y * ESC_ABETO]), R)
// dobla: cuánto se inclina la punta por el peso; junta: agranda y espacia las ramas en los árboles chicos.
function abeto(semilla: number, W: number, dobla: number, junta = 1) {
  const { r } = azar(semilla)
  const al = (a: number) => (r() * 2 - 1) * a
  const H = ALTO_ABETO
  const eje = (t: number) => dobla * (1 - t) ** 3
  const medio = (t: number) => (W / 2) * (0.1 + 0.9 * clamp(t / 0.8) ** 0.72) * (t > 0.86 ? 1 - (t - 0.86) * 0.7 : 1)
  let hojas = ''
  let luz = ''
  const e0 = eje(0)
  let manto = loma([[e0 - 1, -4], [e0 + 3, 1], [eje(0.03) + 5, 15], [eje(0.05) + 3, 26], [eje(0.05) - 4, 25], [eje(0.03) - 5, 13], [e0 - 3, 0]])
  const borde: Record<number, P[]> = { [-1]: [], [1]: [] }
  const rama = (a: P, c: P, b: P, grosor: number, cuelga: number, lado: number) => {
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1])
    const N = Math.max(3, R(largo / 8.4 / junta))
    let d = `M${xyA(a)}Q${xyA(c)} ${xyA(b)}L${xyA([b[0] + lado * cuelga * 0.12, Math.min(H, b[1] + cuelga * 0.55)])}`
    for (let i = N; i > 0; i--) {
      const u = (i - 0.5 + (r() - 0.5) * 0.6) / N
      const l = cuelga * (0.45 + 0.55 * Math.sin(Math.PI * clamp(u * 0.9 + 0.1))) * (0.55 + r() * 0.8)
      const p = bez(a, c, b, u)
      d += `L${xyA([p[0] + (lado ? lado * 0.18 : (u - 0.5) * 0.6) * l, Math.min(H + 2, p[1] + l)])}`
      if (i === 1) break
      const q = bez(a, c, b, (i - 1) / N)
      d += `L${xyA([q[0], q[1] + cuelga * (0.12 + r() * 0.25)])}`
    }
    hojas += d + 'Z'
    const k = largo < 22 ? 3 : 4
    const cima = Array.from({ length: k + 1 }, (_, i): P => {
      const u = 0.04 + (0.96 * i) / k
      const p = bez(a, c, b, u)
      const g = grosor * (lado ? 0.45 + 0.75 * Math.sin(Math.PI * (0.12 + 0.72 * u)) : 0.35 + 0.8 * Math.sin(Math.PI * (0.1 + 0.8 * u))) * (0.62 + r() * 0.72)
      return [p[0] + (lado ? lado * 0.5 * g : (u - 0.5) * g * 0.5), p[1] - g * 0.85]
    })
    const bajo = [0.8, 0.5, 0.2].map((u): P => {
      const p = bez(a, c, b, u)
      return [p[0], p[1] + grosor * (0.02 + r() * 0.3)]
    })
    manto += loma([...cima, [b[0] + lado * grosor * 0.35, b[1] + grosor * (0.28 + r() * 0.3)], ...bajo])
    if (largo < (lado < 0 ? 24 : 9) * junta) return
    const lomo = lado < 0 ? cima.slice(0, 3) : cima.slice(lado ? 1 : k >> 1)
    luz += loma([...lomo, ...[...lomo].reverse().map((p, i): P => [p[0] - (lado > 0 ? grosor * 0.34 : 0) * (i ? 1 : 0.4), p[1] + grosor * (0.3 + r() * 0.24) * (i ? 1 : 0.5)])])
  }
  for (let y = H * 0.03, k = 0, ultimo = false; !ultimo; k++) {
    if (y > H * 0.84) [y, ultimo] = [H * 0.89, true]
    const t = y / H
    const w = medio(t)
    const paso = clamp(w * 0.84, H * 0.036, H * 0.088) * (0.72 + r() * 0.56) * junta
    const x0 = eje(t)
    const g = clamp(paso * 0.46, 4.5, 16 * junta)
    for (const s of r() < 0.5 ? [-1, 1] : [1, -1]) {
      const L = w * (r() < 0.2 && !ultimo ? 0.6 + r() * 0.12 : 0.84 + r() * 0.36)
      const y0 = y + al(paso * 0.32)
      const cae = Math.min(L * (0.62 + 0.3 * t + al(0.2)), H - y0 - 2)
      rama([x0 + s * L * 0.08, y0], [x0 + s * L * (0.62 + al(0.08)), y0 + cae * 0.16], [x0 + s * L, y0 + cae], g * (0.8 + r() * 0.45), clamp(L * 0.42, 4, 24), s)
      borde[s]!.push([x0 + s * L * 0.3, y0 + paso * 0.3], [x0 + s * L * (0.55 + r() * 0.16), Math.min(H - 8, y0 + cae * 0.7 + paso * 0.4)])
    }
    const frentes = w < 11 ? 0 : w < 24 || junta > 1 ? 1 : k % 2 || ultimo ? 2 : 1
    for (let j = 0; j < frentes; j++) {
      const x = frentes === 1 ? al(w * 0.24) : (j ? 1 : -1) * w * (0.36 + al(0.08))
      const m = w * (frentes === 1 ? 0.46 : 0.36) * (0.8 + r() * 0.4)
      const y1 = Math.min(y + paso * (0.35 + r() * 0.5) + w * 0.2, H - m * 0.7)
      const giro = (x / w) * 0.7
      rama([x0 + x - m, y1 + m * (0.55 - giro)], [x0 + x + al(m * 0.25), y1 - m * 0.5], [x0 + x + m, y1 + m * (0.55 + giro)], g * (0.75 + r() * 0.4), clamp(m * 0.8, 5, 22), 0)
    }
    y += paso
  }
  // Nieve amontonada contra el pie: tapa las ramas bajas y se funde con el terreno.
  const f = W * 0.5
  const pie = loma([[-f * 1.7, H + 12], [-f * 1.12, H + 3], [-f * 0.72, H - 9 - r() * 5], [-f * 0.3, H - 5], [f * 0.12, H - 12 - r() * 6], [f * 0.6, H - 5 - r() * 5], [f * 1.05, H + 2], [f * 1.65, H + 11], [f * 0.9, H + 30], [-f * 0.9, H + 30]])
  const nucleo = `M${[[e0, 4], ...borde[1]!, [W * 0.24, H - 4], [-W * 0.24, H - 4], ...borde[-1]!.reverse()].map(p => xyA(p as P)).join('L')}Z`
  return [nucleo, manto, luz, hojas, pie].map(compactar)
}
const ABETOS = [abeto(11, 132, 0), abeto(29, 122, 10), abeto(17, 150, 4, 1.7)]

type Pino = { x: number; y: number; h: number; m: number; s: number }
// La aurora cuelga sobre el claro: cada árbol recibe la luz por el lado que mira al centro.
const plantar = (g: G, lista: [number, number, number, number, number?][]): Pino[] =>
  lista.map(([x, dy, h, m, s]) => ({ x, y: g(x) + dy, h, m, s: s ?? (x < 800 ? 1 : -1) })).sort((a, b) => a.y - b.y)
const MEDIOS = plantar(gm, [[446, 8, 118, 2], [476, 14, 82, 2, -1], [548, 10, 70, 2], [572, 16, 112, 2], [604, 20, 64, 2, -1], [1012, 14, 92, 2], [1040, 18, 134, 2], [1206, 30, 190, 1], [1236, 24, 120, 2], [1398, 28, 214, 0], [1432, 22, 150, 2, 1], [1466, 26, 196, 1]])
const JUNTO_CAB = plantar(gy, [[1096, 12, 236, 1, 1], [1142, 18, 158, 2], [1058, 20, 112, 2, 1]])
const CERCANOS = plantar(gy, [[98, 36, 440, 0], [28, 40, 300, 1], [166, 46, 336, 1], [226, 42, 214, 1, -1], [346, 46, 312, 1], [392, 58, 196, 2], [304, 56, 150, 2], [448, 66, 92, 2, -1]])
const DELANTE = plantar(gd, [[1562, 34, 476, 0], [1496, 18, 316, 1], [1612, 8, 380, 0], [1466, 34, 132, 2]])
const DEFS_ABETOS = ABETOS.map((a, i) => {
  const capas = a.map((d, j) => `<g fill="${['#06131a', 'url(#mtC)', 'url(#lzC)', 'url(#hjC)', 'url(#pie)'][j]}"><path${j === 2 && !i ? ' id="l0"' : ''} d="${d}"/></g>`)
  return `<g id="t${i}">${i ? capas.join('') : `<g id="n0">${capas.slice(0, 3).join('')}</g><g id="h0">${capas.slice(3).join('')}</g>`}</g>`
}).join('')
const puesto = ({ x, y, h, s }: Pino) => {
  const e = h / ALTO_ABETO / ESC_ABETO
  return `transform="matrix(${+(e * s).toFixed(3)} 0 0 ${+e.toFixed(3)} ${R(x)} ${R(y - h)})"`
}
// Los dos más altos (modelo 0) llevan entre la nieve y las agujas el verde de la aurora, que crece con el contexto.
const pinos = (ps: Pino[], tinte: string) => ps.map(p => {
  const usa = (id: string) => `<use href="#${id}" ${puesto(p)}/>`
  return tinte && p.h > 400 ? `${usa('n0')}<g${tinte}>${usa('l0')}</g>${usa('h0')}` : usa(`t${p.m}`)
}).join('')

// ---------- Cielo ----------

const { r: rc, n: nc } = azar(1627607459)
const ESTRELLAS = Array.from({ length: 96 }, (_, i) => ({ x: R(nc(0, 1600)), y: R(nc(4, 600) * (0.3 + 0.7 * rc())), r: f1(nc(0.45, 1.5)), c: i % 14, d: f1(nc(0, 9)) }))

// Las que no titilan van en tres trazos de puntos, uno por tamaño.
const QUIETAS = [0.7, 1.05, 1.5].map((tope, i, a) => `<path d="${compactar(ESTRELLAS.filter(e => e.c && e.r <= tope && e.r > (a[i - 1] ?? 0)).map(e => `M${e.x} ${e.y}Z`).join(''))}" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="${[1.2, 1.8, 2.6][i]}" stroke-opacity="${[0.3, 0.42, 0.6][i]}"/>`).join('')

// ---------- Aurora ----------
// Cada cortina es una cinta que cuelga a altura constante: su base sube en el cielo cuando se acerca (s mayor) y se dobla en pliegues.
// Los rayos se reparten por longitud física, así que se apiñan solos donde la cinta se ve de canto.

type Cortina = { pts: Cp[]; H: number; esp: number; ini: number; ful: number; hMin: number; bMin: number; D: number; fin: number; semilla: number }
const CORT: Cortina[] = [
  {
    pts: [[-60, 566, 0.4], [150, 526, 0.52], [380, 482, 0.68], [600, 444, 0.8], [820, 410, 0.9], [1000, 384, 0.98], [1150, 360, 1.04], [1250, 346, 1.08], [1292, 339, 1.1], [1311, 325, 1.12], [1294, 311, 1.15], [1240, 301, 1.18], [1195, 292, 1.2], [1180, 278, 1.23], [1200, 265, 1.26], [1262, 254, 1.3], [1360, 244, 1.34], [1500, 230, 1.4], [1700, 218, 1.44]],
    H: 260, esp: 6.2, ini: -1, ful: 0, hMin: 0.3, bMin: 0.6, D: 11, fin: 0.12, semilla: 360,
  },
  {
    pts: [[-60, 336, 1.16], [90, 318, 1.2], [236, 299, 1.24], [306, 289, 1.26], [338, 275, 1.28], [322, 261, 1.31], [272, 252, 1.34], [240, 241, 1.36], [246, 227, 1.39], [300, 216, 1.41], [430, 205, 1.44], [570, 198, 1.46], [700, 212, 1.4], [820, 240, 1.26]],
    H: 230, esp: 6.4, ini: 0.2, ful: 0.4, hMin: 0.42, bMin: 0.62, D: 13, fin: 0.3, semilla: 367,
  },
  {
    pts: [[520, 582, 0.36], [760, 560, 0.44], [980, 532, 0.52], [1160, 506, 0.6], [1330, 478, 0.68], [1480, 452, 0.76], [1700, 418, 0.86]],
    H: 200, esp: 7, ini: 0.52, ful: 0.74, hMin: 0.5, bMin: 0.55, D: 14.5, fin: 0.12, semilla: 373,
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
const OP_BIN = [0.8, 0.74, 0.68]
type Rayo = { lx: number; res: number; w: number; h: number; b: number; lw: number }
type Panel = { x: number; y: number; ang: number; sp: number; op: number; u: number; u0: number; u1: number; rayos: Rayo[]; x0: number; x1: number; dir: number }

const CINTAS = CORT.map(q => {
  const { r, n } = azar(q.semilla)
  const al = (a: number) => (r() * 2 - 1) * a
  const tr = trazo(q.pts)
  const f = [n(1.6, 2.4), n(4.2, 5.6), n(8, 11)]
  const ph = [n(0, 1), n(0, 1), n(0, 1)]
  const brillo = (u: number) => clamp(0.5 + 0.32 * Math.sin(2 * Math.PI * (f[0]! * u + ph[0]!)) + 0.2 * Math.sin(2 * Math.PI * (f[1]! * u + ph[1]!)) + 0.1 * Math.sin(2 * Math.PI * (f[2]! * u + ph[2]!)))
  const extremos = (u: number) => suave(u / 0.08 + 0.4) * suave((1 - u) / q.fin)
  type Crudo = { x: number; y: number; s: number; u: number; dir: number; w: number; b: number; h: number }
  const crudos: Crudo[] = []
  for (let a = n(0, 4); a < tr.total; ) {
    const { p, dir } = tr.en(a)
    const u = a / tr.total
    const e = extremos(u)
    a += q.esp * n(0.5, 1.5) / Math.max(0.35, p[2])
    if (e < 0.05 || r() > (0.12 + 0.88 * e) * (0.4 + 0.6 * brillo(u))) continue
    const v = (0.2 + 0.8 * brillo(u)) * n(0.6, 1.25) * (0.35 + 0.65 * e)
    const b = v > 0.78 ? 2 : v > 0.46 ? 1 : 0
    crudos.push({ x: p[0], y: p[1] + al(1.2) - (r() < 0.3 ? n(1, 5) : 0), s: p[2], u, dir, w: n(2.2, 8.5) * p[2] * (b === 2 ? 1.15 : 1), b, h: TOPE[b]! * q.H * n(0.8, 1) })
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
    paneles.push({ x: cx, y: cy, ang: (ang * 180) / Math.PI, sp, op: (0.74 + 0.26 * Math.sin(2 * Math.PI * (f[0]! * um + ph[0]!))) * (0.35 + 0.65 * extremos(um)), u: um, u0: a.u, u1: z.u, rayos, x0: Math.min(...xs) - 4, x1: Math.max(...xs) + 4, dir: a.dir })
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
  const y = R(g.res / k)
  const x = R(g.lx - g.w / 2)
  return `M${x} ${y}L${x + Math.max(2, R(g.w))} ${y}L${R(g.lx + g.lw * g.h * k + R(g.w * 0.3))} ${R(y - g.h)}L${R(g.lx + g.lw * g.h * k)} ${R(y - g.h)}Z`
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
      u0: p.u0,
      u1: p.u1,
      x: p.x,
      y: p.y,
    }
  }),
)

// Borde bajo continuo: una cinta que se engorda donde la cortina brilla y se afina en las puntas; los tramos se traslapan.
const orla = (k: number, u0: number, u1: number, arriba: number, abajo: number) => {
  const c = CINTAS[k]!
  const pts = c.borde(Math.max(0, u0 - 0.03), Math.min(1, u1 + 0.03), 17)
  const n = pts.length - 1
  const g = (i: number, f: number) => {
    const u = lerp(u0 - 0.03, u1 + 0.03, i / n)
    return pts[i]![2] * f * (0.12 + 0.88 * c.brillo(u) ** 1.5) * c.extremos(u) * suave(Math.min(i, n - i) / 3.2)
  }
  return n < 2 ? '' : compactar(`M${linea(podar(pts.map((p, i): P => [p[0], p[1] - g(i, arriba)]), 0.6))}L${linea(podar(pts.map((p, i): P => [p[0], p[1] + g(i, abajo)]), 0.6).reverse())}Z`)
}

const ORLAS = CORT.map((_, k) => orla(k, 0, 1, 1, 10))

// Velo difuso detrás de los rayos: una banda que sigue la base (y un poco bajo ella) y otra más alta, violeta.
const VELOS = CINTAS.map((c, k) => {
  const pts = c.borde(0, 1, 74)
  const q = CORT[k]!
  return (hs: number) => {
    const alto = (p: Cp, i: number, f: number) => q.H * p[2] * hs * f * (0.35 + 0.65 * c.extremos(i / (pts.length - 1)))
    const banda = (f0: number, f1_: number) => compactar(`M${linea(podar(pts.map((p, i): P => [p[0], p[1] - alto(p, i, f0)]), 4))}L${linea(podar(pts.map((p, i): P => [p[0] + ((800 - p[0]) / 5200) * alto(p, i, f1_), p[1] - alto(p, i, f1_)]), 4).reverse())}Z`)
    return [banda(-0.08, 0.5), banda(0.35, 0.95), banda(0.55, 1.75)] as const
  }
})

// ---------- Cabaña ----------

const Y0 = R(gy(CX))
const CABX = 14
const ANCHO = 176
// Tests: el farol junto a la puerta se enciende en verde si pasan o parpadea en rojo si fallan.
const FAROL_X = 53
const FAROL = `<g transform="translate(${FAROL_X - 22})"><path d="M24.4 -36.5h1.6v4.5h-1.6ZM21.4 -35h3.6v1.1h-3.6ZM21.6 -34h.8v1.6h-.8ZM19.4 -30.4L22 -32.6L24.6 -30.4ZM19.2 -24h5.6v1.2h-5.6Z" fill="#140d09"/><path d="M20 -30.4h4v6.4h-4Z" fill="#0c1820"/><path d="M19.6 -30.4h.5v6.4h-.5ZM23.9 -30.4h.5v6.4h-.5Z" fill="#140d09"/><path d="M19.6 -30.6Q22 -33.4 24.4 -30.6Q22 -31.4 19.6 -30.6Z" fill="#cfe6ea"/></g>`
const FAROL_TONO = { aprueba: '#7dffb0', reprueba: '#ff5a48' } as const
const CSS_FAROL = ['.ft{opacity:0;animation:ft 2.4s ease-in-out 1 both}@keyframes ft{0%{opacity:0}30%,55%{opacity:1}100%{opacity:0}}', '.ft{opacity:0;animation:ft 2.4s ease-in-out 1 both}@keyframes ft{0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}}']
const CARAMBANOS = [[-88, 5], [-79, 8], [-66, 4], [-17, 6], [-9, 9], [2, 5], [44, 7], [60, 4], [68, 9]].map(([x, l]) => `M${x} ${f1(-44 + (x! + 95) * 0.047)}h2.4l-1.1 ${l}z`).join('')
const DERIVA_CAB = (() => {
  const pie = (x: number) => (x < 79 ? 2 + (x + 95) * 0.04 : 9 - (x - 79) * 0.3)
  const pts: P[] = []
  for (let i = 0; i <= 26; i++) {
    const x = lerp(-128, 140, i / 26)
    const senda = Math.exp(-(((x - 29) / 15) ** 2))
    pts.push([x, pie(clamp(x, -95, 116)) - 6 + 17 * senda + n(-1.3, 1.3) + 9 * clamp((Math.abs(x + 6) - 104) / 34) ** 1.6])
  }
  return suavizar([...pts, [168, 16], [150, 36], [-130, 34], [-160, 14]])
})()

const TONOS_CAB = { piedra: ['#252d37', '#44525f', '#74899a'], alero: ['#1b120d'], tabla: ['#33221a', '#523a2b'], tronco: ['#1b110c', '#3b271c', '#60422e'], testa: ['#5f4632', '#a07c5a'], vidrio: ['#0c1a26'], marco: ['#281a13', '#6a5040'], puerta: ['#1c302b', '#31504a'], herraje: ['#0b0d10'], escalon: ['#43332a', '#7d6858'], nieve: ['#4d7391', '#7ba3bb', 'nc', '#cde4ea'] }
// Huellas que salen de la puerta hacia el frente: pares alternados, cada vez más grandes y separados.
const HUELLAS = (() => {
  const a: P = [CX + 30, Y0 + 13]
  const b: P = [CX + 26, Y0 + 74]
  const c: P = [CX - 90, Y0 + 150]
  const d: P = [CX - 150, 1030]
  const cub = (t: number): P => [0, 1].map(i => (1 - t) ** 3 * a[i]! + 3 * (1 - t) ** 2 * t * b[i]! + 3 * (1 - t) * t * t * c[i]! + t ** 3 * d[i]!) as P
  const huellas = ['', '', '']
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
    const L = 2.6 * sc
    const giro = ang + al(0.18)
    huellas[Math.min(2, Math.floor((sc - 0.45) / 0.55))] += `M${xy1([cxh, cyh])}L${xy1([cxh + Math.cos(giro) * L, cyh + Math.sin(giro) * L * 0.45])}`
    surco.push(p)
    lado = -lado
    t += (0.022 + 0.03 * t) * n(0.85, 1.15)
  }
  const ancho = (p: P) => 2 + 6.5 * ((p[1] - Y0) / (1000 - Y0))
  const surcoD = compactar(`M${linea(surco.map(p => [p[0] - ancho(p), p[1]]))}L${linea(surco.map((p): P => [p[0] + ancho(p), p[1]]).reverse())}Z`)
  return { huellas: huellas.map((d, i) => `<path d="${compactar(d)}" stroke-width="${[2, 3, 4.2][i]}"/>`).join(''), surco: surcoD }
})()

// Rocas de la orilla y el rastro de un zorro que cruza el campo.
const ROCAS = ([[0, 466, 790, 1], [1, 508, 791, -0.9], [1, 655, 786, 1], [0, 1000, 791, -0.9], [1, 1034, 796, 0.8]] as const).map(([i, x, y, e]) => `<use href="#pd${i}" transform="matrix(${e / 2} 0 0 ${Math.abs(e) / 2} ${x} ${y})"/>`).join('')
const DEFS_ROCAS = PIEDRAS.map((ds, i) => `<g id="pd${i}">${ds.map((d, k) => `<path d="${d}" fill="${['#1a2c3b', '#3d596d', '#6b96b1', '#bcd8e1'][k]}"/>`).join('')}<path d="M-84 10C-62 4-54-4-34-5C-14-8 12-3 30-7C50-8 62 2 86 10C60 32-56 32-84 10Z" fill="url(#mo)"/></g>`).join('')
const ZORRO = (() => {
  let d = ''
  for (let t = 0, k = 0; t < 1; t += (0.03 - 0.013 * t) * (k % 2 ? 0.55 : 1.3), k++) {
    const [x, y] = [lerp(486, 1010, t) + 14 * Math.sin(t * 9), lerp(914, 806, t ** 0.8) + 5 * Math.sin(t * 7)]
    d += `M${R(x)} ${f1(y + (k % 2) * 2.4 * (1.2 - t))}Z`
  }
  return `<path d="${compactar(d)}" fill="none" stroke="#2a5573" stroke-opacity=".8" stroke-width="2.6" stroke-linecap="round"/>`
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

// ---------- Caseta meteorológica: dos termómetros que marcan contexto y límite ----------

const TONOS_CASETA = { pata: ['#3d5266', '#6b8396'], fondo: ['#0a1824', '#10222f'], puerta: ['#3f566a', '#7f9bab'], lama: ['#223546', '#5d798c'], marco: ['#4a6276', '#8ba6b5'], techo: ['#1f2f3d', '#3e5366'], nieve: ['#4d7391', '#7ba3bb', 'ns', '#dcefee'] }
const ESCALA = Array.from({ length: 21 }, (_, i) => `M${R(74 + i * 9.2)} 21.5v${i % 10 ? (i % 2 ? 2 : 3) : 5}`).join('')
const TERMOMETRO = `<g id="te"><path d="M60 9H264V28H60Z" fill="#a9c0c8"/><path d="M60 26.6H264V28H60Z" fill="#5b7686"/><path d="${ESCALA}" fill="none" stroke="#1c3342" stroke-width="1.2"/><circle cx="70" cy="16.5" r="7" fill="#e6f3f2"/><path d="M74 12.6H258A3.9 3.9 0 0 1 258 20.4H74Z" fill="#dcebec"/><path d="M74 14H258V19H74Z" fill="#31505f"/><path d="M62.6 24.4h2v2h-2ZM259.4 24.4h2v2h-2Z" fill="#7d6030"/></g>`
const DERIVA_ATRAS = suavizar([[-90, 214], [-20, 196], [40, 190], [120, 193], [200, 188], [290, 193], [360, 204], [430, 220], [520, 246], [620, 282], [620, 440], [-90, 440]])
const DERIVA_PLACA = suavizar([[-260, 226], [-100, 210], [-30, 206], [24, 202], [58, 190], [94, 201], [150, 205], [220, 202], [268, 189], [304, 202], [360, 211], [430, 226], [510, 248], [600, 276], [720, 330], [720, 440], [-260, 440]])

// ---------- Eventos de git ----------

// Corona: rayos que convergen en el cenit magnético, sobre la cabaña; los de abajo se ven más largos por perspectiva.
// El borde bajo (verde, brillante) queda sobre un círculo desplazado hacia abajo: el foco del degradado es el cenit.
const CORONA_C: P = [1262, 214]
const CORONA_R = 400
const CORONA = (() => {
  const { r: q } = azar(86)
  const u = (a: number, b: number) => lerp(a, b, q())
  // Todos los rayos llegan al borde, donde el degradado ya los apagó: lo que cambia entre haces es el brillo.
  const haz = (a: number) => 0.5 + 0.3 * Math.sin(3 * a + 0.4) + 0.22 * Math.sin(5 * a + 2.2) + 0.12 * Math.sin(13 * a)
  const cunas = ['', '', '']
  for (let a = 0; a < 2 * Math.PI; ) {
    const an = u(0.02, 0.09)
    const b = haz(a) + u(-0.25, 0.25)
    if (b > 0.12) cunas[b > 0.72 ? 2 : b > 0.42 ? 1 : 0] += `M0 0L${[0, an].map(k => xy([Math.sin(a + k) * CORONA_R, Math.cos(a + k) * CORONA_R])).join('L')}Z`
    a += an * u(0.75, 1.3)
  }
  return cunas.map(compactar)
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

// Cada final de animación repinta la escena: las de un evento terminan juntas y el escalonado va en los keyframes.
const D_EV = 2.9
const escalones = (clase: string, curva: string, inicios: number[], pasos: [number, string][]) =>
  `[class^=${clase}]{animation:${D_EV}s ${curva} 1 both}` +
  inicios.map((ini, i) => `.${clase}${i}{animation-name:${clase}${i}}@keyframes ${clase}${i}{${pasos.map(([seg, d], j) => `${j ? '' : '0%,'}${f1(((ini + seg) / D_EV) * 100)}%${j === pasos.length - 1 ? ',100%' : ''}{${d}}`).join('')}}`).join('')
const PULSOS = 8
const tramo = (u: number) => Math.round(u * PULSOS)
const anillo = (u: number) => Math.round(Math.abs(u - 0.5) * 8)
const CSS_PULSO = escalones('fb', 'ease-in-out', Array.from({ length: PULSOS + 1 }, (_, i) => 0.05 + (1.15 * i) / PULSOS), [[0, 'opacity:0'], [0.56, 'opacity:.9'], [1.6, 'opacity:0']])
const CSS_DESATE =
  escalones('fx', 'ease-out', [0, 1, 2, 3, 4].map(i => 0.15 + i * 0.11), [[0, 'opacity:0'], [0.4, 'opacity:1'], [2.2, 'opacity:0']]) +
  escalones('bk', 'cubic-bezier(.3,.6,.3,1)', [0, 1, 2, 3, 4].map(i => 0.1 + i * 0.1), [[0, 'transform:none'], [0.53, 'transform:scaleY(1.5)'], [1.32, 'transform:scaleY(1.22)'], [2.4, 'transform:none']])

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
// Filo rosado bajo la cortina: solo cuando la aurora está fuerte.
const rosa = (v: number) => 0.75 * suave((v - 0.35) / 0.6)
const reflejo = (v: number) => 0.15 + 0.85 * v ** 1.2
const brillo = (w: number) => 0.78 + 0.22 * w
const humoOpaco = (e: number) => clamp(e * 1.25) ** 0.8

// ---------- Clawd: parte leña junto a la cabaña ----------

const U = 3.2
const CASA: P = [CX + 65, Y0 + 24]
const PILA: P = [CX - 66, Y0 + 14]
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
// Ayudantes, del fondo al frente: uno despeja la senda a paladas, otro mira la aurora con un telescopio y otro termina el muñeco de nieve.
const MUNECO: P = [1354, 884]
const tonos3 = (d: Record<string, string[]>, tonos: Record<string, string[]>) => Object.entries(tonos).map(([m, cs]) => cs.map((c, i) => (c[0] === '#' ? `<path d="${d[m]![i]}" fill="${c}"/>` : `<g fill="#aacbd6"><path id="${c}" d="${d[m]![i]}"/></g>`)).join('')).join('')
const MUNECO_SVG = `<g transform="translate(${xy(MUNECO)})"><path d="M-17 0C-9-4 14-3 30 5C22 9-9 7-17 0Z" fill="#1d3d57" fill-opacity=".5"/><path d="M-10-29L-22-37M-18-34.4L-19-39.4M10-29L21-39M17-35.4L22.6-35.4" fill="none" stroke="#33221a" stroke-width="1.5" stroke-linecap="round"/><g transform="scale(.5)">${tonos3(MUNECO_D, { nieve: ['#6f95b2', '#a5c5d4', '#e2f3f1'], carbon: ['#11161c'], zanahoria: ['#e08a3c'], bufanda: ['#8d3330', '#c65246'], gorro: ['#7a2f2c', '#b14a3f'], vuelta: ['#b9b29e', '#eee6d2'] })}</g><path d="M-34 6C-24 4-18-3.4-9-3.4C-2-1.6 6-1.6 12-3.6C20-4 26 4 38 6C24 17-20 17-34 6Z" fill="url(#mo)"/></g>`
const TELE = (cls = '') => `<path d="M-8.4 1.4L-12.2 10H-11L-8 3.2L-7.9 10H-6.9L-7.2 3.2L-4 10H-2.8L-6.8 1.4Z" fill="#2c1d17"/><g${cls}><path d="M-2.9 3.7L-1.9 2.3L-4.3 .7L-5.2 2.1Z" fill="#2c1d17"/><path d="M-4.6 2.4L-3.5 .8L-12.6-5.4L-13.9-3.4Z" fill="#d6a251"/><path d="M-4.6 2.4L-4.2 1.8L-13.4-4.2L-13.9-3.4Z" fill="#8f6430"/><path d="M-13.2-2.6L-11.4-5.4L-15.2-8L-17.2-5.2Z" fill="#efc478"/><path d="M-15.2-8L-17.2-5.2L-16.4-4.7L-14.5-7.6ZM-8.5 .1L-7-2.1L-6.1-1.5L-7.6 .7Z" fill="#2c1d17"/></g>`
const TAREAS: Tarea[] = [
  {
    sitio: [1254, 846],
    espejo: true,
    ciclo: 3.2,
    faena: '<path d="M-23 10.6C-22 7.2-19.4 5.4-17 6C-15 4.8-12.6 6.6-11.4 8.6L-9.6 10.6C-13 12-20 12-23 10.6Z" fill="url(#nt)"/><path d="M-23 10.6C-19 9.4-13 9.6-9.6 10.6C-13 12-20 12-23 10.6Z" fill="#628dab"/>',
    mano: '<g class="sa yb0"><g id="yt0"><path d="M3.6-.6L4.4 .3L-4 7.6L-4.8 6.7Z" fill="#96683c"/><path d="M2.6-1.4L4.6 .9L5.3 .3L3.3-2Z" fill="#5c3f27"/><path d="M-3.4 5.6L-6.2 6.4L-10.4 9.4C-10 10.4-8.6 11-7.2 10.8L-3.8 8.6L-2.6 6.6Z" fill="#c3d4dd"/><path d="M-10.4 9.4C-10 10.4-8.6 11-7.2 10.8L-3.8 8.6L-6.4 9.2Z" fill="#6f8794"/></g></g>',
    efecto: '<g class="sb yb0" opacity="0"><path d="M-10.6 8.4C-10.4 6-8.6 4.8-7 5.4C-5.4 5-4.2 6.4-4.6 7.8C-6 9.4-9 9.8-10.6 8.4Z" fill="#eaf7f7"/></g>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,92%,100%{transform:none}22%,32%{transform:translateX(-1.6px)rotate(-6deg)}50%,58%{transform:rotate(7deg)}72%{transform:none}}.sa{animation-name:sa;transform-origin:2px 4px}@keyframes sa{0%,8%,92%,100%{transform:none}22%,32%{transform:translate(-2px,.6px)rotate(-5deg)}50%{transform:rotate(44deg)}58%{transform:rotate(34deg)}74%{transform:none}}.sb{animation-name:sb}@keyframes sb{0%,31%{opacity:0;transform:translate(-3px,1px)}33%{opacity:1;transform:translate(-3px,0)}50%{opacity:1;transform:translate(1px,-9px)}60%{opacity:1;transform:translate(-6px,-11px)}70%{opacity:1;transform:translate(-9.4px,-2px)}73%,100%{opacity:0;transform:translate(-9.4px,-1px)}}',
  },
  {
    sitio: [1172, 870],
    ciclo: 5,
    espejo: true,
    cabeza: [17, -10],
    carga: TELE(),
    faena: TELE(' class="se yb1"'),
    mano: '',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,6%,96%,100%{transform:none}16%,56%{transform:translate(-3.4px,.4px)rotate(-7deg)}36%{transform:translate(-3.2px,.8px)rotate(-5deg)}66%{transform:scale(1.04,.92)}72%,84%{transform:translateY(-3.6px)}78%,90%{transform:none}}.se{animation-name:se;transform-origin:-7.6px 1.4px}@keyframes se{0%,18%,62%,100%{transform:none}32%{transform:rotate(5deg)}48%{transform:rotate(-4deg)}}',
  },
  {
    sitio: [1394, 882],
    ciclo: 3.8,
    mano: '<g class="sc yb2"><g id="yt2"><path d="M-3.8 4.6C-3.8 2.6-2.4 1.4-.6 1.4C1.2 1.4 2.4 2.8 2.4 4.6C2.4 6.4 1 7.6-.8 7.6C-2.6 7.6-3.8 6.4-3.8 4.6Z" fill="#eef9f8"/><path d="M-3.8 4.6C-3.8 6.4-2.6 7.6-.8 7.6C1 7.6 2.4 6.4 2.4 4.6C1 6.2-2 6.4-3.8 4.6Z" fill="#94bccb"/></g></g>',
    efecto: '<g class="sd yb2" opacity="0"><path d="M-1.6-3.6h1.4v1.4h-1.4zM.6-5.6h1.2v1.2H.6zM.2-1h1.2v1.2H.2zM-.4 1.6h1v1h-1z" fill="#eef9f8"/></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,8%,94%,100%{transform:none}24%,34%{transform:translate(-1px,-1.6px)rotate(-5deg)}42%,54%{transform:translateX(-.8px)rotate(-2deg)}48%,60%{transform:translateX(-1.6px)rotate(-6deg)}78%{transform:translateX(1px)scale(1.05,.88)}}.sc{animation-name:sc}@keyframes sc{0%,8%{opacity:1;transform:none}24%{opacity:1;transform:translate(.6px,-4.4px)}34%{opacity:1;transform:translate(-3px,-4px)}37%,70%{opacity:0;transform:translate(-3px,-4px)}71%{opacity:0;transform:translate(.4px,4.4px)}78%{opacity:1;transform:translate(.4px,2.4px)}94%,100%{opacity:1;transform:none}}.sd{animation-name:sd}@keyframes sd{0%,34%{opacity:0;transform:none}38%,48%,60%{opacity:1;transform:none}46%,56%,70%,100%{opacity:0;transform:translate(1.6px,-2.4px)}}',
  },
]
const SALIDA = 1660

const HACHA = `<path d="M-.35 0h.7v-6.6h-.7z" fill="#7a5434"/><path d="M-.35-5.2h-2.3l-.5.8v1.5l.5.5h.6l.2-.9h1.5z" fill="#aeb8c2"/><path d="M-3.15-4.4v1.5l.5.5h.3v-2.8z" fill="#e6eef4"/>`
// Tocón con su rodaja, el hacha clavada mientras descansa y las dos mitades que caen al partirla.
const TOCON_HTML = (tarea: boolean) => {
  const rodaja = (x0: number, w: number, y: number) => `<path d="M${x0} ${y}v-8.2h${w}v8.2Z" fill="#a27c56"/><path d="M${x0} ${y - 8.2}h${w}v1.3h-${w}Z" fill="#d4b48a"/>`
  const mitad = (lado: number, cls: string) => `<g transform="translate(${lado * 2.6} -6.4)"><g class="${cls}" opacity="0">${rodaja(lado < 0 ? -2.6 : 0, 2.6, 0)}</g></g>`
  const hacha = `<g transform="translate(7 -18) rotate(211) scale(${U})"${tarea ? ' class="kta"' : ''}>${HACHA}</g>`
  return `<g transform="translate(${TOCON[0]} ${TOCON[1]})"><ellipse cy=".6" rx="13" ry="2.2" fill="#06141c73"/>${hacha}<path d="M-8.2.4L-7.4-6.4H7.4L8.2.4Z" fill="#3e2818"/><path d="M-7.4-6.4H7.4V-5H-7.4Z" fill="#b08a62"/><path d="M-20 3C-15 1.6-11-2-6-2C-1-3 5-1 9-2.4C13-2 16 1.8 21 3C14 11-13 11-20 3Z" fill="url(#mo)"/>${tarea ? `<g class="ktr" opacity="0">${rodaja(-5.2, 10.4, -6.4)}</g>${mitad(-1, 'ktl')}${mitad(1, 'ktd')}` : ''}</g>`
}

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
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

  return `${TOCON_HTML(tarea)}${principal}`
}

// Alfa dentro del color y un solo retraso por evento: el mismo dibujo con menos texto.
const acortar = (svg: string, ret: string) => {
  const alfa = (a: string) => Math.round(clamp(Number(a)) * 255).toString(16).padStart(2, '0')
  const corto = svg.replace(/(stop-color|fill|stroke)="(#[0-9a-f]{6})" (?:stop|fill|stroke)-opacity="([\d.]+)"/g, (_, k, c, a) => `${k}="${c}${alfa(a)}"`)
  return ret ? corto.replaceAll(`" ${ret}`, ' dq"') : corto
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

  const estrellas = ESTRELLAS.filter(e => e.c === 0).map(e => `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase(5 + e.d / 2, 1, e.d)}"/>`).join('') + QUIETAS

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`), pasoT('xt', `opacity:${brillo(w0).toFixed(3)}`))
  const bw = hayTrabajo ? 1 : brillo(w1)

  const mueveRosa = rosa(c).toFixed(2) !== rosa(cA).toFixed(2)
  if (mueveRosa) reglas.push(muestraC('xp', p => `opacity:${rosa(mezcla(cA, c, p)).toFixed(2)}`, 8))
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
      return `<g${cls} opacity="${(a * bw).toFixed(3)}"><path d="${b0}" fill="#2ef09a" fill-opacity=".26"/><path d="${b1}" fill="#9a5ae0" fill-opacity="${(0.12 + 0.16 * c).toFixed(3)}"/></g>`
    }
    if (mueveH || mueveAp) {
      reglas.push(pasoC(`va${k}`, 'opacity:1'), pasoC(`vb${k}`, 'opacity:0'))
      velos.push(`<g class="va${k}" opacity="0">${velo(hsA, apA, '')}</g><g class="vb${k}">${velo(hs, ap, '')}</g>`)
    } else velos.push(velo(hs, ap, ''))
    const pan = PANELES[k]!
    const nGr = Math.max(2, Math.round(pan.length / 6))
    const evento = (p: (typeof pan)[number], K: number, bins: string[], i: number) => {
      if (ev === 'fugaz' && k === 0) return `<path class="fb${tramo(p.u)}" ${ret} d="${p.banda(K, TOPE[0]! * q.H * K, 1)}" fill="url(#a${k}0)" filter="url(#bl)"/>`
      if (ev === 'rayo' && bins[2]) return `<g class="rr" ${ret}><use href="#z${k}${i}" transform="scale(1 1.3)" fill="url(#rj${k})" filter="url(#bl)"/></g>`
      return ''
    }
    const panel = (p: (typeof pan)[number]) => {
      const i = pan.indexOf(p)
      const K = p.sp * hs
      const bins = p.bins(K)
      const dx = extras ? p.extra(K) : ''
      const extra = dx && !hayTrabajo ? `<path d="${dx}" fill="url(#a${k}x)"/>` : ''
      const extraFunde = dx && hayTrabajo ? `<path class="xe" opacity="${w1}" filter="url(#bl)" d="${dx}" fill="url(#a${k}x)"/>` : ''
      let contenido = `<g filter="url(#bl)">${bins.map((d, b) => (d ? (b > 1 && ev === 'rayo' ? `<g fill="url(#a${k}2)"><path id="z${k}${i}" d="${d}"/></g>` : `<path d="${d}" fill="url(#a${k}${b})"/>`) : '')).join('')}${extra}</g>${extraFunde}${evento(p, K, bins, i)}`
      if (ev === 'cometa') contenido = `<g class="bk${anillo(p.u)}" ${ret}>${contenido}</g>`
      if (mueveH) contenido = `<g class="ch${k}">${contenido}</g>`
      return `<g transform="${p.tr}${(p.sp * hs).toFixed(3)})" opacity="${p.op}">${contenido}</g>`
    }
    const orlas = (u0: number, u1: number) => `<g filter="url(#bl)"><path d="${orla(k, u0, u1, 22, 1)}" fill="#34f59c" fill-opacity=".5"/>${ev === 'cometa' ? `<g fill="#a6ffcf9e"><path id="o${k}${tramo(u0)}" d="${orla(k, u0, u1, 8, 1.5)}"/></g><use class="fx${anillo((u0 + u1) / 2)}" ${ret} href="#o${k}${tramo(u0)}" fill="#e2fff0cc" stroke="#e2fff0cc" stroke-width="2.6"/>` : `<path d="${orla(k, u0, u1, 8, 1.5)}" fill="#a6ffcf9e"/>`}</g>`
    const grupos = Array.from({ length: nGr }, (_, g) => {
      const mios = pan.filter((_, i) => Math.floor((i * nGr) / pan.length) === g)
      const ox = mios.reduce((a, p) => a + p.x, 0) / mios.length
      const oy = mios.reduce((a, p) => a + p.y, 0) / mios.length
      return `<g class="on" style="transform-origin:${R(ox)}px ${R(oy)}px;${fase(q.D + g * 1.3, K_ONDA, g * 2.3 + k, 2)}">${mios.map(panel).join('')}${orlas(mios[0]!.u0, mios[mios.length - 1]!.u1)}</g>`
    }).join('')
    return `<g${mueveAp ? ` class="cv${k}"` : ''} opacity="${(ap * bw).toFixed(3)}">${grupos}</g>`
  }
  const cortinasHtml = CORT.map((_, k) => cortina(k)).join('')
  const filo = Math.max(rosa(c), rosa(cA)) > 0.02 ? `<g${mueveRosa ? ' class="xp"' : ''} opacity="${rosa(c).toFixed(2)}"><path d="${CORT.map((_, k) => (estadoC(k, c).ap > 0.4 ? ORLAS[k] : '')).join('')}" fill="#ff5fa8" filter="url(#bl)"/></g>` : ''
  const capas = `<g filter="url(#bv)">${velos.join('')}</g>${filo}${cortinasHtml}`
  const aurora0 = hayTrabajo ? `<g class="xt" opacity="${brillo(w1).toFixed(3)}">${capas}</g>` : capas
  const aurora_ = ev === 'compacta' || ev === 'envio' ? `<g class="cd" ${ret}>${aurora0}</g>` : aurora0
  const velo = (espera: boolean, calma: boolean) => (espera ? 0.3 : calma ? 0.55 : 1)
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (veloAhora !== veloAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xq', `opacity:${veloAntes}`))
  const cielo = veloAhora === 1 && veloAntes === 1 ? aurora_ : `<g class="xq" opacity="${veloAhora}">${aurora_}</g>`
  if (ev === 'fugaz') reglas.push(CSS_PULSO)
  if (ev === 'cometa') reglas.push(CSS_DESATE)
  const fiesta = ev === 'cometa' || ev === 'envio'
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas) + cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, 2.3, fiesta ? retraso() : '') : ''
  if (s.clawd && fiesta) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const rf = reflejo(c)
  const rfA = reflejo(cA)
  const mueveR = rf.toFixed(3) !== rfA.toFixed(3)
  if (mueveR) reglas.push(muestraC('xr', p => `opacity:${reflejo(mezcla(cA, c, p)).toFixed(3)}`, 8))
    const tinte = `${mueveR ? ' class="xr"' : ''} opacity="${rf.toFixed(3)}" fill="#5dffb4" fill-opacity=".34"`

  const golpe = ev === 'rayo' ? '#ff4a5c' : ev === 'envio' || ev === 'cometa' ? '#7dffc4' : ''
  const verde = (html: string, a: number, fondo = '#5dffb4') => `<g${mueveR ? ' class="xr"' : ''} opacity="${rf.toFixed(3)}" fill="${fondo}" fill-opacity="${a}">${veloAhora === 1 && veloAntes === 1 ? html : `<g class="xq" opacity="${veloAhora}">${html}</g>`}</g>${golpe && `<g class="rs" ${ret} fill="${golpe}" fill-opacity="${f1(a > 0.9 ? 0.4 : 0.1 + a)}">${html}</g>`}`

  const vela = (e: number) => clamp(e) ** 0.6
  const luzA = E.toFixed(3) !== Ea.toFixed(3)
  if (luzA) reglas.push(muestraL('lz', p => `opacity:${vela(mezcla(Ea, E, p)).toFixed(3)}`, 8), muestraL('hm0', p => `opacity:${humoOpaco(mezcla(Ea, E, p)).toFixed(3)}`, 8))
  const lz = luzA ? ' class="lz"' : ''
  const enCab = (html: string) => `<g transform="translate(${CX} ${Y0})">${html}</g>`
  const cabana = enCab(`${LENA}<g transform="translate(${CABX})"><path d="M-104 2L-104-46L-108-52L-78-112L80-104L108-60L104-54L102 0L66 10Z" fill="#160e0a"/><g transform="scale(.5)">${tonos3(CABANA, TONOS_CAB)}</g></g>
<g${lz} opacity="${vela(E).toFixed(3)}"><path d="M-88-44L62-38V6L-88 0Z" fill="url(#calW)"/><g class="vl" style="${fase(2.8, 1, 0.4, 2)}"><path d="M-53-39.5L-20-38V-14.4L-53-16Z" fill="url(#luz)"/></g></g><path d="M-38-39L-35.4-38.8V-15H-38ZM-53-28.6L-20-27V-25.2L-53-26.8Z" fill="#2b1c14"/>${FAROL}<path d="${CARAMBANOS}" fill="#cfe6ee" fill-opacity=".8"/>
${verde(`<use href="#nc" transform="translate(${CABX})scale(.5)"/>`, 0.3)}<path d="${DERIVA_CAB}" fill="url(#dc)"/>`)
  const luzSuelo = enCab(`<g${lz} opacity="${vela(E).toFixed(3)}"><g filter="url(#bw)"><path d="M-54 4H-18L10 34C-14 44-74 44-92 34Z" fill="url(#par)"/><path d="M-110 14C-70 2 10 2 40 14C20 26-80 26-110 14Z" fill="#ffb862" fill-opacity=".16"/></g></g>`)
  const humo = enCab(`<g transform="translate(${CABX + 43} -131)"><g class="hm0" opacity="${humoOpaco(E).toFixed(3)}" filter="url(#bh)"><g class="pn" style="${fase(7, 1, 0, 2)}"><path d="${compactar(PENACHO)}" fill="url(#humP)"/></g>${HUMOS.map((d, i) => `<g class="hm" style="transform:translate(-2px,-8px);${fase([5.2, 6.4, 5.8][i]!, 1, i * 1.9)}"><path d="${d}" fill="none" stroke="url(#hum)" stroke-width="${[9, 7, 6][i]}" stroke-linecap="round" stroke-dasharray="${TRAZO_HUMO[i]}"/></g>`).join('')}</g></g>`)

  const tono = ev === 'aprueba' || ev === 'reprueba' ? FAROL_TONO[ev] : null
  if (tono) reglas.push(CSS_FAROL[ev === 'aprueba' ? 0 : 1]!)
  const destello = tono ? enCab(`<g class="ft" ${ret}><g transform="translate(${FAROL_X - 22})"><ellipse cx="20" cy="12" rx="38" ry="7" fill="url(#ftl)" opacity=".7"/><circle cx="22" cy="-27.2" r="30" fill="url(#ftl)"/><path d="M20 -30.4h4v6.4h-4Z" fill="${tono}"/></g></g>`) : ''

  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${FAROL_X} -27.2)`, 115, `<ellipse cy="42" rx="110" ry="13" fill="url(#leg)"/><path d="M-2-3.2h4v6.4h-4Z" fill="${AMBAR}"/><path d="M-.9-1.8h1.8v3.6h-1.8Z" fill="#fff0cc"/>`)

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
    const [liquido, brillo] = [['#1fa877', '#8dffd0'], ['#b8433a', '#ff9d84']][i]!
    return `<g transform="translate(0 ${y})"><text x="62" y="0" class="ie">${etiqueta}</text><text x="264" y="3" class="iv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="264" y="3" class="iv xo${i}" opacity="0">${pct(previo)}</text>` : ''}<use href="#te"/><g fill="${liquido}"><circle cx="70" cy="16.5" r="5.4"/><g${anima ? ` class="bb${i}"` : ''} style="transform-origin:74px 0;transform:scaleX(${barra(v).toFixed(3)})"><path d="M74 14H258V19H74Z"/><path d="M74 14.6H258V16H74Z" fill="${brillo}"/></g></g><path d="M67 14.4a3 3 0 0 1 3-1.4M78 13.6H254" fill="none" stroke="#fff" stroke-opacity=".5"/></g>`
  }
  const indicador = `<g class="ind"><path d="${DERIVA_ATRAS}" fill="url(#dp)"/><g transform="translate(50 46)">${tonos3(CASETA, TONOS_CASETA)}${verde('<use href="#ns"/>', 0.3)}</g>${fila(70, etq.contexto, s.contexto, s.contextoTxt, antesC, 0, mueveCi, fundeC, pasoC)}${fila(125, etq.limite, s.limite, s.limiteTxt, antesL, 1, mueveLi, fundeL, pasoL)}<path d="${DERIVA_PLACA}" fill="url(#dp)"/></g>`

  const eventoCielo =
    ev === 'rayo'
      ? `<g class="rs" ${ret}><path d="${CORT.map((_, k) => (estadoC(k, c).ap > 0.05 ? VELOS[k]!(estadoC(k, c).hs)[2] : '')).join('')}" fill="#ff2a44" fill-opacity=".28" filter="url(#bR)"/></g>`
      : ev === 'envio'
        ? `<g transform="translate(${xy(CORONA_C)})scale(1.2 1)"><g class="cr" ${ret}><circle r="${CORONA_R}" fill="url(#co)" fill-opacity=".3"/><g filter="url(#bl)" fill="url(#co)"><path d="${CORONA[0]}" fill-opacity=".35"/><path class="cp" ${ret} d="${CORONA[1]}" fill-opacity=".7"/><path d="${CORONA[2]}"/></g></g></g>`
        : ev === 'compacta'
          ? `<g class="ac" ${ret}><g transform="translate(800 380)"><g class="aw" ${ret}><g transform="translate(-800 -380)" filter="url(#bA)"><path d="${ARCO.velo}" fill="url(#arH)" fill-opacity=".25"/></g></g></g><g filter="url(#bB)" fill="url(#arH)">${ARCO.capas.map((d, i) => `<path d="${d}" fill-opacity="${[0.4, 0.24, 0.14][i]}"/>`).join('')}</g></g>`
          : ''

  const binGrad = (b: number, stops: [number, string, number][]) =>
    `<linearGradient id="b${b}" gradientUnits="userSpaceOnUse" x1="0" y1="-1" x2="0" y2="0">${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${f1(a * (OP_BIN[b] ?? 1) * 100) / 100}"/>`).join('')}</linearGradient>`
  const gradCortinas = CORT.map((q, k) => [0, 1, 2].map(b => `<linearGradient id="a${k}${b}" href="#b${b}" gradientTransform="scale(1 ${R(TOPE[b]! * q.H)})"/>`).join('') + `<linearGradient id="a${k}x" href="#bx" gradientTransform="scale(1 ${R(q.H * 1.05)})"/><linearGradient id="rj${k}" href="#brj" gradientTransform="scale(1 ${R(q.H)})"/>`).join('')

  return acortar(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (fiesta ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="650" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#01040b"/><stop offset=".5" stop-color="#040d19"/><stop offset=".82" stop-color="#0a2031"/><stop offset="1" stop-color="#123444"/></linearGradient>
${binGrad(0, [[0, '#2ee890', 0], [0.5, '#38f79a', 0.4], [0.84, '#52ffa4', 0.95], [1, '#7dffba', 1]])}
${binGrad(1, [[0, '#7c6ce8', 0], [0.3, '#36c2b0', 0.2], [0.62, '#30f090', 0.58], [0.9, '#52ffa6', 1], [1, '#8affc0', 1]])}
${binGrad(2, [[0, '#d052e0', 0], [0.16, '#a05ae6', 0.28], [0.36, '#5a9ee0', 0.26], [0.58, '#2ef09a', 0.55], [0.88, '#4dffa2', 1], [1, '#8affc0', 1]])}
${binGrad(3, [[0, '#c890ff', 0], [0.25, '#9df5d8', 0.3], [0.7, '#aaffd6', 0.55], [1, '#eafff4', 0.75]]).replace('id="b3"', 'id="bx"')}
${binGrad(4, [[0, '#ff2a40', 0], [0.2, '#ff3a50', 0.55], [0.5, '#ff3048', 0.32], [0.72, '#ff3048', 0]]).replace('id="b4"', 'id="brj"')}
${gradCortinas}
${tono ? `<radialGradient id="ftl"><stop offset="0" stop-color="${tono}" stop-opacity=".8"/><stop offset=".22" stop-color="${tono}" stop-opacity=".25"/><stop offset="1" stop-color="${tono}" stop-opacity="0"/></radialGradient>` : ''}
<linearGradient id="su9" x1="0" y1="555" x2="0" y2="650" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b5069"/><stop offset="1" stop-color="#36617a"/></linearGradient>
<linearGradient id="su0" x1="0" y1="456" x2="0" y2="670" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4a728e"/><stop offset=".5" stop-color="#345b76"/><stop offset="1" stop-color="#25475f"/></linearGradient>
<linearGradient id="cs" x1="0" y1="456" x2="0" y2="680" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#152f45" stop-opacity=".9"/><stop offset=".6" stop-color="#17334a" stop-opacity=".7"/><stop offset="1" stop-color="#1a384e" stop-opacity="0"/></linearGradient>
<linearGradient id="cl" x1="0" y1="456" x2="0" y2="680" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9dc3d3" stop-opacity=".85"/><stop offset=".55" stop-color="#7fa9bd" stop-opacity=".55"/><stop offset="1" stop-color="#7fa9bd" stop-opacity="0"/></linearGradient>
<linearGradient id="cv" x1="0" y1="456" x2="0" y2="690" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5dffb4" stop-opacity=".42"/><stop offset="1" stop-color="#5dffb4" stop-opacity=".06"/></linearGradient>
<linearGradient id="hie" x1="0" y1="726" x2="0" y2="800" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#12293b"/><stop offset=".4" stop-color="#1d4055"/><stop offset="1" stop-color="#35647c"/></linearGradient>
<radialGradient id="rfl" cx=".5" cy="0" r=".62"><stop offset="0" stop-color="#5dffb4" stop-opacity=".55"/><stop offset=".6" stop-color="#5dffb4" stop-opacity=".26"/><stop offset="1" stop-color="#5dffb4" stop-opacity="0"/></radialGradient>
<linearGradient id="mtC" x1="0" y1="0" x2="1" y2=".15"><stop offset="0" stop-color="#315f73"/><stop offset=".5" stop-color="#5f93a5"/><stop offset="1" stop-color="#93c4c9"/></linearGradient>
<linearGradient id="lzC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5f96a6"/><stop offset=".4" stop-color="#9dcdd0"/><stop offset="1" stop-color="#dff5f0"/></linearGradient>
<linearGradient id="pie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8bb2c8"/><stop offset=".3" stop-color="#6f9ab5"/><stop offset=".5" stop-color="#628dab" stop-opacity=".85"/><stop offset="1" stop-color="#5c87a5" stop-opacity="0"/></linearGradient>
<linearGradient id="mo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86aec6"/><stop offset=".35" stop-color="#6d98b4"/><stop offset="1" stop-color="#5f8bab" stop-opacity="0"/></linearGradient>
<linearGradient id="vaho" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#28525f" stop-opacity="0"/><stop offset=".3" stop-color="#28525f" stop-opacity=".22"/><stop offset=".72" stop-color="#224a58" stop-opacity=".34"/><stop offset="1" stop-color="#16394a" stop-opacity=".5"/></linearGradient>
<linearGradient id="hjC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#06171d"/><stop offset="1" stop-color="#103029"/></linearGradient>
${DEFS_ABETOS}${DEFS_ROCAS}${TERMOMETRO}
<linearGradient id="la" x1="0" y1="692" x2="0" y2="722" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#33596f"/><stop offset="1" stop-color="#4a738d"/></linearGradient>
<linearGradient id="su1" x1="0" y1="680" x2="0" y2="790" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5b86a2"/><stop offset="1" stop-color="#2d516b"/></linearGradient>
<linearGradient id="su2" x1="0" y1="740" x2="0" y2="980" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7ba5be"/><stop offset=".3" stop-color="#567f9d"/><stop offset="1" stop-color="#27465f"/></linearGradient>
<linearGradient id="su3" x1="0" y1="840" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6b94b0"/><stop offset=".4" stop-color="#44708d"/><stop offset="1" stop-color="#1b374c"/></linearGradient>
<linearGradient id="br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3d55" stop-opacity="0"/><stop offset="1" stop-color="#1b3d55" stop-opacity=".8"/></linearGradient>
<radialGradient id="calW" cx=".34" cy=".5" r=".5"><stop offset="0" stop-color="#ffb35c" stop-opacity=".34"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
<linearGradient id="dc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8db4ca"/><stop offset=".45" stop-color="#6d98b2"/><stop offset="1" stop-color="#6590ac" stop-opacity="0"/></linearGradient>
<linearGradient id="nt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fdfb"/><stop offset=".55" stop-color="#d6ecee"/><stop offset="1" stop-color="#9fc4cf"/></linearGradient>
<linearGradient id="luz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7ae"/><stop offset="1" stop-color="#ffa646"/></linearGradient>
<linearGradient id="par" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffbf66" stop-opacity=".75"/><stop offset="1" stop-color="#ffbf66" stop-opacity="0"/></linearGradient>
<linearGradient id="humP" x1="0" y1="0" x2="0" y2="-126" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c8d8e0" stop-opacity=".55"/><stop offset=".45" stop-color="#b8ccd6" stop-opacity=".25"/><stop offset="1" stop-color="#b8ccd6" stop-opacity="0"/></linearGradient>
<linearGradient id="hum" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b8ccd6" stop-opacity="0"/><stop offset=".2" stop-color="#c4d6de" stop-opacity=".8"/><stop offset=".75" stop-color="#b8ccd6" stop-opacity=".3"/><stop offset="1" stop-color="#b8ccd6" stop-opacity="0"/></linearGradient>
<linearGradient id="dp" x1="0" y1="190" x2="0" y2="320" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6b94b0"/><stop offset="1" stop-color="#294c65"/></linearGradient>
<filter id="bl" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="2 3.5"/></filter>
<filter id="bv" filterUnits="userSpaceOnUse" x="-100" y="-60" width="1800" height="720"><feGaussianBlur stdDeviation="22"/></filter>
<filter id="bR" filterUnits="userSpaceOnUse" x="-100" y="-300" width="1800" height="1000"><feGaussianBlur stdDeviation="34"/></filter>
<filter id="bw" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="bh" x="-1" y="-.3" width="3" height="1.6"><feGaussianBlur stdDeviation="3"/></filter>
${ev === 'envio' ? `<radialGradient id="co" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${CORONA_R}"><stop offset=".02" stop-color="#c9ffe2" stop-opacity=".1"/><stop offset=".1" stop-color="#b4ffd8" stop-opacity=".5"/><stop offset=".24" stop-color="#4dffa8" stop-opacity=".75"/><stop offset=".46" stop-color="#34e89c" stop-opacity=".5"/><stop offset=".68" stop-color="#5a8ee0" stop-opacity=".24"/><stop offset=".86" stop-color="#9a5ae0" stop-opacity=".12"/><stop offset="1" stop-color="#9a5ae0" stop-opacity="0"/></radialGradient>` : ''}
${ev === 'compacta' ? `<linearGradient id="arH" gradientUnits="userSpaceOnUse" x1="-60" x2="1660" y1="0" y2="0">${[0, 0.35, 0.7, 0.55, 0.95, 0.75, 1, 0.8, 0.9, 0.45, 0].map((o, i) => `<stop offset="${i / 10}" stop-color="${i % 3 ? '#5cffb0' : '#a6ffd4'}" stop-opacity="${o}"/>`).join('')}</linearGradient>` : ''}
<filter id="bA" filterUnits="userSpaceOnUse" x="-100" y="0" width="1800" height="700"><feGaussianBlur stdDeviation="10"/></filter>
<filter id="bB" filterUnits="userSpaceOnUse" x="-100" y="140" width="1800" height="500"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="bg" filterUnits="userSpaceOnUse" x="-60" y="560" width="1720" height="520"><feGaussianBlur stdDeviation="2.4"/></filter>
</defs><style>
.e{animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:.95}}
.on{animation-name:on;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes on{from{transform:skewX(-2.6deg) translateX(-3px);opacity:1}to{transform:skewX(2.6deg) translateX(3px);opacity:.8}}
.pn{transform-origin:0 0;animation-name:pn;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pn{from{transform:skewX(-6deg) scaleY(.94)}to{transform:skewX(4deg) scaleY(1.04)}}
.vl{animation-name:vl;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes vl{from{opacity:.86}to{opacity:1}}
.hm{animation-name:hm;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes hm{0%{opacity:0;transform:translate(0,0)}25%{opacity:1}70%{opacity:.7}100%{opacity:0;transform:translate(-12px,-64px)}}
.rr,.rs{opacity:0;animation:rr ${ev === 'cometa' ? D_EV : ev === 'envio' ? 3 : 2.6}s linear 1 both}@keyframes rr{0%{opacity:0}10%{opacity:1}24%{opacity:.55}36%{opacity:1}62%{opacity:.6}100%{opacity:0}}
.cr{opacity:0;animation:cr 3s 1 both}@keyframes cr{0%{opacity:0;transform:scale(.62);animation-timing-function:cubic-bezier(.1,.7,.3,1)}13%{opacity:1}45%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.05)}}
.cp{animation:cp 3s ease-in-out 1 both}@keyframes cp{0%,12%{opacity:1}24%{opacity:.45}36%{opacity:1}52%{opacity:.5}66%{opacity:.9}100%{opacity:.4}}
.cd{animation:cd 3s ease-in-out 1 both}@keyframes cd{0%{opacity:1}30%{opacity:.3}62%{opacity:.35}100%{opacity:1}}
.ac{opacity:0;animation:ac 3s ease-in-out 1 both}@keyframes ac{0%{opacity:0}28%{opacity:1}52%{opacity:1}100%{opacity:0}}
.aw{animation:aw 3s cubic-bezier(.3,.6,.3,1) 1 both}@keyframes aw{0%{opacity:.4;transform:scaleY(2.4)}22%{opacity:1}62%{opacity:.6;transform:scaleY(1)}100%{opacity:.3;transform:scaleY(.92)}}
.ie{font:600 11px 'Segoe UI',system-ui,sans-serif;letter-spacing:2.2px;fill:#c6f1e9}.iv{font:700 26px 'Segoe UI',system-ui,sans-serif;fill:#f2fffc;text-anchor:end;}
${reglas.join('')}${ev ? `.dq{animation-delay:${retraso()}}` : ''}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/><g fill="#fff">${estrellas}</g>
${cielo}${eventoCielo}
<path d="${LEJANO.masa}" fill="url(#su9)"/><path d="${LEJANO.sombra}" fill="#16324a" fill-opacity=".45"/><g fill="#5a8aa066"><path id="g0" d="${LEJANO.luz}"/></g>
<path d="${CERRO.masa}" fill="url(#su0)"/><path d="${CERRO.sombra}" fill="url(#cs)"/><g fill="url(#cl)"><path id="g1" d="${CERRO.luz}"/></g>${verde('<use href="#g0"/><use href="#g1"/>', 1, 'url(#cv)')}<path d="${CERRO.roca}" fill="#142b3d" fill-opacity=".7"/>
<rect y="560" width="1600" height="140" fill="url(#br)"/><path d="${BRUMA}" fill="#6f9db4" fill-opacity=".26" filter="url(#bA)"/><path d="${LADERA}" fill="url(#la)"/><g id="ta"><path d="${BAJA.sombra}" fill="#1b3d5599"/><path d="${BAJA.masa}" fill="#0c2331"/><path d="${BAJA.nieve}" fill="#4f7a95"/></g><use href="#ta" x="426"/><use href="#ta" x="852"/><use href="#ta" x="1278"/>
<path d="${SUELOS[0]}" fill="url(#su1)"/><path d="${MEDIO.sombra}${MEDIO.arboles}" fill="#1f425c" fill-opacity=".5"/><g fill="#93b9cb73"><path id="g2" d="${MEDIO.luz}"/></g>${verde('<use href="#g2"/>', 0.2)}
<path d="${LAGO.hielo}" fill="url(#hie)"/>${verde('<path d="M470 726H1060V800H470Z" fill="url(#rfl)"/>', 1)}<path d="${LAGO.grietas}" fill="none" stroke="#b9dbe4" stroke-opacity=".3"/><path d="${LAGO.nieve}" fill="#86aec3" fill-opacity=".75"/>
${pinos(MEDIOS, '')}<rect y="500" width="1600" height="300" fill="url(#vaho)"/>
<path d="${SUELOS[1]}" fill="url(#su2)"/><g filter="url(#bg)"><path d="${PATIO.sombra}" fill="#2a5272" fill-opacity=".5"/><g fill="#a3c7d657"><path id="g3" d="${PATIO.luz}"/></g><path d="${PATIO.brillo}" fill="#d3e9ec4d"/>${verde('<use href="#g3"/>', 0.2)}<path d="${PATIO.arboles}" fill="#1d3f5a" fill-opacity=".5"/></g>
${ZORRO}${ROCAS}
<g filter="url(#bg)"><path d="${HUELLAS.surco}" fill="#1d3f5a" fill-opacity=".3"/></g><g fill="none" stroke-linecap="round"><use href="#hu" y="1.2" stroke="#d6edf2" stroke-opacity=".4"/><g stroke="#234a66"><g id="hu">${HUELLAS.huellas}</g></g></g>
${luzSuelo}${cabana}${pinos(JUNTO_CAB, '')}${destello}${llamada && enCab(llamada)}${humo}${clawd}${MUNECO_SVG}
${pinos(CERCANOS, tinte)}
<path d="${SUELOS[2]}" fill="url(#su3)"/><g filter="url(#bg)"><path d="${FRENTE.sombra}" fill="#1d3f5a" fill-opacity=".4"/><g fill="#9cc0d247"><path id="g4" d="${FRENTE.luz}"/></g>${verde('<use href="#g4"/>', 0.16)}<path d="${FRENTE.arboles}" fill="#17354c" fill-opacity=".5"/></g>${pinos(DELANTE, tinte)}
${indicador}
</svg>`, ev ? ret : '')
}
