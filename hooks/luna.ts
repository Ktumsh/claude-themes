import { azar, enCurso, esquina, etiquetas, eventoVigente, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { r } = azar(6113)
const u = (a: number, b: number) => a + r() * (b - a)
const q = Math.round
const f1 = (v: number) => +v.toFixed(1)
type P = [number, number]

const H = 640
const K = 2.6

function trazo(pts: P[], cerrar = true) {
  let d = ''
  let px = 0
  let py = 0
  const nums: number[] = []
  pts.forEach(([x, y], i) => {
    const X = q(x)
    const Y = q(y)
    if (i === 0) d = `M${X} ${Y}l`
    else if (X !== px || Y !== py) nums.push(X - px, Y - py)
    px = X
    py = Y
  })
  return d + nums.join(' ').replace(/ -/g, '-') + (cerrar ? 'Z' : '')
}

function suave(p: P[], cerrado = true) {
  const m = p.length
  const g = (i: number) => p[cerrado ? ((i % m) + m) % m : Math.min(m - 1, Math.max(0, i))]!
  let d = `M${q(g(0)[0])} ${q(g(0)[1])}`
  for (let i = 0; i < (cerrado ? m : m - 1); i++) {
    const [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    d += `C${q(p1[0] + (p2[0] - p0[0]) / 6)} ${q(p1[1] + (p2[1] - p0[1]) / 6)} ${q(p2[0] - (p3[0] - p1[0]) / 6)} ${q(p2[1] - (p3[1] - p1[1]) / 6)} ${q(p2[0])} ${q(p2[1])}`
  }
  return cerrado ? d + 'Z' : d
}

const mancha = (cx: number, cy: number, rx: number, ry: number, k = 8, desv = 0.25) =>
  suave(
    Array.from({ length: k }, (_, i): P => {
      const a = ((i + r() * 0.4) / k) * Math.PI * 2
      const f = 1 + (r() - 0.5) * 2 * desv
      return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]
    }),
  )

// Nube con base en y=0: domos elípticos de tamaño muy desigual, textura menuda encima y base con jirones.
function nube(w: number, h: number, pico: number, plano = 1) {
  const xp = w * pico
  const env = (x: number) => Math.pow(Math.max(0, 1 - ((x - xp) / (x < xp ? xp : w - xp)) ** 2), 0.7)
  const lobs: [number, number, number, number][] = []
  for (let x = w * 0.04; x < w * 0.96; ) {
    const e = env(x)
    const rr = h * (0.06 + 0.5 * r() ** 1.8) * (0.3 + 0.7 * e)
    lobs.push([x, -h * (0.08 + 0.62 * e) * u(0.8, 1.05) + rr * 0.7, rr * u(1.1, 1.9) * plano, rr])
    x += rr * u(0.5, 1.1) * plano + 4
  }
  const techo = (x: number) => lobs.reduce((m, [cx, cy, rx, ry]) => (Math.abs(x - cx) < rx ? Math.min(m, cy - ry * Math.sqrt(1 - ((x - cx) / rx) ** 2)) : m), Infinity)
  for (let i = 0; i < w / 40; i++) {
    const x = u(w * 0.06, w * 0.94)
    const t = techo(x)
    if (t === Infinity) continue
    const rr = h * u(0.03, 0.07)
    lobs.push([x, t + rr * u(0.2, 0.7), rr * u(1.2, 2), rr])
  }
  const jirones = Array.from({ length: Math.max(1, Math.round(w / 140)) }, () => ({ c: u(0.1, 0.9) * w, s: u(24, 60), a: h * u(0.03, 0.08) }))
  const [fa, fb] = [u(0, 6), u(0, 6)]
  const arriba: P[] = []
  const abajo: P[] = []
  for (let x = 3; x < w - 3; x += 5) {
    const e = env(x)
    const sup = techo(x)
    const inf = 4 * Math.sin(x / 53 + fb) + 2 * Math.sin(x / 17 + fa) + e * jirones.reduce((acc, j) => acc + j.a * Math.exp(-(((x - j.c) / j.s) ** 2)), 0) - h * 0.16 * (1 - e) ** 2
    if (sup === Infinity || inf - sup < 3) continue
    const zona = Math.max(w * 0.07, h * 0.5)
    const punta = Math.sqrt(1 - (1 - Math.min(1, x / zona, (w - x) / zona)) ** 2)
    arriba.push([x, inf - (inf - sup) * punta])
    abajo.push([x, inf])
  }
  return trazo([...arriba, ...abajo.reverse()])
}

const NUBES = [
  { w: 640, h: 118, pico: 0.42, y: 336, D: 300, ex: 210, plano: 1 },
  { w: 420, h: 78, pico: 0.62, y: 196, D: 240, ex: 40, plano: 1 },
  { w: 300, h: 54, pico: 0.5, y: 452, D: 210, ex: 150, plano: 1.2 },
  { w: 560, h: 46, pico: 0.36, y: 548, D: 270, ex: 90, plano: 1.7 },
  { w: 250, h: 46, pico: 0.3, y: 112, D: 230, ex: 95, plano: 1.4 },
  { w: 380, h: 70, pico: 0.45, y: 270, D: 220, ex: 20, plano: 1.1 },
].map((c, i) => ({ ...c, id: `n${i}`, d: nube(c.w, c.h, c.pico, c.plano) }))
const LOBULOS: [number, number, number, number][] = [
  [-226, 38, 104, 52], [-96, 50, 138, 62], [58, 46, 148, 64], [206, 36, 116, 54], [0, 64, 250, 36],
  [-160, -16, 92, 72], [-34, -36, 118, 92], [96, -26, 108, 82], [218, -6, 76, 56],
  [-84, -104, 74, 58], [28, -128, 82, 62], [128, -92, 68, 52], [-184, -58, 58, 44],
]
const NUBARRON = LOBULOS.map(([x, y, a, b]) => mancha(x, y, a, b, 10, 0.12)).join('')
const AURA = LOBULOS.slice(5).map(([x, y, a, b]) => mancha(x, y, a, b, 10, 0.12)).join('')
const LUCES = LOBULOS.slice(5).map(([x, y, a, b]) => mancha(x + a * 0.1, y - b * 0.5, a * 0.6, b * 0.32, 8, 0.2)).join('')
const JIRONES = [[-170, 92, 70, 14], [-20, 100, 110, 16], [150, 90, 80, 13]].map(([x, y, a, b]) => mancha(x!, y!, a!, b!, 9, 0.3)).join('')

const SIERRA = (() => {
  const pts: P[] = []
  for (let x = -20; x <= 1630; x += 14) {
    const h = 22 + 16 * Math.sin(x / 190 + 0.4) + 10 * Math.sin(x / 71 + 2.2) + 4 * Math.sin(x / 29) + 52 * Math.exp(-(((x - 380) / 240) ** 2)) + 30 * Math.exp(-(((x - 980) / 180) ** 2)) - 26 * Math.exp(-(((x - 1300) / 170) ** 2))
    pts.push([x, 606 - h + u(-2, 2)])
  }
  return `${suave(pts, false)}V${H + 2}H-20Z`
})()

const ORILLA = (() => {
  const suelo = (x: number) => H - 5 - 30 * Math.exp(-(((x - 120) / 200) ** 2)) - 22 * Math.exp(-(((x - 1590) / 170) ** 2)) - 3 * Math.sin(x / 71 + 1.3) - 2 * Math.sin(x / 23)
  const arb: { x: number; h: number; w: number; pino: boolean }[] = []
  for (let x = -20; x < 1630; ) {
    const bosque = Math.min(1, Math.exp(-(((x - 150) / 280) ** 2)) + Math.exp(-(((x - 1560) / 230) ** 2)) + 0.4 * Math.exp(-(((x - 860) / 90) ** 2)))
    if (r() < 0.12 + bosque) arb.push({ x, h: u(5, 11) + 18 * bosque * r(), w: u(3.5, 7), pino: r() < 0.25 + 0.7 * bosque })
    x += u(3, 8) + 40 * (1 - bosque) * r()
  }
  const pts: P[] = []
  for (let x = -10; x <= 1610; x += 3) {
    let y = suelo(x)
    for (const a of arb) {
      const t = Math.abs(x - a.x) / a.w
      if (t < 1) y = Math.min(y, suelo(a.x) - (a.pino ? a.h * (1 - t) ** 1.1 : a.h * 0.7 * Math.sqrt(1 - t * t)))
    }
    pts.push([x, y])
  }
  return trazo([...pts, [1610, H + 1], [-10, H + 1]])
})()

const MARES = [mancha(-18, -14, 15, 11, 8, 0.3), mancha(10, 8, 12, 9, 8, 0.3), mancha(20, -20, 7, 5, 7, 0.3), mancha(-22, 18, 8, 6, 7, 0.3)].join('')
const NIEBLA = [mancha(330, 636, 300, 9, 10, 0.3), mancha(1180, 640, 260, 7, 9, 0.3), mancha(760, 650, 200, 6, 8, 0.3)].join('')

const ESTRELLAS = Array.from({ length: 12 }, () => '')
for (let i = 0; i < 110; i++) {
  const [x, y, e] = [f1(u(0, 1600)), f1(600 * r() ** 1.3), f1(u(0.5, 1.6))]
  ESTRELLAS[i % 12] += `M${f1(x - e)} ${y}a${e} ${e} 0 1 0 ${f1(2 * e)} 0a${e} ${e} 0 1 0 ${f1(-2 * e)} 0`
}

const brillos = (k: number, ancho: number) =>
  [0, 1, 2].map(g =>
    Array.from({ length: k }, () => {
      const t = r()
      const y = 360 * t ** 1.35 + 3
      const media = 5 + ancho * t
      const x = u(-media, media) * (r() < 0.6 ? 0.55 : 1)
      const w = (3 + 30 * t) * u(0.5, 1.3)
      const h = 0.8 + 1.4 * t
      return `M${f1(x - w / 2)} ${f1(y)}q${f1(w / 2)} ${f1(-h)} ${f1(w)} 0q${f1(-w / 2)} ${f1(h)} ${f1(-w)} 0Z`
    }).join(''),
  )
const BRILLOS = brillos(26, 66)
const BRILLOS_EXTRA = brillos(10, 80).join('')

const VETAS = Array.from({ length: 34 }, () => {
  const t = r() ** 1.5
  const y = H + 4 + 350 * t
  const x = u(-40, 1600)
  const w = u(40, 240) * (1 - 0.5 * t)
  return `M${q(x)} ${f1(y)}q${q(w / 2)} ${f1(-0.6 - t)} ${q(w)} 0q${q(-w / 2)} ${f1(0.6 + t)} ${q(-w)} 0Z`
}).join('')

const lejos = (x: number) => x < 420 || x > 1190
const ONDAS = Array.from({ length: 9 }, () => {
  let x = u(60, 1560)
  while (!lejos(x)) x = u(60, 1560)
  const y = u(686, 880)
  const s = 0.6 + ((y - 680) / 200) * 0.7
  return { x: q(x), y: q(y), rx: q(36 * s), ry: f1(7 * s), D: f1(u(4.5, 7)), ex: f1(u(0, 7)) }
})

const petalo = (a: number, L: number, W: number, k: number) => {
  const rad = (a * Math.PI) / 180
  const [tx, ty] = [Math.cos(rad) * L, Math.sin(rad) * L * k]
  const l = Math.hypot(tx, ty) || 1
  const [px, py] = [(-ty / l) * W, (tx / l) * W]
  return `M0 0Q${f1(tx / 2 + px)} ${f1(ty / 2 + py)} ${f1(tx)} ${f1(ty)}Q${f1(tx / 2 - px)} ${f1(ty / 2 - py)} 0 0Z`
}
const FLOR =
  `<path d="${[-172, -150, -127, -103, -79, -55, -31, -9].map(a => petalo(a, 17, 4.6, 0.6)).join('')}" fill="#aaa6d2"/>` +
  `<path d="${[-138, -114, -90, -66, -42].map(a => petalo(a, 14, 4.2, 1)).join('')}" fill="#e2e0f6"/>` +
  `<path d="${[168, 142, 116, 90, 64, 38, 12].map(a => petalo(a, 16, 5, 0.32)).join('')}" fill="#f8f7ff"/>` +
  `<ellipse cy="-3" rx="4" ry="2.2" fill="#f0c968"/>`
const BOTON =
  `<path d="M0 1C-5-1-5.5-9 0-18C5.5-9 5-1 0 1Z" fill="#6c5a80"/><path d="M0 1C3-2 4-9 0-18C4.5-9 4.5-2 0 1Z" fill="#a693bd" fill-opacity=".7"/>` +
  `<path d="M0 1C-5 0-7-6-6-11C-3-6-1-3 0 1ZM0 1C5 0 7-6 6-11C3-6 1-3 0 1Z" fill="#1d3a2c"/>`

const NINFEAS = ([[326, 768], [1398, 746], [382, 744], [1214, 778], [1366, 794], [1240, 726], [1462, 772], [1528, 742]] as P[]).map(([x, y]) => {
  const s = f1(0.95 + ((y - 720) / 80) * 0.4)
  const a = u(0, Math.PI * 2)
  const [rx, ry] = [27, 7.5]
  const pt = (b: number) => `${f1(rx * Math.cos(b))} ${f1(ry * Math.sin(b))}`
  const hoja = `M0 0L${pt(a + 0.42)}A${rx} ${ry} 0 1 1 ${pt(a)}Z`
  const [dx, dy] = [u(22, 32) * (r() < 0.5 ? -1 : 1), u(-4, 5)]
  return { x, y, s, hoja, extra: `<ellipse cx="${f1(dx)}" cy="${f1(dy)}" rx="${f1(rx * 0.62)}" ry="${f1(ry * 0.6)}"/>`, ex: f1(u(0, 6)) }
})

function juncal(x0: number, x1: number, k: number, hMin: number, hMax: number, grupos: number) {
  return Array.from({ length: grupos }, (_, g) => {
    const [a, b] = [x0 + ((x1 - x0) * g) / grupos, x0 + ((x1 - x0) * (g + 1)) / grupos]
    let hojas = ''
    let tallos = ''
    let cabezas = ''
    for (let i = 0; i < k; i++) {
      const x = u(a, b)
      const base = 1012 + u(0, 16)
      const h = u(hMin, hMax) * (0.55 + 0.45 * r())
      const w = u(6, 13)
      const lean = h * u(-0.05, 0.22) + u(-10, 10)
      if (r() < 0.12) {
        const tip: P = [x + lean + u(20, 45) * (lean > 0 ? 1 : -1), base - h * u(0.7, 0.85)]
        const c: P = [x + lean * 0.5, base - h * 1.02]
        hojas += `M${q(x - w / 2)} ${q(base)}Q${q(c[0] - w * 0.4)} ${q(c[1])} ${q(tip[0])} ${q(tip[1])}Q${q(c[0] + w * 0.4)} ${q(c[1] + w)} ${q(x + w / 2)} ${q(base)}Z`
      } else {
        const tip: P = [x + lean, base - h]
        const c: P = [x + lean * 0.15, base - h * 0.55]
        hojas += `M${q(x - w / 2)} ${q(base)}Q${q(c[0] - w * 0.35)} ${q(c[1])} ${q(tip[0])} ${q(tip[1])}Q${q(c[0] + w * 0.35)} ${q(c[1])} ${q(x + w / 2)} ${q(base)}Z`
      }
      if (i % 3 === 1) {
        const ht = u(hMax * 0.75, hMax * 1.08)
        const lt = ht * u(-0.04, 0.12)
        const top: P = [x + lt, base - ht]
        tallos += `M${q(x - 2.5)} ${q(base)}Q${q(x + lt * 0.2)} ${q(base - ht * 0.5)} ${q(top[0])} ${q(top[1])}l3 0Q${q(x + lt * 0.2 + 3)} ${q(base - ht * 0.5)} ${q(x + 2.5)} ${q(base)}Z`
        const ang = f1((Math.atan2(lt * 0.8, ht * 0.5) * 180) / Math.PI)
        const largo = u(26, 40)
        cabezas += `<g transform="translate(${q(top[0] + 1.5)} ${q(top[1])}) rotate(${ang})"><path d="M-0.6 ${-q(largo + 18)}h1.2v${q(18)}h-1.2Z" fill="#05080f"/><rect x="-4.2" y="${-q(largo + 2)}" width="8.4" height="${q(largo)}" rx="4.2" fill="#160e0b" stroke="#3a3448" stroke-width="1"/></g>`
      }
    }
    return { ox: q((a + b) / 2), hojas, tallos, cabezas, D: f1(u(6, 9)), ex: f1(u(0, 6)) }
  })
}
const JUNCOS = [...juncal(-30, 230, 12, 150, 300, 3), ...juncal(1440, 1640, 12, 140, 280, 3)]

const PEZ = 'M13 0C8-5-3-6-9-2L-15-6L-14 0L-15 6L-9 2C-3 6 8 5 13 0Z'
const ESQUINA = esquina('ind', 164)

export function luna(s: Estado, ahoraMs: number): string {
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

  const astro = (v: number | null) => {
    const c = unidad(v, 3)
    const y = 500 - 270 * c
    return { x: 1330 - 60 * c, y, e: (60 - 14 * c) / 56, a: (1 - c) ** 2.2, sy: ((H - y) * 1.2) / 360 }
  }
  const M = astro(s.contexto)
  const Ma = astro(antesC)
  const mueveM = Ma.y !== M.y
  const posLuna = (m: typeof M) => `transform:translate(${f1(m.x)}px,${f1(m.y)}px) scale(${m.e.toFixed(4)})`
  const posReflejo = (m: typeof M) => `transform:translate(${f1(m.x)}px,${H}px) scale(1,${m.sy.toFixed(4)})`
  if (mueveM) reglas.push(pasoC('xm', posLuna(Ma)), pasoC('xr', posReflejo(Ma)), pasoC('xa', `opacity:${Ma.a.toFixed(4)}`), pasoC('xb', `opacity:${(1 - Ma.a).toFixed(4)}`))

  const E = 1 - unidad(s.limite, 0)
  const Ea = 1 - unidad(antesL, 0)
  const ni = unionItems(NINFEAS.length, E, Ea, E !== Ea)
  if (ni.total > ni.desde)
    reglas.push(ni.sale ? pasoL('xfo', 'opacity:1;transform:scale(1)') + pasoL('xbi', 'opacity:0') : pasoL('xfi', 'opacity:0;transform:scale(.3)') + pasoL('xbo', 'opacity:1'))
  const ninfeas = NINFEAS.map((p, i) => {
    const flor = `<circle class="fg" cy="-6" r="34" fill="url(#flor)" style="${fase(9, 1, p.ex, 2)}"/><ellipse cy="5" rx="17" ry="3" fill="#dcdaf5" opacity=".22"/><use href="#fl"/>`
    const hoja = `<g fill="#0f241f" stroke="#2c4a3d" stroke-width="1"><path d="${p.hoja}"/>${p.extra}</g>`
    let cima: string
    if (i < ni.desde) cima = flor
    else if (i >= ni.total) cima = '<use href="#bo"/>'
    else if (ni.sale) cima = `<g class="xfo" opacity="0" style="transform:scale(.3)">${flor}</g><g class="xbi"><use href="#bo"/></g>`
    else cima = `<g class="xfi">${flor}</g><g class="xbo" opacity="0"><use href="#bo"/></g>`
    return `<g transform="translate(${p.x} ${p.y}) scale(${p.s})">${hoja}${cima}</g>`
  }).join('')

  const extras = s.trabajando || hayTrabajo
  const conFundido = (html: string) => (hayTrabajo ? `<g class="xe" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xe', `opacity:${w0.toFixed(3)}`))

  const estrellas = ESTRELLAS.map((d, i) => `<path class="es" d="${d}" style="${fase([5, 7, 9][i % 3]!, 1, (i >> 2) * 2.1 + (i % 3) * 0.7)}"/>`).join('')

  const nubeHtml = (c: (typeof NUBES)[number]) =>
    `<g class="nb" style="--dx:${c.w + 1680}px;${fase(c.D, K, c.ex)}"><g transform="translate(${-c.w - 40} ${c.y})" filter="url(#bl1)" opacity=".92"><use href="#${c.id}" fill="#141a33"/><g clip-path="url(#${c.id}c)"><use href="#${c.id}" fill="#5d6a99"/><use href="#${c.id}" transform="translate(2 5)" fill="url(#nbG)"/></g></g></g>`
  const nubes = NUBES.slice(0, 5).map(nubeHtml).join('') + (extras ? conFundido(nubeHtml(NUBES[5]!)) : '')

  const onda = (o: (typeof ONDAS)[number]) =>
    [0, 0.5].map(k => `<ellipse class="rz" cx="${o.x}" cy="${o.y}" rx="${o.rx}" ry="${o.ry}" style="${fase(o.D, K, o.ex + k * o.D)}"/>`).join('')
  const ondas = ONDAS.slice(0, 3).map(onda).join('') + (extras ? conFundido(ONDAS.slice(3).map(onda).join('')) : '')

  const brillo = (color: string) =>
    [0, 1, 2].map(g => `<use href="#b${g}" class="tw" fill="${color}" style="${fase([2.6, 3.4, 4.2][g]!, K, g * 0.9, 2)}"/>`).join('')
  const reflejo = `<g class="xr" style="${posReflejo(M)}"><g class="sw" style="${fase(14, K, 0, 2)}">
<g class="xb" opacity="${(1 - M.a).toFixed(4)}"><ellipse cy="190" rx="46" ry="190" fill="url(#colP)"/>${brillo('#e6ecff')}</g>
<g class="xa" opacity="${M.a.toFixed(4)}"><ellipse cy="190" rx="46" ry="190" fill="url(#colA)"/>${brillo('#ffc77c')}</g>
${extras ? conFundido(`<path class="tw" d="${BRILLOS_EXTRA}" fill="#fffaf0" style="${fase(1.8, K, 0.4, 2)}"/>`) : ''}</g></g>`

  const juncos = JUNCOS.map(j => `<g class="jc" style="transform-origin:${j.ox}px 1020px;${fase(j.D, K, j.ex, 2)}"><path d="${j.hojas}${j.tallos}" fill="#02040a" stroke="#141d36" stroke-width=".8"/>${j.cabezas}</g>`).join('')

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const marca = (v: number | null) => f1(206 * unidad(v, 0))
  if (s.contexto !== null && marca(antesC) !== marca(s.contexto)) reglas.push(pasoC('xp0', `transform:translateX(${marca(antesC)}px)`))
  if (s.limite !== null && marca(antesL) !== marca(s.limite)) reglas.push(pasoL('xp1', `transform:translateX(${marca(antesL)}px)`))
  const fila = (y: number, etiqueta: string, v: number | null, previo: number | null, i: number, cruce: boolean, color: string) =>
    `<text x="22" y="${y + 17}" class="ie">${etiqueta}</text>` +
    `<text x="228" y="${y + 21}" class="iv${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="228" y="${y + 21}" class="iv xo${i}" opacity="0">${pct(previo)}</text>` : ''}` +
    `<path d="M22 ${y + 34}H228" stroke="#56628c" stroke-width="1.2"/><path d="${Array.from({ length: 11 }, (_, k) => `M${f1(22 + 20.6 * k)} ${y + 34}v${k % 5 === 0 ? 6 : 3.5}`).join('')}" stroke="#7a86b0" stroke-width="1"/>` +
    (v === null ? '' : `<g class="xp${i}" style="transform:translateX(${marca(v)}px)"><circle cx="22" cy="${y + 34}" r="9" fill="url(#chispa)"/><circle cx="22" cy="${y + 34}" r="3.6" fill="${color}"/></g>`)
  const indicador = `<g class="ind"><path d="M38 40h11v420h-11zM201 40h11v420h-11z" fill="#100d0b"/><path d="M47 40h2v420h-2zM210 40h2v420h-2z" fill="#3b4566" opacity=".7"/>
<rect x="0" y="0" width="250" height="114" rx="9" fill="url(#placa)" stroke="#9aa6cf" stroke-opacity=".55" stroke-width="1.5"/><rect x="5" y="5" width="240" height="104" rx="6" fill="none" stroke="#c9d6ff" stroke-opacity=".12"/>
<path d="M150 1.5h88a10 10 0 0 1 10 10v30C220 20 186 6 150 1.5Z" fill="#fff" opacity=".05"/>
${fila(8, etq.contexto, s.contexto, s.contextoTxt, 0, fundeC, '#eef1ff')}${fila(60, etq.limite, s.limite, s.limiteTxt, 1, fundeL, '#f3e9ff')}</g>`

  const ret = `style="animation-delay:${retraso()}"`
  const gotas = (x: number, y: number, desfase: number) =>
    [-9, -4, 2, 7].map((dx, i) => `<circle class="go" cx="${x + dx}" cy="${y}" r="${1.6 - (i % 2) * 0.5}" style="--dx:${dx * 1.8}px;animation-delay:${retraso(desfase + i * 0.03)}"/>`).join('')
  const anillos = (x: number, y: number, desfase: number) =>
    [0, 0.22, 0.44].map((d, i) => `<ellipse class="ar" cx="${x}" cy="${y}" rx="${30 + i * 8}" ry="${6 + i * 1.6}" style="animation-delay:${retraso(desfase + d)}"/>`).join('')
  const meteoro = (x: number, y: number, desfase: number) =>
    `<g class="me" style="animation-delay:${retraso(desfase)}"><path d="M${x} ${y}l170-88" stroke="url(#meG)" stroke-width="2.2" stroke-linecap="round"/></g>`
  const R = 56 * M.e
  const evento =
    ev === 'fugaz'
      ? `<g clip-path="url(#sobre)"><g class="px" ${ret}><g class="py" ${ret}><g class="pr" ${ret}><path d="${PEZ}" transform="scale(1.5)" fill="#6f7ca6" stroke="#d9e1fb" stroke-opacity=".7" stroke-width=".8"/></g></g></g></g>${anillos(1240, 707, 0.06)}${anillos(1302, 708, 1.12)}${gotas(1240, 704, 0.04)}${gotas(1302, 704, 1.1)}`
      : ev === 'cometa'
        ? `<circle class="hl" ${ret} cx="${f1(M.x)}" cy="${f1(M.y)}" r="${f1(R * 3.3)}" fill="url(#anillo)"/>${meteoro(330, 250, 0.15)}${meteoro(150, 150, 0.75)}${meteoro(1400, 120, 1.25)}`
        : ev === 'rayo'
          ? `<rect class="lr" ${ret} y="0" width="1600" height="${H}" fill="#04050b"/><g class="ns" ${ret}><g transform="translate(${q(M.x)} ${q(M.y)})"><path d="${AURA}" transform="translate(0 -6) scale(1.06)" fill="#8a2c3e" opacity=".55" filter="url(#bl16)"/><path d="${JIRONES}" fill="#0a0b14" opacity=".6" filter="url(#bl6)"/><g filter="url(#bl3)" mask="url(#nrM)"><use href="#nr" fill="#0b0c15"/><g clip-path="url(#nrc)"><use href="#nr" fill="#5e2636"/><use href="#nr" transform="translate(0 12)" fill="url(#nrG)" filter="url(#bl6)"/><path d="${LUCES}" fill="#2c2738" opacity=".45" filter="url(#bl16)"/></g></g></g></g>`
          : ''
  const tinte = ev === 'rayo' ? `<rect class="lt" ${ret} y="${H}" width="1600" height="${1000 - H}" fill="url(#rojo)"/>` : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#04060f"/><stop offset=".55" stop-color="#0c1430"/><stop offset="1" stop-color="#22305a"/></linearGradient>
<linearGradient id="lago" x1="0" y1="${H}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c2850"/><stop offset=".3" stop-color="#0f1834"/><stop offset="1" stop-color="#050812"/></linearGradient>
<radialGradient id="haloP"><stop offset="0" stop-color="#c9d6ff" stop-opacity=".42"/><stop offset=".3" stop-color="#9fb2f0" stop-opacity=".14"/><stop offset="1" stop-color="#9fb2f0" stop-opacity="0"/></radialGradient>
<radialGradient id="haloA"><stop offset="0" stop-color="#ffc27a" stop-opacity=".5"/><stop offset=".3" stop-color="#e88a4a" stop-opacity=".16"/><stop offset="1" stop-color="#e88a4a" stop-opacity="0"/></radialGradient>
<radialGradient id="disco" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#fbfcff"/><stop offset=".7" stop-color="#e3e8f6"/><stop offset="1" stop-color="#bcc4dc"/></radialGradient>
<radialGradient id="ambar" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#ffd48e" stop-opacity=".82"/><stop offset="1" stop-color="#ee9a50" stop-opacity=".92"/></radialGradient>
<radialGradient id="brasa"><stop offset="0" stop-color="#d88a4e" stop-opacity=".34"/><stop offset="1" stop-color="#d88a4e" stop-opacity="0"/></radialGradient>
<radialGradient id="colP"><stop offset="0" stop-color="#c9d6ff" stop-opacity=".12"/><stop offset="1" stop-color="#c9d6ff" stop-opacity="0"/></radialGradient>
<radialGradient id="colA"><stop offset="0" stop-color="#ffb466" stop-opacity=".15"/><stop offset="1" stop-color="#ffb466" stop-opacity="0"/></radialGradient>
<radialGradient id="flor"><stop offset="0" stop-color="#efeaff" stop-opacity=".5"/><stop offset=".4" stop-color="#cfc6ff" stop-opacity=".16"/><stop offset="1" stop-color="#cfc6ff" stop-opacity="0"/></radialGradient>
<radialGradient id="chispa"><stop offset="0" stop-color="#dfe6ff" stop-opacity=".7"/><stop offset="1" stop-color="#dfe6ff" stop-opacity="0"/></radialGradient>
<radialGradient id="anillo"><stop offset=".72" stop-color="#ffd2a0" stop-opacity="0"/><stop offset=".8" stop-color="#ffc890" stop-opacity=".22"/><stop offset=".86" stop-color="#e6ecff" stop-opacity=".42"/><stop offset=".93" stop-color="#aebfff" stop-opacity=".14"/><stop offset="1" stop-color="#aebfff" stop-opacity="0"/></radialGradient>
<linearGradient id="nbG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f3a66"/><stop offset=".6" stop-color="#1b2242"/><stop offset="1" stop-color="#11162b"/></linearGradient>
<linearGradient id="placa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2748"/><stop offset="1" stop-color="#10172d"/></linearGradient>
<linearGradient id="meG" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="${H - 120}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a3a6a" stop-opacity="0"/><stop offset="1" stop-color="#2a3a6a" stop-opacity=".5"/></linearGradient>
<filter id="bl1" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="bl3" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="2.5 4"/></filter>
<filter id="bl8" x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="8"/></filter>
${NUBES.map(c => `<path id="${c.id}" d="${c.d}"/><clipPath id="${c.id}c"><use href="#${c.id}"/></clipPath>`).join('')}
${ev === 'rayo' ? `<linearGradient id="nrF" x1="0" y1="62" x2="0" y2="118" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="nrM" maskUnits="userSpaceOnUse" x="-400" y="-260" width="800" height="420"><rect x="-400" y="-260" width="800" height="420" fill="url(#nrF)"/></mask><path id="nr" d="${NUBARRON}"/><clipPath id="nrc"><use href="#nr"/></clipPath><linearGradient id="nrG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1c2c"/><stop offset=".55" stop-color="#0d0e18"/><stop offset="1" stop-color="#06070c"/></linearGradient><filter id="bl6" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="6"/></filter><filter id="bl16" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="16"/></filter><radialGradient id="rojo" cx="${f1(M.x)}" cy="${H + 70}" r="760" gradientTransform="translate(0 ${H + 70}) scale(1 .42) translate(0 ${-(H + 70)})" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8e3444" stop-opacity=".62"/><stop offset=".3" stop-color="#6c2834" stop-opacity=".36"/><stop offset=".65" stop-color="#4a1e2a" stop-opacity=".12"/><stop offset="1" stop-color="#4a1e2a" stop-opacity="0"/></radialGradient>` : ''}${BRILLOS.map((d, i) => `<path id="b${i}" d="${d}"/>`).join('')}<g id="fl">${FLOR}</g><g id="bo">${BOTON}</g>
<clipPath id="sobre"><rect x="1100" y="560" width="300" height="147"/></clipPath>
</defs><style>
.es{fill:#fff;animation-name:es;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes es{0%,100%{opacity:.25}50%{opacity:.95}}
.nb{animation-name:nb;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes nb{0%{transform:translateX(0);opacity:0}3%,97%{opacity:1}100%{transform:translateX(var(--dx));opacity:0}}
.tw{animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes tw{from{opacity:.3}to{opacity:1}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:translateX(-5px)}to{transform:translateX(5px)}}
.ve{animation:ve 26s ease-in-out infinite alternate}@keyframes ve{from{transform:translateX(-14px)}to{transform:translateX(14px)}}
.nl{animation:nl 50s ease-in-out infinite alternate}@keyframes nl{from{transform:translateX(-30px)}to{transform:translateX(30px)}}
.rz{fill:none;stroke:#a9b8e6;stroke-width:1.3;transform-box:fill-box;transform-origin:center;animation-name:rz;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes rz{0%{transform:scale(.12);opacity:0}15%{opacity:.45}100%{transform:scale(1);opacity:0}}
.fg{animation-name:fg;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes fg{from{opacity:.65}to{opacity:1}}
.jc{animation-name:jc;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes jc{from{transform:rotate(-1deg)}to{transform:rotate(1.6deg)}}
.px{animation:px 1.3s linear 1 both}@keyframes px{from{transform:translateX(1238px)}to{transform:translateX(1304px)}}
.py{animation:py 1.3s 1 both}@keyframes py{0%{transform:translateY(726px);animation-timing-function:cubic-bezier(.2,.6,.4,1)}50%{transform:translateY(664px);animation-timing-function:cubic-bezier(.6,0,.8,.4)}100%{transform:translateY(728px)}}
.pr{animation:pr 1.3s linear 1 both}@keyframes pr{from{transform:rotate(-60deg)}to{transform:rotate(60deg)}}
.ar{fill:none;stroke:#c6d2f5;stroke-width:1.2;transform-box:fill-box;transform-origin:center;animation:ar 1.5s ease-out 1 both}@keyframes ar{0%{opacity:0;transform:scale(.1)}12%{opacity:.8}100%{opacity:0;transform:scale(1)}}
.go{fill:#d6e0ff;animation:go .8s ease-out 1 both}@keyframes go{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}50%{transform:translate(calc(var(--dx)*.6),-18px)}100%{opacity:0;transform:translate(var(--dx),4px)}}
.hl{transform-box:fill-box;transform-origin:center;animation:hl 2.7s ease-out 1 both}@keyframes hl{0%{opacity:0;transform:scale(.8)}30%{opacity:1;transform:scale(1)}70%{opacity:.85}100%{opacity:0;transform:scale(1.04)}}
.me{animation:me 1.1s ease-out 1 both}@keyframes me{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(-300px,156px)}}
.ns{animation:ns 2.7s 1 both}@keyframes ns{0%{transform:translateX(760px);animation-timing-function:cubic-bezier(.2,.7,.3,1)}32%{transform:translateX(0)}75%{transform:translateX(-30px);opacity:1}100%{transform:translateX(-90px);opacity:0}}
.lr{animation:lr 2.7s 1 both}@keyframes lr{0%{opacity:0}30%{opacity:.4}75%{opacity:.3}100%{opacity:0}}
.lt{animation:lt 2.7s 1 both}@keyframes lt{0%{opacity:0}30%{opacity:1}75%{opacity:.75}100%{opacity:0}}
.ie{font:600 10.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:2.2px;fill:#aab5d8}.iv{font:400 23px Georgia,'Times New Roman',serif;fill:#f1f3fb;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="${H}" fill="url(#cielo)"/>${estrellas}
<ellipse class="xa" cx="1320" cy="${H - 30}" rx="460" ry="110" fill="url(#brasa)" opacity="${M.a.toFixed(4)}"/>
<g class="xm" style="${posLuna(M)}"><circle r="240" fill="url(#haloP)"/><circle class="xa" r="240" fill="url(#haloA)" opacity="${M.a.toFixed(4)}"/><circle r="56" fill="url(#disco)"/><path d="${MARES}" fill="#8f98b6" opacity=".26" filter="url(#bl1)"/><circle class="xa" r="56" fill="url(#ambar)" opacity="${M.a.toFixed(4)}"/></g>
${nubes}${ev === 'rayo' ? evento : ''}${ev === 'cometa' ? evento : ''}
<path d="${SIERRA}" fill="#141c36"/><path d="${SIERRA.replace(/V.*$/, '')}" fill="none" stroke="#3a4877" stroke-opacity=".5" stroke-width="1.5"/>
<rect y="${H - 120}" width="1600" height="120" fill="url(#bruma)"/>
<path d="${ORILLA}" fill="#070b18"/>
<rect y="${H}" width="1600" height="${1000 - H}" fill="url(#lago)"/>
<g opacity=".55" filter="url(#bl3)" transform="matrix(1 0 0 -1 0 ${2 * H})"><path d="${SIERRA}" fill="#141c36"/><path d="${ORILLA}" fill="#060914"/></g>
<g class="nl" style="${fase(100, 1, 0, 2)}"><path d="${NIEBLA}" fill="#8796c8" opacity=".14" filter="url(#bl8)"/></g>
<g class="ve" style="${fase(52, 1, 0, 2)}"><path d="${VETAS}" fill="#8ea0d8" opacity=".16"/></g>
${reflejo}${ondas}${ninfeas}${ev === 'fugaz' ? evento : ''}${tinte}${juncos}${indicador}
</svg>`
}

