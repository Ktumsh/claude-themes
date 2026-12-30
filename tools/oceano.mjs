// node tools/oceano.mjs  Rebuilds hooks/oceano-relieve.ts: the wreck, the sea floor, the reef, the kelp and the clouds of the Ocean,
// modelled in simple 3D, lit from the Moon and traced as flat outlines. Takes about 20 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { compacto } from '../hooks/comun.ts'
import { desenfoque, extiende, fbm, muestra, mulberry, proyecta, relieve, ruido, suave } from './terreno.mjs'

const n3 = v => { const m = Math.hypot(...v); return v.map(q => q / m) }
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const enL = (p, x) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = [p[i - 1], p[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) } return p.at(-1)[1] }
const chat = x => suave((x - 400) / 90) * suave((1170 - x) / 80)
const INC = 0.24
// The Moon is up on the left; its light comes down through the water.
const LUZ = n3([-0.52, 0.72, 0.46])
const [RA, RB, RC] = [ruido(701), ruido(702), ruido(703)]

// ---------- Wreck: a wooden brig lofted from its sections ----------

const [ALFA, TRIM, ESCORA] = [0.56, 0.19, 0.1]
const [LARGO, HONDO, MANGA] = [560, 128, 74]
const PROA = [1226, 822]
// Where the forefoot stands in the ground of oceano.mjs: depth and height.
const APOYO = [330, 57]

const [ca, sa, ct, st, cf, sf, ci, si] = [Math.cos(ALFA), Math.sin(ALFA), Math.cos(TRIM), Math.sin(TRIM), Math.cos(ESCORA), Math.sin(ESCORA), Math.cos(INC), Math.sin(INC)]
const A = [ca * ct, -st, -sa * ct], U0 = [ca * st, ct, -sa * st], L0 = [sa, 0, ca]
const Lz = L0.map((v, i) => v * cf - U0[i] * sf), Up = U0.map((v, i) => v * cf + L0[i] * sf)
const mundo = ([x, y, z]) => [0, 1, 2].map(i => A[i] * x + Up[i] * y + Lz[i] * z)
const enSuelo = p => { const w = mundo(p); return [PROA[0] + w[0], APOYO[0] + w[2], APOYO[1] + w[1]] }
const pantalla = p => { const w = mundo(p); return [PROA[0] + w[0], PROA[1] - w[1] * ci + w[2] * si, w[2] * ci + w[1] * si] }

// ---------- Lines of the hull ----------

const borda = x => HONDO * (1 + 0.34 * lim(1 - x / 210) ** 2 + 0.16 * lim((x - 330) / 230) ** 2)
const roda = h => 58 * (1 - h) ** 2.6 - 40 * h ** 2.1
// Half breadth at height h (0 keel, 1 rail) and distance t aft of the stem.
const media = (x, h) => {
  const t = Math.max(0, x - roda(h)), lleno = 1 - Math.exp(-((t / (150 - 74 * h)) ** 0.92)), popa = 1 - 0.5 * suave((x - 400) / 200) * (1 - h)
  const seccion = (1 - (1 - h) ** 3) ** (0.9 + 0.7 * lim(1 - t / 170)) * (1 - 0.07 * lim((h - 0.72) / 0.28) ** 2)
  return MANGA * Math.min(1, lleno * 1.04) * seccion * popa + 3
}
const casco = (u, h, lado) => { const x0 = roda(h), x = x0 + u * (LARGO - x0); return [x, borda(x) * h, lado * media(x, h)] }

// Standing rigging that is still up, as strokes: stays, shrouds with a few ratlines and loose ends.
function jarcia() {
  const M1 = 96, hc = x => borda(x) * 0.86 + 6, tope = [M1 + 2, hc(M1) + 184, 0], q = p => pantalla(p).slice(0, 2).map(v => Math.round(v * 10) / 10)
  const cabo = (a, b, cae) => { const [p, r] = [q(a), q(b)]; return `M${p}Q${Math.round((p[0] + r[0]) / 2)} ${Math.round((p[1] + r[1]) / 2 + cae)} ${r}` }
  let d = cabo([-120, borda(0) + 31, 0], tope, 11) + cabo([-78, borda(0) + 17, 0], tope, 8) + cabo([M1 - 2, hc(M1) + 312, 0], [318, hc(318) + 80, 0], 34)
  const pie = (x, l) => [x, borda(x) * 0.99, l * (media(x, 1) + 3)]
  for (const l of [1, -1]) {
    const xs = [M1 + 8, M1 + 24, M1 + 42], ps = xs.map(x => pie(x, l))
    ps.forEach((p, i) => { if (!(l === 1 && i === 2)) d += cabo(p, [tope[0], tope[1], l * 18], 1) })
    if (l === 1) for (const k of [0.1, 0.2, 0.31, 0.4, 0.62]) { const en = p => p.map((v, i) => v + ([tope[0], tope[1], 18][i] - v) * k); d += cabo(en(ps[0]), en(ps[1]), 1.5) }
  }
  const [a, b] = [q([M1 - 8, hc(M1) + 150, -92]), q([M1 - 8, hc(M1) + 118, 92])]
  return d + `M${a}l-3 26 4 18M${b}l2 22-4 15 3 12`
}

function barco({ e = 2.5, caja = [1126, 330, 514, 590], sem = 7, suelo = () => -1e9 } = {}) {
  const [X0, Y0, w, h] = caja, W = Math.round(w * e), H = Math.round(h * e)
  const l = { x0: X0, y0: Y0, e, W, H, z: new Float32Array(W * H).fill(-1e9), masa: new Float32Array(W * H), tono: new Float32Array(W * H), mat: new Uint8Array(W * H), verde: new Float32Array(W * H).fill(-1) }
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), [n1, n2, n3b, n4] = [1, 2, 3, 4].map(k => ruido(sem * 10 + k))
  const punto = (p, tono, mat, verde = -1) => {
    const [gx, gz, gh] = enSuelo(p)
    if (gh < suelo(gx, gz) - 1) return
    const [X, Y, Z] = pantalla(p), i = Math.floor((X - X0) * e), j = Math.floor((Y - Y0) * e)
    if (i < 0 || j < 0 || i >= W || j >= H) return
    const c = j * W + i
    if (Z < l.z[c]) return
    l.z[c] = Z; l.masa[c] = 1; l.tono[c] = tono; l.mat[c] = mat; l.verde[c] = verde
  }
  const nMundo = v => [0, 1, 2].map(i => A[i] * v[0] + Up[i] * v[1] + Lz[i] * v[2])
  const lum = v => { const q = n3(nMundo(v)); return q[0] * LUZ[0] + q[1] * LUZ[1] + q[2] * LUZ[2] }

  // Breaches [u, h, ru, rh]: everything inside loses its planks; loose planks go one by one.
  const BRECHAS = [[0.5, 0.52, 0.115, 0.34], [0.205, 0.33, 0.035, 0.12], [0.78, 0.8, 0.16, 0.34]]
  const NT = 15
  const sueltas = Array.from({ length: 16 }, () => [Math.floor(al(3, NT)), al(0.08, 0.92), al(0.02, 0.055)])
  const roto = (u, hh) => {
    const k = Math.floor(hh * NT), jit = 0.05 * n1(k * 3.7, 2.2) + 0.02 * n1(k * 9.1, 7)
    for (const [a, b, ru, rh] of BRECHAS) if (((u - a - jit) / ru) ** 2 + ((((k + 0.5) / NT) - b) / rh) ** 2 < 1 + 0.35 * fbm(n2, u * 60, k * 2.3, 2)) return true
    for (const [q, c, lar] of sueltas) if (k === q && Math.abs(u - c) < lar * (1 + 0.3 * fbm(n2, hh * 160, 3, 1))) return true
    return false
  }
  const verdor = (p, ny) => 0.55 * fbm(n3b, p[0] / 38, p[1] / 22 + p[2] / 60, 4, 0.55) + 0.5 * ny - 0.22
  const NU = Math.round(LARGO * e * 1.7), NH = Math.round(230 * e * 1.7)
  for (const lado of [1, -1]) for (let i = 0; i <= NU; i++) for (let j = 0; j <= NH; j++) {
    const u = i / NU, hh = j / NH, p = casco(u, hh, lado)
    const dentro = roto(u, hh)
    const du = casco(Math.min(1, u + 0.004), hh, lado), du0 = casco(Math.max(0, u - 0.004), hh, lado), dh = casco(u, Math.min(1, hh + 0.012), lado), dh0 = casco(u, Math.max(0, hh - 0.012), lado)
    const a = du.map((v, k) => v - du0[k]), b = dh.map((v, k) => v - dh0[k])
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    if (n[2] * lado < 0) n = n.map(v => -v)
    n = n3(n)
    if (dentro && (lado > 0 || hh > 0.72)) continue
    const f = hh * NT, k = Math.floor(f), fr = f - k, clara = 0.5 + 0.5 * Math.sin(k * 2.4)
    const tabla = Math.floor(u * 6 + 5 * n1(k * 5.3, 1))
    const cinta = (hh > 0.655 && hh < 0.72) || (hh > 0.8 && hh < 0.835) || hh > 0.965
    const q = cinta ? 2.6 : 0, P = [p[0] + n[0] * q, p[1] + n[1] * q, p[2] + n[2] * q]
    // The inner face of the planks shows through the breaches of the near side.
    const cara = lum(n), fuera = nMundo(n)[2] * ci + nMundo(n)[1] * si > -0.02
    if (!fuera) { punto(p, 0.1 + 0.05 * fbm(n2, p[0] / 9, k, 2), 3); continue }
    let t = 0.44 + 0.46 * cara + 0.1 * n1(k * 7.1, tabla * 3.3) + 0.03 * clara * (fr > 0.5 ? 1 : 0) + 0.04 * fbm(n2, p[0] / 40, p[1] / 5, 2) - 0.13 * suave(fbm(n4, p[0] / 14, p[1] / 110, 2) * 2.4) + (cinta ? 0.09 : 0) - 0.18 * suave((0.3 - hh) / 0.3)
    if ((hh > 0.63 && hh <= 0.655) || (hh > 0.78 && hh <= 0.8)) t -= 0.14
    punto(P, t, 1, verdor(p, n[1]))
  }
  // Frames: visible in the breaches and above the broken rail.
  const tubo = (pts, radio, base, mat = 2, verde = 0) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], pa = pantalla(a), pb = pantalla(b), L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), k = Math.max(1, Math.ceil(L * e * 1.3))
      const dx = (pb[0] - pa[0]) / (L || 1), dy = (pb[1] - pa[1]) / (L || 1)
      for (let q = 0; q < k; q++) {
        const u = q / k, R = radio((i + u) / (pts.length - 1)), cx = pa[0] + (pb[0] - pa[0]) * u, cy = pa[1] + (pb[1] - pa[1]) * u, cz = pa[2] + (pb[2] - pa[2]) * u, g = enSuelo(a.map((v, k) => v + (b[k] - v) * u)), tapa = g[2] < suelo(g[0], g[1]) - 1
        for (let s = -R; s <= R; s += 0.6 / e) {
          const X = cx - dy * s, Y = cy + dx * s, c0 = Math.floor((X - X0) * e), c1 = Math.floor((Y - Y0) * e)
          if (c0 < 0 || c1 < 0 || c0 >= W || c1 >= H) continue
          const v = s / R, dz = Math.sqrt(1 - v * v), c = c1 * W + c0, Z = cz + dz * R
          if (tapa) continue
          if (Z < l.z[c]) continue
          const lu = -dy * v * LUZ[0] - dx * v * LUZ[1] + dz * LUZ[2]
          l.z[c] = Z; l.masa[c] = 1; l.mat[c] = mat; l.tono[c] = base + 0.42 * lu + 0.07 * fbm(n2, X / 3, Y / 19, 2); l.verde[c] = verde ? verde + 0.6 * fbm(n3b, X / 16, Y / 12, 3) : -1
        }
      }
    }
  }
  l.tubo = tubo
  // Seams between planks, as strokes that stop at the breaches and at the sand.
  l.costuras = ''
  for (let k = 2; k < NT; k++) {
    let tr = []
    const cierra = () => { if (tr.length > 3) { const L = tr.filter((_, i) => i % 5 === 0 || i === tr.length - 1); l.costuras += 'M' + L.map(q => q.map(Math.round).join(' ')).join('L') } tr = [] }
    for (let i = 1; i <= 78; i++) {
      const u = i / 80, p = casco(u, k / NT, 1), g = enSuelo(p), q = pantalla(p)
      if (q[0] > 1604 || roto(u, (k - 0.5) / NT) || roto(u, (k + 0.5) / NT) || g[2] < suelo(g[0], g[1]) + 1) { cierra(); continue }
      tr.push([q[0] * 2, q[1] * 2])
    }
    cierra()
  }
  for (let x = 74; x < LARGO; x += 21) for (const lado of [1, -1]) {
    const roe = x > 380 ? 1.04 - 0.1 * r() - 0.2 * suave((x - 420) / 90) * r() : 0.97
    const pts = Array.from({ length: 15 }, (_, i) => { const hh = 0.04 + (roe - 0.04) * (i / 14), xx = x + al(-0.6, 0.6); return [xx, borda(xx) * hh, lado * (media(xx, hh) - 4.5)] })
    const yp = enSuelo(pts[7]); if (yp[2] < -60) continue
    tubo(pts, () => 3.6, lado > 0 ? 0.34 : 0.13)
  }
  // Deck: planks along the ship, a hatch, broken aft.
  const hc = x => borda(x) * 0.86 + 3
  for (let x = -6; x < LARGO; x += 0.5) for (let z = -MANGA; z <= MANGA; z += 0.5) {
    const m = media(x, 0.86) - 3
    if (Math.abs(z) > m || x < roda(0.86)) continue
    const escotilla = x > 150 && x < 205 && Math.abs(z) < 21, marco = x > 144 && x < 211 && Math.abs(z) < 27
    const hueco = x > 262 + 26 * fbm(n1, z / 9, 4, 2) && x < 372 + 30 * fbm(n1, z / 8, 9, 2) && z > -30
    if (hueco) continue
    const y = hc(x) + 3.5 * (1 - (z / m) ** 2) + (marco && !escotilla ? 6 : 0), k = Math.floor(z / 7), fr = z / 7 - k
    const t = escotilla ? 0.05 : 0.5 + 0.34 * lum([0, 1, 0]) + 0.07 * n1(k * 4.4, Math.floor(x / 70)) * 2 - (fr < 0.13 ? 0.16 : 0) - 0.25 * suave((z - m + 16) / 16) + 0.06 * fbm(n2, x / 24, z / 3, 2)
    punto([x, y, z], t, 1, verdor([x, y, z], 0.55))
  }
  // Rail cap
  for (const lado of [1, -1]) { const pts = []; for (let x = -28; x < 390; x += 8) pts.push([x, borda(x) + 2, lado * media(x, 1)]); tubo(pts, () => 3.4, 0.5, 1, 0.12) }
  // Stem, cutwater and keel
  tubo(Array.from({ length: 20 }, (_, i) => { const hh = i / 19; return [roda(hh) - 3 - 12 * hh ** 4, borda(0) * hh * 1.02, 0] }), t => 4.5 + 2 * t, 0.42, 1, 0.05)
  // Masts and spars
  const pc = x => hc(x) + 3
  tubo([[-36, borda(0) * 0.99, 0], [-126, borda(0) + 33, 0]], t => 6.4 - 3.4 * t, 0.42, 1, -0.05)
  const M1 = 96
  tubo([[M1, pc(M1) - 4, 0], [M1 + 6, pc(M1) + 214, 0]], t => 8.6 - 2.2 * t, 0.42, 1, -0.16)
  tubo([[M1 - 6, pc(M1) + 176, 0], [M1 - 2, pc(M1) + 322, -2]], t => 5.2 - 1.6 * t, 0.42, 1, -0.2)
  const M2 = 318
  tubo([[M2, pc(M2) - 60, 0], [M2 + 4, pc(M2) + 84, 0]], t => 8.8 - 0.6 * t, 0.4, 1, -0.05)
  // Fighting top
  for (let x = -20; x <= 20; x += 0.4) for (let z = -24; z <= 24; z += 0.4) { const y = pc(M1) + 186, k = Math.floor(z / 6); punto([M1 + 4 + x, y, z], 0.68 - (z / 6 - k < 0.16 ? 0.16 : 0), 1); if (z > 23.2 || x < -19.2) for (let q = 0; q < 5; q += 0.4) punto([M1 + 4 + x, y - q, z], 0.34, 1) }
  // Fore yard, hanging askew
  l.verga = [[M1 - 8, pc(M1) + 150, -92], [M1 - 8, pc(M1) + 118, 92]]
  tubo([l.verga[0], [M1 - 8, pc(M1) + 134, 0], l.verga[1]], t => 2 + 3 * Math.sin(Math.PI * t), 0.42, 1, -0.1)
  // What is left of the fore course: folds, a ragged foot and holes.
  const vy = z => pc(M1) + 134 - (16 * z) / 92
  for (let s = -0.86; s < 0.62; s += 0.004) {
    const z = 92 * s, largo = 104 * lim(0.62 + 0.75 * fbm(n4, s * 3.4, 3, 3, 0.6) + 0.3 * s * s, 0.12, 1.1)
    for (let t = 0; t < largo; t += 0.3) {
      const u = t / largo, hueco = fbm(n1, s * 6 + 4, t / 30, 3, 0.55) - 0.32 * u
      if (hueco < -0.36 && t > 10) continue
      const pl = Math.sin(s * 34 + 1.6 * fbm(n2, s * 4, t / 60, 2)), dp = Math.cos(s * 34 + 1.6 * fbm(n2, s * 4, t / 60, 2))
      punto([M1 - 14 - 13 * Math.sin(Math.PI * Math.min(1, u * 0.8)) + 2.2 * pl, vy(z) - t, z + 3 * u * s], 0.56 - 0.24 * dp - 0.12 * u, 4)
    }
  }
  // Fallen main topmast across the rail
  tubo([[M2 + 60, hc(300) + 20, -30], [M2 - 96, hc(200) - 24, 104]], t => 6 - 2 * t, 0.42, 1, 0.12)
  l.M1 = M1; l.pc = pc; l.borda = borda; l.media = media
  return l
}

// ---------- Painted objects ----------

function lona(x0, y0, w, h, e) {
  const W = Math.round(w * e), H = Math.round(h * e), l = { x0, y0, e, W, H, z: new Float32Array(W * H).fill(-1e9), masa: new Float32Array(W * H), tono: new Float32Array(W * H), mat: new Uint8Array(W * H) }
  l.pon = (X, Y, Z, t, m) => { const i = Math.floor((X - x0) * e), j = Math.floor((Y - y0) * e); if (i < 0 || j < 0 || i >= W || j >= H) return; const c = j * W + i; if (Z < l.z[c]) return; l.z[c] = Z; l.masa[c] = 1; l.tono[c] = t; l.mat[c] = m }
  // Lit rod between two points [x, y, z].
  l.vara = (a, b, R, base, m, veta = 0, sem = 1) => {
    const n = ruido(sem), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, N = Math.ceil(L * e * 1.5)
    for (let i = 0; i <= N; i++) { const u = i / N, r = typeof R === 'function' ? R(u) : R; for (let s = -r; s <= r; s += 0.55 / e) { const v = s / r, dz = Math.sqrt(1 - v * v), lu = -dy * v * LUZ[0] - dx * v * LUZ[1] + dz * LUZ[2]; l.pon(a[0] + (b[0] - a[0]) * u - dy * s, a[1] + (b[1] - a[1]) * u + dx * s, a[2] + (b[2] - a[2]) * u + dz * r, base + 0.42 * lu + veta * fbm(n, s * 1.3, u * L / 26, 3), m) } }
  }
  l.bola = (cx, cy, cz, rx, ry, base, m) => { for (let y = -ry; y <= ry; y += 0.5 / e) for (let x = -rx; x <= rx; x += 0.5 / e) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d > 1) continue; const dz = Math.sqrt(1 - d); l.pon(cx + x, cy + y, cz + dz * Math.min(rx, ry), base + 0.42 * ((x / rx) * LUZ[0] - (y / ry) * LUZ[1] + dz * LUZ[2]), m) } }
  return l
}

// ---------- Boat ----------

// Clinker-built boat seen almost from the side: [x, height, half breadth]. 1 wood, 2 upper strake, 3 bottom paint, 4 inside.
const ESL = 62
const regala = x => 15 + 10 * lim((-x + 6) / 68) ** 2.2 + 3.5 * lim((x - 10) / 52) ** 2
const quilla = x => -6.5 + 10 * lim((-x - 38) / 24) ** 2 * 1.6 + 2 * lim((x - 40) / 22) ** 2
const manga = x => 17 * (x < 0 ? (1 - lim(-x / ESL) ** 2.5) ** 0.72 : 1 - 0.34 * (x / ESL) ** 2)
function lancha(delante, { e = 8, sem = 21 } = {}) {
  const l = lona(-78, -78, 156, 92, e), n = ruido(sem), n2 = ruido(sem + 1), inc = 0.3, [c, s] = [Math.cos(inc), Math.sin(inc)], NT = 6
  const pt = (x, y, z) => [x + 0.16 * z, -y * c + z * s, z * c + y * s]
  const pinta = (x, h, lado, dentro) => {
    const Y0 = quilla(x), Y = Y0 + (regala(x) - Y0) * h, sec = Math.pow(1 - (1 - h) ** 2.6, 0.8), k = Math.min(NT - 1, Math.floor(h * NT)), f = h * NT - k
    // Each strake overlaps the one below it.
    const z = lado * (manga(x) * sec + 0.9 * (1 - f) * (dentro ? 0 : 1)), dz = manga(x + 1) - manga(x - 1)
    const nn = n3([-dz * 0.5 * sec, -0.55 * (1 - h) + 0.12, lado]), lu = nn[0] * LUZ[0] + nn[1] * c * LUZ[1] + nn[2] * LUZ[2]
    const veta = 0.05 * fbm(n, x / 9 + k * 3, h * 26, 3), [X, Yp, Z] = pt(x, Y, z)
    if (dentro) l.pon(X, Yp, Z, 0.3 + 0.16 * h + veta + (Math.abs((((x + 60) % 11) + 11) % 11 - 5.5) < 0.9 ? 0.16 : 0), 4)
    else l.pon(X, Yp, Z, 0.5 + 0.36 * lu + veta - 0.26 * (f > 0.86 ? 1 : 0) - 0.12 * f + 0.03 * n2(k * 3.3, x / 30), k >= NT - 1 ? 2 : Y < 1.5 + 0.8 * n2(x / 9, 4) ? 3 : 1)
  }
  for (let x = -ESL + 0.5; x <= ESL; x += 0.55 / e) for (let h = 0; h <= 1; h += 0.004) if (delante) pinta(x, h, 1, false); else pinta(x, h, -1, true)
  if (delante) for (let z = -1; z <= 1; z += 0.03) for (let h = 0; h <= 1; h += 0.02) { const Y0 = quilla(ESL), sec = Math.pow(1 - (1 - h) ** 2.6, 0.8), [X, Y, Z] = pt(ESL, Y0 + (regala(ESL) - Y0) * h, z * manga(ESL) * sec); l.pon(X, Y, Z + 0.4, 0.28, 1) }
  // Gunwales, stem and thwarts
  for (const lado of [delante ? 1 : -1]) for (let x = -ESL; x < ESL; x += 2) l.vara(pt(x, regala(x) + 0.6, lado * manga(x)), pt(x + 2, regala(x + 2) + 0.6, lado * manga(x + 2)), 1.25, lado > 0 ? 0.56 : 0.44, 1)
  if (delante) {
    l.vara(pt(-ESL - 1.5, regala(-ESL) + 3.4, 0), pt(-ESL + 7, 0, 0), 1.8, 0.42, 1)
    l.vara(pt(-ESL + 7, 0, 0), pt(-ESL + 22, -5.8, 0), 1.6, 0.34, 3)
    // A rope fender and the cork floats of the net, hung over the side.
    for (let k = 0; k < 7; k++) { const x = 27 + k * 4.6; l.bola(x, -10.4 + 1.5 * Math.sin(k * 1.1) - 0.1 * k, 24, 2.5, 2.1, 0.5, 5) }
    l.vara([-21, -13, 24], [-21, -7, 24], 0.6, 0.5, 6); l.bola(-21, -3.6, 24, 2.7, 4.2, 0.5, 6)
    return l
  }
  // Bow post for the lantern, bucket and coiled rope.
  l.vara([-46, -8, 2], [-45, -66, 2], u => 1.7 - 0.5 * u, 0.42, 1, 0.12, sem)
  for (let y = -25; y <= -8; y += 0.05) for (let u = -1; u <= 1; u += 0.02) { const R = 6.4 + (-8 - y) * 0.09, dz = Math.sqrt(1 - u * u), aro = Math.abs(y + 21.5) < 0.7 || Math.abs(y + 12) < 0.7; l.pon(-34 + u * R, y + 1.2 * dz, 6 + dz * R, 0.5 + 0.42 * (u * LUZ[0] + dz * LUZ[2]) + (aro ? 0.12 : 0), 7) }
  for (let a = 0; a < 6.283; a += 0.01) for (let q = 0; q <= 1; q += 0.02) l.pon(-34 + Math.cos(a) * 7.7 * q, -25 + Math.sin(a) * 1.7 * q, 4 + 3 * Math.sin(a), q > 0.86 ? 0.72 : 0.06, 7)
  return l
}

// ---------- Gauges ----------

// Two bronze gauges bolted to a timber of the wreck. 1 wood, 2 bronze, 4 starfish, 5 barnacles.
const ESFERAS = [[64, 66], [194, 66]]
function tablero({ e = 4, sem = 33 } = {}) {
  const l = lona(-26, -10, 312, 268, e), [n, n2, n4] = [ruido(sem), ruido(sem + 1), ruido(sem + 2)]
  l.patina = new Float32Array(l.W * l.H).fill(-1)
  // Posts that go on under the sand.
  for (const [x, dx, arriba] of [[24, 5, 8], [236, -4, 18]]) l.vara([x, arriba, -14], [x + dx, 256, -14], u => 12.5 + 2 * u + 1.4 * n(u * 9, x), 0.42, 1, 0.3, sem + x)
  // Planks with broken ends
  for (const [y0, y1, xa, xb, z] of [[42, 78, -14, 272, -6], [133, 166, -10, 268, -5]]) for (let y = y0; y <= y1; y += 0.4 / e) {
    const ra = xa + 9 * fbm(n2, y / 3.4, y0, 3), rb = xb + 11 * fbm(n2, y / 3, y0 + 9, 3), v = (y - y0) / (y1 - y0)
    for (let x = ra; x <= rb; x += 0.5 / e) l.pon(x, y, z, 0.47 + 0.18 * suave((0.16 - v) / 0.16) - 0.26 * suave((v - 0.86) / 0.14) + 0.2 * fbm(n, x / 46, y / 3.4, 3) - 0.2 * Math.max(0, 1 - Math.abs(fbm(n4, x / 60, y / 7, 2)) * 14), 1)
  }
  for (const [cx, cy] of ESFERAS) {
    // Bezel: outer flange with bolts, then a rounded ring.
    for (let R = 49.6; R <= 64; R += 0.4 / e) for (let a = 0; a < 6.2832; a += 0.45 / e / R) {
      const [co, si] = [Math.cos(a), Math.sin(a)], brida = R > 59, u = brida ? 0 : (R - 54.3) / 4.7, dz = brida ? 1 : Math.sqrt(Math.max(0, 1 - u * u)), X = cx + co * R, Y = cy + si * R
      const nx = brida ? 0.35 * suave((R - 62.4) / 1.6) : u, lu = nx * co * LUZ[0] - nx * si * LUZ[1] + dz * LUZ[2]
      l.pon(X, Y, (brida ? 0 : 3) + dz * 5, 0.5 + 0.52 * lu - (brida ? 0.12 : 0) + 0.03 * fbm(n, X / 16, Y / 16, 2), 2)
    }
    // Name plate, with a bevel and two screws
    for (let y = -11; y <= 11; y += 0.4 / e) for (let x = -47; x <= 47; x += 0.4 / e) { const b = Math.min(47 - Math.abs(x), 11 - Math.abs(y)), esquina = 47 - Math.abs(x) + 11 - Math.abs(y); if (esquina < 3) continue; const bi = b < 1.3; l.pon(cx + x, 149 + y, 4, 0.55 + (bi ? (y < -9.6 || x < -45.6 ? 0.24 : -0.26) : 0) + 0.02 * (y / 11), 2) }
    for (const x of [-41.5, 41.5]) l.bola(cx + x, 149, 5, 1.9, 1.9, 0.5, 2)
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; l.bola(cx + Math.cos(a) * 61, cy + Math.sin(a) * 61, 6, 2.3, 2.3, 0.55, 2) }
  }
  for (let j = 0; j < l.H; j++) for (let i = 0; i < l.W; i++) { const c = j * l.W + i; if (l.mat[c] === 2) { const X = i / e - 26, Y0 = j / e - 10, Y = Y0 > 134 ? 90 : Y0, [cx, cy] = X < 129 ? ESFERAS[0] : ESFERAS[1]; const placa = Y0 > 134, borde = placa ? Math.min(47 - Math.abs(X - cx), 11 - Math.abs(Y0 - 149)) : 0; l.patina[c] = 0.75 * fbm(n2, X / 15, Y0 / 12, 4, 0.6) + (placa ? 0.12 - 0.12 * borde : 0.34 * ((Y - cy) / 64) - 0.18 * ((cx - X) / 64) - 0.14) } }
  // Starfish and barnacles
  const estrella = (cx, cy, R, giro) => { for (let y = -R; y <= R; y += 0.4 / e) for (let x = -R; x <= R; x += 0.4 / e) { const a = Math.atan2(y, x) + giro, d = Math.hypot(x, y), p = Math.abs(((((a / 6.2832) * 5) % 1) + 1) % 1 - 0.5) * 2, b = R * (0.3 + 0.7 * p ** 2.6); if (d > b) continue; const q = d / b, lomo = p ** 5; l.pon(cx + x, cy + y, 14 + 3 * (1 - q), 0.5 + 0.2 * (1 - q) + 0.12 * lomo - 0.2 * (y / R) - 0.12 * (x / R) + 0.08 * n(x * 1.3, y * 1.3), 4) } }
  estrella(262, 138, 17, 0.5)
  for (const [x, y, R] of [[-4, 74, 5.2], [5, 80, 4], [-10, 81, 3.4], [128, 136, 4.6], [135, 141, 3.2], [-3, 162, 4.4], [6, 166, 3.4]]) { for (let a = 0; a < 6.2832; a += 0.05) for (let q = 0; q <= 1; q += 0.05) l.pon(x + Math.cos(a) * R * q, y + Math.sin(a) * R * q * 0.85, 12 - q, q < 0.36 ? 0.1 : 0.56 - 0.24 * Math.sin(a) * q - 0.2 * Math.cos(a) * q + 0.1 * Math.sin(a * 9), 5) }
  return l
}

// ---------- Animals ----------

const cr = (p, t) => { const n = p.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, g = k => p[lim(k, 0, n)]; return p[0].map((_, d) => { const [a, b, c, e] = [g(i - 1)[d], g(i)[d], g(i + 1)[d], g(i + 2)[d]]; return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - e + u * (3 * (b - c) + e - a))) }) }
// Body along a spine of [x, y, radius], darker on the back. 1 body, 2 belly; fins are closed curves [points, base tone, depth].
function animal(caja, lomo, aletas, { e = 4, vientre = 0.3, claro = 0.2 } = {}) {
  const l = lona(...caja, e), n = ruido(5), N = 2600
  for (let i = 0; i <= N; i++) {
    const t = i / N, [x, y, r] = cr(lomo, t), [x2, y2] = cr(lomo, Math.min(1, t + 0.004)), m = Math.hypot(x2 - x, y2 - y) || 1, [nx, ny] = i === N ? [0, 1] : [-(y2 - y) / m, (x2 - x) / m], s = ny < 0 ? -1 : 1
    for (let v = -1; v <= 1; v += 0.5 / (e * Math.max(1, r))) { const dz = Math.sqrt(1 - v * v), abajo = v > vientre + 0.12 * Math.sin(t * 5); l.pon(x + nx * s * v * r, y + ny * s * v * r, dz * r, 0.42 + 0.4 * (-v * LUZ[1] + dz * LUZ[2]) + 0.05 * n(x / 9, y / 4) + (abajo ? claro : 0), abajo ? 2 : 1) }
  }
  for (const [pts, base, z, m = 1] of aletas) {
    const P = Array.from({ length: 80 }, (_, i) => cr([...pts, pts[0]], i / 80)), ys = P.map(p => p[1]), xs = P.map(p => p[0]), [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    for (let y = c; y <= d; y += 0.5 / e) for (let x = a; x <= b; x += 0.5 / e) { let en = false; for (let i = 0, j = 79; i < 80; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) en = !en; if (en) l.pon(x, y, z, base - 0.16 * ((y - c) / (d - c) - 0.5) - 0.16 * ((x - a) / (b - a) - 0.5) + 0.05 * n(x / 7, y / 7), m) }
  }
  return l
}
const delfin = () => animal([-90, -46, 180, 84], [[78, 4, 1.6], [66, 2.5, 3.4], [58, 0, 6], [50, -2, 10.5], [32, -4, 15], [8, -4, 17], [-18, -1, 13.5], [-42, 5, 7.5], [-62, 11, 3.4], [-70, 14, 2.6]], [
  [[[14, -18], [2, -34], [-12, -40], [-6, -28], [-10, -14]], 0.52, -1], [[[26, 8], [16, 22], [2, 31], [4, 20], [12, 8]], 0.42, 14],
  [[[-66, 12], [-78, 2], [-86, -4], [-80, 10], [-80, 20], [-84, 32], [-74, 24], [-64, 16]], 0.52, 1],
])
const tiburon = () => animal([-112, -64, 224, 104], [[-100, 2, 2], [-92, 1, 6], [-76, 0, 11.5], [-50, -1, 16.5], [-16, -2, 18.5], [20, 0, 15], [52, 3, 9], [76, 4, 4.6], [90, 3, 3]], [
  [[[-26, -16], [-8, -36], [10, -54], [12, -36], [22, -13]], 0.46, -1], [[[-44, 8], [-26, 26], [-4, 36], [-10, 22], [-22, 8]], 0.36, 17], [[[44, -5], [52, -13], [62, -15], [60, -8], [58, -3]], 0.42, -1],
  [[[84, 4], [96, -18], [110, -34], [106, -14], [100, 0], [104, 14], [106, 24], [94, 14], [84, 8]], 0.44, 1],
], { vientre: 0.36, claro: 0.24 })
// Seen from behind as it dives: the flukes come up, water running off them.
const cola = () => animal([-62, -56, 124, 96], [[0, 40, 11], [0, 20, 9], [0, 2, 6.5], [0, -14, 5], [0, -24, 4]], [
  [[[-3, -18], [-12, -26], [-28, -32], [-46, -34], [-59, -31], [-59, -31], [-51, -42], [-37, -49], [-20, -49], [-7, -44], [0, -37], [7, -44], [20, -49], [37, -49], [51, -42], [59, -31], [59, -31], [46, -34], [28, -32], [12, -26], [3, -18]], 0.56, 6],
], { vientre: 2 })

// ---------- Rock ----------

// Blocks [x, z, radius, height, lean]: steep sides, broken tops, one dominant and the rest smaller.
const bloques = (B, k = 1.7) => (x, z) => {
  let v = -90
  for (const [cx, cz, r, h, in_ = 0] of B) {
    const an = Math.atan2(z - cz, x - cx), rr = r * (0.75 + 0.45 * fbm(RA, Math.cos(an) * 1.5 + cx, Math.sin(an) * 1.5 + cz, 2)), d = Math.hypot(x - cx - in_ * h, (z - cz) * 1.1) - rr
    v = Math.max(v, h * (1 + 0.16 * fbm(RB, x / (r * 0.6), z / (r * 0.6), 2)) - k * 7 * Math.log(1 + Math.exp(d / 7)))
  }
  return v
}
// Heightfield seen from the front and cut into tones. `arena(x, z)` is the sand that buries the feet of the rock.
function roquerio(cfg) {
  const { sem, vista, arena } = cfg, L = n3(cfg.luz ?? LUZ), [nb, nv, nd, ne] = [11, 12, 13, 14].map(k => ruido(sem + k))
  const t = relieve({ X0: cfg.X0, X1: cfg.X1, D: cfg.D, cel: cfg.cel ?? 1.5, sem, amp: cfg.amp ?? 12, esc: cfg.esc ?? 44, pasos: cfg.pasos ?? 9, K: 0.16, talud: 5, m: 0.5, dif: 0.02, A0: 1.5, arr: 12, piso: -90, forma: cfg.forma,
    fijo: (x, z, h) => {
      const g = cfg.capa ?? 26, buz = (cfg.buza ?? 0.16) * x + 9 * fbm(nb, x / 70, z / 70, 2), u = (h + buz) / g, k = Math.floor(u), esc = (k + suave((u - k - 0.5) / 0.42)) * g - buz
      let v = h + (esc - h) * (cfg.repisa ?? 0.6)
      v -= (cfg.grieta ?? 9) * Math.max(0, 1 - Math.abs(fbm(nv, x / 24 + 0.02 * z, z / 50, 3, 0.55)) * 9)
      return v + 2.6 * fbm(nd, x / 13, z / 13, 4, 0.6) + 4 * (0.4 - Math.abs(fbm(ne, x / 28, z / 28, 2)) * 2)
    } })
  const { W, N, h, cel, X0 } = t, roca = new Float32Array(W * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) { const c = j * W + i, a = arena ? arena(X0 + i * cel, j * cel) : -1e9; roca[c] = h[c] - a; h[c] = Math.max(h[c], a) }
  const p = proyecta(t, vista), H = p.H, hs = desenfoque(h, W, N, 1), masa = desenfoque(h, W, N, 5), ancho = desenfoque(h, W, N, 9)
  const der = (f, i, j) => [(f[j * W + Math.min(W - 1, i + 1)] - f[j * W + Math.max(0, i - 1)]) / (2 * cel), (f[Math.min(N - 1, j + 1) * W + i] - f[Math.max(0, j - 1) * W + i]) / (2 * cel)]
  const lum = (f, i, j) => { const [gx, gz] = der(f, i, j); return (-gx * L[0] + L[1] - gz * L[2]) / Math.hypot(gx, gz, 1) }
  const luz = new Float32Array(W * N), llano = new Float32Array(W * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) { const c = j * W + i; luz[c] = 0.55 * lum(hs, i, j) + 0.45 * lum(masa, i, j) - 0.013 * lim(ancho[c] - hs[c], -10, 14); const [gx, gz] = der(hs, i, j); llano[c] = 1 / Math.hypot(gx, gz, 1) }
  const nuevo = v => new Float32Array(W * H).fill(v), tono = nuevo(NaN), mr = nuevo(-20), alga = nuevo(-1), zs = nuevo(-1)
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const z = p.zi[q * W + i]; if (z < 0) continue
    const m = f => muestra(f, W, N, i, z), c = q * W + i, x = X0 + i * cel, y = vista.Y0 + q * vista.paso
    zs[c] = z * cel; mr[c] = m(roca); tono[c] = m(luz)
    alga[c] = 1.5 * (m(llano) - 0.62) + 0.7 * fbm(RC, x / 20, y / 12, 4, 0.6) - 0.05
  }
  return { ...t, ...p, H, tono, mr, alga, zs, vista, cel, X0 }
}
const op = (o, a, tol) => ({ X0: o.X0, Y0: o.vista.Y0, paso: o.vista.paso, esc: o.escT ?? 1, tol: ([x]) => tol * (1 + 0.8 * chat(x)), areaMin: ([x]) => a * (1 + 2 * chat(x)) })
// Tones of the rock only: outside of it the field is pushed to the neutral side.
function tonosRoca(o, { cortes = [0.16, 0.44, 0.72, 0.92], area = 26, tol = 1, alga: ca = 0.1 } = {}) {
  const { W, H } = o, dentro = o.mr.map(v => (v > 0.6 ? 1 : 0)), v = []
  for (let c = 0; c < W * H; c++) if (dentro[c]) v.push(o.tono[c])
  v.sort((a, b) => a - b); const cu = k => v[Math.floor(v.length * k)], T = tres(extiende(o.tono, W, H), W, H)
  const en = (f, fuera) => f.map((x, c) => (dentro[c] ? x : fuera)), z = (f, n, s, a, tt) => aTrazo(contornos(f, W, H, n, s), op(o, a, tt))
  return { masa: z(tres(o.mr.map(x => lim(x, -3, 3)), W, H), 0.4, -1, area, tol * 0.8), hondo: z(en(T, 9), cu(cortes[0]), 1, area, tol), sombra: z(en(T, 9), cu(cortes[1]), 1, area, tol), luz: z(en(T, -9), cu(cortes[2]), -1, area, tol), filo: z(en(T, -9), cu(cortes[3]), -1, area * 1.2, tol * 1.2), alga: z(tres(en(o.alga, -1), W, H), ca, -1, area * 1.6, tol * 1.2) }
}

// ---------- Sea floor ----------

const VISTA = { Yb: 800, inc: INC, zc: 0, paso: 1.5 }
// Sand: long dunes and a berm where the hull ploughed in.
const berma = (x, z) => {
  const t = lim(((x - 1226) * 0.84 + (330 - z) * 0.54) / 560), dx = x - (1226 + 465 * t), dz = z - (330 - 298 * t), lejos = Math.hypot(dx, dz)
  return [83 - 106 * t + 9 * fbm(RC, x / 46, z / 40, 3), Math.exp(-((Math.max(0, lejos - 62) / 74) ** 2)) * suave((t + 0.02) / 0.1)]
}
const arena = (x, z) => {
  const d = 6 * fbm(RB, x / 230, z / 150, 3) + 3 * fbm(RC, x / 80, z / 60, 2), [alto, k] = berma(x, z)
  return d + (alto - d) * k
}
const PIEDRAS = [
  [1262, 350, 44, 66], [1202, 366, 30, 38], [1330, 408, 34, 58], [1166, 318, 16, 18], [1388, 442, 17, 18], [1244, 430, 14, 13],
  [40, 250, 60, 96], [122, 214, 40, 66], [-10, 330, 46, 60], [186, 262, 30, 38], [96, 330, 26, 28], [250, 232, 20, 22], [318, 276, 13, 13], [212, 330, 13, 12],
  [566, 196, 20, 18], [604, 214, 11, 9], [880, 262, 24, 20], [842, 280, 10, 8], [1050, 214, 15, 13],
  [1560, 560, 60, 66], [1628, 520, 50, 92], [1492, 590, 26, 26], [1440, 548, 12, 11],
]
const SUELO = { sem: 31, X0: -40, X1: 1640, D: 780, cel: 2, vista: { ...VISTA, Y0: 690, Y1: 990, paso: 2 }, forma: bloques(PIEDRAS, 2), arena, amp: 9, esc: 34, capa: 17, repisa: 0.6, grieta: 6, pasos: 8 }
const PENON = { sem: 52, X0: 1330, X1: 1660, D: 260, vista: { ...VISTA, Yb: 760, Y0: 480, Y1: 850 }, forma: bloques([[1610, 110, 60, 246, -0.05], [1530, 130, 42, 150, 0.05], [1660, 90, 60, 290], [1470, 150, 34, 78], [1420, 170, 24, 40], [1580, 190, 40, 96]], 2.4), amp: 15, capa: 32, buza: -0.2, repisa: 0.75 }
const COSTA = { sem: 77, X0: -40, X1: 640, D: 240, cel: 2, vista: { ...VISTA, Yb: -40, Y0: -140, Y1: 30, paso: 2 }, forma: (x, z) => enL([[-40, 44], [40, 60], [110, 52], [190, 74], [250, 60], [330, 36], [430, 22], [540, 6], [610, -30]], x) * (1.05 - Math.abs(z - 90) / 130) + 8 * fbm(RA, x / 60, z / 40, 3), amp: 12, esc: 90, capa: 40, repisa: 0, grieta: 0, pasos: 6 }
const LEJOS = { sem: 63, X0: -40, X1: 1640, D: 200, cel: 2.5, vista: { ...VISTA, Yb: 776, Y0: 640, Y1: 830, paso: 2.5 }, forma: bloques([[60, 80, 70, 58], [190, 90, 60, 30], [318, 70, 74, 70], [410, 90, 50, 44], [520, 100, 70, 20], [690, 80, 70, 34], [790, 96, 50, 18], [930, 90, 70, 26], [1064, 70, 64, 62], [1140, 80, 60, 42], [1260, 90, 70, 34], [1400, 90, 80, 56]], 0.9), amp: 14, esc: 60, pasos: 8 }

// Ripples left by the swell: broken crests, longer and wider towards the front, and the hollows behind them.
function sueloArena(o) {
  const { W, H, X0, cel } = o, cr = new Float32Array(W * H).fill(-1), va = cr.slice(), n = ruido(90), n2 = ruido(91), n3b = ruido(92)
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const c = q * W + i, z = o.zs[c]; if (z < 0 || o.mr[c] > -1) continue
    const x = X0 + i * cel, e = 0.5 + z / 520, w = z + 26 * fbm(n, x / 210, z / 130, 3) + 0.06 * x
    const onda = Math.sin(w / (8.4 * e)), roto = 1.5 * fbm(n2, x / (110 * e), z / (22 * e), 3) + 0.5 * fbm(n3b, x / 420, z / 200, 2), quita = 2 * berma(x, z)[1] + 0.75 * suave((70 - z) / 60) + 0.55 * Math.exp(-(((x - 800) / 400) ** 2))
    cr[c] = onda + roto - quita; va[c] = -onda + roto - quita
  }
  const z = (f, k, a, tol) => aTrazo(contornos(tres(f, W, H), W, H, k, -1), { ...op(o, a, tol), curva: true })
  return { cresta: z(cr, 0.72, 90, 1.7), valle: z(va, 0.84, 90, 1.7) }
}

// ---------- Kelp ----------

// Giant kelp: stipes that lean with the current and spread under the surface, with ruffled blades on small floats.
function sargazo({ sem, alto, tallos, e = 2, paso = 15, hoja = 46, deriva = 0.12, copa = 90, caja, tallo = 1.7, ancha = 1 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), [x0, y0, w, h] = caja, W = Math.round(w * e), H = Math.round(h * e), nn = ruido(sem + 1)
  const l = { W, H, z: new Float32Array(W * H).fill(-1e9), masa: new Float32Array(W * H), tono: new Float32Array(W * H) }
  const pon = (X, Y, Z, t) => { const i = Math.floor((X - x0) * e), j = Math.floor((Y - y0) * e); if (i < 0 || j < 0 || i >= W || j >= H) return; const c = j * W + i; if (Z < l.z[c]) return; l.z[c] = Z; l.masa[c] = 1; l.tono[c] = t }
  for (const [bx, alt, zz, fase, kh = 1] of tallos) {
    const A = alto * alt, N = 90, eje = []
    // Runs up, then turns along the surface: the tip keeps its length.
    let [x, y] = [bx, 0]
    for (let i = 0; i <= N; i++) { const t = i / N, sube = 1 - suave((y / alto - (0.955 - 0.03 * zz / 10)) / 0.045), g = deriva * (0.4 + 1.3 * t) + 0.16 * Math.sin(t * 7 + fase) + 0.05 * Math.sin(t * 17 + fase * 2); eje.push([x, -y, zz + 5 * Math.sin(t * 9 + fase)]); const pasoY = ((A + copa * (alt > 0.95 ? 1 : 0)) / N); y += pasoY * sube; x += pasoY * (sube * g + (1 - sube) * 0.95) }
    for (let i = 0; i < N; i++) { const [a, b] = [eje[i], eje[i + 1]]; for (let k = 0; k < 24; k++) { const u = k / 24; for (let s = -1; s <= 1; s += 0.25) pon(a[0] + (b[0] - a[0]) * u + s * tallo, a[1] + (b[1] - a[1]) * u + (1 - Math.abs(b[1] - a[1]) / 9) * s * tallo, a[2], 0.34 - 0.12 * s) } }
    let lado = 1
    for (let d = 14; d < N * 7; d += al(0.75, 1.25) * paso) {
      const f = d / (N * 7), i = Math.min(N - 1, Math.floor(f * N)), p = eje[i], q = eje[i + 1], tx = q[0] - p[0], ty = q[1] - p[1], m = Math.hypot(tx, ty)
      lado = r() < 0.18 ? lado : -lado
      const L = kh * hoja * al(0.72, 1.2) * (0.72 + 0.34 * Math.sin(Math.PI * Math.min(1, f * 1.12))), b = ancha * L * al(0.095, 0.13), z = p[2] + lado * 6 + al(-3, 3)
      // Leaves the stipe sideways and is then carried by the current.
      let ang = Math.atan2(ty / m, tx / m) + lado * al(0.75, 1.2)
      const meta = al(-0.35, 0.55), giro = al(0.3, 0.75), rizo = al(0, 6), M = Math.ceil(L * e * 1.5), base = 0.42 + 0.02 * p[2] / 4 + al(-0.07, 0.07) + (lado > 0 ? -0.05 : 0.05)
      let [X, Y] = [p[0], p[1]]
      for (let k = 0; k <= M; k++) {
        const s = k / M, wd = b * (s < 0.12 ? 0.25 + s * 5.4 : Math.pow(1 - (s - 0.12) / 0.88, 0.62) * (0.9 + 0.16 * Math.sin(s * 13 + rizo))), nx = -Math.sin(ang), ny = Math.cos(ang)
        const cara = -(nx * LUZ[0] - ny * LUZ[1]) * Math.sign(ny || 1)
        for (let v = -1; v <= 1; v += 0.6 / (Math.max(0.6, wd) * e)) pon(X + nx * v * wd, Y + ny * v * wd, z + 1.5 * (1 - v * v), base + 0.16 * cara - 0.13 * v * Math.sign(ny || 1) + 0.09 * Math.sin(s * 11 + v * 2.2 + rizo) - (Math.abs(v) < 0.14 ? 0.1 : 0) - 0.1 * s + 0.05 * nn(X / 5, Y / 5))
        const dif = Math.atan2(Math.sin(meta - ang), Math.cos(meta - ang))
        ang += (dif * giro * 3.4) / M + (0.5 * Math.cos(s * 9 + rizo)) / M
        X += (Math.cos(ang) * L) / M; Y += (Math.sin(ang) * L) / M
      }
      // Float
      for (let a = -3; a <= 3; a += 0.35) for (let c = -2.4; c <= 2.4; c += 0.35) { const q2 = (a / 3) ** 2 + (c / 2.4) ** 2; if (q2 < 1) pon(p[0] + a + lado * 3, p[1] + c, z + 3 + Math.sqrt(1 - q2), 0.5 - 0.06 * c - 0.03 * a) }
    }
  }
  return { ...l, x0, y0, e }
}
function dilata(l, f, n) {
  const { W, H } = l; let m = Uint8Array.from(l.masa), o = Float32Array.from(f)
  for (let k = 0; k < n; k++) { const m2 = m.slice(), o2 = o.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = y * W + x; if (m[c]) continue; let s = 0, q = 0; for (const d of [-1, 1, -W, W]) if (m[c + d]) { s += o[c + d]; q++ } if (q) { o2[c] = s / q; m2[c] = 1 } } m = m2; o = o2 }
  return o.map((v, i) => (m[i] ? v : NaN))
}
// Flat tones of a painted canvas; `cortes` are quantiles.
function enTonos(l, { cortes = [0.3, 0.62, 0.88], nombres = ['sombra', 'luz', 'filo'], abajo = 1, area = [8, 6, 6, 5], tol = [0.6, 0.6, 0.6, 0.6], esc = 1, curva = false }) {
  const vs = []; for (let i = 0; i < l.tono.length; i++) if (l.masa[i]) vs.push(l.tono[i]); vs.sort((a, b) => a - b)
  const t = dilata(l, l.tono, 3), tr = (f, n, s, a, to) => aTrazo(contornos(tres(f, l.W, l.H), l.W, l.H, n, s), { X0: l.x0, Y0: l.y0, paso: 1 / l.e, esc, curva, tol: () => to, areaMin: () => a })
  const o = { masa: tr(l.masa, 0.5, -1, area[0], tol[0]) }
  cortes.forEach((q, i) => { const s = i < abajo ? 1 : -1; o[nombres[i]] = tr(t.map(v => (Number.isNaN(v) ? 9 * s : v)), q < 0 ? -q : vs[Math.floor(vs.length * q)], s, area[i + 1], tol[i + 1]) })
  return o
}

// ---------- Clouds ----------

// Low banks over the horizon [x, base, half width, thickness]: lobed tops that catch the Moon, flat ragged bottoms.
function bancos({ sem, caja: [X0, Y0, w, h], tiras, paso = 2 }) {
  const W = Math.round(w / paso), H = Math.round(h / paso), l = { W, H, masa: new Float32Array(W * H), tono: new Float32Array(W * H), x0: X0, y0: Y0, e: 1 / paso }, r = mulberry(sem), al = (a, b) => a + r() * (b - a), n = ruido(sem + 1), n2 = ruido(sem + 2)
  for (const [cx, base, a, g] of tiras) {
    const env = u => Math.max(0, 1 - Math.abs(u) ** 1.9) ** 0.8, lob = []
    for (let u = -0.96; u < 0.96; u += al(0.5, 1.1) * (g / a) * 0.8) lob.push([cx + u * a, g * env(u) * al(0.62, 1.08), g * al(0.42, 0.8)])
    const cima = Array.from({ length: W }, (_, i) => { const x = X0 + i * paso; let t = 0, izq = 0; for (const [lx, lh, R] of lob) { const d = (x - lx) / R; if (Math.abs(d) < 1) { const v = lh * (0.35 + 0.65 * Math.sqrt(1 - d * d)); if (v > t) { t = v; izq = d } } } return [t * (1 + 0.16 * fbm(n, x / 9, cx, 2)), izq] })
    for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
      // The field is read through a small warp, which breaks the smooth outline into billows; the scene only blurs it.
      const xr = X0 + i * paso, yr = Y0 + q * paso, x = xr + 18 * fbm(n, xr / 46, yr / 26 + 9, 3), y = yr + 11 * fbm(n2, xr / 40 + 5, yr / 26, 3), u = (x - cx) / a, [t, izq] = cima[Math.max(0, Math.min(W - 1, Math.round((x - X0) / paso)))]
      if (Math.abs(u) > 1.04 || t <= 0) continue
      const bajo = base + g * 0.16 * fbm(n2, x / 60, base, 3) * env(u)
      if (y < base - t || y > bajo + 1) continue
      const c = q * W + i
      l.masa[c] = 1; l.tono[c] = 1 - (y - base + t) / (g * 0.7) - 0.34 * izq - 0.12 * u + 0.35 * fbm(n2, x / 34, y / 10, 3)
    }
  }
  return l
}

// Thin high clouds around the Moon.
function cirros() {
  const [X0, Y0, paso, W, H] = [-40, 40, 4, 420, 80], a = ruido(301), b = ruido(302), o = new Float32Array(W * H)
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) { const x = X0 + i * paso, y = Y0 + q * paso, u = x / 150 + 0.9 * fbm(b, x / 260, y / 90, 2); o[q * W + i] = fbm(a, u, (y + 0.16 * x) / 30 + 0.7 * fbm(b, x / 110, y / 40, 3), 4, 0.55) - 0.0011 * Math.abs(y - 190) - 0.00022 * Math.max(0, x - 300) }
  const z = (n, area, tol) => aTrazo(contornos(tres(o, W, H), W, H, n, -1), { X0, Y0, paso, esc: 1, curva: true, tol: () => tol, areaMin: () => area })
  return { velo: z(0.02, 900, 3), claro: z(0.13, 500, 2.6), denso: z(0.25, 300, 2.4) }
}

// A painted object cut by material: `x` outline, `xs` shade and `xl` light.
function objeto(l, esc, mats, area = [0.6, 1.2, 1.2], redondo = [], tol = 0.5) {
  const o = {}
  for (const [k, ms] of Object.entries(mats)) { const masa = l.mat.map((m, i) => (l.masa[i] && ms.includes(m) ? 1 : 0)), t = enTonos({ ...l, masa: Float32Array.from(masa) }, { cortes: [0.34, 0.74], nombres: ['s', 'l'], area, tol: [tol, tol * 1.4, tol * 1.4], esc, curva: redondo.includes(k) }); o[k] = t.masa; o[k + 'S'] = t.s; o[k + 'L'] = t.l }
  return o
}

// ---------- Pieces ----------

// Where the hull meets the sand, to lay its contact shadow.
// The drift is painted with the colour of the sand, over the lowest planks.
const pie = l => {
  const p = []
  for (let x = 1256; x <= 1608; x += 8) { let y = 0; for (let k = -4; k <= 4; k++) { const i = Math.round((Math.min(1604, x + k * 2) - l.x0) * l.e); for (let j = l.H - 1; j >= 0; j--) if (l.masa[j * l.W + i]) { y += l.y0 + j / l.e; break } } p.push([x, y / 9]) }
  const cima = p.map(([x, y], i) => [x, Math.round(y - 9 - 11 * fbm(RB, x / 42, 4, 3) + 14 * suave((1274 - x) / 20))]), L = q => q.map(v => v.map(Math.round).join(' ')).join('L')
  return { pie: compacto(`M${L(cima.filter((_, i) => i % 2 === 0))}`), duna: compacto(`M${L(cima)}L${L(p.map(([x, y]) => [x, y + 26]).filter((_, i) => i % 6 === 0).reverse())}Z`) }
}
let suelo
const piso = () => (suelo ??= roquerio(SUELO))
const alturaEn = (x, z) => { const o = piso(), i = Math.round((x - o.X0) / o.cel), j = Math.round(z / o.cel); return i < 0 || i >= o.W || j < 0 || j >= o.N ? -1e9 : o.h[j * o.W + i] }
export const PIEZAS = {
  PIEDRAS: () => tonosRoca(piso(), { area: 130, tol: 2.2 }),
  ARENA: () => sueloArena(piso()),
  PENON: () => tonosRoca(roquerio(PENON), { area: 180, tol: 2.6 }),
  COSTA: () => { const { masa, sombra } = tonosRoca(roquerio(COSTA), { cortes: [0.1, 0.42, 0.7, 0.95], area: 260, tol: 2.6 }); return { masa, sombra } },
  CIRROS: cirros,
  LEJOS: () => { const { masa } = tonosRoca(roquerio(LEJOS), { area: 220, tol: 2 }); return { masa } },
  BARCO: () => {
    const l = barco({ e: 3, suelo: alturaEn }), de = m => { const masa = l.masa.map((v, i) => (v && (l.mat[i] === 4) === m ? 1 : 0)); return { ...l, masa } }
    const madera = de(false), lona = de(true), o = enTonos({ ...madera, masa: l.masa, tono: l.tono.map((v, i) => (l.mat[i] === 4 ? 0.5 : v)) }, { cortes: [-0.24, -0.42, -0.6, -0.72], nombres: ['hondo', 'sombra', 'luz', 'filo'], abajo: 2, area: [22, 24, 54, 42, 20], tol: [0.85, 1.15, 1.5, 1.5, 1.1], esc: 2 })
    const v = enTonos(lona, { cortes: [-0.44, -0.66], nombres: ['vsombra', 'vluz'], area: [7, 14, 12], tol: [0.7, 1, 1], esc: 2 })
    return { ...o, verde: enTonos({ ...l, tono: l.verde }, { cortes: [-0.16], nombres: ['v'], abajo: 0, area: [1e9, 70], tol: [1, 1.5], esc: 2 }).v, vela: v.masa, vsombra: v.vsombra, vluz: v.vluz, jarcia: compacto(jarcia()), costuras: compacto(l.costuras), ...pie(l) }
  },
  KELP: () => enTonos(sargazo({ sem: 5, alto: 640, hoja: 78, paso: 23, copa: 120, caja: [-110, -650, 420, 660], tallos: [[-40, 0.88, -14, 0.4], [18, 1, -6, 2.2], [-12, 1, 4, 4.1], [44, 0.74, 10, 5.4], [-52, 0.52, 14, 1.2, 0.9], [70, 0.36, 18, 0.2, 0.85]] }), { cortes: [0.36, 0.68, 0.92], area: [50, 170, 140, 90], tol: [1.8, 2.8, 2.7, 2.1] }),
  KELPB: () => enTonos(sargazo({ sem: 9, alto: 640, copa: 50, hoja: 74, ancha: 1.5, paso: 27, caja: [-90, -650, 360, 660], tallo: 2.4, tallos: [[-14, 1, 0, 1.2], [22, 0.86, 6, 3.3], [-34, 0.62, 9, 5]] }), { cortes: [], area: [60], tol: [1.7] }),
  NUBES: () => { const { masa, luz, filo } = enTonos(bancos({ sem: 12, caja: [500, -230, 1160, 240], tiras: [[1330, -66, 270, 66], [1010, -44, 200, 34], [1570, -150, 170, 44], [1130, -138, 120, 22], [690, -26, 160, 15], [1500, -18, 220, 26], [1190, -14, 170, 13]] }), { cortes: [0.52, 0.84], nombres: ['luz', 'filo'], abajo: 0, area: [140, 320, 240], tol: [2, 3, 2.8], curva: true }); return { masa, luz, filo } },
  DELFIN: () => objeto(delfin(), 2, { lomo: [1], vientre: [2] }, [3, 16, 12]),
  TIBURON: () => objeto(tiburon(), 2, { lomo: [1], vientre: [2] }, [3, 24, 18]),
  COLA: () => objeto(cola(), 2, { lomo: [1] }, [3, 14, 10]),
  LANCHA: () => objeto(lancha(true), 5, { madera: [1], traca: [2], fondo: [3], corcho: [5], defensa: [6] }, [0.8, 2.8, 2.6], [], 0.22),
  LANCHAF: () => objeto(lancha(false), 5, { madera: [1], dentro: [4], balde: [7] }, [0.8, 6, 6], [], 0.28),
  TABLERO: () => { const l = tablero(); return { ...objeto(l, 2, { madera: [1], bronce: [2], estrella: [4], }, [18, 44, 38], ['bronce'], 0.8), ...objeto(l, 2, { bellota: [5] }, [3, 5, 4], [], 0.5), patina: enTonos({ ...l, tono: l.patina }, { cortes: [-0.12], nombres: ['p'], abajo: 0, area: [1e9, 24], tol: [1, 1], esc: 2 }).p } },
}
export function escribe(M) {
  console.log(Object.entries(M).map(([n, o]) => `${n} ${Object.values(o).reduce((s, d) => s + d.length, 0)} (${Object.entries(o).map(([k, d]) => k + ' ' + d.length).join(', ')})`).join('\n'))
  const texto = Object.entries(M).map(([n, o]) => `export const ${n} = {\n${Object.entries(o).map(([k, v]) => `  ${k}: '${v}',\n`).join('')}}\n`).join('')
  writeFileSync(join(ROOT, 'hooks', 'oceano-relieve.ts'), `// Generado por tools/oceano.mjs; no editar a mano.\n${texto}`.replaceAll('\n', '\r\n'))
}
if (process.argv[1]?.endsWith('oceano.mjs')) escribe(Object.fromEntries(Object.entries(PIEZAS).map(([k, f]) => [k, f()])))
