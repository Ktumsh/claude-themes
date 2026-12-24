import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, cuadrilla, type Tarea } from './clawd.ts'
import { AMBAR, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, type Estado, type Compas, unCompas } from './comun.ts'
import * as P from './faro-relieve.ts'

type P = [number, number]
const xy = (p: P) => `${Math.round(p[0])} ${Math.round(p[1])}`
type Parada = [number, string, number?]
const paradas = (l: Parada[]) => l.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')
const lineal = (id: string, x1: number | string, y1: number | string, x2: number | string, y2: number | string, l: Parada[]) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse">${paradas(l)}</linearGradient>`
const radial = (id: string, l: Parada[]) => `<radialGradient id="${id}">${paradas(l)}</radialGradient>`
const ESQUINA = esquina('ind', 130)
let sem = 90210
const n = (a: number, b: number) => { sem = (sem + 0x6d2b79f5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a) }
const f1 = (v: number) => `${+v.toFixed(1)}`.replace(/^(-?)0\./, '$1.')

const HOR = 502
// Torre: sólido de revolución; cada tono es una franja entre dos ángulos y cada anillo se curva según su altura.
const X = 290
const PIE = 545
const CUELLO = 296
const radio = (y: number) => { const t = (PIE - y) / (PIE - CUELLO); return 24 + 15 * (1 - t) ** 1.35 }
const combo = (y: number) => (y - HOR) / 1500
const punto = (y: number, s: number, r = radio(y)) => `${f1(X + r * s)} ${f1(y + r * 1.0 * Math.sqrt(1 - s * s) * combo(y) * 4)}`
const franja = (y0: number, y1: number, a: number, b: number) => {
  const p: string[] = []
  const m = Math.max(1, Math.round((b - a) * 5)), k = Math.max(1, Math.round((y1 - y0) / 45))
  for (let i = 0; i <= m; i++) p.push(punto(y0, a + ((b - a) * i) / m))
  for (let i = 1; i <= k; i++) p.push(punto(y0 + ((y1 - y0) * i) / k, b))
  for (let i = 1; i <= m; i++) p.push(punto(y1, b - ((b - a) * i) / m))
  for (let i = 1; i < k; i++) p.push(punto(y1 - ((y1 - y0) * i) / k, a))
  return `M${p.join('L')}Z`
}
const ROJAS = [[498, 440], [392, 340]] as const
const anillo = (y0: number, y1: number, r: number, a = -1, b = 1) => {
  const p: string[] = []
  for (let i = 0; i <= 8; i++) p.push(punto(y0, a + ((b - a) * i) / 8, r))
  for (let i = 0; i <= 8; i++) p.push(punto(y1, b - ((b - a) * i) / 8, r))
  return `M${p.join('L')}Z`
}
const rojas = (a: number, b: number) => ROJAS.map(([y1, y0]) => franja(y0, y1, a, b)).join('')
const ventana = (x: number, y: number, w = 3.4, h = 11) => `M${x - w} ${y}v${-h + w}q0-${w} ${w}-${w}q${w} 0 ${w} ${w}v${h - w}z`
const VANOS = ventana(296, 428) + ventana(287, 332, 3, 10)
const LAMPARA: [number, number] = [290, 272]
const TORRE =
  `<path d="M241 547Q290 541 339 547V556Q290 569 241 556Z" fill="#46554e"/><path d="M303 561.8Q325 560 339 556V547H303Z" fill="#7d9085"/><path d="M241 547Q290 536 339 547Q290 560 241 547Z" fill="#93a499"/><path d="M241 551.5Q290 564.5 339 551.5M256 555v4M272 553v4.5M285 558.5v4.5M300 553.5v4.5M314 556.5v4M327 550v4" stroke="#2c3a35" stroke-width=".9" fill="none"/>` +
  `<path d="${franja(CUELLO, PIE, -1, 1)}" fill="#a9b7ad"/><path d="${franja(CUELLO, PIE, -1, -0.3)}" fill="#76877f"/><path d="${franja(CUELLO, PIE, -1, -0.76)}" fill="#52625c"/><path d="${franja(CUELLO, PIE, 0.42, 0.93)}" fill="#dde6dc"/><path d="${rojas(-1, 1)}" fill="#a8372f"/>` +
  `<path d="${rojas(-1, -0.3)}" fill="#7a2526"/>` +
  `<path d="${rojas(-1, -0.76)}" fill="#54191d"/>` +
  `<path d="${rojas(0.42, 0.93)}" fill="#cf5140"/>` +
  // Regueros de óxido y agua bajo el balcón
  `<path d="M279 303l1.2 26l-.9 9l-1.2-9ZM300 303l1 15l-1 7l-1-7ZM309 303l1.6 34l-1.2 12l-1.4-12ZM270 440l.8 20l-.9 7l-.8-7ZM312 498l1.1 22l-1.1 8l-1.1-8Z" fill="#6b4a38" fill-opacity=".45"/>` +
  `<path d="${VANOS}" fill="#1a2623"/><path d="M279 550V527Q279 518 288 518Q297 518 297 527V551Q288 552.4 279 550Z" fill="#4b5b54"/><path d="M281.5 550V528Q281.5 520.5 288 520.5Q294.5 520.5 294.5 528V551Q288 551.800 281.5 550Z" fill="#231c1b"/><path d="M288.5 520.600Q294.5 521 294.5 528V551L288.5 551.300Z" fill="#40302a"/>` +
  // Balcón
  `<path d="M268 299L259 289H321L312 299Q290 295 268 299Z" fill="#1d2927"/><path d="M297 296L303 289H321L312 299Q305 297 297 296Z" fill="#33443f"/>` +
  `<path d="${anillo(285, 290, 34)}" fill="#26332f"/><path d="${anillo(285, 290, 34, 0.35, 1)}" fill="#566a61"/>`
const BARANDA = (() => {
  let d = ''
  for (let i = 0; i <= 12; i++) { const s = Math.sin(((i - 6) / 6) * 1.5); d += `M${punto(284, s, 33)}L${punto(271, s, 33)}` }
  const arco = (y: number) => Array.from({ length: 9 }, (_, i) => `${i ? 'L' : 'M'}${punto(y, -1 + i / 4, 33)}`).join('')
  return `<path d="${d}${arco(271)}${arco(277.5)}" stroke="#2b3935" stroke-width="1.100" fill="none"/>`
})()
const VIDRIO = `<path d="${anillo(255, 285, 16)}" fill="#33413a"/>`
const LUZ_VIDRIO = `<path d="${anillo(255, 285, 16)}" fill="url(#vidrio)"/>`
const CUPULA =
  `<path d="M274 285V254M282 283V252M290 283V252M298 283V252M306 285V254M274 268Q290 264 306 268" stroke="#1b2724" stroke-width="1.400" fill="none"/>` +
  `<path d="M270 256Q290 249 310 256L307 251Q290 245 273 251Z" fill="#231819"/><path d="M273 251Q276 237 290 233Q304 237 307 251Q290 245 273 251Z" fill="#7d2728"/><path d="M290 233Q304 237 307 251Q301 248.5 295 247.400Q297 240 290 233Z" fill="#c24b3b"/><path d="M273 251Q276 237 290 233Q281 240 280 248.5Z" fill="#4c181c"/>` +
  `<path d="M287 234Q287 228 290 228Q293 228 293 234Z" fill="#231819"/><path d="M290 229V207M284 214H296M296 214l-3.5-2.200v4.400z" stroke="#1b2724" stroke-width="1.200" fill="#1b2724"/>`
const VANOS_LUZ = `<path d="${VANOS}" fill="#ffd27c"/>`

// Casa del farero: muro frontal, hastial derecho iluminado y techo a dos aguas.
const CASA =
  `<path d="M97 543L207 546.5V557L97 553.5Z" fill="#4a5952"/><path d="M207 546.5L227 540V549L207 557Z" fill="#83968a"/><path d="M97 548.5L207 552L227 545M112 544v4.5M128 549v5M146 545v4.5M170 550.5v5M188 546v5M216 543.5v5" stroke="#2c3a35" stroke-width=".9" fill="none"/><path d="M143 547.5H167V552H143ZM140 552H170V557H140Z" fill="#8b9b91"/><path d="M140 554.5H170V557H140ZM143 550.5H167V552H143Z" fill="#55645d"/>` +
  `<path d="M100 508H206V549L100 546Z" fill="#7f9087"/><path d="M206 508L215 484L225 505V542L206 549Z" fill="#c3cfc4"/>` +
  `<path d="M100 508H206V513H100Z" fill="#53635c"/><path d="M100 540L206 543V549L100 546Z" fill="#5c6c65"/><path d="M206 543L225 537V542L206 549Z" fill="#94a49a"/>` +
  `<path d="M92 510L108 480H214L204 510Z" fill="#4a2b2b"/><path d="M204 510L214 480L230 506L225.5 507L214.5 488L207 510Z" fill="#7d4238"/><path d="M92 510L93.5 507H205L204 510Z" fill="#2f1c1e"/>` +
  `<path d="M97 501H207M101 493.5H209.5M104.5 487H212" stroke="#2f1c1e" stroke-width="1" stroke-opacity=".65"/><path d="M160 480h54l-3 9h-22zM118 495h30l-3 5h-30z" fill="#6d4a45" fill-opacity=".5"/>` +
  `<path d="M116 490V464H127V490Z" fill="#4e5a55"/><path d="M127 490V464L132 462V484Z" fill="#8b9b91"/><path d="M114 465L116 461H129L134 460V463.5L128.5 466H114Z" fill="#2b3733"/>` +
  `<path d="M147 547V521H163V547.600Z" fill="#2b2320"/><path d="M149 546.5V523H161V547Z" fill="#54372c"/><path d="M155 523H161V547H155Z" fill="#6b4838"/>` +
  `<path d="M112 519H134V536H112ZM175 519H197V536.5H175ZM211.5 515L219.5 513V527L211.5 530Z" fill="#dfe7dd"/><path d="M114 521H132V534H114ZM177 521H195V534.5H177ZM213 517L218 515.600V526L213 528Z" fill="#1c2825"/>`
const CASA_LUZ = `<path d="M114 521H132V534H114ZM177 521H195V534.5H177ZM213 517L218 515.600V526L213 528Z" fill="#ffcb74"/>`
const CASA_MARCO = `<path d="M123 521V534M114 527.5H132M186 521V534.5M177 527.5H195" stroke="#dfe7dd" stroke-width="1.300"/>`

// Baliza de hierro sobre el roquerío
const BALIZA =
  `<path d="M0-1L9-52L11-52L20-1L17-1L10-44L3-1ZM4-20H16V-18H4ZM6.5-34H13.5V-32H6.5Z" fill="#1b2523"/><path d="M11-52L20-1H17L10-44Z" fill="#4a5a53"/><path d="M3-54H17V-51H3Z" fill="#26322f"/><path d="M5.5-54V-64H14.5V-54Z" fill="#8a2f2a"/><path d="M10-54V-64H14.5V-54Z" fill="#c24b3b"/><path d="M4-64H16L10-70Z" fill="#231819"/>`

const LLUVIA = [0, 1, 2].map(k => {
  let d = ''
  for (let i = 0; i < [58, 44, 24][k]!; i++) { const l = n(14, 26) * (1 + k * 0.7); d += `M${Math.round(n(-390, 1600))} ${Math.round(n(0, 1000))}l${f1(l * 0.36)} ${f1(l)}` }
  return d
})
const LLUVIA_HAZ = [0, 1].map(k => {
  let d = ''
  for (let i = 0; i < [70, 36][k]!; i++) { const t = n(0, 1) ** 0.8, x = 320 + 1300 * t, y = 274 + 150 * (t * 1.25) + n(-1, 1) * (8 + 96 * t), l = n(8, 16) * (1 + k * 0.5); d += `M${Math.round(x)} ${Math.round(y)}l${f1(l * 0.36)} ${f1(l)}` }
  return d
})

// Matas de pasto vencidas por el viento, hacia la derecha.
const mata = (x: number, y: number, an: number, h: number) => { let d = ''; const k = Math.round(an / 3); for (let i = 0; i < k; i++) { const t = (i + n(0, 1)) / k, b = x + an * t, l = 1.1 * h * (0.3 + 0.8 * n(0, 1) * Math.sin(Math.PI * (0.15 + 0.7 * t))), v = n(0.1, 0.8) * l; d += `M${f1(b)} ${f1(y + n(-0.6, 1.2))}q${f1(v * 0.15)}-${f1(l * 0.7)} ${f1(v)}-${f1(l)}q${f1(-v * 0.5)} ${f1(l * 0.4)} ${f1(2.3 - v)} ${f1(l)}z` } return d }
const matas = (l: number[][]) => l.map(([x, y, a, h]) => mata(x!, y!, a!, h!)).join('')
const PASTO = [
  matas([[92, 556, 22, 10], [122, 559, 13, 7], [174, 561, 20, 9], [204, 560, 24, 11], [240, 560, 14, 9], [262, 567, 26, 7], [306, 566, 24, 10], [330, 559, 14, 9], [12, 485, 12, 7]]),
  matas([[97, 558, 12, 7], [181, 562, 9, 6], [211, 562, 12, 7], [318, 567, 12, 6]]),
]

const pilote = (x: number, y: number, a: number) =>
  `<path d="M${x} ${y}Q${x + a / 2} ${y - 4} ${x + a} ${y}L${x + a + 1} 139H${x - 1}Z" fill="#2b2f29"/><path d="M${x + a * 0.62} ${y}L${x + a} ${y}L${x + a + 1} 139H${x + a * 0.66}Z" fill="#59604f"/><path d="M${x} ${y}L${x + a * 0.2} ${y}L${x + a * 0.2} 139H${x - 1}Z" fill="#191d1a"/><path d="M${x} ${y}Q${x + a / 2} ${y - 4} ${x + a} ${y}Q${x + a / 2} ${y + 4.5} ${x} ${y}Z" fill="#7b806a"/><path d="M${x - 1} 112Q${x + a / 2} 104 ${x + a + 1} 111V139H${x - 1}Z" fill="#22392c"/><path d="M${x + a * 0.6} 107.5Q${x + a} 108 ${x + a + 1} 111V139H${x + a * 0.66}Z" fill="#3f6047"/>`
// Los pilotes entran al agua dentro del dibujo: en algunas proporciones de ventana se ve más abajo del letrero.
const ESPUMA_PIE = [30, 213].map((x, i) => `<g transform="translate(${x} 139)scale(${i ? -1.06 : 1} 1)"><path d="M-52 1Q-40-5-31-2Q-26-9-16-6Q-13-13-6-10L8-9Q14-13 17-6Q29-8 38-3Q53-5 66 3Q55 6 46 4Q40 12 27 9Q22 16 9 13Q-2 18-10 12Q-23 14-29 8Q-44 9-52 1ZM-37 1Q-29 5-20 3Q-28-1-37 1ZM29 1Q37 5 47 1Q38-2 29 1Z" fill="#6d8279"/><path d="M-27 0Q-20-6-14-3Q-11-10-5-6L7-5Q12-9 14-3Q21-5 27-1Q24 2 19 2Q22 5 17 7Q12 4 7 5Q4 10-3 8Q-6 5-11 6Q-18 8-20 4Q-24 3-27 0ZM40-1Q49-3 59 2Q49 3 40-1ZM-47 2Q-42-2-36-1Q-39 3-47 2Z" fill="#c6d3cb"/><path d="M-66 12Q-55 7-44 12Q-54 14-66 12ZM36 17Q50 12 68 16Q52 20 36 17ZM-22 22Q-8 17 12 21Q-6 25-22 22Z" fill="#8a9e94" fill-opacity=".55"/></g>`).join('')
const PILOTES = `${pilote(18, -9, 24)}${pilote(200, -16, 25)}<path d="M199.5 -5q13 5 26 .5v3q-13 4.5-26-.5zM199.5 -1q13 5 26 .5v3q-13 4.5-26-.5z" fill="#b9a77c"/><path d="M215 0.5q6-.5 10.5-2v3q-5 1.5-10.5 2zM215 4.5q6-.5 10.5-2v3q-5 1.5-10.5 2z" fill="#776846"/>`

const luzNav = (x: number, y: number, g: string, c: string) => `<circle cx="${x}" cy="${y}" r="10" fill="url(#${g})"/><circle cx="${x}" cy="${y}" r="1.5" fill="${c}"/>`
const BARCO = `<g fill="url(#estelaB)"><path d="M-46 3Q-120 7-215 12Q-120 9.6-46 4.6Z" fill-opacity=".55"/><path d="M-46-1Q-120-2.6-200-4.8Q-120-.8-46 .4Z" fill-opacity=".35"/><path d="M-42-2Q-72-3.4-118 1Q-72 6-42 4Z" fill-opacity=".8"/><path d="M-150 5q24-1.8 48 0q-24 1.1-48 0ZM-104 3.4q20-1.6 40 0q-20 1-40 0ZM-176 8q20-1.6 40 0q-20 1-40 0ZM-92-1.4q18-1.4 36 0q-18 .9-36 0Z" fill-opacity=".6"/></g>
<path d="M-9 3Q-7.6 15-8.6 30Q-6.6 15-6.8 3Z" fill="#ffe8b0" fill-opacity=".3"/><path d="M11.2 3Q12.6 12 11.6 22Q14 12 13.8 3Z" fill="#6fe3a4" fill-opacity=".5"/>
<path d="M-42-9L28-10Q40-11 47-15Q44-6 36 1H-38Q-42-3-42-9Z" fill="#0b141d"/><path d="M-42-9L28-10Q40-11 47-15L46.4-13.4Q39-9.6 28-8.4L-42-7.6Z" fill="#3a4f61"/>
<path d="M-9-28h1.6v-20h-1.6Z" fill="#141d26"/><path d="M-18-10V-23Q-18-27-14-27H5Q9-27 11-23L15-10Z" fill="#56616c"/><path d="M5-27Q9-27 11-23L15-10H11L8-23Q7-26 5-27Z" fill="#3e4853"/><path d="M-20-28H7Q11-28 12.4-25.6H-20Z" fill="#7a8591"/><path d="M-14-23h6v5h-6ZM-5-23h6v5h-6ZM4-23h4.5l2 5H4Z" fill="#ffd27e" fill-opacity=".9"/>
<path d="M33 1Q40-1 43.4-5Q46-1.6 51 0Q46 2.6 33 1Z" fill="#e4f0f7" fill-opacity=".6"/>
${luzNav(-8.2, -49, 'navB', '#fff8e6')}${luzNav(12.4, -16, 'navV', '#b8ffd6')}`

const UC = 2.5
const UA = 1.8
const REPOSO: P = [230, 562]
const MUELLE: P = [334, 564]
const D_TAREA = 11
const TAREA = recorrido('kt', [[0, ...REPOSO, -1], [0.04, ...REPOSO, 1], [0.09, ...REPOSO, 0], [0.36, ...MUELLE, -1], [0.5, ...MUELLE, 0], [0.78, ...REPOSO, 1], [0.84, ...REPOSO, -1], [1, ...REPOSO, -1]], D_TAREA)
const AL_SUELO = 'translate(3.6px,.2px)'
const CSS_TAREA = TAREA.css + `.ktc{animation:ktc ${D_TAREA}s linear infinite}@keyframes ktc{0%,4%{opacity:0;transform:${AL_SUELO}}4.1%{opacity:1;transform:${AL_SUELO}}8%,78%{transform:none}82%{opacity:1;transform:${AL_SUELO}}82.1%,100%{opacity:0;transform:${AL_SUELO}}}` +
  `.ktg{animation:ktg ${D_TAREA}s linear infinite}@keyframes ktg{0%,4%{opacity:1}4.1%,81.9%{opacity:0}82%,100%{opacity:1}}`
const LATA = '<use href="#kfa" x="15" y="6"/>'
const LATA_SUELO = `<g transform="translate(3.6 .2)">${LATA}</g>`
const DEF_LATA = '<g id="kfa"><path d="M0 .8h3v3H0z" fill="#9a3a2b"/><path d="M2.2.8h.8v3h-.8z" fill="#5e2219"/><path d="M.4 0h1.7v.8h-.5v-.4H.9v.4H.4z" fill="#2f2523"/></g>'
const SALIDA = -90
const HALO = '<radialGradient id="khz"><stop offset="0" stop-color="#ffd38a" stop-opacity=".7"/><stop offset=".35" stop-color="#ffb860" stop-opacity=".22"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient>'
const CAMPANA = (mece = '') =>
  `<path d="M-15.4 10.8V-7.2H-13.8V10.8ZM-5 10.8V-7.2H-3.4V10.8Z" fill="#6b4a34"/><path d="M-16.4-8.6H-2.4V-6.8H-16.4Z" fill="#8d6444"/><g${mece}><path d="M-10-6.8H-8.8V-5H-10Z" fill="#3c3a40"/><path d="M-9.4-5.6C-6.8-5.6-6.4-3-6.2-.6L-5.2 1.6H-13.6L-12.6-.6C-12.4-3-12-5.6-9.4-5.6Z" fill="#e2ad4a"/><path d="M-8.6-5.5C-6.8-5-6.4-3-6.2-.6L-5.2 1.6H-8.2C-7.6-1-7.8-3.6-8.6-5.5Z" fill="#a0702a"/><path d="M-10.4 1.6H-8.4V3.2H-10.4Z" fill="#3c3a40"/></g>`
const BANDERA = '<path d="M-.4 .8V-11H.4V.8Z" fill="#c9b08a"/><path d="M.4-11H7V-4.4Z" fill="#e8503c"/><path d="M.4-11L7-4.4H.4Z" fill="#ffd45e"/>'
const BANDERAS = (a = '', b = '') =>
  [['.8 5)scale(-1 1', a], ['16.2 5', b]].map(([d, c]) => `<g transform="translate(${d})"><g class="${c}" style="transform:rotate(38deg)">${BANDERA}</g></g>`).join('')
const FAROL = '<path d="M-11.6 1.2Q-8.4-3.4-5.2 1.2" fill="none" stroke="#8f989f" stroke-width=".7"/><path d="M-11.4 2.2L-10-.2H-6.8L-5.4 2.2ZM-12 9H-4.8V10.8H-12Z" fill="#8f989f"/>'
const TAREAS: Tarea[] = [
  {
    sitio: [402, 560],
    ciclo: 3,
    cabeza: [17.9, -10.8],
    carga: CAMPANA(),
    faena: CAMPANA(' class="wa yb0"'),
    mano: '<g id="yt0"><path d="M-3.4-5.4L1-.6V9" fill="none" stroke="#d8c39a" stroke-width=".6"/></g>',
    efecto: '<g class="wb yb0" opacity="0"><path d="M-17.6-3.6Q-19.4-1-17.6 1.6M-20-5.4Q-22.8-1-20 3.4M-1.6-10.4Q.6-12-.4-14.4M-17.4-10.4Q-19.4-12-18.6-14.4" fill="none" stroke="#ffe3a0" stroke-width=".8" stroke-linecap="round"/></g>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,6%,50%,56%,100%{transform:none}16%,66%{transform:translateY(-1.8px)scale(.98,1.04)}28%,78%{transform:translateX(1px)scale(1.05,.86)}}.wa{animation-name:wa;transform-origin:-9.4px -6.8px}@keyframes wa{0%,18%,100%{transform:none}30%{transform:rotate(26deg)}42%{transform:rotate(-24deg)}54%{transform:rotate(20deg)}66%{transform:rotate(-22deg)}80%{transform:rotate(24deg)}91%{transform:rotate(-10deg)}}.wb{animation-name:wb}@keyframes wb{0%,26%,48%,76%,100%{opacity:0}32%,82%{opacity:1}}',
  },
  {
    sitio: [50, 513],
    ciclo: 6,
    cabeza: [0, 0],
    carga: BANDERAS(),
    mano: '',
    efecto: BANDERAS('wc yb1', 'wd yb1'),
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,18%,38%,60%,82%,100%{transform:none}10%,30%,50%,72%,92%{transform:scale(1.04,.92)}}.wc{animation-name:wc}@keyframes wc{0%,6%,96%,100%{transform:rotate(38deg)}16%,26%{transform:rotate(4deg)}36%,46%{transform:rotate(92deg)}58%,68%{transform:rotate(4deg)}80%,88%{transform:rotate(92deg)}}.wd{animation-name:wd}@keyframes wd{0%,6%,96%,100%{transform:rotate(38deg)}16%,46%{transform:rotate(92deg)}58%,68%{transform:rotate(4deg)}80%,88%{transform:rotate(38deg)}}',
  },
  {
    sitio: [166, 566],
    ciclo: 5,
    cabeza: [16.9, -10.8],
    carga: FAROL,
    faena: `${HALO}<circle class="we yb2" cx="-8.4" cy="5.6" r="22" fill="url(#khz)"/>${FAROL}<path d="M-11 2.2H-5.8V9H-11Z" fill="#5a4326"/><path class="wf yb2" d="M-8.4 3C-6.4 5-6.2 7-7 8.8H-9.8C-10.6 7-10.4 5-8.4 3Z" fill="#ffd98a"/>`,
    mano: '<g class="wg yb2"><g id="yt2"><path d="M-1.6 2.8H3.4V8.2H-1.6Z" fill="#c24a37"/><path d="M2 2.8H3.4V8.2H2Z" fill="#7d2a20"/><path d="M-1.6 4.4L-4.6 2L-4 1.4L-1.6 3.2Z" fill="#8f989f"/><path d="M-.4 2.8V1.2H2.4V2.8" fill="none" stroke="#8f989f" stroke-width=".7"/></g></g>',
    efecto: '<path class="wh yb2" transform="scale(1 0)" d="M-8.6-3.4H-7.8V2.4H-8.6Z" fill="#f0d28f"/>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,10%,72%,100%{transform:none}26%,54%{transform:translate(-1.6px,-1px)rotate(-7deg)}84%{transform:translate(1px,-2px)}92%{transform:scale(1.04,.92)}}.wg{animation-name:wg;transform-origin:1px 5px}@keyframes wg{0%,10%,72%,100%{transform:none}26%,54%{transform:translate(-1.6px,-6px)rotate(-38deg)}40%{transform:translate(-1.6px,-6px)rotate(-46deg)}}.wh{animation-name:wh;transform-origin:-8.2px -3.4px}@keyframes wh{0%,28%{transform:scale(1,0)}32%,50%{transform:none}54%{transform:translateY(5.8px)scale(1,0)}55%,100%{transform:scale(1,0)}}.we{animation-name:we;transform-origin:-8.4px 5.6px}@keyframes we{0%,100%{opacity:.7;transform:scale(.8)}36%{opacity:.35;transform:scale(.6)}62%{opacity:1;transform:scale(1.15)}80%{opacity:.85;transform:none}}.wf{animation-name:wf;transform-origin:-8.4px 8.8px}@keyframes wf{0%,100%{transform:scale(.8,.75)}36%{transform:scale(.6,.4)}62%{transform:scale(1.05,1.08)}80%{transform:scale(.95,.96)}}',
  },
]
const CSS_TROPIEZO =
  `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:rotate(-14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}20%{transform:translate(-4px,-20px) rotate(-82deg)}62%{transform:translate(-4px,-20px) rotate(-82deg);animation-timing-function:ease-out}76%{transform:translate(-2px,-10px) rotate(-18deg)}88%,100%{transform:none}}` +
  `.kxp{opacity:0;animation:kxp 1.4s ease-out 1 both}@keyframes kxp{0%{opacity:0;transform:scale(.3)}12%{opacity:.7}100%{opacity:0;transform:translate(var(--x),-14px) scale(1.4)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const salto = ev === 'cometa' || ev === 'envio' ? retrasoEvento(s, ahoraMs)() : ''
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -32)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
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

  return principal + cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, salto)
}


const mez = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')
const K_MAR = 1.6
const K_HAZ = 2.5
const K_LLUVIA = 1.25
const FILAS = [P.FILA0, P.FILA1, P.FILA2, P.FILA3, P.FILA4, P.FILA5, P.FILA6, P.FILA7, P.FILA8]
const Y_FILA = [509, 522, 544, 580, 640, 722, 812, 898, 984]
const VAIVEN: [number, number, number, number][] = [[5, 1, 9, 0], [8, 1, 9.6, 3], [12, 2, 8.8, 1.4], [16, 3, 8.2, 5], [22, 5, 7.6, 2.2], [20, 4, 7, 4.1], [26, 7, 7.8, 0.6], [32, 8, 8.6, 3.4], [36, 8, 9.4, 6]]
const TONO = FILAS.map((_, i) => mez('#49625a', '#12211f', (i / 8) ** 0.75))
const ROCA = ['#1a2725', '#0b1413', '#121e1c', '#31443d', '#638073']
const D_GOLPE = 6.8

const roca = (id: string, r: { masa: string; hondo: string; sombra: string; claro: string; filo: string; chorro: string; pasto?: string; brote?: string; mata?: string }, chorro: string) =>
  `<clipPath id="${id}"><path d="${r.masa}"/></clipPath><g clip-path="url(#${id})"><path d="${r.masa}" fill="${ROCA[0]}"/><path d="${r.sombra}" fill="${ROCA[2]}"/><path d="${r.hondo}" fill="${ROCA[1]}"/><path d="${r.claro}" fill="${ROCA[3]}"/><path d="${r.filo}" fill="${ROCA[4]}"/>${r.pasto ? `<path d="${r.pasto}" fill="#33473a"/><path d="${r.mata}" fill="#22322a"/><path d="${r.brote}" fill="#55705a"/>` : ''}${chorro}</g>`
const piedra = (p: { masa: string; medio: string; claro: string }, x: number, y: number) => `<g transform="translate(${x} ${y})scale(.5)"><path d="${p.masa}" fill="#1d2b28"/><path d="${p.medio}" fill="#3d5149"/><path d="${p.claro}" fill="#6d8a7c"/></g>`

const NUBES = ([['media', '#0b1413', 0.42, 118, 0], ['oscura', '#081010', 0.42, 92, 31], ['clara', '#7d958a', 0.17, 104, 55], ['brillo', '#a9beb2', 0.14, 84, 12]] as const).map(([k, q, a, dur, d]) => ({ dur, d, html: `<g opacity="${a}"><path transform="scale(4)" filter="url(#nube)" d="${P.CIELO[k]}" fill="${q}"/></g>` }))
const TIERRA = roca('pu', P.PUNTA, '')
const FRENTE = `${piedra(P.PENA, 372, 549)}${piedra(P.PENITA, 82, 556)}`

const [LX, LY] = LAMPARA
const cono = (a: number) => `M${LX} ${LY - 5}L1760 ${LY + 178 - a}V${LY + 178 + a}L${LX} ${LY + 5}Z`
const HAZ = (id: string) => `<path d="${cono(150)}" fill="url(#${id})" fill-opacity=".38"/><path d="${cono(96)}" fill="url(#${id})" fill-opacity=".42"/><path d="${cono(44)}" fill="url(#${id})" fill-opacity=".5"/>`

const BAL: [number, number] = [1420, 525]
const LANZA: P = [82, 500]
const CIMA: P = [118, 262]
const [DX, DY] = [CIMA[0] - LANZA[0], CIMA[1] - LANZA[1]]
const ESTELA = (() => {
  const l = Math.hypot(DX, DY), [ux, uy] = [DX / l, DY / l]
  const huella = (w: number) => `M${xy([LANZA[0] + uy * w * 0.6, LANZA[1] - ux * w * 0.6])}L${xy([LANZA[0] - uy * w * 0.6, LANZA[1] + ux * w * 0.6])}L${f1(CIMA[0] - uy * w)} ${f1(CIMA[1] + ux * w)}Q${f1(CIMA[0] + ux * w * 1.6)} ${f1(CIMA[1] + uy * w * 1.6)} ${f1(CIMA[0] + uy * w)} ${f1(CIMA[1] - ux * w)}Z`
  return [huella(5), huella(1.4)]
})()
const CHISPAS = Array.from({ length: 15 }, (_, i) => {
  const a = ((i + n(-0.4, 0.4)) / 15) * Math.PI * 2, d = 14 + 70 * Math.sqrt(n(0, 1))
  return { dx: f1(Math.cos(a) * d), dy: f1(Math.sin(a) * d * 0.85), r: f1(n(1.2, 2.5)), c: i % 4 === 0 ? '#fff6e0' : i % 5 === 0 ? '#ff9a6a' : '#ffd27a' }
})
const DESTELLOS = [[1180, 1590, 26], [410, 760, 14], [760, 1180, 14]].map(([a, b, k]) => {
  let d = ''
  for (let i = 0; i < k!; i++) { const t = n(0, 1) ** 1.3, y = 512 + 190 * t, l = (18 + 90 * t) * n(0.5, 1.3), g = 0.7 + 2 * t; d += `M${Math.round(n(a!, b!) - l / 2)} ${Math.round(y)}q${f1(l / 2)}-${f1(g)} ${f1(l)} 0q-${f1(l / 2)} ${f1(g)}-${f1(l)} 0z` }
  return d
}).join('')

const CSS_FIJO = `.et{font:700 13px 'Bahnschrift','DIN Alternate','Segoe UI',sans-serif;letter-spacing:1.4px;fill:#1f2622}.va{font:700 24px 'Bahnschrift','DIN Alternate','Segoe UI',sans-serif;fill:#1a211d;text-anchor:end}
.ol,.ob,.nb,.ps{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}
.ol{animation-name:ol}@keyframes ol{from{transform:translateX(calc(var(--x)*-1))}to{transform:translateX(var(--x))}}
.ob{animation-name:ob}@keyframes ob{from{transform:translateY(var(--y))}to{transform:translateY(calc(var(--y)*-1))}}
.nb{animation-name:nb}@keyframes nb{from{transform:translateX(-34px)}to{transform:translateX(34px)}}
.ps{transform-origin:0 560px;animation-name:ps}@keyframes ps{from{transform:skewX(2deg)}to{transform:skewX(-7deg)}}
.gc,.gv,.gb,.sp,.dr,.rm,.rf,.hm,.ll,.hz,.fl,.hl,.lg{animation-iteration-count:infinite}
.gc{animation-name:gc}@keyframes gc{0%{opacity:0;transform:scale(.6,.04);animation-timing-function:cubic-bezier(.12,.7,.3,1)}4%{opacity:1}30%{opacity:1;transform:none;animation-timing-function:cubic-bezier(.5,0,.8,.6)}56%{opacity:.7;transform:translate(10px,26px) scale(1.05,.66)}72%,100%{opacity:0;transform:translate(16px,60px) scale(1.08,.26)}}
.gv{animation-name:gv}@keyframes gv{0%,2%{opacity:0;transform:scale(.55,.05);animation-timing-function:cubic-bezier(.12,.7,.3,1)}7%{opacity:1}38%{opacity:1;transform:none;animation-timing-function:cubic-bezier(.45,0,.8,.7)}68%{opacity:.6;transform:translate(26px,30px) scale(1.07,.84)}90%,100%{opacity:0;transform:translate(48px,86px) scale(1.12,.6)}}
.gb{animation-name:gb}@keyframes gb{0%,6%{opacity:0;transform:translate(-8px,60px)}34%{opacity:1;transform:none}100%{opacity:0;transform:translate(70px,20px)}}
.sp{animation-name:sp}@keyframes sp{0%{opacity:0;transform:scale(.6,.05);animation-timing-function:cubic-bezier(.12,.7,.3,1)}5%{opacity:1}34%{opacity:1;transform:none;animation-timing-function:cubic-bezier(.5,0,.8,.6)}64%{opacity:.6;transform:translate(10px,16px) scale(1.08,.6)}84%,100%{opacity:0;transform:translate(18px,34px) scale(1.12,.3)}}
.dr{animation-name:dr;animation-timing-function:ease-in-out}@keyframes dr{0%,22%{opacity:.3}46%{opacity:1}100%{opacity:.3}}
.rm{animation-name:rm;animation-timing-function:ease-in-out}@keyframes rm{0%,100%{transform:scaleY(.7)}46%{transform:none}64%{transform:scaleY(.96)}}
.rf{animation-name:rf;animation-timing-function:ease-in-out}@keyframes rf{0%,100%{opacity:.45}44%,66%{opacity:1}}
.hm{animation-name:hm;transform-origin:124px 462px;animation-timing-function:linear}@keyframes hm{0%{opacity:0;transform:scale(.86,.9)}35%,62%{opacity:1}100%{opacity:0;transform:scale(1.16,1.06)}}
.ll{animation-name:ll;animation-timing-function:linear}@keyframes ll{from{transform:none}to{transform:translate(360px,1000px)}}
.lg{animation-name:lg;animation-timing-function:linear}@keyframes lg{0%{opacity:0;transform:translate(-8px,-22px)}30%,70%{opacity:1}100%{opacity:0;transform:translate(8px,22px)}}
.hz{transform-origin:${LX}px ${LY}px;animation-name:hz}@keyframes hz{0%,100%{transform:scaleX(1);opacity:1;animation-timing-function:cubic-bezier(.12,0,.39,0)}25%{transform:scaleX(.02);opacity:.08;animation-timing-function:cubic-bezier(.61,1,.88,1)}50%{transform:scaleX(-1);opacity:.9;animation-timing-function:cubic-bezier(.12,0,.39,0)}75%{transform:scaleX(-.02);opacity:.05;animation-timing-function:cubic-bezier(.61,1,.88,1)}}
.hl{animation-name:hl;animation-timing-function:ease-in-out}@keyframes hl{0%,8%,92%,100%{opacity:1}18%,82%{opacity:0}}
.fl{animation-name:fl;animation-timing-function:linear}@keyframes fl{0%,100%{opacity:.6}18%{opacity:.7}25%{opacity:1}32%{opacity:.7}50%{opacity:.6}75%{opacity:.4}}
`
const CSS_EVENTO: Record<string, string> = {
  fugaz: '.gx{transform:translateX(-200px);animation:gx 2.7s linear 1 both}@keyframes gx{from{transform:translateX(-130px)}to{transform:translateX(1720px)}}.gy{animation:gy 2.7s ease-in-out 1 both}@keyframes gy{0%{transform:translateY(400px)}22%{transform:translateY(352px)}60%{transform:translateY(414px)}100%{transform:translateY(330px)}}.gw{animation:gw 2.7s linear 1 both}@keyframes gw{0%,10%,20%,62%,70%,100%{transform:scaleY(1)}5%,15%,66%{transform:scaleY(-.45)}}',
  cometa: `.fs{animation:fs 2.6s 1 both}@keyframes fs{0%{transform:scale(0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}27%,100%{transform:scale(1)}}.fd{opacity:0;animation:fd 2.6s 1 both}@keyframes fd{0%,27%{opacity:1;transform:translate(0,0)}75%{opacity:0;transform:translate(24px,3px)}100%{opacity:0;transform:translate(30px,4px)}}.fh{opacity:0;animation:fh 2.6s 1 both}@keyframes fh{0%{opacity:1;transform:translate(0,0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}27%{opacity:1;transform:translate(${DX}px,${DY}px)}31%,100%{opacity:0;transform:translate(${DX}px,${DY}px)}}.fg{opacity:0;animation:fg 1.9s 1 both}@keyframes fg{0%{opacity:0;transform:scale(.3);animation-timing-function:ease-out}8%{opacity:1;transform:translate(0,2px) scale(1)}55%{opacity:.85}100%{opacity:0;transform:translate(26px,62px) scale(.8)}}.fc{opacity:0;animation:fc 1.9s 1 both}@keyframes fc{0%{opacity:0}10%{opacity:1}55%{opacity:.8}100%{opacity:0}}.fk{opacity:0;animation:fk 1.9s 1 both}@keyframes fk{0%{opacity:0;transform:translate(0,0);animation-timing-function:cubic-bezier(.1,.8,.3,1)}6%{opacity:1}45%{transform:translate(var(--dx),var(--dy));animation-timing-function:cubic-bezier(.5,0,.9,.6)}80%{opacity:.7}100%{opacity:0;transform:translate(calc(var(--dx)*1.12 + 14px),calc(var(--dy) + 70px))}}`,
  rayo: '.ro{opacity:0;animation:ro 2.4s 1 both}@keyframes ro{0%{opacity:0}10%{opacity:.16}40%{opacity:.1}100%{opacity:0}}.rl{opacity:0;animation:rl 2.4s linear 1 both}@keyframes rl{0%{opacity:0}6%{opacity:.95}12%{opacity:.15}20%{opacity:1}28%{opacity:.3}40%{opacity:.9}70%{opacity:.6}100%{opacity:0}}.gp{opacity:0;animation:gp 2.4s 1 both}@keyframes gp{0%{opacity:0;transform:scale(.5,.05);animation-timing-function:cubic-bezier(.15,.75,.35,1)}8%{opacity:1}36%{opacity:1;transform:none;animation-timing-function:ease-in}72%{opacity:.6;transform:translate(16px,30px) scale(1.06,.78)}100%{opacity:0;transform:translate(34px,80px) scale(1.12,.4)}}',
  compacta: '.cr{animation:cr 3s ease-in-out 1 both}@keyframes cr{0%,100%{opacity:1;transform:none}30%,60%{opacity:0;transform:translateY(24px)}}.cf{animation:cf 3s ease-in-out 1 both}@keyframes cf{0%,100%{opacity:1}30%,60%{opacity:.12}}.cg{opacity:0;animation:cg 3s ease-in-out 1 both}@keyframes cg{0%,100%{opacity:0}30%,62%{opacity:1}}',
  envio: '.bv{opacity:0;animation:bv 3s cubic-bezier(.35,0,.8,.75) 1 both}@keyframes bv{0%{opacity:0;transform:none}14%,96%{opacity:1}100%{opacity:0;transform:translate(400px,4px)}}.bk{animation:bk 3s ease-in-out 1 both}@keyframes bk{0%,100%{transform:rotate(-3deg)}20%{transform:rotate(-8deg) translateY(-5px)}42%{transform:rotate(6deg) translateY(4px)}66%{transform:rotate(-7deg) translateY(-6px)}86%{transform:rotate(5deg) translateY(3px)}}.df{opacity:0;animation:df 3s ease-out 1 both}@keyframes df{0%{opacity:0}5%{opacity:1}14%{opacity:.05}23%{opacity:1}32%{opacity:.05}41%{opacity:1}62%,100%{opacity:0}}',
  aprueba: '.ta{opacity:0;animation:ta 2.4s ease-in-out 1 both}@keyframes ta{0%{opacity:0}20%{opacity:1}38%{opacity:.2}58%{opacity:1}100%{opacity:0}}',
  reprueba: '.ta{opacity:0;animation:ta 2.4s linear 1 both}@keyframes ta{0%{opacity:0}5%,15%{opacity:1}20%,30%{opacity:.08}35%,45%{opacity:1}50%,60%{opacity:.08}65%,75%{opacity:1}100%{opacity:0}}',
}

export function faro(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  const antesC = enCurso(s.contextoMs, ahoraMs) ? s.contextoAntes : s.contexto
  const antesL = enCurso(s.limiteMs, ahoraMs) ? s.limiteAntes : s.limite
  const reglas: string[] = []
  const cssEvento = CSS_EVENTO[ev ?? ''] ?? ''
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + cssEvento)
  const en = (nombre: string, desfase = 0) => `${nombre} ${compas.en(nombre, desfase)}`

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const fuel = 1 - unidad(s.limite, 0)
  const fuelA = 1 - unidad(antesL, 0)
  const w0 = s.trabajoAntes
  const w1 = s.trabajando ? 1 : 0

  const alto = (v: number) => (0.34 + 0.74 * v ** 0.8).toFixed(3)
  const altoRompe = (v: number) => (0.6 + 0.46 * v ** 0.8).toFixed(3)
  const espuma = (v: number) => Math.min(1, 0.22 + 1.25 * v).toFixed(3)
  const golpeE = (v: number) => `scale(${(0.62 + 0.42 * v).toFixed(3)},${(0.16 + 0.95 * v ** 0.6).toFixed(3)})`
  const mojado = (v: number) => (0.3 + 0.7 * v).toFixed(3)
  if (c !== cA)
    reglas.push(pasoC('xa', `transform:scaleY(${alto(cA)})`), pasoC('xb', `transform:scaleY(${altoRompe(cA)})`), pasoC('xf', `opacity:${espuma(cA)}`), pasoC('xs', `transform:${golpeE(cA)}`), pasoC('xm', `opacity:${mojado(cA)}`))

  const calma = (html: string) => (ev === 'compacta' ? `<g class="${en('cf')}">${html}</g>` : html)
  const fila = (i: number) => {
    const f = FILAS[i]!, base = TONO[i]!, [vx, vy, dur, d] = VAIVEN[i]!
    const espumas = `<path d="${f.velo}" fill="${mez(base, '#d3e0d8', 0.42)}"/>${f.espuma && `<path d="${f.espuma}" fill="${mez(base, '#eef4ef', 0.86)}"/>`}`
    const rompe = i === 6
    const dibujo = `<path d="${f.masa}" fill="${base}"/><path d="${f.sombra}" fill="${mez(base, '#040a09', 0.36)}"/>${f.luz && `<path d="${f.luz}" fill="${mez(base, '#86ab9b', 0.22)}"/>`}${f.labio && `<path d="${f.labio}" fill="${mez(base, '#9cc7b0', 0.5)}"/>`}${(i > 4 && i < 8 ? calma : (h: string) => h)(`<g class="xf" opacity="${espuma(c)}">${rompe ? `<g class="rf" style="${fase(9, K_MAR, 1)}">${espumas}</g>` : espumas}</g>`)}`
    const html = i > 2 ? `<g transform="scale(2)">${dibujo}</g>` : dibujo
    return `<g class="ol" style="--x:${vx}px;${fase(dur * 1.7, K_MAR, d, 2)}"><g class="ob" style="--y:${vy}px;${fase(dur, K_MAR, d, 2)}"><g class="${rompe ? 'xb' : 'xa'}" style="transform-origin:0 ${Y_FILA[i]}px;transform:scaleY(${rompe ? altoRompe(c) : alto(c)})">${rompe ? `<g class="rm" style="transform-origin:0 ${Y_FILA[i]}px;${fase(9, K_MAR, 1)}">${html}</g>` : html}</g></g></g>`
  }

  const origen = (x: number, y: number) => `transform-origin:${x}px ${y}px`
  const reventon = (x: number, y: number, html: string) => `<g class="xs" style="${origen(x, y)};transform:${golpeE(c)}">${html}</g>`
  const brilloHaz = (v: number) => (0.3 + 0.7 * v).toFixed(3)
  const golpe = (d: number) => {
    const o = origen(1335, 700)
    return (
      `<g class="gb" style="${fase(D_GOLPE, K_MAR, d)}"><path d="${P.GOLPE.bruma}" fill="#b5c8be" fill-opacity=".3" filter="url(#vapor)"/></g>` +
      `<g class="gv" style="${o};${fase(D_GOLPE, K_MAR, d)}"><use href="#gv" fill="#a9bdb3" fill-opacity=".72"/></g>` +
      `<g class="gc" style="${o};${fase(D_GOLPE, K_MAR, d)}"><use href="#gc" fill="url(#blanca)"/><g class="xbo" opacity="${brilloHaz(fuel)}"><use class="hl" style="${fase(16, K_HAZ)}" href="#gc" fill="url(#calida)"/></g></g>`
    )
  }
  const chico = (g: { velo: string; cuerpo: string }, x: number, y: number, dur: number, d: number) =>
    reventon(x, y, `<g class="sp" style="${origen(x, y)};${fase(dur, K_MAR, d)}"><path d="${g.velo}" fill="#a9bdb3" fill-opacity=".72"/><path d="${g.cuerpo}" fill="url(#blanca)"/></g>`)

  const alcance = (v: number) => `scale(${(0.42 + 0.58 * v).toFixed(3)},${(0.71 + 0.29 * v).toFixed(3)})`
  const lampara = (v: number) => (0.35 + 0.65 * v).toFixed(3)
  if (fuel !== fuelA) reglas.push(pasoL('xbr', `transform:${alcance(fuelA)}`), pasoL('xbo', `opacity:${brilloHaz(fuelA)}`), pasoL('xho', `opacity:${lampara(fuelA)}`))

  const encendido = (w: number) => (0.12 + 0.88 * w).toFixed(3)
  const tiro = (w: number) => (0.5 + 0.5 * w).toFixed(3)
  if (enCurso(s.trabajoMs, ahoraMs) && w0 !== w1) reglas.push(pasoT('xw', `opacity:${encendido(w0)}`), pasoT('xhu', `opacity:${tiro(w0)}`))

  const velo = (espera: boolean, quieto: boolean) => [espera ? 0 : quieto ? 0.35 : 1, espera ? 0.5 : quieto ? 0.4 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xv${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xv${i}" opacity="${veloAhora[i]}">${html}</g>`)
  const aplaca = (html: string) => conVelo(1, ev === 'compacta' ? `<g class="${en('cr')}">${html}</g>` : html)

  const rayo = ev === 'rayo'
  const haz = conVelo(0, `<g class="xbo" opacity="${brilloHaz(fuel)}"><g class="xbr" style="${origen(LX, LY)};transform:${alcance(fuel)}"><g class="hz" style="${fase(16, K_HAZ)}"><g filter="url(#suave)">${HAZ('luz')}</g>${rayo ? `<g class="${en('rl')}">${HAZ('roja')}</g>` : ''}</g><g class="hl" style="${fase(16, K_HAZ)}">${LLUVIA_HAZ.map((d, i) => `<path class="lg" style="${fase([0.9, 0.7][i]!, K_LLUVIA, i * 0.4)}" d="${d}" stroke="url(#gotas)" stroke-width="${[1, 1.7][i]}"/>`).join('')}</g></g></g>`)
  const lluvia = (i: number) => `<g class="ll" style="${fase([1.7, 1.25, 0.95][i]!, K_LLUVIA, i * 0.6)}" stroke="${['#c4d6cc', '#d3e2d9', '#e0ebe4'][i]}" stroke-opacity="${[0.2, 0.24, 0.28][i]}" stroke-width="${[0.9, 1.2, 1.8][i]}"><path id="ll${i}" d="${LLUVIA[i]}"/><use href="#ll${i}" x="-360" y="-1000"/></g>`

  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && rayo) reglas.push(CSS_TROPIEZO)

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const tabla = (y: number, d: string, tono: string, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<g transform="translate(0 ${y})"><path d="${d}" fill="${tono}"/>${i ? '<use href="#veta"/>' : '<g id="veta"><path d="M4 3.5Q90 1.5 238 3.5L238 5.5Q110 4 4 6Z" fill="#c6c1a6" fill-opacity=".5"/><path d="M8 13Q70 10.5 122 13.5T236 12M6 29Q60 31.5 110 28.5T238 30.5M150 21Q186 19 238 22" stroke="#3a3a30" stroke-opacity=".38" stroke-width="1.1" fill="none"/><path d="M4 36L238 36.5V40L4 39.5Z" fill="#23251f" fill-opacity=".55"/><path d="M30 8h.01M30 32h.01M212 8h.01M212 32h.01" stroke="#2a2c26" stroke-width="3.8" stroke-linecap="round"/></g>'}<text x="42" y="26.5" class="et">${etiqueta}</text><text x="203" y="30" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="203" y="30" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}</g>`
  const letrero = `<g class="ind">${PILOTES}${tabla(8, 'M1 1.5L60 0L238 2L241 12L239 38.5L128 40L3 39L0 24Z', '#8b8a74', etq.contexto, s.contexto, s.contextoTxt, 0, fundeC)}${tabla(52, 'M4 1L150 2L239 .5L240 26L237 40L70 39L2 40.5L3 20Z', '#7f806c', etq.limite, s.limite, s.limiteTxt, 1, fundeL)}<g class="ob" style="--y:2.5px;${fase(3.6, K_MAR, 0, 2)}">${ESPUMA_PIE}</g></g>`

  const senal = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  const baliza = senal ? `<g class="${en('ta')}"><circle cx="${BAL[0]}" cy="${BAL[1]}" r="60" fill="url(#mastil)"/><path d="M1415.5 520V530H1424.5V520Z" fill="${senal}"/></g>` : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${BAL[0]} ${BAL[1]})`, 120, `<circle r="46" fill="url(#leg)"/><circle r="24" fill="url(#leg)"/><ellipse cx="-6" cy="66" rx="70" ry="24" fill="url(#leg)"/><path d="M-4.5-5V5H4.5V-5Z" fill="${AMBAR}"/><path d="M-2-4V4H2V-4Z" fill="#fff0cc"/>`)
  const gaviota = ev === 'fugaz' ? `<g class="${en('gx')}"><g class="${en('gy')}"><g transform="scale(-1.5 1.5)rotate(6)"><g class="${en('gw')}"><path d="M-2 0Q-6-9-12-9Q-19-8-27-1Q-18-5-12-5Q-6-4-2 3ZM2 0Q6-9 12-9Q19-8 27-1Q18-5 12-5Q6-4 2 3Z" fill="#cfdad3"/></g><path d="M-9 1Q-5-3 0-1Q8 0 12 2Q6 4-1 3Q-6 3-9 1Z" fill="#eef3ef"/><path d="M-9 1L-12 0" stroke="#e0a64a" stroke-width="1.4"/></g></g></g>` : ''
  const bengala = ev === 'cometa'
    ? `<g class="${en('fd')}"><g class="${en('fs')}" style="${origen(...LANZA)}"><path d="${ESTELA[0]}" fill="url(#humoB)" opacity=".4" filter="url(#vapor)"/><path d="${ESTELA[1]}" fill="url(#humoB)"/></g></g><g class="${en('fh')}"><circle cx="${LANZA[0]}" cy="${LANZA[1]}" r="14" fill="url(#bengala)"/><circle cx="${LANZA[0]}" cy="${LANZA[1]}" r="1.8" fill="#fff6e0"/></g><g class="${en('fg', 0.7)}" style="${origen(...CIMA)}"><circle cx="${CIMA[0]}" cy="${CIMA[1]}" r="150" fill="url(#bengala)"/><circle cx="${CIMA[0]}" cy="${CIMA[1]}" r="18" fill="url(#destello)"/></g>${CHISPAS.map(k => `<circle class="${en('fk', 0.7)}" style="--dx:${k.dx}px;--dy:${k.dy}px" cx="${CIMA[0]}" cy="${CIMA[1]}" r="${k.r}" fill="${k.c}"/>`).join('')}`
    : ''
  const claro = ev === 'compacta' ? `<g class="${en('cg')}"><rect y="250" width="1600" height="520" fill="url(#claro)"/><path d="${DESTELLOS}" fill="#dcebe2" fill-opacity=".5"/></g>` : ''
  const embate = rayo ? [[300, 0, 1, 0.86], [120, 0.16, -0.8, 0.62]].map(([x, d, sx, sy]) => `<g transform="translate(${x} 742)scale(${sx} ${sy})translate(-1335 -700)"><g class="${en('gp', d)}" style="${origen(1335, 700)}"><use href="#gv" fill="#a9bdb3" fill-opacity=".72"/><use href="#gc" fill="#dfe9e2"/></g></g>`).join('') : ''
  const barco = ev === 'envio' ? `<g transform="translate(1090 706)scale(1.55)"><g class="${en('bv')}"><g class="${en('bk')}">${BARCO}</g></g></g>` : ''

  // Va antes que la hoja de estilo: `en` anota aquí las reglas del evento.
  const cuerpo = `<rect width="1600" height="1000" fill="url(#cielo)"/>${NUBES.map(q => `<g class="nb" style="${fase(q.dur, 1, q.d, 2)}">${q.html}</g>`).join('')}
<rect y="500" width="1600" height="40" fill="#526b62"/>${fila(0)}${fila(1)}<rect y="400" width="1600" height="200" fill="url(#calima)"/>${fila(2)}${lluvia(0)}${fila(3)}
${aplaca(reventon(1335, 700, golpe(0)) + reventon(1335, 700, `<g class="sp" style="${origen(1335, 700)};${fase(D_GOLPE, K_MAR, D_GOLPE * 0.45)}"><g transform="translate(2600 210)scale(-.95 .7)"><use href="#gv" fill="#a9bdb3" fill-opacity=".72"/><use href="#gc" fill="url(#blanca)"/></g></g>`) + chico(P.GOLPE2, 1548, 700, 5.7, 2))}${fila(4)}${claro}
<g transform="translate(1410 584)">${BALIZA}</g>${roca('ro', P.ROMPIENTE, `<g class="xm" opacity="${mojado(c)}"><path class="dr" style="${fase(D_GOLPE, K_MAR)}" d="${P.ROMPIENTE.chorro}" fill="#cfdcd4" fill-opacity=".8"/></g>`)}${baliza}${llamada}
${haz}
${aplaca(chico(P.GOLPE3, 478, 730, 6.2, 3.1))}${TIERRA.replace(/<\/g>$/, `<g class="xm" opacity="${mojado(c)}"><path class="dr" style="${fase(6.2, K_MAR, 3.1)}" d="${P.PUNTA.chorro}" fill="#cfdcd4" fill-opacity=".7"/></g></g>`)}
<g class="xhu" opacity="${tiro(w1)}" fill="#a3b6ac"><g class="hm" style="${fase(7, 1)}"><g id="hu"><path d="${P.HUMO.fino}" fill-opacity=".5"/><path d="${P.HUMO.denso}" fill-opacity=".55"/></g></g><use class="hm" style="${fase(7, 1, 3.5)}" href="#hu"/></g>
${CASA}<g class="xw" opacity="${encendido(w1)}"><ellipse cx="170" cy="556" rx="90" ry="16" fill="url(#ventana)"/>${CASA_LUZ}</g>${CASA_MARCO}
${TORRE}<g class="xw" opacity="${encendido(w1)}">${VANOS_LUZ}</g>${VIDRIO}<g class="xho" opacity="${lampara(fuel)}">${LUZ_VIDRIO}</g>${ev === 'envio' ? `<g class="${en('df')}">${LUZ_VIDRIO.replace('url(#vidrio)', '#fffbf0')}</g>` : ''}${CUPULA}${BARANDA}
<g class="xho" opacity="${lampara(fuel)}"><circle cx="${LX}" cy="${LY}" r="230" fill="url(#halo)"/><circle class="fl" style="${fase(16, K_HAZ)}" cx="${LX}" cy="${LY}" r="100" fill="url(#destello)"/></g>${rayo ? `<circle class="${en('rl')}" cx="${LX}" cy="${LY}" r="130" fill="url(#alarma)"/>` : ''}${ev === 'envio' ? `<circle class="${en('df')}" cx="${LX}" cy="${LY}" r="170" fill="url(#destello)"/>` : ''}
${FRENTE}<g class="ps" style="${fase(1.9, K_LLUVIA, 0, 2)}"><path d="${PASTO[0]}" fill="#2c4033"/><path d="${PASTO[1]}" fill="#5a7660"/></g>
${bengala}${clawd}${embate}
${aplaca(chico(P.SALPICA, 1268, 744, 4.6, 1))}${barco}${fila(5)}${fila(6)}${fila(7)}${fila(8)}
${lluvia(1)}${lluvia(2)}${gaviota}${rayo ? `<rect class="${en('ro')}" width="1600" height="1000" fill="#6e1420"/>` : ''}
${letrero}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + DEF_LATA + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
${lineal('cielo', '0', '0', '0', '510', [[0, '#0c1514'], [0.55, '#2a3d38'], [0.86, '#6d877b'], [1, '#93ab9e']])}${lineal('luz', LX, 0, 1700, 0, [[0, '#fff0c4', 0.95], [0.25, '#ffeec4', 0.55], [0.75, '#f6ecc8', 0.3], [1, '#f6ecc8', 0]])}${lineal('gotas', LX, 0, 1640, 0, [[0, '#fff6da', 0.1], [0.15, '#fff6da', 0.7], [1, '#fff6da', 0.3]])}${lineal('calida', 1160, 0, 1470, 0, [[0, '#fff0c6'], [0.6, '#fff0c6', 0.5], [1, '#fff0c6', 0]])}<linearGradient id="blanca"><stop offset="0" stop-color="#e6eee8"/><stop offset="1" stop-color="#d0ddd5"/></linearGradient>${lineal('calima', 0, 400, 0, 600, [[0, '#93ab9e', 0], [0.52, '#93ab9e', 0.5], [1, '#7f998c', 0]])}
${radial('halo', [[0, '#ffe2a0', 0.55], [0.2, '#ffdc98', 0.25], [0.5, '#ffdc98', 0.07], [1, '#ffdc98', 0]])}${radial('destello', [[0, '#fffaf0'], [0.18, '#ffe7a8', 0.6], [0.45, '#ffd98a', 0.2], [0.72, '#ffd98a', 0.05], [1, '#ffd98a', 0]])}<radialGradient id="vidrio" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#fffbe8"/><stop offset=".5" stop-color="#ffdd90"/><stop offset="1" stop-color="#c98f3e"/></radialGradient>${radial('ventana', [[0, '#ffcf7a', 0.45], [1, '#ffcf7a', 0]])}
${rayo ? lineal('roja', LX, 0, 1700, 0, [[0, '#ff4a3a', 0.9], [0.5, '#ff4a3a', 0.45], [1, '#ff4a3a', 0]]) + radial('alarma', [[0, '#ff6a50', 0.95], [0.4, '#e0302a', 0.35], [1, '#e0302a', 0]]) : ''}${ev === 'cometa' ? radial('bengala', [[0, '#ffe9b8', 0.75], [0.3, '#ffb45a', 0.28], [1, '#ffb45a', 0]]) + lineal('humoB', LANZA[0], LANZA[1], CIMA[0], CIMA[1], [[0, '#e8d8c0', 0.25], [0.6, '#f0dcc0', 0.45], [1, '#fff0d0', 0.9]]) : ''}${ev === 'envio' ? radial('navB', [[0, '#fff2cc', 0.8], [0.35, '#ffe2a0', 0.2], [1, '#ffe2a0', 0]]) + radial('navV', [[0, '#9dffc6', 0.8], [0.35, '#4ee08e', 0.22], [1, '#4ee08e', 0]]) + lineal('estelaB', -210, 0, -40, 0, [[0, '#e6eee8', 0], [1, '#e6eee8', 0.75]]) : ''}${senal ? radial('mastil', [[0, senal, 0.8], [0.15, senal, 0.35], [1, senal, 0]]) : ''}${ev === 'compacta' ? lineal('claro', 0, 250, 0, 770, [[0, '#c9e0d2', 0], [0.47, '#c9e0d2', 0.42], [0.52, '#c9e0d2', 0.3], [1, '#9cc0ae', 0]]) : ''}
<filter id="nube" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.5"/></filter><filter id="vapor" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter><filter id="suave" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
<path id="gv" d="${P.GOLPE.velo}"/><path id="gc" d="${P.GOLPE.cuerpo}"/>
</defs><style>
${CSS_FIJO}${compas.css(cssEvento + [...new Set(reglas)].join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${cuerpo}
</svg>`
}
