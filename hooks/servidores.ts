import { AMBAR, azar, compacto, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unCompas, unidad, unionItems, type Compas, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, cuadrilla, DEFS_FIESTA, DEFS_SUENO, enFase, escala as escalaK, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, type Tarea } from './clawd.ts'

type P = [number, number]
const { r } = azar(5309)
const ent = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const n1 = (v: number) => Math.round(v * 10) / 10

// ---------- Cámara: metros a píxeles, con el punto de fuga en (VX, VY) y el ojo a OJO metros del piso ----------
const [F, VX, VY, OJO] = [1000, 800, 452, 1.35]
const px = (X: number, h: number, z: number): P => [VX + (F * X) / z, VY + (F * (OJO - h)) / z]
const poli = (...p: P[]) => 'M' + p.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L') + 'Z'
const linea = (...p: P[]) => 'M' + p.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')
const rc = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}z`
// Rectángulo sobre un plano X constante (la cara de una fila), sobre uno horizontal (piso, techo) y de frente.
const entero = (d: string) => d.replace(/\d+\.\d+/g, v => String(Math.round(+v)))
const cara = (X: number, z0: number, z1: number, h0: number, h1: number) => poli(px(X, h1, z0), px(X, h1, z1), px(X, h0, z1), px(X, h0, z0))
const losa = (h: number, X0: number, X1: number, z0: number, z1: number) => poli(px(X0, h, z0), px(X1, h, z0), px(X1, h, z1), px(X0, h, z1))
const frente = (z: number, X0: number, X1: number, h0: number, h1: number) => poli(px(X0, h1, z), px(X1, h1, z), px(X1, h0, z), px(X0, h0, z))
const mezcla = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const v = p(b)
  return '#' + p(a).map((q, i) => Math.round(q + (v[i]! - q) * Math.min(1, Math.max(0, k))).toString(16).padStart(2, '0')).join('')
}
const BRUMA = '#1d4552'
const lejos = (c: string, z: number) => mezcla(c, BRUMA, 1 - Math.exp(-Math.max(0, z - 3) / 11))
const p = (d: string, a: string) => (d ? `<path d="${compacto(d)}" ${a.startsWith('stroke') ? 'fill="none" ' : ''}${a}/>` : '')

// ---------- Filas de racks ----------
const ALTO = 2.25
const [HB, HT] = [0.14, 2.12]
const U = 0.047
const HONDO = 0.07
type Fila = { X: number; z: number[]; lado: -1 | 1 }
const IZQ: Fila = { X: -2.4, lado: -1, z: [3, 3.8, 4.6, 5.4, 6.2, 7, 7.8, 8.6, 9.4, 10.2, 11, 11.8, 12.6, 13.4, 14.2, 15, 15.8, 16.6, 17.4, 18.2, 19, 19.8, 20.6, 21.4, 22.2, 23, 23.8, 24.6, 25.4] }
const DER: Fila = { X: 3.55, lado: 1, z: [4.3, 5.1, 5.9, 6.7, 7.5, 9.7, 10.5, 11.3, 12.1, 12.9, 13.7, 14.5, 15.3, 16.1, 16.9, 17.7, 18.5, 19.3, 20.1, 20.9, 21.7, 22.5, 23.3, 24.1, 24.9, 25.4] }
const SALIDA = { z0: 8.42, z1: 9.58, h: 2.08 }
const CERCA = 6.3

const LED_C = ['#66ffa3', '#7fe6ff', '#ffb84d']
const CABLE_C = ['#3f8fe0', '#e8b52f', '#c4d6da', '#46b98a']
const TONOS = ['#437280', '#548793', '#345c69', '#1f3840']
const BLINK = [1.3, 1.9, 2.6, 3.4, 4.3]
const K_LED = 2.8

type Led = { x: number; y: number; l: number; c: number; g: number; extra: boolean }
type Eq = { alerta?: boolean; hoja?: [number, number]; s: 0 | 1 | 2; f: number; cuerpo: [string, string][]; luz: string; leds: Led[]; cables: [number, string][] }
const EQUIPOS: Eq[] = []

function equipar(f: Fila, k: number) {
  const z0 = f.z[k]! + 0.07
  const z1 = f.z[k]! + 0.73
  const X = f.X + f.lado * HONDO
  const cerca = f.z[k]! < CERCA
  const red = f === IZQ && k === 0
  const H = (u: number) => HB + 0.03 + u * U
  const total = Math.floor((HT - HB - 0.05) / U)
  const Z = (t: number) => z0 + (z1 - z0) * t
  const col = (c: string) => lejos(c, cerca ? 3 + Math.round((z0 - 3) / 1.6) * 1.8 : Math.round(z0 / 3) * 3.3)
  let cargaU = 0
  let parcheo = true
  while (cargaU < total) {
    const alto = cerca ? (red ? (!parcheo && r() < 0.62 ? 1 : 2) : [1, 1, 2, 2, 2, 4][ent(0, 5)]!) : ent(3, 5)
    const a = Math.min(alto, total - cargaU)
    const [h0, h1] = [H(cargaU) + 0.004, H(cargaU + a) - 0.004]
    const e: Eq = { alerta: f === IZQ && k === 2, s: f === IZQ ? 0 : 1, f: (cargaU + a / 2) / total + (r() - 0.5) * 0.035, cuerpo: [], luz: '', leds: [], cables: [] }
    const canto = px(f.X, 0, f.z[k]! + 0.065)[0] - f.lado * 3
    const asoma = (x: number) => f.lado * (x - canto) < 0
    const led = (t: number, h: number, c: number, g: number, extra = false) => {
      const [x, y] = px(X, h, Z(t))
      if (!asoma(x)) return
      e.leds.push({ x: Math.round(x) - 1, y: Math.round(y), l: cerca ? 2 : 1, c, g, extra })
    }
    const g = () => ent(0, BLINK.length - 1)
    const q = (t0: number, t1: number, a0: number, a1: number) => {
      const d = cara(X, Z(t0), Z(t1), h0 + (h1 - h0) * a0, h0 + (h1 - h0) * a1)
      return z0 > 5 ? entero(d) : d
    }
    if (!cerca) {
      if (r() < 0.86) {
        e.cuerpo.push([entero(q(0, 1, 0, 1)), col(TONOS[ent(0, 2)]!)])
        const n = z0 < 9 ? 2 : 1
        for (let i = 0; i < n; i++) led(0.15 + r() * 0.7, h0 + (h1 - h0) * r(), r() < 0.75 ? 0 : 1, r() < 0.4 ? -1 : g(), i > 0)
        if (r() < 0.5) e.luz += linea(px(X, h0 + 0.012, Z(0.25)), px(X, h0 + 0.012, Z(0.5 + r() * 0.4)))
      }
    } else if (red && a === 1 && !parcheo) {
      parcheo = true
      // Panel de parcheo: cordones de un solo color que caen parejos hacia el organizador lateral.
      e.cuerpo.push([q(0, 1, 0, 1), col(TONOS[3]!)], [q(0.05, 0.95, 0.25, 0.75), '#0a1215'])
      const c = [0, 0, 1, 2, 3][ent(0, 4)]!
      const n = ent(3, 5)
      for (const izq of [true, false]) for (let i = 0; i < n; i++) {
        const t = izq ? 0.17 + i * 0.075 : 0.83 - i * 0.075
        const fin = izq ? 0.05 : 0.95
        const cae = Math.min(0.045 + i * 0.022, h0 - HB - 0.06 + i * 0.004)
        const [A, B, C, D] = [px(X, h0 + 0.022, Z(t)), px(X, h0 - cae, Z(t)), px(X, h0 - cae, Z(t + (fin - t) * 0.35)), px(X, h0 - cae - 0.035, Z(fin))]
        e.cables.push([c, `M${n1(A[0])} ${n1(A[1])}C${[B, C, D].map(v => `${n1(v[0])} ${n1(v[1])}`).join(' ')}`])
      }
      for (let i = 0; i < 4; i++) if (r() < 0.6) led(0.55 + i * 0.1, h1 - 0.008, 0, g(), r() < 0.5)
    } else {
      parcheo = false
      e.cuerpo.push([q(0, 1, 0, 1), col(TONOS[ent(0, 2)]!)])
      const corte = 0.62 + r() * 0.2
      const filas = a > 2 ? 3 : 1
      const nb = a > 2 ? 5 : ent(4, 7)
      if (r() < 0.22 && a < 4) e.cuerpo.push([q(0.06, 0.84, 0.16, 0.84), '#131f24'])
      else {
        e.cuerpo.push([q(corte + 0.03, 0.96, 0.18, 0.82), '#131f24'])
        let d = ''
        for (let i = 0; i <= nb; i++) d += linea(px(X, h0 + (h1 - h0) * 0.1, Z(0.05 + ((corte - 0.05) * i) / nb)), px(X, h0 + (h1 - h0) * 0.9, Z(0.05 + ((corte - 0.05) * i) / nb)))
        for (let j = 1; j < filas; j++) d += linea(px(X, h0 + ((h1 - h0) * j) / filas, Z(0.05)), px(X, h0 + ((h1 - h0) * j) / filas, Z(corte)))
        if (z0 < 6) e.cuerpo.push([entero(d), 'junta'])
        for (let j = 0; j < filas; j++) for (let i = 0; i < nb; i++) if (r() < 0.32) led(0.05 + ((corte - 0.05) * (i + 0.75)) / nb, h0 + ((h1 - h0) * (j + 0.72)) / filas, r() < 0.9 ? 0 : 2, r() < 0.25 ? -1 : g(), r() < 0.35)
      }
      led(0.91, h0 + (h1 - h0) * 0.5, r() < 0.6 ? 0 : 1, -1)
      if (r() < 0.45) e.luz += linea(px(X, h0 + 0.012, Z(corte + 0.05)), px(X, h0 + 0.012, Z(0.88)))
    }
    if (e.cuerpo.length) EQUIPOS.push(e)
    cargaU += a
  }
}

// ---------- Núcleo de cómputo ----------
// Se proyecta con su propio centro: fuera del eje, un gran angular inclinaría las elipses.
const [CX, TZ] = [1362, 4.25]
const tq = (rad: number, ang: number, h: number): P => {
  const [x, y] = px(rad * Math.sin(ang), h, TZ - rad * Math.cos(ang))
  return [x + CX - VX, y]
}
const G = Math.PI / 180
const LADOS = 18
const PASO = 360 / LADOS
const [R_CUERPO, R_BANCA] = [0.52, 0.88]
const seVe = (rad: number, a: number) => TZ * Math.cos(a) > rad
const tope = (rad: number, a: number) => { const m = Math.acos(rad / TZ); return Math.max(-m, Math.min(m, a)) }
const sector = (rad: number, a: number, b: number, h0: number, h1: number, rad1 = rad, a0 = tope(rad, a), a1 = tope(rad, b)) => poli(tq(rad1, a0, h1), tq(rad1, a1, h1), tq(rad, a1, h0), tq(rad, a0, h0))
const CARAS = Array.from({ length: LADOS }, (_, i) => (i * PASO - 180) * G + (PASO / 2) * G).filter(a => seVe(R_CUERPO, a + (PASO / 2) * G))
// Luz fría de la fila izquierda y un canto tenue desde la derecha.
const luzEn = (a: number) => Math.max(0, Math.cos(a + 62 * G)) * 0.85 + Math.max(0, Math.cos(a - 75 * G)) * 0.3
const [M0, M1, FILAS_M] = [0.62, 2.0, 25]
const [PH0, PH1, PW] = [0.575, 0.905, 0.21]

CARAS.forEach((a0, cr) => {
  const am = a0 + (PASO / 2) * G
  if (Math.abs(am) > 66 * G) return
  const [vi, vd] = [tq(0.55, a0 + 3.8 * G, 1.35)[0] + 1.5, tq(0.55, a0 + (PASO - 3.8) * G, 1.35)[0] - 1.5]
  const desfase = (r() - 0.5) * 0.09
  for (let j = 0; j < FILAS_M; j++) {
    const dh = (M1 - M0) / FILAS_M
    const [h0, h1] = [M0 + j * dh + 0.006, M0 + (j + 1) * dh - 0.006]
    if (Math.abs(am) < 26 * G && h1 < PH1 + 0.01) continue
    const [b0, b1] = [a0 + 4.4 * G, a0 + (PASO - 4.4) * G]
    const e: Eq = { s: 2, hoja: [cr, j], f: (j + 0.5) / FILAS_M + desfase, cuerpo: [], luz: '', leds: [], cables: [] }
    const B = (t: number) => b0 + (b1 - b0) * t
    const largo = 0.35 + r() * 0.55
    const [A, D] = [tq(0.502, B(0.08), h0 + 0.012), tq(0.502, B(0.08 + largo * 0.84), h0 + 0.012)]
    const en = (x: number): P => [x, A[1] + ((D[1] - A[1]) * (x - A[0])) / (D[0] - A[0])]
    const [xa, xd] = [Math.max(A[0], vi), Math.min(D[0], vd)]
    if (xd - xa > 3) e.luz += linea(en(xa), en(xd))
    for (let i = 0; i < 2; i++) if (r() < 0.6) {
      const [x, y] = tq(0.502, B(0.6 + i * 0.2), h1 - 0.013)
      if (x < vi || x > vd) continue
      e.leds.push({ x: Math.round(x) - 1, y: Math.round(y), l: 2, c: r() < 0.8 ? 1 : 2, g: ent(0, 4), extra: r() < 0.4 })
    }
    EQUIPOS.push(e)
  }
})
IZQ.z.forEach((_, k) => k < 16 && equipar(IZQ, k))
// El núcleo tapa los racks 1 a 3 de la derecha: no llevan equipos.
DER.z.forEach((_, k) => {
  if (k === 2 || k === 3 || k >= 14) return
  const antes = EQUIPOS.length
  equipar(DER, k)
  if (k === 1) EQUIPOS.length = antes
})
const ARMADO = new Map(EQUIPOS.map((e, i) => [e, i]))
const vecinos = (l: Eq[]) => [...l].sort((a, b) => ARMADO.get(a)! - ARMADO.get(b)!)
EQUIPOS.sort((a, b) => a.f - b.f)

// ---------- Marcos de las filas ----------
const marcos = (f: Fila) => {
  const o = { vacio: '', hueco: '', canto: '', borde: '', zocalo: '', cabezal: '', luz: '', juntas: '' }
  for (const z of f.z) {
    const [a, b] = [z, z + 0.8]
    const red = (d: string) => (z > 9 ? entero(d) : d)
    if (z < 14) o.hueco += red(cara(f.X, a + 0.06, b - 0.06, HB, HT))
    if (z < 5.4) for (let h = HB + 0.12; h < HT; h += U * 3) o.vacio += linea(px(f.X + f.lado * HONDO, h, a + 0.07), px(f.X + f.lado * HONDO, h, b - 0.07))
    if (z < 12) o.canto += poli(px(f.X, HT, b - 0.06), px(f.X + f.lado * HONDO, HT, b - 0.06), px(f.X + f.lado * HONDO, HB, b - 0.06), px(f.X, HB, b - 0.06))
    o.borde += z > 9 ? cara(f.X, b - 0.065, b + 0.065, 0.03, ALTO) : cara(f.X, a, a + 0.065, 0.03, ALTO) + cara(f.X, b - 0.065, b, 0.03, ALTO)
    if (z < 9.5) o.juntas += linea(px(f.X, 0.03, a), px(f.X, ALTO, a))
    if (z < 8) o.luz += linea(px(f.X, 0.1, a + 0.064), px(f.X, HT, a + 0.064))
  }
  o.hueco += cara(f.X, 14, f.z.at(-1)! + 0.8, HB, HT)
  const tramos: [number, number][] = f === IZQ ? [[f.z[0]!, f.z.at(-1)! + 0.8]] : [[f.z[0]!, SALIDA.z0 - 0.12], [SALIDA.z1 + 0.12, f.z.at(-1)! + 0.8]]
  for (const [a, b] of tramos) {
    o.cabezal += cara(f.X, a, b, HT, ALTO)
    o.zocalo += cara(f.X, a, b, 0.03, HB)
  }
  return o
}
const [MI, MD] = [marcos(IZQ), marcos(DER)]
const MAZO_RED = p([0, 1, 2].map(i => { const z = 3.655 + i * 0.022; return linea(px(-2.44, HB, z), px(-2.44, HT, z)) }).join(''), 'stroke="#c4d6da" stroke-width="2.6"') + p([0, 1].map(i => { const z = 3.722 + i * 0.022; return linea(px(-2.44, HB, z), px(-2.44, HT, z)) }).join(''), 'stroke="#3f8fe0" stroke-width="2.6"') + p(Array.from({ length: 9 }, (_, i) => cara(-2.43, 3.64, 3.76, 0.3 + i * 0.22, 0.325 + i * 0.22)).join(''), 'fill="#0a1418"')
const PERNOS = p([3, 3.8, 4.6].map(z => linea(px(-2.4, 0.2, z + 0.033), px(-2.4, 2.08, z + 0.033)) + linea(px(-2.4, 0.2, z + 0.767), px(-2.4, 2.08, z + 0.767))).join(''), 'stroke="#071014" stroke-width="1.8" stroke-dasharray="2.4 8" stroke-opacity=".8"') + p([3, 3.8, 4.6, 5.4].map(z => cara(-2.4, z + 0.3, z + 0.5, 2.165, 2.205)).join(''), 'fill="#b9dbe4" fill-opacity=".5"')

// ---------- Luces: una barra por tramo sobre el cabezal de cada fila ----------
const TRAMOS: [Fila, number, number][] = [
  [IZQ, 3, 3.8], [IZQ, 3.8, 4.6], [IZQ, 4.6, 5.4], [IZQ, 5.4, 7], [IZQ, 7, 9.4], [IZQ, 9.4, 13.4], [IZQ, 13.4, 26.2],
  [DER, 4.3, 5.1], [DER, 5.1, 5.9], [DER, 5.9, 6.7], [DER, 6.7, 8.3], [DER, 9.7, 11.3], [DER, 11.3, 14.5], [DER, 14.5, 25.7],
]
const ORDEN_LUZ = [1, 8, 11, 3, 5, 7, 0, 12, 4, 9, 2, 13, 6, 10]
const barraLuz = ([f, a, b]: (typeof TRAMOS)[number], m: number) => cara(f.X - f.lado * 0.05, a + m, b - m, 2.29, 2.325)
const LUZ_FIJA = p(TRAMOS.map(t => cara(t[0].X - t[0].lado * 0.05, t[1] + 0.03, t[2] - 0.03, 2.24, 2.35)).join(''), 'fill="#0e191d"') + p(TRAMOS.map(t => barraLuz(t, 0.05)).join(''), 'fill="#2a3d44"')
// Degradado del baño de luz: nace en el cabezal del tramo y se pierde hacia el zócalo.
const LAVADO = TRAMOS.map(([f, a, b], i) => {
  const m = (a + b) / 2
  const [A, B, C] = [px(f.X, HT + 0.1, a), px(f.X, HT + 0.1, b), px(f.X, HT + 0.1, m)]
  const l = Math.hypot(B[0] - A[0], B[1] - A[1])
  const [nx, ny] = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l].map(v => v * Math.sign(B[0] - A[0])) as P
  const D = (F * 1.75) / m
  return `<linearGradient id="l${i}" href="#lw" x1="${n1(C[0])}" y1="${n1(C[1])}" x2="${n1(C[0] + nx * D * ny)}" y2="${n1(C[1] + ny * D * ny)}"/>`
}).join('')
const lavado = (i: number) => p(cara(TRAMOS[i]![0].X, TRAMOS[i]![1], TRAMOS[i]![2], 0.03, ALTO), `fill="url(#l${i})"`)
const barra = (i: number) => {
  const [f, a, b] = TRAMOS[i]!
  const X = f.X - f.lado * 0.05
  return p(linea(px(X, 2.305, a + 0.09), px(X, 2.305, b - 0.09)), `stroke="#8fe4ff" stroke-width="${n1(84 / a)}" stroke-linecap="round"`)
}
const barras = (l: number[]) => (l.length ? `<g filter="url(#dif3)" opacity=".8">${l.map(barra).join('')}</g>${p(l.map(i => barraLuz(TRAMOS[i]!, 0.05)).join(''), 'fill="#f1fcff"')}` : '')

// ---------- Techo ----------
const ZF = 26.2
const TECHO = 3.3
const vigas = [2.6, 3.5, 4.6, 5.9, 7.6, 9.8, 12.6]
const bandeja = (X0: number, X1: number, h: number, za: number, zb: number) => {
  let d = ''
  for (let z = za; z < Math.min(zb, 9); z += 0.3) d += losa(h, X0, X1, z, z + 0.04)
  return d
}
const largo = (X: number, h: number, za: number, zb = ZF) => linea(px(X, h, za), px(X, h, zb))
const TECHO_SVG =
  p(losa(TECHO, -2.4, 3.55, 1.9, ZF), 'fill="url(#techo)"') +
  p(vigas.map(z => frente(z, -2.4, 3.55, TECHO - 0.14, TECHO) + losa(TECHO - 0.14, -2.4, 3.55, z, z + 0.12)).join(''), 'fill="#0a161a"') +
  p(poli(px(IZQ.X, 3.3, 1.8), px(IZQ.X, 3.3, ZF), px(IZQ.X, ALTO, ZF), px(IZQ.X, ALTO, 1.8)), 'fill="url(#muroI)"') +
  p(poli(px(DER.X, 3.3, 3), px(DER.X, 3.3, ZF), px(DER.X, ALTO, ZF), px(DER.X, ALTO, 3)), 'fill="url(#muroD)"') +
  // Ducto de aire: una caja que corre por el centro del techo.
  p(losa(2.95, -0.35, 0.65, 2, ZF), 'fill="url(#ducto)"') + p(cara(0.65, 2, ZF, 2.95, 3.3), 'fill="#142830"') + p(cara(-0.35, 2, ZF, 2.95, 3.3), 'fill="#1b343d"') +
  p([3.2, 4.4, 6, 8.2, 11.5].map(z => losa(2.95, -0.37, 0.67, z, z + 0.05)).join(''), 'fill="#0c1a1f"')
const BANDEJA_I =
  p(losa(2.72, -2.2, -1.72, 2.4, ZF), 'fill="url(#muroI)"') +
  CABLE_C.slice(0, 3).map((c, i) => p([0, 1, 2].map(j => largo(-2.1 + i * 0.11 + j * 0.032, 2.73, 2.4)).join(''), `stroke="${mezcla(c, '#0b171b', 0.45)}" stroke-width="2.2"`)).join('') +
  p(bandeja(-2.2, -1.72, 2.72, 2.4, 9), 'fill="#2b3f47"') + p(cara(-1.72, 2.4, ZF, 2.7, 2.79), 'fill="url(#mic)"')
const BAJADAS =
  p([4.2, 5.8].map(z => { const [A, B, C, D] = [px(-1.58, 2.6, z), px(-1.95, 2.62, z), px(-2.3, 2.62, z), px(-2.44, 2.34, z)]; return `M${A.map(n1).join(' ')}C${[B, C, D].map(v => v.map(n1).join(' ')).join(' ')}` }).join(''), 'stroke="#8c6717" stroke-width="13"') +
  p([4.2, 5.8].map(z => { const [A, B, C, D] = [px(-1.58, 2.615, z), px(-1.95, 2.635, z), px(-2.3, 2.635, z), px(-2.43, 2.34, z)]; return `M${A.map(n1).join(' ')}C${[B, C, D].map(v => v.map(n1).join(' ')).join(' ')}` }).join(''), 'stroke="#d9a92f" stroke-width="7"')
const FIBRA =
  p(losa(2.58, -1.64, -1.54, 2.3, ZF), 'fill="url(#fibraB)"') + p(cara(-1.54, 2.3, ZF, 2.58, 2.65), 'fill="url(#fibra)"') + p([2.9, 3.7, 4.7, 6, 7.8].map(z => cara(-1.535, z, z + 0.07, 2.57, 2.66) + losa(2.575, -1.645, -1.535, z, z + 0.07)).join(''), 'fill="#6d4f10"')

// ---------- Fondo del pasillo ----------
const FONDO = p(frente(ZF, -2.4, 3.55, 0, 3.3), 'fill="url(#fondo)"') + p(frente(ZF, -2.4, 3.55, 2.62, 3.3) + frente(ZF, -2.4, 3.55, 0, 0.16) + [-2.4, -1.25, -0.1, 0.5, 1.1, 2.25, 3.4].map(X => frente(ZF, X, X + 0.12, 0, 2.7)).join('') + frente(ZF, -0.1, 1.2, 2.1, 2.22), 'fill="#2f6675"') + p(frente(ZF, 0.38, 0.44, 0.9, 1.3) + frente(ZF, 0.68, 0.74, 0.9, 1.3), 'fill="#dff8ff"')

// ---------- Piso ----------
const JUNTA_X = Array.from({ length: 16 }, (_, i) => -3.6 + i * 0.6)
const JUNTA_Z = Array.from({ length: 19 }, (_, i) => 2.4 + i * 0.6)
const JUNTAS =
  p(JUNTA_X.map(X => largo(X, 0, 2.2, 13)).join(''), 'stroke="url(#junta)" stroke-width="1.4"') +
  p(JUNTA_Z.filter(z => z < 5).map(z => linea(px(-2.4, 0, z), px(3.55, 0, z))).join(''), 'stroke="#04090b" stroke-opacity=".62" stroke-width="1.6"') +
  p(JUNTA_Z.filter(z => z >= 5).map(z => linea(px(-2.4, 0, z), px(3.55, 0, z))).join(''), 'stroke="#04090b" stroke-opacity=".34"')
// Baldosas ranuradas por las que sale el aire frío.
const REJILLAS = [3, 3.6, 4.8, 5.4, 6.6].map(z => ({ z, X: -1.8 }))
const REJILLA_SVG =
  p(REJILLAS.map(q => losa(0, q.X + 0.04, q.X + 0.56, q.z + 0.04, q.z + 0.56)).join(''), 'fill="#0b181c" fill-opacity=".8"') +
  p(REJILLAS.flatMap(q => Array.from({ length: 12 }, (_, i) => losa(0, q.X + 0.075 + i * 0.039, q.X + 0.09 + i * 0.039, q.z + 0.07, q.z + 0.53))).join(''), 'fill="#6fb4c6" fill-opacity=".42"')
const NEBLINA = [[470, 652, 190, 30], [395, 742, 200, 36], [640, 570, 150, 22], [1000, 590, 170, 26], [1110, 676, 170, 34], [250, 860, 230, 40]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="url(#frio)"/>`).reduce<[string, string]>(([a, b], n, i) => (i % 2 ? [a, b + n] : [a + n, b]), ['', ''])
const reflejo = (X: number, lado: number) => `matrix(1 ${n3((lado * 2 * OJO) / X)} 0 -1 0 ${n1(2 * VY - (lado * 2 * OJO * VX) / X)})`
function n3(v: number) { return +v.toFixed(4) }
const ESPEJO = [reflejo(2.4, -1), reflejo(3.55, 1)]

// ---------- Puerta de salida, en la fila derecha ----------
const Dz = SALIDA
const dc = (a: number, b: number, h0: number, h1: number, X = 3.6) => cara(X, a, b, h0, h1)
const PUERTA_VANO =
  p(dc(8.3, 9.7, 0, ALTO, 3.55), 'fill="#132a32"') + p(dc(Dz.z0, Dz.z1, 0, Dz.h), 'fill="#0a161a"')
const PUERTA_HOJA =
  p(dc(Dz.z0 + 0.05, Dz.z1 - 0.05, 0.02, Dz.h - 0.05), 'fill="url(#hoja)"') + p(dc(Dz.z0 + 0.18, Dz.z0 + 0.5, 0.95, 1.8), 'fill="#bfe9f5" fill-opacity=".3"') +
  p(dc(Dz.z0 + 0.12, Dz.z1 - 0.12, 0.98, 1.03), 'fill="#54737d"')
const PUERTA_SENAL =
  p(dc(Dz.z0 + 0.25, Dz.z1 - 0.25, 2.24, 2.48, 3.5), 'fill="#0c1a1f"') + p(dc(Dz.z0 + 0.29, Dz.z1 - 0.29, 2.27, 2.45, 3.49), 'fill="#35dc80"') + p(poli(px(3.49, 2.38, 8.86), px(3.49, 2.38, 9.0), px(3.49, 2.43, 9.0), px(3.49, 2.36, 9.12), px(3.49, 2.29, 9.0), px(3.49, 2.34, 9.0), px(3.49, 2.34, 8.86)), 'fill="#e6fff0"')

// ---------- Núcleo ----------
// Un arco horizontal del núcleo como curvas cúbicas, con las tangentes de la proyección.
const arco = (rad: number, a0: number, a1: number, h: number, n = 4) => {
  const v = ([x, y]: P) => `${n1(x)} ${n1(y)}`
  const paso = (a1 - a0) / n
  const tan = (a: number): P => { const [A, B] = [tq(rad, a - 1e-3, h), tq(rad, a + 1e-3, h)]; return [((B[0] - A[0]) * paso) / 6e-3, ((B[1] - A[1]) * paso) / 6e-3] }
  const suma = (A: P, B: P, k: number): P => [A[0] + B[0] * k, A[1] + B[1] * k]
  const tramos = Array.from({ length: n }, (_, i) => { const [a, b] = [a0 + i * paso, a0 + (i + 1) * paso]; return `C${v(suma(tq(rad, a, h), tan(a), 1))} ${v(suma(tq(rad, b, h), tan(b), -1))} ${v(tq(rad, b, h))}` })
  return { ini: v(tq(rad, a0, h)), curva: tramos.join('') }
}
const trazaArco = (rad: number, a0: number, a1: number, h: number, n = 4) => { const { ini, curva } = arco(rad, a0, a1, h, n); return `M${ini}${curva}` }
const cinta = (rad: number, h0: number, h1: number, rad1: number, a0: number, a1: number, b0: number, b1: number, n = 4) => { const abajo = arco(rad, b1, b0, h0, n); return `${trazaArco(rad1, a0, a1, h1, n)}L${abajo.ini}${abajo.curva}Z` }
const [VI, VD] = [-80 * G, 80 * G]
const faja = (rad: number, h0: number, h1: number, rad1 = rad) => cinta(rad, h0, h1, rad1, VI, VD, VI, VD)
const disco = (rad: number, h: number) => trazaArco(rad, 0, 2 * Math.PI, h, 8) + 'Z'
const porCara = (rad: number, h0: number, h1: number, osc: string, cla: string) =>
  CARAS.map(a => p(sector(rad, a, a + PASO * G, h0, h1), `fill="${mezcla(osc, cla, luzEn(a + (PASO / 2) * G))}"`)).join('')
const cilindro = (id: string, osc: string, cla: string) => `<linearGradient id="${id}">${[-1, -0.85, -0.6, -0.3, 0, 0.35, 0.7, 0.92, 1].map(u => `<stop offset="${n3((u + 1) / 2)}" stop-color="${mezcla(osc, cla, luzEn(Math.asin(u)))}"/>`).join('')}</linearGradient>`
const ALETAS = CARAS.flatMap((a, i) => (i === CARAS.length - 1 ? [a, a + PASO * G] : [a])).map(a => {
  const k = luzEn(a)
  return p(sector(0.55, a - 3.6 * G, a + 1.2 * G, 0.622, 2.03), `fill="${mezcla('#1f3a43', '#c4e9f2', k)}"`) + p(sector(0.55, a + 1.2 * G, a + 3.6 * G, 0.622, 2.03), `fill="${mezcla('#12262d', '#6a98a5', k)}"`)
}).join('')
const SILUETA = faja(0.6, 2.0, 2.2, 0.58) + faja(0.55, 0.46, 2.0) + disco(R_BANCA, 0.455) + faja(R_BANCA, 0.36, 0.455) + faja(0.76, 0, 0.36)
const SOMBRA_NUCLEO = p(disco(1.12, 0), 'fill="#010405" fill-opacity=".55" filter="url(#dif2)"')
const CINTURA = p(faja(0.57, 0.456, 0.62), 'fill="url(#cil)"') + p([-60, -30, 30, 60].map(a => linea(tq(0.571, a * G, 0.46), tq(0.571, a * G, 0.6))).join(''), 'stroke="#0a171c" stroke-width="1.6" stroke-opacity=".6"') + p(disco(0.57, 0.62), 'fill="#7ba9b6"') + p(disco(0.53, 0.621), 'fill="#0a171c"')
const NUCLEO_FONDO = porCara(R_CUERPO - 0.03, 0.62, 2.05, '#0a1418', '#16272d')
const BANCA =
  p(faja(0.77, -0.012, 0.02), 'fill="#020608"') + p(faja(0.76, 0, 0.36), 'fill="url(#cilO)"') + p(faja(0.76, 0.2, 0.36), 'fill="url(#bajoB)"') +
  p([-60, -36, -12, 12, 36, 60].map(a => linea(tq(0.762, a * G, 0), tq(0.762, a * G, 0.33))).join(''), 'stroke="#050c0f" stroke-width="2.4"') +
  p([-48, 0, 48].map(a => [0.15, 0.18, 0.21, 0.24, 0.27].map(h => trazaArco(0.764, (a - 7) * G, (a + 7) * G, h, 1)).join('')).join(''), 'stroke="#04090b" stroke-width="3"') +
  p(faja(0.86, 0.335, 0.365), 'fill="#04090b"') + p(faja(R_BANCA, 0.36, 0.455), 'fill="url(#cil)"') + p([-64, -40, -20, 0, 20, 40, 64].map(a => linea(tq(R_BANCA, a * G, 0.365), tq(R_BANCA, a * G, 0.45))).join(''), 'stroke="#0a171c" stroke-width="1.6" stroke-opacity=".7"') +
  p(disco(R_BANCA, 0.455), 'fill="url(#banca)"') + p(trazaArco(R_BANCA, VI, VD, 0.455), 'stroke="#d9f6fd" stroke-width="1.8" stroke-opacity=".55"')
const NUCLEO_FRENTE =
  ALETAS +
  p(faja(0.6, 2.02, 2.2, 0.58), 'fill="url(#cil)"') + p(faja(0.602, 2.0, 2.03), 'fill="#0b161a"')
const ANILLO = (c: string, w = 3) => p(trazaArco(0.604, VI, VD, 2.045), `stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`)
const ALTO_M = (M1 - M0) / FILAS_M
const RANURAS = p(CARAS.filter(a => Math.abs(a + (PASO / 2) * G) < 66 * G).map(a => Array.from({ length: FILAS_M + 1 }, (_, j) => linea(tq(0.503, a + 4 * G, M0 + j * ALTO_M), tq(0.503, a + (PASO - 4) * G, M0 + j * ALTO_M))).join('')).join(''), 'stroke="#071115" stroke-width="2.8"')
const columnas = (lista: Eq[]) => CARAS.map((a, i) => {
  const js = lista.flatMap(e => (e.hoja?.[0] === i ? [e.hoja[1]] : []))
  return js.length ? p(sector(0.5, a + 4.4 * G, a + (PASO - 4.4) * G, M0 + Math.min(...js) * ALTO_M, M0 + (Math.max(...js) + 1) * ALTO_M), `fill="${mezcla('#1f3f49', '#5f9aa8', luzEn(a + (PASO / 2) * G))}"`) : ''
}).join('')
const LAMPARA: P = tq(0.592, 0, 2.115)
const CORONA = `<circle cx="${CX}" cy="${n1(LAMPARA[1])}" r="10" fill="#22363e"/><circle cx="${CX}" cy="${n1(LAMPARA[1])}" r="7.4" fill="#4a3413"/><path d="M${CX - 4.6} ${n1(LAMPARA[1] - 2)}a5.400 5.400 0 0 1 6-3.400" fill="none" stroke="#b08a52" stroke-width="1.4" stroke-linecap="round"/>` + p(CARAS.filter(a => Math.abs(a + 10 * G) < 60 * G && Math.abs(a + 10 * G) > 5 * G).map(a => [0.06, 0.09, 0.12].map(h => linea(tq(0.592, a + 5 * G, 2.03 + h), tq(0.592, a + 15 * G, 2.03 + h))).join('')).join(''), 'stroke="#0c191e" stroke-width="2.6" stroke-opacity=".75"') + p(trazaArco(0.582, VI, VD, 2.198), 'stroke="#e6fbff" stroke-width="1.6" stroke-opacity=".5"')
const PIE_NUCLEO = p(disco(0.7, 0.456), 'fill="#04090b" fill-opacity=".5" filter="url(#dif)"')
const FILO_BANCA = (c: string) => p(trazaArco(0.883, VI, VD, 0.372), `stroke="${c}" stroke-width="2.4" stroke-linejoin="round"`)
const REFLEJO_NUCLEO = `<g filter="url(#dif)" opacity=".36">${p(disco(R_BANCA, -0.36), 'fill="#16323b"')}${p(faja(0.76, -0.36, 0), 'fill="url(#cilO)"')}${p(faja(R_BANCA, -0.455, -0.36), 'fill="url(#cil)"')}${p(trazaArco(0.883, VI, VD, -0.372), 'stroke="#8fe8ff" stroke-width="4"')}</g>`

// Mazos que bajan de la bandeja del techo a la corona del núcleo, peinados en paralelo.
const MAZOS = [
  { c: 1, n: 5, a: -46, X: 1.62, z: 4.5, w: 3 },
  { c: 0, n: 6, a: -14, X: 1.75, z: 4.2, w: 3 },
  { c: 2, n: 5, a: 18, X: 1.88, z: 3.9, w: 3 },
]
const puntosMazo = (m: (typeof MAZOS)[number], s: number): [P, P, P, P] => [tq(0.42, (m.a + s * 4.2) * G, 2.2), tq(0.42, (m.a + s * 4.2) * G, 2.62), px(m.X + 0.28 + s * 0.035, 2.8, m.z), px(m.X + s * 0.035, 2.86, m.z)]
const CABLES = MAZOS.map(m => {
  let d = ''
  let peine = ''
  for (let i = 0; i < m.n; i++) {
    const s = i - (m.n - 1) / 2
    const [A, B, C, D] = puntosMazo(m, s)
    d += `M${n1(A[0])} ${n1(A[1])}C${n1(B[0])} ${n1(B[1])} ${n1(C[0])} ${n1(C[1])} ${n1(D[0])} ${n1(D[1])}`
  }
  const q = [tq(0.42, (m.a - 12) * G, 2.33), tq(0.42, (m.a + 12) * G, 2.33)]
  peine = linea(q[0]!, q[1]!)
  return `<defs><path id="mz${m.c}" d="${compacto(d)}" fill="none"/></defs><use href="#mz${m.c}" stroke="${mezcla(CABLE_C[m.c]!, '#0b171b', 0.35)}" stroke-width="${m.w + 1.6}"/><use href="#mz${m.c}" stroke="${CABLE_C[m.c]}" stroke-width="${m.w - 0.8}"/>` + p(peine, 'stroke="#0a1418" stroke-width="5" stroke-linecap="round"')
}).join('')
const BANDEJA_D = p(losa(2.86, 1.5, 2.06, 2.4, ZF), 'fill="url(#muroD)"') + p(losa(2.86, 2.0, 2.06, 2.4, ZF), 'fill="#2f4a54"') + p(bandeja(1.5, 2.02, 2.86, 2.4, 9), 'fill="#2b3f47"') + p(cara(1.5, 2.4, ZF, 2.85, 2.94), 'fill="url(#mdc)"')

// Pantalla del núcleo, de frente a la cámara sobre la banca.
const PANT = (() => {
  return (u: number, h: number, sale = 0): P => {
    const [x, y] = px(u, h, TZ - 0.585 - sale)
    return [x + CX - VX, y]
  }
})()
const pq = (u0: number, u1: number, h0: number, h1: number, sale = 0) => poli(PANT(u0, h1, sale), PANT(u1, h1, sale), PANT(u1, h0, sale), PANT(u0, h0, sale))
const PANTALLA_MARCO = p(pq(-PW, PW, PH0, PH1 + 0.012), 'fill="#6d8d97"') + p(pq(-PW, PW, PH0, PH1, 0.02), 'fill="#1d3037"') + p(pq(-PW + 0.02, PW - 0.02, PH0 + 0.028, PH1 - 0.022, 0.02), 'fill="#04110d"')
const PC = PANT(-PW + 0.026, PH1 - 0.028, 0.02)
const PE = PANT(PW - 0.026, PH1 - 0.028, 0.02)
const PF = PANT(-PW + 0.026, PH0 + 0.034, 0.02)
// El texto vive en una hoja de 100 x 73 que se lleva a la pantalla.
const HOJA = `matrix(${[(PE[0] - PC[0]) / 100, (PE[1] - PC[1]) / 100, (PF[0] - PC[0]) / 73, (PF[1] - PC[1]) / 73].map(n3).join(' ')} ${n1(PC[0])} ${n1(PC[1])})`
const LINEAS = Array.from({ length: 12 }, () => {
  const out: [number, number, boolean][] = []
  let x = ent(0, 2) * 5
  const tenue = r() < 0.4
  for (let q = ent(1, 4); q > 0; q--) {
    const w = 6 + r() * 20
    if (x + w > 96) break
    out.push([x, w, tenue])
    x += w + 4
  }
  return out
})
const bloque = (tenue: boolean, y: number) => LINEAS.map((l, i) => l.filter(q => q[2] === tenue).map(([x, w]) => rc(x + 2, y + 3 + i * 6, w, 3)).join('')).join('')
const TEXTO = [false, true].map(t => p([0, 72].map(o => bloque(t, o)).join(''), `fill="${t ? '#4fc78a' : '#9dffc8'}"`)).join('')

// ---------- Letrero: un gabinete bajo con dos medidores atornillados ----------
const IND_ALTO = 134
const ESQUINA = esquina('ind', IND_ALTO)
const MUEBLE =
  // Tapa y costado hacia el punto de fuga.
  `<path d="M0 0L70-34H256L204 0Z" fill="url(#tapa)"/><path d="M204 0L256-34V220H204Z" fill="url(#costado)"/>` +
  `<path d="M30-9H200M44-16H211M58-23H222" stroke="#0a1418" stroke-width="2.4" stroke-opacity=".7"/>` +
  `<path d="M0 0H204V220H0Z" fill="#0b1418"/><path d="M0 0H204V5H0Z" fill="#6f8b95"/><path d="M0 0H13V220H0zM191 0H204V220H191z" fill="url(#parante)"/>` +
  `<path d="M4 12V220M200 12V220" stroke="#0a1317" stroke-width="2.4" stroke-dasharray="2.6 6"/>` +
  [10, 65].map(y => `<path d="M8 ${y}H196V${y + 52}H8Z" fill="url(#placa)"/><path d="M8 ${y}H196V${y + 1.4}H8Z" fill="#a9c3cb" fill-opacity=".55"/><path d="M8 ${y + 50.4}H196V${y + 52}H8Z" fill="#070d10" fill-opacity=".6"/><rect x="25" y="${y + 6}" width="154" height="40" rx="3" fill="#050d0f"/><path d="M25 ${y + 45}H179" stroke="#9db8c0" stroke-opacity=".28"/><g fill="#0a1215"><circle cx="13.5" cy="${y + 7}" r="2.3"/><circle cx="13.5" cy="${y + 45}" r="2.3"/><circle cx="190.5" cy="${y + 7}" r="2.3"/><circle cx="190.5" cy="${y + 45}" r="2.3"/></g><path d="M16 ${y + 16}v20M188 ${y + 16}v20" stroke="#0a1215" stroke-width="5.4" stroke-linecap="round"/><path d="M15.4 ${y + 16}v20M187.4 ${y + 16}v20" stroke="#8ba6af" stroke-width="2.6" stroke-linecap="round"/>`).join('') +
  `<path d="M8 120H196V220H8Z" fill="#22333a"/><path d="M8 120H196V121.4H8Z" fill="#8aa5ae" fill-opacity=".45"/><path d="${Array.from({ length: 12 }, (_, i) => `M22 ${128 + i * 7}H182`).join('')}" stroke="#070d10" stroke-width="3.4"/>`

// ---------- Clawd en la banca ----------
const KU = 3.2
const RB = 0.74
const banca = (grados: number): P => tq(RB, grados * G, 0.455).map(Math.round) as P
const PUESTO = banca(-30)
const TECLA = (a: number, b: number, ra: number, rb: number) => poli(tq(ra, a * G, 0.47), tq(ra, b * G, 0.47), tq(rb, b * G, 0.47), tq(rb, a * G, 0.47))
const TECLADO =
  p(poli(tq(0.67, -13 * G, 0.455), tq(0.67, 13 * G, 0.455), tq(0.835, 11 * G, 0.455), tq(0.835, -11 * G, 0.455)), 'fill="#04090b" fill-opacity=".5"') +
  p(cinta(0.82, 0.47, 0.47, 0.68, -12 * G, 12 * G, -10.4 * G, 10.4 * G, 1), 'fill="#1b2e36"') + p(cinta(0.82, 0.457, 0.47, 0.82, -10.4 * G, 10.4 * G, -10.4 * G, 10.4 * G, 1), 'fill="#0a1519"') +
  p([0, 1, 2].map(f => Array.from({ length: 9 }, (_, i) => TECLA(-10 + i * 2.25, -8.2 + i * 2.25, 0.695 + f * 0.04, 0.725 + f * 0.04)).join('')).join(''), 'fill="#7fa3ae"')
const D_TAREA = 10
const PASEO: [number, number, number][] = [[0, -30, 1], [0.08, -30, 1], [0.13, -20, 1], [0.18, -9, 1], [0.24, -9, 1], [0.28, -3, 1], [0.35, -3, 1], [0.4, 5, 1], [0.48, 5, -1], [0.52, 0, -1], [0.58, 0, -1], [0.62, -7, -1], [0.7, -7, 1], [0.74, 3, 1], [0.81, 3, -1], [0.85, -9, -1], [0.9, -20, -1], [0.95, -30, -1], [0.97, -30, 1], [1, -30, 1]]
const TAREA = recorrido('kt', PASEO.map(([t, g, m]) => [t, ...banca(g), m] as [number, number, number, number]), D_TAREA)
const CSS_TECLEA = `.ktg{animation:ktg ${D_TAREA}s steps(1) infinite}@keyframes ktg{0%{opacity:0}18%{opacity:1}85%,100%{opacity:0}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      reglas.push(CSS_FIESTA)
      return `<g class="kxh ${compas.en('kxh')}">${html}</g><g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
    }
    if (ev === 'rayo') {
      reglas.push(CSS_TROPIEZO)
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>` + [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#a9cbd4"/></g>`).join('')
    }
    return html
  }
  if (enTarea(s)) {
    reglas.push(TAREA.css + CSS_TECLEA, `[class^=kt]{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="ktg" fill="#9dffc8"><path class="kw1" d="M2 10h3v.7H2zm10 0h3v.7h-3z"/><path class="kw2" opacity="0" d="M3 10h3v.7H3zm8 0h3v.7h-3z"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    return `<g transform="translate(${PUESTO[0]} ${PUESTO[1]})"><g class="kt">${escalaK(KU, sombra())}${evento(escalaK(KU, cuerpo))}</g></g>`
  }
  const vuelta = s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), PUESTO, s.tareaMs, ahoraMs) : null
  if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    return figura(PUESTO, `${escalaK(KU, sombra())}${evento(escalaK(KU, sprite({ anda: vuelta.restante, mira: -1 })))}`, 'kv')
  }
  if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
  reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
  const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="-1"/></g>`
  const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
  const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
  return figura(PUESTO, `${escalaK(KU, sombra())}${evento(escalaK(KU, `${patas}${respira}${s.espera ? GLOBO : ''}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`)
}

// ---------- Ayudantes: devanan fibra, cambian una unidad del zócalo y prueban un cable ----------
const KUA = 2.3
const ENTRADA = 1690
const CARRETE = (gira = '') =>
  `<path d="M-10 1.4L-15.6 11H-14L-10 4.4L-6 11H-4.4Z" fill="#2b383e"/><g${gira}><circle cx="-10" cy="2.4" r="7.2" fill="#5d7079"/><circle cx="-10" cy="2.4" r="5.9" fill="#e0a92a"/><path d="M-15.2-.4A5.9 5.9 0 0 0-4.8-.4A5 5 0 0 1-15.2-.4Z" fill="#b07d14"/><path d="M-10.8-4.8h1.6V9.6h-1.6zM-17.2 1.6V3.2H-2.8V1.6z" fill="#7f949d"/><circle cx="-10" cy="2.4" r="1.7" fill="#1a2529"/></g>`
const UNIDAD = (luz: string) =>
  `<path d="M-3-4.4H20V-.2H-3Z" fill="#4c5d64"/><path d="M-3-4.4H20V-3.7H-3Z" fill="#8fa3ab"/><path d="M-1.4-3h2.6v2h-2.6zM2-3h2.6v2H2zM5.4-3H8v2H5.4zM8.8-3h2.6v2H8.8z" fill="#1b272c"/><path d="M13-2.6h1.6v1.2H13zM16.4-2.6H18v1.2h-1.6z" fill="${luz}"/>`
const ROLLO = '<path d="M-14 9C-14 5.8-5 5.8-5 9C-5 12-14 12-14 9ZM-12.4 8.6C-12.4 10-6.6 10-6.6 8.6C-6.6 7.4-12.4 7.4-12.4 8.6Z" fill="#3f86d8" fill-rule="evenodd"/><path d="M-14 9C-13.4 10.8-5.6 10.8-5 9C-5 12-14 12-14 9Z" fill="#275a9b"/>'
const TAREAS: Tarea[] = [
  {
    sitio: [1222, 866],
    ciclo: 3.2,
    cabeza: [18.5, -11.4],
    carga: CARRETE(),
    faena: `<path d="M7 8C11 10 13 11.4 21 10.4" fill="none" stroke="#e0a92a" stroke-width=".9"/><path d="M20 9.6C20 7 31 7 31 9.6C31 12.2 20 12.2 20 9.6ZM22.4 9.3C22.4 10.5 28.6 10.5 28.6 9.3C28.6 8.3 22.4 8.3 22.4 9.3Z" fill="#e0a92a" fill-rule="evenodd"/><path d="M20 9.6C21 11.2 30 11.2 31 9.6C31 12.2 20 12.2 20 9.6Z" fill="#a87610"/>${CARRETE(' class="wa yb0"')}`,
    mano: '',
    efecto: '<path class="wb yb0" d="M-10.4-3.4L1.4 5" stroke="#ffc94d" stroke-width=".9" stroke-linecap="round"/>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,6%,50%,56%,100%{transform:none}14%,64%{transform:translateX(-1.6px)rotate(-7deg)}34%,84%{transform:translateX(1.8px)rotate(8deg)}}.wa{animation-name:wa;transform-origin:-10px 2.4px}@keyframes wa{0%,14%{transform:none}38%,64%{transform:rotate(180deg)}88%,100%{transform:rotate(360deg)}}.wb{animation-name:wb;transform-origin:-10.4px -3.4px}@keyframes wb{0%,6%,50%,56%,100%{transform:none}14%,64%{transform:rotate(3deg)scale(.86)}34%,84%{transform:rotate(-7deg)scale(1.13)}}',
  },
  {
    sitio: [CX, 872],
    ciclo: 5.6,
    faena: `<g class="wc yb1" opacity="0"><g transform="translate(.6 -10.6)scale(.93)">${UNIDAD('#66ffa3')}</g></g>`,
    mano: `<g class="wd yb1"><g id="yt1">${UNIDAD('#ffb347')}</g></g>`,
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,6%,94%,100%{transform:none}12%{transform:scale(1.05,.88)}20%,30%{transform:translateY(-3.4px)scale(.97,1.06)}38%{transform:none}46%{transform:rotate(-5deg)}56%{transform:rotate(5deg)}62%{transform:scale(1.05,.88)}68%,76%{transform:translateY(-3.4px)scale(.97,1.06)}86%{transform:scale(1.05,.9)}}.wc{animation-name:wc}@keyframes wc{0%,27%{opacity:0}30%{opacity:1}36%{opacity:.55}40%{opacity:1}46%{opacity:.6}50%,68%{opacity:1}71%,100%{opacity:0}}.wd{animation-name:wd;transform-origin:8.5px -2px}@keyframes wd{0%,6%{opacity:1;transform:none}20%{opacity:1;transform:translateY(-6px)}28%{opacity:1;transform:translateY(-6.4px)scale(.93)}30%,68%{opacity:0;transform:translateY(-6.4px)scale(.93)}70%{opacity:1;transform:translateY(-6.4px)scale(.93)}76%{opacity:1;transform:translateY(-6px)}88%,100%{opacity:1;transform:none}}',
  },
  {
    sitio: [1504, 866],
    ciclo: 4.4,
    cabeza: [18, -10.6],
    carga: ROLLO,
    faena: ROLLO,
    mano: '<path class="we yb2" d="M.2 5H1.8V-8H.2Z" fill="#d77757"/><g class="wf yb2"><g id="yt2"><path d="M-.4 1.2H2.4V5.4H-.4Z" fill="#dbe9f7"/><path d="M.2-.6H1.8V1.2H.2Z" fill="#c79a2e"/></g></g>',
    efecto: '<path class="wg yb2" d="M-9.4 8.6C-13-1-5-6-1-8.6L.8-9" fill="none" stroke="#5aa2f0" stroke-width="1.1" stroke-linecap="round"/><g class="wh yb2" opacity="0"><circle cx="1" cy="-15.6" r="4" fill="#66ffa3" fill-opacity=".3"/><path d="M-1-16.6h1.6v2H-1zM1.6-16.6h1.6v2H1.6z" fill="#8dffc0"/></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,8%,90%,100%{transform:none}18%{transform:scale(1.05,.9)}30%,72%{transform:translateY(-1.4px)}40%{transform:translateY(-2.4px)}}.we{animation-name:we;transform-origin:1px 5px}@keyframes we{0%,18%,88%,100%{transform:scaleY(.08)}32%,74%{transform:none}}.wf{animation-name:wf}@keyframes wf{0%,18%,88%,100%{transform:none}32%,74%{transform:translateY(-12.6px)}40%,68%{transform:translateY(-14.4px)}}.wg{animation-name:wg;transform-origin:-9.4px 8.6px}@keyframes wg{0%,18%,88%,100%{transform:scaleY(.2)}32%,74%{transform:none}40%,68%{transform:scaleY(1.1)}}.wh{animation-name:wh}@keyframes wh{0%,39%{opacity:0}42%,50%,58%{opacity:1}46%,54%{opacity:.3}66%{opacity:1}70%,100%{opacity:0}}',
  },
]
// Lo que los ayudantes usan ya está en el zócalo: el vano de la unidad y el enchufe.
const [VX1, VY1] = [CX - 11.2 * KUA, 872 - 25 * KUA]
const [EX, EY] = [1504 - 7.4 * KUA, 866 - 25.6 * KUA]
const SERVICIO =
  p(rc(VX1 - 3, VY1 - 2, 22.4 * KUA + 6, 4.4 * KUA + 4), 'fill="#3d5a64"') + p(rc(VX1 - 1, VY1, 22.4 * KUA + 2, 4.4 * KUA), 'fill="#04090b"') +
  p(rc(EX - 9, EY - 7, 18, 14), 'fill="#3d5a64"') + p(rc(EX - 7, EY - 5, 14, 10), 'fill="#04090b"') + p(rc(EX - 4.6, EY - 2.3, 3.7, 4.6) + rc(EX + 1.4, EY - 2.3, 3.7, 4.6), 'fill="#27403a"')

// ---------- Eventos ----------
const curva = (A: P, B: P, C: P, D: P) => (t: number): P => [0, 1].map(i => (1 - t) ** 3 * A[i]! + 3 * (1 - t) ** 2 * t * B[i]! + 3 * (1 - t) * t * t * C[i]! + t ** 3 * D[i]!) as P
// Keyframes de un punto de luz que recorre `ruta` a velocidad pareja y se enciende y apaga en los extremos.
const recorre = (ruta: P[], entra = 8, sale = 90) => {
  const l = ruta.slice(1).map((q, i) => Math.hypot(q[0] - ruta[i]![0], q[1] - ruta[i]![1]))
  const total = l.reduce((a, b) => a + b, 0)
  const pct = ruta.map((_, i) => (100 * l.slice(0, i).reduce((a, b) => a + b, 0)) / total)
  const en = (t: number): P => {
    const i = Math.max(1, pct.findIndex(q => q >= t - 1e-6))
    const u = (t - pct[i - 1]!) / (pct[i]! - pct[i - 1]!)
    return [0, 1].map(k => ruta[i - 1]![k]! + (ruta[i]![k]! - ruta[i - 1]![k]!) * u) as P
  }
  return [...new Set([...pct, entra, sale])].sort((a, b) => a - b).map(t => `${n1(t)}%{transform:translate(${en(t).map(n1).join('px,')}px);opacity:${n1(Math.min(1, t / entra, (100 - t) / (100 - sale)) * 100) / 100}}`).join('')
}
const bajadaDe = (z: number) => curva(px(-1.58, 2.615, z), px(-1.95, 2.635, z), px(-2.3, 2.635, z), px(-2.43, 2.34, z))
const RUTA_FIBRA = [...[1, 0.8, 0.6, 0.4, 0.2, 0].map(bajadaDe(4.2)), px(-1.57, 2.62, 4.7), px(-1.57, 2.62, 5.2), ...[0, 0.2, 0.4, 0.6, 0.8, 1].map(bajadaDe(5.8))]
const RUTA_MAZO = MAZOS.map(m => [0, 0.2, 0.4, 0.6, 0.8, 1].map(curva(...puntosMazo(m, 0))))
const PULSO = (color: string, k = 1) => `<circle r="${26 * k}" fill="url(#${color})"/><circle r="${3.6 * k}" fill="#fffbe8"/>`

const N_BANDAS = 6
const bandaH = (i: number, a: number, b: number) => [a + ((b - a) * i) / N_BANDAS, a + ((b - a) * (i + 1)) / N_BANDAS] as const
const BANDA_N = Array.from({ length: N_BANDAS }, (_, i) => faja(0.553, ...bandaH(i, M0, M1)))
const BANDA_F = [IZQ, DER].map(f => Array.from({ length: N_BANDAS }, (_, i) => cara(f.X, f.z[0]!, 26, ...bandaH(i, HB, HT))))
const COLUMNAS = CARAS.map(a => sector(0.5, a + 3.6 * G, a + (PASO - 3.6) * G, M0, M1)).join('')
const OLA: [Fila, number, number][] = [[IZQ, 2.8, 4], [IZQ, 3.3, 5], [IZQ, 4, 6.4], [IZQ, 5, 8.6], [IZQ, 6.4, 13], [IZQ, 8.6, 22], [DER, 4, 6.6], [DER, 5, 8.3], [DER, 9.7, 13], [DER, 10.5, 22]]
const FRENTE_N = Array.from({ length: 6 }, (_, i) => cinta(0.553, Math.max(M0, 0.42 + i * 0.27), Math.min(M1, 0.96 + i * 0.27), 0.553, VI, VD, VI, VD, 2))
const DEFS_FRENTE = FRENTE_N.map((d, i) => `<path id="fn${i}" d="${compacto(d)}" fill="url(#frenteY)"/>`).join('')

// Compactación: las franjas se apagan de arriba abajo y vuelven de abajo arriba, todas con un mismo reloj.
const CSS_APAGON = Array.from({ length: N_BANDAS }, (_, i) => {
  const [a, b] = [3 + (N_BANDAS - 1 - i) * 5, 56 + i * 5]
  return `.cz${i}{animation-name:cz${i}}@keyframes cz${i}{0%,${a}%{opacity:0}${a + 4}%,${b}%{opacity:1}${b + 5}%,100%{opacity:0}}`
}).join('') + '.czz{animation-name:czz}@keyframes czz{0%,6%{opacity:1}34%,56%{opacity:.1}88%,100%{opacity:1}}'

const BZ = 5
const [BXY, BXA] = [px(-2.35, 2.35, BZ), px(-2.35, 2.5, BZ)]
const DOMO = `M${n1(BXY[0] - 8)} ${n1(BXY[1] - 4)}V${n1(BXA[1] + 7)}q0-8 8-8t8 8V${n1(BXY[1] - 4)}Z`
const BALIZA = p(rc(BXY[0] - 12, BXY[1] - 5, 24, 12), 'fill="#2c424b"') + p(rc(BXY[0] - 12, BXY[1] - 5, 24, 2), 'fill="#6d8d97"') + `<path d="${DOMO}" fill="#5c1a1a"/>` + p(rc(BXY[0] - 5.4, BXA[1] + 7, 2.4, 13), 'fill="#a8433c" fill-opacity=".8"')
const ALERTA = { z0: 4.6, z1: 5.4 }
const CARA_ALERTA = cara(IZQ.X, ALERTA.z0, ALERTA.z1, 0.03, ALTO)

// Luces de piso desde el frente hasta la puerta de salida.
const GUIAS = ([[0.78, 3.05], [0.95, 3.55], [1.17, 4.15], [1.45, 4.9], [1.85, 5.9], [2.4, 7.2], [2.95, 8.5]] as P[]).map(([X, z]) => ({ c: px(X, 0, z), d: losa(0, X - 0.022, X + 0.022, z - 0.11, z + 0.11), k: 3 / z }))
const GUIAS_APAGADAS = p(GUIAS.map(g => g.d).join(''), 'fill="#6d99a6" fill-opacity=".34"')

const PRUEBA = {
  aprueba: { c: '#5dff9b', marca: 'M44 65l4 4 8-8', kf: '0%{opacity:0}7%,74%{opacity:1}100%{opacity:0}' },
  reprueba: { c: '#ff5a4a', marca: 'M45.500 60.500l9 9m0-9l-9 9', kf: '0%{opacity:0}6%{opacity:1}13%{opacity:.3}20%{opacity:1}27%{opacity:.3}34%,74%{opacity:1}100%{opacity:0}' },
} as const

const frente01 = (eje: string, fuerza: number) => `<linearGradient id="frente${eje.toUpperCase()}" ${eje === 'x' ? 'x2="1" y2="0"' : 'x2="0" y2="1"'}><stop offset="0" stop-color="#5dffb0" stop-opacity="0"/><stop offset=".5" stop-color="#8dffc8" stop-opacity="${fuerza}"/><stop offset="1" stop-color="#5dffb0" stop-opacity="0"/></linearGradient>`
const DEFS_EVENTO: Partial<Record<string, string>> = {
  cometa: frente01('x', 0.24),
  envio: `<linearGradient id="alfombra" x1="1190" y1="0" x2="900" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#dff6ff" stop-opacity=".5"/><stop offset="1" stop-color="#8fe4ff" stop-opacity="0"/></linearGradient>`,
  rayo: `<linearGradient id="rojo" x1="300" y1="250" x2="360" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff3b2f" stop-opacity=".5"/><stop offset=".5" stop-color="#ff2f2a" stop-opacity=".28"/><stop offset="1" stop-color="#ff2f2a" stop-opacity=".2"/></linearGradient><radialGradient id="rojoH"><stop offset="0" stop-color="#ff5a46" stop-opacity=".62"/><stop offset=".3" stop-color="#ff3a30" stop-opacity=".2"/><stop offset="1" stop-color="#ff3a30" stop-opacity="0"/></radialGradient>`,
  ...Object.fromEntries(Object.entries(PRUEBA).map(([k, { c }]) => [k, `<radialGradient id="tsg"><stop offset="0" stop-color="${c}" stop-opacity=".36"/><stop offset=".5" stop-color="${c}" stop-opacity=".1"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`])),
}
const CSS_EVENTO: Partial<Record<string, string>> = {
  fugaz: `.fz{animation:fz 2.4s linear 1 both}@keyframes fz{${recorre(RUTA_FIBRA)}}`,
  cometa: `.ola{animation:ola 1s ease-out 1 both}@keyframes ola{0%{opacity:0}22%{opacity:1}50%{opacity:.8}100%{opacity:0}}.olb{animation:olb 2s ease-out 1 both}@keyframes olb{0%{opacity:0}25%,55%{opacity:1}100%{opacity:0}}`,
  envio:
    MAZOS.map((_, i) => `.pe${i}{animation:pe${i} 1s linear 1 both}@keyframes pe${i}{${recorre(RUTA_MAZO[i]!)}}`).join('') +
    `.mk{animation:mk 2s linear 1 both}@keyframes mk{0%{opacity:0}6%,66%{opacity:1}100%{opacity:0}}` +
    `.ho{animation:ho 3.2s ease-in-out 1 both}@keyframes ho{0%,36%{transform:none}50%,68%{transform:scaleX(.2)}86%,100%{transform:none}}` +
    `.lz{animation:lz 3.2s linear 1 both}@keyframes lz{0%,37%{opacity:0}50%,68%{opacity:1}86%,100%{opacity:0}}`,
  rayo:
    `.rb{animation:rb 2.8s linear 1 both}@keyframes rb{0%{opacity:0}8%,82%{opacity:1}100%{opacity:0}}` +
    `.rf{animation:rf 2.8s linear 1 both}@keyframes rf{0%{opacity:0}${[0, 1, 2, 3, 4].map(i => `${3 + i * 19}%{opacity:1}${14 + i * 19}%{opacity:.15}`).join('')}100%{opacity:0}}`,
  aprueba: `.ts{animation:ts 2.7s ease-out 1 both}@keyframes ts{${PRUEBA.aprueba.kf}}`,
  reprueba: `.ts{animation:ts 2.7s ease-out 1 both}@keyframes ts{${PRUEBA.reprueba.kf}}`,
}

// Trabajando: franjas de luz que suben por el núcleo y datos que salen por los mazos.
const CSS_TRABAJO = `.sb{animation-name:sb;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes sb{0%,46%,100%{opacity:0}14%{opacity:1}}` +
  '[class^=pc]{animation-timing-function:linear;animation-iteration-count:infinite}' + MAZOS.map((_, i) => `.pc${i}{animation-name:pc${i}}@keyframes pc${i}{${recorre(RUTA_MAZO[i]!)}}`).join('')

// Espera e inactivo atenúan capas de la escena: [opacidad en espera, opacidad en reposo] por capa.
function sosiego(s: Estado, ahoraMs: number, reglas: string[], ops: [number, number][]) {
  const op = (espera: boolean, quieto: boolean) => ops.map(([e, q]) => (espera ? e : quieto ? q : 1))
  const ahora = op(s.espera, s.inactivo)
  const antes = op(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const paso = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  ahora.forEach((o, i) => o !== antes[i] && reglas.push(paso(`xq${i}`, `opacity:${antes[i]}`)))
  return (i: number, html: string) => (html === '' || (ahora[i] === 1 && antes[i] === 1) ? html : `<g class="xq${i}" opacity="${ahora[i]}">${html}</g>`)
}

const sombraDe = (e: number) => 0.5 * (1 - e)
const alturaAura = (c: number) => ({ y: tq(0.5, 0, M0 + ((M1 - M0) * c) / 2)[1], k: (80 + 190 * c) / 270 })
const par = (id: string, html: string): [string, string] => (html ? [`<g id="${id}">${html}</g>`, `<use href="#${id}"/>`] : ['', ''])
const dorso = (m: typeof MI, id: string) => `<path id="${id}" d="${compacto(m.hueco)}" fill="#0a1418"/>` + p(m.vacio, 'stroke="#1b2b31" stroke-width="1.2"') + p(m.canto, 'fill="#3a525b"')
const marco = (m: typeof MI, g: string) => p(m.borde, `fill="url(#${g})"`) + p(m.cabezal, `fill="url(#${g}c)"`) + p(m.zocalo, 'fill="#0c161a"') + p(m.juntas, 'stroke="#05090b" stroke-width="1.8"') + p(m.luz, 'stroke="#8fb2bd" stroke-opacity=".35"')
const DORSOS = [par('do0', dorso(MI, 'hu0')), par('do1', dorso(MD, 'hu1'))]
const MARCOS = [par('ma0', MAZO_RED + marco(MI, 'mi') + PERNOS), par('ma1', marco(MD, 'md'))]

const cuerpos = (lista: Eq[]) => {
  const m = new Map<string, string>()
  const cables = CABLE_C.map(() => '')
  for (const e of lista) {
    for (const [d, col] of e.cuerpo) m.set(col, (m.get(col) ?? '') + d)
    for (const [i, d] of e.cables) cables[i] += d
  }
  const juntas = m.get('junta') ?? ''
  m.delete('junta')
  const oscuro = ['#0a1215', '#131f24']
  const pon = (k: string) => p(m.get(k) ?? '', `fill="${k}"`)
  const cordones = cables.map((d, i) => p(d, `stroke="${CABLE_C[i]}"`)).join('')
  return [...m.keys()].filter(k => !oscuro.includes(k)).map(pon).join('') + oscuro.map(pon).join('') + p(juntas, 'stroke="#131f24" stroke-width="1.1"') + (cordones && `<g stroke-width="2" stroke-linecap="round">${cordones}</g>`)
}
const trazo = (ls: Led[]) => ls.map(l => `M${l.x} ${l.y}h${l.l}`).join('')
const ledsDe = (lista: Eq[], ok: (l: Led) => boolean) => LED_C.map((col, i) => {
  const ls = lista.flatMap(e => e.leds.filter(l => l.c === i && ok(l)))
  return p(trazo(ls), `stroke="${col}" stroke-width="2"`)
}).join('')

export function servidores(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + ((ev && CSS_EVENTO[ev]) || ''))
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const hayC = enCurso(s.contextoMs, ahoraMs)
  const hayL = enCurso(s.limiteMs, ahoraMs)
  const antesC = hayC ? s.contextoAntes : s.contexto
  const antesL = hayL ? s.limiteAntes : s.limite
  const w0 = s.trabajoAntes
  const w1 = s.trabajando ? 1 : 0
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const conExtra = s.trabajando || hayTrabajo
  const reglas: string[] = []
  if (ev && CSS_EVENTO[ev]) reglas.push(CSS_EVENTO[ev])
  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('xt', `opacity:${w0.toFixed(3)}`))
  const calma = sosiego(s, ahoraMs, reglas, [[0.4, 0.45], [0, 0.4]])
  const extra = (html: string) => (conExtra && html ? `<g class="xt" opacity="${w1}">${html}</g>` : '')

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)

  const du = unionItems(EQUIPOS.length, c, cA, c !== cA)
  const [fijos, cambian] = [EQUIPOS.slice(0, du.desde), EQUIPOS.slice(du.desde, du.total)].map(vecinos) as [Eq[], Eq[]]
  if (cambian.length) reglas.push(du.sale ? pasoC('xfo', 'opacity:1') : pasoC('xfi', 'opacity:0'))
  const envC = (html: string) => (html === '' ? '' : du.sale ? `<g class="xfo" opacity="0">${html}</g>` : `<g class="xfi">${html}</g>`)
  const lu = unionItems(TRAMOS.length, E, Ea, E !== Ea)
  if (lu.total > lu.desde) reglas.push(lu.sale ? pasoL('xlo', 'opacity:1') : pasoL('xli', 'opacity:0'))
  const envL = (html: string) => (html === '' ? '' : lu.sale ? `<g class="xlo" opacity="0">${html}</g>` : `<g class="xli">${html}</g>`)
  if (E !== Ea) reglas.push(pasoL('xsc', `opacity:${sombraDe(Ea).toFixed(3)}`))
  const velo = (forma: string) => `<${forma} class="xsc" fill="#010507" opacity="${sombraDe(E).toFixed(3)}"/>`

  // [escena, reflejo]: un <use> de contenido animado lo repinta en cada cuadro, así que cada fundido envuelve su propia copia quieta.
  const doble = (id: string, html: (l: Eq[]) => string, k: number): [string, string] => {
    const [a, ua] = par(`${id}a${k}`, html(fijos.filter(e => e.s === k)))
    const [b, ub] = par(`${id}b${k}`, html(cambian.filter(e => e.s === k)))
    return [a + envC(b), ua + envC(ub)]
  }
  const barrasDe = (d: string, id: string) =>
    d && `<defs><path id="${id}" d="${compacto(d)}" fill="none"/></defs><use href="#${id}" stroke="#5dffae" stroke-width="7" stroke-opacity=".17"/>${extra(`<use href="#${id}" stroke="#5dffae" stroke-width="8" stroke-opacity=".2"/>`)}<use href="#${id}" stroke="#7dffc0" stroke-width="2.2"/>`
  const parpadeo = (lista: Eq[]) => BLINK.map((D, g) => {
    const html = ledsDe(lista, l => l.g === g && !l.extra) + extra(ledsDe(lista, l => l.g === g && l.extra))
    return html && `<g class="bl" style="${fase(D, K_LED, g * 0.61)}">${html}</g>`
  }).join('')
  const luzFija = (lista: Eq[], id: string): [string, string] => {
    const d = entero(lista.map(e => e.luz).join(''))
    const [quietos, copia] = par(`q${id}`, ledsDe(lista, l => l.g < 0))
    return [barrasDe(d, id) + quietos, (d && `<use href="#${id}" stroke="#5dffae" stroke-width="7" stroke-opacity=".17"/><use href="#${id}" stroke="#7dffc0" stroke-width="2.2"/>`) + copia]
  }

  const fila = (k: 0 | 1) => {
    const [ini, fin] = [ORDEN_LUZ.slice(0, lu.desde), ORDEN_LUZ.slice(lu.desde, lu.total)].map(l => l.filter(i => TRAMOS[i]![0] === [IZQ, DER][k]))
    const cu = doble('c', cuerpos, k)
    const [la, ula] = par(`la${k}`, ini!.map(lavado).join(''))
    const [lb, ulb] = par(`lb${k}`, fin!.map(lavado).join(''))
    const [ba, uba] = par(`ba${k}`, barras(ini!))
    const [bb, ubb] = par(`bb${k}`, barras(fin!))
    const de = (l: Eq[]) => l.filter(e => e.s === k)
    const [za, uza] = luzFija(de(fijos), `y${k}`)
    const [zb, uzb] = luzFija(de(cambian), `x${k}`)
    return {
      objeto: DORSOS[k]![0] + cu[0] + MARCOS[k]![0] + la + envL(lb),
      leds: za + envC(zb),
      brote: `<use href="#y${k}" stroke="#5dffae" stroke-width="13" stroke-opacity=".3" stroke-linecap="round"/><use href="#y${k}" stroke="#f0fff7" stroke-width="3.2"/>`,
      barras: ba + envL(bb),
      reflejo: `<g transform="${ESPEJO[k]}"><g opacity=".55">${DORSOS[k]![1]}${cu[1]}${MARCOS[k]![1]}${ula}${envL(ulb)}</g>${calma(0, uza + envC(uzb))}${uba}${envL(ubb)}</g>`,
    }
  }
  const [izq, der] = [fila(0), fila(1)]
  const filas = (l: Eq[]) => l.filter(e => e.s < 2)
  const nucleo = (l: Eq[]) => l.filter(e => e.s === 2)

  const [aur, aurA] = [alturaAura(c), alturaAura(cA)]
  if (c !== cA) reglas.push(pasoC('xau', `transform:translate(${CX}px,${n1(aurA.y)}px) scale(1,${aurA.k.toFixed(3)})`))
  const nivelBanda = Math.ceil(c * N_BANDAS)
  if (conExtra) reglas.push(CSS_TRABAJO)
  const subida = extra(FRENTE_N.slice(0, nivelBanda).map((_, i) => `<g class="sb" style="${fase(2.6, 1, -i * 0.24)}"><use href="#fn${i}" opacity=".55"/></g>`).join(''))
  const datos = extra(MAZOS.map((_, i) => `<g class="pc${i}" style="${fase([2.6, 3.4, 3][i]!, 1, i * 1.1)}">${PULSO('hielo', 0.62)}</g>`).join(''))

  const en = (n: string, d = 0) => `class="${n} ${compas.en(n, d)}"`
  // Partes del evento según la capa en que se dibujan.
  const x = { fibra: '', filas: '', piso: '', puerta: PUERTA_HOJA, mazos: '', nucleo: '', pantalla: '' }
  if (ev === 'fugaz') x.fibra = `<g ${en('fz')}>${PULSO('pulso')}</g>`
  else if (ev === 'cometa') {
    x.filas = OLA.map(([f, a, b], i) => `<g ${en('ola', 0.05 + (i < 6 ? i : i - 5) * 0.16)}>${p(cara(f.X, a, b, HB, HT), 'fill="url(#frenteX)"')}</g>`).join('') +
      `<g ${en('olb', 0.1)}>${[izq.brote, der.brote].join('')}</g>`
    x.nucleo = FRENTE_N.map((_, i) => `<g ${en('ola', 0.4 + i * 0.16)}><use href="#fn${i}"/></g>`).join('') + `<g ${en('ola', 1.4)}>${p(faja(0.6, 2.02, 2.2, 0.58), 'fill="#9dffd0" fill-opacity=".4"')}<ellipse cx="${CX}" cy="250" rx="230" ry="120" fill="url(#aura)"/></g>`
    x.piso = `<g ${en('ola', 0.5)}><ellipse cx="420" cy="800" rx="330" ry="150" fill="url(#aura)"/></g>`
  } else if (ev === 'envio') {
    x.mazos = MAZOS.map((_, i) => `<g ${en(`pe${i}`, 0.05 + i * 0.12)}>${PULSO('hielo', 1.25)}</g>`).join('')
    x.piso = GUIAS.map((g, i) => `<g ${en('mk', 0.1 + i * 0.15)}><ellipse cx="${n1(g.c[0])}" cy="${n1(g.c[1])}" rx="${n1(66 * g.k)}" ry="${n1(26 * g.k)}" fill="url(#hielo)"/>${p(g.d, 'fill="#f1fcff"')}</g>`).join('') +
      `<g ${en('lz')}>${p(poli(px(3.55, 0, Dz.z0), px(3.55, 0, Dz.z1), px(0.6, 0, Dz.z1 - 1.6), px(0.6, 0, Dz.z0 - 2.6)), 'fill="url(#alfombra)"')}</g>`
    x.puerta = `<g ${en('lz')}>${p(dc(Dz.z0 + 0.05, Dz.z1 - 0.05, 0.02, Dz.h - 0.05), 'fill="#e6f9ff"')}</g><g ${en('ho')} style="transform-origin:${n1(px(3.6, 0, Dz.z1)[0])}px 0">${PUERTA_HOJA}</g><g ${en('lz')}><ellipse cx="1190" cy="490" rx="170" ry="230" fill="url(#hielo)" fill-opacity=".42"/></g>`
  } else if (ev === 'compacta') {
    reglas.push(`[class^=cz]{animation:3.2s linear ${retrasoEvento(s, ahoraMs)()} 1 both}${CSS_APAGON}`)
    x.filas = [0, 1].map(k => `<clipPath id="ci${k}"><use href="#hu${k}"/></clipPath><g clip-path="url(#ci${k})">${BANDA_F[k]!.map((d, i) => `<g class="cz${i}">${p(d, 'fill="#040a0d" fill-opacity=".86"')}</g>`).join('')}</g>`).join('')
    x.nucleo = `<clipPath id="ci2">${p(COLUMNAS, '')}</clipPath><g clip-path="url(#ci2)">${BANDA_N.map((d, i) => `<g class="cz${i}">${p(d, 'fill="#040a0d" fill-opacity=".9"')}</g>`).join('')}</g>`
  } else if (ev === 'rayo') {
    const leds = trazo(EQUIPOS.slice(0, du.total).filter(e => e.alerta).flatMap(e => e.leds.filter(l => !l.extra)))
    const roja = p(CARA_ALERTA, 'fill="url(#rojo)"')
    x.filas = `<g ${en('rb')}>${roja}${p(leds, 'stroke="#ff4a3d" stroke-width="6" stroke-opacity=".35" stroke-linecap="round"')}${p(leds, 'stroke="#ff8a7a" stroke-width="2.4"')}</g><g ${en('rf')}><circle cx="${n1(BXY[0])}" cy="${n1(BXY[1] - 14)}" r="150" fill="url(#rojoH)"/><path d="${DOMO}" fill="#ff5144"/>${p(rc(BXY[0] - 3, BXA[1] + 5, 6, 15), 'fill="#ffe3da"')}</g>`
    x.piso = `<g ${en('rb')}><g transform="${ESPEJO[0]}" opacity=".5">${roja}</g></g><g ${en('rf')}><ellipse cx="400" cy="742" rx="190" ry="62" fill="url(#rojoH)"/></g>`
  } else if (ev === 'aprueba' || ev === 'reprueba') {
    const q = PRUEBA[ev]
    x.pantalla = `<g ${en('ts', 0.15)}><ellipse cx="${CX}" cy="622" rx="150" ry="110" fill="url(#tsg)"/><g transform="${HOJA}"><path d="M-3-3H103V76H-3Z" fill="${q.c}" fill-opacity=".16"/><path d="M0 57H100V73H0Z" fill="${q.c}"/><path d="${q.marca}" fill="none" stroke="#04110d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g></g>`
  }

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  const [textoC, textoL] = [s.contextoMs, s.limiteMs].map(ms => pasada(ms, ahoraMs, TEXTO_MS, 'linear'))
  if (fundeC) reglas.push(textoC!('xi0', 'opacity:0'), textoC!('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL!('xi1', 'opacity:0'), textoL!('xo1', 'opacity:1'))
  const nivel = (v: number | null) => Math.min(1, Math.max(0, (v ?? 0) / 100))
  if (nivel(antesC) !== nivel(s.contexto)) reglas.push(pasoC('xbc', `transform:scaleX(${nivel(antesC).toFixed(4)})`))
  if (nivel(antesL) !== nivel(s.limite)) reglas.push(pasoL('xbl', `transform:scaleX(${nivel(antesL).toFixed(4)})`))
  const medidor = (y: number, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean, clase: string, col: string) =>
    `<text x="33" y="${y + 21}" class="et">${etiqueta}</text><text x="172" y="${y + 24}" class="va${cruce ? ` xi${i}` : ''}" fill="${col}">${pct(v)}</text>${cruce ? `<text x="172" y="${y + 24}" class="va xo${i}" fill="${col}" opacity="0">${pct(previo)}</text>` : ''}` +
    `<path d="M33 ${y + 31}h139v8H33z" fill="#12262a"/><path class="${clase}" style="transform-origin:33px 0;transform:scaleX(${nivel(v).toFixed(4)})" d="M33 ${y + 31}h139v8H33z" fill="${col}"/><path d="M33 ${y + 31}h139v8H33z" fill="url(#seg)"/>`
  const indicador = `<g class="ind">${MUEBLE}${medidor(10, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC, 'xbc', '#7dffc0')}${medidor(65, etq.limite, s.limite, s.limiteTxt, 1, fundeL, 'xbl', '#a6ecff')}</g>`

  // El anillo de la corona, el filo de la banca y la pantalla laten en ámbar mientras Claude espera.
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${CX} ${n1(LAMPARA[1])})`, 250, `<circle r="7.4" fill="${AMBAR}"/><circle r="3.6" fill="#fff0d6"/><g transform="translate(-${CX} -${n1(LAMPARA[1])})">${ANILLO(AMBAR)}${ANILLO('#fff0d6', 1.2)}${FILO_BANCA(AMBAR)}<g filter="url(#dif)" opacity=".5">${p(trazaArco(0.883, VI, VD, -0.372), `stroke="${AMBAR}" stroke-width="5"`)}</g><g transform="${HOJA}"><path d="M-3-3H103V76H-3Z" fill="#2a1703"/><path d="M14 18l16 17l-16 17M40 53h34" fill="none" stroke="${AMBAR}" stroke-width="8"/></g></g>`)
  const brasa = s.espera ? `<g class="leb">${ANILLO('#8a5a20')}${FILO_BANCA('#8a5a20')}</g>` : ''
  const duerme = enCurso(s.inactivoMs, ahoraMs, 1500)
  if (duerme) reglas.push(pasada(s.inactivoMs, ahoraMs, 1500)('xin', `opacity:${s.inactivo ? 0 : 0.34}`))
  const noche = s.inactivo || duerme ? `<rect class="xin" width="1600" height="1000" fill="#010507" opacity="${s.inactivo ? 0.34 : 0}"/>` : ''

  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  const ayudantes = s.clawd ? cuadrilla(s, ahoraMs, reglas, TAREAS, ENTRADA, KUA, ev === 'cometa' || ev === 'envio' ? retrasoEvento(s, ahoraMs)() : '') : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="lw" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d3f5ff" stop-opacity=".62"/><stop offset=".12" stop-color="#bfeefd" stop-opacity=".4"/><stop offset=".4" stop-color="#9fdcf0" stop-opacity=".17"/><stop offset="1" stop-color="#9fdcf0" stop-opacity="0"/></linearGradient>${LAVADO}
<linearGradient id="techo" x1="0" y1="0" x2="0" y2="${VY}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050b0e"/><stop offset=".5" stop-color="#0c1a20"/><stop offset="1" stop-color="#2b5f6e"/></linearGradient>
<linearGradient id="muroI" x1="0" y1="0" x2="${VX}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#081114"/><stop offset=".5" stop-color="#0f2027"/><stop offset="1" stop-color="#2b5f6e"/></linearGradient>
<linearGradient id="muroD" x1="1600" y1="0" x2="${VX}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0a161a"/><stop offset=".5" stop-color="#12262e"/><stop offset="1" stop-color="#2b5f6e"/></linearGradient>
<linearGradient id="ducto" x1="0" y1="0" x2="0" y2="${VY}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c2f36"/><stop offset=".6" stop-color="#27434d"/><stop offset="1" stop-color="#3b7685"/></linearGradient>
<linearGradient id="fibraB" x1="200" y1="0" x2="${VX}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8a6414"/><stop offset=".6" stop-color="#6d5a2a"/><stop offset="1" stop-color="#3f7482"/></linearGradient><linearGradient id="fibra" x1="200" y1="0" x2="${VX}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f0bd3a"/><stop offset=".6" stop-color="#b98a22"/><stop offset="1" stop-color="#4f7f80"/></linearGradient>
<radialGradient id="fondo" cx="800" cy="450" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7fc3d3"/><stop offset=".5" stop-color="#4c92a3"/><stop offset="1" stop-color="#2f6675"/></radialGradient>
<radialGradient id="estela"><stop offset="0" stop-color="#b8f0ff" stop-opacity=".4"/><stop offset=".3" stop-color="#6cc4da" stop-opacity=".22"/><stop offset=".65" stop-color="#4fa9c0" stop-opacity=".07"/><stop offset="1" stop-color="#4fa9c0" stop-opacity="0"/></radialGradient><clipPath id="bajo"><path d="M0 ${n1(VY + (F * OJO) / ZF)}H1600V1000H0Z"/></clipPath><radialGradient id="vaho" cx="800" cy="452" r="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7fd0e2" stop-opacity=".4"/><stop offset=".25" stop-color="#4f9fb2" stop-opacity=".3"/><stop offset=".6" stop-color="#2f6f80" stop-opacity=".1"/><stop offset="1" stop-color="#2f6f80" stop-opacity="0"/></radialGradient>
<linearGradient id="piso" x1="0" y1="${VY}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a7686"/><stop offset=".14" stop-color="#1f4551"/><stop offset=".45" stop-color="#11272e"/><stop offset="1" stop-color="#091418"/></linearGradient>
<linearGradient id="veloI" x1="200" y1="790" x2="350" y2="1056" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d2229" stop-opacity="0"/><stop offset=".35" stop-color="#0d2229" stop-opacity=".35"/><stop offset="1" stop-color="#091418" stop-opacity=".86"/></linearGradient>
<linearGradient id="veloD" x1="1400" y1="680" x2="1320" y2="930" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d2229" stop-opacity="0"/><stop offset=".35" stop-color="#0d2229" stop-opacity=".35"/><stop offset="1" stop-color="#091418" stop-opacity=".86"/></linearGradient>
<linearGradient id="junta" x1="0" y1="${VY}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset=".08" stop-color="#04090b" stop-opacity="0"/><stop offset=".5" stop-color="#04090b" stop-opacity=".45"/><stop offset="1" stop-color="#04090b" stop-opacity=".75"/></linearGradient>
<linearGradient id="mi" x1="0" y1="0" x2="${VX}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c2a30"/><stop offset=".5" stop-color="#22363e"/><stop offset="1" stop-color="#3b7685"/></linearGradient>
<linearGradient id="mic" x1="0" y1="0" x2="${VX}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a3c44"/><stop offset=".5" stop-color="#2f4852"/><stop offset="1" stop-color="#46879a"/></linearGradient>
<linearGradient id="md" x1="1600" y1="0" x2="${VX}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1a292f"/><stop offset=".5" stop-color="#213740"/><stop offset="1" stop-color="#3b7685"/></linearGradient>
<linearGradient id="mdc" x1="1600" y1="0" x2="${VX}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#26373f"/><stop offset=".5" stop-color="#2d4751"/><stop offset="1" stop-color="#46879a"/></linearGradient>
<linearGradient id="hoja" x1="0" y1="360" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3f626d"/><stop offset="1" stop-color="#1f3841"/></linearGradient>
<radialGradient id="frio"><stop offset="0" stop-color="#a6e6f5" stop-opacity=".2"/><stop offset=".5" stop-color="#8fd8ea" stop-opacity=".08"/><stop offset="1" stop-color="#8fd8ea" stop-opacity="0"/></radialGradient><radialGradient id="aura"><stop offset="0" stop-color="#5dffb0" stop-opacity=".26"/><stop offset=".45" stop-color="#4dffb0" stop-opacity=".09"/><stop offset="1" stop-color="#4dffb0" stop-opacity="0"/></radialGradient>${cilindro('cil', '#1a3038', '#b5dce6')}${cilindro('cilO', '#0a161a', '#345561')}<linearGradient id="bajoB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe8ff" stop-opacity=".34"/><stop offset="1" stop-color="#8fe8ff" stop-opacity="0"/></linearGradient><radialGradient id="banca" cx=".35" cy=".7" r=".8"><stop offset="0" stop-color="#9ccbd8"/><stop offset=".6" stop-color="#588491"/><stop offset="1" stop-color="#264650"/></radialGradient>
<linearGradient id="tapa" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4c636c"/><stop offset="1" stop-color="#2c4048"/></linearGradient>
<linearGradient id="costado" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2f36"/><stop offset="1" stop-color="#0c1519"/></linearGradient>
<linearGradient id="parante" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a606a"/><stop offset="1" stop-color="#1c2a30"/></linearGradient>
<linearGradient id="placa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d7881"/><stop offset=".45" stop-color="#3f565f"/><stop offset="1" stop-color="#2a3c43"/></linearGradient>
<pattern id="seg" x="33" width="7" height="10" patternUnits="userSpaceOnUse"><path d="M5.4 0H7V10H5.4z" fill="#050d0f"/></pattern>
<filter id="dif" x="-.3" y="-.6" width="1.6" height="2.2"><feGaussianBlur stdDeviation="4"/></filter><filter id="dif3" filterUnits="userSpaceOnUse" x="-60" y="40" width="1720" height="420"><feGaussianBlur stdDeviation="10"/></filter><filter id="dif2" x="-.2" y="-.5" width="1.4" height="2"><feGaussianBlur stdDeviation="10"/></filter>
<radialGradient id="pulso"><stop offset="0" stop-color="#fff6c4" stop-opacity=".9"/><stop offset=".35" stop-color="#ffd84f" stop-opacity=".35"/><stop offset="1" stop-color="#ffd84f" stop-opacity="0"/></radialGradient><radialGradient id="hielo"><stop offset="0" stop-color="#f1fcff" stop-opacity=".8"/><stop offset=".35" stop-color="#8fe4ff" stop-opacity=".28"/><stop offset="1" stop-color="#8fe4ff" stop-opacity="0"/></radialGradient><clipPath id="txt"><path d="${compacto(pq(-PW + 0.02, PW - 0.02, PH0 + 0.028, PH1 - 0.022, 0.02))}"/></clipPath>${DEFS_EVENTO[ev ?? ''] ?? ''}${conExtra || ev === 'cometa' ? frente01('y', 0.44) + DEFS_FRENTE : ''}
</defs><style>
.bl{animation-name:bl;animation-timing-function:step-end;animation-iteration-count:infinite}@keyframes bl{0%,100%{opacity:1}13%{opacity:.2}21%{opacity:1}46%{opacity:.35}52%{opacity:1}77%{opacity:.15}82%{opacity:1}}
.tx{animation-name:tx;animation-timing-function:steps(12);animation-iteration-count:infinite}@keyframes tx{to{transform:translateY(-72px)}}
.cu{animation:cu 1.1s step-end infinite}@keyframes cu{0%,100%{opacity:1}50%{opacity:0}}
.ne{animation-name:ne;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ne{from{transform:translateX(-26px)}to{transform:translateX(26px)}}
.et{font:600 11.5px ui-monospace,Consolas,monospace;letter-spacing:.12em;fill:#9fc0c8}.va{font:700 21px ui-monospace,Consolas,monospace;text-anchor:end}
${ESQUINA}${compas.css(reglas.join(''))}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style><rect width="1600" height="1000" fill="#081216"/>
${TECHO_SVG}
<rect y="${VY}" width="1600" height="548" fill="url(#piso)"/>${FONDO}<ellipse cx="800" cy="452" rx="330" ry="430" fill="url(#estela)" clip-path="url(#bajo)"/>
${izq.reflejo}${der.reflejo}
<path d="M${VX} ${VY}L0 902V1000H${VX}Z" fill="url(#veloI)"/><path d="M${VX} ${VY}L1600 756V1000H${VX}Z" fill="url(#veloD)"/>
${JUNTAS}${REJILLA_SVG}${GUIAS_APAGADAS}
${BAJADAS}${izq.objeto}${der.objeto}${PUERTA_VANO}${LUZ_FIJA}${BALIZA}
${BANDEJA_I}${FIBRA}
<circle cx="800" cy="452" r="520" fill="url(#vaho)"/>${CABLES}${BANDEJA_D}
${NEBLINA.map((n, i) => `<g class="ne" style="${fase(26 + i * 12, 1, i * 7, 2)}">${n}</g>`).join('')}
${velo('rect width="1600" height="1000"')}
${x.puerta}${PUERTA_SENAL}
${calma(0, izq.leds + der.leds + parpadeo(filas(fijos)) + envC(parpadeo(filas(cambian))))}${izq.barras}${der.barras}${x.fibra}${x.filas}${x.piso}${calma(1, datos)}${x.mazos}
${SOMBRA_NUCLEO}${REFLEJO_NUCLEO}${BANCA}${SERVICIO}${PIE_NUCLEO}${CINTURA}${NUCLEO_FONDO}${columnas(nucleo(fijos))}${envC(columnas(nucleo(cambian)))}${RANURAS}${NUCLEO_FRENTE}${CORONA}${TECLADO}
${velo(`path d="${compacto(SILUETA)}"`)}
<g ${c !== cA ? 'class="xau" ' : ''}style="transform:translate(${CX}px,${n1(aur.y)}px) scale(1,${aur.k.toFixed(3)})">${calma(0, `<ellipse${ev === 'compacta' ? ' class="czz"' : ''} rx="330" ry="270" fill="url(#aura)"/>`)}</g>
${calma(0, luzFija(nucleo(fijos), 'y2')[0] + envC(luzFija(nucleo(cambian), 'x2')[0]) + parpadeo(nucleo(fijos)) + envC(parpadeo(nucleo(cambian))))}${calma(1, subida)}${x.nucleo}
${calma(1, ANILLO('#bff3ff') + FILO_BANCA('#8fe8ff'))}${PANTALLA_MARCO}${calma(1, `<g clip-path="url(#txt)"><g transform="${HOJA}"><g class="tx" style="${fase(60, 7)}">${TEXTO}</g></g></g><g transform="${HOJA}"><path class="cu" style="animation-delay:${enFase(ahoraMs, 1.1)}" d="M2 67H9V72H2Z" fill="#9dffc8"/></g>`)}${x.pantalla}
${noche}${brasa}${llamada}${clawd}${ayudantes}${indicador}</svg>`
}
