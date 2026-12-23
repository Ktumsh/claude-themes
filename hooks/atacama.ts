import { CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, cuadrilla, type Tarea } from './clawd.ts'
import { compacto, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, fundidoPicos, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, type Estado, type Compas, unCompas } from './comun.ts'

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
const suavizar = (pts: P[], fx = xi) => {
  let d = `M${fx(medio(pts[pts.length - 1]!, pts[0]!))}`
  pts.forEach((p, i) => (d += `Q${fx(p)} ${fx(medio(p, pts[(i + 1) % pts.length]!))}`))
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
function mancha(c: P, ang: number, rx: number, ry: number, k = 12, v = 0.18, rnd = r) {
  const [ca, sa] = [Math.cos(ang), Math.sin(ang)]
  return suavizar(
    Array.from({ length: k }, (_, i): P => {
      const a = (i / k) * Math.PI * 2
      const f = 1 + (rnd() * 2 - 1) * v
      const [lx, ly] = [Math.cos(a) * rx * f, Math.sin(a) * ry * f]
      return [c[0] + lx * ca - ly * sa, c[1] + lx * sa + ly * ca]
    }),
  )
}

const [oA, oB, oC, oD, oE, oF] = [ondula(), ondula(), ondula(), ondula(), ondula(), ondula()]
const BANDA = cinta(-0.08, 1.08, (u, t) => 0.05 * W(t) * oA(u), (u, t) => W(t) * (1 + 0.15 * oB(u)), 48)
const CORRIENTES =
  compacto(cinta(-0.06, 0.8, (u, t) => (0.2 + 0.06 * oC(u)) * W(t), (u, t) => 0.36 * W(t) * (1 + 0.3 * oD(u)) * Math.min(1, (1 - u) * 4) ** 0.5, 48) +
  cinta(-0.06, 1.06, (u, t) => (-0.14 + 0.06 * oE(u)) * W(t), (u, t) => 0.44 * W(t) * (1 + 0.3 * oF(u)), 48))
const NUBES_MW = Array.from({ length: 14 }, (_, i) => {
  const t = 0.16 + (0.8 * (i + r() * 0.8)) / 14
  return mancha(enMW(t, (i % 2 ? 0.2 : -0.14) * W(t) + al(0.06) * W(t)), anguloMW(t) + al(0.2), n(30, 80), W(t) * n(0.08, 0.15), 10, 0.3)
}).join('')
const POLVO = compacto((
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
  .join(''))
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
const NIEVE = compacto(Array.from({ length: 11 }, () => r())
  .sort()
  .map(u => cuna(radial(VX - 32 + 64 * u, VX + (u * 2 - 1) * 640, 0.01, n(0.08, 0.2), 3), n(1.4, 3.2)))
  .join(''))
const SURCOS = compacto(Array.from({ length: 18 }, () => r())
  .sort()
  .map(u => {
    const t0 = n(0.14, 0.45)
    return cuna(radial(VX - 34 + 68 * u, VX + (u * 2 - 1) * 700 + al(40), t0, Math.min(1, t0 + n(0.15, 0.4)), n(3, 9)), n(1.2, 3))
  })
  .join(''))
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
const VETAS = compacto(Array.from({ length: 30 }, () => {
  const x = n(-20, 1600)
  const y0 = yCresta(x) + n(6, 30)
  const largo = n(10, 34)
  const pts: P[] = Array.from({ length: 5 }, (_, k): P => [x + (largo * k) / 4, y0 + (largo * k) / 4 / 2.2 + al(1)])
  return y0 < 708 ? cuna(pts, n(0.8, 2)) : ''
}).join(''))

// Loma del observatorio: cumbre aplanada en y=552 entre x 1268 y 1432.
const PY = 552
const LOMA: P[] = [[960, 714], [1010, 702], [1060, 688], [1104, 672], [1140, 654], [1172, 634], [1198, 614], [1220, 596], [1236, 580], [1248, 567], [1258, 558], [1268, 553], [1280, PY], [1320, PY], [1360, PY], [1400, PY], [1420, PY], [1432, 553], [1444, 557], [1458, 563], [1480, 570], [1510, 577], [1544, 584], [1580, 590], [1620, 596], [1680, 602], [1720, 606]]
const ARISTAS_L: Record<string, P[]> = {
  ini: [[960, 714], [960, 724]],
  a1: [[1140, 654], [1128, 678], [1118, 702], [1108, 724]],
  a2: [[1220, 596], [1196, 628], [1170, 664], [1144, 700], [1124, 724]],
  a3: [[1258, 558], [1240, 596], [1222, 640], [1204, 684], [1188, 724]],
  a4: [[1458, 563], [1484, 600], [1506, 644], [1530, 690], [1546, 724]],
  a5: [[1544, 584], [1566, 630], [1590, 680], [1606, 724]],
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
  `<path d="M1298 ${PY + 1.5}V542H1322V${PY + 1.5}Z" fill="#4a455c"/><path d="M1297 542.6H1323V541H1297Z" fill="#8a85a0" fill-opacity=".7"/><path d="M1302.5 546.5h2.6v2h-2.6ZM1309.5 546.5h2.6v2h-2.6Z" fill="#e0583e" fill-opacity=".75"/><path d="M1317.6 541V538.6h.8V541ZM1316.8 538.8V536.8h2.4V538.8Z" fill="#2a2636"/>` +
  cupula(1280, 20, 9) +
  cupula(1394, 17, 8) +
  `<path d="M1412.6 ${PY + 1}V530h.9V${PY + 1}Z" fill="#5a5570"/><circle cx="1413" cy="529.6" r="1.1" fill="#e0583e" fill-opacity=".8"/>` +
  cupula(MX, 40, 18)
const NERVIO = `<path d="M${MX - 0.6} 535V515.4H${MX + 0.6}V535Z" fill="#3a364c"/>`
const RENDIJA = `<path d="M${MX - 3} 535V516Q${MX} 514.4 ${MX + 3} 516V535Z" fill="#1a0c10"/><path d="M${MX - 3} 535V526H${MX + 3}V535Z" fill="#c8503c" fill-opacity=".45"/><circle cx="${MX}" cy="520" r="1.4" fill="#ffd27a"/>`

// Laguna del salar: se traza sobre el suelo y se proyecta con la misma perspectiva que la costra; crece con el contexto.
const NIVELES = 24
const [la, lb, lc] = [n(0, 6), n(0, 6), n(0, 6)]
const [ZC, RU, RZ] = [17, 6, 8.6]
const [M_BARRO, M_COSTRA, M_SECA] = [0.34, 0.9, 2]
const x1 = (p: P) => `${f1(p[0])} ${f1(p[1])}`
const escalaL = (k: number) => 0.22 + (0.78 * k) / (NIVELES - 1)
const sueloL = (k: number, u: number, v: number): P => {
  const e = escalaL(k)
  const zz = ZC + RZ * e * v
  const uu = ((1185 + 270 * e - 800) * zz) / 800 + RU * e * u
  return [800 + (800 * uu) / zz, 680 + 1280 / zz]
}
const puntoOrilla = (k: number, a: number, mas = 0): P => {
  const f = 1 - 0.05 * Math.cos(2 * a) + 0.08 * Math.sin(3 * a + lb) + 0.06 * Math.sin(4 * a + lc) + 0.04 * Math.sin(6 * a + la) + 0.03 * Math.sin(9 * a + lb + lc) + 0.02 * Math.sin(13 * a + 2 * la)
  const e = escalaL(k)
  const m = mas * (0.5 + 0.5 * e) * Math.max(0.15, 1 + 0.6 * Math.sin(3 * a + lc + 1) + 0.35 * Math.sin(7 * a + la))
  return sueloL(k, (f + m / (RU * e)) * Math.cos(a), (f + m / (RZ * e)) * Math.sin(a))
}
const orilla = (k: number, mas = 0, fx = xi) => suavizar(Array.from({ length: 40 }, (_, i) => puntoOrilla(k, (i / 40) * Math.PI * 2, mas)), fx)
const AGUA = Array.from({ length: NIVELES }, (_, k) => orilla(k, 0, x1))
const BARRO = Array.from({ length: NIVELES }, (_, k) => orilla(k, M_BARRO))
const COSTRA_L = Array.from({ length: NIVELES }, (_, k) => orilla(k, M_COSTRA))
const lente = (x: number, y: number, w: number, h: number) => `M${f1(x - w)} ${f1(y)}Q${f1(x)} ${f1(y - h)} ${f1(x + w)} ${f1(y)}Q${f1(x)} ${f1(y + h)} ${f1(x - w)} ${f1(y)}Z`
const { n: n4 } = azar(311)
// Borde inferior del cerro reflejado: ondas que lo rompen en vez de un filo recto.
const ROTO_L = Array.from({ length: 34 }, () => {
  const x = n4(1210, 1600)
  return lente(x, 761 + n4(-1, 7) - Math.max(0, x - 1440) * 0.05, n4(8, 34), n4(0.4, 1.1))
}).join('')
const GRUMOS = Array.from({ length: 44 }, () => ({ a: n4(0, 6.28), m: n4(0.5, 2.6) ** 1.3, w: n4(3, 13) }))
const grumos = (k: number) =>
  GRUMOS.map(g => {
    const [x, y] = puntoOrilla(k, g.a, g.m)
    const w = g.w * ((y - 690) / 70)
    return lente(x, y, w, w * 0.17)
  }).join('')
const ALTO_L = Array.from({ length: NIVELES }, (_, k) => {
  const ys = Array.from({ length: 48 }, (_, i) => puntoOrilla(k, (i / 48) * Math.PI * 2)[1])
  return [Math.min(...ys), sueloL(k, 0, 0)[1]] as const
})
const ESTRELLAS_L = puntos(Array.from({ length: 46 }, (): P => [n(1180, 1640), n(738, 836)]))
const ONDAS_L = Array.from({ length: 16 }, () => {
  const y = n(734, 832)
  return lente(n(1180, 1620), y, n(6, 40) * ((y - 700) / 60), n(0.3, 0.7))
}).join('')
const ANILLO = `${lente(0, 0, 60, 6)}${lente(0, 0, 56, 4.6)}`
const POLVO_SAL = SAL_K.filter((p, i) => i > 0 && i < SAL_K.length - 1 && p[1] < SAL_K[i - 1]![1] && p[1] < SAL_K[i + 1]![1] && p[1] < 670).map(([x, y], i) => ({ x, y, d: n(0.1, 0.7), dx: n(8, 22) * (i % 2 ? 1 : -0.6), m: mancha([0, 0], 0, n(40, 60), n(9, 13), 10, 0.3) }))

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
// Movimiento en reposo, letrero y montículo: azar propio para no alterar la escena de arriba.
const { r: r2, n: n2 } = azar(171)

const BRILLOS = [9.4, 12.7, 15.3, 11.1, 17.9, 13.6].map(dur => ({
  dur,
  d0: n2(0, 20),
  dx: n2(10, 30) * (r2() < 0.25 ? -1 : 1),
  op: n2(0.35, 0.65),
  items: Array.from({ length: 6 }, () => {
    const u = -0.86 + r2() * 1.26
    return { u, v: (r2() * 2 - 1) * 0.72 * Math.sqrt(1 - u * u), w: n2(4, 20), h: n2(0.45, 1) }
  }),
}))

const SATELITES = [
  { de: [600, 452], a: [-40, 176], dur: 140, d0: 37 },
  { de: [1660, 236], a: [1070, 24], dur: 205, d0: 151 },
]

const POSTES = [62, 190]
const PERNOS: P[] = POSTES.flatMap((x): P[] => [[x, 14], [x, 86]])
const chorreo = (x: number, y: number, largo: number) => cuna(Array.from({ length: 5 }, (_, k): P => [x + (r2() * 2 - 1) * 0.7, y + (largo * k) / 4]), n2(0.8, 1.6))
const OXIDO = [
  ...PERNOS.map(([x, y]) => mancha([x + n2(-1.5, 1.5), y + n2(0.5, 2)], n2(-0.6, 0.6), n2(4.5, 8), n2(3, 5), 10, 0.45, r2)),
  ...[n2(10, 40), n2(92, 128), n2(200, 240)].map(x => mancha([x, n2(96, 99)], n2(-0.08, 0.08), n2(7, 17), n2(2.5, 4.5), 12, 0.4, r2)),
  mancha([2, n2(54, 74)], 1.55, n2(7, 12), n2(2, 3), 10, 0.4, r2),
  mancha([n2(150, 200), 2.5], n2(-0.1, 0.1), n2(6, 11), n2(1.6, 2.4), 10, 0.4, r2),
].join('')
const CHORREOS = PERNOS.map(([x, y]) => chorreo(x + n2(-1, 1), y + 3, y < 50 ? n2(6, 16) : n2(3, 6))).join('')
const DESCASCARADO = [n2(14, 36), n2(206, 236)].map(x => mancha([x, n2(97, 99)], n2(-0.1, 0.1), n2(2.5, 5), n2(1, 1.8), 7, 0.45, r2)).join('')
const POLVO_PLACA = suavizar([...Array.from({ length: 10 }, (_, i): P => [-8 + i * 30, n2(66, 80)]), [270, 112], [-16, 112]])
const RAYAS = Array.from({ length: 6 }, () => {
  const [x, y, l] = [n2(14, 220), n2(10, 90), n2(6, 22)]
  return `M${x} ${y}q${f1(l / 2)} ${n2(-1.2, 1.2)} ${l} ${n2(-3, 3)}`
}).join('')
const [mf1, mf2] = [n2(0, 6), n2(0, 6)]
const yMonticulo = (x: number) => 171 + 10 * (1 - Math.exp(-(((x - 126) / 170) ** 4))) - 11 * Math.exp(-(((x - 62) / 46) ** 2)) - 10 * Math.exp(-(((x - 190) / 42) ** 2)) - 3 * Math.exp(-(((x - 126) / 70) ** 2)) + 1.2 * Math.sin(x / 13 + mf1) + 0.7 * Math.sin(x / 5.3 + mf2)
const MONTICULO_PTS: P[] = []
for (let x = -40; x <= 300; x += 6) MONTICULO_PTS.push([x, yMonticulo(x)])
const MONTICULO = `M${MONTICULO_PTS.map(([x, y]) => `${x} ${f1(y)}`).join('L')}L300 236L-40 236Z`
const PIEDRAS = Array.from({ length: 11 }, () => {
  const x = n2(4, 250)
  return { d: mancha([x, yMonticulo(x) + n2(0.5, 7)], n2(0, 3), n2(1.4, 4.2), n2(1, 2.4), 6, 0.35, r2), c: r2() < 0.5 ? '#3e2a28' : '#563a34' }
})

const { r: r3, n: n3 } = azar(233)
const DESTELLOS = Array.from({ length: 84 }, () => ({ a: (r3() < 0.3 ? -1 : 1) * n3(1.3, Math.PI), q: n3(0.04, 0.9) ** 1.4, d: n3(0, 0.5), s: n3(0.6, 1.4) }))
// Cada destello arranca en un tramo de 0,1 s: decenas de animaciones con inicio propio cuestan ~25 ms/s de hilo principal.
const TRAMO_DT = DESTELLOS.map(g => Math.round((0.4 + (1 - g.q) * 0.8 + g.d) * 10))
const DT_CSS = [...new Set(TRAMO_DT)]
  .map(k => {
    const pc = (seg: number) => +((seg / 3) * 100).toFixed(2)
    return `.dt${k}{animation-name:dt${k}}@keyframes dt${k}{0%,${pc(k / 10)}%{opacity:0;transform:scale(.2);animation-timing-function:ease-in-out}${pc(k / 10 + 0.495)}%{opacity:1;transform:scale(1);animation-timing-function:ease-in-out}${pc(k / 10 + 1.1)}%,100%{opacity:0;transform:scale(.3)}}`
  })
  .join('')
const ESTRELLA = `${lente(0, 0, 4.2, 0.9)}M0-2.6Q.45 0 0 2.6Q-.45 0 0-2.6Z`

// Cúpula que se abre y gira: la rendija sigue un meridiano y se estrecha al acercarse al borde.
const YE = PY + 1.5 - 18
const rendija = (th: number, hw: number) => {
  const lado = (s: number) =>
    [90, 90, 64, 38, 14, 0].map((g, i) => {
      const p = (g * Math.PI) / 180
      return `${f1(MX + 20 * Math.sin(th) * Math.cos(p) + s * hw * Math.cos(th))} ${f1(YE - 20 * Math.sin(p) - (i ? 0 : 4))}`
    })
  return `M${lado(-1).join('L')}L${lado(1).reverse().join('L')}Z`
}
const suave = (t: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const PASOS = Array.from({ length: 21 }, (_, i) => {
  const t = i * 0.15
  return { p: i * 5, ab: suave(t, 0.1, 0.6) - suave(t, 2.35, 2.85), th: 0.8 * (suave(t, 0.55, 1.5) - suave(t, 1.6, 2.5)) }
})
// Animar d:path() repinta la escena en cada cuadro: la rendija funde formas fijas.
const rendijas = (hw: (ab: number) => number) =>
  PASOS.reduce<{ p: number; d: string }[]>((a, k) => {
    const d = rendija(k.th, hw(k.ab))
    return a.at(-1)?.d === d ? a : [...a, { p: k.p, d }]
  }, [])
const RENDIJAS = { cz: rendijas(ab => 0.6 + 3.4 * ab), ci: rendijas(ab => 2.8 * ab) }
const cupulaCss = (retraso: string) =>
  `.cf{opacity:0;animation:cf 3s linear 1 both;transform-origin:${MX}px 530px}` +
  Object.entries(RENDIJAS).map(([c, l]) => fundidoPicos(c, l.map(x => x.p), `3s linear ${retraso} 1 both`)).join('') +
  `@keyframes cf{${PASOS.map(k => `${k.p}%{opacity:${k.ab.toFixed(2)};transform:rotate(${f1((Math.atan(Math.sin(k.th) / Math.tan((62 * Math.PI) / 180)) * 180) / Math.PI)}deg)}`).join('')}}`

const visibleMW = (l: number) => 1 - 0.88 * l

// ---------- Clawd: ajusta el telescopio en el salar ----------

const U = 3.2
const UA = 2.3
const CASA: P = [360, 793]
const OCULAR: P = [341, 792]
const ATRAS: P = [352, 794]
const D_TAREA = 15
const TAREA = recorrido('kt', [[0, ...CASA, -1], [0.05, ...CASA, -1], [0.12, ...OCULAR, -1], [0.3, ...OCULAR, -1], [0.34, ...ATRAS, -1], [0.36, ...ATRAS, 1], [0.42, ...ATRAS, -1], [0.46, ...OCULAR, -1], [0.7, ...OCULAR, -1], [0.78, ...CASA, -1], [0.84, ...CASA, 1], [0.9, ...CASA, -1], [1, ...CASA, -1]], D_TAREA)
const PIVOTE: P = [304, 757]
const GIRO = -30
const CSS_TAREA =
  TAREA.css +
  `.ktg{animation:ktg ${D_TAREA}s ease-in-out infinite}@keyframes ktg{0%,16%{transform:none}22%{transform:rotate(2.5deg)}26%,48%{transform:rotate(1.5deg)}54%{transform:rotate(-2deg)}58%{transform:rotate(-1.2deg)}64%,100%{transform:none}}`
const SALIDA = 1690
const ANTENA = (gira = '') =>
  `<path d="M-9.6 1.6L-13.8 10.6H-12.6L-9 3.4L-5.4 10.6H-4.2L-8.4 1.6Z" fill="#5a5865"/><path d="M-9.5 2h1v8.4h-1z" fill="#7b7988"/><g${gira}><g transform="translate(-9 .6)rotate(34)"><path d="M0-6.8C6-4.8 6 4.8 0 6.8Z" fill="#7f8396"/><ellipse rx="2" ry="6.8" fill="#eceef4"/><path d="M.5-6.5C2.2-3 2.2 3 .5 6.5C1.4 3 1.4-3 .5-6.5Z" fill="#b4b8c6"/><path d="M-.2-5.6L-6 0L-.2 5.6M.4 0H-6" fill="none" stroke="#c9ccd8" stroke-width=".5"/><path d="M-7.2-1h2v2h-2z" fill="#ff7a4d"/></g></g>`
const TAREAS: Tarea[] = [
  {
    sitio: [1256, 848],
    ciclo: 3.4,
    faena: '<path d="M-25 10.8C-23 7-20.4 3.8-18 4C-15.6 3.8-12.8 7.4-10.8 10.8C-14.4 11.9-21 11.9-25 10.8Z" fill="#f3eae7"/><path d="M-25 10.8C-20.6 9.8-18 8-18 4C-15.6 3.8-12.8 7.4-10.8 10.8C-14.4 11.9-21 11.9-25 10.8Z" fill="#b9a3a8"/>',
    mano: '<g class="wa yb0"><g id="yt0"><path d="M2 3.6L2.6 4.4L-6 10.2L-6.6 9.4Z" fill="#b98a55"/><path d="M-8.4 7.6L-4.2 6.6V9.6L-8.4 10.8Z" fill="#d7a869"/><path d="M-8.4 9.7L-4.2 8.6V9.6L-8.4 10.8Z" fill="#8a5f38"/></g></g>',
    efecto: '<path class="wb yb0" opacity="0" d="M-12 10.9C-11.4 8.6-9.8 7.8-8.4 8.2V10.8C-9.4 11.2-11 11.2-12 10.9Z" fill="#f3eae7"/>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,94%,100%{transform:none}40%,48%{transform:translateX(-5px)rotate(-5deg)}76%{transform:translateX(1px)rotate(4deg)}}.wa{animation-name:wa}@keyframes wa{0%,8%,94%,100%{transform:none}40%,48%{transform:translate(-2px,-1.3px)}56%{transform:translate(-1.6px,-3.4px)}78%{transform:translateY(-2.6px)}}.wb{animation-name:wb}@keyframes wb{0%,8%{opacity:0;transform:none}13%{opacity:1;transform:translateX(-.8px)}40%,46%{opacity:1;transform:translateX(-7px)}54%,100%{opacity:0;transform:translateX(-7px)}}',
  },
  {
    sitio: [1384, 878],
    ciclo: 5,
    cabeza: [17.5, -11],
    carga: ANTENA(),
    faena: ANTENA(' class="wc yb1"'),
    mano: '<g id="yt1"><path d="M-8.6 4.5H1.4V5.5H-8.6Z" fill="#7b7988"/></g>',
    efecto: '<g class="we yb1" opacity="0"><path transform="translate(-9 .6)rotate(58)" d="M-10-3Q-11.2 0-10 3M-12.8-4.2Q-14.4 0-12.8 4.2M-15.6-5.4Q-17.6 0-15.6 5.4" fill="none" stroke="#a9e6ff" stroke-width=".9" stroke-linecap="round"/></g>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,8%,62%,94%,100%{transform:none}16%,32%{transform:translateX(-1px)rotate(-6deg)}24%,40%{transform:translateX(.6px)rotate(2deg)}50%{transform:translateY(-1px)}78%{transform:translateX(1px)rotate(4deg)}}.wc{animation-name:wc;transform-origin:-9px .6px}@keyframes wc{0%,10%,94%,100%{transform:none}42%,66%{transform:rotate(24deg)}}.we{animation-name:we}@keyframes we{0%,42%{opacity:0}46%{opacity:1}50%{opacity:.2}54%{opacity:1}58%{opacity:.2}62%{opacity:1}67%,100%{opacity:0}}',
  },
  {
    sitio: [1526, 850],
    ciclo: 5,
    mano: '<g class="wd yb2"><g id="yt2"><path d="M1 5.4Q-1.6-3-.6-10.6" fill="none" stroke="#d9cfcd" stroke-width=".5"/><path d="M-2.4-3.8h3.6v3h-3.6z" fill="#e0533d"/><path d="M-2.4-3.8h3.6v1h-3.6z" fill="#f3eae7"/><path d="M-.6-10.6C-4.6-13-6.8-17-6.8-19.8C-6.8-23.6-4-26-.4-26C3.2-26 6-23.6 6-19.8C6-17 3.6-13-.6-10.6Z" fill="#f1ebee"/><path d="M2-25.4C4.6-24.6 6-22.4 6-19.8C6-17 3.6-13-.6-10.6C2.6-15 3.4-20 2-25.4Z" fill="#b9aebd"/><path d="M-1.7-9.6L-.6-11L.6-9.6Z" fill="#b9aebd"/></g></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,12%,46%,92%,100%{transform:none}26%{transform:translate(-1px,-1px)rotate(-4deg)}60%,68%{transform:translate(-1.4px,-4px)rotate(-7deg)}78%{transform:scale(1.05,.88)}}.wd{animation-name:wd;transform-origin:1px 5.4px}@keyframes wd{0%,100%{transform:none}22%{transform:rotate(-9deg)}44%{transform:rotate(6deg)}64%{transform:rotate(-7deg)}84%{transform:rotate(4deg)}}',
  },
]
const CHISPAS_K = [[-32, -10], [-22, -26], [-6, -34], [10, -30], [22, -16]] as const
// Refractor blanco sobre trípode: el tubo apunta al cielo hacia la izquierda y el ocular queda abajo, a la altura de los ojos de Clawd.
const TELESCOPIO = (gira: boolean) => {
  const tubo = `<g transform="translate(0 -16)"><path d="M-4.6-28h9.2v52h-9.2z" fill="#d9dbe2"/><path d="M1.5-28h3.1v52H1.5z" fill="#9fa3b2"/><path d="M-5.6-38h11.2v11h-11.2z" fill="#2a2830"/><path d="M-5.6 23h11.2v3h-11.2z" fill="#3a3842"/><path d="M-1.8 26h3.6v4h-3.6z" fill="#55525e"/><path d="M-9-14h3v14h-3z" fill="#4a4854"/><path d="M-10.2-17h5.4v3h-5.4z" fill="#24232b"/><circle cx="7" cy="2" r="1.6" fill="#24232b"/></g>`
  const cabeza = `<path d="M-5 4h10v7h-10z" fill="#2c2b33"/>`
  return `<g transform="translate(${PIVOTE[0]} ${PIVOTE[1]})"><ellipse cy="38" rx="30" ry="4" fill="#0a050680"/><path d="M-1.5 10L-21 38h3L-.5 12zM1.5 10L18 37h3L.5 12zM-.8 10L-2 40h2.2L.8 10z" fill="#3a3842"/><path d="M-12 25h24v1.6h-24z" fill="#3a3842"/>${cabeza}<g${gira ? ' class="ktg"' : ''}><g transform="rotate(${GIRO})">${tubo}</g><path d="M6 11.2h3.4v5.6H6z" fill="#55525e"/><path d="M9.4 12.3h6.6v3.4H9.4z" fill="#1c1b22"/></g></g>`
}


const CSS_COMPAS =
  `.tm{transform-origin:126px 176px;animation:tm 2.4s linear 1 both}@keyframes tm{0%,62%,100%{transform:rotate(0)}5%{transform:rotate(-2.2deg)}10%{transform:rotate(2deg)}16%{transform:rotate(-1.6deg)}23%{transform:rotate(1.3deg)}31%{transform:rotate(-.9deg)}40%{transform:rotate(.6deg)}50%{transform:rotate(-.3deg)}}` +
  `.pv{opacity:0;animation:pv 2.2s ease-out 1 both}@keyframes pv{0%{opacity:0;transform:translateY(6px)}25%{opacity:.85}100%{opacity:0;transform:translateY(-14px)}}` +
  `.an{opacity:0;animation:an 1.6s ease-out 1 both}@keyframes an{0%{opacity:0;transform:scale(.2)}15%{opacity:1}100%{opacity:0;transform:scale(2.3)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const salto = ev === 'cometa' || ev === 'envio' ? retrasoEvento(s, ahoraMs)() : ''
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#c9a89c"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  const tarea = enTarea(s)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), CASA, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA)
    reglas.push(`.kt,.kto,.ktq,.ktm,.ktg{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    principal = `<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const mira = TAREA.lugar(faseAlParar(s, D_TAREA))[0] < CASA[0] ? 1 : -1
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira })))}`, 'kv')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><g transform="translate(${s.espera ? 1 : -1} 0)"><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}"/></g></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? `<g transform="translate(9 -7)"><path d="M0 0h7v3H3v1H2V3H0z" fill="#f2e6e2" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#4a2a2a"/></g>` : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? `<g transform="translate(-8 0)">${zetas(-((ahoraMs - s.inactivoMs) / 1000))}</g>` : ''}`))}`)
  }

  return `${TELESCOPIO(tarea)}${principal}${cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, salto)}`
}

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
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + CSS_COMPAS)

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
  const brillos = (k: number) => {
    const e = escalaL(k)
    return BRILLOS.map(
      g =>
        `<g class="br" style="--dx:${f1(g.dx * e)}px;${fase(g.dur, K_NOCHE, g.d0)}"><path d="${g.items
          .map(b => {
            const [x, y] = sueloL(k, b.u, b.v)
            return lente(x, y, b.w * e * ((y - 700) / 60), b.h)
          })
          .join('')}" fill-opacity="${g.op}"/></g>`,
    ).join('')
  }
  const laguna = (k: number) =>
    `<g mask="url(#ms${k})" fill="#d8c6ca">${[0, 1, 2].map(i => `<use href="#tr${i}" fill-opacity="${[0.26, 0.34, 0.45][i]}"/>`).join('')}</g><path d="${COSTRA_L[k]}" fill="#dccbce" fill-opacity=".34" filter="url(#fps)"/><path d="${grumos(k)}" fill="#e6d8da" fill-opacity=".3"/><path d="${BARRO[k]}" fill="#e6dadd" fill-opacity=".5" filter="url(#fpo)"/><g clip-path="url(#lg${k})"><use href="#refl"/><use class="xv" href="#rmw" opacity="${vMW.toFixed(4)}"/><path d="${AGUA[k]}" fill="none" stroke="url(#ol${k})" stroke-width="9" filter="url(#fpl)"/>${k === nL ? brillos(k) : ''}</g>`
  if (nL !== nA) reglas.push(nL > nA ? pasoC('xli', 'opacity:0') : pasoC('xlo', 'opacity:1'))
  const [kIn, kOut, mOut] = nA > nL ? [nL, nA, 0] : [nL, nL, M_SECA]
  const banda = (q: number) => orilla(kIn + (kOut - kIn) * q, M_BARRO + (mOut - M_BARRO) * q)
  const compacta = ev === 'compacta'
  const costra = compacta
    ? `<g class="cg" style="animation-delay:${retraso()}"><g class="xcs" style="isolation:isolate">${[0, 1, 2, 3, 4].map(j => `<g mask="url(#mcs${j})"><use href="#cst" class="cs" style="animation-delay:${retraso(0.1 + (4 - j) * 0.2)}"/></g>`).join('')}</g>` +
      `<g fill="#fff6ee">${DESTELLOS.map((g, i) => {
        const [x, y] = puntoOrilla(kIn + (kOut - kIn) * g.q, g.a, M_BARRO + (mOut - M_BARRO) * g.q)
        return x < -10 || x > 1610 ? '' : `<g transform="translate(${f1(x)} ${f1(y)}) scale(${(g.s * Math.min(1.5, Math.max(0.4, (y - 700) / 60))).toFixed(2)})"><use href="#dst" class="dt dt${TRAMO_DT[i]}"/></g>`
      }).join('')}</g></g>`
    : ''
  const lagunaHtml = nL === nA ? laguna(nL) : nL > nA ? laguna(nA) + `<g class="xli">${laguna(nL)}</g>` : laguna(nL) + `<g class="xlo" opacity="0">${laguna(nA)}</g>`
  const recortesL = [...new Set([nL, nA])]
    .map(k => `<mask id="ms${k}" maskUnits="userSpaceOnUse" x="900" y="690" width="800" height="250"><path d="${orilla(k, 1.7)}" fill="url(#fms0)" filter="url(#fms)"/></mask><clipPath id="lg${k}"><path d="${AGUA[k]}"/></clipPath><linearGradient id="ol${k}" x1="0" y1="${f1(ALTO_L[k]![0])}" x2="0" y2="${f1(ALTO_L[k]![1])}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c9c4ea" stop-opacity=".5"/><stop offset="1" stop-color="#9fb0e0" stop-opacity=".16"/></linearGradient>`)
    .join('')

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xl', `opacity:${w0.toFixed(3)}`))
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xl" opacity="${w1}">${html}</g>` : html)
  const laser = extras
    ? conFundido(
        `<g transform="rotate(-3 ${MX} 518)"><g class="lz" style="transform-origin:${MX}px 518px;${fase(16, K_NOCHE, 0, 2)}"><path d="M${MX - 4} 518L${MX + 4} 518L${MX + 13} 70L${MX - 13} 70Z" fill="url(#haz)" fill-opacity=".45" filter="url(#fz)"/><path d="M${MX - 0.9} 518L${MX + 0.9} 518L${MX + 1.6} 70L${MX - 1.6} 70Z" fill="url(#haz)"/><g class="lp" style="${fase(3, 1, 0, 2)}"><circle cx="${MX}" cy="70" r="9" fill="url(#gs)"/></g><circle cx="${MX}" cy="70" r="1.3" fill="#fff1c0"/></g></g><circle cx="${MX}" cy="520" r="16" fill="url(#gs)" fill-opacity=".6"/>${RENDIJA}`,
      )
    : ''

  const ret = `style="animation-delay:${retraso()}"`
  const satelites = SATELITES.map(
    o => `<g transform="translate(${o.de[0]} ${o.de[1]})"><g class="st" style="--dx:${o.a[0]! - o.de[0]!}px;--dy:${o.a[1]! - o.de[1]!}px;${fase(o.dur, K_NOCHE, o.d0)}"><circle r="1.05" fill="#ece6ee"/></g></g>`,
  ).join('')
  const satelite = ev === 'fugaz' ? `<g transform="translate(170 330)"><g class="sa" ${ret}><g class="sf" ${ret}><circle r="10" fill="url(#hs)"/></g><circle r="1.4" fill="#f4f1ff"/></g></g>` : ''
  const L_BOLIDO = 392
  const bolido =
    ev === 'cometa'
      ? `<g transform="translate(1500 150) rotate(${((Math.atan2(270, -285) * 180) / Math.PI).toFixed(1)})"><path class="bt" ${ret} d="M0 0C120-1.2 260-2.4 ${L_BOLIDO}-2.6V2.6C260 2.4 120 1.2 0 0Z" fill="url(#tren)"/><g class="bx" ${ret}><g class="bs" ${ret}><path d="M0-3.4C-40-3-90-1.6-150 0C-90 1.6-40 3 0 3.4Z" fill="url(#cola)" transform="scale(-1 1)"/><circle r="26" fill="url(#cab)"/><circle r="3.2" fill="#fbfff6"/></g></g>${[[60, -14], [84, 10], [46, 22]].map(([dx, dy], i) => `<g transform="translate(${L_BOLIDO} 0)"><circle class="bf" r="${1.6 - i * 0.3}" fill="#e6ffd8" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${retraso()}"/></g>`).join('')}</g>`
      : ''
  const destello = ev === 'cometa' ? `<rect class="bg" ${ret} width="1600" height="1000" fill="#cfeedd" fill-opacity=".07"/>` : ''
  // Tests: la baliza de la sala de control destella en verde si pasan o parpadea en rojo si fallan.
  const colorBaliza = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  const baliza = colorBaliza
    ? `<g class="${ev === 'aprueba' ? 'bza' : 'bzr'}" ${ret}><circle cx="1318" cy="537.8" r="34" fill="url(#bzg)"/><circle cx="1318" cy="537.8" r="7" fill="url(#bzg)"/><path d="M1317 537h2v1.6h-2Z" fill="${colorBaliza}"/><circle cx="1318" cy="537.8" r=".7" fill="#fffbe8"/></g>`
    : ''
  if (ev === 'aprueba') reglas.push('.bza{opacity:0;animation:bza 2.4s ease-in-out 1 both}@keyframes bza{0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}}')
  if (ev === 'reprueba') reglas.push('.bzr{opacity:0;animation:bzr 2.6s linear 1 both}@keyframes bzr{0%,100%{opacity:0}4%,14%{opacity:1}18%{opacity:.1}26%,36%{opacity:1}40%{opacity:.1}48%,58%{opacity:1}62%{opacity:.1}70%,78%{opacity:.75}96%{opacity:0}}')
  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(1318 537.8)', 90, `<ellipse cy="9" rx="70" ry="7" fill="url(#leg)"/><path d="M-1.4-1.4h2.8v2.6h-2.8Z" fill="#fff0cc"/>`)
  const temblor = ev === 'rayo'
  const sismo = temblor
    ? `<g class="pv ${compas.en('pv', 0.15)}">${POLVO_SAL.map(p => `<path transform="translate(${p.x} ${p.y + 14})" d="${p.m}" fill="url(#pol)"/>`).join('')}</g>` +
      `<g clip-path="url(#lg${nL})">${[0, 0.35, 0.7].map(d => `<g transform="translate(${xi(sueloL(nL, -0.15, 0.2))}) scale(${f1(0.4 + 0.6 * escalaL(nL))})"><path class="an ${compas.en('an', 0.25 + d)}" d="${ANILLO}" fill="#f0c8b8" fill-opacity=".35" fill-rule="evenodd"/></g>`).join('')}</g>`
    : ''

  const envio = ev === 'envio'
  const haz = envio
    ? `<g opacity="${extras ? 0.55 : 1}"><g class="cf" ${ret}><path d="M${MX - 5} 532L${MX + 5} 532L${MX + 60} 300Q${MX} 284 ${MX - 60} 300Z" fill="url(#hzc)" filter="url(#fcu)"/><path d="M${MX - 2.5} 532L${MX + 2.5} 532L${MX + 13} 362Q${MX} 356 ${MX - 13} 362Z" fill="url(#hzn)" filter="url(#fcd)"/></g></g>`
    : ''
  const cupula = envio ? `<g clip-path="url(#cupc)">${(['cz', 'ci'] as const).map(c => `<g class="${c}" style="isolation:isolate" fill="${c === 'cz' ? '#3a364c' : 'url(#rin)'}">${RENDIJAS[c].map((x, k, l) => `<path class="${c}${k}" d="${x.d}" opacity="${+(k === l.length - 1)}"/>`).join('')}</g>`).join('')}</g>` : NERVIO
  const defsEv = compacta
    ? `<path id="dst" d="${ESTRELLA}"/><g id="cst"><rect x="-20" y="690" width="1640" height="170" fill="#a88a86" fill-opacity=".5"/><g mask="url(#msal)">${[0, 1, 2].map(i => `<use href="#tr${i}" fill="#eadad4" fill-opacity="${0.12 + i * 0.04}"/>`).join('')}</g><path d="${banda(0.16)}${banda(0)}" fill-rule="evenodd" fill="#f6e4dc" fill-opacity=".3" filter="url(#fpv)"/></g>` +
      // Animar la máscara repinta lo enmascarado: una máscara fija por franja, sumadas con plus-lighter.
      [0, 1, 2, 3, 4].map(j => `<mask id="mcs${j}" maskUnits="userSpaceOnUse" x="-100" y="640" width="1800" height="260"><path d="${banda((j + 1) / 5)}${banda(j / 5)}" fill-rule="evenodd" fill="#fff" filter="url(#fpv)"/></mask>`).join('')
    : envio
    ? `<linearGradient id="hzc" x1="0" y1="532" x2="0" y2="290" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".5"/><stop offset=".35" stop-color="#ffc888" stop-opacity=".18"/><stop offset="1" stop-color="#ffc888" stop-opacity="0"/></linearGradient><linearGradient id="hzn" x1="0" y1="532" x2="0" y2="358" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".5"/><stop offset=".4" stop-color="#ffc888" stop-opacity=".2"/><stop offset="1" stop-color="#ffc888" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="rin" x1="0" y1="515" x2="0" y2="535" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4a2014"/><stop offset=".55" stop-color="#e08a50"/><stop offset="1" stop-color="#ffdca0"/></linearGradient>` +
      `<filter id="fcu" x="-.5" y="-.1" width="2" height="1.2"><feGaussianBlur stdDeviation="6"/></filter><filter id="fcd" x="-.5" y="-.1" width="2" height="1.2"><feGaussianBlur stdDeviation="2"/></filter>` +
      `<clipPath id="cupc"><path d="M${MX - 20} ${YE}A20 20 0 0 1 ${MX + 20} ${YE}Z"/></clipPath>`
    : ''
  const cssEv =
    compacta
      ? `.xcs>*{mix-blend-mode:plus-lighter}.cs{opacity:0;animation:cs .7s ease-out 1 both}@keyframes cs{from{opacity:0}to{opacity:1}}.cg{animation:cg 3s linear 1 both}@keyframes cg{0%,70%{opacity:1}96%,100%{opacity:0}}.dt{opacity:0;animation:3s linear ${retraso()} 1 both}${DT_CSS}`
      : envio
        ? cupulaCss(retraso())
        : ''

  const velo = (espera: boolean, calma: boolean) => [espera ? 0 : calma ? 0.3 : 1, espera ? 0.6 : calma ? 0.35 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xq${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xq${i}" opacity="${veloAhora[i]}">${html}</g>`)
  const fiesta = ev === 'cometa' || ev === 'envio'
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : TELESCOPIO(false)
  if (s.clawd && fiesta) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="226" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="226" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const perno = ([x, y]: P) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#4e4644"/><circle cx="${x - 0.6}" cy="${y - 0.7}" r="1.3" fill="#a59c96" fill-opacity=".7"/>`
  const postes = POSTES.map(x => `<path d="M${x - 4} 20H${x + 4}V190H${x - 4}Z" fill="url(#po)"/>`).join('')
  const placa =
    `<rect x="2" y="2" width="248" height="96" rx="6" fill="url(#es0)"/><rect x="3.2" y="3.2" width="245.6" height="93.6" rx="5" fill="url(#es)"/>` +
    `<g clip-path="url(#pl)"><path d="M-10-10H160L-10 70Z" fill="url(#sol)"/><path d="${RAYAS}" stroke="#d6dccb" stroke-opacity=".13" stroke-width="1" fill="none"/>` +
    `<rect x="8" y="8" width="236" height="84" rx="4" fill="none" stroke="#e8dfc6" stroke-opacity=".72" stroke-width="2.2"/><path d="M14 50H238" stroke="#e8dfc6" stroke-opacity=".5" stroke-width="1.4"/>` +
    `<path d="${POLVO_PLACA}" fill="url(#pp)" filter="url(#fpv)"/><path d="${CHORREOS}" fill="#6a2e18" fill-opacity=".3"/><path d="${OXIDO}" fill="#66301a" fill-opacity=".62"/><path d="${DESCASCARADO}" fill="#9a958c" fill-opacity=".55"/></g>` +
    PERNOS.map(perno).join('') +
    `<text x="26" y="37" class="et">${etq.contexto}</text>${valor(40, s.contexto, s.contextoTxt, 0, fundeC)}<text x="26" y="72" class="et">${etq.limite}</text>${valor(75, s.limite, s.limiteTxt, 1, fundeL)}`
  const monticulo = `<path d="${MONTICULO}" fill="url(#mo)"/>${PIEDRAS.map(p => `<path d="${p.d}" fill="${p.c}"/>`).join('')}`
  const indicador = `<g class="ind"><g${temblor ? ` class="tm ${compas.en('tm')}"` : ''}><g transform="rotate(-1.1 126 176)">${postes}${placa}</g></g>${monticulo}</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (fiesta ? DEFS_FIESTA : '') : ''}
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
<linearGradient id="es" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#32503d"/><stop offset="1" stop-color="#22372b"/></linearGradient><clipPath id="pl"><rect x="3.2" y="3.2" width="245.6" height="93.6" rx="5"/></clipPath>
<linearGradient id="es0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c7a6e"/><stop offset=".5" stop-color="#3e4038"/><stop offset="1" stop-color="#1e1c1a"/></linearGradient>
<linearGradient id="sol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9d2b8" stop-opacity=".16"/><stop offset=".6" stop-color="#c9d2b8" stop-opacity="0"/></linearGradient>
<linearGradient id="pp" x1="0" y1="66" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8e4e36" stop-opacity="0"/><stop offset=".45" stop-color="#8e4e36" stop-opacity=".22"/><stop offset="1" stop-color="#8e4e36" stop-opacity=".5"/></linearGradient>
<linearGradient id="po" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6c6462"/><stop offset=".35" stop-color="#4c4544"/><stop offset="1" stop-color="#2a2426"/></linearGradient>
<linearGradient id="mo" x1="0" y1="157" x2="0" y2="236" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4c322e"/><stop offset=".08" stop-color="#3a2624"/><stop offset=".25" stop-color="#2c1c1c"/><stop offset=".55" stop-color="#261818"/><stop offset="1" stop-color="#261818" stop-opacity="0"/></linearGradient>
<linearGradient id="agua" x1="0" y1="726" x2="0" y2="838" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#74526e"/><stop offset=".3" stop-color="#4a4168"/><stop offset=".62" stop-color="#2b2d56"/><stop offset="1" stop-color="#161a38"/></linearGradient><radialGradient id="mwr"><stop offset="0" stop-color="#ffe9d8" stop-opacity=".6"/><stop offset=".3" stop-color="#d9cdea" stop-opacity=".34"/><stop offset=".65" stop-color="#b8b4e4" stop-opacity=".1"/><stop offset="1" stop-color="#b8b4e4" stop-opacity="0"/></radialGradient>
<radialGradient id="pol"><stop offset="0" stop-color="#8a5a48" stop-opacity=".55"/><stop offset="1" stop-color="#8a5a48" stop-opacity="0"/></radialGradient>
<filter id="fpv" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="3"/></filter><filter id="fpo" x="-.1" y="-.2" width="1.2" height="1.4"><feGaussianBlur stdDeviation="2.4 1"/></filter><filter id="fps" x="-.2" y="-.6" width="1.4" height="2.2"><feGaussianBlur stdDeviation="9 3.4"/></filter><filter id="fms" x="-.4" y="-1" width="1.8" height="3"><feGaussianBlur stdDeviation="30 11"/></filter><linearGradient id="fms0" x1="0" y1="748" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset=".05" stop-color="#000"/><stop offset=".32" stop-color="#fff"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#666"/></linearGradient><filter id="fpl" x="-.1" y="-.5" width="1.2" height="2"><feGaussianBlur stdDeviation="2.2 1.2"/></filter>
<linearGradient id="lor" x1="0" y1="552" x2="0" y2="724" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#35253f" stop-opacity=".78"/><stop offset="1" stop-color="#3a2232"/></linearGradient><g id="refl"><rect x="1100" y="690" width="600" height="180" fill="url(#agua)"/><g transform="matrix(1 0 0 -.26 0 906)" filter="url(#fpl)"><use href="#vol" fill="#3c2a44" opacity=".6"/><use href="#lom" fill="url(#lor)"/></g><path d="${ROTO_L}" fill="#322544" fill-opacity=".7"/><path d="M1329 761V768Q1346 776 1363 768V761ZM1273 761V765Q1280 768 1287 765V761ZM1388 761V764.8Q1394 767.6 1400 764.8V761Z" fill="#b9b1cf" fill-opacity=".5" filter="url(#fpo)"/><path class="pt" d="${ESTRELLAS_L}" stroke="#f4f0ff" stroke-opacity=".75" stroke-width="1.3"/><path d="${ONDAS_L}" fill="#cfd0f4" fill-opacity=".3"/></g><g id="rmw"><ellipse cx="1400" cy="797" rx="290" ry="26" fill="url(#mwr)" transform="rotate(-3 1400 797)"/></g>
<filter id="fz" x="-2" y="-.05" width="5" height="1.1"><feGaussianBlur stdDeviation="3"/></filter>
<path id="vol" d="${VOLCAN}"/><clipPath id="cvol"><use href="#vol"/></clipPath><path id="sal" d="${CRESTAS}"/><clipPath id="csal"><use href="#sal"/></clipPath><path id="lom" d="${LOMA_D}"/><clipPath id="clom"><use href="#lom"/></clipPath>${recortesL}${TERRONES.map((d, i) => `<path id="tr${i}" d="${d}"/>`).join('')}${defsEv}${colorBaliza ? `<radialGradient id="bzg"><stop offset="0" stop-color="${colorBaliza}" stop-opacity=".8"/><stop offset=".2" stop-color="${colorBaliza}" stop-opacity=".26"/><stop offset=".5" stop-color="${colorBaliza}" stop-opacity=".06"/><stop offset="1" stop-color="${colorBaliza}" stop-opacity="0"/></radialGradient>` : ''}
</defs><style>
.tw{fill:none;stroke:#fff;stroke-linecap:round;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.3}50%{opacity:1}}
.pt{fill:none;stroke-linecap:round}
.lz,.lp{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.lz{animation-name:lz}.lp{animation-name:lp}
@keyframes lz{from{transform:rotate(-1.6deg)}to{transform:rotate(1.6deg)}}@keyframes lp{from{opacity:.55}to{opacity:1}}
.sa{opacity:0;animation:sa 2.6s linear 1 both}@keyframes sa{0%{opacity:0;transform:translate(0,0)}22%{opacity:.8}78%{opacity:.8}100%{opacity:0;transform:translate(270px,-80px)}}
.sf{opacity:0;animation:sf 2.6s ease-in-out 1 both}@keyframes sf{0%,32%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1.3)}68%,100%{opacity:0;transform:scale(.4)}}
.bx{animation:bx 2.7s linear 1 both}@keyframes bx{0%{transform:translateX(0)}46%,100%{transform:translateX(${L_BOLIDO}px)}}
.bs{opacity:0;animation:bs 2.7s linear 1 both}@keyframes bs{0%{opacity:0;transform:scale(.5)}6%{opacity:1;transform:scale(.8)}40%{opacity:1;transform:scale(1)}47%{opacity:1;transform:scale(2.2)}56%,100%{opacity:0;transform:scale(.6)}}
.bt{opacity:0;animation:bt 2.7s linear 1 both}@keyframes bt{0%{opacity:.9;transform:scaleX(0)}46%{opacity:.9;transform:scaleX(1)}60%{opacity:.6;transform:scaleX(1)}100%{opacity:0;transform:scaleX(1)}}
.bf{opacity:0;animation:bf 2.7s ease-out 1 both}@keyframes bf{0%,46%{opacity:0;transform:translate(0,0)}48%{opacity:1;transform:translate(0,0)}76%,100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.bg{opacity:0;animation:bg 2.7s linear 1 both}@keyframes bg{0%,40%{opacity:0}48%{opacity:1}72%,100%{opacity:0}}
.br{fill:#e2e0fa;animation-name:br;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes br{0%{opacity:0;transform:translateX(0)}30%,70%{opacity:1}100%{opacity:0;transform:translateX(var(--dx))}}
.st{opacity:0;animation-name:st;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes st{0%{opacity:0;transform:translate(0,0)}3%,20%{opacity:.7}24%,100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.et{font:700 13px ${ET_FONT};letter-spacing:1.6px;fill:#efe6cf}.va{font:800 22px ${ET_FONT};fill:#fbf3dc;text-anchor:end}
${compas.css(CSS_COMPAS + reglas.join(''))}${cssEv}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
<g class="xm" opacity="${l.toFixed(4)}"><rect x="-600" y="40" width="1400" height="700" fill="url(#luna)"/></g>
<path class="pt" d="${CAMPO[0]}" stroke="#d8dcf0" stroke-opacity=".5" stroke-width=".8"/><path class="pt" d="${CAMPO[1]}" stroke="#eef0ff" stroke-opacity=".7" stroke-width="1.2"/>
<g class="xv" opacity="${vMW.toFixed(4)}"><g mask="url(#mmw)"><rect x="-200" y="-200" width="2000" height="900" fill="url(#mwg)" fill-opacity=".3"/><rect x="900" y="150" width="760" height="560" fill="url(#bul)"/><g class="pt" stroke="#fff">${COPIAS.map((t, i) => `<use href="#${i % 4 === 3 ? 'gb' : 'gr'}" transform="${t}" stroke-width="${i % 4 === 3 ? 1.6 : 1.1}"/>`).join('')}</g></g></g>
${conVelo(1, titilan)}${satelites}${satelite}${bolido}
<g><use href="#vol" fill="url(#gv)"/><g clip-path="url(#cvol)"><path d="${LUZ_V}" fill="url(#lv)"/><path d="${SURCOS}" fill="#0a0608" fill-opacity=".22"/><path d="${NIEVE}" fill="#e6d6d6" fill-opacity=".35"/></g>
<rect y="560" width="1600" height="160" fill="url(#bru)"/>
<use href="#sal" fill="url(#gs0)"/><g clip-path="url(#csal)"><path d="${ESCARPES}" fill="#0e0608" fill-opacity=".45"/><path d="${VETAS}" fill="#e2d8d4" fill-opacity=".38"/></g>
<use href="#lom" fill="url(#gl)"/><g clip-path="url(#clom)">${CARAS_LOMA.map(f => `<path d="${f.d}" fill="${f.fill}" fill-opacity="${f.op}"/>`).join('')}</g>
${conVelo(0, laser)}${haz}${OBSERVATORIO}${cupula}${baliza}${llamada}
<rect y="650" width="1600" height="70" fill="url(#bru)" opacity=".45"/>
<rect x="-20" y="${HZ - 2}" width="1640" height="310" fill="url(#sue)"/>
<g mask="url(#msal)"><g opacity=".6">${[0, 1, 2].map(i => `<use href="#tr${i}" fill="url(#t${i})"/>`).join('')}</g></g>
${lagunaHtml}${costra}${sismo}</g>${clawd}${destello}
${indicador}
</svg>`
}
