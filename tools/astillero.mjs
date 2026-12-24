// node tools/astillero.mjs  Rebuilds hooks/astillero-relieve.ts: masonry, quay, clouds and far shore of the Shipyard.
// Everything is ray cast with the camera of hooks/astillero.ts: 2 m above the slip, X and Y in metres, z towards the sea.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, fbm, mulberry, ruido } from './terreno.mjs'

const [FX, FY, OJO, MAR] = [1020, 690, 2, 48]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t
const px = (X, Y, z) => [FX + (X * 1000) / z, FY + ((OJO - Y) * 1000) / z]
const n = Array.from({ length: 8 }, (_, i) => ruido(700 + i))

// ---------- Masonry ----------

// Courses of irregular blocks: cortes[c] holds the joints of course c along z.
function hiladas(sem, filas, z0, ancho) {
  const r = mulberry(sem)
  return Array.from({ length: filas }, (_, c) => {
    const J = [z0 - r() * ancho]
    while (J.at(-1) < MAR) J.push(J.at(-1) + ancho * (0.62 + 0.85 * r()) * (1 + J.at(-1) * 0.012))
    return { J, tono: J.map(() => r() * 2 - 1), c }
  })
}
const sillar = (h, z) => { let i = 0; while (i < h.J.length - 2 && h.J[i + 1] < z) i++; return i }

const LADOS = {
  I: { s: -1, x: 9.5, y: 1, pasos: 4, alto: 1.5, fondo: 0.8, za: 5, caja: [-20, 240, 850, 570], sem: 11 },
  D: { s: 1, x: 12.8, y: 0, pasos: 5, alto: 1.4, fondo: 0.8, za: 12, caja: [1280, 500, 340, 300], sem: 47 },
}
const CURSOS = 2
function muro({ s, x, y, pasos, alto, fondo, caja: [x0, y0, w, h], sem }) {
  const H = Array.from({ length: pasos }, (_, k) => hiladas(sem + k * 7, CURSOS, 4, 2.3))
  const W = w, L = h, tono = new Float32Array(W * L).fill(NaN), musgo = new Float32Array(W * L).fill(-1)
  for (let q = 0; q < L; q++) for (let i = 0; i < W; i++) {
    const dx = ((x0 + i - FX) / 1000) * s, dy = (FY - y0 - q) / 1000
    if (dx <= 0) continue
    for (let k = 0; k < pasos; k++) {
      const z = (x + fondo * k) / dx, Y = OJO + dy * z, [b, t] = [y + alto * k, y + alto * (k + 1)]
      if (Y > t) continue
      if (Y < b || z > MAR) break
      const c = Math.min(CURSOS - 1, Math.floor(((Y - b) / alto) * CURSOS)), hc = alto / CURSOS, F = H[k][c], j = sillar(F, z)
      const [arriba, abajo, izq, der] = [b + (c + 1) * hc - Y, Y - b - c * hc, z - F.J[j], F.J[j + 1] - z]
      const e = z / 1000, lejos = sm(9, 34, z), sale = t - Y
      let v = 0.5 + 0.15 * F.tono[j]
      const g = fbm(n[0], z * 2.1 + k * 9, Y * 4.2, 4, 0.6), g2 = fbm(n[1], z * 7 + k, Y * 11, 3, 0.6)
      v += (0.26 * g + 0.1 * g2 * (1 - lejos)) * (1 - 0.6 * lejos)
      // Worn arrises: the top edge catches the sky, the bottom one is in shade.
      const filo = 0.035 + 1.2 * e
      v += (0.2 * Math.exp(-arriba / filo) - 0.17 * Math.exp(-abajo / (filo * 1.3)) + 0.07 * Math.exp(-der / filo) - 0.1 * Math.exp(-izq / filo)) * (1 - 0.8 * lejos)
      const esq = Math.min(Math.hypot(arriba, der), Math.hypot(arriba, izq), Math.hypot(abajo, der)) + 0.34 * fbm(n[2], z * 5 + c * 3, Y * 5 + k * 5, 3)
      if (esq < 0.075 && F.tono[j] > -0.35) v -= 0.36
      // Coping that juts out over the step, its shadow, and the damp that runs down from it.
      if (sale < 0.2) v += 0.16
      else v -= 0.3 * Math.exp(-(sale - 0.2) / 0.13)
      const chorro = sm(0.05, 0.55, fbm(n[3], z * 1.35 + k * 31, 0.6 + Y * 0.16, 3, 0.6) + 0.16)
      v -= 0.34 * chorro * Math.exp(-Math.max(0, sale - 0.2) / (0.35 + 0.9 * chorro))
      v -= 0.16 * sm(0.55, 0, Y - b) * (0.6 + g)
      const m = fbm(n[4], z * 1.1 + k * 17, Y * 2.2, 4, 0.62)
      const verde = m + 0.42 * Math.exp(-Math.abs(sale - 0.17) / 0.12) + 0.46 * Math.exp(-(Y - b) / 0.26) - 0.1 + 0.35 * chorro * Math.exp(-sale / 0.6) + (k === 0 ? 0.13 : 0) - 0.1 * k - 0.25 * sm(16, 36, z)
      tono[q * W + i] = v
      musgo[q * W + i] = verde
      break
    }
  }
  const visto = [...tono].filter(v => !Number.isNaN(v)).sort((a, b) => a - b)
  // Outside the wall the field keeps the mean, so its rim draws no outline of its own.
  for (let c = 0; c < tono.length; c++) if (Number.isNaN(tono[c])) tono[c] = visto[visto.length >> 1]
  const f = tres(tres(tono, W, L), W, L), fs = desenfoque(tono, W, L, 2), fm = desenfoque(musgo, W, L, 1)
  const lejania = ([X]) => (Math.abs(X - FX) < 420 ? 1.3 : 2.2)
  const T = (campo, nivel, signo, area, curva = false) => aTrazo(contornos(campo, W, L, nivel, signo), { X0: x0, Y0: y0, paso: 1, esc: 1, curva, tol: lejania, areaMin: ([X]) => (Math.abs(X - FX) < 420 ? area * 0.7 : area) })
  const cu = p => visto[Math.floor(visto.length * p)]
  let [cerca, medio, lejos] = ['', '', '']
  const linea = (a, b, z) => { const d = `M${a.map(Math.round).join(' ')}L${b.map(Math.round).join(' ')}`; z < 13 ? (cerca += d) : z < 24 ? (medio += d) : (lejos += d) }
  for (let k = 0; k < pasos; k++) for (const F of H[k]) {
    const X = s * (x + fondo * k), [a, b] = [y + alto * k + (F.c * alto) / CURSOS, y + alto * k + ((F.c + 1) * alto) / CURSOS]
    for (const z of F.J) if (z > (s < 0 ? 8.6 : 20) && z < (s < 0 ? 37 : 33)) linea(px(X, a, z), px(X, b, z), z)
  }
  return { hondo: T(f, cu(0.08), 1, 130), sombra: T(fs, cu(0.23), 1, 560), claro: T(fs, cu(0.79), -1, 520), filo: T(f, cu(0.945), -1, 80), musgo: T(fm, 0.37, -1, 220, true), brote: T(fm, 0.54, -1, 170, true), juntas: [cerca, medio, lejos] }
}

// ---------- Quay: flagstones, coping and its wet face ----------

const [ORILLA, PARED, Z0] = [-1.6, -9.5, 2.95]
const LOSAS = [[-2.35, ORILLA, 1.5], [-3.9, -2.35, 1.8], [-5.6, -3.9, 2.1], [-7.4, -5.6, 1.9], [PARED, -7.4, 2.2]].map(([a, b, ancho], i) => ({ a, b, ...hiladas(90 + i, 1, 3.4, ancho)[0] }))
const CARA = hiladas(120, 2, 3.4, 1.5)
function muelle() {
  const [x0, y0, W, L] = [-20, 700, 1020, 320]
  const tono = new Float32Array(W * L).fill(NaN), charco = new Float32Array(W * L).fill(-1), alga = new Float32Array(W * L).fill(-1)
  for (let q = 0; q < L; q++) for (let i = 0; i < W; i++) {
    const dx = (x0 + i - FX) / 1000, dy = (FY - y0 - q) / 1000, c = q * W + i, zs = -1 / dy, X = dx * zs
    if (dy < 0 && X < ORILLA && X > PARED && zs < MAR && zs > 2) {
      const F = LOSAS.find(l => X >= l.a && X <= l.b), j = sillar(F, zs), e = zs / 1000, lejos = sm(6, 26, zs)
      const filo = 0.025 + 1.2 * e, lado = Math.min(X - F.a, F.b - X), fz = Math.min(zs - F.J[j], F.J[j + 1] - zs)
      const g = fbm(n[0], X * 1.5 + 40, zs * 0.8, 4, 0.6)
      const p = fbm(n[5], X * 0.42 + 3, zs * 0.3, 4, 0.55) + 0.1 * Math.exp(-(X - PARED) / 0.7) - 0.05 * F.tono[j]
      let v = 0.5 + 0.13 * F.tono[j] + 0.24 * g * (1 - 0.6 * lejos) + (F === LOSAS[0] ? 0.09 : 0)
      v -= (0.2 * Math.exp(-lado / filo) + 0.16 * Math.exp(-fz / (filo * 2.5))) * (1 - 0.7 * lejos)
      v -= 0.24 * Math.exp(-(X - PARED) / 0.5)
      v -= 0.16 * sm(0.04, 0.2, p)
      tono[c] = v
      charco[c] = p - 0.15 * Math.exp(-lado / 0.05)
      alga[c] = 0.7 * fbm(n[4], X * 2, zs * 1.2, 4, 0.6) + 0.5 * Math.exp(-(X - PARED) / 0.22) + 0.22 * Math.exp(-lado / 0.06) - 0.1 - 0.4 * lejos
      continue
    }
    const z = ORILLA / dx, Y = OJO + dy * z
    if (dx >= 0 || z > MAR || z < Z0 || Y > 1 || Y < 0) continue
    const f = Y > 0.5 ? 1 : 0, F = CARA[f], j = sillar(F, z), e = z / 1000, lejos = sm(7, 30, z), filo = 0.02 + 1.2 * e
    const [arriba, fz] = [(f + 1) * 0.5 - Y, Math.min(z - F.J[j], F.J[j + 1] - z)]
    const g = fbm(n[1], z * 2.4, Y * 5, 4, 0.6), marea = 0.42 + 0.12 * fbm(n[3], z * 1.6, 3, 3)
    let v = 0.46 + 0.12 * F.tono[j] + 0.24 * g * (1 - 0.5 * lejos) - (0.2 * Math.exp(-arriba / filo) + 0.14 * Math.exp(-fz / filo)) * (1 - 0.7 * lejos)
    v -= 0.24 * sm(marea + 0.05, marea - 0.05, Y)
    if (Y > 0.88) v += 0.2
    tono[c] = v
    alga[c] = 0.6 * fbm(n[4], z * 2, Y * 6, 4, 0.6) + 0.5 * sm(marea + 0.08, marea - 0.1, Y) - 0.02 - 0.5 * lejos
  }
  const visto = [...tono].filter(v => !Number.isNaN(v)).sort((a, b) => a - b), cu = p => visto[Math.floor(visto.length * p)]
  for (let c = 0; c < tono.length; c++) if (Number.isNaN(tono[c])) tono[c] = cu(0.5)
  const f = tres(tres(tono, W, L), W, L), fs = desenfoque(tono, W, L, 2), fc = desenfoque(charco, W, L, 1), fa = desenfoque(alga, W, L, 1)
  const T = (campo, nivel, signo, area) => aTrazo(contornos(campo, W, L, nivel, signo), { X0: x0, Y0: y0, paso: 1, esc: 1, tol: ([, y]) => (y < 760 ? 1 : 2.3), areaMin: () => area })
  let [cerca, lejos] = ['', '']
  const linea = (a, b, z) => { const d = `M${a.map(Math.round).join(' ')}L${b.map(Math.round).join(' ')}`; z < 9 ? (cerca += d) : (lejos += d) }
  for (const { a, b, J } of LOSAS) for (const z of J) if (z > Z0 && z < 21) linea(px(a, 1, z), px(b, 1, z), z)
  for (const { b } of LOSAS.slice(1)) { linea(px(b, 1, Z0), px(b, 1, 9), 3); linea(px(b, 1, 9), px(b, 1, MAR), 20) }
  CARA.forEach(({ J }, c) => { for (const z of J) if (z > Z0 && z < 18) linea(px(ORILLA, c * 0.5, z), px(ORILLA, c * 0.5 + 0.5, z), z) })
  linea(px(ORILLA, 0.5, Z0), px(ORILLA, 0.5, 24), 3)
  return { hondo: T(f, cu(0.07), 1, 70), sombra: T(fs, cu(0.27), 1, 260), claro: T(fs, cu(0.75), -1, 260), charco: T(fc, 0.19, -1, 160), brillo: T(fc, 0.27, -1, 120), alga: T(fa, 0.32, -1, 90), juntas: [cerca, lejos] }
}

// ---------- Broken cloud deck, backlit by the afterglow on the horizon ----------

function nubes() {
  const paso = 4, [x0, y0, W, L] = [-24, -24, 412, 176]
  const cubre = new Float32Array(W * L), luz = new Float32Array(W * L)
  const [m1, m2, m3] = [ruido(921), ruido(932), ruido(913)]
  const claro = (sx, sy) => 0.3 * Math.exp(-(((sx - 730) / 50) ** 2) - ((sy - 530) / 36) ** 2) + 0.26 * Math.exp(-(((sx - 250) / 200) ** 2) - ((sy - 240) / 110) ** 2) + 0.16 * Math.exp(-(((sx - 1250) / 240) ** 2) - ((sy - 190) / 230) ** 2) + 0.3 * Math.exp(-(((sx - 640) / 520) ** 2) - ((sy + 10) / 130) ** 2) + 0.12 * sm(590, 660, sy)
  // Rolls of small billows across the view, thick at the base and ragged on top.
  const den = (x, y, z, cl) => {
    const k = (y - 1) / 0.42
    if (k < 0 || k > 1) return 0
    const u = x * 0.8 + 0.3 * fbm(m3, x * 0.5, z * 0.5, 2), w = z + 0.22 * x
    const b = 0.5 * fbm(m1, u * 0.62, w * 0.9, 3, 0.5) + 0.5 * (0.42 - Math.abs(fbm(m2, u * 1.9 + 0.3 * k, w * 2.7, 3, 0.55)) * 1.5) + 0.16 * fbm(m3, x * 6, z * 7 + k * 3, 3, 0.6)
    return Math.max(0, b - 0.02 - cl - 0.5 * Math.max(0, k - 0.25) - 0.6 * Math.max(0, 0.12 - k))
  }
  for (let q = 0; q < L; q++) for (let i = 0; i < W; i++) {
    const sx = x0 + i * paso, sy = y0 + q * paso, sube = (FY - sy) / 1000
    if (sube < 0.03) continue
    const cl = claro(sx, sy), dx = (sx - FX) / 1000, n1 = 14
    let [T, l] = [1, 0]
    for (let k = 0; k < n1; k++) {
      const y = 1 + (0.42 * (k + 0.5)) / n1, z = y / sube, r = den(dx * z, y, z, cl)
      if (r <= 0) continue
      let tau = 0
      for (const t of [0.07, 0.2, 0.42]) tau += den(dx * z, y - 0.1 * t, z + t, cl) * (t < 0.1 ? 0.12 : 0.2)
      const a = 1 - Math.exp(-r * 1.5)
      l += T * a * (0.12 + Math.exp(-tau * 26))
      T *= 1 - a
    }
    cubre[q * W + i] = 1 - T
    luz[q * W + i] = T < 0.985 ? l / (1 - T) : -1
  }
  // Light carries past the rim, so the tones do not draw a second outline.
  for (let k = 0; k < 5; k++) { const o = luz.slice(); for (let q = 1; q < L - 1; q++) for (let i = 1; i < W - 1; i++) { const c = q * W + i; if (o[c] >= 0) continue; const v = [c - 1, c + 1, c - W, c + W].map(t => o[t]).filter(t => t >= 0); if (v.length) luz[c] = v.reduce((a, t) => a + t, 0) / v.length } }
  // Stratus reads by its horizontal streaks: the light is smoothed along them.
  const alo = (f, r) => f.map((_, c) => { const q = (c / W) | 0, i = c % W; let s = 0, m = 0; for (let k = -r; k <= r; k++) { const X = i + k; if (X < 0 || X >= W) continue; const g = 1 - Math.abs(k) / (r + 1); s += g * f[q * W + X]; m += g } return s / m })
  const a = desenfoque(alo(cubre, 2), W, L, 1), b = desenfoque(alo(luz.map(v => Math.max(0, v)), 10), W, L, 1)
  const vs = [...b].filter((_, c) => cubre[c] > 0.4).sort((p, q) => p - q), cu = p => vs[Math.floor(vs.length * p)]
  const T = (f, nivel, area) => aTrazo(contornos(f, W, L, nivel, -1), { X0: x0, Y0: y0, paso, esc: 1, curva: true, tol: ([, y]) => (y > 480 ? 3 : 5), areaMin: ([, y]) => (y > 480 ? area * 0.9 : area) })
  return { masa: T(a, 0.42, 1300), medio: T(b.map((v, c) => v * sm(0.3, 0.5, a[c])), cu(0.55), 1200), claro: T(b.map((v, c) => v * sm(0.26, 0.44, a[c])), cu(0.84), 700) }
}

// ---------- Far shore ----------

const COSTA = (() => {
  const m = ruido(77)
  const alto = x => { const u = (x - 905) / 120; return 6 + 34 * Math.exp(-u * u) * (1 + 0.25 * fbm(m, x / 26, 1, 3)) + 13 * Math.exp(-(((x - 760) / 60) ** 2)) + 5 * fbm(m, x / 40, 5, 3) * sm(1180, 1000, x) - 5 * sm(1040, 1190, x) }
  let d = '', [px0, py0] = [700, 676]
  for (let x = 706; x <= 1204; x += 7) { const y = Math.round(691 - Math.max(0, alto(x))); d += `l${x - px0} ${y - py0}`; [px0, py0] = [x, y] }
  return d.replace(/ -/g, '-').replace(/(?<=\d)l/g, 'l')
})()

// ---------- Launch spray and the dust of the fallen load, in px around their foot ----------

const manchas = (f, W, L, X0, Y0, esc, niveles) => niveles.map(([k, tol, area]) => aTrazo(contornos(f, W, L, k, -1), { X0, Y0, paso: 1 / esc, esc: 1, curva: true, tol: () => tol, areaMin: () => area }))
// Sheets of water thrown up and outwards; each jet thins out and breaks into drops as it falls.
const SALPICA = (() => {
  const [W, L, X0, Y0] = [240, 130, -120, -112], f = new Float32Array(W * L), r = mulberry(515), m = ruido(516)
  const gota = (x, y, rad, k) => { for (let Y = Math.max(0, Math.floor(y - Y0 - 3 * rad)); Y < Math.min(L, y - Y0 + 3 * rad); Y++) for (let X = Math.max(0, Math.floor(x - X0 - 3 * rad)); X < Math.min(W, x - X0 + 3 * rad); X++) f[Y * W + X] += k * Math.exp(-(((X + X0 - x) ** 2 + (Y + Y0 - y) ** 2) / (rad * rad))) }
  for (let n = 0; n < 40; n++) {
    const u = r() * 2 - 1, x0 = u * 58, vx = u * 26 + (r() - 0.5) * 16, vy = (0.45 + 0.55 * r()) * (1 - 0.45 * Math.abs(u)) * 150, fin = 0.5 + 0.55 * r()
    for (let t = 0; t < fin; t += 0.02) { const roto = t > 0.22 && fbm(m, n * 7, t * 15, 2) < 0.24 * (t / fin) - 0.06; if (!roto) gota(x0 + vx * t * 1.9, -vy * t + 105 * t * t, 3.4 * (1 - 0.5 * (t / fin)) + 0.4, 0.5) }
  }
  for (let x = -104; x <= 104; x += 4) gota(x, -1 - 3 * r(), 6.5 * (1 - (x / 112) ** 2) + 1.5, 0.85)
  const [masa, luz] = manchas(f, W, L, X0, Y0, 1, [[0.5, 0.6, 3], [2.1, 0.8, 10]])
  return { masa, luz }
})()
const POLVO = (() => {
  const [W, L, X0, Y0] = [250, 130, -125, -92], f = new Float32Array(W * L), luz = new Float32Array(W * L), [a, b] = [ruido(617), ruido(618)]
  const P = [[-62, 4, 34], [-30, -20, 36], [4, -34, 34], [38, -16, 36], [70, 6, 30], [0, 6, 46], [-48, -34, 18], [30, -46, 18]]
  for (let q = 0; q < L; q++) for (let i = 0; i < W; i++) {
    const [x, y] = [X0 + i, Y0 + q], wx = x + 9 * fbm(a, x / 22, y / 22, 3), wy = y + 9 * fbm(b, x / 22, y / 22, 3)
    let d = -9, s = 0
    for (const [cx, cy, R] of P) { const h = 1 - Math.hypot(wx - cx, (wy - cy) * 1.1) / R; if (h > d) { d = h; s = (-(wx - cx) * 0.35 - (wy - cy) * 0.9) / R } }
    f[q * W + i] = d + 0.5 * fbm(a, x / 9, y / 9, 3); luz[q * W + i] = d > 0 ? s + 0.4 * fbm(b, x / 12, y / 12, 3) : -1
  }
  return { velo: manchas(desenfoque(f, W, L, 3), W, L, X0, Y0, 1, [[-0.06, 1.6, 200]])[0], masa: manchas(desenfoque(f, W, L, 1), W, L, X0, Y0, 1, [[0.14, 1.4, 60]])[0], luz: manchas(desenfoque(luz, W, L, 1), W, L, X0, Y0, 1, [[0.42, 1.4, 60]])[0] }
})()

const SAL = { MURO_I: muro(LADOS.I), MURO_D: muro(LADOS.D), MUELLE: muelle(), NUBES: nubes(), COSTA, SALPICA, POLVO }

// ---------- Output ----------

const ts = v => (typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? `[${v.map(ts).join(', ')}]` : typeof v === 'object' ? `{\n${Object.entries(v).map(([k, q]) => `  ${k}: ${ts(q)},\n`).join('')}}` : String(v))
const peso = v => (typeof v === 'string' ? v.length : typeof v === 'object' ? Object.values(v).reduce((a, q) => a + peso(q), 0) : 0)
writeFileSync(join(ROOT, 'hooks', 'astillero-relieve.ts'), `// Generado por tools/astillero.mjs; no editar a mano.\n${Object.entries(SAL).map(([k, v]) => `export const ${k} = ${ts(v)}\n`).join('')}`)
for (const [k, v] of Object.entries(SAL)) console.log(k.padEnd(10), peso(v), typeof v === 'object' ? Object.entries(v).map(([q, d]) => `${q} ${peso(d)}`).join('  ') : '')
