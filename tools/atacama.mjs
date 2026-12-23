// node tools/atacama.mjs  Rebuilds hooks/atacama-relieve.ts: the volcano, the hills, the salt flat with its lagoon,
// the observatory and the Milky Way, simulated or modelled in 3D and traced as flat outlines. Takes about 8 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compacto } from '../hooks/comun.ts'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, extiende, fbm, muestra, mulberry, proyecta, relieve, roca, ruido, suave } from './terreno.mjs'

// ---------- Relief ----------

const INC = 0.3
// Low light from the left, slightly in front.
const L = (() => { const v = [-0.8, 0.42, 0.46], m = Math.hypot(...v); return v.map(q => q / m) })()
const trasChat = x => suave((x - 430) / 90) * suave((1180 - x) / 90)

function campos(cfg) {
  const t = relieve(cfg.rel), { W, N, h, flujo, cel, X0 } = t, sem = cfg.rel.sem
  const nr = ruido(sem + 80), nr2 = ruido(sem + 81), er = cfg.escRug ?? 1
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) { const x = X0 + i * cel, z = j * cel; const k = cfg.liso?.(x, z) ?? 1; h[j * W + i] += k * cfg.rug * (fbm(nr, x / (17 * er), z / (24 * er), 3, 0.55) + 0.8 * (0.5 - Math.abs(fbm(nr2, x / (34 * er), z / (60 * er), 2)) * 2)) }
  const p = proyecta(t, cfg.vista), H = p.H
  const hs = desenfoque(h, W, N, 1), ancho = desenfoque(h, W, N, 9), fino = desenfoque(h, W, N, 2), masa = desenfoque(h, W, N, cfg.masa ?? 6)
  const der = (f, i, j) => [(f[j * W + Math.min(W - 1, i + 1)] - f[j * W + Math.max(0, i - 1)]) / (2 * cel), (f[Math.min(N - 1, j + 1) * W + i] - f[Math.max(0, j - 1) * W + i]) / (2 * cel)]
  // A weak fill from the right keeps the gullies readable on the shaded side.
  const lum = (f, i, j) => { const [gx, gz] = der(f, i, j), n = Math.hypot(gx, gz, 1); return (-gx * L[0] + L[1] - gz * L[2]) / n + 0.3 * Math.max(0, (-gx * 0.75 + 0.35 - gz * 0.55) / n) }
  const luz = new Float32Array(W * N), conc = new Float32Array(W * N), pend = new Float32Array(W * N), somb = new Float32Array(W * N), cauce = new Float32Array(W * N)
  const lh = Math.hypot(L[0], L[2]), [dx, dz] = [L[0] / lh, L[2] / lh]
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    const c = j * W + i
    luz[c] = 0.52 * lum(hs, i, j) + 0.48 * lum(masa, i, j)
    pend[c] = Math.hypot(...der(fino, i, j)); conc[c] = ancho[c] - fino[c]; cauce[c] = Math.log2(1 + flujo[c] / 20)
    let o = 0
    for (let k = 2; k < 100; k += 2) { const X = Math.round(i + k * dx), Z = Math.round(j + k * dz); if (X < 0 || X >= W || Z < 0 || Z >= N) break; o = Math.max(o, h[Z * W + X] - h[c] - (k * cel * L[1]) / lh) }
    somb[c] = suave(o / (cfg.penumbra ?? 10))
  }
  const sombS = desenfoque(somb, W, N, 1), cauceS = desenfoque(cauce, W, N, 1)
  const nT = ruido(sem + 40), nE = ruido(sem + 60), lim = (v, a, b) => Math.max(a, Math.min(b, v))
  const nuevo = () => new Float32Array(W * H).fill(NaN), tono = nuevo(), nieve = nuevo(), estr = nuevo()
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const z = p.zi[q * W + i]; if (z < 0) continue
    const m = f => muestra(f, W, N, i, z), alt = m(h), x = X0 + i * cel, y = cfg.vista.Y0 + q * cfg.vista.paso, c = q * W + i
    tono[c] = m(luz) * (1 - 0.62 * m(sombS)) - 0.01 * (cfg.conc ?? 1) * lim(m(conc), -12, 12)
    nieve[c] = -alt / (cfg.hmax ?? 300) - (cfg.surco ?? 0.02) * lim(m(conc), -12, 9) - 0.03 * lim(m(cauceS), 0, 5) + 0.09 * fbm(nT, x / 30, y / 24, 3) + (cfg.sesgo?.(x, m(luz), z * cel) ?? 0)
    if (cfg.llano) tono[c] += cfg.llano * suave((0.34 - m(pend)) / 0.3)
    const capa = alt + (cfg.buza ?? 0.17) * x + (cfg.onda ?? 20) * fbm(nE, x / 210, y / 210, 2), g = cfg.grosor ?? 1
    estr[c] = 0.6 * Math.sin(capa / (6.2 * g)) + 0.5 * Math.sin(capa / (10.4 * g) + 1) + 0.45 * fbm(nT, x / 80, y / 34, 2) - 0.6 * suave(((cfg.pendE ?? 1.05) - m(pend)) / 0.4)
  }
  const huella = cfg.camino && caminoEn(cfg, masa, W, N, cel, X0)
  return { huella, W, H, tono, nieve, estr, perfil: p.perfil, X0, Y0: cfg.vista.Y0, paso: cfg.vista.paso }
}

function caminoEn(cfg, h, W, N, cel, X0) {
  const { Yb, inc, zc } = cfg.vista, pts = []
  const c = cfg.camino
  for (let i = 0; i < c.length - 1; i++) for (let k = 0; k < 5; k++) { const g = q => c[Math.min(c.length - 1, Math.max(0, q))], t = k / 5, [a, b, d, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; pts.push([0, 1].map(q => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t ** 3))) }
  const p = pts.map(([x, z]) => [x, Yb - h[Math.round(z / cel) * W + Math.round((x - X0) / cel)] * Math.cos(inc) + (z - zc) * Math.sin(inc)])
  const s = p.map((q, i) => [q[0], (p[Math.max(0, i - 1)][1] + 2 * q[1] + p[Math.min(p.length - 1, i + 1)][1]) / 4])
  const l = s.filter((_, i) => i % 2 === 0), borde = (g, dy) => l.map(([x, y], i) => [x, y + g * (0.35 + (1.15 * i) / l.length) + dy]), f = q => q.map(v => Math.round(v * 10) / 10).join(' ')
  const banda = (a, b) => 'M' + [...a, ...b.reverse()].map(f).join('L') + 'Z'
  return { via: banda(borde(-1, 0), borde(1, 0)), talud: banda(borde(-2.1, -0.3), borde(-1, 0)) }
}
function trazos(cfg) {
  const f = campos(cfg), { W, H, X0, Y0, paso } = f, fc = cfg.chat ?? 1
  const lejos = y => Math.max(0, (y - cfg.bruma) / 100)
  const op = (a, t) => ({ X0, Y0, paso, esc: 1, tol: ([x, y]) => (t + 2 * lejos(y)) * (1 + 0.5 * fc * trasChat(x)), areaMin: ([x, y]) => a * (1 + 7 * lejos(y)) * (1 + 1.3 * fc * trasChat(x)) })
  const tapado = (v, neutro) => { const o = v.slice(); for (let i = 0; i < W; i++) { const y1 = cfg.tapa(X0 + i * paso), q1 = Math.round((y1 - Y0) / paso); const oculto = f.perfil[i] > y1 - 3; for (let q = 0; q < H; q++) if (oculto) o[q * W + i] = neutro; else if (q > q1) o[q * W + i] = o[q1 * W + i] } return o }
  // The last px under a crest face away and darken its edge: they take the tone from below.
  const sinFilo = v => { const o = v.slice(), k = cfg.filo ?? 4; for (let i = 0; i < W; i++) { const q0 = Math.max(0, Math.round((f.perfil[i] - Y0) / paso)); for (let q = q0; q < Math.min(H, q0 + k); q++) o[q * W + i] = o[Math.min(H - 1, q0 + k) * W + i] } return o }
  const prep = (v, neutro) => tres(extiende(tapado(v, neutro), W, H), W, H)
  const vis = v => { const o = []; for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) { const T = cfg.tapa(X0 + i * paso); if (!Number.isNaN(f.tono[q * W + i]) && Y0 + q * paso < T && f.perfil[i] < T - 3) o.push(v[q * W + i]) } return o.sort((a, b) => a - b) }
  const tono = prep(sinFilo(f.tono), 0.5), nieve = prep(f.nieve, 9), estr = prep(f.estr, 0)
  const vt = vis(tono), cu = (v, p) => v[Math.min(v.length - 1, Math.floor(v.length * p))]
  const capa = (v, n, s, a, t) => aTrazo(contornos(v, W, H, n, s), op(a, t))
  const per = [...f.perfil].map((y, i) => [X0 + i * paso, Math.min(cfg.fin, Math.max(Y0, y))])
  const silueta = aTrazo([[...per, [per.at(-1)[0], cfg.fin], [per[0][0], cfg.fin]]], { X0: 0, Y0: 0, paso: 1, esc: 1, tol: () => cfg.tolS ?? 0.75, areaMin: () => 0 })
  const r = { silueta, sombra: cfg.sombra.map(p => capa(tono, cu(vt, p), 1, cfg.area, cfg.tol)), luz: cfg.luz.map(p => capa(tono, cu(vt, p), -1, cfg.area, cfg.tol)) }
  if (f.huella) r.huella = f.huella
  if (cfg.nieve) r.nieve = capa(nieve, cu(vis(nieve), cfg.nieve), 1, cfg.areaN ?? 30, cfg.tolN ?? 1)
  if (cfg.estr) r.estratos = capa(estr, cfg.estr, -1, cfg.areaE ?? 60, cfg.tolE ?? 1.1)
  return r
}

// ---------- Shapes ----------

// Cone with a concave profile, a truncated summit and a sunken crater.
const cono = ({ x: cx, z: cz, h: top, r = 26, s = 0.8, L: K = 560, hoyo = 14, sem = 1, giba = 0 }) => {
  const n = ruido(sem)
  return (x, z) => {
    const a = Math.atan2(z - cz, x - cx), d0 = Math.hypot(x - cx, z - cz)
    const borde = r * (1 + 0.22 * n(Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3 + 5))
    const d = d0 - borde, labio = 5 * n(Math.cos(a) * 2 + 9, Math.sin(a) * 2)
    if (d <= 0) return top + labio - hoyo * suave(-d / (borde * 0.7))
    return top + labio * Math.exp(-d / 40) - s * K * (1 - Math.exp(-d / K)) * (1 + 0.1 * n(Math.cos(a) * 1.1, Math.sin(a) * 1.1)) + giba * Math.exp(-(((d - 150) / 90) ** 2)) * suave(Math.cos(a - 2.6))
  }
}
const tope = (...fs) => (x, z) => Math.max(...fs.map(f => f(x, z)))

const VOL = {
  rel: { X0: -60, X1: 1100, D: 560, cel: 2, sem: 31, amp: 9, esc: 70, pasos: 34, K: 0.12, talud: 1.5, m: 0.5, dif: 0.06, A0: 1.2, arr: 10, piso: -60,
    forma: tope(cono({ x: 296, z: 250, h: 348, r: 30, s: 0.86, L: 520, sem: 4 }), cono({ x: 742, z: 170, h: 150, r: 62, s: 0.62, L: 380, hoyo: 22, sem: 9 })) },
  vista: { Y0: 330, Y1: 760, Yb: 700, inc: INC, zc: 250, paso: 2 }, rug: 2.5, masa: 7, hmax: 300, bruma: 600, fin: 740,
  sombra: [0.2, 0.42], luz: [0.72, 0.9], area: 150, tol: 1.75, nieve: 0.026, surco: 0.05, areaN: 14, tolN: 0.8, sesgo: (x, l) => 0.2 * suave((l - 0.35) / 0.4) + (x > 600 ? 2 : 0), tapa: () => 700,
}
const LEJ = {
  rel: { X0: 480, X1: 1660, D: 380, cel: 2, sem: 47, amp: 10, esc: 70, pasos: 26, K: 0.12, talud: 1.6, m: 0.5, dif: 0.08, A0: 1.2, arr: 14, piso: -40,
    forma: tope(cono({ x: 1010, z: 130, h: 118, r: 20, s: 0.62, L: 300, sem: 14 }), cono({ x: 1150, z: 180, h: 76, r: 34, s: 0.5, L: 260, sem: 15 }), cono({ x: 1590, z: 150, h: 134, r: 30, s: 0.6, L: 330, sem: 16 }), cono({ x: 880, z: 200, h: 58, r: 30, s: 0.45, L: 240, sem: 18 })) },
  vista: { Y0: 540, Y1: 740, Yb: 690, inc: INC, zc: 150, paso: 2 }, rug: 2, bruma: 640, fin: 730, sombra: [0.35], luz: [0.72], area: 260, tol: 2.3, tapa: () => 704,
}
// Observatory hill: rounded summit, spurs that come down and one terrace per building.
const LOMAS = [
  { p: [[1262, 182, 143], [1300, 186, 149], [1352, 186, 153], [1404, 184, 149], [1446, 178, 141]], s: 0.74, r: 78 },
  { p: [[1262, 182, 143], [1216, 190, 111], [1168, 196, 85], [1120, 190, 76], [1066, 186, 44], [1000, 180, 18]], s: 0.62, r: 24 },
  { p: [[1296, 204, 143], [1288, 262, 112], [1262, 322, 66], [1236, 390, 8]], s: 0.72, r: 26 },
  { p: [[1392, 206, 145], [1412, 272, 106], [1400, 336, 62], [1416, 400, 14]], s: 0.76, r: 26 },
  { p: [[1444, 192, 140], [1490, 244, 104], [1512, 316, 58], [1540, 390, 8]], s: 0.74, r: 26 },
  { p: [[1446, 178, 141], [1494, 166, 118], [1540, 156, 112], [1586, 150, 116], [1640, 150, 96], [1700, 150, 70]], s: 0.68, r: 30 },
  { p: [[1586, 160, 112], [1566, 230, 78], [1580, 310, 30]], s: 0.74, r: 22 },
]
const TERRAZAS = [[1352, 188, 46, 40, 152.5], [1277, 182, 21, 20, 145.5], [1303, 220, 24, 17, 147], [1412, 196, 20, 18, 146.5], [1440, 178, 9, 9, 142.5]]
const nx = ruido(630)
const CERRO = {
  rel: { X0: 860, X1: 1660, D: 460, cel: 2, sem: 150, amp: (x, z, v) => 15 * suave((v + 10) / 50) * suave((146 - v) / 46), esc: 74, pasos: 30, K: 0.11, talud: 1.3, m: 0.5, dif: 0.09, A0: 1.6, arr: 14, piso: -110,
    forma: (x, z) => {
      let v = -1e9
      for (const { p, s, r } of LOMAS) for (let k = 1; k < p.length; k++) { const [a, b] = [p[k - 1], p[k]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); v = Math.max(v, a[2] + t * (b[2] - a[2]) - s * (Math.sqrt(d * d + r * r) - r)) }
      return v - 90 * (1 - suave((x - 880) / 170))
    },
    fijo: (x, z, h) => { for (const [cx, cz, rx, rz, y] of TERRAZAS) { const q = Math.hypot((x - cx) / rx, (z - cz) / rz) * (1 + 0.1 * nx(x / 19, z / 15)), k = 1 - suave((q - 0.86) / 0.42); h = h * (1 - k) + (y + 0.5 * nx(x / 12, z / 9)) * k } return h } },
  liso: (x, z) => 0.25 + 0.75 * suave((Math.hypot((x - 1350) / 100, (z - 195) / 55) - 0.8) / 0.5),
  llano: 0.4,
  camino: [[1298, 226], [1266, 230], [1232, 238], [1196, 250], [1156, 264], [1112, 284], [1066, 306], [1010, 334]],
  vista: { Y0: 520, Y1: 780, Yb: 697, inc: INC, zc: 170, paso: 2 }, rug: 2.6, escRug: 1.2, masa: 6, bruma: 660, fin: 740, sombra: [0.17, 0.4], luz: [0.7, 0.9], area: 80, tol: 1.4, filo: 3, tapa: () => 716,
}
const BASES = TERRAZAS.map(([, z, , , y]) => +(697 - y * Math.cos(INC) + (z - 170) * Math.sin(INC)).toFixed(1))
// Cordillera de la Sal: tilted ridges of different sizes, deeply furrowed.
const LOMOS = [[-40, 60, 60, 120, 40], [38, 108, 34, 84, 30], [96, 66, 62, 74, 34], [176, 112, 40, 96, 26], [250, 60, 48, 90, 34], [352, 78, 96, 118, 48], [428, 116, 56, 110, 30], [520, 62, 50, 120, 36], [604, 100, 30, 110, 24], [706, 58, 40, 130, 30], [800, 96, 22, 120, 22], [900, 64, 26, 130, 26], [1010, 90, 14, 110, 20], [1090, 60, 18, 110, 20]]
const SAL = {
  rel: { X0: -60, X1: 1180, D: 240, cel: 2, sem: 85, amp: (x, z, v) => 16 * suave((v + 14) / 30), esc: 34, pasos: 30, K: 0.17, talud: 1.9, m: 0.5, dif: 0.03, A0: 0.8, arr: 22, piso: -12,
    forma: (x, z) => { let v = -20; for (const [cx, cz, h, w, d] of LOMOS) { const u = x - cx, k = (z - cz) + 0.35 * u, q = Math.hypot(u / (u < 0 ? w * 1.25 : w * 0.7), k / d); v = Math.max(v, h * 1.1 * (1 - q ** 1.15)) } return v } },
  vista: { Y0: 580, Y1: 780, Yb: 702, inc: INC, zc: 56, paso: 2 }, rug: 2.5, escRug: 0.8, masa: 3, bruma: 700, fin: 748, sombra: [0.24, 0.45], luz: [0.7, 0.9], area: 80, tol: 1.5, estr: 0.9, areaE: 26, tolE: 0.9, buza: 0.3, onda: 16, grosor: 0.5, pendE: 0.5, tapa: () => 736,
}

// ---------- Salt flat ----------

const LUZ_ROCA = [-0.76, 0.56, 0.32]
function suelo() {
  const X0 = -40, Y0 = 702, paso = 2, W = 841, H = 151, NIVELES = 24
  const [n1, n2, n3, n4, n5, n6] = [101, 102, 103, 104, 105, 106].map(ruido)
  const campo = f => { const o = new Float32Array(W * H); for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) { const x = X0 + i * paso, y = Y0 + q * paso, z = 1280 / (y - 680), u = ((x - 800) * z) / 800; o[q * W + i] = f(u, z, x, y) } return tres(o, W, H) }
  const B = campo((u, z, x, y) => { const l = Math.log(z); return Math.hypot((u - 9.2) / (u < 9.2 ? 8 : 5.3), (l - 2.65) / (l < 2.65 ? 0.56 : 0.7)) + 0.36 * fbm(n1, u / 3.4 + 3, l * 4, 3, 0.45) + 0.06 * fbm(n2, u / 0.9, l * 14, 2) + 0.9 * suave((900 - x) / 130) + 0.9 * suave((y - 826) / 26) + 0.9 * suave((728 - y) / 14) })
  const RAS = campo((u, z) => fbm(n3, u / 1.5, z / 2.6, 3, 0.6)), RAS2 = campo((u, z) => fbm(n6, u / 3.2, z / 6, 3, 0.62))
  const suma = (a, b, k) => a.map((v, i) => v + k * b[i])
  const orden = v => [...v].sort((a, b) => a - b), cu = (o, p) => o[Math.min(o.length - 1, Math.floor(o.length * p))]
  const curva = (v, n, s, a, t) => aTrazo(contornos(v, W, H, n, s), { X0, Y0, paso, esc: 1, curva: true, tol: ([x, y]) => t * (0.55 + (y - 710) / 130) * (1 + 0.6 * trasChat(x)), areaMin: ([x, y]) => a * (0.3 + (y - 705) / 70) * (1 + trasChat(x)) })
  const LAG = { agua: [], barro: [], costra: [], halo: [] }
  const oB = orden(B)
  for (let k = 0; k < NIVELES; k++) {
    const t = 0.27 + 0.72 * (k / (NIVELES - 1)) ** 1.08
    LAG.agua.push(curva(B, t, 1, 14, 0.55))
    LAG.barro.push(curva(suma(B, RAS, 0.06), t + 0.045, 1, 14, 0.8))
    LAG.costra.push(curva(suma(B, RAS, 0.26), t + 0.11, 1, 12, 0.8))
    LAG.halo.push(curva(suma(B, RAS2, 0.6), t + 0.24, 1, 40, 1.2))
  }
  // Ground: gentle swells lit from the left, and salt patches that thin out toward the front.
  const alt = (u, z) => 1.1 * fbm(n4, u / 2.8, z / 1.7, 3, 0.4)
  const T = campo((u, z, x, y) => { const e = 0.05; return suave((y - 710) / 22) * (((alt(u + e, z) - alt(u - e, z)) / (2 * e)) * 0.9 - ((alt(u, z + e) - alt(u, z - e)) / (2 * e)) * 0.4 + 0.05 * fbm(n2, u / 0.5, z / 0.8, 2)) })
  const S = campo((u, z, x, y) => fbm(n5, u / 4.4, z / 4.6, 4, 0.5) + 0.32 * suave((y - 706) / 14) * suave((850 - y) / 110) - 0.35 * suave((y - 830) / 120) - 0.3 * suave((716 - y) / 12))
  // Polygonal salt ridges, only where there is salt.
  function costras(donde, sem, lejos) {
    const r = mulberry(sem), S0 = []
    for (let k = 0; k < 9000; k++) { const z = 6 + r() * 11, u = (r() * 2 - 1) * (1.02 * z); if (S0.every(o => Math.hypot(o[0] - u, o[1] - z) > lejos + 0.45 * r())) S0.push([u, z]) }
    const corta = (pol, a, b) => { const [mx, my, nx, ny] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0] - a[0], b[1] - a[1]], f = p => (p[0] - mx) * nx + (p[1] - my) * ny, o = []; pol.forEach((p, i) => { const q = pol[(i + 1) % pol.length], [s, t] = [f(p), f(q)]; if (s <= 0) o.push(p); if (s < 0 !== t < 0 && s !== t) { const k = s / (s - t); o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]) } }); return o }
    const vistos = new Set(), g = ['', '', '']
    const pr = ([u, z]) => { const U = u + 0.12 * n2(u * 1.7, z * 1.7), Z = z + 0.12 * n2(u * 1.7 + 30, z * 1.7); return [Math.round(800 + (800 * U) / Z), Math.round(680 + 1280 / Z)] }
    const en = (f, x, y) => { const i = Math.round((x - X0) / paso), q = Math.round((y - Y0) / paso); return i < 0 || q < 0 || i >= W || q >= H ? 9 : f[q * W + i] }
    for (const c of S0) {
      let pol = [[c[0] - 2, c[1] - 2], [c[0] + 2, c[1] - 2], [c[0] + 2, c[1] + 2], [c[0] - 2, c[1] + 2]]
      for (const o of S0) if (o !== c && Math.abs(o[0] - c[0]) < 2.6 && Math.abs(o[1] - c[1]) < 2.6) pol = corta(pol, c, o)
      pol.forEach((p, i) => {
        const q = pol[(i + 1) % pol.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = m.map(v => v.toFixed(2)).join()
        if (vistos.has(k) || m[1] < 6 || m[1] > 16) return
        vistos.add(k)
        const [a, b] = [pr(p), pr(q)], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2
        if (x < -20 || x > 1620 || Math.hypot(a[0] - b[0], a[1] - b[1]) < 6) return
        if (!donde(en, a, b, [x, y])) return
        g[y > 812 ? 0 : y > 784 ? 1 : 2] += `M${a[0]} ${a[1]}l${b[0] - a[0]} ${b[1] - a[1]}`.replace(' -', '-')
      })
    }
    return g
  }
  const oT = orden(T), oS = orden(S)
  // Track with two ruts, in perspective.
  const EJE = [[3.9, -1.75], [5, -2.05], [7.1, -2.3], [9, -2.2], [11.6, -1.5], [15, -0.3], [20, 1.6], [26, 4.6], [33, 9.2], [42, 16]]
  const ejeU = z => { const i = Math.min(EJE.length - 1, Math.max(1, EJE.findIndex(p => p[0] >= z))), g = k => EJE[Math.min(EJE.length - 1, Math.max(0, k))], [p0, p1, p2, p3] = [g(i - 2), g(i - 1), g(i), g(i + 1)], t = (z - p1[0]) / (p2[0] - p1[0]); const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0] || 1) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0] || 1) * (p2[0] - p1[0]); return (2 * t ** 3 - 3 * t * t + 1) * p1[1] + (t ** 3 - 2 * t * t + t) * m1 + (-2 * t ** 3 + 3 * t * t) * p2[1] + (t ** 3 - t * t) * m2 }
  const franja = (off, an, ruge = 0.05) => {
    const a = [], b = []
    for (let y = 1004; y >= 712; y -= y > 800 ? 10 : y > 745 ? 5 : 2.5) { const z = 1280 / (y - 680), c = ejeU(z) + off, p = u => [Math.round((800 + (800 * u) / z) * 10) / 10, y]; a.push(p(c - an / 2 + ruge * n2(z * 2.1 + off * 9, 3))); b.push(p(c + an / 2 + ruge * n2(z * 1.8 + off * 7, 9))) }
    const pts = [...a, ...b.reverse()]
    return aTrazo([pts], { X0: 0, Y0: 0, paso: 1, esc: 1, curva: true, tol: () => 0.5, areaMin: () => 0 })
  }
  const chispas = () => { const r = mulberry(909), o = []; while (o.length < 92) { const x = 880 + r() * 740, y = 726 + r() * 108, b = B[Math.round((y - Y0) / paso) * W + Math.round((x - X0) / paso)], k = Math.ceil((NIVELES - 1) * Math.max(0, (b - 0.27) / 0.72)); if (k > 0 && k < NIVELES + 3) o.push([Math.round(x), Math.round(y), k]) } return o }
  return {
    LAGUNA: { ...LAG, chispas: chispas(), grietas: costras((en, a, b, m) => en(B, ...m) < 1.02 && a[0] > 860, 41, 1.25).join('') }, SUELO: {
      sombra: curva(T, cu(oT, 0.18), 1, 420, 2.6), luz: curva(T, cu(oT, 0.84), -1, 420, 2.6),
      sal: curva(S, cu(oS, 0.72), -1, 170, 2.1), sal2: curva(S, cu(oS, 0.89), -1, 200, 2.2),
      costras: costras((en, ...p) => p.some(q => en(S, ...q) >= cu(oS, 0.72)), 77, 0.72),
      via: franja(0, 0.95), rodadas: franja(-0.27, 0.17, 0.03) + franja(0.27, 0.17, 0.03),
    },
    ROCAS: {
      a: roca({ luz: LUZ_ROCA, liso: true, w: 100, h: 42, sem: 3, techo: 0.34, bloques: [[-0.06, 0.8, 1], [0.24, 0.52, 0.62, 0.1], [-0.36, 0.4, 0.5, 0.06]] }),
      b: roca({ luz: LUZ_ROCA, liso: true, w: 56, h: 26, sem: 21, planos: 9, techo: 0.4, bloques: [[-0.08, 0.74, 1], [0.26, 0.5, 0.55, 0.12]] }),
      c: roca({ luz: LUZ_ROCA, liso: true, w: 30, h: 13, sem: 14, planos: 8, techo: 0.5 }),
    },
  }
}

// ---------- Observatory ----------

function observatorio() {
  const T = 0.24, [st, ct] = [Math.sin(T), Math.cos(T)]
  const BLANCO = ['#393150', '#4a4163', '#625879', '#847a96', '#aba0b3', '#d2c7cd', '#f2e7df']
  const MURO = ['#2e2741', '#3b324e', '#4e4461', '#6b5f7a', '#8c8094', '#ada1aa', '#cdc1c0']
  const CORTES = [-0.4, -0.08, 0.2, 0.45, 0.66, 0.86]
  const tono = n => { const m = Math.hypot(...n), v = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / m; return CORTES.filter(c => v > c).length }
  const f1 = v => +v.toFixed(1)
  const trazo = pts => { const q = pts.map(p => p.map(f1)); return `M${q[0][0]} ${q[0][1]}L${q.slice(1).map(p => p.join(' ')).join('L')}Z` }

  // Coordinates from the base of each piece: x to the right, y up, z toward the viewer.
  function taller(X, Y) {
    const P = ([x, y, z]) => [X + x, Y - y * ct + z * st]
    const capas = []
    const cara = (pts, color, op) => { const u = capas.at(-1), d = trazo(pts.map(P)); if (u && u.color === color && u.op === op) u.d += d; else capas.push({ d, color, op }) }
    const grupo = lista => { const m = new Map(); for (const [pts, c] of lista) { if (!m.has(c)) m.set(c, []); m.get(c).push(pts) } for (const [c, l] of [...m].sort()) l.forEach(p => cara(p, c)) }
    const linea = (pts, color, ancho, op) => capas.push({ d: 'M' + pts.map(p => P(p).map(f1).join(' ')).join('L'), linea: color, ancho, op })
    return { P, capas, cara, grupo, linea }
  }
  const aro = (R, y, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const f = a + ((b - a) * i) / n; return [R * Math.sin(f), y, R * Math.cos(f)] })
  const vuelta = (R, y, n = 20) => aro(R, y, 0, 2 * Math.PI, n).slice(0, -1)
  const FRENTE = Math.PI / 2 + 0.24

  function cilindro(t, R, y0, y1, n, ramp, giro = 0) {
    t.cara([...aro(R, y1, -Math.PI / 2, Math.PI / 2, n), ...aro(R, y0, -Math.PI / 2, Math.PI / 2, n).reverse()], ramp[2])
    const l = [], an = i => -Math.PI / 2 + (Math.PI * i) / n, c = i => tono([Math.sin((an(i) + an(i + 1)) / 2), 0, Math.cos((an(i) + an(i + 1)) / 2)])
    for (let i = 0; i < n; ) { let j = i + 1; while (j < n && c(j) === c(i)) j++; if (c(i) !== 2) l.push([[...aro(R, y1, an(i), an(j), j - i), ...aro(R, y0, an(i), an(j), j - i).reverse()], ramp[c(i)]]); i = j }
    t.grupo(l)
  }
  // Dome of gores and rings; every panel takes the tone of its normal.
  function cupula(t, R, y0, gajos, anillos, giro, ramp) {
    const p = (f, e) => [R * Math.cos(e) * Math.sin(f), y0 + R * Math.sin(e), R * Math.cos(e) * Math.cos(f)], l = []
    const limbo = []; for (let k = 0; k <= 18; k++) { const a = Math.PI * (k / 18); limbo.push([-R * Math.cos(a), y0 + R * Math.sin(a) * ct, R * Math.sin(a) * -st]) }
    t.cara([...limbo, ...aro(R, y0, -Math.PI / 2, Math.PI / 2, 8).reverse()], ramp[2])
    for (let i = 0; i < gajos; i++) for (let j = 0; j < anillos.length - 1; j++) {
      const a = giro + (2 * Math.PI * i) / gajos, b = a + (2 * Math.PI) / gajos, [e0, e1] = [anillos[j], anillos[j + 1]], m = [(a + b) / 2, (e0 + e1) / 2]
      const n = [Math.cos(m[1]) * Math.sin(m[0]), Math.sin(m[1]), Math.cos(m[1]) * Math.cos(m[0])]
      if (n[2] * ct + n[1] * st < 0.02) continue
      const c = e1 > 1.55 ? [p(a, e0), p(b, e0), [0, y0 + R, 0]] : [p(a, e0), p(b, e0), p(b, e1), p(a, e1)]
      if (tono(n) === 2) continue
      l.push([c, ramp[tono(n)]])
    }
    t.grupo(l)
  }
  // Strip of fixed width that climbs the dome over the zenith: the slit and its shutters.
  const LIMBO = Math.PI / 2 + 0.24
  function franja(R, y0, f, d0, d1, e0, e1, n = 8) {
    const dir = [Math.sin(f), Math.cos(f)], lado = [Math.cos(f), -Math.sin(f)]
    const pt = (d, e) => { const r = Math.sqrt(Math.max(0, R * R - d * d)), c = r * Math.cos(e), s = r * Math.sin(e); return [dir[0] * c + lado[0] * d, y0 + s, dir[1] * c + lado[1] * d] }
    const es = Array.from({ length: n + 1 }, (_, i) => e0 + ((e1 - e0) * i) / n)
    return [...es.map(e => pt(d0, e)), ...es.reverse().map(e => pt(d1, e))]
  }
  function caja(t, { x, z, w, d, h, giro, ramp, y = 0 }) {
    const [c, s] = [Math.cos(giro), Math.sin(giro)], q = (a, b, k) => [x + a * c + b * s, y + k, z - a * s + b * c]
    const [w2, d2] = [w / 2, d / 2]
    const frente = (a0, a1, k0, k1, col) => t.cara([q(a0 * w2, d2, k0 * h), q(a1 * w2, d2, k0 * h), q(a1 * w2, d2, k1 * h), q(a0 * w2, d2, k1 * h)], col)
    const costado = (b0, b1, k0, k1, col) => { const sg = giro > 0 ? -1 : 1; t.cara([q(sg * w2, b0 * d2, k0 * h), q(sg * w2, b1 * d2, k0 * h), q(sg * w2, b1 * d2, k1 * h), q(sg * w2, b0 * d2, k1 * h)], col) }
    costado(-1, 1, 0, 1, ramp[tono([(giro > 0 ? -1 : 1) * c, 0, (giro > 0 ? 1 : -1) * s])])
    frente(-1, 1, 0, 1, ramp[tono([s, 0, c])])
    t.cara([q(-w2, -d2, h), q(w2, -d2, h), q(w2, d2, h), q(-w2, d2, h)], ramp[tono([0, 1, 0]) + 1])
    return { frente, costado, q }
  }
  const sombra = (t, x, z, r, h) => { const k = h * 1.05, [dx, dz] = [0.87 * k, -0.5 * k], b = vuelta(r, 0, 18).map(p => [p[0] + x, 0, p[2] + z]); const o = [...b.filter((_, i) => i >= 11 || i <= 2), ...b.filter((_, i) => i > 2 && i < 11)]; t.cara([...b.slice(9, 18), ...b.slice(0, 1), ...b.slice(0, 10).map(p => [p[0] + dx, 0, p[2] + dz])], '#1d1226', 0.42) }

  const AMBAR = '#ffc37a', OSCURO = '#1c1328'

  // Main telescope.
  const MX = 1352, MY = BASES[0], R = 27, H = 21, FR = -0.3
  const sm = taller(MX, MY)
  sombra(sm, 0, 0, 27, 40)
  const g = taller(MX, MY)
  g.cara(vuelta(30, 0.1), '#8a5a4c', 0.55)
  cilindro(g, 25, 0, H, 12, MURO)
  // Plinth, vents and door.
  g.cara([...aro(25.2, 3, -1.55, 1.55, 8), ...aro(25.2, 0, -1.55, 1.55, 8).reverse()], '#241a35', 0.4)
  const vano = (a, y0, y1, an, c, op) => g.cara([...aro(25.2, y1, a - an, a + an, 1), ...aro(25.2, y0, a - an, a + an, 1).reverse()], c, op)
  for (const a of [-1.08, -0.8, -0.52, 0.3, 0.58, 0.86, 1.14]) for (const y of [7, 11.2]) vano(a, y, y + 3.4, 0.095, '#241a35', 0.85)
  vano(-0.1, 0, 8.4, 0.13, '#241a35'); vano(-0.1, 0, 7.6, 0.1, '#7d4a45')
  vano(-0.1, 9.4, 10.6, 0.05, AMBAR)
  // Catwalk.
  g.cara([...aro(25.2, H, -1.55, 1.55, 8), ...aro(25.2, H - 3.4, -1.55, 1.55, 8).reverse()], '#1c1328', 0.42)
  g.cara(vuelta(31, H), '#a89daf'); g.cara([...aro(31, H, -FRENTE, FRENTE, 12), ...aro(31, H - 1.5, -FRENTE, FRENTE, 12).reverse()], '#4e4461')
  g.cara([...aro(31, H, -FRENTE, -0.35, 5), ...aro(31, H - 1.5, -FRENTE, -0.35, 5).reverse()], '#8c8094')
  cilindro(g, R, H, H + 2.6, 12, BLANCO)
  const Y0 = H + 2.6
  cupula(g, R, Y0, 16, [0, 0.42, 0.84, 1.24, 1.5708], FR + Math.PI / 16, BLANCO)
  const base = g.capas.splice(0)
  // Two curved shutters on rails with the slit between them.
  const hojas = abre => {
    const o = taller(MX, MY), W = 0.5 + abre * 6.4, A = 5.4
    o.cara(franja(R + 1.2, Y0, FR, -W - A - 1.1, W + A + 1.1, 0.03, LIMBO), '#4a4163')
    o.cara(franja(R + 1.2, Y0, FR, -W - A - 1.1, -W - A, 0.03, LIMBO), '#aba0b3')
    const es = [0.05, 0.5, 0.92, 1.32, LIMBO]
    for (const [s, k] of [[-1, 0], [1, 0]]) for (let i = 0; i < es.length - 1; i++) { const m = (es[i] + es[i + 1]) / 2, sd = s * 0.22, n = [Math.cos(m) * Math.sin(FR + sd), Math.sin(m), Math.cos(m) * Math.cos(FR + sd)]; o.cara(franja(R + 1.5, Y0, FR, s < 0 ? -W - A : W, s < 0 ? -W : W + A, es[i], es[i + 1] - 0.035, 2), BLANCO[Math.min(5, tono(n))]) }
    o.cara(franja(R + 1.2, Y0, FR, -W, W, 0.03, LIMBO), abre ? '#2a1420' : OSCURO)
    if (abre) {
      o.cara(franja(R + 0.6, Y0, FR, -W, W, 0.03, 0.62), '#8a3f30'); o.cara(franja(R + 0.6, Y0, FR, -W, W, 0.03, 0.3), '#e08a4c')
      const c = [Math.sin(FR) * 20, Math.cos(FR) * 20], lado = [Math.cos(FR), -Math.sin(FR)], q = (d, y) => [c[0] + lado[0] * d, Y0 + y, c[1] + lado[1] * d]
      for (const [a, b] of [[-4.6, -3.6], [4.6, 3.6], [-4.6, 0], [4.6, 0]]) o.linea([q(a, 5), q(b, 17.5)], '#f0c08a', 0.7)
      o.cara([q(-4.8, 17.2), q(4.8, 17.2), q(4.8, 19.2), q(-4.8, 19.2)], '#ffe0b0'); o.cara([q(-5.4, 3.6), q(5.4, 3.6), q(5, 6), q(-5, 6)], '#5a3340')
    }
    return o.capas
  }
  const b2 = taller(MX, MY)
  const baranda = (Rb, y, a, b, n) => { for (let i = 0; i <= n; i++) { const f = a + ((b - a) * i) / n; b2.linea([[Rb * Math.sin(f), y, Rb * Math.cos(f)], [Rb * Math.sin(f), y + 4.2, Rb * Math.cos(f)]], '#c9bfca', 0.4, 0.85) } b2.linea(aro(Rb, y + 4.2, a, b, 12), '#e4dad9', 0.55, 0.95); }
  baranda(30.6, H, -1.6, 1.6, 12)
  // Outside stairs on the shaded side.
  { const n = 5, a0 = 1.02, a1 = 0.36, p = i => { const f = a0 + ((a1 - a0) * i) / n; return f }; const ar = [], ab = []; for (let i = 0; i <= n; i++) { const y = H - 1 - ((H - 1) * i) / n, f = p(i), q = [28.4 * Math.sin(f), y, 28.4 * Math.cos(f)]; ar.push(q); ab.push([q[0], Math.max(0, y - 1.5), q[2]]) } b2.cara([...ar, ...ab.reverse()], '#a89daf'); b2.linea(ar.map(q => [q[0], q[1] + 3.6, q[2]]), '#d8cdd0', 0.45, 0.9); for (const i of [1, 3, 5]) b2.linea([ar[i], [ar[i][0], ar[i][1] + 3.6, ar[i][2]]], '#c9bfca', 0.35, 0.8) }

  // Auxiliary dome.
  const c1 = taller(1277, BASES[1])
  const sc = taller(1277, BASES[1]); sombra(sc, 0, 0, 9.5, 14)
  cilindro(c1, 9, 0, 8, 8, MURO)
  c1.cara([...aro(9.1, 5, -0.55, -0.25, 1), ...aro(9.1, 0, -0.55, -0.25, 1).reverse()], '#241a35')
  c1.cara([...aro(9.9, 8.6, -1.7, 1.7, 10), ...aro(9.9, 7.4, -1.7, 1.7, 10).reverse()], '#a89daf')
  cupula(c1, 9.5, 8.6, 10, [0, 0.6, 1.1, 1.5708], 0.5, BLANCO)
  c1.cara(franja(10, 8.6, 0.5, -1.7, 1.7, 0.04, LIMBO, 5), '#4a4163'); c1.cara(franja(10.1, 8.6, 0.5, -1.7, -0.9, 0.04, LIMBO, 5), '#d2c7cd')

  // Control room.
  const c2 = taller(1303, BASES[2])
  const s2 = taller(1303, BASES[2]); s2.cara([[13, 0, 3], [13, 0, -4], [25, 0, -11], [25, 0, -5]], '#1d1226', 0.42)
  const K = caja(c2, { x: 0, z: 0, w: 25, d: 11, h: 9.5, giro: 0.34, ramp: MURO })
  for (const [a, b] of [[-0.82, -0.6], [-0.48, -0.26], [-0.14, 0.08]]) K.frente(a, b, 0.42, 0.76, AMBAR)
  K.frente(0.2, 0.42, 0.42, 0.76, '#5b3b46'); K.frente(0.6, 0.84, 0, 0.72, '#241a35'); K.frente(-1, 1, 0.9, 1, '#d5cac8'); K.costado(-1, 1, 0.9, 1, '#efe3dc'); K.costado(-0.4, 0.3, 0.42, 0.76, AMBAR)
  const K2 = caja(c2, { x: -4, z: -1, w: 9, d: 6, h: 4, giro: 0.34, ramp: MURO, y: 9.5 }); K2.frente(-0.7, 0.7, 0.3, 0.72, '#5b3b46')
  c2.linea([[6, 9.5, -2], [6, 19, -2]], '#8c8094', 0.6); c2.cara([[5, 18.6, -2], [7, 18.6, -2], [7, 20.4, -2], [5, 20.4, -2]], '#8a3b38'); c2.linea([[3.6, 16.6, -2], [8.4, 16.6, -2]], '#8c8094', 0.5)

  // Dish antenna.
  let FOCO
  const c3 = taller(1412, BASES[3])
  const s3 = taller(1412, BASES[3]); sombra(s3, 0, 0, 5, 16)
  cilindro(c3, 5, 0, 2.2, 8, MURO); c3.cara([[-3.4, 2, 2], [3.4, 2, 2], [1.9, 9.5, 1], [-1.9, 9.5, 1]], MURO[4]); c3.cara([[0.6, 2, 2], [3.4, 2, 2], [1.9, 9.5, 1], [0.4, 9.5, 1]], MURO[2])
  {
    const e = (() => { const v = [0.5, 0.66, 0.56], m = Math.hypot(...v); return v.map(q => q / m) })()
    const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = v => { const m = Math.hypot(...v); return v.map(q => q / m) }
    const u = nm(cr([0, 1, 0], e)), v = cr(e, u), C = [0, 13.5, 0], RP = 10.5
    const en = (r, f, k = r * r * 0.026) => C.map((q, i) => q + (u[i] * Math.cos(f) + v[i] * Math.sin(f)) * r + e[i] * k)
    const disco = (r, k) => Array.from({ length: 16 }, (_, i) => en(r, (i / 16) * 2 * Math.PI, k))
    c3.cara(disco(RP * 0.42, -2.4), MURO[1]); c3.cara(disco(RP, 1.7), MURO[2])
    const l = []
    for (let i = 0; i < 8; i++) for (const [r0, r1] of [[0, 5.4], [5.4, RP]]) {
      const a = (i / 8) * 2 * Math.PI, b = a + Math.PI / 4, m = (a + b) / 2, rm = (r0 + r1) / 2, k = -2 * 0.026 * rm * 1.9
      const n = e.map((q, j) => q + k * (u[j] * Math.cos(m) + v[j] * Math.sin(m)))
      l.push([r0 ? [en(r0, a), en(r0, b), en(r1, b), en(r1, m), en(r1, a)] : [en(0, 0), en(r1, a), en(r1, b)], BLANCO[tono(n)]])
    }
    c3.grupo(l)
    FOCO = C.map((q, i) => q + e[i] * 10)
    for (const f of [0.6, 2.2, 3.75, 5.3]) c3.linea([en(RP * 0.8, f), FOCO], '#5b4f6c', 0.5)
    c3.cara([[-1.1, -1, 0], [1.1, -1, 0], [1.1, 1, 0], [-1.1, 1, 0]].map(p => p.map((q, i) => q + FOCO[i])), '#e4dad9')
  }
  // Weather mast.
  const c4 = taller(1440, BASES[4])
  c4.linea([[0, 0, 0], [0, 25, 0]], '#8c8094', 0.8); c4.linea([[-4, 0, 1], [0, 15, 0], [4, 0, 1]], '#6b5f7a', 0.35, 0.8); c4.linea([[-3, 21, 0], [3, 21, 0]], '#8c8094', 0.5)
  c4.cara([[-3.9, 20.4, 0], [-2.4, 20.4, 0], [-2.4, 22, 0], [-3.9, 22, 0]], '#cdc1c0')

  const html = capas => capas.map(c => ({ ...c, d: compacto(c.d) })).map(c => (c.linea ? `<path d="${c.d}" stroke="${c.linea}" stroke-width="${c.ancho}"${c.op ? ` stroke-opacity="${c.op}"` : ''}/>` : `<path d="${c.d}" fill="${c.color}"${c.op ? ` fill-opacity="${c.op}"` : ''}/>`)).join('')
  const junta = capas => { const o = []; for (const c of capas) { const u = o.at(-1); if (u && c.linea && u.linea === c.linea && u.ancho === c.ancho && u.op === c.op) u.d += c.d; else o.push({ ...c }) } return html(o) }
  const envuelve = s => `<g fill="none" stroke-linecap="round">${s}</g>`
  return { sombras: `<g clip-path="url(#clom)">${junta([...sc.capas, ...s2.capas, ...s3.capas, ...sm.capas])}</g>`, atras: envuelve(junta([...c4.capas, ...c1.capas, ...c3.capas, ...c2.capas])), principal: junta(base), cerrada: junta(hojas(0)), abierta: envuelve(junta(hojas(1))), delante: envuelve(junta(b2.capas)), ventanas: compacto([...base, ...c2.capas].filter(c => c.color === AMBAR).map(c => c.d).join('')), faro: c2.P([6, 19.5, -2]).map(f1), foco: c3.P(FOCO).map(f1) }
}

// ---------- Milky Way ----------

function galaxia() {
  const X0 = -90, Y0 = -90, paso = 5, W = 356, H = 150
  const [a, b, c, d, e] = [11, 23, 35, 47, 59].map(ruido)
  const eje = t => [1700 - 1860 * t, 450 - 700 * t + 200 * t * t]
  const lugar = (x, y) => { let t = (1700 - x) / 1860; for (let k = 0; k < 5; k++) { const [ex, ey] = eje(t), dx = -1860, dy = -700 + 400 * t; t += ((x - ex) * dx + (y - ey) * dy) / (dx * dx + dy * dy) } const [ex, ey] = eje(t), dx = -1860, dy = -700 + 400 * t, l = Math.hypot(dx, dy); return [t, ((x - ex) * -dy + (y - ey) * dx) / l] }
  const g = (v, s) => Math.exp(-((v / s) ** 2))
  const brillo = (x, y) => {
    const [t, o0] = lugar(x, y), s = t * 1980
    const o = o0 + 26 * fbm(a, s / 190, o0 / 120, 3)
    const nucleo = g(t - 0.19, 0.13), ancho = 78 - 22 * t + 46 * nucleo
    const luz = (0.42 + 0.72 * nucleo + 0.16 * g(t - 0.6, 0.13) - 0.2 * suave((t - 0.72) / 0.35) - 0.3 * suave((0.05 - t) / 0.1)) * g(o, ancho * 1.12)
    const nubes = 0.86 + 0.75 * fbm(b, s / 95, o0 / 52, 4, 0.55)
    // Great Rift: it starts at the core, winds along and splits in two.
    const sigue = suave((t - 0.07) / 0.15) * (1 - suave((t - 0.8) / 0.22)), m = 34 * fbm(c, s / 170, 3, 4, 0.62)
    const brazo = suave((t - 0.3) / 0.22) * 44
    const w = 13 + 6 * nucleo + 34 * fbm(d, s / 74, o0 / 60, 3)
    const grieta = sigue * Math.max(g(o - m + 4 + brazo * 0.35, Math.max(5, w + 20 * suave((0.17 - t) / 0.1))), 0.8 * suave((t - 0.3) / 0.1) * (1 - suave((t - 0.62) / 0.12)) * g(o - m - brazo, Math.max(4, w * 0.7)))
    const nubarron = 0.85 * sigue * suave((fbm(d, s / 62 + 7, o0 / 34, 4, 0.55) - 0.03) / 0.2) * g(o - m - 6, 30 + 26 * nucleo)
    const hebras = Math.max(0, 1 - Math.abs(fbm(e, s / 70 + o0 / 90, o0 / 34 - s / 260, 4, 0.55)) * 5.5) * g(o, ancho * 0.75) * 0.5
    return luz * nubes * (1 - 0.9 * Math.min(1, grieta)) * (1 - nubarron) * (1 - hebras)
  }
  const F = new Float32Array(W * H)
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) F[q * W + i] = brillo(X0 + i * paso, Y0 + q * paso)
  const S = tres(F, W, H)
  const cortes = [0.13, 0.25, 0.38, 0.54, 0.74]
  const niveles = cortes.map((n, k) => aTrazo(contornos(S, W, H, n, -1), { X0, Y0, paso, esc: 1, curva: true, tol: () => [5, 4, 3.4, 3.2, 3.2][k], areaMin: () => [900, 420, 260, 200, 160][k] }))
  // Star dust, denser where it is brighter.
  const r = mulberry(5), pts = [[], [], []]
  for (let k = 0; k < 60000 && pts[0].length < 400; k++) { const x = r() * 1600, y = r() * 640, v = brillo(x, y); if (v > 0.1 && r() < v * v * 1.3 + 0.04) pts[0].push([x, y]) }
  for (let k = 0; k < 20000 && pts[1].length < 90; k++) { const x = r() * 1600, y = r() * 600, v = brillo(x, y); if (r() < v * 0.6 && v > 0.12) pts[1].push([x, y]) }
  const puntos = l => { let [x0, y0] = [0, 0]; return l.map(p => p.map(Math.round)).sort((p, q) => p[0] - q[0]).map(([x, y], i) => { const s = i ? `m${x - x0} ${y - y0}h0` : `M${x} ${y}h0`; [x0, y0] = [x, y]; return s.replace(' -', '-') }).join('') }
  return { niveles, polvillo: puntos(pts[0]), gruesas: puntos(pts[1]) }
}

const lit = v => (typeof v === 'string' ? `'${v}'` : Array.isArray(v) && typeof v[0] === 'string' ? `[\n${v.map(d => `    '${d}',\n`).join('')}  ]` : Array.isArray(v) && Array.isArray(v[0]) ? `[${v.map(lit).join(', ')}]` : Array.isArray(v) ? `[${v.join(', ')}]` : typeof v === 'object' ? `{ ${Object.entries(v).map(([k, w]) => `${k}: ${lit(w)}`).join(', ')} }` : v)
const { LAGUNA, SUELO, ROCAS } = suelo()
const quita = ({ nieve, ...o }) => o
const modulo = { VOLCAN: trazos(VOL), LEJANOS: trazos(LEJ), CERRO: trazos(CERRO), SAL: trazos(SAL), SUELO, LAGUNA, ROCAS: Object.fromEntries(Object.entries(ROCAS).map(([k, o]) => [k, quita(o)])), OBSERVATORIO: observatorio(), GALAXIA: galaxia() }
const texto = Object.entries(modulo).map(([n, o]) => `export const ${n} = {\n${Object.entries(o).map(([k, v]) => `  ${k}: ${lit(v)},\n`).join('')}}\n`).join('')
writeFileSync(join(ROOT, 'hooks', 'atacama-relieve.ts'), `// Generado por tools/atacama.mjs; no editar a mano.\n${texto}`.replaceAll('\n', '\r\n'))
for (const [n, o] of Object.entries(modulo)) console.log(n, Object.entries(o).map(([k, v]) => `${k}: ${JSON.stringify(v).length}`).join(' | '))
