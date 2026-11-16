import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(53)

type B = { x: number; w: number; top: number; l: number; corona?: boolean; plano?: boolean }
type V = { x: number; y: number; w: number; h: number; c: number; l: number; t: number }

const lado = (x: number) => Math.min(1, Math.max(0, (Math.abs(x - 800) - 350) / 250))
const NEAR: B[] = [
  { x: -30, w: 130, top: 335 }, { x: 92, w: 112, top: 418 }, { x: 204, w: 184, top: 215, corona: true, plano: true }, { x: 378, w: 92, top: 400 },
  { x: 1128, w: 76, top: 455 }, { x: 1170, w: 190, top: 270, plano: true }, { x: 1352, w: 110, top: 380 }, { x: 1446, w: 190, top: 310 },
].map(b => ({ ...b, l: 2 }))

function capa(l: number, wMin: number, wMax: number, centro: [number, number], lateral: [number, number]) {
  const out: B[] = []
  for (let x = -30; x < 1630; ) {
    const w = n(wMin, wMax)
    out.push({ x, w, top: Math.round(mezcla(n(...centro), n(...lateral), lado(x + w / 2))), l })
    x += w - n(0, 4)
  }
  return out
}

const ESTILO = [
  { fondo: '#3d2566', rim: '', ww: 4, hh: 6, gx: 9, gy: 13, p: 0.03, panel: '', k: 0.6 },
  { fondo: '#1f1040', rim: '#9a68d0', ww: 6, hh: 8, gx: 13, gy: 19, p: 0.08, panel: '#2d1858', k: 0.85 },
  { fondo: '#08040f', rim: '#ff6ad5', ww: 10, hh: 14, gx: 22, gy: 30, p: 0.34, panel: '#1a0d2e', k: 1 },
]
const WIN = ['#ffd27a', '#4ff0ff', '#ff6ac8']
const EDIF: B[][] = [capa(0, 55, 105, [540, 620], [370, 490]), capa(1, 70, 120, [570, 680], [300, 440]), NEAR]

const VENT: V[] = []
const ROJAS: [number, number][] = []
const CAPAS_SVG = EDIF.map((lista, l) => {
  const e = ESTILO[l]!
  const k = e.k
  let cuerpo = ''
  let rims = ''
  for (const b of lista) {
    const nT0 = b.w < 60 ? 1 : r() < 0.35 ? 1 : r() < 0.55 ? 2 : 3
    const nT = b.plano ? 1 : nT0
    const hs = Array.from({ length: nT0 }, () => Math.round(n(28, 66) * k))
    const ins = [0]
    for (let i = 1; i < nT0; i++) ins.push(ins[i - 1]! + Math.round(b.w * n(0.08, 0.13)))
    const tops = Array.from({ length: nT }, (_, i) => b.top + hs.slice(i + 1, nT).reduce((a, c) => a + c, 0))
    const cuerpos: [number, number, number, number][] = []
    for (let i = 0; i < nT; i++) {
      const x = b.x + ins[i]!
      const w = b.w - 2 * ins[i]!
      cuerpo += `M${x} 1000V${tops[i]}H${x + w}V1000Z`
      rims += `M${x} ${tops[i]}h${w}v1.6h-${w}Z`
      cuerpos.push([x, w, tops[i]!, i === 0 ? 870 : tops[i - 1]!])
    }
    const xs = b.x + ins[nT - 1]!
    const ws = b.w - 2 * ins[nT - 1]!
    const t = b.top
    const cx = Math.round(xs + ws / 2)
    if (b.corona) {
      cuerpo += `M${cx - 16} ${t}V${t - 12}H${cx + 16}V${t}ZM${cx - 9} ${t - 12}V${t - 22}H${cx + 9}V${t - 12}ZM${cx - 3} ${t - 22}L${cx - 1} ${t - 80}H${cx + 1}L${cx + 3} ${t - 22}Z`
      ROJAS.push([cx, t - 80])
    } else {
      const rf = r()
      if (rf < 0.5) {
        const len = Math.round(n(18, 46) * k)
        cuerpo += `M${cx} ${t}V${t - len}h2V${t}Z`
        if (l === 2 && len > 30 && ROJAS.length < 4) ROJAS.push([cx + 1, t - len])
      } else if (rf < 0.8 && ws > 44) {
        const x0 = Math.round(xs + ws * 0.22)
        cuerpo += `M${x0} ${t - 26}h18v13h-18ZM${x0 - 1} ${t - 26}L${x0 + 9} ${t - 34}L${x0 + 19} ${t - 26}ZM${x0 + 2} ${t - 13}h2v13h-2ZM${x0 + 14} ${t - 13}h2v13h-2Z`
      } else if (ws > 30) {
        cuerpo += `M${xs + 6} ${t - 7}h12v7h-12ZM${xs + ws - 20} ${t - 5}h9v5h-9Z`
      }
    }
    const centro = lado(b.x + b.w / 2) === 0 ? 0.35 : 1
    for (const [x, w, y0, y1] of cuerpos)
      for (let y = y0 + 14; y + e.hh < y1; y += e.gy)
        for (let xx = x + 8; xx + e.ww <= x + w - 8; xx += e.gx)
          if (r() < e.p * centro) VENT.push({ x: Math.round(xx), y: Math.round(y), w: e.ww, h: e.hh, c: r() < 0.55 ? 0 : r() < 0.55 ? 1 : 2, l, t: r() })
  }
  return `<path d="${cuerpo}" fill="${e.fondo}"/>` + (e.rim ? `<path d="${rims}" fill="${e.rim}" fill-opacity="${l === 1 ? 0.35 : 0.3}"/>` : '')
})
VENT.sort((a, b) => a.t - b.t)
const NV = VENT.length

const PANES = [0, 1, 2].map(l => {
  const d = VENT.filter(v => v.l === l).map(v => `M${v.x} ${v.y}h${v.w}v${v.h}h-${v.w}Z`).join('')
  return ESTILO[l]!.panel && d ? `<path d="${d}" fill="${ESTILO[l]!.panel}"/>` : ''
})

const luces = (l: number, ini: number, fin: number) =>
  [0, 1, 2]
    .map(c => {
      const d = VENT.slice(ini, fin).filter(v => v.l === l && v.c === c).map(v => `M${v.x} ${v.y}h${v.w}v${v.h}h-${v.w}Z`).join('')
      return d ? `<path d="${d}" fill="${WIN[c]}"${l > 0 ? ` stroke="${WIN[c]}" stroke-opacity=".22" stroke-width="3" stroke-linejoin="round"` : ''}/>` : ''
    })
    .join('')

const reflejosVentanas = (ini: number, fin: number) =>
  [0, 1, 2]
    .map(c => {
      const bins = new Set<number>()
      for (const v of VENT.slice(ini, fin)) if (v.l >= 1 && v.c === c && (v.x < 470 || v.x > 1130)) bins.add(Math.round(v.x / 12) * 12)
      return bins.size ? `<path d="${[...bins].map(x => `M${x} 884V1000`).join('')}" stroke="url(#rc${c})" stroke-width="6" stroke-opacity=".6" fill="none"/>` : ''
    })
    .join('')

const yv = (x: number) => 742 - 28 * (1 - ((x - 800) / 800) ** 2)
const ctl = (a: number) => (2 * (yv(800) + a) - (yv(-40) + a)).toFixed(1)
const linea = (a: number) => `M-40 ${(yv(-40) + a).toFixed(1)}Q800 ${ctl(a)} 1640 ${(yv(1640) + a).toFixed(1)}`
const banda = (a: number, b: number) => `${linea(a)}V${(yv(1640) + b).toFixed(1)}Q800 ${ctl(b)} -40 ${(yv(-40) + b).toFixed(1)}Z`
const PILARES = [70, 235, 405, 610, 930, 1010, 1215, 1360, 1555]
const FAROLAS = [110, 280, 520, 700, 900, 1080, 1320, 1490]
const AUTOPISTA =
  PILARES.map(x => {
    const yt = (yv(x) + 36).toFixed(1)
    return `<path d="M${x - 40} ${yt}h80v9h-80ZM${x - 13} ${(yv(x) + 45).toFixed(1)}H${x + 13}L${x + 10} 935H${x - 10}Z" fill="#07030d" stroke="#5a3a90" stroke-opacity=".25"/>`
  }).join('') +
  `<path d="${banda(26, 40)}" fill="#0c0619"/><path d="${banda(0, 26)}" fill="#1d1032"/>` +
  `<path d="${linea(0)}" stroke="#ff4fb4" stroke-opacity=".55" stroke-width="1.6" fill="none"/><path d="${linea(26)}" stroke="#35e4ff" stroke-opacity=".4" stroke-width="1.4" fill="none"/>` +
  `<path d="${linea(-2)}" stroke="#4a3070" stroke-width="10" stroke-dasharray="2.5 15" fill="none"/><path d="${linea(-7)}" stroke="#6a4aa0" stroke-width="1.8" fill="none"/>` +
  FAROLAS.map((x, i) => {
    const y = yv(x)
    return `<path d="M${x} ${(y - 2).toFixed(1)}V${(y - 46).toFixed(1)}q0-9 13-11" stroke="#3a2a58" stroke-width="2.6" fill="none"/><circle cx="${x + 13}" cy="${(y - 58).toFixed(1)}" r="15" fill="url(#${i % 2 ? 'hp' : 'hc'})"/><circle cx="${x + 13}" cy="${(y - 57).toFixed(1)}" r="2.4" fill="#fff"/>`
  }).join('')
const BRILLO_CARRIL = `<path d="${linea(0)}" stroke="#ff4fb4" stroke-opacity=".3" stroke-width="6" fill="none"/><path d="${linea(26)}" stroke="#35e4ff" stroke-opacity=".25" stroke-width="5" fill="none"/>`

const PASOS = Array.from({ length: 12 }, (_, i) => {
  const f = i / 11
  const x = -60 + 1720 * f
  return { f, tr: `translate(${x.toFixed(0)}px,${(yv(x) - yv(0)).toFixed(1)}px)` }
})
const KF_CARS =
  `@keyframes cu{${PASOS.map(p => `${(p.f * 100).toFixed(1)}%{transform:${p.tr}}`).join('')}0%{opacity:0}4%{opacity:1}96%{opacity:1}100%{opacity:0}}` +
  `@keyframes cd{${[...PASOS].reverse().map(p => `${((1 - p.f) * 100).toFixed(1)}%{transform:${p.tr}}`).join('')}0%{opacity:0}4%{opacity:1}96%{opacity:1}100%{opacity:0}}`

const COCHES = Array.from({ length: 20 }, (_, i) => ({ rojo: i % 2 === 0, lane: r() < 0.5 ? 0 : 1, dur: n(11, 17), d: n(0, 17), e: n(0.8, 1.3) }))

const lluvia = (k: number, largo: [number, number]) =>
  Array.from({ length: k }, () => {
    const L = n(...largo)
    return `M${n(-150, 1850)} ${n(0, 500)}l${-(L / 6).toFixed(1)} ${L}`
  }).join('')
const LLUVIAS = [lluvia(56, [14, 22]), lluvia(20, [30, 46]), lluvia(40, [18, 30])]
const capaLluvia = (i: number, estilo: string, estiloFase: string) =>
  `<g class="rn" style="${estiloFase}" fill="none" stroke-linecap="round" ${estilo}><use href="#r${i}" transform="translate(83.33 -500)"/><use href="#r${i}"/><use href="#r${i}" transform="translate(-83.33 500)"/></g>`

type Seg = { d: string; c: number }
type Cartel = { x: number; y: number; esc: number; w: number; h: number; cx: number; cy: number; ry: number; halo: string; gap: number; down: boolean; fach: [number, number, number, number, string]; segs: Seg[] }
const marco = (w: number, h: number) => `M18 8H${w - 18}Q${w - 8} 8 ${w - 8} 18V${h - 18}Q${w - 8} ${h - 8} ${w - 18} ${h - 8}H18Q8 ${h - 8} 8 ${h - 18}V18Q8 8 18 8Z`
const CARTELES: Cartel[] = [
  { x: 212, y: 250, esc: 1.4, w: 120, h: 112, cx: 296, cy: 330, ry: 170, halo: 'hp', gap: 25, down: false, fach: [204, 300, 184, 250, 'wp'], segs: [{ d: marco(120, 112), c: 1 }, { d: 'M26 56H86', c: 0 }, { d: 'M70 34L96 56L70 78', c: 0 }] },
  { x: 212, y: 432, esc: 1.4, w: 120, h: 84, cx: 296, cy: 490, ry: 130, halo: 'hc', gap: 18, down: true, fach: [204, 490, 184, 260, 'wc'], segs: [{ d: marco(120, 84), c: 2 }, { d: 'M18 32Q28.5 15 39 32T60 32T81 32T102 32', c: 1 }, { d: 'M18 54Q28.5 37 39 54T60 54T81 54T102 54', c: 0 }] },
  { x: 1175, y: 300, esc: 1.4, w: 128, h: 128, cx: 1265, cy: 390, ry: 200, halo: 'hc', gap: 21, down: true, fach: [1170, 380, 190, 330, 'wc'], segs: [{ d: 'M104 64A40 40 0 1 1 24 64A40 40 0 1 1 104 64Z', c: 1 }, { d: 'M84 64A20 20 0 1 1 44 64A20 20 0 1 1 84 64Z', c: 0 }, { d: 'M64 8V16M64 112V120M8 64H16M112 64H120', c: 2 }] },
]
const NUCLEO = ['#ff4fb4', '#35e4ff', '#ffd36b']
const CALIDO = ['#ffd9ef', '#d6fbff', '#fff4d2']
const DEFS_SEGS = CARTELES.flatMap((c, i) => c.segs.map((s, j) => `<path id="s${i}${j}" d="${s.d}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)).join('')

const soportes = (k: Cartel) => {
  const { w, h, gap: g } = k
  const m = w / 2
  let s = `<g fill="none" stroke="#5a4a80" stroke-linecap="round"><path d="M16 0Q10 ${-g / 2} 18 ${-g}M${w - 16} 0Q${w - 10} ${-g / 2} ${w - 18} ${-g}" stroke-width="1.8"/><path d="M13 ${-g}h10M${w - 23} ${-g}h10" stroke-width="3.5" stroke="#33264f"/>`
  s += `<path d="M${w * 0.25} ${h}v7M${w * 0.75} ${h}v7" stroke-width="3"/><path d="M${w * 0.15} ${h + 7}H${w * 0.85}" stroke-width="4" stroke="#33264f"/>`
  if (k.down) s += `<path d="M${m} ${h + 8}C${m + 8} ${h + 36} ${m - 18} ${h + 46} ${m - 10} ${h + 66}" stroke-width="2"/><rect x="${m - 18}" y="${h + 66}" width="16" height="11" rx="2" fill="#1a1026" stroke="#5a4380" stroke-width="1.2"/><circle cx="${m - 10}" cy="${h + 71}" r="1.6" fill="#ff3b4e" stroke="none"/>`
  return s + '</g>'
}

const TREN = (() => {
  let s = `<ellipse cx="-266" cy="262" rx="340" ry="70" fill="url(#hlz)"/><path d="M0 220L190 194V262L0 238Z" fill="url(#haz)"/>`
  for (let i = 0; i < 7; i++) {
    const x = 4 - (i + 1) * 76
    s += `<rect x="${x}" y="208" width="72" height="40" rx="8" fill="#241238" stroke="#b99cff" stroke-opacity=".55"/>`
    s += `<path d="${[0, 1, 2, 3, 4].map(k => `M${x + 8 + k * 12.5} 216h9v12h-9Z`).join('')}" fill="#ffe29a"/><path d="M${x + 5} 238h62" stroke="#35e4ff" stroke-width="2.4"/>`
    s += `<path d="${[0, 1, 2, 3, 4].map(k => `M${x + 8 + k * 12.5} 253h9v6h-9Z`).join('')}" fill="#ffe29a" fill-opacity=".22"/>`
  }
  return s + `<circle cx="-2" cy="238" r="4.5" fill="#fff"/>`
})()
const VIADUCTO =
  `<path d="M1100 250H1640V272H1100Z" fill="#150a28"/><path d="M1100 272H1640V280H1100Z" fill="#0b0618"/><path d="M1100 250H1640" stroke="#35e4ff" stroke-opacity=".5" stroke-width="1.6"/><path d="M1100 268H1640" stroke="#ff4fb4" stroke-opacity=".3" stroke-width="1.4"/>` +
  `<path d="M1100 246H1640" stroke="#4a3070" stroke-width="8" stroke-dasharray="2.5 14" fill="none"/><path d="M1100 242H1640" stroke="#6a4aa0" stroke-width="1.8"/>` +
  [1400, 1522].map(x => `<path d="M${x - 30} 280h60v8h-60ZM${x - 11} 288H${x + 11}L${x + 8} 700H${x - 8}Z" fill="#0b0618" stroke="#5a3a90" stroke-opacity=".3"/>`).join('')
const ESTACION =
  `<path d="M1030 1000V238H1182V1000Z" fill="#150a28"/><path d="M1182 252V208H1204V252Z" fill="#07030d" stroke="#5a3a90" stroke-opacity=".6"/><path d="M1182 208H1206" stroke="#35e4ff" stroke-opacity=".6" stroke-width="2"/><path d="M1018 238H1194L1182 224H1030Z" fill="#241238"/><path d="M1030 240H1182" stroke="#35e4ff" stroke-opacity=".55" stroke-width="2"/><path d="M1030 238h152v1.8h-152Z" fill="#9a68d0" fill-opacity=".35"/>`
const ESTACION_LUCES = `<path d="${[258, 296, 334, 372, 410].map(y => [0, 1, 2, 3, 4, 5].map(k => `M${1042 + k * 22} ${y}h10v16h-10Z`).join('')).join('')}" fill="#ffd27a" fill-opacity=".75"/><path d="M1060 244h96v8h-96Z" fill="#ff4fb4" fill-opacity=".7"/>`

const FUEGOS = [
  { x: 330, y: 150, c: 0, d: 0 },
  { x: 1280, y: 140, c: 1, d: 0.3 },
  { x: 1480, y: 340, c: 2, d: 0.55 },
  { x: 120, y: 310, c: 1, d: 0.8 },
].map(f => {
  const pt = (a: number, R: number) => `${(R * Math.cos(a)).toFixed(1)} ${(R * Math.sin(a)).toFixed(1)}`
  const rayos = Array.from({ length: 22 }, (_, i) => ({ a: (i / 22) * Math.PI * 2 + n(-0.08, 0.08), R: n(100, 190) }))
  const chispas = Array.from({ length: 20 }, () => `M${pt(n(0, 6.28), n(40, 170))}h.1`).join('')
  return { ...f, rayos: rayos.map(({ a, R }) => `M${pt(a, 18)}L${pt(a, R)}`).join(''), puntas: rayos.map(({ a, R }) => `M${pt(a, R + 3)}h.1`).join(''), chispas }
})

const NUBES = [[260, 150, 330, 70], [700, 90, 380, 60], [1250, 170, 340, 75], [1500, 300, 260, 60], [140, 320, 240, 55], [950, 250, 300, 50], [480, 260, 240, 45]]
  .map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#nb)"/>`)
  .join('')

const K_TRAFICO = 3
const K_LLUVIA = 1.5
const ESQUINA = esquina('ind', 160)

const tubo = (clase: string, x: number, y: number, txt: string, color: string, calido: string) =>
  `<text class="${clase} tg" x="${x}" y="${y}" stroke="${color}">${txt}</text><text class="${clase}" x="${x}" y="${y}" fill="${calido}" stroke="${color}" stroke-width="1.2">${txt}</text>`
const marcoTubo = (rect: string, color: string, calido: string) =>
  `<g fill="none" stroke="${color}"><rect ${rect} stroke-width="9" stroke-opacity=".16"/><rect ${rect} stroke-width="4" stroke-opacity=".35"/><rect ${rect} stroke-width="1.8" stroke="${calido}"/></g>`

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

  const conTransicion = (f: (ini: number, fin: number) => string, base: string) => {
    const trans = vn.total > vn.desde ? (vn.sale ? `<g class="xfo" opacity="0">${f(vn.desde, vn.total)}</g>` : `<g class="xfi">${f(vn.desde, vn.total)}</g>`) : ''
    return base + trans
  }
  const ventanas = (l: number) => apaga(conTransicion((a, b) => luces(l, a, b), PANES[l]! + luces(l, 0, vn.desde)))
  const calle = apaga(conTransicion(reflejosVentanas, reflejosVentanas(0, vn.desde)))

  const P = (v: number | null) => 1 - unidad(v, 0)
  const nucleo = (v: number | null) => 0.3 + 0.7 * P(v)
  const brillo = (v: number | null) => P(v) ** 1.3
  const L = unidad(s.limite, 0)
  const falla = L > 0.92 ? 2 : L > 0.8 ? 1 : 0
  if (antesL !== s.limite) {
    reglas.push(pasoL('xg', `opacity:${brillo(antesL).toFixed(3)}`), pasoL('xt', `opacity:${nucleo(antesL).toFixed(3)}`), pasoL('xh', `opacity:${brillo(antesL).toFixed(3)}`))
  }
  const cartel = (k: Cartel, i: number) => {
    const segs = k.segs
      .map((sg, j) => {
        const col = NUCLEO[sg.c]!
        const cal = CALIDO[sg.c]!
        const html = `<g class="xg" opacity="${brillo(s.limite).toFixed(3)}"><use href="#s${i}${j}" stroke="${col}" stroke-width="18" stroke-opacity=".12"/><use href="#s${i}${j}" stroke="${col}" stroke-width="9" stroke-opacity=".24"/></g><g class="xt" opacity="${nucleo(s.limite).toFixed(3)}"><use href="#s${i}${j}" stroke="${col}" stroke-width="4"/><use href="#s${i}${j}" stroke="${cal}" stroke-width="1.5" stroke-opacity=".9"/></g>`
        if (j === 0 && falla === 2) return `<g class="fb" style="${fase(5 + i, 1, i * 1.7)}">${html}</g>`
        if ((j === 0 && falla >= 1) || (j === 1 && falla === 2)) return `<g class="fa" style="${fase(3.1 + i * 0.7 + j, 1, i * 1.3 + j)}">${html}</g>`
        return html
      })
      .join('')
    const placa = `<rect width="${k.w}" height="${k.h}" rx="8" fill="#0d0718" stroke="#3b2866" stroke-width="2"/>` + [[6, 6], [k.w - 6, 6], [6, k.h - 6], [k.w - 6, k.h - 6]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.2" fill="#5a4380"/>`).join('')
    return `<g transform="translate(${k.x} ${k.y}) scale(${k.esc})">${soportes(k)}${placa}${segs}</g>`
  }
  const ambiente = CARTELES.map(k => `<ellipse cx="${k.cx}" cy="${k.cy}" rx="${Math.round(k.ry * 1.2)}" ry="${k.ry}" fill="url(#${k.halo})"/>`).join('')
  const fachadas = CARTELES.map(k => `<rect x="${k.fach[0]}" y="${k.fach[1]}" width="${k.fach[2]}" height="${k.fach[3]}" fill="url(#${k.fach[4]})"/>`).join('')
  const reflejos = `<ellipse cx="296" cy="950" rx="64" ry="90" fill="url(#hp)"/><ellipse cx="1265" cy="950" rx="70" ry="90" fill="url(#hc)"/>`

  const coche = (k: (typeof COCHES)[number]) =>
    `<g transform="translate(0 ${(yv(0) + 8 + k.lane * 9).toFixed(1)})"><g class="${k.rojo ? 'cu' : 'cd'}" style="${fase(k.dur, K_TRAFICO, k.d)}"><use href="#${k.rojo ? 'cr' : 'cw'}" transform="scale(${k.e})"/></g></g>`
  const autopista = `${AUTOPISTA}${apaga(COCHES.slice(0, 10).map(coche).join(''))}${extras ? conFundido(BRILLO_CARRIL + apaga(COCHES.slice(10).map(coche).join(''))) : ''}`

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<g${cruce ? ` class="xi${i}"` : ''}>${tubo('vl', 216, y, pct(v), '#ff4fb4', '#ffe0f2')}</g>${cruce ? `<g class="xo${i}" opacity="0">${tubo('vl', 216, y, pct(previo), '#ff4fb4', '#ffe0f2')}</g>` : ''}`
  const indicador = `<g class="ind"><rect width="252" height="140" rx="10" fill="url(#metal)" stroke="#2a1d44" stroke-width="2"/>
${[[12, 12], [240, 12], [12, 128], [240, 128]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="url(#perno)" stroke="#0a0614"/><path d="M${p[0]! - 2.6} ${p[1]! - 0.6}l5.2 1.2" stroke="#0a0614" stroke-width="1"/>`).join('')}
${marcoTubo('x="20" y="14" width="212" height="112" rx="8"', '#ff4fb4', '#ffd0ec')}
<g stroke="#35e4ff" fill="none" stroke-linecap="round"><path d="M36 70H216" stroke-width="7" stroke-opacity=".18"/><path d="M36 70H216" stroke-width="3.2" stroke-opacity=".4"/><path d="M36 70H216" stroke-width="1.4" stroke="#d6fbff"/></g>
${tubo('lb', 34, 47, etq.contexto, '#35e4ff', '#d6fbff')}${valor(53, s.contexto, s.contextoTxt, 0, fundeC)}
${tubo('lb', 34, 103, etq.limite, '#35e4ff', '#d6fbff')}${valor(109, s.limite, s.limiteTxt, 1, fundeL)}</g>`

  const fuego = (f: (typeof FUEGOS)[number]) => {
    const col = NUCLEO[f.c]!
    return `<g transform="translate(${f.x} ${f.y})"><g class="fr" style="animation-delay:${retraso(f.d)}"><path d="M0 0V60" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/></g><g class="fx" style="animation-delay:${retraso(f.d + 0.45)}"><circle r="130" fill="url(#${f.c === 1 ? 'hc' : f.c === 2 ? 'hy' : 'hp'})"/><path d="${f.rayos}" stroke="${col}" stroke-width="3.6" stroke-linecap="round" fill="none"/><g class="fc" style="animation-delay:${retraso(f.d + 0.7)}"><path d="${f.puntas}" stroke="${CALIDO[f.c]}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="${f.chispas}" stroke="${col}" stroke-width="6" stroke-linecap="round" fill="none"/></g></g></g>`
  }
  const destellos = ev === 'cometa' ? FUEGOS.map(f => `<ellipse class="fg" style="animation-delay:${retraso(f.d + 0.45)}" cx="${f.x}" cy="${f.y}" rx="520" ry="340" fill="url(#${f.c === 1 ? 'hc' : f.c === 2 ? 'hy' : 'hp'})"/>`).join('') : ''
  const fuegos = ev === 'cometa' ? FUEGOS.map(fuego).join('') : ''
  const tren = ev === 'fugaz' ? `<g clip-path="url(#salida)"><g class="tr" ${ret}>${TREN}</g></g>` : ''
  const portal = ev === 'fugaz' ? `<rect class="po" ${ret} x="1190" y="214" width="12" height="36" fill="#ffd27a"/>` : ''
  const cielo =
    ev === 'rayo'
      ? `<g class="bo" ${ret}><path d="M1222 0L1198 92L1230 112L1194 214L1228 236L1202 340L1214 430" stroke="#a590ff" stroke-width="12" stroke-opacity=".3" fill="none" stroke-linejoin="round"/><path d="M1222 0L1198 92L1230 112L1194 214L1228 236L1202 340L1214 430" stroke="#f2ecff" stroke-width="3" fill="none" stroke-linejoin="round"/></g>`
      : ''
  const destello = ev === 'rayo' ? `<rect class="fl" ${ret} width="1600" height="1000" fill="#c9b8ff"/>` : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0a0616"/><stop offset=".3" stop-color="#150a2b"/><stop offset=".55" stop-color="#2f1252"/><stop offset=".72" stop-color="#6a2070"/><stop offset=".82" stop-color="#8a2a82"/><stop offset="1" stop-color="#3a1448"/></linearGradient>
<radialGradient id="hz"><stop offset="0" stop-color="#ff5fc0" stop-opacity=".5"/><stop offset=".6" stop-color="#ff4fb4" stop-opacity=".16"/><stop offset="1" stop-color="#ff4fb4" stop-opacity="0"/></radialGradient>
<radialGradient id="nb"><stop offset="0" stop-color="#5a3a9a" stop-opacity=".4"/><stop offset="1" stop-color="#5a3a9a" stop-opacity="0"/></radialGradient>
<clipPath id="salida"><rect x="1204" y="150" width="600" height="200"/></clipPath>
<filter id="neb"><feGaussianBlur stdDeviation="1.6"/></filter>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c03a9a" stop-opacity="0"/><stop offset="1" stop-color="#c03a9a" stop-opacity=".3"/></linearGradient>
<linearGradient id="suelo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f0e34"/><stop offset="1" stop-color="#07030e"/></linearGradient>
<linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2243"/><stop offset="1" stop-color="#140d22"/></linearGradient>
<radialGradient id="perno" cx=".35" cy=".35"><stop offset="0" stop-color="#8a78b0"/><stop offset="1" stop-color="#2a1f40"/></radialGradient>
<radialGradient id="hp"><stop offset="0" stop-color="#ff4fb4" stop-opacity=".5"/><stop offset="1" stop-color="#ff4fb4" stop-opacity="0"/></radialGradient>
<radialGradient id="hc"><stop offset="0" stop-color="#35e4ff" stop-opacity=".45"/><stop offset="1" stop-color="#35e4ff" stop-opacity="0"/></radialGradient>
<radialGradient id="hy"><stop offset="0" stop-color="#ffd36b" stop-opacity=".5"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
<radialGradient id="wp" cx=".5" cy=".25" r=".8"><stop offset="0" stop-color="#ff4fb4" stop-opacity=".32"/><stop offset="1" stop-color="#ff4fb4" stop-opacity="0"/></radialGradient>
<radialGradient id="wc" cx=".5" cy=".25" r=".8"><stop offset="0" stop-color="#35e4ff" stop-opacity=".3"/><stop offset="1" stop-color="#35e4ff" stop-opacity="0"/></radialGradient>
${WIN.map((col, i) => `<linearGradient id="rc${i}" gradientUnits="userSpaceOnUse" x1="0" y1="884" x2="0" y2="1000"><stop offset="0" stop-color="${col}" stop-opacity=".32"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient>`).join('')}
<radialGradient id="hr"><stop offset="0" stop-color="#ff2d55" stop-opacity=".8"/><stop offset="1" stop-color="#ff2d55" stop-opacity="0"/></radialGradient>
<radialGradient id="hw"><stop offset="0" stop-color="#d6f2ff" stop-opacity=".85"/><stop offset="1" stop-color="#d6f2ff" stop-opacity="0"/></radialGradient>
<linearGradient id="gr" gradientUnits="userSpaceOnUse" x1="-70" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ff2d55" stop-opacity="0"/><stop offset="1" stop-color="#ff5a6e"/></linearGradient>
<linearGradient id="gw" gradientUnits="userSpaceOnUse" x1="70" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#cfeaff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<radialGradient id="hlz"><stop offset="0" stop-color="#ffc766" stop-opacity=".4"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient>
<linearGradient id="haz" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="190" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<g id="cr"><path d="M-70 0L0 0" stroke="url(#gr)" stroke-width="3.2" stroke-linecap="round"/><circle r="8" fill="url(#hr)"/><circle r="1.8" fill="#ffd6d6"/></g>
<g id="cw"><path d="M70 0L0 0" stroke="url(#gw)" stroke-width="3.2" stroke-linecap="round"/><circle r="9" fill="url(#hw)"/><circle r="2" fill="#fff"/></g>
<path id="r0" d="${LLUVIAS[0]}"/><path id="r1" d="${LLUVIAS[1]}"/><path id="r2" d="${LLUVIAS[2]}"/>
${DEFS_SEGS}
</defs><style>
.rn{animation-name:rn;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes rn{to{transform:translate(-83.33px,500px)}}
.cu,.cd{animation-timing-function:linear;animation-iteration-count:infinite}.cu{animation-name:cu}.cd{animation-name:cd}
${KF_CARS}
.bl{fill:#ff3b4e;animation-name:bl;animation-timing-function:steps(1);animation-iteration-count:infinite}@keyframes bl{0%{opacity:1}50%{opacity:.15}}
.fa,.fb{animation-timing-function:linear;animation-iteration-count:infinite}.fa{animation-name:fa}.fb{animation-name:fb}
@keyframes fa{0%,100%{opacity:1}6%{opacity:.15}9%{opacity:1}12%{opacity:.2}14%{opacity:.9}55%{opacity:1}58%{opacity:.1}61%{opacity:.8}64%{opacity:.1}67%{opacity:1}}
@keyframes fb{0%,100%{opacity:.12}30%{opacity:.12}33%{opacity:.9}36%{opacity:.1}40%{opacity:.55}43%{opacity:.1}70%{opacity:.12}72%{opacity:.7}75%{opacity:.12}}
.tr{animation:tr 2.6s linear 1 both}@keyframes tr{0%{transform:translateX(1200px);animation-timing-function:cubic-bezier(.333,0,.667,.333)}26.9%{transform:translateX(1352px)}100%{transform:translateX(2180px)}}
.po{opacity:0;animation:po 2.6s ease-out 1 forwards}@keyframes po{0%{opacity:.95}30%{opacity:.8}100%{opacity:0}}
.fr{opacity:0;animation:fr .5s ease-out 1 forwards}@keyframes fr{0%{opacity:1;transform:translateY(300px)}80%{opacity:1}100%{opacity:0;transform:translateY(0)}}
.fx{opacity:0;animation:fx 1.5s ease-out 1 forwards}@keyframes fx{0%{opacity:0;transform:scale(.15)}6%{opacity:1}55%{opacity:1}100%{opacity:0;transform:scale(1.05)}}
.fc{animation:fc 1.2s ease-in 1 both}@keyframes fc{0%{transform:translateY(0)}100%{transform:translateY(120px)}}
.fg{opacity:0;animation:fg 1.1s ease-out 1 forwards}@keyframes fg{0%{opacity:0}10%{opacity:.85}100%{opacity:0}}
.ap{animation:ap 2.6s linear 1 both}@keyframes ap{0%{opacity:1}6%{opacity:.2}12%{opacity:1}20%{opacity:.1}26%{opacity:.8}34%,70%{opacity:0}78%{opacity:.6}84%{opacity:.05}92%{opacity:.9}100%{opacity:1}}
.fl{opacity:0;animation:fl 1.6s 1}@keyframes fl{0%{opacity:0}5%{opacity:.3}12%{opacity:.02}20%{opacity:.22}32%,100%{opacity:0}}
.bo{opacity:0;animation:bo 1.6s 1}@keyframes bo{0%{opacity:0}4%{opacity:1}12%{opacity:.1}20%{opacity:.9}34%,100%{opacity:0}}
.tg{fill:none;stroke-linejoin:round;stroke-width:9;stroke-opacity:.2}
.vl{font:700 30px 'Segoe UI',system-ui,sans-serif;text-anchor:end}.lb{font:700 12.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:2px}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/><ellipse cx="800" cy="700" rx="1050" ry="300" fill="url(#hz)"/><ellipse cx="800" cy="760" rx="800" ry="180" fill="url(#hz)"/>${NUBES}${destellos}${cielo}
<g filter="url(#neb)">${CAPAS_SVG[0]}</g>${ventanas(0)}<rect y="420" width="1600" height="580" fill="url(#bruma)"/>
${CAPAS_SVG[1]}${ventanas(1)}
${capaLluvia(0, 'stroke="#a99cff" stroke-opacity=".22" stroke-width="1"', fase(0.95, K_LLUVIA))}
${VIADUCTO}${tren}${ESTACION}${apaga(ESTACION_LUCES)}${portal}
${CAPAS_SVG[2]}${ventanas(2)}
${ROJAS.map((p, i) => `<g class="bl" style="${fase(2.2 + i * 0.3, 1, i * 0.7)}"><circle cx="${p[0]}" cy="${p[1]}" r="3.5"/></g>`).join('')}
<path d="M0 880H1600V1000H0Z" fill="url(#suelo)"/><path d="M0 880H1600" stroke="#ff4fb4" stroke-opacity=".2" stroke-width="2"/>
<g class="xh" opacity="${brillo(s.limite).toFixed(3)}">${fachadas}${reflejos}</g>
<g class="xh" opacity="${brillo(s.limite).toFixed(3)}">${ambiente}</g>
${calle}
${apaga(CARTELES.map(cartel).join(''))}
${autopista}
${fuegos}
${capaLluvia(1, 'stroke="#c9bfff" stroke-opacity=".32" stroke-width="1.6"', fase(0.62, K_LLUVIA))}${extras ? conFundido(capaLluvia(2, 'stroke="#b7acff" stroke-opacity=".3" stroke-width="1.2"', fase(0.8, K_LLUVIA))) : ''}
${destello}${indicador}
</svg>`
}
