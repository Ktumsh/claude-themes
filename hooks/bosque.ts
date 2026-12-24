import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'
import { AMBAR, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'
import * as RELIEVE from './bosque-relieve.ts'

const { r } = azar(101)
const u = (a: number, b: number) => a + r() * (b - a)
const q = (v: number) => Math.round(v)
const q1 = (v: number) => +v.toFixed(1)
const clamp = (v: number) => Math.min(1, Math.max(0, v))

type P = [number, number]
const med = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const nn = (v: number[]) => v.map((n, i) => (i && n >= 0 ? ' ' : '') + n).join('')
const ent2 = (a: P): P => [q(a[0]), q(a[1])]
const lisa = (p: P[]) => {
  const m = p.map((a, i) => ent2(med(a, p[(i + 1) % p.length]!)))
  let c = m[m.length - 1]!
  const v = p.flatMap((a, i) => { const k = ent2(a), e = m[i]!, d = [k[0] - c[0], k[1] - c[1], e[0] - c[0], e[1] - c[1]]; c = e; return d })
  return `M${nn(m[m.length - 1]!)}q${nn(v)}Z`
}

const LUNA = { x: 345, y: 262 }
const { r: r3 } = azar(303)
const w3 = (a: number, b: number) => a + r3() * (b - a)
const LR = 42
const DISCO = discoLunar(LR, '#66735f')
type Pieza = Record<string, string>
const { FRONDOSO, FRONDOSO_ALTO, CONIFERA, CONIFERA_ALTA, TRONCO, TRONCO_MEDIO, RAMA, RAMAJE, HELECHO, HELECHO_BAJO, PENASCO, PIEDRA, LETRERO, SUELO } = RELIEVE
const f2 = (n: number) => `${+n.toFixed(2)}`.replace(/^(-?)0\./, '$1.')
// Con escala negativa la pieza se refleja y su luz pasa a venir desde la derecha.
const pon = (id: string, x: number, y: number, k = 1) => `<use href="#${id}" transform="translate(${x} ${y})${k === 1 ? '' : ` scale(${f2(k)}${k < 0 ? ` ${f2(-k)}` : ''})`}"/>`

const FRENTE = 'M-20 1010V934Q60 914 170 920T380 948T620 972T900 978T1130 962T1330 932T1500 916T1620 922V1010Z'

const tonos = (o: Pieza) => `<path d="${o.medio}" fill="currentColor"/><path d="${o.claro}" class="cl"/>`
const roca = (o: Pieza, cara = '#26322c') => `<path d="${o.masa}" fill="${cara}"/><path d="${o.oscuro}" fill="#121a16"/><path d="${o.claro}" fill="#53675d"/><path d="${o.musgo}" fill="#294827"/><path d="${o.mluz}" fill="#47703e"/>`
const cada = (l: Record<string, Pieza>, f: (k: string, o: Pieza) => string) => Object.entries(l).map(([k, o]) => f(k, o)).join('')
const DEFS_ARTE =
  cada({ F2: FRONDOSO, F3: FRONDOSO_ALTO, C1: CONIFERA, C2: CONIFERA_ALTA }, (k, o) => `<path id="${k}a" d="${o.masa}"/><g id="${k}"><use href="#${k}a"/>${tonos(o)}</g>`) +
  cada({ R1: RAMAJE, H1: HELECHO, H2: HELECHO_BAJO }, (k, o) => `<g id="${k}"><path d="${o.masa}"/>${tonos(o)}</g>`) +
  cada({ GD: TRONCO, GM: TRONCO_MEDIO, RM: RAMA }, (k, o) => `<g id="${k}"><path d="${o.masa}"/><path d="${o.musgo}" class="gm"/><path d="${o.claro}" class="gc"/><path d="${o.oscuro}" class="go"/></g>`) +
  `<g id="P1">${roca(PENASCO)}<ellipse cy="3" rx="72" ry="10" fill="url(#cs)"/></g><g id="P2">${roca(PIEDRA)}<ellipse cy="3" rx="40" ry="7" fill="url(#cs)"/></g>`

// [modelo, x, base, escala]
type Puesto = [string, number, number, number]
const hilera = (l: Puesto[], sufijo = '') => l.map(([m, x, y, k]) => pon(m + sufijo, x, y, k)).join('')
const LEJOS = hilera([['C1', 20, 657, -0.71], ['C2', 88, 658, -0.75], ['F3', 150, 662, -0.63], ['C1', 205, 663, -0.57], ['C2', 262, 659, -0.59], ['C1', 318, 661, -0.48], ['F2', 386, 663, 0.57], ['C1', 452, 656, 0.66], ['C2', 505, 658, 0.75], ['F3', 580, 661, 0.68], ['C1', 660, 659, 0.8], ['C2', 716, 656, 0.66], ['F2', 800, 657, 0.71], ['C1', 880, 657, 0.71], ['C2', 940, 655, 0.82], ['F3', 1015, 657, 0.71], ['C1', 1090, 660, 0.64], ['C2', 1140, 658, 0.75], ['C1', 1212, 660, 0.84], ['F2', 1290, 661, 0.68], ['C2', 1352, 659, 0.8], ['C1', 1420, 662, 0.73], ['F3', 1500, 658, 0.75], ['C1', 1580, 655, 0.82]], 'a')
const FONDO = hilera([['F3', -10, 772, -0.98], ['C1', 128, 772, -0.96], ['C2', 412, 772, 0.84], ['F2', 560, 772, 0.98], ['C1', 672, 772, 1.1], ['F3', 880, 772, -0.94], ['C2', 1010, 772, 1.12], ['C1', 1236, 772, 1.05], ['C2', 1322, 772, 0.94], ['F3', 1590, 772, 1.05]])
const MEDIO = hilera([['F2', 500, 772, 1.02], ['F3', 760, 778, 1.1], ['C1', 985, 772, .96]])
// Los de los costados se mecen: [puesto, giro].
const MECIDOS: [Puesto, number][] = [[['C1', 165, 752, -1.04], .3], [['F2', 1150, 762, -1.12], .45], [['C2', 1462, 756, 1.1], .4]]
const DOSEL_I = pon('R1', 160, 122, .6) + pon('R1', -40, 0, 1) + pon('R1', 230, -60, .7) + pon('R1', 640, -110, .8)
const DOSEL_D = pon('R1', 1400, 178, -.62) + pon('R1', 1340, 128, -.5) + pon('R1', 1650, 10, -1.1) + pon('R1', 1500, -40, -.9)

const HELECHOS = hilera([['H1', 30, 800, .9], ['H2', 316, 806, -.8], ['H1', 428, 812, .7], ['H2', 1165, 796, .7], ['H1', 1345, 764, .5], ['H2', 1516, 822, .9], ['H1', 1590, 818, 1]])
const HELECHOS_FRENTE = hilera([['H1', 345, 976, 1.1], ['H2', 425, 996, -1], ['H1', 1200, 984, 1.05], ['H2', 1292, 966, -.9], ['H1', 1425, 990, -1.3], ['H2', 1580, 978, 1.3], ['H1', 700, 1012, .8], ['H2', 990, 1010, .8]])
// Sotobosque en la orilla de la bruma: tapa el pie de los árboles del fondo.
const ORILLA = hilera([['H1', 70, 744, -.42], ['H2', 128, 742, -.5], ['H2', 268, 750, .42], ['H1', 372, 758, .4], ['H2', 470, 772, .5], ['H1', 528, 776, -.42], ['H2', 636, 780, .4], ['H1', 738, 786, .5], ['H2', 800, 784, -.46], ['H1', 905, 780, .42], ['H2', 962, 778, .5], ['H1', 1018, 776, -.46], ['H2', 1104, 766, .42], ['H1', 1180, 760, .44], ['H2', 1262, 756, -.4], ['H1', 1440, 754, .4], ['H2', 1530, 754, .5]])
const ROCAS = hilera([['P1', 470, 842, .8], ['P2', 408, 850, -1], ['P1', 1150, 846, -.9], ['P2', 1214, 858, 1]])
const ROCAS_FRENTE = hilera([['P1', 610, 972, 1.4], ['P2', 716, 984, 1.4]])

// Bancos de bruma: [cx, cy, rx, ry, giro].
const banco = (color: string, l: number[][]) => l.map(([x, y, rx, ry, g]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${color})"${g ? ` transform="rotate(${g} ${x} ${y})"` : ''}/>`).join('')
const NIEBLAS = [
  banco('fa', [[-150, 533, 488, 89, 5], [545, 632, 412, 60, 2], [1171, 605, 464, 56, -1], [1702, 584, 451, 79, 0]]),
  banco('fa', [[142, 600, 461, 119, -2], [397, 575, 405, 104, 4], [699, 608, 683, 112, -4], [1118, 519, 637, 125, 4], [1619, 593, 358, 141, 0]]),
  banco('fb', [[-67, 497, 488, 172, 2], [297, 413, 664, 281, -2], [559, 503, 564, 130, -4], [877, 549, 483, 172, 3], [1375, 427, 621, 170, 0], [1682, 632, 411, 248, -1]]),
  banco('fa', [[-93, 774, 453, 93, 2], [584, 815, 477, 89, 0], [944, 784, 465, 50, -1], [1651, 900, 414, 117, 2]]),
]
const GRAD_NIEBLA = [['fa', '#5f8a78'], ['fb', '#587f6f']]
  .map(([id, c]) => `<radialGradient id="${id}">${[[0, 0.95], [0.5, 0.75], [0.8, 0.25], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`)
  .join('')
const opNiebla = [
  (c: number) => 0.22 + 0.3 * c,
  (c: number) => 0.9 * clamp((c - 0.08) / 0.4),
  (c: number) => 0.8 * clamp((c - 0.22) / 0.68) ** 1.1,
  (c: number) => 0.1 + 0.4 * c,
]
const opVelo = (c: number) => 0.3 + 0.68 * c ** 0.8
const opRayos = (c: number) => 0.16 + 0.56 * c

const HACES = ([[47, 70, 0.55], [55, 30, 0.4], [62, 120, 1], [74, 55, 0.6], [80, 26, 0.4], [97, 105, 0.8], [108, 40, 0.45]] as number[][]).map(([deg, w, o]) => ({ a: ((deg! + w3(-2, 2)) * Math.PI) / 180, w: w!, o: o! }))
const RAYOS = HACES.map(({ a, w, o }) => {
  const [dx, dy] = [Math.cos(a), Math.sin(a)]
  const at = (t: number, k: number): P => { const f = (t - 110) / 890, ww = (5 + w * f ** 0.9) * k * (1 + 0.12 * Math.sin(f * 7 + a * 9)); return [LUNA.x + dx * t - dy * ww, LUNA.y + dy * t + dx * ww] }
  const ts = [110, 260, 450, 680, 1000]
  return `<path d="${lisa([...ts.map(t => at(t, w3(0.85, 1.1))), ...[...ts].reverse().map(t => at(t, -w3(0.85, 1.1)))])}" fill-opacity="${o}"/>`
}).join('')

const ESTRELLAS = Array.from({ length: 30 }, () => { const rr = u(0.5, 1.5); return { x: q(u(0, 1600)), y: q(u(0, 290)), r: rr.toFixed(1) } }).filter(e => Math.hypot(e.x - LUNA.x, e.y - LUNA.y) > LR + 4)
const enCaja = (e: { x: number; y: number }) => e.x > 760 && e.x < 1260 && e.y > 20 && e.y < 220
const circulos = (l: typeof ESTRELLAS) => `<path d="${l.map(e => `M${q1(e.x - +e.r)} ${e.y}a${e.r} ${e.r} 0 1 0 ${2 * +e.r} 0a${e.r} ${e.r} 0 1 0-${2 * +e.r} 0`).join('')}"/>`
const ESTRELLAS_SVG = `<g fill="#fff" fill-opacity=".6">${circulos(ESTRELLAS.filter(e => !enCaja(e)))}</g><g class="e" style="__F__">${circulos(ESTRELLAS.filter(enCaja))}</g>`
// Ni sobre Clawd ni sobre el letrero: su luz los teñiría.
const libre = (x: number, y: number) => !(x > 1130 && x < 1500 && y > 690 && y < 850) && !(x < 360 && y > 780)
const LUCES = (n: number, lados: number) => Array.from({ length: n }, (_, i) => {
  let x: number, y: number
  do [x, y] = [i < lados ? (r() < 0.5 ? u(30, 420) : u(1180, 1580)) : u(30, 1570), u(470, 900)]
  while (!libre(x, y))
  return { x: q(x), y: q(y), k: Math.min(2, Math.floor(((y - 470) / 431) * 3)), dx: q(u(-70, 70)), dy: q(u(-50, 40)), D: +u(7, 14).toFixed(1), Db: +u(2.5, 6).toFixed(1), e: +u(0, 20).toFixed(1) }
})
const LUC = LUCES(34, 22)
const LUC_EXTRA = LUCES(6, 6)
const ENJAMBRE = Array.from({ length: 18 }, (_, i) => ({ a: q(u(30, 70)), rise: q(u(380, 500)), dx: q(u(-210, 210)), dy: q(u(60, 200)), d: +(i * 0.03).toFixed(2), k: +u(0.9, 1.5).toFixed(2) }))

const K_NIEBLA = 2
const NREG = 5
const K_LUZ = 2.4
const K_COPA = 2

const ESQUINA = esquina('ind', 180)

const ROCA_IND = `<ellipse cx="145" cy="177" rx="190" ry="16" fill="url(#cs)"/><g transform="translate(148 178)">${roca(LETRERO, 'url(#pl)')}</g><g fill="#0a150e" color="#1a3322" style="--c:#467048">${pon('H2', 292, 186, .62)}${pon('H2', -4, 186, -.6)}</g>`

const talla = (x: number, y: number, t: string, c: string, a: string, d = 1) => `<g text-anchor="${a}">${d > 1 ? `<text x="${x + d * .75}" y="${y + d * .75}" class="${c} nh">${t}</text>` : ''}<text x="${x - d}" y="${y - d}" class="${c} ns">${t}</text><text x="${x}" y="${y}" class="${c}">${t}</text></g>`
function piedraInd(s: Estado, cr: { c: boolean; l: boolean }) {
  const etq = etiquetas(s)
  const valor = (x: number, y: number, v: number | null, previo: number | null, i: number, cruce: boolean, a: string) =>
    cruce ? `<g class="xi${i}">${talla(x, y, pct(v), 'nv', a, 1.3)}</g><g class="xo${i}" opacity="0">${talla(x, y, pct(previo), 'nv', a, 1.3)}</g>` : talla(x, y, pct(v), 'nv', a, 1.3)
  return `<g class="ind">${ROCA_IND}${talla(58, 87, etq.contexto, 'nl', 'start', .7)}${talla(58, 132, etq.limite, 'nl', 'start', .7)}${valor(248, 91, s.contexto, s.contextoTxt, 0, cr.c, 'end')}${valor(248, 136, s.limite, s.limiteTxt, 1, cr.l, 'end')}<path d="M58 103H248" stroke="#0a100d" stroke-width="1.6" fill="none"/><path d="M58 103H248" transform="translate(1 1)" stroke="#6d8276" stroke-opacity=".7" fill="none"/></g>`
}

// Farol de campamento en el claro, con la base en el origen.
const FAROL = `<ellipse rx="11" ry="2" fill="#050a07" fill-opacity=".6"/><path d="M-5.6-4H5.6V0H-5.6ZM-4.6-18H4.6L3-21.6H-3ZM-4.4-18h1.1v14h-1.1ZM3.3-18h1.1v14h-1.1Z" fill="#0a120d"/><path d="M-4-21Q-4-28.5 0-28.5T4-21" fill="none" stroke="#0a120d" stroke-width="1.1"/><path d="M-3.3-18H3.3V-4H-3.3Z" fill="#39503f" fill-opacity=".7"/>`
const CAM: P = [231, 652]
const CAMARA = '<path d="M-18-5.2Q0-3.7 17.8-5.2v2.2Q0-1.5-18-3Z" fill="#141a12"/><path d="M6.7-4.3Q12.5-4.7 17.8-5.2v2.2Q12.5-2.5 6.7-2.2Z" fill="#33402c" fill-opacity=".6"/><rect x="-7.6" y="-7.4" width="12.6" height="18" rx="2.6" fill="#000" fill-opacity=".45"/><rect x="-6" y="-9" width="12" height="18" rx="2.6" fill="url(#tcg)"/><path d="M-6.6-9.6h13.2l-.6 2.2H-6Z" fill="#1b2117"/><rect x="-3.6" y="-6.6" width="7.2" height="2.2" rx=".6" fill="#0b0e0a"/><circle cy="-.8" r="2.7" fill="#070908"/><circle cx=".9" cy="-1.7" r=".8" fill="#a8c2b0" fill-opacity=".45"/><rect x="-4.2" y="4.8" width="8.4" height="2.4" rx="1.2" fill="#323c2e" fill-opacity=".8"/><circle cx="3.6" cy="2.2" r=".9" fill="#0d110c"/>'
const MURCIELAGO = `<path d="M0 -4C9-22 28-28 50-22C62-18 66-10 66-8C60-8 58-4 56 2C50-6 44-2 40 8C34 0 28 4 24 14C18 6 12 8 8 16Z"/>`

const CIERVO_DEFS = `<defs><path id="cv0" d="M-50-60C-60-64-66-78-64-92C-62-100-52-106-40-106C-20-104 10-100 30-102C44-104 56-102 60-94C64-84 62-70 54-62C40-56 10-55-10-56C-30-57-44-58-50-60Z"/><path id="cv1" d="M-30-100C-46-108-62-124-74-146C-76-150-78-153-80-154C-84-160-92-160-98-155C-104-150-112-142-117-137C-119-134-118-130-114-129C-108-128-100-130-94-132C-88-133-84-130-82-126C-76-116-68-96-64-82C-58-76-40-80-30-100ZM-79-150C-82-161-77-171-65-176C-61-168-65-155-73-146ZM-86-153C-91-163-89-173-82-179C-78-170-79-160-80-151Z"/><path id="cvf" d="M-9-4C-9 8-7 18-5 26C-4 34-3 38-3 42C-3 50-3 58-2 64C-2 67-4 70-6 73L-6 74L1 74C1 70 2 67 2 63C2 56 2 48 3 42C4 36 4 30 5 24C6 16 8 8 8-4Z"/><path id="cvt" d="M-12 0C-12 8-10 14-8 18C-4 26 2 34 5 42C6 46 5 52 4 58C3 63 2 67 1 70C0 72-2 74-5 75L-5 76L2 76C3 73 5 70 6 67C7 61 9 54 11 49C13 47 16 45 16 41C16 32 18 20 19 10C20 4 18-2 14-6Z"/></defs>`
const MARCHAS = [[0, 1.15, 0.25, 28], [1.9, 2.95, 0.36, 20]] as const
const paso = (fase: number) => {
  const k: string[] = []
  const pon = (t: number, a: number, sy = 1) => k.push(`${+((t / 3) * 100).toFixed(2)}%{transform:rotate(${+a.toFixed(1)}deg)${sy < 1 ? ` scale(1,${sy})` : ''}}`)
  for (const [a, b, T, A] of MARCHAS) {
    const ang = (t: number) => { const p = (((t - a) / T + fase) % 1 + 1) % 1; return p < 0.5 ? A * (1 - 4 * p) : -A + 4 * A * (p - 0.5) }
    pon(a, a ? 0 : ang(a))
    for (let n = 0; n < 60; n++) { const t = a + (n / 4 - fase) * T; if (t > a && t < b) pon(t, ang(t), n % 4 === 3 ? 0.86 : 1) }
    pon(b, ang(b))
    if (b < 2.9) pon(b + 0.15, 0)
  }
  return k.join('')
}
const CIERVO_CSS = `.dv{opacity:0;animation:dv 3s linear 1 both}@keyframes dv{0%{opacity:0;transform:translateX(0)}8%{opacity:1}38.33%{transform:translateX(-690px);animation-timing-function:ease-out}43.33%{transform:translateX(-730px)}63.33%{transform:translateX(-730px);animation-timing-function:ease-in}70%{transform:translateX(-775px)}84%{opacity:1}97%{opacity:0}98.33%{transform:translateX(-1012px)}100%{opacity:0;transform:translateX(-1012px)}}
.p0,.p1{animation:p0 3s linear 1 both}.p1{animation-name:p1}@keyframes p0{${paso(0)}}@keyframes p1{${paso(0.5)}}
.dn{animation:dn 3s ease-in-out 1 both}@keyframes dn{0%,38%{transform:rotate(-4deg)}46%{transform:rotate(12deg) scale(1,1)}52%,58%{transform:rotate(12deg) scale(.62,1)}62%{transform:rotate(10deg) scale(1,1)}67%,100%{transform:rotate(-5deg)}}
.dc{animation:dc 3s ease-in-out 1 both}@keyframes dc{0%,61%{transform:rotate(0)}67%,100%{transform:rotate(-72deg)}}.dp{opacity:0;animation:dp 3s linear 1 both}@keyframes dp{0%,61%{opacity:0}66%,100%{opacity:1}}`
const ciervo = (d: string) => {
  const g = (x: number, y: number, cl: string, c: string) => `<g transform="translate(${x} ${y})"><g class="${cl}" style="${d}">${c}</g></g>`
  const cuerpo = (lejos: string, cerca: string, flag: string) =>
    g(-39, -73, 'p1', `<use href="#cvf"${lejos}/>`) + g(45, -76, 'p0', `<use href="#cvt"${lejos}/>`) +
    g(58, -96, 'dc', `<path d="M-1-2C5-3 9 3 9 11C6 11 3 6-1 4Z"${cerca}/>${flag}`) +
    `<use href="#cv0"${cerca}/>` + g(-50, -94, 'dn', `<use href="#cv1" transform="translate(50 94)"${cerca}/>`) +
    g(-44, -74, 'p0', `<use href="#cvf"${cerca}/>`) + g(40, -76, 'p1', `<use href="#cvt"${cerca}/>`)
  return `<g transform="translate(1548 768) scale(.4)">${CIERVO_DEFS}<g class="dv" style="${d}"><ellipse cx="2" cy="2" rx="90" ry="9" fill="url(#cs)"/>` +
    `<g fill="#b4d4c0" fill-opacity=".38" transform="translate(-2 -1.3)">${cuerpo('', '', '')}</g>` +
    cuerpo(' fill="#050b08"', ' fill="#0b1511"', `<path class="dp" style="${d}" d="M0-1C4-1 6 3 6 8C4 7 2 5 0 3Z" fill="#d5e2d8" fill-opacity=".85"/>`) + '</g></g>'
}

const NIEBLA_CSS = `.nv0{animation:nv0 3s linear 1 both}@keyframes nv0{0%{opacity:1;animation-timing-function:cubic-bezier(.4,0,.6,1)}58%{opacity:.1;animation-timing-function:linear}64%{opacity:.05;animation-timing-function:ease-in-out}100%{opacity:1}}.nb{animation:nb 3s linear 1 both}@keyframes nb{0%{opacity:1;transform:translateY(0);animation-timing-function:cubic-bezier(.4,0,.6,1)}58%{opacity:.12;transform:translateY(-110px);animation-timing-function:linear}64%{opacity:0;transform:translateY(-120px)}64.1%{opacity:0;transform:translateY(0);animation-timing-function:ease-in-out}100%{opacity:1;transform:translateY(0)}}`

const U = 3.2
const UA = 2.3
const REPOSO: P = [1330, 788]
const CAZA_A: P = [1262, 786]
const CAZA_B: P = [1372, 784]
const D_TAREA = 12
const PUNTOS: [number, number, number, number][] = [[0, ...REPOSO, -1], [0.04, ...REPOSO, -1], [0.14, ...CAZA_A, -1], [0.3, ...CAZA_A, 1], [0.5, ...CAZA_B, 1], [0.64, ...CAZA_B, -1], [0.72, ...REPOSO, -1], [1, ...REPOSO, -1]]
const TAREA = recorrido('kt', PUNTOS, D_TAREA)
const BOCA = -4.9
// [fase, 0 = punto del bosque | 1 = dentro del frasco (celdas), x, y]
type Vuelo = [number, 0 | 1, number, number][]
const VUELOS: Vuelo[] = [
  [[0.06, 0, 1196, 702], [0.12, 0, 1222, 688], [0.17, 0, 1244, 706], [0.22, 1, 0, BOCA], [0.24, 1, -0.7, -1.5], [0.79, 1, -0.7, -1.5], [0.805, 1, -0.2, BOCA], [0.86, 0, 1306, 712], [0.93, 0, 1284, 652]],
  [[0.4, 0, 1432, 664], [0.46, 0, 1412, 690], [0.52, 0, 1392, 702], [0.57, 1, 0, BOCA], [0.59, 1, 0.75, -3], [0.82, 1, 0.75, -3], [0.835, 1, 0.3, BOCA], [0.89, 0, 1356, 700], [0.96, 0, 1386, 640]],
]
const relVuelo = (v: Vuelo, t: number): P => {
  const tc = Math.min(v[v.length - 1]![0], Math.max(v[0]![0], t))
  const k = Math.max(1, v.findIndex(p => p[0] >= tc))
  const [a, b] = [v[k - 1]!, v[k]!]
  const w = (tc - a[0]) / (b[0] - a[0])
  const mix = (pa: number, pb: number) => pa + (pb - pa) * w
  const l = TAREA.lugar(tc)
  if (a[1] && b[1]) return [U * mix(a[2], b[2]), U * (mix(a[3], b[3]) - 10)]
  const mundo = (p: Vuelo[number]): P => (p[1] ? ((m: P) => [m[0] + U * p[2], m[1] + U * (p[3] - 10)])(TAREA.lugar(p[0])) : [p[2], p[3]])
  const [ma, mb] = [mundo(a), mundo(b)]
  return [mix(ma[0], mb[0]) - l[0], mix(ma[1], mb[1]) - l[1]]
}
const opVuelo = (v: Vuelo, t: number) => {
  const [ini, fin] = [v[0]![0], v[v.length - 1]![0]]
  return t <= ini || t >= fin ? 0 : Math.min(1, (t - ini) / 0.02, (fin - t) / 0.04)
}
const CSS_VUELOS = VUELOS.map((v, i) => {
  const [ini, fin] = [v[0]![0], v[v.length - 1]![0]]
  const conOp = [0, ini, ini + 0.02, fin - 0.04, fin, 1]
  const ts = [...new Set([...conOp, ...v.map(p => p[0]), ...PUNTOS.map(p => p[0])])].filter(t => t === 0 || t === 1 || (t >= ini && t <= fin)).sort((a, b) => a - b)
  const kf = ts.map(t => { const [x, y] = relVuelo(v, t); return `${+(t * 100).toFixed(2)}%{transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${conOp.includes(t) ? `;opacity:${opVuelo(v, t)}` : ''}}` }).join('')
  return `.kf${i}{animation:kf${i} ${D_TAREA}s linear infinite}@keyframes kf${i}{${kf}}`
}).join('')
const CSS_TAREA =
  TAREA.css + CSS_VUELOS +
  `.kjt{transform-origin:10.6px -4.5px;animation:kjt ${D_TAREA}s linear infinite}@keyframes kjt{0%,19%,25%,54%,60%,77%,86%,100%{transform:none}21%,23%,56%,58%,79%,84%{transform:rotate(40deg)}}`
const DEFS_FRASCO = `<g id="kj"><path d="M-1.9-4.5h3.8V0h-3.8z" fill="#cfeee2" fill-opacity=".14"/><path d="M-1.9-4.5h.5V0h-.5zm3.3 0h.5V0h-.5zM-1.4-.45h2.8V0h-2.8z" fill="#d6f2e6" fill-opacity=".5"/><path d="M-1.1-3.8h.4v2.6h-.4z" fill="#fff" fill-opacity=".45"/></g><g id="kjl"><path d="M-2.1-5.5h4.2v1h-4.2z" fill="#8c7a4e"/><path d="M-2.1-4.8h4.2v.3h-4.2z" fill="#4e4430"/></g>`
const FRASCO = '<use href="#kj" x="8.5"/><use href="#kjl" x="8.5"/>'
const ESTACIONES: P[] = [[1414, 781], [1454, 769], [1206, 777]]
const VOLTEADO = [false, false, true]
const SALIDA_X = 1690
// Ciclo del ayudante: abre el frasco y suelta su luciérnaga hacia el bosque, se acerca a otra que pasa y la atrapa.
const D_AYUDA = 8
const FAENA = recorrido('kh', [[0, 0, 0, -1], [0.14, 0, 0, -1], [0.16, 0, 0, 1], [0.38, 0, 0, 1], [0.4, 0, 0, -1], [0.46, 0, 0, -1], [0.54, -5, 0, -1], [0.71, -5, 0, -1], [0.72, -5, 0, 1], [0.74, -5, 0, 1], [0.82, 0, 0, 1], [0.84, 0, 0, -1], [1, 0, 0, -1]], D_AYUDA)
const kfa = (cls: string, cuerpo: string, fn = 'linear') => `.${cls}{animation:${cls} ${D_AYUDA}s ${fn} infinite}@keyframes ${cls}{${cuerpo}}`
const CSS_AYUDA =
  FAENA.css +
  kfa('khc', '0%,9%{transform:none}11%{transform:scale(1.05,.9)}13%{transform:translateY(-2px) scale(.97,1.05)}17%,61%{transform:none}64%{transform:translateY(-1.5px) scale(.97,1.04)}68%{transform:scale(1.05,.92)}71%,100%{transform:none}', 'ease-in-out') +
  '.khl{transform-origin:10.6px -4.5px}' + kfa('khl', '0%,11%{transform:none}13%,19%{transform:rotate(40deg)}21%,61%{transform:none}63%,68%{transform:rotate(40deg)}70%,100%{transform:none}') +
  kfa('khz', '0%,14%{opacity:1}15.5%,65.9%{opacity:0}66.5%,100%{opacity:1}') +
  kfa('khf', '0%,13.9%{opacity:0;transform:translate(0,-28px) scale(.74)}14%{opacity:1;transform:translate(0,-28px) scale(.74)}18%{transform:translate(6px,-46px) scale(.9)}23%{transform:translate(-5px,-64px) scale(1)}28%{transform:translate(10px,-82px)}33%{transform:translate(3px,-100px)}37%{opacity:1;transform:translate(14px,-114px)}41%{opacity:0;transform:translate(8px,-128px)}41.1%,47%{opacity:0;transform:translate(-46px,-92px)}50%{opacity:1;transform:translate(-42px,-86px)}54%{transform:translate(-30px,-70px)}58%{transform:translate(-36px,-54px)}62%{transform:translate(-18px,-42px)}66%{opacity:1;transform:translate(-5px,-29px) scale(.8)}67%,100%{opacity:0;transform:translate(-5px,-28px) scale(.74)}')

const CSS_COMPAS =
  `.cx{animation:cx 2.2s linear 1 both}@keyframes cx{0%{transform:translateX(0)}17%{transform:translateX(var(--a))}33%{transform:translateX(0)}50%{transform:translateX(calc(var(--a)*-1))}67%{transform:translateX(0)}83%{transform:translateX(var(--a))}100%{transform:translateX(0)}}` +
  `.cy{animation:cy 2.2s linear 1 both}@keyframes cy{0%{opacity:0;transform:translate(0,0);animation-timing-function:ease-out}8%{opacity:1}60%{opacity:1;transform:translate(0,calc(var(--r)*-1));animation-timing-function:ease-in}100%{opacity:0;transform:translate(var(--dx),calc(var(--r)*-1 - var(--dy)))}}` +
  `.rc{animation:rc 2.2s linear 1 both}@keyframes rc{0%{opacity:0;transform:translateY(26px);animation-timing-function:ease-out}5%{opacity:1}14%,82%{opacity:1;transform:translateY(0);animation-timing-function:ease-in}94%{opacity:1}100%{opacity:0;transform:translateY(24px)}}` +
  `.ro{opacity:0;animation:ro 2.2s linear 1 both}@keyframes ro{0%{opacity:0}6%{opacity:1}58%{opacity:1}62%{opacity:0}67%{opacity:1}84%{opacity:1}92%{opacity:0}100%{opacity:0}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#4f5a43"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${polvo}`
    }
    return html
  }
  // Al cortar la tarea, las luciérnagas que llevaba se sueltan de vuelta al bosque.
  const suelta = () => {
    if (!s.tareaMs || !enCurso(s.tareaMs, ahoraMs, 1800)) return ''
    const f = faseAlParar(s, D_TAREA)
    const t = transcurrido(s.tareaMs, ahoraMs) / 1000
    return VUELOS.map((v, i) => {
      const op = opVuelo(v, f)
      if (op <= 0) return ''
      const [x, y] = relVuelo(v, f)
      reglas.push(`.kl${i}{animation:kl${i} 1.8s ease-out -${t.toFixed(2)}s 1 both}@keyframes kl${i}{from{opacity:${op};transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)}to{opacity:0;transform:translate(${(x - 20 + i * 44).toFixed(1)}px,${(y - 80).toFixed(1)}px)}}`)
      return `<g class="kl${i}" opacity="0"><use href="#lu0"/></g>`
    }).join('')
  }

  let principal: string
  const tarea = enTarea(s)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), REPOSO, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA, `.kt,.kto,.ktq,.ktm,.kjt,.kf0,.kf1{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g><use href="#kj" x="8.5"/><g class="kjt"><use href="#kjl" x="8.5"/></g>`
    const luces = VUELOS.map((_, i) => `<g class="kf${i}" opacity="0"><use href="#lu0"/></g>`).join('')
    principal = `<g transform="translate(${REPOSO[0]} ${REPOSO[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo) + luces)}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const desde = TAREA.lugar(faseAlParar(s, D_TAREA))
    principal = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira: desde[0] < REPOSO[0] ? 1 : -1 }) + FRASCO))}${suelta()}`, 'kv')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    const mira = -1
    const suelo = 'transform:translate(10.6px,10px)'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) {
      // Al sentarse deja el frasco a su lado (y lo recoge al despertar), rodeando el brazo.
      const pasos = ['transform:none', 'transform:translate(10.6px,2px)', suelo]
      const [a, b, c] = s.inactivo ? pasos : pasos.reverse()
      reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`), `.kjb{animation:kjb 900ms linear -${Math.round(transcurrido(s.inactivoMs, ahoraMs))}ms 1 both}@keyframes kjb{0%{${a}}45%{${b}}100%{${c}}}`)
    }
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}" x="${mira}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? GLOBO : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    const frasco = `<g class="kjb"${s.inactivo ? ` style="${suelo}"` : ''}>${FRASCO}</g>`
    principal = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${frasco}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}${suelta()}`)
  }

  const luz = '<use href="#lu0" transform="translate(8.4 -2.3) scale(.32)"/>'
  const ayudantes = ESTACIONES.map((est, i) => {
    const fuera: P = [SALIDA_X, est[1]]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, est, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? paseo(`kas${i}`, est, fuera, s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    if (p?.vivo) {
      reglas.push(p.css)
      return figura(sale ? fuera : est, `${escala(UA, sombra())}${evento(escala(UA, sprite({ anda: p.restante, mira: sale ? 1 : -1 }) + FRASCO + luz), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const fase = `style="animation-delay:${enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)}"`
    const cuerpo = `<g class="khq" ${fase}><use href="#k1"/></g><g class="khm" ${fase}><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g class="kho" ${fase} transform="translate(-1 0)"><use href="#ko"/></g><use href="#kj" x="8.5"/><g class="khz" ${fase}>${luz}</g><g class="khl" ${fase}><use href="#kjl" x="8.5"/></g>`
    return `<g transform="translate(${est[0]} ${est[1]})${VOLTEADO[i] ? 'scale(-1 1)' : ''}"><g class="kh" ${fase}>${escala(UA, sombra())}<g class="khc" ${fase}>${evento(escala(UA, cuerpo), true)}</g></g><g class="khf" ${fase} opacity="0"><use href="#lu0"/></g></g>`
  })
  const porProfundidad = ayudantes.map((h, i) => [ESTACIONES[i]![1], h] as const).sort((a, b) => a[0] - b[0]).map(([, h]) => h).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)

  return `${porProfundidad}${principal}`
}

export function bosque(s: Estado, ahoraMs: number): string {
  const reloj = relojFase(s, ahoraMs)
  const fase = (...a: Parameters<typeof reloj>) => reloj(...a).replace(/(\.\d*?)0+s/g, '$1s').replace(/\.s/g, 's')
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const ret = `animation-delay:${retraso()}`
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
  const luz = (v: number | null) => (1 - unidad(v, 0)) ** 1.25
  const L = luz(s.limite)
  const LA = luz(antesL)
  const mueveL = L !== LA

  const claseC = (x: string) => (mueveC ? ` class="${x}"` : '')
  if (mueveC) reglas.push(pasoC('xr', `opacity:${opRayos(cA).toFixed(3)}`), pasoC('xv', `opacity:${opVelo(cA).toFixed(3)}`), ...opNiebla.map((f, i) => pasoC(`xn${i}`, `opacity:${f(cA).toFixed(3)}`)))
  const niebla = NIEBLAS.map((d, i) => `<g${claseC(`xn${i}`)} opacity="${opNiebla[i]!(c).toFixed(3)}">${d}</g>`)
  const velo = (id: string, y: number, alto: number) => `<g${claseC('xv')} opacity="${opVelo(c).toFixed(3)}"><rect${ev === 'compacta' ? ` class="nv0" style="${ret}"` : ''} y="${y}" width="1600" height="${alto}" fill="url(#${id})"/></g>`
  const mece = (x: number, y: number, giro: number, i: number, html: string) => `<g class="sw" style="transform-origin:${x}px ${y}px;--g:${giro}deg;${fase(9 + (i % 4) * 2, K_COPA, i * 1.7, 2)}">${html}</g>`

  const NL = LUC.length
  const lz = unionItems(NL, L, LA, mueveL)
  if (lz.total > lz.desde) reglas.push(lz.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const brilla = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const unir = (a: string, b: string) => a.replace(/;/, `,${b.split(';')[0]!.split(':')[1]};`).replace(/$/, `,${b.split(';')[1]!.split(':')[1]}`)
  const bandada = (p: (typeof LUC)[number], puntos: string) =>
    puntos === '' ? '' : `<g class="lc" style="--dx:${p.dx}px;--dy:${p.dy}px;${unir(fase(p.D * 2, K_LUZ, p.e, 2), fase(p.Db * 2, K_LUZ, p.e))}">${puntos}</g>`
  const region = (f: (typeof LUC)[number]) => Math.min(NREG - 1, Math.floor(f.x / (1600 / NREG)))
  const luciernagas = Array.from({ length: NREG }, (_, k) =>
    bandada(
      LUC[k]!,
      LUC.slice(0, lz.total)
        .map((f, i) => {
          if (region(f) !== k) return ''
          const nodo = `<use href="#lu${f.k}" x="${f.x}" y="${f.y}"/>${brilla ? `<g class="xe" opacity="${w1}"><use href="#lh${f.k}" x="${f.x}" y="${f.y}"/></g>` : ''}`
          return i < lz.desde ? nodo : lz.sale ? `<g class="xfo" opacity="0">${nodo}</g>` : `<g class="xfi">${nodo}</g>`
        })
        .join(''),
    ),
  ).join('')
  const nEx = Math.round(LUC_EXTRA.length * L)
  const extra = (lado: number) => LUC_EXTRA.slice(0, nEx).filter(f => (f.x < 800 ? 0 : 1) === lado).map(f => `<use href="#lu${f.k}" x="${f.x}" y="${f.y}"/><use href="#lh${f.k}" x="${f.x}" y="${f.y}"/>`).join('')
  const extras = brilla && nEx > 0 ? `<g class="xe" opacity="${w1}">${bandada(LUC_EXTRA[0]!, extra(0))}${bandada(LUC_EXTRA[1]!, extra(1))}</g>` : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))

  const murcielago =
    ev === 'fugaz'
      ? `<g transform="translate(1408 300)"><g class="bx" style="${ret}"><g class="by" style="${ret}"><g class="br" style="${ret}"><g transform="scale(.6)">${['<g transform="translate(-2 -1.6)" fill="#a9cbb6" fill-opacity=".38">', '<g fill="#030706">'].map(g => g + `<g class="bw">${MURCIELAGO}</g><g transform="scale(-1 1)"><g class="bw">${MURCIELAGO}</g></g><path d="M0-13C2.5-13 4.5-9 5-3C5 5 2.5 11 0 13C-2.5 11-5 5-5-3C-4.5-9-2.5-13 0-13ZM-3.5-11L-5.5-19L-1-13.5ZM3.5-11L5.5-19L1-13.5Z"/></g>`).join('')}</g></g></g></g></g>`
      : ''
  const lobo =
    ev === 'rayo'
      ? `<g class="rc ${compas.en('rc')}"><g transform="translate(374 757) scale(.86)"><path d="M0 30C-22 30-39 16-28-7C-29-16-27-25-22-31C-17-27-13-22-10-17C-4-19 4-19 10-17C13-22 17-27 22-31C27-25 29-16 28-7C39 16 22 30 0 30Z" fill="#060c09"/><path d="M-24-24C-28-14-29-6-31 2L-25-7C-25-13-24-18-24-24Z" fill="#33503f"/><g class="ro ${compas.en('ro')}"><circle cx="-12" cy="2" r="16" fill="url(#rg2)"/><circle cx="12" cy="2" r="16" fill="url(#rg2)"/><path d="M-19-2Q-10-4-5 5Q-15 6-19-2ZM19-2Q10-4 5 5Q15 6 19-2Z" fill="#ff3a28"/></g></g></g>`
      : ''
  const evento =
    ev === 'cometa'
      ? ENJAMBRE.map(f => `<g class="cx ${compas.en('cx', f.d)}" style="--a:${f.a}px"><g class="cy ${compas.en('cy', f.d)}" style="--r:${f.rise}px;--dx:${f.dx}px;--dy:${f.dy}px"><use href="#lu" transform="translate(1305 790) scale(${f.k})"/></g></g>`).join('')
      : ''

  // Tests: el piloto de la cámara trampa del tronco destella verde si pasan o rojo si fallan.
  const piloto = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (ev === 'aprueba') reglas.push('.tz{opacity:0;animation:tz 2.4s ease-in-out 1 both}@keyframes tz{0%{opacity:0}12%,22%{opacity:1}34%{opacity:0}46%,56%{opacity:1}76%,100%{opacity:0}}')
  if (ev === 'reprueba') reglas.push('.tz{opacity:0;animation:tz 2.6s ease-in-out 1 both}@keyframes tz{0%{opacity:0}6%{opacity:1}13%{opacity:.15}20%{opacity:1}27%{opacity:.15}34%{opacity:1}41%{opacity:.15}48%,66%{opacity:1}100%{opacity:0}}')
  const camara = `<g transform="translate(${CAM[0]} ${CAM[1]}) scale(1.2)">${CAMARA}${piloto ? `<g class="tz" style="${ret}"><circle cx="3.6" cy="2.2" r="42" fill="url(#tzg)"/><circle cx="3.6" cy="2.2" r="1.1" fill="${piloto}"/></g>` : ''}</g>`

  const farol = `<g transform="translate(1276 791)">${FAROL}${luzEspera(s, ahoraMs, reglas, 'translate(0-11)', 115, `<ellipse cy="10" rx="110" ry="13" fill="url(#leg)"/><path d="M-3.3-6h6.6v12h-6.6Z" fill="${AMBAR}"/><path d="M-1.4-3h2.8v7h-2.8Z" fill="#fff0cc"/>`)}</g>`

  const opRay = opRayos(c).toFixed(3)
  if (ev === 'envio') reglas.push(CIERVO_CSS)
  if (ev === 'compacta') reglas.push(NIEBLA_CSS)
  const venado = ev === 'envio' ? ciervo(ret) : ''
  const sube = (x: string) => (ev === 'compacta' && x ? `<g class="nb" style="${ret}">${x}</g>` : x)
  const tenue = (espera: boolean, calma: boolean) => (espera ? 0.15 : calma ? 0.45 : 1)
  const veloAhora = tenue(s.espera, s.inactivo)
  const veloAntes = tenue(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (veloAhora !== veloAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xw', `opacity:${veloAntes}`))
  const conVelo = (html: string) => (veloAhora === 1 && veloAntes === 1 ? html : `<g class="xw" opacity="${veloAhora}">${html}</g>`)
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + DEFS_FRASCO + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050f0d"/><stop offset=".5" stop-color="#0e221d"/><stop offset="1" stop-color="#1f3f36"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#d5ecd2" stop-opacity=".5"/><stop offset=".3" stop-color="#d5ecd2" stop-opacity=".2"/><stop offset=".65" stop-color="#d5ecd2" stop-opacity=".06"/><stop offset="1" stop-color="#d5ecd2" stop-opacity="0"/></radialGradient>
<radialGradient id="rg" gradientUnits="userSpaceOnUse" cx="${LUNA.x}" cy="${LUNA.y}" r="1000"><stop offset=".1" stop-color="#e4f4f6" stop-opacity="0"/><stop offset=".26" stop-color="#e4f4f6" stop-opacity=".6"/><stop offset=".5" stop-color="#e4f4f6" stop-opacity=".34"/><stop offset=".8" stop-color="#e4f4f6" stop-opacity=".08"/><stop offset="1" stop-color="#e4f4f6" stop-opacity="0"/></radialGradient>
<radialGradient id="gl"><stop offset="0" stop-color="#e6ff5e" stop-opacity=".9"/><stop offset=".3" stop-color="#bfe83a" stop-opacity=".3"/><stop offset="1" stop-color="#bfe83a" stop-opacity="0"/></radialGradient>
<linearGradient id="tcg"><stop offset="0" stop-color="#192015"/><stop offset=".6" stop-color="#303b27"/><stop offset="1" stop-color="#55664a"/></linearGradient>${piloto ? `<radialGradient id="tzg"><stop offset="0" stop-color="${piloto}" stop-opacity=".9"/><stop offset=".14" stop-color="${piloto}" stop-opacity=".35"/><stop offset=".45" stop-color="${piloto}" stop-opacity=".1"/><stop offset="1" stop-color="${piloto}" stop-opacity="0"/></radialGradient>` : ""}<radialGradient id="rg2"><stop offset="0" stop-color="#ff2a1a" stop-opacity=".45"/><stop offset="1" stop-color="#ff2a1a" stop-opacity="0"/></radialGradient>
<radialGradient id="cs"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset=".55" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><radialGradient id="cl"><stop offset="0" stop-color="#cfe8c4" stop-opacity=".26"/><stop offset="1" stop-color="#cfe8c4" stop-opacity="0"/></radialGradient>
${defsLuna('#ebf1dd', '#cfd8c3')}
${GRAD_NIEBLA}<filter id="rb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12"/></filter>
${[0.75, 1.1, 1.5].map((k, i) => `<g id="lu${i}"><circle r="${q(24 * k)}" fill="url(#gl)"/><circle r="${(2.4 * k).toFixed(1)}" fill="#f6ffb0"/></g><circle id="lh${i}" r="${q(48 * k)}" fill="url(#gl)" opacity=".8"/>`).join('')}<g id="lu"><circle r="24" fill="url(#gl)"/><circle r="2.4" fill="#f6ffb0"/></g>
${DEFS_ARTE}<linearGradient id="v1" x1="0" y1="330" x2="0" y2="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4f7a6b" stop-opacity="0"/><stop offset="1" stop-color="#4f7a6b" stop-opacity=".95"/></linearGradient><linearGradient id="v2" x1="0" y1="440" x2="0" y2="740" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#47705f" stop-opacity="0"/><stop offset="1" stop-color="#47705f" stop-opacity=".98"/></linearGradient>
<linearGradient id="pl" x2=".8" y2="1"><stop offset=".1" stop-color="#3a4a41"/><stop offset=".85" stop-color="#1a2420"/></linearGradient><linearGradient id="su" x1="0" y1="740" x2="0" y2="960" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#22392c"/><stop offset="1" stop-color="#0b1510"/></linearGradient>
<radialGradient id="lz" gradientUnits="userSpaceOnUse" cx="${LUNA.x}" cy="${LUNA.y}" r="900"><stop offset=".04" stop-color="#a9cdb8" stop-opacity=".4"/><stop offset=".4" stop-color="#8fbba6" stop-opacity=".14"/><stop offset="1" stop-color="#8fbba6" stop-opacity="0"/></radialGradient>
</defs><style>
.sw{animation-name:sw}@keyframes sw{from{transform:rotate(calc(var(--g)*-1))}to{transform:rotate(var(--g))}}.cl{fill:var(--c)}.go{fill:#060c09}.gc{fill:#3f5a49}.gm{fill:#2d4c2a}
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.fd,.sw,.lc{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.fd{animation-name:fd}@keyframes fd{from{transform:translateX(calc(var(--a)*-1))}to{transform:translateX(var(--a))}}
.lc{animation-name:lc,pp;animation-direction:alternate,normal}@keyframes lc{from{transform:translate(0,0)}to{transform:translate(var(--dx),var(--dy))}}
@keyframes pp{0%,100%{opacity:.5}35%,65%{opacity:1}}
.bx{animation:bx 2.6s ease-in-out 1 both}@keyframes bx{0%{opacity:0;transform:translateX(0)}8%{opacity:1}30%{transform:translateX(-170px)}62%{transform:translateX(-300px)}100%{opacity:1;transform:translateX(-520px)}}
.by{animation:by 2.6s ease-in-out 1 both}@keyframes by{0%{transform:translateY(0)}14%{transform:translateY(70px)}28%{transform:translateY(130px)}40%{transform:translateY(104px)}52%{transform:translateY(122px)}66%{transform:translateY(20px)}82%{transform:translateY(-180px)}100%{transform:translateY(-440px)}}
.br{animation:br 2.6s ease-in-out 1 both}@keyframes br{0%{transform:rotate(-20deg) scale(.6)}20%{transform:rotate(-8deg) scale(.9)}45%{transform:rotate(6deg) scale(1)}70%{transform:rotate(18deg) scale(.95)}100%{transform:rotate(28deg) scale(.8)}}
.bw{animation:bw .16s ease-in-out infinite alternate}@keyframes bw{from{transform:rotate(-30deg)}to{transform:rotate(24deg)}}
.nl,.nv{font:700 12.5px 'Palatino Linotype','Book Antiqua',Palatino,Georgia,serif;font-variant-numeric:lining-nums}.nl{letter-spacing:1.5px;fill:#b4c5b4}.nv{font-size:35px;fill:#aebfae}.ns{fill:#040706}.nh{fill:#f0f6ea}
${compas.css(CSS_COMPAS + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
${ESTRELLAS_SVG.replace('__F__', fase(7, 1, 0))}
<circle cx="${LUNA.x}" cy="${LUNA.y}" r="230" fill="url(#halo)"/>
<g fill="#33544a">${LEJOS}</g>${velo('v1', 330, 440)}
<g fill="#2b4a3e" color="#345848" style="--c:#45705d">${FONDO}</g>
<rect width="1600" height="1000" fill="url(#lz)"/>
${sube(niebla[0]! + niebla[1]!)}
${velo('v2', 440, 340)}
<g fill="#172a20" color="#22402f" style="--c:#41705a">${MEDIO}${MECIDOS.map(([p, giro], i) => mece(p[1], p[2], giro, i, hilera([p]))).join('')}</g>
<path d="${SUELO.d}" fill="url(#su)"/><path d="${SUELO.luz}" fill="#547f5c" fill-opacity=".5"/><ellipse cx="1310" cy="800" rx="250" ry="52" fill="url(#cl)"/>
<g fill="#101f17" color="#1b3325" style="--c:#38593f">${ORILLA}</g>
${sube(niebla[2]!)}
<g transform="translate(${LUNA.x} ${LUNA.y})" opacity=".93">${DISCO}</g>
${murcielago}${venado}
<g fill="#0f1a14">${pon('GM', 232, 806, -1)}${pon('GM', 1400, 776, 1.04)}</g><ellipse cx="232" cy="816" rx="120" ry="12" fill="url(#cs)"/><ellipse cx="1400" cy="787" rx="120" ry="11" fill="url(#cs)"/>${camara}
${sube(`<g class="fd" style="--a:80px;${fase(200, K_NIEBLA, 51, 2)}">${niebla[3]}</g>`)}
<g${claseC('xr')} opacity="${opRay}"><g filter="url(#rb)"><g fill="url(#rg)">${RAYOS}</g></g></g>
${ROCAS}${lobo}<g fill="#0c1811" color="#1c3524" style="--c:#467048">${HELECHOS}</g>
${clawd}${farol}
<g fill="#0c1510">${pon('RM', 52, 196, .9)}${pon('RM', 1560, 256, -1)}</g>
<g fill="#09130d" color="#13251b" style="--c:#2f503c">${mece(90, 170, .35, 3, DOSEL_I)}${mece(1530, 220, .35, 5, DOSEL_D)}</g>
<g fill="#0c1510"><use href="#GD" transform="matrix(-.84 0 0 1 62 948)"/>${pon('GD', 1556, 946)}</g>
<path d="${FRENTE}" fill="#070e0a"/>${ROCAS_FRENTE}<g fill="#060d09" color="#0f2016" style="--c:#264630">${HELECHOS_FRENTE}</g>
${conVelo(luciernagas + extras)}
${evento}
${piedraInd(s, { c: fundeC, l: fundeL })}
</svg>`
}