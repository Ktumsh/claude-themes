// node tools/volcan.mjs  Rebuilds hooks/volcan-relieve.ts: both volcanoes, the lava, the ash column, the forests, the lake and
// the near shore of the Volcano, simulated and traced as flat outlines. Takes about 20 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { desenfoque, extiende, fbm, muestra, mulberry, proyecta, relieve, roca, ruido, suave } from './terreno.mjs'

const n3 = v => { const m = Math.hypot(...v); return v.map(q => q / m) }
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const enL = (p, x) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = [p[i - 1], p[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) } return p.at(-1)[1] }
const chat = x => suave((x - 420) / 80) * suave((1190 - x) / 80)

// ---------- Eroded massifs ----------

const cono = ({ x: cx, z: cz, h: top, r = 26, s = 0.8, L: K = 560, hoyo = 0, sem = 1, lob = 0.1 }) => {
  const n = ruido(sem)
  return (x, z) => {
    const a = Math.atan2(z - cz, x - cx), d0 = Math.hypot(x - cx, z - cz), borde = r * (1 + 0.3 * n(Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3 + 5)), d = d0 - borde, labio = 7 * n(Math.cos(a) * 2 + 9, Math.sin(a) * 2)
    if (d <= 0) return top + labio - hoyo * suave(-d / (borde * 0.7))
    return top + labio * Math.exp(-d / 40) - s * K * (1 - Math.exp(-d / K)) * (1 + lob * n(Math.cos(a) * 1.1, Math.sin(a) * 1.1))
  }
}
const tope = (...fs) => (x, z) => Math.max(...fs.map(f => f(x, z)))

// Eroded massif seen from the lake: cold tones from the sky, warm ones from the crater, snow by height and gully.
function macizo(cfg) {
  const t = relieve(cfg.rel), { W, N, h, flujo, cel, X0 } = t, sem = cfg.rel.sem
  const nr = ruido(sem + 80), nr2 = ruido(sem + 81), er = cfg.escRug ?? 1
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) { const x = X0 + i * cel, z = j * cel; h[j * W + i] += cfg.rug * (fbm(nr, x / (17 * er), z / (24 * er), 3, 0.55) + 0.8 * (0.5 - Math.abs(fbm(nr2, x / (34 * er), z / (60 * er), 2)) * 2)) }
  const p = proyecta(t, cfg.vista), H = p.H, Y0 = cfg.vista.Y0, paso = cfg.vista.paso
  const hs = desenfoque(h, W, N, 1), ancho = desenfoque(h, W, N, 9), fino = desenfoque(h, W, N, 2), masa = desenfoque(h, W, N, cfg.masa ?? 6)
  const der = (f, i, j) => [(f[j * W + Math.min(W - 1, i + 1)] - f[j * W + Math.max(0, i - 1)]) / (2 * cel), (f[Math.min(N - 1, j + 1) * W + i] - f[Math.max(0, j - 1) * W + i]) / (2 * cel)]
  const lum = (f, i, j, L) => { const [gx, gz] = der(f, i, j), n = Math.hypot(gx, gz, 1); return (-gx * L[0] + L[1] - gz * L[2]) / n }
  const F = n3(cfg.frio ?? [-0.72, 0.5, 0.48]), C = n3(cfg.calido ?? [0.9, 0.22, 0.36])
  const cap = { frio: [], cal: [], conc: [], cauce: [], alt: h }
  for (const k of ['frio', 'cal', 'conc', 'cauce']) cap[k] = new Float32Array(W * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) { const c = j * W + i; cap.frio[c] = 0.5 * lum(hs, i, j, F) + 0.5 * lum(masa, i, j, F); cap.cal[c] = 0.5 * lum(hs, i, j, C) + 0.5 * lum(masa, i, j, C); cap.conc[c] = ancho[c] - fino[c]; cap.cauce[c] = Math.log2(1 + flujo[c] / 20) }
  const cau = desenfoque(cap.cauce, W, N, 1), nT = ruido(sem + 40)
  const nuevo = () => new Float32Array(W * H).fill(NaN), frio = nuevo(), cal = nuevo(), nieve = nuevo()
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const z = p.zi[q * W + i]; if (z < 0) continue
    const m = f => muestra(f, W, N, i, z), x = X0 + i * cel, y = Y0 + q * paso, c = q * W + i
    frio[c] = m(cap.frio) - 0.01 * lim(m(cap.conc), -12, 12); cal[c] = m(cap.cal) - 0.008 * lim(m(cap.conc), -12, 12)
    nieve[c] = -m(h) / (cfg.hmax ?? 300) - (cfg.surco ?? 0.02) * lim(m(cap.conc), -12, 9) - 0.03 * lim(m(cau), 0, 5) + 0.09 * fbm(nT, x / 30, y / 24, 3) + (cfg.sesgo?.(x, y, m(cap.frio)) ?? 0)
  }
  const lejos = y => Math.max(0, (y - cfg.bruma) / 100)
  const tras = x => (cfg.chat ? suave((1000 - x) / 200) : 0)
  const op = (a, tol) => ({ X0, Y0, paso, esc: 1, tol: ([x, y]) => (tol + 2 * lejos(y)) * (1 + 1.1 * tras(x)), areaMin: ([x, y]) => a * (1 + 7 * lejos(y)) * (1 + 14 * tras(x) ** 2) })
  const tapado = v => { const o = v.slice(); for (let i = 0; i < W; i++) { const y1 = cfg.tapa(X0 + i * paso), q1 = Math.max(0, Math.round((y1 - Y0) / paso)), q0 = Math.max(0, Math.round((p.perfil[i] - Y0) / paso)), k = cfg.filo ?? 3; for (let q = q0; q < Math.min(H, q0 + k); q++) o[q * W + i] = o[Math.min(H - 1, q0 + k) * W + i]; for (let q = q1; q < H; q++) o[q * W + i] = o[q1 * W + i] } return o }
  const prep = v => tres(extiende(tapado(v), W, H), W, H)
  const visible = (q, i) => { const T = cfg.tapa(X0 + i * paso); return Y0 + q * paso < T && Y0 + q * paso >= p.perfil[i] }
  const cu = (v, pr, si = () => true) => { const o = []; for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) if (visible(q, i) && !Number.isNaN(v[q * W + i]) && si(q * W + i)) o.push(v[q * W + i]); o.sort((a, b) => a - b); return o[Math.min(o.length - 1, Math.floor(o.length * pr))] }
  const capa = (v, n, s, a, tol) => aTrazo(contornos(v, W, H, n, s), op(a, tol))
  const f = prep(frio), w = prep(cal), nv = prep(nieve)
  const suelto = [...p.perfil], k = cfg.liso ?? 0, llano = suelto.map((_, i) => { let q = 0, n = 0; for (let j = Math.max(0, i - k); j <= Math.min(W - 1, i + k); j++) { const w = k + 1 - Math.abs(i - j); q += w * suelto[j]; n += w } return q / n })
  const per = llano.map((y, i) => [X0 + i * paso, Math.min(cfg.fin, Math.max(Y0, y))])
  // Seen from the lake, the near lip hides the crater floor: the cone ends at the lip and the far wall is a separate piece behind the ash.
  const labio = per.map(p => p[1]), hueco = []
  if (cfg.boca) {
    for (let i = 0; i < W; i++) { let y = -1; for (let q = 0; q < H; q++) { const z = p.zi[q * W + i]; if (z >= 0 && cfg.boca(X0 + i * cel, z * cel) > 0) y = Y0 + q * paso } if (y > per[i][1]) { labio[i] = y; hueco.push(i) } }
    const l0 = labio.slice(); for (const i of hueco) labio[i] = (l0[i - 1] + 2 * l0[i] + l0[i + 1]) / 4
  }
  const frente = per.map((p, i) => [p[0], labio[i]])
  const r = { silueta: aTrazo([[...frente, [per.at(-1)[0], cfg.fin], [per[0][0], cfg.fin]]], { X0: 0, Y0: 0, paso: 1, esc: 1, tol: () => cfg.tolS ?? 0.75, areaMin: () => 0 }) }
  if (cfg.sombra) r.sombra = capa(f, cu(f, cfg.sombra), 1, cfg.area, cfg.tol)
  if (cfg.hondo) r.hondo = capa(f, cu(f, cfg.hondo), 1, cfg.area, cfg.tol)
  if (cfg.luz) r.luz = capa(cfg.luzDesde ? f.map((v, i) => v - 2 * suave((cfg.luzDesde + 60 - X0 - (i % W) * cel) / 90)) : f, cu(f, cfg.luz), -1, cfg.area, cfg.tol)
  if (cfg.calor) r.calor = capa(w, cu(w, cfg.calor), -1, cfg.area, cfg.tol)
  if (cfg.nieve) r.nieve = capa(nv, cu(nv, cfg.nieve), 1, cfg.areaN ?? 16, cfg.tolN ?? 0.9)
  if (cfg.boca) {
    const [i0, i1] = [hueco[0] - 1, hueco.at(-1) + 1], nb = ruido(sem + 90), curva = { X0: 0, Y0: 0, paso: 1, esc: 1, curva: true, tol: () => 0.8, areaMin: () => 0 }, x = i => X0 + i * paso, ids = Array.from({ length: i1 - i0 + 1 }, (_, k) => i0 + k)
    r.pared = aTrazo([[...ids.map(i => [x(i), per[i][1]]), ...ids.toReversed().map(i => [x(i), labio[i] + 7])]], curva)
    // Snow melts around the lip and leaves a ragged ring of bare ash.
    const m = 7, an = Array.from({ length: i1 - i0 + 1 + 2 * m }, (_, k) => i0 - m + k), hondo = i => { const t = Math.min(1, (i - i0 + m) / 9, (i1 + m - i) / 9), c = Math.max(0, ...(cfg.cursos ?? []).map(q => 1 - Math.abs(q[2][0] - x(i)) / 9)); return t * (5 + 15 * Math.abs(nb(x(i) / 7, 1)) + 9 * nb(x(i) / 26, 5) + 9 * c) }
    r.tizne = aTrazo([[...an.map(i => [x(i), labio[i] - 4]), ...an.toReversed().map(i => [x(i), labio[i] + Math.max(0, hondo(i))])]], curva)
    const e = 2, w = (i1 - i0) * paso * e, y0 = Math.min(...ids.map(i => per[i][1])), h2 = 44 * e, g = new Float32Array(w * h2).fill(-1), n2 = ruido(sem + 91)
    for (let q = 0; q < h2; q++) for (let k = 0; k < w; k++) { const X = x(i0) + k / e, Y = y0 + q / e, i = Math.round((X - X0) / paso); if (Y > per[i][1] + 2.5 && Y < labio[i] + 6) g[q * w + k] = n2(X / 9 + 0.1 * (X - 1268) * (Y - y0) / 30, Y / 60) }
    r.vetas = aTrazo(contornos(g, w, h2, 0.16, -1), { X0: x(i0), Y0: y0, paso: 1 / e, esc: 1, curva: true, tol: () => 0.9, areaMin: () => 30 })
  }
  if (cfg.cursos) { const { Yb, inc, zc } = cfg.vista; Object.defineProperty(r, 'rios', { value: cfg.cursos.map(cu => cu.map(([x, z]) => { const i = Math.round((x - X0) / cel), j = Math.round(z / cel); return [x, Yb - hs[Math.min(N - 1, j) * W + i] * Math.cos(inc) + (z - zc) * Math.sin(inc)] })), enumerable: false }) }
  Object.defineProperty(r, 'perfil', { value: per, enumerable: false })
  return r
}

// ---------- Main volcano ----------

// Villarrica: broad cone of about 30 degrees, truncated summit, an open crater and gullies that the lava follows.
const CX = 1268, CZ = 176, TOPE = 300, R = 55, PEND = 1.03, LARGO = 362
const na = ruido(301), nb = ruido(302), nc = ruido(303)
// Lava courses in plan: [angle at the rim, angle at the end, length, meander]
const CURSOS = [[1.62, 1.74, 262, 9], [1.0, 0.72, 250, 11], [2.2, 2.42, 262, 11], [1.3, 1.16, 176, 8]].map(([a0, a1, D, m], k) => Array.from({ length: 27 }, (_, i) => { const t = i / 26, d = R - 4 + (D - 1) * t, a = a0 + (a1 - a0) * t ** 0.8, q = m * Math.sin(t * 7.5 + k * 2.1) * suave(t * 3) + 5 * fbm(na, t * 5, k * 7, 2); return [CX + Math.cos(a) * d - Math.sin(a) * q, CZ + Math.sin(a) * d + Math.cos(a) * q] }))
const CURSOS_A = [[1.62, 8], [1.0, 6], [2.2, 6], [1.3, 3]]
const cerca = (x, z) => { let m = 1e9; for (const c of CURSOS) for (let i = 1; i < c.length; i++) { const [a, b] = [c[i - 1], c[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)) } return m }
const forma = (x, z) => {
  const a = Math.atan2(z - CZ, x - CX), d0 = Math.hypot(x - CX, z - CZ), borde = R * (1 + 0.16 * na(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5)), d = d0 - borde
  // The rim is notched towards the lake, where the lava spills.
  const labio = 6 * na(Math.cos(a) * 2.2 + 9, Math.sin(a) * 2.2) + 7 * Math.exp(-(((a - 1.6) / 1.1) ** 2)) - CURSOS_A.reduce((q, [b, k]) => q + k * Math.exp(-(((a - b) / 0.13) ** 2)), 0)
  let v = d <= 0 ? TOPE + labio - 60 * suave(-d / (borde * 0.6)) : TOPE + labio * Math.exp(-d / 46) - PEND * LARGO * (1 - Math.exp(-d / LARGO)) * (1 + 0.07 * nb(Math.cos(a) * 1.3, Math.sin(a) * 1.3))
  v -= 15 * Math.exp(-((cerca(x, z) / 11) ** 2)) * suave((d + 4) / 20)
  // Old side vents and a shoulder break the perfect cone.
  v += 26 * Math.exp(-(((x - 1046) / 52) ** 2) - (((z - 250) / 48) ** 2)) + 20 * Math.exp(-(((x - 1530) / 60) ** 2) - (((z - 214) / 60) ** 2))
  return v
}
const PRINCIPAL = {
  rel: { X0: -80, X1: 1700, D: 560, cel: 2, sem: 312, amp: (x, z) => 9 * suave((Math.hypot(x - CX, z - CZ) - R) / 30), esc: 74, pasos: 30, K: 0.13, talud: 1.4, m: 0.5, dif: 0.05, A0: 1.2, arr: 8, piso: -60, forma },
  vista: { Y0: 340, Y1: 760, Yb: 662, inc: 0.3, zc: CZ, paso: 2 }, rug: 2.3, masa: 6, hmax: 300, bruma: 640, fin: 760, chat: 1, cursos: CURSOS,
  frio: [-0.72, 0.5, 0.48], calido: [0, 1, 0], sombra: 0.36, hondo: 0.13, luz: 0.76, nieve: 0.2, surco: 0.026, area: 170, tol: 1.6, areaN: 50, tolN: 1.25, filo: 3, liso: 3, luzDesde: 880, tapa: x => 640 + Math.max(0, 1000 - x) * 0.07, boca: (x, z) => 1 - Math.hypot(x - CX, z - CZ) / (R * 0.98),
  sesgo: (x, y) => 2 * suave((980 - x) / 60) + 0.05 * fbm(nc, x / 60, 3, 2),
}
const principal = () => {
  const m = macizo(PRINCIPAL)
  // Each flow starts behind the crater lip: drop what climbs the inner wall and extend it straight behind the lip.
  m.rios.forEach((r, k) => { let j = 0; for (let i = 1; i < 9; i++) if (r[i][1] < r[j][1]) j = i; const [x, y] = r[j], [dx, dy] = [x - r[j + 3][0], y - r[j + 3][1]], l = Math.hypot(dx, dy); m.rios[k] = [[x + (dx / l) * 14, y + (dy / l) * 14], [x + (dx / l) * 7, y + (dy / l) * 7], ...r.slice(j)] })
  return m
}

// ---------- Far volcano ----------

// Far stratovolcano (Lanin / Osorno): steep symmetric cone with a rounded ice cap and tongues in the gullies.
const PERFIL_CONO = [[-80, 700], [100, 688], [260, 672], [400, 654], [520, 638], [640, 620], [760, 596]]
const LEJANO = {
  rel: { X0: -70, X1: 760, D: 520, cel: 1.5, sem: 208, amp: 7, esc: 60, pasos: 30, K: 0.13, talud: 1.7, m: 0.5, dif: 0.05, A0: 1.2, arr: 9, piso: -50,
    forma: tope(cono({ x: 292, z: 240, h: 196, r: 15, s: 0.98, L: 330, sem: 12, lob: 0.12 }), cono({ x: 92, z: 170, h: 46, r: 40, s: 0.34, L: 300, sem: 5 }), cono({ x: 560, z: 150, h: 40, r: 60, s: 0.3, L: 300, sem: 8 })) },
  vista: { Y0: 440, Y1: 740, Yb: 684, inc: 0.28, zc: 240, paso: 1.5 }, rug: 2, masa: 5, hmax: 190, bruma: 575, fin: 730,
  sombra: 0.4, luz: 0.74, calor: 0.84, nieve: 0.13, surco: 0.034, area: 100, tol: 1.75, areaN: 14, tolN: 0.95, tolS: 1, tapa: x => Math.min(652, enL(PERFIL_CONO, x) + 4),
}

// ---------- Lava ----------

// Lava: narrow braided channels, white hot at the vent, that cool downhill into red cracks under a dark crust.
const RAMAS = [[[0.3, 0.72, 13, 1], [0.62, 1, -26, 0]], [[0.22, 0.58, -10, 1], [0.66, 1, 20, 0]], [[0.34, 0.7, 11, 1], [0.55, 1, 24, 0]], [[0.4, 0.86, 9, 1]]]
const ANCHO = [8.5, 7.5, 7.5, 5.5]
function lava(cursos) {
  return cursos.map((c0, k) => {
    const c = []; for (let i = 0; i < c0.length - 1; i++) for (let j = 0; j < 4; j++) c.push([0, 1].map(q => c0[i][q] + ((c0[i + 1][q] - c0[i][q]) * j) / 4)); c.push(c0.at(-1))
    const m = c.map((p, i) => { let s = [0, 0], n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(c.length - 1, i + 3); j++) { s = [s[0] + c[j][0], s[1] + c[j][1]]; n++ } return i && i < c.length - 1 ? [s[0] / n, s[1] / n] : p })
    const N = m.length - 1, nor = i => { const a = m[Math.max(0, i - 2)], b = m[Math.min(N, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }
    const [n1, n2, n3, n4] = [1, 2, 3, 4].map(q => ruido(700 + k * 9 + q))
    const lineas = [m.map((p, i) => [...p, i / N, 1])]
    for (const [t0, t1, A, junta] of RAMAS[k]) lineas.push(m.map((p, i) => { const t = i / N, u = (t - t0) / (t1 - t0); if (u < 0 || u > 1) return null; const q = nor(i), o = A * (junta ? Math.sin(Math.PI * u) : u ** 0.85) + 2.5 * n4(t * 14, A); return [p[0] + q[0] * o, p[1] + q[1] * o, t, junta ? 0.62 : 0.72 * (1 - 0.35 * u)] }).filter(Boolean))
    const xs = m.map(p => p[0]), ys = m.map(p => p[1]), e = 2, X0 = Math.min(...xs) - 46, Y0 = Math.min(...ys) - 10, W = Math.ceil((Math.max(...xs) + 46 - X0) * e), H = Math.ceil((Math.max(...ys) + 16 - Y0) * e)
    const cuerpo = new Float32Array(W * H).fill(-2), temp = new Float32Array(W * H).fill(-2)
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x = X / e + X0, y = Y / e + Y0
      let mejor = -9, tt = 0, lat = 0
      for (const l of lineas) for (let i = 1; i < l.length; i++) {
        const [a, b] = [l[i - 1], l[i]], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy)
        if (d > 24) continue
        const t = a[2] + (b[2] - a[2]) * u, w = (1.7 + ANCHO[k] * t ** 1.15) * a[3] * (1 + 0.5 * n1(t * 13, a[3] * 9))
        const r = 1 - d / w; if (r > mejor) { mejor = r; tt = t; lat = d / w }
      }
      if (mejor < -1.2) continue
      const c = Y * W + X
      cuerpo[c] = mejor + 0.42 * fbm(n2, x / 6, y / 7, 3, 0.55) * (0.35 + tt)
      // Streaks and plates of crust drift down with the flow.
      temp[c] = mejor * 0.95 + 0.62 * (0.75 - tt) + 0.75 * fbm(n3, x / 5.5, y / 19, 3, 0.5) * (0.25 + 1.15 * tt) - 0.7 * suave((tt - 0.84) / 0.16)
    }
    const T = (f, n, a, t) => aTrazo(contornos(tres(f, W, H), W, H, n, -1), { X0, Y0, paso: 1 / e, esc: 2, curva: true, tol: () => t, areaMin: () => a }).replace(/-?\d+/g, v => ` ${+v / 2}`.replace(/^ (-?)0\./, ' $1.')).replace(/ -/g, '-').replace(/([a-zA-Z]) /g, '$1')
    return { cuerpo: T(cuerpo, 0.02, 14, 0.95), canal: T(temp, 0.36, 9, 0.8), nucleo: T(temp, 0.82, 8, 0.75) }
  })
}

// ---------- Ash ----------

const VENTILA = [1266, 392], CIELO = n3([-0.62, 0.66, 0.42])
const mez = (a, b, t) => a + (b - a) * t
// Axis of the ash column: it fills the vent, rises behind the lip and is then bent by the wind towards the left.
const EJE = [[1266, 408, 32], [1266, 374, 36], [1265, 334, 46], [1259, 286, 57], [1245, 232, 71], [1214, 178, 84], [1158, 136, 90], [1080, 112, 84], [1000, 102, 74], [925, 98, 64]]
const eje = s => { const k = Math.min(EJE.length - 2, Math.floor(s * (EJE.length - 1))), t = s * (EJE.length - 1) - k; return EJE[k].map((v, i) => mez(v, EJE[k + 1][i], t)) }
// Cauliflower billows: big puffs around the axis, each covered by smaller ones that keep part of its orientation.
function trozo({ s0, s1, n, sem, calor = true, aplana = 1, gordo = 1 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), n1 = ruido(sem + 1), B = []
  for (let i = 0; i < n; i++) {
    const s = mez(s0, s1, (i + al(0.2, 0.8)) / n), [x, y, R] = eje(s), a = i * 2.4 + al(-0.7, 0.7), q = R * al(0.3, 0.78), g = R * al(0.34, 0.54) * gordo
    const b = { x: x + Math.cos(a) * q, y: y + al(-0.35, 0.35) * R * aplana, z: Math.sin(a) * R * 0.6, g, m: [0, 0, 1], k: 0 }
    B.push(b)
    for (let k = 0; k < 11; k++) {
      const f = k * 2.4 + al(-0.4, 0.4), h = Math.max(-0.1, 1 - (k + 0.5) / 7.5), c = Math.sqrt(1 - h * h), N = [Math.cos(f) * c, -Math.sin(f) * c, h]
      B.push({ x: b.x + N[0] * g * 0.74, y: b.y - N[1] * g * 0.7 * aplana, z: b.z + h * g * 0.74, g: g * al(0.36, 0.52), m: N, k: 0.4 })
    }
  }
  const x0 = Math.min(...B.map(b => b.x - b.g)) - 8, x1 = Math.max(...B.map(b => b.x + b.g)) + 8, y0 = Math.min(...B.map(b => b.y - b.g)) - 8, y1 = Math.max(...B.map(b => b.y + b.g)) + 8
  const W = Math.ceil(x1 - x0), H = Math.ceil(y1 - y0), z = new Float32Array(W * H).fill(-1e9), masa = new Float32Array(W * H), luz = new Float32Array(W * H).fill(-2), cal = new Float32Array(W * H).fill(-2)
  for (const b of B) for (let Y = Math.max(0, Math.floor(b.y - b.g * 1.2 - y0)); Y <= Math.min(H - 1, b.y + b.g * 1.2 - y0); Y++) for (let X = Math.max(0, Math.floor(b.x - b.g * 1.2 - x0)); X <= Math.min(W - 1, b.x + b.g * 1.2 - x0); X++) {
    const px = X + x0, py = Y + y0, g = b.g * (1 + 0.1 * fbm(n1, px / 13, py / 13, 2, 0.5)), u = (px - b.x) / g, v = (py - b.y) / (g * (aplana < 1 ? 0.85 : 1)), d = u * u + v * v
    if (d > 1) continue
    const nz = Math.sqrt(1 - d), zz = b.z + nz * g, c = Y * W + X
    if (zz < z[c]) continue
    const N = n3([u + b.k * b.m[0], -v + b.k * b.m[1], nz + b.k * b.m[2]]), D = [VENTILA[0] - px, VENTILA[1] - py], dl = Math.hypot(...D) || 1
    z[c] = zz; masa[c] = 1; luz[c] = N[0] * CIELO[0] + N[1] * CIELO[1] + N[2] * CIELO[2]; cal[c] = (0.28 + (N[0] * D[0] - N[1] * D[1]) / dl - 0.25 * N[2]) * Math.exp(-dl / 230) + 0.55 * Math.exp(-dl / 55)
  }
  const T = (f, k, a, t) => aTrazo(contornos(tres(f, W, H), W, H, k, -1), { X0: x0, Y0: y0, paso: 1, esc: 1, curva: true, tol: () => t, areaMin: () => a })
  const o = { masa: T(masa, 0.5, 60, 1.1), luz: T(luz, UM.luz, UM.aL, UM.t) }
  if (calor) { o.calor = T(cal, UM.cal, UM.aC, UM.t); o.brasa = T(cal, UM.bra, UM.aB, UM.t) }
  return o
}
const UM = { luz: 0.7, cal: 0.2, bra: 0.46, aL: 85, aC: 95, aB: 50, t: 1.15 }
// Ash torn by the wind: a stretched field around the axis, denser on top and ragged below.
const DERIVA = [[1120, 104, 72], [960, 104, 86], [800, 102, 98], [640, 112, 118], [480, 112, 126], [320, 126, 146], [160, 128, 152], [0, 142, 170], [-120, 144, 172]]
const deriva = x => { let i = 1; while (i < DERIVA.length - 1 && DERIVA[i][0] > x) i++; const [a, b] = [DERIVA[i - 1], DERIVA[i]], t = suave((a[0] - x) / (a[0] - b[0])); return [mez(a[1], b[1], t), mez(a[2], b[2], t)] }
function jiron({ x0, x1, sem, paso = 2 }) {
  const Y0 = -50, W = Math.round((x1 - x0) / paso), H = 220, d = new Float32Array(W * H), t = new Float32Array(W * H), [n1, n2, n3b] = [1, 2, 3].map(k => ruido(sem * 5 + k))
  const campo = (x, y) => { const [cy, w] = deriva(x), v = (y - cy) / w, bx = x + 34 * fbm(n2, x / 90, y / 50, 2), by = y + 20 * fbm(n3b, x / 80, y / 44, 2); return 1.05 - (v < 0 ? 1.5 * v * v : 1.15 * v * v) + 1.15 * fbm(n1, bx / 150, by / 52, 4, 0.55) - 1.7 * suave((x0 + 230 - x) / 230) - 1.7 * suave((x - x1 + 200) / 200) * (x1 > 1000 ? 0.4 : 1) }
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) { const x = x0 + i * paso, y = Y0 + q * paso, f = campo(x, y); d[q * W + i] = f; t[q * W + i] = f > 0.3 ? f - campo(x - 7, y - 11) + 0.05 * f : -1 }
  const T = (f, k, a, tol) => aTrazo(contornos(tres(f, W, H), W, H, k, -1), { X0: x0, Y0, paso, esc: 1, curva: true, tol: () => tol, areaMin: () => a })
  return { velo: T(d, 0.3, 800, 3.6), masa: T(d, 0.72, 800, 3.3), luz: T(t, 0.2, 700, 3.3) }
}
const TROZOS = [{ s0: 0, s1: 0.33, n: 17, sem: 4 }, { s0: 0.29, s1: 0.6, n: 13, sem: 9 }, { s0: 0.55, s1: 1, n: 19, sem: 14, aplana: 0.82, gordo: 1.15 }]
const JIRONES = [{ x0: 560, x1: 1130, sem: 3 }, { x0: 160, x1: 860, sem: 6 }, { x0: -330, x1: 520, sem: 9 }]
const nube = () => [...TROZOS.map(trozo), ...JIRONES.map(jiron)]

// ---------- Forest ----------

// One row of forest: broad crowns, cypresses and a few monkey puzzles over a ridge, traced as one silhouette.
function hilera({ X0, X1, base, alto, sem, fijos = [] }) {
  const e = 3, fin = 734, xs = []; for (let x = X0; x <= X1; x += 4) xs.push(base(x))
  const Y0 = Math.floor(Math.min(...xs) - 46), Y1 = fin, W = Math.round((X1 - X0) * e), H = Math.round((Y1 - Y0) * e)
  const masa = new Float32Array(W * H), r = mulberry(sem), al = (a, b) => a + r() * (b - a), n1 = ruido(sem + 1)
  const pinta = (cx, cy, rx, ry, borde = 0.3, pico = 0) => {
    const f0 = r() * 50
    for (let Y = Math.max(0, Math.floor((cy - ry * 1.3 - Y0) * e)); Y <= Math.min(H - 1, (cy + ry * 1.3 - Y0) * e); Y++) for (let X = Math.max(0, Math.floor((cx - rx * 1.4 - X0) * e)); X <= Math.min(W - 1, (cx + rx * 1.4 - X0) * e); X++) {
      const u = (X / e + X0 - cx) / rx, v = (Y / e + Y0 - cy) / ry, an = Math.atan2(v, u)
      const k = pico ? 1 + 0.5 * fbm(n1, f0 + v * 5, u > 0 ? 3 : 9, 2) : 1 + borde * 1.5 * fbm(n1, f0 + Math.cos(an) * 1.7, f0 + Math.sin(an) * 1.7, 3, 0.62)
      const q = pico ? Math.abs(u) / Math.max(0.03, ((v + 1) / 2) ** 0.8) / k : Math.hypot(u, v) / k
      if (q > 1 || (pico && Math.abs(v) > 1)) continue
      masa[Y * W + X] = 1
    }
  }
  const arbol = (x, y, h, t) => {
    if (t === 'cipres') { pinta(x, y - h * 0.58, h * al(0.17, 0.24), h * 0.62, 0, 1); return }
    if (t === 'araucaria') {
      const w = h * al(0.34, 0.42), g = al(-0.05, 0.05) * h
      for (let k = 0; k <= 12; k++) pinta(x + (g * k) / 12, y + 2 - (h * 0.9 * k) / 12, 0.8, 1.6, 0)
      for (const [s, v, q] of [[-0.6, 0.8, 0.5], [0.58, 0.82, 0.52], [0, 0.95, 0.66], [-0.25, 0.87, 0.6], [0.28, 0.88, 0.58]]) pinta(x + g + s * w, y - h * v, w * q, h * 0.085, 0.3)
      return
    }
    const w = h * al(0.38, 0.56), s = r() < 0.5 ? -1 : 1
    pinta(x, y - h * 0.34, w * 0.72, h * 0.4, 0.2)
    pinta(x + s * w * 0.5, y - h * al(0.46, 0.56), w * 0.56, h * 0.24, 0.32)
    pinta(x - s * w * 0.45, y - h * al(0.58, 0.7), w * 0.52, h * 0.2, 0.32)
    pinta(x + s * w * 0.1, y - h * 0.8, w * 0.6, h * 0.22, 0.32)
  }
  const lista = []
  for (let x = X0 - 10; x < X1 + 10;) { const h = alto(x) * (0.66 + 0.75 * r() ** 1.8) * (1 + 0.45 * fbm(n1, x / 60, 3, 2)), q = r(); lista.push([x, base(x) + 2, q < 0.12 ? h * 1.18 : h, q < 0.12 ? 'cipres' : 'coihue', r()]); x += Math.max(2.5, alto(x) * al(0.3, 0.75)) }
  for (const [x, h] of fijos) lista.push([x, base(x) + 2, h, 'araucaria', -1])
  lista.sort((a, b) => a[4] - b[4])
  for (const p of lista) arbol(...p)
  for (let X = 0; X < W; X++) { const y = base(X / e + X0) - alto(X / e + X0) * 0.22; for (let Y = Math.max(0, Math.round((y - Y0) * e)); Y < H; Y++) masa[Y * W + X] = 1 }
  return aTrazo(contornos(tres(masa, W, H), W, H, 0.5, -1), { X0, Y0, paso: 1 / e, esc: 1, curva: true, tol: ([x]) => 0.84 * (base === baseI1 && x < 250 ? 0.6 : 1) * (1 + 1.1 * Math.max(chat(x), base === l1 || base === l2 ? suave((1000 - x) / 250) : 0)), areaMin: ([x]) => 7 * (1 + 2 * chat(x)) })
}
let PERFIL = []
const nl = ruido(77), caida = x => Math.max(0, 560 - x) * 0.5
const l0 = x => Math.max(enL(PERFIL, x) + 9, 652 + 26 * Math.sin(x / 83) + 14 * Math.sin(x / 29) - 0.08 * (x - 650) + 6 * fbm(nl, x / 26, 2, 3))
const l1 = x => { const k = suave((640 - x) / 110); return l0(x) * (1 - k) + (enL(PERFIL, x) + 19 + 22 * fbm(nl, x / 70, 5, 3)) * k }
const l2 = x => Math.max(l1(x) + 16, 684 + 13 * Math.sin(x / 61 + 2) + 8 * Math.sin(x / 23) - 0.03 * (x - 650) + 5 * fbm(nl, x / 22, 7, 3)) + 0.7 * caida(x)
const I1 = [[-60, 652], [20, 642], [90, 648], [160, 666], [230, 686], [300, 699], [380, 705], [440, 698], [500, 690], [560, 694], [620, 702], [690, 703], [760, 707], [830, 712], [856, 716]]
const baseI1 = x => enL(I1, x)
const I2 = [[-60, 672], [0, 676], [60, 690], [130, 700], [210, 706], [290, 711], [330, 716]]
const D1 = [[872, 716], [892, 712], [930, 708], [985, 702], [1040, 708], [1100, 702], [1160, 705], [1240, 702], [1330, 703], [1420, 702], [1470, 694], [1530, 674], [1600, 650], [1680, 624]]
const D2 = [[1440, 716], [1470, 710], [1520, 700], [1580, 682], [1680, 656]]
const HILERAS = {
  LADERA1: { X0: 180, X1: 1640, base: l1, alto: x => 12 - 3 * suave((560 - x) / 200), sem: 5, fijos: [[1432, 21], [1446, 17], [884, 18], [1216, 18], [1301, 16], [1561, 18]] },
  LADERA2: { X0: 520, X1: 1640, base: l2, alto: x => 16, sem: 6, fijos: [[1118, 23], [1382, 23]] },
  ORILLA_I1: { X0: -90, X1: 872, base: baseI1, alto: x => 15 + 6 * suave((260 - x) / 260) - 8 * suave((x - 600) / 220), sem: 8, fijos: [[20, 40], [46, 31], [131, 30], [206, 27]] },
  ORILLA_I2: { X0: -90, X1: 332, base: x => enL(I2, x), alto: x => 20 - 9 * suave((x - 160) / 160), sem: 9 },
  ORILLA_D1: { X0: 872, X1: 1640, base: x => enL(D1, x), alto: x => 11 + 12 * suave((x - 1450) / 180) - 6 * suave((960 - x) / 80), sem: 10, fijos: [[1508, 30], [1549, 27]] },
  ORILLA_D2: { X0: 1440, X1: 1640, base: x => enL(D2, x), alto: x => 13 + 14 * suave((x - 1450) / 170), sem: 11 },
}

// ---------- Lake ----------

const HOR = 712
// Fine ripples over the mirror: long thin lenses that widen towards the shore, gathered in gusts.
function ondas({ sem = 6, paso = 1 } = {}) {
  const X0 = -40, W = 1680 / paso, H = 300 / paso, f = new Float32Array(W * H), [n1, n2, n3] = [1, 2, 3].map(k => ruido(sem * 10 + k))
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const x = X0 + i * paso, d = (q + 0.5) * paso, D = d + 16, u = (x - 800) / D, lv = 24 * Math.log(D)
    const racha = 0.55 * fbm(n2, x / 330, lv * 0.09, 3) - 0.18 * chat(x)
    f[q * W + i] = fbm(n1, u * 1.25 + 0.6 * fbm(n3, u, lv * 0.3, 2), lv * 1.5, 3, 0.5) * (1 + 1.6 * racha)
  }
  const o = [...f].sort((a, b) => a - b), cu = p => o[Math.floor(o.length * p)]
  const T = (n, s, area) => aTrazo(contornos(tres(f, W, H), W, H, n, s), { X0, Y0: HOR, paso, esc: 1, curva: true, tol: ([x, y]) => (0.85 + (y - HOR) / 180) * (1 + 1.2 * chat(x)), areaMin: ([x, y]) => area * (0.6 + (y - HOR) / 70) * (1 + 3.5 * chat(x) + 2 * suave((1000 - x) / 100)) })
  return { oscura: T(cu(0.17), 1, 74), clara: T(cu(0.88), -1, 70) }
}

// Glitter path under the crater: short thin glints, dense in the middle and loose at the sides.
function destellos({ sem = 9, paso = 1 } = {}) {
  const X0 = 1020, W = 500, H = 288, a = new Float32Array(W * H), b = new Float32Array(W * H), [n1, n2] = [1, 2].map(k => ruido(sem * 10 + k))
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const x = X0 + i, d = q + 0.5, D = d + 20, u = (x - 1264) / D, lv = 24 * Math.log(D), an = 34 + 0.36 * d, w = Math.exp(-(((x - 1264 - 7 * n2(lv * 0.3, 2)) / an) ** 2))
    const g = fbm(n1, u * 2.3, lv * 1.9, 3, 0.55)
    a[q * W + i] = g - 0.62 + 0.72 * w * (0.5 + 0.5 * suave(d / 150)); b[q * W + i] = g - 0.86 + 0.8 * w * w * (0.4 + 0.6 * suave(d / 190))
  }
  const T = (f, area) => aTrazo(contornos(tres(f, W, H), W, H, 0, -1), { X0, Y0: HOR, paso, esc: 1, curva: true, tol: ([, y]) => 0.55 + (y - HOR) / 380, areaMin: ([, y]) => area * (0.4 + (y - HOR) / 110) })
  return { tibio: T(a, 9), vivo: T(b, 8) }
}

// ---------- Shore ----------

// Near shore: a height field cut by the water level, with a wet rim and the side that faces the crater.
function costa({ X0, X1, D, y0, inc = 0.5, sem, orilla, lado, H: alta = 26, cae = 17, sube = 0.1, calido, tapa = 1000, esc = 1, tol = 0.8, area = 40, cortes = [0.24, 0.8, 0.86], rug = 1, recodo = [20, 60, 8, 20], llanos = [], e = 1.5 }) {
  const W = Math.round((X1 - X0) * e), N = Math.round(D * e), h = new Float32Array(W * N), [n1, n2, n3a, n4] = [1, 2, 3, 4].map(k => ruido(sem * 9 + k))
  for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) {
    const x = X0 + i / e, z = j / e
    const sd = lado * (enL(orilla, z) - x) + recodo[0] * fbm(n1, z / recodo[1], 3, 2) + recodo[2] * fbm(n2, x / recodo[3], z / recodo[3], 3)
    let v = sd > 0 ? alta * (1 - Math.exp(-sd / cae)) + sube * sd : sd * 0.6
    v += rug * (4 * fbm(n3a, x / 46, z / 60, 3, 0.5) + 1.1 * fbm(n4, x / 12, z / 16, 2)) * suave(v / 10)
    for (const [cx, cz, rx, rz, y] of llanos) { const k = 1 - suave((Math.hypot((x - cx) / rx, (z - cz) / rz) - 0.7) / 0.6); v = v * (1 - k) + y * k }
    h[j * W + i] = v
  }
  const [si, co] = [Math.sin(inc), Math.cos(inc)], Y0 = y0 - 60, H = Math.round((tapa + 14 - Y0) * e)
  const sua = desenfoque(h, W, N, 2), L = n3(calido), S = n3([0.05, 0.92, 0.3])
  const nuevo = v => new Float32Array(W * H).fill(v), sol = nuevo(-20), frio = nuevo(0), cal = nuevo(0), osc = nuevo(0)
  for (let i = 0; i < W; i++) {
    let y = 1e9
    for (let j = N - 1; j >= 0; j--) {
      const c = j * W + i, sy = (y0 + (j / e) * si - h[c] * co - Y0) * e
      if (sy >= y) continue
      const q0 = Math.max(0, Math.ceil(sy)), q1 = y === 1e9 ? H : Math.min(H, Math.ceil(y))
      const gx = ((sua[j * W + Math.min(W - 1, i + 1)] - sua[j * W + Math.max(0, i - 1)]) * e) / 2, gz = ((sua[Math.min(N - 1, j + 1) * W + i] - sua[Math.max(0, j - 1) * W + i]) * e) / 2, m = Math.hypot(gx, gz, 1), x = X0 + i / e, z = j / e
      const lc = (-gx * L[0] + L[1] - gz * L[2]) / m, lf = (-gx * S[0] + S[1] - gz * S[2]) / m, veta = 0.3 * fbm(n1, x / 60, z / 16, 3, 0.55)
      for (let q = q0; q < q1; q++) { const p = q * W + i; sol[p] = h[c]; frio[p] = lf + veta; cal[p] = lc + 0.7 * veta; osc[p] = lf - 0.8 * veta - 0.6 * Math.exp(-Math.max(0, h[c]) / 3) }
      y = sy
    }
  }
  const linea = (f, n, s, a, t, curva = true) => aTrazo(contornos(tres(tres(f, W, H), W, H), W, H, n, s), { X0, Y0, paso: 1 / e, esc, curva, tol: () => t, areaMin: () => a })
  const cu = (f, p) => { const v = []; for (let i = 0; i < f.length; i++) if (sol[i] > 0) v.push(f[i]); v.sort((a, b) => a - b); return v[Math.floor(v.length * p)] }
  // Under the last visible row the field keeps the value above it, so nothing ends in stripes.
  const corta = (f, b) => { const o = f.map((v, i) => (sol[i] > 0 ? v : b)); return o }
  return { masa: linea(sol, 0, -1, 30, tol * 0.8), sombra: linea(corta(osc, 9), cu(osc, cortes[0]), 1, area, tol), luz: linea(corta(frio, -9), cu(frio, cortes[1]), -1, area, tol), calor: linea(corta(cal, -9), cu(cal, cortes[2]), -1, area * 0.6, tol) }
}
const XS = [[0, 1596], [60, 1552], [120, 1526], [180, 1492], [240, 1476], [300, 1470], [360, 1440], [440, 1418], [540, 1380]]
const DERECHA = { X0: 1350, X1: 1664, D: 560, y0: 800, sem: 21, lado: -1, orilla: XS, H: 27, calido: [-0.62, 0.42, -0.5], llanos: [[1556, 232, 50, 30, 30]], area: 240, tol: 1.8, cortes: [0.2, 0.84, 0.88] }
const XI = [[0, 40], [30, 130], [70, 222], [110, 292], [150, 345], [200, 392], [260, 430], [340, 450]]
const IZQUIERDA = { X0: -64, X1: 480, D: 360, y0: 886, sem: 33, lado: 1, orilla: XI, H: 13, cae: 26, sube: 0.03, calido: [0.72, 0.36, -0.5], recodo: [34, 70, 9, 24], area: 260, cortes: [0.14, 0.88, 0.93], tol: 1.7 }
// Ground that travels with the alert board; its base stays well under the edge in every window.
const ISLOTE = { X0: -76, X1: 420, D: 560, y0: 176, tapa: 430, sem: 41, lado: 1, orilla: [[0, 150], [16, 210], [40, 262], [90, 300], [160, 322], [300, 345], [560, 380]], H: 11, cae: 22, sube: 0.02, calido: [0.72, 0.36, -0.5], recodo: [22, 60, 7, 20], area: 300, cortes: [0.1, 0.92, 0.97], tol: 1.8 }
const back = [-0.66, 0.72, 0.05]
const ROCAS = {
  ROCA_A: { w: 64, h: 34, sem: 8, techo: 0.4, bloques: [[-0.06, 0.8, 1], [0.28, 0.5, 0.6, 0.1]] },
  ROCA_B: { w: 44, h: 18, sem: 21, techo: 0.5, planos: 9, bloques: [[-0.1, 0.8, 1], [0.24, 0.55, 0.7, 0.12]] },
  ROCA_C: { w: 52, h: 34, sem: 12, techo: 0.35, planos: 9, bloques: [[-0.04, 0.72, 1], [-0.3, 0.42, 0.42, 0.14]] },
}
const rocas = () => Object.fromEntries(Object.entries(ROCAS).map(([k, o]) => { const { masa, medio, claro } = roca({ luz: n3(back), ...o, liso: true }); return [k, { masa, medio, claro }] }))

// ---------- Plants ----------

const F = n3([0.1, 0.94, 0.34]), C = n3([-0.74, 0.58, -0.12])
function lienzo(x0, y0, w, h, e) {
  const W = Math.ceil(w * e), H = Math.ceil(h * e), l = { x0, y0, W, H, e, z: new Float32Array(W * H).fill(-1e9), masa: new Float32Array(W * H), frio: new Float32Array(W * H), cal: new Float32Array(W * H) }
  const pon = (c, z, f, k) => { if (z < l.z[c]) return; l.z[c] = z; l.masa[c] = 1; l.frio[c] = f; l.cal[c] = k }
  l.tubo = (pts, radio, base, corteza) => {
    const n = pts.length - 1
    for (let i = 0; i < n; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L * e * 1.4))
      for (let q = 0; q < k; q++) { const u = q / k, r = Math.max(0.5, radio((i + u) / n)), [cx, cy, cz] = [0, 1, 2].map(d => a[d] + (b[d] - a[d]) * u)
        for (let Y = Math.max(0, Math.floor((cy - r - y0) * e)); Y <= Math.min(H - 1, (cy + r - y0) * e); Y++) for (let X = Math.max(0, Math.floor((cx - r - x0) * e)); X <= Math.min(W - 1, (cx + r - x0) * e); X++) {
          const dx = (X / e + x0 - cx) / r, dy = (Y / e + y0 - cy) / r, d2 = dx * dx + dy * dy; if (d2 > 1) continue
          const dz = Math.sqrt(1 - d2), m = corteza?.(X / e + x0, Y / e + y0) ?? 0
          pon(Y * W + X, cz + dz * r, base + 0.4 * (dx * F[0] - dy * F[1] + dz * F[2]) + m, 0.1 + 0.95 * (dx * C[0] - dy * C[1] + dz * C[2]) + m) } } }
  }
  l.hoja = (x, y, z, a, b, ang, f, k) => { const [co, si] = [Math.cos(ang), Math.sin(ang)]
    for (let Y = Math.max(0, Math.floor((y - a - y0) * e)); Y <= Math.min(H - 1, (y + a - y0) * e); Y++) for (let X = Math.max(0, Math.floor((x - a - x0) * e)); X <= Math.min(W - 1, (x + a - x0) * e); X++) { const dx = X / e + x0 - x, dy = Y / e + y0 - y, p = (dx * co + dy * si) / a, q = (-dx * si + dy * co) / b; if (Math.abs(p) > 1 || Math.abs(q) > 1 - p * p) continue; pon(Y * W + X, z, f, k) } }
  return l
}
// Coihue: a leaning trunk that forks into limbs, each one carrying flat trays of small leaves.
function coihue({ h, w, sem, inclina = -0.12, bandejas, R, e = 2, hoja = 5, dens = 1, pie = 1, desde = 0.3 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), nb = ruido(sem + 3)
  const l = lienzo(-w * 0.72, -h * 1.08, w * 1.44, h * 1.08 + 26, e), eje = t => [inclina * h * t ** 1.4 + h * 0.018 * Math.sin(t * 6 + sem), -h * t, 0]
  const radio = t => R * (1 - t) ** 0.75 + 0.8 + R * 0.75 * Math.exp(-t * 15) * pie, bark = (x, y) => 0.16 * fbm(nb, x / 3.4, y / 30, 3)
  l.tubo(Array.from({ length: 30 }, (_, i) => eje(i / 32)), radio, 0.26, bark)
  if (pie) for (let i = 0; i < 6; i++) { const f = ((i + 0.5) / 6) * Math.PI + al(-0.2, 0.2), L = R * al(2, 3.4), [cx, sz] = [Math.cos(f), Math.sin(f)]; l.tubo(Array.from({ length: 8 }, (_, j) => { const t = j / 7; return [cx * (R * 0.4 + L * t), -R * 2.4 * (1 - t) ** 2.4 + sz * L * t * 0.35 + R * 0.2, sz * (R * 0.6 + L * t)] }), t => R * 0.55 * (1 - t) ** 0.8 + 0.5, 0.24, bark) }
  const B = bandejas ?? []
  for (const [dx, v, a, g = 1] of B) {
    const x = dx * w, y = -h * v, z = al(-0.22, 0.25) * w, t0 = Math.max(desde, v - 0.1 - Math.abs(dx) * 0.28), o = eje(t0), rx = a * w, ry = rx * 0.2 * g
    l.tubo(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [o[0] + (x - o[0]) * t ** 0.85, o[1] + (y + ry * 0.7 - o[1]) * (t * 0.35 + 0.65 * t ** 0.6), z * t] }), t => R * 0.36 * (1 - 0.8 * t) + 0.6, 0.22)
    // A tray is several flat clumps side by side.
    const m = Math.max(3, Math.round(rx / 11))
    for (let i = 0; i < m; i++) {
      const u = ((i + 0.5) / m) * 2 - 1, cx = x + u * rx * 0.8, cy = y + ry * (0.5 * u * u * 1.4 + al(-0.45, 0.45)), cz = z + al(-0.5, 0.5) * rx, qx = (rx / m) * al(1.3, 1.9), qy = ry * al(0.55, 0.95) * (1.1 - 0.45 * Math.abs(u))
      const n = Math.round((dens * 5.2 * qx * qy) / hoja ** 2 + 16)
      for (let k = 0; k < n; k++) {
        const f = al(0, 6.283), s0 = al(-1, 1), s = Math.sqrt(1 - s0 * s0), q = al(0.55, 1.08), nx = Math.cos(f) * s, nz = Math.sin(f) * s, ny = s0
        const px = cx + nx * qx * q, py = cy - ny * qy * q - (ny < 0 ? 0 : 0), pz = cz + nz * qx * q
        const fr = 0.36 + 0.3 * (nx * F[0] + ny * F[1] + nz * F[2]) + 0.05 * v + al(-0.05, 0.05), ca = 0.42 * (nx * C[0] + ny * C[1] + nz * C[2]) + 0.42 * (-u * 0.55 - (x / w) * 0.75) + 0.3 * (v - 0.6) + al(-0.08, 0.08)
        l.hoja(px, py, pz, hoja * al(0.75, 1.3), hoja * al(0.32, 0.46), (nx > 0 ? 0 : Math.PI) + al(-0.5, 0.5) + (nx > 0 ? 0.25 : -0.25), fr, ca)
      }
    }
  }
  return l
}
const dilata = (l, f, n) => { const { W, H } = l; let m = Uint8Array.from(l.masa), o = Float32Array.from(f); for (let k = 0; k < n; k++) { const m2 = m.slice(), o2 = o.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = y * W + x; if (m[c]) continue; let s = 0, q = 0; for (const d of [-1, 1, -W, W]) if (m[c + d]) { s += o[c + d]; q++ } if (q) { o2[c] = s / q; m2[c] = 1 } } m = m2; o = o2 } return o }
const tonos = (l, { p = [0.6, 0.82], area = [6, 16, 10], tol = [0.7, 1, 0.9], esc = 1 } = {}) => {
  const T = (f, n, a, t) => aTrazo(contornos(tres(f, l.W, l.H), l.W, l.H, n, -1), { X0: l.x0, Y0: l.y0, paso: 1 / l.e, esc, tol: () => t, areaMin: () => a })
  const cu = (f, q) => { const v = []; for (let i = 0; i < f.length; i++) if (l.masa[i]) v.push(f[i]); v.sort((a, b) => a - b); return v[Math.floor(v.length * q)] }
  return { masa: T(l.masa, 0.5, area[0], tol[0]), luz: T(dilata(l, l.frio, 3), cu(l.frio, p[0]), area[1], tol[1]), calor: T(dilata(l, l.cal, 3), cu(l.cal, p[1]), area[2], tol[2]) }
}
// Fern: arching fronds with separate leaflets.
function helecho({ L = 60, sem, n = 8, abre = 1.35, sep = 5, e = 3 }) {
  const r = mulberry(sem), al = (a, b) => a + r() * (b - a), l = lienzo(-L * 1.4, -L * 1.15, L * 2.8, L * 1.5, e)
  const fr = Array.from({ length: n }, (_, i) => ({ a: -abre + (2 * abre * (i + al(-0.22, 0.22))) / (n - 1), z: al(-1, 0.4), k: al(0.8, 1.15) })).sort((a, b) => a.z - b.z)
  for (const { a, z, k: k0 } of fr) {
    const k = L * k0, sx = Math.sin(a), sube = 0.55 + 0.5 * Math.cos(a), cae = 0.55 + 0.6 * Math.abs(sx), pt = t => [sx * k * (0.35 * t + 0.8 * t ** 1.4), -k * sube * (1.55 * t - cae * t * t), z * 14]
    l.tubo(Array.from({ length: 12 }, (_, i) => pt(i / 11)), t => 1.1 * (1 - t) + 0.4, 0.3)
    const m = Math.round(k / sep)
    for (let i = 2; i <= m; i++) { const t = i / m, q = pt(t), q2 = pt(t + 0.02), g = Math.atan2(q2[1] - q[1], q2[0] - q[0]), lar = k * 0.16 * Math.sin(Math.PI * (0.1 + 0.88 * t)) ** 0.9 * (1.25 - 0.5 * t) + 1.2
      for (const s of [-1, 1]) { const h = g + s * (1.1 - 0.35 * t); l.hoja(q[0] + Math.cos(h) * lar * 0.92, q[1] + Math.sin(h) * lar * 0.92, z * 14 + 1, lar, sep * 0.36, h, 0.4 - Math.sin(h) * 0.12 + 0.1 * z + 0.12 * t + al(-0.02, 0.02), 0.1 - 0.35 * sx - 0.22 * Math.cos(h) + 0.25 * t + 0.1 * z) } }
  }
  return l
}
const COIHUE = { h: 300, w: 236, sem: 4, inclina: -0.14, R: 9, hoja: 4.6, bandejas: [[-0.47, 0.54, 0.2, 1.2], [0.27, 0.49, 0.2, 1.2], [-0.27, 0.665, 0.25, 1.15], [0.2, 0.64, 0.25, 1.15], [-0.52, 0.745, 0.14, 1.4], [-0.04, 0.765, 0.27, 1.3], [0.32, 0.775, 0.17, 1.4], [-0.33, 0.85, 0.2, 1.35], [0.1, 0.88, 0.21, 1.35], [-0.13, 0.965, 0.14, 1.6], [-0.13, 0.575, 0.15, 1.3], [0.02, 0.69, 0.18, 1.3]] }

// ---------- Output ----------

const M = {}
const vol = principal(); M.VOLCAN = vol
PERFIL = vol.perfil.filter((_, i) => i % 6 === 0).map(p => p.map(Math.round))
lava(vol.rios).forEach((l, i) => { M['LAVA' + i] = l })
M.LEJANO = macizo(LEJANO)
M.BOSQUE = Object.fromEntries(Object.entries(HILERAS).map(([k, c]) => [k, hilera(c)]))
M.ONDAS = ondas()
M.DESTELLOS = destellos()
M.DERECHA = costa(DERECHA); M.IZQUIERDA = costa(IZQUIERDA); M.ISLOTE = { masa: costa(ISLOTE).masa }
Object.assign(M, rocas())
M.COIHUE = tonos(coihue(COIHUE), { p: [0.64, 0.87], area: [20, 70, 40], tol: [1.25, 2.1, 1.75] })
const { masa, luz } = tonos(helecho({ L: 46, sem: 2 }), { p: [0.55, 0.86], area: [6, 18, 12], tol: [0.9, 1.4, 1.2] }); M.HELECHO = { masa, luz }
nube().forEach((m, i) => { M['NUBE' + i] = m })
M.BOLA = trozo({ s0: 0.2, s1: 0.29, n: 7, sem: 21 })

console.log(Object.entries(M).map(([n, o]) => n + ' ' + Object.values(o).reduce((s, d) => s + d.length, 0)).join(' | '))
const texto = Object.entries(M).map(([n, o]) => `export const ${n} = {\n${Object.entries(o).map(([k, v]) => `  ${k}: '${v}',\n`).join('')}}\n`).join('')
const cursos = vol.rios.map(r => r.filter((_, i) => i % 2 === 0).map(p => p.map(v => +v.toFixed(1))))
writeFileSync(join(ROOT, 'hooks', 'volcan-relieve.ts'), `// Generado por tools/volcan.mjs; no editar a mano.\n${texto}export const PERFIL: [number, number][] = ${JSON.stringify(PERFIL)}\nexport const CURSOS: [number, number][][] = ${JSON.stringify(cursos)}\n`.replaceAll('\n', '\r\n'))
