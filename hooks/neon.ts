import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, paseo, recorrido, retrasoTarea, sombra, sprite, zetas } from './clawd.ts'
import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, mezcla, msTrabajados, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado } from './comun.ts'

const SUELO = 885
const AGUA = 897
const f1 = (v: number) => Math.round(v * 10) / 10
const f2 = (v: number) => Math.round(v * 100) / 100
const lado = (x: number) => Math.min(1, Math.max(0, (Math.abs(x - 800) - 350) / 250))

type Estilo = { e: 0 | 1 | 2; gx: number; gy: number; ww: number; wh: number }
type Edif = { x: number; w: number; t: [number, number][]; v: Estilo; pal: number; p: number; techo: string; hueco?: [number, number] }
type V = { x: number; y: number; w: number; h: number; c: number; l: number; t: number }

const LUZ: [string, number][] = [['#ffc46b', 1], ['#ffad5a', 0.5], ['#ffe4b5', 0.9], ['#d4ecff', 0.7], ['#9ec6ff', 0.4], ['#ff70cf', 0.8], ['#62e9ff', 0.75]]
const PALETA = [[0, 0, 1, 2, 2, 4, 1, 0], [3, 3, 3, 2, 4, 4, 6, 3], [0, 2, 3, 1, 4, 5, 6, 0], [0, 1, 2, 0, 5, 1, 4, 2]]
const OPL = [0.5, 0.78, 1]
const CAPA = [
  { fondo: '#3a2462', cornisa: '', vidrio: '' },
  { fondo: '#1c0f38', cornisa: '#28174a', vidrio: '#2a1a4c' },
  { fondo: '#0a0512', cornisa: '#170d26', vidrio: '#120a20' },
]

const ROJAS: [number, number][] = []
function techo(rr: () => number, x: number, w: number, top: number, k: number, seq: string) {
  let d = ''
  let cx = x + 3 + rr() * 6
  const fin = x + w - 3
  for (const tp of seq) {
    if (tp === 't') {
      const tw = Math.round((13 + rr() * 7) * k), th = Math.round(11 * k), lg = Math.round((5 + rr() * 4) * k)
      if (cx + tw > fin) break
      const x0 = Math.round(cx)
      d += `M${x0 + 1} ${top}v-${lg}h2v${lg}zM${x0 + tw - 3} ${top}v-${lg}h2v${lg}zM${x0} ${top - lg}v-${th}h${tw}v${th}zM${x0 - 1} ${top - lg - th}q${f1(tw / 2 + 1)} -${Math.round(th * 0.7)} ${tw + 2} 0z`
      cx += tw + 4 + rr() * 10
    } else if (tp === 'a') {
      const nA = 1 + Math.floor(rr() * 3)
      for (let i = 0; i < nA; i++) {
        const aw = Math.round((7 + rr() * 4) * k), ah = Math.round((5 + rr() * 3) * k)
        if (cx + aw > fin) break
        d += `M${Math.round(cx)} ${top}v-${ah}h${aw}v${ah}z`
        cx += aw + 2
      }
      cx += 4 + rr() * 8
    } else if (tp === 'c') {
      const cw = Math.round((14 + rr() * 10) * k), ch = Math.round((9 + rr() * 6) * k)
      if (cx + cw > fin) break
      d += `M${Math.round(cx)} ${top}v-${ch}h${cw}v${ch}z`
      cx += cw + 4 + rr() * 8
    } else if (tp === 'm') {
      const h = Math.round((20 + rr() * 30) * k), sw = f1(1.6 * k)
      const x0 = Math.round(cx + 2)
      d += `M${x0} ${top}v-${h}h${sw}v${h}zM${x0 - 3} ${Math.round(top - h * 0.55)}h${f1(6 + sw)}v1.4h-${f1(6 + sw)}z`
      if (h > 30 && ROJAS.length < 3) ROJAS.push([f1(x0 + sw / 2), top - h])
      cx += 10
    } else cx += 6 + rr() * 12
  }
  return d
}

const VENT: V[] = []
const VIDRIO = new Map<number, string>()
let PATRONES = ''
let PANOS = ''
function edificio(b: Edif, l: number, rr: () => number) {
  const k = [0.5, 0.75, 1][l]!
  const cp = CAPA[l]!
  let cuerpo = ''
  let cornisa = ''
  const T = b.t
  for (let i = 0; i < T.length; i++) {
    const [ins, top] = T[i]!
    const x0 = b.x + ins
    const w = b.w - 2 * ins
    cuerpo += `M${x0} ${SUELO}V${top}H${x0 + w}V${SUELO}Z`
    if (cp.cornisa) {
      const sig = T[i + 1]
      const ch = f1(2.5 * k)
      if (!sig) cornisa += `M${x0 - 1} ${top}h${w + 2}v${ch}h-${w + 2}z`
      else {
        const a = sig[0] - ins + 1
        cornisa += `M${x0 - 1} ${top}h${a}v${ch}h-${a}zM${x0 + w + 1} ${top}h-${a}v${ch}h${a}z`
      }
    }
  }
  const [insT, topT] = T[T.length - 1]!
  cuerpo += techo(rr, b.x + insT, b.w - 2 * insT, topT, k, b.techo)

  const sesgo = rr()
  const centro = Math.abs(b.x + b.w / 2 - 800) < 360 ? 0.35 : 1
  const pal = PALETA[b.pal]!
  const { e, gx, gy } = b.v
  const ww = f1(e === 0 ? b.v.ww : e === 1 ? gx - 2 : gx - 1.5)
  const hh = e === 2 ? gy - (l === 2 ? 9 : 5) : b.v.wh
  for (let i = 0; i < T.length; i++) {
    const [ins, top] = T[i]!
    const fondo = i === 0 ? SUELO - (l === 2 ? 34 : 4) : T[i - 1]![1]
    const w = b.w - 2 * ins
    const cols = Math.max(1, Math.floor((w - 8 * k) / gx))
    const m = Math.round(b.x + ins + (w - cols * gx) / 2 + gx / 2)
    let tramo: number | null = null
    const cierra = (y: number) => {
      if (l !== 2 || tramo === null) return
      const id = `v${PANOS.length}`
      PATRONES += `<pattern id="${id}" patternUnits="userSpaceOnUse" x="${m - gx / 2}" y="${tramo}" width="${gx}" height="${gy}"><path d="M${gx / 2} 0v${hh}" stroke="${cp.vidrio}" stroke-width="${ww}"/></pattern>`
      PANOS += `<rect x="${m - gx / 2}" y="${tramo}" width="${cols * gx}" height="${y - tramo}" fill="url(#${id})"/>`
      tramo = null
    }
    let y = top + Math.round(gy * 0.5)
    for (; y + hh < fondo - 3; y += gy) {
      if (b.hueco && y + hh > b.hueco[0] && y < b.hueco[1]) {
        cierra(y)
        continue
      }
      tramo ??= y
      let col = 0
      while (col < cols) {
        const largo = e === 0 ? 1 + Math.floor(rr() * 3) : Math.max(1, Math.ceil(cols / (1 + Math.floor(rr() * 3))))
        const on = rr() < b.p * centro
        const t = sesgo * 0.45 + rr() * 0.55
        const cc = pal[Math.floor(rr() * pal.length)]!
        for (let j = col; j < Math.min(cols, col + largo); j++) {
          const x = m + j * gx
          if (l === 2) {
            if (e === 0 && rr() < 0.12) cornisa += `M${f1(x - 4)} ${y + hh + 2}h8v5h-8z`
          }
          if (on) VENT.push({ x, y, w: ww, h: hh, c: rr() < 0.12 ? (cc < 3 ? 1 : 4) : cc, l, t: t + rr() * 0.003 })
        }
        col += largo
      }
    }
    cierra(y)
  }
  if (l === 2) {
    const nS = b.w > 110 ? 2 : 1
    const sw = Math.round((b.w - 16 - (nS - 1) * 10) / nS)
    for (let s = 0; s < nS; s++) {
      const np = Math.max(2, Math.round(sw / 14))
      const pw = f1((sw - (np - 1) * 2) / np)
      const c = [2, 1, 5, 6, 4][Math.floor(rr() * 5)]!
      const t = rr()
      for (let q = 0; q < np; q++) {
        const x = f1(b.x + 8 + s * (sw + 10) + q * (pw + 2) + pw / 2)
        VIDRIO.set(pw, (VIDRIO.get(pw) ?? '') + `M${x} ${SUELO - 22}v15`)
        VENT.push({ x, y: SUELO - 22, w: pw, h: 15, c, l, t: t + q * 0.001 })
      }
    }
  }
  return { cuerpo, cornisa }
}

function fila(semilla: number, l: number, wMin: number, wMax: number, centro: [number, number], lat: [number, number]) {
  const { r } = azar(semilla)
  const out: Edif[] = []
  const k = l ? 0.75 : 0.5
  for (let x = -24; x < 1630; ) {
    const w = Math.round(wMin + r() * (wMax - wMin))
    const top = Math.round(mezcla(centro[0] + r() * (centro[1] - centro[0]), lat[0] + r() * (lat[1] - lat[0]), lado(x + w / 2)))
    const nT = w < 56 ? 1 : r() < 0.4 ? 1 : r() < 0.6 ? 2 : 3
    const hs = Array.from({ length: nT }, () => Math.round((22 + r() * 40) * k))
    const t: [number, number][] = []
    let ins = 0
    for (let i = 0; i < nT; i++) {
      t.push([ins, top + hs.slice(i + 1).reduce((a, c) => a + c, 0)])
      ins += Math.round(w * (0.07 + r() * 0.07))
    }
    const q = r()
    const v: Estilo =
      l === 0
        ? { e: 0, gx: 6, gy: 9, ww: 2, wh: 2 }
        : q < 0.5
          ? { e: 0, gx: Math.round(11 + r() * 3), gy: Math.round(16 + r() * 3), ww: Math.round(4 + r() * 2), wh: Math.round(6 + r() * 3) }
          : q < 0.75
            ? { e: 1, gx: 9, gy: Math.round(15 + r() * 3), ww: 7, wh: 5 }
            : { e: 2, gx: 7, gy: 16, ww: 5.5, wh: 11 }
    const seq = l === 0 ? (r() < 0.3 ? 'm' : '') : ['ta', 'at', 'cm', 'a', 'tc', 'ma', 'x'][Math.floor(r() * 7)]!
    out.push({ x, w, t, v, pal: Math.floor(r() * 4), p: l === 0 ? 0.12 : 0.22 + r() * 0.18, techo: seq })
    x += w - Math.round(r() * 6)
  }
  return out
}

const MASTIL = (x: number, base: number, tip: number) =>
  `M${x - 10} ${base}v-7h20v7zM${x - 1.5} ${base - 7}V${tip}h3V${base - 7}zM${x - 7} ${f1(base - (base - tip) * 0.45)}h14v1.6h-14zM${x - 5} ${f1(base - (base - tip) * 0.72)}h10v1.4h-10z`
const MX = 1318
const MY = 226
const CERCA: Edif[] = [
  { x: -30, w: 138, t: [[0, 334], [14, 300]], v: { e: 0, gx: 20, gy: 28, ww: 9, wh: 14 }, pal: 0, p: 0.5, techo: 'ta' },
  { x: 108, w: 108, t: [[0, 432]], v: { e: 0, gx: 18, gy: 27, ww: 8, wh: 13 }, pal: 3, p: 0.5, techo: 'aca' },
  { x: 214, w: 138, t: [[0, 350], [12, 322], [34, 302]], v: { e: 0, gx: 17, gy: 27, ww: 8, wh: 14 }, pal: 1, p: 0.45, techo: '' },
  { x: 352, w: 96, t: [[0, 468]], v: { e: 1, gx: 12, gy: 26, ww: 10, wh: 9 }, pal: 2, p: 0.45, techo: 'xta' },
  { x: 448, w: 64, t: [[0, 566]], v: { e: 0, gx: 16, gy: 26, ww: 7, wh: 12 }, pal: 0, p: 0.5, techo: 'a' },
  { x: 1046, w: 60, t: [[0, 584]], v: { e: 0, gx: 16, gy: 26, ww: 7, wh: 12 }, pal: 3, p: 0.5, techo: 'c' },
  { x: 1104, w: 92, t: [[0, 472], [8, 458]], v: { e: 1, gx: 12, gy: 26, ww: 10, wh: 10 }, pal: 2, p: 0.45, techo: 'aa', hueco: [500, 558] },
  { x: 1210, w: 162, t: [[0, 330], [16, 300]], v: { e: 0, gx: 21, gy: 28, ww: 9, wh: 15 }, pal: 0, p: 0.5, techo: '' },
  { x: 1372, w: 92, t: [[0, 422]], v: { e: 0, gx: 18, gy: 27, ww: 8, wh: 13 }, pal: 3, p: 0.5, techo: 'xt' },
  { x: 1464, w: 170, t: [[0, 334], [22, 292]], v: { e: 1, gx: 12, gy: 27, ww: 10, wh: 10 }, pal: 1, p: 0.45, techo: 'cxa' },
]
const FILAS = [fila(531, 0, 30, 80, [520, 610], [380, 500]), fila(53, 1, 46, 110, [560, 670], [300, 450]), CERCA]
const CUERPOS = FILAS.map((lista, l) => {
  const { r } = azar(540 + l)
  let cuerpo = ''
  let cornisa = ''
  for (const b of lista) {
    const e = edificio(b, l, r)
    cuerpo += e.cuerpo
    cornisa += e.cornisa
  }
  if (l === 2) {
    cuerpo += MASTIL(283, 302, 240) + MASTIL(MX, 300, MY)
    ROJAS.push([283, 240], [MX, MY])
  }
  const cp = CAPA[l]!
  return `<path d="${cuerpo}" fill="${cp.fondo}"/>` + (cornisa ? `<path d="${cornisa}" fill="${cp.cornisa}"/>` : '')
})
VENT.sort((a, b) => a.t - b.t)
const NV = VENT.length

const VIDRIOS = ['', '', PANOS + [...VIDRIO].map(([w, d]) => `<path d="${d}" stroke="${CAPA[2]!.vidrio}" stroke-width="${w}"/>`).join('')]

const trazos = (lista: V[], l: number, corto = false) => {
  const g = new Map<string, string>()
  for (const v of lista) if (v.l === l) g.set(`${v.c}|${v.w}`, (g.get(`${v.c}|${v.w}`) ?? '') + `M${v.x} ${v.y}v${v.h}`)
  return [...g]
    .map(([key, d]) => {
      const [c, w] = key.split('|')
      const [col, op] = LUZ[+c!]!
      return corto ? `<path d="${d}" class="k${c}" stroke-width="${w}"/>` : `<path d="${d}" stroke="${col}" stroke-opacity="${f1(op * OPL[l]!)}" stroke-width="${w}"/>`
    })
    .join('')
}
const luces = (l: number, ini: number, fin: number) => trazos(VENT.slice(ini, fin), l)

const reflejos = (lista: V[], corto = false) => {
  const g = LUZ.map(() => '')
  for (const v of lista)
    if (v.l === 2 && v.y > 700) {
      const y = f1(AGUA + 4 + (SUELO - v.y - v.h) * 0.5)
      const j = Math.round((v.x * 7 + v.y * 3) % 5) - 2
      g[v.c] += `M${f1(v.x - v.w / 2 - 1 + j)} ${y}h${f1(v.w + 2)}m${f1(-v.w * 0.8 - 2 - j)} ${f1(3 + v.h * 0.2)}h${f1(v.w * 0.6)}`
    }
  return g.map((d, c) => (d ? corto ? `<path d="${d}" class="j${c}"/>` : `<path d="${d}" stroke="${LUZ[c]![0]}" stroke-opacity="${f1(LUZ[c]![1] * 0.55)}" stroke-width="1.6"/>` : '')).join('')
}
const reflejosVentanas = (ini: number, fin: number) => reflejos(VENT.slice(ini, fin))

const CIERRE = (() => {
  const { r } = azar(61)
  const desfase = CERCA.map(() => r() * 0.14)
  const vuelve = new Map<string, number>()
  return VENT.map(v => {
    if (v.l !== 2) return ''
    const b = CERCA.findIndex(e => v.x >= e.x && v.x < e.x + e.w)
    const piso = `${b}|${v.y}`
    const apaga = Math.round(100 * Math.round((0.1 + ((v.y - 290) / 575) * 1.2 + (desfase[b] ?? 0)) / 0.15) * 0.15) / 100
    if (!vuelve.has(piso)) vuelve.set(piso, r() < 0.5 || apaga > 1.4 ? 2.3 : 1.85)
    return `${apaga}|${vuelve.get(piso)}`
  })
})()

const yv = (x: number) => 742 - 28 * (1 - ((x - 800) / 800) ** 2)
const ctl = (a: number) => (2 * (yv(800) + a) - (yv(-40) + a)).toFixed(1)
const linea = (a: number) => `M-40 ${(yv(-40) + a).toFixed(1)}Q800 ${ctl(a)} 1640 ${(yv(1640) + a).toFixed(1)}`
const banda = (a: number, b: number) => `${linea(a)}V${(yv(1640) + b).toFixed(1)}Q800 ${ctl(b)} -40 ${(yv(-40) + b).toFixed(1)}Z`
const BASE = 930
const PILAS: [number, number][] = [[58, 0], [236, 1], [421, 0], [640, 2], [958, 2], [1172, 0], [1338, 1], [1546, 0]]
const PILARES = PILAS.map(([x, t]) => {
  const yb = f1(yv(x) + 30)
  const alto = (d: number) => f1(BASE - yb - d)
  const pie = `<path d="M${x - 30} ${BASE - 4}h60v8h-60z" fill="#120a1e"/>`
  if (t === 0) return `<path d="M${x - 34} ${yb}h68l-20 15h-28z" fill="#0b0614"/><path d="M${x - 12} ${f1(yb + 15)}h24l3 ${alto(15)}h-30z" fill="url(#pil)"/>${pie}`
  if (t === 1) return `<path d="M${x - 36} ${yb}h72v10h-72z" fill="#0b0614"/><path d="M${x - 26} ${f1(yb + 10)}h13l1 ${alto(10)}h-15z" fill="url(#pil)"/><path d="M${x + 13} ${f1(yb + 10)}h13l1 ${alto(10)}h-15z" fill="url(#pil)"/>${pie}`
  return `<path d="M${x - 24} ${yb}h48v${alto(0)}h-48z" fill="url(#pil)"/>${pie}`
}).join('')
const ESPUMA = `<path d="${PILAS.map(([x]) => `M${x - 36} ${BASE + 5}h18m6 0h26m5 0h16`).join('')}" stroke="#8a78c0" stroke-opacity=".22" stroke-width="1.2" fill="none"/>`
const CALZADA =
  `<path d="${banda(0, 22)}" fill="#1a0e2e"/><path d="${banda(22, 30)}" fill="#0a0514"/>` +
  `<g fill="none"><path d="${linea(1.5)}" stroke="#ff4fb4" stroke-opacity=".18" stroke-width="5"/><path d="${linea(1.5)}" stroke="#ff8fd0" stroke-opacity=".55" stroke-width="1.2"/>` +
  `<path d="${linea(20.5)}" stroke="#35e4ff" stroke-opacity=".14" stroke-width="5"/><path d="${linea(20.5)}" stroke="#8ff2ff" stroke-opacity=".4" stroke-width="1.1"/></g>`
const BARRERA = `<path d="${banda(-5, 0)}" fill="#120a20"/><path d="${linea(-5)}" stroke="#33244f" stroke-width="1.2" fill="none"/>`
const FAROLAS = [128, 306, 512, 694, 902, 1088, 1270, 1462]
const POSTES = FAROLAS.map(x => {
  const y = yv(x)
  return `<path d="M${x} ${f1(y - 4)}V${f1(y - 70)}q0-8 12-9h6" stroke="#2e2248" stroke-width="2.6" fill="none"/><path d="M${x + 14} ${f1(y - 81)}h10l-2 4h-6z" fill="#3a2c58"/>`
}).join('')
const LUCES_FAROL =
  `<g filter="url(#cono)">${FAROLAS.map(x => { const y = yv(x); return `<path d="M${x + 16} ${f1(y - 77)}L${x - 8} ${f1(y - 4)}H${x + 46}L${x + 22} ${f1(y - 77)}z" fill="url(#conog)"/>` }).join('')}</g>` +
  FAROLAS.map(x => { const y = yv(x); return `<circle cx="${x + 19}" cy="${f1(y - 77)}" r="14" fill="url(#hl)"/><circle cx="${x + 19}" cy="${f1(y - 76.5)}" r="2" fill="#fff6e0"/>` }).join('')

const X0 = -130
const X1 = 1730
const PASOS = Array.from({ length: 13 }, (_, i) => {
  const f = i / 12
  const x = X0 + (X1 - X0) * f
  return { f, tr: `translate(${Math.round(x)}px,${f1(yv(x) - yv(0))}px)` }
})
const KF_AUTOS =
  `@keyframes cu{${PASOS.map(p => `${f1(p.f * 100)}%{transform:${p.tr}}`).join('')}0%{opacity:0}3%{opacity:1}97%{opacity:1}100%{opacity:0}}` +
  `@keyframes cd{${[...PASOS].reverse().map(p => `${f1((1 - p.f) * 100)}%{transform:${p.tr}}`).join('')}0%{opacity:0}3%{opacity:1}97%{opacity:1}100%{opacity:0}}`
const CARRILES = [
  { n: 12, D: 15, y: -1, cls: 'cu' },
  { n: 10, D: 19, y: -3, cls: 'cd' },
]
const traficoR = azar(55)
const AUTOS = CARRILES.flatMap((c, ci) => Array.from({ length: c.n }, (_, i) => ({ ci, d: f1(((i + (traficoR.r() - 0.5) * 0.36) / c.n) * c.D), fu: traficoR.r() < 0.25, base: i % 2 === 0 })))

const lluviaR = azar(54)
const gotas = (n: number, a: number, b: number) => {
  const g = ['', '', '']
  for (let i = 0; i < n; i++) {
    const L = a + lluviaR.r() * (b - a)
    g[i % 3] += `M${Math.round(-200 + lluviaR.r() * 2000)} ${Math.round(lluviaR.r() * 1000)}l${f1(-L / 6)} ${Math.round(L)}`
  }
  return g
}
const LLUVIA = [
  { g: gotas(150, 10, 18), col: '#a99cff', w: [0.7, 0.8, 0.9], op: [0.1, 0.16, 0.24], D: 2.1 },
  { g: gotas(60, 22, 36), col: '#c4b8ff', w: [1, 1.1, 1.3], op: [0.14, 0.22, 0.32], D: 1.4 },
  { g: gotas(22, 46, 72), col: '#ddd5ff', w: [1.5, 1.9, 2.2], op: [0.12, 0.18, 0.26], D: 1 },
  { g: gotas(64, 24, 40), col: '#c9bfff', w: [1, 1.2, 1.3], op: [0.16, 0.24, 0.32], D: 1.2 },
]
const DEFS_LLUVIA = LLUVIA.map((L, i) => `<g id="r${i}" fill="none" stroke="${L.col}" stroke-linecap="round">${L.g.map((d, j) => `<path d="${d}" stroke-width="${L.w[j]}" stroke-opacity="${L.op[j]}"/>`).join('')}</g>`).join('')

type Seg = { d: string; c: number }
type Cartel = { x: number; y: number; esc: number; w: number; h: number; rx: number; halo: string; caja: boolean; segs: Seg[] }
const marco = (w: number, h: number) => `M18 8H${w - 18}Q${w - 8} 8 ${w - 8} 18V${h - 18}Q${w - 8} ${h - 8} ${w - 18} ${h - 8}H18Q8 ${h - 8} 8 ${h - 18}V18Q8 8 18 8Z`
const estrella = (cx: number, cy: number, R: number, r: number) =>
  'M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r : R; return `${f1(cx + q * Math.cos(a))} ${f1(cy + q * Math.sin(a))}` }).join('L') + 'Z'
const CARTELES: Cartel[] = [
  { x: 222, y: 462, esc: 1.05, w: 110, h: 132, rx: 8, halo: 'hc', caja: true, segs: [{ d: marco(110, 132), c: 1 }, { d: 'M30 38H80L55 72ZM55 72V102M41 106Q55 100 69 106', c: 0 }, { d: 'M37 46H73', c: 1 }, { d: 'M68.5 53a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0M66 48L79 26', c: 2 }] },
  { x: 222, y: 360, esc: 1, w: 124, h: 84, rx: 8, halo: 'hp', caja: false, segs: [{ d: marco(124, 84), c: 0 }, { d: 'M50 21.5A22 22 0 1 0 50 62.5A26 26 0 0 1 50 21.5Z', c: 2 }, { d: estrella(86, 40, 14, 6), c: 1 }, { d: 'M104 20v8M100 24h8', c: 2 }] },
  { x: 1212, y: 338, esc: 1.18, w: 132, h: 132, rx: 66, halo: 'hc', caja: false, segs: [{ d: 'M122 66A56 56 0 1 1 10 66A56 56 0 1 1 122 66Z', c: 1 }, { d: 'M30 72H102Q100 102 66 104Q32 102 30 72ZM54 109H78', c: 0 }, { d: 'M72 66L102 30M80 68L108 38', c: 2 }, { d: 'M46 62Q40 54 46 46T46 30M60 62Q54 54 60 46T60 30', c: 1 }] },
]
const NUCLEO = ['#ff4fb4', '#35e4ff', '#ffd36b']
const CALIDO = ['#ffe0f2', '#dcfcff', '#fff6dc']
const HALOS = ['hp', 'hc', 'hy']
const DEFS_SEGS = CARTELES.flatMap((c, i) => c.segs.map((s, j) => `<path id="s${i}${j}" d="${s.d}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)).join('')
const soporte = (k: Cartel) => {
  const { w, h } = k
  let s = `<g fill="none" stroke-linecap="round"><path d="M16 0V-12M${w - 16} 0V-12" stroke="#2c2142" stroke-width="3"/><path d="M9 -12h14M${w - 23} -12h14" stroke="#1d1530" stroke-width="4"/>`
  if (k.caja) s += `<path d="M${w - 12} ${h - 4}c10 4 13 14 8 24" stroke="#3d2f5c" stroke-width="1.6"/></g><path d="M${w - 10} ${h + 20}h12v10h-12z" fill="#160f22"/><circle cx="${w - 4}" cy="${h + 25}" r="1.4" fill="#ff3b4e"/>`
  else s += `<path d="M${w - 6} ${h / 2}c10 0 14-8 14-20" stroke="#3d2f5c" stroke-width="1.6"/></g>`
  return s
}
const reflR = azar(58)
const columna = (cx: number, ancho: number, y0: number, paso: number) => {
  let d = ''
  for (let y = y0; y < 1000; y += paso * (0.7 + reflR.r() * 0.7)) {
    const w = ancho * (0.35 + reflR.r() * 0.65) * (1 - (0.4 * (y - y0)) / (1000 - y0))
    d += `M${f1(cx - w / 2 + (reflR.r() - 0.5) * 8)} ${f1(y)}h${f1(w)}`
  }
  return d
}
const UMBRAL = [[0.94, 1.08, 0.76, 0.6], [1.06, 0.88, 0.72, 0.54], [0.97, 1.1, 0.82, 0.66]]
const PESO = [0.4, 0.3, 0.15, 0.15]
const REFLEJO_CARTELES = CARTELES.map(k => {
  const cx = k.x + (k.w * k.esc) / 2
  return [columna(cx, k.w * k.esc * 0.8, AGUA + 4, 5), columna(cx, k.w * k.esc * 0.4, AGUA + 6, 7)].map((d, j) => `<path d="${d}" stroke="url(#rf${k.segs[j]!.c})" stroke-width="2.2"/>`)
})
const REFLEJO_FAROLES = `<path d="${FAROLAS.map(x => columna(x + 19, 10, AGUA + 12, 6)).join('')}" stroke="url(#rl)" stroke-width="1.8"/>`
const HOYUELOS = `<path d="${Array.from({ length: 70 }, () => `M${Math.round(reflR.r() * 1600)} ${Math.round(AGUA + 6 + reflR.r() * (1000 - AGUA))}h${f1(2 + reflR.r() * 4)}`).join('')}" stroke="#9a8ad0" stroke-opacity=".2" stroke-width="1"/>`

const RIEL =
  ([[1290, 0], [1508, 1]] as const)
    .map(([x, t]) =>
      t === 0
        ? `<path d="M${x - 20} 566h40l-10 10h-20z" fill="#0b0614"/><path d="M${x - 8} 576h16l2 ${SUELO - 575}h-20z" fill="url(#pil)"/>`
        : `<path d="M${x - 24} 566h48v8h-48z" fill="#0b0614"/><path d="M${x - 19} 574h9l1 ${SUELO - 573}h-11zM${x + 10} 574h9l1 ${SUELO - 573}h-11z" fill="url(#pil)"/>`,
    )
    .join('') +
  `<path d="M1150 550H1640V566H1150Z" fill="#160c28"/><path d="M1150 566H1640V570H1150Z" fill="#0a0514"/><path d="M1150 549H1640" stroke="#3a2c58" stroke-width="1.6"/>` +
  `<g fill="none"><path d="M1196 553H1640" stroke="#35e4ff" stroke-opacity=".14" stroke-width="5"/><path d="M1196 553H1640" stroke="#8ff2ff" stroke-opacity=".4" stroke-width="1.1"/></g>`
// Tests: la señal del viaducto enciende su foco verde si pasan, o el rojo parpadea si fallan.
const SX = 1432
const FOCO = { aprueba: { c: '#7dffb0', y: 513.5, kf: '0%{opacity:0}10%,62%{opacity:1}100%{opacity:0}' }, reprueba: { c: '#ff5a48', y: 521.5, kf: '0%{opacity:0}5%{opacity:1}15%{opacity:.12}25%{opacity:1}35%{opacity:.12}45%,66%{opacity:1}100%{opacity:0}' } } as const
const SENAL =
  `<path d="M${SX - 5} 546h10v3h-10zM${SX - 1} 527h2v19h-2z" fill="#2e2248"/><rect x="${SX - 4.5}" y="508" width="9" height="19" rx="2.5" fill="#1c132c"/>` +
  `<g fill="#0d0817">${[513.5, 521.5].map(y => `<circle cx="${SX}" cy="${y}" r="2.6"/>`).join('')}</g><path d="M${SX - 3.4} 513.5a3.4 3.4 0 0 1 6.8 0M${SX - 3.4} 521.5a3.4 3.4 0 0 1 6.8 0" stroke="#2e2248" stroke-width="1.1" fill="none"/>`
const ANDEN = `<path d="M1150 508h46v42h-46z" fill="url(#anden)"/><path d="M1163 509h2.5v41h-2.5zM1181 509h2.5v41h-2.5z" fill="#2a1a3a"/><path d="M1152 512h42" stroke="#fff0d0" stroke-opacity=".8" stroke-width="1.4"/><path d="M1146 504h54v5h-54z" fill="#1d1230"/><path d="M1150 550h46v3h-46z" fill="#2a1c40"/>`

const TL = 168
const TH = 30
const TREN = (() => {
  let cuerpo = ''
  let ventanas = ''
  let franja = ''
  let oscuro = ''
  for (let i = 0; i < 3; i++) {
    const x0 = -(i + 1) * TL - i * 6
    cuerpo += i === 0 ? `M${x0} 0V${-TH + 4}q0-4 4-4H${x0 + TL - 26}q16 0 26 20V0z` : `M${x0} 0V${-TH + 4}q0-4 4-4H${x0 + TL - 4}q4 0 4 4V0z`
    for (let w = 0; w < 7; w++) ventanas += `M${x0 + 14 + w * 20} -23v10`
    franja += `M${x0 + 2} -9h${TL - 6}v2h-${TL - 6}z`
    oscuro += `M${x0 + 18} 0h26v3h-26zM${x0 + TL - 44} 0h26v3h-26z` + (i ? `M${x0 + TL} -20h6v14h-6z` : '')
  }
  return `<path d="M0 -10L230 -26V8Z" fill="url(#haz)"/><ellipse cx="-258" cy="2" rx="300" ry="16" fill="url(#hlz)"/><path d="${cuerpo}" fill="url(#vagon)"/><path d="${ventanas}" stroke="#ffe2a8" stroke-opacity=".9" stroke-width="13"/><path d="${franja}" fill="#35e4ff" fill-opacity=".7"/><path d="${oscuro}" fill="#07030d"/><circle cx="-3" cy="-8" r="11" fill="url(#hw)"/><circle cx="-2.5" cy="-8" r="1.8" fill="#fff"/>`
})()

const nubeR = azar(59)
const blob = (cx: number, cy: number, rx: number, ry: number) => {
  const pts: [number, number][] = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2
    const arriba = Math.sin(a) < 0
    const k = (0.78 + 0.4 * nubeR.r()) * (arriba ? 0.85 + 0.45 * nubeR.r() : 0.55)
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]
  })
  const m = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]!; return `${Math.round((p[0] + q[0]) / 2)} ${Math.round((p[1] + q[1]) / 2)}` })
  return `M${m[m.length - 1]}` + pts.map((p, i) => `Q${Math.round(p[0])} ${Math.round(p[1])} ${m[i]}`).join('') + 'Z'
}
const banco = (x: number, y: number, w: number, h: number) =>
  Array.from({ length: 4 + Math.floor(nubeR.r() * 3) }, () => blob(x + (nubeR.r() - 0.5) * w * 0.75, y + (nubeR.r() - 0.5) * h * 0.5, w * (0.16 + nubeR.r() * 0.16), h * (0.5 + nubeR.r() * 0.5))).join('')
const NUBES_D = [[200, 100, 620, 80], [660, 60, 640, 70], [1110, 90, 600, 85], [1470, 130, 460, 80], [380, 235, 420, 50], [1250, 225, 440, 55], [860, 185, 460, 45], [110, 295, 300, 40], [1510, 315, 280, 40]].map(([x, y, w, h]) => banco(x!, y!, w!, h!))
const NUBES = `<g filter="url(#nbf)"><use href="#nbd" fill="#a03e8e" fill-opacity=".22" transform="translate(0 14)"/><use href="#nbd" fill="#2b1752" fill-opacity=".62"/></g>`

const rayoR = azar(57)
type P = [number, number]
const zig = (x0: number, y0: number, x1: number, y1: number, n: number, amp: number) => {
  const p: P[] = [[x0, y0]]
  for (let i = 1; i <= n; i++) {
    const t = i / n
    p.push(i === n ? [x1, y1] : [x0 + (x1 - x0) * t + (rayoR.r() - 0.5) * 2 * amp, y0 + (y1 - y0) * t + (rayoR.r() - 0.5) * amp * 0.6])
  }
  return p
}
const TRONCO = zig(1236, 50, MX, MY, 11, 20)
const RAMAS = [zig(TRONCO[3]![0], TRONCO[3]![1], TRONCO[3]![0] - 84, TRONCO[3]![1] + 66, 5, 12), zig(TRONCO[6]![0], TRONCO[6]![1], TRONCO[6]![0] + 62, TRONCO[6]![1] + 48, 4, 10), zig(TRONCO[4]![0], TRONCO[4]![1], TRONCO[4]![0] + 40, TRONCO[4]![1] + 30, 3, 8)]
const dz = (p: P[]) => 'M' + p.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L')
const RAYO = `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${dz(TRONCO)}" stroke="#a590ff" stroke-width="11" stroke-opacity=".28"/><path d="${RAMAS.map(dz).join('')}" stroke="#a590ff" stroke-width="5" stroke-opacity=".22"/><path d="${dz(TRONCO)}" stroke="#f4f0ff" stroke-width="2.6"/><path d="${RAMAS.map(dz).join('')}" stroke="#e6deff" stroke-width="1.2" stroke-opacity=".8"/></g><circle cx="${MX}" cy="${MY}" r="30" fill="url(#hrayo)"/>`

const CASCO = 'M88 0C88-13 76-22 52-23C20-24-30-21-62-12C-78-7-88-3-92 0C-88 3-78 7-62 12C-30 21 20 24 52 23C76 22 88 13 88 0Z'
const DEFS_DIRIGIBLE =
  `<linearGradient id="dh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e2350"/><stop offset=".5" stop-color="#1a1030"/><stop offset=".8" stop-color="#2a1340"/><stop offset="1" stop-color="#6a2a6e"/></linearGradient>` +
  `<linearGradient id="dv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#07030d" stop-opacity=".75"/><stop offset=".25" stop-color="#07030d" stop-opacity="0"/><stop offset=".7" stop-color="#07030d" stop-opacity="0"/><stop offset="1" stop-color="#07030d" stop-opacity=".55"/></linearGradient>` +
  `<radialGradient id="dl"><stop offset="0" stop-color="#35e4ff" stop-opacity=".32"/><stop offset="1" stop-color="#35e4ff" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="ds"><stop offset="0" stop-color="#b6a6e8" stop-opacity=".2"/><stop offset="1" stop-color="#b6a6e8" stop-opacity="0"/></radialGradient>` +
  `<pattern id="led" patternUnits="userSpaceOnUse" width="1.8" height="1.8"><circle cx=".9" cy=".9" r=".72" fill="#dcfcff"/></pattern><clipPath id="dgc"><path d="${CASCO}"/></clipPath>`
const MARQUESINA = (k: number) => Array.from({ length: 13 }, (_, i) => `${f1((i / 12) * 100)}%{opacity:${(i + k) % 2 ? 1 : 0.2}}`).join('')
const dirigible = (txt: string, ret: string) =>
  `<g transform="translate(0 232) scale(.9)"><g class="dg" ${ret}>` +
  `<path d="M10 20H40Q44 20 43 23L41 28Q40 30 37 30H16Q12 30 11 27Z" fill="#241839"/><path d="M17 23.4h4v2.2h-4zM23 23.4h4v2.2h-4zM29 23.4h4v2.2h-4zM35 23.4h3v2.2h-3z" fill="#ffd9a0" fill-opacity=".7"/>` +
  `<path d="M-60-11L-79-23.5Q-81-25-84-25H-89Q-92-25-92-22L-90-3Z" fill="#1d1334"/><path d="M-60 11L-79 23.5Q-81 25-84 25H-89Q-92 25-92 22L-90 3Z" fill="#3b1c4c"/>` +
  `<path d="${CASCO}" fill="url(#dh)"/><path d="${CASCO}" fill="url(#dv)"/>` +
  `<g clip-path="url(#dgc)"><ellipse cx="0" cy="-27" rx="95" ry="15" fill="url(#ds)"/><ellipse class="lo" ${ret} rx="62" ry="22" fill="url(#dl)"/></g>` +
  `<path d="M-64-.5L-90-1Q-95 0-95 2L-90 3.2L-64 2.5Z" fill="#2a1d44"/>` +
  `<rect x="-47" y="-10" width="94" height="20" rx="3" fill="#07040e"/>` +
  `<g class="lo" ${ret}><rect x="-47" y="-10" width="94" height="20" rx="3" fill="#35e4ff" fill-opacity=".1"/>` +
  `<text class="lt" y="4" fill="#35e4ff" fill-opacity=".45" stroke="#35e4ff" stroke-opacity=".3" stroke-width="2.4">${txt}</text><text class="lt" y="4" fill="url(#led)">${txt}</text>` +
  `<g stroke="#ffd36b" stroke-width="1.4" stroke-linecap="round" stroke-dasharray=".01 3.6"><path class="ch" ${ret} d="M-43-7.6H43M-43 7.6H43"/><path class="cj" ${ret} d="M-41.2-7.6H43M-41.2 7.6H43"/></g></g>` +
  `<g class="bk" ${ret}><circle cx="30" cy="-23.4" r="5" fill="url(#hr)"/><circle cx="30" cy="-23.4" r="1.1" fill="#ffd0d6"/></g><circle cx="-95.5" cy="1" r="3.5" fill="url(#hw)"/><circle cx="-95.5" cy="1" r=".9" fill="#fff"/>` +
  `</g></g>`

const fuegoR = azar(56)
const FUEGOS = [
  { x: 392, y: 300, R: 88, c: 0, d: 0, y0: 480 },
  { x: 1192, y: 312, R: 90, c: 1, d: 0.3, y0: 470 },
  { x: 1430, y: 330, R: 76, c: 2, d: 0.6, y0: 430 },
  { x: 474, y: 345, R: 64, c: 1, d: 0.85, y0: 570 },
].map(f => {
  const pt = (a: number, R: number, q: number) => `${f1(Math.cos(a) * R * q)} ${f1(Math.sin(a) * R * q + f.R * 0.24 * q * q)}`
  const capas = ['', '', '']
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + (fuegoR.r() - 0.5) * 0.2
    const R = f.R * (0.7 + 0.3 * fuegoR.r())
    capas[i % 2] += `M${pt(a, R, 0.5)}Q${pt(a, R, 0.78)} ${pt(a, R, 1)}`
    capas[2] += `M${pt(a, R, 1)}h.1`
  }
  return { ...f, capas }
})

const K_TRAFICO = 2
const K_LLUVIA = 1.5
const ESQUINA = esquina('ind', 160)

const tubo = (clase: string, x: number, y: number, txt: string, color: string, calido: string) =>
  `<text class="${clase}" x="${x}" y="${y}" fill="none" stroke="${color}" stroke-width="${clase === 'lb' ? 3 : 4}" stroke-opacity=".75" filter="url(#ib)">${txt}</text><text class="${clase}" x="${x}" y="${y}" fill="${calido}" stroke="${color}" stroke-width="1.1">${txt}</text>`
const neonInd = (d: string, col: string, cal: string) => `<path d="${d}" stroke="${col}" stroke-width="6" stroke-opacity=".8" filter="url(#ib)"/><path d="${d}" stroke="${col}" stroke-width="3.2"/><path d="${d}" stroke="${cal}" stroke-width="1.2"/>`
const IND_FIJO =
  `<path d="M48 136V600M204 136V600" stroke="#0e0818" stroke-width="8"/><path d="M45 136V600M201 136V600" stroke="#2c2146" stroke-width="1.4"/>` +
  `<rect x="3" y="5" width="252" height="140" rx="10" fill="#06030b"/><rect width="252" height="140" rx="10" fill="url(#metal)"/><path d="M12 1.5H240" stroke="#4a3a6c" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/>` +
  `<rect x="9" y="9" width="234" height="122" rx="7" fill="#0b0615"/><rect x="9" y="9" width="234" height="122" rx="7" fill="url(#indw)"/><path d="M38 133h20v11h-20zM194 133h20v11h-20z" fill="#1d1430"/>` +
  [[5, 5], [247, 5], [5, 135], [247, 135]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="url(#perno)"/>`).join('') +
  `<g fill="none" stroke-linecap="round">${neonInd('M46 126H224Q232 126 232 118V22Q232 14 224 14H28Q20 14 20 22V118Q20 126 28 126H32', '#ff4fb4', '#ffd0ec')}${neonInd('M42 70H210', '#35e4ff', '#d6fbff')}</g>` +
  `<path d="M29 121.5h6v9h-6zM43 121.5h6v9h-6zM36 66h6v8h-6zM210 66h6v8h-6z" fill="#2c2340"/>`

const U = 3.2
const UA = 2.3
const REFUGIO: P = [1272, 795]
const MIRADOR: P = [1368, 795]
const D_TAREA = 9.6
const TAREA = recorrido('kt', [[0, ...REFUGIO, 1], [0.18, ...REFUGIO, 1], [0.29, ...MIRADOR, 1], [0.31, ...MIRADOR, -1], [0.42, ...MIRADOR, -1], [0.445, 1362, 795, -1], [0.55, 1362, 795, -1], [0.66, ...REFUGIO, -1], [0.68, ...REFUGIO, 1], [0.87, ...REFUGIO, -1], [0.96, ...REFUGIO, 1], [1, ...REFUGIO, 1]], D_TAREA)
const EN_MANO = `translate(${f1(REFUGIO[0] + 7.9 * U)}px,${REFUGIO[1] - 5 * U}px) rotate(-22deg) scale(${U})`
const POSE_MANO = [REFUGIO[0] + 7.9 * U, REFUGIO[1] - 5 * U, -22]
const POSE_APOYO = [1330, 752, -170]
const pose = (a: number[], b: number[], u: number) => `translate(${f1(a[0]! + (b[0]! - a[0]!) * u)}px,${f1(a[1]! + (b[1]! - a[1]!) * u)}px) rotate(${f1(a[2]! + (b[2]! - a[2]!) * u)}deg) scale(${U})`
const APOYADO = pose(POSE_APOYO, POSE_APOYO, 0)
// Apertura del dosel según la fase de la tarea (misma forma que .kpc, con suavizado aproximado).
const apertura = (f: number) => {
  const u = f < 0.1 || f >= 0.75 ? 0 : f < 0.16 ? (f - 0.1) / 0.06 : f < 0.69 ? 1 : 1 - (f - 0.69) / 0.06
  return u * u * (3 - 2 * u)
}
const CERRADO = 'scale(.09,2.3)'
const DEFS_PARAGUAS =
  `<linearGradient id="kpu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf8ff" stop-opacity=".62"/><stop offset=".65" stop-color="#c9bcff" stop-opacity=".28"/><stop offset="1" stop-color="#ff9fdc" stop-opacity=".5"/></linearGradient>` +
  `<linearGradient id="kad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb8e4" stop-opacity=".55"/><stop offset="1" stop-color="#8a5ae0" stop-opacity=".35"/></linearGradient><linearGradient id="kre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05020a" stop-opacity=".85"/><stop offset="1" stop-color="#05020a" stop-opacity="0"/></linearGradient>` +
  `<g id="kpa"><path d="M-.18-13.6h.36V.4h-.36z" fill="#9a90b8"/><path d="M-.32.2h.64v1.4a1.1 1.1 0 0 1-2.2 0v-.5h.6v.5a.5.5 0 0 0 1 0z" fill="#3b2418"/></g>` +
  `<g id="kpd"><path d="M-10 4.2C-9.6 1.2-5.4-.2 0-.2S9.6 1.2 10 4.2Q7.6 3.2 5 4Q2.5 3 0 3.9Q-2.5 3-5 4Q-7.6 3.2-10 4.2Z"/><path d="M0-.2L-5 4M0-.2V3.9M0-.2L5 4" stroke="#fff" stroke-opacity=".25" stroke-width=".14" fill="none"/><path d="M-8.6 2.4C-7 .9-4.4.3-1.8.3C-4.4 1-6.6 1.6-8.6 2.4Z" fill="#fff" fill-opacity=".55"/></g>` +
  `<g id="kpf"><use href="#kpa"/><use href="#kpd" fill="url(#kpu)" transform="translate(0 -12.6)scale(.09 2.3)"/></g>`
const GOTAS_T = [[0, 0.62], [0.27, 0.7], [0.5, 0.58], [0.13, 0.75]] as const
const GOTAS = `<g class="kps" opacity="0" fill="none" stroke="#e4ddff" stroke-width=".22" stroke-linecap="round">${[[-6.6, 1.4, 0, 0.62], [-2.2, 0.1, 0.27, 0.7], [2.7, 0.3, 0.5, 0.58], [7, 1.8, 0.13, 0.75]].map(([x, y], k) => `<g transform="translate(${x} ${y})"><path class="kgo kg${k}" d="M-.5-.1l-.6-.8M.5-.1l.6-.8M0-.3v-1"/></g>`).join('')}</g>`
const mano = (g: string, c: string) => `<g class="${g}" opacity="0" transform="translate(16.4 5)rotate(-22)"><use href="#kpa"/><g transform="translate(0 -12.6)"><g class="${c}" transform="scale(.09 2.3)"><use href="#kpd" fill="url(#kpu)"/></g>${g === 'kpm' ? GOTAS : ''}</g></g>`
const abierto = (col: string) => `<g transform="translate(16.4 5)rotate(-22)"><use href="#kpa"/><use href="#kpd" y="-12.6" fill="${col}" fill-opacity=".42"/></g>`
const apoyado = (clase = '') => `<g${clase ? ` class="${clase}"` : ''} transform="translate(1330 752)rotate(-170)scale(${U})"><use href="#kpf"/></g>`
const CSS_TAREA =
  TAREA.css +
  `.ktm .kw1,.ktm .kw2{animation-duration:.3s}` +
  `.kpl{animation:kpl ${D_TAREA}s linear infinite}@keyframes kpl{0%,5%{transform:${APOYADO}}9%{opacity:1;transform:${EN_MANO}}9.1%,76.9%{opacity:0}77%{opacity:1;transform:${EN_MANO}}81%,100%{transform:${APOYADO}}}` +
  `.kpm{animation:kpm ${D_TAREA}s steps(1) infinite}@keyframes kpm{0%{opacity:0}9.05%{opacity:1}77%,100%{opacity:0}}` +
  `.kpc{animation:kpc ${D_TAREA}s ease-in-out infinite}@keyframes kpc{0%,10%{transform:${CERRADO}}16%,69%{transform:none}75%,100%{transform:${CERRADO}}}` +
  `.kps{animation:kps ${D_TAREA}s linear infinite}@keyframes kps{0%,15%{opacity:0}17%,68%{opacity:1}70%,100%{opacity:0}}` +
  `.kgo{animation:kgo .62s ease-out infinite}@keyframes kgo{0%{opacity:0;transform:scale(.2)}25%{opacity:.9}100%{opacity:0;transform:translateY(-.9px) scale(1.25)}}`
const ESTACIONES: P[] = [[1440, 792], [1494, 798], [1549, 793]]
const SALIDA_X = 1690
const SOMBRILLAS = ['#ff4fb4', '#35e4ff', '#ffd36b']
// Ciclo del ayudante: sale medio paso al borde, alza la sombrilla y la hace girar; el agua salta del borde en gotas y la sombrilla vuelve a su lugar.
const D_AYUDA = 6
const FAENA = recorrido('kh', [[0, 0, 0, -1], [0.05, 0, 0, -1], [0.11, 2, 3, -1], [0.16, 2, 3, -1], [0.17, 2, 3, 1], [0.37, 2, 3, 1], [0.38, 2, 3, -1], [0.46, 2, 3, -1], [0.52, 0, 0, -1], [1, 0, 0, -1]], D_AYUDA)
const GOTAS_AYUDA: [number, number, number, number][] = [[-10, 4.2, -6.5, 3], [10, 4.2, 7, 2.2], [-9.4, 3.8, -7.6, 1.2], [9.6, 3.9, 7.4, 3.6], [-9.8, 4.4, -5.6, 4], [10.2, 4.3, 6, 2.8]]
const CSS_AYUDA =
  FAENA.css +
  `.khc{animation:khc ${D_AYUDA}s ease-in-out infinite}@keyframes khc{0%,15%{transform:none}18%{transform:scale(1.05,.92)}21%,24%{transform:none}27%{transform:scale(1.03,.95)}30%{transform:none}35%{transform:scale(1.04,.93)}39%,100%{transform:none}}` +
  `.khp{animation:khp ${D_AYUDA}s ease-in-out infinite}@keyframes khp{0%,12%{transform:rotate(-22deg)}18%{transform:rotate(-5deg)}24%{transform:rotate(-9deg)}30%{transform:rotate(-3deg)}36%{transform:rotate(-6deg)}44%,100%{transform:rotate(-22deg)}}` +
  `.khk{animation:khk ${D_AYUDA}s ease-in-out infinite}@keyframes khk{0%,18%{transform:none}21%{transform:scaleX(-1)}24%{transform:none}27%{transform:scaleX(-1)}30%{transform:none}33%{transform:scaleX(-1)}36%,100%{transform:none}}` +
  GOTAS_AYUDA.map(([, , dx, dy], k) => {
    const t = +(21 + k * 2.4).toFixed(1)
    return `.khg${k}{animation:khg${k} ${D_AYUDA}s ease-out infinite}@keyframes khg${k}{0%,${t}%{opacity:0;transform:none}${+(t + 0.6).toFixed(1)}%{opacity:.95}${+(t + 7).toFixed(1)}%{opacity:0;transform:translate(${dx}px,${dy}px)}${+(t + 7.1).toFixed(1)}%,100%{opacity:0;transform:none}}`
  }).join('')
const GOTAS_HTML = GOTAS_AYUDA.map(([x, y], k) => `<g transform="translate(${x} ${y})"><path class="khg${k}" FASE opacity="0" d="M0-.95C.55-.2.72.5 0 .78S-.55-.2 0-.95Z"/></g>`).join('')
const CSS_TROPIEZO =
  `.kxr{transform-origin:-20px 0;animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:translate(3px,0) rotate(-5deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}17%{transform:translate(-5px,0) rotate(-30deg)}22%{transform:translate(-5px,0) rotate(-24deg)}26%,60%{transform:translate(-5px,0) rotate(-27deg);animation-timing-function:ease-out}76%{transform:translate(-2px,-6px) rotate(-6deg)}88%,100%{transform:none}}` +
  `.kxp{opacity:0;animation:kxp .85s cubic-bezier(.3,.6,.5,1) 1 both}@keyframes kxp{0%{opacity:0;transform:none}10%{opacity:.9}45%{transform:translate(calc(var(--x)*.55),var(--y))}100%{opacity:0;transform:translate(var(--x),2px)}}` +
  `.kxq{opacity:0;animation:kxq .7s ease-out 1 both}@keyframes kxq{0%{opacity:0;transform:scale(.3,.1)}15%{opacity:.75}100%{opacity:0;transform:scale(1.4,1)}}`
const SALPICA = [[-16, -11, 0], [-7, -16, 0.05], [5, -14, 0.03], [14, -9, 0.09]] as const

const barR = azar(71)
const BARROTES = (() => {
  let d = ''
  for (let x = 964; x < 1640; x += 36 + barR.r() * 18) d += `M${Math.round(x)} 757h2.4v32h-2.4z`
  return d
})()
const PILAS_PAS = [1010, 1196, 1478]
const PASARELA =
  `<path d="M950 789L858 885H886L950 818z" fill="#0d0718"/><path d="M950 754L854 850v3L950 757z" fill="#2a1f40"/><path d="M950 754h690v3H950zM950 771h690v1.6H950z${BARROTES}" fill="#2a1f40"/><path d="M950 754h690v.9H950z" fill="#ff8fd0" fill-opacity=".3"/>` +
  `<path d="M1238 724h96v65h-96z" fill="#120a22" fill-opacity=".82"/><path d="M1300 732h28v50h-28z" fill="url(#kad)"/><path d="M1262 724h7l-20 65h-7z" fill="#fff" fill-opacity=".05"/><path d="M1235 721h3.2v68h-3.2zM1332 721h3.2v68h-3.2z" fill="#3a2c58"/>` +
  `<path d="M950 789H1640V801H950z" fill="url(#metal)"/><path d="M950 801H1640V818H950z" fill="#0d0718"/><path d="M950 801h690v1.2H950z" fill="#3a2c58"/>` +
  PILAS_PAS.map(x => `<path d="M${x - 16} 818h32l-6 7h-20z" fill="#0b0614"/><path d="M${x - 9} 825h18l1.5 149h-21z" fill="url(#pil)"/>`).join('') +
  `<path d="${PILAS_PAS.map(x => `M${x - 18} 974.5h12m5 0h20`).join('')}" stroke="#8a78c0" stroke-opacity=".25" stroke-width="1.2"/>` +
  `<path d="M1281 724L1256 789H1318L1293 724z" fill="url(#conog)"/><ellipse cx="1287" cy="795" rx="40" ry="6" fill="url(#hl)" opacity=".3"/>` +
  `<path d="M1222 712h128l-3 11h-122z" fill="url(#placa)"/><path d="M1222 712h128v1.2h-128z" fill="#ff8fd0" fill-opacity=".35"/><path d="M1281 722h12v2h-12z" fill="#fff6e0"/>`
const NEON_PASARELA = `<g fill="none"><path d="M1228 721.5h116M950 807H1640" stroke="#ff4fb4" stroke-opacity=".18" stroke-width="5"/><path d="M1228 721.5h116M950 807H1640" stroke="#ff8fd0" stroke-opacity=".6" stroke-width="1.2"/></g>`
const BRILLO_PASARELA = `<g filter="url(#neb)" opacity=".6"><path d="M1236 790h5v11h-5zM1250 790h3v10h-3zM1342 790h4v11h-4z" fill="#35e4ff" fill-opacity=".28"/><path d="M1268 790h6v11h-6zM1290 790h4v11h-4zM1309 790h5v11h-5z" fill="#ff4fb4" fill-opacity=".28"/><path d="M1324 790h3v10h-3z" fill="#ffd36b" fill-opacity=".25"/></g>`
const REFLEJO_PASARELA = `<path d="${PILAS_PAS.map(x => `M${x - 10} 951h20l-3 44h-14z`).join('')}" fill="url(#kre)"/>`


function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS, `.ktm .kw1{animation-delay:${enFase(ahoraMs, 0.3)}}.ktm .kw2{animation-delay:${enFase(ahoraMs, 0.3, 0.15)}}`, GOTAS_T.map(([d, t], k) => `.kgo.kg${k}{animation-duration:${t}s;animation-delay:${enFase(ahoraMs, t, d)}}`).join(''))
  const retEv = retrasoEvento(s, ahoraMs)
  const evento = (html: string, ayudante = false) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = ayudante ? '' : `<g transform="translate(0 -38)" style="animation-delay:${retEv(0.2)}">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:inherit"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh" style="animation-delay:${retEv()}">${html}</g>${chispas}`
    }
    if (ev === 'rayo' && !ayudante) {
      const gotas = SALPICA.map(([x, y, d]) => `<path class="kxp" style="--x:${x}px;--y:${y}px;animation-delay:${retEv(0.4 + d)}" d="M0-2.4c1.1 1.5 1.3 2.8 0 2.8s-1.1-1.3 0-2.8z"/>`).join('')
      const corona = `<path class="kxq" style="animation-delay:${retEv(0.42)}" d="M-9 0c2-1 2.6-4 3.4-6.4c.4 2.6 1 4 1.8 4.4c.8-1.6 1.2-4.6 2.2-7c.6 3.2 1.2 5 2 5.8c.8-1 1.6-2.6 2.2-4.6c.4 2.6.6 4.6.4 7.8z" fill-opacity=".6"/>`
      return `<g class="kxr" style="animation-delay:${retEv()}">${html}</g><g transform="translate(-4 0)scale(1.5)" fill="#cfc4ff">${corona}${gotas}</g>`
    }
    return html
  }

  let principal: string
  const tarea = enTarea(s)
  const fase = faseAlParar(s, D_TAREA)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(fase), REFUGIO, s.tareaMs, ahoraMs) : null
  const total = vuelta ? vuelta.dur + 1.2 : 0
  const guarda = !!vuelta && fase >= 0.09 && fase < 0.77 && enCurso(s.tareaMs, ahoraMs, total * 1000)
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const anim = (n: string, dur: number) => `.${n}{animation:${n} ${dur.toFixed(2)}s linear -${t.toFixed(2)}s 1 both}`
  // Cortada mientras el paraguas va o vuelve del poste: termina el viaje hacia el poste desde donde estaba.
  const ida = fase >= 0.05 && fase < 0.09
  const vuelo = !!vuelta && (ida || (fase >= 0.77 && fase < 0.81))
  if (vuelo) {
    const u = ida ? (fase - 0.05) / 0.04 : (fase - 0.77) / 0.04
    const dur = Math.max(0.05, (ida ? u : 1 - u) * 0.04 * D_TAREA)
    if (t < dur) reglas.push(`${anim('kvl', dur)}@keyframes kvl{from{transform:${ida ? pose(POSE_APOYO, POSE_MANO, u) : pose(POSE_MANO, POSE_APOYO, u)}}to{transform:${APOYADO}}}`)
  }
  let enMano = ''
  if (vuelta && guarda) {
    const pc = (t: number) => +((t / total) * 100).toFixed(1)
    const a = pc(vuelta.dur + 0.7)
    const b = pc(vuelta.dur + 0.75)
    reglas.push(
      `${anim('kvm', total)}@keyframes kvm{0%,${a}%{opacity:1}${b}%,100%{opacity:0}}${anim('kvl', total)}@keyframes kvl{0%,${a}%{opacity:0;transform:${EN_MANO}}${b}%{opacity:1}100%{transform:${APOYADO}}}` +
        (apertura(fase) > 0 ? `${anim('kvc', total)}@keyframes kvc{0%,${pc(vuelta.dur)}%{transform:scale(${f2(0.09 + 0.91 * apertura(fase))},${f2(2.3 - 1.3 * apertura(fase))})}${pc(vuelta.dur + 0.55)}%,100%{transform:${CERRADO}}}` : ''),
    )
    enMano = mano('kvm', 'kvc')
  }
  if (tarea) {
    reglas.push(CSS_TAREA, `.kt,.kto,.ktq,.ktm,.kpl,.kpm,.kpc,.kps{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>${mano('kpm', 'kpc')}`
    principal = `<g transform="translate(${REFUGIO[0]} ${REFUGIO[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g>${apoyado('kpl')}`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    principal = figura(REFUGIO, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira: TAREA.lugar(fase)[0] < REFUGIO[0] ? 1 : -1 }) + enMano))}`, 'kv') + apoyado(guarda || vuelo ? 'kvl' : '')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}" x="-1"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? GLOBO : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(REFUGIO, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${enMano}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`))}`) + apoyado(guarda || vuelo ? 'kvl' : '')
  }

  const ayudantes = ESTACIONES.map((est, i) => {
    const fuera: P = [SALIDA_X, est[1]]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, est, s.ayudantesMs, ahoraMs, i * 0.6) : sale ? paseo(`kas${i}`, est, fuera, s.ayudantesMs, ahoraMs, i * 0.3) : null
    if (sale && !p?.vivo) return ''
    if (p?.vivo) {
      reglas.push(p.css)
      return figura(sale ? fuera : est, `${escala(UA, sombra())}${evento(escala(UA, sprite({ anda: p.restante, mira: sale ? 1 : -1 }) + abierto(SOMBRILLAS[i]!)), true)}`, entra ? `kae${i}` : `kas${i}`)
    }
    const fase = `style="animation-delay:${enFase(ahoraMs, D_AYUDA, (i * D_AYUDA) / 3)}"`
    const sombrilla = `<g transform="translate(16.4 5)"><g class="khp" ${fase} transform="rotate(-22)"><use href="#kpa"/><g transform="translate(0 -12.6)"><g class="khk" ${fase}><use href="#kpd" fill="${SOMBRILLAS[i]}" fill-opacity=".42"/></g><g fill="#f1edff">${GOTAS_HTML.replaceAll('FASE', fase)}</g></g></g></g>`
    const cuerpo = `<g class="khq" ${fase}><use href="#k1"/></g><g class="khm" ${fase}><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><use href="#kb"/><g class="kho" ${fase} transform="translate(-1 0)"><use href="#ko"/></g>${sombrilla}`
    return `<g transform="translate(${est[0]} ${est[1]})"><g class="kh" ${fase}>${escala(UA, sombra())}<g class="khc" ${fase}>${evento(escala(UA, cuerpo), true)}</g></g></g>`
  }).join('')
  if (s.ayudantes > 0) reglas.push(CSS_AYUDA)
  if (ev === 'cometa' || ev === 'envio') reglas.push(CSS_FIESTA)
  if (ev === 'rayo') reglas.push(CSS_TROPIEZO)

  return `${principal}${ayudantes}`
}

export function neon(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  const msT = msTrabajados(s, ahoraMs)
  const fraccion = (D: number, k: number, extra: number) => ((((ahoraMs / 1000 + extra + ((k - 1) * msT) / 1000) / D) % 1) + 1) % 1

  const hayC = enCurso(s.contextoMs, ahoraMs)
  const hayL = enCurso(s.limiteMs, ahoraMs)
  const antesC = hayC ? s.contextoAntes : s.contexto
  const antesL = hayL ? s.limiteAntes : s.limite
  const w0 = s.trabajoAntes
  const w1 = s.trabajando ? 1 : 0
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  const extras = s.trabajando || hayTrabajo
  const reglas: string[] = []
  const ret = `style="animation-delay:${retraso()}"`

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const vn = unionItems(NV, c, cA, c !== cA)
  if (vn.total > vn.desde) reglas.push(vn.sale ? pasoC('xfo', 'opacity:1') : pasoC('xfi', 'opacity:0'))

  const apaga = (html: string) => (ev === 'rayo' ? `<g class="ap" ${ret}>${html}</g>` : html)
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))

  const conTransicion = (f: (ini: number, fin: number) => string) => {
    const trans = vn.total > vn.desde ? (vn.sale ? `<g class="xfo" opacity="0">${f(vn.desde, vn.total)}</g>` : `<g class="xfi">${f(vn.desde, vn.total)}</g>`) : ''
    return f(0, vn.desde) + trans
  }
  const cierra = ev === 'compacta'
  const quedanAOscuras = vn.sale && s.contextoMs === s.eventoMs
  const tramos = new Map<string, number>()
  const porCierre = (ini: number, fin: number, f: (vs: V[]) => string) => {
    const vuelven = !(quedanAOscuras && ini === vn.desde && fin === vn.total)
    const g = new Map<string, V[]>()
    for (let i = ini; i < fin; i++) {
      if (VENT[i]!.l !== 2) continue
      const k = vuelven ? CIERRE[i]! : CIERRE[i]!.split('|')[0]!
      g.set(k, [...(g.get(k) ?? []), VENT[i]!])
    }
    return [...g]
      .map(([k, vs]) => {
        const html = f(vs)
        if (!html) return ''
        if (!tramos.has(k)) tramos.set(k, tramos.size)
        return `<g class="c${tramos.get(k)}">${html}</g>`
      })
      .join('')
  }
  const ventanas = (l: number) => `<g fill="none">${VIDRIOS[l]}${conTransicion((a, b) => (cierra && l === 2 && (a === 0 || vn.sale) ? porCierre(a, b, vs => trazos(vs, 2, true)) : luces(l, a, b)))}</g>`

  const L = unidad(s.limite, 0)
  const LA = unidad(antesL, 0)
  const estado = (u: number, v: number) => (v >= u ? 3 : v >= u - 0.05 ? 2 : v >= u - 0.12 ? 1 : 0)
  const tL = Math.round(ahoraMs - s.limiteMs)
  const cambia = hayL && tL < 1600
  if (cambia)
    reglas.push(
      `.mu{animation:mu 1.6s linear -${tL}ms 1 both}@keyframes mu{0%{opacity:1}8%{opacity:.1}13%{opacity:1}26%{opacity:.15}31%{opacity:.9}44%{opacity:1}47%{opacity:.3}50%,100%{opacity:0}}` +
        `.re{animation:re 1.6s linear -${tL}ms 1 both}@keyframes re{0%,20%{opacity:0}23%{opacity:.8}27%{opacity:0}40%{opacity:.6}44%{opacity:.1}52%{opacity:1}56%{opacity:.4}62%,100%{opacity:1}}`,
    )
  const vivo = (i: number, j: number, html: string) => {
    const u = UMBRAL[i]![j]!
    const e = estado(u, L)
    const e0 = cambia ? estado(u, LA) : e
    if (e === 3) return e0 < 3 ? `<g class="mu" opacity="0">${html}</g>` : ''
    const f = e === 2 ? `<g class="fb" style="${fase(4.3 + i * 0.9 + j * 0.6, 1, i * 1.7 + j)}">${html}</g>` : e === 1 ? `<g class="fa" style="${fase(3.1 + i * 0.7 + j * 0.5, 1, i * 1.3 + j)}">${html}</g>` : html
    return e0 === 3 ? `<g class="re">${f}</g>` : f
  }
  const luzCartel = (i: number, v: number) => f1(UMBRAL[i]!.reduce((a, u, j) => a + PESO[j]! * [1, 0.75, 0.45, 0][estado(u, v)]!, 0))
  const pasoH = pasada(s.limiteMs, ahoraMs, 1600)
  if (cambia) CARTELES.forEach((_, i) => reglas.push(pasoH(`xh${i}`, `opacity:${luzCartel(i, LA)}`)))
  const cartel = (k: Cartel, i: number) => {
    const segs = k.segs
      .map((sg, j) => {
        const col = NUCLEO[sg.c]!
        return `<use href="#s${i}${j}" stroke="#564c6e" stroke-opacity=".5" stroke-width="3.4"/><use href="#s${i}${j}" stroke="#b0a6cc" stroke-opacity=".22" stroke-width=".8"/>` + vivo(i, j, `<use href="#s${i}${j}" stroke="${col}" stroke-width="9" filter="url(#tb)"/><use href="#s${i}${j}" stroke="${col}" stroke-width="3.6"/><use href="#s${i}${j}" stroke="${CALIDO[sg.c]}" stroke-width="1.3"/>`)
      })
      .join('')
    return `<g transform="translate(${k.x} ${k.y}) scale(${k.esc})">${soporte(k)}<rect width="${k.w}" height="${k.h}" rx="${k.rx}" fill="url(#placa)"/>${segs}</g>`
  }
  const ambiente = CARTELES.map((k, i) => `<ellipse class="xh${i}" opacity="${luzCartel(i, L)}" cx="${f1(k.x + (k.w * k.esc) / 2)}" cy="${f1(k.y + (k.h * k.esc) / 2)}" rx="${Math.round(k.w * k.esc * 1.3)}" ry="${Math.round(k.h * k.esc * 1.2)}" fill="url(#${k.halo})"/>`).join('')
  const reflejoCarteles = REFLEJO_CARTELES.map((par, i) => vivo(i, 0, par[0]!) + vivo(i, 1, par[1]!)).join('')

  const auto = (a: (typeof AUTOS)[number]) => {
    const cr = CARRILES[a.ci]!
    const fr = fraccion(cr.D, K_TRAFICO, a.d)
    const x = a.ci === 0 ? X0 + (X1 - X0) * fr : X1 - (X1 - X0) * fr
    return `<g class="${cr.cls}" transform="translate(${Math.round(x)} ${f1(yv(x) - yv(0))})" style="${fase(cr.D, K_TRAFICO, a.d)}"><use href="#${a.fu ? 'fu' : 'au'}"${a.ci ? ' transform="scale(-.86 .86)"' : ''}/></g>`
  }
  const carril = (ci: number, base: boolean) => `<g transform="translate(0 ${f1(yv(0) + CARRILES[ci]!.y)})"${ci ? ' opacity=".85"' : ''}>${AUTOS.filter(a => a.ci === ci && a.base === base).map(auto).join('')}</g>`
  const trafico = carril(1, true) + carril(0, true) + (extras ? conFundido(carril(1, false) + carril(0, false)) : '')

  const velo = (espera: boolean, calma: boolean) => [espera ? 0 : calma ? 0.5 : 1, espera ? 0 : calma ? 0.3 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xw${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xw${i}" opacity="${veloAhora[i]}">${html}</g>`)
  const calmando = enCurso(s.inactivoMs, ahoraMs, 1500)
  if (calmando) reglas.push(pasada(s.inactivoMs, ahoraMs, 1500)('xn', `opacity:${s.inactivo ? 1 : 0.7}`))
  const tenue = (html: string) => (s.inactivo || calmando ? `<g class="xn" opacity="${s.inactivo ? 0.7 : 1}">${html}</g>` : html)

  const capaLluvia = (i: number) => `<g class="rn" style="${fase(LLUVIA[i]!.D, K_LLUVIA, i * 0.37)}"><use href="#r${i}"/><use href="#r${i}" transform="translate(166.67 -1000)"/></g>`

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<g${cruce ? ` class="xi${i}"` : ''}>${tubo('vl', 216, y, pct(v), '#ff4fb4', '#ffe0f2')}</g>${cruce ? `<g class="xo${i}" opacity="0">${tubo('vl', 216, y, pct(previo), '#ff4fb4', '#ffe0f2')}</g>` : ''}`
  const indicador = `<g class="ind">${IND_FIJO}
${tubo('lb', 34, 47, etq.contexto, '#35e4ff', '#d6fbff')}${valor(53, s.contexto, s.contextoTxt, 0, fundeC)}
${tubo('lb', 34, 103, etq.limite, '#35e4ff', '#d6fbff')}${valor(109, s.limite, s.limiteTxt, 1, fundeL)}</g>`

  if (ev === 'cometa') FUEGOS.forEach((f, i) => reglas.push(`.fr${i}{opacity:0;animation:fr${i} .5s cubic-bezier(.2,.6,.4,1) 1 forwards}@keyframes fr${i}{0%{opacity:1;transform:translateY(${f.y0 - f.y}px)}80%{opacity:1}100%{opacity:0;transform:translateY(0)}}`))
  const fuego = (f: (typeof FUEGOS)[number], i: number) => {
    const col = NUCLEO[f.c]!
    return `<g transform="translate(${f.x} ${f.y})"><g class="fr${i}" style="animation-delay:${retraso(f.d)}"><path d="M0 0V30" stroke="url(#estela)" stroke-width="2.2" stroke-linecap="round"/><circle r="2.2" fill="#fff4e0"/></g><g class="fx" style="animation-delay:${retraso(f.d + 0.5)}"><circle r="${Math.round(f.R * 1.5)}" fill="url(#${HALOS[f.c]})"/><g class="fc" style="animation-delay:${retraso(f.d + 0.5)}"><g fill="none" stroke-linecap="round"><path d="${f.capas[0]}" stroke="${col}" stroke-width="1.4" stroke-opacity=".55"/><path d="${f.capas[1]}" stroke="${col}" stroke-width="1.8" stroke-opacity=".85"/><path d="${f.capas[2]}" stroke="${CALIDO[f.c]}" stroke-width="3.2"/></g></g></g></g>`
  }
  const destellos = ev === 'cometa' ? FUEGOS.map(f => `<ellipse class="fg" style="animation-delay:${retraso(f.d + 0.5)}" cx="${f.x}" cy="${f.y}" rx="420" ry="260" fill="url(#${HALOS[f.c]})"/>`).join('') : ''
  const fuegos = ev === 'cometa' ? FUEGOS.map(fuego).join('') : ''
  const tren = ev === 'fugaz' ? `<g clip-path="url(#salida)"><g transform="translate(0 548)"><g class="tr" ${ret}>${TREN}</g></g></g>` : ''
  const foco = ev === 'aprueba' || ev === 'reprueba' ? FOCO[ev] : null
  if (foco) reglas.push(`.sg{opacity:0;animation:sg 2.5s ease-in-out 1 both}@keyframes sg{${foco.kf}}`)
  const senal = foco
    ? `${SENAL}<g class="sg" ${ret}><circle cx="${SX}" cy="${foco.y}" r="34" fill="url(#sgl)"/><ellipse cx="${SX}" cy="549" rx="22" ry="3" fill="url(#sgl)"/><circle cx="${SX}" cy="${foco.y}" r="2.6" fill="${foco.c}"/><circle cx="${SX - 0.5}" cy="${foco.y - 0.4}" r="1.1" fill="#fff" fill-opacity=".75"/></g>`
    : SENAL
  const llamada = s.clawd
    ? luzEspera(s, ahoraMs, reglas, 'translate(1314 733)', 120, `<ellipse cy="33" rx="96" ry="7" fill="url(#leg)"/><path d="M-14-25h28v50h-28Z" fill="${AMBAR}" fill-opacity=".9"/><path d="M-8-2.5h4v4h-4ZM-2-2.5h4v4h-4ZM4-2.5h4v4h-4Z" fill="#2a1206"/>`)
    : luzEspera(s, ahoraMs, reglas, `translate(${SX} 517.5)`, 95, `<circle r="2.6" fill="${AMBAR}"/><circle r="1.1" fill="#fff0cc"/>`)
  const rayo = ev === 'rayo' ? `<g class="bo" ${ret}>${RAYO}</g>` : ''
  const nubeLuz = ev === 'rayo' ? `<ellipse class="cf" ${ret} cx="1236" cy="80" rx="320" ry="130" fill="url(#hrayo)"/>` : ''
  const capa2 = apaga(ventanas(2))
  const reflejosV = conTransicion((a, b) => (cierra && (a === 0 || vn.sale) ? porCierre(a, b, vs => reflejos(vs, true)) : reflejosVentanas(a, b)))
  if (cierra) reglas.push(LUZ.map(([col, op], c) => `.k${c},.j${c}{stroke:${col};stroke-opacity:${f1(op)}}.j${c}{stroke-opacity:${f1(op * 0.55)};stroke-width:1.6px}`).join(''))
  const q = (t: number) => f1((t / 3) * 100)
  for (const [k, n] of tramos) {
    const [a, b] = k.split('|').map(Number) as [number, number | undefined]
    const vuelta = b === undefined ? '' : `${q(b + 0.07)}%{opacity:.75}${q(b + 0.13)}%{opacity:.1}${q(b + 0.22)}%{opacity:.9}${q(b + 0.36)}%{opacity:1}`
    reglas.push(`.c${n}{animation:c${n} 3s linear ${retraso()} 1 both}@keyframes c${n}{${q(a)}%{opacity:1}${q(a + 0.05)}%{opacity:.35}${q(a + 0.14)}%,${b === undefined ? 100 : q(b)}%{opacity:0}${vuelta}}`)
  }
  const zepelin = ev === 'envio' ? dirigible(s.idioma === 'es' ? '¡ENVIADO!' : 'SHIPPED!', ret) : ''
  if (ev === 'envio')
    reglas.push(
      `.dg{opacity:0;animation:dg 3s linear 1 both}@keyframes dg{0%{opacity:0;transform:translate(-20px,6px)}10%{opacity:1}72%{opacity:1}100%{opacity:0;transform:translate(290px,-8px)}}` +
        `.lo{opacity:0;animation:lo 3s linear 1 both}@keyframes lo{0%,6%{opacity:0}8%{opacity:.9}10%{opacity:.15}13%,100%{opacity:1}}` +
        `.ch,.cj{animation:ch 3s steps(1) 1 both}.cj{animation-name:cj}@keyframes ch{${MARQUESINA(1)}}@keyframes cj{${MARQUESINA(0)}}` +
        `.bk{opacity:.15;animation:bk 3s linear 1 both}@keyframes bk{0%,14%,47%,80%{opacity:.15}10%,43%,76%{opacity:1}}` +
        `.lt{font:800 11px 'Segoe UI',system-ui,sans-serif;letter-spacing:1px;text-anchor:middle}`,
    )
  const destello = ev === 'rayo' ? `<rect class="fl" ${ret} width="1600" height="1000" fill="#c9b8ff"/>` : ''
  const pasarela = s.clawd ? `<g transform="translate(0 -24)">${PASARELA}${apaga(tenue(`<g class="xh2" opacity="${luzCartel(2, L)}">${BRILLO_PASARELA}</g>`) + NEON_PASARELA)}${escenaClawd(s, ahoraMs, ev, reglas)}</g>` : ''
  const defsClawd = s.clawd ? CLAWD_DEFS + DEFS_PARAGUAS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0a0616"/><stop offset=".3" stop-color="#150a2b"/><stop offset=".55" stop-color="#2f1252"/><stop offset=".72" stop-color="#6a2070"/><stop offset=".82" stop-color="#8a2a82"/><stop offset="1" stop-color="#3a1448"/></linearGradient>
<radialGradient id="hz"><stop offset="0" stop-color="#ff5fc0" stop-opacity=".5"/><stop offset=".6" stop-color="#ff4fb4" stop-opacity=".16"/><stop offset="1" stop-color="#ff4fb4" stop-opacity="0"/></radialGradient>
<filter id="nbf" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1800" height="600"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="neb"><feGaussianBlur stdDeviation="1.4"/></filter>
<filter id="ib" filterUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="190"><feGaussianBlur stdDeviation="3"/></filter>
<radialGradient id="indw"><stop offset="0" stop-color="#ff4fb4" stop-opacity=".16"/><stop offset="1" stop-color="#ff4fb4" stop-opacity="0"/></radialGradient>
<filter id="tb" filterUnits="userSpaceOnUse" x="-40" y="-40" width="220" height="220"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="cono" filterUnits="userSpaceOnUse" x="0" y="560" width="1600" height="220"><feGaussianBlur stdDeviation="3"/></filter>
<clipPath id="salida"><rect x="1150" y="470" width="600" height="110"/></clipPath>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c03a9a" stop-opacity="0"/><stop offset="1" stop-color="#c03a9a" stop-opacity=".3"/></linearGradient>
<linearGradient id="bruma2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b0358f" stop-opacity="0"/><stop offset="1" stop-color="#b0358f" stop-opacity=".18"/></linearGradient>
<linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160a28"/><stop offset="1" stop-color="#05020a"/></linearGradient>
<linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2243"/><stop offset="1" stop-color="#140d22"/></linearGradient>
<linearGradient id="placa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1129"/><stop offset="1" stop-color="#0b0614"/></linearGradient>
<linearGradient id="pil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1742"/><stop offset=".35" stop-color="#120a20"/><stop offset="1" stop-color="#06030b"/></linearGradient>
<linearGradient id="vagon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2758"/><stop offset=".5" stop-color="#1c1030"/><stop offset="1" stop-color="#120a20"/></linearGradient>
<linearGradient id="anden" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd08a" stop-opacity=".7"/><stop offset="1" stop-color="#ff8a5a" stop-opacity=".3"/></linearGradient>
<linearGradient id="conog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".2"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></linearGradient>
<linearGradient id="estela" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="30"><stop offset="0" stop-color="#fff4e0"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></linearGradient>
<radialGradient id="perno" cx=".35" cy=".35"><stop offset="0" stop-color="#8a78b0"/><stop offset="1" stop-color="#2a1f40"/></radialGradient>
<radialGradient id="hp"><stop offset="0" stop-color="#ff4fb4" stop-opacity=".5"/><stop offset="1" stop-color="#ff4fb4" stop-opacity="0"/></radialGradient>
<radialGradient id="hc"><stop offset="0" stop-color="#35e4ff" stop-opacity=".45"/><stop offset="1" stop-color="#35e4ff" stop-opacity="0"/></radialGradient>
<radialGradient id="hy"><stop offset="0" stop-color="#ffd36b" stop-opacity=".5"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
<radialGradient id="hl"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".7"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>
<radialGradient id="hrayo"><stop offset="0" stop-color="#e2d8ff" stop-opacity=".9"/><stop offset="1" stop-color="#b9a6ff" stop-opacity="0"/></radialGradient>
<radialGradient id="hr"><stop offset="0" stop-color="#ff2d55" stop-opacity=".8"/><stop offset="1" stop-color="#ff2d55" stop-opacity="0"/></radialGradient>
<radialGradient id="hw"><stop offset="0" stop-color="#e2f4ff" stop-opacity=".85"/><stop offset="1" stop-color="#e2f4ff" stop-opacity="0"/></radialGradient>
<radialGradient id="hlz"><stop offset="0" stop-color="#ffc766" stop-opacity=".35"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient>
<linearGradient id="haz" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff4dc" stop-opacity=".38"/><stop offset="1" stop-color="#fff4dc" stop-opacity="0"/></linearGradient>
${NUCLEO.map((col, i) => `<linearGradient id="rf${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${AGUA}" x2="0" y2="1000"><stop offset="0" stop-color="${col}" stop-opacity=".8"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient>`).join('')}
<linearGradient id="rl" gradientUnits="userSpaceOnUse" x1="0" y1="${AGUA}" x2="0" y2="1000"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".45"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></linearGradient>
<g id="au"><path d="M20 -7L64 -12V-1Z" fill="url(#haz)"/><path d="M-20 0v-5q0-2.5 3-3l6-1.2 4.5-4.3q1-.8 2.5-.8h9q1.6 0 2.8.9l5.2 4.2 5 .9q2 .4 2 2.4V0z" fill="#170d27"/><path d="M-7 -9.2l3.4-3.3h5.6v3.3zM3.6 -9.2v-3.3h3.4l3.6 3.3z" fill="#4a3a6a" fill-opacity=".6"/><circle cx="19" cy="-6.5" r="9" fill="url(#hw)"/><circle cx="19.5" cy="-6.5" r="1.5" fill="#fff"/><circle cx="-19.5" cy="-6.5" r="6" fill="url(#hr)"/><circle cx="-19.5" cy="-6.5" r="1.2" fill="#ffc9cf"/></g>
<g id="fu"><path d="M24 -8L70 -13V-2Z" fill="url(#haz)"/><path d="M-24 0v-16q0-2 2-2h34q2 0 3.4 1.4l6 6.6q2.6.6 2.6 3V0z" fill="#150c24"/><path d="M13 -16h2l5.4 5.8H13z" fill="#4a3a6a" fill-opacity=".6"/><circle cx="23" cy="-7" r="9" fill="url(#hw)"/><circle cx="23.5" cy="-7" r="1.5" fill="#fff"/><circle cx="-23.5" cy="-8" r="6" fill="url(#hr)"/><circle cx="-23.5" cy="-8" r="1.2" fill="#ffc9cf"/></g>
${DEFS_LLUVIA}
<path id="nbd" d="${NUBES_D.join('')}"/>${PATRONES}
${DEFS_SEGS}${ev === 'envio' ? DEFS_DIRIGIBLE : ''}${defsClawd}${foco ? `<radialGradient id="sgl"><stop offset="0" stop-color="${foco.c}" stop-opacity=".7"/><stop offset=".2" stop-color="${foco.c}" stop-opacity=".22"/><stop offset="1" stop-color="${foco.c}" stop-opacity="0"/></radialGradient>` : ''}
</defs><style>
.rn{animation-name:rn;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes rn{to{transform:translate(-166.67px,1000px)}}
.cu,.cd{animation-timing-function:linear;animation-iteration-count:infinite}.cu{animation-name:cu}.cd{animation-name:cd}
${KF_AUTOS}
.sh{animation-name:sh;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sh{from{transform:translateX(-2.5px)}to{transform:translateX(2.5px)}}
.bl{fill:#ff3b4e;animation-name:bl;animation-timing-function:steps(1);animation-iteration-count:infinite}@keyframes bl{0%{opacity:1}50%{opacity:.15}}
.fa,.fb{animation-timing-function:linear;animation-iteration-count:infinite}.fa{animation-name:fa}.fb{animation-name:fb}
@keyframes fa{0%,100%{opacity:1}6%{opacity:.15}9%{opacity:1}12%{opacity:.2}14%{opacity:.9}55%{opacity:1}58%{opacity:.1}61%{opacity:.8}64%{opacity:.1}67%{opacity:1}}
@keyframes fb{0%,100%{opacity:.12}30%{opacity:.12}33%{opacity:.9}36%{opacity:.1}40%{opacity:.55}43%{opacity:.1}70%{opacity:.12}72%{opacity:.7}75%{opacity:.12}}
.tr{animation:tr 2.7s cubic-bezier(.5,0,.9,.6) 1 both}@keyframes tr{from{transform:translateX(1150px)}to{transform:translateX(2160px)}}
.fx{opacity:0;animation:fx 1.4s cubic-bezier(.15,.7,.3,1) 1 forwards}@keyframes fx{0%{opacity:1;transform:scale(.12)}45%{opacity:1}100%{opacity:0;transform:scale(1)}}
.fc{animation:fc 1.4s ease-in 1 both}@keyframes fc{from{transform:translateY(0)}to{transform:translateY(26px)}}
.fg{opacity:0;animation:fg 1.2s ease-out 1 forwards}@keyframes fg{0%{opacity:0}12%{opacity:.55}100%{opacity:0}}
.ap{animation:ap 2.6s linear 1 both}@keyframes ap{0%{opacity:1}6%{opacity:.2}12%{opacity:1}20%{opacity:.1}26%{opacity:.8}34%,70%{opacity:0}78%{opacity:.6}84%{opacity:.05}92%{opacity:.9}100%{opacity:1}}
.fl{opacity:0;animation:fl 1.6s 1}@keyframes fl{0%{opacity:0}5%{opacity:.26}12%{opacity:.02}20%{opacity:.18}32%,100%{opacity:0}}
.bo{opacity:0;animation:bo 1.6s 1}@keyframes bo{0%{opacity:0}4%{opacity:1}12%{opacity:.1}20%{opacity:.9}34%,100%{opacity:0}}
.cf{opacity:0;animation:cf 1.6s 1}@keyframes cf{0%{opacity:0}3%{opacity:.9}12%{opacity:.2}20%{opacity:.8}40%,100%{opacity:0}}
.vl{font:700 30px 'Segoe UI',system-ui,sans-serif;text-anchor:end}.lb{font:700 12.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:2px}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/><ellipse cx="800" cy="700" rx="1050" ry="300" fill="url(#hz)"/><ellipse cx="800" cy="760" rx="800" ry="180" fill="url(#hz)"/>
${NUBES}${nubeLuz}${destellos}${zepelin}
<g filter="url(#neb)">${CUERPOS[0]}</g>${ventanas(0)}<rect y="420" width="1600" height="580" fill="url(#bruma)"/>
${CUERPOS[1]}${ventanas(1)}<rect y="600" width="1600" height="290" fill="url(#bruma2)"/>
${fuegos}${rayo}
${conVelo(0, capaLluvia(0))}
${CUERPOS[2]}${capa2}
${ROJAS.map((p, i) => `<g class="bl" style="${fase(2.2 + i * 0.3, 1, i * 0.7)}"><circle cx="${p[0]}" cy="${p[1]}" r="3"/></g>`).join('')}
${tenue(apaga(ambiente + CARTELES.map(cartel).join('')))}
${RIEL}${senal}${apaga(ANDEN)}${tren}
<path d="M-10 ${SUELO}H1610V${AGUA}H-10Z" fill="#0d0718"/><path d="M-10 ${SUELO}H1610v2.5H-10Z" fill="#251738"/><rect y="${AGUA}" width="1600" height="${1000 - AGUA}" fill="url(#agua)"/>
<g class="sh" style="${fase(7, 1, 0, 2)}">${apaga(`${tenue(reflejoCarteles)}${REFLEJO_FAROLES}<g fill="none">${reflejosV}</g>`)}${HOYUELOS}${s.clawd ? REFLEJO_PASARELA : ''}</g>
${PILARES}${ESPUMA}${CALZADA}${trafico}${BARRERA}${POSTES}${apaga(LUCES_FAROL)}
${pasarela}${llamada}
${conVelo(1, capaLluvia(1) + capaLluvia(2) + (extras ? conFundido(capaLluvia(3)) : ''))}
${destello}${indicador}
</svg>`
}
