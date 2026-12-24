// 3D noise, broken blocks and a ray marcher over signed distance fields, split among worker threads. Used by abisal.mjs.
import { Worker } from 'node:worker_threads'
import { availableParallelism } from 'node:os'

const perm = new Uint8Array(1024)
{ let a = 20261224; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; const b = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0;[b[i], b[j]] = [b[j], b[i]] } for (let i = 0; i < 1024; i++) perm[i] = b[i & 255] }
const mod = (a, n) => ((a % n) + n) % n
const GR = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]]
// Gradient noise, periodic in y every `py` cells (0: not periodic).
export function ruido3(x, y, z, py = 0, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z
  const y0 = py ? mod(Y, py) : Y, y1 = py ? mod(Y + 1, py) : Y + 1
  const h = (i, yy, k) => GR[perm[perm[perm[(X + i + s) & 255] + (yy & 255)] + ((Z + k) & 255)] % 12]
  const d = (g, a, b, c) => g[0] * a + g[1] * b + g[2] * c
  const f = t => t * t * t * (t * (t * 6 - 15) + 10), fu = f(u), fv = f(v), fw = f(w), l = (a, b, t) => a + (b - a) * t
  return l(l(l(d(h(0, y0, 0), u, v, w), d(h(1, y0, 0), u - 1, v, w), fu), l(d(h(0, y1, 0), u, v - 1, w), d(h(1, y1, 0), u - 1, v - 1, w), fu), fv), l(l(d(h(0, y0, 1), u, v, w - 1), d(h(1, y0, 1), u - 1, v, w - 1), fu), l(d(h(0, y1, 1), u, v - 1, w - 1), d(h(1, y1, 1), u - 1, v - 1, w - 1), fu), fv), fw)
}
export const fbm3 = (x, y, z, o = 3, py = 0, s = 0, g = 0.5) => { let a = 1, t = 0, r = 0; for (let i = 0; i < o; i++) { r += a * ruido3(x, y, z, py, s + i * 37); t += a; a *= g; x *= 2; y *= 2; z *= 2; py *= 2 } return r / t }
const az = (i, j, k, s) => perm[perm[perm[(i + s) & 255] + (j & 255)] + (k & 255)] / 255
// Broken blocks: each Voronoi cell is a plane with its own tilt and height. Returns [relief -1..1, distance to the border]. Periodic in y.
export function bloques(x, y, z, py = 0, s = 0, des = 0.9, incl = 0.9) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9, b = 9, v = 0
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const [cx, cy, cz] = [X + i, Y + j, Z + k], q = py ? mod(cy, py) : cy
    const dx = x - cx - 0.5 - des * (az(cx, q, cz, s) - 0.5), dy = y - cy - 0.5 - des * (az(cx, q, cz, s + 51) - 0.5), dz = z - cz - 0.5 - des * (az(cx, q, cz, s + 97) - 0.5)
    const d = Math.hypot(dx, dy, dz)
    if (d < a) { b = a; a = d; v = az(cx, q, cz, s + 143) - 0.5 + incl * ((az(cx, q, cz, s + 171) - 0.5) * dy + (az(cx, q, cz, s + 201) - 0.5) * dz) * 2 } else if (d < b) b = d
  }
  return [v, b - a]
}
export const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25 }
export const smax = (a, b, k) => -smin(-a, -b, k)
export const suave = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
export const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))

// cfg: { x0, y0, w, h, e, inc, z0, z1, paso } and sdf(p) -> distance (or [distance, material]).
export function filas(sdf, cfg, q0, q1) {
  const { x0, y0, w, e, inc = 0.2, z0 = -200, z1 = 600, paso = 0.6, max = 220, ao = [4, 10, 22] } = cfg
  const W = Math.round(w * e), n = (q1 - q0) * W, [c, s] = [Math.cos(inc), Math.sin(inc)]
  const o = { z: new Float32Array(n).fill(NaN), nx: new Float32Array(n), ny: new Float32Array(n), nz: new Float32Array(n), ao: new Float32Array(n), mat: new Uint8Array(n), wx: new Float32Array(n), wy: new Float32Array(n), wz: new Float32Array(n) }
  const D = (x, y, z) => { const v = sdf(x, y, z); return typeof v === 'number' ? v : v[0] }
  for (let q = q0; q < q1; q++) for (let i = 0; i < W; i++) {
    const X = x0 + (i + 0.5) / e, V = -(y0 + (q + 0.5) / e)
    let t = z0, k = 0, d = 0, hit = false
    for (; k < max && t < z1; k++) { d = D(X, V * c - t * s, V * s + t * c); if (d < 0.12) { hit = true; break } t += Math.max(0.12, d * paso) }
    if (!hit) continue
    const [x, y, z] = [X, V * c - t * s, V * s + t * c], g = cfg.eps ?? 0.8, m = (q - q0) * W + i
    let a = D(x + g, y, z) - D(x - g, y, z), b = D(x, y + g, z) - D(x, y - g, z), f = D(x, y, z + g) - D(x, y, z - g)
    const L = Math.hypot(a, b, f) || 1; a /= L; b /= L; f /= L
    let oc = 0, pes = 0; ao.forEach((r, j) => { const p = 1 / (j + 1); oc += p * lim(D(x + a * r, y + b * r, z + f * r) / r, 0, 1); pes += p })
    o.z[m] = t; o.nx[m] = a; o.ny[m] = b; o.nz[m] = f; o.ao[m] = oc / pes; o.wx[m] = x; o.wy[m] = y; o.wz[m] = z
    const v = sdf(x, y, z); o.mat[m] = typeof v === 'number' ? 1 : v[1]
  }
  return o
}
// Renders a field { cfg, sdf } in the threads of `modulo`, which must answer [first row, last row] with filas().
export async function marcha(modulo, nombre, { cfg }, hilos = Math.max(2, Math.min(10, availableParallelism() - 4))) {
  const W = Math.round(cfg.w * cfg.e), H = Math.round(cfg.h * cfg.e), lotes = Math.ceil(H / 24), r = { W, H, cfg }
  let sig = 0
  for (const k of ['z', 'nx', 'ny', 'nz', 'ao', 'wx', 'wy', 'wz']) r[k] = new Float32Array(W * H)
  r.mat = new Uint8Array(W * H)
  await Promise.all(Array.from({ length: Math.min(hilos, lotes) }, () => new Promise((ok, no) => {
    const w = new Worker(modulo, { workerData: nombre })
    const da = () => { if (sig >= lotes) { w.terminate(); return ok() } const i = sig++; w.postMessage([i * 24, Math.min(H, (i + 1) * 24)]) }
    w.on('message', ([a, o]) => { for (const k in o) r[k].set(o[k], a * W); da() }); w.on('error', no); da()
  })))
  return r
}
