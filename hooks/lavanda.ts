import { AMBAR, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, cuadrilla, DEFS_FIESTA, DEFS_SUENO, escala as escalaK, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, type Tarea, zetas } from './clawd.ts'
import { ALAMBIQUE, CARRO, CASA, CIPRES, COBERTIZO, COLINAS, ENCINA, LLANO, MONTE, NUBES, PUEBLO, VAHO } from './lavanda-relieve.ts'

const { r, n } = azar(61)
const canales = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mezcla = (a: string, b: string, t: number) => {
  const [x, y] = [canales(a), canales(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')
}
type P = [number, number]
type Azar = (a: number, b: number) => number
// Pasa un trazo a coordenadas relativas y recorta ceros: el mismo dibujo en menos caracteres.
function compacta(d: string, dec = 1) {
  const m = 10 ** dec
  const q = (v: number) => Math.round(v * m) / m
  const fmt = (v: number) => String(q(v)).replace(/^(-?)0\./, '$1.')
  const paso: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 }
  let [x, y, ix, iy] = [0, 0, 0, 0]
  let [out, previo] = ['', '']
  for (const [, letra, resto] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const C = letra!.toUpperCase()
    const rel = letra !== C
    const nums = (resto!.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number)
    if (C === 'Z') { out += 'z'; [x, y] = [ix, iy]; previo = 'z'; continue }
    for (let i = 0; i < nums.length; i += paso[C]!) {
      const v = nums.slice(i, i + paso[C]!)
      const [ox, oy] = [rel ? x : 0, rel ? y : 0]
      const abs = C === 'H' ? [v[0]! + ox] : C === 'V' ? [v[0]! + oy] : v.map((n, j) => n + (j % 2 ? oy : ox))
      const cmd = C === 'M' ? (out === '' ? 'M' : 'm') : C.toLowerCase()
      const difs = C === 'H' ? [abs[0]! - x] : C === 'V' ? [abs[0]! - y] : abs.map((n, j) => n - (j % 2 ? y : x))
      const txt = difs.map(fmt)
      out += cmd !== previo || cmd === 'm' || cmd === 'M' ? cmd + txt.join(' ') : ' ' + txt.join(' ')
      previo = cmd
      if (C === 'H') x += q(difs[0]!)
      else if (C === 'V') y += q(difs[0]!)
      else { x += q(difs[difs.length - 2]!); y += q(difs[difs.length - 1]!) }
      ;[x, y] = [q(x), q(y)]
      if (C === 'M') [ix, iy] = [x, y]
    }
  }
  return out.replace(/ -/g, '-')
}
const compactar = (svg: string, dec = 1) => svg.replace(/ d="([^"]+)"/g, (_, d: string) => ` d="${compacta(d, dec)}"`)
const R = Math.round
const xy = (p: P) => `${R(p[0])} ${R(p[1])}`
const K_VIENTO = 2
const XV = 1262
const YV = 548
const K = 180
const H = 452
const CRESTA: P[] = [[-30, 706], [180, 700], [380, 689], [560, 669], [740, 649], [920, 633], [1100, 625], [1290, 623], [1460, 627], [1640, 634]]
const crestaY = (x: number) => {
  const i = Math.max(1, CRESTA.findIndex(p => p[0] >= Math.min(x, 1640)))
  const [a, b] = [CRESTA[i - 1]!, CRESTA[i]!]
  const t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])))
  return a[1] + (b[1] - a[1]) * (t * t * (3 - 2 * t))
}

// Perfil de una espiga: ancho relativo a lo largo de la cabeza; las muescas separan los verticilos.
const PERFIL: Record<string, P[]> = {
  fina: [[0, 0.5], [0.15, 1], [0.3, 0.6], [0.46, 1], [0.6, 0.56], [0.76, 0.76]],
  media: [[0, 0.5], [0.3, 1], [0.7, 0.8]],
  lejos: [[0.1, 0.9], [0.6, 0.9]],
}
function espiga(x: number, y: number, ang: number, L: number, w: number, perfil: string) {
  const [dx, dy] = [Math.sin(ang), -Math.cos(ang)]
  const p = PERFIL[perfil]!
  const lado = (sg: number) => p.map(([t, k]): P => [x + dx * L * t - dy * w * k * sg, y + dy * L * t + dx * w * k * sg])
  const pts = [...lado(-1), [x + dx * L, y + dy * L] as P, ...lado(1).reverse()].map(q => [R(q[0]), R(q[1])] as P)
  let [px, py] = pts[0]!
  let d = `M${px} ${py}l`
  d += pts.slice(1).map(q => { const s = `${q[0] - px} ${q[1] - py}`; [px, py] = q; return s }).join(' ')
  return d.replace(/ -/g, '-') + 'z'
}

type Nivel = { id: string; semilla: number; matas: number; filas: [number, number][]; L: number; w: number; perfil: string; etapas: number; tonos: number }
const NIVELES: Nivel[] = [
  { id: 'a', semilla: 411, matas: 3, filas: [[1, 15], [0.78, 13], [0.54, 9], [0.3, 6]], L: 54, w: 7, perfil: 'fina', etapas: 3, tonos: 3 },
  { id: 'c', semilla: 413, matas: 4, filas: [[1, 14], [0.72, 12], [0.4, 7]], L: 56, w: 7.6, perfil: 'media', etapas: 3, tonos: 3 },
  { id: 'd', semilla: 414, matas: 5, filas: [[1, 7], [0.55, 5]], L: 74, w: 14, perfil: 'lejos', etapas: 2, tonos: 2 },
]
const PASO = 400
function tira(n: Nivel) {
  const { r, n: u } = azar(n.semilla)
  const capas = Array.from({ length: n.etapas }, () => Array.from({ length: n.tonos }, () => ''))
  let cuerpo = ''
  let tallos = ''
  for (let i = 0; i < n.matas; i++) {
    const cx = i * PASO + u(-16, 16)
    const cy = u(-10, 10)
    const e = u(0.92, 1.1)
    const X = (v: number) => R(cx + v * e)
    const Y = (v: number) => R(cy + v * e)
    cuerpo += `M${X(-146)} ${Y(-8)}C${X(-150)} ${Y(-84)} ${X(-78)} ${Y(-126)} ${X(0)} ${Y(-126)}C${X(80)} ${Y(-126)} ${X(152)} ${Y(-82)} ${X(146)} ${Y(-6)}C${X(80)} ${Y(14)} ${X(-80)} ${Y(14)} ${X(-146)} ${Y(-8)}Z`
    for (const [rho, k] of n.filas)
      for (let j = 0; j < k; j++) {
        const th = (-1 + (2 * (j + u(0.12, 0.88))) / k) * (rho > 0.9 ? 1.5 : 1.62)
        const ro = rho * u(0.93, 1.07)
        const [bx, by] = [Math.sin(th) * 128 * ro, -18 - Math.cos(th) * 98 * ro - (1 - rho) * 8]
        const ang = th * (0.34 + 0.36 * rho) + u(-0.13, 0.13)
        const L = n.L * u(0.82, 1.16)
        const luz = -Math.sin(th) * 0.62 * rho + Math.cos(th) * rho * 0.5 + u(-0.24, 0.24)
        const tono = n.tonos === 2 ? (luz > 0.28 ? 1 : 0) : luz > 0.5 ? 2 : luz > 0.02 ? 1 : 0
        const tallo = n.perfil === 'fina' ? 22 : 10
        const [hx, hy] = [bx + Math.sin(ang) * tallo, by - Math.cos(ang) * tallo]
        if (n.perfil === 'fina' && rho > 0.5) tallos += `M${X(bx - Math.sin(ang) * 16)} ${Y(by + Math.cos(ang) * 16)}L${X(hx)} ${Y(hy)}`
        capas[n.etapas === 2 ? (r() < 0.6 ? 0 : 1) : ((x: number) => (x < 0.42 ? 0 : x < 0.74 ? 1 : 2))(r())]![tono] += espiga(cx + hx * e, cy + hy * e, ang, L * e, n.w * e, n.perfil === 'fina' && rho < 0.7 ? 'media' : n.perfil)
      }
  }
  return { ...n, cuerpo, tallos, capas }
}
const TIRAS = NIVELES.map(tira)

// Paleta por nivel: [sombra, medio, luz] en flor y en botón.
const FLOR: Record<string, string[]> = { a: ['#4a2f8c', '#7450bd', '#a98be6'], c: ['#4b3489', '#7153b3', '#9d83d8'], d: ['#4f3b86', '#7d64b8'] }
const BOTON: Record<string, string[]> = { a: ['#27323a', '#3a494c', '#56665f'], c: ['#2a343f', '#3b484f', '#536162'], d: ['#363f49', '#53605f'] }
const pct01 = (x: number) => Math.min(1, Math.max(0, x))
const etapaT = (c: number, k: number, n: number) => pct01(Math.pow(pct01(c / 0.92), 0.72) * n - k)
const GEOMETRIA = TIRAS.map(t => `<path id="c${t.id}" d="${t.cuerpo}"/>${t.tallos && `<path id="s${t.id}" d="${compacta(t.tallos, 0)}" stroke="#4d6050" stroke-width="3.4" fill="none"/>`}${t.capas.map((cp, k) => cp.map((d, tono) => `<path id="f${t.id}${k}${tono}" d="${compacta(d, 0)}"/>`).join('')).join('')}`).join('')
const BRUMA = '#463a6b'
const usoVar = (href: string, v: string) => `<use href="#${href}" style="fill:var(--${v})"/>`
const DEFS_CAMPO = [...TIRAS.map(t => [t, t.id] as const), [TIRAS[2]!, 'e'] as const]
  .map(([t, id]) => `<g id="t${id}">${usoVar(`c${t.id}`, id)}${t.tallos && `<use href="#s${t.id}"/>`}${Array.from({ length: t.tonos }, (_, tono) => t.capas.map((_, k) => usoVar(`f${t.id}${k}${tono}`, `${id}${k}${tono}`)).join('')).join('')}</g>`)
  .join('')
function coloresCampo(c: number) {
  const tira = (t: (typeof TIRAS)[number], id: string, bruma: number) => {
    const total = Array.from({ length: t.etapas }, (_, k) => etapaT(c, k, t.etapas))
    const media = total.reduce((a, b) => a + b, 0) / t.etapas
    const vela = (col: string) => mezcla(col, BRUMA, bruma)
    const cuerpo = vela(mezcla(t.id === 'd' ? '#2a2f3a' : '#1f2a29', t.id === 'd' ? '#352a5c' : '#2a1f4e', media))
    return `--${id}:${cuerpo};` + total.map((v, k) => Array.from({ length: t.tonos }, (_, tono) => `--${id}${k}${tono}:${vela(mezcla(BOTON[t.id]![tono]!, FLOR[t.id]![tono]!, v))};`).join('')).join('')
  }
  return TIRAS.map(t => tira(t, t.id, 0)).join('') + tira(TIRAS[2]!, 'e', 0.42) + TONOS_ESPIGA.map(([v, f], i) => `--p${i}:${mezcla(v!, f!, Math.min(1, Math.pow(c / 0.8, 0.8)))};`).join('')
}
// Borde del campo: matas apoyadas en la cresta que asoman sobre ella, para que el campo no termine en una línea cortada.
const borde = (delante: boolean) => {
  let d = ''
  for (const [ini, dy] of [[-210, 1], [-60, 5]] as const)
    for (let x: number = ini; x < 1660; ) {
      const [xa, s] = [Math.max(-30, x), (crestaY(Math.max(-30, x)) - YV) / H + 0.01]
      const e = (K * s) / PASO
      const cerca = s > 0.3
      const largo = (cerca ? 5.6 : 7.4) * PASO * e
      const [y0, y1] = [crestaY(xa), crestaY(Math.min(1640, x + largo))]
      if (cerca === delante) d += `<use href="#t${cerca ? 'c' : 'e'}" transform="translate(${R(x)} ${(y0 + dy).toFixed(1)}) rotate(${((Math.atan2(y1 - y0, largo) * 180) / Math.PI).toFixed(1)}) scale(${e.toFixed(3)})"/>`
      x += largo
    }
  return d
}
const { n: nb } = azar(66)
const S: number[] = []
for (let s = 1.2; s > 0.13; s *= s > 0.6 ? 0.9 : 0.885) S.push(s)
S.reverse()
const BANDAS = S.map((s, i) => {
  const y = YV + H * s
  const e = (K * s) / PASO
  const nivel = s > 0.74 ? 'a' : s > 0.3 ? 'c' : 'd'
  const m = NIVELES.find(n => n.id === nivel)!.matas
  const uMin = Math.floor((-40 - XV) / (K * s))
  const uMax = Math.ceil((1640 - XV) / (K * s))
  const giro = (i * 2) % m
  let us = -giro - m * Math.ceil((-giro - uMin) / m)
  const usos: number[] = []
  for (; us <= uMax; us += m) {
    const x1 = XV + K * s * (us + m)
    if (x1 < -60) continue
    // lo que queda bajo la cresta no se dibuja
    let visible = false
    for (let k = 0; k < m; k++) { const x = XV + K * s * (us + k); if (x > -80 && x < 1680 && y > crestaY(Math.max(-30, Math.min(1640, x))) - 4) visible = true }
    if (visible) usos.push(us * PASO)
  }
  return { s, y, e, nivel, usos, dx: nb(-6, 6) }
})
// Los ayudantes trabajan entre las bandas de atrás y las de adelante, metidos en las hileras.
const CORTES = [0, 690, 714, 9999]
const pinta = (bs: typeof BANDAS, racha: boolean) =>
  bs.map(b => {
    const usos = b.usos.map(x => `<use href="#t${b.nivel}"${x ? ` x="${x}"` : ''}/>`).join('')
    return `<g transform="translate(${R(XV + b.dx * b.e)} ${R(b.y)})scale(${b.e.toFixed(3)})">${racha && b.s > 0.42 ? `<g class="rf rf${b.s > 0.8 ? 2 : b.s > 0.6 ? 1 : 0}">${usos}</g>` : usos}</g>`
  }).join('')
const bandas = (capa: number, racha: boolean) => pinta(BANDAS.filter(b => b.usos.length && b.y > CORTES[capa]! && b.y <= CORTES[capa + 1]!), racha)
// El viento inclina las hileras de adelante por grupos; cada uno gira sobre su propio suelo para que el pie no resbale.
const OLAS = [[0.36, 0.5], [0.5, 0.68], [0.68, 0.83], [0.83, 0.92], [0.92, 1.02], [1.02, 1.12], [1.12, 1.3]].map(([a, b]) => {
  const bs = BANDAS.filter(q => q.usos.length && q.y > CORTES[2]! && q.s > a! && q.s <= b!)
  return { bs, y: R(bs.reduce((t, q) => t + q.y, 0) / bs.length) }
}).filter(o => o.bs.length)
// Cuerpo continuo de cada hilera bajo las matas.
const HILERAS = (() => {
  let d = ''
  const p = (s: number, u: number) => `${R(XV + K * s * u)} ${R(YV + H * s - 0.1 * K * s)}`
  for (let u = -22; u <= 12; u++) d += `M${p(0.12, u - 0.29)}L${p(1.25, u - 0.29)}L${p(1.25, u + 0.29)}L${p(0.12, u + 0.29)}Z`
  return compacta(d, 0)
})()

const g1 = (v: number) => +v.toFixed(1)
const limpio = (d: string) => d.replace(/ -/g, '-')

function curva(p: P[], cerrado = true, dec = 1) {
  const q = (v: number) => +v.toFixed(dec)
  const m = p.length
  const g = (i: number) => p[cerrado ? ((i % m) + m) % m : Math.min(m - 1, Math.max(0, i))]!
  let d = `M${q(g(0)[0])} ${q(g(0)[1])}C`
  const nums: number[] = []
  for (let i = 0; i < (cerrado ? m : m - 1); i++) {
    const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    nums.push(q(b[0] + (c[0] - a[0]) / 6), q(b[1] + (c[1] - a[1]) / 6), q(c[0] - (e[0] - b[0]) / 6), q(c[1] - (e[1] - b[1]) / 6), q(c[0]), q(c[1]))
  }
  return limpio(d + nums.join(' ') + (cerrado ? 'Z' : ''))
}

// Pasto: tres franjas de manojos en <defs>; cada línea de suelo las repite.
const { r: rp, n: npa } = azar(718)
const PASTO_DEFS = [0, 1].map(i => {
  let d = ''
  for (let x = 0; x < 80; x += npa(6, 21))
    for (let j = 0, k = Math.round(npa(2, 4.4)); j < k; j++) {
      const [h, l] = [npa(3, 8), (j - (k - 1) / 2) * 1.8 + npa(-1, 1)]
      const b = x + (j - (k - 1) / 2) * 1.3
      d += `M${g1(b - 0.7)} 1L${g1(b + l)} ${-h}L${g1(b + 0.8)} 1Z`
    }
  return `<path id="pa${i}" d="${compacta(d)}"/>`
}).join('')
function pasto(linea: (x: number) => number, x0: number, x1: number, e = 1) {
  let d = ''
  for (let x = x0; x < x1 - 30 * e; x += 84 * e) {
    const [y0, y1] = [linea(x), linea(Math.min(x1, x + 62 * e))]
    d += `<use href="#pa${Math.floor(rp() * 2)}" transform="translate(${R(x)} ${g1(y0)})${Math.abs(y1 - y0) > 0.6 ? `rotate(${g1((Math.atan2(y1 - y0, 62 * e) * 180) / Math.PI)})` : ''}${e === 1 ? '' : `scale(${e})`}"/>`
  }
  return d
}

const CIELO_DEFS =
  '<radialGradient id="halo"><stop offset="0" stop-color="#e6dcff" stop-opacity=".42"/><stop offset=".12" stop-color="#cdbdf5" stop-opacity=".22"/><stop offset=".4" stop-color="#9d88d8" stop-opacity=".08"/><stop offset="1" stop-color="#9d88d8" stop-opacity="0"/></radialGradient>' +
  defsLuna('#f3ecf6', '#d9cee7')
const LUNA_XY: P = [304, 246]
const LUNA = `<circle cx="304" cy="246" r="360" fill="url(#halo)"/><g transform="translate(304 246)">${discoLunar(37, '#74668e')}</g>`
// Tonos encajados de una pieza del relieve, del más hondo al más claro.
const tonos = (ds: readonly string[], cs: string[]) => ds.map((d, i) => (d ? `<path d="${d}" fill="${cs[i]}"/>` : '')).join('')
const NUBES_SVG = `<g filter="url(#nb)">${NUBES.map((n, i) => tonos([...n.masa, ...n.tonos], i === 1 ? ['#4a3f7a66', '#40366a', '#4f447d', '#7d71ad', '#c4bbe6'] : ['#3b306266', '#352b58', '#453a6e', '#655a93', '#9c91c6'])).join('')}</g>`
const enLinea = (pts: P[], x: number) => {
  for (let i = 1; i < pts.length; i++)
    if (x <= pts[i]![0]) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
    }
  return pts[pts.length - 1]![1]
}
const LOMAS_DEFS =
  '<filter id="nb" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.6"/></filter>' +
  `<clipPath id="cm"><path d="${MONTE.masa}"/></clipPath>` +
  '<linearGradient id="v1" x1="0" y1="400" x2="0" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5a4075" stop-opacity="0"/><stop offset="1" stop-color="#5a4075" stop-opacity=".75"/></linearGradient>' +
  '<linearGradient id="v2" x1="0" y1="500" x2="0" y2="566" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4b3a6c" stop-opacity="0"/><stop offset="1" stop-color="#4b3a6c" stop-opacity=".7"/></linearGradient>'
const LOMAS =
  `<g clip-path="url(#cm)">${tonos(['M0 360H1600V620H0Z', MONTE.sombra, MONTE.luz, MONTE.brillo], ['#382d5b', '#2f2550', '#473b70', '#64578f'])}<path d="M0 360H1600V620H0Z" fill="url(#v1)"/></g>` +
  `<g transform="scale(.5)">${tonos(PUEBLO.muro, ['#2c2349', '#4d4070', '#8a7dad'])}${tonos(PUEBLO.teja, ['#40304f', '#69496a'])}${tonos(PUEBLO.luz, ['#ffc874'])}</g>` +
  `${tonos([COLINAS.masa, COLINAS.claro, COLINAS.arbol, COLINAS.luz], ['#33284f', '#3e3160', '#241c3c', '#41356299'])}<path d="M0 500H1600V600H0Z" fill="url(#v2)"/>` +
  tonos([LLANO.masa, LLANO.trigo, LLANO.lavanda, LLANO.arbol, LLANO.luz], ['#2d2346', '#3d3154', '#47357a', '#1b1530', '#3b3059'])

const PRADO: P[] = [[1010, 634], [1080, 618], [1150, 606], [1230, 600], [1320, 598], [1410, 600], [1500, 605], [1580, 611], [1640, 616]]
const prado = (x: number) => enLinea(PRADO, x)
const TERRENO_DEFS =
  '<linearGradient id="prado" x1="0" y1="596" x2="0" y2="636" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3f365a"/><stop offset=".5" stop-color="#30284a"/><stop offset="1" stop-color="#211a33"/></linearGradient>' +
  '<linearGradient id="sombraC" x1="0" y1="606" x2="0" y2="628" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d0916" stop-opacity=".85"/><stop offset=".5" stop-color="#0d0916" stop-opacity=".45"/><stop offset="1" stop-color="#0d0916" stop-opacity="0"/></linearGradient>' +
  '<linearGradient id="camino" x1="0" y1="608" x2="0" y2="632" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5f5174"/><stop offset="1" stop-color="#382e4e"/></linearGradient>'
const TERRENO = compactar(
  `<g fill="#372e52">${pasto(prado, 1070, 1640, 1.2)}</g><path d="${curva(PRADO, false, 0)}V680H1010Z" fill="url(#prado)"/>` +
  // sombras hacia el espectador y la derecha: la luna queda detrás, a la izquierda
  '<path d="M1184 607L1232 611 1412 605 1450 626H1260Z" fill="url(#sombraC)"/><path d="M1150 613H1172L1200 630H1164ZM1424 609H1440L1462 626H1442ZM1494 618H1540L1640 634C1600 642 1530 640 1506 634Z" fill="url(#sombraC)"/>' +
  '<path d="M1290 608H1307C1307 614 1300 620 1292 634H1262C1272 624 1288 614 1290 608Z" fill="url(#camino)"/>')

const HOJA = ['#171228', '#2e2749', '#544a76']
const cipres = (x: number, y: number, e: number) => `<use href="#ci" transform="translate(${x} ${y})scale(${e})"/>`
const CASA_DEFS =
  `<g id="ci">${tonos(CIPRES.hoja, [HOJA[0]!, '#3b335a'])}</g>` +
  '<radialGradient id="ventana"><stop offset="0" stop-color="#ffc874" stop-opacity=".55"/><stop offset=".25" stop-color="#ffb862" stop-opacity=".2"/><stop offset=".6" stop-color="#ffb060" stop-opacity=".05"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>'
const CASA_SVG = `${cipres(1166, 617, 0.5)}${cipres(1149, 619, 0.35)}${cipres(1433, 612, 0.37)}<g transform="scale(.5)">${tonos(CASA.muro, ['#292040', '#40345a', '#5b4d76', '#9486ad'])}${tonos(CASA.teja, ['#3e243b', '#784a60'])}${tonos(CASA.puerta, ['#1c1326', '#4a3546'])}${tonos(CASA.vidrio, ['#130d1c', '#4a3d5c'])}${tonos(CASA.postigo, ['#435078'])}${tonos(CASA.marco, ['#6a3f2c'])}${tonos(CASA.luz, ['#ffcb74'])}${tonos(CASA.hoja, ['#141a26', '#2b3a40', '#4d6058'])}${tonos(CASA.mata, ['#161224', '#3d3757'])}</g><g fill="url(#ventana)"><circle cx="1257" cy="553" r="42"/><circle cx="1342" cy="588" r="42"/></g>`
const pieLinea = (x: number) => prado(x) + 12
const CASA_PIE = compactar(`<g fill="#282140">${pasto(pieLinea, 1140, 1290, 0.9)}${pasto(pieLinea, 1306, 1440, 0.9)}</g>`)
const ENCINA_SVG = `<g transform="translate(1516 626)">${tonos(ENCINA.lena, ['#19122a', '#43375a'])}${tonos(ENCINA.hoja, HOJA)}</g>`
const ENCINA_PIE = compactar(`<g fill="#282140">${pasto(x => prado(x) + 17, 1462, 1580)}</g><g fill="#54486f"></g>`)

const ESPIGA = (() => {
  const capas = ['', '', '']
  const petalo = (x: number, y: number, a: number, l: number, w: number) => {
    const [dx, dy] = [Math.sin(a), -Math.cos(a)]
    return `M${g1(x)} ${g1(y)}Q${g1(x + dx * l * 0.4 - dy * w)} ${g1(y + dy * l * 0.4 + dx * w)} ${g1(x + dx * l)} ${g1(y + dy * l)}Q${g1(x + dx * l * 0.4 + dy * w)} ${g1(y + dy * l * 0.4 - dx * w)} ${g1(x)} ${g1(y)}Z`
  }
  ;[0, -13, -21, -28.5, -35.5, -42, -47.5, -52].forEach((y, i) => {
    const k = i === 0 ? 0.72 : 1 - 0.085 * (i - 1)
    capas[0] += petalo(0, y, 1.15, 8.5 * k, 3.6 * k) + petalo(0, y - 1, 0.62, 10 * k, 3.4 * k)
    capas[1] += petalo(0, y, -0.12, 11 * k, 4 * k) + petalo(0, y, -0.62, 10 * k, 3.4 * k)
    capas[2] += petalo(0, y, -1.15, 8.5 * k, 3.4 * k) + petalo(-1, y - 2 * k, -0.4, 6.5 * k, 2 * k)
  })
  return capas.map((d, i) => `<path id="e${i}" d="${compacta(d)}"/>`).join('')
})()
const TONOS_ESPIGA = [['#33423a', '#5836a4'], ['#4c5f4b', '#865fd2'], ['#5f7160', '#ab8ce8']]
const DEF_ESPIGA = `<g id="es"><path d="M-.9 6h1.8L.5-50h-1Z" fill="#46573f"/>${[0, 1, 2].map(i => usoVar(`e${i}`, `p${i}`)).join('')}</g>`

const LOMA_PTS: P[] = [[-40, 654], [80, 647], [200, 645], [300, 647], [400, 649], [560, 648], [700, 642], [780, 637]]
const lomaY = (x: number) => enLinea(LOMA_PTS, x)
const PATIO = compactar(`<g fill="#2a2140">${pasto(lomaY, -30, 226, 1.1)}${pasto(lomaY, 470, 760)}</g>`)
const GALPON_PIE = compactar(`<g fill="#1a1427">${pasto(() => 654, 178, 216, 0.6)}${pasto(x => 654 - (x - 442) * 0.13, 446, 500, 0.8)}</g><g fill="#4b3f66">${pasto(x => 657 - (x - 442) * 0.13, 450, 508, 0.7)}</g>`)

// Colmenas de tabla a la orilla del campo.
const COLMENA = '<g id="cl"><ellipse cx="4" cy="3" rx="22" ry="4" fill="url(#sombra)"/><path d="M-9 0V-17H8V0Z" fill="#3d3154"/><path d="M8 0V-17L12-18V-1.5Z" fill="#231a34"/><path d="M-9-17V0H-6V-17Z" fill="#6b5a85"/><path d="M-9-9H8V-8H-9Z" fill="#231a34"/><path d="M-11-17L-7-21H12L14-18.5 9-17Z" fill="#5d4c78"/><path d="M-11-17H9L14-18.5V-17L9-15.5H-11Z" fill="#2a1f3c"/><path d="M-4-2.5H4V-1H-4Z" fill="#120c1c"/><path d="M-10 0H-7V3H-10ZM5 0H8V3H5Z" fill="#1c142b"/></g>'
const COLMENAS = `${([[28, 656, 1.2], [72, 660, 1.3], [118, 657, 1.22], [160, 663, 1.36]] as const).map(([x, y, e]) => `<use href="#cl" transform="translate(${x} ${y})scale(${e})"/>`).join('')}`
// Vapor del alambique: volutas que salen del tubo y se deshacen hacia la luna.
const VAPOR_DEF = `<g id="vh">${tonos(VAHO, ['#8f7fb833', '#a595cc4d', '#d9ccf83a'])}</g>`
const crestaD = (dy = 0) => Array.from({ length: 24 }, (_, i): P => [-30 + i * 73, crestaY(-30 + i * 73) + dy]).map((p, i) => `${i ? 'L' : 'M'}${xy(p)}`).join('')
const SUELO = `${crestaD()}V1020H-30Z`
// Bruma sobre la cresta: franjas que siguen la curva y se apilan para fundirse; sin desenfoque, que la app recalcula en cada cuadro.
const BRUMA_CRESTA = [12, 30, 50].map(h => compacta(`${crestaD(-6)}${Array.from({ length: 13 }, (_, i) => {
  const x = 1653 - i * 140
  return `L${xy([x, crestaY(x) + h + 6 * Math.sin(x / 140 + h)])}`
}).join('')}Z`, 0))

const ESTRELLAS = Array.from({ length: 6 }, (_, g) => ({ w: [1.5, 3, 1.9, 3.6, 2.4, 1.6][g]!, d: compacta(Array.from({ length: 13 }, () => [n(0, 1600), n(10, 400) * (r() < 0.5 ? 1 : 0.6)] as P).filter(([x, y]) => Math.hypot(x - LUNA_XY[0], y - LUNA_XY[1]) > 70 && !(x > 990 && y > 150) && !(x < 610 && y > 285)).map(([x, y]) => `M${x} ${y}h0`).join('')) }))

type Mata = { x: number; h: number; k: number }
const MATAS = ([
  { x: -24, h: 226, k: 4 },
  { x: 52, h: 150, k: 3 },
  { x: 1330, h: 140, k: 3 },
  { x: 1436, h: 216, k: 5 },
  { x: 1530, h: 168, k: 4 },
  { x: 1612, h: 262, k: 5 },
] as Mata[]).map(m => ({
  ...m,
  dur: n(4.2, 6.8),
  d: n(0, 6),
  tallos: Array.from({ length: m.k }, () => ({ dx: n(-36, 36), h: m.h * n(0.68, 1.05), lean: n(-0.2, 0.24), cab: n(76, 100), w: n(9.4, 11.6) })),
}))

function mata(m: (typeof MATAS)[number]) {
  let tallos = ''
  let cabezas = ''
  let hojas = ''
  for (const t of m.tallos) {
    const bx = m.x + t.dx
    const top: P = [bx + t.lean * t.h, 1012 - t.h]
    const ctl: P = [bx + t.lean * t.h * 0.15, 1012 - t.h * 0.55]
    tallos += `M${bx} 1012Q${xy(ctl)} ${xy(top)}`
    const dl = Math.hypot(top[0] - ctl[0], top[1] - ctl[1])
    const dir: P = [(top[0] - ctl[0]) / dl, (top[1] - ctl[1]) / dl]
    const base: P = [top[0] - dir[0] * t.cab, top[1] - dir[1] * t.cab]
    const ang = (Math.atan2(dir[0], -dir[1]) * 180) / Math.PI
    cabezas += `<use href="#es" transform="translate(${xy(base)}) rotate(${R(ang)}) scale(${g1(t.w / 6.4)} ${+(t.cab / 52).toFixed(2)})"/>`
  }
  for (let j = 0; j < 3; j += 2) {
    const bx = m.x + (j - 1) * 14 + n(-6, 6)
    const h = m.h * n(0.22, 0.36)
    const sg = j === 1 ? n(-0.4, 0.4) : j - 1
    hojas += `M${R(bx - 2)} 1012Q${R(bx + sg * h * 0.25)} ${R(1012 - h * 0.6)} ${R(bx + sg * h * 0.55)} ${R(1012 - h)}Q${R(bx + sg * h * 0.2)} ${R(1012 - h * 0.5)} ${R(bx + 3)} 1012Z`
  }
  return { tallos: compacta(tallos, 0), cabezas, hojas: compacta(hojas, 0) }
}
const MATAS_SVG = MATAS.map(mata)

const ORDEN = [5, 18, 12, 1, 21, 16, 8, 3, 19, 14, 10, 0, 7, 20, 15, 4, 11, 2, 17, 13, 9, 6]
const RAMOS = [
  ...[348, 356, 364, 372, 380, 388, 396, 404, 412, 420, 428].map(x => ({ x: x + n(-1, 1), y: 568, l: n(20, 24) })),
  ...[345, 352, 360, 367, 375, 382, 390, 397, 405, 412, 419].map(x => ({ x: x + n(-1, 1), y: 599, l: n(18, 22) })),
].map((b, i) => ({ ...b, g: n(-6, 6), v: (i + (i >> 2)) % 2 }))

const ramo = (b: (typeof RAMOS)[number]) => `<use href="#rm${b.v}" x="${R(b.x)}" y="${b.y}"/>`
const RAMO = (() => {
  const { r: a } = azar(63)
  const f1 = (v: number) => v.toFixed(1)
  return [0, 1]
    .map(v => {
      const N = 7
      const es = Array.from({ length: N }, (_, i) => {
        const f = (i / (N - 1)) * 2 - 1
        const b = f * 2.2 + (a() - 0.5) * 0.9
        const y0 = 10 + a() * 2.5
        const L = 9.5 + a() * 4.5 - Math.abs(f) * 1.5
        return { f, b, y0, L, dx: f * 1.8 + (a() - 0.5) * 1.4, atras: i % 2 === 1 }
      })
      const espiga = (e: (typeof es)[number]) => {
        const [tx, ty] = [e.b + e.dx, e.y0 + e.L]
        const [mx, my] = [e.b + e.dx * 0.4, e.y0 + e.L * 0.4]
        return `M${f1(e.b - 0.6)} ${f1(e.y0)}Q${f1(mx - 1.2)} ${f1(my)} ${f1(tx)} ${f1(ty)}Q${f1(mx + 1.2)} ${f1(my)} ${f1(e.b + 0.6)} ${f1(e.y0)}Z`
      }
      const lado = (a: number, b: number) => es.filter(e => e.f >= a && e.f < b).map(espiga).join('')
      return compactar(`<g id="rm${v}"><g transform="scale(.86 .9)rotate(${[-4, 3][v]})"><path d="M-.35 0h.7V3L2.6 12H-2.6L-.35 3Z" fill="#3a4a35"/><path d="M-1.7 2.2h3.4v1.6h-3.4Z" fill="#c9a77a"/><path d="${lado(-2, -0.2)}" fill="#4c2f7c"/><path d="${lado(-0.2, 0.4)}" fill="#7754b2"/><path d="${lado(0.4, 2)}" fill="#b08ad6"/></g></g>`)
    })
    .join('')
})()

const FLAMAS = ['M264 650C262 645 265 643 265 640C269 641 268 644 270 638C273 641 272 643 275 642C276 645 277 647 276 650Z', 'M267 650C266 647 268 646 269 643C272 645 273 647 272 650Z']
const TUBO = '<path d="M279.5 534V501H287.5V537Z" fill="#3a2a3c"/><path d="M279.5 534V501H282V535Z" fill="#8a7393"/><path d="M276 501L283.5 494 291 501Z" fill="#2a1c2e"/><path d="M276 501L283.5 494 284.5 495 280 501Z" fill="#8a7393"/><path d="M277.5 531L290 536 289 540 276.5 535Z" fill="#231627"/>'
const GRANERO = `<ellipse cx="370" cy="654" rx="165" ry="9" fill="url(#sombra)" opacity=".7"/><ellipse cx="336" cy="656" rx="112" ry="9" fill="url(#farol)" opacity=".6"/>
<g>${tonos(COBERTIZO.fondo, ['#25161f', '#47292b', '#5d3630'])}${tonos(COBERTIZO.piso, ['#2a1a20'])}</g><path d="${COBERTIZO.fondo[0]}" fill="url(#calido)"/>
<path d="M300 567H436V569H300ZM318 598H436V600H318Z" fill="#1d1016"/>
<path d="M396 634h34v14h-34Z" fill="#3b241f"/><path d="M396 634h34v2h-34ZM396 640.5h34v1.2h-34Z" fill="#8a5634"/><path d="M398 634c2-6 6-8 9-5 3-5 7-5 9-1 3-4 8-3 11 6Z" fill="#5b3f9c"/><path d="M402 633l2-6 2 6zM410 632l2-8 2 8zM418 632l3-7 1 8z" fill="#9a7be0"/>
<g transform="translate(272 650)scale(.333)">${tonos(ALAMBIQUE.ladrillo, ['#36191e', '#63302a', '#8a4b2e'])}<path d="${ALAMBIQUE.boca[0]}" fill="url(#brasa)"/>${tonos(ALAMBIQUE.barril, ['#2a1a1c', '#573524', '#845434'])}${tonos(ALAMBIQUE.cobre, ['#4a2018', '#94482a', '#d07c42', '#ffdc9c'])}${tonos(ALAMBIQUE.frasco, ['#5b4a86', '#cdb7ff'])}</g>`

const GRANERO_FRENTE = `<g>${tonos(COBERTIZO.piedra, ['#231b33', '#352b48', '#4d4165'])}${tonos(COBERTIZO.viga, ['#1b111c', '#38273a', '#5c4860'])}${tonos(COBERTIZO.teja, ['#3a2038', '#643b52', '#8d5a6d'])}</g>${TUBO}${GALPON_PIE}`

const POLILLA = 'M0 0C-4-7-13-10-15-4C-15 1-8 2 0 0ZM0 0C-3 5-9 9-11 5C-11 2-6 0 0 0Z'
const GOLONDRINA = 'M-14 1C-8-1-3-1 0-2C3-1 6-1 8 0C5 1 2 2 0 2C-2 3-6 7-11 9C-8 5-6 3-5 2C-8 2-11 2-14 1Z'
const ALA = 'M-2-1C-6-8-12-14-22-18C-16-10-10-4-6 1ZM2-1C4-7 8-12 15-16C11-9 8-4 5 0Z'

const POLEN = (() => {
  const { r: a } = azar(64)
  const f2 = (v: number) => +v.toFixed(1)
  const puntos = (k: number, rx: number, ry: number) => compacta(Array.from({ length: k }, () => { const [t, d] = [a() * 6.28, Math.sqrt(a())]; return `M${f2(Math.cos(t) * d * rx)} ${f2(Math.sin(t) * d * ry - a() * 14)}h0` }).join(''))
  const nubes = [0, 1, 2].map(v => `<g id="pl${v}"><path d="${puntos(11, 46, 18)}" stroke-width="3.4" stroke-opacity=".8"/><path d="${puntos(7, 46, 18)}" stroke-width="5"/><path d="${puntos(26, 64, 24)}" stroke-width="1.9" stroke-opacity=".5"/></g>`).join('')
  const grupos = ([
    [1262, 908, 1], [1350, 838, 1.2], [1452, 872, 1.1], [1540, 818, 1.3], [1250, 704, 0.6], [1420, 694, 0.55], [1565, 742, 0.7], [1330, 772, 0.75],
    [88, 890, 1.1], [24, 840, 1.25], [262, 846, 0.8], [372, 800, 0.75],
  ] as const).map(([x, y, e], i) => ({ x, y, e, v: i % 3 }))
  return { nubes, grupos }
})()

const f1 = (v: number) => v.toFixed(1)
const ENVOLTURA = 'M-4 0C-8-6-16-15-16-25C-16-34.5-9-40.5 0-40.5C9-40.5 16-34.5 16-25C16-15 8-6 4 0Z'
const BORDE_GLOBO = (() => {
  const cub = (p: number[], t: number) => (1 - t) ** 3 * p[0]! + 3 * (1 - t) ** 2 * t * p[1]! + 3 * (1 - t) * t ** 2 * p[2]! + t ** 3 * p[3]!
  const pts: P[] = []
  for (const [xs, ys] of [[[0, 9, 16, 16], [-40.5, -40.5, -34.5, -25]], [[16, 16, 8, 4], [-25, -15, -6, 0]]] as const)
    for (let i = pts.length ? 1 : 0; i <= 8; i++) pts.push([cub(xs as unknown as number[], i / 8), cub(ys as unknown as number[], i / 8)])
  return pts
})()
const gajo = (k1: number, k2: number) =>
  `M${[...BORDE_GLOBO.map(([x, y]) => `${f1(x * k1)} ${f1(y)}`), ...[...BORDE_GLOBO].reverse().map(([x, y]) => `${f1(x * k2)} ${f1(y)}`)].join('L')}Z`
const GAJOS = [gajo(-0.92, -0.7), gajo(-0.38, 0), gajo(0.38, 0.7), gajo(0.92, 1)].join('')
const globo = (base: string, franja: string, bruma: number, llama: boolean, ret: string) =>
  `<path d="M-3.6 2.4L-1.9 8.2h.5L-3 2.4ZM3.6 2.4L1.9 8.2h-.5L3 2.4Z" fill="#1a1220"/><path d="M-1.9 8.2h3.8l-.3 3h-3.2Z" fill="#1c1016"/><path d="M-4 0H4L3.3 2.6H-3.3Z" fill="#24151d"/>
<use href="#en" fill="${base}"/><use href="#gj" fill="${franja}"/><use href="#en" fill="url(#globoL)"/><use href="#en" fill="url(#globoS)"/>${
    llama ? `<g class="qf" ${ret}><use href="#en" fill="url(#quema)"/><path d="M0 2.4C1.3 4.4 1.5 6.3 0 7.6C-1.5 6.3-1.3 4.4 0 2.4Z" fill="#fff0c4"/></g>` : ''
  }${bruma ? `<path d="${ENVOLTURA}M-1.9 8.2h3.8l-.3 3h-3.2Z" fill="#2c2147" fill-opacity="${bruma}"/>` : ''}`

const CARRETA = `<ellipse cx="140" cy="182" rx="200" ry="26" fill="url(#sombra)"/>${tonos(CARRO.rueda, ['#1d1524', '#55425a'])}${tonos(CARRO.hierro, ['#1a1420', '#4f4660'])}${tonos(CARRO.lado, ['#2c2135'])}<g class="ce"><use href="#ta" transform="translate(24 0)scale(.25)"/><g clip-path="url(#cj)"><use href="#ta" transform="translate(-24 12)scale(.28)"/><use href="#ta" transform="translate(62 16)scale(.28)"/></g></g>${tonos(CARRO.poste, ['#241a2b', '#4a394f', '#7c6880'])}${tonos(CARRO.tabla, ['#493750'])}<path d="M16 14C70 10 120 18 238 12V13C120 20 70 12 16 15ZM30 58C90 54 160 61 243 56V57C160 63 90 56 30 59ZM12 74C80 78 150 70 226 75V76C150 72 80 80 12 75ZM40 113C100 109 180 116 243 111V112C180 118 100 111 40 114Z" fill="#2d2134"/><path d="M9 11h3v3h-3ZM9 48h3v3h-3ZM9 72h3v3h-3ZM9 104h3v3h-3ZM239 22h3v3h-3ZM239 48h3v3h-3ZM239 82h3v3h-3ZM239 104h3v3h-3Z" fill="#1c1422"/>`
const ESQUINA = esquina('ind', 122)

const LOMA = 'M-30 652C80 644 200 642 300 646C400 650 470 652 560 648C640 645 700 640 760 636L760 700H-30Z'
const KU = 3.2
type Suelta = { atras?: string; frente?: string; css: string; fin: number; tapa?: boolean }
type EscenaK = {
  reposo: P; chat: number; dur: number; tarea: ReturnType<typeof recorrido>; css: string; mano: string; pasos?: string; suelto?: string; polvo: string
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
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)" style="animation-delay:${retrasoEvento(s, ahoraMs)(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" ${retEv}>${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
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

  return principal
}
const GALPON: P = [364, 650]
const CAJON: P = [398, 650]
const ALAMBIQUE_PIE: P = [306, 651]
const BOCA_OLLA: P = [272, 590]
const VARA: P = [428, 599]
const D_TAREA = 14
const ATRAS: P = [376, 650]
const PUNTOS_TAREA: [number, number, number, number][] = [[0, ...GALPON, 1], [0.05, ...GALPON, 1], [0.11, ...CAJON, 1], [0.2, ...CAJON, 1], [0.24, ...ATRAS, 1], [0.4, ...ATRAS, 1], [0.44, ...CAJON, 1], [0.5, ...CAJON, -1], [0.64, ...ALAMBIQUE_PIE, -1], [0.8, ...ALAMBIQUE_PIE, 1], [0.92, ...GALPON, 1], [1, ...GALPON, 1]]
const TAREA = recorrido('kt', PUNTOS_TAREA, D_TAREA)
const cabeza = (p: P) => [p[0], p[1] - 53]
const RAMO_KF = [[0, 412, 636, 0], [11, 412, 636, 0], [14, 410, 616, 1], [16, ...cabeza(TAREA.lugar(0.16)), 1], [20, ...VARA, 1], [44, ...VARA, 1], [50, ...cabeza(TAREA.lugar(0.5)), 1], [64, ...cabeza(TAREA.lugar(0.64)), 1], [69, 284, 574, 1], [72, ...BOCA_OLLA, 0], [73, 412, 636, 0], [100, 412, 636, 0]]
const SECO_KF = [[0, 0], [22, 0], [42, 1], [77, 1], [78, 0], [100, 0]]
const ramoEn = ([x, y, o]: number[]) => `transform:translate(${+x!.toFixed(1)}px,${+y!.toFixed(1)}px);opacity:${+o!.toFixed(2)}`
const ramo2 = (clase: string, seco: string) => `<g class="${clase}" opacity="0"><use href="#rm1" /><use ${seco} href="#rm1"  style="filter:grayscale(.45) brightness(.9)"/></g>`
const RAMO_K = ramo2('ktc', 'class="ktd"')
const CLAWD_GALPON: EscenaK = {
  reposo: GALPON,
  chat: 1,
  dur: D_TAREA,
  tarea: TAREA,
  css:
    `.ktc{animation:ktc ${D_TAREA}s linear infinite}@keyframes ktc{${kfs(RAMO_KF, ramoEn)}}` +
    `.ktd{animation:ktd ${D_TAREA}s linear infinite}@keyframes ktd{${kfs(SECO_KF, ([o]) => `opacity:${o}`)}}`,
  paso: f => (muestra(RAMO_KF, f)[2]! > 0 ? (TAREA.lugar(f)[0] < 330 ? ALAMBIQUE_PIE : CAJON) : null),
  suelta: (f, d1, t) => {
    const [x, y, o] = muestra(RAMO_KF, f) as [number, number, number]
    const cesta = TAREA.lugar(f)[0] < 330
    const enCabezaYa = (f >= 0.16 && f < 0.2) || (f >= 0.44 && f < 0.64)
    const llega = enCabezaYa ? cabeza(cesta ? ALAMBIQUE_PIE : CAJON) : [x, y]
    const fondo = cesta ? BOCA_OLLA : [412, 636]
    return {
      atras: ramo2('kvr', `opacity="${+muestra(SECO_KF, f)[0]!.toFixed(2)}"`),
      css: unaVez('kvr', t, [[0, ramoEn([x, y, o])], [d1, ramoEn([...llega, o])], [d1 + 0.5, ramoEn([...fondo, 0])]]),
      fin: d1 + 0.5,
    }
  },
  mano: '',
  suelto: '',
  polvo: '#5a4a63',
}
// Ayudantes: cosechan metidos entre las hileras; uno corta con la hoz, otro llena su canasta y otro los alumbra.
const RAMITO = '<g id="rz"><path d="M-.3 0h.6V-3h-.6z" fill="#5d7050"/><path d="M0-2.5C-1.5-3.8-1.3-6.6 .1-8.2C1.4-6.6 1.5-3.8 0-2.5z" fill="#a58be6"/></g>'
const TAREAS: Tarea[] = [
  {
    sitio: [396, 708],
    ciclo: 3,
    mano: '<g class="za yb0"><g id="yt0" transform="translate(.8 4)rotate(20)"><path d="M1.2-.7H-3.4V.7H1.2z" fill="#8a6238"/><path d="M-3.4-.5C-4.8-5-10.4-6.6-14-2.8C-10.6-4-7-2.8-5.2 .8L-3.4 .8z" fill="#cdd5ea"/><path d="M-14-2.8C-10.6-4-7-2.8-5.2 .8L-4.3 .8C-5.8-3.6-10.4-4.9-14-2.8z" fill="#7f89a8"/></g></g>',
    efecto: `<g class="zb yb0" opacity="0"><g transform="translate(-9 3)rotate(-24)"><use href="#rz"/></g><g transform="translate(-5 2)rotate(14)"><use href="#rz"/></g><g transform="translate(-12.5 5)rotate(-50)"><use href="#rz"/></g></g>`,
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,90%,100%{transform:none}22%,58%{transform:rotate(6deg)}36%,72%{transform:translateX(-1.6px)rotate(-9deg)}}.za{animation-name:za;transform-origin:.8px 4px}@keyframes za{0%,8%,90%,100%{transform:none}22%,58%{transform:rotate(38deg)}36%,72%{transform:rotate(-46deg)}42%,78%{transform:rotate(-40deg)}}.zb{animation-name:zb}@keyframes zb{0%,33%{opacity:0;transform:none}36%{opacity:1;transform:none}46%{opacity:1;transform:translate(-2px,-9px)}58%{opacity:0;transform:translate(-4px,-3px)}59%,69%{opacity:0;transform:none}72%{opacity:1;transform:none}82%{opacity:1;transform:translate(-2px,-9px)}94%,100%{opacity:0;transform:translate(-4px,-3px)}}',
  },
  {
    sitio: [318, 709],
    ciclo: 3.4,
    mano: '<g id="yt1"><path d="M4.4-4.5C3.6-7 4.9-8.6 5.6-8C6.2-6.8 6.1-5.6 6-4.5C6.4-7.4 7.4-9.6 8.3-9.2C9-7.6 8.8-6 8.6-4.5C9.2-7 10.4-8.8 11.2-8.2C11.6-7 11.4-5.6 11-4.5C11.6-6.2 12.6-7.4 13.2-6.8C13.4-6 13.2-5.2 12.8-4.5z" fill="#9478da"/><path d="M3-5H14L12.6 .3H4.4z" fill="#8f673c"/><path d="M3.4-3.4H13.6L13.4-2.8H3.6zM3.9-1.5H13.1L12.9-.9H4.1z" fill="#5c3f27"/><path d="M2.7-5.6H14.3V-4.6H2.7z" fill="#b58752"/></g>',
    efecto: `<g class="zc yb1" opacity="0"><use href="#rz"/><g transform="rotate(-24)"><use href="#rz"/></g><g transform="rotate(24)"><use href="#rz"/></g></g>`,
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,10%,92%,100%{transform:none}26%{transform:translate(-2px,.6px)rotate(-12deg)}42%{transform:translateY(-1.6px)}52%{transform:none}64%{transform:scale(1.05,.92)}74%{transform:none}}.zc{animation-name:zc}@keyframes zc{0%,24%{opacity:0;transform:translate(-5px,6px)rotate(-30deg)}28%{opacity:1;transform:translate(-5px,3px)rotate(-30deg)}44%{opacity:1;transform:translate(1px,-12px)rotate(-16deg)}54%{opacity:1;transform:translate(6px,-12px)rotate(10deg)}64%{opacity:1;transform:translate(8.5px,-4.6px)}67%,100%{opacity:0;transform:translate(8.5px,-4.6px)}}',
  },
  {
    sitio: [238, 713],
    ciclo: 4.2,
    mano: '<g class="ze yb2"><g id="yt2"><circle cx="-4" cy="-5" r="25" fill="url(#farol)" opacity=".5"/><path d="M.3 8V-11.5H-4.4V-10.6H-.6V8z" fill="#6b4a33"/><path d="M-6.6-7.6L-5.4-9.6H-2.6L-1.4-7.6V-2H-6.6z" fill="#ffe3a6"/><path d="M-7-8H-1L-2.4-10H-5.6zM-7-2.4H-1V-1.2H-7z" fill="#2a1720"/></g></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,8%,94%,100%{transform:none}26%,40%{transform:translateX(-1px)rotate(-5deg)}60%,78%{transform:translateX(1px)rotate(4deg)}}.ze{animation-name:ze;transform-origin:0 6px}@keyframes ze{0%,8%,94%,100%{transform:none}26%{transform:translateY(-3px)rotate(-12deg)}40%{transform:translateY(-3px)rotate(-7deg)}60%{transform:translateY(-4px)rotate(10deg)}78%{transform:translateY(-3px)rotate(6deg)}}',
  },
]
const SALIDA = -60

// Error: una ráfaga cruza el campo de fondo a frente, tumba las matas y hace parpadear el farol.
const RACHA = [[13, -14], [27, -7], [39, -13], [57, 5], [73, -2], [86, 0]]
const POLVILLO = (() => {
  const { n: a } = azar(67)
  return [0, 1, 2].map(() => compacta(Array.from({ length: 14 }, () => { const [x, y, k] = [a(-190, 190), a(-46, 46), a(2.4, 5.2)]; return `M${x} ${y}q${k}-${k} ${2 * k}-${a(0, 1.6)}q-${k} ${k * 0.9}-${2 * k} ${a(0, 1.6)}z` }).join('')))
})()
const CSS_RACHA =
  '.rf{animation-duration:2.6s;animation-timing-function:ease-in-out;animation-fill-mode:both}' +
  [0, 1, 2].map(j => `.rf${j}{animation-name:rf${j}}@keyframes rf${j}{0%,${2 + j * 5}%{transform:none}${RACHA.map(([t, g]) => `${t! + j * 5}%{transform:${g ? `skewX(${g}deg)` : 'none'}}`).join('')}100%{transform:none}}`).join('') +
  [[740, 700, 0], [880, 800, 7], [690, 640, 14]].map(([y0, y1, t], j) => `.rv${j}{opacity:0;animation:rv${j} 2.6s linear both}@keyframes rv${j}{0%,${t}%{opacity:0;transform:translate(-240px,${y0}px)}${t! + 8}%{opacity:1}${t! + 28}%{transform:translate(420px,${y0! - 34}px)rotate(9deg)}${t! + 54}%{transform:translate(1150px,${y1! + 26}px)rotate(-7deg)}${t! + 78}%,100%{opacity:1;transform:translate(1840px,${y1}px)rotate(6deg)}}`).join('') +
  '.fs{animation:fs 2.6s ease-in-out both;transform-origin:336px 556px}@keyframes fs{0%,6%,100%{transform:none}20%{transform:rotate(-24deg)}38%{transform:rotate(15deg)}56%{transform:rotate(-10deg)}74%{transform:rotate(5deg)}88%{transform:rotate(-2deg)}}' +
  '.fz{animation:fz 2.6s linear both}@keyframes fz{0%,9%{opacity:1}14%{opacity:.25}20%{opacity:.8}25%{opacity:.08}40%{opacity:.12}46%{opacity:.7}52%{opacity:.2}66%{opacity:.85}72%{opacity:.6}84%,100%{opacity:1}}' +
  '.fo{opacity:0;animation:fo 2.6s linear both}@keyframes fo{0%,9%{opacity:0}14%{opacity:.5}20%{opacity:.12}25%{opacity:.66}40%{opacity:.62}46%{opacity:.2}52%{opacity:.55}66%{opacity:.1}72%{opacity:.25}84%,100%{opacity:0}}' +
  '.ro{opacity:0;animation:ro 2.6s ease-in-out both}@keyframes ro{0%{opacity:0}22%{opacity:.42}58%{opacity:.36}100%{opacity:0}}'

const CSS_EVENTO: Partial<Record<string, string>> = {
  fugaz:
    '.mx{animation:mx 2.6s linear 1 both}@keyframes mx{0%{transform:translate(1470px,1030px)}25%{transform:translate(1420px,880px)}50%{transform:translate(1380px,760px)}75%{transform:translate(1284px,640px)}100%{transform:translate(1257px,553px)}}' +
    '.my{animation:my .65s ease-in-out 4 alternate both}@keyframes my{from{transform:translate(-12px,8px)}to{transform:translate(12px,-8px)}}' +
    '.me{opacity:0;animation:me 2.6s ease-in 1 both}@keyframes me{0%{transform:scale(1.15);opacity:1}82%{opacity:1}100%{transform:scale(.3);opacity:0}}' +
    '.mw{animation:mw .13s ease-in-out 20 alternate both}@keyframes mw{from{transform:scaleX(1)}to{transform:scaleX(.25)}}',
  cometa:
    '.cg{opacity:0;animation:cg 2.7s ease-in-out 1}@keyframes cg{40%{opacity:1}100%{opacity:0}}' +
    '.gx{animation:gx 2.7s linear 1 both}@keyframes gx{from{transform:translateX(1720px)}to{transform:translateX(-160px)}}' +
    '.gy{animation:gy 2.7s 1 both}@keyframes gy{0%{transform:translateY(430px)}45%{transform:translateY(520px)}100%{transform:translateY(330px)}}' +
    '.al{animation:al0 .18s ease-in-out 15 alternate both}.al1{animation-name:al1}.al2{animation-name:al2}@keyframes al0{from{transform:scaleY(1)}to{transform:scaleY(-.7)}}@keyframes al1{from{transform:scaleY(-.7)}to{transform:scaleY(1)}}@keyframes al2{0%,100%{transform:scaleY(.2)}50%{transform:scaleY(-.7)}}',
  rayo:
    '.gs{animation:gs 2.6s ease-in-out 1 both}@keyframes gs{0%,10%{transform:none}27%{transform:rotate(14deg)}40%{transform:rotate(8deg)}52%{transform:rotate(12deg)}70%{transform:rotate(-4deg)}86%{transform:rotate(2deg)}100%{transform:none}}' +
    CSS_RACHA,
  compacta:
    '.pn{animation:pn0 3.5s ease-in-out 1 both}.pn1{animation-name:pn1}@keyframes pn0{0%,1%{transform:none}15%{transform:rotate(-7deg)}29%{transform:rotate(2deg)}40%,100%{transform:none}}@keyframes pn1{0%,29%{transform:none}43%{transform:rotate(-7deg)}56%{transform:rotate(2deg)}67%,100%{transform:none}}' +
    '.po{opacity:0;animation:po0 3.5s cubic-bezier(.2,.6,.4,1) 1 both}.po1{animation-name:po1}@keyframes po0{0%,1%{opacity:0;transform:translate(14px,12px)}11%{opacity:1}49%,100%{opacity:0;transform:translate(-70px,-62px)}}@keyframes po1{0%,23%{opacity:0;transform:translate(14px,12px)}34%{opacity:1}72%,100%{opacity:0;transform:translate(-70px,-62px)}}',
  envio:
    '.gl{opacity:0;animation:gl 3s cubic-bezier(.25,.1,.45,1) 1 both}@keyframes gl{0%{opacity:0;transform:translate(var(--dx),var(--dy))}18%{opacity:1}76%{opacity:1}100%{opacity:0;transform:translate(0,0)}}' +
    '.qf{opacity:0;animation:qf 3s linear 1 both}@keyframes qf{0%,10%{opacity:0}16%{opacity:.95}30%{opacity:.8}37%{opacity:.12}50%{opacity:.9}62%{opacity:.75}70%,100%{opacity:0}}',
}
const DEFS_EVENTO: Partial<Record<string, string>> = {
  rayo: '<linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060310" stop-opacity="0"/><stop offset=".25" stop-color="#060310"/></linearGradient>',
  cometa: '<radialGradient id="resplandor"><stop offset="0" stop-color="#e59a7a" stop-opacity=".5"/><stop offset="1" stop-color="#e59a7a" stop-opacity="0"/></radialGradient>',
  envio:
    '<linearGradient id="globoS" x1="0" y1="1" x2=".9" y2="0"><stop offset="0" stop-color="#0c0715" stop-opacity="0"/><stop offset=".45" stop-color="#0c0715" stop-opacity=".2"/><stop offset="1" stop-color="#0c0715" stop-opacity=".72"/></linearGradient>' +
    '<radialGradient id="globoL" cx="-12" cy="-12" r="22" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb08a" stop-opacity=".32"/><stop offset="1" stop-color="#ffb08a" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="quema" cx="0" cy="2" r="44" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".95"/><stop offset=".4" stop-color="#ffa24e" stop-opacity=".75"/><stop offset="1" stop-color="#e2603a" stop-opacity=".15"/></radialGradient>' +
    `<path id="en" d="${ENVOLTURA}"/><path id="gj" d="${compacta(GAJOS)}"/>`,
}

export function lavanda(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')

  const hayC = enCurso(s.contextoMs, ahoraMs)
  const hayL = enCurso(s.limiteMs, ahoraMs)
  const antesC = hayC ? s.contextoAntes : s.contexto
  const antesL = hayL ? s.limiteAntes : s.limite
  const w0 = s.trabajoAntes
  const w1 = s.trabajando ? 1 : 0
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const reglas: string[] = [CSS_EVENTO[ev ?? ''] ?? '']
  const calma = sosiego(s, ahoraMs, reglas, [[1, 0.45]])

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const creceC = c !== cA
  // Un cambio de hasta 2 puntos no se nota en el color: se evita dibujar el campo dos veces.
  const funde = Math.abs(c - cA) > 0.02
  const altoMata = (v: number) => 0.62 + 0.38 * v
  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('xe', `opacity:${w0}`))
  // El color anterior queda debajo y el nuevo aparece encima: así la transición solo anima opacidad.
  if (funde) reglas.push(pasoC('xo', 'opacity:0'))
  if (creceC) reglas.push(pasoC('xm', `transform:scaleY(${altoMata(cA).toFixed(4)})`))
  reglas.push(`.ce{${coloresCampo(0.95).slice(0, 140)}}.cn{${coloresCampo(c)}}${funde ? `.cv{${coloresCampo(cA)}}` : ''}`)
  const compartido: string[] = []
  const florece = (html: string) => {
    if (!funde) return `<g class="cn">${html}</g>`
    const id = `q${compartido.length}`
    compartido.push(`<g id="${id}">${html}</g>`)
    return `<use href="#${id}" class="cv"/><g class="xo"><use href="#${id}" class="cn"/></g>`
  }
  const racha = ev === 'rayo'
  const dobla = racha && !funde
  if (racha) reglas.push(`.rf{animation-delay:${retraso()}}`)
  const campoAtras =
    `<path d="${LOMA}" fill="url(#loma)"/>${PATIO}${COLMENAS}` +
    florece(`${borde(false)}<g clip-path="url(#tierra)"><use href="#su"/>${bandas(0, dobla)}<use href="#br"/></g>${borde(true)}${bandas(1, dobla)}`)
  const campoDelante = OLAS.map((o, i) => `<g class="vi" style="transform-origin:0 ${o.y}px;${fase(8, K_VIENTO, 6 - i * 0.55)}">${florece(pinta(o.bs, dobla))}</g>`).join('')

  const vapor =
    s.trabajando || hayTrabajo
      ? `<g class="xe" opacity="${w1}">${[0, 1, 2, 3, 4].map(i => `<g class="va" style="${fase(9, 1.6, i * 1.8)}"><use href="#vh"${i % 2 ? ' transform="scale(-1 1)"' : ''}/></g>`).join('')}</g>`
      : ''
  const fuego =
    s.trabajando || hayTrabajo
      ? `<g class="xe" opacity="${w1}"><circle cx="270" cy="643" r="38" fill="url(#farol)" opacity=".7"/>${FLAMAS.map((d, i) => `<g class="ll" style="${fase(0.7 + i * 0.4, 1.3, i * 0.3, 2)}"><path d="${d}" fill="${['#ff9a3c', '#ffe08a'][i]}"/></g>`).join('')}</g>`
      : ''
  const usado = unidad(s.limite, 0)
  const usadoA = unidad(antesL, 0)
  const NR = RAMOS.length
  const ra = unionItems(NR, 1 - usado, 1 - usadoA, usado !== usadoA)
  if (ra.total > ra.desde) reglas.push(ra.sale ? pasoL('xbo', 'opacity:1') : pasoL('xbi', 'opacity:0'))
  const cuelga = (js: number[]) => js.map(j => ramo(RAMOS[j]!)).join('')
  const ramos = cuelga(ORDEN.slice(0, ra.desde)) + (ra.total > ra.desde ? `<g ${ra.sale ? 'class="xbo" opacity="0"' : 'class="xbi"'}>${cuelga(ORDEN.slice(ra.desde, ra.total))}</g>` : '')

  const estrellas = ESTRELLAS.map((e, g) => `<path class="e" style="${fase([5, 7, 9][g % 3]!, 1, g * 1.7)}" d="${e.d}" stroke-width="${e.w}"/>`).join('')

  const matas = MATAS.map((m, i) => {
    const g = MATAS_SVG[i]!
    const base = `transform-origin:${m.x}px 1012px`
    const golpe =
      racha ? ` class="gs" style="${base};animation-delay:${retraso()}"` : ev === 'compacta' ? ` class="pn${m.x > XV ? '' : ' pn1'}" style="${base};animation-delay:${retraso()}"` : ''
    return `<g${golpe}><g class="xm" style="${base};transform:scaleY(${altoMata(c).toFixed(4)})"><g class="sw" style="${base};${fase(m.dur * 2, K_VIENTO, m.d, 2)}">
<path d="${g.hojas}" fill="#2b3a33"/><path d="${g.tallos}" fill="none" stroke="#3b4c3a" stroke-width="3" stroke-linecap="round"/>${florece(g.cabezas)}</g></g></g>`
  }).join('')

  const ret = `style="animation-delay:${retraso()}"`
  const golondrinas = [[0, 0, 1], [-48, -22, 0.85], [-40, 26, 0.9], [-96, -6, 0.75], [-110, 40, 0.8], [-150, -30, 0.7], [-176, 14, 0.66]]
    .map(([dx, dy, e], i) => `<g transform="translate(${dx} ${dy}) scale(${e})"><path d="${GOLONDRINA}"/><g class="al al${i % 3}" ${ret}><path d="${ALA}"/></g></g>`)
    .join('')
  const evento =
    ev === 'fugaz'
      ? `<g class="mx" ${ret}><g class="my" ${ret}><g class="me" ${ret}><g class="mw" ${ret}><path d="${POLILLA}" fill="#d9cdb8"/><path d="${POLILLA}" transform="scale(-1 1)" fill="#cfc2ac"/></g><path d="M0-3V4" stroke="#8d7f6c" stroke-width="2" stroke-linecap="round"/></g></g></g>`
      : ev === 'cometa'
        ? `<g class="gx" ${ret}><g class="gy" ${ret}><g fill="#120b1c">${golondrinas}</g></g></g>`
        : ev === 'rayo'
          ? POLVILLO.map((d, j) => `<g class="rv${j}" ${ret}><path d="${d}" fill="#b9a0f2"/></g>`).join('')
          : ev === 'compacta'
            ? `<defs>${POLEN.nubes}</defs><g stroke="#ffeab8" stroke-linecap="round">${[true, false].map(der => `<g class="po${der ? '' : ' po1'}" ${ret}>${POLEN.grupos.filter(p => p.x > XV - 20 === der).map(p => `<use href="#pl${p.v}" transform="translate(${p.x} ${p.y})scale(${p.e})"/>`).join('')}</g>`).join('')}</g>`
            : ''
  const albor = ev === 'cometa' ? `<ellipse class="cg" ${ret} cx="1000" cy="480" rx="900" ry="190" fill="url(#resplandor)"/>` : ''
  const globos =
    ev === 'envio'
      ? [
          [1530, 330, 0.44, -6, 34, '#5d4470', '#8c6890', 0.5, false],
          [1418, 352, 0.7, -10, 48, '#2a4262', '#9a8a72', 0.42, false],
          [1246, 338, 1.15, -8, 60, '#7e3229', '#bf833c', 0, true],
        ]
          .map(
            ([x, y, e, dx, dy, b, f, br, ll]) =>
              `<g transform="translate(${x} ${y}) scale(${e})"><g class="gl" style="--dx:${dx}px;--dy:${dy}px;animation-delay:${retraso()}">${globo(b as string, f as string, br as number, ll as boolean, ret)}</g></g>`,
          )
          .join('')
      : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xt0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xt1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="232" y="${y}" class="iv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="232" y="${y}" class="iv xt${i}" opacity="0">${pct(previo)}</text>` : ''}`

  const indicador = `<g class="ind"><g transform="translate(2 9)scale(.92)">${CARRETA}
<text x="22" y="45" class="ie">${etq.contexto}</text>${valor(50, s.contexto, s.contextoTxt, 0, fundeC)}
<text x="22" y="101" class="ie">${etq.limite}</text>${valor(106, s.limite, s.limiteTxt, 1, fundeL)}</g></g>`

  // Tests: la lámpara de señal del poste del secadero destella verde si pasan o parpadea en rojo si fallan.
  const colorSenal = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (colorSenal)
    reglas.push(
      `.sn{opacity:0;animation:sn 2.4s ease-in-out 1 both}@keyframes sn{${ev === 'aprueba' ? '0%{opacity:0}12%,24%{opacity:1}38%{opacity:.12}52%,62%{opacity:1}84%,100%{opacity:0}' : '0%{opacity:0}6%,14%{opacity:1}22%{opacity:.08}30%,38%{opacity:1}46%{opacity:.08}54%,68%{opacity:1}88%,100%{opacity:0}'}}`,
    )
  const senal = `<g transform="translate(-25 6)"><path d="M236.1 565v9h-1.2v-9Z" fill="#1a0f17"/><path d="M232.6 574h6.8l-.6 2h-5.6ZM232.6 582.4h6.8v1.6h-6.8Z" fill="#241520"/><path d="M233.4 576h5.2v6.4h-5.2Z" fill="#2e2638"/>${
    colorSenal
      ? `<g class="sn" style="animation-delay:${retraso()}"><ellipse cx="242" cy="654" rx="46" ry="6" fill="url(#sng)" opacity=".55"/><circle cx="236" cy="579" r="34" fill="url(#sng)"/><path d="M233.4 576h5.2v6.4h-5.2Z" fill="${colorSenal}"/></g>`
      : ''
  }${luzEspera(s, ahoraMs, reglas, 'translate(236 579)', 125, `<ellipse cy="75" rx="90" ry="10" fill="url(#leg)"/><path d="M-2.6-3h5.2v6.4h-5.2Z" fill="${AMBAR}"/><path d="M-1.2-1.8h2.4v4h-2.4Z" fill="#fff0cc"/>`)}</g>`

  const ayuda = s.clawd ? cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, 2.3, ev === 'cometa' || ev === 'envio' ? retraso() : '') : ''
  const clawd = s.clawd ? (enTarea(s) ? RAMO_K : '') + escenaClawd(s, ahoraMs, ev, reglas, CLAWD_GALPON) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const luzFarol = `<circle cx="336" cy="588" r="46" fill="url(#farol)"/>`
  const farol = `<path d="M335.4 556h1.2v22h-1.2Z" fill="#1d1119"/>${calma(0, racha ? `<g class="fz" ${ret}>${luzFarol}</g>` : `<g class="ll" style="${fase(3.2, 1, 0, 2)}">${luzFarol}</g>`)}<path d="M332 582h8l2 3v10h-12v-10Z" fill="#ffe0a0"/><path d="M331 579h10v3h-10ZM330 594h12v2.5h-12ZM335.4 582h1.2v12h-1.2Z" fill="#2a1720"/>`
  const charco = '<ellipse cx="346" cy="674" rx="190" ry="30" fill="url(#farol)" opacity=".4"/>'

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0a0718"/><stop offset=".45" stop-color="#1a1133"/><stop offset=".78" stop-color="#342250"/><stop offset="1" stop-color="#5c3566"/></linearGradient>
<radialGradient id="ocaso" cx="1020" cy="600" r="760" gradientTransform="matrix(1 0 0 .26 0 444)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9a4f6c" stop-opacity=".55"/><stop offset=".55" stop-color="#6a3a63" stop-opacity=".22"/><stop offset="1" stop-color="#4d2c58" stop-opacity="0"/></radialGradient>
${CIELO_DEFS}${PASTO_DEFS}${LOMAS_DEFS}${CASA_DEFS}${GEOMETRIA}${TERRENO_DEFS}<radialGradient id="lustre"><stop offset="0" stop-color="#c9b8ff" stop-opacity=".18"/><stop offset="1" stop-color="#c9b8ff" stop-opacity="0"/></radialGradient><linearGradient id="fondoV" x1="0" y1="820" x2="0" y2="1010" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0b0716" stop-opacity="0"/><stop offset="1" stop-color="#0b0716" stop-opacity=".5"/></linearGradient>
<linearGradient id="loma" x1="0" y1="640" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2140"/><stop offset=".4" stop-color="#292040"/><stop offset="1" stop-color="#34294c"/></linearGradient>
<linearGradient id="bruma3" x1="0" y1="600" x2="0" y2="740" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3b2e5a" stop-opacity=".7"/><stop offset=".5" stop-color="#3b2e5a" stop-opacity=".22"/><stop offset="1" stop-color="#3b2e5a" stop-opacity="0"/></linearGradient>
<linearGradient id="surco" x1="0" y1="610" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2c2338"/><stop offset=".3" stop-color="#1d1520"/><stop offset="1" stop-color="#140e14"/></linearGradient>
<radialGradient id="calido" cx="338" cy="586" r="125" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffc06c" stop-opacity=".75"/><stop offset=".3" stop-color="#e08546" stop-opacity=".4"/><stop offset=".65" stop-color="#7a3a30" stop-opacity=".18"/><stop offset="1" stop-color="#120910" stop-opacity=".55"/></radialGradient><radialGradient id="brasa" cy="1" r="1"><stop offset="0" stop-color="#ffd27a"/><stop offset=".5" stop-color="#e8632a"/><stop offset="1" stop-color="#5a1c18"/></radialGradient>
<radialGradient id="sombra"><stop offset="0" stop-color="#07040a" stop-opacity=".9"/><stop offset=".6" stop-color="#07040a" stop-opacity=".5"/><stop offset="1" stop-color="#07040a" stop-opacity="0"/></radialGradient>
<radialGradient id="farol"><stop offset="0" stop-color="#ffd690" stop-opacity=".9"/><stop offset=".4" stop-color="#f2a35a" stop-opacity=".35"/><stop offset="1" stop-color="#f2a35a" stop-opacity="0"/></radialGradient>
${DEFS_EVENTO[ev ?? ''] ?? ''}${colorSenal ? `<radialGradient id="sng"><stop offset="0" stop-color="${colorSenal}" stop-opacity=".7"/><stop offset=".25" stop-color="${colorSenal}" stop-opacity=".2"/><stop offset="1" stop-color="${colorSenal}" stop-opacity="0"/></radialGradient>` : ''}${ESPIGA}${DEF_ESPIGA}${COLMENA}${VAPOR_DEF}<clipPath id="cj"><path d="M-9-90H250V26H-9Z"/></clipPath>${DEFS_CAMPO}${compartido.join('')}${RAMO}${s.ayudantes || s.ayudantesAntes ? RAMITO : ''}
<clipPath id="tierra"><path d="${SUELO}"/></clipPath><g id="su"><path d="${SUELO}" fill="url(#surco)"/><path d="${HILERAS}" fill="#241c38"/></g><g id="br"><rect x="-30" y="600" width="1700" height="140" fill="url(#bruma3)"/><g fill="#45386a" fill-opacity=".18">${BRUMA_CRESTA.map(d => `<path d="${d}"/>`).join('')}</g></g>
</defs><style>
.e{stroke:#f4eeff;stroke-linecap:round;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
.nu{animation-name:nu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nu{from{transform:translateX(-40px)}to{transform:translateX(40px)}}
.ll{animation-name:ll;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ll{from{opacity:.75}to{opacity:1}}
.va{animation-name:va;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes va{0%{opacity:0;transform:translate(284px,494px)scale(.16)}7%{opacity:1}55%{opacity:.8}100%{opacity:0;transform:translate(352px,318px)scale(1.5)}}
.vi{animation-name:vi;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes vi{0%,100%{transform:skewX(.5deg)}34%{transform:skewX(-3.9deg)}52%{transform:skewX(-2.1deg)}68%{transform:skewX(-3deg)}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:rotate(-2deg)}to{transform:rotate(2.6deg)}}
.ie{font:700 13px Georgia,serif;letter-spacing:1.5px;font-variant-numeric:lining-nums;fill:#dccbf2}.iv{font:700 27px Georgia,serif;font-variant-numeric:lining-nums;fill:#fbf3ff;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/><rect width="1600" height="700" fill="url(#ocaso)"/>${estrellas}
${LUNA}
<g class="nu" style="${fase(140, 1, 0, 2)}">${NUBES_SVG}</g>${albor}${globos}
${LOMAS}
${TERRENO}${CASA_SVG}${CASA_PIE}${ENCINA_SVG}${ENCINA_PIE}
${campoAtras}${ayuda}${campoDelante}
<ellipse cx="350" cy="820" rx="760" ry="190" fill="url(#lustre)"/>${calma(0, racha ? `<g class="fz" ${ret}>${charco}</g>` : charco)}${racha ? `<path class="ro" ${ret} d="M0 340H1600V1000H0Z" fill="url(#rg)"/>` : ''}
${GRANERO}${fuego}
${ramos}${racha ? `<path class="fo" ${ret} d="${COBERTIZO.fondo[0]}" fill="#0d0710"/>` : ''}
${racha ? `<g class="fs" ${ret}>${farol}</g>` : farol}
${vapor}${GRANERO_FRENTE}${senal}
${clawd}
<rect y="820" width="1600" height="200" fill="url(#fondoV)"/>${matas}
${evento}
${indicador}
</svg>`
}
