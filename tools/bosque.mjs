// node tools/bosque.mjs  Rebuilds hooks/bosque-relieve.ts: the trees, trunks, ferns, boulders and ground of the Forest,
// modelled in simple 3D, lit from the Moon and traced as flat outlines. Takes about 5 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { fbm, mulberry, ruido, suave } from './terreno.mjs'

// ---------- Models ----------

// The Moon is up on the left, slightly behind the trees.
const n3 = (v) => { const m = Math.hypot(...v); return v.map(q => q / m) }
const LUZ = n3([-0.66, 0.68, 0.3])

function lienzo(x0, y0, w, h, e) {
  const W = Math.ceil(w * e), H = Math.ceil(h * e)
  const l = { x0, y0, W, H, e, z: new Float32Array(W * H).fill(-1e9), masa: new Float32Array(W * H), tono: new Float32Array(W * H), lena: new Float32Array(W * H) }
  l.tubo = (pts, radio, tono, corteza) => {
    const n = pts.length - 1
    for (let i = 0; i < n; i++) {
      const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L * e * 1.4))
      for (let q = 0; q < k; q++) {
        const u = q / k, t = (i + u) / n, r = Math.max(0.35, radio(t)), cx = a[0] + (b[0] - a[0]) * u, cy = a[1] + (b[1] - a[1]) * u, cz = a[2] + (b[2] - a[2]) * u
        for (let Y = Math.floor((cy - r - y0) * e); Y <= (cy + r - y0) * e; Y++) for (let X = Math.floor((cx - r - x0) * e); X <= (cx + r - x0) * e; X++) {
          if (X < 0 || Y < 0 || X >= W || Y >= H) continue
          const dx = (X / e + x0 - cx) / r, dy = (Y / e + y0 - cy) / r, d2 = dx * dx + dy * dy
          if (d2 > 1) continue
          const dz = Math.sqrt(1 - d2), c = Y * W + X, zz = cz + dz * r
          if (zz < l.z[c]) continue
          l.z[c] = zz; l.masa[c] = 1; l.lena[c] = 1
          l.tono[c] = tono + 0.45 * (dx * LUZ[0] - dy * LUZ[1] + dz * LUZ[2]) + (corteza?.(X / e + x0, Y / e + y0) ?? 0)
        }
      }
    }
  }
  // Pointed leaf of length a and width b.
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
const trazo = (l, f, n, area, tol, o = {}) => aTrazo(contornos(o.crudo ? f : tres(f, l.W, l.H), l.W, l.H, n, -1), { X0: l.x0, Y0: l.y0, paso: 1 / l.e, esc: o.esc ?? 1, curva: o.curva, tol: typeof tol === 'function' ? tol : () => tol, areaMin: typeof area === 'function' ? area : () => area })
const cuantil = (l, f, m, p) => { const v = []; for (let i = 0; i < f.length; i++) if (m[i]) v.push(f[i]); v.sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * p))] }

// A clump of foliage: leaves on an ellipsoid, lit by its own shape and by its place in the crown.
function mata(l, r, { x, y, z, rx, ry, n, a, b, base, luzCopa }) {
  const al = (p, q) => p + r() * (q - p)
  for (let i = 0; i < n; i++) {
    const t = al(0, 2 * Math.PI), v = al(-0.75, 1), s = Math.sqrt(1 - v * v), k = al(0.62, 1.06)
    const nx = Math.cos(t) * s, nz = Math.sin(t) * s, ny = v
    const px = x + nx * rx * k, py = y - ny * ry * k, pz = z + nz * rx * k
    const lum = nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]
    const tono = base + 0.34 * lum + 0.16 * Math.max(0, nx * LUZ[0] + ny * LUZ[1]) * (1 - Math.abs(nz)) + luzCopa + 0.12 * (k - 0.85) + al(-0.055, 0.055) - (ny < -0.2 ? 0.14 : 0)
    const ang = Math.atan2(-ny * 0.5 + 0.55, nx * 1.2) + al(-0.6, 0.6)
    l.pinta(px, py, pz, a * al(0.7, 1.25), b * al(0.8, 1.2), ang, tono)
  }
}

function raices(l, r, R, n = 5, tono = 0.24) {
  const al = (a, b) => a + r() * (b - a)
  for (let i = 0; i < n; i++) {
    const f = ((i + 0.5) / n) * Math.PI + al(-0.25, 0.25), L = R * al(2.2, 3.6), [cx, sz] = [Math.cos(f), Math.sin(f)]
    l.tubo(Array.from({ length: 8 }, (_, j) => { const t = j / 7; return [cx * (R * 0.35 + L * t), -R * 2.6 * (1 - t) ** 2.4 + sz * L * t * 0.2 + R * 0.12, sz * (R * 0.6 + L * t)] }), t => R * 0.62 * (1 - t) ** 0.8 + 0.5, tono)
  }
}
function frondoso({ h, w, copa, sem, lobulos, matas = 26, hoja = 5.5, tr = 0.022, inclina = 0, e = 2, dens = 1, rmata = 0.1, junta = 0.9, horca = 0.62 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a)
  const l = lienzo(-w * 0.62 - 20, -h * 1.06, w * 1.24 + 40, h * 1.08, e)
  const y0 = -h * copa
  const cs = []
  for (let i = 0; i < 4000 && cs.length < matas; i++) {
    const lb = lobulos[Math.floor(r() * lobulos.length)], t = al(0, 6.283), v = al(-0.8, 1), s = Math.sqrt(1 - v * v), k = al(0.55, 1)
    const [lx, ly, lrx, lry] = [lb[0] * w, -h * lb[1], lb[2] * w, lb[3] * h]
    const p = { x: lx + Math.cos(t) * s * lrx * k, y: ly - v * lry * k, z: Math.sin(t) * s * lrx * 0.8 * k }
    const R = h * rmata * al(0.72, 1.3)
    if (cs.some(c => Math.hypot(c.x - p.x, (c.y - p.y) * 1.5, (c.z - p.z) * 0.8) < (c.R + R) * junta)) continue
    cs.push({ ...p, R })
  }
  // Each clump grows a limb from the nearest node below it.
  const curva = t => inclina * h * t * t + h * 0.02 * Math.sin(t * 5 + sem)
  const tope = copa + 0.24 * (1 - copa)
  const nudos = Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * tope; return { p: [curva(t), -h * t, 0], padre: i - 1, peso: 0.2 } })
  const mins = Math.floor(12 * horca * copa / tope)
  for (const c of [...cs].sort((a, b) => Math.hypot(a.x, a.y - y0, a.z) - Math.hypot(b.x, b.y - y0, b.z))) {
    let best = 12, bd = 1e9
    nudos.forEach((q, i) => { if (i < mins) return; const d = Math.hypot(q.p[0] - c.x, q.p[1] - c.y, q.p[2] - c.z) + (q.p[1] < c.y + 4 ? 90 : 0) + (i < 13 ? 0 : 6); if (d < bd) { bd = d; best = i } })
    const a = nudos[best].p, fin = [c.x, c.y + c.R * 0.25, c.z]
    let padre = best
    for (let j = 1; j <= 5; j++) { const t = j / 5, sube = Math.sin(t * Math.PI) * bd * -0.1; nudos.push({ p: [a[0] + (fin[0] - a[0]) * t + al(-1, 1) * bd * 0.03, a[1] + (fin[1] - a[1]) * t + sube * -1, a[2] + (fin[2] - a[2]) * t], padre, peso: j === 5 ? 1 : 0 }); padre = nudos.length - 1 }
  }
  for (let i = nudos.length - 1; i > 0; i--) if (nudos[i].padre >= 0) nudos[nudos[i].padre].peso += nudos[i].peso
  const tot = nudos[0].peso, rad = q => h * tr * Math.pow(q.peso / tot, 0.46)
  const nb = ruido(sem + 5)
  nudos.forEach((q, i) => { if (q.padre < 0) return; const a = nudos[q.padre], [ra, rb] = [rad(a), rad(q)]; const pie = y => h * tr * 0.55 * Math.exp(y / (h * 0.06)); l.tubo([a.p, q.p], t => ra + (rb - ra) * t + (i < 13 ? pie(a.p[1] + (q.p[1] - a.p[1]) * t) : 0), 0.24, i < 13 ? (x, y) => 0.12 * fbm(nb, x / 5, y / 40, 2) : undefined) })
  raices(l, r, h * tr, 5)
  const [mx, my] = [cs.reduce((s, c) => s + c.x, 0) / cs.length, cs.reduce((s, c) => s + c.y, 0) / cs.length]
  for (const c of cs) mata(l, r, { ...c, rx: c.R * 1.22, ry: c.R * 0.8, n: Math.round(dens * 4.6 * (c.R / hoja) ** 2), a: hoja, b: hoja * 0.46, base: 0.42, luzCopa: 0.2 * (((c.x - mx) / w) * LUZ[0] * 2 + ((my - c.y) / (h * (1 - copa))) * LUZ[1] * 2) + 0.05 * (c.z / w) })
  return l
}

function conifera({ h, w, sem, desde = 0.08, inclina = 0, e = 2, filas = 24, caida = 0.45, forma = v => (1 - v) ** 0.85, hueco = 0.1, aguja = 1, dens = 1 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a)
  const l = lienzo(-w * 0.72 - 10, -h * 1.03, w * 1.44 + 20, h * 1.06, e)
  const ejex = t => inclina * h * t ** 1.6 + h * 0.006 * Math.sin(t * 7 + sem)
  l.tubo(Array.from({ length: 26 }, (_, i) => { const t = i / 25; return [ejex(t), -h * t, 0] }), t => h * 0.0145 * (1 - t) ** 0.85 + 0.4 + h * 0.006 * Math.exp(-t * 26), 0.22)
  raices(l, r, h * 0.0145, 4, 0.22)
  const nb = ruido(sem + 2)
  for (let f = 0; f < filas; f++) {
    const v = 1 - (1 - Math.max(0, f + al(-0.35, 0.35)) / filas) ** 1.4, t = desde + (0.99 - desde) * v
    const n = Math.round(4 + 3 * (1 - v)), giro = r() * 6.28
    for (let k = 0; k < n; k++) {
      if (r() < hueco && v < 0.72) continue
      const f0 = giro + (k / n) * 6.283 + al(-0.35, 0.35), L = (w / 2) * forma(Math.max(0, v)) * al(0.6, 1.16) * (1 + 0.28 * fbm(nb, v * 5, Math.cos(f0) + 2, 2)) + h * 0.006
      const [cx, sz] = [Math.cos(f0), Math.sin(f0)]
      const cae = caida * (1 - 1.5 * v ** 1.6) * al(0.75, 1.25) - (v > 0.8 ? (v - 0.8) * 1.5 : 0)
      const punto = s => [ejex(t) + cx * L * s, -h * t + L * (cae * s ** 1.35 - 0.2 * s * s * s) + sz * L * s * 0.14, sz * L * s]
      const base = 0.36 + 0.13 * sz + 0.16 * cx * LUZ[0] + 0.12 * v
      l.tubo(Array.from({ length: 6 }, (_, i) => punto(i / 5)), q => h * 0.0032 * (1 - q) + 0.4, base - 0.16)
      const m = Math.max(3, Math.round((L / (h * 0.0125)) * dens))
      for (let i = 0; i <= m; i++) {
        const s = 0.16 + (0.84 * i) / m, p = punto(s), punta = s > 0.9
        for (const lado of [-1, 1]) {
          const lar = h * 0.026 * aguja * al(0.65, 1.3) * (1.15 - 0.5 * s) * Math.min(1, 0.22 + (1 - v) * 3) + 1.2, ab = al(0.25, 0.8) * lado
          const dx = cx * (0.55 + 0.45 * Math.cos(ab)) - sz * Math.sin(ab) * 0.5, dy = al(0.42, 0.95) * (punta ? 0.5 : 1), g = Math.atan2(dy, dx * 1.05)
          l.pinta(p[0] + Math.cos(g) * lar * 0.72, p[1] + Math.sin(g) * lar * 0.66, p[2] + sz * 0.6 + lado * sz * 2, lar, Math.max(1.05, lar * 0.23), g, base - 0.09 + 0.05 * s + al(-0.05, 0.05))
          if (i % 2 === 0) l.pinta(p[0], p[1] - 0.5, p[2] + 2.5, lar * 0.75, Math.max(1.1, lar * 0.24), Math.atan2(cae * s * 0.9 - 0.1, cx || 0.01), base + 0.17 + al(-0.05, 0.05))
        }
      }
    }
  }
  return l
}
// Carries the tone past the silhouette, so no dark rim is left around the lit side.
function dilata(l, f, n) {
  const { W, H } = l; let m = Uint8Array.from(l.masa), o = Float32Array.from(f)
  for (let k = 0; k < n; k++) { const m2 = m.slice(), o2 = o.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = y * W + x; if (m[c]) continue; let s = 0, q = 0; for (const d of [-1, 1, -W, W]) if (m[c + d]) { s += o[c + d]; q++ } if (q) { o2[c] = s / q; m2[c] = 1 } } m = m2; o = o2 }
  return o
}
const enTonos = (l, { p = [0.5, 0.84], area = [6, 14, 9], tol = [0.7, 0.9, 0.8], esc = 1 } = {}) => {
  const t1 = tres(dilata(l, l.tono, 3), l.W, l.H)
  return { masa: trazo(l, l.masa, 0.5, area[0], tol[0], { esc }), medio: trazo(l, t1, cuantil(l, l.tono, l.masa, p[0]), area[1], tol[1], { esc }), claro: trazo(l, t1, cuantil(l, l.tono, l.masa, p[1]), area[2], tol[2], { esc }) }
}

// Old trunk: a cylinder with cracked bark, buttress roots and moss on the damp side.
function gigante({ alto, R, sem, eje, giro = 0.25, e = 1.5, pie = 1, ramas = [], grano = 1, m = R * 5.2 }) {
  const r = mulberry(sem)
  const l = lienzo(-m, -alto, 2 * m, alto + R * 0.9, e)
  l.musgo = new Float32Array(l.W * l.H)
  const [n1, n2, n3b, n4] = [ruido(sem), ruido(sem + 1), ruido(sem + 2), ruido(sem + 3)]
  const nraices = [-1.45, -0.85, -0.2, 0.45, 1, 1.5].map(a => [a + (r() - 0.5) * 0.3, 0.75 + r() * 0.55])
  const semi = (y, lado) => R * (1 - 0.3 * Math.min(1, -y / alto)) * (1 + 0.05 * fbm(n3b, y / 90, lado * 7, 3)) + R * 0.42 * Math.exp(y / (R * 2)) * pie
  if (pie >= 0) for (let Y = 0; Y < l.H; Y++) {
    const y = Y / e + l.y0; if (y > R * 0.35) break
    const cx = eje(y), [a, b] = [semi(y, -1), semi(y, 1)]
    for (let X = 0; X < l.W; X++) {
      const x = X / e + l.x0, d = x < cx ? (x - cx) / a : (x - cx) / b
      if (Math.abs(d) >= 1) continue
      const c = Y * l.W + X, s = Math.asin(d) * R, w = giro * y
      const corteza = (u, v) => { const p = u + w + 5 * fbm(n2, u / 26, v / 70, 2); return 1 - Math.abs(fbm(n1, p / (11 * grano), v / (95 * grano), 3, 0.45)) * 2.6 }
      const k = corteza(s, y), gx = corteza(s + 1.2, y) - k, z = Math.sqrt(1 - d * d)
      l.z[c] = z * a; l.masa[c] = 1
      l.tono[c] = 0.3 + 0.5 * (d * LUZ[0] * 1.15 + z * LUZ[2]) - 0.95 * gx * Math.sign(-LUZ[0]) * (0.35 + 0.65 * z) - 0.22 * Math.max(0, -k) * 0.6 + 0.1 * (k - 0.5)
      l.musgo[c] = -0.62 * d - 0.35 + 0.95 * fbm(n4, s / 34, y / 60, 4, 0.55) + 0.55 * Math.exp(y / (R * 2.6)) + 0.1 * k
    }
  }
  const nudoR = (x, y) => 0.16 * (1 - Math.abs(fbm(n1, x / 12, y / 9, 2)) * 2.4)
  for (const [f, la] of pie < 0 ? [] : nraices.sort((a, b) => Math.cos(a[0] - Math.PI / 2) - Math.cos(b[0] - Math.PI / 2))) {
    const L = R * 2.1 * la * pie, [cx, sz] = [Math.sin(f), Math.cos(f)], curva = (r() - 0.5) * 0.8
    const pts = Array.from({ length: 16 }, (_, j) => { const t = j / 15; return [eje(0) + cx * (R * 0.42 + L * t ** 1.15) + curva * L * t * t * 0.4, -R * 2.6 * (1 - t) ** 2.6 + sz * L * t * 0.2 + R * 0.16 * t, sz * R * (0.3 + 1.1 * t ** 0.5) + L * t * sz] })
    const antes = l.masa.slice()
    l.tubo(pts, t => R * 0.44 * (1 - t) ** 0.8 * (0.55 + 0.45 * Math.min(1, t * 4)) + 1.2, 0.22, nudoR)
    for (let c = 0; c < antes.length; c++) if (l.lena[c]) { l.lena[c] = 0; const Y = (c / l.W) | 0, X = c % l.W; l.musgo[c] = 0.18 - 0.75 * suave((-(Y / e + l.y0) - R * 1.1) / (R * 1.3)) + 1.3 * fbm(n4, X / e / 16, Y / e / 10, 3) + (l.tono[c] - 0.3) * 1.5 }
  }
  for (const { y, a, L, g, sube = 0.3 } of ramas) {
    const s = Math.sign(a), pts = Array.from({ length: 18 }, (_, j) => { const t = j / 17; return [eje(y) + s * (R * 0.35 + L * t), y - L * sube * t + L * 0.13 * Math.sin(t * 5 + sem) * t - L * 0.12 * t * t, 5] })
    l.tubo(pts, t => g * (1 - 0.8 * t) + g * 0.8 * Math.exp(-t * 14), 0.2, nudoR)
    for (let c = 0; c < l.lena.length; c++) if (l.lena[c]) { l.lena[c] = 0; const Y = (c / l.W) | 0, X = c % l.W; l.musgo[c] = -0.12 + 1.1 * fbm(n4, X / e / 18, Y / e / 12, 3) + (l.tono[c] - 0.24) * 1.9 }
  }
  for (let c = 0; c < l.masa.length; c++) if (!l.masa[c]) l.musgo[c] = -1
  return l
}
const tonosGigante = (l, { osc = 0.3, cla = 0.8, mus = 0.2, area = [30, 24, 20, 60], tol = [0.9, 1, 1, 1.2] } = {}) => {
  const d = dilata(l, l.tono, 2), t = tres(d, l.W, l.H), f = d.map((v, i) => (v ? v : 9)), mu = dilata(l, l.musgo, 2), qo = cuantil(l, l.tono, l.masa, osc)
  const inv = tres(f, l.W, l.H).map(v => -v)
  return { masa: trazo(l, l.masa, 0.5, area[0], tol[0]), oscuro: trazo(l, inv, -qo, area[1], tol[1]), claro: trazo(l, t, cuantil(l, l.tono, l.masa, cla), area[2], tol[2]), musgo: trazo(l, mu, mus, area[3], tol[3]) }
}

// Canopy branch with large leaves.
function ramaje({ L, sem, caida = 0.25, n = 9, hoja = 11, R = 38, e = 1.5, g = 7, alto = 0.42, dens = 1 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a)
  const l = lienzo(-30, -L * alto - 40, L * 1.3 + 60, L * (alto + 0.75 + caida) + 60, e)
  const p = t => [L * t, L * caida * t ** 1.7 + L * 0.03 * Math.sin(t * 8 + sem), 0]
  l.tubo(Array.from({ length: 20 }, (_, i) => p(i / 19)), t => g * (1 - 0.85 * t), 0.2)
  for (let i = 0; i < n; i++) {
    const t = 0.16 + (0.86 * (i + al(-0.3, 0.3))) / (n - 1), a = p(Math.min(1, t)), lado = i % 2 ? 1 : -1, d = L * al(0.07, 0.17) * (1.2 - 0.5 * t)
    const q = [a[0] + d * al(0.4, 0.9), a[1] + lado * d * (lado > 0 ? 0.85 : 0.95), al(-10, 10)], k = R * al(0.72, 1.2)
    l.tubo([a, [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2 - 4, 0], q], u => g * 0.4 * (1 - 0.6 * u), 0.2)
    mata(l, r, { x: q[0], y: q[1], z: q[2], rx: k * 1.35, ry: k * 0.72, n: Math.round(dens * 4.2 * (k / hoja) ** 2), a: hoja, b: hoja * 0.44, base: 0.4, luzCopa: 0.04 * lado * -1 })
  }
  return l
}

// Fern: arching fronds with separate leaflets.
function helecho({ L = 90, sem, n = 9, e = 3, abre = 1.4, sep = 5.4, frente = 2 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a)
  const l = lienzo(-L * 1.45, -L * 1.2, L * 2.9, L * 1.7, e)
  const fr = Array.from({ length: n }, (_, i) => ({ a: -abre + (2 * abre * (i + al(-0.22, 0.22))) / (n - 1), z: al(-1, 0.4), k: al(0.82, 1.15) }))
  for (let i = 0; i < frente; i++) fr.push({ a: (i ? 1 : -1) * al(0.7, 1.1), z: 1, k: al(0.62, 0.78), f: 1 })
  fr.sort((a, b) => a.z - b.z)
  for (const { a, z, k: k0, f } of fr) {
    const k = L * k0, sx = Math.sin(a), sube = f ? 0.55 : 0.55 + 0.5 * Math.cos(a), cae = f ? 1.25 : 0.55 + 0.6 * Math.abs(sx)
    const pt = t => [sx * k * (0.35 * t + 0.8 * t ** 1.4), -k * sube * (1.55 * t - cae * t * t), z * 14]
    l.tubo(Array.from({ length: 14 }, (_, i) => pt(i / 13)), t => 1.3 * (1 - t) + 0.4, 0.34 + 0.06 * z)
    const m = Math.round(k / sep)
    for (let i = 2; i <= m; i++) {
      const t = i / m, q = pt(t), q2 = pt(t + 0.02), g = Math.atan2(q2[1] - q[1], q2[0] - q[0]), lar = k * 0.15 * Math.sin(Math.PI * (0.1 + 0.88 * t)) ** 0.9 * (1.25 - 0.5 * t) + 1.2
      for (const s of [-1, 1]) {
        const h = g + s * (1.12 - 0.35 * t) + al(-0.05, 0.05), luz = -Math.cos(h) * 0.12 - Math.sin(h) * 0.12
        l.pinta(q[0] + Math.cos(h) * lar * 0.92, q[1] + Math.sin(h) * lar * 0.92, z * 14 + 1, lar, sep * 0.34, h, 0.42 + luz + 0.1 * z - 0.1 * sx + 0.16 * t * (1 - t * 0.5) + al(-0.02, 0.02))
      }
    }
  }
  return l
}
// Rounded boulder with moss on top. cara cuts a flat front for the inscription.
const LISO = 0.56
function penasco({ w, h, sem, bolas, cara = 0, e = 2, umbral = 0.3, rug = 1 }) {
  const l = lienzo(-w * 0.6, -h * 1.12, w * 1.2, h * 1.2, e), [n1, n2, n3b] = [ruido(sem), ruido(sem + 1), ruido(sem + 2)], { W, H } = l
  const z = new Float32Array(W * H).fill(-1e3)
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const x0 = X / e + l.x0, y0 = Y / e + l.y0, x = x0 + w * 0.035 * fbm(n1, x0 / (w * 0.16), y0 / (w * 0.16), 3), y = y0 + w * 0.03 * fbm(n2, x0 / (w * 0.16), y0 / (w * 0.16), 3)
    if (y0 > 3 - h * 0.2 * (x0 / (w * 0.5)) ** 4 + 3 * fbm(n1, x0 / 12, 3, 2)) continue
    let v = -1e3
    for (const [cx, cy, rx, ry, cz = 0] of bolas) { const d = Math.abs((x - cx * w) / (rx * w)) ** 2.5 + Math.abs((y + cy * h) / (ry * h)) ** 2.5; if (d < 1) v = Math.max(v, cz * w + rx * w * 0.8 * (1 - d) ** 0.55) }
    if (v < -900) continue
    if (cara) v = Math.min(v, cara * w + 0.04 * y)
    z[Y * W + X] = v + rug * (2.2 * fbm(n3b, x0 / 24, y0 / 15, 4, 0.55) - (cara ? 0.9 : 2.6) * Math.max(0, 1 - Math.abs(fbm(n1, x0 / 46 + 7, y0 / 34, 2)) * 16)) * (cara && v >= cara * w + 0.04 * y - 0.5 ? 0.05 : 1)
    l.masa[Y * W + X] = 1
  }
  l.musgo = new Float32Array(W * H)
  const zs = dilata(l, z, 3), g = tres(tres(zs, W, H), W, H)
  for (let Y = 1; Y < H - 1; Y++) for (let X = 1; X < W - 1; X++) {
    const c = Y * W + X; if (!l.masa[c]) continue
    const [a, b, k] = n3([-(g[c + 1] - g[c - 1]) * e / 2, (g[c + W] - g[c - W]) * e / 2, 1]), x0 = X / e + l.x0, y0 = Y / e + l.y0
    l.tono[c] = 0.4 + 0.5 * (a * LUZ[0] + b * LUZ[1] + k * LUZ[2]) + 0.04 * fbm(n2, x0 / 8, y0 / 8, 2) - 0.1 * Math.exp(y0 / 7)
    if (cara && k > 0.985 && y0 < -h * 0.16) l.tono[c] = LISO
    l.musgo[c] = b * 0.85 - 0.12 * a + 0.55 * fbm(n2, x0 / 20, y0 / 13, 4, 0.6) + 0.25 * Math.exp(y0 / 6) - (cara && k > 0.97 ? 0.3 : 0)
  }
  return { l, umbral }
}
const tonosPenasco = ({ l, umbral }, { osc = 0.3, cla = 0.74, area = [10, 20, 16, 16], tol = [0.7, 0.9, 0.9, 0.9], mluz = 0.6, liso } = {}) => {
  const d = dilata(l, l.tono, 2), t = tres(d, l.W, l.H), inv = d.map(v => (v ? -v : -9)), mu = tres(dilata(l, l.musgo, 2), l.W, l.H)
  const ml = l.tono.map((v, i) => (mu[i] > umbral && l.masa[i] ? v : 0)), qm = cuantil(l, ml, ml, mluz)
  return { masa: trazo(l, l.masa, 0.5, area[0], tol[0]), oscuro: trazo(l, tres(inv, l.W, l.H), -(liso ? LISO - 0.05 : cuantil(l, l.tono, l.masa, osc)), area[1], tol[1]), claro: trazo(l, t, liso ? LISO + 0.05 : cuantil(l, l.tono, l.masa, cla), area[2], tol[2]), musgo: trazo(l, mu, umbral, area[3], tol[3], { crudo: true }), mluz: trazo(l, t.map((v, i) => (mu[i] > umbral ? v : 0)), qm, area[2], tol[2], { crudo: true }) }
}

export { cuantil, dilata, enTonos, frondoso, lienzo, mata, trazo }

// ---------- Pieces ----------

if (import.meta.main) {
const F2 = frondoso({ h: 400, w: 250, copa: 0.44, sem: 11, inclina: 0.1, horca: 0.8, rmata: 0.085, junta: 0.86, hoja: 6.2, lobulos: [[-0.24, 0.62, 0.2, 0.07], [0.3, 0.7, 0.2, 0.08], [0.1, 0.88, 0.26, 0.09]], matas: 20 })
const F3 = frondoso({ h: 470, w: 260, copa: 0.5, sem: 23, inclina: -0.05, horca: 0.85, rmata: 0.08, junta: 0.84, hoja: 6.2, lobulos: [[-0.22, 0.76, 0.24, 0.07], [0.22, 0.64, 0.2, 0.06], [0.1, 0.9, 0.28, 0.08]], matas: 22 })
const C1 = conifera({ h: 470, w: 200, sem: 3, filas: 25, forma: v => (1 - v) ** 0.9, aguja: 1.15 })
const C2 = conifera({ h: 430, w: 150, sem: 8, desde: 0.34, inclina: 0.03, hueco: 0.2, filas: 22, forma: v => (0.7 + 0.5 * Math.sin(v * 3)) * (1 - v) ** 0.8, caida: 0.62, aguja: 1.15 })
const M = {}
const lej = { p: [0.52, 0.86], area: [14, 34, 16], tol: [1, 1.35, 1.1] }
M.FRONDOSO = enTonos(F2, lej); M.FRONDOSO_ALTO = enTonos(F3, lej); M.CONIFERA = enTonos(C1, lej); M.CONIFERA_ALTA = enTonos(C2, lej)

M.TRONCO = tonosGigante(gigante({ alto: 990, R: 64, sem: 5, eje: y => 40 * (y / 900) ** 2 + 10 * Math.sin(y / 170) }), { osc: 0.32, cla: 0.84, area: [30, 90, 60, 90], tol: [1, 1.4, 1.3, 1.5] })
M.RAMA = tonosGigante(gigante({ alto: 260, R: 1, pie: -1, sem: 6, m: 330, eje: () => 0, ramas: [{ y: -60, a: 1, L: 300, g: 22, sube: 0.35 }] }), { osc: 0.4, cla: 0.8, area: [20, 40, 40, 50], tol: [1, 1.2, 1.2, 1.3] })
M.TRONCO_MEDIO = tonosGigante(gigante({ alto: 840, R: 28, sem: 14, eje: y => 18 * (y / 800) ** 2 + 6 * Math.sin(y / 120), grano: 0.8, ramas: [{ y: -470, a: 1, L: 120, g: 9, sube: 0.5 }] }), { osc: 0.32, cla: 0.82, area: [20, 40, 34, 60], tol: [0.9, 1.1, 1.1, 1.2] })

const cop = { p: [0.5, 0.82], area: [24, 60, 40], tol: [1.1, 1.5, 1.4] }
M.RAMAJE = enTonos(ramaje({ L: 420, sem: 3, n: 11, R: 44, hoja: 11.5 }), cop)

const th = { p: [0.45, 0.8], area: [5, 12, 8], tol: [0.7, 1, 1] }
M.HELECHO = enTonos(helecho({ L: 88, sem: 2, n: 9 }), th)
M.HELECHO_BAJO = enTonos(helecho({ L: 74, sem: 6, n: 7, abre: 1.25, frente: 1 }), th)
M.PENASCO = tonosPenasco(penasco({ w: 110, h: 54, sem: 4, bolas: [[-0.08, 0.3, 0.38, 0.62], [0.28, 0.16, 0.22, 0.42, 0.05], [-0.4, 0.1, 0.14, 0.28, 0.06]] }))
M.PIEDRA = tonosPenasco(penasco({ w: 60, h: 28, sem: 13, bolas: [[-0.05, 0.3, 0.42, 0.66], [0.36, 0.1, 0.16, 0.36, 0.05]] }))
M.LETRERO = tonosPenasco(penasco({ w: 296, h: 172, sem: 9, cara: 0.235, umbral: 0.36, bolas: [[-0.02, 0.36, 0.46, 0.64], [0.2, 0.3, 0.32, 0.5, 0.02], [-0.26, 0.24, 0.26, 0.44, 0.03]] }), { liso: true, area: [30, 90, 90, 50], tol: [0.8, 1.2, 1.2, 1.1] })

const trasChat = x => suave((x - 440) / 80) * suave((1170 - x) / 80)
// Mossy ground in perspective, with a moonlit clearing on the right.
const LOMA = [[-40, 742], [60, 730], [180, 726], [300, 738], [430, 752], [600, 764], [780, 768], [950, 760], [1090, 748], [1220, 742], [1360, 744], [1480, 738], [1640, 744]]
const enCurva = (pts, x) => { const i = Math.max(1, pts.findIndex(p => p[0] >= x)), [a, b] = [pts[i - 1], pts[i]], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (0.5 * t + 0.5 * suave(t)) }
{
  const n1 = ruido(31), n2 = ruido(32), n3 = ruido(33), e = 1 / 2, l = lienzo(-40, 720, 1680, 290, e)
  const alt = (a, b) => 26 * fbm(n1, a / 110, b / 70, 3, 0.4)
  const loma = Array.from({ length: l.W }, (_, X) => enCurva(LOMA, X / e - 40) + 5 * fbm(n3, X / e / 38, 0.5, 3))
  for (let Y = 0; Y < l.H; Y++) for (let X = 0; X < l.W; X++) {
    const x = X / e - 40, y = Y / e + 720; if (y < loma[X]) { l.tono[Y * l.W + X] = -1; continue }
    const f = 300 / (y - loma[X] + 80), a = (x - 800) * f * 0.62, b = 260 * f, d = 3
    const gx = (alt(a + d, b) - alt(a - d, b)) / (2 * d), gz = (alt(a, b + d) - alt(a, b - d)) / (2 * d)
    const claro = Math.exp(-(((x - 1300) / 250) ** 2) - ((y - 800) / 42) ** 2)
    l.masa[Y * l.W + X] = 1
    l.tono[Y * l.W + X] = gx * 0.85 - gz * 0.35 + 0.34 * fbm(n2, x / 34 / (0.6 + (y - 730) / 120), y / 9 / (0.6 + (y - 730) / 120), 4, 0.68) + 0.34 * claro - 0.0009 * (y - 760) - 0.16 * trasChat(x)
  }
  const o = (a, t) => [([x, y]) => a * (0.4 + (y - 730) / 90) * (1 + 1.5 * trasChat(x)), ([x, y]) => t * (0.6 + (y - 730) / 160) * (1 + 0.8 * trasChat(x))]
  const [a, t] = o(150, 1.5)
  M.SUELO = { d: `M-40 1010${loma.filter((_, i) => i % 11 === 0).map((y, i) => `L${Math.round(i * 11 / e - 40)} ${y.toFixed(0)}`).join('')}L1660 1010Z`, luz: trazo(l, l.tono, cuantil(l, l.tono, l.masa, 0.82), a, t, { curva: true }) }
}

for (const [n, o] of Object.entries(M)) console.log(n, Object.entries(o).filter(([, v]) => typeof v === 'string').map(([k, v]) => `${k}: ${v.length}`).join(' | '))
const texto = Object.entries(M).map(([n, o]) => `export const ${n} = {\n${Object.entries(o).filter(([, v]) => typeof v === 'string').map(([k, v]) => `  ${k}: '${v}',\n`).join('')}}\n`).join('')
writeFileSync(join(ROOT, 'hooks', 'bosque-relieve.ts'), `// Generado por tools/bosque.mjs; no editar a mano.\n${texto}`.replaceAll('\n', '\r\n'))
}
