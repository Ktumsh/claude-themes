import { AMBAR, apretar, azar, compacto, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, cuadrilla, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, type P, paseo, recorrido, retrasoTarea, sprite, type Tarea, zetas } from './clawd.ts'
import { BARCO, BOCAS, CEREBRO, COLONIAS, ESPONJA, FONDO, FUMAROLA, HUMO, JARCIA, MANTA, MURO, PEZ1, PEZ2, PEZ3, RAPE, REPISA1, REPISA2 } from './abisal-relieve.ts'

const { r: rnd, n: ent } = azar(20261221)
const f1 = (v: number) => +v.toFixed(1)
const lin = (id: string, attrs: string, paradas: [number, string, number?][]) =>
  `<linearGradient id="${id}" ${attrs}>${paradas.map(([o, c, a]) => `<stop${o ? ` offset="${o}"` : ''} stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`
const radial = (id: string, paradas: [number, string, number?][], attrs = '') =>
  `<radialGradient id="${id}" ${attrs}>${paradas.map(([o, c, a]) => `<stop${o ? ` offset="${o}"` : ''} stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</radialGradient>`

// Vertical y en coordenadas de la escena: hereda las unidades de #u.
const vert = (id: string, y1: number, y2: number, paradas: [number, string, number?][]) => lin(id, `href="#u" y1="${y1}" y2="${y2}"`, paradas)

// El mundo se dibuja como queda en pantalla con el contexto al 100 %; `alzada` es lo que falta por bajar.
const FOSA = 2400
const alzada = (c: number) => FOSA * (1 - c) ** 1.4

// ---------- Roca ----------

const NEGRO = '#01070f'
const tono = (d: string | undefined, color: string, op: number) => (d ? `<path d="${d}" fill="${color}" fill-opacity="${op}"/>` : '')
const TESELA = 1250
// Una sola pared repetida cada TESELA px: el otro lado la espeja y cada plano la corre, así nunca se ven dos trozos iguales juntos.
interface Pano { id: string; k: number; dx: number; e: number; izq: number; der: number; hasta: number; luz: number }
const PANOS: Pano[] = [
  { id: 'lejos', k: 80, dx: -4, e: 0.86, izq: -2750, der: -3375, hasta: 1100, luz: 0.5 },
  { id: 'medio', k: 100, dx: -132, e: 1, izq: -2750, der: -3375, hasta: 1000, luz: 1 },
  { id: 'cerca', k: 112, dx: -262, e: 1, izq: -3560, der: -2960, hasta: 1300, luz: 0.5 },
]
// Los relieves de roca vienen en unidades de 2 px.
const DEFS_MURO = `<path id="mm" d="${MURO.m}"/><path id="ml" d="${MURO.l}"/><g id="mo" stroke="none">${tono(MURO.s, NEGRO, 0.36)}${tono(MURO.h, NEGRO, 0.44)}<g fill="currentColor"><use href="#ml" fill-opacity=".22"/><path d="${MURO.b}" fill-opacity=".26"/></g></g>${PANOS.map(p => `<g id="t${p.id[0]}"><use href="#mm"/>${p.luz === 1 ? '<use href="#mo"/>' : `<g opacity="${p.luz}"><use href="#mo"/></g>`}</g>`).join('')}`
const TINTES: [number, string][] = [[-2600, '#74c6de'], [-1500, '#5aa8cc'], [-300, '#4687b8'], [1200, '#3b7ba4']]
const mezclaHex = (a: string, b: string, t: number) => `#${[1, 3, 5].map(i => Math.round(mezcla(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')}`
const tinte = (y: number) => {
  const i = Math.max(1, TINTES.findIndex(q => q[0] > y))
  const [a, b] = [TINTES[i - 1]!, TINTES[i]!]
  return mezclaHex(a[1], b[1], Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))))
}
type Trozo = { lado: 1 | -1; y: number; p: Pano; t: string }
const TROZOS: Trozo[] = PANOS.flatMap(p => ([1, -1] as const).flatMap(lado => {
  const out: Trozo[] = []
  for (let y = lado > 0 ? p.izq : p.der; y < p.hasta; y += TESELA * p.e) out.push({ lado, y, p, t: lado > 0 ? `translate(${p.dx} ${y})scale(${2 * p.e})` : `translate(${1600 - p.dx} ${y})scale(${-2 * p.e} ${2 * p.e})` })
  return out
}))
const trozo = ({ y, p, t }: Trozo) => {
  const id = `${p.id[0]}${Math.round(y / 25 + 200)}`
  return `<linearGradient id="${id}" href="#${p.id}" gradientTransform="scale(1 ${+(0.5 / p.e).toFixed(3)})translate(0 ${-y})"/><use href="#t${p.id[0]}" transform="${t}" fill="url(#${id})" stroke="url(#${id})" color="${tinte(y + 600)}"/>`
}
// Una luz de la escena sobre las caras iluminadas de la pared del medio.
const luzMuro = (id: string, lado: 1 | -1, cx: number, cy: number, r: number, color: string, op: number) =>
  TROZOS.filter(q => q.p.id === 'medio' && q.lado === lado && cy + r > q.y && cy - r < q.y + TESELA)
    .map((q, i) => `<radialGradient id="${id}${i}" gradientUnits="userSpaceOnUse" cx="${Math.round((lado > 0 ? cx - q.p.dx : 1600 - q.p.dx - cx) / 2)}" cy="${Math.round((cy - q.y) / 2)}" r="${r / 2}"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><use href="#ml" transform="${q.t}" fill="url(#${id}${i})"/>`)
    .join('')

// Repisas: el mismo relieve sirve a la primera y a la tercera, que nunca se ven a la vez.
const REPISAS = [REPISA1, REPISA2]
const DEFS_REPISA = REPISAS.map((r, i) => [`<path id="rm${i}" d="${r.m}"/>`, `<path id="rl${i}" d="${r.l}"/><g id="rs${i}" fill="${NEGRO}"><path d="${r.s}" fill-opacity=".4"/><path d="${r.h}" fill-opacity=".48"/></g><path id="rb${i}" d="${r.b}"/>`])
const [RX, SX, SY] = [1218, 1288, 392]
const REP = [{ y: -1476, f: 0, g: 'ra' }, { y: -900, f: 1, g: 'rb' }, { y: -260, f: 0, g: 'rc' }] as const
const repisa = (i: 0 | 1 | 2) => {
  const { y, f, g } = REP[i]
  const c = tinte(y - 300)
  return [`<g transform="translate(${RX} ${y})"><g transform="scale(2)"><use href="#rm${f}" fill="url(#${g})"/>`, `<use href="#rs${f}"/><g fill="${c}"><use href="#rl${f}" fill-opacity=".34"/><use href="#rb${f}" fill-opacity=".5"/></g>`, '</g>'] as const
}

// ---------- Corales y esponjas ----------

// Gorgonia: abanico ramificado en tres grosores, del tronco a las puntas; se escribe al doble y se usa a la mitad.
function gorgonia(alto: number, niveles: number, abre: number, k0: number) {
  const d = ['', '', '']
  const puntas: P[] = []
  const crece = (x: number, y: number, ang: number, l: number, n: number) => {
    const [x2, y2] = [x + Math.cos(ang) * l, y + Math.sin(ang) * l]
    d[n > niveles - 2 ? 0 : n > 1 ? 1 : 2] += `M${Math.round(x)} ${Math.round(y)}L${Math.round(x2)} ${Math.round(y2)}`
    if (n === 0) return void puntas.push([Math.round(x2), Math.round(y2)])
    const k = n === niveles ? k0 : 2
    for (let i = 0; i < k; i++) crece(x2, y2, ang + (i - (k - 1) / 2) * abre * (0.75 + rnd() * 0.6) + (rnd() - 0.5) * 0.22 - (ang + Math.PI / 2) * 0.12, l * (0.66 + rnd() * 0.24), n - 1)
  }
  crece(0, 6, -Math.PI / 2 + (rnd() - 0.5) * 0.16, alto * 0.25, niveles)
  return { d: d.map(compacto), puntas }
}
const puntos = (ps: P[]) => ps.map(([x, y]) => `M${f1(x)} ${f1(y)}h.1`).join('')
const CORALES = [gorgonia(220, 5, 0.6, 2), gorgonia(190, 4, 0.5, 3), gorgonia(250, 3, 0.34, 3)]
const DEFS_CORAL = CORALES.map((f, i) => `<g id="fa${i}" class="fr">${f.d.map((q, j) => `<path d="${q}" stroke-width="${[12, 7, 4][j]}"/>`).join('')}</g><path id="fp${i}" d="${compacto(puntos(f.puntas))}" stroke-width="8" class="lr"/>`).join('')
const planta = (x: number, y: number, e: number, f: 0 | 1 | 2, color: string, giro = 0, luz = '') => {
  const lugar = `transform="translate(${x} ${y})rotate(${giro})scale(${f1(e * 50) / 100})"`
  return `<use href="#fa${f}" ${lugar} stroke="${color}"/>${luz ? `<use href="#fp${f}" ${lugar} stroke="${luz}"/>` : ''}`
}
const DEFS_ESPONJA =
  `<g id="es"><path d="${ESPONJA.m}"/>${tono(ESPONJA.s, '#04192b', 0.26)}${tono(ESPONJA.h, '#020c16', 0.36)}${tono(ESPONJA.l, '#e2fbff', 0.2)}</g>` +
  `<g id="ce"><path d="${CEREBRO.m}"/>${tono(CEREBRO.s, '#04192b', 0.3)}${tono(CEREBRO.l, '#e2fbff', 0.2)}</g>`
const pieza = (id: string, x: number, y: number, e: number, color: string, espejo = 1) => `<use href="#${id}" transform="translate(${x} ${y})scale(${e * espejo} ${e})" fill="${color}"/>`
const pies = (ps: [number, number, number][]) => `<path d="${ps.map(([x, y, r]) => `M${x - r} ${y}a${r} ${f1(r * 0.3)} 0 1 0 ${2 * r} 0a${r} ${f1(r * 0.3)} 0 1 0 ${-2 * r} 0`).join('')}" fill="${NEGRO}" fill-opacity=".42"/>`

const ARRECIFE = [...repisa(0), pies([[62, -8, 13], [22, 6, 15], [104, 6, 25], [136, -18, 14], [166, 4, 24], [204, -32, 14], [262, -44, 17]]) + [
  planta(262, -46, 1.2, 1, '#2f93a6', 7),
  planta(204, -34, 0.98, 0, '#9a6fd0', 6),
  planta(136, -20, 1.05, 0, '#e59a55', -4),
  planta(62, -10, 0.82, 0, '#db5f8a', -9),
  pieza('ce', 104, 4, 0.92, '#c77f9d'),
  pieza('es', 22, 7, 0.52, '#5fa9bb'),
  pieza('es', 166, 5, 0.86, '#79bfcf', -1),
].join('')]
const CORNISA = [...repisa(1), pies([[74, -4, 12], [122, -2, 24], [172, 0, 16], [214, -14, 13]]) + [
  planta(74, -6, 0.95, 2, '#6c9cc0', -5, '#c4f4ff'),
  planta(214, -16, 0.7, 1, '#4a78a6', 6, '#8fd8ff'),
  pieza('es', 122, -1, 0.94, '#5b92b4'),
  pieza('es', 172, 1, 0.56, '#4d84a8', -1),
].join('')]
const JARDIN = [...repisa(2), pies([[58, -8, 12], [22, 6, 13], [112, 6, 27], [186, -28, 14], [156, 6, 18], [252, -42, 16]]) + [
  planta(252, -44, 1.25, 1, '#2d5f8e', 8, '#7fc8ff'),
  planta(186, -30, 1.02, 0, '#6673bd', 7, '#d5b8ff'),
  planta(58, -10, 1, 2, '#4c89b4', -8, '#9df3ff'),
  pieza('es', 22, 7, 0.46, '#4a86a6'),
  pieza('es', 112, 7, 1.06, '#5f9dbd', -1),
  pieza('ce', 158, 5, 0.66, '#41698f', -1),
].join('')]

// ---------- Fauna ----------

const DEFS_PEZ = [PEZ1, PEZ2, PEZ3].map((p, i) => `<g id="p${i}"><path d="${p.m}"/><path d="${p.l}" fill="#d8f6fb" fill-opacity=".62"/></g>`).join('')
// Un banco: peces de tres poses que siguen el mismo rumbo, más apretados al centro.
const banco = (id: string, n: number, rx: number, ry: number, [e0, e1]: [number, number]) => {
  const ps: P[] = []
  for (let i = 0; ps.length < n && i < 900; i++) {
    const [a, q] = [rnd() * 6.283, rnd() ** 0.7]
    const p: P = [Math.cos(a) * rx * q, Math.sin(a) * ry * q]
    if (ps.every(o => Math.hypot((o[0] - p[0]) / 1.9, o[1] - p[1]) > (ry / Math.sqrt(n)) * 1.15)) ps.push(p)
  }
  return `<g id="${id}">${ps.sort((a, b) => a[1] - b[1]).map(([x, y], i) => `<use href="#p${(i * 2 + (i % 5 ? 0 : 1)) % 3}" transform="translate(${Math.round(x)} ${Math.round(y)})rotate(${Math.round(x * 0.05 + (rnd() - 0.5) * 12)})scale(${ent(e0, e1).toFixed(2)})"/>`).join('')}</g>`
}
const DEFS_BANCO = banco('ba', 13, 96, 44, [0.18, 0.34])
const LINTERNA = `<g id="lint"><use href="#p0"/><path d="M-22 7h.1M-10 9h.1M2 9.5h.1M14 7.5h.1M25 4.5h.1M-31-1h.1" stroke="#a6f4ff" stroke-width="5" class="lr"/></g>`
const LINTERNAS = ([[1236, -196, 0.27, 8], [1282, -172, 0.32, 5], [1322, -146, 0.3, 3], [1376, -158, 0.26, 6], [1262, -128, 0.22, -2], [1424, -126, 0.3, 4], [1470, -148, 0.22, 7], [1494, -92, 0.27, -3]] as const)
  .map(([x, y, e, g]) => `<use href="#lint" transform="translate(${x} ${y})rotate(${g})scale(${e})"/>`)
  .join('')

const manta = `<path d="${MANTA.m}" fill="url(#manta)"/>${tono(MANTA.s, '#04202f', 0.45)}${tono(MANTA.l, '#9fe0ea', 0.24)}`

const RAPE_SVG =
  `<path d="${RAPE.m}" fill="url(#rape)"/>${tono(RAPE.s, NEGRO, 0.4)}${tono(RAPE.h, NEGRO, 0.5)}${tono(RAPE.l, '#79c3c4', 0.34)}${tono(RAPE.b, '#c9fff0', 0.42)}<path d="${RAPE.n}" fill="#02060c"/>` +
  '<path d="M-41-2L-32 9L-33 15L-45 16Q-35 8-41-2Z" fill="#02060c"/>' +
  '<path d="M-46-7Q-47 1-44 7Q-42 0-42-5ZM-41-4Q-43 4-40 9Q-38 3-38 0ZM-38 1Q-39 7-37 11Q-34 7-35 4ZM-54 17Q-55 8-51 2Q-50 9-50 15ZM-48 16Q-49 9-46 4Q-45 10-45 16ZM-43 16Q-44 11-41 7Q-40 12-40 16ZM-38 16Q-39 12-37 10Q-35 13-35 15Z" fill="#d9eef0"/>' +
  '<circle cx="-31" cy="-20" r="6.4" fill="#0a1a26"/><circle cx="-31.5" cy="-20" r="4.3" fill="#a9ded6"/><circle cx="-32.5" cy="-20" r="2.1" fill="#02060c"/>' +
  '<path d="M-20-35C-26-62-52-78-66-52" class="fr" stroke="#2c5468" stroke-width="2.4"/><circle cx="-67" cy="-47" r="4.4" fill="#eafff4"/>'

// Las dos medusas comparten forma: solo cambian los degradados.
const MEDUSA = (() => {
  const { n } = azar(97)
  let hilos = ''
  for (let i = 0; i < 11; i++) {
    const x0 = -62 + i * 12.4
    const l = n(190, 360)
    const o = n(8, 26) * (i % 2 ? 1 : -1)
    hilos += `M${f1(x0)} 4C${f1(x0 + o)} ${f1(l * 0.3)} ${f1(x0 * 0.8 - o)} ${f1(l * 0.62)} ${f1(x0 * 0.7 + o * 0.7)} ${f1(l)}`
  }
  let brazos = ''
  for (let i = 0; i < 4; i++) {
    const x0 = -27 + i * 18
    const l = n(150, 215)
    let [a, b] = ['', '']
    for (let k = 0; k <= 9; k++) {
      const t = k / 9
      const w = 10 * (1 - t) ** 0.7 * Math.min(1, 0.25 + t * 5) * (0.72 + 0.28 * Math.sin(k * 2.4 + i)) + 0.6
      const cx = x0 * (1 - t * 0.3) + Math.sin(t * 5 + i * 1.3) * 11 * t
      const yy = t * l - 16 * (1 - t) - (i % 3 ? 5 : 0)
      a += `${k ? 'L' : 'M'}${f1(cx - w)} ${f1(yy)}`
      b = `L${f1(cx + w)} ${f1(yy)}${b}`
    }
    brazos += `${a}${b}Z`
  }
  return { hilos, brazos }
})()
const medusa = (t: 'a' | 'b', centro: string) =>
  `<g id="m${t}"><circle cy="10" r="230" fill="url(#hal${t})"/><use href="#mh" stroke="url(#hil${t})"/><use href="#mz" fill="url(#bra${t})"/><use href="#mc" fill="url(#cam${t})"/><use href="#mi" fill="${centro}"/></g>`
const DEFS_FORMA =
  `<path id="mh" d="${MEDUSA.hilos}" fill="none" stroke-width="1.5"/><path id="mz" d="${MEDUSA.brazos}"/>` +
  '<path id="mc" d="M-70 2C-76-54-44-94 0-94C44-94 76-54 70 2C62 12 52 3 43 9C34 15 25 5 14 10C6 13-6 13-14 10C-25 5-34 15-43 9C-52 3-62 12-70 2Z"/>' +
  '<g id="mi"><path d="M-34-12C-36-44-20-62 0-62C20-62 36-44 34-12C22-22 10-8 0-18C-10-8-22-22-34-12Z" fill-opacity=".42"/><path d="M-52-46C-42-72-20-86 4-87C-14-78-32-62-40-36C-44-34-52-38-52-46Z" fill="#fff" fill-opacity=".22"/></g>'
const DEFS_MEDUSA = (([['a', '#8fe9ff', '#8d7bff'], ['b', '#ffa6d4', '#7b8dff']] as const).map(([t, c, k]) => [
  radial(`cam${t}`, [[0, c, 0.12], [0.55, k, 0.3], [0.86, c, 0.5], [1, c, 0.8]], 'cx=".5" cy=".62" r=".62"') + vert(`hil${t}`, 0, 340, [[0, c, 0.6], [0.6, k, 0.28], [1, k, 0]]),
  radial(`hal${t}`, [[0, c, 0.26], [0.3, k, 0.13], [0.65, k, 0.035], [1, k, 0]]) + vert(`bra${t}`, 0, 210, [[0, c, 0.62], [0.55, k, 0.36], [1, k, 0]]),
]) as [string, string][]).reduce(([a, b], [c, d], i) => (i ? [a, b + c + d] : [c, d]), ['', ''])

const MEDUSITAS =
  '<g opacity=".5">' +
  ([[560, -720, 0.5], [690, -560, 0.36], [805, -800, 0.62], [930, -650, 0.42], [1040, -480, 0.55], [1110, -760, 0.34], [640, -930, 0.3], [880, -430, 0.3]] as const)
    .map(([x, y, e], i) => `<use href="#mini" transform="translate(${x} ${y})rotate(${i % 2 ? 10 : -12})scale(${e})"/>`)
    .join('') +
  '</g>'
// Puntos de luz del mismo tamaño: un trazo de puntos redondos en tres anchos.
const luces = (id: string, ps: P[], r: number) =>
  `<defs><path id="${id}" d="${puntos(ps)}" class="lr"/></defs>` +
  [2, 1.1, 0.52].map((k, i) => `<use href="#${id}" class="l${i}" stroke-width="${f1(r * k)}"/>`).join('')
const brillos = (ps: [number, number, number][], g = 'cian') => ps.map(([x, y, r]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="url(#${g})"/>`).join('')

// Sifonóforo: campanas de nado adelante y un cordón con filamentos que cuelgan.
const SIFON = apretar((() => {
  const eje: P[] = [[512, 78], [490, 48], [454, 26], [412, 36], [384, 70], [358, 108], [324, 118], [296, 98], [274, 104], [264, 134], [267, 166]]
  const ps: P[] = []
  for (let k = 0; k < eje.length - 1; k++) {
    const [a, b, c, d] = [eje[Math.max(0, k - 1)]!, eje[k]!, eje[k + 1]!, eje[Math.min(eje.length - 1, k + 2)]!]
    const cr = (e: 0 | 1, u: number) => 0.5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u ** 3)
    for (let u = 0; u < 1; u += 0.25) ps.push([cr(0, u), cr(1, u)])
  }
  let hilos = ''
  ps.forEach(([x, y], k) => {
    if (k < 8 || k % 2) return
    const l = ent(26, 74) * (1 - k / 90)
    const o = ent(-9, 9)
    hilos += `M${f1(x)} ${f1(y)}q${f1(o)} ${f1(l * 0.5)} ${f1(o * 0.3)} ${f1(l)}`
  })
  const campanas = [0, 2, 4, 6].map(k => {
    const [x, y] = ps[k]!
    return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${9 - k * 0.6}" ry="${6.5 - k * 0.4}" transform="rotate(${50 - k * 14} ${f1(x)} ${f1(y)})" fill="url(#cama)"/>`
  })
  return `<path d="${hilos}" fill="none" stroke="#6fd0f5" stroke-opacity=".3" stroke-width="1.1"/><path d="${`M${ps.map(p => p.map(f1).join(' ')).join('L')}`}" fill="none" stroke="#7fd8ff" stroke-opacity=".5" stroke-width="2" stroke-linejoin="round"/>${campanas.join('')}${luces('sif', ps.filter((_, k) => k > 6 && (k * 7) % 11 < 6), 6.5)}`
})())

// ---------- Fondo de la fosa ----------

// Vapor de acero con la proa a la derecha: casco modelado, óxido que cuelga de la borda y colonias que brillan.
const chicas = COLONIAS.filter(p => p[2] < 5.6).map(([x, y]): P => [x, y])
const grandes = COLONIAS.filter(p => p[2] >= 5.6).map(([x, y]): P => [x, y])
const NAUFRAGIO =
  `<ellipse cx="215" cy="520" rx="430" ry="330" fill="url(#halwreck)"/><path d="${JARCIA.d}" fill="none" stroke="#3f7690" stroke-width="1.3"/>` +
  `<path d="${BARCO.m}" fill="url(#casco)"/>${tono(BARCO.s, NEGRO, 0.4)}${tono(BARCO.h, NEGRO, 0.45)}${tono(BARCO.l, '#5fb0cc', 0.32)}${tono(BARCO.b, '#b4ecf5', 0.42)}${tono(BARCO.x, '#9a4a26', 0.62)}` +
  `<g class="lr"><path d="${JARCIA.ojos}" stroke="#3f7690" stroke-width="11.5"/><path d="${JARCIA.ojos}" stroke="#02070e" stroke-width="8.6"/></g>` +
  '<path d="M263 629l-8 3h-12l-10 3-6-1-10-3h-4l-8 5-5 1-7 3h-3l-6-2h-3l-10 6-14 5h-7l-9 7-3 3 4 1h6l8 1h8l5 1h4l8-2 8 3 5-1 5-2h8l6-5 8-3 11-6 5-1 12 1 5-2 19-13-3-2z" fill="#010509"/>'
const COLONIA = [luces('luza', chicas, 5), luces('luzb', grandes, 8)].map(q => apretar(q))

const LOMA = apretar(`<path d="M-60 520C40 560 90 640 190 668S330 690 430 706S690 728 800 726S1040 712 1130 694S1290 672 1370 634S1530 540 1660 500V1300H-60Z" fill="url(#loma)"/>`)
const SUELO =
  `<defs><path id="fondo" d="${FONDO.m}"/><path id="fondol" d="${FONDO.l}"/></defs><path d="M-60 1000H1660V1300H-60Z" fill="#03080f"/><g transform="scale(2)"><use href="#fondo" fill="url(#suelo)"/>${tono(FONDO.s, NEGRO, 0.4)}${tono(FONDO.h, NEGRO, 0.5)}<use href="#fondol" fill="url(#suelol)"/>${tono(FONDO.b, '#7fc3dc', 0.2)}` +
  `<use href="#fondol" fill="url(#pisoazul)"/><use href="#fondol" fill="url(#pisorojo)"/></g>`

const DEFS_HUMO = `<g id="hum" filter="url(#b3)"><path d="${HUMO.m}" fill="url(#humo)"/><path d="${HUMO.l}" fill="url(#humol)"/></g>`
const HUMOS = [[0.54, 0.54], [1, 1], [-0.74, 0.74]].map(([ex, e]) => `<use href="#hum" transform="translate(0 9)scale(${ex} ${e})"/>`)
const FUMAROLAS = `<path d="${FUMAROLA.m}" fill="url(#chim)"/>${tono(FUMAROLA.s, NEGRO, 0.42)}${tono(FUMAROLA.h, NEGRO, 0.45)}${tono(FUMAROLA.l, '#7fb3c6', 0.3)}${tono(FUMAROLA.b, '#d6f0f5', 0.34)}`
const CALOR = brillos([[1462, 716, 150], [1540, 700, 90], [1376, 726, 80]], 'calor')
const BRASAS = `<path d="${BOCAS.map(([x, y], i) => { const w = [5, 7.5, 6][i]!; return `M${x - w} ${y}Q${x} ${y - 4} ${x + w} ${y}Q${x} ${y + 4} ${x - w} ${y}Z` }).join('')}" fill="#ffb05e"/>` + brillos(BOCAS.map(([x, y]) => [x, y, 34]), 'calor')

// Una mata de gusanos de tubo que se repite con otros tamaños: tubo, su lado con luz y el penacho rojo.
const DEFS_MATA = (() => {
  let [tubos, lado, penachos, claros] = ['', '', '', '']
  for (const [x, l, t] of [[-17, 23, -9], [-11, 40, -7], [-5, 52, -3], [1, 38, 2], [6, 57, 4], [12, 35, 8], [18, 23, 12]] as const) {
    const [x1, y1, a] = [x + t, -l, 9 + (l % 5)]
    tubos += `M${x} 3Q${x + t * 0.1} ${-l * 0.6} ${x1} ${y1}`
    lado += `M${x - 0.9} 3Q${f1(x + t * 0.1 - 0.9)} ${-l * 0.6} ${x1 - 0.9} ${y1}`
    penachos += `M${x1 - 1} ${y1 + 1}C${x1 - 6} ${y1 - a * 0.3} ${x1 - 4} ${y1 - a} ${f1(x1 + t * 0.2)} ${y1 - a - 2}C${x1 + 5} ${y1 - a} ${x1 + 6} ${y1 - a * 0.3} ${x1 + 1} ${y1 + 1}Z`
    claros += `M${x1 - 1} ${y1 - 1}Q${x1 - 4} ${y1 - a * 0.5} ${f1(x1 + t * 0.2 - 1)} ${y1 - a}`
  }
  return apretar(`<g id="mata" fill="none"><path d="${tubos}" stroke="#7f979b" stroke-width="3.2"/><path d="${lado}" stroke="#d3e2df" stroke-opacity=".75"/><path d="${penachos}" fill="#a82c2c"/><path d="${claros}" stroke="#ff9a7a" stroke-opacity=".8" stroke-width=".9" class="lr"/></g>`)
})()
const mata = (x: number, y: number, e: number, ex = e) => `<use href="#mata" transform="translate(${x} ${y})scale(${ex} ${e})"/>`

// Sedimento que tapa la quilla y el pie de las fumarolas, con lo que crece encima.
const LABIO =
  apretar(`<path d="M-60 722C10 716 40 724 96 726S180 716 236 728S318 722 372 736S440 746 474 758C420 776 320 782 200 782S0 790-60 790ZM1280 762C1310 752 1330 748 1356 749S1420 740 1452 744S1530 738 1560 730S1620 728 1660 716V800H1500C1400 800 1310 786 1280 762Z" fill="url(#labio)"/><path d="M-60 725C10 719 40 727 96 729S180 719 236 731S318 725 372 739S440 749 468 757M1286 763C1310 755 1330 751 1356 752S1420 743 1452 747S1530 741 1560 733S1620 731 1660 719" class="fr" stroke="#6fb4cf" stroke-opacity=".2" stroke-width="5"/>`) +
  mata(1428, 746, 0.6, -0.7) + mata(1404, 749, 0.86) + mata(1524, 740, 0.66) + mata(1500, 743, 1.02, -0.9) + mata(1336, 752, 0.5) + mata(1568, 732, 0.7, -0.62) +
  pies([[70, 727, 9], [436, 749, 8]]) + planta(70, 728, 0.72, 2, '#2f6688', -6, '#9df3ff') + planta(436, 750, 0.46, 1, '#28597a', 5, '#8fe9ff')

// Batiscafo: mira a la izquierda; origen en el centro del casco.
const casco =
  'M-44-56C-24-70 6-74 34-71C80-66 116-44 138-14C143-6 143 6 137 13C114 42 74 56 30 60L-34 62C-18 44-10 26-9 6C-8-20-20-42-44-56Z'
const PALA = 'M0 0C-4-10-4-20 0-27C5-20 5-10 0 0Z'
const TORRE = 'M8-68C12-92 18-100 30-101H62C74-100 82-90 90-58Z'
const BOYA = '<path d="M-1-13H1V-24H-1Z" fill="#7b909e"/><circle r="13" fill="url(#boya)"/><path d="M-12.6-3Q0 2 12.6-3L12.9 1Q0 6-12.9 1Z" fill="#f4ead2" fill-opacity=".7"/>'
const LASTRE = [84, 90, 96].map((y, i) => `<path d="M${22 + (i % 2) * 2} ${y}h${48 - (i % 2) * 4}v5h-${48 - (i % 2) * 4}Z" fill="#4b5f6e"/><path d="M${22 + (i % 2) * 2} ${y}h${48 - (i % 2) * 4}v1.5h-${48 - (i % 2) * 4}Z" fill="#93a7b4"/>`)
const PESAS = '<path d="M22 84h48v5h-48zM24 90h44v5h-44zM22 96h48v5h-48z" fill="#4b5f6e"/><path d="M22 84h48v1.5h-48zM24 90h44v1.5h-44zM22 96h48v1.5h-48z" fill="#93a7b4"/>'
const CABINA = (html: string) => `<g transform="translate(-62 4)">${html}</g>`
// Juntas y pernos: la línea oscura lleva al lado su filo de luz, y los pernos son un trazo de puntos.
const junta = (d: string, color = '#4a2a0c') => `<path d="${d}" fill="none" stroke="${color}" stroke-opacity=".5" stroke-width="1.1"/><path d="${d}" transform="translate(1.1 .5)" fill="none" stroke="#ffe7ad" stroke-opacity=".34" stroke-width=".8"/>`
const pernos = (d: string, paso: number, color: string, ancho = 2) => `<path d="${d}" class="fr" stroke="${color}" stroke-width="${ancho}" stroke-dasharray="0 ${paso}"/>`

type Piezas = { helice: string; boya: string; lastre: string; sombra: (html: string) => string; viva: (html: string) => string; oscura: (html: string) => string; celdas: string; consola: string; piloto: string; brazo: [string, string]; alarma: string }
const ALETAS = 'M108-30C124-60 142-72 160-74C160-54 156-34 146-14ZM108 28C122 52 138 62 154 64C156 46 152 28 144 12Z'
const submarino = (o: Piezas) =>
  `<path d="M-36 60L-28 108H-21L-28 60ZM88 48L78 108H85L97 44Z" fill="#4b5f6e"/><path d="M-36 60L-28 108H-26L-34 60ZM88 48L78 108H80L90.5 47Z" fill="#8fa5b2"/><path d="M-60 113C-72 113-82 109-90 100L-85 96C-78 103-70 107-60 107H112C115 107 116 113 112 113Z" fill="url(#acero)"/><path d="M-86 97C-78 104-70 108.2-60 108.2H112" fill="none" stroke="#dfeaef" stroke-opacity=".7"/><path d="M-32 104.5H-17V109H-32ZM74 104.5H89V109H74Z" fill="#33495a"/>` +
  `${o.lastre}<path d="M43 78H49V103H43Z" fill="#2c3d4a"/><path d="M41 101H51V104H41Z" fill="#6d8594"/>` +
  `<use href="#hl" fill="url(#aleta)"/><path d="M118-31Q136-58 157-69M127-25Q143-46 157-56M136-19Q148-34 154-42M117 30Q132 51 151 59M126 24Q140 42 152.5 48M135 18Q146 30 151 36" fill="none" stroke="#5b3512" stroke-opacity=".55" stroke-width="1.2"/><path d="M108-30C124-60 142-72 160-74L159-70C143-67 127-56 113-31ZM108 28C122 52 138 62 154 64L154 60.5C139 58 125 49 113 28Z" fill="#ffd98a" fill-opacity=".4"/>` +
  `<path d="M134-6H160V6H134Z" fill="#3a4d5b"/><use href="#hb" fill="url(#acero)"/><path d="M156-36C151-36 149-20 149 0C149 20 151 36 156 36H162C157 36 155 20 155 0C155-20 157-36 162-36Z" fill="#d9952c" fill-opacity=".85"/><path d="M146-33.5H171" stroke="#eef6f9" stroke-opacity=".65" stroke-width="2"/>${pernos('M147.5-31C144-21 143-10 143 0S144 21 147.5 31M166-31C161-20 159.6-9 159.6 0S161 20 166 31', 10.4, '#33495a', 1.8)}<ellipse cx="170" rx="7.6" ry="34" fill="#c2d0d8"/><ellipse cx="170" rx="6.4" ry="32" fill="#0b1a25"/><path d="M170-32V32M164-9L176 9" stroke="#2c4252" stroke-width="1.6"/><g transform="translate(170 0)scale(.23 1.12)">${o.helice}</g>` +
  `<path d="M76-84L78.5-140H80.5L82-84Z" fill="#8fa5b2"/><path d="M74-140h11v3h-11zM75.5-151h8l1 11h-10z" fill="#30434f"/><path d="M88-60Q91-55 104-54Q117-53 119-60L116-61Q112-57 104-58Q94-58 92-63ZM98-58H110L108-44H100Z" fill="#4b5f6e"/><g transform="translate(104 -66)">${o.boya}</g>` +
  `<use href="#ht" fill="url(#torre)"/><path d="M72-86H85L87-81H71Z" fill="#33495a"/>${junta('M10-76Q46-84 86.5-72')}${pernos('M14-73Q46-80 84-69', 9, '#5b3512', 1.7)}<path d="M20-84C23-94 28-98 36-98.5C30-94 27-89 25.5-82Z" fill="#fff3cf" fill-opacity=".45"/><path d="M55-97V-79M66-97V-78M55-93H66M55-88H66M55-83H66" class="fr" stroke="#3a4d5b" stroke-width="1.7"/>` +
  `<path d="M26-101C26-108 32-110 46-110C60-110 66-108 66-101Z" fill="#5d7483"/><path d="M27-105Q46-111 65-105L64-107Q46-113 28-107Z" fill="#b9c9d2"/>${pernos('M30-102.6Q46-106.4 63-102.6', 6.5, '#2c3d4a', 1.7)}<path d="M33-109C33-122 39-127 46-127C53-127 59-122 59-109Z" fill="#6b4a22"/><path d="M37-111C37-119 40-123 44-124C42-119 41-115 41-111Z" fill="#e8b878" fill-opacity=".4"/>` +
  o.sombra('<use href="#ht"/><use href="#hl"/><use href="#hb"/>') +
  `<use href="#hc" fill="url(#casq)"/><use href="#hc" fill="url(#panza)"/><path d="M5-73.5C15-74 25-73 34-71C62-67 84-57 98-46C82-55 62-62 40-65C26-67 14-69 5-73.5Z" fill="#4a2a0c" fill-opacity=".4"/><path d="M-40-58C-16-70 14-73 40-70C62-67 80-60 92-53C70-59 42-64 14-64C-8-64-26-61-40-58Z" fill="#fff3cf" fill-opacity=".5"/>` +
  junta('M20-72C30-46 30 34 18 60.5M74-61C86-36 87 24 74 51M11 21C40 25 84 23 134 10') +
  `<path d="M96-49L104-44C112-28 113 18 104 39L96 44C106 20 106-24 96-49Z" fill="#f4ead2" fill-opacity=".8"/>${pernos('M93-47C102-24 102 20 93 43M108-39C115-24 116 16 108 34M24-70C34-44 34 32 22 58', 8.2, '#6b3f14', 1.7)}` +
  `<path d="M79 27L91 25.5M79.5 31L90.5 29.5M80 35L90 33.5" stroke="#3b210a" stroke-opacity=".75" stroke-width="1.8" class="lr"/><path d="M36 40L47 38.5M39 43.5L44 42.8M60-44L70-41M118-6L127-7.5M120-2.5L124-3M34 30L37 29.5" stroke="#ffe7ad" stroke-opacity=".34" stroke-width="1" class="lr"/><path d="M24.5 24Q26 34 24 46M94 44Q93 40 95 30" class="fr" stroke="#6b2f10" stroke-opacity=".35" stroke-width="2.2"/>` +
  o.sombra('<use href="#hc"/>') +
  `<path d="M137 13C114 42 74 56 30 60L-34 62L-30 57C14 56 74 46 137 13Z" fill="#8fdcf5" fill-opacity=".2"/>` +
  `<circle cx="53.5" cy="-5.5" r="23.5" fill="#3b210a" fill-opacity=".34"/><circle cx="52" cy="-8" r="22" fill="url(#aro)"/><circle cx="52" cy="-8" r="17" fill="#22343f"/><circle cx="52" cy="-8" r="15.5" fill="#3a3a34"/>${o.viva('<circle cx="52" cy="-8" r="15.5" fill="url(#ojo)"/>')}<path d="M40-13A14 14 0 0 1 56-21C50-18 45-14 43-8C41-8 39-10 40-13ZM62 0A13 13 0 0 1 54 4.5C58 2 60 0 61.5-3Z" fill="#fff" fill-opacity=".42"/>${pernos('M52-27.5a19.5 19.5 0 1 1-.1 0', 15.31, '#2c3d4a', 2.8)}` +
  `<path d="M100 60C104 52 108 48 112 40" class="fr" stroke="#1b2a35" stroke-width="3.4"/><path d="M10 62H106C111 62 113 66 113 73.5C113 81 111 85 106 85H10C5 85 3 81 3 73.5C3 66 5 62 10 62Z" fill="#2f4351"/><path d="M10 62H106C109 62 111 64 112 67H4C5 64 7 62 10 62Z" fill="#7d94a2"/><path d="M6 81.5H110C109 84 108 85 106 85H10C8 85 7 84 6 81.5Z" fill="#1b2a35"/><path d="M15 69h14v9h-14zM33 69h14v9h-14zM51 69h14v9h-14zM69 69h14v9h-14zM87 69h14v9h-14z" fill="#04131c" stroke="#51697a"/>${o.celdas}<path d="M16 70h12v2.5h-12zM34 70h12v2.5h-12zM52 70h12v2.5h-12zM70 70h12v2.5h-12zM88 70h12v2.5h-12z" fill="#fff" fill-opacity=".22"/><path d="M8.5 73.5h.1M107.5 73.5h.1" stroke="#a9bcc7" stroke-width="3" class="lr"/>` +
  CABINA(
    `<circle r="66" fill="#33495a"/><circle r="60" fill="url(#cab)"/><circle r="60" fill="url(#luzcab)" fill-opacity=".25"/>${o.viva('<circle r="60" fill="url(#luzcab)" fill-opacity=".78"/>')}` +
      `<path d="M-14-24a19 19 0 1 0 38 0a19 19 0 1 0-38 0M-8-24a13 13 0 1 0 26 0a13 13 0 1 0-26 0" fill="none" stroke="#17303f" stroke-opacity=".4" stroke-width="2.4"/><path d="M38-44C32-30 32-10 37 8M44-38C39-26 39-8 43 8" fill="none" stroke="#17303f" stroke-opacity=".6" stroke-width="2.6"/><path d="M-30-44a6 6 0 1 0 .1 0zM-43-36a4.5 4.5 0 1 0 .1 0z" fill="#0c1a25" stroke="#8398a5" stroke-width="1.2"/><path d="M-30-38L-27-41M-43-31.5L-45.5-32.5" stroke="#7ff2cf" stroke-width="1.2" class="lr"/>` +
      `<path d="M-44 41A60 60 0 0 0 44 41L40 30H-38Z" fill="#0c1a25"/><path d="M-38 30H40L41 33H-39.5Z" fill="#3a5464"/><path d="M-28 37H34M-20 43H26M-8 49H14" stroke="#1d3340" stroke-width="1.6" class="lr"/><path d="M-52 22L-26 12L-20 30L-44 41C-48 36-51 29-52 22Z" fill="#17303f"/><path d="M-52 22L-26 12L-25.3 14.2L-51.5 24.5Z" fill="#5d7483"/>${o.consola}` +
      '<path d="M26 31V24H34V31ZM18 24.5C18 21.5 20 21 23 21H36C39 21 40 23 40 25.5Z" fill="#17303f"/><path d="M35 22C32 8 33-6 37-13C39-16.5 45-15 44.5-11C43-2 44 12 43 23C41 25.5 36 25 35 22Z" fill="#2c4c5c"/><path d="M36.5 19C34.5 7 35.5-4 38.5-11" class="fr" stroke="#6d8f9e" stroke-width="1.3"/>' +
      `${o.piloto}${o.oscura('<circle r="60" fill="#061626" fill-opacity=".5"/>')}${o.alarma}<circle r="60" fill="url(#vidrio)"/><path d="M-50-14C-46-38-26-52-4-53C-24-45-38-30-42-8C-44-4-50-6-50-14Z" fill="#fff" fill-opacity=".3"/><path d="M-36-34C-28-43-18-47-9-49C-18-44-26-38-31-30Z" fill="#fff" fill-opacity=".34"/><path d="M46 20C42 34 32 44 20 49C32 40 38 30 41 18C43 16 46 16 46 20Z" fill="#fff" fill-opacity=".16"/><path d="M10-55Q32-50 45-31" class="fr" stroke="#fff" stroke-opacity=".2" stroke-width="1.6"/>` +
      '<path fill-rule="evenodd" d="M-66 0a66 66 0 1 0 132 0a66 66 0 1 0-132 0ZM-59 0a59 59 0 1 0 118 0a59 59 0 1 0-118 0Z" fill="url(#aro)"/><circle r="59.2" fill="none" stroke="#1b2a35" stroke-opacity=".7" stroke-width="1.6"/><path d="M-64.5-6A64.8 64.8 0 0 1 6-64.5" class="fr" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>' +
      pernos('M0-62.6a62.6 62.6 0 1 1-.1 0', 24.58, '#33495a', 2.8),
  ) +
  '<path d="M-103-69L-54-56M-75-62L-76-78" stroke="#4b5f6e" stroke-width="5.5" class="lr"/><path d="M-102-71L-56-58.5" stroke="#93a7b4" stroke-width="1.3" class="lr"/><path d="M-65-65L-46-59L-49-50L-67-56Z" fill="#33495a"/><path d="M-61-59.5h.1M-52-56.5h.1" stroke="#c2d0d8" stroke-width="2.6" class="lr"/>' +
  FAROS.map(([x, y, a], i) => `<g transform="translate(${x} ${y})rotate(${a})">${i ? '<use href="#fro"/>' : '<g id="fro"><path d="M10-7H-4L-11-10V10L-4 7H10C14 4 14-4 10-7Z" fill="url(#acero)"/><path d="M-1-7Q1.8 0-1 7M3-7Q5.8 0 3 7M7-7Q9.8 0 7 7" fill="none" stroke="#33495a" stroke-opacity=".7" stroke-width="1.3"/><path d="M-11-10A3 10 0 0 1-11 10" fill="none" stroke="#dfeaef" stroke-width="1.6"/><ellipse cx="-11" rx="3" ry="10" fill="#5d7380"/></g>'}${o.viva('<ellipse cx="-11" rx="3" ry="10" fill="#eefaff"/>')}</g>`).join('') +
  `<path d="M-38 62H-14L-17 74H-34Z" fill="#33495a"/><g transform="translate(-26 70)">${o.brazo[0]}<path d="M-4-4L-36 14L-33 20L0 4Z" fill="url(#acero)"/><path d="M-8-5L-27 5.5" stroke="#2c3d4a" stroke-width="3.4" class="lr"/><path d="M-20 1.5L-34 9.5" stroke="#dfeaef" stroke-width="1.6" class="lr"/><g transform="translate(-35 16)">${o.brazo[1]}<path d="M-1-4L-39-12L-40-6L-1 5Z" fill="url(#acero)"/><path d="M-37-13H-32V-5H-38Z" fill="#33495a"/><path d="M-38-14C-47-20-55-18-58-12L-54-12.5L-52.5-10.5L-50.5-12L-47-9L-50.5-6.2L-52.5-7.2L-54-5L-57-4C-53 2-45 2-38-4Z" fill="#a9bcc7"/><path d="M-39-14.5C-46-19-53-18-56.5-13.5" class="fr" stroke="#eef6f9" stroke-width="1.2"/></g><circle r="6.5" fill="#4b5f6e"/><circle r="2.6" fill="#c2d0d8"/></g></g><circle cx="-1" cy="0" r="5" fill="#6d8594"/><circle cx="-1" cy="0" r="1.9" fill="#22343f"/></g>` +
  `<path d="M-12 62H8L4 74H-8Z" fill="url(#acero)"/><path d="M-10.5 66.5Q-2 63.8 6.7 66.5M-9.3 70.5Q-2 67.8 5.5 70.5" fill="none" stroke="#33495a" stroke-opacity=".7" stroke-width="1.2"/><ellipse cx="-2" cy="74.5" rx="7" ry="2.4" fill="#5d7380"/>${o.viva('<ellipse cx="-2" cy="74.5" rx="7" ry="2.4" fill="#eefaff"/>')}`

const TOBERA = 'M146-36H170C175-36 177-20 177 0C177 20 175 36 170 36H146C141 36 139 20 139 0C139-20 141-36 146-36Z'
const DEFS_NAVE = `<path id="hc" d="${casco}"/><path id="ht" d="${TORRE}"/><path id="hl" d="${ALETAS}"/><path id="hb" d="${TOBERA}"/>`
const FAROS = [[-104, -66, -28], [-76, -84, -40]] as const

// Haces a plena batería; la escena los acorta y los apaga con el límite.
const HAZ = (id: string, largo: number, abre: number, op: number) =>
  `<g fill="url(#${id})" fill-opacity="${op}" filter="url(#b7)">${[1, 0.55].map(k => `<path d="M0-7L${largo} ${f1(-abre * k)}V${f1(abre * k)}L0 7Z"/>`).join('')}</g>`
const conoLuz = (id: string, r: number, paradas = '') => `<radialGradient id="${id}" ${paradas ? '' : 'href="#hazA" '}gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}">${paradas}</radialGradient>`

const DEFS = [
  '<linearGradient id="u" gradientUnits="userSpaceOnUse" x2="0"/>',
  conoLuz('hazA', 690, '<stop stop-color="#e8f8ff" stop-opacity=".85"/><stop offset=".12" stop-color="#c6ebff" stop-opacity=".5"/><stop offset=".45" stop-color="#93d2f2" stop-opacity=".2"/><stop offset="1" stop-color="#6fb8e6" stop-opacity="0"/>'),
  conoLuz('hazB', 570),
  conoLuz('hazC', 430),
  conoLuz('hazd', 570, '<stop stop-color="#e8f8ff" stop-opacity=".85"/><stop offset=".14" stop-color="#c6ebff" stop-opacity=".5"/><stop offset=".6" stop-color="#93d2f2" stop-opacity=".26"/><stop offset="1" stop-color="#8fcdee" stop-opacity=".2"/>'),
  '<clipPath id="barra"><path d="M-15 35h30v82h-30z"/></clipPath>',
  vert('agua', -2500, 1000, [[0, '#1f7598'], [0.1, '#186189'], [0.24, '#10486f'], [0.4, '#0b2f56'], [0.56, '#081f42'], [0.74, '#050f26'], [0.88, '#040b1a'], [1, '#050e1c']]),
  vert('lejos', -2500, 760, [[0, '#1c6a8f'], [0.24, '#0f4770'], [0.45, '#0a2a50'], [0.7, '#071a36'], [1, '#081a30']]),
  vert('medio', -2500, 760, [[0, '#155473'], [0.24, '#0b3656'], [0.45, '#081f3d'], [0.7, '#051227'], [1, '#050f1f']]),
  vert('cerca', -2500, 760, [[0, '#0c3a55'], [0.24, '#07243d'], [0.45, '#051528'], [0.7, '#030a17'], [1, '#02060e']]),
  lin('ra', 'x2="0" y2="1"', [[0, '#1c6480'], [0.3, '#114b68'], [1, '#0a3352']]),
  lin('rb', 'x2="0" y2="1"', [[0, '#11395c'], [0.3, '#0b2947'], [1, '#071d38']]),
  lin('rc', 'x2="0" y2="1"', [[0, '#123860'], [0.3, '#0a2442'], [1, '#05142c']]),
  lin('pen', 'gradientUnits="userSpaceOnUse" x1="-50" y1="-40" x2="160" y2="20"', [[0, '#071a2c', 0.1], [0.4, '#071a2c', 0.6], [1, '#04101e', 0.95]]),
  radial('ojo', [[0, '#ffe6b0'], [0.6, '#f5ab55'], [1, '#b9682c']], 'cx=".5" cy=".4" r=".65"'),
  lin('cristal', '', [[0, '#d8f4fb', 0.4], [0.35, '#d8f4fb', 0.05], [0.7, '#d8f4fb', 0.04], [1, '#d8f4fb', 0.32]]),
  lin('placa', 'x2="0" y2="1"', [[0, '#eab440'], [1, '#b8781f']]),
  lin('casq', 'x2="0" y2="1"', [[0, '#f3c04d'], [0.35, '#d9952c'], [0.75, '#a4631d'], [1, '#6f3f16']]),
  lin('panza', 'gradientUnits="userSpaceOnUse" x1="44" y1="-30" x2="58" y2="58"', [[0, '#5b3512', 0], [0.5, '#5b3512', 0.12], [0.8, '#4a2a0c', 0.5], [1, '#3b210a', 0.62]]),
  lin('torre', 'y2="1"', [[0, '#eab440'], [0.5, '#c07f26'], [1, '#7d4a18']]),
  lin('aleta', 'y2="1"', [[0, '#cf8a2a'], [1, '#6f3f16']]),
  lin('acero', 'x2="0" y2="1"', [[0, '#a9bcc7'], [1, '#4a5f6d']]),
  lin('aro', 'y2="1"', [[0, '#dbe7ec'], [0.45, '#8398a5'], [1, '#3a4f5d']]),
  radial('boya', [[0, '#ffb199'], [0.5, '#e2563c'], [1, '#8a2a1f']], 'cx=".35" cy=".3" r=".75"'),
  radial('cab', [[0, '#2b5d6d'], [0.7, '#163848'], [1, '#0b2230']], 'cx=".45" cy=".35" r=".8"'),
  radial('luzcab', [[0, '#ffd79a', 0.95], [0.4, '#f7ab5c', 0.5], [0.8, '#d97f3a', 0.14], [1, '#d97f3a', 0]], 'cx=".52" cy=".22" r=".85"'),
  radial('vidrio', [[0, '#dff8ff', 0], [0.78, '#bfeeff', 0.05], [1, '#d6f6ff', 0.34]]),
  radial('cian', [[0, '#eaffff', 0.95], [0.2, '#8ff2ff', 0.7], [0.5, '#35b9e6', 0.2], [1, '#1b86c9', 0]]),
  radial('foco', [[0, '#f2fcff', 1], [0.15, '#cfefff', 0.5], [0.45, '#8fd0f0', 0.14], [1, '#6fb8e6', 0]]),
  radial('calido', [[0, '#ffc878', 0.42], [0.4, '#ffa94d', 0.13], [1, '#ff9a3c', 0]]),
  `<filter id="b14" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="14"/></filter><filter id="b3" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="3"/></filter><filter id="b7" x="-40%" y="-20%" width="180%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>`,
].join('')
const DEFS_ALTO = [
  vert('rayo', -2500, -1050, [[0, '#bff3ff', 0.3], [0.45, '#8fdcf2', 0.12], [1, '#6fc4e8', 0]]),
  lin('manta', 'y2="1"', [[0, '#1c5f7d'], [0.5, '#10455f'], [1, '#0a2f47']]),
].join('')
const DEFS_BAJO = [
  vert('suelo', 330, 505, [[0, '#0b2238'], [0.24, '#0f2c43'], [0.5, '#091c2e'], [1, '#040c16']]),
  vert('suelol', 330, 505, [[0, '#5a9fbe', 0.12], [0.3, '#6fb4cf', 0.24], [1, '#3f7fa8', 0.1]]),
  vert('labio', 716, 786, [[0, '#12334b'], [0.4, '#0e2940'], [1, '#0d263b', 0]]),
  radial('pisoazul', [[0, '#5fe0f5', 0.36], [1, '#2b86a8', 0]], 'gradientUnits="userSpaceOnUse" cx="165" cy="380" r="165"'),
  radial('pisorojo', [[0, '#ff8a45', 0.2], [1, '#e0501e', 0]], 'gradientUnits="userSpaceOnUse" cx="730" cy="365" r="90"'),
  vert('loma', 520, 860, [[0, '#0b2239', 0], [0.35, '#0b2239', 0.8], [0.6, '#0b2036'], [1, '#081a2d']]),
  lin('casco', 'gradientUnits="userSpaceOnUse" x1="440" y1="460" x2="60" y2="760"', [[0, '#2f6480'], [0.4, '#1a4259'], [1, '#0a1c2c']]),
  vert('chim', 550, 760, [[0, '#4a4f56'], [0.45, '#33444f'], [1, '#16293a']]),
  vert('humo', 0, -300, [[0, '#8a7f7c', 0.75], [0.12, '#55697a', 0.62], [0.55, '#36506a', 0.42], [1, '#2a4460', 0]]),
  vert('humol', 0, -300, [[0, '#ffc79a', 0.6], [0.14, '#8fa9b8', 0.26], [0.6, '#7fa6bd', 0.2], [1, '#6f9ab5', 0]]),
  lin('rape', 'gradientUnits="userSpaceOnUse" x1="-110" y1="-60" x2="190" y2="60"', [[0, '#477f86'], [0.4, '#23455a'], [1, '#0e2133']]),
  radial('halwreck', [[0, '#2b86a8', 0.4], [0.45, '#1d5f84', 0.2], [1, '#123d5e', 0]]),
  radial('calor', [[0, '#ffb25e', 0.6], [0.2, '#ff7a35', 0.26], [0.55, '#e0501e', 0.07], [1, '#e0501e', 0]]),
].join('')
const DEFS_MEDUSAS = DEFS_MEDUSA[1]! + apretar(DEFS_FORMA + medusa('a', '#c48dff') + medusa('b', '#8fb4ff'), 0)
const DEFS_MINI = DEFS_MEDUSA[0]! + '<g id="mini"><path d="M-30 1C-33-24-19-41 0-41C19-41 33-24 30 1C20 7 10 2 0 6C-10 2-20 7-30 1Z" fill="url(#cama)"/><path d="M-22 4C-26 40-14 66-20 104M-10 4C-6 44-16 70-8 122M2 4C8 40-2 74 6 112M14 4C10 44 22 66 14 100M24 3C28 34 18 60 24 88" fill="none" stroke="url(#hila)" stroke-width="2"/></g>'

const RAYOS = ([[180, 60, -210, 150], [420, 34, 60, 120], [560, 90, 230, 230], [820, 40, 560, 130], [980, 76, 720, 220], [1250, 46, 1010, 150], [1440, 70, 1230, 210]] as const)
  .map(([x, w, x2, w2], i) => `<path d="M${x} -2560H${x + w}L${x2 + w2} ${-1080 - (i % 3) * 130}H${x2}Z"${x > 500 && x < 1100 ? ' fill-opacity=".62"' : ''}/>`)
  .join('')

const NIEVE = (() => {
  let d = ''
  for (let i = 0; i < 58; i++) d += `M${Math.round(ent(-20, 1620))} ${Math.round(ent(0, 1000))}h.1`
  return apretar(`<path id="nv" d="${d}" stroke="#d5f2ff" class="lr"/>`)
})()
const nevada = (op: number, ancho: number, lugar = '') => `<g stroke-opacity="${op}" stroke-width="${ancho}"${lugar}><use href="#nv"/><use href="#nv" y="-1000"/></g>`

const ESQUINA = esquina('ind', 210)

const HAZ_A = HAZ('hazA', 690, 170, 0.62)
const HAZ_B = HAZ('hazB', 570, 154, 0.9)
const HAZ_D = HAZ('hazd', 570, 154, 0.9)
const HAZ_C = HAZ('hazC', 430, 96, 0.8)
const BURBUJA = (ps: [number, number, number][]) => `<path d="${ps.map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join('')}" fill="none" stroke="#cdf2ff" stroke-opacity=".6" stroke-width="1.4"/>`
const ESTELA = [BURBUJA([[0, 0, 4], [11, -22, 2.6], [-3, -44, 5]]), BURBUJA([[6, 4, 3], [-4, -16, 5.4], [9, -38, 2.4]]), BURBUJA([[-6, 0, 2.6], [8, -12, 4.4], [1, -34, 3.4]])]
const RAFAGA = ['', ' transform="translate(44 -6)scale(-.8 .9)"', ' transform="translate(10 4)scale(.7)"'].map(t => `<use href="#raf"${t}/>`)
const DEFS_RAFAGA = `<g id="raf">${BURBUJA([[-58, 0, 8], [-40, -26, 5], [-24, 6, 11], [-8, -18, 6], [22, 4, 7], [48, -8, 9], [70, 8, 5]])}</g>`

// La oleada del commit: el plancton se enciende por anillos, desde el batiscafo hacia afuera.
const { r: rnd2, n: ent2 } = azar(77)
const ANILLOS = 5
const OLEADA = (() => {
  const grupos: P[][] = Array.from({ length: ANILLOS }, () => [])
  while (grupos.flat().length < 80) {
    const [x, y] = [ent2(-10, 1610), ent2(90, 910)]
    if ((x > 430 && x < 1140 && rnd2() < 0.8) || (x < 230 && y > 740)) continue
    const d = Math.hypot(x - SX, y - SY)
    if (d < 150) continue
    grupos[Math.min(ANILLOS - 1, Math.floor(d / 250))]!.push([x, y])
  }
  return grupos.map((g, i) => {
    const [halo, nucleo] = i % 2 ? ['#b06bff', '#f3e2ff'] : ['#35c8f0', '#eaffff']
    return `<defs><path id="ol${i}" d="${g.map(([x, y]) => `M${Math.round(x)} ${Math.round(y)}h.1`).join('')}" stroke-linecap="round"/></defs>${[[halo, 0.16, 24], [halo, 0.4, 12], [nucleo, 1, 4.6]].map(([c, o, w]) => `<use href="#ol${i}" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}"/>`).join('')}`
  })
})()

const PLANCTON = [0, 1].map(k => {
  const ps: P[] = []
  while (ps.length < 12) {
    const p: P = [ent2(k ? 1190 : 60, k ? 1570 : 440), ent2(200, 780)]
    if (p[0] > 230 || p[1] < 700) ps.push(p)
  }
  return luces(`pk${k}`, ps, 7)
})

const CALAMAR =
  '<circle r="58" fill="url(#cian)" fill-opacity=".34"/><path d="M-16-2C-30-10-40-4-56-11M-16-1C-32-4-44 1-60-3M-16 0C-30 3-46 5-58 4M-16 1C-30 9-40 7-54 13" class="fr" stroke="#9fd8f5" stroke-opacity=".75" stroke-width="2"/>' +
  '<path d="M37 0C29-16 18-17 8-9V9C18 17 29 16 37 0Z" fill="#7e9fe8" fill-opacity=".75"/><path d="M40 0C26-9 6-11-8-7C-14-9-20-6-20 0C-20 6-14 9-8 7C6 11 26 9 40 0Z" fill="url(#calamar)"/><circle cx="-13" cy="-2" r="2.6" fill="#04101c"/><path d="M-2-3h.1M8-4h.1M18-3.4h.1M3 3h.1M13 3.4h.1M23 1h.1" stroke="#eaffff" stroke-width="2.6" class="lr"/>'

const MOTAS = (() => {
  let d = ''
  for (let i = 0; i < 34; i++) {
    const x = ent2(60, 520)
    d += `M${Math.round(x)} ${Math.round(ent2(-0.2, 0.2) * x)}h.1`
  }
  return `<path d="${d}" stroke="#eefbff" stroke-opacity=".85" stroke-width="2.6" class="lr"/>`
})()

const CHORRO = '<path d="M-3 0L-13-78Q0-92 13-78L3 0Z" fill="url(#chorro)" fill-opacity=".7"/>'
const ESPUMA = (() => {
  let d = ''
  for (let i = 0; i < 16; i++) {
    const l = ent2(6, 96)
    d += `M${f1(l * ent2(-0.2, 0.2))} ${-Math.round(l)}h.1`
  }
  return `<path id="esp" d="${d}" stroke="#f0fbff" stroke-width="5" stroke-opacity=".8" class="lr"/>`
})()

const DEFS_EVENTO: Record<string, string> = {
  fugaz: '<linearGradient id="calamar"><stop offset="0" stop-color="#8fd8ff"/><stop offset=".55" stop-color="#8f9cf2"/><stop offset="1" stop-color="#c78df0"/></linearGradient>',
  cometa: radial('onda', [[0, '#7fe9ff', 0], [0.4, '#7fe9ff', 0], [0.8, '#9fe4ff', 0.13], [0.92, '#c9a8ff', 0.05], [1, '#c9a8ff', 0]]),
  envio: radial('baliza', [[0, '#ffd9cc', 0.9], [0.12, '#ff7a5c', 0.5], [0.42, '#f2452e', 0.13], [1, '#f2452e', 0]]),
  compacta: DEFS_RAFAGA,
  rayo: ESPUMA + DEFS_RAFAGA + radial('alarma', [[0, '#ff6a4d', 0.6], [0.3, '#f2321c', 0.3], [0.65, '#d8210f', 0.08], [1, '#d8210f', 0]]) + '<linearGradient id="chorro" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-90"><stop offset="0" stop-color="#f4fdff" stop-opacity=".95"/><stop offset=".5" stop-color="#cfefff" stop-opacity=".45"/><stop offset="1" stop-color="#a9dcf5" stop-opacity="0"/></linearGradient>',
}

// Cada final de animación cuesta un repintado: las de un evento comparten inicio y duración, y el escalonado va en los keyframes.
const D_EV = 2.8
const escalon = (clase: string, pasos: [number, string][]) => `.${clase}{opacity:0;animation:${clase} ${D_EV}s linear 1 both}@keyframes ${clase}{${pasos.map(([seg, d], i) => `${i === 0 && seg > 0 ? '0%,' : ''}${f1(Math.min(100, (seg / D_EV) * 100))}%${i === pasos.length - 1 && seg < D_EV ? ',100%' : ''}{${d}}`).join('')}}`
const escalones = (clase: string, inicios: number[], dura: number, pasos: [number, string][]) => inicios.map((ini, i) => escalon(`${clase}${i}`, pasos.map(([q, d]) => [ini + dura * q, d]))).join('')

const CSS_EVENTO: Record<string, string> = {
  fugaz:
    '.cq{opacity:0;animation:cq 2.6s linear 1 both}@keyframes cq{0%{opacity:0;transform:translate(-40px,652px)rotate(-22deg)scale(1.15,.85);animation-timing-function:cubic-bezier(.1,.75,.35,1)}5%{opacity:1}28%{opacity:1;transform:translate(118px,584px)rotate(-24deg)scale(.95,1.05);animation-timing-function:cubic-bezier(.1,.75,.35,1)}54%{opacity:1;transform:translate(258px,506px)rotate(-31deg)scale(.82,.9);animation-timing-function:cubic-bezier(.1,.75,.35,1)}78%{opacity:.8;transform:translate(368px,424px)rotate(-38deg)scale(.6,.66);animation-timing-function:cubic-bezier(.1,.75,.35,1)}100%{opacity:0;transform:translate(448px,352px)rotate(-42deg)scale(.4)}}',
  cometa:
    `.on{transform-origin:${SX}px ${SY}px}` +
    escalones('on', Array.from({ length: ANILLOS }, (_, i) => 0.05 + i * 0.17), 1.8, [[0, 'opacity:0;transform:scale(.95)'], [0.22, 'opacity:1'], [0.55, 'opacity:.8'], [1, 'opacity:0;transform:scale(1.04)']]) +
    escalon('of', [[0, 'opacity:0;transform:scale(.08);animation-timing-function:ease-out'], [0.2, 'opacity:1;transform:scale(.34)'], [0.7, 'opacity:.7;transform:scale(.74)'], [2, 'opacity:0;transform:scale(1.02)']]),
  envio:
    escalon('bo', [[0, 'opacity:0;transform:translate(0,0)'], [0.03, 'opacity:1;animation-timing-function:cubic-bezier(.5,0,.8,.6)'], [0.8, 'transform:translate(9px,-62px)rotate(7deg)'], [1.55, 'transform:translate(-5px,-196px)rotate(-6deg)'], [2.25, 'opacity:1;transform:translate(7px,-356px)rotate(5deg)'], [2.7, 'opacity:1;transform:translate(0,-476px)']]) +
    '.pp{animation:pp 2.8s linear 1 both}@keyframes pp{0%,1%{opacity:1;transform:none}2%,86%{opacity:0;transform:translateY(12px)scale(.4)}100%{opacity:1;transform:none}}' +
    '.bz{animation:bz .32s ease-in-out infinite alternate}@keyframes bz{from{opacity:.35}to{opacity:1}}' +
    escalones('be', [0.8, 1.2, 1.5, 1.8, 2], 0.8, [[0, 'opacity:0;transform:translateY(12px)scale(.5)'], [0.25, 'opacity:.8'], [1, 'opacity:0;transform:translateY(-34px)scale(1.1)']]),
  compacta:
    escalones('la', [0.24, 0.12, 0], 1.7, [[0, 'opacity:0;transform:none'], [0.01, 'opacity:1;animation-timing-function:cubic-bezier(.45,0,.85,.7)'], [1, 'opacity:1;transform:translate(var(--x),var(--y))rotate(var(--g))'], [1.3, 'opacity:1'], [1.5, 'opacity:0;transform:translate(var(--x),var(--y))rotate(var(--g))']]) +
    '.pl{animation:pl 2.8s linear 1 both}@keyframes pl{0%{opacity:1}1%,84%{opacity:0;transform:translateY(-5px)}100%{opacity:1;transform:none}}' +
    escalones('bb', [0.05, 0.31, 0.57], 1.9, [[0, 'opacity:0;transform:translateY(34px)scale(.5)'], [0.14, 'opacity:1'], [0.6, 'opacity:.7'], [1, 'opacity:0;transform:translateY(-250px)scale(1.2)']]) +
    '.sc{animation:sc 2.8s ease-in-out 1 both}@keyframes sc{0%,100%{transform:none}22%{transform:translateY(-34px)}48%{transform:translateY(-14px)}66%{transform:translateY(-20px)}}',
  rayo:
    '.sr{animation:sr 2.8s linear 1 both}@keyframes sr{0%,43%,100%{transform:none}3%{transform:translate(7px,-3px)rotate(1.8deg)}8%{transform:translate(-6px,3px)rotate(-1.6deg)}13%{transform:translate(5px,2px)rotate(1.2deg)}19%{transform:translate(-4px,-2px)rotate(-.9deg)}26%{transform:translate(2px,1px)rotate(.5deg)}34%{transform:translate(-1px,0)rotate(-.2deg)}}' +
    '.fk{animation:fk 2.8s linear 1 both}@keyframes fk{0%,100%{opacity:1}4%{opacity:.15}9%{opacity:.85}14%{opacity:.1}30%{opacity:.2}35%{opacity:.7}40%,62%{opacity:.25}84%{opacity:1}}' +
    '.ra{opacity:0;animation:ra 2.8s ease-in-out 1 both}@keyframes ra{0%,25%,52%,100%{opacity:0}9%,16%,35%,43%,61%,78%{opacity:1}}' +
    escalon('jt', [[0, 'opacity:0;transform:scaleY(.1)'], [0.12, 'opacity:1;transform:scaleY(1.08)'], [0.35, 'transform:scaleY(.86)'], [0.6, 'transform:scaleY(1.04)'], [0.87, 'transform:scaleY(.8)'], [1.2, 'opacity:.9;transform:scaleY(.92)'], [1.6, 'opacity:.6;transform:scaleY(.6)'], [2.3, 'opacity:0;transform:scaleY(.15)']]) +
    [0, 0.35].map((ini, i) => escalon(`jb${i}`, [0, 1].flatMap((n): [number, string][] => [[ini + n * 1.1, 'opacity:0;transform:scale(.45)'], [ini + n * 1.1 + 0.2, 'opacity:.95'], [ini + n * 1.1 + 1, 'opacity:0;transform:translateY(-52px)scale(1.25)']]))).join('') +
    escalones('be', [0.12, 0.52, 0.92], 1.2, [[0, 'opacity:0;transform:translateY(30px)scale(.5)'], [0.2, 'opacity:.9'], [1, 'opacity:0;transform:translateY(-120px)scale(1.2)']]),
}
const SENAL = {
  aprueba: ['#7dffb0', '0%,100%{opacity:0}10%,42%{opacity:1}56%{opacity:.35}68%,86%{opacity:1}'],
  reprueba: ['#ff5a48', '0%,22%,44%,100%{opacity:0}6%,18%,28%,40%,52%,84%{opacity:1}'],
} as const

// Clawd pilotea dentro de la burbuja: va y viene entre la consola y la palanca.
const U = 3.3
const REPOSO: P = [5, 31]
const D_TAREA = 7
const TAREA = recorrido('kt', [[0, 5, 31, -1], [0.05, 5, 31, -1], [0.09, -1, 31, -1], [0.46, -1, 31, -1], [0.5, -1, 31, 1], [0.6, 10, 31, 1], [0.86, 10, 31, 1], [0.9, 10, 31, -1], [0.95, 5, 31, -1], [1, 5, 31, -1]], D_TAREA)

function pilotar(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  reglas.push(CLAWD_CSS)
  const retraso = retrasoEvento(s, ahoraMs)
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') return `<g class="kxh" style="animation-delay:${retraso()}">${html}</g><g transform="translate(0 -30)">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:${retraso(0.2)}"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
    return ev === 'rayo' ? `<g class="kxr" style="animation-delay:${retraso(0.1)}">${html}</g>` : html
  }
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const vuelta = !enTarea(s) && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), REPOSO, s.tareaMs, ahoraMs) : null
  if (enTarea(s)) {
    reglas.push(TAREA.css, `[class^=kt]{animation-delay:${retrasoTarea(s, ahoraMs)}}`, CSS_RESPIRA)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/><g class="kto"><use href="#ko"/></g></g>`
    return `<g transform="translate(${REPOSO[0]} ${REPOSO[1]})"><g class="kt">${evento(escala(U, cuerpo))}</g></g>`
  }
  if (vuelta && t < vuelta.dur) {
    reglas.push(vuelta.css)
    const rumbo = Math.sign(REPOSO[0] - TAREA.lugar(faseAlParar(s, D_TAREA))[0]) || -1
    return figura(REPOSO, evento(escala(U, sprite({ anda: vuelta.restante, mira: rumbo }))), 'kv')
  }
  const acuesta = enCurso(s.inactivoMs, ahoraMs, 900)
  if (acuesta) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
  const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="-1"/></g>`
  reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
  const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
  const patas = s.inactivo && !acuesta ? '' : '<use href="#k1"/>'
  return figura(REPOSO, evento(escala(U, patas + respira + (s.espera ? GLOBO : '') + (s.inactivo ? `<g transform="translate(-6.5 3)scale(.75)">${zetas(-((ahoraMs - s.inactivoMs) / 1000))}</g>` : ''))))
}

// Frasco con el plancton ya recogido.
const FRASCO = '<path d="M18.5 3h5.5v7h-5.5z" fill="#8ff2ff" fill-opacity=".28"/><path d="M18.5 5.5h5.5v4.5h-5.5z" fill="#5fe0f5" fill-opacity=".5"/><path d="M19.5 7h.1M21.5 8.5h.1M22.8 6.8h.1M20.6 9h.1" stroke="#eaffff" stroke-width=".9" class="lr"/><path d="M18 2h6.5v1.5h-6.5z" fill="#8398a5"/>'
// Ayudantes: buzos de escafandra que trabajan en el batiscafo; uno friega el casco, otro suelda la aleta y otro junta plancton.
const UA = 2.5
const SALIDA = 1680 - SX
const CUERDAS = '<path d="M104 0V166M154 0V166" stroke="#8fa5b2" stroke-width="1.6"/>'
const TABLA = '<path d="M104 140H154" stroke="#8fa5b2" stroke-width="1.4"/><path d="M88 165H164V171H88Z" fill="url(#acero)"/><path d="M88 171H164V174H88Z" fill="#2c3d4a"/>'
const DEFS_BUZO =
  '<g id="yh"><path d="M15.6 1Q18.8.4 18.8 2.6V7.8H15.6Z" fill="url(#casq)"/><path d="M.7 7.8V3.4C.9-1 4-3.2 8.5-3.2S16.1-1 16.3 3.4V7.8Z" fill="url(#vidrio)" stroke="#c9e2ea" stroke-opacity=".6" stroke-width=".4"/><path d="M2 3.2C2.2.4 3.8-1.3 6-1.9C4.4-.6 3.4 1 3.2 3.4C3 4 2 4 2 3.2Z" fill="#fff" fill-opacity=".5"/><path d="M.3 7.2H16.7V8.5H.3Z" fill="#d9952c"/><path d="M6.7-3.9H10.3V-3H6.7Z" fill="#d9952c"/></g>' +
  '<path id="ye" d="M-12.5 16.8a1.5 1.5 0 1 1 .1 0M-10.6 17.8a1.3 1.3 0 1 1 .1 0M-4 12.6a1.3 1.3 0 1 1 .1 0M-2.2 11.8a1 1 0 1 1 .1 0" fill="#e9fbff" fill-opacity=".85"/>'
const TAREAS: Tarea[] = [
  {
    sitio: [2, -69], ciclo: 2.4,
    mano: '<g id="yt0"><use href="#yh"/><path d="M1.5 5L-8 11.6" stroke="#c79a5b" stroke-width="1" class="lr"/><path d="M-11.9 13.1L-5.7 9.1L-4.8 10.5L-11 14.5Z" fill="#30434f"/><path d="M-11 14.5L-4.8 10.5L-3.9 11.9L-10.1 15.9Z" fill="#e8d9a8"/></g>',
    css: '.yb0{transform-origin:8.5px 10px;animation-name:yb0}@keyframes yb0{0%,50%,100%{transform:none}25%,75%{transform:translate(-1.6px,1px)rotate(-5deg)}}.ye{animation:ye 2.4s ease-out infinite}@keyframes ye{0%{opacity:0;transform:translateY(2px)}30%{opacity:.9}100%{opacity:0;transform:translate(1px,-15px)}}',
    faena: '<use href="#ye"/><use href="#ye" transform="translate(1.6 2.2)scale(.8)"/>',
    efecto: '<g class="ye"><path d="M-11 9h.1M-6 6h.1M-9 4h.1" stroke="#dff6ff" stroke-width="1.6" class="lr"/></g>',
  },
  {
    sitio: [165, -35], ciclo: 3,
    mano: '<g id="yt1"><use href="#yh"/><path d="M2 5L-3 4.4L-6 6.4" fill="none" stroke="#30434f" stroke-width="1.5" stroke-linejoin="round"/><path d="M-3.4 3.6L-6.9 6L-6.2 7L-2.6 5.2Z" fill="#d9952c"/></g>',
    css: '.yb1{transform-origin:8.5px 10px;animation-name:yb1}@keyframes yb1{0%,100%{transform:none}50%{transform:translateX(-.8px)rotate(-4deg)}}.yf{animation:yf .3s steps(1) infinite}@keyframes yf{0%{opacity:1}35%{opacity:.45}60%{opacity:.9}80%{opacity:.3}}',
    faena: '',
    efecto: '<g class="yf"><circle cx="-7.5" cy="7" r="17" fill="url(#foco)"/><path d="M-7.5 7L-12 4M-7.5 7L-12.6 8.6M-7.5 7L-10 12M-7.5 7L-5.5 12.4M-7.5 7L-8.5 2" stroke="#fff3c4" stroke-width=".5" class="lr"/><circle cx="-7.5" cy="7" r="1.9" fill="#fff"/></g>',
  },
  {
    sitio: [134, 165], ciclo: 3.6, espejo: true,
    carga: FRASCO, 
    mano: '<g id="yt2"><use href="#yh"/><path d="M1.5 5L-9 1" stroke="#c79a5b" stroke-width=".9" class="lr"/><path d="M-9-2.5C-13-2.5-19 1-20.5 4.5C-17 6-11 6-9 4.5Z" fill="#a9dbe8" fill-opacity=".34"/><path d="M-9-2.5L-20.5 4.5M-9 0L-19 5M-9 2.5L-15 5.4M-12-1.8L-11 5.3M-15-.2L-14 5.4" stroke="#d6f0f5" stroke-opacity=".6" stroke-width=".25"/><ellipse cx="-9" cy="1" rx="1" ry="3.7" fill="none" stroke="#c9d6dd" stroke-width=".7"/></g>',
    css: '.yb2{transform-origin:8.5px 10px;animation-name:yb2}@keyframes yb2{0%,100%{transform:none}35%{transform:rotate(7deg)}70%{transform:translateX(-1px)rotate(-8deg)}}',
    faena: FRASCO,
    efecto: '<path d="M-14 1h.1M-20-4h.1M-24 3h.1M-17 7.5h.1M-26-3h.1M-11-6h.1" stroke="#8ff2ff" stroke-width="1" class="lr"/><path d="M-14 1h.1M-24 3h.1M-20-4h.1" stroke="#8ff2ff" stroke-opacity=".3" stroke-width="2.6" class="lr"/>',
  },
]
function ayudantes(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  const html = cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, ev === 'cometa' || ev === 'envio' ? retrasoEvento(s, ahoraMs)(0.1) : '')
  if (html) reglas.push(`.ye{animation-delay:${enFase(ahoraMs, 2.4)}}.yf{animation-delay:${enFase(ahoraMs, 0.3)}}`)
  const D = 9000
  const [antes, hay] = [s.ayudantesAntes > 2, s.ayudantes > 2]
  const mueve = antes !== hay && enCurso(s.ayudantesMs, ahoraMs, D)
  // Recogido queda oculto detrás del casco: las cuerdas se acortan a la par que sube la tabla.
  const reloj = `${D}ms ease-in-out -${Math.round(transcurrido(s.ayudantesMs, ahoraMs))}ms both`
  const tramo = (arriba: string) => (hay ? `0%{transform:${arriba}}16%,100%{transform:none}` : `0%,80%{transform:none}100%{transform:${arriba}}`)
  if (mueve) reglas.push(`.yd{animation:yd ${reloj}}@keyframes yd{${tramo('translateY(-166px)')}}.yg{animation:yg ${reloj}}@keyframes yg{${tramo('scaleY(0)')}}`)
  const [tabla, cuerdas] = hay ? ['', ''] : [' style="transform:translateY(-166px)"', ' style="transform:scaleY(0)"']
  return { html, andamio: hay || mueve ? `<g class="yg"${cuerdas}>${CUERDAS}</g><g class="yd"${tabla}>${TABLA}</g>` : '' }
}

// Roseta de muestreo que cuelga del cable de la nave de superficie: dos cilindros de vidrio llenos hasta el valor de cada medida.
const ROSETA = (() => {
    const tapa = (x: number, y: number, s: 1 | -1) => `<path d="M${x - 9} ${y - 9 * s}h18v${-4 * s}h-18z" fill="#8a5a1e"/><path d="M${x - 21} ${y}q21 5 42 0l-4 ${-9 * s}q-17 4-34 0z" fill="url(#casq)"/>`
  const placa = (x: number) => `<path d="M${x - 45} 126h90q4 0 4 4v32q0 4-4 4h-90q-4 0-4-4v-32q0-4 4-4z" fill="url(#placa)"/><path d="M${x - 45} 126h90q4 0 4 4v1.5q0-4-4-4h-90q-4 0-4 4V130q0-4 4-4z" fill="#ffe9a8" fill-opacity=".7"/><path d="M${x - 44} 131.5a1.6 1.6 0 1 0 .1 0zM${x + 44} 131.5a1.6 1.6 0 1 0 .1 0z" fill="#5b3512"/>`
  return {
    atras:
      `<path d="M108-1300V-30" stroke="#6d8594" stroke-width="3.6"/><path d="M108-1300V-30" stroke="#263a47" stroke-width="3.6" stroke-dasharray="1.5 4"/>` +
      `<path d="M108-14L22 18M108-14L194 18M108-14V22" stroke="#8398a5" stroke-width="2.2"/><path d="M102-34h12l-2 12h-8z" fill="url(#acero)"/><path d="M108-24a6 6 0 1 0 .1 0zM108-20.5a2.5 2.5 0 1 1-.1 0z" fill-rule="evenodd" fill="#8398a5"/>` +
      `<path d="M8 21A100 12 0 0 1 208 21" fill="none" stroke="#33495a" stroke-width="5"/><g id="bot"><path d="M31 44h15v66h-15z" fill="#22343f"/><path d="M33 44h3v66h-3z" fill="#41586a"/><path d="M32 38h13l1 6h-15zM31 110h15l-1 6h-13z" fill="#6f4a1c"/></g><use href="#bot" x="69"/><use href="#bot" x="139"/><path d="M8 172A100 12 0 0 1 208 172" fill="none" stroke="#2c3d4a" stroke-width="6"/>`,
    delante:
      `<g id="cil">${[57].map(x => `<path d="M${x - 17} 36h34v78h-34z" fill="url(#cristal)"/><path d="M${x + 11} 52h6M${x + 8} 71h9M${x + 11} 90h6" stroke="#e6f7fb" stroke-opacity=".75" stroke-width="1.2"/><path d="M${x - 13} 39h4v72h-4z" fill="#fff" fill-opacity=".4"/>${tapa(x, 36, 1)}${tapa(x, 114, -1)}${placa(x)}`)}</g><use href="#cil" x="102"/>` +
      `<path d="M9 20V172M207 20V172M108 23V180" stroke="#4b5f6e" stroke-width="5"/><path d="M8 20V172M206 20V172M107 23V180" stroke="#a9bcc7" stroke-width="1.6"/>` +
      `<path d="M8 20A100 11 0 0 0 208 20" fill="none" stroke="#5d7483" stroke-width="6"/><path d="M8 19A100 11 0 0 0 208 19" fill="none" stroke="#c9d6dd" stroke-width="1.6"/>` +
      `<path d="M6 172A102 13 0 0 0 210 172" fill="none" stroke="#4b5f6e" stroke-width="8"/><path d="M6 170A102 13 0 0 0 210 170" fill="none" stroke="#a9bcc7" stroke-width="2"/>`,
  }
})()

const K = 2.2
const MASTIL: P = [79.5, -145]
const FARO_TORRE: P = [46, -112]

export function abisal(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const ret = `style="animation-delay:${retraso()}"`
  const reglas: string[] = []
  const pasoL = pasada(s.limiteMs, ahoraMs)
  const antesC = enCurso(s.contextoMs, ahoraMs) ? s.contextoAntes : s.contexto
  const antesL = enCurso(s.limiteMs, ahoraMs) ? s.limiteAntes : s.limite

  // Bajar es mover el mundo hacia arriba: cada plano sube según su distancia.
  const [c, cA] = [unidad(s.contexto, 3), unidad(antesC, 3)]
  const [z, zA] = [alzada(c), alzada(cA)]
  const muestras = muestreada(s.contextoMs, ahoraMs)
  const baja = (clase: string, f: (p: number) => string) => muestras(clase, f, 8)
  const planos = new Set<number>()
  const mundo = (k: number, html: string) => {
    if (html === '') return ''
    if (z !== zA && !planos.has(k)) reglas.push(baja(`w${k}`, p => `transform:translateY(${f1((alzada(mezcla(cA, c, p)) * k) / 100)}px)`))
    planos.add(k)
    return `<g class="w${k}" style="transform:translateY(${f1((z * k) / 100)}px)">${html}</g>`
  }
  const seVe = (y0: number, y1: number, k = 100) => y0 + (Math.min(z, zA) * k) / 100 < 1000 && y1 + (Math.max(z, zA) * k) / 100 > 0
  // Lo que está fijo al batiscafo y toca el mundo (la luz sobre la roca) se funde en un viaje, porque el mundo pasa de largo.
  const viaja = z !== zA
  if (viaja) reglas.push(baja('va', p => `opacity:${f1(Math.max(0, 1 - p * 7))}`), baja('vl', p => `opacity:${f1(Math.max(0, p * 7 - 6))}`))
  const lejos = Math.abs(z - zA) > 700
  const alLlegar = (f: (zz: number, id: string) => string) => (viaja ? `${lejos ? '' : `<g class="va" opacity="0">${f(zA, 'a')}</g>`}<g class="vl">${f(z, 'l')}</g>` : f(z, 'l'))
  const plano = (p: Pano) => TROZOS.filter(q => q.p === p && seVe(q.y, q.y + TESELA * p.e, p.k)).map(trozo).join('')
  const zona = (y0: number, y1: number, html: string) => (seVe(y0, y1) ? html : '')
  const queda = (y0: number, y1: number) => [z, zA].some(q => y0 + q < 1000 && y1 + q > 0)
  const conRepisa = (y0: number, y1: number, [base, detalle, cierra, plantas]: readonly string[]) => zona(y0, y1, base! + (queda(y0, y1) ? detalle : '') + cierra! + (seVe(y0, y0 + 170) ? plantas : '') + '</g>')

  const calma = (espera: boolean, quieto: boolean) => (espera ? 0.45 : quieto ? 0.4 : 1)
  const luzA = calma(s.espera, s.inactivo)
  const luz0 = calma(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (luzA !== luz0) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xq', `opacity:${luz0}`))
  const conCalma = (html: string) => (html === '' || (luzA === 1 && luz0 === 1) ? html : `<g class="xq" opacity="${luzA}">${html}</g>`)

  const [w0, w1] = [s.trabajoAntes, s.trabajando ? 1 : 0]
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('xt', `opacity:${w0.toFixed(3)}`))
  const alTrabajar = (html: string) => (s.trabajando || hayTrabajo ? `<g class="xt" opacity="${w1}">${html}</g>` : '')

  // La batería: focos, cabina, ojo de buey y celdas dependen de lo que queda.
  const [bat, batA] = [1 - unidad(s.limite, 0), 1 - unidad(antesL, 0)]
  const cambiaL = bat !== batA
  const enLimite = (clase: string, valor: (b: number) => string) => {
    if (cambiaL) reglas.push(pasoL(clase, valor(batA)))
    return `class="${clase}" style="${valor(bat)}"`
  }
  const potencia = (b: number) => (b <= 0 ? 0 : 0.18 + 0.82 * b ** 0.7)
  const o2 = (v: number) => +v.toFixed(3)
  const aViva = enLimite('cv', b => `opacity:${o2(b ** 0.6)}`)
  const aOscura = enLimite('cd', b => `opacity:${o2(1 - b ** 0.6)}`)
  const aHaz = (clase: string, l0: number, a0: number) => enLimite(clase, b => `transform:scale(${o2(l0 + (1 - l0) * potencia(b))},${o2(a0 + (1 - a0) * potencia(b))});opacity:${o2(potencia(b))}`)
  const hayLuz = bat > 0 || batA > 0
  const penumbra = (cc: number, b: number) => 0.12 + 0.72 * cc * (1 - 0.75 * potencia(b))
  const [pen, penA] = [penumbra(c, bat), penumbra(cA, batA)]
  if (pen !== penA) reglas.push(pasada(Math.max(s.contextoMs, s.limiteMs), ahoraMs)('pe', `opacity:${o2(penA)}`))
  const barrasCelda = (color: string) =>
    Array.from({ length: 5 }, (_, i) => {
      const k = (b: number) => Math.min(1, Math.max(0, b * 5 - i))
      if (k(bat) === 0 && k(batA) === 0) return ''
      const cambia = k(bat) !== k(batA)
      return `<g transform="translate(${16 + i * 18} 70)"><path${cambia ? ` class="ce${i}"` : ''} style="transform:scaleX(${o2(k(bat))})" d="M0 0h12v7H0z" fill="${color}"/></g>`
    }).join('')
  if (cambiaL) for (let i = 0; i < 5; i++) reglas.push(pasoL(`ce${i}`, `transform:scaleX(${o2(Math.min(1, Math.max(0, batA * 5 - i)))})`))
  const baja5 = (b: number) => b < 0.21
  const celdas = baja5(bat) === baja5(batA) ? barrasCelda(baja5(bat) ? '#ff7a4d' : '#7ff2cf') : `<g ${enLimite('cg', b => `opacity:${+!baja5(b)}`)}>${barrasCelda('#7ff2cf')}</g><g ${enLimite('cr', b => `opacity:${+baja5(b)}`)}>${barrasCelda('#ff7a4d')}</g>`

  const bucle = (clase: string, D: number, k: number, extra: number, html: string, alterna = true) => `<g class="${clase}" style="${fase(D, k, extra, alterna ? 2 : 1)}">${html}</g>`
  const en = (x: number, y: number, giro: number, e: number, html: string) => `<g transform="translate(${x} ${y})${giro ? `rotate(${giro})` : ''}${e === 1 ? '' : `scale(${e})`}">${html}</g>`
  const medusita = (id: string, x: number, y: number, e: number, giro: number, extra: number) => en(x, y, giro, e, bucle('md', 17, 1.3, extra, bucle('mp', 5.2, 1.6, extra, `<use href="#${id}"/>`)))

  const compacta = ev === 'compacta'
  const falla = ev === 'rayo'
  const vuela = ev === 'envio'
  const nave = (html: string) => `<g transform="translate(${SX} ${SY})">${compacta ? `<g class="sc" ${ret}>` : falla ? `<g class="sr" ${ret}>` : '<g>'}<g class="su" style="transform:rotate(-2deg);${fase(15, 1.6, 0, 2)}">${html}</g></g></g>`
  const parpadea = (html: string) => (falla ? `<g class="fk" ${ret}>${html}</g>` : html)

  // El foco de abajo topa con la primera repisa o con el fondo.
  const topa = (zz: number) => Math.min(...[-1474, -896, -258, 756].map(y => y + zz - SY - 76).filter(d => d > 24), 2000)
  const [corto, largo] = [topa(z) < 560, topa(z)]
  const corte = (zz: number) => { const q = Math.min(1, topa(zz) / 570); return `transform:scale(${o2(q)},${o2(0.3 + 0.7 * q)})` }
  const hazB = (zz: number) => (topa(zz) < 560 ? `<g ${enLimite('hd', b => `transform:scale(1,${o2(0.3 + 0.7 * potencia(b))});opacity:${o2(potencia(b))}`)}>${HAZ_D}</g>` : `<g ${aHaz('hb', 0.26, 0.22)}>${HAZ_B}</g>`)
  const mismoHaz = topa(z) < 560 === topa(zA) < 560
  if (viaja) reglas.push(baja('hs', p => corte(alzada(mezcla(cA, c, p)))))
  if (viaja && !mismoHaz) reglas.push(pasada(s.contextoMs, ahoraMs)('hv', 'opacity:1'), pasada(s.contextoMs, ahoraMs)('hw', 'opacity:0'))
  const foco2 = `<g class="hs" style="${corte(z)}">${viaja && !mismoHaz ? `<g class="hv" opacity="0">${hazB(zA)}</g><g class="hw">${hazB(z)}</g>` : hazB(z)}</g>`
  const haces = hayLuz
    ? nave(
        conCalma(
          parpadea(
            `<g transform="translate(-114 -61)rotate(152)">${bucle('vb', 14, K, 0, `<g ${aHaz('ha', 0.25, 0.24)}>${HAZ_A}${alTrabajar(bucle('mo', 9, K, 0, MOTAS))}</g>`)}</g>` +
              alTrabajar(`<g transform="translate(-85 -77)rotate(138)">${bucle('vb', 11, K, 4, `<g ${aHaz('hc', 0.25, 0.24)}>${HAZ_C}</g>`)}</g>`) +
              `<g transform="translate(-2 76)rotate(92)">${foco2}</g>`,
          ),
        ),
      )
    : ''
  const foco = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})"><g ${enLimite('fo', b => `transform:scale(${o2(0.35 + 0.65 * potencia(b))});opacity:${o2(potencia(b))}`)}><circle r="${r}" fill="url(#foco)"/></g></g>`

  const conLuz = (html: string) => (hayLuz ? conCalma(parpadea(`<g ${enLimite('cl', b => `opacity:${o2(potencia(b))}`)}>${html}</g>`)) : '')
  // Mancha de luz donde llega el foco: sobre la repisa o sobre el sedimento.
  const mancha = (zz: number, id: string) => {
    const d = topa(zz)
    if (d >= 560) return ''
    const y = SY + 76 + d - zz
    const i = REP.findIndex(q => Math.abs(q.y - y) < 12)
    const [cx, cy] = i < 0 ? [SX - 14, y + 10] : [SX - 12 - RX, 2]
    const luz = `<radialGradient id="ch${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${cx / 2} ${Math.round(cy / 2)})scale(${Math.round(35 + d * 0.16)} ${Math.round(13 + d * 0.045)})"><stop offset="0" stop-color="#e6f8ff" stop-opacity=".62"/><stop offset=".45" stop-color="#a9dcf5" stop-opacity=".3"/><stop offset="1" stop-color="#6fb8e6" stop-opacity="0"/></radialGradient>`
    return i < 0
      ? `${luz}<g transform="scale(2)" fill="url(#ch${id})"><use href="#fondo"/><use href="#fondol"/></g>`
      : `${luz}<g transform="translate(${RX} ${REP[i]!.y})scale(2)" fill="url(#ch${id})"><use href="#rl${REP[i]!.f}"/><use href="#rb${REP[i]!.f}"/></g>`
  }
  const charco = conLuz(viaja && Math.round(topa(z) - z) === Math.round(topa(zA) - zA) ? mancha(z, 'l') : alLlegar(mancha))

  const lampara = conLuz(alLlegar((zz, id) => luzMuro(`lp${id}`, -1, 1440, SY + 20 - zz, 360, '#c9ecff', 0.5)))

  const hayMedusas = seVe(-1120, -270)
  const conMedusas = queda(lejos ? -740 : -1060, -270)
  const fauna =
    zona(-2100, -1720, `<g fill="#3c93b1" opacity=".5">${bucle('pz', 21, K, 3, '<use href="#ba" transform="translate(640 -1915)scale(.62)"/><use href="#ba" transform="translate(790 -1890)rotate(-8)scale(.66 .5)"/>')}</g>${en(262, -1900, 0, 1, bucle('mt', 26, 1.5, 0, `<g transform="rotate(136)">${bucle('al', 6.8, 1.5, 0, manta)}</g>`))}`) +
    zona(-1740, -1560, `<g fill="#2f7f98">${bucle('pz', 16, K, 0, '<use href="#ba" transform="translate(216 -1652)rotate(10)"/><use href="#ba" transform="translate(322 -1626)rotate(16)scale(.84 -.8)"/>')}</g><g fill="#2f7f98">${bucle('pz', 18, K, 7, '<use href="#ba" transform="translate(1268 -1664)rotate(-4)scale(-.7 .66)"/>')}</g>`) +
    conRepisa(-1620, -1080, ARRECIFE) +
    conRepisa(-1030, -510, CORNISA) +
    (hayMedusas
      ? `<g opacity=".5">${bucle('md', 23, 1.3, 9, MEDUSITAS)}</g>` + (conMedusas ? medusita('mb', 352, -1010, 0.34, -14, 5) + medusita('mb', 412, -752, 0.3, 14, 11) + medusita('ma', 268, -664, 1, 9, 0) + medusita('ma', 410, -455, 0.36, -10, 8) : medusita('mini', 268, -664, 2.3, 9, 0) + medusita('mini', 352, -1022, 0.8, -14, 5) + medusita('mini', 412, -762, 0.7, 14, 11))
      : '') +
    conRepisa(-400, 130, JARDIN) +
    zona(-230, -60, `<g fill="#1f5077">${bucle('pz', 19, K, 5, LINTERNAS)}</g>`) +
    zona(10, 270, `${en(0, 0, 0, 1, bucle('md', 21, 1.3, 4, SIFON))}`) +
    zona(30, 260, en(1542, 138, 0, 0.92, bucle('md', 19, 1.3, 13, `<g class="ti" style="${fase(6.4, 1, 0, 2)}"><circle cx="-67" cy="-47" r="80" fill="url(#cian)" fill-opacity=".55"/></g>${RAPE_SVG}`)))
  const titila = (html: string, D: number, extra: number) => bucle('ti', D, 1.4, extra, html)
  const fondo =
    zona(500, 1300, SUELO) +
    zona(200, 1000, HUMOS.map((h, i) => `<g transform="translate(${BOCAS[i]![0]} ${BOCAS[i]![1]})">${bucle('hu', 12 + i * 3, 1.5, i * 4, h)}</g>`).join('') + CALOR + FUMAROLAS + titila(BRASAS, 5.6, 1)) +
    zona(100, 1000, NAUFRAGIO + titila(COLONIA[0]!, 7.4, 0) + titila(COLONIA[1]!, 9.8, 3))

  const calamar = ev === 'fugaz' ? `<g class="cq" ${ret}>${CALAMAR}</g>` : ''
  const oleada = ev === 'cometa' ? `<g transform="translate(${SX} ${SY})"><g class="of" ${ret}><circle r="1240" fill="url(#onda)"/></g></g>${OLEADA.map((g, i) => `<g class="on on${i}" ${ret}>${g}</g>`).join('')}` : ''
  // Las pesas caen hasta la repisa o el fondo que haya debajo; si no hay nada, salen de la escena.
  const caida = compacta ? `<g transform="translate(${SX} ${SY})">${LASTRE.map((p, i) => `<g class="la${i}" style="--x:${[-16, 12, -5][i]}px;--y:${corto ? Math.round(largo + 2 - i * 5) : 640}px;--g:${corto ? [-8, 6, 13][i] : [-38, 52, 24][i]}deg;transform-origin:46px ${86 + i * 6}px;animation-delay:${retraso()}">${p}</g>`).join('')}</g>` : ''

  const senal = ev === 'aprueba' || ev === 'reprueba' ? SENAL[ev] : null
  if (senal) reglas.push(`.sl{opacity:0;animation:sl 2.6s ease-out 1 both}@keyframes sl{${senal[1]}}`)
  const vidrio = (color: string) => `<path d="M-3.5-5h7l.8 9h-8.6z" fill="${color}"/>`
  const luzSenal = senal ? `<g transform="translate(${MASTIL[0]} ${MASTIL[1]})"><g class="sl" ${ret}><circle r="130" fill="url(#senal)"/>${vidrio(senal[0])}<circle r="2.6" fill="#fff"/></g></g>` : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${FARO_TORRE[0]} ${FARO_TORRE[1]})`, 200, `<path transform="translate(${-FARO_TORRE[0]} ${-FARO_TORRE[1]})" d="${TORRE}M-44-56C-24-70 6-74 34-71C62-68 90-54 110-38C70-52 10-56-44-56Z" fill="${AMBAR}" fill-opacity=".34"/><path d="M-13 3C-13-10-7-15 0-15C7-15 13-10 13 3Z" fill="${AMBAR}"/><path d="M-6 1C-6-6-3-10 0-10C3-10 6-6 6 1Z" fill="#fff0cc"/>`)

  const reposaBoya = vuela ? `<g class="pp" ${ret}>${BOYA}</g>` : BOYA
  const reposaLastre = compacta ? `<g class="pl" ${ret}>${PESAS}</g>` : PESAS
  const consola = `<g ${aViva}><path d="M-46 23L-30 17L-28 22L-44 29Z" fill="#7ff2cf" fill-opacity=".85"/>${alTrabajar(`<g class="ti" style="${fase(1.4, 1, 0, 2)}"><path d="M-46 23L-30 17L-28 22L-44 29Z" fill="#eafff8"/></g>`)}</g><path d="M-41 33l4-1.6l1 3l-4 1.6zM-34 30l4-1.6l1 3l-4 1.6z" fill="#ffb25e"/>`
  const ayuda = s.clawd ? ayudantes(s, ahoraMs, ev, reglas) : { html: '', andamio: '' }
  const batiscafo = nave(
    (falla ? `<g class="ra" ${ret}><circle cx="-10" r="300" fill="url(#alarma)"/></g>` : '') +
    ayuda.andamio + apretar(submarino({
      helice: `<g class="gi" style="${fase(3.2, 5)}"><path d="${PALA}" fill="#8fa5b2"/><path d="${PALA}" transform="rotate(120)" fill="#5f7482"/><path d="${PALA}" transform="rotate(240)" fill="#768c99"/><circle r="5" fill="#c2d0d8"/></g>`,
      boya: reposaBoya,
      lastre: reposaLastre,
      sombra: html => `<g class="pe" opacity="${o2(pen)}" fill="url(#pen)">${html}</g>`,
      viva: html => conCalma(parpadea(`<g ${aViva}>${html}</g>`)),
      oscura: html => `<g ${aOscura}>${html}</g>`,
      celdas,
      consola,
      piloto: s.clawd ? pilotar(s, ahoraMs, ev, reglas) : '',
      brazo: [`<g class="b1" style="${fase(11, 2.6, 0, 2)}">`, `<g class="b2" style="${fase(7, 2.6, 0, 2)}">`],
      alarma: falla ? `<g class="ra" ${ret}><circle r="60" fill="#ff3a22" fill-opacity=".38"/></g>` : '',
    })) +
      (hayLuz ? conCalma(parpadea(foco(-114, -61, 110) + foco(-2, 76, 66) + alTrabajar(foco(-85, -77, 70)))) : '') +
      (falla ? `<g class="ra" ${ret}><circle cx="-10" r="270" fill="url(#alarma)" fill-opacity=".3"/><circle cx="52" cy="-8" r="16" fill="#ff4a30" fill-opacity=".8"/></g><g transform="translate(-16 -66)rotate(-9)"><g class="jt" ${ret}>${CHORRO}</g>${[1, -1].map((e, i) => `<g class="jb${i}" ${ret}><use href="#esp" transform="scale(${e} 1)"/></g>`).join('')}</g>${RAFAGA.map((b, i) => `<g transform="translate(${-30 + i * 6} -190)scale(.6)"><g class="be${i}" ${ret}>${b}</g></g>`).join('')}` : '') +
      (compacta ? RAFAGA.map((b, i) => `<g transform="translate(0 74)"><g class="bb${i}" ${ret}>${b}</g></g>`).join('') : '') +
      ayuda.html + luzSenal +
      llamada,
  )
  const suelta = vuela
    ? `<g transform="translate(${SX + 104} ${SY - 66})">${[-34, -104, -178, -262, -338].map((y, i) => `<g transform="translate(${[5, -3, -7, 2, 6][i]} ${y})"><g class="be${i}" ${ret}>${ESTELA[i % 3]}</g></g>`).join('')}<g class="bo" ${ret}><g class="bz" style="animation-delay:${retraso()}"><circle r="95" fill="url(#baliza)"/></g>${BOYA}<circle cy="-24" r="3" fill="#fff"/></g></g>`
    : ''
  const burbujas = ESTELA.map((b, i) => `<g transform="translate(${SX + 188} ${SY - 8})">${bucle('bu', 5.4, K, i * 1.8, b, false)}</g>`)
  const estela = burbujas[0]! + alTrabajar(burbujas[1]! + burbujas[2]!)

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const cilindro = (x: number, i: 0 | 1, v: number | null, antes: number | null, color: string, claro: string) => {
    const sube = (k: number) => `transform:translateY(${f1(82 * (1 - k))}px)`
    const [k, kA] = [unidad(v, 0), unidad(antes, 0)]
    if (k !== kA) reglas.push(pasada(i ? s.limiteMs : s.contextoMs, ahoraMs)(`xr${i}`, sube(kA)))
    return `<g transform="translate(${x} 0)"><path d="M-17 36h34v81h-34z" fill="#061722"/><g clip-path="url(#barra)"><g class="xr${i}" style="${sube(k)}"><path d="M-15 38h30v80h-30z" fill="${color}"/><ellipse cy="38" rx="15" ry="2.6" fill="${claro}"/><path d="M-8 52h.1M5 60h.1M-3 74h.1M9 84h.1M-10 92h.1M2 100h.1M-6 64h.1" stroke="${claro}" stroke-width="2.4" class="lr" stroke-opacity=".75"/></g></g></g>`
  }
  const rotulo = (x: number, i: 0 | 1, etiqueta: string, v: number | null, previo: number | null, funde: boolean) =>
    `<text x="${x}" y="149" class="va${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text x="${x}" y="149" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}<text x="${x}" y="161" class="et">${etiqueta}</text>`
  const indicador = `<g class="ind">${ROSETA.atras}${cilindro(57, 0, s.contexto, antesC, '#4fd6ec', '#c9fbff')}${cilindro(159, 1, s.limite, antesL, '#f59a3c', '#ffe3a8')}${ROSETA.delante}${rotulo(57, 0, etq.contexto, s.contexto, s.contextoTxt, fundeC)}${rotulo(159, 1, etq.limite, s.limite, s.limiteTxt, fundeL)}</g>`

    if (s.clawd && (ev === 'cometa' || vuela)) reglas.push(CSS_FIESTA)
  if (s.clawd && falla) reglas.push(CSS_TROPIEZO)
  const conArrecife = seVe(-1620, -1080) || seVe(-400, 130)
  const conCornisa = seVe(-1030, -510)
  const hayPlantas = [-1620, -1030, -400].some(y => seVe(y, y + 170))
  const defs =
    DEFS +
    NIEVE +
    DEFS_NAVE +
    DEFS_MURO +
    (seVe(-2600, -1050) ? DEFS_ALTO : '') +
    (seVe(30, 1300) || seVe(400, 1300, 55) ? DEFS_BAJO : '') +
    (conArrecife ? DEFS_REPISA[0]![0]! + (queda(-1620, -1080) || queda(-400, 130) ? DEFS_REPISA[0]![1] : '') : '') +
    (conCornisa ? DEFS_REPISA[1]![0]! + (queda(-1030, -510) ? DEFS_REPISA[1]![1] : '') : '') +
    (hayPlantas ? DEFS_ESPONJA : '') +
    (hayMedusas || seVe(10, 270) ? DEFS_MINI : '') +
    (conMedusas ? DEFS_MEDUSAS : '') +
    (hayPlantas || seVe(640, 1000) ? DEFS_CORAL : '') +
    (seVe(-2100, -1560) || seVe(-230, -60) ? DEFS_PEZ : '') +
    (seVe(-2100, -1560) ? DEFS_BANCO : '') +
    (seVe(-230, -60) ? LINTERNA : '') +
    (seVe(200, 1000) ? DEFS_HUMO : '') +
    (seVe(640, 1000) ? DEFS_MATA : '') +
    (s.clawd ? CLAWD_DEFS.replace(/<ellipse id="ksh".*?\/>/, '') + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || vuela ? DEFS_FIESTA : '') : '') +
    (ayuda.html ? DEFS_BUZO : '') +
    (DEFS_EVENTO[ev ?? ''] ?? '') +
    (senal ? radial('senal', [[0, senal[0], 0.75], [0.1, senal[0], 0.42], [0.36, senal[0], 0.13], [1, senal[0], 0]]) : '')
  const cuerpo = `
${mundo(100, `<rect x="-40" y="-2600" width="1680" height="3700" fill="url(#agua)"/>${zona(-2600, -1050, `<g class="ti" style="${fase(18, 1, 0, 2)}"><g fill="url(#rayo)" filter="url(#b14)">${RAYOS}</g></g>`)}`)}
${mundo(80, plano(PANOS[0]!))}${bucle('nv', 130, 3, 0, nevada(0.2, 1.7), false)}
${mundo(100, plano(PANOS[1]!) + (queda(-1000, -240) ? luzMuro('vio', 1, 268, -640, 400, '#9a86ff', 0.36) : '') + zona(120, 900, luzMuro('azu', 1, 215, 500, 430, '#4fd0ea', 0.42)) + zona(380, 1000, luzMuro('roj', -1, 1470, 660, 280, '#ff8a45', 0.36)) + lampara)}${mundo(55, zona(400, 1300, LOMA))}
${mundo(100, fondo + fauna + charco)}
${haces}${caida}
${mundo(100, zona(640, 1300, LABIO))}
${calamar}${mundo(112, plano(PANOS[2]!))}${bucle('nv', 92, 3, 40, nevada(0.34, 2.6, ' transform="translate(1600)scale(-1 1)"'), false)}
${alTrabajar(PLANCTON.map((p, i) => bucle('ti', 5 + i * 1.6, 1.3, i * 2, bucle('md', 13, 1.3, i * 5, p))).join(''))}${oleada}${conCalma(`<g ${enLimite('ca', b => `opacity:${o2(0.25 + 0.75 * b)}`)}><circle cx="${SX - 60}" cy="${SY}" r="210" fill="url(#calido)"/></g>`)}
${estela}${batiscafo}${suelta}
${indicador}
</svg>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs><style>
.l0{stroke:#35b9e6;stroke-opacity:.17}.l1{stroke:#6fe0ff;stroke-opacity:.34}.l2{stroke:#eaffff}.fr{fill:none}.fr,.lr{stroke-linecap:round}.su{animation:su ease-in-out infinite alternate}@keyframes su{from{transform:translateY(-5px)rotate(-2.8deg)}to{transform:translateY(6px)rotate(-1.2deg)}}
.vb{animation:vb ease-in-out infinite alternate}@keyframes vb{from{transform:rotate(-3deg)}to{transform:rotate(4deg)}}
.gi{animation:gi linear infinite}@keyframes gi{from{transform:rotate(0)}to{transform:rotate(360deg)}}
.b1{animation:b1 ease-in-out infinite alternate}@keyframes b1{from{transform:rotate(-5deg)}to{transform:rotate(9deg)}}.b2{animation:b2 ease-in-out infinite alternate}@keyframes b2{from{transform:rotate(7deg)}to{transform:rotate(-15deg)}}
.nv{animation:nv linear infinite}@keyframes nv{from{transform:translateY(0)}to{transform:translateY(1000px)}}
.bu{opacity:0;animation:bu linear infinite}@keyframes bu{0%{opacity:0;transform:translateY(16px)scale(.6)}18%{opacity:.9}60%{opacity:.6}100%{opacity:0;transform:translate(10px,-150px)scale(1.1)}}
.md{animation:md ease-in-out infinite alternate}@keyframes md{from{transform:translate(-5px,14px)}to{transform:translate(6px,-16px)}}.mp{animation:mp ease-in-out infinite alternate}@keyframes mp{from{transform:scale(1.05,.95)}to{transform:scale(.94,1.05)}}
.mt{animation:mt ease-in-out infinite alternate}@keyframes mt{from{transform:translate(22px,18px)}to{transform:translate(-20px,-16px)}}.al{animation:al ease-in-out infinite alternate}@keyframes al{from{transform:scaleX(.86)}to{transform:scaleX(1.04)}}
.pz{animation:pz ease-in-out infinite alternate}@keyframes pz{from{transform:translate(16px,5px)}to{transform:translate(-20px,-6px)}}
.ti{animation:ti ease-in-out infinite alternate}@keyframes ti{from{opacity:.45}to{opacity:1}}
.hu{animation:hu ease-in-out infinite alternate}@keyframes hu{from{transform:skewX(-2.5deg)}to{transform:skewX(3deg)}}
.mo{animation:mo ease-in-out infinite alternate}@keyframes mo{from{opacity:.3;transform:translate(-16px,-5px)}to{opacity:1;transform:translate(18px,6px)}}
.et{font:700 9.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:.9px}.va{font:800 21px 'Segoe UI',system-ui,sans-serif}.et,.va{fill:#1d1406;text-anchor:middle}
${CSS_EVENTO[ev ?? ''] ?? ''}${[...new Set(reglas)].join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>${cuerpo}`
}
