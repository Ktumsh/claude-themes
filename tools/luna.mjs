// node tools/luna.mjs  Rebuilds hooks/luna-relieve.ts: the near side of the Moon from the real position and size of its seas
// and ray craters, traced as outlines for a disc of radius 60 with south up, as seen from Chile. Takes about 2 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'

const N = 420
const RADIO = 60
const RAD = Math.PI / 180

const mulberry = a => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
function ruido(sem) {
  const r = mulberry(sem), p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0;[p[i], p[j]] = [p[j], p[i]] }
  const h = (x, y, z) => p[(p[(p[x & 255] + y) & 255] + z) & 255] / 127.5 - 1
  const f = t => t * t * (3 - 2 * t), l = (a, b, t) => a + (b - a) * t
  return (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z)
    const c = k => l(l(h(X, Y, Z + k), h(X + 1, Y, Z + k), u), l(h(X, Y + 1, Z + k), h(X + 1, Y + 1, Z + k), u), v)
    return l(c(0), c(1), w)
  }
}
const fbm = (n, x, y, z, o = 4) => { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y, z); t += a; a *= 0.55; x *= 2.07; y *= 2.07; z *= 2.07 } return s / t }
const suave = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
const vec = (la, lo) => [Math.cos(la * RAD) * Math.sin(lo * RAD), Math.sin(la * RAD), Math.cos(la * RAD) * Math.cos(lo * RAD)]
const angulo = (a, b) => Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / RAD

// [latitude, longitude, radius, darkness, edge softness], in degrees, north and east positive.
const MARES = [
  [35, -18, 16.8, 0.8, 3], [44.5, -31.5, 4.6, 0.75, 1.5], // Imbrium, Iridum
  [27.5, 18.5, 9.8, 0.76, 2], [21, 26, 5, 0.95, 3], // Serenitatis
  [9, 27, 10, 1, 3], [6, 36, 8.5, 1, 3], [14, 34, 7, 0.95, 3], [1, 25, 6, 0.95, 3], // Tranquillitatis
  [17, 59, 7.8, 0.95, 1.6], [17.5, 62.5, 6, 0.95, 1.6], // Crisium
  [-3, 50, 9.5, 0.82, 3], [-12, 52, 8, 0.78, 3], [-19, 53, 4.5, 0.6, 3], // Fecunditatis
  [-15.5, 35, 5.4, 0.82, 1.8], [-8, 38, 4, 0.7, 3], // Nectaris
  [13, 4, 4.2, 0.85, 2], [2, 0, 4.4, 0.6, 3], [11, -8.5, 3.6, 0.7, 2.5], // Vaporum, Medii, Aestuum
  [-20, -15, 9.5, 0.75, 3.5], [-27, -20, 6, 0.65, 3.5], [-11, -21, 7.5, 0.8, 3.5], [-6, -31, 8, 0.8, 4], // Nubium, Cognitum
  [-24, -38.5, 6.7, 0.88, 1.6], [-32, -28, 3.6, 0.6, 2.5], // Humorum, Epidemiarum
  [4, -31, 7.5, 0.7, 4], [17, -35, 6.5, 0.72, 4], // Insularum
  [2, -48, 13, 0.88, 4], [14, -54, 14, 0.9, 4], [28, -58, 13, 0.9, 4], [40, -58, 10, 0.8, 4], [-9, -46, 7, 0.75, 4], [50, -52, 6, 0.7, 3], [38, -44, 7, 0.75, 4], // Procellarum
  [55.5, -40, 3.6, 0.6, 2], [58, -28, 3.4, 0.6, 2], [59, -14, 3.2, 0.6, 2], [57.5, 0, 3.4, 0.62, 2], [56, 13, 3.4, 0.62, 2], [54, 25, 3.6, 0.6, 2], [49, 33, 3.6, 0.5, 2.5], // Frigoris
  [38, 30, 5, 0.5, 3], [45, 27, 2.2, 0.5, 1.5], // Somniorum, Mortis
  [57, 80, 4.5, 0.75, 2], [13, 86, 6, 0.6, 3], [1, 86, 6, 0.65, 2.5], [0, 65, 2.6, 0.5, 2], [7, 69, 2.6, 0.55, 2], [-39, 88, 9, 0.35, 5], // Eastern limb
  [-5.4, -68.3, 3.2, 1, 1.2], [51.6, -9.4, 1.8, 0.95, 0.8], // Grimaldi, Plato
].map(([la, lo, r, o, b]) => ({ c: vec(la, lo), r, o, b }))
const TYCHO = [-43.3, -11.2]
const COPERNICUS = [9.6, -20.1]
const MENORES = [[8.1, -38], [23.7, -47.4], [16.1, 46.8], [-33, 59.5]] // Kepler, Aristarchus, Proclus, Stevinus
const RAYOS = [[12, 38], [40, 58], [78, 30], [118, 22], [165, 26], [228, 24], [288, 34], [325, 30]] // Tycho: [bearing, length]

function campos() {
  const mar = new Float32Array(N * N), tierra = new Float32Array(N * N), [n1, n2, n3, n4] = [5, 9, 21, 33].map(ruido), R = N / 2 - 1
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let x = (i + 0.5 - N / 2) / R, y = -(j + 0.5 - N / 2) / R
    const q = x * x + y * y, k = q > 0.996 ? Math.sqrt(0.996 / q) : 1
    x *= k; y *= k
    const z = Math.sqrt(1 - x * x - y * y), e = 4.2, w = 0.085
    const p = [n1, n2, n3].map((n, a) => [x, y, z][a] + w * fbm(n, x * e, y * e, z * e)), m = Math.hypot(...p), v = p.map(a => a / m)
    let W = 0, O = 0, B = 0
    for (const s of MARES) { const g = Math.exp(Math.min(20, s.r - angulo(v, s.c))); W += g; O += g * s.o; B += g * s.b }
    const base = (O / W) * suave(0.5 + Math.log(W) / (1.3 * (B / W)))
    mar[j * N + i] = q > 0.985 ? -0.4 : base * (1 + 0.16 * fbm(n4, x * 3.2, y * 3.2, z * 3.2, 2))
    tierra[j * N + i] = q > 0.985 ? -1 : fbm(n4, x * 6 + 3, y * 6, z * 6, 2) - 1.5 * base
  }
  return { mar, tierra }
}

const liso = (g, k) => { for (let i = 0; i < k; i++) g = tres(g, N, N); return g }
const traza = (g, nivel, tol, area) => aTrazo(contornos(g, N, N, nivel, -1), { X0: 100, Y0: 100, paso: -100 / (N / 2 - 1), esc: RADIO / 100, tol: () => tol, areaMin: () => area, curva: true })
const punto = v => [Math.round(-RADIO * v[0]), Math.round(RADIO * v[1])]
const lejos = ([la, lo], rumbo, d) => {
  const s = Math.asin(Math.sin(la * RAD) * Math.cos(d * RAD) + Math.cos(la * RAD) * Math.sin(d * RAD) * Math.cos(rumbo * RAD))
  return vec(s / RAD, lo + Math.atan2(Math.sin(rumbo * RAD) * Math.sin(d * RAD) * Math.cos(la * RAD), Math.cos(d * RAD) - Math.sin(la * RAD) * Math.sin(s)) / RAD)
}
const focos = l => l.map(c => `M${punto(vec(...c)).join(' ')}h0`).join('').replaceAll(' -', '-')
const [tx, ty] = punto(vec(...TYCHO))

const { mar, tierra } = campos()
const m = liso(mar, 6)
const LUNA = {
  tierra: traza(liso(tierra, 8), 0.24, 3, 130), mares: traza(m, 0.42, 1.5, 22), hondo: traza(m, 0.82, 2, 60),
  rayos: RAYOS.map(([a, d]) => { const [x, y] = punto(lejos(TYCHO, a, d)); return `M${tx} ${ty}l${x - tx} ${y - ty}` }).join('').replaceAll(' -', '-'),
  menores: focos(MENORES), mayores: focos([TYCHO, COPERNICUS]),
}
writeFileSync(join(ROOT, 'hooks', 'luna-relieve.ts'), `// Generado por tools/luna.mjs; no editar a mano.\nexport const RELIEVE_LUNAR = {\n${Object.entries(LUNA).map(([k, d]) => `  ${k}: '${d}',\n`).join('')}}\n`)
console.log(Object.entries(LUNA).map(([k, d]) => `${k} ${d.length}`).join(' | '))
