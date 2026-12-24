// node tools/tormenta.mjs  Rebuilds hooks/tormenta-relieve.ts: the clouds, tree and flooded track of the Storm.
// The clouds are ray marched through a density volume in worker threads; the rest is modelled in simple 3D. Takes about 6 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, fbm, mulberry, ruido, suave } from './terreno.mjs'

// ---------- Noise ----------

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t
// Distance to the nearest of one random point per cell.
function worley(sem) {
  const r = mulberry(sem), P = Float32Array.from({ length: 4096 * 3 }, () => r())
  return (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z
    let m = 9
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = (((X + i) & 15) | (((Y + j) & 15) << 4) | (((Z + k) & 15) << 8)) * 3
      const a = i + P[c] - u, b = j + P[c + 1] - v, d = k + P[c + 2] - w, q = a * a + b * b + d * d
      if (q < m) m = q
    }
    return Math.sqrt(m)
  }
}
// Smooth value noise in 3D, -1..1.
function valor(sem) {
  const r = mulberry(sem), V = Float32Array.from({ length: 32768 }, () => r() * 2 - 1), f = t => t * t * (3 - 2 * t)
  return (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z)
    const g = (i, j, k) => V[((X + i) & 31) | (((Y + j) & 31) << 5) | (((Z + k) & 31) << 10)]
    const a = mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), b = mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v)
    return mix(a, b, w)
  }
}
const oct = (n, x, y, z, o = 3) => { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y, z); t += a; a *= 0.5; x = x * 2.03 + 7; y *= 2.03; z *= 2.03 } return s / t }
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }

// ---------- Clouds ----------

const w1 = worley(3), w2 = worley(8), v1 = valor(5), v2 = valor(9)
// Billows: rounded cells at falling sizes, 0..1
const bill = (x, y, z) => { const a = Math.max(0, 1 - w1(x, y, z)), b = Math.max(0, 1 - w2(x * 2.1, y * 2.1, z * 2.1)), c = Math.max(0, 1 - w1(x * 4.4 + 5, y * 4.4, z * 4.4)); return a * 0.6 + b * 0.27 + c * 0.13 }
const F = 1600, HZ = 700, CX = 800

// ---------- Supercell ----------
const C = [-5.5, 16.5]
const TORRES = [[0, 0, 1.8, 6.6], [1.9, -0.7, 1.15, 5.0], [3.4, -0.4, 0.95, 4.1], [4.8, 0.1, 0.8, 3.4], [6.0, 0.3, 0.6, 2.9], [-2.1, 0.1, 1.15, 5.2], [-3.6, 0.4, 0.9, 4.0]]
function dSuper(x, y, z) {
  const X = x - C[0] - 0.16 * (y - 2), Z = z - C[1], R = Math.hypot(X, Z)
  if (R > 8.2 || y > 7.6 || y < 0.9) return 0
  const a = Math.atan2(Z, X), wx = 0.35 * v1(x * 0.8, y * 0.8, z * 0.8), wy = 0.3 * v1(x * 0.8 + 9, y * 0.8, z * 0.8)
  let t = 9
  for (const [fx, fz, fr, ft] of TORRES) { const r = Math.hypot(X + wx - fx, Z - fz), k = (y - 2) / (ft - 2); t = smin(t, Math.max(r - fr * (1.08 - 0.25 * k + 0.12 * Math.sin(k * 5 + fx)), (y + wy - ft) * 0.9 + 0.5 * (r / fr) ** 2 * 0.6), 0.4) }
  t = Math.max(t, 2.7 - y)
  const alto = sm(2.6, 3.4, y)
  let b = Math.max(R - mix(3.15, 2.2, sm(2.0, 3.3, y)), 2.05 + 0.1 * Math.sin(a * 2 + 1) - y, y - 3.5)
  for (const [fx, fz, fr] of TORRES) b = smin(b, Math.max(Math.hypot(X - fx, Z - fz) - fr * 1.05, y - 3.2, 2.1 - y), 0.4)
  const wyy = 1.4 + 0.18 * Math.sin(X * 1.7 + 1) + 0.12 * (X + 0.5)
  b = smin(b, Math.max(Math.hypot((X + 0.55) / 1.15, Z + 0.9) - mix(0.65, 1.5, sm(1.3, 2.1, y)), wyy - y, y - 2.4), 0.4)
  const d = Math.min(t, b)
  if (d > 0.75) return 0
  const yy = y + 0.1 * a + 0.2 * v1(X * 0.45, 3, Z * 0.45)
  let plato = 0
  for (const [k, amp] of [[2.14, 0.42], [2.5, 0.28], [2.8, 0.36], [3.2, 0.24]]) { const f = yy - k; if (f > -0.08) plato = Math.max(plato, amp * (0.6 + 0.55 * v1(a * 1.6 + k * 9, k * 7, 1)) * sm(-0.08, 0.04, f) * (1 - clamp(f / 0.42)) ** 1.2) }
  plato += 0.07 * v2(X * 1.3 + a * 2, y * 8, Z * 1.3)
  const q = bill(x * 0.85 + wx, y * 0.85 + wy, z * 0.85)
  const s = Math.min(t - 1.15 * q + 0.28, b - plato * sm(1.9, 2.15, y) - sm(2.35, 1.8, y) * (0.75 * q - 0.18) + alto * 0.5)
  const hilacha = 0.12 * oct(v2, x * 3.4, y * 3.4, z * 3.4, 3)
  return clamp((-s + hilacha) / 0.16)
}

// ---------- Volume renderer ----------
// Moonlight fades away from the gap, so only the clouds around it get a bright edge.
const cercaLuna = (sx, sy) => 0.1 + 1.05 * Math.exp(-Math.hypot((sx - 1255) / 1.25, sy - 235) / 150)
function rayo({ den, sx, sy, z0, z1, ds, sigma, L, dl = 0.22, nl = 5, sigmaL = 1, amb, contra = false }) {
  const dx = (sx - CX) / F, dy = (HZ - sy) / F
  const fl = contra ? cercaLuna(sx, sy) : 0.82
  let T = 1, lum = 0, z = z0 + ds * (((Math.sin(sx * 12.9898 + sy * 78.233) * 43758.5453) % 1 + 1) % 1), vac = 0
  while (z < z1 && T > 0.02) {
    const x = dx * z, y = dy * z, r = den(x, y, z)
    if (r <= 0.001) { z += ds * (vac > 2 ? 2.2 : 1); vac++; continue }
    vac = 0
    let tau = 0, h = dl
    for (let k = 0; k < nl; k++) { const t = h * (k + 0.5); tau += den(x + L[0] * t, y + L[1] * t, z + L[2] * t) * h; h *= 1.25 }
    const luz = 0.72 * Math.exp(-tau * sigmaL * 3.2) + 0.34 * Math.exp(-tau * sigmaL * 0.7), a = 1 - Math.exp(-r * sigma * ds)
    lum += T * a * (fl * luz * (0.55 + 0.45 * (1 - Math.exp(-r * 3))) + amb(x, y, z)); T *= 1 - a
    z += ds
  }
  return [1 - T, 1 - T > 0.01 ? lum / (1 - T) : 0]
}
const n3 = v => { const m = Math.hypot(...v); return v.map(q => q / m) }
const PASO = 2.5
function fila(c, q) { const W = Math.round(c.w / PASO), A = new Float32Array(W), B = new Float32Array(W); for (let i = 0; i < W; i++) [A[i], B[i]] = rayo({ ...c, sx: c.x0 + i * PASO, sy: c.y0 + q * PASO }); return [q, A, B] }
// ---------- Overcast deck seen from below, open around the Moon ----------
const LUNA = [1255, 235]
const v3 = valor(23), w3 = worley(27), w4 = worley(29)
const hueco = (sx, sy) => { const n = 62 * v3(sx / 78, sy / 40, 2) + 34 * v3(sx / 30, sy / 17, 7) + 16 * v3(sx / 13, sy / 9, 4); return ((sx - LUNA[0] + 10) / (150 + n)) ** 2 + ((sy - LUNA[1]) / (100 + n * 0.7)) ** 2 }
// Two halves: the left one comes with the storm, the right one closes in over the plain.
const dTecho = izq => (x, y, z) => {
  if (y < 1.9 || y > 4.2) return 0
  const sx = CX + F * x / z, sy = HZ - F * y / z
  const orilla = izq ? sm(960, 560, sx + 120 * v3(x * 0.8 + 3, y, z * 0.7) + 80 * v3(x * 2.1, y * 2, z * 1.6 + 4) + 0.3 * sy) : sm(420, 640, sx)
  if (orilla <= 0) return 0
  const fin = 10.4 + 1.1 * v3(x * 0.35, 1, 3) + 0.5 * v3(x * 1.1, 4, 3) - 1.2 * sm(-2, -6, x)
  const onda = 0.16 * Math.sin(z * 1.7 + 1.4 * v3(x * 0.3, 1, z * 0.3) + x * 0.4)
  const q = 0.62 * Math.max(0, 1 - w3(x * 0.72, y * 0.5, z * 0.62)) + 0.26 * Math.max(0, 1 - w4(x * 1.7, y * 1.3, z * 1.5)) + 0.12 * Math.max(0, 1 - w3(x * 3.8, y * 3, z * 3.4))
  const base = 2.95 + onda - 1.5 * q * (0.75 + 0.5 * v3(x * 0.4, 8, z * 0.4)) + 0.9 * sm(fin - 1.6, fin + 0.5, z)
  const h = hueco(sx, sy)
  return clamp((y - base + 0.1 * oct(v3, x * 3, y * 3, z * 3, 3)) / 0.22 - 2.2 * (1 - orilla)) * sm(fin + 0.7, fin - 0.4, z) * sm(0.6, 2.4 + 1.2 * v3(sx / 90, sy / 60, 11), h)
}
// Ragged cumulus: ellipsoids in screen px at depth Z, eaten by billows and wisps.
function dBanco(E, Z, sem, g = 1) {
  const a = valor(sem), K = F / Z, w5 = worley(sem + 1), w6 = worley(sem + 2), P = E.map(([cx, cy, rx, ry]) => [(cx - CX) / K, (HZ - cy) / K, rx / K, ry / K])
  return (x, y, z) => {
    const wx = 0.16 * a(x * 1.8, y * 1.8, z * 1.8), wy = 0.12 * g * a(x * 1.8 + 9, y * 1.8 / g, z * 1.8)
    let d = 9
    for (const [cx, cy, rx, ry] of P) { const u = (x + wx - cx) / rx, v = (y + wy - cy) / ry, w = (z - Z) / (rx * 0.8 + 0.2); const k0 = Math.sqrt(u * u + v * v + w * w), m = Math.min(rx, ry); d = smin(d, g < 1 ? (k0 * (k0 - 1)) / (Math.hypot(u / rx, v / ry, w / (rx * 0.8 + 0.2)) || 1) : (k0 - 1) * m, 0.12 * g * g) }
    if (d > 0.4) return 0
    const [X, Y, W] = [x / g, y / g, z / g], q = 0.6 * Math.max(0, 1 - w5(X * 1.9, Y * 1.9, W * 1.9)) + 0.27 * Math.max(0, 1 - w6(X * 4.2, Y * 4.2, W * 4.2)) + 0.13 * Math.max(0, 1 - w5(X * 9, Y * 9, W * 9))
    return clamp((-d + g * (0.62 * q - 0.2 + (g < 1 ? 0.42 : 0.1) * oct(a, X * (g < 1 ? 1.6 : 5), Y * (g < 1 ? 3 : 7), W * 3, 3))) / (0.1 * g))
  }
}
const LL = (() => { const v = [(LUNA[0] - CX) / F, (HZ - LUNA[1]) / F, 1], m = Math.hypot(...v); return v.map(q => q / m) })()

const ambTecho = (x, y, z) => { const sx = CX + F * x / z, sy = HZ - F * y / z; return 0.015 + 0.36 * sm(2.9, 1.9, y) ** 1.4 + 0.05 * sm(700, 100, Math.abs(sx - 1250)) + 0.1 * Math.exp(-(((sx - LUNA[0]) / 300) ** 2) - ((sy - LUNA[1]) / 200) ** 2) }
const CFG = {
  TECHO_IZQ: { x0: -60, y0: -20, w: 1240, h: 460, den: dTecho(true), z0: 3, z1: 12.5, ds: 0.09, sigma: 5, L: LL, contra: true, dl: 0.12, sigmaL: 0.8, amb: ambTecho },
  TECHO_DER: { x0: 400, y0: -20, w: 1260, h: 460, den: dTecho(false), z0: 3, z1: 12.5, ds: 0.09, sigma: 5, L: LL, contra: true, dl: 0.12, sigmaL: 0.8, amb: ambTecho },
  JIRON: { x0: -40, y0: 370, w: 880, h: 190, den: dBanco([[150, 470, 74, 9], [232, 452, 56, 13], [330, 474, 66, 8], [420, 456, 44, 11], [520, 476, 72, 7], [610, 462, 34, 8], [690, 480, 40, 5], [90, 490, 34, 5], [270, 496, 46, 5], [450, 494, 40, 4]], 9, 61, 0.42), z0: 7.5, z1: 10.5, ds: 0.04, sigma: 9, L: LL, contra: true, dl: 0.1, amb: (x, y) => 0.03 + 0.25 * sm(1.5, 1.05, y) },
  BANCO_IZQ: { x0: 620, y0: 60, w: 780, h: 420, den: dBanco([[930, 330, 120, 46], [1040, 290, 105, 60], [1130, 262, 74, 56], [1172, 318, 72, 34], [860, 350, 70, 24], [1010, 338, 150, 28], [1095, 222, 40, 30]], 12, 41), z0: 9, z1: 15, ds: 0.08, sigma: 7, L: LL, contra: true, dl: 0.1, sigmaL: 1.1, amb: (x, y) => 0.045 + 0.15 * sm(2.5, 4.2, y) },
  BANCO_DER: { x0: 1060, y0: 40, w: 940, h: 460, den: dBanco([[1370, 300, 84, 62], [1460, 250, 100, 84], [1570, 290, 120, 78], [1330, 346, 80, 30], [1450, 350, 170, 34], [1640, 330, 130, 50], [1420, 196, 48, 38]], 12, 47), z0: 9, z1: 15, ds: 0.08, sigma: 7, L: LL, contra: true, dl: 0.1, sigmaL: 1.1, amb: (x, y) => 0.045 + 0.15 * sm(2.5, 4.2, y) },
  SUPER: { x0: -260, y0: -20, w: 1320, h: 660, den: dSuper, z0: 11.5, z1: 21, ds: 0.1, sigma: 7, L: n3([0.86, 0.48, -0.12]), amb: (x, y) => 0.03 + 0.1 * sm(1.6, 5, y) },
}

const HILOS = 5
async function volumen(n) {
  const c = CFG[n], [W, H] = [c.w, c.h].map(v => Math.round(v / PASO)), l = { x0: c.x0, y0: c.y0, W, H, A: new Float32Array(W * H), B: new Float32Array(W * H) }
  await Promise.all(Array.from({ length: HILOS }, (_, k) => new Promise((si, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { n, k } })
    w.once('error', no)
    w.once('message', filas => { for (const [q, a, b] of filas) { l.A.set(a, q * W); l.B.set(b, q * W) } si() })
  })))
  return l
}
// Carries the light past the edge, so the feathered rim keeps the colour of the cloud next to it.
function extiende(B, A, W, H, n) { let o = B.slice(), m = Uint8Array.from(A, v => (v > 0.3 ? 1 : 0)); for (let k = 0; k < n; k++) { const m2 = m.slice(), o2 = o.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = y * W + x; if (m[c]) continue; let s = 0, q = 0; for (const d of [-1, 1, -W, W, -W - 1, W + 1, W - 1, 1 - W]) if (m[c + d]) { s += o[c + d]; q++ } if (q) { o2[c] = s / q; m2[c] = 1 } } o = o2; m = m2 } return o.map((v, i) => (m[i] ? v : 0)) }
// Edge as nested levels of opacity and light as nested tones, both blurred by the scene.
async function nube(n, { alfa = [0.1, 0.3, 0.55, 0.82], q, tol, area, r = 1, curva = true }) {
  const l = await volumen(n), { W, H } = l, A = desenfoque(l.A, W, H, 1)
  let L = extiende(l.B, l.A, W, H, 7); L = r ? desenfoque(L, W, H, r) : tres(tres(L, W, H), W, H)
  // The flank is a step darker, and a stray wisp under the base is left out.
  if (n === 'SUPER') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { L[y * W + x] *= 1 - 0.2 * sm(560, 800, l.x0 + x * PASO); if (Math.hypot(l.x0 + x * PASO - 370, l.y0 + y * PASO - 556) < 34) L[y * W + x] = Math.min(L[y * W + x], 0.03) }
  const v = []; for (let i = 0; i < L.length; i += 3) if (l.A[i] > 0.5) v.push(L[i]); v.sort((a, b) => a - b)
  const T = (f, k, a) => aTrazo(contornos(f, W, H, k, -1), { X0: l.x0, Y0: l.y0, paso: PASO, esc: 1, curva, tol: () => tol, areaMin: () => a })
  return { caja: [l.x0, l.y0, W * PASO, H * PASO], masa: alfa.map(k => T(A, k, Math.max(700, area * 1.5))), tonos: q.map(k => T(L, v[Math.floor(v.length * k)], area)) }
}

// ---------- Tree ----------

const LUZ_ARBOL = n3([-0.3, 0.86, 0.34])
function lienzo(x0, y0, w, h, e) {
  const W = Math.ceil(w * e), H = Math.ceil(h * e)
  const l = { x0, y0, W, H, e, z: new Float32Array(W * H).fill(-1e9), masa: new Float32Array(W * H), tono: new Float32Array(W * H), lena: new Float32Array(W * H) }
  l.tubo = (pts, radio, tono, corteza) => {
    const n = pts.length - 1
    for (let i = 0; i < n; i++) {
      const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L * e * 1.4))
      for (let q = 0; q < k; q++) {
        const u = q / k, t = (i + u) / n, r = Math.max(0.4, radio(t)), cx = a[0] + (b[0] - a[0]) * u, cy = a[1] + (b[1] - a[1]) * u, cz = a[2] + (b[2] - a[2]) * u
        for (let Y = Math.floor((cy - r - y0) * e); Y <= (cy + r - y0) * e; Y++) for (let X = Math.floor((cx - r - x0) * e); X <= (cx + r - x0) * e; X++) {
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue
          const dx = (X / e + x0 - cx) / r, dy = (Y / e + y0 - cy) / r, d2 = dx * dx + dy * dy
          if (d2 > 1) continue
          const dz = Math.sqrt(1 - d2), c = Y * W + X, zz = cz + dz * r
          if (zz < l.z[c]) continue
          l.z[c] = zz; l.masa[c] = 1; l.lena[c] = 1
          l.tono[c] = tono + 0.5 * (dx * -0.72 - dy * 0.35 + dz * 0.3) + (corteza?.(X / e + x0, Y / e + y0) ?? 0)
        }
      }
    }
  }
  l.pinta = (x, y, zc, a, b, ang, tono) => {
    const [co, si] = [Math.cos(ang), Math.sin(ang)]
    for (let Y = Math.floor((y - a - y0) * e); Y <= (y + a - y0) * e; Y++) for (let X = Math.floor((x - a - x0) * e); X <= (x + a - x0) * e; X++) {
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue
      const dx = X / e + x0 - x, dy = Y / e + y0 - y, p = (dx * co + dy * si) / a, q = (-dx * si + dy * co) / b
      if (Math.abs(p) > 1 || Math.abs(q) > 1 - p * p) continue
      const c = Y * W + X
      if (zc < l.z[c]) continue
      l.z[c] = zc; l.masa[c] = 1; l.lena[c] = 0; l.tono[c] = tono
    }
  }
  return l
}
function dilata(l, f, n) {
  const { W, H } = l; let m = Uint8Array.from(l.masa), o = Float32Array.from(f)
  for (let k = 0; k < n; k++) { const m2 = m.slice(), o2 = o.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = y * W + x; if (m[c]) continue; let s = 0, q = 0; for (const d of [-1, 1, -W, W]) if (m[c + d]) { s += o[c + d]; q++ } if (q) { o2[c] = s / q; m2[c] = 1 } } m = m2; o = o2 }
  return o
}
const cuantil = (l, f, p) => { const v = []; for (let i = 0; i < f.length; i++) if (l.masa[i]) v.push(f[i]); v.sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * p))] }
function arbol() {
  const r = mulberry(77), al = (a, b) => a + r() * (b - a)
  const l = lienzo(1040, 385, 440, 450, 2)
  const E = 1.12, B = [1392, 806], T = ([x, y, z = 0]) => [B[0] + (x - 1306) * E, B[1] + (y - 802) * E, z * E]
  const nb = ruido(8), nc = ruido(9)
  const corteza = (x, y) => 0.2 * (1 - Math.abs(fbm(nb, (x + 0.35 * y) / 6, y / 46, 3)) * 2.6)
  const spline = (P, m = 9) => { const o = [], g = i => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < m; j++) { const t = j / m, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))) } o.push(P.at(-1)); return o }
  const rama = (P, w0, w1, co) => l.tubo(spline(P.map(T)), t => (E * (w0 + (w1 - w0) * t ** 0.8)) / 2, 0.3, co)
  // Same skeleton as the original tree: trunk leaning with the wind, crown trailing to the left.
  l.tubo(spline([[1311, 812], [1318, 780], [1325, 742], [1310, 690], [1288, 640]].map(T)), t => E * (12.5 + 7.5 * (1 - t) ** 1.6 + 7 * Math.exp(-t * 13)), 0.28, corteza)
  for (const [P, a, b] of [
    [[[1288, 650], [1248, 606, 6], [1170, 582, 10]], 22, 11], [[[1170, 582, 10], [1124, 570, 12], [1076, 552, 10]], 11, 3],
    [[[1290, 652], [1290, 594, -4], [1258, 542, -8]], 19, 10], [[[1258, 542, -8], [1238, 508, -6], [1196, 488]], 10, 3],
    [[[1296, 636], [1328, 612, 4], [1338, 588, 6], [1322, 556, 4]], 9, 2.4], [[[1303, 694], [1268, 682, 8], [1222, 676, 12]], 9, 2.4],
    [[[1210, 592, 8], [1190, 560, 4], [1150, 546]], 6, 1.6], [[[1262, 548, -8], [1280, 520, -4], [1272, 494]], 6, 1.6], [[[1124, 570, 10], [1096, 586, 14], [1046, 594, 12]], 5, 1.2], [[[1236, 512, -6], [1200, 518], [1160, 522, 4]], 4.4, 1.4],
  ]) rama(P, a, b, corteza)
  for (const [P, a] of [[[[1306, 792, 8], [1284, 806, 16], [1240, 815, 22]], 15], [[[1320, 792, 8], [1346, 806, 16], [1384, 814, 20]], 13], [[[1312, 796, 14], [1300, 812, 24], [1282, 824, 30]], 14], [[[1318, 796, 12], [1330, 814, 24], [1348, 823, 28]], 11]]) l.tubo(spline(P.map(T)), t => E * (a / 2) * (1 - t) ** 0.8 + 0.4, 0.26, corteza)
  // Foliage pads [x, y, rx, ry, z]
  const MASAS = [[1186, 526, 92, 36, -14], [1262, 532, 50, 30, -16], [1112, 552, 80, 31, 12], [1216, 486, 82, 38, 4], [1052, 590, 40, 13, 16], [1190, 602, 60, 21, 20], [1310, 558, 38, 24, 10], [1216, 672, 40, 11, 18], [1286, 508, 40, 22, 6]]
  for (const [cx, cy, rx, ry, cz] of MASAS) {
    const k = Math.max(4, Math.round(rx / 9))
    for (let i = 0; i < k; i++) {
      const t = al(-0.82, 0.8), sy = al(-0.55, 0.3), x = cx + t * rx, y = cy + sy * ry * (1 - t * t * 0.5) + (t < 0 ? -t * 0.1 * ry : 0), z = cz + al(-12, 12), R = ry * al(0.46, 0.7) + 4
      const n = Math.round(5.2 * (R / 3.6) ** 2)
      for (let j = 0; j < n; j++) {
        const f = al(0, 6.283), v = al(-0.55, 1), s = Math.sqrt(1 - v * v), q = al(0.55, 1.08), nx = Math.cos(f) * s, nz = Math.sin(f) * s
        const p = T([x + nx * R * 1.75 * q - (nx < 0 ? al(0, 0.55) * R : 0), y - v * R * 0.8 * q + (nx < 0 ? 0.14 * R : 0), z + nz * R * q])
        const lum = nx * LUZ_ARBOL[0] + v * LUZ_ARBOL[1] + nz * LUZ_ARBOL[2]
        l.pinta(p[0], p[1], p[2], 5 * al(0.7, 1.35), 2 * al(0.8, 1.25), Math.PI + al(-0.55, 0.45) + (nx < 0 ? -0.1 : 0.15 * v), 0.44 + 0.36 * lum - 0.12 * (y - cy) / ry + al(-0.05, 0.05) - (v < -0.1 ? 0.16 : 0) + 0.06 * (1 - (y - 480) / 200))
      }
    }
  }
  const trz = (f, n, area, tol, m = l) => aTrazo(contornos(tres(f, m.W, m.H), m.W, m.H, n, -1), { X0: m.x0, Y0: m.y0, paso: 1 / m.e, esc: 1, tol: () => tol, areaMin: () => area })
  const lenaM = l.lena.map((v, i) => v && l.masa[i] ? 1 : 0), hojaM = l.masa.map((v, i) => v && !l.lena[i] ? 1 : 0)
  const mL = { ...l, masa: lenaM }, mH = { ...l, masa: hojaM }
  const tL = dilata(mL, l.tono.map((v, i) => lenaM[i] ? v : 0), 2), tH = dilata(mH, l.tono.map((v, i) => hojaM[i] ? v : 0), 2)
  const recorta = (f, m, d) => { const k = dilata({ ...l, masa: m }, m, d); return f.map((v, i) => k[i] ? v : -1) }
  const o = { lena: trz(lenaM, 0.5, 14, 1), lenaMedia: trz(recorta(tL, lenaM, 1), cuantil(mL, l.tono, 0.45), 14, 1.05), lenaLuz: trz(recorta(tL, lenaM, 1), cuantil(mL, l.tono, 0.78), 12, 0.95), hoja: trz(hojaM, 0.5, 30, 1.3), hojaMedia: trz(recorta(tH, hojaM, 1), cuantil(mH, l.tono, 0.42), 46, 1.45), hojaLuz: trz(recorta(tH, hojaM, 1), cuantil(mH, l.tono, 0.72), 34, 1.35), hojaFilo: trz(recorta(tH, hojaM, 1), cuantil(mH, l.tono, 0.92), 20, 1.2) }
  return o
}

// ---------- Ground ----------

function suelo() {
  const enCurva = (pts, x) => { const i = Math.max(1, pts.findIndex(p => p[0] >= x)), [a, b] = [pts[i - 1], pts[i]], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * suave(t) }
  const LOMA = [[-60, 702], [60, 694], [190, 682], [310, 672], [420, 670], [560, 687], [720, 708], [900, 716], [1100, 712], [1300, 704], [1480, 698], [1700, 702]]
  const X0 = -40, Y0 = 660, W = 1680, H = 350, FS = 900
  const nf = ruido(44), yh = x => enCurva(LOMA, x) + 2.2 * fbm(nf, x / 30, 0.5, 3)
  const mundo = (x, y) => { const d = Math.max(3, y - yh(x) + 9), Z = FS / d; return [(x - 800) / FS * Z, Z] }
  // Track from the lower right to the farm.
  const CAMINO = [[1360, 1030], [1335, 985], [1275, 930], [1190, 882], [1070, 840], [900, 800], [730, 772], [590, 748], [498, 725], [425, 707], [375, 697], [352, 691]].map(([x, y]) => mundo(x, y))
  const fino = []; for (let i = 0; i < CAMINO.length - 1; i++) for (let j = 0; j < 12; j++) { const t = j / 12, g = k => CAMINO[clamp(k, 0, CAMINO.length - 1)], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; fino.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))) } fino.push(CAMINO.at(-1))
  const lado = (x, z) => { let m = 1e9, s = 0; for (let i = 0; i < fino.length - 1; i++) { const [a, b] = [fino[i], fino[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), px = x - a[0] - t * dx, pz = z - a[1] - t * dz, d = px * px + pz * pz; if (d < m) { m = d; s = Math.sign(px * dz - pz * dx) } } return s * Math.sqrt(m) }
  const n1 = ruido(51), n2 = ruido(52), n3 = ruido(53), n4 = ruido(54)
  const masa = new Float32Array(W * H), agua = new Float32Array(W * H).fill(1), via = new Float32Array(W * H).fill(-1), tono = new Float32Array(W * H).fill(-1), barro = new Float32Array(W * H).fill(-1), D = new Float32Array(W * H)
  const cresta = Array.from({ length: W }, (_, i) => yh(X0 + i))
  const alt = new Float32Array(W * H)
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const x = X0 + i, y = Y0 + q, c = q * W + i; if (y < cresta[i]) continue
    const d = y - cresta[i] + 9, Z = FS / d, X = (x - 800) / FS * Z, cam = lado(X, Z), an = 0.5 * (1 + 0.25 * fbm(n3, Z * 0.8, 3, 2)), u = Math.abs(cam) / an
    masa[c] = 1; D[c] = d
    const huella = Math.exp(-(((Math.abs(cam) - 0.29) / 0.07) ** 2))
    const pozo = (px, py, rx, ry) => Math.exp(-(((x - px + 14 * fbm(n1, y / 9, 2, 2) + 60 * fbm(n2, x / 50, y / 8, 3)) / rx) ** 2) - ((y - py + 16 * fbm(n1, x / 46, 7, 3)) / ry) ** 2)
    const und = 0.075 * fbm(n1, X / 0.9, Z / 1.5, 3) - 0.1 * (pozo(1480, 862, 120, 13) + pozo(395, 905, 150, 17) + 0.85 * pozo(560, 925, 120, 12) + 0.75 * pozo(1590, 965, 110, 18) + 0.7 * pozo(960, 925, 130, 14))
    // Hollows that flood first: one by the tree, one by the sign.
    alt[c] = und + 0.045 * sm(0.75, 1.25, u) - 0.1 * huella * sm(1.2, 0.9, u) * (0.72 + 0.6 * fbm(n3, Z * 1.3 + Math.sign(cam) * 9, 1, 2)) + 0.025 * fbm(n2, X / 0.22, Z / 0.34, 3) * (u < 1 ? 1 : 0.6)
    via[c] = 1 - u + 0.35 * fbm(n2, x / (0.09 * d + 2), y / (0.05 * d + 1.4), 3)
  }
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const c = q * W + i; if (!masa[c]) continue
    const x = X0 + i, y = Y0 + q, d = D[c]
    agua[c] = alt[c]
    const k = 0.03 * d + 0.9
    // Grass: streaks that grow with nearness, in patches combed by the wind.
    const mata = fbm(n4, (x + 0.5 * (y - 700)) / (9 * k + 26 * Math.exp(-d / 34)), y / (3 * k), 3, 0.5), claro = fbm(n1, x / (34 * k ** 0.6), y / (7 * k ** 0.8), 3)
    tono[c] = via[c] > 0.12 ? -1 : 0.55 * mata + 0.75 * claro + 0.28 * Math.exp(-(((x - 1230) / 330) ** 2)) + 0.24 * sm(60, 6, d)
    const g = i > 0 && i < W - 1 && q > 0 && q < H - 1 ? [(alt[c + 1] - alt[c - 1]) * d, (alt[c + W] - alt[c - W]) * d] : [0, 0]
    barro[c] = via[c] < 0 ? -1 : g[1] * 0.7 - g[0] * 0.5 + 0.3 * fbm(n2, x / (2.2 * k), y / (0.9 * k), 3)
  }
  const seco = tono.slice()
  for (let i = 0; i < W; i++) { const q0 = Math.ceil(cresta[i] - Y0) + 2; let s = 0, k = 0; for (let j = Math.max(0, i - 7); j <= Math.min(W - 1, i + 7); j++) { const v = tono[Math.ceil(cresta[j] - Y0 + 3) * W + j]; if (v > -1) { s += v; k++ } } for (let q = Math.max(0, q0 - 9); q < q0 + 2; q++) tono[q * W + i] = k ? s / k : -1 }
  const cu = (f, m, p) => { const v = []; for (let i = 0; i < f.length; i += 3) if (m(i)) v.push(f[i]); v.sort((a, b) => a - b); return v[Math.floor(v.length * p)] }
  const T = (f, n, s, a, t, curva = true) => aTrazo(contornos(tres(f, W, H), W, H, n, s), { X0, Y0, paso: 1, esc: 1, curva, tol: ([, y]) => t * (0.55 + Math.max(0, y - 700) / 200), areaMin: ([, y]) => a * (0.12 + Math.max(0, y - 690) / 160) })
  const enc = i => via[i] <= 0.12 && masa[i], evia = i => via[i] > 0
  const aguaV = tres(tres(agua, W, H), W, H)
  const o = {
    campo: `M-40 1070${cresta.filter((_, i) => i % 24 === 0).map((y, i) => `L${i * 24 - 40} ${Math.round(y)}`).join('')}L1660 1070Z`,
    hierba: T(tono, cu(tono, enc, 0.6), -1, 1500, 3.2), hierbaLuz: T(seco, cu(tono, enc, 0.86), -1, 950, 2.7),
    via: T(via, 0.06, -1, 120, 1.1), barro: T(barro, cu(barro, evia, 0.72), -1, 110, 1.4),
    agua0: T(aguaV, -0.078, 1, 60, 0.9), agua1: T(aguaV, -0.05, 1, 70, 0.95), agua2: T(aguaV, -0.027, 1, 90, 1.05),
  }
  return o
}

if (!isMainThread) {
  const c = CFG[workerData.n], filas = []
  for (let q = workerData.k; q < Math.round(c.h / PASO); q += HILOS) filas.push(fila(c, q))
  parentPort.postMessage(filas)
} else {
  const M = {}
  M.SUPER = await nube('SUPER', { q: [0.15, 0.34, 0.54, 0.72, 0.86, 0.96], tol: 1.7, area: 300, r: 0 })
  M.TECHO_IZQ = await nube('TECHO_IZQ', { alfa: [0.12, 0.4, 0.78], q: [0.2, 0.42, 0.64, 0.84, 0.97], tol: 2.1, area: 560, curva: false })
  M.TECHO_DER = await nube('TECHO_DER', { alfa: [0.12, 0.4, 0.78], q: [0.2, 0.44, 0.66, 0.84, 0.94, 0.985], tol: 2.1, area: 560, curva: false })
  M.JIRON = await nube('JIRON', { alfa: [0.12, 0.4, 0.75], q: [0.4, 0.75], tol: 2.5, area: 400 })
  M.BANCO_IZQ = await nube('BANCO_IZQ', { q: [0.2, 0.42, 0.62, 0.8, 0.92], tol: 2.1, area: 600 })
  M.BANCO_DER = await nube('BANCO_DER', { q: [0.2, 0.42, 0.62, 0.8, 0.92], tol: 2.1, area: 600 })
  M.ARBOL = arbol()
  M.SUELO = suelo()
  for (const [n, o] of Object.entries(M)) console.log(n, Object.entries(o).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join('').length : v.length}`).join(' | '))
  const valorDe = v => (Array.isArray(v) ? `[${v.map(q => (typeof q === 'string' ? `'${q}'` : q)).join(', ')}]` : `'${v}'`)
  const texto = Object.entries(M).map(([n, o]) => `export const ${n} = {\n${Object.entries(o).map(([k, v]) => `  ${k}: ${valorDe(v)},\n`).join('')}}\n`).join('')
  writeFileSync(join(ROOT, 'hooks', 'tormenta-relieve.ts'), `// Generado por tools/tormenta.mjs; no editar a mano.\n${texto}`.replaceAll('\n', '\r\n'))
}
