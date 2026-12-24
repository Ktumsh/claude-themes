import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, cuadrilla, type Tarea } from './clawd.ts'
import { apretar, azar, compacto, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, type Estado } from './comun.ts'
import { ARBOL, BANCO_DER, BANCO_IZQ, JIRON, SUELO, SUPER, TECHO_DER, TECHO_IZQ } from './tormenta-relieve.ts'

const { r, n } = azar(6161)
const q = Math.round
const f1 = (v: number) => +v.toFixed(1)
const f2 = (v: number) => String(+v.toFixed(3))
type P = [number, number]
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const paso = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Nubes: borde en niveles de opacidad y luz en tonos, ambos difusos.
type Nube = { caja: number[]; masa: string[]; tonos: string[] }
const BORDE = [0.22, 0.36, 0.6, 1]
const BORDE_3 = [0.3, 0.55, 1]
const TECHO_COL = ['#0e1129', '#141836', '#1c2147', '#272e59', '#3b426f', '#646a96', '#a3a4c2']
const BANCO_COL = ['#141937', '#1d2349', '#2a315c', '#3f4774', '#5f658f', '#9294b4']
const NUBES: [string, Nube, string[], number][] = [
  ['S', SUPER, ['#171b3b', '#222850', '#313863', '#48507b', '#666c96', '#8b8eb3', '#bdbcd1'], 2],
  ['I', TECHO_IZQ, [...TECHO_COL.slice(0, 4), '#2f3764', '#454d7a'], 3],
  ['D', TECHO_DER, TECHO_COL, 3],
  ['J', JIRON, ['#141833', '#1c2246', '#293059'], 2],
  ['V', BANCO_IZQ, BANCO_COL, 2],
  ['W', BANCO_DER, BANCO_COL, 2],
]
const defNube = ([id, { caja: [x, y, w, h], masa, tonos }, col, s]: (typeof NUBES)[number]) => {
  const marco = `x="${x}" y="${y}" width="${w}" height="${h}"`
  return `<mask id="k${id}" maskUnits="userSpaceOnUse" ${marco}><g filter="url(#b${s})" fill="#fff">${masa.map((d, i) => `<path d="${d}" fill-opacity="${(masa.length === 3 ? BORDE_3 : BORDE)[i]}"/>`).join('')}</g></mask><g id="n${id}" mask="url(#k${id})"><rect ${marco} fill="${col[0]}"/><g filter="url(#b${s})">${tonos.map((d, i) => id === 'S' && i === 2 ? `<g fill="${col[3]}"><path id="rel" d="${d}"/></g>` : `<path d="${d}" fill="${col[i + 1]}"/>`).join('')}</g></g>`
}

// Granja en 3D simple: fachada hacia la luna, costado en sombra.
const pts = (p: P[]) => `M${p.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}`
const pol = (p: P[], c: string) => `<path d="${pts(p)}Z" fill="${c}"/>`
const recta = (...l: [P, P][]) => l.map(pts).join('')
type Cara = (a: number, y: number) => P
const vano = (F: Cara, a: number, b: number, y0: number, y1: number): P[] => [F(a, y0), F(a, y1), F(b, y1), F(b, y0)]
function casa([ox, oy]: P, { w, l, h, techo }: { w: number; l: number; h: number; techo: P[] }, [luz, costado, tejado, canto, zocalo]: string[], extra: (F: Cara, S: Cara) => string) {
  const K = (u: number, v: number, y: number): P => [ox + u * 0.86 - v * 0.94, oy - y - u * 0.12 - v * 0.07]
  const F: Cara = (u, y) => K(u, 0, y)
  const S: Cara = (v, y) => K(0, v, y)
  const perfil: P[] = [[0, h], ...techo, ...techo.filter(([u]) => u !== w / 2).map(([u, y]): P => [w - u, y]).reverse(), [w, h]]
  let s = pol([F(0, 0), ...perfil.map(([u, y]) => F(u, y)), F(w, 0)], luz!) + pol(vano(S, 0, l, 0, h), costado!) + `<path d="${pts(vano(F, 0, w, 0, 3))}Z${pts(vano(S, 0, l, 0, 3))}Z" fill="${zocalo}"/>` + extra(F, S)
  const lado: P[] = [[-2, h - 2.4], ...techo]
  const filo = (m: (u: number) => number) => lado.slice(1).map((b, i) => `${pts([K(m(lado[i]![0]), -2, lado[i]![1]), K(m(b[0]), -2, b[1]), K(m(b[0]), -2, b[1] - 2.4), K(m(lado[i]![0]), -2, lado[i]![1] - 2.4)])}Z`).join('')
  lado.slice(1).forEach((b, i) => (s += pol([K(lado[i]![0], -2, lado[i]![1]), K(b[0], -2, b[1]), K(b[0], l + 2, b[1]), K(lado[i]![0], l + 2, lado[i]![1])], i ? canto! : tejado!)))
  return s + `<path d="${filo(u => w - u)}" fill="#a9aecb"/><path d="${filo(u => u)}" fill="#7b81a6"/>`
}
const LUZ_CASA: string[] = []
const LUZ_TRABAJO: string[] = []
const GRANERO = casa([446, 698], { w: 50, l: 58, h: 27, techo: [[7, 42], [25, 52]] }, ['#7a3b45', '#371e33', '#3c4468', '#565f88', '#23243f'], (F, S) => {
  LUZ_TRABAJO.push(pts(vano(F, 21.8, 28.2, 31, 37.8)))
  return `<path d="${recta(...[5, 10, 15, 20, 25, 30, 35, 40, 45].map((u): [P, P] => [F(u, 3), F(u, u < 8 || u > 42 ? 27 : 40)]))}" stroke="#4d2536" stroke-width=".6"/><path d="${pts(vano(F, 14, 36, 0, 24))}Z${pts(vano(F, 20.5, 29.5, 30, 39))}Z" fill="#d5cfd8"/><path d="${pts(vano(F, 15.6, 24.4, 0, 22.4))}Z${pts(vano(F, 25.6, 34.4, 0, 22.4))}Z" fill="#5e2c3b"/><path d="${recta([F(15.6, 1), F(24.4, 22)], [F(24.4, 1), F(15.6, 22)], [F(25.6, 1), F(34.4, 22)], [F(34.4, 1), F(25.6, 22)])}" stroke="#d5cfd8" stroke-width="1.1"/><path d="${[vano(F, 21.8, 28.2, 31, 37.8), ...[12, 28, 44].map(a => vano(S, a, a + 6, 11, 19))].map(p => `${pts(p)}Z`).join('')}" fill="#1a1630"/>`
})
const HOGAR = casa([322, 700], { w: 34, l: 42, h: 19, techo: [[17, 36]] }, ['#a3a5c4', '#4b5079', '#2d3358', '#2d3358', '#2b2d4b'], (F, S) => {
  const [sala, puerta, altillo, a, b] = [vano(F, 6, 13, 7, 15), vano(F, 22, 27.5, 0, 13.5), vano(F, 14, 20, 24, 29), vano(S, 10, 15, 8, 14), vano(S, 27, 32, 8, 14)]
  LUZ_CASA.push(pts(sala), pts(a), pts(b))
  LUZ_TRABAJO.push(pts(altillo))
  return `<path d="${recta(...[5, 9, 13].map((y): [P, P] => [F(0, y), F(34, y)]))}" stroke="#7f83a8" stroke-width=".5"/><path d="${[vano(F, 5, 14, 6, 16), vano(F, 21, 28.5, 0, 14.5), vano(F, 13, 21, 23, 30)].map(p => `${pts(p)}Z`).join('')}" fill="#dcd9e2"/><path d="${[vano(S, 9, 16, 7, 15), vano(S, 26, 33, 7, 15)].map(p => `${pts(p)}Z`).join('')}" fill="#7b81a6"/><path d="${[sala, altillo, a, b].map(p => `${pts(p)}Z`).join('')}" fill="#262a4a"/>${pol(puerta, '#3b2a3f')}`
})
const CASAS = apretar(`${GRANERO}<path d="M305 665V652h7V666.5Z" fill="#6a4a5c"/><path d="M305 665V652h2.6V665.4Z" fill="#3a2a42"/><path d="M304 650.6h9V653h-9Z" fill="#8b90b4"/>${HOGAR}`)
const BUJE: P = [368, 599]
const ATRAS = apretar(`<path d="M357 679L366.4 601M379 679L369.6 601M365 679L368 601M359 661h18M361.2 641h13.6M363.4 623h9.2M359 661l15.8-20M377 661l-15.8-20M361.2 641l11.4-18M374.8 641l-11.4-18" fill="none" stroke="#1a1d38" stroke-width="1.3"/><path d="M368 599l17-3v8l-17 1Z" fill="#6a7099"/>
<path d="M478 691V635h22v56q-11 3-22 0Z" fill="#454b74"/><path d="M488 692V635h12v56q-6 1.6-12 1Z" fill="#666d97"/><path d="M495 691.6V635h5v56Z" fill="#9196b8"/><path d="M477 636q1-15 12-16q11 1 12 16q-12 3-24 0Z" fill="#5a618b"/><path d="M489 620q11 1 12 16q-4 1.4-8 1.6q2-12-4-17.6Z" fill="#a4a8c6"/><path d="M478 649q11 2.6 22 0M478 663q11 2.6 22 0M478 677q11 2.6 22 0" fill="none" stroke="#2d3258" stroke-width=".8"/>`)
const ASPAS = (() => {
  const una = (i: number) => {
    const [c, s] = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]
    return `${pts(([[-1, -3], [-3, -16.5], [3, -17.5], [1.2, -3]] as P[]).map(([x, y]) => [x * c - y * s, x * s + y * c]))}Z`
  }
  const doce = Array.from({ length: 12 }, (_, i) => una(i))
  return apretar(`<path d="${doce.filter((_, i) => i % 2).join('')}" fill="#8c92b6"/><path d="${doce.filter((_, i) => i % 2 === 0).join('')}" fill="#6a709a"/><circle r="2.4" fill="#1a1d38"/>`)
})()

// Pasto: macizos de hojas en tres tonos, vencidos por el viento.
const relativoEntero = (d: string) => compacto(d.replace(/-?[\d.]+/g, v => String(q(+v * 3)))).replace(/ -/g, '-')
function macizo(k: number, matas: [number, number, number][]) {
  const tonos = ['', '', '']
  for (const [cx, alto, ancho] of matas) {
    tonos[0] += `M${q(cx - ancho * 0.52)} -4Q${q(cx - ancho * 0.3)} ${q(-alto * 0.2)} ${cx} ${q(-alto * 0.24)}T${q(cx + ancho * 0.52)} -4Q${q(cx + ancho * 0.25)} 3 ${cx} 3T${q(cx - ancho * 0.52)} -4Z`
    for (let i = 0; i < k; i++) {
      const u = r() + r() - 1
      const [x, y] = [cx + u * ancho * 0.56, -5 * u * u + r() * 2.5]
      const h = alto * (0.45 + 0.65 * r()) * (1 - 0.55 * u * u)
      const dx = -h * (0.48 + (r() - 0.5) * 0.5) + u * ancho * 0.18
      const g = 1.3 + 1.3 * r()
      tonos[[0, 1, 0, 2, 1][i % 5]!] += `M${f1(x)} ${f1(y)}Q${f1(x - g * 1.5 + dx * 0.1)} ${f1(y - h * 0.5)} ${f1(x + dx)} ${f1(y - h)}Q${f1(x + g * 1.5 + dx * 0.25)} ${f1(y - h * 0.45)} ${f1(x)} ${f1(y)}Z`
    }
  }
  // Coordenadas enteras al triple: pesan menos que los decimales.
  return tonos.map((d, i) => `<path d="${relativoEntero(d)}" fill="${['#0c0f22', '#252c4d', '#4a5179'][i]}"/>`).join('')
}
const MACIZOS = [macizo(18, [[-52, 40, 56], [2, 58, 52], [54, 34, 58]]), macizo(18, [[-40, 60, 50], [24, 36, 64], [70, 48, 44]])]
const enVia = (x: number, y: number) => y > 800 && x > 1030 + (y - 850) * 1.9 && x < 1260 + (y - 850) * 2.1
const plantar = (l: [number, number, number][]) => l.sort((a, b) => a[1] - b[1]).map(([x, y, s], i) => `<use href="#g${i % 2}" transform="translate(${q(x)} ${q(y)})scale(${f2(+(s * (0.9 + ((i * 7) % 5) * 0.05)).toFixed(2))})"/>`).join('')
function hilera(k: number, x0: number, x1: number, y0: number, y1: number, s0: number, s1: number) {
  return Array.from({ length: k }, (_, i): [number, number, number] => {
    const y = n(y0, y1)
    return [x0 + ((x1 - x0) * (i + n(0.1, 0.9))) / k, y, s0 + ((s1 - s0) * (y - y0)) / (y1 - y0)]
  }).filter(([x, y, s]) => !enVia(x, y) && !enVia(x - 80 * s, y) && !enVia(x + 80 * s, y))
}
const PASTO_LEJOS = plantar([...hilera(4, 60, 250, 708, 740, 0.14, 0.24), ...hilera(5, -10, 330, 750, 800, 0.24, 0.42), ...hilera(3, 400, 640, 760, 806, 0.24, 0.4), ...hilera(6, 1120, 1610, 748, 772, 0.24, 0.34)])
const PASTO_PIE = plantar([[1352, 826, 0.42], [1398, 838, 0.5], [1440, 826, 0.4]])
const PASTO_MEDIO = plantar([...hilera(9, -20, 660, 835, 915, 0.5, 0.95), ...hilera(6, 1390, 1650, 900, 930, 0.65, 0.95)])
const PASTO_FRENTE = plantar([...hilera(12, -40, 780, 965, 1035, 1.1, 1.7), ...hilera(6, 1440, 1660, 945, 1035, 1.1, 1.7), ...hilera(4, 760, 1080, 990, 1035, 1.2, 1.6)])

const CERCA = (() => {
  const inclina = [0.02, -0.06, 0.1, -0.02, -0.16, 0.05, 0.04, -0.05]
  const postes = [1098, 1144, 1192, 1262, 1456, 1504, 1548, 1596].map((x, i) => ({ x, y: 774 + (i < 4 ? (x - 1098) * 0.13 : 8 - (x - 1456) * 0.02), h: [44, 41, 45, 50, 31, 43, 46, 42][i]!, t: inclina[i]! }))
  let [oscuro, claro, alambre] = ['', '', '']
  postes.forEach((p, i) => {
    const tx = p.t * p.h
    oscuro += `M${f1(p.x - 3.6)} ${f1(p.y + 3)}L${f1(p.x + tx - 3)} ${f1(p.y - p.h)}l6-1.6L${f1(p.x + 3.8)} ${f1(p.y + 3)}Z`
    claro += `M${f1(p.x + 0.4)} ${f1(p.y + 3)}L${f1(p.x + tx + 0.8)} ${f1(p.y - p.h - 1)}l2.2-.6L${f1(p.x + 3.8)} ${f1(p.y + 3)}Z`
    const b = postes[i + 1]
    if (!b || i === 3) return
    for (const k of [0.88, 0.58, 0.3]) if (i !== 4 || k < 0.8) alambre += `M${f1(p.x + tx * k)} ${f1(p.y - p.h * k)}Q${f1((p.x + b.x) / 2)} ${f1((p.y - p.h * k + b.y - b.h * k) / 2 + 4)} ${f1(b.x + b.t * b.h * k)} ${f1(b.y - b.h * k)}`
  })
  return apretar(`<path d="${alambre}" fill="none" stroke="#7a80a6" stroke-width=".9"/><path d="${oscuro}M1262 779h-11v2h11Z" fill="#1b1d38"/><path d="${claro}M1262 779h-11v.7h11Z" fill="#6b7098"/>`) + plantar(postes.map((p, i) => [p.x + (i % 2 ? 4 : -5), p.y + 4, 0.2 + (i % 3) * 0.03]))
})()

const ARBOLEDA = (() => {
  const g = azar(88)
  let d = 'M-40 724V711'
  for (let x = -40; x < 1650; ) {
    const w = q(g.n(9, 28))
    const h = q(g.n(2, 12) * (0.3 + 0.7 * Math.abs(Math.sin(x / 151 + 1) * Math.sin(x / 47))) + 1)
    d += `Q${q(x + w * g.n(0.1, 0.5))} ${q(710 - 1.9 * h)} ${x + w} ${q(712 - g.n(0, 1.2) * h)}`
    x += w
  }
  return compacto(d + 'V750H-40Z')
})()
const LUNA: P = [1255, 246]
const ESTRELLAS = (() => {
  const g = azar(4021)
  const p = (k: number) => compacto(Array.from({ length: k }, () => `M${q(g.n(700, 1600))} ${q(g.n(6, 480))}h.1`).join(''))
  return `<path d="${p(50)}" stroke-width="1.6"/><path d="${p(18)}" stroke-width="2.8"/>`
})()
const DESTELLOS = (() => {
  const g = azar(515)
  let d = ''
  for (let y = 846; y < 1010; y += g.n(5, 10)) {
    const k = (y - 846) / 160
    for (let j = g.r() < 0.45 ? 2 : 1; j--; ) {
      const w = q(g.n(4, 16 + 16 * k))
      d += `M${q(LUNA[0] + (g.r() + g.r() - 1) * (24 + 40 * k) - w / 2)} ${q(y)}q${f1(w / 2)} ${f1(-1 - k)} ${w} 0q${f1(-w / 2)} ${f1(1 + k)} ${-w} 0`
    }
  }
  return compacto(d)
})()
// Cortina lejana: haces de lluvia superpuestos, cada uno con su inclinación.
const VELOS = (() => {
  const g = azar(303)
  const haz = (x: number, w: number, d: number, o: number) => `<path transform="translate(${q(x)} 505)skewX(${f1(-Math.atan(d / 207) * 57.3)})" d="M0 0H${q(w)}V207H0Z" opacity="${f2(o)}"/>`
  return ([[-260, 520, 0.9], [-40, 420, 0.9], [160, 420, 0.9], [330, 400, 0.85], [520, 330, 0.65], [680, 260, 0.3]] as const).map(([x, w, o]) => {
    const d = g.n(44, 84)
    return haz(x, w, d, o) + haz(x + w * g.n(0.2, 0.5), w * 0.3, d, o * 0.6)
  }).join('')
})()

// Lluvia cercana: gotas verticales en un mosaico de W x H que se repite al caer; el grupo la inclina.
const [LW, LH] = [1050, 860]
const GOTAS = (() => {
  const g = azar(1207)
  const p = (k: number, a: number, b: number) => compacto(Array.from({ length: k }, () => `M${q(g.n(0, LW))} ${q(g.n(0, LH))}v${q(g.n(a, b))}`).join(''))
  return { lejos: Array.from({ length: 5 }, () => p(50, 8, 24)), cerca: Array.from({ length: 5 }, () => p(24, 22, 56)) }
})()
const mosaico = (id: string) => [-1130, -270, 590].map(y => `<use href="#${id}" x="-250" y="${y}"/><use href="#${id}" x="${LW - 250}" y="${y}"/>`).join('')

const ANILLOS: [number, number, number, number, number][] = [[1236, 956, 14, 1.4, 0], [1296, 886, 10, 1.9, 0.7], [1414, 970, 13, 1.65, 1.1], [1486, 861, 9, 1.4, 0.5], [352, 906, 12, 1.9, 1.3], [430, 914, 11, 1.65, 0.2]]

const RAYO_PTS: P[] = [[452, 300]]
const g2 = azar(2718)
for (let i = 1; i <= 13; i++) {
  const [px] = RAYO_PTS[i - 1]!
  const t = i / 13
  RAYO_PTS.push(i === 13 ? [BUJE[0], BUJE[1] - 17] : [px + g2.n(-26, 18) + (BUJE[0] - px) * 0.14, 300 + t * (BUJE[1] - 317) + g2.n(-6, 6)])
}
function quebrada(p: P[], w0: number, w1: number, nace = 0.1) {
  const lado = (s: number) => p.map(([x, y], i): P => [x + (s * (w0 + ((w1 - w0) * i) / (p.length - 1)) * Math.min(1, (i + 0.15) / nace)) / 2, y])
  return `${pts([...lado(1), ...lado(-1).reverse()])}Z`
}
const RAYO = compacto(quebrada(RAYO_PTS, 5, 2.4, 3))
const RAMAS_RAYO = compacto([2, 5, 7, 10].map((v, j) => {
  const dir = j % 2 ? -1 : 1
  const l: P[] = [RAYO_PTS[v]!]
  for (let i = 0; i < 4 - (j >> 1); i++) l.push([l[i]![0] + dir * g2.n(12, 30), l[i]![1] + g2.n(12, 30)])
  return quebrada(l, 2, 0.4)
}).join(''))
const HACES = [[-30, 2.2, 0.6], [-20, 3.4, 1], [-11, 1.6, 0.6], [-3, 4, 0.9], [8, 2.2, 0.75], [17, 2.8, 0.55]].map(([a, g, o]) => {
  const t = Math.tan((g! * Math.PI) / 180)
  return `<path transform="rotate(${a})" d="M0 0L${-q(800 * t)} 800L${q(860 * t)} 800Z" fill-opacity="${o}"/>`
}).join('')
// Arcoíris lunar frente a la lluvia: nace en la loma y se pierde hacia la cima, en cuñas anidadas.
const ARCO: P = [560, 985]
const RA = 533
const ARCO_STOPS = [[0.78, '#dfe6ff', 0], [0.86, '#dfe6ff', 0.08], [0.875, '#cbc3f2', 0.16], [0.888, '#bcd6f7', 0.34], [0.9, '#e4f4e8', 0.44], [0.912, '#fbf4d8', 0.44], [0.924, '#f7d4c6', 0.32], [0.937, '#f7d4c6', 0], [0.955, '#03050a', 0.08], [1, '#03050a', 0]] as const
const ARCO_DEFS = `<radialGradient id="arco" cx="${ARCO[0]}" cy="${ARCO[1]}" r="${RA}" gradientUnits="userSpaceOnUse">${ARCO_STOPS.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`
const caidaArco = (g: number) => (g <= 52 ? 1 : 0.5 * (1 + Math.cos((Math.PI * Math.min(48, g - 52)) / 48)))
const TRAMOS_ARCO = Array.from({ length: 16 }, (_, k) => {
  const [a0, a1] = [33, 52 + 3 * k].map(g => (g * Math.PI) / 180) as [number, number]
  const pt = (R: number, a: number) => `${f1(ARCO[0] - R * Math.cos(a))} ${f1(ARCO[1] - R * Math.sin(a))}`
  return `<path d="M${pt(RA, a0)}A${RA} ${RA} 0 0 1 ${pt(RA, a1)}L${pt(416, a1)}A416 416 0 0 0 ${pt(416, a0)}Z" fill-opacity="${f2(caidaArco(52 + 3 * k) - caidaArco(55 + 3 * k))}"/>`
}).join('')

// Letrero: cerca de madera con dos pluviómetros de vidrio; el agua marca el valor.
const tabla = (y: number, h: number, dx: number) =>
  `<path d="M${dx - 4} ${y + 1}L${dx + 249} ${y - 1}l1.6 5-1.8 6 2 ${h - 16}-1 5L${dx - 3} ${y + h}l-2-7 1.6-8-1.4-9Z" fill="#6f6a7c"/><path d="M${dx - 4} ${y + 1}L${dx + 249} ${y - 1}l.6 2.4L${dx - 3.6} ${y + 3.6}Z" fill="#b3afc0"/><path d="M${dx - 3} ${y + h}l-.8-3.6L${dx + 248} ${y + h - 5}l-.3 2.6Z" fill="#3b3850"/><path d="M${dx + 2} ${y + h * 0.36}q60 4 112-1t130 2M${dx + 30} ${y + h * 0.7}q50-5 96 0t106-2" fill="none" stroke="#5a5569"/>`
const poste = (x: number) => `<path d="M${x - 8} 244L${x - 7} 36l6-4 8 3L${x + 8} 244Z" fill="#37344b"/><path d="M${x + 1} 244V33l6 2.4L${x + 8} 244Z" fill="#777288"/><path d="M${x - 7} 36l6-4 8 3-6 2.6Z" fill="#b3afc0"/>`
const MADERA_LETRERO = apretar(poste(8) + poste(238) + tabla(58, 38, 0) + tabla(104, 52, 3))
const PIE_LETRERO = plantar([[8, 247, 0.62], [240, 248, 0.62], [124, 262, 0.5]])
const TUBO_ATRAS = apretar(`<path d="M-20 26h40l-6 11v4h-28v-4Z" fill="#8d92b2"/><path d="M4 26h16l-6 11v4H4Z" fill="#c9cbdd"/><path d="M-20 26h40l-1 2.4h-38Z" fill="#e6e4ee"/><path d="M-14 41h28v113q-14 5-28 0Z" fill="#0f1430" fill-opacity=".72"/>`)
const TUBO_DELANTE = apretar(`<path d="M-10 43h4v108h-4Z" fill="#fff" fill-opacity=".28"/><path d="M11 43h2v110h-2Z" fill="#fff" fill-opacity=".22"/><path d="${Array.from({ length: 11 }, (_, j) => `M14 ${f1(150 - j * 10.8)}h${j % 5 ? -5 : -9}`).join('')}" stroke="#e8ebf6" stroke-width="1.1" stroke-opacity=".8"/><path d="M-18 152h36l2 9h-40Z" fill="#6d7296"/><path d="M4 152h14l2 9H5Z" fill="#b9bcd3"/><path d="M-17 94h34v5h-34Z" fill="#555a80"/><path d="M3 94h14v5H3Z" fill="#a4a8c4"/>`)
const nivel = (v: number | null) => unidad(v, 0)
const yAgua = (v: number | null) => f1((1 - nivel(v)) * 108)
function pluviometro(x: number, etiqueta: string, v: number | null, txtAntes: number | null, i: number, funde: boolean) {
  const cruce = funde && pct(v) !== pct(txtAntes)
  return `<g transform="translate(${x})"><use href="#ta"/><g clip-path="url(#tb)"><g class="xn${i}" style="transform:translateY(${yAgua(v)}px)"><path d="M-14 42h28v116h-28Z" fill="url(#ag)"/><path d="M-14 42q7-2.4 14 0t14 0v3h-28Z" fill="#eaf0ff" fill-opacity=".85"/></g></g><use href="#td"/><text x="58" y="82" class="me">${etiqueta}</text><text x="58" y="142" class="mv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="58" y="142" class="mv xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}</g>`
}
const ESQUINA = esquina('ind', 206)

const K_NUBE = 2.6
const K_LLUVIA = 1.15
const K_VIENTO = 2
const K_RELAMPAGO = 1.4

const grad = (id: string, tipo: string, paradas: [number, string, number?][]) => `<${tipo.split(' ')[0]} id="${id}"${tipo.includes(' ') ? tipo.slice(tipo.indexOf(' ')) : ''}>${paradas.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</${tipo.split(' ')[0]}>`
const V = (y0: number, y1: number) => `linearGradient x1="0" y1="${y0}" x2="0" y2="${y1}" gradientUnits="userSpaceOnUse"`
const difuso = (id: string, s: number, m = 5) => `<filter id="${id}" color-interpolation-filters="sRGB" x="-${m}%" y="-${m * 2}%" width="${100 + 2 * m}%" height="${100 + 4 * m}%"><feGaussianBlur stdDeviation="${s}"/></filter>`
const DEFS_FIJOS =
  grad('cielo', V(0, 720), [[0, '#090c22'], [0.4, '#1a2148'], [0.72, '#46507f'], [0.9, '#8a8db3'], [1, '#b9b1c6']]) +
  grad('tapa', V(0, 620), [[0, '#05071a', 0.9], [0.6, '#12163a', 0.55], [1, '#1c2145', 0]]) +
  grad('halo', 'radialGradient', [[0, '#f6ecdc', 0.6], [0.12, '#d9d3e2', 0.34], [0.32, '#a9a9cf', 0.15], [0.62, '#8a8ec0', 0.05], [1, '#8a8ec0', 0]]) +
  grad('hf', 'radialGradient', [[0, '#b9bdf0', 0.6], [0.35, '#8b90d6', 0.25], [1, '#7078c4', 0]]) +
  grad('fg', 'radialGradient', [[0, '#eef0ff', 0.9], [0.22, '#b9c0f6', 0.6], [0.55, '#7f88de', 0.24], [1, '#6f78d0', 0]]) +
  grad('fr', 'radialGradient cx="330" cy="330" r="330" gradientUnits="userSpaceOnUse"', [[0, '#fff'], [0.3, '#dfe4ff', 0.85], [0.7, '#a9b2f4', 0.35], [1, '#8f9ae8', 0]]) +
  grad('velo', 'linearGradient', [[0, '#232950', 0], [0.3, '#20264b', 0.75], [0.55, '#20264b', 0.85], [1, '#2a3058', 0]]) +
  grad('campo', V(670, 1000), [[0, '#2b3055'], [0.25, '#1c2140'], [1, '#0b0d1f']]) +
  grad('h1', V(670, 1000), [[0, '#434a72'], [0.3, '#2b3256'], [1, '#181d3a']]) +
  grad('h2', V(670, 1000), [[0, '#6d7298'], [0.3, '#454c74'], [1, '#2b3158']]) +
  grad('lodo', V(690, 1000), [[0, '#4a4562'], [0.4, '#2c2639'], [1, '#17121f']]) +
  grad('charco', V(690, 1010), [[0, '#b9b3cb'], [0.35, '#8488ae'], [0.75, '#4b5383'], [1, '#333b69']]) +
  grad('tibia', 'radialGradient', [[0, '#ffc56e', 0.62], [0.3, '#f0ae62', 0.34], [0.65, '#d9935a', 0.1], [1, '#d9935a', 0]]) +
  grad('bruma', V(600, 730), [[0, '#c9bfce', 0], [0.7, '#c9bfce', 0.42], [1, '#c9bfce', 0]]) +
  grad('ag', V(42, 158), [[0, '#a9b9e8', 0.85], [1, '#5a6cb0', 0.9]]) +
  defsLuna('#fbf3e4', '#e2d9d6') +
  difuso('b2', 2) + difuso('b3', 3) + difuso('s5', 4) + difuso('s9', 9, 10) +
  NUBES.map(defNube).join('') +
  `<clipPath id="cF"><path id="campo1" d="${SUELO.campo}"/></clipPath>` +
  [SUELO.agua0, SUELO.agua1, SUELO.agua2].map((d, i) => `<clipPath id="ca${i}"><path id="a${i}" d="${d}"/></clipPath>`).join('') +
  `<path id="luces" d="${DESTELLOS}"/>` +
  MACIZOS.map((m, i) => `<g id="g${i}" transform="scale(.333)">${m}</g>`).join('') +
  `<g id="ta">${TUBO_ATRAS}</g><g id="td">${TUBO_DELANTE}</g><clipPath id="tb"><path d="M-14 41h28v113q-14 5-28 0Z"/></clipPath>`

const CSS_FIJO = `.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:translateX(-7px)}to{transform:translateX(7px)}}
.rl{animation-name:rl;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes rl{to{transform:translateY(${LH}px)}}
.ar{transform-origin:1392px 812px;animation-name:ar;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ar{from{transform:rotate(-.9deg)}to{transform:rotate(.7deg)}}
.pa{animation-name:pa;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pa{from{transform:skewX(-2.4deg)}to{transform:skewX(2.4deg)}}
.ri2{fill:none;stroke:#c3cbec;stroke-width:1;animation-name:ri2;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes ri2{0%{transform:scale(.15);opacity:0}10%{opacity:.8}100%{transform:scale(1.4);opacity:0}}
.mo{animation-name:mo;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes mo{to{transform:rotate(360deg)}}
.dl{opacity:0;animation-name:dl;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes dl{0%,86%,100%{opacity:0}87.5%{opacity:.9}89%{opacity:.2}90.5%{opacity:.7}94%{opacity:0}}
.me{font:700 11px 'Segoe UI',system-ui,sans-serif;letter-spacing:.6px;fill:#1f1c30;text-anchor:middle}.mv{font:800 29px 'Segoe UI',system-ui,sans-serif;fill:#1c192c;text-anchor:middle}`
const CSS_EVENTO: Record<string, string> = {
  fugaz: '.fb{opacity:0;animation:fb 1.7s 1 forwards}@keyframes fb{0%{opacity:0}5%{opacity:.9}11%{opacity:.15}19%{opacity:.75}30%{opacity:.3}44%{opacity:.5}100%{opacity:0}}',
  rayo: '.pc{animation:pc 2.4s 1 forwards}@keyframes pc{0%{opacity:1}5%{opacity:0}8%{opacity:1}12%,64%{opacity:0}76%,100%{opacity:1}}.ro{opacity:0;animation:ro 2.4s 1 forwards}@keyframes ro{0%{opacity:0}4%{opacity:.3}9%{opacity:.05}14%{opacity:.24}24%{opacity:.09}45%{opacity:.03}100%{opacity:0}}.rb{opacity:0;animation:rb 2.4s 1 forwards}@keyframes rb{0%{opacity:0}3%{opacity:1}9%{opacity:.2}13%{opacity:1}40%{opacity:.85}55%{opacity:.25}62%,100%{opacity:0}}.ri{opacity:0;animation:ri 2.4s 1 forwards}@keyframes ri{0%{opacity:0}4%{opacity:1}35%{opacity:.7}100%{opacity:0}}',
  cometa: '.cb{animation:cb 2.9s 1 forwards}@keyframes cb{0%{transform:none;animation-timing-function:cubic-bezier(.3,0,.2,1)}35%,62%{transform:translate(-120px,-12px);animation-timing-function:cubic-bezier(.5,0,.4,1)}100%{transform:none}}.cc{animation:cc 2.9s 1 forwards}@keyframes cc{0%{transform:none;animation-timing-function:cubic-bezier(.3,0,.2,1)}35%,62%{transform:translate(130px,-8px);animation-timing-function:cubic-bezier(.5,0,.4,1)}100%{transform:none}}.cg{opacity:0;animation:cg 2.9s 1 forwards}@keyframes cg{0%{opacity:0}32%,62%{opacity:1}100%{opacity:0}}.cz{animation:cz 2.9s ease-in-out 1 forwards}@keyframes cz{from{transform:rotate(-10deg)}to{transform:rotate(12deg)}}',
  compacta: '.fa{opacity:0;transform-origin:0 712px;animation:fa 3.5s 1 both}@keyframes fa{0%{opacity:0;transform:none;animation-timing-function:cubic-bezier(.4,0,.6,1)}12%{opacity:1}43%{opacity:.8}85%,100%{opacity:0;transform:translate(60px,0) scale(.4)}}',
  envio: '.ab{opacity:0;animation:ab 3s ease-in-out 1 both}@keyframes ab{0%{opacity:0}34%,62%{opacity:1}100%{opacity:0}}',
}

const U = 3.2
const UA = 2.3
const REPOSO: P = [1221, 796]
const LEJOS: P = [1322, 802]
const GANCHO: P = [1251, 780]
const D_TAREA = 10
const TAREA = recorrido('kt', [[0, ...REPOSO, -1], [0.04, ...REPOSO, 1], [0.1, ...REPOSO, 1], [0.33, ...LEJOS, 1], [0.45, ...LEJOS, 0], [0.49, ...LEJOS, 1], [0.6, ...LEJOS, -1], [0.83, ...REPOSO, -1], [0.85, ...REPOSO, 1], [0.93, ...REPOSO, -1], [1, ...REPOSO, -1]], D_TAREA)
// Farol respecto de Clawd, halo y brazo según la fase (mismas claves que .kl, .kg y .ka).
const tramo = (pts: number[][], f: number) => {
  const k = pts.findIndex(q => q[0]! > f)
  const b = pts[k < 0 ? pts.length - 1 : k]!
  const a = pts[k <= 0 ? 0 : k - 1]!
  const u = b[0] === a[0] ? 0 : (f - a[0]!) / (b[0]! - a[0]!)
  return a.slice(1).map((v, i) => +(v + (b[i + 1]! - v) * u).toFixed(2))
}
const G = [GANCHO[0] - REPOSO[0], GANCHO[1] - REPOSO[1]]
const FAROL_FASES = [[0, ...G, 1, 0], [0.05, ...G, 1, 0], [0.09, 24, -16, 1, 0], [0.35, 24, -16, 1, 0.1], [0.39, 26, -34, 1.35, 1], [0.55, 26, -34, 1.35, 1], [0.59, 24, -16, 1, 0.1], [0.86, 24, -16, 1, 0], [0.9, ...G, 1, 0], [1, ...G, 1, 0]]
const EN_GANCHO = `translate(${GANCHO[0] - REPOSO[0]}px,${GANCHO[1] - REPOSO[1]}px)`
const CSS_TAREA =
  TAREA.css +
  `.kl{animation:kl ${D_TAREA}s linear infinite}@keyframes kl{0%,4.9%{opacity:0}5%,90%{opacity:1}90.1%,100%{opacity:0}0%,5%{transform:${EN_GANCHO}}9%,35%{transform:translate(24px,-16px)}39%,55%{transform:translate(26px,-34px)}59%,86%{transform:translate(24px,-16px)}90%,100%{transform:${EN_GANCHO}}}` +
  `.kgc{animation:kgc ${D_TAREA}s linear infinite}@keyframes kgc{0%,4.9%{opacity:1}5%,90%{opacity:0}90.1%,100%{opacity:1}}` +
  `.ka{opacity:0;animation:ka ${D_TAREA}s linear infinite}@keyframes ka{0%,34.9%{opacity:0;transform:scaleY(.1)}35%{opacity:1;transform:scaleY(.1)}39%,55%{transform:none}59%{opacity:1;transform:scaleY(.1)}59.1%,100%{opacity:0;transform:scaleY(.1)}}` +
  `.kg{animation:kg ${D_TAREA}s linear infinite}@keyframes kg{0%,35%,59%,100%{transform:none}39%,55%{transform:scale(1.35)}}`
const SALIDA = 1690
const LUZ = '<g transform="translate(24 5.4)scale(.46)"><use href="#kfh" opacity=".8"/><use href="#kf"/></g>'
const PUNTAL = '<path d="M-3.4-6L-2-5.2L-10 10.4L-11.6 9.8Z" fill="#a37848"/><path d="M-2.6-5.5L-2-5.2L-10 10.4L-10.8 10.1Z" fill="#6d4c2c"/>'
const TAREAS: Tarea[] = [
  {
    sitio: [1327, 887],
    ciclo: 3.4,
    cabeza: [-15.5, -16.9],
    carga: LUZ,
    faena: LUZ,
    mano: '<g class="wa yb0"><g id="yt0"><path d="M-6.6 3.6Q-3.2-1.6 .2 3.6" fill="none" stroke="#8a93a8" stroke-width=".7"/><path d="M-7.2 3.4H.8L-.2 9.8H-6.2Z" fill="#8d97ae"/><path d="M-2 3.4H.8L-.2 9.8H-2.6Z" fill="#59627a"/><path d="M-7.4 3H1V4.4H-7.4Z" fill="#c3ccdf"/></g></g>',
    efecto: '<g class="wb yb0" opacity="0" fill="#a9c1ea"><path d="M-9-3C-13-8-18-7.6-22-3C-19-5-16.4-5-13.6-1.6C-12-.4-10-1-9-3Z"/><path d="M-20-7.6h1.2v1.4H-20zM-24.4-5h1.3v1.5h-1.3zM-15.6-9h1.1v1.3h-1.1z"/></g><path class="wc yb0" opacity="0" d="M-12 13.6Q-5 11.6 2 13.6M-9 14.8Q-5 13.8-1 14.8" fill="none" stroke="#a9c1ea" stroke-width=".7" stroke-linecap="round"/>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,6%,94%,100%{transform:none}22%,32%{transform:translateX(-1.6px)rotate(-10deg)}50%{transform:translateX(1px)rotate(6deg)}60%,68%{transform:translateX(-1px)rotate(-5deg)}}.wa{animation-name:wa;transform-origin:-1px 5px}@keyframes wa{0%,6%,94%,100%{transform:none}22%{transform:translate(-3px,2.6px)rotate(-48deg)}32%{transform:translate(-3px,1.6px)rotate(-8deg)}50%{transform:translate(1px,-4px)rotate(14deg)}60%,70%{transform:translate(-4px,-7px)rotate(-98deg)}}.wb{animation-name:wb}@keyframes wb{0%,55%{opacity:0;transform:translate(5px,1px)scale(.6)}61%{opacity:1;transform:none}80%{opacity:.9;transform:translate(-7px,9px)}86%,100%{opacity:0;transform:translate(-8px,14px)}}.wc{animation-name:wc;transform-origin:-5px 14px}@keyframes wc{0%,16%{opacity:0;transform:scale(.4)}24%{opacity:.9;transform:none}42%,100%{opacity:0;transform:scale(1.5)}}',
  },
  {
    sitio: [1483, 799],
    ciclo: 2,
    cabeza: [15.3, -11.6],
    carga: PUNTAL,
    faena: PUNTAL,
    mano: '<g class="wd yb1"><g id="yt1" transform="translate(1 5)rotate(74)"><path d="M1.4-.5H-8V.5H1.4Z" fill="#a37848"/><path d="M-11-2.8H-7V2.8H-11Z" fill="#c9a06c"/><path d="M-11 1.6H-7V2.8H-11Z" fill="#7d5a34"/></g></g>',
    efecto: '<path class="we yb1" opacity="0" d="M-4.6-5.4L-6.8-7M-5-3.2L-7.8-3.4M-3.4-7L-4-9.4" stroke="#ffe1a0" stroke-width=".8" stroke-linecap="round"/>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,8%,80%,100%{transform:none}34%{transform:translateX(1.2px)rotate(8deg)}48%,58%{transform:translateX(-1px)rotate(-7deg)}}.wd{animation-name:wd;transform-origin:1px 5px}@keyframes wd{0%,8%,80%,100%{transform:none}34%{transform:rotate(58deg);animation-timing-function:ease-in}48%{transform:rotate(-6deg)}56%{transform:rotate(4deg)}}.we{animation-name:we;transform-origin:-3px -4px}@keyframes we{0%,47%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:none}62%,100%{opacity:0;transform:scale(1.4)}}',
  },
  {
    sitio: [1578, 874],
    ciclo: 5.4,
    mano: '<g class="wf yb2"><g id="yt2"><path d="M1 5Q-9-22-24-54" fill="none" stroke="#c3ccdf" stroke-width=".4"/><g transform="translate(-10-26)"><path d="M-14-28C-10-26-13-22-9.4-20.6C-7-19.6-8-16.6-5.6-15.4" fill="none" stroke="#e6d3a8" stroke-width=".5"/><path d="M-12-25.6l2.4-.6-.6 2.4zM-9.6-20.6l2.4-.4-.8 2.2zM-7.4-17.4l2.4-.6-.6 2.4z" fill="#e6b04c"/><path d="M-18.4-42.4L-11.4-37.6L-14-28L-21-34.6Z" fill="#d9493f"/><path d="M-18.4-42.4L-11.4-37.6L-21-34.6Z" fill="#f0cf86"/><path d="M-18.4-42.4L-14-28M-11.4-37.6L-21-34.6" stroke="#6b2a2a" stroke-width=".4"/></g><path d="M-.8 4H2.4V6.4H-.8Z" fill="#a37848"/></g></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,10%,48%,92%,100%{transform:none}24%,34%{transform:translateX(-2px)rotate(-6deg)}58%{transform:translateX(1.4px)rotate(7deg)}68%{transform:translateX(.4px)}78%{transform:translateX(1.6px)rotate(8deg)}}.wf{animation-name:wf;transform-origin:1px 5px}@keyframes wf{0%,100%{transform:none}20%{transform:rotate(-7deg)scale(1.03)}34%{transform:rotate(-3deg)}48%{transform:rotate(-8deg)}62%{transform:rotate(5deg)scale(.96)}80%{transform:rotate(9deg)scale(.98)}}',
  },
]
const CSS_TROPIEZO =
  `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}6%{transform:translateY(-9px) scale(.95,1.06);animation-timing-function:cubic-bezier(.5,0,.9,.6)}15%{transform:translate(-3px,8px) scale(1.12,.76)}21%,64%{transform:translate(-3px,6px) scale(1.06,.84)}64%{animation-timing-function:ease-out}78%{transform:translateY(-4px) scale(.97,1.04)}90%,100%{transform:none}}` +
  `.kxp{opacity:0;animation:kxp .9s 1 both}@keyframes kxp{0%{opacity:0;transform:none;animation-timing-function:cubic-bezier(.2,.6,.4,1)}8%{opacity:.95}45%{transform:translate(calc(var(--x)*.6),var(--y));animation-timing-function:cubic-bezier(.6,0,.9,.5)}100%{opacity:0;transform:translate(var(--x),3px)}}` +
  `.kxm{opacity:0;animation:kxm 2.6s ease-out 1 both}@keyframes kxm{0%,13%{opacity:0;transform:scale(.3,.5)}18%,72%{opacity:1;transform:none}88%,100%{opacity:0}}`
const CSS_FAROL = `.kp{animation:kp 1.3s ease-in-out infinite alternate}@keyframes kp{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}`
const GOTAS_K = [[-48, -14, 1.6, 0], [-40, -22, 2, 1], [-31, -17, 1.4, 0], [-24, -9, 1.8, 1], [25, -12, 1.5, 0], [32, -20, 2, 1], [41, -16, 1.4, 0], [49, -10, 1.7, 1]] as const
// Farol de tormenta (~0.35 m) con el asa en el origen.
const DEFS_FAROL = `<radialGradient id="kfv"><stop offset="0" stop-color="#fff4cf"/><stop offset=".6" stop-color="#ffbe5c"/><stop offset="1" stop-color="#c8742c"/></radialGradient><g id="kf"><path d="M-3 3.4C-3-.9 3-.9 3 3.4h-.8C2.2.1-2.2.1-2.2 3.4Z" fill="#2b2f38"/><path d="M-2.4 3h4.8l1.2 1.8h-7.2Z" fill="#4a3d2a"/><path d="M-2.8 4.8h5.6c1 1.3 1 3.6 0 4.9h-5.6c-1-1.3-1-3.6 0-4.9Z" fill="url(#kfv)"/><path d="M0 5.8c.8 1 .8 2.2 0 2.8c-.8-.6-.8-1.8 0-2.8Z" fill="#fffbea"/><path d="M-1.9 4.8h.5v4.9h-.5ZM1.4 4.8h.5v4.9h-.5Z" fill="#2b2418" fill-opacity=".7"/><path d="M-3.4 9.7h6.8l-.6 1.7h-5.6Z" fill="#4a3d2a"/></g><g id="kfh" fill="url(#tibia)"><circle cy="7" r="70" opacity=".5"/><circle cy="7" r="14"/></g>`
const HALO = (op: number) => `<g opacity="${op}"><ellipse cy="17" rx="165" ry="30" fill="url(#tibia)"/><use href="#kfh"/></g>`
// Foco bajo el alero del granero.
const FOCO: P = [387, 666]
const LAMPARA = '<path d="M392 662h-6.4v1.4H392ZM383.2 665.4q.6-2.4 3.8-2.4t3.8 2.4Z" fill="#1a1d38"/><path d="M384.6 665.4h4.8l-1 1.4h-2.8Z" fill="#8b90b4"/>'
const DISCO = discoLunar(36, '#6d6a86')
// Tests: el foco del granero destella dos veces en verde si pasan o parpadea en rojo si fallan.
const PRUEBA = {
  aprueba: { c: '#7dffb0', kf: '0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}' },
  reprueba: { c: '#ff5a48', kf: '0%{opacity:0}5%{opacity:1}11%{opacity:.15}17%{opacity:1}23%{opacity:.15}29%{opacity:1}55%{opacity:.85}80%,100%{opacity:0}' },
} as const


function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS, CSS_FAROL)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const salto = ev === 'cometa' || ev === 'envio' ? retrasoEvento(s, ahoraMs)() : ''
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const d = retrasoEvento(s, ahoraMs)
      const barro = `<g class="kxm" style="animation-delay:${d()}"><path d="M-29 3c2-4 11-6 19-5 7-2 15-2 21 0 8 0 15 2 17 5 1 4-5 6-14 6H-15c-9 0-15-2-14-6Z" fill="#2e2219"/><path d="M-22 0c8-2 30-3 42-1l-1 1.4c-12-1-30-1-41 .6Z" fill="#8f7a64" fill-opacity=".35"/></g>`
      const gotas = GOTAS_K.map(([x, y, r_, m], i) => `<circle class="kxp" style="--x:${x - Math.sign(x) * 16}px;--y:${y}px;animation-delay:${d(0.36 + (i % 3) * 0.04)}" cx="${Math.sign(x) * 16}" cy="-1" r="${r_}" fill="${m ? '#9fb4da' : '#4a382a'}"/>`).join('')
      return `<g class="kxr" ${retEv}>${html}</g>${barro}${gotas}`
    }
    return html
  }

  let principal: string
  let colgado = true
  const tarea = enTarea(s)
  const fase = faseAlParar(s, D_TAREA)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(fase), REPOSO, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA, `.kt,.kto,.ktq,.ktm,.kl,.kgc,.ka,.kg{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g><rect class="ka" x="16" y="-.6" width="1.2" height="6.22" fill="#d77757" style="transform-origin:16.6px 5.62px"/></g>`
    const mano = `<g class="kl" opacity="0" style="transform:${EN_GANCHO}"><g class="kg" style="transform-origin:0 7px">${HALO(0.8)}</g><g class="kp"><use href="#kf"/></g></g>`
    principal = `<g transform="translate(${REPOSO[0]} ${REPOSO[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo) + mano)}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const lleva = fase >= 0.05 && fase <= 0.9
    colgado = !lleva
    const destino = TAREA.lugar(fase)
    // El farol vuelve desde donde estaba (en alto, en la mano o camino al gancho) hasta la altura del gancho mientras camina.
    const [fx, fy, fh, fa] = tramo(FAROL_FASES, fase) as [number, number, number, number]
    const anim = (n: string, dur: number, kf: string) => `.${n}{animation:${n} ${dur.toFixed(2)}s linear -${(transcurrido(s.tareaMs, ahoraMs) / 1000).toFixed(2)}s 1 both}@keyframes ${n}{${kf}}`
    const baja = Math.min(0.4, vuelta.dur)
    if (lleva) reglas.push(anim('kvf', vuelta.dur, `from{transform:translate(${fx}px,${fy}px)}`), fh !== 1 ? anim('kvg', baja, `from{transform:scale(${fh})}`) : '', fa > 0 ? anim('kva', baja, `from{opacity:1;transform:scaleY(${fa})}99%{opacity:1}to{opacity:0;transform:scaleY(.1)}`) : '')
    const brazo = lleva && fa > 0 ? `<rect class="kva" x="16" y="-.6" width="1.2" height="6.22" fill="#d77757" opacity="0" style="transform-origin:16.6px 5.62px"/>` : ''
    const farolMano = `<g class="kvf" style="transform:translate(${G[0]}px,${G[1]}px)"><g class="kvg" style="transform-origin:0 7px">${HALO(0.8)}</g><g class="kp"><use href="#kf"/></g></g>`
    principal = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira: destino[0] < REPOSO[0] ? 1 : -1 }) + brazo) + (lleva ? farolMano : ''))}`, 'kv')
  } else {
    const mira = -1
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${mira}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? GLOBO : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(REPOSO, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
  }
  if (enCurso(s.inactivoMs, ahoraMs)) reglas.push(pasada(s.inactivoMs, ahoraMs)('kln', `opacity:${s.inactivo ? 1 : 0.4}`))
  const tenue = s.inactivo ? 0.4 : 1
  const gancho = colgado
    ? `<g transform="translate(${GANCHO[0]} ${GANCHO[1]})"><g${tarea ? ' class="kgc"' : ''}><g class="kln" opacity="${tenue}">${HALO(0.8)}</g><g class="kp"><use href="#kf"/></g></g></g>`
    : ''

  return `${gancho}${principal}${cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, salto)}`
}

export function tormenta(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const ret = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const reglas: string[] = []

  const antesC = enCurso(s.contextoMs, ahoraMs) ? s.contextoAntes : s.contexto
  const antesL = enCurso(s.limiteMs, ahoraMs) ? s.limiteAntes : s.limite
  const [c, cA, l, lA] = [unidad(s.contexto, 3), unidad(antesC, 3), unidad(s.limite, 0), unidad(antesL, 0)]
  const w1 = s.trabajando ? 1 : 0
  const w0 = enCurso(s.trabajoMs, ahoraMs) ? s.trabajoAntes : w1
  const pasoDe = (ms: number, a: number, b: number) => {
    const p = pasada(ms, ahoraMs)
    return (clase: string, estilo: (v: number) => string) => {
      const [x, y] = [estilo(a), estilo(b)]
      if (x !== y) reglas.push(p(clase, x))
      return `class="${clase}" style="${y}"`
    }
  }
  const porC = pasoDe(s.contextoMs, cA, c)
  const porL = pasoDe(s.limiteMs, lA, l)
  const porT = pasoDe(s.trabajoMs, w0, w1)
  const op = (f: (v: number) => number) => (v: number) => `opacity:${f2(f(v))}`
  // Capa que aparece con el contexto: no se dibuja mientras no se ve.
  const capa = (clase: string, f: (v: number) => number, html: string) => (f(c) === 0 && f(cA) === 0 ? '' : `<g ${porC(clase, op(f))}>${html}</g>`)

  const lejana = (v: number) => `transform:translate(250px,${f1(690 + 22 * v)}px) scale(${f2(0.62 + 0.72 * v)}) translate(-250px,-690px)`
  const cerca = (v: number) => paso(0.12, 0.95, v)
  const meneo = (i: number, k: number, html: string) => `<g class="sw" style="${fase(16 + i * 3.4, K_NUBE, i * 2.7, 2)}">${k === 1 ? html : `<g transform="scale(${k})">${html}</g>`}</g>`
  const relampago = (D: number, ex: number, html: string) => `<g class="dl" style="${fase(D, K_RELAMPAGO, ex)}">${html}</g>`
  const fulgor = `<g filter="url(#b2)"><use href="#rel" fill="url(#fr)"/></g>`

  const abre = (clase: string, html: string) => (ev === 'cometa' ? `<g class="${clase}" ${ret}>${html}</g>` : html)
  const cielo = `<rect width="1600" height="620" fill="url(#tapa)" ${porC('xo', op(v => 0.85 * v))}/>
${capa('xe', v => 1 - paso(0.05, 0.38, v), `<g stroke="#f2ecf4" stroke-opacity=".75" stroke-linecap="round">${ESTRELLAS}</g>`)}
<g ${porL('xh', op(v => 1 - 0.58 * v))}><circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="430" fill="url(#halo)"/></g><g transform="translate(${LUNA.join(' ')})">${DISCO}</g>
<g ${porC('xu', op(v => 0.3 * v * v))}><rect y="380" width="1600" height="350" fill="#161b40"/></g>`

  const destello = `<g ${porC('xz', op(v => 0.2 + 0.7 * v))}>${relampago(13.7, 2, '<ellipse cx="330" cy="330" rx="250" ry="150" fill="url(#fg)"/>')}${relampago(17.3, 9, '<ellipse cx="560" cy="430" rx="190" ry="90" fill="url(#fg)"/>')}</g>`
  const celda = `<g ${porC('xN', lejana)}><g ${porC('xv', op(v => 0.45 + 0.55 * v ** 1.1))}><g filter="url(#s9)" fill="url(#velo)">${VELOS}</g></g>${meneo(0, 1, `<use href="#nS"/><g ${porC('xg0', op(v => 0.62 * v * v + 0.12 * v))}><ellipse cx="330" cy="330" rx="240" ry="160" fill="url(#fg)"/></g>${destello}${ev === 'fugaz' ? `<g class="fb" ${ret}><ellipse cx="330" cy="330" rx="280" ry="180" fill="url(#fg)"/>${fulgor}</g>` : ''}${ev === 'rayo' ? `<g class="rb" ${ret}><ellipse cx="430" cy="350" rx="300" ry="170" fill="url(#fg)"/>${fulgor}</g>` : ''}`)}</g>`
  const claro = `${capa('xD', v => paso(0.08, 0.36, v), meneo(2, 1, '<use href="#nD"/>'))}
<g ${porL('xI', v => `transform:translate(${f1(150 * v - 95)}px,${f1(-14 * v)}px)`)}>${abre('cb', meneo(1, 1, '<use href="#nV"/>'))}</g><g ${porL('xW', v => `transform:translate(${f1(95 - 150 * v)}px,${f1(4 * v)}px)`)}>${abre('cc', meneo(3, 1, '<use href="#nW"/>'))}</g>
<g ${porL('xf', op(v => 0.62 * v * v))}><circle cx="1255" cy="225" r="230" fill="url(#hf)"/></g>${meneo(4, 1, '<use href="#nI"/>')}
${capa('xJ', v => paso(0.4, 0.8, v), meneo(1, 1, '<use href="#nJ" transform="translate(900 -52)"/><use href="#nJ" transform="translate(760 62)scale(-1 .9)"/><use href="#nJ" transform="translate(570 6)"/>'))}`

  const frente = ev === 'compacta' ? `<g class="fa" ${ret}><g filter="url(#s9)" fill="url(#velo)">${VELOS}</g><use href="#nJ" transform="translate(-160 36)scale(1.2)"/><use href="#nJ" transform="translate(-120 -20)scale(1.1)"/></g>` : ''
  const arco = ev === 'envio' ? `<defs>${ARCO_DEFS}</defs><g class="ab" ${ret}><g fill="url(#arco)" filter="url(#b2)">${TRAMOS_ARCO}</g></g>` : ''
  const rayo = ev === 'rayo' ? `<g class="rb" ${ret}><g fill="#9fbaff" filter="url(#s5)"><path d="${RAYO}" stroke="#9fbaff" stroke-width="7" fill-opacity=".6" stroke-opacity=".5"/><path d="${RAMAS_RAYO}" fill-opacity=".7"/></g><path d="${RAYO}" fill="#fff"/><path d="${RAMAS_RAYO}" fill="#dfe8ff"/></g>` : ''
  const impacto = ev === 'rayo' ? `<circle class="ri" ${ret} cx="${BUJE[0]}" cy="${BUJE[1]}" r="80" fill="url(#fg)"/>` : ''
  const haces = ev === 'cometa' ? `<g transform="translate(${LUNA.join(' ')})"><g class="cz" ${ret}><g class="cg" ${ret} filter="url(#s9)" fill="url(#haz)">${HACES}</g></g></g><ellipse class="cg" ${ret} cx="1240" cy="832" rx="330" ry="46" fill="url(#hf)"/>` : ''

  const ventanas = `<g ${porL('xl', op(v => 0.12 + 0.88 * (1 - v)))}><path d="${LUZ_CASA.join('Z')}Z" fill="#ffcf7a"/><ellipse cx="346" cy="706" rx="62" ry="13" fill="url(#tibia)"/></g>${w0 || w1 ? `<g ${porT('xt', op(v => v))}><path d="${LUZ_TRABAJO.join('Z')}Z" fill="#ffd07a"/><circle cx="467" cy="660" r="22" fill="url(#tibia)" opacity=".7"/></g>` : ''}`
  const luces = ev === 'rayo' ? `<g class="pc" ${ret}>${ventanas}</g>` : ventanas
  const prueba = ev === 'aprueba' || ev === 'reprueba' ? PRUEBA[ev] : null
  if (prueba) reglas.push(`.tz{opacity:0;animation:tz 2.6s ease-in-out 1 both}@keyframes tz{${prueba.kf}}`)
  const foco = prueba ? `<g transform="translate(${FOCO.join(' ')})"><g class="tz" ${ret}><ellipse cx="4" cy="31" rx="46" ry="8" fill="url(#tzg)"/><circle r="52" fill="url(#tzg)" opacity=".8"/><circle r="3" fill="${prueba.c}"/><circle r="1.3" fill="#fff"/></g></g>` : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${FOCO.join(' ')})`, 92, '<ellipse cx="4" cy="31" rx="80" ry="11" fill="url(#leg)"/><circle r="3" fill="#ffd9a0"/><circle r="1.4" fill="#fff4d8"/>')

  const agua = (i: number) => `<use href="#a${i}" y="-2" fill="#0b0c1c" fill-opacity=".6"/><use href="#a${i}" fill="url(#charco)"/><g clip-path="url(#ca${i})"><use href="#luces" fill="#fdf3e2" ${porL('xr', op(v => 0.9 * (1 - 0.78 * v)))}/></g>`
  const suelo = `<use href="#campo1" fill="url(#campo)"/><g clip-path="url(#cF)"><path d="${SUELO.hierba}" fill="url(#h1)"/><path d="${SUELO.hierbaLuz}" fill="url(#h2)"/></g><path d="${SUELO.via}" fill="url(#lodo)"/><path d="${SUELO.barro}" fill="#6b6280" fill-opacity=".5"/>
${agua(0)}${capa('xa1', v => paso(0.1, 0.34, v), agua(1))}${capa('xa2', v => paso(0.5, 0.78, v), agua(2))}`

  const calma = (espera: boolean, inactivo: boolean) => (espera ? 0 : inactivo ? 0.35 : 1)
  const calmaAhora = calma(s.espera, s.inactivo)
  const calmaAntes = calma(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (calmaAhora !== calmaAntes) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('kq', `opacity:${calmaAntes}`))
  const conCalma = (html: string) => (calmaAhora === 1 && calmaAntes === 1 ? html : `<g class="kq" opacity="${calmaAhora}">${html}</g>`)
  const anillos = capa('xp', v => paso(0.2, 0.45, v), conCalma(ANILLOS.map(([x, y, rx, dur, ex]) => `<ellipse class="ri2" cx="${x}" cy="${y}" rx="${rx}" ry="${f1(rx / 4)}" style="transform-origin:${x}px ${y}px;${fase(dur, K_LLUVIA, ex)}"/>`).join('')))

  const grado = (i: number) => (v: number) => clamp01(4 * cerca(v) ** 0.8 - i)
  const cortina = (lista: string[], id: string, dur: number) => {
    const visibles = lista.slice(0, 4).map((d, i) => ({ d, i })).filter(({ i }) => grado(i)(c) > 0 || grado(i)(cA) > 0)
    const extra = (w0 || w1) && (cerca(c) > 0 || cerca(cA) > 0)
    return [
      `${visibles.map(({ d, i }) => `<path id="${id}${i}" d="${d}"/>`).join('')}${extra ? `<path id="${id}4" d="${lista[4]}"/>` : ''}`,
      `<g class="rl" style="${fase(dur, K_LLUVIA, 0)}">${visibles.map(({ i }) => `<g ${porC(`xq${i}`, op(grado(i)))}>${mosaico(id + i)}</g>`).join('')}${extra ? `<g ${porC('xq', op(v => paso(0, 0.3, cerca(v))))}><g ${porT('xt', op(v => v))}>${mosaico(`${id}4`)}</g></g>` : ''}</g>`,
    ] as const
  }
  const [defsLejos, gotasLejos] = cortina(GOTAS.lejos, 'll', 1.5)
  const [defsCerca, gotasCerca] = cortina(GOTAS.cerca, 'lc', 0.95)
  const giro = (k: number, base = 0) => (v: number) => `transform:rotate(${f2(base + k * v)}deg)`
  const lluvia = defsLejos + defsCerca === '' ? '' : conCalma(`<g transform-origin="800 500" ${porT('xw', giro(11, 11))} fill="none" stroke="#d5d8ec" stroke-linecap="round"><g stroke-width=".7" stroke-opacity=".34">${gotasLejos}</g><g stroke-width="1.2" stroke-opacity=".44">${gotasCerca}</g></g>`)

  const viento = (i: number, y: number, html: string) => `<g class="pa" style="transform-origin:800px ${y}px;${fase(3.1 + i * 0.45, K_VIENTO, i, 2)}">${html}</g>`
  const arbol = `<ellipse cx="1370" cy="830" rx="150" ry="16" fill="#060817" fill-opacity=".55" filter="url(#s5)"/><g transform-origin="1392 812" ${porT('xa', giro(-2.2))}><g class="ar" style="${fase(5, K_VIENTO, 0, 2)}"><path d="${ARBOL.lena}" fill="#0d0f24"/><path d="${ARBOL.lenaMedia}" fill="#2c2f52"/><path d="${ARBOL.lenaLuz}" fill="#686c92"/><path d="${ARBOL.hoja}" fill="#141a36"/><path d="${ARBOL.hojaMedia}" fill="#28335a"/><path d="${ARBOL.hojaLuz}" fill="#4c5a86"/><path d="${ARBOL.hojaFilo}" fill="#a3a9c8"/></g></g>`

  const [fundeC, fundeL] = ([['contexto', 'contextoTxt', s.contextoMs], ['limite', 'limiteTxt', s.limiteMs]] as const).map(([k, t, ms], i) => {
    const funde = enCurso(ms, ahoraMs, TEXTO_MS) && pct(s[k]) !== pct(s[t])
    const p = pasada(ms, ahoraMs, TEXTO_MS, 'linear')
    if (funde) reglas.push(p(`xi${i}`, 'opacity:0'), p(`xo${i}`, 'opacity:1'))
    return funde
  }) as [boolean, boolean]
  for (const [i, ms, a, b] of [[0, s.contextoMs, antesC, s.contexto], [1, s.limiteMs, antesL, s.limite]] as const) if (nivel(a) !== nivel(b)) reglas.push(pasada(ms, ahoraMs)(`xn${i}`, `transform:translateY(${yAgua(a)}px)`))

  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)
  if (ev && CSS_EVENTO[ev]) reglas.push(CSS_EVENTO[ev]!)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${DEFS_FIJOS}${s.clawd ? CLAWD_DEFS + DEFS_FAROL + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}${prueba ? grad('tzg', 'radialGradient', [[0, prueba.c, 0.8], [0.3, prueba.c, 0.25], [1, prueba.c, 0]]) : ''}${ev === 'cometa' ? grad('haz', V(0, 800), [[0, '#dfe8ff', 0], [0.12, '#dfe8ff', 0.05], [0.4, '#dfe8ff', 0.42], [0.68, '#d4e0ff', 0.28], [1, '#d4e0ff', 0]]) : ''}${defsLejos}${defsCerca}</defs><style>
${CSS_FIJO}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
${cielo}
${celda}
${claro}
<g ${porC('xb', op(v => 0.9 - 0.5 * v))}><rect y="600" width="1600" height="130" fill="url(#bruma)"/></g>${frente}${arco}<path d="${ARBOLEDA}" fill="#343a63"/>
${ATRAS}<g transform="translate(${BUJE.join(' ')})"><g class="mo" style="${fase(6, K_VIENTO, 0)}">${ASPAS}</g></g>${rayo}
${suelo}${anillos}
${CASAS}${LAMPARA}${luces}${impacto}${foco}${llamada}
${haces}
${PASTO_LEJOS}${CERCA}
${arbol}${PASTO_PIE}
${viento(0, 900, PASTO_MEDIO)}${clawd}
${viento(1, 1020, PASTO_FRENTE)}
${lluvia}
${ev === 'rayo' ? `<rect class="ro" ${ret} width="1600" height="1000" fill="#b9caf4"/>` : ''}
<g class="ind">${MADERA_LETRERO}${pluviometro(28, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC)}${pluviometro(148, etq.limite, s.limite, s.limiteTxt, 1, fundeL)}${PIE_LETRERO}</g>
</svg>`
}
