import { acortar, AMBAR, apretar, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, fundidoFijo, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, TRANS_MS, transcurrido, unidad, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, type P, paseo, recorrido, retrasoTarea, sombra, sprite, VELOCIDAD, zetas } from './clawd.ts'
import { COSTA, MUELLE, MURO_D, MURO_I, NUBES, POLVO, SALPICA } from './astillero-relieve.ts'

const { r: rnd, n: ent } = azar(5190823)
const f1 = (v: number) => +v.toFixed(1)
const o2 = (v: number) => +v.toFixed(2)
const o3 = (v: number) => +v.toFixed(3)
type Parada = [number, string, number?]
const paradas = (ps: Parada[]) => ps.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')
const lin = (id: string, attrs: string, ps: Parada[]) => `<linearGradient id="${id}" ${attrs}>${paradas(ps)}</linearGradient>`
const radial = (id: string, ps: Parada[], attrs = '') => `<radialGradient id="${id}" ${attrs}>${paradas(ps)}</radialGradient>`
const VERT = 'x2="0" y2="1"'
const USO = 'gradientUnits="userSpaceOnUse"'
const suave = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const tinte = (a: string, b: string, t: number) => `#${[1, 3, 5].map(i => Math.round(mezcla(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')}`
const traza = (d: string, fill: string, o?: number) => `<path d="${d}" fill="${fill}"${o === undefined ? '' : ` fill-opacity="${o}"`}/>`
const raya = (d: string, color: string, w: number, o?: number, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f1(w)}"${o === undefined ? '' : ` stroke-opacity="${o}"`}${extra}/>`
const polvo = (d: string, color: string, w: number, o?: number) => raya(d, color, w, o, ' stroke-linecap="round"')
const poli = (p: P[]) => `M${p.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}z`
const seg = (a: P, b: P) => `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`
const fluida = (p: P[], sigue = false) =>
  p
    .map(([x, y], i) => {
      if (!i) return `${sigue ? 'L' : 'M'}${f1(x)} ${f1(y)}`
      const [a, b, d] = [p[Math.max(0, i - 2)]!, p[i - 1]!, p[Math.min(p.length - 1, i + 1)]!]
      // Desde el segundo tramo el primer control es el reflejo del anterior: S guarda dos números menos que C.
      return `${i > 1 ? 'S' : `C${f1(b[0] + (x - a[0]) / 6)} ${f1(b[1] + (y - a[1]) / 6)} `}${f1(x - (d[0] - b[0]) / 6)} ${f1(y - (d[1] - b[1]) / 6)} ${f1(x)} ${f1(y)}`
    })
    .join('')

type V3 = [number, number, number]
type Item = [string, string, number?]
// Cámara baja, a 2 m del piso de la grada: X e Y en metros, z hacia el mar.
const [FUGA_X, FUGA_Y, OJO] = [1020, 690, 2]
const pr = (X: number, Y: number, z: number): P => [FUGA_X + (X * 1000) / z, FUGA_Y + ((OJO - Y) * 1000) / z]
const p3 = (v: V3) => pr(...v)
// Junta lo seguido del mismo color; con `libre` junta todo porque nada se tapa.
function pinta(items: Item[], libre = false) {
  const g: Item[] = []
  for (const [d, c, o] of items) {
    const t = libre ? g.find(x => x[1] === c && x[2] === o) : g[g.length - 1]
    if (t && t[1] === c && t[2] === o) t[0] += d
    else g.push([d, c, o])
  }
  return g.map(([d, c, o]) => traza(d, c, o)).join('')
}
const cara = (...v: V3[]) => poli(v.map(p3))
function caja([x0, x1]: P, [y0, y1]: P, [z0, z1]: P, [frente, lado, tapa]: [string, string, string], bajo = lado): Item[] {
  const r: Item[] = []
  if (y1 < OJO) r.push([cara([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]), tapa])
  if (x0 > 0) r.push([cara([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]), lado])
  if (x1 < 0) r.push([cara([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]), lado])
  if (y0 > OJO && bajo) r.push([cara([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]), bajo])
  r.push([cara([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]), frente])
  return r
}
// Madera en obra: ML y MS son la cara que mira al farol y la que le da la espalda.
const [ML, MS] = ['url(#mL)', 'url(#mS)']
function viga(a: V3, b: V3, w: number, color = MS, luz = ML, lado = -1, w2 = w): Item[] {
  const [p, q] = [p3(a), p3(b)]
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
  let [nx, ny] = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]
  if (Math.abs(nx) > 0.05 ? nx * lado < 0 : ny > 0) [nx, ny] = [-nx, -ny]
  const [u, v] = [(w * 500) / a[2], (w2 * 500) / b[2]]
  const banda = (i: number, j: number) => poli([[p[0] + nx * u * i, p[1] + ny * u * i], [q[0] + nx * v * i, q[1] + ny * v * i], [q[0] + nx * v * j, q[1] + ny * v * j], [p[0] + nx * u * j, p[1] + ny * u * j]])
  return [[banda(1, -1), color], [banda(1, 0.3), luz]]
}
const hilo = (a: V3, b: V3) => seg(p3(a), p3(b))
const con = (o: number, html: string) => (o <= 0.01 ? '' : o >= 0.99 ? html : `<g opacity="${o2(o)}">${html}</g>`)
const huso = (x: number, y: number, w: number, h: number) => { const [a, b] = [Math.round(w), Math.round(w * 0.8)]; return `M${Math.round(x - w)} ${Math.round(y)}q${b} ${f1(-h)} ${2 * a} 0q${-b - 6} ${f1(h)} ${-2 * a} 0` }

// Grada: piso con una lámina de marea, banco de trabajo a la izquierda y muros escalonados.
const [EJE, MAR, ORILLA_I, ORILLA_D] = [5.9, 48, -1.6, 12.8]
const FAROL_Z = 20.6
const LUZ: P = pr(3.6, 1.1, FAROL_Z)
const lejania = (s: number, x: number, y: number, n: number, alto: number, z: number) => Array.from({ length: n }, (_, i) => n - 1 - i).map(k => { const X = s * (x + 0.8 * k); return cara([X, y + alto * k, z], [X, y + alto * (k + 1), z], [X, y + alto * (k + 1), MAR], [X, y + alto * k, MAR]) }).join('')
const [MURO_I_D, MURO_D_D] = [lejania(-1, 9.5, 1, 4, 1.5, 5), lejania(1, ORILLA_D, 0, 5, 1.4, 12) + cara([ORILLA_D, 1.4, 12], [ORILLA_D + 0.8, 1.4, 12], [ORILLA_D + 0.8, 1.4, MAR], [ORILLA_D, 1.4, MAR])]
// Lo que corre a lo largo del muro: junta de media altura, sombra bajo cada canto y canto.
const largos = (s: number, x: number, y: number, n: number, alto: number, z: number) =>
  [[alto / 2 - 0.02, alto / 2 + 0.02], [alto - 0.24, alto - 0.09], [alto - 0.09, alto]].map(([a, b]) => Array.from({ length: n }, (_, k) => { const [X, Y] = [s * (x + 0.8 * k), y + alto * k]; return cara([X, Y + a!, z], [X, Y + b!, z], [X, Y + b!, MAR], [X, Y + a!, MAR]) }).join('')) as [string, string, string]
const LOSA = cara([-9.5, 1, 2.9], [ORILLA_I, 1, 2.9], [ORILLA_I, 1, MAR], [-9.5, 1, MAR])
const CANTO = cara([ORILLA_I, 0, 2.9], [ORILLA_I, 1, 2.9], [ORILLA_I, 1, MAR], [ORILLA_I, 0, MAR])
type Muro = typeof MURO_I
const piedra = (d: string, m: Muro, [junta, alero, borde]: [string, string, string]) =>
  traza(d, 'url(#piedra)') + traza(m.sombra, '#020b10', 0.36) + traza(m.hondo, '#010609', 0.5) + traza(m.claro, 'url(#cara)') + traza(junta, '#020a0e', 0.55) + traza(alero, '#020a0e', 0.4) + traza(m.musgo, '#3f6b3d', 0.34) + traza(m.brote, '#7c9a4a', 0.3) + traza(d, 'url(#calM)') + traza(m.filo + borde, 'url(#cantoI)') +
  m.juntas.map((j, i) => raya(j, '#020a0e', [2.4, 1.6, 1][i]!, 0.55)).join('')
const MUELLE_D =
  traza(LOSA, 'url(#banco)') + traza(CANTO, 'url(#piedra)') + traza(MUELLE.sombra, '#020b10', 0.34) + traza(MUELLE.hondo, '#010609', 0.45) + traza(MUELLE.claro, 'url(#cara)') + traza(MUELLE.alga, '#3f6b3d', 0.3) +
  MUELLE.juntas.map((j, i) => raya(j, '#020a0e', i ? 1.1 : 2, 0.55)).join('') + traza(MUELLE.charco, '#04151c', 0.5) + traza(MUELLE.brillo, 'url(#charco)') + traza(LOSA + CANTO, 'url(#calM)', 0.8) +
  traza(cara([ORILLA_I, 0.93, 2.9], [ORILLA_I, 1, 2.9], [ORILLA_I, 1, MAR], [ORILLA_I, 0.93, MAR]), 'url(#cantoI)')

// Un plano vertical se refleja dándolo vuelta sobre su línea de agua, y = m·x + b.
const volteo = ([m, b]: P, html: string) => `<g transform="matrix(1 ${o3(2 * m)} 0-1 0 ${f1(2 * b)})">${html}</g>`
const lineaAgua = (a: P, b: P): P => { const m = (b[1] - a[1]) / (b[0] - a[0]); return [m, a[1] - m * a[0]] }
const alAgua = (X: number) => lineaAgua(pr(X, 0, 20), pr(X, 0, 40))
const RIZOS = (() => {
  let [oscuros, claros, oro, oro2] = ['', '', '', '']
  for (let i = 0; i < 22; i++) {
    const u = rnd() ** 1.5
    const y = 700 + 300 * u
    oscuros += huso(ent(1060 - ((y - 690) / 2) * 1.5, 1590), y, 16 + 70 * u * (0.5 + rnd()), 0.9 + 3 * u)
  }
  // Sobre los reflejos las ondas van más densas y los cortan.
  for (let i = 0; i < 34; i++) {
    const u = (i + rnd()) / 34
    oscuros += huso(1240 + (rnd() - 0.5) * (240 + 120 * u), 796 + 204 * u, 22 + 60 * rnd() + 26 * u, 0.9 + 2.3 * u)
  }
  for (let i = 0; i < 18; i++) {
    const u = rnd() ** 1.7
    const y = 696 + 230 * u
    claros += huso(ent(1020 - (y - 690) * 0.6, 1130 + 200 * u), y, 8 + 46 * u * (0.5 + rnd()), 0.6 + 2 * u)
  }
  for (let i = 0; i < 26; i++) {
    const u = i / 25
    const a = 9 + 24 * u
    if (i % 3) oro += huso(LUZ[0] + (rnd() - 0.5) * a * 1.4, 797 + 196 * u, a * (0.35 + rnd() * 0.75), 0.9 + 1.5 * u)
    else oro2 += huso(LUZ[0] + (rnd() - 0.4) * a * 6, 800 + 188 * u, a * 0.8, 0.8 + 1.2 * u)
  }
  return [traza(oscuros, '#04131a', 0.55) + traza(claros, '#7fbcbb', 0.2), traza(oro2, '#e8a95a', 0.35), traza(oro, '#ffdf9a', 0.75)] as const
})()

// Casco: t va de la roda (0) al codaste (1) y v de la quilla (0) a la regala (1).
const [ZR, ESLORA, QUILLA] = [20.7, 24, 1.05]
const regala = (t: number) => 7.1 + 1.35 * Math.max(0, 1 - t / 0.55) ** 2 + 0.5 * Math.max(0, (t - 0.5) / 0.5) ** 2
const roda = (v: number) => ZR + 3.4 * (1 - v) ** 2.4 - 1.5 * v ** 2
function casco(t: number, v: number, s: number, extra = 0): V3 {
  const e = 0.62 - 0.34 * v
  const planta = t < e ? 1 - (1 - t / e) ** 1.9 : 1 - (0.62 - 0.5 * v) * ((t - e) / (1 - e)) ** 2.2
  const redonda = (1 - (1 - v) ** 2.7) ** 0.62
  const fina = v ** 0.85
  const k = Math.min(1, t / 0.42)
  const b = Math.max(0.17, 4 * planta * mezcla(fina, redonda, k) * (1 - 0.07 * Math.max(0, v - 0.7) / 0.3)) + extra
  const zs = roda(v)
  return [EJE + s * b, QUILLA + (regala(t) - QUILLA) * v, zs + (ZR + ESLORA - zs) * t]
}
const NTRACAS = 12
const CORTES = Array.from({ length: NTRACAS + 1 }, (_, i) => 0.02 + 0.98 * (i / NTRACAS) ** 0.94)
const TS = [0, 0.03, 0.08, 0.15, 0.24, 0.36, 0.54, 0.78, 1]
// Solo se ve lo que queda antes del t en que la superficie deja de mirar a la cámara.
const bordeE = (v: number) => {
  const giro = (t: number) => {
    const w = Math.min(v, 0.99)
    const [a, b, c] = [p3(casco(t, w, -1)), p3(casco(t + 0.004, w, -1)), p3(casco(t, w + 0.01, -1))]
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  }
  const signo = Math.sign(giro(0.03))
  for (let t = 0.03; t < 1; t += 0.005) if (Math.sign(giro(t)) !== signo) return t
  return 1
}
const tBordeE = CORTES.map(bordeE)
const tBorde = CORTES.map(v => {
  let [mejor, mx] = [0, -1]
  for (let t = 0; t <= 0.6; t += 0.005) {
    const x = p3(casco(t, v, 1))[0]
    if (x > mx) [mx, mejor] = [x, t]
  }
  return mejor
})
const tsE = (k: number) => TS.map(t => t * tBordeE[k]!)
const tira = (i: number, s: number, ts: (k: number) => number[]) => {
  const [a, b] = [CORTES[i]!, CORTES[i + 1]! + (i < NTRACAS - 1 ? 0.012 : 0)]
  return poli([...ts(i).map(t => p3(casco(t, a, s))), ...ts(i + 1).map(t => p3(casco(t, b, s))).reverse()])
}
const TRACAS_E = Array.from({ length: NTRACAS }, (_, i) => tira(i, -1, tsE))
const TRACAS_B = Array.from({ length: NTRACAS }, (_, i) => tira(i, 1, k => [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map(u => u * tBorde[k]!)))
// Remata el pantoque de estribor contra la roda, donde la traca siguiente ya queda oculta.
const REMATE = tBorde.findIndex(t => t > 0.02) - 1
{
  const [a, b] = [REMATE + 1, REMATE + 2].map(k => p3(casco(tBorde[k]!, CORTES[k]!, 1))) as [P, P]
  const s: P = [a[0] - 24, a[1] + 26]
  TRACAS_B[REMATE] = poli([p3(casco(0, CORTES[REMATE + 1]!, 1)), a, [a[0] + (a[0] - b[0]) * 0.32, a[1] + (a[1] - b[1]) * 0.34], s])
}
const DENTRO = Array.from({ length: NTRACAS }, (_, i) => tira(i, 1, () => [0, 0.05, 0.12, 0.2, 0.3, 0.45, 0.7, 1]))
const COSTURAS = CORTES.slice(1, -1).map((v, i) => fluida(tsE(i + 1).filter((_, k) => k % 2 === 0).map(t => p3(casco(t, v, -1)))))
const COSTURAS_B = CORTES.slice(1, -1).map((v, i) => fluida([0, 0.3, 0.65, 1].map(u => p3(casco(u * tBorde[i + 1]!, v, 1)))))
const TOPES = Array.from({ length: NTRACAS }, (_, i) => (i % 3 === 0 ? [0.11, 0.42] : i % 3 === 1 ? [0.23, 0.66] : [0.07, 0.31]).map(t => hilo(casco(t, CORTES[i]!, -1), casco(t, CORTES[i + 1]!, -1))).join(''))
const TONOS = ['#b18c69', '#c49d77', '#a78260', '#bd9670', '#cba680', '#ad8865', '#c29b74', '#b7916c', '#c8a27b', '#ab8662', '#bf9973', '#cda983']
const CUADERNAS = [0.05, 0.11, 0.18, 0.26, 0.35, 0.44, 0.53, 0.62, 0.71, 0.8, 0.89, 0.97]
const ORDEN = [5, 6, 4, 7, 3, 8, 2, 9, 1, 10, 0, 11]
// Cada cuaderna es plana: una curva de ancho parejo y la misma, un poco más lejos, para el costado en sombra.
function cuaderna(t: number, i: number) {
  const z = casco(t, 0.8, 1)[2]
  const tEn = (v: number) => (z - roda(v)) / (ZR + ESLORA - roda(v))
  const vs = [1, 0.8, 0.6, 0.4, 0.24, 0.13, 0.06].filter(v => tEn(v) > 0.004)
  const lado = (s: number) => vs.map(v => { const [x, y] = casco(tEn(v), v, s, -0.25); return pr(x, y, z) })
  const k = z / (z + 0.4)
  const [luz, sombra] = i > 5 ? ['url(#mL2)', 'url(#mS2)'] : [ML, MS]
  return `<g fill="none" stroke="${luz}" stroke-width="${f1(270 / z)}"><use href="#cu${i}" transform="translate(${f1(FUGA_X * (1 - k))} ${f1(FUGA_Y * (1 - k))})scale(${o3(k)})" stroke="${sombra}"/><path id="cu${i}" d="${fluida([...lado(-1), ...lado(1).reverse()])}"/></g>`
}
const CUADERNAS_D = CUADERNAS.map(cuaderna)
const VAGRAS = [0.42, 0.66, 0.9].map(v => fluida(TS.map(t => p3(casco(t * Math.min(0.96, bordeE(v)), v, -1, 0.03)))))

const FILAS_P = [42, 37.5, 34, 31.2, 29, 27, 25.1, 23.2]
const PICADEROS = (() => {
  const it: Item[] = []
  for (const z of FILAS_P) {
    const j = (rnd() - 0.5) * 0.24
    it.push(...caja([EJE - 0.95 + j, EJE + 0.95 + j], [0, 0.4], [z, z + 0.7], [MS, ML, ML]))
    it.push(...caja([EJE - 0.62, EJE + 0.62], [0.4, 0.86], [z + 0.08, z + 0.62], [MS, ML, ML]))
  }
  return pinta(it)
})()
// Imadas: los largueros engrasados por donde el barco baja al mar.
const IMADAS = pinta([-2.15, 2.15].flatMap(x => caja([EJE + x - 0.2, EJE + x + 0.2], [0, 0.34], [17.5, MAR], [MS, x < 0 ? 'url(#imadaL)' : ML, 'url(#imada)'])))
const QUILLA_D = pinta([
  ...caja([EJE - 0.2, EJE + 0.2], [QUILLA - 0.1, regala(1) - 0.9], [ZR + ESLORA - 0.1, ZR + ESLORA + 0.4], [MS, ML, ML]),
  ...caja([EJE - 0.2, EJE + 0.2], [0.86, QUILLA + 0.06], [roda(0.02) - 0.5, ZR + ESLORA + 0.3], [MS, ML, ML]),
])
const RODA_D = (() => {
  const vs = [0, 0.08, 0.2, 0.36, 0.55, 0.78, 1.01]
  const y = (v: number) => QUILLA - 0.06 + (regala(0) - QUILLA + 0.06) * v
  const c = (x: number, dz: number) => vs.map(v => pr(EJE + x, y(v), roda(Math.min(1, v)) + dz))
  const [li, ld, la] = [c(-0.18, -0.5), c(0.18, -0.5), c(-0.18, 0.2)]
  return traza(fluida(li) + fluida([...la].reverse(), true) + 'z', ML) + traza(fluida(li) + fluida([...ld].reverse(), true) + 'z', 'url(#rodaG)')
})()
const PUNTAL = (t: number, v: number, s: number, dx: number, w = 0.24) => {
  const luz = s < 0 ? '#8a6843' : ML
  const a = casco(t, v, s, 0.03)
  const pie: V3 = [EJE + s * dx, 0, a[2] - 0.6]
  return pinta([...caja([pie[0] - 0.4, pie[0] + 0.4], [0, 0.16], [pie[2] - 0.35, pie[2] + 0.35], [MS, luz, luz]), ...viga([pie[0], 0.12, pie[2]], a, w, MS, luz, 1)])
}
const pieDe = (t: number, v: number, s: number, dx: number) => pr(EJE + s * dx, 0, casco(t, v, s, 0.03)[2] - 0.6)
const PIE_B = lineaAgua(pieDe(0.55, 0.52, 1, 6), pieDe(0.32, 0.56, 1, 6))
const E_PIES: [number, number, number, number][] = [[0.76, 0.55, -1, 6.2], [0.5, 0.52, -1, 6.3], [0.28, 0.5, -1, 6]]
const PUNTALES_B = [PUNTAL(0.55, 0.52, 1, 6), PUNTAL(0.32, 0.56, 1, 6), PUNTAL(0.13, 0.62, 1, 5)].join('')
const PUNTALES_E = E_PIES.map(p => PUNTAL(...p))

// Arboladura: dos palos con mayor y gavia.
const PALOS = [{ t: 0.27, k: 1 }, { t: 0.64, k: 1.06 }].map(({ t, k }) => ({ z: ZR + ESLORA * t, k }))
const palo = (i: number, u: number) => {
  const { z, k } = PALOS[i]!
  const tramos: [number, number, number, number][] = [[6.2, 12.5 * k, 0.56, 0.44], [12.55 * k, 20 * k, 0.34, 0.2]]
  const g = tramos.map((_, j) => suave(j / 2, (j + 1) / 2, u))
  const partes = tramos.map(([a, b, w, w2], j) => (g[j]! < 0.02 ? '' : pinta(viga([EJE, a, z - j * 0.3], [EJE, mezcla(a, b, g[j]!), z - j * 0.3], w, MS, ML, -1, w2))))
  // Desde abajo, la cofa tapa el arranque del mastelero.
  return partes.join('') + (g[0]! > 0.95 ? pinta(caja([EJE - 0.85, EJE + 0.85], [12.36 * k, 12.55 * k], [z - 0.6, z + 0.6], [ML, '#4d4a3a', ML], '#4d4a3a')) : '')
}
const VERGAS = [[12.2, 5.1], [18.2, 4.2]] as const
const verga = (i: number, j: number) => {
  const { z, k } = PALOS[i]!
  const [y, m] = VERGAS[j]!
  const [a, b] = [pr(EJE - m * (i ? 0.88 : 1), y * k, z - 0.7), pr(EJE + m * (i ? 0.88 : 1), y * k, z - 0.7)]
  const w = (0.17 * 1000) / z
  const x = (a[0] + b[0]) / 2
  const f = (h: number, l: number) => `M${f1(a[0])} ${f1(a[1] + w * 0.35 * h)}L${f1(x)} ${f1(a[1] + w * h)}L${f1(b[0])} ${f1(a[1] + w * 0.35 * h)}V${f1(a[1] + w * l * 0.35)}L${f1(x)} ${f1(a[1] + w * l)}L${f1(a[0])} ${f1(a[1] + w * l * 0.35)}z`
  return traza(f(-1, 1), MS) + traza(f(0.25, 1), ML)
}
const PIES = [[8.5, 4.9], [12.75, 5]] as const
function vela(i: number, j: number, u: number) {
  const { z, k } = PALOS[i]!
  const [yt, mt] = VERGAS[j]!
  const [yp, mp] = PIES[j]!
  const alto = (yt - yp) * k
  const q = (x: number, y: number) => pr(EJE + x * (i ? 0.88 : 1), yt * k - 0.12 - (alto - 0.12) * y * u, z - 0.85)
  const [a, b, c, d] = [q(-mt * 0.95, 0), q(mt * 0.95, 0), q(mp * 0.98, 1), q(-mp * 0.98, 1)]
  const s = 1000 / z
  const pie = q(0, 1)[1] - 0.8 * s * u
  const cuerpo =
    `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}C${f1(b[0] + 0.32 * s)} ${f1(mezcla(b[1], c[1], 0.35))} ${f1(c[0] + 0.28 * s)} ${f1(mezcla(b[1], c[1], 0.7))} ${f1(c[0])} ${f1(c[1])}` +
    `Q${f1((c[0] + d[0]) / 2)} ${f1(2 * pie - c[1])} ${f1(d[0])} ${f1(d[1])}C${f1(d[0] - 0.28 * s)} ${f1(mezcla(a[1], d[1], 0.7))} ${f1(a[0] - 0.32 * s)} ${f1(mezcla(a[1], d[1], 0.35))} ${f1(a[0])} ${f1(a[1])}z`
  let costuras = ''
  for (const n of [-0.7, -0.42, -0.14, 0.14, 0.42, 0.7]) {
    const [x0, x1] = [mezcla((a[0] + b[0]) / 2, b[0], n), mezcla((c[0] + d[0]) / 2, c[0], n)]
    costuras += `M${f1(x0)} ${f1(a[1])}Q${f1((x0 + x1) / 2 + n * 0.5 * s)} ${f1((a[1] + pie) / 2)} ${f1(x1)} ${f1(mezcla(pie, c[1], n * n))}`
  }
  const yr = mezcla(a[1], pie, 0.3)
  const rizo = `M${f1(a[0] - 0.14 * s)} ${f1(yr)}Q${f1((a[0] + b[0]) / 2)} ${f1(yr + 0.35 * s)} ${f1(b[0] + 0.14 * s)} ${f1(yr)}`
  const id = `vl${i}${j}${u < 1 ? 'p' : ''}`
  const tela = (extra: string) => `<use href="#${id}" ${extra}/>`
  return `<g fill="url(#lona)"><path id="${id}" d="${cuerpo}"/></g>` + tela('fill="url(#lonaH)"') + (i ? tela('fill="#0a222b" fill-opacity=".45"') : raya(costuras + rizo, '#1a3238', 1, 0.28) + raya(Array.from({ length: 11 }, (_, n) => { const p = (n + 0.5) / 11, e = 4 * p * (1 - p); return `M${f1(mezcla(a[0], b[0], p))} ${f1(yr + 0.17 * s * e)}v${f1(0.42 * s)}` }).join(''), '#1a3238', 1.4, 0.4) + tela('fill="none" stroke="#fff0cc" stroke-width="1.200" stroke-opacity=".16"'))
}
const [BZ, BP]: [V3, V3] = [[EJE, regala(0) - 0.75, ZR + 1], [EJE, 10.6, 15.2]]
const enBaupres = (u: number): V3 => [EJE, mezcla(BZ[1], BP[1], u), mezcla(BZ[2], BP[2], u)]
const BAUPRES = pinta(viga(BZ, BP, 0.46, MS, ML, -1, 0.24))
const obenques = (i: number, s: number) => {
  const { z, k } = PALOS[i]!
  const t0 = (z - ZR) / ESLORA
  const pies = [0, 0.03, 0.06].map(d => casco(t0 + d, 1, s, 0.08))
  const cima: V3 = [EJE + s * 0.15, 12.3 * k, z]
  let d = pies.map(p => hilo(p, cima)).join('') + hilo([EJE + s * 0.9, 12.4 * k, z], [EJE, 18.6 * k, z])
  const m = (a: V3, u: number) => a.map((v, q) => mezcla(v, cima[q]!, u)) as V3
  for (let u = 0.12; u < 0.86; u += 0.11) d += hilo(m(pies[0]!, u), m(pies[2]!, u))
  return d
}
const JARCIA = [0, 1].map(i => raya(obenques(i, -1) + obenques(i, 1), i ? '#24434a' : '#3d5a5b', i ? 1 : 1.3))
const ESTAYES = raya(hilo(enBaupres(0.96), [EJE, 19.7, PALOS[0]!.z]) + hilo(enBaupres(0.95), [EJE, 4.4, roda(0.5) - 0.5]), '#5d7a78', 1.3)
const REGALA = (() => {
  const borde = (s: number, ts: number[], dy: number) => ts.map(t => { const [x, y, z] = casco(t, 1, s, 0.05); return pr(x, y + dy, z) })
  const [nariz, narizB] = [-0.21, 0.21].map(dx => [-0.16, 0.24].map(dy => pr(EJE + dx, regala(0) + dy, roda(1) - 0.66))) as [P[], P[]]
  const te = TS.map(t => t * tBordeE[NTRACAS]!)
  const tb = [0.025, 0.07, 0.12, tBorde[NTRACAS]!]
  const banda = (a: P[], b: P[]) => fluida(a) + fluida([...b].reverse(), true) + 'z'
  const bajo = borde(1, tb, -0.16)
  bajo[3] = borde(1, tb, 0.2)[3]!
  return traza(poli([narizB[0]!, bajo[0]!, bajo[1]!, pr(EJE + 0.2, regala(0) - 0.7, roda(0.9) - 0.5)]), '#0b2029') + traza(banda([narizB[0]!, ...bajo], [narizB[1]!, ...borde(1, tb, 0.24)]), MS) + traza(poli([nariz[0]!, narizB[0]!, narizB[1]!, nariz[1]!]), 'url(#rodaG)') + traza(banda([nariz[0]!, ...borde(-1, te, -0.16)], [nariz[1]!, ...borde(-1, te, 0.24)]), ML)
})()
const CINTA = (() => {
  const v = CORTES[10]!
  const l = (dv: number, e: number) => TS.map(t => p3(casco(t * bordeE(v), v + dv, -1, e)))
  return traza(fluida(l(-0.014, 0.07)) + fluida(l(0.016, 0.07).reverse(), true) + 'z', 'url(#oro)')
})()
// Mascarón de voluta: la espiral remata la roda y la hoja se tiende por la amura.
const [HOJA, VOLUTA] = (() => {
  const [x, y] = pr(EJE, regala(0) - 1.05, roda(0.9) - 0.75)
  const [cx, cy] = [x + 15, y + 6]
  const arco = (k: number, r0: number) => Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * (0.86 + (3.3 * i) / 12)
    const r = r0 * Math.exp((-1.55 * i) / 12) * k
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as P
  })
  const [fuera, dentro] = [arco(1, 31), arco(0.66, 31)]
  const hoja = [0, 0.02, 0.05, 0.08, 0.115, 0.15]
  const alta = hoja.map(t => p3(casco(t, 0.86, -1, 0.09)))
  const baja = hoja.map((t, i) => p3(casco(t, 0.86 - [0.1, 0.092, 0.07, 0.05, 0.024, 0.002][i]!, -1, 0.09)))
  const cola: P[] = [fuera[0]!, [x - 5, y + 44], [x - 17, y + 96], [x - 11, y + 52], dentro[0]!]
  return [
    traza(fluida(alta) + fluida([...baja].reverse(), true) + 'z', 'url(#oro)') + raya(fluida(hoja.slice(0, 5).map((t, i) => p3(casco(t, 0.86 - [0.05, 0.046, 0.035, 0.025, 0.012][i]!, -1, 0.09)))), '#4a3417', 1.6, 0.6),
    traza(fluida(cola.slice(0, 3)) + fluida(cola.slice(2), true) + 'z' + fluida(fuera) + fluida([...dentro].reverse(), true) + 'z', 'url(#oroV)') + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="5.500" fill="#e9b85e"/>`,
  ] as const
})()

// Andamio de caballetes de Clawd, con el farol de trabajo detrás.
const [CX0, CX1, CY, CZ] = [2.7, 4.55, 4, 19.8]
const ANDAMIO = (() => {
  const zb = CZ + 1.5
  const it: Item[] = []
  for (const x of [CX0, CX1]) it.push(...viga([x + (x < 4 ? 0.12 : -0.12), 0, zb + 0.3], [x, CY, zb], 0.13, MS, ML, x < 4 ? 1 : -1))
  it.push(...viga([CX0, 0.7, zb], [CX1, CY - 0.4, zb], 0.09, MS, ML))
  it.push(...caja([CX0 - 0.35, CX1 + 0.35], [CY, CY + 0.12], [CZ - 0.15, zb + 0.15], [MS, ML, ML]))
  return pinta(it)
})()
const ANDAMIO_F = (() => {
  const it: Item[] = []
  it.push(...viga([CX0 - 0.1, CY - 0.1, CZ], [CX1 + 0.1, CY - 0.1, CZ], 0.16, MS, ML))
  it.push(...viga([CX0 - 0.12, 0, CZ - 0.2], [CX0, CY + 1.25, CZ], 0.17, MS, ML, 1), ...viga([CX1 + 0.12, 0, CZ - 0.2], [CX1, CY + 0.02, CZ], 0.17, MS, ML, -1))
  const zapatas = [CX0 - 0.12, CX1 + 0.12].flatMap(x => caja([x - 0.26, x + 0.26], [0, 0.1], [CZ - 0.45, CZ + 0.05], [MS, MS, ML]))
  const nudo = ([x, y]: P) => `M${f1(x - 6)} ${f1(y - 4)}l12 7M${f1(x - 6)} ${f1(y + 1)}l12 5`
  return pinta([...zapatas, ...it]) + raya([pr(CX0, CY - 0.1, CZ), pr(CX1, CY - 0.1, CZ)].map(nudo).join(''), '#c9b083', 1.4, 0.7)
})()
const LAMPARA = (() => {
  const [x, y] = LUZ
  const base = pr(3.6, 0, FAROL_Z)[1]
  return (
    raya(`M${f1(x)} ${f1(y + 14)}L${f1(x - 15)} ${f1(base)}M${f1(x)} ${f1(y + 14)}L${f1(x + 15)} ${f1(base)}M${f1(x)} ${f1(y + 14)}V${f1(base + 3)}`, '#1b2b2d', 3) +
    `<g transform="translate(${f1(x)} ${f1(y)})"><path d="M-11 13H11L9 18H-9zM-9-15H9L4-21H-4zM-2-26h4v6h-4z" fill="#24383a"/><path d="M-9-15H9L11 13H-11z" fill="#ffeab8"/><path d="M-4-9Q0-15 4-9L5 9H-5z" fill="#fffbe9"/><path d="M-9.500-15h2L-9 13h-2zM7.500-15h2L11 13H9z" fill="#24383a"/></g>`
  )
})()
const estaca = (X: number, z: number, alto: number, vidrio: string, brillo: string) => {
  const [x, y] = pr(X, alto, z)
  return (
    pinta([...caja([X - 0.24, X + 0.24], [0, 0.12], [z - 0.2, z + 0.3], [MS, MS, ML]), ...viga([X, 0, z], [X, alto, z], 0.13, MS, ML)]) +
    `<g transform="translate(${f1(x)} ${f1(y)})"><path d="M-8 0H8V3H-8zM-7-20H7L4-26H-4zM-6.500-20h13V0h-13z" fill="#1d3034"/><path d="M-4.500-17.500h9v15h-9z" fill="${vidrio}"/><path d="M-3-16h2.400v12H-3z" fill="${brillo}"/></g>`
  )
}
const [ROJA_X, ROJA_Z] = [7.05, 19.4]
const LUZ_VERDE = (() => { const [x, y] = pr(CX0, CY + 1.25, CZ); return `<g transform="translate(${f1(x)} ${f1(y)})"><path d="M-8 0H8V3H-8zM-7-20H7L4-26H-4zM-6.500-20h13V0h-13z" fill="#1d3034"/><path d="M-4.500-17.500h9v15h-9z" fill="#23694c"/><path d="M-3-16h2.400v12H-3z" fill="#7fd0a4"/></g>` })()
const ATADA: P = pr(EJE + 0.1, regala(0) - 0.1, roda(1) - 0.6)
const BOT: P = pr(ROJA_X + 0.12, 3.5, ROJA_Z)
const [CABO_A, CABO_B, BOTELLA] = (() => {
  const [[ax, ay], [x, y], [ex, ey]] = [ATADA, BOT, pr(ROJA_X, 1.75, ROJA_Z)]
  const cabo = (d: string) => apretar(raya(d, '#b8a884', 1.4, 0.85))
  return [
    cabo(`M${f1(ax)} ${f1(ay)}Q${f1(mezcla(ax, x, 0.7))} ${f1(mezcla(ay, y, 0.6))} ${f1(x)} ${f1(y)}`),
    cabo(`M${f1(x)} ${f1(y + 4)}Q${f1(x + 1)} ${f1(ey - 34)} ${f1(ex)} ${f1(ey - 25)}`),
    apretar(`<g transform="translate(${f1(x)} ${f1(y)}) rotate(4)"><path d="M-2.400 0h4.800v10C3 15 7 17 7 24V46Q7 48 5 48H-5Q-7 48-7 46V24C-7 17-3 15-2.400 10z" fill="#1f5a45"/><path d="M-4.600 23V44h2V20Q-4.200 21-4.600 23z" fill="#a4e0bd" fill-opacity=".7"/><path d="M-7 28H7V39H-7z" fill="#d8c69a"/><path d="M-3-1h6v9h-6z" fill="#d9a84e"/></g>`),
  ] as const
})()
const BALDE = apretar(`<path d="M-7-13H7L5.500 0H-5.500z" fill="#8c7850"/><path d="M-7-13H-2L-2.500 0H-5.500z" fill="#4c4a3c"/><path d="M-7.500-14.500H7.500V-12H-7.500z" fill="#c23f2c"/><path d="M-5-12.500h3v7q-1.500 2.500-3 0z" fill="#c23f2c"/><path d="M-6.500-14Q0-24 6.500-14" fill="none" stroke="#6d6a58" stroke-width="1.200"/>`)
const BROCHA = apretar(`<path d="M-1.600 0h3.200v-20h-3.200z" fill="#d9ac6c"/><path d="M-4-20h8v-5h-8z" fill="#9a9480"/><path d="M-4-25h8L3-34Q0-37-3-34z" fill="#c23f2c"/>`)

// Acopio: cinco atados de tablones; se gastan de arriba abajo y de izquierda a derecha.
const PILA = { x0: -8.95, x1: -7.1, z0: 11.1, z1: 13.7, h: 0.325, sep: 0.07 }
const FILAS = 3
const COLS = 7
const CANTOS = ['#94805b', '#816f50', '#a8915f', '#72644a', '#8b7853']
const MATIZ = Array.from({ length: 5 * FILAS * COLS }, () => CANTOS[Math.floor(rnd() * CANTOS.length)]!)
const VETA = Array.from({ length: 5 * FILAS * COLS }, () => rnd())
const TRAVESANOS = [13.4, 12.3, 11.35]
const VIEJA: [string, string, string] = ['#33372f', '#5e5138', '#4a4635']
const POR_ATADO = FILAS * COLS
const PALETA = (() => {
  const { x0, x1, z0, z1 } = PILA
  const suelo = cara([x0 - 1.2, 1, z0 - 0.12], [x1 + 0.12, 1, z0 - 0.12], [x1 + 0.12, 1, z1 + 0.1], [x0 - 1.2, 1, z1])
  return apretar(traza(suelo, '#030c10', 0.5) + pinta(TRAVESANOS.flatMap(z => caja([x0 - 0.12, x1 + 0.12], [1, 1.14], [z, z + 0.18], VIEJA))))
})()
const TESTA_X = [PILA.x0, PILA.x1].reduce((q, x) => q + pr(x, 0, PILA.z0)[0], 0)
const baseDe = (a: number) => 1.14 + a * (PILA.h + PILA.sep)
// Las testas no quedan parejas: unas sobresalen y todas muestran sus anillos o una rajadura.
function testas(a: number, n: number) {
  const { x0, x1, z0, h } = PILA
  const paso = (x1 - x0) / COLS
  const w = (paso * 1000) / z0
  const S: Item[] = []
  let [vetas, amarras] = ['', '']
  for (let f = 0; f < FILAS; f++) {
    const quedan = Math.min(COLS, n - f * COLS)
    if (quedan <= 0) break
    const y = pr(0, baseDe(a) + ((f + 1) * h) / FILAS, z0)[1]
    const alto = pr(0, baseDe(a) + (f * h) / FILAS, z0)[1] - y
    for (let c = COLS - quedan; c < COLS; c++) {
      const i = a * POR_ATADO + f * COLS + c
      const x = pr(x0 + c * paso, 0, z0)[0]
      const v = VETA[i]!
      const s = v > 0.62 ? 1 + (v - 0.62) * 3 : 0
      S.push([`M${f1(x + 0.7 - s)} ${f1(y + 0.6)}h${f1(w - 1.4)}v${f1(alto - 1.2 + s * 0.5)}h${f1(1.4 - w)}z`, MATIZ[i]!])
      const [cx, d] = [x - s + w * (0.25 + 0.5 * ((v * 7) % 1)), (v * 10) % 1 < 0.5 ? 1 : -1]
      vetas += v < 0.78 ? (v < 0.4 ? [3, 6] : [5]).map(r => `M${f1(cx - r)} ${f1(d > 0 ? y + alto - 1.2 : y + 1.2)}q${r} ${f1(-d * r * 1.15)} ${2 * r} 0`).join('') : `M${f1(cx - 5)} ${f1(y + alto * 0.35)}l5 ${f1(alto * 0.2)} 4-1`
    }
  }
  if (n === POR_ATADO) for (const x of [x0 + paso * 1.5, x1 - paso * 1.5]) amarras += `M${f1(pr(x, 0, z0)[0])} ${f1(pr(0, baseDe(a) + h, z0)[1] - 1)}V${f1(pr(0, baseDe(a), z0)[1] + 1)}`
  return pinta(S, true) + raya(vetas, '#40382a', 0.9, 0.6) + (amarras && raya(amarras, '#cbb98c', 2.2, 0.8) + raya(amarras, '#6b5c3c', 0.8, 0.6))
}
function atado(a: number, n: number) {
  const { x0, x1, z0, z1, h, sep } = PILA
  const paso = (x1 - x0) / COLS
  const base = baseDe(a)
  // De los travesaños del fondo solo asoma el costado: el frente lo tapa el atado de abajo.
  const it: Item[] = a ? [[cara([x1, base - sep, z0], [x1, base, z0], [x1, base, z1], [x1, base - sep, z1]), '#1f2620'], ...TRAVESANOS.flatMap((z, i) => caja([x0, x1], [base - sep, base], [z, z + 0.14], ['#2c302a', '#6b5a3c', '#4a4635'], '').filter((_, k, q) => i === TRAVESANOS.length - 1 || k < q.length - 1))] : []
  let [juntas, sombras, hebras] = ['', '', '']
  for (let f = 0; f < FILAS; f++) {
    const quedan = Math.min(COLS, n - f * COLS)
    if (quedan <= 0) break
    const [ya, yb] = [base + (f * h) / FILAS, base + ((f + 1) * h) / FILAS]
    it.push(...caja([x1 - quedan * paso, x1], [ya, yb], [z0, z1], ['#3b382c', 'url(#pilaL)', '#77694c'], ''))
    juntas += hilo([x1, yb, z0], [x1, yb, z1])
    if (f % 2) sombras += cara([x1, ya, z0], [x1, yb, z0], [x1, yb, z1], [x1, ya, z1])
    for (const [p, q] of [[0.12, 0.3], [0.45, 0.72]] as P[]) { const [o, Y] = [((a * 3 + f) % 3) * 0.08, mezcla(ya, yb, 0.35 + 0.3 * ((a + f) % 2))]; hebras += hilo([x1, Y, mezcla(z0, z1, p + o)], [x1, Y, mezcla(z0, z1, q + o)]) }
    if (n - (f + 1) * COLS < COLS && yb < OJO)
      for (let c = Math.max(1, COLS - quedan + 1); c < COLS; c++) {
        const x = x0 + c * paso
        it.push([cara([x - 0.007, yb, z0], [x + 0.007, yb, z0], [x + 0.007, yb, z1], [x - 0.007, yb, z1]), '#3b382c'])
      }
  }
  const lleno = `<use href="#zt${a % 2}"${a > 1 ? ` transform="matrix(${a < 4 ? '-1 0 0 1 ' + f1(TESTA_X) : '1 0 0 1 0'} ${f1(((baseDe(a % 2) - base) * 1000) / z0)})"` : ''}/>`
  return pinta(it) + (sombras && traza(sombras, '#1c1a14', 0.2)) + raya(juntas, '#241d14', 1.3, 0.8) + raya(hebras, '#4a3420', 1, 0.45) + (n === POR_ATADO ? lleno : testas(a, n))
}
const POSTE_FAROL: P = [pr(-9.25, 0, 12.6)[0], pr(0, 4.55, 12.6)[1]]
const FAROL: P = [POSTE_FAROL[0] + 30, POSTE_FAROL[1] + 12]
const [FAROL_D, FAROL_L] = (() => {
  const [x, y] = POSTE_FAROL
  const pie = pr(0, 1, 12.6)[1]
  const [fx, fy] = FAROL
  return [
    traza(`M${f1(x - 4)} ${f1(y - 6)}h8V${f1(pie)}h-8z`, '#10272d') + traza(`M${f1(x + 1.500)} ${f1(y - 6)}h2.500V${f1(pie)}h-2.500z`, '#6f5e3d', 0.8) +
      raya(`M${f1(x)} ${f1(y + 3)}H${f1(fx + 4)}M${f1(x)} ${f1(y + 26)}L${f1(x + 22)} ${f1(y + 4)}`, '#1a363c', 4),
    apretar(`<g transform="translate(${f1(fx)} ${f1(fy)})"><path d="M-.800-8h1.600v10h-1.600z" fill="#5a7472"/><path d="M-9 10Q-8 1 0 1T9 10z" fill="#21393d"/><path d="M-7.500 10H7.500L6 31H-6z" fill="#8f9c8a"/><path d="M-7.500 10h2.500l1 21H-6zM7.500 10H5L4 31H6zM-9 31H9v4H-9zM-9 9H9v2.500H-9z" fill="#21393d"/></g>`),
  ] as const
})()
const GATO_P: P = pr(-10.3, 4, 15.2)
const [GATO, GATO_COLA] = [`<path d="M-9 0C-12-7-8-14-2-16C-1-20-1-23 0-27L3.500-23.500H7.500L11-27C12-22 12-18 9-15.500C10-10 9-5 9 0z" fill="#04090c"/><path d="M11-27C12-22 12-18 9-15.500C10-10 9-5 9 0H7C7.500-6 8-11 7-15.500C10-18 10.500-22 11-27z" fill="#b98d4e"/><path d="M3-20.500h1.800v1.600H3zM7-20.500h1.800v1.600H7z" fill="#ffd97a"/>`, `<path d="M-8-1C-15 0-17 5-15 11C-14 14-11 14-11.500 11C-13 6-11 3-7 2z" fill="#04090c"/>`].map(h => apretar(h)) as [string, string]
const GATO_ANDA = apretar('<path d="M-15-15C-20-17-24-22-23-29C-22.500-31.500-20-31.500-20-29C-20.500-24-17-20-11-18z" fill="#04090c"/><path d="M-16-14C-15-18-10-18.500-4-17.500C2-16.500 7-18 10-20C9.500-22 9.800-24.500 10.500-27.500L13.500-24.500H17L20-27.500C21.800-22.500 21-18.500 18-16.500C17-13.500 14-11.500 12-10C6-7-6-7-12-8.500C-16-9.500-17-11-16-14z" fill="#04090c"/><path d="M20-27.500C21.800-22.500 21-18.500 18-16.500C17-13.500 14-11.500 12-10C8-8.200 2-7.400-4-7.600C4-8.600 10-10 13-13.500C15.500-15.500 19-18 20-27.500z" fill="#b98d4e"/><path d="M13.500-21.800h1.700v1.600h-1.700zM17.300-21.800h1.700v1.600h-1.700z" fill="#ffd97a"/>')
const GATO_PATAS = ['M8-10L14 0H11.500L5-9zM11-11L8 0H5.800L7-10zM-13-10L-18 0H-15.500L-8-9zM-10-9L-6 0H-8.300L-13-9z', 'M8-10L10.800 0H8.500L5-9zM11-11L12.600 0H10.400L7-10zM-14-10L-11.500 0H-13.800L-15-11zM-10-9L-12.600 0H-15L-13-9z'].map(d => traza(d, '#04090c'))

// Grúa de madera sobre el muro, con su carga y las banderas de señales.
const [GX, GY, HX, HY] = [258, 146, 366, 176]
const [PX, PY] = [112, 142]
const GRUA = (() => {
  // Cada viga lleva su cara en sombra, la que mira al poniente y un filo.
  const palo2 = (a: P, b: P, w: number, w2 = w): Item[] => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), [nx, ny] = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]
    const [sx, sy] = nx < 0 ? [-nx, -ny] : [nx, ny]
    const c = (i: number, j: number) => poli([[a[0] + sx * w * i, a[1] + sy * w * i], [b[0] + sx * w2 * i, b[1] + sy * w2 * i], [b[0] + sx * w2 * j, b[1] + sy * w2 * j], [a[0] + sx * w * j, a[1] + sy * w * j]])
    return [[c(-1, 1), '#0a2028'], [c(0.2, 1), '#1e444d'], [c(0.82, 1), '#6b9a99', 0.55]]
  }
  const zuncho = (x: number, y: number, w: number) => `M${x - w} ${y}h${2 * w}v7h-${2 * w}z`
  const it = [
    ...palo2([GX - 6, 226], [GX - 74, 480], 6), ...palo2([GX + 2, 262], [GX + 70, 249], 4),
    ...palo2([GX + 4, 396], [HX, HY + 2], 8, 5.5), ...palo2([GX, GY], [GX, 480], 9.5),
  ]
  const fibras = 'M254 184v42M261 206v30M256 276v52M250 300v30M262 350v20M286 318l12-24M318 262l14-27M306 268l8-16'
  return (
    raya(`M${GX + 8} 158L${HX} ${HY - 8}M${GX + 8} 168L${HX} ${HY - 3}`, '#4f7f84', 1.5) +
    raya(`M${GX} 173L${GX - 45} 166`, '#1e444d', 4) + raya(`M${GX} 171.500L${GX - 45} 164.500`, '#6b9a99', 1.1, 0.8) +
    pinta(it) + raya(fibras, '#04121a', 1, 0.7) +
    traza(`M${GX - 12} ${GY - 5}h24l-3 6h-18z` + zuncho(GX, 157, 11.5) + zuncho(GX, 257, 11.5) + zuncho(GX, 336, 11.5) + `M${HX - 13} ${HY + 2}L${HX + 2} ${HY + 12}L${HX - 2} ${HY + 19}L${HX - 18} ${HY + 9}zM300 283l14 8-3 6-14-8z`, '#06141b') +
    raya(`M${GX - 7} 161h0M${GX + 7} 161h0M${GX - 7} 261h0M${GX + 7} 261h0M${GX - 7} 340h0M${GX + 7} 340h0`, '#7fa9a6', 2.2, 0.8, ' stroke-linecap="round"') +
    raya(`M${HX - 7} ${HY + 6}L${GX + 17} 340`, '#5f8f90', 1.3, 0.9) +
    `<circle cx="${GX + 14}" cy="338" r="15" fill="#0a2028"/><circle cx="${GX + 14}" cy="338" r="11" fill="none" stroke="#4f7f84" stroke-width="2"/>${raya(`M${GX + 3} 338h22M${GX + 14} 327v22M${GX + 6} 330l16 16M${GX + 22} 330l-16 16`, '#4f7f84', 1.4)}` +
    `<circle cx="${HX}" cy="${HY}" r="9.500" fill="#06141b"/><circle cx="${HX}" cy="${HY}" r="6.500" fill="none" stroke="#5f8f90" stroke-width="1.600"/><circle cx="${HX}" cy="${HY}" r="2" fill="#8fb9b4"/>`
  )
})()
const [CABLE, GANCHO, ESTROBOS, TABLONES] = (() => {
  const [x, y] = [HX + 8, HY + 112]
  const t = (a: number, b: number, w: number, c: string, l: string) => traza(`M${x + a} ${y + b}h${w}v8.400h-${w}z`, c) + traza(`M${x + a} ${y + b}h${w}l7 3.500v1.200l-7-3H${x + a}z`, l) + traza(`M${x + a + w} ${y + b + 1.5}l7 3.500v6.900l-7-3.500z`, '#33372f')
  return [
    raya(`M${x} ${HY}V${y - 60}`, '#7f9a94', 1.6),
    `<path d="M${x - 7} ${y - 65}h14l2 5-3 11h-12l-3-11z" fill="#14292f"/><path d="M${x - 5} ${y - 62}h4l1 11h-3.500z" fill="#5f8f90"/><path d="M${x} ${y - 49}v5q6.500 1 5.500 7.500t-8 3.500" fill="none" stroke="#8fa9a3" stroke-width="2.800" stroke-linecap="round"/>`,
    raya(`M${x} ${y - 40}L${x - 36} ${y - 1}M${x} ${y - 40}L${x + 36} ${y - 1}`, '#b3a888', 2),
    t(-58, 0, 114, '#6a6048', '#a08d63') + t(-52, 9, 107, '#544d3c', '#7f7250') + t(-60, 18, 115, '#756849', '#a08d63') + raya(`M${x - 50} ${y + 5}h22M${x - 12} ${y + 4}h34M${x - 30} ${y + 14}h28M${x + 14} ${y + 15}h22M${x - 46} ${y + 23}h30M${x} ${y + 24}h26`, '#3b3527', 1, 0.7) + raya(`M${x - 36} ${y - 1}V${y + 27}M${x + 36} ${y - 1}V${y + 27}`, '#c9bb93', 2.2),
  ].map(h => apretar(h)) as [string, string, string, string]
})()
// Tres banderas asoman sobre el muro; las otras tres esperan detrás y aparecen al izar.
const SUBE = 84
const DRIZA = raya(`M${GX - 43} 166V430`, '#5f7f7f', 1.1, 0.8)
const BANDERAS = apretar(`<g transform="translate(${GX - 43} 286)scale(-1 1)"><path d="M0 0C-8-3-15 4-28 0V19C-15 23-8 16 0 19z" fill="#b8402f"/><path d="M0 6.500C-8 3.500-15 10.500-28 6.500V12.500C-15 16.500-8 9.500 0 12.500z" fill="#e2d2a6"/><path d="M0 24C-8 21-15 28-28 24V43C-15 47-8 40 0 43z" fill="#d9a84e"/><path d="M-9 22.600C-15 24-20 26-28 24V33.500C-20 35.500-15 33-9 32z" fill="#1d5a6b"/><path d="M0 48C-8 45-15 52-28 48V67C-15 71-8 64 0 67z" fill="#1d5a6b"/><path d="M-8 52.500C-12 53-15 55-21 54.500V62C-15 62.500-12 60.500-8 60z" fill="#e2d2a6"/><path d="M0 72C-8 69-15 76-28 72V91C-15 95-8 88 0 91z" fill="#e2d2a6"/><path d="M-10 70.600C-15 71.500-15 74-19 74V93C-15 93-13 91-10 90.500z" fill="#b8402f"/><path d="M0 96C-8 93-15 100-28 96V115C-15 119-8 112 0 115z" fill="#d9a84e"/><path d="M0 96C-8 93-10 95-14 96.800V116C-10 114.500-6 113 0 115z" fill="#b8402f"/><path d="M0 120C-8 117-15 124-28 120V139C-15 143-8 136 0 139z" fill="#1d5a6b"/><path d="M0 126.500C-8 123.500-15 130.500-28 126.500V132.500C-15 136.500-8 129.500 0 132.500z" fill="#e2d2a6"/></g>`)

// El viento va a la derecha para que Chile muestre el anverso, con el cantón a la izquierda.
const CHILE = (() => {
  const [L, A] = [45, 30]
  const onda = (x: number) => 2.7 * Math.sin((x / L) * 6.1) * (0.3 + 0.7 * (x / L)) + 1.6 * (x / L)
  const p = (x: number, y: number): P => [x, y + onda(x)]
  const tela = (x0: number, x1: number, y0: number, y1: number) => {
    const xs = Array.from({ length: 11 }, (_, i) => mezcla(x0, x1, i / 10))
    return poli([...xs.map(x => p(x, y0)), ...xs.reverse().map(x => p(x, y1))])
  }
  const estrella = poli(Array.from({ length: 10 }, (_, i): P => {
    const r = i % 2 ? 1.6 : 4.2
    return p(7.5 + r * Math.sin((i * Math.PI) / 5), 7.5 - r * Math.cos((i * Math.PI) / 5))
  }))
  return apretar(
    `<g transform="translate(${PX + 2} ${PY + 6})scale(1.25)">` +
    traza(tela(15, L, 0, A / 2), '#e2d2a6') + traza(tela(0, L, A / 2, A), '#b8402f') + traza(tela(0, 15, 0, A / 2), '#23568c') + traza(estrella, '#f0e3bd') +
    `<linearGradient id="pliegue">${[[0, 0.3], [0.2, 0], [0.42, 0.04], [0.62, 0.3], [0.8, 0], [1, 0.12]].map(([d, o]) => `<stop offset="${d}" stop-color="#04121a" stop-opacity="${o}"/>`).join('')}</linearGradient>` +
    traza(tela(0, L, 0, A), 'url(#pliegue)') + '</g>',
  )
})()
const ASTA = raya(`M${PX} ${PY}V430`, '#1e444d', 4.5) + raya(`M${PX + 1.4} ${PY}V430`, '#6b9a99', 1.2, 0.8) + `<circle cx="${PX}" cy="${PY - 2}" r="3.600" fill="#8fb9b4"/>`

const ESTRELLAS = [[34, 1.5, 0.5], [13, 2.3, 0.75], [4, 3.2, 0.95]].map(([k, w, o]) => raya(Array.from({ length: k! }, () => `M${Math.round(ent(0, 1600))} ${Math.round(Math.abs(ent(0, 20) * ent(0, 20)))}h0`).join(''), '#d5ebe6', w!, o, ' stroke-linecap="round"')).join('')
// Al fondo cierran la bahía un cabo con su faro y las luces de un pueblo.
const COSTA_D = apretar(
  traza(`M700 691V676${COSTA}V691z`, 'url(#cabo)') + traza('M914 652l1-10h3l1 10zM914.500 641h4v-3h-4z', '#0e2f39') +
    `<circle cx="916.500" cy="640" r="13" fill="url(#halo)" fill-opacity=".8"/><circle cx="916.500" cy="639.500" r="1.500" fill="#fff0c4"/>` +
    polvo('M953 684h0M961 686h0M972 683h0M976 687h0M988 685h0M997 687h0M1003 684h0M1021 687h0M1034 686h0', '#ffc978', 1.8, 0.8),
)
const ESTELAS = apretar(polvo('M951 694h4M970 694h4M971 698h3M986 695h4M1001 694h4M1002 698h3M1019 695h4', '#ffc978', 1.2, 0.45) + polvo('M913 694h7M914 697.500h6M914.500 701h4M915 705h4', '#ffe3a6', 1.3, 0.5))
// Donde cada pie entra al agua: un anillo claro y su sombra.
const APOYOS = (() => {
  const pies: [P, number][] = [[pr(CX0 - 0.12, 0, CZ - 0.4), 24], [pr(CX1 + 0.12, 0, CZ - 0.4), 24], [pr(3.6, 0, FAROL_Z), 26], [pr(ROJA_X, 0, ROJA_Z - 0.2), 24], [pr(EJE - 2.15, 0, 17.5), 19], [pr(EJE + 2.15, 0, 17.5), 22]]
  const d = (h: number, k: number) => pies.map(([[x, y], w], i) => huso(x + (i % 2 ? 5 : -4), y + h, w * k, 1.5)).join('')
  return apretar(traza(d(1, 0.95), '#03101a', 0.6) + traza(d(3.4, 1.15), '#d8c394', 0.4))
})()
const ESPEJOS = volteo(alAgua(ORILLA_D), '<use href="#md"/>') + volteo(alAgua(ORILLA_I), '<use href="#mu"/>')

const enLuz = (r: number) => `href="#farol" r="${r}"`
const DEFS_FIJOS =
  `<radialGradient id="farol" ${USO} cx="${f1(LUZ[0])}" cy="${f1(LUZ[1])}" r="560"/>` +
  lin('cielo', `${USO} x2="0" y2="700"`, [[0, '#05141b'], [0.35, '#0b2833'], [0.7, '#174450'], [1, '#2a636a']]) +
  '<filter id="bn" filterUnits="userSpaceOnUse" x="-20" y="-20" width="1640" height="720" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="3.2"/></filter><filter id="ba" filterUnits="userSpaceOnUse" x="690" y="680" width="940" height="340" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.6 4"/></filter>' +
  lin('nubeM', `${USO} x2="0" y2="650"`, [[0, '#0a1f28', 0.85], [0.5, '#12333e', 0.85], [1, '#2a626a', 0.5]]) +
  lin('nubeC', `${USO} x2="0" y2="650"`, [[0, '#3f7a80', 0.16], [0.45, '#6fadad', 0.27], [0.8, '#a9d6cd', 0.4], [1, '#a9d6cd', 0.2]]) +
  lin('agua', `${USO} y1="690" x2="0" y2="1000"`, [[0, '#5b9d9e'], [0.05, '#34727a'], [0.16, '#1d4c56'], [0.42, '#12343f'], [1, '#071b24']]) +
  lin('velo', `${USO} y1="800" x2="0" y2="1000"`, [[0, '#071b24', 0], [0.5, '#071b24', 0.3], [1, '#061820', 0.86]]) +
  lin('cabo', VERT, [[0, '#17444f'], [1, '#2d6a71']]) +
  radial('columna', [[0, '#ffd48a', 0.5], [0.45, '#e8a95a', 0.2], [1, '#e8a95a', 0]]) +
  radial('cara', [[0, '#ffd9a0', 0.24], [0.4, '#a9b79a', 0.17], [1, '#6fa3a6', 0.14]], enLuz(900)) +
  radial('charco', [[0, '#ffd08a', 0.6], [0.35, '#9fb79c', 0.4], [1, '#5fa3a2', 0.3]], enLuz(900)) +
  radial('piedra', [[0, '#24545d'], [0.25, '#173f4a'], [0.6, '#0f2c37'], [1, '#081a22']], `${USO} cx="1020" cy="690" r="1060"`) +
  radial('banco', [[0, '#2a5c64'], [0.3, '#19434d'], [0.65, '#102f39'], [1, '#081b23']], `${USO} cx="1020" cy="690" r="1060"`) +
  radial('calM', [[0, '#f0b765', 0.6], [0.25, '#e0a458', 0.34], [0.55, '#c98c4c', 0.13], [1, '#b57a44', 0]], enLuz(900)) +

  radial('cantoI', [[0, '#ffd48a', 0.5], [0.35, '#e8b06a', 0.32], [0.75, '#7fb0b0', 0.2], [1, '#7fb0b0', 0.12]], enLuz(1000)) +
  radial('mL', [[0, '#ffe2a2'], [0.18, '#efbf78'], [0.42, '#b98a55'], [1, '#33525a']], enLuz(560)) +
  radial('mL2', [[0, '#a07a4c'], [0.45, '#7c6646'], [1, '#2c4a50']], enLuz(480)) + radial('mS2', [[0, '#4d3c29'], [0.6, '#26373a'], [1, '#132d36']], enLuz(480)) +
  radial('mS', [[0, '#94683a'], [0.2, '#6a4a2e'], [0.45, '#3f3829'], [0.8, '#172f36']], enLuz(560)) +

  radial('rodaG', [[0, '#e9b872'], [0.3, '#b98a55'], [0.6, '#6d5f45'], [1, '#2f484c']], enLuz(520)) +
  radial('imada', [[0, '#f3c684'], [0.3, '#9c7848'], [0.7, '#3d493f'], [1, '#22464e']], enLuz(420)) +
  radial('sombraC', [[0.1, '#051820', 0], [0.5, '#051820', 0.42], [1, '#051820', 0.86]], enLuz(520)) +
  radial('luzC', [[0, '#ffd98a', 0.6], [0.2, '#ffcf7c', 0.3], [0.5, '#ffc470', 0.07], [1, '#ffc470', 0]], enLuz(380)) +
  lin('popa', `${USO} x1="1080" y1="0" x2="1165" y2="0"`, [[0, '#051820', 0.62], [0.45, '#051820', 0.42], [1, '#051820', 0]]) +
  lin('imadaL', `${USO} x1="1085" y1="0" x2="1300" y2="0"`, [[0, '#4d4632'], [0.3, '#a07c4a'], [0.6, '#ffdf9c'], [1, '#e9b872']]) +
  radial('dentro', [[0, '#8a6238'], [0.35, '#45382a'], [1, '#13262b']], enLuz(420)) +
  radial('lona', [[0, '#ffe9b8'], [0.42, '#e3c78f'], [1, '#3c5f68']], enLuz(720)) +
  lin('lonaH', 'x2="1" y2="0"', [[0, '#0a222b', 0.62], [0.12, '#0a222b', 0.42], [0.3, '#0a222b', 0.14], [0.48, '#0a222b', 0.02], [0.66, '#0a222b', 0.07], [0.86, '#0a222b', 0.3], [1, '#0a222b', 0.5]]) +
  radial('oro', [[0, '#ffe09a'], [0.5, '#e2ad58'], [0.8, '#a37a40'], [1, '#5c5d42']], enLuz(520)) +
  lin('oroV', 'x2="1" y2="1"', [[0, '#8f6c38'], [0.45, '#e0ab56'], [1, '#ffdc92']]) +
  lin('pilaL', `${USO} x1="384" y1="0" x2="505" y2="0"`, [[0, '#e0ac64'], [0.5, '#a37c4a'], [1, '#54472f']]) +

  radial('halo', [[0, '#ffe7ad', 0.75], [0.12, '#ffd98c', 0.42], [0.35, '#ffc56c', 0.15], [0.7, '#ffb95a', 0.03], [1, '#ffb95a', 0]]) +
  lin('pie', `${USO} y1="800" x2="0" y2="1000"`, [[0, '#030c11', 0], [1, '#030c11', 0.7]]) +
  lin('chapa', VERT, [[0, '#143640'], [1, '#0a212a']])

const FIJO_CIELO = apretar(
  `<rect x="-20" y="-20" width="1640" height="1040" fill="url(#cielo)"/>${ESTRELLAS}<g filter="url(#bn)">${traza(NUBES.masa, 'url(#nubeM)')}${traza(NUBES.medio, '#2b5d66', 0.6)}${traza(NUBES.claro, 'url(#nubeC)')}</g>` +
    GRUA,
)
const MAR_D = `<path d="M822 690H1620V1020H740z" fill="url(#agua)"/>`
const [FIJO_MURO_I, FIJO_MURO_D, FIJO_MUELLE] = [piedra(MURO_I_D, MURO_I, largos(-1, 9.5, 1, 4, 1.5, 5)), `<g id="md">${piedra(MURO_D_D, MURO_D, largos(1, ORILLA_D, 0, 5, 1.4, 12))}</g>`, `<g id="mu">${MUELLE_D}</g>`].map(h => apretar(h, 0)) as [string, string, string]
const RIZOS_D = apretar(RIZOS[0])
const ORO_D = [RIZOS[1], RIZOS[2], `<g transform="translate(${f1(-LUZ[0] * 0.9)} 0)scale(1.9 1)">${RIZOS[1]}</g>`].map(h => apretar(h)) as [string, string, string]
const FIJO_PIE = `<g id="grada">${apretar(IMADAS + PICADEROS, 0)}</g>`
const LUCES_D = `<g id="andamio">${apretar(ANDAMIO + LAMPARA + ANDAMIO_F + LUZ_VERDE)}</g>`
const ESTACA_D = `<g id="estaca">${apretar(estaca(ROJA_X, ROJA_Z, 1.75, '#a5302c', '#ff9a86'))}</g>`
const FAROL_S = apretar(FAROL_D)
const { r: rnd3 } = azar(40127)
const MOTAS = [0, 1].map(() => apretar(`<g transform="translate(${f1(LUZ[0])} ${f1(LUZ[1] - 50)})">${raya(Array.from({ length: 7 }, () => `M${f1((rnd3() - 0.5) * 190)} ${f1((rnd3() - 0.6) * 120)}h0`).join(''), '#ffe2a0', 3, 0.8, ' stroke-linecap="round"')}</g>`))

const espejo = (...v: V3[]) => poli(v.map(([x, y, z]) => pr(x, -y, z)))
const REFLEJO_FIJO = (() => {
  const frentes: string[] = []
  let cantos = ''
  for (const z of FILAS_P) {
    frentes.push(espejo([EJE - 0.95, 0, z], [EJE + 0.95, 0, z], [EJE + 0.95, 0.4, z], [EJE - 0.95, 0.4, z]))
    cantos += espejo([EJE - 0.95, 0, z], [EJE - 0.95, 0.4, z], [EJE - 0.95, 0.4, z + 0.7], [EJE - 0.95, 0, z + 0.7])
  }
  for (const x of [-2.35, 1.95]) cantos += espejo([EJE + x, 0, 17.5], [EJE + x, 0.34, 17.5], [EJE + x, 0.34, MAR], [EJE + x, 0, MAR])
  return apretar(traza(frentes.join(''), MS) + traza(cantos, ML)) + volteo([0, 790], '<use href="#andamio"/>') + volteo([0, 793], '<use href="#estaca"/>')
})()
// El casco se da vuelta sobre la línea que une la proa con el costado: así el espejo sale gratis.
const difuso = (html: string) => `<g filter="url(#ba)">${html}</g>`
const ESPEJOS_D = difuso(ESPEJOS + REFLEJO_FIJO)
const FLOR_CASCO = lineaAgua(pr(EJE, 0, 21), pr(EJE - 4, 0, 33))

// Cada pieza está puesta o no está: a medias se vería transparente en reposo.
const ya = (a: number, b: number, v: number) => +(v >= (a + b) / 2)
type Nave = { html: string }
// Las piezas fijas van una sola vez en <defs>: las copias de un fundido, el barco botado y su reflejo solo las citan.
const PIEZAS = new Map<string, string>()
const pieza = (id: string, html: string) => {
  PIEZAS.set(`z${id}`, `<g id="z${id}">${apretar(html)}</g>`)
  return `<use href="#z${id}"/>`
}
const forma = (id: string, d: string) => PIEZAS.set(`z${id}`, apretar(`<path id="z${id}" d="${d}"/>`))
TRACAS_E.forEach((d, i) => forma(`e${i}`, d))
TRACAS_B.forEach((d, i) => forma(`b${i}`, d))
const DENTRO_P = DENTRO.map((d, i) => pieza(`d${i}`, traza(d, 'url(#dentro)')))
const COSTADO = CUADERNAS_D.map((h, i) => pieza(`c${i}`, apretar(h, i < 4 ? 1 : 0)))
const VAGRAS_P = VAGRAS.map((d, i) => pieza(`v${i}`, raya(d, ML, 3)))
const ZONA = (f: string, o = '') => `<path d="M1060 320H1440V800H1060z" fill="${f}"${o}/>`
const { r: rnd5 } = azar(90533)
// Tablas a medio curar: hebra a lo largo, clavijas sobre cada cuaderna y el canto de abajo de cada traca con luz.
const [HEBRA, CLAVIJAS] = (() => {
  let [h, k] = ['', '']
  for (let i = 0; i < NTRACAS; i++) {
    const v = (u: number) => mezcla(CORTES[i]!, CORTES[i + 1]!, u)
    for (let n = 0; n < 4; n++) { const [t, u, e] = [0.02 + rnd5() * 0.42, v(0.2 + rnd5() * 0.6), tBordeE[i]! * 0.96]; if (t < e) h += hilo(casco(t, u, -1), casco(Math.min(e, t + 0.035 + rnd5() * 0.05), u, -1)) }
    for (const t of [0.05, 0.11, 0.18, 0.26, 0.35, 0.44]) if (t < tBordeE[i]! * 0.97) { const [x, y] = p3(casco(t + 0.006, v(i % 2 ? 0.3 : 0.7), -1)); k += `M${Math.round(x)} ${Math.round(y)}h0` }
  }
  return [h, k]
})()
const PIEL_P = pieza('piel', raya(HEBRA, '#2a1c12', 1, 0.28) + polvo(CLAVIJAS, '#2a1c12', 2, 0.45) + `<g fill="none" stroke-width="1.300"><use href="#costura" y="1.700" stroke="#ffdca6" stroke-opacity=".2"/><path id="costura" d="${COSTURAS.join('') + COSTURAS_B.join('')}" stroke="#1c1612" stroke-opacity=".55"/>${raya(TOPES.join(''), '#1c1612', 1.3, 0.55)}</g>` + ZONA('url(#sombraC)') + ZONA('url(#luzC)'))
const [QUILLA_P, RODA_P, REGALA_P, CINTA_P, HOJA_P, VOLUTA_P, ESTAYES_P, BAUPRES_P] = [QUILLA_D, RODA_D, REGALA, CINTA, HOJA, VOLUTA, ESTAYES, BAUPRES].map((h, i) => pieza(`f${i}`, h)) as [string, string, string, string, string, string, string, string]
const JARCIA_P = JARCIA.map((h, i) => pieza(`j${i}`, h))
const PALO_P = [0, 1].map(i => pieza(`p${i}`, palo(i, 1)))
const VERGA_P = [0, 1].map(i => [0, 1].map(j => pieza(`g${i}${j}`, verga(i, j))))
const VELA_P = [0, 1].map(i => [0, 1].map(j => pieza(`l${i}${j}`, vela(i, j, 1))))
const PUNTALES_BP = pieza('ub', PUNTALES_B)
const PUNTAL_E = PUNTALES_E.map((h, i) => pieza(`u${i}`, h))
const PUNTALES_EP = PUNTAL_E.join('')
const piezasDe = (html: string) => [...new Set([...html.matchAll(/href="#(z\w+)"/g)].map(m => m[1]!))].map(id => PIEZAS.get(id)!).join('')

// `q` distingue los ids de cada copia; `bota` separa casco y palos porque se hunden distinto al flotar.
function barco(c: number, q: string, bota = false): Nave {
  const nC = suave(0.07, 0.3, c) * 0.35 + 0.65 * Math.min(1, Math.max(0, (c - 0.07) / 0.23))
  const nT = Math.min(1, Math.max(0, (c - 0.29) / 0.27)) * NTRACAS
  const pint = Math.min(1, Math.max(0, (c - 0.57) / 0.11)) * NTRACAS
  const visible = (i: number) => Math.min(1, Math.max(0, nT - i))
  let a = ''
  DENTRO_P.forEach((d, i) => { if (visible(i) > 0 && nT < NTRACAS && i > nT - 6) a += con(ya(0.02, 0.12, visible(i)), d) })
  a += QUILLA_P
  if (nT < NTRACAS - 0.9)
    for (let i = nT > 8.2 ? 7 : CUADERNAS.length - 1; i >= 0; i--) a += con(+(nC * 12 - ORDEN.indexOf(i) >= 0.5), COSTADO[i]!)
  const vagras = ya(0.24, 0.3, c)
  VAGRAS_P.forEach((d, i) => { if (visible([5, 8, 11][i]!) < 1) a += con(vagras, d) })

  const mastil = [suave(0.66, 0.77, c), suave(0.7, 0.81, c)]
  const jarcia = ya(0.77, 0.82, c)
  const izada = (n: number) => suave(0.81 + n * 0.032, 0.85 + n * 0.032, c)
  const palos = [1, 0].map(i => {
    let p = (mastil[i]! > 0.99 ? PALO_P[i]! : palo(i, mastil[i]!)) + con(jarcia, JARCIA_P[i]!)
    for (const j of [1, 0]) {
      const u = izada(i ? 3 + j : j)
      if (u > 0.05) p += u > 0.99 ? VELA_P[i]![j]! : vela(i, j, u)
      p += con(ya(0.765 + j * 0.02 + i * 0.008, 0.775 + j * 0.02 + i * 0.008, c), VERGA_P[i]![j]!)
    }
    return bota && p ? `<g class="bp${i}">${p}</g>` : p
  }).join('')

  let b = ''
  const color = (i: number) => tinte(TONOS[i]!, i < 6 ? (i % 2 ? '#c0402e' : '#b13727') : i === 6 ? '#efdcae' : i % 2 ? '#143540' : '#183d49', Math.min(1, Math.max(0, pint - i)))
  const n = Array.from({ length: NTRACAS }, (_, i) => i).filter(i => ya(0.02, 0.12, visible(i))).length
  for (let i = 0; i < n; i++) b += `<g fill="${color(i)}"><use href="#zb${i}"/><use href="#ze${i}"/></g>`
  const usos = (p: string) => Array.from({ length: n }, (_, i) => `<use href="#z${p}${i}"/>`).join('')
  const corte = n > 0 ? `<clipPath id="forrado${q}">${usos('e')}${usos('b')}</clipPath><clipPath id="babor${q}">${usos('b')}</clipPath>` : ''
  if (n > 0)
    b += `<g clip-path="url(#forrado${q})">${PIEL_P}</g>${con(ya(0.6, 0.66, c), CINTA_P)}${con(ya(0.65, 0.69, c), HOJA_P)}<g clip-path="url(#forrado${q})">${ZONA('url(#popa)')}</g><g clip-path="url(#babor${q})">${ZONA('#051820', ' fill-opacity=".5"')}</g>`
  b += RODA_P + con(ya(0.56, 0.575, c), REGALA_P)
  const proa = con(ya(0.65, 0.69, c), VOLUTA_P) + con(jarcia, ESTAYES_P)
  const casquete = (h: string) => (bota ? `<g class="bh">${h}</g>` : h)
  return { html: apretar(corte + `${casquete(a)}${palos}${casquete(con(ya(0.64, 0.68, c), BAUPRES_P) + b + proa)}`) }
}
const guarda = <T>(max: number, hacer: (clave: string) => T) => {
  const m = new Map<string, T>()
  return (clave: string) => {
    let v = m.get(clave)
    if (v === undefined) {
      if (m.size > max) m.clear()
      m.set(clave, (v = hacer(clave)))
    }
    return v
  }
}
const PIES_R = volteo(PIE_B, PUNTALES_BP) + PUNTAL_E.map((h, i) => volteo([0, pieDe(...E_PIES[i]!)[1]], h)).join('')
const naves = guarda(40, k => { const [c, q, b] = k.split('|') as [string, string, string]; return barco(+c, q, b === '1') })
const nave = (c: number, q = '', bota = false) => naves(`${c}|${q}|${+bota}`)
for (const a of [0, 1]) pieza(`t${a}`, testas(a, POR_ATADO))
const atados = guarda(120, k => { const [a, n] = k.split('|').map(Number) as [number, number]; return apretar(atado(a, n)) })

// Guion de una sola pasada: [segundo, declaración].
const D_EV = 2.8
const guion = (clase: string, pasos: [number, string][], dur = D_EV) =>
  `.${clase}{animation:${clase} ${dur}s linear 1 both}@keyframes ${clase}{${pasos.map(([seg, d], i) => `${i === 0 && seg > 0 ? '0%,' : ''}${f1(Math.min(100, (seg / dur) * 100))}%${i === pasos.length - 1 && seg < dur ? ',100%' : ''}{${d}}`).join('')}}`
const ENTRA = 'animation-timing-function:cubic-bezier(.5,0,.9,.6)'
const FRENA = 'animation-timing-function:cubic-bezier(.15,.7,.4,1)'
const VAIVEN = 'animation-timing-function:ease-in-out'

const { r: rnd2 } = azar(77113)
const gotas = (n: number, rx: number, ry: number, arriba = false) => Array.from({ length: n }, () => { const [a, k] = [rnd2() * (arriba ? 3.14 : 6.283), Math.sqrt(rnd2())]; return `M${f1(Math.cos(a) * rx * k)} ${f1((arriba ? -1 : 1) * Math.sin(a) * ry * k)}h0` }).join('')

// Botadura: el barco se aleja por su propia fuga, así que deslizarlo es escalarlo respecto del punto de fuga.
const Z_PROA = 21
const T_BOTA = Array.from({ length: 11 }, (_, i) => 0.45 + (i * 2.3) / 10)
const lejos = (t: number) => 130 * Math.max(0, (t - 0.45) / 2.35) ** 1.9
const CALADO = 4.4
const PROA_A: P = pr(EJE, 0, roda(0.5))
const COSTADO_A: P = pr(EJE - 4, 0, 33)
const CONTACTO: P[] = [[COSTADO_A[0] - 12, COSTADO_A[1] - 3], ...[0.42, 0.3, 0.2, 0.12, 0.05, 0].map(t => { const [x, , z] = casco(t, 0.52, -1); return pr(x, 0, z) })]
const CONTACTO_B: P[] = [0, 0.05, 0.12, 0.2, 0.3].map(t => { const [x, , z] = casco(t, 0.52, 1); return pr(x, 0, z) })
const FLOTA = `<clipPath id="flota"><path d="M600-2000V${f1(CONTACTO[0]![1])}${[...CONTACTO, ...CONTACTO_B.slice(1)].map(([x, y]) => `L${f1(x)} ${f1(y)}`).join('')}H2000V-2000z"/></clipPath>`
const CSS_BOTA = (() => {
  const k = T_BOTA.map(t => suave(6, 30, lejos(t)))
  const [dp, dc] = [PROA_A, COSTADO_A].map(([, y]) => ((y - FUGA_Y) * CALADO) / OJO) as [number, number]
  const m = (dp - dc) / (PROA_A[0] - COSTADO_A[0])
  const bruma = (t: number) => (t > 2.4 ? 0.8 * (1 - suave(2.4, 2.75, t)) : 1 - 0.2 * suave(1.2, 2.2, t))
  return [
    guion('bo', T_BOTA.map((t): [number, string] => [t, `opacity:${o2(bruma(t))};transform:scale(${+(Z_PROA / (Z_PROA + lejos(t))).toFixed(3)})`])),
    guion('bh', T_BOTA.map((t, i): [number, string] => [t, `transform:translateY(${f1((dp - m * PROA_A[0]) * k[i]!)}px) skewY(${o2((Math.atan(m * k[i]!) * 180) / Math.PI)}deg)`])),
    ...PALOS.map(({ z }, i) => guion(`bp${i}`, T_BOTA.map((t, j): [number, string] => [t, `transform:translateY(${f1(((CALADO * 1000) / z) * k[j]!)}px)`]))),
    guion('be', T_BOTA.map((t, i): [number, string] => [t, `opacity:${o2(suave(0.1, 0.7, k[i]!))}`])),
  ]
})()
const ESPUMA = (() => {
  const luna = (ps: P[], h: number) => fluida(ps.map(([x, y], i) => [x, y - 5 * Math.sin((Math.PI * i) / (ps.length - 1))] as P)) + fluida(ps.map(([x, y], i) => [x, y + h * Math.sin((Math.PI * i) / (ps.length - 1)) ** 0.7] as P).reverse(), true) + 'z'
  const linea = [...CONTACTO, ...CONTACTO_B.slice(1)]
  return apretar(traza(luna(linea, 26), '#7fc0bd', 0.36) + traza(luna(linea, 10), '#d9f3ec', 0.66))
})()
// Olas que la botadura manda grada adentro: crestas partidas, más gruesas al centro, con su seno en sombra.
const OLAS = (() => {
  let [cresta, seno] = ['', '']
  ;[33, 25, 19, 14.5, 11.5].forEach((z0, n) => {
    const punto = (x: number, g: number): P => pr(x, 0, z0 + 0.035 * (x - EJE) ** 2 + 0.16 * Math.sin(x * 2.3 + n * 2) - g)
    for (let x = -1 + rnd2(); x < 12; ) {
      const largo = 1.6 + rnd2() * 3.2
      const fin = Math.min(12.4, x + largo)
      const g = z0 * (0.012 + 0.026 * rnd2()) * (1 - 0.5 * Math.abs((x + fin) / 2 - EJE) / 6.5)
      const fila = (k: number) => [0, 0.25, 0.5, 0.75, 1].map(u => punto(mezcla(x, fin, u), k * Math.sin(Math.PI * u) ** 0.8))
      cresta += fluida(fila(0)) + fluida(fila(g).slice(1, 4).reverse(), true) + 'z'
      if (largo > 2.4) seno += fluida(fila(-g * 0.4)) + fluida(fila(-g * 2.2).slice(1, 4).reverse(), true) + 'z'
      x = fin + 0.1 + rnd2() * 0.7
    }
  })
  return apretar(traza(seno, '#04131a', 0.45) + traza(cresta, '#b4e0d8', 0.42), 0)
})()
const SALPICA_D = traza(SALPICA.masa, '#a9dcd6', 0.55) + traza(SALPICA.luz, '#eefaf6', 0.62)

// Commit: la botella cuelga de la roda y se amarra a la estaca.
const VERDE_B = '#1f5a45'
const VIDRIOS: [string, number, number, number][] = [['M-6-8L5-5L3 7z', 34, -46, 260], ['M-5-6L6-8L4 6L-4 5z', 52, -18, -200], ['M-4-5L5-3L-2 6z', 12, -66, 340], ['M-6-4L4-6L6 5z', 44, 10, 150]]
const T_ROMPE = 0.62
const GIRO_B = 17.2
const PUNTO_B: P = (() => {
  const [r, a] = [Math.hypot(BOT[0] - ATADA[0], BOT[1] + 36 - ATADA[1]), Math.atan2(BOT[1] + 36 - ATADA[1], BOT[0] - ATADA[0]) + (GIRO_B * Math.PI) / 180]
  return [ATADA[0] + r * Math.cos(a), ATADA[1] + r * Math.sin(a)]
})()
const ESTALLIDO = apretar(
  `<circle r="46" fill="url(#halo)"/>${[['#fff3cf', 4], ['#ffffff', 2.8]].map(([c, w], k) => raya(Array.from({ length: 11 }, (_, i) => {
    const [a, r] = [i * 0.571 + k * 0.3 + (rnd2() - 0.5) * 0.7, 12 + rnd2() * 30]
    const [l, dx, dy] = [r + 5 + rnd2() ** 2 * 34, Math.cos(a), Math.sin(a) * 0.9]
    return `M${f1(dx * r)} ${f1(dy * r)}L${f1(dx * l)} ${f1(dy * l)}`
  }).join(''), c as string, w as number, undefined, ' stroke-linecap="round"')).join('')}`,
)
const CHORREO = apretar(`<g transform="rotate(9)">${raya('M-3 6V58M4 4V84M-9 8V34', '#fff0c8', 4.4, 0.85, ' stroke-linecap="round"')}</g>`)
const CHAMPAN = [polvo(gotas(12, 58, 52), '#fff3cf', 4.6), polvo(gotas(13, 84, 74), '#ffe3a0', 3.4), polvo(gotas(9, 40, 84), '#ffffff', 3.8)].map(h => apretar(h, 0))

// Error: se corta el estrobo y la carga cae tras el muro.
const HUNDE = 205
const TABLON = `<path d="M-46-4.500H46L52-1V4.500H-40L-46 1z" fill="#6f6549"/><path d="M-46-4.500H46L52-1H-40z" fill="#94855c"/>`
const NUBE_POLVO = `<g filter="url(#bp)">${traza(POLVO.velo, '#7f9c98', 0.3)}${traza(POLVO.masa, '#8fa8a0', 0.45)}${traza(POLVO.luz, '#d5dfd2', 0.55)}</g>`

const SENALES = {
  aprueba: ['#7dffa0', '0%,100%{opacity:0}10%,42%{opacity:1}56%{opacity:.35}68%,86%{opacity:1}'],
  reprueba: ['#ff5648', '0%,22%,44%,100%{opacity:0}6%,18%,28%,40%,52%,84%{opacity:1}'],
} as const

// Clawd pinta desde el andamio: dos tandas de brochazos, sobre el casco y sobre la roda.
const U_CLAWD = 4.1
// Desde abajo el piso del andamio no se ve: basta la línea de contacto.
const SOMBRA_K = '<path d="M-30-1H30V1H-30z" fill="#1c120b" fill-opacity=".55"/>'
const [AX, AY] = pr((CX0 + CX1) / 2, CY + 0.12, CZ)
const CASA: P = [o2(AX + 4), o2(AY)]
const D_TAREA = 5.2
const CORRE = 19
const TAREA = recorrido('kt', [[0, ...CASA, 1], [0.38, ...CASA, 1], [0.44, CASA[0] + CORRE, CASA[1], 1], [0.86, CASA[0] + CORRE, CASA[1], 1], [0.88, CASA[0] + CORRE, CASA[1], -1], [0.94, ...CASA, -1], [0.96, ...CASA, 1], [1, ...CASA, 1]], D_TAREA)
const REPOSO_B = 38
const BROCHAZOS: [number, number][] = [[0, REPOSO_B], [0.05, 14], [0.11, 64], [0.17, 14], [0.23, 64], [0.29, 14], [0.35, REPOSO_B], [0.46, REPOSO_B], [0.52, 12], [0.58, 60], [0.64, 12], [0.7, 60], [0.76, 12], [0.83, REPOSO_B], [1, REPOSO_B]]
const giroBrocha = (f: number) => {
  const k = Math.max(1, BROCHAZOS.findIndex(b => b[0] >= f))
  const [[a, x], [b, y]] = [BROCHAZOS[k - 1]!, BROCHAZOS[k]!]
  return mezcla(x, y, suave(a, b, f))
}
const giro = (g: number) => `transform:rotate(${f1(g)}deg)`

function pintar(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const retraso = retrasoEvento(s, ahoraMs)
  const celebra = ev === 'cometa' || ev === 'envio' || ev === 'compacta'
  if (celebra) reglas.push(CSS_FIESTA)
  if (ev === 'rayo') reglas.push(CSS_TROPIEZO.replaceAll('translate(-16px,0)', 'translate(-12px,-25px)'))
  const evento = (html: string) => {
    if (celebra) return `<g class="kxh" style="animation-delay:${retraso(ev === 'cometa' ? T_ROMPE : 0.3)}">${html}</g>${ev === 'compacta' ? '' : `<g transform="translate(0 -54)">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:${retraso(ev === 'cometa' ? T_ROMPE + 0.1 : 0.4)}"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`}`
    return ev === 'rayo' ? `<g class="kxr" style="animation-delay:${retraso(0.66)}">${html}</g>` : html
  }
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const f = faseAlParar(s, D_TAREA)
  const vuelta = !enTarea(s) && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(f), CASA, s.tareaMs, ahoraMs) : null
  const brocha = `<g transform="translate(31 -17)"><g class="ktb" style="${giro(s.inactivo ? 96 : REPOSO_B)}">${BROCHA}</g></g>`
  if (enTarea(s)) {
    reglas.push(TAREA.css, `.ktb{animation:ktb ${D_TAREA}s ease-in-out infinite}@keyframes ktb{${BROCHAZOS.map(([q, g]) => `${f1(q * 100)}%{${giro(g)}}`).join('')}}`, `[class^=kt]{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    return `<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt">${SOMBRA_K}${evento(escala(U_CLAWD, cuerpo) + brocha)}</g></g>`
  }
  if (s.tareaMs > 0 && t < 0.4) reglas.push(pasada(s.tareaMs, ahoraMs, 400)('ktb', giro(giroBrocha(f))))
  if (vuelta && t < vuelta.dur) {
    reglas.push(vuelta.css)
    return figura(CASA, SOMBRA_K + evento(escala(U_CLAWD, sprite({ anda: vuelta.restante, mira: -1 })) + brocha), 'kv')
  }
  const acuesta = enCurso(s.inactivoMs, ahoraMs, 900)
  if (acuesta) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`), pasada(s.inactivoMs, ahoraMs, 900)('ktb', giro(s.inactivo ? REPOSO_B : 96)))
  const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${s.espera || ev === 'rayo' || ev === 'compacta' ? -1 : 1}"/></g>`
  reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
  const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
  const patas = s.inactivo && !acuesta ? '' : '<use href="#k1"/>'
  return figura(CASA, SOMBRA_K + evento(escala(U_CLAWD, patas + respira + (s.espera ? GLOBO : '') + (s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : '')) + brocha))
}

// Ayudantes: llegan por el muelle con su herramienta a cuestas y se la llevan al irse. Uno aserra, otro clava y otro barre.
const PUESTOS: P[] = [[306, 787], [232, 785], [392, 791]]
const U_AYUDA = 2.9
const TABLA_A = '#d9ac6c'
type Oficio = { lado: number; util: string; reposo: string; css: string; ciclo: number; mueble: string; mx: number; resto?: string }
const OFICIOS: Oficio[] = [
  {
    lado: 21, reposo: 'transform:rotate(8deg)', ciclo: 0.76, mx: 38,
    util: `${traza('M4-3L25-1V2L4 3.500z', '#b9c9c4')}${traza('M-2-4H5V4H-2z', '#6b4526')}`,
    css: '.ah0{animation:ah0 .38s ease-in-out infinite alternate}@keyframes ah0{from{transform:translateX(-4px) rotate(5deg)}to{transform:translateX(5px) rotate(13deg)}}.as{animation:as .76s ease-in infinite}@keyframes as{0%{opacity:0;transform:none}25%,75%{opacity:.9}100%{opacity:0;transform:translateY(9px)}}',
    mueble: `${raya('M-10 0L-6-11L-2 0M6 0L10-11L14 0', '#7a5733', 2.4)}${traza('M-16-15H20V-11H-16z', '#a97b48')}${traza('M-16-15H20V-13.500H-16z', '#efc27c')}`,
    resto: polvo('M-3-8h0M1-6h0M-1-3h0M3-9h0', '#f0d29a', 1.8),
  },
  {
    lado: 21, reposo: 'transform:rotate(-24deg)', ciclo: 1.2, mx: 37,
    util: `${traza('M-1.200 2h2.400V-14H-1.200z', TABLA_A)}${traza('M-6-19H6V-12H-6z', '#7a5733')}${traza('M-6-19H6V-17.200H-6z', '#c99557')}`,
    css: '.ah1{animation:ah1 1.2s infinite}@keyframes ah1{0%,100%{transform:rotate(-24deg);animation-timing-function:ease-out}30%{transform:rotate(-40deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}45%{transform:rotate(78deg);animation-timing-function:ease-out}53%{transform:rotate(66deg);animation-timing-function:ease-in}60%,68%{transform:rotate(78deg);animation-timing-function:ease-in-out}}',
    mueble: `${traza('M-12-8H11V0H-12z', '#8f6a40')}${traza('M-12-8H11V-6H-12z', '#e0b272')}${traza('M11-8l4-1.500V-1.500L11 0z', '#5c4227')}${traza('M-3-12.500H1V-7H-3z', '#c99557')}`,
  },
  {
    lado: -22, reposo: 'transform:none', ciclo: 1.7, mx: -33,
    util: `${traza('M-1.200-20H1.200V6H-1.200z', TABLA_A)}${traza('M-3 5H3L6.500 14H-6.500z', '#b8893f')}${traza('M-3 5H3V7H-3z', '#a5302c')}`,
    css: '.ah2{animation:ah2 .85s ease-in-out infinite alternate}@keyframes ah2{from{transform:rotate(22deg)}to{transform:rotate(-10deg)}}',
    mueble: traza('M-9 0Q-5-4.500 0-4.500T9 0z', '#d8b27a'),
  },
].map(o => ({ ...o, util: apretar(o.util), mueble: apretar(o.mueble), ...(o.resto ? { resto: apretar(o.resto) } : {}) }))
const AL_HOMBRO = -10 * U_AYUDA
const T_MUEBLE = 0.4
function ayudar(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  const retraso = retrasoEvento(s, ahoraMs)
  const t = transcurrido(s.ayudantesMs, ahoraMs) / 1000
  return [1, 0, 2].map(i => {
    const [puesto, o] = [PUESTOS[i]!, OFICIOS[i]!]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    // Un solo reloj por ayudante: cada animación que termina en un momento propio cuesta hilo principal.
    const camina = (puesto[0] + 50) / VELOCIDAD
    const total = camina + T_MUEBLE
    const inicio = entra ? i * 0.7 : [0.5, 0.1, 0.9][i]!
    const viva = (entra || sale) && t < inicio + total
    if (sale && !viva) return ''
    // Entran por el borde de la ventana, más abajo, para no cruzar el pie del muro.
    const lugar = (x: number) => `transform:translate(${x}px,${puesto[1] + (x < 0 ? 26 : 0)}px)`
    const [alto, suelo] = [`transform:translate(0px,${AL_HOMBRO}px)`, `transform:translate(${o.mx}px,0px)`]
    const corte = f1(((entra ? camina : T_MUEBLE) / total) * 100)
    const reloj = (curva: string) => `${total.toFixed(2)}s ${curva} ${(inicio - t).toFixed(2)}s 1 both`
    const [andando, torso] = sprite({ mira: sale ? -1 : 1, anda: true }).split(/(?=<g)/) as [string, string]
    if (viva) {
      reglas.push(
        `@keyframes ka${i}{0%{${lugar(entra ? -50 : puesto[0])}}${corte}%{${lugar(puesto[0])}}100%{${lugar(entra ? puesto[0] : -50)}}}`,
        `@keyframes km${i}{0%{${entra ? alto : suelo}}${corte}%{${alto};animation-timing-function:ease-in-out}100%{${entra ? suelo : alto}}}`,
        `@keyframes kp${i}{0%{opacity:${+entra}}${corte}%,100%{opacity:${+sale}}}@keyframes kq${i}{0%{opacity:${+sale}}${corte}%,100%{opacity:${+entra}}}`,
        '@keyframes ks{0%{opacity:1}100%{opacity:0}}@keyframes kt0{0%{opacity:0}100%{opacity:1}}',
      )
    }
    const anima = (nombre: string, curva: string, html: string, reposo = '') => `<g style="${reposo}${viva ? `;animation:${nombre} ${reloj(curva)}` : ''}">${html}</g>`
    // Patas en bucle que se apagan al llegar: con una cuenta de vueltas finita costaban el doble de hilo principal.
    const patas = viva ? anima(`kp${i}`, 'steps(1)', andando) + anima(`kq${i}`, 'steps(1)', '<use href="#k1"/>') : '<use href="#k1"/>'
    const mueble = i === 2 ? '' : anima(`km${i}`, 'linear', o.mueble, sale ? alto : suelo)
    const util = (activo: boolean) => `<g transform="translate(${o.lado} -14)"><g${activo ? ` class="ah${i}" style="animation-delay:${enFase(ahoraMs, o.ciclo)}"` : ` style="${o.reposo}"`}>${o.util}</g></g>`
    let [mano, suelto] = [util(!sale), '']
    if (!sale) {
      reglas.push(o.css)
      suelto = (o.resto ? `<g transform="translate(${o.mx + 1} 0)"><g class="as" style="animation-delay:${enFase(ahoraMs, o.ciclo)}">${o.resto}</g></g>` : '') + (i === 2 ? `<g transform="translate(${o.mx} 0)">${o.mueble}</g>` : '')
      if (viva) [mano, suelto] = [anima('ks', 'steps(1)', util(false)) + anima('kt0', 'steps(1)', mano), suelto && anima('kt0', 'steps(1)', suelto)]
    }
    const cuerpo = escala(U_AYUDA, patas + torso) + mano
    const salta = ev === 'cometa' || ev === 'envio' || ev === 'compacta' ? `<g class="kxh" style="animation-delay:${retraso(0.5 + i * 0.12)}">${cuerpo}</g>` : cuerpo
    return anima(`ka${i}`, 'linear', escala(U_AYUDA, sombra()) + suelto + mueble + salta, lugar(sale ? -50 : puesto[0]))
  }).join('')
}


// Letrero: la maqueta del barco descansa sobre un cajón de carpintero que sigue bajo el borde de la ventana.
const ESQUINA = esquina('ind', 144)
const [LET_W, LET_L] = [158, 22]
const CASQUITO = 'M8 9C40 17 104 17 151 3C149 16 141 31 124 35H33C20 32 12 23 8 9z'
const CELDAS = [0, 1, 2, 3, 4].map(i => 13 + i * 27)
const BORDA = (dy: number) => `M7 ${9 + dy}C40 ${17 + dy} 104 ${17 + dy} 152 ${3 + dy}`
const DEFS_IND = apretar(
  `<clipPath id="carena"><path d="${CASQUITO}"/></clipPath><clipPath id="ventanaI"><path d="M4 0H156V40H4z"/></clipPath><clipPath id="tablasI"><path d="${CELDAS.map(x => [116, 121, 126].map(y => `M${x} ${y}h23v4h-23z`).join('')).join('')}"/></clipPath>` +
    lin('frente', 'x2="1" y2="0.3"', [[0, '#0d2a34'], [0.6, '#15404c'], [1, '#1d4c56']]) + lin('panza', VERT, [[0, '#06131a', 0], [0.55, '#06131a', 0.05], [1, '#06131a', 0.6]]) + lin('costadoI', 'x2="1" y2="0"', [[0, '#a87c4a'], [1, '#54402a']]) + lin('tapaI', VERT, [[0, '#6f5a3b'], [1, '#c39a62']]),
)
const { r: rnd4 } = azar(61211)
const CAJON = (() => {
  const [W, L] = [LET_W, LET_L]
  let [vetas, clavos, fibras] = ['', '', '']
  for (let i = 0; i < 15; i++) { const [x, y] = [8 + rnd4() * 120, 56 + rnd4() * 150]; vetas += `M${f1(x)} ${f1(y)}q${f1(8 + rnd4() * 10)} ${f1(rnd4() * 2 - 1)} ${f1(16 + rnd4() * 22)} 0` }
  for (let i = 0; i < 9; i++) { const [x, y] = [(i % 2 ? W - 8 : 3) + rnd4() * 4, 64 + rnd4() * 140]; fibras += `M${f1(x)} ${f1(y)}v${f1(10 + rnd4() * 22)}`; if (i < 9) fibras += `M${f1(W + 2 + rnd4() * 4)} ${f1(60 + i * 17)}l${f1(8 + rnd4() * 8)}-3` }
  for (const x of [5, W - 5]) for (const y of [56, 88, 107, 137, 166, 196]) clavos += `M${x} ${y}h0`
  const tabla = [82, 111, 141, 171, 201]
  return apretar(
    traza(`M-6 232L${W} 236L${W + L + 26} 214L${W + L} 204z`, '#02090c', 0.5) + traza(`M${W} 48L${W + L} 40V212L${W} 230z`, 'url(#costadoI)') + raya(tabla.map(y => `M${W} ${y}L${W + L} ${f1(y - 5 - (y - 48) * 0.055)}`).join(''), '#3a2917', 1.2, 0.7) +
      traza(`M0 48L${L} 40H${W + L}L${W} 48z`, 'url(#tapaI)') + raya(`M${L * 0.5} 44H${W + L * 0.5}`, '#4a3822', 1, 0.6) + traza(`M0 48H${W}V230H0z`, 'url(#frente)') +
      raya(vetas, '#07191f', 1, 0.5) + raya(tabla.map(y => `M10 ${y}H${W - 10}`).join(''), '#051219', 1.6, 0.8) + raya(tabla.map(y => `M10 ${y + 1.6}H${W - 10}`).join(''), '#3f7a80', 0.8, 0.4) +
      traza(`M0 48H10V230H0zM${W - 10} 48H${W}V230H${W - 10}zM10 48H${W - 10}V52H10z`, '#94703f') + raya(fibras, '#4a3420', 0.9, 0.7) + traza(`M8.500 52H10V230H8.500zM${W - 1.5} 48H${W}V230H${W - 1.5}zM10 51H${W - 10}V52.500H10z`, '#5b4126') + traza(`M0 48H${W}V49.300H0zM0 49H1.300V230H0z`, '#e0b67c', 0.8) +
      traza(`M-1 47H15V51.500H3.500V63H-1zM${W + 1} 47H${W - 15}V51.500H${W - 3.5}V63H${W + 1}zM${W} 47L${W + L * 0.5} 43.500V57L${W} 62z`, '#1b2b2d') + polvo(clavos + `M10 49.200h0M${W - 10} 49.200h0`, '#d9c08c', 2, 0.8),
  )
})()
const MODELO = (() => {
  let costillas = ''
  for (let x = 16; x < 146; x += 8.6) { const [y, f] = [9.500 + 5.500 * Math.sin((Math.PI * (x - 8)) / 160) - Math.max(0, x - 110) * 0.09, x < 34 ? 21 + (x - 8) * 0.5 : x > 122 ? 35 - (x - 122) * 0.6 : 35]; costillas += `M${f1(x)} ${f1(y)}Q${f1(x + 1.500)} ${f1((y + f) / 2)} ${f1(x - 0.500)} ${f1(f)}` }
  return {
    cuna: apretar(traza('M40 34H48V46H36zM112 34H120L124 46H112z', '#8a6238') + traza('M46 34H48V46H46zM118 34H120L124 46H121.500z', '#d6a566') + traza('M30 43.500H132L128 46.500H27z', '#5b4126')),
    huesos: apretar(`<g clip-path="url(#carena)">${traza(CASQUITO, '#0a1a20', 0.92)}${raya(costillas, '#8a6238', 2.8)}${raya(costillas.replace(/M([\d.]+)/g, (_, x) => `M${f1(+x + 0.9)}`), '#e0b272', 0.9)}${raya(BORDA(4.5) + BORDA(12), '#b98a55', 1.1)}</g>`),
    forro: apretar(traza(CASQUITO, '#1c4452') + `<g clip-path="url(#carena)">${traza('M0 23C50 25 110 24 160 17V40H0z', '#c0402e')}${traza('M0 19.500C50 21.500 110 20.500 160 13.500V17C110 24 50 25 0 23z', '#f0ddb0')}${raya([16, 27, 31].map(y => `M4 ${y + 1}C50 ${y + 3} 110 ${y + 2} 156 ${y - 6}`).join(''), '#0a1a20', 0.8, 0.45)}${raya(BORDA(3.5), '#e9b85e', 1.6)}${raya('M4 30C50 33 110 32 156 23', '#ff9a78', 1.4, 0.35)}<path d="M0 0H160V40H0z" fill="url(#panza)"/></g>`),
    quilla: apretar(raya('M8 7L10 17Q16 30 33 36H124C140 33 150 18 152 1', '#7a5733', 2.8) + raya('M33 35.200H124C139 32 148.500 18 150.800 2', '#d6a566', 0.9) + raya(BORDA(0), '#c99557', 2.2)),
  }
})()
const FONDO_IND = apretar(traza(CELDAS.map(x => `M${x - 1} 114.500h25v17h-25z`).join(''), '#04151b'))

export function astillero(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const ret = `animation-delay:${retraso()}`
  const reglas: string[] = []
  const evento = (clase: string, html: string, extra = '') => `<g class="${clase}" style="${ret}${extra}">${html}</g>`
  const antesC = enCurso(s.contextoMs, ahoraMs) ? s.contextoAntes : s.contexto
  const antesL = enCurso(s.limiteMs, ahoraMs) ? s.limiteAntes : s.limite
  const [c, cA] = [unidad(s.contexto, 3), unidad(antesC, 3)]
  const [l, lA] = [unidad(s.limite, 0), unidad(antesL, 0)]

  // El atributo guarda el valor final y la animación pone el recorrido.
  const sigue = (desdeMs: number, a: number, b: number) => {
    const regla = muestreada(desdeMs, ahoraMs)
    return (clase: string, valor: (v: number) => string) => {
      const pasos = Array.from({ length: 11 }, (_, i) => valor(mezcla(a, b, i / 10)))
      if (a !== b && new Set(pasos).size > 1) reglas.push(regla(clase, p => valor(mezcla(a, b, p))))
      return `class="${clase}" style="${valor(b)}"`
    }
  }
  const enL = sigue(s.limiteMs, lA, l)
  const bucle = (clase: string, D: number, k: number, extra: number, html: string, origen = '') => `<g class="${clase}" style="${fase(D, k, extra, 2)}${origen}">${html}</g>`

  // Acopio: los atados que sobran se izan y los que faltan bajan, de a uno; el que queda a medias pierde o gana tablones.
  const enAtado = (v: number, a: number) => Math.min(POR_ATADO, Math.max(0, Math.round((1 - v) * 5 * POR_ATADO) - a * POR_ATADO))
  const [hay, habia] = [l, lA].map(v => [0, 1, 2, 3, 4].map(a => enAtado(v, a))) as [number[], number[]]
  const mueven = [0, 1, 2, 3, 4].filter(a => hay[a] !== habia[a])
  if (l > lA) mueven.reverse()

  // Armar o gastar: copias fijas en fundido cruzado. Botar: el barco viejo se desliza al mar y aparece la quilla nueva.
  const compacta = ev === 'compacta'
  const baja = cA - c > 0.04 && cA >= 0.56
  const bota = compacta && baja
  // El evento dura menos que la transición: sin esto el barco ya botado reaparece tenue en la grada.
  const botado = bota || (baja && s.evento === null && s.eventoMs === s.contextoMs)
  const copias = (clase: string, desdeMs: number, a: number, b: number, hacer: (v: number, j: number) => string[]): string[] => {
    if (a === b) return hacer(b, 0)
    // La copia intermedia trae sus cuadernas: con ayudantes en camino pasaría el tope de largo.
    const n = ev === null && Math.abs(a - b) > 0.3 && !enCurso(s.ayudantesMs, ahoraMs, 9000) ? 2 : 1
    reglas.push(fundidoFijo(clase, n, transcurrido(desdeMs, ahoraMs)))
    const capas = Array.from({ length: n + 1 }, (_, j) => hacer(+mezcla(a, b, j / n).toFixed(4), n - j))
    return capas[0]!.map((_, q) => (new Set(capas.map(k => k[q])).size === 1 ? capas[0]![q]! : `<g class="${clase}" style="isolation:isolate">${capas.map((k, j) => `<g class="${clase}${j}"${j < n ? ' opacity="0"' : ''}>${k[q]}</g>`).join('')}</g>`))
  }
  const apoyos = (v: number, html: string) => con(ya(0.16, 0.24, v), html)
  const arma = (v: number, j: number) => { const n = nave(v, j ? 'ab'[j - 1] : ''); return [difuso(volteo(FLOR_CASCO, `<use href="#nv${j}"/>`) + apoyos(v, PIES_R)), `<g id="nv${j}">${n.html}</g>`, apoyos(v, PUNTALES_BP), apoyos(v, PUNTALES_EP)] }
  let [reflejoC, barcoC, puntalB, puntalE] = (botado ? arma(c, 0) : copias('cp', s.contextoMs, cA, c, arma)) as [string, string, string, string]


  const pila = PALETA + hay.map((n, a) => {
    const m = habia[a]!
    const [nuevo, viejo] = [n, m].map(q => (q > 0 ? atados(`${a}|${q}`) : '')) as [string, string]
    if (n === m) return nuevo
    const t0 = 0.1 + (2.4 * mueven.indexOf(a)) / Math.max(1, mueven.length)
    const parcial = n > 0 && m > 0
    const [quieto, alzado] = parcial ? ['opacity:1', 'opacity:0'] : ['opacity:1;transform:none', 'opacity:0;transform:translateY(-54px)']
    const [de, hasta, curva] = n > m ? [alzado, quieto, FRENA] : [quieto, alzado, ENTRA]
    reglas.push(guion(`qa${a}`, [[t0, `${de};${curva}`], [t0 + 0.75, hasta]], TRANS_MS / 1000))
    return `${parcial ? (n > m ? viejo : nuevo) : ''}<g class="qa${a}" style="${hasta};animation-delay:-${(transcurrido(s.limiteMs, ahoraMs) / 1000).toFixed(3)}s">${n > m ? nuevo : viejo}</g>`
  }).join('')

  let [olas, sale, nuevo, delante, reflejoN] = ['', '', barcoC, '', reflejoC]
  let [pb, pe] = [puntalB, puntalE]
  if (compacta) {
    reglas.push(guion('ol', [[bota ? 0.75 : 0.2, 'opacity:0;transform:scale(.4)'], [bota ? 1.2 : 0.7, 'opacity:1'], [2.1, 'opacity:.8'], [2.8, 'opacity:0;transform:scale(1.7)']]))
    olas = evento('ol', OLAS, `;transform-origin:${FUGA_X}px ${FUGA_Y}px`)
  }
  if (bota) {
    const vieja = nave(cA, 'v', true)
    const fuga = `;transform-origin:${FUGA_X}px ${FUGA_Y}px`
    reglas.push(
      ...CSS_BOTA, `.bh,.bp0,.bp1,.be{${ret}}`,
      guion('pq', [[0.12, `opacity:1;transform:none;${ENTRA}`], [0.5, 'opacity:1'], [0.66, 'opacity:0;transform:rotate(24deg)']]),
      guion('pr', [[0.18, `opacity:1;transform:none;${ENTRA}`], [0.54, 'opacity:1'], [0.7, 'opacity:0;transform:rotate(-24deg)']]),
      guion('bk', [[1.3, 'opacity:0'], [1.36, 'opacity:1']]),
      guion('bn', [[1.85, `opacity:0;transform:translateY(24px);${FRENA}`], [2.05, 'opacity:.7'], [2.5, 'opacity:1;transform:none']]),
      guion('rv', [[0.45, 'opacity:1'], [0.95, 'opacity:0']]),
      guion('sp', [[0.68, `opacity:0;transform:scale(.3,.1);${FRENA}`], [0.78, 'opacity:.95'], [1.2, `opacity:.95;transform:none;${ENTRA}`], [1.75, 'opacity:0;transform:scale(1.25,.2)']]),
    )
    pb = (cA > 0.16 ? evento('pq', apoyos(cA, PUNTALES_BP), ';transform-origin:1455px 782px') : '') + (puntalB ? evento('bn', puntalB) : '')
    pe = (cA > 0.16 ? evento('pr', apoyos(cA, PUNTALES_EP), ';transform-origin:1015px 776px') : '') + (puntalE ? evento('bn', puntalE) : '')
    sale = `${[[1064, 734, 0.9], [1196, 734, 0.7]].map(([x, y, k]) => `<g transform="translate(${x} ${y})scale(${k})">${evento('sp', SALPICA_D)}</g>`).join('')}${evento('bo', `<g clip-path="url(#flota)">${vieja.html}</g><g class="be">${ESPUMA}</g>`, fuga)}`
    delante = evento('bk', '<use href="#grada"/>')
    nuevo = evento('bn', barcoC)
    // Compactar a un contexto alto junta dos barcos pesados: ahí se omiten las olas y el reflejo que se va.
    const pesados = c > (enCurso(s.ayudantesMs, ahoraMs, 9000) ? 0.1 : 0.2)
    if (pesados) olas = ''
    reflejoN = (pesados ? '' : evento('rv', difuso(volteo(FLOR_CASCO, nave(cA, 'w').html)))) + evento('bn', reflejoC)
  }
  // Los espejos quedan quietos y las ondas se mueven encima: animar un grupo con <use> y filtro repinta en cada cuadro.
  const espejado = `<g opacity=".62">${ESPEJOS_D}${reflejoN}</g><path d="M700 800H1620V1020H700z" fill="url(#velo)"/><ellipse cx="${f1(LUZ[0])}" cy="880" rx="74" ry="120" fill="url(#columna)"/>`

  // Luz: el farol del piso sube al trabajar y baja en calma.
  const calma = (espera: boolean, quieto: boolean) => (quieto ? 0.4 : espera ? 0.75 : 1)
  const luzA = calma(s.espera, s.inactivo)
  const luz0 = calma(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (luzA !== luz0) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xq', `opacity:${luz0}`))
  const [w0, w1] = [s.trabajoAntes, s.trabajando ? 1 : 0]
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('xt', `opacity:${o2(w0)}`))
  const alTrabajar = (html: string) => (s.trabajando || hayTrabajo ? `<g class="xt" opacity="${w1}">${html}</g>` : '')
  const disco = (r: number, o: number) => `<circle cx="${f1(LUZ[0])}" cy="${f1(LUZ[1])}" r="${r}" fill="url(#halo)" fill-opacity="${o}"/>`
  const halo = `<g class="xq" opacity="${luzA}">${disco(170, 1)}${alTrabajar(bucle('lu', 2.6, 1, 0, disco(430, 0.62) + disco(120, 0.8)))}</g>`
  const motas = alTrabajar(MOTAS.map((h, i) => `<g class="mt" style="${fase(5, 1, i * 2.5)}">${h}</g>`).join(''))
  const oros = `${bucle('ra', 3.2, 1.6, 0, ORO_D[0])}${bucle('rb', 4.1, 1.6, 1, ORO_D[1])}${alTrabajar(ORO_D[2])}`
  const penumbra = enCurso(s.inactivoMs, ahoraMs, 1500)
  if (penumbra) reglas.push(pasada(s.inactivoMs, ahoraMs, 1500)('xn', `opacity:${s.inactivo ? 0 : 1}`))
  const noche = s.inactivo || penumbra ? `<rect class="xn" opacity="${+s.inactivo}" x="-20" y="-20" width="1640" height="1040" fill="#030b10" fill-opacity=".34"/>` : ''

  // Error: se corta el estrobo, la carga cae tras el muro y la grúa sube otra.
  const corta = ev === 'rayo'
  let carga = CABLE + GANCHO + ESTROBOS + TABLONES
  let polvareda = ''
  if (corta) {
    const largoCable = 52
    const baja = (d: number) => [`transform:translateY(${d}px)`, `transform:scaleY(${o2((largoCable + d) / largoCable)})`] as const
    const pasos: [number, number, string][] = [[0.36, 0, FRENA], [0.46, -20, VAIVEN], [0.62, 8, VAIVEN], [0.78, -5, VAIVEN], [0.95, 0, ''], [1.15, 0, VAIVEN], [1.75, HUNDE, ''], [1.9, HUNDE, VAIVEN], [2.75, 0, '']]
    reglas.push(
      guion('gk', pasos.map(([t, d, e]): [number, string] => [t, `${baja(d)[0]};${e}`])),
      guion('gl', pasos.map(([t, d, e]): [number, string] => [t, `${baja(d)[1]};${e}`])),
      guion('cg', [[0.1, `opacity:1;transform:none;${ENTRA}`], [0.24, `transform:rotate(17deg);${VAIVEN}`], [0.36, `opacity:1;transform:rotate(14deg);${ENTRA}`], [0.78, `opacity:1;transform:translate(-10px,${HUNDE}px) rotate(38deg)`], [0.8, 'opacity:0;transform:none'], [1.76, 'opacity:0;transform:none'], [1.78, 'opacity:1;transform:none']]),
      guion('es', [[0.34, 'opacity:1'], [0.37, 'opacity:0'], [1.76, 'opacity:0'], [1.78, 'opacity:1']]),
      guion('pv', [[0.76, `opacity:0;transform:translateY(20px) scale(.5);${FRENA}`], [0.84, 'opacity:1'], [1.5, 'opacity:.85;transform:translateY(-42px) scale(1.15)'], [2.6, 'opacity:0;transform:translateY(-62px) scale(1.45)']]),
      ...[[-26, -118, -160], [34, -92, 130]].map(([x, y, g], i) => guion(`tq${i}`, [[0.78, `opacity:0;transform:none;${FRENA}`], [0.8, 'opacity:1'], [1.12, `opacity:1;transform:translate(${x}px,${y}px) rotate(${g! * 0.5}deg);${ENTRA}`], [1.55, `opacity:1;transform:translate(${x! * 1.8}px,20px) rotate(${g}deg)`], [1.6, 'opacity:0']])),
    )
    const [ox, oy] = [HX + 8, HY + 72]
    carga = `${evento('gl', CABLE, `;transform-origin:${HX}px ${HY}px`)}${evento('gk', `${GANCHO}${evento('es', ESTROBOS)}${evento('cg', TABLONES, `;transform-origin:${ox + 36}px ${oy + 39}px`)}`)}`
    polvareda = `<g transform="translate(${HX + 4} 456)">${[0, 1].map(i => evento(`tq${i}`, TABLON)).join('')}${evento('pv', NUBE_POLVO)}</g>`
  }
  const colgado = bucle('vc', 6.4, 1.3, 0, carga, `;transform-origin:${HX}px ${HY}px`)

  // Push o PR: suben las banderas de señales por la driza.
  const iza = ev === 'envio'
  if (iza) reglas.push(guion('iz', [[0.12, `transform:none;${VAIVEN}`], [1.05, `transform:translateY(-${SUBE}px);${VAIVEN}`], [2.05, `transform:translateY(-${SUBE}px);${VAIVEN}`], [2.75, 'transform:none']]))
  const telas = bucle('fl', 1.9, 1.3, 0, BANDERAS, `;transform-origin:${GX - 43}px 0`)
  const banderas = DRIZA + ASTA + (iza ? evento('iz', telas) : telas) + bucle('fl', 2.6, 1.3, 0.7, CHILE, `;transform-origin:${PX + 2}px 0`)

  // Commit: la botella se suelta y se rompe contra la roda.
  const brinda = ev === 'cometa'
  let botella = CABO_B + CABO_A + BOTELLA
  let champan = ''
  if (brinda || bota) {
    if (bota) reglas.push(guion('bt', [[0.1, 'opacity:1'], [0.35, 'opacity:0'], [1.9, 'opacity:0'], [2.5, 'opacity:1']]))
    else
      reglas.push(
        guion('bt', [[0.12, `transform:none;${ENTRA}`], [T_ROMPE, `transform:rotate(${GIRO_B}deg);${FRENA}`], [1, `transform:rotate(6deg);${VAIVEN}`], [1.45, `transform:rotate(12deg);${VAIVEN}`], [2, 'transform:none']]),
        guion('bb', [[T_ROMPE, 'opacity:1;transform:none'], [T_ROMPE + 0.02, 'opacity:0;transform:none'], [2.05, `opacity:0;transform:translateY(-34px);${FRENA}`], [2.55, 'opacity:1;transform:none']]),
        guion('ca', [[0.08, `opacity:1;transform:none;${ENTRA}`], [0.3, 'opacity:0;transform:translateY(26px)'], [2.45, 'opacity:0;transform:none'], [2.7, 'opacity:1;transform:none']]),
        guion('hf', [[T_ROMPE, `opacity:0;${FRENA}`], [T_ROMPE + 0.1, 'opacity:1'], [1.3, 'opacity:.6'], [2.1, 'opacity:0']]),
        guion('es2', [[T_ROMPE, `opacity:0;transform:scale(.15);${FRENA}`], [T_ROMPE + 0.03, 'opacity:1'], [0.95, `opacity:.9;transform:scale(1.05) rotate(4deg);${ENTRA}`], [1.35, 'opacity:0;transform:scale(1.2) rotate(6deg)']]),
        guion('ch', [[T_ROMPE, `opacity:0;transform:scaleY(.05);${FRENA}`], [T_ROMPE + 0.06, 'opacity:.9'], [1.35, 'opacity:.85;transform:none'], [2.2, 'opacity:0;transform:none']]),
        ...CHAMPAN.map((_, i) => guion(`cp${i}x`, [[T_ROMPE, `opacity:0;transform:scale(.1);${FRENA}`], [T_ROMPE + 0.04, 'opacity:1'], [1.15, `opacity:1;transform:translate(${[26, 44, 8][i]}px,${[-34, -8, -58][i]}px);${ENTRA}`], [1.9, `opacity:0;transform:translate(${[38, 66, 14][i]}px,${[64, 92, 52][i]}px) scale(1.1)`]])),
        ...VIDRIOS.map(([, x, y, g], i) => guion(`vi${i}`, [[T_ROMPE, `opacity:0;transform:none;${FRENA}`], [T_ROMPE + 0.02, 'opacity:1'], [0.95, `transform:translate(${f1(x * 0.7)}px,${y}px) rotate(${g * 0.5}deg);${ENTRA}`], [1.5, `opacity:1;transform:translate(${x}px,118px) rotate(${g}deg)`], [1.54, `opacity:0;transform:translate(${x}px,122px) rotate(${g}deg)`]])),
      )
    const eje = `;transform-origin:${f1(ATADA[0])}px ${f1(ATADA[1])}px`
    botella = bota ? evento('bt', botella) : `${evento('ca', CABO_B)}${evento('bt', `${CABO_A}${evento('bb', BOTELLA)}`, eje)}`
    if (brinda) champan = `<g transform="translate(${f1(PUNTO_B[0])} ${f1(PUNTO_B[1])})">${evento('hf', '<circle r="230" fill="url(#halo)" fill-opacity=".8"/>')}${evento('ch', CHORREO)}${evento('es2', ESTALLIDO)}${VIDRIOS.map(([d], i) => evento(`vi${i}`, traza(d, i % 2 ? '#3f8f6c' : VERDE_B))).join('')}${CHAMPAN.map((h, i) => evento(`cp${i}x`, h)).join('')}</g>`
  }

  // Gato: cola inquieta en reposo, paseo por la cornisa al terminar el turno y un salto si cae la carga.
  const cola = bucle('gc', 2.7, 1, 0, GATO_COLA, ';transform-origin:-8px 0')
  let gato = cola + GATO
  if (ev === 'fugaz') {
    const paso = (p: number) => { const [x, y] = pr(-10.3, 4, 15.2 + 1.9 * p); return `transform:translate(${f1(x - GATO_P[0])}px,${f1(y - GATO_P[1])}px) scale(${o2(15.2 / (15.2 + 1.9 * p))})` }
    reglas.push(
      guion('g0', [[0.08, `opacity:1;transform:none;${VAIVEN}`], [0.22, 'opacity:1;transform:scale(1.06,.84)'], [0.25, 'opacity:0;transform:scale(1.06,.84)'], [2.5, 'opacity:0;transform:scale(1.06,.84)'], [2.53, `opacity:1;transform:scale(1.06,.84);${VAIVEN}`], [2.7, 'opacity:1;transform:none']]),
      guion('g1', [[0.22, `opacity:0;${paso(0)}`], [0.25, `opacity:1;${paso(0)}`], [1.25, `opacity:1;${paso(1)}`], [1.45, `opacity:1;${paso(1)}`], [2.5, `opacity:1;${paso(0)}`], [2.53, `opacity:0;${paso(0)}`]]),
      guion('g2', [[1.28, `transform:none;${VAIVEN}`], [1.42, 'transform:scaleX(-1)']]),
    )
    gato = `${evento('g0', gato)}${evento('g1', `<g class="g2" style="${ret}">${GATO_ANDA}<g class="kw1" style="${ret}">${GATO_PATAS[0]}</g><g class="kw2" style="animation-delay:${retraso(-0.25)}">${GATO_PATAS[1]}</g></g>`)}`
  } else if (corta) {
    reglas.push(guion('g3', [[0.76, `transform:none;${FRENA}`], [0.95, `transform:translateY(-26px) scale(.94,1.1);${ENTRA}`], [1.14, `transform:scale(1.08,.88);${VAIVEN}`], [1.3, 'transform:none']]))
    gato = evento('g3', gato)
  }

  // Tests: el farol verde de la proa o el rojo de la estaca.
  const senal = ev === 'aprueba' || ev === 'reprueba' ? SENALES[ev] : null
  if (senal) reglas.push(`.sn{opacity:0;animation:sn 2.6s ease-out 1 both}@keyframes sn{${senal[1]}}`)
  const [sx, sy] = ev === 'reprueba' ? pr(ROJA_X, 1.75, ROJA_Z) : pr(CX0, CY + 1.25, CZ)
  const luzSenal = senal ? `<g transform="translate(${f1(sx)} ${f1(sy - 10)})">${evento('sn', `<circle r="150" fill="url(#senal)"/><path d="M-4.500-7.500h9v15h-9z" fill="${senal[0]}"/><path d="M-2.500-5h3v10h-3z" fill="#fff" fill-opacity=".9"/>`)}</g>` : ''

  // Espera: late el farol del muro sobre la madera.
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${f1(FAROL[0])} ${f1(FAROL[1] + 20)})`, 360, `<circle r="130" fill="url(#leg)" fill-opacity=".8"/><path d="M-7.500-10H7.500L6 11H-6z" fill="${AMBAR}"/><path d="M-4-7H4L3 9H-3z" fill="#fff3d0"/>`)
  const sacude = corta ? evento('fq', FAROL_L) : FAROL_L
  if (corta) reglas.push(guion('fq', [[0.76, `transform:none;${VAIVEN}`], [0.88, `transform:rotate(16deg);${VAIVEN}`], [1.06, `transform:rotate(-12deg);${VAIVEN}`], [1.26, `transform:rotate(8deg);${VAIVEN}`], [1.5, `transform:rotate(-4deg);${VAIVEN}`], [1.75, 'transform:none']]))
  const farol = FAROL_S + (corta ? sacude.replace('style="', `style="transform-origin:${f1(FAROL[0])}px ${f1(FAROL[1] - 8)}px;`) : sacude)

  // Indicador
  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const cifra = (y: number, i: 0 | 1, etiqueta: string, v: number | null, previo: number | null, funde: boolean) =>
    `<text x="14" y="${y}" class="et">${etiqueta}</text><text x="145" y="${y + 1}" class="va${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text x="145" y="${y + 1}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const tablas = `<path d="M12 114h136v18h-136z" ${enL('ti', v => { const n = (1 - v) * 5; return `transform:translateX(${f1(27 * Math.ceil(n - 1e-9) - 23 * (Math.ceil(n - 1e-9) - n) - 139)}px)` })}/>`
  // La ventana avanza y el forro se devuelve lo mismo: se descubre sin animar el recorte.
  const avance = (v: number) => f1(152 * (1 - v))
  const corre = (clase: string, signo: number) => {
    if (c !== cA) reglas.push(pasada(s.contextoMs, ahoraMs)(clase, `transform:translateX(${signo * avance(cA)}px)`))
    return `class="${clase}" style="transform:translateX(${signo * avance(c)}px)"`
  }
  const forro = `<g ${corre('ci', -1)}><g clip-path="url(#ventanaI)"><g ${corre('cj', 1)}>${MODELO.forro}</g></g></g>`
  const indicador =
    `<g class="ind">${CAJON}${MODELO.cuna}${MODELO.huesos}<g clip-path="url(#ventanaI)">${forro}</g>${MODELO.quilla}` +
    `${cifra(73, 0, etq.contexto, s.contexto, s.contextoTxt, fundeC)}${cifra(103, 1, etq.limite, s.limite, s.limiteTxt, fundeL)}${FONDO_IND}<g clip-path="url(#tablasI)" fill="#dcb374">${tablas}</g></g>`

  const balde = `<g transform="translate(${f1(AX - 41)} ${f1(AY)})">${BALDE}</g>`
  const clawd = balde + (s.clawd ? pintar(s, ahoraMs, ev, reglas) : '')
  const ayuda = s.clawd ? ayudar(s, ahoraMs, ev, reglas) : ''
  const defs =
    DEFS_FIJOS + DEFS_IND + (bota ? FLOTA : '') +
    (s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (brinda || iza ? DEFS_FIESTA : '') : '') +
    (ev === 'rayo' ? '<filter id="bp" x="-.2" y="-.2" width="1.4" height="1.4" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="4.5"/></filter>' : '') +
    (senal ? radial('senal', [[0, senal[0], 0.7], [0.1, senal[0], 0.4], [0.36, senal[0], 0.13], [0.7, senal[0], 0.03], [1, senal[0], 0]]) : '')
  const cuerpo = `${FIJO_CIELO}${COSTA_D}${banderas}${colgado}${polvareda}${FIJO_MURO_I}${MAR_D}${espejado}${bucle('rz', 9, 1.7, 0, RIZOS_D)}${ESTELAS}${oros}${olas}${FIJO_MURO_D}${FIJO_MUELLE}${pb}${sale}${FIJO_PIE}${APOYOS}${delante}${nuevo}${pe}${ESTACA_D}${botella}${champan}${halo}${LUCES_D}${motas}${luzSenal}${clawd}<g transform="translate(${f1(GATO_P[0])} ${f1(GATO_P[1])})">${gato}</g>${farol}${pila}${llamada}${ayuda}<rect x="-20" y="800" width="1640" height="220" fill="url(#pie)"/>${noche}${indicador}`

  return acortar(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${defs}${piezasDe(cuerpo)}</defs><style>
.vc{animation:vc ease-in-out infinite alternate}@keyframes vc{from{transform:rotate(-1.6deg)}to{transform:rotate(1.6deg)}}
.fl{animation:fl ease-in-out infinite alternate}@keyframes fl{from{transform:skewY(-3deg)}to{transform:skewY(4deg) scaleX(.94)}}

.rz{animation:rz ease-in-out infinite alternate}@keyframes rz{from{transform:translateX(-11px)}to{transform:translateX(11px)}}
.ra,.rb{animation:ra ease-in-out infinite alternate}@keyframes ra{from{opacity:.55;transform:translateX(-3px)}to{opacity:1;transform:translateX(3px)}}
.gc{animation:gc ease-in-out infinite alternate}@keyframes gc{from{transform:rotate(-7deg)}to{transform:rotate(9deg)}}
.lu{animation:lu ease-in-out infinite alternate}@keyframes lu{from{opacity:.8}to{opacity:1}}
.mt{opacity:0;animation:mt linear infinite}@keyframes mt{0%{opacity:0;transform:translateY(26px)}25%,60%{opacity:1}100%{opacity:0;transform:translate(9px,-46px)}}
.et{font:600 11px 'Trebuchet MS','Segoe UI',sans-serif;letter-spacing:1.3px;fill:#b9cfc6}.va{font:700 20px 'Trebuchet MS','Segoe UI',sans-serif;fill:#fdf3da;text-anchor:end}
${[...new Set(reglas)].join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>${cuerpo}</svg>`)
}
