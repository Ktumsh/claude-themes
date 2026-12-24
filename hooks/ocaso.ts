import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, cuadrilla, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, retrasoTarea, sombra, zetas, type P, type Tarea } from './clawd.ts'
import { azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, tiempoDe, TRANS_MS, transcurrido, unCompas, unidad, type Compas, type Estado } from './comun.ts'
import { CERCA, CRESTA, ESTELA, ESTRELLAS, LEJOS, LETRERO, MATAS, MEDIO, NUBES, PALMAS, POLVO, POZA, RIZOS, SECA as MUSTIA } from './ocaso-relieve.ts'

const { n } = azar(83)
const f1 = (v: number) => +v.toFixed(1)
const o3 = (v: number) => +v.toFixed(3)
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mz = (a: string, b: string, t: number) => { const q = hex(b); return '#' + hex(a).map((v, i) => Math.round(v + (q[i]! - v) * t).toString(16).padStart(2, '0')).join('') }

// Sombra [arriba, abajo] y cinco tonos de luz de cada capa, al comienzo y al final del ocaso.
type Par = [string, string]
interface Tinte { r: typeof LEJOS; sombra: Par; sombraB: Par; lee: [string, number]; luz: string[]; luzB: string[]; y: P; foco: string[] }
const CAPAS: Record<'l' | 'm' | 'c', Tinte> = {
  l: { r: LEJOS, sombra: ['#74375a', '#8c4258'], sombraB: ['#54203c', '#6e2438'], lee: ['#54254a', 0.5], luz: ['#8c4760', '#ac5a66', '#c66c68', '#dc8268', '#ee9c6e'], luzB: ['#5c2038', '#7a2a3c', '#963640', '#b44440', '#d05444'], y: [566, 640], foco: ['f1', 'f1', 'f1'] },
  m: { r: MEDIO, sombra: ['#5c2c5a', '#6a3050'], sombraB: ['#3e1a42', '#4c1a34'], lee: ['#40194a', 0.35], luz: ['#6c3450', '#94485a', '#b8605a', '#dc8660', '#f6b074'], luzB: ['#421836', '#521e38', '#6e2638', '#a43a3c', '#e2583e'], y: [380, 700], foco: ['f1', 'f1', 'f1'] },
  c: { r: CERCA, sombra: ['#452344', '#2c1630'], sombraB: ['#2e1232', '#1c0b20'], lee: ['#260f30', 0.5], luz: ['#5a2a40', '#874548', '#a65b4a', '#cc7e52', '#f2ac68'], luzB: ['#34122e', '#421830', '#5a2030', '#8e3232', '#d8523a'], y: [630, 1010], foco: ['f4', 'f3', 'f2'] },
}
type Id = keyof typeof CAPAS
const IDS = Object.keys(CAPAS) as Id[]
const NIV = CERCA.luz.length - 1
const SECA = POZA.agua.length - 1

const HZ = 604
const R_SOL = 27
const t9 = (c: number) => Math.min(1, c / 0.9)
const solEn = (c: number): P => [262 + (40 * c) / 0.9, 330 + ((HZ - 330) * c) / 0.9]
// Cerca del horizonte la refracción achata el disco.
const achate = (c: number) => o3(1 - 0.12 * Math.max(0, (Math.min(1, c / 0.9) - 0.72) / 0.28) ** 1.5)
const estrellasDe = (c: number) => Math.round(ESTRELLAS.length * Math.min(1, Math.max(0, (c - 0.25) / 0.6)))

const PALMERAS: { m: 'a' | 'b'; x: number; y: number; e: number; s: number; u: number; dur: number; d: number }[] = [
  { m: 'b', x: 1462, y: 728, e: 0.88, s: -1, u: 0.7, dur: 6.2, d: 3.7 },
  { m: 'a', x: 1384, y: 726, e: 1.06, s: 1, u: 0.9, dur: 7.4, d: 0 },
  { m: 'b', x: 1300, y: 732, e: 1, s: 1, u: 0.8, dur: 6.6, d: 2.1 },
  { m: 'a', x: 1552, y: 748, e: 0.98, s: -1, u: 0.95, dur: 7, d: 5 },
]
const PASTO_ATRAS = [[1, 1250, 738, 0.85], [0, 1334, 729, 0.85], [1, 1356, 728, 0.9], [0, 1426, 728, 0.85], [1, 1502, 734, 1.1]]
const PASTO = [[0, 1288, 736, 0.66], [1, 1318, 735, 0.75], [1, 1398, 731, 0.75], [1, 1472, 733, 0.75], [0, 1536, 755, 0.95], [1, 1574, 757, 1.15], [0, 1580, 806, 1.3], [1, 1552, 818, 1.15], [1, 1304, 739, 0.6], [1, 1378, 733, 0.6], [0, 352, 886, 0.62], [1, 380, 893, 0.6]]
const pasto = (ms: number[][]) => ms.map(([i, x, y, e]) => `<use href="#j${i}" transform="translate(${x} ${y}) scale(${e! / 2})"/>`).join('')
const VERDE = ['#1c2424', '#44542e', '#a6a650'], OCRE = ['#2c1a1c', '#6a4428', '#c89450'], NOCHE = ['#251122', '#3a1a28', '#a8502e'], CORTEZA = ['#2a1820', '#5e3830', '#c07e50']
// Un punto del suelo corrido t unidades en contra del sol.
const enSuelo = (sx: number, sy: number, t: number): P => { const z = 56000 / (sy - 600), w = z - t * 0.53; return [f1(800 + (1400 * (((sx - 800) * z) / 1400 + t * 0.848)) / w), f1(600 + 56000 / w)] }
const SOMBRAS = PALMERAS.map(({ x, y, e }) => { const [a, b] = [enSuelo(x, y, 34), enSuelo(x, y, 70)]; return `M${x - 5 * e} ${y - 2}L${a[0]} ${a[1] - 2}L${b[0]} ${b[1] - 3}V${b[1] + 5}L${a[0]} ${a[1] + 3}L${x} ${y + 4}Z` }).join('')
const lente = (x: number, y: number, w: number, h = 1.6) => `M${x - w} ${y}Q${x} ${y - h} ${x + w} ${y}Q${x} ${y + h} ${x - w} ${y}Z`
const DESTELLOS = [[1338, 780, 24], [1384, 767, 30], [1356, 794, 18], [1484, 774, 28], [1454, 796, 22], [1408, 812, 26]].map(([x, y, w]) => lente(x!, y!, w!)).join('')

const K_VIENTO = 2.4
// Arena que el viento arranca de las crestas: capa, x, y, escala; las dos primeras se ven también en reposo.
const PLUMAS = ([['m', 1452, 372, 1.1], ['c', 236, 656, 1], ['m', 1330, 446, 0.9], ['m', 110, 542, 0.8], ['c', 288, 694, 0.8], ['c', 1040, 652, 1], ['c', 1130, 672, 0.8], ['c', 1400, 662, 0.8]] as [Id, number, number, number][]).map(([capa, x, y, e], i) => ({ capa, x, y, e, base: i < 2, dur: n(3.4, 5.2), d: n(0, 6) }))
const RACHAS = [[60, 846, 1.5], [470, 930, 1.9], [880, 868, 1.6], [1210, 936, 1.8]].map(([x, y, e]) => ({ x: x!, y: y!, e: e!, dur: n(2.6, 3.8), d: n(0, 4) }))

const REPOSO: P = [1226, 782]
const FAROL: P = [1342, 746]
const LAMPARA: P = [FAROL[0] + 15.5, FAROL[1] - 57.8]
const FAROL_D = `<ellipse cx="4" cy="1" rx="14" ry="3" fill="#1a0a1c" opacity=".6"/><path d="M-1.6 1L-.9-58C-.8-67 9-68 12.4-61L11-60.2C8.4-65 1.2-64.4 1.1-57.6L1.8 1Z" fill="#1d0f18"/><path d="M-1.6 1L-.9-58C-.8-62 1.2-64.6 4-65.2C1.6-63.6.4-61 .3-57.6L-.2 1Z" fill="#9a5a40"/><path d="M11.4-60.6h1v4h-1ZM11.9-57.4L16.6-51.4H7.2ZM7.4-37.6h9l1 2.2H6.4Z" fill="#2a1620"/><path d="M8-51.4H15.8L16.6-37.6H7.2Z" fill="#5a3034"/>`
const FAROL_R = '<path d="M8-51.4H9.2L8.6-37.6H7.2ZM11.4-51.4h1v13.8h-1ZM14.8-51.4h1L16.6-37.6h-1.4Z" fill="#2a1620"/>'
const VIDRIO = 'M8-51.4H15.8L16.6-37.6H7.2Z'

// Clawd levanta un castillo de arena con un balde: [fracción, x, y, giro] del balde, en celdas.
const U = 3
const UA = 2.3
const D_TAREA = 14
const BALDE: [number, number, number, number][] = [
  [0, 18, 8.4, 0], [0.04, 18, 8.4, 0], [0.08, 17.6, 3, 0], [0.13, 21.6, 4, 180], [0.15, 21.6, 8.4, 180], [0.185, 21.6, 8.4, 180], [0.215, 21.6, 4.4, 180], [0.25, 18.4, 3.6, 0], [0.29, 18, 8.4, 0], [0.32, 18, 8.4, 0],
  [0.36, 18.4, 3, 0], [0.41, 25.4, 3.6, 180], [0.435, 25.4, 8.4, 180], [0.465, 25.4, 8.4, 180], [0.495, 25.4, 4, 180], [0.535, 18.4, 3, 0], [0.57, 18, 8.4, 0], [0.6, 18, 8.4, 0],
  [0.64, 18.4, 1, 0], [0.68, 23.5, 0.8, 180], [0.7, 23.5, 5.2, 180], [0.73, 23.5, 5.2, 180], [0.755, 23.5, 0.8, 180], [0.8, 18, 8.4, 0], [1, 18, 8.4, 0],
]
const TORRES: [number, number, number][] = [[21.6, 10, 0.17], [25.4, 10, 0.45], [23.5, 6.7, 0.715]]
const T_BANDERA = 0.775, T_VIENTO = 0.93
const enBalde = (f: number) => { const k = Math.max(1, BALDE.findIndex(p => p[0] > f)), [a, b] = [BALDE[k - 1]!, BALDE[k]!], u = (f - a[0]) / (b[0] - a[0]); return a.map((v, i) => f1(v + (b[i]! - v) * u)) }
const pon = ([, x, y, g]: number[]) => `transform:translate(${x}px,${y}px)rotate(${g}deg)`
const pc = (v: number) => `${+(v * 100).toFixed(1)}%`
const torre = ([x, y]: [number, number, number] | number[]) => `<path d="M${x! - 1.7} ${y}L${x! - 1.4} ${y! - 3.3}V${y! - 4}H${x! - 0.7}V${y! - 3.4}H${x! - 0.3}V${y! - 4}H${x! + 0.4}V${y! - 3.4}H${x! + 0.8}V${y! - 4}H${x! + 1.4}V${y! - 3.3}L${x! + 1.7} ${y}Z" fill="#d79a62"/><path d="M${x! + 0.3} ${y}L${x! + 0.4} ${y! - 4}V${y! - 3.4}H${x! + 0.8}V${y! - 4}H${x! + 1.4}V${y! - 3.3}L${x! + 1.7} ${y}Z" fill="#94543c"/>`
const BANDERIN = '<path d="M23.3 3V-1H23.7V3Z" fill="#3a1c20"/><path d="M23.7-1L26.4 0L23.7 1Z" fill="#f2c14e"/>'
const BALDE_D = '<path d="M-1.8-1.5Q0-4.2 1.8-1.5" fill="none" stroke="#d8c0a0" stroke-width=".4"/><path d="M-2-1.6H2L1.5 1.6H-1.5Z" fill="#c8473c"/><path d="M.5-1.6H2L1.5 1.6H.5Z" fill="#7c2630"/><path d="M-2-1.6H2V-.9H-2Z" fill="#ee8468"/>'
const CSS_TAREA =
  `.ktb,.ktc,.ktf,.ktv,.kt0,.kt1,.kt2{animation:ktb ${D_TAREA}s linear infinite}@keyframes ktb{${BALDE.map(p => `${pc(p[0])}{${pon(p)}}`).join('')}}` +
  TORRES.map(([, , t], i) => `.kt${i}{animation-name:kt${i}}@keyframes kt${i}{0%,${pc(t)},98.5%,100%{opacity:0}${pc(t + 0.001)},98.4%{opacity:1}}`).join('') +
  `.ktf{animation-name:ktf;transform-origin:23.5px 3px}@keyframes ktf{0%,${pc(T_BANDERA)},98.5%,100%{transform:scale(0)}${pc(T_BANDERA + 0.015)}{transform:scale(1.25)}${pc(T_BANDERA + 0.03)},98.4%{transform:none}}` +
  `.ktv{animation-name:ktv;transform-origin:23.5px 10px}@keyframes ktv{0%,${pc(T_VIENTO)}{opacity:1;transform:none}98%{opacity:0;transform:translate(3px,0)scale(1.25,.1)}99%{opacity:0;transform:none}99.5%,100%{opacity:1;transform:none}}` +
  '.ktc{animation-name:ktc;transform-origin:8.5px 10px}@keyframes ktc{0%,8%{transform:none}14%,19%{transform:rotate(6deg)}25%,36%{transform:none}42%,47%{transform:rotate(7deg)}54%,63%{transform:none}69%,73%{transform:rotate(4deg)scale(1,1.05)}80%{transform:none}82.5%{transform:translateY(-2.4px)}85%{transform:scale(1.05,.92)}87.5%{transform:translateY(-2.4px)}90%,100%{transform:none}}'

const SALIDA = 1690
const CAMELLO = {
  cuerpo: 'M-7.6-16.4C-7-18.2-5.6-18.6-4.2-19.6C-2.6-23 1.6-23.4 3.4-20.4C4.4-19.2 5.6-19.4 6.6-18.8C8.6-17.6 9.6-14.6 11.4-14.4C12.8-14.3 13.4-17.6 14.8-18.3C15.6-18.7 17.2-18.2 18.4-17.6C19.3-17.2 19.8-16.6 19.4-16.1C18.8-15.6 17.2-15.7 16.2-15.5C14.8-15.2 13.6-13.2 12.4-12.2C10.8-11 8.4-11.6 6.8-10.6C6-10 5-9.4 4-9.8C1.5-10.6-2.5-10.6-4.8-10.8C-6.6-11-8.2-12.4-8.3-14.2C-8.3-15.2-8-16-7.6-16.4ZM-7.9-16C-8.6-14-8.6-11.8-8.4-10.4L-8.9-9.4L-8-9.6C-7.9-11.8-7.8-14-7.4-15.8Z',
  mano: 'M-.9-12.5H.8C.9-9.5.6-7.5.62-6.2C.8-5.6.75-5 .48-4.5L.36-1.3C.5-.6 1.2-.3 1.5 0H-1C-.7-.4-.48-.8-.46-1.3L-.5-4.5C-.72-5-.75-5.6-.6-6.2C-.75-8-1.1-10-.9-12.5Z',
  pata: 'M-1.8-13H1.4C1.3-10 .9-8.2.55-6.4L.42-1.3C.56-.6 1.2-.3 1.5 0H-1C-.7-.4-.5-.8-.48-1.3L-.62-4.4C-1.1-4.9-1.15-5.8-1-6.6C-1.5-8.8-2-10.6-1.8-13Z',
  jinete: 'M-2.2-21.6C-1.8-23.4-1.6-25.4-1-27.2C-.7-27.9-.3-28.2 0-28.3C-.5-28.8-.5-30.4.6-30.7C1.6-30.9 2-30 1.9-29.2C1.9-28.8 1.7-28.5 1.5-28.3C1.9-27.9 2.2-27.2 2.3-26.5C2.8-25.6 3.4-25 3.6-24.6C3.4-24.3 2.9-24.4 2.5-24.3C2.4-24 2.5-23.6 2.8-23.5C3.3-23.4 3.8-23.3 4-23C4.3-22.2 4.5-21 4.6-20L4.9-19.7L4.2-19.6C3.9-20.8 3.4-21.9 3-22.4C2-22.6 0-22.4-1-22C-1.6-21.7-2-21.5-2.2-21.6ZM3.5-24.8Q11-19.6 18.6-17L18.5-16.6Q11-19.1 3.4-24.4Z',
  carga: 'M-7-17.6C-7.6-20.4-5.2-21.8-2.4-21.4L-1.9-19.4C-2.8-17.4-5.4-16.8-7-17.6ZM-5.4-17.4C-5.8-15.6-5.6-14-5-13.2C-4.2-13.6-3.8-15.4-4-17.6Z',
}
const BROTE = '<ellipse cx="-8" cy="10.4" rx="5.4" ry="1.2" fill="#5c3226"/>'
const HOJAS = '<path d="M-8 10.4Q-8.4 5-14.4 3.4M-8 10.4Q-8.6 3-11.4-.6M-8 10.4Q-7.6 2.4-5.4-.8M-8 10.4Q-7 5.6-1.8 4.2M-8 10.4Q-11 8-15 8.4" fill="none" stroke="#8fa04e" stroke-width="1.3" stroke-linecap="round"/><path d="M-8 10.4Q-8.2 5-8.2 .4" stroke="#66703e" stroke-width="1.2" stroke-linecap="round"/>'
const MESA = '<path d="M-14.4 7V10.8H-13V7ZM-5.4 7V10.8H-4V7Z" fill="#5a2e22"/><ellipse cx="-9.2" cy="6.8" rx="7.4" ry="1.6" fill="#a8663a"/><ellipse cx="-9.2" cy="6.4" rx="7.4" ry="1.5" fill="#d9a04f"/><path d="M-13.4 3.8H-10.8L-11.2 6.6H-13ZM-7.6 3.8H-5L-5.4 6.6H-7.2Z" fill="#cfe3d6" fill-opacity=".85"/><path d="M-13.2 5H-11L-11.2 6.6H-13ZM-7.4 5H-5.2L-5.4 6.6H-7.2Z" fill="#c9722c"/>'
const TAREAS: Tarea[] = [
  {
    sitio: [1300, 872],
    ciclo: 5,
    cabeza: [16.5, -11],
    carga: BROTE + HOJAS,
    faena: `<ellipse class="wb yb0" opacity="0" cx="-8" cy="10.6" rx="7.4" ry="1.7" fill="#8e4a55"/>${BROTE}<g class="wa yb0">${HOJAS}</g>`,
    mano: '<g class="wc yb0"><g id="yt0"><path d="M-2.6 1.6C-4.8 2.6-5 7.6-2.4 9.4H2C4.6 7.6 4.4 2.6 2.2 1.6L2.6-1H-3Z" fill="#c9743f"/><path d="M.6 9.4H2C4.6 7.6 4.4 2.6 2.2 1.6L2.6-1H1.2C2 3 2.2 6.4 .6 9.4Z" fill="#8a4426"/><path d="M-3.4-1.6H3V-.4H-3.4ZM-4.3 4.4H3.9V5.4H-4.3Z" fill="#eab16a"/></g></g>',
    efecto: '<path class="wd yb0" transform="scale(1 0)" d="M-7.6-4H-6.6V8H-7.6Z" fill="#cfe0ec" fill-opacity=".9"/>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,74%,100%{transform:none}24%,58%{transform:translateX(-1.4px)rotate(-7deg)}84%{transform:translateY(-2px)}92%{transform:scale(1.04,.92)}}.wc{animation-name:wc;transform-origin:0 4px}@keyframes wc{0%,8%,74%,100%{transform:none}24%{transform:translate(-1.6px,-5px)rotate(-82deg)}40%,58%{transform:translate(-1.6px,-5px)rotate(-104deg)}}.wd{animation-name:wd;transform-origin:-7.1px -4px}@keyframes wd{0%,24%{transform:scale(1,0)}30%,56%{transform:none}61%{transform:translateY(12px)scale(1,0)}62%,100%{transform:scale(1,0)}}.wb{animation-name:wb;transform-origin:-8px 10.6px}@keyframes wb{0%,28%{opacity:0;transform:scale(.5)}56%{opacity:.8;transform:none}76%{opacity:.6;transform:none}100%{opacity:0;transform:none}}.wa{animation-name:wa;transform-origin:-8px 10.4px}@keyframes wa{0%,100%{transform:scale(1,.84)}34%{transform:scale(1.04,.8)}62%{transform:scale(1.02,1.08)}80%{transform:none}}',
  },
  {
    sitio: [1416, 890],
    ciclo: 3.2,
    faena: '<path d="M-27 10.8C-24.6 7.2-21.8 5-19.6 5.4C-17.6 5.2-15.2 7.8-14 10.8C-17 11.8-23.6 11.8-27 10.8Z" fill="#b3704a"/><path d="M-27 10.8C-22 9.8-19.8 8.4-19.6 5.4C-17.6 5.2-15.2 7.8-14 10.8C-17 11.8-23.6 11.8-27 10.8Z" fill="#6e3a34"/><path d="M-12.6 10.6C-12.6 9-3 9-3 10.6C-3 12.6-12.6 12.6-12.6 10.6Z" fill="#050104"/><path d="M-10.8 10.8L-9.8 5.4L-11 3.8L-7.4 2.4L-7 4.4C-4.4 5.8-4 8.6-5 11.2Z" fill="#c9743f"/><path d="M-7 4.4C-4.4 5.8-4 8.6-5 11.2H-7.4C-6.4 8.8-6.4 6.6-7.8 4.6Z" fill="#8a4426"/><path d="M-10.2 7.4L-5 6.2L-4.8 7.2L-10.4 8.5Z" fill="#eab16a"/>',
    mano: '<g class="we yb1"><g id="yt1"><path d="M5-1.4L5.8-.5L-3.6 7.8L-4.4 6.9Z" fill="#b98a55"/><path d="M3.8-2.4L6.2 .2L6.9-.5L4.5-3Z" fill="#8a5f38"/><path d="M-3 5.8L-6 6.6L-10 9.8C-9.6 10.8-8.2 11.4-6.8 11.2L-3.4 9L-2.2 6.9Z" fill="#d6cfd6"/><path d="M-10 9.8C-9.6 10.8-8.2 11.4-6.8 11.2L-3.4 9L-6 9.6Z" fill="#8d8290"/></g></g>',
    efecto: '<path class="wf yb1" opacity="0" d="M-10.4 8.8C-10.2 6.6-8.4 5.4-6.8 6C-5.2 5.6-4 7-4.4 8.4C-5.8 10-8.8 10.2-10.4 8.8Z" fill="#d08a5a"/>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,8%,92%,100%{transform:none}22%,32%{transform:translateX(-1.6px)rotate(-6deg)}50%,58%{transform:rotate(7deg)}72%{transform:none}}.we{animation-name:we;transform-origin:2px 4px}@keyframes we{0%,8%,92%,100%{transform:none}22%,32%{transform:translate(-1px,.6px)rotate(-5deg)}50%{transform:rotate(44deg)}58%{transform:rotate(34deg)}74%{transform:none}}.wf{animation-name:wf}@keyframes wf{0%,31%{opacity:0;transform:translate(-2px,1px)}33%{opacity:1;transform:translate(-2px,0)}50%{opacity:1;transform:translate(1px,-9px)}60%{opacity:1;transform:translate(-7px,-11px)}72%{opacity:1;transform:translate(-12px,-3px)}75%,100%{opacity:0;transform:translate(-12px,-2px)}}',
  },
  {
    sitio: [1530, 874],
    ciclo: 4.6,
    cabeza: [17.7, -10.8],
    carga: MESA,
    faena: MESA,
    mano: '<g class="wg yb2"><g id="yt2"><path d="M-3.6 3.4C-4.4 7-2.4 8.8 .2 8.8C2.8 8.8 4.8 7 4 3.4Z" fill="#e7b45c"/><path d="M1 8.8C3.2 8.6 4.6 6.8 4 3.4H1.8C2.6 5.6 2.2 7.6 1 8.8Z" fill="#a8762c"/><path d="M-3 3.4C-2.4 1.4 2.8 1.4 3.4 3.4ZM-.4 .4H.8V2H-.4Z" fill="#f4d18a"/><path d="M-3.6 7L-7 3.4L-6 2.8L-3.6 5Z" fill="#e7b45c"/><path d="M4 4Q7.4 4.2 4 7.6" fill="none" stroke="#e7b45c" stroke-width=".8"/></g></g>',
    efecto: '<path class="wh yb2" transform="scale(1 0)" d="M-12.6-5.4H-11.7V5H-12.6Z" fill="#e08a3a"/><path class="wi yb2" opacity="0" d="M-12 2.6C-13.6 .6-10.8-.4-12.2-2.6M-6.4 2.6C-8 .6-5.2-.4-6.6-2.6" fill="none" stroke="#f6e6dc" stroke-width=".7" stroke-linecap="round"/>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,8%,76%,100%{transform:none}26%,58%{transform:translate(-1.6px,-1.6px)rotate(-5deg)}86%{transform:scale(1.04,.9)}}.wg{animation-name:wg;transform-origin:0 6px}@keyframes wg{0%,8%,76%,100%{transform:none}26%,58%{transform:translate(-1.9px,-13px)rotate(-30deg)}}.wh{animation-name:wh;transform-origin:-12.1px -5.4px}@keyframes wh{0%,26%{transform:scale(1,0)}32%,55%{transform:none}60%{transform:translateY(10.4px)scale(1,0)}61%,100%{transform:scale(1,0)}}.wi{animation-name:wi}@keyframes wi{0%,100%{opacity:.25;transform:translateY(-2px)}10%,40%{opacity:0;transform:translateY(-3px)}41%{opacity:0;transform:none}66%{opacity:.8;transform:translateY(-.6px)}}',
  },
]

const cresta = (x: number) => { const i = Math.min(CRESTA.length - 2, Math.max(0, Math.floor((x - 50) / 10))); return CRESTA[i]! + ((CRESTA[i + 1]! - CRESTA[i]!) * (x - 50 - i * 10)) / 10 }
const PASO_CAMELLO = 26
const CARAVANA = [[272, 0.86, 0, 0], [241, 0.82, 0.37, 1], [210, 0.87, 0.81, 0], [178, 0.8, 0.19, 1]].map(([x, e, d, carga]) => ({ x: x!, e: e!, d: d!, carga, y: cresta(x!) + 1, giro: (Math.atan2(cresta(x! + 8) - cresta(x! - 8), 16) * 180) / Math.PI }))
const SUBE_CARAVANA = f1(CARAVANA.reduce((a, k) => a + cresta(k.x + PASO_CAMELLO) - cresta(k.x), 0) / CARAVANA.length)

const BANDADA = [[0, 0, 1], [26, 10, 0.86], [50, 22, 0.76], [22, -15, 0.9], [48, -26, 0.72], [78, 32, 0.66], [72, -8, 0.62]].map(([x, y, e], i) => ({ x: x!, y: y!, e: e!, d: i * 0.07 }))
const AVE = 'M0 0C-3-5-8-8-14-6.6C-9-5-5-2.4-1.6 1.6L0 3L1.6 1.6C5-2.4 9-5 14-6.6C8-8 3-5 0 0Z'

const limbo = (fuera: number, dentro: number) => {
  const arco = (k: number) => Array.from({ length: 21 }, (_, j) => { const a = Math.PI * (1.06 + (0.88 * j) / 20), r = R_SOL - 0.4 + k * Math.max(0, -Math.sin(a)) ** 3; return `${f1(Math.cos(a) * r)} ${f1(Math.sin(a) * r)}` })
  return `M${arco(fuera).join('L')}L${arco(-dentro).reverse().join('L')}Z`
}
const RAYOS_SOL = [-168, -146, -121, -99, -74, -52, -28, -9].map((a, i) => { const w = [3, 5, 2.6, 4.4, 5.4, 2.8, 4.6, 3][i]!, r = [560, 640, 520, 660, 620, 700, 640, 720][i]!, q = (g: number) => `${Math.round(Math.cos((g * Math.PI) / 180) * r)} ${Math.round(Math.sin((g * Math.PI) / 180) * r)}`; return `M0 0L${q(a - w)}L${q(a + w)}Z` }).join('')

const CSS_EV: Record<string, string> = {
  fugaz: '.bv{opacity:0;animation:bv 2.7s linear 1 both}@keyframes bv{0%{opacity:0;transform:translate(1430px,540px) scale(1.5)}10%{opacity:1}80%{opacity:1}100%{opacity:0;transform:translate(1170px,210px) scale(.6)}}',
  cometa: '.gf{opacity:0;animation:gf 2.6s ease-in-out 1 both}@keyframes gf{0%{opacity:0}10%{opacity:.9}17%{opacity:.5}26%{opacity:1}60%{opacity:.85}100%{opacity:0}}.gr{opacity:0;animation:gr 2.8s ease-in-out 1 both}@keyframes gr{0%{opacity:0;transform:rotate(-3deg) scale(.7)}30%{opacity:1}62%{opacity:.8}100%{opacity:0;transform:rotate(3deg)}}',
  rayo: '.hb{opacity:0;animation:hb 2.8s 1 both}@keyframes hb{0%{opacity:0;transform:translateX(var(--x));animation-timing-function:cubic-bezier(.2,.6,.3,1)}15%{opacity:1}62%{opacity:1;transform:none}100%{opacity:0;transform:translateX(-80px)}}.ht{opacity:0;animation:ht 2.8s 1 both}@keyframes ht{0%{opacity:0}35%,62%{opacity:1}100%{opacity:0}}.hp{animation:hp 2.8s ease-in-out 1 both}@keyframes hp{0%,12%,100%{transform:none}34%,60%{transform:rotate(-8deg)}48%{transform:rotate(-5deg)}80%{transform:rotate(2deg)}}',
  envio: `.cm{opacity:0;animation:cm 3s linear 1 both}@keyframes cm{0%{opacity:0;transform:none}14%,80%{opacity:1}100%{opacity:0;transform:translate(${PASO_CAMELLO}px,${SUBE_CARAVANA}px)}}`,
  compacta: '.lv{opacity:0;animation:lv 1.5s ease-in-out 1 both}@keyframes lv{0%{opacity:0}35%{opacity:1}100%{opacity:0}}.sbl{opacity:0;animation:sbl 2.8s ease-out 1 both}@keyframes sbl{0%{opacity:0}30%{opacity:1}100%{opacity:0}}',
  aprueba: '.fz{opacity:0;animation:fz 2.6s ease-in-out 1 both}@keyframes fz{0%,100%{opacity:0}30%,58%{opacity:1}}',
  reprueba: '.fz{opacity:0;animation:fz 2.6s linear 1 both}@keyframes fz{0%,100%{opacity:0}8%,18%,38%,48%,68%,76%{opacity:1}28%,58%{opacity:.12}}',
}

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const fiesta = ev === 'cometa' || ev === 'envio'
  if (fiesta) reglas.push(CSS_FIESTA)
  if (ev === 'rayo') reglas.push(CSS_TROPIEZO)
  const evento = (html: string) => {
    if (fiesta) return `<g class="kxh ${compas.en('kxh')}">${html}</g><g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
    if (ev === 'rayo') return `<g class="kxr ${compas.en('kxr')}">${html}</g>${[-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#c98a5e"/></g>`).join('')}`
    return html
  }
  const tarea = enTarea(s)
  let castillo = '', principal: string
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA, `[class^=kt]{animation-delay:${retrasoTarea(s, ahoraMs)}!important}`)
    castillo = `<g class="ktv">${TORRES.map((t, i) => `<g class="kt${i}">${torre(t)}</g>`).join('')}<g class="ktf">${BANDERIN}</g></g>`
    principal = `<g class="ktc"><use href="#k1"/><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><use href="#ko" x="1"/></g></g><g class="ktb">${BALDE_D}</g>`
  } else {
    const para = s.tareaMs > 0 && enCurso(s.tareaMs, ahoraMs, 900)
    if (para) {
      const f = faseAlParar(s, D_TAREA)
      reglas.push(pasada(s.tareaMs, ahoraMs, 900)('kvf', 'opacity:1'), pasada(s.tareaMs, ahoraMs, 500)('kvb', pon(enBalde(f))))
      castillo = f < T_VIENTO ? `<g class="kvf" opacity="0">${TORRES.filter(t => f > t[2]).map(torre).join('')}${f > T_BANDERA ? BANDERIN : ''}</g>` : ''
    }
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const cuerpo = `<g class="ksi" transform="translate(0 ${+s.inactivo})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${s.espera ? -1 : 1}"/></g>`
    principal = `${s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'}${s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`}${s.espera ? GLOBO : ''}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}<g class="kvb" style="${pon(BALDE[0]!)}">${BALDE_D}</g>`
  }
  return figura(REPOSO, `${escala(U, sombra() + castillo)}${evento(escala(U, principal))}`) + cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, fiesta ? retrasoEvento(s, ahoraMs)() : '')
}

const CSS_FIJO = `.et{font:700 12px 'Bahnschrift','DIN Alternate','Segoe UI',sans-serif;letter-spacing:1.5px;fill:#f0d3a0}.va{font:700 25px 'Bahnschrift','DIN Alternate','Segoe UI',sans-serif;fill:#fbe6bf;text-anchor:end}
.h0{fill:var(--a)}.h1{fill:var(--b)}.h2{fill:var(--c)}
.e,.hl,.nd,.sw,.bri,.fl{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}
.e{animation-name:e}@keyframes e{from{opacity:.45}to{opacity:1}}
.hl{animation-name:hl}@keyframes hl{from{transform:scale(.93)}to{transform:scale(1.07)}}
.nd{animation-name:nd}@keyframes nd{from{transform:translateX(-22px)}to{transform:translateX(22px)}}
.sw{animation-name:sw}@keyframes sw{from{transform:rotate(-2.2deg)}to{transform:rotate(2.2deg)}}
.bri{animation-name:bri}@keyframes bri{from{opacity:.4}to{opacity:1}}
.fl{animation-name:fl;transform-origin:0 116px}@keyframes fl{from{transform:skewX(3deg)}to{transform:skewX(-7deg)}}
.pm,.ra{animation-timing-function:linear;animation-iteration-count:infinite}
.pm{animation-name:pm}@keyframes pm{0%{opacity:0;transform:scale(.3,.6)}28%{opacity:1}100%{opacity:0;transform:translate(64px,-10px) scale(1.08,1.1)}}
.ra{animation-name:ra}@keyframes ra{0%{opacity:0;transform:scaleX(.5)}30%{opacity:.6}100%{opacity:0;transform:translateX(130px)}}
`
const ESQUINA = esquina('ind', 158)
const paradas = (ps: [number, string, number?][]) => ps.map(([o, q, a]) => `<stop offset="${o}" stop-color="${q}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')
const radial = (id: string, ps: [number, string, number?][], extra = '') => `<radialGradient id="${id}"${extra}>${paradas(ps)}</radialGradient>`
const lineal = (id: string, y1: number, y2: number, ps: [number, string, number?][]) => `<linearGradient id="${id}" x1="0" x2="0" y1="${y1}" y2="${y2}" gradientUnits="userSpaceOnUse">${paradas(ps)}</linearGradient>`
const horizontal = (id: string, ps: [number, string, number?][]) => `<linearGradient id="${id}">${paradas(ps)}</linearGradient>`
const borroso = (id: string, d: string) => `<filter id="${id}" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="${d}"/></filter>`
const tres = (d: string[]) => d.map((q, i) => `<path class="h${i}" d="${q}"/>`).join('')
const DEFS =
  lineal('ca', 0, 660, [[0, '#1c0d2a'], [0.36, '#38163e'], [0.6, '#6a2648'], [0.78, '#a84444'], [0.9, '#e0743e'], [1, '#f8a452']]) +
  lineal('cb', 0, 660, [[0, '#0b0612'], [0.4, '#1c0b24'], [0.66, '#3e112e'], [0.82, '#7c1c2e'], [0.93, '#b8322a'], [1, '#d84a2e']]) +
  radial('ha', [[0, '#ffd694', 0.75], [0.16, '#ffb468', 0.42], [0.42, '#ff8e50', 0.16], [1, '#ff8e50', 0]]) +
  radial('sa', [[0, '#fffef6'], [0.8, '#fff6d8'], [1, '#ffe6aa']]) +
  radial('sb', [[0, '#ffd09c'], [0.8, '#ffa468'], [1, '#ff824c']]) +
  borroso('f1', '1') + borroso('f2', '2.2') + borroso('f3', '7') + borroso('f4', '4') + borroso('fv', '1.2 3') +
  IDS.map(id => { const e = CAPAS[id]; return `<path id="s${id}" d="${e.r.masa}"/><clipPath id="m${id}"><use href="#s${id}"/></clipPath>${lineal(`a${id}`, ...e.y, [[0, e.sombra[0]], [1, e.sombra[1]]])}${lineal(`b${id}`, ...e.y, [[0, e.sombraB[0]], [1, e.sombraB[1]]])}${lineal(`e${id}`, ...e.y, [[0, e.lee[0], e.lee[1]], [1, e.lee[0], 0.7]])}` }).join('') +
  lineal('zl', 560, 640, [[0, '#d8604e', 0.2], [1, '#e07a58', 0.6]]) + lineal('zm', 560, 700, [[0, '#c0505a', 0], [1, '#c85a5a', 0.5]]) +
  lineal('ag', 748, 836, [[0, '#f09a62'], [0.28, '#c25a60'], [0.65, '#74325e'], [1, '#40204e']]) + lineal('ab', 748, 836, [[0, '#d04a30'], [0.32, '#862434'], [1, '#26102e']]) +
  lineal('du', 128, 300, [[0, '#6e3a42'], [0.25, '#3e1c30'], [1, '#1e0c1e']]) + lineal('dv', 128, 300, [[0, '#3c1630'], [0.25, '#260e26'], [1, '#160818']]) +
  horizontal('pg', [[0, '#ffcf98', 0.85], [0.5, '#f0a878', 0.5], [1, '#e89a70', 0]]) + '' +
  `<pattern id="hi" width="6" height="5" patternUnits="userSpaceOnUse"><path d="M0 1H6" stroke="#12030c" stroke-opacity=".34" stroke-width="1.4"/></pattern>` +
  `<g id="pm"><path d="${ESTELA[0]}" opacity=".45"/><path d="${ESTELA[1]}"/></g>` +
  NUBES.map((d, i) => `<path id="n${i}" d="${d}"/>`).join('') +
  (['a', 'b'] as const).map(m => `<g id="t${m}">${tres(PALMAS[m].tronco)}</g>`).join('') +
  MATAS.map((d, i) => `<g id="j${i}"><ellipse cx="9" cy="1" rx="${[44, 58][i]}" ry="6" fill="#180a1c" opacity=".5"/>${tres(d)}</g>`).join('')

const letrero = (() => {
  const L = LETRERO, p = (d: string, f: string, o = 1) => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`
  return [
    `<g transform="scale(.5)">${p(L.madera[0]!, '#2c1a20')}${p(L.madera[1]!, '#6a4030')}${p(L.madera[2]!, '#c07c4c')}</g>`,
    `<g transform="scale(.5)" stroke-width="2.6" fill="none" stroke-linecap="round">${L.flecos.map((d, i) => `<path d="${d}" stroke="${['#e2b272', '#b8713f', '#f0d3a0'][i]}"/>`).join('')}</g>`,
    `<g transform="scale(.5)">${p(L.tela, '#8c2f38')}${p(L.campo, '#36122a')}${p(L.dientes, '#e2a24c')}${p(L.nucleo, '#4a2050')}${p(L.filete, '#f0d3a0')}${p(L.medio, '#e2a24c', 0.8)}${p(L.tela, 'url(#hi)')}${p(L.pliegues.luz, '#ffb878', 0.14)}${p(L.pliegues.sombra, '#14040f', 0.26)}${p(L.pliegues.hondo, '#14040f', 0.3)}${p(L.cuero[0]!, '#24121a')}${p(L.cuero[1]!, '#a8683f')}</g>`,
  ] as const
})()

export function ocaso(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const reglas: string[] = []
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + (CSS_EV[ev ?? ''] ?? ''))
  const en = (nombre: string, desfase = 0) => `${nombre} ${compas.en(nombre, desfase)}`

  const c = unidad(s.contexto, 3), l = unidad(s.limite, 0)
  const cA = unidad(enCurso(s.contextoMs, ahoraMs) ? s.contextoAntes : s.contexto, 3)
  const lA = unidad(enCurso(s.limiteMs, ahoraMs) ? s.limiteAntes : s.limite, 0)
  const rj = t9(c), rA = t9(cA)
  const reloj = (desdeMs: number, curva = 'linear') => `${TRANS_MS}ms ${curva} -${Math.round(transcurrido(desdeMs, ahoraMs))}ms 1 both`
  // Dos versiones opacas de lo mismo: la nueva aparece debajo y luego se va la vieja, sin que se transparente el fondo.
  const cruce = (n: string, desdeMs: number) => reglas.push(`.${n}i{animation:ci ${reloj(desdeMs)}}.${n}o{animation:co ${reloj(desdeMs)}}`)
  if (c !== cA || l !== lA) reglas.push('@keyframes ci{0%{opacity:0}50%,100%{opacity:1}}@keyframes co{0%,50%{opacity:1}100%{opacity:0}}')
  if (c !== cA) cruce('c', s.contextoMs)
  if (l !== lA) cruce('l', s.limiteMs)
  const versiones = <T>(n: 'c' | 'l', ahora: T, antes: T, dibuja: (v: T, i: number) => string) => (ahora === antes ? dibuja(ahora, 0) : `<g class="${n}i">${dibuja(ahora, 0)}</g><g class="${n}o" opacity="0">${dibuja(antes, 1)}</g>`)

  // Cielo
  const [sx, sy] = solEn(c)
  if (c !== cA) {
    const [ax, ay] = solEn(cA)
    reglas.push(pasoC('xso', `transform:translate(${f1(ax)}px,${f1(ay)}px)`), pasoC('xsa', `transform:scale(1,${achate(cA)})`), pasoC('xrj', `opacity:${o3(rA)}`), pasoC('xri', `opacity:${o3(1 - 0.6 * rA)}`), pasoC('xsm', `opacity:${o3(1 - 0.6 * rA)}`))
  }
  const enSol = `style="transform:translate(${f1(sx)}px,${f1(sy)}px)"`
  const defs: string[] = []
  const nubes = (v: number, i: number) => {
    const r = t9(v), [x, y] = solEn(v), g = ` cx="${f1(x)}" cy="${f1(y)}" r="1100" gradientUnits="userSpaceOnUse"`
    defs.push(radial(`u${i}`, [[0, mz('#c8584c', '#9a2c34', r)], [0.4, mz('#7c3458', '#54183a', r)], [1, mz('#452050', '#1e0c2a', r)]], g), radial(`v${i}`, [[0, mz('#ffd08a', '#ff8a4c', r)], [0.22, mz('#ff9a5e', '#e0423a', r)], [0.52, mz('#c8526a', '#8c2242', r)], [1, mz('#6a2f62', '#3a1438', r)]], g))
    return [`<use href="#n0" fill="url(#u${i})" opacity=".62" filter="url(#f4)"/>`, `<g filter="url(#f1)" fill="url(#v${i})"><use href="#n1" opacity=".52"/><use href="#n2" opacity=".62"/></g>`]
  }
  const nubesA = nubes(c, 0), nubesB = c === cA ? nubesA : nubes(cA, 1)
  const banco = (j: number) => `<g class="nd" style="${fase(160, 1, 0, 2)}">${versiones('c', nubesA, nubesB, v => v[j]!)}</g>`
  const [nE, nA] = [estrellasDe(c), estrellasDe(cA)]
  if (nE !== nA) reglas.push(pasoC('sf', `opacity:${nE > nA ? 0 : 1}`))
  const puntos = (d: number, h: number) => [0, 1, 2].map(k => { const q = ESTRELLAS.slice(d, h).filter((_, i) => i % 3 === k); return q.length ? `<g class="e" style="${fase([5, 7, 9][k]!, 1, k * 2)}">${[0.8, 1.2, 9].map((t, j) => { const m = q.filter(([, , r]) => r <= t && r > [0, 0.8, 1.2][j]!); return m.length ? `<path d="${m.map(([x, y]) => `M${x} ${y}h0`).join('')}" stroke-width="${[1.3, 2, 3][j]}"/>` : '' }).join('')}</g>` : '' }).join('')
  const estrellas = puntos(0, Math.min(nE, nA)) + (nE === nA ? '' : `<g class="sf" opacity="${+(nE > nA)}">${puntos(Math.min(nE, nA), Math.max(nE, nA))}</g>`)

  // Viento: trabajando levanta más arena; en espera se detiene y sin actividad amaina.
  const w0 = s.trabajoAntes, w1 = +s.trabajando, hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${o3(w0)}`))
  const extra = (html: string) => (!html || !(s.trabajando || hayTrabajo) ? '' : hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  const velo = (espera: boolean, calma: boolean) => (espera ? 0 : calma ? 0.3 : 1)
  const vA = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo), vN = velo(s.espera, s.inactivo)
  if (vA !== vN) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xw', `opacity:${vA}`))
  const conVelo = (html: string) => (!html || (vN === 1 && vA === 1) ? html : `<g class="xw" opacity="${vN}">${html}</g>`)
  const pluma = (id: Id, base: boolean) => PLUMAS.filter(p => p.capa === id && p.base === base).map(p => `<g transform="translate(${p.x} ${p.y}) scale(${p.e})"><g class="pm" style="${fase(p.dur, K_VIENTO, p.d)}"><use href="#pm"/></g></g>`).join('')
  const plumas = (id: Id) => conVelo(`<g fill="url(#pg)">${pluma(id, true)}${extra(pluma(id, false))}</g>`)
  const rachas = conVelo(extra(`<g fill="url(#pg)">${RACHAS.map(r => `<g transform="translate(${r.x} ${r.y}) scale(${r.e} .32)"><g class="ra" style="${fase(r.dur, K_VIENTO, r.d)}"><use href="#pm"/></g></g>`).join('')}</g>`))

  // Dunas
  const [k, kA] = [Math.round(rj * NIV), Math.round(rA * NIV)]
  const duna = (id: Id, i: number) => {
    const e = CAPAS[id]
    const luz = (q: number) => [[0, 1], [2], [3, 4]].map((g, j) => `<g filter="url(#${e.foco[j]})">${g.map(t => `<path${ev === 'compacta' && q === k && t === 3 ? ` id="o${id}"` : ''} d="${e.r.luz[q]![t]}" fill="${mz(e.luz[t]!, e.luzB[t]!, q / NIV)}"/>`).join('')}</g>`).join('')
    const brillo = ev === 'compacta' ? `<g class="${en('lv', i * 0.5)}"><use href="#o${id}" fill="#ffd08a" filter="url(#f2)"/></g>` : ''
    const rizos = id === 'c' ? `<path class="xri" d="${RIZOS[0]}" fill="#ffb878" fill-opacity=".2" opacity="${o3(1 - 0.6 * rj)}"/><path d="${RIZOS[1]}" fill="#1c0a22" opacity=".3"/>` : ''
    return `<g clip-path="url(#m${id})"><use href="#s${id}" fill="url(#a${id})"/><use class="xrj" href="#s${id}" fill="url(#b${id})" opacity="${o3(rj)}"/>${versiones('c', k, kA, luz)}<path d="${e.r.lee}" fill="url(#e${id})"/>${rizos}${id === 'c' ? '' : `<rect x="-30" y="340" width="1660" height="380" fill="url(#z${id})"/>`}${brillo}</g>${plumas(id)}`
  }

  // Oasis
  const [q, qA] = [Math.round(l * SECA), Math.round(lA * SECA)], [q0, q1] = [Math.min(q, qA), Math.max(q, qA)]
  // Al moverse, la orilla pasa por hasta cuatro niveles apilados que se funden de a uno.
  const pasos = Math.min(4, q1 - q0), orillas = Array.from({ length: pasos + 1 }, (_, j) => q0 + Math.round(((q1 - q0) * j) / (pasos || 1)))
  for (const i of orillas) defs.push(`<path id="w${i}" d="${POZA.agua[i]}"/>`)
  const agua = orillas.map((i, j) => {
    const dibujo = `<use href="#w${i}" fill="url(#ag)"/><use class="xrj" href="#w${i}" fill="url(#ab)" opacity="${o3(rj)}"/>`
    if (j === pasos) return dibujo
    const turno = q > qA ? j : pasos - 1 - j, [a, b] = [turno / pasos, (turno + 1) / pasos].map(p => `${+(tiempoDe(p) * 100).toFixed(1)}%`), v = +(q > qA)
    reglas.push(`.p${j}{animation:p${j} ${reloj(s.limiteMs)}}@keyframes p${j}{0%,${a}{opacity:${v}}${b},100%{opacity:${1 - v}}}`)
    return `<g class="p${j}" opacity="${1 - v}">${dibujo}</g>`
  }).join('')
  const lecho = (v: number) => {
    const p = Math.round(v * SECA)
    return `<path d="${POZA.lecho}" fill="#1c0b1c" opacity="${o3(0.34 * (1 - 0.8 * v))}" filter="url(#f3)"/>${p > 1 ? `<path d="${POZA.humedo[0]}" fill="#8a4c50" opacity="${o3(0.4 * v)}" filter="url(#f2)"/><g fill="#2a1028" opacity=".3" filter="url(#f1)">${[2, 4, 6].filter(i => i < p).map(i => `<path d="${POZA.humedo[i]}"/>`).join('')}</g>` : ''}<path d="${POZA.humedo[p]}" fill="#241028" opacity=".55" filter="url(#f2)"/>`
  }
  // La vegetación cambia con el límite (se seca) y con el contexto (se apaga): un solo cruce de versiones para ambos.
  type Momento = [number, number]
  const momento: Momento = [c, l], previo: Momento = [cA, lA]
  if (c !== cA || l !== lA) cruce('g', Math.max(c === cA ? 0 : s.contextoMs, l === lA ? 0 : s.limiteMs))
  const colores = (hs: string[]) => `style="${hs.map((h, i) => `--${'abc'[i]}:${h}`).join(';')}"`
  const oscurece = (h: string, i: number, v: number) => mz(h, NOCHE[i]!, 0.62 * t9(v))
  const tinta = ([v, w]: Momento) => { const t = Math.max(0, Math.min(1, (w - 0.15) / 0.75)); return colores(VERDE.map((h, i) => oscurece(mz(h, OCRE[i]!, t), i, v))) }
  const corteza = ([v]: Momento) => colores(CORTEZA.map((h, i) => oscurece(h, i, v)))
  for (const m of ['a', 'b'] as const) if (PALMERAS.some(p => p.m === m && Math.min(l, lA) <= p.u)) defs.push(`<g id="v${m}">${tres(PALMAS[m].verde)}</g>`)
  if (PALMERAS.some(p => Math.max(l, lA) > p.u)) defs.push(`<g id="q">${tres(MUSTIA)}</g>`)
  const copaDe = (p: (typeof PALMERAS)[number], v: number) => { const [x, y] = PALMAS[p.m].cima; return v > p.u ? `<use href="#q" transform="translate(${x * 2} ${y * 2 + 2}) scale(${p.m === 'a' ? 1 : 0.84})"/>` : `<use href="#v${p.m}"/>` }
  const enPie = (p: (typeof PALMERAS)[number], html: string, alto = p.e / 2) => `<g transform="translate(${p.x} ${p.y}) scale(${o3((p.s * p.e) / 2)} ${o3(alto)})">${html}</g>`
  defs.push(`<g id="jt">${pasto(PASTO_ATRAS)}</g><g id="jf">${pasto(PASTO)}</g>`)
  const vegetacion = (v: Momento) => {
    const copas = PALMERAS.map(p => {
      const [cx, cy] = PALMAS[p.m].cima.map(z => z * 2) as P, eje = `transform-origin:${cx}px ${cy}px`, copa = `<g class="sw" style="${eje};${fase(p.dur * 2, K_VIENTO, p.d, 2)}">${copaDe(p, v[1])}</g>`
      return enPie(p, `<use ${corteza(v)} href="#t${p.m}"/>${ev === 'rayo' ? `<g class="${en('hp')}" style="${eje}">${copa}</g>` : copa}`)
    }).join('')
    return `<g ${tinta(v)}><use href="#jt"/>${copas}<use href="#jf"/></g>`
  }
  const espejo = (v: Momento) => `<g ${tinta(v)}>${PALMERAS.map(p => enPie({ ...p, y: p.y + 4 }, `<use ${corteza(v)} href="#t${p.m}"/>${copaDe(p, v[1])}`, -p.e * 0.2)).join('')}</g>`
  // El reflejo se apaga mientras la orilla se mueve y vuelve con la nueva.
  if (q !== qA) reglas.push(`.ri{animation:ri ${reloj(s.limiteMs)}}@keyframes ri{0%,60%{opacity:0}100%{opacity:1}}.ro{animation:ro ${reloj(s.limiteMs)}}@keyframes ro{0%{opacity:1}35%,100%{opacity:0}}`)
  const reflejo = (v: Momento, i: number) => `<g clip-path="url(#w${i}c)"><g filter="url(#fv)" opacity=".62">${espejo(v)}</g><g class="bri" style="${fase(6, 1, 0, 2)}"><path d="${DESTELLOS}" fill="#ffc08a" opacity=".42"/></g></g>`
  for (const i of new Set([q, qA])) defs.push(`<clipPath id="w${i}c"><use href="#w${i}"/></clipPath>`)
  const reflejos = q === qA ? reflejo(momento, q) : `<g class="ri">${reflejo(momento, q)}</g><g class="ro" opacity="0">${reflejo(previo, qA)}</g>`

  // Farol: espera, y el resultado de los tests
  const luzTest = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : ''
  const brilloEnAgua = [784, 789, 795, 801].map((y, i) => lente(1372 + i * 2, y, 9 - i * 1.4, 1.3)).join('')
  if (luzTest) defs.push(radial('fzg', [[0, luzTest, 0.9], [0.2, luzTest, 0.22], [1, luzTest, 0]]))
  const farol = `<g transform="translate(${FAROL}) scale(1.3)">${FAROL_D}</g>${luzTest ? `<g class="${en('fz')}" fill="url(#fzg)"><circle cx="${LAMPARA[0]}" cy="${LAMPARA[1]}" r="60"/><ellipse cx="${LAMPARA[0]}" cy="752" rx="64" ry="8"/><path d="${brilloEnAgua}" fill="${luzTest}" opacity=".7"/><path transform="translate(${FAROL}) scale(1.3)" d="${VIDRIO}" fill="${luzTest}"/></g>` : ''}${luzEspera(s, ahoraMs, reglas, `translate(${LAMPARA})`, 150, `<ellipse cy="${752 - LAMPARA[1]}" rx="150" ry="17" fill="url(#leg)"/><path transform="translate(${-LAMPARA[0]} ${-LAMPARA[1]})" d="${brilloEnAgua}" fill="#ffc870" opacity=".85"/><path transform="translate(${FAROL[0] - LAMPARA[0]} ${FAROL[1] - LAMPARA[1]}) scale(1.3)" d="${VIDRIO}" fill="#fff0cc"/>`)}<g transform="translate(${FAROL}) scale(1.3)">${FAROL_R}</g>`

  // Eventos
  const aves = ev === 'fugaz' ? `<g class="${en('bv')}" fill="#f4c6a2">${BANDADA.map(b => `<g transform="translate(${b.x} ${b.y}) scale(${b.e})"><path class="al" style="animation-delay:${retrasoEvento(s, ahoraMs)(b.d - 0.6)}" d="${AVE}"/></g>`).join('')}</g>` : ''
  if (ev === 'fugaz') reglas.push('.al{animation:al .3s ease-in-out infinite alternate}@keyframes al{from{transform:none}to{transform:scaleY(-.55)}}')
  if (ev === 'cometa') defs.push(radial('gv', [[0, '#7cf0b0', 0.34], [1, '#7cf0b0', 0]]), radial('gr', [[0, '#eaffc0', 0.55], [0.25, '#f6e8a4', 0.24], [0.6, '#ffce8c', 0.08], [1, '#ffce8c', 0]], ' cx="0" cy="0" r="520" gradientUnits="userSpaceOnUse"'))
  if (ev === 'compacta') defs.push(radial('sg', [[0, '#ffd59a', 0.6], [0.35, '#ffb070', 0.24], [1, '#ff9a5c', 0]]))
  const enElSol =
    ev === 'cometa'
      ? `<g class="xso" ${enSol}><g class="${en('gr')}"><path d="${RAYOS_SOL}" fill="url(#gr)" filter="url(#f3)"/></g><g class="${en('gf')}"><ellipse cy="-26" rx="74" ry="34" fill="url(#gv)"/><path d="${limbo(7, 5)}" fill="#3ad480" opacity=".6" filter="url(#f4)"/><path d="${limbo(2.4, 3)}" fill="#7af8a4"/></g></g>`
      : ev === 'compacta'
        ? `<g class="xso" ${enSol}><g class="${en('sbl')}"><circle r="230" fill="url(#sg)"/></g></g>`
        : ''
  if (ev === 'envio') for (const [id, d] of Object.entries(CAMELLO)) defs.push(`<path id="c${id}" d="${d}"/>`)
  if (ev === 'envio') reglas.push('.pt{animation:pt 1.2s linear infinite}@keyframes pt{0%,100%{transform:skewX(17deg)}60%{transform:skewX(-17deg);animation-timing-function:ease-in-out}80%{transform:scaleY(.86);animation-timing-function:ease-in-out}}')
  const caravana = ev !== 'envio' ? '' : `<g class="${en('cm')}" fill="#2a0f28">${CARAVANA.map((b, i) => {
    const g = CARAVANA[i - 1], L = g ? (g.x - 8.2 * g.e - b.x) / b.e : 0, m = f1((19.2 + L) / 2)
    const soga = g ? `<path d="M19.2-16.2Q${m}-12.6 ${f1(L)} ${f1(-15 + (g.y - b.y) / b.e)}l.1.5Q${m}-12 19.1-15.8Z"/>` : ''
    const patas = (a: number, z: number, d: number) => `<g class="pt" style="transform-origin:0 -10px;animation-delay:${retrasoEvento(s, ahoraMs)(d)}"><use href="#cmano" x="${a}"/><use href="#cpata" x="${z}"/></g>`
    return `<g transform="translate(${f1(b.x)} ${f1(b.y)}) rotate(${f1(b.giro * 0.55)}) scale(${b.e})">${patas(4.1, -4.6, b.d - 1.8)}<use href="#ccuerpo" y="-1"/>${patas(5.4, -5.9, b.d - 1.2)}<g transform="translate(0 -1)"><use href="#cjinete"/>${b.carga ? '<use href="#ccarga"/>' : ''}${soga}</g></g>`
  }).join('')}</g>`
  if (ev === 'rayo') defs.push(horizontal('ht', [[0, '#5a2416', 0], [0.55, '#4a1c14', 0.3], [1, '#2e100e', 0.6]]), lineal('h0', -360, 30, [[0, '#e0a070', 0.75], [1, '#b06a4a', 0.85]]), lineal('h1', -270, 30, [[0, '#bc7850', 0.85], [1, '#8a4a3a', 0.9]]), lineal('h2', -170, 30, [[0, '#9a5a42', 0.85], [1, '#6a3434', 0.8]]))
  const velos = (is: number[], o: number) => `<g transform="translate(985 752)" opacity="${o}">${is.map(i => `<g class="${en('hb')}" style="--x:${[520, 640, 760][i]}px"><path d="${POLVO[i]}" fill="url(#h${i})" filter="url(#f3)"/></g>`).join('')}</g>`
  const polvo = ev === 'rayo' ? velos([0, 1, 2], 1) : ''
  const tinte = ev === 'rayo' ? `${velos([2], 0.55)}<rect class="${en('ht')}" x="700" width="900" height="1000" fill="url(#ht)"/>` : ''

  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''

  // Letrero
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear'), textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  const valor = (y: number, v: number | null, previo: number | null, i: number, desdeMs: number, paso: typeof textoC) => {
    if (!enCurso(desdeMs, ahoraMs, TEXTO_MS) || pct(v) === pct(previo)) return `<text x="221" y="${y}" class="va">${pct(v)}</text>`
    reglas.push(paso(`xi${i}`, 'opacity:0'), paso(`xo${i}`, 'opacity:1'))
    return `<text x="221" y="${y}" class="va xi${i}">${pct(v)}</text><text x="221" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>`
  }
  const loma = 'M-140 153C-90 146-46 142-16 139C-4 132 6 128 13 128C24 129 40 139 62 141C110 145 168 144 214 141C228 134 236 130 244 130C256 131 274 140 300 143C350 146 410 154 480 172C580 200 690 250 790 330V560H-140Z'
  const indicador = `<g class="ind">${letrero[0]}<g class="fl" style="${fase(5.2, K_VIENTO, 0, 2)}">${letrero[1]}</g>${letrero[2]}<text x="35" y="56" class="et">${etq.contexto}</text>${valor(60, s.contexto, s.contextoTxt, 0, s.contextoMs, textoC)}<text x="35" y="88" class="et">${etq.limite}</text>${valor(91, s.limite, s.limiteTxt, 1, s.limiteMs, textoL)}
<path d="${loma}" fill="url(#du)"/><path class="xrj" d="${loma}" fill="url(#dv)" opacity="${o3(rj)}"/><path class="xsm" d="M-60 146C-30 143-14 140-4 135C4 130 9 128 13 128C10 134 0 142-16 146ZM196 145C216 143 228 138 236 133C240 130 243 130 246 130C242 137 230 145 214 148ZM40 147C90 150 150 150 190 148C150 155 84 154 40 147Z" fill="#e09a62" fill-opacity=".5" opacity="${o3(1 - 0.6 * rj)}" filter="url(#f1)"/><path d="M14 129C30 133 52 142 84 146C60 148 34 146 18 140ZM246 131C262 134 284 143 318 148C290 150 264 148 250 141Z" fill="#170818" opacity=".45" filter="url(#f1)"/></g>`

  const cuerpo = `<rect width="1600" height="1000" fill="url(#ca)"/><rect class="xrj" width="1600" height="1000" fill="url(#cb)" opacity="${o3(rj)}"/>
<g stroke="#ffe9d6" stroke-linecap="round">${estrellas}</g>${banco(0)}
<g class="xso" ${enSol}><g class="hl" style="${fase(14, 1, 0, 2)}"><circle r="330" fill="url(#ha)"/></g><g class="xsa" style="transform:scale(1,${achate(c)})"><circle r="${R_SOL}" fill="url(#sa)"/><circle class="xrj" r="${R_SOL}" fill="url(#sb)" opacity="${o3(rj)}"/></g></g>
${banco(1)}${enElSol}
${duna('l', 0)}${caravana}${duna('m', 1)}${polvo}${duna('c', 2)}${rachas}
${versiones('l', l, lA, lecho)}<path class="xsm" d="${SOMBRAS}" fill="#160818" fill-opacity=".5" opacity="${o3(1 - 0.6 * rj)}" filter="url(#f1)"/>${agua}${reflejos}${aves}${c === cA && l === lA ? vegetacion(momento) : `<g class="gi">${vegetacion(momento)}</g><g class="go" opacity="0">${vegetacion(previo)}</g>`}${farol}${clawd}${tinte}
${indicador}`
  const estilo = compas.css(`${CSS_FIJO}${CSS_EV[ev ?? ''] ?? ''}${reglas.join('')}`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}${DEFS}${defs.join('')}</defs><style>${estilo}${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
${cuerpo}
</svg>`
}
