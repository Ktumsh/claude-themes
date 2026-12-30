import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, paseo, recorrido, retrasoTarea, sprite, zetas } from './clawd.ts'
import { acortar, AMBAR, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'
import { ARENA, BARCO, CIRROS, COLA, COSTA, DELFIN, KELP, KELPB, LANCHA, LANCHAF, LEJOS, NUBES, PENON, PIEDRAS, TABLERO, TIBURON } from './oceano-relieve.ts'

const { r, n } = azar(23)

type P = [number, number]
const f1 = (v: number) => +v.toFixed(1)
const xi = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
const al = (a: number) => (r() * 2 - 1) * a
const lente = (x: number, y: number, w: number, h: number) => `M${f1(x - w)} ${f1(y)}Q${f1(x)} ${f1(y - h)} ${f1(x + w)} ${f1(y)}Q${f1(x)} ${f1(y + h)} ${f1(x - w)} ${f1(y)}Z`

const K_TRABAJO = 2.5
const HZ = 40
const LUNA: P = [270, 236]
const BX = 1132
const FONDO = 862

type Tonos = Record<string, string>
const tono = (d: string, fill: string, op = 1) => `<path d="${d}" fill="${fill}"${op < 1 ? ` fill-opacity="${op}"` : ''}/>`

// Las que titilan juntas van en un solo trazo de puntos redondos.
const ESTRELLAS = Array.from({ length: 6 }, (_, k) => ({ ancho: [1.2, 1.9, 2.8][k % 3]!, dur: [5, 7, 9, 6, 8, 10][k]!, d: n(0, 9), trazo: Array.from({ length: 12 }, (): P => [n(0, 1600), n(8, 520)]).filter(p => Math.hypot(p[0] - LUNA[0], p[1] - LUNA[1]) > 90).map(p => `M${xi(p)}h0`).join('') }))
const PLANCTON = Array.from({ length: 54 }, (_, i) => ({ x: n(0, 1580), f: n(0, 1), r: n(5, 10), c: i % 3 }))
// Cada columna sube entera: tres o cuatro burbujas que nacen del mismo lugar.
const BURBUJAS = Array.from({ length: 13 }, (_, i) => ({ dx: n(-16, 26), dur: n(8, 15), d: n(0, 15), bolas: (x => Array.from({ length: 3 + (i % 2) }, (_, k) => [n(x - 9, x + 9), n(k * 26, k * 26 + 20), n(1.2, 3)]))(r() < 0.5 ? n(20, 330) : n(1290, 1560)) }))

const PEZ = 'M17 0C13-5.6 4-8.4-4-7C-9-6.2-13-3.4-16-1.2L-23-7.5C-22-3.5-21.4-1.2-21.4 0C-21.4 1.2-22 3.5-23 7.5L-16 1.2C-13 3.4-9 6.2-4 7C4 8.4 13 5.6 17 0ZM-3-7.1C-1-10.6 3-11.8 7.4-11.2C5.2-9.8 4-8.5 3.6-7.4Z'
const CARDUMENES = [
  { f: 0.16, esc: 0.5, dur: 58, d: 0, der: true, k: 10, cerca: false },
  { f: 0.58, esc: 0.42, dur: 70, d: 31, der: false, k: 12, cerca: false },
  { f: 0.38, esc: 0.66, dur: 44, d: 12, der: true, k: 10, cerca: true },
  { f: 0.7, esc: 0.58, dur: 50, d: 40, der: false, k: 11, cerca: true },
].map(c => ({ ...c, peces: Array.from({ length: c.k }, () => { const x = n(-120, 120); return [Math.round(x), Math.round(al(26) * (1 - Math.abs(x) / 200) + 10 * Math.sin(x / 40))] }) }))

// Rondan el farol sumergido: [x, y, rumbo], siempre de canto hacia la luz.
const CARDUMEN_LUZ = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * Math.PI + al(0.12), R = i % 2 ? n(40, 56) : n(70, 92); return [Math.round(R * 1.25 * Math.cos(a)), Math.round(112 + R * 0.72 * Math.sin(a)), Math.round((Math.atan(Math.cos(a) * 0.6) * 180) / Math.PI + al(8)) * (Math.sin(a) < 0 ? 1 : -1) + (Math.sin(a) < 0 ? 0 : 180)] })
// Por donde escurre el naufragio al bajar el agua: cofa, verga, vela y borda.
const GOTEO: [number, number, number][] = [[1350, 541, 24], [1363, 543, 15], [1398, 545, 28], [1318, 556, 20], [1336, 574, 14], [1391, 616, 26], [1294, 634, 18], [1307, 630, 28], [1347, 650, 22], [1246, 668, 20], [1278, 684, 16], [1302, 692, 26]]
const BRILLOS_MOJADO = Array.from({ length: 26 }, () => ({ x: n(1240, 1590), f: n(0, 1), op: n(0.25, 0.6) }))
const BRILLOS_LUNA = [0, 1].map(() => Array.from({ length: 19 }, () => {
  const t = r() ** 0.7, w = 2 + 14 * t * n(0.2, 1)
  return `M${Math.round(LUNA[0] + al(3 + 40 * t) - w)} ${f1(-HZ + 2 + t * (HZ - 3))}h${Math.round(2 * w)}`
}).join(''))
const ESTELAS = Array.from({ length: 18 }, () => { const t = r(), w = n(20, 50) + 70 * t; return `M${Math.round(n(-20, 1620) - w)} ${Math.round(-HZ + 4 + t * (HZ - 8))}h${Math.round(2 * w)}` }).join('')

// Haces de luna: se abren desde un punto muy alto, como los ve quien mira desde abajo. [x, ancho] por intensidad.
const RAYOS = ([[1, [[300, 60], [1168, 70], [1106, 24]]], [0.75, [[392, 20], [446, 36], [1010, 54], [1300, 18], [1420, 44]]], [0.42, [[40, 26], [118, 10], [600, 16], [716, 40], [930, 18]]]] as [number, P[]][]).map(([o, haces]) => {
  const abre = (v: number) => Math.round(v + ((v + 420) * 580) / 1500)
  return tono(haces.map(([x, w]) => `M${x} 4H${x + w}L${abre(x + w * 1.7)} 580H${abre(x - w * 0.3)}Z`).join(''), 'url(#rayo)', o)
}).join('')

const roca = (p: Tonos, c: [string, string, string, string, string]) =>
  tono(p.masa!, c[0]) + tono(p.sombra!, c[1]) + tono(p.hondo!, c[2]) + tono(p.luz!, c[3]) + tono(p.filo!, c[4]) + tono(p.alga!, '#4f7f62', 0.6)
// Un material pintado en tres tonos: base, sombra y luz.
const material = (p: Tonos, k: string, base: string, sombra: string, luz: string) => tono(p[k]!, base) + tono(p[k + 'S']!, sombra) + tono(p[k + 'L']!, luz)
const animal = (p: Tonos, base = '#4d7489', sombra = '#2c4b60', luz = '#8fb4c6') => `<g transform="scale(.5)">${material(p, 'lomo', base, sombra, luz)}${p.vientre ? material(p, 'vientre', '#a9c4cf', '#7d9cab', '#dbe9ec') : ''}</g>`
const COLA_H = animal(COLA)
const PENON_H = roca(PENON, ['#3f5064', '#29384b', '#141d2a', '#5b6f85', '#8ea3b6'])
const PIEDRAS_H = roca(PIEDRAS, ['#3f5163', '#263545', '#111a26', '#5f7689', '#9fb5c4'])
const BARCO_H = `<g transform="scale(.5)">${tono(BARCO.masa, '#6a5f50')}${tono(BARCO.sombra, '#3f3834')}${tono(BARCO.luz, '#978c74')}${tono(BARCO.filo, '#e2d9ba')}${tono(BARCO.hondo, '#0d111a')}<path d="${BARCO.costuras}" fill="none" stroke="#1d1c22" stroke-opacity=".6" stroke-width="2.2"/>${tono(BARCO.verde, '#4f7f62', 0.55)}${tono(BARCO.vela, '#7f8587')}${tono(BARCO.vsombra, '#555d66')}${tono(BARCO.vluz, '#b8bdb6')}</g><path d="${BARCO.jarcia}" fill="none" stroke="#8b8a80" stroke-width="1.1"/><path d="${BARCO.pie}" fill="none" stroke="#071722" stroke-opacity=".3" stroke-width="9" stroke-linejoin="round"/><path d="${BARCO.duna}" fill="url(#arena)"/><path d="${BARCO.pie}" fill="none" stroke="#8cc0c6" stroke-opacity=".3" stroke-width="1.3" stroke-linejoin="round"/>`
const KELP_H = tono(KELP.masa, '#3a4a2a') + tono(KELP.sombra, '#1d2c20') + tono(KELP.luz, '#667334') + tono(KELP.filo, '#aaa352')
// Matas de pasto marino al pie de las rocas y del casco: [x, y, alto].
const MATA = 'M-6 1q0-7-4-13q7 5 6 14zM-3 2q-2-12 1-20q3 9 1 20zM0 1q1-14 8-23q-1 12-5 24zM4 2q2-9 10-14q-3 8-7 15z'
const PASTO = [[1163, 887, 1], [1286, 886, 0.8], [1312, 820, 0.9], [1448, 833, 1], [1396, 902, 0.9], [1462, 947, 1.2], [1546, 843, 0.8], [272, 861, 1], [290, 864, 0.7], [586, 851, 0.6], [904, 865, 0.6]]
// [x, tamaño, cuánto queda bajo la superficie, plano]
const BOSQUE: [number, number, number, number][] = [[-30, 0.62, 30, 0], [235, 0.7, 6, 0], [330, 0.56, 74, 0], [470, 0.66, 20, 0], [560, 0.5, 120, 0], [690, 0.62, 50, 0], [800, 0.7, 8, 0], [905, 0.54, 96, 0], [1010, 0.68, 16, 0], [1130, 0.58, 60, 0], [1240, 0.7, 10, 0], [1370, 0.6, 40, 0], [1480, 0.7, 14, 0], [392, 0.92, 30, 1], [1085, 0.96, 22, 1]]

// Tests: destella la luz verde de estribor si pasan o la roja de babor si fallan.
const SECTOR = { aprueba: '#7dffb0', reprueba: '#ff5a48' } as const
const CSS_SECTOR = '.sc{opacity:0;animation:sc 2.4s ease-in-out 1 both}@keyframes sc{0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}}'
const angulo = (v: number | null) => -135 + 270 * (v === null ? 0 : Math.min(1, Math.max(0, v / 100)))
const TABLERO_H = `<g transform="scale(.5)">${material(TABLERO, 'madera', '#4a4b4c', '#2b2d33', '#6c6c67')}${material(TABLERO, 'bronce', '#8a6a38', '#4d3a22', '#d3ab62')}${tono(TABLERO.patina, '#4f8f80', 0.55)}${material(TABLERO, 'bellota', '#8d958f', '#4d5757', '#c4c9bd')}${material(TABLERO, 'estrella', '#a8553f', '#74352c', '#d98a66')}</g>`
const VIDRIO = 49.8

// Esfera esmaltada: escala grabada, zona roja y aguja de acero pavonado; el nombre va en la placa de abajo.
function manometro(cx: number, etiqueta: string, v: number | null, antes: number | null, txtAntes: number | null, i: number, mueve: boolean, fundeTexto: boolean) {
  const en = (a: number, R: number) => { const t = (a * Math.PI) / 180; return `${f1(cx + R * Math.cos(t))} ${f1(66 + R * Math.sin(t))}` }
  const marcas = (grandes: boolean) => Array.from({ length: 21 }, (_, k) => ((k % 2 === 0) === grandes ? `M${en(-225 + k * 13.5, grandes ? 37 : 40.5)}L${en(-225 + k * 13.5, 44.5)}` : '')).join('')
  const cruce = fundeTexto && pct(v) !== pct(txtAntes)
  const aguja = mueve && angulo(v).toFixed(1) !== angulo(antes).toFixed(1)
  return `<circle cx="${cx}" cy="66" r="${VIDRIO}" fill="url(#esmalte)"/><path d="M${en(-9, 40.8)}A40.8 40.8 0 0 1 ${en(45, 40.8)}" stroke="#a5402f" stroke-width="7.4" fill="none" stroke-opacity=".8"/>
<path d="${marcas(true)}" stroke="#2a251f" stroke-width="2.1"/><path d="${marcas(false)}" stroke="#2a251f" stroke-width="1" stroke-opacity=".75"/>
<text x="${cx}" y="99" class="mv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="${cx}" y="99" class="mv xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}
<g${aguja ? ` class="xn${i}"` : ''} style="transform-origin:${cx}px 66px;transform:rotate(${angulo(v).toFixed(1)}deg)"><path d="M${cx - 2.6} 66L${cx - 0.7} 27H${cx + 0.7}L${cx + 2.6} 66L${cx + 1.6} 78H${cx - 1.6}Z" fill="#1b2230"/></g>
<circle cx="${cx}" cy="66" r="4.6" fill="#8a6a38"/><circle cx="${cx - 0.9}" cy="65" r="2.6" fill="#d3ab62"/>
<path d="M${cx - VIDRIO} 66A${VIDRIO} ${VIDRIO} 0 0 1 ${cx + VIDRIO} 66A${VIDRIO + 1.4} ${VIDRIO + 1.4} 0 0 0 ${cx - VIDRIO} 72Z" fill="#12100c" fill-opacity=".34"/>
<text x="${cx}" y="153" class="me">${etiqueta}</text>`
}

// Un periodo de 400 px repetido seis veces: alcanza para el recorrido de la animación.
const OLA = (() => {
  const alto = (x: number) => { const u = (2 * Math.PI * x) / 400; return 6.2 * (0.58 * Math.sin(u) + 0.3 * Math.sin(2 * u + 1.3) + 0.12 * Math.sin(3 * u + 0.4)) }
  const tramo = Array.from({ length: 16 }, (_, i) => `25 ${f1(f1(alto((i + 1) * 25)) - f1(alto(i * 25)))}`).join(' ').replace(/ (-)|\b0(?=\.)/g, '$1')
  return `M-400 ${f1(alto(0))}l${Array(6).fill(tramo).join(' ')}`
})()

const ESQUINA = esquina('ind', 170)

const U = 3.2
const UA = 2.3
const BOTE_X = 350
const D_TAREA = 10.6
const PIES = -3
const MANO: P = [24, -16]
const R_CANA = 67
const TAREA = recorrido('kt', [[0, 0, PIES, 1], [0.05, 0, PIES, 1], [0.09, 5, PIES, 1], [0.7, 5, PIES, -1], [0.76, -4, PIES, -1], [0.86, -4, PIES, 1], [0.92, 0, PIES, 1], [1, 0, PIES, 1]], D_TAREA)
const OCULTO = [-66, 26, 0, 0]
// [fase, ángulo de la caña, flotador (colgando a L de la punta o punto del bote), sedal bajo el flotador, pez [x, y, giro, opacidad]]
const PESCA: [number, number, number | P, number, number[]][] = [
  [0, -78, 9, 3, OCULTO],
  [0.1, -78, 9, 3, OCULTO],
  [0.15, -150, 9, 3, OCULTO],
  [0.19, -70, [44, -98], 3, OCULTO],
  [0.215, -70, [53, -70], 3, OCULTO],
  [0.255, -70, [58, -3], 3, OCULTO],
  [0.31, -70, [58, -3], 3, OCULTO],
  [0.36, -70, [58, -3], 44, OCULTO],
  [0.4, -70, [58, -2], 44, [-58, 22, 0, 1]],
  [0.46, -70, [58, -3.6], 44, [-36, 13, 0, 1]],
  [0.52, -70, [58, -2.2], 44, [-15, 5, 0, 1]],
  [0.565, -70, [58, -3], 44, [0, 0, 0, 1]],
  [0.58, -70, [58, 3], 44, [0, 0, 0, 1]],
  [0.6, -70, [58, -3], 44, [0, 0, -15, 1]],
  [0.63, -96, [52, -3], 40, [0, 0, -50, 1]],
  [0.665, -100, [40, -24], 24, [0, 0, -95, 1]],
  [0.7, -100, 12, 8, [0, 0, -80, 1]],
  [0.73, -125, 12, 8, [0, 0, -100, 1]],
  [0.76, -148, 10, 6, [0, 0, -85, 1]],
  [0.81, -148, 10, 16, [0, 0, -90, 1]],
  [0.83, -148, 10, 16, [0, 0, -90, 0]],
  [0.85, -148, 10, 3, OCULTO],
  [0.86, -148, 9, 3, OCULTO],
  [0.92, -78, 9, 3, OCULTO],
  [1, -78, 9, 3, OCULTO],
]
let fiAntes = 90
const FILAS = PESCA.map(([t, a, f, d, pez]) => {
  const x = TAREA.lugar(t)[0] + MANO[0] + R_CANA * Math.cos((a * Math.PI) / 180)
  const y = PIES + MANO[1] + R_CANA * Math.sin((a * Math.PI) / 180)
  let [fi, L] = typeof f === 'number' ? [90, f] : [(Math.atan2(f[1] - y, f[0] - x) * 180) / Math.PI, Math.hypot(f[0] - x, f[1] - y)]
  // Ángulo continuo para que CSS lo interpole sin vueltas de 360°.
  while (fi - fiAntes > 180) fi -= 360
  while (fi - fiAntes < -180) fi += 360
  fiAntes = fi
  return [t, a, fi, L, d, ...pez] as number[]
})
const REPOSO = FILAS[0]!
const enFase = (f: number) => {
  const k = FILAS.findIndex(v => v[0]! > f)
  const b = FILAS[k < 0 ? FILAS.length - 1 : k]!
  const a = FILAS[k <= 0 ? 0 : k - 1]!
  const u = b[0] === a[0] ? 0 : (f - a[0]!) / (b[0]! - a[0]!)
  return a.map((x, i) => x + (b[i]! - x) * u)
}
const r1 = (v: number) => +v.toFixed(1)
const PISTAS: [string, (v: number[]) => string][] = [
  ['kcr', v => `transform:rotate(${r1(v[1]!)}deg)`],
  ['kcl', v => `transform:rotate(${r1(v[2]! - v[1]!)}deg)`],
  ['kcs', v => `transform:scaleX(${r1(v[3]!)})`],
  ['kcb', v => `transform:translateX(${r1(v[3]!)}px) rotate(${r1(-v[2]!)}deg)`],
  ['kcd', v => `transform:scaleY(${r1(v[4]!)})`],
  ['kcf', v => `transform:translate(${r1(v[5]!)}px,${r1(v[4]! + v[6]!)}px) rotate(${r1(v[7]!)}deg);opacity:${r1(v[8]!)}`],
]
const SEL_PISTAS = PISTAS.map(p => `.${p[0]}`).join(',')
const CSS_TAREA =
  TAREA.css +
  `${SEL_PISTAS}{animation:${D_TAREA}s linear infinite}` +
  PISTAS.map(([n, f]) => {
    const xs = FILAS.map(f)
    return `.${n}{animation-name:${n}}@keyframes ${n}{${FILAS.map((v, i) => (xs[i] === xs[i - 1] && xs[i] === xs[i + 1] ? '' : `${r1(v[0]! * 100)}%{${xs[i]}}`)).join('')}}`
  }).join('')
const cana = (v: number[]) => {
  const st = (i: number) => `style="${PISTAS[i]![1](v)}"`
  return `<g transform="translate(${MANO.join(' ')})"><g class="kcr" ${st(0)}><path d="M-6-1.3H7V1.3H-6Z" fill="#a47c52"/><path d="M7-1L${R_CANA}-.3V.3L7 1Z" fill="#2b2c33"/><circle cx="2" cy="2.8" r="2.2" fill="#5b6270"/><g transform="translate(${R_CANA} 0)"><g class="kcl" ${st(1)}><path class="kln kcs" d="M0 0H1" ${st(2)}/><g class="kcb" ${st(3)}><use href="#kfl"/><g transform="translate(0 6)"><path class="kln kcd" d="M0 0V1" ${st(4)}/><g class="kcf" ${st(5)}><use href="#pez" x="-17" transform="scale(.45)" fill="url(#escama)"/></g></g></g></g></g></g></g>`
}
const LANCHA_H = material(LANCHA, 'madera', '#7c5431', '#4a301e', '#a5773f') + material(LANCHA, 'traca', '#b3ab8f', '#7c7768', '#d9d2b4') + material(LANCHA, 'fondo', '#4c3a49', '#2f3344', '#6a4650') + material(LANCHA, 'corcho', '#b5683c', '#7a3f2a', '#dd9a62') + material(LANCHA, 'defensa', '#8d8468', '#575040', '#bdb391')
const DEFS_BOTE =
  `<g id="lan" transform="scale(.2)">${LANCHA_H}</g>` +
  `<g id="kfl"><path d="M-1.8 3C-1.8 1-.8 0 0 0S1.8 1 1.8 3Z" fill="#d8493a"/><path d="M-1.8 3H1.8C1.8 4.6.8 6 0 6S-1.8 4.6-1.8 3Z" fill="#ece6d6"/></g>`
// Luces de navegación: babor en rojo, estribor en verde; debajo cuelga el farol.
const FAROL: P = [-57, -50]
const FONDO_BOTE = `<g transform="scale(.2)">${material(LANCHAF, 'dentro', '#4a3526', '#2c2019', '#6d4f36')}${material(LANCHAF, 'madera', '#75512f', '#3e2a1c', '#b08551')}${material(LANCHAF, 'balde', '#7b8a94', '#47535d', '#b5c2c8')}</g>`
const PALO =
  `<path d="M-45-61Q-53-65-57-58" fill="none" stroke="#2b3038" stroke-width="1.3"/><path d="M-48.4-73H-45.2V-66.4H-48.4Z" fill="#8a2f29"/><path d="M-45.2-73H-42V-66.4H-45.2Z" fill="#1f6b48"/><path d="M-49.4-74.8H-41L-42-73H-48.4ZM-49.2-66.4H-41.2V-65H-49.2Z" fill="#2b3038"/>` +
  `<path d="M-61-56Q-57-60.5-53-56ZM-61.2-45H-52.8V-43.2H-61.2Z" fill="#2b3038"/><path d="M-60.4-56H-53.6V-45H-60.4Z" fill="#c98a3a"/><path d="M-58.4-54.4H-55.6V-46.6H-58.4Z" fill="#ffe2a0"/><path d="M-60.4-56V-45M-53.6-56V-45" stroke="#2b3038" stroke-width=".9"/>`
const RED = `<path d="M27-10Q29-4 28 1M32-9Q34-3 33 2M37-8.6Q39-3 38 2M42-8.6Q44-3 43 2M47-9Q48-3 48 1M52-10Q52-4 51 0M26-6Q39-2 53-6M27-2Q39 2 52-2" fill="none" stroke="#c9c2a4" stroke-opacity=".5" stroke-width=".6"/>`
const ESTACIONES = [186, 113, 40]
const FUERA = -120
const NUDOS = 46
// Cada ayudante trabaja en lo suyo: uno achica, otro iza una nasa y otro pesca con salabre. El ciclo empieza y termina en reposo.
type Faena = { ciclo: number; css: string; mano: string }
const giros = (n: string, pasos: Record<string, number>) => `.${n}{animation-name:${n}}@keyframes ${n}{${Object.entries(pasos).map(([p, a]) => `${p}{transform:rotate(${a}deg)}`).join('')}}`
const FAENAS: Faena[] = [
  {
    ciclo: 3.6,
    css: giros('fa', { '0%,10%,90%,100%': 0, '26%': 9, '46%': -7, '60%,72%': 8 }) +
      '.fb{animation-name:fb}@keyframes fb{0%,10%,90%,100%{transform:none}26%{transform:translate(3px,10px) rotate(24deg)}46%{transform:translate(4px,-9px)}60%,72%{transform:translate(15px,-6px) rotate(104deg)}}' +
      '.fc{animation-name:fc;opacity:0}@keyframes fc{0%,56%{opacity:0;transform:none}60%{opacity:.9}76%,100%{opacity:0;transform:translate(10px,21px)}}',
    mano: '<g class="fc"><path d="M27-19q9-1 13 9q-8-5-14-4z" fill="#bfe6ee"/></g><g class="fb" style="transform-origin:15px -14px"><path d="M9-13H20L18.6-4.5H10.4Z" fill="#7b8a94"/><path d="M15-13H20L18.6-4.5H15Z" fill="#56636d"/><path d="M9.2-13Q14.5-21 19.8-13" fill="none" stroke="#47535d" stroke-width=".9"/></g>',
  },
  {
    ciclo: 6,
    css: giros('ga', { '0%,16%,94%,100%': 0, '40%,58%': 5, '66%': -7, '71%': -2, '79%': -8, '84%': -2 }) +
      '.gb,.gc{animation-timing-function:ease-in-out}.gb{animation-name:gb}@keyframes gb{0%,16%,94%,100%{transform:none}40%,58%{transform:translateY(54px)}66%,71%{transform:translateY(36px)}79%,84%{transform:translateY(18px)}}' +
      '.gc{animation-name:gc}@keyframes gc{0%,16%,94%,100%{transform:none}40%,58%{transform:scaleY(10)}66%,71%{transform:scaleY(7)}79%,84%{transform:scaleY(4)}}' +
      '.gd{animation-name:gd}@keyframes gd{0%,8%{opacity:1}15%,56%{opacity:0}59%,100%{opacity:1}}',
    mano: '<path d="M27-7L32-22H34L30-7Z" fill="#6b4a2c"/><path d="M15-12L33-22" stroke="#c9b98c" stroke-width=".9"/><path class="gc" style="transform-origin:33px -22px" d="M32.6-22H33.4V-16H32.6Z" fill="#c9b98c"/><g class="gb"><path d="M27-16H39L41-6H25Z" fill="#3a2b1e" fill-opacity=".55"/><g class="gd"><path d="M30-10.5h6v3h-6zM29-7.6h1.4v1.4H29zM35.6-7.6h1.4v1.4h-1.4z" fill="#d9603c"/></g><path d="M27-16H39L41-6H25ZM30-16L29-6M33-16V-6M36-16L37-6M26-11H40" fill="none" stroke="#a8804a" stroke-width="1"/></g>',
  },
  {
    ciclo: 5.2,
    css: giros('ha', { '0%,14%,62%,100%': 0, '36%,46%': 9 }) + giros('hb', { '0%,14%,60%,100%': -40, '36%': 50, '46%': 62 }) + giros('hc', { '0%,14%,60%,100%': 40, '36%': -50, '46%': -62 }) +
      '.hd{animation-name:hd}@keyframes hd{0%,46%{opacity:0}48%,86%{opacity:1}94%,100%{opacity:0}}',
    mano: '<g class="hb" style="transform-origin:14px -13px;transform:rotate(-40deg)"><path d="M8-13.7H40V-12.3H8Z" fill="#8a6238"/><g class="hc" style="transform-origin:45px -13px;transform:rotate(40deg)"><path d="M39-13Q39-1 45 0Q51-1 51-13Z" fill="#c9c2a4" fill-opacity=".28"/><g class="hd" opacity="0"><use href="#pez" fill="url(#escama)" transform="translate(45 -5)rotate(-24)scale(.3)"/></g><path d="M39-13Q39-1 45 0Q51-1 51-13M42-13L44-1M45-13V0M48-13L46-1M40-8H50" fill="none" stroke="#d6cfb2" stroke-width=".6"/><path d="M39-13Q45-15 51-13Q45-11 39-13Z" fill="none" stroke="#8a6238" stroke-width="1.2"/></g></g>',
  },
]
const CSS_TROPIEZO =
  `.kxr{animation:kxr 2.4s 1 both}@keyframes kxr{0%,46%{transform:none}51%{transform:translate(-2px,-6px) rotate(-7deg)}57%{transform:translate(1px,8px) rotate(5deg)}62%,78%{transform:translate(1px,6px) rotate(3deg)}94%,100%{transform:none}}` +
  `.kxb{animation:kxb 2.4s 1 both}@keyframes kxb{0%,52%{transform:none}60%{transform:rotate(-4deg)}70%{transform:rotate(3deg)}82%{transform:rotate(-1.5deg)}94%,100%{transform:none}}`

const CSS_COMPAS =
  `.dx{opacity:0;animation:dx 1.6s linear 1 both}@keyframes dx{0%{transform:translateX(0);opacity:0}14%{opacity:1}86%{opacity:1}100%{transform:translateX(var(--dx));opacity:0}}` +
  `.dy{transform:translateY(80px);animation:dy 1.6s 1 both}@keyframes dy{0%{transform:translateY(80px);animation-timing-function:cubic-bezier(.2,.6,.4,1)}50%{transform:translateY(-118px);animation-timing-function:cubic-bezier(.6,0,.8,.4)}100%{transform:translateY(90px)}}` +
  `.dr{transform:rotate(-50deg);animation:dr 1.6s linear 1 both}@keyframes dr{from{transform:rotate(-50deg)}to{transform:rotate(54deg)}}` +
  `.wl{animation:wl 2.8s linear 1 both}@keyframes wl{0%{transform:translateY(17px)}12%{transform:translate(-4px,0)}40%{transform:translate(-14px,0)}56%,100%{transform:translate(-24px,17px)}}` +
  `.ws{opacity:0;animation:ws 2.8s ease-out 1 both}@keyframes ws{0%,11%{opacity:0;transform:scale(.3,.2)}20%{opacity:1;transform:scale(.9,1.1)}42%{opacity:.7;transform:translate(9px,-3px) scale(1.2)}64%,100%{opacity:0;transform:translate(24px,-4px) scale(1.5)}}` +
  `.wc{animation:wc 2.8s ease-in-out 1 both}@keyframes wc{0%,46%{transform:translateY(62px)}64%{transform:translateY(0)}74%{transform:translateY(0)}96%,100%{transform:translateY(62px)}}` +
  `.go{fill:#d4eefa;opacity:0;animation:go .8s ease-out 1 forwards}@keyframes go{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}50%{transform:translate(calc(var(--dx)*.6),var(--h))}100%{opacity:0;transform:translate(var(--dx),10px)}}` +
  `.ti{transform:translateX(1700px);animation:ti 2.6s linear 1 forwards}@keyframes ti{from{transform:translateX(1700px)}to{transform:translateX(-130px)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], fase: ReturnType<typeof relojFase>, gotas: (x: number, d: number) => string, compas: Compas, luces: string) {
  reglas.push(CLAWD_CSS, '.kln{fill:none;stroke:#dfe9f0;stroke-opacity:.55;stroke-width:.7}')
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    return ev === 'rayo' && !ayudante ? `<g class="kxr ${compas.en('kxr', 0.55)}">${html}</g>` : html
  }

  let principal: string
  const tarea = enTarea(s)
  if (!tarea && s.tareaMs > 0 && enCurso(s.tareaMs, ahoraMs, 900)) {
    const v = enFase(faseAlParar(s, D_TAREA))
    const paso = pasada(s.tareaMs, ahoraMs, 900)
    PISTAS.forEach(([n, f]) => reglas.push(paso(n, f(v))))
  }
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), [0, PIES], s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, `.kt,.kto,.ktq,.ktm,${SEL_PISTAS}{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    principal = `<g transform="translate(0 ${PIES})"><g class="kt">${evento(escala(U, cuerpo) + cana(REPOSO))}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    principal = `<g class="kv" style="transform:translate(0px,${PIES}px)">${evento(escala(U, sprite({ anda: vuelta.restante, mira: 1 })) + cana(REPOSO))}</g>`
  } else {
    const sentado = s.inactivo
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${sentado ? 0 : U}px)`))
    reglas.push(sentado ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const cara = `<use href="#kb"/><use href="#k${sentado ? 'c' : 'o'}" x="1"/>`
    const globo = s.espera ? `<g transform="translate(23 -6)scale(-1 1)"><path d="M0 0h7v3H5v1H4V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>` : ''
    const patas = sentado && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    const cuerpo = `<g class="ksi" transform="translate(0 ${sentado ? U : 0})">${escala(U, sentado || s.espera ? cara : `<g class="kr" style="transform-origin:8.5px 10px">${cara}</g>`)}${cana(REPOSO)}</g>`
    principal = `<g transform="translate(0 ${PIES})">${evento(escala(U, patas) + cuerpo + escala(U, globo + (sentado ? `<g transform="translate(-4 0)">${zetas(-((ahoraMs - s.inactivoMs) / 1000))}</g>` : '')))}</g>`
  }
  const vaiven = ev === 'rayo' ? ` class="kxb ${compas.en('kxb', 0.55)}"` : ''
  // Sin Clawd queda el bote fondeado: su farol y sus luces siguen avisando.
  const bote = `<g transform="translate(${BOTE_X} 0)"><g${vaiven}><g class="bo" style="${fase(5.6, 1, 1.3, 2)}">${FONDO_BOTE}${PALO}<circle cx="${FAROL[0]}" cy="${FAROL[1]}" r="46" fill="url(#farol)" opacity=".5"/>${luces}${s.clawd ? principal : ''}<use href="#lan"/>${RED}</g></g></g>`
  const salpica = ev === 'rayo' ? gotas(BOTE_X - 50, 1.85) + gotas(BOTE_X + 52, 1.92) : ''

  const t = transcurrido(s.ayudantesMs, ahoraMs) / 1000
  const sale = s.ayudantes < s.ayudantesAntes
  // Segundos que faltan, desde el instante q, para que el ciclo de la faena i pase por el reposo.
  const reposo = (i: number, q: number) => { const { ciclo } = FAENAS[i]!; return ciclo - ((s.ayudantesMs / 1000 + q) % ciclo) }
  const viaje = (i: number) => (ESTACIONES[i]! - FUERA) / NUDOS
  const parte: number[] = []
  let [libre, total] = [0, 0]
  for (const i of sale ? [2, 1, 0] : [0, 1, 2]) {
    if (i < Math.min(s.ayudantes, s.ayudantesAntes) || i >= Math.max(s.ayudantes, s.ayudantesAntes)) continue
    parte[i] = sale ? libre + reposo(i, libre) : libre
    libre = parte[i]! + 1.7
    total = Math.max(total, parte[i]! + viaje(i))
  }
  // Un solo reloj para todos los botes: cada animación que termina por su cuenta repinta la escena.
  total = Math.ceil(total + 0.1)
  const rema = parte.length > 0 && t < total
  if (rema) reglas.push(`.kay{animation:${total}s linear -${t.toFixed(2)}s both}`)
  const ayudantes = !s.clawd ? '' : ESTACIONES.map((c, i) => {
    const r0 = parte[i]
    const mueve = r0 !== undefined && rema
    if (i >= s.ayudantes && !(sale && mueve)) return ''
    const { ciclo, css, mano } = FAENAS[i]!
    // Quien llega empieza en el primer reposo; quien se va termina la vuelta antes de remar.
    const llega = (r0 ?? 0) + viaje(i)
    const inicio = r0 !== undefined && !sale ? llega + reposo(i, llega) - t : -((ahoraMs / 1000) % ciclo)
    const vueltas = r0 !== undefined && sale ? Math.max(1, Math.round((r0 - t - inicio) / ciclo)) : 'infinite'
    reglas.push(css, `.ay${i} [class]{animation-duration:${ciclo}s;animation-iteration-count:${vueltas};animation-delay:${inicio.toFixed(2)}s}`)
    if (mueve) {
      const en = (q: number) => `${+((100 * q) / total).toFixed(2)}%`
      const paladas = 2 * Math.max(1, Math.round(viaje(i) / 2.6))
      const [desde, hasta] = sale ? [c, FUERA] : [FUERA, c]
      reglas.push(
        `.kap${i}{animation-name:kap${i}}@keyframes kap${i}{0%,${en(r0)}{transform:translateX(${desde}px)}${en(r0 + viaje(i))},100%{transform:translateX(${hasta}px)}}`,
        `.kar${i}{animation-name:kar${i};animation-timing-function:ease-in-out}@keyframes kar${i}{${Array.from({ length: paladas + 1 }, (_, k) => `${k ? '' : '0%,'}${en(r0 + (viaje(i) * k) / paladas)}${k === paladas ? ',100%' : ''}{transform:rotate(${k % 2 ? 132 : 172}deg)}`).join('')}}`,
      )
    }
    const fig = `<g class="ay${i}"><g transform="translate(-4 -1)"><g class="${'fgh'[i]}a">${escala(UA, sprite({ mira: sale && mueve ? -1 : 1 }))}</g>${mano}</g></g>`
    return `<g${mueve ? ` class="kay kap${i}"` : ''} style="transform:translateX(${sale && mueve ? FUERA : c}px)"><g class="bo" style="${fase(4.6 + i * 0.7, 1, 0.8 + i * 1.9, 2)}">${evento(fig, true)}<use href="#lan" transform="translate(-1 -1)scale(.52)"/><g transform="translate(2 -6.5)"><g${mueve ? ` class="kay kar${i}"` : ''} style="transform:rotate(172deg)"><path d="M-11-.5H24L34-1.7V1.7L24 .5H-11Z" fill="#a87f55"/></g></g></g></g>`
  }).join('')

  return `${ayudantes}${bote}${salpica}`
}
export function oceano(s: Estado, ahoraMs: number): string {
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

  const nivel = (v: number | null) => 672 - unidad(v, 3) * 330
  const W = nivel(s.contexto)
  const Wa = nivel(antesC), Wb = Math.max(W, Wa)
  const mueveW = Wa !== W
  const energia = (v: number | null) => 1 - unidad(v, 0)
  const E = energia(s.limite)
  const Ea = energia(antesL)
  const mueveE = E !== Ea

  const estrellas = ESTRELLAS.map(e => `<path class="e" d="${e.trazo}" stroke-width="${e.ancho}" style="${fase(e.dur, 1, e.d)}"/>`).join('')

  const posAgua = `style="transform:translateY(${W.toFixed(2)}px)"`
  const NP = PLANCTON.length
  const pl = unionItems(NP, E, Ea, mueveE)
  if (pl.total > pl.desde) reglas.push(pl.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const yPlancton = (f: number, w: number) => w + 40 + f * (850 - w)
  const banda = (f: number) => Math.min(5, Math.floor(f * 6))
  if (mueveW) for (let b = 0; b < 6; b++) reglas.push(pasoC(`xq${b}`, `transform:translateY(${((1 - (b + 0.5) / 6) * (Wa - W)).toFixed(2)}px)`))
  // Tres pulsos para todo el plancton; en una transición, seis capas según la profundidad.
  const puntos = (desde: number, hasta: number) =>
    Array.from({ length: mueveW ? 6 : 1 }, (_, b) => {
      const html = [0, 1, 2].map(c => {
        const h = PLANCTON.slice(desde, hasta).filter(p => p.c === c && (!mueveW || banda(p.f) === b)).map(p => `<circle cx="${p.x}" cy="${yPlancton(p.f, W).toFixed(0)}" r="${p.r}"/>`).join('')
        return h && `<g class="pl" style="${fase(5 + 1.5 * c, 1, c * 2.3)}">${h}</g>`
      }).join('')
      return html && mueveW ? `<g class="xq${b}">${html}</g>` : html
    }).join('')
  const cambian = puntos(pl.desde, pl.total)
  const plancton = puntos(0, pl.desde) + (cambian && (pl.sale ? `<g class="xfo" opacity="0">${cambian}</g>` : `<g class="xfi">${cambian}</g>`))

  const burbuja = (b: (typeof BURBUJAS)[number]) =>
    `<g class="bu" style="--dx:${b.dx}px;transform:translate(${f1((b.dx * b.d) / 15)}px,${f1(((Wb - FONDO + 90) * b.d) / 15)}px);${fase(b.dur, K_TRABAJO, b.d)}">${b.bolas.map(([x, y, R]) => `<circle cx="${x}" cy="${f1(FONDO - y!)}" r="${R}"/>`).join('')}</g>`
  const extras = s.trabajando || hayTrabajo
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const burbujas = BURBUJAS.slice(0, 6).map(burbuja).join('') + (extras ? conFundido(BURBUJAS.slice(6).map(burbuja).join('')) : '')

  const cardumen = (k: (typeof CARDUMENES)[number], j: number) => {
    const y = (W + 50 + k.f * (800 - W)).toFixed(1)
    const peces = k.peces.map(([x, y], i) => `<use href="#pe${i % 3 ? 'z' : 'q'}" x="${x}" y="${y}"/>`).join('')
    const pinta = k.cerca ? 'fill="url(#escama)" fill-opacity=".9"' : 'fill="#2d6280" fill-opacity=".55"'
    const nado = `<g class="${k.der ? 'nd' : 'ni'}" style="transform:translateX(${[420, 980, 640, 1080][j]}px);${fase(k.dur, K_TRABAJO, k.d)}"><g transform="translate(0 ${y}) scale(${k.der ? k.esc : -k.esc} ${k.esc})" ${pinta}>${peces}</g></g>`
    if (!mueveW) return nado
    reglas.push(pasoC(`xk${j}`, `transform:translateY(${((1 - k.f) * (Wa - W)).toFixed(2)}px)`))
    return `<g class="xk${j}">${nado}</g>`
  }
  const lejanos = cardumen(CARDUMENES[0]!, 0) + cardumen(CARDUMENES[1]!, 1)
  const cercanos = cardumen(CARDUMENES[2]!, 2) + (extras ? conFundido(cardumen(CARDUMENES[3]!, 3)) : '')

  // El kelp cuelga de la superficie: al subir el agua sale más tallo de detrás de la roca y de la arena.
  // Pesca con luz: al trabajar, Clawd baja un farol y los peces acuden.
  const candil = extras
    ? conFundido(`<g class="xw" ${posAgua}><g transform="translate(${BOTE_X - 22} 0)"><circle cy="112" r="170" fill="url(#candil)"/><path d="M0 4V98" stroke="#d9cfa8" stroke-opacity=".7" stroke-width="1"/><path d="M-5 100Q0 92 5 100V103H-5ZM-5 119H5V122H-5Z" fill="#2b3038"/><path d="M-4.4 103H4.4V119H-4.4Z" fill="#f4ffe2"/><path d="M-4.4 103V119M0 103V119M4.4 103V119" stroke="#2b3038" stroke-width=".9"/>${[0, 1].map(g => `<g class="ro" style="${fase(7 + g * 2, K_TRABAJO, g * 3, 2)}" fill="url(#escama)">${CARDUMEN_LUZ.filter((_, i) => i % 2 === g).map(([x, y, a]) => `<use href="#peq" transform="translate(${x} ${y})rotate(${a})scale(${Math.abs(a!) > 90 ? '.7 -.7' : '.7'})"/>`).join('')}</g>`).join('')}</g></g>`)
    : ''
  const planta = (x: number, k: number, baja: number, html: string) => `<g transform="translate(${x} ${f1(640 * k + baja)})scale(${k})">${html}</g>`
  const mece = (i: number, html: string) => `<g class="al" style="${fase(15 + i * 2, 1, i * 1.7, 2)}">${html}</g>`
  const bosque = (plano: number) => `<g class="xw" ${posAgua} fill="${plano ? '#0f4a5c' : '#155a72'}">${(plano ? [1] : [0, 1]).map(g => mece(g + 1 + plano, BOSQUE.filter((b, i) => b[3] === plano && (plano || i % 2 === g)).map(([x, k, baja]) => planta(x, k, baja, '<use href="#hb"/>')).join(''))).join('')}</g>`

  if (mueveW) reglas.push(pasoC('xw', `transform:translateY(${Wa.toFixed(2)}px)`), pasoC('xc', `transform:scaleY(${((1000 - Wa) / (1000 - W)).toFixed(4)})`))
  const opFarol = (e: number) => (0.04 + 0.96 * e).toFixed(4)
  if (mueveE) reglas.push(pasoL('xb', `opacity:${opFarol(Ea)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))
  const mueveC = s.contexto !== null && antesC !== s.contexto
  const mueveL = s.limite !== null && antesL !== s.limite
  if (mueveC && angulo(antesC) !== angulo(s.contexto)) reglas.push(pasoC('xn0', `transform:rotate(${angulo(antesC).toFixed(1)}deg)`))
  if (mueveL && angulo(antesL) !== angulo(s.limite)) reglas.push(pasoL('xn1', `transform:rotate(${angulo(antesL).toFixed(1)}deg)`))
  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))

  const ret = `style="animation-delay:${retraso()}"`

  const gotas = (x: number, desfase: number) =>
    [-24, -11, 0, 13, 26].map((dx, i) => `<circle class="go ${compas.en('go', desfase)}" cx="${f1(x + dx * 0.45)}" cy="0" r="${1.6 - (i % 2) * 0.5}" style="--dx:${f1(dx * 0.8)}px;--h:${[-13, -27, -36, -21, -15][i]}px"/>`).join('')
  // Lo que cruza la superficie se dibuja dos veces: nítido en el aire y velado bajo el agua.
  const cruza = (html: string, op = 0.5) => `<g clip-path="url(#aire)">${html}</g><g clip-path="url(#bajo)" opacity="${op}">${html}</g>`
  const delfin = (x0: number, x1: number, e: number, desfase: number) =>
    cruza(`<g transform="translate(${x0} 0) scale(${e})"><g class="dx ${compas.en('dx', desfase)}" style="--dx:${f1((x1 - x0) / e)}px"><g class="dy ${compas.en('dy', desfase)}"><g class="dr ${compas.en('dr', desfase)}"><use href="#delfin"/></g></g></g></g>`) +
    gotas(x0 + (x1 - x0) * 0.3, desfase + 0.42) + gotas(x0 + (x1 - x0) * 0.74, desfase + 1.3)
  // Con poca agua el naufragio ocupa la superficie a la derecha: los delfines saltan junto al bote.
  const [sx, sk] = Math.max(W, Wa) < 590 ? [1166, 1] : [420, 0.7]
  const saltos =
    ev === 'fugaz' ? delfin(sx, sx + 128 * sk, 0.4, 0) : ev === 'cometa' ? delfin(sx + 20 * sk, sx + 160 * sk, 0.44, 0) + delfin(sx + 70 * sk, sx + 226 * sk, 0.5, 0.3) + delfin(sx - 6 * sk, sx + 110 * sk, 0.36, 0.5) : ''
  const respiro =
    ev === 'envio'
      ? `<g transform="translate(1262 -15)scale(1.4)"><g clip-path="url(#lejana)"><g class="wl ${compas.en('wl')}"><path d="M-54 2C-44-9-18-15 8-12C24-10 30-14 35-13C36-9 48-3 58 2Z" fill="#2c4a5e"/><path d="M-46-3C-34-11-14-14 8-12C20-10.5 27-11 31-12C16-7-20-9-46-3Z" fill="#6f93a8"/></g><g class="wc ${compas.en('wc')}"><g transform="translate(26 -14)scale(.62)">${COLA_H}</g></g></g>` +
        `<g transform="translate(-34 -10)"><g class="ws ${compas.en('ws')}"><g fill="#e4f1f7" filter="url(#vaho)"><path d="M-2 0C-5-15-12-22-12-33C-15-44-4-50 3-49C9-58 23-54 24-44C27-35 17-30 13-22C8-15 4-9 2 0Z" fill-opacity=".5"/><path d="M-1-4C-3-18-5-24-3-34C4-42 14-38 13-30C10-20 3-14 1-4Z" fill-opacity=".45"/></g></g></g><path d="${lente(0, 1, 74, 1.6)}${lente(20, 5, 48, 1)}" fill="#bfe0ec" fill-opacity=".35"/></g>`
      : ''
  const arriba = Math.min(Wa, W - 90)
  const mojado =
    ev === 'compacta'
      ? `<linearGradient id="mojadoY" x1="0" y1="${f1(arriba)}" x2="0" y2="${f1(W + 40)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050915" stop-opacity="0"/><stop offset=".2" stop-color="#050915" stop-opacity=".45"/><stop offset=".85" stop-color="#050915" stop-opacity=".6"/><stop offset="1" stop-color="#050915" stop-opacity="0"/></linearGradient><g clip-path="url(#ccasco)"><g class="mo" ${ret}><rect x="1140" y="${f1(arriba)}" width="460" height="${f1(W + 40 - arriba)}" fill="url(#mojadoY)"/><g fill="#d6e6ff">${BRILLOS_MOJADO.map(
          b => `<circle cx="${b.x}" cy="${f1(arriba + 12 + b.f * (W - arriba - 12))}" r="${f1(1 + b.op * 1.6)}" fill-opacity="${b.op + 0.3}"/>`,
        ).join('')}</g></g></g><path class="cg" ${ret} d="${GOTEO.filter(([, y]) => y > arriba && y < W - 12).map(([x, y, l]) => `M${x} ${y}v${l}`).join('')}" stroke="#cfe9f2" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="9 5"/>`
      : ''
  const tiburon = ev === 'rayo' ? `<g class="ti ${compas.en('ti')}"><path d="${lente(12, 0, 34, 1.6)}" fill="#e2f3fb" fill-opacity=".5"/></g>${cruza(`<g class="ti ${compas.en('ti')}"><g transform="translate(0 11)scale(.62)"><use href="#tiburon"/></g></g>`, 0.8)}` : ''

  const sector = ev === 'aprueba' || ev === 'reprueba' ? SECTOR[ev] : null
  if (sector) reglas.push(CSS_SECTOR)
  const luces =
    (sector ? `<g class="sc" ${ret}><circle cx="-45.2" cy="-69.7" r="70" fill="url(#sector)"/><path d="${ev === 'aprueba' ? 'M-45.2-73H-42V-66.4H-45.2Z' : 'M-48.4-73H-45.2V-66.4H-48.4Z'}" fill="${sector}"/><path d="${lente(-46, 1, 60, 3)}" fill="${sector}" fill-opacity=".35"/></g>` : '') +
    luzEspera(s, ahoraMs, reglas, `translate(${FAROL.join(' ')})`, 165, `<path d="M-3.4-5.8H3.4V4.8H-3.4Z" fill="${AMBAR}"/><path d="M-1.4-4H1.4V3H-1.4Z" fill="#fff0cc"/><path d="${lente(6, 52, 70, 3)}" fill="${AMBAR}" fill-opacity=".5"/><path d="M4 28C30 38 70 36 118 30L116 44C80 48 30 50 12 44Z" fill="${AMBAR}" fill-opacity=".2"/>`)
  const farol = `<g class="xb" opacity="${opFarol(E)}"><g class="lp" style="${fase(3.2, 1, 0, 2)}"><circle cy="-52" r="40" fill="url(#farol)"/><path d="M-2.6-55.5h5.2v7h-5.2Z" fill="#ffe7a8"/></g></g>`
  const boya = `<g transform="translate(${BX} 0)"><g class="bo" style="${fase(5, 1, 0, 2)}"><path d="M-15 0H15Q15 6 10 10Q0 15-10 10Q-15 6-15 0Z" fill="#241f2c"/><path d="M-15 0L-13.6-7Q0-12 13.6-7L15 0Z" fill="#7a2a30"/><path d="M-15 0L-13.6-7Q-8-10-2-11V0Z" fill="#b04a50"/><path d="M-11-9L-4-46M11-9L4-46M0-11V-46" stroke="#1c1a24" stroke-width="2.4"/><path d="M-9.4-18L8.6-27L6.8-33.6L-6.2-33.6L-9.4-18Z" fill="#7a2a30"/><path d="M-9.4-18L-6.2-33.6H-1V-22.2Z" fill="#b04a50"/><path d="M-7-46H7V-48.4H-7Z" fill="#1c1a24"/><path d="M-3-56h6v8h-6Z" fill="#3b3226"/><path d="M-4-56H4L2.4-59.4H-2.4Z" fill="#1c1a24"/><path d="M0-59V-79" stroke="#1c1a24" stroke-width="1.6"/><circle cy="-66" r="4.2" fill="#15131c"/><circle cy="-76" r="4.2" fill="#15131c"/><path d="M-3-68.6a4.2 4.2 0 0 1 3-1.6M-3-78.6a4.2 4.2 0 0 1 3-1.6" stroke="#6d7f96" stroke-width=".9" fill="none"/>${farol}</g></g>`
  const cabos = `<g class="xw" ${posAgua} fill="none"><path d="M${BX} 12C${BX + 10} 90 ${BX - 14} 190 ${BX + 6} 330C${BX + 14} 420 ${BX - 6} 520 ${BX} 640" stroke="#101c28" stroke-width="2.2" stroke-dasharray="3.4 1.8"/><path d="M297-10C277 60 266 180 252 330C244 440 238 540 234 640" stroke="#a99a74" stroke-width="1.3"/></g>`

  const velo = (espera: boolean, calma: boolean) => (espera ? 0 : calma ? 0.3 : 1)
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (veloAhora !== veloAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xz', `opacity:${veloAntes}`))
  const conVelo = (html: string) => (veloAhora === 1 && veloAntes === 1 ? html : `<g class="xz" opacity="${veloAhora}">${html}</g>`)

  const bote = `<g class="xw" ${posAgua}>${escenaClawd(s, ahoraMs, ev, reglas, fase, gotas, compas, luces)}</g>`
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const glints = (g: number) => `<path class="gl" d="${BRILLOS_LUNA[g]}" style="${fase(2.6 + g * 1.3, 1, g * 1.1, 2)}"/>`

  return acortar(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${DEFS_BOTE}${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}${sector ? `<radialGradient id="sector"><stop offset="0" stop-color="${sector}" stop-opacity=".85"/><stop offset=".22" stop-color="${sector}" stop-opacity=".3"/><stop offset="1" stop-color="${sector}" stop-opacity="0"/></radialGradient>` : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#040815"/><stop offset=".45" stop-color="#091831"/><stop offset=".85" stop-color="#153453"/><stop offset="1" stop-color="#1f4866"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a5876" stop-opacity="0"/><stop offset="1" stop-color="#2a5876" stop-opacity=".85"/></linearGradient>
<linearGradient id="plano" x1="0" y1="${-HZ}" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b5975"/><stop offset=".3" stop-color="#1b4460"/><stop offset="1" stop-color="#0c2b43"/></linearGradient>
<linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23809b"/><stop offset=".14" stop-color="#196a86"/><stop offset=".5" stop-color="#0f4a66"/><stop offset="1" stop-color="#08263c"/></linearGradient>
<linearGradient id="cresta" x1="0" y1="-10" x2="0" y2="30" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4fb0c6"/><stop offset=".45" stop-color="#2c8da8"/><stop offset=".65" stop-color="#23809b"/><stop offset="1" stop-color="#23809b" stop-opacity="0"/></linearGradient>
<linearGradient id="velo" x1="0" y1="0" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c7590" stop-opacity=".46"/><stop offset=".45" stop-color="#0d4a68" stop-opacity=".42"/><stop offset="1" stop-color="#05202f" stop-opacity=".74"/></linearGradient>
<radialGradient id="claro" cx="330" cy="0" r="620" gradientUnits="userSpaceOnUse" gradientTransform="matrix(1 0 0 .6 0 0)"><stop offset="0" stop-color="#8fe0e6" stop-opacity=".36"/><stop offset=".45" stop-color="#5cc3d2" stop-opacity=".12"/><stop offset="1" stop-color="#5cc3d2" stop-opacity="0"/></radialGradient>
<linearGradient id="rayo" x1="0" y1="0" x2="0" y2="580" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d6f7fb" stop-opacity=".12"/><stop offset=".12" stop-color="#cdf4fa" stop-opacity=".3"/><stop offset=".55" stop-color="#a6e4ee" stop-opacity=".12"/><stop offset="1" stop-color="#a6e4ee" stop-opacity="0"/></linearGradient>
<linearGradient id="arena" x1="0" y1="764" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3f7486" stop-opacity="0"/><stop offset=".16" stop-color="#3f7081" stop-opacity=".9"/><stop offset=".22" stop-color="#3c6a7a"/><stop offset=".55" stop-color="#2a4d5d"/><stop offset="1" stop-color="#0f2430"/></linearGradient>
<linearGradient id="nubeg" x1="0" y1="-190" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-opacity="1"/><stop offset=".45" stop-opacity=".85"/><stop offset="1" stop-opacity="0"/></linearGradient>
<linearGradient id="escama" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3f52"/><stop offset=".5" stop-color="#437a90"/><stop offset="1" stop-color="#a5cdd6"/></linearGradient>
<clipPath id="aire"><rect y="-300" width="1600" height="302"/></clipPath>${ev === 'envio' ? '<clipPath id="lejana"><rect x="-90" y="-120" width="190" height="121"/></clipPath><filter id="vaho" x="-.9" y="-.5" width="2.8" height="2"><feGaussianBlur stdDeviation="3.8"/></filter>' : ''}
<radialGradient id="brillo"><stop offset=".1" stop-color="#c8fff0"/><stop offset=".2" stop-color="#6fffd8" stop-opacity=".5"/><stop offset="1" stop-color="#6fffd8" stop-opacity="0"/></radialGradient>
${extras ? '<radialGradient id="candil"><stop offset="0" stop-color="#f6ffe0" stop-opacity=".95"/><stop offset=".06" stop-color="#e2ffd9" stop-opacity=".55"/><stop offset=".25" stop-color="#b4f5d6" stop-opacity=".26"/><stop offset=".6" stop-color="#8fe6d6" stop-opacity=".08"/><stop offset="1" stop-color="#8fe6d6" stop-opacity="0"/></radialGradient>' : ''}<radialGradient id="farol"><stop offset="0" stop-color="#ffd07a" stop-opacity=".8"/><stop offset=".3" stop-color="#ffc060" stop-opacity=".22"/><stop offset="1" stop-color="#ffc060" stop-opacity="0"/></radialGradient>
<radialGradient id="lunaHalo"><stop offset="0" stop-color="#e8f2ff" stop-opacity=".55"/><stop offset=".14" stop-color="#cfe2f8" stop-opacity=".26"/><stop offset=".34" stop-color="#a9c8ea" stop-opacity=".12"/><stop offset=".65" stop-color="#8fb6de" stop-opacity=".04"/><stop offset="1" stop-color="#8fb6de" stop-opacity="0"/></radialGradient>
<radialGradient id="cirro" cx="${LUNA[0]}" cy="${LUNA[1]}" r="760" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#dbe8f6" stop-opacity=".5"/><stop offset=".25" stop-color="#9fbcd8" stop-opacity=".26"/><stop offset="1" stop-color="#6f93b8" stop-opacity=".05"/></radialGradient>
${defsLuna('#f3ecd9', '#dfd6bd')}
<radialGradient id="esmalte" cx=".4" cy=".34" r=".75"><stop offset="0" stop-color="#e2dcc0"/><stop offset=".55" stop-color="#c3bb9d"/><stop offset="1" stop-color="#8a8570"/></radialGradient>
<filter id="difuso" filterUnits="userSpaceOnUse" x="-100" y="-20" width="1800" height="760"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="suave" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.2"/></filter>
<filter id="cirr" x="-.1" y="-.2" width="1.2" height="1.4" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="9 4.5"/></filter><filter id="bco" x="-.1" y="-.2" width="1.2" height="1.4" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="4 2.6"/></filter><filter id="nube" x="-.2" y="-1" width="1.4" height="3"><feGaussianBlur stdDeviation="6"/></filter>
<path id="pez" d="${PEZ}"/><path id="peq" d="${PEZ}" transform="scale(.76)"/>${ev === 'fugaz' || ev === 'cometa' ? `<g id="delfin">${animal(DELFIN)}</g>` : ''}${ev === 'rayo' ? `<g id="tiburon">${animal(TIBURON, '#3b5464', '#1c2f3c', '#7396a6')}</g>` : ''}
<path id="hb" d="${KELPB.masa}"/><path id="pas" d="${MATA}"/>
<clipPath id="pie"><rect width="600" height="830"/></clipPath><clipPath id="bajo"><rect y="2" width="1600" height="800"/></clipPath>${ev === 'compacta' ? `<clipPath id="ccasco"><path transform="scale(.5)" d="${BARCO.masa}"/></clipPath>` : ''}
</defs><style>
.e{fill:none;stroke:#fff;stroke-linecap:round;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.nu{animation-name:nu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nu{from{transform:translateX(-40px)}to{transform:translateX(40px)}}
.gl{stroke:#f3e9c9;stroke-width:1.2;stroke-linecap:round;stroke-opacity:.5;animation-name:gl;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes gl{from{opacity:.3}to{opacity:1}}
.ol{animation-name:ol;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes ol{to{transform:translateX(400px)}}
.ry{transform-origin:200px -900px;animation-name:ry;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ry{from{transform:rotate(-1.2deg)}to{transform:rotate(1.2deg)}}
.pl{animation-name:pl;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes pl{0%,100%{opacity:.25;transform:translate(0,0)}50%{opacity:1;transform:translate(6px,-10px)}}
.bu{fill:#8fd0f0;fill-opacity:.08;stroke:#a8dcff;stroke-opacity:.45;animation-name:bu;animation-timing-function:ease-in;animation-iteration-count:infinite}@keyframes bu{0%{transform:translate(0,0);opacity:0}8%{opacity:1}92%{opacity:1}100%{transform:translate(var(--dx),${(Wb - FONDO + 90).toFixed(2)}px);opacity:0}}
.nd,.ni{animation-timing-function:linear;animation-iteration-count:infinite}.nd{animation-name:nd}.ni{animation-name:ni}@keyframes nd{from{transform:translateX(-260px)}to{transform:translateX(1860px)}}@keyframes ni{from{transform:translateX(1860px)}to{transform:translateX(-260px)}}
.al{transform-origin:0 300px;animation-name:al;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes al{from{transform:skewX(-1.4deg)}to{transform:skewX(1.4deg)}}
.bo{animation-name:bo;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes bo{from{transform:translateY(-1.5px) rotate(-3deg)}to{transform:translateY(1.5px) rotate(3.5deg)}}
.ro{transform-origin:0 112px;animation-name:ro;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ro{from{transform:rotate(-13deg)}to{transform:rotate(13deg)}}
.lp{animation-name:lp;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes lp{from{opacity:.6}to{opacity:1}}
.hz{animation-name:hz;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes hz{from{transform:scaleX(1)}to{transform:scaleX(-1)}}
.de{opacity:0;animation-name:de;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes de{0%,18%{opacity:0}25%{opacity:1}32%,100%{opacity:0}}
.cg{opacity:0;animation:cg 3.5s ease-in 1 both}@keyframes cg{0%,40%{opacity:0;transform:none}48%{opacity:.8}86%,100%{opacity:0;transform:translateY(46px)}}
.mo{opacity:0;animation:mo 3.5s linear 1 both}@keyframes mo{0%{opacity:0}9%,60%{opacity:1}86%,100%{opacity:0}}
.me{font:700 10.5px Bahnschrift,'Segoe UI',system-ui,sans-serif;letter-spacing:1.5px;fill:#f0dcae;text-anchor:middle}.mv{font:700 21px Bahnschrift,'Segoe UI',system-ui,sans-serif;fill:#231d17;text-anchor:middle}
${compas.css(CSS_COMPAS + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}
<circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="420" fill="url(#lunaHalo)"/><g transform="translate(${LUNA[0]} ${LUNA[1]})">${discoLunar(30, '#736b58')}</g>
<g class="nu" style="${fase(140, 1, 0, 2)}"><g fill="url(#cirro)" filter="url(#cirr)">${[CIRROS.velo, CIRROS.claro, CIRROS.denso].map(d => `<path d="${d}" fill-opacity=".52"/>`).join('')}</g></g>
<g class="xw" ${posAgua}>
<g transform="translate(0 ${2 - HZ})" filter="url(#bco)">${tono(NUBES.masa, '#27455f')}${tono(NUBES.luz, '#3a5d7c')}${tono(NUBES.filo, '#7395b1')}</g><rect x="0" y="${-HZ - 100}" width="1600" height="100" fill="url(#bruma)"/>
${tono(COSTA.masa, '#214a66')}${tono(COSTA.sombra, '#1b3f59')}<rect x="-10" y="${-HZ}" width="1620" height="${HZ + 16}" fill="url(#plano)"/>
<path d="${ESTELAS}" stroke="#a9d2ea" stroke-opacity=".1" stroke-width="1.3" stroke-linecap="round"/><path d="${lente(LUNA[0], -HZ / 2, 60, 18)}" fill="#e8e2c8" fill-opacity=".12" filter="url(#nube)"/><g filter="url(#suave)">${glints(0)}${glints(1)}</g>${respiro}
<g class="xc" style="transform-origin:0 12px"><rect x="-10" y="12" width="1620" height="${(1000 - W).toFixed(2)}" fill="url(#agua)"/></g>
<g class="ol" style="${fase(11, K_TRABAJO)}"><path d="${OLA}V30H-400z" fill="url(#cresta)"/></g><rect x="0" y="6" width="1600" height="380" fill="url(#claro)"/></g>
${bosque(0)}${tono(LEJOS.masa, '#165469')}${lejanos}${bosque(1)}${PENON_H}${cabos}
<rect x="0" y="764" width="1600" height="236" fill="url(#arena)"/>${tono(ARENA.valle, '#0b2634', 0.24)}${tono(ARENA.cresta, '#a9d8da', 0.14)}
<g clip-path="url(#pie)"><g class="xw" ${posAgua}>${mece(0, planta(60, 1, 14, KELP_H))}</g></g>${PIEDRAS_H}${BARCO_H}<g fill="#31604f">${PASTO.map(([x, y, k]) => `<use href="#pas" transform="translate(${x} ${y})scale(${k})"/>`).join('')}</g>${mojado}
<g class="xw" ${posAgua}><g class="ol" style="${fase(11, K_TRABAJO)}"><path d="${OLA}V700H-400z" fill="url(#velo)"/><path d="${OLA}" transform="translate(0 1.2)" fill="none" stroke="#b5ecf4" stroke-opacity=".55" stroke-width="2.4"/></g><g clip-path="url(#bajo)"><g class="ry" style="${fase(30, 1, 0, 2)}" filter="url(#difuso)">${RAYOS}</g></g></g>
<g fill="url(#brillo)">${conVelo(plancton)}</g>${cercanos}${conVelo(burbujas)}${candil}<g class="xw" ${posAgua}>${boya}${saltos}${tiburon}</g>${bote}
<g class="ind">${TABLERO_H}${manometro(64, etq.contexto, s.contexto, antesC, s.contextoTxt, 0, mueveC, fundeC)}${manometro(194, etq.limite, s.limite, antesL, s.limiteTxt, 1, mueveL, fundeL)}</g>
</svg>`)
}
