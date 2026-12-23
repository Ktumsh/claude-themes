import { CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, cuadrilla, type Tarea } from './clawd.ts'
import { compacto, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, tiempoDe, TRANS_MS, transcurrido, unidad, type Estado, type Compas, unCompas } from './comun.ts'
import { CERRO, GALAXIA as MW, LAGUNA, LEJANOS, OBSERVATORIO, ROCAS, SAL, SUELO, VOLCAN } from './atacama-relieve.ts'

const { r, n } = azar(67)

type P = [number, number]
const f1 = (v: number) => +v.toFixed(1)
const xi = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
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
const HZ = 700
const K_NOCHE = 2.4

const TITILAN = [1.7, 2.1, 1.8, 2.5, 1.6, 2.2].map((w, g) => ({ d: puntos(Array.from({ length: 12 }, (): P => [n(0, 1600), n(0, 640)])), w, dur: [4.6, 6.2, 7.4, 5.3, 8.1, 6.8][g]!, d0: n(0, 8) }))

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

const cuna = (pts: P[], w: number) => {
  const m = pts.length - 1
  const a = (j: number) => w * Math.sin((Math.PI * j) / m) ** 0.7
  return suavizar([...pts.map((p, j): P => [p[0] - a(j), p[1]]), ...pts.map((p, j): P => [p[0] + a(j), p[1]]).reverse()])
}
// Salida del láser, sobre el telescopio de la cúpula.
const MX = 1346
// Laguna del salar: cada nivel es una curva del mismo relieve, así que crece como agua real.
const NIVELES = 24
const lente = (x: number, y: number, w: number, h: number) => `M${f1(x - w)} ${f1(y)}Q${f1(x)} ${f1(y - h)} ${f1(x + w)} ${f1(y)}Q${f1(x)} ${f1(y + h)} ${f1(x - w)} ${f1(y)}Z`
const { n: n4 } = azar(311)
const ESTRELLAS_L = puntos(Array.from({ length: 40 }, (): P => [n4(900, 1640), n4(750, 836)]))
const ONDAS_L = compacto(Array.from({ length: 26 }, () => {
  const y = n4(732, 834)
  return lente(n4(900, 1620), y, n4(8, 46) * ((y - 700) / 60), n4(0.3, 0.8))
}).join(''))
const REFLEJO_LASER = compacto([779, 783, 788, 794, 800, 807, 815, 823, 832].map((y, i) => lente(1346 + n4(-2.5, 2.5), y, 3.4 + i * 0.7 + n4(0, 3), 0.7 + i * 0.07)).join(''))
const REFLEJO_ESPERA = compacto([0, 5, 11, 18, 26].map((d, i) => lente(1309 + n4(-3, 3), 776 + d, 5 + i * 1.6 + n4(0, 4), 0.8 + i * 0.12)).join(''))
const escalaL = (k: number) => 0.22 + (0.78 * k) / (NIVELES - 1)
const sueloL = (k: number, u: number, v: number): P => [1330 + 420 * u * escalaL(k), 772 + 50 * v * escalaL(k)]
const ANILLO = `${lente(0, 0, 60, 6)}${lente(0, 0, 56, 4.6)}`
const DESTELLOS = LAGUNA.chispas as [number, number, number][]
// Polvo del temblor: [x, y, rx, ry, retraso], al pie de los cerros y del observatorio.
const POLVO = [[96, 680, 84, 34, 0.1], [226, 678, 76, 30, 0.3], [352, 664, 112, 52, 0.05], [540, 680, 92, 32, 0.35], [724, 682, 80, 30, 0.2], [1130, 676, 120, 36, 0.15], [1330, 672, 150, 42, 0], [1500, 678, 120, 34, 0.25]] as const
const FARO = OBSERVATORIO.faro.join(' ')

const { r: r5, n: n5 } = azar(97)
// Paja brava: hojas finas que se abren desde la base; las de atrás más oscuras.
const mata = (hojas: number, alto: number, abre: number) =>
  compacto(Array.from({ length: hojas }, (_, i) => {
    const u = hojas > 1 ? (i / (hojas - 1)) * 2 - 1 : 0
    const [x0, h] = [u * abre * 0.22 + n5(-0.5, 0.5), alto * (1 - 0.42 * u * u) * n5(0.72, 1.08)]
    const [xt, cx] = [x0 + u * abre + n5(-1.6, 1.6), x0 + u * abre * 0.25]
    return `M${f1(x0 - 0.7)} 0Q${f1(cx - 0.5)} ${f1(-h * 0.6)} ${f1(xt)} ${f1(-h)}Q${f1(cx + 0.7)} ${f1(-h * 0.55)} ${f1(x0 + 0.7)} 0Z`
  }).join(''))
const MATAS = [mata(13, 21, 12), mata(10, 16, 11), mata(8, 12, 8)].map((d, i) => [d, mata([9, 7, 5][i]!, [15, 12, 9][i]!, [15, 13, 10][i]!)])
const MATAS_EN: [number, number, number, number][] = [
  [424, 762, 0, 0.5], [466, 748, 2, 0.5], [236, 742, 1, 0.45], [150, 752, 0, 0.5], [70, 744, 2, 0.5], [28, 768, 0, 0.7], [112, 790, 1, 0.75], [196, 806, 2, 0.8], [18, 826, 0, 0.95],
  [378, 846, 0, 0.95], [394, 884, 1, 1.15], [452, 902, 0, 1.25], [348, 868, 2, 1], [640, 806, 1, 0.7], [742, 846, 0, 0.9], [842, 792, 2, 0.6], [900, 884, 0, 1.1], [1012, 862, 1, 0.9], [1120, 892, 0, 1.15],
  [1196, 872, 2, 0.95], [1312, 902, 1, 1.15], [1556, 926, 0, 1.2], [1588, 884, 1, 1.1], [1240, 932, 0, 1.4], [1400, 948, 2, 1.4], [372, 958, 0, 1.4], [1050, 962, 0, 1.4], [1130, 717, 2, 0.32], [1040, 719, 1, 0.32], [560, 738, 2, 0.4],
]
const matasHtml = MATAS_EN.map(([x, y, i, e]) => `<use href="#ma${i}" transform="translate(${x} ${y}) scale(${r5() < 0.5 ? -e : e} ${e})"/>`).join('')
const ROCAS_EN: [number, number, 'a' | 'b' | 'c', number][] = [[420, 838, 'a', 0.8], [470, 846, 'c', 0.9], [96, 772, 'b', 0.6], [980, 896, 'c', 1.1], [1150, 868, 'b', 0.8], [1494, 916, 'a', 1], [1440, 920, 'c', 1.2], [700, 782, 'c', 0.6], [586, 770, 'c', 0.5]]
const rocasHtml = ROCAS_EN.map(([x, y, i, e]) => `<use href="#ro${i}" transform="translate(${x} ${y}) scale(${e})"/>`).join('')
const DEF_FRENTE =
  MATAS.map(([a, b], i) => `<g id="ma${i}"><path d="M-9 .6Q3-2.4 17 .4Q6 3-9 .6Z" fill="#150d1c" fill-opacity=".5"/><path d="${b}" fill="#6e4a40"/><path d="${a}" fill="#c0935c"/></g>`).join('') +
  Object.entries(ROCAS).map(([k, o]) => `<g id="ro${k}"><path d="M${-o.w * 0.4} -1Q${o.w * 0.3} ${-o.h * 0.16} ${o.w * 0.86} 1Q${o.w * 0.3} ${o.h * 0.2} ${-o.w * 0.42} 2Z" fill="#150d1c" fill-opacity=".5"/><g transform="scale(.5)"><path d="${o.masa}" fill="#5e3a3e"/><path d="${o.medio}" fill="#352130"/><path d="${o.claro}" fill="#a26a58"/></g></g>`).join('')

// Flamencos andinos (parinas): uno duerme en una pata, otro come y otro vigila.
const CUERPO = '<path d="M-10-18.6C-8-23.6 1-25 6.4-22.4C9.8-20.6 9-16.4 5-15C0-13.4-6.6-14-10-18.6Z" fill="#dd9098"/><path d="M-10-18.6C-6.6-18 0-18.6 4.6-15.2C0-13.4-6.6-14-10-18.6Z" fill="#a8627a"/><path d="M-11.6-17.4L-4.6-18.4L-6.4-15.6Z" fill="#2a1828"/>'
const PATA = 'stroke="#d8b27c" stroke-width="1.1" fill="none"'
const CUELLO = '<path d="M5.4-19.6C11-20.4 13.4-15.6 12-10.4C11-7 10.6-4.6 12.4-2.6" stroke="#eaa9ac" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M11.6-3.4L14-3.2L13.4 0L11.2-.6Z" fill="#2a1828"/>'
const PARINAS: [number, number, number, string][] = [
  [1262, 766, 1, `<path d="M.4 0V-15M3.6 0L2.4-8L3.4-15" ${PATA}/>${CUERPO}<path d="M5.4-19.4C11.4-21 12-26.4 9-29.6C6.8-32.2 7.8-36 11-36" stroke="#eaa9ac" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M10.6-37.4C13-37.8 14.6-36.4 15-34.6C15.2-33.4 14.8-32.4 14-31.8C13.8-33.4 12.6-34.4 10.8-34.6Z" fill="#eaa9ac"/><path d="M14.9-34.9C15.3-33.4 14.8-32.4 14-31.8C13.9-32.8 13.6-33.4 13.1-33.9Z" fill="#2a1828"/>`],
  [1296, 771, -1.05, `<path d="M-1 0V-15M3 0L1.6-8L3-15" ${PATA}/>${CUERPO}`],
  [1236, 772, 1.05, `<path d="M.6 0V-15" ${PATA}/>${CUERPO}<path d="M6-19.4C11-21.4 9.6-27 4.4-26.4C1-26-1.4-24-3.4-21.6" stroke="#eaa9ac" stroke-width="2.3" fill="none" stroke-linecap="round"/>`],
]
const DEF_PARINAS = PARINAS.map(([, , , d], i) => `<g id="pa${i}">${d}</g>`).join('')
const parinas = (salto: ((k: number) => string) | null, fase: ReturnType<typeof relojFase>) =>
  PARINAS.map(([x, y, e], i) => {
    const cuello = i === 1 ? `<g class="pk" style="transform-origin:5.4px -19.6px;${fase(13, 1.6)}">${CUELLO}</g>` : ''
    const ave = (alto: number) => `<g transform="scale(${e} ${alto})"><use href="#pa${i}"/>${cuello}</g>`
    const cuerpo = ave(Math.abs(e))
    return `<g transform="translate(${x} ${y})"><g opacity=".32">${ave(-Math.abs(e) * 0.6)}</g><path d="${lente(0, 0, 9, 1)}" fill="#e9d7ea" fill-opacity=".5"/>${salto ? `<g class="fh ${salto(0.18 + i * 0.07)}">${cuerpo}</g>` : cuerpo}</g>`
  }).join('')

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
const OXIDO = compacto([
  ...PERNOS.map(([x, y]) => mancha([x + n2(-1.5, 1.5), y + n2(0.5, 2)], n2(-0.6, 0.6), n2(4.5, 8), n2(3, 5), 10, 0.45, r2)),
  ...[n2(10, 40), n2(92, 128), n2(200, 240)].map(x => mancha([x, n2(96, 99)], n2(-0.08, 0.08), n2(7, 17), n2(2.5, 4.5), 12, 0.4, r2)),
  mancha([2, n2(54, 74)], 1.55, n2(7, 12), n2(2, 3), 10, 0.4, r2),
  mancha([n2(150, 200), 2.5], n2(-0.1, 0.1), n2(6, 11), n2(1.6, 2.4), 10, 0.4, r2),
].join(''))
const CHORREOS = PERNOS.map(([x, y]) => chorreo(x + n2(-1, 1), y + 3, y < 50 ? n2(6, 16) : n2(3, 6))).join('')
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
// Cara del montículo que mira a la luna.
const MONTICULO_LUZ = `M${MONTICULO_PTS.filter(p => p[0] <= 260).map(([x, y]) => `${x} ${f1(y)}`).join('L')}${[...MONTICULO_PTS].filter(p => p[0] <= 260).reverse().map(([x, y], i) => `L${x} ${f1(y + 2 + 2.6 * (0.5 + 0.5 * Math.sin(i * 0.9)) + (yMonticulo(x + 8) > yMonticulo(x) ? 0 : 3.4))}`).join('')}Z`

const visibleMW = (l: number) => 1 - 0.8 * l ** 1.3
const TONOS_MW = [['#7466b0', 0.34], ['#9c78b8', 0.2], ['#dc8fae', 0.22], ['#ff9f86', 0.26], ['#ffbd98', 0.42]] as const
// Nebulosas rosadas del plano y las dos Nubes de Magallanes, que solo se ven desde el sur.
const NEBULOSAS = [[1238, 262, 7], [1196, 238, 4.5], [1408, 352, 5], [980, 196, 5], [716, 118, 6], [1322, 318, 4]] as const
const GALAXIA =
  `<path d="${MW.niveles[0]}" fill="${TONOS_MW[0][0]}" fill-opacity="${TONOS_MW[0][1]}" filter="url(#fb)"/><g filter="url(#fc)">${MW.niveles.map((d, i) => (i ? `<path d="${d}" fill="${TONOS_MW[i]![0]}" fill-opacity="${TONOS_MW[i]![1]}"/>` : '')).join('')}<g fill="#f0789c" fill-opacity=".5">${NEBULOSAS.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}"/>`).join('')}</g><g fill="#c3bfe6"><path d="M334 236Q340 222 356 221Q372 224 373 236Q366 249 351 250Q337 248 334 236Z" fill-opacity=".2"/><path d="M341 240L366 228L368 233L344 245Z" fill-opacity=".34"/><path d="M293 170Q296 160 306 161Q313 167 309 176Q299 181 293 170Z" fill-opacity=".22"/></g></g>` +
  `<g class="pt" stroke="#fff"><path d="${MW.polvillo}" stroke-width="1.15" stroke-opacity=".6"/><path d="${MW.gruesas}" stroke-width="1.6" stroke-opacity=".8"/></g>`
const { n: n6 } = azar(419)
const cielo = (k: number, alto: number) => puntos(Array.from({ length: k }, (): P => [n6(0, 1600), alto * n6(0, 1) ** 1.2]))
const [TENUES, FRIAS, CALIDAS] = [cielo(150, 660), cielo(38, 560), cielo(22, 540)]
// Cruz del Sur con sus punteros: ahí apunta el telescopio de Clawd.
const CRUZ: [number, number, number, string][] = [[108, 194, 2.6, '#ffd2ae'], [88, 264, 3, '#dbe5ff'], [72, 222, 2.7, '#dbe5ff'], [120, 234, 2.2, '#dbe5ff'], [104, 246, 1.5, '#ffd9b8'], [20, 236, 3, '#ffe6c4'], [30, 206, 2.6, '#dbe5ff']]
const VIVAS: [number, number, number, string][] = [...CRUZ, [452, 236, 2.4, '#dbe5ff'], [716, 372, 2.2, '#ffd2ae'], [1012, 402, 2.4, '#dbe5ff'], [1168, 452, 2.1, '#ffe6c4'], [1212, 82, 2.6, '#dbe5ff'], [1548, 118, 2.4, '#ffd2ae'], [880, 60, 2.2, '#ffffff']]
const ESTRELLAS =
  `<g class="pt"><path d="${TENUES}" stroke="#c9cfee" stroke-opacity=".5" stroke-width=".9"/><path d="${FRIAS}" stroke="#cfdcff" stroke-opacity=".8" stroke-width="1.3"/><path d="${CALIDAS}" stroke="#ffd9b8" stroke-opacity=".8" stroke-width="1.3"/>${VIVAS.map(([x, y, w, c]) => `<path d="M${x} ${y}h0" stroke="${c}" stroke-width="${w}"/>`).join('')}</g>${VIVAS.filter(v => v[2] > 2.3).map(([x, y, w]) => `<circle cx="${x}" cy="${y}" r="${f1(w * 3.4)}" fill="url(#hst)"/>`).join('')}`
// La luna sale por detrás del volcán a medida que se gasta el límite; su luz es la que enciende las laderas.
const lugarLuna = (l: number): P => [f1(178 + 100 * l), f1(626 - 408 * l ** 0.75)]
const brilloLuna = (l: number) => +(0.5 + 0.5 * l).toFixed(3)
const LUNA_HTML = (l: number) => `<g class="xlu" style="transform:translate(${lugarLuna(l).join('px,')}px)"><circle r="430" fill="url(#hlu)"/><circle r="120" fill="url(#hlu)"/><g>${discoLunar(29, '#7d6a70')}</g></g>`
type Capa = { silueta: string; sombra: string[]; luz: string[]; nieve?: string; estratos?: string }
const capa = (id: string, o: Capa, base: string, tonos: string[], l: number, extra = '') =>
  `<use href="#${id}" fill="${base}"/><g clip-path="url(#c${id})">${o.sombra[1] ? `<path d="${o.sombra[1]}" fill="${tonos[1]}"/>` : ''}<path d="${o.sombra[0]}" fill="${tonos[0]}"/><g class="xb" opacity="${brilloLuna(l)}">${id === 'lom' ? `<use href="#lul" fill="${tonos[2]}"/>` : `<path d="${o.luz[0]}" fill="${tonos[2]}"/>`}${o.luz[1] ? `<path d="${o.luz[1]}" fill="${tonos[3]}"/>` : ''}${o.nieve ? `<path d="${o.nieve}" fill="url(#nie)"/>` : ''}</g>${extra}</g>`
const siluetas = ([['vol', VOLCAN], ['lej', LEJANOS], ['lom', CERRO], ['sal', SAL]] as const).map(([id, o]) => `<path id="${id}" d="${o.silueta}"/><clipPath id="c${id}"><use href="#${id}"/></clipPath>`).join('')

// ---------- Clawd: ajusta el telescopio en el salar ----------

const U = 3.2
const UA = 2.3
const CASA: P = [382, 793]
const OCULAR: P = [363, 792]
const ATRAS: P = [374, 794]
const D_TAREA = 15
const TAREA = recorrido('kt', [[0, ...CASA, -1], [0.05, ...CASA, -1], [0.12, ...OCULAR, -1], [0.3, ...OCULAR, -1], [0.34, ...ATRAS, -1], [0.36, ...ATRAS, 1], [0.42, ...ATRAS, -1], [0.46, ...OCULAR, -1], [0.7, ...OCULAR, -1], [0.78, ...CASA, -1], [0.84, ...CASA, 1], [0.9, ...CASA, -1], [1, ...CASA, -1]], D_TAREA)
const PIVOTE: P = [326, 757]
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
  `.pv{opacity:0;animation:pv 2.4s ease-out 1 both}@keyframes pv{0%{opacity:0;transform:translateY(8px)}22%{opacity:1}100%{opacity:0;transform:translateY(-20px)}}` +
  `.an{opacity:0;animation:an 1.6s ease-out 1 both}@keyframes an{0%{opacity:0;transform:scale(.2)}15%{opacity:1}100%{opacity:0;transform:scale(2.3)}}` +
  `.fh{animation:fh .9s ease-out 1 both}@keyframes fh{0%,46%,100%{transform:none}18%{transform:translateY(-7px)}64%{transform:translateY(-3px)}}` +
  `.ap{opacity:0;animation:ap 2.6s linear 1 both}@keyframes ap{0%,5%{opacity:0}8%{opacity:1}13%{opacity:.2}17%,62%{opacity:1}66%{opacity:.3}70%{opacity:1}76%,100%{opacity:0}}` +
  `.lq{animation:lq 2.6s linear 1 both}@keyframes lq{0%,5%{opacity:1}8%{opacity:.1}13%{opacity:.7}17%,66%{opacity:0}76%,100%{opacity:1}}` +
  `.cq{opacity:0;animation:cq 2.9s linear 1 both}@keyframes cq{0%{opacity:0}10%,62%{opacity:1}100%{opacity:0}}` +
  `.dq{opacity:0;animation:dq .8s ease-in-out 1 both}@keyframes dq{0%,100%{opacity:0}45%{opacity:1}}` +
  `.va1{opacity:0;animation:va1 2.2s ease-out 1 both}@keyframes va1{0%{opacity:0;transform:translateY(10px)scale(.5,.4)}25%{opacity:1}100%{opacity:0;transform:translate(26px,-120px)scale(1.5,1.7)}}` +
  `.ab{opacity:0;animation:ab 2.9s ease-in-out 1 both}@keyframes ab{0%{opacity:0}14%,84%{opacity:1}100%{opacity:0}}` +
  `.cf{opacity:0;transform-origin:${MX}px 520px;animation:cf 2.6s ease-out 1 both}@keyframes cf{0%{opacity:0;transform:scaleY(.1)}24%{opacity:1;transform:scaleY(1)}66%{opacity:1;transform:scaleY(1)}100%{opacity:0;transform:scaleY(1.06)}}` +
  `.on{opacity:0;animation:on 1.2s ease-out 1 both}@keyframes on{0%{opacity:0;transform:scale(.3)}18%{opacity:1}100%{opacity:0;transform:scale(2.6)}}`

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
  const l = unidad(s.limite, 0)
  const lA = unidad(antesL, 0)
  const mueveL = l !== lA

  const titilan = TITILAN.map(g => `<g class="tw" style="${fase(g.dur, K_NOCHE, g.d0)}"><path d="${g.d}" stroke-width="${g.w}"/></g>`).join('')

  const vMW = visibleMW(l)
  if (mueveL) reglas.push(pasoL('xlu', `transform:translate(${lugarLuna(lA).join('px,')}px)`), pasoL('xb', `opacity:${brilloLuna(lA)}`), pasoL('xv', `opacity:${visibleMW(lA).toFixed(4)}`))

  const nivel = (v: number) => Math.round(v * (NIVELES - 1))
  const [nL, nA] = [nivel(c), nivel(cA)]
  const brillos = (k: number) => {
    const e = escalaL(k)
    return BRILLOS.map(
      g =>
        `<g class="br" style="--dx:${f1(g.dx * e)}px;${fase(g.dur, K_NOCHE, g.d0)}"><path d="${compacto(g.items
          .map(b => {
            const [x, y] = sueloL(k, b.u, b.v)
            return lente(x, y, b.w * e * ((y - 700) / 60), b.h)
          })
          .join(''))}" fill-opacity="${g.op}"/></g>`,
    ).join('')
  }
  // La laguna crece y baja por escalones: cada nivel se funde sobre el anterior.
  const saltos = Math.min(3, Math.abs(nL - nA))
  const escalon = Array.from({ length: saltos + 1 }, (_, i) => (saltos ? Math.round(nA + ((nL - nA) * i) / saltos) : nL))
  const tL = transcurrido(s.contextoMs, ahoraMs)
  const corte = (i: number) => +(tiempoDe(Math.min(1, Math.max(0, i / saltos))) * 100).toFixed(1)
  const tramo = (clase: string, cuadros: string) => reglas.push(`.${clase}{animation:${clase} ${TRANS_MS}ms linear -${Math.round(tL)}ms 1 both}@keyframes ${clase}{${cuadros}}`)
  const orilla = (k: number, halo = true) => `${halo ? `<path d="${LAGUNA.halo[k]}" fill="#c9a9b0" fill-opacity=".2"/>` : ''}<path d="${LAGUNA.costra[k]}" fill="#ecdcd8" fill-opacity=".5"/><path d="${LAGUNA.barro[k]}" fill="#3a2438" fill-opacity=".72"/>`
  const espejo = (k: number, extra = '') => `<g clip-path="url(#lg${k})"><use href="#refl"/><use class="xv" href="#rmw" opacity="${vMW.toFixed(4)}"/>${extra}</g>`
  const orillas = escalon
    .map((k, i) => {
      if (!saltos) return orilla(k)
      const [entra, sale] = [i ? `${corte(i - 1)}%{opacity:0}` : '', i < saltos ? `${corte(i + 1)}%,100%{opacity:0}` : '100%{opacity:1}']
      tramo(`wo${i}`, `0%{opacity:${i ? 0 : 1}}${entra}${corte(i)}%{opacity:1}${sale}`)
      return `<g class="wo${i}" opacity="${+(i === saltos)}">${orilla(k, i % saltos === 0)}</g>`
    })
    .join('')
  const enElAgua =
    (enTarea(s) ? `<path d="${REFLEJO_LASER}" fill="#ffcf7a" fill-opacity=".55"/>` : '') +
    (s.espera ? `<path class="lea" style="animation-delay:-${((ahoraMs / 1000) % 3.2).toFixed(2)}s" d="${REFLEJO_ESPERA}" fill="#ffb454" fill-opacity=".8"/>` : '')
  const capasAgua = escalon.map((k, i) => {
    const html = espejo(k, i === saltos ? enElAgua + brillos(k) : '')
    if (!saltos || (nL > nA ? i === 0 : i === saltos)) return html
    if (nL > nA) tramo(`wa${i}`, `0%,${corte(i - 1)}%{opacity:0}${corte(i)}%,100%{opacity:1}`)
    else tramo(`wa${i}`, `0%,${corte(i)}%{opacity:1}${corte(i + 1)}%,100%{opacity:0}`)
    return `<g class="wa${i}" opacity="${+(nL > nA)}">${html}</g>`
  })
  const agua = (nL > nA ? capasAgua : capasAgua.reverse()).join('')

  // Compactación: el agua se evapora y deja la sal a la vista, que brilla y se apaga.
  const compacta = ev === 'compacta'
  const nB = Math.min(NIVELES - 1, Math.max(nA, nL + 5))
  const costra = compacta
    ? `<g class="cq ${compas.en('cq')}"><path d="${LAGUNA.agua[nB]}" fill="#f2e0da" fill-opacity=".62"/><g clip-path="url(#lg${nB})" fill="none" stroke="#fff6ee" stroke-opacity=".5" stroke-width="1.1"><path d="${LAGUNA.grietas}"/></g>` +
      [0, 1, 2, 3].map(g => `<path class="dq ${compas.en('dq', 1 + g * 0.35)}" d="${DESTELLOS.filter(([, , k], i) => k > nL && k <= nB && i % 4 === g).slice(0, 7).map(([x, y]) => `M${x} ${y - 6}q.7 5.3 6 6-5.3.7-6 6-.7-5.3-6-6 5.3-.7 6-6z`).join('')}" fill="#fff"/>`).join('') +
      `</g>`
    : ''
  const vapor = compacta
    ? [[1140, 0.15], [1290, 0.4], [1440, 0], [1540, 0.6]].map(([x, d]) => `<g transform="translate(${x} 776)"><ellipse class="va1 ${compas.en('va1', d)}" rx="96" ry="34" fill="url(#vap)"/></g>`).join('')
    : ''
  const recortesL = [...new Set([...escalon, ...(compacta ? [nB] : [])])].map(k => `<clipPath id="lg${k}"><path d="${LAGUNA.agua[k]}"/></clipPath>`).join('')

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xl', `opacity:${w0.toFixed(3)}`))
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xl" opacity="${w1}">${html}</g>` : html)
  const temblor = ev === 'rayo'
  const envio = ev === 'envio'
  const rayoLaser = `<g transform="rotate(-3 ${MX} 518)"><g class="lz" style="transform-origin:${MX}px 518px;${fase(16, K_NOCHE, 0, 2)}"><path d="M${MX - 4} 518L${MX + 4} 518L${MX + 13} 70L${MX - 13} 70Z" fill="url(#haz)" fill-opacity=".45" filter="url(#fz)"/><path d="M${MX - 0.9} 518L${MX + 0.9} 518L${MX + 1.6} 70L${MX - 1.6} 70Z" fill="url(#haz)"/><g class="lp" style="${fase(3, 1, 0, 2)}"><circle cx="${MX}" cy="70" r="9" fill="url(#gs)"/></g><circle cx="${MX}" cy="70" r="1.3" fill="#fff1c0"/></g></g><circle cx="${MX}" cy="520" r="16" fill="url(#gs)" fill-opacity=".45"/>`
  const apagado = !s.trabajando && Math.abs(s.trabajoMs - s.esperaMs) < 50
  const laser = extras && !apagado ? conFundido(temblor ? `<g class="lq ${compas.en('lq')}">${rayoLaser}</g>` : rayoLaser) : ''
  const cupula =
    s.trabajando && !hayTrabajo
      ? OBSERVATORIO.abierta
      : OBSERVATORIO.cerrada + (extras ? conFundido(OBSERVATORIO.abierta) : envio ? `<g class="ab ${compas.en('ab')}">${OBSERVATORIO.abierta}</g>` : '')

  const ret = `style="animation-delay:${retraso()}"`
  const satelites = SATELITES.map(
    o => `<g transform="translate(${o.de[0]} ${o.de[1]})"><g class="st" style="--dx:${o.a[0]! - o.de[0]!}px;--dy:${o.a[1]! - o.de[1]!}px;${fase(o.dur, K_NOCHE, o.d0)}"><circle r="1.05" fill="#ece6ee"/></g></g>`,
  ).join('')
  const satelite = ev === 'fugaz' ? `<g transform="translate(52 196)"><g class="sa" ${ret}><g class="sf" ${ret}><circle r="14" fill="url(#hs)"/></g><circle r="1.4" fill="#f4f1ff"/></g></g>` : ''
  const L_BOLIDO = 392
  const bolido =
    ev === 'cometa'
      ? `<g transform="translate(1500 150) rotate(${((Math.atan2(270, -285) * 180) / Math.PI).toFixed(1)})"><path class="bt" ${ret} d="M0 0C120-1.4 270-3 ${L_BOLIDO} 0C270 3 120 1.4 0 0Z" fill="url(#tren)"/><g class="bx" ${ret}><g class="bs" ${ret}><path d="M0-3.4C-40-3-90-1.6-170 0C-90 1.6-40 3 0 3.4Z" fill="url(#cola)"/><circle r="26" fill="url(#cab)"/><circle r="3.2" fill="#fbfff6"/></g></g>${[[60, -14], [84, 10], [46, 22]].map(([dx, dy], i) => `<g transform="translate(${L_BOLIDO} 0)"><circle class="bf" r="${1.6 - i * 0.3}" fill="#e6ffd8" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${retraso()}"/></g>`).join('')}</g>`
      : ''
  const destello = ev === 'cometa' ? `<rect class="bg" ${ret} width="1600" height="1000" fill="#cfeedd" fill-opacity=".07"/>` : ''
  // Tests: la baliza de la sala de control destella en verde si pasan o parpadea en rojo si fallan.
  const colorBaliza = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  const baliza = colorBaliza
    ? `<g transform="translate(${FARO})"><g class="${ev === 'aprueba' ? 'bza' : 'bzr'}" ${ret}><circle r="44" fill="url(#bzg)"/><circle r="8" fill="url(#bzg)"/><circle r="1.5" fill="${colorBaliza}"/><circle r=".7" fill="#fffbe8"/></g></g>`
    : ''
  if (ev === 'aprueba') reglas.push('.bza{opacity:0;animation:bza 2.4s ease-in-out 1 both}@keyframes bza{0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}}')
  if (ev === 'reprueba') reglas.push('.bzr{opacity:0;animation:bzr 2.6s linear 1 both}@keyframes bzr{0%,100%{opacity:0}4%,14%{opacity:1}18%{opacity:.1}26%,36%{opacity:1}40%{opacity:.1}48%,58%{opacity:1}62%{opacity:.1}70%,78%{opacity:.75}96%{opacity:0}}')
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${FARO})`, 128, `<circle r="34" fill="url(#leg)"/><ellipse cy="21" rx="84" ry="13" fill="url(#leg)"/><circle r="2.2" fill="#fff0cc"/>`)
  const faro = `<path class="tw" style="stroke:#ff6a52;${fase(3.4, 1.5)}" d="M${FARO}h0" stroke-width="2.2"/>`

  // Error: un temblor levanta polvo en los cerros, corta la luz del observatorio y ondula la laguna.
  const apagon = temblor ? `<path class="ap ${compas.en('ap')}" d="${OBSERVATORIO.ventanas}" fill="#2a2036"/>` : ''
  const polvo = temblor
    ? POLVO.map(([x, y, rx, ry, d]) => `<g transform="translate(${x} ${y})"><ellipse class="pv ${compas.en('pv', d)}" rx="${rx}" ry="${ry}" fill="url(#pol)"/></g>`).join('')
    : ''
  const aves = parinas(temblor ? k => compas.en('fh', k) : null, fase)
  const ondas = temblor
    ? `<g clip-path="url(#lg${nL})">${[0, 0.35, 0.7].map(d => `<g transform="translate(1262 767) scale(${f1(0.5 + 0.8 * escalaL(nL))})"><path class="an ${compas.en('an', 0.25 + d)}" d="${ANILLO}" fill="#f6d6cc" fill-opacity=".5" fill-rule="evenodd"/></g>`).join('')}</g>`
    : ''

  // Push o PR: la cúpula se abre, sube un haz y la antena transmite.
  const haz = envio
    ? `<g class="cf ${compas.en('cf', 0.2)}"><path d="M${MX - 6} 516L${MX + 7} 516L${MX + 46} 214Q${MX} 196 ${MX - 46} 214Z" fill="url(#hzc)" filter="url(#fcu)"/><path d="M${MX - 3} 516L${MX + 4} 516L${MX + 15} 262Q${MX} 254 ${MX - 15} 262Z" fill="url(#hzc)" filter="url(#fz)"/></g>`
    : ''
  const senal = envio
    ? `<g transform="translate(${OBSERVATORIO.foco.join(' ')}) rotate(45)" fill="none" stroke="#a9e6ff" stroke-linecap="round">${[0.25, 0.7, 1.15, 1.6].map(d => `<path class="on ${compas.en('on', d)}" d="M-13-20Q0-29 13-20" stroke-width="1.7"/>`).join('')}</g>`
    : ''
  const defsEv = compacta
    ? '<radialGradient id="vap"><stop offset="0" stop-color="#efe2ee" stop-opacity=".5"/><stop offset=".5" stop-color="#d8c8e2" stop-opacity=".2"/><stop offset="1" stop-color="#d8c8e2" stop-opacity="0"/></radialGradient>'
    : envio
      ? `<linearGradient id="hzc" x1="0" y1="516" x2="0" y2="206" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".62"/><stop offset=".35" stop-color="#ffc888" stop-opacity=".26"/><stop offset="1" stop-color="#ffc888" stop-opacity="0"/></linearGradient><filter id="fcu" x="-.5" y="-.1" width="2" height="1.2"><feGaussianBlur stdDeviation="7"/></filter>`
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
  const perno = ([x, y]: P) => `<circle cx="${x}" cy="${y}" r="2.7" fill="#1f2b2b"/><circle cx="${x - 0.5}" cy="${y - 0.5}" r="2" fill="#9a919c"/><circle cx="${x - 1}" cy="${y - 1}" r=".8" fill="#e6dce0"/>`
  const postes = POSTES.map(x => `<path d="M${x - 4.5} 16H${x + 4.5}V190H${x - 4.5}Z" fill="#5a5064"/><path d="M${x - 4.5} 16H${x - 1.6}V190H${x - 4.5}Z" fill="#a598a6"/><path d="M${x + 2} 16H${x + 4.5}V190H${x + 2}Z" fill="#30273c"/><path d="M${x + 0.2} 106v3m0 7v3m0 7v3m0 7v3m0 7v3m0 7v3" stroke="#241b2e" stroke-width="1.5"/><path d="M${x - 4.5} 98H${x + 4.5}V108L${x - 4.5} 103Z" fill="#1a1424" fill-opacity=".6"/>`).join('')
  const placa =
    `<path d="M8 4.4H238L252.4 17V94Q252.4 100.6 245.6 100.6H9Q3.6 100.6 3.4 95Z" fill="#17231f"/><path d="M8 1.6H236L250 14V92Q250 98 244 98H8Q2 98 2 92V7.6Q2 1.6 8 1.6Z" fill="#2c5342"/>` +
    `<g clip-path="url(#pl)"><path d="M0 0H172L64 100H0Z" fill="#346049"/><path d="M0 0H70L18 48 0 66Z" fill="#40705680"/><path d="M196 100L250 46V100Z" fill="#244638"/><path d="${RAYAS}" stroke="#d6dccb" stroke-opacity=".16" stroke-width="1" fill="none"/>` +
    `<path d="M12 8.6H233.4L243.6 17.6V88Q243.6 91.6 240 91.6H12Q8.4 91.6 8.4 88V12.2Q8.4 8.6 12 8.6Z" fill="none" stroke="#efe6d4" stroke-opacity=".82" stroke-width="2.3"/><path d="M15 50H237" stroke="#efe6d4" stroke-opacity=".5" stroke-width="1.4"/>` +
    `<path d="${POLVO_PLACA}" fill="#8a5a52" fill-opacity=".34"/><path d="M-6 100V91Q20 84 46 91T104 92 168 88 214 93 260 85V100Z" fill="#9a675a" fill-opacity=".4"/><path d="${CHORREOS}" fill="#7c3f2c" fill-opacity=".45"/><path d="${OXIDO}" fill="#8a4a33" fill-opacity=".7"/>` +
    `</g><path d="M236 1.6L250 14L239.6 13.4Z" fill="#6f9a82"/>` +
    PERNOS.map(perno).join('') +
    `<g fill="#efe6cf"><path d="M25 23.4C28.6 28 30.4 30.8 30.4 33.6A5.4 5.4 0 0 1 19.6 33.6C19.6 30.8 21.4 28 25 23.4Z"/><path d="M27.6 60.2A6.6 6.6 0 1 0 31 70.8A7.4 7.4 0 0 1 27.6 60.2Z"/></g>` +
    `<text x="40" y="37" class="et">${etq.contexto}</text>${valor(40, s.contexto, s.contextoTxt, 0, fundeC)}<text x="40" y="72" class="et">${etq.limite}</text>${valor(75, s.limite, s.limiteTxt, 1, fundeL)}`
  const roca = (k: string, x: number, y: number, e: number) => `<use href="#ro${k}" transform="translate(${x} ${y}) scale(${e})"/>`
  const pasto = (i: number, x: number, y: number, e: number) => `<use href="#ma${i}" transform="translate(${x} ${y}) scale(${e})"/>`
  const monticulo = `${pasto(0, 40, 170, 0.8)}<path d="${MONTICULO}" fill="url(#mo)"/><path d="${MONTICULO_LUZ}" fill="#a3726c" fill-opacity=".5"/>${roca('b', 88, 172, 0.62)}${roca('c', 48, 174, 0.7)}${roca('a', 216, 178, 0.42)}${pasto(1, 174, 172, 0.85)}${pasto(2, 112, 178, 0.9)}`
  const indicador = `<g class="ind"><g${temblor ? ` class="tm ${compas.en('tm')}"` : ''}><g transform="rotate(-1.1 126 176)">${postes}${placa}</g></g>${monticulo}</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (fiesta ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#06060f"/><stop offset=".34" stop-color="#110f26"/><stop offset=".6" stop-color="#28193a"/><stop offset=".78" stop-color="#4b2a47"/><stop offset=".9" stop-color="#7b414c"/><stop offset="1" stop-color="#a86250"/></linearGradient>
<radialGradient id="hlu"><stop offset="0" stop-color="#f6e2cf" stop-opacity=".34"/><stop offset=".25" stop-color="#d9b9c0" stop-opacity=".16"/><stop offset=".6" stop-color="#b39ac0" stop-opacity=".05"/><stop offset="1" stop-color="#b39ac0" stop-opacity="0"/></radialGradient><radialGradient id="hst"><stop offset="0" stop-color="#e4eaff" stop-opacity=".5"/><stop offset=".4" stop-color="#d5dcff" stop-opacity=".14"/><stop offset="1" stop-color="#d5dcff" stop-opacity="0"/></radialGradient><filter id="fb" filterUnits="userSpaceOnUse" x="-150" y="-150" width="1900" height="900"><feGaussianBlur stdDeviation="16"/></filter><filter id="fc" filterUnits="userSpaceOnUse" x="-150" y="-150" width="1900" height="900"><feGaussianBlur stdDeviation="5"/></filter>${defsLuna('#f6ead8', '#e6d2c4')}
${siluetas}<path id="lul" d="${CERRO.luz[0]}"/><path id="mco" d="${SUELO.sal}"/><clipPath id="cco"><use href="#mco"/></clipPath>${DEF_FRENTE}${DEF_PARINAS}
<linearGradient id="nie" x1="262" y1="0" x2="330" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f4e6e2"/><stop offset="1" stop-color="#a89dc0"/></linearGradient>
<linearGradient id="bv" x1="0" y1="520" x2="0" y2="712" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7a4650" stop-opacity="0"/><stop offset="1" stop-color="#7a4650" stop-opacity=".62"/></linearGradient>
<linearGradient id="bs" x1="0" y1="664" x2="0" y2="708" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6e4856" stop-opacity="0"/><stop offset="1" stop-color="#6e4856"/></linearGradient>
<linearGradient id="sue" x1="0" y1="${HZ}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6e4856"/><stop offset=".14" stop-color="#573b4c"/><stop offset=".45" stop-color="#432f40"/><stop offset="1" stop-color="#2d202f"/></linearGradient>
<linearGradient id="gsa" x1="0" y1="702" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d2b0b4" stop-opacity=".34"/><stop offset=".35" stop-color="#cdaeb8" stop-opacity=".26"/><stop offset="1" stop-color="#b79aae" stop-opacity=".12"/></linearGradient>
<linearGradient id="gvi" x1="0" y1="712" x2="0" y2="960" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8e6464" stop-opacity=".1"/><stop offset=".25" stop-color="#8e6464" stop-opacity=".55"/><stop offset="1" stop-color="#6b4a50" stop-opacity=".6"/></linearGradient>
<linearGradient id="haz" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd27a" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc24a" stop-opacity=".45"/><stop offset="1" stop-color="#ffb43c" stop-opacity="0"/></linearGradient>
<radialGradient id="gs"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".8"/><stop offset="1" stop-color="#ffc24a" stop-opacity="0"/></radialGradient>
<radialGradient id="hs"><stop offset="0" stop-color="#fff6dc" stop-opacity=".95"/><stop offset=".3" stop-color="#fff2d0" stop-opacity=".35"/><stop offset="1" stop-color="#fff2d0" stop-opacity="0"/></radialGradient>
<radialGradient id="cab"><stop offset="0" stop-color="#f4fff0"/><stop offset=".18" stop-color="#b8ffd2" stop-opacity=".85"/><stop offset=".5" stop-color="#5fe6a6" stop-opacity=".25"/><stop offset="1" stop-color="#5fe6a6" stop-opacity="0"/></radialGradient>
<linearGradient id="cola" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#f0fff4" stop-opacity=".95"/><stop offset=".4" stop-color="#9ff2c4" stop-opacity=".55"/><stop offset="1" stop-color="#9ff2c4" stop-opacity="0"/></linearGradient>
<linearGradient id="tren" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb48a" stop-opacity="0"/><stop offset=".5" stop-color="#d9c8a0" stop-opacity=".3"/><stop offset=".84" stop-color="#b8f5d0" stop-opacity=".6"/><stop offset="1" stop-color="#b8f5d0" stop-opacity="0"/></linearGradient>
<linearGradient id="mo" x1="0" y1="157" x2="0" y2="236" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6d4b54"/><stop offset=".3" stop-color="#4b3443"/><stop offset=".6" stop-color="#3a2838"/><stop offset="1" stop-color="#3a2838" stop-opacity="0"/></linearGradient><clipPath id="pl"><rect x="3.2" y="3.2" width="245.6" height="93.6" rx="5"/></clipPath>
<linearGradient id="agua" x1="0" y1="726" x2="0" y2="838" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b8747a"/><stop offset=".22" stop-color="#7d5580"/><stop offset=".55" stop-color="#463f74"/><stop offset="1" stop-color="#22224c"/></linearGradient><radialGradient id="mwr"><stop offset="0" stop-color="#ffe9d8" stop-opacity=".6"/><stop offset=".3" stop-color="#d9cdea" stop-opacity=".34"/><stop offset=".65" stop-color="#b8b4e4" stop-opacity=".1"/><stop offset="1" stop-color="#b8b4e4" stop-opacity="0"/></radialGradient>
<radialGradient id="pol"><stop offset="0" stop-color="#dcb0a0" stop-opacity=".8"/><stop offset=".55" stop-color="#cf9f92" stop-opacity=".36"/><stop offset="1" stop-color="#cf9f92" stop-opacity="0"/></radialGradient>
<filter id="fpo" x="-.1" y="-.2" width="1.2" height="1.4"><feGaussianBlur stdDeviation="2.4 1"/></filter><filter id="fpl" x="-.1" y="-.5" width="1.2" height="2"><feGaussianBlur stdDeviation="2.2 1.2"/></filter>
<g id="refl"><rect x="780" y="700" width="880" height="150" fill="url(#agua)"/><g transform="matrix(1 0 0 -.3 0 936)" filter="url(#fpl)"><use href="#lom" fill="#3b2847" opacity=".78"/><g clip-path="url(#clom)" fill="#7a4c5c" opacity=".5"><use href="#lul"/></g></g><path d="M1326 769V776Q1352 789 1378 776V769ZM1272 771V774Q1281 777 1290 774V771ZM1396 770V774Q1405 777 1414 774V770Z" fill="#b9b1cf" fill-opacity=".5" filter="url(#fpo)"/><path class="pt" d="${ESTRELLAS_L}" stroke="#f4f0ff" stroke-opacity=".7" stroke-width="1.3"/><path d="${ONDAS_L}" fill="#e3cfe6" fill-opacity=".2"/></g><g id="rmw"><ellipse cx="1480" cy="812" rx="290" ry="26" fill="url(#mwr)" transform="rotate(-3 1480 812)"/></g>
<filter id="fz" x="-2" y="-.05" width="5" height="1.1"><feGaussianBlur stdDeviation="3"/></filter>
${recortesL}${defsEv}${colorBaliza ? `<radialGradient id="bzg"><stop offset="0" stop-color="${colorBaliza}" stop-opacity=".8"/><stop offset=".2" stop-color="${colorBaliza}" stop-opacity=".26"/><stop offset=".5" stop-color="${colorBaliza}" stop-opacity=".06"/><stop offset="1" stop-color="${colorBaliza}" stop-opacity="0"/></radialGradient>` : ''}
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
.pk{animation:pk 1s ease-in-out infinite}@keyframes pk{0%,34%,78%,100%{transform:none}42%,60%{transform:rotate(-24deg)}66%{transform:rotate(-17deg)}72%{transform:rotate(-24deg)}}
.st{opacity:0;animation-name:st;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes st{0%{opacity:0;transform:translate(0,0)}3%,20%{opacity:.7}24%,100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.et{font:700 13px ${ET_FONT};letter-spacing:1.6px;fill:#efe6cf}.va{font:800 22px ${ET_FONT};fill:#fbf3dc;text-anchor:end}
${compas.css(CSS_COMPAS + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
${ESTRELLAS}<g class="xv" opacity="${vMW.toFixed(4)}">${GALAXIA}</g>${conVelo(1, titilan)}${LUNA_HTML(l)}${satelites}${satelite}${bolido}
<g>${capa('lej', LEJANOS, '#64404f', ['#533750', '', '#7f4f58'], l)}
${capa('vol', VOLCAN, '#4a2f47', ['#2b1d38', '#3b2741', '#74454d', '#a0635b'], l, `<rect x="-60" y="500" width="1200" height="260" fill="url(#bv)"/>`)}
${capa('sal', SAL, '#6b3231', ['#34182a', '#4f252c', '#96503c', '#be7452'], l, `<path d="${SAL.estratos}" fill="#d99a76" fill-opacity=".6"/><rect x="-60" y="660" width="1300" height="100" fill="url(#bs)"/>`)}
${capa('lom', CERRO, '#4c2c39', ['#2a1829', '#3b2232', '#774440', '#a4614c'], l, `<path d="${CERRO.huella.talud}" fill="#2a1829" fill-opacity=".5"/><path d="${CERRO.huella.via}" fill="#9a6655" fill-opacity=".85"/><rect x="900" y="660" width="800" height="100" fill="url(#bs)"/>`)}${polvo}
${OBSERVATORIO.sombras}${OBSERVATORIO.atras}${OBSERVATORIO.principal}${cupula}${haz}${conVelo(0, laser)}${OBSERVATORIO.delante}${faro}${apagon}${senal}${baliza}${llamada}
<rect x="-20" y="${HZ + 6}" width="1640" height="310" fill="url(#sue)"/>
<path d="${SUELO.luz}" fill="#9c6a66" fill-opacity=".2"/><path d="${SUELO.sombra}" fill="#1a1122" fill-opacity=".28"/><use href="#mco" fill="url(#gsa)"/><path d="${SUELO.sal2}" fill="url(#gsa)"/>
<g clip-path="url(#cco)" fill="none" stroke="#ecd6d6" stroke-linecap="round">${SUELO.costras.map((d, i) => `<path d="${d}" stroke-width="${[1.7, 1.1, 0.7][i]}" stroke-opacity="${[0.2, 0.24, 0.26][i]}"/>`).join('')}</g>
<path d="${SUELO.via}" fill="url(#gvi)"/><path d="${SUELO.rodadas}" fill="#2a1a28" fill-opacity=".34"/>
${orillas}${costra}${agua}${vapor}${ondas}${aves}${rocasHtml}${matasHtml}</g>${clawd}${destello}
${indicador}
</svg>`
}
