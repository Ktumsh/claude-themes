import { azar, ease, enCurso, esquina, etiquetas, eventoVigente, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, TRANS_MS, transcurrido, unidad, unionItems, enTarea, type Estado } from './comun.ts'
import { CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, DEFS_FIESTA, DEFS_SUENO, CSS_RESPIRA, CSS_SUENO, faseAlParar, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'

const { r, n } = azar(61)

type P = [number, number]
const R = Math.round
const xy = (p: P) => `${R(p[0])} ${R(p[1])}`
const sen = Math.sin

const XV = 900
const YV = 586
const K = 118
const BORDE = 13.7
const K_VIENTO = 2.6

const curva = (s: number) => 520 * s * (1 - s) ** 2
const campo = (u: number, s: number): P => [XV + s * K * u + curva(s), YV + 426 * s - 5 * u * s - 40 * s * s * (1 - s)]

const ZS = [16, 12.4, 9.8, 7.8, 6.3, 5.2, 4.4, 3.8, 3.3, 2.9, 2.56, 2.28, 2.05, 1.85, 1.68, 1.53, 1.4, 1.29, 1.19, 1.1, 1.02, 0.95, 0.88]

const HILERAS = Array.from({ length: 28 }, (_, i) => {
  const u = i - 13.5 + n(-0.12, 0.12)
  const fz = 0.96 + r() * 0.08
  const ss = ZS.map((z, k) => 1 / (k === 0 ? z : z * fz * (1 + (r() - 0.5) * 0.05)))
  const fuera = new Set<number>()
  const huecos = r() < 0.4 ? 0 : r() < 0.65 ? 1 : 2
  for (let g = 0; g < huecos; g++) {
    const k0 = 5 + Math.floor(r() * 14)
    const largo = 1 + Math.floor(r() * 2)
    for (let k = k0; k < k0 + largo; k++) fuera.add(k)
  }
  const tramos: [number, number][] = []
  let ini = -1
  for (let k = 0; k <= ZS.length; k++) {
    const dentro = k < ZS.length && !fuera.has(k)
    if (dentro && ini < 0) ini = k
    if (!dentro && ini >= 0) {
      if (k - 1 - ini >= 1) tramos.push([ini, k - 1])
      ini = -1
    }
  }
  return { u, f: n(0.84, 1.14), ss, ph: r() * 6.28, fr: 0.7 + r() * 0.9, tramos, esp: ss.map(() => [r(), r(), r()]) }
})

const BANDAS = [
  { y: 612, sp: 8 },
  { y: 622, sp: 10 },
  { y: 635, sp: 13 },
  { y: 652, sp: 16 },
  { y: 674, sp: 21 },
  { y: 702, sp: 27 },
  { y: 738, sp: 33 },
].map(b => ({ ...b, f: n(0.85, 1.12), a: n(2, 5), l: n(90, 170), ph: r() * 6.28, hueco: r() < 0.45 ? n(1180, 1560) : -1 }))

const ancho = (h: (typeof HILERAS)[number], k: number) => h.f * (1 + 0.13 * sen(h.ph + h.fr / h.ss[k]!))
const altura = (h: (typeof HILERAS)[number], k: number) => h.f * (1 + 0.22 * sen(h.ph * 1.7 + (h.fr * 1.9) / h.ss[k]!))

function trazo() {
  let d = ''
  let x = 0
  let y = 0
  const paso = (p: P) => {
    const [a, b] = [R(p[0]), R(p[1])]
    const t = `${a - x} ${b - y}`
    x = a
    y = b
    return t
  }
  return {
    m(p: P) {
      x = R(p[0])
      y = R(p[1])
      d += `M${x} ${y}`
    },
    l(ps: P[]) {
      if (ps.length) d += `l${ps.map(paso).join(' ')}`
    },
    q(ps: [P, P][]) {
      if (ps.length)
        d += `q${ps
          .map(([c, p]) => {
            const t = `${R(c[0]) - x} ${R(c[1]) - y}`
            return `${t} ${paso(p)}`
          })
          .join(' ')}`
    },
    z() {
      d += 'z'
    },
    get d() {
      return d.replace(/ -/g, '-')
    },
  }
}

const unir = (a: P, b: P, f = 0.5): P => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]

function hileras(c: number) {
  const hw = 0.1 + 0.36 * c
  const hb = 0.06 + 0.33 * c
  const alza = 0.05 + 0.3 * c
  const largo = 0.04 + 0.16 * c
  const cuerpo = trazo()
  const flor = trazo()
  const esp = [trazo(), trazo()]
  for (const h of HILERAS) {
    const ultimo = h.ss.map(s => Math.abs(campo(h.u, s)[0] - 800) < 1060).lastIndexOf(true)
    if (ultimo < 0) continue
    for (const [a, b0] of h.tramos) {
      const b = Math.min(b0, ultimo + 1)
      if (b - a < 1) continue
      const ks = Array.from({ length: b - a + 1 }, (_, i) => a + i)
      const sube = (k: number) => alza * K * h.ss[k]! * altura(h, k)
      const borde = (lado: number, w: number, z: boolean) =>
        ks.map(k => {
          const p = campo(h.u + lado * w * ancho(h, k), h.ss[k]!)
          return [p[0], p[1] - (z ? sube(k) : 0)] as P
        })
      const centro = (z: boolean) => ks.map(k => [campo(h.u, h.ss[k]!)[0], campo(h.u, h.ss[k]!)[1] - (z ? sube(k) : 0)] as P)
      const eje = centro(false)
      const dir = (i: number): P => {
        const [p, q] = i === 0 ? [eje[0]!, eje[1]!] : [eje[i - 1]!, eje[i]!]
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
        return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
      }
      const tapa = (cen: P, i: number, w: number, sg: number): P => {
        const t = dir(i)
        const e = w * K * h.ss[ks[i]!]! * 0.9 * sg
        return [cen[0] + t[0] * e, cen[1] + t[1] * e]
      }
      const ultimoI = ks.length - 1
      const iz = borde(-1, hw, false)
      const de = borde(1, hw, false)
      cuerpo.m(iz[0]!)
      cuerpo.l(iz.slice(1))
      cuerpo.q([[tapa(eje[ultimoI]!, ultimoI, hw, 1), de[ultimoI]!]])
      cuerpo.l([...de].reverse().slice(1))
      cuerpo.q([[tapa(eje[0]!, 0, hw, -1), iz[0]!]])
      cuerpo.z()
      const alto = centro(true)
      const fi = borde(-1, hb, true)
      const fd = borde(1, hb, true)
      const festonea = (pts: P[], lado: number, idx: number[]): [P, P][] =>
        pts.slice(1).map((q, j) => {
          const p = pts[j]!
          const i = idx[j + 1]!
          const t = dir(Math.max(i, idx[j]!))
          const amp = 0.42 * hb * K * h.ss[ks[i]!]! * h.f * lado
          const m = unir(p, q)
          return [[m[0] - t[1] * amp, m[1] + t[0] * amp], q]
        })
      const idx = ks.map((_, i) => i)
      const tramoFlor = (pts: P[], lado: number, orden: number[]) =>
        festonea(pts, lado, orden).forEach((seg, j) => (h.ss[ks[Math.max(orden[j]!, orden[j + 1]!)]!]! < 0.24 ? flor.l([seg[1]]) : flor.q([seg])))
      flor.m(fi[0]!)
      tramoFlor(fi, -1, idx)
      flor.q([[tapa(alto[ultimoI]!, ultimoI, hb, 1.2), fd[ultimoI]!]])
      tramoFlor([...fd].reverse(), 1, [...idx].reverse())
      flor.q([[tapa(alto[0]!, 0, hb, -1.2), fi[0]!]])
      flor.z()
      ks.forEach((k, i) => {
        const s = h.ss[k]!
        if (s < 0.5 || i === ultimoI) return
        const capa = s > 0.75 ? 0 : 1
        for (const j of [0, 1]) {
          const az = h.esp[k]![j]!
          const lado = (j - 0.5) * 0.9 + (az - 0.5) * 0.4
          const p = campo(h.u + lado * hb * ancho(h, k), s + (h.esp[k]![2]! - 0.5) * 0.03)
          const y = p[1] - sube(k) * (1 - Math.abs(lado) * 0.35)
          const len = largo * K * s * h.f * (0.7 + az * 0.6)
          esp[capa]!.m([p[0], y])
          esp[capa]!.l([[p[0] + len * (az - 0.45) * 0.4, y - len]])
        }
      })
    }
  }
  const bandas = trazo()
  const bflor = trazo()
  for (const bd of BANDAS) {
    const paso = bd.sp > 15 ? 34 : 52
    const xs: number[] = []
    for (let x = 1000; x <= 1700; x += paso) if (bd.hueco < 0 || Math.abs(x - bd.hueco) > 40) xs.push(x)
    const yc = (x: number) => bd.y - 0.035 * (x - 1000) + bd.a * sen(x / bd.l + bd.ph)
    const grupos: number[][] = [[]]
    xs.forEach((x, i) => {
      if (i > 0 && x - xs[i - 1]! > paso) grupos.push([])
      grupos[grupos.length - 1]!.push(x)
    })
    for (const g of grupos) {
      if (g.length < 2) continue
      const w = hw * bd.sp * bd.f
      const wb = hb * bd.sp * bd.f
      const z = alza * bd.sp * 1.1 * bd.f
      const fin = g[g.length - 1]!
      const inv = [...g].reverse()
      bandas.m([g[0]!, yc(g[0]!) - w])
      bandas.l(g.slice(1).map(x => [x, yc(x) - w] as P))
      bandas.q([[[fin + w * 1.6, yc(fin)], [fin, yc(fin) + w]]])
      bandas.l(inv.slice(1).map(x => [x, yc(x) + w] as P))
      bandas.q([[[g[0]! - w * 1.6, yc(g[0]!)], [g[0]!, yc(g[0]!) - w]]])
      bandas.z()
      bflor.m([g[0]!, yc(g[0]!) - wb - z])
      bflor.q(g.slice(1).map((x, i) => {
        const xm = (g[i]! + x) / 2
        return [[xm, yc(xm) - wb - z - 0.9 * wb - 1], [x, yc(x) - wb - z]] as [P, P]
      }))
      bflor.q([[[fin + wb * 1.8, yc(fin) - z], [fin, yc(fin) + wb - z]]])
      bflor.l(inv.slice(1).map(x => [x, yc(x) + wb - z] as P))
      bflor.q([[[g[0]! - wb * 1.8, yc(g[0]!) - z], [g[0]!, yc(g[0]!) - wb - z]]])
      bflor.z()
    }
  }
  return { cuerpo: cuerpo.d, flor: flor.d, bandas: bandas.d, bflor: bflor.d, esp: esp.map(e => e.d) }
}

const perfil = (u: number) =>
  ZS.map(z => campo(u, 1 / z))
    .concat([campo(u, 1.2)])
    .map(xy)
const SUELO = `M${perfil(-BORDE).join(' ')} ${perfil(BORDE).reverse().join(' ')}Z`
const CAMINO = (() => {
  const a = ZS.map(z => campo(-BORDE - 0.05, 1 / z)).concat([campo(-BORDE - 0.05, 1.2)])
  const b = ZS.map(z => campo(-BORDE - 1.15 - 0.1 * sen(z * 1.7), 1 / z)).concat([campo(-BORDE - 1.15, 1.2)])
  return `M${a.map(xy).join(' ')} ${b.reverse().map(xy).join(' ')}Z`
})()
const SURCOS = [-BORDE - 0.4, -BORDE - 0.8].map(u => `M${ZS.slice(3).map(z => xy(campo(u, 1 / z))).join(' ')} ${xy(campo(u, 1.2))}`).join('')

const FRENTES = Array.from({ length: 5 }, () => {
  const s0 = 0.2
  let d = ''
  let u = -BORDE - n(0, 2)
  while (u < BORDE) {
    const fin = Math.min(BORDE + 1, u + n(6, 12))
    const arriba: P[] = []
    const abajo: P[] = []
    const ph = r() * 6
    for (let v = u; v <= fin + 0.01; v += (fin - u) / 9) {
      const t = Math.sin((Math.PI * (v - u)) / (fin - u))
      const ds = 0.028 * (0.25 + 0.75 * t) * (0.7 + 0.5 * sen(v * 1.3 + ph))
      arriba.push(campo(v, s0 - ds * (0.6 + 0.4 * sen(v + ph))))
      abajo.push(campo(v, s0 + ds))
    }
    d += `M${arriba.map(xy).join(' ')} ${abajo.reverse().map(xy).join(' ')}Z`
    u = fin + n(1.5, 4)
  }
  return { d, dur: n(6.5, 9.5), d0: n(0, 9) }
})

const ESTRELLAS = Array.from({ length: 70 }, (_, i) => ({ x: n(0, 1600), y: n(14, 430) * (r() < 0.5 ? 1 : 0.7), r: n(0.5, 1.5), c: i % 3, d: n(0, 9) }))

type Mata = { x: number; h: number; k: number }
const MATAS = ([
  { x: -18, h: 210, k: 7 },
  { x: 88, h: 150, k: 5 },
  { x: 1262, h: 128, k: 5 },
  { x: 1350, h: 212, k: 8 },
  { x: 1452, h: 168, k: 6 },
  { x: 1538, h: 236, k: 8 },
  { x: 1624, h: 186, k: 6 },
] as Mata[]).map(m => ({
  ...m,
  dur: n(4.2, 6.8),
  d: n(0, 6),
  tallos: Array.from({ length: m.k }, () => ({ dx: n(-36, 36), h: m.h * n(0.68, 1.05), lean: n(-0.2, 0.24), cab: n(40, 60), w: n(4.6, 6.4) })),
}))

const ESPIGA = (() => {
  const t = trazo()
  const lado = (sg: number): [P, P][] =>
    Array.from({ length: 5 }, (_, j) => {
      const w = 5 * (1 - 0.11 * j)
      const w1 = j === 4 ? 0 : 5 * (1 - 0.11 * (j + 1)) * 0.45
      return [[sg * w * 1.5, -10 * j - 5], [sg * w1, -10 * j - 10]] as [P, P]
    })
  t.m([0, 0])
  t.q(lado(1))
  t.l([[0, 0]])
  t.q(lado(-1))
  t.z()
  return t.d
})()

function mata(m: (typeof MATAS)[number]) {
  let tallos = ''
  let cabezas = ''
  let hojas = ''
  for (const t of m.tallos) {
    const bx = m.x + t.dx
    const top: P = [bx + t.lean * t.h, 1012 - t.h]
    const ctl: P = [bx + t.lean * t.h * 0.15, 1012 - t.h * 0.55]
    tallos += `M${bx} 1012Q${xy(ctl)} ${xy(top)}`
    const dl = Math.hypot(top[0] - ctl[0], top[1] - ctl[1])
    const dir: P = [(top[0] - ctl[0]) / dl, (top[1] - ctl[1]) / dl]
    const base: P = [top[0] - dir[0] * t.cab, top[1] - dir[1] * t.cab]
    const ang = (Math.atan2(dir[0], -dir[1]) * 180) / Math.PI
    cabezas += `<use href="#es" transform="translate(${xy(base)}) rotate(${ang.toFixed(1)}) scale(${(t.w / 5).toFixed(2)} ${(t.cab / 50).toFixed(2)})"/>`
  }
  for (let j = 0; j < 3; j++) {
    const bx = m.x + (j - 1) * 14 + n(-6, 6)
    const h = m.h * n(0.22, 0.36)
    const sg = j === 1 ? n(-0.4, 0.4) : j - 1
    hojas += `M${R(bx - 2)} 1012Q${R(bx + sg * h * 0.25)} ${R(1012 - h * 0.6)} ${R(bx + sg * h * 0.55)} ${R(1012 - h)}Q${R(bx + sg * h * 0.2)} ${R(1012 - h * 0.5)} ${R(bx + 3)} 1012Z`
  }
  return { tallos, cabezas, hojas }
}
const MATAS_SVG = MATAS.map(mata)

const ORDEN = [5, 18, 12, 1, 21, 16, 8, 3, 19, 14, 10, 0, 7, 20, 15, 4, 11, 2, 17, 13, 9, 6]
const RAMOS = [
  ...[273, 283, 293, 303, 313, 323, 333, 343, 353, 363, 373, 383].map(x => ({ x: x + n(-1.5, 1.5), y: 569, l: n(19, 23) })),
  ...[289, 299, 309, 319, 329, 339, 349, 359, 369, 379].map(x => ({ x: x + n(-1.5, 1.5), y: 601, l: n(17, 20) })),
].map((b, i) => ({ ...b, g: n(-6, 6), v: (i * 7 + (i >> 2)) % 3 }))

const ramo = (b: (typeof RAMOS)[number]) => `<use href="#rm${b.v}" transform="translate(${b.x} ${b.y}) rotate(${b.g}) scale(.82 ${(b.l / 24).toFixed(2)})"/>`
const RAMO = (() => {
  const { r: a } = azar(63)
  const f1 = (v: number) => v.toFixed(1)
  return [0, 1, 2]
    .map(v => {
      const N = 9
      const es = Array.from({ length: N }, (_, i) => {
        const f = (i / (N - 1)) * 2 - 1
        const b = f * 2.2 + (a() - 0.5) * 0.9
        const y0 = 10 + a() * 2.5
        const L = 9.5 + a() * 4.5 - Math.abs(f) * 1.5
        return { f, b, y0, L, dx: f * 1.8 + (a() - 0.5) * 1.4, atras: i % 2 === 1 }
      })
      const espiga = (e: (typeof es)[number]) => {
        const [tx, ty] = [e.b + e.dx, e.y0 + e.L]
        const [mx, my] = [e.b + e.dx * 0.4, e.y0 + e.L * 0.4]
        return `M${f1(e.b - 0.6)} ${f1(e.y0)}Q${f1(mx - 1.1)} ${f1(my)} ${f1(tx)} ${f1(ty)}Q${f1(mx + 1.1)} ${f1(my)} ${f1(e.b + 0.6)} ${f1(e.y0)}Z`
      }
      const tono = (e: (typeof es)[number]) => (e.atras ? (e.f > 0.3 ? '#7a58ad' : '#3a2562') : e.f > 0.35 ? '#b08ad6' : e.f > -0.35 ? '#7754b2' : '#53357f')
      const tallos = es.map(e => `M${f1(e.b * 0.3)} 3.6L${f1(e.b)} ${f1(e.y0 + 1)}`).join('')
      const capas = [...es.filter(e => e.atras), ...es.filter(e => !e.atras)].map(e => `<path d="${espiga(e)}" fill="${tono(e)}"/>`).join('')
      return `<g id="rm${v}"><path d="M-.35 0h.7v2.2h-.7Z" fill="#2a1820"/><path d="M-1.3 .9H1.3L1.6 2.6H-1.6Z" fill="#34412f"/><path d="${tallos}" stroke="#3a4a32" stroke-width=".7"/><path d="M-1.7 2.2h3.4v1.6h-3.4Z" fill="#c9a77a"/>${capas}</g>`
    })
    .join('')
})()

const GRANERO = `<ellipse cx="356" cy="651" rx="142" ry="10" fill="url(#sombra)"/><ellipse cx="346" cy="657" rx="100" ry="11" fill="url(#farol)" opacity=".38"/>
<path d="M251 558H430V652H251Z" fill="url(#calido)"/>
<path d="M314 566V645M329 566V645M346 566V645M363 566V645M381 566V645M397 566V645M414 566V645" stroke="#2a1622" stroke-opacity=".28"/>
<path d="M251 558L303 565V645L251 652Z" fill="#12090f" opacity=".38"/><path d="M251 652L303 645H430V652Z" fill="#160b10" opacity=".45"/>
<path d="M266 567H420V569.5H266ZM282 599H420V601.5H282Z" fill="#24131b"/>
<path d="M380 634h32v13h-32Z" fill="#24151d"/><path d="M382 634c6-6 11-6 15-2c5-5 11-5 15 0Z" fill="#4a2f70"/>`

const GRANERO_FRENTE = `<path d="M426 652V556L445 521L464 558V645Z" fill="url(#lado)"/>
<path d="M433 650V543M441 649V529M449 648V529M457 646V544" stroke="#140d19" stroke-opacity=".55"/>
<path d="M440 554L457 513L479 560L464 559L445 521Z" fill="#1d1018"/>
<path d="M234 554L258 513H457L440 554Z" fill="url(#teja)"/>
<path d="M262 554L284 513M290 554L311 513M319 554L339 513M347 554L366 513M376 554L394 513M404 554L421 513" stroke="#1a0e16" stroke-opacity=".4"/>
<path d="M232 553H441V558H232Z" fill="#1b0f16"/><path d="M238 558H432V564H238Z" fill="#1d1118"/>
<path d="M244 558h7v95h-7ZM419 558h7v95h-7Z" fill="#1a0f17"/><path d="M251 648H419V652H251Z" fill="#26151c"/>
<path d="M233 653c1-5 3-8 6-10c0 3 0 5 1 6c1-4 4-7 7-8c-1 4-2 8-1 12ZM421 653c1-4 3-7 6-8c0 3 0 4 1 5c2-4 4-6 7-6c-2 3-3 6-2 9ZM460 647c1-4 3-6 5-7c0 2 0 4 1 4c1-3 3-5 6-5c-2 3-3 5-2 8Z" fill="#17101e"/>`

const nube = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y}C${x + w * 0.18} ${y - h * 0.9} ${x + w * 0.42} ${y - h * 1.1} ${x + w * 0.6} ${y - h * 0.55}C${x + w * 0.72} ${y - h * 1.2} ${x + w * 0.9} ${y - h * 0.7} ${x + w} ${y - h * 0.1}C${x + w * 0.7} ${y + h * 0.3} ${x + w * 0.3} ${y + h * 0.35} ${x} ${y}Z`

const POLILLA = 'M0 0C-4-7-13-10-15-4C-15 1-8 2 0 0ZM0 0C-3 5-9 9-11 5C-11 2-6 0 0 0Z'
const GOLONDRINA = 'M-14 1C-8-1-3-1 0-2C3-1 6-1 8 0C5 1 2 2 0 2C-2 3-6 7-11 9C-8 5-6 3-5 2C-8 2-11 2-14 1Z'
const ALA = 'M-2-1C-6-8-12-14-22-18C-16-10-10-4-6 1ZM2-1C4-7 8-12 15-16C11-9 8-4 5 0Z'

const COPA = (() => {
  const { r: a } = azar(62)
  const [cx, cy, N] = [1494, 566, 15]
  const pasos = Array.from({ length: N }, () => 0.45 + a() * 1.1)
  const total = pasos.reduce((x, y) => x + y)
  let t = 0
  const pts = pasos.map((p): P => {
    t += (p / total) * 2 * Math.PI
    const ry = Math.sin(t) < 0 ? 46 : 28
    const k = 1 + 0.13 * sen(t + 2.4) + 0.05 * sen(3 * t + 0.7) + (a() - 0.5) * 0.12
    return [cx + Math.cos(t) * 74 * k, cy + Math.sin(t) * ry * k]
  })
  const d = trazo()
  d.m(pts[0]!)
  d.q(pts.map((p, i) => {
    const q = pts[(i + 1) % N]!
    const m = unir(p, q)
    const nx = (m[0] - cx) / 74 ** 2
    const ny = (m[1] - cy) / 40 ** 2
    const l = Math.hypot(nx, ny) || 1
    const b = Math.hypot(q[0] - p[0], q[1] - p[1]) * (m[1] > cy + 8 ? 0.08 : 0.2 + a() * 0.3)
    return [[m[0] + (nx / l) * b, m[1] + (ny / l) * b], q] as [P, P]
  }))
  d.z()
  return d.d
})()

const PEINE = { t0: 0.05, d: 1.8, a0: -6, a1: 170 }
const cruce = (x: number, y: number) => PEINE.t0 + (PEINE.d * ((Math.atan2(y - YV, x - XV) * 180) / Math.PI - PEINE.a0)) / (PEINE.a1 - PEINE.a0)
const ABANICO = Array.from({ length: 7 }, (_, k) => {
  const a = ((k + 1) * 1.6 * Math.PI) / 180
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return `<path d="M${R(60 * c)} ${R(-60 * s)}L${R(1500 * c)} ${R(-1500 * s)}L${R(1500 * c)} ${R(1500 * s)}L${R(60 * c)} ${R(60 * s)}Z"/>`
}).join('')

const POLEN = (() => {
  const { r: a } = azar(64)
  const f2 = (v: number) => +v.toFixed(1)
  const nubes = [0, 1, 2].map(v =>
    `<g id="pl${v}">${Array.from({ length: 44 }, (_, i) => {
      const t = a() * 6.28
      const d = Math.sqrt(a())
      const polvo = i >= 18
      return `<circle cx="${f2(Math.cos(t) * d * (polvo ? 64 : 46))}" cy="${f2(Math.sin(t) * d * (polvo ? 24 : 18) - a() * 14)}" r="${f2(polvo ? 0.5 + a() * 0.5 : 0.9 + a() * 1.6)}" fill-opacity="${(polvo ? 0.22 + a() * 0.25 : 0.5 + a() * 0.5).toFixed(2)}"/>`
    }).join('')}</g>`,
  ).join('')
  const grupos = ([
    [1262, 908, 1], [1350, 838, 1.2], [1452, 872, 1.1], [1540, 818, 1.3], [1250, 704, 0.6], [1420, 694, 0.55], [1565, 742, 0.7], [1330, 772, 0.75],
    [88, 890, 1.1], [24, 840, 1.25], [262, 846, 0.8], [372, 800, 0.75],
  ] as const).map(([x, y, e], i) => ({ x, y, e, v: i % 3, d: cruce(x > XV ? 1450 : 40, 1000) - 0.3 }))
  return { nubes, grupos }
})()

const f1 = (v: number) => v.toFixed(1)
const ENVOLTURA = 'M-4 0C-8-6-16-15-16-25C-16-34.5-9-40.5 0-40.5C9-40.5 16-34.5 16-25C16-15 8-6 4 0Z'
const BORDE_GLOBO = (() => {
  const cub = (p: number[], t: number) => (1 - t) ** 3 * p[0]! + 3 * (1 - t) ** 2 * t * p[1]! + 3 * (1 - t) * t ** 2 * p[2]! + t ** 3 * p[3]!
  const pts: P[] = []
  for (const [xs, ys] of [[[0, 9, 16, 16], [-40.5, -40.5, -34.5, -25]], [[16, 16, 8, 4], [-25, -15, -6, 0]]] as const)
    for (let i = pts.length ? 1 : 0; i <= 8; i++) pts.push([cub(xs as unknown as number[], i / 8), cub(ys as unknown as number[], i / 8)])
  return pts
})()
const gajo = (k1: number, k2: number) =>
  `M${[...BORDE_GLOBO.map(([x, y]) => `${f1(x * k1)} ${f1(y)}`), ...[...BORDE_GLOBO].reverse().map(([x, y]) => `${f1(x * k2)} ${f1(y)}`)].join('L')}Z`
const GAJOS = [gajo(-0.92, -0.7), gajo(-0.38, 0), gajo(0.38, 0.7), gajo(0.92, 1)].join('')
const globo = (base: string, franja: string, bruma: number, llama: boolean, ret: string) =>
  `<path d="M-3.6 2.4L-1.9 8.2h.5L-3 2.4ZM3.6 2.4L1.9 8.2h-.5L3 2.4Z" fill="#1a1220"/><path d="M-1.9 8.2h3.8l-.3 3h-3.2Z" fill="#1c1016"/><path d="M-4 0H4L3.3 2.6H-3.3Z" fill="#24151d"/>
<path d="${ENVOLTURA}" fill="${base}"/><path d="${GAJOS}" fill="${franja}"/><path d="${ENVOLTURA}" fill="url(#globoL)"/><path d="${ENVOLTURA}" fill="url(#globoS)"/>${
    llama ? `<g class="qf" ${ret}><path d="${ENVOLTURA}" fill="url(#quema)"/><path d="M0 2.4C1.3 4.4 1.5 6.3 0 7.6C-1.5 6.3-1.3 4.4 0 2.4Z" fill="#fff0c4"/></g>` : ''
  }${bruma ? `<path d="${ENVOLTURA}M-1.9 8.2h3.8l-.3 3h-3.2Z" fill="#2c2147" fill-opacity="${bruma}"/>` : ''}`

const ESQUINA = esquina('ind', 122)

type Campo = ReturnType<typeof hileras>
const suelo = (d: (i: number, clase: string) => string, flor: string, esp: string, ss: (D: number, extra: number, i: number) => string) => `<path d="M-20 600C60 594 140 588 230 596C320 604 400 612 480 612C560 612 640 606 720 606C820 606 920 604 1000 604C1080 604 1140 600 1200 599C1280 598 1360 599 1420 597C1490 595 1560 590 1640 584V1000H-20Z" fill="url(#suelo)"/><path d="M980 612C1100 606 1250 604 1420 603C1520 602 1600 598 1640 596V900H980Z" fill="url(#surco)"/>
<path ${d(2, 'xb')} fill="url(#mata)"/><g ${flor}><path ${d(3, 'xg')} fill="url(#flor)"/></g>
<ellipse cx="1496" cy="647" rx="46" ry="7" fill="url(#sombra)"/><path d="M1484 649C1489 640 1491 626 1491 610C1486 602 1480 596 1475 590L1480 588C1485 593 1490 598 1493 602C1493 596 1494 590 1495 586H1499C1499 592 1499 598 1498 604C1503 597 1509 590 1513 584L1517 587C1512 594 1505 602 1501 610C1500 626 1502 640 1508 649Z" fill="#140d1b"/>
<path d="${COPA}" fill="url(#copa)"/>
<path d="${SUELO}" fill="url(#surco)"/>
<path d="${CAMINO}" fill="#3d3040"/><path d="${SURCOS}" fill="none" stroke="#2a1f2c" stroke-width="2"/>
<path d="M${xy(campo(-BORDE - 0.6, 0.15))}C610 654 470 664 372 662C340 661 316 659 300 655L306 650C336 652 366 653 396 653C500 652 600 644 ${xy(campo(-BORDE - 0.6, 0.13))}Z" fill="#3a2d3c"/>
<path ${d(0, 'xc')} fill="url(#mata)"/>
<g ${flor}><path ${d(1, 'xf')} fill="url(#flor)"/></g>
<g ${esp} fill="none" stroke-linecap="round"><g class="ss" style="${ss(5.6, 0, 0)}"><path ${d(4, 'xs0')} stroke="#a786e0" stroke-width="3"/></g><g class="ss" style="${ss(4.4, 1.3, 1)}"><path ${d(5, 'xs1')} stroke="#9479c8" stroke-width="2"/></g></g>`

const bezier = (t: number, a: number, b: number) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3
const enOut = (x: number) => {
  let [lo, hi] = [0, 1]
  for (let i = 0; i < 40; i++) bezier((lo + hi) / 2, 0.42, 0.58) < x ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2)
  return bezier(lo, 0, 1)
}

const instante = (p: number) => {
  let [lo, hi] = [0, 1]
  for (let i = 0; i < 40; i++) ease((lo + hi) / 2) < p ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2)
  return lo * TRANS_MS
}


const KU = 3.2
const KUA = 2.3
const escalaK = (u: number, html: string) => `<g transform="scale(${u})translate(-8.5-10)">${html}</g>`
const CSS_TROPIEZO =
  `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:rotate(-14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}20%{transform:translate(-16px,0) rotate(-82deg)}62%{transform:translate(-16px,0) rotate(-82deg);animation-timing-function:ease-out}76%{transform:translate(-6px,-8px) rotate(-18deg)}88%,100%{transform:none}}` +
  `.kxp{opacity:0;animation:kxp 1.4s ease-out 1 both}@keyframes kxp{0%{opacity:0;transform:scale(.3)}12%{opacity:.9}100%{opacity:0;transform:translate(var(--x),-14px) scale(1.4)}}`
const CSS_FIESTA =
  `.kxh{animation:kxh 1.8s 1 both}@keyframes kxh{0%,32%,64%{transform:translateY(0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}16%,48%,80%{transform:translateY(-16px);animation-timing-function:cubic-bezier(.6,0,.8,.3)}96%,100%{transform:none}}` +
  `.kxs{opacity:0;animation:kxs .9s ease-out 1 both}@keyframes kxs{0%{opacity:0;transform:translate(0,0) scale(.4)}25%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1)}}`
const CHISPAS_K = [[-26, -18], [-12, -30], [6, -34], [22, -24], [30, -8]] as const
const CSS_AYUDA = `.kay{animation:kay 1.6s ease-in-out infinite alternate}@keyframes kay{from{transform:translateY(0)}to{transform:translateY(-4px)}}`

type Suelta = { atras?: string; frente?: string; css: string; fin: number; tapa?: boolean }
type EscenaK = {
  reposo: P; chat: number; dur: number; tarea: ReturnType<typeof recorrido>; css: string; mano: string; pasos?: string; suelto?: string; estaciones: P[]; salida: number; carga: string; polvo: string
  quieto?: string
  paso?: (f: number) => P | null
  suelta?: (f: number, d1: number, t: number) => Suelta
}

// Valores de una tabla de keyframes [porcentaje, ...valores] en la fase f, con la misma interpolación lineal que CSS.
const muestra = (tabla: number[][], f: number) => {
  const p = f * 100
  const i = tabla.findIndex(r => r[0]! >= p)
  if (i <= 0) return tabla[i < 0 ? tabla.length - 1 : 0]!.slice(1)
  const [a, b] = [tabla[i - 1]!, tabla[i]!]
  const u = b[0] === a[0] ? 1 : (p - a[0]!) / (b[0]! - a[0]!)
  return a.slice(1).map((v, j) => v + (b[j + 1]! - v) * u)
}
const kfs = (tabla: number[][], decl: (v: number[]) => string) => tabla.map(r => `${r[0]}%{${decl(r.slice(1))}}`).join('')
// Animación de una sola vez que ya lleva t segundos: [segundo, declaraciones].
const unaVez = (nombre: string, t: number, pasos: [number, string][]) => {
  const T = Math.max(0.1, ...pasos.map(p => p[0]))
  return `.${nombre}{animation:${nombre} ${T.toFixed(2)}s linear ${(-t).toFixed(3)}s 1 both}@keyframes ${nombre}{${pasos.map(([seg, d]) => `${+((seg / T) * 100).toFixed(1)}%{${d}}`).join('')}}`
}

// Espera e inactivo atenúan capas de la escena: [opacidad en espera, opacidad en reposo] por capa.
function sosiego(s: Estado, ahoraMs: number, reglas: string[], ops: [number, number][]) {
  const op = (espera: boolean, quieto: boolean) => ops.map(([e, q]) => (espera ? e : quieto ? q : 1))
  const ahora = op(s.espera, s.inactivo)
  const antes = op(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const paso = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  ahora.forEach((o, i) => o !== antes[i] && reglas.push(paso(`xq${i}`, `opacity:${antes[i]}`)))
  return (i: number, html: string) => (ahora[i] === 1 && antes[i] === 1 ? html : `<g class="xq${i}" opacity="${ahora[i]}">${html}</g>`)
}

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], k: EscenaK) {
  reglas.push(CLAWD_CSS)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp" style="--x:${-6 - i * 5}px;animation-delay:${retrasoEvento(s, ahoraMs)(0.42 + i * 0.06)}" rx="${7 + i * 2}" ry="${4 + i}" fill="${k.polvo}"/></g>`).join('')
      return `<g class="kxr" ${retEv}>${html}</g>${polvo}`
    }
    return html
  }
  const figura = ([x, y]: P, dentro: string, clase = '') => `<g${clase ? ` class="${clase}"` : ''} style="transform:translate(${x}px,${y}px)">${dentro}</g>`

  let principal: string
  const corto = !enTarea(s) && s.tareaMs > 0
  const f = faseAlParar(s, k.dur)
  const desde = k.tarea.lugar(f)
  const paso = corto ? (k.paso?.(f) ?? null) : null
  const t = Math.max(0, (ahoraMs - s.tareaMs) / 1000)
  const ida = paso ? paseo('kv1', [desde[0] - paso[0], desde[1] - paso[1]], [0, 0], s.tareaMs, ahoraMs) : null
  const vuelta = corto ? paseo('kv', paso ?? desde, k.reposo, s.tareaMs, ahoraMs, ida?.dur ?? 0) : null
  const suelta = paso && k.suelta ? k.suelta(f, ida!.dur, t) : null
  const devuelve = !!vuelta?.vivo || (suelta !== null && t < suelta.fin)
  if (enTarea(s)) {
    reglas.push(k.tarea.css + k.css, `[class^=kt]{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm">${k.pasos ?? ''}<use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g>${k.mano}</g>`
    principal = `<g transform="translate(${k.reposo[0]} ${k.reposo[1]})"><g class="kt">${escalaK(KU, sombra())}${evento(escalaK(KU, cuerpo))}</g></g>${k.suelto ?? ''}`
  } else if (devuelve) {
    reglas.push(vuelta!.css + (ida?.css ?? '') + (suelta?.css ?? ''))
    const rumbo = paso && ida!.vivo && Math.abs(paso[0] - desde[0]) > 4 ? paso[0] - desde[0] : k.reposo[0] - (paso ?? desde)[0]
    const cuerpo = `${escalaK(KU, sombra())}${evento(escalaK(KU, sprite({ anda: vuelta!.vivo ? vuelta!.restante : false, mira: Math.sign(rumbo) || k.chat })))}`
    principal = (suelta?.atras ?? '') + figura(k.reposo, ida?.vivo ? `<g class="kv1">${cuerpo}</g>` : cuerpo, vuelta!.vivo ? 'kv' : '') + (suelta?.frente ?? '')
  } else {
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${k.chat}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = !s.espera ? '' : k.chat < 0
      ? `<g transform="translate(-6 -6)"><path d="M0 0h7v3H5v1H4V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>`
      : `<g transform="translate(16 -6)"><path d="M0 0h7v3H3v1H2V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>`
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(k.reposo, `${escalaK(KU, sombra())}${evento(escalaK(KU, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }

  if (!enTarea(s) && k.quieto && !(devuelve && suelta?.tapa)) principal = k.quieto + principal

  const ayudantes = k.estaciones.map((est, i) => {
    const fuera: P = [k.salida, est[1]]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, est, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? paseo(`kas${i}`, est, fuera, s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    const hacia = Math.sign(est[0] - k.salida)
    if (p?.vivo) {
      reglas.push(p.css)
      return figura(sale ? fuera : est, `${escalaK(KUA, sombra())}${evento(escalaK(KUA, sprite({ anda: p.restante, mira: sale ? -hacia : hacia }) + (entra ? k.carga : '')), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const bob = `<g class="kay" style="animation-delay:${(-i * 0.55).toFixed(2)}s">${escalaK(KUA, sprite({ mira: Math.sign(k.reposo[0] - est[0]) || hacia }) + k.carga)}</g>`
    return figura(est, `${escalaK(KUA, sombra())}${evento(bob, true)}`)
  }).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)

  return principal + ayudantes
}
const GALPON: P = [330, 650]
const CAJON: P = [390, 650]
const UMBRAL: P = [330, 670]
const CANASTO: P = [212, 670]
const VARA: P = [390, 601]
const D_TAREA = 14
const ATRAS: P = [362, 650]
const PUNTOS_TAREA: [number, number, number, number][] = [[0, ...GALPON, 1], [0.05, ...GALPON, 1], [0.11, ...CAJON, 1], [0.2, ...CAJON, 1], [0.24, ...ATRAS, -1], [0.27, ...ATRAS, 1], [0.4, ...ATRAS, 1], [0.44, ...CAJON, 1], [0.5, ...CAJON, -1], [0.59, ...UMBRAL, -1], [0.71, ...CANASTO, -1], [0.77, ...CANASTO, 1], [0.89, ...UMBRAL, 1], [0.97, ...GALPON, 1], [1, ...GALPON, 1]]
const TAREA = recorrido('kt', PUNTOS_TAREA, D_TAREA)
const cabeza = (p: P) => [p[0], p[1] - 53]
const RAMO_KF = [[0, 396, 640, 0], [11, 396, 640, 0], [14, 394, 618, 1], [16, ...cabeza(TAREA.lugar(0.16)), 1], [20, ...VARA, 1], [44, ...VARA, 1], [50, ...cabeza(TAREA.lugar(0.5)), 1], [59, ...cabeza(TAREA.lugar(0.59)), 1], [71, ...cabeza(TAREA.lugar(0.71)), 1], [74, 184, 630, 1], [76.9, 178, 650, 0], [77, 396, 640, 0], [100, 396, 640, 0]]
const SECO_KF = [[0, 0], [22, 0], [42, 1], [77, 1], [78, 0], [100, 0]]
const ramoEn = ([x, y, o]: number[]) => `transform:translate(${+x!.toFixed(1)}px,${+y!.toFixed(1)}px);opacity:${+o!.toFixed(2)}`
const ramo2 = (clase: string, seco: string) => `<g class="${clase}" opacity="0"><use href="#rm1" transform="scale(.82 .85)"/><use ${seco} href="#rm1" transform="scale(.82 .85)" style="filter:grayscale(.75) brightness(.8)"/></g>`
const RAMO_K = ramo2('ktc', 'class="ktd"')
const CANASTO_SVG = `<path d="M167 655c0-6 1-10 2-12h1l-1 12zm5 0c1-7 2-11 4-13h1l-3 13zm6 0c0-5 2-9 4-11h1l-3 11zm5 0c1-6 3-9 5-10h1l-4 10z" fill="#6d5a7e"/><path d="M162 656h32l-4 15h-24z" fill="#5c3f27"/><path d="M164 661h29M166 666h25" stroke="#3a2617" stroke-width="1.2"/><path d="M161 654h34v3h-34z" fill="#7d5a3a"/><ellipse cx="178" cy="672" rx="19" ry="3" fill="#07040a" fill-opacity=".6"/>`
const CLAWD_GALPON: EscenaK = {
  reposo: GALPON,
  chat: 1,
  dur: D_TAREA,
  tarea: TAREA,
  css:
    `.ktc{animation:ktc ${D_TAREA}s linear infinite}@keyframes ktc{${kfs(RAMO_KF, ramoEn)}}` +
    `.ktd{animation:ktd ${D_TAREA}s linear infinite}@keyframes ktd{${kfs(SECO_KF, ([o]) => `opacity:${o}`)}}`,
  paso: f => (muestra(RAMO_KF, f)[2]! > 0 ? (TAREA.lugar(f)[0] < 300 ? CANASTO : CAJON) : null),
  suelta: (f, d1, t) => {
    const [x, y, o] = muestra(RAMO_KF, f) as [number, number, number]
    const cesta = TAREA.lugar(f)[0] < 300
    const enCabezaYa = (f >= 0.16 && f < 0.2) || (f >= 0.44 && f < 0.71)
    const llega = enCabezaYa ? cabeza(cesta ? CANASTO : CAJON) : [x, y]
    const fondo = cesta ? [178, 650] : [396, 640]
    return {
      atras: ramo2('kvr', `opacity="${+muestra(SECO_KF, f)[0]!.toFixed(2)}"`),
      css: unaVez('kvr', t, [[0, ramoEn([x, y, o])], [d1, ramoEn([...llega, o])], [d1 + 0.5, ramoEn([...fondo, 0])]]),
      fin: d1 + 0.5,
    }
  },
  mano: '',
  suelto: '',
  estaciones: [[236, 692], [274, 702], [304, 690]],
  salida: -60,
  carga: '<use href="#rm2" transform="translate(8.5 -7.5) scale(.3)"/>',
  polvo: '#5a4a63',
}

export function lavanda(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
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
  const calma = sosiego(s, ahoraMs, reglas, [[0, 0.3], [1, 0.45]])

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const creceC = c !== cA
  const campoHoy = hileras(c)
  const opFlor = (v: number) => (0.22 + 0.78 * v).toFixed(3)
  const opEsp = (v: number) => Math.min(1, Math.max(0, (v - 0.06) * 1.6)).toFixed(3)
  const altoMata = (v: number) => 0.4 + 0.6 * v
  const formas = (h: Campo) => [h.cuerpo, h.flor, h.bandas, h.bflor, h.esp[0]!, h.esp[1]!]
  let tierra = suelo((i, cl) => `class="${cl}" d="${formas(campoHoy)[i]}"`, `class="xo" opacity="${opFlor(c)}"`, `class="xp" opacity="${opEsp(c)}"`, (D, x) => fase(D, K_VIENTO, x, 2))
  if (creceC) {
    // Morfar `d` repinta todo el campo cada cuadro: se funden fotos fijas, cada una interpolada una vez (--p ciclos).
    const antes = formas(hileras(cA))
    const hoy = formas(campoHoy)
    const t = transcurrido(s.contextoMs, ahoraMs)
    const m = Math.min(24, Math.ceil(Math.abs(c - cA) * 30))
    const en = (p: number) => Math.min(99.9, +((instante(p) / TRANS_MS) * 100).toFixed(1))
    // Fotos que se ven tan poco que el vaivén no avanza medio píxel van quietas: ahorra una capa por espiga.
    const vaiven = [fase(5.6, K_VIENTO, 0, 2), fase(4.4, K_VIENTO, 1.3, 2)].map(f => f.match(/[\d.]+/g)!.map(Number) as [number, number])
    const quieta = (j: number) => {
      const desde = Math.max(t, j === 0 ? 0 : instante((j - 1) / m))
      const hasta = instante((j + 1) / m)
      if (j === m || vaiven.some(([dur]) => ((hasta - desde) / 1000) * (2.6 / dur) > 0.4)) return ''
      const x = vaiven.map(([dur, del]) => {
        const local = ((desde + hasta) / 2 - t) / 1000 + del
        const k = Math.floor(local / dur)
        const f = local / dur - k
        return +(-1.5 + 3.3 * enOut(k % 2 ? 1 - f : f)).toFixed(2)
      })
      return `;--v:none;--x0:${x[0]}px;--x1:${x[1]}px`
    }
    const fotos = Array.from({ length: m + 1 }, (_, j) => j).filter(j => j === m || instante((j + 1) / m) > t)
    reglas.push(
      `svg{${hoy.map((v, i) => `--a${i}:path("${antes[i]}");--b${i}:path("${v}")`).join(';')}}`,
      `${hoy.map((_, i) => `.q${i}`).join(',')}{animation:1ms linear -2ms forwards;animation-iteration-count:var(--p)}`,
      hoy.map((_, i) => `.q${i}{animation-name:q${i}}@keyframes q${i}{from{d:var(--a${i})}to{d:var(--b${i})}}`).join(''),
      `@media (prefers-reduced-motion:reduce){${hoy.map((_, i) => `.q${i}{d:var(--b${i})}`).join('')}.cv>use:not(:last-child){display:none}}`,
      fotos
        .map(j => {
          const k = j === 0 ? '0%{opacity:1}' : `0%,${en((j - 1) / m)}%{opacity:0}${en(j / m) - en((j - 1) / m) > 6 ? `${en((j - 0.5) / m)}%{opacity:.5}` : ''}`
          const fin = j === m ? 'to{opacity:1}' : `${en(j / m)}%,${en((j + 1) / m)}%{opacity:1}${+(en((j + 1) / m) + 0.1).toFixed(1)}%,to{opacity:0}`
          return `.k${j}{animation-name:k${j}}@keyframes k${j}{${k}${fin}}`
        })
        .join(''),
      `.cv>use{animation-duration:${TRANS_MS}ms;animation-timing-function:linear;animation-delay:-${Math.round(t)}ms;animation-fill-mode:both}`,
      pasoC('xo', `opacity:${opFlor(cA)}`),
      pasoC('xm', `transform:scaleY(${altoMata(cA).toFixed(4)})`),
    )
    tierra =
      `<defs><g id="c">${suelo(i => `class="q${i}"`, `style="opacity:calc(${+(0.22 + 0.78 * cA).toFixed(4)} + ${+(0.78 * (c - cA)).toFixed(4)} * var(--p))"`, `style="opacity:calc(${+((cA - 0.06) * 1.6).toFixed(4)} + ${+(1.6 * (c - cA)).toFixed(4)} * var(--p))"`, (D, x, i) => `${fase(D, K_VIENTO, x, 2)};animation-name:var(--v,ss);transform:translateX(var(--x${i}))`)}</g></defs><g class="cv">` +
      fotos.map(j => `<use href="#c" class="k${j}" style="--p:${+(j / m).toFixed(4)}${quieta(j)}"/>`).join('') +
      '</g>'
  }

  const usado = unidad(s.limite, 0)
  const usadoA = unidad(antesL, 0)
  const NR = RAMOS.length
  const ra = unionItems(NR, 1 - usado, 1 - usadoA, usado !== usadoA)
  if (ra.total > ra.desde) reglas.push(ra.sale ? pasoL('xbo', 'opacity:1') : pasoL('xbi', 'opacity:0'))
  const ramos = ORDEN.slice(0, ra.total)
    .map((j, i) => {
      const html = ramo(RAMOS[j]!)
      return i < ra.desde ? html : ra.sale ? `<g class="xbo" opacity="0">${html}</g>` : `<g class="xbi">${html}</g>`
    })
    .join('')

  const estrellas = [0, 1, 2, 3, 4, 5]
    .map(g => `<g class="e" style="${fase([5, 7, 9][g % 3]!, 1, g * 1.7)}">${ESTRELLAS.filter((_, i) => i % 6 === g).map(e => `<circle cx="${e.x}" cy="${e.y}" r="${e.r}"/>`).join('')}</g>`)
    .join('')

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const frente = (f: (typeof FRENTES)[number], op: number) =>
    `<g class="vi" style="${fase(f.dur, K_VIENTO, f.d0)}"><path d="${f.d}" fill="url(#rafaga)" opacity="${op}"/></g>`
  const frentes =
    FRENTES.slice(0, 2).map(f => frente(f, 0.35)).join('') +
    (extras ? `<g class="xe" opacity="${w1}">${FRENTES.slice(2).map(f => frente(f, 1)).join('')}</g>` : '')

  const matas = MATAS.map((m, i) => {
    const g = MATAS_SVG[i]!
    const base = `transform-origin:${m.x}px 1012px`
    const golpe =
      ev === 'rayo' ? ` class="gs" style="${base};animation-delay:${retraso(0.25)}"` : ev === 'compacta' ? ` class="pn" style="${base};animation-delay:${retraso(cruce(m.x > XV ? 1450 : 40, 1000) - 0.3)}"` : ''
    return `<g${golpe}><g class="xm" style="${base};transform:scaleY(${altoMata(c).toFixed(4)})"><g class="sw" style="${base};${fase(m.dur * 2, K_VIENTO, m.d, 2)}">
<path d="${g.hojas}" fill="#26342a"/><path d="${g.tallos}" fill="none" stroke="#34442f" stroke-width="2.6" stroke-linecap="round"/>
<g fill="#3f4f38"><g id="cb${i}">${g.cabezas}</g></g><use href="#cb${i}" class="xo" fill="#8a62d2" opacity="${opFlor(c)}"/></g></g></g>`
  }).join('')

  const ret = `style="animation-delay:${retraso()}"`
  const golondrinas = [
    [0, 0, 1, 0],
    [-48, -22, 0.85, 0.08],
    [-40, 26, 0.9, 0.15],
    [-96, -6, 0.75, 0.05],
    [-110, 40, 0.8, 0.2],
    [-150, -30, 0.7, 0.12],
    [-176, 14, 0.66, 0.02],
  ]
    .map(([dx, dy, e, d]) => `<g transform="translate(${dx} ${dy}) scale(${e})"><path d="${GOLONDRINA}"/><g class="al" style="animation-delay:${retraso(d)}"><path d="${ALA}"/></g></g>`)
    .join('')
  const evento =
    ev === 'fugaz'
      ? `<g class="mx" ${ret}><g class="my" ${ret}><g class="me" ${ret}><g class="mw" ${ret}><path d="${POLILLA}" fill="#d9cdb8"/><path d="${POLILLA}" transform="scale(-1 1)" fill="#cfc2ac"/></g><path d="M0-3V4" stroke="#8d7f6c" stroke-width="2" stroke-linecap="round"/></g></g></g>`
      : ev === 'cometa'
        ? `<ellipse class="cg" ${ret} cx="1000" cy="600" rx="900" ry="170" fill="url(#resplandor)"/><g class="gx" ${ret}><g class="gy" ${ret}><g fill="#120b1c">${golondrinas}</g></g></g>`
        : ev === 'rayo'
          ? `<rect class="rr" ${ret} width="1600" height="640" fill="url(#rojo)"/><g clip-path="url(#tierra)"><g class="rg" ${ret}><path d="M1500 700C1600 640 1760 650 1800 720C1830 800 1740 900 1600 960C1460 1010 1340 960 1330 880C1320 800 1400 750 1500 700Z" fill="url(#aplaste)"/></g></g>`
          : ev === 'compacta'
            ? `<defs>${POLEN.nubes}</defs><g fill="#ffeab8">${POLEN.grupos.map(
                p => `<g transform="translate(${p.x} ${p.y}) scale(${p.e})"><g class="po" style="animation-delay:${retraso(p.d)}"><use href="#pl${p.v}"/></g></g>`,
              ).join('')}</g>`
            : ''
  const peine =
    ev === 'compacta'
      ? `<clipPath id="flores">${creceC ? '<path style="d:var(--b1)"/><path style="d:var(--b3)"/>' : `<path d="${campoHoy.flor}"/><path d="${campoHoy.bflor}"/>`}</clipPath><g clip-path="url(#flores)"><g transform="translate(${XV} ${YV})"><g class="pc" fill="#efe4ff" fill-opacity=".046" ${ret}>${ABANICO}</g></g></g>`
      : ''
  const globos =
    ev === 'envio'
      ? [
          [1214, 214, 0.42, -6, 34, '#5d4470', '#8c6890', 0.5, false],
          [1442, 262, 0.62, -10, 48, '#2a4262', '#9a8a72', 0.42, false],
          [1306, 352, 1.05, -8, 70, '#7e3229', '#bf833c', 0, true],
        ]
          .map(
            ([x, y, e, dx, dy, b, f, br, ll]) =>
              `<g transform="translate(${x} ${y}) scale(${e})"><g class="gl" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${retraso()}">${globo(b as string, f as string, br as number, ll as boolean, ret)}</g></g>`,
          )
          .join('')
      : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xt0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xt1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="236" y="${y}" class="iv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="236" y="${y}" class="iv xt${i}" opacity="0">${pct(previo)}</text>` : ''}`

  const indicador = `<g class="ind">
<path d="M4 24Q2 18 8 16H244Q252 16 252 24V112Q252 120 244 120H10Q3 120 4 112Z" fill="url(#madera)" stroke="#120b16" stroke-width="2"/>
<path d="M8 68H248" stroke="#120b16" stroke-width="2"/><path d="M16 40C80 37 160 44 238 39M18 94C90 98 170 90 236 95" stroke="#120b16" stroke-opacity=".3" fill="none"/>
<circle cx="14" cy="26" r="2" fill="#120b16"/><circle cx="242" cy="26" r="2" fill="#120b16"/><circle cx="14" cy="110" r="2" fill="#120b16"/><circle cx="242" cy="110" r="2" fill="#120b16"/>
<text x="20" y="49" class="ie">${etq.contexto}</text>${valor(52, s.contexto, s.contextoTxt, 0, fundeC)}
<text x="20" y="101" class="ie">${etq.limite}</text>${valor(104, s.limite, s.limiteTxt, 1, fundeL)}
<path d="M120 22C150 12 178 6 206 2" stroke="#3b4b38" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M200 4c3-3 9-6 13-6c-2 4-7 7-12 8zM190 7c2-4 7-7 11-8c-1 4-5 8-10 10zM181 10c2-4 6-7 10-8c-1 4-5 7-9 9z" fill="#8a5fcf"/><path d="M186 2c-2-3-1-6 2-8c1 3 1 6-1 8z" fill="#8a5fcf"/>
</g>`

  const clawd = s.clawd ? (enTarea(s) ? RAMO_K : '') + CANASTO_SVG + escenaClawd(s, ahoraMs, ev, reglas, CLAWD_GALPON) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#07050e"/><stop offset=".45" stop-color="#140d26"/><stop offset=".78" stop-color="#2b1c44"/><stop offset="1" stop-color="#4d2c58"/></linearGradient>
<radialGradient id="ocaso" cx="1020" cy="600" r="760" gradientTransform="matrix(1 0 0 .26 0 444)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9a4f6c" stop-opacity=".55"/><stop offset=".55" stop-color="#6a3a63" stop-opacity=".22"/><stop offset="1" stop-color="#4d2c58" stop-opacity="0"/></radialGradient>
<linearGradient id="nubeg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1430"/><stop offset="1" stop-color="#5e3557"/></linearGradient>
<linearGradient id="suelo" x1="0" y1="560" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#211830"/><stop offset="1" stop-color="#0f0a16"/></linearGradient>
<linearGradient id="surco" x1="0" y1="600" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2034"/><stop offset="1" stop-color="#150e19"/></linearGradient>
<linearGradient id="mata" x1="0" y1="600" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2638"/><stop offset=".4" stop-color="#232b28"/><stop offset="1" stop-color="#18221b"/></linearGradient>
<linearGradient id="flor" x1="0" y1="600" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4f4475"/><stop offset=".3" stop-color="#553a8a"/><stop offset="1" stop-color="#5e379c"/></linearGradient>
<linearGradient id="rafaga" x1="0" y1="${R(campo(0, 0.165)[1])}" x2="0" y2="${R(campo(0, 0.235)[1])}" gradientUnits="userSpaceOnUse" gradientTransform="rotate(-2.4 ${R(campo(0, 0.2)[0])} ${R(campo(0, 0.2)[1])})"><stop offset="0" stop-color="#e2d3ff" stop-opacity="0"/><stop offset=".5" stop-color="#e2d3ff" stop-opacity=".3"/><stop offset="1" stop-color="#e2d3ff" stop-opacity="0"/></linearGradient>
<radialGradient id="calido" cx="404" cy="592" r="175" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#eea45e"/><stop offset=".2" stop-color="#a9583b"/><stop offset=".6" stop-color="#3f2130"/><stop offset="1" stop-color="#1e121b"/></radialGradient>
<radialGradient id="sombra"><stop offset="0" stop-color="#07040a" stop-opacity=".9"/><stop offset=".6" stop-color="#07040a" stop-opacity=".5"/><stop offset="1" stop-color="#07040a" stop-opacity="0"/></radialGradient>
<linearGradient id="lado" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f2639"/><stop offset="1" stop-color="#1b1421"/></linearGradient><linearGradient id="copa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1529"/><stop offset=".45" stop-color="#140d1d"/></linearGradient>
<linearGradient id="bruma1" x1="0" y1="470" x2="0" y2="610" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4a3866" stop-opacity="0"/><stop offset="1" stop-color="#4a3866" stop-opacity=".55"/></linearGradient>
<linearGradient id="bruma2" x1="0" y1="530" x2="0" y2="610" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3d2f5a" stop-opacity="0"/><stop offset="1" stop-color="#3d2f5a" stop-opacity=".75"/></linearGradient>
<radialGradient id="farol"><stop offset="0" stop-color="#ffd690" stop-opacity=".9"/><stop offset=".4" stop-color="#f2a35a" stop-opacity=".35"/><stop offset="1" stop-color="#f2a35a" stop-opacity="0"/></radialGradient>
<radialGradient id="ventana"><stop offset="0" stop-color="#ffc874" stop-opacity=".55"/><stop offset="1" stop-color="#ffc874" stop-opacity="0"/></radialGradient>
<linearGradient id="teja" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3448"/><stop offset="1" stop-color="#2c1825"/></linearGradient>
<linearGradient id="piedra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3d55"/><stop offset="1" stop-color="#2b2236"/></linearGradient>
<linearGradient id="madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e2e45"/><stop offset="1" stop-color="#271c2e"/></linearGradient>
<radialGradient id="resplandor"><stop offset="0" stop-color="#e59a7a" stop-opacity=".5"/><stop offset="1" stop-color="#e59a7a" stop-opacity="0"/></radialGradient>
<linearGradient id="rojo" x1="0" y1="0" x2="0" y2="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7a0f2a" stop-opacity=".2"/><stop offset=".78" stop-color="#c0263f"/><stop offset=".9" stop-color="#c0263f" stop-opacity=".45"/><stop offset="1" stop-color="#c0263f" stop-opacity="0"/></linearGradient>
<radialGradient id="aplaste"><stop offset="0" stop-color="#cdbdf0" stop-opacity=".55"/><stop offset=".6" stop-color="#a990dc" stop-opacity=".25"/><stop offset="1" stop-color="#a990dc" stop-opacity="0"/></radialGradient>
<linearGradient id="globoS" x1="0" y1="1" x2=".9" y2="0"><stop offset="0" stop-color="#0c0715" stop-opacity="0"/><stop offset=".45" stop-color="#0c0715" stop-opacity=".2"/><stop offset="1" stop-color="#0c0715" stop-opacity=".72"/></linearGradient>
<radialGradient id="globoL" cx="-12" cy="-12" r="22" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb08a" stop-opacity=".32"/><stop offset="1" stop-color="#ffb08a" stop-opacity="0"/></radialGradient>
<radialGradient id="quema" cx="0" cy="2" r="44" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".95"/><stop offset=".4" stop-color="#ffa24e" stop-opacity=".75"/><stop offset="1" stop-color="#e2603a" stop-opacity=".15"/></radialGradient>
<path id="es" d="${ESPIGA}"/>${RAMO}
<clipPath id="tierra"><path d="${SUELO}"/></clipPath>
</defs><style>
.e{fill:#f4eeff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
.nu{animation-name:nu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nu{from{transform:translateX(-40px)}to{transform:translateX(40px)}}
.ll{animation-name:ll;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ll{from{opacity:.75}to{opacity:1}}
.vi{transform-origin:${XV}px ${YV}px;animation-name:vi;animation-timing-function:cubic-bezier(.55,0,.85,.5);animation-iteration-count:infinite}@keyframes vi{0%{transform:scale(.62);opacity:0}20%{opacity:1}78%{opacity:1}100%{transform:scale(4.6);opacity:0}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:rotate(-2deg)}to{transform:rotate(2.6deg)}}
.ss{animation-name:ss;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ss{from{transform:translateX(-1.5px)}to{transform:translateX(1.8px)}}
.mx{animation:mx 2.6s linear 1 both}@keyframes mx{0%{transform:translate(1470px,1030px)}25%{transform:translate(1420px,880px)}50%{transform:translate(1380px,760px)}75%{transform:translate(1284px,640px)}100%{transform:translate(1240px,556px)}}
.my{animation:my .65s ease-in-out 4 alternate both}@keyframes my{from{transform:translate(-12px,8px)}to{transform:translate(12px,-8px)}}
.me{opacity:0;animation:me 2.6s ease-in 1 both}@keyframes me{0%{transform:scale(1.15);opacity:1}82%{opacity:1}100%{transform:scale(.3);opacity:0}}
.mw{animation:mw .11s ease-in-out 24 alternate both}@keyframes mw{from{transform:scaleX(1)}to{transform:scaleX(.25)}}
.cg{opacity:0;animation:cg 2.8s ease-in-out 1}@keyframes cg{40%{opacity:1}100%{opacity:0}}
.gx{animation:gx 2.7s linear 1 both}@keyframes gx{from{transform:translateX(1720px)}to{transform:translateX(-160px)}}
.gy{animation:gy 2.7s 1 both}@keyframes gy{0%{transform:translateY(430px)}45%{transform:translateY(520px)}100%{transform:translateY(330px)}}
.al{animation:al .16s ease-in-out 16 alternate both}@keyframes al{from{transform:scaleY(1)}to{transform:scaleY(-.7)}}
.rr{opacity:0;animation:rr 2.2s 1}@keyframes rr{0%{opacity:0}12%{opacity:.34}30%{opacity:.12}45%{opacity:.26}100%{opacity:0}}
.rg{opacity:0;animation:rg 2.4s ease-out 1}@keyframes rg{0%{opacity:0;transform:translate(260px,-40px) scale(.8)}20%{opacity:1}100%{opacity:0;transform:translate(-520px,30px) scale(1.25)}}
.gs{animation:gs 2.2s ease-out 1 both}
.pc{opacity:0;animation:pc 1.8s linear 1 both}@keyframes pc{0%{transform:rotate(${PEINE.a0}deg);opacity:0}12%{opacity:1}86%{opacity:1}100%{transform:rotate(${PEINE.a1}deg);opacity:0}}
.pn{animation:pn 1.35s ease-in-out 1 both}@keyframes pn{0%{transform:rotate(0)}35%{transform:rotate(-5deg)}70%{transform:rotate(1.2deg)}100%{transform:rotate(0)}}
.po{opacity:0;animation:po 1.35s cubic-bezier(.2,.6,.4,1) 1 both}@keyframes po{0%{opacity:0;transform:translate(0,0) scale(.7)}22%{opacity:1}100%{opacity:0;transform:translate(-64px,-54px) scale(1.45)}}
.gl{opacity:0;animation:gl 3s cubic-bezier(.25,.1,.45,1) 1 both}@keyframes gl{0%{opacity:0;transform:translate(var(--dx),var(--dy))}18%{opacity:1}76%{opacity:1}100%{opacity:0;transform:translate(0,0)}}
.qf{opacity:0;animation:qf 3s linear 1 both}@keyframes qf{0%,10%{opacity:0}16%{opacity:.95}30%{opacity:.8}37%{opacity:.12}50%{opacity:.9}62%{opacity:.75}70%,100%{opacity:0}}@keyframes gs{0%{transform:rotate(0)}22%{transform:rotate(-13deg)}50%{transform:rotate(4deg)}75%{transform:rotate(-2deg)}100%{transform:rotate(0)}}
.ie{font:600 12.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.6px;fill:#c9b6ee}.iv{font:700 24px 'Segoe UI',system-ui,sans-serif;fill:#f4eeff;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/><rect width="1600" height="700" fill="url(#ocaso)"/>${estrellas}
<circle cx="318" cy="292" r="2.4" fill="#fff6e6"/><circle cx="318" cy="292" r="9" fill="#fff6e6" opacity=".12"/>
${globos}
<g class="nu" style="${fase(140, 1, 0, 2)}" fill="url(#nubeg)"><path d="${nube(980, 470, 420, 16)}" opacity=".85"/><path d="${nube(120, 436, 300, 12)}" opacity=".7"/><path d="${nube(1310, 410, 240, 10)}" opacity=".6"/></g>
<path d="M-20 516C60 498 150 486 250 494C350 502 430 530 530 536C640 542 720 528 820 534C920 540 990 530 1080 512C1170 494 1230 474 1320 466C1410 458 1490 468 1560 486C1590 494 1610 494 1640 490V640H-20Z" fill="#2d2449"/><rect y="470" width="1600" height="140" fill="url(#bruma1)"/>
<path d="M-20 548C40 538 110 530 180 534C260 540 320 556 400 562C470 566 540 560 620 566C700 572 760 582 840 584C930 586 1000 576 1080 566C1160 556 1220 550 1290 552C1380 556 1450 548 1520 534C1570 526 1610 526 1640 528V660H-20Z" fill="#221a38"/><rect y="530" width="1600" height="90" fill="url(#bruma2)"/>
<circle cx="168" cy="534" r="1.6" fill="#ffc874"/><circle cx="181" cy="535" r="1.2" fill="#ffc874" opacity=".7"/><circle cx="1458" cy="545" r="1.4" fill="#ffc874" opacity=".8"/>
<g transform="translate(-22 2)">
<path d="M1216 600C1212 572 1214 540 1222 506C1230 540 1233 572 1229 600Z" fill="#130d1d"/><path d="M1400 600C1397 582 1398 560 1404 538C1410 560 1411 582 1408 600Z" fill="#130d1d"/>
<path d="M1238 600V532H1338V600Z" fill="url(#piedra)"/><path d="M1338 600V556H1392V600Z" fill="#2f2639"/>
<path d="M1230 535L1242 518H1334L1346 535Z" fill="url(#teja)"/><path d="M1333 558L1342 546H1390L1398 558Z" fill="url(#teja)"/><path d="M1300 518V508H1308V518Z" fill="#2c1825"/>
<path d="M1230 535H1346M1333 558H1398" stroke="#170d16" stroke-width="2"/>
<path d="M1246 566h18M1270 584h22M1310 552h16M1252 590h12M1350 574h20M1322 590h10" stroke="#231b2d" stroke-width="1.5"/>
<circle cx="1262" cy="554" r="30" fill="url(#ventana)"/><circle cx="1321" cy="584" r="24" fill="url(#ventana)"/>
<path d="M1256 547h12v14h-12Z" fill="#ffcf7a"/><path d="M1262 547v14M1256 554h12" stroke="#7a4a2c" stroke-width="1.2"/>
<path d="M1296 547h11v14h-11Z" fill="#1a1220"/><path d="M1316 578h10v12h-10Z" fill="#f5b862"/><path d="M1284 574h14v26h-14Z" fill="#150e1a"/>
<path d="M1360 572h9v10h-9Z" fill="#1a1220"/>
</g>
${tierra}
<path d="M640 616C648 606 662 604 672 608C684 598 702 600 708 610C724 604 744 606 752 612C770 602 794 604 806 612C822 600 850 600 862 610C884 604 904 606 914 612C930 596 962 596 976 610C996 604 1022 606 1030 614C1052 608 1078 608 1090 616C1110 610 1140 612 1160 618C1170 622 1160 626 1140 626H660C640 626 632 622 640 616Z" fill="#150f20"/>
<path d="M934 612C930 590 934 572 940 556C946 574 949 592 946 612Z" fill="#150f20"/><path d="M952 612C950 598 952 584 956 574C960 586 962 598 960 612Z" fill="#150f20"/>
${GRANERO}
${ramos}
<path d="M403.3 564h1.4v18h-1.4Z" fill="#1d1119"/>${calma(1, `<circle class="ll" style="${fase(3.2, 1, 0, 2)}" cx="404" cy="590" r="44" fill="url(#farol)"/>`)}<path d="M400 584h8l2 3v10h-12v-10Z" fill="#ffe0a0"/><path d="M399 581h10v3h-10ZM398 596h12v2.5h-12Z" fill="#2a1720"/>
${GRANERO_FRENTE}
${calma(0, `<g clip-path="url(#tierra)">${frentes}</g>`)}
${clawd}
${peine}
${matas}
${evento}
${indicador}
</svg>`
}
