import { azar, enCurso, esquina, etiquetas, eventoVigente, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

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
      return d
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
  ...[226, 240, 255, 268, 284, 299, 313, 330, 344, 358, 373, 388].map(x => ({ x: x + n(-2.5, 2.5), y: 574, l: n(22, 29) })),
  ...[230, 246, 262, 277, 293, 309, 324, 340, 355, 368].map(x => ({ x: x + n(-2.5, 2.5), y: 604, l: n(19, 25) })),
].map(b => ({ ...b, g: n(-7, 7) }))

const ramo = (b: (typeof RAMOS)[number]) => `<use href="#rm" transform="translate(${b.x} ${b.y}) rotate(${b.g}) scale(1 ${(b.l / 24).toFixed(2)})"/>`
const RAMO = `<g id="rm"><path d="M0 0V4" stroke="#2a1820"/><path d="M-2 4H2L5 12H-5Z" fill="#33402f"/><path d="M-3.5 6h7v2.4h-7Z" fill="#c9a77a"/><path d="M-5.5 11C-8.5 15-8 20-5.5 24l2-2.4 1.8 3 1.9-2.6 1.9 3 1.8-2.8 1.6 2.2C8 20 8.5 15 5.5 11Z" fill="#4c2f74" stroke="#a785e0" stroke-opacity=".5" stroke-width=".8"/></g>`

const nube = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y}C${x + w * 0.18} ${y - h * 0.9} ${x + w * 0.42} ${y - h * 1.1} ${x + w * 0.6} ${y - h * 0.55}C${x + w * 0.72} ${y - h * 1.2} ${x + w * 0.9} ${y - h * 0.7} ${x + w} ${y - h * 0.1}C${x + w * 0.7} ${y + h * 0.3} ${x + w * 0.3} ${y + h * 0.35} ${x} ${y}Z`

const POLILLA = 'M0 0C-4-7-13-10-15-4C-15 1-8 2 0 0ZM0 0C-3 5-9 9-11 5C-11 2-6 0 0 0Z'
const GOLONDRINA = 'M-14 1C-8-1-3-1 0-2C3-1 6-1 8 0C5 1 2 2 0 2C-2 3-6 7-11 9C-8 5-6 3-5 2C-8 2-11 2-14 1Z'
const ALA = 'M-2-1C-6-8-12-14-22-18C-16-10-10-4-6 1ZM2-1C4-7 8-12 15-16C11-9 8-4 5 0Z'

const ESQUINA = esquina('ind', 122)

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

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const creceC = c !== cA
  const campoHoy = hileras(c)
  const opFlor = (v: number) => (0.22 + 0.78 * v).toFixed(3)
  const opEsp = (v: number) => Math.min(1, Math.max(0, (v - 0.06) * 1.6)).toFixed(3)
  const altoMata = (v: number) => 0.4 + 0.6 * v
  if (creceC) {
    const antes = hileras(cA)
    reglas.push(
      pasoC('xc', `d:path("${antes.cuerpo}")`),
      pasoC('xf', `d:path("${antes.flor}")`),
      pasoC('xb', `d:path("${antes.bandas}")`),
      pasoC('xg', `d:path("${antes.bflor}")`),
      pasoC('xs0', `d:path("${antes.esp[0]}")`),
      pasoC('xs1', `d:path("${antes.esp[1]}")`),
      pasoC('xo', `opacity:${opFlor(cA)}`),
      pasoC('xp', `opacity:${opEsp(cA)}`),
      pasoC('xm', `transform:scaleY(${(altoMata(cA) / altoMata(c)).toFixed(4)})`),
    )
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

  const rafaga = ev === 'rayo'
  const matas = MATAS.map((m, i) => {
    const g = MATAS_SVG[i]!
    const base = `transform-origin:${m.x}px 1012px`
    return `<g${rafaga ? ` class="gs" style="${base};animation-delay:${retraso(0.25)}"` : ''}><g class="xm" style="${base};transform:scaleY(${altoMata(c).toFixed(4)})"><g class="sw" style="${base};${fase(m.dur * 2, K_VIENTO, m.d, 2)}">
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

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#07050e"/><stop offset=".45" stop-color="#140d26"/><stop offset=".78" stop-color="#2b1c44"/><stop offset="1" stop-color="#4d2c58"/></linearGradient>
<radialGradient id="ocaso" cx="1020" cy="600" r="760" gradientTransform="matrix(1 0 0 .26 0 444)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9a4f6c" stop-opacity=".55"/><stop offset=".55" stop-color="#6a3a63" stop-opacity=".22"/><stop offset="1" stop-color="#4d2c58" stop-opacity="0"/></radialGradient>
<linearGradient id="nubeg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1430"/><stop offset="1" stop-color="#5e3557"/></linearGradient>
<linearGradient id="suelo" x1="0" y1="560" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#211830"/><stop offset="1" stop-color="#0f0a16"/></linearGradient>
<linearGradient id="surco" x1="0" y1="600" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2034"/><stop offset="1" stop-color="#150e19"/></linearGradient>
<linearGradient id="mata" x1="0" y1="600" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2638"/><stop offset=".4" stop-color="#232b28"/><stop offset="1" stop-color="#18221b"/></linearGradient>
<linearGradient id="flor" x1="0" y1="600" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4f4475"/><stop offset=".3" stop-color="#553a8a"/><stop offset="1" stop-color="#5e379c"/></linearGradient>
<linearGradient id="rafaga" x1="0" y1="${R(campo(0, 0.165)[1])}" x2="0" y2="${R(campo(0, 0.235)[1])}" gradientUnits="userSpaceOnUse" gradientTransform="rotate(-2.4 ${R(campo(0, 0.2)[0])} ${R(campo(0, 0.2)[1])})"><stop offset="0" stop-color="#e2d3ff" stop-opacity="0"/><stop offset=".5" stop-color="#e2d3ff" stop-opacity=".3"/><stop offset="1" stop-color="#e2d3ff" stop-opacity="0"/></linearGradient>
<radialGradient id="calido" cx="392" cy="598" r="190" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#eea45e"/><stop offset=".22" stop-color="#a9583b"/><stop offset=".6" stop-color="#3f2130"/><stop offset="1" stop-color="#1e121b"/></radialGradient>
<radialGradient id="farol"><stop offset="0" stop-color="#ffd690" stop-opacity=".9"/><stop offset=".4" stop-color="#f2a35a" stop-opacity=".35"/><stop offset="1" stop-color="#f2a35a" stop-opacity="0"/></radialGradient>
<radialGradient id="ventana"><stop offset="0" stop-color="#ffc874" stop-opacity=".55"/><stop offset="1" stop-color="#ffc874" stop-opacity="0"/></radialGradient>
<linearGradient id="teja" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3448"/><stop offset="1" stop-color="#2c1825"/></linearGradient>
<linearGradient id="piedra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3d55"/><stop offset="1" stop-color="#2b2236"/></linearGradient>
<linearGradient id="madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e2e45"/><stop offset="1" stop-color="#271c2e"/></linearGradient>
<radialGradient id="resplandor"><stop offset="0" stop-color="#e59a7a" stop-opacity=".5"/><stop offset="1" stop-color="#e59a7a" stop-opacity="0"/></radialGradient>
<linearGradient id="rojo" x1="0" y1="0" x2="0" y2="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7a0f2a" stop-opacity=".2"/><stop offset=".78" stop-color="#c0263f"/><stop offset=".9" stop-color="#c0263f" stop-opacity=".45"/><stop offset="1" stop-color="#c0263f" stop-opacity="0"/></linearGradient>
<radialGradient id="aplaste"><stop offset="0" stop-color="#cdbdf0" stop-opacity=".55"/><stop offset=".6" stop-color="#a990dc" stop-opacity=".25"/><stop offset="1" stop-color="#a990dc" stop-opacity="0"/></radialGradient>
<path id="es" d="${ESPIGA}"/>${RAMO}
<clipPath id="tierra"><path d="${SUELO}"/></clipPath>
</defs><style>
.e{fill:#f4eeff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
.nu{animation-name:nu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nu{from{transform:translateX(-40px)}to{transform:translateX(40px)}}
.ll{animation-name:ll;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ll{from{opacity:.75}to{opacity:1}}
.vi{transform-origin:${XV}px ${YV}px;animation-name:vi;animation-timing-function:cubic-bezier(.55,0,.85,.5);animation-iteration-count:infinite}@keyframes vi{0%{transform:scale(.62);opacity:0}20%{opacity:1}78%{opacity:1}100%{transform:scale(4.6);opacity:0}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:rotate(-2deg)}to{transform:rotate(2.6deg)}}
.ss{animation-name:ss;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ss{from{transform:translateX(-1.5px)}to{transform:translateX(1.8px)}}
.mx{animation:mx 2.6s linear 1 both}@keyframes mx{0%{transform:translate(1470px,1030px)}25%{transform:translate(1420px,880px)}50%{transform:translate(1380px,760px)}75%{transform:translate(1300px,640px)}100%{transform:translate(1262px,556px)}}
.my{animation:my .65s ease-in-out 4 alternate both}@keyframes my{from{transform:translate(-12px,8px)}to{transform:translate(12px,-8px)}}
.me{opacity:0;animation:me 2.6s ease-in 1 both}@keyframes me{0%{transform:scale(1.15);opacity:1}82%{opacity:1}100%{transform:scale(.3);opacity:0}}
.mw{animation:mw .11s ease-in-out 24 alternate both}@keyframes mw{from{transform:scaleX(1)}to{transform:scaleX(.25)}}
.cg{opacity:0;animation:cg 2.8s ease-in-out 1}@keyframes cg{40%{opacity:1}100%{opacity:0}}
.gx{animation:gx 2.7s linear 1 both}@keyframes gx{from{transform:translateX(1720px)}to{transform:translateX(-160px)}}
.gy{animation:gy 2.7s 1 both}@keyframes gy{0%{transform:translateY(430px)}45%{transform:translateY(520px)}100%{transform:translateY(330px)}}
.al{animation:al .16s ease-in-out 16 alternate both}@keyframes al{from{transform:scaleY(1)}to{transform:scaleY(-.7)}}
.rr{opacity:0;animation:rr 2.2s 1}@keyframes rr{0%{opacity:0}12%{opacity:.34}30%{opacity:.12}45%{opacity:.26}100%{opacity:0}}
.rg{opacity:0;animation:rg 2.4s ease-out 1}@keyframes rg{0%{opacity:0;transform:translate(260px,-40px) scale(.8)}20%{opacity:1}100%{opacity:0;transform:translate(-520px,30px) scale(1.25)}}
.gs{animation:gs 2.2s ease-out 1 both}@keyframes gs{0%{transform:rotate(0)}22%{transform:rotate(-13deg)}50%{transform:rotate(4deg)}75%{transform:rotate(-2deg)}100%{transform:rotate(0)}}
.ie{font:600 12.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.6px;fill:#c9b6ee}.iv{font:700 24px 'Segoe UI',system-ui,sans-serif;fill:#f4eeff;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/><rect width="1600" height="700" fill="url(#ocaso)"/>${estrellas}
<circle cx="318" cy="292" r="2.4" fill="#fff6e6"/><circle cx="318" cy="292" r="9" fill="#fff6e6" opacity=".12"/>
<g class="nu" style="${fase(140, 1, 0, 2)}" fill="url(#nubeg)"><path d="${nube(980, 470, 420, 16)}" opacity=".85"/><path d="${nube(120, 436, 300, 12)}" opacity=".7"/><path d="${nube(1310, 410, 240, 10)}" opacity=".6"/></g>
<path d="M-20 516C60 498 150 486 250 494C350 502 430 530 530 536C640 542 720 528 820 534C920 540 990 530 1080 512C1170 494 1230 474 1320 466C1410 458 1490 468 1560 486C1590 494 1610 494 1640 490V640H-20Z" fill="#2d2449"/>
<path d="M-20 516C60 498 150 486 250 494C350 502 430 530 530 536C640 542 720 528 820 534C920 540 990 530 1080 512C1170 494 1230 474 1320 466C1410 458 1490 468 1560 486C1590 494 1610 494 1640 490" fill="none" stroke="#8c6aa8" stroke-opacity=".3" stroke-width="2"/>
<path d="M-20 548C40 538 110 530 180 534C260 540 320 556 400 562C470 566 540 560 620 566C700 572 760 582 840 584C930 586 1000 576 1080 566C1160 556 1220 550 1290 552C1380 556 1450 548 1520 534C1570 526 1610 526 1640 528V660H-20Z" fill="#221a38"/>
<path d="M-20 548C40 538 110 530 180 534C260 540 320 556 400 562C470 566 540 560 620 566C700 572 760 582 840 584C930 586 1000 576 1080 566C1160 556 1220 550 1290 552C1380 556 1450 548 1520 534C1570 526 1610 526 1640 528" fill="none" stroke="#6a5088" stroke-opacity=".25" stroke-width="1.5"/>
<circle cx="168" cy="534" r="1.6" fill="#ffc874"/><circle cx="181" cy="535" r="1.2" fill="#ffc874" opacity=".7"/><circle cx="1458" cy="545" r="1.4" fill="#ffc874" opacity=".8"/>
<g transform="translate(0 2)">
<path d="M1216 600C1212 572 1214 540 1222 506C1230 540 1233 572 1229 600Z" fill="#130d1d"/><path d="M1400 600C1397 582 1398 560 1404 538C1410 560 1411 582 1408 600Z" fill="#130d1d"/>
<path d="M1238 600V532H1338V600Z" fill="url(#piedra)"/><path d="M1338 600V556H1392V600Z" fill="#2f2639"/>
<path d="M1230 535L1242 518H1334L1346 535Z" fill="url(#teja)"/><path d="M1333 558L1342 546H1390L1398 558Z" fill="url(#teja)"/><path d="M1300 518V508H1308V518Z" fill="#2c1825"/>
<path d="M1230 535H1346M1333 558H1398" stroke="#170d16" stroke-width="2"/><path d="M1242 518H1334" stroke="#7a5270" stroke-opacity=".5"/>
<path d="M1246 566h18M1270 584h22M1310 552h16M1252 590h12M1350 574h20M1322 590h10" stroke="#231b2d" stroke-width="1.5"/>
<circle cx="1262" cy="554" r="30" fill="url(#ventana)"/><circle cx="1321" cy="584" r="24" fill="url(#ventana)"/>
<path d="M1256 547h12v14h-12Z" fill="#ffcf7a"/><path d="M1262 547v14M1256 554h12" stroke="#7a4a2c" stroke-width="1.2"/>
<path d="M1296 547h11v14h-11Z" fill="#1a1220"/><path d="M1316 578h10v12h-10Z" fill="#f5b862"/><path d="M1284 574h14v26h-14Z" fill="#150e1a"/>
<path d="M1360 572h9v10h-9Z" fill="#1a1220"/>
</g>
<path d="M-20 600C60 594 140 588 230 596C320 604 400 612 480 612C560 612 640 606 720 606C820 606 920 604 1000 604C1080 604 1140 600 1200 599C1280 598 1360 599 1420 597C1490 595 1560 590 1640 584V1000H-20Z" fill="url(#suelo)"/>
<path d="M-20 600C60 594 140 588 230 596C320 604 400 612 480 612C560 612 640 606 720 606" fill="none" stroke="#3d2f52" stroke-opacity=".6" stroke-width="1.5"/>
<path d="M980 612C1100 606 1250 604 1420 603C1520 602 1600 598 1640 596V900H980Z" fill="url(#surco)"/>
<path class="xb" d="${campoHoy.bandas}" fill="url(#mata)"/><g class="xo" opacity="${opFlor(c)}"><path class="xg" d="${campoHoy.bflor}" fill="url(#flor)"/></g>
<path d="M1495 646V590M1495 612L1478 592M1497 600L1514 584" stroke="#140d1b" stroke-width="7" stroke-linecap="round"/><ellipse cx="1494" cy="647" rx="40" ry="5" fill="#0d0912" opacity=".8"/>
<path d="M1424 586C1412 574 1418 556 1436 552C1438 534 1460 524 1478 530C1490 514 1520 514 1532 528C1552 522 1574 536 1570 554C1588 562 1586 584 1568 592C1560 604 1536 604 1524 596C1508 606 1484 604 1474 596C1456 604 1430 600 1424 586Z" fill="#140d1d"/>
<path d="M1436 552C1438 534 1460 524 1478 530C1490 514 1520 514 1532 528" fill="none" stroke="#5d4778" stroke-opacity=".45" stroke-width="2"/>
<path d="${SUELO}" fill="url(#surco)"/>
<path d="${CAMINO}" fill="#3d3040"/><path d="${SURCOS}" fill="none" stroke="#2a1f2c" stroke-width="2"/>
<path d="M${xy(campo(-BORDE - 0.6, 0.15))}C640 650 520 660 430 652L424 648C510 652 620 642 ${xy(campo(-BORDE - 0.6, 0.13))}Z" fill="#3a2d3c"/>
<path class="xc" d="${campoHoy.cuerpo}" fill="url(#mata)"/>
<g class="xo" opacity="${opFlor(c)}"><path class="xf" d="${campoHoy.flor}" fill="url(#flor)"/></g>
<g class="xp" opacity="${opEsp(c)}" fill="none" stroke-linecap="round"><g class="ss" style="${fase(5.6, K_VIENTO, 0, 2)}"><path class="xs0" d="${campoHoy.esp[0]}" stroke="#a786e0" stroke-width="3"/></g><g class="ss" style="${fase(4.4, K_VIENTO, 1.3, 2)}"><path class="xs1" d="${campoHoy.esp[1]}" stroke="#9479c8" stroke-width="2"/></g></g>
<path d="M640 616C648 606 662 604 672 608C684 598 702 600 708 610C724 604 744 606 752 612C770 602 794 604 806 612C822 600 850 600 862 610C884 604 904 606 914 612C930 596 962 596 976 610C996 604 1022 606 1030 614C1052 608 1078 608 1090 616C1110 610 1140 612 1160 618C1170 622 1160 626 1140 626H660C640 626 632 622 640 616Z" fill="#150f20"/>
<path d="M934 612C930 590 934 572 940 556C946 574 949 592 946 612Z" fill="#150f20"/><path d="M952 612C950 598 952 584 956 574C960 586 962 598 960 612Z" fill="#150f20"/>
<ellipse cx="318" cy="649" rx="140" ry="8" fill="#0b0711" opacity=".75"/><ellipse cx="330" cy="654" rx="130" ry="14" fill="url(#farol)" opacity=".35"/>
<path d="M214 566H418V641H214Z" fill="url(#calido)"/>
<path d="M232 566V641M251 566V641M267 566V641M288 566V641M306 566V641M327 566V641M345 566V641M362 566V641M383 566V641M401 566V641" stroke="#2a1622" stroke-opacity=".3"/>
<path d="M206 647H426L418 640H214Z" fill="#3a2228"/><path d="M370 628h38v14h-38Z" fill="#24151d"/><path d="M372 628c6-6 12-6 17-2c5-5 12-5 17 0Z" fill="#4a2f70"/>
<path d="M216 574H416M218 604H414" stroke="#1d1119" stroke-width="3"/>
${ramos}
<path d="M404 565V584" stroke="#1d1119" stroke-width="1.5"/><circle class="ll" style="${fase(3.2, 1, 0, 2)}" cx="404" cy="592" r="46" fill="url(#farol)"/><path d="M399 584h10l2 4v10h-14v-10Z" fill="#ffe0a0" stroke="#2a1720" stroke-width="1.5"/>
<path d="M202 647V560h8v87ZM315 647V560h7v87ZM422 647V560h8v87Z" fill="#1a0f17"/><path d="M198 558h236v7H198Z" fill="#1a0f17"/>
<path d="M188 562L444 560L430 524L204 526Z" fill="url(#teja)"/><path d="M226 526L214 561M262 526L254 561M300 525L294 561M338 525L336 561M374 525L377 561M410 524L420 560" stroke="#1a0e16" stroke-opacity=".45"/>
<path d="M188 562L444 560" stroke="#140a12" stroke-width="3"/><path d="M204 526L430 524" stroke="#7a5270" stroke-opacity=".55" stroke-width="1.5"/>
<g clip-path="url(#tierra)">${frentes}</g>
${matas}
${evento}
${indicador}
</svg>`
}
