// node tools/acuarela.mjs [PIEZA...]  Rebuilds hooks/acuarela-relieve.ts: the clouds, range, far shore, lakeside village, jetty, easel, lantern,
// paint box, meadow and reeds of Watercolor, modelled in simple 3D and traced as flat tones. The sun has set behind the village, at x = SOL.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { cuantil } from './bosque.mjs'
import { vivero } from './cerezos.mjs'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { caja, limpia, n3, nave, nubes, peso, pico, porMaterial, rayos, sierra, sm, ts } from './lavanda.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, fbm, mulberry, roca, ruido } from './terreno.mjs'

const g = (x, c, a) => Math.exp(-(((x - c) / a) ** 2))
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const SOL = 1372
const AGUA = 535
const trasChat = x => sm(430, 540, x) * sm(1110, 1000, x)
const [nA, nB, nC] = [ruido(401), ruido(402), ruido(403)]

// ---------- Sky and range ----------

const BANCOS = [
  { x: 1090, y: 262, w: 620, alto: 96, bajo: 30, sem: 18, esc: 0.8, L: [-0.15, -0.6, 0.5], cumbres: [[1160, 60, 7], [1240, 60, 17], [1310, 50, 34], [1372, 50, 52], [1440, 54, 36], [1510, 60, 46], [1590, 70, 24], [1660, 60, 12]] },
  { x: 1010, y: 376, w: 520, alto: 44, bajo: 20, sem: 46, esc: 0.5, L: [0.2, -0.6, 0.5], cumbres: [[1070, 40, 5], [1130, 40, 13], [1190, 34, 20], [1244, 34, 11], [1330, 60, 5], [1420, 50, 8]] },
  { x: -60, y: 214, w: 560, alto: 60, bajo: 24, sem: 33, esc: 0.62, L: [0.6, -0.5, 0.4], cumbres: [[-10, 60, 20], [60, 50, 30], [126, 50, 17], [210, 60, 9], [330, 60, 13], [410, 46, 6]] },
  { x: 480, y: 300, w: 470, alto: 48, bajo: 20, sem: 71, esc: 0.5, L: [0.6, -0.5, 0.4], cumbres: [[540, 36, 6], [600, 40, 15], [656, 34, 24], [710, 34, 12], [790, 50, 7], [870, 40, 4]] },
]
const CRESTA = x => 474 - 126 * pico(x, 566, 170, 210) - 52 * pico(x, 590, 46, 70) - 62 * pico(x, 330, 90, 100) - 128 * pico(x, 40, 160, 150) - 58 * pico(x, 880, 110, 150) - 34 * pico(x, 1090, 70, 90) - 118 * pico(x, 1622, 190, 120) - 5 * Math.sin(x / 47 + 1) - 3 * Math.sin(x / 19)
// Low on the range left of the easel the light would lie in loose flat patches: only what touches the crest stays.
const soloCresta = d => d.split(/(?=M)/).filter(s => {
  let [x, y, y0, y1] = [0, 0, 1e9, -1e9]
  for (const [, c, a] of s.matchAll(/([Mlhv])([^Mlhvz]*)/g)) { const v = a.match(/-?\d+/g).map(Number); for (let i = 0; i < v.length; i += c === 'h' || c === 'v' ? 1 : 2) { if (c === 'M') [x, y] = v; else { x += c === 'v' ? 0 : v[i]; y += c === 'v' ? v[i] : c === 'h' ? 0 : v[i + 1] } y0 = Math.min(y0, y); y1 = Math.max(y1, y) } }
  return x > 200 || y0 + y1 < 770
}).join('')
const cumbres = (sem = 44) => { const o = sierra({ cresta: CRESTA, pie: 590, corte: 512, recorta: -2, sem, cada: 74, foco: [SOL, 330], pend: 0.62, amp: 20, rug: 5, fino: x => ({ tol: 1 + 0.6 * trasChat(x), area: 1 + trasChat(x) }), capas: { nieve: ['roca', 0.24, 1, 70, 1.2], sombra: ['tono', 0.4, 1, 300, 2], luz: ['tono', 0.74, -1, 330, 2.1] } }); return { ...o, luz: soloCresta(o.luz) } }
const LOMA = x => 500 - 34 * pico(x, 110, 170, 170) - 30 * pico(x, 440, 130, 160) - 24 * pico(x, 950, 150, 130) - 40 * pico(x, 1590, 120, 120) - 14 * g(x, 1230, 70) - 4 * Math.sin(x / 53)
const lomas = () => sierra({ cresta: LOMA, pie: 566, corte: 534, recorta: -2, sem: 31, cada: 66, foco: [SOL, 300], pend: 0.5, amp: 9, rug: 4, largo: 180, fino: x => ({ tol: 1 + 0.6 * trasChat(x), area: 1 + trasChat(x) }), capas: { sombra: ['tono', 0.4, 1, 240, 2.2], luz: ['tono', 0.76, -1, 220, 2] } })

// ---------- Far shore ----------

const T = (l, f, n, area, tol, o = {}) => aTrazo(contornos(o.crudo ? f : tres(f, l.W, l.H), l.W, l.H, n, -1), { X0: l.x0, Y0: l.y0, paso: 1 / l.e, esc: o.esc ?? 1, curva: o.curva, tol: ([x]) => tol * (1 + 0.6 * trasChat(x)), areaMin: ([x]) => area * (1 + trasChat(x)) })
const RIBAZO = x => 5 + 30 * g(x, 60, 190) + 14 * g(x, 470, 120) + 18 * g(x, 900, 150) + 20 * g(x, 1580, 80)
const MONTE = x => (x > 1168 && x < 1492 ? 0 : 0.3 + 0.7 * g(x, 60, 170) + 0.45 * g(x, 470, 80) + 0.55 * g(x, 880, 100) + 0.35 * g(x, 1110, 40) + 0.75 * g(x, 1570, 60))
function orilla() {
  const v = vivero(-30, 420, 1660, 118, 3, 71), { l, al, r, n } = v
  for (const d of [1, 0.55, 0.1]) for (let x = -16; x < 1616; ) {
    const m = MONTE(x) * (1 + 0.4 * fbm(n, x / 60, d * 5, 2)), y = AGUA - RIBAZO(x) * d - 1, h = (9 + 30 * m) * al(0.7, 1.25)
    if (m > 0 && r() < 0.3 + m) { if (fbm(n, x / 50, 30 + d * 3, 2) + al(-0.14, 0.14) > -0.02) v.cedro(x, y, h * 1.2); else v.frondoso(x, y, h * 0.8, al(0.5, 0.66)) }
    x += h * al(0.26, 0.6) + (r() < 0.16 ? 14 : 0)
  }
  for (let X = 0; X < l.W; X++) { const x = X / l.e - 30, y0 = AGUA - RIBAZO(x) - 1.5 * fbm(n, x / 9, 3, 2); for (let Y = Math.max(0, Math.round((y0 - 420) * l.e)); Y < (AGUA + 1 - 420) * l.e; Y++) { const c = Y * l.W + X; if (!l.masa[c]) { l.masa[c] = 1; l.tono[c] = 0.3 } } }
  const f = l.tono.map((t, i) => (l.masa[i] ? t : -1))
  return { masa: T(l, l.masa, 0.5, 8, 1), luz: T(l, f, cuantil(l, l.tono, l.masa, 0.74), 26, 1.5) }
}

// ---------- Village ----------

// Metres; the far shore is 280 m away and the painter's eye 6 m over the lake.
const LAGO = { F: 1400, ojo: 6, xv: 800, yv: 505 }
const Z = 280, aX = (x, z = Z) => ((x - LAGO.xv) * z) / LAGO.F
const PONIENTE = n3([0.62, 0.42, 0.5])
const aPx = (x, y, z) => [LAGO.xv + (x * LAGO.F) / z, LAGO.yv + ((LAGO.ojo - y) * LAGO.F) / z]
const VENTANAS = []
// Plaster below and timber above; vanos: [centre, sill, width, height] in metres.
const fachada = (vanos, alto, madera, tono) => (s, t) => {
  for (const [c, y, w, h] of vanos) { const d = Math.abs(s - c); if (d < w / 2 && t > y && t < y + h) return { m: 'vano', fija: 0.1 }; if (d < w / 2 + 0.24 && t > y - 0.3 && t < y + h + 0.2) return { m: madera && t > madera ? 'tabla' : 'muro', k: 1.4 } }
  if (madera && t > madera) return { m: 'tabla', k: t < madera + 0.3 ? 0.5 : 0.92 + 0.16 * Math.sign(Math.sin(s * 5)) }
  return { m: 'muro', k: tono * (0.96 + 0.12 * fbm(nA, s * 0.5, t * 0.5, 2)) * (t < 0.7 ? 0.72 : 1) }
}
// [x in px, z, base height, front width, depth, wall height, rise, gable to the front, turn, timber from, tone]
const CASAS = [
  [1206, 280, 1.2, 6.4, 7, 5.6, 3.6, 1, 0.24, 3.2, 1.05], [1242, 279, 1.2, 8.6, 6, 4.4, 2.8, 0, 0.16, 0, 0.9], [1290, 280, 1.2, 6.2, 7, 7.4, 3.8, 1, 0.1, 5, 1.12],
  [1366, 280, 1.2, 9, 6.4, 5.6, 3.2, 0, -0.12, 3.4, 1], [1412, 279, 1.2, 6.2, 7, 6.4, 3.8, 1, -0.2, 3.4, 1.1], [1446, 281, 1.2, 7.4, 6.4, 4.2, 2.8, 0, -0.26, 0, 0.92],
  [1222, 296, 5, 7, 7, 6, 3.8, 1, 0.2, 3.4, 0.86], [1268, 297, 6, 8, 6, 5.4, 3, 0, 0.1, 0, 0.94], [1392, 298, 6.6, 7, 7, 6, 3.8, 1, -0.1, 3.2, 0.9], [1432, 296, 5.4, 8, 6, 5, 3, 0, -0.2, 3, 0.86],
  [1244, 312, 10, 6.6, 7, 5.6, 3.6, 1, 0.14, 0, 0.78], [1370, 314, 11, 8, 6.4, 5, 3, 0, 0, 0, 0.8], [1408, 316, 11, 6, 7, 5.6, 3.6, 1, -0.16, 3, 0.76],
]
const ladera = (x, z) => 0.9 + lim((z - 284) / 34) * 9.6 * Math.min(1, 1.5 * Math.exp(-(((x - 1326) / 150) ** 4)))
function pueblo() {
  VENTANAS.length = 0
  const S = [], roca2 = (s, t) => ({ m: 'piedra', k: 0.9 + 0.3 * fbm(nB, s * 0.7, t * 1.6, 2) - (Math.abs(((t / 0.6) % 1) - 0.5) > 0.42 ? 0.2 : 0) })
  for (const [px, z, base, w, d, alto, sube, frente, th, madera, tono] of CASAS) {
    const A = [Math.cos(th), 0, Math.sin(th)], B = [-Math.sin(th), 0, Math.cos(th)], x0 = aX(px, z), o = [x0 - (A[0] * w) / 2, base, z - (A[2] * w) / 2]
    const n = Math.max(2, Math.round(w / 2.6)), pisos = Math.max(1, Math.floor((alto - 0.4) / 2.5))
    const vanos = Array.from({ length: n * pisos }, (_, i) => [((i % n) + 0.5) * (w / n), 0.9 + 2.6 * Math.floor(i / n), 0.8, 1.15])
    if (frente) vanos.push([w / 2, alto + 0.5, 0.8, 1.05])
    for (const [c, y, , h] of vanos) VENTANAS.push([...aPx(o[0] + A[0] * c, base + y + h, o[2] + A[2] * c), z])
    const cara = fachada(vanos, alto, madera, tono), lado = fachada([], alto, madera, tono)
    const S0 = frente
      ? nave([o[0], base, o[2]], B, A, { L: d, D: w, alto, sube, vuelo: 0.6, lado: 0.7, muro: lado, gable: (t, y) => cara(t, y) })
      : nave([o[0], base, o[2]], A, B, { L: w, D: d, alto, sube, vuelo: 0.6, lado: 0.5, muro: cara, gable: lado })
    S.push(...S0.map(s => ({ ...s, tex: (a, b, p) => { const q = s.tex(a, b, p); return q?.m === 'teja' ? s.b > 2 && !(b < s.b - 0.34) && a > 0.3 && a < s.a - 0.3 && s.v[1] < 0.95 ? { m: 'filo', k: 1 } : { m: 'teja', k: 0.85 + 0.2 * Math.sin(b * 6) + 0.2 * (tono - 0.9) } : q } })))
    S.push(...caja([o[0], base - 5, o[2]], [w, 5, d], roca2, A, B))
    if (!frente) S.push(...caja([o[0] + A[0] * w * 0.72, base + alto + sube - 1.2, o[2] + d * 0.5], [0.9, 2.3, 0.9], () => ({ m: 'muro', k: 0.8 })))
  }
  // Church: nave, tower with belfry and a slim spire.
  const cx = aX(1330, 288), tz = 288, tw = 5.2, by = 3
  S.push(...nave([cx + 2.4, by, tz + 1], [0, 0, 1], [1, 0, 0], { L: 13, D: 8, alto: 6.4, sube: 4.6, vuelo: 0.5, lado: 0.4, muro: fachada([], 9, 0, 1.1), gable: fachada([[4, 2.6, 1, 2.6]], 99, 0, 1.1) }))
  S.push(...caja([cx - tw / 2, by - 4, tz - tw / 2], [tw, 21, tw], (s, t, p, c) => { const y = t - 4, x = Math.abs(s - tw / 2); if (y > 12.4 && y < 15.6 && (x < 0.75 && y < 14.9 + Math.sqrt(Math.max(0, 0.56 - x * x)))) return { m: 'vano', fija: 0.05 }; if (Math.abs(y - 11.4) < 0.24 || y > 16.6) return { m: 'muro', k: 1.35 }; return { m: 'muro', k: 1.14 } }))
  const ap = by + 17, hs = 12.5
  for (const [ux, uz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const m = tw / 2 + 0.35, L = Math.hypot(hs, m), v = [-ux * m / L, hs / L, -uz * m / L], u = [-uz, 0, ux]
    S.push({ o: [cx + ux * m - u[0] * m, ap, tz + uz * m - u[2] * m], u, v, a: 2 * m, b: L, n: n3([ux * hs, m, uz * hs]), tex: (s, t) => (Math.abs(s - m) < m * (1 - t / L) ? { m: 'aguja', k: 0.95 } : null) })
  }
  S.push({ o: [cx - 0.12, ap + hs - 0.6, tz], u: [1, 0, 0], v: [0, 1, 0], a: 0.24, b: 2.6, n: [0, 0, -1], tex: () => ({ m: 'aguja', k: 1 }) })
  // Quay wall with a slipway, and the slope the houses climb.
  S.push(...caja([aX(1184), 0, Z - 3.2], [aX(1476) - aX(1184), 1.3, 8], roca2))
  const l = rayos(S, { x0: 1172, y0: 330, w: 320, h: 212, e: 4, cam: LAGO, luz: PONIENTE, amb: 0.34, dif: 0.66, sombra: 0.25 })
  for (let Y = 0; Y < l.H; Y++) for (let X = 0; X < l.W; X++) { const c = Y * l.W + X; if (l.mat[c]) continue; const x = X / l.e + 1172, y = Y / l.e + 330, top = 535 - 34 * Math.exp(-(((x - 1326) / 128) ** 4)) - 2.5 * fbm(nB, x / 8, 2, 3) - 4 * g(x, 1180, 9) - 5 * g(x, 1482, 10); if (y > top && y < 536) { l.mat[c] = 'verde'; l.tono[c] = y < top + 2.4 ? 0.6 : 0.3 } }
  const o = porMaterial(l, { verde: [0.5], piedra: [0.42], muro: [0.315, 0.375, 0.5], filo: [], tabla: [0.36], teja: [0.5, 0.74], aguja: [0.5, 0.74], vano: [] }, { esc: 2, tol: 0.5, tolT: 0.9, area: 5 })
  const visible = VENTANAS.map(([x, y, z]) => [x, y, LAGO.F / z]).filter(([x, y, k]) => { const X = Math.round((x - 1172) * 4), Y = Math.round((y + 0.6 * k - 330) * 4); return l.mat[Y * l.W + X] === 'vano' })
  return { ...o, ventanas: visible.map(([x, y, k]) => [x - 0.4 * k, y, k].map(v => Math.round(v * 10) / 10)) }
}

// ---------- Easel, lantern and what stands on the tray ----------

// Seen with its own centre; the ground is y = 0, the board stands 3.3 m away.
const ATRIL = { F: 1400, ojo: 1.02, xv: 296, yv: 505 }
const wx = (x, z) => ((x - ATRIL.xv) * z) / ATRIL.F, wy = (y, z) => ATRIL.ojo - ((y - ATRIL.yv) * z) / ATRIL.F
const CIELO = n3([0.72, 0.5, -0.32])
const FAROL = [wx(245, 2.9), wy(252, 2.9), 2.9]
const cruz3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const resta = (a, b) => a.map((v, i) => v - b[i])
// Beam of section w x d from p to q; `cara` is the direction its wide face looks to.
function viga(p, q, w, d, tex, cara = [0, 0, -1]) {
  const L = Math.hypot(...resta(q, p)), v = n3(resta(q, p)), u = n3(cruz3(v, cara)), n = cruz3(u, v), at = (i, k) => [0, 1, 2].map(j => p[j] + u[j] * i + n[j] * k)
  const t = c => (s, h, P) => tex(s, h, P, c)
  return [
    { o: at(-w / 2, d / 2), u, v, a: w, b: L, n, tex: t('frente') }, { o: at(-w / 2, -d / 2), u, v, a: w, b: L, n: n.map(k => -k), tex: t('atras') },
    { o: at(-w / 2, -d / 2), u: n, v, a: d, b: L, n: u.map(k => -k), tex: t('a') }, { o: at(w / 2, -d / 2), u: n, v, a: d, b: L, n: u, tex: t('b') },
    { o: [0, 1, 2].map(j => q[j] - (u[j] * w) / 2 - (n[j] * d) / 2), u, v: n, a: w, b: d, n: v, tex: t('fin') },
  ]
}
const veta = (sem, m, k0 = 1) => (s, t) => ({ m, k: k0 * (1 + 0.1 * fbm(nA, s * 60 + sem * 9, t * 5 + sem, 2) - (Math.abs(fbm(nB, s * 34 + sem * 7, t * 2.2 + sem, 2)) < 0.03 ? 0.2 : 0)) })
const disco = (c, r, m, n = [0, 0, -1]) => { const u = n3(cruz3([0, 1, 0], n)), v = cruz3(n, u); return { o: [0, 1, 2].map(i => c[i] - r * (u[i] + v[i])), u, v, a: 2 * r, b: 2 * r, n, tex: (s, t) => { const d = Math.hypot(s - r, t - r) / r; return d > 1 ? null : { m, k: d > 0.78 ? 1.5 : 0.9 + 0.5 * ((s - r) - (r - t)) / r * -0.4 } } } }
function pata(p, q, sem) {
  const en = t => p.map((v, i) => v + (q[i] - v) * t), lado = n3([q[2] - p[2], 0, p[0] - q[0]]).map(Math.abs), S = []
  const ancho = [1, 0, 0]
  for (const k of [-1, 1]) S.push(...viga(en(0).map((v, i) => v + ancho[i] * k * 0.0155), en(0.6).map((v, i) => v + ancho[i] * k * 0.0155), 0.013, 0.026, veta(sem + k, 'madera')))
  S.push(...viga(en(0.42), en(0.985), 0.018, 0.02, veta(sem + 5, 'madera', 0.86)))
  S.push(...viga(en(0.575), en(0.615), 0.05, 0.034, () => ({ m: 'laton', k: 1 })), ...viga(en(0.975), q, 0.02, 0.022, () => ({ m: 'laton', k: 0.7 })))
  const c = en(0.594); S.push(disco([c[0], c[1], c[2] - 0.03], 0.013, 'laton'))
  void lado
  return S
}
const PIES = [[wx(108, 3.0), 0, 3.0], [wx(486, 3.0), 0, 3.0], [0.06, 0, 4]]
const patas = () => [
  ...pata([0.012, wy(622, 3.36), 3.37], PIES[2], 21), ...pata([-0.035, wy(622, 3.28), 3.27], PIES[0], 3), ...pata([0.035, wy(622, 3.28), 3.27], PIES[1], 12),
  ...caja([-0.05, wy(640, 3.3), 3.24], [0.1, 0.045, 0.1], () => ({ m: 'oscura', k: 1 })), disco([0, wy(630, 3.24), 3.235], 0.011, 'laton'),
]
const MESA = { z0: 2.97, z1: 3.32, y: wy(601, 3.32) }
const tablero = () => [
  ...caja([wx(196, 3.3), MESA.y, 3.3], [wx(396, 3.3) - wx(196, 3.3), wy(296, 3.3) - MESA.y, 0.02], (s, t, p, c) => (c === 'frente' ? { m: 'tabla', k: 1 + 0.12 * fbm(nA, s * 50, t * 4, 2) - (Math.abs(fbm(nB, s * 26, t * 1.8, 2)) < 0.03 ? 0.22 : 0) + (s < 0.006 || t > wy(296, 3.3) - MESA.y - 0.006 ? 0.5 : 0) } : { m: 'tabla', k: 1.25 })),
]
const mesa = () => [
  ...caja([-0.258, MESA.y - 0.028, MESA.z0], [0.516, 0.028, MESA.z1 - MESA.z0], (s, t, p, c) => (c === 'arriba' ? { m: 'mesa', k: 0.94 + 0.1 * fbm(nA, s * 6, t * 60, 2) - (Math.abs(((t / 0.1) % 1) - 0.5) > 0.475 ? 0.3 : 0) + (t < 0.007 ? 0.4 : 0) } : { m: 'mesa', k: c === 'frente' ? (t < 0.004 ? 0.8 : 1.12) : 1 })),
  ...caja([-0.055, MESA.y - 0.05, MESA.z0 + 0.03], [0.11, 0.024, 0.2], () => ({ m: 'oscura', k: 1 })),
]
const mastil = () => [
  ...viga([0, wy(640, 3.33), 3.34], [0, wy(222, 3.33), 3.34], 0.036, 0.016, veta(31, 'madera', 0.9)),
  ...caja([-0.034, wy(306, 3.29), 3.275], [0.068, 0.062, 0.07], () => ({ m: 'oscura', k: 1.1 })),
]
const MADERAS = { oscura: [0.42], madera: [0.36, 0.52], tabla: [0.36], mesa: [0.4, 0.56], laton: [0.44] }
const OP = { esc: 2, tol: 0.35, tolT: 0.7, area: 7 }
const ve = (S, caja0, niveles, o = {}) => { const l = rayos(S, { ...caja0, cam: ATRIL, luz: CIELO, amb: 0.3, dif: 0.55, sombra: 0.35, ...o }); return porMaterial(l, Object.fromEntries(Object.entries(niveles).filter(([m]) => l.mat.includes(m))), { ...OP, ...o }) }
const caballete = () => ({
  patas: ve([...patas(), ...mesa().map(s => ({ ...s, tex: () => null }))], { x0: 90, y0: 604, w: 420, h: 392, e: 3 }, MADERAS),
  mastil: ve(mastil(), { x0: 270, y0: 210, w: 60, h: 106, e: 4 }, MADERAS),
  tablero: ve(tablero(), { x0: 186, y0: 290, w: 220, h: 318, e: 3 }, { tabla: MADERAS.tabla }),
  mesa: ve([...mesa(), ...tablero().map(s => ({ ...s, tex: () => null }))], { x0: 160, y0: 594, w: 280, h: 50, e: 4 }, MADERAS),
})
// The arm it hangs from is drawn in the scene. Seen from its own height: from the ground the thin base tilts and the open underside shows.
const CAM_FAROL = { ...ATRIL, ojo: ATRIL.ojo + ((ATRIL.yv - 262) * 2.9) / ATRIL.F, yv: 262 }
function farol() {
  const [cx, , cz] = FAROL, th = 0.5, A = [Math.cos(th), 0, Math.sin(th)], B = [-Math.sin(th), 0, Math.cos(th)], Y = y => wy(y, 2.9), en = (i, y, k) => [cx + A[0] * i + B[0] * k, y, cz + A[2] * i + B[2] * k]
  const pieza = (r, y0, y1, k = 1) => caja(en(-r, Y(y0), -r), [2 * r, Y(y1) - Y(y0), 2 * r], (s, t, p, c) => ({ m: 'hierro', k: c === 'arriba' ? 1.7 * k : k }), A, B)
  const piram = (r0, r1, y0, y1) => [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => { const h = Y(y1) - Y(y0), L = Math.hypot(h, r0 - r1), n0 = [A[0] * a + B[0] * b, 0, A[2] * a + B[2] * b], u = [-n0[2], 0, n0[0]]; return { o: [0, 1, 2].map(j => (j === 1 ? Y(y0) : [cx, 0, cz][j]) + n0[j] * r0 - u[j] * r0), u, v: [(-n0[0] * (r0 - r1)) / L, h / L, (-n0[2] * (r0 - r1)) / L], a: 2 * r0, b: L, n: n3([n0[0] * h, r0 - r1, n0[2] * h]), tex: (s, t) => (Math.abs(s - r0) < r0 + ((r1 - r0) * t) / L ? { m: 'hierro', k: 1.15 } : null) } })
  const S = [
    ...pieza(0.034, 292, 287), ...pieza(0.0285, 287, 283, 0.85), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => caja(en(a * 0.0245 - 0.002, Y(284), b * 0.0245 - 0.002), [0.004, Y(245) - Y(284), 0.004], () => ({ m: 'hierro', k: 1 }), A, B)),
    ...pieza(0.0285, 247, 244), ...piram(0.035, 0.012, 245, 235), ...pieza(0.011, 236, 231.5, 1.1), ...piram(0.016, 0.003, 232.5, 228),
  ]
  const o = porMaterial(rayos(S, { x0: 218, y0: 222, w: 54, h: 76, e: 8, cam: CAM_FAROL, luz: CIELO, amb: 0.3, dif: 0.55, sombra: 0.4 }), { hierro: [0.4, 0.6] }, { esc: 4, tol: 0.16, tolT: 0.2, area: 1 })
  return o.hierro
}

// ---------- Paint box with the readout ----------

const CAJ = { F: 1344, ojo: 0.86, xv: 118, yv: -285 }
const ZB = 2.4, PROF = 0.19, ALTO = 0.13, AN = 0.414, TAPA = 0.208, INC = 0.2
const cPx = p => [CAJ.xv + (p[0] * CAJ.F) / p[2], CAJ.yv + ((CAJ.ojo - p[1]) * CAJ.F) / p[2]]
const enTapa = (s, t, k = 0) => [s - AN / 2, ALTO + 0.004 + t * Math.cos(INC) + k * Math.sin(INC), ZB + PROF + t * Math.sin(INC) - k * Math.cos(INC)]
function estuche() {
  const X = -AN / 2, luz = CIELO, madera = (sem, k0 = 1) => (s, t) => ({ m: 'caoba', k: k0 * (1 + 0.12 * fbm(nA, s * 5 + sem, t * 60 + sem, 2) - (Math.abs(fbm(nB, s * 3 + sem, t * 30 + sem, 2)) < 0.035 ? 0.2 : 0)) })
  const tapaCaja = (s0, t0, w, h, k0, k1, tex) => {
    const u = [1, 0, 0], v = [0, Math.cos(INC), Math.sin(INC)], n = [0, Math.sin(INC), -Math.cos(INC)], at = (s, t, k) => enTapa(s, t, k)
    return [{ o: at(s0, t0, k1), u, v, a: w, b: h, n, tex }, { o: at(s0, t0 + h, k0), u, v: n, a: w, b: k1 - k0, n: v, tex }, { o: at(s0, t0, k0), u, v: n, a: w, b: k1 - k0, n: v.map(q => -q), tex }, { o: at(s0, t0, k0), u: n, v, a: k1 - k0, b: h, n: [-1, 0, 0], tex }, { o: at(s0 + w, t0, k0), u: n, v, a: k1 - k0, b: h, n: [1, 0, 0], tex }]
  }
  const m = 0.013, godete = (i, j) => { const x = 0.026 + i * 0.0612, y = 0.026 + j * 0.075; return [x, y] }
  const S = [
    ...tapaCaja(0, 0, AN, TAPA, -0.008, 0, () => ({ m: 'fondo', k: 1 })),
    ...tapaCaja(0, TAPA - m, AN, m, 0, 0.028, madera(3)), ...tapaCaja(0, 0, AN, m, 0, 0.028, madera(9)), ...tapaCaja(0, 0, m, TAPA, 0, 0.028, madera(5)), ...tapaCaja(AN - m, 0, m, TAPA, 0, 0.028, madera(7)),
    { o: [X, 0, ZB], u: [1, 0, 0], v: [0, 1, 0], a: AN, b: ALTO, n: [0, 0, -1], tex: (s, t) => { const c = Math.abs(s - AN / 2); if (c < 0.017 && t > ALTO - 0.028) return { m: 'laton', k: c < 0.004 && t < ALTO - 0.012 && t > ALTO - 0.02 ? 0.4 : 1.4 }; if ((s < 0.03 || s > AN - 0.03) && t > ALTO - 0.03 && Math.min(s, AN - s) + (ALTO - t) < 0.036) return { m: 'laton', k: 1.2 }; return madera(11, 1.06)(s, t) } },
    { o: [X, ALTO, ZB], u: [1, 0, 0], v: [0, 0, 1], a: AN, b: PROF, n: [0, 1, 0], tex: (s, t) => {
      if (s < m || s > AN - m || t < m || t > PROF - m * 0.6) return madera(13, 0.9)(s, t)
      for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const [x, y] = godete(i, j), a = s - x, b = t - y; if (a > 0 && a < 0.054 && b > 0 && b < 0.064) { const d = Math.min(a, 0.054 - a, b, 0.064 - b); if (d < 0.0055) return { m: 'godete', k: 0.9 + (b > 0.06 ? -0.3 : 0) }; const hueco = Math.hypot((a - 0.028 - 0.004 * (i % 3)) / 0.013, (b - 0.03) / 0.012) < 1 + 0.3 * fbm(nC, a * 90 + i, b * 90 + j, 2); return { m: `p${j * 6 + i}`, fija: b > 0.05 ? 0.2 : hueco && (i + j) % 2 ? 0.7 : 0.5 } } }
      return { m: 'metal', k: 1 }
    } },
  ]
  const l = rayos(S, { x0: -8, y0: -26, w: 252, h: 226, e: 4, cam: CAJ, luz, amb: 0.34, dif: 0.6, sombra: 0.4 })
  const o = porMaterial(l, { fondo: [0.3], caoba: [0.42, 0.56, 0.72], metal: [], godete: [], laton: [0.6], ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`p${i}`, []])) }, { esc: 2, tol: 0.35, tolT: 0.8, area: 6 })
  const hueco = [[m, m], [AN - m, m], [AN - m, TAPA - m], [m, TAPA - m]].map(([s, t]) => cPx(enTapa(s, t)).map(v => Math.round(v * 10) / 10))
  console.log('hueco de la tapa', JSON.stringify(hueco))
  const pig = Array.from({ length: 12 }, (_, i) => o[`p${i}`][0]); for (let i = 0; i < 12; i++) delete o[`p${i}`]
  return { ...o, pigmentos: pig }
}

// ---------- Meadow ----------

const yS = x => 712 + 300 * sm(450, 1450, x) ** 1.5 + 5 * Math.sin(x / 83 + 1) + 3 * Math.sin(x / 29) - 9 * g(x, 640, 60)
// Ground that rolls towards the lake under a grassy edge, and the shadow the easel casts on it from the lantern.
function prado() {
  const x0 = -20, y0 = 680, W = 770, H = 172, e = 0.5, l = { x0, y0, W, H, e, masa: new Float32Array(W * H), tono: new Float32Array(W * H) }, som = new Float32Array(W * H), r = mulberry(77), al = (a, b) => a + r() * (b - a)
  const opaco = [...tablero(), ...mesa(), ...patas()], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const tapado = p => { const d = resta(FAROL, p); for (const s of opaco) { const q = punto(d, s.n); if (Math.abs(q) < 1e-7) continue; const t = punto(resta(s.o, p), s.n) / q; if (t < 0.01 || t > 0.99) continue; const v = p.map((c, i) => c + d[i] * t - s.o[i]), a = punto(v, s.u), b = punto(v, s.v); if (a >= 0 && b >= 0 && a <= s.a && b <= s.b) return true } return false }
  const alt = (a, b) => 62 * fbm(nA, a / 190, b / 90, 2, 0.4) + 7 * fbm(nB, a / 40, b / 26, 2)
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const x = X / e + x0, y = Y / e + y0, c = Y * W + X; if (y < yS(x)) continue
    const f = 260 / (y - 505), a = (x - 800) * f, b = 520 * f, d = 3
    l.masa[c] = 1
    l.tono[c] = 0.5 + 0.55 * ((alt(a, b + d) - alt(a, b - d)) / (2 * d)) - 0.3 * ((alt(a + d, b) - alt(a - d, b)) / (2 * d)) * lim((1372 - x) / 500, -1, 1) + 0.16 * sm(34, 0, y - yS(x)) + 0.05 * fbm(nC, a / 16, b / 7, 2)
    const z = (1400 * 1.02) / (y - 505); som[c] = tapado([((x - 296) * z) / 1400, 0, z]) ? 1 : 0
  }
  const t = (f, n, a, k) => aTrazo(contornos(f, W, H, n, -1), { X0: x0, Y0: y0, paso: 2, esc: 1, curva: true, tol: ([x, y]) => k * (0.5 + (y - 690) / 180) * (1 + 0.6 * trasChat(x)), areaMin: ([x, y]) => a * (0.35 + (y - 690) / 110) * (1 + trasChat(x)) })
  const osc = l.tono.map((v, i) => (l.masa[i] ? 1 - v : -9)), cla = l.tono.map((v, i) => (l.masa[i] ? v : -9))
  // Grass blades along the shore.
  let borde = 'M-20 1010V715l', [px, py] = [-20, 715]
  const va = (x, y) => { const [a, b] = [Math.round(x), Math.round(y)]; if (a !== px || b !== py) borde += ` ${a - px} ${b - py}`; [px, py] = [a, b] }
  for (let x = -18; x < 1500; ) { const y = yS(x), f = (y - 505) / 330, h = f * (3 + 10 * (0.5 + 0.5 * fbm(nB, x / 34, 4, 2)) ** 1.5) * al(0.5, 1.3), w = al(4, 9) * f * (1 + 1.4 * trasChat(x)); va(x, y); va(x + w * al(0.1, 0.8) + h * 0.2, y - h); x += w }
  return { masa: borde.replace(/ (?=-)/g, '').replace('l ', 'l') + 'V1010z', sombra: t(osc, cuantil(l, osc, l.masa, 0.7), 1300, 4.5), luz: t(cla, cuantil(l, cla, l.masa, 0.66), 1000, 4), brillo: t(cla, cuantil(l, cla, l.masa, 0.88), 500, 3.6), caballete: t(desenfoque(som, W, H, 2), 0.5, 900, 3) }
}

const piedra = o => { const { masa, medio, claro } = roca({ luz: [0.62, 0.66, 0.34], liso: true, ...o }); return [masa, medio, claro] }
const piedras = () => [
  piedra({ w: 92, h: 36, sem: 3, techo: 0.5, hundida: 40, bloques: [[-0.06, 0.8, 1], [0.27, 0.5, 0.66, 0.1]] }),
  piedra({ w: 84, h: 38, sem: 12, planos: 9, techo: 0.44, hundida: 44, bloques: [[0.04, 0.84, 1], [-0.3, 0.46, 0.6, 0.12]] }),
]

// ---------- Output ----------

const PIEZAS = { CABALLETE: caballete, FAROL_H: farol, ESTUCHE: estuche, PRADO: prado, PIEDRAS: piedras, NUBES: () => nubes(BANCOS), CUMBRES: () => cumbres(), LOMAS: lomas, ORILLA: orilla, PUEBLO: pueblo }

const ruta = join(ROOT, 'hooks', 'acuarela-relieve.ts'), pide = process.argv.slice(2)
const M = existsSync(ruta) && pide.length ? { ...(await import(pathToFileURL(ruta))) } : {}
for (const [k, f] of Object.entries(PIEZAS)) if (!pide.length || pide.includes(k)) M[k] = limpia(f())
writeFileSync(ruta, `// Generado por tools/acuarela.mjs; no editar a mano.\n${Object.keys(PIEZAS).filter(k => M[k]).map(k => `export const ${k} = ${ts(M[k])}\n`).join('')}`.replaceAll('\n', '\r\n'))
for (const [k, v] of Object.entries(M)) console.log(k.padEnd(10), peso(v), typeof v === 'object' ? Object.entries(v).map(([q, d]) => `${q} ${Array.isArray(d) ? d.map(peso).join('+').slice(0, 60) : peso(d)}`).join('  ').slice(0, 260) : '')
