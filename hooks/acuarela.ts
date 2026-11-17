import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, type Estado } from './comun.ts'

const { r, n } = azar(4271)

type V = [number, number]
const q = (v: number) => +v.toFixed(1)
const pt = ([x, y]: V, e = false) => (e ? `${Math.round(x)} ${Math.round(y)}` : `${q(x)} ${q(y)}`)
const sm = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function suave(p: V[], e: boolean) {
  const k = p.length
  let d = `M${pt(p[0]!, e)}`
  for (let i = 0; i < k; i++) {
    const [a, b, c, f] = [p[(i - 1 + k) % k]!, p[i]!, p[(i + 1) % k]!, p[(i + 2) % k]!]
    d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], e)} ${pt([c[0] - (f[0] - b[0]) / 6, c[1] - (f[1] - b[1]) / 6], e)} ${pt(c, e)}`
  }
  return d + 'Z'
}

function mancha(cx: number, cy: number, rx: number, ry: number, rot: number, jit = 0.22, k = 12, dedos = 0) {
  const [co, si] = [Math.cos(rot), Math.sin(rot)]
  return suave(
    Array.from({ length: k }, (_, i): V => {
      const a = (2 * Math.PI * (i + (r() - 0.5) * 0.35)) / k
      const f = (1 + (r() - 0.5) * 2 * jit) * (r() < dedos ? 1.2 : 1)
      const [x, y] = [rx * f * Math.cos(a), ry * f * Math.sin(a)]
      return [cx + x * co - y * si, cy + x * si + y * co]
    }),
    Math.min(rx, ry) > 24,
  )
}

const motas = (R: number, k: number) =>
  Array.from({ length: k }, () => {
    const [a, d] = [r() * 2 * Math.PI, Math.sqrt(r()) * R]
    return `M${q(d * Math.cos(a))} ${q(d * Math.sin(a) * 0.88)}h0`
  }).join('')

const BASE = ['#46cbb8', '#5d80f2', '#ee6a9a', '#f0bf4f', '#a47cf2', '#f08a4e', '#3dbd86', '#4a5fd8']
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const hex = (v: number[]) => '#' + v.map(x => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('')
const seca = (h: string, d: number) => {
  const c = rgb(h)
  const y = 0.3 * c[0]! + 0.59 * c[1]! + 0.11 * c[2]!
  return hex(c.map(x => (x + (y - x) * d) * (1 - 0.32 * d)))
}
const aclara = (h: string, k: number) => hex(rgb(h).map(x => x + (255 - x) * k))
const secado = (L: number) => 0.86 * L ** 1.15

const DATOS: [number, number, number, number, number, number][] = [
  [270, 250, 165, 0, 0, 1],
  [1372, 228, 150, 2, 0, 1],
  [1338, 790, 165, 4, 0.02, 1],
  [128, 655, 135, 3, 0.1, 0.95],
  [1505, 515, 145, 1, 0.15, 0.95],
  [535, 150, 140, 5, 0.22, 0.55],
  [1110, 118, 135, 6, 0.28, 0.6],
  [440, 780, 120, 2, 0.35, 0.6],
  [1215, 955, 150, 3, 0.42, 0.7],
  [58, 330, 135, 4, 0.5, 0.95],
  [800, 60, 200, 7, 0.56, 0.42],
  [690, 560, 230, 0, 0.64, 0.26],
  [1010, 420, 200, 2, 0.72, 0.26],
  [1478, 362, 115, 5, 0.78, 0.9],
  [60, 70, 150, 1, 0.85, 0.85],
]

const FLORES = DATOS.map(([x, y, R, c, t, k]) => {
  const rot = r() * Math.PI
  const h = BASE[c]!
  const [ox, oy] = [n(-0.25, 0.25) * R, n(-0.25, 0.25) * R]
  const [ba, bd] = [r() * 2 * Math.PI, R * n(0.42, 0.6)]
  const cuerpo = mancha(0, 0, R, R * 0.86, rot, 0.2, 14, 0.2)
  const gotas = Array.from({ length: 3 }, () => {
    const [a, d, rr] = [r() * 2 * Math.PI, R * n(1.08, 1.42), n(3, 9)]
    return `<ellipse cx="${Math.round(d * Math.cos(a))}" cy="${Math.round(d * Math.sin(a) * 0.9)}" rx="${rr}" ry="${q(rr * n(0.7, 0.95))}"/>`
  }).join('')
  const html =
    `<path d="${cuerpo}" fill="url(#b${c})" stroke="${aclara(h, 0.45)}" stroke-opacity=".3" stroke-width="1.3" stroke-dasharray="${n(90, 200)} ${n(10, 40)} ${n(40, 110)} ${n(20, 60)}"/>` +
    `<path d="${mancha(ox, oy, R * 0.72, R * 0.6, rot + n(-0.6, 0.6), 0.22, 12, 0.15)}" fill="url(#g${c})" stroke="${h}" stroke-opacity=".34" stroke-width="2.4" stroke-dasharray="${n(60, 140)} ${n(40, 120)} ${n(20, 70)} ${n(60, 160)}"/>` +
    `<path d="${mancha(bd * Math.cos(ba), bd * Math.sin(ba) * 0.85, R * 0.3, R * 0.24, r() * 3, 0.12, 18, 0.35)}" fill="#10101a" fill-opacity=".2" stroke="${aclara(h, 0.3)}" stroke-opacity=".4" stroke-width="1.6"/>` +
    `<path d="${motas(R * 0.85, 11)}" stroke="${h}" stroke-opacity=".5" stroke-width="1.8" stroke-linecap="round"/><path d="${motas(R * 0.8, 7)}" stroke="${aclara(h, 0.5)}" stroke-opacity=".35" stroke-width="1.3" stroke-linecap="round"/>` +
    `<g fill="${h}" fill-opacity=".5">${gotas}</g>`
  return { x, y, c, t, k, D: n(16, 28), d: n(0, 30), halo: mancha(0, 0, R * 1.34, R * 1.16, rot, 0.14, 10), html }
})

const fuera = (x: number, y: number) => (x > 195 && x < 470 && y > 380 && y < 610) || (x > 1180 && x < 1400 && y > 230 && y < 650) || (x < 340 && y > 660)
const GOTAS: { x: number; y: number; c: number; dur: number; d: number; cuerpo: string; flor: string }[] = []
while (GOTAS.length < 13) {
  const [x, y] = [r() < 0.5 ? n(150, 430) : n(1170, 1450), n(190, 820)]
  if (fuera(x, y)) continue
  const R = n(18, 34)
  GOTAS.push({ x, y, c: Math.floor(r() * 7), dur: n(11, 18), d: n(0, 18), cuerpo: mancha(0, 0, R, R * 0.88, r() * 3, 0.2, 11, 0.2), flor: mancha(n(-5, 5), n(-5, 5), R * 0.45, R * 0.4, r() * 3, 0.3, 12) })
}

const BRILLOS = [
  mancha(260, 300, 230, 150, 0.3, 0.12, 10),
  mancha(1400, 470, 170, 250, -0.2, 0.12, 10),
  mancha(1230, 840, 220, 120, 0.1, 0.12, 10),
]

const MOTEADO = [
  [220, 200, 380, 260], [1380, 260, 360, 280], [1300, 820, 420, 240], [180, 760, 340, 260], [800, 500, 520, 380], [820, 950, 500, 160],
].map(([x, y, rx, ry]) => `<path d="${mancha(x!, y!, rx!, ry!, r() * 3, 0.15, 10)}" fill="url(#mo)"/>`).join('')
const FIBRAS = Array.from({ length: 46 }, () => {
  const [x, y, a, l] = [n(0, 1600), n(0, 1000), r() * Math.PI, n(18, 70)]
  const [dx, dy] = [Math.cos(a) * l, Math.sin(a) * l]
  return `M${q(x)} ${q(y)}q${q(dx / 2 + n(-8, 8))} ${q(dy / 2 + n(-8, 8))} ${q(dx)} ${q(dy)}`
}).join('')

const PALETA: V = [330, 486]
const POZOS = [0, 1, 2, 3, 4, 5].map(k => {
  const [cx, cy] = [-68 + (k % 3) * 68, -31 + Math.floor(k / 3) * 62]
  return { cx, cy, c: k, pastilla: mancha(0, 0, 21, 17, r(), 0.12, 9), seco: mancha(0, 0, 24, 19, r(), 0.12, 9) }
})

const JARRA: V = [1298, 604]
const PINCEL = `<path d="M-6 -88C-7.5 -150 -5 -250 -3 -352Q0 -357 3 -352C5 -250 7.5 -150 6 -88Z" fill="url(#mango)"/><path d="M-2.5 -96C-3.5 -170 -2 -260 -1 -340" stroke="#f3c9b8" stroke-opacity=".35" stroke-width="1.4" fill="none"/>
<path d="M-7 -48L-6 -90H6L7 -48Z" fill="url(#virola)"/><path d="M-6.6 -58H6.6M-6.3 -80H6.3" stroke="#3a3c48" stroke-width="1.2"/>
<path d="M0 0C-5 -10-8.5-30-7-48H7C8.5-30 5-10 0 0Z" fill="#2a2433"/><path d="M0 0C-3 -7-5 -16-5 -24C-2 -20 2 -20 5 -24C5 -16 3 -7 0 0Z" fill="#7fd1c4" fill-opacity=".75"/>`

const TRAZO_P: V[] = [[1150, 314], [1196, 266], [1252, 236], [1300, 222], [1348, 226], [1394, 240], [1436, 274]]
const LAVADO = TRAZO_P.map(([x, y], i) => {
  const [a, b] = [TRAZO_P[Math.max(0, i - 1)]!, TRAZO_P[Math.min(TRAZO_P.length - 1, i + 1)]!]
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
  return { x, y, c: [3, 5, 2, 4, 1, 0, 6][i]!, cuerpo: mancha(0, 0, 60, 32, ang, 0.22, 12, 0.15), flor: mancha(n(-14, 14), n(-6, 6), 26, 14, ang, 0.3, 12) }
})
const SALPICADURA = Array.from({ length: 14 }, () => {
  const a = n(-1.4, 1.1)
  const d = n(30, 150)
  return { dx: q(Math.cos(a) * d), dy: q(Math.sin(a) * d * 0.8), r: n(2, 6.5), c: Math.floor(r() * 7) }
})

const MANCHA_ROJA = {
  cuerpo: mancha(40, 40, 175, 105, 0.25, 0.2, 15, 0.22),
  lado: mancha(-60, -14, 85, 55, -0.4, 0.28, 11),
  dedo: mancha(178, 118, 70, 28, 0.6, 0.3, 9),
  flor: mancha(16, 26, 74, 50, 1, 0.36, 16),
  motas: motas(120, 16),
}
const SALPICA_ROJA = Array.from({ length: 8 }, () => {
  const a = n(-Math.PI, 0.4)
  return { dx: q(Math.cos(a) * n(30, 90)), dy: q(Math.sin(a) * n(14, 40)), r: n(2, 5) }
})

const CAIDA = mancha(0, 0, 46, 40, 0.4, 0.2, 13, 0.2)
const CAIDA_FLOR = mancha(6, -4, 20, 17, 1.2, 0.32, 14)

const TRAZO_IND = (() => {
  const arriba = Array.from({ length: 9 }, (_, i): V => [i * 25, n(-1.5, 2)])
  const abajo = Array.from({ length: 9 }, (_, i): V => [200 - i * 25, 15 + n(-2, 1.5)])
  return `M0 2${arriba.map(([x, y]) => `L${x} ${y}`).join('')}L204 4L206 8L202 13${abajo.map(([x, y]) => `L${x} ${y}`).join('')}L-2 12L-3 6Z`
})()

const FLORES_DEFS = BASE.map(
  (h, i) =>
    `<radialGradient id="b${i}" fx=".42" fy=".4"><stop offset="0" stop-color="${h}" stop-opacity=".08"/><stop offset=".55" stop-color="${h}" stop-opacity=".17"/><stop offset=".85" stop-color="${h}" stop-opacity=".3"/><stop offset=".97" stop-color="${h}" stop-opacity=".46"/><stop offset="1" stop-color="${h}" stop-opacity=".16"/></radialGradient>` +
    `<radialGradient id="g${i}" fx=".55" fy=".5"><stop offset="0" stop-color="${h}" stop-opacity=".12"/><stop offset=".7" stop-color="${h}" stop-opacity=".2"/><stop offset=".95" stop-color="${h}" stop-opacity=".34"/><stop offset="1" stop-color="${h}" stop-opacity=".1"/></radialGradient>` +
    `<radialGradient id="h${i}"><stop offset="0" stop-color="${h}" stop-opacity=".14"/><stop offset=".48" stop-color="${h}" stop-opacity=".12"/><stop offset=".7" stop-color="${h}" stop-opacity="0"/></radialGradient>`,
).join('')

const K_TRABAJO = 3
const ESQUINA = esquina('ind', 132)

const visible = (t: number, c: number) => sm(c, t - 0.03, t + 0.04)
const tamano = (t: number, c: number) => (c <= t - 0.03 ? 0 : 0.2 + 0.95 * sm(c, t, t + 0.45))

const TINTE_ROSA = mancha(-14, -72, 30, 16, 0.3, 0.3, 9)
const TINTE_AZUL = mancha(18, -36, 26, 13, -0.2, 0.3, 9)
const FONDO_IND = mancha(140, 50, 210, 92, 0.05, 0.1, 10)

export function acuarela(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoT = pasada(s.trabajoMs, ahoraMs)
  const muestra = muestreada(s.contextoMs, ahoraMs)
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

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const mueveCtx = c !== cA
  const L = unidad(s.limite, 0)
  const LA = unidad(antesL, 0)
  const mueveLim = L !== LA

  const capaFlores = FLORES.map((f, i) => {
    const v = visible(f.t, c)
    if (Math.max(v, visible(f.t, cA)) <= 0) return ''
    const dentro = `<g class="br" style="${fase(f.D, K_TRABAJO, f.d, 2)}"><path class="hp" style="${fase(f.D * 0.63, K_TRABAJO, f.d + 3, 2)}" d="${f.halo}" fill="url(#h${f.c})"/>${f.html}</g>`
    return `<g transform="translate(${f.x} ${f.y})" opacity="${f.k}"><g${mueveCtx ? ` class="xb${i}"` : ''} style="transform:scale(${tamano(f.t, c).toFixed(4)})" opacity="${v.toFixed(3)}">${dentro}</g></g>`
  }).join('')

  if (mueveCtx)
    FLORES.forEach((f, i) => {
      if (Math.max(visible(f.t, c), visible(f.t, cA)) > 0) reglas.push(muestra(`xb${i}`, p => `transform:scale(${tamano(f.t, mezcla(cA, c, p)).toFixed(4)});opacity:${visible(f.t, mezcla(cA, c, p)).toFixed(3)}`, 6))
    })

  const tintas = (l: number) => BASE.map(b => seca(b, secado(l)))
  const gradientes = (col: string[], suf: string) =>
    col
      .map(
        (h, i) =>
          `<radialGradient id="d${i}${suf}" fx=".44" fy=".42"><stop offset="0" stop-color="${h}" stop-opacity=".2"/><stop offset=".55" stop-color="${h}" stop-opacity=".36"/><stop offset=".92" stop-color="${aclara(h, 0.25)}" stop-opacity=".8"/><stop offset="1" stop-color="${h}" stop-opacity=".35"/></radialGradient>`,
      )
      .join('')
  const col = tintas(L)
  const colA = tintas(LA)
  const defsTinta = gradientes(col, '') + (mueveLim ? gradientes(colA, 'a') : '')
  if (mueveLim) reglas.push(pasoL('xl', 'opacity:1'))

  const gota = (g: (typeof GOTAS)[number], dur: number) => {
    const pinta = (h: string, suf: string) =>
      `<path d="${g.cuerpo}" fill="url(#d${g.c}${suf})" stroke="${aclara(h, 0.4)}" stroke-opacity=".35" stroke-width="1.4"/><path d="${g.flor}" fill="url(#d${g.c}${suf})"/>`
    const viejo = mueveLim ? `<g class="xl" opacity="0">${pinta(colA[g.c]!, 'a')}</g>` : ''
    return `<g transform="translate(${g.x} ${g.y})"><g class="gt" style="${fase(dur, K_TRABAJO, g.d)}">${pinta(col[g.c]!, '')}${viejo}</g></g>`
  }
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xw" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xw', `opacity:${w0.toFixed(3)}`))
  const gotas = GOTAS.slice(0, 4).map(g => gota(g, g.dur)).join('') + (extras ? conFundido(GOTAS.slice(4).map(g => gota(g, g.dur * 0.5)).join('')) : '')
  const brillos = extras ? conFundido(BRILLOS.map((b, i) => `<g class="sh" style="${fase(26 + i * 5, K_TRABAJO, i * 7, 2)}"><path d="${b}" fill="url(#brillo)"/></g>`).join('')) : ''
  const ondas = extras ? conFundido([0, 1].map(i => `<ellipse class="on" cx="${-4 + i * 10}" cy="-118" rx="34" ry="6" style="${fase(2.6, 1, i * 1.3)}"/>`).join('')) : ''

  const P = 1 - L
  const PA = 1 - LA
  const pozos = POZOS.map(p => {
    const [a, aA] = [Math.min(1, Math.max(0, P * 6 - p.c)), Math.min(1, Math.max(0, PA * 6 - p.c))]
    const h = BASE[p.c]!
    const mueve = a !== aA
    if (mueve) reglas.push(pasoL(`xp${p.c}`, `transform:scale(${Math.sqrt(aA).toFixed(4)})`))
    const pastilla =
      Math.max(a, aA) > 0
        ? `<g${mueve ? ` class="xp${p.c}"` : ''} style="transform:scale(${Math.sqrt(a).toFixed(4)})"><path d="${p.pastilla}" fill="${h}"/><path d="${p.pastilla}" fill="url(#relieve)"/><ellipse cx="-8" cy="-7" rx="6" ry="2.6" fill="#fff" fill-opacity=".16" transform="rotate(-24 -8 -7)"/></g>`
        : ''
    return `<rect x="${p.cx - 30}" y="${p.cy - 26}" width="60" height="52" rx="10" fill="#2f2e3c"/><path d="M${p.cx - 28} ${p.cy - 18}Q${p.cx - 28} ${p.cy - 24} ${p.cx - 20} ${p.cy - 24}H${p.cx + 22}" stroke="#0e0d14" stroke-opacity=".7" stroke-width="2.5" fill="none"/>
<g transform="translate(${p.cx} ${p.cy + 2})"><path d="${p.seco}" fill="${h}" fill-opacity=".12" stroke="${h}" stroke-opacity=".4" stroke-width="1.6"/>${pastilla}</g>`
  }).join('')
  const paleta = `<g transform="translate(${PALETA[0]} ${PALETA[1]}) rotate(-7)"><rect x="-112" y="-64" width="236" height="146" rx="16" fill="#030306" opacity=".55" filter="url(#sombra)"/>
<rect x="-116" y="-72" width="232" height="144" rx="15" fill="url(#lata)" stroke="#5a586e" stroke-width="1.5"/><rect x="-108" y="-64" width="216" height="128" rx="11" fill="#1d1c26"/>${pozos}
<path d="M-102 -68C-40 -71 40 -71 102 -68" stroke="#fff" stroke-opacity=".12" stroke-width="2" fill="none" stroke-linecap="round"/></g>`

  const ret = `style="animation-delay:${retraso()}"`
  const con = (d: number) => `animation-delay:${retraso(d)}`

  const pincel = `<g transform="translate(20 -12) rotate(-21.5)">${PINCEL}</g>`
  const pincelVivo = ev === 'cometa' ? `<g class="pc" style="transform-origin:20px -12px;${con(0)}">${pincel}</g>` : pincel
  const jarra = `<g transform="translate(${JARRA[0]} ${JARRA[1]})"><g${ev === 'rayo' ? ` class="vu" style="transform-origin:-60px 0;${con(0)}"` : ''}>
<path d="M-60 -205V-8Q-60 6 0 6Q60 6 60 -8V-205Z" fill="#c6d2e6" fill-opacity=".05"/>${pincelVivo}
<path d="M-57 -118V-7Q-57 3 0 3Q57 3 57 -7V-118Z" fill="url(#agua)"/><path d="${TINTE_ROSA}" fill="#ee6a9a" fill-opacity=".16"/><path d="${TINTE_AZUL}" fill="#5d80f2" fill-opacity=".2"/>
<ellipse cx="0" cy="-118" rx="57" ry="9" fill="#9cc0d6" fill-opacity=".22" stroke="#d6e8f4" stroke-opacity=".45" stroke-width="1.2"/>${ondas}
<path d="M-60 -205V-8Q-60 6 0 6Q60 6 60 -8V-205" fill="none" stroke="#c6d2e6" stroke-opacity=".5" stroke-width="2.2"/><path d="M-56 -4Q0 12 56 -4" stroke="#c6d2e6" stroke-opacity=".3" stroke-width="5" fill="none"/>
<ellipse cx="0" cy="-205" rx="60" ry="10" fill="none" stroke="#dbe5f3" stroke-opacity=".6" stroke-width="2"/>
<path d="M-46 -190C-49 -140 -49 -70 -45 -22C-43 -60 -42 -140 -40 -190Z" fill="#fff" fill-opacity=".16"/><path d="M44 -180C46 -150 46 -110 45 -80C43 -110 42 -150 41 -180Z" fill="#fff" fill-opacity=".1"/></g></g>`
  const sombraJarra = `<ellipse cx="${JARRA[0] + 12}" cy="${JARRA[1] + 4}" rx="80" ry="15" fill="#030306" opacity=".6" filter="url(#sombra)"/>`

  let evento = ''
  let encima = ''
  let defsEvento = ''
  if (ev === 'fugaz') {
    evento = `<g transform="translate(398 646)"><g class="fb" style="${con(0.4)}"><path d="${CAIDA}" fill="url(#d0)" stroke="${aclara(col[0]!, 0.5)}" stroke-opacity=".5" stroke-width="1.6"/><path d="${CAIDA_FLOR}" fill="url(#d0)" stroke="${aclara(col[0]!, 0.5)}" stroke-opacity=".4"/></g>
<ellipse class="fs" style="${con(0.4)}" rx="22" ry="17" fill="none" stroke="#dff7f2" stroke-width="1.4"/><g class="fc" ${ret}><path d="M0 -60C1.5 -40 2.5 -24 2 -14L-2 -14C-2.5 -24 -1.5 -40 0 -60Z" fill="#bfeee6" fill-opacity=".35"/><path d="M0 -16C6 -7 10 0 10 5A10 10 0 0 1 -10 5C-10 0 -6 -7 0 -16Z" fill="#bfeee6"/><circle cx="-3" cy="3" r="2.4" fill="#fff"/></g></g>`
  } else if (ev === 'cometa') {
    defsEvento =
      BASE.slice(0, 7)
        .map(
          (h, i) =>
            `<radialGradient id="w${i}" fx=".45" fy=".42"><stop offset="0" stop-color="${h}" stop-opacity=".45"/><stop offset=".75" stop-color="${h}" stop-opacity=".7"/><stop offset=".95" stop-color="${aclara(h, 0.3)}" stop-opacity=".95"/><stop offset="1" stop-color="${h}" stop-opacity=".4"/></radialGradient>`,
        )
        .join('') + `<radialGradient id="cg"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".3"/><stop offset=".5" stop-color="#ee6a9a" stop-opacity=".12"/><stop offset="1" stop-color="#a47cf2" stop-opacity="0"/></radialGradient>`
    const lavado = LAVADO.map((l, i) => {
      const d = 0.55 + i * 0.165
      return `<g transform="translate(${l.x} ${l.y})"><g class="wa" style="animation-duration:${(2.75 - d).toFixed(3)}s;${con(d)}"><path d="${l.cuerpo}" fill="url(#w${l.c})" stroke="${aclara(BASE[l.c]!, 0.5)}" stroke-opacity=".5" stroke-width="1.6"/><path d="${l.flor}" fill="url(#w${l.c})"/></g></g>`
    }).join('')
    const salpica = SALPICADURA.map((p, j) => `<circle class="sp" cx="1436" cy="274" r="${p.r}" fill="${aclara(BASE[p.c]!, 0.15)}" style="--dx:${p.dx}px;--dy:${p.dy}px;${con(1.48 + j * 0.012)}"/>`).join('')
    evento = `<ellipse class="gl" style="${con(0.6)}" cx="1300" cy="262" rx="260" ry="130" fill="url(#cg)"/>${lavado}${salpica}`
  } else if (ev === 'rayo') {
    defsEvento = `<radialGradient id="rm" fx=".46" fy=".44"><stop offset="0" stop-color="#5e0c1a" stop-opacity=".42"/><stop offset=".7" stop-color="#761222" stop-opacity=".58"/><stop offset=".93" stop-color="#9c2334" stop-opacity=".78"/><stop offset="1" stop-color="#761222" stop-opacity=".3"/></radialGradient>
<linearGradient id="ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa9c0" stop-opacity=".6"/><stop offset=".5" stop-color="#a8384a" stop-opacity=".8"/><stop offset="1" stop-color="#9e1b2c" stop-opacity=".9"/></linearGradient>
<radialGradient id="rv" cx="1180" cy="640" r="1150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c0182c" stop-opacity=".34"/><stop offset=".5" stop-color="#8a1022" stop-opacity=".16"/><stop offset="1" stop-color="#5a0816" stop-opacity=".3"/></radialGradient>`
    const m = MANCHA_ROJA
    const salpica = SALPICA_ROJA.map(p => `<circle class="sp" r="${p.r}" fill="#b02436" style="--dx:${p.dx}px;--dy:${p.dy}px;${con(0.38)}"/>`).join('')
    evento = `<g transform="translate(1150 640)"><g class="mr" ${ret}><path d="${m.cuerpo}" fill="url(#rm)" stroke="#d64256" stroke-opacity=".5" stroke-width="2" stroke-dasharray="140 18 60 26"/><path d="${m.lado}" fill="url(#rm)"/><path d="${m.dedo}" fill="url(#rm)"/>
<path d="${m.flor}" fill="url(#rm)" stroke="#e05a6c" stroke-opacity=".4" stroke-width="1.4"/><path d="${m.motas}" stroke="#e8707e" stroke-opacity=".4" stroke-width="2.4" stroke-linecap="round"/></g>${salpica}</g>
<path class="ch" ${ret} d="M1166 406C1150 440 1144 520 1134 612L1152 612C1158 530 1166 452 1182 410Z" fill="url(#ch)"/>`
    encima = `<rect class="rv" ${ret} width="1600" height="1000" fill="url(#rv)"/>`
  }

  const mueveC = s.contexto !== null && antesC !== s.contexto
  const mueveL = s.limite !== null && antesL !== s.limite
  const f01 = (x: number | null) => Math.max(0.001, Math.min(1, (x ?? 0) / 100)).toFixed(4)
  if (mueveC) reglas.push(pasoC('xs0', `transform:scaleX(${f01(antesC)})`))
  if (mueveL) reglas.push(pasoL('xs1', `transform:scaleX(${f01(antesL)})`))
  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const fila = (y: number, etiqueta: string, v: number | null, txtAntes: number | null, i: number, mueve: boolean, funde: boolean) => {
    const cruce = funde && pct(v) !== pct(txtAntes)
    return `<text x="2" y="${y + 12}" class="ie">${etiqueta}</text>
<g transform="translate(2 ${y + 22})"><path${mueve ? ` class="xs${i}"` : ''} d="${TRAZO_IND}" fill="url(#sw${i})" style="transform-origin:0 0;transform:scaleX(${f01(v)})"/><path d="M-2 21C50 22.5 130 20 204 21.5M0 18V24M102 18.5V23.5M202 18V24" stroke="#b9b5c9" stroke-opacity=".45" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>
<text x="222" y="${y + 40}" class="iv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="222" y="${y + 40}" class="iv xo${i}" opacity="0">${pct(txtAntes)}</text>` : ''}`
  }
  const indicador = `<g class="ind"><path d="${FONDO_IND}" fill="url(#fi)"/>${fila(0, etq.contexto, s.contexto, s.contextoTxt, 0, mueveC, fundeC)}${fila(56, etq.limite, s.limite, s.limiteTxt, 1, mueveL, fundeL)}</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<radialGradient id="papel" cx="820" cy="460" r="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c1c2a"/><stop offset=".6" stop-color="#14141e"/><stop offset="1" stop-color="#0b0b11"/></radialGradient>
<radialGradient id="mo"><stop offset="0" stop-color="#2a2a40" stop-opacity=".45"/><stop offset="1" stop-color="#2a2a40" stop-opacity="0"/></radialGradient>
<radialGradient id="brillo" fx=".4" fy=".35"><stop offset="0" stop-color="#dcecff" stop-opacity=".26"/><stop offset=".5" stop-color="#b4cdf0" stop-opacity=".09"/><stop offset="1" stop-color="#b4cdf0" stop-opacity="0"/></radialGradient>
<radialGradient id="fi"><stop offset="0" stop-color="#09090e" stop-opacity=".78"/><stop offset=".7" stop-color="#09090e" stop-opacity=".5"/><stop offset="1" stop-color="#09090e" stop-opacity="0"/></radialGradient>
<radialGradient id="relieve" fx=".35" fy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
<linearGradient id="lata" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3947"/><stop offset="1" stop-color="#23222c"/></linearGradient>
<linearGradient id="agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a8cab" stop-opacity=".3"/><stop offset="1" stop-color="#34405e" stop-opacity=".55"/></linearGradient>
<linearGradient id="mango" x1="-7" y1="0" x2="7" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5c2a22"/><stop offset=".45" stop-color="#a5523d"/><stop offset="1" stop-color="#4a201a"/></linearGradient>
<linearGradient id="virola" x1="-7" y1="0" x2="7" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6c7080"/><stop offset=".4" stop-color="#e4e8f0"/><stop offset="1" stop-color="#5a5e6c"/></linearGradient>
<linearGradient id="sw0" x1="0" y1="0" x2="204" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a8ece0" stop-opacity=".9"/><stop offset=".6" stop-color="#46cbb8" stop-opacity=".75"/><stop offset="1" stop-color="#2f9e8f" stop-opacity=".9"/></linearGradient>
<linearGradient id="sw1" x1="0" y1="0" x2="204" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f7cf7a" stop-opacity=".9"/><stop offset=".6" stop-color="#ee6a9a" stop-opacity=".75"/><stop offset="1" stop-color="#c04876" stop-opacity=".9"/></linearGradient>
<filter id="grano" filterUnits="userSpaceOnUse" x="0" y="0" width="240" height="240"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .82  0 0 0 0 .84  0 0 0 0 .95  1.6 0 0 0 -.7"/></filter>
<pattern id="pg" width="240" height="240" patternUnits="userSpaceOnUse"><rect width="240" height="240" filter="url(#grano)"/></pattern>
<filter id="sombra" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
${FLORES_DEFS}${defsTinta}${defsEvento}
</defs><style>
.br{animation-name:br;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes br{from{transform:scale(.97) rotate(-1.2deg)}to{transform:scale(1.04) rotate(1.4deg)}}
.hp{animation-name:hp;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes hp{from{opacity:.55}to{opacity:1}}
.gt{opacity:0;animation-name:gt;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes gt{0%{opacity:0;transform:scale(.2)}6%{opacity:.95;transform:scale(.42)}45%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(1.1)}}
.sh{animation-name:sh;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sh{from{transform:translate(-24px,10px)}to{transform:translate(26px,-14px)}}
.on{transform-box:fill-box;transform-origin:center;fill:none;stroke:#e2f0fa;stroke-width:1.2;opacity:0;animation-name:on;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes on{0%{opacity:0;transform:scale(.2)}20%{opacity:.7}100%{opacity:0;transform:scale(1.5)}}
.fc{opacity:0;animation:fc .42s cubic-bezier(.5,0,1,.6) 1 both}@keyframes fc{0%{opacity:0;transform:translateY(-380px)}12%{opacity:1}94%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(0)}}
.fb{opacity:0;animation:fb 2.3s ease-out 1 both}@keyframes fb{0%{opacity:0;transform:scale(.15)}6%{opacity:.95;transform:scale(.38)}40%{transform:scale(.9)}70%{opacity:.85;transform:scale(1)}100%{opacity:0;transform:scale(1.04)}}
.fs{opacity:0;animation:fs .7s ease-out 1 both}@keyframes fs{0%{opacity:.9;transform:scale(.2)}100%{opacity:0;transform:scale(1.7)}}
.pc{animation:pc 2.6s ease-in-out 1 both}@keyframes pc{0%{transform:translate(0,0) rotate(0)}13%{transform:translate(-92px,-232px) rotate(4deg)}22%{transform:translate(-168px,-278px) rotate(14deg);animation-timing-function:linear}33%{transform:translate(-122px,-326px) rotate(20deg);animation-timing-function:linear}44%{transform:translate(-18px,-370px) rotate(27deg);animation-timing-function:linear}54%{transform:translate(76px,-352px) rotate(34deg)}60%{transform:translate(118px,-318px) rotate(48deg)}72%{transform:translate(20px,-262px) rotate(14deg)}86%{transform:translate(-92px,-232px) rotate(4deg)}100%{transform:translate(0,0) rotate(0)}}
.wa{opacity:0;animation:wa 1s ease-out 1 both}@keyframes wa{0%{opacity:0;transform:scale(.35)}12%{opacity:.95;transform:scale(.85)}55%{opacity:.9;transform:scale(1.04)}100%{opacity:0;transform:scale(1.1)}}
.sp{opacity:0;animation:sp 1.15s 1 both}@keyframes sp{0%{opacity:0;transform:translate(0,0) scale(.5);animation-timing-function:cubic-bezier(.2,.7,.4,1)}6%{opacity:1}28%{transform:translate(var(--dx),var(--dy)) scale(1)}72%{opacity:.95}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.3)}}
.gl{opacity:0;animation:gl 2.1s ease-out 1 both}@keyframes gl{0%{opacity:0}30%{opacity:.9}100%{opacity:0}}
.vu{animation:vu 2.6s 1 both}@keyframes vu{0%{transform:rotate(0);animation-timing-function:cubic-bezier(.3,0,.5,1)}11%{transform:rotate(-21deg);animation-timing-function:ease-in-out}19%{transform:rotate(-17deg)}28%,50%{transform:rotate(-19deg)}66%{transform:rotate(3deg);animation-timing-function:ease-out}76%{transform:rotate(-1.5deg)}86%,100%{transform:rotate(0)}}
.ch{opacity:0;transform-origin:1172px 408px;animation:ch 2.6s 1 both}@keyframes ch{0%,9%{opacity:0;transform:scaleY(.05)}16%{opacity:.9;transform:scaleY(1)}48%{opacity:.8;transform:scaleY(1)}60%,100%{opacity:0;transform:scaleY(1)}}
.mr{opacity:0;animation:mr 2.7s cubic-bezier(.2,.6,.35,1) 1 both}@keyframes mr{0%,10%{opacity:0;transform:scale(.06)}18%{opacity:.95;transform:scale(.3)}58%{opacity:.95;transform:scale(1)}80%{opacity:.8;transform:scale(1.02)}100%{opacity:0;transform:scale(1.04)}}
.rv{opacity:0;animation:rv 2.5s ease-out 1 both}@keyframes rv{0%{opacity:0}14%{opacity:1}45%{opacity:.55}100%{opacity:0}}
.ie{font:400 12.5px 'Segoe Print','Bradley Hand','Noteworthy',cursive;letter-spacing:1.6px;fill:#b9b5c9}.iv{font:700 23px 'Segoe Print','Bradley Hand','Noteworthy',cursive;fill:#f2f0f6}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#papel)"/>${MOTEADO}<path d="${FIBRAS}" stroke="#aab2d4" stroke-opacity=".07" stroke-width=".8" fill="none"/><rect width="1600" height="1000" fill="url(#pg)" opacity=".26"/>
${capaFlores}${gotas}${brillos}${evento}
${paleta}${sombraJarra}${jarra}${encima}
${indicador}
</svg>`
}
