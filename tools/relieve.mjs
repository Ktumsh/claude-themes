// node tools/relieve.mjs  Rebuilds hooks/cordillera-relieve.ts: an eroded heightfield for the peaks, the foreground,
// the monkey puzzle trees and the rocks, each one lit from the moon and traced as flat outlines. Takes about 10 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, extiende, fbm, lienzo, muestra, mulberry, proyecta, relieve, roca, ruido, suave, traza } from './terreno.mjs'

// ---------- Trees and rocks ----------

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

const M = {
  vieja: araucaria('vieja', { h: 220, sem: 7, edad: 'vieja' }),
  adulta: araucaria('adulta', { h: 170, sem: 12, edad: 'adulta' }),
  joven: araucaria('joven', { h: 80, sem: 5, edad: 'joven' }),
  r1: roca({ w: 100, h: 40, sem: 3, techo: 0.34, bloques: [[-0.06, 0.8, 1], [0.24, 0.52, 0.62, 0.1], [-0.36, 0.4, 0.5, 0.06]] }), r4: roca({ w: 132, h: 40, sem: 6, planos: 11, techo: 0.42, bloques: [[-0.03, 0.96, 1], [0.36, 0.36, 0.5, 0.12], [-0.41, 0.3, 0.62, 0.08]] }), r2: roca({ w: 56, h: 30, sem: 21, planos: 9, techo: 0.4, bloques: [[-0.08, 0.74, 1], [0.26, 0.5, 0.55, 0.12]] }), r3: roca({ w: 34, h: 15, sem: 14, planos: 8, techo: 0.5 }),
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
