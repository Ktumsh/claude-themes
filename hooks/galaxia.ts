import { CHISPAS_K, CLAWD_DEFS, CSS_ESPERA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, retrasoTarea, zetas, type P } from './clawd.ts'
import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, fundidoFijo, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado, type Evento } from './comun.ts'
import { AZULES, BRAZOS, BRILLO, GAS_CH, GAS_GR, HALO, MANTA_LUZ, MANTA_SOMBRA, NUBES, PILAR, PILAR_LUZ, POLVILLO, POLVO } from './galaxia-relieve.ts'

const { n } = azar(83)
const q = (v: number) => +v.toFixed(1)
const xy = (p: P) => `${q(p[0])} ${q(p[1])}`
const trazo = (d: string, extra: string) => (d ? `<path d="${d}" ${extra}/>` : '')
const capas = (l: string[], extra: (i: number) => string) => l.map((d, i) => trazo(d, extra(i))).join('')
const radial = (id: string, paradas: [number, string, number?][], extra = '') =>
  `<radialGradient id="${id}"${extra}>${paradas.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</radialGradient>`
const lineal = (id: string, [x1, y1, x2, y2]: number[], paradas: [number, string, number?][]) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse">${paradas.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`
const difusa = (id: string, sd: number, caja?: number[]) =>
  `<filter id="${id}" color-interpolation-filters="sRGB"${caja ? ` filterUnits="userSpaceOnUse" x="${caja[0]}" y="${caja[1]}" width="${caja[2]}" height="${caja[3]}"` : ''}><feGaussianBlur stdDeviation="${sd}"/></filter>`

// Funde los tonos, los deforma con ruido fractal y modula su brillo con el mismo ruido: la textura del gas no gasta trazos.
const grano = (id: string, frec: string, oct: number, fuerza: number, antes: number, despues: number, luz: number[] | null, [x, y, w, h]: number[], semilla = 3) =>
  `<filter id="${id}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feTurbulence type="fractalNoise" baseFrequency="${frec}" numOctaves="${oct}" seed="${semilla}" result="r"/>${antes ? `<feGaussianBlur in="SourceGraphic" stdDeviation="${antes}" result="s"/>` : ''}<feDisplacementMap in="${antes ? 's' : 'SourceGraphic'}" in2="r" scale="${fuerza}" xChannelSelector="R" yChannelSelector="G"/>` +
  `${despues ? `<feGaussianBlur stdDeviation="${despues}"/>` : ''}${luz ? `<feOffset result="d"/><feColorMatrix in="r" values="0 0 ${luz[0]} 0 ${luz[1]} 0 0 ${luz[2]} 0 ${luz[3]} 0 0 ${luz[4]} 0 ${luz[5]} 0 0 0 0 1"/><feComposite in="d" operator="arithmetic" k1="1"/>` : ''}</filter>`

// ---------- Cielo ----------

function puntos(l: P[]) {
  let [x0, y0] = [0, 0]
  return l
    .sort((a, b) => a[0] - b[0])
    .map(([a, b], i) => {
      const [x, y] = [Math.round(a), Math.round(b)]
      const d = i ? `m${x - x0} ${y - y0}h0` : `M${x} ${y}h0`
      ;[x0, y0] = [x, y]
      return d
    })
    .join('')
}
const nube = (k: number): P[] => Array.from({ length: k }, () => [n(0, 1600), n(0, 900)])
const TENUES = (
  [
    ['#cdd2ff', 0.9, 0.5, 190],
    ['#ffe6cf', 0.9, 0.45, 90],
    ['#f2efff', 1.3, 0.6, 70],
  ] as const
)
  .map(([c, w, o, k]) => `<path d="${puntos(nube(k))}" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}"/>`)
  .join('')
const TITILAN = [5.2, 6.8, 8.1].map(() => `<path d="${puntos(nube(22))}" stroke="#f4f2ff" stroke-width="1.9" stroke-opacity=".85"/>`)
const ESTRELLA = 'M0-15L.7-.7L15 0L.7 .7L0 15L-.7 .7L-15 0L-.7-.7Z'
const BRILLANTES = ([[612, 96, 1, 1], [884, 214, 0.7, 0], [742, 402, 0.6, 0], [1502, 88, 0.95, 1], [1046, 60, 0.6, 0], [560, 560, 0.65, 0], [905, 690, 0.7, 0], [1560, 610, 0.6, 0], [676, 300, 0.5, 0]] as const)
  .map(([x, y, k, p]) => `<g transform="translate(${x} ${y}) scale(${k})"><circle r="9" fill="url(#gl)"/>${p ? `<path d="${ESTRELLA}" fill="#e8e6ff" fill-opacity=".55"/>` : ''}<circle r="1.7" fill="#fff"/></g>`)
  .join('')
const LEJANAS = ([[806, 128, 15, 24, 0.4], [968, 262, 9, -38, 0.55], [640, 446, 8, 12, 0.6], [1452, 178, 10, -30, 0.35], [742, 640, 11, -18, 0.32]] as const)
  .map(([x, y, a, g, f]) => `<circle r="${a}" fill="url(#ge)" transform="translate(${x} ${y}) rotate(${g}) scale(1 ${f})"/>`)
  .join('')

// ---------- Nebulosa ----------

const ASTRO: P = [352, 118]
const TONO_GAS = ['#2c1048', '#43175e', '#611f70', '#80297e', '#a03a8c', '#c2529e', '#e076b6', '#fbaed2']
const TONO_PILAR = ['#2a1038', '#431a4c', '#63285e', '#8a3a6c', '#b45376', '#da7884', '#f4a698', '#ffd8bc']
const GAS = capas(BRILLO, i => `fill="${TONO_GAS[i]}" fill-opacity="${i ? 0.52 : 0.6}"`)
const POLVO_N = capas(PILAR, i => `${i === 1 ? 'id="pi1" ' : ''}fill-opacity="${[0.4, 0.6, 0.95][i]}"`)
const LUZ_N = capas(PILAR_LUZ, i => `fill="${TONO_PILAR[i]}"`)
const HALO_N = capas(HALO, i => `fill-opacity="${[0.1, 0.13, 0.2][i]}"`)
const CUMULO = ([[0, 0, 1.5], [38, 26, 0.75], [-30, 34, 0.7], [64, -20, 0.6], [-52, -14, 0.55], [22, 62, 0.5], [92, 40, 0.55], [-12, -36, 0.5], [50, 88, 0.45], [-84, 22, 0.45], [118, -6, 0.4], [8, 108, 0.4]] as const).map(
  ([dx, dy, k], i) => `<g transform="translate(${ASTRO[0] + dx} ${ASTRO[1] + dy}) scale(${k})"><circle r="${i ? 11 : 20}" fill="url(#gl)"/>${i < 3 ? `<path d="${ESTRELLA}" fill="#fff" fill-opacity=".7"${i ? '' : ' transform="scale(1.7)"'}/>` : ''}<circle r="2.3" fill="#fff"/></g>`,
)

// ---------- Galaxia ----------

const C: P = [1232, 418]
const INCL = -16
const E_DISCO = 0.94
const F_DISCO = 0.55
const RMAX = 412
const PASO_B = 0.25
// Cinta que cubre un brazo y su hueco vecino hasta el radio `fin`; el extremo se afina.
function cinta(a: number, fin: number) {
  const s1 = Math.log(fin / 40) / PASO_B
  const [L, R]: [P[], P[]] = [[], []]
  for (let s = -2.4; ; s += 0.2) {
    const u = Math.min(s, s1)
    const h = 1.6 * Math.max(0, Math.min(1, (s1 - u) / 1.5)) ** 0.7
    const en = (f: number): P => [40 * Math.exp(PASO_B * (u + f)) * Math.cos(u + a), 40 * Math.exp(PASO_B * (u + f)) * Math.sin(u + a)]
    L.push(en(h))
    R.push(en(-h))
    if (s >= s1) break
  }
  return `M${[...L, ...R.reverse()].map(p => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L')}Z`
}
const radioBrazos = (c: number) => 80 + 368 * c ** 0.85
const mascaraBrazos = (id: string, c: number) =>
  `<mask id="${id}" maskUnits="userSpaceOnUse" x="-520" y="-520" width="1040" height="1040"><g fill="#fff" filter="url(#b12)"><circle r="64"/><path d="${cinta(0, radioBrazos(c))}${cinta(Math.PI, radioBrazos(c))}"/></g></mask>`
const DISCO =
  `<g filter="url(#gd)"><g transform="scale(2)"><g fill="url(#ag)"><g id="brz">${capas(BRAZOS, i => `fill-opacity="${[0.13, 0.14, 0.15, 0.18, 0.22, 0.28, 0.4][i]}"`)}</g></g>` +
  `<g fill="#1c0a26">${capas(POLVO, i => `fill-opacity="${[0.26, 0.36, 0.4][i]}"`)}</g></g></g>` +
  `<g fill="none" stroke-linecap="round"><path d="${POLVILLO}" stroke="#e6e0ff" stroke-width="1.5" stroke-opacity=".6"/><path d="${AZULES}" stroke="#cfe0ff" stroke-width="5.5" stroke-opacity=".12"/><path d="${AZULES}" stroke="#eef4ff" stroke-width="2.4" stroke-opacity=".9"/>` +
  `<g filter="url(#bg)"><path d="${GAS_CH}" stroke="#ff5f9c" stroke-width="12" stroke-opacity=".2"/><path d="${GAS_CH}" stroke="#ff7fae" stroke-width="4.4" stroke-opacity=".62"/><path d="${GAS_GR}" stroke="#ff78a8" stroke-width="7.4" stroke-opacity=".55"/></g><path d="${GAS_GR}" stroke="#ffe0e8" stroke-width="2"/></g>`

// ---------- Planeta ----------

const PLANETA = { x: 1060, y: 3380, r: 2610 }
const SOL: P = [1478, 806]
// Solo la franja visible: un círculo entero de este radio crearía capas de 14 pantallas.
const alturaEn = (x: number) => q(PLANETA.y - Math.sqrt(PLANETA.r ** 2 - (x - PLANETA.x) ** 2))
const SUELO = `M-20 1010V${alturaEn(-20)}A${PLANETA.r} ${PLANETA.r} 0 0 1 1620 ${alturaEn(1620)}V1010Z`
const CIELO_BAJO = 'M-20 640H1620V1010H-20Z'
const limbo = (paradas: [number, string, number][], alto: number) =>
  paradas.map(([h, c, a]): [number, string, number] => [+((PLANETA.r + h) / (PLANETA.r + alto)).toFixed(5), c, a])

// ---------- Telescopio espacial ----------

const NAVE: P = [1322, 716]
const GIRO = 22
const [CO, SI] = [Math.cos((GIRO * Math.PI) / 180), Math.sin((GIRO * Math.PI) / 180)]
// De coordenadas del tubo (x del frente a popa, y de arriba abajo) a la escena.
const nave = (x: number, y: number): P => [NAVE[0] + x * CO - y * SI, NAVE[1] + x * SI + y * CO]
const [RF, RP] = [34, 41]
const elip = (rr: number) => q(rr * 0.36)
const anillo = (x: number, rr: number, w: number, color: string, o = 1) => `<path d="M${x}-${rr}A${elip(rr)} ${rr} 0 0 1 ${x} ${rr}h${w}A${elip(rr)} ${rr} 0 0 0 ${x + w}-${rr}Z" fill="${color}"${o < 1 ? ` fill-opacity="${o}"` : ''}/>`
const cuerpo = (x0: number, x1: number, rr: number) => `M${x0}-${rr}H${x1}A${elip(rr)} ${rr} 0 0 1 ${x1} ${rr}H${x0}A${elip(rr)} ${rr} 0 0 0 ${x0}-${rr}Z`

// Ala solar en su propio plano: x a lo ancho, y a lo largo desde el eje del tubo.
function ala(lado: 1 | -1) {
  const w: P = [0.669, -0.743]
  const [ox, oy] = nave(62, 0)
  const celdas = Array.from({ length: 7 }, (_, j) => Array.from({ length: 3 }, (_, i) => `M${-30 + i * 20.6} ${61 + j * 16.6}h18.8v15h-18.8z`).join('')).join('')
  const m = [CO, SI, w[0] * lado, w[1] * lado].map(v => +v.toFixed(3)).join(' ')
  return (
    `<g transform="matrix(${m} ${q(ox)} ${q(oy)})"><path d="M-3 36h6v24h-6z" fill="url(#bm)"/><path d="M-1.4 58H1.4L30 62V59H-30V62z" fill="#8f88ae"/>` +
    `<path d="M-33 59H33V180H-33z" fill="#b9b2d4"/><path d="M-32 60H32V179H-32z" fill="#0d0a24"/><path d="${celdas}" fill="url(#${lado < 0 ? 'cb' : 'ca'})"/><path d="${celdas}" fill="url(#cs)"/>` +
    `<path d="M-32 118h64v1.6h-64zM-.7 60h1.4v119h-1.4z" fill="#a49cc4"/></g>`
  )
}
const TUBO =
  `<path d="${cuerpo(20, 104, RP)}" fill="url(#oro)"/><g clip-path="url(#cpo)"><g fill="#ffe08a">${capas(MANTA_LUZ, i => `fill-opacity="${[0.26, 0.42][i]}"`)}</g><g fill="#5a2412">${capas(MANTA_SOMBRA, i => `fill-opacity="${[0.24, 0.3][i]}"`)}</g><path d="${cuerpo(20, 104, RP)}" fill="url(#oros)"/></g>` +
  anillo(98, RP, 3.4, '#d8d2ee') +
  `<ellipse cx="20" rx="${elip(RP)}" ry="${RP}" fill="url(#cara)"/>` +
  `<path d="${cuerpo(-100, 20, RF)}" fill="url(#pla)"/>` +
  [-62, -24, 4].map(x => anillo(x, RF, 1.3, '#241c44', 0.55) + anillo(x + 1.3, RF, 0.8, '#fff', 0.28)).join('') +
  anillo(-98, RF, 5, 'url(#bor)') +
  `<path d="M-52-9h22v13h-22z" fill="#1d1738" fill-opacity=".34"/><path d="M-51-8h20v11h-20z" fill="#cfc8e8" fill-opacity=".3"/><path d="M-12 8h9v9h-9z" fill="#1d1738" fill-opacity=".34"/>` +
  `<path d="M-90-21H-34M-88-21v4M-62-21v4M-36-21v4M8 14H16" stroke="#ffcf5a" stroke-width="1.7" stroke-linecap="round" fill="none"/>` +
  `<ellipse cx="-100" rx="${elip(RF)}" ry="${RF}" fill="#e6e0fa"/><ellipse cx="-99.6" rx="${elip(RF) - 1.3}" ry="${RF - 2.6}" fill="url(#boca)"/>` +
  `<path d="M-95.5-21A9 25 0 0 1-95.5 21" fill="none" stroke="#7a68b8" stroke-opacity=".5" stroke-width="1"/><ellipse cx="-96.5" cy="3" rx="5.4" ry="15" fill="url(#espejo)"/>`
const TAPA = `<path d="M-103-37l5-1 2 6-6 1z" fill="#6a6288"/><g transform="rotate(-7 -100 -34)"><ellipse cx="-102.6" cy="-69" rx="11.5" ry="32" fill="#d8d0ee"/><ellipse cx="-105" cy="-69" rx="11.5" ry="32" fill="#8c83b0"/><ellipse cx="-105" cy="-69" rx="10" ry="29.6" fill="url(#tapa)"/></g>`

// Brazo robótico con plataforma: hombro en la popa, codo y muñeca bajo los pies de Clawd.
const CASA: P = [1306, 640]
const HOMBRO = nave(40, -38)
const CODO: P = [1366, 650]
const tramo = (a: P, b: P, w0: number, w1: number, id: string) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  return `<g transform="translate(${xy(a)}) rotate(${q((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI)})"><path d="M0-${w0}L${q(l)}-${w1}V${w1}L0 ${w0}Z" fill="url(#${id})"/><path d="M${q(l * 0.2)}-${w0}h5v${2 * w0}h-5z" fill="#d8743c" fill-opacity=".85"/></g>`
}
const junta = ([x, y]: P, k: number) => `<circle cx="${q(x)}" cy="${q(y)}" r="${k}" fill="url(#jun)"/><circle cx="${q(x)}" cy="${q(y)}" r="${q(k * 0.42)}" fill="#3b3458"/>`
const MUNECA: P = [CASA[0], CASA[1] + 11]
const PLATAFORMA = `<g transform="translate(${xy(CASA)})"><path d="M-4 3h8l-1.5 9h-5z" fill="#8a82aa"/><path d="M-26 0H26L23 4.6H-23Z" fill="#6d6590"/><path d="M-27-1.4H27V1.2H-27Z" fill="#e4def6"/></g>${junta(MUNECA, 4.4)}`

const PLATO: P = [1240, 768]
const BASE_PLATO = nave(-50, 32)
const MASTIL = tramo(BASE_PLATO, [PLATO[0] + 7, PLATO[1] - 6], 2.6, 2, 'bz1')
const ANTENA_PLATO = `<path d="M-7-23C8-16 15-6 14 8C10 16 2 18-7 23Z" fill="#6f6792"/><ellipse cx="-7" rx="9" ry="23.4" fill="#f0ecfc"/><ellipse cx="-7.3" rx="7.8" ry="21.8" fill="url(#pq)"/><path d="M-7-20L-26 0M-7 20L-26 0M-1 0L-26 0" stroke="#d9d3ee" stroke-width="1.1"/><circle cx="-26" r="3.4" fill="#d8d0ee"/><circle cx="-26.8" cy="-.8" r="1.4" fill="#fff"/>`

const DEFS_NAVE =
  lineal('pla', [0, -RF, 0, RF], [[0, '#8d84b6'], [0.1, '#e9e4fb'], [0.26, '#b9b1d8'], [0.5, '#6d6494'], [0.74, '#3f3660'], [0.88, '#7c4c6e'], [0.96, '#f3a9a8'], [1, '#a0607a']]) +
  lineal('bor', [0, -RF, 0, RF], [[0, '#bdb4dc'], [0.12, '#fff'], [0.5, '#8a80b2'], [0.8, '#54496f'], [0.96, '#ffc4b4'], [1, '#b0708a']]) +
  lineal('oro', [0, -RP, 0, RP], [[0, '#a9762c'], [0.12, '#ffe39c'], [0.32, '#d99a3e'], [0.6, '#8a4f24'], [0.84, '#6a3428'], [0.95, '#ffb27c'], [1, '#a45a3c']]) +
  lineal('oros', [0, -RP, 0, RP], [[0, '#2a1030', 0.25], [0.14, '#2a1030', 0], [0.45, '#2a1030', 0.12], [0.8, '#2a1030', 0.5], [0.96, '#ff9c80', 0.3], [1, '#2a1030', 0.3]]) +
  lineal('cara', [0, -RP, 0, RP], [[0, '#f2eefe'], [0.3, '#9c93bf'], [0.8, '#564b78'], [1, '#e79aa4']]) +
  lineal('tapa', [0, -100, 0, -36], [[0, '#8d84b4'], [0.5, '#5a5180'], [1, '#2f2750']]) +
  radial('boca', [[0, '#3a2a70'], [0.6, '#1a1138'], [1, '#080512']]) + radial('espejo', [[0, '#f3d6ff', 0.95], [0.4, '#a887e8', 0.6], [1, '#6a4ac0', 0]]) +
  lineal('caj', [0, -15, 0, 15], [[0, '#f4f0ff'], [0.4, '#a9a0ca'], [1, '#7a5674']]) +
  lineal('bm', [-3, 0, 3, 0], [[0, '#eae5fb'], [1, '#5c5380']]) +
  lineal('ca', [-32, 60, 32, 180], [[0, '#5a50c8'], [0.5, '#2f2f8c'], [1, '#3b2a86']]) + lineal('cb', [-32, 60, 32, 180], [[0, '#26265e'], [0.6, '#3a2f7a'], [1, '#8a4a86']]) +
  lineal('cs', [-60, 70, 60, 170], [[0.3, '#e6d2ff', 0], [0.46, '#e6d2ff', 0.34], [0.52, '#e6d2ff', 0.1], [0.62, '#e6d2ff', 0]]) +
  lineal('bz1', [0, -4.5, 0, 4.5], [[0, '#5d5580'], [0.55, '#a59dc4'], [1, '#f4f0ff']]) + lineal('bz2', [0, 4, 0, -4], [[0, '#c98a98'], [0.3, '#7a719c'], [1, '#f6f2ff']]) +
  radial('jun', [[0, '#f8f5ff'], [0.7, '#a199c0'], [1, '#6a6290']], ' cx=".35" cy=".3"') +
  radial('pq', [[0, '#fff'], [0.5, '#cbc4e4'], [1, '#8078a4']], ' cx=".4" cy=".3"') +
  `<clipPath id="cpo"><path d="${cuerpo(20, 104, RP)}"/></clipPath>`

// Traje de caminata espacial: por el visor se ve a Clawd tal como es. La franja toma `color` del grupo, uno por tripulante.
const pierna = (xs: number[], dx: number, y: number, w: number, h: number) => xs.map(x => `M${q(x - dx)} ${y}h${w}v${h}h-${w}z`).join('')
const piernas = (id: string, xs: number[]) => `<g id="${id}"><path d="${pierna(xs, 0, 8, 1.5, 1.3)}" fill="#c3bbdc"/><path d="${pierna(xs, 0.2, 9, 1.9, 1)}" fill="#6a608e"/></g>`
const MANGA = '<path d="M4.4 6.9L1.2 7.7" stroke="#e9e4f8" stroke-width="2.5" stroke-linecap="round"/><path d="M2.5 6.1L3 8.4" stroke="currentColor" stroke-width=".9"/><circle cx=".5" cy="7.9" r="1.25" fill="#857ba6"/><circle cx=".3" cy="7.6" r=".7" fill="#a79ec6"/>'
const CASCO = 'M8.5-4.3C13.4-4.3 16.6-1.7 16.6 1.7S13.4 7 8.5 7S.4 5.1.4 1.7S3.6-4.3 8.5-4.3Z'
const VISOR = 'M8.5-3.1C12.8-3.1 15.5-1 15.5 1.8S12.8 6 8.5 6S1.5 4.6 1.5 1.8S4.2-3.1 8.5-3.1Z'
const TRAJE_DEFS =
  CLAWD_DEFS.match(/<path id="ko"[^>]*\/>/)![0] +
  piernas('k1', [3.7, 5.7, 9.8, 11.8]) +
  `<clipPath id="kcv"><path d="${VISOR}"/></clipPath><g id="km"><rect x="2.4" y="3.6" width="12.2" height="5.2" rx="1.6" fill="#6f6594"/><g transform="matrix(-1 0 0 1 17 0)"><use href="#ki"/></g></g><g id="ki">${MANGA}</g><g id="kb">` +
  `<path d="M5 5.6H12Q13.6 5.8 13.6 7.4V8Q13.6 9 12.4 9H4.6Q3.4 9 3.4 8V7.4Q3.4 5.8 5 5.6Z" fill="url(#ktr)"/><rect x="6.5" y="7.2" width="4" height="1.4" rx=".3" fill="#3a3158"/><path d="M7 7.6h.6v.6h-.6z" fill="#ff6b5a"/><path d="M8 7.6h.6v.6h-.6z" fill="#7dffb0"/><path d="M9 7.5h1.1v.8H9z" fill="#bfe4ff"/>` +
  `<rect x="-.3" y=".5" width="17.6" height="2.6" rx=".9" fill="currentColor"/><path d="${CASCO}" fill="url(#kca)"/><path d="${VISOR}" fill="#1b1340"/>` +
  `<g clip-path="url(#kcv)"><path d="M2 0H15V8H2Z" fill="#d77757"/><path d="${VISOR}" fill="url(#kvi)"/><path d="M1-4H16V-.4Q8.5-2.6 1-.4Z" fill="url(#kor)"/></g>` +
  `<path d="M13.6.2Q14.6 1.6 13.7 3.4" stroke="#fff" stroke-opacity=".5" stroke-width=".6" fill="none" stroke-linecap="round"/><path d="M4.2-2.9Q6-3.8 8-3.8" stroke="#fff" stroke-width=".55" fill="none" stroke-linecap="round"/></g>` +
  lineal('ktr', [0, 5.4, 0, 9], [[0, '#a79dc6'], [0.3, '#f6f2ff'], [0.7, '#cfc7e6'], [1, '#e7a6b0']]) + lineal('kca', [3, -4, 13, 7], [[0, '#fff'], [0.55, '#ddd6f0'], [1, '#b08fb4']]) +
  lineal('kvi', [2, -1, 15, 6], [[0, '#b9a4ff', 0.28], [0.4, '#b9a4ff', 0], [1, '#3a1c70', 0.4]]) + lineal('kor', [2, -1, 15, 0], [[0, '#fff0b8'], [0.35, '#f0b444'], [0.7, '#c9822c'], [1, '#ffdc8a']])
const FRANJAS = ['#5fd8ff', '#ffd25a', '#ff8ac8']

const U = 3.2
const UA = 2.3

const manga = (x: number, y: number) =>
  `<path d="M4.4 6.9L${x} ${y}" stroke="#e9e4f8" stroke-width="2.4" stroke-linecap="round"/><circle cx="${q(4.4 + (x - 4.4) * 0.5)}" cy="${q(6.9 + (y - 6.9) * 0.5)}" r="1.25" fill="currentColor"/><circle cx="${x}" cy="${y}" r="1.3" fill="#857ba6"/><circle cx="${q(x - 0.2)}" cy="${q(y - 0.3)}" r=".7" fill="#a79ec6"/>`
const tripulante = (izquierdo = '<use href="#ki"/>', ojos = 'o') => `<use href="#k1"/><use href="#km"/>${izquierdo}<use href="#kb"/><use href="#k${ojos}" x="-1"/>`

// ---------- Brazo robótico: tres giros encadenados llevan la plataforma, siempre nivelada, de un punto a otro ----------

const rumbo = (a: P, b: P) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
const LARGO_1 = Math.hypot(CODO[0] - HOMBRO[0], CODO[1] - HOMBRO[1])
const LARGO_2 = Math.hypot(MUNECA[0] - CODO[0], MUNECA[1] - CODO[1])
type Giros = [number, number, number]
// Giros del hombro, el codo y la muñeca para dejar los pies de Clawd en `pie`.
function giros([px, py]: P): Giros {
  const m: P = [px, py + 11]
  const d = Math.min(LARGO_1 + LARGO_2 - 0.1, Math.hypot(m[0] - HOMBRO[0], m[1] - HOMBRO[1]))
  const h = Math.acos((LARGO_1 ** 2 + d * d - LARGO_2 ** 2) / (2 * LARGO_1 * d))
  const a = (rumbo(HOMBRO, m) * Math.PI) / 180 + h
  const e: P = [HOMBRO[0] + LARGO_1 * Math.cos(a), HOMBRO[1] + LARGO_1 * Math.sin(a)]
  const giro = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180
  const g1 = giro(rumbo(HOMBRO, e) - rumbo(HOMBRO, CODO))
  const g12 = giro(rumbo(e, m) - rumbo(CODO, MUNECA))
  return [g1, giro(g12 - g1), -g12]
}
const D_TAREA = 18
const PASOS: [number, P][] = [[0, CASA], [0.05, CASA], [0.15, [1289, 645]], [0.42, [1289, 645]], [0.56, [1332, 606]], [0.78, [1332, 606]], [0.93, CASA], [1, CASA]]
const POSES = PASOS.map(([f, p]): [number, Giros] => [f, p === CASA ? [0, 0, 0] : giros(p)])
// La misma curva que ease-in-out de CSS, para saber dónde quedó el brazo si la tarea se corta a medias.
function suave(x: number) {
  let [lo, hi] = [0, 1]
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2
    if (3 * 0.42 * (1 - m) ** 2 * m + 3 * 0.58 * (1 - m) * m * m + m ** 3 < x) lo = m
    else hi = m
  }
  return 3 * (1 - lo) * lo * lo + lo ** 3
}
function posesEn(f: number): Giros {
  const k = Math.max(1, POSES.findIndex(p => p[0] >= f))
  const [[fa, a], [fb, b]] = [POSES[k - 1]!, POSES[k]!]
  const u = suave((f - fa) / (fb - fa))
  return [0, 1, 2].map(i => a[i]! + (b[i]! - a[i]!) * u) as Giros
}
const cent = (v: number) => +v.toFixed(2)
const CSS_BRAZO = [0, 1, 2].map(i => `.ba${i}{animation:ba${i} ${D_TAREA}s ease-in-out infinite}@keyframes ba${i}{${POSES.map(([f, g]) => `${cent(f * 100)}%{transform:rotate(${cent(g[i]!)}deg)}`).join('')}}`).join('')
const EJES = [HOMBRO, CODO, MUNECA].map((p, i) => `.ba${i}{transform-origin:${q(p[0])}px ${q(p[1])}px}`).join('')
// Chispa del soldador, solo mientras repara la bisagra de la tapa.
const CSS_CHISPA = `.kch{animation:kch ${D_TAREA}s linear infinite}@keyframes kch{0%,16%,42%,100%{opacity:0}17%,21%,26%,32%,38%{opacity:1}19%,24%,29%,35%{opacity:.25}}`
const HERRAMIENTA = '<path d="M-4.6 6.6h3.4v1.7h-3.4z" fill="#f0b444"/><path d="M-2.4 8h1.5v1.8h-1.5z" fill="#4b4270"/><path d="M-7.4 7.1h2.9v.7h-2.9z" fill="#e9e4f8"/>'

// ---------- Letrero: dos discos de oro de sonda, atornillados a una viga que sigue bajo el borde ----------

const PH = 172
const PW = 358
const MARCAS = 40
const marcas = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a) }, (_, k) => {
    const g = -Math.PI / 2 + (2 * Math.PI * (a + k + 0.5)) / MARCAS
    return `M${q(38.5 * Math.cos(g))} ${q(38.5 * Math.sin(g))}L${q(43.5 * Math.cos(g))} ${q(43.5 * Math.sin(g))}`
  }).join('')
const SURCOS = [31, 27.4, 24, 20.4, 17].map(rr => `<circle r="${rr}"/>`).join('')
const GRABADO = [0, 1].map(a => `M${Array.from({ length: 11 }, (_, i): P => { const t = (i / 10) * 3.8; const rr = 1.8 * Math.exp(0.44 * t); return [rr * Math.cos(t + a * Math.PI), rr * Math.sin(t + a * Math.PI)] }).map(xy).join('L')}`).join('')
const VIGA = (() => {
  const [y0, y1] = [110, 318]
  const tirantes = [0, 1, 2, 3].map(i => `M129 ${y0 + i * 52}L229 ${y0 + 52 + i * 52}M229 ${y0 + i * 52}L129 ${y0 + 52 + i * 52}`).join('')
  return (
    `<path d="${tirantes}" stroke="#4b4370" stroke-width="5"/><path d="${tirantes}" stroke="#8b82b0" stroke-width="1.6"/>` +
    [0, 1, 2, 3].map(i => `<path d="M129 ${y0 + 26 + i * 52}H229" stroke="#5d5486" stroke-width="5"/><path d="M129 ${y0 + 25 + i * 52}H229" stroke="#a79fc8" stroke-width="1.4"/>`).join('') +
    [123, 223].map(x => `<path d="M${x} ${y0}h12V${y1}h-12z" fill="url(#vg)"/>`).join('')
  )
})()
const DISCO_ORO = `<circle r="47" fill="#0b0719"/><circle r="46.4" fill="none" stroke="#b9b0da" stroke-opacity=".45" stroke-width="1.2"/><path d="${marcas(0, MARCAS)}" stroke="#3a3064" stroke-width="2.6"/><circle r="35" fill="url(#disco)"/><g fill="none" stroke="#6b3a10" stroke-opacity=".42" stroke-width=".9">${SURCOS}</g><circle r="35" fill="url(#brd)"/><circle r="13" fill="#a86a22"/><circle cy="-.6" r="12.2" fill="#f3c766"/>`

function medidor(x: number, i: number, etiqueta: string, v: number | null, m: ReturnType<typeof unionItems>, texto: string | null, tono: string, grabado: string) {
  const luces = (a: number, b: number) => (b > a ? `<path d="${marcas(a, b)}" stroke="${tono}" stroke-width="7" stroke-opacity=".2"/><path d="${marcas(a, b)}" stroke="${tono}" stroke-width="3"/>` : '')
  const cambian = luces(m.desde, m.total)
  return (
    `<g transform="translate(${x} 55)">${i ? '<use href="#dor"/>' : `<g id="dor">${DISCO_ORO}</g>`}${luces(0, m.desde)}${cambian ? `<g class="xm${i}"${m.sale ? ' opacity="0"' : ''}>${cambian}</g>` : ''}${grabado}</g>` +
    `<text x="${x + 56}" y="59" class="val${texto === null ? '' : ` xi${i}`}">${pct(v)}</text>${texto === null ? '' : `<text x="${x + 56}" y="59" class="val xo${i}" opacity="0">${texto}</text>`}<text x="${x + 57}" y="75" class="rot">${etiqueta}</text>`
  )
}
const PLACA = `M10 0H${PW - 10}L${PW} 10V100L${PW - 10} 110H10L0 100V10Z`
const TORNILLOS = ([[9, 11], [PW - 9, 11], [9, 99], [PW - 9, 99]] as P[]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#1d1638"/><circle cx="${x - 0.5}" cy="${y - 0.6}" r="2" fill="#c9c1e2"/>`).join('')

// ---------- Ayudantes: uno orienta la antena, otro suelda una celda y otro cambia un instrumento ----------

// Llegan volando con su mochila y calzan con el reposo de su bucle; así no hay saltos de pose al llegar ni al irse.
const PUESTOS: { sitio: P; desde: P; ciclo: number; ladea: number }[] = [
  { sitio: [1290, 770], desde: [1196, 1070], ciclo: 4, ladea: 12 },
  { sitio: [1514, 691], desde: [1690, 540], ciclo: 3.6, ladea: -16 },
  { sitio: [1480, 787], desde: [1700, 880], ciclo: 4.4, ladea: -16 },
]
const VUELO = 3
const CELDA = `M${q(-30 + 2 * 20.6)} ${q(61 + 2 * 16.6)}h18.8v15h-18.8z`
const RUEDA: P = [1262, 749]
const DESLIZA = 'transform:translate(20px,8px)'
const CSS_FAENA = [
  '.y0r{animation:y0r 4s ease-in-out infinite}@keyframes y0r{45%,55%{transform:rotate(-400deg)}}' +
    '.y0p{animation:y0p 4s ease-in-out infinite}@keyframes y0p{45%,55%{transform:rotate(20deg)}}' +
    '.y0a{transform-origin:4.4px 6.9px;animation:y0a 4s ease-in-out infinite}@keyframes y0a{0%,24%,50%,74%,100%{transform:none}12%,38%,62%,88%{transform:rotate(26deg)}}' +
    '.y0b{transform-origin:8.5px 10px;animation:y0b 4s ease-in-out infinite}@keyframes y0b{12%,38%{transform:translate(-.5px,.5px)rotate(-5deg)}62%,88%{transform:translate(.4px,.3px)rotate(4deg)}24%,50%,74%{transform:none}}',
  '.y1b{animation:y1b 3.6s linear infinite}@keyframes y1b{0%,8%,56%,100%{transform:none}14%,26%,38%,50%{transform:translate(-.5px,.1px)}20%,32%,44%{transform:translate(.1px,-.1px)}}' +
    '.y1s{animation:y1s 3.6s linear infinite}@keyframes y1s{0%,10%,52%,100%{opacity:0}12%,20%,29%,37%,46%{opacity:1}16%,25%,33%,41%{opacity:.35}}' +
    '.y1d{animation:y1d 3.6s linear infinite}@keyframes y1d{0%,56%,100%{opacity:0}8%,50%{opacity:.8}}' +
    '.y1l{animation:y1l 3.6s linear infinite}@keyframes y1l{0%,48%,100%{opacity:0}56%{opacity:1}74%{opacity:.8}}',
  `.y2b{animation:y2b 4.4s ease-in-out infinite}@keyframes y2b{0%,8%,78%,100%{transform:none}32%,54%{${DESLIZA}}}` +
    '.y2l{animation:y2l 4.4s linear infinite}@keyframes y2l{0%,10%,80%,100%{opacity:0}18%,74%{opacity:1}}' +
    '.y2f{animation:y2f 4.4s linear infinite}@keyframes y2f{0%,78%,100%{opacity:0}82%{opacity:.9}}',
]
const PROPULSOR = '<path d="M3.8 9H4.8L6.4 17H.8ZM12.2 9H13.2L16.2 17H10.6Z" fill="url(#kpr)"/>'

interface Turno { hay: boolean; bucle: string; vuela: boolean }
function turnos(s: Estado, ahoraMs: number, reglas: string[]): Turno[] {
  const t = transcurrido(s.ayudantesMs, ahoraMs) / 1000
  const t0 = s.ayudantesMs / 1000
  const sale = s.ayudantes < s.ayudantesAntes
  const [menos, mas] = [Math.min(s.ayudantes, s.ayudantesAntes), Math.max(s.ayudantes, s.ayudantesAntes)]
  const mueven = PUESTOS.map((_, i) => i).filter(i => i >= menos && i < mas)
  const parte = new Map<number, number>()
  let libre = 0
  for (const i of sale ? mueven.reverse() : mueven) {
    const { ciclo } = PUESTOS[i]!
    const falta = ciclo - ((t0 + libre + (sale ? 0 : VUELO)) % ciclo)
    const a = libre + (falta > ciclo - 0.02 ? 0 : falta)
    parte.set(i, a)
    libre = a + 0.6
  }
  // Un solo reloj para todos: cada animación que termina por su cuenta repinta la escena.
  const total = Math.max(0, ...parte.values()) + VUELO + 0.2
  const vivo = mueven.length > 0 && t < total
  if (vivo) reglas.push(`[class^=yz]{animation:${total.toFixed(2)}s linear -${t.toFixed(2)}s both}`)
  return PUESTOS.map(({ sitio, desde, ciclo, ladea }, i) => {
    const a = vivo ? parte.get(i) : undefined
    if (a === undefined) return { hay: i < s.ayudantes, vuela: false, bucle: `animation-delay:-${((ahoraMs / 1000) % ciclo).toFixed(2)}s` }
    const en = (seg: number) => `${cent((seg / total) * 100)}%`
    const va = ([x, y]: P) => `transform:translate(${x}px,${y}px)`
    const [ini, fin] = sale ? [sitio, desde] : [desde, sitio]
    const curva = sale ? 'cubic-bezier(.5,0,.9,.6)' : 'cubic-bezier(.1,.45,.3,1)'
    const una = (c: string, pasos: string) => reglas.push(`.yz${c}${i}{animation-name:yz${c}${i}}@keyframes yz${c}${i}{${pasos}}`)
    una('p', `0%,${en(a)}{${va(ini)};animation-timing-function:${curva}}${en(a + VUELO)},100%{${va(fin)}}`)
    una('w', sale ? `0%,${en(a)}{transform:none}${en(a + 0.7)},100%{transform:rotate(${-ladea}deg)}` : `0%,${en(a + 1)}{transform:rotate(${ladea}deg)}${en(a + VUELO - 0.1)},100%{transform:none}`)
    una('u', sale ? `0%,${en(a)}{opacity:0}${en(a + 0.2)},100%{opacity:1}` : `0%,${en(a + VUELO * 0.5)}{opacity:1}${en(a + VUELO - 0.2)},100%{opacity:0}`)
    if (!sale) return { hay: true, vuela: true, bucle: `animation-delay:${(a + VUELO - t).toFixed(2)}s` }
    const fase = (ahoraMs / 1000) % ciclo
    const vueltas = Math.round((fase + a - t) / ciclo)
    return { hay: true, vuela: true, bucle: t < a && vueltas > 0 ? `animation-delay:-${fase.toFixed(2)}s;animation-iteration-count:${vueltas}` : 'animation:none' }
  })
}

// ---------- Eventos ----------

// Cada final de animación cuesta un repintado: las de un evento comparten inicio y duración, y el escalonado va en los keyframes.
const D_EV = 2.8
const escalon = (clase: string, pasos: [number, string][]) =>
  `.${clase}{animation:${clase} ${D_EV}s linear 1 both}@keyframes ${clase}{${pasos.map(([seg, d], i) => `${i === 0 && seg > 0 ? '0%,' : ''}${q(Math.min(100, (seg / D_EV) * 100))}%${i === pasos.length - 1 && seg < D_EV ? ',100%' : ''}{${d}}`).join('')}}`
const FRENA = 'animation-timing-function:cubic-bezier(.15,.6,.3,1)'
const ECOS = [70, 140, 215, 295, 375]
const PROTO: P = [338, 462]
const RUTA: [number, number, number, number, number][] = [[0, 1398, 712, -86, 1.5], [0.4, 1399, 694, -88, 1.5], [1.05, 1398, 612, -92, 1.5], [1.65, 1379, 534, -112, 1.25], [2.1, 1340, 482, -140, 0.85], [2.45, 1290, 452, -152, 0.3]]
const [LLEGA_X, LLEGA_Y] = [RUTA[5]![1], RUTA[5]![2]]
const saltos = (alto: number): [number, string][] => [[0, 'transform:none'], [0.35, `transform:translateY(-${alto}px)`], [0.7, 'transform:none'], [1.05, `transform:translateY(-${alto}px)`], [1.4, 'transform:none'], [1.75, `transform:translateY(-${q(alto * 0.7)}px)`], [2.1, 'transform:none']]
const CSS_SALTOS = escalon('kxf', saltos(12)) + escalon('yj', saltos(7)) + escalon('kxs', [[0.1, 'opacity:0;transform:scale(.2)'], [0.4, 'opacity:1'], [1.2, 'opacity:0;transform:scale(1.25)']])
const destello = (veces: number[], ancho: number): [number, string][] => [...veces.flatMap((v): [number, string][] => [[v, 'opacity:0'], [v + ancho * 0.3, 'opacity:1'], [v + ancho * 0.7, 'opacity:1'], [v + ancho, 'opacity:0']])]
const CSS_EVENTO: Record<Evento, string> = {
  fugaz: escalon('nf', [[0, 'opacity:0;transform:scale(.1)'], [0.6, 'opacity:1;transform:scale(1)'], [1.3, 'opacity:.85;transform:scale(.94)'], [2.6, 'opacity:0;transform:scale(1.15)']]),
  cometa:
    CSS_SALTOS +
    escalon('s1', [[0, 'opacity:0;transform:scale(.1)'], [0.25, 'opacity:1;transform:scale(.8)'], [2.6, 'opacity:0;transform:scale(1.5)']]) +
    escalon('s2', [[0, 'opacity:0;transform:scale(.2)'], [0.15, 'opacity:1;transform:scale(1)'], [1, 'opacity:.85;transform:scale(.8)'], [2.7, 'opacity:0;transform:scale(.3)']]) +
    escalon('s3', [[0, 'opacity:0;transform:scale(.2)'], [0.2, 'opacity:1;transform:scale(1)'], [2.1, 'opacity:0;transform:scale(1.1)']]) +
    escalon('sh', [[0.25, `opacity:0;transform:scale(.15);${FRENA}`], [0.6, 'opacity:.95'], [2.75, 'opacity:0;transform:scale(1.25)']]) +
    escalon('sr', [[0.05, 'opacity:0'], [0.3, 'opacity:.8'], [1.8, 'opacity:0']]),
  envio:
    CSS_SALTOS +
    escalon('on', RUTA.map(([seg, x, y, g, k], i) => [seg, `opacity:${i === RUTA.length - 1 ? 0 : 1};transform:translate(${x}px,${y}px)rotate(${g}deg)scale(${k})`])) +
    escalon('oe', [[0.35, 'opacity:0;transform:scaleX(.1)'], [0.6, 'opacity:.8;transform:scaleX(.5)'], [1.3, 'opacity:1;transform:none']]) +
    escalon('of', [[2.2, 'opacity:0;transform:scale(.1)'], [2.42, 'opacity:1;transform:scale(1)'], [2.8, 'opacity:0;transform:scale(1.3)']]),
  compacta:
    escalon('tz', [[0, 'transform:none;animation-timing-function:cubic-bezier(.5,0,.8,.5)'], [1.25, 'transform:rotate(-230deg)scale(.24);animation-timing-function:cubic-bezier(.2,.6,.3,1)'], [2.75, 'transform:rotate(-360deg)']]) +
    escalon('cz', [[0.2, 'opacity:0;transform:scale(.6)'], [1.25, 'opacity:1;transform:scale(1.15)'], [1.5, 'opacity:.9;transform:scale(1.4)'], [2.7, 'opacity:0;transform:scale(2.2)']]),
  rayo:
    ECOS.map((_, i) => escalon(`ec${i}`, [[0.1 + i * 0.27, 'opacity:0'], [0.32 + i * 0.27, 'opacity:1'], [0.5 + i * 0.27, 'opacity:.8'], [1.3 + i * 0.27, 'opacity:0']])).join('') +
    escalon('rf', [[0, 'opacity:0;transform:scale(.3)'], [0.2, 'opacity:1;transform:scale(1)'], [0.5, 'opacity:.7'], [0.75, 'opacity:1'], [2.4, 'opacity:0;transform:scale(1.5)']]) +
    escalon('sac', [[1.05, 'transform:none'], [1.15, 'transform:translate(6px,3px)rotate(2.4deg)'], [1.3, 'transform:translate(-5px,2px)rotate(-2deg)'], [1.48, 'transform:translate(4px,-1px)rotate(1.4deg)'], [1.7, 'transform:translate(-2px,1px)rotate(-.8deg)'], [2.1, 'transform:none']]) +
    escalon('kxr', [[1.05, 'transform:none'], [1.25, 'transform:rotate(16deg)'], [1.5, 'transform:rotate(-13deg)'], [1.75, 'transform:rotate(8deg)'], [2, 'transform:rotate(-4deg)'], [2.3, 'transform:none']]) +
    escalon('fk', [[1.05, 'opacity:0'], [1.12, 'opacity:.85'], [1.22, 'opacity:.1'], [1.34, 'opacity:.8'], [1.5, 'opacity:.2'], [1.62, 'opacity:.6'], [2, 'opacity:0']]),
  aprueba: escalon('bz', destello([0.1, 1], 0.9)),
  reprueba: escalon('bz', destello([0, 0.6, 1.2], 0.55)),
}
const SONDA =
  `<g class="oe" opacity="0"><path d="M-8-2.2L-130 0L-8 2.2Z" fill="url(#oi)"/><path d="M-8-6L-96 0L-8 6Z" fill="url(#oi)" fill-opacity=".5"/></g>` +
  `<path d="M-7-11h7v7h-7zM-7 4h7v7h-7z" fill="#4a44b4"/><path d="M-4-11h1v22h-1z" fill="#d8d0ee"/><path d="M-9-4.2H4Q11-3.4 13 0Q11 3.4 4 4.2H-9Z" fill="#efeafc"/><path d="M-9 .8H12.2Q10.5 3.6 4 4.2H-9Z" fill="#9a90ba"/><path d="M-5-4.2h3.4v8.4h-3.4z" fill="#f0b444"/><path d="M-11-2.6h2v5.2h-2z" fill="#4b4270"/><circle cx="7" cy="-1" r="1.5" fill="#5fd8ff"/>`
const filamentos = Array.from({ length: 30 }, (_, k) => {
  const a = (k / 30) * 2 * Math.PI + n(-0.1, 0.1)
  const [r0, r1] = [n(34, 54), n(56, 63)]
  return `M${q(r0 * Math.cos(a))} ${q(r0 * Math.sin(a))}L${q(r1 * Math.cos(a + 0.06))} ${q(r1 * Math.sin(a + 0.06))}`
}).join('')

// La supernova cae en el punto de un brazo ya crecido que en ese momento queda más a la vista.
function lugarSupernova(giro: number, c: number): P {
  const s1 = Math.log(radioBrazos(c) / 40) / PASO_B
  const [cg, sg, i] = [Math.cos(giro), Math.sin(giro), (INCL * Math.PI) / 180]
  let mejor: [number, P] = [1e9, [120, 0]]
  for (const a of [0, Math.PI])
    for (let u = 2.6; u < Math.max(2.8, s1 - 0.9); u += 0.1) {
      const rr = 40 * Math.exp(PASO_B * u)
      const [x, y] = [rr * Math.cos(u + a), rr * Math.sin(u + a)]
      const [X, Y] = [(x * cg - y * sg) * E_DISCO, (x * sg + y * cg) * E_DISCO * F_DISCO]
      const [px, py] = [X * Math.cos(i) - Y * Math.sin(i), X * Math.sin(i) + Y * Math.cos(i)]
      const d = Math.hypot(px - 150, py - 20) + (Math.hypot(px, py) < 90 ? 300 : 0) + (py > 130 ? 200 : 0)
      if (d < mejor[0]) mejor = [d, [x, y]]
    }
  return mejor[1]
}

export function galaxia(s: Estado, ahoraMs: number): string {
  const fase = relojFase(s, ahoraMs)
  const etq = etiquetas(s)
  const ev = eventoVigente(s, ahoraMs)
  const reglas: string[] = []
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const hayC = enCurso(s.contextoMs, ahoraMs)
  const hayL = enCurso(s.limiteMs, ahoraMs)
  const antesC = hayC ? s.contextoAntes : s.contexto
  const antesL = hayL ? s.limiteAntes : s.limite
  if (ev) reglas.push(CSS_EVENTO[ev].replace(/linear 1 both/g, `linear ${retrasoEvento(s, ahoraMs)()} 1 both`))

  // En espera o inactivo la escena baja la luz.
  const velo = (espera: boolean, calma: boolean) => [espera ? 0.2 : calma ? 0.35 : 1, espera ? 0.75 : calma ? 0.6 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xq${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xq${i}" opacity="${veloAhora[i]}">${html}</g>`)

  // ---------- Nebulosa ----------
  const luz = (v: number | null) => (1 - unidad(v, 0)) ** 0.75
  const [E, Ea] = [luz(s.limite), luz(antesL)]
  const mueveE = E !== Ea
  const tenue = (i: number, piso: number, html: string) => {
    const o = (e: number) => (piso + (1 - piso) * e).toFixed(3)
    if (mueveE) reglas.push(pasoL(`xe${i}`, `opacity:${o(Ea)}`))
    return `<g${mueveE ? ` class="xe${i}"` : ''} opacity="${o(E)}">${html}</g>`
  }
  const jv = unionItems(CUMULO.length, E, Ea, mueveE)
  if (jv.total > jv.desde) reglas.push(pasoL('xf', `opacity:${jv.sale ? 1 : 0}`))
  const cumulo = CUMULO.slice(0, jv.desde).join('') + (jv.total > jv.desde ? `<g class="xf"${jv.sale ? ' opacity="0"' : ''}>${CUMULO.slice(jv.desde, jv.total).join('')}</g>` : '')
  const nebulosa = conVelo(
    1,
    tenue(0, 0.08, `<ellipse cx="150" cy="640" rx="460" ry="560" fill="url(#fn)"/><g filter="url(#gg)"><g transform="scale(4)">${GAS}</g></g><g class="lt" style="${fase(9, 1.6, 0, 2)}"><circle cx="${ASTRO[0]}" cy="${ASTRO[1]}" r="210" fill="url(#gl)" fill-opacity=".3"/></g>`) +
      tenue(1, 0.3, `<g filter="url(#gp)"><g transform="scale(2)" fill="#1a0b2a">${POLVO_N}</g></g>`) +
      tenue(2, 0.1, `<g filter="url(#gp)"><g transform="scale(2)" clip-path="url(#cpi)">${LUZ_N}</g></g><g filter="url(#b6)" fill="#e27ad0"><g transform="scale(4)">${HALO_N}</g></g>`) +
      cumulo,
  )

  // ---------- Galaxia ----------
  const [c, cA] = [unidad(s.contexto, 3), unidad(antesC, 3)]
  // Fundido de copias quietas con el brazo cada vez más largo; una sola si no hay cambio.
  const juntos = c < cA && Math.abs(s.contextoMs - s.eventoMs) < 900
  const copias = c === cA || (juntos && ev === null) ? [c] : c - cA > 0.25 ? [cA, (c + cA) / 2, c] : [cA, c]
  // Al compactar, el cambio de largo ocurre en pleno colapso y no vuelve al terminar el evento, que dura menos que la transición.
  const enColapso = ev === 'compacta' && juntos
  if (enColapso) reglas.push('.bzo>*{mix-blend-mode:plus-lighter}', (escalon('bzo0', [[1.05, 'opacity:1'], [1.4, 'opacity:0']]) + escalon('bzo1', [[1.05, 'opacity:0'], [1.4, 'opacity:1']])).replace(/linear 1 both/g, `linear ${retrasoEvento(s, ahoraMs)()} 1 both`))
  else if (copias.length > 1) reglas.push(fundidoFijo('bzo', copias.length - 1, transcurrido(s.contextoMs, ahoraMs)))
  if (copias.length > 1) reglas.push('.bzo{isolation:isolate}')
  const ultimo = copias.length - 1
  const brazos =
    copias.length === 1
      ? `<g mask="url(#mb0)">${DISCO}</g>`
      : `<g class="bzo">${copias.map((_, k) => `<g class="bzo${k}"${k === ultimo ? '' : ' opacity="0"'}><g mask="url(#mb${k})"><use href="#dis"/></g></g>`).join('')}</g>`
  const giro = fase(900, 8)
  const ecos =
    ev === 'rayo'
      ? ECOS.map((_, i) => `<g class="ec${i}" opacity="0"><g mask="url(#mb${ultimo})"><g mask="url(#me${i})"><g filter="url(#bh)" fill="#ff3048"><use href="#brz" transform="scale(2)"/><use href="#brz" transform="scale(2)"/></g></g></g></g>`).join('')
      : ''
  let nova = ''
  if (ev === 'cometa') {
    const ms = s.trabajadoMs + (s.desdeMs === null ? 0 : Math.max(0, s.eventoMs - s.desdeMs))
    const v = (s.eventoMs + 7 * ms) / 1000 / 900
    const [nx, ny] = lugarSupernova(-2 * Math.PI * (((v % 1) + 1) % 1), c)
    // Contrarresta el giro y la perspectiva del disco: el destello se ve de frente.
    nova = `<g transform="translate(${q(nx)} ${q(ny)})"><g class="gc" style="${giro}"><g transform="scale(${cent(1 / E_DISCO)} ${cent(1 / (E_DISCO * F_DISCO))}) rotate(${-INCL})"><g class="s1" opacity="0"><circle r="150" fill="url(#gs)"/></g><g class="sh" opacity="0"><circle r="66" fill="url(#gsh)"/><path d="${filamentos}" stroke="#ffc0dc" stroke-width="1.3" stroke-opacity=".45" stroke-linecap="round"/></g><g class="s3" opacity="0"><path d="${ESTRELLA}" fill="#f2f6ff" transform="scale(6.6)"/><path d="${ESTRELLA}" fill="#dfe8ff" transform="rotate(45)scale(3)"/></g><g class="s2" opacity="0"><circle r="24" fill="url(#gw)"/></g></g></g></g>`
  }
  const disco = `<g class="gi" style="${giro}">${ev === 'compacta' ? `<g class="tz">${brazos}</g>` : brazos}${ecos}${nova}</g>`

  // Chorros del núcleo: el de abajo nace detrás del disco y el de arriba delante.
  const [w0, w1] = [s.trabajoAntes, s.trabajando ? 1 : 0]
  const hayT = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const trabaja = s.trabajando || hayT
  if (hayT) reglas.push(pasada(s.trabajoMs, ahoraMs)('xw', `opacity:${w0.toFixed(3)}`))
  const chorro = (y: 1 | -1) =>
    trabaja
      ? conVelo(0, `<g class="${hayT ? 'xw' : ''}" opacity="${w1}"><g transform="scale(1 ${y})"><use href="#cho"/>${[0, 1, 2].map(k => `<g class="nd" style="${fase(3.6, 1, k * 1.2 + (y > 0 ? 0.6 : 0))}"><ellipse rx="8" ry="15" fill="url(#gl)"/></g>`).join('')}</g></g>`)
      : ''
  const galaxiaSvg =
    `<g transform="translate(${C[0]} ${C[1]}) rotate(${INCL})">${chorro(1)}<g transform="scale(${E_DISCO} ${cent(F_DISCO * E_DISCO)})"><circle r="650" fill="url(#ha)"/>${disco}</g><g transform="scale(1 .72)"><circle r="150" fill="url(#bu)"/>${ev === 'compacta' ? '<g class="cz" opacity="0"><circle r="120" fill="url(#bu)"/></g>' : ''}${ev === 'rayo' ? '<g class="rf" opacity="0"><circle r="150" fill="url(#gr)"/></g>' : ''}</g>${chorro(-1)}</g>`

  const { x, y, r: R } = PLANETA
  const planeta =
    `<path d="${SUELO}" fill="#0a071a"/><g class="nb" style="${fase(160, 1, 0, 2)}"><g filter="url(#gn)"><g transform="scale(2)" fill="url(#nu)">${capas(NUBES, i => `fill-opacity="${[0.12, 0.14, 0.17, 0.22, 0.3][i]}"`)}</g></g></g>` +
    `<path d="${CIELO_BAJO}" fill="url(#at0)"/><g mask="url(#ml)"><path d="${CIELO_BAJO}" fill="url(#at)"/></g><ellipse cx="${SOL[0]}" cy="${SOL[1]}" rx="420" ry="120" fill="url(#so)" transform="rotate(9 ${SOL[0]} ${SOL[1]})"/>`

  // ---------- Clawd en el brazo robótico ----------
  const fiesta = ev === 'cometa' || ev === 'envio'
  const tarea = s.clawd && enTarea(s)
  const cortado = transcurrido(s.tareaMs, ahoraMs)
  if (tarea) reglas.push(CSS_BRAZO, CSS_CHISPA, `.ba0,.ba1,.ba2,.kch{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
  else if (s.clawd && s.tareaMs > 0 && cortado < 1600)
    posesEn(faseAlParar(s, D_TAREA)).forEach((g, i) => reglas.push(`.ba${i}{animation:bv${i} 1.6s ease-in-out -${Math.round(cortado)}ms 1 both}@keyframes bv${i}{from{transform:rotate(${cent(g)}deg)}}`))
  let clawd = ''
  if (s.clawd) {
    const cambia = s.tareaMs > 0 && cortado < 500
    if (cambia) reglas.push(pasada(s.tareaMs, ahoraMs, 500)('kq0', `opacity:${tarea ? 1 : 0}`), pasada(s.tareaMs, ahoraMs, 500)('kq1', `opacity:${tarea ? 0 : 1}`))
    const brazo = (cambia || !tarea ? `<g class="kq0" opacity="${tarea ? 0 : 1}"><use href="#ki"/></g>` : '') + (cambia || tarea ? `<g class="kq1" opacity="${tarea ? 1 : 0}">${HERRAMIENTA}${manga(-0.6, 7.9)}</g>` : '')
    const chispa = tarea ? '<g class="kch" opacity="0"><g transform="translate(-8 7.4)"><circle r="7" fill="url(#gl)"/><path d="M-3.4-2.4L-1-.8M-4 1.6L-1 .5M-1.4 3.6L-.4 1.2M.6-3.6L.2-1.2" stroke="#ffe0a8" stroke-width=".5" stroke-linecap="round"/><circle r="1" fill="#fff"/></g></g>' : ''
    const baja = s.inactivo ? 0.6 : 0
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${0.6 - baja}px)`))
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const figuraClawd = `<g class="ksi" transform="translate(0 ${baja})">${tripulante(brazo, s.inactivo ? 'c' : 'o')}</g>`
    const vivo = s.inactivo || s.espera ? figuraClawd : `<g class="kr" style="transform-origin:8.5px 10px">${figuraClawd}</g>`
    const html = escala(U, vivo + chispa + (s.espera ? `<g transform="translate(2.4 -3.4)">${GLOBO}</g>` : '') + (s.inactivo ? `<g transform="translate(1 -3)">${zetas(-((ahoraMs - s.inactivoMs) / 1000))}</g>` : ''))
    const chispas = fiesta ? `<g transform="translate(0 -40)"><g class="kxs" opacity="0">${CHISPAS_K.map(([a, b]) => `<use href="#ks" transform="translate(${a} ${b})scale(2)"/>`).join('')}</g></g>` : ''
    clawd = figura(CASA, `<g color="#ff8a4a"${fiesta ? ' class="kxf"' : ev === 'rayo' ? ' class="kxr"' : ''}>${html}</g>${chispas}`)
  }
  const grua = `<g class="ba0">${tramo(HOMBRO, CODO, 4.6, 4, 'bz1')}<g class="ba1">${tramo(CODO, MUNECA, 4, 3.4, 'bz2')}<g class="ba2">${PLATAFORMA}${clawd}</g>${junta(CODO, 5.8)}</g>${junta(HOMBRO, 6.4)}</g>`

  // ---------- Ayudantes ----------
  const [t0, t1, t2] = s.clawd ? turnos(s, ahoraMs, reglas) : []
  const brinca = (html: string) => (fiesta ? `<g class="yj">${html}</g>` : html)
  const persona = (i: number, q0: Turno, cuerpo: string, detras = '') =>
    `<g${q0.vuela ? ` class="yzp${i}"` : ''} style="transform:translate(${(s.ayudantes > i ? PUESTOS[i]!.sitio : PUESTOS[i]!.desde).join('px,')}px)">${detras || `<g color="${FRANJAS[i]}">${brinca(escala(UA, q0.vuela ? `<g class="yzw${i}" style="transform-origin:8.5px 5px"><g class="yzu${i}">${PROPULSOR}</g>${cuerpo}</g>` : cuerpo))}</g>`}</g>`
  const clase = (c: string, q0: Turno) => `class="${c}" style="${q0.bucle}"`
  const quieto = (c: string, q0: Turno) => `${clase(c, q0)} opacity="0"`
  ;[t0, t1, t2].forEach((q0, i) => q0?.hay && reglas.push(CSS_FAENA[i]!))
  const enAla = (html: string) => `<g transform="matrix(.927 .375 .669 -.743 ${nave(62, 0).map(q).join(' ')})">${html}</g>`
  const antena = t0?.hay ? persona(0, t0, `<g ${clase('y0b', t0)}>${tripulante(`<g ${clase('y0a', t0)}>${manga(-1.4, 3.2)}</g>`)}</g>`) : ''
  const soldador = t1?.hay
    ? enAla(`<path d="${CELDA}" fill="#05030f" ${quieto('y1d', t1)}/><path d="${CELDA}" fill="#bfe6ff" ${quieto('y1l', t1)}/>`) +
      persona(1, t1, `<g ${clase('y1b', t1)}>${tripulante(`<path d="M-7.6 5l5.4 1.6v1.6l-5.4-1.6z" fill="#8a82aa"/><path d="M-10 4l3 .9v1.7l-3-.9z" fill="#ffb45a"/>${manga(-1.6, 7.3)}`)}</g>`) +
      `<g transform="translate(1471 672)"><g ${quieto('y1s', t1)}><circle r="27" fill="url(#gl)"/><path d="${ESTRELLA}" fill="#fff"/><path d="M-9 5l-7 5M-4 9l-3 9M4 9l3 8M-8-6l-7-6" stroke="#ffd9a0" stroke-width="1.4" stroke-linecap="round"/></g></g>`
    : ''
  const instrumento = t2?.hay
    ? persona(2, t2, '', `<g ${clase('y2b', t2)}><g transform="translate(${NAVE[0] - PUESTOS[2]!.sitio[0]} ${NAVE[1] - PUESTOS[2]!.sitio[1]}) rotate(${GIRO})"><path d="M94-15H138V15H94z" fill="url(#caj)"/><path d="M138-15l4 3V12l-4 3z" fill="#5d5486"/><path d="M112-9h16v18h-16z" fill="#1a1236"/><path d="M114-6h12v3h-12zM114 1h12v3h-12z" fill="#7dffc8"/><path d="M114-6h12v3h-12zM114 1h12v3h-12z" fill="#ffb03a" ${quieto('y2l', t2)}/><path d="M94-15h44v2H94z" fill="#fff" fill-opacity=".6"/><path d="M142-7h4V7h-4" fill="none" stroke="#ffcf5a" stroke-width="2"/><g transform="translate(120 0)"><circle r="34" fill="url(#gvd)" ${quieto('y2f', t2)}/></g></g></g>`)
    : ''
  const cargador = t2?.hay ? persona(2, t2, `${tripulante(manga(-0.4, 5.4))}`).replace(/(<g color="[^"]*">)(.*)(<\/g><\/g>)$/, `$1<g ${clase('y2b', t2)}>$2</g>$3`) : ''

  // ---------- Lámpara de la antena: ámbar en espera, verde o roja según los tests ----------
  const brillo = (color: string) => `<ellipse cx="18.7" rx="7.8" ry="21.8" fill="${color}" fill-opacity=".55"/><circle r="4" fill="${color}"/><circle cx="-.8" cy="-.8" r="1.5" fill="#fff"/>`
  const colorTest = ev === 'aprueba' ? '#5dffa0' : ev === 'reprueba' ? '#ff4a3c' : ''
  const lampara = (colorTest ? `<g transform="translate(-26 0)"><g class="bz" opacity="0"><circle r="60" fill="url(#bzg)"/>${brillo(colorTest)}</g></g>` : '') + luzEspera(s, ahoraMs, reglas, 'translate(-26,0)', 120, brillo(AMBAR))
  const rueda = `<circle r="8.4" fill="#2a2148"/><circle r="8.4" fill="none" stroke="#ffcf5a" stroke-width="2.2"/><path d="M0-8V8M-8 0H8" stroke="#ffcf5a" stroke-width="1.5"/><circle cx="5.6" cy="-6" r="2.4" fill="#ff8a5a"/>`
  const plato = `<g transform="translate(${xy(PLATO)}) rotate(-24)"><g${t0?.hay ? ` ${clase('y0p', t0)}` : ''}>${ANTENA_PLATO}${lampara}</g></g><g transform="translate(${xy(RUEDA)})"><g${t0?.hay ? ` ${clase('y0r', t0)}` : ''}>${rueda}</g></g>`

  const enTubo = (html: string) => `<g transform="translate(${NAVE[0]} ${NAVE[1]}) rotate(${GIRO})">${html}</g>`
  const reflejo = ev === 'cometa' ? `<g class="sr" opacity="0"><path d="${cuerpo(-100, 20, RF)}" fill="url(#rfl)"/><ellipse cx="-99.6" rx="11" ry="31" fill="#e8f0ff" fill-opacity=".7"/></g>` : ''
  const falla = ev === 'rayo' ? [1, -1].map(l => `<g transform="matrix(.927 .375 ${0.669 * l} ${-0.743 * l} ${nave(62, 0).map(q).join(' ')})"><path class="fk" opacity="0" d="M-32 60H32V179H-32z" fill="#0a0618"/></g>`).join('') : ''
  const boca = trabaja ? `<g class="${hayT ? 'xw' : ''}" opacity="${w1}"><g class="tw" style="${fase(4, 1, 0, 2)}"><ellipse cx="-97" cy="2" rx="9" ry="25" fill="url(#espejo)"/></g></g>` : ''
  const satelite =
    `<g class="fl" style="${fase(13, 1, 0, 2)}"><g class="fr" style="${fase(19, 1, 4, 2)}">${ev === 'rayo' ? '<g class="sac">' : ''}${ala(1)}${instrumento}${enTubo(TUBO + boca + reflejo + TAPA)}${ala(-1)}${falla}${MASTIL}${plato}${soldador}${antena}${cargador}${grua}${ev === 'rayo' ? '</g>' : ''}</g></g>`

  // ---------- Letrero ----------
  const mide = (v: number | null, antes: number | null, mueve: boolean) => unionItems(MARCAS, unidad(v, 0), unidad(antes, 0), mueve)
  const [mc, ml] = [mide(s.contexto, antesC, hayC), mide(s.limite, antesL, hayL)]
  if (mc.total > mc.desde) reglas.push(pasoC('xm0', `opacity:${mc.sale ? 1 : 0}`))
  if (ml.total > ml.desde) reglas.push(pasoL('xm1', `opacity:${ml.sale ? 1 : 0}`))
  const texto = (i: number, desdeMs: number, v: number | null, previo: number | null) => {
    if (!enCurso(desdeMs, ahoraMs, TEXTO_MS) || pct(v) === pct(previo)) return null
    const paso = pasada(desdeMs, ahoraMs, TEXTO_MS, 'linear')
    reglas.push(paso(`xi${i}`, 'opacity:0'), paso(`xo${i}`, 'opacity:1'))
    return pct(previo)
  }
  const letrero =
    `<g class="ind">${VIGA}<path d="${PLACA}" transform="translate(2 5)" fill="#140e2a"/><path d="${PLACA}" fill="url(#pl)"/><path d="M10 0H${PW - 10}L${PW} 10V11.6L${PW - 10.6} 1.6H10.6L0 11.6V10Z" fill="#fff" fill-opacity=".4"/>${TORNILLOS}<path d="M${PW / 2} 20V90" stroke="#120c26" stroke-opacity=".5" stroke-width="1.6"/><path d="M${PW / 2 + 1.4} 20V90" stroke="#fff" stroke-opacity=".14"/>` +
    medidor(56, 0, etq.contexto, s.contexto, mc, texto(0, s.contextoMs, s.contexto, s.contextoTxt), '#8fd8ff', `<path d="${GRABADO}" fill="none" stroke="#7a4310" stroke-width="1.5" stroke-linecap="round"/>`) +
    medidor(234, 1, etq.limite, s.limite, ml, texto(1, s.limiteMs, s.limite, s.limiteTxt), '#ff8fc4', `<path d="M-5.5-7.5H5.5L.8 0L5.5 7.5H-5.5L-.8 0Z" fill="none" stroke="#7a4310" stroke-width="1.4" stroke-linejoin="round"/>`) + `</g>`

  const nace = ev === 'fugaz' ? `<g transform="translate(${PROTO[0]} ${PROTO[1]})"><g class="nf" opacity="0"><circle r="58" fill="url(#gpr)"/><path d="M-1.4-4L0-46L1.4-4ZM-1.4 4L0 46L1.4 4Z" transform="rotate(38)" fill="#ffe2f2" fill-opacity=".75"/><path d="${ESTRELLA}" fill="#fff" fill-opacity=".9"/><circle r="3" fill="#fff"/></g></g>` : ''
  const sonda = ev === 'envio' ? `<g class="on" opacity="0">${SONDA}</g>` : ''
  const llegada = ev === 'envio' ? `<g transform="translate(${LLEGA_X} ${LLEGA_Y})"><g class="of" opacity="0"><circle r="64" fill="url(#gl)"/><path d="${ESTRELLA}" fill="#fff" transform="scale(2.8)"/></g></g>` : ''
  const DEFS_EVENTO: Partial<Record<Evento, () => string>> = {
    fugaz: () => radial('gpr', [[0, '#fff', 0.95], [0.14, '#ffd6ea', 0.7], [0.45, '#ff8ac8', 0.24], [1, '#ff7ab8', 0]]),
    cometa: () =>
      radial('gs', [[0, '#fff', 1], [0.12, '#f0f4ff', 0.85], [0.4, '#b4c4ff', 0.34], [1, '#8a86ff', 0]]) + radial('gw', [[0, '#fff', 1], [0.5, '#fff', 0.85], [1, '#e6ecff', 0]]) +
      radial('gsh', [[0.4, '#a89cff', 0], [0.72, '#a89cff', 0.12], [0.86, '#ff9ad0', 0.55], [0.95, '#9ce0ff', 0.4], [1, '#9ce0ff', 0]]) + lineal('rfl', [0, -34, 0, 10], [[0, '#fff', 0.85], [1, '#dfe6ff', 0]]),
    envio: () => lineal('oi', [-8, 0, -120, 0], [[0, '#fff'], [0.2, '#bfe0ff', 0.85], [0.6, '#9f9cff', 0.4], [1, '#8f8cff', 0]]),
    rayo: () =>
      difusa('bh', 6, [-480, -480, 960, 960]) + radial('gr', [[0, '#fff0e8', 0.95], [0.16, '#ff7a70', 0.75], [0.45, '#ff2a44', 0.3], [1, '#d01038', 0]]) +
      ECOS.map((r0, i) => `<radialGradient id="ge${i}" cx="0" cy="0" r="480" gradientUnits="userSpaceOnUse">${([[r0 - 62, 0], [r0 - 8, 1], [r0 + 12, 1], [r0 + 46, 0]] as P[]).map(([d, o]) => `<stop offset="${cent(Math.max(0, d) / 480)}" stop-color="#fff" stop-opacity="${o}"/>`).join('')}</radialGradient><mask id="me${i}" maskUnits="userSpaceOnUse" x="-480" y="-480" width="960" height="960"><circle r="480" fill="url(#ge${i})"/></mask>`).join(''),
  }
  const defs = [
    s.inactivo ? DEFS_SUENO : '',
    fiesta ? DEFS_FIESTA : '',
    ev ? (DEFS_EVENTO[ev]?.() ?? '') : '',
    colorTest ? radial('bzg', [[0, colorTest, 0.8], [0.2, colorTest, 0.3], [1, colorTest, 0]]) : '',
    t2?.hay ? radial('gvd', [[0, '#7dffc8', 0.9], [0.4, '#7dffc8', 0.3], [1, '#7dffc8', 0]]) : '',
    [t0, t1, t2].some(q0 => q0?.vuela) ? lineal('kpr', [0, 9, 0, 17], [[0, '#fff', 0.95], [0.25, '#d4c8ff', 0.6], [1, '#b09cff', 0]]) : '',
    copias.length > 1 ? `<g id="dis">${DISCO}</g>` : '',
    copias.map((v, k) => mascaraBrazos(`mb${k}`, v)).join(''),
    trabaja ? `<g id="cho" filter="url(#gj)" fill="url(#jt)"><path d="M-4 8C-12 60-14 120-32 190C-52 236-34 270 0 270S52 236 32 190C14 120 12 60 4 8Z" fill-opacity=".42"/><path d="M-3 4C-5 80-6 140-13 214C-8 232 8 232 13 214C6 140 5 80 3 4Z"/></g>${lineal('jt', [0, 0, 0, 280], [[0, '#fff6e4', 0.9], [0.2, '#e2d2ff', 0.62], [0.6, '#ac90ff', 0.36], [0.85, '#9a80ff', 0.2], [1, '#8a78ff', 0]])}${grano('gj', '.03 .012', 3, 26, 3, 2.4, null, [-80, -20, 160, 320], 11)}` : '',
  ].join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? TRAJE_DEFS : ''}${defs}
${radial('fg', [[0, '#1c1338'], [0.5, '#110b24'], [1, '#090614']], ` cx="${C[0]}" cy="${C[1]}" r="1150" gradientUnits="userSpaceOnUse"`)}
${radial('fn', [[0, '#4a1c6c', 0.7], [0.5, '#34145a', 0.4], [1, '#1c0c3c', 0]])}${radial('gl', [[0, '#fff', 0.85], [0.22, '#e8dcff', 0.3], [1, '#d8c8ff', 0]])}${radial('ge', [[0, '#fff0e0', 0.8], [0.3, '#d8c4e8', 0.32], [1, '#a890d8', 0]])}
${radial('ha', [[0, '#8a5cf0', 0.4], [0.5, '#5a3ac0', 0.16], [1, '#3a2090', 0]])}
${radial('ag', [[0, '#ffe2b0'], [0.16, '#ffd9d0'], [0.4, '#d9b4ff'], [0.7, '#a497ff'], [1, '#7f9cff']], ` cx="0" cy="0" r="${RMAX / 2}" gradientUnits="userSpaceOnUse"`)}
${radial('bu', [[0, '#fffaf0', 1], [0.12, '#fff0d4', 0.95], [0.3, '#ffdca8', 0.5], [0.6, '#f0b890', 0.16], [1, '#e0a0a0', 0]])}
${radial('at', limbo([[-120, '#1a1038', 0], [-34, '#5a369c', 0.24], [-8, '#a862cc', 0.66], [0, '#f2bfe6', 1], [3, '#e096e0', 0.82], [12, '#9a66e0', 0.4], [34, '#6646d0', 0.15], [90, '#4a30b0', 0]], 90), ` cx="${x}" cy="${y}" r="${R + 90}" gradientUnits="userSpaceOnUse"`)}
${radial('at0', limbo([[-70, '#2a1a60', 0], [-18, '#5434a8', 0.24], [0, '#a07cf0', 0.72], [3, '#8a62e4', 0.6], [14, '#6242cc', 0.26], [60, '#4028a0', 0]], 90), ` cx="${x}" cy="${y}" r="${R + 90}" gradientUnits="userSpaceOnUse"`)}
${radial('so', [[0, '#fff0e0', 0.95], [0.06, '#ffd2c0', 0.7], [0.2, '#ff9cae', 0.3], [0.5, '#c060c0', 0.1], [1, '#8040c0', 0]])}
${lineal('am', [0, 0, 1600, 0], [[0.1, '#fff', 0], [0.5, '#fff', 0.4], [0.88, '#fff', 1], [1, '#fff', 0.9]])}
${lineal('nu', [0, 380, 0, 500], [[0, '#c094f0'], [0.28, '#8060c8'], [1, '#43388a']])}
${lineal('pl', [0, 0, 60, 130], [[0, '#6e649a'], [0.5, '#4b4274'], [1, '#30284f']])}${lineal('vg', [0, 0, 12, 0], [[0, '#e0d9f4'], [0.35, '#8f86b4'], [1, '#3f3764']]).replace('gradientUnits="userSpaceOnUse"', '').replace('x2="12"', 'x2="1"')}
${radial('disco', [[0, '#ffe7a4'], [0.55, '#e2a848'], [1, '#a8671f']], ' cx=".36" cy=".3" r=".8"')}${lineal('brd', [-30, -30, 30, 30], [[0.2, '#fff', 0], [0.38, '#fff', 0.5], [0.5, '#fff', 0.05], [0.72, '#5a2a10', 0], [1, '#5a2a10', 0.35]])}
${DEFS_NAVE}${difusa('b6', 6, [-90, -90, 960, 1200])}${grano('gg', '.0062 .0068', 4, 150, 11, 0, [2, -0.02, 2.4, -0.26, 1.6, 0.2], [-80, -90, 800, 1040], 4)}${grano('gp', '.042 .034', 4, 26, 1.3, 0.4, [1.5, 0.3, 2, 0, 1.4, 0.32], [-20, 180, 540, 830], 8)}${grano('gd', '.03', 4, 28, 2, 0.4, [1.5, 0.3, 1.6, 0.22, 1.4, 0.35], [-470, -470, 940, 940], 5)}${grano('gn', '.005 .022', 4, 70, 3, 0, [2, -0.05, 2, -0.08, 1.8, 0.05], [-40, 756, 1680, 270], 6)}${difusa('bg', 1)}${difusa('b12', 12, [-520, -520, 1040, 1040])}
<mask id="ml" maskUnits="userSpaceOnUse" x="-20" y="600" width="1640" height="420"><rect x="-20" y="600" width="1640" height="420" fill="url(#am)"/></mask><clipPath id="cpi"><use href="#pi1"/></clipPath>
</defs><style>
.gi{animation:gi linear infinite}@keyframes gi{to{transform:rotate(-360deg)}}
.tw{animation:tw ease-in-out infinite alternate}@keyframes tw{from{opacity:.35}to{opacity:1}}
.lt{animation:lt ease-in-out infinite alternate}@keyframes lt{from{opacity:.45}to{opacity:1}}
.nb{transform-origin:${x}px ${y}px;animation:nb ease-in-out infinite alternate}@keyframes nb{from{transform:rotate(-.4deg)}to{transform:rotate(.4deg)}}
.fl{animation:fl ease-in-out infinite alternate}@keyframes fl{from{transform:translate(-2px,4px)}to{transform:translate(2px,-4px)}}
.fr,.sac{transform-origin:${NAVE[0]}px ${NAVE[1]}px}.fr{animation:fr ease-in-out infinite alternate}@keyframes fr{from{transform:rotate(-1.1deg)}to{transform:rotate(1.1deg)}}
.kxr{transform-origin:0 0}${trabaja ? '.nd{animation:nd linear infinite}@keyframes nd{0%{opacity:0;transform:translateY(14px)scale(.5)}20%{opacity:.9}100%{opacity:0;transform:translateY(250px)scale(1.9)}}' : ''}${ev === 'cometa' ? '.gc{animation:gc linear infinite}@keyframes gc{to{transform:rotate(360deg)}}' : ''}${EJES}${reglas.join('')}
.rot{font:600 9px 'Segoe UI',system-ui,sans-serif;letter-spacing:1px;fill:#cfc6ec}.val{font:700 22px 'Segoe UI',system-ui,sans-serif;fill:#f6f1ff}
${esquina('ind', PH)}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#fg)"/>
<g fill="none" stroke-linecap="round">${TENUES}${TITILAN.map((d, i) => `<g class="tw" style="${fase([5.2, 6.8, 8.1][i]!, 1.8, i * 1.7, 2)}">${d}</g>`).join('')}</g>${LEJANAS}${BRILLANTES}
${nebulosa}${nace}
${galaxiaSvg}
${planeta}
${sonda}${satelite}${llegada}
${letrero}
</svg>`
}
