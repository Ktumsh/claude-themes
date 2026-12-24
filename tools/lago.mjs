// node tools/lago.mjs  Rebuilds hooks/lago-relieve.ts, the clouds, range and far shore of the Moon theme, and hooks/acuarela-relieve.ts,
// the hills, far shore and stones of Watercolor. Clouds are heaps of puffs lit from the right; hills are eroded and lit by the moon
// or the sunset; shores are forests of spruces and broad crowns. Takes about 10 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, fbm, macizo, mulberry, relieve, roca, ruido, suave } from './terreno.mjs'

const n3 = v => { const m = Math.hypot(...v); return v.map(c => c / m) }
const LUZ = n3([0.62, 0.66, 0.34])

// cimas: [center, half width, height] of each tower, as fractions of w and h. The base sits at y = 0.
function nube({ w, h, cimas, sem, area = 1, tol = 1, puf = 1, liso = 0.02 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), [n1, n2, n4] = [1, 2, 3].map(k => ruido(sem * 7 + k)), B = []
  const techo = x => Math.max(0, ...cimas.map(([c, m, a]) => { const d = Math.abs(x / w - c) / m; return d < 1 ? a * h * (1 - d ** 2.4) ** 0.6 : 0 })) * suave(0.15 + Math.min(x, w - x) / (w * 0.17))
  for (let x = w * 0.02; x < w; ) {
    const t = techo(x), g0 = Math.max(h * 0.06, t * al(0.24, 0.46)) * puf
    for (let y = t - g0; ; y -= g0 * al(0.8, 1.1)) {
      const g = g0 * al(0.85, 1.15), abajo = y < g0 * 0.45
      const b = { x: x + al(-0.3, 0.3) * g, y: -Math.max(y, g0 * 0.3), z: al(-0.35, 0.35) * g + (1 - Math.max(0, y) / (t || 1)) * h * 0.3, g, m: [0, 0, 1], k: 0 }
      B.push(b)
      for (let k = 0; k < 7; k++) {
        const f = k * 2.4 + al(-0.5, 0.5), a = Math.max(-0.05, 1 - (k + 0.8) / 4.6), c = Math.sqrt(1 - a * a), N = [Math.cos(f) * c, Math.sin(f) * c, a]
        if (N[1] < -0.35) continue
        B.push({ x: b.x + N[0] * g * 0.66, y: b.y - N[1] * g * 0.66, z: b.z + a * g * 0.62, g: g * al(0.4, 0.62), m: N, k: 0.9 })
      }
      if (abajo) break
    }
    x += g0 * al(0.7, 1.15)
  }
  const mx = Math.round(w * 0.16 + 20), X0 = -mx, Y0 = -Math.round(h * 1.3) - 10, W = w + 2 * mx, H = -Y0 + Math.round(h * 0.5) + 12
  const z = new Float32Array(W * H).fill(-1e9), masa = new Float32Array(W * H), luz = new Float32Array(W * H)
  for (const b of B) for (let Y = Math.max(0, Math.floor(b.y - b.g * 1.3 - Y0)); Y <= Math.min(H - 1, b.y + b.g * 1.3 - Y0); Y++) for (let X = Math.max(0, Math.floor(b.x - b.g * 1.3 - X0)); X <= Math.min(W - 1, b.x + b.g * 1.3 - X0); X++) {
    const px = X + X0, py = Y + Y0, g = b.g * (1 + 0.24 * fbm(n1, px / 17, py / 15, 3, 0.55)), u = (px - b.x) / g, v = (py - b.y) / g, d = u * u + v * v
    if (d > 1) continue
    const nz = Math.sqrt(1 - d), zz = b.z + nz * g, c = Y * W + X
    if (zz < z[c]) continue
    const N = n3([u + b.k * b.m[0], -v + b.k * b.m[1], nz + b.k * b.m[2]])
    z[c] = zz; masa[c] = 1; luz[c] = N[0] * LUZ[0] + N[1] * LUZ[1] + N[2] * LUZ[2]
  }
  const m = desenfoque(masa, W, H, Math.max(1, Math.round(h * 0.012))), lz = desenfoque(luz, W, H, Math.max(1, Math.round(h * liso))), d = new Float32Array(W * H), t = new Float32Array(W * H), vl = new Float32Array(W * H)
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const c = Y * W + X, px = X + X0, py = Y + Y0, q = px / w
    const hebra = fbm(n2, (px + 30 * fbm(n4, px / 70, py / 40, 2)) / (w * 0.16), py / (h * 0.13), 4, 0.55)
    d[c] = m[c] + 0.5 * hebra * suave((py + h * 0.22) / (h * 0.25))
    const cy = h * (-0.02 + 0.07 * Math.sin(q * 5 + sem)), e = (q - 0.5) / 0.64
    vl[c] = 1.1 - e ** 4 - ((py - cy) / (h * (py < cy ? 0.26 : 0.17) * (1.15 - 0.6 * e * e))) ** 2 + 1.7 * hebra
    t[c] = m[c] > 0.3 ? lz[c] * 0.8 + 0.34 * suave(-py / (h * 0.95)) + 0.22 * (q - 0.5) - 0.42 * suave((py + h * 0.42) / (h * 0.42)) : -1
  }
  const T = (f, k, a, tl) => aTrazo(contornos(tres(f, W, H), W, H, k, -1), { X0, Y0, paso: 1, esc: 1, curva: true, tol: () => tl * tol, areaMin: () => a * area })
  return { w, h, velo: T(vl, 0.5, 160, 1.5), masa: T(d, 0.5, 200, 1), medio: T(t, 0.36, 130, 1.3), luz: T(t, 0.64, 90, 1.2), brillo: T(t, 0.86, 50, 1) }
}

const NUBES = {
  N0: { w: 660, h: 140, sem: 16, cimas: [[0.37, 0.12, 1], [0.49, 0.1, 0.84], [0.25, 0.11, 0.62], [0.62, 0.1, 0.5], [0.75, 0.11, 0.72], [0.13, 0.11, 0.36], [0.88, 0.09, 0.36], [0.5, 0.5, 0.36]] },
  N1: { w: 420, h: 96, sem: 23, cimas: [[0.62, 0.16, 1], [0.42, 0.16, 0.7], [0.23, 0.16, 0.42], [0.81, 0.14, 0.62], [0.5, 0.5, 0.36]] },
  N2: { w: 300, h: 60, sem: 43, cimas: [[0.36, 0.17, 0.86], [0.56, 0.17, 1], [0.76, 0.15, 0.6], [0.2, 0.14, 0.44], [0.5, 0.5, 0.36]], area: 0.6, tol: 0.85 },
  N5: { w: 380, h: 80, sem: 52, cimas: [[0.34, 0.15, 0.98], [0.53, 0.14, 0.62], [0.73, 0.13, 0.42], [0.5, 0.5, 0.3]], area: 0.8 },
  NR: { w: 660, h: 280, sem: 71, cimas: [[0.5, 0.26, 1], [0.28, 0.24, 0.78], [0.74, 0.22, 0.8], [0.1, 0.13, 0.4], [0.92, 0.12, 0.46]], area: 5, tol: 1.7, puf: 0.75 },
}
// ---------- Far shore ----------

const HOR = 640
const g = (x, c, a) => Math.exp(-(((x - c) / a) ** 2))
const sueloLuna = x => HOR - 3 - 27 * g(x, 110, 210) - 20 * g(x, 1600, 180) - 5 * g(x, 860, 120) - 2.5 * Math.sin(x / 71 + 1.3) - 1.5 * Math.sin(x / 23)
// How wooded the shore is: a forest at each side that thins out, and a few stands along the middle.
const FRENTE = x => Math.max(g(x, 70, 230), g(x, 1590, 190), 0.62 * g(x, 446, 26), 0.42 * g(x, 588, 13), 0.62 * g(x, 872, 46), 0.4 * g(x, 806, 10), 0.36 * g(x, 1222, 24), 0.5 * g(x, 1386, 34))
const FONDO = x => Math.max(g(x, 40, 330), g(x, 1640, 300), 0.7 * g(x, 900, 90))
function bosque({ sem, monte, alza = 0, alto, paso, pino, tol, suelo = sueloLuna, hor = HOR, Y0 = 566, esc = 2, libre = () => 1 }) {
  const e = 4, X0 = -12, W = 1624 * e, H = (hor + 2 - Y0) * e, masa = new Float32Array(W * H), r = mulberry(sem), al = (a, b) => a + r() * (b - a), n1 = ruido(sem + 1), base = x => suelo(x) - alza * monte(x)
  const punto = (x, y, dentro) => { const X = Math.round((x - X0) * e), Y = Math.round((y - Y0) * e); if (dentro && X >= 0 && Y >= 0 && X < W && Y < H) masa[Y * W + X] = 1 }
  const picea = (x, y, h) => {
    const w = h * al(0.17, 0.25), ramas = Math.round(h / al(1.9, 2.6)), inc = al(-0.03, 0.03), L = Array.from({ length: ramas + 2 }, () => [al(0.62, 1.2), al(0.62, 1.2)])
    for (let v = 0; v <= h; v += 1 / e) {
      const k = (v / h) * ramas, q = Math.floor(k), t = k - q, cx = x + inc * (h - v), ab = (v / h) ** 0.82 * w * (0.42 + 0.58 * t)
      for (let u = -w * 1.3; u <= w * 1.3; u += 1 / e) punto(cx + u, y - h + v, Math.abs(u) <= Math.max(0.3, ab * L[q][u < 0 ? 0 : 1]))
    }
  }
  const copa = (x, y, h) => {
    const w = h * al(0.42, 0.62), f = r() * 40
    for (const [dx, dy, k] of [[0, 0.62, 0.62], [al(-0.6, -0.4), al(0.42, 0.52), 0.5], [al(0.4, 0.6), al(0.4, 0.55), 0.48], [0, 0.25, 0.6]])
      for (let v = -h * 0.55; v <= h * 0.55; v += 1 / e) for (let u = -w; u <= w; u += 1 / e) { const a = Math.atan2(v, u); punto(x + dx * w + u, y - dy * h + v, Math.hypot(u / w, v / (h * 0.62)) < k * (1 + 0.5 * fbm(n1, f + dx * 5 + Math.cos(a) * 1.6, f + Math.sin(a) * 1.6, 3, 0.6))) }
  }
  for (let x = -10; x < 1610; ) {
    const m = monte(x)
    if (r() < m * 1.5 * libre(x)) { const h = alto * (0.3 + 0.7 * m) * (0.55 + 0.7 * r() ** 1.6); (fbm(n1, x / 34, 7, 2) + al(-0.25, 0.25) < pino ? picea : copa)(x, base(x) + 1.5, h * (r() < 0.12 ? 1.25 : 1)) }
    x += paso * al(0.5, 1.6) * (1.6 - 0.7 * m)
  }
  for (let X = 0; X < W; X++) { const x = X / e + X0, y = base(x) - monte(x) * alto * 0.2 - 0.6 * fbm(n1, x / 5, 3, 2); for (let Y = Math.max(0, Math.round((y - Y0) * e)); Y < H; Y++) masa[Y * W + X] = 1 }
  return aTrazo(contornos(tres(masa, W, H), W, H, 0.5, -1), { X0, Y0, paso: 1 / e, esc, tol: () => tol, areaMin: () => 3 / esc * 2 })
}

// ---------- Hills ----------

// An eroded range whose skyline is `cresta`, with a spur towards the viewer every `cada` px.
function cerros({ cresta, pie, sem, cada, foco, corte, capas, pend = 0.6, amp = 16, rug = 3, fino, fondo = corte + 30 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), linea = [], espolones = []
  const alto = x => (pie - cresta(x)) * 1.045
  for (let x = -60; x <= 1660; x += 20) linea.push([x, 58 + 10 * Math.sin(x / 37), alto(x)])
  for (let x = -20; x < 1640; x += cada * al(0.6, 1.4)) { const lado = al(-0.6, 0.6) * cada, z = al(210, 290), h = alto(x); espolones.push({ p: [[x, 58, h], [x + lado * 0.4 + al(-8, 8), 58 + z * 0.35, h * al(0.55, 0.68)], [x + lado, 58 + z, 4]], s: pend }) }
  const T = relieve({ X0: -60, X1: 1660, D: 360, cel: 2, pend: 1, sem, amp, esc: 80, pasos: 34, K: 0.13, talud: 1.8, m: 0.5, dif: 0.1, muro: 0, A0: 1.2, aristas: [{ p: linea, s: pend }, ...espolones] })
  const Y0 = Math.floor(Math.min(...linea.map(p => pie - p[2])) / 10) * 10 - 20
  return macizo(T, { vista: { Y0, Y1: corte + 40, Yb: pie, inc: 0.34, zc: 58, paso: 2 }, foco, corte, capas, rug, sem: sem + 70, fino, fondo })
}
const pico = (x, a, b) => 0.55 * g(x, a, b) + 0.45 * Math.exp(-Math.abs(x - a) / (b * 0.55))
const SOL = 1360

const M = Object.entries(NUBES).map(([k, c]) => [k, nube(c)])
M.push(['CERROS', (({ sombra, luz }) => ({ sombra, luz }))(cerros({ cresta: x => 606 - (22 + 16 * Math.sin(x / 190 + 0.4) + 10 * Math.sin(x / 71 + 2.2) + 4 * Math.sin(x / 29) + 52 * g(x, 380, 240) + 30 * g(x, 980, 180) - 26 * g(x, 1300, 170)), pie: 650, sem: 12, cada: 90, foco: [1310, 300], corte: 604, pend: 0.42, amp: 10, rug: 2, capas: { sombra: ['tono', 0.36, 1, 120, 1.3], luz: ['tono', 0.76, -1, 120, 1.3] } }))])
M.push(['ORILLA', { bosque: bosque({ sem: 5, monte: FRENTE, alto: 25, paso: 4.6, pino: 0.2, tol: 0.42 }), fondo: bosque({ sem: 9, monte: FONDO, alza: 11, alto: 20, paso: 4.2, pino: 0.3, tol: 0.55 }) }])
const AGUA = 535
const sueloAcuarela = x => AGUA - 4 - 72 * g(x, 120, 240) - 22 * g(x, 600, 150) - 30 * g(x, 930, 160) - 14 * g(x, 1330, 200) - 52 * g(x, 1650, 120) - 3 * Math.sin(x / 37)
const piedra = o => { const { masa, medio, claro } = roca({ luz: [0.5, 0.75, 0.3], liso: true, ...o }); return { masa, medio, claro } }
// The easel hides this part.
const detras = x => (x > 200 && x < 392 ? { tol: 3, area: 8 } : { tol: 1, area: 1 })
const AC = [
  ['LEJOS', cerros({ cresta: x => 434 - 8 * Math.sin(x / 150 + 0.6) - 5 * Math.sin(x / 57 + 2) - 2 * Math.sin(x / 19) - 124 * pico(x, 230, 170) - 50 * pico(x, 590, 120) - 34 * pico(x, 900, 140) - 70 * pico(x, 1600, 150) + 38 * g(x, SOL, 190), pie: 560, sem: 21, cada: 130, foco: [SOL, 260], corte: 484, fondo: 1010, pend: 0.44, amp: 13, fino: detras, capas: { sombra: ['tono', 0.36, 1, 330, 2.3], luz: ['tono', 0.78, -1, 330, 2.3] } })],
  ['CERCA', cerros({ cresta: x => 482 - 6 * Math.sin(x / 120 + 1) - 4 * Math.sin(x / 47) - 60 * pico(x, 90, 140) - 36 * pico(x, 460, 110) - 24 * pico(x, 1000, 130) - 40 * pico(x, 1580, 110) + 26 * g(x, SOL, 160), pie: 560, sem: 33, cada: 110, foco: [SOL, 260], corte: 530, pend: 0.4, amp: 10, fino: detras, capas: { sombra: ['tono', 0.34, 1, 290, 2.3], luz: ['tono', 0.8, -1, 290, 2.3] } })],
  ['ORILLA', { bosque: bosque({ sem: 14, suelo: sueloAcuarela, hor: AGUA, Y0: 420, monte: x => 0.62 + 0.38 * fbm(ruido(61), x / 110, 2, 2), alto: 27, paso: 6.4, pino: 0.12, tol: 0.95, esc: 1, libre: x => (x > 1186 && x < 1472 ? 0 : 1) }) }],
  ['PIEDRA1', piedra({ w: 50, h: 22, sem: 3, techo: 0.4, bloques: [[-0.06, 0.8, 1], [0.27, 0.5, 0.6, 0.1]] })],
  ['PIEDRA2', piedra({ w: 62, h: 24, sem: 6, planos: 10, techo: 0.42, bloques: [[-0.03, 0.96, 1], [0.36, 0.36, 0.5, 0.12], [-0.41, 0.3, 0.62, 0.08]] })],
]
for (const [archivo, lista] of [['lago', M], ['acuarela', AC]]) {
  console.log(archivo, lista.map(([k, o]) => `${k} ${Object.values(o).map(v => String(v).length).join('+')}`).join(' | '))
  writeFileSync(join(ROOT, 'hooks', `${archivo}-relieve.ts`), `// Generado por tools/lago.mjs; no editar a mano.\n${lista.map(([k, o]) => `export const ${k} = {\n${Object.entries(o).map(([n, v]) => `  ${n}: ${typeof v === 'number' ? v : `'${v}'`},\n`).join('')}}\n`).join('')}`.replaceAll('\n', '\r\n'))
}
