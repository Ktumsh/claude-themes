import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala as escalaK, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, type P, zetas } from './clawd.ts'

const { r } = azar(5309)
const fx = (v: number) => +v.toFixed(1)
const rc = (x: number, y: number, w: number, h: number) => `M${fx(x)} ${fx(y)}h${fx(w)}v${fx(h)}h${fx(-w)}z`
const ent = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const elegir = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)]!

// Los racks cercanos se dibujan en su propio espacio (piso en FY) y se escalan a la escena con RS.
const FY = 752
const IB = FY - 18
const U = 8.3
const CAP = 14
const S = 1.23
const TY = -130
const RS = `matrix(${S} 0 0 ${S} 0 ${TY})`
const sy = (y: number) => fx(S * y + TY)
const SUELO = sy(FY)
const CARRO_M = 'matrix(1.25 0 0 1.25 -427.5 -148)'
const TECHO = 186

const LED_C = ['#66ffa3', '#66ddff', '#ffb84d', '#8aaaff']
const CABLE_C = ['#3f8fe0', '#e8c33a', '#4fc480', '#ccd6d9', '#de5a52']
const TONOS = ['#364c53', '#3f555c', '#2f444a', '#24343a', '#29393f']
const BLINK = [1.3, 1.9, 2.6, 3.4, 4.3]
const K_LED = 2.8

type Rack = { x: number; u: number; w: number; red: boolean; top: number; x19: number }
const RACKS: Rack[] = ([[-90, 47, 1], [62, 42, 0], [176, 45, 0], [1084, 42, 0], [1198, 47, 1]] as const).map(([x, u, red]) => {
  const w = red ? 150 : 112
  return { x, u, w, red: red === 1, top: IB - u * U - CAP, x19: x + (w - 90) / 2 }
})
const PUERTA = 0
const ALERTA = 3

// Filas de bahías como un trazo discontinuo: [paso, alto] para srv1, srv2 y sto4.
const BAHIAS = [[6.8, 5.3], [6.6, 5.9], [14, 9.1]] as const
type Tipo = 'srv1' | 'srv2' | 'sto4' | 'sw1' | 'pp1' | 'org'
const ALTO: Record<Tipo, number> = { srv1: 1, srv2: 2, sto4: 4, sw1: 1, pp1: 1, org: 1 }
// LED como trazo corto: g < 0 fijo, si no grupo de parpadeo; `extra` solo se enciende trabajando.
type Led = { x: number; y: number; w: number; c: number; big: boolean; g: number; extra: boolean }
type Eq = { k: number; f: number; y: number; tono: number; cuerpo: string; bahia: string[]; asas: string; oscuro: string; puertos: string; malla: string; leds: Led[]; cables: [number, string][] }

function cablear(e: Eq, k: Rack, X: number, Y: number, H: number, n: number, a: number, b: number) {
  const dom = Math.floor(r() * CABLE_C.length)
  for (let i = 0; i < n; i++) {
    const px = X + a + r() * (b - a)
    const py = Y + H - 1.8
    const izq = k.red ? px < X + 45 : r() < 0.5
    const mx = k.red ? (izq ? k.x + 18 : k.x + k.w - 18) : izq ? X + 1.6 : X + 88.4
    const d = Math.min(k.red ? 7 + r() * 20 : 5 + r() * 8, IB - 3 - py)
    e.cables.push([r() < 0.72 ? dom : Math.floor(r() * CABLE_C.length), `M${fx(px)} ${fx(py)}C${fx(px)} ${fx(py + d)} ${fx(mx + (izq ? 10 : -10))} ${fx(py + d)} ${fx(mx)} ${fx(py + d * 0.45)}`])
  }
}

function equipo(ki: number, u0: number, t: Tipo): Eq {
  const k = RACKS[ki]!
  const X = k.x19
  const H = ALTO[t] * U
  const Y = IB - u0 * U - H
  const e: Eq = {
    k: ki, f: u0 / k.u + r() * 0.012, y: Y, tono: t === 'sw1' || t === 'org' ? 3 : t === 'pp1' ? 4 : Math.floor(r() * 3),
    cuerpo: rc(X, Y + 0.4, 90, H - 0.8), bahia: BAHIAS.map(() => ''), asas: '', oscuro: '', puertos: '', malla: '', leds: [], cables: [],
  }
  const led = (x: number, y: number, w: number, c: number, g: number, extra = false, big = false) => e.leds.push({ x: fx(x), y: fx(y), w: fx(w), c, big, g, extra })
  const g = () => Math.floor(r() * BLINK.length)
  const bahias = (tipo: number, bx: number, by: number, n: number, filas: number) => {
    const [bw, bh] = BAHIAS[tipo]!
    for (let j = 0; j < filas; j++) e.bahia[tipo] += `M${fx(bx)} ${fx(by + j * (bh + 0.8) + bh / 2)}h${fx(n * bw - 0.8)}`
  }
  if (t === 'srv1') {
    const nb = ent(4, 8)
    bahias(0, X + 7, Y + 1.5, nb, 1)
    e.malla += rc(X + 10 + nb * 6.8, Y + 1.7, 68 - nb * 6.8, H - 3.4)
    led(X + 81.5, Y + 4.2, 2.4, r() < 0.6 ? 0 : 3, -1, false, true)
    for (let i = 0; i < nb; i++) if (r() < 0.5) led(X + 11.3 + i * 6.8, Y + 2.9, 1.7, r() < 0.88 ? 0 : 2, g(), r() < 0.5)
  } else if (t === 'srv2') {
    if (r() < 0.35) {
      e.malla += rc(X + 7, Y + 1.6, 68, H - 3.2)
      e.oscuro += rc(X + 77, Y + 2.4, 7.5, H - 4.8)
      led(X + 79.5, Y + 5.2, 2.4, 3, -1, false, true)
      led(X + 79.5, Y + 9.8, 2.4, 0, g())
      led(X + 79.5, Y + 12.6, 2.4, 0, g(), true)
    } else {
      const nb = ent(6, 10)
      bahias(1, X + 7, Y + 1.6, nb, 2)
      e.oscuro += rc(X + 10 + nb * 6.6, Y + 2.4, 74 - nb * 6.6, H - 4.8)
      led(X + 12 + nb * 6.6, Y + 5.2, 2.4, r() < 0.5 ? 0 : 3, -1, false, true)
      for (let i = 0; i < nb; i++) {
        const p = r()
        if (p < 0.6) led(X + 11.2 + i * 6.6, Y + 3, 1.6, 0, p < 0.2 ? -1 : g(), p > 0.48)
      }
    }
  } else if (t === 'sto4') {
    const bh = BAHIAS[2]![1] + 0.8
    bahias(2, X + 7, Y + 2, 5, 3)
    for (let j = 0; j < 3; j++) {
      e.asas += `M${fx(X + 9.5)} ${fx(Y + 2 + j * bh + bh - 3)}h66`
      for (let i = 0; i < 5; i++) {
        const p = r()
        if (p < 0.7) led(X + 17.6 + i * 14, Y + 2.8 + j * bh, 1.8, p < 0.63 ? 0 : 2, p < 0.18 ? -1 : g(), r() < 0.3)
      }
    }
    e.oscuro += rc(X + 79, Y + 3, 5.5, H - 6)
    led(X + 80.5, Y + 6.2, 2.4, 3, -1, false, true)
  } else if (t === 'sw1') {
    e.puertos += rc(X + 8, Y + 1.4, 60, H - 2.8)
    e.oscuro += rc(X + 71, Y + 1.4, 13, H - 2.8)
    for (let i = 0; i < 12; i++) if (r() < 0.55) led(X + 8.6 + i * 5, Y + H / 2, 1.4, r() < 0.82 ? 0 : 2, g(), r() < 0.45)
    led(X + 73, Y + 3.8, 1.8, 1, g())
    led(X + 78.5, Y + 3.8, 1.8, 1, -1)
    cablear(e, k, X, Y, H, k.red ? ent(2, 5) : ent(2, 3), 10, 66)
  } else if (t === 'pp1') {
    e.puertos += rc(X + 6, Y + 1.4, 78, H - 2.8)
    cablear(e, k, X, Y, H, ent(3, 6), 8, 82)
  } else {
    e.oscuro += rc(X + 6, Y + 1.2, 78, H - 2.4)
  }
  return e
}

const EQUIPOS: Eq[] = []
RACKS.forEach((k, ki) => {
  const lim = k.red ? k.u : k.u - 1
  if (!k.red) EQUIPOS.push(equipo(ki, lim, 'sw1'))
  for (let u = 0; u < lim; ) {
    if (u > 1 && r() < 0.06) {
      u++
      continue
    }
    const p = r()
    let t: Tipo = k.red ? (p < 0.42 ? 'sw1' : p < 0.72 ? 'pp1' : p < 0.86 ? 'org' : 'srv1') : (u < 8 && p < 0.5) || p < 0.1 ? 'sto4' : p < 0.55 ? 'srv1' : 'srv2'
    if (u + ALTO[t] > lim) t = k.red ? 'pp1' : 'srv1'
    EQUIPOS.push(equipo(ki, u, t))
    u += ALTO[t]
  }
})
EQUIPOS.sort((a, b) => a.f - b.f)

const LUCES = ([[-30, 170, 1], [200, 176, 1], [520, 160, 1], [860, 190, 1], [1196, 176, 1], [1410, 190, 1], [80, 104, 0], [330, 96, 0], [660, 110, 0], [1000, 100, 0], [1290, 110, 0], [1500, 98, 0]] as const).map(([x, w, c]) =>
  c ? { x, w, y: 206, h: 7, dh: 3, rh: 15, op: 1 } : { x, w, y: 226, h: 3, dh: 1.5, rh: 8, op: 0.6 },
)
const ORDEN_LUZ = [4, 9, 1, 2, 10, 3, 7, 8, 0, 6, 5, 11]
const LUZ_FIJA =
  `<path d="${LUCES.map(l => rc(l.x + l.w * 0.18, TECHO + 3, 1.3, l.y - TECHO - 3) + rc(l.x + l.w * 0.82, TECHO + 3, 1.3, l.y - TECHO - 3)).join('')}" fill="#0b1518"/>` +
  `<path d="${LUCES.map(l => rc(l.x, l.y, l.w, l.h)).join('')}" fill="#121d21"/><path d="${LUCES.map(l => rc(l.x + 3, l.y + l.h, l.w - 6, l.dh)).join('')}" fill="#1f2d32"/>`
// Haz volumétrico: trapecio desenfocado que cae desde el difusor y se pierde en la bruma.
const haz = (i: number) => {
  const l = LUCES[i]!
  const y = l.y + l.h + l.dh
  return `<path d="M${l.x + 6} ${y}H${l.x + l.w - 6}L${fx(l.x + l.w * 1.6)} 770H${fx(l.x - l.w * 0.6)}Z" fill="url(#haz)" fill-opacity="${l.op}"/><ellipse cx="${l.x + l.w / 2}" cy="${y}" rx="${fx(l.w * 1.2)}" ry="${fx(l.w * 0.9)}" fill="url(#cono)" fill-opacity="${l.op}"/>`
}
const lampara = (i: number) => {
  const l = LUCES[i]!
  return `<ellipse cx="${l.x + l.w / 2}" cy="${l.y + l.h + 1}" rx="${fx(l.w * 0.72)}" ry="${l.rh}" fill="url(#halo)"/><path d="${rc(l.x + 3, l.y + l.h, l.w - 6, l.dh)}" fill="#effcff"/>`
}

const PARED = [138, 452, 611, 902, 1118, 1384, 1561].map(x => rc(x, 236, 1.6, 404)).join('')
const DUCTO_X = [-10, 132, 318, 470, 655, 801, 990, 1146, 1330, 1478]
const TECHO_SVG =
  `<path d="M0 0h1600v240H0z" fill="url(#techo)"/>` +
  `<path d="${DUCTO_X.map(x => rc(x + 40, 0, 1.6, 62)).join('')}${[30, 250, 545, 760, 1020, 1240, 1520].map(x => rc(x, 0, 1.4, 146)).join('')}" fill="#081114"/>` +
  `<path d="M-20 62h1640v44H-20z" fill="url(#ducto)"/><path d="${DUCTO_X.map(x => rc(x, 60, 4, 48)).join('')}" fill="#1a2d34"/><path d="M-20 106h1640v14H-20z" fill="url(#bajo)"/>` +
  `<path d="M-20 20h1640v16H-20z" fill="url(#tubo)"/><path d="M-20 124h1640v5H-20z" fill="url(#rociador)"/><path d="${[96, 371, 640, 905, 1188, 1452].map(x => rc(x, 129, 3, 5)).join('')}" fill="#5a1d1d"/>` +
  `<path d="M-20 146h1640v12H-20z" fill="url(#cesta)"/><path d="M-20 145h1640v1.6H-20zM-20 157h1640v1.6H-20z" fill="#14242a"/>` +
  `<path d="M-20 ${TECHO}h1640v3H-20z" fill="#0b171b"/><path d="M0 0h1600v250H0z" fill="url(#brumaT)"/>`

// Hueco en las filas del fondo para la puerta de salida, sin alterar la secuencia de r().
const SAL = { x: 364, y: 491, w: 56, h: 145 }
const hueco = (x: number, w: number) => x + w > SAL.x - 16 && x < SAL.x + SAL.w + 16
let LEJOS = ''
const LEJOS_LED = ['', '', '']
for (let x = -30; x < 1640; ) {
  for (let j = ent(4, 9); j > 0 && x < 1640; j--) {
    const w = r() < 0.25 ? 60 : 45
    const h = elegir([38, 42, 42, 45, 47]) * 3.33 + 10
    if (x + w < 1070 || x > 1160) {
      const ve = !hueco(x, w)
      if (ve) LEJOS += rc(x, 636 - h, w, h)
      for (let q = ent(2, 5); q > 0; q--) {
        const i = r() < 0.55 ? 0 : r() < 0.8 ? 1 : 2
        const d = rc(x + 8 + r() * (w - 16), 630 - r() * (h - 16), 2.2, 2)
        if (ve) LEJOS_LED[i] += d
      }
    }
    x += w + 1
  }
  x += 30 + r() * 70
}
const PUERTA_FONDO = `<path d="M1101 574h36v62h-36z" fill="#0b1619"/><path d="M1110 584h18v16h-18z" fill="#1d3034"/><circle cx="1119" cy="566" r="80" fill="url(#calido)"/><path d="M1108 561h22v5h-22z" fill="#ffd28e"/>`

const SALIDA_MARCO = `<path d="${rc(SAL.x - 3, SAL.y - 3, SAL.w + 6, SAL.h + 3)}" fill="#0a171c"/>`
const SALIDA_HOJA =
  `<path d="${rc(SAL.x, SAL.y, SAL.w, SAL.h)}" fill="url(#hoja)"/><path d="${rc(401, 503, 9, 46)}" fill="#08141a"/><path d="${rc(402, 504, 7, 44)}" fill="#0f2229"/>` +
  `<path d="${rc(366, 620, 52, 14)}" fill="#1a333b"/><path d="${rc(369, 567, 46, 3)}" fill="#2e434a"/><path d="${rc(369, 567, 46, 1)}" fill="#4a636b"/><path d="${rc(367, 565, 4, 7)}${rc(413, 565, 4, 7)}" fill="#203239"/>`
const SALIDA_LUZ =
  `<path d="${rc(SAL.x, 634.8, SAL.w, 1.2)}" fill="#9fdcff" fill-opacity=".22"/><circle cx="392" cy="476" r="26" fill="url(#salida)"/><path d="${rc(381, 471, 22, 10)}" fill="#0b1619"/><path d="${rc(382, 472, 20, 8)}" fill="#33d97a"/>` +
  `<path d="M385.6 473.6a.9 .9 0 1 0 0 .1zM384.2 475l2-.4 1.4 1.3 1.4.2v.8l-1.8-.3-.8-.6-.4 1.3 1.2 1.1v1.4h-.8v-1l-1.3-.9-.8 1.9h-.9l1-2.6.3-1.2-.7.3-.5 1-.7-.3zM394 473.4h5v6.2h-5zM391.4 476.2h2v.8h-2z" fill="#0c4a28"/>`

// Balizas de piso: pasos iguales en profundidad desde el frente hasta la puerta (horizonte en y = 559, cámara a 1,03 m).
const HOR = 559
const prof = (y: number) => (y - HOR) / 1.026
const BALIZAS = (() => {
  const [zN, zF, zP] = [960, 652, 636].map(y => 1 / prof(y)) as [number, number, number]
  const XN = (350 - 800) * zN
  const XP = (SAL.x + SAL.w / 2 - 800) * zP
  return Array.from({ length: 7 }, (_, i) => {
    const z = zN + ((zF - zN) * i) / 6
    const s = 1 / z
    const X = XN + ((XP - XN) * (z - zN)) / (zP - zN)
    return { x: 800 + X * s, y: HOR + 1.026 * s, w: 0.09 * s, h: Math.max(1.1, (1.026 * s * s * 0.035) / 690), rx: 0.2 * s, ry: (0.2 * s * 1.026 * s) / 690, op: 0.55 + (0.45 * (s - 90)) / 300 }
  })
})()
const BALIZAS_APAGADAS = `<path d="${BALIZAS.map(b => rc(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h)).join('')}" fill="#0b1a1f" fill-opacity=".7"/>`

const IBM = 661
let MEDIO = ''
let MEDIO_INT = ''
let MEDIO_FR = ''
let MEDIO_LED = ''
for (let x = -40; x < 1640; ) {
  for (let j = ent(3, 7); j > 0 && x < 1640; j--) {
    const w = r() < 0.22 ? 90 : 67
    const uu = elegir([38, 42, 42, 45, 47])
    const top = IBM - uu * 5 - 8
    const x19 = x + (w - 54) / 2
    const ve = !hueco(x, w)
    if (ve) MEDIO += rc(x, top, w, 669 - top)
    if (ve) MEDIO_INT += rc(x19, top + 8, 54, uu * 5)
    for (let u = 0; u < uu; ) {
      const h = Math.min(uu - u, ent(2, 7))
      if (r() < 0.62) {
        if (ve) MEDIO_FR += rc(x19, IBM - (u + h) * 5 + 0.5, 54, h * 5 - 1)
        for (let q = ent(1, 3); q > 0; q--) {
          const d = rc(x19 + 40 + r() * 10, IBM - (u + r() * h) * 5 - 2, 1.4, 1.1)
          if (ve) MEDIO_LED += d
        }
      }
      u += h
    }
    x += w + 1.5
  }
  x += 36 + r() * 80
}

const BALDOSA = 138
const FILAS = [[SUELO, 60], [SUELO + 60, 76]] as const
let PERFORADAS = ''
for (const [y, h] of FILAS) for (let x = 76 - BALDOSA; x < 1600; x += BALDOSA) if (r() < 0.55) PERFORADAS += rc(x + 5, y + 4, BALDOSA - 10, h - 8)
const PISO_JUNTAS = [SUELO + 60, SUELO + 136, SUELO + 232].map((y, i) => rc(-20, y, 1640, 1 + i * 0.6)).join('') + Array.from({ length: 14 }, (_, i) => rc(76 - BALDOSA + i * BALDOSA, SUELO, 1.2, 230)).join('')

const BAJADAS = [[145, 1], [322, 2], [1349, 3], [1587, 4]].map(([x, i]) => ({ x: x!, top: sy(RACKS[i!]!.top) }))
const VARILLAS = [44, 296, 571, 803, 1022, 1257, 1514].map(x => rc(x, TECHO + 3, 1.6, 236 - TECHO - 3)).join('')
const BANDEJA =
  `<path d="${VARILLAS}" fill="#0b1518"/><path d="M-20 236h1640v14H-20z" fill="url(#ban)"/><path d="M-20 250h1640v12H-20z" fill="url(#bajo)"/>` +
  BAJADAS.map(b => `<path d="M${b.x - 10} 250L${b.x + 10} 250L${b.x + 6} 261L${b.x - 6} 261Z" fill="#b38a20"/><path d="${rc(b.x - 6, 260, 12, b.top - 264)}" fill="url(#baj)"/><path d="${rc(b.x - 8, b.top - 5, 16, 5)}" fill="#0c1416"/>`).join('')

const BX = 1126
const BY = RACKS[ALERTA]!.top
const DOMO = `M${BX - 6} ${fx(BY - 4)}V${fx(BY - 11)}Q${BX - 6} ${fx(BY - 17)} ${BX} ${fx(BY - 17)}Q${BX + 6} ${fx(BY - 17)} ${BX + 6} ${fx(BY - 11)}V${fx(BY - 4)}Z`
const BALIZA = `<path d="${rc(BX - 8, BY - 4, 16, 4)}" fill="#141b1e"/><path d="${DOMO}" fill="#4d1616"/><path d="${rc(BX - 4.5, BY - 14, 2, 8)}" fill="#7d2a26" fill-opacity=".7"/>`

let MARCO = ''
let INTERIOR = ''
let CIEGO = ''
let RIEL = ''
let ZOCALO = ''
let PATAS = ''
let MG_FONDO = ''
let MG_DEDOS = ''
let MG_PARED = ''
const MG_MAZOS = CABLE_C.map(() => '')
for (const k of RACKS) {
  const t = k.top + CAP
  MARCO += rc(k.x, k.top, k.w, FY - 4 - k.top)
  INTERIOR += rc(k.x + 5, t, k.w - 10, k.u * U)
  CIEGO += rc(k.x19, t, 90, k.u * U)
  RIEL += `M${fx(k.x19 - 1.7)} ${IB}V${fx(t)}M${fx(k.x19 + 91.7)} ${IB}V${fx(t)}`
  ZOCALO += rc(k.x + 10, IB + 4, k.w - 20, 7)
  PATAS += rc(k.x + 4, FY - 4, 12, 4) + rc(k.x + k.w - 16, FY - 4, 12, 4)
  if (k.red)
    for (const mx of [k.x + 6, k.x + k.w - 30]) {
      MG_FONDO += rc(mx, t, 24, k.u * U)
      for (let q = 0; q < 4; q++) MG_MAZOS[Math.floor(r() * CABLE_C.length)] += `M${fx(mx + 8 + q * 2.6)} ${IB}V${fx(t)}`
      MG_DEDOS += `M${mx + 4.8} ${IB}V${fx(t)}M${mx + 19.2} ${IB}V${fx(t)}`
      MG_PARED += rc(mx, t, 1.6, k.u * U) + rc(mx + 22.4, t, 1.6, k.u * U)
    }
}
const SOMBRAS = `<path d="${[[-90, 290], [1084, 1350]].map(([a, b]) => rc(a!, FY - 2, b! - a!, 18)).join('')}" fill="url(#sombra)" filter="url(#difuso)"/>`
const RACKS_FONDO =
  `<path d="${MARCO}" fill="url(#marco)"/><path d="${INTERIOR}" fill="#070c0e"/><path d="${CIEGO}" fill="url(#ciego)"/>` +
  `<path d="${RIEL}" stroke="#1b272c" stroke-width="3.4"/><path d="${RIEL}" stroke="#05090b" stroke-width="1.3" stroke-dasharray="1.4 1.37"/><path d="${ZOCALO}" fill="url(#ma)"/><path d="${PATAS}" fill="#04080a"/>` +
  `<path d="${MG_FONDO}" fill="#091013"/><g stroke-width="1.7" stroke-opacity=".75">${MG_MAZOS.map((d, i) => (d ? `<path d="${d}" stroke="${CABLE_C[i]}"/>` : '')).join('')}</g>`
const RACKS_FRENTE = `<path d="${MG_DEDOS}" stroke="#1e2c31" stroke-width="9.6" stroke-dasharray="2.6 5.7"/><path d="${MG_PARED}" fill="#111b1f"/><path d="${MARCO}" fill="url(#luzr)"/>`

const PU = RACKS[PUERTA]!
const PUERTA_D = rc(PU.x + 4, PU.top + 4, PU.w - 8, IB + 2 - PU.top - 4)
const PUERTA_SVG = `<path d="${PUERTA_D}" fill="url(#perf)"/><path d="${PUERTA_D}${rc(PU.x + 11, PU.top + 12, PU.w - 22, IB - PU.top - 20)}" fill="#162125" fill-rule="evenodd"/><path d="${rc(PU.x + PU.w - 14, (PU.top + IB) / 2 - 20, 3.5, 40)}" fill="#34454b"/>`

const LINEAS = Array.from({ length: 12 }, () => {
  const out: [number, number, boolean][] = []
  let x = 0
  if (r() < 0.3) {
    out.push([0, 2, false])
    x = 4
  }
  const tenue = r() < 0.4
  for (let q = ent(1, 4); q > 0; q--) {
    const w = 3 + r() * 13
    if (x + w > 62) break
    out.push([x, w, tenue])
    x += w + 2.4
  }
  return out
})
const bloque = (tenue: boolean) => [0, 48].map(o => LINEAS.map((l, i) => l.filter(p => p[2] === tenue).map(([x, w]) => rc(x, o + i * 4, w, 2.2)).join('')).join('')).join('')
const TEXTO = `<path d="${bloque(false)}" fill="#86ffb5"/><path d="${bloque(true)}" fill="#45b877"/>`

const CARRO =
  `<path d="M1298 771h100v10H1298z" fill="url(#sombra)" filter="url(#difuso)"/>` +
  `<path d="M1305.5 758h3v8h-3zM1387.5 758h3v8h-3z" fill="#151d21"/><circle cx="1307" cy="770.5" r="5.5" fill="#080c0e"/><circle cx="1389" cy="770.5" r="5.5" fill="#080c0e"/><circle cx="1307" cy="770.5" r="1.8" fill="#2a363c"/><circle cx="1389" cy="770.5" r="1.8" fill="#2a363c"/>` +
  `<path d="M1303 612h4.5v148h-4.5zM1388.5 612h4.5v148h-4.5z" fill="url(#metal)"/><path d="M1298 748h100v8H1298zM1298 684h100v4H1298z" fill="#1e2a2f"/>` +
  `<path d="M1312 722h56v26h-56z" fill="#121a1d"/><path d="M1316 668h34v16h-34z" fill="#182226"/>` +
  `<path d="M1393 620h12v34h-12" fill="none" stroke="#34444b" stroke-width="3"/><path d="M1398 656c-4 8 6 12 1 20s-8 10-2 16" fill="none" stroke="#10181b" stroke-width="2"/>` +
  `<path d="M1294 612h108v7H1294z" fill="#2c3a40"/><path d="M1310 606h58v6h-58z" fill="#0e1518"/><path d="M1312 607h54v4h-54z" fill="url(#pt)"/>` +
  `<path d="M1334 608h28v4h-28zM1345 592h6v16h-6z" fill="#141d21"/><rect x="1308" y="528" width="80" height="66" rx="3" fill="#141e22"/>`
const PANTALLA = `<rect x="1313" y="533" width="70" height="54" rx="1.5" fill="url(#fos)"/><circle cx="1323" cy="730" r="22" fill="url(#calido)"/><path d="M1317 727h12v6h-12z" fill="#ffb347"/><path d="M1359 729h2.4v2.2h-2.4z" fill="#66ffa3"/>`

// Tests: la terminal del carro termina la corrida con una franja verde y un visto, o roja con una equis que parpadea.
const PRUEBA = {
  aprueba: { c: '#5dff9b', marca: 'M1344.5 578.5l2.6 2.6 5.4-5.4', kf: '0%{opacity:0}7%,74%{opacity:1}100%{opacity:0}' },
  reprueba: { c: '#ff5a4a', marca: 'M1345 575l6 6m0-6l-6 6', kf: '0%{opacity:0}6%{opacity:1}13%{opacity:.3}20%{opacity:1}27%{opacity:.3}34%,74%{opacity:1}100%{opacity:0}' },
} as const
const IND_ALTO = 136
const ESQUINA = esquina('ind', IND_ALTO)

// Pulso de fibra: sube por la bajada de un rack izquierdo, corre por la bandeja y baja a uno derecho.
const RUTA: [number, number][] = [[322, BAJADAS[1]!.top + 2], [322, 243], [1349, 243], [1349, BAJADAS[2]!.top + 2]]
const largos = RUTA.slice(1).map((p, i) => Math.hypot(p[0] - RUTA[i]![0], p[1] - RUTA[i]![1]))
const TOTAL = largos.reduce((a, b) => a + b, 0)
const KF_FIBRA = RUTA.map((p, i) => {
  const pc = (100 * largos.slice(0, i).reduce((a, b) => a + b, 0)) / TOTAL
  return `${+pc.toFixed(2)}%{transform:translate(${p[0]}px,${fx(p[1])}px);opacity:${i === 0 || i === RUTA.length - 1 ? 0 : 1}}`
}).join('')

// Trazos de LED con movimientos relativos: la ruta queda mucho más corta.
const trazo = (ls: Led[]) => {
  let d = ''
  let px = 0
  let py = 0
  for (const l of ls) {
    d += d === '' ? `M${l.x} ${l.y}` : `m${fx(l.x - px)} ${fx(l.y - py)}`
    d += `h${l.w}`
    px = fx(l.x + l.w)
    py = l.y
  }
  return d
}

const sombraDe = (e: number) => 0.6 * (1 - e)


const KU = 3.2
const KUA = 2.3
// Ciclo del ayudante: salta y encaja su disco en la unidad baja del rack, que queda parpadeando, saca otro de su caja y vuelve.
const D_AYUDA = 7
const RANURAS = [765, 760, 765]
const CAJA: P = [2, 13]
const PASO: P = [1, 4]
const TOMA = [(CAJA[0] - PASO[0]) / 1.06 / KUA, (CAJA[1] - 8.5 - PASO[1]) / 0.88 / KUA + 25.5 / KUA].map(v => +v.toFixed(2))
const FAENA = recorrido('kh', [[0, 0, 0, -1], [0.4, 0, 0, -1], [0.41, 0, 0, 1], [0.43, 0, 0, 1], [0.49, ...PASO, 1], [0.61, ...PASO, 1], [0.62, ...PASO, -1], [0.63, ...PASO, -1], [0.69, 0, 0, -1], [1, 0, 0, -1]], D_AYUDA)
const disco = (est: P, i: number) => {
  const alza = est[1] - 25.5 - RANURAS[i]!
  const e = (alza - 5.5) / KUA
  const y = (v: number) => `translateY(${(-v).toFixed(2)}px)`
  return `.kh${i}d{animation:kh${i}d ${D_AYUDA}s ease-in-out infinite}@keyframes kh${i}d{0%,11%{opacity:1;transform:none}14%{transform:${y(e * 0.6)}}17%{transform:${y(e)}}18.5%{opacity:1;transform:${y(e + 0.4)}}20%{opacity:.6;transform:${y((alza - 1) / KUA + 0.4)} scale(.92)}21%{opacity:0;transform:${y((alza - 1) / KUA + 0.4)} scale(.9)}21.1%,52%{opacity:0;transform:translate(${TOMA[0]}px,${TOMA[1]}px)}53%{opacity:1;transform:translate(${TOMA[0]}px,${TOMA[1]}px)}57.5%{transform:translate(.4px,-.6px)}60%,100%{opacity:1;transform:none}}`
}
const CSS_AYUDA =
  FAENA.css +
  `.khc{animation:khc ${D_AYUDA}s ease-in-out infinite}@keyframes khc{0%,8%{transform:none}11%{transform:scale(1.06,.88)}14%{transform:translateY(-5px) scale(.96,1.05)}17%,18.5%{transform:translateY(-5.5px)}20%{transform:translateY(-1px)}22%{transform:scale(1.05,.9)}25%,49%{transform:none}52%,56%{transform:scale(1.06,.88)}59%,100%{transform:none}}` +
  `.khl{animation:khl ${D_AYUDA}s linear infinite}@keyframes khl{0%,19.5%{opacity:0}20.5%{opacity:1}24%{opacity:.25}27%{opacity:1}30%{opacity:.3}33%,58%{opacity:1}66%,100%{opacity:0}}`
// Caja de repuestos delante de cada puesto: el disco de arriba asoma con su LED.
const CAJA_HTML = (n: number) =>
  `<ellipse rx="16" ry="2.2" fill="#020607" fill-opacity=".55"/>${n > 2 ? '<path d="M-14.5-12.4h25v5h-25z" fill="#3f4d52"/>' : ''}<path d="M-12.5-11h25v5h-25z" fill="#56666c"/><path d="M-12.5-11h25v1.15h-25z" fill="#7d8f95"/><path d="M8-9.4h2.3v1.8H8z" fill="#66ffa3"/>` +
  `<path d="M-14.6-8.6h29.2v1.6h-29.2z" fill="#3a4e55"/><path d="M-14-7h28l-1.2 7h-25.6z" fill="#1c2a2f"/><path d="M-3.5-5.2h7v1.8h-7z" fill="#0b1316"/><path d="M6-4.4h4.2v2.2H6z" fill="#b38a20" fill-opacity=".6"/>`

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

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], k: EscenaK) {
  reglas.push(CLAWD_CSS)
  const retEv = `style="animation-delay:${retrasoEvento(s, ahoraMs)()}"`
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp" style="--x:${-6 - i * 5}px;animation-delay:${retrasoEvento(s, ahoraMs)(0.42 + i * 0.06)}" rx="${7 + i * 2}" ry="${4 + i}" fill="${k.polvo}"/></g>`).join('')
      return `<g class="kxr" ${retEv}>${html}</g>${polvo}`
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

  const cajas: [number, string][] = []
  const ayudantes = k.estaciones.map((est, i) => {
    const fuera: P = [k.salida, est[1]]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, est, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? paseo(`kas${i}`, est, fuera, s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    const hacia = Math.sign(est[0] - k.salida)
    const caja = `<g transform="translate(${est[0] + CAJA[0]} ${est[1] + CAJA[1]})"${p?.vivo ? ` style="animation:khx${sale ? 's' : 'e'} ${p.dur.toFixed(2)}s linear ${(p.restante - p.dur).toFixed(2)}s 1 both"` : ''}>${CAJA_HTML(i === 1 ? 3 : 2)}</g>`
    cajas.push([est[1] + CAJA[1], caja])
    if (p?.vivo) {
      reglas.push(p.css)
      return figura(sale ? fuera : est, `${escalaK(KUA, sombra())}${evento(escalaK(KUA, sprite({ anda: p.restante, mira: sale ? -hacia : hacia }) + (entra ? k.carga : '')), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const fase = `style="animation-delay:${enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)}"`
    const cuerpo = `<g class="khq" ${fase}><use href="#k1"/></g><g class="khm" ${fase}><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g class="kho" ${fase} transform="translate(-1 0)"><use href="#ko"/></g><g transform="translate(8.5 -1.1)"><g class="kh${i}d" ${fase}><use href="#kdr" x="-8.5" y="1.1"/></g></g>`
    const led = `<g transform="translate(${est[0] + 9.2} ${RANURAS[i]})"><g class="khl" ${fase} opacity="0"><circle r="3.2" fill="#66ffa3" fill-opacity=".25"/><path d="M-1.2-.9h2.4v1.8h-2.4z" fill="#66ffa3"/></g></g>`
    return `${led}<g transform="translate(${est[0]} ${est[1]})"><g class="kh" ${fase}>${escalaK(KUA, sombra())}<g class="khc" ${fase}>${evento(escalaK(KUA, cuerpo), true)}</g></g></g>`
  })
  const porProfundidad = [...ayudantes.map((h, i) => [k.estaciones[i]![1], h] as const), ...cajas].sort((a, b) => a[0] - b[0]).map(([, h]) => h).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA + k.estaciones.map(disco).join(''))
  if (cajas.length && s.ayudantesMs > 0) reglas.push('@keyframes khxe{from{opacity:0}}@keyframes khxs{to{opacity:0}}')

  return principal + porProfundidad
}
const TECLADO = 613
const PUESTO: P = [1302, 618]
const D_TAREA = 10
const TAREA = recorrido('kt', [[0, ...PUESTO, -1], [0.08, ...PUESTO, -1], [0.16, 1264, TECLADO, -1], [0.21, 1252, TECLADO, -1], [0.27, 1252, TECLADO, -1], [0.32, 1238, TECLADO, -1], [0.38, 1230, TECLADO, -1], [0.43, 1230, TECLADO, 1], [0.49, 1246, TECLADO, 1], [0.54, 1246, TECLADO, 1], [0.59, 1258, TECLADO, 1], [0.63, 1258, TECLADO, -1], [0.68, 1244, TECLADO, -1], [0.72, 1244, TECLADO, 1], [0.78, 1262, TECLADO, 1], [0.84, 1262, TECLADO, 1], [0.92, ...PUESTO, 1], [0.95, ...PUESTO, -1], [1, ...PUESTO, -1]], D_TAREA)
const CLAWD_SALA: EscenaK = {
  reposo: PUESTO,
  chat: -1,
  dur: D_TAREA,
  tarea: TAREA,
  css: `.ktg{animation:ktg ${D_TAREA}s steps(1) infinite}@keyframes ktg{0%{opacity:0}16%{opacity:1}84%,100%{opacity:0}}`,
  mano: '',
  pasos: '<g class="ktg" fill="#86ffb5"><path class="kw1" d="M2 10h3v.6H2zm10 0h3v.6h-3z"/><path class="kw2" opacity="0" d="M3 10h3v.6H3zm8 0h3v.6h-3z"/></g>',
  estaciones: [[1362, 801], [1404, 795], [1444, 802]],
  salida: 1680,
  carga: '<use href="#kdr"/>',
  polvo: '#9fb7bd',
}
const DEFS_DISCO = '<g id="kdr"><path d="M3-2.2h11v2.2H3z" fill="#56666c"/><path d="M3-2.2h11v.5H3z" fill="#7d8f95"/><path d="M12-1.4h1v.8h-1z" fill="#66ffa3"/></g>'

export function servidores(s: Estado, ahoraMs: number): string {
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
  const conExtra = s.trabajando || hayTrabajo
  const reglas: string[] = []
  const calma = sosiego(s, ahoraMs, reglas, [[0.3, 0.5], [1, 0.35]])

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)

  const du = unionItems(EQUIPOS.length, c, cA, c !== cA)
  const fijos = EQUIPOS.slice(0, du.desde)
  const cambian = EQUIPOS.slice(du.desde, du.total)
  if (cambian.length) reglas.push(du.sale ? pasoC('xfo', 'opacity:1') : pasoC('xfi', 'opacity:0'))
  const envolverC = (html: string) => (html === '' ? '' : du.sale ? `<g class="xfo" opacity="0">${html}</g>` : `<g class="xfi">${html}</g>`)

  const dibujar = (lista: Eq[]) => {
    if (lista.length === 0) return ''
    const cuerpos = TONOS.map(() => '')
    const cables = CABLE_C.map(() => '')
    const bahia = BAHIAS.map(() => '')
    let asas = ''
    let oscuro = ''
    let puertos = ''
    let malla = ''
    for (const e of lista) {
      cuerpos[e.tono] += e.cuerpo
      e.bahia.forEach((d, i) => (bahia[i] += d))
      asas += e.asas
      oscuro += e.oscuro
      puertos += e.puertos
      malla += e.malla
      for (const [ci, d] of e.cables) cables[ci] += d
    }
    const p = (d: string, a: string) => (d ? `<path d="${d}" ${a}/>` : '')
    return (
      cuerpos.map((d, i) => p(d, `fill="${TONOS[i]}"`)).join('') +
      bahia.map((d, i) => p(d, `stroke="#5b737a" stroke-width="${BAHIAS[i]![1]}" stroke-dasharray="${fx(BAHIAS[i]![0] - 0.8)} .8"`)).join('') +
      p(asas, 'stroke="#0d1619" stroke-width="1.5" stroke-dasharray="8 6"') +
      p(oscuro, 'fill="#0d1619"') +
      p(puertos, 'fill="url(#pt)"') +
      p(malla, 'fill="url(#ma)"') +
      `<g fill="none" stroke-width="1.3" stroke-linecap="round">${cables.map((d, i) => p(d, `stroke="${CABLE_C[i]}"`)).join('')}</g>`
    )
  }

  const ledsDe = (lista: Eq[], ok: (l: Led) => boolean) => {
    const chico = LED_C.map((): Led[] => [])
    const grande = LED_C.map((): Led[] => [])
    for (const e of lista) for (const l of e.leds) if (ok(l)) (l.big ? grande : chico)[l.c]!.push(l)
    const p = (ls: Led[], ci: number, w: number) => (ls.length ? `<path d="${trazo(ls)}" stroke="${LED_C[ci]}" stroke-width="${w}"/>` : '')
    return chico.map((d, i) => p(d, i, 1.5)).join('') + grande.map((d, i) => p(d, i, 2.3)).join('')
  }
  // [escena, reflejo del piso]. Un <use> de contenido con fundidos lo repinta en cada cuadro (44-55 ms/s): el reflejo
  // usa solo marcado quieto y lleva los fundidos en sus propios grupos.
  const fijo = (id: string, html: string) => (html ? [`<g id="${id}">${html}</g>`, `<use href="#${id}"/>`] : ['', ''])
  const capaLeds = (lista: Eq[], id: string) => {
    if (lista.length === 0) return ['', '']
    const h = fijo(id, ledsDe(lista, l => l.g < 0))
    BLINK.forEach((D, g) => {
      const base = fijo(`${id}b${g}`, ledsDe(lista, l => l.g === g && !l.extra))
      const ex = fijo(`${id}x${g}`, conExtra ? ledsDe(lista, l => l.g === g && l.extra) : '')
      if (base[0] || ex[0]) for (const k of [0, 1]) h[k] += `<g class="bl" style="${fase(D, K_LED, g * 0.61)}">${base[k]}${ex[k] ? `<g class="xt" opacity="${w1}">${ex[k]}</g>` : ''}</g>`
    })
    return h
  }
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))

  const lu = unionItems(LUCES.length, E, Ea, E !== Ea)
  if (lu.total > lu.desde) reglas.push(lu.sale ? pasoL('xlo', 'opacity:1') : pasoL('xli', 'opacity:0'))
  const envolverL = (j: number, html: string) => (j < lu.desde ? html : lu.sale ? `<g class="xlo" opacity="0">${html}</g>` : `<g class="xli">${html}</g>`)
  const encendidas = ORDEN_LUZ.slice(0, lu.total)
  const haces = encendidas.map((i, j) => envolverL(j, haz(i))).join('')
  const lamparas = encendidas.map((i, j) => envolverL(j, lampara(i))).join('')
  if (E !== Ea) reglas.push(pasoL('xsc', `opacity:${sombraDe(Ea).toFixed(4)}`))
  const velo = (d: string) => `<path class="xsc" d="${d}" fill="#010407" opacity="${sombraDe(E).toFixed(4)}"/>`

  const activosRack = (ki: number) =>
    EQUIPOS.slice(0, du.total)
      .filter(e => e.k === ki)
      .flatMap(e => e.leds.filter(l => !l.extra))

  const prueba = ev === 'aprueba' || ev === 'reprueba' ? PRUEBA[ev] : null
  if (prueba) reglas.push(`.ts{opacity:0;animation:ts 2.6s ease-out 1 both}@keyframes ts{${prueba.kf}}`)
  const terminal = prueba
    ? `<g class="ts" style="animation-delay:${retraso(0.15)}"><ellipse cx="1348" cy="566" rx="86" ry="66" fill="url(#tsg)"/><rect x="1313" y="533" width="70" height="54" rx="1.5" fill="${prueba.c}" fill-opacity=".14"/><rect x="1315" y="572" width="66" height="13" rx="1" fill="${prueba.c}"/><path d="${prueba.marca}" fill="none" stroke="#06120c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>`
    : ''
  const llamada = luzEspera(s, ahoraMs, reglas, 'translate(1348 560)', 112, `<rect x="-35" y="-27" width="70" height="54" rx="1.5" fill="#3a1f04" fill-opacity=".85"/><rect x="-35" y="-27" width="70" height="54" rx="1.5" fill="${AMBAR}" fill-opacity=".16"/><path d="M-26-19l8 7.5l-8 7.5M-13-3.5h15" fill="none" stroke="${AMBAR}" stroke-width="3.4"/>`)
  let evento = ''
  if (ev === 'fugaz') evento = `<g class="fz" style="animation-delay:${retraso(0.1)}"><circle r="30" fill="url(#pulso)"/><circle r="3.6" fill="#fffbe8"/></g>`
  else if (ev === 'cometa')
    evento = `<g transform="${RS}">${RACKS.map((k, ki) => {
      const d = trazo(activosRack(ki))
      return `<g class="ola" style="animation-delay:${retraso(0.1 + ki * 0.36)}"><ellipse cx="${k.x + k.w / 2}" cy="${fx(IB - k.u * U * 0.4)}" rx="${fx(k.w * 0.48)}" ry="${fx(k.u * U * 0.55)}" fill="url(#verdeP)"/><ellipse cx="${k.x + k.w / 2}" cy="${FY + 6}" rx="${k.w}" ry="20" fill="url(#verdeP)"/>${d ? `<path d="${d}" stroke="#e4ffee" stroke-width="2.6"/>` : ''}</g>`
    }).join('')}</g>`
  else if (ev === 'rayo') {
    const k = RACKS[ALERTA]!
    const d = trazo(activosRack(ALERTA))
    const cx = k.x + k.w / 2
    evento =
      `<g transform="${RS}"><g class="rb" style="animation-delay:${retraso()}"><ellipse cx="${cx}" cy="${FY + 6}" rx="210" ry="40" fill="url(#rojoP)"/><ellipse cx="${cx}" cy="${fx(k.top + CAP + k.u * U * 0.45)}" rx="${fx(k.w * 0.46)}" ry="${fx(k.u * U * 0.56)}" fill="url(#rojoV)"/>${d ? `<path d="${d}" stroke="#ff3b30" stroke-opacity=".4" stroke-width="6" stroke-linecap="round"/><path d="${d}" stroke="#ff6a5c" stroke-width="2.4"/>` : ''}</g>` +
      `<g class="rf" style="animation-delay:${retraso()}"><circle cx="${BX}" cy="${fx(BY - 10)}" r="90" fill="url(#rojoH)"/><ellipse cx="${cx}" cy="${FY + 4}" rx="140" ry="26" fill="url(#rojoP)"/><path d="${DOMO}" fill="#ff5144"/></g>` +
      `<g clip-path="url(#domo)"><g class="rs" style="animation-delay:${retraso()}"><path d="${rc(BX - 3, BY - 17, 6, 13)}" fill="#ffe0d6"/></g></g></g>`
  }

  else if (ev === 'envio')
    evento = BALIZAS.map((b, i) => {
      const o = (v: number) => fx(v * b.op * 100) / 100
      return `<g class="mk" style="animation-delay:${retraso(0.1 + i * 0.14)}"><ellipse cx="${fx(b.x)}" cy="${fx(b.y)}" rx="${fx(b.rx)}" ry="${fx(b.ry)}" fill="url(#bal)" fill-opacity="${o(1)}"/><rect x="${fx(b.x - b.w / 2)}" y="${fx(b.y - b.h / 2)}" width="${fx(b.w)}" height="${fx(b.h)}" rx="${fx(b.h / 2)}" fill="#a8e2ff" fill-opacity="${o(0.9)}"/><rect x="${fx(b.x - b.w * 0.4)}" y="${fx(b.y - b.h * 0.25)}" width="${fx(b.w * 0.8)}" height="${fx(b.h * 0.5)}" rx="${fx(b.h / 4)}" fill="#f4fcff" fill-opacity="${o(1)}"/></g>`
    }).join('')
  const salida =
    ev === 'envio'
      ? `${SALIDA_MARCO}<g class="lz" style="animation-delay:${retraso()}"><circle cx="392" cy="590" r="95" fill="url(#bloom)"/><ellipse cx="380" cy="640" rx="78" ry="17" fill="url(#cuna)"/><path d="${rc(SAL.x, SAL.y, SAL.w, SAL.h)}" fill="url(#vano)"/></g>` +
        `<g class="ho" style="animation-delay:${retraso()}">${SALIDA_HOJA}<path class="pv" style="animation-delay:${retraso()}" d="${rc(402, 504, 7, 44)}" fill="#d6f2ff"/></g>${SALIDA_LUZ}` +
        `<path class="pv" style="animation-delay:${retraso()}" d="${rc(SAL.x - 2, 633.6, SAL.w + 4, 2.4)}" fill="#cdeeff"/><circle class="sx" style="animation-delay:${retraso()}" cx="392" cy="476" r="40" fill="url(#salida)"/>`
      : SALIDA_MARCO + SALIDA_HOJA + SALIDA_LUZ

  let tapa = ''
  let reflejoTapa = ''
  let defsEv = ''
  if (ev === 'compacta') {
    // Pasos comunes de ~4 cuadros; solo transform y opacity, sin recortes animados.
    const tick = 0.064
    const anim = (n: string, pasos: number, d: number) => `animation:${n} ${(pasos * tick).toFixed(3)}s steps(${pasos}) 1 both;animation-delay:${retraso(d * tick)}`
    let kf = ''
    let ambar = ''
    let cuerpo = ''
    RACKS.forEach((k, ki) => {
      const t = k.top + CAP
      const H = k.u * U
      const n = Math.round(k.u / 3)
      const s0 = Math.min(IB, ...fijos.filter(e => e.k === ki).map(e => e.y))
      const m = Math.max(1, Math.round((IB - s0) / U / 2))
      kf += `@keyframes czd${ki}{from{transform:translateY(${fx(-H)}px)}}@keyframes czs${ki}{to{transform:translateY(${fx(IB - s0)}px)}}`
      const d = trazo(EQUIPOS.slice(0, du.total).filter(e => e.k === ki).flatMap(e => e.leds.filter(l => l.big)))
      if (d) ambar += `<g class="cza" style="animation-delay:${retraso(0.05 + ki * tick)}"><path d="${d}" stroke="#ffb547" stroke-opacity=".3" stroke-width="5" stroke-linecap="round"/><path d="${d}" stroke="#ffc46a" stroke-width="2.4"/></g>`
      cuerpo +=
        `<g style="${anim(`czd${ki}`, n, 2 + ki)}">` +
        (s0 > t ? `<path d="${rc(k.x19, t, 90, s0 - t)}" style="${anim('czf', 5, 36)}"/>` : '') +
        (s0 < IB ? `<path d="${rc(k.x19, s0, 90, IB - s0)}" style="${anim(`czs${ki}`, m, 24 + ki)}"/>` : '') +
        '</g>'
    })
    defsEv = `<clipPath id="czi"><path d="${RACKS.map(k => rc(k.x19, k.top + CAP, 90, k.u * U)).join('')}"/></clipPath><style>${kf}</style>`
    reflejoTapa = `<g clip-path="url(#czi)" fill="#03080a" fill-opacity=".72">${cuerpo}</g>`
    tapa = ambar + reflejoTapa
  } else if (ev === 'envio')
    defsEv =
      `<radialGradient id="bal"><stop offset="0" stop-color="#bfeaff" stop-opacity=".5"/><stop offset=".35" stop-color="#9fdcff" stop-opacity=".16"/><stop offset="1" stop-color="#9fdcff" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="bloom"><stop offset="0" stop-color="#bfe8ff" stop-opacity=".3"/><stop offset=".4" stop-color="#bfe8ff" stop-opacity=".07"/><stop offset="1" stop-color="#bfe8ff" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="vano" x1="0" y1="${SAL.y}" x2="0" y2="636" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d8f2ff" stop-opacity=".8"/><stop offset="1" stop-color="#f4fcff"/></linearGradient>` +
      `<radialGradient id="cuna" cy=".2"><stop offset="0" stop-color="#d6f1ff" stop-opacity=".42"/><stop offset=".45" stop-color="#cfeeff" stop-opacity=".12"/><stop offset="1" stop-color="#cfeeff" stop-opacity="0"/></radialGradient>`

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const barra = (v: number | null) => Math.min(1, Math.max(0, (v ?? 0) / 100))
  if (barra(antesC) !== barra(s.contexto)) reglas.push(pasoC('xbc', `transform:scaleX(${barra(antesC).toFixed(4)})`))
  if (barra(antesL) !== barra(s.limite)) reglas.push(pasoL('xbl', `transform:scaleX(${barra(antesL).toFixed(4)})`))
  const fila = (y: number, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean, clase: string) =>
    `<text x="18" y="${y}" class="et">${etiqueta}</text>` +
    `<text x="186" y="${y + 1}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="186" y="${y + 1}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}` +
    `<path d="M18 ${y + 7}h168v4H18z" fill="#0c2618"/><path class="${clase}" style="transform-origin:18px 0;transform:scaleX(${barra(v).toFixed(4)})" d="M18 ${y + 7}h168v4H18z" fill="#5dff9b"/><path d="M18 ${y + 7}h168v4H18z" fill="url(#seg)"/>`
  // El pie queda 29 px bajo el borde de referencia: fuera de cuadro o sobre el piso (y >= 795) en todo aspecto.
  const indicador = `<g class="ind"><path d="M60 163h84v8H60z" fill="url(#sombra)" filter="url(#difuso)"/><path d="M93 100h18v60H93z" fill="url(#poste)"/><path d="M74 158h56l9 7H65z" fill="#141f23"/><path d="M80 96h44v12H80z" fill="#0c1417"/><rect width="204" height="104" rx="6" fill="#152125"/><rect x="7" y="7" width="190" height="88" rx="3" fill="url(#pant)"/>
${fila(30, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC, 'xbc')}${fila(72, etq.limite, s.limite, s.limiteTxt, 1, fundeL, 'xbl')}<rect x="7" y="7" width="190" height="88" rx="3" fill="url(#scan)"/><path d="M170 98.5h7v2h-7z" fill="#5dff9b"/></g>`

  const resplandor = (lista: Eq[]) => {
    const d = trazo(lista.flatMap(e => e.leds))
    return d ? `<path d="${d}" stroke="#7dffb4" stroke-opacity=".2" stroke-width="5.5" stroke-linecap="round"/>` : ''
  }
  const [bF, bC, lF, lC, rC] = [fijo('bF', resplandor(fijos)), fijo('bC', resplandor(cambian)), capaLeds(fijos, 'lf'), capaLeds(cambian, 'lc'), fijo('rC', dibujar(cambian))]
  const [leds, ledsReflejo] = [0, 1].map(k => (conExtra ? `<g class="xt" opacity="${w1}">${bF[k]}${envolverC(bC[k]!)}</g>` : '') + lF[k] + envolverC(lC[k]!))
  const opMon = (w: number) => (0.45 + 0.55 * w).toFixed(3)
  if (hayTrabajo) reglas.push(pasoT('xm', `opacity:${opMon(w0)}`))

  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, CLAWD_SALA) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') + (s.ayudantes || s.ayudantesAntes ? DEFS_DISCO : '') : ''}
<linearGradient id="pared" x1="0" y1="0" x2="0" y2="660" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#071116"/><stop offset=".35" stop-color="#0d1d23"/><stop offset=".8" stop-color="#12272e"/><stop offset="1" stop-color="#162d34"/></linearGradient>
<linearGradient id="techo" x1="0" y1="0" x2="0" y2="240" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#03080a"/><stop offset=".75" stop-color="#081317"/><stop offset="1" stop-color="#0b181d" stop-opacity="0"/></linearGradient>
<linearGradient id="brumaT" x1="0" y1="0" x2="0" y2="250" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1d3e4a" stop-opacity=".05"/><stop offset="1" stop-color="#1d3e4a" stop-opacity=".3"/></linearGradient>
<linearGradient id="tubo" x1="0" y1="20" x2="0" y2="36" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#070f12"/><stop offset=".65" stop-color="#14262c"/><stop offset="1" stop-color="#0a1418"/></linearGradient>
<linearGradient id="rociador" x1="0" y1="124" x2="0" y2="129" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a1414"/><stop offset=".6" stop-color="#7a2a26"/><stop offset="1" stop-color="#2a0e0e"/></linearGradient>
<linearGradient id="ducto" x1="0" y1="62" x2="0" y2="106" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d1a1f"/><stop offset=".6" stop-color="#132329"/><stop offset="1" stop-color="#1a2f36"/></linearGradient>
<pattern id="cesta" width="9" height="12" y="146" patternUnits="userSpaceOnUse"><path d="M0 0h1.2v12H0zM0 5.4h9v1.2H0z" fill="#122228"/></pattern>
<linearGradient id="haz" x1="0" y1="215" x2="0" y2="770" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b4ecff" stop-opacity=".22"/><stop offset=".45" stop-color="#b4ecff" stop-opacity=".07"/><stop offset="1" stop-color="#b4ecff" stop-opacity="0"/></linearGradient>
<radialGradient id="cono"><stop offset="0" stop-color="#a6eaff" stop-opacity=".18"/><stop offset=".35" stop-color="#a6eaff" stop-opacity=".06"/><stop offset="1" stop-color="#a6eaff" stop-opacity="0"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#dcf8ff" stop-opacity=".8"/><stop offset=".4" stop-color="#bdefff" stop-opacity=".22"/><stop offset="1" stop-color="#bdefff" stop-opacity="0"/></radialGradient>
<radialGradient id="calido"><stop offset="0" stop-color="#ffc06a" stop-opacity=".45"/><stop offset=".35" stop-color="#ffb04a" stop-opacity=".12"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<linearGradient id="brumaL" x1="0" y1="420" x2="0" y2="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c3e4a" stop-opacity="0"/><stop offset="1" stop-color="#1c3e4a" stop-opacity=".5"/></linearGradient>
<linearGradient id="niebla" x1="0" y1="380" x2="0" y2="${SUELO}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#183742" stop-opacity="0"/><stop offset=".75" stop-color="#183742" stop-opacity=".5"/><stop offset="1" stop-color="#183742" stop-opacity=".25"/></linearGradient>
<linearGradient id="pisoL" x1="0" y1="636" x2="0" y2="${SUELO}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#10232a"/><stop offset="1" stop-color="#132a31"/></linearGradient>
<linearGradient id="piso" x1="0" y1="${SUELO}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#17313a"/><stop offset=".5" stop-color="#0f2026"/><stop offset="1" stop-color="#0a161a"/></linearGradient>
<linearGradient id="pisoF" x1="0" y1="${SUELO}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0f2026" stop-opacity=".1"/><stop offset=".45" stop-color="#0f2026" stop-opacity=".6"/><stop offset="1" stop-color="#0a161a" stop-opacity=".95"/></linearGradient>
<linearGradient id="junta" x1="0" y1="${SUELO}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#040a0c" stop-opacity=".15"/><stop offset="1" stop-color="#040a0c" stop-opacity=".6"/></linearGradient>
<linearGradient id="sombra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<linearGradient id="marco" x1="0" y1="320" x2="0" y2="${FY}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1f2f35"/><stop offset=".2" stop-color="#121c20"/><stop offset="1" stop-color="#0a1113"/></linearGradient>
<linearGradient id="luzr" x1="0" y1="320" x2="0" y2="${FY}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c8f0ff" stop-opacity=".1"/><stop offset=".55" stop-color="#c8f0ff" stop-opacity="0"/></linearGradient>
<linearGradient id="ban" x1="0" y1="236" x2="0" y2="250" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f0d060"/><stop offset=".18" stop-color="#e3b832"/><stop offset=".55" stop-color="#b98f1f"/><stop offset="1" stop-color="#7a5a12"/></linearGradient>
<linearGradient id="bajo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".4"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<linearGradient id="baj" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7e5d14"/><stop offset=".4" stop-color="#d9ad2c"/><stop offset="1" stop-color="#8a6716"/></linearGradient>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a4950"/><stop offset="1" stop-color="#1b2529"/></linearGradient>
<linearGradient id="poste" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b1316"/><stop offset=".45" stop-color="#1f2c31"/><stop offset="1" stop-color="#091013"/></linearGradient>
<radialGradient id="fos" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#0d3320"/><stop offset="1" stop-color="#03110a"/></radialGradient>
<radialGradient id="pant" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#0b2a1a"/><stop offset="1" stop-color="#030f09"/></radialGradient>
${prueba ? `<radialGradient id="tsg"><stop offset="0" stop-color="${prueba.c}" stop-opacity=".32"/><stop offset=".5" stop-color="${prueba.c}" stop-opacity=".08"/><stop offset="1" stop-color="${prueba.c}" stop-opacity="0"/></radialGradient>` : ''}<radialGradient id="verde"><stop offset="0" stop-color="#5dff9b" stop-opacity=".2"/><stop offset="1" stop-color="#5dff9b" stop-opacity="0"/></radialGradient>
<radialGradient id="pulso"><stop offset="0" stop-color="#fff6c4" stop-opacity=".9"/><stop offset=".35" stop-color="#ffd84f" stop-opacity=".35"/><stop offset="1" stop-color="#ffd84f" stop-opacity="0"/></radialGradient>
<radialGradient id="verdeP"><stop offset="0" stop-color="#3dff8a" stop-opacity=".35"/><stop offset="1" stop-color="#3dff8a" stop-opacity="0"/></radialGradient>
<radialGradient id="rojoV"><stop offset="0" stop-color="#ff2b2b" stop-opacity=".22"/><stop offset=".6" stop-color="#ff2b2b" stop-opacity=".1"/><stop offset="1" stop-color="#ff2b2b" stop-opacity="0"/></radialGradient>
<radialGradient id="rojoP"><stop offset="0" stop-color="#ff2f2a" stop-opacity=".55"/><stop offset=".5" stop-color="#ff2f2a" stop-opacity=".18"/><stop offset="1" stop-color="#ff2f2a" stop-opacity="0"/></radialGradient>
<radialGradient id="rojoH"><stop offset="0" stop-color="#ff5a46" stop-opacity=".7"/><stop offset=".3" stop-color="#ff3a30" stop-opacity=".2"/><stop offset="1" stop-color="#ff3a30" stop-opacity="0"/></radialGradient>
<filter id="difuso" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="vaho" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="bokeh" x="-2%" y="-10%" width="104%" height="120%"><feGaussianBlur stdDeviation="1.3"/></filter>
<pattern id="ciego" width="10" height="${U}" y="${IB}" patternUnits="userSpaceOnUse"><path d="M0 0h10v${U}H0z" fill="#0b1417"/><path d="M0 ${U - 0.7}h10v.7H0z" fill="#040809"/></pattern>
<pattern id="fm" width="10" height="5" y="${IBM}" patternUnits="userSpaceOnUse"><path d="M0 0h10v5H0z" fill="#16292f"/><path d="M0 4.4h10v.6H0z" fill="#0a1519"/></pattern>
<pattern id="pt" width="3" height="3.1" patternUnits="userSpaceOnUse"><path d="M0 0h3v3.1H0z" fill="#161f22"/><path d="M.4 .5h2.2v2.1H.4z" fill="#020405"/></pattern>
<pattern id="ma" width="2.2" height="2.2" patternUnits="userSpaceOnUse"><path d="M0 0h2.2v2.2H0z" fill="#1c272b"/><path d="M.5 .5h1.2v1.2H.5z" fill="#05080a"/></pattern>
<pattern id="perf" width="5" height="4.4" patternUnits="userSpaceOnUse"><path d="M0 0h5v4.4H0zM.8 .6h1.6v1.4H.8zM3.3 2.8h1.4v1.3H3.3z" fill="#18242a" fill-rule="evenodd"/></pattern>
<pattern id="rej" width="6.8" height="4.4" patternUnits="userSpaceOnUse"><path d="M1.4 1.2h3.8v1.8H1.4z" fill="#050c0e"/></pattern>
<pattern id="scan" width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 2h4v1H0z" fill="#000" fill-opacity=".22"/></pattern>
<pattern id="seg" x="18" width="7" height="10" patternUnits="userSpaceOnUse"><path d="M5.6 0h1.4v10H5.6z" fill="#04120a"/></pattern>
<linearGradient id="hoja" x1="0" y1="${SAL.y}" x2="0" y2="636" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1e3a43"/><stop offset="1" stop-color="#16303a"/></linearGradient>
<radialGradient id="salida"><stop offset="0" stop-color="#49ff95" stop-opacity=".28"/><stop offset=".3" stop-color="#49ff95" stop-opacity=".08"/><stop offset="1" stop-color="#49ff95" stop-opacity="0"/></radialGradient>${defsEv}
<clipPath id="txt"><path d="M1316 536h66v44h-66z"/></clipPath><clipPath id="domo"><path d="${DOMO}"/></clipPath>
</defs><style>
.bl{animation-name:bl;animation-timing-function:step-end;animation-iteration-count:infinite}@keyframes bl{0%,100%{opacity:1}13%{opacity:.2}21%{opacity:1}46%{opacity:.35}52%{opacity:1}77%{opacity:.15}82%{opacity:1}}
.tx{animation-name:tx;animation-timing-function:steps(12);animation-iteration-count:infinite}@keyframes tx{to{transform:translateY(-48px)}}
.cu{animation:cu 1.1s step-end infinite}@keyframes cu{0%,100%{opacity:1}50%{opacity:0}}
.fz{opacity:0;animation:fz 2.3s linear 1 both}@keyframes fz{${KF_FIBRA}}
.ola{opacity:0;animation:ola 1s ease-out 1 both}@keyframes ola{0%{opacity:0}20%{opacity:1}55%{opacity:.8}100%{opacity:0}}
.rb{opacity:0;animation:rb 2.7s linear 1 both}@keyframes rb{0%{opacity:0}8%,82%{opacity:1}100%{opacity:0}}
.rf{opacity:0;animation:rf .54s ease-out 5 both}@keyframes rf{0%{opacity:0}12%{opacity:1}60%{opacity:.2}100%{opacity:0}}
.rs{animation:rs .54s linear 5 both}@keyframes rs{from{transform:translateX(-10px)}to{transform:translateX(10px)}}
.ho{transform-box:fill-box;transform-origin:0 50%;animation:ho 3s 1 both}@keyframes ho{0%,40%{transform:scaleX(1);animation-timing-function:cubic-bezier(.4,0,.2,1)}54%,64%{transform:scaleX(.28);animation-timing-function:cubic-bezier(.5,0,.6,1)}80%,100%{transform:scaleX(1)}}
.lz{opacity:0;animation:lz 3s linear 1 both}@keyframes lz{0%,39%{opacity:0}50%,64%{opacity:1}80%,100%{opacity:0}}
.pv{opacity:0;animation:pv 3s linear 1 both}@keyframes pv{0%,22%{opacity:0}34%,72%{opacity:1}92%,100%{opacity:0}}
.sx{opacity:0;animation:sx 3s ease-out 1 both}@keyframes sx{0%,25%{opacity:0}40%,75%{opacity:1}97%,100%{opacity:0}}
.mk{opacity:0;animation:mk 1.95s linear 1 both}@keyframes mk{0%{opacity:0}5%,69%{opacity:1}95%,100%{opacity:0}}
.cza{opacity:0;animation:cza 1.35s linear 1 both}@keyframes cza{0%{opacity:0}11%,70%{opacity:1}100%{opacity:0}}@keyframes czf{to{opacity:0}}
.et{font-family:Consolas,'Cascadia Mono',ui-monospace,monospace;font-size:12px;letter-spacing:1.4px;fill:#74e9a8}.va{font-family:Consolas,'Cascadia Mono',ui-monospace,monospace;font-size:21px;font-weight:700;fill:#d4ffe4;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<path d="M0 0h1600v660H0z" fill="url(#pared)"/><path d="${PARED}" fill="#0c191e"/>${PUERTA_FONDO}${TECHO_SVG}
<path d="${LEJOS}" fill="#173139"/><path d="M-20 420h1640v220H-20z" fill="url(#brumaL)"/><g filter="url(#bokeh)"><path d="${LEJOS_LED[0]}" fill="#6dffb0" fill-opacity=".75"/><path d="${LEJOS_LED[1]}" fill="#6fdcff" fill-opacity=".75"/><path d="${LEJOS_LED[2]}" fill="#ffbe5c" fill-opacity=".7"/></g><path d="M-20 636h1640v${SUELO - 636}H-20z" fill="url(#pisoL)"/>${salida}
<path d="${MEDIO}" fill="#0d1b20"/><path d="${MEDIO_INT}" fill="#081215"/><path d="${MEDIO_FR}" fill="url(#fm)"/><path d="${MEDIO_LED}" fill="#5ad69a" fill-opacity=".7"/>
<path d="M-20 380h1640v${SUELO - 380}H-20z" fill="url(#niebla)"/>
${calma(1, `<g filter="url(#vaho)">${haces}</g>`)}
${BANDEJA}
<path d="M-20 ${SUELO}h1640v220H-20z" fill="url(#piso)"/><g opacity=".3"><g transform="matrix(1 0 0 -1 0 ${2 * SUELO})"><g transform="${RS}"><use href="#cerca0"/>${envolverC(rC[1]!)}<use href="#cerca1"/>${ledsReflejo}${reflejoTapa}</g></g></g>
<path d="M-20 ${SUELO}h1640v220H-20z" fill="url(#pisoF)"/><path d="${PERFORADAS}" fill="url(#rej)" opacity=".5"/><path d="${PISO_JUNTAS}" fill="url(#junta)"/>${BALIZAS_APAGADAS}
<g transform="${RS}">${SOMBRAS}<g id="cerca0">${RACKS_FONDO}${dibujar(fijos)}</g>${envolverC(rC[0]!)}<g id="cerca1">${RACKS_FRENTE}</g>${BALIZA}</g><g transform="${CARRO_M}">${CARRO}</g>
${velo('M0 0h1600v1000H0z')}
${LUZ_FIJA}${lamparas}
<g transform="${RS}">${leds}${tapa}${PUERTA_SVG}${velo(PUERTA_D)}</g>
<g transform="${CARRO_M}">${PANTALLA}<g class="xm" opacity="${opMon(w1)}"><ellipse cx="1348" cy="562" rx="76" ry="60" fill="url(#verde)"/><ellipse cx="1340" cy="610" rx="56" ry="12" fill="url(#verde)"/></g>
${calma(0, `<g clip-path="url(#txt)"><g transform="translate(1317 536)"><g class="tx" style="${fase(72, 6)}">${TEXTO}</g></g></g>`)}<path d="M1317 582h2v2.2h-2z" fill="#86ffb5"/><path class="cu" style="animation-delay:${enFase(ahoraMs, 1.1)}" d="M1321 581.6h3.2v3h-3.2z" fill="#86ffb5"/>${terminal}${llamada}</g>
${clawd}${evento}
${indicador}
</svg>`
}
