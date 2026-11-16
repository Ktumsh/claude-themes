import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(41)

const X0 = 1200
const YB = 940
const H = 640
const Q = 1.4
const D_R = 1250
const D_L = 1375
const CX = 1200
const CY = 332
const K_TRABAJO = 2.4

type P = [number, number]
type Lado = 1 | -1

const redondo = (v: number) => Math.round(v)
const suavizar = (pts: P[], cerrado: boolean) => {
  const m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const f = (p: P) => `${redondo(p[0])} ${redondo(p[1])}`
  if (cerrado) {
    let d = `M${f(m(pts[pts.length - 1]!, pts[0]!))}`
    pts.forEach((p, i) => (d += `Q${f(p)} ${f(m(p, pts[(i + 1) % pts.length]!))}`))
    return d + 'Z'
  }
  let d = `M${f(pts[0]!)}L${f(m(pts[0]!, pts[1]!))}`
  for (let i = 1; i < pts.length - 1; i++) d += `Q${f(pts[i]!)} ${f(m(pts[i]!, pts[i + 1]!))}`
  return d + `L${f(pts[pts.length - 1]!)}`
}

const bez3 = (p: P[], t: number): P => {
  const u = 1 - t
  return [0, 1].map(j => u * u * u * p[0]![j]! + 3 * u * u * t * p[1]![j]! + 3 * u * t * t * p[2]![j]! + t * t * t * p[3]![j]!) as P
}

const zPerfil = (d: number, lado: Lado) => {
  const D = lado > 0 ? D_R : D_L
  return d >= D ? 0 : H * (1 - d / D) ** Q
}
const yPerfil = (d: number, lado: Lado) => YB - zPerfil(d, lado)

function colada(centro: P[], w0: number, w1: number) {
  const N = centro.length - 1
  const muestras = centro.map((c, i) => {
    const a = centro[Math.max(0, i - 1)]!
    const b = centro[Math.min(N, i + 1)]!
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const dx = (b[0] - a[0]) / l
    const dy = (b[1] - a[1]) / l
    const t = i / N
    const w = (w0 + (w1 - w0) * t ** 1.8) * (1 + 0.2 * Math.sin(t * 19))
    return { c, nx: -dy, ny: dx, dx, dy, w, a: n(0.65, 1.35), b: n(0.65, 1.35) }
  })
  const forma = (k0: number, k1: number, fin = 1) => {
    const m = muestras.slice(0, Math.round(N * fin) + 1)
    const k = (i: number) => k0 + ((k1 - k0) * i) / N
    const izq = m.map((s, i) => [s.c[0] + (s.nx * s.w * s.a * k(i)) / 2, s.c[1] + (s.ny * s.w * s.a * k(i)) / 2] as P)
    const der = m.map((s, i) => [s.c[0] - (s.nx * s.w * s.b * k(i)) / 2, s.c[1] - (s.ny * s.w * s.b * k(i)) / 2] as P).reverse()
    const u = m[m.length - 1]!
    const punta: P = [u.c[0] + u.dx * u.w * k(m.length - 1) * 0.6, u.c[1] + u.dy * u.w * k(m.length - 1) * 0.6]
    return suavizar([...izq, punta, ...der], true)
  }
  const costras = Array.from({ length: 2 }, () => {
    const s = muestras[Math.round(n(0.3, 0.95) * N)]!
    const off = n(-0.15, 0.15) * s.w
    const cx = s.c[0] + s.nx * off
    const cy = s.c[1] + s.ny * off
    const ang = (Math.atan2(s.dy, s.dx) * 180) / Math.PI
    return `<ellipse cx="${redondo(cx)}" cy="${redondo(cy)}" rx="${redondo(n(0.15, 0.3) * s.w)}" ry="${redondo(n(0.25, 0.45) * s.w)}" transform="rotate(${redondo(ang + n(-25, 25))} ${redondo(cx)} ${redondo(cy)})"/>`
  }).join('')
  return { borde: forma(1, 1), medio: forma(0.85, 0.5, 0.95), nucleo: forma(0.55, 0.2, 0.55), costras }
}

const meridiano = (u: number, dFin: number, k: number, amp = 0, fase0 = 0): P[] =>
  Array.from({ length: k + 1 }, (_, i) => {
    const t = i / k
    const d = 45 + (dFin - 45) * t ** 1.15
    return [X0 + u * d + amp * Math.sin(t * 7 + fase0) * (0.2 + t), yPerfil(d, u >= 0 ? 1 : -1)] as P
  })

const ESTRELLAS = Array.from({ length: 64 }, () => ({ x: n(0, 1600), y: n(10, 600), r: n(0.5, 1.6), c: Math.floor(r() * 3), d: n(0, 9) }))
const BRASAS = Array.from({ length: 70 }, () => ({ x: n(CX - 14, CX + 14), r: n(1.3, 3.4), dx: n(-90, 420), dy: n(-420, -150), dur: n(3.5, 7.5), d: n(0, 8), c: r() < 0.55 ? 0 : 1 }))
const N_BASE = 28
const HUMO = Array.from({ length: 8 }, () => ({ x: n(-8, 8), r: n(26, 48), dx: n(160, 300), dy: n(-300, -200), dur: n(12, 18), d: n(0, 18) }))

const LOBULOS = Array.from({ length: 50 }, (_, i) => {
  const s = (i + n(0, 1)) / 50
  const col = s < 0.45
  const u = col ? s / 0.45 : (s - 0.45) / 0.55
  const rad = col ? 62 + 40 * u : 70 + 100 * u ** 0.9
  const x = col ? CX + n(-1, 1) * (24 + 50 * u) : CX + 30 + 430 * u ** 1.15 + n(-1, 1) * 50
  const y = col ? 322 - 200 * u + n(-1, 1) * 30 : 124 - 85 * u + n(-1, 1) * (20 + 70 * u)
  const r = rad * n(col ? 0.8 : 0.35, 1.4)
  return {
    x: redondo(x),
    y: redondo(y),
    rx: redondo(r * n(0.9, 1.35)),
    ry: redondo(r * n(0.7, 1)),
    rot: redondo(n(-40, 40)),
    t: 0.02 + 0.55 * s + n(-0.04, 0.04),
    g: s < 0.14 ? 'R' : s < 0.4 ? 'M' : 'G',
    dur: n(5, 9),
    d: n(0, 9),
    o: s + n(-0.2, 0.2),
  }
}).sort((a, b) => b.o - a.o)

const NUBES = Array.from({ length: 15 }, (_, i) => {
  const x = 160 + (i % 5) * 320 + n(-60, 60)
  const y = [90, 250, 420][Math.floor(i / 5)]! + n(-40, 40)
  const t = 0.3 + 0.45 * Math.min(1, Math.hypot(x - CX, (y - CY) * 1.2) / 1400) + n(0, 0.05)
  const blobs = Array.from({ length: 3 }, () => ({ dx: n(-110, 110), dy: n(-40, 40), rx: n(170, 280), ry: n(80, 130) }))
  return { x, y, t, tono: i % 2, blobs, amp: n(14, 42), dur: n(40, 80), d: n(0, 80) }
})

const grupos = <T extends { t: number }>(items: T[], k: number) =>
  Array.from({ length: Math.ceil(items.length / k) }, (_, i) => {
    const g = items.slice(i * k, (i + 1) * k)
    return { t: g.reduce((a, x) => a + x.t, 0) / g.length, g }
  })
const GRUPOS_P = grupos(LOBULOS, 6)
const GRUPOS_N = grupos([...NUBES].sort((a, b) => a.t - b.t), 4)

const PRE = 120
const RIOS = [
  { u: 0.3, dFin: 1150, amp: 60, ph: 0, w1: 110, a: 0.08, b: 0.62, ramas: [[7, 60, 30], [10, -50, 40]] },
  { u: 0.08, dFin: 1100, amp: 48, ph: 2, w1: 100, a: 0.18, b: 0.78, ramas: [[6, 45, 40], [9, -40, 35]] },
  { u: 0.52, dFin: 1000, amp: 56, ph: 4, w1: 96, a: 0.34, b: 0.9, ramas: [[8, 55, 25]] },
  { u: -0.14, dFin: 1100, amp: 44, ph: 1, w1: 92, a: 0.5, b: 0.95, ramas: [[9, -45, 35]] },
].map(rio => {
  const centro = meridiano(rio.u, rio.dFin, 13, rio.amp, rio.ph)
  const d0 = Math.hypot(centro[1]![0] - centro[0]![0], centro[1]![1] - centro[0]![1]) || 1
  const ext: P = [centro[0]![0] - ((centro[1]![0] - centro[0]![0]) / d0) * PRE, centro[0]![1] - ((centro[1]![1] - centro[0]![1]) / d0) * PRE]
  const capas = [colada(centro, 3, rio.w1)]
  for (const [k, dx, dy] of rio.ramas as [number, number, number][]) {
    const o = centro[k]!
    capas.push(colada(Array.from({ length: 5 }, (_, j) => [o[0] + (dx * j) / 4 + n(-4, 4), o[1] + (dy * j) / 4 + n(-3, 3)] as P), 10, 34))
  }
  return {
    a: rio.a,
    b: rio.b,
    eje: suavizar([ext, ...centro], false),
    pre: PRE,
    largo: centro.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - centro[i - 1]![0], p[1] - centro[i - 1]![1]) : 0), 0),
    borde: capas.map(x => x.borde).join(''),
    medio: capas.map(x => x.medio).join(''),
    nucleo: capas[0]!.nucleo,
    costras: capas.map(x => x.costras).join(''),
  }
})

const cerca = [45, 60, 75, 90, 105, 120, 140, 160, 185, 210, 240, 270, 300, 340, 380, 430, 490, 560, 640, 730, 830, 940, 1060, 1180]
const flanco = (lado: Lado) => {
  const D = lado > 0 ? D_R : D_L
  return [...cerca.filter(d => d < D), D].map(d => [X0 + lado * d, yPerfil(d, lado) + (d > 60 ? n(-1.5, 1.5) : 0)] as P)
}
const LADO_I = flanco(-1)
const LADO_D = flanco(1)
const trazo = (pts: P[]) => pts.map(p => `${redondo(p[0])} ${redondo(p[1])}`).join('L')
const CRESTA = 'L1166 325L1182 321L1192 328Q1200 334 1208 328L1220 322L1234 326'
const CONO = `M${X0 - D_L - 60} ${YB + 20}L${trazo([...LADO_I].reverse())}${CRESTA}L${trazo(LADO_D)}L${X0 + D_R + 60} ${YB + 20}V1000H${X0 - D_L - 60}Z`
const BORDE_I = `M${trazo([...LADO_I].filter(p => p[1] < 900).reverse())}`
const BORDE_D = `M${trazo(LADO_D.filter(p => p[1] < 900))}`

const lejana = (() => {
  const pts: P[] = []
  for (let x = -50; x < 1700; x += n(90, 180)) pts.push([x, 872 - n(0, 24)])
  return suavizar(pts, false)
})()

const NIEVE = (() => {
  const sup: P[] = [[X0 - 950, 250], [X0 + 950, 250]]
  const inf: P[] = []
  for (let x = X0 + 940; x >= X0 - 940; x -= 28) {
    const d = Math.abs(x - X0)
    inf.push([x, yPerfil(d, x > X0 ? 1 : -1) + (22 + n(0, 70)) * (1 - d / 500) - 8 * (d / 500)])
  }
  return suavizar([...sup, ...inf], true)
})()

const ARISTAS = Array.from({ length: 14 }, (_, k) => {
  const u = -0.8 + (1.15 * (k + n(0.1, 0.9))) / 14
  const pts = meridiano(u, 1240, 14, 30, k * 1.7)
  const ancho = n(40, 120)
  const out: { d: string; clara: boolean }[] = []
  for (let a = Math.floor(n(0, 4)); a < 13; a += Math.floor(n(2, 4))) {
    const b = Math.min(14, a + Math.floor(n(4, 8)))
    const seg = pts.slice(a, b + 1)
    const m = seg.length - 1
    if (m < 3) continue
    const ancha = (p: P, i: number, lado: number) => {
      const w = (4 + ancho * ((a + i) / 14) ** 1.2) * Math.sin((Math.PI * i) / m) ** 0.6 * n(0.7, 1.3)
      return [p[0] + (lado * w) / 2, p[1]] as P
    }
    const izq = seg.map((p, i) => ancha(p, i, -1))
    const der = seg.map((p, i) => ancha(p, i, 1)).reverse()
    out.push({ d: suavizar([...izq, ...der], true), clara: k % 3 === 1 })
    a = b
  }
  return out
}).flat()

const arbol = (x: number, b: number, h: number, w: number) =>
  `M${x} ${b}L${redondo(x + w * 0.18)} ${redondo(b - h * 0.45)}L${redondo(x + w * 0.5)} ${redondo(b - h)}L${redondo(x + w * 0.82)} ${redondo(b - h * 0.45)}L${redondo(x + w)} ${b}Z`
const BOSQUE = (() => {
  let d = ''
  for (let x = -10; x < 1620; x += n(11, 22)) d += arbol(redondo(x), 952, redondo(n(18, 50)), redondo(n(10, 24)))
  return d
})()
const BOSQUE_FONDO = (() => {
  const pts: P[] = []
  for (let x = -10; x < 1620; x += n(8, 18)) pts.push([redondo(x), redondo(934 - n(0, 22))])
  return `M-10 960L${trazo(pts)}L1620 960Z`
})()

const CHISPAS = Array.from({ length: 26 }, () => ({ x: n(-8, 8), r: n(1.6, 3.6), dx: n(-130, 330), dy: n(-300, -170), d: n(0, 0.8) }))

const grieta = () => {
  let x = n(6, 60)
  let y = n(10, 154)
  let d = `M${x} ${y}`
  for (let i = 0; i < 5; i++) {
    x = Math.min(266, x + n(10, 44))
    y = Math.min(158, Math.max(6, y + n(-26, 26)))
    d += `L${x} ${y}`
  }
  return d
}
const GRIETAS = Array.from({ length: 9 }, grieta)
const BRASA_GRIETAS = [GRIETAS[1]!, GRIETAS[4]!, GRIETAS[7]!]
const MOTAS = Array.from({ length: 34 }, () => `<circle cx="${n(6, 266)}" cy="${n(6, 158)}" r="${n(0.5, 1.2)}" fill="${r() < 0.5 ? '#000' : '#a58c90'}" fill-opacity=".3"/>`).join('')
const TABLA = 'M6 10L40 2L150 6L236 1L268 12L271 70L266 150L232 162L120 158L34 163L4 148L1 80Z'

const ESQUINA = esquina('ind', 192)

const acota = (v: number) => Math.min(1, Math.max(0, v))
const suave = (v: number) => {
  const g = acota(v)
  return g * g * (3 - 2 * g)
}
const avance = (c: number, a: number, b: number) => suave((c - a) / (b - a))
const escalaNube = (l: number, t: number) => suave((l - t) / 0.3)
const opHalo = (c: number) => 0.35 + 0.65 * c
const opLadera = (c: number) => 0.08 + 0.85 * c
const opBase = (c: number) => 0.12 + 0.8 * c
const opTrabajo = (w: number) => 0.6 + 0.4 * w
const revela = (rio: { pre: number; largo: number }, f: number) => acota((rio.pre - 90 + f * (rio.largo + 90)) / (rio.pre + rio.largo))
const lagoY = (c: number) => 0.3 + 0.45 * c

export function volcan(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const muestraC = muestreada(s.contextoMs, ahoraMs)
  const muestraL = muestreada(s.limiteMs, ahoraMs)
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
  const l = unidad(s.limite, 0)
  const lA = unidad(antesL, 0)
  const mueveC = c !== cA
  const mueveL = l !== lA

  const visible = (v: number) => 1 - 0.9 * v
  const es = unionItems(ESTRELLAS.length, visible(l), visible(lA), mueveL)
  if (es.total > es.desde) reglas.push(es.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const estrellas = ESTRELLAS.slice(0, es.total)
    .map((e, i) => {
      const dur = [5, 7, 9][e.c]!
      const html = `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase(dur, 1, e.d)}"/>`
      return i < es.desde ? html : es.sale ? `<g class="xfo" opacity="0">${html}</g>` : `<g class="xfi">${html}</g>`
    })
    .join('')

  const crece = (id: string, i: number, t: number, hijo: string) => {
    const f = escalaNube(l, t)
    const fA = escalaNube(lA, t)
    if (f <= 0 && fA <= 0) return ''
    const anima = f !== fA
    if (anima) reglas.push(muestraL(`${id}${i}`, p => `transform:scale(${escalaNube(mezcla(lA, l, p), t).toFixed(2)})`, 24))
    return `<g${anima ? ` class="${id}${i}"` : ''} style="transform-origin:${CX}px ${CY}px;transform:scale(${f.toFixed(4)})">${hijo}</g>`
  }

  const nubes = GRUPOS_N.map((gr, i) =>
    crece('xk', i, gr.t, gr.g.map(nb => `<g class="dn" style="--a:${nb.amp}px;${fase(nb.dur, 1, nb.d, 2)}">${nb.blobs.map(b => `<ellipse cx="${redondo(nb.x + b.dx)}" cy="${redondo(nb.y + b.dy)}" rx="${redondo(b.rx)}" ry="${redondo(b.ry)}" fill="url(#nb${nb.tono})"/>`).join('')}</g>`).join('')),
  ).join('')

  const penacho = GRUPOS_P.map((gr, i) =>
    crece('xp', i, gr.t, gr.g.map(lb => `<ellipse class="bo" cx="${lb.x}" cy="${lb.y}" rx="${lb.rx}" ry="${lb.ry}" transform="rotate(${lb.rot} ${lb.x} ${lb.y})" fill="url(#lob${lb.g})" style="${fase(lb.dur, 1.8, lb.d, 2)}"/>`).join('')),
  ).join('')

  const humo = HUMO.map(
    h =>
      `<g transform="translate(${CX + h.x} ${CY - 4})"><g class="hu" style="--dx:${h.dx}px;--dy:${h.dy}px;${fase(h.dur, 1.8, h.d)}"><ellipse rx="${h.r}" ry="${redondo(h.r * 0.8)}" fill="url(#nb1)"/><ellipse cy="${redondo(h.r * 0.4)}" rx="${redondo(h.r * 0.75)}" ry="${redondo(h.r * 0.5)}" fill="url(#humol)"/></g></g>`,
  ).join('')

  if (mueveC) reglas.push(pasoC('xn', `opacity:${opBase(cA).toFixed(4)}`), pasoC('xs', `opacity:${opLadera(cA).toFixed(4)}`), pasoC('xh', `opacity:${opHalo(cA).toFixed(4)}`), pasoC('xl', `transform:scaleY(${lagoY(cA).toFixed(4)})`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${opTrabajo(w0).toFixed(4)}`), pasoT('xe', `opacity:${w0.toFixed(3)}`))

  const brasa = (b: (typeof BRASAS)[number]) =>
    `<circle class="br b${b.c}" cx="${b.x}" cy="${CY}" r="${b.r}" style="--dx:${b.dx}px;--dy:${b.dy}px;${fase(b.dur, K_TRABAJO, b.d)}"/>`
  const extras = s.trabajando || hayTrabajo
  const brasas =
    BRASAS.slice(0, N_BASE).map(brasa).join('') +
    (extras ? `<g class="xe" opacity="${w1}"><ellipse cx="${CX}" cy="${CY - 20}" rx="330" ry="210" fill="url(#res)" fill-opacity=".55"/>${BRASAS.slice(N_BASE).map(brasa).join('')}</g>` : '')

  const mascaras: string[] = []
  const coladas = RIOS.map((rio, i) => {
    const f = avance(c, rio.a, rio.b)
    const fA = avance(cA, rio.a, rio.b)
    if (f <= 0 && fA <= 0) return ''
    if (f !== fA) reglas.push(muestraC(`xr${i}`, p => `stroke-dashoffset:${(1 - revela(rio, avance(mezcla(cA, c, p), rio.a, rio.b))).toFixed(3)}`, 20))
    mascaras.push(`<mask id="m${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000"><g filter="url(#borde)"><path class="xr${i}" d="${rio.eje}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${(1 - revela(rio, f)).toFixed(4)}" fill="none" stroke="#fff" stroke-width="260"/></g></mask>`)
    return `<g mask="url(#m${i})"><path d="${rio.borde}" fill="none" stroke="#ff4010" stroke-opacity=".06" stroke-width="46" stroke-linejoin="round"/><path d="${rio.borde}" fill="none" stroke="#ff4010" stroke-opacity=".1" stroke-width="22" stroke-linejoin="round"/><path d="${rio.borde}" fill="#8a1608" stroke="#ff4010" stroke-opacity=".3" stroke-width="6" stroke-linejoin="round"/><path d="${rio.medio}" fill="url(#cmedio)"/><path d="${rio.nucleo}" fill="url(#cnucleo)"/><g fill="#0f0607" fill-opacity=".7">${rio.costras}</g></g>`
  }).join('')

  const lago = `<g class="xl" style="transform-origin:${CX}px 342px;transform:scaleY(${lagoY(c).toFixed(4)})"><path d="M1186 342L1188 322Q1200 312 1212 322L1214 342Z" fill="url(#lago)"/><path class="lk" d="M1192 342L1193 326Q1200 320 1207 326L1208 342Z" fill="#ffd27a" fill-opacity=".7" style="${fase(2.2, K_TRABAJO, 0, 2)}"/></g>`

  const chispas = CHISPAS.map(
    p => `<circle class="fs" cx="${CX + p.x}" cy="${CY}" r="${p.r}" style="--dx:${p.dx}px;--dy:${p.dy}px;animation-delay:${retraso(0.1 + p.d)}"/>`,
  ).join('')
  const bomba = (i: number) => {
    const d = `animation-delay:${retraso(0.07 * i)}`
    return `<g class="bx" style="${d}"><g class="by" style="${d}"><circle class="bm" cx="${CX + 4}" cy="${CY}" r="${(6 - i * 0.65).toFixed(2)}" fill="${i === 0 ? '#ffd58a' : '#ff6a22'}" fill-opacity="${(1 - i * 0.13).toFixed(2)}" style="${d}"/></g></g>`
  }
  const salpicaduras = [-30, -12, 8, 26, 40]
    .map((dx, i) => `<circle class="sp" cx="1464" cy="481" r="${2.2 - (i % 2) * 0.6}" style="--dx:${dx}px;--dy:${-18 - (i % 3) * 8}px;animation-delay:${retraso(2 + i * 0.03)}"/>`)
    .join('')
  const ret = `style="animation-delay:${retraso()}"`
  const evento =
    ev === 'fugaz'
      ? Array.from({ length: 7 }, (_, i) => bomba(i)).join('') + salpicaduras
      : ev === 'cometa'
        ? `<ellipse class="ff" ${ret} cx="${CX}" cy="${CY - 60}" rx="260" ry="190" fill="url(#res)"/><g filter="url(#fuente)"><g class="ft" style="transform-origin:${CX}px ${CY}px;animation-delay:${retraso()}"><path d="M${CX - 14} ${CY + 4}C${CX - 14} ${CY - 62} ${CX - 10} ${CY - 122} ${CX - 3} ${CY - 192}C${CX} ${CY - 212} ${CX + 4} ${CY - 212} ${CX + 7} ${CY - 192}C${CX + 14} ${CY - 122} ${CX + 18} ${CY - 62} ${CX + 18} ${CY + 4}Z" fill="url(#chorro)"/></g></g>${chispas}`
        : ev === 'rayo'
          ? `<g class="rn" ${ret}><ellipse cx="1360" cy="150" rx="260" ry="130" fill="url(#nb0)"/><ellipse cx="1440" cy="200" rx="210" ry="110" fill="url(#nb1)"/><ellipse class="rl" ${ret} cx="1370" cy="170" rx="200" ry="120" fill="url(#chispa)"/></g><rect class="rf" ${ret} width="1600" height="1000" fill="#ffd9c0"/><g fill="none" stroke-linejoin="round"><g class="rb" ${ret}><g filter="url(#brillo)"><polyline points="1300,80 1322,130 1304,136 1338,190 1320,196 1346,250" stroke="#a58bff" stroke-width="9" stroke-opacity=".6"/><polyline points="1322,130 1356,150 1372,190" stroke="#a58bff" stroke-width="7" stroke-opacity=".5"/></g><polyline points="1300,80 1322,130 1304,136 1338,190 1320,196 1346,250" stroke="#f6f2ff" stroke-width="3"/><polyline points="1322,130 1356,150 1372,190" stroke="#f6f2ff" stroke-width="2"/></g><g class="rb" style="animation-delay:${retraso(0.55)}"><g filter="url(#brillo)"><polyline points="1420,110 1406,150 1430,158 1414,205" stroke="#a58bff" stroke-width="8" stroke-opacity=".6"/></g><polyline points="1420,110 1406,150 1430,158 1414,205" stroke="#f6f2ff" stroke-width="2.6"/></g></g>`
          : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const numero = (y: number, t: string, i: number, atributos: string) =>
    `<g${atributos}><text x="250" y="${y + 54}" class="vg" filter="url(#brillo)" style="${fase(3.4, 1, i * 1.3, 2)}">${t}</text><text x="250" y="${y + 54}" class="vn">${t}</text></g>`
  const fila = (y: number, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="24" y="${y + 24}" class="et">${etiqueta}</text>${numero(y, pct(v), i, cruce ? ` class="xi${i}"` : '')}${cruce ? numero(y, pct(previo), i, ` class="xo${i}" opacity="0"`) : ''}`
  const indicador = `<g class="ind"><g transform="scale(.92)"><path d="${TABLA}" fill="url(#basalto)" stroke="#070304" stroke-width="2"/>${MOTAS}<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${GRIETAS.join('')}" stroke="#050203" stroke-width="1.2" stroke-opacity=".45"/><path d="${BRASA_GRIETAS.join('')}" stroke="#ff5a1f" stroke-width="1.2" stroke-opacity=".3"/><path d="M14 80Q90 74 140 82T258 78" stroke="#050203" stroke-width="2" stroke-opacity=".8"/><path d="M14 82Q90 76 140 84T258 80" stroke="#ff6a22" stroke-width=".9" stroke-opacity=".3"/><path d="M8 12L40 5L150 9L236 4L264 14" stroke="#9a868a" stroke-opacity=".3" stroke-width="1.4"/><path d="${TABLA}" stroke="#ff7a3d" stroke-opacity=".16" stroke-width="2"/></g>${fila(14, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC)}${fila(86, etq.limite, s.limite, s.limiteTxt, 1, fundeL)}</g></g>`

  const aristas = ARISTAS.map(a => (a.clara ? `<path d="${a.d}" fill="url(#arista)" fill-opacity=".8"/>` : `<path d="${a.d}" fill="#04050a" fill-opacity=".4"/>`)).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#02030a"/><stop offset=".4" stop-color="#070a1c"/><stop offset=".72" stop-color="#16143a"/><stop offset=".93" stop-color="#2c2148"/></linearGradient>
<linearGradient id="cono" x1="0" y1="300" x2="0" y2="940" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2230"/><stop offset=".4" stop-color="#1a151c"/><stop offset="1" stop-color="#0c0a10"/></linearGradient>
<linearGradient id="flanco" x1="-175" y1="0" x2="2450" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".35" stop-color="#000" stop-opacity=".12"/><stop offset=".52" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
<linearGradient id="arista" x1="0" y1="300" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c4553a" stop-opacity=".35"/><stop offset=".25" stop-color="#5a6486" stop-opacity=".3"/><stop offset="1" stop-color="#2a2a44" stop-opacity=".1"/></linearGradient>
<linearGradient id="nieve" x1="0" y1="250" x2="0" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8aa0c8" stop-opacity=".55"/><stop offset="1" stop-color="#5a6a90" stop-opacity=".2"/></linearGradient>
<linearGradient id="basalto" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2f33"/><stop offset=".5" stop-color="#241b1f"/><stop offset="1" stop-color="#171013"/></linearGradient>
<linearGradient id="cmedio" x1="0" y1="330" x2="0" y2="940" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb040"/><stop offset=".45" stop-color="#ff6a1c"/><stop offset="1" stop-color="#b8300c"/></linearGradient>
<linearGradient id="cnucleo" x1="0" y1="330" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff4c8"/><stop offset="1" stop-color="#ffa840"/></linearGradient>
<linearGradient id="chorro" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#ff9a30"/><stop offset="1" stop-color="#ff4a10" stop-opacity="0"/></linearGradient>
<linearGradient id="lago" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff4a12"/><stop offset=".55" stop-color="#ff8a24"/><stop offset="1" stop-color="#ffc45a"/></linearGradient>
<radialGradient id="lobR" fx=".5" fy=".8"><stop offset="0" stop-color="#d65a30"/><stop offset=".4" stop-color="#8a3a2c"/><stop offset=".75" stop-color="#402428" stop-opacity=".85"/><stop offset="1" stop-color="#2a1c22" stop-opacity="0"/></radialGradient>
<radialGradient id="lobM" fx=".45" fy=".7"><stop offset="0" stop-color="#84483a"/><stop offset=".5" stop-color="#523236"/><stop offset=".8" stop-color="#36292f" stop-opacity=".9"/><stop offset="1" stop-color="#36292f" stop-opacity="0"/></radialGradient>
<radialGradient id="lobG" fx=".42" fy=".35"><stop offset="0" stop-color="#62617f"/><stop offset=".55" stop-color="#413e53"/><stop offset=".85" stop-color="#302c3a" stop-opacity=".95"/><stop offset="1" stop-color="#302c3a" stop-opacity="0"/></radialGradient>
<radialGradient id="res"><stop offset="0" stop-color="#ff9a4a" stop-opacity=".9"/><stop offset=".4" stop-color="#ff5a1f" stop-opacity=".4"/><stop offset="1" stop-color="#ff4a14" stop-opacity="0"/></radialGradient>
<radialGradient id="resn"><stop offset="0" stop-color="#ff5a2a" stop-opacity=".6"/><stop offset=".55" stop-color="#c8250f" stop-opacity=".25"/><stop offset="1" stop-color="#c8250f" stop-opacity="0"/></radialGradient>
<radialGradient id="humol"><stop offset="0" stop-color="#ff6a2a" stop-opacity=".55"/><stop offset=".5" stop-color="#b02a12" stop-opacity=".28"/><stop offset="1" stop-color="#b02a12" stop-opacity="0"/></radialGradient>
<radialGradient id="nb0"><stop offset="0" stop-color="#17151e" stop-opacity=".96"/><stop offset=".6" stop-color="#17151e" stop-opacity=".7"/><stop offset="1" stop-color="#17151e" stop-opacity="0"/></radialGradient>
<radialGradient id="nb1"><stop offset="0" stop-color="#221f2c" stop-opacity=".92"/><stop offset=".6" stop-color="#221f2c" stop-opacity=".66"/><stop offset="1" stop-color="#221f2c" stop-opacity="0"/></radialGradient>
<radialGradient id="chispa"><stop offset="0" stop-color="#e8dcff" stop-opacity=".7"/><stop offset="1" stop-color="#a58bff" stop-opacity="0"/></radialGradient>
<filter id="brillo" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>
<filter id="borde" filterUnits="userSpaceOnUse" x="-100" y="-200" width="1900" height="1400"><feGaussianBlur stdDeviation="40"/></filter>
<filter id="fuente" x="-100%" y="-20%" width="300%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
<path id="conop" d="${CONO}"/>
<clipPath id="conoc"><use href="#conop"/></clipPath>
${mascaras.join('')}
</defs><style>
.e{fill:#dfe6ff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.15}50%{opacity:.8}}
.dn{animation-name:dn;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes dn{from{transform:translateX(calc(var(--a)*-1))}to{transform:translateX(var(--a))}}
.bo{transform-box:fill-box;transform-origin:center;animation-name:bo;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes bo{from{transform:scale(1)}to{transform:scale(1.05)}}
.hu{opacity:0;animation-name:hu;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes hu{0%{transform:translate(0,0) scale(.5);opacity:0}15%{opacity:.9}50%{transform:translate(calc(var(--dx)*.25),calc(var(--dy)*.6)) scale(1.1)}100%{transform:translate(var(--dx),var(--dy)) scale(1.9);opacity:0}}
.br{opacity:0;animation-name:br;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes br{0%{transform:translate(0,0);opacity:0}8%{opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}
.b0{fill:#ffb347}.b1{fill:#ff6a2b}
.pu{animation-name:pu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pu{from{transform:scale(1)}to{transform:scale(1.12)}}
.lk{animation-name:lk;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes lk{from{opacity:.55}to{opacity:1}}
.vg{fill:#ff5a1f;animation-name:vg;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes vg{from{opacity:.5}to{opacity:.95}}
.bx{animation:bx 2.4s linear 1 forwards}@keyframes bx{from{transform:translateX(0)}to{transform:translateX(260px)}}
.by{animation:by 2.4s 1 forwards}@keyframes by{0%{transform:translateY(0);animation-timing-function:cubic-bezier(.15,.6,.4,1)}45%{transform:translateY(-170px);animation-timing-function:cubic-bezier(.6,0,.85,.45)}100%{transform:translateY(149px)}}
.bm{opacity:0;animation:bm 2.4s 1 forwards}@keyframes bm{0%{opacity:0}4%{opacity:1}90%{opacity:1}100%{opacity:0}}
.sp{fill:#ffb347;opacity:0;animation:sp .8s ease-out 1 forwards}@keyframes sp{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.ft{opacity:0;transform:scaleY(0);animation:ft 2.6s 1 forwards}@keyframes ft{0%{transform:scaleY(0);opacity:0}18%{transform:scaleY(1);opacity:1}60%{transform:scaleY(.85);opacity:.9}100%{transform:scaleY(.25);opacity:0}}
.ff{opacity:0;animation:ff 2.6s 1 forwards}@keyframes ff{0%{opacity:0}18%{opacity:.9}70%{opacity:.5}100%{opacity:0}}
.fs{fill:#ffc25a;opacity:0;animation:fs 2.4s 1 forwards}@keyframes fs{0%{opacity:0;transform:translate(0,0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}8%{opacity:1}50%{transform:translate(calc(var(--dx)*.62),var(--dy));animation-timing-function:cubic-bezier(.6,0,.9,.5)}100%{opacity:0;transform:translate(var(--dx),calc(var(--dy)*-.3))}}
.rn{opacity:0;animation:rn 2.4s 1 forwards}@keyframes rn{0%{opacity:0}10%{opacity:1}85%{opacity:.9}100%{opacity:0}}
.rl{opacity:0;animation:rl 1.6s 1 forwards}@keyframes rl{0%{opacity:0}8%{opacity:1}18%{opacity:.1}30%{opacity:.9}55%,100%{opacity:0}}
.rf{opacity:0;animation:rf 1.6s 1 forwards}@keyframes rf{0%{opacity:0}8%{opacity:.2}18%{opacity:0}30%{opacity:.14}50%,100%{opacity:0}}
.rb{opacity:0;animation:rb 1.6s 1 forwards}@keyframes rb{0%{opacity:0}8%{opacity:1}18%{opacity:0}30%{opacity:.85}50%,100%{opacity:0}}
.et{font:600 12.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:2.2px;fill:#a9786a}.vn,.vg{font:700 38px 'Segoe UI',system-ui,sans-serif;text-anchor:end}.vn{fill:#ffc27a}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}${nubes}
<g class="xt" opacity="${opTrabajo(w1).toFixed(4)}"><g class="xn" opacity="${opBase(c).toFixed(4)}"><ellipse cx="${CX}" cy="${CY - 40}" rx="360" ry="220" fill="url(#resn)"/></g></g>
<path d="${lejana}V1000H-50Z" fill="#171a2e"/><path d="${lejana}" fill="none" stroke="#3a3c5e" stroke-opacity=".35" stroke-width="1.5"/>
${penacho}${humo}
${lago}
<use href="#conop" fill="url(#cono)"/>
<g clip-path="url(#conoc)">${aristas}<path d="${NIEVE}" fill="url(#nieve)"/><rect x="-175" y="250" width="2625" height="760" fill="url(#flanco)"/>
<g class="xt" opacity="${opTrabajo(w1).toFixed(4)}"><g class="xs" opacity="${opLadera(c).toFixed(4)}"><ellipse cx="${CX}" cy="480" rx="460" ry="270" fill="url(#res)"/></g></g>
${coladas}</g>
<path d="${BORDE_I}M${BORDE_D.slice(1)}" fill="none" stroke="#ff7a3d" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/>
<path d="M1155 332${CRESTA}L1245 332" fill="none" stroke="#ff7a3d" stroke-opacity=".6" stroke-width="2" stroke-linejoin="round"/>
<g class="xt" opacity="${opTrabajo(w1).toFixed(4)}"><g class="xh" opacity="${opHalo(c).toFixed(4)}"><g class="pu" style="transform-origin:${CX}px ${CY}px;${fase(1.8, K_TRABAJO, 0, 2)}"><ellipse cx="${CX}" cy="${CY - 10}" rx="260" ry="170" fill="url(#res)"/></g></g></g>
${brasas}
<path d="${BOSQUE_FONDO}" fill="#0b0d1a"/><rect y="948" width="1600" height="60" fill="#04050a"/><path d="${BOSQUE}" fill="#04050a"/>
${evento}
${indicador}
</svg>`
}
