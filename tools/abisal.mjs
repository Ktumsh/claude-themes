// node tools/abisal.mjs  Rebuilds hooks/abisal-relieve.ts: the canyon wall, ledges, wreck, vents, sea floor, animals and sponges of the
// Abyss, modelled as signed distance fields, ray marched and traced as flat outlines. Takes about a minute.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { isMainThread, parentPort, workerData } from 'node:worker_threads'
import { azar, compacto } from '../hooks/comun.ts'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { bloques, fbm3, filas, lim, marcha, ruido3, smax, smin, suave } from './marcha.mjs'

const INC = 0.2
const T = 1250
const PY = T / Math.cos(INC)
const ruidoI = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v) }
// Beds of rock: shelves with a sloping top and an undercut below. n beds per period.
const estratos = (Y, z, n, amp, s) => { const u = Y * n + 0.6 * ruido3(z / 210, Y * 3, 3.5, 3, s + 9) + 0.16 * ruido3(z / 60, Y * 16, 1.5, 16, s + 2), i = Math.floor(u), f = u - i, a = 0.25 + 0.75 * ruidoI(((i % n) + n) % n, s); return amp * a * (suave(f / 0.9) - suave((f - 0.88) / 0.12)) }
// Canyon wall, rock on the left and water on the right; repeats every T px of screen height.
const caraMuro = s => (x, y, z) => {
  const Y = y / PY
  const n1 = ruido3(z / 170, Y * 4, 1.5, 4, s), n2 = 1 - 2 * Math.abs(ruido3(z / 110, Y * 6, 7.5, 6, s + 5)) * 1.6
  let X = 50 + 0.34 * Math.max(0, z) - 1.1 * Math.max(0, -z) - 1.8 * Math.max(0, z - 380) + 120 * n1 + 40 * n2
  X += estratos(Y, z, 5, 74, s + 1) + estratos(Y, z, 13, 15, s + 4)
  X += 84 * bloques(x / 260, Y * 6, z / 130, 6, s + 20)[0] + 20 * bloques(x / 110, Y * 15, z / 56, 15, s + 60)[0]
  return X + 3 * fbm3(x / 40, Y * 30, z / 30, 2, 30, s + 80)
}
const muro = s => { const X = caraMuro(s); return (x, y, z) => (x - X(x, y, z)) * 0.55 }
const muroCfg = { x0: -20, y0: 0, w: 400, h: T, e: 1, inc: INC, z0: -260, z1: 560, paso: 0.32, eps: 1.6, max: 700, ao: [7, 18, 40] }
const CAMPOS = {
  muro: { cfg: muroCfg, sdf: muro(41) },
}

// ---------- Ledges ----------
// A corbel of rock that comes out of the right wall: x grows towards the wall, the tip is at x = 0 and the top near y = 0.
const repisa = ({ s, sube = 0.1, grueso = 30, cae = 0.92, z0 = 20, ancho = 62, abre = 0.42 }) => (x, y, z) => {
  const n = ruido3(x / 90, 2.5, z / 70, 0, s), b1 = bloques(x / 120, y / 150, z / 90, 0, s + 20)[0], b2 = bloques(x / 52, y / 46, z / 42, 0, s + 60)[0]
  const D = ancho * Math.sqrt(lim(x + 14, 0, 60) / 60) + abre * Math.max(0, x) + 30 * n + 26 * b1
  const alto = sube * x + 9 * ruido3(x / 60, 9.5, z / 45, 0, s + 3) + 15 * b1 + 6 * b2 + 0.0052 * Math.max(0, x - 215) ** 2
  const lado = (z - z0) / Math.max(20, D), capa = estratos((y + 300) / 1000, z, 9, 26, s + 7)
  const piso = -(grueso + cae * Math.max(0, x) + 0.0006 * x * x) * (1 - 0.45 * lim(lado * lado)) - 34 * b1 - 12 * b2 + 24 * ruido3(x / 70, y / 60, z / 60, 0, s + 11)
  const d1 = y - alto, d2 = piso - y, d3 = Math.abs(z - z0) - D - capa - 16 * b2, d4 = -14 - x + 22 * n - 0.5 * capa + 0.3 * Math.max(0, -y)
  return 0.42 * smax(smax(d1, d2, 14), smax(d3, d4, 20), 16) + 0.8 * fbm3(x / 24, y / 20, z / 24, 2, 0, s + 80)
}
const repCfg = { x0: -80, y0: -280, w: 540, h: 670, e: 1, inc: INC + 0.06, z0: -420, z1: 420, paso: 0.6, eps: 1.4, max: 600, ao: [6, 16, 36] }
Object.assign(CAMPOS, {
  repisa1: { cfg: repCfg, sdf: repisa({ s: 7 }) },
  repisa2: { cfg: repCfg, sdf: repisa({ s: 29, sube: 0.06, grueso: 22, cae: 0.7, ancho: 50 }) },
})

// ---------- Wreck: the bow of a steel steamer ----------
// Ship axes: a forward from the stem, h up from the keel, b to port. The bow points right and towards us.
const BARCO = { px: 398, py: -742, yaw: 0.5, trim: 0.075, escora: -0.1 }
const [cy, sy, ct, st, ce, se] = [Math.cos(BARCO.yaw), Math.sin(BARCO.yaw), Math.cos(BARCO.trim), Math.sin(BARCO.trim), Math.cos(BARCO.escora), Math.sin(BARCO.escora)]
// a: along the ship; world x right, y up, z away.
const EJE = [cy * ct, st, -sy * ct], UP0 = [-cy * st, ct, sy * st], LAT0 = [sy, 0, cy]
const LAT = LAT0.map((v, i) => v * ce - UP0[i] * se), UP = UP0.map((v, i) => v * ce + LAT0[i] * se)
const aBarco = (x, y, z) => { const [u, v, w] = [x - BARCO.px, y - BARCO.py, z]; return [u * EJE[0] + v * EJE[1] + w * EJE[2], u * UP[0] + v * UP[1] + w * UP[2], u * LAT[0] + v * LAT[1] + w * LAT[2]] }
const deBarco = (a, h, b) => [BARCO.px + a * EJE[0] + h * UP[0] + b * LAT[0], BARCO.py + a * EJE[1] + h * UP[1] + b * LAT[1], a * EJE[2] + h * UP[2] + b * LAT[2]]
const proy = (p, inc = INC) => [p[0], -(p[1] * Math.cos(inc) + p[2] * Math.sin(inc)), p[2] * Math.cos(inc) - p[1] * Math.sin(inc)]
const CASTILLO = -205
const cubierta = a => (a > CASTILLO ? 262 + 0.00042 * (a + 205) ** 2 : 214 + 0.00012 * (a + 205) ** 2)
const roda = h => 14 * (h / 260) ** 2.4 - 42 * lim(1 - h / 70) ** 2
const manga = (a, h) => { const t = Math.max(0, roda(h) - a), u = lim(h / 262); return 92 * (1 - Math.exp(-((t / (168 - 70 * u ** 2)) ** 1.05))) * (0.5 + 0.5 * suave(u * 2.2)) + 3.5 }
const gauss = (...v) => Math.exp(-v.reduce((s, q) => s + q * q, 0))
const caja = (x, y, z, a, b, c) => { const [p, q, r] = [Math.abs(x) - a, Math.abs(y) - b, Math.abs(z) - c]; return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(r, 0)) + Math.min(Math.max(p, q, r), 0) }
const cap = (p, a, b, r0, r1 = r0) => { const d = b.map((v, i) => v - a[i]), q = p.map((v, i) => v - a[i]), t = lim((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) - r0 - (r1 - r0) * t }
const OJOS = [[-52, 205], [-84, 203], [-118, 202], [-152, 201], [-236, 172], [-270, 171], [-304, 170], [-338, 170], [-372, 169]]
const barco = (x, y, z) => {
  const [a, h, b] = aBarco(x, y, z), C = cubierta(a), m = manga(a, Math.max(0, h)), ab = Math.abs(b)
  // Plates: strakes that overlap and dent.
  const tr = h / 31, f = tr - Math.floor(tr), abolla = 3.2 * fbm3(a / 60, h / 42, b > 0 ? 1.5 : 7.5, 2, 0, 5), x1 = a / 5.5 + 0.8 * ruido3(a / 16, h / 30, 2.5, 0, 31), oxido = lim(1.9 * ruido3(x1, h / 70, 3.5, 0, 33) + 0.35) * suave(1 - (C - h) / (10 + 58 * lim(0.45 + ruido3(a / 19, 5.5, 2.5, 0, 35))))
  let casco = Math.max(ab - m - 1.6 * suave((f - 0.08) / 0.05) * (1 - f) - abolla - 4.5 * oxido, h - C, a - roda(h) - 3, -h - 60)
  let mat = 1
  // Bulwark: the inside is hollow above the deck.
  casco = Math.max(casco, -Math.max(ab - m + 5, (C - 17) - h, a - roda(h) + 9))
  for (const [oa, oh] of OJOS) casco = Math.max(casco, 6.2 - Math.hypot(a - oa, h - oh))
  // Hawse pipe and a gash on the side.
  casco = Math.max(casco, 9 - Math.hypot(a + 34, (h - 226) * 0.8))
  const raja = Math.abs(h - 96 - 0.16 * (a + 190) - 12 * ruido3(a / 26, 3.5, 1.5, 0, 14)) - 15 * lim(1 - Math.abs(a + 176) / 74) ** 0.6 * (1 + 0.5 * ruido3(a / 13, 8.5, 1.5, 0, 15))
  if (a < -100 && a > -252) casco = Math.max(casco, -raja)
  const agujero = (a < -100 && a > -252 && raja < 1.5) || OJOS.some(([oa, oh]) => Math.hypot(a - oa, h - oh) < 6) || Math.hypot(a + 34, (h - 226) * 0.8) < 8.6
  mat = agujero && ab < m - 2.5 ? 3 : oxido > 0.3 && ab > m - 6 ? 4 : 1
  let d = casco
  const une = (v, k) => { if (v < d) { d = v; mat = k } }
  const D = C - 17
  // Rail cap, stem bar, anchor, winch, hatch, mast fallen aft, ventilators.
  une(Math.max(Math.abs(h - C) - 2.4, Math.abs(ab - m) - 4, a - roda(h) - 6), 1)
  une(Math.max(Math.abs(a - roda(h) - 1) - 5, ab - 3.4, h - C - 3, -h - 60), 1)
  const [Aa, Ah, Ab] = [-34, 190, manga(-34, 190) + 7]
  const s = b < 0 ? -1 : 1, bb = b * s
  une(cap([a, h, bb], [Aa, Ah + 34, Ab + 6], [Aa - 2, Ah - 12, Ab], 3.4), 2)
  une(cap([a, h, bb], [Aa - 2, Ah - 12, Ab], [Aa - 25, Ah + 8, Ab + 1], 4.4, 2), 2); une(cap([a, h, bb], [Aa - 2, Ah - 12, Ab], [Aa + 20, Ah + 6, Ab - 1], 4.4, 2), 2)
  une(Math.max(Math.hypot(h - D - 12, a + 118) - 11, ab - 24), 2); une(caja(a + 118, h - D - 7, ab - 28, 15, 13, 3), 2)
  une(cap([a, h, ab], [-66, D, 16], [-66, D + 17, 16], 4.6, 5.4), 2)
  une(caja(a + 288, h - D - 8, b, 34, 12, 34), 2)
  une(cap([a, h, b], [-236, D - 10, 0], [-334, D + 262, -16], 10.5, 5.5), 2)
  { const u = lim(((a + 236) * -98 + (h - D + 10) * 272) / (98 ** 2 + 272 ** 2)), q = Math.hypot(a + 236 + 98 * u, h - D + 10 - 272 * u, b + 16 * u); une(Math.max(q - 17 - 40 * (u - 0.55), Math.abs(u - 0.6) * 290 - 13, -Math.max(q - 14, 0.585 - u)), 2) }
  une(cap([a, h, b], [-306, D + 184, -66], [-312, D + 196, 44], 3.6, 3), 2)
  une(cap([a, h, b], [-236, D, 0], [-236, D + 34, 0], 13, 12), 2)
  une(cap([a, h, b], [-186, D, 44], [-186, D + 26, 44], 6, 6), 2); une(cap([a, h, b], [-186, D + 26, 44], [-176, D + 34, 44], 9, 11), 2)
  d = Math.max(d, -(a + 620))
  return [d * 0.62, mat]
}
Object.assign(CAMPOS, { barco: { cfg: { x0: -40, y0: 190, w: 500, h: 580, e: 2, inc: INC, z0: -360, z1: 620, paso: 0.75, eps: 0.7, max: 500, ao: [5, 13, 28] }, sdf: barco } })

// ---------- Vents ----------
// Sulphide chimneys: stacked lumps, with ledges where the plume leaked, on a common mound.
const CHIM = [[1376, 738, 92, 15, 10], [1462, 732, 184, 24, -30], [1540, 722, 122, 19, 30], [1424, 742, 46, 11, -52]]
const fumarolas = (x, y, z) => {
  let d = 1e9
  CHIM.forEach(([cx, base, alto, r, cz], i) => {
    const h = y + base + 6, t = lim(h / alto), ox = cx + 7 * ruido3(1.5, h / 46, i * 3.7, 0, 5) + 2 * ruido3(4.5, h / 15, i * 3.7, 0, 5), dx = x - ox, dz = z - cz, an = Math.atan2(dz, dx)
    let R = r * (0.42 + 0.9 * (1 - t) ** 1.7) * (1 + 0.34 * ruido3(Math.cos(an) * 1.3 + i * 5, h / 26, Math.sin(an) * 1.3, 0, 9) + 0.2 * ruido3(Math.cos(an) * 2.6 + i * 5, h / 9, Math.sin(an) * 2.6, 0, 19))
    for (const [q, w, a0] of [[0.34, 9, 0.6], [0.56, 7, 3.4], [0.75, 5, 5.2]]) R += w * (0.5 + 0.5 * Math.cos(an - a0 - i)) ** 2 * Math.exp(-(((h - q * alto) / (h > q * alto ? 3 : 9)) ** 2))
    let c = Math.max(Math.hypot(dx, dz) - R, h - alto - 3 * ruido3(dx / 5, i + 0.5, dz / 5, 0, 3), -h - 40)
    c = Math.max(c, -Math.max(Math.hypot(dx, dz) - r * 0.27, alto - 16 - h))
    d = smin(d, c, 7)
  })
  const loma = y + 744 - 26 * gauss((x - 1470) / 92, z / 62) - 13 * fbm3(x / 26, y / 22, z / 24, 3, 0, 33)
  return 0.5 * smin(d, loma * 0.8, 14)
}
Object.assign(CAMPOS, { fumarolas: { cfg: { x0: 1300, y0: 530, w: 310, h: 240, e: 2, inc: INC, z0: -110, z1: 160, paso: 0.7, eps: 0.8, max: 500, ao: [4, 10, 22] }, sdf: fumarolas } })

// ---------- Sea floor ----------
// y of the ground: hummocks of sediment, the furrow pushed up by the hull, talus at the walls and rocks that surface.
const suelo = (x, z) => {
  let g = -742 + 15 * ruido3(x / 260, 1.5, z / 330, 0, 71) + 7 * ruido3(x / 90, 4.5, z / 160, 0, 72) + 1.6 * Math.sin((z + 34 * ruido3(x / 120, 2.5, z / 200, 0, 73)) / 13) * suave((x - 420) / 120) * suave((1240 - x) / 160)
  g += 34 * gauss((x - 352) / 70, (z + 40) / 70) + 24 * suave((330 - x) / 200) * gauss((z + 20) / 150)
  return g + 120 * suave((60 - x) / 190) * suave((z - 60) / 300) + 150 * suave((x - 1510) / 170) * suave((z - 90) / 300)
}
const PIEDRAS = [[1176, -70, 36, 24], [1216, -104, 19, 12], [1254, -300, 34, 22], [452, -62, 30, 20], [508, -96, 15, 10], [1010, -34, 24, 14], [1068, -190, 46, 27], [1118, -214, 20, 13], [560, -330, 58, 34], [640, -352, 24, 15], [840, -150, 13, 8], [905, -286, 17, 10], [724, -86, 11, 7], [1404, -420, 56, 36], [1470, -455, 26, 17], [300, -330, 46, 26], [380, -420, 28, 16], [980, -420, 34, 19]]
const fondo = (x, y, z) => {
  let d = (y - suelo(x, z)) * 0.8
  for (const [cx, cz, r, h] of PIEDRAS) {
    if (Math.abs(x - cx) > r * 2.4 || Math.abs(z - cz) > r * 2.4) continue
    const [b] = bloques((x - cx) / r * 0.9 + cx, y / r, (z - cz) / r * 0.9, 0, 91), g = suelo(cx, cz)
    d = smin(d, 0.6 * (Math.hypot((x - cx) / r, (y - g) / h, (z - cz) / r) - 1 - 0.42 * b) * h, 5)
  }
  return d
}
Object.assign(CAMPOS, { fondo: { cfg: { x0: -40, y0: 660, w: 1680, h: 400, e: 1, inc: 0.24, z0: -1500, z1: 420, paso: 0.75, eps: 1.6, max: 700, ao: [6, 16, 34] }, sdf: fondo } })

// ---------- Animals ----------
const elip = (x, y, z, a, b, c) => { const k = Math.hypot(x / a, y / b, z / c); return (k - 1) * Math.min(a, b, c) * 0.9 }
const gira = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
// Thin fin on the plane z = z0: closed outline [[x, y]].
const poligono = (x, y, P) => { let d = 1e9, en = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const e = [P[j][0] - P[i][0], P[j][1] - P[i][1]], w = [x - P[i][0], y - P[i][1]], t = lim((w[0] * e[0] + w[1] * e[1]) / (e[0] ** 2 + e[1] ** 2)); d = Math.min(d, Math.hypot(w[0] - e[0] * t, w[1] - e[1] * t)); const c1 = y >= P[i][1], c2 = y < P[j][1], c3 = e[0] * w[1] > e[1] * w[0]; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) en = -en } return en * d }
// Anglerfish facing left: gaping jaw, warty skin, rayed fins. 1 skin, 2 fin, 3 mouth, 4 eye.
const rape = (x, y, z) => {
  let d = elip(x - 4, y + 2, z, 50, 40, 34), mat = 1
  d = smin(d, elip(x - 44, y - 1, z, 30, 17, 14), 16)
  d = smin(d, elip(...((p) => [p[0], p[1], z])(gira(x + 26, y + 27, 0.42)), 32, 12, 26), 8)
  d = smin(d, elip(x + 26, y - 18, Math.abs(z) - 14, 14, 10, 10), 10)
  d += -2.2 * fbm3(x / 9, y / 9, z / 9, 2, 0, 5) - 2.6 * lim(ruido3(x / 6, y / 6, z / 6, 0, 8) * 2 - 0.55)
  const [mx, my] = gira(x + 40, y + 7, 0.2), boca = elip(mx, my, z, 38, 13.5 + 0.12 * lim(-mx, 0, 40), 30)
  if (-boca > d) { d = -boca; mat = 3 }
  const ojo = Math.hypot(x + 24, y - 21, Math.abs(z) - 25) - 6; if (ojo < d) { d = ojo; mat = 4 }
  const ale = (P, z0, g = 1.3, s = 0) => { const v = Math.max(poligono(x, y, P), Math.abs(z - z0) - g - 0.7 * Math.sin(Math.atan2(y - s, x - 10) * 34)); if (v < d) { d = v; mat = 2 } }
  ale([[2, 34], [10, 58], [22, 52], [30, 57], [36, 47], [46, 48], [48, 20]], 0)
  ale([[66, 8], [86, 30], [98, 27], [94, 15], [103, 6], [95, -4], [97, -18], [84, -16], [66, -8]], 0, 1.4, 0)
  ale([[18, -30], [28, -54], [38, -46], [46, -50], [52, -14]], 0)
  ale([[16, -4], [34, 6], [44, 0], [48, -8], [42, -16], [32, -20], [16, -14]], -33, 1.4, -8)
  return [d * 0.6, mat]
}
// Manta gliding, seen from above: wide swept wings that curl at the tips. Head towards -z. 1 back.
const manta = (x, y, z) => {
  const ax = Math.abs(x), u = lim(ax / 128), ala = 34 * u ** 1.8 - 12 * u ** 6
  const delante = -48 + 84 * u ** 1.7 - 7 * gauss((ax - 20) / 14), detras = 58 - 26 * u ** 0.8 + 6 * u ** 4 - 11 * gauss((ax - 40) / 24)
  const y0 = y - ala, medio = (delante + detras) / 2, semi = Math.max(0.8, (detras - delante) / 2), c = (z - medio) / semi
  const g = (17 * gauss(ax / 26) + 7 * (1 - u) + 0.8) * Math.sqrt(Math.max(0.02, 1 - lim(Math.abs(c)) ** 2.2))
  let d = Math.max(Math.abs(y0) - g, (Math.abs(c) - 1) * semi * 0.8, ax - 128)
  d = smin(d, cap([ax, y, z], [15, 1, -42], [10, -5, -66], 4.6, 2.6), 5)
  d = Math.min(d, cap([x, y, z], [0, 3, 40], [12, 12, 150], 2.4, 0.7), Math.max(poligono(z, y, [[30, 6], [44, 17], [48, 5]]), ax - 1.2))
  return [d * 0.55, 1]
}
// Small pelagic fish; giro turns it towards us. 1 back, 2 flank.
const pez = (giro, alabeo = 0) => (X, Y, Z) => {
  let [x, z] = gira(X, Z, giro); const [y, zz] = gira(Y, z, alabeo); z = zz
  const u = lim((x + 40) / 80), r = 10.5 * Math.sin(Math.PI * u ** 0.7) ** 0.85 + 1.3
  let d = Math.max(Math.hypot(y / 1, z / 0.55) - r, Math.abs(x) - 40) * 0.6
  d = Math.min(d, Math.max(poligono(x, y, [[34, 2], [58, 17], [51, 1], [57, -16], [34, -2]]), Math.abs(z) - 1))
  d = Math.min(d, Math.max(poligono(x, y, [[-6, 10], [6, 21], [12, 10]]), Math.abs(z) - 0.8), Math.max(poligono(x, y, [[2, -10], [12, -19], [16, -8]]), Math.abs(z) - 0.8))
  return [d * 0.7, y > 3.5 ? 1 : 2]
}
Object.assign(CAMPOS, {
  rape: { cfg: { x0: -70, y0: -66, w: 180, h: 132, e: 5, inc: 0.04, z0: -90, z1: 90, paso: 0.7, eps: 0.5, max: 400, ao: [3, 7, 14] }, sdf: (x, y, z) => { const [a, c] = gira(x, z, 0.35); return rape(a, y, c) } },
  manta: { cfg: { x0: -140, y0: -150, w: 280, h: 220, e: 4, inc: 1.02, z0: -300, z1: 300, paso: 0.6, eps: 0.6, max: 500, ao: [4, 9, 18] }, sdf: manta },
  pez1: { cfg: { x0: -62, y0: -26, w: 124, h: 52, e: 8, inc: 0.05, z0: -70, z1: 70, paso: 0.7, eps: 0.4, max: 300, ao: [2, 5, 9] }, sdf: pez(0) },
  pez2: { cfg: { x0: -62, y0: -26, w: 124, h: 52, e: 8, inc: 0.15, z0: -70, z1: 70, paso: 0.7, eps: 0.4, max: 300, ao: [2, 5, 9] }, sdf: pez(0.75, 0.2) },
  pez3: { cfg: { x0: -62, y0: -26, w: 124, h: 52, e: 8, inc: -0.2, z0: -70, z1: 70, paso: 0.7, eps: 0.4, max: 300, ao: [2, 5, 9] }, sdf: pez(-0.6, -0.35) },
})

// ---------- Sponges and corals ----------
// Vase of glass sponge standing on y = 0: a net of ribs, an open mouth and a frayed foot.
const vaso = (x, y, z, h, r, incl, s) => {
  const t = lim(y / h), cx = incl * t * t * h, dx = x - cx, an = Math.atan2(z, dx), R = r * (0.34 + 0.75 * Math.sin(Math.PI * (0.16 + 0.62 * t)) ** 1.2 - 0.14 * suave((t - 0.75) / 0.25)) + 0.9 * Math.cos(an * 9 + y / 5) + 0.9 * Math.cos(an * 9 - y / 5) + 2 * ruido3(dx / 14, y / 18, z / 14, 0, s)
  const q = Math.hypot(dx, z); return Math.max(q - R, y - h - 2.5 * Math.sin(an * 3 + s), -y - 6, -Math.max(q - R + 3.2, h * 0.5 - y)) * 0.6
}
const cerebro = (x, y, z, r, s) => { const q = Math.hypot(x, (y - 1) * 1.25, z), v = ruido3(x / 11, y / 11, z / 11, 0, s); return Math.max(q - r - 1.7 * Math.cos(11 * v), -y - 5) * 0.6 }
Object.assign(CAMPOS, {
  esponjas: { cfg: { x0: -46, y0: -84, w: 92, h: 96, e: 5, inc: 0.3, z0: -60, z1: 60, paso: 0.7, eps: 0.5, max: 400, ao: [3, 7, 13] }, sdf: (x, y, z) => Math.min(vaso(x + 2, y, z - 3, 74, 13, 0.04, 3), vaso(x + 21, y, z + 7, 50, 11, -0.2, 9), vaso(x - 19, y, z + 5, 38, 11, 0.26, 15)) },
  cerebro: { cfg: { x0: -40, y0: -34, w: 80, h: 46, e: 5, inc: 0.3, z0: -60, z1: 60, paso: 0.7, eps: 0.5, max: 400, ao: [2, 5, 10] }, sdf: (x, y, z) => Math.min(cerebro(x + 6, y, z, 23, 3), cerebro(x - 22, y, z + 9, 13, 9)) },
})

// ---------- Outlines ----------

const n3 = v => { const m = Math.hypot(...v); return v.map(q => q / m) }
const tono = (r, L, oc = 0.65) => { const l = n3(L); const t = new Float32Array(r.W * r.H).fill(NaN); for (let c = 0; c < t.length; c++) if (!Number.isNaN(r.z[c])) t[c] = Math.max(-0.2, r.nx[c] * l[0] + r.ny[c] * l[1] + r.nz[c] * l[2]) * (1 - oc + oc * r.ao[c]); return t }
// Fills the empty part of a field with its nearest values so the outlines do not close along the silhouette.
const sangra = (f, W, H, n = 10) => { let a = f.slice(); for (let k = 0; k < n; k++) { const b = a.slice(); let q = false; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = y * W + x; if (!Number.isNaN(a[c])) continue; let s = 0, m = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = a[Y * W + X]; if (!Number.isNaN(v)) { s += v; m++ } } if (m) { b[c] = s / m; q = true } } a = b; if (!q) break } return a }
const cuantil = (f, p) => { const v = Array.from(f).filter(x => !Number.isNaN(x)).sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * p))] }
const suaviza = (f, W, H, n) => { for (let k = 0; k < n; k++) f = tres(f, W, H); return f }
// lado 1: below the level; -1: above it.
const nivel = (f, r, v, lado, { tol = 0.8, area = 14, esc = 1, curva = false } = {}) => { const { x0, y0, e } = r.cfg; return compacto(aTrazo(contornos(f, r.W, r.H, v, lado), { X0: x0 + 0.5 / e, Y0: y0 + 0.5 / e, paso: 1 / e, esc, tol: () => tol, areaMin: () => area, curva })) }
const masa = (r, o) => { const m = new Float32Array(r.W * r.H); for (let c = 0; c < m.length; c++) m[c] = Number.isNaN(r.z[c]) ? 0 : 1; return nivel(suaviza(m, r.W, r.H, o.suave ?? 1), r, 0.5, -1, o) }
const lee = n => marcha(new URL(import.meta.url), n, CAMPOS[n])

if (!isMainThread) parentPort.on('message', ([a, b]) => { const { cfg, sdf } = CAMPOS[workerData]; parentPort.postMessage([a, filas(sdf, cfg, a, b)]) })
else {
  const niveles = (r, { L, oc, suav = 6, q, m = {}, o = {}, hasta = 1e9 }) => {
    const { y0, e } = r.cfg, H = Math.min(r.H, Math.round((hasta - y0) * e)), R = { ...r, H }, n = R.W * H
    for (const k of ['z', 'nx', 'ny', 'nz', 'ao', 'mat', 'wx', 'wy', 'wz']) R[k] = r[k].subarray(0, n)
    const t0 = tono(R, L, oc)
    let t = suaviza(sangra(t0, R.W, H, 14), R.W, H, suav)
    if (r.n) { t = t.subarray(r.n * R.W, (H - r.n) * R.W); R.H = H - 2 * r.n; R.cfg = { ...r.cfg, y0: r.cfg.y0 + r.n }; R.z = R.z.subarray(r.n * R.W, (H - r.n) * R.W) }
    const out = { m: masa(R, { tol: 1, area: 100, ...m }) }, dentro = v => (_, c) => (Number.isNaN(R.z[c]) ? v : t[c])
    for (const [k, p, lado, x] of q) out[k] = nivel(Float32Array.from(t, dentro(lado > 0 ? 9 : -9)), R, cuantil(t0, p), lado, { ...o, ...x })
    return out
  }
  const zona = (r, f, suav, o) => { const t = new Float32Array(r.W * r.H); for (let c = 0; c < t.length; c++) t[c] = !Number.isNaN(r.z[c]) && f(c) ? 1 : 0; return nivel(suaviza(t, r.W, r.H, suav), r, 0.5, -1, o) }
  const Lm = [0.42, 0.78, -0.42]
  // Repeats the ends of a tile so that smoothing knows its neighbours, and cuts them again when tracing.
  const CAMPOS_R = ['z', 'nx', 'ny', 'nz', 'ao', 'mat', 'wx', 'wy', 'wz']
  // Cuts the tile along the row that crosses the fewest light and dark faces, where the seam cannot be seen.
  const gira = r => { const t = suaviza(sangra(tono(r, Lm), r.W, r.H, 14), r.W, r.H, 10), [a, b] = [cuantil(t, 0.38), cuantil(t, 0.7)]; let [q0, m0] = [0, 1e9]; for (let q = 0; q < r.H; q++) { let m = 0; for (let i = 0; i < r.W; i++) { const c = q * r.W + i; if (!Number.isNaN(r.z[c]) && (t[c] < a || t[c] > b)) m++ } if (m < m0) { m0 = m; q0 = q } } const o = { ...r }; for (const k of CAMPOS_R) { o[k] = new r[k].constructor(r[k].length); o[k].set(r[k].subarray(q0 * r.W)); o[k].set(r[k].subarray(0, q0 * r.W), (r.H - q0) * r.W) } return o }
  const periodo = (r, n) => { const H = r.H + 2 * n, o = { ...r, H, cfg: { ...r.cfg, y0: r.cfg.y0 - n } }; for (const k of ['z', 'nx', 'ny', 'nz', 'ao', 'mat', 'wx', 'wy', 'wz']) { o[k] = new r[k].constructor(r.W * H); for (let q = 0; q < H; q++) o[k].set(r[k].subarray(((q - n + r.H) % r.H) * r.W, (((q - n + r.H) % r.H) + 1) * r.W), q * r.W) } o.n = n; return o }
  const Lr = [-0.42, 0.78, -0.42]
  const qRoca = [['s', 0.38, 1], ['h', 0.13, 1, { area: 600 }], ['l', 0.7, -1], ['b', 0.92, -1, { area: 130 }]]
  const sal = {}
  sal.MURO = niveles(periodo(gira(await lee('muro')), 30), { L: Lm, suav: 10, q: qRoca, m: { suave: 8, tol: 1.4, esc: 0.5 }, o: { tol: 2.9, area: 560, esc: 0.5 } })
  for (const i of [1, 2]) sal[`REPISA${i}`] = niveles(await lee(`repisa${i}`), { L: Lr, suav: 9, q: [['s', 0.42, 1], ['h', 0.16, 1, { area: 560 }], ['l', 0.68, -1], ['b', 0.9, -1, { area: 110 }]], m: { tol: 1.6, esc: 0.5 }, o: { tol: 2.6, area: 420, esc: 0.5 } })
  const rb = await lee('barco')
  sal.BARCO = { ...niveles(rb, { L: [0.5, 0.62, -0.55], suav: 6, hasta: 756, q: [['s', 0.36, 1], ['h', 0.13, 1, { area: 80 }], ['l', 0.72, -1], ['b', 0.93, -1, { area: 36 }]], m: { tol: 0.7, area: 20 }, o: { tol: 1.5, area: 120 } }), x: zona(rb, k => rb.mat[k] === 4, 2, { tol: 1.3, area: 36 }) }
  sal.FUMAROLA = niveles(await lee('fumarolas'), { L: [-0.5, 0.55, -0.6], suav: 7, hasta: 754, q: [['s', 0.4, 1], ['h', 0.15, 1, { area: 130 }], ['l', 0.7, -1], ['b', 0.92, -1, { area: 30 }]], m: { tol: 1.2 }, o: { tol: 1.8, area: 110 } })
  sal.FONDO = niveles(await lee('fondo'), { L: [-0.2, 0.42, -0.85], suav: 6, hasta: 1010, q: [['s', 0.13, 1], ['h', 0.03, 1, { area: 190 }], ['l', 0.88, -1], ['b', 0.978, -1, { area: 110 }]], m: { tol: 1.8, esc: 0.5 }, o: { tol: 2.3, area: 640, esc: 0.5 } })
  const ra = await lee('rape')
  sal.RAPE = { ...niveles(ra, { L: [-0.75, 0.5, -0.5], suav: 9, q: [['s', 0.4, 1], ['h', 0.15, 1], ['l', 0.74, -1, { area: 20 }], ['b', 0.93, -1, { area: 7 }]], m: { tol: 0.5, area: 5 }, o: { tol: 0.8, area: 13 } }), n: zona(ra, k => ra.mat[k] === 3, 2, { tol: 0.5, area: 6 }) }
  sal.RAPE.m = masa(ra, { tol: 0.6, area: 5 })
  sal.MANTA = niveles(await lee('manta'), { L: [-0.35, 0.85, -0.4], suav: 12, q: [['s', 0.3, 1], ['l', 0.72, -1]], m: { tol: 0.5, area: 9 }, o: { tol: 0.7, area: 40 } })
  for (const i of [1, 2, 3]) { const r = await lee(`pez${i}`); sal[`PEZ${i}`] = { m: masa(r, { tol: 0.7, area: 9 }), l: zona(r, k => r.mat[k] === 2 && r.wx[k] < 40, 3, { tol: 0.8, area: 30 }) } }
  sal.ESPONJA = niveles(await lee('esponjas'), { L: [-0.45, 0.6, -0.6], suav: 9, q: [['s', 0.42, 1], ['h', 0.12, 1], ['l', 0.72, -1]], m: { tol: 0.6, area: 9 }, o: { tol: 0.8, area: 18 } })
  sal.CEREBRO = niveles(await lee('cerebro'), { L: [-0.45, 0.7, -0.5], suav: 8, q: [['s', 0.4, 1], ['l', 0.72, -1]], m: { tol: 0.6, area: 9 }, o: { tol: 0.8, area: 24 } })

  // Plume of a black smoker, 300 px high from its mouth at 0,0: lobes that grow and drift.
  {
    const [W, H, x0, y0] = [150, 316, -50, -304], f = new Float32Array(W * H).fill(-1), g = new Float32Array(W * H).fill(-1), bolas = [], { r: rn } = azar(9)
    for (let i = 0; i < 44; i++) { const t = (i / 43) ** 0.9, r = 4.5 + 25 * t ** 0.85; bolas.push([38 * t ** 1.5 + Math.sin(t * 8) * 9 * t + (rn() - 0.5) * r * 1.2, -296 * t, r * (0.75 + 0.45 * rn())]) }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [X, Y] = [x + x0, y + y0], w = 5 * fbm3(X / 14, Y / 14, 1.5, 3, 0, 4); let m = -9, l = -9; for (const [a, b, r] of bolas) { const d = r - Math.hypot(X - a, Y - b) + w; if (d > m) m = d; const e = r * 0.62 - Math.hypot(X - a + r * 0.34, Y - b + r * 0.3) + w * 0.8; if (e > l && d > m - 5) l = e } f[y * W + x] = m; g[y * W + x] = l }
    const t = (q, a, tol) => compacto(aTrazo(contornos(q, W, H, 0, -1), { X0: x0, Y0: y0, paso: 1, tol: () => tol, areaMin: () => a, curva: true }))
    sal.HUMO = { m: t(f, 200, 1.3), l: t(g, 30, 1.2) }
  }

  // ---------- What is drawn as strokes on the wreck ----------
  const { r: az } = azar(515)
  const en = (a, h, b) => proy(deBarco(a, h, b)).slice(0, 2)
  const P = p => p.map(v => Math.round(v * 2) / 2).join(' ')
  const borda = (a, alza = 0) => en(a, cubierta(a) + alza, -manga(a, cubierta(a)))
  const D = a => cubierta(a) - 17
  let jarcia = ''
  for (const [a0, a1, n] of [[-8, -96, 6], [-132, -198, 4]]) { const xs = Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n); for (const a of xs) jarcia += `M${P(borda(a, 2))}L${P(borda(a, 20))}`; for (const k of [20, 11]) jarcia += `M${xs.map(a => P(borda(a, k))).join('L')}` }
  const tope = en(-334, D(-236) + 262, -16), proa = en(4, cubierta(0) + 6, 0)
  const cabo = (p, q, cae) => `M${P(p)}Q${P([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + cae])} ${P(q)}`
  jarcia += cabo(tope, proa, 46) + cabo(en(-316, D(-236) + 212, -14), borda(-196), 14) + cabo(en(-312, D(-236) + 202, -14), borda(-420), 10) + `M${P(en(-306, D(-236) + 184, -66))}l3 26-4 20M${P(en(-312, D(-236) + 196, 44))}l-3 18 3 13`
  const ojos = OJOS.map(([a, h]) => en(a, h, -manga(a, h)))
  const colonias = []
  for (let i = 0; i < 21; i++) { const a = -4 - 380 * az(); colonias.push([...borda(a, 3 * az() - 2), 3 + 5 * az()]) }
  for (let i = 0; i < 13; i++) { const t = az() ** 0.8; colonias.push([...en(-236 - 98 * t, D(-236) - 10 + 272 * t, -16 * t).map(v => v + 7 * (az() - 0.5)), 3 + 5 * az()]) }
  for (let i = 0; i < 9; i++) { const a = -110 - 130 * az(), h = 96 + 0.16 * (a + 190) + (az() < 0.5 ? 15 : -14); colonias.push([...en(a, h, -manga(a, h)), 3 + 5 * az()]) }
  for (let i = 0; i < 8; i++) { const a = -20 - 360 * az(), h = 30 + 150 * az(); colonias.push([...en(a, h, -manga(a, h)), 2 + 3 * az()]) }
  for (const p of [proa, tope, borda(-10), en(-34, 216, -manga(-34, 200) - 8)]) colonias.push([...p, 9])
  sal.JARCIA = { d: compacto(jarcia), ojos: compacto(ojos.map(([x, y]) => `M${P([x, y])}h.1`).join('')) }
  let ts = `// Generado por \`node tools/abisal.mjs\`. No editar a mano.\n`
  for (const [k, v] of Object.entries(sal)) { ts += `export const ${k} = ${JSON.stringify(v).replace(/"(\w+)":/g, ' $1: ').replace(/"/g, "'")}\n` }
  ts += `export const COLONIAS: [number, number, number][] = ${JSON.stringify(colonias.map(([x, y, r]) => [Math.round(x), Math.round(y), +r.toFixed(1)]))}\nexport const BOCAS: [number, number][] = ${JSON.stringify(CHIM.slice(0, 3).map(([x, b, h]) => [x, b - h]))}\n`
  writeFileSync(join(ROOT, 'hooks', 'abisal-relieve.ts'), ts.replace(/\n/g, '\r\n'))
    console.log('hooks/abisal-relieve.ts', ts.length)
}
