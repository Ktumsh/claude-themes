// node tools/relieve.mjs  Rebuilds hooks/cordillera-relieve.ts: an eroded heightfield for the peaks, the foreground,
// the monkey puzzle trees and the rocks, each one lit from the moon and traced as flat outlines. Takes about 10 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './lib.mjs'

// ---------- Noise and heightfield ----------

const mulberry = a => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
function ruido(sem) {
  const r = mulberry(sem), p = Array.from({ length: 512 }, () => 0), g = []
  const b = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0;[b[i], b[j]] = [b[j], b[i]] }
  for (let i = 0; i < 512; i++) { p[i] = b[i & 255]; const a = (b[i & 255] / 256) * 2 * Math.PI; g[i] = [Math.cos(a), Math.sin(a)] }
  const f = t => t * t * t * (t * (t * 6 - 15) + 10), l = (a, b, t) => a + (b - a) * t
  return (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = X & 255, c = Y & 255
    const d = (i, j) => { const q = g[p[p[(a + i) & 255] + ((c + j) & 255)]]; return q[0] * (u - i) + q[1] * (v - j) }
    return 1.5 * l(l(d(0, 0), d(1, 0), f(u)), l(d(0, 1), d(1, 1), f(u)), f(v))
  }
}
const fbm = (n, x, y, o = 4, g = 0.5) => { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y); t += a; a *= g; x *= 2.03; y *= 2.03 } return s / t }
const suave = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
function desenfoque(f, W, H, r) {
  const pasa = (src, w, h) => { const o = new Float32Array(src.length); for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { o[x * h + y] = s / (2 * r + 1); s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)] } } return o }
  let a = f
  for (let k = 0; k < 2; k++) a = pasa(pasa(a, W, H), H, W)
  return a
}
// aristas: ridge lines [[x, z, h], ...] in px; the ground falls away from the nearest one, then rain carves it.
function relieve({ X0, X1, D, cel, aristas, pend, sem, amp, esc, pasos, K, talud, m = 0.5, dif = 0, muro = 0, A0 = 0 }) {
  const W = Math.round((X1 - X0) / cel), N = Math.round(D / cel), h = new Float32Array(W * N)
  const n1 = ruido(sem), n2 = ruido(sem + 1), n3 = ruido(sem + 2), r = mulberry(sem + 3)
  const segs = aristas.flatMap(({ p, s = pend }) => p.slice(1).map((b, i) => [p[i], b, s]))
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    const x0 = X0 + i * cel, z0 = j * cel
    const x = x0 + 16 * fbm(n1, x0 / 90, z0 / 90, 3), z = z0 + 16 * fbm(n2, x0 / 90, z0 / 90, 3)
    let v = -1e9
    for (const [a, b, s] of segs) {
      const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
      const d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)
      v = Math.max(v, a[2] + t * (b[2] - a[2]) - 1.2 * Math.min(d, muro * suave((a[2] - 140) / 160)) - s * 620 * (1 - Math.exp(-d / 620)))
    }
    v = Math.max(v, -40)
    const cresta = 1 - Math.abs(fbm(n3, x / esc, z / (esc * 1.5), 4, 0.55)) * 2
    h[j * W + i] = v + amp * (cresta - 0.6) + (r() - 0.5) * 1.5
  }
  const vec = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, -1, Math.SQRT2]]
  const area = new Float32Array(W * N), rec = new Int32Array(W * N), dist = new Float32Array(W * N)
  let orden = Uint32Array.from({ length: W * N }, (_, i) => i)
  const flujo = new Float32Array(W * N)
  for (let paso = 0; paso < pasos; paso++) {
    orden.sort((a, b) => h[b] - h[a])
    area.fill(1)
    for (const c of orden) {
      const i = c % W, j = (c / W) | 0
      let best = -1, bs = 0, bd = 1
      for (const [dx, dz, d] of vec) {
        const X = i + dx, Z = j + dz
        if (X < 0 || Z < 0 || X >= W || Z >= N) continue
        const s = (h[c] - h[Z * W + X]) / (d * cel)
        if (s <= 0) continue
        const q = s * (0.55 + 0.9 * r())
        if (q > bs) { bs = q; best = Z * W + X; bd = d * cel }
      }
      rec[c] = best; dist[c] = bd
      if (best >= 0) area[best] += area[c]
    }
    for (let k = orden.length - 1; k >= 0; k--) {
      const c = orden[k], b = rec[c]
      if (b < 0) continue
      const f = (K * Math.max(0, Math.pow(area[c], m) - A0)) / dist[c]
      const nuevo = (h[c] + f * h[b]) / (1 + f)
      h[c] = Math.min(h[c], Math.max(nuevo, h[b]))
    }
    if (dif) { const v = h.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < W - 1; i++) { const c = j * W + i; h[c] = v[c] + dif * (0.25 + 0.75 * suave((j * cel - 64) / 90)) * (v[c - 1] + v[c + 1] + v[c - W] + v[c + W] - 4 * v[c]) } }
    // Whatever is steeper than the talus limit slumps a little.
    for (const c of orden) { const b = rec[c]; if (b < 0) continue; const ex = h[c] - h[b] - talud * dist[c]; if (ex > 0) { h[c] -= ex * 0.25; h[b] += ex * 0.25 } }
    if (paso > pasos * 0.5) for (let c = 0; c < W * N; c++) flujo[c] += area[c]
  }
  return { W, N, cel, X0, h, flujo }
}
// Oblique view from the front, tilted. Returns the visible cell for each screen pixel.
function proyecta(t, { Y0, Y1, Yb, inc, zc, paso }) {
  const { W, N, cel, h } = t, [st, ct] = [Math.sin(inc), Math.cos(inc)], H = Math.round((Y1 - Y0) / paso)
  const zi = new Float32Array(W * H).fill(-1), perfil = new Float32Array(W)
  for (let i = 0; i < W; i++) {
    let y = 1e9, jp = N - 1
    for (let j = N - 1; j >= 0; j--) {
      const sy = Yb - h[j * W + i] * ct + (j * cel - zc) * st
      if (sy < y) {
        const y0 = y === 1e9 ? Y1 : y
        for (let q = Math.ceil((sy - Y0) / paso); q < Math.min(H, (y0 - Y0) / paso); q++) if (q >= 0) zi[q * W + i] = y === 1e9 ? N - 1 : j + ((Y0 + q * paso - sy) / (y0 - sy)) * (jp - j)
        y = sy; jp = j
      }
    }
    perfil[i] = y
  }
  return { H, zi, perfil, W, Y0, paso }
}
const muestra = (f, W, N, i, z) => { const j = Math.min(N - 2, Math.max(0, Math.floor(z))), u = Math.min(1, Math.max(0, z - j)); return f[j * W + i] * (1 - u) + f[(j + 1) * W + i] * u }

// ---------- Outlines ----------

const tres = (f, W, H) => { const o = f.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = y * W + x; o[c] = (4 * f[c] + 2 * (f[c - 1] + f[c + 1] + f[c - W] + f[c + W]) + f[c - W - 1] + f[c - W + 1] + f[c + W - 1] + f[c + W + 1]) / 16 } return o }
function extiende(f, W, H) {
  const o = f.slice()
  for (let q = H - 2; q >= 0; q--) for (let i = 0; i < W; i++) { const c = q * W + i; if (Number.isNaN(o[c])) { let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const X = i + k; if (X < 0 || X >= W) continue; const v = o[(q + 1) * W + X]; if (!Number.isNaN(v)) { s += v; n++ } } o[c] = n ? s / n : NaN } }
  return o
}
// Loops where f < nivel (signo 1) or f > nivel (signo -1), closed at the edge of the field.
function contornos(f, W, H, nivel, signo) {
  const g = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1e3 : signo * (nivel - f[y * W + x]))
  const seg = new Map(), pon = (a, b) => { seg.has(a) ? seg.get(a).push(b) : seg.set(a, [b]) }
  const pt = new Map()
  const cruce = (x0, y0, x1, y1, a, b) => { const k = x0 === x1 ? `v${x0},${Math.min(y0, y1)}` : `h${Math.min(x0, x1)},${y0}`; if (!pt.has(k)) { const t = a <= -1e3 || b <= -1e3 ? (a <= -1e3 ? 1 : 0) : a / (a - b); pt.set(k, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]) } return k }
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const a = g(x, y), b = g(x + 1, y), c = g(x + 1, y + 1), d = g(x, y + 1)
    const m = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0)
    if (m === 0 || m === 15) continue
    const T = () => cruce(x, y, x + 1, y, a, b), R = () => cruce(x + 1, y, x + 1, y + 1, b, c), B = () => cruce(x, y + 1, x + 1, y + 1, d, c), I = () => cruce(x, y, x, y + 1, a, d)
    // the inside stays on the right
    const casos = { 1: [[I, T]], 2: [[T, R]], 3: [[I, R]], 4: [[R, B]], 5: [[I, T], [R, B]], 6: [[T, B]], 7: [[I, B]], 8: [[B, I]], 9: [[B, T]], 10: [[T, R], [B, I]], 11: [[B, R]], 12: [[R, I]], 13: [[R, T]], 14: [[T, I]] }
    for (const [p, q] of casos[m]) pon(p(), q())
  }
  const lazos = []
  for (const [ini] of seg) {
    while (seg.get(ini)?.length) {
      const l = []; let k = ini
      while (seg.get(k)?.length) { l.push(pt.get(k)); k = seg.get(k).pop() }
      if (l.length > 2) lazos.push(l)
    }
  }
  return lazos
}
const areaDe = l => { let s = 0; for (let i = 0; i < l.length; i++) { const [a, b] = l[i], [c, d] = l[(i + 1) % l.length]; s += a * d - c * b } return s / 2 }
function dp(l, tol) {
  const n = l.length, vivo = new Uint8Array(n); let a = 0, b = 0, md = -1
  for (let i = 0; i < n; i++) { const d = Math.hypot(l[i][0] - l[0][0], l[i][1] - l[0][1]); if (d > md) { md = d; b = i } }
  vivo[a] = vivo[b] = 1
  const pila = [[a, b], [b, n]]
  while (pila.length) {
    const [i, j] = pila.pop(), p = l[i], q = l[j % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-9
    let m = -1, mk = tol(p)
    for (let k = i + 1; k < j; k++) { const d = Math.abs((q[0] - p[0]) * (p[1] - l[k][1]) - (p[0] - l[k][0]) * (q[1] - p[1])) / L; if (d > mk) { mk = d; m = k } }
    if (m > 0) { vivo[m] = 1; pila.push([i, m], [m, j]) }
  }
  return l.filter((_, i) => vivo[i])
}
const num = v => (v < 0 ? '' : ' ') + v
const pega = d => d.replace(/([a-z]) /g, '$1')
// Closed curve through the midpoints: with `t` each control mirrors the previous one, so it costs the same as a straight line.
function curvo(l, esc) {
  const red = ([x, y]) => [Math.round(x * esc), Math.round(y * esc)]
  const medio = (a, b) => [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]
  let p = medio(red(l[0]), red(l[1]))
  let c = [2 * p[0] - red(l[0])[0], 2 * p[1] - red(l[0])[1]]
  let d = `q${num(c[0] - p[0])}${num(c[1] - p[1])}`
  const ini = p
  for (let i = 1; i <= l.length; i++) {
    const m = medio(c, red(l[(i + 1) % l.length]))
    d += (i === 2 ? 't' : '') + num(m[0] - p[0]) + num(m[1] - p[1])
    c = [2 * m[0] - c[0], 2 * m[1] - c[1]]
    p = m
  }
  return `M${ini[0]} ${ini[1]}${pega(d)}z`
}
// `tol` and `areaMin` are functions of the point, in px.
function aTrazo(lazos, { X0, Y0, paso, tol, areaMin, esc = 1, curva = false }) {
  let d = ''
  for (const l0 of lazos) {
    const l1 = l0.map(([x, y]) => [X0 + x * paso, Y0 + y * paso])
    const centro = [0, 1].map(k => l1.reduce((a, p) => a + p[k], 0) / l1.length)
    if (Math.abs(areaDe(l1)) < areaMin(centro)) continue
    const l = dp(l1, tol)
    if (l.length < 3) continue
    if (curva && l.length > 4) {
      d += curvo(l, esc)
      continue
    }
    let [px, py] = l[0].map(v => Math.round(v * esc))
    d += `M${px} ${py}`
    let t = 'l'
    for (const q of l.slice(1)) {
      const [x, y] = q.map(v => Math.round(v * esc))
      if (x === px && y === py) continue
      t += num(x - px) + num(y - py)
      ;[px, py] = [x, y]
    }
    d += pega(t) + 'z'
  }
  return d
}

// ---------- Trees and rocks ----------

const LUZ = [0.72, 0.62, 0.32]

function lienzo(x0, y0, w, h, e) {
  const W = Math.ceil(w * e), H = Math.ceil(h * e), masa = new Float32Array(W * H), tono = new Float32Array(W * H), nieve = new Float32Array(W * H), z = new Float32Array(W * H).fill(-1e9)
  // Shaded tube along pts [[x, y, z]] with radius radio(t).
  const tubo = (pts, radio, base, conNieve = 0, mate = 1) => {
    const n = pts.length - 1
    for (let i = 0; i < n; i++) {
      const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L * e * 1.5))
      for (let q = 0; q < k; q++) {
        const u = q / k, t = (i + u) / n, r = radio(t), cx = a[0] + (b[0] - a[0]) * u, cy = a[1] + (b[1] - a[1]) * u, cz = a[2] + (b[2] - a[2]) * u
        for (let Y = Math.floor((cy - r - y0) * e); Y <= (cy + r - y0) * e; Y++) for (let X = Math.floor((cx - r - x0) * e); X <= (cx + r - x0) * e; X++) {
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue
          const dx = (X / e + x0 - cx) / r, dy = (Y / e + y0 - cy) / r, d2 = dx * dx + dy * dy
          if (d2 > 1) continue
          const dz = Math.sqrt(1 - d2), c = Y * W + X, zz = cz + dz * r
          if (zz < z[c]) continue
          z[c] = zz; masa[c] = 1
          tono[c] = base + mate * 0.5 * (dx * LUZ[0] - dy * LUZ[1] + dz * LUZ[2])
          nieve[c] = conNieve && dy < -0.05 + 0.25 * dx ? conNieve : 0
        }
      }
    }
  }
  return { W, H, masa, tono, nieve, z, tubo, x0, y0, e }
}
const traza = (l, f, n, area, tol) => aTrazo(contornos(tres(f, l.W, l.H), l.W, l.H, n, -1), { X0: l.x0, Y0: l.y0, paso: 1 / l.e, esc: 2, tol: () => tol, areaMin: () => area })

function araucaria(nombre, { h, sem, edad }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a)
  const l = lienzo(-h * 0.5, -h * 1.12, h, h * 1.16, 4)
  const troncoY = t => -h * t, torcido = t => h * 0.018 * Math.sin(t * 3 + sem)
  const copa0 = edad === 'vieja' ? 0.65 : edad === 'adulta' ? 0.44 : 0.1
  const pisos = edad === 'vieja' ? 7 : edad === 'adulta' ? 10 : 9
  const R = h * (edad === 'vieja' ? 0.29 : edad === 'adulta' ? 0.22 : 0.27)
  // Branch length by height inside the crown (0 bottom, 1 top).
  const largo = v => edad === 'vieja' ? 0.82 + 0.3 * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9)) - 0.72 * suave((v - 0.45) / 0.62) : edad === 'adulta' ? 0.5 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.8)) - 0.35 * v : 1.05 * (1 - v) ** 0.8 + 0.12
  l.tubo(Array.from({ length: 14 }, (_, i) => { const t = (i / 13) * 0.97; return [torcido(t), troncoY(t), 0] }), t => h * (edad === 'joven' ? 0.016 : 0.021) * (1 - 0.62 * t) + (t < 0.06 ? (0.06 - t) * h * 0.18 : 0), 0.28, 0, 0.9)
  const ramas = []
  for (let p = 0; p < pisos; p++) {
    const v = p / (pisos - 1), y = copa0 + (0.985 - copa0) * (v + al(-0.03, 0.03)), n = edad === 'joven' ? 6 : edad === 'vieja' ? 8 : 7, giro = r() * 6.3
    for (let k = 0; k < n; k++) { if (r() < (edad === 'vieja' ? 0.12 : 0.06)) continue; ramas.push({ v, y, f: giro + (k / n) * 2 * Math.PI + al(-0.3, 0.3), L: R * largo(v) * al(0.72, 1.12) }) }
  }
  for (const { v, y, f, L } of ramas) {
    const [cx, sz] = [Math.cos(f), Math.sin(f)]
    // It leaves almost level, sags with the weight and the tip turns up again.
    const cede = edad === 'vieja' ? 0.42 - 0.62 * v : edad === 'adulta' ? 0.34 - 0.6 * v : 0.16 - 0.5 * v
    const punto = s => { const rr = L * s, dh = L * (-cede * Math.sin(s * 2.1) * 0.9 + 0.3 * s * s * s); return [torcido(y) + cx * rr, troncoY(y) - dh - sz * rr * -0.16, sz * rr] }
    const pts = Array.from({ length: 9 }, (_, i) => punto(i / 8))
    const fondo = 0.3 + 0.12 * sz + 0.1 * cx + 0.14 * v
    l.tubo(pts, t => h * 0.0075 * (1 - 0.6 * t) + 0.35, fondo - 0.12, 0, 0.7)
    const desde = edad === 'vieja' ? 0.46 : 0.24, m = edad === 'vieja' ? 7 : 6
    for (let i = 0; i <= m; i++) {
      const s = desde + ((1 - desde) * i) / m, a = punto(s), lado = i % 2 ? 1 : -1, punta = i === m
      const ang = f + (punta ? 0 : lado * al(0.6, 1.1)), lar = h * (edad === 'vieja' ? 0.066 : 0.058) * al(0.75, 1.2) * (punta ? 1.15 : 1 - 0.25 * Math.abs(s - 0.75))
      const sube = al(0.15, 0.75) + 0.25 * v
      const q = Array.from({ length: 6 }, (_, j) => { const u = j / 5; return [a[0] + Math.cos(ang) * lar * u, a[1] - lar * (sube * u * u - 0.18 * u) + Math.sin(ang) * lar * u * 0.16, a[2] + Math.sin(ang) * lar * u] })
      l.tubo(q, t => h * (edad === 'joven' ? 0.014 : 0.0125) * (1 - 0.5 * t * t) + 0.3, fondo, 1)
    }
  }
  const q = { vieja: 1.35, adulta: 1.25, joven: 1.1 }[edad]
  const o = { h, masa: traza(l, l.masa, 0.5, 3, q * 0.8), medio: traza(l, l.tono, 0.45, q * 5.4, q), nieve: traza(l, l.nieve, 0.5, q * 4, q * 0.88) }
  return o
}

// A rock is a few irregular convex blocks resting on y = 0.
function roca(nombre, { w, h, sem, planos = 11, techo = 0.24, bloques = [[0, 1, 1]] }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), e = 3, l = lienzo(-w * 0.62, -h * 1.15, w * 1.24, h * 1.2, e), nn = ruido(sem + 9)
  const B = bloques.map(([dx, kw, kh, dz = 0]) => {
    const P = [[al(-0.28, 0.28), -1, techo * al(0.8, 1.5), h * kh * 0.96]]
    for (let i = 0; i < planos; i++) { const a = (i / planos) * Math.PI + al(-0.2, 0.2), b = al(-0.05, 1.15); P.push([Math.cos(a) * al(0.75, 1), -b, Math.sin(a) * 0.95 + 0.08, w * kw * 0.42 * al(0.82, 1.14) + b * h * kh * 0.3]) }
    return { dx: dx * w, dz: dz * w, kh, N: P.map(([x, y, z, d]) => { const m = Math.hypot(x, y, z); return [x / m, y / m, z / m, d / m] }) }
  })
  for (let Y = 0; Y < l.H; Y++) for (let X = 0; X < l.W; X++) {
    const x = X / e + l.x0, y = Y / e + l.y0, gx = x + 1.6 * fbm(nn, x / 9, y / 9, 3), gy = y + 1.6 * fbm(nn, x / 9 + 40, y / 9, 3)
    let zmax = -1e9, cual = -1, n = null, bq = null
    for (const q of B) { let z = 1e9, k = -1; for (const [i, [a, b, c, d]] of q.N.entries()) { const v = (d - a * (gx - q.dx) - b * gy) / c; if (c > 0 && v < z) { z = v; k = i } } if (z > -w * 0.04 && z + q.dz > zmax) { zmax = z + q.dz; cual = k; n = q.N[k]; bq = q } }
    if (!n || y > 1.5 + 1.2 * fbm(nn, x / 7, 3, 2)) continue
    const c = Y * l.W + X
    l.masa[c] = 1; l.tono[c] = 0.5 + 0.5 * (n[0] * LUZ[0] - n[1] * LUZ[1] + n[2] * LUZ[2]) + 0.07 * fbm(nn, x / 9 + 9, y / 5, 3)
    l.nieve[c] = cual === 0 || (n[1] < -0.8 && y < -h * bq.kh * 0.5) || y < -h * bq.kh * 0.9 + 2 * fbm(nn, x / 8, 7, 2) ? 1 : 0
  }
  const vs = [...l.tono].filter((_, i) => l.masa[i]).sort((a, b) => a - b), cu = p => vs[Math.floor(vs.length * p)]
  const o = { w, h, masa: traza(l, l.masa, 0.5, 4, 0.5), medio: traza(l, l.tono, cu(0.36), 3, 0.5), claro: traza(l, l.tono, cu(0.7), 3, 0.5), nieve: traza(l, l.nieve, 0.5, 4, 0.5) }
  return o
}

const M = {
  vieja: araucaria('vieja', { h: 220, sem: 7, edad: 'vieja' }),
  adulta: araucaria('adulta', { h: 170, sem: 12, edad: 'adulta' }),
  joven: araucaria('joven', { h: 80, sem: 5, edad: 'joven' }),
  r1: roca('r1', { w: 100, h: 40, sem: 3, techo: 0.34, bloques: [[-0.06, 0.8, 1], [0.24, 0.52, 0.62, 0.1], [-0.36, 0.4, 0.5, 0.06]] }), r4: roca('r4', { w: 132, h: 40, sem: 6, planos: 11, techo: 0.42, bloques: [[-0.03, 0.96, 1], [0.36, 0.36, 0.5, 0.12], [-0.41, 0.3, 0.62, 0.08]] }), r2: roca('r2', { w: 56, h: 30, sem: 21, planos: 9, techo: 0.4, bloques: [[-0.08, 0.74, 1], [0.26, 0.5, 0.55, 0.12]] }), r3: roca('r3', { w: 34, h: 15, sem: 14, planos: 8, techo: 0.5 }),
}

// ---------- Peaks and foreground ----------

const Yb = 800
const A = (x, y, z = 60) => [x, z, Yb - y]
const costilla = (c, x, z, h, medio = 0.55, dx = 0) => [c, [(c[0] + x) / 2 + dx, (c[1] + z) / 2, h + (c[2] - h) * medio * 0.92], [x, z, h]]
const L = (() => { const v = [0.82, 0.42, 0.4], m = Math.hypot(...v); return v.map(q => q / m) })()

// Behind the chat column the detail is coarser.
const trasChat = x => suave((x - 430) / 90) * suave((1180 - x) / 90)

function campos(cfg) {
  const t = relieve(cfg.rel), { W, N, h, flujo, cel, X0 } = t, sem = cfg.rel.sem
  const nr = ruido(sem + 80), nr2 = ruido(sem + 81)
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) { const x = X0 + i * cel, z = j * cel; h[j * W + i] += cfg.rug * (fbm(nr, x / 17, z / 24, 3, 0.55) + 0.8 * (0.5 - Math.abs(fbm(nr2, x / 34, z / 60, 2)) * 2)) }
  const p = proyecta(t, cfg.vista), H = p.H
  const hs = desenfoque(h, W, N, 1), ancho = desenfoque(h, W, N, 9), fino = desenfoque(h, W, N, 2), masa = desenfoque(h, W, N, 6)
  const der = (f, i, j) => [(f[j * W + Math.min(W - 1, i + 1)] - f[j * W + Math.max(0, i - 1)]) / (2 * cel), (f[Math.min(N - 1, j + 1) * W + i] - f[Math.max(0, j - 1) * W + i]) / (2 * cel)]
  const lum = (f, i, j) => { const [gx, gz] = der(f, i, j); return (-gx * L[0] + L[1] - gz * L[2]) / Math.hypot(gx, gz, 1) }
  const luz = new Float32Array(W * N), conc = new Float32Array(W * N), pend = new Float32Array(W * N), somb = new Float32Array(W * N), cauce = new Float32Array(W * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    const c = j * W + i
    luz[c] = 0.52 * lum(hs, i, j) + 0.48 * lum(masa, i, j)
    pend[c] = Math.hypot(...der(fino, i, j)); conc[c] = ancho[c] - fino[c]; cauce[c] = Math.log2(1 + flujo[c] / 20)
    let o = 0
    for (let k = 2; k < 100; k += 2) { const X = Math.round(i + k * 0.9), Z = Math.round(j + k * 0.44); if (X >= W || Z >= N) break; o = Math.max(o, h[Z * W + X] - h[c] - (k * cel * L[1]) / Math.hypot(L[0], L[2])) }
    somb[c] = suave(o / 10)
  }
  const sombS = desenfoque(somb, W, N, 1), cauceS = desenfoque(cauce, W, N, 1)
  const nT = ruido(sem + 40), nE = ruido(sem + 60)
  const tono = new Float32Array(W * H).fill(NaN), nieve = new Float32Array(W * H).fill(NaN), estr = new Float32Array(W * H).fill(NaN)
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const z = p.zi[q * W + i]; if (z < 0) continue
    const m = f => muestra(f, W, N, i, z), alt = m(h), x = X0 + i * cel, y = cfg.vista.Y0 + q * cfg.vista.paso, c = q * W + i
    const lim = (v, a, b) => Math.max(a, Math.min(b, v))
    tono[c] = m(luz) * (1 - 0.62 * m(sombS)) - 0.01 * lim(m(conc), -12, 12)
    nieve[c] = -alt / cfg.hmax - 0.02 * lim(m(conc), -12, 9) + 0.24 * lim(m(pend) - 0.95, -0.12, 1.4) - 0.035 * lim(m(cauceS), 0, 5) + 0.07 * fbm(nT, x / 60, y / 40, 3) - (cfg.sesgo?.(x) ?? 0)
    const capa = alt + 0.17 * x + 20 * fbm(nE, x / 210, y / 210, 2)
    estr[c] = 0.6 * Math.sin(capa / 6.2) + 0.5 * Math.sin(capa / 10.4 + 1) + 0.45 * fbm(nT, x / 80, y / 34, 2) - 0.6 * suave((1.05 - m(pend)) / 0.4)
  }
  return { W, H, tono, nieve, estr, perfil: p.perfil, X0, Y0: cfg.vista.Y0, paso: cfg.vista.paso }
}

const perfiles = {}
const MEDIA = [[-60, 775], [60, 756], [170, 748], [280, 752], [400, 768], [540, 798], [720, 830], [900, 838], [1020, 818], [1110, 784], [1200, 752], [1320, 736], [1440, 738], [1540, 750], [1660, 768]]
const recta = (pts, x) => { const i = Math.max(1, pts.findIndex(p => p[0] >= x)), [a, b] = [pts[i - 1], pts[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) }
function trazos(nombre, cfg) {
  const f = campos(cfg), { W, H, X0, Y0, paso } = f
  const lejos = y => Math.max(0, (y - cfg.bruma) / 100)
  const op = (a, t) => ({ X0, Y0, paso, esc: 1, tol: ([x, y]) => (t + 2 * lejos(y)) * (1 + 0.5 * trasChat(x)), areaMin: ([x, y]) => a * (1 + 7 * lejos(y)) * (1 + 1.3 * trasChat(x)) })
  // What the layer in front hides is extended straight down, which costs almost no points.
  const tapado = (v, neutro) => { const o = v.slice(); for (let i = 0; i < W; i++) { const y1 = cfg.tapa(X0 + i * paso), q1 = Math.round((y1 - Y0) / paso); const oculto = f.perfil[i] > y1 - 3; for (let q = 0; q < H; q++) if (oculto) o[q * W + i] = neutro; else if (q > q1) o[q * W + i] = o[q1 * W + i] } return o }
  const prep = (v, neutro) => tres(extiende(tapado(v, neutro), W, H), W, H)
  const tono = prep(f.tono, 0.5), nieve = prep(f.nieve, 9), estr = prep(f.estr, 0)
  const capa = (v, n, s, a, t) => aTrazo(contornos(v, W, H, n, s), op(a, t))
  // Snow levels are set by the share of visible ground they cover.
  const vis = []; for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) if (!Number.isNaN(f.nieve[q * W + i]) && Y0 + q * paso < Math.min(cfg.fondo, cfg.tapa(X0 + i * paso)) && f.perfil[i] < cfg.tapa(X0 + i * paso) - 3) vis.push(nieve[q * W + i])
  vis.sort((a, b) => a - b)
  const nivel = c => vis[Math.min(vis.length - 1, Math.floor(vis.length * cfg.cubre(c)))]
  const tolS = cfg.tol
  const per = [...f.perfil].map((y, i) => [X0 + i * paso, Math.max(Y0, y)])
  const silueta = aTrazo([[...per, [per.at(-1)[0], 900], [per[0][0], 900]]], { X0: 0, Y0: 0, paso: 1, esc: 1, tol: () => 0.6, areaMin: () => 0 })
  const r = { niveles: cfg.niveles, silueta, sombra: cfg.tonos[0].map(n => capa(tono, n, 1, cfg.area, tolS)), luz: cfg.tonos[1].map(n => capa(tono, n, -1, cfg.area, tolS)), nieve: cfg.niveles.map(c => capa(nieve, nivel(c), 1, cfg.areaN, tolS)), ...(cfg.toscas && { tosca: cfg.toscas.map(i => capa(nieve, nivel(cfg.niveles[i]), 1, cfg.areaN * 6, tolS * 2.2)) }), ...(cfg.estr && { estratos: capa(estr, cfg.estr, -1, 60, 1.1) }) }
  perfiles[nombre] = f.perfil
  return r
}

const C1 = [A(-90, 655, 90), A(-30, 640, 90), A(24, 606, 80), A(78, 560, 72), A(112, 548, 68), A(150, 552, 64), A(180, 512, 60), A(214, 462, 56), A(240, 440, 54), A(258, 444, 52), A(276, 396, 50), A(290, 346, 50), A(304, 322, 50), A(318, 298, 50), A(334, 294, 51), A(348, 340, 52), A(362, 352, 54), A(376, 396, 56), A(400, 404, 58), A(414, 370, 60), A(430, 362, 60), A(444, 388, 60), A(458, 432, 61), A(500, 452, 64), A(536, 498, 68), A(574, 490, 71), A(596, 502, 72), A(620, 546, 75), A(690, 580, 80), A(744, 588, 83), A(790, 640, 86), A(850, 662, 90), A(920, 690, 95), A(1000, 696, 95), A(1064, 668, 90), A(1120, 644, 84), A(1160, 600, 78), A(1204, 586, 72), A(1236, 548, 68), A(1262, 540, 64), A(1288, 512, 62), A(1300, 502, 60), A(1316, 470, 58), A(1332, 446, 58), A(1348, 444, 58), A(1362, 470, 59), A(1382, 480, 60), A(1396, 508, 62), A(1412, 496, 64), A(1428, 488, 64), A(1446, 512, 66), A(1462, 518, 68), A(1490, 540, 74), A(1524, 580, 78), A(1580, 598, 86), A(1690, 650, 95)]
const macizo = {
  rel: { X0: -60, X1: 1660, D: 480, cel: 2, pend: 1, sem: 5, amp: 30, esc: 120, pasos: 40, K: 0.17, talud: 2.8, m: 0.5, dif: 0.09, muro: 24, A0: 1.4, aristas: [
    { p: C1, s: 1.15 },
    { p: costilla(A(322, 300, 50), 262, 330, 60, 0.6, 14), s: 0.95 }, { p: costilla(A(426, 364, 60), 470, 330, 60, 0.56, -12), s: 0.95 },
    { p: costilla(A(240, 440, 54), 120, 300, 40, 0.55, 10), s: 0.95 }, { p: costilla(A(110, 545, 70), 10, 280, 30, 0.5), s: 0.9 },
    { p: costilla(A(578, 490, 71), 640, 310, 30, 0.55, -8), s: 0.95 }, { p: costilla(A(700, 580, 80), 790, 290, 10, 0.5), s: 0.9 },
    { p: costilla(A(1338, 450, 58), 1290, 330, 50, 0.6, 12), s: 0.95 }, { p: costilla(A(1424, 482, 64), 1480, 320, 40, 0.55, -8), s: 0.95 },
    { p: costilla(A(1226, 572, 70), 1130, 300, 30, 0.52, 6), s: 0.95 }, { p: costilla(A(1070, 664, 90), 1010, 290, 0, 0.5), s: 0.9 }, { p: costilla(A(1580, 604, 86), 1640, 310, 20, 0.5), s: 0.9 },
  ] },
  vista: { Y0: 270, Y1: 860, Yb, inc: 0.3, zc: 60, paso: 2 }, rug: 6, hmax: 500, bruma: 640, fondo: 780,
  sesgo: x => 0.16 * suave((x - 980) / 260), cubre: c => 0.012 + 0.9 * c ** 1.02, niveles: [0, 0.05, 0.1, 0.16, 0.22, 0.29, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92, 1],
  toscas: [1, 3, 5, 7, 9, 11, 13], tonos: [[0.1, 0.34], [0.66]], area: 120, areaN: 70, tol: 1.5, estr: 0.82, tapa: x => recta(MEDIA, x) + 12,
}
const C0 = [[-60, 604], [20, 560], [66, 574], [120, 540], [200, 560], [300, 540], [420, 566], [500, 548], [560, 562], [612, 518], [640, 532], [676, 574], [724, 560], [768, 530], [800, 536], [846, 584], [900, 566], [936, 524], [962, 500], [984, 516], [1020, 560], [1066, 552], [1110, 574], [1160, 548], [1230, 560], [1300, 540], [1400, 566], [1490, 552], [1560, 566], [1600, 548], [1670, 580]].map(([x, y], i) => A(x, y, 50 + (i % 3) * 12))
const lejana = {
  rel: { X0: -60, X1: 1660, D: 300, cel: 2, pend: 1, sem: 17, amp: 22, esc: 80, pasos: 30, K: 0.15, talud: 2.4, m: 0.5, dif: 0.08, muro: 0, A0: 1.4, aristas: [{ p: C0, s: 1.0 }, ...[[612, 660, 30], [768, 720, 20], [962, 1010, 30], [962, 900, 20], [120, 60, 20], [1160, 1120, 10]].map(([x, x1, h]) => { const c = C0.find(p => p[0] === x); return { p: costilla(c, x1, 220, h, 0.55), s: 0.9 } })] },
  vista: { Y0: 470, Y1: 760, Yb, inc: 0.3, zc: 60, paso: 2 }, rug: 4, hmax: 300, bruma: 620, fondo: 690,
  cubre: c => 0.05 + 0.85 * c, niveles: [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 1], tonos: [[0.3], [0.66]], area: 150, areaN: 100, tol: 1.6, estr: 0, tapa: x => perfiles.macizo[Math.min(859, Math.max(0, Math.round((x + 60) / 2)))] + 10,
}

// Foreground: gentle ground seen in perspective.
const LOMA = [[-40, 828], [40, 814], [120, 800], [200, 790], [280, 783], [350, 781], [420, 786], [500, 803], [600, 831], [720, 852], [860, 861], [1000, 851], [1100, 822], [1180, 791], [1240, 773], [1300, 766], [1380, 767], [1460, 776], [1540, 787], [1640, 800]]
const enCurva = (pts, x) => { const i = Math.max(1, pts.findIndex(p => p[0] >= x)), [a, b] = [pts[i - 1], pts[i]], t = suave((x - a[0]) / (b[0] - a[0])) * 0.35 + 0.65 * ((x - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * t }
function suelo() {
  const X0 = -40, paso = 3, W = Math.round(1680 / paso) + 1, Y0 = 760, H = 81, sem = 31
  const n1 = ruido(sem), n2 = ruido(sem + 1), n3 = ruido(sem + 2)
  const loma = Array.from({ length: W }, (_, i) => { const x = X0 + i * paso; return enCurva(LOMA, x) + 2.6 * fbm(n3, x / 26, 0.5, 3) })
  const alt = (u, v) => 26 * fbm(n1, u / 150, v / 70, 3, 0.4)
  const tono = new Float32Array(W * H).fill(NaN), nieve = new Float32Array(W * H).fill(NaN)
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const x = X0 + i * paso, y = Y0 + q * paso
    if (y < loma[i] - 2) continue
    const f = 300 / (y - loma[i] + 96), u = (x - 800) * f * 0.62, v = 260 * f
    const e = 3, gx = (alt(u + e, v) - alt(u - e, v)) / (2 * e), gz = (alt(u, v + e) - alt(u, v - e)) / (2 * e), h = alt(u, v)
    tono[q * W + i] = gx * -0.82 - gz * -0.3 + 0.03 * fbm(n2, u / 22, v / 14, 2)
    nieve[q * W + i] = h * 0.045 + 0.3 * fbm(n2, u / 58, v / 26, 3, 0.5) + 0.07 * fbm(n3, u / 11, v / 7, 2) + 0.16 * (y - loma[i]) / 230
  }
  const prep = v => tres(extiende(v, W, H), W, H)
  const op = (a, t) => ({ X0, Y0, paso, esc: 1, curva: true, tol: ([x, y]) => t * (0.6 + (y - 770) / 190) * (1 + 0.8 * trasChat(x)), areaMin: ([x, y]) => a * (0.5 + (y - 770) / 90) * (1 + 2 * trasChat(x)) })
  const T = prep(tono), N = prep(nieve), orden = [...nieve].filter(v => !Number.isNaN(v)).sort((a, b) => a - b)
  const niveles = [0, 0.08, 0.17, 0.26, 0.35, 0.44, 0.53, 0.62, 0.71, 0.8, 0.9, 1], cubre = c => 0.015 + 0.97 * c ** 1.2
  const nivelT = p => { const o = [...tono].filter(v => !Number.isNaN(v)).sort((a, b) => a - b); return o[Math.floor(o.length * p)] }
  const silueta = aTrazo([[...loma.map((y, i) => [X0 + i * paso, y]), [1641, 1010], [-40, 1010]]], { X0: 0, Y0: 0, paso: 1, esc: 1, tol: () => 0.5, areaMin: () => 0 })
  const r = { silueta, niveles, sombra: aTrazo(contornos(T, W, H, nivelT(0.24), 1), op(400, 2.6)), luz: aTrazo(contornos(T, W, H, nivelT(0.8), -1), op(400, 2.6)), nieve: niveles.map(c => aTrazo(contornos(N, W, H, orden[Math.floor((orden.length - 1) * cubre(c))], 1), op(125, 1.75))), loma: loma.filter((_, i) => i % 4 === 0).map(v => +v.toFixed(1)) }
  return r
}
const lit = v => (Array.isArray(v) ? (typeof v[0] === 'string' ? `[\n${v.map(d => `    '${d}',\n`).join('')}  ]` : `[${v.join(', ')}]`) : typeof v === 'string' ? `'${v}'` : v)
const modulo = {
  MACIZO: trazos('macizo', macizo), LEJANA: trazos('lejana', lejana), SUELO: suelo(),
  VIEJA: M.vieja, ADULTA: M.adulta, JOVEN: M.joven, ROCA1: M.r1, ROCA2: M.r2, ROCA3: M.r3, ROCA4: M.r4,
}
const texto = Object.entries(modulo).map(([n, o]) => `export const ${n} = {\n${Object.entries(o).map(([k, v]) => `  ${k}: ${lit(v)},\n`).join('')}}\n`).join('')
writeFileSync(join(ROOT, 'hooks', 'cordillera-relieve.ts'), `// Generado por tools/relieve.mjs; no editar a mano.\n${texto}`.replaceAll('\n', '\r\n'))
const peso = v => (Array.isArray(v) ? v.map(d => String(d).length).join(' ') : String(v).length)
for (const [n, o] of Object.entries(modulo)) console.log(n, Object.entries(o).filter(([k]) => k !== 'loma' && k !== 'niveles').map(([k, v]) => `${k}: ${peso(v)}`).join(' | '))
