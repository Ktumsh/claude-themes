import { azar, enCurso, esquina, etiquetas, eventoVigente, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(83)

type P = [number, number]
const f1 = (v: number) => +v.toFixed(1)
const xy = (p: P) => `${f1(p[0])} ${f1(p[1])}`

const LEJANA: P[] = [[-60, 630], [140, 606], [250, 640], [640, 598], [735, 638], [905, 622], [960, 641], [1240, 568], [1375, 634], [1560, 604], [1700, 628]]
const MEDIA: P[] = [[-60, 712], [80, 690], [170, 722], [475, 664], [600, 736], [835, 702], [905, 742], [1050, 722], [1110, 748], [1335, 660], [1470, 734], [1600, 704], [1700, 740]]
const CERCANA: P[] = [[-60, 846], [260, 770], [420, 880], [650, 852], [712, 864], [1112, 736], [1192, 788], [1352, 783], [1392, 790], [1664, 688], [1760, 760]]

const xy0 = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
const subida = (u: number) => (1 - Math.cos(Math.PI * u ** 1.1)) / 2
const bajada = (v: number) => (1 + Math.cos(Math.PI * v ** 0.8)) / 2

function tramo(a: P, b: P, u: number, i: number) {
  const x = a[0] + (b[0] - a[0]) * u
  const y = b[1] < a[1] ? a[1] + (b[1] - a[1]) * subida(u) + 3 * Math.sin(Math.PI * u) * Math.sin(u * 5 + i * 1.7) : b[1] + (a[1] - b[1]) * bajada(u)
  return [x, y] as P
}
const muestras = (a: P, b: P, i: number, paso: number) => {
  const k = Math.max(8, Math.round((b[0] - a[0]) / (b[1] < a[1] ? paso : paso / 2)))
  return Array.from({ length: k + 1 }, (_, j) => tramo(a, b, j / k, i))
}

function suave(pts: P[]) {
  let d = ''
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i]!, pts[i]!, pts[i + 1]!, pts[i + 2] ?? pts[i + 1]!]
    d += `C${xy0([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${xy0([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${xy0(p2)}`
  }
  return d
}

function campo(nodos: P[], paso: number) {
  const pts: P[] = []
  nodos.slice(0, -1).forEach((a, i) => pts.push(...muestras(a, nodos[i + 1]!, i, paso).slice(0, -1)))
  pts.push(nodos[nodos.length - 1]!)
  const H = (x: number) => {
    const i = Math.max(1, pts.findIndex(p => p[0] >= x))
    const [a, b] = [pts[i - 1]!, pts[i]!]
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
  }
  const borde = `M${xy0(pts[0]!)}${suave(pts)}`
  const crestas = nodos.map((p, i) => ({ p, i })).filter(({ i }) => i % 2 === 1)
  let luz = '', lee = ''
  for (const { p, i } of crestas) {
    const [a, b] = [nodos[i - 1]!, nodos[i + 1]!]
    const W = muestras(a, p, i - 1, paso), S = muestras(p, b, i, paso)
    const D = Math.max(34, (b[1] - p[1]) * 1.7 + 12), kx = D * (0.24 + ((i * 7) % 5) * 0.03)
    const E: P = [p[0] - kx, p[1] + D]
    const c1: P = [p[0] + D * 0.26, p[1] + D * 0.24], c2: P = [p[0] - kx * 0.1, p[1] + D * 0.72]
    const filo = `C${xy0(c1)} ${xy0(c2)} ${xy0(E)}`
    const fondo = W.map(([x, y], j) => {
      const u = j / (W.length - 1)
      return [x - kx * u, y + D * u ** 1.4] as P
    }).reverse()
    luz += `<path d="M${xy0(W[0]!)}${suave(W)}${filo}L${xy0(fondo[0]!)}${suave(fondo)}Z"/>`
    const pie: P = [b[0] + D * 0.15, p[1] + D * 1.25]
    lee += `<path d="M${xy0(p)}${suave(S)}Q${xy0([b[0] + D * 0.2, (b[1] + pie[1]) / 2])} ${xy0(pie)}Q${xy0([(pie[0] + E[0]) / 2, pie[1] + D * 0.1])} ${xy0(E)}C${xy0(c2)} ${xy0(c1)} ${xy0(p)}Z"/>`
  }
  return { H, borde, cuerpo: `${borde}L1700 1010L-60 1010Z`, luz, lee, crestas: crestas.map(c => c.p) }
}

const CAMPOS = [campo(LEJANA, 24), campo(MEDIA, 22), campo(CERCANA, 20)]
const ESTILO = [
  { base: ['#4d2446', '#24112a'], luz: '#c8686a', rim: '#ffb58a', lee: '#1d0c22' },
  { base: ['#44203a', '#1c0d1d'], luz: '#d77e62', rim: '#ffbc8a', lee: '#180915' },
  { base: ['#4e2830', '#170a10'], luz: '#e3955f', rim: '#ffc794', lee: '#16080e' },
]
const HZ = CAMPOS[0]!.H(364)
const CRESTAS = CAMPOS.flatMap((c, capa) => c.crestas.map(p => ({ p, capa })))

function mancha(rx: number, ry: number, k = 8, var0 = 0.72, var1 = 0.5) {
  const p = Array.from({ length: k }, (_, i) => {
    const a = (i / k) * Math.PI * 2, f = var0 + r() * var1
    return [Math.cos(a) * rx * f, Math.sin(a) * ry * f] as P
  })
  const m = (i: number): P => [(p[i % k]![0] + p[(i + 1) % k]![0]) / 2, (p[i % k]![1] + p[(i + 1) % k]![1]) / 2]
  let d = `M${xy(m(0))}`
  for (let i = 1; i <= k; i++) d += `Q${xy(p[i % k]!)} ${xy(m(i))}`
  return `${d}Z`
}

const ESTRELLAS = Array.from({ length: 34 }, (_, i) => {
  const x = i % 3 === 0 ? n(620, 1580) : n(0, 1600)
  const y = x > 120 && x < 640 ? n(10, 160) : n(10, 330)
  return { x, y, r: n(0.5, 1.6), c: i % 3, d: n(0, 9) }
})

const NUBES = Array.from({ length: 10 }, (_, i) => {
  const x0 = i < 6 ? n(-120, 760) : n(980, 1560), y = n(452, 572), w = n(160, 420), h = n(4, 11)
  const a = n(0.15, 0.35), b = n(0.55, 0.75)
  return `<path d="M${x0} ${y}C${f1(x0 + w * a)} ${f1(y - h * 1.2)} ${f1(x0 + w * (a + 0.12))} ${f1(y - h * 1.5)} ${f1(x0 + w * 0.5)} ${f1(y - h * 0.9)}C${f1(x0 + w * b)} ${f1(y - h * 1.4)} ${f1(x0 + w * 0.88)} ${f1(y - h * 0.7)} ${f1(x0 + w)} ${f1(y + n(-3, 3))}C${f1(x0 + w * 0.7)} ${f1(y + h * 0.45)} ${f1(x0 + w * 0.3)} ${f1(y + h * 0.3)} ${x0} ${y}Z"/>`
}).join('')

const PLUMA = 'M0 0C24-5 58-9 96-20C134-30 176-31 222-42C182-20 136-8 90-2C56 2 26 4 0 2Z'
const PLUMAS = [
  [2, 1112, 1.1, true], [1, 475, 0.9, true], [0, 1240, 0.75, true],
  [2, 260, 1.2, false], [1, 1335, 1, false], [1, 835, 0.8, false], [1, 1050, 0.7, false], [0, 640, 0.7, false], [0, 905, 0.65, false], [0, 1560, 0.7, false],
  [2, 1112, 0.9, false], [1, 475, 1.1, false], [2, 260, 0.85, false], [1, 1335, 0.8, false],
].map(([capa, x, e, base]) => {
  const cr = CAMPOS[capa as number]!.crestas.find(p => p[0] === x)!
  return { capa: capa as number, x: cr[0], y: cr[1], e: e as number, base: base as boolean, dur: n(3.2, 5.4), d: n(0, 6) }
})

const ONDAS = Array.from({ length: 16 }, (_, i) => {
  const x = i % 3 === 0 ? n(-40, 300) : i % 3 === 1 ? n(560, 1000) : n(1180, 1560)
  const L = n(50, 130), y0 = CAMPOS[2]!.H(x) + n(14, 110), b = n(5, 11)
  return `M${x} ${f1(y0)}q${f1(L * 0.45)} ${f1(-b)} ${f1(L)} ${f1(n(-3, 5))}`
}).join('')

const RACHAS = Array.from({ length: 12 }, (_, i) => {
  const x = i % 2 ? n(0, 380) : n(1150, 1520)
  const y = CAMPOS[2]!.H(x + 100) + n(6, 70)
  return { x, y: f1(y), l: n(140, 260), dur: n(2.6, 4.2), d: n(0, 5) }
})

const POZO: P = [1320, 789]
const LECHO = mancha(100, 15, 10, 0.88, 0.2)
const HUMEDO = mancha(110, 17, 10, 0.9, 0.18)
const AGUA = mancha(90, 12, 10, 0.9, 0.16)
const GRIETAS = Array.from({ length: 9 }, () => {
  const x = n(-70, 70), y = n(-7, 7)
  return `M${x} ${y}l${n(-9, 9)} ${n(-3, 3)}l${n(-8, 8)} ${n(-2, 3)}`
}).join('')
const BRILLOS = Array.from({ length: 6 }, () => `M${n(-74, 20)} ${n(-7, 8)}h${n(8, 30)}`).join('')
const JUNCOS = [-98, -88, -76, 72, 86, 99, -40, 30]
  .map((dx, i) => {
    const x = POZO[0] + dx, y = POZO[1] + (Math.abs(dx) > 60 ? n(-5, 3) : 12)
    return Array.from({ length: 5 }, (_, j) => {
      const h = n(9, 22), lado = (j - 2) * 2.2 + n(-1.5, 1.5)
      return `M${f1(x + j * 2.4 - 5)} ${f1(y)}q${f1(lado * 0.3)} ${f1(-h * 0.6)} ${f1(lado * 1.6 + (i % 2 ? 3 : -3))} ${f1(-h)}`
    }).join('')
  })
  .join('')

type Palma = { x: number; h: number; lean: number; e: number; dur: number; d: number }
const PALMAS: Palma[] = [
  { x: 1236, h: 176, lean: -26, e: 1, dur: 7.4, d: 0 },
  { x: 1410, h: 142, lean: 18, e: 0.86, dur: 6.6, d: 2.1 },
  { x: 1470, h: 104, lean: 34, e: 0.72, dur: 5.8, d: 3.7 },
]
const bez = (a: P, c: P, b: P, t: number): P => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]

function palma(p: Palma) {
  const raiz: P = [p.x, CAMPOS[2]!.H(p.x) + 3]
  const cima: P = [p.x + p.lean, raiz[1] - p.h]
  const ctl: P = [p.x + p.lean * 0.05, raiz[1] - p.h * 0.55]
  const K = 14
  const izq: P[] = [], der: P[] = []
  for (let j = 0; j <= K; j++) {
    const t = j / K
    const [x, y] = bez(raiz, ctl, cima, t)
    const [x2, y2] = bez(raiz, ctl, cima, Math.min(1, t + 0.01))
    const [x1, y1] = bez(raiz, ctl, cima, Math.max(0, t - 0.01))
    const L = Math.hypot(x2 - x1, y2 - y1)
    const nx = -(y2 - y1) / L, ny = (x2 - x1) / L
    const w = (5.5 - 2.4 * t + (t < 0.08 ? (0.08 - t) * 30 : 0)) * p.e
    izq.push([x - nx * w, y - ny * w])
    der.push([x + nx * w, y + ny * w])
  }
  const tronco = `M${izq.map(xy).join('L')}L${der.reverse().map(xy).join('L')}Z`
  const anillos = Array.from({ length: 11 }, (_, j) => {
    const t = 0.1 + j * 0.078 + n(-0.015, 0.015)
    const [x, y] = bez(raiz, ctl, cima, t)
    const w = (5.5 - 2.4 * t) * p.e
    return `M${f1(x - w)} ${f1(y + 1)}q${f1(w)} ${f1(-2.6)} ${f1(w * 2)} 0`
  }).join('')
  const angulos = [-172, -150, -128, -104, -84, -62, -38, -14, 8, 154].map(a => a + n(-8, 8))
  const hojas = angulos
    .map(a => {
      const L = n(70, 104) * p.e
      const rad = (a * Math.PI) / 180
      const cae = L * (0.22 + 0.5 * Math.abs(Math.cos(rad)))
      const tip: P = [cima[0] + Math.cos(rad) * L, cima[1] + Math.sin(rad) * L * 0.75 + cae]
      const ct: P = [cima[0] + Math.cos(rad) * L * 0.6, cima[1] + Math.sin(rad) * L * 0.6 - L * 0.12]
      const W = L * 0.13
      const sup: P[] = [], inf: P[] = []
      const M = 15
      for (let j = 0; j <= M; j++) {
        const t = j / M
        const [x, y] = bez(cima, ct, tip, t)
        const [xa, ya] = bez(cima, ct, tip, Math.min(1, t + 0.02))
        const [xb, yb] = bez(cima, ct, tip, Math.max(0, t - 0.02))
        const ll = Math.hypot(xa - xb, ya - yb)
        let nx = -(ya - yb) / ll, ny = (xa - xb) / ll
        if (ny > 0) [nx, ny] = [-nx, -ny]
        const w = W * Math.sin(Math.PI * Math.min(1, t * 1.08 + 0.04)) ** 0.6
        sup.push([x + nx * w * 0.35, y + ny * w * 0.35])
        const q = j % 2 ? 1.35 : 0.3
        inf.push([x - nx * w * q + (j % 2 ? (xa - xb) / ll * w * 0.6 : 0), y - ny * w * q + (j % 2 ? (ya - yb) / ll * w * 0.6 : 0)])
      }
      return `<path d="M${sup.map(xy).join('L')}L${inf.reverse().map(xy).join('L')}Z"/>`
    })
    .join('')
  const monticulo = `M${f1(raiz[0] - 22 * p.e)} ${f1(raiz[1] + 2)}Q${f1(raiz[0])} ${f1(raiz[1] - 7 * p.e)} ${f1(raiz[0] + 24 * p.e)} ${f1(raiz[1] + 2)}Z`
  return { tronco, anillos, hojas, cima, monticulo }
}
const COPAS = PALMAS.map(palma)

function haboob() {
  let s = ''
  for (let k = 0; k < 9; k++) {
    const y = -30 - k * 38, x = 30 + (k * 37) % 50 + k * 6
    s += `<path d="${mancha(46 + k * 6, 30 + k * 3)}" transform="translate(${x} ${y})" fill="${k % 3 === 0 ? '#b8683e' : '#9a5232'}" fill-opacity=".9"/>`
  }
  for (let k = 0; k < 10; k++) {
    const x = 120 + k * 90 + n(-20, 20), y = -330 - n(0, 50) + k * 4
    s += `<path d="${mancha(70 + n(0, 40), 40 + n(0, 20))}" transform="translate(${f1(x)} ${f1(y)})" fill="${k % 2 ? '#7c3a26' : '#8e4630'}"/>`
  }
  return `<path d="M20 20C0-120 40-260 120-330L1100-380V20Z" fill="#6a3020"/>${s}<path d="M60 20C40-120 80-240 150-300L1100-330V20Z" fill="#4e2016" fill-opacity=".7"/>`
}
const HABOOB = haboob()

const BANDADA = [[0, 0, 1], [24, 12, 0.85], [46, 22, 0.75], [20, -14, 0.9], [44, -24, 0.7], [72, 30, 0.65], [66, -6, 0.6]].map(([x, y, e], i) => ({ x: x!, y: y!, e: e!, d: i * 0.07 }))
const RAYOS = Array.from({ length: 14 }, (_, i) => {
  const a = (-180 + (i * 360) / 14 + n(-6, 6)) * (Math.PI / 180)
  const L = n(110, 240), w = n(3, 7)
  const c = Math.cos(a), s = Math.sin(a)
  return `M${f1(c * 66 - s * w)} ${f1(s * 66 + c * w)}L${f1(c * (66 + L))} ${f1(s * (66 + L))}L${f1(c * 66 + s * w)} ${f1(s * 66 - c * w)}Z`
}).join('')

const ZIGZAG = (y: number, dir: number) => {
  let d = `M20 ${y}`
  for (let x = 20; x < 228; x += 10) d += `L${x + 5} ${y - 6 * dir}L${x + 10} ${y}`
  return d
}
const FLECOS = Array.from({ length: 30 }, (_, i) => `M${21 + i * 7} 109v${n(6, 11)}`).join('')
const ESQUINA = esquina('ind', 158)
const K_VIENTO = 2.4

const t9 = (c: number) => c / 0.9
const solEn = (c: number): P => [320 + 44 * t9(c), 330 + (HZ - 330) * t9(c)]
const rojo = (c: number) => Math.min(1, t9(c))
const angulo = (c: number) => 2 + 24 * Math.max(0, 1 - t9(c))
const luzDe = (c: number) => 1 - 0.8 * Math.min(1, t9(c))
const estrellasDe = (c: number) => Math.min(1, Math.max(0, (c - 0.3) / 0.6))
const pozoDe = (l: number) => 1 - 0.84 * l
const verdeDe = (l: number) => Math.max(0, 1 - 1.1 * l)

export function ocaso(s: Estado, ahoraMs: number): string {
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
  const mueveC = c !== cA
  const l = unidad(s.limite, 0)
  const lA = unidad(antesL, 0)
  const mueveL = l !== lA

  const [sx, sy] = solEn(c)
  const rj = rojo(c)
  if (mueveC) {
    const [ax, ay] = solEn(cA)
    reglas.push(
      pasoC('xso', `transform:translate(${f1(ax)}px,${f1(ay)}px)`),
      pasoC('xrj', `opacity:${rojo(cA).toFixed(3)}`),
      pasoC('xor', `opacity:${(1 - rojo(cA)).toFixed(3)}`),
      pasoC('xlu', `opacity:${luzDe(cA).toFixed(3)}`),
    )
  }
  const posSol = `style="transform:translate(${f1(sx)}px,${f1(sy)}px)"`

  const NE = ESTRELLAS.length
  const es = unionItems(NE, estrellasDe(c), estrellasDe(cA), mueveC)
  if (es.total > es.desde) reglas.push(es.sale ? pasoC('sfo', 'opacity:1') : pasoC('sfi', 'opacity:0'))
  const estrellas = ESTRELLAS.slice(0, es.total)
    .map((e, i) => {
      const html = `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase([5, 7, 9][e.c]!, 1, e.d)}"/>`
      return i < es.desde ? html : es.sale ? `<g class="sfo" opacity="0">${html}</g>` : `<g class="sfi">${html}</g>`
    })
    .join('')

  const th = angulo(c)
  const sombras = ['', '', '']
  CRESTAS.forEach((k, i) => {
    if (mueveC) reglas.push(pasoC(`xh${i}`, `transform:rotate(${angulo(cA).toFixed(2)}deg)`))
    sombras[k.capa] += `<g transform="translate(${xy(k.p)})"><path class="xh${i}" style="transform:rotate(${th.toFixed(2)}deg)" d="M0 0C500 6 1100 30 1900 64V1400H1300Z"/></g>`
  })

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  const plumas = ['', '', '']
  const plumasExtra = ['', '', '']
  PLUMAS.forEach(p => {
    const html = `<g transform="translate(${p.x} ${p.y - 1})"><g class="pm" style="${fase(p.dur, K_VIENTO, p.d)}"><path d="${PLUMA}" transform="scale(${p.e})" fill="url(#pm)" filter="url(#fp)"/></g></g>`
    if (p.base) plumas[p.capa] += html
    else if (extras) plumasExtra[p.capa] += html
  })
  const rachas = extras
    ? conFundido(RACHAS.map(a => `<g transform="translate(${a.x} ${a.y})"><g class="ra" style="${fase(a.dur, K_VIENTO, a.d)}"><path d="M0 0C${f1(a.l * 0.3)}-3 ${f1(a.l * 0.7)}-5 ${a.l}-2" stroke="url(#rg)" stroke-width="2.2" fill="none" stroke-linecap="round"/></g></g>`).join(''))
    : ''

  const capas = CAMPOS.map((k, i) => {
    const st = ESTILO[i]!
    return `<use href="#d${i}" fill="url(#b${i})"/><g clip-path="url(#k${i})"><g class="xlu" opacity="${luzDe(c).toFixed(3)}"><g fill="url(#l${i})" filter="url(#fl)">${k.luz}</g>${i === 2 ? `<path d="${ONDAS}" stroke="#ffc794" stroke-opacity=".16" stroke-width="1.2" fill="none"/>` : ''}<path d="${k.borde}" fill="none" stroke="${st.rim}" stroke-opacity=".55" stroke-width="1.6"/></g><g fill="url(#e${i})" filter="url(#fe)">${k.lee}</g><g fill="url(#so)" opacity=".62" filter="url(#fs)">${sombras[i]}</g></g>${plumas[i]}${conFundido(plumasExtra[i]!)}`
  })

  const pz = pozoDe(l)
  const ve = verdeDe(l)
  if (mueveL) reglas.push(pasoL('xpo', `transform:scale(${pozoDe(lA).toFixed(4)})`), pasoL('xve', `opacity:${verdeDe(lA).toFixed(3)}`))
  const palmas = PALMAS.map((p, i) => {
    const k = COPAS[i]!
    return `<path d="${k.monticulo}" fill="#2a1418"/><path d="${k.tronco}" fill="url(#tr)"/><path d="${k.anillos}" stroke="#1a0c0c" stroke-opacity=".55" stroke-width="1.1" fill="none"/><g class="sw" style="transform-origin:${f1(k.cima[0])}px ${f1(k.cima[1])}px;${fase(p.dur * 2, K_VIENTO, p.d, 2)}"><use href="#h${i}" fill="#6e4a2c"/><g class="xve" opacity="${ve.toFixed(3)}"><use href="#h${i}" fill="url(#vd)"/></g><circle cx="${f1(k.cima[0])}" cy="${f1(k.cima[1] + 2)}" r="${f1(5 * p.e)}" fill="#2a1810"/></g>`
  }).join('')
  const oasis = `<g transform="translate(${xy(POZO)})"><path d="${HUMEDO}" fill="#2e1714"/><path d="${LECHO}" fill="#1f0f0e"/><path d="${GRIETAS}" stroke="#0c0506" stroke-width="1" fill="none"/></g>
<g class="xpo" style="transform-origin:${POZO[0]}px ${POZO[1]}px;transform:scale(${pz.toFixed(4)})"><g transform="translate(${xy(POZO)})"><path d="${AGUA}" fill="url(#ag)"/><g class="bri" style="${fase(6, 1, 0, 2)}"><path d="${BRILLOS}" stroke="#ffc98e" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/></g></g></g>
<use href="#jn" stroke="#7a5634"/><g class="xve" opacity="${ve.toFixed(3)}"><use href="#jn" stroke="#4f7a3e"/></g>${palmas}`

  const ret = `style="animation-delay:${retraso()}"`
  const aves = BANDADA.map(b => `<g transform="translate(${b.x} ${b.y}) scale(${b.e})"><g class="al" style="animation-delay:${retraso(b.d)}"><path d="M-12 2Q-6-6 0 0Q6-6 12 2"/></g></g>`).join('')
  const evCielo = ev === 'fugaz' ? `<g class="bv" ${ret}><g fill="none" stroke="#14050d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${aves}</g></g>` : ''
  const evSol =
    ev === 'cometa'
      ? `<g class="xso" ${posSol}><circle class="gv" ${ret} r="190" fill="url(#gv)"/><path class="gr" ${ret} d="${RAYOS}" fill="url(#gr)"/><g class="gc" ${ret}><path d="M-50-28A57 57 0 0 1 50-28" stroke="#9dffc6" stroke-width="9" fill="none" stroke-linecap="round" filter="url(#fp)"/><path d="M-44-33A57 57 0 0 1 44-33" stroke="#eafff2" stroke-width="3" fill="none" stroke-linecap="round"/></g></g>`
      : ''
  const evPolvo = ev === 'rayo' ? `<g transform="translate(1030 770)"><g class="hb" ${ret}><g filter="url(#fh)">${HABOOB}</g></g></g>` : ''
  const evTinte = ev === 'rayo' ? `<rect class="ht" ${ret} x="640" width="960" height="1000" fill="url(#ht)"/>` : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="226" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="226" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const estaca = (x: number, y0: number) => `<path d="M${x - 4} ${y0 + 3}Q${x} ${y0 - 3} ${x + 4} ${y0 + 3}L${x + 4.6} 158H${x - 4.6}Z" fill="url(#es)"/>`
  const indicador = `<g class="ind">${estaca(12, -2)}${estaca(240, 3)}
<path d="M-26 158C-12 146 34 143 52 158ZM206 158C220 147 262 145 276 158Z" fill="#3a1e24"/><path d="M-18 152C-4 145 30 144 44 152M214 152C228 146 258 146 268 152" stroke="#c98a5e" stroke-opacity=".35" stroke-width="1.4" fill="none"/>
<path d="M14 9L22 15M238 13L230 19M14 106L22 104M238 108L230 105" stroke="#d6b07a" stroke-width="1.8" stroke-linecap="round"/>
<path d="M20 14Q126 21 232 18L231 108Q126 113 21 106Z" fill="url(#te)" stroke="#1e0912" stroke-width="1.2"/>
<path d="M22 19Q126 26 230 23V32Q126 35 22 28ZM22 92Q126 96 230 94V103Q126 107 22 101Z" fill="#250b17"/>
<path d="${ZIGZAG(29, 1)}${ZIGZAG(93, -1)}" stroke="#d99a4c" stroke-width="1.6" fill="none" stroke-linejoin="round"/>
<path d="M30 64H222" stroke="#d99a4c" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="2 5"/>
<path d="${FLECOS}" stroke="#d9a05a" stroke-opacity=".8" stroke-width="1.6" stroke-linecap="round"/>
<text x="30" y="53" class="et">${etq.contexto}</text>${valor(56, s.contexto, s.contextoTxt, 0, fundeC)}<text x="30" y="84" class="et">${etq.limite}</text>${valor(87, s.limite, s.limiteTxt, 1, fundeL)}</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="ca" x1="0" y1="0" x2="0" y2="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#170a20"/><stop offset=".4" stop-color="#2b1034"/><stop offset=".64" stop-color="#4e1a3e"/><stop offset=".8" stop-color="#8a3446"/><stop offset=".9" stop-color="#cf6040"/><stop offset="1" stop-color="#f08a4a"/></linearGradient>
<linearGradient id="cb" x1="0" y1="0" x2="0" y2="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0c0612"/><stop offset=".42" stop-color="#1a0a22"/><stop offset=".66" stop-color="#36102c"/><stop offset=".82" stop-color="#6c1a2c"/><stop offset=".92" stop-color="#a42a2a"/><stop offset="1" stop-color="#c8402e"/></linearGradient>
<radialGradient id="ga"><stop offset="0" stop-color="#ffae6a" stop-opacity=".5"/><stop offset=".5" stop-color="#f07a50" stop-opacity=".18"/><stop offset="1" stop-color="#f07a50" stop-opacity="0"/></radialGradient>
<radialGradient id="gb"><stop offset="0" stop-color="#ff5a3a" stop-opacity=".5"/><stop offset=".5" stop-color="#c8302a" stop-opacity=".18"/><stop offset="1" stop-color="#c8302a" stop-opacity="0"/></radialGradient>
<radialGradient id="ha"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".6"/><stop offset=".35" stop-color="#ff9a5c" stop-opacity=".22"/><stop offset="1" stop-color="#ff9a5c" stop-opacity="0"/></radialGradient>
<radialGradient id="sa" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#fff4cc"/><stop offset=".6" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffa050"/></radialGradient>
<radialGradient id="sb" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#ffc49a"/><stop offset=".6" stop-color="#ff7448"/><stop offset="1" stop-color="#e2402c"/></radialGradient>
<linearGradient id="na" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3462" stop-opacity=".25"/><stop offset="1" stop-color="#ffa07a" stop-opacity=".8"/></linearGradient>
<linearGradient id="nb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a1838" stop-opacity=".3"/><stop offset="1" stop-color="#d8464a" stop-opacity=".75"/></linearGradient>
${ESTILO.map((k, i) => `<linearGradient id="b${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.base[0]}"/><stop offset=".4" stop-color="${k.base[1]}"/></linearGradient><linearGradient id="l${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.luz}" stop-opacity=".9"/><stop offset="1" stop-color="${k.luz}" stop-opacity="0"/></linearGradient><linearGradient id="e${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.lee}" stop-opacity=".8"/><stop offset=".55" stop-color="${k.lee}" stop-opacity=".55"/><stop offset="1" stop-color="${k.lee}" stop-opacity="0"/></linearGradient><path id="d${i}" d="${CAMPOS[i]!.cuerpo}"/><clipPath id="k${i}"><use href="#d${i}"/></clipPath>`).join('')}
<linearGradient id="pm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffcf9a" stop-opacity=".85"/><stop offset=".55" stop-color="#f0a878" stop-opacity=".35"/><stop offset="1" stop-color="#f0a878" stop-opacity="0"/></linearGradient>
<linearGradient id="rg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6c08a" stop-opacity="0"/><stop offset=".4" stop-color="#f6c08a" stop-opacity=".55"/><stop offset="1" stop-color="#f6c08a" stop-opacity="0"/></linearGradient>
<linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8865a"/><stop offset=".45" stop-color="#9a3a4a"/><stop offset="1" stop-color="#2e1230"/></linearGradient>
<linearGradient id="tr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5236"/><stop offset=".45" stop-color="#3e2218"/><stop offset="1" stop-color="#22100e"/></linearGradient>
<linearGradient id="vd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d8c46"/><stop offset="1" stop-color="#2c4e2c"/></linearGradient>
<linearGradient id="te" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a2a3a"/><stop offset="1" stop-color="#3e1626"/></linearGradient>
<linearGradient id="es" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a3a"/><stop offset="1" stop-color="#3a2216"/></linearGradient>
<radialGradient id="gv"><stop offset="0" stop-color="#b8ffd6" stop-opacity=".8"/><stop offset=".35" stop-color="#5cf0a0" stop-opacity=".35"/><stop offset="1" stop-color="#2cc87a" stop-opacity="0"/></radialGradient>
<radialGradient id="gr" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="300"><stop offset=".2" stop-color="#d4ffe6" stop-opacity=".9"/><stop offset="1" stop-color="#6cf0a8" stop-opacity="0"/></radialGradient>
<linearGradient id="ht" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a2416" stop-opacity="0"/><stop offset=".55" stop-color="#5a2416" stop-opacity=".3"/><stop offset="1" stop-color="#5a2416" stop-opacity=".62"/></linearGradient>
<linearGradient id="so" x1="0" y1="0" x2="0" y2="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#12060f"/><stop offset=".45" stop-color="#12060f"/><stop offset="1" stop-color="#12060f" stop-opacity="0"/></linearGradient>
<filter id="fp" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="2.4"/></filter>
<filter id="fn" x="-10%" y="-100%" width="120%" height="300%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="fl" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="3"/></filter><filter id="fs" filterUnits="userSpaceOnUse" x="-100" y="400" width="1800" height="700"><feGaussianBlur stdDeviation="7"/></filter><filter id="fe" filterUnits="userSpaceOnUse" x="-100" y="400" width="1800" height="700"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="fh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
<g id="nu">${NUBES}</g>
${COPAS.map((k, i) => `<g id="h${i}">${k.hojas}</g>`).join('')}
<path id="jn" d="${JUNCOS}" fill="none" stroke-width="1.3" stroke-linecap="round"/>
</defs><style>
.e{fill:#ffe9d6;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
.hl{animation-name:hl;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes hl{from{transform:scale(.93)}to{transform:scale(1.07)}}
.nd{animation-name:nd;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nd{from{transform:translateX(-26px)}to{transform:translateX(26px)}}
.pm,.ra{animation-timing-function:linear;animation-iteration-count:infinite}.pm{animation-name:pm}.ra{animation-name:ra}
@keyframes pm{0%{opacity:0;transform:translate(0,0) scale(.35,.6)}30%{opacity:.85}100%{opacity:0;transform:translate(70px,-16px) scale(1.05,1)}}
@keyframes ra{0%{opacity:0;transform:translateX(0)}35%{opacity:1}100%{opacity:0;transform:translateX(190px)}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:rotate(-2.6deg)}to{transform:rotate(2.6deg)}}
.bri{animation-name:bri;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes bri{from{opacity:.35}to{opacity:1}}
.bv{opacity:0;animation:bv 2.7s linear 1 both}@keyframes bv{0%{opacity:0;transform:translate(1700px,560px) scale(1.7)}8%{opacity:1}75%{opacity:1}100%{opacity:0;transform:translate(1060px,400px) scale(.7)}}
.al{animation:al .3s ease-in-out 9 alternate both}@keyframes al{from{transform:scaleY(1)}to{transform:scaleY(-.55)}}
.gv{opacity:0;animation:gv 2.6s ease-out 1 both}@keyframes gv{0%{opacity:0;transform:scale(.5)}25%{opacity:1;transform:scale(1)}55%{opacity:.75}100%{opacity:0;transform:scale(1.25)}}
.gr{opacity:0;animation:gr 2.6s ease-out 1 both}@keyframes gr{0%{opacity:0;transform:scale(.45) rotate(0)}30%{opacity:.95}100%{opacity:0;transform:scale(1.15) rotate(14deg)}}
.gc{opacity:0;animation:gc 2.6s 1 both}@keyframes gc{0%{opacity:0}18%,50%{opacity:1}100%{opacity:0}}
.hb{opacity:0;animation:hb 2.8s 1 both}@keyframes hb{0%{opacity:0;transform:translateX(720px);animation-timing-function:cubic-bezier(.2,.6,.3,1)}15%{opacity:.95}62%{opacity:.9;transform:translateX(0)}100%{opacity:0;transform:translateX(-60px)}}
.ht{opacity:0;animation:ht 2.8s 1 both}@keyframes ht{0%{opacity:0}35%,62%{opacity:1}100%{opacity:0}}
.et{font:600 12px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.6px;fill:#f1d9bc}.va{font:800 22px 'Segoe UI',system-ui,sans-serif;fill:#fff2df;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#ca)"/><rect class="xrj" width="1600" height="1000" fill="url(#cb)" opacity="${rj.toFixed(3)}"/>
${estrellas}
<ellipse class="xor" cx="380" cy="640" rx="820" ry="250" fill="url(#ga)" opacity="${(1 - rj).toFixed(3)}"/><ellipse class="xrj" cx="380" cy="640" rx="820" ry="230" fill="url(#gb)" opacity="${rj.toFixed(3)}"/>
<g class="xso" ${posSol}><g class="hl" style="${fase(14, 1, 0, 2)}"><circle r="210" fill="url(#ha)"/></g><circle r="56" fill="url(#sa)"/><circle class="xrj" r="56" fill="url(#sb)" opacity="${rj.toFixed(3)}"/></g>
<g class="nd" style="${fase(160, 1, 0, 2)}" filter="url(#fn)"><g class="xor" opacity="${(1 - rj).toFixed(3)}"><use href="#nu" fill="url(#na)"/></g><g class="xrj" opacity="${rj.toFixed(3)}"><use href="#nu" fill="url(#nb)"/></g></g>
${evSol}${evCielo}
${capas[0]}${capas[1]}${evPolvo}${capas[2]}
${rachas}${oasis}${evTinte}
${indicador}
</svg>`
}
