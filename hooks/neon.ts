import { cuadrilla, CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, type Tarea, zetas } from './clawd.ts'
import { AMBAR, azar, compacto, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, msTrabajados, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Compas, type Estado, unCompas } from './comun.ts'
import * as R from './neon-relieve.ts'

const f1 = (v: number) => Math.round(v * 10) / 10
const f2 = (v: number) => Math.round(v * 100) / 100

type V = (typeof R.VENTANAS)[number]
const VENT = R.VENTANAS
const NV = VENT.length
const LUZ = ['#ffc46b', '#eda052', '#ffe4b5', '#c9dff2', '#86a3d8', '#e463b6', '#54c8dd']
const OPL = [0.5, 0.7, 0.9, 1]
const CSS_LUZ = LUZ.map((c, i) => `.k${i}{stroke:${c}}.m${i}{fill:${c}}`).join('')

const trazos = (lista: V[], l: number) => {
  const g = new Map<string, V[]>()
  for (const v of lista) if (v[1] === l) g.set(`${v[0]}|${v[2]}`, [...(g.get(`${v[0]}|${v[2]}`) ?? []), v])
  return [...g].map(([key, vs]) => {
    const [c, w] = key.split('|')
    let [px, py, d] = [0, 0, '']
    for (const [, , , p, x, y, alto] of vs.sort((a, b) => a[4] - b[4] || a[5] - b[5])) {
      d += `${d ? 'm' : 'M'}${x - px}${y - py < 0 ? '' : ' '}${y - py}${p}`
      ;[px, py] = [x, y + alto]
    }
    return w === '0' ? `<path class="m${c}" d="${d}"/>` : `<path class="k${c}" stroke-width="${w}" d="${d}"/>`
  }).join('')
}
const luces = (l: number, ini: number, fin: number) => trazos(VENT.slice(ini, fin), l)

const CIERRE = (() => {
  const { r } = azar(61)
  const desfase = [0, 0, 0, 0].map(() => r() * 0.14)
  const vuelve = new Map<string, number>()
  return VENT.map(([, l, , , x, y]) => {
    if (l !== 3) return ''
    const b = x < 172 ? 0 : x < 500 ? 1 : x < 1408 ? 2 : 3
    const piso = `${b}|${Math.round(y / 26)}`
    const apaga = f2(Math.round((0.1 + ((y - 200) / 500) * 1.2 + desfase[b]!) / 0.2) * 0.2)
    if (!vuelve.has(piso)) vuelve.set(piso, r() < 0.5 || apaga > 1.4 ? 2.3 : 1.85)
    return `${apaga}|${vuelve.get(piso)}`
  })
})()

const yv = (x: number) => 612 - 14 * (1 - ((x - 800) / 800) ** 2)
const ctl = (a: number) => (2 * (yv(800) + a) - (yv(-40) + a)).toFixed(1)
const linea = (a: number) => `M-40 ${(yv(-40) + a).toFixed(1)}Q800 ${ctl(a)} 1640 ${(yv(1640) + a).toFixed(1)}`
const banda = (a: number, b: number) => `${linea(a)}V${(yv(1640) + b).toFixed(1)}Q800 ${ctl(b)} -40 ${(yv(-40) + b).toFixed(1)}Z`
const pilas = (f: (x: number, y: number) => string, lado?: 'd' | 'i') => R.PILAS.filter(x => !lado || x < 800 === (lado === 'd')).map(x => f(x, f1(yv(x) + 25))).join('')
const DEFS_PILAS = '<path id="cana" d="M-12 0h24V80h-24z"/>'
const PILARES =
  (['d', 'i'] as const).map(l => `<g fill="url(#p${l})">${pilas((x, y) => `<use href="#cana" x="${x}" y="${f1(y + 16)}"/>`, l)}</g>`).join('') +
  `<path d="${compacto(pilas((x, y) => `M${x - 40} ${y}h80v5l-22 13h-36l-22-13z`))}" fill="#1a0f2b"/><path d="${compacto(pilas((x, y) => `M${x - 40} ${y}h80v1.6h-80z`))}" fill="#07030d" fill-opacity=".6"/>` +
  `<path d="${compacto(pilas(x => `M${x - 22} 715h44v7l3 5h-50l3-5z`))}" fill="#160c25"/><path d="${compacto(pilas(x => `M${x - 22} 715h44v1.4h-44z`))}" fill="#54306e"/>`
const FAROS_CANAL = `<g stroke="#ffd9a0" stroke-linecap="round">${[[0.7, 1, 4], [0.4, 0.7, 2.6], [0, 0.4, 1.5]].map(([a, b, w]) => `<path d="${compacto(R.MALECON.faros.filter(([, , k]) => k! > a! && k! <= b!).map(([x, y]) => `M${x} ${y}h.1`).join(''))}" stroke-width="${w}"/>`).join('')}</g>`
const CALZADA =
  `<path d="${banda(18, 27)}" fill="#07030d"/><path d="${linea(22.5)}" stroke="#211233" stroke-width="8" stroke-dasharray="4 19" fill="none"/>` +
  `<path d="${banda(0, 19)}" fill="url(#fas)"/><g fill="none"><path d="${linea(9.5)}" stroke="#0a0514" stroke-opacity=".55" stroke-width="19" stroke-dasharray="1.2 52"/>` +
  `<path d="${linea(1.5)}" stroke="#ff4fb4" stroke-opacity=".18" stroke-width="5"/><path d="${linea(1.5)}" stroke="#ff8fd0" stroke-opacity=".6" stroke-width="1.2"/>` +
  `<path d="${linea(18)}" stroke="#35e4ff" stroke-opacity=".14" stroke-width="5"/><path d="${linea(18)}" stroke="#8ff2ff" stroke-opacity=".42" stroke-width="1.1"/></g>`
const BARRERA = `<path d="${banda(-6, 0)}" fill="#23153a"/><g fill="none"><path d="${linea(-6)}" stroke="#6a4488" stroke-width="1.3"/><path d="${linea(-3)}" stroke="#0a0514" stroke-opacity=".5" stroke-width="5" stroke-dasharray="1.2 25"/></g>`
const FAROLAS = R.PILAS.slice(0, 7).map(x => x + 89)
const usaFarol = (id: string) => FAROLAS.map(x => `<use href="#${id}" x="${x}" y="${f1(yv(x))}"/>`).join('')
const DEFS_FAROL =
  '<g id="foco"><path d="M16-58L-8-5H46L22-58z" fill="url(#conog)"/><circle cx="19" cy="-58" r="15" fill="url(#hl)"/><circle cx="19" cy="-57.5" r="2" fill="#fff6e0"/></g>'
const POSTES = `<path d="${FAROLAS.map(x => `M${x} ${f1(yv(x) - 5)}v-47q0-7 11-8h6`).join('')}" stroke="#3a2852" stroke-width="2.4" fill="none"/><path d="${FAROLAS.map(x => `M${x + 14} ${f1(yv(x) - 62)}h10l-2 3.6h-6z`).join('')}" fill="#4a3468"/>`
const LUCES_FAROL = usaFarol('foco')
const X0 = -130
const X1 = 1730
const PASOS = Array.from({ length: 9 }, (_, i) => {
  const f = i / 8
  const x = X0 + (X1 - X0) * f
  return { f, tr: `translate(${Math.round(x)}px,${f1(yv(x) - yv(0))}px)` }
})
const KF_AUTOS =
  `@keyframes cu{${PASOS.map(p => `${f1(p.f * 100)}%{transform:${p.tr}}`).join('')}0%{opacity:0}3%{opacity:1}97%{opacity:1}100%{opacity:0}}` +
  `@keyframes cd{${[...PASOS].reverse().map(p => `${f1((1 - p.f) * 100)}%{transform:${p.tr}}`).join('')}0%{opacity:0}3%{opacity:1}97%{opacity:1}100%{opacity:0}}`
const CARRILES = [
  { n: 12, D: 15, y: -1, cls: 'cu' },
  { n: 10, D: 19, y: -3, cls: 'cd' },
]
const traficoR = azar(55)
const AUTOS = CARRILES.flatMap((c, ci) => Array.from({ length: c.n }, (_, i) => ({ ci, d: f1(((i + (traficoR.r() - 0.5) * 0.36) / c.n) * c.D), fu: traficoR.r() < 0.25, base: i % 2 === 0 })))

const lluviaR = azar(54)
const gotas = (n: number, a: number, b: number) => {
  const g = ['', '', '']
  for (let i = 0; i < n; i++) {
    const L = a + lluviaR.r() * (b - a)
    g[i % 3] += `M${Math.round(-200 + lluviaR.r() * 2000)} ${Math.round(lluviaR.r() * 1000)}l${f1(-L / 6)} ${Math.round(L)}`
  }
  return g
}
const LLUVIA = [
  { g: gotas(84, 10, 18), col: '#a99cff', w: [0.7, 0.8, 0.9], op: [0.1, 0.16, 0.24], D: 2.1 },
  { g: gotas(46, 22, 36), col: '#c4b8ff', w: [1, 1.1, 1.3], op: [0.14, 0.22, 0.32], D: 1.4 },
  { g: gotas(17, 46, 72), col: '#ddd5ff', w: [1.5, 1.9, 2.2], op: [0.12, 0.18, 0.26], D: 1 },
]
const DEFS_LLUVIA = LLUVIA.map((L, i) => `<g id="r${i}" fill="none" stroke="${L.col}" stroke-linecap="round">${L.g.map((d, j) => `<path d="${compacto(d)}" stroke-width="${L.w[j]}" stroke-opacity="${L.op[j]}"/>`).join('')}</g>`).join('')

type Seg = { d: string; c: number }
type Cartel = { x: number; y: number; esc: number; w: number; h: number; rx: number; halo: string; caja: boolean; segs: Seg[] }
const marco = (w: number, h: number) => `M18 8H${w - 18}Q${w - 8} 8 ${w - 8} 18V${h - 18}Q${w - 8} ${h - 8} ${w - 18} ${h - 8}H18Q8 ${h - 8} 8 ${h - 18}V18Q8 8 18 8Z`
const estrella = (cx: number, cy: number, R: number, r: number) =>
  'M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r : R; return `${f1(cx + q * Math.cos(a))} ${f1(cy + q * Math.sin(a))}` }).join('L') + 'Z'
const CARTELES: Cartel[] = [
  { x: 218, y: 398, esc: 1.05, w: 110, h: 132, rx: 8, halo: 'hc', caja: true, segs: [{ d: marco(110, 132), c: 1 }, { d: 'M30 38H80L55 72ZM55 72V102M41 106Q55 100 69 106', c: 0 }, { d: 'M37 46H73', c: 1 }, { d: 'M68.5 53a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0M66 48L79 26', c: 2 }] },
  { x: 214, y: 297, esc: 1, w: 124, h: 84, rx: 8, halo: 'hp', caja: false, segs: [{ d: marco(124, 84), c: 0 }, { d: 'M50 21.5A22 22 0 1 0 50 62.5A26 26 0 0 1 50 21.5Z', c: 2 }, { d: estrella(86, 40, 14, 6), c: 1 }, { d: 'M104 20v8M100 24h8', c: 2 }] },
  { x: 1216, y: 301, esc: 1.2, w: 132, h: 132, rx: 66, halo: 'hc', caja: false, segs: [{ d: 'M122 66A56 56 0 1 1 10 66A56 56 0 1 1 122 66Z', c: 1 }, { d: 'M30 72H102Q100 102 66 104Q32 102 30 72ZM54 109H78', c: 0 }, { d: 'M72 66L102 30M80 68L108 38', c: 2 }, { d: 'M46 62Q40 54 46 46T46 30M60 62Q54 54 60 46T60 30', c: 1 }] },
]
const NUCLEO = ['#ff4fb4', '#35e4ff', '#ffd36b']
const CALIDO = ['#ffe0f2', '#dcfcff', '#fff6dc']
const HALOS = ['hp', 'hc', 'hy']
const DEFS_SEGS = CARTELES.flatMap((c, i) => c.segs.map((s, j) => `<path id="s${i}${j}" d="${s.d}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)).join('')
// Caja del letrero: sombra en el muro, canto que mira al canal, soportes y cable.
const soporte = (k: Cartel) => {
  const { w, h, rx } = k
  const m = k.x < 800 ? 1 : -1
  const placa = (dx: number, dy: number, color: string, op = '') => `<rect x="${dx * m}" y="${dy}" width="${w}" height="${h}" rx="${rx}" fill="${color}"${op}/>`
  let s = placa(13, 13, '#05020a', ' fill-opacity=".5"') + `<path d="M${rx > 60 ? `42 10V-9M${w - 42} 10V-9` : `16 6V-10M${w - 16} 6V-10`}" stroke="#3a2852" stroke-width="3.4"/>` + placa(6, 5, '#4a2560') + placa(3, 2.5, '#341a48')
  if (k.caja) s += `<path d="M${w - 12} ${h - 2}c10 4 13 14 8 24" stroke="#0b0614" stroke-width="1.8" fill="none"/><path d="M${w - 10} ${h + 20}h12v10h-12z" fill="#2c1a44"/><circle cx="${w - 4}" cy="${h + 25}" r="1.4" fill="#ff3b4e"/>`
  return s + placa(0, 0, 'url(#placa)')
}
const UMBRAL = [[0.94, 1.08, 0.76, 0.6], [1.06, 0.88, 0.72, 0.54], [0.97, 1.1, 0.82, 0.66]]
const PESO = [0.4, 0.3, 0.15, 0.15]
// Luz de cada letrero sobre los muros que lo miran: el del vecino la recibe de frente y el propio, rasante.
const MUROS = [
  { propio: [180, 278, 192, 376], muro: R.MURO.t0, cx: 276, cy: 468, r: 250, c: 1 },
  { propio: [180, 278, 192, 376], muro: R.MURO.t0, cx: 276, cy: 340, r: 250, c: 0 },
  { propio: [1190, 266, 210, 388], muro: R.MURO.t3, cx: 1295, cy: 380, r: 280, c: 1 },
]
const LUZ_MUROS = MUROS.map(({ propio: [x, y, w, h], muro }, i) => `<path d="${muro}" fill="url(#mu${i})"/><path d="M${x} ${y}h${w}v${h}h-${w}z" fill="url(#mu${i})" fill-opacity=".42"/>`)
const DEFS_MUROS = MUROS.map((m, i) => `<radialGradient id="mu${i}" gradientUnits="userSpaceOnUse" cx="${m.cx}" cy="${m.cy}" r="${m.r}">${[[0, 0.8], [0.4, 0.58], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="${NUCLEO[m.c]}" stop-opacity="${a}"/>`).join('')}</radialGradient>`).join('')
// Neones menores: mueren antes que los letreros. `x` es la columna de su reflejo.
const MENORES = [
  { u: 0.24, c: 0, x: 1295, d: 'M1197 666.5H1254M1265 666.5H1322M1333 666.5H1391' },
  { u: 0.33, c: 1, x: 0, d: 'M412 218H487' },
  { u: 0.42, c: 0, x: 1493, d: 'M1494.5 205V594' },
  { u: 0.5, c: 1, x: 276, d: 'M187 666.5H226M235 666.5H321M330 666.5H367' },
]

const MALECON =
  `<path d="${R.MALECON.frente}" fill="#1a0f2b"/><path d="${R.MALECON.borde}" fill="#6a3c80"/><path d="M2 712H370M1200 712H1600" stroke="#07030d" stroke-width="6" stroke-dasharray="5 37"/>` +
  `<path d="M-10 703H372M1190 703H1610" stroke="#3a2852" stroke-width="6" stroke-dasharray="1 12"/><path d="M-10 700.5H372M1190 700.5H1610" stroke="#4a3166"/><path d="${R.MALECON.gente}" fill="#0b0614"/>`
const COLUMNAS = [0, 420, 840, 1260]
const pilar = (cx: number, rx: number, y: number, ry: number, c: string, op: number) => `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${c})" fill-opacity="${op}"/>`
// Chispas sueltas a los lados de cada columna de luz.
const chispaR = azar(77)
const chispas = (cx: number, ancho: number, n: number, y0: number, y1: number) =>
  Array.from({ length: n }, (_, i) => {
    const y = y0 + (y1 - y0) * ((i + chispaR.r()) / n)
    const k = (y - 700) / 100
    const w = Math.round((4 + 13 * k) * (0.4 + chispaR.r()))
    return `M${Math.round(cx + (chispaR.r() + chispaR.r() - 1) * ancho * (0.8 + 0.5 * k) - w / 2)} ${f1(y)}h${w}`
  }).join('')
const brillos = (d: string, color: string, op = 0.75) => `<path d="${d}" stroke="${color}" stroke-opacity="${op}" stroke-width="1.6"/>`
const REFLEJO_CARTELES = [
  [pilar(230, 30, 850, 165, 'rc', 1) + pilar(322, 30, 850, 165, 'rc', 1) + brillos(chispas(276, 74, 24, 730, 985), '#6fecff'), pilar(276, 38, 850, 155, 'rp', 1) + brillos(chispas(276, 26, 10, 740, 980), '#ff9ad4')],
  [pilar(276, 76, 756, 60, 'rp', 0.7) + brillos(chispas(276, 64, 12, 726, 800), '#ff9ad4'), ''],
  [pilar(1230, 38, 850, 165, 'rc', 1) + pilar(1362, 38, 850, 165, 'rc', 1) + brillos(chispas(1295, 96, 28, 730, 985), '#6fecff'), pilar(1296, 58, 850, 160, 'rp', 1) + brillos(chispas(1295, 40, 14, 740, 980), '#ff9ad4')],
]
const LOCALES = [[-28, 24], [43, 30], [206, 18], [278, 40], [348, 17], [1228, 27], [1296, 27], [1363, 26], [1552, 42]]
const REFLEJO_LUCES = FAROLAS.map(x => pilar(x + 19, 9, 850, 135, 'ra', 0.44)).join('')
const REFLEJO_LOCALES = LOCALES.map(([x, r]) => `<rect x="${x! - r!}" y="712" width="${2 * r!}" height="74" fill="url(#rm)"/>`).join('')
const AGUA_FIJA =
  `<rect y="712" width="1600" height="290" fill="url(#agua)"/><ellipse cx="800" cy="716" rx="430" ry="170" fill="url(#hz)"/><path d="M-10 712H470V1002H-10zM1100 712H1610V1002H1100z" fill="url(#masa)"/><path d="M-10 800H1610V872H-10z" fill="url(#puente)"/>${R.PILAS.map(x => `<use href="#rpila" x="${x}"/>`).join('')}`
const SURCOS = [
  COLUMNAS.map(x => `<use href="#valles" x="${x}"/>`).join(''),
  COLUMNAS.map(x => `<use href="#crestas" x="${x}"/>`).join('') + '<use href="#valles" x="52" y="6"/><use href="#valles" x="1090" y="6"/>',
]

const RIEL =
  [1168, 1407, 1612].map(x => `<path d="M${x - 26} 570h52l-14 12h-24z" fill="#1a0f2b"/><path d="M${x - 8} 580h16l2 162h-20z" fill="url(#pi)"/>`).join('') +
  `<path d="M1150 550H1640V566H1150Z" fill="url(#fas)"/><path d="M1150 566H1640V571H1150Z" fill="#07030d"/><path d="M1150 549H1640" stroke="#6a4488" stroke-width="1.4"/><path d="M1204 558H1640" stroke="#0a0514" stroke-opacity=".5" stroke-width="15" stroke-dasharray="1.2 62"/>` +
  `<g fill="none"><path d="M1196 564H1640" stroke="#35e4ff" stroke-opacity=".14" stroke-width="5"/><path d="M1196 564H1640" stroke="#8ff2ff" stroke-opacity=".42" stroke-width="1.1"/></g>`
const SX = 1432
const FOCO = { aprueba: { c: '#7dffb0', y: 513.5, kf: '0%{opacity:0}10%,62%{opacity:1}100%{opacity:0}' }, reprueba: { c: '#ff5a48', y: 521.5, kf: '0%{opacity:0}5%{opacity:1}15%{opacity:.12}25%{opacity:1}35%{opacity:.12}45%,66%{opacity:1}100%{opacity:0}' } } as const
const SENAL =
  `<path d="M${SX - 5} 546h10v3h-10zM${SX - 1} 527h2v19h-2z" fill="#2e2248"/><rect x="${SX - 4.5}" y="508" width="9" height="19" rx="2.5" fill="#1c132c"/>` +
  `<g fill="#0d0817">${[513.5, 521.5].map(y => `<circle cx="${SX}" cy="${y}" r="2.6"/>`).join('')}</g><path d="M${SX - 3.4} 513.5a3.4 3.4 0 0 1 6.8 0M${SX - 3.4} 521.5a3.4 3.4 0 0 1 6.8 0" stroke="#2e2248" stroke-width="1.1" fill="none"/>`
const LUZ_ANDEN = '<path d="M1148 510h48v38h-48z" fill="url(#anden)"/><path d="M1148 514h48" stroke="#fff0d0" stroke-width="1.6"/>'
const estacion = (luz: string) => `<path d="M1146 508h52v42h-52z" fill="#2a1420"/>${luz}<path d="M1154 548v-13q0-3 2.2-3t2.2 3v13zM1176 548v-15q0-3 2.4-3t2.4 3v15zM1187 548v-12q0-3 2-3t2 3v12zM1146 508h2.4v42h-2.4zM1163.5 509h2v41h-2zM1181.5 509h1.6v41h-1.6zM1195.6 508h2.4v42h-2.4zM1148 527h48v1.2h-48z" fill="#2a1330"/><path d="M1138 499h64l4 9h-72z" fill="#23143a"/><path d="M1138 499h64v1.6h-64z" fill="#7a5298"/><path d="M1146 508h52v2h-52z" fill="#0b0614"/>`

const TL = 168
const TH = 30
const TREN = (() => {
  let cuerpo = ''
  let ventanas = ''
  let franja = ''
  let oscuro = ''
  for (let i = 0; i < 3; i++) {
    const x0 = -(i + 1) * TL - i * 6
    cuerpo += i === 0 ? `M${x0} 0V${-TH + 4}q0-4 4-4H${x0 + TL - 26}q16 0 26 20V0z` : `M${x0} 0V${-TH + 4}q0-4 4-4H${x0 + TL - 4}q4 0 4 4V0z`
    for (let w = 0; w < 7; w++) ventanas += `M${x0 + 14 + w * 20} -23v10`
    franja += `M${x0 + 2} -9h${TL - 6}v2h-${TL - 6}z`
    oscuro += `M${x0 + 18} 0h26v3h-26zM${x0 + TL - 44} 0h26v3h-26z` + (i ? `M${x0 + TL} -20h6v14h-6z` : '')
  }
  return `<path d="M0 -10L230 -26V8Z" fill="url(#haz)"/><ellipse cx="-258" cy="0" rx="300" ry="7" fill="url(#hlz)"/><path d="${cuerpo}" fill="url(#vagon)"/><path d="${ventanas}" stroke="#ffe2a8" stroke-opacity=".9" stroke-width="13"/><path d="${franja}" fill="#35e4ff" fill-opacity=".7"/><path d="${oscuro}" fill="#07030d"/><circle cx="-3" cy="-8" r="11" fill="url(#hw)"/><circle cx="-2.5" cy="-8" r="1.8" fill="#fff"/>`
})()

const NUBES = `<g><path d="${R.NUBES.cuerpo}" fill="url(#n1)"/><path d="${R.NUBES.media}" fill="url(#n2)"/><path d="${R.NUBES.clara}" fill="url(#n3)"/></g>`
const rayoR = azar(57)
type P = [number, number]
const zig = (x0: number, y0: number, x1: number, y1: number, n: number, amp: number) => {
  const p: P[] = [[x0, y0]]
  for (let i = 1; i <= n; i++) {
    const t = i / n
    p.push(i === n ? [x1, y1] : [x0 + (x1 - x0) * t + (rayoR.r() - 0.5) * 2 * amp, y0 + (y1 - y0) * t + (rayoR.r() - 0.5) * amp * 0.6])
  }
  return p
}
const [MX, MY] = R.PUNTA as P
const TRONCO = zig(1176, -10, MX, MY, 11, 18)
const RAMAS = [zig(TRONCO[3]![0], TRONCO[3]![1], TRONCO[3]![0] - 84, TRONCO[3]![1] + 66, 5, 12), zig(TRONCO[6]![0], TRONCO[6]![1], TRONCO[6]![0] + 62, TRONCO[6]![1] + 48, 4, 10), zig(TRONCO[4]![0], TRONCO[4]![1], TRONCO[4]![0] + 40, TRONCO[4]![1] + 30, 3, 8)]
const dz = (p: P[]) => 'M' + p.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L')
const RAYO = `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${dz(TRONCO)}" stroke="#a590ff" stroke-width="11" stroke-opacity=".28"/><path d="${RAMAS.map(dz).join('')}" stroke="#a590ff" stroke-width="5" stroke-opacity=".22"/><path d="${dz(TRONCO)}" stroke="#f4f0ff" stroke-width="2.6"/><path d="${RAMAS.map(dz).join('')}" stroke="#e6deff" stroke-width="1.2" stroke-opacity=".8"/></g><circle cx="${MX}" cy="${MY}" r="30" fill="url(#hrayo)"/>`

const CASCO = 'M88 0C88-13 76-22 52-23C20-24-30-21-62-12C-78-7-88-3-92 0C-88 3-78 7-62 12C-30 21 20 24 52 23C76 22 88 13 88 0Z'
const DEFS_DIRIGIBLE =
  `<linearGradient id="dh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b3570"/><stop offset=".45" stop-color="#2a1a48"/><stop offset=".75" stop-color="#4a2064"/><stop offset="1" stop-color="#b04a9c"/></linearGradient>` +
  `<linearGradient id="dv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#07030d" stop-opacity=".75"/><stop offset=".25" stop-color="#07030d" stop-opacity="0"/><stop offset=".7" stop-color="#07030d" stop-opacity="0"/><stop offset="1" stop-color="#07030d" stop-opacity=".55"/></linearGradient>` +
  `<radialGradient id="dl"><stop offset="0" stop-color="#35e4ff" stop-opacity=".32"/><stop offset="1" stop-color="#35e4ff" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="ds"><stop offset="0" stop-color="#b6a6e8" stop-opacity=".2"/><stop offset="1" stop-color="#b6a6e8" stop-opacity="0"/></radialGradient>` +
  `<pattern id="led" patternUnits="userSpaceOnUse" width="1.8" height="1.8"><circle cx=".9" cy=".9" r=".72" fill="#dcfcff"/></pattern><clipPath id="dgc"><path d="${CASCO}"/></clipPath>`
const MARQUESINA = (k: number) => Array.from({ length: 13 }, (_, i) => `${f1((i / 12) * 100)}%{opacity:${(i + k) % 2 ? 1 : 0.2}}`).join('')
const dirigible = (txt: string, ret: string) =>
  `<g transform="scale(1.3)"><g class="dg" ${ret}><g transform="scale(-1 1)">` +
  `<path d="M10 20H40Q44 20 43 23L41 28Q40 30 37 30H16Q12 30 11 27Z" fill="#241839"/><path d="M17 23.4h4v2.2h-4zM23 23.4h4v2.2h-4zM29 23.4h4v2.2h-4zM35 23.4h3v2.2h-3z" fill="#ffd9a0" fill-opacity=".7"/>` +
  `<path d="M-60-11L-79-23.5Q-81-25-84-25H-89Q-92-25-92-22L-90-3Z" fill="#1d1334"/><path d="M-60 11L-79 23.5Q-81 25-84 25H-89Q-92 25-92 22L-90 3Z" fill="#3b1c4c"/>` +
  `<path d="${CASCO}" fill="url(#dh)"/><path d="${CASCO}" fill="url(#dv)"/>` +
  `<g clip-path="url(#dgc)"><ellipse cx="0" cy="-27" rx="95" ry="15" fill="url(#ds)"/><ellipse class="lo" ${ret} rx="62" ry="22" fill="url(#dl)"/></g>` +
  `<path d="M-64-.5L-90-1Q-95 0-95 2L-90 3.2L-64 2.5Z" fill="#2a1d44"/>` +
  `<g class="bk" ${ret}><circle cx="30" cy="-23.4" r="5" fill="url(#hr)"/><circle cx="30" cy="-23.4" r="1.1" fill="#ffd0d6"/></g><circle cx="-95.5" cy="1" r="3.5" fill="url(#hw)"/><circle cx="-95.5" cy="1" r=".9" fill="#fff"/></g>` +
  `<rect x="-47" y="-10" width="94" height="20" rx="3" fill="#07040e"/>` +
  `<g class="lo" ${ret}><rect x="-47" y="-10" width="94" height="20" rx="3" fill="#35e4ff" fill-opacity=".1"/>` +
  `<text class="lt" y="4" fill="#35e4ff" fill-opacity=".45" stroke="#35e4ff" stroke-opacity=".3" stroke-width="2.4">${txt}</text><text class="lt" y="4" fill="url(#led)">${txt}</text>` +
  `<g stroke="#ffd36b" stroke-width="1.4" stroke-linecap="round" stroke-dasharray=".01 3.6"><path class="ch" ${ret} d="M-43-7.6H43M-43 7.6H43"/><path class="cj" ${ret} d="M-41.2-7.6H43M-41.2 7.6H43"/></g></g>` +
  `</g></g>`

const fuegoR = azar(56)
const FUEGOS = [
  { x: 112, y: 206, R: 112, c: 0, d: 0, y0: 330 },
  { x: 1112, y: 196, R: 104, c: 1, d: 0.3, y0: 400 },
  { x: 1432, y: 164, R: 84, c: 2, d: 0.6, y0: 300 },
  { x: 624, y: 276, R: 92, c: 1, d: 0.85, y0: 470 },
]
// Una sola explosión de radio 80, repetida a escala: rayas tenues, rayas vivas y puntas.
const DEFS_FUEGO = (() => {
  const pt = (a: number, R: number, q: number) => `${f1(Math.cos(a) * R * q)} ${f1(Math.sin(a) * R * q + 19 * q * q)}`
  const capas = ['', '', '']
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2 + (fuegoR.r() - 0.5) * 0.2
    const R = 56 + 24 * fuegoR.r()
    capas[i % 2] += `M${pt(a, R, 0.5)}Q${pt(a, R, 0.78)} ${pt(a, R, 1)}`
    capas[2] += `M${pt(a, R, 1)}h.1`
  }
  return `<g id="fgo" stroke-width="1.8"><path d="${compacto(capas[0]!)}" stroke-opacity=".5"/><path d="${compacto(capas[1]!)}"/></g><path id="fgp" d="${compacto(capas[2]!)}" stroke-width="3.4"/>`
})()

const K_TRAFICO = 2
const K_LLUVIA = 1.5
const ESQUINA = esquina('ind', 160)

const tubo = (clase: string, x: number, y: number, txt: string, color: string, calido: string) =>
  `<text class="${clase}" x="${x}" y="${y}" fill="none" stroke="${color}" stroke-width="${clase === 'lb' ? 3 : 4}" stroke-opacity=".75" filter="url(#ib)">${txt}</text><text class="${clase}" x="${x}" y="${y}" fill="${calido}" stroke="${color}" stroke-width="1.1">${txt}</text>`
const neonInd = (d: string, col: string, cal: string) => `<path d="${d}" stroke="${col}" stroke-width="6" stroke-opacity=".8" filter="url(#ib)"/><path d="${d}" stroke="${col}" stroke-width="3.2"/><path d="${d}" stroke="${cal}" stroke-width="1.2"/>`
const IND_FIJO =
  `<path d="M44 130h13v470h-13z" fill="url(#pd)"/><path d="M196 130h13v470h-13z" fill="url(#pd)"/>` +
  `<rect x="6" y="5" width="252" height="140" rx="9" fill="#4a2560"/><rect x="3" y="2.5" width="252" height="140" rx="9" fill="#341a48"/><rect width="252" height="140" rx="9" fill="url(#metal)"/><path d="M10 1.2H242" stroke="#7a5298" stroke-width="1.6" stroke-linecap="round"/>` +
  `<rect x="9" y="9" width="234" height="122" rx="6" fill="#0b0615"/><rect x="9" y="9" width="234" height="122" rx="6" fill="url(#indw)"/>` +
  [[5, 5], [247, 5], [5, 135], [247, 135]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.2" fill="url(#perno)"/>`).join('') +
  `<g fill="none" stroke-linecap="round">${neonInd('M46 126H224Q232 126 232 118V22Q232 14 224 14H28Q20 14 20 22V118Q20 126 28 126H32', '#ff4fb4', '#ffd0ec')}${neonInd('M42 70H210', '#35e4ff', '#d6fbff')}</g>` +
  `<path d="M29 121.5h6v9h-6zM43 121.5h6v9h-6zM36 66h6v8h-6zM210 66h6v8h-6z" fill="#2c2340"/>`

const U = 3.2
const UA = 2.3
const REFUGIO: P = [1272, 795]
const MIRADOR: P = [1368, 795]
const D_TAREA = 9.6
const TAREA = recorrido('kt', [[0, ...REFUGIO, 1], [0.18, ...REFUGIO, 1], [0.29, ...MIRADOR, 1], [0.31, ...MIRADOR, -1], [0.42, ...MIRADOR, -1], [0.445, 1362, 795, -1], [0.55, 1362, 795, -1], [0.66, ...REFUGIO, -1], [0.68, ...REFUGIO, 1], [0.87, ...REFUGIO, -1], [0.96, ...REFUGIO, 1], [1, ...REFUGIO, 1]], D_TAREA)
const EN_MANO = `translate(${f1(REFUGIO[0] + 7.9 * U)}px,${REFUGIO[1] - 5 * U}px) rotate(-22deg) scale(${U})`
const POSE_MANO = [REFUGIO[0] + 7.9 * U, REFUGIO[1] - 5 * U, -22]
const POSE_APOYO = [1330, 752, -170]
const pose = (a: number[], b: number[], u: number) => `translate(${f1(a[0]! + (b[0]! - a[0]!) * u)}px,${f1(a[1]! + (b[1]! - a[1]!) * u)}px) rotate(${f1(a[2]! + (b[2]! - a[2]!) * u)}deg) scale(${U})`
const APOYADO = pose(POSE_APOYO, POSE_APOYO, 0)
// Apertura del dosel según la fase de la tarea (misma forma que .kpc, con suavizado aproximado).
const apertura = (f: number) => {
  const u = f < 0.1 || f >= 0.75 ? 0 : f < 0.16 ? (f - 0.1) / 0.06 : f < 0.69 ? 1 : 1 - (f - 0.69) / 0.06
  return u * u * (3 - 2 * u)
}
const CERRADO = 'scale(.09,2.3)'
const DEFS_PARAGUAS =
  `<linearGradient id="kpu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf8ff" stop-opacity=".62"/><stop offset=".65" stop-color="#c9bcff" stop-opacity=".28"/><stop offset="1" stop-color="#ff9fdc" stop-opacity=".5"/></linearGradient>` +
  `<linearGradient id="kad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb8e4" stop-opacity=".55"/><stop offset="1" stop-color="#8a5ae0" stop-opacity=".35"/></linearGradient>` +
  `<g id="kpa"><path d="M-.18-13.6h.36V.4h-.36z" fill="#9a90b8"/><path d="M-.32.2h.64v1.4a1.1 1.1 0 0 1-2.2 0v-.5h.6v.5a.5.5 0 0 0 1 0z" fill="#3b2418"/></g>` +
  `<g id="kpd"><path d="M-10 4.2C-9.6 1.2-5.4-.2 0-.2S9.6 1.2 10 4.2Q7.6 3.2 5 4Q2.5 3 0 3.9Q-2.5 3-5 4Q-7.6 3.2-10 4.2Z"/><path d="M0-.2L-5 4M0-.2V3.9M0-.2L5 4" stroke="#fff" stroke-opacity=".25" stroke-width=".14" fill="none"/><path d="M-8.6 2.4C-7 .9-4.4.3-1.8.3C-4.4 1-6.6 1.6-8.6 2.4Z" fill="#fff" fill-opacity=".55"/></g>` +
  `<g id="kpf"><use href="#kpa"/><use href="#kpd" fill="url(#kpu)" transform="translate(0 -12.6)scale(.09 2.3)"/></g>`
const GOTAS_T = [[0, 0.62], [0.27, 0.7], [0.5, 0.58], [0.13, 0.75]] as const
const GOTAS = `<g class="kps" opacity="0" fill="none" stroke="#e4ddff" stroke-width=".22" stroke-linecap="round">${[[-6.6, 1.4, 0, 0.62], [-2.2, 0.1, 0.27, 0.7], [2.7, 0.3, 0.5, 0.58], [7, 1.8, 0.13, 0.75]].map(([x, y], k) => `<g transform="translate(${x} ${y})"><path class="kgo kg${k}" d="M-.5-.1l-.6-.8M.5-.1l.6-.8M0-.3v-1"/></g>`).join('')}</g>`
const mano = (g: string, c: string) => `<g class="${g}" opacity="0" transform="translate(16.4 5)rotate(-22)"><use href="#kpa"/><g transform="translate(0 -12.6)"><g class="${c}" transform="scale(.09 2.3)"><use href="#kpd" fill="url(#kpu)"/></g>${g === 'kpm' ? GOTAS : ''}</g></g>`
const apoyado = (clase = '') => `<g${clase ? ` class="${clase}"` : ''} transform="translate(1330 752)rotate(-170)scale(${U})"><use href="#kpf"/></g>`
const CSS_TAREA =
  TAREA.css +
  `.ktm .kw1,.ktm .kw2{animation-duration:.3s}` +
  `.kpl{animation:kpl ${D_TAREA}s linear infinite}@keyframes kpl{0%,5%{transform:${APOYADO}}9%{opacity:1;transform:${EN_MANO}}9.1%,76.9%{opacity:0}77%{opacity:1;transform:${EN_MANO}}81%,100%{transform:${APOYADO}}}` +
  `.kpm{animation:kpm ${D_TAREA}s steps(1) infinite}@keyframes kpm{0%{opacity:0}9.05%{opacity:1}77%,100%{opacity:0}}` +
  `.kpc{animation:kpc ${D_TAREA}s ease-in-out infinite}@keyframes kpc{0%,10%{transform:${CERRADO}}16%,69%{transform:none}75%,100%{transform:${CERRADO}}}` +
  `.kps{animation:kps ${D_TAREA}s linear infinite}@keyframes kps{0%,15%{opacity:0}17%,68%{opacity:1}70%,100%{opacity:0}}` +
  `.kgo{animation:kgo .62s ease-out infinite}@keyframes kgo{0%{opacity:0;transform:scale(.2)}25%{opacity:.9}100%{opacity:0;transform:translateY(-.9px) scale(1.25)}}`
const SALIDA_X = 1690
// Un letrero de pie que se enciende al soldarlo, un trapeador para la losa y una caña que saca un pez.
const LETRERO = '<path d="M-10.4 10L-9.4 5H-8.2L-9.2 10zM-.6 10L-1.6 5H-2.8L-1.8 10z" fill="#4a3166"/><rect x="-10.6" y="-2" width="10.2" height="8" rx=".9" fill="#5a3f78"/><rect x="-10" y="-1.4" width="9" height="6.8" rx=".5" fill="#12091e"/>'
const PEZ = 'M-9 2Q-6.4-1-3.9 2L-2.1.4V3.6L-3.9 2Q-6.4 5-9 2z'
const TAREAS: Tarea[] = [
  {
    sitio: [1448, 794],
    ciclo: 3.6,
    cabeza: [14, -10],
    carga: `${LETRERO}<path d="${PEZ}" fill="none" stroke="#6a5f86" stroke-width=".5"/>`,
    faena: `${LETRERO}<path d="${PEZ}" fill="none" stroke="#6a5f86" stroke-width=".5"/><g class="wa yb0" fill="none"><path d="${PEZ}" stroke="#35e4ff" stroke-opacity=".3" stroke-width="1.7"/><path d="${PEZ}" stroke="#9ff4ff" stroke-width=".6"/></g>`,
    mano: '<g class="wb yb0"><path id="yt0" d="M2.4 5.6L-.2 4.6L.1 3.6L2.8 4.5zM-.2 4.3L-1.8 3.7" fill="#c9bfe0" stroke="#c9bfe0" stroke-width=".4"/></g>',
    efecto: '<g class="wc yb0" opacity="0"><circle cx="-2" cy="3.6" r="7" fill="url(#hy)"/><path d="M-2 1L-1.5 3.1L.6 3.6L-1.5 4.1L-2 6.2L-2.5 4.1L-4.6 3.6L-2.5 3.1z" fill="#fffbe6"/><path d="M-3.4 6l-1 1.6M-1 6.4l.4 1.8M-4.6 5l-1.8.7" stroke="#ffd36b" stroke-width=".45" stroke-linecap="round"/></g>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,62%,100%{transform:none}16%,28%,36%,48%{transform:translateX(-1px)rotate(-5deg)}32%{transform:translateX(-.6px)rotate(-3deg)}72%{transform:translateY(-1.6px)}80%{transform:scale(1.04,.92)}}.wa{animation-name:wa}@keyframes wa{0%,20%{opacity:0}22%{opacity:.9}26%,40%{opacity:.1}43%{opacity:1}47%{opacity:.3}52%,90%{opacity:1}94%{opacity:.2}96%{opacity:.7}100%{opacity:0}}.wb{animation-name:wb}@keyframes wb{0%,8%,62%,100%{transform:translate(1.4px,1px)}16%,48%{transform:none}}.wc{animation-name:wc}@keyframes wc{0%,17%,30%,37%,50%,100%{opacity:0}19%,24%,39%,46%{opacity:1}21.5%,42%{opacity:.35}}',
  },
  {
    sitio: [1510, 798],
    ciclo: 2.6,
    mano: '<g class="wd yb1"><g id="yt1"><path d="M4.4-4.6L5.4-4.1L-3.2 7L-4.1 6.3z" fill="#b9add2"/><path d="M-2.6 5.6L-5 4.6L-9.4 9.4Q-6 10.9-2 10z" fill="#ece6f6"/><path d="M-5 4.6L-2.6 5.6L-2.4 6.8L-6 5.8z" fill="#ff4fb4"/><path d="M-7.2 9.8L-4.8 6.8M-4.8 10.2L-3.6 7.1" stroke="#a99bc6" stroke-width=".5"/></g></g>',
    efecto: '<g class="we yb1" opacity="0" fill="#a9f3ff"><path d="M-11 9.4q-.9-1.5 0-2.8q.9 1.3 0 2.8zM-13.2 8.2q-.7-1.2 0-2.2q.7 1 0 2.2zM-9.2 7.4q-.6-1 0-1.9q.6.9 0 1.9z"/><path d="M-14 10.3h7v.5h-7z" fill-opacity=".6"/></g>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,6%,96%,100%{transform:none}20%,66%{transform:translateX(1.6px)rotate(5deg)}42%,86%{transform:translateX(-1.6px)rotate(-5deg)}}.wd{animation-name:wd;transform-origin:3px -1px}@keyframes wd{0%,6%,96%,100%{transform:none}20%,66%{transform:rotate(-14deg)}42%,86%{transform:translateX(-2px)rotate(14deg)}}.we{animation-name:we}@keyframes we{0%,26%,58%,70%,100%{opacity:0;transform:none}36%,80%{opacity:.95;transform:translate(-1.5px,-1.6px)}50%,94%{opacity:0;transform:translate(-5px,2px)}}',
  },
  {
    sitio: [1572, 795],
    ciclo: 6,
    mano: '<g class="wf yb2"><path id="yt2" d="M3.2 6.4L-7-7L-7.5-6.7L2.3 7.1z" fill="#d9a066" stroke="#d9a066" stroke-width=".3"/></g>',
    efecto: '<g class="wg yb2"><path d="M-7.2-6.8V17" stroke="#efe9ff" stroke-opacity=".75" stroke-width=".22"/></g><g class="wj yb2"><circle cx="-7.2" cy="17" r=".95" fill="#ff4fb4"/><path d="M-8.15 17a.95.95 0 0 1 1.9 0z" fill="#fff"/><g class="wh yb2" opacity="0"><path d="M-7.2 17v1.6" stroke="#efe9ff" stroke-width=".22"/><path d="M-7.2 18.3q2 1.6 0 4l1.3 1.7h-2.6l1.3-1.7q-2-2.4 0-4z" fill="#5fe6d8"/></g></g><g class="wi yb2" fill="none" stroke="#c9bfff" stroke-width=".35"><path d="M-10 17.5a2.8.6 0 1 0 5.6 0a2.8.6 0 1 0-5.6 0"/></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,55%,88%,100%{transform:none}62%,76%{transform:translateX(1.6px)rotate(8deg)}69%{transform:translate(1.6px,-1.6px)rotate(8deg)}}.wf{animation-name:wf;transform-origin:3px 6px}@keyframes wf{0%,55%,88%,100%{transform:none}62%,76%{transform:rotate(9deg)}}.wg{animation-name:wg;transform-origin:-7.2px -6.8px}@keyframes wg{0%,16%,32%,48%,88%,100%{transform:none}8%,24%,40%{transform:scaleY(1.03)}55%{transform:scaleY(1.09)}62%,76%{transform:translate(6.2px,-3.3px)scaleY(.58)}69%{transform:translate(6.2px,-4.9px)scaleY(.58)}}.wj{animation-name:wj}@keyframes wj{0%,16%,32%,48%,88%,100%{transform:none}8%,24%,40%{transform:translateY(.7px)}55%{transform:translateY(2.1px)}62%,76%{transform:translate(6.2px,-13.3px)}69%{transform:translate(6.2px,-14.9px)}}.wh{animation-name:wh}@keyframes wh{0%,57%,86%,100%{opacity:0}59%,80%{opacity:1}}.wi{animation-name:wi;transform-origin:-7.2px 17.5px}@keyframes wi{0%,50%,90%,100%{opacity:.5;transform:none}25%{opacity:.25;transform:scale(1.25)}56%{opacity:.95;transform:scale(1.3)}64%{opacity:.5;transform:scale(2)}72%,84%{opacity:0;transform:scale(2.3)}}',
  },
]
const CSS_TROPIEZO =
  `.kxr{transform-origin:-20px 0;animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:translate(3px,0) rotate(-5deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}17%{transform:translate(-5px,0) rotate(-30deg)}22%{transform:translate(-5px,0) rotate(-24deg)}26%,60%{transform:translate(-5px,0) rotate(-27deg);animation-timing-function:ease-out}76%{transform:translate(-2px,-6px) rotate(-6deg)}88%,100%{transform:none}}` +
  `.kxp{opacity:0;animation:kxp .85s cubic-bezier(.3,.6,.5,1) 1 both}@keyframes kxp{0%{opacity:0;transform:none}10%{opacity:.9}45%{transform:translate(calc(var(--x)*.55),var(--y))}100%{opacity:0;transform:translate(var(--x),2px)}}` +
  `.kxq{opacity:0;animation:kxq .7s ease-out 1 both}@keyframes kxq{0%{opacity:0;transform:scale(.3,.1)}15%{opacity:.75}100%{opacity:0;transform:scale(1.4,1)}}`
const SALPICA = [[-16, -11, 0], [-7, -16, 0.05], [5, -14, 0.03], [14, -9, 0.09]] as const

// Muelle del vaporetto sobre pilotes: losa mojada en perspectiva, bitas, baranda, máquina de bebidas y refugio.
const barR = azar(71)
const BARROTES = (() => {
  let d = ''
  for (let x = 1078; x < 1640; x += 38 + barR.r() * 8) if (x < 1170 || x > 1346) d += `M${Math.round(x)} 757h2.2v28h-2.2z`
  return d
})()
const JUNTAS = Array.from({ length: 13 }, (_, i) => { const x = 1160 + i * 40; return `M${x} 801L${f1(800 + (x - 800) * 0.787)} 785` }).join('')
const PILOTES = [1152, 1296, 1440, 1584]
const bita = (x: number) => `<path d="M${x - 5} 772h10v36h-10z" fill="url(#pi)"/><path d="M${x - 6.5} 768h13v5h-13z" fill="#5a3672"/><path d="M${x - 5.6} 786h11.2v2.4h-11.2zM${x - 5.6} 790h11.2v2.4h-11.2z" fill="#c9a67c" fill-opacity=".6"/>`
const MAQUINA =
  `<path d="M1180 738h27v49h-27z" fill="#1c5f7c"/><path d="M1176 740l4-2v49l-4-1.500z" fill="#5cc7dd"/><path d="M1183 742h17v26h-17z" fill="#d8f8ff"/><path d="M1183 771h17v4h-17zM1184.500 779h14v5h-14z" fill="#0b2433"/><path d="M1202 744h3v9h-3z" fill="#ffd36b"/>` +
  `<g fill="none" stroke-width="6" stroke-dasharray="2.3 1.1"><path d="M1184.5 747.5h15" stroke="#e0478f"/><path d="M1184.5 756h15" stroke="#2f8f6a"/><path d="M1184.5 764.5h15" stroke="#e08a3a"/></g>`
const PASARELA =
  `<path d="${PILOTES.map(x => `M${x - 6} 808h12v20h-12z`).join('')}" fill="url(#pilo)"/><path d="M1070 794L1128 811H1640V822H1140Q1096 812 1070 800z" fill="#05020a" fill-opacity=".62"/>` +
  `<path d="M1058 785H1640V801H1128z" fill="url(#losa)"/><path d="${JUNTAS}" stroke="#120a20" stroke-opacity=".7" stroke-width="1.1"/><path d="M1093 793H1640" stroke="#120a20" stroke-opacity=".4"/>` 
const CUBIERTA =
  `<path d="M1058 757H1170v1.8H1058zM1058 770H1170v1.4H1058zM1346 757h294v1.800h-294zM1346 770h294v1.4h-294zM1058 757h2.4v28h-2.4z${BARROTES}" fill="#4a3166"/>` +
  `<g transform="translate(1102 772)"><circle r="7.5" fill="none" stroke="#e8e0ee" stroke-width="4"/><circle r="7.5" fill="none" stroke="#e2543c" stroke-width="4" stroke-dasharray="5.9 5.88"/></g>` +
  MAQUINA +
  `<path d="M1238 724h96v63h-96z" fill="#150b26" fill-opacity=".72"/><path d="M1300 732h28v50h-28z" fill="url(#kad)"/><path d="M1262 724h7l-20 63h-7z" fill="#fff" fill-opacity=".07"/><path d="M1240 771h52v3.400h-52zM1246 774h3v12h-3zM1284 774h3v12h-3z" fill="#4a3166"/><path d="M1235 721h3.2v67h-3.2zM1332 721h3.2v67h-3.2z" fill="#5a3f78"/>` +
  `<path d="M1058 785L1128 801V811L1058 793z" fill="#3b2052"/><path d="M1128 801H1640V811H1128z" fill="#1a0f2b"/><path d="M1058 785L1128 801H1640" stroke="#8a5aa6" stroke-width="1.2" fill="none"/>` +
  bita(1139) + bita(1606) +
  `<path d="M1281 724L1256 789H1318L1293 724z" fill="url(#conog)"/><ellipse cx="1287" cy="794" rx="44" ry="6" fill="url(#hl)" opacity=".4"/>` +
  `<path d="M1220 711h132l-4 12h-124z" fill="url(#metal)"/><path d="M1220 711h132v1.4h-132z" fill="#a06ab8"/><path d="M1281 722h12v2h-12z" fill="#fff6e0"/>`
const NEON_PASARELA = `<g fill="none"><path d="M1228 721.5h116M1132 806.5H1640" stroke="#ff4fb4" stroke-opacity=".2" stroke-width="6"/><path d="M1228 721.5h116M1132 806.5H1640" stroke="#ff8fd0" stroke-opacity=".75" stroke-width="1.4"/><path d="M1150 829H1560" stroke="#ff4fb4" stroke-opacity=".4" stroke-width="1.6" stroke-dasharray="26 5 11 9 40 14 7 22"/><path d="M1164 835H1540" stroke="#ff4fb4" stroke-opacity=".28" stroke-width="1.8" stroke-dasharray="14 19 33 27 9 41"/><path d="M1190 843H1500" stroke="#ff4fb4" stroke-opacity=".18" stroke-width="2.2" stroke-dasharray="22 60 41 88 12 30"/></g><circle cx="1190" cy="760" r="38" fill="url(#hc)" opacity=".5"/>`
const BRILLO_PASARELA = '<ellipse cx="1206" cy="793" rx="62" ry="8" fill="url(#rc)" fill-opacity=".5"/><ellipse cx="1385" cy="793" rx="74" ry="8" fill="url(#rc)" fill-opacity=".55"/><ellipse cx="1296" cy="793" rx="70" ry="8" fill="url(#rp)" fill-opacity=".5"/>'

const CSS_COMPAS =
  `.fx{opacity:0;animation:fx 1.4s cubic-bezier(.15,.7,.3,1) 1 forwards}@keyframes fx{0%{opacity:0;transform:scale(.12)}.5%{opacity:1}45%{opacity:1}100%{opacity:0;transform:scale(1)}}` +
  `.fc{animation:fc 1.4s ease-in 1 both}@keyframes fc{from{transform:translateY(0)}to{transform:translateY(26px)}}` +
  `.fg{opacity:0;animation:fg 1.2s ease-out 1 forwards}@keyframes fg{0%{opacity:0}12%{opacity:.55}100%{opacity:0}}` +
  FUEGOS.map((f, i) => `.fr${i}{animation:fr${i} .5s cubic-bezier(.2,.6,.4,1) 1 both}@keyframes fr${i}{0%{opacity:0;transform:translateY(${f.y0 - f.y}px)}1%,80%{opacity:1}100%{opacity:0;transform:translateY(0)}}`).join('')

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS, `.ktm .kw1{animation-delay:${enFase(ahoraMs, 0.3)}}.ktm .kw2{animation-delay:${enFase(ahoraMs, 0.3, 0.15)}}`, GOTAS_T.map(([d, t], k) => `.kgo.kg${k}{animation-duration:${t}s;animation-delay:${enFase(ahoraMs, t, d)}}`).join(''))
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const gotas = SALPICA.map(([x, y, d]) => `<path class="kxp ${compas.en('kxp', 0.4 + d)}" style="--x:${x}px;--y:${y}px" d="M0-2.4c1.1 1.5 1.3 2.8 0 2.8s-1.1-1.3 0-2.8z"/>`).join('')
      const corona = `<path class="kxq ${compas.en('kxq', 0.42)}" d="M-9 0c2-1 2.6-4 3.4-6.4c.4 2.6 1 4 1.8 4.4c.8-1.6 1.2-4.6 2.2-7c.6 3.2 1.2 5 2 5.8c.8-1 1.6-2.6 2.2-4.6c.4 2.6.6 4.6.4 7.8z" fill-opacity=".6"/>`
      return `<g class="kxr ${compas.en('kxr')}">${html}</g><g transform="translate(-4 0)scale(1.5)" fill="#cfc4ff">${corona}${gotas}</g>`
    }
    return html
  }

  let principal: string
  const tarea = enTarea(s)
  const fase = faseAlParar(s, D_TAREA)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(fase), REFUGIO, s.tareaMs, ahoraMs) : null
  const total = vuelta ? vuelta.dur + 1.2 : 0
  const guarda = !!vuelta && fase >= 0.09 && fase < 0.77 && enCurso(s.tareaMs, ahoraMs, total * 1000)
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const anim = (n: string, dur: number) => `.${n}{animation:${n} ${dur.toFixed(2)}s linear -${t.toFixed(2)}s 1 both}`
  // Cortada mientras el paraguas va o vuelve del poste: termina el viaje hacia el poste desde donde estaba.
  const ida = fase >= 0.05 && fase < 0.09
  const vuelo = !!vuelta && (ida || (fase >= 0.77 && fase < 0.81))
  if (vuelo) {
    const u = ida ? (fase - 0.05) / 0.04 : (fase - 0.77) / 0.04
    const dur = Math.max(0.05, (ida ? u : 1 - u) * 0.04 * D_TAREA)
    if (t < dur) reglas.push(`${anim('kvl', dur)}@keyframes kvl{from{transform:${ida ? pose(POSE_APOYO, POSE_MANO, u) : pose(POSE_MANO, POSE_APOYO, u)}}to{transform:${APOYADO}}}`)
  }
  let enMano = ''
  if (vuelta && guarda) {
    const pc = (t: number) => +((t / total) * 100).toFixed(1)
    const a = pc(vuelta.dur + 0.7)
    const b = pc(vuelta.dur + 0.75)
    reglas.push(
      `${anim('kvm', total)}@keyframes kvm{0%,${a}%{opacity:1}${b}%,100%{opacity:0}}${anim('kvl', total)}@keyframes kvl{0%,${a}%{opacity:0;transform:${EN_MANO}}${b}%{opacity:1}100%{transform:${APOYADO}}}` +
        (apertura(fase) > 0 ? `${anim('kvc', total)}@keyframes kvc{0%,${pc(vuelta.dur)}%{transform:scale(${f2(0.09 + 0.91 * apertura(fase))},${f2(2.3 - 1.3 * apertura(fase))})}${pc(vuelta.dur + 0.55)}%,100%{transform:${CERRADO}}}` : ''),
    )
    enMano = mano('kvm', 'kvc')
  }
  if (tarea) {
    reglas.push(CSS_TAREA, `.kt,.kto,.ktq,.ktm,.kpl,.kpm,.kpc,.kps{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>${mano('kpm', 'kpc')}`
    principal = `<g transform="translate(${REFUGIO[0]} ${REFUGIO[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g>${apoyado('kpl')}`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    principal = figura(REFUGIO, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira: TAREA.lugar(fase)[0] < REFUGIO[0] ? 1 : -1 }) + enMano))}`, 'kv') + apoyado(guarda || vuelo ? 'kvl' : '')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}" x="-1"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? GLOBO : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(REFUGIO, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${enMano}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`) + apoyado(guarda || vuelo ? 'kvl' : '')
  }

  const fiesta = ev === 'cometa' || ev === 'envio'
  const ayudantes = cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA_X, UA, fiesta ? retrasoEvento(s, ahoraMs)() : '')
  if (fiesta) reglas.push(CSS_FIESTA)
  if (ev === 'rayo') reglas.push(CSS_TROPIEZO)

  return `${principal}${ayudantes}`
}

export function neon(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  const msT = msTrabajados(s, ahoraMs)
  const fraccion = (D: number, k: number, extra: number) => ((((ahoraMs / 1000 + extra + ((k - 1) * msT) / 1000) / D) % 1) + 1) % 1

  const hayC = enCurso(s.contextoMs, ahoraMs)
  const hayL = enCurso(s.limiteMs, ahoraMs)
  const antesC = hayC ? s.contextoAntes : s.contexto
  const antesL = hayL ? s.limiteAntes : s.limite
  const w0 = s.trabajoAntes
  const w1 = s.trabajando ? 1 : 0
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const extras = s.trabajando || hayTrabajo
  const reglas: string[] = []
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + CSS_COMPAS)
  const ret = `style="animation-delay:${retraso()}"`

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const vn = unionItems(NV, c, cA, c !== cA)
  if (vn.total > vn.desde) reglas.push(vn.sale ? pasoC('xfo', 'opacity:1') : pasoC('xfi', 'opacity:0'))

  const apaga = (html: string) => (ev === 'rayo' ? `<g class="ap" ${ret}>${html}</g>` : html)
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))

  const conTransicion = (f: (ini: number, fin: number) => string) => {
    const trans = vn.total > vn.desde ? (vn.sale ? `<g class="xfo" opacity="0">${f(vn.desde, vn.total)}</g>` : `<g class="xfi">${f(vn.desde, vn.total)}</g>`) : ''
    return f(0, vn.desde) + trans
  }
  const cierra = ev === 'compacta'
  const quedanAOscuras = vn.sale && s.contextoMs === s.eventoMs
  const tramos = new Map<string, number>()
  const porCierre = (ini: number, fin: number, f: (vs: V[]) => string) => {
    const vuelven = !(quedanAOscuras && ini === vn.desde && fin === vn.total)
    const g = new Map<string, V[]>()
    for (let i = ini; i < fin; i++) {
      if (VENT[i]![1] !== 3) continue
      const k = vuelven ? CIERRE[i]! : CIERRE[i]!.split('|')[0]!
      g.set(k, [...(g.get(k) ?? []), VENT[i]!])
    }
    return [...g]
      .map(([k, vs]) => {
        const html = f(vs)
        if (!html) return ''
        if (!tramos.has(k)) tramos.set(k, tramos.size)
        return `<g class="c${tramos.get(k)}">${html}</g>`
      })
      .join('')
  }
  const ventanas = (l: number) => `<g fill="none"${l < 3 ? ` stroke-opacity="${OPL[l]}"` : ''}>${conTransicion((a, b) => (cierra && l === 3 && (a === 0 || vn.sale) ? porCierre(a, b, vs => trazos(vs, 3)) : luces(l, a, b)))}</g>`

  const L = unidad(s.limite, 0)
  const LA = unidad(antesL, 0)
  const estado = (u: number, v: number) => (v >= u ? 3 : v >= u - 0.05 ? 2 : v >= u - 0.12 ? 1 : 0)
  const tL = Math.round(ahoraMs - s.limiteMs)
  const cambia = hayL && tL < 1600
  if (cambia)
    reglas.push(
      `.mu{animation:mu 1.6s linear -${tL}ms 1 both}@keyframes mu{0%{opacity:1}8%{opacity:.1}13%{opacity:1}26%{opacity:.15}31%{opacity:.9}44%{opacity:1}47%{opacity:.3}50%,100%{opacity:0}}` +
        `.re{animation:re 1.6s linear -${tL}ms 1 both}@keyframes re{0%,20%{opacity:0}23%{opacity:.8}27%{opacity:0}40%{opacity:.6}44%{opacity:.1}52%{opacity:1}56%{opacity:.4}62%,100%{opacity:1}}`,
    )
  const vivo = (i: number, j: number, html: string, u = UMBRAL[i]![j]!) => {
    if (!html) return ''
    const e = estado(u, L)
    const e0 = cambia ? estado(u, LA) : e
    if (e === 3) return e0 < 3 ? `<g class="mu" opacity="0">${html}</g>` : ''
    const f = e === 2 ? `<g class="fb" style="${fase(4.3 + i * 0.9 + j * 0.6, 1, i * 1.7 + j)}">${html}</g>` : e === 1 ? `<g class="fa" style="${fase(3.1 + i * 0.7 + j * 0.5, 1, i * 1.3 + j)}">${html}</g>` : html
    return e0 === 3 ? `<g class="re">${f}</g>` : f
  }
  const luzCartel = (i: number, v: number) => f1(UMBRAL[i]!.reduce((a, u, j) => a + PESO[j]! * [1, 0.75, 0.45, 0][estado(u, v)]!, 0))
  const pasoH = pasada(s.limiteMs, ahoraMs, 1600)
  if (cambia) CARTELES.forEach((_, i) => reglas.push(pasoH(`xh${i}`, `opacity:${luzCartel(i, LA)}`)))
  const enCartel = (k: Cartel, html: string) => `<g transform="translate(${k.x} ${k.y}) scale(${k.esc})">${html}</g>`
  const usa = (i: number, j: number) => `<use href="#s${i}${j}"/>`
  // Con el barrio a oscuras quedan la caja y el vidrio de los tubos.
  const cajas = CARTELES.map((k, i) => enCartel(k, `${soporte(k)}<g stroke="#564c6e" stroke-opacity=".5" stroke-width="3.4">${k.segs.map((_, j) => usa(i, j)).join('')}</g>`)).join('')
  // Los tubos firmes de un letrero comparten un solo desenfoque; los que fallan parpadean aparte.
  const encendido = (i: number, js: number[]) => {
    const capa = (ancho: number, color: string[], extra = '') => `<g stroke-width="${ancho}"${extra}>${js.map(j => `<use href="#s${i}${j}" stroke="${color[CARTELES[i]!.segs[j]!.c]}"/>`).join('')}</g>`
    return capa(9, NUCLEO, ' filter="url(#tb)"') + capa(3.6, NUCLEO) + capa(1.3, CALIDO)
  }
  const tubos = CARTELES.map((k, i) => {
    const firmes = k.segs.map((_, j) => j).filter(j => estado(UMBRAL[i]![j]!, L) === 0 && (!cambia || estado(UMBRAL[i]![j]!, LA) === 0))
    return enCartel(k, (firmes.length ? encendido(i, firmes) : '') + k.segs.map((_, j) => (firmes.includes(j) ? '' : vivo(i, j, encendido(i, [j])))).join(''))
  }).join('')
  const alcance = (i: number, html: string) => `<g class="xh${i}" opacity="${luzCartel(i, L)}">${html}</g>`
  const ambiente = CARTELES.map((k, i) => alcance(i, `<ellipse cx="${f1(k.x + (k.w * k.esc) / 2)}" cy="${f1(k.y + (k.h * k.esc) / 2)}" rx="${Math.round(k.w * k.esc * 1.25)}" ry="${Math.round(k.h * k.esc * 1.15)}" fill="url(#${k.halo})" fill-opacity=".5"/>`)).join('')
  const muros = LUZ_MUROS.map((d, i) => alcance(i, d)).join('')
  const menoresOff = `<g fill="none" stroke="#564c6e" stroke-opacity=".5" stroke-width="2"><path d="${MENORES.map(m => m.d).join('')}"/></g>`
  const menores = `<g fill="none" stroke-linecap="round">${MENORES.map(({ u, c, d }, i) => vivo(i + 3, 0, `<g stroke="${NUCLEO[c]}"><path d="${d}" stroke-opacity=".22" stroke-width="9"/><path d="${d}" stroke-width="2.4"/></g><path d="${d}" stroke="${CALIDO[c]}"/>`, u)).join('')}</g>`
  const reflejoCarteles = REFLEJO_CARTELES.map((par, i) => vivo(i, 0, par[0]!) + vivo(i, 1, par[1]!)).join('') + MENORES.map(({ u, c, x }, i) => (x === 1493 ? vivo(i + 3, 0, pilar(x, 20, 830, 150, c ? 'rc' : 'rp', 0.8), u) : '')).join('')

  const auto = (a: (typeof AUTOS)[number]) => {
    const cr = CARRILES[a.ci]!
    const fr = fraccion(cr.D, K_TRAFICO, a.d)
    const x = a.ci === 0 ? X0 + (X1 - X0) * fr : X1 - (X1 - X0) * fr
    return `<g class="${cr.cls}" transform="translate(${Math.round(x)} ${f1(yv(x) - yv(0))})" style="${fase(cr.D, K_TRAFICO, a.d).split(';')[1]}"><use href="#${a.fu ? 'fu' : 'au'}"${a.ci ? ' transform="scale(-.86 .86)"' : ''}/></g>`
  }
  const carril = (ci: number, base: boolean) => `<g transform="translate(0 ${f1(yv(0) + CARRILES[ci]!.y)})"${ci ? ' opacity=".85"' : ''}>${AUTOS.filter(a => a.ci === ci && a.base === base).map(auto).join('')}</g>`
  const trafico = carril(1, true) + carril(0, true) + (extras ? conFundido(carril(1, false) + carril(0, false)) : '')

  const velo = (espera: boolean, calma: boolean) => [espera ? 0 : calma ? 0.5 : 1, espera ? 0 : calma ? 0.3 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xw${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xw${i}" opacity="${veloAhora[i]}">${html}</g>`)
  const calmando = enCurso(s.inactivoMs, ahoraMs, 1500)
  if (calmando) reglas.push(pasada(s.inactivoMs, ahoraMs, 1500)('xn', `opacity:${s.inactivo ? 1 : 0.7}`))
  const tenue = (html: string) => (s.inactivo || calmando ? `<g class="xn" opacity="${s.inactivo ? 0.7 : 1}">${html}</g>` : html)

  const capaLluvia = (i: number, x = 0, D = LLUVIA[i]!.D) => `<g class="rn" style="${fase(D, K_LLUVIA, i * 0.37 + x)}"><use href="#r${i}"${x ? ` x="${x}"` : ''}/><use href="#r${i}" transform="translate(${166.67 + x} -1000)"/></g>`

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<g${cruce ? ` class="xi${i}"` : ''}>${tubo('vl', 216, y, pct(v), '#ff4fb4', '#ffe0f2')}</g>${cruce ? `<g class="xo${i}" opacity="0">${tubo('vl', 216, y, pct(previo), '#ff4fb4', '#ffe0f2')}</g>` : ''}`
  const indicador = `<g class="ind">${IND_FIJO}
${tubo('lb', 34, 47, etq.contexto, '#35e4ff', '#d6fbff')}${valor(53, s.contexto, s.contextoTxt, 0, fundeC)}
${tubo('lb', 34, 103, etq.limite, '#35e4ff', '#d6fbff')}${valor(109, s.limite, s.limiteTxt, 1, fundeL)}</g>`

  const fuego = (f: (typeof FUEGOS)[number], i: number) =>
    `<g transform="translate(${f.x} ${f.y})"><g class="fr ${compas.en(`fr${i}`, f.d)}"><path d="M0 0V30" stroke="url(#estela)" stroke-width="2.2" stroke-linecap="round"/><circle r="2.2" fill="#fff4e0"/></g><g class="fx ${compas.en('fx', f.d + 0.5)}"><circle r="${Math.round(f.R * 1.5)}" fill="url(#${HALOS[f.c]})"/><g class="fc ${compas.en('fc', f.d + 0.5)}"><g fill="none" stroke-linecap="round" transform="scale(${i % 2 ? '-' : ''}${f2(f.R / 80)} ${f2(f.R / 80)})"><use href="#fgo" stroke="${NUCLEO[f.c]}"/><use href="#fgp" stroke="${CALIDO[f.c]}"/></g></g></g></g>`
  const resplandor = (y: number, rx: number, ry: number) => (ev === 'cometa' ? FUEGOS.map(f => `<ellipse class="fg ${compas.en('fg', f.d + 0.5)}" cx="${f.x}" cy="${y < 0 ? f.y : y}" rx="${rx}" ry="${ry}" fill="url(#${HALOS[f.c]})"/>`).join('') : '')
  const destellos = resplandor(-1, 420, 260)
  const fuegos = ev === 'cometa' ? FUEGOS.map(fuego).join('') : ''
  const tren = ev === 'fugaz' ? `<g clip-path="url(#salida)"><g transform="translate(0 548)"><g class="tr" ${ret}>${TREN}</g></g></g>` : ''
  const foco = ev === 'aprueba' || ev === 'reprueba' ? FOCO[ev] : null
  if (foco) reglas.push(`.sg{opacity:0;animation:sg 2.5s ease-in-out 1 both}@keyframes sg{${foco.kf}}`)
  const senal = foco
    ? `<g transform="translate(-573 -220)scale(1.4)">${SENAL}<g class="sg" ${ret}><circle cx="${SX}" cy="${foco.y}" r="34" fill="url(#sgl)"/><ellipse cx="${SX}" cy="549" rx="22" ry="3" fill="url(#sgl)"/><circle cx="${SX}" cy="${foco.y}" r="2.6" fill="${foco.c}"/><circle cx="${SX - 0.5}" cy="${foco.y - 0.4}" r="1.1" fill="#fff" fill-opacity=".75"/></g></g>`
    : `<g transform="translate(-573 -220)scale(1.4)">${SENAL}</g>`
  const llamada = s.clawd
    ? luzEspera(s, ahoraMs, reglas, 'translate(1314 731)', 120, `<ellipse cy="33" rx="96" ry="7" fill="url(#leg)"/><path d="M-14-25h28v50h-28Z" fill="${AMBAR}" fill-opacity=".9"/><path d="M-8-2.5h4v4h-4ZM-2-2.5h4v4h-4ZM4-2.5h4v4h-4Z" fill="#2a1206"/>`)
    : luzEspera(s, ahoraMs, reglas, `translate(${SX} 480.5)`, 95, `<circle r="2.6" fill="${AMBAR}"/><circle r="1.1" fill="#fff0cc"/>`)
  const rayo = ev === 'rayo' ? `<g class="bo" ${ret}>${RAYO}</g>` : ''
  const nubeLuz = ev === 'rayo' ? `<ellipse class="cf" ${ret} cx="1200" cy="60" rx="340" ry="130" fill="url(#hrayo)"/>` : ''
  const capa3 = apaga(ventanas(3))
  if (cierra) reglas.push('.cl{animation:cl 3s linear 1 both}@keyframes cl{0%,42%{opacity:1}48%,78%{opacity:0}88%,100%{opacity:1}}')
  const q = (t: number) => f1((t / 3) * 100)
  for (const [k, n] of tramos) {
    const [a, b] = k.split('|').map(Number) as [number, number | undefined]
    const vuelta = b === undefined ? '' : `${q(b + 0.07)}%{opacity:.75}${q(b + 0.13)}%{opacity:.1}${q(b + 0.22)}%{opacity:.9}${q(b + 0.36)}%{opacity:1}`
    reglas.push(`.c${n}{animation:c${n} 3s linear ${retraso()} 1 both}@keyframes c${n}{${q(a)}%{opacity:1}${q(a + 0.05)}%{opacity:.35}${q(a + 0.14)}%,${b === undefined ? 100 : q(b)}%{opacity:0}${vuelta}}`)
  }
  const zepelin = ev === 'envio' ? dirigible(s.idioma === 'es' ? '¡ENVIADO!' : 'SHIPPED!', ret) : ''
  if (ev === 'envio')
    reglas.push(
      `.dg{opacity:0;animation:dg 3s linear 1 both}@keyframes dg{0%{opacity:0;transform:translate(1080px,106px)}12%{opacity:1}55%{transform:translate(972px,160px)}82%{opacity:1}100%{opacity:0;transform:translate(916px,172px)}}` +
        `.lo{opacity:0;animation:lo 3s linear 1 both}@keyframes lo{0%,6%{opacity:0}8%{opacity:.9}10%{opacity:.15}13%,100%{opacity:1}}` +
        `.ch,.cj{animation:ch 3s steps(1) 1 both}.cj{animation-name:cj}@keyframes ch{${MARQUESINA(1)}}@keyframes cj{${MARQUESINA(0)}}` +
        `.bk{opacity:.15;animation:bk 3s linear 1 both}@keyframes bk{0%,14%,47%,80%{opacity:.15}10%,43%,76%{opacity:1}}` +
        `.lt{font:800 11px 'Segoe UI',system-ui,sans-serif;letter-spacing:1px;text-anchor:middle}`,
    )
  const destello = ev === 'rayo' ? `<rect class="fl" ${ret} width="1600" height="1000" fill="#c9b8ff"/>` : ''
  const pasarela = s.clawd ? `<g transform="translate(0 -26)">${PASARELA}${tenue(apaga(alcance(2, BRILLO_PASARELA)))}${CUBIERTA}${apaga(NEON_PASARELA)}${escenaClawd(s, ahoraMs, ev, reglas, compas)}</g>` : ''
  const defsClawd = s.clawd ? CLAWD_DEFS + DEFS_PARAGUAS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0b0719"/><stop offset=".35" stop-color="#1d0e39"/><stop offset=".65" stop-color="#4a1a5e"/><stop offset="1" stop-color="#9a3190"/></linearGradient>
<linearGradient id="nf" gradientUnits="userSpaceOnUse" x1="0" y1="190" x2="0" y2="706"><stop offset="0" stop-color="#150c27"/><stop offset="1" stop-color="#1e1030"/></linearGradient>
<linearGradient id="nl" gradientUnits="userSpaceOnUse" x1="0" y1="190" x2="0" y2="706"><stop offset="0" stop-color="#2c1846"/><stop offset="1" stop-color="#4d2362"/></linearGradient>
<linearGradient id="n1" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="620"><stop offset="0" stop-color="#150b2a"/><stop offset=".5" stop-color="#371650"/><stop offset="1" stop-color="#7a2a7c"/></linearGradient>
<linearGradient id="n2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="620"><stop offset="0" stop-color="#23123e"/><stop offset=".5" stop-color="#55205f"/><stop offset="1" stop-color="#a0418f"/></linearGradient>
<linearGradient id="n3" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="620"><stop offset="0" stop-color="#33194f"/><stop offset=".5" stop-color="#75306f"/><stop offset="1" stop-color="#c0589c"/></linearGradient>
<linearGradient id="fas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#35204f"/><stop offset="1" stop-color="#1a0f2b"/></linearGradient>
<linearGradient id="pd"><stop offset="0" stop-color="#0d0719"/><stop offset=".6" stop-color="#1f1232"/><stop offset="1" stop-color="#54306e"/></linearGradient><linearGradient id="pi"><stop offset="0" stop-color="#54306e"/><stop offset=".4" stop-color="#1f1232"/><stop offset="1" stop-color="#0d0719"/></linearGradient>
<linearGradient id="pilo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0f2b"/><stop offset="1" stop-color="#0a0514"/></linearGradient>
<linearGradient id="losa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1740"/><stop offset="1" stop-color="#4a2a62"/></linearGradient>
<linearGradient id="masa" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="0">${[[0, 0.82], [0.215, 0.78], [0.28, 0], [0.7, 0], [0.752, 0.78], [1, 0.82]].map(([o, a]) => `<stop offset="${o}" stop-color="#0e0719" stop-opacity="${a}"/>`).join('')}</linearGradient>
<linearGradient id="puente" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0618" stop-opacity="0"/><stop offset=".4" stop-color="#0c0618" stop-opacity=".5"/><stop offset="1" stop-color="#0c0618" stop-opacity="0"/></linearGradient>
${[['rp', '#ff4fb4'], ['rc', '#2fdcf8'], ['ra', '#ffc98a']].map(([id, c]) => `<radialGradient id="${id}">${[[0, 0.95], [0.45, 0.62], [0.75, 0.22], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`).join('')}
<radialGradient id="rm" cx=".5" cy="0" r="1" gradientTransform="translate(.25 0)scale(.5 1)">${[[0, 0.75], [0.5, 0.36], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="#ffc27a" stop-opacity="${a}"/>`).join('')}</radialGradient>
<path id="valles" d="${R.AGUA.valles}" fill="#0e0719" fill-opacity=".62" stroke="none"/><path id="crestas" d="${R.AGUA.crestas}" fill="#d79aec" fill-opacity=".17" stroke="none"/><path id="rpila" d="${R.AGUA.pila}" fill="#0c0618" fill-opacity=".6" stroke="none"/>
<radialGradient id="hz"><stop offset="0" stop-color="#ff5fc0" stop-opacity=".5"/><stop offset=".6" stop-color="#ff4fb4" stop-opacity=".16"/><stop offset="1" stop-color="#ff4fb4" stop-opacity="0"/></radialGradient>
<filter id="ib" filterUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="190"><feGaussianBlur stdDeviation="3"/></filter>
<radialGradient id="indw"><stop offset="0" stop-color="#ff4fb4" stop-opacity=".16"/><stop offset="1" stop-color="#ff4fb4" stop-opacity="0"/></radialGradient>
<filter id="tb" filterUnits="userSpaceOnUse" x="-40" y="-40" width="220" height="220"><feGaussianBlur stdDeviation="4"/></filter>
${ev === 'fugaz' ? `<clipPath id="salida"><rect x="1190" y="470" width="600" height="110"/></clipPath>` : ''}
<radialGradient id="bruma"><stop offset="0" stop-color="#d04aa4" stop-opacity=".4"/><stop offset=".5" stop-color="#c03a9a" stop-opacity=".16"/><stop offset="1" stop-color="#c03a9a" stop-opacity="0"/></radialGradient>
<linearGradient id="agua" x1="0" y1="712" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5b2165"/><stop offset=".22" stop-color="#3a164d"/><stop offset=".6" stop-color="#1d0e33"/><stop offset="1" stop-color="#120a22"/></linearGradient>
<linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2243"/><stop offset="1" stop-color="#140d22"/></linearGradient>
<linearGradient id="placa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1129"/><stop offset="1" stop-color="#0b0614"/></linearGradient>
${ev === 'fugaz' ? `<linearGradient id="vagon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2758"/><stop offset=".5" stop-color="#1c1030"/><stop offset="1" stop-color="#120a20"/></linearGradient>` : ''}
<linearGradient id="anden" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd896"/><stop offset="1" stop-color="#d98a4e"/></linearGradient>
<linearGradient id="conog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".2"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></linearGradient>
${ev === 'cometa' ? `<linearGradient id="estela" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="30"><stop offset="0" stop-color="#fff4e0"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></linearGradient>` : ''}
<radialGradient id="perno" cx=".35" cy=".35"><stop offset="0" stop-color="#8a78b0"/><stop offset="1" stop-color="#2a1f40"/></radialGradient>
<radialGradient id="hp"><stop offset="0" stop-color="#ff4fb4" stop-opacity=".5"/><stop offset="1" stop-color="#ff4fb4" stop-opacity="0"/></radialGradient>
<radialGradient id="hc"><stop offset="0" stop-color="#35e4ff" stop-opacity=".45"/><stop offset="1" stop-color="#35e4ff" stop-opacity="0"/></radialGradient>
<radialGradient id="hy"><stop offset="0" stop-color="#ffd36b" stop-opacity=".5"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
<radialGradient id="hl"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".7"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>
${ev === 'rayo' ? `<radialGradient id="hrayo"><stop offset="0" stop-color="#e2d8ff" stop-opacity=".9"/><stop offset="1" stop-color="#b9a6ff" stop-opacity="0"/></radialGradient>` : ''}
${[['hr', '#ffc9cf', '#ff2d55', 0.17], ['hw', '#ffffff', '#e2f4ff', 0.15]].map(([id, a, b, r]) => `<radialGradient id="${id}"><stop offset="${r}" stop-color="${a}"/><stop offset="${+r! + 0.05}" stop-color="${b}" stop-opacity=".7"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>`).join('')}
${ev === 'fugaz' ? `<radialGradient id="hlz"><stop offset="0" stop-color="#ffc766" stop-opacity=".35"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient>` : ''}
<linearGradient id="haz" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff4dc" stop-opacity=".38"/><stop offset="1" stop-color="#fff4dc" stop-opacity="0"/></linearGradient>
${DEFS_MUROS}${DEFS_PILAS}${DEFS_FAROL}
<g id="au"><path d="M20 -7L64 -12V-1Z" fill="url(#haz)"/><path d="M-20 0v-5q0-2.5 3-3l6-1.2 4.5-4.3q1-.8 2.5-.8h9q1.6 0 2.8.9l5.2 4.2 5 .9q2 .4 2 2.4V0z" fill="#170d27"/><path d="M-7 -9.2l3.4-3.3h5.6v3.3zM3.6 -9.2v-3.3h3.4l3.6 3.3z" fill="#4a3a6a" fill-opacity=".6"/><circle cx="19" cy="-6.5" r="9" fill="url(#hw)"/><circle cx="-19.5" cy="-6.5" r="6" fill="url(#hr)"/></g>
<g id="fu"><path d="M24 -8L70 -13V-2Z" fill="url(#haz)"/><path d="M-24 0v-16q0-2 2-2h34q2 0 3.4 1.4l6 6.6q2.6.6 2.6 3V0z" fill="#150c24"/><path d="M13 -16h2l5.4 5.8H13z" fill="#4a3a6a" fill-opacity=".6"/><circle cx="23" cy="-7" r="9" fill="url(#hw)"/><circle cx="-23.5" cy="-8" r="6" fill="url(#hr)"/></g>
${DEFS_LLUVIA}
${DEFS_SEGS}${ev === 'envio' ? DEFS_DIRIGIBLE : ''}${ev === 'cometa' ? DEFS_FUEGO : ''}${defsClawd}${foco ? `<radialGradient id="sgl"><stop offset="0" stop-color="${foco.c}" stop-opacity=".7"/><stop offset=".2" stop-color="${foco.c}" stop-opacity=".22"/><stop offset="1" stop-color="${foco.c}" stop-opacity="0"/></radialGradient>` : ''}
</defs><style>
.rn{animation-name:rn;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes rn{to{transform:translate(-166.67px,1000px)}}
.cu,.cd{animation-timing-function:linear;animation-iteration-count:infinite}.cu{animation-name:cu;${fase(CARRILES[0]!.D, K_TRAFICO).split(';')[0]}}.cd{animation-name:cd;${fase(CARRILES[1]!.D, K_TRAFICO).split(';')[0]}}
${KF_AUTOS}
.sh{animation-name:sh;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sh{from{transform:translateX(-7px)}to{transform:translateX(7px)}}
.bl{fill:#ff3b4e;animation-name:bl;animation-timing-function:steps(1);animation-iteration-count:infinite}@keyframes bl{0%{opacity:1}50%{opacity:.15}}
.fa,.fb{animation-timing-function:linear;animation-iteration-count:infinite}.fa{animation-name:fa}.fb{animation-name:fb}
@keyframes fa{0%,100%{opacity:1}6%{opacity:.15}9%{opacity:1}12%{opacity:.2}14%{opacity:.9}55%{opacity:1}58%{opacity:.1}61%{opacity:.8}64%{opacity:.1}67%{opacity:1}}
@keyframes fb{0%,100%{opacity:.12}30%{opacity:.12}33%{opacity:.9}36%{opacity:.1}40%{opacity:.55}43%{opacity:.1}70%{opacity:.12}72%{opacity:.7}75%{opacity:.12}}
${ev === 'fugaz' ? `.tr{animation:tr 2.7s cubic-bezier(.5,0,.9,.6) 1 both}@keyframes tr{from{transform:translateX(1180px)}to{transform:translateX(2160px)}}` : ''}
${ev === 'rayo' ? `.ap{animation:ap 2.6s linear 1 both}@keyframes ap{0%{opacity:1}6%{opacity:.2}12%{opacity:1}20%{opacity:.1}26%{opacity:.8}34%,70%{opacity:0}78%{opacity:.6}84%{opacity:.05}92%{opacity:.9}100%{opacity:1}}
.fl{opacity:0;animation:fl 1.6s 1}@keyframes fl{0%{opacity:0}5%{opacity:.26}12%{opacity:.02}20%{opacity:.18}32%,100%{opacity:0}}
.bo{opacity:0;animation:bo 1.6s 1}@keyframes bo{0%{opacity:0}4%{opacity:1}12%{opacity:.1}20%{opacity:.9}34%,100%{opacity:0}}
.cf{opacity:0;animation:cf 1.6s 1}@keyframes cf{0%{opacity:0}3%{opacity:.9}12%{opacity:.2}20%{opacity:.8}40%,100%{opacity:0}}` : ''}
${CSS_LUZ}
.vl{font:700 30px 'Segoe UI',system-ui,sans-serif;text-anchor:end}.lb{font:700 12.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:2px}
${compas.css((ev === 'cometa' ? CSS_COMPAS : '') + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/><ellipse cx="800" cy="700" rx="900" ry="300" fill="url(#hz)"/>
${NUBES}${nubeLuz}${destellos}
${R.LEJOS}${R.MEDIO[0]}${ventanas(0)}${R.MEDIO[1]}${ventanas(1)}<ellipse cx="800" cy="690" rx="420" ry="150" fill="url(#bruma)"/>
${fuegos}${rayo}
${R.MEDIO[2]}${ventanas(2)}${zepelin}
${conVelo(0, capaLluvia(0))}
<path d="${R.MALECON.canal}" fill="#3a1a4c"/><path d="${R.MALECON.filo}" fill="#8a4a94"/>${apaga(FAROS_CANAL)}
${R.CERCA}${tenue(apaga(muros))}${capa3}${R.SOBRE}
${R.ROJAS.map((p, i) => `<g class="bl" style="${fase(2.2 + i * 0.3, 1, i * 0.7)}"><circle cx="${p[0]}" cy="${p[1]}" r="2.4"/></g>`).join('')}
${tenue(apaga(ambiente))}${cajas}${menoresOff}${tenue(apaga(tubos + menores))}
${AGUA_FIJA}
<g fill="none" stroke-linecap="round">${apaga(`${REFLEJO_LUCES}${cierra ? `<g class="cl" ${ret}>${REFLEJO_LOCALES}</g>` : REFLEJO_LOCALES}${tenue(reflejoCarteles)}`)}${resplandor(790, 190, 70)}</g>${SURCOS.map((html, i) => `<g class="sh" style="${fase(9, 1.6, i * 4.5, 2)}">${html}</g>`).join('')}
${MALECON}
<g transform="translate(0 -24)">${RIEL}${tren}${senal}${estacion(apaga(LUZ_ANDEN))}</g>
${PILARES}${CALZADA}${trafico}${BARRERA}${POSTES}${apaga(LUCES_FAROL)}
${pasarela}${llamada}
${conVelo(1, capaLluvia(1) + capaLluvia(2) + (extras ? conFundido(capaLluvia(1, 83, 1.2)) : ''))}
${destello}${indicador}
</svg>`
}
