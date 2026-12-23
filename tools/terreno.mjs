// Eroded heightfields, shaded rocks and their outlines. Used by relieve.mjs and atacama.mjs.
import { aTrazo, contornos, tres } from './contornos.mjs'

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
// forma(x, z) gives the starting height instead, and fijo(x, z, h) reshapes the result.
function relieve({ X0, X1, D, cel, aristas, pend, sem, amp, esc, pasos, K, talud, m = 0.5, dif = 0, muro = 0, A0 = 0, arr = 16, piso = -40, forma, fijo }) {
  const W = Math.round((X1 - X0) / cel), N = Math.round(D / cel), h = new Float32Array(W * N)
  const n1 = ruido(sem), n2 = ruido(sem + 1), n3 = ruido(sem + 2), r = mulberry(sem + 3)
  const segs = (aristas ?? []).flatMap(({ p, s = pend }) => p.slice(1).map((b, i) => [p[i], b, s]))
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    const x0 = X0 + i * cel, z0 = j * cel
    const x = x0 + arr * fbm(n1, x0 / 90, z0 / 90, 3), z = z0 + arr * fbm(n2, x0 / 90, z0 / 90, 3)
    let v = -1e9
    for (const [a, b, s] of segs) {
      const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
      const d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)
      v = Math.max(v, a[2] + t * (b[2] - a[2]) - 1.2 * Math.min(d, muro * suave((a[2] - 140) / 160)) - s * 620 * (1 - Math.exp(-d / 620)))
    }
    if (forma) v = forma(x, z)
    v = Math.max(v, piso)
    const cresta = 1 - Math.abs(fbm(n3, x / esc, z / (esc * 1.5), 4, 0.55)) * 2
    h[j * W + i] = v + (typeof amp === 'function' ? amp(x0, z0, v) : amp) * (cresta - 0.6) + (r() - 0.5) * 1.5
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
  if (fijo) for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) h[j * W + i] = fijo(X0 + i * cel, j * cel, h[j * W + i])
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

function extiende(f, W, H) {
  const o = f.slice()
  for (let q = H - 2; q >= 0; q--) for (let i = 0; i < W; i++) { const c = q * W + i; if (Number.isNaN(o[c])) { let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const X = i + k; if (X < 0 || X >= W) continue; const v = o[(q + 1) * W + X]; if (!Number.isNaN(v)) { s += v; n++ } } o[c] = n ? s / n : NaN } }
  return o
}

// ---------- Shaded volumes ----------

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

// A rock is a few irregular convex blocks resting on y = 0.
function roca({ w, h, sem, planos = 11, techo = 0.24, bloques = [[0, 1, 1]], luz = LUZ, liso = false }) {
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
    l.masa[c] = 1; l.tono[c] = 0.5 + 0.5 * (n[0] * luz[0] - n[1] * luz[1] + n[2] * luz[2]) + (liso ? 0 : 0.07 * fbm(nn, x / 9 + 9, y / 5, 3))
    l.nieve[c] = cual === 0 || (n[1] < -0.8 && y < -h * bq.kh * 0.5) || y < -h * bq.kh * 0.9 + 2 * fbm(nn, x / 8, 7, 2) ? 1 : 0
  }
  const vs = [...l.tono].filter((_, i) => l.masa[i]).sort((a, b) => a - b), cu = p => vs[Math.floor(vs.length * p)]
  const tono = liso ? tres(tres(l.tono, l.W, l.H), l.W, l.H) : l.tono, [area, tol] = liso ? [16, 0.6] : [3, 0.5]
  return { w, h, masa: traza(l, l.masa, 0.5, 4, 0.5), medio: traza(l, tono, cu(0.36), area, tol), claro: traza(l, tono, cu(0.7), area, tol), nieve: traza(l, l.nieve, 0.5, 4, 0.5) }
}

export { desenfoque, extiende, fbm, lienzo, muestra, mulberry, proyecta, relieve, roca, ruido, suave, traza }
