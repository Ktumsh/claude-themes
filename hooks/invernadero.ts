import { AMBAR, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, fundidoFijo, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, TRANS_MS, transcurrido, unidad, type Estado } from './comun.ts'
import { CIPRES, ROBLE } from './invernadero-relieve.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, DEFS_FIESTA, DEFS_SUENO, escala, figura, GLOBO, type P, sombra, sprite, zetas } from './clawd.ts'

const { r: rnd, n: ent } = azar(2046091344)
const f1 = (v: number) => +v.toFixed(1)
const o2 = (v: number) => +v.toFixed(2)
const o3 = (v: number) => +v.toFixed(3)
type Parada = [number, string, number?]
const conAlfa = (c: string, a = 1) => (a === 1 ? c : c + Math.round(a * 255).toString(16).padStart(2, '0'))
const paradas = (ps: Parada[]) => ps.map(([o, c, a]) => `<stop offset="${o}" stop-color="${conAlfa(c, a)}"/>`).join('')
const lin = (id: string, attrs: string, ps: Parada[]) => `<linearGradient id="${id}" ${attrs}>${paradas(ps)}</linearGradient>`
const radial = (id: string, ps: Parada[], attrs = '') => `<radialGradient id="${id}" ${attrs}>${paradas(ps)}</radialGradient>`
const VERT = 'x1="0" y1="0" x2="0" y2="1"'
const USO = 'gradientUnits="userSpaceOnUse"'
// Pasa los trazos a coordenadas relativas con el error de redondeo corregido punto a punto.
const LARGO: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, T: 2, S: 4, A: 7, Z: 0 }
function relativo(d: string, dec: number) {
  const q = 10 ** dec
  const num = (v: number) => String(Math.round(v * q) / q).replace(/^(-?)0\./, '$1.').replace(/^-0$/, '0')
  let out = ''
  let [x, y, rx, ry, ix, iy, rix, riy] = [0, 0, 0, 0, 0, 0, 0, 0]
  let previo = ''
  const pon = (c: string, ns: string[]) => {
    const pega = c === previo && c !== 'z' && c !== 'm'
    let t = pega ? '' : c
    ns.forEach((n, i) => (t += (i === 0 && !pega) || n[0] === '-' || (n[0] === '.' && /\.\d+$/.test(t || out)) ? n : ` ${n}`))
    out += t
    previo = c
  }
  for (const [, cmd, resto] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const C = cmd!.toUpperCase()
    const abs = cmd === C
    const ns = (resto!.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number)
    const k = LARGO[C]!
    if (C === 'Z') {
      pon('z', [])
      ;[x, y, rx, ry] = [ix, iy, rix, riy]
      continue
    }
    for (let i = 0; i < ns.length; i += k) {
      const a = ns.slice(i, i + k)
      const X = (v: number) => (abs ? v : x + v)
      const Y = (v: number) => (abs ? v : y + v)
      let [nx, ny] = [x, y]
      if (C === 'H') nx = X(a[0]!)
      else if (C === 'V') ny = Y(a[0]!)
      else [nx, ny] = [X(a[k - 2]!), Y(a[k - 1]!)]
      const [dx, dy] = [Math.round((nx - rx) * q) / q, Math.round((ny - ry) * q) / q]
      if (C === 'M' && i === 0) pon('m', [num(dx), num(dy)])
      else if (C === 'M' || C === 'L' || C === 'H' || C === 'V') {
        if (dx || dy || C === 'H') dy === 0 ? pon('h', [num(dx)]) : dx === 0 ? pon('v', [num(dy)]) : pon('l', [num(dx), num(dy)])
      } else if (C === 'A') pon('a', [...a.slice(0, 5).map(v => num(v)), num(dx), num(dy)])
      else pon(C.toLowerCase(), [...a.slice(0, k - 2).map((v, j) => num((j % 2 ? Y(v) - ry : X(v) - rx))), num(dx), num(dy)])
      ;[x, y] = [nx, ny]
      ;[rx, ry] = [rx + dx, ry + dy]
      if (C === 'M' && i === 0) [ix, iy, rix, riy] = [x, y, rx, ry]
    }
  }
  return out.replace(/^m/, 'M')
}
const apretar = (html: string, dec = 1) => html.replace(/ d="([^"]+)"/g, (_, d: string) => ` d="${relativo(d, dec)}"`).replace(/(?<=[("\s])0\.(?=\d)/g, '.')
const suave = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const tinte = (a: string, b: string, t: number) => `#${[1, 3, 5].map(i => Math.round(mezcla(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')}`
const traza = (d: string, fill: string, o?: number) => `<path d="${d}" fill="${conAlfa(fill, o)}"/>`
const raya = (d: string, color: string, w: number, o?: number, extra = '') => `<path d="${d}" fill="none" stroke="${conAlfa(color, o)}" stroke-width="${f1(w)}"${extra}/>`
const poli = (p: P[]) => `M${p.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}z`
const seg = (a: P, b: P) => `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`
const fluida = (p: P[], sigue = false) =>
  p
    .map(([x, y], i) => {
      if (!i) return `${sigue ? 'L' : 'M'}${f1(x)} ${f1(y)}`
      const [a, b, d] = [p[Math.max(0, i - 2)]!, p[i - 1]!, p[Math.min(p.length - 1, i + 1)]!]
      return `${i === 1 ? `C${f1(b[0] + (x - a[0]) / 6)} ${f1(b[1] + (y - a[1]) / 6)} ` : 'S'}${f1(x - (d[0] - b[0]) / 6)} ${f1(y - (d[1] - b[1]) / 6)} ${f1(x)} ${f1(y)}`
    })
    .join('')

// Cámara: X y Y en metros, z hacia el fondo.
const pr = (X: number, Y: number, z: number): P => [800 + (X * 1000) / z, 440 + ((1.9 - Y) * 1000) / z]
const [ANCHO, ALERO, FLECHA, ZOCALO, FONDO] = [3.6, 2.1, 2.4, 0.7, 9]
const techo = (g: number): P => [ANCHO * Math.cos((g * Math.PI) / 180), ALERO + FLECHA * Math.sin((g * Math.PI) / 180)]
const enTecho = (g: number, z: number, s = 1) => pr(s * techo(g)[0], techo(g)[1], z)
const cuad = (a: P, b: P, c: P, d: P) => poli([a, b, c, d])
const LUNA: P = [1296, 236]

// Jardín: arboleda en la bruma, seto recortado con su paso, naranjos en bola y cipreses. La luz viene de la luna.
const { n: entJ } = azar(5521)
const arbol = (id: string, a: typeof ROBLE) => `<g id="${id}"><path d="${a.masa}"/><path id="${id}l" d="${a.luz}" fill="#8fd6d2" fill-opacity=".15"/></g>`
const planta0 = (id: string) => ([x, y, k, a = Math.abs(k!)]: number[]) => `<use href="#${id}" transform="translate(${x} ${y})scale(${k}${k === a ? '' : ` ${a}`})"/>`
const DEFS_JARDIN = arbol('tr', ROBLE) + arbol('cy', CIPRES) + `<g id="fi">${[[8, 2, 1.02], [140, 5, -0.86, 0.78], [262, 0, 1.2, 1.08], [366, 4, -0.8, 0.86]].map(planta0('tr')).join('')}</g><g id="fs">${[[0, 572, 0.8, 0.5], [118, 566, -0.7, 0.42], [205, 574, 0.66, 0.52], [306, 568, -0.86, 0.46]].map(planta0('trl')).join('')}</g>`
const seto = (x0: number, x1: number) => {
  const arriba: string[] = []
  for (let x = x0; x < x1; x += entJ(18, 34)) arriba.push(`${Math.round(x)} ${Math.round(496 + entJ(-2, 2))}`)
  return `M${arriba.join('L')}L${x1} 496V556H${x0}z`
}
const SETO = `<g fill="#2b6870"><path id="se" d="${seto(-20, 764)}${seto(836, 1620)}"/></g><use href="#se" y="5" fill="url(#cerca)"/>`
const JARDIN =
  `<path d="M-20 474H1620V540H-20z" fill="#153f4b"/><g fill="#153f4b">${[[-14, 518, 1], [452, 520, 0.86], [1180, 516, -0.98], [1262, 518, 1.04]].map(planta0('fi')).join('')}</g><path d="M-20 400H1620V540H-20z" fill="url(#bruma)"/>` +
  `<path d="M-20 508H1620V660H-20z" fill="url(#prado)"/>` +
  traza('M790 552C795 540 812 534 806 524H811C820 536 812 544 814 552zM752 660C762 622 784 584 787 552H815C819 584 838 622 850 660z', 'url(#senda)') +
  `<g fill="#0f323b">${[[318, 540, 1.02], [404, 542, 1.24], [592, 536, 0.86], [622, 536, 0.6], [1006, 538, 0.98], [1236, 540, 1.12]].map(planta0('cy')).join('')}${[[40, 546, 1.12], [190, 540, 0.62], [510, 538, -0.72], [1086, 540, 0.8], [1350, 540, -0.68], [1532, 546, 1.1]].map(planta0('tr')).join('')}</g>` +
  SETO + [-10, 390, 870, 1262].map(x => `<use href="#fs" x="${x}"/>`).join('') +
  `<g fill="#0b2a32">${[[750, 566, 0.52], [850, 566, -0.52]].map(planta0('tr')).join('')}</g>`
const ESTRELLAS = Array.from({ length: 22 }, () => `M${Math.round(ent(0, 1600))} ${Math.round(ent(20, 330))}h${rnd() < 0.2 ? 2.2 : 1.5}v1.6h-1.6z`).join('')

// Vidrio: paños entre costillas y correas.
const CORREAS = [0, 14, 38, 64, 90]
const COSTILLAS = [FONDO, 7.4, 6, 4.6, 3.7]
const PANOS = (() => {
  const d = ['', '', '']
  for (const s of [-1, 1])
    for (let i = 1; i < COSTILLAS.length; i++)
      for (let k = 0; k < 4; k++) {
        const [za, zb] = [COSTILLAS[i - 1]!, COSTILLAS[i]!]
        for (let m = 0; m < 4; m++) {
          if (rnd() < 0.74) continue
          const [z0, z1] = [mezcla(za, zb, m / 4), mezcla(za, zb, (m + 1) / 4)]
          const q = [enTecho(CORREAS[k]!, z0, s), enTecho(CORREAS[k]!, z1, s), enTecho(CORREAS[k + 1]!, z1, s), enTecho(CORREAS[k + 1]!, z0, s)]
          if (q.some(([x, y]) => y > 0 && x > 0 && x < 1600)) d[Math.floor(rnd() * 3)] += poli(q)
        }
      }
  return traza(d[1]!, '#8fd0dc', 0.06) + traza(d[2]!, '#03101a', 0.16)
})()
const REFLEJOS = (() => {
  let d = ''
  for (const [s, zc, k, w] of [[-1, 6.7, 0, 0.32], [-1, 5.3, 1, 0.4], [-1, 5.5, 0, 0.2], [1, 6.5, 0, 0.22], [1, 5.2, 1, 0.34], [1, 4.4, 0, 0.3], [-1, 4.3, 0, 0.34], [1, 8.1, 1, 0.4], [-1, 8, 1, 0.5]] as const) {
    const [a, b] = [CORREAS[k]! + 1, CORREAS[k + 1]! - 1]
    d += cuad(enTecho(a, zc, s), enTecho(a, zc - w, s), enTecho(b, zc - w - 0.35, s), enTecho(b, zc - 0.35, s))
  }
  for (const [s, zc, w] of [[-1, 7.9, 0.4], [-1, 5.7, 0.26], [1, 6.9, 0.3], [1, 5.6, 0.2], [1, 4.4, 0.2]] as const)
    d += cuad(pr(s * ANCHO, ZOCALO, zc), pr(s * ANCHO, ZOCALO, zc - w), pr(s * ANCHO, ALERO, zc - w - 0.3), pr(s * ANCHO, ALERO, zc - 0.3))
  let f = ''
  for (const [X, w, y] of [[-2.8, 0.22, 3.7], [-1.45, 0.16, 3.2], [1, 0.26, 3.9], [2.35, 0.14, 3.3]] as const) f += `M${f1(pr(X, 1, FONDO)[0])} 540Q${f1(pr(X + 0.14, 2.2, FONDO)[0])} 420 ${pr(X + 0.8, y, FONDO).map(f1).join(' ')}L${pr(X + 0.8 + w * 2.4, y, FONDO).map(f1).join(' ')}Q${f1(pr(X + 0.3 + w, 2.2, FONDO)[0])} 420 ${f1(pr(X + w, 1, FONDO)[0])} 540z`
  return `<g filter="url(#rv)">${traza(d, 'url(#reflejo)')}${traza(f, 'url(#reflejoF)')}</g>`
})()
const arco = (z: number) => {
  const [a, b, c, d] = [pr(-ANCHO, ZOCALO, z), pr(-ANCHO, ALERO, z), pr(ANCHO, ALERO, z), pr(ANCHO, ZOCALO, z)]
  return `M${f1(a[0])} ${f1(a[1])}V${f1(b[1])}A${f1((ANCHO * 1000) / z)} ${f1((FLECHA * 1000) / z)} 0 0 1 ${f1(c[0])} ${f1(c[1])}V${f1(d[1])}`
}
const HIERRO = '#0b2023'
const FILO = '#6fa6ac'
const ESTRUCTURA = (() => {
  let finas = ''
  for (let i = 1; i < COSTILLAS.length; i++) for (let m = 1; m < 4; m++) finas += arco(mezcla(COSTILLAS[i - 1]!, COSTILLAS[i]!, m / 4))
  const largas = (g: number[], z1 = 2.9) => g.flatMap(q => (q === 90 ? [1] : [-1, 1]).map(s => seg(enTecho(q, FONDO, s), enTecho(q, z1, s)))).join('')
  const medio = [-1, 1].map(s => seg(pr(s * ANCHO, 1.4, FONDO), pr(s * ANCHO, 1.4, 2.9))).join('')
  const alero = [-1, 1].map(s => cuad(pr(s * ANCHO, ALERO + 0.05, FONDO), pr(s * ANCHO, ALERO - 0.05, FONDO), pr(s * ANCHO, ALERO - 0.05, 2.9), pr(s * ANCHO, ALERO + 0.05, 2.9))).join('')
  // Hastial del fondo.
  const alto = (X: number) => ALERO + FLECHA * Math.sqrt(1 - (X / ANCHO) ** 2)
  let montantes = ''
  for (const X of [0.6, 1.2, 1.8, 2.4, 3]) for (const s of [-1, 1]) montantes += seg(pr(s * X, ZOCALO, FONDO), pr(s * X, alto(X), FONDO))
  const [ce, cd] = [pr(-ANCHO, ALERO, FONDO), pr(ANCHO, ALERO, FONDO)]
  const travesano = seg(ce, cd) + seg(pr(-ANCHO, 1.4, FONDO), pr(-0.6, 1.4, FONDO)) + seg(pr(0.6, 1.4, FONDO), pr(ANCHO, 1.4, FONDO))
  const abanico = `M${f1(pr(-2.1, ALERO, FONDO)[0])} ${f1(ce[1])}A${f1(2100 / 9)} ${f1(1400 / 9)} 0 0 1 ${f1(pr(2.1, ALERO, FONDO)[0])} ${f1(ce[1])}`
  const puerta = `${seg(pr(-0.6, 0, FONDO), pr(-0.6, ALERO, FONDO))}${seg(pr(0.6, 0, FONDO), pr(0.6, ALERO, FONDO))}${seg(pr(0, 0, FONDO), pr(0, ALERO, FONDO))}${seg(pr(-0.6, 0.62, FONDO), pr(0.6, 0.62, FONDO))}${seg(pr(-0.6, 1.4, FONDO), pr(0.6, 1.4, FONDO))}`
  const gruesas = COSTILLAS.map(z => raya(arco(z), HIERRO, z === FONDO ? 8 : 52 / z)).join('')
  const luces = COSTILLAS.map(z => `<g transform="translate(${f1(-17 / z)} ${f1(-14 / z)})">${raya(arco(z), 'url(#filo)', 8 / z)}</g>`).join('')
  return raya(finas, '#0c2427', 1.5, 0.85) + raya(montantes + abanico + travesano, HIERRO, 3) + raya(puerta, HIERRO, 5) + raya(largas([14, 64]) + medio, HIERRO, 3) + raya(largas([38, 90]), HIERRO, 5) + traza(alero, HIERRO) + gruesas + luces
})()
const VAHO = [-1, 1].map(s => traza(cuad(pr(s * ANCHO, 1.5, FONDO), pr(s * ANCHO, 1.5, 3), pr(s * ANCHO, ZOCALO, 3), pr(s * ANCHO, ZOCALO, FONDO)), 'url(#vaho)')).join('') + traza([-1, 1].map(s => cuad(pr(s * ANCHO, 1.5, FONDO), pr(s * 0.6, 1.5, FONDO), pr(s * 0.6, ZOCALO, FONDO), pr(s * ANCHO, ZOCALO, FONDO))).join(''), 'url(#vahoF)')

// Ventana del techo, entornada: gira en su canto superior.
const VENTANA = (() => {
  const [z0, z1] = [6.06, 7.32]
  const hueco = [enTecho(15, z0), enTecho(37, z0), enTecho(37, z1), enTecho(15, z1)] as P[]
  const abre = (p: P, z: number): P => pr(p[0] + 0.27, p[1] + 0.12, z)
  const bajo = techo(15)
  const hoja: P[] = [abre(bajo, z0), enTecho(37, z0), enTecho(37, z1), abre(bajo, z1)]
  const en = (u: number, v: number): P => {
    const a: P = [mezcla(hoja[0]![0], hoja[3]![0], u), mezcla(hoja[0]![1], hoja[3]![1], u)]
    const b: P = [mezcla(hoja[1]![0], hoja[2]![0], u), mezcla(hoja[1]![1], hoja[2]![1], u)]
    return [mezcla(a[0], b[0], v), mezcla(a[1], b[1], v)]
  }
  const barrotes = [0.25, 0.5, 0.75].map(u => seg(en(u, 0), en(u, 1))).join('')
  const pie: P = [mezcla(hueco[0]![0], hueco[3]![0], 0.5), mezcla(hueco[0]![1], hueco[3]![1], 0.5)]
  const [x, y] = [f1(pie[0]), f1(pie[1])]
  const punta = pr(bajo[0] + 0.27, bajo[1] + 0.12, z0)
  const abierta = pr(bajo[0] + 0.86, bajo[1] + 0.52, z0)
  // Afín que deja quieta la bisagra y lleva el canto bajo de su lugar hasta `k` abierto.
  const giro = (k: number) => {
    const [a, b] = [hoja[1]!, hoja[2]!]
    const q: P = [mezcla(punta[0], abierta[0], k), mezcla(punta[1], abierta[1], k)]
    const [u, v, w]: [P, P, P] = [[b[0] - a[0], b[1] - a[1]], [punta[0] - a[0], punta[1] - a[1]], [q[0] - a[0], q[1] - a[1]]]
    const det = u[0] * v[1] - u[1] * v[0]
    const m = (r: 0 | 1) => [(u[r] * v[1] - w[r] * u[1]) / det, (w[r] * u[0] - u[r] * v[0]) / det] as P
    const [mx, my] = [m(0), m(1)]
    return `transform:matrix(${[mx[0], my[0], mx[1], my[1]].map(n => +n.toFixed(4)).join(',')},${f1(a[0] - mx[0] * a[0] - mx[1] * a[1])},${f1(a[1] - my[0] * a[0] - my[1] * a[1])})`
  }
  return {
    giro,
    hueco: traza(poli(hueco), '#2a6480', 0.16) + raya(poli(hueco), '#12363a', 7),
    varilla: raya(seg(pie, en(0.5, 0.04)), '#b08d4a', 3),
    batiente:
      traza(poli(hoja), 'url(#hojaV)') + traza(cuad(en(0.3, 0), en(0.52, 0), en(0.36, 1), en(0.14, 1)), '#d8f4f6', 0.09) +
      raya(barrotes, '#1d4a4c', 2.4) + raya(poli(hoja), '#2c6462', 7, undefined, ' stroke-linejoin="round"') + raya(`M${hoja[1]!.map(f1).join(' ')}L${hoja[0]!.map(f1).join(' ')}L${hoja[3]!.map(f1).join(' ')}`, '#a9dcd6', 1.6, 0.75) +
      [0.2, 0.8].map(u => { const [cx, cy] = en(u, 1); return `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="4" fill="#c9a45c"/>` }).join(''),
    cordel: raya(`M${x} ${y}q-3 26 0 52`, '#b08d4a', 1.6) + `<circle cx="${x}" cy="${f1(y + 55)}" r="4" fill="#c9a45c"/>`,
  }
})()

// Suelo y mesas.
const BORDE = 1.55
const MESA = 0.85
const FRENTE = 4
const SUELO = (() => {
  const d = ['', '', '']
  const juntas: string[] = []
  let z = 3.3
  let i = 0
  while (z < FONDO) {
    const z2 = Math.min(FONDO, z + 0.52 + rnd() * 0.16)
    for (const s of [-1, 1]) {
      const cortes = [0.3, i % 2 ? 0.82 : 1.05, i % 2 ? 1.36 : 1.6, 2.2]
      for (let k = 0; k < 3; k++) {
        const [a, b] = [s * (cortes[k]! + 0.012), s * (cortes[k + 1]! - 0.012)]
        d[Math.floor(rnd() * 3)] += cuad(pr(a, 0, z + 0.015), pr(b, 0, z + 0.015), pr(b, 0, z2 - 0.015), pr(a, 0, z2 - 0.015))
      }
    }
    z = z2
    i++
  }
  for (const [k, a, b, za, zb] of [[1, 2.22, 2.74, 3.3, 3.98], [0, 2.76, 3.4, 3.3, 3.98], [2, 2.22, 2.96, 4, 4.7], [1, 2.98, 3.6, 4, 4.7]] as const) for (const s of [-1, 1]) d[k] += cuad(pr(s * a, 0, za), pr(s * b, 0, za), pr(s * b, 0, zb), pr(s * a, 0, zb))
  let ranuras = ''
  for (let q = 3.3; q < 8.9; q *= 1.055) ranuras += cuad(pr(-0.21, 0, q), pr(0.21, 0, q), pr(0.21, 0, q * 1.029), pr(-0.21, 0, q * 1.029))
  juntas.push(traza(cuad(pr(-0.28, 0, 2.6), pr(0.28, 0, 2.6), pr(0.28, 0, FONDO), pr(-0.28, 0, FONDO)), '#17383a'), traza(ranuras, '#050f12'))
  return `<path d="M-20 640H1620V1020H-20z" fill="#0a1c1f"/>${traza(d[0]!, '#122b2f')}${traza(d[1]!, '#15323a')}${traza(d[2]!, '#102629')}${juntas.join('')}<path d="M-20 640H1620V1020H-20z" fill="url(#mojado)"/>`
})()
const ZOCALOS = (() => {
  const [a, b] = [pr(-ANCHO, ZOCALO, FONDO), pr(-0.62, 0, FONDO)]
  let h = ''
  for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) if (rnd() < 0.82 && s > 0) {
    const x = 0.66 + k * 0.24 + (i % 2) * 0.12
    h += cuad(pr(s * x, 0.11 + i * 0.095, FONDO), pr(s * (x + 0.22), 0.11 + i * 0.095, FONDO), pr(s * (x + 0.22), 0.185 + i * 0.095, FONDO), pr(s * x, 0.185 + i * 0.095, FONDO))
  }
  return [-1, 1].map(s => traza(cuad(pr(s * ANCHO, ZOCALO, FONDO), pr(s * 0.62, ZOCALO, FONDO), pr(s * 0.62, 0, FONDO), pr(s * ANCHO, 0, FONDO)) + cuad(pr(s * ANCHO, ZOCALO, FONDO), pr(s * ANCHO, ZOCALO, 3), pr(s * ANCHO, 0, 3), pr(s * ANCHO, 0, FONDO)), '#0e2326')).join('') + `<path id="la" d="${h}" fill="#1b383a"/><use href="#la" transform="matrix(-1 0 0 1 1600 0)"/>` + traza(`M${f1(a[0])} ${f1(a[1] - 4)}H${f1(b[0])}v7H${f1(a[0])}zM${f1(1600 - b[0])} ${f1(a[1] - 4)}H${f1(1600 - a[0])}v7H${f1(1600 - b[0])}z`, '#34605f')
})()
const ESPEJO = 'transform="matrix(-1 0 0 1 1600 0)"'
const MESA_DER = (() => {
  const q = pr
  let liston = ''
  let claro = ''
  const cortes = [BORDE]
  while (cortes.at(-1)! < ANCHO) cortes.push(cortes.at(-1)! + 0.19 + rnd() * 0.05)
  for (let i = 1; i < cortes.length; i++) {
    const [a, b] = [cortes[i - 1]! + 0.01, cortes[i]! - 0.012]
    const d = cuad(q(a, MESA, FRENTE), q(b, MESA, FRENTE), q(b, MESA, FONDO), q(a, MESA, FONDO))
    if (rnd() < 0.5) liston += d
    else claro += d
  }
  const pata = (X: number, z: number, w: number) => {
    const [t, b] = [q(X, MESA - 0.08, z), q(X, 0, z)]
    const m = (t[1] + b[1]) / 2
    return `M${f1(t[0] - w)} ${f1(t[1])}h${f1(2 * w)}L${f1(t[0] + w * 0.55)} ${f1(t[1] + w * 2)}L${f1(b[0] + w * 0.45)} ${f1(m)}L${f1(b[0] + w * 0.55)} ${f1(b[1] - w * 1.4)}L${f1(b[0] + w * 1.2)} ${f1(b[1])}h${f1(-2.4 * w)}L${f1(b[0] - w * 0.55)} ${f1(b[1] - w * 1.4)}L${f1(b[0] - w * 0.45)} ${f1(m)}L${f1(t[0] - w * 0.55)} ${f1(t[1] + w * 2)}z`
  }
  const [xb, xf] = [q(BORDE, 0, FRENTE)[0], q(ANCHO + 0.6, 0, FRENTE)[0]]
  const [x0, w] = [Math.min(xb, xf), Math.abs(xf - xb)]
  const voluta = (X: number, dir: number) => {
    const [x, y] = q(X, MESA - 0.08, FRENTE)
    return `M${f1(x)} ${f1(y + 46)}c${10 * dir} -4 ${34 * dir} -14 ${40 * dir} -44M${f1(x + 14 * dir)} ${f1(y + 24)}c${-6 * dir} -14 ${14 * dir} -20 ${13 * dir} -7c${-1 * dir} 8 ${-9 * dir} 5 ${-7 * dir} -1`
  }
  return (
    traza(cuad(q(BORDE, MESA - 0.06, FRENTE), q(BORDE, MESA - 0.06, FONDO), q(BORDE, 0, FONDO), q(BORDE, 0, FRENTE)), 'url(#bajo)') +
    traza(cuad(q(BORDE, 0.34, FRENTE), q(BORDE, 0.34, FONDO), q(BORDE, 0.29, FONDO), q(BORDE, 0.29, FRENTE)), '#1a3a3a') +
    traza([5.2, 6.8, 8.7].map(z => pata(BORDE + 0.04, z, 38 / z)).join(''), '#163132') +
    traza(cuad(q(BORDE, MESA, FRENTE), q(ANCHO, MESA, FRENTE), q(ANCHO, MESA, FONDO), q(BORDE, MESA, FONDO)), '#0a1817') + traza(liston, '#2b3a33') + traza(claro, '#33443a') +
    traza(cuad(q(BORDE, MESA, FRENTE), q(ANCHO, MESA, FRENTE), q(ANCHO, MESA, FONDO), q(BORDE, MESA, FONDO)), 'url(#mesaD)') +
    traza(cuad(q(BORDE, MESA, FRENTE), q(BORDE, MESA, FONDO), q(BORDE, MESA - 0.07, FONDO), q(BORDE, MESA - 0.07, FRENTE)), '#234848') +
    `<path d="M${f1(x0)} 718h${f1(w)}v130h-${f1(w)}z" fill="#071314"/><path d="M${f1(x0)} 847h${f1(w)}v68h-${f1(w)}z" fill="url(#hondo)"/>` +
    `<rect x="${f1(x0)}" y="832" width="${f1(w)}" height="9" fill="#1c3c3c"/><rect x="${f1(x0)}" y="841" width="${f1(w)}" height="6" fill="#0c1f20"/>` +
    raya(voluta(BORDE + 0.05, 1) + voluta(2.6, 1) + voluta(2.6, -1), '#1f4343', 4) +
    traza([BORDE + 0.05, 2.6].map(X => `M${f1(q(X, 0, FRENTE)[0] - 26)} 915a26 5 0 0 0 52 0a26 5 0 0 0-52 0`).join(''), '#02090a', 0.7) + traza(pata(BORDE + 0.05, FRENTE, 11) + pata(2.6, FRENTE, 11), '#234a4a') +
    `<rect x="${f1(x0)}" y="702" width="${f1(w)}" height="19" fill="url(#canto)"/><rect x="${f1(x0)}" y="702" width="${f1(w)}" height="2" fill="#8fbdb4" fill-opacity=".45"/>`
  )
})()

// Hojas tipo: nacen en (0, 0) y apuntan hacia arriba; el tono llega por currentColor.
const cubica = (p: [P, P, P, P], t: number): P => [0, 1].map(k => (1 - t) ** 3 * p[0]![k]! + 3 * (1 - t) ** 2 * t * p[1]![k]! + 3 * (1 - t) * t * t * p[2]![k]! + t ** 3 * p[3]![k]!) as P
const normal = (p: [P, P, P, P], t: number): P => {
  const [a, b] = [cubica(p, Math.max(0, t - 0.01)), cubica(p, Math.min(1, t + 0.01))]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
}
const alLado = (p: [P, P, P, P], t: number, w: number): P => {
  const [c, n] = [cubica(p, t), normal(p, t)]
  return [c[0] + n[0] * w, c[1] + n[1] * w]
}
function cinta(eje: [P, P, P, P], perfil: (t: number) => number, n: number, roturas: [number[], number[]] = [[], []]) {
  const lado = (s: 1 | -1, rot: number[]) => {
    let d = ''
    let tramo: P[] = [cubica(eje, 0)]
    const ts = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n)
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i]!
      const r = rot.find(q => q > (ts[i - 1] ?? 0) && q <= t)
      if (r !== undefined) {
        tramo.push(alLado(eje, r - 0.012, s * perfil(r)))
        d += fluida(tramo, d !== '') + `L${alLado(eje, r - 0.05, s * perfil(r) * 0.3).map(f1).join(' ')}`
        tramo = [alLado(eje, r + 0.022, s * perfil(r) * 0.96)]
        if (t - r < 0.03) continue
      }
      tramo.push(alLado(eje, t, s * perfil(t)))
    }
    tramo.push(cubica(eje, 1))
    return d + fluida(tramo, d !== '')
  }
  const vuelta = Array.from({ length: 5 }, (_, i) => cubica(eje, 1 - (i + 1) / 5))
  const mitad = (s: 1 | -1, rot: number[]) => `${lado(s, rot)}${fluida(vuelta, true)}z`
  return { a: mitad(1, roturas[0]), b: mitad(-1, roturas[1]), eje: fluida(Array.from({ length: 6 }, (_, i) => cubica(eje, i / 5))) }
}
const SOMBRA = '#02110f'
// Pocos trazos por hoja: el costo de dibujar la escena crece con la cantidad de piezas.
const hojaDef = (id: string, a: string, b: string, nervio: string, w: number, venas = '', regla = '') =>
  `<g id="${id}"><path d="${a}${b}"${regla}/><path d="${b}" fill="${SOMBRA}" fill-opacity=".34"${regla}/>${venas ? raya(venas, '#dff5d0', 0.9, 0.17) : ''}${raya(nervio, '#dff5d0', w, 0.42)}</g>`

const MONSTERA = (() => {
  const margen: P[] = [[0, -2], [9, 15], [27, 19], [45, 6], [53, -18], [50, -45], [36, -73], [17, -95], [0, -110]]
  const M = (u: number): P => {
    const v = u * (margen.length - 1)
    const i = Math.min(margen.length - 2, Math.floor(v))
    const t = v - i
    const [a, b, c, d] = [margen[Math.max(0, i - 1)]!, margen[i]!, margen[i + 1]!, margen[Math.min(margen.length - 1, i + 2)]!]
    return [0, 1].map(k => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t ** 3)) as P
  }
  const cortes = [0.4, 0.535, 0.665, 0.79, 0.895]
  const dentro = [[13, -14], [15, -32], [14, -50], [11, -68], [7, -85]] as P[]
  const nudos = [-8, -24, -42, -60, -77]
  const lado = (s: 1 | -1) => {
    let d = 'M0-2'
    let u0 = 0
    const p2 = ([x, y]: P) => `${f1(s * x)} ${f1(y)}`
    cortes.forEach((u, i) => {
      const ini = u0 === 0 ? 0 : u0 + 0.016
      const pts = Array.from({ length: i ? 3 : 5 }, (_, k, ) => M(mezcla(ini, u - 0.016, (k + (i ? 0.25 : 1)) / (i ? 2.5 : 5))))
      if (i) pts.push(M(u - 0.012))
      d += fluida(pts.map(([x, y]) => [s * x, y] as P), true)
      const [g, e, m] = [dentro[i]!, M(u - 0.012), M(u + 0.02)]
      d += `Q${p2([mezcla(e[0], g[0], 0.6), mezcla(e[1], g[1], 0.6) - 1])} ${p2(g)}Q${p2([mezcla(m[0], g[0], 0.5), mezcla(m[1], g[1], 0.5) - 4])} ${p2(m)}`
      u0 = u
    })
    d += fluida([M(0.92), M(0.96), [0, -110] as P].map(([x, y]) => [s * x, y] as P), true) + 'z'
    // Ojales junto al nervio.
    for (const [x, y] of [[9, -23], [9, -41], [8, -59]] as P[]) d += `M${f1(s * (x - 4))} ${y + 3}q${s * 1} -6 ${s * 9} -7q${-s * 1} 6 ${-s * 9} 7z`
    return d
  }
  const venas = nudos.flatMap((y, i) => [-1, 1].map(s => { const [x, v] = M([0.27, 0.465, 0.6, 0.725, 0.84][i]!); return `M0 ${y}Q${f1(s * x * 0.45)} ${f1(mezcla(y, v, 0.4) - 3)} ${f1(s * x * 0.86)} ${f1(mezcla(y, v, 0.9))}` })).join('')
  return hojaDef('mo', lado(1), lado(-1), 'M0-1L0-104', 1.8, venas, ' fill-rule="evenodd"')
})()

const bananoDef = (id: string, eje: [P, P, P, P], ancho: number, rot: [number[], number[]]) => {
  const perfil = (t: number) => (t < 0.1 ? 2.6 : 2.6 + ancho * Math.sin(Math.PI * Math.min(1, ((t - 0.1) / 0.9) ** 0.72)) ** 0.62)
  const c = cinta(eje, perfil, 14, rot)
  let venas = ''
  for (let t = 0.2; t < 0.95; t += 0.07) for (const s of [1, -1]) if (!rot[s > 0 ? 0 : 1].some(r => Math.abs(t + 0.045 - r) < 0.05)) venas += seg(cubica(eje, t), alLado(eje, t + 0.045, s * perfil(t + 0.045) * 0.92))
  return hojaDef(id, c.a, c.b, c.eje, 3.4, venas)
}
const BANANO = bananoDef('ba', [[0, 0], [6, -96], [58, -196], [176, -184]], 31, [[0.4, 0.58, 0.8], [0.33, 0.5, 0.69]]) + bananoDef('bu', [[0, 0], [-6, -80], [4, -170], [44, -246]], 29, [[0.46, 0.72], [0.62]])

const fronda = (id: string, eje: [P, P, P, P], n: number, largo: number, ancho: number, cae: number) => {
  const lado = (s: 1 | -1) => {
    let d = ''
    for (let i = 0; i < n; i++) {
      const t = 0.1 + (0.88 * i) / (n - 1)
      const l = largo * Math.min(1, 0.35 + t * 2.6) * (1 - t ** 2.2 * 0.9)
      const [c, nn] = [cubica(eje, t), normal(eje, t)]
      const tg: P = [nn[1], -nn[0]]
      const dir: P = [nn[0] * s * 0.86 + tg[0] * 0.5, nn[1] * s * 0.86 + tg[1] * 0.5 + cae]
      const [ex, ey] = [c[0] + dir[0] * l, c[1] + dir[1] * l]
      const [mx, my] = [c[0] + dir[0] * l * 0.45, c[1] + dir[1] * l * 0.45 - cae * l * 0.2]
      const w = ancho * (1 - t * 0.55)
      d += `M${f1(c[0])} ${f1(c[1])}Q${f1(mx + tg[0] * w)} ${f1(my + tg[1] * w)} ${f1(ex)} ${f1(ey)}Q${f1(mx - tg[0] * w)} ${f1(my - tg[1] * w)} ${f1(c[0])} ${f1(c[1])}`
    }
    return d
  }
  const e = fluida(Array.from({ length: 6 }, (_, i) => cubica(eje, i / 5)))
  return `<g id="${id}"><path d="${lado(1)}${lado(-1)}"/><path d="${lado(1)}" fill="${SOMBRA}" fill-opacity=".3"/>${raya(e, '#b9c98a', 1.5, 0.5)}</g>`
}
const FRONDAS = fronda('he', [[0, 0], [2, -52], [30, -96], [92, -86]], 19, 25, 5, 0.12) + fronda('pa', [[0, 0], [0, -70], [22, -128], [84, -142]], 14, 50, 4.6, 0.3)

const OVAL = (() => {
  const l = (s: number) => `M0 0C${s * 16} -10 ${s * 27} -34 ${s * 24} -56C${s * 21} -78 ${s * 8} -90 0-102z`
  const v = [18, 33, 48, 62, 75].flatMap((y, i) => [-1, 1].map(s => `M0-${y}Q${s * 9} ${-y - 5} ${s * [19, 21, 19, 15, 9][i]!} ${-y - 12}`)).join('')
  return hojaDef('ov', l(1), l(-1), 'M0 4V-96', 2, v)
})()
const POTUS = (() => {
  const l = (s: number) => `M0 0C${s * 5} 12 ${s * 24} 14 ${s * 31} -4C${s * 38} -28 ${s * 20} -58 0-82z`
  return hojaDef('po', l(1), l(-1), 'M0 0V-70', 2.4, 'M0-14Q12-20 22-34M0-14Q-12-20-22-34M0-34Q9-40 14-52M0-34Q-9-40-14-52')
})()
const HIEDRA = (() => {
  const l = (s: number) => `M0 0C${s * 4} 10 ${s * 16} 14 ${s * 24} 10C${s * 22} 2 ${s * 26} -4 ${s * 42} -14C${s * 32} -22 ${s * 22} -26 ${s * 17} -30C${s * 16} -44 ${s * 8} -58 0-72z`
  return hojaDef('hi', l(1), l(-1), 'M0 0V-62', 2.4, 'M0 0Q16-6 32-13M0 0Q-16-6-32-13')
})()
const SANSE = (() => {
  const eje: [P, P, P, P] = [[0, 0], [-3, -50], [4, -95], [1, -150]]
  const w = (t: number) => (t > 0.985 ? 0.6 : 5.5 + 6.5 * Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.14))) * (t > 0.8 ? 1 - ((t - 0.8) / 0.2) ** 1.6 : 1)
  const c = cinta(eje, w, 9)
  let b = ''
  for (let t = 0.07; t < 0.9; t += 0.1) b += fluida([alLado(eje, t, w(t) * 0.72), alLado(eje, t + 0.028, w(t) * 0.2), alLado(eje, t + 0.004, -w(t) * 0.25), alLado(eje, t + 0.03, -w(t) * 0.72)])
  const m = cinta(eje, t => w(t) * 0.74, 9)
  return `<g id="sa"><path d="${c.a}${c.b}" fill="#b6b872"/><path d="${m.a}${m.b}"/>${raya(b, '#a9cda4', 2.6, 0.3)}<path d="${c.a}" fill="${SOMBRA}" fill-opacity=".3"/></g>`
})()
const EPIFILO = (() => {
  const eje: [P, P, P, P] = [[0, 0], [4, -40], [-8, -80], [-34, -112]]
  const c = cinta(eje, t => (t < 0.12 ? 2 : (8 + 3 * Math.abs(Math.sin(t * 13))) * (t > 0.86 ? 1 - ((t - 0.86) / 0.14) ** 2 : 1)), 14)
  return hojaDef('ep', c.a, c.b, c.eje, 2)
})()
const CORREA = (() => {
  const c = cinta([[0, 0], [16, -34], [44, -46], [84, -22]], t => 2 + 12 * Math.sin(Math.PI * t ** 0.8) ** 0.7, 7)
  return hojaDef('co', c.b, c.a, c.eje, 1.4)
})()
const ORQUIDEA = `<g id="or"><path d="M0-2C-7-9-6-19 0-23C6-19 7-9 0-2zM-2 0C-8 5-14 14-10 19C-4 19 0 9 0 2zM2 0C8 5 14 14 10 19C4 19 0 9 0 2z" fill="#e2b3da"/><path d="M-1-2C-8-15-22-14-23-5C-23 3-10 6-1 1zM1-2C8-15 22-14 23-5C23 3 10 6 1 1z" fill="#f6dcf0"/><path d="M-1-1Q-10-7-18-6M1-1Q10-7 18-6" fill="none" stroke="#c069ae" stroke-width="1" stroke-opacity=".6"/><path d="M0-3C5-3 6 2 4 5C7 8 3 13 0 13C-3 13-7 8-4 5C-6 2-5-3 0-3z" fill="#b02f86"/><circle cy="0" r="2" fill="#ffd37a"/></g>`
const ROSETA = (() => {
  const capa = (n: number, r: number, w: number, giro: number, fill: string) => {
    let d = ''
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI + giro
      const q = (l: number, k: number): string => `${f1(Math.cos(a) * l - Math.sin(a) * k)} ${f1((Math.sin(a) * l + Math.cos(a) * k) * 0.62)}`
      d += `M0 0C${q(r * 0.35, w)} ${q(r * 0.85, w * 1.15)} ${q(r, 0)}C${q(r * 0.85, -w * 1.15)} ${q(r * 0.35, -w)} 0 0z`
    }
    return fill ? traza(d, fill) : `<path d="${d}"/>`
  }
  return `<g id="ro">${traza('M-20 0C-22 10-8 14 0 14C8 14 22 10 20 0z', '#0c2a26')}${capa(9, 26, 7, 0.1, '')}${capa(9, 26, 7, 0.1, '#021a18').replace('/>', ' fill-opacity=".3"/>')}<g transform="translate(0-3)">${capa(8, 20, 6, 0.45, '')}</g><g transform="translate(0-6)">${capa(6, 13, 5, 0, '#a8d8c4').replace('/>', ' fill-opacity=".55"/>')}${capa(5, 7, 3, 0.5, '#e6b9c9').replace('/>', ' fill-opacity=".7"/>')}</g></g>`
})()
const CACTUS = (() => {
  const cuerpo = 'M-21 0C-25-40-25-90-20-112C-16-130-8-138 0-138C8-138 16-130 20-112C25-90 25-40 21 0Q0 7-21 0z'
  const surcos = 'M-14 0C-18-50-17-95-11-126M-5 0C-7-50-7-100-4-136M5 0C7-50 7-100 4-136M14 0C18-50 17-95 11-126'
  let esp = ''
  for (let y = -12; y > -126; y -= 16) for (const x of [-20, -9.5, 0, 9.5, 20]) {
    const k = y < -100 ? 1 - ((-y - 100) / 38) ** 2 * 0.6 : 1
    esp += `M${f1(x * k - 2.5)} ${y - 2}l5 3m-4.5.5l4-4`
  }
  return `<g id="ca"><path d="${cuerpo}"/>${raya(surcos, SOMBRA, 3, 0.45)}<path d="M-21 0C-25-40-25-90-20-112C-16-130-8-138 0-138C-6-120-8-60-6 3Q-15 2-21 0z" fill="${SOMBRA}" fill-opacity=".32"/>${raya(esp, '#f1e6bd', 0.8, 0.7)}</g>`
})()
const BRAZO = `<g id="cb"><path d="M0 9C-22 10-34 0-34-20C-35-36-33-46-25-47C-17-47-15-38-16-24C-16-14-10-9 0-9z"/><path d="M0 9C-22 10-34 0-34-20C-35-36-33-46-28-46C-30-20-24 2 0 3z" fill="${SOMBRA}" fill-opacity=".32"/><path d="M-25-44C-27-20-20-1 0 0" fill="none" stroke="${SOMBRA}" stroke-opacity=".4" stroke-width="2.4"/></g>`

const maceta = (id: string, claro: string, medio: string, oscuro: string) =>
  lin(`${id}g`, 'x1="0" y1="0" x2="1" y2="0"', [[0, oscuro], [0.45, medio], [0.8, claro], [1, medio]]) +
  `<g id="${id}"><ellipse cy="1" rx="46" ry="7" fill="#020a0a" fill-opacity=".55"/><path d="M-41-62L-30-2C-20 4 20 4 30-2L41-62z" fill="url(#${id}g)"/><path d="M-40-58C-20-50 20-50 40-58L38.500-49C20-42-20-42-38.500-49z" fill="#04100f" fill-opacity=".35"/><path d="M-46-79V-60C-26-51 26-51 46-60V-79z" fill="url(#${id}g)"/><ellipse cy="-79" rx="46" ry="8.500" fill="${claro}"/><ellipse cy="-78.500" rx="41.500" ry="6.800" fill="${oscuro}"/><path d="M-41-77C-30-82-16-80-4-82C10-83 28-81 41-77C34-70-34-70-41-77z" fill="#241a18"/><path d="M-24-77h5v1.500h-5zM-6-75h4v1.600h-4zM12-78h5v1.500h-5zM26-76h4v1.500h-4z" fill="#5a4238"/></g>`
const INVERTIDA = '<g id="mi"><path d="M-39-14L-29-66C-20-70 20-70 29-66L39-14z" fill="url(#mtg)"/><ellipse cy="-66" rx="29" ry="4.500" fill="#a8593f"/><path d="M-41-19C-20-11 20-11 41-19V-12C20-4-20-4-41-12z" fill="#04100f" fill-opacity=".45"/><path d="M-45-17C-22-9 22-9 45-17V0C22 8-22 8-45 0z" fill="url(#mtg)"/><path d="M-45-17C-22-9 22-9 45-17V-15C22-7-22-7-45-15z" fill="#c9785a" fill-opacity=".6"/></g>'
const MACETAS = INVERTIDA + maceta('mt', '#a8593f', '#7f3e2e', '#3d1f1c') + maceta('mv', '#4c8f88', '#2b6461', '#123331') + maceta('mg', '#7d8c8c', '#546364', '#28373a')

// Cada foco de cultivo tiñe las hojas que alumbra.
const MAGENTA = '#ff3fae'
type Foco = [number, number, number]
const FOCOS: Foco[] = [[110, 384, 170], [1490, 384, 170], [413, 404, 75], [1187, 404, 75]]
const NIEBLA = '#123a42'
const tono = (x: number, y: number, base: string, prof: number, tope = 0.86) => {
  let k = 0
  for (const [fx, fy, r] of FOCOS) k = Math.max(k, Math.exp(-(((x - fx) ** 2 + (y - fy - r * 0.25) ** 2) / (0.8 * r * r))))
  // Verde y magenta mezclados dan gris: el tinte pasa por azul y violeta.
  const b = tinte(base, NIEBLA, prof)
  const u = suave(0.2, 1.05, k) * tope * (1 - prof * 0.4)
  return u < 0.4 ? tinte(b, '#2a668c', u * 1.75) : u < 0.72 ? tinte(tinte(b, '#2a668c', 0.7), '#69479f', (u - 0.4) / 0.32) : tinte('#69479f', '#c24da6', (u - 0.72) / 0.28)
}
const U = (id: string, x: number, y: number, rot: number, sx: number, sy = Math.abs(sx), color = '') =>
  `<use href="#${id}" transform="translate(${Math.round(x)} ${Math.round(y)})${rot ? `rotate(${Math.round(rot)})` : ''}scale(${o2(sx)}${Math.abs(sx - sy) < 0.055 * sy ? '' : ` ${o2(sy)}`})"${color ? ` fill="${color}"` : ''}/>`

const distinto = (a: string, b: string) => ([1, 3, 5].reduce((t, i) => t + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0) > 40 ? b : '')
const talla = (c: number) => mezcla(0.2, 1, suave(-0.05, 0.85, c))
const brote = (c: number, nace: number, dura = 0.32) => suave(nace, nace + dura, c)

// [altura en el tallo, ángulo del peciolo, largo, tamaño, giro de la hoja, escorzo, nace]
type Hoja = [number, number, number, number, number, number, number]
type Porte = { id: string; alto: number; inclina: number; grosor: number; tallo: string; base: string; prof: number; hojas: Hoja[]; peciolo?: number; nudos?: boolean }
function planta(x: number, y: number, c: number, p: Porte) {
  // Con nudos fijos, el tallo avanza y cada hoja brota en su sitio; así se poda pieza a pieza.
  const punta = mezcla(0.07, 1, c)
  const S = p.nudos ? 1 : mezcla(0.1, 1, c ** 0.95)
  const T = p.nudos ? 1 : talla(c)
  const en = (t: number): P => [x + p.inclina * S * t * t, y - p.alto * S * t]
  const eje = [0, 0.25, 0.5, 0.75, 1].map(t => en(p.nudos ? t * punta : t))
  const propio = tinte(p.base, NIEBLA, p.prof)
  let pec = ''
  let hojas = ''
  for (const [t, ang, l, tam, giro, esc, nace] of p.hojas) {
    const g = p.nudos ? mezcla(0.25, 1, suave(0, 0.26, punta - t)) * suave(0, 0.02, punta - t) : brote(c, nace)
    if (g < 0.03) continue
    const [bx, by] = en(t)
    const a = (ang * Math.PI) / 180
    const L = l * g * T
    const [hx, hy] = [bx + Math.sin(a) * L, by - Math.cos(a) * L]
    if (L > 2 && L < 30) pec += `M${Math.round(bx)} ${Math.round(by)}L${Math.round(hx)} ${Math.round(hy)}`
    else if (L > 2) pec += `M${Math.round(bx)} ${Math.round(by)}Q${Math.round(bx + Math.sin(a) * L * 0.45)} ${Math.round(by - Math.cos(a) * L * 0.75 - L * 0.08)} ${Math.round(hx)} ${Math.round(hy)}`
    hojas += U(p.id, hx, hy, giro, tam * g * T * esc, tam * g * T, distinto(propio, tono(hx, hy, p.base, p.prof)))
  }
  if (p.nudos) for (const s of [-1, 1]) {
    const [hx, hy] = en(punta)
    hojas += U(p.id, hx, hy + 2, s * 24, s * 0.26, 0.34, tono(hx, hy, tinte(p.base, '#8fd07a', 0.3), p.prof))
  }
  const w = p.grosor * mezcla(0.35, 1, c)
  const lado = (s: number) => eje.map(([a, b], i): P => [a + s * w * (1 - i * 0.16) * 0.5, b])
  const tallo = traza(`${fluida(lado(-1))}${fluida(lado(1).reverse(), true)}Q${f1(x)} ${f1(y + w * 0.4)} ${f1(x - w * 0.5)} ${y}z`, tono(x, y - p.alto * S * 0.5, p.tallo, p.prof, 0.35))
  return raya(pec, tono(x, y - p.alto * S * 0.6, p.tallo, p.prof, 0.35), (p.peciolo ?? 4) * mezcla(0.4, 1, T)) + tallo + `<g fill="${propio}">${hojas}</g>`
}
const pot = (id: string, x: number, y: number, k: number) => U(id, x, y, 0, k)

// [giro, tamaño, nace]; giro negativo o reflejo según el signo del tamaño.
const mata = (id: string, x: number, y: number, c: number, base: string, prof: number, hojas: [number, number, number][]) => {
  const T = talla(c)
  const propio = tinte(base, NIEBLA, prof)
  return `<g fill="${propio}">` + hojas.map(([giro, k, nace]) => {
    const g = brote(c, nace)
    if (g < 0.03) return ''
    const s = Math.abs(k) * g * T
    const a = ((giro + Math.sign(k) * 35) * Math.PI) / 180
    return U(id, x + (id === 'sa' ? giro * 0.55 * s : 0), y, giro, Math.sign(k) * s, s, distinto(propio, tono(x + Math.sin(a) * s * 70, y - Math.cos(a) * s * 80, base, prof)))
  }).join('') + '</g>'
}

// Enredadera: guía por puntos que se alarga desde su origen, con hojas alternas.
function guia(pts: P[], c: number, nace: number, id: string, k: number, paso: number, base: string, prof: number, cuelga = true) {
  const g = Math.min(1, Math.max(0, (c - nace) / (1 - nace)))
  if (g <= 0.02) return ''
  const fina: P[] = []
  for (let i = 0; i < pts.length - 1; i++) for (let m = 0; m < 6; m++) {
    const t = m / 6
    const [a, b, q, d] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!]
    fina.push([0, 1].map(j => 0.5 * (2 * b[j]! + (q[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * q[j]! - d[j]!) * t * t + (3 * b[j]! - a[j]! - 3 * q[j]! + d[j]!) * t ** 3)) as P)
  }
  fina.push(pts.at(-1)!)
  let total = 0
  for (let i = 1; i < fina.length; i++) total += Math.hypot(fina[i]![0] - fina[i - 1]![0], fina[i]![1] - fina[i - 1]![1])
  const L = total * g
  const propio = tinte(base, NIEBLA, prof)
  const linea: P[] = [fina[0]!]
  let hojas = ''
  let s = 0
  let prox = paso * 0.4
  let n = 0
  for (let i = 1; i < fina.length && s < L; i++) {
    const [a, b] = [fina[i - 1]!, fina[i]!]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1])
    const u = Math.min(1, (L - s) / d)
    while (prox < s + d * u) {
      const t = (prox - s) / d
      const [x, y] = [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t)]
      const crece = suave(0, 90, L - prox + 12) * (0.78 + 0.22 * Math.sin(n * 2.4)) * (1 - 0.35 * (prox / total))
      const dir = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI
      const giro = cuelga ? 180 + (n % 2 ? 46 : -46) + 14 * Math.sin(n * 1.7) : dir + (n % 2 ? 62 : -62) + 16 * Math.sin(n * 2.1)
      if (crece > 0.08) hojas += U(id, x, y, giro, k * crece * (n % 3 === 1 ? 0.72 : 1), k * crece, distinto(propio, tono(x, y, n % 4 === 2 ? tinte(base, '#9cc98f', 0.3) : base, prof)))
      prox += paso * (0.85 + 0.3 * Math.abs(Math.sin(n * 3.1)))
      n++
    }
    linea.push([mezcla(a[0], b[0], u), mezcla(a[1], b[1], u)])
    s += d
  }
  const [u, v] = [linea.at(-2)!, linea.at(-1)!]
  const giro = (Math.atan2(v[0] - u[0], u[1] - v[1]) * 180) / Math.PI
  const cabo = U(id, v[0], v[1], giro, k * 0.5 * suave(0, 40, L), k * 0.5 * suave(0, 40, L))
  return `<g fill="${propio}">${raya(fluida(linea.filter((_, i) => i % 3 === 0 || i === linea.length - 1)), tinte('#4c6b45', NIEBLA, prof), k * 8)}${hojas}${cabo}</g>`
}

// Especies en su lugar.
const MONSTERA_1: Porte = { id: 'mo', alto: 210, inclina: -14, grosor: 13, tallo: '#3f7a4a', base: '#2f7d55', prof: 0, peciolo: 5, hojas: [
  [0.92, 6, 128, 1.15, 10, 0.86, 0.5], [0.8, -30, 96, 0.96, -36, 0.95, 0.38], [0.85, 42, 112, 1.05, 52, 0.95, 0.42], [0.55, -58, 82, 0.9, -92, 0.9, 0.2], [0.6, 66, 104, 1.05, 96, 0.95, 0.24],
  [0.3, -52, 78, 0.98, -112, 0.88, 0.02], [0.32, 58, 80, 0.98, 124, 0.88, 0.05], [0.95, -14, 64, 0.95, -18, 1, 0.26], [0.12, -20, 46, 0.72, -34, 0.9, -0.26], [0.14, 34, 44, 0.66, 48, 0.9, -0.2],
] }
const FICUS: Porte = { id: 'ov', alto: 372, inclina: 16, grosor: 10, tallo: '#5b4a3a', base: '#2a7050', prof: 0.2, peciolo: 3, nudos: true, hojas: (() => {
  const h: Hoja[] = []
  for (let i = 0; i < 18; i++) {
    const t = 0.03 + (i / 17) * 0.95
    const s = i % 2 ? 1 : -1
    h.push([t, s * (62 - 30 * t + ent(-9, 9)), ent(14, 24), ent(0.7, 0.9), s * (82 - 50 * t + ent(-14, 14)), i % 3 ? 0.95 : 0.66, -0.25 + t * 0.95 - 0.12])
  }
  return h
})() }
const PLANTAS_MED: Porte = { ...FICUS, alto: 215, inclina: -24, base: '#35705a', prof: 0.42, hojas: FICUS.hojas.filter((_, i) => i % 3 !== 1).map(([t, a, l, k, g, e, n]) => [t, -a, l * 0.8, k * 0.66, -g, e, n]) }

const PILEA: Porte = { id: 'po', alto: 34, inclina: 3, grosor: 4, tallo: '#6d7a4a', base: '#4f9c62', prof: 0, peciolo: 2, hojas: [[0.95, -8, 34, 0.34, -10, 0.9, 0.3], [0.9, 28, 30, 0.34, 40, 1, 0.2], [0.8, -40, 30, 0.34, -52, 1, 0.1], [0.5, 62, 26, 0.34, 86, 0.95, -0.05], [0.45, -62, 14, 0.28, -80, 0.95, -0.1], [0.9, 6, 20, 0.3, 14, 1, -0.28], [0.8, -24, 18, 0.28, -30, 1, -0.24]] }
const HELECHO_H: [number, number, number][] = [[-6, 1.45, 0.45], [10, -1.4, 0.4], [-34, 1.3, 0.3], [-30, -1.42, 0.3], [30, 1.4, 0.1], [-8, -1.3, 0.08], [22, 1.2, -0.05], [-48, -1.15, 0.2], [48, 1.15, 0.22], [-22, -1.05, -0.26], [4, 1.05, -0.28], [-50, -0.76, -0.12], [62, 0.85, -0.1]]
const PALMA_H: [number, number, number][] = [[-14, 1.35, 0.42], [12, -1.35, 0.36], [6, 1.5, 0.22], [-4, -1.5, 0.12], [26, 1.25, 0], [-26, -1.25, -0.06], [44, 1, -0.22], [-44, -1, -0.26]]

function banano(x: number, y: number, c: number, k: number, prof: number, hojas: [number, number, string, number][]) {
  const S = mezcla(0.08, 1, c ** 0.95)
  const h = 230 * k * S
  const w = 17 * k * mezcla(0.4, 1, c)
  const tope = y - h
  const T = talla(c)
  const col = tono(x, y - h * 0.5, '#4a8a4a', prof, 0.12)
  const hojasT = hojas.map(([giro, tam, id, nace]) => {
    const g = brote(c, nace, 0.36)
    if (g < 0.03) return ''
    const s = Math.abs(tam) * k * g * T
    const a = ((giro + Math.sign(tam) * 30) * Math.PI) / 180
    return U(id, x + giro * 0.05 * k, tope + 10 * k * S, giro, Math.sign(tam) * s, s, tono(x + Math.sin(a) * s * 150, tope - Math.cos(a) * s * 150, '#3b8752', prof))
  })
  const tallo =
    traza(`M${f1(x - w)} ${y}C${f1(x - w * 0.9)} ${f1(y - h * 0.5)} ${f1(x - w * 0.6)} ${f1(tope + 20 * S)} ${f1(x - w * 0.35)} ${f1(tope - 6 * S)}H${f1(x + w * 0.35)}C${f1(x + w * 0.6)} ${f1(tope + 20 * S)} ${f1(x + w * 0.9)} ${f1(y - h * 0.5)} ${f1(x + w)} ${y}Q${x} ${f1(y + w * 0.45)} ${f1(x - w)} ${y}z`, col) +
    traza(`M${f1(x - w)} ${y}C${f1(x - w * 0.9)} ${f1(y - h * 0.5)} ${f1(x - w * 0.6)} ${f1(tope + 20 * S)} ${f1(x - w * 0.35)} ${f1(tope - 6 * S)}C${f1(x - w * 0.1)} ${f1(y - h * 0.6)} ${f1(x - w * 0.1)} ${f1(y - h * 0.3)} ${f1(x - w * 0.3)} ${f1(y + w * 0.16)}L${f1(x - w)} ${y}z`, '#1b1520', 0.34) +
    raya(`M${f1(x + w * 0.45)} ${y}C${f1(x + w * 0.4)} ${f1(y - h * 0.4)} ${f1(x + w * 0.1)} ${f1(y - h * 0.7)} ${f1(x + w * 0.05)} ${f1(tope + 8)}`, '#c9d79a', 1.4 * k, 0.35)
  const n = Math.ceil(hojasT.length / 2)
  return hojasT.slice(0, n).join('') + tallo + hojasT.slice(n).join('')
}

function orquidea(x: number, y: number, c: number) {
  const T = talla(c)
  const g = suave(0.12, 0.8, c)
  const vara = (dx: number, alto: number, flores: number, nace: number) => {
    const k = suave(nace, 0.85, c)
    if (k < 0.05) return ''
    const e: [P, P, P, P] = [[x, y], [x + dx * 0.05 * k, y - alto * 0.7 * k], [x + dx * 0.3 * k, y - alto * 1.12 * k], [x + dx * k, y - alto * 0.8 * k]]
    let d = ''
    for (let i = 0; i < flores; i++) {
      const t = 0.99 - i * (0.6 / flores)
      const [fx, fy] = cubica(e, t)
      const ab = suave(0.42 + (i === 0 ? 0.3 : (flores - i) * -0.02 + 0.14), 0.95, c)
      if (ab > 0.06) d += U('or', fx, fy + 9 * ab, dx * 0.12 + (i % 2 ? 12 : -8), 0.8 * mezcla(0.35, 1, ab))
      else d += `<circle cx="${Math.round(fx)}" cy="${Math.round(fy + 3)}" r="${f1(3.4 * k)}" fill="#8fae7a"/>`
    }
    return raya(fluida([0, 0.25, 0.5, 0.75, 1].map(t => cubica(e, t))), '#6f8f56', 3) + d
  }
  return vara(-92, 200 * g + 6, 6, 0.1) + mata('co', x, y, c, '#3f8a5c', 0, [[-26, 0.95, 0.1], [22, -0.95, 0.05], [8, 1.05, -0.25], [-6, -1.05, -0.28]]) + ''
}

// Objetos fijos.
const TX = 206
const [TY0, TY1, TW] = [446, 676, 130]
const DEFS_TANQUE = `<clipPath id="cuba"><path d="M${TX + 11} ${TY0}H${TX + TW - 11}V${TY1}H${TX + 11}z"/></clipPath>` + lin('agua', `${USO} x1="0" y1="0" x2="0" y2="230"`, [[0, '#46bccb'], [0.45, '#2391a4'], [1, '#12566d']]) + lin('brilloT', `${USO} x1="0" y1="${TY0}" x2="0" y2="${TY1 - 30}"`, [[0, '#e6fbfb', 0.16], [1, '#e6fbfb', 0]]) + lin('hierroT', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#17393b'], [0.6, '#3c6f6d'], [0.85, '#5f9a93'], [1, '#2a5654']]) + lin('vidrioT', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#d8f4f6', 0.16], [0.16, '#d8f4f6', 0.03], [0.8, '#d8f4f6', 0.02], [1, '#d8f4f6', 0.12]])
const TANQUE = (() => {
  const [x0, x1] = [TX + 11, TX + TW - 11]
  const fondoDe = (x: number, y: number): P => [800 + (x - 800) * 0.915, 440 + (y - 440) * 0.915]
  const marcas = [1, 2, 3, 4, 5].map(i => {
    const y = f1(mezcla(TY1, TY0 + 6, i / 5))
    return `<path d="M${x1 - 20} ${y}h18v2.400h-18z"/><path d="M${x1 - 10} ${f1(y + 23)}h8v1.400h-8z" fill-opacity=".55"/><text x="${x1 - 25}" y="${y + 5}">${i}</text>`
  }).join('')
  const pie = (x: number) => `M${x - 9} 684h18l-3 6 5 9h-22l5-9z`
  return [
    `<ellipse cx="${TX + TW / 2}" cy="698" rx="82" ry="8" fill="#020a0a" fill-opacity=".55"/>` + traza(pie(TX + 12) + pie(TX + TW - 12), '#2a5654') +
    `<path d="M${x0} ${TY0}H${x1}V${TY1}H${x0}z" fill="#06191d"/>` + traza(`M${f1(fondoDe(x0, TY0)[0])} ${TY0}V${f1(fondoDe(x0, TY1)[1])}L${x0} ${TY1}V${TY0}z`, '#0f2f33') + traza(`M${x0} ${TY1}L${f1(fondoDe(x0, TY1)[0])} ${f1(fondoDe(x0, TY1)[1])}H${x1}V${TY1}z`, '#123438'),
    `<g fill="#f2f0d8" font-family="Georgia,serif" font-size="13" text-anchor="end">${marcas}</g>` +
    `<path d="M${x0} ${TY0}H${x1}V${TY1}H${x0}z" fill="url(#vidrioT)"/><path d="M${x0 + 8} ${TY0}h17q-4 74-17 138zM${x0 + 33} ${TY0}h9q-6 130-33 208v-52q18-68 24-156z" fill="url(#brilloT)"/>` +
    `<path d="M${TX} ${TY0 - 4}h11V${TY1 + 4}h-11zM${x1} ${TY0 - 4}h11V${TY1 + 4}h-11z" fill="url(#hierroT)"/>` +
    `<rect x="${TX - 6}" y="${TY1}" width="${TW + 12}" height="11" rx="2" fill="url(#hierroT)"/><rect x="${TX - 3}" y="${TY1 - 4}" width="${TW + 6}" height="5" fill="#1d4545"/>` +
    `<rect x="${TX - 3}" y="${TY0 - 6}" width="${TW + 6}" height="6" fill="#1d4545"/><rect x="${TX - 8}" y="${TY0 - 17}" width="${TW + 16}" height="12" rx="2.500" fill="url(#hierroT)"/><path d="M${TX - 6} ${TY0 - 17}h${TW + 12}v1.800h-${TW + 12}z" fill="#b5ded6" fill-opacity=".6"/>` +
    // Llave de bronce.
    `<path d="M${x1 + 2} 650h20v-3h6v3h4c6 0 9 4 9 9v7h-10v-5h-29z" fill="#a27c36"/><path d="M${x1 + 2} 650h20v-3h6v3h4c3 0 5 1 6 2h-36z" fill="#e3c27a"/><path d="M${x1 + 23} 647v-6h-7v-4h18v4h-7v6z" fill="#c9a45c"/>`,
  ]
})()
const AGUA = `<path d="M${TX + 11} 0H${TX + TW - 11}V260H${TX + 11}z" fill="url(#agua)" fill-opacity=".9"/><path d="M${TX + 23} 10c8 50-2 96 6 170h16c-8-62 4-106-4-170z" fill="#bdf6f2" fill-opacity=".13"/>`
const LAMINA = `<path d="M${TX + 11} 0L${f1(800 + (TX + 11 - 800) * 0.915)}-8.500H${TX + TW - 11}V0z" fill="#8fe6e6" fill-opacity=".78"/><path d="M${TX + 11} 0H${TX + TW - 11}v.7H${TX + 11}z" fill="#e2fffb" fill-opacity=".85"/>`
const GRIFO: P = [TX + 155, 667]
const TUBO = `<path d="M238 -10V404C238 414 246 418 252 418V430H243V423C234 420 229 412 229 404V-10z" fill="#5a3a2c"/><path d="M235-10H238V404C238 414 246 418 252 418V421C243 421 235 414 235 404z" fill="#b87a55" fill-opacity=".75"/><path d="M226 172h15v8h-15zM226 330h15v8h-15z" fill="#7a5038"/>`

const FAROL: P = [288, 336]
const FAROL_SVG = `<path d="M286.800-10h2.400V298h-2.400z" fill="#0b1c1e"/><g transform="translate(${FAROL.join(' ')})"><path d="M-3-40a3 5 0 1 1 6 0a3 5 0 1 1-6 0z" fill="none" stroke="#4e7f7a" stroke-width="2.400"/><path d="M0-36L20-20H-20z" fill="#2f5e5b"/><path d="M0-36L20-20H4z" fill="#5a9089"/><path d="M-22-20h44v4h-44z" fill="#3b6d69"/><path d="M-15-16h30l3 40h-36z" fill="#0d2a30"/><path d="M-15-16h9l-3 40h-9z" fill="#cfeff0" fill-opacity=".14"/><path d="M-3 24V6h6v18z" fill="#cfc7a8"/><path d="M-.6 6V1h1.200v5z" fill="#1a1a1a"/><path d="M-16.500-16h3l-3 40h-3zM13.500-16h3l3 40h-3z" fill="#4e7f7a"/><path d="M-22 24h44l-4 7h-36z" fill="#3b6d69"/><path d="M-22 24h44v2h-44z" fill="#8fbdb4" fill-opacity=".6"/></g>`

const lampara = (x: number, y: number, w: number, k: number) => {
  const h = 20 * k
  return `<path d="M${f1(x - w * 0.62)} ${f1(y - h - 400)}v400h${f1(1.6 * k)}v-400zM${f1(x + w * 0.62)} ${f1(y - h - 400)}v400h${f1(1.6 * k)}v-400z" fill="#0b1c1e"/><path d="M${f1(x - w * 0.8)} ${f1(y - h)}H${f1(x + w * 0.8)}L${f1(x + w)} ${f1(y)}H${f1(x - w)}z" fill="${k < 1 ? '#0a1f22' : '#1c3d40'}"/><path d="M${f1(x - w * 0.8)} ${f1(y - h)}H${f1(x + w * 0.8)}L${f1(x + w * 0.83)} ${f1(y - h + 3 * k)}H${f1(x - w * 0.83)}z" fill="#6fa09c"/><rect x="${f1(x - w * 0.92)}" y="${f1(y)}" width="${f1(w * 1.84)}" height="${f1(7 * k)}" rx="${f1(3.5 * k)}" fill="#ff8fd2"/><rect x="${f1(x - w * 0.88)}" y="${f1(y + 1.6 * k)}" width="${f1(w * 1.76)}" height="${f1(3 * k)}" rx="${f1(1.5 * k)}" fill="#fff0fa"/>`
}
const HALOS = FOCOS.map(([x, y, r], i) => `<ellipse cx="${x}" cy="${y}" rx="${r * (i < 2 ? 2.4 : 2.1)}" ry="${r * (i < 2 ? 1.8 : 1.6)}" fill="url(#cultivo)"/>`).join('')

const FLOR: P = [1217, 693]
const FLOR_PIEZAS = (() => {
  const [x, y] = FLOR
  const t = (a: number, b: number, giro: number, sx: number, sy: number, base: string) => U('ep', x + a, y + b, giro, sx, sy, base)
  return [
    pot('mv', x, y, 0.62) + t(-4, -48, 0, 0.8, 0.9, '#2a6b53') +
    // Botón cerrado de reina de la noche.
    raya(`M${x + 2} ${y - 48}C${x + 6} ${y - 96} ${x + 16} ${y - 142} ${x + 36} ${y - 142}C${x + 48} ${y - 142} ${x + 50} ${y - 128} ${x + 47} ${y - 116}`, '#8f6a62', 4.2),
    `<g transform="translate(${x + 47} ${y - 119})rotate(8)scale(1.25)"><path d="M-4 0C-11 12-10 28 0 47C10 28 11 12 4 0z" fill="#e9d9e6"/><path d="M-4 0C-11 12-10 28 0 47C-4 28-3 12 0 0z" fill="#b78fae"/><path d="M4 0C9 10 10 20 7 31C4 22 3 10 1 0z" fill="#fffaf6"/><path d="M-5-1C-13 8-14 18-13 27C-8 18-6 9-2 1zM5-1C13 8 14 18 13 25C8 17 6 8 2 1z" fill="#a8667c"/></g>`,
    t(4, -48, 30, -0.8, 0.7, '#347a5c') + t(6, -48, -4, -0.7, 0.55, '#3f8a66') + t(-8, -48, -44, 0.62, 0.6, '#347a5c'),
  ]
})()

const SX = 1373
const SENSOR = `<g transform="translate(${SX} 0)"><path d="M-2.500 590h5v82l-2.500 9-2.500-9z" fill="#7d9a98"/><path d="M.8 590h1.700v82l-1.700 5z" fill="#c7dedb"/><rect x="-15" y="556" width="30" height="42" rx="6" fill="#15302f"/><rect x="-13" y="558" width="26" height="38" rx="4.500" fill="#d9e4dc"/><path d="M-13 562.500a4.500 4.500 0 0 1 4.500-4.500H8.500a4.500 4.500 0 0 1 4.500 4.500V577H-13z" fill="#23413f"/><circle cy="567.500" r="6" fill="#0c1f1f"/><circle cy="567.500" r="4.200" fill="#52706b"/><circle cx="-1.300" cy="566" r="1.300" fill="#cfe6df" fill-opacity=".8"/><path d="M0 581C3.500 585.500 4.500 587.500 4.500 589.500A4.500 4.500 0 0 1-4.500 589.500C-4.500 587.500-3.500 585.500 0 581z" fill="#2f8fa0"/></g>`
const BANDEJA = `<ellipse cx="1392" cy="695" rx="56" ry="7" fill="#020a0a" fill-opacity=".5"/><path d="M1340 664C1344 684 1356 695 1368 696H1416C1428 695 1440 684 1444 664z" fill="url(#mtg)"/><ellipse cx="1392" cy="664" rx="53" ry="8.500" fill="#b56447"/><ellipse cx="1392" cy="664.500" rx="48" ry="6.600" fill="#241a18"/>`
const suculentas = (c: number) => {
  const T = mezcla(0.34, 1, suave(0, 0.8, c))
  return [[1358, 662, 0.62, '#5c9c8c'], [1424, 661, 0.66, '#6b8fa0'], [1404, 667, 0.78, '#4f9080'], [1368, 669, 0.6, '#7a9ab0']].map(([x, y, k, col]) => U('ro', x as number, (y as number) - 4 * T, 0, (k as number) * T, (k as number) * T, tono(x as number, y as number, col as string, 0))).join('')
}

const REGADERA = `<g id="rg"><path d="M-15 0C-17-1-17-3-16.500-5L-14.500-25H12.500L15-5C15.500-2 15 0 13 0z" fill="#3f8f97"/><path d="M4-25h8.500L15-5C15.500-2 15 0 13 0H6C8-8 7-18 4-25z" fill="#78c4c4"/><path d="M-15.500-9L-36-30L-33-33L-14.800-20z" fill="#357c85"/><path d="M-41-29L-32-37L-29.500-34L-37-25.500z" fill="#c9a45c"/><path d="M-41-29L-37-25.500L-38.200-24.500L-42.500-28z" fill="#e8cf92"/><path d="M-10-25C-9-39 9-39 12-26" fill="none" stroke="#357c85" stroke-width="3.400"/><path d="M13-20C25-22 25-5 14.500-6" fill="none" stroke="#357c85" stroke-width="3.400"/><path d="M-15-25h28v2.400h-28z" fill="#a4dcd8"/></g>`

const BAJO_MESA = (() => {
  const pila = (x: number, y: number, k: number, n: number) => `<ellipse cx="${x}" cy="${y + 1}" rx="${f1(50 * k)}" ry="${f1(7 * k)}" fill="#020a0a"/>${Array.from({ length: n }, (_, i) => U('mi', x, y - i * 21 * k, 0, k)).join('')}`
  return `<g opacity=".5">${pila(1262, 834, 0.62, 3)}${pot('mt', 1330, 834, 0.7)}${pot('mg', 1510, 834, 0.8)}${pila(330, 834, 0.66, 2)}${pot('mg', 258, 834, 0.72)}</g>`
})()

const DEFS_FIJOS = apretar(
  lin('cielo', `${USO} x1="0" y1="0" x2="0" y2="560"`, [[0, '#071526'], [0.45, '#0d2a40'], [0.8, '#1a4a58'], [1, '#205560']]) +
    radial('halo', [[0, '#d9f0ff', 0.55], [0.12, '#a9d5ea', 0.3], [0.4, '#7fb6cf', 0.1], [1, '#7fb6cf', 0]]) + defsLuna('#e6f0f4', '#c8d9e2') +
    lin('bruma', `${USO} x1="0" y1="400" x2="0" y2="540"`, [[0, '#2a6a74', 0], [1, '#2a6a74', 0.75]]) + lin('cerca', `${USO} x1="0" y1="496" x2="0" y2="552"`, [[0, '#12404a'], [1, '#0a262c']]) + DEFS_JARDIN +
    lin('prado', `${USO} x1="0" y1="508" x2="0" y2="650"`, [[0, '#266069'], [0.3, '#1a4a52'], [1, '#0e2f31']]) +
    lin('senda', `${USO} x1="0" y1="534" x2="0" y2="650"`, [[0, '#6fb0ac', 0], [0.35, '#6fb0ac', 0.2], [1, '#5e9a98', 0.24]]) +
    '<filter id="rv" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="8"/></filter>' + lin('reflejo', `${USO} x1="0" y1="60" x2="0" y2="600"`, [[0, '#cfeff5', 0.03], [0.4, '#cfeff5', 0.17], [0.75, '#cfeff5', 0.07], [1, '#cfeff5', 0]]) +
    lin('reflejoF', `${USO} x1="0" y1="280" x2="0" y2="570"`, [[0, '#cfeff5', 0], [0.4, '#cfeff5', 0.16], [0.7, '#cfeff5', 0.1], [1, '#cfeff5', 0]]) +
    lin('filo', `${USO} x1="300" y1="0" x2="1400" y2="0"`, [[0, FILO, 0.35], [0.4, FILO, 0.12], [0.7, FILO, 0.4], [1, FILO, 0.75]]) +
    lin('vaho', VERT, [[0, '#bfe6e6', 0], [1, '#bfe6e6', 0.13]]) + lin('vahoF', VERT, [[0, '#bfe6e6', 0], [1, '#bfe6e6', 0.16]]) +
    lin('hojaV', 'x1="1" y1="0" x2="0" y2="1"', [[0, '#bfe9ee', 0.2], [0.5, '#7fc0cc', 0.07], [1, '#bfe9ee', 0.13]]) +
    lin('mojado', `${USO} x1="0" y1="640" x2="0" y2="1000"`, [[0, '#7fc6c8', 0.16], [0.25, '#4d9094', 0.05], [0.6, '#030b0d', 0.25], [1, '#030b0d', 0.75]]) +
    lin('bajo', `${USO} x1="0" y1="560" x2="0" y2="915"`, [[0, '#0b2022'], [1, '#061112']]) +
    lin('hondo', `${USO} x1="0" y1="847" x2="0" y2="915"`, [[0, '#050e0f'], [1, '#050e0f', 0.45]]) +
    lin('mesaD', `${USO} x1="1100" y1="560" x2="1480" y2="702"`, [[0, '#0e2f33', 0.7], [0.5, '#0e2f33', 0.2], [1, '#d0589f', 0.16]]) +
    lin('canto', VERT, [[0, '#3d706b'], [0.5, '#24504d'], [1, '#122d2d']]) +
    radial('cultivo', [[0, MAGENTA, 0.55], [0.16, '#f03aa8', 0.27], [0.45, '#c22f95', 0.09], [0.75, '#8a2a80', 0.02], [1, '#8a2a80', 0]]) +
    lin('pie', `${USO} x1="0" y1="740" x2="0" y2="1000"`, [[0, '#030b0d', 0], [1, '#030b0d', 0.85]]) + lin('cumbre', `${USO} x1="0" y1="0" x2="0" y2="230"`, [[0, '#040d16', 0.7], [1, '#040d16', 0]]) +
    lin('greda', '', [[0, '#2c1613'], [0.3, '#5e2d23'], [0.72, '#7a3e2d'], [1, '#40201a']]) +
    DEFS_TANQUE + MACETAS + MONSTERA + apretar(BANANO, 0) + FRONDAS + OVAL + POTUS + HIEDRA + SANSE + EPIFILO + CORREA + ORQUIDEA + ROSETA + CACTUS + BRAZO + REGADERA,
)

const FONDO_A = apretar(
  `<rect x="-20" y="-20" width="1640" height="1040" fill="url(#cielo)"/>${traza(ESTRELLAS, '#cfe6f2', 0.55)}<circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="210" fill="url(#halo)"/><g transform="translate(${LUNA.join(' ')})">${discoLunar(29, '#5b7689')}</g>` +
    `${JARDIN}` +
    apretar(PANOS + REFLEJOS, 0) + VAHO + ESTRUCTURA,
)
const FONDO_B = apretar(apretar(ZOCALOS + SUELO, 0) + `<g id="ms" stroke-linecap="round">${MESA_DER}</g><use href="#ms" ${ESPEJO}/>` + BAJO_MESA)
const [HUECO, VARILLA, BATIENTE, CORDEL] = [VENTANA.hueco, VENTANA.varilla, VENTANA.batiente, VENTANA.cordel].map(h => apretar(h)) as [string, string, string, string]
const MACETERO = pot('mt', 391, 696, 0.5)
const POTES = { palma: pot('mg', 1112, 594, 0.44), gomeroL: pot('mt', 488, 594, 0.44), helechoD: pot('mt', 1300, 612, 0.52), gomeroD: pot('mv', 1180, 612, 0.5), sable: pot('mt', 1346, 620, 0.54), gomero: pot('mg', 428, 632, 0.66), bananoI: pot('mg', 74, 662, 1.02), helecho: pot('mt', 140, 684, 0.86), cactus: pot('mt', 40, 696, 0.74), bananoD: pot('mg', 1566, 660, 1.02), monstera: pot('mt', 1482, 686, 0.98), orquidea: pot('mv', 1572, 698, 0.7) }
const POTES_LEJOS = POTES.palma + POTES.gomeroL + POTES.helechoD + POTES.gomeroD + POTES.sable + POTES.gomero
const LAMPARAS_LEJOS = apretar(lampara(413, 402, 40, 0.5) + lampara(1187, 402, 40, 0.5))
const LAMPARAS = apretar(lampara(110, 376, 72, 1) + lampara(1490, 376, 72, 1))
const [FLOR_ATRAS, BOTON, FLOR_DELANTE] = FLOR_PIEZAS.map(h => apretar(h)) as [string, string, string]
const BANDEJA_FIJA = apretar(BANDEJA)
const SENSOR_SVG = apretar(SENSOR)
const FIJO_IZQ = apretar(TUBO)
const FAROL_FIJO = apretar(FAROL_SVG)
const [TANQUE_ATRAS, TANQUE_DELANTE] = TANQUE.map(h => apretar(h)) as [string, string]
const CESTA = apretar(
  `<path d="M176.800-10h2.400V197h-2.400z" fill="#0b1c1e"/><path d="M178 196L146 246M178 196L210 246" stroke="#54736a" stroke-width="2" fill="none"/><path d="M142 244H214C212 270 198 282 178 282C158 282 144 270 142 244z" fill="#6b4a34"/><path d="M182 244H214C212 270 198 282 178 282C190 272 190 258 182 244z" fill="#9a6d49"/><path d="M144 256Q178 264 212 256M150 268Q178 276 206 268" fill="none" stroke="#3a261c" stroke-width="2"/><path d="M139 241h78v6h-78z" fill="#b08055"/>`,
)

const ESQUINA = esquina('ind', 144)
const GOTA = (x: number) => `M${x} 86C${x + 5.5} 93 ${x + 7.5} 96.500 ${x + 7.5} 100A7.500 7.500 0 0 1 ${x - 7.5} 100C${x - 7.5} 96.500 ${x - 5.5} 93 ${x} 86z`
const HOJITAS = Array.from({ length: 12 }, (_, i) => `M${f1(20 + i * 11.4)} 53q${i % 2 ? '2 9 10 9q0-8-10-9' : '2-9 10-9q0 8-10 9'}z`).join('')
const JARDINERA = apretar(
  `<path d="M0 16H192L182 230H10z" fill="#020a0a" fill-opacity=".5" transform="translate(6 6)"/><path d="M4 20H188L180 230H12z" fill="url(#greda)"/><path d="M4 20H188L187 32Q96 40 5 32z" fill="#0b0302" fill-opacity=".45"/>` +
    '<path d="M13 36H179L175 137H17z" fill="#120605" fill-opacity=".34"/><path d="M17 137H175L175.500 135.600H16.500zM12 142H180L179.900 144H12.100z" fill="#d98a68" fill-opacity=".3"/><path d="M12 144H179.900L179.700 149H12.200z" fill="#0b0302" fill-opacity=".3"/>' +
    '<path d="M-4 2L8-7H184L196 2z" fill="#4a231b"/><path d="M4 2L12-5H180L188 2z" fill="#1c100d"/>' +
    [[20, 1, 0.72, '#4f9080'], [166, 1, 0.78, '#6b8fa0'], [68, 0, 0.84, '#6b8fa0'], [118, 0, 0.92, '#4f9080']].map(([x, y, k, c]) => U('ro', x as number, (y as number) - 6, 0, k as number, k as number, tinte(c as string, '#12303a', 0.3))).join('') +
    '<path d="M-5 1H197V21Q96 27-5 21z" fill="url(#greda)"/><path d="M-5 1H197V3H-5z" fill="#d98a68" fill-opacity=".55"/>' +
    [[22, 0, 172, 0.36], [31, 13, 200, 0.28], [160, 1, 188, 0.36], [168, 15, 166, 0.28]].map(([x, y, g, k]) => U('hi', x!, y!, g!, k!, k!, y! > 9 ? '#2f6a4c' : '#3a7d58')).join(''),
)
const DEFS_IND = apretar(`<clipPath id="hojasI"><path d="${HOJITAS}"/></clipPath><clipPath id="gotasI"><path d="${[0, 1, 2, 3, 4].map(i => GOTA(26 + i * 31)).join('')}"/></clipPath>`)

// Plantas: origen en la tierra, altura relativa para crecer y dibujo para un contexto dado.
type Mata = { pie: P; alto?: (v: number) => number; pinta: (v: number) => string; dura?: boolean }
const tamano = (v: number) => mezcla(0.08, 1, v ** 0.95) * 230 + talla(v) * 200
const cactus = (v: number) => mezcla(0.34, 1.05, suave(0, 0.95, v))
const VERDE_CESTA = '#4b9a5c'
const HIEDRA_V = '#3a7d58'
const cuelga = ([x, y]: P, l: number, nace: number) => (v: number) => guia([[x, y], [x + 4, y + l * 0.3], [x - 3, y + l * 0.65], [x + 2, y + l]], v, nace, 'hi', 0.38, 23, HIEDRA_V, 0.15)
const MATAS = {
  palma: { pie: [1112, 562], pinta: v => mata('pa', 1112, 562, v, '#2f7258', 0.45, PALMA_H.map(([g, k, n]) => [g, k * 0.88, n])) },
  gomeroL: { pie: [488, 562], pinta: v => planta(488, 562, v, PLANTAS_MED) },
  helechoD: { pie: [1300, 574], pinta: v => mata('he', 1300, 574, v, '#2f7a56', 0.34, HELECHO_H.filter((_, i) => i % 4 !== 1).map(([g, k, n]) => [g, k * 1.12, n])) },
  gomeroD: { pie: [1180, 575], pinta: v => planta(1180, 575, v, { ...PLANTAS_MED, alto: 168, inclina: 12, prof: 0.36 }) },
  sable: { pie: [1346, 580], pinta: v => mata('sa', 1346, 580, v, '#2b6a52', 0.26, [[-12, 0.95, 0.3], [9, 1.05, 0.15], [-3, 1.15, -0.1], [18, 0.75, -0.25], [-20, 0.7, -0.2], [3, 0.8, -0.3]]) },
  gomero: { pie: [428, 584], pinta: v => planta(428, 584, v, FICUS) },
  bananoI: { pie: [74, 584], alto: tamano, pinta: v => banano(74, 584, v, 1.08, 0.04, [[-30, -1.05, 'ba', 0.45], [-4, 1.12, 'bu', 0.36], [22, 1.05, 'ba', 0.5], [-52, -0.95, 'ba', 0.2], [14, -1, 'bu', 0.14], [50, 0.68, 'ba', 0.1], [-14, -0.9, 'ba', -0.2], [2, 0.9, 'bu', -0.3], [13, 1.02, 'bu', 0.42]]) },
  helecho: { pie: [140, 618], pinta: v => mata('he', 140, 618, v, '#3f8f5a', 0, HELECHO_H.map(([g, k, n]) => [g, k * 1.08, n])) },
  cactus: {
    pie: [40, 640], alto: cactus,
    pinta: v => {
      const [k, col] = [cactus(v), tono(40, 580, '#4c8a62', 0)]
      const brazo = (sg: number, h: number, n: number) => {
        const g = suave(n, n + 0.4, v)
        return g > 0.04 ? U('cb', 40 + sg * 17 * k, 640 + 138 * h * k, 0, -sg * 0.8 * k * g, 0.8 * k * g, col) : ''
      }
      return U('ca', 40, 640, 0, k, k, col) + brazo(-1, -0.42, 0.3) + brazo(1, -0.58, 0.45)
    },
  },
  bananoD: { pie: [1566, 582], alto: tamano, pinta: v => banano(1566, 582, v, 1.02, 0.12, [[-14, -0.72, 'ba', 0.52], [8, 1.05, 'bu', 0.4], [30, 1.05, 'ba', 0.3], [-10, -1.1, 'bu', 0.24], [48, 0.8, 'ba', 0.05], [-12, 0.9, 'bu', -0.28], [-40, -0.8, 'bu', 0.46]]) },
  monstera: { pie: [1482, 611], alto: tamano, pinta: v => planta(1482, 611, v, MONSTERA_1) },
  orquidea: { pie: [1572, 644], pinta: v => orquidea(1572, 644, v) },
  potusI: { pie: [160, 243], pinta: v => guia([[160, 243], [142, 250], [134, 290], [138, 330], [130, 366]], v, -0.08, 'po', 0.38, 20, VERDE_CESTA, 0) },
  potusD: { pie: [196, 243], pinta: v => guia([[196, 243], [214, 252], [218, 296], [212, 342], [217, 392]], v, -0.1, 'po', 0.38, 20, VERDE_CESTA, 0) + guia([[178, 243], [180, 262], [174, 300], [178, 340]], v, 0.1, 'po', 0.38, 20, '#3d8656', 0) },
  // La hiedra sube por la costilla cercana y sigue la correa del techo; lo que cuelga nace en ella.
  hiedraD: { pie: [0, 0], pinta: v => guia([pr(3.6, 1.7, 4.6), enTecho(4, 4.6), enTecho(16, 4.6), enTecho(28, 4.6), enTecho(38, 4.6), enTecho(38, 5), enTecho(38, 5.6)], v, 0.2, 'hi', 0.46, 26, HIEDRA_V, 0.2, false) + cuelga(enTecho(27, 4.6), 118, 0.55)(v) + cuelga(enTecho(20, 4.6), 96, 0.68)(v) },
  hiedraI: {
    pie: [0, 0],
    pinta: v =>
      guia([pr(-3.6, 1.7, 4.6), enTecho(4, 4.6, -1), enTecho(16, 4.6, -1), enTecho(28, 4.6, -1), enTecho(38, 4.6, -1), enTecho(38, 5.4, -1), enTecho(38, 6.2, -1), enTecho(38, 7.4, -1)], v, 0.2, 'hi', 0.46, 26, HIEDRA_V, 0.2, false) +
      cuelga(enTecho(38, 5.5, -1), 92, 0.6)(v) + cuelga(enTecho(38, 6.4, -1), 128, 0.66)(v) + cuelga(enTecho(38, 7.2, -1), 86, 0.74)(v),
  },
  pilea: { pie: [391, 658], pinta: v => planta(391, 658, v, PILEA), dura: true },
  suculentas: { pie: [1392, 664], pinta: suculentas, dura: true },
} satisfies Record<string, Mata>
type Nombre = keyof typeof MATAS
const NOMBRES = Object.keys(MATAS) as Nombre[]
const PINTADAS = new Map<string, string>()
const pintar = (n: Nombre, v: number) => {
  const clave = `${n}${v}`
  let h = PINTADAS.get(clave)
  if (h === undefined) {
    if (PINTADAS.size > 400) PINTADAS.clear()
    PINTADAS.set(clave, (h = apretar(MATAS[n].pinta(v))))
  }
  return h
}
// Hojas seguidas que nacen en un mismo punto: el traslado se escribe una vez.
const reunir = (html: string) =>
  html.replace(/<use href="#\w+" transform="translate\((-?\d+ -?\d+)\)[^>]*>(?:<use href="#\w+" transform="translate\(\1\)[^>]*>){2,}/g, (t, p) => `<g transform="translate(${p})">${t.replaceAll(`translate(${p})`, '')}</g>`)
// Las hojas ya crecidas son iguales en las copias de un fundido: se definen una vez y cada copia las cita.
function compartir(copias: string[], defs: string[]) {
  const piezas = (h: string): string[] => h.match(/<[^>]+>/g) ?? []
  const hoja = (t?: string) => t?.startsWith('<use')
  for (let j = 1; j < copias.length; j++) {
    const [a, b] = [piezas(copias[j - 1]!), piezas(copias[j]!)]
    for (let i = 0; i < a.length; i++) {
      const k = hoja(a[i]) ? b.indexOf(a[i]!) : -1
      if (k < 0) continue
      let n = 1
      while (hoja(a[i + n]) && a[i + n] === b[k + n]) n++
      const tramo = a.slice(i, i + n).join('')
      i += n - 1
      if (tramo.length < 90) continue
      const id = `x${defs.length}`
      defs.push(`<g id="${id}">${tramo}</g>`)
      copias = copias.map(h => h.replace(tramo, `<use href="#${id}"/>`))
    }
  }
  return copias
}
const [TOPE_FOLLAJE, TOPE_PODA] = [32_375, 35_800]
const follaje = (v: number) => NOMBRES.reduce((a, n) => a + pintar(n, v).length, 0)

// Guion de una sola pasada: [segundo, declaración].
const D_EV = 2.8
const guion = (clase: string, pasos: [number, string][], dur = D_EV) =>
  `.${clase}{animation:${clase} ${dur}s linear 1 both}@keyframes ${clase}{${pasos.map(([seg, d], i) => `${i === 0 && seg > 0 ? '0%,' : ''}${f1(Math.min(100, (seg / dur) * 100))}%${i === pasos.length - 1 && seg < dur ? ',100%' : ''}{${d}}`).join('')}}`
const ENTRA = 'animation-timing-function:cubic-bezier(.5,0,.9,.6)'
const FRENA = 'animation-timing-function:cubic-bezier(.15,.7,.4,1)'
const VAIVEN = 'animation-timing-function:ease-in-out'

const { r: rnd2, n: ent2 } = azar(90187)
const puntos = (n: number, rx: number, ry: number) => Array.from({ length: n }, () => { const [a, k] = [rnd2() * 6.283, Math.sqrt(rnd2())]; return `M${f1(Math.cos(a) * rx * k)} ${f1(Math.sin(a) * ry * k)}h0` }).join('')
const polvo = (d: string, color: string, w: number, o?: number) => raya(d, color, w, o, ' stroke-linecap="round"')
const POLEN = [polvo(puntos(12, 60, 54), '#ffe58f', 5), polvo(puntos(14, 92, 70), '#fff6d4', 3.4), polvo(puntos(12, 74, 96), '#ffd15e', 4.2)].map(h => apretar(h))
const MOTAS = [0, 1].map(() => apretar([110, 1490].map(x => `<g transform="translate(${x} 440)">${polvo(puntos(6, 92, 56), '#ffb4e0', 2.8, 0.75)}</g>`).join('')))

// Flor nocturna abierta: sépalos rosados, pétalos blancos y corona de estambres.
const corola = (n: number, r: number, w: number, giro: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI + giro
    const l = r * (0.92 + 0.12 * Math.sin(i * 2.7))
    const q = (u: number, k: number) => `${f1(Math.cos(a) * u - Math.sin(a) * k)} ${f1((Math.sin(a) * u + Math.cos(a) * k) * 0.94)}`
    return `M0 0C${q(l * 0.3, w)} ${q(l * 0.8, w)} ${q(l, 0)}C${q(l * 0.8, -w)} ${q(l * 0.3, -w)} 0 0z`
  }).join('')
const BOCA: P = [FLOR[0] + 49, FLOR[1] - 92]
const [SEPALOS, PETALOS] = [traza(corola(12, 52, 4.6, 0.12), '#c987a4'), `${traza(corola(11, 45, 8.5, 0), '#e9dfee')}${traza(corola(9, 34, 8, 0.3), '#ffffff')}${raya(Array.from({ length: 18 }, (_, i) => `M0 0L${f1(Math.cos(i * 0.349) * 15)} ${f1(Math.sin(i * 0.349) * 14)}`).join(''), '#ffe08a', 1.2)}<circle r="5" fill="#f3f0b8"/>`].map(h => apretar(h)) as [string, string]

// Polilla luna: alas verde pálido con cola larga.
const ALA = apretar(`<path d="M1-2C8-20 26-28 38-22C36-12 24-2 8 2z" fill="#bfeccb"/><path d="M2 1C14-1 24 4 24 12C24 20 18 24 17 34C16 42 20 48 16 52C10 46 12 34 9 24C7 16 2 10 1 4z" fill="#a4dcb8"/><path d="M1-2C8-20 26-28 38-22L36-19C26-23 12-17 4-2z" fill="#c987a4"/><path d="M20-14a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM13 10a2.400 2.400 0 1 0 4.800 0a2.400 2.400 0 1 0-4.800 0z" fill="#f3d27a"/>`)
const CUERPO_P = apretar(`<path d="M0-9C4-9 4 0 2.500 9C1.500 15-1.500 15-2.500 9C-4 0-4-9 0-9z" fill="#f4f1e2"/><path d="M-1-8C-4-14-8-15-10-14M1-8C4-14 8-15 10-14" fill="none" stroke="#e3d6a6" stroke-width="1.400"/>`)
// [segundo, x, y, escala, giro]
const VUELO: [number, number, number, number, number][] = [[0.15, 1250, 636, 0.35, -20], [0.45, 1290, 560, 0.85, 18], [0.8, 1246, 480, 1, -16], [1.1, 1296, 408, 0.95, 20], [1.4, 1262, 344, 0.85, -10], [1.7, 1290, 292, 0.7, 12], [2, 1296, 252, 0.5, 4], [2.3, 1306, 214, 0.3, 10]]

// Macetero roto: tiestos y tierra.
const CAIDA: P = [456, 884]
const TIESTOS: [string, number, number, number][] = [['M-14-9L10-12L15 4L-6 9z', -46, -34, -150], ['M-9-12L11-7L6 10L-12 6z', 40, -46, 130], ['M-12-5L4-10L12 2L-3 9z', -20, -62, 220], ['M-8-7L9-8L7 8L-9 5z', 64, -22, 190]]
const TIESTO_LIBRE = apretar(`<g transform="translate(391 696)scale(.5)">${MACETAS.match(/<g id="mt">(.*?)<\/g>/)![1]!.replace(/<ellipse[^>]*\/>/, '')}</g>`)
const TIERRA = apretar(`<path d="M-44 6C-38-2-28-3-20-9C-10-18 8-18 18-9C26-3 38-2 46 6C28 11-26 12-44 6z" fill="#241a18"/><path d="M-20-7C-10-16 8-16 18-8C8-11-8-11-20-7z" fill="#4a352c"/>`)

const TIJERA = apretar(`<path d="M-2 2C-7-10-6-24 1-36C6-24 6-10 3 2z" fill="#a9c9c6"/><path d="M-3 0h6l5 22c1 5-6 7-7 2z" fill="#a8593f"/>`)
// Hojas sueltas de la poda: [símbolo, x e y donde se posa, tamaño, tono, guion]
const SUELTAS: [string, number, number, number, string, number][] = [['ov', 455, 652, 0.5, '#2f7d55', 0], ['po', 178, 692, 0.42, '#4b9a5c', 1], ['mo', 1424, 648, 0.36, '#2f7d55', 1], ['ov', 1166, 655, 0.46, '#35705a', 2], ['po', 346, 694, 0.4, '#3a7d58', 0], ['ov', 1262, 664, 0.42, '#3f8a66', 0], ['ov', 498, 632, 0.42, '#2a7050', 2], ['mo', 1532, 692, 0.38, '#4a9468', 2], ['po', 92, 694, 0.44, '#3b8752', 2], ['ov', 1322, 636, 0.38, '#2f7a56', 1], ['po', 1134, 632, 0.36, '#3a7d58', 0]]
const CAE: [number, number, number, number][] = [[330, 34, 70, 0.4], [350, -30, -80, 0.65], [240, 26, 95, 0.95]]

const SENALES = {
  aprueba: ['#7dffa0', '0%,100%{opacity:0}10%,42%{opacity:1}56%{opacity:.35}68%,86%{opacity:1}'],
  reprueba: ['#ff5648', '0%,22%,44%,100%{opacity:0}6%,18%,28%,40%,52%,84%{opacity:1}'],
} as const

// Riego: Clawd alza la regadera sobre la cabeza y la inclina hacia las suculentas.
const CASA: P = [1318, 695]
const U_CLAWD = 4.4
const D_RIEGO = 3.6
const LLEGA = 0.6
const EN_MESA = 'transform:translate(1279px,696px) scale(.92,.92)'
const EN_ALTO = 'transform:translate(1314px,651px) scale(-.92,.92)'
const inclina = (f: number) => -24 * suave(0.06, 0.24, f) * (1 - suave(0.72, 0.9, f))
const FASES_RIEGO = [0, 0.06, 0.12, 0.18, 0.24, 0.72, 0.78, 0.84, 0.9, 1]
const CHORRO = apretar(raya([[1355, 638], [1361, 634], [1367, 640]].map(([x, y]) => `M${x} ${y! - 24}V${y! + 48}`).join(''), '#c4f4f8', 2, 0.85, ' stroke-dasharray="6 6"'))

// Ayudantes: entran por la puerta del fondo, suben a la mesa y trabajan con lo que traen: rociador, brote o regadera. [X, Y, z] en metros.
type Q = [number, number, number]
const ESCALA_A = 12
const RUTA_A: Q[] = [[0.3, 0, 8.8], [1.3, 0, 7.6], [1.42, 0, 7.1], [1.75, MESA, 6.9], [1.74, MESA, 5.5]]
const PUESTOS: Q[] = [[2.96, MESA, 5], [1.655, MESA, 5], [-1.703, MESA, 4.73]]
const PASO_A = 1.6
const ruta = (i: number): Q[] => [...RUTA_A.map(([X, Y, z]): Q => [i === 2 ? -X : X, Y, z]), PUESTOS[i]!]
const lugarA = ([X, Y, z]: Q, salto = 0) => {
  const [x, y] = pr(X, Y + salto, z)
  return `transform:translate(${f1(x)}px,${f1(y)}px) scale(${o2(ESCALA_A / z)})`
}
const largoA = (i: number) => ruta(i).slice(1).map((b, k) => Math.hypot(b[0] - ruta(i)[k]![0], b[1] - ruta(i)[k]![1], b[2] - ruta(i)[k]![2]))
const BROTE_A = apretar(`<use href="#mt" transform="scale(.085)"/>`)
const HOJAS_A = '<path d="M0-6.500C-3-7-4-9.500-3.500-11C-1-10.500 0-8.500 0-6.500C0-9 1.500-11 4-11C4-8.500 2.500-7 0-6.500z" fill="#69bd74"/>'
const [EN_CABEZA, EN_SUELO] = ['transform:translate(8.5px,.4px)', 'transform:translate(26px,10px)']
// De la cabeza a la mano: [en la cabeza, a mitad de camino] para el rociador y la regadera.
const CARGA: Record<number, [string, string]> = { 0: ['translate(-9px,-9.6px)', 'translate(-3px,-10.4px)'], 2: ['translate(-9px,-3px)', 'translate(-3px,-4.4px)'] }
// Herramienta en la mano derecha y lo que suelta. [duración, herramienta, efecto]
const TAREAS: [number, string, string][] = [
  [1.8, '<g transform="translate(17.400 5)scale(1.45)"><g class="hr"><path d="M-1.200-.6h2.800v3.800h-2.800z" fill="#8fd6de"/><path d="M-1.200 1.200h2.800v2h-2.800z" fill="#3f8f97"/><path d="M-.8-2.200H2.800V-1H1V-.6H-.6V-1z" fill="#e3c27a"/></g></g>', '<g transform="translate(21.200 3.600)scale(1.4)"><g class="hn"><path d="M.4.2h0M1.600-.6h0M1.500 1.200h0M2.700.3h0M.6 2h0M2.400 2.300h0" fill="none" stroke="#8fe6f0" stroke-width="1" stroke-linecap="round"/></g></g>'],
  [1.6, '<g transform="translate(17 5)scale(1.4)"><g class="hp"><path d="M-.6-.5h3.200v1H-.6z" fill="#b08055"/><path d="M2.600-1.200C4.600-1.300 6-.7 6.800 0C6 .7 4.600 1.300 2.600 1.200z" fill="#c7dedb"/></g></g>', '<g transform="translate(25.600 1.200)scale(1.5)"><g class="ht"><path d="M-1.400 0h0M.2-.8h0M1.500.1h0M-.4 1h0" fill="none" stroke="#6b4a3a" stroke-width=".9" stroke-linecap="round"/></g></g>'],
  [2.6, '<g transform="translate(17.200 3)"><g class="hg"><use href="#rg" transform="scale(-.17 .17)"/></g></g>', '<g class="hd"><path d="M25 1.200v1.200M25.700 2.800v1.200M24.900 4.200v1.200M25.600 5.700v1.200" fill="none" stroke="#c4f4f8" stroke-width=".8" stroke-linecap="round"/></g>'],
]
const CSS_TAREAS = [
  '.hr{animation-name:hr}@keyframes hr{0%,30%,62%,100%{transform:none}38%,50%{transform:rotate(-20deg)}}.hn{opacity:0;animation-name:hn;animation-timing-function:ease-out!important}@keyframes hn{0%,38%{opacity:0;transform:scale(.2)}46%{opacity:1}76%,100%{opacity:0;transform:translate(-1.2px,2.8px) scale(1.25)}}',
  '.hp{animation-name:hp}@keyframes hp{0%,100%{transform:rotate(-52deg)}35%,48%{transform:rotate(-13deg)}66%{transform:rotate(-24deg)}}.ht{opacity:0;animation-name:ht}@keyframes ht{0%,44%{opacity:0;transform:translateY(1.500px)}56%{opacity:1;transform:translateY(-2.200px)}78%,100%{opacity:0;transform:translateY(1.500px)}}',
  '.hg{animation-name:hg}@keyframes hg{0%,14%,86%,100%{transform:none}32%,70%{transform:rotate(24deg)}}.hd{opacity:0;animation-name:hd}@keyframes hd{0%,30%,72%,100%{opacity:0;transform:none}36%{opacity:1;transform:none}44%,60%{opacity:.5;transform:translateY(.8px)}52%,68%{opacity:1;transform:none}}',
]
const CSS_CUIDA = '.hx{transform-origin:8.5px 10px;animation-name:hx}@keyframes hx{0%,30%,100%{transform:none}46%,62%{transform:translate(.9px,.2px) rotate(5deg)}}.hj{transform-origin:0 -6.5px;animation-name:hj}@keyframes hj{0%,42%,100%{transform:none}60%{transform:scale(1.14,.92)}78%{transform:scale(.95,1.1)}}'
// Llegada o salida de todos en un solo reloj: cada animación que termina por su cuenta repinta la escena.
const ESCALON = 0.6
const durA = (i: number) => largoA(i).reduce((a, b) => a + b, 0) / PASO_A
const TOTAL_A = f1(Math.max(...PUESTOS.map((_, i) => i * ESCALON + durA(i))) + 0.5)
function ayudar(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  const t = transcurrido(s.ayudantesMs, ahoraMs) / 1000
  const una = (clase: string, pasos: string) => reglas.push(`.${clase}{animation:${clase} ${TOTAL_A}s linear -${t.toFixed(2)}s 1 both}@keyframes ${clase}{${pasos}}`)
  return PUESTOS.map((puesto, i) => {
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const vivo = (entra || sale) && t < TOTAL_A
    if (sale && !vivo) return ''
    const [tramos, dur, camino] = [largoA(i), durA(i), ruta(i)]
    const en = (seg: number) => f1((((sale ? [0.4, 0, 0.6][i]! : i * ESCALON) + seg) / TOTAL_A) * 100)
    const SUAVE = 'animation-timing-function:ease-in-out'
    if (vivo) {
      let d = 0
      const pasos: [number, string][] = []
      camino.forEach((q, k) => {
        const seg = d / PASO_A
        pasos.push([seg, `${k === 0 ? 'opacity:0;' : k === camino.length - 1 ? 'opacity:1;' : ''}${lugarA(q)}`])
        if (k === 0) pasos.push([0.18, `opacity:1;${lugarA([mezcla(q[0], camino[1]![0], (0.18 * PASO_A) / tramos[0]!), 0, mezcla(q[2], camino[1]![2], (0.18 * PASO_A) / tramos[0]!)])}`])
        if (k === 2) pasos.push([seg + (tramos[2]! * 0.6) / PASO_A, `${lugarA([i === 2 ? -1.6 : 1.6, MESA, 7], 0.12)}`])
        d += tramos[k] ?? 0
      })
      const ks = sale ? pasos.map(([seg, x]): [number, string] => [dur - seg, x]).reverse() : pasos
      una(`ka${i}`, ks.map(([seg, x], k) => `${k === 0 && en(seg) > 0 ? '0%,' : ''}${en(seg)}%${k === ks.length - 1 ? ',100%' : ''}{${x}}`).join(''))
      // Al llegar baja lo que trae de la cabeza y empieza su tarea; al irse lo recoge.
      const c = CARGA[i]
      const [alto, medio, abajo] = c ? [`transform:${c[0]}`, `transform:${c[1]}`, sale ? 'transform:translate(-17.800px,0)' : 'transform:none'] : [EN_CABEZA, sale ? 'transform:translate(-3px,-2px)' : 'transform:translate(20px,-2px)', sale ? 'transform:translate(-9px,10px)' : EN_SUELO]
      una(`ps${i}`, sale
        ? `0%,${en(0)}%{${abajo};${SUAVE}}${en(0.22)}%{${c ? 'transform:translate(-15px,' + c[1].split(',')[1] : medio};${SUAVE}}${en(0.45)}%,100%{${alto}}`
        : `0%,${en(dur)}%{${alto};${SUAVE}}${en(dur + 0.22)}%{${medio};${SUAVE}}${en(dur + 0.45)}%,100%{${abajo}}`)
      if (entra) una(`hv${i}`, `0%,${en(dur + 0.3)}%{opacity:0}${en(dur + 0.45)}%,100%{opacity:1}`)
      const pisa = (a: number) => (sale ? `0%,${en(0)}%{opacity:${1 - a}}${f1(en(0) + 0.1)}%,${en(dur)}%{opacity:${a}}100%{opacity:${a}}` : `0%,${en(dur)}%{opacity:${a}}${f1(en(dur) + 0.1)}%,100%{opacity:${1 - a}}`)
      una(`kp${i}`, pisa(1))
      una(`kq${i}`, pisa(0))
    }
    const [D, herramienta, efecto] = TAREAS[i]!
    if (!sale) reglas.push(CSS_CUIDA, CSS_TAREAS[i]!, `.hb${i}{animation-duration:${D}s;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-delay:-${((ahoraMs / 1000 + i * 0.7) % D).toFixed(2)}s}`)
    const conLazo = (html: string) => (sale ? html.replace(/ class="h\w"/g, '') : html.replace(/class="h(\w)"/g, (_, c) => `class="h${c} hb${i}"`))
    const trae = CARGA[i] !== undefined
    const lleva = (html: string, quieto: string) => `<g${vivo ? ` class="ps${i}"` : ''} style="${quieto}">${html}</g>`
    const brote = trae ? '' : lleva(`${BROTE_A}<g${sale ? '' : ` class="hj hb${i}"`}>${HOJAS_A}</g>`, sale ? EN_CABEZA : EN_SUELO)
    const visible = (html: string) => (sale ? '' : `<g${entra && vivo ? ` class="hv${i}"` : ''}>${conLazo(html)}</g>`)
    const enMano = trae ? lleva(conLazo(herramienta), sale ? `transform:${CARGA[i]![0]}` : '') : visible(herramienta)
    // Patas en bucle que se apagan al llegar: con una cuenta de vueltas finita costaban el doble de hilo principal.
    const [pasos1, torso] = sprite({ mira: 1, anda: true }).split(/(?=<g)/) as [string, string]
    const patas = vivo ? `<g class="kp${i}">${pasos1}</g><g class="kq${i}"><use href="#k1"/></g>` : '<use href="#k1"/>'
    const cuerpo = `${patas}<g${sale ? '' : ` class="hx hb${i}"`}>${torso}${enMano}</g>`
    const salta = ev === 'cometa' || ev === 'envio' ? `<g class="kb" style="animation-delay:${retrasoEvento(s, ahoraMs)()}">${cuerpo}</g>` : cuerpo
    const espejo = (i === 2) !== sale ? 'scale(-1 1)' : ''
    return `<g${vivo ? ` class="ka${i}"` : ''} style="${sale ? `opacity:0;${lugarA(camino[0]!)}` : lugarA(puesto)}"><g transform="${espejo}translate(-8.500-10)">${sombra()}${salta}${brote}${visible(efecto)}</g></g>`
  }).join('')
}

export function invernadero(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const ret = `animation-delay:${retraso()}`
  const reglas: string[] = []
  const evento = (clase: string, html: string, extra = '') => `<g class="${clase}" style="${ret}${extra}">${html}</g>`
  const antesC = enCurso(s.contextoMs, ahoraMs) ? s.contextoAntes : s.contexto
  const antesL = enCurso(s.limiteMs, ahoraMs) ? s.limiteAntes : s.limite
  const [c, cA] = [unidad(s.contexto, 3), unidad(antesC, 3)]
  const [l, lA] = [unidad(s.limite, 0), unidad(antesL, 0)]

  // El atributo guarda el valor final y la animación pone el recorrido.
  const sigue = (desdeMs: number, a: number, b: number) => {
    // Los tramos quietos se escriben una sola vez.
    const muestra = muestreada(desdeMs, ahoraMs)
    const regla = (...a: Parameters<typeof muestra>) => muestra(...a).replace(/([\d.]+%)(\{[^{}]*\})(?:[\d.]+%\2)*([\d.]+%)\2/g, '$1,$3$2')
    return (clase: string, valor: (v: number) => string) => {
      const pasos = Array.from({ length: 11 }, (_, i) => valor(mezcla(a, b, i / 10)))
      if (a !== b && new Set(pasos).size > 1) reglas.push(regla(clase, p => valor(mezcla(a, b, p))))
      return `class="${clase}" style="${valor(b)}"`
    }
  }
  const enL = sigue(s.limiteMs, lA, l)
  const enC = sigue(s.contextoMs, cA, c)
  const bucle = (clase: string, D: number, k: number, extra: number, html: string, origen = '') => `<g class="${clase}" style="${fase(D, k, extra, 2)}${origen}">${html}</g>`

  // Crecer: cada planta funde copias fijas que comparten altura. Podar: la copia vieja cae por partes.
  const cambia = c !== cA
  const poda = ev === 'compacta'
  const recorta = poda && cA - c > 0.04 && follaje(c) + follaje(cA) < TOPE_PODA
  // Con mucho follaje no caben dos copias bajo el tope de largo de la app: queda una sola, que crece por escala.
  const directo = cambia && !recorta && (Math.abs(c - cA) <= 0.03 || follaje(c) + follaje(cA) > TOPE_FOLLAJE)
  const nC = directo ? 0 : cambia ? (ev === null && Math.abs(c - cA) > 0.3 && Math.max(c, cA) < 0.7 ? 2 : 1) : 0
  if (nC) reglas.push(fundidoFijo('cp', nC, transcurrido(s.contextoMs, ahoraMs)))
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const compartidas: string[] = []
  const copia = (n: Nombre, v: number, clase: string, html = pintar(n, v)) => {
    const m = MATAS[n] as Mata
    if (!m.alto) return html
    reglas.push(pasoC(clase, `transform:scale(${o3(m.alto(cA) / m.alto(v))})`))
    return `<g class="${clase}" style="transform-origin:${m.pie.join('px ')}px;transform:scale(${o3(m.alto(c) / m.alto(v))})">${html}</g>`
  }
  // Un macizo es un solo grupo animado por copia: cada capa aparte cuesta hilo principal.
  const brota = (...ns: Nombre[]): string => {
    const de = (v: number) => ns.map(n => pintar(n, v)).join('')
    const nueva = de(c)
    if (!cambia || nueva === de(cA)) return reunir(nueva)
    if (recorta && !(MATAS[ns[0]!] as Mata).dura) {
      const partes = { tallos: '', bajas: '', altas: '' }
      for (const n of ns) {
        const vieja = pintar(n, cA)
        const ys = [...vieja.matchAll(/<use[^>]*translate\((-?\d+) (-?\d+)/g)].map(q => +q[2]!).sort((a, b) => a - b)
        const medio = ys[ys.length >> 1] ?? 0
        const junta = ys.at(-1) === ys[0]
        const deMesa = n === 'cactus' || (junta && !n.startsWith('banano'))
        const lote = (alto: boolean) => {
          let k = 0
          return vieja.replace(/<(path|circle)[^>]*\/>/g, '').replace(/<use[^>]*translate\((-?\d+) (-?\d+)[^>]*\/>/g, (u, _x, y) => ((junta ? k++ % 2 === 0 : +y < medio) === alto ? u : ''))
        }
        partes.tallos += vieja.replace(/<use[^>]*\/>/g, '')
        partes.bajas += deMesa ? lote(false) + lote(true) : lote(false)
        partes.altas += deMesa ? '' : lote(true)
      }
      return evento('pn', reunir(nueva)) + evento('pt', partes.tallos) + evento('pb', partes.bajas) + (partes.altas ? evento('pa', partes.altas) : '')
    }
    if (directo) return reunir(ns.map(n => copia(n, c, `${n}0`)).join(''))
    const vs = Array.from({ length: nC + 1 }, (_, j) => mezcla(cA, c, j / nC))
    const htmls = ns.map(n => compartir(vs.map(v => pintar(n, v)), compartidas))
    return `<g class="cp" style="isolation:isolate">${vs.map((v, j) => {
      const dentro = ns.map((n, i) => copia(n, v, `${n}${j}`, htmls[i]![j]))
      return `<g class="cp${j}"${j < nC ? ' opacity="0"' : ''}>${reunir(dentro.join(''))}</g>`
    }).join('')}</g>`
  }
  const mece = (clase: string, D: number, extra: number, [x, y]: P, html: string) => bucle(clase, D, 1.3, extra, html, `;transform-origin:${x}px ${y}px`)

  // Luces de cultivo
  const calma = (espera: boolean, quieto: boolean) => (quieto ? 0.45 : espera ? 0.7 : 1)
  const luzA = calma(s.espera, s.inactivo)
  const luz0 = calma(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (luzA !== luz0) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xq', `opacity:${luz0}`))
  const [w0, w1] = [s.trabajoAntes, s.trabajando ? 1 : 0]
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('xt', `opacity:${o3(w0)}`))
  const alTrabajar = (html: string) => (s.trabajando || hayTrabajo ? `<g class="xt" opacity="${w1}">${html}</g>` : '')
  const halos = `<g class="xq" opacity="${luzA}"><g opacity=".5">${HALOS}</g>${alTrabajar(`${bucle('lu', 3.4, 1, 0, `<g opacity=".72">${HALOS}</g>`)}${MOTAS.map((h, i) => `<g class="mt" style="${fase(6, 1, i * 3)}">${h}</g>`).join('')}`)}</g>`
  const quiebra = ev === 'rayo'
  if (quiebra) reglas.push(guion('pf', [[0.72, 'opacity:1'], [0.76, 'opacity:.1'], [0.86, 'opacity:.9'], [0.92, 'opacity:.05'], [1.2, 'opacity:.12'], [1.26, 'opacity:.8'], [1.32, 'opacity:.25'], [1.7, 'opacity:1']]))
  const parpadea = (html: string) => (quiebra ? evento('pf', html) : html)

  // Estanque
  const enAgua = (v: number) => mezcla(TY0 + 6, TY1, v)
  const vive = (v: number) => `opacity:${o3(suave(0, 0.03, 1 - v))}`
  const llena = l < lA - 0.02
  if (llena) reglas.push(`.lle{opacity:0;animation:lle ${TRANS_MS}ms linear -${Math.round(transcurrido(s.limiteMs, ahoraMs))}ms 1 both}@keyframes lle{0%,100%{opacity:0}8%,80%{opacity:1}}`)
  const agua =
    `<g clip-path="url(#cuba)">${llena ? `<g class="lle"><path d="M246 440C250 470 249 520 250 690H258C258 520 259 470 257 440z" fill="#a9ecf0" fill-opacity=".8"/></g>` : ''}` +
    `<g ${enL('av', vive)}><g ${enL('ag', v => `transform:translateY(${f1(enAgua(v))}px)`)}>${AGUA}${bucle('on', 5, 1.4, 0, `<path d="M236 12c14-4 24 3 38 0s22-3 30 0v2c-10-3-18 0-30 1s-26-3-38 0z" fill="#d9fbfb" fill-opacity=".3"/>`)}</g>` +
    `<g ${enL('as', v => `transform:translateY(${f1(enAgua(v))}px) scaleY(${o3((enAgua(v) - 440) / 100)})`)}>${LAMINA}</g></g></g>`

  // Fin de turno: cae una gota de la llave y la pilea se estira.
  let gota = ''
  if (ev === 'fugaz') {
    reglas.push(
      guion('go', [[0.1, 'opacity:0;transform:scale(.2)'], [0.2, `opacity:1;transform:scale(.4);${VAIVEN}`], [0.75, `opacity:1;transform:none;${ENTRA}`], [1.02, 'opacity:1;transform:translateY(25px)'], [1.04, 'opacity:0;transform:translateY(25px)']]),
      guion('gr', [[1.02, `opacity:0;transform:scale(.15);${FRENA}`], [1.08, 'opacity:.9'], [2, 'opacity:0;transform:scale(1)']]),
      guion('gp', [[1.1, `transform:none;${VAIVEN}`], [1.45, `transform:scale(.97,1.08);${VAIVEN}`], [1.85, `transform:scale(1.01,.985);${VAIVEN}`], [2.2, 'transform:none']]),
    )
    gota = `<g transform="translate(${GRIFO.join(' ')})">${evento('go', '<path d="M0 0C3 4 4 6 4 8A4 4 0 0 1-4 8C-4 6-3 4 0 0z" fill="#9deaf2"/><path d="M-2 8A2 2 0 0 0 0 10" stroke="#fff" fill="none"/>')}<g transform="translate(0 31)">${evento('gr', '<ellipse rx="24" ry="5" fill="none" stroke="#a9ecf0" stroke-width="2"/><ellipse rx="12" ry="2.600" fill="none" stroke="#a9ecf0" stroke-width="1.600"/>')}</g></g>`
  }

  // Error: el macetero de la orilla cae al pasillo, se rompe y vuelve otro a su lugar.
  let macetero = `${MACETERO}${ev === 'fugaz' ? evento('gp', brota('pilea'), ';transform-origin:391px 658px') : brota('pilea')}`
  let destrozo = ''
  if (quiebra) {
    const cae = (x: number, y: number, g: number) => `transform:translate(${x}px,${y}px) rotate(${g}deg)`
    reglas.push(
      guion('mc', [[0.08, `opacity:1;transform:none;${VAIVEN}`], [0.18, `${cae(1, 0, 6)};${VAIVEN}`], [0.27, `${cae(-1, 0, -5)};${VAIVEN}`], [0.42, `${cae(14, -3, 26)};${ENTRA}`], [0.72, `opacity:1;${cae(62, 190, 118)}`], [0.73, `opacity:0;${cae(62, 190, 118)}`], [1.95, 'opacity:0;transform:translateY(-16px)'], [2.15, `opacity:1;transform:translateY(-16px);${ENTRA}`], [2.4, 'opacity:1;transform:none']]),
      guion('mr', [[0.71, 'opacity:0'], [0.72, 'opacity:1'], [2.1, 'opacity:1'], [2.6, 'opacity:0']]),
      guion('mp', [[0.72, `opacity:.85;transform:scale(.2);${FRENA}`], [1.7, 'opacity:0;transform:scale(1.25)']]),
      ...TIESTOS.map(([, x, y, g], i) => guion(`ti${i}`, [[0.72, `transform:none;${FRENA}`], [0.88, `transform:translate(${f1(x * 0.6)}px,${y}px) rotate(${f1(g * 0.5)}deg);${ENTRA}`], [1.1, `transform:translate(${x}px,${[4, 7, -3, 2][i]}px) rotate(${g}deg)`]])),
    )
    reglas.push(guion('mz', [[0.3, 'opacity:.55'], [0.45, 'opacity:0'], [2.2, 'opacity:0'], [2.4, 'opacity:.55']]))
    macetero = `<g class="mz" style="${ret}"><ellipse cx="391" cy="696.500" rx="23" ry="3.500" fill="#020a0a"/></g>${evento('mc', macetero.replace(MACETERO, TIESTO_LIBRE), ';transform-origin:404px 696px')}`
    destrozo = `<g transform="translate(${CAIDA.join(' ')})">${evento('mr', `<ellipse cy="5" rx="74" ry="9" fill="#020a0a" fill-opacity=".5"/>${TIERRA}<g transform="translate(6-12)rotate(74)">${U('po', 0, 0, -20, 0.3, 0.3, '#4f9c62')}${U('po', 0, 0, 38, 0.26, 0.26, '#3f8a54')}</g>${TIESTOS.map(([d], i) => `<g class="ti${i}" style="${ret}"><path d="${d}" fill="${i % 2 ? '#a8593f' : '#7f3e2e'}"/></g>`).join('')}`)}${evento('mp', '<path d="M-70 6C-78-14-50-26-38-20C-32-42 0-44 10-30C24-42 52-34 52-18C72-20 82-4 70 6z" fill="#8a6f60" fill-opacity=".42"/>')}</g>`
  }

  // Commit: la flor nocturna se abre y suelta polen.
  const [abre, manda] = [ev === 'cometa', ev === 'envio']
  let boton = BOTON
  let flor = ''
  let polen = ''
  if (abre) {
    const nace = (clase: string, ini: number, giro: number) => guion(clase, [[ini, `opacity:0;transform:scale(.12) rotate(${giro}deg);${FRENA}`], [ini + 0.12, 'opacity:1'], [ini + 0.75, `opacity:1;transform:none;${VAIVEN}`], [2.05, `opacity:1;transform:scale(1.03);${VAIVEN}`], [2.55, `opacity:0;transform:scale(.2) rotate(${giro}deg)`]])
    reglas.push(guion('bo', [[0.15, 'opacity:1'], [0.42, 'opacity:0'], [2.3, 'opacity:0'], [2.6, 'opacity:1']]), nace('se1', 0.12, -30), nace('pe1', 0.24, 24), guion('hf', [[0.3, 'opacity:0'], [0.9, 'opacity:1'], [1.9, 'opacity:.85'], [2.6, 'opacity:0']]))
    boton = evento('bo', BOTON)
    flor = `<g transform="translate(${BOCA.join(' ')})">${evento('se1', SEPALOS)}${evento('pe1', PETALOS)}</g>`
    POLEN.forEach((_, i) => reglas.push(guion(`pl${i}`, [[0.75, `opacity:0;transform:scale(.1);${FRENA}`], [0.95, 'opacity:1'], [1.75, `opacity:1;transform:translate(${[-14, 26, 6][i]}px,${[-70, -96, -130][i]}px) scale(1)`], [2.7, `opacity:0;transform:translate(${[-30, 54, 20][i]}px,${[-128, -170, -224][i]}px) scale(1.35)`]])))
    polen = `<g transform="translate(${BOCA.join(' ')})">${evento('hf', '<circle r="250" fill="url(#brillo)"/>')}${POLEN.map((h, i) => evento(`pl${i}`, h)).join('')}</g>`
  }

  // Push o PR: se abre la ventana del techo y sale una polilla con polen.
  let ventana = `${HUECO}${VARILLA}${BATIENTE}${CORDEL}`
  if (manda) {
    const pasos = (a: number, b: number, dur: number, ini: number) => Array.from({ length: 6 }, (_, i): [number, string] => [ini + (dur * i) / 5, VENTANA.giro(mezcla(a, b, suave(0, 1, i / 5)))])
    reglas.push(guion('ve', [...pasos(0, 1, 0.6, 0.35), ...pasos(1, 0, 0.45, 2.3)]), guion('vr', [[0.35, 'opacity:1'], [0.42, 'opacity:0'], [2.68, 'opacity:0'], [2.75, 'opacity:1']]))
    reglas.push(guion('vu', [...VUELO.map(([t, x, y, k, g]): [number, string] => [t, `opacity:${t === 0.15 ? 0 : 1};transform:translate(${x}px,${y}px) rotate(${g}deg) scale(${k});${VAIVEN}`]), [2.55, 'opacity:0;transform:translate(1314px,186px) rotate(6deg) scale(.16)']]))
    reglas.push('.al{animation:al .17s ease-in-out 16 alternate}@keyframes al{from{transform:none}to{transform:scaleX(.28)}}')
    VUELO.slice(1, 7).forEach(([t], i) => reglas.push(guion(`es${i}`, [[t, 'opacity:0;transform:none'], [t + 0.1, 'opacity:1'], [t + 0.85, 'opacity:0;transform:translateY(26px)']])))
    ventana = `${HUECO}${evento('vr', VARILLA)}${evento('ve', BATIENTE)}${CORDEL}`
    polen =
      VUELO.slice(1, 7).map(([, x, y, k], i) => `<g transform="translate(${x} ${y})scale(${o2(k * 0.34)})">${evento(`es${i}`, POLEN[i % 3]!)}</g>`).join('') +
      evento('vu', `<circle r="74" fill="url(#brillo)" fill-opacity=".7"/><g class="al" style="${ret}">${ALA}</g><g transform="scale(-1 1)"><g class="al" style="${ret}">${ALA}</g></g>${CUERPO_P}`)
  }

  // Compactación: poda.
  let sueltas = ''
  if (poda) {
    if (recorta)
      reglas.push(
        guion('pa', [[0.4, `opacity:1;transform:none;${ENTRA}`], [1.1, 'opacity:.9;transform:translate(-8px,170px)'], [1.35, 'opacity:0;transform:translate(-12px,250px)']]),
        guion('pb', [[0.85, `opacity:1;transform:none;${ENTRA}`], [1.5, 'opacity:.9;transform:translate(4px,34px)'], [1.75, 'opacity:0;transform:translate(6px,48px)']]),
        guion('pt', [[1, 'opacity:1'], [1.6, 'opacity:0']]),
        guion('pn', [[1.05, 'opacity:0'], [1.9, 'opacity:1']]),
      )
    const vuela = (dy: number, a: number, g: number, ini: number): [number, string][] => [[ini, `opacity:0;transform:none;${VAIVEN}`], [ini + 0.1, 'opacity:1'], [ini + 0.4, `transform:translate(${a}px,${f1(dy * 0.25)}px) rotate(${g}deg);${VAIVEN}`], [ini + 0.8, `transform:translate(${-a * 0.6}px,${f1(dy * 0.6)}px) rotate(${-g * 0.7}deg);${VAIVEN}`], [ini + 1.2, `opacity:1;transform:translate(${a * 0.5}px,${dy}px) rotate(${g * 1.3}deg)`], [2.45, `opacity:1;transform:translate(${a * 0.5}px,${dy}px) rotate(${g * 1.3}deg)`], [2.75, `opacity:0;transform:translate(${a * 0.5}px,${dy}px) rotate(${g * 1.3}deg)`]]
    reglas.push(...CAE.map((q, k) => guion(`ho${k}`, vuela(...q))))
    sueltas = SUELTAS.slice(0, cA < 0.2 ? 6 : 11).map(([id, x, y, k, col, g]) => `<g transform="translate(${x - CAE[g]![1] / 2} ${y - CAE[g]![0]})">${evento(`ho${g}`, U(id, 0, 0, 20, k, k * 0.62, col))}</g>`).join('')
  }

  // Clawd
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const tarea = enTarea(s)
  const celebra = abre || manda
  if (celebra) reglas.push(CSS_FIESTA, guion('kb', [[0.4, `transform:none;${FRENA}`], [0.6, `transform:translateY(-3.6px);${ENTRA}`], [0.8, `transform:none;${FRENA}`], [1, `transform:translateY(-3.6px);${ENTRA}`], [1.2, 'transform:none']]))
  let clawd = `<g style="${EN_MESA}"><use href="#rg"/></g>`
  if (s.clawd) {
    reglas.push(CLAWD_CSS, s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const acuesta = enCurso(s.inactivoMs, ahoraMs, 900)
    if (acuesta) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const torso = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${tarea ? 1 : s.espera ? 0 : -1}"/></g>`
    const respira = s.inactivo || s.espera || tarea ? torso : `<g class="kr" style="transform-origin:8.5px 10px">${torso}</g>`
    const cuerpo = `${s.inactivo && !acuesta ? '' : '<use href="#k1"/>'}${respira}${s.espera ? `<g transform="translate(15 0)">${GLOBO}</g>` : ''}${s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''}`
    const mueve = s.tareaMs > 0 && t < LLEGA
    if (mueve) {
      const pasos: [number, string][] = [[0, EN_MESA], [0.4, 'transform:translate(1276px,662px) scale(.92,.92)'], [0.55, 'transform:translate(1292px,649px) scale(.3,.92)'], [0.7, 'transform:translate(1302px,649px) scale(-.6,.92)'], [1, EN_ALTO]]
      reglas.push(`.rm{animation:rm ${LLEGA}s linear -${t.toFixed(2)}s 1 both}@keyframes rm{${(tarea ? pasos : pasos.map(([f, d]): [number, string] => [1 - f, d]).reverse()).map(([f, d]) => `${f1(f * 100)}%{${d}}`).join('')}}`)
    }
    const giro = (g: number) => `transform:rotate(${f1(g)}deg)`
    if (tarea) {
      const demora = `${(LLEGA - t).toFixed(2)}s`
      reglas.push(
        `.ri{animation:ri ${D_RIEGO}s linear ${demora} infinite}@keyframes ri{${FASES_RIEGO.map(f => `${f1(f * 100)}%{${giro(inclina(f))}}`).join('')}}`,
        `.ch{opacity:0;animation:ch ${D_RIEGO}s linear ${demora} infinite}@keyframes ch{0%,19%,79%,100%{opacity:0}25%,72%{opacity:1}}`,
        '.cg{animation:cg linear infinite}@keyframes cg{to{transform:translateY(12px)}}',
      )
    } else if (s.tareaMs > 0 && t < 0.4) {
      const f = ((s.tareaMs - s.tareaAntes) / 1000 - LLEGA) / D_RIEGO
      reglas.push(pasada(s.tareaMs, ahoraMs, 400)('ri', giro(inclina(f > 0 ? f % 1 : 0))))
    }
    const regadera = `<g${mueve ? ' class="rm"' : ''} style="${tarea ? EN_ALTO : EN_MESA}"><g class="ri" style="transform-origin:-15px 0"><use href="#rg"/></g></g>`
    const salta = (html: string) => (celebra ? evento('kc', html) : html)
    if (celebra) reglas.push(guion('kc', [[0.4, `transform:none;${FRENA}`], [0.61, `transform:translateY(-17px);${ENTRA}`], [0.82, `transform:none;${FRENA}`], [1.03, `transform:translateY(-17px);${ENTRA}`], [1.24, 'transform:none']]))
    let tijeras = ''
    if (poda) {
      const corta = (clase: string, a: number) => guion(clase, [[0.3, giro(a)], [0.42, giro(a * 0.1)], [0.6, giro(a)], [0.85, giro(a)], [0.95, giro(a * 0.1)], [1.13, giro(a)], [1.35, giro(a)], [1.45, giro(a * 0.1)], [1.65, giro(a)]])
      reglas.push(corta('ta', -20), guion('tj', [[0, `opacity:0;transform:translateY(14px);${FRENA}`], [0.22, 'opacity:1;transform:none'], [1.9, 'opacity:1;transform:none'], [2.2, 'opacity:0;transform:translateY(14px)']]))
      tijeras = `<g transform="translate(1276 660)">${evento('tj', `<g transform="rotate(-14)">${evento('ta', TIJERA)}<g transform="scale(-1 1)">${evento('ta', TIJERA)}</g><circle r="2.600" fill="#e3c27a"/></g>`)}</g>`
    }
    const estrellas = manda ? `<g transform="translate(${CASA[0]} ${CASA[1] - 30})">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:${retraso(0.4)}"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>` : ''
    clawd =
      figura(CASA, escala(U_CLAWD, sombra())) +
      (tarea ? '' : regadera) +
      salta(figura(CASA, escala(U_CLAWD, cuerpo)) + (tarea ? regadera : '')) +
      (tarea ? `<g clip-path="url(#chorro)"><g class="ch"><g class="cg" style="${fase(0.3)}">${CHORRO}</g></g></g>` : '') +
      tijeras + estrellas
  }
  const ayuda = s.clawd ? ayudar(s, ahoraMs, ev, reglas) : ''

  const senal = ev === 'aprueba' || ev === 'reprueba' ? SENALES[ev] : null
  if (senal) reglas.push(`.sn{opacity:0;animation:sn 2.6s ease-out 1 both}@keyframes sn{${senal[1]}}`)
  const luzSenal = senal ? `<g transform="translate(${SX} 567.500)">${evento('sn', `<circle r="120" fill="url(#senal)"/><circle r="6" fill="${senal[0]}"/><circle cx="-1.500" cy="-1.600" r="2.200" fill="#fff" fill-opacity=".9"/>`)}</g>` : ''

  const [fx, fy] = FAROL
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${fx} ${fy})`, 330, `<circle r="120" fill="url(#leg)" fill-opacity=".8"/><path d="M-13-16H13L15.500 24H-15.500Z" fill="${AMBAR}" fill-opacity=".9"/><path d="M0 7C-7 2-4-6 0-14C4-6 7 2 0 7Z" fill="#fff3d0"/><path d="M-3 24V7h6v17z" fill="#fff0cc"/>`)
  if (enCurso(s.esperaMs, ahoraMs, 1200) && llamada) reglas.push(pasada(s.esperaMs, ahoraMs, 1200)('lec', `opacity:${s.espera ? 0 : 1}`))
  const enTapa = llamada ? `<g class="lec" opacity="${+s.espera}"><g class="lea" style="animation-delay:-${((ahoraMs / 1000) % 3.2).toFixed(2)}s"><path d="M${TX - 6} ${TY0 - 17}h${TW + 12}v3h-${TW + 12}z" fill="#ffd9a0" fill-opacity=".85"/><path d="M${TX + 3} ${TY0 - 4}h5v150h-5zM${TX + TW - 8} ${TY0 - 4}h5v150h-5z" fill="url(#ambarT)"/></g></g>` : ''
  const farol = mece('fv', 7, 2, [fx, -10], FAROL_FIJO + llamada) + enTapa

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const cifra = (y: number, i: 0 | 1, etiqueta: string, v: number | null, previo: number | null, funde: boolean) =>
    `<text x="16" y="${y}" class="et">${etiqueta}</text><text x="160" y="${y + 1}" class="va${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text x="160" y="${y + 1}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const gotas = [0, 1, 2, 3, 4].map(i => `<rect x="${17 + i * 31}" y="85" width="18" height="24" ${enL(`gi${i}`, v => `transform:translateY(${f1(23 * (1 - Math.min(1, Math.max(0, (1 - v) * 5 - i))))}px)`)}/>`).join('')
  const indicador =
    `<g class="ind">${JARDINERA}<g transform="translate(8 19)">` +
    `${cifra(32, 0, etq.contexto, s.contexto, s.contextoTxt, fundeC)}<path d="M16 52.400h144v1.600H16z" fill="#2a120e"/><g clip-path="url(#hojasI)"><path d="M16 42h146v22H16z" fill="#2f1511"/><path ${enC('bi', v => `transform:translateX(${f1(140 * v - 142)}px)`)} d="M16 42h146v22H16z" fill="#93d081"/></g>` +
    `${cifra(79, 1, etq.limite, s.limite, s.limiteTxt, fundeL)}<g clip-path="url(#gotasI)"><path d="M14 84h150v26H14z" fill="#2f1511"/><g fill="#7ad6e2">${gotas}</g></g></g></g>`

  const defs =
    DEFS_FIJOS + DEFS_IND + (tarea && s.clawd ? '<clipPath id="chorro"><path d="M1348 634H1376V663H1348z"/></clipPath>' : '') +
    (s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (manda ? DEFS_FIESTA : '') : '') +
    (celebra ? radial('brillo', [[0, '#fff3c4', 0.7], [0.2, '#ffe39a', 0.34], [0.55, '#ffd980', 0.1], [1, '#ffd980', 0]]) : '') +
    (llamada ? lin('ambarT', VERT, [[0, AMBAR, 0.75], [1, AMBAR, 0]]) : '') +
    (senal ? radial('senal', [[0, senal[0], 0.75], [0.1, senal[0], 0.42], [0.36, senal[0], 0.13], [1, senal[0], 0]]) : '')

  const cuerpo = `${FONDO_A}${ventana}${FONDO_B}<g stroke-linecap="round">${LAMPARAS_LEJOS}${POTES_LEJOS}${brota('palma', 'gomeroL', 'helechoD', 'gomeroD', 'sable', 'gomero', 'hiedraD', 'hiedraI')}${FIJO_IZQ}
${POTES.bananoI}${mece('m1', 9, 0, [74, 584], brota('bananoI'))}${POTES.helecho}${POTES.cactus}${brota('helecho', 'cactus')}${POTES.bananoD}${POTES.monstera}${POTES.orquidea}${mece('m2', 8, 3, [1520, 600], brota('bananoD', 'monstera', 'orquidea'))}${mece('m3', 6.5, 1, [178, -10], CESTA + brota('potusI', 'potusD'))}${parpadea(halos)}${LAMPARAS}
${TANQUE_ATRAS}${agua}${TANQUE_DELANTE}${gota}${macetero}${ayuda}${FLOR_ATRAS}${boton}${FLOR_DELANTE}${flor}${BANDEJA_FIJA}</g>${brota('suculentas')}${SENSOR_SVG}${luzSenal}${clawd}${sueltas}${polen}${farol}${destrozo}
<rect x="-20" y="-20" width="1640" height="250" fill="url(#cumbre)"/><rect x="-20" y="740" width="1640" height="280" fill="url(#pie)"/>${indicador}`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs><style>
.m1,.m3,.fv{animation:m1 ease-in-out infinite alternate}@keyframes m1{from{transform:rotate(-.8deg)}to{transform:rotate(.8deg)}}.m2{animation:m2 ease-in-out infinite alternate}@keyframes m2{from{transform:rotate(.6deg)}to{transform:rotate(-.6deg)}}
.lu{animation:lu ease-in-out infinite alternate}@keyframes lu{from{opacity:.78}to{opacity:1}}
.mt{opacity:0;animation:mt linear infinite}@keyframes mt{0%{opacity:0;transform:translateY(20px)}25%,65%{opacity:1}100%{opacity:0;transform:translate(10px,-34px)}}
.on{animation:on ease-in-out infinite alternate}@keyframes on{from{transform:translateX(-7px)}to{transform:translateX(7px)}}
.et{font:600 11px 'Trebuchet MS','Segoe UI',sans-serif;letter-spacing:1.3px;fill:#f2d5b4}.va{font:700 20px 'Trebuchet MS','Segoe UI',sans-serif;fill:#fff3dc;text-anchor:end}
${[...new Set(reglas)].join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>${compartidas.length ? `<defs>${reunir(compartidas.join(''))}</defs>` : ''}${cuerpo}</svg>`
}
