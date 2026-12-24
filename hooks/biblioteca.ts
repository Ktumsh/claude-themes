import { AMBAR, apretar, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, mezcla, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, TRANS_MS, transcurrido, unidad, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, cuadrilla, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, GLOBO, type P, paseo, recorrido, retrasoTarea, sombra, sprite, type Tarea, zetas } from './clawd.ts'

const { r: rnd, n: ent } = azar(18470613)
const f1 = (v: number) => +v.toFixed(1)
type Parada = [number, string, number?]
const paradas = (ps: Parada[]) => ps.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')
const lin = (id: string, attrs: string, ps: Parada[]) => `<linearGradient id="${id}" ${attrs}>${paradas(ps)}</linearGradient>`
const radial = (id: string, ps: Parada[], attrs = '') => `<radialGradient id="${id}" ${attrs}>${paradas(ps)}</radialGradient>`
const VERT = 'x1="0" y1="0" x2="0" y2="1"'
const USO = 'gradientUnits="userSpaceOnUse"'

const poli = (p: P[]) => {
  let [a, b] = [0, 0]
  return `${p
    .map(([x, y], i) => {
      const [u, v] = [f1(x), f1(y)]
      const d = i ? `${i === 1 ? 'l' : ' '}${f1(u - a)} ${f1(v - b)}` : `M${u} ${v}`
      ;[a, b] = [u, v]
      return d
    })
    .join('')}Z`
}
const caja = (x: number, y: number, w: number, h: number) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}z`
const espejo = (html: string) => `<g transform="matrix(-1 0 0 1 1600 0)">${html}</g>`

// Punto de fuga de la nave: el plano k se dibuja a escala k respecto de él.
const [VX, VY] = [800, 450]
const pr = (x: number, y: number, k: number): P => [VX + (x - VX) * k, VY + (y - VY) * k]

const TONOS = ['#7d2b2d', '#2f6149', '#2d4a69', '#a8752f', '#6d4326', '#b59f72', '#5a3350', '#97502d', '#2c6466']
const tono = () => {
  const u = rnd()
  return [0.18, 0.33, 0.47, 0.58, 0.72, 0.79, 0.86, 0.94, 1].findIndex(k => u <= k)
}

type Libro = { x: number; b: number; w: number; h: number; t: number; e: number }
class Lomos {
  tonos: string[] = TONOS.map(() => '')
  sombra = ''
  luz = ''
  brillo = ''
  oro = ''
  filete = ''
  tejuelo = ''
  canto = ''
  pone({ x, b, w, h, t, e }: Libro) {
    const y = b - h
    const [i, j] = [Math.round(x + w * 0.16), Math.round(x + w * 0.7)]
    const alto = Math.round(h)
    this.tonos[t] += `M${f1(x)} ${f1(b)}v${f1(-h)}q${f1(w / 2)}-3 ${w} 0v${f1(h)}z`
    this.sombra += caja(j, y, f1(x + w - j), h)
    this.brillo += `M${i + 1.5} ${f1(y)}v${f1(h)}`
    if (e < 0.62) for (const k of e < 0.3 ? [0.12, 0.16, 0.8] : [0.09, 0.27, 0.72, 0.88]) this.filete += `M${f1(x)} ${f1(y + Math.round(alto * k) + 0.7)}h${w}`
    if (e > 0.42 && e < 0.86 && w > 12) this.tejuelo += caja(x + 1, y + Math.round(h * 0.3), w - 2, Math.round(h * 0.17))
    const c = Math.round((y - VY) * 0.018 + 2)
    if (b > VY + 60) this.canto += `M${Math.round(x + 1)} ${Math.round(y - 1)}l1-${c}h${Math.round(w - 2)}l-1 ${c}z`
  }
  apoya({ x, b, w, h, t }: Libro) {
    const a = 0.2 + (w % 1) * 0.12
    const [s, c] = [Math.sin(a), Math.cos(a)]
    const en = (u: number, v: number): P => [x + h * s + u * c - v * s, b - u * s - v * c]
    const tira = (u0: number, u1: number, v0: number, v1: number) => poli([en(u0, v0), en(u0, v1), en(u1, v1), en(u1, v0)])
    this.tonos[t] += tira(0, w, 0, h)
    this.sombra += tira(w * 0.7, w, 0, h)
    this.luz += tira(w * 0.16, w * 0.3, 0, h)
    this.oro += tira(0, w, h * 0.84, h * 0.86) + tira(0, w, h * 0.2, h * 0.22)
  }
  acuesta(x: number, b: number, w: number, h: number, t: number) {
    this.tonos[t] += caja(x, b - h, w, h)
    this.sombra += caja(x, b - 4, w, 4)
    this.luz += caja(x, b - h + 1, w, 2)
    this.oro += caja(x + 7, b - h, 1.6, h) + caja(x + w - 10, b - h, 1.6, h)
  }
  svg() {
    const p = (d: string, fill: string, o?: number) => (d ? `<path d="${d}" fill="${fill}"${o ? ` fill-opacity="${o}"` : ''}/>` : '')
    return this.tonos.map((d, i) => p(d, TONOS[i]!)).join('') + p(this.canto, '#c2b088', 0.5) + p(this.tejuelo, '#140c0a', 0.5) + p(this.luz, '#fff', 0.12) + (this.brillo ? `<path d="${this.brillo}" stroke="#fff" stroke-opacity=".12" stroke-width="2.7"/>` : '') + p(this.sombra, '#000', 0.34) + p(this.oro, '#e0b660', 0.72) + (this.filete ? `<path d="${this.filete}" stroke="#e0b660" stroke-opacity=".72" stroke-width="1.4"/>` : '')
  }
}

// Estante frontal: canto de cada tabla y base de los libros vista desde la altura del ojo.
const TABLAS = [262, 366, 470, 580, 692, 800]
const PISO_LIBRO = (y: number) => Math.round(y - Math.max(0, y - VY) * 0.022)
const TECHO = 158
type Tanda = { sale: number; libros: Libro[]; acostados: [number, number, number, number, number][]; x0: number; apoya: boolean }

function surtir(x0: number, x1: number, fila: number, llena = 1): Tanda[] {
  const b = PISO_LIBRO(TABLAS[fila]!)
  const alto = TABLAS[fila]! - (fila ? TABLAS[fila - 1]! + 11 : TECHO)
  const tandas: Tanda[] = []
  let x = x0
  while (x < x1 - 9) {
    const t: Tanda = { sale: 0, libros: [], acostados: [], x0: x, apoya: rnd() < (x === x0 ? 0.3 : 0.75) }
    const n = 3 + Math.floor(rnd() * 5)
    if (llena === 1 && x > x0 + 20 && x1 - x > 76 && rnd() < 0.16) {
      let y = b
      const w0 = Math.round(ent(56, 70))
      for (let i = 0; i < 3 + Math.floor(rnd() * 2); i++) {
        const [w, h] = [w0 - Math.round(ent(0, 12)), Math.round(ent(9, 14))]
        t.acostados.push([x + Math.round(ent(1, 5)), y, w, h, tono()])
        y -= h
      }
      x += w0 + 5
    } else {
      const serie = rnd() < 0.3 ? { w: ent(12, 17), h: alto * (0.74 + rnd() * 0.14), t: tono(), e: rnd() } : null
      for (let i = 0; i < n && x < x1 - 9; i++) {
        const w = Math.min(Math.round(serie?.w ?? ent(9, 25)), x1 - x)
        t.libros.push({ x: f1(x), b, w: f1(w), h: Math.round(serie?.h ?? alto * (0.62 + rnd() * 0.31)), t: serie?.t ?? tono(), e: serie?.e ?? rnd() })
        x += w + (rnd() < 0.12 ? Math.round(ent(1, 4)) : 0)
      }
    }
    tandas.push(t)
  }
  return tandas
}

const BAHIAS: [number, number][] = [[-20, 172], [188, 370]]
const estanteria = (dx: number) => {
  const bahias = BAHIAS.map(([a, b]): [number, number] => (dx ? [1600 - b, 1600 - a] : [a, b]))
  const huecos = TABLAS.flatMap((_, i) => bahias.map(([a, b]) => surtir(a, b, i)))
  const todas = huecos.flat()
  const orden = todas.map(t => ({ t, u: rnd() })).sort((a, b) => a.u - b.u)
  orden.forEach(({ t }, i) => (t.sale = 0.03 + (1.1 * (i + 0.5)) / orden.length))
  return huecos
}
const [ESTANTE_I, ESTANTE_D] = [estanteria(0), estanteria(1)]

// Cada tanda que sale deja su último libro apoyado en el vecino, si el vecino sigue en pie.
function apoyado(tandas: Tanda[], i: number, c: number): Libro | null {
  const [t, previa] = [tandas[i]!, tandas[i - 1]]
  const [b, v] = [t.libros[2], previa?.libros.at(-1)]
  return t.sale <= c && b && t.apoya && (!previa || (previa.sale > c && v && v.h > b.h * 0.86)) ? { ...b, x: t.x0 } : null
}

// Entre dos contextos: lo que no cambia, y lo que entra o sale repartido en tres olas.
const OLAS = 3
function librosEn(huecos: Tanda[][], c: number, cA: number) {
  const fijos = new Lomos()
  const [entran, salen] = [0, 1].map(() => Array.from({ length: OLAS }, () => new Lomos())) as [Lomos[], Lomos[]]
  for (const tandas of huecos)
    tandas.forEach((t, i) => {
      const ola = Math.min(OLAS - 1, Math.max(0, Math.floor((OLAS * (t.sale - cA)) / (c - cA || 1))))
      const [en, enA] = [t.sale > c, t.sale > cA]
      if (en || enA) {
        const l = en && enA ? fijos : (en ? entran : salen)[ola]!
        t.libros.forEach(b => l.pone(b))
        t.acostados.forEach(a => l.acuesta(...a))
      }
      const [a, aA] = [apoyado(tandas, i, c), apoyado(tandas, i, cA)]
      if (a || aA) (a && aA ? fijos : (a ? entran : salen)[ola]!).apoya((a ?? aA)!)
    })
  const grupo = (clase: string, o: number) => (l: Lomos, j: number) => {
    const html = l.svg()
    return html && `<g class="${clase}${j}" opacity="${o}">${html}</g>`
  }
  return apretar(fijos.svg() + salen.map(grupo('sl', 0)).join('') + entran.map(grupo('el', 1)).join(''))
}

// Carpintería verde botella con filetes dorados; coordenadas del lado izquierdo en el plano k = 1.
function mueble(x0: number, cerca: boolean) {
  const w = 400 - x0
  const tablas = TABLAS.map(y => caja(x0, y, 374 - x0, 10)).join('')
  const cantoAlto = TABLAS.filter(y => y > VY).map(y => caja(x0, y - (y - VY) * 0.045, 374 - x0, (y - VY) * 0.045)).join('')
  const bajo = TABLAS.slice(0, 5).map(y => caja(x0, y + 10, 374 - x0, 16)).join('')
  return {
    fondo: `<path d="${caja(x0, 150, w, 660)}" fill="#081814"/><path d="${cantoAlto}" fill="#2a4a3c"/>`,
    frente:
      `<path d="${bajo}${caja(x0, TECHO - 10, w, 24)}" fill="url(#bajo)"/><path d="${tablas}" fill="#24493a"/><path d="${TABLAS.map(y => caja(x0, y, 374 - x0, 1.8)).join('')}" fill="#5c8a70" fill-opacity=".7"/>` +
      (cerca ? `<path d="${caja(172, 150, 12, 652)}" fill="#24493a"/><path d="${caja(184, 150, 7, 652)}" fill="#0c211a"/><path d="${caja(177, 158, 1.6, 640)}" fill="#c79a4b" fill-opacity=".6"/>` : '') +
      `<path d="${caja(370, 150, 30, 656)}" fill="url(#pilastra)"/><path d="${caja(376, 186, 2, 586)}${caja(384, 186, 2, 586)}${caja(392, 186, 2, 586)}" fill="#071510" fill-opacity=".6"/><path d="${caja(366, 168, 36, 9)}${caja(366, 782, 36, 9)}" fill="#c79a4b"/>` +
      `<path d="${caja(x0, 806, w + 4, 26)}" fill="#1d3d30"/><path d="${caja(x0, 806, w + 4, 2)}" fill="#c79a4b" fill-opacity=".55"/><path d="${caja(x0, 822, w + 4, 10)}" fill="#0b1f18"/>` +
      `<path d="M${x0} 108H410L404 128H402V158H${x0}Z" fill="url(#cornisa)"/><path d="${caja(x0, 108, 410 - x0, 3)}${caja(x0, 144, 402 - x0, 2.4)}" fill="#d3a656" fill-opacity=".85"/>`,
  }
}
const cant = (x: number, y: number) => pr(x, y, 0.87)
const vuelta = (x: number, y0: number, y1: number, k = 348 / (800 - x)) => poli([[x, y0], pr(x, y0, k), pr(x, y1, k), [x, y1]])
const costado = (tinte = 'url(#costado)') => {
  const q = (y0: number, y1: number, m = 0) => {
    const [a, b, c, d] = [[400 + m * 13, y0], pr(400, y0, 0.87 + m * 0.03), pr(400, y1, 0.87 + m * 0.03), [400 + m * 13, y1]] as P[]
    return poli([a!, b!, c!, d!])
  }
  return (
    `<path d="${q(112, 832)}" fill="${tinte}"/><path d="${q(196, 470, 1)}${q(500, 776, 1)}" fill="#0a1d17" fill-opacity=".55"/>`
  )
}
const VUELTAS =
    `<path d="${poli([[410, 108], pr(410, 108, 348 / 390), pr(404, 128, 348 / 396), [404, 128]])}" fill="#2b5646"/><path d="${vuelta(402, 128, 158)}" fill="#18372c"/><path d="${vuelta(404, 806, 832)}" fill="#122a21"/>` +
    `<path d="${vuelta(410, 108, 111)}${vuelta(402, 144, 146.4)}${vuelta(404, 806, 808)}" fill="#d3a656" fill-opacity=".6"/><path d="${vuelta(402, 168, 177, 0.97)}${vuelta(402, 782, 791, 0.97)}" fill="#7d602e"/>`

// Galería superior: baranda torneada y estantes en penumbra.
function galeria(x0: number, paso: number) {
  let bal = ''
  const n = Math.ceil((392 - x0) / paso)
  const mitad = n % 2 ? 0 : (n / 2) * paso
  for (let x = 392; x > (mitad ? 392 - mitad : x0); x -= paso) bal += `M${x - 3} 108l-1-5h8l-1 5zM${x - 2} 103c-5-14 3-20 1-37h4c-2 17 6 23 1 37z`
  let libros = ''
  for (const y of [-52, 44]) for (let x = 376; x > x0; ) {
    const w = ent(9, 22)
    const h = Math.round(ent(44, 72))
    if (y > 0 || x0 > 0) libros += caja(x - w, y - h, w - 0.8, h)
    x -= w
  }
  return (
    `<path d="${caja(x0, -190, 400 - x0, 300)}" fill="#0a1d18"/><path d="${libros}" fill="#24403a"/><path d="${caja(x0, 44, 380 - x0, 8)}${caja(x0, -52, 380 - x0, 8)}" fill="#17332a"/><path d="${caja(376, -190, 24, 300)}" fill="#1b3a2f"/>` +
    `<path d="${poli([[400, -190], cant(400, -190), cant(400, 112), [400, 112]])}" fill="#0c211b"/>` +
    `<g fill="#3a6a54"><path${mitad ? ' id="bl"' : ''} d="${bal}"/>${mitad ? `<use href="#bl" x="${-mitad}"/>` : ''}</g><path d="${caja(x0, 58, 400 - x0, 9)}" fill="#4a7a62"/><path d="${caja(x0, 58, 400 - x0, 2)}" fill="#d3a656" fill-opacity=".7"/><path d="${caja(386, 52, 18, 56)}" fill="url(#pilastra)"/><path d="${caja(383, 46, 24, 6)}${caja(384, 101, 22, 7)}" fill="#4a7a62"/><path d="${caja(383, 46, 24, 1.6)}" fill="#d3a656" fill-opacity=".7"/><circle cx="395" cy="40.500" r="5.500" fill="url(#bola)"/>`
  )
}

const RIB = `<path d="M400-170A400 400 0 0 1 800-570V-540A370 370 0 0 0 430-170Z" fill="#1f4335"/><path d="M430-170A370 370 0 0 1 800-540V-535A365 365 0 0 0 435-170Z" fill="#d3a656" fill-opacity=".42"/>`
const IMPOSTA =
  `<path d="${caja(286, -206, 122, 16)}" fill="#26503f"/><path d="${caja(286, -190, 116, 7)}" fill="#0c211b"/><path d="${vuelta(408, -206, -190)}" fill="#1c3f32"/><path d="${caja(286, -206, 122, 3)}${vuelta(408, -206, -203)}" fill="#d3a656" fill-opacity=".5"/>`
const MENSULA =
  '<path d="M400-162H434C433-138 418-134 414-112C411-100 406-94 400-90Z" fill="#285543"/><path d="M400-162H434C433-154 430-149 427-145C420-150 410-152 400-152Z" fill="#0a1d17" fill-opacity=".5"/><path d="M396-173H441V-162H396Z" fill="#2f5f4c"/><path d="M396-173H441V-170H396Z" fill="#d3a656" fill-opacity=".55"/>'
const MODULO = (() => {
  const surtido = () => {
    const l = new Lomos()
    TABLAS.forEach((_, i) => surtir(296, 370, i, 0).forEach(t => t.libros.forEach(b => l.pone({ ...b, e: b.e < 0.3 ? 0.61 : 0.95 }))))
    return l.svg()
  }
  const m = mueble(286, false)
  return apretar(`<g id="co">${costado()}</g><g id="cv">${VUELTAS}</g><g id="ma">${galeria(286, 17)}${IMPOSTA}${RIB}${MENSULA}${m.fondo}</g><g id="la">${surtido()}</g><g id="lb">${surtido()}</g><g id="mb"><use href="#co"/>${m.frente}<use href="#cv"/></g>`)
})()

const modulo = (l: string) => `<use href="#ma"/><use href="#l${l}"/><use href="#mb"/>`
const PLANOS = [0.3, 0.385, 0.51, 0.7]
const NAVE = PLANOS.map((k, i) => {
  const t = `translate(${f1(VX * (1 - k))} ${f1(VY * (1 - k))}) scale(${k})`
  return `<g transform="${t}">${modulo('ab'[i % 2]!)}${espejo(modulo('ba'[i % 2]!))}</g><rect x="-20" y="-20" width="1640" height="1040" fill="url(#bruma)" fill-opacity="${[0.5, 0.46, 0.44, 0.5][i]}"/>`
}).join('')

// Fondo de la nave: muro, ventanal y bóveda. El ventanal va sobre la bruma para que la luna se vea nítida.
const MURO = '<path d="M700 545V295A100 100 0 0 1 900 295V545Z" fill="#12332b"/>'
const PINO = 'M0-44l2 7-1 1 4 6-2 1 5 7-3 0 6 8-4 1 6 9-5-1 1 5H-2l0-5-6 2 5-9-4 0 5-8-2 0 3-8-1 0z'
const LUNA: P = [829, 278]
const VENTANAL = (() => {
  const arco = (m: number) => `M${738 + m} 512V${300}A${62 - m} ${62 - m} 0 0 1 ${862 - m} 300V512Z`
  const plomos = [758, 779, 800, 821, 842].map(x => { const h = x === 800 ? 12 : x === 779 || x === 821 ? 8 : 0; return caja(x - 0.8, 250 - h, x === 800 ? 3 : 1.6, 262 + h) }).join('') + [300, 342, 384, 426, 468].map(y => caja(738, y, 124, 1.6)).join('')
  const pinos = [[745, 497, 1.5], [757, 500, 1.1], [738, 492, 1.1], [768, 497, 0.75], [778, 499, 0.5], [823, 499, 0.55], [833, 499, 0.85], [856, 497, 1.55], [846, 501, 1.15], [863, 494, 1]].map(([x, y, k]) => `<use href="#pi" transform="translate(${x} ${y})scale(${k})"/>`).join('')
  return (
    `<path d="${arco(-7)}" fill="#1f4b40"/><clipPath id="vt"><path d="${arco(0)}"/></clipPath><g clip-path="url(#vt)"><path d="M730 230H870V512H730z" fill="url(#noche)"/><path d="M752 296h1.200v1.200h-1.200zM768 268h1v1h-1zM789 254h1.300v1.300h-1.300zM791 318h1v1h-1zM748 340h1v1h-1zM811 336h1.200v1.200h-1.200zM770 326h1v1h-1zM854 322h1v1h-1z" fill="#e2f6ea" fill-opacity=".8"/>` +
    `<circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="90" fill="url(#lunaHalo)"/><g transform="translate(${LUNA.join(' ')})">${discoLunar(13, '#6f9c98')}</g>` +
    '<path d="M738 412l9-8 6 4 12-17 7 6 5-5 10 14 6-4 9 11 12-14 8 7 13-22 9 12 6-4 14 18v66H738z" fill="#2e676b"/><path d="M765 391l7 6 5-5 10 14-7 1-5-6-3 6zM835 384l9 12 6-4 12 16-9-2-6-4-2 8-6-12zM814 398l8 7 3-5-1 10-7-3z" fill="#7fb9ae" fill-opacity=".45"/><path d="M738 440C756 428 772 436 790 432S826 440 862 424V470H738z" fill="#20525a"/>' +
    '<path d="M738 462H862V492H738z" fill="#3b7779"/><path d="M819 466h20v1.200h-20zM823 470.500h15v1.200h-15zM816 475h22v1.300h-22zM824 480h11v1.300h-11zM818 485h19v1.400h-19zM768 469h13v1h-13zM780 478h16v1h-16z" fill="#e6f8ea" fill-opacity=".6"/>' +
    `<path d="M738 490C760 482 778 496 800 495S842 484 862 491V512H738z" fill="#0c2f2d"/><g fill="#0c2f2d"><path id="pi" d="${PINO}"/>${pinos}</g></g>` +
    `<path d="${plomos}" fill="#0c2822"/><path d="M730 512h140v7H730z" fill="#316453"/><path d="M730 519h140v3H730z" fill="#061712" fill-opacity=".5"/>`
  )
})()
const NERVIOS = [200, 222, 245, 270, 295, 318, 340].map(a => {
  const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]
  return `M${f1(800 + 100 * c)} ${f1(295 + 100 * s)}L${f1(800 + 640 * c)} ${f1(VY - 992 + 640 * s)}`
}).join('')

// Piso de tablas en fuga y alfombra central.
const PISO = (() => {
  let juntas = ''
  for (let i = -15; i <= 15; i++) juntas += `M${f1(VX + i * 14 + 3)} 545L${f1(VX + (i * 14 + 3) * 0 + (i * 14 + 3) * (570 / 95))} 1020`
  let testas = ''
  for (let i = -15; i < 15; i++) for (let j = 0; j < 3; j++) {
    const y = 560 + 460 * rnd() ** 1.4
    if (j) continue
    const e = (y - VY) / 95
    testas += `M${f1(VX + (i * 14 + 3) * e)} ${f1(y)}h${f1(14 * e)}`
  }
  const f = (a: number, k0 = 0.25, k1 = 1.5) => poli([pr(VX - a, 830, k0), pr(VX + a, 830, k0), pr(VX + a, 830, k1), pr(VX - a, 830, k1)])
  const banda = (a: number, b: number) => poli([pr(VX + a, 830, 0.25), pr(VX + b, 830, 0.25), pr(VX + b, 830, 1.5), pr(VX + a, 830, 1.5)])
  return (
    `<path d="M-20 545H1620V1020H-20Z" fill="url(#piso)"/><path d="${juntas}${testas}" fill="none" stroke="#050b08" stroke-opacity=".55" stroke-width="1.5"/>` +
    `<path d="${f(178)}" fill="url(#alfombra)"/><path d="${banda(-168, -160)}${banda(160, 168)}${banda(-150, -147)}${banda(147, 150)}" fill="#c79a4b" fill-opacity=".36"/><path d="${f(150)}" fill="url(#lunaPiso)"/><path d="${[-26, -13, 0, 13, 26].map(x => `M${800 + x} 546L${f1(800 + x * 2.1)} 650`).join('')}M762 558h76M754 578h92M742 606h116" fill="none" stroke="#0b1e18" stroke-opacity=".3" stroke-width="1.6"/>`
  )
})()

const LADO = mueble(-70, true)
const DEFS_CERCA = apretar(`<g id="cf">${LADO.fondo}</g><g id="cg"><use href="#co"/>${galeria(-70, 21)}${LADO.frente}<use href="#cv"/></g>`)
const [CERCA_FONDO, CERCA_FRENTE] = ['<use href="#cf"/>', '<use href="#cg"/>']
const SILUETA = `M-70-20H${cant(400, 0)[0]}V${f1(cant(400, 832)[1])}L404 832H-70Z`

// Pilas: cada libro acostado es una caja en fuga; las caras superiores van primero y los frentes las tapan.
type Tumbado = { x0: number; x1: number; h: number; t: number; lomo: boolean; e: number }
const apilar = (n: number, largo: number): Tumbado[] => {
  let [deriva, previo] = [0, -1]
  return Array.from({ length: n }, (_, i) => {
    let t = tono()
    while (t === previo) t = tono()
    previo = t
    deriva += Math.round(ent(-7, 7))
    deriva = Math.max(-13, Math.min(13, deriva))
    const l = 2 * Math.round((largo / 2) * (1 - i * 0.012) * (0.8 + rnd() * 0.32))
    return { x0: deriva - l / 2, x1: deriva + l / 2, h: Math.round(ent(13, 27)), t, lomo: rnd() < 0.62, e: rnd() }
  })
}
function pila(cx: number, base: number, libros: Tumbado[], n: number, desde = 0) {
  if (n <= desde) return ''
  const F = 0.945
  const tapas = TONOS.map(() => '')
  const frentes = TONOS.map(() => '')
  let [luz, lado, hojas, vetas, oro, brillo, sombra] = ['', '', '', '', '', '', '']
  let y = base
  libros.slice(0, n).forEach(({ x0, x1, h, t, lomo, e }, i) => {
    const [a, b, y1] = [cx + x0, cx + x1, y - h]
    if (i < desde) return void (y = y1)
    const izq = cx < VX
    const lx = izq ? b : a
    if (y1 > VY) {
      const encima = i < n - 1 ? libros[i + 1]!.h - 1 : 99
      const k = Math.max(F, 1 - encima / (y1 - VY))
      const tapa = poli([[a, y1], pr(a, y1, k), pr(b, y1, k), [b, y1]])
      tapas[t] += tapa
      if (i === n - 1) luz += tapa
    }
    const cara = poli([[lx, y], [lx, y1], pr(lx, y1, F), pr(lx, y, F)])
    frentes[t] += caja(a, y1, b - a, h) + cara
    lado += cara
    if (lomo) {
      for (const k of e < 0.5 ? [0.12, 0.17, 0.83, 0.88] : [0.1, 0.3, 0.7, 0.9]) oro += caja(Math.round(mezcla(a, b, k)), y1, 1.7, h)
      if (e > 0.35) sombra += caja(Math.round(mezcla(a, b, 0.4)), y1 + Math.round(h * 0.2), Math.round((b - a) * 0.2), Math.round(h * 0.6))
    } else {
      hojas += caja(a + 4, y1 + 2.6, b - a - 8, h - 5.2)
      vetas += [0.36, 0.52, 0.7].map(k => `M${f1(a + 4)} ${f1(y1 + h * k)}h${f1(b - a - 8)}`).join('')
    }
    brillo += caja(a, y1, b - a, 1.5)
    sombra += caja(a, y - Math.round(h * 0.24), b - a, Math.round(h * 0.24))
    y = y1
  })
  const tonos = (ds: string[]) => ds.map((d, i) => (d ? `<path d="${d}" fill="${TONOS[i]}"/>` : '')).join('')
  return apretar(
    tonos(tapas) + (luz ? `<path d="${luz}" fill="#fff0c8" fill-opacity=".16"/>` : '') + tonos(frentes) + `<path d="${lado}" fill="#020806" fill-opacity=".5"/>` +
      `<path d="${hojas}" fill="#cbb689"/><path d="${vetas}" stroke="#7a6540" stroke-opacity=".55" stroke-width="1"/><path d="${sombra}" fill="#000" fill-opacity=".3"/><path d="${brillo}" fill="#fff" fill-opacity=".2"/><path d="${oro}" fill="#e0b660" fill-opacity=".8"/>`,
  )
}
// Cuántos libros tiene cada pila según el contexto: [al 0 %, al 100 %, desde qué contexto empieza].
const pilaEn = (cx: number, base: number, libros: Tumbado[], n: number, nA: number, pie = '') => {
  const [lo, hi] = [Math.min(n, nA), Math.max(n, nA)]
  let html = lo ? pie + pila(cx, base, libros, lo) : ''
  for (let k = 0; k < OLAS; k++) {
    const [a, b] = [lo + Math.round(((hi - lo) * k) / OLAS), lo + Math.round(((hi - lo) * (k + 1)) / OLAS)]
    if (b > a) html += `<g class="${n > nA ? `ep${k}` : `sp${OLAS - 1 - k}`}" opacity="${+(n > nA)}">${a ? '' : pie}${pila(cx, base, libros, b, a)}</g>`
  }
  return html
}
const cuenta = (c: number, min: number, max: number, desde = 0) => min + Math.round((max - min) * Math.max(0, (c - desde) / (1 - desde)))
const P_BANCO = apilar(17, 118)
const P_PISO = apilar(24, 128)
const P_BAJA = apilar(13, 104)
const P_MESA = apilar(11, 104)
const P_MESA2 = apilar(16, 92)

const taburete = (x: number, y: number, w: number, piso: number) => {
  const [a, b] = [x - w / 2, x + w / 2]
  const F = 0.9
  const pata = (px: number, d: number) => `M${px} ${y + 8}h11l${d} ${piso - y - 8}h-10z`
  return (
    `<path d="${poli([pr(a + 6, y + 10, F), pr(a + 16, y + 10, F), pr(a + 13, piso, F), pr(a + 4, piso, F)])}${poli([pr(b - 16, y + 10, F), pr(b - 6, y + 10, F), pr(b - 2, piso, F), pr(b - 12, piso, F)])}" fill="#1d0f09"/>` +
    `<path d="${poli([[a - 4, y], pr(a - 4, y, F), pr(b + 4, y, F), [b + 4, y]])}" fill="#8a5432"/><path d="${pata(a + 4, -4)}${pata(b - 15, 4)}${caja(a + 6, y + 52, w - 12, 9)}" fill="url(#nogal)"/><path d="${caja(a - 4, y, w + 8, 11)}" fill="#6b3d24"/><path d="${caja(a - 4, y, w + 8, 1.8)}" fill="#c98b56" fill-opacity=".7"/>`
  )
}

const ESCALERA = (() => {
  const [y0, y1] = [168, 884]
  const riel = (x: number, d: number, w: number) => `M${x + d} ${y0}h${w}L${x + w} ${y1}h${-w}z`
  let peldanos = ''
  let cantos = ''
  for (let y = 214; y < 860; y += 53) {
    const d = 10 * (1 - (y - y0) / (y1 - y0))
    peldanos += caja(66 + d, y, 88 - 2 * d, 9)
    cantos += caja(66 + d, y, 88 - 2 * d, 2)
  }
  const cuerpo = `${riel(56, 10, 11)}${riel(153, -10, 11)}${peldanos}`
  return (
    `<path d="${caja(-70, 176, 442, 5)}" fill="#a97f3c"/><path d="${caja(-70, 176, 442, 1.6)}" fill="#f0cf8a" fill-opacity=".8"/><circle cx="373" cy="178.5" r="5" fill="url(#bola)"/>` +
    `<use href="#ec" transform="translate(-15 9)" fill="#020705" fill-opacity=".45"/><g fill="url(#riel)"><path id="ec" d="${cuerpo}"/></g><path d="${cantos}${riel(56, 10, 2.4)}${riel(153, -10, 2.4)}" fill="#d59a63" fill-opacity=".6"/>` +
    `<path d="M66 190V172a7 7 0 0 1 14 0v5h-4v-5a3 3 0 0 0-5 0v18zM141 190V172a7 7 0 0 1 14 0v5h-4v-5a3 3 0 0 0-5 0v18z" fill="#c79a4b"/>`
  )
})()

// Aplique de la pilastra izquierda: la lámpara que después late en ámbar.
const APLIQUE: P = [385, 322]
const aplique = `<g transform="translate(${APLIQUE[0]} ${APLIQUE[1]})"><path d="M-7 34h14l-2 44-5 8-5-8z" fill="url(#laton)"/><path d="M-3 60C-2 50 4 52 3 34h-6c1 10-6 14 0 26z" fill="#7a5526"/><path d="M-13 27h26l-5 10H-8z" fill="url(#laton)"/><path d="M-9 27C-23 14-17-6-9-14L-8-27H8L9-14C17-6 23 14 9 27Z" fill="url(#tulipa)"/><path d="M0 22C-7 15-4 6 0-4C4 6 7 15 0 22Z" fill="#ffe9b0"/><path d="M-11 20C-17 10-14-3-8-10" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/><path d="M-9-29h18v3H-9z" fill="#c79a4b"/></g>`

// Escritorio: tapa en fuga y cajoneras de nogal.
const [KF, KA] = [1.25, 1.04]
const MESA_Y = 714
const mesaK = (k: number) => VY + ((MESA_Y - VY) * k) / KF
const FONDO_Y = mesaK(KA)
const MESA_X = 1138
const MESA_XA = VX + ((MESA_X - VX) * KA) / KF
const ESCRITORIO = (() => {
  const cajon = `<g id="cj"><path d="${caja(0, 0, 158, 57)}" fill="#170c07"/><path d="${caja(2, 2, 154, 53)}" fill="url(#cajon)"/><path d="${caja(9, 8, 140, 1.6)}" fill="#d08f58" fill-opacity=".4"/><path d="M64 26h6c0 9 18 9 18 0h6c0 17-30 17-30 0z" fill="#d3a656"/></g><use href="#cj" y="61"/><use href="#cj" y="122"/>`
  const lado = poli([[MESA_X + 12, MESA_Y + 20], pr(MESA_X + 12, MESA_Y + 20, KA / KF), pr(MESA_X + 12, 925, KA / KF), [MESA_X + 12, 925]])
  return apretar(
    `<path d="M1090 ${f1(pr(0, 925, KA / KF)[1])}L1120 940H1640V850Z" fill="#010403" fill-opacity=".5"/><path d="${lado}" fill="#1c0f09"/><path d="${caja(MESA_X + 12, MESA_Y + 18, 500, 207)}" fill="url(#frente)"/><path d="${caja(1336, MESA_Y + 34, 170, 191)}" fill="#0d0704"/><path d="M1506 748V939L1444 887V748z" fill="#241109"/><path d="M1336 939V887H1444L1506 939z" fill="#160d08"/><path d="M1336 748H1506V770H1336z" fill="url(#bajo)"/>` +
      `<g id="cjs" transform="translate(1164 ${MESA_Y + 34})">${cajon}</g><use href="#cjs" transform="translate(562)scale(.823 1)"/>` + `<path d="M1146 931H1336V941H1146zM1506 931H1640V941H1506z" fill="#2a160d"/><path d="M1146 931H1336V932.500H1146zM1506 931H1640V932.500H1506z" fill="#d08f58" fill-opacity=".35"/>` +
      `<path d="${poli([[MESA_X, MESA_Y], [MESA_XA, FONDO_Y], [1640, FONDO_Y], [1640, MESA_Y]])}" fill="url(#tapa)"/><path d="${poli([[1176, MESA_Y - 9], pr(1176, MESA_Y - 9, 0.9), [1640, pr(0, MESA_Y - 9, 0.9)[1]], [1640, MESA_Y - 9]])}" fill="#1e4a39"/>` +
      `<path d="${poli([[MESA_X, MESA_Y], [MESA_X, MESA_Y + 19], pr(MESA_X, MESA_Y + 19, KA / KF), [MESA_XA, FONDO_Y]])}" fill="#2a160d"/><path d="${caja(MESA_X, MESA_Y, 500, 19)}" fill="url(#cantoMesa)"/><path d="${caja(MESA_X, MESA_Y, 500, 2)}" fill="#f2b577" fill-opacity=".6"/><path d="${caja(MESA_X + 10, MESA_Y + 19, 490, 12)}" fill="#0a0504" fill-opacity=".6"/>`,
  )
})()

// Tubo neumático de vidrio con abrazaderas de latón y su estación sobre la mesa.
const TX = 1180
const [TUBO, ESTACION] = (() => {
  const abraza =
    `<g id="ab"><circle cx="${TX + 35}" cy="127.500" r="9" fill="#5e3f1a"/><circle cx="${TX + 35}" cy="126.800" r="8" fill="url(#laton)"/><path d="M${TX + 17} 124h18v7h-18z" fill="#8a6230"/><path d="M${TX + 17} 124h18v1.600h-18z" fill="#ffe2a0" fill-opacity=".5"/><circle cx="${TX + 36}" cy="127.500" r="3" fill="#ffe2a0"/><path d="M${TX - 19} 120h38v15h-38z" fill="url(#latonH)"/></g><use href="#ab" y="146"/><use href="#ab" y="312"/>`
  return [
    `<path d="M${TX - 14}-20h28V566h-28z" fill="url(#vidrio)"/><path d="M${TX - 9}-20h3.5V566h-3.5zM${TX + 8}-20h1.6V566h-1.6z" fill="#dff5ea" fill-opacity=".4"/>${abraza}`,
    `<g transform="translate(${TX} 693)"><path d="M-46 1C-30 8 34 8 50 0L46-8H-40Z" fill="#000" fill-opacity=".45"/><path d="M-32 0V-86C-32-104-20-112-19-128H19C20-112 32-104 32-86V0Z" fill="url(#latonH)"/><path d="M-36-8h72V2h-72zM-22-133h44v9h-44zM-34-92h68v5h-68z" fill="url(#latonH)"/><path d="M-36-8h72v1.6h-72zM-22-133h44v1.6h-44z" fill="#ffe7ad" fill-opacity=".7"/>` +
    `<path d="M-19-14V-52A19 19 0 0 1 19-52V-14Z" fill="#150c06"/></g>`,
  ] as const
})()
const CAPSULA = '<path d="M-11-14V-50a11 7 0 0 1 22 0V-14Z" fill="url(#capsula)"/><path d="M-11-50a11 7 0 0 1 22 0v3h-22zM-11-20h22v6h-22z" fill="#a33a2c"/><path d="M-6-43h12v19h-12z" fill="#efe2bf"/><path d="M-6-43l6 8 6-8" fill="none" stroke="#a58d5c" stroke-width="1.2"/>'
// Piloto de vidrio de la estación: después se enciende en verde o rojo.
const PILOTO: P = [TX, 693 - 78]
const piloto = `<g transform="translate(${PILOTO[0]} ${PILOTO[1]})"><circle r="8.5" fill="#5e3f1a"/><circle r="6.2" fill="#26332c"/><path d="M-3.6-1.5A4 4 0 0 1 .5-4.2" fill="none" stroke="#e8fff2" stroke-opacity=".7" stroke-width="1.5" stroke-linecap="round"/></g>`

const LIBRO_X = 1366
const LIBRO_ABIERTO = (() => {
  const [y0, y1] = [700, 672]
  const hoja = (s: 1 | -1) => {
    const x = (v: number) => LIBRO_X + s * v
    let renglones = ''
    for (let i = 0; i < 5; i++) {
      const k = 0.16 + i * 0.165
      const [a, b] = [mezcla(66, 58, k), mezcla(11, 10, k)]
      const y = mezcla(y0 - 5, y1 - 2, k)
      renglones += `M${f1(x(a - 5))} ${f1(y)}Q${f1(x((a + b) / 2))} ${f1(y - 5)} ${f1(x(b))} ${f1(y - 1)}`
    }
    return (
      `<path d="M${LIBRO_X} ${y0}C${x(16)} ${y0 - 9} ${x(46)} ${y0 - 8} ${x(70)} ${y0 - 3}L${x(62)} ${y1}C${x(42)} ${y1 - 5} ${x(16)} ${y1 - 6} ${LIBRO_X} ${y1 + 1}Z" fill="url(#hoja${s > 0 ? 'D' : 'I'})"/>` +
      `<path d="M${LIBRO_X} ${y0}C${x(16)} ${y0 - 9} ${x(46)} ${y0 - 8} ${x(70)} ${y0 - 3}V${y0 + 3}C${x(46)} ${y0 - 2} ${x(16)} ${y0 - 3} ${LIBRO_X} ${y0 + 5}Z" fill="#b39d6c"/><path d="${renglones}" fill="none" stroke="#6a5433" stroke-opacity=".6" stroke-width="1.3" stroke-dasharray="13 2.5 8 2 17 3"/>`
    )
  }
  return `<path d="M${LIBRO_X - 80} 706L${LIBRO_X - 66} 671H${LIBRO_X + 66}L${LIBRO_X + 80} 706Z" fill="#000" fill-opacity=".35"/><path d="M${LIBRO_X - 75} 704L${LIBRO_X - 65} 671H${LIBRO_X + 65}L${LIBRO_X + 75} 704Z" fill="#6f2527"/>${hoja(-1)}${hoja(1)}`
})()

const TINTERO = '<path d="M-15 1L-12-17C-12-22-7-22-7-26H7C7-22 12-22 12-17L15 1Z" fill="url(#tinta)"/><path d="M-8-30H8v5H-8z" fill="#c79a4b"/>'
const PLUMA = '<path d="M0 0C7-34 13-56 33-84C37-64 31-38 11-18Z" fill="#d9d2bd"/><path d="M0 0C9-34 17-58 33-84C23-54 13-30 3 0Z" fill="#8d8468"/>'

// Vela horaria: cinco tramos, uno por hora, y una regla de latón que conserva la medida completa.
const VELA = { x: 1251, base: 676, alto: 262, r: 23 }
const HORA = VELA.alto / 5
const ROMANOS = ['I', 'II', 'III', 'IV', 'V']
const altoVela = (l: number) => VELA.alto * (1 - l) + 5 * l
const PLATO = (() => {
  const { x, base, alto } = VELA
  let regla = ''
  for (let i = 0; i <= 5; i++) {
    const m = base - alto + i * HORA
    regla += caja(x + 42, m - 1, 12, 2.2)
    if (i < 5) for (const k of [0.25, 0.5, 0.75]) regla += caja(x + 41, m + HORA * k, 6, 1.2)
  }
  return apretar(
    `<path d="M${x - 62} ${base + 20}C${x - 30} ${base + 34} ${x + 26} ${base + 33} ${x + 48} ${base + 18}L${x + 40} ${base + 6}H${x - 40}Z" fill="#000" fill-opacity=".45"/>` +
      `<path d="M${x - 54} ${base + 5}C${x - 48} ${base + 25} ${x + 48} ${base + 25} ${x + 54} ${base + 5}Z" fill="url(#latonH)"/><path d="M${x - 54} ${base + 5}a54 11 0 0 1 108 0a54 11 0 0 1-108 0z" fill="url(#platillo)"/><path d="M${x - 54} ${base + 5}a54 11 0 0 0 108 0v2.5a54 11 0 0 1-108 0z" fill="#ffe09a" fill-opacity=".75"/>` +
      `<path d="${caja(x + 37, base - alto - 8, 5, alto + 16)}" fill="url(#latonH)"/><path d="M${x + 34} ${base - alto - 8}h11l-5.5-12z" fill="#d3a656"/><path d="${caja(x + 42, base - alto - 4, 41, alto + 8)}" fill="#a97f3c"/><path d="${caja(x + 42, base - alto - 2.5, 39.5, alto + 5)}" fill="#0d271e"/><path d="${regla}" fill="#e6bd6b"/>`,
  )
})()
const CHARCO = '<path d="M-43 6C-43-5-12-7 0-6S34-4 37 6C20 14-22 13-43 6Z" fill="#dcc596"/>'
const GOTAS = apretar(
  (() => {
    const d = [[-17, 58, 5], [-4, 48, 4], [9, 84, 6], [18, 56, 4.5]].map(([dx, h, w]) => `M${dx! - w!} 0C${dx! - w!} ${h! * 0.5} ${f1(dx! - w! * 0.7)} ${f1(h! * 0.7)} ${dx! - w!} ${h! - w!}a${w} ${w} 0 0 0 ${2 * w!} 0C${f1(dx! + w! * 0.7)} ${f1(h! * 0.7)} ${dx! + w!} ${h! * 0.5} ${dx! + w!} 0z`).join('')
    return `<path d="${d}" fill="#fff0cb"/><path d="${d}" transform="translate(1.5 0)" fill="url(#gota)"/>`
  })(),
)
// Las gotas se acortan con el cabo: nunca pasan del platillo.
const goteo = (l: number) => mezcla(0.62, 1, Math.min(1, l * 2)) * Math.min(1, (altoVela(l) - 1) / 86)
const fuerza = (l: number) => (l < 0.995 ? mezcla(1, 0.72, l ** 2) : 0)
const LLAMA = `<path d="M-1.2 8C-1.5 2 .5-3 1.5-8" fill="none" stroke="#2a150c" stroke-width="2.6" stroke-linecap="round"/><path d="M0 2C-15-6-12-26-5-42C-2-50 1-58 2-70C8-54 14-40 14-22C14-8 8 0 0 2Z" fill="url(#llama)"/><path d="M1-1C-8-7-7-21-2-32C1-38 2-42 2-48C7-37 9-27 9-17C9-8 6-3 1-1Z" fill="#fff7d6"/><path d="M0 2C-6 0-9-4-10-9C-6-3-3-1 0-1S7-3 10-9C9-4 6 1 0 2Z" fill="#6f8fd8" fill-opacity=".5"/>`

const suelo = (cx: number, base: number, w: number) => `<path d="M${cx - w / 2 - 16} ${base + 5}L${cx - w / 2 + 30} ${base - 22}H${cx + w / 2 + 34}L${cx + w / 2 + 14} ${base + 5}Z" fill="#010403" fill-opacity=".5"/>`
const NEGRO = '#030c09'
const DEFS =
  MODULO +
  DEFS_CERCA +
  lin('bajo', VERT, [[0, '#000', 0.6], [1, '#000', 0]]) +
  lin('pilastra', '', [[0, '#17352a'], [0.35, '#3c6b55'], [1, '#1a3b2f']]) +
  lin('cornisa', VERT, [[0, '#4a7a62'], [0.45, '#23483a'], [1, '#122b22']]) +
  lin('costado', '', [[0, '#1f4537'], [1, '#12291f']]) +
  radial('bruma', [[0, '#1d5450', 0.3], [0.12, '#184843', 0.42], [0.35, '#0e322d', 0.62], [1, '#061712', 0.75]], `${USO} cx="800" cy="400" r="760"`) +
  lin('noche', VERT, [[0, '#133f49'], [0.45, '#275f64'], [0.72, '#478079'], [1, '#478079']]) + defsLuna('#f1faec', '#cfe5d4') +
  radial('boveda', [[0, '#1b4a3e'], [0.4, '#0f2e26'], [1, '#06140f']], `${USO} cx="800" cy="330" r="640"`) +
  radial('lunaHalo', [[0, '#d5f2dc', 0.34], [0.2, '#c9f0dc', 0.18], [0.5, '#a5dccb', 0.07], [1, '#a5dccb', 0]]) +
  lin('piso', VERT, [[0, '#1d3a30'], [0.3, '#1a2620'], [0.62, '#1f1710'], [1, '#120c08']]) +
  lin('alfombra', `${USO} x1="0" y1="545" x2="0" y2="1000"`, [[0, '#2c5a4a'], [0.35, '#173c30'], [1, '#0b1e18']]) +
  lin('lunaPiso', `${USO} x1="0" y1="545" x2="0" y2="900"`, [[0, '#bfe6d4', 0.3], [0.4, '#8cc9b8', 0.12], [1, '#8cc9b8', 0]]) +
  lin('nogal', VERT, [[0, '#6b3d24'], [1, '#2a160d']]) +
  lin('riel', `${USO} x1="0" y1="168" x2="0" y2="884"`, [[0, '#8a5432'], [0.5, '#744328'], [1, '#3a2014']]) +
  radial('bola', [[0, '#ffe2a0'], [0.45, '#b8863c'], [1, '#5e3f1a']], 'cx=".36" cy=".3" r=".75"') +
  lin('laton', '', [[0, '#7a5526'], [0.4, '#f0cb80'], [1, '#6d4a20']]) +
  lin('latonH', '', [[0, '#5b3d18'], [0.25, '#c4954a'], [0.42, '#ffe2a0'], [0.6, '#b78840'], [1, '#4a3012']]) +
  radial('platillo', [[0, '#5b3d18'], [0.7, '#9a7034'], [1, '#e0b660']]) +
  radial('tulipa', [[0, '#fff3cf'], [0.5, '#ffc873', 0.9], [1, '#c98a45', 0.72]], 'cx=".5" cy=".62" r=".62"') +
  lin('frente', `${USO} x1="1150" y1="0" x2="1600" y2="0"`, [[0, '#4a2816'], [0.5, '#381d10'], [1, '#1d0f09']]) +
  lin('cajon', VERT, [[0, '#6d3c22'], [1, '#432312']]) +
  lin('tapa', `${USO} x1="1080" y1="0" x2="1600" y2="0"`, [[0, '#6b3a20'], [0.35, '#a8633a'], [1, '#40210f']]) +
  lin('cantoMesa', `${USO} x1="1138" y1="0" x2="1600" y2="0"`, [[0, '#5c311b'], [0.28, '#925230'], [1, '#2c160c']]) +
  lin('vidrio', '', [[0, '#a9d9c8', 0.4], [0.3, '#a9d9c8', 0.12], [0.75, '#7fb5a4', 0.16], [1, '#c8efe0', 0.42]]) +
  lin('capsula', '', [[0, '#6d8b83'], [0.4, '#dcefe6'], [1, '#54706a']]) +
  lin('hojaI', '', [[0, '#d8c08a'], [0.8, '#f6e6bb'], [1, '#a88f5c']]) +
  lin('hojaD', '', [[0, '#a88f5c'], [0.2, '#f1dfb0'], [1, '#cdb47e']]) +
  lin('tinta', '', [[0, '#12302a'], [0.3, '#5b968a'], [1, '#0b1d1a']]) +
  lin('cera', '', [[0, '#e8cf98'], [0.35, '#fff1cd'], [0.7, '#e6c98f'], [1, '#a98352']]) +
  lin('gota', '', [[0, '#c79f66', 0], [1, '#b98d55', 0.7]]) +
  lin('llama', VERT, [[0, '#ff8a2a'], [0.45, '#ffb63e'], [0.8, '#ffe28a'], [1, '#ffc860', 0.8]]) +
  lin('bajoEscena', `${USO} x1="0" y1="690" x2="0" y2="1000"`, [[0, NEGRO, 0], [0.5, NEGRO, 0.34], [1, NEGRO, 0.72]]) +
  lin('traslucida', VERT, [[0, '#ffb04a', 0.55], [0.35, '#ffb04a', 0.2], [1, '#ffb04a', 0]]) +
  radial('oscuroD', [[0, NEGRO, 0], [0.16, NEGRO, 0.1], [0.4, NEGRO, 0.42], [0.7, NEGRO, 0.7], [1, NEGRO, 0.84]], `${USO} cx="${1600 - VELA.x}" cy="470" r="600"`) +
  radial('oscuroI', [[0, NEGRO, 0], [0.25, NEGRO, 0.16], [0.6, NEGRO, 0.5], [1, NEGRO, 0.8]], `${USO} cx="${APLIQUE[0]}" cy="${APLIQUE[1]}" r="600"`) +
  radial('calor', [[0, '#ffd58a', 0.6], [0.06, '#ffc46c', 0.4], [0.16, '#ffad4c', 0.22], [0.36, '#f0913a', 0.1], [0.66, '#d87a30', 0.03], [1, '#d87a30', 0]]) +
  `<clipPath id="camara"><path d="M-19-14V-52A19 19 0 0 1 19-52V-14Z"/></clipPath><clipPath id="barra"><path d="${caja(0, 0, 144, 9)}"/></clipPath>` +
  lin('ficha', VERT, [[0, '#d9c798'], [1, '#b8a272']])

// Mueble de fichas: dos cajones con su tarjeta en un marco de latón; sigue hacia abajo con más cajones.
const FICHERO = (() => {
  const caras = [12, 74, 136].map(y => caja(5, y, 168, 58)).join('')
  const marco = (y: number) => `<path d="${caja(9, y + 3, 158, 48)}" fill="#a97f3c"/><path d="${caja(9, y + 3, 158, 1.4)}${caja(9, y + 3, 1.4, 48)}" fill="#ffe7ad" fill-opacity=".7"/><path d="${caja(12, y + 6, 152, 42)}" fill="url(#ficha)"/><path d="${caja(12, y + 6, 152, 2)}" fill="#3a2412" fill-opacity=".35"/><path d="M75 ${y + 51}h26c0 9-5 11-13 11s-13-2-13-11z" fill="#7a5526"/><path d="M77 ${y + 51}h22c0 6-4 8-11 8s-11-2-11-8z" fill="#d3a656"/>`
  return apretar(
    '<path d="M0 0H202V230H0z" fill="#010403" fill-opacity=".45"/><path d="M178 6L192-5V230H178z" fill="#1c0f09"/><path d="M0 4H178V230H0z" fill="#4a2816"/>' +
      `<path d="${caras}" fill="#170c07"/><path d="${[12, 74, 136].map(y => caja(6.5, y + 1.5, 165, 55)).join('')}" fill="#5f351f"/><path d="${[12, 74, 136].map(y => caja(6.5, y + 1.5, 165, 1.4)).join('')}" fill="#d08f58" fill-opacity=".5"/>` +
      `<g id="mr">${marco(12)}</g><use href="#mr" y="62"/>` + '<path d="M75 158h26c0 9-5 11-13 11s-13-2-13-11z" fill="#7a5526"/><path d="M77 158h22c0 6-4 8-11 8s-11-2-11-8z" fill="#d3a656"/>' +
      '<path d="M-6 0L8-11H198L184 0z" fill="#8a5432"/><path d="M184 0L198-11V-3L184 8z" fill="#2a160d"/><path d="M-6 0H184V8H-6z" fill="#7a482b"/><path d="M-6 0H184V1.600H-6z" fill="#f2b577" fill-opacity=".6"/><path d="M0 8H178V12H0z" fill="#0a0504" fill-opacity=".55"/>',
  )
})()
const lomosInd = (() => {
  const { r } = azar(77)
  let x = 0
  return Array.from({ length: 24 }, () => {
    const w = 4.4 + r() * 2.6
    const l = { x: f1(x), w: f1(w - 0.9), h: f1(7 + r() * 5.5) }
    x += w
    return l
  }).map((l, _, a) => ({ ...l, x: f1((l.x * 144) / (a.at(-1)!.x + a.at(-1)!.w)) }))
})()

const MOTAS = [0, 1].map(() => {
  let d = ''
  for (let i = 0; i < 20; i++) d += `M${Math.round(ent(1190, 1560))} ${Math.round(ent(210, 640))}h.1`
  return `<path d="${d}" stroke="#ffdf9e" stroke-width="2.4" stroke-linecap="round"/>`
})

// Cada final de animación cuesta un repintado: las de un evento comparten inicio y duración, y el escalonado va en los keyframes.
const D_EV = 2.8
const escalon = (clase: string, pasos: [number, string][]) =>
  `.${clase}{opacity:0;animation:${clase} ${D_EV}s linear 1 both}@keyframes ${clase}{${pasos.map(([seg, d], i) => `${i === 0 && seg > 0 ? '0%,' : ''}${f1(Math.min(100, (seg / D_EV) * 100))}%${i === pasos.length - 1 && seg < D_EV ? ',100%' : ''}{${d}}`).join('')}}`
const VUELVE = (clase: string, desde: number) => `.${clase}{animation:${clase} ${D_EV}s linear 1 both}@keyframes ${clase}{0%{opacity:1}1%,${desde}%{opacity:0}100%{opacity:1}}`

// Commit: las letras del libro abierto suben en oro.
const { r: rnd2, n: ent2 } = azar(4021)
const GRUPOS_LETRA = 6
const LETRAS = Array.from({ length: GRUPOS_LETRA }, (_, g) => {
  const ps = Array.from({ length: 6 }, (_, k) => [-62 + k * 23 + ent2(-8, 8) + [-6, 12, -18, 8, 20, -10][g]!, ent2(-16, 14), ent2(-28, 28)])
  const lista = (e: number) => ps.map(p => Math.round(p[e]!)).join(' ')
  const letras = ps.map(() => 'abcdefghilmnopqrstuvxyzABDEGMQRS'[Math.floor(rnd2() * 32)]).join('')
  return `<text x="${lista(0)}" y="${lista(1)}" rotate="${lista(2)}" font-size="${[22, 17, 25, 19, 27, 20][g]}">${letras}</text>`
})
// Sin escala ni giro animados: obligan a rasterizar cada letra de nuevo en cada cuadro.
const CSS_LETRAS = LETRAS.map((_, g) => {
  const [t, lado] = [g * 0.17, g % 2 ? 1 : -1]
  return escalon(`le${g}`, [[t, 'opacity:0;transform:translateY(8px);animation-timing-function:ease-out'], [t + 0.3, `opacity:1;transform:translate(${lado * 6}px,-34px)`], [t + 0.95, `opacity:1;transform:translate(${lado * -12}px,-150px)`], [t + 1.85, `opacity:0;transform:translate(${lado * 16}px,-${300 + g * 14}px)`]])
}).join('')

// Compactación: libros que vuelan de las pilas a su estante.
const RUTAS: [number, number, number, number, number][] = [[262, 640, 70, 236, 0], [336, 560, 236, 250, 1], [300, 700, 320, 342, 5], [440, 720, 262, 452, 2], [262, 760, 88, 556, 3], [336, 640, 214, 560, 0], [1500, 640, 1290, 246, 7], [1568, 560, 1392, 340, 2], [1498, 660, 1466, 452, 3], [1568, 600, 1540, 236, 1]]
const VOLADOR = (t: number) => `<circle r="42" fill="url(#calor)"/><path d="M-27-7H25q4 7 0 14H-27z" fill="${TONOS[t]}"/><path d="M-24-4H22V4H-24z" fill="#d9c79c"/><path d="M-24-1.4H22M-24 1.4H22" stroke="#7a6540" stroke-opacity=".6"/><path d="M-27-7H25l1 2.5H-27z" fill="#fff" fill-opacity=".25"/>`
const CSS_VUELO = RUTAS.map(([x0, y0, x1, y1], i) => {
  const t = (i % 6) * 0.17
  const [dx, dy, g] = [x1 - x0, y1 - y0, i % 2 ? 1 : -1]
  return escalon(`vo${i}`, [[t, 'opacity:0;transform:none;animation-timing-function:ease-in'], [t + 0.2, `opacity:1;transform:translateY(-26px) rotate(${g * 9}deg)`], [t + 0.85, `transform:translate(${f1(dx * 0.45 + g * 26)}px,${f1(dy * 0.75 - 46)}px) rotate(${g * -24}deg)`], [t + 1.4, `opacity:1;transform:translate(${dx}px,${dy - 14}px) rotate(${g * 82}deg);animation-timing-function:ease-out`], [t + 1.75, `opacity:0;transform:translate(${dx}px,${dy}px) rotate(${g * 90}deg) scale(.86)`]])
}).join('')

// Error: caen los libros de arriba del taburete y quedan un momento en el piso.
const BANCO: P = [336, 772]
const CAEN = 5
const CAIDAS = [[62, -5], [112, 7], [30, -9], [150, 5], [88, -7]] as const
const caida = (n: number) => {
  const k = Math.min(CAEN, n)
  let y = BANCO[1]
  return P_BANCO.slice(0, n).flatMap((b, i) => {
    y -= b.h
    const j = i - (n - k)
    if (j < 0) return []
    const [dx, a] = CAIDAS[j]!
    const dy = 886 - (j % 3) * 14 - y - b.h
    const t = 0.34 + (k - 1 - j) * 0.08
    const css = escalon(`ca${j}`, [[0, 'opacity:0;transform:none'], [0.02, 'opacity:1'], [0.14, `transform:translateX(${f1(-1.2 * j)}px) rotate(-1.5deg)`], [t, `transform:translateX(${3 + 4 * j}px) rotate(3deg);animation-timing-function:cubic-bezier(.4,.1,.9,.6)`], [t + 0.5, `transform:translate(${dx * 0.86}px,${f1(dy)}px) rotate(${a * 5}deg);animation-timing-function:ease-out`], [t + 0.62, `transform:translate(${f1(dx * 0.95)}px,${f1(dy - 16)}px) rotate(${a * 2.4}deg);animation-timing-function:ease-in`], [t + 0.76, `transform:translate(${dx}px,${f1(dy)}px) rotate(${a}deg)`], [2.15, `opacity:1;transform:translate(${dx}px,${f1(dy)}px) rotate(${a}deg)`], [2.55, `opacity:0;transform:translate(${dx}px,${f1(dy)}px) rotate(${a}deg)`]])
    return [{ css, html: `<g class="ca${j}" style="transform-origin:${BANCO[0]}px ${f1(y + b.h / 2)}px;RET"><g id="cd${j}">${pila(...BANCO, P_BANCO, i + 1, i)}</g></g>` }]
  })
}
const POLVO = ([[400, 884, 74], [468, 890, 96], [350, 892, 62]] as P3[]).map(([x, y, w]) => apretar(`<g transform="translate(${x} ${y})"><g class="POL" style="RET"><path d="M${-w} 4C${-w * 0.9} -14 ${-w * 0.4} -10 ${-w * 0.3} -20S${w * 0.2} -30 ${w * 0.36} -18S${w * 0.95} -12 ${w} 4Z" fill="url(#polvo)"/></g></g>`))
type P3 = [number, number, number]

const CSS_EVENTO: Record<string, string> = {
  fugaz:
    '.fz{animation:fz 2.6s ease-in-out 1 both}@keyframes fz{0%,100%{transform:none}14%{transform:skewX(20deg) scale(.86,.74)}27%{transform:skewX(26deg) scale(.8,.62)}44%{transform:skewX(-11deg) scale(.96,1.12)}60%{transform:skewX(6deg) scale(1,.94)}78%{transform:skewX(-3deg)}}' +
    '.hz{opacity:0;animation:hz 2.6s ease-out 1 both}@keyframes hz{0%,14%{opacity:0;transform:translateY(8px) scale(.5,.3)}34%{opacity:.75}100%{opacity:0;transform:translate(-14px,-58px) scale(1.3,1.2)}}',
  cometa: CSS_LETRAS + escalon('lo', [[0, 'opacity:0;transform:scale(.5)'], [0.35, 'opacity:1;transform:none'], [1.6, 'opacity:.8'], [2.7, 'opacity:0;transform:scale(1.2)']]),
  envio:
    escalon('cs', [[0, 'opacity:1;transform:none;animation-timing-function:cubic-bezier(.6,0,.9,.5)'], [0.5, 'opacity:1;transform:translateY(-62px)'], [0.52, 'opacity:0;transform:translateY(-62px)'], [2.2, 'opacity:0;transform:translateY(-62px);animation-timing-function:cubic-bezier(.2,.6,.4,1)'], [2.21, 'opacity:1;transform:translateY(-62px)'], [2.7, 'opacity:1;transform:none']]).replace('opacity:0;animation', 'animation') +
    escalon('cv', [[0, 'opacity:0;transform:none'], [0.5, 'opacity:0;transform:none'], [0.52, 'opacity:1;transform:none;animation-timing-function:cubic-bezier(.5,0,.85,.7)'], [1.65, 'opacity:1;transform:translateY(-720px)'], [1.7, 'opacity:0;transform:translateY(-740px)']]) +
    escalon('ce', [[0, 'opacity:0;transform:scaleY(.4)'], [0.5, 'opacity:0;transform:scaleY(.4)'], [0.7, 'opacity:.9;transform:none'], [1.6, 'opacity:.5'], [2.1, 'opacity:0']]) +
    '.cg{animation:cg 2.8s linear 1 both}@keyframes cg{0%,100%{transform:none}4%{transform:translateX(-1.5px)}8%{transform:translateX(1.5px)}12%{transform:translateX(-1.2px)}16%{transform:translateX(1px)}20%{transform:none}}',
  compacta: CSS_VUELO,
  rayo: VUELVE('pc', 82) + [0, 1, 2].map(i => escalon(`po${i}`, [[0.8 + i * 0.1, 'opacity:0;transform:scale(.35,.2)'], [1.05 + i * 0.1, 'opacity:.9;transform:scale(.8,.9)'], [2.2 + i * 0.1, 'opacity:0;transform:translateY(-12px) scale(1.25,1.4)']])).join(''),
}
const DEFS_EVENTO: Record<string, string> = {
  rayo: radial('polvo', [[0, '#cbbd95', 0.6], [0.5, '#a99c78', 0.3], [1, '#8d8468', 0]], 'cx=".5" cy=".8" r=".6"'),
  cometa: radial('oroLetra', [[0, '#fff2c0', 0.9], [0.14, '#ffd676', 0.5], [0.45, '#f2b23e', 0.14], [1, '#f2b23e', 0]]),
}
const HUMO = '<path d="M0 0C-9-10 6-18-1-30C-7-42 7-48 2-62C12-48 1-42 6-30C12-17 1-10 5 0Z" fill="#cfd8cf" fill-opacity=".55"/>'
const SENAL = {
  aprueba: ['#7dffa0', '0%,100%{opacity:0}10%,42%{opacity:1}56%{opacity:.35}68%,86%{opacity:1}'],
  reprueba: ['#ff5648', '0%,22%,44%,100%{opacity:0}6%,18%,28%,40%,52%,84%{opacity:1}'],
} as const

// Clawd lee caminando sobre el libro, de una página a la otra.
const U = 3.6
const REPOSO: P = [LIBRO_X - 4, 692]
const [X0, Y0] = REPOSO
const D_TAREA = 9
const TAREA = recorrido('kt', [[0, X0, Y0, -1], [0.06, X0, Y0, -1], [0.13, X0 - 16, Y0, -1], [0.34, X0 - 16, Y0, 0], [0.4, X0 - 16, Y0, 1], [0.52, X0 + 9, Y0, 1], [0.8, X0 + 9, Y0, 0], [0.86, X0 + 9, Y0, -1], [0.93, X0, Y0, -1], [1, X0, Y0, -1]], D_TAREA)

function leer(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const retraso = retrasoEvento(s, ahoraMs)
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') return `<g class="kxh" style="animation-delay:${retraso()}">${html}</g><g transform="translate(0 -30)">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:${retraso(0.2)}"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
    return ev === 'rayo' ? `<g class="kxr" style="animation-delay:${retraso(0.5)}">${html}</g>` : html
  }
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const vuelta = !enTarea(s) && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), REPOSO, s.tareaMs, ahoraMs) : null
  if (enTarea(s)) {
    reglas.push(TAREA.css, `[class^=kt]{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `${sombra()}<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    return `<g transform="translate(${X0} ${Y0})"><g class="kt">${evento(escala(U, cuerpo))}</g></g>`
  }
  if (vuelta && t < vuelta.dur) {
    reglas.push(vuelta.css)
    const rumbo = Math.sign(X0 - TAREA.lugar(faseAlParar(s, D_TAREA))[0]) || -1
    return figura(REPOSO, evento(escala(U, sombra() + sprite({ anda: vuelta.restante, mira: rumbo }))), 'kv')
  }
  const acuesta = enCurso(s.inactivoMs, ahoraMs, 900)
  if (acuesta) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
  const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="-1"/></g>`
  reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
  const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
  const patas = s.inactivo && !acuesta ? '' : '<use href="#k1"/>'
  return figura(REPOSO, evento(escala(U, sombra() + patas + respira + (s.espera ? GLOBO : '') + (s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''))))
}

// Ayudantes: entran por el canto de la mesa; uno sella un libro, otro desempolva el tintero y otro ordena una pila.
const tomo = (x: number, y: number, w: number, c: string) => apretar(`<path d="M${x} ${y}h${w}v2.7h${-w}z" fill="${c}"/><path d="M${x + 1} ${y + 0.8}h${w - 1.5}v1.2h${1.5 - w}z" fill="#f3e4b8"/>`)
const TOMOS = [tomo(-9.8, 7.3, 9, '#2f8a86'), tomo(-9.3, 4.6, 8.4, '#e0a53e'), tomo(-9.7, 1.9, 8.8, '#cf5a48')]
const TAREAS: Tarea[] = [
  {
    sitio: [1268, 711],
    ciclo: 3,
    cabeza: [15.5, -10.4],
    carga: '<use href="#yq0"/>',
    faena: `<g id="yq0"><path d="M-15.2 9.6L-14 5.2H0L1.2 9.6V10.4H-15.2z" fill="#2c7089"/><path d="M-7 6C-9 4.8-12 4.8-13.6 5.2L-14.7 9.2C-12.5 8.7-9.2 8.7-7 9.9C-4.8 8.7-1.5 8.7 .7 9.2L-.4 5.2C-2 4.8-5 4.8-7 6z" fill="#f6eac8"/><path d="M-7 6V9.9M-12.7 6.3H-9.2M-13 7.5H-9.2M-1.3 6.3H-4.8M-1 7.5H-4.8" fill="none" stroke="#a88f5e" stroke-width=".5"/></g><g class="yh yb0" opacity="0"><path d="M-7 6C-5 4.8-2 4.8-.4 5.2L.7 9.2C-1.5 8.7-4.8 8.7-7 9.9z" fill="#f6eac8"/><path d="M-1.3 6.3H-4.8M-1 7.5H-4.8" fill="none" stroke="#a88f5e" stroke-width=".5"/><ellipse class="ys yb0" cx="-2.6" cy="7.2" rx="2.3" ry="1.2" fill="#c5322b"/></g>`,
    mano: '<g id="yt0"><path d="M-4.6 5.5H.6V7H-4.6z" fill="#e0a860"/><path d="M-4.6 7H.6V7.9H-4.6z" fill="#b3322b"/><path d="M-3 3.5H-1V5.5H-3z" fill="#b57a3c"/><circle cx="-2" cy="2.3" r="2" fill="#e8b66c"/></g>',
    css: '.yc0{animation-name:yc0;transform-origin:14px 10px}@keyframes yc0{0%,6%{transform:none}12%{transform:scaleY(.9);animation-timing-function:ease-out}22%{transform:translateY(-6px);animation-timing-function:ease-in}30%{transform:none}33%{transform:scaleY(.88)}38%,42%{transform:none}52%,84%{transform:rotate(17deg)}96%,100%{transform:none}}.yh{animation-name:yh;transform-origin:-7px 0}@keyframes yh{0%{opacity:0;transform:none}4%,58%{opacity:1;transform:none}67%{opacity:1;transform:scaleX(.12) skewY(-32deg)}78%{opacity:1;transform:scaleX(-1)}86%,100%{opacity:0;transform:scaleX(-1)}}.ys{animation-name:ys}@keyframes ys{0%,30%{opacity:0}31%,66%{opacity:1}68%,100%{opacity:0}}',
  },
  {
    sitio: [1484, 711],
    ciclo: 2.4,
    mano: '<g class="yp yb1"><g id="yt1" transform="translate(.8 5)rotate(48)"><path d="M1-.5H-4V.5H1z" fill="#8f5230"/><path d="M-3.5-.9H-4.7V.9H-3.5z" fill="#e2b04e"/><path d="M-4.5-.9C-5.6-3-7-2.7-8-3.5C-9-2.4-10.6-3-11.3-1.6C-12.7-.9-12.5 .8-11.4 1.6C-10.7 3.1-9 2.6-8 3.5C-7 2.7-5.6 3-4.5 .9z" fill="#f4ead0"/><path d="M-5 0H-10.5M-6.5-1.3L-9.5-1.9M-6.5 1.3L-9.5 1.9" fill="none" stroke="#c3ae80" stroke-width=".6"/></g></g>',
    efecto: '<g class="yn yb1" opacity="0"><path d="M-11-5h0M-9.5-8h0M-3.8-8.6h0M-2.2-5.6h0M-12-1.5h0" fill="none" stroke="#fbf0d2" stroke-width="1" stroke-linecap="round"/></g>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,8%,88%,100%{transform:none}20%,80%{transform:rotate(-7deg)}}.yp{animation-name:yp;transform-origin:.8px 5px}@keyframes yp{0%,8%,92%,100%{transform:none}20%,44%,68%{transform:rotate(-32deg)}32%,56%,80%{transform:rotate(16deg)}}.yn{animation-name:yn}@keyframes yn{0%,18%{opacity:0;transform:translateY(3px)}32%{opacity:1}75%,100%{opacity:0;transform:translateY(-7px)}}',
  },
  {
    sitio: [1550, 711],
    ciclo: 4.4,
    cabeza: [13.8, -10],
    carga: TOMOS.join(''),
    faena: `${TOMOS[0]}<g class="yk yb2">${TOMOS[1]}</g><g class="yl yb2">${TOMOS[2]}</g>`,
    mano: '',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,15%,37%,63%,84%,100%{transform:none}7%,29%,71%,93%{transform:rotate(-11deg)}23%,46%,54%,77%{transform:rotate(11deg)}}.yl{animation-name:yl}@keyframes yl{0%,6%,94%,100%{transform:none}9%,91%{transform:translate(5px,-7px)}12%,19%,81%,88%{transform:translate(13.8px,-4.9px)}22%,78%{transform:translate(23px,-7px)}25%,75%{transform:translate(27.9px,5.4px)}}.yk{animation-name:yk}@keyframes yk{0%,28%,72%,100%{transform:none}31%,69%{transform:translate(5px,-9px)}34%,41%,59%,66%{transform:translate(13.8px,-7.6px)}44%,56%{transform:translate(23px,-9px)}47%,53%{transform:translate(27.5px,0)}}',
  },
]
const SALIDA = 1660

const ESQUINA = esquina('ind', 144)
const TULIPA = 'M-9 27C-23 14-17-6-9-14L-8-27H8L9-14C17-6 23 14 9 27Z'
const ESTATICO_FONDO = apretar(`<rect x="-20" y="-20" width="1640" height="1040" fill="url(#boveda)"/><path d="${NERVIOS}" stroke="#2f6a55" stroke-opacity=".28" stroke-width="3"/>${PISO}${MURO}${NAVE}${VENTANAL}`)
const DEFS_FIJOS = apretar(DEFS)

export function biblioteca(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const ret = `animation-delay:${retraso()}`
  const reglas: string[] = []
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const antesC = enCurso(s.contextoMs, ahoraMs) ? s.contextoAntes : s.contexto
  const antesL = enCurso(s.limiteMs, ahoraMs) ? s.limiteAntes : s.limite
  const [c, cA] = [unidad(s.contexto, 3), unidad(antesC, 3)]
  const [l, lA] = [unidad(s.limite, 0), unidad(antesL, 0)]
  const o3 = (v: number) => +v.toFixed(3)

  if (c !== cA) {
    const t = Math.round(transcurrido(s.contextoMs, ahoraMs))
    const ola = (clase: string, fuera: string, entra: boolean) =>
      Array.from({ length: OLAS }, (_, j) => {
        const [a, b] = [4 + j * 26, 40 + j * 28]
        const dentro = 'opacity:1;transform:none'
        const [p, q] = entra ? [`opacity:0;${fuera}`, dentro] : [dentro, `opacity:0;${fuera}`]
        return `.${clase}${j}{animation:${clase}${j} ${TRANS_MS}ms linear -${t}ms 1 both}@keyframes ${clase}${j}{0%,${a}%{${p};animation-timing-function:ease-in-out}${b}%,100%{${q}}}`
      }).join('')
    reglas.push(ola('sl', 'transform:translateY(-12px)', false), ola('el', 'transform:translateY(-12px)', true), ola('sp', 'transform:translateY(-34px)', false), ola('ep', 'transform:translateY(-40px)', true))
  }

  const enLimite = (clase: string, valor: (v: number) => string) => {
    if (valor(l) !== valor(lA)) reglas.push(pasoL(clase, valor(lA)))
    return `class="${clase}" style="${valor(l)}"`
  }

  const calma = (espera: boolean, quieto: boolean) => (espera ? 0.6 : quieto ? 0.5 : 1)
  const luzA = calma(s.espera, s.inactivo)
  const luz0 = calma(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (luzA !== luz0) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xq', `opacity:${luz0}`))
  const conCalma = (html: string) => (luzA === 1 && luz0 === 1 ? html : `<g class="xq" opacity="${luzA}">${html}</g>`)

  const [w0, w1] = [s.trabajoAntes, s.trabajando ? 1 : 0]
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('xt', `opacity:${w0.toFixed(3)}`))
  const alTrabajar = (html: string) => (s.trabajando || hayTrabajo ? `<g class="xt" opacity="${w1}">${html}</g>` : '')
  const bucle = (clase: string, D: number, k: number, extra: number, html: string) => `<g class="${clase}" style="${fase(D, k, extra, 2)}">${html}</g>`

  const { x, base, r } = VELA
  const enCima = (clase: string, html: string) => `<g ${enLimite(clase, v => `transform:translate(${x}px,${f1(base - altoVela(v))}px)`)}>${html}</g>`
  const arde = (clase: string, html: string) => `<g ${enLimite(clase, v => `opacity:${+(fuerza(v) > 0)}`)}>${html}</g>`
  const hayLlama = fuerza(l) > 0 || fuerza(lA) > 0
  const halo = (radio: number, o: number) => (hayLlama ? conCalma(enCima('lh', `<g transform="translate(0 -32)"><g ${enLimite('lf', v => `opacity:${o3(fuerza(v))};transform:scale(${o3(0.3 + 0.7 * fuerza(v))})`)}>${bucle('lu', 2.6, 1.6, 0, `<circle r="${radio}" fill="url(#calor)" fill-opacity="${o}"/>`)}${alTrabajar(`<circle r="${radio * 1.2}" fill="url(#calor)" fill-opacity=".45"/>`)}</g></g>`)) : '')

  const visible = (i: number) => (v: number) => +(i * HORA > VELA.alto - altoVela(v) + 44)
  const marcas = [1, 2, 3, 4]
    .map(i => {
      if (!visible(i)(l) && !visible(i)(lA)) return ''
      const m = base - VELA.alto + i * HORA
      const curva = Math.max(1.6, (m - VY) * 0.022 + 2.4) * 2
      return `<path ${enLimite(`ma${i}`, v => `opacity:${visible(i)(v)}`)} d="M${x - r} ${f1(m)}q${r} ${f1(curva)} ${2 * r} 0v4.5q${-r} ${f1(curva)} ${-2 * r} 0z" fill="#8c2f27"/>`
    })
    .join('')
  const cifras = ROMANOS.map((n, i) => `<text x="${x + 67}" y="${f1(base - VELA.alto + (i + 0.5) * HORA + 4.5)}" ${enLimite(`ho${i}`, v => `opacity:${v * 5 > i + 0.98 ? 0.4 : 1}`).replace('class="', 'class="ho ')}>${n}</text>`).join('')
  const llama = bucle('fl', 1.9, 1.7, 0, bucle('fv', 3.1, 1.7, 1, LLAMA))
  const cabeza = enCima(
    'cb',
    `<g ${enLimite('go', v => `transform:scaleY(${o3(goteo(v))})`)}><path d="M${-r} 0h${2 * r}v80h${-2 * r}z" fill="url(#traslucida)"/>${GOTAS}</g><path d="M${-r} 0a${r} 4.4 0 0 1 ${2 * r} 0a${r} 4.4 0 0 1${-2 * r} 0z" fill="#f3e4bd"/>` +
      (hayLlama
        ? arde('ar', `<path d="M-14.3.4a14.3 2.6 0 0 1 28.6 0a14.3 2.6 0 0 1-28.6 0z" fill="#ffd98a"/>`) + `<g transform="translate(0 -8)"><g ${enLimite('ll', v => `opacity:${+(fuerza(v) > 0)};transform:scale(${o3(mezcla(1, 0.74, v))})`)}>${ev === 'fugaz' ? `<g class="fz" style="${ret}">${llama}</g>` : llama}</g></g>`
        : '<path d="M-1 1C-1.5-4 .5-7 3-9" fill="none" stroke="#2a150c" stroke-width="2.6" stroke-linecap="round"/>') +
      (ev === 'fugaz' ? `<g transform="translate(2 -58)"><g class="hz" style="${ret}">${HUMO}</g></g>` : '') +
      (fuerza(l) > 0 ? '' : `<g transform="translate(3 -10)"><g class="hm" style="${fase(5.2, 1)}">${HUMO}</g></g>`),
  )
  const cirio = `${PLATO}${cifras}<g transform="translate(${x} ${base})"><g ${enLimite('ch', v => `transform:scaleX(${o3(mezcla(0.63, 1, Math.min(1, v * 1.05)))})`)}>${CHARCO}</g><g ${enLimite('cu', v => `transform:scaleY(${o3(altoVela(v) / VELA.alto)})`)}><path d="M${-r} ${-VELA.alto}V0Q0 10 ${r} 0V${-VELA.alto}Z" fill="url(#cera)"/></g></g>${marcas}${cabeza}`

  const cae = ev === 'rayo'
  const nBanco = cuenta(c, 4, 15)
  const caidos = cae ? caida(nBanco) : []
  reglas.push(...caidos.map(q => q.css))
  const banco = cae ? `${pila(...BANCO, P_BANCO, nBanco - caidos.length)}<g class="pc" style="${ret}">${caidos.map((_, j) => `<use href="#cd${j}"/>`).join('')}</g>` : pilaEn(...BANCO, P_BANCO, nBanco, cuenta(cA, 4, 15))
  const pilon = (cx: number, by: number, libros: Tumbado[], min: number, max: number, desde: number, pie = '') => pilaEn(cx, by, libros, cuenta(c, min, max, desde), cuenta(cA, min, max, desde), pie)
  const derrumbe = cae ? caidos.map(q => q.html.replace('RET', ret)).join('') + POLVO.map((q, i) => q.replace('RET', ret).replace('POL', `po${i}`)).join('') : ''
  const vuelos = ev === 'compacta' ? RUTAS.map(([x0, y0, , , t], i) => `<g transform="translate(${x0} ${y0})"><g class="vo${i}" style="${ret}">${VOLADOR(t)}</g></g>`).join('') : ''

  const manda = ev === 'envio'
  const enTubo = manda
    ? `<g transform="translate(${TX} 0)"><g class="ce" style="${ret};transform-origin:0 560px"><path d="M-13-20h26V566h-26z" fill="url(#soplo)"/></g></g><g transform="translate(${TX} 640)"><g class="cv" style="${ret}"><circle cy="-32" r="70" fill="url(#calor)"/>${CAPSULA}</g></g>`
    : ''
  const camara = `<g transform="translate(${TX} 693)" ><g clip-path="url(#camara)">${manda ? `<g class="cs" style="${ret}">${CAPSULA}</g>` : CAPSULA}</g></g>`
  const senal = ev === 'aprueba' || ev === 'reprueba' ? SENAL[ev] : null
  if (senal) reglas.push(`.se{opacity:0;animation:se 2.6s ease-out 1 both}@keyframes se{${senal[1]}}`)
  const luzSenal = senal ? `<g transform="translate(${PILOTO[0]} ${PILOTO[1]})"><g class="se" style="${ret}"><circle r="130" fill="url(#senal)"/><circle r="6.6" fill="${senal[0]}"/><circle cx="-1.4" cy="-1.6" r="2.8" fill="#fff" fill-opacity=".9"/></g></g>` : ''
  const estacion = manda ? `<g class="cg" style="${ret}">${ESTACION}</g>` : ESTACION

  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${APLIQUE[0]} ${APLIQUE[1]})`, 270, `<circle r="150" fill="url(#leg)" fill-opacity=".7"/><path d="${TULIPA}" fill="${AMBAR}"/><path d="M0 22C-7 15-4 6 0-4C4 6 7 15 0 22Z" fill="#fff0cc"/>`)
  const lampara = `${conCalma(`<g transform="translate(${APLIQUE[0]} ${APLIQUE[1]})">${bucle('lu', 3.7, 1.4, 1, '<circle r="230" fill="url(#calor)" fill-opacity=".6"/>')}${alTrabajar('<circle r="300" fill="url(#calor)" fill-opacity=".55"/>')}</g>`)}${aplique}`

  const escribe = (w: number) => `transform:translate(${f1(1454 - 38 * w)}px,${f1(674 + 18 * w)}px) rotate(${f1(-9 * w)}deg)`
  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('pm', escribe(w0)))
  const pluma = `<g class="pm" style="${escribe(w1)}">${s.trabajando ? `<g class="es" style="${fase(3.6, 1, 0, 2)}"><g class="et2" style="${fase(0.5, 1, 0, 2)}">${PLUMA}</g></g>` : PLUMA}</g>`
  const oro = ev === 'cometa' ? `<g transform="translate(${LIBRO_X} 686)"><g class="lo" style="${ret}"><circle r="190" fill="url(#oroLetra)"/></g><g class="lt">${LETRAS.map((g, i) => `<g class="le${i}" style="${ret}">${g}</g>`).join('')}</g></g>` : ''
  const motas = conCalma(bucle('mt', 11, 1.7, 0, MOTAS[0]!) + alTrabajar(bucle('mt', 14, 1.7, 5, MOTAS[1]!)))

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const cifra = (y: number, i: 0 | 1, etiqueta: string, v: number | null, previo: number | null, funde: boolean) =>
    `<text x="16" y="${y}" class="et">${etiqueta}</text><text x="160" y="${y + 1}" class="va${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text x="160" y="${y + 1}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const barra = (a: number, b: number) => apretar(` d="${lomosInd.slice(a, b).map(q => caja(16 + q.x, 58 - q.h * 0.86, q.w, q.h * 0.86)).join('')}"`)
  const [nI, nIA] = [c, unidad(antesC, 3)].map(v => Math.round(lomosInd.length * v)) as [number, number]
  const [i0, i1] = [Math.min(nI, nIA), Math.max(nI, nIA)]
  if (i1 > i0) reglas.push(pasada(s.contextoMs, ahoraMs)('xr0', `opacity:${+(nIA > nI)}`))
  const corre = (v: number) => `transform:translateX(${f1(144 * v)}px)`
  const indicador =
    `<g class="ind">${FICHERO}` +
    `${cifra(35, 0, etq.contexto, s.contexto, s.contextoTxt, fundeC)}<path${barra(0, lomosInd.length)} fill="#a08a5c"/>${i0 ? `<path${barra(0, i0)} fill="#8a3a24"/>` : ''}${i1 > i0 ? `<path class="xr0" opacity="${+(nI > nIA)}"${barra(i0, i1)} fill="#8a3a24"/>` : ''}<path d="${caja(16, 58, 144, 1.4)}" fill="#6f4a2a"/>` +
    `${cifra(97, 1, etq.limite, s.limite, s.limiteTxt, fundeL)}<g transform="translate(16 109)"><path d="${caja(0, 0, 144, 9)}" fill="#a08a5c"/><g clip-path="url(#barra)"><path ${enLimite('xr1', corre)} d="${caja(0, 0, 144, 9)}" fill="#8a4a1c"/></g><path d="${[1, 2, 3, 4].map(i => caja(i * 28.8 - 0.8, 0, 1.6, 9)).join('')}" fill="#4a120c"/></g></g>`

  const festeja = ev === 'cometa' || manda
  const clawd = s.clawd ? leer(s, ahoraMs, ev, reglas) : ''
  const ayuda = s.clawd ? cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, 2.2, festeja ? retraso() : '') : ''
  if (s.clawd && festeja) reglas.push(CSS_FIESTA)
  if (s.clawd && cae) reglas.push(CSS_TROPIEZO)
  const defs =
    DEFS_FIJOS +
    (s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (festeja ? DEFS_FIESTA : '') : '') +
    (DEFS_EVENTO[ev ?? ''] ?? '') +
    (manda ? lin('soplo', VERT, [[0, '#ffe7ad', 0], [0.5, '#ffe7ad', 0.12], [1, '#ffe7ad', 0.55]]) : '') +
    (senal ? radial('senal', [[0, senal[0], 0.75], [0.1, senal[0], 0.42], [0.36, senal[0], 0.13], [1, senal[0], 0]]) : '')

  const cuerpo = `
${ESTATICO_FONDO}
${CERCA_FONDO}${librosEn(ESTANTE_I, c, cA)}${CERCA_FRENTE}${ESCALERA}<path d="${SILUETA}" fill="url(#oscuroI)"/>
${espejo(CERCA_FONDO)}${librosEn(ESTANTE_D, c, cA)}${espejo(CERCA_FRENTE)}${halo(380, 0.9)}<g transform="matrix(-1 0 0 1 1600 0)"><path d="${SILUETA}" fill="url(#oscuroD)"/><path ${enLimite('os', v => `opacity:${o3(0.62 * (1 - fuerza(v)))}`)} d="${SILUETA}" fill="${NEGRO}"/></g>
${lampara}
${pilon(440, 828, P_BAJA, 0, 11, 0.3)}${taburete(336, 772, 128, 878)}${banco}${pilon(262, 912, P_PISO, 0, 22, 0.06, suelo(262, 912, 128))}${derrumbe}
${ESCRITORIO}${pilon(1568, 690, P_MESA2, 1, 14, 0)}${enTubo}${TUBO}${estacion}${camara}${piloto}${pilon(1498, 704, P_MESA, 0, 9, 0.12)}
<g transform="translate(1452 700)">${TINTERO}</g>${LIBRO_ABIERTO}${cirio}${halo(200, 1)}${clawd}${pluma}${ayuda}${oro}${vuelos}${motas}${luzSenal}${llamada}
<rect x="-20" y="690" width="1640" height="330" fill="url(#bajoEscena)"/>
${indicador}
</svg>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs><style>
.fl{animation:fl ease-in-out infinite alternate}@keyframes fl{0%{transform:scale(1,1)}28%{transform:scale(.93,1.06)}55%{transform:scale(1.03,.95)}80%{transform:scale(.95,1.05)}100%{transform:scale(1,.98)}}
.fv{animation:fv ease-in-out infinite alternate}@keyframes fv{from{transform:skewX(-3deg)}to{transform:skewX(4deg)}}
.lu{animation:lu ease-in-out infinite alternate}@keyframes lu{0%{opacity:.86}35%{opacity:.98}60%{opacity:.9}100%{opacity:1}}
.mt{animation:mt ease-in-out infinite alternate}@keyframes mt{from{opacity:.2;transform:translate(-8px,16px)}to{opacity:.65;transform:translate(10px,-24px)}}
.hm{opacity:0;animation:hm linear infinite}@keyframes hm{0%{opacity:0;transform:scale(.5)}25%{opacity:.7}100%{opacity:0;transform:translate(8px,-46px) scale(1.2)}}
.es{animation:es linear infinite alternate}@keyframes es{from{transform:translateX(-8px)}to{transform:translateX(12px)}}.et2{animation:et2 ease-in-out infinite alternate}@keyframes et2{from{transform:rotate(-3deg)}to{transform:translateY(-2px) rotate(4deg)}}
.et,.va{font:700 11px Georgia,'Times New Roman',serif;font-variant-numeric:lining-nums;letter-spacing:1.2px;fill:#5a3820}.va{font-size:19px;letter-spacing:0;fill:#2a150b;text-anchor:end}.ho{font:700 13px Georgia,'Times New Roman',serif;fill:#ffdf9c;text-anchor:middle}.lt{font-family:Georgia,'Times New Roman',serif;font-weight:700;fill:#ffd978}
${CSS_EVENTO[ev ?? ''] ?? ''}${[...new Set(reglas)].join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>${cuerpo}`
}
