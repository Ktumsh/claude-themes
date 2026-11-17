import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unionItems, type Estado } from './comun.ts'

const { n, r } = azar(19)

const ESTRELLAS = Array.from({ length: 110 }, (_, i) => ({ x: n(0, 1600), y: n(0, 560), r: n(0.5, 1.8), c: i % 3, d: n(0, 9) }))
const COPOS = Array.from({ length: 130 }, () => ({ x: n(-80, 1680), r: n(1, 3.2), dx: n(-70, 70), dur: n(9, 20), d: n(0, 20) }))

type P = [number, number]
const xy = (p: P) => `${+p[0].toFixed(1)} ${+p[1].toFixed(1)}`
const linea = (pts: P[]) => pts.map(xy).join('L')
const al = (a: number) => (r() * 2 - 1) * a

// Dos pasadas de desplazamiento del punto medio: la clave k queda en el índice 4k.
function quebrar(claves: P[], amp: number): P[] {
  let pts = claves
  for (let k = 0; k < 2; k++) {
    const sig: P[] = [pts[0]!]
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1])
      sig.push([(a[0] + b[0]) / 2 + al(0.06 * largo), (a[1] + b[1]) / 2 + al(amp * largo)], b)
    }
    pts = sig
  }
  return pts
}
const alturaEn = (pts: P[], x: number) => {
  const i = Math.max(1, pts.findIndex(p => p[0] >= x))
  const [a, b] = [pts[i - 1]!, pts[i]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}

// Manto de nieve: todo lo que queda sobre y=0. La roca asoma en `muescas` (aristas) y la nieve baja en paños entre ellas.
function manto(muescas: [number, number][], ola: number, aspereza = 5, caida = 0) {
  const f = r() * 6
  const xs = [-60, ...muescas.map(m => m[0]), 1720]
  const base = (x: number) => {
    const k = xs.findIndex(v => v > x)
    const [a, b] = [xs[k - 1]!, xs[k]!]
    const panio = caida * Math.pow(Math.sin((Math.PI * (x - a)) / (b - a)), 1.6) * Math.min(1, (b - a) / 160)
    return panio + ola * (Math.sin(x / 150 + f) + 0.6 * Math.sin(x / 61 + f * 3) + 0.3 * Math.sin(x / 23 + f * 5))
  }
  const borde: P[] = []
  let i = 0
  for (let x = -60; x < 1680; ) {
    const muesca = muescas[i]
    if (muesca && x > muesca[0] - 26) {
      const [mx, h] = muesca
      const w = 10 + r() * 7
      const y0 = base(mx)
      borde.push([mx - w * 1.6, base(mx - w * 1.6)], [mx - w * 0.9, y0 - h * 0.3], [mx - w * 0.5, y0 - h * 0.45], [mx - w * 0.2, y0 - h * 0.85], [mx + al(2), y0 - h], [mx + w * 0.25, y0 - h * 0.7], [mx + w * 0.55, y0 - h * 0.5], [mx + w, y0 - h * 0.2], [mx + w * 1.6, base(mx + w * 1.6)])
      x = mx + w * 1.6 + 10
      i++
      continue
    }
    borde.push([x, base(x) + al(aspereza)])
    x += 11 + r() * 14
  }
  return `M-60 -1400H1720V0L${linea(borde.reverse())}Z`
}

// Cara en sombra a la izquierda de cada cumbre lejana; su cierre queda oculto tras el macizo y la bruma.
function sombras(claves: P[], pts: P[]) {
  let d = ''
  for (let k = 1; k < claves.length - 1; k++) {
    const [izq, cima, der] = [claves[k - 1]!, claves[k]!, claves[k + 1]!]
    if (!(cima[1] < izq[1] && cima[1] < der[1])) continue
    const alto = 900 - cima[1]
    const espolon = [0.15, 0.4, 1].map((t): P => [cima[0] + alto * 0.42 * t + al(3), cima[1] + t * alto])
    d += `M${linea(pts.slice(4 * (k - 1), 4 * k + 1))}L${linea(espolon)}L${izq[0] - (900 - izq[1]) * 0.6} 900Z`
  }
  return d
}

const LEJANA_K: P[] = [[-40, 600], [60, 570], [150, 588], [250, 536], [340, 566], [430, 548], [520, 576], [610, 520], [700, 556], [790, 536], [880, 572], [960, 512], [1050, 560], [1130, 548], [1210, 584], [1300, 556], [1400, 590], [1490, 560], [1640, 596]]
const LEJANA = quebrar(LEJANA_K, 0.07)
const SOMBRA_LEJANA = sombras(LEJANA_K, LEJANA)

const MACIZO: P[] = [[-40, 690], [0, 668], [50, 642], [90, 614], [130, 594], [160, 566], [190, 552], [222, 522], [245, 484], [262, 472], [282, 446], [300, 420], [318, 402], [330, 392], [344, 400], [352, 410], [362, 404], [372, 400], [392, 414], [410, 430], [432, 446], [452, 452], [470, 448], [490, 466], [505, 482], [540, 500], [575, 530], [610, 546], [650, 578], [700, 600], [760, 640], [820, 656], [880, 690], [940, 702], [1000, 700], [1060, 662], [1110, 642], [1150, 604], [1190, 586], [1225, 550], [1262, 530], [1290, 512], [1306, 520], [1318, 524], [1336, 514], [1350, 516], [1385, 540], [1430, 562], [1470, 590], [1520, 602], [1570, 630], [1640, 650]]
const CIMA = MACIZO[13]!

const ARISTAS: Record<string, P[]> = {
  borde: [[-40, 690], [-40, 900]],
  a5: [[222, 522], [206, 570], [184, 620], [176, 680], [136, 770], [92, 880]],
  a1: [[330, 392], [318, 448], [296, 506], [288, 560], [264, 612], [256, 680], [232, 760], [206, 880]],
  a2: [[372, 400], [386, 452], [414, 500], [420, 560], [452, 624], [466, 700], [506, 790], [532, 880]],
  a3: [[470, 448], [492, 500], [500, 560], [530, 620], [546, 690], [590, 780], [624, 880]],
  a4: [[575, 530], [598, 580], [604, 640], [640, 700], [660, 770], [716, 880]],
  b0: [[1000, 700], [982, 760], [962, 840], [952, 880]],
  b3: [[1190, 586], [1178, 640], [1160, 700], [1148, 760], [1112, 880]],
  b1: [[1290, 512], [1280, 560], [1262, 610], [1264, 670], [1240, 740], [1206, 880]],
  b2: [[1350, 516], [1364, 566], [1388, 610], [1392, 670], [1428, 750], [1468, 880]],
  fin: [[1640, 650], [1640, 900]],
}
const tramoMacizo = (a: P, b: P) => MACIZO.slice(MACIZO.indexOf(a), MACIZO.indexOf(b) + 1)
const cara = (a: string, b: string) => {
  const [ea, eb] = [ARISTAS[a]!, ARISTAS[b]!]
  const cresta = tramoMacizo(MACIZO.find(p => p[0] === ea[0]![0])!, MACIZO.find(p => p[0] === eb[0]![0])!)
  return `M${linea([...ea].reverse())}L${linea(cresta)}L${linea(eb)}Z`
}
const CARAS = [
  { d: cara('borde', 'a5') + cara('b0', 'b3'), fill: '#06051a', op: 0.5 },
  { d: cara('a5', 'a1') + cara('b3', 'b1'), fill: '#06051a', op: 0.36 },
  { d: cara('a3', 'a4'), fill: '#06051a', op: 0.22 },
  { d: cara('a1', 'a2') + cara('b1', 'b2') + cara('a4', 'b0'), fill: '#c3c8f0', op: 0.06 },
  { d: cara('a2', 'a3') + cara('b2', 'fin'), fill: '#c3c8f0', op: 0.13 },
]
const MUESCAS_MACIZO: [number, number][] = [[212, 46], [291, 64], [417, 58], [497, 44], [584, 38], [1182, 40], [1284, 56], [1357, 50]]
const MUESCAS_LEJANA: [number, number][] = [[268, 26], [628, 30], [806, 22], [978, 30], [1146, 22], [1318, 26], [1506, 22]]

const HX = 1300
const HY = 774
const CERCANA = quebrar([[-40, 860], [60, 830], [160, 806], [260, 788], [330, 782], [420, 786], [500, 806], [600, 836], [720, 856], [860, 866], [1000, 858], [1120, 828], [1200, 798], [1260, 776], [1340, 774], [1420, 790], [1520, 808], [1640, 824]], 0.025).map((p): P => (Math.abs(p[0] - HX) < 40 ? [p[0], HY] : p))

const CAPAS = [
  { id: 0, d: `M${linea(LEJANA)}V900H-40Z`, manto: manto(MUESCAS_LEJANA, 9, 4, 26), linea: (c: number) => 462 + 140 * c, nieve: '#d3d7ea', opN: 0.8 },
  { id: 1, d: `M${linea(MACIZO)}V900H-40Z`, manto: manto(MUESCAS_MACIZO, 10, 4, 52), linea: (c: number) => 360 + 290 * Math.pow(c, 0.9), nieve: '#dfe3f2', opN: 0.92 },
  { id: 2, d: `M${linea(CERCANA)}V1000H-40Z`, manto: manto([], 9, 1), linea: (c: number) => 700 + 300 * Math.max(0, c - 0.45), nieve: '#a9aec6', opN: 0.55 },
]

const SENDA: P[] = [[286, 752], [282, 712], [292, 676], [287, 642], [298, 606], [294, 574], [304, 540], [306, 506], [314, 474], [318, 446]]
const largos = SENDA.slice(1).map((p, i) => Math.hypot(p[0] - SENDA[i]![0], p[1] - SENDA[i]![1]))
const TOTAL = largos.reduce((a, b) => a + b, 0)
const KF_SENDA = SENDA.map((p, i) => {
  const pc = (100 * largos.slice(0, i).reduce((a, b) => a + b, 0)) / TOTAL
  const op = i === 0 || i === SENDA.length - 1 ? 0 : 1
  return `${+pc.toFixed(2)}%{transform:translate(${p[0]}px,${p[1]}px);opacity:${op}}`
}).join('')
const ANDINISTAS = [0, 0.23, 0.31, 0.62, 0.7].map(d => ({ d, en: SENDA[1 + Math.floor((1 - d) * (SENDA.length - 3))]! }))

const ARAUCARIAS = [[1214, 72], [1384, 62], [1456, 92]].map(([x, h]) => {
  const y = alturaEn(CERCANA, x!) + 4
  const w = h! * 0.36
  const pisos = [[0.74, 1], [0.84, 0.85], [0.93, 0.62], [1, 0.32]].map(([f, a]) => {
    const [py, pw] = [-h! * f!, w * a!]
    return `<path d="M0 ${py}Q${-pw * 0.6} ${py + 2} ${-pw} ${py - 6}M0 ${py}Q${pw * 0.6} ${py + 2} ${pw} ${py - 6}" fill="none" stroke="#05050a" stroke-width="2"/><ellipse cx="${-pw}" cy="${py - 7}" rx="${(pw * 0.32 + 2).toFixed(1)}" ry="3.6"/><ellipse cx="${pw}" cy="${py - 7}" rx="${(pw * 0.32 + 2).toFixed(1)}" ry="3.6"/>`
  })
  return `<g transform="translate(${x} ${y.toFixed(1)})"><path d="M-2.4 0L-1.1 ${-h!}H1.1L2.4 0Z"/>${pisos.join('')}<ellipse cy="${-h! - 5}" rx="${(w * 0.22).toFixed(1)}" ry="4"/></g>`
}).join('')

// Cara visible de la luna vista desde el hemisferio sur (girada 180°): mares, Copérnico y Tycho con sus rayos.
const MARES = [
  'M-39-4C-40-16-34-26-24-28C-14-31-4-27-4-18C-4-11-12-8-14-2C-16 4-8 8-4 13C0 19-6 24-14 22C-20 21-24 26-30 22C-37 16-38 6-39-4Z',
  'M0-18C1-24 10-24 13-19C15-15 13-11 16-9C21-11 26-7 25-1C29 2 32 8 30 14C28 19 22 18 21 13C19 10 16 13 13 13C10 12 11 7 13 4C8 4 3 0 4-6C5-10 0-13 0-18Z',
  'M26-14C27-19 34-19 35-14C36-9 32-7 29-8C27-9 26-11 26-14Z',
]
const LUNA = `<circle r="44" fill="url(#lunag)"/><g transform="rotate(180)"><g fill="#9a937f" fill-opacity=".42" filter="url(#suave)">${MARES.map(d => `<path d="${d}"/>`).join('')}</g><g fill="none" stroke="#fff8e6" stroke-opacity=".35" stroke-width=".8"><path d="M-2 30L-6 14M-2 30L8 16M-2 30L-16 26M-2 30L12 34"/></g><circle cx="-2" cy="30" r="2.2" fill="#fffaf0"/><circle cx="-14" cy="-2" r="2" fill="none" stroke="#fff6e0" stroke-opacity=".7"/><circle cx="-3" cy="-33" r="1.6" fill="#9a907a" fill-opacity=".5"/><circle cx="24" cy="24" r="2.4" fill="#9a907a" fill-opacity=".4"/><circle cx="-26" cy="30" r="1.8" fill="#9a907a" fill-opacity=".4"/></g>`

const ESQUINA = esquina('ind', 190)

const K_AURORA = 40 / 9

const unidadC = (v: number | null) => Math.min(1, Math.max(0, (v ?? 3) / 100))
const luzDe = (v: number | null) => (v === null ? 1 : Math.min(1, Math.max(0, 1 - v / 100)))

const nieveDe = (c: number) => {
  const h = 3 + c * 11
  return `M-6 6Q-6 ${-h} 20 ${-h}H226Q252 ${-h} 252 6Q236 ${8 + c * 6} 222 4Q200 ${10 + c * 8} 178 4Q130 ${7 + c * 4} 90 4Q60 ${9 + c * 7} 36 4Q14 ${7 + c * 5} -6 6Z`
}

export function cordillera(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const muestra = muestreada(s.contextoMs, ahoraMs)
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

  const c = unidadC(s.contexto)
  const cA = unidadC(antesC)
  const luz = luzDe(s.limite)
  const luzA = luzDe(antesL)

  const nieve = (i: number) => {
    const k = CAPAS[i]!
    if (cA !== c) reglas.push(muestra(`xc${i}`, p => `transform:translateY(${k.linea(mezcla(cA, c, p)).toFixed(1)}px)`))
    return `<g clip-path="url(#m${i})"><path class="xc${i}" d="${k.manto}" fill="${k.nieve}" fill-opacity="${k.opN}" style="transform:translateY(${k.linea(c).toFixed(1)}px)"/>`
  }
  const lejana = `<use href="#s0" fill="url(#gl)"/>${nieve(0)}<path d="${SOMBRA_LEJANA}" fill="#0c0b26" fill-opacity=".3"/></g>`
  const macizo = `<use href="#s1" fill="url(#gm)"/>${nieve(1)}${CARAS.map(f => `<path d="${f.d}" fill="${f.fill}" fill-opacity="${f.op}"/>`).join('')}</g>`
  const cercana = `<use href="#s2" fill="url(#gc)"/>${nieve(2)}</g>`

  const NC = COPOS.length
  const co = unionItems(NC, c, cA, c !== cA)
  if (co.total > co.desde) reglas.push(co.sale ? pasoC('xfo', 'opacity:1') : pasoC('xfi', 'opacity:0'))
  const coposHtml = COPOS.slice(0, co.total)
    .map((f, i) => {
      const copo = `<circle class="co" cx="${f.x}" cy="-20" r="${f.r}" style="--dx:${f.dx}px;${fase(f.dur, 1, f.d)}"/>`
      return i < co.desde ? copo : co.sale ? `<g class="xfo" opacity="0">${copo}</g>` : `<g class="xfi">${copo}</g>`
    })
    .join('')

  const estrellas = ESTRELLAS.map(e => {
    const dur = [5, 7, 9][e.c]!
    return `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase(dur, 2, e.d)}"/>`
  }).join('')

  const fugaz = (x: number, y: number, desfase: number) =>
    `<g class="fz" style="animation-delay:${retraso(desfase)}"><line x1="${x}" y1="${y}" x2="${x + 150}" y2="${y - 78}" stroke="url(#fzg)" stroke-width="2.6" stroke-linecap="round"/></g>`
  const estela = ev === 'fugaz' ? fugaz(1150, 130, 0.2) : ev === 'cometa' ? fugaz(1150, 120, 0.1) + fugaz(900, 200, 0.6) + fugaz(1350, 250, 1.1) : ''
  const ret = `style="animation-delay:${retraso()}"`
  const rayo =
    ev === 'rayo'
      ? `<polyline class="ra" ${ret} points="392,206 368,282 386,286 350,352 366,356 ${CIMA[0]},${CIMA[1] + 1}" fill="none" stroke="#f2f5ff" stroke-width="2.6" stroke-linejoin="round"/>` +
        `<g clip-path="url(#m1)"><g transform="translate(${CIMA[0] - 10} ${CIMA[1] + 22})"><g class="av" style="animation-delay:${retraso(0.3)}"><g filter="url(#polvo)" fill="#e8ebf5"><ellipse rx="13" ry="7"/><ellipse cx="-10" cy="7" rx="11" ry="7"/><ellipse cx="8" cy="9" rx="9" ry="6"/><ellipse cx="-4" cy="14" rx="12" ry="6"/></g></g></g></g>`
      : ''
  const destello = ev === 'rayo' ? `<rect class="fl" ${ret} width="1600" height="1000" fill="#c9d4ff"/>` : ''

  const opVentana = (v: number) => (0.1 + 0.9 * v).toFixed(4)
  if (luzA !== luz) reglas.push(pasoL('xl', `opacity:${opVentana(luzA)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))
  const ventana = (x: number) => `<circle cx="${x}" cy="-9" r="13" fill="url(#tibia)"/><rect x="${x - 3}" y="-12" width="6" height="6" fill="#ffd58a"/>`
  const luces = `<g class="xl" opacity="${opVentana(luz)}"><ellipse cy="5" rx="50" ry="8" fill="url(#tibia)" opacity=".55"/>${ventana(-14)}</g><g class="xt" opacity="${w1}">${ventana(14)}</g>`
  const refugio = `<g transform="translate(${HX} ${HY}) scale(1.1)"><rect x="12" y="-38" width="6" height="16" fill="#08070f"/><path d="M-24 6V-17H24V6Z" fill="#191725"/><path d="M-24-5H24M-24-11H24" stroke="#08070f" stroke-opacity=".55"/><rect x="-17" y="-12" width="6" height="6" fill="#08070f"/><rect x="11" y="-12" width="6" height="6" fill="#08070f"/><rect x="-4" y="-13" width="8" height="13" fill="#08070f"/><path d="M-30-15L0-37L30-15Z" fill="#0c0b15"/><path d="M-31-14.5L0-38.5L31-14.5L27.5-13.6L0-34.2L-27.5-13.6Z" fill="#d6daea" fill-opacity=".85"/>${ev === 'rayo' ? `<g class="pc" ${ret}>${luces}</g>` : luces}</g>`

  const andinistas =
    s.trabajando || hayTrabajo
      ? `<g class="xt" opacity="${w1}">${ANDINISTAS.map(({ d, en }) => `<g class="an" transform="translate(${en[0]} ${en[1]})" style="${fase(90, 1, d * 90)}"><circle r="4.5" fill="url(#frontal)"/><circle r="2.1" fill="#1a1830" fill-opacity=".55"/><circle r="1.1" fill="#ffe2a8"/></g>`).join('')}</g>`
      : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valorTexto = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="224" y="${y + 33}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="224" y="${y + 33}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const fila = (y: number, etiqueta: string, valor: string) =>
    `<rect x="0" y="${y}" width="246" height="48" rx="5" fill="url(#madera)" stroke="#2a190d" stroke-width="2"/>` +
    `<path d="M10 ${y + 15}C70 ${y + 11} 150 ${y + 19} 236 ${y + 14}M10 ${y + 33}C90 ${y + 37} 160 ${y + 29} 236 ${y + 35}" stroke="#2a190d" stroke-opacity=".28" stroke-width="1.2" fill="none"/>` +
    `<circle cx="9" cy="${y + 24}" r="2.2" fill="#2a190d"/><circle cx="237" cy="${y + 24}" r="2.2" fill="#2a190d"/>` +
    `<text x="22" y="${y + 30}" class="et">${etiqueta}</text>${valor}`
  const opNieve = (v: number) => Math.min(1, Math.max(0, (v - 0.08) * 400)).toFixed(3)
  if (cA !== c) reglas.push(pasoC('xd', `d:path("${nieveDe(cA)}")`), muestra('xn', p => `opacity:${opNieve(mezcla(cA, c, p))}`, 20))
  const nieveLetrero = Math.max(c, cA) > 0.07 ? `<g class="xn" opacity="${opNieve(c)}"><path class="xd" d="${nieveDe(c)}" fill="#e3e6f1" fill-opacity=".92"/></g>` : ''
  const letrero = `<g class="ind">
<rect x="58" y="96" width="11" height="400" fill="#3a2414"/><rect x="177" y="96" width="11" height="400" fill="#3a2414"/>
${fila(0, etq.contexto, valorTexto(0, s.contexto, s.contextoTxt, 0, fundeC))}${fila(52, etq.limite, valorTexto(52, s.limite, s.limiteTxt, 1, fundeL))}
${nieveLetrero}
</g>`

  if (luzA !== luz) reglas.push(pasoL('xm', `transform:translateX(${(88 * (luz - luzA)).toFixed(2)}px)`), pasoL('xh', `opacity:${(0.25 + 0.75 * luzA).toFixed(4)}`))
  const opAurora = (w: number) => (0.16 + 0.14 * w) / 0.3
  if (hayTrabajo) reglas.push(pasoT('xa', `opacity:${opAurora(w0).toFixed(4)}`))

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a16"/><stop offset=".5" stop-color="#121834"/><stop offset=".72" stop-color="#2b2550"/><stop offset=".9" stop-color="#4a3058"/><stop offset="1" stop-color="#5a3552"/></linearGradient>
<linearGradient id="gl" x1="0" y1="500" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4b4a7c"/><stop offset="1" stop-color="#3a3866"/></linearGradient>
<linearGradient id="gm" x1="0" y1="390" x2="0" y2="780" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#34335e"/><stop offset="1" stop-color="#1f1d3a"/></linearGradient>
<linearGradient id="gc" x1="0" y1="770" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#121120"/><stop offset="1" stop-color="#07070d"/></linearGradient>
<linearGradient id="bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d3b6a" stop-opacity="0"/><stop offset="1" stop-color="#3d3b6a" stop-opacity=".75"/></linearGradient>
<linearGradient id="bm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2a50" stop-opacity="0"/><stop offset=".45" stop-color="#2c2a50" stop-opacity=".5"/><stop offset=".75" stop-color="#2c2a50" stop-opacity=".85"/><stop offset="1" stop-color="#2c2a50" stop-opacity=".92"/></linearGradient>
<radialGradient id="jiron" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4a4878" stop-opacity=".4"/><stop offset="1" stop-color="#4a4878" stop-opacity="0"/></radialGradient>
<radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f6ecd2"/><stop offset="1" stop-color="#f6ecd2" stop-opacity="0"/></radialGradient>
<radialGradient id="tibia" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffc870" stop-opacity=".6"/><stop offset="1" stop-color="#ffc870" stop-opacity="0"/></radialGradient>
<radialGradient id="frontal" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd59a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></radialGradient>
<mask id="fase"><rect width="1600" height="1000" fill="#000"/><circle cx="1330" cy="170" r="44" fill="#fff"/><circle class="xm" cx="${(1330 - 88 * luz).toFixed(1)}" cy="170" r="46" fill="#000" filter="url(#terminador)"/></mask>
<radialGradient id="lunag" cx=".44" cy=".42" r=".6"><stop offset="0" stop-color="#fbf4e2"/><stop offset=".7" stop-color="#efe5ca"/><stop offset="1" stop-color="#d6c9a6"/></radialGradient>
<filter id="suave" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.1"/></filter><filter id="terminador" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.6"/></filter>
<linearGradient id="au" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5fd3b0" stop-opacity="0"/><stop offset=".5" stop-color="#5fd3b0" stop-opacity=".3"/><stop offset="1" stop-color="#8b7ae6" stop-opacity="0"/></linearGradient>
<linearGradient id="fzg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e472b"/><stop offset="1" stop-color="#4f311c"/></linearGradient>
<filter id="polvo" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3"/></filter>
${CAPAS.map(k => `<path id="s${k.id}" d="${k.d}"/><clipPath id="m${k.id}"><use href="#s${k.id}"/></clipPath>`).join('')}
</defs><style>
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.au{animation:au 40s ease-in-out infinite alternate}@keyframes au{from{transform:translateX(-140px)}to{transform:translateX(140px)}}
.jr{animation:jr 60s ease-in-out infinite alternate}@keyframes jr{from{transform:translateX(-90px)}to{transform:translateX(90px)}}
.co{fill:#fff;opacity:.85;animation-name:co;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes co{to{transform:translate(var(--dx),1060px)}}
.an{animation-name:an;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes an{${KF_SENDA}}
.fz{opacity:0;animation:fz 1.6s ease-out 1 forwards}@keyframes fz{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(-460px,240px)}}
.fl{opacity:0;animation:fl 1.4s 1}@keyframes fl{0%{opacity:0}10%{opacity:.18}20%{opacity:0}35%{opacity:.12}50%,100%{opacity:0}}
.ra{opacity:0;animation:ra 1.4s 1}@keyframes ra{0%{opacity:0}10%{opacity:1}20%{opacity:0}35%{opacity:.8}50%,100%{opacity:0}}
.av{opacity:0;animation:av 2.3s ease-in 1 forwards}@keyframes av{0%{opacity:0;transform:scale(.4)}12%{opacity:.9}100%{opacity:0;transform:translate(-74px,240px) scale(2.1)}}
.pc{animation:pc 2.2s 1 forwards}@keyframes pc{0%{opacity:1}6%{opacity:0}9%{opacity:1}13%,58%{opacity:0}70%,100%{opacity:1}}
.et{font-family:'Segoe UI',system-ui,sans-serif;font-size:14px;letter-spacing:1.5px;fill:#e6cfa6}.va{font-family:'Segoe UI',system-ui,sans-serif;font-size:24px;font-weight:700;fill:#fff3da;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
<g class="xa" opacity="${opAurora(w1).toFixed(4)}"><g class="au" style="${fase(80, K_AURORA, 0, 2)}"><path d="M-200 300C200 200 600 360 1000 250S1600 220 1800 300L1800 380C1400 320 1000 420 600 360S0 330-200 380Z" fill="url(#au)"/></g></g>
${estrellas}${estela}
<circle class="xh" cx="1330" cy="170" r="120" fill="url(#halo)" opacity="${(0.25 + 0.75 * luz).toFixed(4)}"/><g transform="translate(1330 170)"><circle r="44" fill="#22263b"/><g opacity=".08">${LUNA}</g></g><g mask="url(#fase)"><g transform="translate(1330 170)">${LUNA}</g></g>
${lejana}<rect y="540" width="1600" height="180" fill="url(#bl)"/>
${macizo}${andinistas}${rayo}<rect y="600" width="1600" height="300" fill="url(#bm)"/>
<g class="jr" style="${fase(120, 1, 0, 2)}" opacity=".7"><ellipse cx="520" cy="752" rx="230" ry="16" fill="url(#jiron)"/><ellipse cx="830" cy="728" rx="170" ry="11" fill="url(#jiron)"/><ellipse cx="1150" cy="744" rx="210" ry="14" fill="url(#jiron)"/></g>
${cercana}<g fill="#05050a">${ARAUCARIAS}</g>${refugio}${destello}${coposHtml}${letrero}
</svg>`
}
