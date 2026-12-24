// node tools/faro.mjs  Rebuilds hooks/faro-relieve.ts: the headland and the reef of the Lighthouse, the swell, the bursts of spray,
// the smoke and the storm clouds, simulated and traced as flat outlines. Takes about 3 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, extiende, fbm, muestra, mulberry, proyecta, relieve, roca, ruido, suave } from './terreno.mjs'

const INC = 0.3

// ---------- Rock ----------

const n3 = v => { const m = Math.hypot(...v); return v.map(q => q / m) }

function costa(cfg) {
  const { sem, luz: L0, vista } = cfg, L = n3(L0)
  const nb = ruido(sem + 11), nv = ruido(sem + 12), nd = ruido(sem + 13), ne = ruido(sem + 14)
  const forma = cfg.forma
  const t = relieve({ X0: cfg.X0, X1: cfg.X1, D: cfg.D, cel: 1.5, sem, amp: (x, z, v) => (cfg.amp ?? 10) * (cfg.quieto ? 1 - cfg.quieto(x, z) : 1), esc: 46, pasos: cfg.pasos ?? 14, K: 0.16, talud: 5, m: 0.5, dif: 0.02, A0: 1.5, arr: 12, piso: -70, forma: (x, z) => forma(x, z),
    fijo: (x, z, h) => {
      const q = cfg.quieto ? cfg.quieto(x, z) : 0
      // Ledges: the height flattens along tilted layers of uneven thickness.
      const g = cfg.capa ?? 30, buz = (cfg.buza ?? 0.12) * x + 9 * fbm(nb, x / 70, z / 70, 2)
      const u = (h + buz) / g, k = Math.floor(u), f = u - k, esc = (k + suave((f - 0.5) / 0.42)) * g - buz
      let v = h + (esc - h) * (cfg.repisa ?? 0.6) * (1 - q)
      // Vertical cracks
      const c = Math.abs(fbm(nv, x / 26 + 0.02 * z, z / 60, 3, 0.55))
      v -= (cfg.grieta ?? 12) * (1 - q) * Math.max(0, 1 - c * 9)
      v += (1 - q) * (3.2 * fbm(nd, x / 13, z / 13, 4, 0.6) + 5 * (0.4 - Math.abs(fbm(ne, x / 30, z / 30, 2)) * 2))
      return cfg.plano ? cfg.plano(x, z, v) : v
    } })
  const { W, N, h, flujo, cel, X0 } = t
  const p = proyecta(t, vista), H = p.H
  const hs = desenfoque(h, W, N, 2), masa = desenfoque(h, W, N, 6), ancho = desenfoque(h, W, N, 10)
  const der = (f, i, j) => [(f[j * W + Math.min(W - 1, i + 1)] - f[j * W + Math.max(0, i - 1)]) / (2 * cel), (f[Math.min(N - 1, j + 1) * W + i] - f[Math.max(0, j - 1) * W + i]) / (2 * cel)]
  const lum = (f, i, j) => { const [gx, gz] = der(f, i, j), n = Math.hypot(gx, gz, 1); return (-gx * L[0] + L[1] - gz * L[2]) / n }
  const luz = new Float32Array(W * N), techo = new Float32Array(W * N), agua = new Float32Array(W * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) { const c = j * W + i; luz[c] = 0.55 * lum(hs, i, j) + 0.45 * lum(masa, i, j) - 0.012 * Math.max(-10, Math.min(14, ancho[c] - hs[c])); const [gx, gz] = der(hs, i, j); techo[c] = 1 / Math.hypot(gx, gz, 1); agua[c] = Math.log2(1 + flujo[c] / 10) }
  const nuevo = () => new Float32Array(W * H).fill(NaN), tono = nuevo(), plano = nuevo(), cho = nuevo(), alt = nuevo(), pas = nuevo(), pasL = nuevo(), ng = ruido(sem + 30), nh = ruido(sem + 31)
  const aguaS = desenfoque(agua, W, N, 1), nf = ruido(sem + 20)
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const z = p.zi[q * W + i]; if (z < 0) continue
    const m = f => muestra(f, W, N, i, z), c = q * W + i, x = X0 + i * cel, y = vista.Y0 + q * vista.paso
    tono[c] = m(luz); plano[c] = m(techo); alt[c] = m(h)
    if (cfg.pasto) {
      const zz = z * cel, k = m(techo)
      // Grass stays where the rock is gentle and hangs over the rim.
      pas[c] = 2.6 * (k - 0.62) + 0.75 * fbm(ng, x / 15, y / 9, 4, 0.6) + 0.35 * fbm(nh, x / 3.2, y / 14, 2) - 1.6 * suave((cfg.pasto.alto - m(h)) / 34) - 2 * suave((x - cfg.pasto.hasta) / 40) + (cfg.pasto.extra?.(x, y) ?? 0)
      pasL[c] = pas[c] < 0 ? -1 : 0.9 * (m(luz) - 0.5) + 0.7 * fbm(nh, x / 24, y / 4.5, 4, 0.58)
    }
    cho[c] = 0.09 * m(aguaS) + 1.5 * fbm(nf, (x + 2.5 * fbm(nf, 7, y / 24, 2)) / 5.5, y / 210, 2, 0.45) + 0.025 * (m(ancho) - m(hs)) + (cfg.moja?.(x, y, m(h)) ?? 0)
  }
  const tapa = Math.round((cfg.tapa - vista.Y0) / vista.paso)
  const prep = f => { const o = f.slice(); for (let i = 0; i < W; i++) for (let q = tapa; q < H; q++) o[q * W + i] = o[tapa * W + i]; return tres(extiende(o, W, H), W, H) }
  const v = []; for (let q = 0; q < tapa; q++) for (let i = 0; i < W; i++) if (!Number.isNaN(tono[q * W + i])) v.push(tono[q * W + i])
  v.sort((a, b) => a - b); const cu = k => v[Math.floor(v.length * k)]
  const op = (a, tol) => ({ X0, Y0: vista.Y0, paso: vista.paso, esc: 1, tol: () => tol, areaMin: () => a })
  const T = prep(tono)
  const capa = (f, n, s, a, tol, curva) => aTrazo(contornos(f, W, H, n, s), { ...op(a, tol), curva })
  const liso = [...p.perfil].map((_, i, v) => v.slice(Math.max(0, i - 3), i + 4).sort((a, b) => a - b)[Math.min(3, (Math.min(W, i + 4) - Math.max(0, i - 3)) >> 1)])
  const per = liso.map((y, i) => [X0 + i * cel, Math.min(cfg.tapa, y)])
  const masaD = aTrazo([[...per, [per.at(-1)[0], cfg.tapa], [per[0][0], cfg.tapa]]], { X0: 0, Y0: 0, paso: 1, esc: 1, tol: () => 0.7, areaMin: () => 0 })
  const [s0, s1, l0, l1] = cfg.cortes ?? [0.22, 0.46, 0.7, 0.9]
  return { masa: masaD, hondo: capa(T, cu(s0), 1, cfg.area ?? 26, cfg.tol ?? 1), sombra: capa(T, cu(s1), 1, cfg.area ?? 26, cfg.tol ?? 1), claro: capa(T, cu(l0), -1, cfg.area ?? 26, cfg.tol ?? 1), filo: capa(T, cu(l1), -1, 40, 1.45), ...(cfg.pasto ? { pasto: capa(prep(pas), 0.05, -1, 22, 0.8), brote: capa(prep(pasL), 0.15, -1, 20, 0.9), mata: capa(prep(pasL.map((q, i) => (pas[i] < 0 ? 1 : q))), -0.12, 1, 22, 0.9) } : {}), chorro: capa(prep(cho), cfg.chorro ?? 0.75, -1, 26, 0.9, true), perfil: per }
}

// ---------- Shapes ----------

const [RA, RB] = [ruido(501), ruido(502)]
const curva = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [p, q] = [pts[i - 1], pts[i]]; return p[1] + (q[1] - p[1]) * suave((x - p[0]) / (q[0] - p[0])) } return pts.at(-1)[1] }
const TERR = 168
// Buttresses [x, z, radius, height]: they break the front into masses that step down to the sea.
const CF = [[-10, 232, 40, 158], [58, 252, 32, 98], [100, 214, 40, 150], [172, 236, 32, 112], [226, 236, 46, 160], [196, 250, 30, 104], [236, 256, 24, 62], [270, 222, 36, 140], [326, 238, 32, 92], [366, 200, 38, 138], [420, 178, 34, 118], [398, 234, 26, 56], [458, 160, 30, 84], [494, 178, 26, 52], [528, 196, 20, 26], [20, 280, 26, 44], [146, 278, 24, 38], [300, 268, 22, 34]]
// Landings [x, z, rx, rz, height]: the house, the tower and the bell each sit at their own height.
const RELLANOS = [[158, 134, 78, 32, 171], [290, 134, 54, 30, 170], [232, 164, 44, 20, 169], [342, 160, 40, 18, 167], [392, 152, 28, 16, 163], [166, 172, 40, 12, 169], [50, 96, 34, 14, 197]]
const PUNTA = {
  sem: 77, X0: -40, X1: 570, D: 400, luz: [0.74, 0.5, 0.36], tapa: 742, area: 62, tol: 1.55,
  vista: { Y0: 440, Y1: 770, Yb: 712, inc: INC, zc: 150, paso: 1.5 },
  forma: (x, z) => {
    const cima = curva([[-40, 238], [20, 226], [64, 204], [112, 180], [180, 174], [250, 170], [320, 168], [372, 161], [412, 146], [450, 118]], x) + 9 * fbm(RA, x / 46, z / 34, 3, 0.5) - 0.06 * (z - 120)
    const frente = 208 + 36 * fbm(RA, x / 58, 3, 3, 0.55) + 26 * Math.exp(-(((x - 236) / 40) ** 2)) + 12 * Math.exp(-(((x - 372) / 30) ** 2)), fondo = 76 + 34 * fbm(RB, x / 50, 8, 3, 0.55)
    const d = Math.min(frente - z, z - fondo + 6, (442 + 30 * fbm(RB, z / 38, 1, 2) - x) * 0.85)
    // The rim rounds off before it drops.
    let v = cima - 2.2 * 15 * Math.log(1 + Math.exp(-d / 15))
    for (const [cx, cz, r, h] of CF) { const an = Math.atan2(z - cz, x - cx), rr = r * (0.55 + 0.4 * fbm(RA, Math.cos(an) * 1.4 + cx, Math.sin(an) * 1.4, 2)), q = Math.hypot(x - cx, (z - cz) * 1.05) - rr; v = Math.max(v, h - 2.1 * 6 * Math.log(1 + Math.exp(q / 6)) - 0.1 * Math.max(0, z - cz)) }
    return Math.max(-60, v)
  },
  quieto: (x, z) => 0.82 * suave((410 - x) / 30) * suave((200 - z) / 24) * suave((z - 70) / 20) * suave((x - 70) / 50),
  plano: (x, z, v) => { for (const [cx, cz, rx, rz, y] of RELLANOS) { const q = Math.hypot((x - cx) / rx, (z - cz) / rz) * (1 + 0.14 * fbm(RA, x / 19, z / 13, 2)), k = 1 - suave((q - 0.8) / 0.5); v = v * (1 - k) + (y + 1.2 * fbm(RA, x / 12, z / 8, 2)) * k } return v },
  moja: (x, y) => 0.5 * suave((x - 330) / 120) - 0.9 * suave((640 - y) / 60) - 0.1 - 2 * suave((x - 462) / 12),
  pasto: { alto: 118, hasta: 470, extra: (x, y) => 2.2 * Math.exp(-(((x - 222) / 26) ** 2) - (((y - 567) / 9) ** 2)) },
  cortes: [0.15, 0.44, 0.7, 0.91], buza: 0.2, capa: 36, repisa: 0.8, grieta: 7, amp: 13, pasos: 7,
}
// Reef: spires of different heights.
const AG = [[1262, 128, 34, 104, 1.1], [1322, 140, 46, 176, 0.9], [1392, 120, 40, 138, 1], [1452, 150, 44, 92, 1.1], [1540, 120, 52, 122, 0.9], [1218, 176, 26, 46, 1.2], [1360, 196, 40, 62, 1.1], [1492, 196, 34, 44, 1.2], [1610, 160, 60, 96, 1]]
const ROMPIENTE = {
  sem: 91, X0: 1160, X1: 1640, D: 300, luz: [-0.78, 0.5, 0.34], tapa: 742, area: 44, tol: 1.45,
  vista: { Y0: 480, Y1: 760, Yb: 716, inc: INC, zc: 150, paso: 1.5 },
  forma: (x, z) => {
    let v = -60
    for (const [cx, cz, r, h, s] of AG) { const an = Math.atan2(z - cz, x - cx), rr = r * (1 + 0.32 * fbm(RA, Math.cos(an) * 1.4 + cx, Math.sin(an) * 1.4, 2)); const d = Math.hypot(x - cx - (h * 0.1), (z - cz) * 1.1) - rr * 0.35; v = Math.max(v, h - Math.max(0, d) * s * 1.75 - 14 * Math.max(0, -(x - cx) / r + 0.2)) }
    return v
  },
  buza: -0.26, capa: 34, repisa: 0.8, grieta: 8, moja: (x, y) => 0.22 - 1.2 * suave((590 - y) / 40), amp: 16, pasos: 9,
}

// ---------- Water and sky ----------

const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const campo = (X0, Y0, w, h, paso, f) => { const W = Math.round(w / paso), H = Math.round(h / paso), o = new Float32Array(W * H); for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) o[q * W + i] = f(X0 + i * paso, Y0 + q * paso); return { o, W, H, X0, Y0, paso } }
const chat = x => suave((x - 400) / 90) * suave((1190 - x) / 90)
const linea = (c, n, area, tol, { esc = 1, curva = true, s = -1 } = {}) => aTrazo(contornos(tres(c.o, c.W, c.H), c.W, c.H, n, s), { X0: c.X0, Y0: c.Y0, paso: c.paso, esc, curva, tol: ([x]) => tol * (1 + 0.6 * chat(x)), areaMin: ([x]) => area * (1 + 2.5 * chat(x)) })

// A row of swell: uneven crests, a dark face, a translucent lip, falling foam and lace in the trough.
function fila({ y0, A, F, sem, ancho, fuerza = [], collar = [], paso = 1.5, area = 12, tol = 0.8, rompe = 0.55, rizo = 1, bajo, tubo, esc = 1 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), [n1, n2, n3, n4, n5] = [1, 2, 3, 4, 5].map(k => ruido(sem * 7 + k))
  const X0 = -60, w = 1720, cs = []
  for (let x = X0 - ancho; x < X0 + w + ancho; x += ancho * al(0.42, 1.05)) cs.push([x, al(0.25, 0.85) * (1 - 0.25 * chat(x)), ancho * al(0.3, 0.62)])
  for (const [x, h, an] of fuerza) { for (const c of cs) if (Math.abs(c[0] - x) < an * 1.3) c[1] *= 0.3; cs.push([x, h, an]) }
  const alto = x => { let v = 0; for (const [c, h, an] of cs) { const d = (x - c) / (x < c ? an * 1.25 : an * 0.8); v = Math.max(v, h * Math.exp(-(Math.abs(d) ** 1.55))) } return A * (v + 0.09 * fbm(n1, x / (ancho * 0.2), 1, 3, 0.5) * (0.4 + v)) }
  const H = {}; const hh = x => (H[x] ??= alto(x))
  const cre = x => y0 - hh(x)
  const alt = bajo ?? F * 1.9
  const Y0 = y0 - A * 1.35 - 6, T = campo(X0, Y0, w, A * 1.35 + 6 + alt, paso, () => 0), E = { ...T, o: T.o.slice() }
  for (let q = 0; q < T.H; q++) for (let i = 0; i < T.W; i++) {
    const x = X0 + i * paso, y = Y0 + q * paso, h = hh(x), k = h / A, c = cre(x), v = (y - c) / F, id = q * T.W + i
    if (v < -0.02) { T.o[id] = 0; E.o[id] = -1; continue }
    const u = x + F * 0.5 * v * (0.4 + k), pl = 1 - suave(v / 1.1)
    const ch = fbm(n2, u / (F * 0.75), (y - c * 0.6) / (F * 0.16), 4, 0.55)
    T.o[id] = 0.52 * Math.exp(-(((v - 0.1) / 0.17) ** 2)) * suave((k - 0.25) / 0.5) - 0.42 * k * Math.exp(-(((v - 0.62) / 0.36) ** 2)) + 0.2 * suave((v - 0.8) / 0.7) + 0.62 * rizo * ch * (0.55 + 0.45 * (1 - pl))
    const roto = suave((k - rompe) / 0.22)
    const cae = 0.07 + 0.34 * lim(0.5 + 1.1 * fbm(n3, u / (F * 0.24), 2 + v * 0.6, 3, 0.6)) * (0.4 + k)
    let e = roto > 0 ? 1.1 * roto * (1 - v / cae) + 0.55 * fbm(n4, x / (F * 0.16), y / (F * 0.13), 3, 0.6) * roto : -1
    let limpio = 0
    if (tubo) {
      const p = (x - tubo[0]) / (tubo[1] - tubo[0]) + 0.05 * fbm(n1, y / (F * 0.3), 4, 2)
      if (p > 0 && p < 1.25) {
        const vl = 0.66 * suave((p - 0.08) / 0.5) + 0.07 * fbm(n3, x / (F * 0.13), 5, 3, 0.6) * suave(p / 0.3), hila = fbm(n4, (x - F * 0.25 * v) / (F * 0.07), v * 1.3, 3, 0.55), cierra = suave((p - 0.62) / 0.16)
        const cubre = suave((p - 0.06) / 0.08)
        if (v < vl) { T.o[id] = T.o[id] * (1 - cubre) + cubre * (0.24 + 0.5 * hila + 0.35 * (v / Math.max(0.1, vl))); e = Math.max(e * (1 - cubre), cubre * (0.95 * suave((p - 0.12) / 0.3) * (1 - (vl - v) / (0.13 + 0.2 * p)) + 1.1 * hila)) }
        else { const cubre = suave((p - 0.02 - 0.1 * (v - vl)) / 0.24), h2 = Math.exp(-(((v - vl) / 0.42) ** 2)); T.o[id] = T.o[id] * (1 - cubre) + cubre * (0.1 - 0.95 * h2 + 0.7 * fbm(n2, (x + F * 0.9 * v) / (F * 0.3), v * 3.4, 3, 0.55)); e = -1 }
        limpio = cubre * (v < vl + 0.5 ? 1 : 1 - suave((v - vl - 0.5) / 0.3))
        if (cierra > 0) { const b = fbm(n4, x / (F * 0.3), y / (F * 0.24), 4, 0.6), borde = 1.02 + 0.3 * fbm(n3, x / (F * 0.3), 8, 3) - 0.75 * suave((p - 0.95) / 0.3); e = Math.max(e, cierra * lim(1.15 * suave((borde - v) / 0.16) + 2.3 * b - 0.62, -1, 1.2)); T.o[id] *= 1 - cierra }
        if (v > 0.9 && p > 0.12 && p < 0.72) e = Math.max(e, 0.9 - Math.abs(v - 1.05 - 0.1 * fbm(n3, x / (F * 0.2), 1, 2)) / 0.13 + 0.9 * fbm(n4, x / (F * 0.14), y / (F * 0.1), 3) - (0.72 - p) * 1.2)
      }
    }
    const red = 1 - Math.abs(fbm(n5, u / (F * 0.62), (y - c * 0.75) / (F * 0.2), 3, 0.5)) * 5.5
    let zona = 1.5 * fbm(n3, x / (F * 3.2), y / (F * 0.9) + 9, 3) - 0.18 + 0.5 * roto * Math.exp(-(((v - 0.5) / 0.4) ** 2)) - 0.35 * chat(x)
    for (const [cx, rx, ry, g] of collar) zona += g * Math.exp(-(((x - cx) / rx) ** 2) - (((y - y0 - ry * 0.2) / ry) ** 2))
    zona -= 3 * limpio
    e = Math.max(e, Math.min(red, zona * 2.1) - 0.12 * suave((v - 1.3) / 0.5))
    E.o[id] = e
  }
  const orden = [...T.o].filter((v, i) => v !== 0).sort((a, b) => a - b), cu = p => orden[Math.floor(orden.length * p)]
  const per = []; for (let x = X0; x <= X0 + w; x += paso) per.push([x, cre(x)])
  const y1 = Y0 + T.H * paso
  return {
    masa: aTrazo([[...per, [X0 + w, y1 + 220], [X0, y1 + 220]]], { X0: 0, Y0: 0, paso: 1, esc, curva: false, tol: () => 0.5 + F / 130, areaMin: () => 0 }),
    luz: linea(T, cu(0.86), area * 16, tol * 2.4, { esc }), labio: linea(T, Math.max(cu(0.965), 0.2), area * 8, tol * 2, { esc }), sombra: linea({ ...T, o: T.o.map(v => (v === 0 ? 9 : v)) }, cu(0.15), area * 20, tol * 2.6, { s: 1, esc }),
    velo: linea(E, 0.1, area * 16, tol * 2.6, { esc }), espuma: linea(E, 0.42, area * 4.5, tol * 1.55, { esc }),
  }
}

// Spray: ballistic jets that break into drops, slowed by the air and carried by the wind.
function reventon({ x, y, ancho, V, t, sem, chorros = 34, gotas = 90, abre = 0.5, viento = 60, lado = 0, g = 420, gr = 5, caja, paso = 1, niveles = [0.12, 0.35, 1.5], area = [120, 8, 7], tol = 0.65 }) {
  const r = mulberry(sem), [X0, Y0, w, h] = caja, W = Math.round(w / paso), H = Math.round(h / paso), d = new Float32Array(W * H)
  const gau = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r()), kd = 0.9
  for (let j = 0; j < chorros; j++) {
    const u = (j + r()) / chorros * 2 - 1, grande = r() ** 2.2, a = lado + u * abre + gau() * 0.09, Vj = V * (0.42 + 0.58 * grande) * (1 - 0.45 * u * u), ab = 0.05 + 0.07 * r(), tj = t * (0.82 + 0.3 * r()), x0 = x + u * ancho + gau() * 5
    const nj = Math.round(gotas * (0.6 + grande))
    for (let k = 0; k < nj; k++) {
      const s = r() ** 0.75, an = a + gau() * ab * (0.5 + s), v = Vj * (0.12 + 0.88 * s) * (1 + 0.05 * gau()), f = (1 - Math.exp(-kd * tj)) / kd
      const px = x0 + Math.sin(an) * v * f + viento * tj * tj * (0.5 + s), py = y - Math.cos(an) * v * f + 0.5 * g * tj * tj * (0.25 + 0.75 * s)
      const vx = Math.sin(an) * v * Math.exp(-kd * tj) + viento * tj, vy = -Math.cos(an) * v * Math.exp(-kd * tj) + g * tj * 0.5, vm = Math.hypot(vx, vy) || 1, [ex, ey] = [vx / vm, vy / vm]
      const R = gr * (1.25 - s) * (0.4 + 1.2 * r() ** 2) * (0.7 + 0.6 * grande) + 0.8
      for (let Y = Math.floor((py - 2.6 * R - Y0) / paso); Y <= (py + 2.6 * R - Y0) / paso; Y++) for (let X = Math.floor((px - 2.6 * R - X0) / paso); X <= (px + 2.6 * R - X0) / paso; X++) {
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue
        const [dx, dy] = [X * paso + X0 - px, Y * paso + Y0 - py], q = (((dx * ex + dy * ey) / 2.6) ** 2 + (dy * ex - dx * ey) ** 2) / (R * R)
        if (q < 1) d[Y * W + X] += (1 - q) * (1.1 - 0.5 * s)
      }
    }
  }
  const c = { o: d, W, H, X0, Y0, paso }, l = desenfoque(d, W, H, 12)
  return { bruma: linea({ ...c, o: l }, niveles[0], area[0], 2.4), velo: linea({ ...c, o: desenfoque(d, W, H, 1) }, niveles[1], area[1], tol), cuerpo: linea({ ...c, o: desenfoque(d, W, H, 1) }, niveles[2], area[2], tol) }
}

// Cloud ceiling in perspective, clearer over the horizon.
function techo({ sem, hor }) {
  const [n1, n2, n3] = [1, 2, 3].map(k => ruido(sem + k))
  const c = campo(-60, -20, 1720, hor + 20, 4, (x, y) => {
    const z = 640 / (hor - y + 70), u = ((x - 760) * z) / 260 + 0.5 * z, w = z * 2.3
    const a = fbm(n1, u * 0.7 + 3, w, 3), b = fbm(n2, u * 0.7 + 9, w, 3)
    return fbm(n3, u * 0.5 + 1.2 * a, w * 0.72 + 1.2 * b, 4, 0.46) + 0.1 * Math.exp(-(((y - hor + 60) / 60) ** 2))
  })
  const o = [...c.o].sort((a, b) => a - b), cu = p => o[Math.floor(o.length * p)]
  const l = (p, s, a, t) => aTrazo(contornos(tres(c.o, c.W, c.H), c.W, c.H, cu(p), s), { X0: c.X0, Y0: c.Y0, paso: 4, esc: 0.25, curva: true, tol: () => t, areaMin: () => a })
  return { oscura: l(0.26, 1, 1400, 6.5), media: l(0.52, 1, 2000, 7), clara: l(0.74, -1, 1500, 6.5), brillo: l(0.92, -1, 700, 4) }
}

// Chimney smoke torn by the wind.
function humo({ x, y, largo, sube, sem }) {
  const n1 = ruido(sem), n2 = ruido(sem + 1)
  const c = campo(x - 10, y - sube - 50, largo + 30, sube + 70, 1, (X, Y) => { const s = (X - x) / largo; if (s < 0) return -1; const eje = y - sube * (1 - Math.exp(-s * 3.2)) + 9 * s * n1(s * 5, 1), w = 3 + 17 * s ** 0.7; return Math.exp(-(((Y - eje) / w) ** 2)) * (1.05 - s) + 0.75 * fbm(n2, (X - Y * 0.4) / 26, Y / 9, 4, 0.55) * suave(s * 5) - 0.05 })
  return { fino: linea(c, 0.3, 10, 0.7), denso: linea(c, 0.55, 8, 0.7) }
}

// ---------- Pieces ----------

const M = {}
M.PUNTA = costa(PUNTA); M.ROMPIENTE = costa(ROMPIENTE); delete M.PUNTA.perfil; delete M.ROMPIENTE.perfil
M.CIELO = techo({ sem: 40, hor: 502 })
const FILAS = [
  { y0: 509, A: 6, F: 11, ancho: 90, sem: 3, area: 7, tol: 0.7, rompe: 0.7 },
  { y0: 522, A: 13, F: 19, ancho: 140, sem: 4, area: 9, tol: 0.8, rompe: 0.66 },
  { y0: 544, A: 26, F: 34, ancho: 210, sem: 5, area: 13, tol: 1.1, rompe: 0.62 },
  { y0: 580, A: 42, F: 54, ancho: 290, sem: 7, area: 24, tol: 1.4, esc: 0.5, rompe: 0.62, fuerza: [[1500, 1.1, 150]] },
  { y0: 640, A: 62, F: 70, ancho: 330, sem: 6, area: 28, tol: 1.4, esc: 0.5, rompe: 0.6, fuerza: [[1130, 1, 150], [560, 0.8, 120]] },
  { y0: 722, A: 38, F: 80, esc: 0.5, ancho: 330, sem: 9, area: 24, tol: 1.45, collar: [[1390, 260, 34, 0.75], [250, 330, 34, 0.75]] },
  { y0: 812, A: 96, F: 118, esc: 0.5, ancho: 470, sem: 10, area: 26, tol: 1.35, fuerza: [[1395, 1.12, 250]], tubo: [1190, 1560] },
  { y0: 898, A: 60, F: 140, esc: 0.5, ancho: 560, sem: 12, area: 40, tol: 1.9, fuerza: [[1180, 0.8, 200]] },
  { y0: 984, A: 60, F: 150, esc: 0.5, ancho: 620, sem: 13, area: 36, tol: 1.4, bajo: 100 },
]
M.HUMO = humo({ x: 124, y: 462, largo: 210, sube: 34, sem: 61 })
for (const [k, o] of Object.entries({ PENA: { w: 40, h: 20, sem: 8, techo: 0.4, bloques: [[-0.06, 0.8, 1], [0.28, 0.5, 0.6, 0.1]] }, PENITA: { w: 22, h: 10, sem: 14, planos: 8, techo: 0.5 } })) { const { masa, medio, claro } = roca({ luz: [0.74, 0.55, 0.36], liso: true, ...o }); M[k] = { masa, medio, claro } }
FILAS.forEach((f, i) => { M['FILA' + i] = fila(f) })
M.GOLPE = reventon({ x: 1335, y: 700, ancho: 110, V: 1080, t: 0.72, sem: 5, abre: 0.5, viento: 90, lado: -0.04, chorros: 40, gotas: 130, gr: 6.5, caja: [1000, 120, 640, 620], area: [120, 44, 24], tol: 1.7 })
M.GOLPE2 = reventon({ x: 1548, y: 700, ancho: 50, V: 560, t: 0.55, sem: 15, abre: 0.42, viento: 70, chorros: 20, gotas: 80, caja: [1360, 380, 300, 340], area: [90, 22, 12], tol: 1 })
M.GOLPE3 = reventon({ x: 478, y: 730, ancho: 52, V: 520, t: 0.55, sem: 25, abre: 0.45, viento: 60, chorros: 22, gotas: 90, lado: 0.1, caja: [330, 400, 360, 340], area: [90, 18, 12], tol: 0.9 })
M.SALPICA = reventon({ x: 1268, y: 744, ancho: 60, V: 300, t: 0.42, sem: 35, abre: 0.6, viento: 40, chorros: 18, gotas: 60, gr: 4, caja: [1130, 560, 360, 200] })

const total = Object.entries(M).map(([n, o]) => [n, Object.values(o).reduce((s, d) => s + d.length, 0)])
console.log(total.map(p => p.join(' ')).join(' | '))
const texto = Object.entries(M).map(([n, o]) => `export const ${n} = {\n${Object.entries(o).map(([k, v]) => `  ${k}: '${v}',\n`).join('')}}\n`).join('')
writeFileSync(join(ROOT, 'hooks', 'faro-relieve.ts'), `// Generado por tools/faro.mjs; no editar a mano.\n${texto}`.replaceAll('\n', '\r\n'))
