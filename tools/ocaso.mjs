// node tools/ocaso.mjs  Rebuilds hooks/ocaso-relieve.ts: the dunes with their light at each step of the sunset, the pool,
// the palms, the clouds, the woven sign and the dust, modelled in 3D and traced as flat outlines. Takes about 10 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, extiende, fbm, mulberry, ruido, suave } from './terreno.mjs'

// ---------- Terrain ----------

// Horizon line, focal length and eye height. Crests are given as they look on screen: [x, y, distance].
const HZ = 600, F = 1400, HC = 40
const enSuelo = (sx, sy, z) => [((sx - 800) * z) / F, z, HC - ((sy - HZ) * z) / F]
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
function linea(pts, k = 26) {
  const P = pts.map(p => enSuelo(...p)), o = []
  for (let i = 0; i < P.length - 1; i++) { const q = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let j = 0; j < k; j++) o.push([0, 1, 2].map(n => cr(q[0][n], q[1][n], q[2][n], q[3][n], j / k))) }
  o.push(P.at(-1))
  return o
}
// Height of a dune at a point: gentle on the windward side, at the angle of repose on the lee. `cerca` is left with the distance to the nearest crest.
let cerca = 0
function perfil(r, x, z) {
  let bd = 1e18, bi = 0, bt = 0
  const L = r.l
  for (let i = 0; i < L.length - 1; i++) {
    const a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
    const ex = x - a[0] - t * dx, ez = z - a[1] - t * dz, d = ex * ex + ez * ez
    if (d < bd) { bd = d; bi = i; bt = t }
  }
  const a = L[bi], b = L[bi + 1], H = a[2] + (b[2] - a[2]) * bt, s = Math.sign((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) * -1
  const d = Math.sqrt(bd)
  if (H <= 0) return -1e3
  cerca = Math.min(cerca, d)
  if (s > 0) return H - 0.62 * d
  const u = d / (H * (r.k ?? 5))
  return u >= 1 ? -1e3 : H * (1 - u) ** 1.7
}
const smax = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + h * h * k * 0.25 }
const SOL_AZ = 58
function campo({ x0, x1, z0, z1, cel, crestas, base }) {
  const W = Math.round((x1 - x0) / cel), N = Math.round((z1 - z0) / cel), h = new Float32Array(W * N), cresta = new Float32Array(W * N)
  const rs = crestas.map(c => ({ ...c, l: linea(c.p) }))
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i * cel, z = z0 + j * cel
    let v = base(x, z)
    cerca = 1e3
    for (const r of rs) { const p = perfil(r, x, z); if (p > -900) v = smax(v, p, 1.5) }
    h[j * W + i] = v; cresta[j * W + i] = cerca
  }
  const t = { x0, z0, cel, W, N, h, cresta }
  // Slope of the horizon towards the Sun: below it the cell is in shadow.
  const az = (SOL_AZ * Math.PI) / 180, dx = -Math.sin(az), dz = Math.cos(az), hor = new Float32Array(W * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    let m = -1
    const c = h[j * W + i]
    for (let k = 1, d = 1.5; k < 90; k++, d *= 1.055, d += 0.4) { const a = i + dx * d, b = j + dz * d; if (a < 0 || b < 0 || a >= W - 1 || b >= N - 1) break; const I = a | 0, J = b | 0, u = a - I, w = b - J, q = (h[J * W + I] * (1 - u) + h[J * W + I + 1] * u) * (1 - w) + (h[(J + 1) * W + I] * (1 - u) + h[(J + 1) * W + I + 1] * u) * w; const s = (q - c - 0.02 * cel) / (d * cel); if (s > m) m = s }
    hor[j * W + i] = m
  }
  t.hor = desenfoque(hor, W, N, 1)
  t.gx = new Float32Array(W * N); t.gz = new Float32Array(W * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) { t.gx[j * W + i] = (h[j * W + Math.min(W - 1, i + 1)] - h[j * W + Math.max(0, i - 1)]) / (2 * cel); t.gz[j * W + i] = (h[Math.min(N - 1, j + 1) * W + i] - h[Math.max(0, j - 1) * W + i]) / (2 * cel) }
  return t
}
const mu = (t, f, a, b) => { const { W, N } = t, i = Math.min(W - 2, Math.max(0, a | 0)), j = Math.min(N - 2, Math.max(0, b | 0)), u = Math.min(1, Math.max(0, a - i)), w = Math.min(1, Math.max(0, b - j)), c = j * W + i; return (f[c] * (1 - u) + f[c + 1] * u) * (1 - w) + (f[c + W] * (1 - u) + f[c + W + 1] * u) * w }
const MARCO = { X0: -40, Y0: 330, paso: 2, W: 841, H: 381 }
// Per column, near to far: which point of the ground each pixel sees.
function vista(t, { X0, Y0, paso, W, H } = MARCO) {
  const o = { W, H, z: new Float32Array(W * H).fill(NaN), gx: new Float32Array(W * H), gz: new Float32Array(W * H), hor: new Float32Array(W * H), x: new Float32Array(W * H), cresta: new Float32Array(W * H), cima: new Float32Array(W) }
  const z1 = t.z0 + (t.N - 1) * t.cel
  for (let c = 0; c < W; c++) {
    const k = (X0 + c * paso - 800) / F
    let y = 1e9, zp = t.z0
    for (let z = Math.max(t.z0, 1); z < z1; z += Math.max(t.cel * 0.5, z * 0.0016)) {
      const a = (k * z - t.x0) / t.cel, b = (z - t.z0) / t.cel, h = mu(t, t.h, a, b), sy = HZ + (F * (HC - h)) / z
      if (sy < y) {
        const y0 = Math.min(y, Y0 + H * paso + 4)
        for (let q = Math.max(0, Math.ceil((sy - Y0) / paso)); q < Math.min(H, (y0 - Y0) / paso); q++) {
          const f = y === 1e9 ? 1 : (y - (Y0 + q * paso)) / (y - sy), Z = zp + (z - zp) * f, A = (k * Z - t.x0) / t.cel, B = (Z - t.z0) / t.cel, i = q * W + c
          o.z[i] = Z; o.x[i] = k * Z; o.gx[i] = mu(t, t.gx, A, B); o.gz[i] = mu(t, t.gz, A, B); o.hor[i] = mu(t, t.hor, A, B); o.cresta[i] = mu(t, t.cresta, A, B)
        }
        y = sy
      }
      zp = z
    }
    o.cima[c] = y
  }
  return o
}
// Direct light at a given Sun height, in degrees.
function luces(v, el) {
  const e = (el * Math.PI) / 180, az = (SOL_AZ * Math.PI) / 180, L = [-Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)], te = Math.tan(e)
  const dir = new Float32Array(v.W * v.H)
  for (let i = 0; i < dir.length; i++) {
    if (Number.isNaN(v.z[i])) { dir[i] = NaN; continue }
    const n = Math.hypot(v.gx[i], v.gz[i], 1), nl = (-v.gx[i] * L[0] + L[1] - v.gz[i] * L[2]) / n
    dir[i] = Math.max(0, nl) * suave((te * 1.06 - v.hor[i]) / (0.05 + te * 0.12))
  }
  return dir
}

// ---------- Outlines ----------

const area = l => { let s = 0; for (let i = 0; i < l.length; i++) { const [a, b] = l[i], [c, d] = l[(i + 1) % l.length]; s += a * d - c * b } return s / 2 }
function dp(l, tol, abierta = false) {
  const n = l.length, vivo = new Uint8Array(n); let b = n - 1, md = -1
  if (!abierta) for (let i = 0; i < n; i++) { const d = Math.hypot(l[i][0] - l[0][0], l[i][1] - l[0][1]); if (d > md) { md = d; b = i } }
  vivo[0] = vivo[b] = 1
  const pila = abierta ? [[0, b]] : [[0, b], [b, n]]
  while (pila.length) {
    const [i, j] = pila.pop(), p = l[i], q = l[j % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-9
    let m = -1, mk = tol
    for (let k = i + 1; k < j; k++) { const d = Math.abs((q[0] - p[0]) * (p[1] - l[k][1]) - (p[0] - l[k][0]) * (q[1] - p[1])) / L; if (d > mk) { mk = d; m = k } }
    if (m > 0) { vivo[m] = 1; pila.push([i, m], [m, j]) }
  }
  return l.filter((_, i) => vivo[i])
}
// A sharp corner gets two points close to it so the curve does not round it off.
function esquinas(l, r) {
  const n = l.length
  return l.flatMap((p, i) => {
    const a = l[(i + n - 1) % n], b = l[(i + 1) % n], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], A = Math.hypot(...u), B = Math.hypot(...v)
    const c = (u[0] * v[0] + u[1] * v[1]) / (A * B)
    if (c < -0.35) return [p]
    return [...(A > 3 * r ? [[p[0] + (u[0] / A) * r, p[1] + (u[1] / A) * r]] : []), p, ...(B > 3 * r ? [[p[0] + (v[0] / B) * r, p[1] + (v[1] / B) * r]] : [])]
  })
}
const num = v => (v < 0 ? '' : ' ') + v, pega = d => d.replace(/([a-z]) /g, '$1')
function curvo(l, esc) {
  const red = ([x, y]) => [Math.round(x * esc), Math.round(y * esc)], medio = (a, b) => [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]
  let p = medio(red(l[0]), red(l[1])), c = [2 * p[0] - red(l[0])[0], 2 * p[1] - red(l[0])[1]], d = `q${num(c[0] - p[0])}${num(c[1] - p[1])}`
  const ini = p
  for (let i = 1; i <= l.length; i++) { const m = medio(c, red(l[(i + 1) % l.length])); d += (i === 2 ? 't' : '') + num(m[0] - p[0]) + num(m[1] - p[1]); c = [2 * m[0] - c[0], 2 * m[1] - c[1]]; p = m }
  return `M${ini[0]} ${ini[1]}${pega(d)}z`
}
function traza(f, M, n, { tol = 1, min = 60, esc = 1, r = 4 } = {}) {
  let d = ''
  for (const l0 of contornos(f, M.W, M.H, n, -1)) {
    const l1 = l0.map(([x, y]) => [M.X0 + x * M.paso, M.Y0 + y * M.paso])
    if (Math.abs(area(l1)) < min) continue
    const l = dp(l1, tol)
    if (l.length >= 3) d += curvo(esquinas(l, r), esc)
  }
  return d
}
// Open silhouette: the profile from left to right, closed straight down to `fondo`.
function silueta(pts, fondo, tol, esc = 1) {
  const l = dp(pts, tol, true).map(p => p.map(v => Math.round(v * esc)))
  let d = `M${l[0][0]} ${fondo * esc}V${l[0][1]}`, p = l[0]
  for (let i = 1; i < l.length; i++) { const a = l[i], b = l[i + 1] ?? a, m = i === l.length - 1 ? a : [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]; d += `Q${a[0]} ${a[1]} ${m[0]} ${m[1]}`; p = m }
  return `${d}V${fondo * esc}Z`
}

// ---------- Dunes ----------

const nb = ruido(7), nr = ruido(21), nr2 = ruido(22), nr3 = ruido(23)
const ondula = (A, E, s = 0) => (x, z) => A * fbm(nb, x / E + s, z / E, 3)
// Sand ripples: the wave and, 0 to 1, how strong it is in soft patches.
const rizos = lon => (x, z) => {
  const w = lon * 1.7 * fbm(nr, x / (lon * 9), z / (lon * 9), 2) + 0.35 * lon * fbm(nr2, x / (lon * 2.6), z / (lon * 2.6), 2), f = (z * 0.95 + x * 0.3 + w) / lon
  return [Math.cos(2 * Math.PI * f), suave(0.74 + 1.5 * fbm(nr3, x / (lon * 8), z / (lon * 10), 2))]
}
const CUENCO = [1428, 792]
const POZO = enSuelo(CUENCO[0], CUENCO[1], (F * HC) / (CUENCO[1] - HZ))
const nz = ruido(33)
// Size of the pool whose shore passes through the point, 1 when full. As it dries the water gathers to the left.
const radio = (x, z) => radioP((F * x) / z + 800, (F * HC) / z + HZ)
const radioP = (sx, sy) => {
  let r = 1
  for (let i = 0; i < 12; i++) { const a = (sx - CUENCO[0] + 34 * (1 - Math.min(1, r))) / 148, b = (sy - CUENCO[1]) / 41, g = Math.atan2(b, a); r = Math.hypot(a, b) * (1 + 0.05 * Math.sin(2 * g + 0.4) + 0.06 * Math.sin(3 * g + 2.2) + 0.03 * Math.sin(5 * g + 0.9)) }
  return r
}
const llano = (x, z) => { const r = radio(x, z); return r < 1 ? 1 : Math.exp(-(((r - 1) / 0.95) ** 2)) }
const CAPAS = [
  { id: 'lejos', x0: -2600, x1: 2600, z0: 1500, z1: 5200, cel: 7, base: ondula(8, 420, 3), crestas: [
    { p: [[-60, 580, 2300], [60, 566, 2350], [170, 580, 2300], [250, 594, 2250], [330, 604, 2100]] },
    { p: [[300, 602, 3000], [420, 588, 3000], [540, 578, 2900], [620, 586, 2700], [700, 600, 2500]] },
    { p: [[600, 598, 3900], [760, 580, 3900], [900, 584, 3700], [1000, 596, 3500]] },
    { p: [[860, 612, 2300], [1000, 590, 2250], [1120, 568, 2200], [1230, 580, 2100], [1330, 604, 1900]] },
    { p: [[1420, 590, 2500], [1560, 566, 2500], [1700, 576, 2400]] },
  ] },
  { id: 'medio', x0: -1000, x1: 1350, z0: 480, z1: 1700, cel: 2.4, base: (x, z) => ondula(5, 170)(x, z) + 22 * suave((z - 1250) / 350) * suave(0.5 + 1.6 * fbm(nb, x / 330 + 2, 8, 2)), crestas: [
    { p: [[2200, 640, 1250], [1960, 560, 1200], [1760, 470, 1120], [1630, 404, 1050], [1540, 370, 1000], [1462, 364, 950], [1388, 396, 880], [1312, 452, 805], [1240, 510, 740], [1150, 556, 690], [1124, 588, 645], [1160, 622, 600], [1178, 658, 565], [1172, 700, 535]], k: 3.4 },
    { p: [[-260, 640, 1200], [-90, 566, 1150], [40, 532, 1100], [140, 546, 1000], [226, 590, 900], [214, 622, 820], [320, 650, 740], [430, 672, 680]], k: 3.6 },
    { p: [[430, 640, 1250], [560, 618, 1200], [690, 596, 1150], [800, 606, 1050], [830, 632, 940], [930, 654, 850], [1000, 672, 780]], k: 3.6 },
  ] },
  { id: 'cerca', x0: -460, x1: 500, z0: 62, z1: 660, cel: 1, base: (x, z) => (ondula(2.2, 150)(x, z) + 9 * suave((z - 400) / 160) * (0.4 + fbm(nb, x / 150, 5, 2))) * (1 - llano(x, z)) - 2.2 * llano(x, z), crestas: [
    { p: [[-200, 700, 560], [-40, 650, 480], [110, 626, 420], [236, 652, 360], [292, 690, 320], [262, 736, 280], [322, 786, 235], [450, 830, 202], [580, 880, 172], [690, 936, 150], [780, 978, 141], [860, 1012, 137]], k: 3.4 },
    { p: [[430, 716, 640], [540, 684, 610], [650, 664, 590], [740, 676, 550], [736, 700, 505], [820, 726, 465], [900, 742, 440]], k: 3.6 },
    { p: [[820, 716, 470], [930, 672, 440], [1040, 648, 410], [1130, 668, 380], [1150, 706, 350], [1196, 742, 326], [1230, 778, 306]], k: 3.2 },
    { p: [[1180, 712, 640], [1300, 676, 620], [1420, 656, 600], [1540, 664, 570], [1660, 690, 540], [1800, 720, 520]], k: 3.4 },
    { p: [[1900, 896, 136], [1740, 884, 127], [1590, 908, 115], [1450, 952, 104], [1310, 1006, 95], [1200, 1060, 88]], k: 8 },
  ] },
]

// ---------- Clouds ----------

// Ribbons of high cloud on a plane overhead, opened by perspective and lit on the side that faces the Sun.
const CIELO = { X0: -40, Y0: -30, paso: 3, W: 561, H: 212 }
function nube(sol = [285, 480]) {
  const { s, u: ku, v: kv, giro, um, alto, fino, kf } = { s: 147, u: 0.3, v: 1.5, giro: 0.75, um: -0.03, alto: 650, fino: 2.4, kf: 0.3 }
  const n1 = ruido(s), n2 = ruido(s + 1), n3 = ruido(s + 2), d = new Float32Array(CIELO.W * CIELO.H), luz = new Float32Array(CIELO.W * CIELO.H), co = Math.cos(giro), si = Math.sin(giro)
  for (let j = 0; j < CIELO.H; j++) for (let i = 0; i < CIELO.W; i++) {
    const x = CIELO.X0 + i * CIELO.paso, y = CIELO.Y0 + j * CIELO.paso, q = 260 / Math.max(14, alto - y), X = ((x - 800) / 260) * q, Z = q * 2.2
    const U = X * co + Z * si, V = -X * si + Z * co
    const a = U + 0.35 * fbm(n1, U, V, 3), b = V + 0.35 * fbm(n1, U + 7, V + 3, 3)
    const g = fbm(n2, a * ku, b * kv, 2), f = fbm(n3, a * ku * fino, b * kv * fino, 4, 0.55), cob = fbm(n1, X * 0.35 + 20, Z * 0.35, 2)
    d[j * CIELO.W + i] = g + kf * f + 0.55 * cob - um - 0.12 * suave((x - 420) / 200) * suave((1180 - x) / 200) - 0.5 * suave((y - 535) / 60) - 0.6 * suave((x - 1130) / 60) * suave((y - 380) / 50)
  }
  for (let j = 0; j < CIELO.H; j++) for (let i = 0; i < CIELO.W; i++) {
    const x = CIELO.X0 + i * CIELO.paso, y = CIELO.Y0 + j * CIELO.paso, c = j * CIELO.W + i
    let dx = sol[0] - x, dy = sol[1] + 160 - y; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m
    const at = k => { const a = Math.min(CIELO.W - 1, Math.max(0, Math.round(i + dx * k))), b = Math.min(CIELO.H - 1, Math.max(0, Math.round(j + dy * k * 0.8))); return Math.max(0, d[b * CIELO.W + a]) }
    luz[c] = d[c] > 0 ? d[c] * 0.22 + 1.25 * (d[c] - (at(4) + at(9) + at(15)) / 3) : -1
  }
  return { d, luz }
}

// ---------- Plants ----------

const n3 = v => { const m = Math.hypot(...v) || 1; return v.map(q => q / m) }
// The Sun is low on the left, slightly behind the plants.
const LUZ = n3([-0.82, 0.38, -0.12])
function lienzo(x0, y0, w, h, e) {
  const W = Math.ceil(w * e), H = Math.ceil(h * e), l = { X0: x0, Y0: y0, paso: 1 / e, W, H, z: new Float32Array(W * H).fill(-1e9), masa: new Float32Array(W * H), tono: new Float32Array(W * H).fill(0) }
  const cada = (ax, ay, bx, by, f) => { for (let Y = Math.max(0, Math.floor((ay - y0) * e)); Y <= Math.min(H - 1, (by - y0) * e); Y++) for (let X = Math.max(0, Math.floor((ax - x0) * e)); X <= Math.min(W - 1, (bx - x0) * e); X++) f(X / e + x0, Y / e + y0, Y * W + X) }
  l.tubo = (pts, radio, tono, piel) => {
    const n = pts.length - 1
    for (let i = 0; i < n; i++) {
      const [a, b] = [pts[i], pts[i + 1]], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * e * 1.3))
      for (let q = 0; q < k; q++) {
        const u = q / k, t = (i + u) / n, r = Math.max(0.35, radio(t)), c = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * u)
        cada(c[0] - r, c[1] - r, c[0] + r, c[1] + r, (x, y, m) => { const dx = (x - c[0]) / r, dy = (y - c[1]) / r, d2 = dx * dx + dy * dy; if (d2 > 1) return; const dz = Math.sqrt(1 - d2), z = c[2] + dz * r; if (z < l.z[m]) return; l.z[m] = z; l.masa[m] = 1; l.tono[m] = tono + 0.42 * (dx * LUZ[0] - dy * LUZ[1] + dz * LUZ[2]) + (piel?.(x, y, dx, t) ?? 0) })
      }
    }
  }
  // Pointed leaf from (x, y) to (x2, y2), b wide.
  l.hoja = (x, y, z, x2, y2, z2, b, tono) => {
    const L = Math.hypot(x2 - x, y2 - y)
    if (L < 0.6) return
    const co = (x2 - x) / L, si = (y2 - y) / L
    cada(Math.min(x, x2) - b, Math.min(y, y2) - b, Math.max(x, x2) + b, Math.max(y, y2) + b, (X, Y, m) => { const dx = X - x, dy = Y - y, p = (dx * co + dy * si) / L, q = Math.abs(-dx * si + dy * co) / b; if (p < 0 || p > 1 || q > Math.min(1, 1.6 * (1 - p)) ) return; const zz = z + (z2 - z) * p; if (zz < l.z[m]) return; l.z[m] = zz; l.masa[m] = 1; l.tono[m] = tono })
  }
  return l
}
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
// Date palm frond: a midrib that bends under its weight with leaflets in a V on both sides. y points up in 3D.
function fronda(l, r, o, az, el, L, { peso, fol, ancho, tono, dens }) {
  const al = (a, b) => a + r() * (b - a), N = Math.round(L * dens), pos = [o]
  let d = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]
  const dirs = []
  for (let i = 0; i < N; i++) { const t = i / N; dirs.push(d); const p = pos[i]; pos.push([0, 1, 2].map(k => p[k] + d[k] * (L / N))); d = n3([d[0], d[1] - (peso * (0.25 + 1.6 * t)) / N, d[2]]) }
  const pr = p => [p[0], -p[1] + p[2] * 0.22, p[2]]
  l.tubo(pos.map(pr), t => 1.5 * (1 - t) + 0.45, tono + 0.06)
  for (let i = Math.round(N * 0.12); i < N; i++) {
    const t = i / N, T = dirs[i], S = n3(cruz(T, [0, 1, 0.001])), U = n3(cruz(S, T)), fl = fol * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)) ** 0.7) * (1 - 0.35 * t)
    for (const lado of [-1, 1]) {
      const a = al(0.75, 1.15), v = n3([0, 1, 2].map(k => T[k] * (0.55 + 0.7 * t) + S[k] * lado * a + U[k] * 0.28)), q = fl * al(0.8, 1.15), p = pos[i]
      const f = [p[0] + v[0] * q, p[1] + v[1] * q - q * 0.3 * (1 + peso * 0.3), p[2] + v[2] * q], [A, B] = [pr(p), pr(f)]
      const nr = n3(cruz(v, T)), lum = Math.abs(nr[0] * LUZ[0] + nr[1] * LUZ[1] + nr[2] * LUZ[2])
      l.hoja(A[0], A[1], A[2], B[0], B[1], B[2], ancho, tono + 0.3 * lum - 0.12 + 0.16 * v[0] * LUZ[0] + al(-0.03, 0.03))
    }
  }
}
function palmera({ h, inclina, R, sem, n, desde, hasta, peso, fol = 24, ancho = 1.6, dens = 0.34, falda = 0, e = 2 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a)
  const eje = t => [inclina * h * t ** 1.7, h * t, 0], cima = eje(1)
  const copa = lienzo(cima[0] - R * 1.25, -h - R * 1.05, R * 2.5, R * 2.35, e)
  const o = [cima[0], cima[1], 0]
  for (let i = 0; i < falda; i++) fronda(copa, r, [o[0], o[1] - 5, 0], al(0, 6.28), al(-1.35, -0.9), R * al(0.5, 0.75), { peso: 0.5, fol: fol * 0.5, ancho, tono: 0.2, dens })
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5) / n, az0 = i * 2.39996 + al(-0.2, 0.2), az = v < 0.28 ? (i % 2) * Math.PI + al(-0.45, 0.45) : az0, el = desde + (hasta - desde) * v ** 0.85 + al(-0.08, 0.08)
    fronda(copa, r, [o[0] + Math.cos(az) * 2, o[1] + 4 * (1 - v), Math.sin(az) * 2], az, el, R * (0.8 + 0.3 * Math.sin(Math.PI * v)) * al(0.88, 1.1), { peso: peso * (0.7 + 0.6 * v), fol, ancho, dens, tono: 0.42 + 0.1 * Math.sin(az) - 0.1 * v })
  }
  const tr = lienzo(Math.min(0, cima[0]) - 26, -h - 6, Math.abs(cima[0]) + 52, h + 16, e), nb = ruido(sem + 4)
  const w = h * 0.018 + 2.4
  tr.tubo(Array.from({ length: 40 }, (_, i) => { const p = eje(i / 39); return [p[0], -p[1], 0] }), t => w * (1 - 0.22 * t + 0.6 * Math.exp(-t * h / 9) + 0.35 * Math.exp(-(1 - t) * h / 12)), 0.42, (x, y, dx, t) => { const f = (t * h) / 6.4, c = f + 0.5 * Math.abs(dx) * 2; return 0.13 * (((c % 1) + 1) % 1 > 0.62 ? -1 : 0.35) * (Math.abs(dx) < 0.95 ? 1 : 0) + 0.05 * fbm(nb, x / 4, y / 5, 2) })
  // The foot is cut in an arc so the trunk goes into the sand.
  for (let Y = 0; Y < tr.H; Y++) for (let X = 0; X < tr.W; X++) { const x = X * tr.paso + tr.X0, y = Y * tr.paso + tr.Y0; if (y > 2.5 * Math.sqrt(Math.max(0, 1 - (x / (w * 1.7)) ** 2)) - 1) tr.masa[Y * tr.W + X] = 0 }
  return { copa, tronco: tr, cima: [cima[0], -h] }
}
const cuantil = (l, p) => { const v = []; for (let i = 0; i < l.tono.length; i++) if (l.masa[i]) v.push(l.tono[i]); v.sort((a, b) => a - b); return v[Math.floor((v.length - 1) * p)] }
function tonos(l, ps, { tol = 0.55, min = 5, esc = 2 } = {}) {
  const masa = traza(l.masa, l, 0.5, { tol, min, esc, r: 0.7 }), f = tres(l.tono, l.W, l.H)
  return [masa, ...ps.map(p => traza(f, l, cuantil(l, p), { tol, min, esc, r: 0.7 }))]
}
// Tuft of grass or reeds: thin blades that open from one spot.
function mata({ w, h, n, sem, ancho = 1.3, abre = 0.9, e = 3 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), l = lienzo(-w * 0.75, -h * 1.1, w * 1.5, h * 1.16, e)
  for (let i = 0; i < n; i++) { const x = al(-0.3, 0.3) * w, a = (x / w) * 1.6 * abre + al(-0.35, 0.35) * abre, L = h * al(0.55, 1.05) * (1 - 0.3 * Math.abs(a)), z = al(-5, 5); const m = [x + Math.sin(a) * L * 0.5, -Math.cos(a) * L * 0.62], f = [x + Math.sin(a) * L * 1.05 + a * L * 0.16, -Math.cos(a) * L]; const t = 0.4 + 0.16 * (-x / w) * 2 + z * 0.02 + al(-0.05, 0.05) - 0.12 * Math.sin(a); l.tubo([[x, 0, z], [m[0], m[1], z]], () => ancho * 0.62, t); l.hoja(m[0], m[1], z, f[0], f[1], z, ancho, t + 0.05) }
  return l
}

// ---------- Sign ----------

// A woven rug hanging from a pole by six leather loops; the weave follows the folds.
const LX0 = 21, LX1 = 231, LAZOS = [0.015, 0.2, 0.4, 0.6, 0.8, 0.985]
const barra = x => 8 + 0.012 * (x - 10) + 1.6 * Math.sin(((x - 10) / 232) * Math.PI)
const entre = u => { for (let i = 1; i < LAZOS.length; i++) if (u <= LAZOS[i]) return Math.max(0, (u - LAZOS[i - 1]) / (LAZOS[i] - LAZOS[i - 1])); return 1 }
// Folds: a ridge under each loop that opens and fades downwards, plus two wide waves of wind.
const alto = (u, v) => (1 - v) ** 1.5 * 3.4 * Math.cos(2 * Math.PI * entre(u)) + 2.6 * (0.35 + 0.65 * v) * Math.sin(2 * Math.PI * (1.7 * u + 0.22 * v) + 0.6) + 1.1 * v * Math.sin(2 * Math.PI * (4.1 * u - 0.3 * v) + 2)
const arriba = u => barra(LX0 + (LX1 - LX0) * u) + 7.5 + 3.4 * Math.sin(Math.PI * entre(u)) ** 1.3
const abajo = u => 117 + 1.8 * Math.sin(2 * Math.PI * (1.7 * u + 0.22) + 1.4) + 0.8 * Math.sin(2 * Math.PI * 4.1 * u + 1)
const tela = (u, v) => [LX0 + (LX1 - LX0) * u + 1.5 * v * Math.sin(2 * Math.PI * (1.7 * u + 0.22 * v)) + 2 * v, arriba(u) + (abajo(u) - arriba(u)) * v]
const E = 2
function poli(pts) {
  const q = pts.map(p => tela(...p).map(v => Math.round(v * E)))
  let d = `M${q[0][0]} ${q[0][1]}l`, [px, py] = q[0]
  for (const [x, y] of q.slice(1)) { if (x === px && y === py) continue; d += num(x - px) + num(y - py); [px, py] = [x, y] }
  return d.replace(/l /g, 'l') + 'z'
}
const fr = (u0, u1, n) => Array.from({ length: n + 1 }, (_, i) => u0 + ((u1 - u0) * i) / n)
const franja = (v0, v1, u0 = 0, u1 = 1, n = 22) => poli([...fr(u0, u1, n).map(u => [u, v0]), ...fr(u1, u0, n).map(u => [u, v1])])
// Stepped triangle, as a loom makes it; `s` = 1 points down.
const escalon = (u, v, a, h, n, s = 1) => { const p = []; for (let i = 0; i < n; i++) p.push([u - a * (1 - i / n), v + (s * h * i) / n], [u - a * (1 - i / n), v + (s * h * (i + 1)) / n]); for (let i = n - 1; i >= 0; i--) p.push([u + a * (1 - i / n), v + (s * h * (i + 1)) / n], [u + a * (1 - i / n), v + (s * h * i) / n]); return poli(p) }
const rombo = (u, v, a, h, n) => { const p = []; for (let i = 0; i < n; i++) p.push([u - (a * (i + 1)) / n, v - h * (1 - i / n)], [u - (a * (i + 1)) / n, v - h * (1 - (i + 1) / n)]); const izq = p.map(([x, y]) => [x, y]); const abj = izq.slice().reverse().map(([x, y]) => [x, 2 * v - y]); const der = [...izq, ...abj].slice().reverse().map(([x, y]) => [2 * u - x, y]); return poli([...izq, ...abj, ...der]) }
function letrero() {
  const N = 9, us = Array.from({ length: N }, (_, i) => (i + 0.5) / N)
  const pano = franja(0, 1, 0, 1, 30)
  const campo = franja(0.205, 0.795, 0.045, 0.955)
  const filete = [franja(0.165, 0.187, 0, 1, 14), franja(0.813, 0.835, 0, 1, 14)].join('')
  const dientes = us.map(u => escalon(u, 0.045, 0.05, 0.11, 3) + escalon(u, 0.955, 0.05, 0.11, 3, -1)).join('')
  const nucleo = us.map(u => escalon(u, 0.045, 0.024, 0.055, 2) + escalon(u, 0.955, 0.024, 0.055, 2, -1)).join('')
  const medio = Array.from({ length: 13 }, (_, i) => rombo((i + 1) / 14, 0.5, i % 3 === 0 ? 0.016 : 0.009, i % 3 === 0 ? 0.03 : 0.018, i % 3 === 0 ? 2 : 1)).join('')
  // Light on the ridges that face the Sun, dark in the hollows.
  const M = { X0: LX0 - 4, Y0: 8, paso: 1, W: LX1 - LX0 + 10, H: 116 }, f = new Float32Array(M.W * M.H)
  for (let j = 0; j < M.H; j++) for (let i = 0; i < M.W; i++) { const x = M.X0 + i, y = M.Y0 + j, u = Math.min(1, Math.max(0, (x - LX0) / (LX1 - LX0))), v = Math.min(1, Math.max(0, (y - arriba(u)) / (abajo(u) - arriba(u)))), d = 0.004; f[j * M.W + i] = y < arriba(u) + 1 || y > abajo(u) - 1 || x < LX0 + 2 || x > LX1 + 1 ? 0 : (alto(Math.min(1, u + d), v) - alto(Math.max(0, u - d), v)) / (2 * d * 210) }
  const g = tres(f, M.W, M.H), op = { tol: 1.1, min: 60, esc: E, r: 1 }
  const pliegues = { luz: traza(g, M, 0.075, op), sombra: traza(g.map(q => -q), M, 0.05, op), hondo: traza(g.map(q => -q), M, 0.12, op) }
  // Poles, lashings and loops.
  const l = lienzo(-8, -12, 272, 192, 3), nb = ruido(71)
  const veta = (x, y) => 0.1 * fbm(nb, x / 2.2, y / 16, 2), vetaH = (x, y) => 0.1 * fbm(nb, x / 16, y / 2.2, 2)
  l.tubo([[11, 172, 0], [10.4, 80, 0], [10, -6, 0]], t => 5.2 - 0.9 * t, 0.42, veta)
  l.tubo([[242.6, 172, 0], [242, 80, 0], [241.6, -2, 0]], t => 5 - 0.8 * t, 0.42, veta)
  l.tubo(fr(-3, 256, 12).map(x => [x, barra(x), 6]), t => 3.3 - 0.5 * t, 0.44, vetaH)
  const madera = tonos(l, [0.42, 0.78], { tol: 0.9, min: 9 })
  const k = lienzo(-8, -12, 272, 192, 3)
  for (const x of [10.2, 241.8]) for (let i = 0; i < 4; i++) { const y = barra(x) - 4.2 + i * 2.6; k.tubo([[x - 5.4, y + 1.6, 9], [x, y, 14], [x + 5.4, y - 0.6, 9]], () => 1.15, 0.5) }
  for (const u of LAZOS) { const [x, y] = tela(u, 0.015), b = barra(x); k.tubo([[x - 0.6, y + 2.5, 8], [x - 1.4, b, 12], [x, b - 3.6, 13], [x + 1.4, b, 12], [x + 0.8, y + 2.5, 8]], () => 1.5, 0.46) }
  const cuero = tonos(k, [0.6], { tol: 0.7, min: 4 })
  // Fringe: each strand starts at the edge of the cloth.
  const r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 })()
  const flecos = [0, 1, 2].map(m => Array.from({ length: 30 }, (_, i) => i).filter(i => i % 3 === m).map(i => { const [x, y] = tela(0.012 + (i / 29) * 0.976, 1), h = 8 + 5 * r(); return `M${Math.round(x * E)} ${Math.round((y - 1) * E)}q${Math.round((r() - 0.3) * 4)} ${Math.round(h)} ${Math.round((r() - 0.2) * 5)} ${Math.round(h * E)}` }).join(''))
  return { tela: pano, campo, filete, dientes, nucleo, medio, pliegues, madera, cuero, flecos }
}

// ---------- Dust ----------

// Wall of dust that rolls in from the right: three veils of billows, front edge at x = 0 and base at y = 0.
function polvareda() {
  const r = mulberry(311), al = (a, b) => a + r() * (b - a), M = { X0: -140, Y0: -400, paso: 4, W: 230, H: 112 }, nn = ruido(313)
  return [[330, 30, 46], [235, 0, 38], [130, -34, 28]].map(([alto, corre, R0]) => {
    const f = new Float32Array(M.W * M.H).fill(-9), cima = x => alto * (0.18 + 0.82 * suave((x + 30 - corre) / (alto * 0.95))) * (1 + 0.16 * fbm(nn, x / 80, alto, 2))
    const bola = (x, y, R) => { for (let j = 0; j < M.H; j++) for (let i = 0; i < M.W; i++) f[j * M.W + i] = Math.max(f[j * M.W + i], 1 - Math.hypot(M.X0 + i * 4 - x, M.Y0 + j * 4 - y) / R) }
    for (let x = corre - 20; x < 780; x += R0 * al(0.5, 0.95)) for (let y = -cima(x); y < 30; y += R0 * 0.9) bola(x + (y + cima(x) > R0 ? 0 : al(-6, 6)), y, R0 * al(0.75, 1.3))
    return traza(tres(f, M.W, M.H), M, 0, { tol: 2.4, min: 900, r: 6 })
  })
}
// Sand torn off a crest at (0, 0) and blown to the right.
function estela() {
  const M = { X0: -14, Y0: -74, paso: 2, W: 142, H: 46 }, n = ruido(405), m = ruido(406), f = new Float32Array(M.W * M.H)
  for (let j = 0; j < M.H; j++) for (let i = 0; i < M.W; i++) {
    const x = M.X0 + i * 2, y = M.Y0 + j * 2, t = Math.max(0, x / 250), eje = -2 - 30 * t ** 0.85 + 7 * fbm(m, x / 70, 2, 2), an = 4 + 22 * t ** 0.75, d = Math.abs(y - eje) / an
    f[j * M.W + i] = (x < 0 ? -0.02 * -x : 0) + 0.8 - 0.75 * d ** 1.6 + 0.95 * fbm(n, x / 75 + y / 60, (y - eje) / 7, 3) * suave(t * 5) - 0.75 * suave((t - 0.45) / 0.55)
  }
  return [0.22, 0.58].map((q, k) => traza(tres(f, M.W, M.H), M, q, { tol: 1, min: [60, 40][k], r: 1 }))
}

// ---------- Output ----------

const { W, H, X0, Y0, paso } = MARCO
// Sun height in degrees for each step of the sunset.
const NIVELES = [19, 16, 13.2, 10.7, 8.4, 6.4, 4.7, 3.2, 1.9]
const TOL = { lejos: 1.1, medio: 1.4, cerca: 1.6 }, MIN = { lejos: 90, medio: 260, cerca: 800 }, PASOS = 9
const o = {}
for (const c of CAPAS) {
  const v = vista(campo(c)), op = { tol: TOL[c.id], min: MIN[c.id] }, masa = v.z.map(q => (Number.isNaN(q) ? 0 : 1)), s = (SOL_AZ * Math.PI) / 180
  const perfil = Array.from({ length: W }, (_, i) => [X0 + i * paso, v.cima[i]])
  const lee = v.gx.map((g, i) => (masa[i] ? g * -Math.sin(s) + v.gz[i] * Math.cos(s) : NaN)), leeS = desenfoque(extiende(lee, W, H).map(q => (Number.isNaN(q) ? -1 : q)), W, H, c.id === 'medio' ? 4 : 1)
  // The foot of the great dune stays even behind the palms.
  if (c.id === 'medio') for (let j = 60; j < H; j++) for (let i = j > 167 ? 612 : j > 115 ? 632 : 770; i < W; i++) leeS[j * W + i] = 1
  const e = { masa: silueta(perfil, 1100, 0.6), lee: traza(leeS, MARCO, 0.3, { ...op, min: 400 }), luz: [] }
  for (const el of NIVELES) {
    const dir = luces(v, el), p = Math.sin((el * Math.PI) / 180)
    for (let i = 0; i < dir.length; i++) dir[i] *= 1 - suave((leeS[i] - 0.2) / 0.1)
    const b = tres(extiende(dir, W, H).map(q => (Number.isNaN(q) ? 0 : q)), W, H), suaves = c.id === 'lejos' ? b : desenfoque(b, W, H, c.id === 'cerca' ? 3 : 2)
    e.luz.push([p * 0.36, p * 0.72, p + 0.07, p + 0.17, p + 0.28].map((n, i) => traza(i < 2 ? suaves : b, MARCO, n, i > 2 ? { ...op, min: op.min * 0.3 } : op)))
  }
  if (c.id === 'medio') o.CRESTA = Array.from({ length: 34 }, (_, i) => +v.cima[(50 + i * 10 - X0) / paso].toFixed(1))
  if (c.id === 'cerca') {
    const g = rizos(12), f = new Float32Array(W * H).fill(-1), q = f.slice(), A = new Float32Array(W * H).fill(-9)
    for (let i = 0; i < f.length; i++) if (masa[i]) {
      const z = v.z[i], r = radioP(X0 + (i % W) * paso, Y0 + Math.floor(i / W) * paso), k = suave((v.cresta[i] - 5) / 16) * suave((0.2 - lee[i]) / 0.15) * suave((400 - z) / 170) * suave((r - 1.25) / 0.3), [co, m] = g(v.x[i], z)
      f[i] = co - 2.1 + 1.5 * k * m; q[i] = -co - 2.1 + 1.35 * k * m; A[i] = -r
    }
    const T = t => traza(tres(t, W, H), MARCO, 0, { tol: 0.8, min: 120, r: 2 }), nivel = n => traza(tres(A, W, H), MARCO, -n, { tol: 0.5, min: 60, r: 0.1 })
    o.RIZOS = [T(f), T(q)]
    // The pool from full to almost dry, and the damp sand around it.
    o.POZA = { agua: Array.from({ length: PASOS }, (_, i) => nivel(1 - 0.62 * (i / 8) ** 1.25)), humedo: Array.from({ length: PASOS }, (_, i) => nivel(1.1 - 0.52 * (i / 8) ** 1.25)), lecho: nivel(1.16) }
  }
  o[c.id.toUpperCase()] = e
}
{
  const { d, luz } = nube(), { X0, Y0, W, H } = CIELO, t = (g, n, tol, min) => traza(desenfoque(g, W, H, 1), CIELO, n, { tol, min, r: 3 }), r = mulberry(83)
  o.NUBES = [t(d, 0.02, 1.5, 300), t(luz, 0.09, 1.3, 220), t(luz, 0.17, 1.2, 150)]
  // Stars only where the sky is clear.
  const tapa = (x, y) => Math.max(...[[0, 0], [-4, 0], [4, 0], [0, -4], [0, 4]].map(([a, b]) => d[Math.max(0, Math.round((y - Y0) / 3) + b) * W + Math.min(W - 1, Math.max(0, Math.round((x - X0) / 3) + a))]))
  o.ESTRELLAS = []
  while (o.ESTRELLAS.length < 54) { const x = Math.round(r() * 1600), y = Math.round(6 + r() ** 1.3 * 330), t = +(0.5 + r() ** 3 * 1.3).toFixed(1); if (tapa(x, y) < 0 && Math.hypot(x - 285, (y - 420) * 1.2) > 250 && y < 430 - Math.max(0, x - 1250) * 0.25 && o.ESTRELLAS.every(q => Math.hypot(q[0] - x, q[1] - y) > 34)) o.ESTRELLAS.push([x, y, t]) }
}
const COPAS = { a: { h: 250, inclina: 0.12, R: 96, sem: 5, n: 34, desde: 1.3, hasta: -0.55, peso: 1.15, falda: 3 }, b: { h: 170, inclina: -0.2, R: 80, sem: 12, n: 28, desde: 1.3, hasta: -0.4, peso: 1.2, falda: 2 } }
o.PALMAS = Object.fromEntries(Object.entries(COPAS).map(([k, m]) => {
  const p = palmera(m)
  return [k, { cima: p.cima, tronco: tonos(p.tronco, [0.5, 0.8], { tol: 0.8 }), verde: tonos(p.copa, [0.45, 0.8], { tol: 0.88 }) }]
}))
// One dry crown for every palm, drawn around its own heart.
{
  const q = palmera({ ...COPAS.a, h: 1, inclina: 0, n: 15, desde: 1.15, hasta: -1, peso: 2.1, falda: 8, fol: 16, R: 88 })
  o.SECA = tonos(q.copa, [0.5, 0.82], { tol: 0.8 })
}
o.MATAS = [mata({ w: 40, h: 44, n: 26, sem: 3 }), mata({ w: 60, h: 26, n: 30, sem: 8, abre: 1.4 })].map(l => tonos(l, [0.5, 0.82], { tol: 0.55 }))
o.LETRERO = letrero()
o.POLVO = polvareda()
o.ESTELA = estela()

const largo = x => (typeof x === 'string' ? x.length : typeof x === 'number' ? 4 : Object.values(x).reduce((s, v) => s + largo(v), 0))
console.log(Object.entries(o).map(([k, v]) => `${k} ${largo(v)}`).join(' | '))
const js = v => (typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? `[${v.map(js).join(', ')}]` : typeof v === 'object' ? `{ ${Object.entries(v).map(([k, w]) => `${k}: ${js(w)}`).join(', ')} }` : String(v))
const TIPOS = { ESTRELLAS: ': [number, number, number][]', PALMAS: ": Record<'a' | 'b', { cima: [number, number]; tronco: string[]; verde: string[] }>" }
writeFileSync(join(ROOT, 'hooks', 'ocaso-relieve.ts'), `// Generado por tools/ocaso.mjs; no editar a mano.\n${Object.entries(o).map(([k, v]) => `export const ${k}${TIPOS[k] ?? ''} = ${js(v)}\n`).join('')}`.replaceAll('\n', '\r\n'))
