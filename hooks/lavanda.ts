import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, cuadrilla, DEFS_FIESTA, DEFS_SUENO, escala as escalaK, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, type Tarea, zetas } from './clawd.ts'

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
const K_VIENTO = 2.6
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
  { id: 'a', semilla: 411, matas: 4, filas: [[1, 15], [0.78, 13], [0.54, 9], [0.3, 6]], L: 54, w: 7, perfil: 'fina', etapas: 3, tonos: 3 },
  { id: 'c', semilla: 413, matas: 6, filas: [[1, 14], [0.72, 12], [0.4, 7]], L: 56, w: 7.6, perfil: 'media', etapas: 3, tonos: 3 },
  { id: 'd', semilla: 414, matas: 8, filas: [[1, 7], [0.55, 5]], L: 74, w: 14, perfil: 'lejos', etapas: 2, tonos: 2 },
]
const PASO = 400
function tira(n: Nivel) {
  const { r, n: u } = azar(n.semilla)
  const capas = Array.from({ length: n.etapas }, () => Array.from({ length: n.tonos }, () => ''))
  let cuerpo = ''
  let falda = ''
  let tallos = ''
  for (let i = 0; i < n.matas; i++) {
    const cx = i * PASO + u(-16, 16)
    const cy = u(-10, 10)
    const e = u(0.92, 1.1)
    const X = (v: number) => R(cx + v * e)
    const Y = (v: number) => R(cy + v * e)
    cuerpo += `M${X(-146)} ${Y(-8)}C${X(-150)} ${Y(-84)} ${X(-78)} ${Y(-126)} ${X(0)} ${Y(-126)}C${X(80)} ${Y(-126)} ${X(152)} ${Y(-82)} ${X(146)} ${Y(-6)}C${X(80)} ${Y(14)} ${X(-80)} ${Y(14)} ${X(-146)} ${Y(-8)}Z`
    if (n.perfil !== 'lejos')
      for (let j = 0; j < (n.perfil === 'fina' ? 12 : 8); j++) {
        const t = -1 + (2 * (j + u(0.1, 0.9))) / (n.perfil === 'fina' ? 12 : 8)
        const [bx, by] = [t * 128, -10 - 26 * (1 - t * t)]
        const [tx, ty] = [t * 128 + t * u(24, 44) + u(-8, 8), u(2, 16) - 6 * t * t]
        falda += `M${X(bx - 7)} ${Y(by)}Q${X((bx + tx) / 2 + t * 10)} ${Y(by - 4)} ${X(tx)} ${Y(ty)}L${X(bx + 8)} ${Y(by + 4)}Z`
      }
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
  return { ...n, cuerpo, falda, tallos, capas }
}
const TIRAS = NIVELES.map(tira)

// Paleta por nivel: [sombra, medio, luz] en flor y en botón.
const FLOR: Record<string, string[]> = { a: ['#4a2f8c', '#7450bd', '#a98be6'], c: ['#4b3489', '#7153b3', '#9d83d8'], d: ['#4f3b86', '#7d64b8'] }
const BOTON: Record<string, string[]> = { a: ['#27323a', '#3a494c', '#56665f'], c: ['#2a343f', '#3b484f', '#536162'], d: ['#363f49', '#53605f'] }
const pct01 = (x: number) => Math.min(1, Math.max(0, x))
const etapaT = (c: number, k: number, n: number) => pct01(Math.pow(pct01(c / 0.92), 0.72) * n - k)
const GEOMETRIA = TIRAS.map(t => `<path id="c${t.id}" d="${t.cuerpo}"/>${t.falda && `<path id="h${t.id}" d="${compacta(t.falda, 0)}" fill="#3f5148"/>`}${t.tallos && `<path id="s${t.id}" d="${compacta(t.tallos, 0)}" stroke="#4d6050" stroke-width="3.4" fill="none"/>`}${t.capas.map((cp, k) => cp.map((d, tono) => `<path id="f${t.id}${k}${tono}" d="${compacta(d, 0)}"/>`).join('')).join('')}`).join('')
const BRUMA = '#463a6b'
function defsCampo(c: number, suf = '') {
  const tira = (t: (typeof TIRAS)[number], id: string, bruma: number) => {
    const total = Array.from({ length: t.etapas }, (_, k) => etapaT(c, k, t.etapas))
    const media = total.reduce((a, b) => a + b, 0) / t.etapas
    const vela = (col: string) => mezcla(col, BRUMA, bruma)
    const cuerpo = vela(mezcla(t.id === 'd' ? '#2a2f3a' : '#1f2a29', t.id === 'd' ? '#352a5c' : '#2a1f4e', media))
    const flores = Array.from({ length: t.tonos }, (_, tono) => t.capas.map((_, k) => `<use href="#f${t.id}${k}${tono}" fill="${vela(mezcla(BOTON[t.id]![tono]!, FLOR[t.id]![tono]!, total[k]!))}"/>`).join('')).join('')
    return `<g id="t${id}${suf}"><use href="#c${t.id}" fill="${cuerpo}"/>${t.falda && `<use href="#h${t.id}"/>`}${t.tallos && `<use href="#s${t.id}"/>`}${flores}</g>`
  }
  return TIRAS.map(t => tira(t, t.id, 0)).join('') + tira(TIRAS[2]!, 'e', 0.42)
}
// Borde del campo: matas apoyadas en la cresta que asoman sobre ella, para que el campo no termine en una línea cortada.
const borde = (delante: boolean, suf: string) => {
  let d = ''
  for (const [ini, dy] of [[-210, 1], [-60, 5]] as const)
    for (let x: number = ini; x < 1660; ) {
      const [xa, s] = [Math.max(-30, x), (crestaY(Math.max(-30, x)) - YV) / H + 0.01]
      const e = (K * s) / PASO
      const cerca = s > 0.3
      const largo = (cerca ? 5.6 : 7.4) * PASO * e
      const [y0, y1] = [crestaY(xa), crestaY(Math.min(1640, x + largo))]
      if (cerca === delante) d += `<use href="#t${cerca ? 'c' : 'e'}${suf}" transform="translate(${R(x)} ${(y0 + dy).toFixed(1)}) rotate(${((Math.atan2(y1 - y0, largo) * 180) / Math.PI).toFixed(1)}) scale(${e.toFixed(3)})"/>`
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
  const giro = (m === 4 ? [0, 2, 1, 3][i % 4]! : i * (m === 6 ? 5 : 3)) % m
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
const CORTES = [0, 715, 760, 9999]
const bandas = (capa: number, suf: string, racha: boolean) =>
  BANDAS.filter(b => b.usos.length && b.y > CORTES[capa]! && b.y <= CORTES[capa + 1]!).map(b => {
    const usos = b.usos.map(x => `<use href="#t${b.nivel}${suf}"${x ? ` x="${x}"` : ''}/>`).join('')
    return `<g transform="translate(${R(XV + b.dx * b.e)} ${R(b.y)})scale(${b.e.toFixed(3)})">${racha && b.s > 0.42 ? `<g class="rf rf${b.s > 0.8 ? 2 : b.s > 0.6 ? 1 : 0}">${usos}</g>` : usos}</g>`
  }).join('')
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

// Contorno de follaje: recorre un polígono y le saca hojas irregulares hacia afuera.
function hojoso(pts: P[], paso: number, amp: number, n: Azar) {
  let area = 0
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]!; area += a[0] * b[1] - b[0] * a[1] })
  const sg = area > 0 ? 1 : -1
  let d = `M${g1(pts[0]![0])} ${g1(pts[0]![1])}`
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]!
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const k = Math.max(1, Math.round(l / paso))
    const [nx, ny] = [(sg * (b[1] - a[1])) / l, (-sg * (b[0] - a[0])) / l]
    let t0 = 0
    for (let j = 1; j <= k; j++) {
      const t1 = j === k ? 1 : (j + n(-0.3, 0.3)) / k
      const m = t0 + (t1 - t0) * n(0.3, 0.7)
      const h = amp * n(0.5, 1.5)
      d += `Q${g1(a[0] + (b[0] - a[0]) * m + nx * h)} ${g1(a[1] + (b[1] - a[1]) * m + ny * h)} ${g1(a[0] + (b[0] - a[0]) * t1)} ${g1(a[1] + (b[1] - a[1]) * t1)}`
      t0 = t1
    }
  })
  return d + 'Z'
}
const oval = (x: number, y: number, rx: number, ry: number, n: Azar, k = 9): P[] => Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2; const f = n(0.86, 1.14); return [x + Math.cos(a) * rx * f, y + Math.sin(a) * ry * f] })
// Pasto: tres franjas de manojos en <defs>; cada línea de suelo las repite.
const { r: rp, n: npa } = azar(718)
const PASTO_DEFS = [0, 1, 2].map(i => {
  let d = ''
  for (let x = 0; x < 62; x += npa(4, 17))
    for (let j = 0, k = Math.round(npa(2, 4.4)); j < k; j++) {
      const [h, l] = [npa(3, 8), (j - (k - 1) / 2) * 1.8 + npa(-1, 1)]
      const b = x + (j - (k - 1) / 2) * 1.3
      d += `M${g1(b - 0.7)} 1L${g1(b + l)} ${-h}L${g1(b + 0.8)} 1Z`
    }
  return `<path id="pa${i}" d="${compacta(d)}"/>`
}).join('')
function pasto(linea: (x: number) => number, x0: number, x1: number, e = 1) {
  let d = ''
  for (let x = x0; x < x1 - 30 * e; x += 66 * e) {
    const [y0, y1] = [linea(x), linea(Math.min(x1, x + 62 * e))]
    d += `<use href="#pa${Math.floor(rp() * 3)}" transform="translate(${R(x)} ${g1(y0)})${Math.abs(y1 - y0) > 0.6 ? `rotate(${g1((Math.atan2(y1 - y0, 62 * e) * 180) / Math.PI)})` : ''}${e === 1 ? '' : `scale(${e})`}"/>`
  }
  return d
}

const { n: nc } = azar(711)
const nube = (x: number, y: number, w: number, h: number) => {
  const N = 11
  const top = Array.from({ length: N }, (_, i): P => [x + (w * i) / (N - 1), y - h * Math.pow(Math.sin((Math.PI * i) / (N - 1)), 0.8) * nc(0.55, 1.15)])
  const bot = Array.from({ length: N - 2 }, (_, i): P => [x + w - (w * (i + 1)) / (N - 1), y + h * 0.28 * Math.sin((Math.PI * (i + 1)) / (N - 1)) * nc(0.4, 1.1)])
  return curva([...top, ...bot], true, 0)
}
const VELOS = [[1130, 300, 520, 26], [1290, 338, 420, 20], [980, 392, 460, 17], [60, 352, 430, 18], [-60, 396, 330, 15], [330, 268, 300, 10], [1210, 214, 330, 13]].map(([x, y, w, h]) => ({ y: y!, h: h!, d: nube(x!, y!, w!, h!) }))
const CIELO_DEFS =
  '<linearGradient id="velo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9d8bc9" stop-opacity=".5"/><stop offset=".45" stop-color="#6a5796" stop-opacity=".3"/><stop offset="1" stop-color="#4a3a72" stop-opacity="0"/></linearGradient>' +
  '<radialGradient id="halo"><stop offset="0" stop-color="#e6dcff" stop-opacity=".42"/><stop offset=".12" stop-color="#cdbdf5" stop-opacity=".22"/><stop offset=".4" stop-color="#9d88d8" stop-opacity=".08"/><stop offset="1" stop-color="#9d88d8" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="lunag" cx=".4" cy=".38" r=".68"><stop offset="0" stop-color="#fffaf0"/><stop offset=".62" stop-color="#f0e8f4"/><stop offset="1" stop-color="#c3b5da"/></radialGradient><radialGradient id="mar"><stop offset="0" stop-color="#a99cc0" stop-opacity=".5"/><stop offset=".6" stop-color="#a99cc0" stop-opacity=".28"/><stop offset="1" stop-color="#a99cc0" stop-opacity="0"/></radialGradient>'
const LUNA = '<circle cx="312" cy="300" r="330" fill="url(#halo)"/><circle cx="312" cy="300" r="31" fill="url(#lunag)"/><g fill="url(#mar)"><ellipse cx="303" cy="291" rx="17" ry="12" transform="rotate(-28 303 291)"/><ellipse cx="315" cy="297" rx="13" ry="11"/><ellipse cx="302" cy="306" rx="11" ry="13" transform="rotate(18 302 306)"/><ellipse cx="326" cy="288" rx="7" ry="6"/><ellipse cx="318" cy="317" rx="10" ry="5"/></g>'
const NUBES = compactar( `<g fill="url(#velo)">${VELOS.map(v => `<path d="${v.d}"/>`).join('')}</g>`)

const MONTANA: P[] = [[-40, 520], [90, 508], [230, 500], [380, 488], [520, 466], [640, 440], [735, 424], [800, 428], [880, 446], [1000, 474], [1140, 494], [1300, 506], [1460, 510], [1640, 516]]
const LOMA1: P[] = [[-40, 536], [80, 520], [210, 516], [340, 528], [480, 546], [640, 552], [800, 548], [960, 540], [1080, 522], [1200, 502], [1330, 488], [1460, 492], [1560, 504], [1640, 508]]
const LOMA2: P[] = [[-40, 556], [80, 548], [200, 552], [330, 566], [480, 580], [640, 584], [800, 590], [960, 590], [1100, 582], [1240, 572], [1380, 566], [1500, 556], [1640, 548]]
const enLinea = (pts: P[], x: number) => {
  for (let i = 1; i < pts.length; i++)
    if (x <= pts[i]![0]) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
    }
  return pts[pts.length - 1]![1]
}
const { r: ra, n: na } = azar(712)
// Setos y arboledas lejanos: un solo contorno por grupo, con copas desiguales y algún ciprés.
const arboleda = (linea: P[], tramos: [number, number][], e: number) =>
  tramos.map(([x0, x1]) => {
    let d = `M${R(x0)} ${R(enLinea(linea, x0) + 4)}`
    let y = enLinea(linea, x0) - 1
    d += `L${R(x0)} ${R(y)}`
    for (let x = x0; x < x1; ) {
      const w = na(7, 19) * e
      const x2 = Math.min(x1, x + w)
      const y2 = enLinea(linea, x2) - (x2 >= x1 ? 0 : na(1, 6) * e)
      d += ra() < 0.12 ? `L${g1(x + 1)} ${g1(y)}Q${g1(x + 1.5)} ${g1(y - 13 * e)} ${g1(x + 4 * e)} ${g1(y - na(17, 25) * e)}Q${g1(x + 6.5 * e)} ${g1(y - 13 * e)} ${g1(x + 7 * e)} ${g1(y)}L${g1(x2)} ${g1(y2)}` : `C${g1(x - w * 0.08)} ${g1(y - w * na(0.5, 0.85))} ${g1(x2 + w * 0.08)} ${g1(y2 - w * na(0.45, 0.8))} ${g1(x2)} ${g1(y2)}`
      ;[x, y] = [x2, y2]
    }
    return d + `L${R(x1)} ${R(enLinea(linea, x1) + 4)}Z`
  }).join('')
const cresta = (pts: P[]) => `${curva(pts, false, 0)}V720H-40Z`
const LOMAS_DEFS =
  '<linearGradient id="mo" x1="0" y1="424" x2="0" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#33284f"/><stop offset="1" stop-color="#4a3058"/></linearGradient>' +
  '<linearGradient id="l1" x1="0" y1="486" x2="0" y2="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#32284f"/><stop offset="1" stop-color="#43335f"/></linearGradient>' +
  '<linearGradient id="l2" x1="0" y1="546" x2="0" y2="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#241c3b"/><stop offset="1" stop-color="#352a50"/></linearGradient>'
const LOMAS = compactar(
  `<path d="${cresta(MONTANA)}" fill="url(#mo)"/>` +
  `<path d="${arboleda(LOMA1, [[40, 150], [470, 560], [905, 1000], [1090, 1130]], 0.7)}" fill="#2f264b"/><path d="${cresta(LOMA1)}" fill="url(#l1)"/>` +
  `<path d="${arboleda(LOMA2, [[-30, 60], [150, 200], [520, 680], [760, 800], [985, 1090]], 1)}" fill="#1f1834"/><path d="${cresta(LOMA2)}" fill="url(#l2)"/>` +
  '<g fill="#ffc874"><circle cx="168" cy="546" r="1.5"/><circle cx="181" cy="547" r="1.1" opacity=".7"/><circle cx="1448" cy="552" r="1.3" opacity=".8"/></g>')

const { n: ng } = azar(716)
const PRADO: P[] = [[1010, 634], [1080, 618], [1150, 606], [1230, 600], [1320, 598], [1410, 600], [1500, 605], [1580, 611], [1640, 616]]
const prado = (x: number) => enLinea(PRADO, x)
const TERRENO_DEFS =
  '<linearGradient id="prado" x1="0" y1="596" x2="0" y2="636" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3f365a"/><stop offset=".5" stop-color="#30284a"/><stop offset="1" stop-color="#211a33"/></linearGradient>' +
  '<linearGradient id="sombraC" x1="0" y1="606" x2="0" y2="628" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d0916" stop-opacity=".85"/><stop offset=".5" stop-color="#0d0916" stop-opacity=".45"/><stop offset="1" stop-color="#0d0916" stop-opacity="0"/></linearGradient>' +
  '<linearGradient id="camino" x1="0" y1="608" x2="0" y2="632" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5f5174"/><stop offset="1" stop-color="#382e4e"/></linearGradient>' +
  '<linearGradient id="pie" x1="0" y1="590" x2="0" y2="609" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#150f20" stop-opacity="0"/><stop offset="1" stop-color="#150f20" stop-opacity=".6"/></linearGradient>'
const briznas = (k: number, x0: number, x1: number, y0: number, y1: number) => Array.from({ length: k }, () => { const [x, y, w] = [ng(x0, x1), ng(y0, y1), ng(3, 9)]; return y < prado(x) + 3 ? '' : `M${x} ${y}q${g1(w / 2)}-1.4 ${w} 0q-${g1(w / 2)} .3-${w} 0Z` }).join('')
const TERRENO = compactar(
  `<g fill="#372e52">${pasto(prado, 1070, 1640, 0.8)}</g><path d="${curva(PRADO, false, 0)}V680H1010Z" fill="url(#prado)"/>` +
  `<path d="${briznas(17, 1090, 1630, 603, 628)}" fill="#54486f" fill-opacity=".6"/><path d="${briznas(14, 1090, 1630, 606, 630)}" fill="#171125" fill-opacity=".55"/>` +
  // sombras hacia el espectador y la derecha: la luna queda detrás, a la izquierda
  '<path d="M1206 606H1388L1424 628H1228Z" fill="url(#sombraC)"/><path d="M1166 609H1196L1214 628H1180ZM1392 607H1406L1424 626H1406ZM1482 612H1512L1584 630C1566 634 1508 634 1494 630Z" fill="url(#sombraC)"/>' +
  '<path d="M1254 607H1271C1271 613 1276 619 1282 634H1246C1249 624 1254 614 1254 607Z" fill="url(#camino)"/>')

const { r: rc, n: np } = azar(713)
function cipres(x: number, y: number, h: number, w: number) {
  const N = Math.round(h / 7)
  const ancho = (t: number) => w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.7) * (1 - 0.2 * t)
  const contorno: P[] = [...Array.from({ length: N }, (_, i): P => [x - ancho(i / N) * np(0.86, 1.08), y - 4 - (h - 4) * (i / N)]), [x + np(-1, 1), y - h], ...Array.from({ length: N }, (_, i): P => { const t = 1 - (i + 1) / N; return [x + ancho(t) * np(0.86, 1.08), y - 4 - (h - 4) * t] })]
  let luz = ''
  for (let i = 0; i < h / 7; i++) {
    const t = rc() * 0.92
    const [lx, ly] = [x - ancho(t) * np(0.25, 0.92), y - 6 - (h - 8) * t]
    const l = np(4, 9)
    luz += `M${g1(lx)} ${g1(ly)}q${g1(-l * 0.22)} ${g1(-l * 0.6)} ${g1(l * 0.12)} ${g1(-l)}q${g1(l * 0.2)} ${g1(l * 0.6)} ${g1(-l * 0.12)} ${g1(l)}Z`
  }
  return { d: `M${x - 1.6} ${y + 1.5}L${x - 1.1} ${y - 7}H${x + 1.1}L${x + 1.6} ${y + 1.5}Z` + hojoso(contorno, 7, 1.3, np), luz: limpio(luz) }
}
const CIP = [cipres(1170, 611, 70, 7.5), cipres(1187, 612, 106, 9.5), cipres(1399, 609, 78, 8.5)]
const CIP2 = [cipres(936, 626, 62, 7.5), cipres(951, 627, 43, 6)]
const pintaCip = (v: typeof CIP) => `<path d="${v.map(q => q.d).join('')}" fill="#151020"/><path d="${v.map(q => q.luz).join('')}" fill="#2c2443"/>`
const CIPRESES = compactar( pintaCip(CIP))

const postigo = (x: number, y: number, h: number) => `M${x} ${y}h5.5v${h}h-5.5Z`
const ventana = (x: number, y: number, w: number, h: number, luz: string) =>
  `<path d="M${x - 1} ${y - 1.6}h${w + 2}v${h + 3.4}h-${w + 2}Z" fill="#6a5c7c"/><path d="M${x} ${y}h${w}v${h}h-${w}Z" fill="${luz}"/><path d="M${x + w / 2 - 0.5} ${y}h1v${h}h-1ZM${x} ${y + h * 0.45}h${w}v1h-${w}Z" fill="${luz === '#17101f' ? '#2c2338' : '#8a5230'}"/><path d="${postigo(x - 7, y - 0.5, h + 1)}${postigo(x + w + 1.5, y - 0.5, h + 1)}" fill="#3f4a6b"/><path d="M${x - 7} ${y - 0.5}h1v${h + 1}h-1ZM${x + w + 1.5} ${y - 0.5}h1v${h + 1}h-1Z" fill="#6a769c"/>`
const { n: nk } = azar(714)
const tejas = (x0: number, x1: number, dx0: number, dx1: number, y0: number, y1: number, k: number) => Array.from({ length: k - 1 }, (_, i) => { const t = (i + 1) / k; return `M${g1(x0 + (x1 - x0) * t)} ${y1}L${g1(x0 + dx0 + (x1 - dx1 - x0 - dx0) * t)} ${y0}` }).join('')
const alero = (x0: number, x1: number, y: number) => { let d = `M${x0} ${y}H${x1}V${y + 2}`; for (let x = x1; x > x0 + 1; x -= 4) d += `q-2 2.6-4 0`; return d + 'Z' }
const piedras = (x0: number, x1: number, y0: number, y1: number, k: number) => Array.from({ length: k }, () => { const [x, y, w] = [nk(x0, x1 - 9), nk(y0, y1), nk(4, 8)]; return `M${x} ${y}h${w}v2.4h-${w}Z` }).join('')
const CASA_DEFS =
  '<linearGradient id="muro" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#6b5d80"/><stop offset=".5" stop-color="#4c4060"/><stop offset="1" stop-color="#382d49"/></linearGradient>' +
  '<linearGradient id="muro2" x1="0" y1="0" x2="1" y2=".2"><stop offset="0" stop-color="#3a304b"/><stop offset="1" stop-color="#2e2540"/></linearGradient>' +
  '<linearGradient id="teja2" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="#8a5a70"/><stop offset=".45" stop-color="#643c52"/><stop offset="1" stop-color="#40263a"/></linearGradient>' +
  '<radialGradient id="ventana"><stop offset="0" stop-color="#ffc874" stop-opacity=".5"/><stop offset=".25" stop-color="#ffb862" stop-opacity=".2"/><stop offset=".6" stop-color="#ffb060" stop-opacity=".05"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>'
const Y0 = 609
const arbusto = (x: number, y: number, rx: number, ry: number): [string, string] => {
  const base = (f: number, dx: number, dy: number): P[] => { const N = 8; return [[x + dx - rx * f, y + 1], ...Array.from({ length: N - 1 }, (_, i): P => { const a = Math.PI - (Math.PI * (i + 1)) / N; return [x + dx + Math.cos(a) * rx * f * nk(0.92, 1.08), y + dy - Math.sin(a) * ry * f * nk(0.9, 1.12)] }), [x + dx + rx * f, y + 1]] }
  return [hojoso(base(1, 0, 0), 4, 1.6, nk), hojoso(base(0.6, -rx * 0.26, -ry * 0.28).map(([a, b]): P => [a, Math.min(b, y - ry * 0.22)]), 3.4, 1.4, nk)]
}
const pintaArb = (v: [string, string][]) => `<path d="${v.map(a => a[0]).join('')}" fill="#1b1729"/><path d="${v.map(a => a[1]).join('')}" fill="#3b3353"/>`
const CASA = compactar(
  `<path d="M1208 534V${Y0}H1324V534Z" fill="url(#muro)"/><path d="M1324 562V${Y0 - 1}H1386V562Z" fill="url(#muro2)"/><path d="M1324 562h9l-9 34Z" fill="#1c1428" opacity=".5"/>` +
  `<path d="${piedras(1212, 1320, 542, 602, 17)}" fill="#8677a0" fill-opacity=".2"/><path d="${piedras(1212, 1320, 542, 602, 14)}${piedras(1328, 1384, 570, 602, 8)}" fill="#1c1428" fill-opacity=".28"/>` +
  // zócalo de piedra: hiladas desiguales en el arranque del muro
  `<path d="${(() => { let d = ''; for (let x = 1208; x < 1386; ) { const w = Math.min(1386 - x, nk(5, 11)); if (x > 1248 && x < 1276) { x += w; continue } const h = nk(4, 6.5); d += `M${g1(x + 0.4)} ${Y0}v-${h}h${g1(w - 0.8)}v${h}Z`; x += w } return d })()}" fill="#7d6f94" fill-opacity=".34"/>` +
  `<path d="M1208 588H1324V${Y0}H1208ZM1324 590H1386V${Y0 - 1}H1324Z" fill="url(#pie)"/>` +
  `<path d="M1290 518V498H1301V518Z" fill="#5a4a68"/><path d="M1297 518V498H1301V518Z" fill="#2f2540"/><path d="M1288 496.5h15v3h-15Z" fill="#7a5266"/>` +
  `<path d="M1200 534L1219 511H1314L1332 534ZM1324 546H1381L1392 562H1324Z" fill="url(#teja2)"/><path d="${tejas(1200, 1332, 19, 18, 511, 534, 17)}${tejas(1318, 1392, 10, 11, 546, 562, 10)}" stroke="#2a1524" stroke-opacity=".4" stroke-width=".9"/>` +
  `<path d="M1219 511H1314L1315.5 513H1217.5Z" fill="#b98a9c" opacity=".7"/><path d="${alero(1202, 1330, 534)}${alero(1324, 1390, 562)}" fill="#2a1a2c"/>` +
  ventana(1226, 547, 10, 14, '#ffcf7a') + ventana(1260, 547, 10, 14, '#17101f') + ventana(1294, 547, 10, 14, '#17101f') + ventana(1292, 577, 11, 15, '#ffc26a') + ventana(1350, 574, 9, 12, '#17101f') +
  `<path d="M1253 ${Y0}V583Q1253 574 1262.5 574Q1272 574 1272 583V${Y0}Z" fill="#6a5c7c"/><path d="M1255.5 ${Y0}V584Q1255.5 576.5 1262.5 576.5Q1269.5 576.5 1269.5 584V${Y0}Z" fill="#2b2036"/><path d="M1262 577h1V${Y0}h-1Z" fill="#17101f"/>` +
  `<path d="M1250 ${Y0 - 2}h25l1.5 3.6h-28Z" fill="#8f7fa3"/><path d="M1248.5 ${Y0 + 1.6}h28v1.6h-28Z" fill="#2a2038"/>` +
  `<g fill="url(#ventana)"><circle cx="1231" cy="554" r="40"/><circle cx="1298" cy="585" r="40"/></g><path d="M1284 610H1312L1322 622H1288Z" fill="#ffc26a" opacity=".1"/>` +
  (() => { const v: P[] = [[1206, 610], [1204, 590], [1205, 566], [1203, 548], [1206, 537], [1222, 536.5], [1238, 538], [1226, 543], [1216, 546], [1213, 556], [1217, 566], [1212, 576], [1214, 590], [1211, 600], [1213, 610]]; return `<path d="${hojoso(v, 4, 1.9, nk)}" fill="#20222e"/><path d="${Array.from({ length: 16 }, () => { const y = nk(539, 602); const x = nk(1203, y < 546 ? 1226 : 1211); return `M${x} ${y}q1.8-2.6 4.2-1q-1.4 2.8-4.2 1Z` }).join('')}" fill="#48506a"/>` })())
const PIES: [string, string][] = [arbusto(1203, 613, 11, 11), arbusto(1217, 614, 8, 6), arbusto(1330, 613, 10, 9), arbusto(1343, 614, 7, 5), arbusto(1388, 613, 9, 12), arbusto(1379, 615, 7, 6), arbusto(1178, 615, 8, 5)]
const pieLinea = (x: number) => (x < 1200 || x > 1390 ? prado(x) + 9 : 612)
const CASA_PIE = compactar( pintaArb(PIES) + `<g fill="#282140">${pasto(pieLinea, 1158, 1246, 0.9)}${pasto(pieLinea, 1280, 1420, 0.9)}</g><g fill="#54486f">${pasto(x => pieLinea(x) + 3, 1166, 1246, 0.7)}${pasto(x => pieLinea(x) + 3, 1290, 1420, 0.7)}</g>`)
const CIPRESES2 = compactar( `${pintaCip(CIP2)}${pintaArb([arbusto(927, 632, 9, 7), arbusto(938, 634, 9, 9), arbusto(949, 633, 8, 7), arbusto(960, 632, 8, 5)])}<g fill="#282140">${pasto(() => 633, 908, 975)}</g>`)

const { n: nt } = azar(715)
const LOBULOS = [[1436, 572, 20, 13], [1457, 550, 28, 20], [1486, 528, 32, 22], [1522, 522, 31, 21], [1552, 541, 29, 21], [1572, 566, 23, 15], [1502, 556, 34, 18], [1540, 566, 22, 13], [1470, 570, 22, 12]] as const
const lobulo = (dx: number, dy: number, f: number, v: readonly (readonly [number, number, number, number])[]) => v.map(([x, y, a, b]) => hojoso(oval(x + dx, y + dy, a * f, b * f, nt, 9), 10, 3.4, nt)).join('')
const ARBOL = compactar(
  // tronco con raíces que se abren y se hunden en el pasto
  `<path d="M1476 616C1484 613 1489 607 1490 597C1484 588 1474 580 1460 573L1464 568C1477 573 1487 579 1494 586C1496 577 1495 566 1492 552L1499 551C1502 564 1504 574 1503 586C1510 577 1521 571 1536 566L1538 571C1524 577 1512 586 1506 597C1506 606 1510 612 1520 616C1512 615 1508 615 1504 617C1500 614 1496 614 1493 618C1489 615 1483 615 1476 616Z" fill="#140e1d"/>` +
  '<path d="M1476 616C1484 613 1489 607 1490 597C1488 593 1486 590 1483 587C1489 590 1493 593 1495 597C1496 606 1494 612 1489 615C1485 614 1481 615 1476 616Z" fill="#2c2341"/>' +
  `<path d="${lobulo(2, 2, 1, LOBULOS)}" fill="#130d1c"/><path d="${LOBULOS.map(q => lobulo(nt(-5, -1), nt(-7, -2), nt(0.8, 0.93), [q])).join('')}" fill="#211a33"/>` +
  `<path d="${LOBULOS.flatMap(([x, y, a, b]) => Array.from({ length: Math.round(a / 7) }, () => { const t = nt(-2.9, -0.9); const f = nt(0.35, 0.86); const k = nt(2, 5); return hojoso(oval(x - 3 + Math.cos(t) * a * f, y - 3 + Math.sin(t) * b * f, k * 1.5, k * 0.8, nt, 4), 6.5, 2, nt) })).join('')}" fill="#332950"/>` +
  `<path d="${LOBULOS.slice(0, 7).flatMap(([x, y, a, b]) => Array.from({ length: 4 }, () => { const t = nt(-2.8, -1.5); const f = nt(0.6, 0.95); const [px, py] = [x - 3 + Math.cos(t) * a * f, y - 4 + Math.sin(t) * b * f]; return `M${g1(px)} ${g1(py)}q2.2-3 5.4-1.2q-2 3.2-5.4 1.2Z` })).join('')}" fill="#554878"/>`)
const ARBOL_PIE = compactar( `<g fill="#282140">${pasto(x => prado(x) + 11, 1464, 1540)}</g><g fill="#54486f">${pasto(x => prado(x) + 14, 1470, 1540, 0.7)}</g>`)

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
const defEspiga = (c: number, suf = '') => `<g id="es${suf}"><path d="M-.9 6h1.8L.5-50h-1Z" fill="#46573f"/>${TONOS_ESPIGA.map(([v, f], i) => `<use href="#e${i}" fill="${mezcla(v!, f!, Math.min(1, Math.pow(c / 0.8, 0.8)))}"/>`).join('')}</g>`

const { n: nh } = azar(717)
const LOMA_PTS: P[] = [[-40, 654], [80, 647], [200, 645], [300, 647], [400, 649], [560, 648], [700, 642], [780, 637]]
const lomaY = (x: number) => enLinea(LOMA_PTS, x)
const suelta = (k: number, x0: number, x1: number, y0: number, y1: number) => Array.from({ length: k }, () => `M${nh(x0, x1)} ${nh(y0, y1)}q${nh(3, 7)}-1.6 ${nh(8, 13)} 0q-${nh(3, 6)} .4-${nh(7, 11)} 0Z`).join('')
const PATIO = compactar(`<g fill="#2a2140">${pasto(lomaY, -30, 226, 1.1)}${pasto(lomaY, 470, 760)}</g><path d="${suelta(18, 0, 640, 660, 692)}" fill="#4b3f66" fill-opacity=".5"/><path d="${suelta(14, 0, 640, 658, 692)}" fill="#130e1d" fill-opacity=".5"/><path d="M244 652H464L520 672H262Z" fill="url(#sombraG)"/>`)
const GALPON_PIE = compactar(`<path d="M240 655v-3.5q6-2 13 0v3.5ZM417 655v-3.5q6-2 12 0v3.5ZM455 648v-3q5-1.5 9 0v3Z" fill="#5b4d6b"/><g fill="#1a1427">${pasto(() => 654, 212, 248, 0.6)}${pasto(x => 654 - (x - 430) * 0.16, 428, 482, 0.8)}</g><g fill="#4b3f66">${pasto(() => 656, 206, 246, 0.6)}${pasto(x => 657 - (x - 430) * 0.16, 432, 486, 0.7)}</g>`)
const GALPON_LUNA = '<path d="M234 554L258 513H457L440 554Z" fill="url(#lunaT)"/><path d="M258 512.5H457.5L456.7 514.5H257Z" fill="#a37c96" opacity=".75"/>'
const GALPON_DEFS = '<linearGradient id="lunaT" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#a98bb8" stop-opacity=".38"/><stop offset=".6" stop-color="#a98bb8" stop-opacity=".08"/><stop offset="1" stop-color="#a98bb8" stop-opacity="0"/></linearGradient><linearGradient id="sombraG" x1="0" y1="652" x2="0" y2="673" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0a0711" stop-opacity=".8"/><stop offset="1" stop-color="#0a0711" stop-opacity="0"/></linearGradient>'

const crestaD = (dy = 0) => Array.from({ length: 24 }, (_, i): P => [-30 + i * 73, crestaY(-30 + i * 73) + dy]).map((p, i) => `${i ? 'L' : 'M'}${xy(p)}`).join('')
const SUELO = `${crestaD()}V1020H-30Z`
// Bruma sobre la cresta: franjas que siguen la curva y se apilan para fundirse; sin desenfoque, que la app recalcula en cada cuadro.
const BRUMA_CRESTA = [10, 22, 36, 52].map(h => compacta(`${crestaD(-6)}${Array.from({ length: 13 }, (_, i) => {
  const x = 1653 - i * 140
  return `L${xy([x, crestaY(x) + h + 6 * Math.sin(x / 140 + h)])}`
}).join('')}Z`, 0))

const ESTRELLAS = Array.from({ length: 6 }, (_, g) => ({ w: [1.5, 3, 1.9, 3.6, 2.4, 1.6][g]!, d: compacta(Array.from({ length: 12 }, () => `M${n(0, 1600)} ${n(14, 430) * (r() < 0.5 ? 1 : 0.7)}h0`).join('')) }))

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
  for (let j = 0; j < 3; j++) {
    const bx = m.x + (j - 1) * 14 + n(-6, 6)
    const h = m.h * n(0.22, 0.36)
    const sg = j === 1 ? n(-0.4, 0.4) : j - 1
    hojas += `M${R(bx - 2)} 1012Q${R(bx + sg * h * 0.25)} ${R(1012 - h * 0.6)} ${R(bx + sg * h * 0.55)} ${R(1012 - h)}Q${R(bx + sg * h * 0.2)} ${R(1012 - h * 0.5)} ${R(bx + 3)} 1012Z`
  }
  return { tallos, cabezas, hojas }
}
const MATAS_SVG = MATAS.map(mata)

const ORDEN = [5, 18, 12, 1, 21, 16, 8, 3, 19, 14, 10, 0, 7, 20, 15, 4, 11, 2, 17, 13, 9, 6]
const RAMOS = [
  ...[273, 283, 293, 303, 313, 323, 333, 343, 353, 363, 373, 383].map(x => ({ x: x + n(-1.5, 1.5), y: 569, l: n(19, 23) })),
  ...[289, 299, 309, 319, 329, 339, 349, 359, 369, 379].map(x => ({ x: x + n(-1.5, 1.5), y: 601, l: n(17, 20) })),
].map((b, i) => ({ ...b, g: n(-6, 6), v: (i * 7 + (i >> 2)) % 3 }))

const ramo = (b: (typeof RAMOS)[number]) => `<use href="#rm${b.v}" transform="translate(${R(b.x)} ${b.y})rotate(${R(b.g)})scale(.82 ${g1(b.l / 24)})"/>`
const RAMO = (() => {
  const { r: a } = azar(63)
  const f1 = (v: number) => v.toFixed(1)
  return [0, 1, 2]
    .map(v => {
      const N = 9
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
        return `M${f1(e.b - 0.6)} ${f1(e.y0)}Q${f1(mx - 1.1)} ${f1(my)} ${f1(tx)} ${f1(ty)}Q${f1(mx + 1.1)} ${f1(my)} ${f1(e.b + 0.6)} ${f1(e.y0)}Z`
      }
      const tono = (e: (typeof es)[number]) => (e.atras ? (e.f > 0.3 ? '#7a58ad' : '#3a2562') : e.f > 0.35 ? '#b08ad6' : e.f > -0.35 ? '#7754b2' : '#53357f')
      const tallos = es.map(e => `M${f1(e.b * 0.3)} 3.6L${f1(e.b)} ${f1(e.y0 + 1)}`).join('')
      const capas = [...es.filter(e => e.atras), ...es.filter(e => !e.atras)].map(e => `<path d="${espiga(e)}" fill="${tono(e)}"/>`).join('')
      return compactar(`<g id="rm${v}"><path d="M-.35 0h.7v2.2h-.7Z" fill="#2a1820"/><path d="M-1.3 .9H1.3L1.6 2.6H-1.6Z" fill="#34412f"/><path d="${tallos}" stroke="#3a4a32" stroke-width=".7"/><path d="M-1.7 2.2h3.4v1.6h-3.4Z" fill="#c9a77a"/>${capas}</g>`)
    })
    .join('')
})()

const GRANERO = `<ellipse cx="356" cy="651" rx="142" ry="10" fill="url(#sombra)"/><ellipse cx="346" cy="657" rx="100" ry="11" fill="url(#farol)" opacity=".38"/>
<path d="M251 558H430V652H251Z" fill="url(#calido)"/>
<path d="M314 566V645M329 566V645M346 566V645M363 566V645M381 566V645M397 566V645M414 566V645" stroke="#2a1622" stroke-opacity=".28"/>
<path d="M251 558L303 565V645L251 652Z" fill="#12090f" opacity=".38"/><path d="M251 652L303 645H430V652Z" fill="#160b10" opacity=".45"/>
<path d="M266 567H420V569.5H266ZM282 599H420V601.5H282Z" fill="#24131b"/>
<path d="M380 634h32v13h-32Z" fill="#24151d"/><path d="M382 634c6-6 11-6 15-2c5-5 11-5 15 0Z" fill="#4a2f70"/>`

const GRANERO_FRENTE = `<path d="M426 652V556L445 521L464 558V645Z" fill="url(#lado)"/>
<path d="M433 650V543M441 649V529M449 648V529M457 646V544" stroke="#140d19" stroke-opacity=".55"/>
<path d="M440 554L457 513L479 560L464 559L445 521Z" fill="#1d1018"/>
<path d="M234 554L258 513H457L440 554Z" fill="url(#teja)"/>
<path d="M262 554L284 513M290 554L311 513M319 554L339 513M347 554L366 513M376 554L394 513M404 554L421 513" stroke="#1a0e16" stroke-opacity=".4"/>
<path d="M232 553H441V558H232Z" fill="#1b0f16"/><path d="M238 558H432V564H238Z" fill="#1d1118"/>
<path d="M244 558h7v95h-7ZM419 558h7v95h-7Z" fill="#1a0f17"/><path d="M251 648H419V652H251Z" fill="#26151c"/>${GALPON_LUNA}${GALPON_PIE}`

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
const GALPON: P = [330, 650]
const CAJON: P = [390, 650]
const UMBRAL: P = [330, 670]
const CANASTO: P = [212, 670]
const VARA: P = [390, 601]
const D_TAREA = 14
const ATRAS: P = [362, 650]
const PUNTOS_TAREA: [number, number, number, number][] = [[0, ...GALPON, 1], [0.05, ...GALPON, 1], [0.11, ...CAJON, 1], [0.2, ...CAJON, 1], [0.24, ...ATRAS, -1], [0.27, ...ATRAS, 1], [0.4, ...ATRAS, 1], [0.44, ...CAJON, 1], [0.5, ...CAJON, -1], [0.59, ...UMBRAL, -1], [0.71, ...CANASTO, -1], [0.77, ...CANASTO, 1], [0.89, ...UMBRAL, 1], [0.97, ...GALPON, 1], [1, ...GALPON, 1]]
const TAREA = recorrido('kt', PUNTOS_TAREA, D_TAREA)
const cabeza = (p: P) => [p[0], p[1] - 53]
const RAMO_KF = [[0, 396, 640, 0], [11, 396, 640, 0], [14, 394, 618, 1], [16, ...cabeza(TAREA.lugar(0.16)), 1], [20, ...VARA, 1], [44, ...VARA, 1], [50, ...cabeza(TAREA.lugar(0.5)), 1], [59, ...cabeza(TAREA.lugar(0.59)), 1], [71, ...cabeza(TAREA.lugar(0.71)), 1], [74, 184, 630, 1], [76.9, 178, 650, 0], [77, 396, 640, 0], [100, 396, 640, 0]]
const SECO_KF = [[0, 0], [22, 0], [42, 1], [77, 1], [78, 0], [100, 0]]
const ramoEn = ([x, y, o]: number[]) => `transform:translate(${+x!.toFixed(1)}px,${+y!.toFixed(1)}px);opacity:${+o!.toFixed(2)}`
const ramo2 = (clase: string, seco: string) => `<g class="${clase}" opacity="0"><use href="#rm1" transform="scale(.82 .85)"/><use ${seco} href="#rm1" transform="scale(.82 .85)" style="filter:grayscale(.75) brightness(.8)"/></g>`
const RAMO_K = ramo2('ktc', 'class="ktd"')
const CANASTO_SVG = `<path d="M165 669H192L204 673.5C196 676 172 675.5 165 669Z" fill="#07040a" fill-opacity=".6"/><path d="M167 655c0-6 1-10 2-12h1l-1 12zm5 0c1-7 2-11 4-13h1l-3 13zm6 0c0-5 2-9 4-11h1l-3 11zm5 0c1-6 3-9 5-10h1l-4 10z" fill="#6d5a7e"/><path d="M162 656h32l-4 15h-24z" fill="#5c3f27"/><path d="M164 661h29M166 666h25" stroke="#3a2617" stroke-width="1.2"/><path d="M161 654h34v3h-34z" fill="#7d5a3a"/>`
const CLAWD_GALPON: EscenaK = {
  reposo: GALPON,
  chat: 1,
  dur: D_TAREA,
  tarea: TAREA,
  css:
    `.ktc{animation:ktc ${D_TAREA}s linear infinite}@keyframes ktc{${kfs(RAMO_KF, ramoEn)}}` +
    `.ktd{animation:ktd ${D_TAREA}s linear infinite}@keyframes ktd{${kfs(SECO_KF, ([o]) => `opacity:${o}`)}}`,
  paso: f => (muestra(RAMO_KF, f)[2]! > 0 ? (TAREA.lugar(f)[0] < 300 ? CANASTO : CAJON) : null),
  suelta: (f, d1, t) => {
    const [x, y, o] = muestra(RAMO_KF, f) as [number, number, number]
    const cesta = TAREA.lugar(f)[0] < 300
    const enCabezaYa = (f >= 0.16 && f < 0.2) || (f >= 0.44 && f < 0.71)
    const llega = enCabezaYa ? cabeza(cesta ? CANASTO : CAJON) : [x, y]
    const fondo = cesta ? [178, 650] : [396, 640]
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
    sitio: [374, 748],
    ciclo: 3,
    mano: '<g class="za yb0"><g id="yt0" transform="translate(.8 4)rotate(20)"><path d="M1.2-.7H-3.4V.7H1.2z" fill="#8a6238"/><path d="M-3.4-.5C-4.8-5-10.4-6.6-14-2.8C-10.6-4-7-2.8-5.2 .8L-3.4 .8z" fill="#cdd5ea"/><path d="M-14-2.8C-10.6-4-7-2.8-5.2 .8L-4.3 .8C-5.8-3.6-10.4-4.9-14-2.8z" fill="#7f89a8"/></g></g>',
    efecto: `<g class="zb yb0" opacity="0"><g transform="translate(-9 3)rotate(-24)"><use href="#rz"/></g><g transform="translate(-5 2)rotate(14)"><use href="#rz"/></g><g transform="translate(-12.5 5)rotate(-50)"><use href="#rz"/></g></g>`,
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,90%,100%{transform:none}22%,58%{transform:rotate(6deg)}36%,72%{transform:translateX(-1.6px)rotate(-9deg)}}.za{animation-name:za;transform-origin:.8px 4px}@keyframes za{0%,8%,90%,100%{transform:none}22%,58%{transform:rotate(38deg)}36%,72%{transform:rotate(-46deg)}42%,78%{transform:rotate(-40deg)}}.zb{animation-name:zb}@keyframes zb{0%,33%{opacity:0;transform:none}36%{opacity:1;transform:none}46%{opacity:1;transform:translate(-2px,-9px)}58%{opacity:0;transform:translate(-4px,-3px)}59%,69%{opacity:0;transform:none}72%{opacity:1;transform:none}82%{opacity:1;transform:translate(-2px,-9px)}94%,100%{opacity:0;transform:translate(-4px,-3px)}}',
  },
  {
    sitio: [300, 749],
    ciclo: 3.4,
    mano: '<g id="yt1"><path d="M4.4-4.5C3.6-7 4.9-8.6 5.6-8C6.2-6.8 6.1-5.6 6-4.5C6.4-7.4 7.4-9.6 8.3-9.2C9-7.6 8.8-6 8.6-4.5C9.2-7 10.4-8.8 11.2-8.2C11.6-7 11.4-5.6 11-4.5C11.6-6.2 12.6-7.4 13.2-6.8C13.4-6 13.2-5.2 12.8-4.5z" fill="#9478da"/><path d="M3-5H14L12.6 .3H4.4z" fill="#8f673c"/><path d="M3.4-3.4H13.6L13.4-2.8H3.6zM3.9-1.5H13.1L12.9-.9H4.1z" fill="#5c3f27"/><path d="M2.7-5.6H14.3V-4.6H2.7z" fill="#b58752"/></g>',
    efecto: `<g class="zc yb1" opacity="0"><use href="#rz"/><g transform="rotate(-24)"><use href="#rz"/></g><g transform="rotate(24)"><use href="#rz"/></g></g>`,
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,10%,92%,100%{transform:none}26%{transform:translate(-2px,.6px)rotate(-12deg)}42%{transform:translateY(-1.6px)}52%{transform:none}64%{transform:scale(1.05,.92)}74%{transform:none}}.zc{animation-name:zc}@keyframes zc{0%,24%{opacity:0;transform:translate(-5px,6px)rotate(-30deg)}28%{opacity:1;transform:translate(-5px,3px)rotate(-30deg)}44%{opacity:1;transform:translate(1px,-12px)rotate(-16deg)}54%{opacity:1;transform:translate(6px,-12px)rotate(10deg)}64%{opacity:1;transform:translate(8.5px,-4.6px)}67%,100%{opacity:0;transform:translate(8.5px,-4.6px)}}',
  },
  {
    sitio: [226, 748],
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
  '.fs{animation:fs 2.6s ease-in-out both;transform-origin:404px 564px}@keyframes fs{0%,6%,100%{transform:none}20%{transform:rotate(-24deg)}38%{transform:rotate(15deg)}56%{transform:rotate(-10deg)}74%{transform:rotate(5deg)}88%{transform:rotate(-2deg)}}' +
  '.fz{animation:fz 2.6s linear both}@keyframes fz{0%,9%{opacity:1}14%{opacity:.25}20%{opacity:.8}25%{opacity:.08}40%{opacity:.12}46%{opacity:.7}52%{opacity:.2}66%{opacity:.85}72%{opacity:.6}84%,100%{opacity:1}}' +
  '.fo{opacity:0;animation:fo 2.6s linear both}@keyframes fo{0%,9%{opacity:0}14%{opacity:.5}20%{opacity:.12}25%{opacity:.66}40%{opacity:.62}46%{opacity:.2}52%{opacity:.55}66%{opacity:.1}72%{opacity:.25}84%,100%{opacity:0}}' +
  '.ro{opacity:0;animation:ro 2.6s ease-in-out both}@keyframes ro{0%{opacity:0}22%{opacity:.42}58%{opacity:.36}100%{opacity:0}}'

const CSS_EVENTO: Partial<Record<string, string>> = {
  fugaz:
    '.mx{animation:mx 2.6s linear 1 both}@keyframes mx{0%{transform:translate(1470px,1030px)}25%{transform:translate(1420px,880px)}50%{transform:translate(1380px,760px)}75%{transform:translate(1284px,640px)}100%{transform:translate(1231px,556px)}}' +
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
  // Un brillo que cruza el campo: una sola capa barata en vez de mecer cada banda de matas.
  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('xe', `opacity:${w0}`))
  const brisa =
    s.trabajando || hayTrabajo
      ? `<g class="xe" opacity="${w1}">${[0, 0.45].map(d => `<g class="bz" style="${fase(7.5, K_VIENTO, d * 7.5)}"><rect x="-700" y="600" width="620" height="420" fill="url(#brisa)"/></g>`).join('')}</g>`
      : ''
  // El color anterior queda debajo y el nuevo aparece encima: así la transición solo anima opacidad.
  if (funde) reglas.push(pasoC('xo', 'opacity:0'))
  if (creceC) reglas.push(pasoC('xm', `transform:scaleY(${altoMata(cA).toFixed(4)})`))
  const florece = (capa: (suf: string) => string) => (funde ? `${capa('v')}<g class="xo">${capa('')}</g>` : capa(''))
  const racha = ev === 'rayo'
  if (racha) reglas.push(`.rf{animation-delay:${retraso()}}`)
  const campoAtras =
    `<path d="${LOMA}" fill="url(#loma)"/>${PATIO}` +
    florece(suf => `${borde(false, suf)}<g clip-path="url(#tierra)"><use href="#su"/>${bandas(0, suf, racha)}<use href="#br"/></g>${borde(true, suf)}${bandas(1, suf, racha)}`)
  const campoDelante = florece(suf => bandas(2, suf, racha)) + (brisa && `<g clip-path="url(#tierra)">${brisa}</g>`)

  const usado = unidad(s.limite, 0)
  const usadoA = unidad(antesL, 0)
  const NR = RAMOS.length
  const ra = unionItems(NR, 1 - usado, 1 - usadoA, usado !== usadoA)
  if (ra.total > ra.desde) reglas.push(ra.sale ? pasoL('xbo', 'opacity:1') : pasoL('xbi', 'opacity:0'))
  const ramos = ORDEN.slice(0, ra.total)
    .map((j, i) => {
      const html = ramo(RAMOS[j]!)
      return i < ra.desde ? html : ra.sale ? `<g class="xbo" opacity="0">${html}</g>` : `<g class="xbi">${html}</g>`
    })
    .join('')

  const estrellas = ESTRELLAS.map((e, g) => `<path class="e" style="${fase([5, 7, 9][g % 3]!, 1, g * 1.7)}" d="${e.d}" stroke-width="${e.w}"/>`).join('')

  const matas = MATAS.map((m, i) => {
    const g = MATAS_SVG[i]!
    const base = `transform-origin:${m.x}px 1012px`
    const golpe =
      racha ? ` class="gs" style="${base};animation-delay:${retraso()}"` : ev === 'compacta' ? ` class="pn${m.x > XV ? '' : ' pn1'}" style="${base};animation-delay:${retraso()}"` : ''
    return `<g${golpe}><g class="xm" style="${base};transform:scaleY(${altoMata(c).toFixed(4)})"><g class="sw" style="${base};${fase(m.dur * 2, K_VIENTO, m.d, 2)}">
<path d="${g.hojas}" fill="#2b3a33"/><path d="${g.tallos}" fill="none" stroke="#3b4c3a" stroke-width="3" stroke-linecap="round"/>${florece(suf => (suf ? g.cabezas.replaceAll('#es"', '#esv"') : g.cabezas))}</g></g></g>`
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
  const albor = ev === 'cometa' ? `<ellipse class="cg" ${ret} cx="1000" cy="600" rx="900" ry="170" fill="url(#resplandor)"/>` : ''
  const globos =
    ev === 'envio'
      ? [
          [1214, 214, 0.42, -6, 34, '#5d4470', '#8c6890', 0.5, false],
          [1442, 262, 0.62, -10, 48, '#2a4262', '#9a8a72', 0.42, false],
          [1306, 352, 1.05, -8, 70, '#7e3229', '#bf833c', 0, true],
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
    `<text x="236" y="${y}" class="iv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="236" y="${y}" class="iv xt${i}" opacity="0">${pct(previo)}</text>` : ''}`

  const indicador = `<g class="ind">
<path d="M7 20H249V118H7Z" fill="#120c18"/><path d="M3 21Q3 16 8 16H247Q253 16 253 22V64Q253 67 249 67H6Q3 67 3 63ZM4 73Q4 69.5 8 69.5H249Q252 69.5 252 73V115Q252 120 247 120H9Q4 120 4 115Z" fill="url(#madera)"/>
<path d="M8 16H247Q250 16 251.5 18H4Q5.5 16 8 16ZM8 69.5H249L250.5 71H5.5Z" fill="#8d7399" opacity=".55"/><path d="M14 58C80 55 170 61 244 57V58C170 62 80 56 14 59ZM14 29C70 27 120 31 170 29V30C120 32 70 28 14 30ZM14 110C90 114 170 107 244 111V112C170 108 90 115 14 111ZM60 80C120 78 190 82 244 80V81C190 83 120 79 60 81Z" fill="#120b16" opacity=".35"/>
<text x="20" y="49" class="ie">${etq.contexto}</text>${valor(52, s.contexto, s.contextoTxt, 0, fundeC)}
<text x="20" y="101" class="ie">${etq.limite}</text>${valor(104, s.limite, s.limiteTxt, 1, fundeL)}
<use href="#rm0" transform="translate(178 15)rotate(-98)scale(1.9 2)"/><use href="#rm2" transform="translate(180 17)rotate(-84)scale(1.9 2)"/>
</g>`

  // Tests: la lámpara de señal del poste del secadero destella verde si pasan o parpadea en rojo si fallan.
  const colorSenal = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (colorSenal)
    reglas.push(
      `.sn{opacity:0;animation:sn 2.4s ease-in-out 1 both}@keyframes sn{${ev === 'aprueba' ? '0%{opacity:0}12%,24%{opacity:1}38%{opacity:.12}52%,62%{opacity:1}84%,100%{opacity:0}' : '0%{opacity:0}6%,14%{opacity:1}22%{opacity:.08}30%,38%{opacity:1}46%{opacity:.08}54%,68%{opacity:1}88%,100%{opacity:0}'}}`,
    )
  const senal = `<path d="M244 570h-8.6v1.4h8.6ZM236.1 571.4v2.6h-1.2v-2.6Z" fill="#1a0f17"/><path d="M232.6 574h6.8l-.6 2h-5.6ZM232.6 582.4h6.8v1.6h-6.8Z" fill="#241520"/><path d="M233.4 576h5.2v6.4h-5.2Z" fill="#2e2638"/>${
    colorSenal
      ? `<g class="sn" style="animation-delay:${retraso()}"><ellipse cx="242" cy="654" rx="46" ry="6" fill="url(#sng)" opacity=".55"/><circle cx="236" cy="579" r="34" fill="url(#sng)"/><path d="M233.4 576h5.2v6.4h-5.2Z" fill="${colorSenal}"/></g>`
      : ''
  }${luzEspera(s, ahoraMs, reglas, 'translate(236 579)', 125, `<ellipse cy="75" rx="90" ry="10" fill="url(#leg)"/><path d="M-2.6-3h5.2v6.4h-5.2Z" fill="${AMBAR}"/><path d="M-1.2-1.8h2.4v4h-2.4Z" fill="#fff0cc"/>`)}`

  const ayuda = s.clawd ? cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, 2.3, ev === 'cometa' || ev === 'envio' ? retraso() : '') : ''
  const clawd = s.clawd ? (enTarea(s) ? RAMO_K : '') + CANASTO_SVG + escenaClawd(s, ahoraMs, ev, reglas, CLAWD_GALPON) : ''
  if (s.clawd && (ev === 'cometa' || ev === 'envio')) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const luzFarol = `<circle cx="404" cy="590" r="44" fill="url(#farol)"/>`
  const farol = `<path d="M403.3 564h1.4v18h-1.4Z" fill="#1d1119"/>${calma(0, racha ? `<g class="fz" ${ret}>${luzFarol}</g>` : `<g class="ll" style="${fase(3.2, 1, 0, 2)}">${luzFarol}</g>`)}<path d="M400 584h8l2 3v10h-12v-10Z" fill="#ffe0a0"/><path d="M399 581h10v3h-10ZM398 596h12v2.5h-12Z" fill="#2a1720"/>`
  const charco = '<ellipse cx="350" cy="676" rx="190" ry="30" fill="url(#farol)" opacity=".34"/>'

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#07050e"/><stop offset=".45" stop-color="#140d26"/><stop offset=".78" stop-color="#2b1c44"/><stop offset="1" stop-color="#4d2c58"/></linearGradient>
<radialGradient id="ocaso" cx="1020" cy="600" r="760" gradientTransform="matrix(1 0 0 .26 0 444)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9a4f6c" stop-opacity=".55"/><stop offset=".55" stop-color="#6a3a63" stop-opacity=".22"/><stop offset="1" stop-color="#4d2c58" stop-opacity="0"/></radialGradient>
${CIELO_DEFS}${PASTO_DEFS}${LOMAS_DEFS}${CASA_DEFS}${GALPON_DEFS}${GEOMETRIA}${TERRENO_DEFS}<radialGradient id="lustre"><stop offset="0" stop-color="#c9b8ff" stop-opacity=".13"/><stop offset="1" stop-color="#c9b8ff" stop-opacity="0"/></radialGradient><linearGradient id="fondoV" x1="0" y1="820" x2="0" y2="1010" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0b0716" stop-opacity="0"/><stop offset="1" stop-color="#0b0716" stop-opacity=".5"/></linearGradient>
<linearGradient id="loma" x1="0" y1="640" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2140"/><stop offset=".4" stop-color="#292040"/><stop offset="1" stop-color="#34294c"/></linearGradient>
<linearGradient id="brisa" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#d9c8ff" stop-opacity="0"/><stop offset=".5" stop-color="#d9c8ff" stop-opacity=".09"/><stop offset="1" stop-color="#d9c8ff" stop-opacity="0"/></linearGradient>
<linearGradient id="bruma3" x1="0" y1="600" x2="0" y2="740" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3b2e5a" stop-opacity=".7"/><stop offset=".5" stop-color="#3b2e5a" stop-opacity=".22"/><stop offset="1" stop-color="#3b2e5a" stop-opacity="0"/></linearGradient>
<linearGradient id="surco" x1="0" y1="610" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2c2338"/><stop offset=".3" stop-color="#1d1520"/><stop offset="1" stop-color="#140e14"/></linearGradient>
<radialGradient id="calido" cx="404" cy="592" r="175" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#eea45e"/><stop offset=".2" stop-color="#a9583b"/><stop offset=".6" stop-color="#3f2130"/><stop offset="1" stop-color="#1e121b"/></radialGradient>
<radialGradient id="sombra"><stop offset="0" stop-color="#07040a" stop-opacity=".9"/><stop offset=".6" stop-color="#07040a" stop-opacity=".5"/><stop offset="1" stop-color="#07040a" stop-opacity="0"/></radialGradient>
<linearGradient id="lado" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f2639"/><stop offset="1" stop-color="#1b1421"/></linearGradient>
<linearGradient id="bruma2" x1="0" y1="530" x2="0" y2="610" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3d2f5a" stop-opacity="0"/><stop offset="1" stop-color="#3d2f5a" stop-opacity=".75"/></linearGradient>
<radialGradient id="farol"><stop offset="0" stop-color="#ffd690" stop-opacity=".9"/><stop offset=".4" stop-color="#f2a35a" stop-opacity=".35"/><stop offset="1" stop-color="#f2a35a" stop-opacity="0"/></radialGradient>
<linearGradient id="teja" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3448"/><stop offset="1" stop-color="#2c1825"/></linearGradient>
<linearGradient id="madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e2e45"/><stop offset="1" stop-color="#271c2e"/></linearGradient>
${DEFS_EVENTO[ev ?? ''] ?? ''}${colorSenal ? `<radialGradient id="sng"><stop offset="0" stop-color="${colorSenal}" stop-opacity=".7"/><stop offset=".25" stop-color="${colorSenal}" stop-opacity=".2"/><stop offset="1" stop-color="${colorSenal}" stop-opacity="0"/></radialGradient>` : ''}${ESPIGA}${defEspiga(c)}${defsCampo(c)}${funde ? defEspiga(cA, 'v') + defsCampo(cA, 'v') : ''}${RAMO}${s.ayudantes || s.ayudantesAntes ? RAMITO : ''}
<clipPath id="tierra"><path d="${SUELO}"/></clipPath><g id="su"><path d="${SUELO}" fill="url(#surco)"/><path d="${HILERAS}" fill="#241c38"/></g><g id="br"><rect x="-30" y="600" width="1700" height="140" fill="url(#bruma3)"/><g fill="#45386a" fill-opacity=".14">${BRUMA_CRESTA.map(d => `<path d="${d}"/>`).join('')}</g></g>
</defs><style>
.e{stroke:#f4eeff;stroke-linecap:round;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
.nu{animation-name:nu;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes nu{from{transform:translateX(-40px)}to{transform:translateX(40px)}}
.ll{animation-name:ll;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ll{from{opacity:.75}to{opacity:1}}
.bz{animation-name:bz;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes bz{0%{opacity:0;transform:translateX(0)}12%,88%{opacity:1}100%{opacity:0;transform:translateX(2400px)}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:rotate(-2deg)}to{transform:rotate(2.6deg)}}
.ie{font:600 12.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.6px;fill:#c9b6ee}.iv{font:700 24px 'Segoe UI',system-ui,sans-serif;fill:#f4eeff;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/><rect width="1600" height="700" fill="url(#ocaso)"/>${estrellas}
${LUNA}
${globos}
<g class="nu" style="${fase(140, 1, 0, 2)}">${NUBES}</g>
${LOMAS}<rect y="500" width="1600" height="220" fill="url(#bruma2)" opacity=".6"/>${albor}
${TERRENO}${CIPRESES}${CASA}${CASA_PIE}${ARBOL}${ARBOL_PIE}${CIPRESES2}
${campoAtras}${ayuda}${campoDelante}
<ellipse cx="350" cy="820" rx="760" ry="190" fill="url(#lustre)"/>${calma(0, racha ? `<g class="fz" ${ret}>${charco}</g>` : charco)}${racha ? `<rect class="ro" ${ret} width="1600" height="1000" fill="#060310"/>` : ''}
${GRANERO}
${ramos}${racha ? `<path class="fo" ${ret} d="M251 558H430V652H251Z" fill="#0d0710"/>` : ''}
${racha ? `<g class="fs" ${ret}>${farol}</g>` : farol}
${GRANERO_FRENTE}${senal}
${clawd}
<rect y="820" width="1600" height="200" fill="url(#fondoV)"/>${matas}
${evento}
${indicador}
</svg>`
}
