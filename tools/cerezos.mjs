// node tools/cerezos.mjs [PIEZA...]  Rebuilds hooks/cerezos-relieve.ts: the volcano, hills, far shore, cherry groves, clouds, water and
// moss of Cherry Blossoms, modelled in simple 3D, lit from the Moon and traced as flat tones. Naming pieces redoes only those.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { cuantil } from './bosque.mjs'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { limpia, nubes, peso, pico, sierra, sm, ts } from './lavanda.mjs'
import { ROOT } from './lib.mjs'
import { fbm, macizo, mulberry, relieve, roca, ruido, suave } from './terreno.mjs'

const g = (x, c, a) => Math.exp(-(((x - c) / a) ** 2))
const LUNA = 306
const AGUA = 645
// Behind the chat the detail is coarser.
const trasChat = x => sm(430, 540, x) * sm(1110, 1000, x)

// ---------- Volcano and hills ----------

function volcan() {
  const cx = 800, zc = 190, H = 300, n = ruido(5)
  const labio = (x, z) => { const a = Math.atan2(z - zc, x - cx); return H * 0.862 + 7 * fbm(n, Math.cos(a) * 2.2 + 9, Math.sin(a) * 2.2, 2) - 0.09 * (x - cx) }
  const forma = (x, z) => {
    const a = Math.atan2(z - zc, x - cx), d = Math.hypot(x - cx, z - zc) * (1 + 0.09 * fbm(n, Math.cos(a) * 1.4 + 3, Math.sin(a) * 1.4, 2))
    return Math.min(H * Math.exp(-d / 300) - H * 0.1 * Math.min(1, d / 600), labio(x, z))
  }
  const T = relieve({ X0: 90, X1: 1510, D: 460, cel: 2, pend: 1, sem: 61, amp: (x, z, v) => 3 + 9 * suave(v / 120) * suave((H * 0.86 - v) / 40), esc: 44, pasos: 24, K: 0.1, talud: 1.6, m: 0.5, dif: 0.06, A0: 1.6, forma, piso: 0, fijo: (x, z, h) => { const d = Math.hypot(x - cx, z - zc); return d > 130 ? h : h + (Math.min(forma(x, z), labio(x, z)) - h) * suave((130 - d) / 80) - 12 * suave((26 - d) / 14) } })
  return macizo(T, { vista: { Y0: 340, Y1: 640, Yb: 612, inc: 0.34, zc, paso: 2 }, foco: [240, 420], corte: 575, recorta: -2, sem: 64, rug: 2, fondo: 640, borde: () => 1, fino: () => ({ tol: 1, area: 1 }), capas: { nieve: ['roca', 0.16, 1, 50, 1], sombra: ['tono', 0.38, 1, 170, 1.7], luz: ['tono', 0.78, -1, 420, 2.4] } })
}
const CRESTA = x => 590 - 66 * pico(x, 96, 260, 170) - 26 * pico(x, 470, 90, 120) - 78 * pico(x, 1330, 210, 260) - 40 * pico(x, 1560, 90, 160) - 16 * g(x, 1010, 90) - 4 * Math.sin(x / 61 + 1) - 2 * Math.sin(x / 23)
const cerros = () => sierra({ cresta: CRESTA, pie: 652, corte: 612, recorta: -2, sem: 27, cada: 84, foco: [LUNA, 420], pend: 0.5, amp: 13, rug: 3, largo: 200, tolB: 1.2, fino: x => ({ tol: 1 + 0.5 * trasChat(x), area: 1 + trasChat(x) }), capas: { sombra: ['tono', 0.4, 1, 560, 3.2], luz: ['tono', 0.74, -1, 420, 2.7] } })

// ---------- Trees of the far shore ----------

function vivero(X0, Y0, w, h, e, sem) {
  const W = w * e, H = h * e, l = { x0: X0, y0: Y0, W, H, e, masa: new Float32Array(W * H), tono: new Float32Array(W * H) }, r = mulberry(sem), al = (a, b) => a + r() * (b - a), n = ruido(sem + 1)
  const pon = (x, y, t) => { const X = Math.round((x - X0) * e), Y = Math.round((y - Y0) * e); if (X >= 0 && Y >= 0 && X < W && Y < H) { l.masa[Y * W + X] = 1; l.tono[Y * W + X] = t } }
  const lado = x => Math.max(-1, Math.min(0, (180 - x) / 200))
  const mata = (x, y, rx, ry, base) => {
    const f = r() * 40, s = lado(x)
    for (let v = -1.4; v <= 1.4; v += 0.6 / (ry * e)) for (let u = -1.4; u <= 1.4; u += 0.6 / (rx * e)) { const a = Math.atan2(v, u), k = Math.hypot(u, v) / (1 + 0.5 * fbm(n, f + Math.cos(a) * 1.7, f + Math.sin(a) * 1.7, 3, 0.6)); if (k < 1) pon(x + u * rx, y + v * ry, base + 0.26 * s * u - 0.34 * v + 0.12 * fbm(n, (x + u * rx) / 3, (y + v * ry) / 3, 2)) }
  }
  const palo = (pts, a, b, t = 0.1) => { for (let i = 1; i < pts.length; i++) for (let q = 0; q <= 1; q += 0.05) { const [p, o] = [pts[i - 1], pts[i]], k = (i - 1 + q) / (pts.length - 1), m = a + (b - a) * k, x = p[0] + (o[0] - p[0]) * q, y = p[1] + (o[1] - p[1]) * q; for (let u = -m; u <= m; u += 0.3 / e) for (let v = -0.4; v <= 0.4; v += 0.3 / e) pon(x + u, y + v, t) } }
  const frondoso = (x, y, h, an = 0.5) => {
    const w = h * an; palo([[x, y], [x, y - h * 0.5]], h * 0.035, h * 0.02)
    for (const [a, b, k] of [[-0.55, 0.42, 0.4], [0.52, 0.45, 0.42], [al(-0.15, 0.15), 0.4, 0.42], [al(-0.4, -0.15), 0.68, 0.42], [al(0.15, 0.35), 0.72, 0.36], [0, 0.86, 0.28]]) mata(x + a * w, y - b * h, w * k * al(1, 1.3), h * k * 0.42 * al(0.9, 1.15), 0.42 + 0.22 * (b - 0.5) + 0.12 * a * lado(x))
  }
  // Japanese cedar: a tall narrow spire of drooping tufts.
  const cedro = (x, y, h) => {
    const w = h * al(0.1, 0.145), filas = Math.round(h / 4.2), s = lado(x), inc = al(-0.02, 0.02)
    palo([[x, y], [x + inc * h, y - h * 0.9]], h * 0.02, 0.3)
    for (let i = 0; i < filas; i++) { const t = i / filas, k = w * (1 - t) ** 0.62 * al(0.72, 1.18) * (t < 0.1 ? 0.6 : 1); for (const d of [-1, 1, 0]) mata(x + inc * h * t + d * k * 0.52, y - h * (0.12 + 0.86 * t) + Math.abs(d) * 1, Math.max(0.7, k * 0.58), Math.max(1.3, h * 0.05), 0.4 + 0.2 * d * s + 0.1 * t) }
  }
  // Black pine: leaning trunk and flat pads.
  const pino = (x, y, h, d) => {
    const p = t => [x + d * h * (0.34 * t + 0.1 * Math.sin(t * 6)), y - h * 0.86 * t]
    palo(Array.from({ length: 8 }, (_, i) => p(i / 7)), h * 0.035, h * 0.014)
    for (const [t, a, k] of [[0.44, -1, 0.24], [0.56, 1, 0.3], [0.72, -0.8, 0.26], [0.84, 0.7, 0.24], [1, 0, 0.27]]) { const [px, py] = p(t), m = a * d; palo([p(t - 0.08), [px + m * h * 0.2, py]], h * 0.014, h * 0.008); mata(px + m * h * 0.24, py - h * 0.01, h * k, h * 0.07, 0.5) }
  }
  return { l, r, al, n, pon, mata, palo, frondoso, cedro, pino }
}
const T = (l, f, n, area, tol, o = {}) => aTrazo(contornos(o.crudo ? f : tres(f, l.W, l.H), l.W, l.H, n, -1), { X0: l.x0, Y0: l.y0, paso: 1 / l.e, esc: o.esc ?? 1, curva: o.curva, tol: ([x]) => tol * (1 + 0.5 * trasChat(x)), areaMin: ([x]) => area * (1 + trasChat(x)) })
const fuera = l => l.tono.map((v, i) => (l.masa[i] ? v : -1))

// A strip of bank as wide as half the scene, drawn twice: a knoll for the pagoda and thinner woods towards the ends.
const FRANJA = 810
const RIBAZO = x => 5 + 19 * g(x, 330, 120) + 10 * g(x, 60, 110) + 7 * g(x, 640, 90)
const orillaY = x => AGUA + 1.6 * Math.sin((x * 2 * Math.PI) / FRANJA + 0.6) + 1.2 * Math.sin((x * 10 * Math.PI) / FRANJA)
const MONTE = x => 0.95 * g(x, 170, 130) + 0.7 * g(x, 440, 64) + 0.5 * g(x, 668, 60) + 0.3 * g(x, 760, 30) + 0.14
const PAGODA_X = 322
function orilla() {
  const v = vivero(-30, 545, 880, 112, 4, 71), { l, al, r, n } = v
  for (const d of [1, 0.5, 0.1]) for (let x = -16; x < 836; ) {
    const m = MONTE(x) * (1 + 0.35 * fbm(n, x / 60, d * 5, 2)), y = orillaY(x) - RIBAZO(x) * d - 1, h = (12 + 46 * m) * al(0.72, 1.2), claro = Math.abs(x - PAGODA_X) < 30 && d < 0.9
    const especie = fbm(n, x / 46, 30 + d * 3, 2) + al(-0.12, 0.12)
    if (!claro && r() < 0.35 + m) { if (especie > 0.04 && h > 20) v.cedro(x, y, h * 1.25); else v.frondoso(x, y, h * 0.8, al(0.45, 0.62)) }
    x += h * al(0.24, 0.56) + (r() < 0.16 ? 14 * (1 - m) : 0)
  }
  for (const [x, h, d] of [[244, 29, 1], [566, 24, 1], [596, 17, -1], [716, 27, -1]]) v.pino(x, orillaY(x) - 1, h, d)
  for (let X = 0; X < l.W; X++) { const x = X / l.e - 30, y1 = orillaY(x), y0 = y1 - RIBAZO(x) * (0.5 + 0.46 * g(x, PAGODA_X, 56)) - 1.5 * fbm(n, x / 9, 3, 2); for (let Y = Math.max(0, Math.round((y0 - 545) * l.e)); Y < (y1 - 545) * l.e; Y++) { const c = Y * l.W + X; if (!l.masa[c]) { l.masa[c] = 1; l.tono[c] = 0.3 } } }
  const f = fuera(l)
  return { masa: T(l, l.masa, 0.5, 8, 1), medio: T(l, f, cuantil(l, l.tono, l.masa, 0.58), 62, 1.9), luz: T(l, f, cuantil(l, l.tono, l.masa, 0.86), 20, 1.4) }
}
// Low shrubs that hide the foot of the pagoda and the houses.
function setos() {
  const v = vivero(280, 612, 1110, 40, 4, 83), { l, al } = v
  for (const [x, y, k] of [[288, 629, 1], [298, 628, 0.8], [345, 628, 0.9], [354, 630, 1.15], [364, 632, 0.7], [1196, 642, 0.9], [1238, 643, 1], [1246, 643, 0.7], [1287, 643, 1], [1326, 643, 1.1], [1334, 643, 0.7], [1374, 643, 1]]) v.mata(x, y - 2, 6.4 * k * al(0.9, 1.2), 3.8 * k, 0.45)
  const f = fuera(l)
  return { masa: T(l, l.masa, 0.5, 4, 0.6), luz: T(l, f, cuantil(l, l.tono, l.masa, 0.66), 3, 0.6) }
}
// Cherry groves: five steps of bloom, as uneven stands on the bank and one climbing the hill.
const CEREZOS_L = [[4, 5, 42, 1], [34, 0, 27, 3], [196, 12, 30, 2], [226, 2, 22, 4], [392, 14, 26, 3], [416, 4, 50, 0], [460, 1, 36, 0], [494, 9, 24, 2], [516, 0, 31, 1], [548, 1, 19, 4], [640, 0, 27, 1], [662, 2, 19, 3], [846, 3, 22, 4], [872, 0, 33, 2], [984, 1, 23, 3], [1008, 3, 40, 1], [1046, 0, 27, 4], [1092, 9, 30, 2], [1118, 1, 52, 0], [1160, 0, 34, 1], [1186, 2, 22, 3], [1242, 11, 25, 3], [1330, 9, 34, 0], [1400, 1, 28, 4], [1450, 1, 44, 1], [1490, 7, 30, 2], [1556, 2, 46, 0], [1600, 8, 32, 3]]
function bosquetes() {
  const base = vivero(-20, 590, 1640, 64, 4, 91), etapas = Array.from({ length: 5 }, (_, i) => vivero(-20, 590, 1640, 64, 4, 95 + i))
  for (const [x, alza, h, e] of CEREZOS_L) {
    const y = orillaY(x) - alza - 1, al = base.al, inc = al(-0.12, 0.12)
    const cima = [x + inc * h, y - h * 0.42]
    base.palo([[x, y + 1], cima], h * 0.045, h * 0.03)
    for (const a of [-0.95, -0.2, 0.75]) { const L = h * al(0.36, 0.5); base.palo([cima, [cima[0] + Math.sin(a) * L * 0.55, cima[1] - Math.cos(a) * L * 0.5], [cima[0] + Math.sin(a * 1.15) * L, cima[1] - Math.cos(a * 1.15) * L]], h * 0.024, 0.22) }
    const v = etapas[e], w = h * v.al(0.5, 0.66)
    for (const [a, b, k] of [[-0.72, 0.5, 0.4], [0.7, 0.52, 0.42], [0.05, 0.52, 0.5], [-0.36, 0.74, 0.44], [0.34, 0.78, 0.4], [v.al(-0.2, 0.2), 0.92, 0.3]]) v.mata(x + inc * h * b + a * w, y - b * h, w * k * v.al(1, 1.25), h * k * 0.44, 0.44 + 0.3 * (b - 0.6) + 0.1 * a * Math.sign(LUNA - x))
  }
  const tonos = etapas.map(({ l }) => { const f = fuera(l); return [T(l, l.masa, 0.5, 6, 0.9), T(l, f, cuantil(l, l.tono, l.masa, 0.66), 11, 1.05)] })
  return { ramas: T(base.l, base.l.masa, 0.42, 3, 0.95), etapas: tonos }
}

// ---------- Clouds ----------

const BANCOS = [
  { x: 900, y: 304, w: 620, alto: 96, bajo: 26, sem: 37, esc: 0.8, L: [-0.75, 0.55, 0.3], cumbres: [[952, 50, 5], [1030, 60, 13], [1110, 60, 24], [1180, 50, 44], [1240, 50, 62], [1306, 54, 32], [1370, 50, 15], [1436, 50, 6]] },
  { x: 560, y: 482, w: 560, alto: 40, bajo: 18, sem: 46, esc: 0.46, L: [-0.75, 0.6, 0.3], cumbres: [[612, 34, 4], [664, 34, 10], [706, 26, 6], [905, 34, 7], [950, 34, 17], [992, 28, 10], [1048, 34, 5]] },
  { x: 430, y: 372, w: 330, alto: 44, bajo: 18, sem: 71, esc: 0.5, L: [-0.75, 0.6, 0.3], cumbres: [[474, 26, 5], [520, 32, 14], [562, 30, 24], [604, 28, 13], [660, 36, 6], [710, 30, 3]] },
  { x: -40, y: 512, w: 300, alto: 40, bajo: 18, sem: 52, esc: 0.5, L: [0.5, 0.7, 0.4], cumbres: [[20, 50, 14], [84, 44, 22], [140, 40, 12], [205, 44, 6]] },
]

// ---------- Water and moss ----------

const RIBERA_I = [[-40, 702], [70, 697], [190, 702], [300, 706], [420, 704], [540, 713], [660, 722], [780, 720], [900, 728], [1000, 738], [1078, 752], [1124, 772], [1143, 796], [1141, 818], [1154, 842], [1149, 868], [1134, 890], [1141, 916], [1130, 944], [1112, 966], [1118, 1010]]
const RIBERA_D = [[1640, 716], [1572, 722], [1500, 732], [1448, 750], [1424, 776], [1436, 798], [1427, 822], [1438, 842], [1419, 868], [1426, 898], [1444, 920], [1436, 948], [1456, 1010]]
const cruza = (pts, x, k = 0) => { const i = pts.findIndex((p, j) => j && (p[k] - x) * (pts[j - 1][k] - x) <= 0); if (i < 1) return NaN; const [a, b] = [pts[i - 1], pts[i]], t = (x - a[k]) / (b[k] - a[k] || 1); return a[1 - k] + (b[1 - k] - a[1 - k]) * t }
const HORIZONTE = 560
// Breeze on the lake: long patches where the surface is ruffled, thinner with distance.
function agua() {
  const e = 1, l = { x0: -40, y0: 646, W: 1680, H: 360, e }, f = new Float32Array(l.W * l.H), n = ruido(131)
  for (let Y = 0; Y < l.H; Y++) for (let X = 0; X < l.W; X++) { const y = Y + l.y0, x = X - 40, p = 200 / (y - 600); f[Y * l.W + X] = y > 780 && (x < 1100 || x > 1470) ? -1 : fbm(n, (x * p) / 240, (p * 22), 3, 0.45) - 0.1 * sm(700, 760, y) }
  const t = (k, a) => aTrazo(contornos(f, l.W, l.H, k, -1), { X0: -40, Y0: 646, paso: 1, esc: 1, curva: true, tol: () => 1.1, areaMin: () => a })
  return { rizada: t(0.24, 330) }
}
function prado() {
  const e = 0.5, l = { x0: -40, y0: 690, W: 840, H: 162, e, masa: new Float32Array(840 * 162), tono: new Float32Array(840 * 162) }, [n1, n2] = [141, 142].map(ruido)
  const alt = (a, b) => 40 * fbm(n1, a / 170, b / 74, 2, 0.4)
  for (let Y = 0; Y < l.H; Y++) for (let X = 0; X < l.W; X++) {
    const x = X / e - 40, y = Y / e + 690, c = Y * l.W + X
    const bi = x < 1160 && y > cruza(RIBERA_I.slice(0, 12), Math.min(x, 1123)) + 3 && (x < 1100 || x < cruza(RIBERA_I.slice(11), Math.max(773, y), 1) - 5), bd = x > 1418 && y > (cruza([...RIBERA_D.slice(0, 5)], Math.max(1425, x)) || 0) + 3 && (y < 778 || x > cruza(RIBERA_D.slice(4), Math.min(1009, y), 1) + 5)
    if (!bi && !bd) { l.tono[c] = -1; continue }
    const f = 260 / (y - HORIZONTE), a = (x - 800) * f, b = 420 * f, d = 3
    const gx = (alt(a + d, b) - alt(a - d, b)) / (2 * d), gz = (alt(a, b + d) - alt(a, b - d)) / (2 * d)
    l.masa[c] = 1
    l.tono[c] = 0.5 - gx * 0.5 * Math.max(-1, Math.min(1, (x - LUNA) / 300)) + gz * 0.62 + 0.1 * fbm(n2, a / 46, b / 15, 3, 0.5) + 0.13 * g(x, 330, 330) * sm(860, 720, y)
  }
  const s = l.tono.map(v => (v < 0 ? -9 : 1 - v))
  const t = (h, q, a, tol) => aTrazo(contornos(h, l.W, l.H, cuantil(l, h, l.masa, q), -1), { X0: -40, Y0: 690, paso: 2, esc: 1, curva: true, tol: ([, y]) => tol * (0.5 + (y - 690) / 180), areaMin: ([x, y]) => a * (0.35 + (y - 690) / 110) * (1 + 0.6 * trasChat(x)) })
  return { luz: t(l.tono, 0.66, 1000, 5.5), brillo: t(l.tono, 0.88, 620, 5), sombra: t(s, 0.74, 1300, 5.5) }
}

const piedra = o => { const { masa, medio, claro } = roca({ luz: [-0.62, 0.7, 0.34], liso: true, ...o }); return [masa, medio, claro] }
const piedras = () => [
  piedra({ w: 92, h: 34, sem: 3, techo: 0.5, hundida: 62, bloques: [[-0.06, 0.8, 1], [0.27, 0.5, 0.66, 0.1]] }),
  piedra({ w: 100, h: 31, sem: 21, planos: 10, techo: 0.55, hundida: 56, bloques: [[-0.1, 0.8, 1], [0.24, 0.6, 0.74, 0.1]] }),
  piedra({ w: 84, h: 38, sem: 12, planos: 9, techo: 0.44, hundida: 66, bloques: [[0.04, 0.84, 1], [-0.3, 0.46, 0.6, 0.12]] }),
]

const PIEZAS = { VOLCAN: volcan, CERROS: cerros, ORILLA: orilla, SETOS: setos, PIEDRAS: piedras, BOSQUETES: bosquetes, NUBES: () => nubes(BANCOS), AGUA: agua, PRADO: prado, RIBERA_I: () => RIBERA_I, RIBERA_D: () => RIBERA_D }

export { vivero }

if (import.meta.main) {
const ruta = join(ROOT, 'hooks', 'cerezos-relieve.ts'), pide = process.argv.slice(2)
const M = pide.length && existsSync(ruta) ? { ...(await import(pathToFileURL(ruta))) } : {}
for (const [k, f] of Object.entries(PIEZAS)) if (!pide.length || pide.includes(k)) M[k] = limpia(f())
writeFileSync(ruta, `// Generado por tools/cerezos.mjs; no editar a mano.\n${Object.keys(PIEZAS).filter(k => M[k]).map(k => `export const ${k}${k.startsWith('RIBERA') ? ': [number, number][]' : ''} = ${ts(M[k])}\n`).join('')}`.replaceAll('\n', '\r\n'))
for (const [k, v] of Object.entries(M)) console.log(k.padEnd(10), peso(v), typeof v === 'object' ? Object.entries(v).map(([q, d]) => `${q} ${Array.isArray(d) ? d.map(peso).join('+') : peso(d)}`).join('  ').slice(0, 200) : '')
}
