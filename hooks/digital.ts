import { azar, enCurso, esquina, etiquetas, eventoVigente, msTrabajados, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(71)

const GLIFOS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEFｦｧｨｩ=+*:|'
const glifos = (k: number) => Array.from({ length: k }, () => GLIFOS[Math.floor(r() * GLIFOS.length)]).join('')

const ENTRE = (x: number) => Math.abs(x - 800) < 390

type Col = { x: number; t: number; g: string; D: number; d: number; f: number; y0: number; o: number }

function hilera(xMin: number, xMax: number, paso: [number, number], tam: [number, number], largo: [number, number], dur: [number, number], centro: number) {
  const out: Col[] = []
  for (let x = xMin + n(0, paso[0]); x < xMax; x += n(...paso)) {
    if (ENTRE(x) && r() > centro) continue
    out.push({ x: Math.round(x), t: Math.round(n(...tam)), g: glifos(Math.round(n(...largo))), D: n(...dur), d: n(0, 30), f: n(0.8, 1.16), y0: -n(10, 70), o: r() })
  }
  return out.sort((a, b) => a.o - b.o)
}

const LEJANAS = hilera(10, 1590, [24, 58], [12, 15], [12, 24], [15, 23], 0.8)
const MEDIAS = hilera(20, 1580, [46, 104], [17, 20], [9, 18], [10, 15], 0.4)
const CERCANAS = [...hilera(24, 430, [44, 96], [24, 30], [8, 15], [7, 10.5], 1), ...hilera(1172, 1580, [44, 96], [24, 30], [8, 15], [7, 10.5], 1)].sort((a, b) => a.o - b.o)
const EXTRAS = [...hilera(60, 470, [62, 140], [19, 27], [8, 14], [8, 12], 1), ...hilera(1130, 1560, [62, 140], [19, 27], [8, 14], [8, 12], 1)]
const QUEMADAS = [...hilera(70, 440, [70, 120], [18, 26], [7, 14], [1, 1], 1), ...hilera(1160, 1540, [70, 120], [18, 26], [7, 14], [1, 1], 1)]
  .filter(q => CERCANAS.every(c => Math.abs(c.x - q.x) > 26))
  .sort((a, b) => a.o - b.o)
  .map(c => ({ ...c, y: n(330, 760) }))
const CASCADA = hilera(10, 1590, [38, 80], [17, 27], [10, 16], [1.1, 1.4], 1).sort((a, b) => a.x - b.x).map(c => ({ ...c, dl: 0.05 + (c.x / 1600) * 1.1 + n(0, 0.08) }))
const GLITCH = [[262, 300], [345, 610], [1300, 330], [1236, 650], [1440, 470]].map(([cx, cy], i) => ({
  cx: cx!, cy: cy!, dl: i * 0.11 + n(0, 0.1),
  frag: Array.from({ length: Math.round(n(5, 8)) }, () => ({ x: Math.round(cx! + n(-95, 95)), y: Math.round(cy! + n(-120, 70)), t: Math.round(n(15, 26)), g: glifos(Math.round(n(3, 9))) })),
}))
const FUGAZ = { x: 1288, t: 24, g: glifos(18) }

const paso = (t: number) => Math.round(t * 1.12)
const columna = (c: { t: number; g: string }, sinCabeza = false) => {
  const p = paso(c.t)
  const k = c.g.length - (sinCabeza ? 0 : 1)
  return `x="${Array(k).fill(0).join(' ')}" y="${Array.from({ length: k }, (_, i) => -(k - i - (sinCabeza ? 1 : 0)) * p).join(' ')}"`
}
const trazo = (c: Col, clase: string) => `<text class="${clase}" style="font-size:${c.t}px" ${columna(c, true)}>${c.g}</text>`
const cabeza = (c: Col, clase: string, brillo: boolean) =>
  `<g class="xh">${brillo ? `<g class="xt"><circle cy="${(-c.t * 0.35).toFixed(1)}" r="${(c.t * 1.25).toFixed(1)}" fill="url(#hg)"/></g>` : ''}<text class="${clase}" style="font-size:${c.t}px" y="0">${c.g.slice(-1)}</text></g>`

const K = 2.4
const alcance = (c: number) => 400 + 760 * c
const densidad = (c: number) => 0.28 + 0.72 * c
const energia = (v: number | null) => 1 - unidad(v, 0)

const ESQUINA = esquina('ind', 92)

export function digital(s: Estado, ahoraMs: number): string {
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

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const mueveC = c !== cA
  const E = energia(s.limite)
  const Ea = energia(antesL)
  const mueveE = E !== Ea

  const frac = (t: number, D: number, k: number, extra: number) => {
    const v = t / 1000 + extra + ((k - 1) * msTrabajados(s, t)) / 1000
    return (((v / D) % 1) + 1) % 1
  }
  let q = 0
  const caida = (col: Col, clase: string, k: number, brillo: boolean, claseCabeza = 'hw') => {
    const dy = alcance(c) * col.f - col.y0
    const fr = frac(ahoraMs, col.D, k, col.d)
    let html = `<g class="dr" transform="translate(0 ${(fr * dy).toFixed(1)})" style="--dy:${dy.toFixed(1)}px;${fase(col.D, k, col.d)}">${trazo(col, clase)}${cabeza(col, claseCabeza, brillo)}</g>`
    if (mueveC) {
      const dyA = alcance(cA) * col.f - col.y0
      const fr0 = frac(s.contextoMs, col.D, k, col.d)
      const nombre = `xq${q++}`
      reglas.push(pasoC(nombre, `transform:translateY(${(fr0 * (dyA - dy)).toFixed(1)}px)`))
      html = `<g class="${nombre}">${html}</g>`
    }
    return `<g transform="translate(${col.x} ${col.y0})">${html}</g>`
  }

  const capa = (lista: Col[], clase: string, k: number, brillo: boolean, claseCabeza = 'hw') => {
    const u = unionItems(lista.length, densidad(c), densidad(cA), mueveC)
    return lista
      .slice(0, u.total)
      .map((col, i) => {
        const html = caida(col, clase, k, brillo, claseCabeza)
        return i < u.desde ? html : u.sale ? `<g class="xfo" opacity="0">${html}</g>` : `<g class="xfi">${html}</g>`
      })
      .join('')
  }
  if (mueveC) reglas.push(c < cA ? pasoC('xfo', 'opacity:1') : pasoC('xfi', 'opacity:0'))

  const extras = s.trabajando || hayTrabajo
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))
  const extrasHtml = extras ? `<g class="xe" opacity="${w1}">${EXTRAS.map(col => caida(col, 'tm', K, true)).join('')}</g>` : ''

  const opTrazo = (e: number) => 0.3 + 0.7 * e
  const opCabeza = (e: number) => 0.06 + 0.94 * e ** 0.8
  const opCima = (e: number) => 0.2 + 0.8 * e
  const opBrillo = (w: number) => 0.4 + 0.6 * w
  if (mueveE) reglas.push(pasoL('xl', `opacity:${opTrazo(Ea).toFixed(3)}`), pasoL('xh', `opacity:${opCabeza(Ea).toFixed(3)}`), pasoL('xg', `opacity:${opCima(Ea).toFixed(3)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${opBrillo(w0).toFixed(3)}`))

  const gastado = 1 - E
  const ub = unionItems(QUEMADAS.length, gastado, 1 - Ea, mueveE)
  if (ub.total > ub.desde) reglas.push(ub.sale ? pasoL('xbo', 'opacity:1') : pasoL('xbi', 'opacity:0'))
  const quemadas = QUEMADAS.slice(0, ub.total)
    .map((col, i) => {
      const html = `<g transform="translate(${col.x} ${col.y})"><text class="tq" style="font-size:${col.t}px" ${columna(col, true)}>${col.g}</text></g>`
      return i < ub.desde ? html : ub.sale ? `<g class="xbo" opacity="0">${html}</g>` : `<g class="xbi">${html}</g>`
    })
    .join('')

  const cubre = (v: number | null) => Math.round(unidad(v, 0) * 10)
  const fila = (y: number, etiqueta: string, v: number | null, antes: number | null, txtAntes: number | null, i: number, funde: boolean, paso: ReturnType<typeof pasada>) => {
    const u = unionItems(10, cubre(v) / 10, cubre(antes) / 10, cubre(v) !== cubre(antes))
    const ci = `x${i}i`, co = `x${i}o`
    if (u.total > u.desde) reglas.push(u.sale ? paso(co, 'opacity:1') : paso(ci, 'opacity:0'))
    const celda = (j: number, clase: string, extra = '') => `<rect class="${clase}" x="${160 + j * 11}" y="${y - 11}" width="8" height="12"${extra}/>`
    const llenas = Array.from({ length: u.total }, (_, j) => (j < u.desde ? celda(j, 'cl') : u.sale ? celda(j, `cl ${co}`, ' opacity="0"') : celda(j, `cl ${ci}`))).join('')
    const vacias = Array.from({ length: 10 }, (_, j) => celda(j, 'cv')).join('')
    const valor = `<text x="320" y="${y}" class="iv${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text x="320" y="${y}" class="iv xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}`
    return `<text x="16" y="${y}" class="ip">&gt;</text><text x="32" y="${y}" class="il">${etiqueta}</text>${vacias}${llenas}${valor}`
  }
  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const indicador = `<g class="ind"><rect width="340" height="92" rx="6" fill="#020a06" fill-opacity=".86" stroke="#1f6a42" stroke-opacity=".75"/>
${fila(30, etq.contexto, s.contexto, antesC, s.contextoTxt, 0, fundeC, pasoC)}${fila(56, etq.limite, s.limite, antesL, s.limiteTxt, 1, fundeL, pasoL)}
<text x="16" y="80" class="ip">&gt;</text><rect class="cu" x="32" y="69" width="9" height="13" style="${fase(1.2, 2)}"/></g>`

  const ret = `style="animation-delay:${retraso()}"`
  const caer = (col: { x: number; t: number; g: string }, clase: string, retrasoCss: string, op = 1) =>
    `<g transform="translate(${col.x} 0)"${op < 1 ? ` opacity="${op}"` : ''}><g class="${clase}" style="animation-delay:${retrasoCss}"><text class="tc" style="font-size:${col.t}px" ${columna(col)}>${col.g.slice(0, -1)}</text><circle cy="${(-col.t * 0.35).toFixed(1)}" r="${(col.t * 1.4).toFixed(1)}" fill="url(#hg)"/><text class="hw" style="font-size:${col.t}px" y="0">${col.g.slice(-1)}</text></g></g>`
  const evento =
    ev === 'fugaz'
      ? caer(FUGAZ, 'fz', retraso())
      : ev === 'cometa'
        ? `<g class="cs" ${ret}><ellipse cx="0" cy="430" rx="360" ry="520" fill="url(#cw)"/></g>${CASCADA.map(col => caer(col, 'cc', retraso(col.dl), ENTRE(col.x) ? 0.5 : 1)).join('')}`
        : ev === 'rayo'
          ? GLITCH.map(
              g =>
                `<g class="gw" style="animation-delay:${retraso(g.dl)}"><ellipse cx="${g.cx}" cy="${g.cy - 20}" rx="210" ry="190" fill="url(#rw)"/></g><g class="gl" style="animation-delay:${retraso(g.dl)}">${g.frag
                  .map(f => `<text class="tr" transform="translate(${f.x} ${f.y})" style="font-size:${f.t}px" ${columna(f, true)}>${f.g}</text>`)
                  .join('')}</g>`,
            ).join('')
          : ''
  const sacudida = ev === 'rayo' ? ` class="rv" ${ret}` : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05140c"/><stop offset=".45" stop-color="#030c07"/><stop offset="1" stop-color="#010503"/></linearGradient>
<radialGradient id="cima" cx=".5" cy="0" r=".7" gradientTransform="matrix(1 0 0 .45 0 0)"><stop offset="0" stop-color="#2fd07a" stop-opacity=".2"/><stop offset=".6" stop-color="#1a8a50" stop-opacity=".06"/><stop offset="1" stop-color="#1a8a50" stop-opacity="0"/></radialGradient>
<radialGradient id="vi" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<linearGradient id="g0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b7a52" stop-opacity="0"/><stop offset="1" stop-color="#34b277"/></linearGradient>
<linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#21b066" stop-opacity="0"/><stop offset=".6" stop-color="#2cc976" stop-opacity=".55"/><stop offset="1" stop-color="#5df09a"/></linearGradient>
<linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2cd47c" stop-opacity="0"/><stop offset=".45" stop-color="#3ee88a" stop-opacity=".75"/><stop offset="1" stop-color="#8dffbb"/></linearGradient>
<linearGradient id="gq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a948e" stop-opacity="0"/><stop offset=".55" stop-color="#97a19b" stop-opacity=".55"/><stop offset="1" stop-color="#c9d2cc" stop-opacity=".85"/></linearGradient>
<linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dffb4" stop-opacity="0"/><stop offset=".5" stop-color="#b8ffd6" stop-opacity=".7"/><stop offset="1" stop-color="#f2fff7"/></linearGradient>
<radialGradient id="hg"><stop offset="0" stop-color="#b8ffd6" stop-opacity=".55"/><stop offset=".45" stop-color="#4fe08a" stop-opacity=".18"/><stop offset="1" stop-color="#4fe08a" stop-opacity="0"/></radialGradient>
<radialGradient id="cw"><stop offset="0" stop-color="#7dffb4" stop-opacity=".1"/><stop offset="1" stop-color="#7dffb4" stop-opacity="0"/></radialGradient>
<radialGradient id="rw"><stop offset="0" stop-color="#ff3045" stop-opacity=".22"/><stop offset=".6" stop-color="#b0101e" stop-opacity=".08"/><stop offset="1" stop-color="#b0101e" stop-opacity="0"/></radialGradient>
</defs><style>
text{font-family:'MS Gothic','Hiragino Kaku Gothic ProN','Noto Sans Mono CJK JP','Consolas',monospace;text-anchor:middle}
.t0{fill:url(#g0)}.t1{fill:url(#g1)}.t2,.tm{fill:url(#g2)}.tq{fill:url(#gq)}.tc{fill:url(#gc)}.tr{fill:#ff4a5c}.hw{fill:#effff5}.h0{fill:#5fc28e}.h1{fill:#bff7d6}
.xl{opacity:${opTrazo(E).toFixed(3)}}.xh{opacity:${opCabeza(E).toFixed(3)}}.xg{opacity:${opCima(E).toFixed(3)}}.xt{opacity:${opBrillo(w1).toFixed(3)}}
.dr{animation-name:dr;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes dr{0%{transform:translateY(0);opacity:0}7%{opacity:1}78%{opacity:1}100%{transform:translateY(var(--dy));opacity:0}}
.cu{fill:#4fe08a;animation-name:cu;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes cu{0%,100%{opacity:1}50%{opacity:.15}}
.fz{opacity:0;animation:fz 1.9s linear 1 forwards}@keyframes fz{0%{opacity:0;transform:translateY(-40px)}8%{opacity:.9}70%{opacity:.9}100%{opacity:0;transform:translateY(1020px)}}
.cc{opacity:0;animation:cc 1.25s cubic-bezier(.4,0,.8,.6) 1 forwards}@keyframes cc{0%{opacity:0;transform:translateY(-60px)}10%{opacity:1}72%{opacity:1}100%{opacity:0;transform:translateY(1060px)}}
.cs{opacity:0;animation:cs 2.5s linear 1 forwards}@keyframes cs{0%{opacity:0;transform:translateX(-380px)}20%,75%{opacity:1}100%{opacity:0;transform:translateX(1980px)}}
.gl{opacity:0;animation:gl 1.5s steps(1,end) 1 forwards}@keyframes gl{0%{opacity:0}6%{opacity:.95;transform:translateX(-7px)}14%{opacity:.25;transform:translateX(5px)}20%{opacity:1;transform:translateX(0)}31%{opacity:0}38%{opacity:.8;transform:translateX(9px)}47%{opacity:.4;transform:translateX(-3px)}56%{opacity:.9;transform:translateX(0)}70%{opacity:0}78%{opacity:.5}86%,100%{opacity:0}}
.gw{opacity:0;animation:gw 1.5s ease-out 1 forwards}@keyframes gw{0%{opacity:0}8%{opacity:1}40%{opacity:.6}100%{opacity:0}}
.rv{animation:rv 1.5s steps(1,end) 1}@keyframes rv{0%{opacity:1}8%{opacity:.45}22%{opacity:.9}36%{opacity:.5}58%{opacity:1}}
.il{font:13px 'Cascadia Mono','Consolas','Menlo',monospace;letter-spacing:1px;fill:#7fdca4;text-anchor:start}.ip{font:700 13px 'Cascadia Mono','Consolas',monospace;fill:#4fe08a;text-anchor:start}
.iv{font:700 15px 'Cascadia Mono','Consolas','Menlo',monospace;fill:#e6fff0;text-anchor:end}.cl{fill:#4fe08a}.cv{fill:#0f2f1e}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#fondo)"/><rect class="xg" width="1600" height="1000" fill="url(#cima)"/>
${quemadas}
<g${sacudida}><g class="xl">${capa(LEJANAS, 't0', 1.8, false, 'h0')}${capa(MEDIAS, 't1', K, false, 'h1')}${capa(CERCANAS, 't2', K, true)}${extrasHtml}</g></g>
${evento}
<rect width="1600" height="1000" fill="url(#vi)"/>
${indicador}
</svg>`
}
