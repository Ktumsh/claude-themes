import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unionItems, type Estado } from './comun.ts'

const { n } = azar(19)

const ESTRELLAS = Array.from({ length: 110 }, (_, i) => ({ x: n(0, 1600), y: n(0, 560), r: n(0.5, 1.8), c: i % 3, d: n(0, 9) }))
const COPOS = Array.from({ length: 130 }, () => ({ x: n(-80, 1680), r: n(1, 3.2), dx: n(-70, 70), dur: n(9, 20), d: n(0, 20) }))

type P = [number, number]
const LEJANA: P[] = [[0, 760], [140, 690], [260, 720], [420, 610], [520, 660], [640, 560], [760, 640], [880, 590], [1010, 680], [1150, 600], [1290, 660], [1420, 580], [1600, 650]]
const MEDIA: P[] = [[0, 840], [180, 760], [330, 800], [470, 700], [560, 730], [700, 650], [840, 740], [980, 690], [1120, 770], [1260, 700], [1400, 760], [1600, 720]]
const CERCANA: P[] = [[0, 920], [220, 860], [420, 900], [620, 850], [860, 910], [1080, 860], [1320, 905], [1600, 870]]

const silueta = (pts: P[], fondo: string, borde: string, bordeOpacidad: number) => {
  const cresta = `M${pts.map(p => p.join(' ')).join('L')}`
  return `<path d="${cresta}V1000H0Z" fill="${fondo}"/><path d="${cresta}" fill="none" stroke="${borde}" stroke-opacity="${bordeOpacidad}" stroke-width="2" stroke-linejoin="round"/>`
}
const lerp = (a: P, b: P, f: number): P => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
const xy = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`

// Gorro de nieve por cumbre: a f=1 baja por cada ladera hasta el vecino; la escala `f` desde la cima lo encoge sin deformarlo.
function gorros(pts: P[], clase: string, f: number, luz: string, sombra: string, opacidad: number) {
  let out = ''
  for (let i = 1; i < pts.length - 1; i++) {
    const [izq, cima, der] = [pts[i - 1]!, pts[i]!, pts[i + 1]!]
    if (!(cima[1] < izq[1] && cima[1] < der[1])) continue
    const borde: P[] = []
    for (let j = 1; j < 6; j++) {
      const base = lerp(izq, der, j / 6)
      const alto = Math.abs(cima[1] - base[1]) * (j % 2 ? 0.28 : 0.1)
      borde.push([base[0], base[1] - alto])
    }
    const medio = borde[2]!
    out += `<g class="${clase}" style="transform-origin:${cima[0]}px ${cima[1]}px;transform:scale(${f.toFixed(4)})">`
    out += `<path d="M${xy(cima)}L${xy(izq)}L${borde.map(xy).join('L')}L${xy(der)}Z" fill="${luz}" fill-opacity="${opacidad}"/>`
    out += `<path d="M${xy(cima)}L${xy(izq)}L${borde.slice(0, 3).map(xy).join('L')}L${xy(medio)}Z" fill="${sombra}" fill-opacity="${opacidad * 0.55}"/></g>`
  }
  return out
}

const ESQUINA = esquina('ind', 190)

const K_AURORA = 40 / 9

const unidadC = (v: number | null) => Math.min(1, Math.max(0, (v ?? 3) / 100))
const luzDe = (v: number | null) => (v === null ? 1 : Math.min(1, Math.max(0, 1 - v / 100)))
const nivelCapa = [
  (c: number) => 0.12 + c * 0.76,
  (c: number) => 0.04 + Math.pow(c, 1.1) * 0.74,
  (c: number) => Math.max(0, c - 0.3),
]
const escala = (f: number) => (f <= 0.02 ? 0 : f)
const CAPAS = [
  { pts: LEJANA, luz: '#dfe3f0', sombra: '#8e95b3', op: 0.85 },
  { pts: MEDIA, luz: '#c4c9dc', sombra: '#7c829c', op: 0.7 },
  { pts: CERCANA, luz: '#9ba1b8', sombra: '#5d6278', op: 0.55 },
]
const SILUETAS = [
  silueta(LEJANA, '#2d2853', '#a7a6d6', 0.45),
  silueta(MEDIA, '#1a1830', '#6f6d99', 0.35),
  silueta(CERCANA, '#0c0c18', '#4a4a6a', 0.3),
]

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

  const montanas = CAPAS.map((capa, i) => {
    const f = escala(nivelCapa[i]!(c))
    const fA = escala(nivelCapa[i]!(cA))
    const anima = fA !== f
    if (anima) reglas.push(muestra(`xc${i}`, p => `transform:scale(${escala(nivelCapa[i]!(mezcla(cA, c, p))).toFixed(4)})`))
    return SILUETAS[i]! + (f > 0 || fA > 0 ? gorros(capa.pts, anima ? `xc${i}` : '', f, capa.luz, capa.sombra, capa.op) : '')
  }).join('')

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
  const evento =
    ev === 'fugaz' ? fugaz(1150, 130, 0.2)
    : ev === 'cometa' ? fugaz(1150, 120, 0.1) + fugaz(900, 200, 0.6) + fugaz(1350, 250, 1.1)
    : ev === 'rayo' ? `<rect class="fl" style="animation-delay:${retraso()}" width="1600" height="1000" fill="#c9d4ff"/><polyline class="ra" style="animation-delay:${retraso()}" points="520,330 495,450 530,450 480,600" fill="none" stroke="#f2f5ff" stroke-width="3" stroke-linejoin="round"/>`
    : ''

  const opNieve = (v: number) => Math.min(1, Math.max(0, (v - 0.08) * 400)).toFixed(3)
  if (cA !== c) reglas.push(pasoC('xd', `d:path("${nieveDe(cA)}")`), muestra('xn', p => `opacity:${opNieve(mezcla(cA, c, p))}`, 20))
  const nieveLetrero = Math.max(c, cA) > 0.07 ? `<g class="xn" opacity="${opNieve(c)}"><path class="xd" d="${nieveDe(c)}" fill="#e3e6f1" fill-opacity=".92"/></g>` : ''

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
  const letrero = `<g class="ind">
<rect x="58" y="96" width="11" height="400" fill="#3a2414"/><rect x="177" y="96" width="11" height="400" fill="#3a2414"/>
${fila(0, etq.contexto, valorTexto(0, s.contexto, s.contextoTxt, 0, fundeC))}${fila(52, etq.limite, valorTexto(52, s.limite, s.limiteTxt, 1, fundeL))}
${nieveLetrero}
</g>`

  if (luzA !== luz) reglas.push(pasoL('xm', `transform:translateX(${(88 * (luz - luzA)).toFixed(2)}px)`), pasoL('xh', `opacity:${(0.25 + 0.75 * luzA).toFixed(4)}`))
  const opAurora = (w: number) => (0.16 + 0.14 * w) / 0.3
  if (hayTrabajo) reglas.push(pasoT('xa', `opacity:${opAurora(w0).toFixed(4)}`))

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a16"/><stop offset=".55" stop-color="#141a35"/><stop offset=".85" stop-color="#3a2a4f"/><stop offset="1" stop-color="#6b3d4f"/></linearGradient>
<radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f6ecd2"/><stop offset="1" stop-color="#f6ecd2" stop-opacity="0"/></radialGradient>
<mask id="fase"><rect width="1600" height="1000" fill="#000"/><circle cx="1330" cy="170" r="44" fill="#fff"/><circle class="xm" cx="${(1330 - 88 * luz).toFixed(1)}" cy="170" r="46" fill="#000"/></mask>
<linearGradient id="au" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5fd3b0" stop-opacity="0"/><stop offset=".5" stop-color="#5fd3b0" stop-opacity=".3"/><stop offset="1" stop-color="#8b7ae6" stop-opacity="0"/></linearGradient>
<linearGradient id="fzg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e472b"/><stop offset="1" stop-color="#4f311c"/></linearGradient>
</defs><style>
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.au{animation:au 40s ease-in-out infinite alternate}@keyframes au{from{transform:translateX(-140px)}to{transform:translateX(140px)}}
.co{fill:#fff;opacity:.85;animation-name:co;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes co{to{transform:translate(var(--dx),1060px)}}
.fz{opacity:0;animation:fz 1.6s ease-out 1 forwards}@keyframes fz{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(-460px,240px)}}
.fl{opacity:0;animation:fl 1.4s 1}@keyframes fl{0%{opacity:0}10%{opacity:.18}20%{opacity:0}35%{opacity:.12}50%,100%{opacity:0}}
.ra{opacity:0;animation:ra 1.4s 1}@keyframes ra{0%{opacity:0}10%{opacity:1}20%{opacity:0}35%{opacity:.8}50%,100%{opacity:0}}
.et{font-family:'Segoe UI',system-ui,sans-serif;font-size:14px;letter-spacing:1.5px;fill:#e6cfa6}.va{font-family:'Segoe UI',system-ui,sans-serif;font-size:24px;font-weight:700;fill:#fff3da;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
<g class="xa" opacity="${opAurora(w1).toFixed(4)}"><g class="au" style="${fase(80, K_AURORA, 0, 2)}"><path d="M-200 300C200 200 600 360 1000 250S1600 220 1800 300L1800 380C1400 320 1000 420 600 360S0 330-200 380Z" fill="url(#au)"/></g></g>
${estrellas}${evento}
<circle class="xh" cx="1330" cy="170" r="120" fill="url(#halo)" opacity="${(0.25 + 0.75 * luz).toFixed(4)}"/><circle cx="1330" cy="170" r="44" fill="#262a40"/><circle cx="1330" cy="170" r="44" fill="#f6ecd2" mask="url(#fase)"/>
${montanas}${coposHtml}${letrero}
</svg>`
}
