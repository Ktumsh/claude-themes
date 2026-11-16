import { azar, enCurso, esquina, etiquetas, eventoVigente, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(23)

const ESTRELLAS = Array.from({ length: 90 }, (_, i) => ({ x: n(0, 1600), y: n(10, 640), r: n(0.5, 1.6), c: i % 3, d: n(0, 9) }))
const PLANCTON = Array.from({ length: 70 }, () => ({ x: n(0, 1600), f: n(0, 1), r: n(1, 2), dur: n(4, 9), d: n(0, 9) }))
const BURBUJAS = Array.from({ length: 56 }, () => ({ x: r() < 0.5 ? n(60, 460) : n(1140, 1560), r: n(2, 6), dx: n(-30, 30), dur: n(8, 15), d: n(0, 15) }))
const CARDUMENES = [
  { f: 0.22, esc: 1.5, dur: 46, d: 0, der: true, k: 7 },
  { f: 0.5, esc: 1.9, dur: 62, d: 25, der: false, k: 6 },
  { f: 0.72, esc: 1.25, dur: 38, d: 11, der: true, k: 9 },
  { f: 0.38, esc: 1.6, dur: 54, d: 40, der: false, k: 8 },
].map(c => ({ ...c, peces: Array.from({ length: c.k }, () => ({ x: n(-60, 60), y: n(-22, 22), e: n(0.7, 1.1) })) }))
const ALGAS = [70, 120, 175, 330, 1210, 1260, 1330, 1450, 1520].map(x => ({ x, h: n(0.65, 1), dur: n(5, 9), d: n(0, 6) }))

const PEZ = 'M0 0C6-6 18-7 26 0C18 7 6 6 0 0ZM1 0L-8-6L-6 0L-8 6Z'
const DELFIN = 'M74 2C66-1 58-3 50-3C42-12 26-17 8-17C4-28-6-34-14-34C-10-26-8-19-9-15C-30-12-48-6-60 0L-78-12C-77-4-76 1-72 4C-76 8-78 13-80 20L-60 9C-40 15-14 17 10 15C14 22 22 25 26 20C24 17 23 14 24 12C38 10 50 8 58 6C64 6 70 5 74 2Z'
const COLA = 'M-12 0C-9-36-7-66-4-92C-28-104-60-108-84-126C-58-130-24-126 0-110C24-126 58-130 84-126C60-108 28-104 4-92C7-66 9-36 12 0Z'
const CUERPO = 'M-120 0C-90-22-20-30 40-22C80-16 100-8 110-4L150-26C144-10 144 10 150 26L110 4C100 8 80 16 40 22C-20 30-90 22-120 0Z'
const ALETA = 'M0 0C5-16 14-34 30-48C27-30 29-14 40 0Z'

const K_TRABAJO = 2.5

function ola(y: number, amp: number, periodo: number, fondo?: number) {
  let d = `M-${periodo * 2} ${y}`
  for (let x = -periodo * 2; x < 1600 + periodo * 2; x += periodo) d += `q${periodo / 4} ${-amp} ${periodo / 2} 0q${periodo / 4} ${amp} ${periodo / 2} 0`
  return fondo === undefined ? d : `${d}V${fondo}H-${periodo * 2}Z`
}

const angulo = (v: number | null) => -135 + 270 * (v === null ? 0 : Math.min(1, Math.max(0, v / 100)))

function manometro(cx: number, etiqueta: string, v: number | null, antes: number | null, txtAntes: number | null, i: number, mueve: boolean, fundeTexto: boolean) {
  const marcas = Array.from({ length: 11 }, (_, i) => {
    const a = ((-225 + i * 27) * Math.PI) / 180
    const [r1, r2] = i % 5 === 0 ? [40, 50] : [44, 50]
    return `M${(cx + r1 * Math.cos(a)).toFixed(1)} ${(66 + r1 * Math.sin(a)).toFixed(1)}L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(66 + r2 * Math.sin(a)).toFixed(1)}`
  }).join('')
  const roja = (a: number) => `${(cx + 47 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(66 + 47 * Math.sin((a * Math.PI) / 180)).toFixed(1)}`
  const cruce = fundeTexto && pct(v) !== pct(txtAntes)
  const aguja = mueve && angulo(v).toFixed(1) !== angulo(antes).toFixed(1)
  return `<circle cx="${cx}" cy="66" r="64" fill="url(#laton)" stroke="#3b2a0e" stroke-width="2"/><circle cx="${cx}" cy="66" r="55" fill="#06131c" stroke="#2a1d08" stroke-width="2"/>
<path d="M${roja(-9)}A47 47 0 0 1 ${roja(45)}" stroke="#e0604a" stroke-width="5" fill="none" stroke-opacity=".8"/>
<path d="${marcas}" stroke="#9fd2e6" stroke-width="2" stroke-linecap="round"/>
<text x="${cx}" y="98" class="mv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="${cx}" y="98" class="mv xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}<text x="${cx}" y="113" class="me">${etiqueta}</text>
<g${aguja ? ` class="xn${i}"` : ''} style="transform-origin:${cx}px 66px;transform:rotate(${angulo(v).toFixed(1)}deg)"><path d="M${cx - 3.2} 72L${cx} 24L${cx + 3.2} 72Z" fill="#ffd27a"/></g>
<circle cx="${cx}" cy="66" r="5" fill="url(#laton)" stroke="#3b2a0e"/>
<path d="M${cx - 40} 40A50 50 0 0 1 ${cx + 22} 22" stroke="#fff" stroke-opacity=".12" stroke-width="7" fill="none" stroke-linecap="round"/>`
}

const ESQUINA = esquina('ind', 170)

export function oceano(s: Estado, ahoraMs: number): string {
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
  const reglas: string[] = []

  const nivel = (v: number | null) => 640 - unidad(v, 3) * 400
  const W = nivel(s.contexto)
  const Wa = nivel(antesC), Wb = Math.max(W, Wa)
  const mueveW = Wa !== W
  const energia = (v: number | null) => 1 - unidad(v, 0)
  const E = energia(s.limite)
  const Ea = energia(antesL)
  const mueveE = E !== Ea

  const estrellas = ESTRELLAS.map(e => {
    const dur = [5, 7, 9][e.c]!
    return `<circle class="e" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase(dur, 1, e.d)}"/>`
  }).join('')

  const NP = PLANCTON.length
  const pl = unionItems(NP, E, Ea, mueveE)
  if (pl.total > pl.desde) reglas.push(pl.sale ? pasoL('xfo', 'opacity:1') : pasoL('xfi', 'opacity:0'))
  const yPlancton = (f: number, w: number) => w + 50 + f * (870 - w)
  const plancton = PLANCTON.slice(0, pl.total)
    .map((p, i) => {
      const y = yPlancton(p.f, W).toFixed(1)
      const nucleo = `<g class="pl" style="${fase(p.dur, 1, p.d)}"><circle cx="${p.x}" cy="${y}" r="${p.r * 5}" fill="url(#brillo)"/><circle cx="${p.x}" cy="${y}" r="${p.r}" fill="#c8fff0"/></g>`
      let html = nucleo
      if (mueveW) {
        reglas.push(pasoC(`xq${i}`, `transform:translateY(${((1 - p.f) * (Wa - W)).toFixed(2)}px)`))
        html = `<g class="xq${i}">${html}</g>`
      }
      if (i >= pl.desde) html = pl.sale ? `<g class="xfo" opacity="0">${html}</g>` : `<g class="xfi">${html}</g>`
      return html
    })
    .join('')

  const burbuja = (b: (typeof BURBUJAS)[number]) =>
    `<circle class="bu" cx="${b.x}" cy="960" r="${b.r}" style="--dx:${b.dx}px;${fase(b.dur, K_TRABAJO, b.d)}"/>`
  const extras = s.trabajando || hayTrabajo
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const burbujas = BURBUJAS.slice(0, 26).map(burbuja).join('') + (extras ? conFundido(BURBUJAS.slice(26).map(burbuja).join('')) : '')

  const cardumen = (k: (typeof CARDUMENES)[number], j: number) => {
    const y = (W + 60 + k.f * (810 - W)).toFixed(1)
    const peces = k.peces.map(p => `<path d="${PEZ}" transform="translate(${p.x} ${p.y}) scale(${p.e})"/>`).join('')
    const nado = `<g class="${k.der ? 'nd' : 'ni'}" style="${fase(k.dur, K_TRABAJO, k.d)}"><g transform="translate(0 ${y}) scale(${k.der ? k.esc : -k.esc} ${k.esc})" fill="#6fb0cf" fill-opacity=".55">${peces}</g></g>`
    if (!mueveW) return nado
    reglas.push(pasoC(`xk${j}`, `transform:translateY(${((1 - k.f) * (Wa - W)).toFixed(2)}px)`))
    return `<g class="xk${j}">${nado}</g>`
  }
  const cardumenes = CARDUMENES.slice(0, 3).map(cardumen).join('') + (extras ? conFundido(cardumen(CARDUMENES[3]!, 3)) : '')

  const alturaAlga = (w: number) => Math.min(300, (930 - w) * 0.62)
  const [hA, hAa] = [alturaAlga(W), alturaAlga(Wa)]
  const crece = hA !== hAa
  if (crece) reglas.push(pasoC('xg', `transform:scaleY(${(hAa / hA).toFixed(4)})`))
  const curva = (a: (typeof ALGAS)[number], alto: number) => {
    const h = alto * a.h
    const p: [number, number][] = [[a.x, 975], [a.x - 26, 975 - h / 3], [a.x + 26, 975 - (2 * h) / 3], [a.x + 4, 975 - h]]
    const punto = (t: number) => {
      const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
      return [0, 1].map(j => k.reduce((acc, w, i) => acc + w * p[i]![j]!, 0)) as [number, number]
    }
    const tallo = `<path d="M${p[0]!.join(' ')}C${p.slice(1).map(q => q.join(' ')).join(' ')}" fill="none" stroke="#0e3f33" stroke-width="5" stroke-linecap="round"/>`
    const hojas = (h: number, hoja: (x: number, y: number, d: string) => string) => {
      const k = Math.max(2, Math.floor(h / 34))
      return Array.from({ length: k }, (_, i) => {
        const t = 0.18 + (0.78 * i) / k
        const [x, y] = punto(t)
        const lado = i % 2 ? 1 : -1, largo = 30 - 12 * t
        return hoja(x, y, `q${lado * largo * 0.5} ${-largo * 0.55} ${lado * largo} ${-largo * 0.25}q${-lado * largo * 0.5} ${largo * 0.35} ${-lado * largo} ${largo * 0.25}Z`)
      }).join('')
    }
    return { tallo, hojas }
  }
  const algas = ALGAS.map(a => {
    const { tallo, hojas } = curva(a, hA)
    const alga = `<g class="al" style="${fase(a.dur * 2, 1, a.d, 2)}">${tallo}<g fill="#12503f">${hojas(hA * a.h, (x, y, d) => `<path d="M${x.toFixed(1)} ${y.toFixed(1)}${d}"/>`)}</g></g>`
    return crece ? `<g class="xg" style="transform-origin:${a.x}px 975px">${alga}</g>` : alga
  }).join('')

  const rayos = Array.from({ length: 6 }, (_, i) => {
    const x = 180 + i * 250
    return `<path d="M${x} 0L${x + 40} 0C${x - 10} 300 ${x - 90 + i * 30} 500 ${x - 110 + i * 30} 640L${x - 230 + i * 30} 640C${x - 160 + i * 30} 480 ${x - 40} 260 ${x} 0Z" fill="url(#rayo)"/>`
  }).join('')

  const amp = (w: number) => 6 + 4 * w
  if (hayTrabajo) reglas.push(pasoT('xs', `d:path("${ola(0, amp(w0), 220, 22)}")`), pasoT('xl', `d:path("${ola(0, amp(w0), 220)}")`))
  const opRayos = (e: number) => ((0.06 + 0.12 * e) / 0.18).toFixed(4)
  if (mueveE) reglas.push(pasoL('xr', `opacity:${opRayos(Ea)}`))
  if (mueveW) reglas.push(pasoC('xw', `transform:translateY(${Wa.toFixed(2)}px)`), pasoC('xc', `transform:scaleY(${((1010 - Wa) / (1010 - W)).toFixed(4)})`))
  const mueveC = s.contexto !== null && antesC !== s.contexto
  const mueveL = s.limite !== null && antesL !== s.limite
  if (mueveC && angulo(antesC) !== angulo(s.contexto)) reglas.push(pasoC('xn0', `transform:rotate(${angulo(antesC).toFixed(1)}deg)`))
  if (mueveL && angulo(antesL) !== angulo(s.limite)) reglas.push(pasoL('xn1', `transform:rotate(${angulo(antesL).toFixed(1)}deg)`))
  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))

  const gotas = (x: number, y: number, desfase: number) =>
    [-26, -12, 0, 14, 28].map((dx, i) => `<circle class="go" cx="${x + dx}" cy="${y}" r="${2.2 - (i % 2) * 0.6}" style="--dx:${dx * 1.6}px;animation-delay:${retraso(desfase + i * 0.04)}"/>`).join('')
  const ret = `style="animation-delay:${retraso()}"`

  const evento =
    ev === 'fugaz'
      ? `<g clip-path="url(#sobre)"><g class="dx" ${ret}><g class="dy" ${ret}><g class="dr" ${ret}><path d="${DELFIN}" fill="#3f7896" stroke="#9ed6f0" stroke-opacity=".45" stroke-width="1.5"/></g></g></g></g>${gotas(1190, 0, 0.15)}${gotas(1430, 0, 1.45)}`
      : ev === 'cometa'
        ? `<g clip-path="url(#sobre)"><g class="cb" ${ret}><path d="${COLA}" transform="translate(360 4)" fill="#2e5a74" stroke="#a6dcf5" stroke-opacity=".4" stroke-width="1.5"/></g></g><path class="cs" ${ret} d="${CUERPO}" transform="translate(360 78) scale(1.6)" fill="#010a12" filter="url(#sombra)"/>${gotas(286, -118, 0.9)}${gotas(436, -118, 1.0)}`
        : ev === 'rayo'
          ? `<rect class="ro" ${ret} y="0" width="1600" height="800" fill="#7a1424"/><g class="ti" ${ret}><path d="${ALETA}" transform="translate(0 2)" fill="#1a2c38" stroke="#b9d6e4" stroke-opacity=".5"/><path d="M40 1H150" stroke="#cfe9f5" stroke-opacity=".5" stroke-width="1.5"/><path d="${CUERPO}" transform="translate(30 40) scale(-.9 .9)" fill="#010a12" opacity=".75" filter="url(#sombra)"/></g>`
          : ''

  const posAgua = `style="transform:translateY(${W.toFixed(2)}px)"`
  const a = amp(w1)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" ><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="600" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#03060f"/><stop offset=".7" stop-color="#0a1428"/><stop offset="1" stop-color="#1a2c48"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2c48" stop-opacity="0"/><stop offset=".5" stop-color="#1a2c48" stop-opacity=".2"/><stop offset=".8" stop-color="#1a2c48" stop-opacity=".6"/><stop offset="1" stop-color="#1a2c48"/></linearGradient>
<linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#11587a"/><stop offset=".12" stop-color="#0b3f5c"/><stop offset=".55" stop-color="#062539"/><stop offset="1" stop-color="#020c16"/></linearGradient>
<linearGradient id="cresta" x1="0" y1="-6" x2="0" y2="22" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#11587a"/><stop offset=".5" stop-color="#0f5172"/><stop offset="1" stop-color="#0f5172" stop-opacity="0"/></linearGradient>
<linearGradient id="rayo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9e4ff" stop-opacity=".18"/><stop offset="1" stop-color="#a9e4ff" stop-opacity="0"/></linearGradient>
<radialGradient id="brillo"><stop offset="0" stop-color="#6fffd8" stop-opacity=".55"/><stop offset="1" stop-color="#6fffd8" stop-opacity="0"/></radialGradient>
<linearGradient id="laton" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d38c"/><stop offset=".5" stop-color="#b98a35"/><stop offset="1" stop-color="#6e4c17"/></linearGradient>
<linearGradient id="arena" x1="0" y1="900" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#123346"/><stop offset="1" stop-color="#07151f"/></linearGradient>
<filter id="difuso" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="9"/></filter><filter id="sombra" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="5"/></filter><filter id="suave" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>
<clipPath id="bajo"><rect y="2" width="1600" height="800"/></clipPath><clipPath id="sobre"><rect y="-1000" width="1600" height="1001"/></clipPath><clipPath id="cuerpo"><rect x="-440" y="8" width="2680" height="800"/></clipPath>
</defs><style>
.e{fill:#fff;animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.ol{animation:ol 9s linear infinite}.ol2{animation:ol 14s linear infinite reverse}@keyframes ol{to{transform:translateX(220px)}}
.ry{transform-origin:800px -300px;animation:ry 16s ease-in-out infinite alternate}@keyframes ry{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
.pl{animation-name:pl;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes pl{0%,100%{opacity:.25;transform:translate(0,0)}50%{opacity:1;transform:translate(6px,-10px)}}
.bu{fill:#8fd0f0;fill-opacity:.08;stroke:#a8dcff;stroke-opacity:.5;animation-name:bu;animation-timing-function:ease-in;animation-iteration-count:infinite}@keyframes bu{0%{transform:translate(0,0);opacity:0}8%{opacity:1}92%{opacity:1}100%{transform:translate(var(--dx),${(Wb - 952).toFixed(2)}px);opacity:0}}
.nd,.ni{animation-timing-function:linear;animation-iteration-count:infinite}.nd{animation-name:nd}.ni{animation-name:ni}@keyframes nd{from{transform:translateX(-200px)}to{transform:translateX(1800px)}}@keyframes ni{from{transform:translateX(1800px)}to{transform:translateX(-200px)}}
.al{transform-box:fill-box;transform-origin:50% 100%;animation-name:al;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes al{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}
.dx{animation:dx 1.7s linear 1 forwards}@keyframes dx{from{transform:translateX(1180px)}to{transform:translateX(1440px)}}
.dy{transform:translateY(70px);animation:dy 1.7s 1 forwards}@keyframes dy{0%{transform:translateY(70px);animation-timing-function:cubic-bezier(.2,.6,.4,1)}50%{transform:translateY(-120px);animation-timing-function:cubic-bezier(.6,0,.8,.4)}100%{transform:translateY(80px)}}
.dr{transform:rotate(-48deg);animation:dr 1.7s linear 1 forwards}@keyframes dr{from{transform:rotate(-48deg)}to{transform:rotate(52deg)}}
.go{fill:#cdeefc;opacity:0;animation:go .9s ease-out 1 forwards}@keyframes go{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}50%{transform:translate(calc(var(--dx)*.6),-34px)}100%{opacity:0;transform:translate(var(--dx),12px)}}
.cb{transform:translateY(150px);animation:cb 2.6s 1 forwards}@keyframes cb{0%{transform:translateY(150px);animation-timing-function:cubic-bezier(.2,.7,.3,1)}35%,55%{transform:translateY(0)}100%{transform:translateY(170px);animation-timing-function:ease-in}}
.cs{opacity:0;animation:cs 2.6s 1}@keyframes cs{20%,60%{opacity:.6}100%{opacity:0}}
.ti{transform:translateX(1600px);animation:ti 2.3s linear 1 forwards}@keyframes ti{to{transform:translateX(-300px)}}
.ro{opacity:0;animation:ro 2.3s 1}@keyframes ro{0%{opacity:0}15%{opacity:.28}60%{opacity:.14}100%{opacity:0}}
.me{font:600 9.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.4px;fill:#9fc6d6;text-anchor:middle}.mv{font:700 22px 'Segoe UI',system-ui,sans-serif;fill:#eef9ff;text-anchor:middle}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>${estrellas}
<g class="xw" ${posAgua}>
<rect x="0" y="-150" width="1600" height="150" fill="url(#bruma)"/><ellipse cx="800" cy="0" rx="900" ry="40" fill="#2a4a6e" opacity=".35" filter="url(#suave)"/>
<g class="ol2" style="${fase(14, K_TRABAJO)}"><path d="${ola(-7, 7, 220, 800)}" fill="#1b6488" opacity=".7"/></g>
<g clip-path="url(#cuerpo)"><g class="xc" style="transform-origin:0 -10px"><rect x="-440" y="-10" width="2680" height="${(1010 - W).toFixed(2)}" fill="url(#agua)"/></g></g>
<g class="ol" style="${fase(9, K_TRABAJO)}"><path class="xs" d="${ola(0, a, 220, 22)}" fill="url(#cresta)"/><path class="xl" d="${ola(0, a, 220)}" fill="none" stroke="#9fdcff" stroke-opacity=".5" stroke-width="1.6"/></g>
<g clip-path="url(#bajo)"><g class="xr" opacity="${opRayos(E)}"><g class="ry" style="${fase(32, 1, 0, 2)}" filter="url(#difuso)">${rayos}</g></g></g>
</g>
${plancton}${cardumenes}
<path d="M0 935C140 915 300 930 460 922S760 900 980 918S1340 930 1600 912V1000H0Z" fill="url(#arena)"/>
<path d="M0 935C140 915 300 930 460 922S760 900 980 918S1340 930 1600 912" fill="none" stroke="#3d7590" stroke-opacity=".35" stroke-width="2"/>
<path d="M1150 960C1165 920 1210 905 1250 915C1290 900 1330 920 1340 960ZM380 968C392 940 430 930 462 944C480 940 500 952 504 968Z" fill="#081a25"/>
${algas}${burbujas}<g class="xw" ${posAgua}>${evento}</g>
<g class="ind"><path d="M60 128C62 150 76 168 92 190M190 128C188 150 174 168 158 190" stroke="#0b0f12" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="92" y="58" width="66" height="16" rx="4" fill="url(#laton)" stroke="#3b2a0e"/>${manometro(60, etq.contexto, s.contexto, antesC, s.contextoTxt, 0, mueveC, fundeC)}${manometro(190, etq.limite, s.limite, antesL, s.limiteTxt, 1, mueveL, fundeL)}</g>
</svg>`
}
