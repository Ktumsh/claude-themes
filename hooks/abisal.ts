import { AMBAR, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, enFase, escala, faseAlParar, figura, GLOBO, type P, paseo, recorrido, retrasoTarea, sprite, zetas } from './clawd.ts'

const { r: rnd, n: ent } = azar(20261221)
const f1 = (v: number) => +v.toFixed(1)
const lin = (id: string, attrs: string, paradas: [number, string, number?][]) =>
  `<linearGradient id="${id}" ${attrs}>${paradas.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`
const radial = (id: string, paradas: [number, string, number?][], attrs = '') =>
  `<radialGradient id="${id}" ${attrs}>${paradas.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</radialGradient>`

// El mundo se dibuja como queda en pantalla con el contexto al 100 %; `alzada` es lo que falta por bajar.
const FOSA = 2400
const alzada = (c: number) => FOSA * (1 - c) ** 1.4

// Trazo en coordenadas relativas, con 1/q px de precisión.
const trazo = (q: number) => (p: P[]) => {
  let [a, b] = [0, 0]
  const n = (v: number) => (v < 0 ? String(v) : ` ${v}`)
  return p
    .map(([x, y], i) => {
      const [u, v] = [Math.round(x * q) / q, Math.round(y * q) / q]
      const d = i ? `${i === 1 ? 'l' : ''}${n(f1(u - a))}${n(f1(v - b))}` : `M${u} ${v}`
      ;[a, b] = [u, v]
      return d
    })
    .join('')
}
const apretado = (d: string) => d.replace(/ -/g, '-').replace(/(?<![\d.])0\./g, '.')
const apretar = (html: string) => html.replace(/ d="[^"]+"/g, apretado)
const poli = trazo(10)
const tosco = trazo(1)

function quebrada(ctrl: P[], rug: number, min: number): P[] {
  const parte = (a: P, b: P): P[] => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const l = Math.hypot(dx, dy)
    if (l < min) return [a]
    const k = 0.38 + rnd() * 0.24
    const d = (rnd() - 0.5) * l * rug
    const m: P = [a[0] + dx * k - (dy / l) * d, a[1] + dy * k + (dx / l) * d]
    return [...parte(a, m), ...parte(m, b)]
  }
  return [...ctrl.slice(1).flatMap((b, i) => parte(ctrl[i]!, b)), ctrl.at(-1)!]
}

// Paredes de la fosa: control a mano, quiebres fractales y luz desde arriba en las caras que miran a la superficie.
const pared = (lado: -1 | 1, ctrl: P[], rug: number, min: number) => {
  const borde = lado < 0 ? -60 : 1660
  const pts = quebrada(ctrl.map(([d, y]): P => [lado < 0 ? d : 1600 - d, y]), rug, min)
  let [luz, sombra] = ['', '']
  let tanda: P[] = []
  let signo = 0
  const cierra = () => {
    if (tanda.length > 2 && signo !== 0) {
      const ancho = signo > 0 ? 9 + rnd() * 16 : 16 + rnd() * 26
      const dentro = tanda.map(([x, y], i): P => {
        const k = Math.sin((Math.PI * (i + 0.6)) / (tanda.length + 0.2))
        return [x + lado * ancho * k * (0.5 + rnd() * 0.7), y + signo * ancho * k * (0.7 + rnd() * 0.6)]
      })
      const d = `${tosco([...tanda, ...dentro.reverse()])}Z`
      if (signo > 0) luz += d
      else sombra += d
    }
  }
  pts.forEach((p, i) => {
    const q = pts[i + 1]
    if (!q) return cierra()
    const sale = ((q[0] - p[0]) * -lado) / Math.max(4, Math.abs(q[1] - p[1]))
    const s = sale > 0.28 ? 1 : sale < -0.34 ? -1 : 0
    if (s !== signo) {
      cierra()
      tanda = [p]
      signo = s
    }
    tanda.push(q)
  })
  return { d: `${tosco([[borde, ctrl[0]![1]], ...pts, [borde, ctrl.at(-1)![1]]])}Z`, luz, sombra }
}

const IZQ_LEJOS = pared(-1, [[230, -2700], [190, -2420], [120, -2060], [205, -1800], [170, -1600], [255, -1330], [340, -960], [270, -560], [350, -150], [300, 210], [370, 520], [560, 760]], 0.36, 30)
const DER_LEJOS = pared(1, [[300, -2700], [210, -2330], [300, -1980], [240, -1560], [380, -1180], [290, -760], [390, -300], [320, 90], [420, 430], [610, 760]], 0.36, 30)
const IZQ_MEDIO = pared(-1, [[110, -2700], [150, -2520], [120, -2380], [66, -2200], [70, -2060], [120, -1900], [84, -1740], [60, -1560], [96, -1390], [205, -1180], [120, -1040], [90, -860], [150, -680], [110, -520], [70, -340], [105, -160], [160, 40], [110, 230], [150, 420], [240, 760]], 0.4, 24)
const DER_MEDIO = pared(1, [[150, -2700], [90, -2500], [130, -2330], [165, -2150], [95, -1960], [120, -1780], [170, -1600], [210, -1450], [130, -1290], [170, -1080], [215, -880], [120, -700], [95, -540], [150, -400], [205, -240], [120, -70], [150, 110], [180, 300], [150, 480], [260, 760]], 0.4, 24)
const IZQ_CERCA = pared(-1, [[34, -3000], [70, -2700], [40, -2480], [18, -2300], [30, -2120], [62, -1940], [36, -1760], [20, -1580], [48, -1400], [88, -1220], [50, -1060], [22, -900], [40, -720], [64, -560], [30, -380], [12, -200], [34, -20], [52, 160], [24, 330], [8, 480], [14, 640], [30, 800], [58, 950], [90, 1100]], 0.42, 20)
const DER_CERCA = pared(1, [[50, -3000], [30, -2760], [60, -2560], [84, -2380], [46, -2200], [30, -2010], [52, -1840], [76, -1660], [40, -1480], [26, -1300], [58, -1120], [86, -940], [52, -770], [30, -600], [24, -420], [48, -260], [30, -90], [14, 70], [10, 230], [26, 400], [40, 560], [70, 800], [104, 950], [150, 1100]], 0.42, 20)

// Repisa que sale de la pared derecha: cara superior irregular y vientre que vuelve a la roca.
function repisa(x0: number, y: number, largo: number, grosor: number, tono: string) {
  const arriba = quebrada([[1660, y - 34], [x0 + largo * 0.55, y - 12], [x0 + largo * 0.2, y + 3], [x0, y + 12]], 0.14, 16)
  const abajo = quebrada([[x0, y + 12], [x0 + largo * 0.1, y + grosor * 0.35], [x0 + largo * 0.36, y + grosor * 0.62], [x0 + largo * 0.7, y + grosor], [1660, y + grosor * 1.7]], 0.3, 18)
  const canto = arriba.map(([x, yy]): P => [x + 2, yy + (4 + rnd() * 11) * Math.min(1, Math.max(0, x - x0) / 80)])
  const vetas = [0.3, 0.52, 0.72].map(k => {
    const [a, b] = [x0 + largo * k, x0 + largo * (k + 0.2 + rnd() * 0.12)]
    const yy = y + grosor * k * 0.62
    return `${tosco(quebrada([[a, yy], [b, yy - 7], [b + 34, yy + 5], [a + 26, yy + 13]], 0.2, 14))}Z`
  })
  return `<path d="${tosco([...arriba, ...abajo])}Z" fill="url(#rep${tono})"/><path d="${vetas.join('')}" fill="#02101c" fill-opacity=".24"/><path d="${tosco([...arriba, ...canto.reverse()])}Z" fill="url(#can${tono})"/>`
}

// Gorgonia: abanico ramificado en un solo trazo.
function abanico(alto: number, ramas: number, abre: number) {
  let d = ''
  const puntas: P[] = []
  const crece = (x: number, y: number, ang: number, l: number, n: number) => {
    const [x2, y2] = [x + Math.cos(ang) * l, y + Math.sin(ang) * l]
    const c = (rnd() - 0.5) * l * 0.3
    d += `M${f1(x)} ${f1(y)}Q${f1((x + x2) / 2 + c)} ${f1((y + y2) / 2)} ${f1(x2)} ${f1(y2)}`
    if (n === 0) return void puntas.push([f1(x2), f1(y2)])
    const k = n > ramas - 2 ? 3 : 2
    for (let i = 0; i < k; i++) crece(x2, y2, ang + (i - (k - 1) / 2) * abre * (0.8 + rnd() * 0.5) + (rnd() - 0.5) * 0.16, l * (0.62 + rnd() * 0.2), n - 1)
  }
  crece(0, 0, -Math.PI / 2 + (rnd() - 0.5) * 0.2, alto * 0.3, ramas)
  return { d, puntas }
}
const FAN_A = abanico(100, 4, 0.52)
const FAN_B = abanico(80, 4, 0.4)
const CANA = abanico(110, 3, 0.3)

const puntos = (ps: P[]) => ps.map(([x, y]) => `M${f1(x)} ${f1(y)}h.1`).join('')
const DEFS_CORAL = apretar([FAN_A, FAN_B, CANA].map((f, i) => `<path id="fa${i}" d="${f.d}" fill="none" stroke-linecap="round"/><path id="fp${i}" d="${puntos(f.puntas)}" stroke-width="3.8" stroke-linecap="round"/>`).join(''))

// Esponja de cristal: copa tubular que se abre hacia el borde.
const esponja = (x: number, y: number, h: number, w: number, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M${-w * 0.22} 3C${-w * 0.5} ${-h * 0.4} ${-w * 0.42} ${-h * 0.8} ${-w * 0.5} ${-h}C${-w * 0.2} ${-h * 0.93} ${w * 0.2} ${-h * 0.93} ${w * 0.5} ${-h}C${w * 0.42} ${-h * 0.8} ${w * 0.5} ${-h * 0.4} ${w * 0.22} 3Z" fill="url(#esp)"/><ellipse cy="${-h}" rx="${w * 0.5}" ry="${w * 0.13}" fill="#0a2036"/></g>`

const PEZ = 'M0 0C5-4 13-5 20-2L27-6C26-2 26 2 27 6L20 2C13 5 5 4 0 0Z'
function pez(x: number, y: number, ang: number, e: number) {
  const [c, s] = [Math.cos((ang * Math.PI) / 180) * e, Math.sin((ang * Math.PI) / 180) * e]
  const v = (a: number, b: number) => `${f1(a * c - b * s)} ${f1(a * s + b * c)}`
  return `M${f1(x)} ${f1(y)}q${v(9, -6)} ${v(20, -2)}l${v(7, -4)} ${v(-1, 6)} ${v(1, 6)} ${v(-7, -4)}q${v(-11, 4)} ${v(-20, -2)}`
}
function cardumen(n: number, cx: number, cy: number, rx: number, ry: number, ang: number, esc: [number, number]) {
  let d = ''
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2 + rnd() * 0.9
    const k = Math.sqrt(rnd()) * 0.95
    const [x, y] = [cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k + Math.cos(t * 1.5) * ry * 0.25]
    const giro = ang + (x - cx) * 0.06 + (rnd() - 0.5) * 12
    d += pez(x, y, giro, ent(esc[0], esc[1]))
  }
  return apretado(d)
}
const CARDUMEN_I = cardumen(44, 258, -1640, 118, 56, 14, [0.5, 0.95])
const CARDUMEN_C = cardumen(34, 720, -1905, 170, 44, -6, [0.22, 0.42])
const CARDUMEN_D = cardumen(20, 1262, -1650, 74, 30, 172, [0.4, 0.7])

const MANTA =
  '<path d="M-2.5 50C-1 88 3 126 25 176C10 126 4 88 2.5 50Z" fill="#0c3a54"/><path d="M-9-31C-17-35-20-44-15-51C-10-45-6-38 0-36C6-38 10-45 15-51C20-44 17-35 9-31C40-32 78-20 128 30C96 16 66 14 42 28C28 37 14 46 5 56L-5 56C-14 46-28 37-42 28C-66 14-96 16-128 30C-78-20-40-32-9-31Z" fill="url(#manta)"/>' +
  '<path d="M-10-27C-36-28-66-18-98 6C-72-6-46-8-28 2C-18 8-10 20-6 40L0 46L6 40C10 20 18 8 28 2C46-8 72-6 98 6C66-18 36-28 10-27Z" fill="#7cc4d6" fill-opacity=".16"/>'

function medusa(id: string, tono: 'a' | 'b', semilla: number) {
  const { n } = azar(semilla)
  const c = tono === 'a' ? ['#8fe9ff', '#c48dff'] : ['#ff9ed0', '#8fb4ff']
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
  return (
    `<g id="${id}"><circle cy="10" r="230" fill="url(#hal${tono})"/>` +
    `<path d="${hilos}" fill="none" stroke="url(#hil${tono})" stroke-width="1.5"/><path d="${brazos}" fill="url(#bra${tono})"/>` +
    `<path d="M-70 2C-76-54-44-94 0-94C44-94 76-54 70 2C62 12 52 3 43 9C34 15 25 5 14 10C6 13-6 13-14 10C-25 5-34 15-43 9C-52 3-62 12-70 2Z" fill="url(#cam${tono})"/>` +
    `<path d="M-34-12C-36-44-20-62 0-62C20-62 36-44 34-12C22-22 10-8 0-18C-10-8-22-22-34-12Z" fill="${c[1]}" fill-opacity=".42"/>` +
    `<path d="M-52-46C-42-72-20-86 4-87C-14-78-32-62-40-36C-44-34-52-38-52-46Z" fill="#fff" fill-opacity=".22"/></g>`
  )
}
const DEFS_MEDUSA = ([['a', '#8fe9ff', '#8d7bff'], ['b', '#ffa6d4', '#7b8dff']] as const)
  .map(
    ([t, c, k]) =>
      radial(`cam${t}`, [[0, c, 0.12], [0.55, k, 0.3], [0.86, c, 0.5], [1, c, 0.8]], 'cx=".5" cy=".62" r=".62"') +
      radial(`hal${t}`, [[0, c, 0.26], [0.3, k, 0.13], [0.65, k, 0.035], [1, k, 0]]) +
      lin(`hil${t}`, 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="340"', [[0, c, 0.6], [0.6, k, 0.28], [1, k, 0]]) +
      lin(`bra${t}`, 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="210"', [[0, c, 0.62], [0.55, k, 0.36], [1, k, 0]]),
  )
  .join('')

const MEDUSITAS =
  '<g opacity=".5">' +
  ([[560, -720, 0.5], [690, -560, 0.36], [805, -800, 0.62], [930, -650, 0.42], [1040, -480, 0.55], [1110, -760, 0.34], [640, -930, 0.3], [880, -430, 0.3]] as const)
    .map(([x, y, e], i) => `<use href="#mini" transform="translate(${x} ${y}) rotate(${i % 2 ? 10 : -12}) scale(${e})"/>`)
    .join('') +
  '</g>'
const domo = (x: number, y: number, w: number, h: number, color: string) =>
  `<path d="M${x - w} ${y + 4}C${x - w * 1.05} ${f1(y - h * 0.7)} ${f1(x - w * 0.5)} ${y - h} ${x} ${y - h}C${f1(x + w * 0.6)} ${y - h} ${f1(x + w * 1.05)} ${f1(y - h * 0.6)} ${x + w} ${y + 4}Z" fill="${color}"/><path d="M${f1(x - w * 0.7)} ${f1(y - h * 0.3)}C${f1(x - w * 0.5)} ${f1(y - h * 0.86)} ${x} ${f1(y - h * 0.95)} ${f1(x + w * 0.4)} ${f1(y - h * 0.78)}C${x} ${f1(y - h * 0.7)} ${f1(x - w * 0.4)} ${f1(y - h * 0.5)} ${f1(x - w * 0.7)} ${f1(y - h * 0.3)}Z" fill="#fff" fill-opacity=".18"/>`

// Puntos de luz del mismo tamaño: un trazo de puntos redondos en tres anchos.
const luces = (id: string, ps: P[], r: number) =>
  `<defs><path id="${id}" d="${puntos(ps)}" stroke-linecap="round"/></defs>` +
  [['#35b9e6', 0.17, 2], ['#6fe0ff', 0.34, 1.1], ['#eaffff', 1, 0.52]].map(([c, o, k]) => `<use href="#${id}" stroke="${c}" stroke-opacity="${o}" stroke-width="${f1(r * +k!)}"/>`).join('')
const brillos = (ps: [number, number, number][], g = 'cian') => ps.map(([x, y, r]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="url(#${g})"/>`).join('')

// Sifonóforo: campanas de nado adelante y un cordón con filamentos que cuelgan.
const SIFON = apretar((() => {
  const eje: P[] = [[512, 78], [490, 48], [454, 26], [412, 36], [384, 70], [358, 108], [324, 118], [296, 98], [274, 104], [264, 134], [267, 166]]
  const ps: P[] = []
  for (let k = 0; k < eje.length - 1; k++) {
    const [a, b, c, d] = [eje[Math.max(0, k - 1)]!, eje[k]!, eje[k + 1]!, eje[Math.min(eje.length - 1, k + 2)]!]
    const cr = (e: 0 | 1, u: number) => 0.5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u ** 3)
    for (let u = 0; u < 1; u += 0.2) ps.push([cr(0, u), cr(1, u)])
  }
  let hilos = ''
  ps.forEach(([x, y], k) => {
    if (k < 9 || k % 2) return
    const l = ent(26, 74) * (1 - k / 90)
    const o = ent(-9, 9)
    hilos += `M${f1(x)} ${f1(y)}q${f1(o)} ${f1(l * 0.5)} ${f1(o * 0.3)} ${f1(l)}`
  })
  const campanas = [0, 2, 4, 6].map(k => {
    const [x, y] = ps[k]!
    return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${9 - k * 0.6}" ry="${6.5 - k * 0.4}" transform="rotate(${50 - k * 14} ${f1(x)} ${f1(y)})" fill="url(#cama)"/>`
  })
  return `<path d="${hilos}" fill="none" stroke="#6fd0f5" stroke-opacity=".3" stroke-width="1.1"/><path d="${poli(ps)}" fill="none" stroke="#7fd8ff" stroke-opacity=".5" stroke-width="2" stroke-linejoin="round"/>${campanas.join('')}${luces('sif', ps.filter((_, k) => k > 7 && k % 2 === 0), 6)}`
})())

const LINTERNA = `<g id="lint"><path d="${PEZ}" fill="#214d73"/><path d="M4 1.6h1.4v1.4H4zM8 2.4h1.4v1.4H8zM12 2.6h1.4V4H12zM16 1.6h1.4V3H16z" fill="#9df3ff"/></g>`
const LINTERNAS = Array.from({ length: 13 }, (_, i) => {
  const [x, y, e] = [ent(1196, 1540), ent(-262, -40), ent(0.7, 1.15)]
  return `<use href="#lint" transform="translate(${x} ${y}) scale(${i % 4 ? e : -e} ${e})"/>`
}).join('')

// Naufragio: velero de madera con la proa a la derecha, la obra viva enterrada y las cuadernas a la vista.
const cubierta = (x: number) => 556 - 80 * (Math.max(0, x + 60) / 456) ** 2.7
const quilla = (x: number) => 744 - 30 * (Math.max(0, x) / 396) ** 3
const PROA_X = 396
const PROA_Y = cubierta(PROA_X)
const bez3 = (t: number, a: number, b: number, c: number, d: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
const RODA_PTS = Array.from({ length: 41 }, (_, i): P => [bez3(i / 40, PROA_X, 392, 374, 332), bez3(i / 40, PROA_Y, PROA_Y + 62, 648, 752)])
const enTabla = (x: number, k: number) => cubierta(x) + (quilla(x) - cubierta(x)) * k
const finTabla = (k: number) => RODA_PTS.reduce((m, p) => (Math.abs(enTabla(p[0], k) - p[1]) < Math.abs(enTabla(m[0], k) - m[1]) ? p : m))[0] - 1
const TABLON = (k: number, x0: number, x1: number) => {
  let d = ''
  for (let i = 0; i <= 8; i++) {
    const x = x0 + ((x1 - x0) * i) / 8
    d += `${i ? 'L' : 'M'}${f1(x)} ${f1(enTabla(x, k))}`
  }
  return d
}
const ROTURA: P[] = [[34, 0.02], [46, 0.16], [58, 0.13], [70, 0.34], [84, 0.3], [97, 0.52], [112, 0.47], [124, 0.6], [141, 0.55], [152, 0.42], [166, 0.45], [176, 0.24], [190, 0.27], [203, 0.08], [214, 0.0]].map(([x, k]): P => [x!, enTabla(x!, k!)])
const BORDA = [...[-60, -30, 0, 20, 34].map((x): P => [x, cubierta(x)]), ...ROTURA, ...[230, 255, 280, 305, 330, 350, 370, 385].map((x): P => [x, cubierta(x)])]
const CASCO = `${poli([...BORDA, ...RODA_PTS])}L-60 770Z`
const CUADERNAS = [[43, 26, -5], [63, 6, -3], [88, 52, -9], [109, 30, -4], [143, 66, 7], [162, 14, 3], [189, 40, 9]]
  .map(([x, alto, inc]) => {
    const y = cubierta(x!) - alto!
    return `M${x! - 4} 730C${x! - 13} 668 ${x! - 11} 610 ${x! - inc!} ${f1(y)}L${x! - inc! + 6} ${f1(y + 7)}C${x! - 3} 612 ${x! - 4} 668 ${x! + 6} 730Z`
  })
  .join('')
const TABLONES = [0.15, 0.28, 0.41, 0.54, 0.67, 0.8, 0.92].map((k, i) => (k < 0.62 ? TABLON(k, -60, [40, 62, 84, 108][i]!) + TABLON(k, [204, 190, 172, 148][i]!, finTabla(k)) : TABLON(k, -60, finTabla(k)))).join('')
const TOPES = [[238, 0.15], [312, 0.15], [276, 0.28], [350, 0.28], [222, 0.41], [330, 0.41], [262, 0.54], [196, 0.67], [318, 0.67]].map(([x, k]) => `M${x} ${f1(enTabla(x!, k!))}V${f1(enTabla(x!, k! + 0.13))}`).join('')
const BARANDA = [226, 246, 267, 288, 330, 351, 371].map(x => `M${x} ${f1(cubierta(x) + 2)}h4.5V${f1(cubierta(x) - 15)}h-4.5Z`).join('') + [[222, 296], [324, 392]].map(([a, b]) => `${TABLON(-0.085, a!, b!)}${TABLON(-0.063, b!, a!).replace('M', 'L')}Z`).join('')
const COLONIAS: [number, number, number][] = (() => {
  const ps: [number, number, number][] = []
  for (let i = 0; i < 30; i++) {
    const x = ent(214, 392)
    ps.push([x, cubierta(x) - ent(-2, 5), ent(3, 9)])
  }
  for (let i = 0; i < 24; i++) {
    const t = rnd()
    ps.push([246 - 30 * t + ent(-5, 5), 540 - 310 * t, ent(2.5, 8)])
  }
  for (const [x, y] of ROTURA) if (rnd() < 0.8) ps.push([x + ent(-3, 3), y + ent(-2, 4), ent(3, 8)])
  for (let i = 0; i < 16; i++) ps.push([ent(224, 372), ent(560, 712), ent(2, 5)])
  return ps
})()
const chicas = COLONIAS.filter(p => p[2] < 5.6).map(([x, y]): P => [x, y])
const grandes = COLONIAS.filter(p => p[2] >= 5.6).map(([x, y]): P => [x, y])
const NAUFRAGIO = apretar(
  `<ellipse cx="215" cy="520" rx="430" ry="330" fill="url(#halwreck)"/>` +
  `<path d="M239 560C233 450 222 330 213 222L217 206L221 219L226 210C233 330 245 450 252 560Z" fill="url(#madera)"/>` +
  `<path d="M140 318L301 274L302 280L141 325Z" fill="#17314a"/><path d="M233 396L226 318L160 318M252 556L223 268M196 552L222 268M282 548L224 270M168 556L221 266M146 322C142 372 152 398 148 436M176 312C180 350 170 372 175 404M280 282C286 330 276 352 282 400" fill="none" stroke="#1b3a55" stroke-width="1.5"/>` +
  `<path d="M150 322C158 356 196 372 214 366L217 318Z" fill="#1c3f5b" fill-opacity=".55"/><path d="M252 292C256 330 268 342 262 366C274 356 280 330 279 285Z" fill="#1c3f5b" fill-opacity=".45"/>` +
  `<path d="M372 492L498 408L503 403L501 412L390 500Z" fill="url(#madera)"/><path d="M494 411C470 420 402 470 388 520M470 426C452 402 330 300 222 262" fill="none" stroke="#1b3a55" stroke-width="1.4"/>` +
  `<path d="M22 560C58 570 88 588 120 592C154 592 190 576 218 554L224 740L20 740Z" fill="#050f1b"/><path d="${CUADERNAS}" fill="url(#cuad)"/>` +
  `<path d="${CASCO}" fill="url(#casco)"/><path d="${TABLONES}" fill="none" stroke="#040b15" stroke-opacity=".7" stroke-width="1.5"/><path d="${TOPES}" stroke="#040b15" stroke-opacity=".55" stroke-width="1.3"/>` +
  `<path d="${BARANDA}" fill="#234a65"/><path d="${TABLON(0, 214, PROA_X)}${TABLON(0.075, PROA_X - 1, 214).replace('M', 'L')}Z" fill="#2f5d7a" fill-opacity=".85"/>` +
  `<path d="M272 604L292 596L306 603L311 621L298 634L279 630L268 619Z" fill="#02070e"/>` +
  `<path d="M350 540a6 6 0 1 0 .1 0zM350 552C352 580 346 604 348 628" fill="none" stroke="#3c6078" stroke-width="2.4"/><path d="M346 626L350 626L351 664C360 662 368 654 370 642L376 652C372 668 360 676 349 677C338 676 326 668 322 652L328 642C330 654 338 662 346 664ZM337 632H360V637H337Z" fill="#2a4a60"/>` +
  brillos([[498, 407, 9], [470, 426, 6], [303, 276, 8], [141, 322, 7], [216, 214, 9]]),
)
const COLONIA = [luces('luza', chicas, 5), luces('luzb', grandes, 8)].map(apretar)

// Fondo de la fosa.
const SUELO = `${tosco(quebrada([[-60, 706], [90, 722], [250, 726], [420, 742], [640, 764], [860, 772], [1060, 752], [1230, 730], [1400, 722], [1500, 708], [1660, 690]], 0.07, 22))}L1660 1300L-60 1300Z`
const LOMA_ATRAS = `${tosco(quebrada([[-60, 640], [180, 668], [420, 700], [610, 716], [800, 724], [990, 712], [1180, 690], [1390, 672], [1660, 610]], 0.12, 24))}L1660 1300L-60 1300Z`

function roca(x: number, y: number, w: number, h: number) {
  const n = 9
  const pts = Array.from({ length: n + 1 }, (_, i): P => {
    const a = Math.PI + (i / n) * Math.PI
    return [x + Math.cos(a) * w * (0.82 + rnd() * 0.26), y + Math.sin(a) * h * (0.78 + rnd() * 0.32)]
  })
  const cara = poli([pts[1]!, pts[2]!, pts[3]!, pts[4]!, pts[5]!, [x + w * 0.12, y - h * 0.5], [x - w * 0.34, y - h * 0.3]])
  return `<path d="${poli(pts)}L${f1(x + w * 0.7)} ${y + 8}L${f1(x - w * 0.7)} ${y + 8}Z" fill="url(#rocaf)"/><path d="${cara}Z" fill="#7fb6cf" fill-opacity=".1"/>`
}
const ROCAS = [roca(1192, 738, 34, 24), roca(1238, 742, 20, 13), roca(1408, 734, 30, 19), roca(1352, 742, 15, 9), roca(448, 752, 30, 16), roca(500, 760, 16, 8), roca(1010, 764, 22, 11)].join('')

// Fumarola: columna mineral apilada, más ancha abajo.
function fumarola(x: number, base: number, alto: number, ancho: number) {
  const n = Math.round(alto / 13)
  const [izq, der]: [P[], P[]] = [[], []]
  let cx = x
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const w = ancho * (0.36 + 0.64 * (1 - t) ** 1.5) * (0.84 + rnd() * 0.32)
    cx += (rnd() - 0.5) * 5
    izq.push([cx - w / 2, base - alto * t])
    der.unshift([cx + w / 2 + (rnd() - 0.5) * 3, base - alto * t])
  }
  const boca = izq.at(-1)!
  const w = der[0]![0] - boca[0]
  return {
    boca: [boca[0] + w / 2, base - alto] as P,
    svg:
      `<path d="${poli([...izq, ...der])}Z" fill="url(#chim)"/>` +
      `<path d="${poli([...izq, ...izq.map(([a, b], i): P => [a + 5 + (i % 3) * 3, b]).reverse()])}Z" fill="#9ad4ea" fill-opacity=".13"/>` +
      `<path d="M${f1(boca[0] + 1)} ${base - alto}l${f1(w * 0.3)}-2.5l${f1(w * 0.36)} 1l${f1(w * 0.3 - 2)} 2l${f1(-w * 0.2)} 2.5l${f1(-w * 0.24)}-1l${f1(-w * 0.26)} 2z" fill="#ffab5c"/>`,
  }
}
const FUM = [fumarola(1376, 738, 88, 34), fumarola(1462, 732, 178, 60), fumarola(1540, 722, 118, 46)].map(f => ({ ...f, svg: apretar(f.svg) }))
const humo = ([x, y]: P, alto: number, e: number, deriva: number) => {
  const n = 9
  const [a, b]: [P[], P[]] = [[], []]
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const cx = x + deriva * t ** 1.4 + Math.sin(t * 7 + x) * 7 * t
    const w = e * (5 + 46 * t ** 0.9) * (0.85 + 0.3 * Math.sin(i * 2.1 + x) ** 2)
    a.push([cx - w, y - alto * t])
    b.unshift([cx + w, y - alto * t])
  }
  const curva = (p: P[]) => p.slice(1).map((q, i) => {
    const o = p[i]!
    const s = i % 2 ? 9 : -7
    return `Q${f1((o[0] + q[0]) / 2 + s * e)} ${f1((o[1] + q[1]) / 2)} ${f1(q[0])} ${f1(q[1])}`
  }).join('')
  return `<path d="M${f1(a[0]![0])} ${f1(a[0]![1])}${curva(a)}L${f1(b[0]![0])} ${f1(b[0]![1])}${curva(b)}Z" fill="url(#humo)" filter="url(#b4)"/>`
}
const GUSANOS = apretar((() => {
  let [tubos, penachos, puntas] = ['', '', '']
  const mata = (x: number, y: number, n: number, an: number, h: number) => {
    for (let i = 0; i < n; i++) {
      const u = (i + rnd()) / n
      const x0 = x - an * 0.6 + u * an * 1.2
      const [l, t] = [h * (0.45 + 0.55 * Math.sin(Math.PI * u)) * (0.75 + rnd() * 0.4), (u - 0.5) * 22 + ent(-5, 5)]
      const [x1, y1] = [x0 + t, y - l]
      const a = ent(8, 13)
      tubos += `M${f1(x0)} ${y + 4}Q${f1(x0 + t * 0.1)} ${f1(y - l * 0.6)} ${f1(x1)} ${f1(y1)}`
      penachos += `M${f1(x1 - 1.4)} ${f1(y1 + 1)}C${f1(x1 - 4.4)} ${f1(y1 - a * 0.4)} ${f1(x1 - 2.6)} ${f1(y1 - a * 0.9)} ${f1(x1 + t * 0.16)} ${f1(y1 - a)}C${f1(x1 + 3)} ${f1(y1 - a * 0.8)} ${f1(x1 + 4)} ${f1(y1 - a * 0.36)} ${f1(x1 + 1.4)} ${f1(y1 + 1)}Z`
      puntas += `M${f1(x1)} ${f1(y1 - 1)}L${f1(x1 + t * 0.12)} ${f1(y1 - a * 0.75)}`
    }
  }
  mata(1424, 738, 12, 34, 44)
  mata(1503, 733, 15, 40, 54)
  mata(1338, 742, 7, 20, 26)
  return `<path d="${tubos}" fill="none" stroke="#a9bcbd" stroke-opacity=".7" stroke-width="2.8"/><path d="${penachos}" fill="#b03431"/><path d="${puntas}" stroke="#f08a6e" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/>`
})())

const RAPE =
  '<path d="M44-6C58-22 72-26 80-22C74-12 74 4 82 16C70 18 56 12 44 4Z" fill="#0f2235"/>' +
  '<path d="M-44 12C-42-22-14-42 14-38C38-34 54-16 54 0C54 20 34 40 4 42C-18 43-36 36-43 24L-22 14Z" fill="url(#rape)"/>' +
  '<path d="M-2-39C6-52 22-56 32-50C28-44 28-38 32-31ZM10 41C16 52 26 56 34 52C32 46 32 40 36 32Z" fill="#0f2235"/>' +
  '<path d="M-44 12L-18 13C-26 20-34 25-43 24Z" fill="#02060c"/><path d="M-43 12.5L-41 19L-38 12.6L-35.5 20L-32 12.8L-29.5 18L-27 13Z M-41 23.8L-39 17.5L-36.5 23L-33.5 17L-31 21.5L-28.5 16.5L-26.5 19Z" fill="#cfe9ee"/>' +
  '<circle cx="-24" cy="-8" r="4.6" fill="#bfeee8"/><circle cx="-25" cy="-8" r="2.2" fill="#02060c"/>' +
  '<path d="M-10-37C-22-66-52-68-61-46" fill="none" stroke="#1d3c52" stroke-width="2.4"/><circle cx="-62" cy="-41" r="4.6" fill="#eafff4"/>'

// Batiscafo: mira a la izquierda; origen en el centro del casco.
const casco =
  'M-44-56C-24-70 6-74 34-71C80-66 116-44 138-14C143-6 143 6 137 13C114 42 74 56 30 60L-34 62C-18 44-10 26-9 6C-8-20-20-42-44-56Z'
const PALA = 'M0 0C-4-10-4-20 0-27C5-20 5-10 0 0Z'
const TORRE = 'M8-68C12-92 18-100 30-101H62C74-100 82-90 90-58Z'
const BOYA = '<path d="M-1-13H1V-24H-1Z" fill="#7b909e"/><circle r="13" fill="url(#boya)"/>'
const LASTRE = [84, 90, 96].map((y, i) => `<path d="M${22 + (i % 2) * 2} ${y}h${48 - (i % 2) * 4}v5h-${48 - (i % 2) * 4}Z" fill="#59707f"/>`)
const CABINA = (html: string) => `<g transform="translate(-62 4)">${html}</g>`

type Piezas = { helice: string; boya: string; lastre: string; sombra: (html: string) => string; viva: (html: string) => string; oscura: (html: string) => string; celdas: string; consola: string; piloto: string; brazo: [string, string]; alarma: string }
const submarino = (o: Piezas) =>
  `<path d="M-60 113C-72 113-82 109-90 100L-85 96C-78 103-70 107-60 107H112C115 107 116 113 112 113Z" fill="url(#acero)"/><path d="M-36 60L-28 108H-21L-28 60ZM88 48L78 108H85L97 44Z" fill="#4b5f6e"/>` +
  `${o.lastre}<path d="M43 78H49V103H43Z" fill="#2c3d4a"/>` +
  `<path d="M108-30C124-60 142-72 160-74C160-54 156-34 146-14ZM108 28C122 52 138 62 154 64C156 46 152 28 144 12Z" fill="url(#aleta)"/>` +
  `<path d="M134-6H160V6H134Z" fill="#3a4d5b"/><path d="${TOBERA}" fill="url(#acero)"/><path d="M150-36H156V36H150Z" fill="#d9952c" fill-opacity=".85"/><ellipse cx="170" rx="7" ry="33" fill="#0b1a25"/><g transform="translate(170 0) scale(.42 1.1)">${o.helice}</g>` +
  `<path d="${TORRE}" fill="url(#torre)"/><path d="M26-101C26-108 32-110 46-110C60-110 66-108 66-101Z" fill="#5d7483"/><path d="M33-109C33-122 39-127 46-127C53-127 59-122 59-109Z" fill="#6b4a22"/><path d="M37-111C37-119 40-123 44-124C42-119 41-115 41-111Z" fill="#e8b878" fill-opacity=".4"/><path d="M76-86L78-140H81L80-80Z" fill="#7b909e"/><path d="M74-140h11v3h-11zM75.5-151h8l1 11h-10z" fill="#30434f"/><path d="M90-62C96-72 108-72 114-58L112-44Z" fill="#4b5f6e"/><g transform="translate(104 -66)">${o.boya}</g>` +
  o.sombra(`<path d="${TORRE}"/><path d="M108-30C124-60 142-72 160-74C160-54 156-34 146-14Z"/><path d="M108 28C122 52 138 62 154 64C156 46 152 28 144 12Z"/><path d="${TOBERA}"/>`) +
  `<path d="${casco}" fill="url(#casq)"/><path d="M-12 22C30 30 92 26 139 9C112 44 74 56 30 60L-34 62C-24 50-16 38-12 22Z" fill="#5b3512" fill-opacity=".5"/><path d="M-30-61C-4-72 40-74 76-58C40-64 2-62-22-54Z" fill="#fff3cf" fill-opacity=".45"/><path d="M96-49L104-44C112-28 113 18 104 39L96 44C106 20 106-24 96-49Z" fill="#f4ead2" fill-opacity=".75"/>` +
  o.sombra(`<path d="${casco}"/>`) +
  `<circle cx="52" cy="-8" r="22" fill="url(#aro)"/><circle cx="52" cy="-8" r="16" fill="#3a3a34"/>${o.viva('<circle cx="52" cy="-8" r="16" fill="url(#ojo)"/>')}<path d="M40-13A14 14 0 0 1 56-21C50-18 45-14 43-8C41-8 39-10 40-13Z" fill="#fff" fill-opacity=".4"/><path d="M52-29.5a1.5 1.5 0 1 0 .01 0zM52 11.5a1.5 1.5 0 1 0 .01 0zM33-9.5a1.5 1.5 0 1 0 .01 0zM71-9.5a1.5 1.5 0 1 0 .01 0z" fill="#2c3d4a"/>` +
  `<path d="M10 62H106C111 62 113 66 113 73.5C113 81 111 85 106 85H10C5 85 3 81 3 73.5C3 66 5 62 10 62Z" fill="#2f4351"/><path d="M10 62H106C109 62 111 64 112 67H4C5 64 7 62 10 62Z" fill="#6d8594"/><path d="M15 69h14v9h-14zM33 69h14v9h-14zM51 69h14v9h-14zM69 69h14v9h-14zM87 69h14v9h-14z" fill="#04131c"/>${o.celdas}` +
  CABINA(
    `<circle r="66" fill="#33495a"/><circle r="60" fill="url(#cab)"/><circle r="60" fill="url(#luzcab)" fill-opacity=".25"/>${o.viva('<circle r="60" fill="url(#luzcab)" fill-opacity=".78"/>')}` +
      `<path d="M-44 41A60 60 0 0 0 44 41L40 30H-38Z" fill="#0c1a25"/><path d="M-52 22L-26 12L-20 30L-44 41C-48 36-51 29-52 22Z" fill="#17303f"/>${o.consola}<path d="M20 30C30 10 32-8 30-22L38-24C44-4 42 16 34 32Z" fill="#24404f"/>${o.piloto}` +
      `${o.oscura('<circle r="60" fill="#061626" fill-opacity=".5"/>')}${o.alarma}<circle r="60" fill="url(#vidrio)"/><path d="M-50-14C-46-38-26-52-4-53C-24-45-38-30-42-8C-44-4-50-6-50-14Z" fill="#fff" fill-opacity=".3"/><path d="M46 20C42 34 32 44 20 49C32 40 38 30 41 18C43 16 46 16 46 20Z" fill="#fff" fill-opacity=".14"/>` +
      '<path fill-rule="evenodd" d="M-66 0a66 66 0 1 0 132 0a66 66 0 1 0-132 0ZM-59 0a59 59 0 1 0 118 0a59 59 0 1 0-118 0Z" fill="url(#aro)"/>',
  ) +
  '<path d="M-50-58L-104-72L-105-67L-56-52ZM-80-64L-78-80H-73L-73-62Z" fill="#4b5f6e"/>' +
  FAROS.map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M10-7H-4L-11-10V10L-4 7H10C14 4 14-4 10-7Z" fill="#647a88"/><ellipse cx="-11" rx="3" ry="10" fill="#5d7380"/>${o.viva('<ellipse cx="-11" rx="3" ry="10" fill="#eefaff"/>')}</g>`).join('') +
  `<g transform="translate(-26 70)">${o.brazo[0]}<path d="M-4-4L-36 14L-33 20L0 4Z" fill="#7b909e"/><g transform="translate(-35 16)">${o.brazo[1]}<path d="M-1-4L-39-12L-40-6L-1 5Z" fill="#7b909e"/><path d="M-38-14C-47-20-55-18-58-12L-51-12L-47-9L-51-5L-57-4C-53 2-45 2-38-4Z" fill="#94a9b6"/></g><circle r="6" fill="#4b5f6e"/></g></g></g>` +
  `<path d="M-12 62H8L4 74H-8Z" fill="#4b5f6e"/><ellipse cx="-2" cy="74.5" rx="7" ry="2.4" fill="#5d7380"/>${o.viva('<ellipse cx="-2" cy="74.5" rx="7" ry="2.4" fill="#eefaff"/>')}`

const TOBERA = 'M146-36H170C175-36 177-20 177 0C177 20 175 36 170 36H146C141 36 139 20 139 0C139-20 141-36 146-36Z'
const FAROS = [[-104, -66, -28], [-76, -84, -40]] as const

// Haces a plena batería; la escena los acorta y los apaga con el límite.
const HAZ = (id: string, largo: number, abre: number, op: number) =>
  `<g fill="url(#${id})" fill-opacity="${op}" filter="url(#b7)">${[1, 0.55].map(k => `<path d="M0-7L${largo} ${f1(-abre * k)}V${f1(abre * k)}L0 7Z"/>`).join('')}</g>`
const conoLuz = (id: string, r: number) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}"><stop offset="0" stop-color="#e8f8ff" stop-opacity=".85"/><stop offset=".12" stop-color="#c6ebff" stop-opacity=".5"/><stop offset=".45" stop-color="#93d2f2" stop-opacity=".2"/><stop offset="1" stop-color="#6fb8e6" stop-opacity="0"/></radialGradient>`

const DEFS = [
  conoLuz('hazA', 690),
  conoLuz('hazB', 570),
  conoLuz('hazC', 430),
  '<radialGradient id="charco" gradientUnits="userSpaceOnUse" cx="1268" cy="742" r="240" gradientTransform="translate(0 519) scale(1 .3)"><stop offset="0" stop-color="#d6f2ff" stop-opacity=".62"/><stop offset=".4" stop-color="#9fd6f0" stop-opacity=".3"/><stop offset="1" stop-color="#6fb8e6" stop-opacity="0"/></radialGradient><clipPath id="barra"><rect width="152" height="6" rx="3"/></clipPath>',
  lin('agua', 'gradientUnits="userSpaceOnUse" x1="0" y1="-2500" x2="0" y2="1000"', [[0, '#1f7598'], [0.1, '#186189'], [0.24, '#10486f'], [0.4, '#0b2f56'], [0.56, '#081f42'], [0.74, '#050f26'], [0.88, '#040b1a'], [1, '#050e1c']]),
  lin('lejos', 'gradientUnits="userSpaceOnUse" x1="0" y1="-2500" x2="0" y2="760"', [[0, '#1c6a8f'], [0.24, '#0f4770'], [0.45, '#0a2a50'], [0.7, '#071a36'], [1, '#081a30']]),
  lin('medio', 'gradientUnits="userSpaceOnUse" x1="0" y1="-2500" x2="0" y2="760"', [[0, '#155473'], [0.24, '#0b3656'], [0.45, '#081f3d'], [0.7, '#051227'], [1, '#050f1f']]),
  lin('cerca', 'gradientUnits="userSpaceOnUse" x1="0" y1="-2500" x2="0" y2="760"', [[0, '#0c3a55'], [0.24, '#07243d'], [0.45, '#051528'], [0.7, '#030a17'], [1, '#02060e']]),
  lin('rayo', 'gradientUnits="userSpaceOnUse" x1="0" y1="-2500" x2="0" y2="-1050"', [[0, '#bff3ff', 0.3], [0.45, '#8fdcf2', 0.12], [1, '#6fc4e8', 0]]),
  lin('luzmuro', 'gradientUnits="userSpaceOnUse" x1="0" y1="-2500" x2="0" y2="760"', [[0, '#7fd6e6', 0.17], [0.3, '#5fb4d4', 0.13], [0.55, '#4b8fc0', 0.12], [1, '#3f7fa8', 0.12]]),
  lin('repa', 'x1="0" y1="0" x2="0" y2="1"', [[0, '#1d5f7a'], [0.5, '#0f4059'], [1, '#0a3048']]),
  lin('cana', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#3f8ea1'], [0.6, '#2a7189'], [1, '#1d5f7a']]),
  lin('repb', 'x1="0" y1="0" x2="0" y2="1"', [[0, '#14365a'], [0.5, '#0b2340'], [1, '#07182e']]),
  lin('canb', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#2f6089'], [0.6, '#20496f'], [1, '#14365a']]),
  lin('pen', 'gradientUnits="userSpaceOnUse" x1="-50" y1="-40" x2="160" y2="20"', [[0, '#071a2c', 0.1], [0.4, '#071a2c', 0.6], [1, '#04101e', 0.95]]),
  radial('ojo', [[0, '#ffe6b0'], [0.6, '#f5ab55'], [1, '#b9682c']], 'cx=".5" cy=".4" r=".65"'),
  lin('manta', 'x1="0" y1="0" x2="1" y2="1"', [[0, '#1a5876'], [0.5, '#0f4059'], [1, '#0a2f47']]),
  lin('suelo', 'gradientUnits="userSpaceOnUse" x1="0" y1="690" x2="0" y2="1010"', [[0, '#123049'], [0.16, '#0b1f33'], [0.5, '#06121f'], [1, '#03080f']]),
  lin('loma', 'gradientUnits="userSpaceOnUse" x1="0" y1="600" x2="0" y2="860"', [[0, '#0d2740'], [1, '#081a2d']]),
  lin('casco', 'gradientUnits="userSpaceOnUse" x1="0" y1="500" x2="60" y2="750"', [[0, '#1d3f59'], [0.45, '#112a40'], [1, '#081523']]),
  lin('cuad', 'gradientUnits="userSpaceOnUse" x1="0" y1="500" x2="0" y2="730"', [[0, '#2a5470'], [0.6, '#142f45'], [1, '#081523']]),
  lin('madera', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#2b5470'], [1, '#0d2032']]),
  lin('rocaf', 'x1="0" y1="0" x2="0" y2="1"', [[0, '#1c3b52'], [0.6, '#0e2436'], [1, '#0b1f33', 0]]),
  lin('chim', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#33505f'], [0.4, '#1c313f'], [1, '#0a141d']]),
  lin('humo', 'x1="0" y1="1" x2="0" y2="0"', [[0, '#6f8494', 0.5], [0.3, '#41586a', 0.34], [1, '#2a4156', 0]]),
  lin('esp', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#a9e4ee', 0.75], [0.5, '#4f8fae', 0.6], [1, '#1d4663', 0.8]]),
  lin('rape', 'x1="0" y1="0" x2="1" y2=".3"', [[0, '#3d6f78'], [0.35, '#1d3a4d'], [1, '#0c1b2b']]),
  lin('casq', 'x1="0" y1="0" x2="0" y2="1"', [[0, '#f3c04d'], [0.35, '#d9952c'], [0.75, '#a4631d'], [1, '#6f3f16']]),
  lin('torre', 'x1="0" y1="0" x2="1" y2="1"', [[0, '#eab440'], [0.5, '#c07f26'], [1, '#7d4a18']]),
  lin('aleta', 'x1="0" y1="0" x2="1" y2="1"', [[0, '#cf8a2a'], [1, '#6f3f16']]),
  lin('acero', 'x1="0" y1="0" x2="0" y2="1"', [[0, '#a9bcc7'], [1, '#4a5f6d']]),
  lin('aro', 'x1="0" y1="0" x2="1" y2="1"', [[0, '#dbe7ec'], [0.45, '#8398a5'], [1, '#3a4f5d']]),
  radial('boya', [[0, '#ffb199'], [0.5, '#e2563c'], [1, '#8a2a1f']], 'cx=".35" cy=".3" r=".75"'),
  radial('cab', [[0, '#2b5d6d'], [0.7, '#163848'], [1, '#0b2230']], 'cx=".45" cy=".35" r=".8"'),
  radial('luzcab', [[0, '#ffd79a', 0.95], [0.4, '#f7ab5c', 0.5], [0.8, '#d97f3a', 0.14], [1, '#d97f3a', 0]], 'cx=".52" cy=".22" r=".85"'),
  radial('vidrio', [[0, '#dff8ff', 0], [0.78, '#bfeeff', 0.05], [1, '#d6f6ff', 0.34]]),
  radial('cian', [[0, '#eaffff', 0.95], [0.2, '#8ff2ff', 0.7], [0.5, '#35b9e6', 0.2], [1, '#1b86c9', 0]]),
  radial('senuelo', [[0, '#eafff4', 0.8], [0.12, '#8dffd6', 0.42], [0.4, '#3bcfae', 0.13], [1, '#1d8f8a', 0]]),
  radial('halwreck', [[0, '#2b86a8', 0.4], [0.45, '#1d5f84', 0.2], [1, '#123d5e', 0]]),
  radial('calor', [[0, '#ffb25e', 0.6], [0.2, '#ff7a35', 0.26], [0.55, '#e0501e', 0.07], [1, '#e0501e', 0]]),
  radial('foco', [[0, '#f2fcff', 1], [0.15, '#cfefff', 0.5], [0.45, '#8fd0f0', 0.14], [1, '#6fb8e6', 0]]),
  radial('calido', [[0, '#ffc878', 0.42], [0.4, '#ffa94d', 0.13], [1, '#ff9a3c', 0]]),
  `<filter id="b14" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="14"/></filter><filter id="b4" x="-40%" y="-10%" width="180%" height="120%"><feGaussianBlur stdDeviation="4"/></filter><filter id="b7" x="-40%" y="-20%" width="180%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>`,
].join('')
const DEFS_MEDUSAS = apretar(DEFS_MEDUSA + medusa('ma', 'a', 97) + medusa('mb', 'b', 71) + '<g id="mini"><path d="M-30 1C-33-24-19-41 0-41C19-41 33-24 30 1C20 7 10 2 0 6C-10 2-20 7-30 1Z" fill="url(#cama)"/><path d="M-22 4C-26 40-14 66-20 104M-10 4C-6 44-16 70-8 122M2 4C8 40-2 74 6 112M14 4C10 44 22 66 14 100M24 3C28 34 18 60 24 88" fill="none" stroke="url(#hila)" stroke-width="2"/></g>')

const RAYOS = ([[180, 60, -210, 150], [420, 34, 60, 120], [560, 90, 230, 230], [820, 40, 560, 130], [980, 76, 720, 220], [1250, 46, 1010, 150], [1440, 70, 1230, 210]] as const)
  .map(([x, w, x2, w2], i) => `<path d="M${x} -2560H${x + w}L${x2 + w2} ${-1080 - (i % 3) * 130}H${x2}Z"${x > 500 && x < 1100 ? ' fill-opacity=".62"' : ''}/>`)
  .join('')

const NIEVE = [0, 1].map(k => {
  let d = ''
  for (let i = 0; i < 130; i++) {
    const [x, y] = [ent(-20, 1620), ent(0, 1000)]
    if (i < 100) d += `M${Math.round(x)} ${Math.round(y)}h.1`
  }
  return `<path id="nv${k}" d="${d}" stroke="#d5f2ff" stroke-opacity="${k ? 0.34 : 0.2}" stroke-width="${k ? 2.6 : 1.7}" stroke-linecap="round"/>`
})

const planta = (x: number, y: number, e: number, f: 0 | 1 | 2, color: string, ancho: number, giro = 0, luz = '') => {
  const lugar = `transform="translate(${x} ${y}) rotate(${giro}) scale(${e})"`
  return `<use href="#fa${f}" ${lugar} stroke="${color}" stroke-width="${ancho}"/>${luz ? `<use href="#fp${f}" ${lugar} stroke="${luz}"/>` : ''}`
}

const REP_ALTA = repisa(1196, -1476, 310, 104, 'a')
const REP_MEDIA = repisa(1214, -260, 296, 92, 'b')
const REP_IZQ = repisa(1232, -900, 270, 80, 'b')

const muro = (ps: { d: string; luz: string; sombra: string }[], id: string, k: number) =>
  `<path d="${ps.map(p => p.d).join('')}" fill="url(#${id})"/><path d="${ps.map(p => p.sombra).join('')}" fill="#010810" fill-opacity="${f1(k * 0.24)}"/><path d="${ps.map(p => p.luz).join('')}" fill="url(#luzmuro)" fill-opacity="${k}"/>`

const MURO_LEJOS = muro([IZQ_LEJOS, DER_LEJOS], 'lejos', 0.5)
const MURO_MEDIO = muro([IZQ_MEDIO, DER_MEDIO], 'medio', 0.9)
const MURO_CERCA = muro([IZQ_CERCA, DER_CERCA], 'cerca', 0.8)

// Las plantas van detrás de su repisa: la base queda dentro de la roca.
const ARRECIFE = apretar([
  planta(1474, -1480, 1.25, 1, '#1f6d86', 3.2, 9),
  planta(1256, -1466, 0.8, 0, '#c4557a', 3, -10),
  domo(1296, -1470, 24, 15, '#a86a86'),
  planta(1340, -1476, 1.15, 1, '#d08a50', 2.7, 5),
  domo(1378, -1478, 17, 11, '#5f8f86'),
  planta(1398, -1482, 0.95, 0, '#8463b4', 2.9, 6),
  esponja(1220, -1463, 26, 11, -12),
  esponja(1231, -1464, 36, 13, 3),
  esponja(1312, -1470, 44, 15, -4),
  esponja(1326, -1470, 31, 13, 9),
  REP_ALTA,
].join(''))
const CORNISA = apretar([planta(1290, -892, 0.9, 2, '#5a86ad', 2.6, -6, '#c4f4ff'), esponja(1340, -898, 52, 17, -5), esponja(1357, -899, 36, 15, 7), esponja(1392, -903, 28, 12, 10), REP_IZQ].join(''))
const JARDIN = apretar([
  planta(1430, -262, 1.2, 1, '#1b3f63', 3, 8, '#7fc8ff'),
  planta(1282, -250, 0.95, 2, '#3f77a0', 2.5, -9, '#9df3ff'),
  domo(1312, -254, 17, 10, '#335a80'),
  planta(1396, -262, 0.95, 0, '#5563a8', 2.7, 10, '#d5b8ff'),
  esponja(1328, -255, 52, 17, -9),
  esponja(1343, -256, 68, 20, 2),
  esponja(1362, -257, 40, 16, 11),
  esponja(1244, -246, 30, 11, -10),
  esponja(1254, -247, 21, 10, 8),
  REP_MEDIA,
].join(''))

const [SX, SY] = [1288, 392]
const LOMA = apretar(`<path d="${LOMA_ATRAS}" fill="url(#loma)"/>`)
const PISO = [
  `<defs><path id="fondo" d="${SUELO}"/></defs><use href="#fondo" fill="url(#suelo)"/>`,
  ROCAS + planta(88, 726, 0.75, 2, '#24506b', 2.6, -6, '#9df3ff') + planta(436, 742, 0.5, 1, '#1f4761', 3, 5, '#8fe9ff'),
]
const HUMOS = FUM.map((f, i) => `<g transform="translate(${f1(-f.boca[0])} ${f1(-f.boca[1])})">${humo(f.boca, [150, 300, 220][i]!, [0.55, 1, 0.8][i]!, [16, 40, 26][i]!)}</g>`).map(apretar)
const CALOR = brillos([[1462, 716, 150], [1540, 700, 90], [1376, 726, 80]], 'calor')
const BOCAS = brillos(FUM.map(f => [f.boca[0], f.boca[1], 34]), 'calor')
const ESQUINA = esquina('ind', 138)

const HAZ_A = HAZ('hazA', 690, 170, 0.62)
const HAZ_B = HAZ('hazB', 570, 154, 0.9)
const HAZ_C = HAZ('hazC', 430, 96, 0.8)
const BURBUJA = (ps: [number, number, number][]) => `<path d="${ps.map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join('')}" fill="none" stroke="#cdf2ff" stroke-opacity=".6" stroke-width="1.4"/>`
const ESTELA = [BURBUJA([[0, 0, 4], [11, -22, 2.6], [-3, -44, 5]]), BURBUJA([[6, 4, 3], [-4, -16, 5.4], [9, -38, 2.4]]), BURBUJA([[-6, 0, 2.6], [8, -12, 4.4], [1, -34, 3.4]])]
const RAFAGA = [BURBUJA([[-58, 0, 8], [-40, -26, 5], [-24, 6, 11], [-8, -18, 6], [22, 4, 7]]), BURBUJA([[48, -8, 10], [70, 8, 6], [96, -20, 8], [120, 2, 5], [-78, 10, 5]]), BURBUJA([[-34, 0, 6], [6, -10, 9], [38, 6, 5], [84, -4, 7], [112, -26, 4]])]

// La oleada del commit: el plancton se enciende por anillos, desde el batiscafo hacia afuera.
const { r: rnd2, n: ent2 } = azar(77)
const ANILLOS = 6
const OLEADA = (() => {
  const grupos: P[][] = Array.from({ length: ANILLOS }, () => [])
  while (grupos.flat().length < 150) {
    const [x, y] = [ent2(-10, 1610), ent2(90, 910)]
    if ((x > 430 && x < 1140 && rnd2() < 0.8) || (x < 230 && y > 740)) continue
    const d = Math.hypot(x - SX, y - SY)
    if (d < 150) continue
    grupos[Math.min(ANILLOS - 1, Math.floor(d / 215))]!.push([x, y])
  }
  return grupos.map((g, i) => {
    const [halo, nucleo] = i % 2 ? ['#b06bff', '#f3e2ff'] : ['#35c8f0', '#eaffff']
    return `<defs><path id="ol${i}" d="${g.map(([x, y]) => `M${Math.round(x)} ${Math.round(y)}h.1`).join('')}" stroke-linecap="round"/></defs>${[[halo, 0.16, 24], [halo, 0.4, 12], [nucleo, 1, 4.6]].map(([c, o, w]) => `<use href="#ol${i}" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}"/>`).join('')}`
  })
})()

const PLANCTON = [0, 1].map(k => {
  const ps: P[] = []
  while (ps.length < 15) {
    const p: P = [ent2(k ? 1190 : 60, k ? 1570 : 440), ent2(200, 780)]
    if (p[0] > 230 || p[1] < 700) ps.push(p)
  }
  return luces(`pk${k}`, ps, 7)
})

const CALAMAR =
  '<circle r="58" fill="url(#cian)" fill-opacity=".34"/><path d="M-16-2C-30-10-40-4-56-11M-16-1C-32-4-44 1-60-3M-16 0C-30 3-46 5-58 4M-16 1C-30 9-40 7-54 13" fill="none" stroke="#9fd8f5" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>' +
  '<path d="M37 0C29-16 18-17 8-9V9C18 17 29 16 37 0Z" fill="#7e9fe8" fill-opacity=".75"/><path d="M40 0C26-9 6-11-8-7C-14-9-20-6-20 0C-20 6-14 9-8 7C6 11 26 9 40 0Z" fill="url(#calamar)"/><circle cx="-13" cy="-2" r="2.6" fill="#04101c"/><path d="M-2-3h.1M8-4h.1M18-3.4h.1M3 3h.1M13 3.4h.1M23 1h.1" stroke="#eaffff" stroke-width="2.6" stroke-linecap="round"/>'

const MOTAS = (() => {
  let d = ''
  for (let i = 0; i < 34; i++) {
    const x = ent2(60, 520)
    d += `M${Math.round(x)} ${Math.round(ent2(-0.2, 0.2) * x)}h.1`
  }
  return `<path d="${d}" stroke="#eefbff" stroke-opacity=".85" stroke-width="2.6" stroke-linecap="round"/>`
})()

const CHORRO = '<path d="M-3 0L-13-78Q0-92 13-78L3 0Z" fill="url(#chorro)" fill-opacity=".7"/>'
const ESPUMA = [0, 1, 2].map(() => {
  let d = ''
  for (let i = 0; i < 16; i++) {
    const l = ent2(6, 96)
    d += `M${f1(l * ent2(-0.2, 0.2))} ${-Math.round(l)}h.1`
  }
  return `<path d="${d}" stroke="#f0fbff" stroke-width="5" stroke-opacity=".8" stroke-linecap="round"/>`
})

const DEFS_EVENTO: Record<string, string> = {
  fugaz: '<linearGradient id="calamar"><stop offset="0" stop-color="#8fd8ff"/><stop offset=".55" stop-color="#8f9cf2"/><stop offset="1" stop-color="#c78df0"/></linearGradient>',
  cometa: radial('onda', [[0, '#7fe9ff', 0], [0.66, '#7fe9ff', 0], [0.88, '#9fe4ff', 0.2], [0.96, '#c9a8ff', 0.09], [1, '#c9a8ff', 0]]),
  envio: radial('baliza', [[0, '#ffd9cc', 0.9], [0.12, '#ff7a5c', 0.5], [0.42, '#f2452e', 0.13], [1, '#f2452e', 0]]),
  rayo: radial('alarma', [[0, '#ff6a4d', 0.6], [0.3, '#f2321c', 0.3], [0.65, '#d8210f', 0.08], [1, '#d8210f', 0]]) + '<linearGradient id="chorro" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-90"><stop offset="0" stop-color="#f4fdff" stop-opacity=".95"/><stop offset=".5" stop-color="#cfefff" stop-opacity=".45"/><stop offset="1" stop-color="#a9dcf5" stop-opacity="0"/></linearGradient>',
}

// Cada final de animación cuesta un repintado: las de un evento comparten inicio y duración, y el escalonado va en los keyframes.
const D_EV = 2.8
const escalon = (clase: string, pasos: [number, string][]) => `.${clase}{opacity:0;animation:${clase} ${D_EV}s linear 1 both}@keyframes ${clase}{${pasos.map(([seg, d], i) => `${i === 0 && seg > 0 ? '0%,' : ''}${f1(Math.min(100, (seg / D_EV) * 100))}%${i === pasos.length - 1 && seg < D_EV ? ',100%' : ''}{${d}}`).join('')}}`
const escalones = (clase: string, inicios: number[], dura: number, pasos: [number, string][]) => inicios.map((ini, i) => escalon(`${clase}${i}`, pasos.map(([q, d]) => [ini + dura * q, d]))).join('')

const CSS_EVENTO: Record<string, string> = {
  fugaz:
    '.cq{opacity:0;animation:cq 2.6s linear 1 both}@keyframes cq{0%{opacity:0;transform:translate(-40px,652px) rotate(-22deg) scale(1.15,.85);animation-timing-function:cubic-bezier(.1,.75,.35,1)}5%{opacity:1}28%{opacity:1;transform:translate(118px,584px) rotate(-24deg) scale(.95,1.05);animation-timing-function:cubic-bezier(.1,.75,.35,1)}54%{opacity:1;transform:translate(258px,506px) rotate(-31deg) scale(.82,.9);animation-timing-function:cubic-bezier(.1,.75,.35,1)}78%{opacity:.8;transform:translate(368px,424px) rotate(-38deg) scale(.6,.66);animation-timing-function:cubic-bezier(.1,.75,.35,1)}100%{opacity:0;transform:translate(448px,352px) rotate(-42deg) scale(.4)}}',
  cometa:
    `.on{transform-origin:${SX}px ${SY}px}` +
    escalones('on', Array.from({ length: ANILLOS }, (_, i) => 0.05 + i * 0.17), 1.8, [[0, 'opacity:0;transform:scale(.95)'], [0.22, 'opacity:1'], [0.55, 'opacity:.8'], [1, 'opacity:0;transform:scale(1.04)']]) +
    escalon('of', [[0, 'opacity:0;transform:scale(.08);animation-timing-function:ease-out'], [0.2, 'opacity:1;transform:scale(.34)'], [0.7, 'opacity:.7;transform:scale(.74)'], [2, 'opacity:0;transform:scale(1.02)']]),
  envio:
    escalon('bo', [[0, 'opacity:0;transform:translate(0,0)'], [0.03, 'opacity:1;animation-timing-function:cubic-bezier(.5,0,.8,.6)'], [0.8, 'transform:translate(9px,-62px) rotate(7deg)'], [1.55, 'transform:translate(-5px,-196px) rotate(-6deg)'], [2.25, 'opacity:1;transform:translate(7px,-356px) rotate(5deg)'], [2.7, 'opacity:1;transform:translate(0,-476px)']]) +
    '.pp{animation:pp 2.8s linear 1 both}@keyframes pp{0%,1%{opacity:1;transform:none}2%,86%{opacity:0;transform:translateY(12px) scale(.4)}100%{opacity:1;transform:none}}' +
    '.bz{animation:bz .32s ease-in-out infinite alternate}@keyframes bz{from{opacity:.35}to{opacity:1}}' +
    escalones('be', [0.8, 1.2, 1.5, 1.8, 2], 0.8, [[0, 'opacity:0;transform:translateY(12px) scale(.5)'], [0.25, 'opacity:.8'], [1, 'opacity:0;transform:translateY(-34px) scale(1.1)']]),
  compacta:
    escalones('la', [0.24, 0.12, 0], 1.7, [[0, 'opacity:0;transform:none'], [0.01, 'opacity:1;animation-timing-function:cubic-bezier(.45,0,.85,.7)'], [1, 'opacity:1;transform:translate(var(--x),640px) rotate(var(--g))']]) +
    '.pl{animation:pl 2.8s linear 1 both}@keyframes pl{0%{opacity:1}1%,84%{opacity:0;transform:translateY(-5px)}100%{opacity:1;transform:none}}' +
    escalones('bb', [0.05, 0.31, 0.57], 1.9, [[0, 'opacity:0;transform:translateY(34px) scale(.5)'], [0.14, 'opacity:1'], [0.6, 'opacity:.7'], [1, 'opacity:0;transform:translateY(-250px) scale(1.2)']]) +
    '.sc{animation:sc 2.8s ease-in-out 1 both}@keyframes sc{0%,100%{transform:none}22%{transform:translateY(-34px)}48%{transform:translateY(-14px)}66%{transform:translateY(-20px)}}',
  rayo:
    '.sr{animation:sr 2.8s linear 1 both}@keyframes sr{0%,43%,100%{transform:none}3%{transform:translate(7px,-3px) rotate(1.8deg)}8%{transform:translate(-6px,3px) rotate(-1.6deg)}13%{transform:translate(5px,2px) rotate(1.2deg)}19%{transform:translate(-4px,-2px) rotate(-.9deg)}26%{transform:translate(2px,1px) rotate(.5deg)}34%{transform:translate(-1px,0) rotate(-.2deg)}}' +
    '.fk{animation:fk 2.8s linear 1 both}@keyframes fk{0%,100%{opacity:1}4%{opacity:.15}9%{opacity:.85}14%{opacity:.1}30%{opacity:.2}35%{opacity:.7}40%,62%{opacity:.25}84%{opacity:1}}' +
    '.ra{opacity:0;animation:ra 2.8s ease-in-out 1 both}@keyframes ra{0%,25%,52%,100%{opacity:0}9%,16%,35%,43%,61%,78%{opacity:1}}' +
    escalon('jt', [[0, 'opacity:0;transform:scaleY(.1)'], [0.12, 'opacity:1;transform:scaleY(1.08)'], [0.35, 'transform:scaleY(.86)'], [0.6, 'transform:scaleY(1.04)'], [0.87, 'transform:scaleY(.8)'], [1.2, 'opacity:.9;transform:scaleY(.92)'], [1.6, 'opacity:.6;transform:scaleY(.6)'], [2.3, 'opacity:0;transform:scaleY(.15)']]) +
    [0, 0.2, 0.4].map((ini, i) => escalon(`jb${i}`, [0, 1, 2, 3].flatMap((n): [number, string][] => [[ini + n * 0.6, 'opacity:0;transform:scale(.45)'], [ini + n * 0.6 + 0.15, 'opacity:.95'], [ini + n * 0.6 + 0.59, 'opacity:0;transform:translateY(-52px) scale(1.25)']]))).join('') +
    escalones('be', [0.12, 0.52, 0.92], 1.2, [[0, 'opacity:0;transform:translateY(30px) scale(.5)'], [0.2, 'opacity:.9'], [1, 'opacity:0;transform:translateY(-120px) scale(1.2)']]),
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
  return figura(REPOSO, evento(escala(U, patas + respira + (s.espera ? GLOBO : '') + (s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''))))
}

// Ayudantes: cada uno llega en su propia cápsula desde el borde derecho.
const PUESTOS: P[] = [[1222, 596], [1350, 566], [1462, 510]]
const SALIDA = 1680
const CAPSULA =
  '<g id="cap"><path d="M20-9H37C41-9 43-5 43 0C43 5 41 9 37 9H20Z" fill="url(#casq)"/><path d="M43-8h6v16h-6z" fill="#647a88"/><path d="M-14 30H16V33H-14ZM-9 24h3v7h-3zM8 24h3v7h-3z" fill="#7b909e"/><circle r="27" fill="#33495a"/><circle r="24" fill="url(#cab)"/><circle r="24" fill="url(#luzcab)" fill-opacity=".7"/><path d="M-19 15A24 24 0 0 0 19 15Z" fill="#0c1a25"/></g>' +
  '<g id="cav"><circle r="24" fill="url(#vidrio)"/><path d="M-20-6C-18-15-10-21-2-21C-10-18-15-12-17-3C-18-2-20-3-20-6Z" fill="#fff" fill-opacity=".32"/><path fill-rule="evenodd" d="M-27 0a27 27 0 1 0 54 0a27 27 0 1 0-54 0ZM-23.5 0a23.5 23.5 0 1 0 47 0a23.5 23.5 0 1 0-47 0Z" fill="url(#aro)"/><path d="M-9-25C-7-31 7-31 9-25L6-22H-6Z" fill="#d9952c"/><circle r="26" cx="-27" cy="4" fill="url(#foco)" fill-opacity=".6"/></g>'
function capsulas(s: Estado, ahoraMs: number, ev: string | null, reglas: string[]) {
  const retraso = retrasoEvento(s, ahoraMs)
  let hay = false
  const html = PUESTOS.map((puesto, i) => {
    const fuera: P = [SALIDA, puesto[1] - 20 + i * 14]
    const entra = i >= s.ayudantesAntes && i < s.ayudantes
    const sale = i >= s.ayudantes && i < s.ayudantesAntes
    if (!entra && !sale && i >= s.ayudantes) return ''
    const p = entra ? paseo(`kae${i}`, fuera, puesto, s.ayudantesMs, ahoraMs, i * 0.7) : sale ? paseo(`kas${i}`, puesto, fuera, s.ayudantesMs, ahoraMs, (PUESTOS.length - i) * 0.5) : null
    if (sale && !p?.vivo) return ''
    if (p?.vivo) reglas.push(p.css)
    hay = true
    const nave = `<g${sale ? ' transform="scale(-1 1)"' : ''}><use href="#cap"/><g transform="translate(0 17)">${escala(1.9, sprite({ mira: -1 }))}</g><use href="#cav"/></g>`
    const salta = ev === 'cometa' || ev === 'envio' ? `<g class="kxh" style="animation-delay:${retraso(i * 0.12)}">${nave}</g>` : nave
    return figura(sale ? fuera : puesto, `<g class="po" style="animation-delay:${enFase(ahoraMs, 5.2, i * 1.7)}">${salta}</g>`, p?.vivo ? `${entra ? 'kae' : 'kas'}${i}` : '')
  }).join('')
  if (hay) reglas.push('.po{animation:po 2.6s ease-in-out infinite alternate}@keyframes po{from{transform:translateY(-4px) rotate(-2deg)}to{transform:translateY(5px) rotate(2deg)}}')
  return { html, hay }
}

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
  const baja = muestreada(s.contextoMs, ahoraMs)
  const planos = new Set<number>()
  const mundo = (k: number, html: string) => {
    if (html === '') return ''
    if (z !== zA && !planos.has(k)) reglas.push(baja(`w${k}`, p => `transform:translateY(${f1((alzada(mezcla(cA, c, p)) * k) / 100)}px)`))
    planos.add(k)
    return `<g class="w${k}" style="transform:translateY(${f1((z * k) / 100)}px)">${html}</g>`
  }
  const seVe = (y0: number, y1: number) => y0 + Math.min(z, zA) < 1000 && y1 + Math.max(z, zA) > 0
  const zona = (y0: number, y1: number, html: string) => (seVe(y0, y1) ? html : '')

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
  const en = (x: number, y: number, giro: number, e: number, html: string) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${e})">${html}</g>`
  const medusita = (id: string, x: number, y: number, e: number, giro: number, extra: number) => en(x, y, giro, e, bucle('md', 17, 1.3, extra, bucle('mp', 5.2, 1.6, extra, `<use href="#${id}"/>`)))

  const compacta = ev === 'compacta'
  const falla = ev === 'rayo'
  const vuela = ev === 'envio'
  const nave = (html: string) => `<g transform="translate(${SX} ${SY})">${compacta ? `<g class="sc" ${ret}>` : falla ? `<g class="sr" ${ret}>` : '<g>'}<g class="su" style="transform:rotate(-2deg);${fase(15, 1.6, 0, 2)}">${html}</g></g></g>`
  const parpadea = (html: string) => (falla ? `<g class="fk" ${ret}>${html}</g>` : html)

  const haces = hayLuz
    ? nave(
        conCalma(
          parpadea(
            `<g transform="translate(-114 -61) rotate(152)">${bucle('vb', 14, K, 0, `<g ${aHaz('ha', 0.25, 0.24)}>${HAZ_A}${alTrabajar(bucle('mo', 9, K, 0, MOTAS))}</g>`)}</g>` +
              alTrabajar(`<g transform="translate(-85 -77) rotate(138)">${bucle('vb', 11, K, 4, `<g ${aHaz('hc', 0.25, 0.24)}>${HAZ_C}</g>`)}</g>`) +
              `<g transform="translate(-2 76) rotate(92)"><g ${aHaz('hb', 0.26, 0.22)}>${HAZ_B}</g></g>`,
          ),
        ),
      )
    : ''
  const foco = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})"><g ${enLimite('fo', b => `transform:scale(${o2(0.35 + 0.65 * potencia(b))});opacity:${o2(potencia(b))}`)}><circle r="${r}" fill="url(#foco)"/></g></g>`

  const cercania = (alto: number) => o2(Math.max(0, 1 - alto / 460))
  if (z !== zA && (cercania(z) > 0 || cercania(zA) > 0)) reglas.push(baja('ch', p => `opacity:${cercania(alzada(mezcla(cA, c, p)))}`))
  const charco = hayLuz && (cercania(z) > 0 || cercania(zA) > 0) ? conCalma(parpadea(`<g class="ch" opacity="${cercania(z)}"><g ${enLimite('cl', b => `opacity:${o2(potencia(b))}`)}><use href="#fondo" fill="url(#charco)"/></g></g>`)) : ''

  const hayMedusas = seVe(-1120, -270)
  const fauna =
    zona(-2100, -1720, `<g fill="#3c93b1" fill-opacity=".5">${bucle('pz', 21, K, 3, `<path d="${CARDUMEN_C}"/>`)}</g>${en(262, -1900, 0, 1, bucle('mt', 26, 1.5, 0, `<g transform="rotate(-52) scale(1 .9)">${bucle('al', 6.8, 1.5, 0, MANTA)}</g>`))}`) +
    zona(-1740, -1560, `<g fill="#7cc7d8" fill-opacity=".8">${bucle('pz', 16, K, 0, `<path d="${CARDUMEN_I}"/>`)}</g><g fill="#6fbccf" fill-opacity=".75">${bucle('pz', 18, K, 7, `<path d="${CARDUMEN_D}"/>`)}</g>`) +
    zona(-1620, -1270, ARRECIFE) +
    zona(-1030, -720, CORNISA) +
    (hayMedusas
      ? `<g opacity=".5">${bucle('md', 23, 1.3, 9, MEDUSITAS)}</g>` + medusita('mb', 352, -1010, 0.34, -14, 5) + medusita('mb', 412, -752, 0.3, 14, 11) + medusita('ma', 268, -664, 1, 9, 0) + medusita('ma', 410, -455, 0.36, -10, 8)
      : '') +
    zona(-400, -70, JARDIN) +
    zona(-280, -20, bucle('pz', 19, K, 5, LINTERNAS)) +
    zona(10, 270, `${en(0, 0, 0, 1, bucle('md', 21, 1.3, 4, SIFON))}`) +
    zona(30, 260, en(1520, 138, 0, 0.92, bucle('md', 19, 1.3, 13, `<g class="ti" style="${fase(6.4, 1, 0, 2)}"><circle cx="-62" cy="-40" r="92" fill="url(#senuelo)"/></g>${RAPE}`)))
  const titila = (html: string, D: number, extra: number) => bucle('ti', D, 1.4, extra, html)
  const fondo =
    zona(100, 1000, NAUFRAGIO + titila(COLONIA[0]!, 7.4, 0) + titila(COLONIA[1]!, 9.8, 3)) +
    zona(200, 1000, FUM.map((f, i) => `<g transform="translate(${f1(f.boca[0])} ${f1(f.boca[1])})">${bucle('hu', 12 + i * 3, 1.5, i * 4, HUMOS[i]!)}</g>`).join('') + CALOR + FUM.map(f => f.svg).join('') + titila(BOCAS, 5.6, 1) + GUSANOS)

  const calamar = ev === 'fugaz' ? `<g class="cq" ${ret}>${CALAMAR}</g>` : ''
  const oleada = ev === 'cometa' ? `<g transform="translate(${SX} ${SY})"><g class="of" ${ret}><circle r="1240" fill="url(#onda)"/></g></g>${OLEADA.map((g, i) => `<g class="on on${i}" ${ret}>${g}</g>`).join('')}` : ''
  const caida = compacta ? `<g transform="translate(${SX} ${SY})">${LASTRE.map((p, i) => `<g class="la${i}" style="--x:${[-16, 12, -5][i]}px;--g:${[-38, 52, 24][i]}deg;transform-origin:46px ${86 + i * 6}px;animation-delay:${retraso()}">${p}</g>`).join('')}</g>` : ''

  const senal = ev === 'aprueba' || ev === 'reprueba' ? SENAL[ev] : null
  if (senal) reglas.push(`.sl{opacity:0;animation:sl 2.6s ease-out 1 both}@keyframes sl{${senal[1]}}`)
  const vidrio = (color: string) => `<path d="M-3.5-5h7l.8 9h-8.6z" fill="${color}"/>`
  const luzSenal = senal ? `<g transform="translate(${MASTIL[0]} ${MASTIL[1]})"><g class="sl" ${ret}><circle r="130" fill="url(#senal)"/>${vidrio(senal[0])}<circle r="2.6" fill="#fff"/></g></g>` : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${FARO_TORRE[0]} ${FARO_TORRE[1]})`, 200, `<path transform="translate(${-FARO_TORRE[0]} ${-FARO_TORRE[1]})" d="${TORRE}M-44-56C-24-70 6-74 34-71C62-68 90-54 110-38C70-52 10-56-44-56Z" fill="${AMBAR}" fill-opacity=".34"/><path d="M-13 3C-13-10-7-15 0-15C7-15 13-10 13 3Z" fill="${AMBAR}"/><path d="M-6 1C-6-6-3-10 0-10C3-10 6-6 6 1Z" fill="#fff0cc"/>`)

  const reposaBoya = vuela ? `<g class="pp" ${ret}>${BOYA}</g>` : BOYA
  const reposaLastre = compacta ? `<g class="pl" ${ret}>${LASTRE.join('')}</g>` : LASTRE.join('')
  const consola = `<g ${aViva}><path d="M-46 23L-30 17L-28 22L-44 29Z" fill="#7ff2cf" fill-opacity=".85"/>${alTrabajar(`<g class="ti" style="${fase(1.4, 1, 0, 2)}"><path d="M-46 23L-30 17L-28 22L-44 29Z" fill="#eafff8"/></g>`)}</g><path d="M-41 33l4-1.6l1 3l-4 1.6zM-34 30l4-1.6l1 3l-4 1.6z" fill="#ffb25e"/>`
  const batiscafo = nave(
    (falla ? `<g class="ra" ${ret}><circle cx="-10" r="300" fill="url(#alarma)"/></g>` : '') +
    submarino({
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
    }) +
      (hayLuz ? conCalma(parpadea(foco(-114, -61, 110) + foco(-2, 76, 66) + alTrabajar(foco(-85, -77, 70)))) : '') +
      (falla ? `<g class="ra" ${ret}><circle cx="-10" r="270" fill="url(#alarma)" fill-opacity=".3"/><circle cx="52" cy="-8" r="16" fill="#ff4a30" fill-opacity=".8"/></g><g transform="translate(-16 -66) rotate(-9)"><g class="jt" ${ret}>${CHORRO}</g>${ESPUMA.map((e, i) => `<g class="jb${i}" ${ret}>${e}</g>`).join('')}</g>${RAFAGA.map((b, i) => `<g transform="translate(${-30 + i * 6} -190) scale(.6)"><g class="be${i}" ${ret}>${b}</g></g>`).join('')}` : '') +
      (compacta ? RAFAGA.map((b, i) => `<g transform="translate(0 74)"><g class="bb${i}" ${ret}>${b}</g></g>`).join('') : '') +
      luzSenal +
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
  const fila = (y: number, i: 0 | 1, etiqueta: string, v: number | null, previo: number | null, antes: number | null, funde: boolean, color: string) => {
    const corre = (k: number) => `transform:translateX(${f1(152 * (k - 1))}px)`
    const [k, kA] = [unidad(v, 0), unidad(antes, 0)]
    if (k !== kA) reglas.push(pasada(i ? s.limiteMs : s.contextoMs, ahoraMs)(`xr${i}`, corre(kA)))
    return (
      `<text x="14" y="${y}" class="et">${etiqueta}</text><text x="166" y="${y + 2}" class="va${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text x="166" y="${y + 2}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}` +
      `<g transform="translate(14 ${y + 10})"><rect width="152" height="6" rx="3" fill="#03101a"/><g clip-path="url(#barra)"><rect class="xr${i}" style="${corre(k)}" width="152" height="6" rx="3" fill="${color}"/></g></g>`
    )
  }
  const indicador =
    `<g class="ind"><rect width="180" height="110" rx="14" fill="#0a1c29"/><rect width="180" height="110" rx="14" fill="url(#aro)" fill-opacity=".34"/><rect x="5" y="5" width="170" height="100" rx="10" fill="#071722"/><path d="M9.5 7.5a2 2 0 1 0 .01 0zM170.5 7.5a2 2 0 1 0 .01 0zM9.5 98.5a2 2 0 1 0 .01 0zM170.5 98.5a2 2 0 1 0 .01 0z" fill="#8398a5"/>` +
    `${fila(32, 0, etq.contexto, s.contexto, s.contextoTxt, antesC, fundeC, '#6fe3f2')}${fila(76, 1, etq.limite, s.limite, s.limiteTxt, antesL, fundeL, '#ffb25e')}</g>`

  const ayuda = s.clawd ? capsulas(s, ahoraMs, ev, reglas) : { html: '', hay: false }
  if (s.clawd && (ev === 'cometa' || vuela)) reglas.push(CSS_FIESTA)
  if (s.clawd && falla) reglas.push(CSS_TROPIEZO)
  const defs =
    DEFS +
    (hayMedusas || seVe(10, 270) ? DEFS_MEDUSAS : '') +
    (seVe(-1620, -70) || seVe(640, 1000) ? DEFS_CORAL : '') +
    (seVe(-280, -20) ? LINTERNA : '') +
    (s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (ev === 'cometa' || vuela ? DEFS_FIESTA : '') : '') +
    (ayuda.hay ? CAPSULA : '') +
    (DEFS_EVENTO[ev ?? ''] ?? '') +
    (senal ? radial('senal', [[0, senal[0], 0.75], [0.1, senal[0], 0.42], [0.36, senal[0], 0.13], [1, senal[0], 0]]) : '')
  const cuerpo = `
${mundo(100, `<rect x="-40" y="-2600" width="1680" height="3700" fill="url(#agua)"/>${zona(-2600, -1050, `<g class="ti" style="${fase(18, 1, 0, 2)}"><g fill="url(#rayo)" filter="url(#b14)">${RAYOS}</g></g>`)}`)}
${mundo(80, MURO_LEJOS)}${bucle('nv', 130, 3, 0, `${NIEVE[0]}<use href="#nv0" y="-1000" stroke="#d5f2ff" stroke-opacity=".2" stroke-width="1.7" stroke-linecap="round"/>`, false)}
${mundo(100, MURO_MEDIO)}${mundo(55, zona(400, 1300, LOMA))}
${mundo(100, fondo + fauna)}
${haces}${caida}
${mundo(100, zona(640, 1300, PISO[0]! + charco + PISO[1]!))}
${calamar}${mundo(112, MURO_CERCA)}${bucle('nv', 92, 3, 40, `${NIEVE[1]}<use href="#nv1" y="-1000" stroke="#d5f2ff" stroke-opacity=".34" stroke-width="2.6" stroke-linecap="round"/>`, false)}
${alTrabajar(PLANCTON.map((p, i) => bucle('ti', 5 + i * 1.6, 1.3, i * 2, bucle('md', 13, 1.3, i * 5, p))).join(''))}${oleada}${conCalma(`<g ${enLimite('ca', b => `opacity:${o2(0.25 + 0.75 * b)}`)}><circle cx="${SX - 60}" cy="${SY}" r="210" fill="url(#calido)"/></g>`)}
${ayuda.html}${estela}${batiscafo}${suelta}
${indicador}
</svg>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs><style>
.su{animation:su ease-in-out infinite alternate}@keyframes su{from{transform:translateY(-5px) rotate(-2.8deg)}to{transform:translateY(6px) rotate(-1.2deg)}}
.vb{animation:vb ease-in-out infinite alternate}@keyframes vb{from{transform:rotate(-3deg)}to{transform:rotate(4deg)}}
.gi{animation:gi linear infinite}@keyframes gi{from{transform:rotate(0)}to{transform:rotate(360deg)}}
.b1{animation:b1 ease-in-out infinite alternate}@keyframes b1{from{transform:rotate(-5deg)}to{transform:rotate(9deg)}}.b2{animation:b2 ease-in-out infinite alternate}@keyframes b2{from{transform:rotate(7deg)}to{transform:rotate(-15deg)}}
.nv{animation:nv linear infinite}@keyframes nv{from{transform:translateY(0)}to{transform:translateY(1000px)}}
.bu{opacity:0;animation:bu linear infinite}@keyframes bu{0%{opacity:0;transform:translateY(16px) scale(.6)}18%{opacity:.9}60%{opacity:.6}100%{opacity:0;transform:translate(10px,-150px) scale(1.1)}}
.md{animation:md ease-in-out infinite alternate}@keyframes md{from{transform:translate(-5px,14px)}to{transform:translate(6px,-16px)}}.mp{animation:mp ease-in-out infinite alternate}@keyframes mp{from{transform:scale(1.05,.95)}to{transform:scale(.94,1.05)}}
.mt{animation:mt ease-in-out infinite alternate}@keyframes mt{from{transform:translate(22px,18px)}to{transform:translate(-20px,-16px)}}.al{animation:al ease-in-out infinite alternate}@keyframes al{from{transform:scaleX(.86)}to{transform:scaleX(1.04)}}
.pz{animation:pz ease-in-out infinite alternate}@keyframes pz{from{transform:translate(16px,5px)}to{transform:translate(-20px,-6px)}}
.ti{animation:ti ease-in-out infinite alternate}@keyframes ti{from{opacity:.45}to{opacity:1}}
.hu{animation:hu ease-in-out infinite alternate}@keyframes hu{from{transform:skewX(-2.5deg)}to{transform:skewX(3deg)}}
.mo{animation:mo ease-in-out infinite alternate}@keyframes mo{from{opacity:.3;transform:translate(-16px,-5px)}to{opacity:1;transform:translate(18px,6px)}}
.et{font:600 10.5px 'Segoe UI',system-ui,sans-serif;letter-spacing:1.5px;fill:#9fc3d2}.va{font:700 19px 'Segoe UI',system-ui,sans-serif;fill:#e9fbff;text-anchor:end}
${CSS_EVENTO[ev ?? ''] ?? ''}${[...new Set(reglas)].join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>${cuerpo}`
}
