// node tools/galaxia.mjs  Rebuilds hooks/galaxia-relieve.ts: the nebula, spiral arms, planet clouds and telescope foil of the Galaxy.
// The nebula is ray marched through a volume of dust in worker threads; arms and planet are tone fields. Takes a few seconds.
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { bloques, fbm3, lim, smin, suave } from './marcha.mjs'
import { desenfoque, mulberry } from './terreno.mjs'

const sm = (a, b, v) => suave((v - a) / (b - a))
const mix = (a, b, t) => a + (b - a) * t

// ---------- Nebula: pillars of dust carved by the light of their cluster ----------

export const ASTRO = [352, 118, 70]
// Spine of each pillar: x, y, z, radius
const PILARES = [
  [[0, 1100, 0, 190], [46, 820, -10, 132], [88, 660, 0, 92], [104, 540, 8, 66], [140, 430, 18, 48], [180, 340, 24, 35], [212, 276, 28, 25], [244, 226, 32, 15], [262, 204, 34, 9]],
  [[186, 330, 26, 26], [176, 272, 34, 17], [184, 226, 38, 9]],
  [[136, 470, 30, 38], [204, 420, 40, 20], [242, 396, 46, 11], [262, 392, 48, 7]],
  [[96, 660, 26, 56], [44, 540, 40, 32], [32, 460, 46, 19], [46, 402, 48, 9]],
  [[230, 1100, 0, 122], [258, 850, 8, 80], [284, 720, 0, 52], [288, 620, 6, 37], [310, 540, 12, 25], [342, 482, 14, 15], [360, 456, 16, 9]],
  [[292, 660, 20, 30], [340, 606, 30, 15], [366, 584, 32, 8]],
  [[446, 1100, -30, 100], [426, 900, -20, 58], [442, 790, -20, 35], [442, 720, -18, 22], [464, 664, -16, 11]],
]
function dPilar(P, x, y, z) {
  let d = 1e9
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const t = lim(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))
    d = Math.min(d, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy, z - a[2] - t * dz) - mix(a[3], b[3], t))
  }
  return d
}
// Noise stretched along the direction of the light: the gas is blown away from the cluster.
function polvo(x, y, z) {
  const w = 38 * fbm3(x / 110, y / 130, z / 120, 3, 0, 11), w2 = 34 * fbm3(x / 110 + 9, y / 130, z / 120, 3, 0, 31)
  let d = 1e9
  for (const P of PILARES) d = smin(d, dPilar(P, x + w, y + w2 * 0.5, z + w2), 26)
  if (d > 60) return [0, d]
  const nudos = 1 - 2 * Math.abs(fbm3(x / 78, y / 120, z / 78, 2, 0, 53)), medio = 1 - 2 * Math.abs(fbm3(x / 34, y / 54, z / 34, 2, 0, 91)), fino = fbm3(x / 13, y / 27, z / 13, 3, 0, 71)
  const s = d + 6 - 20 * nudos * nudos - 15 * medio * medio + 17 - 13 * fino
  return [lim(-s / 10), s]
}
export function filaNeb(cfg, q) {
  const { x0, y0, w, e } = cfg, W = Math.round(w * e), A = new Float32Array(W), B = new Float32Array(W), G = new Float32Array(W)
  const y = y0 + (q + 0.5) / e
  for (let i = 0; i < W; i++) {
    const x = x0 + (i + 0.5) / e
    let T = 1, lum = 0, bruma = 0
    for (let z = 170 - 4 * ((Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1); z > -190 && T > 0.02; ) {
      const [r, s] = polvo(x, y, z)
      if (s > 34) { z -= Math.max(5, s * 0.45); continue }
      const lx = ASTRO[0] - x, ly = ASTRO[1] - y, lz = ASTRO[2] - z, L = Math.hypot(lx, ly, lz)
      if (r <= 0) {
        let tapa = 0
        for (const p of [10, 26, 54]) tapa += polvo(x + (lx / L) * p, y + (ly / L) * p, z + (lz / L) * p)[0] * p
        bruma += (T * Math.exp(-s / 13 - tapa * 0.09)) / (1 + (L / 300) ** 2); z -= 5; continue
      }
      let tau = 0, h = 4
      for (let k = 0, t = 3; k < 6; k++) { tau += polvo(x + (lx / L) * t, y + (ly / L) * t, z + (lz / L) * t)[0] * h; t += h; h *= 1.6 }
      const luz = (0.8 * Math.exp(-tau * 0.13) + 0.2 * Math.exp(-tau * 0.035)) / (0.62 + (L / 430) ** 2)
      let sombra = 0
      for (const p of [9, 22, 46]) sombra += polvo(x + 0.35 * p, y - 0.62 * p, z + 0.7 * p)[0] * p
      const a = 1 - Math.exp(-r * 0.35 * 4)
      lum += T * a * (luz * mix(0.5, 1, sm(980, 420, y)) + 0.1 * Math.exp(-sombra * 0.045)); T *= 1 - a; z -= 4
    }
    A[i] = 1 - T; B[i] = T < 0.99 ? lum / (1 - T) : 0; G[i] = bruma
  }
  return [A, B, G]
}
export const CFG_NEB = { x0: -60, y0: -40, w: 760, h: 1110, e: 0.6 }

// ---------- Spiral, face on ----------

export const RMAX = 412
const R0 = 40, PASO_B = 0.25
export const TFIN = Math.log(RMAX / R0) / PASO_B
export const radioBrazo = t => R0 * Math.exp(PASO_B * t)
export const CFG_GAL = { x0: -500, y0: -500, w: 1000, h: 1000, e: 0.6 }
// Light and dust at a point of the disc. Turbulence is read along the arms, so clumps and spurs are sheared like in a real disc.
export function disco(x, y) {
  const wx = 22 * fbm3(x / 230, y / 230, 1, 2, 0, 5), wy = 22 * fbm3(x / 230, y / 230, 7, 2, 0, 15)
  const X = x + wx, Y = y + wy, r = Math.max(6, Math.hypot(X, Y)), th = Math.atan2(Y, X), lr = Math.log(r / R0) / PASO_B
  let luz = 0, pol = 0, brazo = 0
  for (const [a, peso, des] of [[0, 1, 0], [Math.PI, 0.95, 0.12], [Math.PI / 2 + 0.3, 0.42, 0], [-Math.PI / 2 + 0.1, 0.34, 0]]) {
    // Phase across the arm: 0 on its crest, positive outside
    let f = (lr + des - th + a) % (2 * Math.PI)
    if (f > Math.PI) f -= 2 * Math.PI
    if (f < -Math.PI) f += 2 * Math.PI
    // Position along the arm; a step of f across it is a quarter of a step along
    const s = lr + des - f, an = 0.62 * (1 + 0.6 * fbm3(s * 0.8, a, 5, 2, 0, 61))
    const grumo = fbm3(s * 3.6, f * 1.5, a + 3, 5, 0, 23), espuela = 1 - 2 * Math.abs(fbm3(s * 2.4 - f * 0.5, f * 0.45, a, 3, 0, 43))
    const g = Math.exp(-((Math.abs(f - 0.12) / an) ** 1.7)) * peso * lim(0.36 + 1.9 * grumo + 0.62 * espuela, 0.05 + 0.42 * sm(230, 400, r), 1.7)
    brazo = Math.max(brazo, Math.exp(-((f / (an * 1.25)) ** 2)) * peso)
    luz += g
    const pd = 0.17 * (1 + 0.9 * fbm3(s * 2.4, a, 9, 2, 0, 81)), fd = f + 0.52 + 0.42 * fbm3(s * 2.6, a, 3, 3, 0, 33)
    const pluma = Math.exp(-(((f + 0.02) / 0.42) ** 2)) * lim(1 - 5.5 * Math.abs(fbm3(s * 2.1 - f * 0.8, f * 0.35, a + 6, 2, 0, 13))) * 0.5
    pol = Math.max(pol, peso * Math.max(Math.exp(-((fd / pd) ** 2)) * lim(0.72 + 1.3 * fbm3(s * 6, f * 2.2, a, 3, 0, 93)), pluma))
  }
  const borde = sm(RMAX * 1.12, RMAX * 0.66, r + 46 * fbm3(x / 90, y / 90, 4, 3, 0, 71)), centro = Math.exp(-r / 62)
  const disc = 0.3 * Math.exp(-r / 170) * (1 + 0.8 * fbm3(x / 60, y / 60, 2, 3, 0, 3))
  return [(luz * 0.78 * borde * sm(18, 90, r) + disc) * (0.55 + 0.7 * Math.exp(-r / 240)), pol * borde * sm(26, 80, r), centro, brazo * borde]
}
function filaGal(cfg, q) {
  const W = Math.round(cfg.w * cfg.e), l = [0, 1, 2, 3].map(() => new Float32Array(W))
  for (let i = 0; i < W; i++) disco(cfg.x0 + (i + 0.5) / cfg.e, cfg.y0 + (q + 0.5) / cfg.e).forEach((v, k) => (l[k][i] = v))
  return l
}

// ---------- Planet: cloud decks seen at a grazing angle ----------

export const PLANETA = { x: 1060, y: 3380, r: 2610 }
export const CFG_PLA = { x0: -90, y0: 740, w: 1790, h: 320, e: 0.5 }
const INCL_PLA = 0.42
function filaPla(cfg, q) {
  const W = Math.round(cfg.w * cfg.e), l = [0, 1].map(() => new Float32Array(W)), R = PLANETA.r
  for (let i = 0; i < W; i++) {
    const x = cfg.x0 + (i + 0.5) / cfg.e - PLANETA.x, y = PLANETA.y - (cfg.y0 + (q + 0.5) / cfg.e), d2 = R * R - x * x - y * y
    if (d2 < 0) { l[1][i] = -1; continue }
    const z = Math.sqrt(d2), u = x / 330, v = (y * Math.cos(INCL_PLA) - z * Math.sin(INCL_PLA)) / 300, w = (y * Math.sin(INCL_PLA) + z * Math.cos(INCL_PLA)) / 300
    // Spiral fronts: the noise is dragged twice by a slower one
    const a = fbm3(u * 0.8, v * 0.8, w * 0.8, 2, 0, 5), b = fbm3(u * 0.8 + 5, v * 0.8, w * 0.8, 2, 0, 25)
    const p = u + 1.5 * a, t = v + 1.5 * b, c = fbm3(p * 1.6, t * 1.6, w * 1.6, 3, 0, 45), d = fbm3(p * 1.6 + 7, t * 1.6, w * 1.6, 3, 0, 85)
    const n = fbm3(p * 2.2 + 1.5 * c, t * 2.2 + 1.5 * d, w * 2.2, 5, 0, 65), masa = sm(-0.22, 0.24, fbm3(p * 0.9, t * 0.9, w * 0.9 + 4, 2, 0, 95))
    l[0][i] = lim((0.5 + 1.5 * n) * mix(0.35, 1.1, masa)); l[1][i] = z / R
  }
  return l
}

// ---------- Glow behind the pillars ----------

export const CFG_LUZ = { x0: -80, y0: -80, w: 960, h: 960, e: 0.3 }
export function resplandor(x, y) {
  const d = Math.hypot((x - ASTRO[0]) / (x > ASTRO[0] ? 0.84 : 1.25), (y - ASTRO[1] - 70) / 1.45), a = fbm3(x / 170, y / 170, 3, 5, 0, 7), b = fbm3(x / 170, y / 170, 9, 4, 0, 17)
  const hilo = 1 - 2 * Math.abs(fbm3(x / 125 + 1.3 * a, y / 125 + 1.3 * b, 8, 4, 0, 27))
  return Math.exp(-((d / 270) ** 2)) * (0.42 + 1.2 * a + 0.5 * hilo)
}
const filaLuz = (cfg, q) => [Float32Array.from({ length: Math.round(cfg.w * cfg.e) }, (_, i) => resplandor(cfg.x0 + (i + 0.5) / cfg.e, cfg.y0 + (q + 0.5) / cfg.e))]

// ---------- Worker pool ----------

const CAMPOS = { neb: [filaNeb, CFG_NEB, 3], gal: [filaGal, CFG_GAL, 4], pla: [filaPla, CFG_PLA, 2], luz: [filaLuz, CFG_LUZ, 1] }
export async function campo(n) {
  const [, cfg, canales] = CAMPOS[n], W = Math.round(cfg.w * cfg.e), H = Math.round(cfg.h * cfg.e)
  const l = Array.from({ length: canales }, () => new Float32Array(W * H))
  let sig = 0
  await Promise.all(Array.from({ length: Math.max(2, Math.min(10, availableParallelism() - 4)) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: n })
    const da = () => { if (sig >= H) { w.terminate(); return ok() } w.postMessage(sig++) }
    w.on('message', ([q, f]) => { f.forEach((v, k) => l[k].set(v, q * W)); da() }); w.on('error', no); da()
  })))
  return { W, H, cfg, l }
}
if (!isMainThread) { const [f, cfg] = CAMPOS[workerData]; parentPort.on('message', q => parentPort.postMessage([q, f(cfg, q)])) }

// ---------- Outlines ----------

const T = ({ W, H, cfg }, f, k, tol, area, esc = 1, curva = true) => aTrazo(contornos(f, W, H, k, -1), { X0: cfg.x0, Y0: cfg.y0, paso: 1 / cfg.e, curva, esc, tol: () => tol, areaMin: () => area })
// Carries the light past the edge, so the feathered rim keeps the tone next to it.
function extiende(B, A, W, H, n) {
  let o = B.slice(), m = Uint8Array.from(A, v => +(v > 0.45))
  for (let k = 0; k < n; k++) {
    const m2 = m.slice(), o2 = o.slice()
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const c = y * W + x
      if (m[c]) continue
      let s = 0, t = 0
      for (const d of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) if (m[c + d]) { s += o[c + d]; t++ }
      if (t) { o2[c] = s / t; m2[c] = 1 }
    }
    o = o2; m = m2
  }
  return o
}
// Points as zero length strokes with round caps, sorted so that the steps between them stay short
function puntos(l) {
  let [x0, y0] = [0, 0], d = ''
  const q = l.map(p => p.map(Math.round))
  while (q.length) {
    let m = 0, md = 1e9
    q.forEach(([x, y], i) => { const k = Math.abs(x - x0) + Math.abs(y - y0); if (k < md) { md = k; m = i } })
    const [[x, y]] = q.splice(m, 1)
    d += d ? `m${x - x0}${y - y0 < 0 ? '' : ' '}${y - y0}h0` : `M${x} ${y}h0`
    ;[x0, y0] = [x, y]
  }
  return d
}
// Stars of the disc: they follow its light; clusters sit on the crest of the arms and pink gas next to the dust.
function estrellas({ W, H, cfg, l: [L, D, , B] }) {
  const r = mulberry(41), en = (f, x, y) => f[lim(Math.floor((y - cfg.y0) * cfg.e), 0, H - 1) * W + lim(Math.floor((x - cfg.x0) * cfg.e), 0, W - 1)]
  const saca = (n, peso, r0 = 40) => { const o = []; for (let k = 0; o.length < n && k < 4e5; k++) { const x = (r() - 0.5) * 2 * RMAX * 1.08, y = (r() - 0.5) * 2 * RMAX * 1.08, d = Math.hypot(x, y); if (d > r0 && d < RMAX * 1.1 && r() < peso(x, y, d)) o.push([x, y]) } return o }
  const luz = (x, y) => en(L, x, y), pol = (x, y) => en(D, x, y), cresta = (x, y) => sm(0.45, 0.95, en(B, x, y))
  const racimo = (c, n, a) => c.flatMap(([x, y]) => Array.from({ length: Math.round(n * (0.5 + r())) }, () => [x + (r() + r() + r() - 1.5) * a, y + (r() + r() + r() - 1.5) * a]))
  const gas = saca(34, (x, y, d) => cresta(x, y) * sm(0.12, 0.5, pol(x, y)) * (0.3 + d / RMAX), 70)
  return {
    POLVILLO: puntos(saca(360, (x, y) => luz(x, y) ** 1.3 * 0.9 * (1 - pol(x, y)))),
    AZULES: puntos(racimo(saca(26, (x, y, d) => cresta(x, y) * luz(x, y) * (d / RMAX) * (1 - pol(x, y)), 110), 4, 13)),
    GAS_CH: puntos(gas), GAS_GR: puntos(gas.filter(() => r() < 0.42).map(([x, y]) => [x + 4 * r(), y + 4 * r()])),
  }
}
// Crinkled foil around the aft shroud, unrolled over its visible half: x along the tube, y across.
export const CFG_MANTA = { x0: 14, y0: -44, w: 104, h: 88, e: 2 }
function manta() {
  const { x0, y0, w, h, e } = CFG_MANTA, W = w * e, H = h * e, f = new Float32Array(W * H), R = 41
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i / e, y = lim((y0 + j / e) / R, -0.985, 0.985), a = Math.asin(y), px = (x + 14.8 * (1 - Math.cos(a))) / 15, pa = (a * R) / 12
    f[j * W + i] = bloques(px, pa * 0.8, 2, 0, 3, 0.95, 3.4)[0] + 0.5 * bloques(px * 1.9, pa * 1.5, 7, 0, 9, 0.95, 3.4)[0]
  }
  const F = { W, H, cfg: CFG_MANTA }, n = f.map(v => -v)
  return { MANTA_LUZ: [0.3, 0.62].map(k => T(F, f, k, 1.2, 14, 1, false)), MANTA_SOMBRA: [0.3, 0.62].map(k => T(F, n, k, 1.2, 14, 1, false)) }
}
// Clears the stray clots of dust: only pieces over `min` cells stay
function sinMotas({ W, H, l: [A] }, min) {
  const visto = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) {
    if (visto[i] || A[i] < 0.12) continue
    const pieza = [i]
    visto[i] = 1
    for (let k = 0; k < pieza.length; k++) for (const d of [-1, 1, -W, W]) { const c = pieza[k] + d; if (c >= 0 && c < W * H && !visto[c] && A[c] >= 0.12) { visto[c] = 1; pieza.push(c) } }
    if (pieza.length < min) for (const c of pieza) A[c] = 0
  }
}
export async function trazos() {
  const [N, G, P, L] = await Promise.all(['neb', 'gal', 'pla', 'luz'].map(campo))
  sinMotas(N, 1200)
  const an = tres(N.l[0], N.W, N.H), bn = tres(tres(extiende(N.l[1], N.l[0], N.W, N.H, 14), N.W, N.H), N.W, N.H)
  const gn = desenfoque(N.l[2], N.W, N.H, 2); let mx = 0; for (const v of gn) if (v > mx) mx = v; for (let i = 0; i < gn.length; i++) gn[i] /= mx
  const lg = tres(G.l[0], G.W, G.H), dg = tres(G.l[1], G.W, G.H), cp = tres(P.l[0], P.W, P.H)
  return {
    // Grids of 2 and 4 px, scaled back by the scene, whose noise filters also break these edges
    PILAR: [0.57, 0.66, 0.88].map(k => T(N, an, k, 2.2, 1500, 0.5)),
    PILAR_LUZ: [0.1, 0.17, 0.25, 0.34, 0.45, 0.58, 0.74, 0.93].map((k, i) => T(N, bn, k, 2.1, 200 - 17 * i, 0.5)),
    HALO: [0.12, 0.27, 0.45].map(k => T(N, gn, k, 5, 900, 0.25)),
    BRILLO: [0.1, 0.19, 0.28, 0.38, 0.49, 0.61, 0.75, 0.92].map((k, i) => T(L, L.l[0], k, 6, 1300 - 130 * i, 0.25)),
    BRAZOS: [0.12, 0.2, 0.3, 0.41, 0.54, 0.7, 0.9].map((k, i) => T(G, lg, k, 2.8, 260 - 24 * i, 0.5)),
    POLVO: [0.25, 0.48, 0.74].map(k => T(G, dg, k, 2.6, 200, 0.5)),
    NUBES: [0.32, 0.42, 0.53, 0.66, 0.82].map(k => T(P, cp, k, 3.4, 650, 0.5)),
    ...estrellas(G),
    ...manta(),
  }
}
if (isMainThread && process.argv[1]?.endsWith('galaxia.mjs')) {
  const o = await trazos()
  writeFileSync(join(ROOT, 'hooks/galaxia-relieve.ts'), `// Generated by tools/galaxia.mjs. Do not edit.\n${Object.entries(o).map(([k, v]) => `export const ${k} = ${JSON.stringify(v, null, 1)}`).join('\n')}\n`)
  for (const [k, v] of Object.entries(o)) console.log(k.padEnd(10), [v].flat().map(d => d.length).join(' '), '=', [v].flat().join('').length)
}
