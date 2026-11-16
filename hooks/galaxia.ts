import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(83)
for (let i = 0; i < 12; i++) r()

type V = [number, number]
const q = (v: number) => +v.toFixed(1)
const pt = ([x, y]: V) => `${Math.round(x)} ${Math.round(y)}`
const g = () => (r() + r() + r() - 1.5) / 1.5
const sm = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const elige = <T>(l: T[]) => l[Math.floor(r() * l.length)]!

function suave(p: V[]) {
  const k = p.length
  let d = `M${pt(p[0]!)}`
  for (let i = 0; i < k; i++) {
    const [a, b, c, e] = [p[(i - 1 + k) % k]!, p[i]!, p[(i + 1) % k]!, p[(i + 2) % k]!]
    d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
  }
  return d + 'Z'
}

function mancha(cx: number, cy: number, rx: number, ry: number, rot: number, jit = 0.25, k = 9) {
  const [co, si] = [Math.cos(rot), Math.sin(rot)]
  return suave(
    Array.from({ length: k }, (_, i): V => {
      const a = (2 * Math.PI * i) / k
      const f = 1 + (r() - 0.5) * 2 * jit
      const [x, y] = [rx * f * Math.cos(a), ry * f * Math.sin(a)]
      return [cx + x * co - y * si, cy + x * si + y * co]
    }),
  )
}

type Pto = { x: number; y: number; sw: number; c: string }
const CELDA = 320
function puntos(l: Pto[]) {
  const grupos = new Map<string, Pto[]>()
  for (const p of l) {
    const k = `${p.c}|${p.sw}|${Math.floor(p.x / CELDA)}|${Math.floor(p.y / CELDA)}`
    grupos.set(k, [...(grupos.get(k) ?? []), p])
  }
  return [...grupos.entries()]
    .map(([k, ps]) => {
      const [c, sw] = k.split('|') as [string, string]
      return `<path d="${ps.map(p => `M${Math.round(p.x)} ${Math.round(p.y)}h0`).join('')}" stroke="${c}" stroke-width="${sw}" stroke-opacity="${+sw < 1.5 ? 0.6 : 0.88}" stroke-linecap="round"/>`
    })
    .join('')
}

const CENTRO: V = [1170, 380]
const NEB_M: V = [290, 300]
const NEB_A: V = [1300, 725]
const SUPERNOVA: V = [1345, 545]
const PLANO = 0.5
const INCLINACION = -20
const K_GIRO = 10
const K_ESTRELLAS = 1.8

const ESTRELLAS_LEJOS = puntos(
  Array.from({ length: 230 }, () => ({ x: n(0, 1600), y: n(0, 1000), sw: r() < 0.7 ? 0.9 : r() < 0.7 ? 1.3 : 1.8, c: elige(['#e8e0ff', '#bcd0ff', '#ffe8c8', '#e8e0ff']) })),
)
const ESTRELLAS_MEDIAS = Array.from({ length: 40 }, (_, i) => ({ x: n(0, 1600), y: n(0, 1000), r: n(0.9, 1.9), c: elige(['#ffffff', '#bcd4ff', '#ffe4b8', '#ffffff']), dur: [5, 7, 9][i % 3]!, d: n(0, 9) }))
const ESTRELLAS_FIJAS = puntos(Array.from({ length: 60 }, () => ({ x: n(0, 1600), y: n(0, 1000), sw: n(2, 3.2), c: elige(['#ffffff', '#bcd4ff', '#ffe4b8', '#ffffff']) })))
const ESTRELLAS_BRILLO = Array.from({ length: 40 }, () => ({ x: n(0, 1600), y: n(0, 1000), s: n(0.55, 1.3), c: elige(['#ffffff', '#cfe0ff', '#ffe3c0']), dur: n(4, 8), d: n(0, 8) }))
  .filter(e => Math.hypot(e.x - CENTRO[0], e.y - CENTRO[1]) > 190)
  .slice(0, 12)
const GALAXIAS_LEJANAS = [
  { x: 96, y: 520, rx: 30, ry: 9, a: 28 },
  { x: 1530, y: 150, rx: 24, ry: 7, a: -22 },
  { x: 700, y: 905, rx: 20, ry: 6, a: 12 },
]
  .map(e => `<ellipse cx="${e.x}" cy="${e.y}" rx="${e.rx}" ry="${e.ry}" transform="rotate(${e.a} ${e.x} ${e.y})" fill="url(#lej)"/>`)
  .join('')

const FUGAZ_POS: V = [NEB_M[0] + 34, NEB_M[1] + 14]

const JOVENES = Array.from({ length: 44 }, (_, i) => {
  const a = i % 2 ? 0.25 : -0.45
  const [x, y] = [g() * 85, g() * 45]
  return {
    k: i % 2,
    x: q(x * Math.cos(a) - y * Math.sin(a)),
    y: q(x * Math.sin(a) + y * Math.cos(a)),
    r: n(1.4, 3.4),
    c: elige(i % 2 ? ['#d6f0ff', '#ffffff', '#a8f0e8'] : ['#ffd6f0', '#ffffff', '#e8c0ff']),
    dur: n(3, 7),
    d: n(0, 9),
  }
})

const ZONA = 'x="-200" y="-150" width="400" height="300"'
const ruido = (id: string, freq: string, oct: number, semilla: number, color: string, alfa: string, tabla: string) =>
  `<filter id="${id}" filterUnits="userSpaceOnUse" ${ZONA} color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${semilla}"/><feColorMatrix type="matrix" values="${color} ${alfa}"/><feComponentTransfer><feFuncA type="table" tableValues="${tabla}"/></feComponentTransfer></filter>`
const ALFA = '2.6 0 0 0 -0.6'
const FILTROS_NEB =
  ruido('nm1', '0.006 0.009', 3, 11, '0.9 0 0 0 0.4  0 0.55 0 0 0  0 0 0.8 0 0.3', ALFA, '0 0 0 0.15 0.5 0.85 1') +
  ruido('nm2', '0.02 0.02', 2, 12, '0 0 0 0 1  0 0.3 0 0 0.55  0 0 0 0 0.9', '0 3 0 0 -1.1', '0 0 0.3 0.9 1') +
  ruido('nm3', '0.004 0.016', 2, 13, '0 0 0 0 0.07  0 0 0 0 0.04  0 0 0 0 0.14', '3.2 0 0 0 -1.5', '0 1') +
  ruido('na1', '0.006 0.009', 3, 21, '0.25 0 0 0 0  0 0.75 0 0 0.25  0 0 0.5 0 0.55', ALFA, '0 0 0 0.15 0.5 0.85 1') +
  ruido('na2', '0.02 0.02', 2, 22, '0 0 0 0 0.55  0 0 0 0 0.95  0 0 0 0 1', '0 3 0 0 -1.1', '0 0 0.3 0.9 1') +
  ruido('na3', '0.004 0.016', 2, 23, '0 0 0 0 0.04  0 0 0 0 0.05  0 0 0 0 0.12', '3.2 0 0 0 -1.5', '0 1')
const mascara = (id: string, el: [number, number, number, number, number][]) =>
  `<mask id="${id}" maskUnits="userSpaceOnUse" ${ZONA}><g filter="url(#bm)" fill="#fff">${el.map(([x, y, rx, ry, a]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g></mask>`
const MASCARAS_NEB =
  mascara('mm', [[-30, 10, 125, 62, -28], [40, -20, 100, 52, 18], [-60, -30, 75, 40, -50]]) +
  mascara('ma', [[20, 0, 130, 58, 15], [-50, 25, 90, 52, -25], [60, 30, 80, 44, 40]])
const NUBES = ['m', 'a'].map(k => `<g mask="url(#m${k})"><rect ${ZONA} fill="#000" filter="url(#n${k}1)"/><rect ${ZONA} fill="#000" opacity=".5" filter="url(#n${k}3)"/><rect ${ZONA} fill="#000" opacity=".35" filter="url(#n${k}2)"/></g>`)

const B = 0.33
const R0 = 70
const R1 = 480
const T1 = Math.log(R1 / R0) / B
const radio = (t: number) => R0 * Math.exp(B * t)

function marca(t: number, a: number, desvio = 0): V {
  const th = t + a * Math.PI
  const rr = radio(t)
  const [cx, sx] = [Math.cos(th), Math.sin(th)]
  const [tx, ty] = [B * rr * cx - rr * sx, B * rr * sx + rr * cx]
  const l = Math.hypot(tx, ty)
  return [rr * cx - (ty / l) * desvio, (rr * sx + (tx / l) * desvio) * (0.5 + 0.5 * sm(rr, 80, 210))]
}
const ancho = (t: number) => {
  const u = t / T1
  return (0.3 * radio(t) + 14) * sm(u, 0, 0.08) * (1 - sm(u, 0.7, 1))
}
function poligono(a: number, esc: number, desvio: number, t0 = 0, t1 = T1, paso = 0.22, punta = false) {
  const [izq, der]: [V[], V[]] = [[], []]
  for (let t = t0; t <= t1 + 1e-6; t += paso) {
    const w = (ancho(t) * esc * (punta ? sm(t - t0, 0, 0.5) * sm(t1 - t, 0, 0.5) : 1)) / 2
    izq.push(marca(t, a, desvio * ancho(t) + w))
    der.push(marca(t, a, desvio * ancho(t) - w))
  }
  return `M${izq.map(pt).join('L')}L${der.reverse().map(pt).join('L')}Z`
}

const BRAZOS = [0, 1]
const tramos = (esc: number, k: number, desvio: number, o0: number) =>
  BRAZOS.flatMap(a =>
    Array.from({ length: k }, (_, i) => {
      const [u0, u1] = [(i / k) * T1 - 0.3, ((i + 1) / k) * T1 + 0.3]
      return `<path d="${poligono(a, esc, desvio + (r() - 0.5) * 0.18, Math.max(0, u0), Math.min(T1, u1), 0.2, true)}" fill-opacity="${q(o0 * (0.3 + 0.7 * r()))}"/>`
    }),
  ).join('')
const BRILLO_HALO = tramos(2.8, 5, 0, 0.26)
const BRILLO_ANCHO = tramos(1.6, 6, 0.02, 0.4)
const BRILLO_FINO = tramos(0.6, 8, -0.06, 0.55)
const tangente = (t: number, a: number) => {
  const [p, p2] = [marca(t - 0.05, a), marca(t + 0.05, a)]
  return Math.atan2(p2[1] - p[1], p2[0] - p[0])
}
const ESTRELLAS_BRAZOS = puntos(
  BRAZOS.flatMap(a => {
    const color = (t: number) => ((t < T1 * 0.38 ? r() < 0.75 : r() < 0.12) ? elige(['#ffe6b0', '#fff1d0', '#ffd9a0']) : elige(['#cfe0ff', '#ffffff', '#d9c8ff', '#b8d4ff']))
    const tam = () => (r() < 0.1 ? 3.2 : r() < 0.55 ? 2.2 : 1.4)
    const sueltas = Array.from({ length: 100 }, () => {
      const t = Math.min(T1 * 0.99, 0.06 + T1 * r() ** 1.15)
      const [x, y] = marca(t, a, g() * ancho(t) * 0.7)
      return { x, y, sw: tam(), c: color(t) }
    })
    const grupos = Array.from({ length: 20 }, () => {
      const t = Math.min(T1 * 0.98, T1 * (0.1 + 0.85 * r() ** 1.1))
      const [x, y] = marca(t, a, g() * ancho(t) * 0.5)
      const sd = n(5, 12)
      return Array.from({ length: Math.round(n(4, 9)) }, () => ({ x: x + g() * sd, y: y + g() * sd * 0.7, sw: tam(), c: color(t) }))
    }).flat()
    return [...sueltas, ...grupos]
  }),
)
const POLVO = BRAZOS.flatMap(a =>
  Array.from({ length: 11 }, () => {
    const t = T1 * (0.12 + 0.8 * r())
    const [x, y] = marca(t, a, ancho(t) * (0.3 + 0.25 * r()))
    const k = 0.6 + radio(t) / 300
    return `<path d="${mancha(x, y, n(14, 44) * k, n(4, 9) * k, tangente(t, a) + (r() - 0.5) * 0.5, 0.4, 6)}" fill-opacity="${n(0.25, 0.4)}"/>`
  }),
).join('')
const HII = BRAZOS.flatMap(a =>
  Array.from({ length: 10 }, () => {
    const t = T1 * (0.25 + 0.7 * r())
    const [x, y] = marca(t, a, ancho(t) * (0.1 + 0.35 * r()))
    const ang = (tangente(t, a) * 180) / Math.PI
    const s = (3 + r() * 6) * (0.5 + radio(t) / 300)
    const una = (dx: number, dy: number, k: number) =>
      `<ellipse cx="${q(x + dx)}" cy="${q(y + dy)}" rx="${q(s * k)}" ry="${q(s * k * (0.4 + r() * 0.5))}" transform="rotate(${q(ang)} ${q(x + dx)} ${q(y + dy)})" fill="url(#hii)"/>`
    return una(0, 0, 1) + (r() < 0.5 ? una(n(-14, 14), n(-5, 5), 0.55) : '') + `<circle cx="${q(x)}" cy="${q(y)}" r="1.3" fill="#fff0f8"/>`
  }),
).join('')
const CUMULOS = BRAZOS.flatMap(a =>
  Array.from({ length: 12 }, () => {
    const t = T1 * (0.12 + 0.82 * r())
    const [x, y] = marca(t, a, g() * ancho(t) * 0.4)
    return `<circle cx="${q(x)}" cy="${q(y)}" r="${q(n(4, 12) * (0.6 + radio(t) / 400))}" fill="url(#cu)"/>`
  }),
).join('')
const ESTRELLAS_DISCO = puntos(
  Array.from({ length: 170 }, () => {
    const rr = Math.min(R1 - 20, -190 * Math.log(1 - 0.985 * r()))
    const a = r() * 2 * Math.PI
    return { x: rr * Math.cos(a), y: rr * Math.sin(a), sw: r() < 0.15 ? 2.2 : 1.4, c: elige(['#e8dcff', '#ffe9cc', '#cfdcff']) }
  }),
)
const POLVO_DISCO =
  Array.from({ length: 6 }, () => {
    const [rr, a] = [n(40, 340), r() * 2 * Math.PI]
    return `<path d="${mancha(rr * Math.cos(a), rr * Math.sin(a), n(55, 120), n(35, 80), r() * 3, 0.3)}" fill="#4a2f6a" fill-opacity=".28"/>`
  }).join('') +
  Array.from({ length: 4 }, () => {
    const [rr, a] = [n(60, 320), r() * 2 * Math.PI]
    return `<path d="${mancha(rr * Math.cos(a), rr * Math.sin(a), n(45, 95), n(28, 60), r() * 3, 0.3)}" fill="#0e0a1c" fill-opacity=".3"/>`
  }).join('')

const ANILLO = mancha(0, 0, 24, 22, 0, 0.05, 10)
const DESTELLO = 'M0-9L1.3-1.3L9 0L1.3 1.3L0 9L-1.3 1.3L-9 0L-1.3-1.3Z'
const PUAS = 'M0-125L4-4L125 0L4 4L0 125L-4 4L-125 0L-4-4Z'

const opDisco = (c: number) => 1 - 0.5 * sm(c, 0.12, 0.8)
const opBrazos = (c: number) => sm(c, 0.06, 0.7)
const opCaliente = (c: number) => sm(c, 0.15, 0.9)
const escNucleo = (c: number) => 0.5 + 0.6 * c
const escNebulosa = (e: number) => 0.45 + 0.7 * e
const opNebulosa = (e: number) => 0.22 + 0.78 * e

const PW = 300
const PH = 142
const MARCO = 'M18 0H292L300 8V124L282 142H8L0 134V18Z'
const INTERIOR = 'M21 5H290L295 10V122L280 137H11L5 131V20Z'
const ESQUINA = esquina('ind', PH + 30)

function fila(y: number, etiqueta: string, v: number | null, antes: number | null, txtAntes: number | null, i: number, mueve: boolean, funde: boolean, grad: string) {
  const f = (x: number | null) => Math.max(0.001, Math.min(1, (x ?? 0) / 100)).toFixed(4)
  const ticks = Array.from({ length: 11 }, (_, k) => 18 + k * 26.4)
  const cruce = funde && pct(v) !== pct(txtAntes)
  return `<text x="18" y="${y}" class="rot">${etiqueta}</text>
<text x="282" y="${y + 6}" class="val${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="282" y="${y + 6}" class="val xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}
<path d="${ticks.map(x => `M${q(x)} ${y + 11}v3`).join('')}" stroke="#8fe9ff" stroke-opacity=".45"/>
<rect x="18" y="${y + 16}" width="264" height="8" fill="#fff" fill-opacity=".06" stroke="#b48cff" stroke-opacity=".4"/>
<rect${mueve ? ` class="xb${i}"` : ''} x="18" y="${y + 16}" width="264" height="8" fill="url(#${grad})" style="transform-origin:18px ${y + 16}px;transform:scaleX(${f(v)})"/>
<path d="${ticks.slice(1, 10).map(x => `M${q(x)} ${y + 16}v8`).join('')}" stroke="#0a0820" stroke-opacity=".85"/>`
}

export function galaxia(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const muestra = muestreada(s.contextoMs, ahoraMs)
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
  const mueveCtx = c !== cA
  const op = (nombre: string, f: (c: number) => number) => {
    if (mueveCtx) reglas.push(muestra(nombre, p => `opacity:${q(f(mezcla(cA, c, p)))}`))
    return mueveCtx ? ` class="${nombre}"` : ''
  }
  const visible = (f: (c: number) => number) => Math.max(f(c), f(cA)) > 0.002
  if (mueveCtx) reglas.push(muestra('xn', p => `transform:scale(${escNucleo(mezcla(cA, c, p)).toFixed(4)})`))

  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)
  const mueveE = E !== Ea
  if (mueveE) reglas.push(pasoL('xe', `transform:scale(${escNebulosa(Ea).toFixed(4)});opacity:${opNebulosa(Ea).toFixed(4)}`))

  const dist = (x: number, y: number) => Math.hypot(x - CENTRO[0], y - CENTRO[1])
  const parpadeo = (x: number, y: number, html: string) => (ev === 'rayo' ? `<g class="pk" style="animation-delay:${retraso((dist(x, y) / 1300) * 2.2)}">${html}</g>` : html)

  const sobreNebulosa = (x: number, y: number) => [NEB_M, NEB_A].some(([cx, cy]) => Math.abs(x - cx) < 240 && Math.abs(y - cy) < 190)
  const titila = (x: number, y: number, dur: number, d: number) => (sobreNebulosa(x, y) ? ' opacity=".65"' : ` class="e" style="${fase(dur, K_ESTRELLAS, d)}"`)
  const medias = ESTRELLAS_MEDIAS.map(e => parpadeo(e.x, e.y, `<circle${titila(e.x, e.y, e.dur, e.d)} cx="${e.x}" cy="${e.y}" r="${e.r}" fill="${e.c}"/>`)).join('')
  const brillantes = ESTRELLAS_BRILLO.map(e =>
    parpadeo(e.x, e.y, `<g${titila(e.x, e.y, e.dur, e.d)} transform="translate(${e.x} ${e.y}) scale(${e.s})"><circle r="12" fill="url(#gl)"/><path d="${DESTELLO}" fill="${e.c}"/></g>`),
  ).join('')

  const NJ = JOVENES.length
  const jv = unionItems(NJ, E, Ea, mueveE)
  if (jv.total > jv.desde) reglas.push(jv.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const jovenes = (k: number) =>
    JOVENES.slice(0, jv.total)
      .map((j, i) => {
        if (j.k !== k) return ''
        const estrella = `<g><circle cx="${j.x}" cy="${j.y}" r="${j.r * 3.5}" fill="url(#gl)" fill-opacity=".5"/><circle cx="${j.x}" cy="${j.y}" r="${j.r}" fill="${j.c}"/></g>`
        return i < jv.desde ? estrella : jv.sale ? `<g class="xfo" opacity="0">${estrella}</g>` : `<g class="xfi">${estrella}</g>`
      })
      .join('')
  const nebulosa = (k: number, [cx, cy]: V, desfase: number) => {
    return `<g transform="translate(${cx} ${cy})"><g class="nb" style="${fase(76, 1, desfase, 2)}"><g${mueveE ? ' class="xe"' : ''} style="transform:scale(${escNebulosa(E).toFixed(4)})" opacity="${opNebulosa(E).toFixed(4)}">${NUBES[k]}${jovenes(k)}</g></g></g>`
  }

  const nucleo = `<g transform="translate(${CENTRO[0]} ${CENTRO[1]}) rotate(${INCLINACION})"><g${mueveCtx ? ' class="xn"' : ''} style="transform:scale(${escNucleo(c).toFixed(4)})"><g transform="scale(1 .62)">
<ellipse rx="170" ry="120" fill="url(#n0)"/><ellipse cx="26" cy="-8" rx="92" ry="26" transform="rotate(12 26 -8)" fill="url(#n1)" fill-opacity=".4"/>
<g${op('xk', opCaliente)} opacity="${opCaliente(c).toFixed(4)}"><ellipse rx="108" ry="70" transform="rotate(-6)" fill="url(#n1)" fill-opacity=".85"/><ellipse rx="62" ry="42" fill="url(#n1)"/><ellipse rx="30" ry="20" fill="url(#n2)"/></g></g></g></g>`

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xw', `opacity:${w0.toFixed(3)}`))
  const claseW = hayTrabajo ? ' class="xw"' : ''
  const refuerzo = extras
    ? `<g transform="translate(${CENTRO[0]} ${CENTRO[1]}) rotate(${INCLINACION})"><g${claseW} opacity="${w1}"><g transform="scale(1 .62)"><ellipse rx="150" ry="96" fill="url(#n1)" fill-opacity=".55"/><ellipse rx="64" ry="40" fill="url(#n2)" fill-opacity=".85"/></g>
<g filter="url(#bj16)"><path d="M-30-8C-22-100-36-230-16-340C-2-362 12-362 20-340C38-230 22-100 30-8Z" fill="url(#jt)"/><path d="M-30 8C-22 100-36 230-16 340C-2 362 12 362 20 340C38 230 22 100 30 8Z" fill="url(#jt2)"/></g><g filter="url(#bj9)"><path d="M-9-8C-7-90-12-190-4-300C-1-308 1-308 4-300C12-190 7-90 9-8Z" fill="url(#jt)" fill-opacity=".55"/><path d="M-9 8C-7 90-12 190-4 300C-1 308 1 308 4 300C12 190 7 90 9 8Z" fill="url(#jt2)" fill-opacity=".55"/></g></g></g>`
    : ''

  const giro = `style="${fase(720, K_GIRO)}"`
  const galaxiaSvg = `<ellipse cx="${CENTRO[0]}" cy="${CENTRO[1]}" rx="540" ry="290" transform="rotate(${INCLINACION} ${CENTRO[0]} ${CENTRO[1]})" fill="url(#ha)"/>
<g transform="translate(${CENTRO[0]} ${CENTRO[1]}) rotate(${INCLINACION}) scale(1 ${PLANO})"><g class="gi" ${giro}>
<g${op('xd', opDisco)} opacity="${opDisco(c).toFixed(4)}"><ellipse rx="${R1}" ry="${R1}" fill="url(#dg)"/>${ESTRELLAS_DISCO}</g><g filter="url(#bd)">${POLVO_DISCO}</g>
${visible(opBrazos) ? `<g${op('xa', opBrazos)} opacity="${opBrazos(c).toFixed(4)}"><g filter="url(#bh)" fill="url(#ag)">${BRILLO_HALO}</g><g filter="url(#ba)" fill="url(#ag)">${BRILLO_ANCHO}</g><g filter="url(#bf)" fill="url(#ag)">${BRILLO_FINO}</g>${CUMULOS}${ESTRELLAS_BRAZOS}<g filter="url(#bp)" fill="#06030f">${POLVO}</g>${HII}</g>` : ''}
</g></g>${nucleo}${refuerzo}`

  const mueveC = s.contexto !== null && antesC !== s.contexto
  const mueveL = s.limite !== null && antesL !== s.limite
  const f01 = (x: number | null) => Math.max(0.001, Math.min(1, (x ?? 0) / 100)).toFixed(4)
  if (mueveC) reglas.push(pasoC('xb0', `transform:scaleX(${f01(antesC)})`))
  if (mueveL) reglas.push(pasoL('xb1', `transform:scaleX(${f01(antesL)})`))
  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))

  const ret = `style="animation-delay:${retraso()}"`
  const con = (d: number) => `style="animation-delay:${retraso(d)}"`
  const evento =
    ev === 'fugaz'
      ? `<g transform="translate(${FUGAZ_POS[0]} ${FUGAZ_POS[1]})"><g class="nf" ${ret}><ellipse rx="64" ry="54" fill="url(#gp)"/><path d="${DESTELLO}" transform="scale(2.2)" fill="#fff4fb"/><circle r="2.6" fill="#fff"/></g></g>`
      : ev === 'cometa'
        ? `<g transform="translate(${SUPERNOVA[0]} ${SUPERNOVA[1]})"><g class="s1" ${ret}><ellipse rx="160" ry="136" transform="rotate(-14)" fill="url(#gs)"/></g><g class="s3" ${ret}><path d="${PUAS}" fill="#dff0ff"/><path d="${PUAS}" transform="rotate(45) scale(.45)" fill="#cfe6ff"/></g><g class="s2" ${ret}><circle r="28" fill="url(#gw)"/></g><g class="sr" ${ret}><path d="${ANILLO}" fill="none" stroke="#cfe6ff" stroke-width="1.8" filter="url(#b1)"/></g><g class="sr" ${con(0.35)}><path d="${ANILLO}" fill="none" stroke="#8fb4ff" stroke-width="1.2" stroke-opacity=".7" filter="url(#b1)"/></g></g>`
        : ev === 'rayo'
          ? `<rect class="rw" ${ret} width="1600" height="1000" fill="url(#rojo)"/><g transform="translate(${CENTRO[0]} ${CENTRO[1]})"><g class="rf" ${ret}><ellipse rx="200" ry="126" transform="rotate(${INCLINACION})" fill="url(#gr)"/></g><g class="rr" ${ret}><ellipse rx="100" ry="92" transform="rotate(-20)" fill="url(#ond)"/></g></g>`
          : ''

  const panel = `<g class="ind"><path d="${MARCO}" fill="url(#vidrio)"/>
<g clip-path="url(#pc)"><rect class="sc" y="-40" width="${PW}" height="40" fill="url(#barrido)" style="${fase(6, 1)}"/></g>
<path d="${MARCO}" fill="none" stroke="#b48cff" stroke-opacity=".75" stroke-width="1.2"/><path d="${INTERIOR}" fill="none" stroke="#5fe0ff" stroke-opacity=".28"/>
<path d="M18 0H52M0 18V46M282 142H248M300 124V96" stroke="#5fe0ff" stroke-width="2.2" fill="none"/>
${fila(30, etq.contexto, s.contexto, antesC, s.contextoTxt, 0, mueveC, fundeC, 'bc')}${fila(84, etq.limite, s.limite, antesL, s.limiteTxt, 1, mueveL, fundeL, 'bl')}
<path d="M64 130H250" stroke="#b48cff" stroke-opacity=".3" stroke-dasharray="3 5"/><g fill="#5fe0ff"><rect x="18" y="127" width="5" height="5" fill-opacity=".8"/><rect class="e" x="29" y="127" width="5" height="5" style="${fase(3, 1)}"/><rect x="40" y="127" width="5" height="5" fill-opacity=".3"/></g></g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<radialGradient id="bg" cx="1170" cy="380" r="1100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1a1236"/><stop offset=".55" stop-color="#0e0a1c"/><stop offset="1" stop-color="#080513"/></radialGradient>
<radialGradient id="gl"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".3" stop-color="#cfe0ff" stop-opacity=".3"/><stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/></radialGradient>
<radialGradient id="gp"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="#ffc4ea" stop-opacity=".6"/><stop offset=".6" stop-color="#ff6fc0" stop-opacity=".2"/><stop offset="1" stop-color="#ff6fc0" stop-opacity="0"/></radialGradient>
<radialGradient id="gs"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".15" stop-color="#e8f4ff" stop-opacity=".9"/><stop offset=".4" stop-color="#9cc8ff" stop-opacity=".45"/><stop offset="1" stop-color="#5a8cff" stop-opacity="0"/></radialGradient>
<radialGradient id="gw"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#dff0ff" stop-opacity="0"/></radialGradient>
<radialGradient id="gr"><stop offset="0" stop-color="#ffd0d0" stop-opacity=".95"/><stop offset=".3" stop-color="#ff3a4e" stop-opacity=".6"/><stop offset="1" stop-color="#ff1a30" stop-opacity="0"/></radialGradient>
<radialGradient id="rojo" cx="1170" cy="380" r="1500" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff2a3c" stop-opacity=".5"/><stop offset=".5" stop-color="#c01830" stop-opacity=".26"/><stop offset="1" stop-color="#7a0c22" stop-opacity=".16"/></radialGradient>
<radialGradient id="lej"><stop offset="0" stop-color="#e8dcff" stop-opacity=".55"/><stop offset="1" stop-color="#9a7cff" stop-opacity="0"/></radialGradient>
<radialGradient id="ha"><stop offset="0" stop-color="#a888ff" stop-opacity=".3"/><stop offset=".5" stop-color="#6a4ac8" stop-opacity=".12"/><stop offset="1" stop-color="#4a2a98" stop-opacity="0"/></radialGradient>
<radialGradient id="dg" cx="0" cy="0" r="480" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f5dcc0" stop-opacity=".5"/><stop offset=".15" stop-color="#c9a8e8" stop-opacity=".34"/><stop offset=".45" stop-color="#7c5cc8" stop-opacity=".16"/><stop offset=".8" stop-color="#3a2a80" stop-opacity=".06"/><stop offset="1" stop-color="#3a2a80" stop-opacity="0"/></radialGradient>
<radialGradient id="ag" cx="0" cy="0" r="480" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe0a0"/><stop offset=".25" stop-color="#fff0e0" stop-opacity=".95"/><stop offset=".45" stop-color="#c8b4ff" stop-opacity=".7"/><stop offset=".75" stop-color="#8a8cff" stop-opacity=".38"/><stop offset="1" stop-color="#5a7cff" stop-opacity=".06"/></radialGradient>
<radialGradient id="ond"><stop offset="0" stop-color="#ff2a3c" stop-opacity=".12"/><stop offset=".5" stop-color="#ff2a3c" stop-opacity=".06"/><stop offset=".78" stop-color="#ff3a4e" stop-opacity=".5"/><stop offset=".92" stop-color="#e02040" stop-opacity=".2"/><stop offset="1" stop-color="#e02040" stop-opacity="0"/></radialGradient>
<radialGradient id="cu"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset=".4" stop-color="#bcd4ff" stop-opacity=".4"/><stop offset="1" stop-color="#9cb8ff" stop-opacity="0"/></radialGradient>
<radialGradient id="hii"><stop offset="0" stop-color="#fff0f8" stop-opacity=".9"/><stop offset=".35" stop-color="#ff7ac8" stop-opacity=".55"/><stop offset="1" stop-color="#d02a98" stop-opacity="0"/></radialGradient>
<radialGradient id="n0"><stop offset="0" stop-color="#f0b866" stop-opacity=".55"/><stop offset=".4" stop-color="#c97a3a" stop-opacity=".25"/><stop offset=".75" stop-color="#8a4a8a" stop-opacity=".08"/><stop offset="1" stop-color="#6a3aa0" stop-opacity="0"/></radialGradient>
<radialGradient id="n1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".35" stop-color="#ffc860" stop-opacity=".75"/><stop offset=".7" stop-color="#f0903a" stop-opacity=".25"/><stop offset="1" stop-color="#e07030" stop-opacity="0"/></radialGradient>
<radialGradient id="n2"><stop offset="0" stop-color="#fffaf0"/><stop offset=".5" stop-color="#fff0c8" stop-opacity=".6"/><stop offset="1" stop-color="#ffe090" stop-opacity="0"/></radialGradient>
<linearGradient id="jt" x1="0" y1="0" x2="0" y2="-360" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2d8" stop-opacity=".38"/><stop offset=".35" stop-color="#d6e4ff" stop-opacity=".18"/><stop offset="1" stop-color="#9cb8ff" stop-opacity="0"/></linearGradient>
<linearGradient id="jt2" x1="0" y1="0" x2="0" y2="360" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2d8" stop-opacity=".38"/><stop offset=".35" stop-color="#d6e4ff" stop-opacity=".18"/><stop offset="1" stop-color="#9cb8ff" stop-opacity="0"/></linearGradient>
<linearGradient id="vidrio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140d33" stop-opacity=".55"/><stop offset="1" stop-color="#0a0820" stop-opacity=".36"/></linearGradient>
<linearGradient id="barrido" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fe0ff" stop-opacity="0"/><stop offset=".6" stop-color="#5fe0ff" stop-opacity=".16"/><stop offset="1" stop-color="#5fe0ff" stop-opacity="0"/></linearGradient>
<linearGradient id="bc" x1="18" y1="0" x2="282" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8a5cff"/><stop offset="1" stop-color="#5fe0ff"/></linearGradient>
<linearGradient id="bl" x1="18" y1="0" x2="282" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5fe0ff"/><stop offset="1" stop-color="#ff6fc8"/></linearGradient>
<filter id="bj16" filterUnits="userSpaceOnUse" x="-150" y="-420" width="300" height="840"><feGaussianBlur stdDeviation="16"/></filter><filter id="bj9" filterUnits="userSpaceOnUse" x="-150" y="-420" width="300" height="840"><feGaussianBlur stdDeviation="9"/></filter><filter id="bm" filterUnits="userSpaceOnUse" ${ZONA}><feGaussianBlur stdDeviation="24"/></filter><filter id="bh" filterUnits="userSpaceOnUse" x="-490" y="-510" width="980" height="1020"><feGaussianBlur stdDeviation="24"/></filter><filter id="ba" filterUnits="userSpaceOnUse" x="-460" y="-445" width="920" height="890"><feGaussianBlur stdDeviation="16"/></filter><filter id="bf" filterUnits="userSpaceOnUse" x="-450" y="-405" width="900" height="810"><feGaussianBlur stdDeviation="9"/></filter><filter id="bp" filterUnits="userSpaceOnUse" x="-310" y="-370" width="530" height="740"><feGaussianBlur stdDeviation="9"/></filter><filter id="bd" filterUnits="userSpaceOnUse" x="-270" y="-290" width="550" height="630"><feGaussianBlur stdDeviation="16"/></filter><filter id="b1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.2"/></filter>
${FILTROS_NEB}${MASCARAS_NEB}<clipPath id="pc"><path d="${MARCO}"/></clipPath>
</defs><style>
.e{animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.3}50%{opacity:1}}
.gi{animation:gi linear infinite}@keyframes gi{to{transform:rotate(360deg)}}
.nb{animation:nb ease-in-out infinite alternate}@keyframes nb{to{transform:translate(26px,-16px)}}
.sc{animation:sc linear infinite}@keyframes sc{to{transform:translateY(190px)}}
.nf{opacity:0;animation:nf 2.4s ease-out 1 both}@keyframes nf{0%{opacity:0;transform:scale(.15)}28%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.7)}}
.s1{opacity:0;animation:s1 2.6s ease-out 1 both}@keyframes s1{0%{opacity:0;transform:scale(.1)}10%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:scale(1.8)}}
.s2{opacity:0;animation:s2 2.6s ease-out 1 both}@keyframes s2{0%{opacity:0;transform:scale(.2)}6%{opacity:1;transform:scale(1)}35%{opacity:.8;transform:scale(.9)}100%{opacity:0;transform:scale(.4)}}
.s3{opacity:0;animation:s3 2.2s ease-out 1 both}@keyframes s3{0%{opacity:0;transform:scale(.2)}8%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.3)}}
.sr{opacity:0;animation:sr 2.6s cubic-bezier(.15,.6,.3,1) 1 both}@keyframes sr{0%{opacity:0;transform:scale(.4)}8%{opacity:.95}100%{opacity:0;transform:scale(9)}}
.rw{opacity:0;animation:rw 2.4s ease-out 1 both}@keyframes rw{0%{opacity:0}8%{opacity:1}30%{opacity:.5}100%{opacity:0}}
.rf{opacity:0;animation:rf 2s ease-out 1 both}@keyframes rf{0%{opacity:0;transform:scale(.3)}10%{opacity:1}100%{opacity:0;transform:scale(1.5)}}
.rr{opacity:0;animation:rr 2.6s cubic-bezier(.3,.35,.6,.85) 1 both}@keyframes rr{0%{opacity:0;transform:scale(.1)}10%{opacity:1}75%{opacity:.7}100%{opacity:0;transform:scale(16)}}
.pk{animation:pk .9s linear 1}@keyframes pk{0%{opacity:1}14%{opacity:.05}30%{opacity:1}44%{opacity:.15}62%,100%{opacity:1}}
.rot{font:600 10.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:2.2px;fill:#8fe9ff;fill-opacity:.9}.val{font:600 22px 'Segoe UI',system-ui,sans-serif;fill:#f0e8ff;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#bg)"/>${GALAXIAS_LEJANAS}
<g fill="none">${ESTRELLAS_LEJOS}${ESTRELLAS_FIJAS}</g>${medias}
${nebulosa(0, NEB_M, 0)}${nebulosa(1, NEB_A, -30)}
${galaxiaSvg}
${brillantes}${evento}
${panel}
</svg>`
}
