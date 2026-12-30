// node tools/aurora.mjs [PIEZA...]  Rebuilds hooks/aurora-relieve.ts: ranges, taiga, frozen lake, snowfield, cabin, snowman and the
// weather shelter of Aurora, modelled in simple 3D under a light that hangs over the valley. Naming pieces redoes only those.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { limpia, n3, peso, pico, porMaterial, sierra, sm, ts } from './lavanda.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, fbm, mulberry, ruido, suave } from './terreno.mjs'

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const g = (x, c, a) => Math.exp(-(((x - c) / a) ** 2))
const trasChat = x => sm(430, 540, x) * sm(1110, 1000, x)
const [nA, nB, nC] = [ruido(701), ruido(702), ruido(703)]

// ---------- Ranges ----------

// The big trees at both ends hide most of the range.
const oculto = x => Math.max(sm(310, 190, x), sm(1500, 1570, x))
const CRESTA = x => 634 - 176 * pico(x, 1246, 210, 170) - 74 * pico(x, 1496, 90, 150) - 104 * pico(x, 262, 210, 170) - 24 * pico(x, 610, 90, 90) - 5 * Math.sin(x / 43) - 3 * Math.sin(x / 17 + 1)
const cerro = () => sierra({ cresta: CRESTA, pie: 712, corte: 662, recorta: -2, sem: 58, cada: 78, foco: [860, 420], pend: 0.6, amp: 22, rug: 5, fino: x => ({ tol: 1 + 0.6 * trasChat(x) + 2 * oculto(x), area: 1 + trasChat(x) + 5 * oculto(x) + 4 * sm(1290, 1320, x) }), capas: { sombra: ['tono', 0.4, 1, 260, 2.2], luz: ['tono', 0.74, -1, 260, 2.2], roca: ['roca', 0.84, -1, 190, 2.1] } })
const LEJOS = x => 612 - 52 * pico(x, 648, 90, 120) - 38 * pico(x, 838, 60, 90) - 22 * pico(x, 500, 60, 50) - 4 * Math.sin(x / 31)
const lejano = () => sierra({ cresta: LEJOS, pie: 668, corte: 630, recorta: -2, sem: 61, cada: 60, foco: [860, 420], pend: 0.55, amp: 12, rug: 4, largo: 170, fino: x => { const k = x > 440 && x < 1010 ? 0 : 1; return { tol: 1 + 5 * k, area: 1 + 40 * k } }, capas: { sombra: ['tono', 0.42, 1, 170, 2.1], luz: ['tono', 0.76, -1, 170, 2] } })

// ---------- Taiga ----------

// Small spruces loaded with snow: skirts of dark needles, each with a white back on the side of the light.
function taiga({ sem, y0, h, filas, x0 = -20, x1 = 1620, tol = 0.7, area = 5, areaN = 5, fino = () => 1 }) {
  const e = 3, W = (x1 - x0) * e, H = h * e, r = mulberry(sem), al = (a, b) => a + r() * (b - a), masa = new Float32Array(W * H), nieve = new Float32Array(W * H), sombra = new Float32Array(W * H)
  const pon = (x, y, n) => { const X = Math.round((x - x0) * e), Y = Math.round((y - y0) * e); if (X >= 0 && Y >= 0 && X < W && Y < H) { masa[Y * W + X] = 1; nieve[Y * W + X] = n } }
  for (const { base, alto, densidad, paso } of filas) {
    for (let x = x0 + 8; x < x1 - 8; ) {
      const d = densidad(x), t = alto * al(0.6, 1.25) * (0.7 + 0.45 * lim(d)), b = base(x) + al(-1.5, 1.5)
      if (r() < d) {
        const w = t * al(0.17, 0.22), n = Math.max(3, Math.round(t / al(5.2, 6.6))), inc = al(-0.05, 0.05), f0 = r(), rx = w * 1.9 + 2
        for (let u = -rx; u <= rx; u += 0.3) for (let v = -2.4; v <= 2.4; v += 0.3) if ((u / rx) ** 2 + (v / 2.4) ** 2 < 1) { const X = Math.round((x + u - x0) * e), Y = Math.round((b + v + 0.4 - y0) * e); if (X >= 0 && X < W && Y < H) sombra[Y * W + X] = 1 }
        for (let v = 0; v <= t; v += 0.3) for (const lado of [-1, 1]) {
          const k = (v / t) * n + (lado > 0 ? 0.45 : 0) + 0.3 * f0, q = k - Math.floor(k), a = Math.max(0.5, w * (v / t) ** 0.82 * (0.42 + 0.58 * q) * (0.82 + 0.36 * az(Math.floor(k), x)))
          for (let u = 0; u <= a; u += 0.3) pon(x + inc * (t - v) + u * lado, b - t + v + u * 0.45, q > 0.18 && q < 0.72 && u > a * 0.12 && v > 2 && (lado < 0 || u < a * 0.62) ? 1 : 0)
        }
      }
      x += paso * al(0.4, 1.5) * (1.6 - 0.8 * lim(d))
    }
  }
  const T = (f, a, t) => aTrazo(contornos(tres(f, W, H), W, H, 0.5, -1), { X0: x0, Y0: y0, paso: 1 / e, esc: 1, tol: ([x]) => t * fino(x), areaMin: ([x]) => a * fino(x) })
  return { masa: T(masa, area, tol), nieve: T(nieve, areaN, tol), sombra: T(sombra, 9, 0.8) }
}
const claro = (x, k) => 0.5 + 1.5 * fbm(nA, x / 70, k, 2)
const baja = () => taiga({ sem: 21, x0: 0, x1: 440, y0: 640, h: 96, tol: 0.74, area: 8, areaN: 7, filas: [{ base: () => 699, alto: 22, paso: 8, densidad: x => lim(claro(x, 11) + 0.36) }, { base: x => 706 + 2 * Math.sin(x / 40), alto: 34, paso: 18, densidad: x => lim(claro(x, 17) + 0.12, 0, 0.92) }] })

// ---------- Snow ----------

const campana = t => (t >= 1 ? 0 : (1 - t * t) ** 2)
const duna = (x, [x0, w, h]) => { const u = (x - x0) / w; return h * campana(u < 0 ? -u / 0.55 : u) }
const terreno = (base, ondas, dunas) => x => base + ondas.reduce((a, [amp, l, f]) => a + amp * Math.sin(x / l + f), 0) - dunas.reduce((a, d) => a + duna(x, d), 0)
const CX = 1292
// The same three grounds as in hooks/aurora.ts.
const gm = terreno(714, [[2.4, 113, 2], [1.4, 43, 0]], [[110, 300, 30], [560, 320, 12], [960, 280, 16], [1450, 300, 26]])
const gy = terreno(784, [[2, 89, 3], [1.2, 35, 1]], [[90, 330, 34], [700, 400, 12], [CX, 300, 18], [1560, 230, 30]])
const gd = terreno(918, [[2.5, 120, 0.5], [1.6, 47, 2]], [[250, 440, 74], [1520, 330, 60]])

// Trees that cast a shadow: [x, foot, height].
const MEDIOS = [[446, 8, 118], [476, 14, 82], [548, 10, 70], [572, 16, 112], [604, 20, 64], [1012, 14, 92], [1040, 18, 134], [1206, 30, 190], [1398, 28, 214], [1432, 22, 150], [1466, 26, 196]].map(([x, d, h]) => [x, gm(x) + d, h])
const PATIO = [[1096, 12, 236], [1142, 18, 158], [1058, 20, 112], [98, 36, 440], [166, 46, 336], [226, 42, 214], [346, 46, 312], [392, 58, 196], [304, 56, 150], [448, 66, 92]].map(([x, d, h]) => [x, gy(x) + d, h])
const DELANTE = [[1562, 34, 476], [1496, 18, 316], [1612, 8, 380], [1466, 34, 132]].map(([x, d, h]) => [x, gd(x) + d, h])

// Drifts seen from eye height: the height only shades the ground, and its edge stays the one the scene draws.
function nevado({ borde, hasta, arboles, largo, sem, sastrugi = 1, x0 = -20, x1 = 1620, q = [0.24, 0.72, 0.9], areas = [900, 700, 260], hoyos = [], dir = 0.34, paso = 58, onda = 1.1 }) {
  const e = 0.5, y0 = 690, W = Math.round((x1 - x0) * e), H = Math.round((hasta - y0) * e), tono = new Float32Array(W * H).fill(-9), som = new Float32Array(W * H), [n1, n2, n3_] = [ruido(sem), ruido(sem + 1), ruido(sem + 2)], vis = []
  // Long low drifts lying across the view, each with a gentle back and a short steep face, broken up by the wind.
  const alt = (a, b) => {
    const v = b / paso + onda * fbm(n1, a / 260, b / 150, 2) + a * dir / 400, f = v - Math.floor(v), lomo = f < 0.7 ? suave(f / 0.7) : suave((1 - f) / 0.3)
    return 20 * fbm(n1, a / 330, b / 170, 2, 0.4) + sastrugi * (6.5 * lomo * lim(0.45 + 1.5 * fbm(n2, a / 150 + 7 * Math.floor(v), Math.floor(v) * 3.7, 2), 0, 1.2) + 2.2 * fbm(n3_, a / 90, b / 17, 2))
  }
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const x = X / e + x0, y = Y / e + y0, c = Y * W + X, by = borde(x); if (y < by) continue
    const f = 230 / (y - 650), a = (x - 800) * f, b = 900 * f, d = 3
    const gx = (alt(a + d, b) - alt(a - d, b)) / (2 * d), gz = (alt(a, b + d) - alt(a, b - d)) / (2 * d)
    // The curtains hang over the far side: what leans away from the viewer and towards the valley is lit.
    let v = 0.5 - 1.1 * gz - 0.8 * gx * lim((900 - x) / 500, -1, 1) + 0.2 * sm(26, 0, y - by) - 0.05 * sm(40, 200, y - by)
    for (const [hx, hy, rx, ry, k] of hoyos) v -= k * g(x, hx, rx) * g(y, hy, ry)
    tono[c] = v; vis.push(v)
  }
  // Tree shadows fall towards the viewer and away from the middle of the valley.
  for (const [tx, ty, h] of arboles) {
    const L = h * largo, dx = lim((tx - 860) / 700, -1, 1) * L * 1.5, dy = L * 0.62, W0 = h * 0.17
    for (let v = 0; v <= 1; v += 0.8 / L) { const m = W0 * (1.05 - v) ** 0.8 * (1 + 0.3 * Math.sin(v * 21 + tx)) * (v < 0.1 ? 0.6 + 4 * v : 1), cx = tx + dx * v, cy = ty - 3 + dy * v; for (let u = -m; u <= m; u += 1) { const X = Math.round((cx + u - x0) * e), Y = Math.round((cy + u * 0.1 * Math.sign(dx) - y0) * e); if (X >= 0 && Y >= 0 && X < W && Y < H && tono[Y * W + X] > -5) som[Y * W + X] = 1 } }
  }
  vis.sort((a, b) => a - b)
  const k = desenfoque(tono.map((v, i) => { if (v > -5) return v; let j = i; while (j < W * H && tono[j] < -5) j += W; return j < W * H ? tono[j] : vis[vis.length >> 1] }), W, H, 1), cu = p => vis[Math.floor(vis.length * p)]
  // Everything stays a little inside the crest.
  const dentro = (f, s) => f.map((v, i) => (Math.floor(i / W) / e + y0 < borde((i % W) / e + x0) + 1 ? -9 * s : v))
  const T = (f, n, s, a, t) => aTrazo(contornos(dentro(f, s), W, H, n, -1 * s), { X0: x0, Y0: y0, paso: 1 / e, esc: 1, curva: true, tol: ([x, y]) => t * (0.45 + (y - 700) / 200) * (1 + 0.5 * trasChat(x)), areaMin: ([x, y]) => a * (0.3 + (y - 700) / 160) * (1 + 0.6 * trasChat(x)) })
  return { sombra: T(k, cu(q[0]), -1, areas[0], 3.4), luz: [].concat(q[1]).map((c, i) => T(k, cu(c), 1, areas[1] * (1 - 0.4 * i), 3.4 + 0.8 * i)), brillo: T(k, cu(q[2]), 1, areas[2], 2.8), arboles: T(desenfoque(som, W, H, 1), 0.5, 1, 160, 2.2) }
}
const medio = () => nevado({ borde: gm, hasta: 800, arboles: MEDIOS, largo: 0.26, sem: 731, sastrugi: 0.8, q: [0.2, 0.74, 0.995], areas: [900, 1100, 9999] })
const patio = () => nevado({ borde: gy, hasta: 936, arboles: PATIO, largo: 0.3, sem: 745, paso: 96, onda: 2.4, dir: 0.7, q: [0.24, [0.6, 0.82], 0.995], areas: [900, 900, 9999], hoyos: [[1292, 800, 120, 14, -0.12]] })
const frente = () => nevado({ borde: gd, hasta: 1060, arboles: DELANTE, largo: 0.2, sem: 757, paso: 120, onda: 1.5, dir: 0.5, q: [0.2, [0.66, 0.85], 0.995], areas: [1500, 1600, 9999] })

// Frozen lake between the far bank and the yard: clear ice, windblown snow on it and pressure cracks.
const RIBERA = x => 731 + 4 * fbm(nB, x / 46, 5, 3) - 3 * g(x, 760, 160)
function lago() {
  const e = 1, x0 = 380, y0 = 716, W = 760, H = 84, hielo = new Float32Array(W * H), manto = new Float32Array(W * H).fill(-9)
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const x = X + x0, y = Y + y0, c = Y * W + X, f = 1 / (y - 700), izq = 414 + 90 * f * 14 + 26 * fbm(nA, y / 9, 3, 2), der = 1076 - 70 * f * 14 + 26 * fbm(nA, y / 9, 8, 2)
    const d = Math.min(y - RIBERA(x), (x - izq) * 0.16, (der - x) * 0.16)
    hielo[c] = d
    manto[c] = d < 0.5 ? -9 : fbm(nC, x / 120 + 5, 90 * f, 3) + 0.28 * sm(9, 0, d) - 0.04
  }
  const T = (h, n, a, t) => aTrazo(contornos(h, W, H, n, -1), { X0: x0, Y0: y0, paso: 1 / e, esc: 1, curva: true, tol: () => t, areaMin: () => a })
  const r = mulberry(88), grietas = [[560, 742, 1], [742, 752, -1], [880, 744, 1], [664, 768, 1]].map(([x, y, s]) => { let d = `M${x} ${y}l`; for (let i = 0; i < 5; i++) d += `${i ? ' ' : ''}${Math.round(s * (14 + 22 * r()))} ${Math.round(3 + 4 * r() - (i % 2) * 6)}`; return d }).join('')
  return { hielo: T(hielo, 0, 200, 1.4), nieve: T(manto, 0.1, 90, 1.3), grietas }
}

// ---------- Solids by distance ----------

const AURORA = n3([-0.42, 0.86, 0.3])
const largoDe = (...v) => Math.hypot(...v)
const caja3 = (x, y, z, a, b, c, r = 0) => { const [i, j, k] = [Math.abs(x) - a + r, Math.abs(y) - b + r, Math.abs(z) - c + r]; return Math.hypot(Math.max(i, 0), Math.max(j, 0), Math.max(k, 0)) + Math.min(Math.max(i, j, k), 0) - r }
const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25 }
// sdf(x, y, z) -> [distance, material, tone]; y up from the foot, z towards the viewer. Tilted view of a body turned by `giro`.
function solido(sdf, { x0, y0, w, h, e = 3, inc = 0.16, giro = 0, lejos = 260, paso = 0.75, luz = AURORA, amb = 0.24, dif = 0.62, frente = 0.16 }) {
  const W = Math.round(w * e), H = Math.round(h * e), l = { x0, y0, W, H, e, mat: new Array(W * H).fill(null), tono: new Float32Array(W * H) }
  const [ci, si, cg, sg] = [Math.cos(inc), Math.sin(inc), Math.cos(giro), Math.sin(giro)]
  const aCuerpo = ([x, y, z]) => [x * cg - z * sg, y, x * sg + z * cg], D = p => sdf(...p)[0]
  const L = aCuerpo(luz), F = aCuerpo([0, si, ci])
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const px = x0 + (X + 0.5) / e, v = -(y0 + (Y + 0.5) / e)
    let t = 0, p, s, hay = false
    for (let q = 0; q < 160 && t < 2 * lejos; q++) { const f = lejos - t; p = aCuerpo([px, v * ci + f * si, -v * si + f * ci]); s = sdf(...p); if (s[0] < 0.06) { hay = true; break } t += Math.max(0.06, s[0] * paso) }
    if (!hay || !s[1]) continue
    const c = Y * W + X, o = 0.3, n = n3([0, 1, 2].map(i => { const a = [...p], b = [...p]; a[i] += o; b[i] -= o; return D(a) - D(b) }))
    const oc = [2, 6, 14].reduce((k, r) => k + lim(D(p.map((q, i) => q + n[i] * r)) / r), 0) / 3
    let lz = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2])
    if (lz > 0) { let k = 1; for (let i = 0, d = 1.5; i < 40 && d < 170; i++) { const q = D(p.map((a, j) => a + n[j] * 0.6 + L[j] * d)); if (q < 0.1) { k = 0; break } k = Math.min(k, (9 * q) / d); d += Math.max(0.6, q * 0.8) } lz *= 0.2 + 0.8 * k }
    l.mat[c] = s[1]; l.tono[c] = amb * (0.35 + 0.65 * oc) + dif * lz + frente * oc * Math.max(0, n[0] * F[0] + n[1] * F[1] + n[2] * F[2]) + (s[2] ?? 0)
  }
  return l
}
const une = (...ds) => ds.reduce((a, b) => (b[0] < a[0] ? b : a))
const az = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v) }

// ---------- Cabin ----------

// Log walls with crossed corners, plank gable, a thick quilt of snow on the roof and a stone chimney.
const CAB = { L: 160, D: 96, muro: 58, sube: 34, vf: 15, vl: 12 }
const VENTANA = [-34, 31, 20, 12.5], PUERTA = [37, 21.5, 12.5, 21.5]
function dCabana(x, y, z) {
  const { L, D, muro, sube, vf, vl } = CAB, hx = L / 2, hz = D / 2, N = 7, h = muro / N, m = Math.atan2(sube, hz), [c, s] = [Math.cos(m), Math.sin(m)]
  let r = [1e3, null]
  if (Math.max(Math.abs(x) - hx - 30, Math.abs(z) - hz - 30, y - 130) > 30) return [Math.max(Math.abs(x) - hx - 30, Math.abs(z) - hz - 30, y - 130, 1) * 0.9, null]
  // Logs: the front ones and the side ones are half a log apart.
  const fila = (v, off) => { const i = Math.round((v - off) / h - 0.5); return Math.min(N - 1, Math.max(0, i)) }
  const [vx, , va, vb] = VENTANA, [ux, uy, ua, ub] = PUERTA, enV = Math.max(Math.abs(x - vx) - va - 2, Math.abs(y - VENTANA[1]) - vb - 2), enP = Math.max(Math.abs(x - ux) - ua - 2, y - uy - ub - 2)
  {
    const i = fila(y, 0), cy = (i + 0.5) * h, ext = hx + 6 + 3.4 * az(i, 1), rr = h * 0.53 + 0.35 * nA(x / 26, i * 3.1), d = largoDe(y - cy, Math.abs(z) - hz + 1) - rr, punta = Math.abs(x) - ext
    let q = Math.max(d, punta)
    if (z > 0) q = Math.max(q, -Math.min(enV, enP))
    r = une(r, [q, punta > -1.2 && d < -1 ? 'testa' : 'tronco', 0.05 * (az(i, 5) - 0.5) + 0.05 * fbm(nB, x / 13, y * 1.6 + i * 7, 2)])
  }
  {
    const i = fila(y, h / 2), cy = (i + 1) * h, ext = hz + 6 + 3 * az(i, 2), d = largoDe(y - cy, Math.abs(x) - hx + 1) - h * 0.53, punta = Math.abs(z) - ext
    r = une(r, [Math.max(d, punta), punta > -1.2 && d < -1 ? 'testa' : 'tronco', 0.05 * (az(i, 6) - 0.5) + 0.05 * fbm(nB, z / 13, y * 1.6, 2)])
  }
  // Gable of upright planks, set back from the logs.
  const alto = muro + sube * (1 - Math.abs(z) / hz)
  r = une(r, [Math.max(Math.abs(x) - hx + 1.5, (y - alto) * c, muro - 3 - y), 'tabla', Math.abs(((z / 9) % 1 + 1) % 1 - 0.5) > 0.43 ? -0.16 : 0.03 * Math.sin(z * 3)])
  if (z > 0) {
    r = une(r, [Math.max(Math.abs(x - vx) - va, Math.abs(y - VENTANA[1]) - vb, Math.abs(z - hz + 5) - 1), 'vidrio', 0])
    const marco = Math.max(Math.max(Math.abs(x - vx) - va - 3.4, Math.abs(y - VENTANA[1]) - vb - 3.4), -Math.max(Math.abs(x - vx) - va, Math.abs(y - VENTANA[1]) - vb))
    r = une(r, [Math.max(marco, Math.abs(z - hz - 1) - 4), 'marco', 0], [Math.max(Math.min(Math.abs(x - vx) - 1.1, Math.abs(y - VENTANA[1]) - 1.1), Math.abs(x - vx) - va, Math.abs(y - VENTANA[1]) - vb, Math.abs(z - hz + 2) - 1.4), 'marco', 0])
    r = une(r, [caja3(x - vx, y - VENTANA[1] + vb + 4.4, z - hz - 5, va + 6, 1.4, 5, 0.6), 'marco', 0.05], [largoDe(Math.max(0, Math.abs(x - vx) - va - 1), (y - VENTANA[1] + vb + 1.6) * 1.1, (z - hz - 5) * 0.8) - 3.1, 'nieve', 0])
    r = une(r, [Math.max(Math.abs(x - ux) - ua, y - uy - ub, -y, Math.abs(z - hz + 3) - 1.5), 'puerta', Math.abs((((x - ux) / 5) % 1 + 1) % 1 - 0.5) > 0.42 ? -0.15 : 0], [Math.max(Math.max(Math.abs(x - ux) - ua - 3.6, y - uy - ub - 3.6), -Math.max(Math.abs(x - ux) - ua, y - uy - ub), -y, Math.abs(z - hz - 1) - 4), 'marco', 0])
    for (const q of [11, 33]) r = une(r, [Math.max(Math.abs(x - ux + 2) - 9, Math.abs(y - q) - 1, Math.abs(z - hz + 1) - 1.2), 'herraje', 0])
    // Two plank steps.
    r = une(r, [caja3(x - ux, y - 1.5, z - hz - 9, 19, 2.6, 8, 0.6), 'escalon', 0.04])
  }
  // Roof boards and the snow over both slopes, rounded at the edges and sagging past the eaves.
  const za = Math.abs(z), n = (y - muro - sube) * c + za * s, t = za * c - (y - muro - sube) * s, fin = (hz + vf) / c, lx = Math.abs(x) - hx - vl
  r = une(r, [Math.max(Math.abs(n - 1.5) - 1.7, t - fin, lx), 'alero', Math.abs((((x + 200) / 11) % 1) - 0.5) > 0.45 ? -0.1 : 0])
  const gr = 8.2 + 2 * fbm(nA, x / 44, z / 30, 2) + 1.4 * sm(0.5, 1, t / fin) - 1.5 * sm(10, 0, za), bx = lx + 1.5 + 1.8 * fbm(nC, z / 20, 3, 2), bt = t - fin - 1.6 - 2.2 * fbm(nC, x / 17, 9, 2)
  const manto = smin(Math.max(smax(Math.abs(n - 3 - gr) - gr, bx, 9), -999), 1e3, 1), nv = smax(manto, bt, 9)
  r = une(r, [nv * 0.86, 'nieve', 0.16 * fbm(nB, x / 34, z / 20, 2) - 0.1 * sm(0.35, 1, t / fin) - 0.05]) 
  // Chimney.
  const chx = x - 44, chz = z + 6, by = y / 6.4, f = Math.floor(by), bx2 = (Math.abs(chx) > Math.abs(chz) ? chz : chx) / 8.4 + 0.5 * (f % 2), k = az(Math.floor(bx2) + 9 * f, 4), junta = Math.min(by - f, 1 - by + f, (bx2 - Math.floor(bx2)) * 1.3, (1 - bx2 + Math.floor(bx2)) * 1.3)
  r = une(r, [Math.max(caja3(chx, y - 84, chz, 10.5, 37, 10.5, 1.4) - (junta < 0.12 ? -0.5 : 0.2 * k), 56 - y), 'piedra', 0.16 * (k - 0.5) - (junta < 0.12 ? 0.13 : 0)], [caja3(chx, y - 120, chz, 12.4, 2, 12.4, 0.8), 'piedra', 0.03])
  const tapa = Math.max(largoDe(Math.max(0, Math.abs(chx) - 6), (y - 121) * 1.25, Math.max(0, Math.abs(chz) - 6)) - 7.4, 121.5 - y, 5.4 - largoDe(chx, chz * 1.2))
  r = une(r, [tapa, 'nieve', 0], [Math.max(largoDe(chx, chz) - 5.6 - 0.9 * sm(131, 133, y), 118 - y, y - 135), 'piedra', y > 131.5 ? 0.1 : -0.02])
  return r
}
const smax = (a, b, k) => -smin(-a, -b, k)
// Log ends are too small to trace: only their centres are kept, and the scene draws them as round dots.
function testas(l, inc, giro) {
  const { L, D, muro } = CAB, N = 7, h = muro / N, [ci, si, cg, sg] = [Math.cos(inc), Math.sin(inc), Math.cos(giro), Math.sin(giro)], r = []
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const x = s * (L / 2 - 1), y = (i + 1) * h, z = D / 2 + 6 + 3 * az(i, 2), px = x * cg + z * sg, py = -(y * ci - (z * cg - x * sg) * si), q = Math.floor((py - l.y0) * l.e) * l.W + Math.floor((px - l.x0) * l.e)
    if (l.mat[q] === 'testa') r.push(`M${Math.round(2 * px)} ${Math.round(2 * py)}h0`)
  }
  return r.join('')
}
function cabana() {
  const l = solido(dCabana, { x0: -128, y0: -138, w: 256, h: 166, e: 3, inc: 0.13, giro: -0.4 }), t = testas(l, 0.13, -0.4)
  l.mat = l.mat.map(m => (m === 'testa' ? 'tronco' : m))
  return { ...porMaterial(l, {
  piedra: [0.3, 0.44], alero: [], tabla: [0.24], tronco: [0.24, 0.35], vidrio: [], marco: [0.34], puerta: [0.24], herraje: [], escalon: [0.5], nieve: [0.42, 0.62, 0.8],
  }, { esc: 2, tol: 0.75, tolT: 1.15, area: 14, curva: ['nieve'] }), testas: [t] }
}

// ---------- Snowman ----------

function dMuneco(x, y, z) {
  const b = largoDe(x, (y - 11.5) * 1.08, z) - 14 - 0.5 * fbm(nA, x / 6, y / 6, 2), m = largoDe(x - 0.6, y - 28.5, z) - 10.8, c = largoDe(x, y - 43.6, z) - 8.8
  let r = [smin(smin(b, m, 1.4), c, 1), 'nieve', 0]
  // Wool hat with a pompom, scarf, carrot, coal and stick arms.
  const hy = y - 49, incl = x + 0.12 * hy
  r = une(r, [Math.max(largoDe(incl, hy * 0.86, z) - 8, -hy), 'gorro', 0.05 * Math.sign(Math.sin(hy * 2.4))], [largoDe(largoDe(incl, z) - 7.6, hy - 0.6) - 1.7, 'vuelta', 0.06 * Math.sign(Math.sin(Math.atan2(z, x) * 14))], [largoDe(incl - 0.4, hy - 10, z) - 2.6, 'vuelta', 0.03])
  r = une(r, [largoDe(largoDe(x, z) - 6.6, (y - 36 + 0.08 * x) * 0.9) - 2.4, 'bufanda', 0.04 * Math.sign(Math.sin(Math.atan2(z, x) * 9))], [caja3(x - 5.6 - 0.12 * (34 - y), y - 27.4, z - 9.4 + 0.1 * (y - 27), 2.1, 6.6, 1.1, 0.6), 'bufanda', Math.abs(y - 23.4) < 0.7 ? 0.2 : 0])
  const zx = z - 7.4; r = une(r, [Math.max(largoDe(x + 0.3 * zx, y - 42 + zx * 0.08) - 1.9 * (1 - zx / 12), -zx, zx - 12) * 0.8, 'zanahoria', 0])
  for (const [a, q, d, k] of [[-3, 45.4, 8, 1.25], [3, 45.4, 8, 1.25], [0.6, 31.4, 9.6, 1.1], [0.8, 26.4, 9.4, 1.1]]) r = une(r, [largoDe(x - a, y - q, z - d) - k, 'carbon', 0])
  return r
}
const muneco = () => porMaterial(solido(dMuneco, { x0: -22, y0: -66, w: 44, h: 68, e: 7, inc: 0.12, giro: -0.32, amb: 0.34, frente: 0.26 }), { nieve: [0.46, 0.66], gorro: [0.4], vuelta: [0.5], bufanda: [0.42], zanahoria: [], carbon: [] }, { esc: 2, tol: 0.28, tolT: 0.4, area: 1.2, curva: ['nieve', 'gorro', 'bufanda', 'vuelta'] })

// Boulders of the shore, almost buried: a thick cap of snow over a dark flank.
function dPiedra([w, h, sem]) {
  return (x, y, z) => {
    const q = 2.2 * fbm(nA, x / 9 + sem, y / 9, 3) + 1.6 * fbm(nB, z / 8 + sem, x / 11, 2), k = h / w, d = (largoDe(x, y / k, z * 1.2) - w) * k * 0.8 + q
    const capa = (largoDe(x + 1, (y - 4.5) / k, z * 1.15) - w * 0.98) * k * 0.8 + 0.5 * q, nieve = Math.max(capa, h * 0.42 + 3 * fbm(nC, x / 12 + sem, 2, 2) - y)
    return une([d, 'roca', 0.1 * fbm(nC, x / 5, y / 5 + sem, 2)], [nieve, 'nieve', 0], [y - 2, null])
  }
}
const piedras = () => [[25, 17, 3], [17, 12, 8]].map(o => { const { roca, nieve } = porMaterial(solido(dPiedra(o), { x0: -34, y0: -28, w: 68, h: 34, e: 5, inc: 0.14 }), { roca: [0.3], nieve: [0.5] }, { esc: 2, tol: 0.4, tolT: 0.7, area: 6, curva: ['nieve'] }); return [...roca, ...nieve] })

// ---------- Weather shelter with the readout ----------

// A louvred box on legs with its doors open; the thermometers of the scene hang inside. Local px, origin at the upper left of the opening.
const CAS = { a: 226, b: 124, d: 46 }
function dCaseta(X, Y, z) {
  const { a, b, d } = CAS, x = X - a / 2, y = Y + b / 2, hx = a / 2, hy = b / 2
  const vano = Math.max(Math.abs(x) - hx, Math.abs(y) - hy)
  let r = [Math.max(caja3(x, y, z + d / 2, hx + 9, hy + 9, d / 2, 1.2), -Math.max(vano, -z - d + 6)), 'marco', y < -hy + 1 || Math.abs(x) > hx - 1 ? 0.16 : 0]
  // Back wall of slats inside the box.
  r = une(r, [Math.max(Math.abs(x) - hx, Math.abs(y) - hy, Math.abs(z + d - 9) - 1), 'fondo', (((y / 12) % 1 + 1) % 1) < 0.2 ? -0.12 : 0.02])
  // Legs and a brace.
  for (const s of [-1, 1]) r = une(r, [caja3(x - s * (hx - 4), y + hy + 48, z + 8, 5.5, 44, 5.5, 0.8), 'pata', 0])
  r = une(r, [caja3(x, y + hy + 25, z + 8, hx, 3.4, 2, 0.6), 'pata', 0])
  // Louvred doors, swung open.
  for (const [s, th] of [[-1, 1.22], [1, 1.08]]) {
    const ox = x - s * (hx + 9), c = Math.cos(th), q = Math.sin(th), u = s * ox * c + z * q, n = -s * ox * q + z * c, w = 84
    const borde = Math.max(-u, u - w, Math.abs(y) - hy - 5), hueco = Math.max(6.5 - u, u - w + 6.5, Math.abs(y) - hy + 3), f = ((y / 12.4) % 1 + 1) % 1
    r = une(r, [Math.max(borde, -hueco, Math.abs(n) - 2.2), 'puerta', 0.02], [Math.max(hueco, Math.abs(n - 2.4 * (f - 0.5) * 1.6) - 0.9) * 0.8, 'lama', f < 0.24 ? -0.3 : 0.06])
  }
  // Double roof with its snow.
  const ry = y - hy - 12 - 0.035 * (z + d), rx = Math.abs(x) - hx - 21, rz = Math.abs(z + d / 2) - d / 2 - 13
  r = une(r, [Math.max(caja3(x, y - hy - 13, z + d / 2, hx + 20, 3.2, d / 2 + 12, 1), 0), 'techo', 0])
  const gr = 9.5 + 3.4 * fbm(nA, x / 52, z / 40, 2) - 2.4 * sm(60, 118, Math.abs(x + 6)), sn = smax(smax(Math.abs(ry - 4 - gr) - gr, rx - 1 + 2.4 * fbm(nC, z / 18, 4, 2), 12), rz - 2 + 3 * fbm(nC, x / 21, 7, 2), 12)
  return une(r, [sn * 0.86, 'nieve', 0])
}
const caseta = () => porMaterial(solido(dCaseta, { x0: -50, y0: -48, w: 330, h: 216, e: 2, inc: 0.2, lejos: 320, amb: 0.34, dif: 0.5, frente: 0.2 }), { pata: [0.36], fondo: [0.22], marco: [0.42], techo: [0.3], puerta: [0.36], lama: [0.3], nieve: [0.5, 0.68, 0.82] }, { esc: 1, tol: 0.6, tolT: 0.9, area: 14, curva: ['nieve'] })

// ---------- Output ----------

const PIEZAS = { LEJANO: lejano, CERRO: cerro, BAJA: baja, MEDIO: medio, LAGO: lago, PATIO: patio, FRENTE: frente, PIEDRAS: piedras, CABANA: cabana, MUNECO: muneco, CASETA: caseta }
if (import.meta.main) {
  const ruta = join(ROOT, 'hooks', 'aurora-relieve.ts'), pide = process.argv.slice(2)
  const M = pide.length && existsSync(ruta) ? { ...(await import(pathToFileURL(ruta))) } : {}
  for (const [k, f] of Object.entries(PIEZAS)) if (!pide.length || pide.includes(k)) { const t = Date.now(); M[k] = limpia(f()); console.log(k, Date.now() - t, 'ms') }
  writeFileSync(ruta, `// Generado por tools/aurora.mjs; no editar a mano.\n${Object.keys(PIEZAS).filter(k => M[k]).map(k => `export const ${k} = ${ts(M[k])}\n`).join('')}`.replaceAll('\n', '\r\n'))
  for (const [k, v] of Object.entries(M)) console.log(k.padEnd(10), peso(v), Object.entries(v).map(([q, d]) => `${q} ${Array.isArray(d) ? d.map(peso).join('+') : peso(d)}`).join('  '))
}
