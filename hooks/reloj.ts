import { AMBAR, apretar, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, TRANS_MS, transcurrido, unidad, unionItems, type Estado, type Compas, unCompas } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, type P, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'

const { r: rnd, n: ent } = azar(1812)
const f1 = (v: number) => +v.toFixed(1)
const TAU = Math.PI * 2
const rad = (g: number) => (g * Math.PI) / 180
const pol = (r: number, a: number) => `${f1(r * Math.cos(a))} ${f1(r * Math.sin(a))}`
const anillo = (a: number, b: number) => `M${a} 0A${a} ${a} 0 1 1 ${-a} 0A${a} ${a} 0 1 1 ${a} 0ZM${b} 0A${b} ${b} 0 1 0 ${-b} 0A${b} ${b} 0 1 0 ${b} 0Z`

// Un solo módulo de diente para todas las ruedas.
const M = 6
const RP = (z: number) => (M * z) / 2

function dientes(z: number) {
  const r = RP(z)
  const paso = TAU / z
  const [re, rf] = [r + M * 0.86, r - M * 1.08]
  let d = ''
  for (let i = 0; i < z; i++) {
    const a = i * paso
    const p = (rr: number, k: number) => pol(rr, a + k * paso)
    d += `${i ? 'L' : 'M'}${p(rf, -0.33)}Q${p(r - 1, -0.27)} ${p(re, -0.14)}L${p(re, 0.14)}Q${p(r - 1, 0.27)} ${p(rf, 0.33)}`
  }
  return d + 'Z'
}

function ventanas(ri: number, rc: number, n: number, brazo: number) {
  let d = ''
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i * TAU) / n, ((i + 1) * TAU) / n]
    const [e, h] = [brazo / 2 / ri, brazo / 1.5 / rc]
    const c = Math.min(7, ri * 0.12)
    d +=
      `M${pol(ri - c, a + e)}Q${pol(ri, a + e)} ${pol(ri, a + e + c / ri)}A${f1(ri)} ${f1(ri)} 0 0 1 ${pol(ri, b - e - c / ri)}Q${pol(ri, b - e)} ${pol(ri - c, b - e)}` +
      `L${pol(rc + 2, b - h)}Q${pol(rc - 1, b - h - 0.06)} ${pol(rc, b - h - 0.16)}A${f1(rc)} ${f1(rc)} 0 0 0 ${pol(rc, a + h + 0.16)}Q${pol(rc - 1, a + h + 0.06)} ${pol(rc + 2, a + h)}Z`
  }
  return d
}

type Mat = 'laton' | 'bronce' | 'cobre' | 'acero'
const MAT: Record<Mat, [string, string]> = {
  laton: ['#b98a3e', '#5b3d18'],
  bronce: ['#96632f', '#472a14'],
  cobre: ['#a35a35', '#4a2415'],
  acero: ['#7d7a76', '#35312f'],
}

// Cada rueda engrana con su `de` en la dirección `ang`; `eje` la monta en el árbol de otra rueda.
type Def = { id: string; z: number; mat: Mat; de?: string; ang?: number; eje?: string; brazos?: number; item: number; plano: number }
const DEFS: Def[] = [
  { id: 'a', z: 36, mat: 'laton', item: 0, plano: 1, brazos: 6 },
  { id: 'b1', z: 12, mat: 'acero', de: 'a', ang: -33, item: 1, plano: 1 },
  { id: 'b', z: 30, mat: 'bronce', eje: 'b1', item: 1, plano: 2, brazos: 5 },
  { id: 'c1', z: 14, mat: 'acero', de: 'b', ang: 22, item: 2, plano: 2 },
  { id: 'c', z: 24, mat: 'laton', eje: 'c1', item: 2, plano: 1, brazos: 5 },
  { id: 'd', z: 14, mat: 'cobre', de: 'c', ang: 62, item: 3, plano: 1 },
  { id: 'e', z: 28, mat: 'cobre', de: 'c', ang: -80, item: 4, plano: 1, brazos: 6 },
  { id: 'f1', z: 12, mat: 'acero', de: 'e', ang: -152, item: 5, plano: 1 },
  { id: 'f', z: 22, mat: 'laton', eje: 'f1', item: 5, plano: 2, brazos: 5 },
  { id: 'g', z: 16, mat: 'bronce', de: 'f', ang: -58, item: 6, plano: 2 },
  { id: 'h', z: 26, mat: 'laton', de: 'g', ang: -108, item: 7, plano: 2, brazos: 5 },
  { id: 'i', z: 22, mat: 'bronce', de: 'f', ang: 176, item: 8, plano: 2, brazos: 5 },
  { id: 'j', z: 14, mat: 'laton', de: 'i', ang: 138, item: 9, plano: 2 },
]
type Rueda = Def & { x: number; y: number; fase: number; v: number }
const RUEDAS: Rueda[] = []
for (const d of DEFS) {
  const p = RUEDAS.find(q => q.id === (d.de ?? d.eje))
  if (!p) RUEDAS.push({ ...d, x: 1290, y: 650, fase: 0, v: 1 })
  else if (d.eje) RUEDAS.push({ ...d, x: p.x, y: p.y, fase: p.fase, v: p.v })
  else {
    const a = rad(d.ang!)
    const l = RP(p.z) + RP(d.z)
    const fase = a + Math.PI + Math.PI / d.z + ((a - p.fase) * p.z) / d.z
    RUEDAS.push({ ...d, x: p.x + l * Math.cos(a), y: p.y + l * Math.sin(a), fase, v: (-p.v * p.z) / d.z })
  }
}
const R = (id: string) => RUEDAS.find(q => q.id === id)!
const N = 10

const ZS = [...new Set(DEFS.map(d => d.z))]
const aro = (z: number) => Math.max(9, RP(z) * 0.13)
const conVentanas = (d: Def) => d.brazos !== undefined
const DEFS_RUEDAS = ZS.map(z => {
  const d = DEFS.find(q => q.z === z)!
  const r = RP(z)
  return `<path id="z${z}" fill-rule="evenodd" d="${dientes(z)}${conVentanas(d) ? ventanas(r - 7 - aro(z), r * 0.27, d.brazos!, r * 0.13) : ''}"/>`
}).join('')

const grados = (a: number) => f1((((a * 180) / Math.PI) % 360 + 360) % 360)

function rueda(q: Rueda, giro: string, montaje: string, atasco: string) {
  const r = RP(q.z)
  const [cara, canto] = MAT[q.mat]
  const a = aro(q.z)
  const disco = (lugar: string, c: string) => {
    const gira = `<g class="${q.v > 0 ? 'gi' : 'gh'}" style="${giro}"><use href="#z${q.z}" fill="${c}"/></g>`
    return `<g transform="${lugar}rotate(${grados(q.fase)})">${atasco ? `<g class="jm${q.id}" style="${atasco}">${gira}</g>` : gira}</g>`
  }
  const luz = conVentanas(q)
    ? `<circle r="${f1(r - 7 - a / 2)}" fill="none" stroke="url(#lustre)" stroke-width="${f1(a - 1)}"/><circle r="${f1(r - 7 - a + 2.5)}" fill="none" stroke="#1d0f05" stroke-opacity=".35" stroke-width="1.4"/><circle r="${f1(r * 0.27)}" fill="${cara}"/><circle r="${f1(r * 0.27)}" fill="url(#cubo)"/>`
    : `<circle r="${f1(r - 8)}" fill="url(#lustre)"/><circle r="${f1(r * 0.46)}" fill="#1d0f05" fill-opacity=".28"/><circle r="${f1(r * 0.4)}" fill="${cara}"/><circle r="${f1(r * 0.4)}" fill="url(#cubo)"/>`
  return `<g transform="translate(${f1(q.x)} ${f1(q.y)})"><g${montaje}><circle cx="11" cy="15" r="${f1(r + 16)}" fill="url(#caida)"/>${disco('translate(3 4)', canto)}${disco('', cara)}${luz}</g></g>`
}

const PIEZAS_EJE =
  '<g id="ej"><circle cx="1.5" cy="2" r="8" fill="#140c07" fill-opacity=".6"/><circle r="7.5" fill="#746a61"/><circle r="7.5" fill="url(#cubo)" fill-opacity=".8"/></g><g id="cj"><circle r="14" fill="#3f3229"/><circle r="14" fill="url(#cubo)" fill-opacity=".6"/></g>'
const EJES: [number, number][] = Array.from({ length: N }, (_, i) => {
  const q = RUEDAS.find(w => w.item === i)!
  return [q.x, q.y]
})
const enEjes = (id: string) => EJES.map(([x, y]) => `<use href="#${id}" x="${f1(x)}" y="${f1(y)}"/>`).join('')
const EJES_SVG =
  enEjes('ej') +
  `<path d="${EJES.map(([x, y]) => { const a = rad(ent(0, 170)); return `M${f1(x - 4.6 * Math.cos(a))} ${f1(y - 4.6 * Math.sin(a))}L${f1(x + 4.6 * Math.cos(a))} ${f1(y + 4.6 * Math.sin(a))}` }).join('')}" stroke="#2a2320" stroke-width="2.200"/>`
const COJINETES = enEjes('cj')

const BY = 792
const PANEL = 'M1184 346H1404V196H1566V' + BY + 'H1184Z'
const TABLERO = (() => {
  const xs = [1184, 1243, 1296, 1358, 1404, 1466, 1519, 1566]
  let juntas = ''
  let claras = ''
  let grano = ''
  xs.forEach((x, i) => {
    const y0 = x >= 1404 ? 196 : 346
    if (i) juntas += `M${x - 1} ${y0}h2.2V${BY}h-2.2z`
    if (i === 7) return
    const w = xs[i + 1]! - x
    if (i % 2 === 0) claras += `M${x} ${y0}h${w}V${BY}h${-w}z`
    for (let k = 0; k < 4; k++) {
      const a = x + 6 + rnd() * (w - 12)
      const b = y0 + rnd() * (BY - y0 - 200)
      const l = ent(90, 220)
      grano += `M${f1(a)} ${f1(b)}q${ent(-3, 3)} ${f1(l / 2)} 0 ${f1(l)}q${ent(1, 3)} ${f1(-l / 2)} 0 ${f1(-l)}z`
    }
  })
  // Tren de hierro fijo a la tabla: cada rueda que entra en marcha se monta delante, en el mismo eje.
  const K = 0.8
  const fijas = RUEDAS.filter(q => !['a', 'b1', 'c1', 'f1', 'h'].includes(q.id))
  const pieza = (q: Rueda, dx: number, dy: number, c = '') => `<use href="#z${q.z}" transform="translate(${f1(q.x + dx)} ${f1(q.y + dy)})rotate(${grados(q.fase + 0.1)})scale(${K})"${c}/>`
  const cara = (q: Rueda) => { const l = Math.min(1, Math.hypot(q.x - 1189, q.y - 313) / 480); return ` fill="#${[[104, 46], [82, 36], [62, 29]].map(([a, b]) => Math.round(a! + (b! - a!) * l).toString(16)).join('')}"` }
  const siluetas =
    `<g fill="#060301" fill-opacity=".55">${fijas.map(q => pieza(q, 9, 13)).join('')}</g><g fill="#150d08">${fijas.map(q => pieza(q, 2, 3)).join('')}</g>` +
    fijas.map(q => { const r = K * (RP(q.z) - 7); const a = conVentanas(q) ? K * aro(q.z) : r * 0.42; return `${pieza(q, 0, 0, cara(q))}<circle cx="${f1(q.x)}" cy="${f1(q.y)}" r="${f1(r - a / 2)}" fill="none" stroke="url(#lustre)" stroke-width="${f1(a - 1)}" stroke-opacity=".55"/>` }).join('')
  const pernos = (y: number, x0: number) => [x0 + 16, (x0 + 1566) / 2, 1550].map(x => `<circle cx="${f1(x)}" cy="${y}" r="3.4"/>`).join('')
  return (
    `<path d="M1148 347H1184V${BY}H1148Z" fill="url(#sombraPanel)"/><path d="${PANEL}" fill="url(#tablero)"/><path d="${claras}" fill="#8a5a30" fill-opacity=".1"/><path d="${grano}" fill="#0e0603" fill-opacity=".45"/><path d="${juntas}" fill="#0c0502" fill-opacity=".8"/>` +
    `<path d="M1184 744H1566V766H1184ZM1404 222H1566V236H1404Z" fill="url(#hierro)"/><path d="M1184 744H1566V745.500H1184ZM1404 222H1566V223.500H1404Z" fill="#c9a27a" fill-opacity=".22"/><g fill="#7d6d60">${pernos(755, 1184)}${pernos(229, 1404)}</g>${siluetas}` +
    `<path d="M1454 158L1462 148H1489L1497 158V238H1454Z" fill="#080402" fill-opacity=".5" transform="translate(5 7)"/><path d="M1454 158L1462 148H1489L1497 158V238H1454Z" fill="#40342c"/><path d="M1454 158L1462 148H1489L1497 158V160H1454Z" fill="#c9a27a" fill-opacity=".3"/><g fill="#85756a"><circle cx="1461" cy="166" r="3"/><circle cx="1490" cy="166" r="3"/></g>` +
    `<path d="M1168 336H1404V347H1168Z" fill="url(#repisa)"/><path d="M1184 347H1404V359H1184Z" fill="#080402" fill-opacity=".5"/>`
  )
})()

const CX = 785
const CY = 490
const RV = 292
const SILLARES = (() => {
  const t = ['', '', '', '']
  let y = 196
  while (y < 806) {
    const h = Math.min(ent(32, 44), 806 - y)
    const cerca = y > CY ? y : y + h < CY ? y + h : CY
    const cuerda = Math.sqrt(Math.max(0, (RV + 26) ** 2 - (cerca - CY) ** 2))
    for (const [x0, x1] of cuerda ? [[-30 - ent(0, 60), CX - cuerda], [CX + cuerda, 1630]] : [[-30 - ent(0, 60), 1630]]) {
      let x = x0!
      while (x < x1!) {
        let w = ent(58, 118)
        if (x + w > x1! - 34) w = x1! - x
        const e = () => ent(-1, 1.4)
        t[Math.floor(rnd() * 4)] += `M${f1(x + 2 + e())} ${f1(y + 2 + e())}L${f1(x + w - 1 + e())} ${f1(y + 2 + e())}L${f1(x + w - 1 + e())} ${f1(y + h - 1 + e())}L${f1(x + 2 + e())} ${f1(y + h - 1 + e())}Z`
        x += w
      }
    }
    y += h
  }
  return t.map((d, i) => `<path d="${d}" fill="${['#33231a', '#3b291e', '#2d1f18', '#271a13'][i]}"/>`).join('')
})()
const DOVELAS = (() => {
  const t = ['', '']
  let a = -Math.PI / 2 - 0.07
  const n = 34
  for (let i = 0; i < n; i++) {
    const b = a + TAU / n
    const re = RV + 44 + ent(-2, 3)
    t[i % 2] += `M${pol(RV + 6, a + 0.004)}A${RV + 6} ${RV + 6} 0 0 1 ${pol(RV + 6, b - 0.004)}L${pol(re, b - 0.004)}A${f1(re)} ${f1(re)} 0 0 0 ${pol(re, a + 0.004)}Z`
    a = b
  }
  return `<g transform="translate(${CX} ${CY})"><path d="${anillo(RV + 48, RV)}" fill="#1b110b" fill-rule="evenodd"/><path d="${t[0]}" fill="#443022"/><path d="${t[1]}" fill="#3a281c"/></g>`
})()

const TRAZO: Record<string, [string, number]> = { I: ['M-3-22H3V22H-3ZM-6-22H6V-19H-6ZM-6 19H6V22H-6Z', 11], V: ['M-15-22H-8L1 14L10-22H14L3 22H-3ZM-18-22H-5V-19H-18ZM6-22H17V-19H6Z', 27], X: ['M-15-22H-7L15 22H7ZM11-22H15L-11 22H-15ZM-18-22H-4V-19H-18ZM7-22H18V-19H7ZM-18 19H-7V22H-18ZM4 19H18V22H4Z', 29] }
const ROMANOS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
const NUMEROS = ROMANOS.map((t, i) => {
  const ancho = [...t].reduce((s, c) => s + TRAZO[c]![1], 0)
  let x = -ancho / 2
  const letras = [...t].map(c => {
    const [d, w] = TRAZO[c]!
    const g = `<path d="${d}" transform="translate(${f1(x + w / 2)} 0)"/>`
    x += w
    return g
  })
  return `<g transform="rotate(${i * 30}) translate(0 -238)">${letras.join('')}</g>`
}).join('')
const MINUTOS = Array.from({ length: 60 }, (_, i) => {
  const a = (i * TAU) / 60
  const w = i % 5 ? 0.0045 : 0.012
  return `M${pol(270, a - w)}L${pol(281, a - w)}L${pol(281, a + w)}L${pol(270, a + w)}Z`
}).join('')
const RAYOS = Array.from({ length: 12 }, (_, i) => {
  const a = ((i + 0.5) * TAU) / 12
  return `M${pol(62, a - 0.03)}L${pol(206, a - 0.011)}L${pol(206, a + 0.011)}L${pol(62, a + 0.03)}Z`
}).join('')

const LUNA: P = [712, 366]
const { r: azarC, n: entC } = azar(90211)
// Casas de dos aguas a tres tonos: el faldón que mira a la luna queda claro.
let VENTANITAS = ''
const TEJADOS = (() => {
  const capa = (base: number, frente: [number, number], largo: [number, number], alto: [number, number], tonos: [string, string, string], torres: number[], luces: number) => {
    let [muro, costado, techo] = ['', '', '']
    let x = CX - RV - 20
    for (let i = 0; x < CX + RV + 10; i++) {
      const [g, s, h] = [entC(...frente), entC(...largo), entC(...alto)]
      const d = x + (g + s) / 2 < LUNA[0] ? 1 : -1
      const x0 = d > 0 ? x : x + g + s
      const [y, c] = [base - h, g * entC(0.42, 0.62)]
      muro += `M${f1(x0)} 800V${f1(y)}l${f1((d * g) / 2)} ${f1(-c)}l${f1((d * g) / 2)} ${f1(c)}V800z`
      costado += `M${f1(x0 + d * g)} 800V${f1(y)}h${f1(d * s)}V800z`
      techo += `M${f1(x0 + (d * g) / 2)} ${f1(y - c)}h${f1(d * s)}l${f1((d * g) / 2)} ${f1(c)}h${f1(-d * s)}z`
      const hx = x0 + d * (g / 2 + s * entC(0.25, 0.7))
      if (i % 3 !== 1) {
        const [w, a] = [g * 0.11 + 1, c * 0.34 + 4]
        muro += `M${f1(hx)} ${f1(y - c + 3)}v${f1(-a)}h${f1(-d * w)}v${f1(a)}zm${f1(d)} ${f1(-a)}h${f1(-d * (w + 2))}v-1.5h${f1(d * (w + 2))}z`
        techo += `M${f1(hx)} ${f1(y - c + 3)}v${f1(-a)}h${f1(d * w * 0.4)}v${f1(a)}z`
      }
      if (torres.includes(i)) {
        const [tx, w, th] = [x0 + d * g, 17, 40]
        muro += `M${f1(tx)} 800V${f1(y - th)}l${f1(d * w * 0.5)} -32l${f1(d * w * 0.5)} 32V800z`
        techo += `M${f1(tx + d * w * 0.5)} ${f1(y - th - 32)}l${f1(d * w * 0.5)} 32V${f1(y)}h${f1(-d * w * 0.24)}V${f1(y - th)}z`
      }
      for (let k = 0; k < luces; k++) {
        if (azarC() < 0.5) continue
        const [vx, vy] = [x0 + d * (azarC() < 0.45 ? g * (0.3 + 0.36 * (k % 2)) : g + s * entC(0.2, 0.8)), y + 6 + 11 * (k >> 1)]
        const u = luces > 2 ? 1 : 0.6
        if (Math.hypot(vx - CX, vy - CY) < 276) VENTANITAS += `M${f1(vx)} ${f1(vy)}h${3 * u}v${5 * u}h-${3 * u}z`
      }
      x += g + s
    }
    return `<path d="${muro}" fill="${tonos[0]}"/><path d="${costado}" fill="${tonos[1]}"/><path d="${techo}" fill="${tonos[2]}"/>`
  }
  return (
    `<path d="M480 646C530 622 572 628 620 638C676 622 720 612 776 626C836 640 880 618 940 616C1000 616 1040 632 1090 640V800H480Z" fill="#2f4573"/>` +
    capa(676, [9, 16], [8, 20], [2, 14], ['#1d2c50', '#253861', '#4a659c'], [6, 17], 1) + `<rect x="480" y="640" width="610" height="150" fill="url(#calima)"/>` +
    capa(716, [20, 34], [18, 40], [0, 18], ['#0f1931', '#162444', '#36507f'], [9], 2) + `<rect x="480" y="680" width="610" height="110" fill="url(#calima)" fill-opacity=".45"/>` +
    capa(764, [40, 60], [34, 62], [0, 18], ['#050814', '#080d1b', '#17233f'], [], 4)
  )
})()
const NUBES =
  '<g filter="url(#vaho)"><g fill="#8ba3d2" fill-opacity=".2"><path d="M500 398C540 392 556 376 588 378C602 356 640 352 660 366C684 350 716 356 726 374C756 370 772 384 806 388C840 392 860 398 880 402C800 412 580 412 500 398Z"/><path d="M820 334C846 332 858 318 884 320C900 304 932 308 944 322C968 320 988 332 1030 336C980 346 870 346 820 334Z" opacity=".7"/><path d="M700 560C740 556 760 544 792 548C812 534 846 536 860 550C892 548 920 560 960 564C890 574 760 572 700 560Z" opacity=".5"/></g></g>'
const ESTRELLAS = Array.from({ length: 34 }, () => {
  const a = -Math.PI * azarC()
  const l = 276 * Math.sqrt(azarC())
  const [x, y] = [CX + l * Math.cos(a), CY + 60 + l * 1.15 * Math.sin(a)]
  return Math.hypot(x - LUNA[0], y - LUNA[1]) < 62 ? '' : `<circle cx="${f1(x)}" cy="${f1(y)}" r="${entC(0.6, 1.4)}"/>`
}).join('')

const manecilla = (l: number, w: number) =>
  `<path d="M${-w} 34Q0 46 ${w} 34L${w * 0.7} 0L${w} ${-l * 0.62}Q${w * 2.6} ${-l * 0.72} 0 ${-l}Q${-w * 2.6} ${-l * 0.72} ${-w} ${-l * 0.62}L${-w * 0.7} 0Z"/>`
const HORARIO = manecilla(150, 6)
const MINUTERO = manecilla(252, 4.6)
const ESFERA = apretar(`<path d="${anillo(284, 208)}" fill="#9fb4da" fill-opacity=".13" fill-rule="evenodd"/><g transform="scale(-1 1)" fill="#0b0f1a"><g id="ef"><path d="${anillo(300, 282)}${anillo(269, 266)}${anillo(212, 205)}${anillo(66, 58)}" fill-rule="evenodd"/><path d="${MINUTOS}${RAYOS}"/>${NUMEROS}</g></g>`)

const vetas = (x: number, y: number, w: number, h: number, n: number) =>
  Array.from({ length: n }, () => {
    const a = x + rnd() * w * 0.8
    const l = ent(90, 300)
    const b = y + 5 + rnd() * (h - 10)
    return `M${f1(a)} ${f1(b)}q${f1(l / 2)} ${ent(-2.4, 2.4)} ${f1(l)} 0q${f1(-l / 2)} ${ent(1, 2.6)} ${f1(-l)} 0z`
  }).join('')
const VIGA = `<rect x="-40" y="128" width="1680" height="68" fill="url(#viga)"/><path d="${vetas(-40, 130, 1640, 62, 34)}" fill="#1c0f07" fill-opacity=".5"/><path d="${vetas(-40, 130, 1640, 40, 12)}" fill="#a06a38" fill-opacity=".22"/>`
const POSTE = (x: number, w: number) => `<rect x="${x}" y="-20" width="${w}" height="1040" fill="url(#poste)"/>`
const TIRANTES = '<path d="M-20 128V20L108 128ZM1452 128L1620 -30V128ZM360 128L560 -30H620L430 128ZM1010 128L840 -30H900L1080 128Z" fill="#1d120b"/>'

const [TABLAS, TABLAS_CLARAS, TABLAS_OSCURAS] = (() => {
  let [d, claras, oscuras] = ['', '', '']
  const en = (i: number, y: number) => CX + i * 62 * (1 + (1.05 * (y - 806)) / 204)
  for (let i = -16; i <= 16; i++) {
    d += `M${f1(en(i, 806))} 806h1.6L${f1(en(i, 1010) + 4)} 1010h-4z`
    let y0 = 806
    for (const y1 of [806 + 30 + 150 * azarC() ** 1.6, 1010]) {
      const u = azarC()
      const t = `M${f1(en(i, y0))} ${f1(y0)}H${f1(en(i + 1, y0))}L${f1(en(i + 1, y1))} ${f1(y1)}H${f1(en(i, y1))}z`
      if (u < 0.3) claras += t
      else if (u < 0.62) oscuras += t
      if (y1 < 1000) d += `M${f1(en(i, y1))} ${f1(y1)}H${f1(en(i + 1, y1))}v1.8H${f1(en(i, y1))}z`
      y0 = y1
    }
  }
  return [d, claras, oscuras]
})()

const vetasCajon = () => Array.from({ length: 9 }, (_, i) => `M${entC(228, 262)} ${f1(798 + 29 * (i % 3) + entC(3, 17))}q${entC(14, 20)} ${entC(-1.6, 1.6)} ${entC(28, 38)} 0q-16 1.6-30 0z`).join('')

const PX = 264
const PESA0 = 296
const PESA1 = 670
const PESA =
  `<path d="M20 10H58V122H-14V108H20Z" fill="url(#sombraPesa)"/><path d="M-3 -26h6v20h-6z" fill="#6d625a"/><path d="M-9 -8Q0 -22 9 -8L7 2H-7Z" fill="#4b4039"/><path d="M-27 6Q-27 0 -20 0H20Q27 0 27 6V104Q27 112 19 112H-19Q-27 112 -27 104Z" fill="url(#pesa)"/>` +
  `<path d="M-27 16H27V26H-27ZM-27 88H27V98H-27Z" fill="url(#banda)"/><path d="M-27 50H27V52H-27ZM-27 64H27V66H-27Z" fill="#0c0806" fill-opacity=".45"/><path d="M-27 54L-38 58.5L-27 63Z" fill="#e6b45c"/>`
const REGLA =
  `<path d="M206 196H228V808H206ZM200 792H234V808H200Z" fill="url(#regla)"/><path d="M200 792H234V793.500H200Z" fill="#c08a55" fill-opacity=".4"/><path d="${[0, 1, 2, 3, 4, 5].map(i => { const y = PESA0 + 58.5 + ((PESA1 - PESA0) * i) / 5; return `M206 ${f1(y - 1.2)}H226V${f1(y + 1.2)}H206Z` + (i < 5 ? [1, 2, 3].map(k => `M206 ${f1(y - 0.6 + (k * (PESA1 - PESA0)) / 20)}h9v1.2h-9z`).join('') : '') }).join('')}" fill="#d9a956"/>`

const PEX = 354
const PEY = 234
const PENDULO = '<path d="M-2.6 0H2.6V398H-2.6Z" fill="url(#varilla)"/><path d="M-9 330H9V340H-9Z" fill="#6b4a22"/><circle cx="10" cy="416" r="45" fill="url(#caida)"/><circle cy="410" r="35" fill="url(#lenteja)"/><circle cy="410" r="27.5" fill="none" stroke="#5d3c16" stroke-opacity=".4" stroke-width="1.6"/><path d="M-5 443H5V456L0 462L-5 456Z" fill="#8d6630"/>'
const Z_ESCAPE = 15
const RUEDA_ESCAPE = (() => {
  let d = ''
  for (let i = 0; i < Z_ESCAPE; i++) {
    const a = (i * TAU) / Z_ESCAPE
    d += `${i ? 'L' : 'M'}${pol(27, a)}L${pol(37, a + 0.03)}L${pol(27.5, a + 0.25)}`
  }
  return `<path d="${d}Z${ventanas(21, 8, 5, 4)}" fill="#c59646" fill-rule="evenodd"/>`
})()
const ANCORA = '<path id="anc" d="M0-8C26-4 40 16 38 44L30 36C30 20 18 8 0 8C-18 8-30 20-30 36L-38 44C-40 16-26-4 0-8Z" fill="#6f6a66"/><use href="#anc" fill="url(#cubo)"/><circle r="8" fill="#9b938b"/><circle r="8" fill="url(#cubo)"/>'

const YUGO =
  '<path d="M-62-38Q-66-44-58-46H58Q66-44 62-38L54-24Q38-16 22-18H-22Q-38-16-54-24Z" fill="#080402" fill-opacity=".5" transform="translate(4 7)"/><path d="M-62-38Q-66-44-58-46H58Q66-44 62-38L54-24Q38-16 22-18H-22Q-38-16-54-24Z" fill="url(#yugo)"/><path d="M-63-42Q-62-45-58-46H58Q62-45 63-42Z" fill="#c08a55" fill-opacity=".45"/><path d="M-40-37h26v1.400h-26zM8-33h34v1.200H8zM-30-28h20v1.200h-20z" fill="#170b05" fill-opacity=".6"/>' +
  '<path d="M-35-49h10v33h-10zM25-49h10v33H25z" fill="#40352d"/><path d="M-35-49h2v33h-2zM25-49h2v33h-2z" fill="#9b8776" fill-opacity=".5"/><g fill="#8a7a6c"><circle cx="-30" cy="-43" r="2.400"/><circle cx="-30" cy="-22" r="2.400"/><circle cx="30" cy="-43" r="2.400"/><circle cx="30" cy="-22" r="2.400"/></g>'
const BOCA = '<path d="M-19 1C-23-12-20-25-9-27H9C20-25 23-12 19 1H11C14-10 12-18 6-19V1H-6V-19C-12-18-14-10-11 1Z" fill="url(#campana)"/><path d="M-13-27H13V-21H-13Z" fill="#40352d"/><ellipse cy="138" rx="76" ry="13" fill="#8a5e2a"/><ellipse cy="136.5" rx="71" ry="11.5" fill="url(#boca)"/>'
const BADAJO = '<path d="M-3 100H3V142H-3Z" fill="#2c2521"/><circle cy="144" r="10" fill="#544a43"/><circle cy="144" r="10" fill="url(#cubo)"/>'
const CAMPANA =
  '<path d="M0-4C24-4 38 4 41 22C44 58 48 88 60 112C66 124 76 129 76 138C62 128 34 124 0 124C-34 124-62 128-76 138C-76 129-66 124-60 112C-48 88-44 58-41 22C-38 4-24-4 0-4Z" fill="url(#campana)"/>' +
  '<path d="M-41.3 28Q0 18 41.3 28L42 34Q0 24-42 34ZM-44 53Q0 43 44 53L44.3 56Q0 46-44.3 56ZM-60 113Q0 97 60 113L62.5 117.5Q0 101-62.5 117.5Z" fill="#2a1608" fill-opacity=".42"/>'

const VIDRIO = 'M-11-18H11L13 18H-13Z'
const ARMAZON = '<path d="M-8-26Q0-40 8-26" fill="none" stroke="#3a2d23" stroke-width="2.4"/><path d="M-13-18L-6-28H6L13-18Z" fill="#4c3a2a"/>'
const REJA = '<path d="M-13-18H-10.5L-12 18H-15ZM10.5-18H13L15 18H12ZM-15 18H15V25H-15Z" fill="#33261c"/>'
const llama = (fase: string) => `<path d="${VIDRIO}" fill="#ffcf80"/><path d="${VIDRIO}" fill="url(#llama)"/><g class="fl" style="transform-origin:0 14px;${fase}"><path d="M0 14C-6 8-4 1 0-8C4 1 6 8 0 14Z" fill="#fff6d8"/></g>`
const FAROL_D = [1189, 313] as const
const FAROL_I = [118, 322] as const
const FAROL_T = [1375, 768] as const

const DEFS_LUZ = (() => {
  const halo = (id: string, c: string, k: number, r = 0) => `<radialGradient id="${id}"${r ? ` gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}"` : ''}>${[[0, 0.62], [0.08, 0.42], [0.2, 0.25], [0.4, 0.12], [0.68, 0.035], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${f1(a! * k * 1000) / 1000}"/>`).join('')}</radialGradient>`
  const lin = (id: string, st: [number, string, number?][], v = 'x2="0" y2="1"') => `<linearGradient id="${id}" ${v}>${st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`
  return (
    halo('haloI', '#ffb45a', 1, 430) +
    halo('haloD', '#ffb45a', 1, 470) +
    halo('brillo', '#ffc878', 0.9) +
    halo('tibio', '#ffb45a', 0.75, 600) +
    halo('luna', '#a9c1ee', 0.8) + defsLuna('#eef3ff', '#c9d6f2') +
    lin('cielo', [[0, '#0a1226'], [0.45, '#152443'], [0.63, '#344a7a'], [1, '#344a7a']]) +
    lin('calima', [[0, '#3a5078', 0], [0.4, '#3a5078', 0.6], [1, '#24344f', 0.7]]) +
    lin('viga', [[0, '#3c2616'], [0.12, '#53351d'], [0.7, '#3a2414'], [1, '#22140b']]) +
    lin('poste', [[0, '#1a0f08'], [0.3, '#4a2f1a'], [0.75, '#38220f'], [1, '#160c06']], '') +
    lin('regla', [[0, '#2e1c0f'], [0.4, '#5a3a20'], [1, '#33200f']], '') +
    lin('pesa', [[0, '#2c2622'], [0.22, '#857a70'], [0.42, '#5b514a'], [0.8, '#241e1b'], [1, '#393c46']], '') +
    lin('banda', [[0, '#5d3f18'], [0.24, '#f0c878'], [0.45, '#b98a3e'], [0.85, '#4d3212'], [1, '#6c5a48']], '') +
    lin('varilla', [[0, '#d9b06a'], [1, '#6e4a20']], '') +
    lin('campana', [[0, '#4d3216'], [0.2, '#d2a254'], [0.36, '#a87434'], [0.7, '#573619'], [0.93, '#2e1b0d'], [1, '#4a4238']], '') +
    lin('yugo', [[0, '#5b3a20'], [1, '#27170c']]) +
    lin('hierro', [[0, '#4a3e36'], [0.5, '#332a25'], [1, '#231c18']], 'gradientUnits="userSpaceOnUse" x1="1190" y1="340" x2="1600" y2="760"') +
    lin('lustre', [[0, '#fff0c4', 0.62], [0.28, '#ffe2a0', 0.16], [0.52, '#1a0c03', 0.2], [0.82, '#1a0c03', 0.42], [1, '#ffcf8a', 0.1]], 'x1=".12" y1=".08" x2=".88" y2=".92"') +
    lin('tablero', [[0, '#4a2d18'], [0.45, '#33200f'], [1, '#1f1209']], 'gradientUnits="userSpaceOnUse" x1="1190" y1="330" x2="1540" y2="780"') +
    lin('repisa', [[0, '#8a5c36'], [0.4, '#5d3b20'], [1, '#2c1a0d']]) +
    lin('boca', [[0, '#0a0502'], [1, '#4a2f16']]) +
    lin('cobrizo', [[0, '#6b3a1e'], [0.3, '#d08a55'], [0.6, '#8f4e2a'], [1, '#42210f']], '') +
    lin('techo', [[0, '#080503'], [1, '#170e08']]) +
    lin('suelo', [[0, '#1b110a'], [0.35, '#2a1a0f'], [1, '#130b06']]) +
    lin('tarima', [[0, '#6b452a'], [0.18, '#4a2e19'], [1, '#22140b']]) +
    lin('cajon', [[0, '#5e3d24'], [1, '#2a190d']], 'gradientUnits="userSpaceOnUse" x1="230" y1="790" x2="290" y2="880"') +
    lin('cajon2', [[0, '#4a2e19'], [1, '#1d1108']]) +
    lin('bajoTarima', [[0, '#080402', 0.85], [0.5, '#080402', 0.6], [1, '#080402', 0]]) +
    lin('sombraPanel', [[0, '#080402', 0], [1, '#080402', 0.7]], '') +
    lin('sombraPesa', [[0, '#080402', 0], [0.4, '#080402', 0.6], [1, '#080402', 0]], '') +
    lin('pata', [[0, '#2a190d'], [0.3, '#4a2f1a'], [1, '#1d1108']], '') +
    lin('sombraViga', [[0, '#080402', 0.75], [1, '#080402', 0]]) +
    lin('caja', [[0, '#6b4820'], [0.14, '#d2a254'], [0.34, '#94662f'], [0.8, '#5b3d18'], [1, '#33200d']], '') +
    lin('chapa', [[0, '#6e4a22'], [0.5, '#543717'], [1, '#38230e']]) +
    lin('tambores', [[0, '#5a4527'], [0.24, '#dcc48f'], [0.5, '#f7eaca'], [0.76, '#d3b983'], [1, '#4d3a20']]) +
    `<filter id="vaho" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="7"/></filter><radialGradient id="tambor"><stop offset=".7" stop-color="#0c0502" stop-opacity=".5"/><stop offset=".86" stop-color="#0c0502" stop-opacity=".1"/><stop offset="1" stop-color="#0c0502" stop-opacity=".6"/></radialGradient><radialGradient id="cubo" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#fff2cf" stop-opacity=".6"/><stop offset=".45" stop-color="#fff2cf" stop-opacity=".05"/><stop offset="1" stop-color="#120702" stop-opacity=".55"/></radialGradient>` +
    `<radialGradient id="caida"><stop offset=".55" stop-color="#080402" stop-opacity=".62"/><stop offset=".82" stop-color="#080402" stop-opacity=".34"/><stop offset="1" stop-color="#080402" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="lenteja" cx=".32" cy=".3" r=".78"><stop offset="0" stop-color="#ffe9b0"/><stop offset=".3" stop-color="#d7a552"/><stop offset=".75" stop-color="#7d5422"/><stop offset="1" stop-color="#4c3116"/></radialGradient>` +
    `<radialGradient id="charco"><stop offset="0" stop-color="#8ea9dc" stop-opacity=".2"/><stop offset=".7" stop-color="#7d9ad0" stop-opacity=".13"/><stop offset=".9" stop-color="#7d9ad0" stop-opacity=".07"/><stop offset="1" stop-color="#7d9ad0" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="llama" cy=".55"><stop offset="0" stop-color="#fff3c9"/><stop offset=".5" stop-color="#ffc46a"/><stop offset="1" stop-color="#c8742a"/></radialGradient>` +
    `<radialGradient id="vin" gradientUnits="userSpaceOnUse" cx="800" cy="500" r="1000"><stop offset=".5" stop-color="#060302" stop-opacity="0"/><stop offset="1" stop-color="#060302" stop-opacity=".62"/></radialGradient>`
  )
})()

const REPISA =
  `<g transform="translate(0 566)"><path d="M58 12H198V24H58Z" fill="#080402" fill-opacity=".45"/><path d="M70 10H78V44L70 34ZM176 10H184V34L176 44Z" fill="#2b1a0e"/>` +
  `<g transform="translate(84 -24)"><circle cx="4" cy="5" r="26" fill="url(#caida)"/><g transform="rotate(8)"><use href="#z14" fill="#4a2415" transform="translate(2 2) scale(.56)"/><use href="#z14" fill="#96632f" transform="scale(.56)"/></g><circle r="19" fill="url(#lustre)"/><circle r="6" fill="#1a0e07"/></g>` +
  `<path d="M112 0V-38H121V0ZM133 0V-34H141V0Z" fill="#5b2f22"/><path d="M121 0V-42H133V0Z" fill="#2f4038"/><path d="M112 -31H121V-28H112ZM121 -34H133V-31H121ZM133 -27H141V-24H133Z" fill="#c89a4e" fill-opacity=".7"/>` +
  `<path d="M152 0L156 -20Q158 -26 166 -26Q174 -26 176 -20L180 0Z" fill="url(#cobrizo)"/><path d="M163 -26L165 -34H167L169 -26ZM174 -20L194 -40L195.5 -38.5L178 -14Z" fill="#a5663c"/>` +
  `<path d="M52 0H200V10H52Z" fill="url(#repisa)"/>` +
  `<g fill="#0b0503" fill-opacity=".4" transform="translate(4 5)"><path d="M92 24h7v62h-7zM84 18h23v12h-23zM126 26h8v56h-8zM153 40L147 86H152L159 54L166 86H171L165 40Z"/></g>` +
  `<path d="M92 28H99L100 84Q95.5 90 91 84Z" fill="#7a4d29"/><path d="M83 20H103Q109 21 110 28H103L101 31H83Z" fill="#7b7169"/><path d="M126 36H134L133 82Q130 86 127 82Z" fill="#7b7169"/><path d="M123 16V26Q123 38 130 38Q137 38 137 26V16L133 20V27Q130 30 127 27V20Z" fill="#8c8178"/><path d="M153 45C143 55 143 70 147 86L152 85C150 71 152 60 160 50ZM165 45C175 55 175 70 171 86L166 85C168 71 166 60 158 50Z" fill="#6b2f22"/><path d="M152 46C147 38 149 26 157 19L158.500 36L163 47L159 52ZM166 46C171 38 169 26 161 19L159.500 36L155 47L159 52Z" fill="#7b7169"/><circle cx="159" cy="45" r="3" fill="#a99c90"/><path d="M85 21H102V22.500H85ZM93 31H94.500V80H93ZM127.500 40H129V78H127.500Z" fill="#fff" fill-opacity=".2"/><g fill="#a99c90"><circle cx="95.500" cy="17" r="2"/><circle cx="130" cy="14" r="2"/><circle cx="159" cy="16" r="2"/></g></g>`

const POLEAS = [[284, 224], [1194, 224]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-7-30H7V4H-7Z" fill="#3b3029"/><circle r="20" fill="#7d5426"/><circle r="20" fill="url(#cubo)"/><circle r="14" fill="#3d2712"/><circle r="6" fill="#a08a72"/></g>`).join('')
const PAJA = Array.from({ length: 30 }, (_, i) => {
  const x = 219 + i * 3.1
  const cae = i % 4 === 1 ? entC(8, 16) : entC(-3, 4)
  return `M${f1(x)} ${f1(entC(788, 793))}q${entC(3, 8)} ${f1(cae > 5 ? -4 : entC(-7, -3))} ${entC(9, 17)} ${f1(cae)}`
})
const CAJON =
  '<ellipse cx="270" cy="881" rx="72" ry="8" fill="url(#caida)"/><path d="M216 792H314V880H216Z" fill="#120904"/><path d="M216 794H314V819H216ZM216 822H314V849H216ZM216 852H314V879H216Z" fill="url(#cajon)"/>' +
  `<path d="${vetasCajon()}" fill="#140a04" fill-opacity=".6"/><path d="M212 788H227V881H212ZM303 788H318V881H303Z" fill="#4b2f1a"/><path d="M212 788H214V881H212ZM303 788H305V881H303ZM216 794H314V795.200H216ZM216 822H314V823.200H216ZM216 852H314V853.200H216Z" fill="#c08a55" fill-opacity=".35"/><path d="M224 788H227V881H224ZM315 788H318V881H315Z" fill="#0a0502" fill-opacity=".4"/>` +
  `<path d="${[806, 835, 865].map(y => [219.5, 310.5].map(x => `M${x - 1.6} ${y}a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0`).join('')).join('')}" fill="#1a0f08"/><path d="M219 793C232 783 296 782 313 793Z" fill="#6a4f2c"/><g fill="none" stroke-linecap="round"><path d="${PAJA.filter((_, i) => i % 2).join('')}" stroke="#7d5f35" stroke-width="1.8"/><path d="${PAJA.filter((_, i) => i % 2 === 0).join('')}" stroke="#b08e54" stroke-width="1.3"/></g>`
const ROLLO = [0, 1, 2, 3].map(i => `<path d="M${1212 + (i % 2) * 3} ${926 - i * 9}a44 10 0 1 0 88 0a44 10 0 1 0-88 0" stroke="${['#35281a', '#42321f', '#3b2d1c', '#4d3b26'][i]}"/><path d="M${1212 + (i % 2) * 3} ${926 - i * 9}a44 10 0 1 0 88 0" stroke="#7a6140" stroke-opacity=".5" stroke-width="5" stroke-dasharray="1.500 4"/>`).join('')
const BAJO_MESA =
  `<ellipse cx="1262" cy="936" rx="62" ry="9" fill="url(#caida)"/><g fill="none" stroke-width="9">${ROLLO}<path d="M1296 902C1318 912 1316 934 1340 938" stroke="#42321f" stroke-width="7" stroke-linecap="round"/></g>` +
  `<ellipse cx="1514" cy="936" rx="74" ry="9" fill="url(#caida)"/><path d="M1452 884H1576V936H1452Z" fill="#35220f"/><path d="M1452 884H1576V886H1452ZM1452 910H1576V911.500H1452Z" fill="#a06a38" fill-opacity=".35"/><path d="M1452 908H1576V910H1452Z" fill="#0c0502"/><g transform="translate(1494 872)rotate(9)scale(.62)"><use href="#z16" fill="#3a2110" transform="translate(3 4)"/><use href="#z16" fill="#6b4524"/><circle r="38" fill="url(#lustre)"/><circle r="10" fill="#120904"/></g><g transform="translate(1540 878)scale(.5)"><use href="#z14" fill="#4d4a47"/><circle r="32" fill="url(#lustre)"/><circle r="9" fill="#120904"/></g><path d="M1448 890H1580V938H1448Z" fill="url(#cajon2)"/><path d="M1448 890H1580V891.800H1448ZM1448 914H1580V915.500H1448Z" fill="#a06a38" fill-opacity=".4"/><path d="M1448 912H1580V914H1448Z" fill="#0c0502"/>`
const TARIMA = `<path d="M1130 ${BY}H1640V1000H1130Z" fill="url(#bajoTarima)"/>${BAJO_MESA}<path d="M1164 850H1392V872H1164ZM1424 850H1640V872H1424Z" fill="#2c1a0e"/><path d="M1164 850H1392V852H1164ZM1424 850H1640V852H1424Z" fill="#a06a38" fill-opacity=".3"/><ellipse cx="1152" cy="940" rx="34" ry="6" fill="url(#caida)"/><ellipse cx="1410" cy="940" rx="36" ry="6" fill="url(#caida)"/><path d="M1136 ${BY + 26}H1164V940H1136ZM1392 ${BY + 26}H1424V940H1392Z" fill="url(#pata)"/><path d="M1138 ${BY + 28}H1392V${BY + 36}H1138ZM1424 ${BY + 28}H1640V${BY + 36}H1424Z" fill="#060302" fill-opacity=".55"/><path d="M1120 ${BY}H1660V${BY + 28}H1120Z" fill="url(#tarima)"/><path d="${vetas(1120, BY + 6, 520, 20, 9)}" fill="#140a04" fill-opacity=".5"/>`
const TAMBOR = `<g transform="translate(${R('a').x} ${R('a').y})"><circle r="77" fill="#5a3b20"/><circle r="77" fill="url(#tambor)"/></g>`

const PALOMA_POSADA =
  '<path d="M-3-5L-4 0H-6V.8H-1.5V0H-2.6L-1.6-5ZM2-5L1 0H-1V.8H3.5V0H2.4L3.4-5Z" fill="#b5705a"/><path d="M-21-3L-19.5-6C-14-9-11-15-4-17C1-18.5 3-21 4-23.5C5-27 11-28 12.5-24L16-22.5L12.3-21.5C12.5-14 8.5-7 1-5C-5-3.5-12-5-21-3Z" fill="#6f7688"/><path d="M4.5-22C5-19 9-18 12-19.5C12-16 11-13.5 9.5-11.5C5-13 3-17 4.5-22Z" fill="#5c7a78"/><path d="M-17.5-5.5C-12-9-9-14.5-3-14.5C2-14.5 4-11 1-8.5C-3-5.5-10-6-17.5-5.5Z" fill="#8f97a8"/><path d="M-13-7L-6-12.5L-4.5-12L-10-6.8ZM-8.5-6.7L-2-11.5L-.5-10.8L-5.5-6.5Z" fill="#474d5d"/><circle cx="9.3" cy="-24.3" r="1" fill="#1a1210"/>'
const ALA = 'M-6 0C-10-12-8-26 2-36C5-26 8-12 7 0Z'
const PALOMA_VUELO = (aleteo: string) =>
  `<g transform="translate(-1 -1)"><g class="al" style="${aleteo}"><path d="${ALA}" fill="#565d70"/></g></g><path d="M-26-1L-16-4C-10-8 2-9 8-7C11-10 17-10 19-6L23-4.5L19-3C16 3 6 6-4 4C-11 3-15 1-26 3Z" fill="#6f7688"/><path d="M10-7C11-3 15-2 18-3C15 1 11 3 8 3C7-1 8-5 10-7Z" fill="#5c7a78"/><circle cx="16" cy="-6.5" r="1" fill="#1a1210"/><g class="al" style="${aleteo}"><path d="${ALA}" fill="#8f97a8"/><path d="M-6-9C-7-20-4-29 2-36C1-26 0-17-1-9Z" fill="#474d5d"/></g>`
const CARTA = '<path d="M19-5H33V5H19Z" fill="#f3e6c8"/><path d="M19-5L26 1.5L33-5V-4L26 2.8L19-4Z" fill="#a98f66"/>'
const PALOMA: P = [303, 790]
// [porcentaje, x, y, giro]: sale con la carta por lo alto de la torre y vuelve sin ella a su cajón.
const VUELO: [number, number, number, number][] = [
  [0, 303, 778, 0], [5, 304, 768, -20], [14, 372, 640, -52], [24, 424, 440, -66], [34, 446, 200, -72], [44, 440, -70, -72],
  [45, 96, -70, 52], [54, 84, 90, 62], [65, 104, 300, 58], [76, 150, 500, 50], [87, 224, 672, 38], [95, 290, 768, 8], [100, 303, 778, 0],
]

const LLAVE = '<path d="M-7-20V-10Q-7 2 0 2Q7 2 7-10V-20L3-16V-9Q0-6-3-9V-16Z" fill="#a39a90"/><path d="M-4 0H4L3 48Q0 52-3 48Z" fill="#8c8178"/><path d="M-4 0H-1.5L-1 50Q-2.5 50-3 48Z" fill="#c9bfb2"/>'
const TRABA: P = [R('a').x + RP(36) * Math.cos(rad(-33)), R('a').y + RP(36) * Math.sin(rad(-33))]
const [T_CAE, T_TRABA, T_SUELTA] = [0.3, 1.6, 1.95]
const D_ERROR = 2.6
const CHISPAS = Array.from({ length: 12 }, (_, i) => ({ x: ent(-95, 80), y: ent(-70, 60), d: T_CAE + (i % 3) * 0.42, l: ent(9, 17) }))

const POLVO = Array.from({ length: 2 }, () => Array.from({ length: 18 }, () => `<circle cx="${ent(1196, 1590)}" cy="${ent(330, 640)}" r="${ent(0.8, 2)}"/>`).join(''))
const POLVO_VIGA = Array.from({ length: 3 }, () => Array.from({ length: 12 }, () => `<circle cx="${rnd() < 0.4 ? ent(60, 400) : ent(1190, 1420)}" cy="${ent(198, 226)}" r="${ent(0.8, 1.9)}"/>`).join(''))
const MOTAS = [0, 1].map(() => Array.from({ length: 8 }, () => `<circle cx="${ent(1200, 1560)}" cy="${ent(400, 760)}" r="${ent(0.8, 1.7)}"/>`).join(''))
const DESTELLO = '<circle r="26" fill="url(#brillo)"/><path d="M0-15Q1.3-1.3 15 0Q1.3 1.3 0 15Q-1.3 1.3-15 0Q-1.3-1.3 0-15Z" fill="#fff3cf"/>'
const SENAL = { aprueba: ['#7dffb0', '0%,100%{opacity:0}10%,42%{opacity:1}56%{opacity:.35}68%,86%{opacity:1}'], reprueba: ['#ff5a48', '0%,22%,44%,100%{opacity:0}6%,18%,28%,40%,52%,84%{opacity:1}'] } as const

const U = 3.6
const UA = 2.1
const PISO = BY + 1
const REPOSO: P = [1446, PISO]
const D_TAREA = 11
const TAREA = recorrido('kt', [[0, ...REPOSO, 1], [0.065, ...REPOSO, -1], [0.08, ...REPOSO, -1], [0.21, 1352, PISO, -1], [0.405, 1352, PISO, 1], [0.42, 1352, PISO, 1], [0.63, 1500, PISO, 1], [0.805, 1500, PISO, -1], [0.82, 1500, PISO, -1], [0.895, ...REPOSO, -1], [0.915, ...REPOSO, 1], [1, ...REPOSO, 1]], D_TAREA)
const ACEITERA = '<path d="M-1.4 2.5H.5V5.6H-1V4.8H-.3V3.3H-1.4Z" fill="#8f4e2a"/><path d="M-4.6 6L-4.1 2.6Q-3.9 1.5-2.7 1.5Q-1.5 1.5-1.3 2.6L-.8 6Z" fill="url(#cobrizo)"/><path d="M-3.2 1.6L-3 .4H-2.4L-2.2 1.6ZM-4.1 3.2L-7.6.3L-7.3-.1L-3.7 2.4Z" fill="#a5663c"/>'
const enMano = (lado: string, alza: string) => `<g${lado}><g${alza}>${ACEITERA}</g></g>`
const A_LA_DERECHA = ' transform="translate(17 0)scale(-1 1)"'
const CSS_TAREA =
  TAREA.css +
  `.ktf{animation:ktf ${D_TAREA}s steps(1) infinite}@keyframes ktf{0%{transform:scaleX(-1)}6.5%{transform:scaleX(1)}40.5%{transform:scaleX(-1)}80.5%{transform:scaleX(1)}91.5%,100%{transform:scaleX(-1)}}` +
  `.ktl{animation:ktl ${D_TAREA}s linear infinite}@keyframes ktl{0%,100%{transform:translateY(4px)}3%,21%{transform:translateY(0)}24%,38%{transform:translateY(-4px) rotate(-16deg)}41%,63%{transform:translateY(0)}66%,78%{transform:translateY(-4px) rotate(-16deg)}81%,96%{transform:translateY(0)}}`

// Tendido queda sobre la tarima, no delante de su canto.
const CSS_CHISPA = '.cs{opacity:0;animation:cs .55s cubic-bezier(.1,.7,.5,1) 1 both}@keyframes cs{0%{opacity:0;transform:translate(0,0)}8%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y))}}'
const CSS_CAIDA = CSS_TROPIEZO.replaceAll('translate(-16px,0)', 'translate(-14px,-27px)')

const PUESTOS = [1204, 1244, 1284]
const SALIDA = 1690
const cepillo = (x: number) => {
  const l = PISO + 2 - (R('a').y + Math.sqrt((RP(36) + 4) ** 2 - (x + 12 - R('a').x) ** 2))
  return `<path d="M-1.1 4H1.1V${f1(12 - l)}H-1.1Z" fill="#b98a55"/><path d="M-5.5 ${f1(8 - l)}H5.5V${f1(12.5 - l)}H-5.5Z" fill="#6b3f22"/><path d="M-5 ${f1(8 - l)}L-5.5 ${f1(3.5 - l)}H5.5L5 ${f1(8 - l)}Z" fill="#e2cfa4"/>`
}
const CEPILLOS = PUESTOS.map(cepillo)

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const retraso = retrasoEvento(s, ahoraMs)
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -42)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.72 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#b59a74"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr', T_CAE)}">${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const vuelta = !enTarea(s) && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), REPOSO, s.tareaMs, ahoraMs) : null
  if (enTarea(s)) {
    reglas.push(CSS_TAREA, `[class^=kt]{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>${enMano(' class="ktf" style="transform-origin:8.5px 0"', ' class="ktl"')}`
    principal = `<g transform="translate(${REPOSO[0]} ${REPOSO[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g>`
  } else if (vuelta && t < vuelta.dur + 0.3) {
    const fin = vuelta.dur + 0.3
    reglas.push(vuelta.css, `.kcl{animation:kcl ${fin.toFixed(2)}s linear ${(-t).toFixed(3)}s 1 both}@keyframes kcl{0%,${((vuelta.dur / fin) * 100).toFixed(1)}%{transform:translateY(0)}100%{transform:translateY(4px)}}`)
    const rumbo = Math.sign(REPOSO[0] - TAREA.lugar(faseAlParar(s, D_TAREA))[0]) || -1
    principal = figura(REPOSO, escala(U, sombra()) + evento(escala(U, sprite({ anda: vuelta.vivo ? vuelta.restante : false, mira: vuelta.vivo ? rumbo : -1 }) + enMano(A_LA_DERECHA, ' class="kcl"'))), vuelta.vivo ? 'kv' : '')
  } else {
    const acuesta = enCurso(s.inactivoMs, ahoraMs, 900)
    if (acuesta) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="-1"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const patas = s.inactivo && !acuesta ? '' : '<use href="#k1"/>'
    const suelta = enMano(A_LA_DERECHA, ' transform="translate(0 4)"')
    principal = figura(REPOSO, escala(U, sombra()) + escala(U, suelta) + evento(escala(U, patas + respira + (s.espera ? GLOBO : '') + (s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''))))
  }

  let cepilla = false
  const ayudantes = PUESTOS.map((x, i) => {
    const [puesto, fuera]: P[] = [[x, PISO + 2], [SALIDA, PISO + 2]]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera!, puesto!, s.ayudantesMs, ahoraMs, i * 0.7) : sale ? paseo(`kas${i}`, puesto!, fuera!, s.ayudantesMs, ahoraMs, (PUESTOS.length - i) * 0.5) : null
    if (sale && !p?.vivo) return ''
    if (p?.vivo) reglas.push(p.css)
    else cepilla = true
    const mango = `<g transform="translate(12 -12)"><g${p?.vivo ? '' : ` class="cp" style="animation-delay:${enFase(ahoraMs, 1.4, i * 0.43)}"`}>${CEPILLOS[i]}</g></g>`
    const cuerpo = escala(UA, sprite({ mira: sale ? 1 : p?.vivo ? -1 : 1, anda: p?.vivo ? p.restante : false }))
    return figura(sale ? fuera! : puesto!, escala(UA, sombra()) + evento(mango + cuerpo, true), p?.vivo ? `${entra ? 'kae' : 'kas'}${i}` : '')
  }).join('')
  if (cepilla) reglas.push('.cp{animation:cp .7s ease-in-out infinite alternate}@keyframes cp{from{transform:translateY(.8px) rotate(-6deg)}to{transform:translateY(-.8px) rotate(6deg)}}')
  return principal + ayudantes
}

const VUELTA = 96
const K_RUEDAS = 3
const PASO_PENDULO = 3.2
const K_PENDULO = 2
const IND_ALTO = 172
const DIENTES_IND = 21
// Contador mecánico: caja de latón con dos hileras de tambores, sobre un pedestal que sigue bajo el borde.
const tambores = (t: string) => `x="${[...t].map((_, i) => 157.5 - (t.length - 1 - i) * 15).join(' ')}"`
const CAJA_IND = 'M4 118V20Q4 8 16 8H52C60 8 62 2 66-2C74-12 110-12 118-2C122 2 124 8 132 8H168Q180 8 180 20V118Z'
const CONTADOR =
  '<path d="M14 128H176V250H14Z" fill="#080402" fill-opacity=".5"/><path d="M10 126H174V250H10Z" fill="url(#pata)"/><path d="M24 142H160V250H24Z" fill="#120904" fill-opacity=".6"/><path d="M29 147H155V250H29Z" fill="#3a2414"/><path d="M29 147H155V148.500H29ZM10 126H11.500V250H10Z" fill="#c08a55" fill-opacity=".45"/><path d="M0 117H184V129H0Z" fill="url(#tarima)"/><path d="M0 117H184V118.500H0Z" fill="#e0b27a" fill-opacity=".5"/><path d="M8 129H176V135H8Z" fill="#080402" fill-opacity=".5"/>' +
  `<path d="M178 58H188V70H178Z" fill="#4d3212"/><path d="M185 61L199 36L203 38L190 67Z" fill="#8a6230"/><circle cx="201" cy="35" r="6" fill="#5e2a1d"/><circle cx="201" cy="35" r="6" fill="url(#cubo)"/>` +
  `<path d="${CAJA_IND}" fill="url(#caja)"/><path d="${CAJA_IND}" fill="url(#chapa)" transform="translate(4.600 5.500)scale(.95)"/><path d="M4 20Q4 8 16 8H52C60 8 62 2 66-2C74-12 110-12 118-2C122 2 124 8 132 8H168Q177 8 179.500 16C176 11 172 10 168 10H131C122 10 120 3 116 0C108-9 76-9 68 0C64 3 62 10 53 10H16Q6 10 6 20V118H4Z" fill="#ffe2a0" fill-opacity=".6"/>` +
  '<g transform="translate(92 2)scale(.13)"><use href="#z14" fill="#e0b25e"/><circle r="16" fill="#3a2410"/></g>' +
  [18, 68].map(y => `<path d="M100 ${y - 3}H170V${y + 29}H100Z" fill="#2a180a"/><path d="M100 ${y + 27.5}H170V${y + 29}H100ZM168.500 ${y - 3}H170V${y + 29}H168.500Z" fill="#ffe2a0" fill-opacity=".35"/>${[0, 1, 2, 3].map(i => `<path d="M${105.500 + i * 15} ${y}h14v26h-14z" fill="url(#tambores)"/>`).join('')}<path d="M14 ${y + 33}H168V${y + 44}H14Z" fill="#1d1007" fill-opacity=".55"/>`).join('') +
  '<g fill="#f0cb80"><circle cx="11" cy="17" r="2.200"/><circle cx="173" cy="17" r="2.200"/><circle cx="11" cy="111" r="2.200"/><circle cx="173" cy="111" r="2.200"/></g>'
const ESQUINA = esquina('ind', IND_ALTO)
const TICS = Array.from({ length: 6 }, (_, j) => {
  const p = ((0.25 + j / 2) / 3) * 100
  return `${j ? '' : `0%,`}${p.toFixed(2)}%{transform:rotate(${j * 12}deg)}${(p + 1.6).toFixed(2)}%${j === 5 ? ',100%' : ''}{transform:rotate(${(j + 1) * 12}deg)}`
}).join('')
const KF_VUELO = VUELO.map(([p, x, y, g]) => `${p}%{transform:translate(${x}px,${y}px) rotate(${g}deg) scale(${(1 + 0.6 * Math.min(1, Math.min(p, 100 - p) / 22)).toFixed(2)})}`).join('')

const DEFS_FIJOS = apretar(DEFS_LUZ + PIEZAS_EJE + DEFS_RUEDAS)
const FONDO = apretar(`<rect x="-40" y="-20" width="1680" height="1040" fill="url(#cielo)"/>
<g fill="#dfe8ff" fill-opacity=".7">${ESTRELLAS}</g><circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="330" fill="url(#luna)"/><g transform="translate(${LUNA.join(' ')})">${discoLunar(25, '#7186b5')}</g>${NUBES}${TEJADOS}<path d="${VENTANITAS}" fill="#ffc46a" fill-opacity=".75"/>
<path d="M-40-20H1640V1020H-40ZM${CX - RV} ${CY}a${RV} ${RV} 0 1 0 ${2 * RV} 0a${RV} ${RV} 0 1 0 ${-2 * RV} 0Z" fill="#1d130d" fill-rule="evenodd"/>${apretar(SILLARES, 0)}
${DOVELAS}`)
const SALA = apretar(`<rect x="-40" y="-20" width="1680" height="150" fill="url(#techo)"/>${TIRANTES}<rect x="-40" y="196" width="1680" height="70" fill="url(#sombraViga)"/>
<rect x="-40" y="804" width="1680" height="216" fill="url(#suelo)"/><path d="${TABLAS_CLARAS}" fill="#a06a38" fill-opacity=".1"/><path d="${TABLAS_OSCURAS}" fill="#070302" fill-opacity=".28"/><path d="${TABLAS}" fill="#0c0603" fill-opacity=".7"/><path d="M-40 804H1640V818H-40z" fill="url(#sombraViga)"/><g transform="translate(852 893)skewX(38)scale(1.1 -.28)"><circle r="300" fill="url(#charco)"/><use href="#ef" fill="#0b0705" fill-opacity=".34"/></g>
${POSTE(-30, 74)}${POSTE(1562, 80)}${VIGA}${REPISA}${REGLA}${TABLERO}
<path d="M284 204H1194M1214 222V${R('a').y}" stroke="#8a7250" stroke-width="3.400"/><path d="M284 204H1194M1214 222V${R('a').y}" class="tor"/>`)
const MESA = apretar(TARIMA + COJINETES + TAMBOR)
const [CAJON_FIJO, CONTADOR_FIJO, POLEAS_FIJAS] = [CAJON, CONTADOR, POLEAS].map(h => apretar(h))

export function reloj(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const ret = `style="animation-delay:${retraso()}"`
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const antesC = enCurso(s.contextoMs, ahoraMs) ? s.contextoAntes : s.contexto
  const antesL = enCurso(s.limiteMs, ahoraMs) ? s.limiteAntes : s.limite
  const [w0, w1] = [s.trabajoAntes, s.trabajando ? 1 : 0]
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const conLuz = s.trabajando || hayTrabajo
  const reglas: string[] = []
  const compas = unCompas(s, ahoraMs, CSS_CAIDA + CSS_FIESTA + CSS_CHISPA)

  const [c, cA] = [unidad(s.contexto, 3), unidad(antesC, 3)]
  const tren = unionItems(N - 1, c, cA, c !== cA)
  const cambian = tren.total - tren.desde
  const tC = Math.round(transcurrido(s.contextoMs, ahoraMs))
  // Las ruedas se montan de una en una, desde la más cercana a la grande, y se desmontan al revés.
  for (let j = 0; j < cambian; j++) {
    const ini = cambian === 1 ? 10 : (j * 62) / (cambian - 1)
    const [puesta, fuera] = ['opacity:1;transform:none', 'opacity:0;transform:scale(1.3)']
    reglas.push(`.mo${tren.sale ? tren.total - j : tren.desde + j + 1}{animation:mo${j} ${TRANS_MS}ms ease-in-out -${tC}ms 1 both}@keyframes mo${j}{0%,${f1(ini)}%{${tren.sale ? puesta : fuera}}${f1(ini + 36)}%,100%{${tren.sale ? fuera : puesta}}}`)
  }
  const velocidad = (360 / VUELTA) * (s.trabajando ? K_RUEDAS : 1)
  const vivas = RUEDAS.filter(q => q.item <= tren.total)
  if (ev === 'rayo') {
    const temblor = [0.5, -0.4, 0.45, -0.35, 0.3, -0.3]
    const tramos: [number, number][] = [
      [0, 0],
      [T_CAE, 0],
      ...temblor.map((k, i): [number, number] => {
        const t = T_CAE + ((i + 1) * (T_TRABA - T_CAE)) / 7
        return [t, k - velocidad * (t - T_CAE)]
      }),
      [T_TRABA, -velocidad * (T_TRABA - T_CAE)],
      [T_SUELTA, 0.8],
      [T_SUELTA + 0.2, 0],
      [D_ERROR, 0],
    ]
    for (const q of vivas) reglas.push(`.jm${q.id}{animation:jm${q.id} ${D_ERROR}s linear 1 both}@keyframes jm${q.id}{${tramos.map(([t, g]) => `${f1((t / D_ERROR) * 100)}%{transform:rotate(${(g * q.v).toFixed(2)}deg)}`).join('')}}`)
  }
  const dibujar = (q: Rueda) =>
    rueda(q, fase(VUELTA / Math.abs(q.v), K_RUEDAS), q.item > tren.desde ? ` class="mo${q.item}"${tren.sale ? ' opacity="0"' : ''}` : '', ev === 'rayo' ? `animation-delay:${retraso()}` : '')
  const ruedas = [1, 2].map(p => vivas.filter(q => q.plano === p).map(dibujar).join('')).join('')

  const altura = (v: number | null) => PESA0 + (PESA1 - PESA0) * unidad(v, 0)
  const [y, yA] = [altura(s.limite), altura(antesL)]
  if (y !== yA) reglas.push(pasoL('xp', `transform:translateY(${f1(yA)}px)`), pasoL('xk', `transform:scaleY(${((yA - 244) / (y - 244)).toFixed(4)})`))

  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('xt', `opacity:${w0.toFixed(3)}`))
  const alTrabajar = (html: string) => (conLuz ? `<g class="xt" opacity="${w1}">${html}</g>` : '')
  const flama = (extra: number) => llama(fase(2.6, 1, extra, 2))

  const calma = (espera: boolean, quieto: boolean) => (espera ? 0.4 : quieto ? 0.45 : 1)
  const luzA = calma(s.espera, s.inactivo)
  const luz0 = calma(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (luzA !== luz0) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xq', `opacity:${luz0}`))
  const conCalma = (html: string) => (html === '' || (luzA === 1 && luz0 === 1) ? html : `<g class="xq" opacity="${luzA}">${html}</g>`)

  // La luz de un farol, con un hueco para no velar el cristal de la esfera.
  const luzMuro = ([x, hy, r, id]: [number, number, number, string]) => `<path transform="translate(${x} ${hy})" d="M-${r}-${r}H${r}V${r}H-${r}ZM${CX - x - 300} ${CY - hy}a300 300 0 1 0 600 0a300 300 0 1 0-600 0Z" fill="url(#${id})" fill-rule="evenodd"/>`

  const local = ahoraMs / 1000 - new Date(ahoraMs).getTimezoneOffset() * 60
  const aguja = (ciclo: number, html: string) => {
    const v = ((local % ciclo) + ciclo) % ciclo
    return `<g class="gi" style="transform:rotate(${((v / ciclo) * 360).toFixed(2)}deg);animation-duration:${ciclo}s;animation-delay:-${v.toFixed(2)}s">${html}</g>`
  }
  const agujas = `<g transform="scale(-1 1)" fill="#070a12">${aguja(43_200, HORARIO)}${aguja(3_600, MINUTERO)}</g><circle r="24" fill="#0b0f1a"/>`

  const vaiven = fase(PASO_PENDULO, K_PENDULO, 0, 2)
  const brilla = (desfase: number) => `<g class="ds" style="animation-delay:${retraso(desfase)}">${DESTELLO}</g>`
  const fugaz = ev === 'fugaz'
  const pendulo = `<g transform="translate(${PEX} ${PEY})"><g class="pe" style="transform:rotate(3deg);${vaiven}">${PENDULO}${fugaz ? `<g transform="translate(-12 397)">${brilla(0.05)}</g>` : ''}</g></g>`
  const escape = `<path d="M${PEX - 12} 196H${PEX + 12}L${PEX + 8} 306Q${PEX} 316 ${PEX - 8} 306Z" fill="url(#hierro)"/><circle cx="${PEX}" cy="206" r="2.600" fill="#8a7a6c"/><circle cx="${PEX}" cy="250" r="2.600" fill="#8a7a6c"/><g transform="translate(${PEX} 288)"><circle cx="5" cy="8" r="44" fill="url(#caida)"/><g class="es" style="${fase(PASO_PENDULO * 3, K_PENDULO)}">${RUEDA_ESCAPE}</g><circle r="24" fill="none" stroke="url(#lustre)" stroke-width="5"/><circle r="8" fill="#c59646"/><circle r="8" fill="url(#cubo)"/></g><g transform="translate(${PEX} ${PEY})"><g class="an" style="transform:rotate(4deg);${vaiven}">${ANCORA}</g></g>`

  const suena = ev === 'cometa'
  const campana = `<g transform="translate(1318 177)">${YUGO}<g transform="translate(0 -32)"><g${suena ? ` class="cb" ${ret}` : ''}><g transform="translate(0 32)">${BOCA}<g${suena ? ` class="cv" ${ret}` : ''}>${BADAJO}</g>${CAMPANA}${suena ? `<g class="cd" ${ret}><path d="M-41 22C-38 4-24-4 0-4C10-4 18-3 24 0C10 30 4 90-6 124C-40 124-62 128-76 138C-76 129-66 124-60 112C-48 88-44 58-41 22Z" fill="url(#golpe)"/></g>` : ''}</g></g></g></g>`

  const vuela = ev === 'envio'
  const paloma = `<g transform="translate(${PALOMA[0]} ${PALOMA[1]})">${vuela ? `<g class="pp" ${ret}>${PALOMA_POSADA}</g>` : PALOMA_POSADA}</g>`
  const vuelo = vuela ? `<g class="pf" ${ret}><g class="pv" ${ret}>${PALOMA_VUELO(`animation-delay:${retraso()}`)}<g class="pc" ${ret}>${CARTA}</g></g></g>` : ''

  let evento = ''
  if (fugaz) evento = `<g transform="translate(1216 578)">${brilla(0.55)}</g><g transform="translate(1290 226)">${brilla(1.05)}</g>`
  else if (suena) evento = `<g fill="#e8c48a">${POLVO_VIGA.map((p, i) => `<g class="pb" style="animation-delay:${retraso(0.25 + i * 0.4)}">${p}</g>`).join('')}</g>`
  else if (ev === 'compacta')
    evento =
      RUEDAS.filter(q => q.brazos && q.item <= tren.total).map(q => `<g transform="translate(${f1(q.x)} ${f1(q.y)})"><g class="pn" ${ret}><circle r="${f1(RP(q.z) * 1.05)}" fill="url(#nubePolvo)"/></g></g>`).join('') +
      `<g fill="#f0d29a">${POLVO.map((p, i) => `<g class="pg pg${i}" ${ret}>${p}</g>`).join('')}</g>`
  else if (ev === 'rayo')
    evento =
      `<g transform="translate(${f1(TRABA[0])} ${f1(TRABA[1])})"><g class="ce" ${ret}><circle r="80" fill="url(#ascua)"/></g><g class="ll" ${ret}>${LLAVE}</g>` +
      `${CHISPAS.map(k => `<g class="cs ${compas.en('cs', k.d)}" style="--x:${k.x}px;--y:${k.y}px"><path d="M${-k.l / 2}-1.5L${k.l / 2} 0L${-k.l / 2} 1.5Z" fill="#ffd98a" transform="rotate(${f1((Math.atan2(k.y, k.x) * 180) / Math.PI)})"/></g>`).join('')}</g>`

  const senal = ev === 'aprueba' || ev === 'reprueba' ? SENAL[ev] : null
  if (senal) reglas.push(`.sl{opacity:0;animation:sl 2.6s ease-out 1 both}@keyframes sl{${senal[1]}}`)
  const farolSenal = senal ? `<g class="sl" ${ret}><circle r="150" fill="url(#senal)"/><g transform="scale(.95)"><path d="${VIDRIO}" fill="${senal[0]}"/><path d="M0 14C-6 8-4 1 0-8C4 1 6 8 0 14Z" fill="#fff" fill-opacity=".85"/>${REJA}</g></g>` : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${FAROL_T[0]} ${FAROL_T[1]})`, 240, `<ellipse cy="25" rx="130" ry="7" fill="url(#leg)"/><g transform="scale(.95)"><path d="${VIDRIO}" fill="${AMBAR}"/><path d="M0 14C-6 8-4 1 0-8C4 1 6 8 0 14Z" fill="#fff0cc"/>${ARMAZON}${REJA}</g>`)

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  const rueda0 = (paso: typeof textoC, i: number) => [paso(`xi${i}`, 'opacity:0;transform:translateY(-9px)'), paso(`xo${i}`, 'opacity:1', 'opacity:0;transform:translateY(9px)')]
  if (fundeC) reglas.push(...rueda0(textoC, 0))
  if (fundeL) reglas.push(...rueda0(textoL, 1))
  const cremallera = (yc: number, desde: number, hasta: number) =>
    `M${f1(18 + desde * 6.9)} ${yc + 6}V${yc}` + Array.from({ length: hasta - desde }, (_, i) => `l1.2 0l1.4-6h2.4l1.4 6h.5`).join('') + 'v6z'
  const fila = (yf: number, etiqueta: string, v: number | null, previo: number | null, antes: number | null, i: number, funde: boolean, paso: typeof pasoC) => {
    const [k, kA] = [unidad(v, 0), unidad(antes, 0)]
    const du = unionItems(DIENTES_IND, k, kA, k !== kA)
    const cambia = du.total > du.desde
    if (cambia) reglas.push(paso(`xr${i}`, `opacity:${+du.sale}`))
    return (
      `<text x="18" y="${yf + 17}" class="et">${etiqueta}</text><text ${tambores(pct(v))} y="${yf + 19}" class="va${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text ${tambores(pct(previo))} y="${yf + 19}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}` +
      `<path d="${cremallera(yf + 36, 0, DIENTES_IND)}" fill="#160b05"/>${du.desde ? `<path d="${cremallera(yf + 36, 0, du.desde)}" fill="#f3c566"/>` : ''}${cambia ? `<path class="xr${i}" opacity="${+!du.sale}" d="${cremallera(yf + 36, du.desde, du.total)}" fill="#f3c566"/>` : ''}`
    )
  }
  const indicador =
    `<g class="ind">${CONTADOR_FIJO}${fila(18, etq.contexto, s.contexto, s.contextoTxt, antesC, 0, fundeC, pasoC)}${fila(68, etq.limite, s.limite, s.limiteTxt, antesL, 1, fundeL, pasoL)}<path d="M105 18H165V25H105zM105 68H165V75H105z" fill="#0a0502" fill-opacity=".3"/></g>`

  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  if (s.clawd && (suena || vuela)) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_CAIDA)

  const CSS_EVENTO: Record<string, string> = {
    fugaz: '.ds{opacity:0;animation:ds .95s ease-in-out 1 both}@keyframes ds{0%{opacity:0;transform:scale(.2)}38%{opacity:1;transform:scale(1) rotate(20deg)}100%{opacity:0;transform:scale(.3) rotate(55deg)}}',
    cometa:
      '.cb{animation:cb 2.8s ease-in-out 1 both}@keyframes cb{0%,100%{transform:none}9%{transform:rotate(-10deg)}24%{transform:rotate(9.5deg)}39%{transform:rotate(-8deg)}54%{transform:rotate(6deg)}69%{transform:rotate(-3.8deg)}83%{transform:rotate(1.8deg)}93%{transform:rotate(-.6deg)}}' +
      '.cv{animation:cv 2.8s ease-in-out 1 both}@keyframes cv{0%,100%{transform:none}13%{transform:rotate(9deg)}28%{transform:rotate(-10deg)}43%{transform:rotate(8.5deg)}58%{transform:rotate(-6.5deg)}73%{transform:rotate(4deg)}87%{transform:rotate(-2deg)}}' +
      '.cd{opacity:0;animation:cd 2.8s ease-out 1 both}@keyframes cd{0%,8%,24%,40%,56%,100%{opacity:0}13%{opacity:1}28%{opacity:.9}43%{opacity:.7}59%{opacity:.4}}' +
      '.pb{opacity:0;animation:pb 1.7s ease-in 1 both}@keyframes pb{0%{opacity:0;transform:translateY(-6px)}18%{opacity:.8}100%{opacity:0;transform:translate(6px,230px)}}',
    compacta:
      '.pn{opacity:0;animation:pn 2s ease-out 1 both}@keyframes pn{0%{opacity:0;transform:scale(.55)}22%{opacity:.95}100%{opacity:0;transform:translateY(64px) scale(1.55)}}' +
      '.pg{opacity:0;animation:pg0 2.4s ease-in 1 both}.pg1{animation-name:pg1}@keyframes pg0{0%{opacity:0;transform:translateY(-8px)}15%{opacity:.95}60%{opacity:.7}85%,100%{opacity:0;transform:translate(-8px,150px)}}@keyframes pg1{0%,20%{opacity:0;transform:translateY(-8px)}34%{opacity:.95}78%{opacity:.7}100%{opacity:0;transform:translate(6px,140px)}}',
    envio:
      `.pv{animation:pv 2.9s linear 1 both}@keyframes pv{${KF_VUELO}}.pf{opacity:0;animation:pf 2.9s linear 1 both}@keyframes pf{0%,2%{opacity:0}4%,96%{opacity:1}99%,100%{opacity:0}}.pp{animation:pp 2.9s linear 1 both}@keyframes pp{0%,2%{opacity:1}4%,96%{opacity:0}99%,100%{opacity:1}}` +
      '.pc{opacity:0;animation:pc 2.9s linear 1 both}@keyframes pc{0%,43%{opacity:1}44.5%,100%{opacity:0}}.al{animation:al .13s ease-in-out 22 alternate both}@keyframes al{from{transform:scaleY(1)}to{transform:scaleY(-.65)}}',
    rayo:
      `.ll{opacity:0;animation:ll ${D_ERROR}s linear 1 both}@keyframes ll{0%{opacity:0;transform:translate(8px,-250px) rotate(-70deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}2%{opacity:1}11.5%{transform:rotate(-142deg)}20%{transform:translate(1px,-1px) rotate(-137deg)}28%{transform:rotate(-143deg)}37%{transform:translate(1px,0) rotate(-138deg)}46%{transform:rotate(-142deg)}54%{transform:translate(0,-1px) rotate(-139deg)}61.5%{transform:rotate(-142deg);animation-timing-function:cubic-bezier(.2,.6,.5,1)}70%{transform:translate(-22px,-48px) rotate(-230deg);animation-timing-function:cubic-bezier(.5,0,.9,.7)}98%{opacity:1}100%{opacity:0;transform:translate(-44px,470px) rotate(-560deg)}}` +
      `.ce{opacity:0;animation:ce ${D_ERROR}s linear 1 both}@keyframes ce{0%,11%{opacity:0}13%{opacity:1}22%{opacity:.5}28%{opacity:1}38%{opacity:.55}45%{opacity:.95}61%{opacity:.7}76%,100%{opacity:0}}` +
      CSS_CHISPA,
  }
  const DEFS_EVENTO: Record<string, string> = {
    cometa: '<linearGradient id="golpe"><stop offset="0" stop-color="#fff0c4" stop-opacity=".1"/><stop offset=".3" stop-color="#fff0c4" stop-opacity=".75"/><stop offset="1" stop-color="#fff0c4" stop-opacity="0"/></linearGradient>',
    compacta: '<radialGradient id="nubePolvo"><stop offset="0" stop-color="#d9b27a" stop-opacity=".66"/><stop offset=".4" stop-color="#c99f66" stop-opacity=".42"/><stop offset=".72" stop-color="#b98c55" stop-opacity=".15"/><stop offset="1" stop-color="#b98c55" stop-opacity="0"/></radialGradient>',
    rayo: '<radialGradient id="ascua"><stop offset="0" stop-color="#fff0c0" stop-opacity=".95"/><stop offset=".1" stop-color="#ff9a3c" stop-opacity=".7"/><stop offset=".35" stop-color="#f2481f" stop-opacity=".3"/><stop offset=".7" stop-color="#d8321a" stop-opacity=".08"/><stop offset="1" stop-color="#d8321a" stop-opacity="0"/></radialGradient>',
  }
  const defsSenal = senal ? `<radialGradient id="senal"><stop offset="0" stop-color="${senal[0]}" stop-opacity=".7"/><stop offset=".12" stop-color="${senal[0]}" stop-opacity=".38"/><stop offset=".4" stop-color="${senal[0]}" stop-opacity=".12"/><stop offset="1" stop-color="${senal[0]}" stop-opacity="0"/></radialGradient>` : ''
  const defsClawd = s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (suena || vuela ? DEFS_FIESTA : '') : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${DEFS_FIJOS}${defsClawd}${defsSenal}${DEFS_EVENTO[ev ?? ''] ?? ''}</defs><style>
.gi,.gh{animation:gi linear infinite}.gh{animation-name:gh}@keyframes gi{from{transform:rotate(0)}to{transform:rotate(360deg)}}@keyframes gh{from{transform:rotate(0)}to{transform:rotate(-360deg)}}
.pe{animation:pe ease-in-out infinite alternate}@keyframes pe{from{transform:rotate(-3.4deg)}to{transform:rotate(3.4deg)}}
.an{animation:an ease-in-out infinite alternate}@keyframes an{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
.es{animation:es linear infinite}@keyframes es{${TICS}}
.fl{animation:fl ease-in-out infinite alternate}@keyframes fl{0%{transform:scale(1,1)}30%{transform:scale(.9,1.08)}55%{transform:scale(1.04,.95)}80%{transform:scale(.94,1.1)}100%{transform:scale(1,.98)}}
.mt{animation:mt ease-in-out infinite alternate}@keyframes mt{from{opacity:.15;transform:translate(0,14px)}to{opacity:.75;transform:translate(10px,-22px)}}
.et{font:700 10.5px Georgia,'Times New Roman',serif;font-variant-numeric:lining-nums;letter-spacing:1px;fill:#ffe9bd}.va{font:700 16.5px Georgia,'Times New Roman',serif;font-variant-numeric:lining-nums;fill:#24140a;text-anchor:middle}.tor{stroke:#bfa478;stroke-width:1.7;stroke-dasharray:5 1.6}
${compas.css((CSS_EVENTO[ev ?? ''] ?? '') + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${FONDO}${conCalma(luzMuro([...FAROL_I, 430, 'haloI']) + luzMuro([...FAROL_D, 470, 'haloD']))}
<g transform="translate(${CX} ${CY})"><path d="${anillo(RV + 6, RV - 2)}" fill="#120b08" fill-rule="evenodd"/>${ESFERA}${agujas}</g>
${SALA}<g transform="translate(${PX} 224)"><g class="xk"><path d="M0 0V${f1(y - 244)}" stroke="#8a7250" stroke-width="3.400"/><path d="M0 0V${f1(y - 244)}" class="tor"/></g></g>
${POLEAS_FIJAS}${campana}${CAJON_FIJO}${paloma}${pendulo}${escape}
<g transform="translate(${PX} 0)"><g class="xp" style="transform:translateY(${f1(y)}px)">${PESA}</g></g>
${MESA}${conCalma(alTrabajar(luzMuro([...FAROL_D, 600, 'tibio'])))}
${ruedas}${EJES_SVG}
<g transform="translate(${FAROL_T[0]} ${FAROL_T[1]}) scale(.95)">${ARMAZON}<path d="${VIDRIO}" fill="#2c241f"/><path d="M-3 18V6H3V18Z" fill="#b9a684"/><path d="M-9-16H-4L-7 16H-11.500Z" fill="#fff" fill-opacity=".12"/>${REJA}<path d="M-13-18L-6-28H-3L-9-18ZM-13-18H-11.500L-13.500 18H-15ZM-15 18H15V19.500H-15Z" fill="#e0b27a" fill-opacity=".4"/></g>
<rect x="-40" y="-20" width="1680" height="1040" fill="url(#vin)"/>
${conCalma(alTrabajar(`<g fill="url(#brillo)" fill-opacity=".5"><circle cx="${FAROL_I[0]}" cy="${FAROL_I[1]}" r="190"/><circle cx="${FAROL_D[0]}" cy="${FAROL_D[1]}" r="170"/></g><g fill="#ffdf9e"><g class="mt" style="${fase(7, 1.5, 0, 2)}">${MOTAS[0]}</g><g class="mt" style="${fase(9, 1.5, 3, 2)}">${MOTAS[1]}</g></g>`))}
<g transform="translate(${FAROL_I[0]} ${FAROL_I[1]}) scale(1.25)"><path d="M-1-101H1V-30H-1Z" fill="#241a13"/>${ARMAZON}${flama(0)}${REJA}</g><g transform="translate(${FAROL_D[0]} ${FAROL_D[1]}) scale(.95)">${ARMAZON}${flama(0.9)}${REJA}</g>
${conCalma([FAROL_I, FAROL_D].map(([x, yf]) => `<circle cx="${x}" cy="${yf}" r="90" fill="url(#brillo)" fill-opacity=".55"/>`).join(''))}${senal ? `<g transform="translate(${FAROL_D[0]} ${FAROL_D[1]})">${farolSenal}</g>` : ''}
${llamada}${clawd}${evento}${vuelo}
${indicador}
</svg>`
}
