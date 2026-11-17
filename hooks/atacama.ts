import { azar, enCurso, esquina, etiquetas, eventoVigente, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, type Estado } from './comun.ts'

const { r, n } = azar(67)

type P = [number, number]
const f1 = (v: number) => +v.toFixed(1)
const xi = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
const lineaI = (pts: P[]) => pts.map(xi).join('L')
const al = (a: number) => (r() * 2 - 1) * a
const medio = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

const puntos = (l: P[]) => {
  let [x0, y0] = [0, 0]
  return l
    .map((p): P => [Math.round(p[0]), Math.round(p[1])])
    .sort((a, b) => a[0] - b[0])
    .map(([x, y], i) => {
      const d = i ? `m${x - x0} ${y - y0}h0` : `M${x} ${y}h0`
      ;[x0, y0] = [x, y]
      return d
    })
    .join('')
}
const suavizar = (pts: P[]) => {
  let d = `M${xi(medio(pts[pts.length - 1]!, pts[0]!))}`
  pts.forEach((p, i) => (d += `Q${xi(p)} ${xi(medio(p, pts[(i + 1) % pts.length]!))}`))
  return d + 'Z'
}
// Curva abierta que pasa exactamente por el primer y el último punto (sin la M inicial).
const tramoQ = (pts: P[]) => {
  let d = `L${xi(medio(pts[0]!, pts[1]!))}`
  for (let i = 1; i < pts.length - 1; i++) d += `Q${xi(pts[i]!)} ${xi(medio(pts[i]!, pts[i + 1]!))}`
  return d + `L${xi(pts[pts.length - 1]!)}`
}
const ondula = () => {
  const [a, b, c] = [n(0, 6), n(0, 6), n(0, 6)]
  return (u: number) => 0.5 * Math.sin(u * 11 + a) + 0.3 * Math.sin(u * 23 + b) + 0.2 * Math.sin(u * 47 + c)
}
function quebrar(claves: P[], amp: number): P[] {
  let pts = claves
  for (let k = 0; k < 2; k++) {
    const sig: P[] = [pts[0]!]
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1])
      sig.push([(a[0] + b[0]) / 2 + al(0.05 * largo), (a[1] + b[1]) / 2 + al(amp * largo)], b)
    }
    pts = sig
  }
  return pts
}

const HZ = 700
const K_NOCHE = 2.4

const CAMPO = [
  puntos(Array.from({ length: 300 }, (): P => [n(0, 1600), n(0, 700)])),
  puntos(Array.from({ length: 90 }, (): P => [n(0, 1600), n(0, 660)])),
]
const TITILAN = [1.7, 2.1, 1.8, 2.5, 1.6, 2.2].map((w, g) => ({ d: puntos(Array.from({ length: 12 }, (): P => [n(0, 1600), n(0, 640)])), w, dur: [4.6, 6.2, 7.4, 5.3, 8.1, 6.8][g]!, d0: n(0, 8) }))

// Vía Láctea: eje curvo desde el horizonte derecho (núcleo sobre el observatorio) hacia arriba a la izquierda.
const ejeMW = (t: number): P => [1700 - 1860 * t, 450 - 700 * t + 200 * t * t]
const normalMW = (t: number): P => {
  const [dx, dy] = [-1860, -700 + 400 * t]
  const l = Math.hypot(dx, dy)
  return [-dy / l, dx / l]
}
const anguloMW = (t: number) => Math.atan2(-700 + 400 * t, -1860)
const W = (t: number) => 150 - 30 * t + 70 * Math.exp(-(((t - 0.2) / 0.12) ** 2))
const enMW = (t: number, o: number): P => {
  const [x, y] = ejeMW(t)
  const [nx, ny] = normalMW(t)
  return [x + nx * o, y + ny * o]
}
type Fn = (u: number, t: number) => number
function cinta(t0: number, t1: number, off: Fn, ancho: Fn, N = 36) {
  const arriba: P[] = []
  const abajo: P[] = []
  for (let i = 0; i <= N; i++) {
    const u = i / N
    const t = t0 + (t1 - t0) * u
    const [o, w] = [off(u, t), ancho(u, t) / 2]
    arriba.push(enMW(t, o + w))
    abajo.push(enMW(t, o - w))
  }
  return suavizar([...arriba, ...abajo.reverse()])
}
function mancha(c: P, ang: number, rx: number, ry: number, k = 12, v = 0.18) {
  const [ca, sa] = [Math.cos(ang), Math.sin(ang)]
  return suavizar(
    Array.from({ length: k }, (_, i): P => {
      const a = (i / k) * Math.PI * 2
      const f = 1 + al(v)
      const [lx, ly] = [Math.cos(a) * rx * f, Math.sin(a) * ry * f]
      return [c[0] + lx * ca - ly * sa, c[1] + lx * sa + ly * ca]
    }),
  )
}

const [oA, oB, oC, oD, oE, oF] = [ondula(), ondula(), ondula(), ondula(), ondula(), ondula()]
const BANDA = cinta(-0.08, 1.08, (u, t) => 0.05 * W(t) * oA(u), (u, t) => W(t) * (1 + 0.15 * oB(u)), 48)
const CORRIENTES =
  cinta(-0.06, 0.8, (u, t) => (0.2 + 0.06 * oC(u)) * W(t), (u, t) => 0.36 * W(t) * (1 + 0.3 * oD(u)) * Math.min(1, (1 - u) * 4) ** 0.5, 48) +
  cinta(-0.06, 1.06, (u, t) => (-0.14 + 0.06 * oE(u)) * W(t), (u, t) => 0.44 * W(t) * (1 + 0.3 * oF(u)), 48)
const NUBES_MW = Array.from({ length: 14 }, (_, i) => {
  const t = 0.16 + (0.8 * (i + r() * 0.8)) / 14
  return mancha(enMW(t, (i % 2 ? 0.2 : -0.14) * W(t) + al(0.06) * W(t)), anguloMW(t) + al(0.2), n(30, 80), W(t) * n(0.08, 0.15), 10, 0.3)
}).join('')
const POLVO = (
  [
    [0.3, 0.92, 0.03, 0.02, 0.2],
    [0.32, 0.56, -0.3, -0.24, 0.1],
    [0.7, 1.04, 0.08, 0.12, 0.14],
  ] as const
)
  .map(([t0, t1, o0, o1, w]) => {
    const [fa, fb] = [n(0, 6), n(0, 6)]
    return cinta(t0, t1, (u, t) => (o0 + (o1 - o0) * u + 0.03 * Math.sin(u * 6 + fa)) * W(t), (u, t) => w * W(t) * Math.sin(Math.PI * u) ** 0.4 * (1 + 0.3 * Math.sin(u * 9 + fb) + 0.15 * Math.sin(u * 27 + fa)), 40)
  })
  .join('')
const grano = (k: number, w: number, h: number) => puntos(Array.from({ length: k }, (): P => [n(0, w), n(0, h)]))
const GRANO = grano(640, 360, 200)
const GRANO_B = grano(70, 360, 200)
const COPIAS = Array.from({ length: 13 }, (_, i) => {
  const t = -0.04 + i * 0.085 + al(0.015)
  const [x, y] = enMW(t, al(0.1) * W(t))
  const s = (W(t) * 1.15) / 200
  return `translate(${f1(x)} ${f1(y)}) rotate(${f1((anguloMW(t) * 180) / Math.PI + (i % 2 ? 180 : 0) + al(8))}) scale(${f1(s * 1.4)} ${f1(i % 3 === 1 ? -s : s)}) translate(-180 -100)`
})

// Volcán de cono empinado y cumbre truncada, con un vecino más bajo y ancho.
const VX = 330
const VT = 410
const yLic = (x: number) => {
  const d = Math.abs(x - VX) - 36
  return d <= 0 ? VT + 2.5 * Math.sin((x - VX) / 7) : HZ - 290 * Math.max(0, 1 - d / (x < VX ? 590 : 550)) ** 1.35
}
const yJur = (x: number) => {
  const d = Math.abs(x - 830) - 56
  return d <= 0 ? 560 + 6 * Math.max(0, 1 - Math.abs(x - 846) / 20) : HZ - 140 * Math.max(0, 1 - d / 460) ** 1.25
}
const cono = (cx: number, cima: number, medio: number, L: number, k: number) => (x: number) => {
  const d = Math.abs(x - cx) - medio
  return d <= 0 ? cima : HZ - (HZ - cima) * Math.max(0, 1 - d / L) ** k
}
const OTROS = [cono(-90, 566, 30, 340, 1.2), cono(1120, 604, 26, 300, 1.3), cono(1500, 586, 34, 380, 1.25), cono(1060, 620, 20, 200, 1.4)]
const [rv1, rv2, rv3] = [n(0, 6), n(0, 6), n(0, 6)]
const ySil = (x: number) => {
  const y = Math.min(yLic(x), yJur(x), ...OTROS.map(f => f(x)), 646 + 9 * Math.sin(x / 93 + rv3) + 5 * Math.sin(x / 37 + rv1))
  return y + Math.min(1, (y - VT) / 60) * (2.2 * Math.sin(x / 31 + rv1) + 1.2 * Math.sin(x / 11 + rv2))
}
const PERFIL_V: P[] = []
for (let x = -200; x <= 1720; x += x > VX - 60 && x < VX + 60 ? 6 : 14) PERFIL_V.push([x, ySil(x)])
const VOLCAN = `M${lineaI(PERFIL_V)}L1720 712L-200 712Z`
const cuna = (pts: P[], w: number) => {
  const m = pts.length - 1
  const a = (j: number) => w * Math.sin((Math.PI * j) / m) ** 0.7
  return suavizar([...pts.map((p, j): P => [p[0] - a(j), p[1]]), ...pts.map((p, j): P => [p[0] + a(j), p[1]]).reverse()])
}
const radial = (xt: number, xb: number, t0: number, t1: number, wob: number): P[] => {
  const yt = ySil(xt) + 3
  const f = n(0, 6)
  return Array.from({ length: 9 }, (_, k): P => {
    const t = t0 + ((t1 - t0) * k) / 8
    const x = xt + (xb - xt) * t ** 1.25 + wob * Math.sin(t * 7 + f) * t
    return [x, Math.max(yt + (HZ - yt) * t, ySil(x) + 3)]
  })
}
const NIEVE = Array.from({ length: 11 }, () => r())
  .sort()
  .map(u => cuna(radial(VX - 32 + 64 * u, VX + (u * 2 - 1) * 640, 0.01, n(0.08, 0.2), 3), n(1.4, 3.2)))
  .join('')
const SURCOS = Array.from({ length: 18 }, () => r())
  .sort()
  .map(u => {
    const t0 = n(0.14, 0.45)
    return cuna(radial(VX - 34 + 68 * u, VX + (u * 2 - 1) * 700 + al(40), t0, Math.min(1, t0 + n(0.15, 0.4)), n(3, 9)), n(1.2, 3))
  })
  .join('')
const LUZ_V = `M${VX - 6} ${VT - 2}L${VX - 30} 480L${VX - 80} 580L${VX - 140} 712L-320 712L-320 380Z`

// Cordillera de la Sal: crestas erosionadas de estratos inclinados, con vetas de sal.
const SAL_K: P[] = [[-40, 702], [-6, 684], [20, 688], [58, 660], [74, 664], [104, 650], [118, 656], [140, 676], [170, 680], [204, 652], [236, 646], [252, 654], [270, 666], [312, 668], [346, 640], [366, 628], [384, 636], [404, 660], [452, 672], [486, 664], [520, 650], [540, 656], [566, 676], [640, 682], [668, 666], [690, 662], [714, 672], [780, 684], [826, 676], [842, 670], [870, 682], [930, 690], [990, 686], [1040, 692], [1100, 684], [1150, 690], [1210, 680], [1260, 688], [1330, 682], [1400, 690], [1470, 682], [1540, 690], [1600, 684], [1660, 692]]
const SAL = quebrar(SAL_K, 0.06)
const yCresta = (x: number) => {
  const i = Math.max(1, SAL.findIndex(p => p[0] >= x))
  const [a, b] = [SAL[i - 1]!, SAL[i]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1)
}
const CRESTAS = `M${lineaI(SAL)}L1660 716L-40 716Z`
const ESCARPES = SAL_K.filter((p, i) => i > 0 && i < SAL_K.length - 1 && p[1] < SAL_K[i - 1]![1] && p[1] < SAL_K[i + 1]![1])
  .map(([x, y]) => {
    const pts: P[] = [[x, y + 1]]
    for (let k = 1; k <= 5; k++) pts.push([x + 6 * k + al(3), y + 10 * k + al(2)])
    const fin = pts[pts.length - 1]!
    return `M${lineaI(pts)}L${xi([fin[0] + 40, 716])}L${xi([x + 64, 716])}L${xi([x + 26, yCresta(x + 26)])}Z`
  })
  .join('')
const VETAS = Array.from({ length: 30 }, () => {
  const x = n(-20, 1600)
  const y0 = yCresta(x) + n(6, 30)
  const largo = n(10, 34)
  const pts: P[] = Array.from({ length: 5 }, (_, k): P => [x + (largo * k) / 4, y0 + (largo * k) / 4 / 2.2 + al(1)])
  return y0 < 708 ? cuna(pts, n(0.8, 2)) : ''
}).join('')

// Loma del observatorio: cumbre aplanada en y=552 entre x 1268 y 1432.
const PY = 552
const LOMA: P[] = [[960, 714], [1010, 702], [1060, 688], [1104, 672], [1140, 654], [1172, 634], [1198, 614], [1220, 596], [1236, 580], [1248, 567], [1258, 558], [1268, 553], [1280, PY], [1320, PY], [1360, PY], [1400, PY], [1420, PY], [1432, 553], [1444, 557], [1458, 563], [1480, 570], [1510, 577], [1544, 584], [1580, 590], [1620, 596], [1680, 602], [1720, 606]]
const ARISTAS_L: Record<string, P[]> = {
  ini: [[960, 714], [960, 724]],
  a1: [[1140, 654], [1128, 678], [1118, 702], [1108, 724]],
  a2: [[1220, 596], [1206, 626], [1194, 660], [1184, 694], [1170, 724]],
  a3: [[1258, 558], [1252, 594], [1242, 632], [1236, 676], [1224, 724]],
  a4: [[1458, 563], [1470, 600], [1476, 644], [1488, 690], [1494, 724]],
  a5: [[1544, 584], [1548, 630], [1558, 680], [1562, 724]],
  fin: [[1720, 606], [1720, 724]],
}
const caraLoma = (a: string, b: string) => {
  const [ea, eb] = [ARISTAS_L[a]!, ARISTAS_L[b]!]
  const i0 = LOMA.findIndex(p => p[0] === ea[0]![0])
  const i1 = LOMA.findIndex(p => p[0] === eb[0]![0])
  return `M${lineaI([...ea].reverse())}L${lineaI(LOMA.slice(i0, i1 + 1))}L${lineaI(eb)}Z`
}
const CARAS_LOMA = [
  { d: caraLoma('ini', 'a1'), fill: '#e0b8a8', op: 0.06 },
  { d: caraLoma('a1', 'a2'), fill: '#e0b8a8', op: 0.1 },
  { d: caraLoma('a2', 'a3'), fill: '#e0b8a8', op: 0.04 },
  { d: caraLoma('a3', 'a4'), fill: '#08040a', op: 0.06 },
  { d: caraLoma('a4', 'a5'), fill: '#08040a', op: 0.28 },
  { d: caraLoma('a5', 'fin'), fill: '#08040a', op: 0.4 },
]
const LOMA_D = `M${lineaI(LOMA)}V724H960Z`

const MX = 1346
const cupula = (x: number, w: number, h: number) => {
  const [yb, yt, rd] = [PY + 1.5, PY + 1.5 - h, w / 2]
  return `<path d="M${x - rd} ${yb}V${yt}H${x + rd}V${yb}Z" fill="url(#cil)"/><path d="M${x - rd} ${yt}A${rd} ${rd} 0 0 1 ${x + rd} ${yt}Z" fill="url(#cup)"/><path d="M${x - rd} ${yt}H${x + rd}V${yt + 1.4}H${x - rd}Z" fill="#26223a" fill-opacity=".8"/>`
}
const OBSERVATORIO =
  `<path d="M1298 ${PY + 1.5}V542H1322V${PY + 1.5}Z" fill="#4a455c"/><path d="M1297 542.6H1323V541H1297Z" fill="#8a85a0" fill-opacity=".7"/><path d="M1302.5 546.5h2.6v2h-2.6ZM1309.5 546.5h2.6v2h-2.6Z" fill="#e0583e" fill-opacity=".75"/>` +
  cupula(1280, 20, 9) +
  cupula(1394, 17, 8) +
  `<path d="M1412.6 ${PY + 1}V530h.9V${PY + 1}Z" fill="#5a5570"/><circle cx="1413" cy="529.6" r="1.1" fill="#e0583e" fill-opacity=".8"/>` +
  cupula(MX, 40, 18) +
  `<path d="M${MX - 0.6} 535V515.4H${MX + 0.6}V535Z" fill="#3a364c"/>`
const RENDIJA = `<path d="M${MX - 3} 535V516Q${MX} 514.4 ${MX + 3} 516V535Z" fill="#1a0c10"/><path d="M${MX - 3} 535V526H${MX + 3}V535Z" fill="#c8503c" fill-opacity=".45"/><circle cx="${MX}" cy="520" r="1.4" fill="#ffd27a"/>`

// Laguna del salar: crece con el contexto y refleja la cordillera y el resplandor rojizo del horizonte.
const LX = 1500
const LY = 760
const NIVELES = 12
const [la, lb, lc] = [n(0, 6), n(0, 6), n(0, 6)]
const orilla = (k: number, mas = 0) => {
  const e = 0.16 + (0.84 * k) / (NIVELES - 1)
  const [rx, ry] = [1200 * e + mas, 44 * (0.4 + 0.6 * e) + mas * 0.14]
  return suavizar(
    Array.from({ length: 30 }, (_, i): P => {
      const a = (i / 30) * Math.PI * 2
      const f = 1 + 0.12 * Math.sin(3 * a + la) + 0.07 * Math.sin(5 * a + lb) + 0.04 * Math.sin(9 * a + lc)
      return [LX + rx * f * Math.cos(a), LY + ry * f * Math.sin(a)]
    }),
  )
}
const AGUA = Array.from({ length: NIVELES }, (_, k) => orilla(k))
const BARRO = Array.from({ length: NIVELES }, (_, k) => orilla(k, 9))
const COSTRA_L = Array.from({ length: NIVELES }, (_, k) => orilla(k, 24))
const ESTRELLAS_L = puntos(Array.from({ length: 46 }, (): P => [n(260, 1600), n(714, 812)]))
const lente = (x: number, y: number, w: number, h: number) => `M${f1(x - w)} ${f1(y)}Q${f1(x)} ${f1(y - h)} ${f1(x + w)} ${f1(y)}Q${f1(x)} ${f1(y + h)} ${f1(x - w)} ${f1(y)}Z`
const ONDAS_L = Array.from({ length: 16 }, () => lente(n(260, 1600), n(716, 806), n(16, 110), n(0.5, 1.1))).join('')
const ANILLO = `${lente(0, 0, 60, 6)}${lente(0, 0, 56, 4.6)}`
const POLVO_SAL = SAL_K.filter((p, i) => i > 0 && i < SAL_K.length - 1 && p[1] < SAL_K[i - 1]![1] && p[1] < SAL_K[i + 1]![1] && p[1] < 670).map(([x, y], i) => ({ x, y, d: n(0.1, 0.7), dx: n(8, 22) * (i % 2 ? 1 : -0.6), m: mancha([0, 0], 0, n(22, 36), n(11, 16), 9, 0.25) }))

// Costra del salar: terrones de sal irregulares y charcos que reflejan el cielo, en perspectiva sobre el suelo.
const F = 800
const proy = (u: number, z: number): P => [800 + (F * u) / z, 680 + (F * 1.6) / Math.max(z, 1)]
function recortar(poli: P[], a: P, b: P): P[] {
  const [mx, my, nx, ny] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0] - a[0], b[1] - a[1]]
  const lado = (p: P) => (p[0] - mx) * nx + (p[1] - my) * ny
  const out: P[] = []
  poli.forEach((p, i) => {
    const q = poli[(i + 1) % poli.length]!
    const [sp, sq] = [lado(p), lado(q)]
    if (sp <= 0) out.push(p)
    if (sp < 0 !== sq < 0 && sp !== sq) {
      const k = sp / (sp - sq)
      out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k])
    }
  })
  return out
}
const SITIOS: P[] = []
for (let k = 0; k < 5000; k++) {
  const z = 2.6 + r() * 12
  const u = (r() * 2 - 1) * (1.05 * z + 2)
  if (SITIOS.every(o => Math.hypot(o[0] - u, o[1] - z) > 0.95)) SITIOS.push([u, z])
}
const TERRONES: string[] = ['', '', '']
for (const c of SITIOS) {
  const tipo = r()
  let poli: P[] = [[c[0] - 2.4, c[1] - 2.4], [c[0] + 2.4, c[1] - 2.4], [c[0] + 2.4, c[1] + 2.4], [c[0] - 2.4, c[1] + 2.4]]
  for (const o of SITIOS) if (o !== c && Math.abs(o[0] - c[0]) < 3.2 && Math.abs(o[1] - c[1]) < 3.2) poli = recortar(poli, c, o)
  const encoge = n(0.05, 0.14)
  const pts = poli.map((v): P => proy(v[0] + (c[0] - v[0]) * encoge + al(0.05), v[1] + (c[1] - v[1]) * encoge + al(0.05)))
  if (pts.every(p => p[1] < 742 || p[1] > 1060 || p[0] < -60 || p[0] > 1660)) continue
  const d = `M${lineaI(pts)}Z`
  TERRONES[tipo < 0.4 ? 0 : tipo < 0.75 ? 1 : 2] += d
}

const ESQUINA = esquina('ind', 176)
const ET_FONT = "'Arial Narrow','Segoe UI',system-ui,sans-serif"
const i3 = () => Math.floor(r() * 3)
const BORDES = Array.from({ length: 22 }, () => {
  const lado = Math.floor(r() * 4)
  const x = lado === 2 ? n(2, 12) : lado === 3 ? n(240, 250) : n(4, 248)
  const y = lado === 0 ? n(2, 12) : lado === 1 ? n(88, 98) : n(4, 96)
  const c = ['#9a4a22', '#5a2410', '#c4682c'][i3()]!
  return `<ellipse cx="${x}" cy="${y}" rx="${n(3, 10)}" ry="${n(2, 6)}" transform="rotate(${n(-40, 40)} ${x} ${y})" fill="${c}" fill-opacity="${n(0.35, 0.7)}"/>`
}).join('')
const DESTENIDO = Array.from({ length: 12 }, () => {
  const x = n(20, 232)
  const y = n(14, 86)
  return `<ellipse cx="${x}" cy="${y}" rx="${n(8, 26)}" ry="${n(4, 12)}" transform="rotate(${n(-30, 30)} ${x} ${y})" fill="${r() < 0.6 ? '#8fb5ac' : '#8a4a28'}" fill-opacity="${n(0.1, 0.24)}"/>`
}).join('')
const RAYAS = Array.from({ length: 9 }, () => `M${n(10, 236)} ${n(8, 92)}l${n(6, 22)} ${n(-4, 4)}`).join('')

const visibleMW = (l: number) => 1 - 0.88 * l

export function atacama(s: Estado, ahoraMs: number): string {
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

  const titilan = TITILAN.map(g => `<g class="tw" style="${fase(g.dur, K_NOCHE, g.d0)}"><path d="${g.d}" stroke-width="${g.w}"/></g>`).join('')

  const vMW = visibleMW(l)
  if (mueveL) reglas.push(pasoL('xv', `opacity:${visibleMW(lA).toFixed(4)}`), pasoL('xm', `opacity:${lA.toFixed(4)}`))

  const nivel = (v: number) => Math.round(v * (NIVELES - 1))
  const [nL, nA] = [nivel(c), nivel(cA)]
  const laguna = (k: number) => `<path d="${COSTRA_L[k]}" fill="#a07c74" fill-opacity=".3" filter="url(#fpv)"/><path d="${BARRO[k]}" fill="#1a0c0e" fill-opacity=".55" filter="url(#fpv)"/><g clip-path="url(#lg${k})"><use href="#refl"/></g>`
  if (nL !== nA) reglas.push(nL > nA ? pasoC('xli', 'opacity:0') : pasoC('xlo', 'opacity:1'))
  const lagunaHtml = nL === nA ? laguna(nL) : nL > nA ? laguna(nA) + `<g class="xli">${laguna(nL)}</g>` : laguna(nL) + `<g class="xlo" opacity="0">${laguna(nA)}</g>`
  const recortesL = [...new Set([nL, nA])].map(k => `<clipPath id="lg${k}"><path d="${AGUA[k]}"/></clipPath>`).join('')

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xl', `opacity:${w0.toFixed(3)}`))
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xl" opacity="${w1}">${html}</g>` : html)
  const laser = extras
    ? conFundido(
        `<g transform="rotate(-3 ${MX} 518)"><g class="lz" style="transform-origin:${MX}px 518px;${fase(16, K_NOCHE, 0, 2)}"><path d="M${MX - 4} 518L${MX + 4} 518L${MX + 13} 70L${MX - 13} 70Z" fill="url(#haz)" fill-opacity=".45" filter="url(#fz)"/><path d="M${MX - 0.9} 518L${MX + 0.9} 518L${MX + 1.6} 70L${MX - 1.6} 70Z" fill="url(#haz)"/><g class="lp" style="${fase(3, 1, 0, 2)}"><circle cx="${MX}" cy="70" r="9" fill="url(#gs)"/></g><circle cx="${MX}" cy="70" r="1.3" fill="#fff1c0"/></g></g><circle cx="${MX}" cy="520" r="16" fill="url(#gs)" fill-opacity=".6"/>${RENDIJA}`,
      )
    : ''

  const ret = `style="animation-delay:${retraso()}"`
  const satelite = ev === 'fugaz' ? `<g transform="translate(1160 300)"><g class="sa" ${ret}><g class="sf" ${ret}><circle r="10" fill="url(#hs)"/></g><circle r="1.4" fill="#f4f1ff"/></g></g>` : ''
  const L_BOLIDO = 392
  const bolido =
    ev === 'cometa'
      ? `<g transform="translate(1500 150) rotate(${((Math.atan2(270, -285) * 180) / Math.PI).toFixed(1)})"><path class="bt" ${ret} d="M0 0C120-1.2 260-2.4 ${L_BOLIDO}-2.6V2.6C260 2.4 120 1.2 0 0Z" fill="url(#tren)"/><g class="bx" ${ret}><g class="bs" ${ret}><path d="M0-3.4C-40-3-90-1.6-150 0C-90 1.6-40 3 0 3.4Z" fill="url(#cola)" transform="scale(-1 1)"/><circle r="26" fill="url(#cab)"/><circle r="3.2" fill="#fbfff6"/></g></g>${[[60, -14], [84, 10], [46, 22]].map(([dx, dy], i) => `<g transform="translate(${L_BOLIDO} 0)"><circle class="bf" r="${1.6 - i * 0.3}" fill="#e6ffd8" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${retraso()}"/></g>`).join('')}</g>`
      : ''
  const destello = ev === 'cometa' ? `<rect class="bg" ${ret} width="1600" height="1000" fill="#cfeedd" fill-opacity=".07"/>` : ''
  const temblor = ev === 'rayo'
  const sismo = temblor
    ? POLVO_SAL.map(p => `<g transform="translate(${p.x} ${p.y + 6})"><path class="pv" style="--dx:${f1(p.dx)}px;animation-delay:${retraso(p.d)}" d="${p.m}" fill="url(#pol)" filter="url(#fpv)"/></g>`).join('') +
      `<g clip-path="url(#lg${nL})">${[0, 0.35, 0.7].map(d => `<g transform="translate(${LX - 60} ${LY + 4})"><path class="an" style="animation-delay:${retraso(0.25 + d)}" d="${ANILLO}" fill="#f0c8b8" fill-opacity=".35" fill-rule="evenodd"/></g>`).join('')}</g>`
    : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="226" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="226" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const remache = (x: number, y: number) =>
    `<circle cx="${x}" cy="${y}" r="3.6" fill="#9aa2a6" stroke="#5a2a14" stroke-width="1.4"/><circle cx="${x - 1}" cy="${y - 1}" r="1.3" fill="#e4e8ea"/><path d="M${x} ${y + 4}v8" stroke="#7a3a1c" stroke-opacity=".6" stroke-width="1.8"/>`
  const abrazadera = (y: number) => `<rect x="107" y="${y}" width="24" height="9" rx="2" fill="#4f565c" stroke="#2a2e32"/><circle cx="112" cy="${y + 4.5}" r="1.8" fill="#aab0b4"/><circle cx="126" cy="${y + 4.5}" r="1.8" fill="#aab0b4"/>`
  const indicador = `<g class="ind"><rect x="111" y="8" width="16" height="168" fill="url(#zn)"/>${abrazadera(104)}${abrazadera(130)}<path d="M113 150v26M124 156v20" stroke="#7a3a1c" stroke-opacity=".35" stroke-width="3"/><path d="M62 176C84 169 104 169 119 171C136 169 160 169 182 176Z" fill="#a69aa4" fill-opacity=".5"/><g transform="rotate(-1.2 126 50)"><rect x="2" y="2" width="248" height="96" rx="7" fill="url(#es)" stroke="#4a2a18" stroke-width="3"/><g clip-path="url(#pl)">${DESTENIDO}${BORDES}</g><path d="${RAYAS}" stroke="#d8e6e0" stroke-opacity=".2" stroke-width="1.2" fill="none"/><rect x="15" y="15" width="222" height="70" rx="4" fill="none" stroke="#f1e8cf" stroke-opacity=".7" stroke-width="2"/><path d="M20 50C80 48 160 52 232 50" stroke="#f1e8cf" stroke-opacity=".35" stroke-width="1.5" fill="none"/>${remache(8, 8)}${remache(244, 8)}${remache(8, 90)}${remache(244, 90)}<text x="26" y="37" class="et">${etq.contexto}</text>${valor(40, s.contexto, s.contextoTxt, 0, fundeC)}<text x="26" y="72" class="et">${etq.limite}</text>${valor(75, s.limite, s.limiteTxt, 1, fundeL)}</g></g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#05040a"/><stop offset=".4" stop-color="#0e0a18"/><stop offset=".72" stop-color="#22121e"/><stop offset=".9" stop-color="#3c1c24"/><stop offset="1" stop-color="#562a2a"/></linearGradient>
<radialGradient id="luna" cx="80" cy="${HZ}" r="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e6d6cc" stop-opacity=".4"/><stop offset=".35" stop-color="#a49ab8" stop-opacity=".15"/><stop offset="1" stop-color="#a49ab8" stop-opacity="0"/></radialGradient>
<linearGradient id="mwg" x1="1330" y1="318" x2="-160" y2="-50" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd8b8"/><stop offset=".3" stop-color="#ecd8dc"/><stop offset="1" stop-color="#c8c2dc"/></linearGradient>
<radialGradient id="bul" cx="1330" cy="318" r="180" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe4b8" stop-opacity=".45"/><stop offset="1" stop-color="#ffe4b8" stop-opacity="0"/></radialGradient>
<filter id="fb" filterUnits="userSpaceOnUse" x="-400" y="-300" width="2400" height="1100"><feGaussianBlur stdDeviation="26"/></filter>
<filter id="fc" filterUnits="userSpaceOnUse" x="-400" y="-300" width="2400" height="1100"><feGaussianBlur stdDeviation="11"/></filter>
<filter id="fo" filterUnits="userSpaceOnUse" x="-400" y="-300" width="2400" height="1100"><feGaussianBlur stdDeviation="9"/></filter>
<mask id="mmw" maskUnits="userSpaceOnUse" x="-400" y="-300" width="2400" height="1100"><path d="${BANDA}" fill="#fff" fill-opacity=".38" filter="url(#fb)"/><g filter="url(#fc)" fill="#fff"><path d="${CORRIENTES}" fill-opacity=".7"/><path d="${NUBES_MW}" fill-opacity=".6"/></g><path d="${POLVO}" fill="#000" fill-opacity=".85" filter="url(#fo)"/></mask>
<path id="gr" d="${GRANO}"/><path id="gb" d="${GRANO_B}"/>
<linearGradient id="gv" x1="0" y1="${VT}" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a161a"/><stop offset=".6" stop-color="#1e1014"/><stop offset="1" stop-color="#170c10"/></linearGradient>
<linearGradient id="lv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c0806c" stop-opacity="0"/><stop offset="1" stop-color="#c0806c" stop-opacity=".12"/></linearGradient>
<linearGradient id="gs0" x1="0" y1="610" x2="0" y2="716" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6a3428"/><stop offset="1" stop-color="#2a1210"/></linearGradient>
<linearGradient id="gl" x1="0" y1="${PY}" x2="0" y2="724" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a1e1c"/><stop offset="1" stop-color="#1a0c0e"/></linearGradient>
<linearGradient id="bru" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1c24" stop-opacity="0"/><stop offset="1" stop-color="#3a1c24" stop-opacity=".7"/></linearGradient>
<linearGradient id="sue" x1="0" y1="${HZ}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#40242a"/><stop offset=".08" stop-color="#2e1a1e"/><stop offset=".35" stop-color="#261616"/><stop offset="1" stop-color="#221414"/></linearGradient>
<linearGradient id="t0" x1="0" y1="740" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a2828"/><stop offset="1" stop-color="#46302f"/></linearGradient>
<linearGradient id="t1" x1="0" y1="740" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#352424"/><stop offset="1" stop-color="#3f2b2a"/></linearGradient>
<linearGradient id="t2" x1="0" y1="740" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#302020"/><stop offset="1" stop-color="#392626"/></linearGradient>
<linearGradient id="fsal" x1="0" y1="740" x2="0" y2="940" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/><stop offset=".2" stop-color="#fff"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
<mask id="msal"><rect y="730" width="1600" height="280" fill="url(#fsal)"/></mask>
<linearGradient id="cup" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ece8f2"/><stop offset=".45" stop-color="#b3adc6"/><stop offset="1" stop-color="#5f5978"/></linearGradient>
<linearGradient id="cil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a29db6"/><stop offset=".5" stop-color="#5e5874"/><stop offset="1" stop-color="#3a3550"/></linearGradient>
<linearGradient id="haz" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd27a" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc24a" stop-opacity=".45"/><stop offset="1" stop-color="#ffb43c" stop-opacity="0"/></linearGradient>
<radialGradient id="gs"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".8"/><stop offset="1" stop-color="#ffc24a" stop-opacity="0"/></radialGradient>
<radialGradient id="hs"><stop offset="0" stop-color="#fff6dc" stop-opacity=".95"/><stop offset=".3" stop-color="#fff2d0" stop-opacity=".35"/><stop offset="1" stop-color="#fff2d0" stop-opacity="0"/></radialGradient>
<radialGradient id="cab"><stop offset="0" stop-color="#f4fff0"/><stop offset=".18" stop-color="#b8ffd2" stop-opacity=".85"/><stop offset=".5" stop-color="#5fe6a6" stop-opacity=".25"/><stop offset="1" stop-color="#5fe6a6" stop-opacity="0"/></radialGradient>
<linearGradient id="cola" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f0fff4" stop-opacity=".95"/><stop offset=".4" stop-color="#9ff2c4" stop-opacity=".55"/><stop offset="1" stop-color="#9ff2c4" stop-opacity="0"/></linearGradient>
<linearGradient id="tren" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb48a" stop-opacity="0"/><stop offset=".5" stop-color="#d9c8a0" stop-opacity=".3"/><stop offset="1" stop-color="#b8f5d0" stop-opacity=".6"/></linearGradient>
<linearGradient id="es" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#436f70"/><stop offset="1" stop-color="#2b4d50"/></linearGradient><clipPath id="pl"><rect x="2" y="2" width="248" height="96" rx="7"/></clipPath>
<linearGradient id="zn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d848a"/><stop offset=".4" stop-color="#d3d8db"/><stop offset="1" stop-color="#6f777e"/></linearGradient>
<linearGradient id="agua" x1="0" y1="704" x2="0" y2="820" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b45a4c"/><stop offset=".3" stop-color="#7a3a3a"/><stop offset="1" stop-color="#3a1c24"/></linearGradient>
<radialGradient id="pol"><stop offset="0" stop-color="#a87462" stop-opacity=".6"/><stop offset="1" stop-color="#a87462" stop-opacity="0"/></radialGradient>
<filter id="fpv" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="3"/></filter>
<g id="refl"><rect x="-20" y="690" width="1640" height="140" fill="url(#agua)"/><g transform="matrix(1 0 0 -1 0 1414)" opacity=".6"><use href="#vol" fill="#24121a"/><use href="#sal" fill="#4a2420"/><use href="#lom" fill="#2c1618"/></g><path class="pt" d="${ESTRELLAS_L}" stroke="#f6e8ec" stroke-opacity=".65" stroke-width="1.2"/><path d="${ONDAS_L}" fill="#ffd8c8" fill-opacity=".22"/></g>
<filter id="fz" x="-2" y="-.05" width="5" height="1.1"><feGaussianBlur stdDeviation="3"/></filter>
<path id="vol" d="${VOLCAN}"/><clipPath id="cvol"><use href="#vol"/></clipPath><path id="sal" d="${CRESTAS}"/><clipPath id="csal"><use href="#sal"/></clipPath><path id="lom" d="${LOMA_D}"/><clipPath id="clom"><use href="#lom"/></clipPath>${recortesL}
</defs><style>
.tw{fill:none;stroke:#fff;stroke-linecap:round;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.3}50%{opacity:1}}
.pt{fill:none;stroke-linecap:round}
.lz,.lp{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.lz{animation-name:lz}.lp{animation-name:lp}
@keyframes lz{from{transform:rotate(-1.6deg)}to{transform:rotate(1.6deg)}}@keyframes lp{from{opacity:.55}to{opacity:1}}
.sa{opacity:0;animation:sa 2.6s linear 1 both}@keyframes sa{0%{opacity:0;transform:translate(0,0)}22%{opacity:.8}78%{opacity:.8}100%{opacity:0;transform:translate(260px,-74px)}}
.sf{opacity:0;animation:sf 2.6s ease-in-out 1 both}@keyframes sf{0%,32%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1.3)}68%,100%{opacity:0;transform:scale(.4)}}
.bx{animation:bx 2.7s linear 1 both}@keyframes bx{0%{transform:translateX(0)}46%,100%{transform:translateX(${L_BOLIDO}px)}}
.bs{opacity:0;animation:bs 2.7s linear 1 both}@keyframes bs{0%{opacity:0;transform:scale(.5)}6%{opacity:1;transform:scale(.8)}40%{opacity:1;transform:scale(1)}47%{opacity:1;transform:scale(2.2)}56%,100%{opacity:0;transform:scale(.6)}}
.bt{opacity:0;animation:bt 2.7s linear 1 both}@keyframes bt{0%{opacity:.9;transform:scaleX(0)}46%{opacity:.9;transform:scaleX(1)}60%{opacity:.6;transform:scaleX(1)}100%{opacity:0;transform:scaleX(1)}}
.bf{opacity:0;animation:bf 2.7s ease-out 1 both}@keyframes bf{0%,46%{opacity:0;transform:translate(0,0)}48%{opacity:1;transform:translate(0,0)}76%,100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.bg{opacity:0;animation:bg 2.7s linear 1 both}@keyframes bg{0%,40%{opacity:0}48%{opacity:1}72%,100%{opacity:0}}
.tm{animation:tm 2.4s linear 1 both}@keyframes tm{0%,60%,100%{transform:translate(0,0)}4%{transform:translate(-4px,1px)}8%{transform:translate(4px,-1px)}12%{transform:translate(-3px,1px)}17%{transform:translate(3px,0)}23%{transform:translate(-2px,1px)}30%{transform:translate(2px,-1px)}39%{transform:translate(-1px,0)}48%{transform:translate(1px,0)}}
.pv{opacity:0;animation:pv 1.9s ease-out 1 both}@keyframes pv{0%{opacity:0;transform:translate(0,0) scale(.4)}25%{opacity:.75}100%{opacity:0;transform:translate(var(--dx),-28px) scale(1.7)}}
.an{opacity:0;animation:an 1.6s ease-out 1 both}@keyframes an{0%{opacity:0;transform:scale(.2)}15%{opacity:1}100%{opacity:0;transform:scale(3)}}
.et{font:700 13px ${ET_FONT};letter-spacing:1.6px;fill:#efe6cf}.va{font:800 22px ${ET_FONT};fill:#fbf3dc;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
<g class="xm" opacity="${l.toFixed(4)}"><rect x="-600" y="40" width="1400" height="700" fill="url(#luna)"/></g>
<path class="pt" d="${CAMPO[0]}" stroke="#d8dcf0" stroke-opacity=".5" stroke-width=".8"/><path class="pt" d="${CAMPO[1]}" stroke="#eef0ff" stroke-opacity=".7" stroke-width="1.2"/>
<g class="xv" opacity="${vMW.toFixed(4)}"><g mask="url(#mmw)"><rect x="-200" y="-200" width="2000" height="900" fill="url(#mwg)" fill-opacity=".3"/><rect x="900" y="150" width="760" height="560" fill="url(#bul)"/><g class="pt" stroke="#fff">${COPIAS.map((t, i) => `<use href="#${i % 4 === 3 ? 'gb' : 'gr'}" transform="${t}" stroke-width="${i % 4 === 3 ? 1.6 : 1.1}"/>`).join('')}</g></g></g>
${titilan}${satelite}${bolido}
<g${temblor ? ` class="tm" ${ret}` : ''}><use href="#vol" fill="url(#gv)"/><g clip-path="url(#cvol)"><path d="${LUZ_V}" fill="url(#lv)"/><path d="${SURCOS}" fill="#0a0608" fill-opacity=".22"/><path d="${NIEVE}" fill="#e6d6d6" fill-opacity=".35"/></g>
<rect y="560" width="1600" height="160" fill="url(#bru)"/>
<use href="#sal" fill="url(#gs0)"/><g clip-path="url(#csal)"><path d="${ESCARPES}" fill="#0e0608" fill-opacity=".45"/><path d="${VETAS}" fill="#e2d8d4" fill-opacity=".38"/></g>
<use href="#lom" fill="url(#gl)"/><g clip-path="url(#clom)">${CARAS_LOMA.map(f => `<path d="${f.d}" fill="${f.fill}" fill-opacity="${f.op}"/>`).join('')}</g>
${laser}${OBSERVATORIO}
<rect y="650" width="1600" height="70" fill="url(#bru)" opacity=".45"/>
<rect x="-20" y="${HZ - 2}" width="1640" height="310" fill="url(#sue)"/>
<g mask="url(#msal)"><g opacity=".6"><path d="${TERRONES[0]}" fill="url(#t0)"/><path d="${TERRONES[1]}" fill="url(#t1)"/><path d="${TERRONES[2]}" fill="url(#t2)"/></g></g>
${lagunaHtml}${sismo}</g>${destello}
${indicador}
</svg>`
}
