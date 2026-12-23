import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, VELOCIDAD, zetas } from './clawd.ts'
import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'

const { r, n } = azar(7331)

type P = [number, number]
const f1 = (v: number) => +v.toFixed(1)
const xy = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
const entre = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

function divide(c: P[], t: number): [P[], P[]] {
  const [a, b, d, e] = c as [P, P, P, P]
  const ab = entre(a, b, t), bd = entre(b, d, t), de = entre(d, e, t)
  const abd = entre(ab, bd, t), bde = entre(bd, de, t), m = entre(abd, bde, t)
  return [[a, ab, abd, m], [m, bde, de, e]]
}
const punto = (c: P[], t: number) => divide(c, t)[0][3]!
const nums = (v: number[]) => v.map(f1).join(' ').replace(/ -/g, '-')

function trazo(k = 1) {
  let c: P = [0, 0]
  let d = ''
  const q = (p: P): P => [Math.round(p[0] * k) / k, Math.round(p[1] * k) / k]
  const t = {
    M(p: P) {
      c = q(p)
      d += `M${nums(c)}`
      return t
    },
    L(p: P) {
      const e = q(p)
      d += `l${nums([e[0] - c[0], e[1] - c[1]])}`
      c = e
      return t
    },
    C(...ps: P[]) {
      const e = ps.map(q)
      d += `c${nums(e.flatMap(p => [p[0] - c[0], p[1] - c[1]]))}`
      c = e[2]!
      return t
    },
    Z() {
      d += 'z'
      return t
    },
    get d() {
      return d
    },
  }
  return t
}

function suave(p: P[], k = 1, t = trazo(k)) {
  const m = p.length
  const g = (i: number) => p[((i % m) + m) % m]!
  t.M(g(0))
  for (let i = 0; i < m; i++) {
    const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    t.C([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6], c)
  }
  return t.Z().d
}

const mancha = (cx: number, cy: number, rx: number, ry: number, k = 8, desv = 0.25) =>
  suave(
    Array.from({ length: k }, (_, i): P => {
      const a = ((i + r() * 0.4) / k) * Math.PI * 2
      const f = 1 + (r() - 0.5) * 2 * desv
      return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]
    }),
  )

const hex = (a: string, b: string, t: number) =>
  '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')

const L: P = [1301, 317]
const K_HAZ = 2.5
const K_MAR = 1.6

const ESTRELLAS = Array.from({ length: 76 }, (_, i) => ({ x: n(0, 1600), y: n(8, 520), r: n(0.5, 1.5), c: i % 3, d: n(0, 9) })).filter(e => !(e.x > 1150 && e.y > 440))

const NUBES = [
  [250, 160, 230, 20, 0.5],
  [690, 96, 170, 14, 0.38],
  [1000, 214, 140, 11, 0.32],
  [1460, 128, 200, 17, 0.45],
  [120, 300, 120, 9, 0.28],
].map(([x, y, rx, ry, o], i) => ({
  d: mancha(x!, y!, rx!, ry!, 9, 0.2) + mancha(x! + rx! * n(-0.5, 0.5), y! - ry! * 0.7, rx! * n(0.4, 0.6), ry! * 0.9, 7, 0.25),
  o: o!,
  dur: n(70, 110),
  d0: n(0, 60) + i,
}))

const HOR = 566
const MAR = [
  [566, 2, 56, 40],
  [574, 3, 66, 44],
  [585, 5, 78, 47],
  [599, 8, 88, 51],
  [618, 12, 110, 56],
  [642, 18, 138, 61],
  [670, 25, 170, 66],
  [704, 33, 205, 72],
  [752, 46, 255, 79],
  [816, 64, 320, 87],
  [898, 86, 400, 97],
] as const
const NF = MAR.length

const huso = (x: number, y: number, l: number, g: number, cv = 0) => `M${nums([Math.round(x), y])}q${nums([Math.round(l / 2), cv - g, Math.round(l / 2) * 2, 0])}q${nums([-Math.round(l / 2), g * 0.5 + cv, -Math.round(l / 2) * 2, 0])}z`

const FILAS = MAR.map(([y, A, w, dur], i) => {
  const sig = MAR[i + 1]?.[0] ?? 1000
  const hondo = (sig - y) * 0.9
  let x = -w * 2 - n(0, w)
  const forma = trazo().M([x, y])
  let onda = ''
  const caras = [trazo(), trazo(), trazo()]
  const espumas: string[] = []
  while (x < 1600 + w * 2) {
    const ancho = w * n(0.55, 1.6)
    const h = A * n(0.4, 1)
    const xc = x + ancho * n(0.45, 0.62)
    const U: P[] = [[x, y], [x + 0.34 * ancho, y], [xc - 0.2 * ancho, y - h], [xc, y - h]]
    const D: P[] = [[xc, y - h], [xc + 0.1 * ancho, y - h], [x + 0.76 * ancho, y], [x + ancho, y]]
    forma.C(U[1]!, U[2]!, U[3]!).C(D[1]!, D[2]!, D[3]!)
    const fondo = hondo * n(0.7, 1)
    const tono = r()
    if (i >= 2)
      caras[tono < 0.22 ? 2 : tono < 0.6 ? 1 : 0]!
        .M(U[0]!)
        .C(U[1]!, U[2]!, U[3]!)
        .C(D[1]!, D[2]!, D[3]!)
        .C([x + ancho * n(1.15, 1.35), y + fondo], [x - ancho * n(0.15, 0.35), y + fondo], [x, y])
        .Z()
    if (i >= 3 && r() < 0.55) {
      const l = ancho * n(0.06, 0.2)
      const g = l * n(0.035, 0.06)
      onda += huso(x + ancho * n(0.05, 0.9) - l / 2, y - h * n(-0.1, 0.35) + fondo * n(0, 0.45), l, g, -g * n(0.6, 1.6))
    }
    if (i >= 5 && r() < (i >= 9 ? 0.9 : 0.6)) {
      const t0 = n(0.7, 0.86), t1 = n(0.45, 0.8)
      const grosor = h * n(0.16, 0.3)
      const a = (1 - t0) / (1 - t0 + t1)
      const cresta = (s: number) => (s < a ? punto(U, t0 + ((1 - t0) * s) / a) : punto(D, (t1 * (s - a)) / (1 - a)))
      const pinza = 1 + Math.floor(r() * 6)
      const arriba = [0, 0.25, 0.5, 0.75, 1].map((s, j): P => {
        const p = cresta(j % 4 ? s + n(-0.06, 0.06) : s)
        return [p[0], p[1] + n(-0.3, 1.2)]
      })
      const abajo = [0.9, 0.74, 0.58, 0.42, 0.26, 0.1].map((s, j): P => {
        const p = cresta(s + n(-0.04, 0.04))
        return [p[0] + n(-2.5, 2.5), p[1] + grosor * (j === pinza ? n(0.1, 0.25) : n(0.35, 2.1))]
      })
      let d = suave([...arriba, ...abajo])
      for (let q = 0, nq = 1 + Math.floor(r() * 3); q < nq; q++) {
        const p = punto(D, n(0.15, 0.9) * t1)
        const l = ancho * n(0.05, 0.16)
        const g = l * n(0.05, 0.09)
        d += huso(p[0] - l * n(0.2, 0.8), p[1] + grosor * n(1.6, 3.4) + q * grosor * 0.6, l, g, -g * n(0, 0.8))
      }
      espumas.push(d)
    }
    x += ancho
  }
  const calma = ['', '', '', '']
  for (let j = 0, k = Math.round(4 + (sig - y) / 5); j < k; j++) {
    const yy = n(y + 1, sig - 1)
    const p = (yy - HOR) / (1000 - HOR)
    const oscuro = r() < 0.22
    const l = (40 + 380 * p) * n(0.3, 1.3) * (oscuro ? 1.6 : 1)
    const g = (0.35 + 4.5 * p) * n(0.6, 1.3) * (oscuro ? 2.2 : 1)
    calma[oscuro ? 3 : Math.floor(r() * 3)] += huso(n(-120, 1600), yy, l, g, n(-0.6, 0.6) * g)
  }
  const t = i / (NF - 1)
  return {
    y,
    A,
    hondo,
    sway: f1(w * n(0.45, 0.7)),
    dur,
    d0: n(0, dur),
    forma: `${forma.d}V${y + 3}H-2000Z`,
    caras: caras.map(c => c.d),
    onda,
    espumas,
    calma,
    viva: f1(n(0.7, 1.15)),
    luz: hex('#8fc0de', '#6c9ec2', t),
  }
})
const ESPUMAS = FILAS.flatMap((f, i) => f.espumas.map(d => ({ i, d, k: r() }))).sort((a, b) => a.k - b.k)

const ESTELA = (() => {
  let mancha = ''
  for (let j = 0; j < 9; j++) {
    const u = Math.pow((j + n(0, 1)) / 9, 0.8)
    const yy = n(568 + u * 24, 574 + u * 90)
    const l = (260 + 520 * u) * n(0.5, 1.1)
    mancha += huso(1210 - l * n(0.85, 1.05), yy, l, (2 + 12 * u) * n(0.5, 1.2), n(-2, 2))
  }
  const vetas = ['', '']
  for (let j = 0; j < 54; j++) {
    const u = Math.pow(r(), 0.75)
    const yy = n(567 + u * 30, 571 + u * 112)
    const p = (yy - HOR) / (1000 - HOR)
    vetas[u > 0.6 ? 1 : 0] += huso(120 + u * 1040 + n(-50, 50), yy, (16 + 260 * p + 40 * u) * n(0.4, 1.3), (0.4 + 2.6 * p) * n(0.6, 1.2), n(-0.4, 0.4))
  }
  return { mancha, vetas }
})()

const techo = (x: number) => {
  const p: P[] = [[1078, 706], [1090, 692], [1104, 684], [1116, 670], [1130, 664], [1142, 646], [1158, 634], [1166, 614], [1180, 598], [1186, 576], [1196, 562], [1600, 548]]
  const j = Math.max(0, p.findIndex(q => q[0] >= x) - 1)
  const [a, b] = [p[j]!, p[j + 1] ?? p[j]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / Math.max(1, b[0] - a[0])
}

const gota = (x: number, y: number, g: number) => `M${nums([x - g, y])}a${nums([g, g])} 0 1 0 ${nums([2 * g])} 0a${nums([g, g])} 0 1 0 ${nums([-2 * g])} 0`

const penacho = (id: number, alto: number, abre: number, nj: number) => {
  const H = 150 * alto
  const inclina = n(-0.12, 0.06)
  const capas = [trazo(), trazo(), trazo()]
  const vetas = trazo()
  const gotas = ['', '']
  for (let j = 0; j < nj; j++) {
    const u = (j + n(0.15, 0.85)) / nj - 0.5
    const ang = -Math.PI / 2 + inclina + u * 2 * abre
    const h = H * n(0.5, 1) * (1 - Math.abs(u) * 0.7)
    const b0 = u * 50 * alto + n(-6, 6)
    const dobla = n(-0.25, 0.25)
    const an = h * n(0.13, 0.22)
    const dir: P = [Math.cos(ang), Math.sin(ang)]
    const nrm: P = [-dir[1], dir[0]]
    const eje = (t: number): P => [b0 + dir[0] * h * t + dobla * h * t * t, dir[1] * h * t]
    const ancho = (t: number) => an * (0.5 + 1.1 * t) * (1 - 0.3 * t * t)
    const fuera = (t: number, o: number): P => {
      const c = eje(t)
      return [c[0] + nrm[0] * o, c[1] + nrm[1] * o]
    }
    const lado = (s: number) => Array.from({ length: 7 }, (_, q) => fuera(q / 6, s * ancho(q / 6) * (1 + n(-0.3, 0.3) + (q / 6) * n(-0.35, 0.35))))
    const cima = [1, 0, -1].map(k => fuera(n(0.92, 1.22), ancho(1) * (k * 0.75 + n(-0.25, 0.25))))
    suave([...lado(1), ...cima, ...lado(-1).reverse()], 1, capas[j % 3])
    for (let v = 0, nv = 1 + Math.floor(r() * 3); v < nv; v++) {
      const p0 = fuera(n(0.5, 1), ancho(1) * n(-0.8, 0.8))
      const a = ang + n(-0.2, 0.2)
      const l = h * n(0.15, 0.4)
      const p1: P = [p0[0] + Math.cos(a) * l, p0[1] + Math.sin(a) * l]
      const g = n(0.6, 1.5) * alto
      const m = entre(p0, p1, 0.35)
      vetas.M(p0)
      vetas.C(entre(p0, m, 0.5), [m[0] + nrm[0] * g, m[1] + nrm[1] * g], p1).C([m[0] - nrm[0] * g, m[1] - nrm[1] * g], entre(p0, m, 0.5), p0)
    }
    for (let v = 0; v < 4; v++) {
      const p = fuera(n(0.55, 1.4), ancho(1) * n(-2.4, 2.4))
      gotas[v % 2] += gota(p[0], p[1], n(0.6, 1.6) * Math.sqrt(alto))
    }
  }
  const W = (44 + 30 * abre) * alto
  const base = Array.from({ length: 9 }, (_, q): P => {
    const x = -W + (q / 8) * 2 * W
    return [x, -H * 0.16 * (1 - (x / W) ** 2) * n(0.3, 1.4)]
  })
  return `<g id="p${id}"><use href="#q${id}" transform="scale(1.3 1.12)" opacity=".35" filter="url(#vapor)"/><g id="q${id}" filter="url(#fino)" fill="url(#esp)"><path d="${capas[0]!.d}"/><path d="${capas[1]!.d}" fill-opacity=".7"/><path d="${capas[2]!.d}" fill-opacity=".45"/><path d="${suave([[W, 6], [-W, 6], ...base])}"/></g><path d="${vetas.d}" fill-opacity=".45"/><path d="${gotas[0]}" fill-opacity=".85"/><path d="${gotas[1]}" fill-opacity=".45"/></g>`
}
const PLUMAS = penacho(0, 1, 0.5, 5) + penacho(1, 0.9, 0.62, 4) + penacho(2, 1.05, 0.42, 5) + penacho(3, 1.15, 0.36, 7)

const drenaje = (x: number, y: number) =>
  Array.from({ length: 3 + Math.floor(r() * 3) }, () => {
    const x0 = x + n(-36, 36)
    const y0 = Math.max(techo(x0) + 6, y - n(26, 60))
    const largo = y + 2 - y0
    const fase0 = n(0, 6)
    const izq: P[] = []
    const der: P[] = []
    for (let q = 0; q <= 5; q++) {
      const t = q / 5
      const cx = x0 + Math.sin(fase0 + t * 6) * n(0.8, 2.6)
      const a = 0.3 + 1.5 * t * n(0.6, 1.3)
      izq.push([cx - a, y0 + largo * t])
      der.unshift([cx + a * n(0.5, 1.2), y0 + largo * t])
    }
    return suave([...izq, ...der], 2)
  }).join('')

const ROCIOS = (
  [
    [1146, 704, 0.7, 0, -1],
    [1200, 703, 0.95, 1, 1],
    [1268, 702, 1.15, 2, 1],
    [1352, 703, 0.85, 0, 1],
    [1440, 702, 1.05, 1, -1],
    [1530, 704, 0.8, 2, -1],
  ] as const
).map(([x, y, e, k, m]) => ({ x, y, forma: `<use href="#p${k}" transform="translate(${x} ${y}) scale(${m * e} ${e})"/>`, drena: drenaje(x, y), dur: n(5.2, 7.4), d: n(0, 7) }))
const GOLPE = (
  [
    [1192, 3, 1.25, 1.45, 0],
    [1282, 1, -1.05, 1.3, 0.16],
    [1126, 0, 0.9, 1.1, 0.3],
  ] as const
).map(([x, k, sx, sy, d]) => ({ x, d, forma: `<use href="#p${k}" transform="translate(${x} 708) scale(${sx} ${sy})"/>` }))
const ESPUMON = mancha(1212, 704, 130, 8, 11, 0.3)

const LAZO = (() => {
  const capas = [trazo(), trazo()]
  for (let x = 1086 + n(0, 10); x < 1600; x += n(22, 64)) {
    const l = n(16, 54)
    const y = 702 + n(-1.5, 1.5)
    const k = 5 + Math.floor(r() * 4)
    const t = capas[r() < 0.5 ? 0 : 1]!.M([x, y])
    for (let q = 1; q <= k; q++) t.L([x + (l * q) / (k + 1) + n(-2, 2), y - n(0.8, 5) * Math.sin((Math.PI * q) / (k + 1))])
    t.L([x + l, y]).C([x + l * 0.7, y + n(1.5, 3.5)], [x + l * 0.3, y + n(1.5, 3.5)], [x, y]).Z()
  }
  return capas.map(c => c.d)
})()

const REFLEJO = Array.from({ length: 22 }, (_, i) => {
  const t = Math.pow((i + n(0, 0.9)) / 22, 0.9)
  const l = 4 + t * 30 * n(0.4, 1.3)
  return huso(L[0] + n(-1, 1) * (12 + t * 110) - l / 2, 712 + t * 282, l, 0.6 + t * 2.4 * n(0.6, 1.2), n(-0.5, 0.5))
}).join('')

const LANZA: P = [338, 597]
const CIMA: P = [376, 300]
const ESTELA_B = (() => {
  const [dx, dy] = [CIMA[0] - LANZA[0], CIMA[1] - LANZA[1]]
  const l = Math.hypot(dx, dy)
  const [ux, uy] = [dx / l, dy / l]
  const huella = (w: number) =>
    `M${nums([LANZA[0] + uy * w * 0.6, LANZA[1] - ux * w * 0.6])}L${nums([LANZA[0] - uy * w * 0.6, LANZA[1] + ux * w * 0.6])}L${nums([CIMA[0] - uy * w, CIMA[1] + ux * w])}Q${nums([CIMA[0] + ux * w * 1.6, CIMA[1] + uy * w * 1.6, CIMA[0] + uy * w, CIMA[1] - ux * w])}Z`
  return { fino: huella(1.3), ancho: huella(5), dx: f1(dx), dy: f1(dy) }
})()

const CHISPAS = Array.from({ length: 30 }, (_, i) => {
  const a = ((i + n(-0.4, 0.4)) / 30) * Math.PI * 2
  const d = 14 + 76 * Math.sqrt(r())
  return { dx: f1(Math.cos(a) * d), dy: f1(Math.sin(a) * d * 0.85), r: n(1.2, 2.5), c: i % 4 === 0 ? '#fff6e0' : i % 5 === 0 ? '#ff9a6a' : '#ffd27a' }
})

const HUMO = Array.from({ length: 6 }, (_, i) => ({ d: mancha(1217 + n(-2, 2), 487, n(5, 7), n(4, 5), 7, 0.3), k: i * 1.07 }))

const RESACA = (() => {
  const capas = ['', '']
  for (let x = 1084 + n(0, 8); x < 1600; x += n(10, 34)) {
    const y = n(704, 718)
    const l = n(20, 64) * (0.7 + (y - 704) / 24)
    capas[r() < 0.55 ? 0 : 1] += huso(x, y, l, n(0.7, 1.9), n(-0.5, 0.5))
  }
  return capas
})()
const BRILLOS_CALMA = Array.from({ length: 18 }, () => {
  const u = Math.pow(r(), 1.3)
  const yy = 712 + u * 250
  const l = (60 + 340 * u) * n(0.5, 1.2)
  return huso(n(980, 1600) - l / 2, yy, l, (0.35 + 1.2 * u) * n(0.6, 1.2), 0)
}).join('')
const COLUMNA_CALMA = Array.from({ length: 40 }, (_, i) => {
  const t = (i + n(0.1, 0.9)) / 40
  const l = (6 + 46 * t) * n(0.7, 1.15)
  return huso(L[0] + n(-1, 1) * (1 + 6 * t) - l / 2, 712 + t * 285, l, (0.6 + 2.4 * t) * n(0.7, 1.1), 0)
}).join('')

const luzNav = (x: number, y: number, g: string, c: string) => `<circle cx="${x}" cy="${y}" r="10" fill="url(#${g})"/><circle cx="${x}" cy="${y}" r="1.5" fill="${c}"/>`
const BARCO = `<g class="bw" style="animation-delay:RET" fill="url(#estelaB)"><path d="M-46 3Q-120 7-215 12Q-120 9.6-46 4.6Z" fill-opacity=".55"/><path d="M-46-1Q-120-2.6-200-4.8Q-120-.8-46 .4Z" fill-opacity=".35"/><path d="M-42-2Q-72-3.4-118 1Q-72 6-42 4Z" fill-opacity=".8"/><path d="M-150 5q24-1.8 48 0q-24 1.1-48 0ZM-104 3.4q20-1.6 40 0q-20 1-40 0ZM-176 8q20-1.6 40 0q-20 1-40 0ZM-92-1.4q18-1.4 36 0q-18 .9-36 0Z" fill-opacity=".6"/></g>
<path d="M-9 3Q-7.6 15-8.6 30Q-6.6 15-6.8 3Z" fill="#ffe8b0" fill-opacity=".3"/><path d="M11.2 3Q12.6 12 11.6 22Q14 12 13.8 3Z" fill="#6fe3a4" fill-opacity=".5"/>
<path d="M-42-9L28-10Q40-11 47-15Q44-6 36 1H-38Q-42-3-42-9Z" fill="#0b141d"/><path d="M-42-9L28-10Q40-11 47-15L46.4-13.4Q39-9.6 28-8.4L-42-7.6Z" fill="#3a4f61"/>
<path d="M-9-28h1.6v-20h-1.6Z" fill="#141d26"/><path d="M-18-10V-23Q-18-27-14-27H5Q9-27 11-23L15-10Z" fill="#56616c"/><path d="M5-27Q9-27 11-23L15-10H11L8-23Q7-26 5-27Z" fill="#3e4853"/><path d="M-20-28H7Q11-28 12.4-25.6H-20Z" fill="#7a8591"/><path d="M-14-23h6v5h-6ZM-5-23h6v5h-6ZM4-23h4.5l2 5H4Z" fill="#ffd27e" fill-opacity=".9"/>
<path d="M33 1Q40-1 43.4-5Q46-1.6 51 0Q46 2.6 33 1Z" fill="#e4f0f7" fill-opacity=".6"/>
${luzNav(-8.2, -49, 'navB', '#fff8e6')}${luzNav(12.4, -16, 'navV', '#b8ffd6')}`

const ROCA = `<path d="M1330 560L1352 548L1378 541L1404 532L1426 526L1446 512L1470 506L1494 494L1520 490L1548 478L1574 474L1600 468V760H1330Z" fill="#0b1722"/>
<path d="M1446 512L1470 506L1494 494L1520 490L1548 478L1574 474L1600 468V486L1572 492L1540 500L1508 510L1478 520L1452 530Z" fill="#15283a"/>
<path d="M1078 706L1090 692L1104 684L1116 670L1130 664L1142 646L1158 634L1166 614L1180 598L1186 576L1196 562L1206 553L1226 550L1262 549L1300 548L1338 550L1360 547L1384 553L1404 562L1420 578L1442 572L1462 586L1488 598L1514 606L1540 600L1572 612L1600 608V760H1078Z" fill="#11202d"/>
<path d="M1196 562L1206 553L1226 550L1262 549L1300 548L1338 550L1360 547L1384 553L1404 562L1390 567L1352 559L1300 558L1252 560L1214 565Z" fill="#203648"/>
<path d="M1142 646L1158 634L1166 614L1180 598L1186 576L1196 562L1206 584L1194 608L1182 630L1162 652Z" fill="#1a2e40"/>
<path d="M1090 692L1104 684L1116 670L1130 664L1142 676L1122 690L1100 700Z" fill="#1a2d3e"/>
<path d="M1420 578L1442 572L1462 586L1488 598L1514 606L1500 616L1470 606L1440 598Z" fill="#192b3c"/>
<path d="M1252 566L1300 566L1336 572L1322 600L1286 594L1258 604Z" fill="#0e1b27"/>
<path d="M1188 604Q1210 632 1212 646Q1206 672 1203 692Q1203 668 1205 646Q1200 628 1188 604ZM1250 574Q1264 598 1266 612Q1252 638 1245 662Q1250 636 1258 612Q1256 596 1250 574ZM1330 570Q1318 600 1316 622Q1328 660 1338 694Q1324 660 1311 622Q1316 598 1330 570ZM1440 604Q1462 632 1466 652Q1460 674 1452 692Q1456 672 1459 652Q1452 630 1440 604Z" fill="#08121b" fill-opacity=".5"/>
<path d="M1012 708C1016 698 1028 693 1040 698C1046 690 1060 686 1070 694L1076 712H1010Z" fill="#0d1924"/>
<path d="M1350.8 548Q1355.4 539 1358 537Q1356.6 539 1353.2 548ZM1354.8 548Q1357.4 538 1357 535Q1358.6 538 1357.2 548ZM1358.8 548Q1364.4 541 1368 540Q1365.6 541 1361.2 548ZM1392.8 554Q1396.4 546 1399 544Q1397.6 546 1395.2 554ZM1396.8 555Q1396.4 546 1395 544Q1397.6 546 1399.2 555Z" fill="#0a141c"/>`

const ROCA_ESPEJO = ROCA.split('\n').filter((_, i) => [2, 4, 5, 6, 9].includes(i)).join('')

const TORRE = `<path d="M1198 518L1236 492L1274 518Z" fill="#2c2228"/>
<path d="M1211 509V492H1222V502Z" fill="#3d434b"/><path d="M1209 491H1224V494H1209Z" fill="#262b31"/>
<path d="M1202 557V517H1272V557Z" fill="url(#casa)"/>
<path d="M1199 558C1214 553 1240 556 1272 553L1276 562H1198Z" fill="#11202d"/>
<path d="M1209 525H1223V539H1209ZM1239 523H1255V538H1239Z" fill="#141d27"/>
<path d="M1266 556V546H1336V556Z" fill="#3a4049"/>
<path d="M1272 547C1277 470 1281 405 1283 342H1319C1321 405 1325 470 1330 547Z" fill="url(#torre)"/>
<g clip-path="url(#silueta)" fill="url(#banda)"><path d="M1260 368Q1301 375 1342 368V394Q1301 401 1260 394Z"/><path d="M1260 446Q1301 453 1342 446V474Q1301 481 1260 474Z"/></g>
<path d="M1297 432V422Q1300 418 1303 422V432ZM1305 512V502Q1308 498 1311 502V512Z" fill="#1b232c"/>
<path d="M1294 547V532Q1301 524 1308 532V547Z" fill="#1d242b"/>
<path d="M1276 342H1326L1322 336H1280Z" fill="#20272f"/>
<path d="M1281 336V328M1286 336V328M1291 336V328M1296 336V328M1301 336V328M1306 336V328M1311 336V328M1316 336V328M1321 336V328M1279 328H1323" stroke="#20272f" stroke-width="1.4"/>
<path d="M1288 328V304H1314V328Z" fill="#2a2a24"/>`

const LINTERNA = `<path d="M1288 328V304M1296.5 328V304M1305.5 328V304M1314 328V304M1287 305H1315M1287 316H1315" stroke="#1f2328" stroke-width="1.5"/>
<path d="M1284 305Q1288 291 1301 285Q1314 291 1318 305Z" fill="#2a1d20"/><circle cx="1301" cy="282" r="3" fill="#2a1d20"/><path d="M1301 279V265" stroke="#2a1d20" stroke-width="1.3"/>`

const HAZ = (relleno: string) =>
  `<path d="M1301 311L-220 196L-220 452L1301 323Z" fill="${relleno}" fill-opacity=".45"/><path d="M1301 313L-220 252L-220 398L1301 321Z" fill="${relleno}" fill-opacity=".6"/><path d="M1301 315L-220 298L-220 354L1301 319Z" fill="${relleno}" fill-opacity=".8"/>`

const ESQUINA = esquina('ind', 130)
const CSS_APRUEBA = '.ta{opacity:0;animation:ta 2.4s ease-in-out 1 both}@keyframes ta{0%{opacity:0}20%{opacity:1}38%{opacity:.2}58%{opacity:1}100%{opacity:0}}'
const CSS_REPRUEBA = '.tr{opacity:0;animation:tr 2.4s linear 1 both}@keyframes tr{0%{opacity:0}5%,15%{opacity:1}20%,30%{opacity:.08}35%,45%{opacity:1}50%,60%{opacity:.08}65%,75%{opacity:1}100%{opacity:0}}'

const UC = 2.5
const UA = 1.8
const REPOSO: P = [1366, 557]
const MUELLE: P = [1366, 688]
const D_TAREA = 11
const TAREA = recorrido('kt', [[0, ...REPOSO, -1], [0.04, ...REPOSO, 1], [0.09, ...REPOSO, 0], [0.36, ...MUELLE, -1], [0.5, ...MUELLE, 0], [0.78, ...REPOSO, 1], [0.84, ...REPOSO, -1], [1, ...REPOSO, -1]], D_TAREA)
const AL_SUELO = 'translate(3.6px,.2px)'
const CSS_TAREA = TAREA.css + `.ktc{animation:ktc ${D_TAREA}s linear infinite}@keyframes ktc{0%,4%{opacity:0;transform:${AL_SUELO}}4.1%{opacity:1;transform:${AL_SUELO}}8%,78%{transform:none}82%{opacity:1;transform:${AL_SUELO}}82.1%,100%{opacity:0;transform:${AL_SUELO}}}` +
  `.ktg{animation:ktg ${D_TAREA}s linear infinite}@keyframes ktg{0%,4%{opacity:1}4.1%,81.9%{opacity:0}82%,100%{opacity:1}}`
const LATA = '<use href="#kfa" x="15" y="6"/>'
const LATA_SUELO = `<g transform="translate(3.6 .2)">${LATA}</g>`
const DEF_LATA = '<g id="kfa"><path d="M0 .8h3v3H0z" fill="#9a3a2b"/><path d="M2.2.8h.8v3h-.8z" fill="#5e2219"/><path d="M.4 0h1.7v.8h-.5v-.4H.9v.4H.4z" fill="#2f2523"/></g>'
const ESTACIONES: P[] = [[1215, 562], [1253, 561], [1291, 560]]
// Ciclo del ayudante: el farol del sendero se apaga de a poco; da un paso, alza la lata, le echa queroseno, el farol revive y vuelve.
const D_AYUDA = 7
const A_FAROL = 19
const FAENA = recorrido('kh', [[0, 0, 0, 0], [0.14, 0, 0, 0], [0.2, 4, 0, 0], [0.5, 4, 0, 0], [0.56, 0, 0, 0], [1, 0, 0, 0]], D_AYUDA)
const CSS_AYUDA =
  FAENA.css +
  `.khc{animation:khc ${D_AYUDA}s ease-in-out infinite}@keyframes khc{0%,19%{transform:none}21.5%{transform:scale(1.05,.92)}24%{transform:scale(.98,1.03)}27%,44%{transform:none}47%{transform:scale(1.04,.94)}50%,100%{transform:none}}` +
  `.khb{animation:khb ${D_AYUDA}s ease-in-out infinite}@keyframes khb{0%,20%{transform:none}25%{transform:translate(-1px,-5px) rotate(30deg)}29%{transform:translate(-1.6px,-5px) rotate(85deg)}33%{transform:translate(-1.6px,-5.3px) rotate(93deg)}37%{transform:translate(-1.6px,-5px) rotate(85deg)}40%{transform:translate(-1.6px,-5.3px) rotate(95deg)}42%{transform:translate(-1.4px,-5px) rotate(80deg)}46%{transform:translate(-.6px,-2.5px) rotate(20deg)}49%,100%{transform:none}}` +
  `.khr{animation:khr ${D_AYUDA}s linear infinite}@keyframes khr{0%,29.5%{transform:scaleY(0)}31%,40%{transform:none}42%{transform:translateY(5px) scaleY(0)}42.1%,100%{transform:scaleY(0)}}` +
  `.khf{animation:khf ${D_AYUDA}s ease-in-out infinite}@keyframes khf{0%{opacity:.6;transform:scale(.85)}20%{opacity:.42;transform:scale(.72)}26%{opacity:.5;transform:scale(.76)}30%{opacity:.3;transform:scale(.66)}38%{opacity:.36;transform:scale(.68)}44%{opacity:.25;transform:scale(.62)}48%{opacity:1;transform:scale(1.25)}56%{opacity:.9;transform:scale(1.08)}75%{opacity:.75;transform:scale(.95)}100%{opacity:.6;transform:scale(.85)}}` +
  `.khn{animation:khn ${D_AYUDA}s ease-in-out infinite}@keyframes khn{0%{opacity:.75}30%{opacity:.55}44%{opacity:.4}48%{opacity:1}100%{opacity:.75}}`
const DEF_FAROL =
  `<radialGradient id="khz"><stop offset="0" stop-color="#ffd38a" stop-opacity=".7"/><stop offset=".35" stop-color="#ffb860" stop-opacity=".22"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient>` +
  `<g id="khy"><ellipse cy=".5" rx="4.6" ry="1" fill="#04080d" fill-opacity=".55"/><path d="M-2.2 0h4.4v-1.7h-4.4z" fill="#30353a"/><path d="M-1.9-5.6h3.8l-.7-1.1h-2.4z" fill="#30353a"/><path d="M-1.5-6.7q1.5-2.2 3 0" fill="none" stroke="#30353a" stroke-width=".5"/></g>`
const ENTRADA: P[] = [[1640, 688], MUELLE, REPOSO, [1336, 558]]
const CSS_TROPIEZO =
  `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:rotate(-14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}20%{transform:translate(-4px,-20px) rotate(-82deg)}62%{transform:translate(-4px,-20px) rotate(-82deg);animation-timing-function:ease-out}76%{transform:translate(-2px,-10px) rotate(-18deg)}88%,100%{transform:none}}` +
  `.kxp{opacity:0;animation:kxp 1.4s ease-out 1 both}@keyframes kxp{0%{opacity:0;transform:scale(.3)}12%{opacity:.7}100%{opacity:0;transform:translate(var(--x),-14px) scale(1.4)}}`

// Escalera tallada de frente en la roca: huellas cada vez más hondas hacia el muelle, baranda a la derecha.
const ESCALERA = (() => {
  const X = REPOSO[0]
  const pasos: [number, number, number, number][] = []
  for (let y = 559; y < MUELLE[1] - 3; y += 7 + (y - 559) * 0.035 + n(-1.2, 1.8)) pasos.push([y, 25 + (y - 559) * 0.05 + n(-2, 1.5), 25 + (y - 559) * 0.05 + n(-2, 1.5), n(1.3, 2.6)])
  const izq = pasos.map(([y, l]): P => [X - l, y])
  const der = pasos.map(([y, , d]): P => [X + d, y])
  const cuerpo = `M${[...izq, [X - 31, MUELLE[1]] as P, [X + 32, MUELLE[1]] as P, ...der.reverse()].map(xy).join('L')}Z`
  const huellas = pasos.map(([y, l, d, g]) => `M${f1(X - l)} ${f1(y)}H${f1(X + d)}l.6 ${f1(g)}H${f1(X - l - 0.6)}Z`).join('')
  const baranda = pasos.filter((_, i) => i % 3 === 0).map(([y, , d]) => `M${f1(X + d + 2)} ${f1(y)}v-9`).join('')
  const [y0, , d0] = pasos[0]!
  const [y1, , d1] = pasos.at(-1)!
  return `<path d="${cuerpo}" fill="#0c1823"/><path d="M${xy(izq[0]!)}L${xy(izq.at(-1)!)}l7 0L${f1(X - pasos[0]![1] + 4)} ${y0}Z" fill="#06101a" fill-opacity=".6"/><path d="${huellas}" fill="#223a4e"/>` +
    `<path d="${baranda}M${f1(X + d0 + 2)} ${f1(y0 - 9)}L${f1(X + d1 + 2)} ${f1(y1 - 9)}" stroke="#18222c" stroke-width="1.3" fill="none"/>` +
    `<path d="M1314 690L1321 687H1640V697H1314Z" fill="#294459"/><path d="M1314 697H1640V707C1560 709 1470 706 1390 708C1360 709 1330 707 1314 708Z" fill="#132332"/>` +
    `<path d="M1320 671H1335V688H1320Z" fill="#4e2a24"/><path d="M1320 675.5H1335M1320 683H1335" stroke="#2e1a17" stroke-width="1.2"/><path d="M1331 671H1335V688H1331Z" fill="#2e1a17" fill-opacity=".7"/><path d="M1320 671Q1327.5 668.6 1335 671Z" fill="#6a3a30"/>`
})()

// Paseo de una pasada por varios tramos: los porcentajes siguen la longitud de cada tramo.
function ruta(nombre: string, puntos: P[], desdeMs: number, ahoraMs: number, retardo = 0) {
  const tramos = puntos.slice(1).map((p, i) => Math.hypot(p[0] - puntos[i]![0], p[1] - puntos[i]![1]))
  const total = tramos.reduce((a, b) => a + b, 0)
  const dur = Math.max(0.3, total / VELOCIDAD)
  const t = transcurrido(desdeMs, ahoraMs) / 1000 - retardo
  const vivo = enCurso(desdeMs, ahoraMs, (dur + retardo) * 1000)
  let hecho = 0
  const kf = puntos.map((p, i) => `${+(((hecho += i ? tramos[i - 1]! : 0) / total) * 100).toFixed(1)}%{transform:translate(${p[0]}px,${p[1]}px)}`).join('')
  const css = vivo ? `.${nombre}{animation:${nombre} ${dur.toFixed(2)}s linear ${(-t).toFixed(3)}s 1 both}@keyframes ${nombre}{${kf}}` : ''
  return { vivo, css, restante: Math.max(0, dur - t), espera: Math.max(0, -t) }
}

const andante = (anda: number, espera: number, mira: number) => {
  const n = Math.max(1, Math.ceil(anda / 0.5))
  return `<use class="kw1" href="#k1" style="animation-delay:${espera.toFixed(2)}s;animation-iteration-count:${n}"/><use class="kw2" href="#k2" opacity="0" style="animation-delay:${(espera - 0.25).toFixed(2)}s;animation-iteration-count:${n}"/><use href="#kb"/><use href="#ko" x="${mira}"/>`
}

const CSS_COMPAS =
  `.ro{opacity:0;animation:ro 2.4s 1 both}@keyframes ro{0%{opacity:0}10%{opacity:.16}40%{opacity:.1}100%{opacity:0}}` +
  `.rl{opacity:0;animation:rl 2.4s linear 1 both}@keyframes rl{0%{opacity:0}6%{opacity:.95}12%{opacity:.15}20%{opacity:1}28%{opacity:.3}40%{opacity:.9}70%{opacity:.6}100%{opacity:0}}` +
  `.gp{opacity:0;animation:gp 2.2s 1 both}@keyframes gp{0%{opacity:0;transform:scale(.5,.06);animation-timing-function:cubic-bezier(.15,.75,.35,1)}10%{opacity:.75}42%{opacity:.7;transform:translate(-6px,0) skewX(4deg) scale(1,1);animation-timing-function:ease-in}100%{opacity:0;transform:translate(-34px,26px) skewX(16deg) scale(1.25,.62)}}` +
  `.ww{opacity:0;animation:ww 2.4s ease-out 1 both}@keyframes ww{0%{opacity:0;transform:scale(.25,1)}12%{opacity:.6}100%{opacity:0;transform:scale(1.15,1.3)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -32)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-24, -14, -30].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${6 + i * 2}" ry="${3 + i}" fill="#b4c9d6"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  const tarea = enTarea(s)
  const fP = faseAlParar(s, D_TAREA)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(fP), REPOSO, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, `.kt,.kto,.ktq,.ktm,.ktc,.ktg{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g><g class="ktc">${LATA}</g>`
    principal = `<g transform="translate(${xy(REPOSO)})"><g class="kt">${escala(UC, `${sombra()}<g class="ktg">${LATA_SUELO}</g>`)}${evento(escala(UC, cuerpo))}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const enMano = fP >= 0.06 && fP < 0.8
    if (enMano) reglas.push(`.kvc{animation:kvc ${vuelta.dur.toFixed(2)}s linear ${(vuelta.restante - vuelta.dur).toFixed(3)}s 1 both}@keyframes kvc{0%,${Math.max(0, 100 - 40 / vuelta.dur).toFixed(1)}%{transform:none}100%{transform:${AL_SUELO}}}`)
    principal = figura(REPOSO, `${escala(UC, sombra() + (enMano ? '' : LATA_SUELO))}${evento(escala(UC, sprite({ anda: vuelta.restante }) + (enMano ? `<g class="kvc">${LATA}</g>` : '')))}`, 'kv')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}" x="-1"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? GLOBO : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(REPOSO, `${escala(UC, sombra() + LATA_SUELO)}${evento(escala(UC, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }

  const faroles: string[] = []
  const brillos: string[] = []
  const ayudantes = ESTACIONES.map((est, i) => {
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const camino = [...ENTRADA, est]
    const p = entra ? ruta(`kae${i}`, camino, s.ayudantesMs, ahoraMs, i * 0.9) : sale ? ruta(`kas${i}`, [...camino].reverse(), s.ayudantesMs, ahoraMs, (s.ayudantesAntes - 1 - i) * 0.8) : null
    if (sale && !p?.vivo) return ''
    const d = enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)
    const fase = `style="animation-delay:${d}"`
    const anima = (clase: string) => (p?.vivo ? '' : `class="${clase}" ${fase} `)
    faroles.push(`<g transform="translate(${est[0] + A_FAROL} ${est[1] + 1})"><use href="#khy"/><path ${anima('khn')}d="M-1.5-1.7h3v-3.9h-3z" fill="#ffd98a" opacity=".75"/></g>`)
    brillos.push(`<g transform="translate(${est[0] + A_FAROL} ${est[1] - 2.5})"><circle ${anima('khf')}r="17" fill="url(#khz)" opacity=".7"/></g>`)
    if (p?.vivo) {
      reglas.push(p.css)
      return figura(sale ? camino[0]! : est, `${escala(UA, sombra())}${evento(escala(UA, andante(p.restante - p.espera, p.espera, sale ? 1 : -1) + LATA), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const cuerpo = `<g class="khq" ${fase}><use href="#k1"/></g><g class="khm" ${fase}><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g transform="translate(1 0)"><g class="kho" ${fase}><use href="#ko"/></g></g><g class="khb" style="transform-origin:16.5px 8.3px;animation-delay:${d}">${LATA}</g>`
    const chorro = `<g transform="translate(${est[0] + A_FAROL - 0.35} ${est[1] - 11.3})"><rect class="khr" ${fase} width=".7" height="5.5" fill="#e8c98a" fill-opacity=".85" transform="scale(1 0)"/></g>`
    return `${chorro}<g transform="translate(${est[0]} ${est[1]})"><g class="kh" ${fase}>${escala(UA, sombra())}<g class="khc" ${fase}>${evento(escala(UA, cuerpo), true)}</g></g></g>`
  }).join('')
  if (!faroles.length) return `${principal}${ayudantes}`
  if (ayudantes.includes('class="kh"')) reglas.push(CSS_AYUDA)
  return `<defs>${DEF_FAROL}</defs>${principal}${faroles.join('')}${ayudantes}${brillos.join('')}`
}

export function faro(s: Estado, ahoraMs: number): string {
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
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + CSS_COMPAS)

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const mueveC = c !== cA
  const fuel = 1 - unidad(s.limite, 0)
  const fuelA = 1 - unidad(antesL, 0)
  const mueveL = fuel !== fuelA

  const altura = (v: number) => 0.08 + 0.92 * Math.pow(v, 1.3)
  const espuma = (v: number) => Math.min(1, Math.max(0, (v - 0.1) / 0.85))
  const rocio = (v: number) => 0.1 + 0.9 * Math.pow(v, 1.15)
  const escRocio = (v: number) => `scale(${(0.45 + 0.55 * rocio(v)).toFixed(4)},${rocio(v).toFixed(4)})`

  const ne = ESPUMAS.length
  const es = unionItems(ne, espuma(c), espuma(cA), mueveC)
  if (es.total > es.desde) reglas.push(es.sale ? pasoC('xfo', 'opacity:1') : pasoC('xfi', 'opacity:0'))
  const espumasDe = (fila: number) =>
    ESPUMAS.slice(0, es.total)
      .map((e, j) => (e.i !== fila ? '' : j < es.desde ? `<path d="${e.d}"/>` : es.sale ? `<path class="xfo" opacity="0" d="${e.d}"/>` : `<path class="xfi" d="${e.d}"/>`))
      .join('')

  const tono = (v: number) => 0.06 + 0.94 * Math.pow(v, 0.8)
  const calma = (v: number) => 0.1 + 0.9 * (1 - v) ** 2
  if (mueveC)
    reglas.push(
      pasoC('xa', `transform:scaleY(${altura(cA).toFixed(4)})`),
      pasoC('xs', `transform:${escRocio(cA)}`),
      pasoC('xl', `opacity:${(0.12 + 0.8 * cA).toFixed(4)}`),
      pasoC('xt', `opacity:${tono(cA).toFixed(4)}`),
      pasoC('xq', `opacity:${calma(cA).toFixed(4)}`),
    )
  const fila = (i: number) => {
    const f = FILAS[i]!
    return `<rect y="${f.y}" width="1600" height="${1000 - f.y}" fill="url(#mar)"/><g class="ol" style="--t:${f.sway}px;${fase(f.dur, K_MAR, f.d0, 2)}"><g class="xa" style="transform-origin:0 ${f.y}px;transform:scaleY(${altura(c).toFixed(4)})"><g class="ob" style="transform-origin:0 ${f.y}px;${fase(f.dur * 0.37, K_MAR, f.d0, 2)}">
<path d="${f.forma}" fill="url(#mar)"/><g class="xt" opacity="${tono(c).toFixed(4)}">${i >= 2 ? `<g fill="url(#g${i})"><path d="${f.caras[0]}" fill-opacity="${f1(f.viva * 0.6)}"/><path d="${f.caras[1]}" fill-opacity="${f1(f.viva * 0.9)}"/><path d="${f.caras[2]}" fill-opacity="${f1(f.viva * 0.4)}"/></g>` : ''}${f.onda && `<path d="${f.onda}" fill="${f.luz}" fill-opacity=".2"/>`}</g>${i >= 5 ? `<g fill="url(#cresta)" filter="url(#fino)">${espumasDe(i)}</g>` : ''}</g></g></g>
<g class="xq" opacity="${calma(c).toFixed(4)}">${f.calma.map((d, k) => `<path class="q${k}" d="${d}"/>`).join('')}</g>`
  }
  const gradientes = FILAS.map(
    (f, i) =>
      `<linearGradient id="g${i}" x1="0" y1="${f.y - f.A}" x2="0" y2="${f1(f.y + f.hondo)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${f.luz}" stop-opacity=".5"/><stop offset=".3" stop-color="${f.luz}" stop-opacity=".14"/><stop offset=".55" stop-color="${f.luz}" stop-opacity="0"/><stop offset=".58" stop-color="#020a12" stop-opacity="0"/><stop offset=".8" stop-color="#020a12" stop-opacity=".3"/><stop offset="1" stop-color="#020a12" stop-opacity="0"/></linearGradient>`,
  ).join('')

  const rocios = ROCIOS.map(
    p => `<g class="xs" style="transform-origin:${p.x}px ${p.y}px;transform:${escRocio(c)}"><g class="sp" style="transform-origin:${p.x}px ${p.y}px;${fase(p.dur, K_MAR, p.d)}">${p.forma}</g><path class="dr" style="${fase(p.dur, K_MAR, p.d)}" d="${p.drena}" fill="url(#esp)" fill-opacity=".7"/></g>`,
  ).join('')

  const alcance = (v: number) => `scale(${(0.22 + 0.78 * v).toFixed(4)},${(0.55 + 0.45 * v).toFixed(4)})`
  const brilloHaz = (v: number) => 0.3 + 0.7 * v
  const luzLampara = (v: number) => 0.25 + 0.75 * v
  if (mueveL)
    reglas.push(
      pasoL('xbr', `transform:${alcance(fuelA)}`),
      pasoL('xbo', `opacity:${brilloHaz(fuelA).toFixed(4)}`),
      pasoL('xho', `opacity:${luzLampara(fuelA).toFixed(4)}`),
      pasoL('xro', `opacity:${(0.55 * fuelA).toFixed(4)}`),
    )

  const encendido = (w: number) => 0.12 + 0.88 * w
  const halo = (w: number) => 0.7 + 0.3 * w
  if (hayTrabajo) reglas.push(pasoT('xw', `opacity:${encendido(w0).toFixed(4)}`), pasoT('xhw', `opacity:${halo(w0).toFixed(4)}`), pasoT('xhu', `opacity:${w0.toFixed(4)}`))
  const humo = s.trabajando || hayTrabajo
    ? `<g class="xhu" opacity="${w1}" fill="#8796a6">${HUMO.map(h => `<path class="hm" style="transform-origin:1217px 488px;${fase(6.4, 1, h.k)}" d="${h.d}"/>`).join('')}</g>`
    : ''

  const estrellas = ESTRELLAS.map(e => `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase([5, 7, 9][e.c]!, 1, e.d)}"/>`).join('')
  const nubes = NUBES.map(nb => `<g class="nb" style="${fase(nb.dur, 1, nb.d0, 2)}"><path d="${nb.d}" fill="#1c3550" fill-opacity="${nb.o}" filter="url(#borde)"/></g>`).join('')

  const ret = `style="animation-delay:${retraso()}"`
  const gaviota = `<g class="gx" ${ret}><g class="gy" ${ret}><g transform="scale(1.6)"><g class="gw" ${ret}><path d="M-2 0Q-6-9-12-9Q-19-8-27-1Q-18-5-12-5Q-6-4-2 3ZM2 0Q6-9 12-9Q19-8 27-1Q18-5 12-5Q6-4 2 3Z" fill="#dbe2e9"/></g><path d="M-9 1Q-5-3 0-1Q8 0 12 2Q6 4-1 3Q-6 3-9 1Z" fill="#eef2f5"/><path d="M-9 1L-12 0" stroke="#e0a64a" stroke-width="1.4"/></g></g></g>`
  const enCima = `transform-origin:${CIMA[0]}px ${CIMA[1]}px`
  const bengala =
    `<g class="fd" ${ret}><g class="fs" style="transform-origin:${LANZA[0]}px ${LANZA[1]}px;animation-delay:${retraso()}"><path d="${ESTELA_B.ancho}" fill="url(#humoB)" opacity=".35" filter="url(#vapor)"/><path d="${ESTELA_B.fino}" fill="url(#humoB)" filter="url(#fino)"/></g></g>` +
    `<g class="fh" ${ret}><circle cx="${LANZA[0]}" cy="${LANZA[1]}" r="12" fill="url(#bengala)"/><circle cx="${LANZA[0]}" cy="${LANZA[1]}" r="1.8" fill="#fff6e0"/></g>` +
    `<g class="fg" style="${enCima};animation-delay:${retraso(0.7)}"><circle cx="${CIMA[0]}" cy="${CIMA[1]}" r="120" fill="url(#bengala)"/><circle cx="${CIMA[0]}" cy="${CIMA[1]}" r="16" fill="url(#destello)"/><circle cx="${CIMA[0]}" cy="${CIMA[1]}" r="2.4" fill="#fff8e6"/></g>` +
    CHISPAS.map(k => `<circle class="fk" style="--dx:${k.dx}px;--dy:${k.dy}px;animation-delay:${retraso(0.7)}" cx="${CIMA[0]}" cy="${CIMA[1]}" r="${k.r}" fill="${k.c}"/>`).join('')
  const reflejoB = `<path class="fc" style="animation-delay:${retraso(0.7)}" d="M${CIMA[0] - 4} 570C${CIMA[0] - 8} 600 ${CIMA[0] - 16} 640 ${CIMA[0] - 20} 690H${CIMA[0] + 16}C${CIMA[0] + 12} 640 ${CIMA[0] + 6} 600 ${CIMA[0] + 4} 570Z" fill="url(#reflejoB)" filter="url(#suave)"/>`

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const barra = (v: number | null) => Math.min(1, Math.max(0, (v ?? 0) / 100))
  if (barra(antesC) !== barra(s.contexto)) reglas.push(pasoC('xbc', `transform:scaleX(${barra(antesC).toFixed(4)})`))
  if (barra(antesL) !== barra(s.limite)) reglas.push(pasoL('xbl', `transform:scaleX(${barra(antesL).toFixed(4)})`))
  const filaInd = (y: number, glifo: string, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean, color: string, clase: string) =>
    `${glifo}<text x="40" y="${y + 13}" class="et">${etiqueta}</text>` +
    `<text x="214" y="${y + 20}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="214" y="${y + 20}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}` +
    `<path d="M40 ${y + 30}H214" stroke="#fff" stroke-opacity=".12" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path class="${clase}" style="transform-origin:40px 0;transform:scaleX(${barra(v).toFixed(4)})" d="M40 ${y + 30}H214" stroke="${color}" stroke-width="3.5"/>`
  const indicador = `<g class="ind"><path d="M10 0H220Q232 0 232 12V92Q232 104 220 104H10Q-2 104-2 92V12Q-2 0 10 0Z" fill="#07111b" fill-opacity=".82"/>
${filaInd(12, '<path d="M12 23q4-5 8 0t8 0M12 29q4-5 8 0t8 0" stroke="#8fc3e0" stroke-width="1.7" fill="none" stroke-linecap="round"/>', etq.contexto, s.contexto, s.contextoTxt, 0, fundeC, '#8fc3e0', 'xbc')}
<path d="M14 52H218" stroke="#f2c46b" stroke-opacity=".16"/>
${filaInd(60, '<path d="M20 64C25 70 26 74 20 79C14 74 15 70 20 64ZM20 72C22 75 22 77 20 79C18 77 18 75 20 72Z" fill="#f2c46b" fill-rule="evenodd"/><path d="M15 82H25" stroke="#f2c46b" stroke-width="1.6" stroke-linecap="round"/>', etq.limite, s.limite, s.limiteTxt, 1, fundeL, '#f2c46b', 'xbl')}</g>`

  const haz = fase(16, K_HAZ)
  const velo = (espera: boolean, calma: boolean) => [espera ? 0 : calma ? 0.35 : 1, espera ? 0.5 : calma ? 0.4 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xv${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xv${i}" opacity="${veloAhora[i]}">${html}</g>`)
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)
  const evento =
    ev === 'rayo'
      ? `<rect class="ro ${compas.en('ro')}" width="1600" height="1000" fill="#6e1420"/>`
      : ev === 'fugaz'
        ? gaviota
        : ev === 'compacta'
          ? `<g class="cg" ${ret}><rect x="880" y="696" width="720" height="304" fill="url(#calmaR)" mask="url(#calmaM)"/><g mask="url(#reflejoM)"><g transform="matrix(1 0 0 -1 0 1412)">${ROCA_ESPEJO}</g></g><path d="${COLUMNA_CALMA}" fill="url(#calmaC)"/><path d="${BRILLOS_CALMA}" fill="#b8d8ec" fill-opacity=".2"/></g><g class="cs" ${ret} fill="#e4f0f7"><path d="${RESACA[0]}" fill-opacity=".75"/><path d="${RESACA[1]}" fill-opacity=".4"/></g>`
          : ''
  // Tests: el farol del mástil de la lancha respira en verde dos veces o parpadea en rojo.
  const senal = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (senal) reglas.push(ev === 'aprueba' ? CSS_APRUEBA : CSS_REPRUEBA)
  const mastil = senal ? `<g class="${ev === 'aprueba' ? 'ta' : 'tr'}" ${ret}><circle cx="350" cy="559" r="46" fill="url(#mastil)"/><circle cx="350" cy="559" r="2.3" fill="${senal}"/></g>` : ''
  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(350 559)', 105, `<ellipse cy="98" rx="8" ry="44" fill="url(#leg)"/><circle r="2.8" fill="${AMBAR}"/><circle r="1.3" fill="#fff0cc"/>`)
  const barco = ev === 'envio' ? `<g transform="translate(1196 722)"><g class="bv" ${ret}><g class="bk" ${ret}>${BARCO.replace('RET', retraso())}</g></g></g>` : ''

  const cRl = ev === 'rayo' ? compas.en('rl') : ''
  const cWw = ev === 'rayo' ? compas.en('ww', 0.05) : ''
  const golpes = ev === 'rayo' ? GOLPE.map(g => `<g class="gp ${compas.en('gp', g.d)}" style="transform-origin:${g.x}px 708px">${g.forma}</g>`).join('') : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + DEF_LATA + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="570" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#040913"/><stop offset=".6" stop-color="#0b1a2c"/><stop offset="1" stop-color="#1d3550"/></linearGradient>
<linearGradient id="luz" x1="1301" y1="0" x2="-220" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2c8" stop-opacity=".55"/><stop offset=".4" stop-color="#fff2c8" stop-opacity=".16"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></linearGradient>
<linearGradient id="roja" x1="1301" y1="0" x2="-220" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff4a3a" stop-opacity=".7"/><stop offset=".5" stop-color="#ff4a3a" stop-opacity=".2"/><stop offset="1" stop-color="#ff4a3a" stop-opacity="0"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#ffd98a" stop-opacity=".42"/><stop offset=".35" stop-color="#ffd98a" stop-opacity=".12"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="destello"><stop offset="0" stop-color="#fffaf0"/><stop offset=".18" stop-color="#ffe7a8" stop-opacity=".8"/><stop offset=".5" stop-color="#ffd98a" stop-opacity=".18"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="alarma"><stop offset="0" stop-color="#ff6a50" stop-opacity=".95"/><stop offset=".4" stop-color="#e0302a" stop-opacity=".35"/><stop offset="1" stop-color="#e0302a" stop-opacity="0"/></radialGradient>
<radialGradient id="vidrio" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#fffbe8"/><stop offset=".45" stop-color="#ffd987"/><stop offset="1" stop-color="#d79a3c"/></radialGradient>
<radialGradient id="ventana"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".5"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
<radialGradient id="bengala"><stop offset="0" stop-color="#fff3d0" stop-opacity=".7"/><stop offset=".3" stop-color="#ffd27a" stop-opacity=".2"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
<linearGradient id="torre" x1="1272" y1="0" x2="1330" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b4bcc6"/><stop offset=".45" stop-color="#8b95a1"/><stop offset="1" stop-color="#46515d"/></linearGradient>
<linearGradient id="banda" x1="1272" y1="0" x2="1330" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9a3a3f"/><stop offset=".5" stop-color="#7a2a31"/><stop offset="1" stop-color="#43171d"/></linearGradient>
<linearGradient id="casa" x1="1202" y1="0" x2="1272" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7b838d"/><stop offset="1" stop-color="#4c5560"/></linearGradient>
<clipPath id="silueta"><path d="M1272 547C1277 470 1281 405 1283 342H1319C1321 405 1325 470 1330 547Z"/></clipPath>
<linearGradient id="mar" x1="0" y1="${HOR}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2d5878"/><stop offset=".05" stop-color="#244b6b"/><stop offset=".2" stop-color="#1a3a56"/><stop offset=".45" stop-color="#132c44"/><stop offset=".75" stop-color="#0c1f33"/><stop offset="1" stop-color="#081627"/></linearGradient>
<linearGradient id="esp" x2="0" y2="1"><stop offset="0" stop-color="#e4f0f7" stop-opacity=".08"/><stop offset=".5" stop-color="#e4f0f7" stop-opacity=".5"/><stop offset="1" stop-color="#e4f0f7" stop-opacity=".95"/></linearGradient>
<linearGradient id="estela" x1="1190" y1="0" x2="100" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".2"/><stop offset=".45" stop-color="#ffe2a8" stop-opacity=".06"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></linearGradient>
<linearGradient id="columna" x1="0" y1="712" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd98a" stop-opacity=".16"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>
<filter id="borde" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="fino" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.2"/></filter><filter id="vapor" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter><filter id="suave" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
${
  ev === 'compacta'
    ? `<radialGradient id="calmaR" gradientUnits="userSpaceOnUse" cx="1330" cy="740" r="440" gradientTransform="matrix(1 0 0 .55 0 333)"><stop offset="0" stop-color="#244560" stop-opacity=".8"/><stop offset=".55" stop-color="#1f3d58" stop-opacity=".6"/><stop offset="1" stop-color="#1f3d58" stop-opacity="0"/></radialGradient><linearGradient id="calmaV" x1="0" y1="700" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/><stop offset=".15" stop-color="#fff"/></linearGradient><mask id="calmaM" maskUnits="userSpaceOnUse" x="880" y="696" width="720" height="304"><rect x="880" y="696" width="720" height="304" fill="url(#calmaV)"/></mask><linearGradient id="reflejoV" x1="0" y1="705" x2="0" y2="850" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="reflejoM" maskUnits="userSpaceOnUse" x="990" y="705" width="610" height="150"><rect x="990" y="705" width="610" height="150" fill="url(#reflejoV)"/></mask><linearGradient id="calmaC" x1="0" y1="712" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffdf9a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>`
    : ev === 'envio'
      ? `<radialGradient id="navB"><stop offset="0" stop-color="#fff2cc" stop-opacity=".8"/><stop offset=".35" stop-color="#ffe2a0" stop-opacity=".2"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient><radialGradient id="navV"><stop offset="0" stop-color="#9dffc6" stop-opacity=".8"/><stop offset=".35" stop-color="#4ee08e" stop-opacity=".22"/><stop offset="1" stop-color="#4ee08e" stop-opacity="0"/></radialGradient><linearGradient id="glare" x1="1201" y1="0" x2="1401" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2cc" stop-opacity="0"/><stop offset=".5" stop-color="#fffaf0" stop-opacity=".85"/><stop offset="1" stop-color="#fff2cc" stop-opacity="0"/></linearGradient><linearGradient id="estelaB" x1="-210" y1="0" x2="-40" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e4f0f7" stop-opacity="0"/><stop offset="1" stop-color="#e4f0f7" stop-opacity=".75"/></linearGradient>`
      : ''
}
<linearGradient id="cresta" x2="0" y2="1"><stop offset="0" stop-color="#e2eef6" stop-opacity=".9"/><stop offset=".45" stop-color="#d8e8f2" stop-opacity=".62"/><stop offset="1" stop-color="#d8e8f2" stop-opacity=".04"/></linearGradient>
${ev === 'cometa' ? `<linearGradient id="humoB" x1="${LANZA[0]}" y1="${LANZA[1]}" x2="${CIMA[0]}" y2="${CIMA[1]}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e8d8c0" stop-opacity=".25"/><stop offset=".6" stop-color="#f0dcc0" stop-opacity=".45"/><stop offset="1" stop-color="#fff0d0" stop-opacity=".9"/></linearGradient><linearGradient id="reflejoB" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></linearGradient>` : ''}
${senal ? `<radialGradient id="mastil"><stop offset="0" stop-color="${senal}" stop-opacity=".8"/><stop offset=".12" stop-color="${senal}" stop-opacity=".35"/><stop offset="1" stop-color="${senal}" stop-opacity="0"/></radialGradient>` : ''}${gradientes}${PLUMAS}
</defs><style>
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.15}50%{opacity:.9}}
.nb{animation-name:nb;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nb{from{transform:translateX(-36px)}to{transform:translateX(36px)}}
.ol{animation-name:ol;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ol{from{transform:translateX(calc(var(--t)*-1))}to{transform:translateX(var(--t))}}
.ob{animation-name:ob;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ob{from{transform:scaleY(.8)}to{transform:scaleY(1.1)}}
.hz{transform-origin:1301px 317px;animation-name:hz;animation-iteration-count:infinite}@keyframes hz{0%,100%{transform:scaleX(1);opacity:1;animation-timing-function:cubic-bezier(.12,0,.39,0)}25%{transform:scaleX(.02);opacity:.08;animation-timing-function:cubic-bezier(.61,1,.88,1)}50%{transform:scaleX(-1);opacity:.9;animation-timing-function:cubic-bezier(.12,0,.39,0)}75%{transform:scaleX(-.02);opacity:.05;animation-timing-function:cubic-bezier(.61,1,.88,1)}}
.fl{animation-name:fl;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes fl{0%,100%{opacity:.12}18%{opacity:.3}25%{opacity:1}32%{opacity:.3}50%{opacity:.12}75%{opacity:.02}}
.sp{animation-name:sp;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes sp{0%{transform:scale(.5,.08);opacity:0}12%{opacity:1}50%{transform:scale(1,1);opacity:.85}82%{opacity:.2}100%{transform:scale(1.15,1.05);opacity:0}}
.q0{fill:#a9cde4;fill-opacity:.07}.q1{fill:#a9cde4;fill-opacity:.13}.q2{fill:#b8d8ec;fill-opacity:.22}.q3{fill:#030b14;fill-opacity:.22}
.dr{opacity:0;animation-name:dr;animation-timing-function:ease-in;animation-iteration-count:infinite}@keyframes dr{0%,40%{transform:translateY(-6px);opacity:0}58%{opacity:.9}100%{transform:translateY(7px);opacity:0}}
.bt{transform-origin:338px 614px;animation-name:bt;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes bt{from{transform:rotate(-2deg)}to{transform:rotate(2.4deg) translateY(1.5px)}}
.hm{opacity:0;animation-name:hm;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes hm{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:.4}100%{transform:translate(-26px,-64px) scale(2);opacity:0}}
.rf{animation-name:rf;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes rf{from{opacity:.4}to{opacity:1}}
.gx{transform:translateX(-200px);animation:gx 2.6s linear 1 both}@keyframes gx{from{transform:translateX(1690px)}to{transform:translateX(-130px)}}
.gy{animation:gy 2.6s ease-in-out 1 both}@keyframes gy{0%{transform:translateY(246px)}55%{transform:translateY(296px)}100%{transform:translateY(270px)}}
.gw{animation:gw 2.6s linear 1 both}@keyframes gw{0%,10%,20%,62%,70%,100%{transform:scaleY(1)}5%,15%,66%{transform:scaleY(-.45)}}
.fs{animation:fs 2.6s 1 both}@keyframes fs{0%{transform:scale(0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}27%,100%{transform:scale(1)}}
.fd{opacity:0;animation:fd 2.6s 1 both}@keyframes fd{0%,27%{opacity:1;transform:translate(0,0)}75%{opacity:0;transform:translate(-18px,5px)}100%{opacity:0;transform:translate(-22px,6px)}}
.fh{opacity:0;animation:fh 2.6s 1 both}@keyframes fh{0%{opacity:1;transform:translate(0,0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}27%{opacity:1;transform:translate(${ESTELA_B.dx}px,${ESTELA_B.dy}px)}31%,100%{opacity:0;transform:translate(${ESTELA_B.dx}px,${ESTELA_B.dy}px)}}
.fg{opacity:0;animation:fg 1.9s 1 both}@keyframes fg{0%{opacity:0;transform:scale(.3);animation-timing-function:ease-out}8%{opacity:1;transform:translate(0,2px) scale(1)}55%{opacity:.85}100%{opacity:0;transform:translate(-18px,62px) scale(.8)}}
.fc{opacity:0;animation:fc 1.9s 1 both}@keyframes fc{0%{opacity:0}10%{opacity:1}55%{opacity:.8}100%{opacity:0}}
.fk{opacity:0;animation:fk 1.9s 1 both}@keyframes fk{0%{opacity:0;transform:translate(0,0);animation-timing-function:cubic-bezier(.1,.8,.3,1)}6%{opacity:1}45%{transform:translate(var(--dx),var(--dy));animation-timing-function:cubic-bezier(.5,0,.9,.6)}80%{opacity:.7}100%{opacity:0;transform:translate(calc(var(--dx)*1.12),calc(var(--dy) + 70px))}}
.bl{animation:bl 1.9s 1 both}@keyframes bl{0%,100%{opacity:.35}30%{opacity:1}}
.cr{animation:cr 3s ease-in-out 1 both}@keyframes cr{0%,100%{opacity:1;transform:scaleY(1)}30%,58%{opacity:.08;transform:scaleY(.35)}}
.cs{opacity:0;animation:cs 3s ease-out 1 both}@keyframes cs{0%{opacity:0;transform:translateY(-4px)}12%{opacity:1}55%{opacity:.55;transform:translateY(12px)}100%{opacity:0;transform:translateY(24px)}}
.cg{opacity:0;animation:cg 3s ease-in-out 1 both}@keyframes cg{0%,100%{opacity:0}28%,60%{opacity:1}}
.bv{opacity:0;animation:bv 3s cubic-bezier(.45,0,.85,.6) 1 both}@keyframes bv{0%{opacity:0;transform:translate(0,0) scale(.96)}10%,90%{opacity:1}100%{opacity:0;transform:translate(480px,16px) scale(1.1)}}
.bk{animation:bk 3s ease-in-out 1 both}@keyframes bk{0%,100%{transform:rotate(0)}25%{transform:rotate(-1.6deg) translateY(1px)}55%{transform:rotate(1deg)}80%{transform:rotate(-1.2deg) translateY(1px)}}
.bw{opacity:0;animation:bw 3s ease-out 1 both}@keyframes bw{0%{opacity:0;transform:scaleX(.3)}40%,100%{opacity:1;transform:scaleX(1)}}
.df{opacity:0;animation:df 3s ease-out 1 both}@keyframes df{0%{opacity:0}5%{opacity:1}14%{opacity:.05}23%{opacity:1}32%{opacity:.05}41%{opacity:1}62%,100%{opacity:0}}
.et{font:600 10.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.6px;fill:#a9bccb}.va{font:700 21px 'Segoe UI',system-ui,sans-serif;fill:#f7e8c6;text-anchor:end}
${compas.css(CSS_COMPAS + [...new Set(reglas)].join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}${nubes}
<path d="M30 568C60 557 92 552 122 554C150 548 172 542 198 546C224 548 244 558 266 568Z" fill="#0d1c2b"/>
${conVelo(0, `<g class="xbo" opacity="${brilloHaz(fuel).toFixed(4)}"><g class="xbr" style="transform-origin:${L[0]}px ${L[1]}px;transform:${alcance(fuel)}"><g class="hz" style="${haz}"><g filter="url(#suave)">${HAZ('url(#luz)')}</g>${ev === 'rayo' ? `<g class="rl ${cRl}">${HAZ('url(#roja)')}</g>` : ''}</g></g></g>`)}
${fila(0)}${fila(1)}${fila(2)}${fila(3)}
<g class="bt" style="${fase(7, K_MAR, 0, 2)}"><path d="M302 608L372 606C368 612 364 618 356 621H312C306 617 304 612 302 608Z" fill="#0a121a"/><path d="M322 608V594H344V608Z" fill="#1a2530"/><path d="M326 598H332V603H326Z" fill="#ffd27e"/><path d="M350 606V560M350 568L372 604" stroke="#141d26" stroke-width="1.6"/><circle${ev === 'cometa' ? ` class="bl" ${ret}` : ''} cx="350" cy="559" r="9" fill="url(#halo)" opacity=".35"/><circle cx="350" cy="559" r="1.8" fill="#ffe8b0"/>${mastil}${llamada}</g>
${ev === 'cometa' ? bengala : ''}${fila(4)}${fila(5)}${fila(6)}${ev === 'cometa' ? reflejoB : ''}
${conVelo(0, `<g class="xbo" opacity="${brilloHaz(fuel).toFixed(4)}"><g class="hz" style="${haz}"><path d="${ESTELA.mancha}" fill="url(#estela)" filter="url(#suave)"/><path d="${ESTELA.vetas[0]}" fill="#ffe2a8" fill-opacity=".12"/><path d="${ESTELA.vetas[1]}" fill="#ffe8b8" fill-opacity=".26"/></g></g>`)}
${ROCA}${ESCALERA}${TORRE}
<g class="xw" opacity="${encendido(w1).toFixed(4)}"><ellipse cx="1234" cy="548" rx="58" ry="20" fill="url(#ventana)"/><path d="M1209 525H1223V539H1209ZM1239 523H1255V538H1239ZM1297 432V422Q1300 418 1303 422V432ZM1305 512V502Q1308 498 1311 502V512Z" fill="#ffcf7a"/></g>
<path d="M1216 525V539M1209 532H1223M1247 523V538M1239 530.5H1255" stroke="#2a2f36" stroke-width="1.3"/>
${humo}
<g class="xho" opacity="${luzLampara(fuel).toFixed(4)}"><path d="M1288 328V304H1314V328Z" fill="url(#vidrio)"/></g>${ev === 'envio' ? `<path class="df" ${ret} d="M1288 328V304H1314V328Z" fill="#fffbf0"/>` : ''}${LINTERNA}
<g class="xho" opacity="${luzLampara(fuel).toFixed(4)}"><g class="xhw" opacity="${halo(w1).toFixed(4)}"><circle cx="${L[0]}" cy="${L[1]}" r="300" fill="url(#halo)"/></g><circle class="fl" style="${haz}" cx="${L[0]}" cy="${L[1]}" r="170" fill="url(#destello)"/></g>
${ev === 'rayo' ? `<circle class="rl ${cRl}" cx="${L[0]}" cy="${L[1]}" r="130" fill="url(#alarma)"/>` : ''}${ev === 'envio' ? `<g class="df" ${ret}><circle cx="${L[0]}" cy="${L[1]}" r="150" fill="url(#destello)"/><path d="M1201 317Q1301 312.5 1401 317Q1301 321.5 1201 317Z" fill="url(#glare)"/></g>` : ''}
${clawd}<g fill="#e4f0f7"${ev === 'compacta' ? ` class="cr" style="transform-origin:0 706px;animation-delay:${retraso()}"` : ''}>${conVelo(1, rocios)}${ev === 'rayo' ? `<path class="ww ${cWw}" style="transform-origin:1212px 704px" d="${ESPUMON}" filter="url(#vapor)"/>${golpes}` : ''}<g class="xl" opacity="${(0.12 + 0.8 * c).toFixed(4)}"><path d="${LAZO[0]}" fill-opacity=".7"/><path d="${LAZO[1]}" fill-opacity=".35"/></g></g>
${fila(7)}${barco}${fila(8)}${fila(9)}${fila(10)}
<g class="xro" opacity="${(0.55 * fuel).toFixed(4)}"><g class="rf" style="${fase(3.4, 1, 0, 2)}"><path d="M1296 712C1286 800 1262 900 1236 1000H1366C1340 900 1316 800 1306 712Z" fill="url(#columna)" filter="url(#suave)"/><path d="${REFLEJO}" fill="#ffd98a" fill-opacity=".6"/></g></g>
${evento}
${indicador}
</svg>`
}
