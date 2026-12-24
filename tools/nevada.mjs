// node tools/nevada.mjs  Rebuilds hooks/nevada-relieve.ts: the eroded range behind the forest of the Snowfall theme, lit by its moon,
// the two rows of far spruces at its foot and the campfire, traced as flat outlines. Takes a few seconds.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { fbm, lienzo, macizo, mulberry, relieve, roca, ruido, suave } from './terreno.mjs'

const LUNA = [1236, 262]
const Yb = 690
const A = (x, y, z = 60) => [x, z, (Yb - y) * 1.045]
const trasChat = x => suave((x - 430) / 90) * suave((1180 - x) / 90)
// Behind the big spruces at both ends almost nothing of the range shows.
const oculto = x => Math.max(suave((170 - x) / 50), suave((x - 1440) / 50))

// ---------- Range ----------

const CRESTA = [[-60, 512], [20, 482], [80, 470], [130, 436], [172, 420], [206, 424], [244, 396], [284, 366], [318, 334], [330, 332], [352, 356], [384, 372], [418, 400], [452, 398], [492, 430], [540, 462], [588, 474], [632, 462], [668, 440], [696, 422], [708, 424], [742, 450], [784, 462], [826, 484], [880, 496], [930, 470], [972, 446], [1004, 418], [1016, 420], [1052, 448], [1104, 462], [1146, 452], [1186, 436], [1212, 440], [1250, 416], [1292, 404], [1330, 384], [1372, 356], [1386, 356], [1420, 388], [1462, 414], [1520, 440], [1580, 462], [1660, 482]].map(([x, y], i) => A(x, y, 62 + 14 * Math.sin(i * 2.1)))
const cima = x => CRESTA.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m))
const costilla = (x, x1, z1, y1, dx = 0, k = 0.5) => { const c = cima(x), h = Yb - y1; return { p: [c, [c[0] + (x1 - c[0]) * 0.3 + dx, c[1] + (z1 - c[1]) * 0.3, h + (c[2] - h) * (k + 0.2)], [c[0] + (x1 - c[0]) * 0.65 - dx, c[1] + (z1 - c[1]) * 0.65, h + (c[2] - h) * k * 0.62], [x1, z1, h]], s: PE } }
const PE = 0.72
const T = relieve({
  X0: -60, X1: 1660, D: 420, cel: 2, pend: 1, sem: Number(process.env.SEM ?? 27), amp: 26, esc: 90, pasos: 40, K: 0.15, talud: 1.9, m: 0.5, dif: 0.1, muro: 0, A0: 1.2,
  aristas: [{ p: CRESTA, s: PE }, costilla(330, 236, 330, 600, 16), costilla(318, 400, 350, 606, -14, 0.56), costilla(172, 90, 290, 600, 8), costilla(452, 520, 270, 604, 8, 0.44), costilla(696, 636, 300, 598, 10, 0.55), costilla(708, 780, 290, 604, -10), costilla(1016, 936, 300, 598, 12, 0.55), costilla(1004, 1090, 290, 604, 6), costilla(1212, 1170, 290, 600, 8, 0.44), costilla(1386, 1290, 340, 604, 14, 0.56), costilla(1372, 1450, 330, 606, -12), costilla(1520, 1590, 280, 600, 6)],
})
const sierra = () => macizo(T, {
  vista: { Y0: 316, Y1: 640, Yb, inc: 0.36, zc: 62, paso: 2 }, foco: [LUNA[0], 260], corte: 576,
  fino: x => ({ tol: 1 + 0.6 * trasChat(x) + 2.5 * oculto(x), area: 1 + 1.6 * trasChat(x) + 6 * oculto(x) }), borde: x => 0.9 + oculto(x),
  capas: { sombra: ['tono', 0.36, 1, 230, 1.9], luz: ['tono', 0.78, -1, 260, 1.9], roca: ['roca', 0.52, -1, 230, 1.9] },
})

// ---------- Far spruces ----------

function pinar({ sem, base, alto, paso, tol, fondo }) {
  const e = 3, X0 = -20, Y0 = 500, W = 1640 * e, H = (fondo - Y0) * e, f = new Float32Array(W * H), r = mulberry(sem), al = (a, b) => a + r() * (b - a), n1 = ruido(sem + 1)
  for (let x = -16; x < 1616; ) {
    const denso = 0.5 + 0.9 * fbm(n1, x / 70, 3, 2), h = alto * (0.55 + 0.5 * denso) * (0.6 + 0.8 * r() ** 1.5), w = h * al(0.2, 0.28), y0 = base(x), ramas = Math.max(3, Math.round(h / al(3.6, 5)))
    for (let v = 0; v <= h; v += 1 / e) {
      const k = (v / h) * ramas, t = k - Math.floor(k), a = Math.max(0.35, (v / h) ** 0.85 * w * (0.5 + 0.5 * t))
      for (let u = -a; u <= a; u += 1 / e) { const X = Math.round((x + u - X0) * e), Y = Math.round((y0 - h + v - Y0) * e); if (X >= 0 && Y >= 0 && X < W && Y < H) f[Y * W + X] = 1 }
    }
    x += paso * al(0.45, 1.5) * (1.5 - 0.6 * denso)
  }
  for (let X = 0; X < W; X++) { const x = X / e + X0; for (let Y = Math.max(0, Math.round((base(x) - alto * 0.24 - Y0) * e)); Y < H; Y++) f[Y * W + X] = 1 }
  return aTrazo(contornos(tres(f, W, H), W, H, 0.5, -1), { X0, Y0, paso: 1 / e, esc: 1, tol: ([x]) => tol, areaMin: () => 6 })
}

// ---------- Campfire ----------

// Tongues that share a base, split and curl; the heat drops towards the tips, the sides and the unburnt gas at the foot.
const LENGUAS = [[-3, 17, 126, 0.4], [-23, 14, 84, 2.1], [17, 15, 98, 4], [35, 10, 58, 1.2], [-39, 9, 50, 5.1]]
function llama(fase) {
  const e = 2, w = 140, h = 154, X0 = -w / 2, Y0 = -h, W = w * e, H = (h + 6) * e, f = new Float32Array(W * H), n1 = ruido(5), n2 = ruido(6)
  for (let q = 0; q < H; q++) for (let i = 0; i < W; i++) {
    const x0 = X0 + i / e, y = -(Y0 + q / e), a = Math.max(0, y) / 100
    const x = x0 + (4 + 15 * a) * n1(x0 / 34, y / 30 - fase * 2.1) + 3.5 * a * n2(x0 / 12, y / 13 - fase * 3.7)
    let t = 0
    for (const [c, an, al, f0] of LENGUAS) {
      const v = y / (al * (1 + 0.12 * Math.sin(fase * 6.28 + f0)))
      if (v > 1.1) continue
      const eje = c * (1 - 0.35 * Math.min(1, v * 2)) + 9 * v * Math.sin(v * 3.6 + f0 + fase * 6.28), gr = an * (0.62 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.18 + v * 0.62))) * Math.max(0, 1 - v) ** 0.62
      t = Math.max(t, (1 - (Math.abs(x - eje) / Math.max(0.6, gr)) ** 2) * (1.08 - 0.78 * v))
    }
    f[q * W + i] = t + 0.1 * fbm(n2, x0 / 13, y / 24 - fase * 3, 3) * suave(y / 30) - 0.55 * (1 - suave(y / 20)) * (0.35 + Math.min(1, Math.abs(x0) / 26))
  }
  return [[0.16, 16], [0.45, 14], [0.74, 12]].map(([n, a]) => aTrazo(contornos(tres(f, W, H), W, H, n, -1), { X0, Y0: Y0 - 4, paso: 1 / e, esc: 1, curva: true, tol: () => 0.8, areaMin: () => a }))
}
// Two logs across and four leaning on each other, burnt where they meet.
function lenos() {
  const l = lienzo(-72, -64, 144, 84, 4), n = ruido(31), brasa = new Float32Array(l.W * l.H)
  const palos = [[[-58, 6, -4], [30, -8, -8], 7], [[60, 7, -6], [-26, -9, -10], 7.4], [[-40, 3, -14], [6, -50, -2], 5.4], [[44, 4, -12], [-5, -47, 0], 5.6], [[-14, 11, 14], [3, -45, 6], 6], [[22, 12, 12], [-2, -52, 4], 5]]
  palos.forEach(([a, b, r], k) => l.tubo(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [a[0] + (b[0] - a[0]) * t + 1.3 * n(t * 3, k * 5 + 1), a[1] + (b[1] - a[1]) * t + 1.3 * n(t * 3, k * 5 + 10), a[2] + (b[2] - a[2]) * t] }), t => r * (1 - 0.18 * t) * (1 + 0.09 * n(t * 7, k * 5 + 4)), 0.3))
  const o = [...l.tono].filter((_, i) => l.masa[i]).sort((a, b) => a - b), cu = p => o[Math.floor(o.length * p)]
  for (let Y = 0; Y < l.H; Y++) for (let X = 0; X < l.W; X++) { const c = Y * l.W + X, x = X / l.e + l.x0, y = Y / l.e + l.y0; brasa[c] = l.masa[c] ? Math.exp(-((x / 24) ** 2) - ((y + 14) / 26) ** 2) + 0.6 * Math.abs(n(x / 8, y / 5)) - 0.3 : -1 }
  const T = (f, k, a, t) => aTrazo(contornos(tres(f, l.W, l.H), l.W, l.H, k, -1), { X0: l.x0, Y0: l.y0, paso: 1 / l.e, esc: 1, tol: () => t, areaMin: () => a })
  return { masa: T(l.masa, 0.5, 6, 0.5), medio: T(l.tono, cu(0.45), 7, 0.6), claro: T(l.tono, cu(0.78), 6, 0.6), brasa: T(brasa, 0.5, 7, 0.7) }
}
const LUZ = [0.8, 0.5, 0.3]
const PIEDRAS = [{ w: 27, h: 15, sem: 3, techo: 0.4, bloques: [[-0.05, 0.85, 1], [0.26, 0.5, 0.62, 0.1]] }, { w: 24, h: 13, sem: 21, planos: 9, techo: 0.42 }, { w: 30, h: 14, sem: 6, planos: 10, techo: 0.42, bloques: [[-0.03, 0.96, 1], [0.34, 0.4, 0.55, 0.12]] }].map(o => roca({ liso: true, luz: LUZ, ...o }))
// Moves a traced outline, in half pixels as traced, to its place in the ring; a negative sx faces it the other way.
function coloca(d, x, y, sx, sy) {
  return d.split('M').slice(1).map(s => {
    const v = s.match(/-?\d+/g).map(Number)
    let [px, py] = [0, 0], out = '', [ux, uy] = [0, 0]
    for (let i = 0; i < v.length; i += 2) {
      px += v[i]; py += v[i + 1]
      const [X, Y] = [Math.round(2 * x + px * sx), Math.round(2 * y + py * sy)], num = q => (q < 0 ? '' : ' ') + q
      out += i ? num(X - ux) + num(Y - uy) : `M${X} ${Y}l`
      ;[ux, uy] = [X, Y]
    }
    return out.replace('l ', 'l') + 'z'
  }).join('')
}
const corro = lista => Object.fromEntries(['masa', 'medio', 'claro'].map(k => [k, lista.map(([i, x, y, e, lado]) => coloca(PIEDRAS[i][k], x, y, e * lado, e)).join('')]))

const M = {
  LLAMAS: Object.fromEntries([0, 1, 2].flatMap(k => llama(k / 3).map((d, j) => ['rnb'[j] + k, d]))),
  LENOS: lenos(),
  ATRAS: corro([[0, -62, -2, 1, 1], [1, -45, -11, 0.95, 1], [2, -22, -15, 0.9, 1], [1, 6, -16, 0.9, -1], [0, 30, -14, 0.95, -1], [2, 50, -9, 0.9, -1], [1, 61, 1, 0.92, -1]]),
  FRENTE: corro([[2, -56, 12, 1.1, 1], [0, -31, 18, 1.12, 1], [1, -6, 20, 1.1, 1], [2, 20, 20, 1.1, -1], [0, 43, 15, 1.05, -1]]),
  PIEDRA: (({ masa, medio, claro, nieve }) => ({ masa, medio, claro, nieve }))(PIEDRAS[2]),
  SIERRA: sierra(),
  PINAR: {
    lejos: pinar({ sem: 3, base: x => 560 + 12 * Math.sin(x / 97 + 1) + 6 * Math.sin(x / 41), alto: 26, paso: 14, tol: 1.3, fondo: 662 }),
    cerca: pinar({ sem: 7, base: x => 600 + 14 * Math.sin(x / 170 + 2) + 8 * Math.sin(x / 73), alto: 36, paso: 34, tol: 2.2, fondo: 682 }),
  },
}
console.log(Object.entries(M).map(([n, o]) => n + ' ' + Object.entries(o).map(([k, v]) => `${k} ${v.length}`).join(' ')).join(' | '))
writeFileSync(join(ROOT, 'hooks', 'nevada-relieve.ts'), `// Generado por tools/nevada.mjs; no editar a mano.\n${Object.entries(M).map(([n, o]) => `export const ${n} = {\n${Object.entries(o).map(([k, v]) => `  ${k}: '${v}',\n`).join('')}}\n`).join('')}`.replaceAll('\n', '\r\n'))
