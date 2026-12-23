import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'
import { AMBAR, azar, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'

const { r } = azar(101)
const u = (a: number, b: number) => a + r() * (b - a)
const ent = (a: number, b: number) => Math.floor(a + r() * (b - a + 1))
const q = (v: number) => Math.round(v)
const q1 = (v: number) => +v.toFixed(1)
const clamp = (v: number) => Math.min(1, Math.max(0, v))

type P = [number, number]
const med = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const area = (p: P[]) => p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * a[1], 0)
const orienta = (p: P[], horario: boolean) => ((area(p) > 0) === horario ? p : [...p].reverse())
const nn = (v: number[]) => v.map((n, i) => (i && n >= 0 ? ' ' : '') + n).join('')
const ent2 = (a: P): P => [q(a[0]), q(a[1])]
const rel = (o: P, p: P[]) => { let c = o; return nn(p.flatMap(a => { const d = [a[0] - c[0], a[1] - c[1]]; c = a; return d })) }
const lisa = (p: P[]) => {
  const m = p.map((a, i) => ent2(med(a, p[(i + 1) % p.length]!)))
  let c = m[m.length - 1]!
  const v = p.flatMap((a, i) => { const k = ent2(a), e = m[i]!, d = [k[0] - c[0], k[1] - c[1], e[0] - c[0], e[1] - c[1]]; c = e; return d })
  return `M${nn(m[m.length - 1]!)}q${nn(v)}Z`
}
const poli = (p: P[]) => { const a = p.map(ent2); return `M${nn(a[0]!)}l${rel(a[0]!, a.slice(1))}Z` }

const LUNA = { x: 470, y: 250 }
const { r: r3 } = azar(303)
const w3 = (a: number, b: number) => a + r3() * (b - a)
const LR = 42
const DISCO = discoLunar(LR, { mar: '#8a9684', opMar: '.45', raya: '#fbfff0', ancho: '.9', brillo: '#fcfff4', aro: '#f4f8e8', crater: '#8d9888' })
const SOMBRA_LUNA = `M0 ${-LR - 8}A${LR + 8} ${LR + 8} 0 0 1 0 ${LR + 8}V${LR}A${Math.round(LR * 0.62)} ${LR} 0 0 1 0 ${-LR}Z`

function suelo(pts: P[]) {
  const y = (x: number) => {
    for (let i = 1; i < pts.length; i++) if (x <= pts[i]![0]) { const a = pts[i - 1]!, b = pts[i]!; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) }
    return pts[pts.length - 1]![1]
  }
  const m = pts.slice(1).map((p, i) => med(pts[i]!, p))
  const cresta = `M${pts[0]!.join(' ')}L${m[0]!.join(' ')}` + pts.slice(1, -1).map((p, i) => `Q${p.join(' ')} ${m[i + 1]!.map(q).join(' ')}`).join('') + `L${pts[pts.length - 1]!.join(' ')}`
  return { y, cresta, d: `${cresta}V1010H${pts[0]![0]}Z` }
}
const G0 = suelo([[-60, 612], [100, 596], [260, 618], [430, 600], [600, 622], [780, 604], [950, 620], [1120, 598], [1300, 616], [1460, 600], [1660, 614]])
const G1 = suelo([[-60, 744], [120, 724], [270, 752], [420, 732], [580, 760], [740, 736], [900, 756], [1060, 730], [1220, 748], [1380, 728], [1520, 754], [1660, 736]])
const G15 = suelo([[-60, 826], [180, 804], [440, 830], [700, 810], [980, 832], [1240, 806], [1480, 828], [1660, 812]])
const G2 = suelo([[-60, 908], [150, 878], [360, 910], [600, 890], [860, 904], [1080, 886], [1250, 912], [1430, 876], [1660, 900]])

const sendero = (y: number) => { const s = clamp((y - 752) / 278); return { x: 1235 + 180 * s ** 1.15 + 55 * Math.min(1, s * 2) * Math.sin(s * 5.5 + 0.4), h: 4 + 100 * s ** 1.2 } }
const enSendero = (x: number, y: number, m: number) => { const s = sendero(y); return y > 740 && Math.abs(x - s.x) < s.h + m }
const SENDERO = (() => {
  const ys = [754, 766, 780, 796, 814, 836, 860, 888, 920, 956, 996, 1040]
  const lado = (sg: number, f: number): P[] => ys.map(y => { const s = sendero(y); return [s.x + sg * f * s.h * u(0.82, 1.2) + u(-3, 3), y] })
  return { d: lisa(orienta([...lado(-1, 1), ...lado(1, 1).reverse()], true)), centro: lisa(orienta([...lado(-1, 0.45), ...lado(1, 0.45).reverse()], true)) }
})()

const masa = (cx: number, cy: number, rx: number, ry: number, k: number): P[] => {
  const [a0, p1, p2] = [r() * 6.28, r() * 6.28, r() * 6.28]
  return Array.from({ length: k }, (_, i) => {
    const a = a0 + (i / k) * Math.PI * 2 + u(-0.06, 0.06)
    const f = (1 + 0.13 * Math.sin(2 * a + p1) + 0.09 * Math.sin(3 * a + p2)) * (r() < 0.16 ? u(0.6, 0.75) : u(0.86, 1.1))
    return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f] as P
  })
}
const hueco = (cx: number, cy: number, rad: number, k = ent(5, 6)): P[] =>
  orienta(Array.from({ length: k }, (_, i) => { const t = (i / k) * 6.28 + u(-0.3, 0.3); const f = rad * u(0.5, 1.3); return [cx + Math.cos(t) * f, cy + Math.sin(t) * f * 0.8] as P }), false)

type Masa = { pts: P[]; hueco?: P[]; rx: number; ry: number; cx: number; cy: number }
function copa(x: number, base: number, h: number, lod: number) {
  const W = h * u(0.6, 0.95)
  const cH = h * u(0.36, 0.5)
  const cx = x + u(-0.12, 0.12) * h
  const cy = base - h + cH / 2
  const m = lod ? ent(6, 9) : ent(5, 6)
  const masas: Masa[] = Array.from({ length: m }, (_, j) => {
    const t = (j / m) * 6.28 + u(-0.5, 0.5)
    const grande = j < 2
    const rx = grande ? W * u(0.2, 0.28) : W * u(0.08, 0.19)
    const ry = rx * u(0.65, 0.95)
    const d = grande ? u(0.05, 0.28) : u(0.3, 0.5)
    const mx = cx + Math.cos(t) * W * d
    const my = cy + Math.sin(t) * cH * d * 0.9
    const o: Masa = { pts: orienta(masa(mx, my, rx, ry, lod ? ent(14, 17) : ent(6, 7)), true), rx, ry, cx: mx, cy: my }
    if (lod ? r() < 0.55 : r() < 0.15) o.hueco = hueco(mx + u(-0.3, 0.3) * rx, my + u(-0.3, 0.3) * ry, Math.min(rx, ry) * u(0.16, 0.26))
    return o
  }).sort((a, b) => b.cy - a.cy)
  const tx = (t: number) => x + (cx - x) * t * t * 0.9
  const ty = (t: number) => base + (cy - base) * t
  const wb = Math.max(2.5, h * 0.034) * u(0.85, 1.2)
  const ww = (t: number) => wb * (1.7 - 1.2 * t)
  const ts = lod ? [0, 0.15, 0.4, 0.7, 1] : [0, 0.5, 1]
  const trunk = orienta([...ts.map(t => [tx(t) - ww(t) + u(-0.5, 0.5), ty(t)] as P), ...[...ts].reverse().map(t => [tx(t) + ww(t) + u(-0.5, 0.5), ty(t)] as P)], true)
  const sat = masas.filter((_, i) => i > 1)
  const ramas = Array.from({ length: lod ? ent(2, 3) : ent(1, 2) }, () => {
    const t0 = u(0.4, 0.75)
    const o: P = [tx(t0), ty(t0)]
    const mm = sat[ent(0, sat.length - 1)]!
    const e: P = [(mm.pts[0]![0] + mm.pts[Math.floor(mm.pts.length / 2)]![0]) / 2, (mm.pts[0]![1] + mm.pts[Math.floor(mm.pts.length / 2)]![1]) / 2 + mm.ry * 0.5]
    const [dx, dy] = [e[0] - o[0], e[1] - o[1]], n = Math.hypot(dx, dy) || 1
    const [nx, ny, w] = [-dy / n, dx / n, ww(t0) * 0.65]
    const k = u(-0.1, 0.1) * n
    const mid: P = [o[0] + dx * 0.5 + nx * k, o[1] + dy * 0.5 + ny * k]
    return orienta([[o[0] + nx * w, o[1] + ny * w], [mid[0] + nx * w * 0.55, mid[1] + ny * w * 0.55], [e[0] + nx * 0.6, e[1] + ny * 0.6], [e[0] - nx * 0.6, e[1] - ny * 0.6], [mid[0] - nx * w * 0.55, mid[1] - ny * w * 0.55], [o[0] - nx * w, o[1] - ny * w]], true)
  })
  return { tronco: [trunk, ...ramas], masas, cx, cy }
}

function pino(x: number, base: number, h: number, lod: number): P[] {
  const tiers = lod ? ent(5, 9) : ent(5, 7)
  const crown = h * u(0.8, 0.9)
  const top = base - h
  const W = h * u(0.15, 0.25)
  const lean = u(-0.06, 0.06) * h
  const ax = (y: number) => x + lean * ((base - y) / h) ** 1.7
  const step = crown / tiers
  const tw = Math.max(1.6, h * 0.016)
  const lado = (s: number): P[] => {
    const out: P[] = []
    let nPrev = 0
    let yPrev = top
    for (let i = 0; i < tiers; i++) {
      const f = (i + 1) / tiers
      const w = W * (0.22 + 0.78 * f ** 0.8) * u(0.78, 1.14) * (r() < 0.14 ? 0.72 : 1)
      const yT = top + crown * f ** 0.95 + u(-0.3, 0.3) * step
      const yN = yT - step * u(0.28, 0.6)
      const nx = i === tiers - 1 ? tw * 1.3 : w * u(0.28, 0.55)
      if (r() < 0.6) out.push([ax(yT) + s * (nPrev + (w - nPrev) * u(0.3, 0.55)), yPrev + (yT - yPrev) * u(0.35, 0.6)])
      out.push([ax(yT) + s * w, yT])
      if (lod) out.push([ax(yT) + s * w, yT])
      if (r() < 0.45) out.push([ax(yT) + s * w * u(0.55, 0.8), yT - step * u(0.05, 0.22)])
      out.push([ax(yN) + s * nx, yN])
      nPrev = nx
      yPrev = yN
    }
    return out
  }
  lado(1), lado(-1) // conserva la secuencia de azar(101) del perfil anterior
  const rama = (s: number): P[] => {
    const out: P[] = []
    let [nPrev, yPrev] = [0, top]
    const nt = lod ? Math.round(tiers * 1.7) : tiers + 1
    const st = crown / nt
    for (let i = 0; i < nt; i++) {
      const f = (i + 1) / nt
      const w = W * (0.16 + 0.84 * f ** 0.85) * w3(0.78, 1.14) * (r3() < 0.15 ? 0.8 : 1) * (i ? 1 : 0.45)
      const yT = top + crown * f ** 0.95 + w3(-0.3, 0.3) * st
      const yN = yT - st * w3(0.45, 0.8)
      const nx = i === nt - 1 ? tw * 1.3 : w * w3(0.25, 0.45)
      out.push([ax(yT) + s * (nPrev + (w - nPrev) * w3(0.55, 0.7)), yPrev + (yT - yPrev) * w3(0.35, 0.5)], [ax(yT) + s * w, yT + st * 0.08])
      if (lod) out.push([ax(yT) + s * w, yT + st * 0.08])
      if (lod && r3() < 0.5) out.push([ax(yT) + s * w * 0.86, yT - st * 0.1], [ax(yT) + s * w * 0.8, yT + st * 0.02], [ax(yT) + s * w * 0.8, yT + st * 0.02])
      out.push([ax(yT) + s * w * w3(0.55, 0.68), yT - st * w3(0.08, 0.2)], [ax(yN) + s * nx, yN])
      ;[nPrev, yPrev] = [nx, yN]
    }
    return out
  }
  return orienta([[ax(top), top - 6], [ax(top), top - 6], ...rama(1), [ax(base) + tw, base + 5], [ax(base) - tw, base + 5], ...rama(-1).reverse()], true)
}

const DEFS: string[] = []
let idc = 0
const def = (d: string) => { const id = `a${idc++}`; DEFS.push(`<path id="${id}" d="${d}"/>`); return id }
const rim = (d: string, dx: number, dy: number, luz: string, sombra: string) => {
  const id = def(d)
  return `<use href="#${id}" fill="${luz}"/><use href="#${id}" fill="${sombra}" transform="translate(${dx} ${dy})"/>`
}
const lado = (x: number) => (x < LUNA.x ? -1 : 1)

const { r: r2 } = azar(707)
const v = (a: number, b: number) => a + r2() * (b - a)
const f2 = (n: number) => `${+n.toFixed(2)}`.replace(/^(-?)0\./, '$1.')
const MR = 60
const mata = (n: number, id: number) => {
  const [p1, p2, p3] = [v(0, 6.28), v(0, 6.28), v(0, 6.28)]
  const rad = (a: number) => MR * (1 + 0.16 * Math.sin(2 * a + p1) + 0.1 * Math.sin(3 * a + p2) + 0.06 * Math.sin(5 * a + p3)) * (1 - 0.3 * Math.max(0, Math.sin(a)))
  const at = (a: number, k: number): P => ent2([Math.cos(a) * rad(a) * k * 1.12, Math.sin(a) * rad(a) * k * 0.9])
  const ps: P[] = []
  let a = 0
  while (a < 6.2) {
    const st = Math.min((6.2832 / n) * v(0.6, 1.5), 6.2832 - a)
    if (r2() < 0.2) ps.push(at(a + st * 0.2, v(1.02, 1.08)), at(a + st * v(0.55, 0.8), v(1.07, 1.13)), at(a + st * 0.85, 1.0), at(a + st, v(0.9, 0.95)))
    else { const k = v(1.08, 1.2); ps.push(at(a + st * v(0.35, 0.65), k), at(a + st, v(0.9, 0.96))) }
    a += st
  }
  const o = ps[ps.length - 1]!
  const ini = (i: number) => (i < 2 ? o : ps[i - (i % 2) - 1]!)
  PUNTOS_MATA[id] = [o, ps.map((p, i) => [p[0] - ini(i)[0], p[1] - ini(i)[1]])]
  return `<path id="q${id}" d="M${nn(o)}q${nn(ps.flatMap((p, i) => [p[0] - ini(i)[0], p[1] - ini(i)[1]]))}Z"/>`
}
const PUNTOS_MATA: [P, P[]][] = []
type Mata = { x: number; y: number; s: number }
const TONOS = [['#030604', '#0e1812', '#21392a'], ['#15231a', '#22392b', '#365a42'], ['#0e1a12', '#1a2c1f', '#2e4c36']]
// Matas que otras tapan por completo: no se ven, pero cuestan raster. Son números de orden; si cambia el azar hay que recalcularlos.
const TAPADAS = new Set([0, 2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 52, 61, 69, 70, 81, 82, 86, 107, 111, 114, 118, 136, 161, 162, 167, 169, 172, 180, 187, 191, 197, 200, 201, 206])
let nUsa = 0
const usa = (k: number, x: number, y: number, sx: number, sy: number, cl = '') => (TAPADAS.has(nUsa++) ? '' : `<use href="#q${k}"${cl} transform="matrix(${f2(sx / MR)} 0 0 ${f2(sy / MR)} ${q(x)} ${q(y)})"/>`)
const claro = (x: number, y: number, sx: number, sy: number) => {
  const [a, d] = [+f2(sx / MR), +f2(sy / MR)]
  const [o, rs] = PUNTOS_MATA[3]!
  const r1 = (n: number) => +n.toFixed(1)
  return `M${nn([r1(a * o[0] + q(x)), r1(d * o[1] + q(y))])}q${nn(rs.flatMap(p => [r1(a * p[0]), r1(d * p[1])]))}Z`
}
function copaHojas(ms0: Mata[], t: number, o: P, tronco: string, w: number, nh = 3, brillo = true) {
  const [cx, cy] = [ms0.reduce((a, m) => a + m.x, 0) / ms0.length, ms0.reduce((a, m) => a + m.y, 0) / ms0.length]
  const ms = ms0.map(m => ({ ...m, k: Math.floor(r2() * 3), f: r2() < 0.5 ? -1 : 1, e: v(0.86, 1.04), o: m.y + v(-0.4, 0.4) * m.s })).sort((a, b) => b.o - a.o)
  let [lx, ly] = [LUNA.x - cx, LUNA.y - 150 - cy]
  const n = Math.hypot(lx, ly)
  ;[lx, ly] = [lx / n, ly / n]
  const z = (j: number) => ` class="z${t * 3 + j}"`
  const fuera = (m: Mata, k: number): P => { const [dx, dy] = [m.x - cx, m.y - cy - 0.35 * Math.hypot(m.x - cx, m.y - cy)], d = Math.hypot(dx, dy) || 1; return [m.x + (dx / d) * m.s * k, m.y + (dy / d) * m.s * k] }
  const lejos = [...ms].sort((a, b) => Math.hypot(b.x - cx, b.y - cy) / b.s - Math.hypot(a.x - cx, a.y - cy) / a.s)
  const oo = ent2(o)
  const ramas = ms.filter((_, i) => i % 3 === 0).map(m => `M${nn(oo)}q${nn([q((m.x - oo[0]) / 2), q(Math.max(0, m.y - oo[1]) + m.s * 0.3), q(m.x - oo[0]), q(m.y - oo[1])])}`).join('') + lejos.slice(0, 6).map(m => { const a = ent2([m.x, m.y]), b = ent2(fuera(m, v(1.15, 1.45))), c = ent2([(a[0] + b[0]) / 2 + v(-0.2, 0.2) * m.s, (a[1] + b[1]) / 2 + v(-0.25, 0.1) * m.s]); return `M${nn(a)}l${rel(a, [c, b])}m${rel(b, [c])}l${rel(c, [ent2([c[0] + v(-0.3, 0.3) * m.s, c[1] - v(0.25, 0.45) * m.s])])}` }).join('')
  const lits = ms.map(m => (m.x - cx) * lx + (m.y - cy) * ly > -m.s * 0.3 && r2() < 0.65)
  const capa = ms.map(m => usa(m.k, m.x, m.y, m.f * m.s, m.s * m.e, z(0))).join('') + ms.map(m => { const p = ((m.x - cx) * lx + (m.y - cy) * ly) / m.s; return p < -0.6 ? '' : usa(m.k, m.x + lx * m.s * 0.16, m.y + ly * m.s * 0.16 - m.s * 0.08, m.f * m.s * (p > 0.3 ? 0.92 : 0.8), m.s * m.e * (p > 0.3 ? 0.86 : 0.72), z(1)) }).join('') + ms.map((m, i) => (lits[i] && brillo ? usa((m.k + 1) % 3, m.x + lx * m.s * 0.6, m.y + ly * m.s * 0.6 - m.s * 0.1, -m.f * m.s * 0.42, m.s * 0.3, z(2)) : '')).join('')
  const xs = ms.flatMap(m => [m.x - m.s * 1.3, m.x + m.s * 1.3]), ys = ms.flatMap(m => [m.y - m.s * 1.3, m.y + m.s * 1.3])
  const [x0, y0] = [q(Math.min(...xs)), q(Math.min(...ys))]
  const id = `m${idc++}`
  const huecos = [...ms].sort((a, b) => b.s - a.s).slice(0, nh).map(m => { const p = fuera(m, v(0.6, 0.85)); const k = m.s * v(0.1, 0.17); return claro(p[0] + v(-0.2, 0.2) * m.s, p[1] + v(-0.15, 0.15) * m.s, k * (r2() < 0.5 ? -1 : 1), k * 0.95) }).join('')
  // Clip evenodd en vez de mask: la máscara forzaba una capa fuera de pantalla por copa en cada fotograma
  return `<clipPath id="${id}"><path clip-rule="evenodd" d="M${x0} ${y0}H${q(Math.max(...xs))}V${q(Math.max(...ys))}H${x0}Z${huecos}"/></clipPath><path d="${ramas}" fill="none" stroke="${tronco}" stroke-width="${w}" stroke-linecap="round"/><g clip-path="url(#${id})">${capa}</g>`
}
const MATAS = [34, 38, 30, 16].map(mata).join('')

const FAR = (() => {
  let d = '', copas = ''
  let x = -40
  while (x < 1660) {
    x += u(95, 170)
    const base = G0.y(x) + 12
    const h = u(130, 300) * (0.75 + 0.25 * Math.sin(x / 230))
    if (r() < 0.45) d += lisa(pino(x, base, h, 0))
    else {
      const g = copa(x, base, h, 0)
      d += g.tronco.map(poli).join('')
      copas += g.masas.map(m => usa(Math.floor(r2() * 3), m.cx, m.cy, m.rx * (r2() < 0.5 ? -1.15 : 1.15), m.ry * 1.25)).join('')
    }
  }
  const id = def(d)
  return `<use href="#${id}" fill="#3d5548"/><use href="#${id}" fill="#2a3d33" transform="translate(3 4)"/><g fill="#2f4539">${copas}</g>`
})()

type Tipo = { id: string; x: number; base: number; pino: boolean }
const TIPOS: Tipo[] = []
const MID = (() => {
  const out: string[] = []
  let x = -40
  while (x < 1650) {
    x += u(140, 250)
    const base = G1.y(x) + 12
    let h = u(300, 470)
    if (Math.abs(x - LUNA.x) < 150) h = Math.min(h, 330)
    if (enSendero(x, base, 80)) continue
    const k = lado(x)
    const giro = (u(0.5, 0.9) * (r() < 0.5 ? -1 : 1)).toFixed(2)
    const sw = `<g class="sw" style="transform-origin:${q(x)}px ${q(base)}px;--g:${giro}deg;{F${out.length}}">`
    let arbol: string
    if (r() < 0.42) {
      const id = def(lisa(pino(x, base + 75, h + 75, 1)))
      TIPOS.push({ id, x, base, pino: true })
      arbol = `<use href="#${id}" fill="url(#p${k < 0 ? 'r' : 'l'})"/>`
    } else {
      const g = copa(x, base, h, 1)
      const id = `t${TIPOS.length}`
      TIPOS.push({ id, x, base, pino: false })
      arbol = `<g id="${id}">` + rim(g.tronco.map(poli).join(''), 3 * k, 0, '#274232', '#16241b') + copaHojas(g.masas.map(m => ({ x: m.cx, y: m.cy, s: m.rx * 1.05 })), 1, [g.cx, g.cy], '#1c2e23', 2.5) + '</g>'
    }
    out.push(sw + arbol + '</g>')
  }
  return out.map((t, i) => (i < out.length - 2 ? t.replace(/^<g class="sw"[^>]*>/, '<g>') : t))
})()
const matriz = (sx: number, sy: number, x0: number, y0: number, x: number, y: number) => `matrix(${f2(sx)} 0 0 ${f2(sy)} ${q(x - sx * x0)} ${q(y - sy * y0)})`
const MID_EXTRA = (() => {
  let g = ''
  const xs: number[] = []
  for (let i = 0, n = 0; n < 13 && i < 120; i++) {
    const x = [v(-40, 420), v(1180, 1640), v(420, 1180)][n % 3]!
    const base = G1.y(x) + v(10, 20)
    if (enSendero(x, base, 50) || TIPOS.some(t => Math.abs(t.x - x) < 45) || xs.some(a => Math.abs(a - x) < 70)) continue
    xs.push(x)
    const t = TIPOS[Math.floor(r2() * TIPOS.length)]!
    const sc = v(0.68, 0.95)
    const f = t.pino ? (r2() < 0.5 ? -1 : 1) : lado(x) === lado(t.x) ? 1 : -1
    g += `<use href="#${t.id}"${t.pino ? ` fill="url(#p${lado(x) * f < 0 ? 'r' : 'l'})"` : ''} transform="${matriz(f * sc, sc * v(0.92, 1.08), t.x, t.base, x, base)}"/>`
    n++
  }
  return g
})()
const ruta = (o: P, cmds: P[][]) => { let c = ent2(o); return `M${nn(c)}` + cmds.map(k => { const a = k.map(ent2), r0 = c; c = a[a.length - 1]!; return (a.length > 1 ? 'q' : 'l') + nn(a.flatMap(p => [p[0] - r0[0], p[1] - r0[1]])) }).join('') + 'Z' }
const linea = (base: number, alto: number) => {
  const cmds: P[][] = []
  let x = -80
  const yS = (x: number) => base - alto * (0.45 + 0.12 * Math.sin(x / 170) + v(-0.05, 0.05))
  cmds.push([[x, yS(x)]])
  while (x < 1680) {
    const y0 = yS(x)
    if (r2() < 0.55) {
      const [w, h] = [v(26, 48) * 1.2, alto * v(0.55, 1.05)]
      const y1 = yS(x + w)
      const k = (a: number, b: number): P => [x + w * (a + w3(-0.04, 0.04)), y0 - h * (b + w3(-0.04, 0.04))]
      cmds.push(...([[0.1, 0.18], [0.34, 0.34], [0.24, 0.46], [0.41, 0.6], [0.34, 0.7], [0.5, 1], [0.66, 0.72], [0.6, 0.62], [0.77, 0.48], [0.66, 0.36], [0.9, 0.2]] as P[]).map(([a, b]) => [k(a, b)]), [[x + w, y1]])
      x += w
    } else {
      const w = v(55, 105), h = alto * v(0.14, 0.28)
      cmds.push([[x + w * 0.1, y0 - h * 1.25], [x + w * 0.5, y0 - h]], [[x + w * 0.9, y0 - h * 1.15], [x + w, yS(x + w)]])
      x += w
    }
  }
  cmds.push([[1680, base + 140]])
  return ruta([-80, base + 140], cmds)
}
const LINEAS = `<path d="${linea(540, 150)}" fill="#22382f"/><path d="${linea(600, 120)}" fill="#2c4339"/>`
const pieza = (cx: number, cy: number, W: number, H: number, n: number) => copaHojas(Array.from({ length: n }, () => ({ x: cx + v(-0.5, 0.5) * W, y: cy + v(-0.5, 0.5) * H, s: v(42, 75) })), 0, [cx, cy - H], '#0a120c', 5, 4, false)
DEFS.push(`<g id="dA">${pieza(1000, 60, 380, 120, 10)}</g><g id="dB">${pieza(1510, 330, 150, 360, 8)}</g>`)
const DOSEL = ([['A', 1, 1, 1000, 40], ['A', -1, 1.1, 1390, 0], ['A', -1, 0.8, 690, -30], ['A', -1, 1.05, 150, -10], ['B', 1, 1, 1530, 330], ['B', -1, 0.95, 60, 360], ['B', 1, 0.75, 1590, 610]] as [string, number, number, number, number][])
  .map(([k, f, sc, x, y]) => `<use href="#d${k}" transform="${matriz(f * sc, sc, k === 'A' ? 1000 : 1510, k === 'A' ? 60 : 330, x, y)}"/>`).join('')

function bruma(cx: number, cy: number, len: number, th: number, relleno: string) {
  const k = 8
  const arriba: P[] = [], abajo: P[] = []
  for (let j = 0; j <= k; j++) {
    const e = Math.sin((Math.PI * j) / k) ** 0.7
    const x = cx - len / 2 + (len * j) / k
    arriba.push([x, cy - th * 0.5 * e * u(0.55, 1.2)])
    abajo.push([x, cy + th * 0.5 * e * u(0.45, 1.1)])
  }
  const [y0, y1] = [Math.min(...arriba.map(p => p[1])), Math.max(...abajo.map(p => p[1]))]
  const [yc, ry] = [(y0 + y1) / 2 + w3(-45, 30), ((y1 - y0) * 0.7 + 14) * w3(0.6, 1.35)]
  return `<ellipse cx="${q(cx)}" cy="${q(yc)}" rx="${q(len * w3(0.42, 0.6))}" ry="${q(ry)}" fill="${relleno}" transform="rotate(${q(w3(-5, 5))} ${q(cx)} ${q(yc)})"/>`
}
const capaNiebla = (nb: number, y0: number, y1: number, t0: number, t1: number, l0: number, l1: number, relleno: string) =>
  Array.from({ length: nb }, (_, i) => bruma(-200 + (2000 * (i + u(0.1, 0.9))) / nb, u(y0, y1), u(l0, l1), u(t0, t1), relleno)).join('')
const NIEBLAS = [
  { d: capaNiebla(4, 560, 650, 70, 120, 700, 1100, 'url(#fa)'), a: 70, D: 240 },
  { d: capaNiebla(5, 420, 600, 150, 240, 800, 1200, 'url(#fa)'), a: 100, D: 300 },
  { d: capaNiebla(6, 400, 680, 240, 360, 800, 1200, 'url(#fb)'), a: 110, D: 260 },
  { d: capaNiebla(4, 770, 890, 80, 130, 700, 1000, 'url(#fa)'), a: 80, D: 200 },
]
const GRAD_NIEBLA = [['fa', '#5f8a78'], ['fb', '#587f6f']]
  .map(([id, c]) => `<radialGradient id="${id}">${[[0, 0.95], [0.5, 0.75], [0.8, 0.25], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`)
  .join('')
const opNiebla = [
  (c: number) => 0.22 + 0.3 * c,
  (c: number) => 0.9 * clamp((c - 0.08) / 0.4),
  (c: number) => 0.8 * clamp((c - 0.22) / 0.68) ** 1.1,
  (c: number) => 0.1 + 0.4 * c,
]
const opRayos = (c: number) => 0.16 + 0.56 * c

const HACES = ([[47, 70, 0.55], [55, 30, 0.4], [62, 120, 1], [74, 55, 0.6], [80, 26, 0.4], [97, 105, 0.8], [108, 40, 0.45]] as number[][]).map(([deg, w, o]) => ({ a: ((deg! + w3(-2, 2)) * Math.PI) / 180, w: w!, o: o! }))
const RAYOS = HACES.map(({ a, w, o }) => {
  const [dx, dy] = [Math.cos(a), Math.sin(a)]
  const at = (t: number, k: number): P => { const f = (t - 110) / 890, ww = (5 + w * f ** 0.9) * k * (1 + 0.12 * Math.sin(f * 7 + a * 9)); return [LUNA.x + dx * t - dy * ww, LUNA.y + dy * t + dx * ww] }
  const ts = [110, 260, 450, 680, 1000]
  return `<path d="${lisa([...ts.map(t => at(t, w3(0.85, 1.1))), ...[...ts].reverse().map(t => at(t, -w3(0.85, 1.1)))])}" fill-opacity="${o}"/>`
}).join('')

const ESTRELLAS = Array.from({ length: 6 * 8 }, () => { const rr = u(0.5, 1.5); return { x: q(u(0, 1600)), y: q(u(0, 430)), r: rr.toFixed(1) } })
const enCaja = (e: { x: number; y: number }) => e.x > 760 && e.x < 1260 && e.y > 20 && e.y < 220
const circulos = (l: typeof ESTRELLAS) => `<path d="${l.map(e => `M${q1(e.x - +e.r)} ${e.y}a${e.r} ${e.r} 0 1 0 ${2 * +e.r} 0a${e.r} ${e.r} 0 1 0-${2 * +e.r} 0`).join('')}"/>`
const ESTRELLAS_SVG = `<g fill="#fff" fill-opacity=".6">${circulos(ESTRELLAS.filter(e => !enCaja(e)))}</g><g class="e" style="__F__">${circulos(ESTRELLAS.filter(enCaja))}</g>`

const fronda = (L: number, w: number, arco: number) => {
  const k = 10
  const izq: P[] = [], der: P[] = []
  for (let i = 0; i <= k; i++) {
    const t = i / k
    const nn = Math.hypot(2 * arco * t, -1)
    const [nx, ny] = [1 / nn, (2 * arco * t) / nn]
    const [cx, cy] = [arco * L * t * t, -L * t]
    const wv = w * Math.sin(Math.PI * Math.min(1, t * 1.04 + 0.02)) ** 0.7
    izq.push([cx - nx * wv * (i % 2 ? 0.5 : 1), cy - ny * wv * (i % 2 ? 0.5 : 1)])
    der.push([cx + nx * wv * (i % 2 ? 1 : 0.5), cy + ny * wv * (i % 2 ? 1 : 0.5)])
  }
  return orienta([...izq, ...der.reverse()], true)
}
const HOJAS_H = [fronda(100, 11, 0.35), fronda(110, 10, 0.55), fronda(90, 12, 0.2)]
const FRONDAS = HOJAS_H.map((p, i) => `<path id="h${i}" d="${poli(p)}"/>`).join('')
// `unido` junta las hojas en dos trazos: cada elemento dibujado cuesta raster en cada cuadro.
const helecho = (x: number, y: number, s: number, c1: string, c2: string, g = u, unido = true) => {
  const m = Math.floor(g(6, 9))
  const capas = ['', '']
  const hojas = Array.from({ length: m }, (_, i) => {
    const a = -78 + (156 * i) / (m - 1) + g(-6, 6) + w3(-10, 10)
    const sc = s * g(0.7, 1.15) * (1.15 - 0.35 * Math.cos((a * Math.PI) / 180))
    const [sx, sy, rad] = [(a < 0 ? -1 : 1) * sc, s * g(0.8, 1.1), (q(a) * Math.PI) / 180]
    if (unido) capas[i % 2] += poli(orienta(HOJAS_H[i % 3]!.map(([px, py]): P => [q(x) + px * sx * Math.cos(rad) - py * sy * Math.sin(rad), q(y) + px * sx * Math.sin(rad) + py * sy * Math.cos(rad)]), true))
    return `<use href="#h${i % 3}"${i % 2 ? ` fill="${c2}"` : ''} transform="translate(${q(x)} ${q(y)}) rotate(${q(a)}) scale(${sx.toFixed(2)} ${sy.toFixed(2)})"/>`
  }).join('')
  return `<ellipse cx="${q(x)}" cy="${q(y + 3)}" rx="${q(70 * s)}" ry="${q(13 * s)}" fill="url(#cs)"/>` + (unido ? `<path d="${capas[0]}" fill="${c1}"/><path d="${capas[1]}" fill="${c2}"/>` : `<g fill="${c1}">${hojas}</g>`)
}
const HELECHOS = [[90, 905, 0.9], [225, 884, 0.75], [345, 926, 0.7], [1215, 926, 0.8], [1250, 874, 0.65], [1490, 972, 0.95], [1580, 930, 0.8]]
  .map(([x, y, s], i) => helecho(x!, y!, s!, '#0d1c12', i % 2 ? '#183223' : '#142a1b'))
  .join('')

for (let i = 0; i < 528; i++) r() // conserva la secuencia de azar(101) que consumía el arbusto anterior
const ARB_B = G1.y(330)
const ARBUSTO = copaHojas(([[-120, 4, 30], [-84, -16, 40], [-34, -38, 50], [20, -50, 48], [70, -30, 44], [112, -8, 34], [148, 8, 24], [-6, -6, 46], [46, 2, 40], [-150, 12, 20], [-60, 6, 38]] as number[][]).map(([dx, dy, k]) => ({ x: 330 + dx! + v(-6, 6), y: ARB_B + dy! + v(-4, 4), s: k! })), 2, [330, ARB_B + 20], '#0b150f', 3, 4)
const ARB_PIE = ([[196, 0.5], [262, 0.62], [344, 0.55], [420, 0.6], [470, 0.42]] as number[][]).map(([x, k]) => helecho(x!, G1.y(x!) + 4, k!, '#0d1a12', '#1a2e21', v, false)).join('') + [176, 228, 300, 382, 446, 486].map(x => `<use href="#gr" transform="translate(${x} ${q(G1.y(x) + 6)}) scale(${f2(v(0.7, 1.2) * (r2() < 0.5 ? -1 : 1))} ${f2(v(0.8, 1.3))})"/>`).join('')
const libre = (x: number, y: number) => !(x > 400 && x < 1200 && y > 850) && !(x < 340 && y > 800) && !enSendero(x, y, 30) && !(x > 1440 && y > 840)
const SUELO = (() => {
  let g = ''
  for (let i = 0; g.split('<use').length < 14 && i < 200; i++) {
    const [x, y] = [v(20, 1580), v(758, 990)]
    const yy = Math.max(y, (y < 830 ? G1 : y < 900 ? G15 : G2).y(x) + 8)
    if (!libre(x, yy)) continue
    g += r2() < 0.7 ? `<use href="#lv${i % 2}" transform="translate(${q(x)} ${q(yy)}) scale(${f2((r2() < 0.5 ? -1 : 1) * v(0.7, 1.3))} ${f2(v(0.7, 1.2))})"/>` : `<use href="#mm${i % 2}" transform="translate(${q(x)} ${q(yy)}) scale(${f2(v(0.35, 0.7) * (r2() < 0.5 ? -1 : 1))} ${f2(v(0.3, 0.5))})"/>`
  }
  return g
})()
const HOJAS = [0, 1].map(k => {
  const d: Record<string, string> = {}
  for (let i = 0; i < 6; i++) {
    const c = ['#2a3b24', '#3b4428', '#22352a', '#4a4630'][Math.floor(r2() * 4)]!
    const [x, y, a] = [q(v(-34, 34)), q(v(-5, 5)), (q(v(0, 360)) * Math.PI) / 180]
    const p = (px: number, py: number) => `${q1(x + 0.42 * (px * Math.cos(a) - py * Math.sin(a)))} ${q1(y + 0.2 * (px * Math.sin(a) + py * Math.cos(a)))}`
    d[c] = (d[c] ?? '') + `M${x} ${y}Q${p(-6, -12)} ${p(0, -26)}Q${p(6, -12)} ${x} ${y}Z`
  }
  return `<g id="lv${k}">${Object.entries(d).map(([c, z]) => `<path d="${z}" fill="${c}"/>`).join('')}</g>`
}).join('')
const CHARCOS = HACES.filter(h => h.o > 0.6).map(({ a, w }) => {
  let t = 300
  while (LUNA.y + Math.sin(a) * t < G1.y(LUNA.x + Math.cos(a) * t) + 12) t += 4
  const [x, y] = [LUNA.x + Math.cos(a) * t, G1.y(LUNA.x + Math.cos(a) * t) + 16]
  return Array.from({ length: 3 }, (_, i) => {
    const [cx, cy, rx] = [x + Math.cos(a) * i * w * 0.5 + w3(-12, 12), y + i * w * 0.07, w * (1.1 - i * 0.25) * w3(0.8, 1.1)]
    return `<path d="${lisa(Array.from({ length: 9 }, (_, j) => { const b = (j / 9) * 6.283, f = w3(0.75, 1.15); return [cx + Math.cos(b) * rx * f, cy + Math.sin(b) * rx * 0.17 * f] as P }))}"/>`
  }).join('')
}).join('')
const MONTE = `<path id="gr" d="M0 0Q-4-12-10-20Q-2-11 0 0Q0-14 1-26Q4-12 3 0Q7-12 13-18Q7-8 6 0Z" fill="#1f3d25"/><g id="mm0"><path d="M-60 3Q-56-4-48-6Q-44-12-34-9Q-28-15-18-11Q-10-17 0-12Q8-16 16-11Q26-14 32-8Q42-8 46-3Q56-2 60 3Q0 8-60 3Z" fill="#16301b"/><path d="M-44-5Q-30-12-14-10Q0-14 14-9Q28-9 40-3Q10-8-44-5Z" fill="#2f5a2f" opacity=".6"/></g><g id="mm1"><path d="M-36 3Q-32-4-24-6Q-18-12-8-9Q0-14 8-8Q18-11 24-5Q32-4 36 3Q0 7-36 3Z" fill="#16301b"/><path d="M-24-4Q-10-10 4-8Q16-8 26-3Q4-6-24-4Z" fill="#2f5a2f" opacity=".6"/></g>`
const MONTES = ([[560, 988, 0.8], [640, 994, 0.55], [1110, 960, 0.7], [1195, 968, 0.5], [430, 838, 0.6], [1450, 966, 1], [1545, 982, 0.8], [250, 950, 0.8], [190, 985, 0.6]] as number[][]).map(([x, y, k], i) => `<use href="#mm${i % 2}" transform="translate(${x} ${y}) scale(${((i % 3 ? 1 : -1) * k!).toFixed(2)} ${(k! * 0.8).toFixed(2)})"/>`).join('')

const PLANT = [
  [[-0.5, 0], [-0.56, -0.4], [-0.34, -0.86], [0.04, -1], [0.38, -0.82], [0.56, -0.34], [0.5, 0], [0.1, 0.05], [-0.25, 0.05]],
  [[-0.5, 0], [-0.55, -0.25], [-0.3, -0.6], [0.1, -0.7], [0.45, -0.55], [0.56, -0.2], [0.5, 0], [0.1, 0.05], [-0.25, 0.05]],
  [[-0.45, 0], [-0.5, -0.5], [-0.1, -1], [0.2, -0.9], [0.5, -0.4], [0.55, 0], [0.1, 0.06]],
] as P[][]
function piedra(x: number, y: number, w: number, h: number, musgo: number) {
  const pl = PLANT[ent(0, 2)]!
  const pts = pl.map(([a, b]) => [x + a * w * u(0.92, 1.08), y + b * h * u(0.9, 1.1)] as P)
  const arriba = pl.filter(p => p[1] < -0.3)
  const cap = [...arriba.map(([a, b]) => [x + a * w * 1.02, y + b * h * 1.02] as P), ...[...arriba].reverse().map(([a, b]) => [x + a * w * 0.9, y + (b * 0.5 + u(-0.08, 0.1)) * h] as P)]
  const k = lado(x)
  const sombra = lisa([[x + 0.2 * w, y - 0.4 * h], [x + 0.5 * w, y - 0.3 * h], [x + 0.5 * w, y], [x + 0.1 * w, y + 0.05 * h], [x + 0.1 * w, y - 0.2 * h]])
  return `<ellipse cx="${q(x)}" cy="${q(y + 1)}" rx="${q(w * 0.85)}" ry="${q(h * 0.22 + 3)}" fill="url(#cs)"/>` + rim(lisa(pts), 3 * k, 4, '#4f625a', '#28332f') + `<path d="${sombra}" fill="#000" opacity=".2"/>` + (musgo ? rim(lisa(cap), 2 * k, 3, '#4d7a42', '#2a4a2a') : '')
}
const PIEDRAS = ([[610, 968, 96, 52, 1], [690, 978, 44, 24, 0], [548, 982, 30, 16, 0], [1125, 946, 66, 38, 1], [1175, 958, 32, 18, 0], [420, 826, 58, 30, 1], [458, 836, 24, 12, 0], [1475, 942, 76, 42, 1]] as number[][]).map(([x, y, w, h, m]) => piedra(x!, y!, w!, h!, m!)).join('')
const BORDE = (() => {
  let g = ''
  for (const y of [786, 812, 840, 872, 906, 944, 986]) {
    const sd = sendero(y)
    for (const sg of [-1, 1]) {
      const x = sd.x + sg * (sd.h + u(2, 16))
      const k = 0.4 + (y - 750) / 300
      g += `<use href="#gr" transform="translate(${q(x)} ${q(y + 4)}) scale(${(k * u(0.8, 1.2) * (r() < 0.5 ? -1 : 1)).toFixed(2)} ${k.toFixed(2)})"/>`
      if (r() < 0.35) g += piedra(x + sg * u(6, 18), y + 6, 10 + k * 22, 6 + k * 12, 0)
    }
  }
  return g
})()

function tronco(x: number, base: number, w: number, sg: number) {
  const top = -40
  const fr = (y: number) => (base - y) / (base - top)
  const ax = (y: number) => x + -sg * 42 * fr(y) ** 1.5 + sg * 7 * Math.sin((base - y) / 150)
  const hw = (y: number) => (w / 2) * (1.15 - 0.5 * fr(y)) + w * 0.45 * clamp((y - (base - 150)) / 150) ** 2
  const ys = [90, 175, 265, 360, 460, 560, 660, 760, 860].map(d => base - d).concat(top)
  const nudo = () => u(0.9, 1.12) * (r() < 0.22 ? 1.25 : 1)
  const [rl, rr] = sg > 0 ? [1, 1.5] : [1.5, 1]
  const izq: P[] = [[x - w * u(1.8, 2.4) * rl, base + 8], [x - w * u(1.3, 1.6), base - 18], [x - w * u(1, 1.3) * rl, base + 32], [x - w * u(0.7, 0.85), base - 50], ...ys.map(y => [ax(y) - hw(y) * nudo(), y] as P)]
  const der: P[] = [...ys.map(y => [ax(y) + hw(y) * nudo(), y] as P).reverse(), [x + w * u(0.7, 0.85), base - 50], [x + w * u(1, 1.3) * rr, base + 32], [x + w * u(1.3, 1.6), base - 18], [x + w * u(1.8, 2.4) * rr, base + 8], [x, base + 34]]
  const dir = LUNA.x > x ? 1 : -1
  const surco = (f0: number, y0: number, y1: number, g: number): P[] => {
    const ys = Array.from({ length: 7 }, (_, j) => y0 + ((y1 - y0) * j) / 6)
    const f = ys.map(() => f0 + w3(-0.05, 0.05))
    const ancho = (j: number) => g * Math.sin((Math.PI * (j + 0.3)) / 6.6) ** 0.6
    return [...ys.map((y, j) => [ax(y) + f[j]! * hw(y) - ancho(j), y] as P), ...[...ys].reverse().map((y, j) => [ax(y) + f[6 - j]! * hw(y) + ancho(6 - j) * w3(0.6, 1.2), y] as P)]
  }
  const lineas = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const f = -0.85 + (1.7 * i) / 6 + w3(-0.08, 0.08)
    const [y0, y1] = [base - 60 - u(0, 40), base - u(250, 780)]
    u(-30, 30) // conserva la secuencia de azar(101)
    return { luz: f * dir > 0, d: lisa(surco(f, y0, y1, w3(1.6, 3.2))) + (r3() < 0.6 ? lisa(surco(f + w3(-0.12, 0.12), y1 + w3(20, 60), y1 - w3(90, 200), w3(1.2, 2.4))) : '') }
  })
  const flanco = (a: number, b: number) => lisa([...ys.map(y => [ax(y) + dir * hw(y) * a, y] as P), ...[...ys].reverse().map(y => [ax(y) + dir * hw(y) * b, y] as P)])
  const rama = (oy: number, ex: number, ey: number, w0: number) => {
    const ox = ax(oy)
    const [dx, dy] = [ex - ox, ey - oy], n = Math.hypot(dx, dy), [nx, ny] = [-dy / n, dx / n], k = u(-0.08, 0.08) * n
    const arco = (k + n * w3(0.06, 0.1) * (ny < 0 ? 1 : -1))
    const at = (t: number, s: number): P => { const b = arco * 4 * t * (1 - t) + n * 0.03 * Math.sin(t * 9), ww = w0 * (1 - 0.82 * t) * s; return [ox + dx * t + nx * (b + ww), oy + dy * t + ny * (b + ww)] }
    const ts = [0, 0.22, 0.45, 0.7, 0.9, 1]
    return lisa(orienta([at(-0.04, 1.3), ...ts.map(t => at(t, 1)), ...[...ts].reverse().map(t => at(t, -1)), at(-0.04, -1.3)], true))
  }
  const puntas: P[] = [[x + sg * u(190, 240), 70], [x + sg * u(110, 150), 330]]
  return {
    d: lisa(orienta([...izq, ...der], true)) + rama(base - 600, puntas[0]![0], puntas[0]![1], 15) + rama(base - 380, puntas[1]![0], puntas[1]![1], 11),
    luz: lineas.filter(l => l.luz).map(l => l.d).join(''),
    flanco: flanco(0.35, 1) + flanco(0.68, 1),
    osc: lineas.filter(l => !l.luz).map(l => l.d).join(''),
    puntas,
    musgo: ([[-0.3, -4, 0.9], [0.5, 4, 0.7]] as number[][]).map(([a, b, k]) => `<use href="#mm0" transform="translate(${q(x + a! * w)} ${q(base + b!)}) scale(${((w / 80) * k!).toFixed(2)})"/>`).join(''),
  }
}
const cumbre = (cx: number, cy: number, W: number, H: number, n = 8): Mata[] =>
  Array.from({ length: n }, () => { const rx = u(0.14, 0.26) * W; const [x, y] = [cx + u(-0.5, 0.5) * W, cy + u(-0.5, 0.5) * H]; masa(x, y, rx, rx * u(0.6, 0.85), 12); return { x, y, s: rx } })
    .flatMap(m => [m, { x: m.x + v(-0.8, 0.8) * m.s, y: m.y + v(-0.6, 0.4) * m.s, s: m.s * v(0.5, 0.75) }])
const TR_I = tronco(110, 935, 76, 1)
const TR_D = tronco(1520, 940, 68, -1)
const FX = `<g id="fx">${helecho(0, 0, 1, '#0d1a12', '#183223', v)}</g>`
const TRONCO_CAIDO = (() => {
  const [ax0, ay0, ax1, ay1] = [1392, 873, 1590, 893]
  const eje = (t: number, k: number): P => { const r0 = 21 - 3 * t; return [ax0 + (ax1 - ax0) * t + k * r0 * 0.1, ay0 + (ay1 - ay0) * t + k * r0 * (1 + (Math.abs(k) < 1.1 ? w3(-0.05, 0.05) : 0))] }
  const ts = [0, 0.15, 0.32, 0.5, 0.68, 0.85, 1]
  const cuerpo = lisa([...ts.map(t => eje(t, -1)), eje(1.03, 0), ...[...ts].reverse().map(t => eje(t, 1))])
  const luz = lisa([...ts.map(t => eje(t, -0.98)), ...[...ts].reverse().map(t => eje(t, w3(-0.6, -0.45)))])
  const grietas = Array.from({ length: 5 }, (_, i) => { const t0 = 0.08 + i * 0.17 + w3(0, 0.05), k = w3(-0.3, 0.5), l = w3(0.08, 0.16); return lisa([eje(t0, k), eje(t0 + l / 2, k - 0.06), eje(t0 + l, k), eje(t0 + l / 2, k + 0.05)]) }).join('')
  const testa = lisa(Array.from({ length: 12 }, (_, i) => { const b = (i / 12) * 6.283, f = Math.cos(b) < -0.3 ? w3(0.85, 1.25) : w3(0.95, 1.05); return [ax0 + Math.cos(b) * 9 * f, ay0 + Math.sin(b) * 21 * f] as P }))
  const astillas = poli([[ax0 - 4, ay0 - 14], [ax0 - 22, ay0 - 9], [ax0 - 3, ay0 - 6], [ax0 - 6, ay0 + 2], [ax0 - 17, ay0 + 6], [ax0 - 4, ay0 + 9]])
  return `<ellipse cx="1490" cy="${ay1 + 16}" rx="135" ry="16" fill="url(#cs)"/><path d="${cuerpo}" fill="#191d16"/><path d="${luz}" fill="#3b4433" fill-opacity=".75"/><path d="${grietas}" fill="#0c0f0a"/><path d="${astillas}" fill="#2b2b20"/><path d="${testa}" fill="#46432f"/><path d="${lisa([[ax0 - 2, ay0 - 10], [ax0 + 3, ay0 - 3], [ax0 + 1, ay0 + 6], [ax0 - 3, ay0 + 9], [ax0 - 4, ay0]])}" fill="#2b291e"/><path d="${lisa([[1458, 868], [1446, 846], [1449, 842], [1456, 850], [1466, 866]])}" fill="#191d16"/><use href="#mm1" transform="translate(1475 870) scale(.9 .5) rotate(6)"/><use href="#mm0" transform="translate(1418 862) scale(.32 .3) rotate(4)"/>`
})()
const fx = (l: number[][]) => l.map(([x, y, k]) => `<use href="#fx" transform="translate(${x} ${y}) scale(${f2(k! * (x! % 2 ? -1 : 1))} ${f2(k!)})"/>`).join('')
const SOTO_A = fx([[440, 784, 0.75], [1345, 760, 0.65]])
const SOTO_B0 = fx([[1188, 774, 0.7]])
const SOTO_B = fx([[25, 792, 0.9], [1585, 800, 0.85], [1430, 862, 0.8]]) + TRONCO_CAIDO
const NEAR = (() => {
  const hoja = (t: typeof TR_I) => { const [a, b] = t.puntas as [P, P]; const ca = cumbre(a[0], a[1] - 10, 230, 120), cb = cumbre(b[0], b[1] - 16, 210, 100, 5); return copaHojas(ca, 0, a, '#0a120c', 4, 4) + copaHojas(cb, 0, b, '#0a120c', 3) }
  const tr = (t: typeof TR_I, k: number) => `<path d="${t.d}" fill="#0b120e"/><path d="${t.flanco}" fill="#26402f" fill-opacity=".45"/><path d="${t.osc}" fill="#040705" fill-opacity=".8"/><path d="${t.luz}" fill="#3a5a44" fill-opacity=".55"/>` + t.musgo
  const som = (x: number, y: number, w: number) => `<ellipse cx="${x}" cy="${y}" rx="${w * 1.2}" ry="34" fill="url(#cs)"/>`
  DEFS.push(`<g id="nI">${hoja(TR_I)}${tr(TR_I, -1)}</g><g id="nD">${hoja(TR_D)}${tr(TR_D, 1)}</g>`)
  return som(110, 950, 200) + som(1520, 952, 190) + '<use href="#nI"/><use href="#nD"/>'
})()

const LUCES = (n: number, lados: number) => Array.from({ length: n }, (_, i) => {
  const y = u(470, 900)
  return { x: q(i < lados ? (r() < 0.5 ? u(30, 420) : u(1180, 1580)) : u(30, 1570)), y: q(y), k: Math.min(2, Math.floor(((y - 470) / 431) * 3)), dx: q(u(-70, 70)), dy: q(u(-50, 40)), D: +u(7, 14).toFixed(1), Db: +u(2.5, 6).toFixed(1), e: +u(0, 20).toFixed(1) }
})
const LUC = LUCES(34, 22)
const LUC_EXTRA = LUCES(6, 6)
const ENJAMBRE = Array.from({ length: 18 }, (_, i) => ({ a: q(u(30, 70)), rise: q(u(380, 500)), dx: q(u(-210, 210)), dy: q(u(60, 200)), d: +(i * 0.03).toFixed(2), k: +u(0.9, 1.5).toFixed(2) }))

const K_NIEBLA = 2
const NREG = 5
const K_LUZ = 2.4
const K_COPA = 2

const ESQUINA = esquina('ind', 180)

const ROCA_IND = (() => {
  const roca = lisa([[10, 176], [0, 148], [8, 112], [24, 78], [46, 44], [80, 18], [118, 8], [150, 22], [186, 30], [226, 46], [262, 80], [284, 126], [290, 176], [200, 180], [120, 181], [56, 179]])
  const borde: P[] = ([[300, 76], [282, 78], [266, 70], [250, 62], [236, 70], [220, 52], [204, 58], [188, 36], [170, 46], [152, 30], [134, 40], [116, 20], [98, 40], [78, 30], [58, 58], [40, 52], [26, 84]] as P[]).map(([x, y]) => [x, y + 16 * Math.sin((Math.PI * x) / 300)] as P)
  const musgoTapa = lisa([[-10, -10], [300, -10], ...borde, [-10, 92]])
  const grumo = (x: number, y: number, rx: number, ry: number) => lisa(Array.from({ length: 8 }, (_, i) => { const b = (i / 8) * 6.283, f = w3(0.7, 1.15); return [x + Math.cos(b) * rx * f, y + Math.sin(b) * ry * f] as P }))
  const grumos = borde.slice(1, -1).map(([x, y]) => grumo(x + w3(-6, 6), y - w3(8, 16), w3(8, 14), w3(3, 5))).join('') + Array.from({ length: 7 }, () => grumo(w3(30, 270), w3(8, 30), w3(8, 16), w3(3, 6))).join('')
  const faceta = lisa([[262, 80], [284, 126], [290, 176], [258, 178], [268, 124]])
  const cara = lisa([[34, 96], [36, 95], [230, 78], [232, 79], [270, 124], [262, 168], [261, 168], [31, 168], [30, 167], [22, 128]])
  const labio = lisa([[34, 96], [232, 78], [270, 124], [264, 128], [228, 86], [36, 103], [27, 128], [22, 128]])
  const grietas = 'M266 96L254 112L260 126M40 150L66 144L84 152L112 146M196 156L222 150L248 158'
  const manchas = Array.from({ length: 18 }, (_, i) => `<ellipse cx="${q(w3(14, 280))}" cy="${q(w3(100, 168))}" rx="${w3(1, 3.2).toFixed(1)}" ry="${w3(0.7, 1.8).toFixed(1)}" fill="${i % 3 ? '#1d2824' : '#8da197'}" opacity="${i % 3 ? '.35' : '.22'}"/>`).join('')
  const brinza = Array.from({ length: 9 }, (_, i) => { const x = i < 5 ? 14 + i * 14 : 220 + (i - 5) * 18; return `M${x} 176Q${q(x + w3(-4, 4))} ${q(w3(158, 166))} ${q(x + w3(-6, 6))} ${q(w3(148, 162))}` }).join('')
  return `<ellipse cx="145" cy="177" rx="196" ry="18" fill="url(#cs)"/>
<path d="${roca}" fill="url(#roca)"/>
<clipPath id="rc"><path d="${roca}"/></clipPath><g clip-path="url(#rc)"><path d="${faceta}" fill="#0a100e" opacity=".3"/><path d="${musgoTapa}" fill="#2c522c"/><path d="${grumos}" fill="#3f6b3a" opacity=".32"/><path d="${cara}" fill="url(#cara)"/><path d="${labio}" fill="#0a100e" opacity=".35"/><path d="M31 167L261 167" stroke="#a3b6aa" stroke-opacity=".25" stroke-width="1.5"/>${manchas}<path d="${grietas}" fill="none" stroke="#080d0b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M0 172Q10 150 32 156Q48 150 58 166Q42 176 0 176Z" fill="#2b5a2d"/><path d="M232 172Q244 154 266 158Q286 154 290 172Z" fill="#2b5a2d"/></g>
<path d="${brinza}" fill="none" stroke="#224d26" stroke-width="2" stroke-linecap="round"/>
<ellipse cx="148" cy="128" rx="120" ry="36" fill="url(#bio)"/>`
})()

function piedraInd(s: Estado, cr: { c: boolean; l: boolean }) {
  const etq = etiquetas(s)
  const valor = (cx: number, v: number | null, previo: number | null, i: number, cruce: boolean) => {
    const par = (clase: string) => `<text x="${cx}" y="152" class="${clase}${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="${cx}" y="152" class="${clase} xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
    return `<g filter="url(#bl)" opacity=".85">${par('nv ng')}</g>${par('nv')}`
  }
  return `<g class="ind">${ROCA_IND}
<g transform="rotate(-3 148 128)"><text x="84" y="108" class="nl">${etq.contexto}</text><text x="214" y="108" class="nl">${etq.limite}</text>
${valor(84, s.contexto, s.contextoTxt, 0, cr.c)}${valor(214, s.limite, s.limiteTxt, 1, cr.l)}</g>
</g>`
}

// Farol de campamento en el claro, con la base en el origen.
const FAROL = `<ellipse rx="11" ry="2" fill="#050a07" fill-opacity=".6"/><path d="M-5.6-4H5.6V0H-5.6ZM-4.6-18H4.6L3-21.6H-3ZM-4.4-18h1.1v14h-1.1ZM3.3-18h1.1v14h-1.1Z" fill="#0a120d"/><path d="M-4-21Q-4-28.5 0-28.5T4-21" fill="none" stroke="#0a120d" stroke-width="1.1"/><path d="M-3.3-18H3.3V-4H-3.3Z" fill="#39503f" fill-opacity=".7"/>`
const CAM: P = [301, 652]
const CAMARA = '<path d="M-18-5.2Q0-3.7 17.8-5.2v2.2Q0-1.5-18-3Z" fill="#141a12"/><path d="M6.7-4.3Q12.5-4.7 17.8-5.2v2.2Q12.5-2.5 6.7-2.2Z" fill="#33402c" fill-opacity=".6"/><rect x="-7.6" y="-7.4" width="12.6" height="18" rx="2.6" fill="#000" fill-opacity=".45"/><rect x="-6" y="-9" width="12" height="18" rx="2.6" fill="url(#tcg)"/><path d="M-6.6-9.6h13.2l-.6 2.2H-6Z" fill="#1b2117"/><rect x="-3.6" y="-6.6" width="7.2" height="2.2" rx=".6" fill="#0b0e0a"/><circle cy="-.8" r="2.7" fill="#070908"/><circle cx=".9" cy="-1.7" r=".8" fill="#a8c2b0" fill-opacity=".45"/><rect x="-4.2" y="4.8" width="8.4" height="2.4" rx="1.2" fill="#323c2e" fill-opacity=".8"/><circle cx="3.6" cy="2.2" r=".9" fill="#0d110c"/>'
const MURCIELAGO = `<path d="M0 -4C9-22 28-28 50-22C62-18 66-10 66-8C60-8 58-4 56 2C50-6 44-2 40 8C34 0 28 4 24 14C18 6 12 8 8 16Z"/>`

const CIERVO_DEFS = `<defs><path id="cv0" d="M-50-60C-60-64-66-78-64-92C-62-100-52-106-40-106C-20-104 10-100 30-102C44-104 56-102 60-94C64-84 62-70 54-62C40-56 10-55-10-56C-30-57-44-58-50-60Z"/><path id="cv1" d="M-30-100C-46-108-62-124-74-146C-76-150-78-153-80-154C-84-160-92-160-98-155C-104-150-112-142-117-137C-119-134-118-130-114-129C-108-128-100-130-94-132C-88-133-84-130-82-126C-76-116-68-96-64-82C-58-76-40-80-30-100ZM-79-150C-82-161-77-171-65-176C-61-168-65-155-73-146ZM-86-153C-91-163-89-173-82-179C-78-170-79-160-80-151Z"/><path id="cvf" d="M-9-4C-9 8-7 18-5 26C-4 34-3 38-3 42C-3 50-3 58-2 64C-2 67-4 70-6 73L-6 74L1 74C1 70 2 67 2 63C2 56 2 48 3 42C4 36 4 30 5 24C6 16 8 8 8-4Z"/><path id="cvt" d="M-12 0C-12 8-10 14-8 18C-4 26 2 34 5 42C6 46 5 52 4 58C3 63 2 67 1 70C0 72-2 74-5 75L-5 76L2 76C3 73 5 70 6 67C7 61 9 54 11 49C13 47 16 45 16 41C16 32 18 20 19 10C20 4 18-2 14-6Z"/></defs>`
const MARCHAS = [[0, 1.15, 0.3, 28], [1.9, 2.95, 0.36, 20]] as const
const paso = (fase: number) => {
  const k: string[] = []
  const pon = (t: number, a: number, sy = 1) => k.push(`${+((t / 3) * 100).toFixed(2)}%{transform:rotate(${+a.toFixed(1)}deg)${sy < 1 ? ` scale(1,${sy})` : ''}}`)
  for (const [a, b, T, A] of MARCHAS) {
    const ang = (t: number) => { const p = (((t - a) / T + fase) % 1 + 1) % 1; return p < 0.5 ? A * (1 - 4 * p) : -A + 4 * A * (p - 0.5) }
    pon(a, a ? 0 : ang(a))
    for (let n = 0; n < 60; n++) { const t = a + (n / 4 - fase) * T; if (t > a && t < b) pon(t, ang(t), n % 4 === 3 ? 0.86 : 1) }
    pon(b, ang(b))
    if (b < 2.9) pon(b + 0.15, 0)
  }
  return k.join('')
}
const CIERVO_CSS = `.dv{opacity:0;animation:dv 3s linear 1 both}@keyframes dv{0%{opacity:0;transform:translateX(0)}8%{opacity:1}38.33%{transform:translateX(-575px);animation-timing-function:ease-out}43.33%{transform:translateX(-611px)}63.33%{transform:translateX(-611px);animation-timing-function:ease-in}70%{transform:translateX(-655px)}80%{opacity:1}97%{opacity:0}98.33%{transform:translateX(-893px)}100%{opacity:0;transform:translateX(-893px)}}
.p0,.p1{animation:p0 3s linear 1 both}.p1{animation-name:p1}@keyframes p0{${paso(0)}}@keyframes p1{${paso(0.5)}}
.dn{animation:dn 3s ease-in-out 1 both}@keyframes dn{0%,38%{transform:rotate(-4deg)}46%{transform:rotate(12deg) scale(1,1)}52%,58%{transform:rotate(12deg) scale(.62,1)}62%{transform:rotate(10deg) scale(1,1)}67%,100%{transform:rotate(-5deg)}}
.dc{animation:dc 3s ease-in-out 1 both}@keyframes dc{0%,61%{transform:rotate(0)}67%,100%{transform:rotate(-72deg)}}.dp{opacity:0;animation:dp 3s linear 1 both}@keyframes dp{0%,61%{opacity:0}66%,100%{opacity:1}}`
const ciervo = (d: string) => {
  const g = (x: number, y: number, cl: string, c: string) => `<g transform="translate(${x} ${y})"><g class="${cl}" style="${d}">${c}</g></g>`
  const cuerpo = (lejos: string, cerca: string, flag: string) =>
    g(-39, -73, 'p1', `<use href="#cvf"${lejos}/>`) + g(45, -76, 'p0', `<use href="#cvt"${lejos}/>`) +
    g(58, -96, 'dc', `<path d="M-1-2C5-3 9 3 9 11C6 11 3 6-1 4Z"${cerca}/>${flag}`) +
    `<use href="#cv0"${cerca}/>` + g(-50, -94, 'dn', `<use href="#cv1" transform="translate(50 94)"${cerca}/>`) +
    g(-44, -74, 'p0', `<use href="#cvf"${cerca}/>`) + g(40, -76, 'p1', `<use href="#cvt"${cerca}/>`)
  return `<g transform="translate(1505 800) scale(.36)">${CIERVO_DEFS}<g class="dv" style="${d}"><ellipse cx="2" cy="2" rx="90" ry="9" fill="url(#cs)"/>` +
    `<g fill="#b4d4c0" fill-opacity=".38" transform="translate(-2 -1.3)">${cuerpo('', '', '')}</g>` +
    cuerpo(' fill="#050b08"', ' fill="#0b1511"', `<path class="dp" style="${d}" d="M0-1C4-1 6 3 6 8C4 7 2 5 0 3Z" fill="#d5e2d8" fill-opacity=".85"/>`) + '</g></g>'
}

const NIEBLA_CSS = `.nb{animation:nb 3s linear 1 both}@keyframes nb{0%{opacity:1;transform:translateY(0);animation-timing-function:cubic-bezier(.4,0,.6,1)}58%{opacity:.12;transform:translateY(-110px);animation-timing-function:linear}64%{opacity:0;transform:translateY(-120px)}64.1%{opacity:0;transform:translateY(0);animation-timing-function:ease-in-out}100%{opacity:1;transform:translateY(0)}}`

const U = 3.2
const UA = 2.3
const REPOSO: P = [1330, 788]
const CAZA_A: P = [1262, 786]
const CAZA_B: P = [1372, 784]
const D_TAREA = 12
const PUNTOS: [number, number, number, number][] = [[0, ...REPOSO, -1], [0.04, ...REPOSO, -1], [0.14, ...CAZA_A, -1], [0.3, ...CAZA_A, 1], [0.5, ...CAZA_B, 1], [0.64, ...CAZA_B, -1], [0.72, ...REPOSO, -1], [1, ...REPOSO, -1]]
const TAREA = recorrido('kt', PUNTOS, D_TAREA)
const BOCA = -4.9
// [fase, 0 = punto del bosque | 1 = dentro del frasco (celdas), x, y]
type Vuelo = [number, 0 | 1, number, number][]
const VUELOS: Vuelo[] = [
  [[0.06, 0, 1196, 702], [0.12, 0, 1222, 688], [0.17, 0, 1244, 706], [0.22, 1, 0, BOCA], [0.24, 1, -0.7, -1.5], [0.79, 1, -0.7, -1.5], [0.805, 1, -0.2, BOCA], [0.86, 0, 1306, 712], [0.93, 0, 1284, 652]],
  [[0.4, 0, 1432, 664], [0.46, 0, 1412, 690], [0.52, 0, 1392, 702], [0.57, 1, 0, BOCA], [0.59, 1, 0.75, -3], [0.82, 1, 0.75, -3], [0.835, 1, 0.3, BOCA], [0.89, 0, 1356, 700], [0.96, 0, 1386, 640]],
]
const relVuelo = (v: Vuelo, t: number): P => {
  const tc = Math.min(v[v.length - 1]![0], Math.max(v[0]![0], t))
  const k = Math.max(1, v.findIndex(p => p[0] >= tc))
  const [a, b] = [v[k - 1]!, v[k]!]
  const w = (tc - a[0]) / (b[0] - a[0])
  const mix = (pa: number, pb: number) => pa + (pb - pa) * w
  const l = TAREA.lugar(tc)
  if (a[1] && b[1]) return [U * mix(a[2], b[2]), U * (mix(a[3], b[3]) - 10)]
  const mundo = (p: Vuelo[number]): P => (p[1] ? ((m: P) => [m[0] + U * p[2], m[1] + U * (p[3] - 10)])(TAREA.lugar(p[0])) : [p[2], p[3]])
  const [ma, mb] = [mundo(a), mundo(b)]
  return [mix(ma[0], mb[0]) - l[0], mix(ma[1], mb[1]) - l[1]]
}
const opVuelo = (v: Vuelo, t: number) => {
  const [ini, fin] = [v[0]![0], v[v.length - 1]![0]]
  return t <= ini || t >= fin ? 0 : Math.min(1, (t - ini) / 0.02, (fin - t) / 0.04)
}
const CSS_VUELOS = VUELOS.map((v, i) => {
  const [ini, fin] = [v[0]![0], v[v.length - 1]![0]]
  const conOp = [0, ini, ini + 0.02, fin - 0.04, fin, 1]
  const ts = [...new Set([...conOp, ...v.map(p => p[0]), ...PUNTOS.map(p => p[0])])].filter(t => t === 0 || t === 1 || (t >= ini && t <= fin)).sort((a, b) => a - b)
  const kf = ts.map(t => { const [x, y] = relVuelo(v, t); return `${+(t * 100).toFixed(2)}%{transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${conOp.includes(t) ? `;opacity:${opVuelo(v, t)}` : ''}}` }).join('')
  return `.kf${i}{animation:kf${i} ${D_TAREA}s linear infinite}@keyframes kf${i}{${kf}}`
}).join('')
const CSS_TAREA =
  TAREA.css + CSS_VUELOS +
  `.kjt{transform-origin:10.6px -4.5px;animation:kjt ${D_TAREA}s linear infinite}@keyframes kjt{0%,19%,25%,54%,60%,77%,86%,100%{transform:none}21%,23%,56%,58%,79%,84%{transform:rotate(40deg)}}`
const DEFS_FRASCO = `<g id="kj"><path d="M-1.9-4.5h3.8V0h-3.8z" fill="#cfeee2" fill-opacity=".14"/><path d="M-1.9-4.5h.5V0h-.5zm3.3 0h.5V0h-.5zM-1.4-.45h2.8V0h-2.8z" fill="#d6f2e6" fill-opacity=".5"/><path d="M-1.1-3.8h.4v2.6h-.4z" fill="#fff" fill-opacity=".45"/></g><g id="kjl"><path d="M-2.1-5.5h4.2v1h-4.2z" fill="#8c7a4e"/><path d="M-2.1-4.8h4.2v.3h-4.2z" fill="#4e4430"/></g>`
const FRASCO = '<use href="#kj" x="8.5"/><use href="#kjl" x="8.5"/>'
const ESTACIONES: P[] = [[1414, 781], [1454, 769], [1206, 777]]
const VOLTEADO = [false, false, true]
const SALIDA_X = 1690
// Ciclo del ayudante: abre el frasco y suelta su luciérnaga hacia el bosque, se acerca a otra que pasa y la atrapa.
const D_AYUDA = 8
const FAENA = recorrido('kh', [[0, 0, 0, -1], [0.14, 0, 0, -1], [0.16, 0, 0, 1], [0.38, 0, 0, 1], [0.4, 0, 0, -1], [0.46, 0, 0, -1], [0.54, -5, 0, -1], [0.71, -5, 0, -1], [0.72, -5, 0, 1], [0.74, -5, 0, 1], [0.82, 0, 0, 1], [0.84, 0, 0, -1], [1, 0, 0, -1]], D_AYUDA)
const kfa = (cls: string, cuerpo: string, fn = 'linear') => `.${cls}{animation:${cls} ${D_AYUDA}s ${fn} infinite}@keyframes ${cls}{${cuerpo}}`
const CSS_AYUDA =
  FAENA.css +
  kfa('khc', '0%,9%{transform:none}11%{transform:scale(1.05,.9)}13%{transform:translateY(-2px) scale(.97,1.05)}17%,61%{transform:none}64%{transform:translateY(-1.5px) scale(.97,1.04)}68%{transform:scale(1.05,.92)}71%,100%{transform:none}', 'ease-in-out') +
  '.khl{transform-origin:10.6px -4.5px}' + kfa('khl', '0%,11%{transform:none}13%,19%{transform:rotate(40deg)}21%,61%{transform:none}63%,68%{transform:rotate(40deg)}70%,100%{transform:none}') +
  kfa('khz', '0%,14%{opacity:1}15.5%,65.9%{opacity:0}66.5%,100%{opacity:1}') +
  kfa('khf', '0%,13.9%{opacity:0;transform:translate(0,-28px) scale(.74)}14%{opacity:1;transform:translate(0,-28px) scale(.74)}18%{transform:translate(6px,-46px) scale(.9)}23%{transform:translate(-5px,-64px) scale(1)}28%{transform:translate(10px,-82px)}33%{transform:translate(3px,-100px)}37%{opacity:1;transform:translate(14px,-114px)}41%{opacity:0;transform:translate(8px,-128px)}41.1%,47%{opacity:0;transform:translate(-46px,-92px)}50%{opacity:1;transform:translate(-42px,-86px)}54%{transform:translate(-30px,-70px)}58%{transform:translate(-36px,-54px)}62%{transform:translate(-18px,-42px)}66%{opacity:1;transform:translate(-5px,-29px) scale(.8)}67%,100%{opacity:0;transform:translate(-5px,-28px) scale(.74)}')

const CSS_COMPAS =
  `.cx{animation:cx 2.2s linear 1 both}@keyframes cx{0%{transform:translateX(0)}17%{transform:translateX(var(--a))}33%{transform:translateX(0)}50%{transform:translateX(calc(var(--a)*-1))}67%{transform:translateX(0)}83%{transform:translateX(var(--a))}100%{transform:translateX(0)}}` +
  `.cy{animation:cy 2.2s linear 1 both}@keyframes cy{0%{opacity:0;transform:translate(0,0);animation-timing-function:ease-out}8%{opacity:1}60%{opacity:1;transform:translate(0,calc(var(--r)*-1));animation-timing-function:ease-in}100%{opacity:0;transform:translate(var(--dx),calc(var(--r)*-1 - var(--dy)))}}` +
  `.ro{opacity:0;animation:ro 2.2s linear 1 both}@keyframes ro{0%{opacity:0}6%{opacity:1}58%{opacity:1}62%{opacity:0}67%{opacity:1}84%{opacity:1}92%{opacity:0}100%{opacity:0}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#4f5a43"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${polvo}`
    }
    return html
  }
  // Al cortar la tarea, las luciérnagas que llevaba se sueltan de vuelta al bosque.
  const suelta = () => {
    if (!s.tareaMs || !enCurso(s.tareaMs, ahoraMs, 1800)) return ''
    const f = faseAlParar(s, D_TAREA)
    const t = transcurrido(s.tareaMs, ahoraMs) / 1000
    return VUELOS.map((v, i) => {
      const op = opVuelo(v, f)
      if (op <= 0) return ''
      const [x, y] = relVuelo(v, f)
      reglas.push(`.kl${i}{animation:kl${i} 1.8s ease-out -${t.toFixed(2)}s 1 both}@keyframes kl${i}{from{opacity:${op};transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)}to{opacity:0;transform:translate(${(x - 20 + i * 44).toFixed(1)}px,${(y - 80).toFixed(1)}px)}}`)
      return `<g class="kl${i}" opacity="0"><use href="#lu0"/></g>`
    }).join('')
  }

  let principal: string
  const tarea = enTarea(s)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), REPOSO, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA, `.kt,.kto,.ktq,.ktm,.kjt,.kf0,.kf1{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g><use href="#kj" x="8.5"/><g class="kjt"><use href="#kjl" x="8.5"/></g>`
    const luces = VUELOS.map((_, i) => `<g class="kf${i}" opacity="0"><use href="#lu0"/></g>`).join('')
    principal = `<g transform="translate(${REPOSO[0]} ${REPOSO[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo) + luces)}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const desde = TAREA.lugar(faseAlParar(s, D_TAREA))
    principal = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira: desde[0] < REPOSO[0] ? 1 : -1 }) + FRASCO))}${suelta()}`, 'kv')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    const mira = -1
    const suelo = 'transform:translate(10.6px,10px)'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) {
      // Al sentarse deja el frasco a su lado (y lo recoge al despertar), rodeando el brazo.
      const pasos = ['transform:none', 'transform:translate(10.6px,2px)', suelo]
      const [a, b, c] = s.inactivo ? pasos : pasos.reverse()
      reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`), `.kjb{animation:kjb 900ms linear -${Math.round(transcurrido(s.inactivoMs, ahoraMs))}ms 1 both}@keyframes kjb{0%{${a}}45%{${b}}100%{${c}}}`)
    }
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}" x="${mira}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? GLOBO : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    const frasco = `<g class="kjb"${s.inactivo ? ` style="${suelo}"` : ''}>${FRASCO}</g>`
    principal = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${frasco}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}${suelta()}`)
  }

  const luz = '<use href="#lu0" transform="translate(8.4 -2.3) scale(.32)"/>'
  const ayudantes = ESTACIONES.map((est, i) => {
    const fuera: P = [SALIDA_X, est[1]]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, est, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? paseo(`kas${i}`, est, fuera, s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    if (p?.vivo) {
      reglas.push(p.css)
      return figura(sale ? fuera : est, `${escala(UA, sombra())}${evento(escala(UA, sprite({ anda: p.restante, mira: sale ? 1 : -1 }) + FRASCO + luz), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const fase = `style="animation-delay:${enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)}"`
    const cuerpo = `<g class="khq" ${fase}><use href="#k1"/></g><g class="khm" ${fase}><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g class="kho" ${fase} transform="translate(-1 0)"><use href="#ko"/></g><use href="#kj" x="8.5"/><g class="khz" ${fase}>${luz}</g><g class="khl" ${fase}><use href="#kjl" x="8.5"/></g>`
    return `<g transform="translate(${est[0]} ${est[1]})${VOLTEADO[i] ? 'scale(-1 1)' : ''}"><g class="kh" ${fase}>${escala(UA, sombra())}<g class="khc" ${fase}>${evento(escala(UA, cuerpo), true)}</g></g><g class="khf" ${fase} opacity="0"><use href="#lu0"/></g></g>`
  })
  const porProfundidad = ayudantes.map((h, i) => [ESTACIONES[i]![1], h] as const).sort((a, b) => a[0] - b[0]).map(([, h]) => h).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)

  return `${porProfundidad}${principal}`
}

export function bosque(s: Estado, ahoraMs: number): string {
  const reloj = relojFase(s, ahoraMs)
  const fase = (...a: Parameters<typeof reloj>) => reloj(...a).replace(/(\.\d*?)0+s/g, '$1s').replace(/\.s/g, 's')
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')

  const hayC = enCurso(s.contextoMs, ahoraMs)
  const hayL = enCurso(s.limiteMs, ahoraMs)
  const antesC = hayC ? s.contextoAntes : s.contexto
  const antesL = hayL ? s.limiteAntes : s.limite
  const w0 = s.trabajoAntes
  const w1 = s.trabajando ? 1 : 0
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const reglas: string[] = []
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + CSS_COMPAS)

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const mueveC = c !== cA
  const luz = (v: number | null) => (1 - unidad(v, 0)) ** 1.25
  const L = luz(s.limite)
  const LA = luz(antesL)
  const mueveL = L !== LA

  const niebla = NIEBLAS.map((f, i) => {
    const op = opNiebla[i]!(c)
    if (mueveC) reglas.push(pasoC(`xn${i}`, `opacity:${opNiebla[i]!(cA).toFixed(3)}`))
    return `<g class="${mueveC ? `xn${i}` : ''}" opacity="${op.toFixed(3)}">${f.d}</g>`
  })
  const deriva = (i: number, contenido: string) => `<g class="fd" style="--a:${NIEBLAS[i]!.a}px;${fase(NIEBLAS[i]!.D, K_NIEBLA, i * 17, 2)}">${contenido}</g>`
  const cb = (i: number) => (i === 0 ? niebla[0]! + niebla[1]! : i === 1 ? '' : i === 2 ? niebla[2]! : deriva(3, niebla[3]!))
  if (mueveC) reglas.push(pasoC('xr', `opacity:${opRayos(cA).toFixed(3)}`))

  const swaySt = (i: number) => fase(9 + (i % 4) * 2, K_COPA, i * 1.7, 2)
  const medio = MID.map((t, i) => t.replace(`{F${i}}`, swaySt(i))).join('')

  const NL = LUC.length
  const lz = unionItems(NL, L, LA, mueveL)
  if (lz.total > lz.desde) reglas.push(lz.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const brilla = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const unir = (a: string, b: string) => a.replace(/;/, `,${b.split(';')[0]!.split(':')[1]};`).replace(/$/, `,${b.split(';')[1]!.split(':')[1]}`)
  const bandada = (p: (typeof LUC)[number], puntos: string) =>
    puntos === '' ? '' : `<g class="lc" style="--dx:${p.dx}px;--dy:${p.dy}px;${unir(fase(p.D * 2, K_LUZ, p.e, 2), fase(p.Db * 2, K_LUZ, p.e))}">${puntos}</g>`
  const region = (f: (typeof LUC)[number]) => Math.min(NREG - 1, Math.floor(f.x / (1600 / NREG)))
  const luciernagas = Array.from({ length: NREG }, (_, k) =>
    bandada(
      LUC[k]!,
      LUC.slice(0, lz.total)
        .map((f, i) => {
          if (region(f) !== k) return ''
          const nodo = `<use href="#lu${f.k}" x="${f.x}" y="${f.y}"/>${brilla ? `<g class="xe" opacity="${w1}"><use href="#lh${f.k}" x="${f.x}" y="${f.y}"/></g>` : ''}`
          return i < lz.desde ? nodo : lz.sale ? `<g class="xfo" opacity="0">${nodo}</g>` : `<g class="xfi">${nodo}</g>`
        })
        .join(''),
    ),
  ).join('')
  const nEx = Math.round(LUC_EXTRA.length * L)
  const extra = (lado: number) => LUC_EXTRA.slice(0, nEx).filter(f => (f.x < 800 ? 0 : 1) === lado).map(f => `<use href="#lu${f.k}" x="${f.x}" y="${f.y}"/><use href="#lh${f.k}" x="${f.x}" y="${f.y}"/>`).join('')
  const extras = brilla && nEx > 0 ? `<g class="xe" opacity="${w1}">${bandada(LUC_EXTRA[0]!, extra(0))}${bandada(LUC_EXTRA[1]!, extra(1))}</g>` : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))

  const ret = `animation-delay:${retraso()}`
  const evento =
    ev === 'fugaz'
      ? `<g transform="translate(1390 335)"><g class="bx" style="${ret}"><g class="by" style="${ret}"><g class="br" style="${ret}"><g transform="scale(.6)">${['<g transform="translate(-2 -1.6)" fill="#a9cbb6" fill-opacity=".38">', '<g fill="#030706">'].map(g => g + `<g class="bw">${MURCIELAGO}</g><g transform="scale(-1 1)"><g class="bw">${MURCIELAGO}</g></g><path d="M0-13C2.5-13 4.5-9 5-3C5 5 2.5 11 0 13C-2.5 11-5 5-5-3C-4.5-9-2.5-13 0-13ZM-3.5-11L-5.5-19L-1-13.5ZM3.5-11L5.5-19L1-13.5Z"/></g>`).join('')}</g></g></g></g></g>`
      : ev === 'cometa'
        ? ENJAMBRE.map(f => `<g class="cx ${compas.en('cx', f.d)}" style="--a:${f.a}px"><g class="cy ${compas.en('cy', f.d)}" style="--r:${f.rise}px;--dx:${f.dx}px;--dy:${f.dy}px"><use href="#lu" transform="translate(1305 790) scale(${f.k})"/></g></g>`).join('')
        : ev === 'rayo'
          ? `<g class="ro ${compas.en('ro')}"><g transform="translate(70 26)"><circle cx="318" cy="704" r="24" fill="url(#rg2)"/><circle cx="346" cy="704" r="24" fill="url(#rg2)"/><path d="M308 706Q316 698 328 704Q318 711 308 706ZM336 704Q348 698 356 706Q346 711 336 704Z" fill="#ff3a28"/></g></g>`
          : ''

  // Tests: el piloto de la cámara trampa del tronco destella verde si pasan o rojo si fallan.
  const piloto = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (ev === 'aprueba') reglas.push('.tz{opacity:0;animation:tz 2.4s ease-in-out 1 both}@keyframes tz{0%{opacity:0}12%,22%{opacity:1}34%{opacity:0}46%,56%{opacity:1}76%,100%{opacity:0}}')
  if (ev === 'reprueba') reglas.push('.tz{opacity:0;animation:tz 2.6s ease-in-out 1 both}@keyframes tz{0%{opacity:0}6%{opacity:1}13%{opacity:.15}20%{opacity:1}27%{opacity:.15}34%{opacity:1}41%{opacity:.15}48%,66%{opacity:1}100%{opacity:0}}')
  const camara = `<g transform="translate(${CAM[0]} ${CAM[1]}) scale(1.2)">${CAMARA}${piloto ? `<g class="tz" style="${ret}"><circle cx="3.6" cy="2.2" r="26" fill="url(#tzg)"/><circle cx="3.6" cy="2.2" r="1.1" fill="${piloto}"/></g>` : ''}</g>`

  const farol = `<g transform="translate(1276 791)">${FAROL}${luzEspera(s, ahoraMs, reglas, 'translate(0-11)', 115, `<ellipse cy="10" rx="110" ry="13" fill="url(#leg)"/><path d="M-3.3-6h6.6v12h-6.6Z" fill="${AMBAR}"/><path d="M-1.4-3h2.8v7h-2.8Z" fill="#fff0cc"/>`)}</g>`

  const opRay = opRayos(c).toFixed(3)
  if (ev === 'envio') reglas.push(CIERVO_CSS)
  if (ev === 'compacta') reglas.push(NIEBLA_CSS)
  const venado = ev === 'envio' ? ciervo(ret) : ''
  const sube = (x: string) => (ev === 'compacta' && x ? `<g class="nb" style="${ret}">${x}</g>` : x)
  const velo = (espera: boolean, calma: boolean) => (espera ? 0.15 : calma ? 0.45 : 1)
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (veloAhora !== veloAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xw', `opacity:${veloAntes}`))
  const conVelo = (html: string) => (veloAhora === 1 && veloAntes === 1 ? html : `<g class="xw" opacity="${veloAhora}">${html}</g>`)
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + DEFS_FRASCO + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050a0b"/><stop offset=".55" stop-color="#0b1715"/><stop offset="1" stop-color="#16282a"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#d5ecd2" stop-opacity=".5"/><stop offset=".3" stop-color="#d5ecd2" stop-opacity=".2"/><stop offset=".65" stop-color="#d5ecd2" stop-opacity=".06"/><stop offset="1" stop-color="#d5ecd2" stop-opacity="0"/></radialGradient>
<radialGradient id="rg" gradientUnits="userSpaceOnUse" cx="${LUNA.x}" cy="${LUNA.y}" r="1000"><stop offset=".1" stop-color="#e4f4f6" stop-opacity="0"/><stop offset=".26" stop-color="#e4f4f6" stop-opacity=".6"/><stop offset=".5" stop-color="#e4f4f6" stop-opacity=".34"/><stop offset=".8" stop-color="#e4f4f6" stop-opacity=".08"/><stop offset="1" stop-color="#e4f4f6" stop-opacity="0"/></radialGradient>
<radialGradient id="gl"><stop offset="0" stop-color="#e6ff5e" stop-opacity=".9"/><stop offset=".3" stop-color="#bfe83a" stop-opacity=".3"/><stop offset="1" stop-color="#bfe83a" stop-opacity="0"/></radialGradient>
<linearGradient id="pl"><stop offset=".2" stop-color="#36593f"/><stop offset=".46" stop-color="#2a4733"/><stop offset=".62" stop-color="#1c3024"/><stop offset="1" stop-color="#16271d"/></linearGradient><linearGradient id="pr" x1="1" x2="0"><stop offset=".2" stop-color="#36593f"/><stop offset=".46" stop-color="#2a4733"/><stop offset=".62" stop-color="#1c3024"/><stop offset="1" stop-color="#16271d"/></linearGradient>
<radialGradient id="po"><stop offset="0" stop-color="#d8f0e0" stop-opacity=".42"/><stop offset=".55" stop-color="#d8f0e0" stop-opacity=".14"/><stop offset="1" stop-color="#d8f0e0" stop-opacity="0"/></radialGradient>
<linearGradient id="tcg"><stop offset="0" stop-color="#192015"/><stop offset=".6" stop-color="#303b27"/><stop offset="1" stop-color="#55664a"/></linearGradient>${piloto ? `<radialGradient id="tzg"><stop offset="0" stop-color="${piloto}" stop-opacity=".9"/><stop offset=".14" stop-color="${piloto}" stop-opacity=".35"/><stop offset=".45" stop-color="${piloto}" stop-opacity=".1"/><stop offset="1" stop-color="${piloto}" stop-opacity="0"/></radialGradient>` : ""}<radialGradient id="rg2"><stop offset="0" stop-color="#ff2a1a" stop-opacity=".45"/><stop offset="1" stop-color="#ff2a1a" stop-opacity="0"/></radialGradient>
<radialGradient id="bio"><stop offset="0" stop-color="#5fe58a" stop-opacity=".16"/><stop offset="1" stop-color="#5fe58a" stop-opacity="0"/></radialGradient>
<radialGradient id="cs"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset=".55" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><filter id="pb" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter><radialGradient id="cl"><stop offset="0" stop-color="#cfe8c4" stop-opacity=".16"/><stop offset="1" stop-color="#cfe8c4" stop-opacity="0"/></radialGradient>
<linearGradient id="pa" x1="0" y1="752" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#253222" stop-opacity="0"/><stop offset=".35" stop-color="#253222" stop-opacity=".8"/><stop offset="1" stop-color="#253222"/></linearGradient><linearGradient id="pa2" x1="0" y1="752" x2="0" y2="920" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#38472f" stop-opacity="0"/><stop offset="1" stop-color="#38472f" stop-opacity=".6"/></linearGradient><linearGradient id="cara" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6c7e74"/><stop offset="1" stop-color="#4c5c54"/></linearGradient>
<linearGradient id="roca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d7f75"/><stop offset=".5" stop-color="#4a5a53"/><stop offset="1" stop-color="#26312e"/></linearGradient>
<linearGradient id="g0" x1="0" y1="596" x2="0" y2="760" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a3d33"/><stop offset="1" stop-color="#101f19"/></linearGradient>
<linearGradient id="gnd" x1="0" y1="880" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0c170f"/><stop offset="1" stop-color="#060c08"/></linearGradient>
<radialGradient id="lunag" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#f6f9ea"/><stop offset=".65" stop-color="#e3ead4"/><stop offset="1" stop-color="#b8c4ad"/></radialGradient><filter id="suave" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.1"/></filter><filter id="terminador" x="-.3" y="-.3" width="1.6" height="1.6"><feGaussianBlur stdDeviation="1.6"/></filter><mask id="fase"><rect width="1600" height="1000" fill="#000"/><circle cx="${LUNA.x}" cy="${LUNA.y}" r="${LR}" fill="#fff"/><path transform="translate(${LUNA.x} ${LUNA.y})" d="${SOMBRA_LUNA}" fill="#000" filter="url(#terminador)"/></mask>
${GRAD_NIEBLA}<filter id="rb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12"/></filter><filter id="bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
${[0.75, 1.1, 1.5].map((k, i) => `<g id="lu${i}"><circle r="${q(24 * k)}" fill="url(#gl)"/><circle r="${(2.4 * k).toFixed(1)}" fill="#f6ffb0"/></g><circle id="lh${i}" r="${q(48 * k)}" fill="url(#gl)" opacity=".8"/>`).join('')}<g id="lu"><circle r="24" fill="url(#gl)"/><circle r="2.4" fill="#f6ffb0"/></g>
${FRONDAS}${FX}${MONTE}${MATAS}${HOJAS}${DEFS.join('')}
</defs><style>
${TONOS.flatMap((t, i) => t.map((c, j) => `.z${i * 3 + j}{fill:${c}}`)).join('')}
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.fd,.sw,.lc{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.fd{animation-name:fd}@keyframes fd{from{transform:translateX(calc(var(--a)*-1))}to{transform:translateX(var(--a))}}
.sw{animation-name:sw}@keyframes sw{from{transform:rotate(calc(var(--g)*-1))}to{transform:rotate(var(--g))}}
.lc{animation-name:lc,pp;animation-direction:alternate,normal}@keyframes lc{from{transform:translate(0,0)}to{transform:translate(var(--dx),var(--dy))}}
@keyframes pp{0%,100%{opacity:.5}35%,65%{opacity:1}}
.bx{animation:bx 2.6s ease-in-out 1 both}@keyframes bx{0%{opacity:0;transform:translateX(0)}8%{opacity:1}30%{transform:translateX(-170px)}62%{transform:translateX(-300px)}100%{opacity:1;transform:translateX(-520px)}}
.by{animation:by 2.6s ease-in-out 1 both}@keyframes by{0%{transform:translateY(0)}14%{transform:translateY(70px)}28%{transform:translateY(130px)}40%{transform:translateY(104px)}52%{transform:translateY(122px)}66%{transform:translateY(20px)}82%{transform:translateY(-180px)}100%{transform:translateY(-440px)}}
.br{animation:br 2.6s ease-in-out 1 both}@keyframes br{0%{transform:rotate(-20deg) scale(.6)}20%{transform:rotate(-8deg) scale(.9)}45%{transform:rotate(6deg) scale(1)}70%{transform:rotate(18deg) scale(.95)}100%{transform:rotate(28deg) scale(.8)}}
.bw{animation:bw .16s ease-in-out infinite alternate}@keyframes bw{from{transform:rotate(-30deg)}to{transform:rotate(24deg)}}
.nl{font:600 10.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.6px;fill:#7fc890;text-anchor:middle}.nv{font:700 36px Georgia,'Times New Roman',serif;text-anchor:middle;fill:#a6f2b6;stroke:#06140c;stroke-width:.8px;paint-order:stroke}.ng{fill:#4fdc7c;stroke:none}
${compas.css(CSS_COMPAS + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
${ESTRELLAS_SVG.replace('__F__', fase(7, 1, 0))}
<circle cx="${LUNA.x}" cy="${LUNA.y}" r="190" fill="url(#halo)"/><g transform="translate(${LUNA.x} ${LUNA.y})"><circle r="${LR}" fill="#132520"/><g opacity=".09">${DISCO}</g></g><g mask="url(#fase)"><g transform="translate(${LUNA.x} ${LUNA.y})">${DISCO}</g></g>
${LINEAS}
${FAR}
<path d="${G0.d}" fill="url(#g0)"/>
${sube(cb(0))}
${MID_EXTRA}${medio}<g id="arb">${ARBUSTO}</g><use href="#arb" transform="${matriz(-0.85, 0.85, 330, ARB_B, 1460, G1.y(1460) + 4)}"/>
<path d="${G1.d}" fill="#0f1d15"/>${ARB_PIE}
${sube(cb(2))}
<use href="#nD" transform="${matriz(-0.55, 0.85, 1520, 940, 300, 792)}"/><use href="#nI" transform="${matriz(-0.55, 0.85, 110, 935, 1405, 796)}"/>${camara}
<path d="${G15.d}" fill="#0c1912"/>
<path d="${G2.d}" fill="url(#gnd)"/>
<g filter="url(#pb)"><path d="${SENDERO.d}" fill="url(#pa)"/><path d="${SENDERO.centro}" fill="url(#pa2)"/></g><ellipse cx="1305" cy="790" rx="150" ry="30" fill="url(#cl)"/>${BORDE}
${MONTES}${SUELO}
${sube(cb(3))}
<g class="xr" opacity="${opRay}"><g filter="url(#rb)"><g fill="url(#rg)">${RAYOS}</g></g><g fill="url(#po)">${CHARCOS}</g></g>
${PIEDRAS}${HELECHOS}${SOTO_A}${clawd ? SOTO_B0 + clawd + venado : venado + SOTO_B0}${SOTO_B}${farol}${DOSEL}${NEAR}
${conVelo(luciernagas + extras)}
${evento}
${piedraInd(s, { c: fundeC, l: fundeL })}
</svg>`
}
