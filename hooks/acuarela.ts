import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'
import { CABALLETE, CUMBRES, ESTUCHE, FAROL_H, LOMAS, NUBES, ORILLA, PIEDRAS as ROCAS, PRADO, PUEBLO } from './acuarela-relieve.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala as escalaK, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'

const { r } = azar(8231)
const u = (a: number, b: number) => a + r() * (b - a)
const q = Math.round
const f1 = (v: number) => +v.toFixed(1)
type P = [number, number]
const paso01 = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

const num = (v: number[]) => v.map(f1).join(' ').replace(/ -/g, '-').replace(/(^|[ -])0\./g, '$1.')
const punto = (x: number, y: number, rr: number) => `M${f1(x - rr)} ${f1(y)}a${rr} ${rr} 0 1 0 ${f1(2 * rr)} 0a${rr} ${rr} 0 1 0-${f1(2 * rr)} 0`
const g = (x: number, c: number, a: number) => Math.exp(-(((x - c) / a) ** 2))
const tonos = (ds: readonly string[], colores: string[]) => ds.map((d, i) => (colores[i] ? `<path d="${d}" fill="${colores[i]}"/>` : '')).join('')
const LIBRES: [number, number, number, number][] = [[1110, 180, 1600, 285], [0, 160, 460, 232], [490, 262, 920, 320]]
const ESTRELLAS = (() => {
  const z = azar(4127)
  const ps: P[] = []
  while (ps.length < 96) {
    const [x, y] = [z.r() * 1600, 6 + 300 * z.r() ** 1.35]
    if (LIBRES.every(([a, b, c, d]) => x < a - 26 || x > c + 26 || y < b || y > d)) ps.push([x, y])
  }
  return Array.from({ length: 5 }, (_, k) => ({ D: [4, 5.4, 6.6, 8, 9.6][k]!, d: k * 1.7, p: ps.filter((_, i) => i % 5 === k).map(([x, y]) => `M${q(x)} ${q(y)}h.01`).join(''), w: [1.3, 2.1, 1.7, 2.6, 1.5][k]! }))
})()

const GX = 1372
const AGUA = 535
const nube = (i: number, c: string[]) => tonos([...NUBES[i]!.masa, ...NUBES[i]!.tonos], c)
const NUBES_HTML = nube(2, ['#262a6055', '#24285c', '#343670', '#57497f', '#8f638e']) + nube(3, ['#2a2d6655', '#282b62', '#3a3976', '#604d84', '#a06c90']) + nube(0, ['#3a306855', '#352d63', '#574478', '#9a6484', '#eba189']) + nube(1, ['#4a386c55', '#47366a', '#6a4d7c', '#b27286', '#f4b08e'])
const SIERRA = `<path d="${CUMBRES.masa}" fill="url(#cu)"/><path d="${CUMBRES.nieve}" fill="url(#ni)"/><path d="${CUMBRES.sombra}" fill="#22245a80"/>`
const CERROS = `<path d="${LOMAS.masa}" fill="url(#lo)"/><path d="${LOMAS.sombra}" fill="#1a1c4599"/><path d="${LOMAS.luz}" fill="#7f5f8c70"/>`
const BOSQUE = `<path d="${ORILLA.masa}" fill="#14163a"/><path d="${ORILLA.luz}" fill="#282a5a"/>`
const V = PUEBLO
const PUEBLO_HTML = `<g transform="scale(.5)">${tonos([...V.verde, ...V.piedra, ...V.muro, ...V.tabla, ...V.teja, ...V.filo, ...V.aguja, ...V.vano], ['#1b1b3c', '#2b2950', '#262446', '#3d3760', '#403c67', '#4e4875', '#655b8a', '#35284a', '#493556', '#2f2547', '#b58791', '#42315a', '#1a1836'])}</g><circle cx="1330.4" cy="472" r="4" fill="#e9d3b4"/><path d="M1330.4 472v-3M1330.4 472l1.8 1.2" stroke="#3a2c50" stroke-width=".8"/>`
const VENTANAS = (() => {
  const z = azar(977)
  return V.ventanas.filter(v => v[0]! > 1206).map(v => [...v, z.r()] as [number, number, number, number]).sort((a, b) => a[3] - b[3]).slice(0, 26)
})()
const SIEMPRE = 8

const PUNTA: P = [1194, 531]
const bote = (x: number, y: number, w: number) => `M${x - w / 2} ${y - 3}Q${x - w * 0.4} ${y + 1.4} ${x - w * 0.3} ${y + 1.6}H${x + w * 0.32}Q${x + w * 0.44} ${y + 1} ${x + w / 2} ${y - 3.6}Q${x} ${y - 0.6} ${x - w / 2} ${y - 3}Z`
const PILOTES = [1196, 1209, 1222, 1235, 1248]
const MUELLE = `<path d="M1190 531.6L1264 529.6V532L1190 534.4Z" fill="#584868"/><path d="M1190 534.4L1264 532V533L1190 535.8Z" fill="#1d1835"/><path d="${PILOTES.map((x, i) => `M${x} ${530 - i * 0.4}h1.8V${541 - i * 0.7}h-1.8Z`).join('')}" fill="#221c39"/><path d="M1193 532V507h1.5v25Z" fill="#1a1630"/><path d="M1190.6 511.4L1193.7 506.6L1196.8 511.4Z" fill="#1a1630"/>` +
  `<path d="${bote(1216, 545, 27)}${bote(1246, 542, 21)}" fill="#1a1632"/><path d="M1203.6 542.2Q1216 545.4 1229.4 541.6Q1216 543.4 1203.6 542.2ZM1236.6 539.4Q1246 541.8 1256 539Q1246 540.4 1236.6 539.4Z" fill="#7a5f7c"/>` +
  `<path d="${bote(1478, 543, 38)}" fill="#221c3a"/><path d="M1459.6 539.8Q1478 543.4 1496.6 539.2L1496.4 541Q1478 544.6 1460.4 541.4Z" fill="#8d6f88"/><path d="M1474 541V490h1.4v50.6ZM1475.4 536.4h17v2.6h-17Z" fill="#3a2d4e"/><path d="M1475 491L1496 539M1474 491L1460 540" stroke="#6b5877" stroke-width=".5" fill="none"/>`

const k2 = azar(5519)
const w2 = (a: number, b: number) => a + k2.r() * (b - a)
const onda = (x: number, y: number, a: number, h: number) => `M${num([x - a, y])}q${num([a * 0.8, -h, 2 * a, 0])}q${num([-a * 1.1, h, -2 * a, 0])}Z`
const ondaE = (x: number, y: number, a: number, h: number) => { const [A, H] = [q(2 * a), f1(h)]; return `M${q(x - a)} ${q(y)}q${q(a * 0.8)}-${H} ${A} 0-${q(a * 1.1)} ${H}-${A} 0` }
const destellos = (n: number, cx: number, ancho: (t: number) => number, y0: number, alto: number, curva: number) =>
  Array.from({ length: n }, () => {
    const t = k2.r() ** curva
    return ondaE(cx + (k2.r() + k2.r() + k2.r() - 1.5) * ancho(t), y0 + alto * t, (4 + 24 * t) * w2(0.5, 1.4), 0.9 + 2 * t)
  }).join('')
const BRILLOS = [
  { c: '#ffd3a6', o: 0.8, D: 4.2, d: destellos(30, GX, t => 50 + 170 * t, AGUA + 20, 400, 1.7) },
  { c: '#f3ad8e', o: 0.65, D: 5.6, d: destellos(30, GX, t => 90 + 260 * t, AGUA + 16, 400, 1.5) },
  { c: '#a6a4e0', o: 0.3, D: 7.4, d: destellos(22, 800, () => 760, AGUA + 14, 260, 1.4) },
]
const RIZOS = ['#8d82c2', '#171942'].map((c, i) => ({ c, o: [0.2, 0.36][i]!, d: Array.from({ length: 34 }, () => { const t = k2.r() ** 1.5; return ondaE(w2(300, 1640), AGUA + 26 + 420 * t, w2(26, 90) * (0.5 + t), 1.2 + 3 * t) }).join('') }))

const yS = (x: number) => 712 + 300 * paso01((x - 450) / 1000) ** 1.5 + 5 * Math.sin(x / 83 + 1) + 3 * Math.sin(x / 29) - 9 * g(x, 640, 60)
const PIEDRAS = ([[606, 0.34, 0], [742, 0.5, 1], [856, 0.42, 0], [968, 0.72, 0], [1006, 0.4, 1], [1118, 0.6, 0], [1192, 0.98, 1], [1246, 0.6, 0], [1330, 0.9, 0]] as const).map(([x, e, m]) => `<use href="#p${m}" transform="translate(${x} ${q(yS(x) + 5 * e)})scale(${e})"/>`).join('')
const DEFS_PIEDRAS = ROCAS.map((p, i) => `<g id="p${i}">${tonos(p, ['#191a35', '#2b2b4d', '#504a72'])}</g>`).join('')

// Una mata: hojas curvas desde un pie común; la segunda lista es su mitad iluminada.
const brizna = (x: number, y: number, h: number, incl: number, w: number, medio = false) => {
  const [c, t]: [P, P] = [[x + incl * 0.1, y - h * 0.66], [x + incl, y - h]]
  return `M${num([medio ? x : x - w, y])}Q${num([c[0] - (medio ? 0 : w), c[1], ...t])}Q${num([c[0] + w, c[1] + h * 0.04, x + w, y])}Z`
}
const MATAS_DEFS = Array.from({ length: 4 }, (_, m) => {
  const n = [13, 11, 15, 9][m]!
  const hs = Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n - 0.5; return [t * 26 + w2(-2, 2), w2(12, 30) * (1.15 - Math.abs(t)) * (m === 3 ? 1.5 : 1), t * 40 + w2(-6, 12), w2(1.1, 2.1), 4 - 16 * t * t] as const })
  return `<g id="h${m}"><path d="${hs.map(([x, h, a, w, y]) => brizna(x, y, h, a, w)).join('')}"/><path d="${hs.filter((_, i) => i % 2).map(([x, h, a, w, y]) => brizna(x, y, h, a, w, true)).join('')}" fill="#fff" fill-opacity=".13"/></g>`
}).join('')
const corola = (x: number, y: number, r: number, n: number, giro: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + giro; return `M${num([x, y])}l${num([Math.cos(a) * r, Math.sin(a) * r * 0.62])}` }).join('')
const FLOR_DEFS = ([[[-7, 26, 4.4], [2, 34, 5], [10, 24, 4.2], [-13, 17, 3.6]], [[-4, 30, 4.6], [6, 21, 4.8], [13, 31, 3.8]], [[-9, 22, 3.4], [-2, 33, 3.8], [5, 26, 3.4], [12, 36, 3.6], [15, 18, 3]]] as [number, number, number][][]).map((fs, i) =>
  `<g id="f${i}"><path d="${fs.map(([x, h]) => `M${num([x * 0.3, 1])}Q${num([x * 0.4, -h * 0.6, x, -h])}`).join('')}" fill="none" stroke="#2f4a58" stroke-width="1"/><path d="${fs.map(([x, h, r], j) => corola(x, -h, r, i === 2 ? 5 : 9, j)).join('')}" stroke-width="${i === 2 ? 3 : 1.7}"/><path d="${fs.map(([x, h]) => `M${x} ${-h - 0.4}h.01`).join('')}" stroke="${i === 2 ? '#3d2850' : '#e8b45c'}" stroke-width="3.2"/></g>`).join('')
const FLORES_P = [[34, 742, 0.5, 0], [70, 830, 0.8, 1], [150, 736, 0.45, 2], [186, 800, 0.7, 0], [352, 742, 0.5, 1], [398, 812, 0.75, 2], [430, 850, 0.95, 0], [362, 905, 1.1, 1], [452, 942, 1.3, 2], [500, 770, 0.6, 0], [590, 820, 0.8, 1], [560, 905, 1.1, 2], [690, 790, 0.65, 2], [720, 880, 1, 0], [850, 850, 0.85, 1], [810, 960, 1.3, 2], [960, 930, 1.15, 0], [1080, 960, 1.2, 1]] as [number, number, number, number][]
const flor = ([x, y, e, m]: (typeof FLORES_P)[number]) => `<use href="#f${m}" transform="translate(${x} ${y})scale(${e})" stroke="${['#dcd6f0', '#f0c2cc', '#8f8ce0'][m]}"/>`
const PIE: P = [262, 905]
const MATAS_P = (() => {
  const ps = Array.from({ length: 60 }, () => { const x = w2(-10, 1300); const y = yS(x) + 8 + (1012 - yS(x)) * k2.r() ** 1.1; return [x, y] as P })
  return ps.sort((a, b) => a[1]! - b[1]!).map(([x, y], i) => ({ x: q(x!), y: q(y!), e: f1((0.36 + (y! - 700) / 230) * (i % 2 ? -1 : 1)), m: i % 4, t: i % 3 }))
})()
const mataUso = ({ x, y, e, m }: (typeof MATAS_P)[number], f: string) => `<use href="#h${m}" transform="translate(${x} ${y})scale(${e < 0 ? `${e} ${-e}` : e})" fill="${f}"/>`
const PIES = [[110, 992, 1.1, 0, 0], [482, 990, 1.2, 1, 1], [492, 994, -0.9, 3, 2], [320, 880, 0.7, 2, 1], [312, 884, -0.6, 0, 0]].map(([x, y, e, m, t]) => ({ x: x!, y: y!, e: e!, m: m!, t: t! }))
const MATAS_PIES = PIES.map(a => mataUso(a, ['#1a2c40', '#26404f', '#345562'][a.t]!)).join('')
const MATAS_PIES_SIL = PIES.map(a => mataUso(a, '#050720')).join('')
const MATAS_LUZ_PIES = PIES.map(a => mataUso(a, a.y > 950 ? '#ffb46578' : '#ffb46540')).join('')
// Cada franja de profundidad se inclina con el viento desde su propio suelo; la luz del farol repite las mismas franjas.
const FRANJAS = ([[0, 770], [770, 830], [830, 890], [890, 950], [950, 1100]] as P[]).map(([a, b]) => {
  const en = (y: number) => y >= a && y < b
  const ms = MATAS_P.filter(m => en(m.y))
  const luz = ms.map(m => ({ ...m, f: 0.58 * Math.exp(-(((m.x - PIE[0]) / 330) ** 2) - ((m.y - PIE[1]) / 120) ** 2) * (m.y < 895 && m.x > 130 && m.x < 560 ? 0.25 : 1) })).filter(m => m.f > 0.1)
  return {
    y: q(ms.reduce((t, m) => t + m.y, 0) / Math.max(1, ms.length)),
    html: ms.map(m => mataUso(m, ['#1a2c40', '#26404f', '#345562'][m.t]!)).join('') + FLORES_P.filter(f => en(f[1])).map(flor).join(''),
    luz: luz.map(m => mataUso(m, `#ffb465${q(m.f * 255).toString(16).padStart(2, '0')}`)).join(''),
  }
})

const JUNCOS = [0, 1, 2].map(m => {
  const [n, e] = [[17, 0.75], [15, 1], [11, 1.3]][m]! as P
  const hojas = Array.from({ length: n }, (_, i) => {
    const x = 1322 + 310 * ((i + w2(0, 0.9)) / n) ** (m === 2 ? 0.55 : 0.75) - (m === 0 ? 20 : 0)
    const h = w2(210, 400) * (x > 1420 ? 1 : 0.62) * (m === 2 ? 0.68 : 1)
    return { x, h, a: w2(-0.16, 0.4) * h, w: w2(4, 6.6) * e, cae: k2.r() < 0.3 }
  })
  const traza = ({ x, h, a, w, cae }: (typeof hojas)[number], medio: boolean) => {
    const [tx, ty] = cae ? [x + a * 1.6, 1050 - h * 0.66] : [x + a, 1050 - h]
    const [c1, c2]: [P, P] = [[x + a * 0.06, 1050 - h * 0.5], [x + a * (cae ? 0.62 : 0.4), 1050 - h * (cae ? 1.16 : 0.86)]]
    const k = medio ? 0 : w
    const ruta = (ini: P, ...ts: number[][]) => {
      let [px, py] = ini.map(q) as P
      return `M${px} ${py}c${ts.map(t => { const v = t.map((n, i) => q(n) - (i % 2 ? py : px)); [px, py] = [px + v[4]!, py + v[5]!]; return v.join(' ') }).join(' ').replace(/ -/g, '-')}z`
    }
    return ruta([x - k * 0.6, 1050], [c1[0] - k, c1[1], c2[0] - k * 0.6, c2[1], tx, ty], [c2[0] + w * 0.7, c2[1] + w * 0.6, c1[0] + w, c1[1], x + w * 0.6, 1050])
  }
  return { sombra: hojas.map(h => traza(h, false)).join(''), luz: hojas.filter((_, i) => i % 4 !== 1).map(h => traza(h, true)).join('') }
})
const ESPIGAS = ([[1366, 834, 5, 0, 0.72], [1402, 806, -4, 0, 0.8], [1452, 734, 7, 1, 1], [1494, 772, -5, 1, 0.9], [1534, 700, 9, 1, 1.1], [1572, 744, 4, 0, 0.95]] as const).map(([x, y, a, m, e]) => ({ m, e, tallo: `M${x - a} 1050Q${x - a * 0.5} ${y + 130} ${x} ${y - 20}`, x, y, giro: f1(a * 0.6) }))
const espiga = (m: number) => `<path id="jt${m}" d="${ESPIGAS.filter(e => e.m === m).map(e => e.tallo).join('')}" fill="none" stroke-width="2.6"/>`
const CABEZAS = (m: number, id: string) => ESPIGAS.filter(e => e.m === m).map(e => `<use href="#${id}" transform="translate(${e.x} ${e.y})rotate(${e.giro})scale(${e.e})"/>`).join('')
const TINTA = ['#34366c', '#20224c', '#10122c']
const JUNCOS_DEFS = `<path id="ec" d="M-4-13A4 4 0 0 1 4-13V14A4 4 0 0 1-4 14Z"/>` + JUNCOS.map((j, i) => (i ? espiga(i - 1) : '') + `<path id="js${i}" d="${j.sombra}"/>`).join('')
const JUNCOS_HTML = JUNCOS.map((j, i) => (i ? `<use href="#jt${i - 1}" stroke="#23244c"/>${CABEZAS(i - 1, 'es')}` : '') + `<use href="#js${i}" fill="${TINTA[i]}"/><path d="${j.luz}" fill="${['#4a4a82', '#3d3f74', '#272a55'][i]}"/>`)
const JUNCOS_NOCHE = JUNCOS.map((_, i) => `<g fill="#050720" stroke="#050720" stroke-width="0">${i ? `<use href="#jt${i - 1}"/>${CABEZAS(i - 1, 'ec')}` : ''}<use href="#js${i}"/></g>`)

// La pintura: el mismo lugar en aguadas sucesivas sobre un dibujo a lápiz, en coordenadas de la hoja (180 x 272).
const lava = (d: string, f: string, o = '') => `<path d="${d}" fill="${f}"${o && ` fill-opacity="${o}"`}/>`
const LAPIZ = '<path d="M10 124L28 113L36 117L52 95L60 90L70 99L79 108L91 114L103 122L118 128M150 131L163 120L171 116M10 149H171M112 149V136L118 130L124 136V149M126 149V122H133V149M125 122L129.5 101L134 122M136 149V137H150V149M135 137L143 130L151 137M152 149V140H162V149M10 201Q40 195 72 204T150 258M146 258Q148 226 157 204M156 260Q160 232 158 210" fill="none" stroke="#4b4864" stroke-width=".7" stroke-opacity=".6"/>'
const PINTURA_CIELO = `${LAPIZ}<g filter="url(#acu)">${lava('M10 12Q60 7 104 11T171 10L170 80L172 146Q130 151 92 147T9 148L11 84Z', 'url(#pc)')}</g>`
const PINTURA = [
  lava('M9 11Q50 8 96 12T171 9L170 60Q120 52 90 62T10 58Z', 'url(#pz)') + lava('M88 68Q90 61 99 62Q103 54 113 57Q121 49 132 55Q142 51 149 58Q160 56 164 62Q171 62 171 68L170 76Q150 72 134 76Q108 78 88 68ZM11 84Q15 77 24 79Q31 73 40 77Q48 76 52 81Q64 81 72 85Q54 90 34 89Q18 90 11 84Z', '#b0628e', '.55') + lava('M98 73Q126 69 169 74L168 78Q132 81 98 73ZM16 87Q36 85 58 86Q38 91 16 87Z', '#ffcf9c', '.85'),
  lava('M9 126L20 116L28 112L36 117L46 103L54 94L60 90L67 97L73 101L79 109L91 113L99 120L112 125L122 130L140 133L152 130L162 120L172 115V150H9Z', '#6f6cb0', '.8'),
  lava('M60 91L57 104L48 112L42 126L30 134L22 146L9 148V128L20 118L28 114L36 119L46 105L54 95ZM67 98L70 112L80 122L76 136L88 146H64L60 128L64 112ZM98 121L104 132L100 146H116L112 128ZM160 122L156 134L162 148H172V130Z', '#39408c', '.62') + lava('M60 90L67 97L73 101L79 109L84 119L74 112L70 104L64 106L62 98ZM28 113L36 117L40 124L32 121ZM163 120L171 116V126L164 126Z', '#ff9f8c', '.85'),
  lava('M9 150Q60 148 100 150T172 149L171 200Q172 236 170 262H100Q60 264 10 261Z', 'url(#pl)') + lava('M104 154Q136 151 170 154L168 166Q150 176 156 190Q140 180 132 168Q112 164 104 154Z', '#ffbf98', '.7'),
  lava('M9 136L14 131L18 136L24 128L28 136L36 133L42 138L48 131L53 138L62 136L70 140L78 134L83 141L94 139L100 143L112 141V150H9ZM160 140L165 132L168 138L172 133V150H160Z', '#1d3358', '.92'),
  lava('M112 150V137L118 131L124 137V150ZM126 150V122H133V150ZM136 150V138H150V150ZM152 150V141H163V150Z', '#f0d4b4', '.95') + lava('M110 138L118 129L126 138L118 134ZM124.6 123L129.5 101L134.6 123ZM134 139L139 130H148L152 139ZM150.6 142L154 136H161L164.6 142Z', '#a3485a', '.95') + lava('M112 150V139L115 136V150ZM126 150V124H128.6V150ZM136 150V141H140V150Z', '#6a5a9c', '.6'),
  lava('M9 151H112Q108 157 98 156T80 159T60 158T38 162T9 159ZM126 151H133L131 178L129.5 186L128 176ZM112 151H124V162L118 168L113 161ZM136 151H163Q160 160 150 158T138 162Z', '#31427f', '.55') + lava('M22 172Q44 170 70 172Q44 173.6 22 172ZM60 180Q80 178.4 100 180Q80 181.6 60 180ZM128 192Q146 190.4 166 192Q146 193.6 128 192ZM100 203Q118 201.4 140 203Q118 204.6 100 203Z', '#f6e6ee', '.75'),
  lava('M9 201Q24 196 40 199Q58 198 72 204Q88 206 98 216Q112 221 120 233Q136 240 142 250Q150 254 153 262H9Z', 'url(#pf)') + lava('M12 208Q36 202 60 208Q82 214 94 228Q70 219 52 223Q28 216 12 208Z', '#c3b15a', '.6') + lava('M9 232Q34 226 58 238Q84 246 100 262H9Z', '#1f4238', '.6'),
  `<path d="M146 262Q147 226 156 200M152 262Q158 228 154 206M158 262Q158 236 168 212M163 262Q166 240 164 222M141 262Q140 240 133 226M167 262Q168 246 172 236" fill="none" stroke="#1d3a34" stroke-width="2.2"/>` + lava('M154 196a2 2 0 0 1 4 0v11a2 2 0 0 1-4 0ZM166 208a2 2 0 0 1 4 0v10a2 2 0 0 1-4 0Z', '#6b3a2c') + `<path d="M50 214h.01M58 222h.01M46 226h.01M68 228h.01M76 240h.01M62 240h.01M88 250h.01" stroke="#f3a7b6" stroke-width="4.4"/><path d="M54 232h.01M72 216h.01M82 232h.01M94 242h.01" stroke="#fbf3ff" stroke-width="3.8"/>`,
  `<path d="M116 142h.01M120 142h.01M140 144h.01M146 144h.01M156 146h.01M130 128h.01" stroke="#ffc04e" stroke-width="2.4"/><path d="M116 156v5M120 157v6M140 155v5M146 156v6M156 155v4" stroke="#ffcf7a" stroke-width="1.4"/><path d="M34 26h.01M60 20h.01M100 24h.01M142 18h.01M84 48h.01M22 58h.01M156 40h.01" stroke="#fff" stroke-width="1.7"/><path d="M146 256q2-4 4-1t4-1 4 0" fill="none" stroke="#3a2140" stroke-width=".9"/>`,
]
const PINTURA_CIELO_HTML = `<g transform="translate(206 306)" stroke-linecap="round">${PINTURA_CIELO}</g>`

const FUEGOS = [
  { b: [1236, 334] as P, R: 50, c: '#ffd58a', c2: '#fff3d0', d: 0 },
  { b: [1318, 252] as P, R: 56, c: '#ff93b0', c2: '#ffe2ea', d: 0.35 },
  { b: [1372, 380] as P, R: 26, c: '#94f0d6', c2: '#e6fff7', d: 0.7 },
].map(f => {
  const n = 22
  let rayos = ''
  let puntas = ''
  for (let i = 0; i < n; i++) {
    const a = ((i + u(-0.32, 0.32)) / n) * Math.PI * 2
    const l = f.R * u(0.68, 1.04)
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const w = u(1.1, 1.8)
    rayos += `M${f1(c * l * 0.3)} ${f1(s * l * 0.3)}L${f1(c * l - s * w)} ${f1(s * l + c * w)}L${f1(c * l + s * w)} ${f1(s * l - c * w)}Z`
    puntas += punto(c * l, s * l, 1.8)
  }
  const [dx, dy] = [f.b[0] - PUNTA[0], f.b[1] - PUNTA[1]]
  const ang = f1((Math.atan2(dy, dx) * 180) / Math.PI + 90)
  return { ...f, rayos, puntas, dx, dy, ang }
})

const GOTEO = Array.from({ length: 5 }, (_, i) => ({ x: f1(274 + i * 5 + u(-2, 2)), d: f1(0.95 + i * 0.12 + u(0, 0.05)), e: f1(u(0.8, 1.2)) }))

const ALA = '<path d="M9-4Q4-28-12-50Q-20-38-23-27Q-25-13-15-2Z" fill="#9a9bd0"/><path d="M2-26Q-3-39-12-50Q-20-38-23-27Q-25-18-21-9Q-13-22 2-26Z" fill="#454882"/>'
const GARZA = (ala: string) => `<g transform="translate(-3 0)scale(.94 1)" opacity=".75">${ala}</g><path d="M-15 4L-46 8.6L-53 7.6M-15 5L-45 11L-52 10.6" fill="none" stroke="#3a3a68" stroke-width="1.5"/><path d="M-27 3.4Q-14-5 4-5.4Q13-6 17-11Q22-15 28-13.4Q31-12.6 32-11.4L46-9.4L31.6-8.4Q27-8 25-4Q19 3 5 6Q-10 8-27 3.4Z" fill="#c4c0e2"/><path d="M-27 3.4Q-10 4 6 2Q19-1 25-4Q19 3 5 6Q-10 8-27 3.4Z" fill="#7a7bb2"/><path d="M27-13.2Q18-15 11-18.6Q19-11 28.6-11.4Z" fill="#23244a"/><path d="M31.6-11.6L46-9.4L31.6-8.4Z" fill="#d49a64"/>${ala}`

const LAMINA = '<rect x="206" y="306" width="180" height="272" fill="url(#pa)"/>'
const RIZO = 'M386 484Q335 475 312 489.8Q284.7 517.3 274 578Q335.1 537.1 386 484Z'

const MADERA: Record<string, string[]> = { oscura: ['#1b1322', '#33233a'], madera: ['#33233a', '#543a48', '#7b5759'], tabla: ['#4d3645', '#5e4450'], mesa: ['#3c2938', '#66484f', '#8a6460'], laton: ['#8a6a4c', '#d0a56a'], hierro: ['#1a1a30', '#4e4f70'] }
const maderas = (o: Record<string, readonly string[]>) => `<g transform="scale(.5)">${Object.entries(o).map(([m, ds]) => tonos(ds, MADERA[m]!)).join('')}</g>`
const silueta = (o: Record<string, readonly string[]>) => Object.values(o).map(ds => ds[0]!).join('')
const PATAS_DEFS = Object.values(CABALLETE.patas).map((ds, i) => `<path id="pt${i}" d="${ds[0]}"/>`).join('')
const PATAS = `<g transform="scale(.5)">${Object.entries(CABALLETE.patas).map(([m, ds], i) => `<use href="#pt${i}" fill="${MADERA[m]![0]}"/>${tonos(ds.slice(1), MADERA[m]!.slice(1))}`).join('')}</g>`
const PATAS_SIL = `<g transform="scale(.5)">${Object.keys(CABALLETE.patas).map((_, i) => `<use href="#pt${i}"/>`).join('')}</g>`
// El brazo del farol es una barra doblada, atornillada al mástil; debajo, la perilla que aprieta el tablero.
const ARCO = 'M296 237C295 207 284 195.5 269 195.5C254 195.5 245 205 245 224'
const MASTIL = `${maderas(CABALLETE.mastil)}<rect x="292" y="230" width="8" height="19" rx="2" fill="#1d1d34"/><rect x="292" y="230" width="6.6" height="18" rx="2" fill="#3a3a58"/><path d="M295.3 245h0" stroke="#8a8cb0" stroke-width="2" stroke-linecap="round"/><g fill="none" stroke-linecap="round"><path d="${ARCO}" stroke="#1d1d34" stroke-width="4"/><path d="${ARCO}" transform="translate(-.4-.5)" stroke="#45466a" stroke-width="2.4"/><path d="M283 202Q277 196 268 195Q254 195.5 247.5 206" stroke="#7d7fa6" stroke-width=".8"/></g><circle cx="296" cy="287.5" r="5.6" fill="#59412c"/><circle cx="295.7" cy="287" r="4.7" fill="#b08c58"/><path d="M292.3 286.5Q293 283.6 296 283.3" fill="none" stroke="#ecd6a4" stroke-width="1.2" stroke-linecap="round"/>`
const TABLERO = maderas(CABALLETE.tablero)
const MESA = maderas(CABALLETE.mesa)
const MESA_SOMBRA = '<path d="M210 312H390V582H210Z" fill="#0d0818" fill-opacity=".34" filter="url(#fb4)"/>'
const ATRIL_SIL = `<path id="sc" transform="scale(.5)" d="${silueta(CABALLETE.mastil)}${silueta(CABALLETE.tablero)}${silueta(CABALLETE.mesa)}"/>`
const PIGMENTOS = ['#3a55b8', '#4a9cc8', '#2f8a78', '#6f9a44', '#dcae48', '#ecd05c', '#c2673a', '#85593c', '#b83a54', '#d2728e', '#6d55a8', '#454e62']
const E = ESTUCHE
const CAJA = `<g transform="scale(.5)">${tonos([...E.fondo, ...E.caoba, ...E.metal, ...E.godete, ...E.laton, ...E.pigmentos], ['#2a1a2a', '#3a2532', '#452b33', '#5e3c40', '#7a5049', '#97685a', '#1f1a2c', '#aaa3b8', '#8f6d46', '#d9b070', ...PIGMENTOS])}</g>`

const ESQUINA = esquina('ind', 150)
const K_BRILLO = 3

const KU = 3.2
const KUA = 2.3

type Suelta = { atras?: string; frente?: string; css: string; fin: number; tapa?: boolean }
type EscenaK = {
  reposo: P; chat: number; dur: number; tarea: ReturnType<typeof recorrido>; css: string; mano: string; pasos?: string; suelto?: string; estaciones: P[]; salida: number; carga: string; polvo: string
  quieto?: string
  paso?: (f: number) => P | null
  suelta?: (f: number, d1: number, t: number) => Suelta
}

// Valores de una tabla de keyframes [porcentaje, ...valores] en la fase f, con la misma interpolación lineal que CSS.
const muestra = (tabla: number[][], f: number) => {
  const p = f * 100
  const i = tabla.findIndex(r => r[0]! >= p)
  if (i <= 0) return tabla[i < 0 ? tabla.length - 1 : 0]!.slice(1)
  const [a, b] = [tabla[i - 1]!, tabla[i]!]
  const u = b[0] === a[0] ? 1 : (p - a[0]!) / (b[0]! - a[0]!)
  return a.slice(1).map((v, j) => v + (b[j + 1]! - v) * u)
}
const kfs = (tabla: number[][], decl: (v: number[]) => string) => tabla.map(r => `${r[0]}%{${decl(r.slice(1))}}`).join('')
// Animación de una sola vez que ya lleva t segundos: [segundo, declaraciones].
const unaVez = (nombre: string, t: number, pasos: [number, string][]) => {
  const T = Math.max(0.1, ...pasos.map(p => p[0]))
  return `.${nombre}{animation:${nombre} ${T.toFixed(2)}s linear ${(-t).toFixed(3)}s 1 both}@keyframes ${nombre}{${pasos.map(([seg, d]) => `${+((seg / T) * 100).toFixed(1)}%{${d}}`).join('')}}`
}

// Espera e inactivo atenúan capas de la escena: [opacidad en espera, opacidad en reposo] por capa.
function sosiego(s: Estado, ahoraMs: number, reglas: string[], ops: [number, number][]) {
  const op = (espera: boolean, quieto: boolean) => ops.map(([e, q]) => (espera ? e : quieto ? q : 1))
  const ahora = op(s.espera, s.inactivo)
  const antes = op(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const paso = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  ahora.forEach((o, i) => o !== antes[i] && reglas.push(paso(`xq${i}`, `opacity:${antes[i]}`)))
  return (i: number, html: string) => (ahora[i] === 1 && antes[i] === 1 ? html : `<g class="xq${i}" opacity="${ahora[i]}">${html}</g>`)
}

const CSS_COMPAS =
  `.ku{animation:ku 2.6s ease-in-out 1 both}@keyframes ku{0%,8%{transform:none}20%,62%{transform:translateY(-17px)}88%,100%{transform:none}}` +
  `.fr{transform-origin:245px 609px;animation:fr 2.5s ease-in-out 1 both}@keyframes fr{0%{transform:rotate(0)}16%{transform:rotate(9deg)}30%{transform:rotate(33deg)}40%{transform:rotate(37deg);animation-timing-function:ease-in}53%{transform:rotate(0)}61%{transform:rotate(4deg)}69%{transform:rotate(0)}76%{transform:rotate(1.2deg)}83%,100%{transform:rotate(0)}}` +
  `.fa{transform-origin:245px 609px;animation:fa 2.5s ease-in-out 1 both}@keyframes fa{0%{transform:rotate(0)}16%{transform:rotate(-9deg)}30%{transform:rotate(-33deg)}40%{transform:rotate(-37deg);animation-timing-function:ease-in}53%{transform:rotate(0)}61%{transform:rotate(-4deg)}69%{transform:rotate(0)}76%{transform:rotate(-1.2deg)}83%,100%{transform:rotate(0)}}` +
  `.fs{transform-origin:272px 566px;opacity:0;animation:fs 2.5s linear 1 both}@keyframes fs{0%,26%{transform:scaleY(.1);opacity:0}32%{opacity:.9}42%{transform:scaleY(1);opacity:.9}55%,100%{transform:scaleY(1);opacity:0}}` +
  `.fp{opacity:0;animation:fp 2.5s linear 1 both}@keyframes fp{0%,30%{opacity:0}44%{opacity:1}100%{opacity:0}}` +
  `.fd{opacity:0;animation:fd 1s cubic-bezier(.5,0,1,1) 1 both}@keyframes fd{0%{transform:translateY(0);opacity:0}6%{opacity:1}100%{transform:translateY(430px);opacity:1}}` +
  `.fh{transform-origin:296px 306px;animation:fh 2.4s ease-in-out 1 both}@keyframes fh{0%{transform:skewX(0) scaleY(1)}12%{transform:skewX(2.2deg) scaleY(.986)}24%{transform:skewX(-1.6deg) scaleY(1)}36%{transform:skewX(1.2deg) scaleY(.992)}50%{transform:skewX(-.8deg) scaleY(1)}64%{transform:skewX(.5deg) scaleY(1)}80%{transform:skewX(-.2deg) scaleY(1)}100%{transform:skewX(0) scaleY(1)}}` +
  `.fl{transform-origin:245px 229px;animation:fl 2.5s ease-in-out 1 both}@keyframes fl{0%{transform:rotate(0)}14%{transform:rotate(15deg)}30%{transform:rotate(-10deg)}46%{transform:rotate(7deg)}62%{transform:rotate(-4deg)}78%{transform:rotate(2deg)}100%{transform:rotate(0)}}` +
  `.fy{transform-origin:1460px 1012px;animation:fy 2.6s ease-in-out 1 both}@keyframes fy{0%{transform:skewX(0)}20%{transform:skewX(-8deg)}40%{transform:skewX(2deg)}58%{transform:skewX(-4deg)}78%{transform:skewX(1deg)}100%{transform:skewX(0)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], k: EscenaK, compas: Compas) {
  reglas.push(CLAWD_CSS)
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="${k.polvo}"/></g>`).join('')
      return `<g class="ku ${compas.en('ku')}"><g class="kxr ${compas.en('kxr')}">${html}</g></g>${polvo}`
    }
    return html
  }

  let principal: string
  const corto = !enTarea(s) && s.tareaMs > 0
  const f = faseAlParar(s, k.dur)
  const desde = k.tarea.lugar(f)
  const paso = corto ? (k.paso?.(f) ?? null) : null
  const t = Math.max(0, (ahoraMs - s.tareaMs) / 1000)
  const ida = paso ? paseo('kv1', [desde[0] - paso[0], desde[1] - paso[1]], [0, 0], s.tareaMs, ahoraMs) : null
  const vuelta = corto ? paseo('kv', paso ?? desde, k.reposo, s.tareaMs, ahoraMs, ida?.dur ?? 0) : null
  const suelta = paso && k.suelta ? k.suelta(f, ida!.dur, t) : null
  const devuelve = !!vuelta?.vivo || (suelta !== null && t < suelta.fin)
  if (enTarea(s)) {
    reglas.push(k.tarea.css + k.css, `[class^=kt]{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm">${k.pasos ?? ''}<use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g>${k.mano}</g>`
    principal = `<g transform="translate(${k.reposo[0]} ${k.reposo[1]})"><g class="kt">${escalaK(KU, sombra())}${evento(escalaK(KU, cuerpo))}</g></g>${k.suelto ?? ''}`
  } else if (devuelve) {
    reglas.push(vuelta!.css + (ida?.css ?? '') + (suelta?.css ?? ''))
    const rumbo = paso && ida!.vivo && Math.abs(paso[0] - desde[0]) > 4 ? paso[0] - desde[0] : k.reposo[0] - (paso ?? desde)[0]
    const cuerpo = `${escalaK(KU, sombra())}${evento(escalaK(KU, sprite({ anda: vuelta!.vivo ? vuelta!.restante : false, mira: Math.sign(rumbo) || k.chat })))}`
    principal = (suelta?.atras ?? '') + figura(k.reposo, ida?.vivo ? `<g class="kv1">${cuerpo}</g>` : cuerpo, vuelta!.vivo ? 'kv' : '') + (suelta?.frente ?? '')
  } else {
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${k.chat}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = !s.espera ? '' : k.chat < 0
      ? `<g transform="translate(-6 -6)"><path d="M0 0h7v3H5v1H4V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>`
      : `<g transform="translate(16 -6)"><path d="M0 0h7v3H3v1H2V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>`
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(k.reposo, `${escalaK(KU, sombra())}${evento(escalaK(KU, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }

  if (!enTarea(s) && k.quieto && !(devuelve && suelta?.tapa)) principal = k.quieto + principal

  const ayudantes = k.estaciones.map((est, i) => {
    const fuera: P = [k.salida, est[1]]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, est, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? paseo(`kas${i}`, est, fuera, s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    const hacia = Math.sign(est[0] - k.salida)
    if (p?.vivo) {
      reglas.push(p.css)
      return figura(sale ? fuera : est, `${escalaK(KUA, sombra())}${evento(escalaK(KUA, sprite({ anda: p.restante, mira: sale ? -hacia : hacia }) + (entra ? k.carga : '')), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const fase = `style="animation-delay:${enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)}"`
    const cuerpo = `<g class="khq" ${fase}><use href="#k1"/></g><g class="khm" ${fase}><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g class="kho" ${fase} transform="translate(1 0)"><use href="#ko"/></g><g class="khb" ${fase}>${k.carga}</g>`
    return `<g transform="translate(${est[0]} ${est[1]})">${escalaK(KUA, PILA_HOJAS)}<g class="kh" ${fase}>${escalaK(KUA, sombra())}<g class="khc" ${fase}>${evento(escalaK(KUA, cuerpo), true)}</g></g>${escalaK(KUA, HOJA_TENDIDA)}</g>`
  }).map((h, i) => [k.estaciones[i]![1], h] as const).sort((a, b) => a[0] - b[0]).map(([, h]) => h).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)

  return [principal, ayudantes]
}
const TABLA = 607
const ATRIL: P = [285, TABLA]
const FRASCO_K = 265
const PALETA_K = 360
const LIENZO_K = 330
const D_TAREA = 12
const TAREA = recorrido('kt', [[0, ...ATRIL, -1], [0.05, ...ATRIL, -1], [0.1, FRASCO_K, TABLA, -1], [0.15, FRASCO_K, TABLA, 1], [0.27, PALETA_K, TABLA, 1], [0.37, PALETA_K, TABLA, -1], [0.43, LIENZO_K, TABLA, -1], [0.66, LIENZO_K, TABLA, -1], [0.74, FRASCO_K, TABLA, -1], [0.86, FRASCO_K, TABLA, 1], [0.92, ...ATRIL, 1], [0.95, ...ATRIL, -1], [1, ...ATRIL, -1]], D_TAREA)
const GIRO_KF = [[0, -33], [15, -33], [20, -21], [27, -21], [30, -110], [34, -110], [37, -21], [43, -21], [46, -13], [49, -21], [52, -13], [55, -21], [58, -12], [61, -21], [74, -21], [77, -33], [100, -33]]
const PINCEL_KF = [[0, 0], [10, 0], [13, 1], [84, 1], [86, 0], [100, 0]]
const PUNTA_KF = [[0, 0], [29, 0], [31, 1], [78, 1], [82, 0], [100, 0]]
const PINCELADAS = ['M289 566q5-2.4 11-.6q-5 1.4-11 .6Z', 'M292 571q4-1.6 9 .4q-4 1-9-.4Z', 'M287 561q4-1.8 8-.2q-4 1.2-8 .2Z']
const TRAZO_KF = PINCELADAS.map((_, i) => [[0, 0], [46 + i * 6, 0], [48 + i * 6, 0.75], [95, 0], [100, 0]])
const opa = ([o]: number[]) => `opacity:${o}`
const pincel = (punta: string) => `<path d="M-.3 1h.6v-6h-.6z" fill="#6b4a2c"/><path d="M-.35-5h.7v-1.4h-.7z" fill="#b9b3a6"/><path d="M-.4-6.4h.8l-.4-2.6z" fill="#3a2c22"/><path ${punta} d="M-.4-6.4h.8l-.4-2.6z" fill="#5b6fc0"/>`
const enMano = ([x, y]: P, a: number, o: number) => `transform:translate(${+(x - 23.4).toFixed(1)}px,${y - 16}px) rotate(${+a.toFixed(1)}deg);opacity:${+o.toFixed(2)}`
const FRASCO_P: P = [FRASCO_K, TABLA]
const CLAWD_ATRIL: EscenaK = {
  reposo: ATRIL,
  chat: 1,
  dur: D_TAREA,
  tarea: TAREA,
  css:
    `.ktp{transform-origin:0 0;animation:ktp ${D_TAREA}s linear infinite}@keyframes ktp{${kfs(GIRO_KF, ([a]) => `transform:rotate(${a}deg)`)}}` +
    `.ktk{animation:ktk ${D_TAREA}s linear infinite}@keyframes ktk{${kfs(PINCEL_KF, opa)}}` +
    `.ktn{animation:ktn ${D_TAREA}s linear infinite}@keyframes ktn{${kfs(PUNTA_KF, opa)}}` +
    TRAZO_KF.map((kf, i) => `.ktr${i}{animation:ktr${i} ${D_TAREA}s linear infinite}@keyframes ktr${i}{${kfs(kf, opa)}}`).join(''),
  mano: `<g class="ktk" transform="translate(1.2 5)"><g class="ktp">${pincel('class="ktn"')}</g></g>`,
  suelto: `<g fill="#8f9ad6">${PINCELADAS.map((d, i) => `<path class="ktr${i}" d="${d}" opacity="0"/>`).join('')}</g>`,
  paso: f => (muestra(PINCEL_KF, f)[0]! > 0 ? FRASCO_P : null),
  suelta: (f, d1, t) => {
    const a = muestra(GIRO_KF, f)[0]!
    const o = muestra(PINCEL_KF, f)[0]!
    const trazos = PINCELADAS.map((d, i) => [d, muestra(TRAZO_KF[i]!, f)[0]!] as const).filter(([, v]) => v > 0)
    return {
      frente:
        `<g class="kvb"><g transform="scale(${KU})">${pincel(`opacity="${+muestra(PUNTA_KF, f)[0]!.toFixed(2)}"`)}</g></g>` +
        (trazos.length ? `<g class="kvs" fill="#8f9ad6">${trazos.map(([d, v]) => `<path d="${d}" opacity="${+v.toFixed(2)}"/>`).join('')}</g>` : ''),
      css:
        unaVez('kvb', t, [[0, enMano(TAREA.lugar(f), a, o)], [d1, enMano(FRASCO_P, a, o)], [d1 + 0.3, enMano(FRASCO_P, -33, o)], [d1 + 0.7, enMano(FRASCO_P, -33, 0)]]) +
        (trazos.length ? unaVez('kvs', t, [[0, 'opacity:1'], [1.5, 'opacity:0']]) : ''),
      fin: Math.max(d1 + 0.7, trazos.length ? 1.5 : 0),
    }
  },
  estaciones: [[338, 750], [414, 742], [446, 798]],
  salida: -60,
  carga: '<use href="#khj"/>',
  polvo: '#c9b9a0',
}
const DEFS_HOJA = '<g id="khj"><path d="M3-2.4h11v2.4H3z" fill="#d9d2dc"/><path d="M4.2-2h8.6v.8H4.2z" fill="#d98a9a"/><path d="M4.2-1.2h8.6v.8H4.2z" fill="#5a6cb8"/></g>'
// Ciclo del ayudante: orea su hoja recién pintada, la tiende en el pasto a secar, retrocede a su pila, toma la siguiente y vuelve.
const D_AYUDA = 6
const hojaEn = (x: number, y: number, e = 0.55) => `<use href="#khj" transform="translate(${x} ${y})skewX(-40)scale(1 ${e})translate(-8.5 0)"/>`
const PILA_HOJAS = hojaEn(-6, 9.57) + hojaEn(-6.6, 8.97) + hojaEn(-6.3, 8.37)
const HOJA_TENDIDA = hojaEn(9.4, 12.6, 0.7)
const FAENA = recorrido('kh', [[0, 0, 0, 1], [0.34, 0, 0, 1], [0.35, 0, 0, -1], [0.37, 0, 0, -1], [0.44, -6, 0, -1], [0.55, -6, 0, -1], [0.56, -6, 0, 1], [0.57, -6, 0, 1], [0.65, 0, 0, 1], [1, 0, 0, 1]], D_AYUDA)
const enAlto = (x: number, y: number, r: number, e: number, o = 1, k = 0) => `transform:translate(${x}px,${y}px) rotate(${r}deg) skewX(${k}deg) scale(1,${e});opacity:${o}`
const CSS_AYUDA =
  FAENA.css +
  `.khc{animation:khc ${D_AYUDA}s ease-in-out infinite}@keyframes khc{0%,24%{transform:none}28%,31%{transform:scale(1.06,.88)}34%,45%{transform:none}48%,50%{transform:scale(1.06,.88)}53%,100%{transform:none}}` +
  `.khb{transform-origin:8.5px 0;animation:khb ${D_AYUDA}s ease-in-out infinite}@keyframes khb{0%,8%{${enAlto(0, 0, 0, 1)}}11%{${enAlto(0, -1.5, -14, 1)}}14%{${enAlto(0, -1.5, 12, 1)}}17%{${enAlto(0, -1.5, -12, 1)}}20%{${enAlto(0, -1.5, 10, 1)}}23%{${enAlto(0, -0.5, 0, 1)}}26%{${enAlto(1.5, 5.5, 10, 0.8, 1, -15)}}30%,33.9%{${enAlto(0.9, 12.6, 0, 0.7, 1, -40)}}34%,45.9%{${enAlto(-12.2, 8.37, 0, 0.55, 0, -40)}}46%{${enAlto(-12.2, 8.37, 0, 0.55, 1, -40)}}49%{${enAlto(-9, 5, -8, 0.7, 1, -15)}}53%,100%{${enAlto(0, 0, 0, 1)}}}`

const CSS_EVENTO: Record<string, string> = {
  fugaz: '.gd{opacity:0;animation:gd 2.6s linear 1 both}@keyframes gd{0%{transform:translate(0,0) scale(0);opacity:0}8%{transform:translate(0,0) scale(1);opacity:1}28%{transform:translate(.5px,18px) scale(1)}48%{transform:translate(1.5px,66px) scale(1)}68%{transform:translate(2px,150px) scale(1)}78%{transform:translate(2px,206px) scale(1)}84%{transform:translate(2px,229px) scale(1);opacity:1}85%,100%{transform:translate(2px,229px) scale(1);opacity:0}}.gt{transform-origin:0 0;opacity:0;animation:gt 2.6s linear 1 both}@keyframes gt{0%,8%{transform:scaleY(0);opacity:.9}28%{transform:scaleY(.08)}48%{transform:scaleY(.29)}68%{transform:scaleY(.66)}78%{transform:scaleY(.91)}84%{transform:scaleY(1);opacity:.9}100%{transform:scaleY(1);opacity:0}}.gs{opacity:0;animation:gs 2.6s linear 1 both}@keyframes gs{0%,83%{transform:scale(.2);opacity:0}86%{opacity:.9}100%{transform:scale(1.8);opacity:0}}',
  cometa: '.rk{opacity:0;animation:rk 2s linear 1 both}@keyframes rk{0%{transform:translate(0,0);opacity:0;animation-timing-function:cubic-bezier(.2,.6,.4,1)}3%{opacity:1}38%{transform:translate(var(--dx),var(--dy));opacity:1}41%,100%{transform:translate(var(--dx),var(--dy));opacity:0}}.bu{opacity:0;animation:bu 2s linear 1 both}@keyframes bu{0%,38%{transform:scale(.1);opacity:0;animation-timing-function:cubic-bezier(.1,.7,.3,1)}41%{transform:scale(.45);opacity:1}72%{transform:translateY(7px) scale(.96);opacity:.85}100%{transform:translateY(22px) scale(1.06);opacity:0}}.fx{opacity:0;animation:fx 2.7s linear 1 both}@keyframes fx{0%,15%{opacity:0}22%{opacity:1}40%{opacity:.5}50%{opacity:1}70%{opacity:.7}100%{opacity:0}}',
  compacta: '.v1{animation:v1 3s step-end 1 both}@keyframes v1{0%{opacity:1}40%,100%{opacity:0}}.v2{opacity:0;animation:v2 3s step-end 1 both}@keyframes v2{0%{opacity:0}40%,100%{opacity:1}}.fq{transform-origin:386px 578px;animation:fq 3s 1 both}@keyframes fq{0%,3%{transform:scale(0);animation-timing-function:cubic-bezier(.5,0,.3,1)}36%,100%{transform:scale(1)}}.lv{transform-origin:296px 442px;animation:lv 3s 1 both}@keyframes lv{0%,40%{transform:translate(0,0) rotate(0);animation-timing-function:cubic-bezier(.5,0,.8,.5)}58%{transform:translate(-130px,-46px) rotate(-12deg);animation-timing-function:cubic-bezier(.25,.4,.6,1)}80%,100%{transform:translate(-500px,-20px) rotate(-34deg)}}.sx{animation:sx 3s linear 1 both}@keyframes sx{0%,40%{opacity:1}50%,100%{opacity:0}}.na{opacity:0;animation:na 3s linear 1 both}@keyframes na{0%,50%{opacity:0}74%,100%{opacity:1}}.nb{opacity:0;animation:nb 3s linear 1 both}@keyframes nb{0%,60%{opacity:0}92%,100%{opacity:1}}',
  envio: '.gx{animation:gx 3s cubic-bezier(.45,.05,.8,.7) 1 both}@keyframes gx{from{transform:translateX(1300px)}to{transform:translateX(1720px)}}.gy{animation:gy 3s cubic-bezier(.3,.3,.45,1) 1 both}@keyframes gy{from{transform:translateY(1110px)}to{transform:translateY(230px)}}.gz{animation:gy 3s cubic-bezier(.36,.3,.5,.96) 1 both}.gk{animation:gk 3s linear 1 both}@keyframes gk{from{transform:scale(2) rotate(-40deg)}to{transform:scale(1) rotate(-8deg)}}.ga{transform-origin:0 -4px;animation:ga .375s ease-in-out 8 alternate both}@keyframes ga{from{transform:scaleY(1)}to{transform:scaleY(-.62)}}',
}

export function acuarela(s: Estado, ahoraMs: number): string {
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
  const w1 = s.trabajando ? 1 : 0
  const w0 = s.trabajoAntes
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const reglas: string[] = []
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + CSS_COMPAS + CSS_EVENTO.cometa)
  const calma = sosiego(s, ahoraMs, reglas, [[0, 0.35]])

  const c = unidad(s.contexto, 3)
  const cA = unidad(hayC ? s.contextoAntes : s.contexto, 3)
  const n = unidad(s.limite, 0)
  const nA = unidad(hayL ? s.limiteAntes : s.limite, 0)

  const brillo = (v: number) => (1 - 0.94 * v ** 2.2).toFixed(4)
  const escala = (v: number) => (1 - 0.62 * v ** 1.8).toFixed(4)
  const estrellasOp = (v: number) => (0.12 + 0.88 * v).toFixed(4)
  const noche = (v: number) => (v ** 1.9).toFixed(4)
  const noche6 = (v: number) => (0.61 * v ** 1.9).toFixed(4)
  if (nA !== n) reglas.push(pasoL('xg', `transform:scaleY(${escala(nA)});opacity:${brillo(nA)}`), pasoL('xv', `opacity:${noche(nA)}`), pasoL('xj', `opacity:${noche6(nA)}`), pasoL('xe', `opacity:${estrellasOp(nA)}`), pasoL('xb', `opacity:${brillo(nA)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))

  const estrellas = ESTRELLAS.map(e => `<path class="es" d="${e.p}" stroke-width="${e.w}" style="${fase(e.D, 1, e.d, 2)}"/>`).join('')
  const resplandor = (cy: number, rx: number, ry: number, op = 1, oy = cy) =>
    `<g class="xg" style="transform-origin:${GX}px ${oy}px;transform:scaleY(${escala(n)})" opacity="${brillo(n)}"><ellipse cx="${GX}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#gw)" opacity="${op}"/><ellipse cx="${GX}" cy="${cy + 30}" rx="${rx * 0.4}" ry="${ry * 0.34}" fill="url(#gw)" opacity="${op}"/></g>`

  const vi = unionItems(VENTANAS.length - SIEMPRE, n, nA, n !== nA)
  if (vi.total > vi.desde) reglas.push(vi.sale ? pasoL('xwo', 'opacity:1') : pasoL('xwi', 'opacity:0'))
  const lucesDe = (f: (v: (typeof VENTANAS)[number], i: number) => string) => {
    const hs = VENTANAS.slice(0, SIEMPRE + vi.total).map(f)
    const cambian = hs.slice(SIEMPRE + vi.desde).join('')
    return hs.slice(0, SIEMPRE + vi.desde).join('') + (cambian && (vi.sale ? `<g class="xwo" opacity="0">${cambian}</g>` : `<g class="xwi">${cambian}</g>`))
  }
  const ventanas = lucesDe(([x, y]) => `<use href="#vg" x="${x}" y="${y}"/>`) + [0, 1].map(m => `<g class="sv" style="${fase([2.6, 3.4][m]!, K_BRILLO, m, 2)}" fill="#ffc07470">${lucesDe(([x, y, e], i) => (i % 2 === m ? `<use href="#ev${i % 3}" x="${f1(x + 0.4 * e)}" y="${f1(2 * AGUA - y + 1)}"/>` : ''))}${m ? '<use href="#ev1" x="1193.6" y="562"/>' : ''}</g>`).join('')

  const pi = unionItems(PINTURA.length, c, cA, c !== cA)
  if (pi.total > pi.desde) reglas.push(pi.sale ? pasoC('xpo', 'opacity:1') : pasoC('xpi', 'opacity:0'))
  const capa = (html: string) => `<g transform="translate(206 306)" filter="url(#acu)" stroke-linecap="round">${html}</g>`
  const compacta = ev === 'compacta'
  const viejas = Math.round(cA * PINTURA.length)
  const capaN = (i: number) => (compacta ? `<use href="#pk${i}"/>` : capa(PINTURA[i]!))
  const capas = PINTURA.slice(0, pi.total)
    .map((_, i) => (i < pi.desde ? capaN(i) : pi.sale ? `<g class="xpo" opacity="0">${capaN(i)}</g>` : `<g class="xpi">${capaN(i)}</g>`))
    .join('')

  const ret = (d = 0) => `animation-delay:${retraso(d)}`
  const gota =
    ev === 'fugaz'
      ? `<g transform="translate(270 372)"><path class="gt" style="${ret()}" d="M-.9 0Q0-1.4.9 0L1.5 226Q0 229-1.5 226Z" fill="#e6edf8" fill-opacity=".24"/><g class="gd" style="${ret()}"><path d="M0-4.6Q2.7 0 2.7 1.6A2.7 2.7 0 0 1-2.7 1.6Q-2.7 0 0-4.6Z" fill="#dce7f5" fill-opacity=".85"/><circle cx="-.9" cy=".8" r=".8" fill="#fff"/></g></g>`
      : ''
  const salpicon = ev === 'fugaz' ? `<g transform="translate(272 604)"><g class="gs" style="${ret()}"><ellipse rx="6" ry="1.5" fill="#d8e2f2" fill-opacity=".7"/><path d="M-5-1l-2-4M5-1l2-4M0-1.5v-5" stroke="#d8e2f2" stroke-width="1" stroke-linecap="round"/></g></g>` : ''

  const fuegos = (reflejo: boolean) =>
    FUEGOS.map(
      (f, i) =>
        `<g transform="translate(${PUNTA[0]} ${PUNTA[1]})"><g class="rk ${compas.en('rk', f.d)}" style="--dx:${f.dx}px;--dy:${f.dy}px"><g transform="rotate(${f.ang})"><path d="M-1.2 0L0 26L1.2 0Z" fill="${f.c}" fill-opacity=".6"/><circle r="2" fill="${f.c2}"/></g></g></g>` +
        `<g transform="translate(${f.b[0]} ${f.b[1]})"><g class="bu ${compas.en('bu', f.d)}"><circle r="${f.R * 0.5}" fill="url(#fg${reflejo ? 'r' : ''})" opacity=".35"/><use href="#fw${i}"/></g></g>`,
    ).join('')
  const cielo = ev === 'cometa' ? `<defs>${FUEGOS.map((f, i) => `<g id="fw${i}"><path d="${f.rayos}" fill="${f.c}"/><path d="${f.puntas}" fill="${f.c2}"/></g>`).join('')}</defs>` + fuegos(false) : ''
  const reflejoFuegos = ev === 'cometa' ? `<g clip-path="url(#ka)"><g transform="matrix(1 0 0 -1 0 ${2 * AGUA})" opacity=".45">${fuegos(true)}</g><ellipse class="fx ${compas.en('fx')}" cx="1300" cy="590" rx="220" ry="50" fill="url(#gx)"/></g>` : ''

  const rafaga = ev === 'rayo'
  const cls = (k: string, d = 0) => (rafaga ? ` class="${k} ${compas.en(k, d)}"` : '')
  const goteo = rafaga
    ? `<path class="fs ${compas.en('fs', 0.1)}" d="M271 566Q278 566 282 576Q286 590 290 604Q284 606 280 602Q277 586 273 574Z" fill="#9fb0d4" fill-opacity=".75"/><ellipse class="fp ${compas.en('fp', 0.1)}" cx="288" cy="607" rx="16" ry="3" fill="#8e9ec4" fill-opacity=".55"/>` +
      GOTEO.map(k => `<g transform="translate(${k.x} 614)"><g class="fd ${compas.en('fd', k.d)}"><path d="M0 0Q${k.e * 1.6} ${4 * k.e} ${k.e * 1.6} ${6 * k.e}A${k.e * 1.6} ${k.e * 1.6} 0 0 1-${k.e * 1.6} ${6 * k.e}Q-${k.e * 1.6} ${4 * k.e} 0 0Z" fill="#b6c4e2" fill-opacity=".85"/></g></g>`).join('')
    : ''

  const luzFarol = `<circle cx="245" cy="262" r="92" fill="url(#lh)"/><path d="M229 245H261V284H229Z" fill="#ffb95e" fill-opacity=".5"/><g class="ll" style="${fase(1.1, 1, 0, 2)}"><path d="M245 251Q250 259 249 264A4 4 0 0 1 241 264Q240 259 245 251Z" fill="#ffd98e"/><path d="M245 257Q247.6 262 247 265A2 2 0 0 1 243 265Q242.4 262 245 257Z" fill="#fff6d8"/></g>`
  const farol = `<g${cls('fl')}><path d="M229 245H261V284H229Z" fill="#8f97c4" fill-opacity=".2"/><path d="M241 270h8v13h-8Z" fill="#cfc4c4"/><path d="M245 270v-3" stroke="#2a2a30" stroke-width=".9"/><g class="xt" opacity="${w1}">${luzFarol}</g><path d="M237 250v31M239.4 250v14" stroke="#e6ecff" stroke-opacity=".3" stroke-width="1.2"/><g transform="scale(.25)">${tonos(FAROL_H, ['#1d1d34', '#3a3a58', '#686a90'])}</g></g>`
  const polilla = (k: string, j: string, Dx: number, Dy: number, d: number) =>
    `<g transform="translate(245 258)"><g class="${k}" style="${fase(Dx, 1, d, 2)}"><g class="${j}" style="${fase(Dy, 1, d * 1.7, 2)}"><g class="mw" style="${fase(0.22, 1, d, 2)}"><path d="M0 0L-5.5-3.5Q-6.5 1-1 1.6ZM0 0L5.5-3.5Q6.5 1 1 1.6Z" fill="#e2d9c6" fill-opacity=".9"/></g><ellipse rx=".9" ry="2.4" fill="#8b8270"/></g></g></g>`
  const polillas = s.trabajando || hayTrabajo ? `<g class="xt" opacity="${w1}">${polilla('mxa', 'mya', 3.4, 2.3, 0.4)}${polilla('mxb', 'myb', 2.7, 3.9, 1.9)}</g>` : ''

  const tablero = TABLERO
  const grano = `<rect x="206" y="306" width="180" height="272" filter="url(#gra)" opacity=".5"/><g class="xt" opacity="${w1}"><rect x="206" y="306" width="180" height="272" fill="url(#lz)" opacity=".6"/></g>`
  const pintado = compacta ? `<g class="na" style="${ret()}">${PINTURA_CIELO_HTML}</g><g class="nb" style="${ret()}">${capas}</g>` : PINTURA_CIELO_HTML + capas
  const hoja = `<g${cls('fh')}>${LAMINA}${pintado}${grano}${gota}</g>`
  const fq = (d: string) => `<g class="fq" style="${ret()}">${d}</g>`
  const sombraRizo = fq(`<path d="${RIZO}" transform="translate(-4 -5)" fill="#0a0a16" fill-opacity=".5" filter="url(#fb4)"/>`)
  const rizo = fq(`<path d="${RIZO}" fill="url(#qr)"/>`)
  const sombraHueco = `<path class="fq" style="${ret()}" d="M386 578H274L386 484Z" fill="url(#qs)"/>`
  const arranque = compacta
    ? `<defs>${PINTURA.slice(0, Math.max(viejas, pi.total)).map((h, i) => `<g id="pk${i}">${capa(h)}</g>`).join('')}<g id="pv">${LAMINA}${PINTURA_CIELO_HTML}${PINTURA.slice(0, viejas).map((_, i) => `<use href="#pk${i}"/>`).join('')}</g><clipPath id="kq"><path d="M200 300H392V479L266.8 584H200Z"/></clipPath></defs>` +
      `<g class="sx" style="${ret()}">${sombraHueco}</g>` +
      `<g class="v1" style="${ret()}"><use href="#pv"/><path class="fq" style="${ret()}" d="M386 578H274L386 484Z" fill="url(#qp)"/>${grano}${sombraHueco}${sombraRizo}${rizo}</g>` +
      `<g class="v2" style="${ret()}"><g class="lv" style="${ret()}"><g clip-path="url(#kq)"><use href="#pv"/>${grano}${sombraRizo}</g>${rizo}</g></g>`
    : ''
  // Tests: el farol del muelle se tiñe de verde o destella en rojo, como una luz de puerto.
  const colorPuerto = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (colorPuerto)
    reglas.push(
      ev === 'aprueba'
        ? '.tz{opacity:0;animation:tz 2.4s ease-in-out 1 both}@keyframes tz{0%{opacity:0}28%,52%{opacity:1}100%{opacity:0}}'
        : '.tz{opacity:0;animation:tz 2.4s ease-in-out 1 both}@keyframes tz{0%{opacity:0}8%,18%{opacity:1}28%{opacity:.08}38%,50%{opacity:1}74%,100%{opacity:0}}',
    )
  const puerto = colorPuerto
    ? `<defs><radialGradient id="tzg"><stop offset="0" stop-color="${colorPuerto}" stop-opacity=".7"/><stop offset=".3" stop-color="${colorPuerto}" stop-opacity=".2"/><stop offset="1" stop-color="${colorPuerto}" stop-opacity="0"/></radialGradient></defs><g class="tz" style="${ret()}"><circle cx="1193.7" cy="509.2" r="34" fill="url(#tzg)"/><ellipse cx="1193.7" cy="574" rx="10" ry="30" fill="url(#tzg)"/><g fill="${colorPuerto}"><use href="#ev1" x="1193.6" y="562"/><path d="M1191.4 505.6h4.4v7h-4.4Z"/></g></g>`
    : ''
  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(245 264)', 150, `<path d="M-11.4-17h22.8v36h-22.8Z" fill="${AMBAR}" fill-opacity=".45"/><path d="M0-9Q4-3 3 1A3 3 0 0 1-3 1Q-4-3 0-9Z" fill="#fff0cc"/>`)
  const ala = `<g class="ga" style="${ret()}">${ALA}</g>`
  const garza = (y: string) => `<g class="${y}" style="${ret()}"><g class="gk" style="${ret()}">${GARZA(ala)}</g></g>`
  const garzas = ev === 'envio' ? `<g transform="translate(86 96)"><g class="gx" style="${ret()}">${garza('gz')}</g></g><g class="gx" style="${ret()}">${garza('gy')}</g>` : ''
  const pinzas = [236, 356].map(x => `<path d="M${x - 10} 300H${x + 10}L${x + 7.5} 314.6Q${x} 316.4 ${x - 7.5} 314.6Z" fill="#23233e"/><path d="M${x - 10} 300H${x + 10}L${x + 9.4} 303.4H${x - 9.4}Z" fill="#6f7197"/><path d="M${x - 5} 301L${x - 3.4} 290.6Q${x} 287.6 ${x + 3.4} 290.6L${x + 5} 301" fill="none" stroke="#a3a6c8" stroke-width="1.3"/>`).join('')
  const paleta = `<path d="M299 612.4L306 600.8H388L394 612.4Z" fill="#8b87a8"/><path d="M299 612.4H394V615.6H299Z" fill="#55527a"/><path d="M303.4 611L309 602.2H385.4L390 611Z" fill="#c3bfd4"/>${[[318, '#3f58b4'], [338, '#b8664a'], [358, '#d6ae58'], [377, '#a83c5c']].map(([x, c]) => `<ellipse cx="${x}" cy="606.6" rx="8" ry="2.9" fill="#77739a"/><ellipse cx="${x}" cy="607" rx="7.2" ry="2.3" fill="${c}"/><path d="M${+x! - 4} 606.2q3-1.2 6-.6" stroke="#fff" stroke-opacity=".5" stroke-width=".8" fill="none"/>`).join('')}`
  const pinceles = `<path d="M223.6 598L204.6 511.6L207.8 510.8L227.4 597Z" fill="#8a3440"/><path d="M204.6 511.6L202.2 501.6L205.6 500.8L207.8 510.8Z" fill="#c9b48c"/><path d="M202.2 501.6Q199.6 494 201.4 487.4Q205.6 493 205.6 500.8Z" fill="#2c1f2c"/><path d="M228.4 598L248.4 523L251.6 523.8L232 598.6Z" fill="#2a2b4c"/><path d="M248.4 523L250.8 513.6L254.2 514.4L251.6 523.8Z" fill="#c9b48c"/><path d="M250.8 513.6Q251.6 504 257 499Q257.6 508 254.2 514.4Z" fill="#7d5138"/><path d="M225.6 598L219.8 532L222.6 531.8L228.6 598Z" fill="#a5794e"/><path d="M219.8 532L219 522.6L222 522.4L222.6 531.8Z" fill="#4b4763"/><path d="M220.1 531.9L219.3 522.6H220.1L221 531.9Z" fill="#a9a4c0"/><path d="M219 522.6Q217.6 517 218.6 511.6L222.2 511.3Q223 517 222 522.4Z" fill="#3a2430"/><path d="M218.2 515.4L218.6 511.6L222.2 511.3L222.6 514.8Q220.6 517.4 218.2 515.4Z" fill="#2f479f"/>`
  const frasco = `<path d="M206 612Q226 616 250 611Q262 609 268 607Q250 606 240 606Z" fill="#120c1c" fill-opacity=".5"/><g${cls('fr')}>${pinceles}<g clip-path="url(#kf)"><g${cls('fa')}><rect x="192" y="573" width="70" height="50" fill="#5b6cae" fill-opacity=".55"/><path d="M200 596Q214 588 226 597T256 594V620H200Z" fill="#7c5a9c" fill-opacity=".4"/><ellipse cx="226" cy="573" rx="18" ry="3.2" fill="#a3b0e0" fill-opacity=".7"/></g></g><path d="M208 560C207 567 207 590 207 601Q207 611.6 226 611.6Q245 611.6 245 601C245 590 245 567 244 560Z" fill="url(#vd)"/><path d="M208 603Q210 609 226 609.4Q242 609 244 603Q242 611.6 226 611.6Q210 611.6 208 603Z" fill="#dfe6ff" fill-opacity=".4"/><ellipse cx="226" cy="560" rx="18.4" ry="3.7" fill="none" stroke="#dfe6ff" stroke-opacity=".6" stroke-width="1.3"/><path d="M211 567Q210 586 211 602" stroke="#eef2ff" stroke-opacity=".6" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M240.6 566Q241.6 580 240.8 592" stroke="#eef2ff" stroke-opacity=".28" stroke-width="1.4" fill="none"/></g>`

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="202" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="202" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const ancho = (v: number | null) => (unidad(v, 0) * 1).toFixed(4)
  const muestraC = (y: number, k: string, v: number | null, color: string, borde: string) =>
    `<path d="M34 ${y}H202V${y + 8}H34Z" fill="#8f8aa6" fill-opacity=".3"/><g transform="translate(34 ${y})"><g class="${k}" transform="scale(${ancho(v)} 1)"><path d="M0 .6Q40-.8 84 .3T168-.2L167 4L168.4 8.3Q120 7.4 84 8.4T0 7.8Z" fill="${color}"/><path d="M165 0L168-.2L167 4L168.4 8.3L165.6 8Z" fill="${borde}"/></g></g>`
  if (hayC) reglas.push(pasoC('xmc', `transform:scaleX(${ancho(s.contextoAntes)})`))
  if (hayL) reglas.push(pasoL('xml', `transform:scaleX(${ancho(s.limiteAntes)})`))
  const indicador = `<g class="ind"><ellipse cx="122" cy="196" rx="150" ry="16" fill="#070616" fill-opacity=".6"/>${CAJA}<path d="M25-4.6H211L212.6 77.6H23.6Z" fill="#17101c" fill-opacity=".5"/><path d="M24-6H210L211.4 76H22.8Z" fill="url(#pa)"/>
<text x="34" y="13.6" class="et">${etq.contexto}</text>${valor(15, s.contexto, s.contextoTxt, 0, fundeC)}${muestraC(20.5, 'xmc', s.contexto, '#3f58b4cc', '#28397f')}<text x="34" y="54.6" class="et">${etq.limite}</text>${valor(56, s.limite, s.limiteTxt, 1, fundeL)}${muestraC(61.5, 'xml', s.limite, '#c8604acc', '#8f3a38')}<g fill="#1a2138"><use href="#h0" x="8" y="198"/><use href="#h1" x="226" y="196"/></g></g>`

  const [clawd, ayudantes] = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, CLAWD_ATRIL, compas) : ['', '']
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const cFy = cls('fy')
  const viento = (cual: 'html' | 'luz') => FRANJAS.map((f, i) => (f[cual] ? `<g class="mv" style="transform-origin:0 ${f.y}px;${fase(8, 2, 6 - i * 0.55, 2)}">${f[cual]}</g>` : '')).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') + (s.ayudantes || s.ayudantesAntes ? DEFS_HOJA : '') : ''}
<linearGradient id="ci" x1="0" y1="0" x2="0" y2="540" gradientUnits="userSpaceOnUse"><stop stop-color="#0b1036"/><stop offset=".35" stop-color="#1b2463"/><stop offset=".6" stop-color="#3b3c86"/><stop offset=".78" stop-color="#6d5494"/><stop offset=".92" stop-color="#b8778f"/><stop offset="1" stop-color="#eba487"/></linearGradient>
<linearGradient id="cu" x1="0" y1="300" x2="0" y2="535" gradientUnits="userSpaceOnUse"><stop stop-color="#3d3f7c"/><stop offset="1" stop-color="#54508a"/></linearGradient>
<linearGradient id="ni" x1="0" y1="300" x2="0" y2="470" gradientUnits="userSpaceOnUse"><stop stop-color="#a9a3d6"/><stop offset="1" stop-color="#6f6ca8" stop-opacity=".3"/></linearGradient>
<linearGradient id="al" x1="0" y1="300" x2="0" y2="500" gradientUnits="userSpaceOnUse"><stop stop-color="#ffb09a" stop-opacity=".85"/><stop offset=".5" stop-color="#e08f97" stop-opacity=".42"/><stop offset="1" stop-color="#b9789a" stop-opacity=".1"/></linearGradient>
<linearGradient id="lo" x1="0" y1="440" x2="0" y2="535" gradientUnits="userSpaceOnUse"><stop stop-color="#262a5a"/><stop offset="1" stop-color="#34356a"/></linearGradient>
<radialGradient id="gw"><stop stop-color="#ffdcaa"/><stop offset=".25" stop-color="#f8ae88" stop-opacity=".6"/><stop offset=".6" stop-color="#c47a90" stop-opacity=".2"/><stop offset="1" stop-color="#c27890" stop-opacity="0"/></radialGradient>
<radialGradient id="gg" cx=".5" cy=".08" r="1" gradientTransform="matrix(.5 0 0 1 .25 0)"><stop stop-color="#ffdcaa"/><stop offset=".2" stop-color="#f8ae88" stop-opacity=".62"/><stop offset=".55" stop-color="#c47a90" stop-opacity=".22"/><stop offset=".92" stop-color="#c27890" stop-opacity="0"/></radialGradient>
<radialGradient id="br"><stop stop-color="#a896c6" stop-opacity=".34"/><stop offset="1" stop-color="#a896c6" stop-opacity="0"/></radialGradient>
<linearGradient id="nv" x1="0" y1="0" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop stop-color="#02040f" stop-opacity=".85"/><stop offset=".5" stop-color="#070a26" stop-opacity=".62"/><stop offset="1" stop-color="#04061a" stop-opacity=".6"/></linearGradient>
<linearGradient id="la" x1="0" y1="${AGUA}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop stop-color="#a1728f"/><stop offset=".1" stop-color="#6c5690"/><stop offset=".34" stop-color="#3d3c7c"/><stop offset="1" stop-color="#171b48"/></linearGradient>
<linearGradient id="ve" x1="0" y1="${AGUA}" x2="0" y2="800" gradientUnits="userSpaceOnUse"><stop stop-color="#5a4d88" stop-opacity=".1"/><stop offset="1" stop-color="#2e2f6c" stop-opacity=".9"/></linearGradient>
<linearGradient id="sl" x1="0" y1="690" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop stop-color="#223a4c"/><stop offset="1" stop-color="#132033"/></linearGradient>
<g id="vg"><circle r="8" cx=".4" cy=".6" fill="url(#vh)"/><path d="M-1.6-2.4h4v6h-4z" fill="#ffcf7c"/></g><radialGradient id="vh"><stop stop-color="#ffb35a" stop-opacity=".6"/><stop offset="1" stop-color="#ffb35a" stop-opacity="0"/></radialGradient>
${[0, 1, 2].map(i => `<path id="ev${i}" d="${Array.from({ length: 5 }, (_, k) => onda(1.6 * Math.sin(i * 1.7 + k * 2.3), k * 5 + 1.4 * Math.sin(i + k * 1.9), (1.6 + 0.9 * k) * (1 + 0.4 * Math.sin(i * 3 + k * 2)), 1.4)).join('')}"/>`).join('')}
<radialGradient id="fg"><stop stop-color="#fff2d8" stop-opacity=".5"/><stop offset="1" stop-color="#ffd6b0" stop-opacity="0"/></radialGradient>
<radialGradient id="fgr"><stop stop-color="#fff2d8" stop-opacity=".35"/><stop offset="1" stop-color="#ffd6b0" stop-opacity="0"/></radialGradient>
${ev === 'cometa' ? '<radialGradient id="gx"><stop stop-color="#ffd2b0" stop-opacity=".22"/><stop offset="1" stop-color="#ffd2b0" stop-opacity="0"/></radialGradient>' : ''}${compacta ? `<linearGradient id="qr" x1="337" y1="528" x2="306" y2="482" gradientUnits="userSpaceOnUse"><stop stop-color="#efeaf4"/><stop offset=".3" stop-color="#c6c1d6"/><stop offset="1" stop-color="#8b87a8"/></linearGradient><linearGradient id="qp" x1="206" y1="306" x2="386" y2="578" gradientUnits="userSpaceOnUse"><stop stop-color="#cdc8da"/><stop offset="1" stop-color="#a8a5c0"/></linearGradient><linearGradient id="qs" x1="386" y1="578" x2="340" y2="523" gradientUnits="userSpaceOnUse"><stop stop-color="#0c0b18" stop-opacity="0"/><stop offset=".6" stop-color="#0c0b18" stop-opacity=".1"/><stop offset="1" stop-color="#0c0b18" stop-opacity=".34"/></linearGradient>` : ''}
<radialGradient id="lh"><stop stop-color="#ffd08a" stop-opacity=".62"/><stop offset=".3" stop-color="#ffb866" stop-opacity=".22"/><stop offset="1" stop-color="#ffb866" stop-opacity="0"/></radialGradient>
<radialGradient id="lz" cx="245" cy="290" r="240" gradientUnits="userSpaceOnUse"><stop stop-color="#ffcf8a" stop-opacity=".46"/><stop offset=".4" stop-color="#ffb870" stop-opacity=".15"/><stop offset="1" stop-color="#ffb870" stop-opacity="0"/></radialGradient>
<radialGradient id="lp" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(560 0 0 210 ${PIE.join(' ')})"><stop stop-color="#ffb867" stop-opacity=".62"/><stop offset=".25" stop-color="#f6a55c" stop-opacity=".4"/><stop offset=".55" stop-color="#d98a58" stop-opacity=".15"/><stop offset="1" stop-color="#c47a58" stop-opacity="0"/></radialGradient>
<radialGradient id="lq" href="#lp" gradientTransform="matrix(1120 0 0 420 ${2 * PIE[0]} ${2 * PIE[1]})"/>
<radialGradient id="ls" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(480 0 0 200 ${PIE.join(' ')})"><stop stop-color="#0a1222" stop-opacity=".75"/><stop offset=".4" stop-color="#0a1222" stop-opacity=".45"/><stop offset="1" stop-color="#0a1222" stop-opacity="0"/></radialGradient>
<radialGradient id="lzz" href="#lz" cx="490" cy="580" r="480"/>
<linearGradient id="pz" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#27469a" stop-opacity=".85"/><stop offset=".5" stop-color="#3a55ac" stop-opacity=".5"/><stop offset="1" stop-color="#5a62b8" stop-opacity="0"/></linearGradient>
<linearGradient id="pa" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#cdc8da"/><stop offset="1" stop-color="#a8a5c0"/></linearGradient>
<linearGradient id="pc" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4668bd" stop-opacity=".85"/><stop offset=".4" stop-color="#8f8dd4" stop-opacity=".8"/><stop offset=".7" stop-color="#e79aae" stop-opacity=".85"/><stop offset=".9" stop-color="#ffbe92" stop-opacity=".9"/><stop offset="1" stop-color="#ffd9a4" stop-opacity=".8"/></linearGradient>
<linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e59cae" stop-opacity=".85"/><stop offset=".3" stop-color="#7f86cc" stop-opacity=".9"/><stop offset="1" stop-color="#35519c"/></linearGradient>
<linearGradient id="pf" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7d9650"/><stop offset="1" stop-color="#2f5a48"/></linearGradient>
<linearGradient id="vd" x1="207" y1="0" x2="245" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#dfe6ff" stop-opacity=".5"/><stop offset=".2" stop-color="#cdd8ec" stop-opacity=".06"/><stop offset=".8" stop-color="#cdd8ec" stop-opacity=".08"/><stop offset="1" stop-color="#dfe6ff" stop-opacity=".42"/></linearGradient>
<linearGradient id="eg"><stop stop-color="#2c1a26"/><stop offset=".35" stop-color="#7d4c40"/><stop offset="1" stop-color="#2a1726"/></linearGradient>
<g id="es"><path d="M-.7-19h1.4L.9-36h-1.8Z" fill="#2d2844"/><use href="#ec" fill="url(#eg)"/></g>
<clipPath id="ka"><path d="M0 ${AGUA}H1600V1000H0Z"/></clipPath><clipPath id="kf"><path d="M209 560C208 567 208 590 208 601Q208 610.4 226 610.4Q244 610.4 244 601C244 590 244 567 243 560Z"/></clipPath>
${ATRIL_SIL}${JUNCOS_DEFS}${PATAS_DEFS}${MATAS_DEFS}${FLOR_DEFS}${DEFS_PIEDRAS}<path id="su" d="${PRADO.masa}"/><path id="cl" d="${CUMBRES.luz}" fill="url(#al)"/>
<filter id="acu" x="-.04" y="-.04" width="1.08" height="1.08" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur stdDeviation="1.7"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -.62 1.24" result="b"/><feColorMatrix in="n" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 1.5 0 .18" result="m"/><feComposite in="d" in2="b" operator="in"/><feComposite in2="m" operator="in"/></filter>
<filter id="fre" x="-.02" y="-.2" width="1.04" height="1.4"><feGaussianBlur stdDeviation="1 2.4"/></filter>
<filter id="fnu" x="-.05" y="-.5" width="1.1" height="2"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="fb9" x="-.1" y="-.2" width="1.2" height="1.4"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="fb4" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="gra" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .18  0 0 0 0 .34  1.7 0 0 0 -.78"/></filter>
</defs><style>
.es{fill:none;stroke:#fff;stroke-linecap:round;animation-name:es;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes es{from{opacity:.2}to{opacity:1}}
.sh{animation-name:sh;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sh{from{opacity:.12}to{opacity:1}}
.sv{animation-name:sv;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sv{from{opacity:.62}to{opacity:1}}
.ll{transform-origin:245px 265px;animation-name:ll;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ll{from{transform:scale(1,1)}to{transform:scale(.9,.84)}}
.mxa,.mxb,.mya,.myb,.mw{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}
.mxa{animation-name:mxa}@keyframes mxa{from{transform:translateX(-36px)}to{transform:translateX(34px)}}
.mxb{animation-name:mxb}@keyframes mxb{from{transform:translateX(30px)}to{transform:translateX(-26px)}}
.mya{animation-name:mya}@keyframes mya{from{transform:translateY(-30px)}to{transform:translateY(22px)}}
.myb{animation-name:myb}@keyframes myb{from{transform:translateY(20px)}to{transform:translateY(-34px)}}
.mw{animation-name:mw}@keyframes mw{from{transform:scaleX(1)}to{transform:scaleX(.25)}}

.jn,.mv,.nd,.nr,.rz{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.jn{animation-name:jn}@keyframes jn{from{transform:skewX(-1.5deg)}to{transform:skewX(1.2deg)}}.mv{animation-name:mv}@keyframes mv{from{transform:skewX(-3deg)}to{transform:skewX(3.4deg)}}.nd{animation-name:nd}@keyframes nd{from{transform:translateX(-24px)}to{transform:translateX(24px)}}.nr{animation-name:nr}@keyframes nr{from{transform:translateX(40px)}to{transform:translateX(-40px)}}.rz{animation-name:rz}@keyframes rz{from{transform:translateX(-16px)}to{transform:translateX(16px)}}
.et{font-family:'Segoe UI',system-ui,sans-serif;font-size:11.5px;font-weight:600;letter-spacing:1.5px;fill:#3c3760}.va{font-family:'Segoe UI',system-ui,sans-serif;font-size:21px;font-weight:700;fill:#241f45;text-anchor:end}
${compas.css((ev === 'rayo' ? CSS_COMPAS : (CSS_EVENTO[ev ?? ''] ?? '')) + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#ci)"/>${resplandor(480, 760, 290, 0.9, 500)}
<g class="nd" style="${fase(150, 1, 0, 2)}"><g filter="url(#fnu)">${NUBES_HTML}</g></g>
<g id="lj">${SIERRA}</g><use class="xb" opacity="${brillo(n)}" href="#cl"/><g id="lk">${CERROS}</g><g class="nr" style="${fase(110, 1, 30, 2)}"><ellipse cx="760" cy="532" rx="900" ry="34" fill="url(#br)"/></g><g id="pb">${BOSQUE}${PUEBLO_HTML}</g>
<rect y="${AGUA}" width="1600" height="465" fill="url(#la)"/><g clip-path="url(#ka)"><g filter="url(#fre)"><g transform="matrix(1 0 0 -.86 0 ${1.86 * AGUA})" opacity=".62"><use href="#lj"/><use href="#cl" opacity=".5"/><use href="#lk"/></g><use href="#pb" transform="matrix(1 0 0 -1 0 ${2 * AGUA})" opacity=".8"/></g></g><rect y="${AGUA}" width="1600" height="465" fill="url(#ve)"/><g class="xg" style="transform-origin:${GX}px ${AGUA}px;transform:scaleY(${escala(n)})" opacity="${brillo(n)}"><path d="M${GX - 380} ${AGUA}H${GX + 380}A380 260 0 0 1 ${GX - 380} ${AGUA}Z" fill="url(#gg)" opacity=".85"/></g>
${RIZOS.map((b, i) => `<g class="rz" style="${fase(26 + 9 * i, K_BRILLO, i * 7, 2)}"><path d="${b.d}" fill="${b.c}" opacity="${b.o}"/></g>`).join('')}${calma(0, BRILLOS.map((b, i) => `<g${i < 2 ? ` class="xb" opacity="${brillo(n)}"` : ''}><path class="sh" style="${fase(b.D, K_BRILLO, b.D * 0.37, 2)}" d="${b.d}" fill="${b.c}" fill-opacity="${b.o}"/></g>`).join(''))}
<path d="M0 ${AGUA - 0.6}H1600V${AGUA + 1}H0Z" fill="#c79aa8" fill-opacity=".22"/>${MUELLE}
<use href="#su" fill="url(#sl)"/>${tonos([PRADO.sombra, PRADO.luz, PRADO.brillo], ['#0f1a2c', '#26404f', '#335361'])}${PIEDRAS}${viento('html')}

<rect class="xv" width="1600" height="1000" fill="url(#nv)" opacity="${noche(n)}"/>
<g class="xe" opacity="${estrellasOp(n)}">${estrellas}</g>${ventanas}${garzas}<g${cFy}>${JUNCOS_HTML.map((h, i) => `<g class="jn" style="transform-origin:0 1050px;${fase(9 - i, 2, 2 - i * 0.6, 2)}">${h}<g class="xj" opacity="${noche6(n)}" >${JUNCOS_NOCHE[i]}</g></g>`).join('')}</g><use href="#vg" x="1193.4" y="508.6"/>${puerto}${cielo}${reflejoFuegos}
<g class="xt" opacity="${w1}"><use href="#su" fill="url(#lp)"/><path d="${PRADO.caballete}" fill="url(#ls)" filter="url(#fb9)"/>${viento('luz')}</g>
${ayudantes}${PATAS}${MATAS_PIES}<g class="xj" opacity="${noche6(n)}" fill="#050720">${PATAS_SIL}${MATAS_PIES_SIL}</g><g class="xt" opacity="${w1}"><g fill="url(#lq)">${PATAS_SIL}</g>${MATAS_LUZ_PIES}</g>
${MASTIL}${tablero}${MESA_SOMBRA}${MESA}<use class="xj" href="#sc" fill="#050720" opacity="${noche6(n)}"/><use class="xt" href="#sc" fill="url(#lzz)" opacity="${w1}"/>${hoja}${arranque}${pinzas}${paleta}${frasco}${clawd}${goteo}${salpicon}<g transform="translate(0 -10)">${farol}${llamada}${polillas}</g>
${indicador}

</svg>`
}
