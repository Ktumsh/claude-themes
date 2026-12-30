// node tools/lavanda.mjs [PIEZA...]  Rebuilds hooks/lavanda-relieve.ts: hills, village, farmhouse, distillery shed, trees, clouds and cart
// of Lavender. Everything is modelled in simple 3D, lit from the Moon on the left and traced as flat tones. Naming pieces redoes only those.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { cuantil, dilata, enTonos, frondoso, lienzo, mata, trazo } from './bosque.mjs'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { fbm3 } from './marcha.mjs'
import { desenfoque, fbm, macizo, mulberry, relieve, ruido, suave } from './terreno.mjs'

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const sm = (a, b, v) => suave((v - a) / (b - a))
const mix = (a, b, t) => a + (b - a) * t
const n3 = v => { const m = Math.hypot(...v); return v.map(q => q / m) }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const g = (x, c, a) => Math.exp(-(((x - c) / a) ** 2))
const LUNA = n3([-0.62, 0.62, -0.48])

// ---------- Flat surfaces in metres, seen by the camera of the field ----------

// The rows of the field meet at (XV, YV), so every wall along them does too.
const CAMPO = { F: 2200, ojo: 4.3, xv: 1262, yv: 548 }
// sup: { o, u, v, a, b, tex(s, t, p) -> null | { m, k, e } }: a rectangle of a x b metres from o along u and v.
// k scales the light and e adds to it; `luz` may be a function of the point; `sorda` takes no part in the shadows.
const caja = (o, [w, h, d], tex, A = [1, 0, 0], B = [0, 0, 1], cosa = {}) => {
  const p = (i, j, k) => [0, 1, 2].map(q => o[q] + A[q] * i + (q === 1 ? j : 0) + B[q] * k), Y = [0, 1, 0], t = c => (s, q, P) => tex(s, q, P, c)
  return [
    { o: p(0, 0, 0), u: A, v: Y, a: w, b: h, n: B.map(q => -q), tex: t('frente'), ...cosa }, { o: p(0, h, 0), u: A, v: B, a: w, b: d, n: Y, tex: t('arriba'), ...cosa },
    { o: p(0, 0, 0), u: B, v: Y, a: d, b: h, n: A.map(q => -q), tex: t('izq'), ...cosa }, { o: p(w, 0, 0), u: B, v: Y, a: d, b: h, n: A, tex: t('der'), ...cosa },
  ]
}
function rayos(sups, { x0, y0, w, h, e, cam = CAMPO, luz = LUNA, amb = 0.26, dif = 0.62, sombra = 0.2 }) {
  const W = Math.round(w * e), H = Math.round(h * e), l = { x0, y0, W, H, e, mat: new Array(W * H).fill(null), tono: new Float32Array(W * H) }, C = [0, cam.ojo, 0]
  const S = sups.map(s => ({ ...s, n: s.n ?? n3([s.u[1] * s.v[2] - s.u[2] * s.v[1], s.u[2] * s.v[0] - s.u[0] * s.v[2], s.u[0] * s.v[1] - s.u[1] * s.v[0]]) }))
  const toca = (o, d, s) => { const q = dot(d, s.n); if (Math.abs(q) < 1e-6) return null; const t = ((s.o[0] - o[0]) * s.n[0] + (s.o[1] - o[1]) * s.n[1] + (s.o[2] - o[2]) * s.n[2]) / q; if (t < 0.03) return null; const p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], r = [p[0] - s.o[0], p[1] - s.o[1], p[2] - s.o[2]], a = dot(r, s.u), b = dot(r, s.v); return a < 0 || b < 0 || a > s.a || b > s.b ? null : [t, a, b, p] }
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const d = [(x0 + (i + 0.5) / e - cam.xv) / cam.F, (cam.yv - y0 - (q + 0.5) / e) / cam.F, 1]
    let z = 1e9, r = null, sup = null
    for (const s of S) { const t = toca(C, d, s); if (!t || t[0] >= z) continue; const x = s.tex(t[1], t[2], t[3]); if (x) { z = t[0]; r = x; sup = s; r.p = t[3] } }
    if (!r) continue
    const n = dot(d, sup.n) > 0 ? sup.n.map(v => -v) : sup.n, c = q * W + i
    const L = typeof luz === 'function' ? luz(r.p) : luz
    let lz = Math.max(0, dot(n, L))
    if (lz > 0 && !r.fija) for (const s of S) { if (s === sup || s.sorda) continue; const t = toca(r.p, L, s); if (t && s.tex(t[1], t[2], t[3])) { lz *= sombra; break } }
    l.mat[c] = r.m; l.tono[c] = r.fija ?? (amb + dif * lz) * (r.k ?? 1) + (r.e ?? 0)
  }
  return l
}
// One outline per material and tone. niveles: { material: [thresholds] }; the first path of each is its whole shape.
function porMaterial(l, niveles, { tol = 0.35, area = 3, tolT = tol, esc = 1, fuera = 1, curva = [] } = {}) {
  const o = {}, P = { X0: l.x0, Y0: l.y0, paso: 1 / l.e, esc }
  for (const [m, ns] of Object.entries(niveles)) {
    const masa = Float32Array.from(l.mat, v => (v === m ? 1 : 0)), f = dilata({ ...l, masa }, l.tono.map((v, c) => (masa[c] ? v : 0)), fuera), k = dilata({ ...l, masa }, masa, fuera)
    const T = (campo, n, a, tl) => aTrazo(contornos(campo, l.W, l.H, n, -1), { ...P, curva: curva.includes(m), tol: () => tl, areaMin: () => a })
    o[m] = [T(tres(masa, l.W, l.H), 0.5, m === 'luz' ? 1 : area, tol), ...ns.map(n => T(tres(f, l.W, l.H).map((v, c) => (k[c] ? v : -1)), n, area, tolT))].filter((d, i) => !i || d)
  }
  return o
}

// ---------- Materials ----------

const [nA, nB, nC] = [ruido(901), ruido(902), ruido(903)]
const az = (i, j, s) => { let t = Math.imul(i * 73856093 ^ j * 19349663 ^ s * 83492791, 0x5bd1e995); t ^= t >>> 13; t = Math.imul(t, 0x5bd1e995); return ((t ^ (t >>> 15)) >>> 0) / 4294967296 }
// Rubble masonry: loose courses of uneven stones. Returns [tone of the stone -1..1, distance to the joint 0..1].
function piedra(x, y, cw, ch, s) {
  const Y = y / ch + 0.25 * fbm(nA, x / 1.3, y / 1.3 + s, 2), j = Math.floor(Y), X = x / cw + az(j, 7, s) + 0.18 * fbm(nB, x * 2, y * 2, 2), i = Math.floor(X)
  const corre = q => q + 0.5 * (az(q, j, s) - 0.5), a = X < corre(i) ? i - 1 : X >= corre(i + 1) ? i + 1 : i
  return [az(a, j, s + 3) * 2 - 1, Math.min((X - corre(a)) * cw / ch, (corre(a + 1) - X) * cw / ch, Y - j, j + 1 - Y)]
}
const canal = (s, t, paso, fila) => { const u = s / paso + 0.04 * Math.sin(t * 3), c = Math.floor(u), f = u - c, r = t / fila + az(c, 3, 5) * 0.7, q = r - Math.floor(r); return 0.86 + 0.34 * Math.cos((f - 0.36) * 2 * Math.PI) + 0.16 * (az(c, Math.floor(r), 9) * 2 - 1) - 0.3 * Math.max(0, 1 - q / 0.12) }
const tabla = (s, t, ancho, sem) => { const c = Math.floor(s / ancho), f = s / ancho - c; return 0.95 + 0.12 * (az(c, 1, sem) * 2 - 1) + 0.12 * fbm(nC, s * 9, t * 0.8 + c * 7, 2) - (f < 0.07 || f > 0.96 ? 0.45 : 0) }
// Leaves painted over a finished raster.
function hojas(l, r, [x, y, rx, ry], n, a, m, base = 0.42) {
  const al = (p, q) => p + r() * (q - p)
  for (let k = 0; k < n; k++) {
    const f = al(0, 6.283), q = Math.sqrt(r()), nx = Math.cos(f) * q, ny = Math.sin(f) * q, [cx, cy] = [x + nx * rx, y + ny * ry], L = a * al(0.7, 1.3), gi = al(-1.2, 1.2), [co, si] = [Math.cos(gi), Math.sin(gi)]
    const t = base - 0.26 * nx - 0.34 * ny + al(-0.09, 0.09)
    for (let Y = Math.max(0, Math.floor((cy - L - l.y0) * l.e)); Y < Math.min(l.H, (cy + L - l.y0) * l.e); Y++) for (let X = Math.max(0, Math.floor((cx - L - l.x0) * l.e)); X < Math.min(l.W, (cx + L - l.x0) * l.e); X++) {
      const dx = X / l.e + l.x0 - cx, dy = Y / l.e + l.y0 - cy, p = (dx * co + dy * si) / L, v = (-dx * si + dy * co) / (L * 0.5)
      if (Math.abs(p) <= 1 && Math.abs(v) <= 1 - p * p) { l.mat[Y * l.W + X] = m; l.tono[Y * l.W + X] = t }
    }
  }
}

// ---------- Farmhouse ----------

// vanos: [centre, sill, width, height, kind]; kinds: 1 lit, 0 dark, 2 door.
function muroCasa(vanos, alto, sem, { cw = 0.86, ch = 0.46, largo = 99 } = {}) {
  return (s, t, _p) => {
    for (const [c, y, w, h, tipo] of vanos) {
      const x = s - c, d = Math.abs(x)
      const arco = tipo === 2 ? Math.sqrt(Math.max(0, (w / 2) ** 2 - x * x)) * 0.7 - w * 0.35 : 0, [dy, top] = [t - y, h + arco]
      if (d < w / 2 && dy > 0 && dy < top) {
        if (tipo === 2) return { m: 'puerta', k: 1, fija: d < 0.045 ? 0.05 : 0.3 + 0.25 * (Math.abs((x / 0.22) % 1) > 0.14 ? 1 : 0) }
        const cruz = d < 0.05 || Math.abs(dy - h * 0.52) < 0.05 || d > w / 2 - 0.07 || dy < 0.07 || dy > h - 0.07
        return tipo === 1 ? { m: cruz ? 'marco' : 'luz', fija: cruz ? 0.2 : 0.6 } : { m: 'vidrio', fija: cruz ? 0.6 : 0.1 }
      }
      if (tipo < 2 && d < w / 2 + 0.62 && d > w / 2 + 0.05 && dy > -0.05 && dy < h + 0.05) return { m: 'postigo', k: 1 + (Math.abs(dy - h * 0.25) < 0.06 || Math.abs(dy - h * 0.78) < 0.06 ? 0.5 : 0) + 0.16 * Math.sin(d * 40) }
      if (d < w / 2 + (tipo === 2 ? 0.32 : 0.05) && dy > (tipo === 2 ? 0 : -0.2) && dy < top + (tipo === 2 ? 0.3 : 0.26)) return { m: 'muro', k: 1.42 }
    }
    // Two courses of tile ends under the eaves.
    if (t > alto - 0.42) return { m: 'muro', k: t > alto - 0.2 ? 0.5 : 0.5 + 0.8 * Math.abs(Math.sin(s * 5)) }
    const [v, j] = piedra(s, t, cw, ch, sem), quoin = Math.min(s, largo - s) < 0.4 + 0.26 * (Math.floor(t / 0.7) % 2)
    if (quoin) return { m: 'muro', k: 1.24 }
    return { m: 'muro', k: 0.98 + 0.3 * v - 0.3 * (j < 0.1 ? 1 : 0) + 0.14 * fbm(nB, s * 0.7, t * 0.7, 3) - 0.22 * sm(0.9, 0, t) }
  }
}
// Gabled block: walls, both slopes and the edge of the roof. o is the near corner, A runs along the front and B into the depth.
function nave(o, A, B, { L, D, alto, sube, vuelo = 0.45, lado = 0.3, muro, gable, teja = [0.42, 0.9] }) {
  const p = (i, j, k) => [0, 1, 2].map(q => o[q] + A[q] * i + (q === 1 ? j : 0) + B[q] * k), Y = [0, 1, 0], m = D / 2, incl = Math.atan2(sube, m), c = Math.cos(incl), s = Math.sin(incl)
  const largo = (m + vuelo) / c, y0 = alto - vuelo * Math.tan(incl), tj = (a, t) => ({ m: 'teja', k: canal(a, t, ...teja) })
  const borde = (x, afuera) => ({ o: p(x, 0, -vuelo), u: B, v: Y, a: D + 2 * vuelo, b: alto + sube + 0.4, n: A.map(q => q * afuera), tex: (t, y) => { const r = alto + sube * (1 - Math.abs(t - vuelo - m) / m); return y > r - 0.06 && y < r + 0.2 ? { m: 'teja', k: 0.95 } : null } })
  return [
    { o: p(0, 0, 0), u: A, v: Y, a: L, b: alto, n: B.map(q => -q), tex: muro },
    ...[[0, -1], [L, 1]].map(([x, q]) => ({ o: p(x, 0, 0), u: B, v: Y, a: D, b: alto + sube, n: A.map(v => v * q), tex: (t, y) => (y > alto + sube * (1 - Math.abs(t - m) / m) ? null : gable(t, y)) })),
    { o: p(-lado, y0, -vuelo), u: A, v: [B[0] * c, s, B[2] * c], a: L + 2 * lado, b: largo, tex: tj },
    { o: p(-lado, y0, D + vuelo), u: A, v: [-B[0] * c, s, -B[2] * c], a: L + 2 * lado, b: largo, tex: tj },
    borde(-lado, -1), borde(L + lado, 1),
    { o: p(-lado, y0 - 0.02, -vuelo), u: A, v: Y, a: L + 2 * lado, b: 0.2, n: B.map(q => -q), tex: a => ({ m: 'teja', k: 0.6 }) },
  ]
}
function casa() {
  const th = 0.49, A = [Math.cos(th), 0, Math.sin(th)], B = [-Math.sin(th), 0, Math.cos(th)], o = [-1.9, 0, 147.8], mas = (i, j, k) => [0, 1, 2].map(q => o[q] + A[q] * i + (q === 1 ? j : 0) + B[q] * k)
  const alto = 5.7, gris = sem => (s, t) => ({ m: 'muro', k: 0.95 + 0.25 * piedra(s, t, 0.4, 0.25, sem)[0] })
  const S = [
    ...nave(o, A, B, { L: 10.4, D: 7, alto, sube: 1.9, muro: muroCasa([[1.9, 3.3, 0.9, 1.25, 1], [5.2, 3.3, 0.9, 1.25, 0], [8.5, 3.3, 0.9, 1.25, 0], [1.9, 0.75, 0.95, 1.4, 0], [5.2, 0, 1.25, 2.35, 2], [8.5, 0.75, 0.95, 1.4, 1]], alto, 3, { largo: 10.4 }), gable: muroCasa([[3.6, 3.4, 1.1, 1.2, 3]], 99, 5, { largo: 7 }) }),
    ...nave(mas(10.4, 0, 0.9), A, B, { L: 4.4, D: 5, alto: 3.1, sube: 1.35, muro: muroCasa([[2.3, 0.95, 0.8, 1.05, 0]], 3.1, 8, { largo: 4.4 }), gable: muroCasa([], 99, 9, { largo: 5 }) }),
    ...[[8.6, 3.1, 8.9], [1.3, 3.7, 8.5]].flatMap(([i, k, y]) => [...caja(mas(i, 6, k), [0.9, y - 6, 0.7], gris(i), A, B), ...caja(mas(i - 0.12, y, k - 0.12), [1.14, 0.18, 0.94], () => ({ m: 'teja', k: 1 }), A, B), ...caja(mas(i + 0.12, y + 0.18, k + 0.1), [0.66, 0.3, 0.5], () => ({ m: 'teja', k: 0.8 }), A, B)]),
    ...caja(mas(4.3, 0, -0.75), [1.8, 0.2, 0.75], () => ({ m: 'muro', k: 1.25 }), A, B),
  ]
  const l = rayos(S, { x0: 1168, y0: 470, w: 262, h: 150, e: 4 }), r = mulberry(5)
  // Climbing vine on the corner and shrubs at the foot of the walls.
  for (const [x, y, a, b, n] of [[1232, 600, 6, 14, 60], [1230, 576, 5, 16, 60], [1234, 552, 7, 12, 55], [1246, 541, 13, 5, 50], [1264, 540, 9, 3, 22]]) hojas(l, r, [x, y, a, b], n * 1.6, 2.5, 'hoja', 0.4)
  for (const [x, y, a, b, n] of [[1192, 611, 12, 7, 80], [1322, 611, 13, 8, 90], [1378, 608, 11, 7, 70]]) hojas(l, r, [x, y, a, b], n, 2.7, 'mata', 0.4)
  return porMaterial(l, { muro: [0.3, 0.45, 0.82], teja: [0.42], vidrio: [0.4], postigo: [], puerta: [0.4], marco: [], luz: [], hoja: [0.42, 0.62], mata: [0.5] }, { esc: 2, tol: 0.6, tolT: 1, area: 15 })
}

// ---------- Distillery shed ----------

// Open front between timber posts; the back and side walls are stone and the roof has the tiles of the house.
const SEC = { X: -43, Z: 90.9, W: 9.2, D: 4.4, alto: 3.95, sube: 1.75 }
function cobertizo() {
  const { X, Z, W, D, alto, sube } = SEC, m = D / 2, o = (i, j, k) => [X + i, j, Z + k], A = [1, 0, 0], B = [0, 0, 1], Y = [0, 1, 0]
  const mur = (mat, sem, k = 1) => (s, t) => { const [v, j] = piedra(s, t, 0.8, 0.42, sem); return { m: mat, k: k * (0.9 + 0.34 * v - (j < 0.13 ? 0.34 : 0)) } }
  const viga = (a, [w, h, d], sem) => caja(a, [w, h, d], (s, t, _, c) => ({ m: 'viga', k: 0.95 + 0.25 * fbm(nC, (w > h ? t : s) * 14 + sem, (w > h ? s : t) * 1.5, 2) }))
  const techo = nave(o(0, 0, 0), A, B, { L: W, D, alto, sube, vuelo: 0.62, lado: 0.42, teja: [0.4, 0.62], muro: () => null, gable: () => null })
  const poste = [0, W - 0.3]
  const S = [
    { o: o(0, 0, D), u: A, v: Y, a: W, b: alto, n: [0, 0, -1], tex: mur('fondo', 21) },
    { o: o(0.02, 0, 0), u: B, v: Y, a: D, b: alto, n: [1, 0, 0], tex: mur('fondo', 23, 0.8) },
    { o: o(0, 0, 0), u: A, v: B, a: W, b: D, n: Y, tex: (s, t) => ({ m: 'piso', fija: 0.5 + 0.5 * fbm(nA, s * 2, t * 2, 3) }) },
    { o: o(W, 0, 0), u: B, v: Y, a: D, b: alto + sube + 0.05, n: A, tex: (t, y) => (y > alto + 0.05 + sube * (1 - Math.abs(t - m) / m) ? null : y > alto - 0.25 ? { m: 'viga', k: tabla(t, y, 0.42, 4) * 0.9 } : mur('piedra', 27, 1.15)(t, y)) },
    ...techo,
    ...poste.flatMap((x, i) => viga(o(x, 0, 0), [0.3, alto - 0.3, 0.3], i * 5)),
    ...viga(o(-0.25, alto - 0.36, 0), [W + 0.5, 0.34, 0.3], 9),
    // Corner braces.
    ...[[0.28, 1], [W - 0.28, -1]].map(([x, q]) => ({ o: o(q > 0 ? x : x - 1, alto - 1.36, 0.1), u: A, v: Y, a: 1, b: 1, n: [0, 0, -1], tex: (s, t) => { const v = t - (q > 0 ? s : 1 - s); return Math.abs(v) < 0.13 ? { m: 'viga', k: v > 0.03 ? 1.25 : 0.95 } : null } })),
    // Stone pads under the posts.
    ...poste.flatMap(x => caja(o(x - 0.09, 0, -0.09), [0.48, 0.2, 0.48], () => ({ m: 'piedra', k: 1.5 }))),
  ]
  const l = rayos(S, { x0: 200, y0: 490, w: 300, h: 172, e: 4 })
  return porMaterial(l, { fondo: [0.2, 0.33], piso: [], teja: [0.42, 0.8], viga: [0.3, 0.5], piedra: [0.29, 0.4] }, { esc: 1, tol: 0.5, tolT: 1, area: 26 })
}

// ---------- Copper still ----------

// Solids of revolution in px around the foot of the furnace; fire lights them from below and the lantern from the right.
function alambique() {
  const e = 6, x0 = -26, y0 = -76, W = 82 * e, H = 80 * e, l = { x0, y0, W, H, e, mat: new Array(W * H).fill(null), tono: new Float32Array(W * H), z: new Float32Array(W * H).fill(-1e9) }
  const pon = (X, Y, z, m, t) => { if (X < 0 || Y < 0 || X >= W || Y >= H) return; const c = Y * W + X; if (z < l.z[c]) return; l.z[c] = z; l.mat[c] = m; l.tono[c] = t }
  const cobre = ([x, y, z]) => 0.2 + 0.42 * Math.max(0, x * 0.72 + y * 0.42 + z * 0.55) + 0.5 * Math.max(0, x * 0.6 + y * 0.5 + z * 0.62) ** 14 + 0.3 * Math.max(0, -y * 0.8 - x * 0.35 + 0.1) + 0.12 * g(x, -0.82, 0.12)
  const torno = (cx, a, b, r, m, tono, z0 = 0) => { for (let Y = Math.floor((a - y0) * e); Y <= (b - y0) * e; Y++) { const y = (Y + 0.5) / e + y0, R = r(y), dr = (r(y + 0.2) - r(y - 0.2)) / 0.4; for (let X = Math.floor((cx - R - x0) * e); X <= (cx + R - x0) * e; X++) { const u = ((X + 0.5) / e + x0 - cx) / R; if (Math.abs(u) > 1) continue; const w = Math.sqrt(1 - u * u), k = Math.hypot(1, dr); pon(X, Y, z0 + w * R, m, tono([u / k, dr / k, w / k], y, u)) } } }
  const tramo = (P) => y => { for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const [a, b] = [P[i - 1], P[i]], t = lim((y - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * (0.35 * t + 0.65 * suave(t)) } return P.at(-1)[1] }
  // Furnace of brick with an arched mouth.
  for (let Y = Math.floor((-25 - y0) * e); Y <= -y0 * e; Y++) for (let X = Math.floor((-21 - x0) * e); X <= (21 - x0) * e; X++) {
    const x = X / e + x0, y = Y / e + y0, f = Math.floor(y / 4.2), s = x / 8 + (f % 2 ? 0.5 : 0), j = Math.min((s - Math.floor(s)) * 8, (1 - s + Math.floor(s)) * 8, (y / 4.2 - f) * 4.2)
    const bx = x + 2, boca = Math.abs(bx) < 8 && y > -14 + 3.4 * (1 - Math.sqrt(Math.max(0, 1 - (bx / 8) ** 2))), arco = !boca && Math.abs(bx) < 10.6 && y > -17 + 4.4 * (1 - Math.sqrt(Math.max(0, 1 - (bx / 10.6) ** 2)))
    pon(X, Y, 0, boca ? 'boca' : 'ladrillo', boca ? 0.5 : y < -22.4 ? 0.8 : arco ? 0.86 : 0.42 + 0.2 * (az(Math.floor(s), f, 3) * 2 - 1) - (j < 0.7 ? 0.25 : 0) + 0.18 * (x / 21))
  }
  torno(0, -50, -24, tramo([[-50, 7.6], [-47, 9.5], [-42, 15.5], [-36, 17.6], [-29, 16.6], [-24, 14.6]]), 'cobre', cobre, 2)
  torno(0, -51.4, -48.6, () => 8.9, 'cobre', n => cobre(n) + 0.12, 4)
  torno(0, -64, -50, tramo([[-64, 1.6], [-62, 5.4], [-57, 8.4], [-53, 7.6], [-50, 6.6]]), 'cobre', cobre, 2)
  // Swan neck down into the cooling barrel.
  const cuello = t => (t < 0.55 ? [30 * (t / 0.55) ** 1.1, -62 - 9 * Math.sin((t / 0.55) * Math.PI * 0.62)] : [30 + 9 * Math.sin(((t - 0.55) / 0.45) * Math.PI / 2), -62 - 9 * Math.sin(0.62 * Math.PI) + 34 * ((t - 0.55) / 0.45) ** 1.5])
  for (let i = 0; i <= 400; i++) { const t = i / 400, [cx, cy] = cuello(t), [dx, dy] = (([a, b]) => n3([a - cx, b - cy, 0]))(cuello(t + 0.004)), R = 3.4 - 1.5 * t; for (let k = -40; k <= 40; k++) { const u = k / 40, w = Math.sqrt(1 - u * u), nx = -dy * u, ny = dx * u; pon(Math.round((cx + nx * R - x0) * e), Math.round((cy + ny * R - y0) * e), 6 + w, 'cobre', cobre([nx, -ny, w])) } }
  torno(39, -36, 0, y => 12.4 - 1.3 * ((y + 18) / 18) ** 2, 'barril', ([x, , z], y, u) => { const a = Math.asin(lim(u, -1, 1)), f = (a / 0.36) % 1, aro = [-32, -24, -9, -3].some(q => Math.abs(y - q - 1.2 * Math.sqrt(1 - u * u)) < 0.9); return aro ? 0.16 + 0.4 * Math.max(0, x) : 0.36 + 0.42 * Math.max(0, x * 0.6 + z * 0.4) - (Math.abs(f) < 0.1 ? 0.18 : 0) }, 1)
  // Spout and the bottle that catches the oil.
  torno(23.6, -9, 0, tramo([[-9, 1.1], [-6.4, 1.3], [-5, 3.2], [0, 3.4]]), 'frasco', n => 0.4 + 0.5 * Math.max(0, n[0]), 9)
  for (let i = 0; i < 120; i++) { const t = i / 119; for (let k = -6; k <= 6; k++) pon(Math.round((29 - 5.4 * t - x0) * e), Math.round((-13 + 3 * t * t + k / 7 - y0) * e), 9, 'cobre', 0.62 - k * 0.04) }
  return porMaterial(l, { ladrillo: [0.36, 0.56], boca: [], barril: [0.36, 0.56], cobre: [0.34, 0.54, 0.84], frasco: [0.6] }, { esc: 3, tol: 0.3, tolT: 0.42, area: 4, curva: ['cobre'] })
}

// ---------- Mountain and near hills ----------

const pico = (x, c, a, b) => { const d = x < c ? (c - x) / a : (x - c) / b; return 0.5 * Math.exp(-d * d) + 0.5 * Math.exp(-(d ** 1.25) * 1.3) }
// Eroded range whose skyline is `cresta`, with a spur towards the viewer every `cada` px.
function sierra({ cresta, pie, corte, sem, cada, foco, capas, pend, amp, rug, fino, largo = 250, tolB = 0.9, recorta = 0 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), alto = x => (pie - cresta(x)) * 1.045, linea = [], espolones = []
  for (let x = -60; x <= 1660; x += 20) linea.push([x, 58 + 10 * Math.sin(x / 37), alto(x)])
  for (let x = -20; x < 1640; x += cada * al(0.6, 1.4)) { const lado = al(-0.6, 0.6) * cada, z = largo * al(0.82, 1.18), h = alto(x); espolones.push({ p: [[x, 58, h], [x + lado * 0.4 + al(-8, 8), 58 + z * 0.35, h * al(0.55, 0.7)], [x + lado, 58 + z, 4]], s: pend }) }
  const T = relieve({ X0: -60, X1: 1660, D: 360, cel: 2, pend: 1, sem, amp, esc: 80, pasos: 34, K: 0.13, talud: 1.8, m: 0.5, dif: 0.1, muro: 0, A0: 1.2, aristas: [{ p: linea, s: pend }, ...espolones] })
  return macizo(T, { vista: { Y0: Math.floor(Math.min(...linea.map(p => pie - p[2])) / 10) * 10 - 20, Y1: corte + 40, Yb: pie, inc: 0.34, zc: 58, paso: 2 }, foco, corte, capas, rug, sem: sem + 70, fino, fondo: corte + 30, recorta, borde: () => tolB })
}
// Behind the chat the detail is coarser.
const trasChat = x => { const k = sm(430, 540, x) * sm(1110, 1000, x); return { tol: 1 + 0.7 * k, area: 1 + 2 * k } }
const CIMA = x => 520 - 150 * pico(x, 1212, 330, 250) - 44 * pico(x, 560, 200, 220) - 46 * pico(x, 60, 200, 190) - 26 * pico(x, 1560, 120, 140) - 5 * Math.sin(x / 83 + 1) - 3 * Math.sin(x / 31)
const monte = () => sierra({ cresta: CIMA, pie: 626, corte: 578, sem: 17, cada: 96, foco: [-2000, 2500], pend: 0.46, amp: 17, rug: 3, fino: trasChat, capas: { sombra: ['tono', 0.36, 1, 400, 2.4], luz: ['tono', 0.7, -1, 380, 2.3], brillo: ['tono', 0.91, -1, 180, 1.8] } })

// ---------- Wooded hills and the plain with its plots ----------

const enCurva = (pts, x) => { const i = Math.max(1, Math.min(pts.length - 1, pts.findIndex(p => p[0] >= x))), [a, b] = [pts[i - 1], pts[i]], t = lim((x - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * (0.4 * t + 0.6 * suave(t)) }
const COLINA = [[-40, 520], [20, 508], [70, 501], [150, 504], [215, 522], [300, 541], [420, 549], [560, 545], [700, 549], [860, 546], [1000, 536], [1110, 520], [1240, 508], [1380, 498], [1500, 494], [1640, 502]]
const VALLE = [[-40, 566], [120, 560], [300, 564], [480, 570], [700, 566], [900, 572], [1080, 566], [1260, 562], [1460, 566], [1640, 560]]
// Stamps for trees: a round crown lit on its upper left side, or a thin cypress.
function sembrador(X0, Y0, W, H, e, sem) {
  const masa = new Float32Array(W * H), luz = new Float32Array(W * H).fill(-1), r = mulberry(sem), al = (a, b) => a + r() * (b - a), n = ruido(sem + 1)
  const pon = (x, y, t) => { const X = Math.round((x - X0) * e), Y = Math.round((y - Y0) * e); if (X >= 0 && Y >= 0 && X < W && Y < H) { masa[Y * W + X] = 1; luz[Y * W + X] = t } }
  // Crown of a few lobes over a visible trunk.
  const copa = (x, y, h, ancho = 0.6) => {
    const w = h * ancho, L = [[0, 0.72, 0.62], [-0.55, 0.52, 0.5], [0.5, 0.55, 0.52], [al(-0.3, 0.3), 0.5, 0.6]]
    for (let v = 0; v < h * 0.4; v += 0.3 / e) for (let u = -0.055; u <= 0.055; u += 0.3 / (h * e)) pon(x + u * h, y - v, -1)
    for (const [a, b, k] of L) { const f = r() * 40, R = k * al(0.85, 1.15); for (let v = -1.3; v <= 1.3; v += 0.5 / (h * e)) for (let u = -1.3; u <= 1.3; u += 0.5 / (w * e)) { const g = Math.atan2(v, u); if (Math.hypot(u, v * (v > 0 ? 1.7 : 1.15)) < R * (1 + 0.45 * fbm(n, f + Math.cos(g) * 1.6, f + Math.sin(g) * 1.6, 3, 0.6))) pon(x + (a + u) * w, y - b * h + v * h * 0.62, -0.6 * (a + u) - 1.1 * v + (b - 0.6) + 0.2) } }
  }
  const cipres = (x, y, h) => { const w = h * al(0.09, 0.13); for (let v = 0; v <= 1; v += 0.4 / (h * e)) { const k = w * Math.sin(Math.PI * (0.12 + 0.88 * v ** 0.8)) ** 0.7 * (1 + 0.2 * fbm(n, v * 9, x, 2)); for (let u = -1; u <= 1; u += 0.12) pon(x + u * k, y - h * (1 - v), -u) } }
  return { masa, luz, r, al, copa, cipres }
}
function colinas() {
  const e = 2, X0 = -20, Y0 = 470, W = 1640 * e, H = 120 * e, s = sembrador(X0, Y0, W, H, e, 41), n1 = ruido(43), suelo = new Float32Array(W * H).fill(-1)
  const cresta = x => enCurva(COLINA, x) - 1.6 * fbm(n1, x / 26, 2, 3), pueblo = x => g(x, 92, 74)
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const x = X / e + X0, y = Y / e + Y0, c = cresta(x); if (y >= c) { const d = (y - c) / 60; suelo[Y * W + X] = 0.5 * fbm(n1, x / 60, y / 16 + 3, 3) - (cresta(x + 6) - cresta(x - 6)) * -0.05 - 0.4 * d } }
  // Sown from back to front, in stands that leave clearings.
  for (const d of [0, 0.16, 0.42, 0.8]) for (let x = -20; x < 1620; ) {
    const y = cresta(x) + d * 62, h = (7 + 7 * d) * s.al(0.65, 1.3), k = trasChat(x).tol, monte = fbm(n1, x / 80, d * 2.6 + 9, 3) + 0.1 - 0.75 * pueblo(x) * (d < 0.45 ? 1 : 0.35)
    if (monte > 0.1 * k) { s.r() < 0.07 ? s.cipres(x, y + 1, h * 1.9) : s.copa(x, y + 1, h * k, 0.8) }
    x += h * s.al(0.6, 1.4) * k
  }
  const T = (f, n, a, t) => aTrazo(contornos(tres(f, W, H), W, H, n, -1), { X0, Y0, paso: 1 / e, esc: 1, tol: ([x]) => t * trasChat(x).tol, areaMin: ([x]) => a * trasChat(x).area })
  return { masa: `M-40 600L${Array.from({ length: 56 }, (_, i) => `${i * 30 - 30} ${Math.round(cresta(i * 30 - 30))}`).join(' ')}L1660 600Z`, claro: T(suelo, 0.13, 90, 1.2), arbol: T(s.masa, 0.5, 170, 2.1), luz: T(s.luz, 0.5, 90, 1.8) }
}
function llano() {
  const e = 2, X0 = -20, Y0 = 535, W = 1640 * e, H = 130 * e, s = sembrador(X0, Y0, W, H, e, 57), n1 = ruido(58), [lav, trigo, claro] = [0, 1, 2].map(() => new Float32Array(W * H).fill(-1))
  const borde = x => enCurva(VALLE, x), aMundo = (x, y) => { const Z = (2200 * 4.3) / (y - borde(x) + 9); return [((x - 1262) * Z) / 2200, Z] }
  const giro = 0.5, [c, q] = [Math.cos(giro), Math.sin(giro)]
  const lote = (x, y) => { const [X, Z] = aMundo(x, y), u = X * c + Z * q, v = -X * q + Z * c, j = Math.floor(v / 62), i = Math.floor(u / 96 + az(j, 1, 3)); return { i, j, u, v, Z, fu: u / 96 + az(j, 1, 3) - i, fv: v / 62 - j, t: az(i, j, 11) } }
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const x = X / e + X0, y = Y / e + Y0; if (y < borde(x)) continue
    const l = lote(x, y), k = Y * W + X, orilla = Math.min(l.fu * 96, (1 - l.fu) * 96, l.fv * 62, (1 - l.fv) * 62) / (l.Z * 0.004 + 0.7) - 0.8, ppm = 2200 / l.Z
    if (l.t < 0.42) { const p = ppm > 5 ? 4.6 : 9, f = Math.abs(((l.v / p) % 1 + 1) % 1 - 0.5) * 2; lav[k] = Math.min(orilla, ppm * p > 9 && trasChat(x).tol < 1.3 ? (0.62 - f) * 2 : 1) } else if (l.t < 0.72) trigo[k] = orilla
  }
  // Hedges along the plots, a few cypresses and loose oaks.
  for (let y = 560; y < 650; y += 1.1) for (let x = -15; x < 1100; x += 3) {
    if (y < borde(x) + 1) continue
    const l = lote(x, y), ppm = 2200 / l.Z, h = 6.5 * ppm * s.al(0.6, 1.25), lin = Math.min(l.fv, 1 - l.fv) * 62 * ppm * 0.25
    if (y - borde(x) > 58 || h > 26) continue
    if (lin < 1 && az(l.i, l.j + (l.fv > 0.5 ? 1 : 0), 21) < 0.5 && s.r() < 5 / h) s.r() < 0.1 ? s.cipres(x, y, h * 1.7) : s.copa(x, y, h * s.al(0.7, 1.1), 0.62)
  }
  const T = (f, n, a, t, curva) => aTrazo(contornos(tres(f, W, H), W, H, n, -1), { curva, X0, Y0, paso: 1 / e, esc: 1, tol: ([x]) => t * trasChat(x).tol, areaMin: ([x]) => a * trasChat(x).area })
  return { masa: `M-40 720L${Array.from({ length: 29 }, (_, i) => `${i * 60 - 30} ${Math.round(borde(i * 60 - 30))}`).join(' ')}L1660 720Z`, lavanda: T(lav, 0, 90, 1), trigo: T(trigo, 0, 90, 1), arbol: T(s.masa, 0.5, 10, 0.5), luz: T(s.luz, 0.5, 8, 0.6) }
}
// Hilltop village: rows of houses stepping up to the church.
function pueblo() {
  const S = [], r = mulberry(29), al = (a, b) => a + r() * (b - a), Z = 1467, ppm = 1.5, base = x => (548 - (enCurva(COLINA, x))) / ppm + 4.3
  const liso = m => () => ({ m, k: m === 'muro' ? 1 : 0.95 })
  const casita = (x, dy, k, w, d, h, th) => {
    const X = (x - 1262) / ppm, A = [Math.cos(th), 0, Math.sin(th)], B = [-Math.sin(th), 0, Math.cos(th)], y = base(x) + dy, t = al(0.85, 1.12), vent = [[al(1.4, w - 2.6), al(1.4, h - 2.2), r() < 0.36], [al(1.4, w - 2.6), al(1.4, h - 2.2), false]]
    const muro = (s, q) => { for (const [a, b, l] of vent) if (s > a && s < a + 1.1 && q > b && q < b + 1.5) return l ? { m: 'luz', fija: 1 } : { m: 'muro', k: 0.3 }; return { m: 'muro', k: t } }
    S.push(...nave([X, y - 7, Z + k], A, B, { L: w, D: d, alto: h + 7, sube: d * 0.21, vuelo: 0.3, lado: 0.2, muro: (s, q) => muro(s, q - 7), gable: () => ({ m: 'muro', k: t }) }).map(q => (q.tex(1, 1)?.m === 'teja' ? { ...q, tex: (...p) => { const v = q.tex(...p); return v && { ...v, k: 0.95 } } } : q)))
  }
  for (const [f, dy, n, x0, x1] of [[0, 11, 5, 58, 124], [1, 5.5, 7, 40, 146], [2, 0, 8, 24, 158], [3, -5, 6, 40, 150]]) for (let i = 0; i < n; i++) casita(x0 + ((x1 - x0) * (i + al(-0.2, 0.2))) / (n - 1), dy, 40 - f * 13, al(6.5, 11), al(6, 8), al(5, 7.6), al(0.15, 0.7))
  // Church tower with its open belfry.
  const X = (92 - 1262) / ppm, y = base(92) + 11, A = [Math.cos(0.4), 0, Math.sin(0.4)], B = [-Math.sin(0.4), 0, Math.cos(0.4)]
  S.push(...caja([X, y - 4, Z + 38], [6, 24, 6], (s, t) => (t > 18 && t < 22.4 && Math.abs(s - 3) < 1.1 ? { m: 'muro', k: 0.25 } : { m: 'muro', k: t > 23.3 || Math.abs(t - 17) < 0.4 ? 1.3 : 1.05 }), A, B))
  S.push({ o: [X - 0.6, y + 20, Z + 41], u: [1, 0, 0], v: [0, 1, 0], a: 7, b: 9, n: [0, 0, -1], sorda: true, tex: (t, h) => (Math.abs(t - 2.7) < 3 * (1 - h / 5) || Math.abs(t - 2.7) < 0.28 ? { m: 'teja', fija: t < 2.7 ? 0.7 : 0.3 } : null) })
  const l = rayos(S, { x0: -6, y0: 440, w: 190, h: 90, e: 5, amb: 0.26, dif: 0.66 })
  return porMaterial(l, { muro: [0.3, 0.56], teja: [0.5], luz: [] }, { esc: 2, tol: 0.5, tolT: 0.75, area: 5 })
}

// ---------- Holm oak and cypresses ----------

// Wood and leaves apart, each with its own tones.
function follaje(l, { hoja = [0.42, 0.74], lena = [0.62], area = 14, tol = 0.9, esc = 1 }) {
  const parte = q => { const masa = Float32Array.from(l.masa, (v, i) => (v && !!l.lena[i] === q ? 1 : 0)), m = { ...l, masa }, f = dilata(m, l.tono.map((v, i) => (masa[i] ? v : 0)), 2), k = dilata(m, masa, 1); return [m, f.map((v, i) => (k[i] ? v : -1))] }
  const [[mh, fh], [ml, fl]] = [parte(false), parte(true)]
  return { lena: [trazo(ml, ml.masa, 0.5, 8, tol * 0.8, { esc }), ...lena.map(p => trazo(ml, fl, cuantil(ml, l.tono, ml.masa, p), 7, tol * 0.8, { esc }))], hoja: [trazo(mh, mh.masa, 0.5, area, tol, { esc }), ...hoja.map((p, i) => trazo(mh, fh, cuantil(mh, l.tono, mh.masa, p), area * (1 - 0.3 * i), tol, { esc }))] }
}
const encina = () => follaje(frondoso({ h: 218, w: 236, copa: 0.3, sem: 31, inclina: 0.12, horca: 0.42, tr: 0.046, rmata: 0.115, junta: 0.74, hoja: 5.4, matas: 40, e: 2, dens: 1.05, lobulos: [[-0.3, 0.5, 0.19, 0.13], [0.3, 0.52, 0.2, 0.14], [-0.12, 0.72, 0.26, 0.17], [0.16, 0.76, 0.24, 0.15], [0, 0.56, 0.3, 0.12]] }), { area: 44, tol: 1.6 })
const cipres = (h, w, sem) => { const r = mulberry(sem), l = lienzo(-w, -h - 4, 2 * w, h + 6, 4); l.tubo([[0, 0, 0], [0, -h * 0.2, 0]], () => 1.3, 0.2); for (let i = 0, n = Math.round(h / 4); i < n; i++) { const t = i / (n - 1), R = w * 0.5 * Math.sin(Math.PI * (0.14 + 0.86 * t ** 0.85)) ** 0.75 * (0.85 + 0.3 * r()) + 0.8; mata(l, r, { x: (r() - 0.5) * 1.6, y: -h * 0.05 - h * 0.92 * t, z: 0, rx: R, ry: 5.4, n: Math.round(8 + R * 7), a: 3.6, b: 1.3, base: 0.42, luzCopa: 0 }) } return follaje(l, { hoja: [0.62], lena: [], area: 5, tol: 0.5, esc: 2 }) }

// ---------- Clouds ----------

// Flat-based banks as a density volume in px, marched towards the viewer and lit by the Moon. cumbres: [centre, half width, height].
const BANCOS = [
  { x: 960, y: 262, w: 760, alto: 140, bajo: 40, sem: 8, esc: 1, L: [-0.72, 0.62, 0.32], cumbres: [[1060, 90, 14], [1160, 90, 26], [1250, 80, 50], [1330, 50, 70], [1392, 60, 96], [1462, 56, 66], [1534, 66, 78], [1620, 80, 44], [1400, 260, 24]] },
  { x: -40, y: 318, w: 660, alto: 56, bajo: 30, sem: 14, esc: 0.62, L: [0.1, 0.62, 0.78], cumbres: [[40, 90, 14], [150, 60, 22], [215, 50, 15], [345, 70, 19], [430, 60, 13], [530, 50, 9]] },
  { x: 790, y: 414, w: 400, alto: 60, bajo: 24, sem: 23, esc: 0.62, L: [-0.72, 0.62, 0.32], cumbres: [[860, 46, 11], [940, 50, 27], [1000, 44, 20], [1080, 56, 13]] },
]
function nubes(bancos = BANCOS) {
  const paso = 2
  return bancos.map(({ x: x0, y: yb, w, alto, bajo, sem, esc, L, cumbres }) => {
    const y0 = yb - alto, W = Math.round(w / paso), H = Math.round((alto + bajo) / paso), A = new Float32Array(W * H), B = new Float32Array(W * H), l = n3(L), E = 44 * esc
    const den = (x, h, z) => {
      let e = -9
      for (const [cx, hw, ht] of cumbres) { const v = 1 - Math.sqrt(((x - cx) / hw) ** 2 + (h > 0 ? (h / ht) ** 2 : 0) + (z / (hw * 0.6)) ** 2); e = Math.max(e, v * Math.min(1, ht / 30 + 0.45)) }
      if (h < 0) e += h / (16 * esc)
      if (e < -0.75) return 0
      const tira = h < 10 * esc ? 2.6 : 1.25, p = 1 - 2.4 * Math.abs(fbm3(x / (E * tira), h / E, z / E, 3, 0, sem, 0.55))
      return lim((e + 0.8 * p - 0.3 + 0.3 * fbm3(x / (E * 0.34 * tira), h / (E * 0.3), z / (E * 0.34), 2, 0, sem + 9)) / 0.3)
    }
    const ds = 7 * esc, Z = 74 * esc
    for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
      const x = x0 + i * paso, h = yb - y0 - q * paso; let [T, s] = [1, 0]
      for (let z = -Z; z < Z && T > 0.03; z += ds) { const r = den(x, h, z); if (!r) continue; let tau = 0, t = 5 * esc; for (let k = 0; k < 5; k++) { tau += den(x + l[0] * t, h + l[1] * t, z - l[2] * t) * t * 0.6; t *= 1.55 } const a = 1 - Math.exp(-r * ds * 0.075 / esc); s += T * a * (0.8 * Math.exp((-tau * 0.075) / esc) + 0.2 * lim(h / alto + 0.3)); T *= 1 - a }
      A[q * W + i] = 1 - T; B[q * W + i] = T < 0.97 ? s / (1 - T) : 0
    }
    const a = desenfoque(A, W, H, 1), b = desenfoque(dilata({ W, H, masa: Uint8Array.from(A, v => (v > 0.4 ? 1 : 0)) }, B.map((v, c) => (A[c] > 0.4 ? v : 0)), 6), W, H, 2), v = [...B].filter((_, i) => A[i] > 0.6).sort((p, q) => p - q)
    const T = (f, k, area) => aTrazo(contornos(f, W, H, k, -1), { X0: x0, Y0: y0, paso, esc: 1, curva: true, tol: () => 2.1, areaMin: () => area })
    return { masa: [0.22, 0.6].map(k => T(a, k, 260)), tonos: [0.34, 0.6, 0.84].map(q => T(b.map((v, c) => v * sm(0.25, 0.6, a[c])), v[Math.floor(v.length * q)], 180)) }
  })
}

// ---------- Handcart with the readout ----------

// Seen from behind with a longer lens; the tailgate is the plane z = 0 and its upper left corner the origin, in px.
function carro() {
  const ppm = 168, Z = 23, cam = { F: ppm * Z, ojo: 2 + 0.72, xv: 1190, yv: -340 }, X = -cam.xv / ppm, alto = 0.72, W = 1.51, D = 1.25, o = (i, j, k) => [X + i, j, Z + k]
  const A = [1, 0, 0], B = [0, 0, 1], Y = [0, 1, 0]
  const tab = (sem, m = 'tabla') => (s, t, _, c) => { const u = c === 'der' ? s : s, v = fbm(nC, u * 2.2 + sem * 9, t * 26 + sem, 3), veta = Math.abs(fbm(nB, u * 1.3 + sem * 5, t * 9 + sem * 3, 2)); return { m, k: 0.96 + 0.12 * v - (veta < 0.016 ? 0.42 : 0) } }
  const tablon = (y, h, sem) => caja(o(0, y, 0), [W, h, 0.05], tab(sem))
  const rueda = x => ({ o: o(x, -0.4, 0.06), u: B, v: Y, a: 1.12, b: 1.12, n: A, tex: (s, t) => { const u = s - 0.56, v = t - 0.56, r = Math.hypot(u, v), a = Math.atan2(v, u) + 0.12, f = Math.abs((((a / (Math.PI / 6)) % 1) + 1) % 1 - 0.5) * (Math.PI / 6) * r; return r > 0.56 ? null : r > 0.525 ? { m: 'hierro', k: 1.1 } : r > 0.44 ? { m: 'rueda', k: 1.05 } : r < 0.1 ? { m: r < 0.045 ? 'hierro' : 'rueda', k: 1.35 } : r < 0.16 ? { m: 'rueda', k: 0.7 } : f > (Math.PI / 12) * r - 0.03 ? { m: 'rueda', k: 0.92 } : null } })
  // Tread of the wheel: short facets around the rim.
  const llanta = (x, ancho) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * Math.PI, d = 1.12 * Math.sin(Math.PI / 28) * 1.03, c = [Math.cos(a), Math.sin(a)], t = [-c[1], c[0]]; return { o: [X + x, 0.16 + c[1] * 0.56 - (t[1] * d) / 2, Z + 0.62 + c[0] * 0.56 - (t[0] * d) / 2], u: A, v: [0, t[1], t[0]], a: ancho, b: d, n: [0, c[1], c[0]], tex: () => ({ m: 'hierro', k: 0.9 }) } })
  const estaca = (x, z) => caja(o(x, -0.06, z), [0.075, 0.98, 0.075], (s, t) => ({ m: 'poste', k: 0.95 + 0.3 * fbm(nC, s * 40 + x, t * 2.4 + z, 2) }))
  const S = [
    ...tablon(0.37, 0.33, 1), ...tablon(0.0, 0.34, 2),
    { o: o(W, 0, 0), u: B, v: Y, a: D, b: alto - 0.03, n: A, tex: (s, t) => (Math.abs(t - 0.355) < 0.02 ? null : tab(3, 'lado')(s, t)) },
    ...caja(o(-0.03, -0.1, -0.02), [W + 0.06, 0.1, D], tab(6, 'poste')),
    { o: o(0, 0.02, 0.06), u: A, v: Y, a: W, b: 0.6, n: [0, 0, -1], tex: () => ({ m: 'poste', fija: 0.05 }) },
    ...estaca(-0.05, -0.045), ...estaca(W - 0.03, -0.045), ...estaca(W - 0.03, D - 0.08),
    rueda(W + 0.17), rueda(W + 0.09), ...llanta(W + 0.09, 0.08), rueda(-0.17), rueda(-0.09), ...llanta(-0.17, 0.08),
    ...caja(o(-0.2, 0.11, 0.58), [W + 0.42, 0.09, 0.09], () => ({ m: 'hierro', k: 1 })),
  ]
  const l = rayos(S, { x0: -44, y0: -70, w: 390, h: 280, e: 2, cam, amb: 0.3, dif: 0.6 })
  return porMaterial(l, { rueda: [0.3], hierro: [0.4], poste: [0.36, 0.56], lado: [], tabla: [] }, { esc: 1, tol: 0.7, tolT: 0.8, area: 9 })
}
// ---------- Steam of the still ----------

// One puff around its centre, as nested levels of opacity and a lit side.
function vaho() {
  const paso = 2, W = 60, H = 48, x0 = -60, y0 = -48, A = new Float32Array(W * H), B = new Float32Array(W * H).fill(-1), P = [[-20, 8, 20], [0, -4, 25], [21, 6, 18], [6, 13, 20], [-8, -14, 15], [17, -14, 13]]
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const x = x0 + i * paso, y = y0 + q * paso, wx = x + 7 * fbm(nA, x / 19, y / 19, 3), wy = y + 7 * fbm(nB, x / 19, y / 19, 3); let d = -9, l = 0
    for (const [a, b, R] of P) { const h = 1 - Math.hypot(wx - a, wy - b) / R; if (h > d) { d = h; l = (-(wx - a) * 0.8 - (wy - b) * 0.8) / R } }
    A[q * W + i] = d + 0.35 * fbm(nC, x / 11, y / 11, 3); if (d > 0) B[q * W + i] = l
  }
  const T = (f, k, a) => aTrazo(contornos(desenfoque(f, W, H, 1), W, H, k, -1), { X0: x0, Y0: y0, paso, esc: 1, curva: true, tol: () => 1.3, areaMin: () => a })
  return [T(A, -0.12, 60), T(A, 0.12, 60), T(B, 0.25, 160)]
}

const PIEZAS = { NUBES: nubes, CARRO: carro, VAHO: vaho, ENCINA: encina, CIPRES: () => cipres(108, 21, 3), MONTE: monte, COLINAS: colinas, LLANO: llano, PUEBLO: pueblo, CASA: casa, COBERTIZO: cobertizo, ALAMBIQUE: alambique }

// ---------- Output ----------

// Shorter paths with the same drawing: subpaths start relative to the previous one, and points on a straight run are dropped.
function pule(d) {
  let [px, py] = [0, 0]
  const num = v => (v < 0 ? '' : ' ') + v
  return d.replace(/ (?=-)/g, '').replace(/M(-?\d+)[ ]?(-?\d+)([^M]*)/g, (_, a, b, resto) => {
    const [x, y] = [+a, +b], ini = `${px || py ? 'm' : 'M'}${x - px}${num(y - py)}`
    ;[px, py] = [x, y]
    if (!/^l[^a-y]*z$/.test(resto)) return ini + resto
    const v = resto.match(/-?\d+/g).map(Number), P = []
    for (let i = 0; i < v.length; i += 2) { const q = [v[i], v[i + 1]], u = P.at(-1); if (!q[0] && !q[1]) continue; u && u[0] * q[1] === u[1] * q[0] && u[0] * q[0] + u[1] * q[1] > 0 ? ((u[0] += q[0]), (u[1] += q[1])) : P.push(q) }
    let t = '', c = ''
    for (const [i, j] of P) { const k = !i ? 'v' : !j ? 'h' : 'l', w = k === 'v' ? [j] : k === 'h' ? [i] : [i, j]; t += k === c ? w.map(num).join('') : k + String(w[0]) + w.slice(1).map(num).join(''); c = k }
    return `${ini}${t}z`
  })
}
const limpia = v => (typeof v === 'string' && /^M/.test(v) && !/[A-LN-Z]/.test(v) ? pule(v) : Array.isArray(v) ? v.map(limpia) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, limpia(q)])) : v)

const ts = v => (typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? `[${v.map(ts).join(', ')}]` : typeof v === 'object' ? `{\n${Object.entries(v).map(([k, q]) => `  ${k}: ${ts(q)},\n`).join('')}}` : String(v))
const peso = v => (typeof v === 'string' ? v.length : typeof v === 'object' ? Object.values(v).reduce((a, q) => a + peso(q), 0) : 0)

export { caja, hojas, limpia, n3, nave, nubes, peso, pico, piedra, porMaterial, rayos, sierra, sm, tabla, ts }

if (import.meta.main) {
const ruta = join(ROOT, 'hooks', 'lavanda-relieve.ts'), pide = process.argv.slice(2)
const M = pide.length && existsSync(ruta) ? { ...(await import(pathToFileURL(ruta))) } : {}
for (const [k, f] of Object.entries(PIEZAS)) if (!pide.length || pide.includes(k)) M[k] = limpia(f())
writeFileSync(ruta, `// Generado por tools/lavanda.mjs; no editar a mano.\n${Object.keys(PIEZAS).filter(k => M[k]).map(k => `export const ${k} = ${ts(M[k])}\n`).join('')}`.replaceAll('\n', '\r\n'))
for (const [k, v] of Object.entries(M)) console.log(k.padEnd(10), peso(v), typeof v === 'object' ? Object.entries(v).map(([q, d]) => `${q} ${Array.isArray(d) ? d.map(peso).join('+') : peso(d)}`).join('  ') : '')
}
