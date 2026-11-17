import { azar, enCurso, esquina, etiquetas, eventoVigente, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { r } = azar(3301)
const u = (a: number, b: number) => a + r() * (b - a)
const q = (v: number) => Math.round(v)
const d1 = (v: number) => +v.toFixed(1)

type P = [number, number]
const xy = (p: P) => `${q(p[0])} ${q(p[1])}`
const xy1 = (p: P) => `${d1(p[0])} ${d1(p[1])}`
const bz = (a: P, c: P, b: P, t: number): P => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]
const med = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

const nn = (v: number[]) => v.map((x, i) => (i && x >= 0 ? ' ' : '') + x).join('')
const red = (p: P, dec = 0): P => [+p[0].toFixed(dec), +p[1].toFixed(dec)]
const dif = (a: P, b: P, dec = 0) => [+(b[0] - a[0]).toFixed(dec), +(b[1] - a[1]).toFixed(dec)]
const lisa = (p: P[], dec = 0) => {
  const a = p.map(x => red(x, dec))
  const m = a.map((x, i) => red(med(x, a[(i + 1) % a.length]!), dec))
  let c = m[m.length - 1]!
  return `M${nn(c)}q` + nn(a.flatMap((x, i) => { const v = [...dif(c, x, dec), ...dif(c, m[i]!, dec)]; c = m[i]!; return v })) + 'Z'
}
const puntos = (pts: P[], fin: () => string) => {
  let c: P = [0, 0]
  return pts.map((p, i) => { const a = red(p); const t = i ? `m${nn(dif(c, a))}` : `M${nn(a)}`; c = a; return t + fin() }).join('')
}
const abierta = (p: P[]) => `M${xy(p[0]!)}` + p.slice(1, -1).map((a, i) => `Q${xy(a)} ${xy(med(a, p[i + 2]!))}`).join('') + `L${xy(p[p.length - 1]!)}`
const bulto = (cx: number, cy: number, rx: number, ry: number, k = 9): P[] => {
  const a0 = r() * 6.28
  return Array.from({ length: k }, (_, i) => {
    const a = a0 + (i / k) * Math.PI * 2
    const f = u(0.8, 1.12)
    return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f] as P
  })
}

type Seg = { a: P; c: P; b: P; w0: number; w1: number }
type Arbol = { segs: Seg[]; puntas: P[] }

function crece(t: Arbol, a: P, ang: number, len: number, w: number, prof: number, rumbo: number) {
  const b: P = [a[0] + Math.cos(ang) * len, a[1] + Math.sin(ang) * len]
  const k = u(-0.2, 0.2) * len
  const c: P = [(a[0] + b[0]) / 2 - Math.sin(ang) * k, (a[1] + b[1]) / 2 + Math.cos(ang) * k]
  const w1 = Math.max(1.2, w * u(0.62, 0.74))
  t.segs.push({ a, c, b, w0: w, w1 })
  if (prof === 0) {
    t.puntas.push(b)
    return
  }
  crece(t, b, ang + u(-0.3, 0.3) + (rumbo - ang) * 0.3, len * u(0.7, 0.86), w1, prof - 1, rumbo)
  let lado = r() < 0.5 ? -1 : 1
  const n = r() < 0.6 ? 1 : 2
  for (let i = 0; i < n; i++, lado = -lado) {
    const tt = u(0.35, 0.9)
    crece(t, bz(a, c, b, tt), ang + lado * u(0.5, 1), len * u(0.5, 0.72), (w + (w1 - w) * tt) * u(0.5, 0.66), prof - 1, rumbo + lado * 0.3)
  }
}

type Brazo = [de: number, ang: number, len: number, w: number, prof: number, rumbo: number]
function arbol(puntos: P[], anchos: number[], brazos: Brazo[]): Arbol {
  const t: Arbol = { segs: [], puntas: [] }
  for (let i = 1; i < puntos.length; i++) {
    const [a, b] = [puntos[i - 1]!, puntos[i]!]
    t.segs.push({ a, c: [(a[0] + b[0]) / 2 + u(-12, 12), (a[1] + b[1]) / 2], b, w0: anchos[i - 1]!, w1: anchos[i]! })
  }
  for (const [de, ang, len, w, prof, rumbo] of brazos) crece(t, puntos[de]!, ang, len, w, prof, rumbo)
  return t
}

function cuerpo(s: Seg) {
  const dec = s.w0 >= 6 ? 0 : 1
  const nrm = (p: P, o: P): P => {
    const [dx, dy] = [o[0] - p[0], o[1] - p[1]]
    const l = Math.hypot(dx, dy) || 1
    return [-dy / l, dx / l]
  }
  const [n0, n1, nc] = [nrm(s.a, s.c), nrm(s.c, s.b), nrm(s.a, s.b)]
  const [h0, h1, hc] = [s.w0 / 2, s.w1 / 2, (s.w0 + s.w1) / 4]
  const p = (o: P, n: P, h: number): P => red([o[0] + n[0] * h, o[1] + n[1] * h], dec)
  const [A, B, C, D, E, F] = [p(s.a, n0, h0), p(s.c, nc, hc), p(s.b, n1, h1), p(s.b, n1, -h1), p(s.c, nc, -hc), p(s.a, n0, -h0)]
  return `M${nn(A)}q${nn([...dif(A, B, dec), ...dif(A, C, dec)])}a${d1(h1)} ${d1(h1)} 0 0 0 ${nn(dif(C, D, dec))}q${nn([...dif(D, E, dec), ...dif(D, F, dec)])}Z`
}

const IZQ = arbol(
  [[112, 902], [138, 760], [176, 662], [214, 580]],
  [72, 52, 40, 30],
  [
    [3, -2.05, 120, 20, 4, -1.95],
    [3, -1.3, 130, 20, 4, -1.25],
    [3, -0.42, 110, 17, 4, -0.2],
    [2, -2.55, 92, 15, 3, -2.3],
    [2, -0.75, 96, 14, 3, -0.55],
  ],
)
const DER = arbol(
  [[1512, 888], [1494, 752], [1452, 660], [1404, 584]],
  [74, 54, 40, 30],
  [
    [3, -1.2, 120, 20, 4, -1.3],
    [3, -1.85, 128, 20, 4, -1.9],
    [3, -2.75, 112, 17, 4, -2.95],
    [2, -0.55, 90, 15, 3, -0.8],
    [2, -2.35, 98, 14, 3, -2.55],
  ],
)

function ramaje(t: Arbol) {
  const gruesas = t.segs.filter(s => s.w0 >= 3).map(cuerpo).join('')
  const finas = (a: number, b: number) =>
    t.segs
      .filter(s => s.w0 < 3 && s.w0 >= a && s.w0 < b)
      .map(s => { const A = red(s.a); return `M${nn(A)}q${nn([...dif(A, red(s.c)), ...dif(A, red(s.b))])}` })
      .join('')
  return { gruesas, finas: [finas(2, 3), finas(0, 2)] }
}
const RAMAJE = [ramaje(IZQ), ramaje(DER)]
const raiz = (x: number, y: number, w: number) =>
  `M${x - w * 1.25} ${y + 8}Q${x - w * 0.55} ${y - 2} ${x - w * 0.5} ${y - 46}H${x + w * 0.5}Q${x + w * 0.6} ${y - 4} ${x + w * 1.35} ${y + 8}Z`

const BROTES = [IZQ, DER].map(t => {
  const pts = [...t.puntas, ...t.segs.filter(s => s.w0 < 3.4).map(s => bz(s.a, s.c, s.b, 0.6))]
  return puntos(pts.map(p => [p[0] + u(-2, 2), p[1] + u(-2, 2)] as P), () => 'h0')
})

function racimo(): string {
  const n = 4 + Math.floor(r() * 3)
  const lumps = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + u(-0.4, 0.4)
    const d = i === 0 ? 0 : u(0.4, 0.8)
    return { x: Math.cos(a) * 28 * d, y: Math.sin(a) * 15 * d, rx: u(11, 17), ry: u(9, 13) }
  })
  const capa = (dx: number, dy: number, k: number, ls = lumps) => ls.map(l => lisa(bulto(l.x + dx, l.y + dy, l.rx * k, l.ry * k, 8))).join('')
  const arriba = [...lumps].sort((a, b) => a.y - b.y).slice(0, Math.ceil(n * 0.6))
  const flores = Array.from({ length: 6 }, () => {
    const l = lumps[Math.floor(r() * n)]!
    return `<use href="#fl" transform="translate(${d1(l.x + u(-8, 8))} ${d1(l.y + u(-8, 5))}) rotate(${q(u(0, 72))}) scale(${d1(u(0.7, 1.15))})"/>`
  }).join('')
  return `<path d="${capa(1, 4, 1.05)}" fill="#4c1d40"/><path d="${capa(0, 0, 0.92)}" fill="#93416f"/><path d="${capa(-3, -5, 0.56, arriba)}" fill="#d07aa3"/>${flores}`
}
const FLOR = Array.from({ length: 5 }, (_, i) => {
  const a = (i / 5) * Math.PI * 2 - Math.PI / 2
  const p = (rad: number, da: number) => xy1([Math.cos(a + da) * rad, Math.sin(a + da) * rad])
  return `M0 0C${p(3.5, -0.7)} ${p(6, -0.3)} ${p(5.4, -0.08)}L${p(4.6, 0)}L${p(5.4, 0.08)}C${p(6, 0.3)} ${p(3.5, 0.7)} 0 0Z`
}).join('')
const RACIMOS = Array.from({ length: 4 }, racimo)
const VARIANTES = Array.from({ length: 8 }, (_, i) => `<use id="v${i}" href="#r${i % 4}" transform="rotate(${q(u(-24, 24))}) scale(${d1(0.78 + (i / 7) * 0.5)})"/>`).join('')

type Hueco = { x: number; y: number; f: number; arbol: number; orden: number }
const HUECOS: Hueco[] = (() => {
  const todos: Hueco[] = []
  ;[IZQ, DER].forEach((t, arbolI) => {
    const cand = [...t.puntas, ...t.segs.filter(s => s.w0 < 6 && s.w0 > 2).map(s => bz(s.a, s.c, s.b, 0.5))]
    const elegidos: P[] = []
    for (const p of cand) if (elegidos.length < 62 && elegidos.every(e => Math.hypot(e[0] - p[0], e[1] - p[1]) > 24)) elegidos.push(p)
    for (const p of elegidos) todos.push({ x: p[0], y: p[1] + 6, f: Math.floor(r() * 8), arbol: arbolI, orden: r() })
  })
  return todos.sort((a, b) => a.orden - b.orden)
})()

function ganchos(t: Arbol, xs: number[], y0: number, y1: number) {
  const cand = t.segs.filter(s => s.w0 >= 3 && s.w0 <= 13 && Math.abs(s.b[1] - s.a[1]) < Math.abs(s.b[0] - s.a[0]) * 0.8).map(s => bz(s.a, s.c, s.b, 0.5)).filter(p => p[1] > y0 && p[1] < y1)
  return xs.map(x => cand.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m), cand[0]!))
}
const FAROLES = [...ganchos(IZQ, [250, 330, 410], 380, 600).map(p => ({ p, arbol: 0 })), ...ganchos(DER, [1200, 1265, 1325, 1390], 380, 600).map(p => ({ p, arbol: 1 }))].map(f => ({
  ...f,
  cuerda: q(u(28, 70)),
  s: d1(u(0.82, 1.08)),
  dur: d1(u(5, 7.5)),
  d: d1(u(0, 6)),
  pulso: d1(u(1.4, 2.4)),
}))
const ORDEN_LUZ = [1, 5, 3, 0, 6, 2, 4]

const ESTRELLAS = Array.from({ length: 48 }, (_, i) => ({ x: q(u(0, 1600)), y: q(u(10, 520)), r: d1(u(0.5, 1.5)), c: i % 3, d: d1(u(0, 9)) }))

const PETALO = 'M0 4.2C-3.6 2.6-4.4-2.2-1.6-4.6L0-3.4L1.6-4.6C4.4-2.2 3.6 2.6 0 4.2Z'
const PETALOS = Array.from({ length: 6 }, (_, i) => `<path id="p${i}" d="${PETALO}" transform="rotate(${q(i * 60 + u(0, 40))}) scale(${d1(u(0.85, 1.35))})" fill="${i % 3 ? '#e9a0c0' : '#ffd4e4'}"/>`).join('')
const petalos = (k: number, ancho: number, alto: number) => Array.from({ length: k }, () => `<use href="#p${Math.floor(r() * 6)}" x="${q(u(-ancho, ancho))}" y="${q(u(-alto, alto))}"/>`).join('')
const NC = 9
const CAIDAS = Array.from({ length: NC + 8 }, (_, i) => {
  const izq = i % 2 === 0
  const viento = i >= NC
  const x = izq ? u(50, 440) : u(1150, 1560)
  const y = u(300, 440)
  const k = viento ? 5 : 4
  return { x: q(x), y: q(y), dx: q(viento ? u(220, 420) : u(70, 200)), dy: q(880 - y), dur: d1(u(10, 16)), d: d1(u(0, 16)), sub: [0, 1].map(() => ({ html: petalos(k, 90, 80), dur: d1(u(2.2, 3.6)), d: d1(u(0, 3)) })) }
})
const VENDAVAL = [280, 380, 470, 560, 660].map((y, i) => ({ y, html: petalos(12, 130, 45), d: d1(i * 0.14 + u(0, 0.1)), l: q(u(-30, 10)) }))

const MANTOS: [number, number, number, number][] = [[150, 918, 170, 26], [330, 940, 120, 18], [60, 960, 110, 22], [1530, 900, 120, 20], [1590, 950, 90, 24], [470, 902, 70, 10]]
const ALFOMBRA = {
  manto: MANTOS.map(([x, y, rx, ry]) => lisa(bulto(x, y, rx, ry, 10))).join(''),
  sueltos: puntos(
    Array.from({ length: 120 }, () => {
      const [x, y, rx, ry] = MANTOS[Math.floor(r() * MANTOS.length)]!
      const [a, d] = [r() * 6.28, Math.sqrt(r()) * 1.25]
      return [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d] as P
    }),
    () => `h${q(u(0, 2.5))}`,
  ),
}

const CERCA_P: P[] = [[-20, 650], [160, 628], [340, 646], [520, 630], [700, 648], [880, 636], [1060, 652], [1240, 632], [1420, 648], [1620, 630]]
const CERCA = abierta(CERCA_P)
const CRESTA: P[] = [[-20, 600], [120, 572], [260, 590], [420, 560], [560, 584], [700, 566], [860, 590], [1000, 570], [1160, 552], [1300, 580], [1460, 562], [1620, 586]]
const LEJOS = abierta(CRESTA)
const enCresta = (pts: P[], x: number) => {
  for (let i = 1; i < pts.length; i++) if (x <= pts[i]![0]) { const [a, b] = [pts[i - 1]!, pts[i]!]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) }
  return pts[pts.length - 1]![1]
}
const COPAS_LEJOS = (() => {
  let out = ''
  for (let x = u(-10, 30); x < 1620; x += u(26, 110)) {
    const [rx, ry] = [u(9, 22), u(6, 12)]
    out += lisa(bulto(x, enCresta(CRESTA, x) - ry * 0.55 + u(2, 6), rx, ry, 7))
  }
  return out
})()
const ARBOLITOS = [[452, 1], [528, 0.72], [604, 0.9], [688, 0.64], [776, 0.82]].map(([x, s]) => {
  const y = enCresta(CERCA_P, x!) + u(10, 22)
  const h = 64 * s!
  const tronco = `M${q(x! - 3 * s!)} ${q(y)}L${q(x! - 1)} ${q(y - h * 0.5)}L${q(x! + 2)} ${q(y - h * 0.5)}L${q(x! + 4 * s!)} ${q(y)}Z`
  const lumps = [0, 1, 2, 3].map(j => [x! + (j - 1.5) * 13 * s! + u(-4, 4), y - h * (0.6 + u(0, 0.16) + (j === 1 || j === 2 ? 0.08 : 0)), u(12, 18) * s!, u(9, 13) * s!] as const)
  const copa = lumps.map(([cx, cy, rx, ry]) => lisa(bulto(cx, cy, rx, ry, 8))).join('')
  const luz = lumps.slice(1, 3).map(([cx, cy, rx, ry]) => lisa(bulto(cx - 3, cy - 4, rx * 0.55, ry * 0.5, 7))).join('')
  const ramas = `M${q(x!)} ${q(y - h * 0.45)}l${q(-18 * s!)} ${q(-22 * s!)}M${q(x!)} ${q(y - h * 0.45)}l${q(16 * s!)} ${q(-26 * s!)}M${q(x!)} ${q(y - h * 0.5)}l${q(2 * s!)} ${q(-30 * s!)}`
  return { tronco, copa, luz, ramas }
})
const ORILLA_I: P[] = [[842, 640], [930, 664], [1058, 706], [1140, 762], [1168, 850], [1150, 940], [1124, 1020]]
const ORILLA_D: P[] = [[1530, 1020], [1468, 920], [1446, 840], [1420, 770], [1290, 720], [1120, 680], [960, 652], [872, 640]]
const RIO = `${abierta(ORILLA_I)}L${xy(ORILLA_D[0]!)}${abierta(ORILLA_D).replace(/^M[^Q]+/, '')}Z`
const BRILLOS = Array.from({ length: 7 }, (_, i) => {
  const y = 690 + i * 44 + u(-10, 10)
  const x = y < 760 ? 1000 + (y - 690) * 1.8 + u(0, 80) : 1190 + u(0, 200)
  return { x: q(x), y: q(y), w: q(u(14, 40)), dur: d1(u(4, 7)), d: d1(u(0, 5)) }
})

const PUENTE = (() => {
  const deck = (t: number, dy: number): P => bz([1132, 778 + dy], [1292, 652 + dy], [1458, 772 + dy], t)
  const postes = Array.from({ length: 11 }, (_, i) => {
    const t = 0.04 + (i / 10) * 0.92
    const [a, b] = [deck(t, -2), deck(t, -36)]
    return `M${xy1(a)}L${xy1(b)}`
  }).join('')
  const pilas = [0.16, 0.38, 0.62, 0.84].map(t => {
    const p = deck(t, 12)
    return `M${q(p[0] - 5)} ${q(p[1])}h10V${q(p[1] + 70 - Math.abs(t - 0.5) * 60)}h-10Z`
  }).join('')
  const borde = (dy: number) => `M${xy(deck(0, dy))}Q${xy([1292, 652 + dy])} ${xy(deck(1, dy))}`
  const giboshi = [0.02, 0.98].map(t => {
    const p = deck(t, 0)
    return `M${q(p[0] - 5)} ${q(p[1])}V${q(p[1] - 40)}Q${q(p[0] - 6)} ${q(p[1] - 48)} ${q(p[0])} ${q(p[1] - 56)}Q${q(p[0] + 6)} ${q(p[1] - 48)} ${q(p[0] + 5)} ${q(p[1] - 40)}V${q(p[1])}Z`
  }).join('')
  return { postes, pilas, deck: `${borde(0)}L${xy(deck(1, 16))}Q${xy([1292, 668])} ${xy(deck(0, 16))}Z`, baranda: borde(-36), media: borde(-18), giboshi }
})()

const FAROL_CUERPO = 'M-8 4C-17 7-17 37-8 40H8C17 37 17 7 8 4Z'
const FAROL_COSTILLAS = 'M-13 11Q0 13 13 11M-15 18Q0 20 15 18M-15 26Q0 28 15 26M-13 33Q0 35 13 33'
const FAROL_TAPAS = 'M-7 0h14v5h-14ZM-7 39h14v5h-14ZM-1 44h2v7h-2Z'

const ESQUINA = esquina('ind', 136)
const K_VIENTO = 2.6

export function cerezos(s: Estado, ahoraMs: number): string {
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
  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)

  const fl = unionItems(HUECOS.length, c, cA, c !== cA)
  if (fl.total > fl.desde) reglas.push(fl.sale ? pasoC('xbo', 'opacity:1;transform:scale(1)', 'opacity:0;transform:scale(.4)') : pasoC('xbi', 'opacity:0;transform:scale(.4)'))
  const flores = [0, 1].map(a =>
    HUECOS.slice(0, fl.total)
      .map((h, i) => {
        if (h.arbol !== a) return ''
        const html = `<use href="#v${h.f}" x="${q(h.x)}" y="${q(h.y)}"/>`
        return i < fl.desde ? html : `<g class="${fl.sale ? 'xbo' : 'xbi'}"${fl.sale ? ' opacity="0"' : ''}>${html}</g>`
      })
      .join(''),
  )

  const lz = unionItems(FAROLES.length, E, Ea, E !== Ea)
  if (lz.total > lz.desde) reglas.push(lz.sale ? pasoL('xlo', 'opacity:1') : pasoL('xli', 'opacity:0'))
  const conLuz = (i: number, html: string) => {
    const rango = ORDEN_LUZ.indexOf(i)
    if (rango >= lz.total) return ''
    return rango < lz.desde ? html : lz.sale ? `<g class="xlo" opacity="0">${html}</g>` : `<g class="xli">${html}</g>`
  }
  const faroles = [0, 1].map(a =>
    FAROLES.map((f, i) => {
      if (f.arbol !== a) return ''
      const [hx, hy] = f.p
      const L = f.cuerda
      const luz = conLuz(i, `<g class="pu" style="${fase(f.pulso * 2, 2, f.d, 2)}"><circle cx="0" cy="${L + 22}" r="150" fill="url(#ha)"/><path d="${FAROL_CUERPO}" transform="translate(0 ${L})" fill="url(#lu)"/><path d="${FAROL_COSTILLAS}" transform="translate(0 ${L})" stroke="#a8432a" stroke-opacity=".55" fill="none"/></g>`)
      const rojo = ev === 'rayo' ? `<g class="rr" style="animation-delay:${retraso(0.05 * i)}"><circle cx="0" cy="${L + 22}" r="90" fill="url(#hr)"/><path d="${FAROL_CUERPO}" transform="translate(0 ${L})" fill="#e0283c"/></g>` : ''
      return `<g class="sw" style="transform-origin:${q(hx)}px ${q(hy)}px;${fase(f.dur * 2, 2, f.d, 2)}"><g transform="translate(${q(hx)} ${q(hy)}) scale(${f.s})"><path d="M0 0V${L}" stroke="#1b0f15" stroke-width="1.6"/><path d="${FAROL_CUERPO}" transform="translate(0 ${L})" fill="#3b2131"/><path d="${FAROL_COSTILLAS}" transform="translate(0 ${L})" stroke="#24121d" fill="none"/>${luz}${rojo}<path d="${FAROL_TAPAS}" transform="translate(0 ${L})" fill="#170c12"/></g></g>`
    }).join(''),
  )
  const reflejos = FAROLES.map((f, i) => {
    const x = f.p[0]
    return f.arbol === 0 || x < 1180 ? '' : conLuz(i, `<ellipse cx="${q(x)}" cy="${q(812 + i * 9)}" rx="9" ry="34" fill="url(#rf)"/>`)
  }).join('')

  const opAlfombra = (v: number) => (0.12 + 0.88 * v).toFixed(3)
  if (c !== cA) reglas.push(pasoC('xg', `opacity:${opAlfombra(cA)}`))

  const vc = (v: number) => 0.12 + 0.88 * v
  const cp = unionItems(NC, vc(c), vc(cA), c !== cA)
  if (cp.total > cp.desde) reglas.push(cp.sale ? pasoC('xpo', 'opacity:1') : pasoC('xpi', 'opacity:0'))
  const caida = (k: (typeof CAIDAS)[number]) =>
    `<g transform="translate(${k.x} ${k.y})"><g class="pc" style="--dx:${k.dx}px;--dy:${k.dy}px;${fase(k.dur, K_VIENTO, k.d)}">${k.sub.map(b => `<g class="pf" style="${fase(b.dur * 2, K_VIENTO, b.d, 2)}">${b.html}</g>`).join('')}</g></g>`
  const caidas = CAIDAS.slice(0, cp.total)
    .map((k, i) => (i < cp.desde ? caida(k) : cp.sale ? `<g class="xpo" opacity="0">${caida(k)}</g>` : `<g class="xpi">${caida(k)}</g>`))
    .join('')
  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const rafaga = extras ? `<g class="xe" opacity="${w1}">${CAIDAS.slice(NC).map(caida).join('')}</g>` : ''

  const estrellas = ESTRELLAS.map((e, i) => `<circle${i % 2 ? ' fill="#fff" opacity=".45"' : ` class="e" style="${fase([5, 7, 9][e.c]!, 1, e.d)}"`} cx="${e.x}" cy="${e.y}" r="${e.r}"/>`).join('')
  const brillos = BRILLOS.map(b => `<path class="ag" d="M${b.x} ${b.y}h${b.w}" style="${fase(b.dur * 2, K_VIENTO, b.d, 2)}"/>`).join('')

  const arbolHtml = (a: number, base: P, w: number, dur: number) => {
    const rm = RAMAJE[a]!
    return `<g class="sa" style="transform-origin:${base[0]}px ${base[1]}px;${fase(dur * 2, K_VIENTO, a * 3, 2)}">
<use href="#t${a}" fill="#7a4468" transform="translate(-1.8 -2.2)"/><use href="#t${a}" fill="#21111b"/><path d="${rm.finas[0]}" stroke="#21111b" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="${rm.finas[1]}" stroke="#21111b" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<path d="${BROTES[a]}" stroke="#a8466f" stroke-width="3.4" stroke-linecap="round" fill="none"/>${flores[a]}${faroles[a]}</g><path d="${raiz(base[0], base[1], w)}" fill="#21111b"/>`
  }

  const ret = `style="animation-delay:${retraso()}"`
  const remolino = (x: number, y: number) =>
    `<g transform="translate(${x} ${y})"><g class="rm" ${ret}><g class="rg" ${ret}><g class="rs" ${ret}>${Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2
      const rad = 10 + (i % 4) * 10
      return `<use href="#pe" transform="translate(${q(Math.cos(a) * rad)} ${q(Math.sin(a) * rad * 0.5)}) rotate(${i * 47}) scale(1.5)"${i % 3 ? '' : ' class="pk"'}/>`
    }).join('')}</g></g></g></g>`
  const linterna = (x: number, y: number, dx: number, dy: number, desfase: number) =>
    `<g transform="translate(${x} ${y})"><g class="cl" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${retraso(desfase)}"><g class="cw" style="animation-delay:${retraso(desfase)}"><circle r="110" fill="url(#ha)"/><path d="M-17-24C-6-27 6-27 17-24L13 22C4 24-4 24-13 22Z" fill="url(#lu)"/><path d="M-17-24C-6-27 6-27 17-24M-13 22C-4 24 4 24 13 22M-4-25.5L-3 23.5M5-25.5L4 23.5" stroke="#8a3a22" stroke-opacity=".7" stroke-width="1.6" fill="none"/></g></g></g>`
  const estallido = (x: number, y: number, desfase: number) =>
    Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2 + 0.3
      const rad = 110 + (i % 4) * 45
      return `<g transform="translate(${x} ${y})"><g class="pb" style="--dx:${q(Math.cos(a) * rad)}px;--dy:${q(Math.sin(a) * rad * 0.7 + 110)}px;animation-delay:${retraso(desfase + (i % 4) * 0.05)}"><use href="#pe"${i % 3 ? '' : ' class="pk"'} transform="rotate(${i * 31}) scale(1.8)"/></g></g>`
    }).join('')
  const vendaval = VENDAVAL.map(v => `<g transform="translate(-300 ${v.y})"><g class="vd" style="animation-delay:${retraso(v.d)}">${v.html}<path d="M-170 ${v.l}C-60 ${v.l - 16} 60 ${v.l + 12} 190 ${v.l - 6}" stroke="#bccbec" stroke-opacity=".45" stroke-width="2" fill="none"/></g></g>`).join('')

  const evento =
    ev === 'fugaz'
      ? remolino(360, 860)
      : ev === 'cometa'
        ? linterna(1236, 706, -70, -520, 0) + linterna(340, 850, 40, -600, 0.2) + linterna(1352, 702, 30, -560, 0.45) + linterna(450, 820, 90, -520, 0.6) + linterna(1490, 836, -60, -580, 0.8) + estallido(230, 380, 0.1) + estallido(1400, 360, 0.3)
        : ev === 'rayo'
          ? `<rect class="ro" ${ret} width="1600" height="1000" fill="url(#rw)"/>${vendaval}`
          : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="236" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="236" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const indicador = `<g class="ind">
<path d="M34 120V520M214 120V520" stroke="#2a1812" stroke-width="12"/>
<rect x="6" y="26" width="240" height="106" rx="3" fill="url(#tabla)" stroke="#1c0f0c" stroke-width="2"/>
<path d="M14 79H238M16 46C80 43 170 49 236 45M16 112C90 115 160 109 236 113" stroke="#1c0f0c" stroke-opacity=".35" stroke-width="1.2" fill="none"/>
<path d="M-10 28C14 24 30 14 40 4H212C222 14 238 24 262 28Z" fill="#241218"/><path d="M40 4H212" stroke="#6b3f52" stroke-width="2"/>
<path d="${FLOR}" transform="translate(26 58) scale(1.6)" fill="#f29abd"/><circle cx="26" cy="58" r="2" fill="#7a2a50"/>
<g transform="translate(26 92) scale(.5)"><path d="${FAROL_CUERPO}" fill="#ff9a55"/><path d="${FAROL_TAPAS}" fill="#170c12"/></g>
<text x="44" y="63" class="et">${etq.contexto}</text>${valor(66, s.contexto, s.contextoTxt, 0, fundeC)}
<text x="44" y="116" class="et">${etq.limite}</text>${valor(119, s.limite, s.limiteTxt, 1, fundeL)}
</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="660" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#06040c"/><stop offset=".5" stop-color="#120a1b"/><stop offset=".85" stop-color="#2a1533"/><stop offset="1" stop-color="#3d1d3e"/></linearGradient>
<linearGradient id="suelo" x1="0" y1="620" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1d1222"/><stop offset="1" stop-color="#0d070f"/></linearGradient>
<linearGradient id="agua" x1="0" y1="640" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b2142"/><stop offset=".4" stop-color="#181430"/><stop offset="1" stop-color="#0c0a1c"/></linearGradient>
<radialGradient id="lu" cx=".45" cy=".45" r=".65"><stop offset="0" stop-color="#fff0c4"/><stop offset=".45" stop-color="#ffab5c"/><stop offset="1" stop-color="#c24a2c"/></radialGradient>
<radialGradient id="ha"><stop offset="0" stop-color="#ffb06a" stop-opacity=".5"/><stop offset=".25" stop-color="#ff9a6a" stop-opacity=".2"/><stop offset="1" stop-color="#ff8a7a" stop-opacity="0"/></radialGradient>
<radialGradient id="hr"><stop offset="0" stop-color="#ff3048" stop-opacity=".7"/><stop offset="1" stop-color="#ff3048" stop-opacity="0"/></radialGradient>
<radialGradient id="rf"><stop offset="0" stop-color="#ffb06a" stop-opacity=".55"/><stop offset="1" stop-color="#ffb06a" stop-opacity="0"/></radialGradient>
<radialGradient id="rw" cx=".5" cy=".45" r=".75"><stop offset=".3" stop-color="#5a0d1c" stop-opacity="0"/><stop offset="1" stop-color="#8a1426"/></radialGradient>
<linearGradient id="tabla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2d27"/><stop offset="1" stop-color="#33201c"/></linearGradient>
<clipPath id="rio"><path d="${RIO}"/></clipPath>
<g id="pt"><path d="${PUENTE.pilas}" fill="#3a1416"/><path d="${PUENTE.deck}" fill="#7a2624"/><path d="${PUENTE.postes}" stroke="#6a2020" stroke-width="4"/><path d="${PUENTE.media}" stroke="#6a2020" stroke-width="3" fill="none"/><path d="${PUENTE.baranda}" stroke="#9a3a30" stroke-width="5" fill="none" stroke-linecap="round"/><path d="${PUENTE.giboshi}" fill="#8a302a"/></g>
<path id="t0" d="${RAMAJE[0]!.gruesas}"/><path id="t1" d="${RAMAJE[1]!.gruesas}"/>
<path id="fl" d="${FLOR}" fill="#f6c3d8"/><path id="pe" d="${PETALO}" fill="#e9a0c0"/>${PETALOS}
${RACIMOS.map((h, i) => `<g id="r${i}">${h}</g>`).join('')}${VARIANTES}
</defs><style>
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:.9}}
.pk{fill:#ffd4e4}
.sa{animation-name:sa;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sa{from{transform:rotate(-.45deg)}to{transform:rotate(.55deg)}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg)}}
.pu{animation-name:pu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pu{from{opacity:.8}to{opacity:1}}
.pc{animation-name:pc;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes pc{0%{opacity:0;transform:translate(0,0)}12%{opacity:1}82%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.pf{transform-box:fill-box;transform-origin:50% 50%;animation-name:pf;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pf{from{transform:translateX(-14px) rotate(-16deg)}to{transform:translateX(14px) rotate(16deg)}}
.ag{stroke:#c9b8e8;stroke-width:1.6;stroke-linecap:round;animation-name:ag;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ag{from{opacity:.08;transform:translateX(-10px)}to{opacity:.4;transform:translateX(10px)}}
.xbi,.xbo{transform-box:fill-box;transform-origin:50% 50%}
.rm{animation:rm 2.4s cubic-bezier(.3,.2,.5,1) 1 forwards}@keyframes rm{from{transform:translate(0,0)}to{transform:translate(150px,-380px)}}
.rg{animation:rg 2.4s linear 1 forwards}@keyframes rg{from{transform:rotate(0)}to{transform:rotate(600deg)}}
.rs{opacity:0;animation:rs 2.4s ease-out 1 forwards}@keyframes rs{0%{opacity:0;transform:scale(.4)}15%{opacity:.95}65%{opacity:.8}100%{opacity:0;transform:scale(2.2)}}
.cl{opacity:0;animation:cl 2.8s cubic-bezier(.35,.1,.6,1) 1 forwards}@keyframes cl{0%{opacity:0;transform:translate(0,0) scale(1)}12%{opacity:1}70%{opacity:.95}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.4)}}
.cw{animation:cw 2.8s ease-in-out 1 forwards}@keyframes cw{0%,50%,100%{transform:rotate(0)}25%{transform:rotate(6deg)}75%{transform:rotate(-6deg)}}
.pb{opacity:0;animation:pb 2.2s cubic-bezier(.2,.7,.4,1) 1 forwards}@keyframes pb{0%{opacity:0;transform:translate(0,0)}12%{opacity:1}70%{opacity:.9}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.vd{animation:vd 1.9s cubic-bezier(.4,.1,.7,.9) 1 forwards}@keyframes vd{from{transform:translate(0,0)}to{transform:translate(2140px,-60px)}}
.ro{opacity:0;animation:ro 2.2s 1}@keyframes ro{0%{opacity:0}15%{opacity:.5}60%{opacity:.25}100%{opacity:0}}
.rr{opacity:0;animation:rr 2.2s linear 1}@keyframes rr{0%{opacity:0}8%{opacity:.95}16%{opacity:.2}26%{opacity:.9}38%{opacity:.3}50%{opacity:.85}75%{opacity:.5}100%{opacity:0}}
.et{font:600 13px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.5px;fill:#e9c3d4}.va{font:700 23px 'Segoe UI',system-ui,sans-serif;fill:#fff1f6;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}
<path d="${COPAS_LEJOS}" fill="#47284a"/><path d="${LEJOS}V700H-20Z" fill="#1c1226"/><path d="${LEJOS}" stroke="#4d3456" stroke-opacity=".6" stroke-width="1.5" fill="none"/>
<path d="${CERCA}V1000H-20Z" fill="url(#suelo)"/><path d="${CERCA}" stroke="#4a3050" stroke-opacity=".5" stroke-width="1.5" fill="none"/>
<path d="${ARBOLITOS.map(a => a.tronco).join('')}" fill="#120910"/><path d="${ARBOLITOS.map(a => a.ramas).join('')}" stroke="#120910" stroke-width="2" fill="none"/><g class="xg" opacity="${opAlfombra(c)}"><path d="${ARBOLITOS.map(a => a.copa).join('')}" fill="#5c2a55"/><path d="${ARBOLITOS.map(a => a.luz).join('')}" fill="#86427a"/></g>
<path d="${RIO}" fill="url(#agua)"/><path d="${RIO}" stroke="#3e2c4c" stroke-width="2" fill="none"/><g clip-path="url(#rio)"><use href="#pt" transform="matrix(1 0 0 -.55 0 1236)" opacity=".28"/></g>${brillos}${reflejos}
<use href="#pt"/>
<g class="xg" opacity="${opAlfombra(c)}"><path d="${ALFOMBRA.manto}" fill="#5e2950" opacity=".4"/><path d="${ALFOMBRA.sueltos}" stroke="#c0628f" stroke-width="3" stroke-linecap="round" fill="none"/></g>
${arbolHtml(0, [112, 902], 72, 9)}${arbolHtml(1, [1512, 888], 74, 11)}
${caidas}${rafaga}${evento}
${indicador}
</svg>`
}
