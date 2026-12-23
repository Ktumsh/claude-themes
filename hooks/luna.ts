import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, recorrido, retrasoTarea, sombra, VELOCIDAD, zetas, cuadrilla, type Tarea } from './clawd.ts'
import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, unionItems, type Estado, unCompas } from './comun.ts'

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

type L4 = [number, number, number, number]
const z = azar(7307)
const v = (a: number, b: number) => a + z.r() * (b - a)

function silueta(lobs: L4[], base: (x: number) => number, paso: number, zona = 0) {
  const x0 = Math.min(...lobs.map(l => l[0] - l[2]))
  const x1 = Math.max(...lobs.map(l => l[0] + l[2]))
  const arriba: P[] = []
  const abajo: P[] = []
  for (let x = x0 + 1; x < x1; x += paso) {
    let sup = Infinity
    let inf = -Infinity
    for (const [cx, cy, rx, ry] of lobs) {
      const t = (x - cx) / rx
      if (Math.abs(t) >= 1) continue
      const h = ry * Math.sqrt(1 - t * t)
      sup = Math.min(sup, cy - h)
      inf = Math.max(inf, cy + h)
    }
    const b = Math.min(inf, base(x))
    if (sup === Infinity || b - sup < 1.5) continue
    const punta = zona > 0 ? Math.sqrt(1 - (1 - Math.min(1, (x - x0) / zona, (x1 - x) / zona)) ** 2) : 1
    arriba.push([x, b - (b - sup) * punta])
    abajo.push([x, b])
  }
  return trazo([...arriba, ...abajo.reverse()])
}

const techoDe = (lobs: L4[], x: number) =>
  lobs.reduce((m, [cx, cy, rx, ry]) => (Math.abs(x - cx) < rx ? Math.min(m, cy - ry * Math.sqrt(1 - ((x - cx) / rx) ** 2)) : m), Infinity)

function cumulo(w: number, alto: number, pico: number, plano = 1, nb = 3) {
  const xp = w * pico
  const env = (x: number) => Math.pow(Math.max(0, 1 - ((x - xp) / (x < xp ? xp : w - xp)) ** 2), 0.7)
  const lobs: L4[] = [[w / 2, 0, w * 0.42, alto * 0.3]]
  const [ga, gb] = [v(0, 6), v(0, 6)]
  const techo0 = (x: number) => -alto * (0.14 + 0.86 * env(x)) + alto * (0.07 * Math.sin(x / 61 + ga) + 0.035 * Math.sin(x / 23 + gb))
  for (let x = w * 0.03; x < w * 0.98; ) {
    const rr = alto * (0.1 + 0.5 * z.r() ** 1.4) * (0.4 + 0.6 * env(x))
    lobs.push([x, techo0(x) + rr * v(0.65, 0.95), rr * v(0.9, 1.25) * plano, rr])
    x += rr * v(0.45, 0.85) * plano
  }
  for (let i = 0; i < w / 50; i++) {
    const x = v(w * 0.06, w * 0.94)
    const s = techoDe(lobs, x)
    if (s === Infinity) continue
    const rr = alto * v(0.03, 0.06)
    lobs.push([x, s + rr * v(0.3, 0.8), rr * v(1, 1.6) * plano, rr])
  }
  const fa = v(0, 6)
  const colgajos = Array.from({ length: Math.max(1, Math.round(w / 110)) }, () => ({ c: v(0.1, 0.9) * w, s: v(10, 44), a: alto * v(0.06, 0.22) * (z.r() < 0.6 ? 1 : -0.6) }))
  const base = (x: number) => alto * (0.05 * Math.sin(x / 83 + fa) + 0.025 * Math.sin(x / 29 + fa * 2)) + colgajos.reduce((acc, c) => acc + c.a * Math.exp(-(((x - c.c) / c.s) ** 2)), 0)
  const bultos: { top: number; d: string }[] = []
  for (let j = 0; j < nb; j++) {
    const x = w * (0.1 + (0.8 * (j + v(0.1, 0.9))) / nb)
    const s = techoDe(lobs, x)
    if (s === Infinity) continue
    const bw = w * v(0.14, 0.24)
    const bh = alto * v(0.3, 0.5)
    const top = s + alto * v(0.05, 0.18)
    const m = 3 + Math.floor(z.r() * 2)
    const pl: L4[] = Array.from({ length: m }, (_, i) => {
      const ry = bh * v(0.4, 0.6)
      return [x - bw / 2 + (bw * (i + 0.5)) / m + v(-6, 6), top + ry + v(0, bh * 0.12), (bw / m) * v(1, 1.4), ry]
    })
    bultos.push({ top, d: silueta(pl, () => Infinity, 8) })
  }
  return { d: silueta(lobs, base, 7, Math.max(w * 0.07, alto * 0.5)), bultos: bultos.sort((a, b) => a.top - b.top).map(b => b.d) }
}

const NUBES = [
  { w: 660, h: 128, pico: 0.42, y: 340, D: 300, ex: 210, plano: 1, nb: 4, o: 1 },
  { w: 420, h: 86, pico: 0.62, y: 200, D: 240, ex: 40, plano: 1, nb: 3, o: 1 },
  { w: 300, h: 58, pico: 0.5, y: 456, D: 210, ex: 150, plano: 1.2, nb: 2, o: 0.95 },
  { w: 640, h: 30, pico: 0.36, y: 552, D: 270, ex: 90, plano: 2.4, nb: 0, o: 0.75 },
  { w: 360, h: 22, pico: 0.3, y: 116, D: 230, ex: 95, plano: 2.6, nb: 0, o: 0.7 },
  { w: 380, h: 74, pico: 0.45, y: 274, D: 220, ex: 20, plano: 1.1, nb: 2, o: 1 },
].map((c, i) => ({ ...c, id: `n${i}`, k: f1(Math.max(5, c.h * 0.15)), ...(c.nb === 0 ? estrato(c.w, c.h) : cumulo(c.w, c.h, c.pico, c.plano, c.nb)) }))
const NUBARRON = cumulo(660, 270, 0.48, 1, 5)

function estrato(w: number, alto: number) {
  const d = Array.from({ length: 4 }, (_, i) => {
    const L = w * (i === 0 ? 1 : v(0.3, 0.7))
    const x0 = i === 0 ? 0 : v(0, w - L)
    const dy = i === 0 ? 0 : v(-alto * 0.7, alto * 0.3)
    const g = alto * (i === 0 ? 0.5 : v(0.25, 0.45))
    const sesgo = v(0.3, 0.7)
    const [a, b, c] = [v(0, 6), v(0, 6), v(0, 6)]
    const arriba: P[] = []
    const abajo: P[] = []
    for (let x = 0; x <= L; x += 8) {
      const t = x / L
      const e = Math.pow(Math.sin(Math.PI * Math.pow(t, Math.log(0.5) / Math.log(sesgo))), 0.8)
      arriba.push([x0 + x, dy - g * e * (1 + 0.3 * Math.sin(x / 41 + a) + 0.18 * Math.sin(x / 13 + b))])
      abajo.push([x0 + x, dy + g * 0.4 * e * (1 + 0.4 * Math.sin(x / 31 + c))])
    }
    return trazo([...arriba, ...abajo.reverse()])
  }).join('')
  return { d, bultos: [] as string[] }
}
const quema = (n: number) => Array.from({ length: n }, r)
// conserva la secuencia de azar de la escena
quema(1491)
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

quema(60)
const MARES = [
  'M-39-4C-40-16-34-26-24-28C-14-31-4-27-4-18C-4-11-12-8-14-2C-16 4-8 8-4 13C0 19-6 24-14 22C-20 21-24 26-30 22C-37 16-38 6-39-4Z',
  'M0-18C1-24 10-24 13-19C15-15 13-11 16-9C21-11 26-7 25-1C29 2 32 8 30 14C28 19 22 18 21 13C19 10 16 13 13 13C10 12 11 7 13 4C8 4 3 0 4-6C5-10 0-13 0-18Z',
  'M26-14C27-19 34-19 35-14C36-9 32-7 29-8C27-9 26-11 26-14Z',
].join('')
const textura = (a: number) => `<g transform="rotate(180) scale(1.273)"><g filter="url(#sv)"><path class="xb" d="${MARES}" fill="#7c8296" fill-opacity=".42" opacity="${(1 - a).toFixed(4)}"/><path class="xa" d="${MARES}" fill="#a2603a" fill-opacity=".42" opacity="${a.toFixed(4)}"/></g><path d="M-2 30L-6 14M-2 30L8 16M-2 30L-16 26M-2 30L12 34" fill="none" stroke="#fbf8f0" stroke-opacity=".35" stroke-width=".9"/><circle cx="-2" cy="30" r="2.2" fill="#fdfbf4"/><circle cx="-14" cy="-2" r="2" fill="none" stroke="#f6f3ea" stroke-opacity=".7"/><path d="M-4.6-33a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M21.6 24a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M-27.8 30a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0" fill="#5f5a6c" fill-opacity=".45"/></g>`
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

const NINFEAS = ([[342, 742], [1398, 724], [382, 716], [1214, 748], [1366, 756], [1240, 726], [1462, 744], [1528, 718]] as P[]).map(([x, y]) => {
  const s = f1(0.92 + ((y - 710) / 50) * 0.3)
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
        cabezas += `<g transform="translate(${q(top[0] + 1.5)} ${q(top[1])}) rotate(${ang})"><path d="M-0.6 ${-q(largo + 18)}h1.2v${q(18)}h-1.2Z" fill="#05080f"/><rect x="-4.2" y="${-q(largo + 2)}" width="8.4" height="${q(largo)}" rx="4.2" fill="url(#cola)"/></g>`
      }
    }
    return { ox: q((a + b) / 2), hojas, tallos, cabezas, D: f1(u(6, 9)), ex: f1(u(0, 6)) }
  })
}
const JUNCOS = [...juncal(-30, 230, 12, 150, 300, 3), ...juncal(1440, 1640, 12, 140, 280, 3)]

const ESPEJO_ESTRELLAS = ESTRELLAS.join('')
const BOTE = {
  casco: 'M-28-8C-22-5.5-12-4.6 0-4.6C10-4.6 19-5.2 26-6.4L25 0H-21C-24-2-26-5-28-8Z',
  borda: 'M-28-8C-22-5.5-12-4.6-3-4.6V-3.8C-12-3.8-22-4.6-27.4-7Z',
  remero: 'M-6-4.6C-6.5-8-6-12-4.5-14.2C-3.5-15.2-1.2-15.2-.4-14C.6-12.6 1.2-11 4.6-9.6L4.8-8.4C2-8.8 .4-9.6-.2-10.4C-.4-8.4 0-6.4 1-4.6ZM-4.4-16.6a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0',
  palo: 'M-25.6-7.4L-27.6-19.4H-26.8L-24.6-7Z',
  remo: 'M-.4-3H.4L.5 9L1.3 13.6H-1.3L-.5 9Z',
  estela: 'M26-.5C42-1.3 60-1.9 86-2.2C60-1.3 42-.6 26 .3ZM25 1C42 2.8 62 4.4 92 5.6C62 4.6 42 3 25 2.1Z',
  destello: [4, 8.5, 13, 18, 23.5, 29, 35, 41.5].map((y, i) => {
    const w = [7, 9, 6, 8, 5, 6.5, 4, 4.5][i]!
    const x = -27.5 + [0, -1.2, .8, -.6, 1.4, -1, .6, -.4][i]!
    return `M${f1(x - w / 2)} ${y}q${f1(w / 2)}-.9 ${w} 0q${f1(-w / 2)} .9 ${-w} 0Z`
  }).join(''),
}
const BOYA: P = [314, 680]
const BOYA_D = 'M-10 0C-9.4-3-6.6-4.8-3.6-5.2H3.6C6.6-4.8 9.4-3 10 0ZM-4.2-5.2L-1.9-17.6H-.8L-2.8-5.2ZM4.2-5.2L1.9-17.6H.8L2.8-5.2ZM-3.6-9.6h7.2v.9h-7.2ZM-2.8-13.9h5.6v.8h-5.6ZM-2.4-17.6h4.8v-1h-4.8ZM-2.3-21.6L0-23.8L2.3-21.6ZM-1.9-21.6h.5v3h-.5ZM1.4-21.6h.5v3h-.5Z'
const PEZ = 'M13 0C8-5-3-6-9-2L-15-6L-14 0L-15 6L-9 2C-3 6 8 5 13 0Z'
const nubeDefs = (id: string, d: string, bultos: string[]) =>
  `<path id="${id}" d="${d}"/><clipPath id="${id}c"><use href="#${id}"/></clipPath>` + bultos.map((b, j) => `<path id="${id}b${j}" d="${b}"/>`).join('')
const ESQUINA = esquina('ind', 164)

const U = 3.2
const UA = 2.3
const CASA: P = [1276, 766]
const PUNTA: P = [1253, 766]
const AMARRE: P = [1252, 797]
const LEJOS: P = [1356, 797]
const D_TAREA = 18
const REMA = 26
type K = number[]
const PUNTOS: [number, number, number, number][] = [
  [0, ...CASA, -1], [0.03, ...CASA, -1], [0.045, ...PUNTA, -1], [0.075, ...AMARRE, -1], [0.085, AMARRE[0], AMARRE[1] + 1.5, -1], [0.1, ...AMARRE, -1],
  [0.33, ...LEJOS, -1], [0.38, ...LEJOS, 1], [0.4, ...LEJOS, 1], [0.63, ...AMARRE, 1], [0.66, ...AMARRE, 1], [0.69, ...PUNTA, 1], [0.705, ...CASA, 1], [0.75, ...CASA, -1], [1, ...CASA, -1],
]
const TAREA = recorrido('kt', PUNTOS, D_TAREA)
const BOTE_K: K[] = [[0, 0, 0], [0.075, 0, 0], [0.085, 0, 1.5], [0.1, 0, 0], [0.33, LEJOS[0] - AMARRE[0], 0], [0.4, LEJOS[0] - AMARRE[0], 0], [0.63, 0, 0], [1, 0, 0]]
const PIE_K: K[] = [[0, 1], [0.045, 1], [0.075, 0], [0.66, 0], [0.69, 1], [1, 1]]
const REPOSO_REMO = [-1, 0, 15]
const golpes = (t0: number, t1: number, n: number, sx: number): K[] =>
  Array.from({ length: n }, (_, i) => {
    const L = (t1 - t0) / n
    const s = t0 + i * L
    return [[s + 0.58 * L, sx, 0, 52], [s + 0.66 * L, sx, -4, 47], [s + L, sx, 0, 15]]
  }).flat()
const REMO_K: K[] = [[0, ...REPOSO_REMO], [0.075, ...REPOSO_REMO], [0.1, 1, 0, 15], ...golpes(0.1, 0.33, 3, 1), [0.34, 1, 0, 15], [0.4, -1, 0, 15], ...golpes(0.4, 0.63, 3, -1), [1, ...REPOSO_REMO]]
const en = (ks: K[], f: number) => {
  const k = ks.findIndex(p => p[0]! > f)
  const b = ks[k < 0 ? ks.length - 1 : k]!
  const a = ks[k <= 0 ? 0 : k - 1]!
  const w = b[0] === a[0] ? 0 : (f - a[0]!) / (b[0]! - a[0]!)
  return a.slice(1).map((v, i) => v + (b[i + 1]! - v) * w)
}
const mover = ([x, y]: K) => `transform:translate(${f1(x!)}px,${f1(y!)}px)`
const remar = ([sx, l, a]: K) => `transform:scale(${f1(sx!)},1) translate(0px,${f1(l!)}px) rotate(${q(a!)}deg)`
const pisa = ([o]: K) => `opacity:${+o!.toFixed(2)}`
const cuadros = (nombre: string, ks: K[], decl: (v: K) => string, anim: string) =>
  `.${nombre}{animation:${nombre} ${anim}}@keyframes ${nombre}{${ks.map(k => `${+(k[0]! * 100).toFixed(2)}%{${decl(k.slice(1))}}`).join('')}}`
const CSS_TAREA =
  TAREA.css + cuadros('ktb', BOTE_K, mover, `${D_TAREA}s linear infinite`) + cuadros('kts', PIE_K, pisa, `${D_TAREA}s linear infinite`) + cuadros('ktr', REMO_K, remar, `${D_TAREA}s linear infinite`)
const SALIDA = 1690
const REFLEJO_FAROL = `<ellipse cy="9" rx="11" ry="4" fill="url(#kfg)"/><path d="M-6 0h12M-4.5 5h9M-5.5 10h11M-3 15h6M-1.8 20h3.6" stroke="#ffc56c" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/>`
const TAREAS: Tarea[] = [
  {
    sitio: [1432, 766],
    ciclo: 4.2,
    mano: '<g class="wa yb0"><g id="yt0"><circle cx="-3.4" cy="-6" r="20" fill="url(#kfg)"/><path d="M.4 8V-12.4H-4V-11.4H-.6V8Z" fill="#6f5140"/><path d="M-6-8.4L-4.8-10.4H-2L-.8-8.4V-2.8H-6Z" fill="#ffdf9a"/><path d="M-4.4-7.6h2v4h-2z" fill="#fff6d8"/><path d="M-6.4-8.8H-.4L-1.8-10.8H-5ZM-6.4-3.2H-.4V-2H-6.4Z" fill="#2a2a30"/></g></g>',
    efecto: `<g class="wb yb0"><g transform="translate(-3.4 21)scale(.44)">${REFLEJO_FAROL}</g></g>`,
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,94%,100%{transform:none}26%,40%{transform:translateX(-1px)rotate(-4deg)}60%,76%{transform:translateX(1px)rotate(4deg)}}.wa{animation-name:wa;transform-origin:0 6px}@keyframes wa{0%,8%,94%,100%{transform:none}26%,40%{transform:translateY(-4px)rotate(-14deg)}60%,76%{transform:translateY(-4px)rotate(12deg)}}.wb{animation-name:wb}@keyframes wb{0%,8%,94%,100%{transform:none}26%,40%{transform:translateX(-4px)}60%,76%{transform:translateX(4px)}}',
  },
  {
    sitio: [1511, 766],
    ciclo: 6.4,
    mano: '<g class="wc yb1"><g id="yt1"><path d="M3.6 8.6L-10.5-14" stroke="#a87b4c" stroke-width=".9" stroke-linecap="round"/><path d="M3.8 8.9L-1.4 .6" stroke="#5c3f2a" stroke-width="1.5" stroke-linecap="round"/><circle cx=".6" cy="5.4" r="1.3" fill="#c3cbe0"/></g></g><path class="wd yb1" d="M-10.5-14V19.5" stroke="#dfe6f7" stroke-width=".35" stroke-opacity=".85"/><path class="we yb1" opacity="0" d="M-10.5 19.2C-8.5 20.6-8.2 23.8-10 26.2L-8.4 28.8H-12.6L-11 26.2C-12.8 23.8-12.5 20.6-10.5 19.2Z" fill="#cfdcf6"/>',
    efecto: '<g class="wf yb1"><circle cx="-10.5" cy="19.6" r="1.3" fill="#f2f0ea"/><path d="M-11.8 19.6a1.3 1.3 0 0 0 2.6 0Z" fill="#e0533d"/></g><ellipse class="wg yb1" opacity="0" cx="-10.5" cy="20.4" rx="6" ry="1.3" fill="none" stroke="#dfe6f7" stroke-width=".5"/>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,40%,90%,100%{transform:none}20%{transform:scale(1.02,.97)}48%{transform:translateX(-.8px)}60%,74%{transform:translateX(1.4px)rotate(3deg)}67%{transform:translateX(1.4px)rotate(5deg)}}.wc{animation-name:wc;transform-origin:1px 5px}@keyframes wc{0%,48%,90%,100%{transform:none}60%,76%{transform:rotate(6deg)}}.wd{animation-name:wd;transform-origin:-10.5px -14px}@keyframes wd{0%,48%,90%,100%{transform:none}60%,76%{transform:translate(2.1px,-1px)scaleY(.5)}}.we{animation-name:we}@keyframes we{0%,47.9%{opacity:0;transform:none}48%{opacity:1;transform:none}60%,76%{opacity:1;transform:translate(2.1px,-17.7px)}89.9%{opacity:1;transform:none}90%,100%{opacity:0;transform:none}}.wf{animation-name:wf}@keyframes wf{0%,24%,94%,100%{opacity:1;transform:none}12%{opacity:1;transform:translateY(-.6px)}34%{opacity:1;transform:translateY(-.4px)}38%{opacity:1;transform:translateY(1px)}42%{opacity:1;transform:none}47%{opacity:1;transform:translateY(1.6px)}48%,89%{opacity:0;transform:translateY(1.6px)}}.wg{animation-name:wg;transform-origin:-10.5px 20.4px}@keyframes wg{0%,47%{opacity:0;transform:scale(.2)}49%{opacity:.9;transform:scale(.4)}62%{opacity:0;transform:none}63%,87%{opacity:0;transform:scale(.2)}89%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:none}}',
  },
  {
    sitio: [1579, 766],
    ciclo: 4.6,
    mano: '<g class="wh yb2"><g id="yt2"><path d="M.5 8.6V-7.4H1.5V8.6Z" fill="#a87b4c"/><path d="M-3-11.6C-2.8-4.6 4.8-4.6 5-11.6C4.6-9.4-2.6-9.4-3-11.6Z" fill="#dfe6f7" fill-opacity=".5"/><ellipse cx="1" cy="-11.6" rx="4.2" ry="1.7" fill="none" stroke="#eef2fc" stroke-width=".8"/></g></g>',
    efecto: '<g class="wj yb2" fill="#ffe08a"><circle cx="-1" cy="-15" r="4" fill="url(#kfg)"/><circle cx="-1" cy="-15" r=".9"/><circle cx="13" cy="-13" r="4" fill="url(#kfg)"/><circle cx="13" cy="-13" r=".9"/></g><g class="wi yb2" fill="#ffe08a"><circle cx="7" cy="-18" r="4" fill="url(#kfg)"/><circle cx="7" cy="-18" r=".9"/><circle cx="15" cy="-6" r="4" fill="url(#kfg)"/><circle cx="15" cy="-6" r=".9"/></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,10%,92%,100%{transform:none}22%{transform:translateX(-1px)rotate(-5deg)}36%{transform:translate(1px,-4px)rotate(4deg)}48%,58%{transform:rotate(5deg)}76%{transform:translateY(-3px)}}.wh{animation-name:wh;transform-origin:1px 5px}@keyframes wh{0%,10%,92%,100%{transform:none}22%{transform:rotate(-14deg)}44%,56%{transform:rotate(38deg)}76%{transform:rotate(8deg)}}.wi{animation-name:wi}@keyframes wi{0%,100%{opacity:1;transform:none}30%{opacity:.5;transform:translate(1px,-2px)}46%{opacity:0;transform:translate(2px,2px)}70%{opacity:0;transform:translate(-1px,-3px)}}.wj{animation-name:wj}@keyframes wj{0%,100%{opacity:.4;transform:none}40%{opacity:1;transform:translate(2px,-3px)}75%{opacity:.7;transform:translate(-1px,1px)}}',
  },
]
const CSS_TROPIEZO = (bote: boolean) =>
  (bote
    ? `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}10%{transform:rotate(-16deg);animation-timing-function:ease-in-out}24%{transform:rotate(9deg)}38%{transform:rotate(-5deg)}52%,100%{transform:none}}`
    : `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:rotate(-14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}20%{transform:translate(-8px,-21px) rotate(-82deg)}62%{transform:translate(-8px,-21px) rotate(-82deg);animation-timing-function:ease-out}76%{transform:translate(-4px,-10px) rotate(-18deg)}88%,100%{transform:none}}`) +
  `.kxp{opacity:0;animation:kxp 1.4s ease-out 1 both}@keyframes kxp{0%{opacity:0;transform:scale(.3)}12%{opacity:.9}100%{opacity:0;transform:translate(var(--x),-14px) scale(1.4)}}`
const CSS_FIESTA = (h: number) =>
  `.kxh{animation:kxh 1.8s 1 both}@keyframes kxh{0%,32%,64%{transform:translateY(0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}16%,48%,80%{transform:translateY(-${h}px);animation-timing-function:cubic-bezier(.6,0,.8,.3)}96%,100%{transform:none}}` +
  `.kxs{opacity:0;animation:kxs .9s ease-out 1 both}@keyframes kxs{0%{opacity:0;transform:translate(0,0) scale(.4)}25%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1)}}`

const MUELLE = (() => {
  const k = azar(5021)
  const w = (a: number, b: number) => a + k.r() * (b - a)
  let pilotes = ''
  let fondo = ''
  let reflejo = ''
  let roce = ''
  let tablas = ''
  for (let x = 1236 + w(0, 6); x < 1640; x += w(34, 52)) {
    const a = w(3.6, 5)
    const b = 784 + w(-0.6, 0.8)
    pilotes += `M${f1(x)} 772H${f1(x + a)}L${f1(x + a + w(-0.4, 0.4))} ${f1(b)}H${f1(x + w(-0.4, 0.4))}Z`
    fondo += `M${f1(x + w(9, 14))} 772h${f1(a * 0.8)}v${f1(w(8.5, 9.5))}h${f1(-a * 0.8)}Z`
    reflejo += `M${f1(x)} ${f1(b)}h${f1(a)}l-.6 ${f1(w(7, 12))}h${f1(1.2 - a)}Z`
    roce += `M${f1(x - w(2, 4))} ${f1(b + 0.4)}h${f1(a + w(4, 8))}`
  }
  for (let x = 1233 + w(0, 3); x < 1620; x += w(4.5, 8.5)) tablas += `M${f1(x)} 764.4v3.2`
  return `<path d="M1226 784.6H1640V790C1520 792.4 1380 791.6 1226 789.4Z" fill="#03050c" opacity=".4"/><path d="${reflejo}" fill="#0b0d16" opacity=".55"/><path d="${roce}" stroke="#c6d2f4" stroke-opacity=".28" stroke-width=".8"/>` +
    `<path d="${fondo}" fill="#110e16"/><path d="${pilotes}" fill="#1b1720"/>` +
    `<path d="M1229 768H1640V773.4H1229Z" fill="#27222c"/><path d="M1229 764H1640V768H1229Z" fill="#575062"/><path d="${tablas}" stroke="#36313f" stroke-width=".7"/><path d="M1229 764.2H1640" stroke="#8d86a0" stroke-opacity=".45" stroke-width=".6"/>` +
    `<path d="M1229.6 754.4h5.2l.3 30h-5.6Z" fill="#1d1922"/><path d="M1229 753.6h6.4v1.6H1229Z" fill="#4a4454"/>`
})()

const BOTE_DEFS =
  `<path id="kbh" d="M-44-12C-30-9.5-12-8.6 0-8.6C12-8.6 30-9.5 44-12C42-7 40-3 36 0H-36C-40-3-42-7-44-12Z"/>` +
  `<linearGradient id="kbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e4738"/><stop offset=".45" stop-color="#2c2018"/><stop offset="1" stop-color="#110c09"/></linearGradient>` +
  `<clipPath id="kbc"><rect x="-90" y="-60" width="180" height="60.4"/></clipPath>` +
  `<path id="krm" d="M-15-.9H26L28-1.8H38V1.8H28L26 .9H-15Z" fill="#7d5a3a"/>` +
  `<radialGradient id="kfg"><stop offset="0" stop-color="#ffc56c" stop-opacity=".55"/><stop offset=".4" stop-color="#ffb055" stop-opacity=".16"/><stop offset="1" stop-color="#ffb055" stop-opacity="0"/></radialGradient>`
const BOTE_ATRAS =
  `<use href="#kbh" transform="scale(1 -1)" fill="#06080f" opacity=".45"/><ellipse cy=".6" rx="47" ry="1.8" fill="#c6d2f4" opacity=".14"/>` +
  `<path d="M-44-12C-30-13.6-12-14.2 0-14.2C12-14.2 30-13.6 44-12C30-9.5 12-8.6 0-8.6C-12-8.6-30-9.5-44-12Z" fill="#1d1510"/><path d="M-43-12.2C-30-13.6-12-14.2 0-14.2C12-14.2 30-13.6 43-12.2" fill="none" stroke="#8c7a6a" stroke-opacity=".45" stroke-width=".8"/>`
const BOTE_FRENTE =
  `<use href="#kbh" fill="url(#kbg)"/><path d="M-41-6C-26-4.4-12-4 0-4C12-4 26-4.4 41-6" fill="none" stroke="#0f0a07" stroke-opacity=".55" stroke-width=".7"/>` +
  `<path d="M-44-12C-30-9.5-12-8.6 0-8.6C12-8.6 30-9.5 44-12" fill="none" stroke="#b9c4ea" stroke-opacity=".38" stroke-width=".9"/>`

const lado = (clase: string, html: string) => `<g transform="translate(${AMARRE[0]} ${AMARRE[1]})"><g${clase ? ` class="${clase}"` : ''}>${html}</g></g>`
const bote = (clase: string, remoClase: string, remo: K) => [
  lado(clase, BOTE_ATRAS),
  lado(clase, `${BOTE_FRENTE}<g clip-path="url(#kbc)"><g transform="translate(0 -9)"><g${remoClase ? ` class="${remoClase}"` : ''} style="${remar(remo)}"><use href="#krm"/></g></g></g>`),
]
const andando = (n: number | string) => `<use class="kw1" href="#k1" style="animation-iteration-count:${n}"/><use class="kw2" href="#k2" opacity="0" style="animation-iteration-count:${n}"/>`

// Vuelta al muelle: si estaba en el bote, rema hasta el amarre, sube por la punta y camina a casa.
function vuelta(s: Estado, ahoraMs: number) {
  const f = faseAlParar(s, D_TAREA)
  const pos = TAREA.lugar(f)
  const nodos: K[] = [[0, ...pos, ...en(BOTE_K, f), ...en(PIE_K, f)]]
  const ir = (p: P, v: number) => {
    const a = nodos.at(-1)!
    nodos.push([a[0]! + Math.max(0.3, Math.hypot(p[0] - a[1]!, p[1] - a[2]!) / v), ...p, 0, 0, 1])
  }
  const enBote = f >= 0.075 && f <= 0.66
  if (enBote) {
    ir(AMARRE, REMA * 1.5)
    nodos.at(-1)![5] = 0
  }
  if (f > 0.045 && f < 0.69) ir(PUNTA, 60)
  ir(CASA, VELOCIDAD)
  const T = nodos.at(-1)![0]!
  const Tb = enBote ? nodos[1]![0]! : 0
  const remo: K[] = [[0, ...en(REMO_K, f)], [Math.min(0.6, Tb) || T, ...REPOSO_REMO]]
  if (Tb > 2) remo.push(...golpes(0.6, Tb, Math.max(1, Math.floor((Tb - 0.6) / 1.38)), -1))
  if (remo.at(-1)![0]! < T) remo.push([T, ...REPOSO_REMO])
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const anim = `${T.toFixed(2)}s linear ${(-t).toFixed(3)}s 1 both`
  const rel = (ks: K[], i: number[]) => ks.map(k => [k[0]! / T, ...i.map(j => k[j]!)])
  const mira = pos[0] < CASA[0] - 1 ? 1 : (PUNTOS.filter(p => p[0] <= f).at(-1)?.[3] ?? -1)
  return {
    vivo: t < T,
    boteHastaMs: s.tareaMs + Tb * 1000,
    restante: Math.max(0, T - t),
    mira,
    css: cuadros('kv', rel(nodos, [1, 2]), mover, anim) + cuadros('kvb', rel(nodos, [3, 4]), mover, anim) + cuadros('kvs', rel(nodos, [5]), pisa, anim) + cuadros('kvr', remo.map(k => [k[0]! / T, ...k.slice(1)]), remar, anim),
  }
}

const CSS_COMPAS =
  `.hl{transform-box:fill-box;transform-origin:center;animation:hl 2.7s ease-out 1 both}@keyframes hl{0%{opacity:0;transform:scale(.8)}30%{opacity:1;transform:scale(1)}70%{opacity:.85}100%{opacity:0;transform:scale(1.04)}}` +
  `.me{animation:me 1.1s ease-out 1 both}@keyframes me{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(-300px,156px)}}` +
  `.px{animation:px 1.3s linear 1 both}@keyframes px{from{transform:translateX(1238px)}to{transform:translateX(1304px)}}` +
  `.py{animation:py 1.3s 1 both}@keyframes py{0%{transform:translateY(726px);animation-timing-function:cubic-bezier(.2,.6,.4,1)}50%{transform:translateY(664px);animation-timing-function:cubic-bezier(.6,0,.8,.4)}100%{transform:translateY(728px)}}` +
  `.pr{animation:pr 1.3s linear 1 both}@keyframes pr{from{transform:rotate(-60deg)}to{transform:rotate(60deg)}}` +
  `.ar{transform-box:fill-box;transform-origin:center;animation:ar 1.2s ease-out 1 both}@keyframes ar{0%{opacity:0;transform:scale(.1)}12%{opacity:.8}100%{opacity:0;transform:scale(1)}}` +
  `.go{fill:#d6e0ff;animation:go .8s ease-out 1 both}@keyframes go{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}50%{transform:translate(calc(var(--dx)*.6),-18px)}100%{opacity:0;transform:translate(var(--dx),4px)}}`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const tarea = enTarea(s)
  const v = !tarea && s.tareaMs > 0 ? vuelta(s, ahoraMs) : null
  const fEv = ((((s.eventoMs - s.tareaMs) / 1000 / D_TAREA) % 1) + 1) % 1
  const enBote = tarea ? fEv > 0.06 && fEv < 0.675 : !!v?.vivo && s.eventoMs < v.boteHastaMs
  const enCasa = tarea ? fEv < 0.03 || fEv > 0.705 : !v?.vivo
  const cssEv = ev === 'cometa' || ev === 'envio' ? CSS_FIESTA(enBote ? 5 : 16) : ev === 'rayo' ? CSS_TROPIEZO(!enCasa) : ''
  const compas = unCompas(s, ahoraMs, cssEv)
  const salto = ev === 'cometa' || ev === 'envio' ? retrasoEvento(s, ahoraMs)() : ''
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const polvo = enBote ? '' : [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#8f88a0"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  let barca: string[]
  if (tarea) {
    reglas.push(CSS_TAREA, CSS_RESPIRA, `.kt,.kto,.ktq,.ktm,.ktb,.kts,.ktr{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="kts"><g class="ktq"><use href="#k1"/></g><g class="ktm">${andando('infinite')}</g></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    principal = `<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt"><g class="kts">${escala(U, sombra())}</g>${evento(escala(U, cuerpo))}</g></g>`
    barca = bote('ktb', 'ktr', REPOSO_REMO)
  } else if (v?.vivo) {
    reglas.push(v.css)
    const cuerpo = `<g class="kvs">${andando(Math.max(1, Math.ceil(v.restante / 0.5)))}</g><use href="#kb"/><use href="#ko" x="${v.mira}"/>`
    principal = figura(CASA, `<g class="kvs">${escala(U, sombra())}</g>${evento(escala(U, cuerpo))}`, 'kv')
    barca = bote('kvb', 'kvr', REPOSO_REMO)
  } else {
    const ojos = s.inactivo ? 'c' : 'o'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 2}px)`))
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const cara = `<use href="#kb"/><use href="#k${ojos}" x="-1"/>`
    const globo = s.espera ? GLOBO : ''
    const respira = s.inactivo || s.espera ? cara : `<g class="kr" style="transform-origin:8.5px 10px">${cara}</g>`
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 2 : 0})"><use href="#k1"/>${respira}${globo}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}</g>`
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, cuerpo))}`)
    barca = bote('', '', REPOSO_REMO)
  }

  reglas.push(compas.css(cssEv))

  return `<defs>${BOTE_DEFS}</defs>${MUELLE}${cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, salto)}${barca[0]}${principal}${barca[1]}`
}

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
  const compas = unCompas(s, ahoraMs, CSS_COMPAS)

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
    const hoja = `<g fill="url(#hoja)"><path d="${p.hoja}"/>${p.extra}</g>`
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

  const sesgo = (k: number) => `transform="translate(${f1(-k * 0.5)} ${k})"`
  const capas = (id: string, k: number, g: string, n: number, luz = 'nLz', extra = '') =>
    `<use href="#${id}" fill="url(#${g})"/><g clip-path="url(#${id}c)"><use href="#${id}" fill="url(#${luz})"/><use href="#${id}" ${sesgo(k)} fill="url(#${g})" filter="url(#sn)"/>` +
    Array.from({ length: n }, (_, j) => `<use href="#${id}b${j}" fill="url(#${luz})" opacity=".42"/><use href="#${id}b${j}" ${sesgo(f1(k * 1.3))} fill="url(#${g})" filter="url(#sn)"/>`).join('') +
    `${extra}</g>`
  const nubeHtml = (c: (typeof NUBES)[number]) =>
    `<g class="nb" style="--dx:${c.w + 1680}px;${fase(c.D, K, c.ex)}"><g transform="translate(${-c.w - 40} ${c.y})" filter="url(#bl1)" opacity="${c.o}">${capas(c.id, c.k, `${c.id}g`, c.bultos.length, 'nLz', `<use href="#${c.id}" class="xa" opacity="${M.a.toFixed(4)}" fill="url(#nAm)"/>`)}</g></g>`
  const nubes = NUBES.slice(0, 5).map(nubeHtml).join('') + (extras ? conFundido(nubeHtml(NUBES[5]!)) : '')

  const onda = (o: (typeof ONDAS)[number]) =>
    [0, 0.5].map(k => `<ellipse class="rz" fill="url(#onda)" cx="${o.x}" cy="${o.y}" rx="${o.rx}" ry="${o.ry}" style="${fase(o.D, K, o.ex + k * o.D)}"/>`).join('')
  const ondas = ONDAS.slice(0, 3).map(onda).join('') + (extras ? conFundido(ONDAS.slice(3).map(onda).join('')) : '')

  const velo = (espera: boolean, calma: boolean) => [espera ? 0 : calma ? 0.3 : 1, espera ? 0.35 : calma ? 0.6 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xw${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xw${i}" opacity="${veloAhora[i]}">${html}</g>`)

  const brillo = (color: string) =>
    conVelo(1, [0, 1, 2].map(g => `<use href="#b${g}" class="tw" fill="${color}" style="${fase([2.6, 3.4, 4.2][g]!, K, g * 0.9, 2)}"/>`).join(''))
  const reflejo = `<g class="xr" style="${posReflejo(M)}"><g class="sw" style="${fase(14, K, 0, 2)}">
<g class="xb" opacity="${(1 - M.a).toFixed(4)}"><ellipse cy="190" rx="46" ry="190" fill="url(#colP)"/>${brillo('#e6ecff')}</g>
<g class="xa" opacity="${M.a.toFixed(4)}"><ellipse cy="190" rx="46" ry="190" fill="url(#colA)"/>${brillo('#ffc77c')}</g>
${extras ? conFundido(conVelo(1, `<path class="tw" d="${BRILLOS_EXTRA}" fill="#fffaf0" style="${fase(1.8, K, 0.4, 2)}"/>`)) : ''}</g></g>`

  const juncos = JUNCOS.map(j => `<g class="jc" style="transform-origin:${j.ox}px 1020px;${fase(j.D, K, j.ex, 2)}"><path d="${j.hojas}${j.tallos}" fill="#02040a"/>${j.cabezas}</g>`).join('')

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
    [-9, -4, 2, 7].map((dx, i) => `<circle class="go ${compas.en('go', desfase + i * 0.03)}" cx="${x + dx}" cy="${y}" r="${1.6 - (i % 2) * 0.5}" style="--dx:${dx * 1.8}px"/>`).join('')
  const anillos = (x: number, y: number, desfase: number) =>
    [0, 0.22, 0.44].map((d, i) => `<ellipse class="ar ${compas.en('ar', desfase + d)}" fill="url(#onda)" cx="${x}" cy="${y}" rx="${30 + i * 8}" ry="${6 + i * 1.6}"/>`).join('')
  const meteoro = (x: number, y: number, desfase: number) =>
    `<g class="me ${compas.en('me', desfase)}"><path d="M${x} ${y}l170-88" stroke="url(#meG)" stroke-width="2.2" stroke-linecap="round"/></g>`
  const R = 56 * M.e
  const evento =
    ev === 'fugaz'
      ? `<g clip-path="url(#sobre)"><g class="px ${compas.en('px')}"><g class="py ${compas.en('py')}"><g class="pr ${compas.en('pr')}"><path d="${PEZ}" transform="scale(1.5)" fill="url(#pz)"/></g></g></g></g>${anillos(1240, 707, 0.06)}${anillos(1302, 708, 1.12)}${gotas(1240, 704, 0.04)}${gotas(1302, 704, 1.1)}`
      : ev === 'cometa'
        ? `<circle class="hl ${compas.en('hl')}" cx="${f1(M.x)}" cy="${f1(M.y)}" r="${f1(R * 4.4)}" fill="url(#anillo)"/>${meteoro(330, 250, 0.15)}${meteoro(150, 150, 0.75)}${meteoro(1400, 120, 1.25)}`
        : ev === 'rayo'
          ? `<rect class="lr" ${ret} y="0" width="1600" height="${H}" fill="#04050b"/><rect class="lt" ${ret} width="1600" height="${H}" fill="url(#rojoC)"/><g class="ns" ${ret}><g transform="translate(${q(M.x - 330)} ${q(M.y + 125)})"><g filter="url(#bl6)" mask="url(#nrM)">${capas('nr', 26, 'nrG', NUBARRON.bultos.length, 'nrL')}</g></g></g>`
          : ''
  const posEspejo = (m: typeof M) => `transform:translate(${f1(m.x)}px,${f1(H + 300 * Math.tanh((H - m.y) / 300))}px) scale(${m.e.toFixed(4)},${(-m.e).toFixed(4)})`
  if (ev === 'compacta' && mueveM) reglas.push(pasoC('xq', posEspejo(Ma)))
  const espejo =
    ev === 'compacta'
      ? `<g class="ep" ${ret}><g transform="matrix(1 0 0 -1 0 ${2 * H})"><rect y="280" width="1600" height="${H - 280}" fill="url(#cielo)" opacity=".8"/><path d="${ESPEJO_ESTRELLAS}" fill="#dfe6ff" opacity=".55"/><use href="#si" fill="#161e3a"/><use href="#or" fill="#05080f"/></g><rect y="${H}" width="1600" height="${1000 - H}" fill="url(#espF)"/></g>` +
        `<g class="ep" ${ret}><g opacity=".6"><g class="xq" style="${posEspejo(M)}"><circle r="200" fill="url(#haloP)" opacity=".7"/><circle r="56" fill="url(#disco)"/><circle class="xa" r="56" fill="url(#ambar)" opacity="${M.a.toFixed(4)}"/>${textura(M.a)}</g></g></g>`
      : ''
  const quieto = (html: string) => (ev === 'compacta' ? `${espejo}<g class="qt" ${ret}>${html}</g>` : html)
  const bote =
    ev === 'envio'
      ? `<defs><clipPath id="btC"><rect x="-60" y="-40" width="200" height="40.4"/></clipPath>` +
        `<linearGradient id="btL" x1="-28" y1="0" x2="-4" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4c3320"/><stop offset=".45" stop-color="#1a1512"/><stop offset="1" stop-color="#06080f"/></linearGradient>` +
        `<linearGradient id="btB" x1="-28" y1="0" x2="-3" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffc480" stop-opacity=".75"/><stop offset="1" stop-color="#ffc480" stop-opacity="0"/></linearGradient>` +
        `<linearGradient id="btW" x1="26" y1="0" x2="92" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c6d2f4" stop-opacity=".34"/><stop offset="1" stop-color="#c6d2f4" stop-opacity="0"/></linearGradient>` +
        `<linearGradient id="btR" x1="0" y1="2" x2="0" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd08c" stop-opacity=".95"/><stop offset=".5" stop-color="#ffb064" stop-opacity=".4"/><stop offset="1" stop-color="#ffb064" stop-opacity="0"/></linearGradient>` +
        `<radialGradient id="btG"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".85"/><stop offset=".1" stop-color="#ffbe72" stop-opacity=".4"/><stop offset=".3" stop-color="#ff9e4c" stop-opacity=".12"/><stop offset=".6" stop-color="#ff9e4c" stop-opacity=".03"/><stop offset="1" stop-color="#ff9e4c" stop-opacity="0"/></radialGradient></defs>` +
        `<g transform="translate(0 694)"><g class="bt" ${ret}><path d="${BOTE.estela}" fill="url(#btW)"/>` +
        `<g transform="scale(1 -1)" opacity=".5"><g clip-path="url(#btC)" fill="url(#btL)"><g transform="translate(3 -6.5)"><path class="ro" d="${BOTE.remo}" ${ret}/></g><use href="#btF"/></g></g><path d="${BOTE.destello}" fill="url(#btR)"/>` +
        `<circle cx="-27.2" cy="-16.4" r="40" fill="url(#btG)"/>` +
        `<g clip-path="url(#btC)" fill="url(#btL)"><g transform="translate(3 -6.5)"><path class="ro" d="${BOTE.remo}" ${ret}/></g><path id="btF" d="${BOTE.casco}${BOTE.remero}${BOTE.palo}"/></g>` +
        `<path d="${BOTE.borda}" fill="url(#btB)"/><path d="M-29-18.6h3.4v4.2h-3.4Z" fill="#ffe6bc"/><path d="M-29.4-19.4h4.2v.9h-4.2Z" fill="#1a1512"/></g></g>`
      : ''
  // Tests: el farol de la boya destella en verde si pasan o parpadea en rojo si fallan.
  const tono = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (tono)
    reglas.push(
      ev === 'aprueba'
        ? '.bq{opacity:0;animation:bq 2.4s ease-in-out 1 both}@keyframes bq{0%{opacity:0}14%,24%{opacity:1}40%{opacity:.1}54%,64%{opacity:.9}100%{opacity:0}}'
        : '.bq{opacity:0;animation:bq 2.4s 1 both}@keyframes bq{0%,100%{opacity:0}6%,16%{opacity:1}22%,30%{opacity:.06}36%,46%{opacity:1}52%,60%{opacity:.06}66%,76%{opacity:1}92%{opacity:0}}',
    )
  const boya =
    `<g transform="translate(${BOYA[0]} ${BOYA[1]})"><path d="${BOYA_D}" fill="#060810" opacity=".4" transform="scale(1 -.8)" filter="url(#sv)"/><ellipse cy=".5" rx="12" ry="1.5" fill="#c6d2f4" opacity=".16"/><path d="${BOYA_D}" fill="url(#by)"/><path d="M-1.5-21.6h3v3h-3Z" fill="#1d212c"/>` +
    (tono
      ? `<defs><radialGradient id="bqG"><stop offset="0" stop-color="${tono}" stop-opacity=".8"/><stop offset=".12" stop-color="${tono}" stop-opacity=".42"/><stop offset=".4" stop-color="${tono}" stop-opacity=".1"/><stop offset="1" stop-color="${tono}" stop-opacity="0"/></radialGradient><radialGradient id="bqR"><stop offset="0" stop-color="${tono}" stop-opacity=".5"/><stop offset="1" stop-color="${tono}" stop-opacity="0"/></radialGradient></defs>` +
        `<g class="bq" ${ret}><ellipse cy="22" rx="3.4" ry="22" fill="url(#bqR)" opacity=".85"/><path filter="url(#sv)" d="M-3 6h6.4v1.1h-6.4ZM-4.2 11h7.6v1h-7.6ZM-1.8 16.2h4.6v.9h-4.6ZM-3.6 22h6.2v.9h-6.2ZM-1.6 28.4h3.8v.8h-3.8ZM-2.6 35h4.4v.7h-4.4Z" fill="${tono}" opacity=".45"/><ellipse cy="1" rx="22" ry="3" fill="url(#bqR)"/><circle cy="-20" r="34" fill="url(#bqG)"/><path d="M-1.5-21.6h3v3h-3Z" fill="${tono}"/></g>`
      : '') +
    luzEspera(s, ahoraMs, reglas, 'translate(0 -20)', 95, `<ellipse cy="46" rx="5" ry="30" fill="url(#leg)"/><ellipse cy="21" rx="34" ry="4" fill="url(#leg)"/><path d="M-1.7-1.8h3.4v3.4h-3.4Z" fill="${AMBAR}"/><path d="M-.8-1h1.6v1.8h-1.6Z" fill="#fff0cc"/>`) +
    '</g>'
  const tinte = ev === 'rayo' ? `<rect class="lt" ${ret} y="${H}" width="1600" height="${1000 - H}" fill="url(#rojo)"/>` : ''
  const clawd = s.clawd ? escenaClawd(s, ahoraMs, ev, reglas) : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || ev === 'envio' ? DEFS_FIESTA : '') : ''}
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
<radialGradient id="anillo"><stop offset=".6" stop-color="#ff9a78" stop-opacity="0"/><stop offset=".69" stop-color="#ffa784" stop-opacity=".1"/><stop offset=".75" stop-color="#ffe2c8" stop-opacity=".17"/><stop offset=".82" stop-color="#e8eeff" stop-opacity=".12"/><stop offset=".91" stop-color="#b4c4ff" stop-opacity=".045"/><stop offset="1" stop-color="#b4c4ff" stop-opacity="0"/></radialGradient>
<linearGradient id="sierra" x1="0" y1="520" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#18213f"/><stop offset="1" stop-color="#121a33"/></linearGradient>
<linearGradient id="placa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2748"/><stop offset="1" stop-color="#10172d"/></linearGradient>
<linearGradient id="meG" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="bruma" x1="0" y1="${H - 120}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a3a6a" stop-opacity="0"/><stop offset="1" stop-color="#2a3a6a" stop-opacity=".5"/></linearGradient>
<filter color-interpolation-filters="sRGB" id="bl1" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter color-interpolation-filters="sRGB" id="bl3" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="2.5 4"/></filter>
<filter color-interpolation-filters="sRGB" id="bl8" x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="8"/></filter>
${NUBES.map(c => nubeDefs(c.id, c.d, c.bultos) + `<linearGradient id="${c.id}g" x1="0" y1="${-c.h}" x2="0" y2="${f1(c.h * 0.25)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b3561"/><stop offset=".45" stop-color="#1e264a"/><stop offset=".8" stop-color="#131934"/><stop offset="1" stop-color="#0f142b"/></linearGradient>`).join('')}
<radialGradient id="nLz" cx=".8" cy="-.15" r=".95"><stop offset="0" stop-color="#b3bfe8" stop-opacity=".95"/><stop offset=".3" stop-color="#8391c2" stop-opacity=".6"/><stop offset=".55" stop-color="#4c588a" stop-opacity=".18"/><stop offset=".78" stop-color="#4c588a" stop-opacity="0"/></radialGradient>
<radialGradient id="nAm" cx=".8" cy="-.15" r=".95"><stop offset="0" stop-color="#ffb877" stop-opacity=".42"/><stop offset=".5" stop-color="#e88a4a" stop-opacity=".14"/><stop offset="1" stop-color="#e88a4a" stop-opacity="0"/></radialGradient>
<filter color-interpolation-filters="sRGB" id="sn" x="-.1" y="-.6" width="1.2" height="2.2"><feGaussianBlur stdDeviation="6"/></filter><filter color-interpolation-filters="sRGB" id="sv" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.1"/></filter>
<linearGradient id="cola" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f0907"/><stop offset=".65" stop-color="#1c120e"/><stop offset="1" stop-color="#2e221d"/></linearGradient>
<linearGradient id="pz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c4ea"/><stop offset="1" stop-color="#4f5a84"/></linearGradient>
<linearGradient id="by" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b0a11"/><stop offset=".6" stop-color="#1c1a25"/><stop offset="1" stop-color="#474257"/></linearGradient>
<radialGradient id="hoja" cx=".6" cy=".3" r=".8"><stop offset="0" stop-color="#1d4034"/><stop offset="1" stop-color="#0f261f"/></radialGradient>
${ev === 'compacta' ? `<linearGradient id="espF" x1="0" y1="${H}" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset=".15" stop-color="#03050c" stop-opacity="0"/><stop offset="1" stop-color="#03050c" stop-opacity=".55"/></linearGradient>` : ''}<radialGradient id="onda"><stop offset=".6" stop-color="#b6c4ee" stop-opacity="0"/><stop offset=".82" stop-color="#c2cef4" stop-opacity=".6"/><stop offset="1" stop-color="#b6c4ee" stop-opacity="0"/></radialGradient>
${ev === 'rayo' ? `<linearGradient id="nrF" x1="0" y1="-30" x2="0" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="nrM" maskUnits="userSpaceOnUse" x="-120" y="-360" width="900" height="440"><rect x="-120" y="-360" width="900" height="440" fill="url(#nrF)"/></mask>${nubeDefs('nr', NUBARRON.d, NUBARRON.bultos)}<linearGradient id="nrG" x1="0" y1="-280" x2="0" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c1e2e"/><stop offset=".5" stop-color="#10111b"/><stop offset="1" stop-color="#07080d"/></linearGradient><radialGradient id="nrL" cx=".62" cy="-.1" r=".9"><stop offset="0" stop-color="#363850" stop-opacity=".8"/><stop offset=".35" stop-color="#23243a" stop-opacity=".35"/><stop offset=".55" stop-color="#23243a" stop-opacity="0"/></radialGradient><radialGradient id="rojoC" cx="${f1(M.x)}" cy="${H}" r="820" gradientTransform="translate(0 ${H}) scale(1 .5) translate(0 ${-H})" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#93374a" stop-opacity=".55"/><stop offset=".35" stop-color="#6c2834" stop-opacity=".26"/><stop offset=".7" stop-color="#4a1e2a" stop-opacity=".07"/><stop offset="1" stop-color="#4a1e2a" stop-opacity="0"/></radialGradient><filter color-interpolation-filters="sRGB" id="bl6" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="6"/></filter><radialGradient id="rojo" cx="${f1(M.x)}" cy="${H + 70}" r="760" gradientTransform="translate(0 ${H + 70}) scale(1 .42) translate(0 ${-(H + 70)})" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8e3444" stop-opacity=".62"/><stop offset=".3" stop-color="#6c2834" stop-opacity=".36"/><stop offset=".65" stop-color="#4a1e2a" stop-opacity=".12"/><stop offset="1" stop-color="#4a1e2a" stop-opacity="0"/></radialGradient>` : ''}${BRILLOS.map((d, i) => `<path id="b${i}" d="${d}"/>`).join('')}<path id="si" d="${SIERRA}"/><path id="or" d="${ORILLA}"/><g id="fl">${FLOR}</g><g id="bo">${BOTON}</g>
<clipPath id="sobre"><rect x="1100" y="560" width="300" height="147"/></clipPath>
</defs><style>
.es{fill:#fff;animation-name:es;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes es{0%,100%{opacity:.25}50%{opacity:.95}}
.nb{animation-name:nb;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes nb{0%{transform:translateX(0);opacity:0}3%,97%{opacity:1}100%{transform:translateX(var(--dx));opacity:0}}
.tw{animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes tw{from{opacity:.3}to{opacity:1}}
.sw{animation-name:sw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes sw{from{transform:translateX(-5px)}to{transform:translateX(5px)}}
.ve{animation:ve 26s ease-in-out infinite alternate}@keyframes ve{from{transform:translateX(-14px)}to{transform:translateX(14px)}}
.nl{animation:nl 50s ease-in-out infinite alternate}@keyframes nl{from{transform:translateX(-30px)}to{transform:translateX(30px)}}
.rz{transform-box:fill-box;transform-origin:center;animation-name:rz;animation-timing-function:ease-out;animation-iteration-count:infinite}@keyframes rz{0%{transform:scale(.12);opacity:0}15%{opacity:.45}100%{transform:scale(1);opacity:0}}
.fg{animation-name:fg;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes fg{from{opacity:.65}to{opacity:1}}
.jc{animation-name:jc;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes jc{from{transform:rotate(-1deg)}to{transform:rotate(1.6deg)}}
.ns{animation:ns 2.7s 1 both}@keyframes ns{0%{transform:translateX(760px);animation-timing-function:cubic-bezier(.2,.7,.3,1)}32%{transform:translateX(0)}75%{transform:translateX(-30px);opacity:1}100%{transform:translateX(-90px);opacity:0}}
.lr{animation:lr 2.7s 1 both}@keyframes lr{0%{opacity:0}30%{opacity:.4}75%{opacity:.3}100%{opacity:0}}
.lt{animation:lt 2.7s 1 both}@keyframes lt{0%{opacity:0}30%{opacity:1}75%{opacity:.75}100%{opacity:0}}
.bz{animation:bz 3s 1 both}@keyframes bz{0%{transform:translateX(0);opacity:1;animation-timing-function:cubic-bezier(.45,0,.75,.6)}42%{transform:translateX(210px);opacity:0}43%{transform:translateX(-90px);opacity:0;animation-timing-function:linear}70%{transform:translateX(-50px);opacity:0;animation-timing-function:cubic-bezier(.2,.6,.4,1)}100%{transform:translateX(0);opacity:1}}
.qt{animation:qt 3s ease-in-out 1 both}@keyframes qt{0%,16%{opacity:1}40%,72%{opacity:.1}100%{opacity:1}}
.ep{opacity:0;animation:ep 3s ease-in-out 1 both}@keyframes ep{0%,20%{opacity:0}44%,70%{opacity:1}100%{opacity:0}}
.bt{opacity:0;animation:bt 3s linear 1 both}@keyframes bt{0%{transform:translateX(1392px);opacity:0}16%{opacity:1}76%{opacity:1}100%{transform:translateX(1238px);opacity:0}}
.ro{animation:ro 1.5s 2 both}@keyframes ro{0%{transform:translate(0,0) rotate(-34deg);animation-timing-function:cubic-bezier(.3,0,.6,1)}58%{transform:translate(0,0) rotate(28deg);animation-timing-function:ease-in-out}66%{transform:translate(0,-2.4px) rotate(24deg)}100%{transform:translate(0,0) rotate(-34deg)}}
.ie{font:600 10.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:2.2px;fill:#aab5d8}.iv{font:400 23px Georgia,'Times New Roman',serif;fill:#f1f3fb;text-anchor:end}
${ev === 'fugaz' || ev === 'cometa' ? compas.css(CSS_COMPAS) : ''}${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="${H}" fill="url(#cielo)"/>${estrellas}
<ellipse class="xa" cx="1320" cy="${H - 30}" rx="460" ry="110" fill="url(#brasa)" opacity="${M.a.toFixed(4)}"/>
<g class="xm" style="${posLuna(M)}"><circle r="240" fill="url(#haloP)"/><circle class="xa" r="240" fill="url(#haloA)" opacity="${M.a.toFixed(4)}"/><circle r="56" fill="url(#disco)"/><circle class="xa" r="56" fill="url(#ambar)" opacity="${M.a.toFixed(4)}"/>${textura(M.a)}</g>
${ev === 'cometa' ? evento : ''}${ev === 'compacta' ? `<g class="bz" ${ret}>${nubes}</g>` : nubes}${ev === 'rayo' ? evento : ''}
<use href="#si" fill="url(#sierra)"/>
<rect y="${H - 120}" width="1600" height="120" fill="url(#bruma)"/>
<use href="#or" fill="#070b18"/>
<rect y="${H}" width="1600" height="${1000 - H}" fill="url(#lago)"/>
<g opacity=".55" filter="url(#bl3)" transform="matrix(1 0 0 -1 0 ${2 * H})"><use href="#si" fill="#141c36"/><use href="#or" fill="#060914"/></g>
<g class="nl" style="${fase(100, 1, 0, 2)}"><path d="${NIEBLA}" fill="#8796c8" opacity=".14" filter="url(#bl8)"/></g>
${quieto(`<g class="ve" style="${fase(52, 1, 0, 2)}"><path d="${VETAS}" fill="#8ea0d8" opacity=".16"/></g>
${reflejo}${conVelo(0, ondas)}`)}${bote}${boya}${ninfeas}${ev === 'fugaz' ? evento : ''}${tinte}${clawd}${juncos}${indicador}
</svg>`
}

