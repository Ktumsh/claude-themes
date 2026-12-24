// node tools/fragua.mjs [piece...]  Rebuilds hooks/fragua-relieve.ts: the anvil, its stump, the quenching tub, the masonry, the timber,
// the coal, the fire and the winter outside the Forge, modelled in simple 3D and traced as flat outlines. With names, only those pieces.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, fbm, macizo, mulberry, relieve, ruido, suave } from './terreno.mjs'

const n3 = v => { const m = Math.hypot(...v) || 1; return v.map(q => q / m) }
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mz = (a, b, t) => a + (b - a) * t
const paso = (a, b, v) => suave((v - a) / (b - a))
const enL = (p, x) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return mz(p[i - 1][1], p[i][1], (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1] }
const LUNA = [1494, 262]
const FUEGO = [251, 560]

// ---------- Fields and outlines ----------

const lienzo = (x0, y0, w, h, e) => { const W = Math.round(w * e), H = Math.round(h * e); return { x0, y0, e, W, H, nuevo: (v = 0) => new Float32Array(W * H).fill(v), masa: new Float32Array(W * H) } }
const cada = (l, f) => { for (let Y = 0; Y < l.H; Y++) for (let X = 0; X < l.W; X++) f(Y * l.W + X, (X + 0.5) / l.e + l.x0, (Y + 0.5) / l.e + l.y0) }
const traza = (l, f, n, { area = 5, tol = 0.45, esc = 2, curva = false, signo = -1 } = {}) =>
  aTrazo(contornos(tres(f, l.W, l.H), l.W, l.H, n, signo), { X0: l.x0, Y0: l.y0, paso: 1 / l.e, esc, curva, tol: typeof tol === 'function' ? tol : () => tol, areaMin: () => area })
// Blur that ignores what lies outside the shape and spills a pixel over its edge, so no tone leaves a dark rim.
const relleno = (l, f, r) => { const s = desenfoque(f.map((v, i) => v * l.masa[i]), l.W, l.H, r), m = desenfoque(l.masa, l.W, l.H, r); return s.map((v, i) => (m[i] > 0.12 ? v / m[i] : -1)) }
// Nested tones: the outline, then one path for each level of light, and the side that looks at the fire.
const tonos = (l, niveles, o, fuego = 0.4) => {
  const f = relleno(l, l.frio, o.liso ?? 1), c = relleno(l, l.calor, (o.liso ?? 1) + 1)
  return { masa: traza(l, l.masa, 0.5, { ...o, curva: false }), ...Object.fromEntries(niveles.map((n, i) => [`t${i}`, traza(l, f, n, o)])), fuego: traza(l, c, fuego, { ...o, tol: o.tol * 2, area: o.area * 4 }) }
}

// ---------- Solids ----------

const INC = 0.2
const [CI, SI] = [Math.cos(INC), Math.sin(INC)]
// Moonlight comes in over the shoulder of the open door, firelight from the hearth on the left.
const FRIA = n3([0.66, 0.72, 0.12])
const CALIDA = n3([-0.86, 0.12, 0.5])
const une = (a, b, k) => { const h = lim(0.5 + (0.5 * (b - a)) / k); return mz(b, a, h) - k * h * (1 - h) }
const resta = (a, b, k) => -une(-a, b, k)
const losa = (x, y, z, a, b, c, r) => { const [p, q, s] = [Math.abs(x) - a + r, Math.abs(y) - b + r, Math.abs(z) - c + r]; return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r }

// Oblique view of a distance field d(x, y, z): x right, y up, z towards the viewer; the origin falls on [ox, oy] of the scene.
function solido(d, { caja: [x0, y0, w, h], o: [ox, oy], e = 2, lejos = 220, tono = () => 0, k = 0.8 }) {
  const l = lienzo(x0, y0, w, h, e)
  l.frio = l.nuevo(-1); l.calor = l.nuevo(-1)
  const g = (p, s = 0.35) => n3([0, 1, 2].map(i => { const a = [...p], b = [...p]; a[i] += s; b[i] -= s; return d(...a) - d(...b) }))
  const marcha = (p, dir, max, t = 2) => { let luz = 1; for (let i = 0; i < 46 && t < max; i++) { const q = d(p[0] + dir[0] * t, p[1] + dir[1] * t, p[2] + dir[2] * t); if (q < 0.15) return 0; luz = Math.min(luz, (9 * q) / t); t += Math.max(0.6, q * k) } return luz }
  cada(l, (i, sx, sy) => {
    const v = oy - sy, px = sx - ox
    let t = 0, hay = false, p
    for (let q = 0; q < 110 && t < 2 * lejos; q++) {
      p = [px, v * CI + (lejos - t) * SI, -v * SI + (lejos - t) * CI]
      const s = d(...p)
      if (s < 0.08) { hay = true; break }
      t += Math.max(0.05, s * k)
    }
    if (!hay) return
    const n = g(p), oc = [3, 8, 18].reduce((s, r) => s + lim(d(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r) / r), 0) / 3
    const pie = [p[0] + n[0], p[1] + n[1], p[2] + n[2]]
    l.masa[i] = 1
    l.frio[i] = 0.12 + 0.2 * oc + 0.12 * n[1] * oc + 0.6 * Math.max(0, punto(n, FRIA)) * (0.35 + 0.65 * marcha(pie, FRIA, 160)) + tono(p, n)
    l.calor[i] = Math.max(0, punto(n, CALIDA)) * (0.25 + 0.75 * marcha(pie, CALIDA, 160)) * oc
  })
  return l
}

const n1 = ruido(11), n2 = ruido(12), nb = ruido(13)
// London-pattern anvil: the face is 216 wide with its front edge at y 640, and the stump starts at the height -128.
const YUN = [1320, 630.6]
const DER = [[-128, 97], [-110, 95], [-106, 88], [-100, 74], [-92, 61], [-82, 52], [-72, 49], [-62, 51], [-54, 57], [-47, 68], [-40, 84], [-33, 101], [-28, 107], [-24, 108], [0, 108]]
const IZQ = [[-128, 97], [-110, 95], [-106, 88], [-100, 74], [-92, 62], [-82, 54], [-72, 52], [-62, 57], [-54, 67], [-47, 84], [-42, 102], [-39, 108], [0, 108]]
const HONDO = [[-128, 50], [-110, 49], [-104, 42], [-92, 32], [-78, 27], [-62, 28], [-48, 36], [-38, 45], [-32, 47], [0, 47]]
function dYunque(x, y, z) {
  const xr = enL(DER, y), xl = enL(IZQ, y), r = 2.2
  const [p, q, s] = [Math.max(x - xr, -xl - x) * 0.75 + r, Math.max(y, -128 - y) + r, (Math.abs(z) - enL(HONDO, y)) * 0.8 + r]
  let d = Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r
  d = une(d, losa(x + 113, y + 25, z, 14, 18, 43, 2), 2)
  const u = lim((-124 - x) / 92), ry = mz(18.5, 1.4, u ** 1.35), rz = mz(37, 1.6, u ** 1.2), yc = -7 - ry + 4 * u ** 2
  d = une(d, Math.max((Math.hypot((y - yc) / ry, z / rz) - 1) * Math.min(ry, rz) * 0.7, x + 116, -217 - x), 5)
  d = resta(d, Math.hypot(x, (y + 140) * 1.2) - 36, 3)
  d = Math.max(d, -losa(x - 88, y, z + 14, 6, 30, 6, 0.5), -(Math.hypot(x - 68, z + 22) - 3.2))
  return d + 0.35 * nb(x / 15, y / 11 + z / 17)
}
const yunque = () => tonos(solido(dYunque, { caja: [1096, 612, 342, 160], o: YUN, e: 2.5, k: 0.62, tono: ([x, y, z], n) => (n[1] > 0.8 && y > -3 ? 0.1 + 0.03 * fbm(n1, x / 26, z / 6, 2) : 0.045 * fbm(n2, x / 26, y / 18, 2)) }), [0.2, 0.29, 0.45, 0.6], { tol: 0.6, area: 30, liso: 1 }, 0.3)

// Oak stump with its bark, an iron hoop and the flare of the roots.
const BASE_T = -272
function dTronco(x, y, z) {
  const a = Math.atan2(x, z), r = Math.hypot(x, z), v = lim((y - BASE_T) / 144)
  const raiz = 32 * Math.exp(-(y - BASE_T) / 26) * (0.62 + 0.38 * Math.sin(a * 5 + 1.2))
  const surco = Math.abs(fbm(n1, a * 5 + 0.3 * n2(a * 3, y / 50), y / 210, 2, 0.35))
  const R = 99 + 5 * (1 - v) ** 2 + raiz + (6.5 * suave(surco * 4.5) - 5) * (y > -134 ? 0.4 : 1) + 1.5 * Math.sin(a * 3)
  const palo = Math.max((r - R) * 0.72, y + 128 - 2 * paso(0, 95, r), BASE_T - y)
  return Math.min(palo, Math.hypot(Math.max(Math.abs(r - 103.5) - 1.6, 0), Math.max(Math.abs(y + 157) - 6.5, 0)) - 0.8)
}
const tronco = () => tonos(solido(dTronco, { caja: [1168, 734, 304, 190], o: YUN, e: 2, k: 0.62, tono: ([x, y, z]) => (Math.abs(y + 157) < 8 && Math.hypot(x, z) > 102 ? 0.12 : -0.02) }), [0.17, 0.25, 0.36], { tol: 1.3, area: 90, liso: 2, curva: true, esc: 1 }, 0.34)

// Quenching tub: twenty-two staves, no two alike, and two hoops. The water is drawn by the scene.
const TINA = [1506, 716]
const DUELAS = Array.from({ length: 22 }, (_, i) => [1.1 * Math.sin(i * 12.9), 0.05 * Math.sin(i * 7.7 + 1), 2.2 * Math.sin(i * 5.3)])
function dTina(x, y, z) {
  const a = Math.atan2(x, z) + 0.12, r = Math.hypot(x, z), f = ((a / (2 * Math.PI) + 1) * 22) % 22, k = Math.floor(f), u = Math.abs(f - k - 0.5) * 2
  const R = 80 + (10 * y) / 176 + DUELAS[k][0] - 2.4 * lim((u - 0.84) / 0.16) ** 1.5
  const palo = Math.max((r - R) * 0.9, y - DUELAS[k][2] * 0.5, -176 - y)
  const hueco = Math.max(r - R + 8, -16 - y)
  const aro = q => Math.hypot(Math.max(Math.abs(r - (81.5 + (10 * q) / 176)) - 1.2, 0), Math.max(Math.abs(y - q) - 5.5, 0)) - 0.6
  return Math.min(Math.max(palo, -hueco), aro(-38), aro(-128))
}
const tina = () => tonos(solido(dTina, { caja: [1416, 690, 190, 220], o: TINA, e: 2, k: 0.8, tono: ([x, y, z]) => { const r = Math.hypot(x, z), a = Math.atan2(x, z) + 0.12, k = Math.floor(((a / (2 * Math.PI) + 1) * 22) % 22); return r > 81.4 + (10 * y) / 176 && (Math.abs(y + 38) < 7 || Math.abs(y + 128) < 7) ? 0.12 : DUELAS[k][1] + 0.03 * fbm(n2, a * 9, y / 60, 2) } }), [0.18, 0.27, 0.38, 0.54], { tol: 0.95, area: 34, liso: 1, esc: 1 }, 0.36)

// ---------- Winter outside ----------

// A spruce grown whorl by whorl: every bough is a sagging fan of needles with its own load of snow. Base at (0, 0).
function picea({ sem, alto, ancho, cargada = 0.72 }) {
  const e = 3, l = lienzo(-ancho * 1.4, -alto * 1.06, ancho * 2.8, alto * 1.25, e), r = mulberry(sem), al = (a, b) => a + r() * (b - a), nn = ruido(sem + 1)
  const z = l.nuevo(-1e9), nieve = l.nuevo(), luz = l.nuevo(-1), L = n3([0.8, 0.46, 0.3])
  const pinta = (x, y, zz, n, blanco, t) => {
    const X = Math.floor((x - l.x0) * e), Y = Math.floor((-(y * CI) + zz * SI - l.y0) * e), Z = zz * CI + y * SI
    if (X < 0 || Y < 0 || X >= l.W || Y >= l.H || Y / e + l.y0 > 5 + 3 * nn(x / 9, 5)) return
    const c = Y * l.W + X
    if (Z < z[c]) return
    z[c] = Z; l.masa[c] = 1; nieve[c] = blanco; luz[c] = t + 0.5 * punto(n, L)
  }
  for (let y = 0; y < alto * 1.04; y += 0.3) { const R = mz(5.5, 0.25, y / alto) * (alto / 220); for (let a = 0; a < 3.15; a += 0.08) pinta(-Math.cos(a) * R, y, Math.sin(a) * R, [-Math.cos(a), 0, Math.sin(a)], 0, 0.12) }
  for (let v = 0.05; v < 0.95; v += (0.034 + 0.06 * v) * (alto > 200 ? 1 : 1.35) * al(0.75, 1.25)) {
    const y0 = alto * (1 - v), N = 4 + Math.round(4 * v), f0 = al(0, 6.28)
    for (let i = 0; i < N; i++) {
      const az = f0 + (i / N) * 6.283 + al(-0.3, 0.3), Lr = ancho * (0.05 + 0.98 * v ** 0.9) * al(0.7, 1.18), ca = Math.cos(az), sa = Math.sin(az)
      const cae = mz(0.25, -0.24, v) - 0.14 * r(), pesa = al(0.34, 0.62), sG = al(0, 90), yb0 = y0 + al(-0.012, 0.012) * alto
      for (let s = 0; s < 1; s += 0.36 / (Lr * e * 0.4)) {
        const Wd = (0.4 * Lr + 1) * Math.min(1, s / 0.24) * (1 - s) ** 0.62 + 0.4, yb = yb0 + Lr * (cae * s - pesa * s * s + 0.2 * s ** 4)
        for (let w = -Wd; w <= Wd; w += 0.28) {
          const q = Math.abs(w) / Wd, dedo = 0.5 + 0.5 * nn(sG + (s * Lr) / 4.4 + q * 1.4, w > 0 ? 3 : 9)
          if (q > 0.35 + 0.95 * dedo) continue
          const x = ca * s * Lr - sa * w, zz = sa * s * Lr + ca * w, y = yb - Math.abs(w) * (0.62 + 0.3 * dedo) - 1.6 * dedo
          const lado = Math.sign(w) * 0.5 * q, n = n3([-sa * lado + ca * 0.45 * s, 0.7, ca * lado + sa * 0.45 * s])
          pinta(x, y, zz, n, 0, -0.1 + 0.34 * s + 0.1 * dedo)
          if (dedo > 0.4) for (let h = 0; h < (1 + 7 * dedo * (0.35 + v)) * q; h += 0.3) pinta(x, y - h, zz, n, 0, -0.08 + 0.2 * s)
          const capa = cargada * (0.8 + 0.9 * nn(sG + (s * Lr) / 9, w / 9 + 40))
          if (s > 0.2 * v && q < capa) for (let h = 0; h < (3 * (1 - q / capa) + 0.8) * (0.5 + 0.6 * v); h += 0.3) pinta(x, y + h, zz, n, 1, 0.08 + 0.16 * s)
        }
      }
    }
  }
  const f = relleno(l, luz, 1), o = { tol: alto > 200 ? 1.1 : 1.25, esc: 1, area: alto > 200 ? 26 : 34 }
  return { masa: traza(l, l.masa, 0.5, { ...o, tol: 0.8 }), verde: traza(l, f.map((v, i) => (nieve[i] ? -1 : v)), 0.46, { ...o, area: 34 }), nieve: traza(l, desenfoque(nieve, l.W, l.H, 1), 0.46, o), luz: traza(l, f.map((v, i) => (nieve[i] ? v : -1)), 0.56, o) }
}
const piceas = () => { const [a, b] = [picea({ sem: 41, alto: 232, ancho: 66 }), picea({ sem: 97, alto: 146, ancho: 42 })]; return Object.fromEntries([...Object.entries(a).map(([k, v]) => [k + 'A', v]), ...Object.entries(b).map(([k, v]) => [k + 'B', v])]) }

// The range is raised at twice its size and halved once traced.
const mitad = (d, x0, y0) => d.split('M').slice(1).map(t => {
  const v = t.match(/-?\d+/g).map(Number), p = []
  let [x, y] = [0, 0]
  for (let i = 0; i < v.length; i += 2) { x += v[i]; y += v[i + 1]; p.push([x0 + x / 2, y0 + y / 2]) }
  return poli(p)
}).join('')
const RX = x => (x - 850) * 2
const CRESTA = [[850, 432], [884, 420], [914, 402], [940, 408], [972, 386], [1000, 392], [1034, 364], [1062, 352], [1094, 328], [1108, 322], [1128, 340], [1152, 352], [1176, 380], [1206, 392], [1240, 410], [1272, 404], [1300, 420], [1336, 428], [1370, 412], [1402, 418], [1440, 398], [1462, 392], [1490, 404], [1530, 414], [1590, 428]].map(([x, y], i) => [RX(x), 62 + 14 * Math.sin(i * 2.1), (560 - y) * 2.09])
function sierra() {
  const Yb = 560, cima = x => CRESTA.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m)), PE = 0.72
  const costilla = (x0, x1, z1, y1, dx = 0, k = 0.5) => { const c = cima(RX(x0)), x = RX(x1), h = (Yb - y1) * 2; return { p: [c, [c[0] + (x - c[0]) * 0.3 + dx, c[1] + (z1 - c[1]) * 0.3, h + (c[2] - h) * (k + 0.2)], [c[0] + (x - c[0]) * 0.65 - dx, c[1] + (z1 - c[1]) * 0.65, h + (c[2] - h) * k * 0.62], [x, z1, h]], s: PE } }
  const T = relieve({
    X0: 0, X1: 1480, D: 420, cel: 2, pend: 1, sem: 27, amp: 26, esc: 90, pasos: 40, K: 0.15, talud: 1.9, m: 0.5, dif: 0.1, A0: 1.2,
    aristas: [{ p: CRESTA, s: PE }, costilla(1108, 1050, 330, 508, 16, 0.56), costilla(1094, 1156, 340, 512, -14, 0.52), costilla(972, 934, 290, 508, 8), costilla(1034, 996, 280, 506, 8, 0.44), costilla(1176, 1226, 290, 510, -10, 0.46), costilla(1272, 1296, 270, 508, 8), costilla(1370, 1344, 270, 506, 8), costilla(1462, 1416, 320, 510, 12, 0.55), costilla(1462, 1514, 300, 510, -10)],
  })
  const M = macizo(T, {
    vista: { Y0: 0, Y1: 500, Yb: 560, inc: 0.36, zc: 62, paso: 2 }, foco: [RX(LUNA[0]), 520], corte: 420, fondo: 500,
    capas: { sombra: ['tono', 0.38, 1, 760, 3.5], luz: ['tono', 0.72, -1, 640, 3.4], roca: ['roca', 0.34, -1, 900, 3.8] }, borde: () => 1.6,
  })
  return Object.fromEntries(Object.entries(M).map(([k, d]) => [k, mitad(d, 850, 280)]))
}

// Far woods as one ragged mass that opens into clearings.
function pinar({ sem, base, alto, salto, tol, fondo, abre = 0, masa = false }) {
  const e = 3, l = lienzo(866, 430, 706, fondo - 430, e), r = mulberry(sem), al = (a, b) => a + r() * (b - a), nn = ruido(sem + 1)
  for (let x = 868; x < 1572; ) {
    const denso = 0.5 + 0.9 * fbm(nn, x / 60, 3, 2)
    if (denso > abre * 3.4) {
      const h = alto * (0.42 + 0.62 * denso) * (0.6 + 0.8 * r() ** 1.5), w = h * al(0.17, 0.24), y0 = base(x), ramas = Math.max(3, Math.round(h / al(3.4, 5)))
      for (let v = 0; v <= h + 5; v += 1 / e) {
        const k = (Math.min(v, h) / h) * ramas, t = k - Math.floor(k), a = Math.max(0.35, (Math.min(v, h) / h) ** 0.85 * w * (0.5 + 0.5 * t))
        for (let u = -a; u <= a; u += 1 / e) { const X = Math.round((x + u - l.x0) * e), Y = Math.round((y0 - h + v - l.y0) * e); if (X >= 0 && Y >= 0 && X < l.W && Y < l.H) l.masa[Y * l.W + X] = 1 }
      }
    }
    x += salto * al(0.45, 1.5) * (1.5 - 0.6 * denso)
  }
  if (masa) for (let X = 0; X < l.W; X++) for (let Y = Math.round((base(X / e + l.x0) - alto * 0.3 - l.y0) * e); Y < l.H; Y++) l.masa[Y * l.W + X] = 1
  return traza(l, l.masa, 0.5, { esc: 1, tol, area: 8 })
}
const L1 = x => 500 + 5 * Math.sin(x / 71) + 4 * Math.sin(x / 31 + 1)
const L2 = x => 546 + 9 * Math.sin(x / 97 + 2.2) + 3 * Math.sin(x / 37)
const L3 = x => 590 + 7 * Math.sin(x / 118 + 0.6) + 3 * Math.sin(x / 43 + 2)
const bosque = () => ({ lejos: pinar({ sem: 3, base: x => L1(x) + 4, alto: 34, salto: 6, tol: 1.1, fondo: 512, masa: true }), cerca: pinar({ sem: 19, base: x => L2(x) + 4, alto: 62, salto: 13, tol: 1.3, fondo: 560, abre: 0.17 }) })

// Drifts: a wind-worn surface seen in perspective, one per hill, under a low Moon.
function nieve() {
  const l = lienzo(866, 494, 706, 224, 1.5), f = l.nuevo(), nn = [ruido(301), ruido(302), ruido(303), ruido(304)]
  const alto = (k, u, v) => 30 * fbm(nn[k], u / 330 + v / 420, v / 105, 2, 0.35)
  cada(l, (i, x, y) => {
    const k = y > L3(x) ? 2 : y > L2(x) ? 1 : 0, cresta = [L1, L2, L3][k](x), d = Math.max(6, y - 462), u = ((x - 1219) * 170) / d, v = 34000 / d
    const h = alto(k, u, v), hx = (alto(k, u + 2, v) - h) / 2, hv = (alto(k, u, v + 2) - h) / 2
    const sig = [L2, L3, () => 760][k](x)
    if (y < L2(x) + 3) return void (f[i] = 0.5)
    f[i] = 0.5 - 1.3 * hx * 0.9 + 0.7 * hv + 0.16 * Math.exp(-(y - cresta) / 5) - 0.3 * Math.exp((y - sig) / 12) + 0.1 * paso(1180, 1560, x)
  })
  l.masa.fill(1)
  const g = desenfoque(f, l.W, l.H, 4), o = { esc: 1, curva: true, tol: 1.5, area: 620 }
  return { sombra: traza(l, g, 0.42, { ...o, signo: 1 }), luz: traza(l, g, 0.57, o), brillo: traza(l, g, 0.66, { ...o, tol: 2 }) }
}

// High veils drawn out by the wind, thicker near the Moon.
function velos() {
  const l = lienzo(866, 164, 706, 190, 1), f = l.nuevo(), a = ruido(71), b = ruido(72)
  cada(l, (i, x, y) => { const s = x + y * 1.4, w = 14 * fbm(a, x / 90, y / 40, 2); f[i] = fbm(b, s / 230, (y + w) / 26, 4, 0.5) * 1.2 + 0.24 * Math.exp(-(((x - 1470) / 190) ** 2) - ((y - 292) / 44) ** 2) + 0.2 * Math.exp(-(((x - 985) / 150) ** 2) - ((y - 236) / 34) ** 2) - 0.34 * suave((214 - y) / 40) - 0.26 * suave((y - 318) / 30) })
  const o = { esc: 1, curva: true, tol: 1.3, area: 320 }
  return { a: traza(l, f, 0.2, o), b: traza(l, f, 0.34, { ...o, area: 520 }) }
}

// ---------- Fire ----------

// A bed of coals burns wide and low: many short tongues lean on each other and one or two break away. Origin on top of the coal.
const LENGUAS = [[4, 24, 148, 0.4], [-30, 20, 104, 2.1], [34, 19, 116, 4], [-60, 15, 66, 5.1], [62, 14, 72, 1.2], [-12, 15, 122, 3.2], [18, 13, 92, 5.8], [-82, 9, 34, 0.8], [82, 9, 36, 2.6]]
function llama(fase) {
  const l = lienzo(-104, -176, 208, 204, 2), f = l.nuevo(), a = ruido(5), b = ruido(6)
  cada(l, (i, x0, y0) => {
    const y = -y0 + 6, k = Math.max(0, y) / 100
    const x = x0 + (4 + 13 * k) * a(x0 / 40, y / 34 - fase * 2) + 4 * k * b(x0 / 13, y / 15 - fase * 3.6)
    let t = 0
    for (const [c, an, al, f0] of LENGUAS) {
      const v = y / (al * (1 + 0.14 * Math.sin(fase * 6.283 + f0)))
      if (v > 1.1) continue
      const eje = c * (1 - 0.34 * lim(v * 1.1)) + 8 * v * Math.sin(v * 3.4 + f0 + fase * 6.283), gr = an * (0.75 + 0.6 * Math.sin(Math.PI * lim(0.2 + v * 0.6))) * Math.max(0, 1 - v) ** 0.6
      t = Math.max(t, (1 - (Math.abs(x - eje) / Math.max(0.6, gr)) ** 2) * (1.1 - 0.74 * v))
    }
    t *= 1 - 0.34 * suave((Math.abs(x0) - 34) / 40)
    f[i] = t + 0.13 * fbm(b, x0 / 14, y / 26 - fase * 3, 3) * suave(y / 30) - 0.25 * suave((Math.abs(x0) - 70) / 30) * suave(-y / 20 + 1)
  })
  return [[0.14, 30], [0.5, 26], [0.78, 24]].map(([n, area]) => traza(l, f, n, { esc: 1, curva: true, tol: 1, area }))
}
const llamas = () => Object.fromEntries([0, 1, 2].flatMap(k => llama(k / 3).map((d, j) => ['rnb'[j] + k, d])))

// Steam from the quench: billows with a lit crown and torn edges, over a halo drawn by the scene.
function vapor() {
  const M = {}
  for (const [k, sem] of [401, 467].entries()) {
    const l = lienzo(-170, -140, 340, 280, 1), f = l.nuevo(), luz = l.nuevo(-1), [a, b, c] = [ruido(sem), ruido(sem + 1), ruido(sem + 2)], r = mulberry(sem)
    const bolas = Array.from({ length: 11 }, (_, i) => { const t = r() * 6.283, d = Math.sqrt(r()); return [Math.cos(t) * d * 96, Math.sin(t) * d * 64 + (i % 3) * 8, 26 + r() * 30] })
    cada(l, (i, x, y) => {
      const u = x + 34 * fbm(a, x / 70, y / 60, 4), v = y + 34 * fbm(b, x / 70, y / 60, 4)
      f[i] = Math.log(1 + bolas.reduce((m, [p, q, R]) => m + 2.4 * Math.exp(-((u - p) ** 2 + (v - q) ** 2) / (R * R)), 0)) + 0.5 * fbm(c, x / 34, y / 30, 4) - 0.75 * suave((Math.hypot(x / 150, y / 118) - 0.55) / 0.45)
    })
    const g = desenfoque(f, l.W, l.H, 4)
    cada(l, i => { const q = Math.min(l.W * (l.H - 7) - 7, Math.max(l.W * 6 + 6, i)); luz[i] = f[i] > 0.4 ? (g[q + l.W * 6] - g[q - l.W * 6]) * 0.9 + (g[q - 6] - g[q + 6]) * 0.6 : -1 })
    const o = { esc: 1, curva: true, tol: 1.3, area: 160 }
    Object.assign(M, { ['a' + k]: traza(l, f, 0.36, o), ['b' + k]: traza(l, f, 0.86, o), ['l' + k]: traza(l, luz, 0.24, o) })
  }
  return M
}

const corta = (pol, f) => pol.flatMap((p, i) => { const q = pol[(i + 1) % pol.length], [a, b] = [f(p), f(q)], o = a >= 0 ? [p] : []; if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push([mz(p[0], q[0], t), mz(p[1], q[1], t)]) } return o })
// Lumps of coal cut from a few planes; every visible face is an exact polygon.
function trozo(r, cx, cy, rx, ry) {
  const al = (a, b) => a + r() * (b - a)
  const P = [[al(-0.35, 0.35), -0.95, 0.5, al(0.72, 0.9)], ...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283 + al(-0.35, 0.35), b = al(0.15, 1); return [Math.cos(a), Math.sin(a) * 0.9, b, al(0.8, 1.05)] }), [al(-0.3, 0.3), al(0, 0.3), 1, al(0.62, 0.8)]].map(([x, y, z, d]) => { const [a, b, c] = n3([x, y, z]); return [a, b, c, d] })
  const cuadro = [[-2, -2], [2, -2], [2, 2], [-2, 2]]
  let todo = cuadro
  // Outline: where front and back halves meet, taken as the planes cut at z = 0.
  for (const [a, b, , d] of P) if (Math.hypot(a, b) > 0.35) todo = corta(todo, ([x, y]) => d - a * x - b * y)
  const enPx = pol => pol.map(([x, y]) => [cx + x * rx, cy + y * ry])
  const caras = P.map((p, i) => { let c = todo; for (const [j, q] of P.entries()) if (j !== i && c.length > 2) c = corta(c, ([x, y]) => (q[3] - q[0] * x - q[1] * y) / q[2] - (p[3] - p[0] * x - p[1] * y) / p[2]); return { n: p, pol: enPx(c) } }).filter(c => c.pol.length > 2)
  return { todo: enPx(todo), caras }
}
const enteros = p => p.map(([x, y]) => [Math.round(x), Math.round(y)]).filter((q, i, a) => { const b = a[(i + a.length - 1) % a.length]; return q[0] !== b[0] || q[1] !== b[1] })
const poli = p0 => { const p = enteros(p0); if (p.length < 3) return ''; let [x, y] = p[0]; return `M${x} ${y}l` + p.slice(1).map(([a, b]) => { const s = `${a - x}${b - y < 0 ? '' : ' '}${b - y}`; [x, y] = [a, b]; return s }).join(' ').replace(/ -/g, '-') + 'z' }
const areaP = p => Math.abs(p.reduce((s, [a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return s + a * d - c * b }, 0)) / 2
const MESA = 602
// Five courses of coal, one for each hour; every lump keeps its body, the faces under the cool light and the ones over the embers.
function carbon() {
  const r = mulberry(5077), al = (a, b) => a + r() * (b - a), M = {}
  ;[226, 196, 160, 118, 70].forEach((w, k) => {
    const n = Math.round(w / 18.5), L = Array.from({ length: n }, (_, i) => {
      const u = (i + 0.5) / n - 0.5, t = trozo(r, FUEGO[0] + u * w + al(-4, 4), MESA - 8 - k * 17 - (0.25 - u * u) * (8 + 11 * k) + (k ? al(-9, 8) : al(-3, 4)), al(10, 17), al(9, 15))
      const junta = f => t.caras.filter(c => areaP(c.pol) > 9 && f(c.n)).map(c => poli(c.pol)).join('')
      return { canto: Math.abs(u) + al(0, 0.12), d: [poli(t.todo), junta(([, b, c]) => b < -0.45 || (b < -0.1 && c > 0.8)), junta(([, b]) => b > 0.42)] }
    }).sort((a, b) => a.canto - b.canto)
    M['c' + k] = L.map(q => q.d.join('_')).join('|')
  })
  return M
}

// Coal in the bin of the readout: one heap seen over its front board. Origin on the left end of the board.
function cajon() {
  const r = mulberry(6121), al = (a, b) => a + r() * (b - a), d = ['', '', '']
  for (const [k, n] of [[2, 3], [1, 5], [0, 7]]) for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, w = [156, 128, 84][k], t = trozo(r, 88 + (u - 0.5) * w + al(-4, 4), -k * 11 + 3 - 9 * (0.25 - (u - 0.5) ** 2) * 4 + al(-3, 3), al(13, 18), al(10, 14))
    d[0] += poli(t.todo)
    for (const c of t.caras) if (areaP(c.pol) > 9) { if (c.n[1] < -0.45 || (c.n[1] < -0.1 && c.n[2] > 0.8)) d[1] += poli(c.pol); else if (c.n[0] > 0.42) d[2] += poli(c.pol) }
  }
  return { cuerpo: d[0], cara: d[1], filo: d[2] }
}

// ---------- Masonry and timber ----------

// Rubble courses: worn corners, a cool edge on top and a warm one towards the hearth.
function sillares(r, S, y0, y1, alto, ancho, lados, { salta = () => false, tosca = 1, tapado = v => v } = {}) {
  const al = (a, b) => a + r() * (b - a)
  for (let y = y0; y < y1 - 6; ) {
    let h = Math.round(alto * al(0.74, 1.3))
    if (y1 - y - h < alto * 0.6) h = y1 - y
    const [[a0, b0], [a1, b1]] = [lados(y), lados(y + h)]
    for (let u = 0; u < 1; ) {
      let v = u + (ancho * al(0.55, 1.6)) / (b0 - a0)
      if (1 - v < (ancho * 0.45) / (b0 - a0)) v = 1
      const X = (k, t) => mz(mz(a0, b0, k), mz(a1, b1, k), t), g = () => al(1.2, 3), c = () => al(2.5, 6.5) * tosca
      const [q0, q1, q2, q3] = [[X(u, 0) + g(), y + g()], [X(v, 0) - g(), y + g()], [X(v, 1) - g(), y + h - g()], [X(u, 1) + g(), y + h - g()]]
      u = v
      if (salta((q0[0] + q1[0]) / 2, y + h / 2)) continue
      const hacia = (p, q, d) => { const m = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * d) / m, p[1] + ((q[1] - p[1]) * d) / m] }
      const p = [hacia(q0, q1, c()), hacia(q1, q0, c()), hacia(q1, q2, c()), hacia(q2, q1, c()), hacia(q2, q3, c()), hacia(q3, q2, c()), hacia(q3, q0, c()), hacia(q0, q3, c())]
      S.t[Math.floor(r() * 4)] += poli(p)
      const centro = [(q0[0] + q2[0]) / 2, (q0[1] + q2[1]) / 2], borde = (a, b, g1) => { const n = n3([-(b[1] - a[1]), b[0] - a[0], 0]); const s = Math.sign((centro[0] - a[0]) * n[0] + (centro[1] - a[1]) * n[1]); return poli([a, b, [b[0] + n[0] * s * g1 * 0.6, b[1] + n[1] * s * g1 * 0.6], [a[0] + n[0] * s * g1, a[1] + n[1] * s * g1]]) }
      if (r() < 0.48) S.luz += borde(p[0], p[1], al(2, 3.4))
      if (r() < (tosca === 1 ? 0.34 : 0.5)) S.sombra += borde(p[5], p[4], al(2.6, 4.6))
      const d = Math.hypot(FUEGO[0] - centro[0], FUEGO[1] - centro[1])
      if (d < 330 && r() < 0.8 && !(Math.abs(centro[0] - 252) < 84 && centro[1] > 712)) {
        // The side that faces the hearth, cut a little askew; what falls behind the hearth is left out.
        const a0 = Math.atan2(FUEGO[1] - centro[1], FUEGO[0] - centro[0]), a = Math.round(a0 / (Math.PI / 2)) * (Math.PI / 2) + al(-0.2, 0.2), w = [Math.cos(a), Math.sin(a)], m = Math.max(...p.map(q => (q[0] - centro[0]) * w[0] + (q[1] - centro[1]) * w[1])) * al(0.15, 0.6)
        S.fuego += poli(tapado(corta(p, ([x, y]) => (x - centro[0]) * w[0] + (y - centro[1]) * w[1] - m)))
      }
    }
    y += h
  }
}
const junta = f => { const S = { t: ['', '', '', ''], luz: '', sombra: '', fuego: '' }; f(S); return { t0: S.t[0], t1: S.t[1], t2: S.t[2], t3: S.t[3], luz: S.luz, sombra: S.sombra, fuego: S.fuego } }
const LADOS_H = y => (y < 330 ? [mz(164, 88, paso(60, 330, y)), mz(338, 412, paso(60, 330, y))] : [84, 416])
const muro = () => { const r = mulberry(8812); return junta(S => { sillares(r, S, 104, 700, 43, 84, () => [412, 560], { tapado: v => corta(v, ([x, y]) => x - (y < 326 ? LADOS_H(y)[1] + 3 : y < 376 ? 431 : y < 600 ? 403 : 446)) }); sillares(r, S, 112, 170, 40, 92, () => [560, 846], { tosca: 2 }); sillares(r, S, 104, 700, 39, 66, () => [-14, 92], { tapado: v => corta(v, ([x, y]) => (y < 326 ? LADOS_H(y)[0] - 3 : y < 376 ? 69 : y < 600 ? 99 : 56) - x) }) }) }
const hogar = () => { const r = mulberry(4471); return junta(S => { sillares(r, S, 90, 330, 39, 74, LADOS_H); sillares(r, S, 368, 602, 44, 40, () => [101, 134], { tosca: 0.8 }); sillares(r, S, 368, 602, 44, 40, () => [368, 401], { tosca: 0.8 }); for (const [y0, y1, lados] of [[644, 738, y => [mz(66, 58, (y - 644) / 240), mz(436, 444, (y - 644) / 240)]], [738, 884, y => [mz(66, 58, (y - 644) / 240), 186]], [738, 884, y => [318, mz(436, 444, (y - 644) / 240)]]]) sillares(r, S, y0, y1, 48, 92, lados) }) }

// Grain of an old beam: long fibres that part around the knots.
function veta({ sem, w, h, nudos, esc = 1, fibra = 5, largo = 130, tol = 0.8, area = 40, niveles = [0.62, 0.36] }) {
  const l = lienzo(0, 0, w, h, w > 600 ? 0.75 : 2), f = l.nuevo(), a = ruido(sem), b = ruido(sem + 1)
  cada(l, (i, x, y) => {
    let v = y + 6 * fbm(a, x / largo, y / 60, 2)
    let nudo = 0
    for (const [nx, ny, R] of nudos) { const d = Math.hypot((x - nx) / 2.6, y - ny); v += Math.sign(y - ny || 1) * R * 0.9 * Math.exp(-d / R); nudo = Math.max(nudo, Math.exp(-((d / R) ** 2) * 3.2)) }
    f[i] = 0.5 + 0.42 * fbm(b, x / largo, v / fibra, 3, 0.5) * 2 - nudo * 0.7
  })
  const o = { esc, curva: true, tol, area }
  return { clara: traza(l, f, niveles[0], o), oscura: traza(l, f, niveles[1], { ...o, signo: 1 }) }
}
const maderas = () => {
  const [v, t] = [veta({ sem: 501, w: 1640, h: 94, nudos: [[210, 40, 7], [900, 60, 8], [1330, 30, 7]], fibra: 13, largo: 420, area: 800, tol: 2, niveles: [0.68, 0.34] }), veta({ sem: 521, w: 176, h: 190, nudos: [[38, 62, 4.5], [140, 150, 5]], fibra: 9, largo: 130, area: 120, tol: 1.3, niveles: [0.68, 0.35] })]
  return { vigaClara: v.clara, vigaOscura: v.oscura, tablaClara: t.clara, tablaOscura: t.oscura }
}

// ---------- Output ----------

const TODO = { YUNQUE: yunque, TRONCO: tronco, TINA: tina, PICEAS: piceas, SIERRA: sierra, BOSQUE: bosque, NIEVE: nieve, VELOS: velos, LLAMAS: llamas, VAPOR: vapor, CARBON: carbon, CAJON: cajon, MURO: muro, HOGAR: hogar, MADERAS: maderas }
if (!isMainThread) parentPort.postMessage(TODO[workerData]())
else {
  const RUTA = join(ROOT, 'hooks', 'fragua-relieve.ts'), pide = process.argv.slice(2).map(v => v.toUpperCase())
  const M = pide.length && existsSync(RUTA) ? { ...(await import(pathToFileURL(RUTA).href)) } : {}
  await Promise.all(Object.keys(TODO).filter(k => !pide.length || pide.includes(k)).map(k => new Promise((ok, mal) => new Worker(fileURLToPath(import.meta.url), { workerData: k }).on('message', v => { M[k] = v; ok() }).on('error', mal))))
  const orden = Object.keys(TODO).filter(k => M[k])
  console.log(orden.map(n => `${n} ${Object.values(M[n]).join('').length}: ${Object.entries(M[n]).map(([k, v]) => `${k} ${v.length}`).join(' ')}`).join('\n'), '\n=', orden.reduce((s, n) => s + Object.values(M[n]).join('').length, 0))
  writeFileSync(RUTA, `// Generado por tools/fragua.mjs; no editar a mano.\n${orden.map(n => `export const ${n} = {\n${Object.entries(M[n]).map(([k, v]) => `  ${k}: '${v}',\n`).join('')}}\n`).join('')}`.replaceAll('\n', '\r\n'))
}
