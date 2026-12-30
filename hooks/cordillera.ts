import { cuadrilla, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, CSS_TROPIEZO, DEFS_FIESTA, DEFS_SUENO, escala, faseAlParar, figura, paseo, recorrido, retrasoTarea, sombra, sprite, zetas, type Tarea } from './clawd.ts'
import { acortar, apretar, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, faseLunar, fundidoFijo, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unionItems, type Estado, type Compas, unCompas } from './comun.ts'
import { ADULTA, JOVEN, LEJANA, MACIZO, ROCA1, ROCA2, ROCA3, ROCA4, SUELO, VIEJA } from './cordillera-relieve.ts'

const { n, r } = azar(19)

// Un trazo por grupo: cada estrella es un punto de largo cero con extremo redondo.
const ESTRELLAS = Array.from({ length: 9 }, (_, i) => ({ w: [1.3, 2, 3][i % 3]!, dur: [5, 7, 9][Math.floor(i / 3)]!, d: i * 1.7, p: Array.from({ length: [18, 13, 6][i % 3]! }, () => [Math.round(n(0, 1600)), Math.round(n(0, 600))] as const).filter(([x, y]) => Math.hypot(x - 1330, y - 170) > 48).map(([x, y]) => `M${x} ${y}h0`).join('') }))
// Cada copo son tres puntos repartidos en alto y ancho: un tercio de las capas para la misma nevada.
const COPOS = Array.from({ length: 30 }, () => ({ d: [0, 1, 2].map(k => `M${Math.round(n(-80, 1680))}-${Math.round(20 + k * 98 + n(0, 80))}h0`).join(''), w: n(2, 6.4), dx: Math.round(n(-80, 80)), dur: n(12, 25), t: n(0, 25) }))

type P = [number, number]
const xy = (p: P) => `${+p[0].toFixed(1)} ${+p[1].toFixed(1)}`
const linea = (pts: P[]) => pts.map(xy).join('L')
const al = (a: number) => (r() * 2 - 1) * a

// Dos pasadas de desplazamiento del punto medio: la clave k queda en el índice 4k.
function quebrar(claves: P[], amp: number): P[] {
  let pts = claves
  for (let k = 0; k < 2; k++) {
    const sig: P[] = [pts[0]!]
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!]
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1])
      sig.push([(a[0] + b[0]) / 2 + al(0.06 * largo), (a[1] + b[1]) / 2 + al(amp * largo)], b)
    }
    pts = sig
  }
  return pts
}
const alturaEn = (pts: P[], x: number) => {
  const i = Math.max(1, pts.findIndex(p => p[0] >= x))
  const [a, b] = [pts[i - 1]!, pts[i]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}

// ---------- Frente: loma, sendero, coirón, rocas y araucarias ----------

const lomaEn = (x: number) => {
  const k = Math.min(SUELO.loma.length - 2, Math.max(0, (x + 40) / 12))
  const i = Math.floor(k)
  return mezcla(SUELO.loma[i]!, SUELO.loma[i + 1]!, k - i)
}
const redondea = (v: number) => +v.toFixed(1)
const corto = (d: string, dec = 0) => apretar(` d="${d}"`, dec).slice(4, -1)
const redondo = (v: number) => +v.toFixed(2)

// Sendero en perspectiva: [x, y, ancho]. Nace junto al letrero, pasa al pie de la roca de Clawd y sigue hasta el refugio.
type Paso = [number, number, number]
const SENDERO: Paso[] = [[352, 1012, 74], [338, 962, 50], [356, 918, 34], [392, 884, 25], [420, 858, 18], [418, 836, 13.5], [392, 816, 10.5], [352, 802, 8], [306, 793, 6], [262, 790, 4], [232, 789, 2]]
const RAMAL: Paso[] = [[418, 838, 11], [500, 846, 9], [620, 864, 8.5], [760, 880, 8], [900, 884, 8], [1040, 870, 8], [1150, 842, 8], [1230, 814, 8.5], [1286, 797, 10], [1303, 786, 15]]
function camino(pts: Paso[], sem: number) {
  const { r: q } = azar(sem)
  const borde = (lado: number) => pts.flatMap(([x, y, w], i): P[] => {
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!]
    const [dx, dy] = [b[0] - a[0], (b[1] - a[1]) * 2.4]
    const l = Math.hypot(dx, dy)
    const m = (w / 2) * (0.86 + 0.28 * q())
    return [[x - (dy / l) * m * lado, y + ((dx / l) * m * lado) / 2.4]]
  })
  const curva = (b: P[]) => b.slice(1).map((p, i) => { const s = b[i + 2]; return s ? `Q${xy(p)} ${xy([(p[0] + s[0]) / 2, (p[1] + s[1]) / 2])}` : `L${xy(p)}` }).join('')
  const [i, d] = [borde(1), borde(-1).reverse()]
  return `M${xy(i[0]!)}${curva(i)}L${xy(d[0]!)}${curva(d)}Z`
}
const CAMINOS = corto(camino(SENDERO, 5) + camino(RAMAL, 9))
// Huellas de ida y vuelta: puntos alargados que se achican con la distancia.
const HUELLAS = (() => {
  const { r: q } = azar(77)
  const grupos = ['', '', '']
  let [resto, lado] = [0, 1]
  SENDERO.slice(1, 9).forEach(([x1, y1, w1], i) => {
    const [x0, y0, w0] = SENDERO[i]!
    const l = Math.hypot(x1 - x0, (y1 - y0) * 1.6)
    for (; resto < l; lado = -lado) {
      const t = resto / l
      const w = mezcla(w0, w1, t)
      const e = Math.max(0.35, w / 40)
      grupos[w > 36 ? 0 : w > 18 ? 1 : 2] += `M${Math.round(mezcla(x0, x1, t) + lado * (3.6 * e + q()))} ${Math.round(mezcla(y0, y1, t))}h1`
      resto += 17 * e + 3
    }
    resto -= l
  })
  return grupos.map((d, i) => `<path d="${d}" stroke-width="${[4.6, 2.8, 1.5][i]}"/>`).join('')
})()
const cercaDe = (pts: Paso[], x: number, y: number, holgura: number) => pts.some(([a, b, w], i) => {
  const s = pts[i + 1]
  if (!s) return false
  const t = Math.min(1, Math.max(0, ((x - a) * (s[0] - a) + (y - b) * (s[1] - b)) / ((s[0] - a) ** 2 + (s[1] - b) ** 2)))
  return Math.hypot(x - a - t * (s[0] - a), (y - b - t * (s[1] - b)) * 2) < mezcla(w, s[2], t) / 2 + holgura
})

// Coirón: matas de champa en tres tamaños; hojas finas que se abren desde la base, las de la derecha con luna.
const { r: rm, n: nm } = azar(311)
function mata(w: number, h: number, hojas: number) {
  let [sombraM, claraM] = ['', '']
  for (let i = 0; i < hojas; i++) {
    const u = (i + rm()) / hojas * 2 - 1
    const x0 = u * w * 0.24
    const largo = h * (1 - 0.38 * u * u) * nm(0.72, 1.08)
    const a = u * 0.95 + nm(-0.16, 0.16)
    const g = h * 0.075
    const d = `M${redondea(x0)} 1L${redondea(x0 + Math.sin(a) * largo)} ${redondea(-Math.cos(a) * largo)}L${redondea(x0 + g)} 1Z`
    if (rm() < 0.42 + 0.3 * u) claraM += d
    else sombraM += d
  }
  return [sombraM, claraM] as const
}
const MATAS = ([[9, 8, 11], [15, 14, 14], [25, 23, 18]] as const).flatMap(([w, h, k], t) => [0, 1].map(v => ({ id: `c${t}${v}`, w, h, m: mata(w, h, k) })))
const DEFS_MATAS = apretar(MATAS.map(({ id, w, h, m }) => `<g id="${id}"><path d="M${redondea(-w * 0.62)} .8Q0 ${redondea(-h * 0.2)} ${redondea(w * 0.5)} .8Q0 ${redondea(h * 0.14)} ${redondea(-w * 0.62)} .8Z" fill="#0f0d22" fill-opacity=".55"/><path d="${m[0]}" fill="#4d4660"/><path d="${m[1]}" fill="#a2937f"/></g>`).join(''))

const ROCAS: { m: 1 | 2 | 3 | 4; x: number; y: number; e: number }[] = [
  { m: 4, x: 333, y: 792, e: 1 }, { m: 2, x: 390, y: 797, e: 0.86 },
  { m: 2, x: 566, y: 852, e: 0.7 }, { m: 3, x: 598, y: 857, e: 0.9 }, { m: 3, x: 1066, y: 866, e: 0.9 },
  { m: 2, x: 1134, y: 826, e: 0.72 }, { m: 3, x: 1108, y: 832, e: 0.8 }, { m: 1, x: 1452, y: 902, e: 1.15 }, { m: 3, x: 1398, y: 908, e: 1.3 }, { m: 2, x: 1512, y: 912, e: 1 },
  { m: 2, x: 1594, y: 868, e: 0.9 }, { m: 3, x: 1262, y: 936, e: 1.4 }, { m: 1, x: 20, y: 846, e: 0.8 }, { m: 3, x: 74, y: 838, e: 0.8 },
]
const enRoca = (x: number, y: number) => ROCAS.some(q => Math.abs(x - q.x) < [0, 46, 28, 18, 62][q.m]! * q.e && y > q.y - [0, 38, 30, 14, 38][q.m]! * q.e && y < q.y + 3)
const enCasa = (x: number, y: number) => x > 1226 && x < 1440 && y < 812
const LIBRES: [number, number, number][] = [[1226, 812, 44], [1410, 834, 46], [1522, 847, 70], [366, 797, 30]]
const COIRON = (() => {
  const { r: q, n: m } = azar(4711)
  const puestas: { x: number; y: number; id: string }[] = []
  for (let k = 0; k < 620 && puestas.length < 100; k++) {
    const f = q()
    const x = m(-10, 1610)
    const y = Math.round(lomaEn(x) + 4 + (1004 - lomaEn(x)) * f * f * 0.96)
    if (x > 460 && x < 1140 && q() < 0.62) continue
    const t = y > 930 ? 2 : y > 846 ? 1 : 0
    const sep = [15, 25, 44][t]!
    if (cercaDe(SENDERO, x, y, 5 + 5 * t) || cercaDe(RAMAL, x, y, 5) || enRoca(x, y) || enCasa(x, y) || LIBRES.some(([a, b, w]) => Math.abs(x - a) < w && Math.abs(y - b) < 13)) continue
    if (puestas.some(p => Math.hypot(p.x - x, (p.y - y) * 1.9) < sep * (0.5 + q()))) continue
    puestas.push({ x: Math.round(x), y, id: `c${t}${q() < 0.5 ? 0 : 1}` })
  }
  return puestas.sort((a, b) => a.y - b.y)
})()
// Nieve amontonada al pie de cada mata: aparece cuando la loma ya está casi cubierta.
const MONTONES = corto(COIRON.filter((q, i) => q.id[1] !== '0' && i % 5 < 3).map(({ x, y, id }, i) => {
  const w = [0, 11, 19][+id[1]!]! * (0.75 + ((i * 37) % 11) / 14)
  const [a, b] = [redondea(w * (0.9 + ((i * 53) % 7) / 9)), redondea(w * (0.8 + ((i * 29) % 9) / 8))]
  const h = redondea(w * (0.2 + ((i * 17) % 5) / 40))
  return `M${redondea(x - a)} ${redondea(y + 2)}q${redondea(a * 0.55)}-${redondea(h * 0.5)} ${a}-${h}t${b} ${h}q-${redondea(b * 0.6)} ${redondea(h * 0.8)}-${redondea(a + b)} 0Z`
}).join(''))

const TONOS_ROCA = ['#1c1a38', '#3a3762', '#6b6898'] as const
const DEFS_ROCAS = apretar([ROCA1, ROCA2, ROCA3, ROCA4].map((q, i) => `<g id="r${i + 1}"><path d="${q.masa}" fill="${TONOS_ROCA[0]}"/><path d="${q.medio}" fill="${TONOS_ROCA[1]}"/><path d="${q.claro}" fill="${TONOS_ROCA[2]}"/></g><path id="rn${i + 1}" d="${q.nieve}"/>`).join(''))
const SOMBRAS_ROCA = corto(ROCAS.map(({ m, x, y, e }) => {
  const w = [0, 46, 28, 18, 62][m]! * e
  return `M${x - w * 1.55} ${y + 2}Q${x - w * 0.7} ${y - w * 0.16} ${x + w * 0.9} ${y - 1}Q${x} ${y + w * 0.17} ${x - w * 1.55} ${y + 2}Z`
}).join(''))
const roca = ({ m, x, y, e }: (typeof ROCAS)[number]) => `<use href="#r${m}" transform="translate(${x} ${y})scale(${redondea(e * 50) / 100})"/>`

// Araucarias de tres edades. La cara superior del follaje es un mismo trazo: con luna y, encima, con nieve.
const ESPECIES = { v: VIEJA, a: ADULTA, j: JOVEN }
const DEFS_ARAUCARIAS = apretar(Object.entries(ESPECIES).map(([k, m]) => `<g id="a${k}"><path d="${m.masa}" fill="#0e1428"/><g fill="#20344e"><path d="M1-6L${redondea(m.h * 0.028)} ${-0.12 * m.h}L${redondea(m.h * 0.02)} ${redondea(-1.5 * m.h)}H1Z"/><path id="n${k}" d="${m.nieve}"/><use href="#n${k}" x="1" y="5"/></g><use href="#n${k}" fill="#56768e"/></g>`).join(''))
const sombraArbol = ({ k, x, y, e }: Arbol) => {
  const h = ESPECIES[k].h * e
  const w = h * (k === 'j' ? 0.26 : 0.2)
  return `M${x - w * 2.1} ${y + w * 0.26}Q${x - w * 0.7} ${y - w * 0.12} ${x + h * 0.03} ${y - 1.5}Q${x - w * 0.5} ${y + w * 0.36} ${x - w * 2.1} ${y + w * 0.26}Z`
}
type Arbol = { k: 'v' | 'a' | 'j'; x: number; y: number; e: number; s?: number }
const ATRAS: Arbol[] = [{ k: 'a', x: 1206, y: 790, e: 0.86, s: -1 }, { k: 'j', x: 1168, y: 798, e: 0.72 }, { k: 'v', x: 1484, y: 789, e: 1.02 }, { k: 'j', x: 1430, y: 784, e: 0.62, s: -1 }]
const DELANTE: Arbol[] = [{ k: 'a', x: 1568, y: 806, e: 1.12 }, { k: 'j', x: 1536, y: 812, e: 0.9, s: -1 }]
const [SOMBRAS_ATRAS, SOMBRAS_DELANTE] = [ATRAS, DELANTE].map(g => `<path d="${corto(g.map(sombraArbol).join(''))}" fill="#0b0a1e" fill-opacity=".45"/>`)
const arbol = (a: Arbol, nieve: string) => {
  const h = ESPECIES[a.k].h * a.e
  const t = `transform="translate(${a.x} ${a.y})scale(${redondea(a.e * 50 * (a.s ?? 1)) / 100} ${redondea(a.e * 50) / 100})"`
    return `<use href="#a${a.k}" ${t}/>${nieve && `<use href="#n${a.k}" ${t} ${nieve}/>`}<use href="#c${h > 120 ? 10 : 0}0" x="${a.x - 5}" y="${redondea(a.y + 2.5)}"/><use href="#c01" x="${a.x + 6}" y="${redondea(a.y + 1.5)}"/>`
}

// Bosque ralo en la loma del medio: copas de paraguas y conos, mínimos por la distancia.
const COPITAS = ['M-.7 0L-.4-15H.4L.7 0ZM-8-15.4C-6-14.6-3-14.2 0-14.4C3-14.2 6-14.8 8.4-16C6.4-17 5.4-17.6 4.6-19C2.6-20.6-2.4-20.8-4.4-19.2C-5.4-17.8-6.6-16.6-8-15.4Z', 'M-.6 0L-.4-9H.4L.6 0ZM-4.4-7C-3-6.2 3-6.2 4.8-7.4C3.8-8.4 4.2-9.4 4.4-10.4C3-11 3.4-12.6 3-14C1.6-15.6-1.2-15.8-2.6-14.4C-3-12.8-2.8-11.4-4-10.6C-3.8-9.2-3.6-8.2-4.4-7Z', 'M-.4 0L0-10L.4 0ZM-3.4-2.4L-1.4-5L-2.4-5.2L-.9-7.6L0-10.4L1-7.4L2.4-5L1.4-4.8L3.4-2.2Z']
const MEDIA: P[] = quebrar([[-40, 772], [60, 756], [170, 748], [280, 752], [400, 768], [540, 798], [720, 830], [900, 838], [1020, 818], [1110, 784], [1200, 752], [1320, 736], [1440, 738], [1540, 750], [1640, 764]], 0.02)
const LOMA_MEDIA = corto(`M${linea(MEDIA)}V900H-40Z`)
const BOSQUE = (() => {
  const { r: q, n: m } = azar(23)
  let d = ''
  for (const [x0, x1, k] of [[-20, 120, 9], [168, 250, 5], [1088, 1190, 8], [1330, 1420, 6], [1500, 1610, 8]] as const)
    for (let i = 0; i < k; i++) { const x = m(x0, x1); const e = m(0.8, 1.5); d += `<use href="#b${q() < 0.45 ? 0 : q() < 0.6 ? 1 : 2}" transform="translate(${x} ${redondea(alturaEn(MEDIA, x) + m(2, 12))})scale(${e})"/>` }
  return d
})()

// ---------- Refugio: hastial al frente y techo que se aleja a la derecha, hacia la luna ----------

const HX = 1300
const HY = 788
const PIEDRAS = (() => {
  const { n: m } = azar(88)
  let [a, b] = ['', '']
  for (const [x0, x1, y0, dy] of [[-46, 46, 0, 0], [46, 104, 0, -9]] as const)
    [0, 1].forEach(f => {
      for (let x = x0 + (f ? 0 : 1); x < x1 - 3; ) {
        const w = Math.min(m(7, 13), x1 - x - 0.6)
        const y = y0 - f * 7 + (dy * (x - x0)) / (x1 - x0)
        const s = (dy * w) / (x1 - x0)
        const t = `M${redondea(x + 0.5)} ${redondea(y - 0.6)}l.5-5.4 ${redondea(w - 1.6)} ${redondea(s - 0.3)} .6 5.4Z`
        if (m(0, 1) < 0.5) a += t
        else b += t
        x += w
      }
    })
  return [a, b] as const
})()
const TABLAS = Array.from({ length: 11 }, (_, i) => { const x = -40.5 + i * 8.1; return `M${redondea(x)}-14V${redondea(-78 + Math.abs(x) * 0.97)}h.8V-14Z` }).join('') + Array.from({ length: 6 }, (_, i) => { const x = 54 + i * 8.6; return `M${redondea(x)} ${redondea(-14 - (x - 46) * 0.155)}V-41h.8V${redondea(-14 - (x - 46) * 0.155)}Z` }).join('')
const LENA = (() => {
  const { n: m } = azar(12)
  const d = [0, 1, 2].flatMap(f => Array.from({ length: 7 - f }, (_, i) => { const x = i * 6.2 + f * 3; return `M${redondea(57 + x + m(-0.4, 0.4))} ${redondea(-4.4 - f * 5 - x * 0.1)}h0` })).join('')
  return `<g stroke-linecap="round"><path d="${d}" stroke="#8a6a58" stroke-width="5.5"/><path d="${d}" stroke="#5d4346" stroke-width="2.4"/></g>`
})()
const REFUGIO_ATRAS = apretar(`<path d="M-46 1L-150 22Q-120 32-70 27L46 4L106-6L104-9Z" fill="#0b0a1e" fill-opacity=".5"/>`)
const CHIMENEA = apretar('<path d="M62-69V-104H71V-60Z" fill="#3a3858"/><path d="M67-104h4v44l-4-4Z" fill="#6d6b92"/><path d="M60-107H73V-103H60ZM61-113H72V-110.4H61ZM65.4-111h2.2v5h-2.2Z" fill="#23213a"/><path d="M58-70C61-75 67-72 72-66C76-60 77-57 74-56C70-57 60-66 58-70Z" fill="#23213a" fill-opacity=".6"/>')
const REFUGIO = apretar(`<path d="M46 0V-34L104-42V-9Z" fill="#4c3b50"/><path d="M-46 0V-32L0-80L46-32V0Z" fill="#38293c"/><path d="M-46-32L0-80V0H-46Z" fill="#241a30" fill-opacity=".45"/><path d="${TABLAS}" fill="#1d1428" fill-opacity=".6"/>
<path d="M-48 1V-14H46L104-23V-8L46 1Z" fill="#1d1b36"/><path d="${PIEDRAS[0]}" fill="#4a4870"/><path d="${PIEDRAS[1]}" fill="#5f5c86"/>
<path d="M52-1L102-8.6V-23L52-16Z" fill="#17142a" fill-opacity=".55"/>${LENA}
<path d="M-12 1V-34H12V1Z" fill="#1a1226"/><path d="M-9.5 1V-31.5H9.5V1Z" fill="#6a4433"/><path d="M-4 1V-31.5h.8V1ZM2.6 1V-31.5h.8V1Z" fill="#3f2723"/><path d="M-9.5-24H9.5v1.6H-9.5ZM-9.5-9H9.5v1.6H-9.5Z" fill="#4c2f27"/><circle cx="6.8" cy="-15" r="1" fill="#d9b27a"/><path d="M-16 4.6L-13 .6H13L16 4.6Z" fill="#6f6c96"/><path d="M-16 4.6H16V6.6H-16Z" fill="#2b294a"/>
<path d="M0-84L58-93L113-37L55-28Z" fill="#2e2b4e"/><path d="M0-84L55-28L52.6-25L0-78.6L-52.6-25L-55-28Z" fill="#59506f"/><path d="M0-78.6L-52.6-25L-55-28L0-84Z" fill="#3b3352"/><path d="M55-28L113-37V-34.6L52.6-25Z" fill="#17142a"/>`)
const HUECOS = apretar(`<path d="M-37-29H-19V-15H-37ZM19-29H37V-15H19ZM-6-60H6V-49H-6ZM68-36.4L84-38.6V-28L68-25.8Z" fill="#17101f"/>`)
const CRUCES = apretar(`<path d="M-37-22.6H-19V-21.4H-37ZM-28.6-29h1.2V-15h-1.2ZM19-22.6H37V-21.4H19ZM27.4-29h1.2V-15h-1.2ZM-.6-60H.6V-49H-.6Z" fill="#17101f"/><path d="M-38.6-15H-17.4V-13.4H-38.6ZM17.4-15H38.6V-13.4H17.4Z" fill="#7a6a80"/>`)
const ventanas = { limite: 'M-36-28H-20V-16H-36ZM-5-59H5V-50H-5Z', trabajo: 'M20-28H36V-16H20ZM69-35.4L83-37.4V-29L69-27Z' }
// Dos espesores de nieve en el techo; el segundo llega con el contexto alto.
const NIEVE_TECHO = ['M0-84.6L58-93.6L97-53Q92-45 84-48.5Q76-53 70-48.6Q62-42 55-46Q47-52 41-42.4ZM-3-81.6L0-84.6L6-76L0-77ZM-18-66L-10-74L-8-70L-15-62ZM-44-38.6L-32-51L-29-48L-41-35.6Z', 'M0-90C1.6-91.4 56-99.4 60-98.6C64-97 112-46 117-39C118.4-36.6 116-34 112.6-33.4C96-31.6 74-27.6 57.6-25C55-24.6 52-25.6 50.4-27.4L0-78.4L-50-26.4C-53-24.4-58-27-57-30.6C-54-35.4-3.4-88.4 0-90Z', 'M0-90L60-98.6C64-97 112-46 117-39L58.4-30C54-32 4-85.6 0-90Z']

const MONTICULO = 'M-46 192C-20 176 10 172 34 171C52 165 74 166 92 170C120 168 150 170 168 167C190 163 206 168 222 172C252 176 286 184 306 192Z'
const MONTICULO_NIEVE = 'M-46 192C-20 177 10 173 34 172C52 165 74 166 92 171C104 172 120 175 132 174C146 171 156 171 168 167C190 163 206 168 222 172C252 176 286 184 306 192C270 190 262 186 236 187C214 180 190 184 172 183C150 180 134 188 112 185C92 178 70 182 48 184C20 184-10 190-46 192Z'

const CIMA: P = [334, 331]
const CUMBRE2: P = [1346, 458]

const SENDA: P[] = [[312, 756], [296, 726], [306, 694], [288, 660], [300, 626], [284, 592], [298, 558], [290, 524], [306, 490], [302, 456], [316, 422], [318, 388], [328, 356]]
const largos = SENDA.slice(1).map((p, i) => Math.hypot(p[0] - SENDA[i]![0], p[1] - SENDA[i]![1]))
const TOTAL = largos.reduce((a, b) => a + b, 0)
const KF_SENDA = SENDA.map((p, i) => {
  const pc = (100 * largos.slice(0, i).reduce((a, b) => a + b, 0)) / TOTAL
  const op = i === 0 || i === SENDA.length - 1 ? ';opacity:0' : i === 1 || i === SENDA.length - 2 ? ';opacity:1' : ''
  return `${redondea(pc)}%{transform:translate(${p[0]}px,${p[1]}px)${op}}`
}).join('')
const ANDINISTAS = [0, 0.23, 0.31, 0.62, 0.7].map(d => ({ d, en: SENDA[1 + Math.floor((1 - d) * (SENDA.length - 3))]! }))

const bezier = (c: P[], t: number): P => {
  const u = 1 - t
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [0, 1].map(j => c.reduce((a, p, i) => a + k[i]! * p[j]!, 0)) as P
}
// Franja que se ensancha a lo largo de una curva; su cierre lejano queda donde el degradado ya es transparente.
function pluma(c: P[], w0: number, w1: number) {
  const a: P[] = []
  const b: P[] = []
  for (let i = 0; i <= 8; i++) {
    const t = i / 8
    const [p, q] = t < 1 ? [bezier(c, t), bezier(c, t + 0.01)] : [bezier(c, 0.99), bezier(c, 1)]
    const largo = Math.hypot(q[0] - p[0], q[1] - p[1])
    const w = (w0 + (w1 - w0) * Math.sin((t * Math.PI) / 2)) / 2
    const [nx, ny] = [((p[1] - q[1]) / largo) * w, ((q[0] - p[0]) / largo) * w]
    const c0 = bezier(c, t)
    a.push([c0[0] + nx, c0[1] + ny])
    b.push([c0[0] - nx, c0[1] - ny])
  }
  return `M${linea(a)}L${linea(b.reverse())}Z`
}
const penacho = (partes: { d: string; op: number; f: string }[], relleno = '') => apretar(partes.map(p => `<path d="${p.d}"${relleno} fill-opacity="${p.op}" filter="url(#${p.f})"/>`).join(''), 0)

// Jirón de nieve al viento: nace fino en la cumbre, se ensancha a golpes y se deshilacha sin corte.
function jiron(c: P[], ancho: number, sem: number) {
  const { n: m } = azar(sem)
  const eje = Array.from({ length: 10 }, (_, i): P => bezier(c, i / 9))
  const w = eje.map((_, i) => ancho * Math.sin(Math.PI * (i / 9) ** 0.62) * m(0.65, 1.3))
  const puntos = [...eje.map(([x, y], i): P => [x, y - w[i]!]), ...eje.map(([x, y], i): P => [x + 5, y + w[i]! * m(0.4, 0.9)]).reverse()]
  return `M${xy(puntos[0]!)}${puntos.slice(1).map((p, i) => { const q = puntos[i + 2] ?? puntos[0]!; return `Q${xy(p)} ${xy([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])}` }).join('')}Z`
}
const PENACHO = penacho([
  { d: jiron([[2, 2], [-70, 0], [-160, -24], [-300, -10]], 30, 5), op: 0.3, f: 'bruma' },
  { d: jiron([[0, 3], [-50, 14], [-120, 22], [-230, 40]], 17, 9), op: 0.32, f: 'bruma' },
  { d: jiron([[2, 1], [-60, -4], [-130, -20], [-250, -26]], 11, 14), op: 0.55, f: 'velo' },
  { d: jiron([[1, 2], [-40, 4], [-90, 2], [-190, 12]], 7, 21), op: 0.6, f: 'velo' },
  { d: jiron([[-60, -8], [-110, -18], [-170, -14], [-270, -34]], 5, 33), op: 0.5, f: 'velo' },
], ' fill="url(#pn)"')
const GRANOS = [0, 1, 2].map(i => ({ d: Array.from({ length: 4 }, () => `M${Math.round(n(-50, 6))} ${Math.round(n(-5, 6))}h0`).join(''), gx: n(-250, -170), gy: n(-24, 6), t: 0.15 + i * 0.4 }))
const PENACHOS: [P, number, number][] = [[[CIMA[0] + 1, CIMA[1]], 1, 0], [CUMBRE2, 0.75, 0.2]]

const ruta = (pts: [number, P][], fin: number) =>
  pts.map(([t, p], i) => `${t}%{transform:translate(${p[0]}px,${p[1]}px);opacity:${i === 0 ? 0 : 1}}`).join('') + `${fin}%{opacity:1}100%{transform:translate(${pts.at(-1)![1].join('px,')}px);opacity:0}`
const KF_CUMBRE = [
  ruta([[0, [326, 352]], [32, [333, 332]]], 86),
  ruta([[0, [316, 376]], [50, [322, 345]]], 88),
]
const CSS_ENVIO =
  KF_CUMBRE.map((k, i) => `.cu${i}{opacity:0;animation:cu${i} 3s linear 1 both}@keyframes cu${i}{${k}}`).join('') +
  '.bg{opacity:0;animation:bg 3s linear 1 both}@keyframes bg{0%,38%{opacity:0}42%{opacity:1}47%{opacity:.82}52%{opacity:1}58%{opacity:.88}65%{opacity:1}72%{opacity:.9}80%{opacity:.96}88%{opacity:.7}100%{opacity:0}}' +
  '.hu{opacity:0;animation:hu 3s ease-out 1 both}@keyframes hu{0%,40%{opacity:0;transform:scale(.3,.05)}50%{opacity:.9;transform:scale(.55,.4)}78%{opacity:.75;transform:scale(1,1)}100%{opacity:0;transform:translate(-14px,-12px) scale(1.2,1.25)}}'
const ANDINISTA = `<path d="M-1.2 0L-.9-2.6L-1.5-3L-1.4-4.9Q-.3-5.9 1-5.1L1.1-2.7L.7 0H.1L0-2.2L-.5 0Z" fill="#141226"/><circle cy="-6.1" r=".95" fill="#141226"/><circle cx=".7" cy="-6.2" r=".55" fill="#ffe2a8"/>`
const PORTADOR = `${ANDINISTA}<path d="M.6-5L2.4-9.4L3-9.1L1.3-4.6Z" fill="#141226"/>`
const [FX, FY] = [CIMA[0] + 2.8, CIMA[1] - 9.6]
const HUMO = penacho([
  { d: pluma([[0, 0], [-6, -30], [-30, -62], [-74, -84]], 6, 72), op: 0.5, f: 'bruma' },
  { d: pluma([[0, 0], [2, -34], [-14, -72], [-42, -108]], 4, 42), op: 0.45, f: 'velo' },
  { d: pluma([[0, 0], [-2, -20], [-10, -40], [-24, -56]], 3, 16), op: 0.7, f: 'velo' },
])

// ---------- Alud: cede una placa bajo la cumbre, baja por la canaleta y termina en una nube de polvo ----------

const CANALETA: P[] = [[345, 346], [361, 394], [383, 450], [401, 510], [413, 572], [421, 634], [434, 694]]
const PASAN = [3, 19, 32, 43, 53, 64, 78]
const CRECE = [0.18, 0.42, 0.66, 0.88, 1.08, 1.25, 1.5]
const DURA_ALUD = 2.85
// Nube de nieve en polvo: bordes en coliflor, desiguales, con sombra abajo y luz del lado de la luna.
function nube(rx: number, ry: number, k: number, sem: number, [ox, oy]: P = [0, 0]) {
  const { n: m } = azar(sem)
  const p = Array.from({ length: k }, (_, i): P => { const a = ((i + m(-0.25, 0.25)) / k) * 2 * Math.PI; const e = m(0.8, 1.12); return [ox + Math.cos(a) * rx * e, oy + Math.sin(a) * ry * e] })
  return `M${xy(p[0]!)}${p.map((a, i) => { const b = p[(i + 1) % k]!; const [mx, my] = [(a[0] + b[0]) / 2 - ox, (a[1] + b[1]) / 2 - oy]; const e = m(1.35, 1.6); return `Q${xy([ox + mx * e, oy + my * e])} ${xy(b)}` }).join('')}Z`
}
const NUBE = `<g id="nb" filter="url(#nubes)">${apretar(`<path d="${nube(38, 25, 15, 31)}" fill="#8b91ca"/><path d="${nube(32, 17, 13, 32, [3, -6])}" fill="#b9c0e6"/><path d="${nube(12, 8, 7, 33, [-15, -11]) + nube(14, 9, 8, 34, [6, -16]) + nube(9, 6, 7, 35, [25, -9])}" fill="#eceffb"/>`)}</g>`
// Lo que la nube deja en el aire: un tramo de polvo por segmento, cada vez más ancho.
const ESTELA = CANALETA.slice(1).map((b, i) => {
  const a = CANALETA[i]!
  const [w, h] = [9 + i * 4.6, [15, 29, 36, 37, 37, 37][i]!]
  return { x: Math.round((a[0] + b[0]) / 2), y: Math.round((a[1] + b[1]) / 2 + (i ? -4 : 8)), d: corto(nube(w, h, 14, 70 + i), 1) }
})
const CSS_EVENTO: Partial<Record<string, string>> = {
  fugaz: '.fz{opacity:0;animation:fz 1.6s ease-out 1 both}@keyframes fz{0%{opacity:0;transform:none}15%{opacity:1}100%{opacity:0;transform:translate(-460px,240px)}}',
  compacta:
    '.pe{opacity:0;transform-origin:0 0;animation:pe 2.5s linear 1 both}@keyframes pe{0%{opacity:0;transform:scale(.3,.6)}14%{opacity:1;transform:scale(.72,.8)}45%{opacity:1;transform:none}70%{opacity:.85}100%{opacity:0;transform:scale(1.15,1.6)}}' +
    '.pg{opacity:0;animation:pg 1.5s linear 1 both}@keyframes pg{0%{opacity:0;transform:none}15%{opacity:.9}100%{opacity:0;transform:translate(var(--x),var(--y))}}',
  rayo:
    `.af{opacity:0;animation:af 2.6s linear 1 both}@keyframes af{${CANALETA.map((p, i) => `${PASAN[i]}%{${i ? i === 1 ? 'opacity:1;' : '' : 'opacity:0;'}transform:translate(${p[0]}px,${p[1]}px)scale(${CRECE[i]})}`).join('')}100%{opacity:0;transform:translate(446px,716px)scale(2.3)}}` +
    '.ae{opacity:0;animation:ae 2s linear 1 both}@keyframes ae{0%{opacity:0;transform:scale(.6,.8)}14%{opacity:.9;transform:none}50%{opacity:.75}100%{opacity:0;transform:translate(8px,-6px)scale(1.45,1.1)}}' +
    '.ap{opacity:0;animation:ap 1.4s linear 1 both}@keyframes ap{0%{opacity:0;transform:scale(.7)}30%{opacity:.75}100%{opacity:0;transform:translate(var(--x),var(--y))scale(2)}}' +
    '.se{opacity:0;animation:se .8s linear 1 both}@keyframes se{0%{opacity:1;transform:none}25%{transform:translate(2px,6px)rotate(8deg)}80%{opacity:1}100%{opacity:0;transform:translate(24px,72px)rotate(74deg)}}' +
    '.ag{opacity:0;animation:ag 1.6s linear 1 both}@keyframes ag{0%{opacity:0}8%,60%{opacity:.8}100%{opacity:0}}',
}
CSS_EVENTO.cometa = CSS_EVENTO.fugaz
const CSS_EVENTOS = ['fugaz', 'compacta', 'rayo'].map(e => CSS_EVENTO[e]).join('')

// Cara visible de la luna vista desde el hemisferio sur (girada 180°): mares, Copérnico y Tycho con sus rayos.
const LUNA = discoLunar(44, '#756d5a')
const DEF_LUNA = `<g id="lu">${LUNA}</g>`

const ESQUINA = esquina('ind', 190)

const K_AURORA = 40 / 9

const unidadC = (v: number | null) => Math.min(1, Math.max(0, (v ?? 3) / 100))
const luzDe = (v: number | null) => (v === null ? 1 : Math.min(1, Math.max(0, 1 - v / 100)))

// Nieve sobre el letrero: un lomo irregular apoyado en la tabla, más alto a sotavento.
const nieveDe = (c: number) => {
  const h = (k: number) => redondea(-1 - c * k)
  return `M-5 2.6C-7 ${h(3)} 3 ${h(8)} 16 ${h(9)}C34 ${h(12)} 47 ${h(9)} 66 ${h(10)}C92 ${h(13)} 108 ${h(11)} 131 ${h(12)}C160 ${h(16)} 182 ${h(14)} 204 ${h(15)}C228 ${h(16)} 251 ${h(9)} 252 2.8C240 ${redondea(3 + c * 2)} 226 1.6 206 2.2C178 ${redondea(2.4 + c * 2.4)} 150 1.4 118 2.2C86 ${redondea(2.6 + c * 1.6)} 40 1.6-5 2.6Z`
}

// ---------- Clawd: sube con los andinistas desde la cresta cercana ----------

const U = 3.2
const UA = 2.3
const CASA: P = [366, 797]
const GRADA: P = [384, 774]
const PIE: P = [331, 755]
const ALTO: P = [309, 754]
const D_TAREA = 16
const TAREA = recorrido('kt', [[0, ...CASA, 1], [0.06, ...CASA, -1], [0.14, ...GRADA, -1], [0.22, ...PIE, -1], [0.25, ...PIE, -1], [0.32, ...ALTO, -1], [0.4, ...ALTO, 1], [0.54, ...ALTO, 1], [0.58, ...ALTO, -1], [0.62, ...ALTO, 1], [0.69, ...PIE, 1], [0.72, ...PIE, 1], [0.79, ...GRADA, 1], [0.86, ...CASA, 1], [1, ...CASA, 1]], D_TAREA)
// Ayudantes: uno derrite nieve en la cocinilla, otro corona la apacheta y otro clava la estaca de la carpa.
const COCINILLA = apretar('<path d="M-12.6 10.4L-10.8 7.4H-10L-11.6 10.4ZM-3.4 10.4L-5.2 7.4H-6L-4.4 10.4Z" fill="#a9acc8"/><path d="M-9.6 7.2H-6.4V10.2H-9.6Z" fill="#c25a3a"/><path d="M-11.8 .2H-4.2V4.4H-11.8Z" fill="#666a90"/><path d="M-6.6 .2H-4.2V4.4H-6.6Z" fill="#a3a8c9"/><path d="M-12.4-.6H-3.6V.6H-12.4Z" fill="#d6daee"/><path d="M-11.4-.6Q-8-2.8-4.6-.6Z" fill="#eef1fb"/>')
const TAREAS: Tarea[] = [
  {
    sitio: [1226, 812],
    ciclo: 3.6,
    cabeza: [17.2, -10.6],
    carga: COCINILLA,
    faena: `<circle cx="-8" cy="6" r="9" fill="url(#frontal)" opacity=".5"/><path d="M-9.6 7.2Q-10 5.4-8 4Q-6 5.4-6.4 7.2Z" fill="#8fd0ff"/>${COCINILLA}`,
    mano: '<g class="za yb0"><g id="yt0"><path d="M-3.4 6.6L-2.8 4.4L-.6 3.4L1.4 4.2L1.8 6.4L-.4 7.6L-2.6 7.4Z" fill="#eef1fb"/><path d="M-3.4 6.6L-.8 6L1.8 6.4L-.4 7.6L-2.6 7.4Z" fill="#a9afd6"/></g></g>',
    efecto: '<g fill="#e6eaf8"><path class="zv yb0" opacity="0" d="M-10-4C-12-6-9-7.4-10.6-9.4C-8-8-8.6-6-7.6-4.6Z"/><path class="zw yb0" opacity="0" d="M-7-4C-8.4-6.4-5.2-7.6-6.6-10.4C-4-8.4-4.6-6-4.8-4.2Z"/></g>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,100%{transform:none}24%{transform:translateX(-1px)rotate(-7deg)}36%{transform:translateX(-1.6px)rotate(-10deg)}48%,70%{transform:none}82%{transform:scale(1.04,.9)}}.za{animation-name:za}@keyframes za{0%,8%,94%,100%{opacity:1;transform:none}24%{opacity:1;transform:translate(-5px,-9.6px)}34%{opacity:1;transform:translate(-7.2px,-6.4px)}37%,78%{opacity:0;transform:translate(-7.2px,-5.4px)}79%{opacity:0;transform:translateY(3px)}84%{opacity:1;transform:translateY(2.4px)}}.zv{animation-name:zv}@keyframes zv{0%,36%{opacity:0;transform:none}46%{opacity:.75}80%,100%{opacity:0;transform:translate(1px,-13px)}}.zw{animation-name:zw}@keyframes zw{0%{opacity:.4;transform:translate(0,-4px)}18%,42%{opacity:0;transform:translate(-1px,-11px)}43%{opacity:0;transform:none}60%{opacity:.65}100%{opacity:.4;transform:translate(0,-4px)}}',
  },
  {
    sitio: [1424, 834],
    ciclo: 5.2,
    mano: '<g class="zp yb1"><g id="yt1"><path d="M-5.4 4.8L-4.6 2L.8 1.2L2.6 3.2L2 5.8L-4 6.4Z" fill="#6f6c9a"/><path d="M-4.6 2L.8 1.2L2.6 3.2L-1.4 3.8Z" fill="#cbc9e8"/></g></g>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,10%,92%,100%{transform:none}28%{transform:translate(-2px,0)rotate(-8deg)}40%,60%{transform:translate(1px,0)}76%{transform:translate(-2px,0)rotate(-8deg)}}.zp{animation-name:zp}@keyframes zp{0%,10%,92%,100%{transform:none}22%{transform:translate(-1px,-8.6px)}30%,70%{transform:translate(-8.2px,-7.2px)}78%{transform:translate(-2px,-9px)}}',
  },
  {
    sitio: [1482, 848],
    espejo: true,
    ciclo: 2.4,
    mano: '<g class="zm yb2"><g id="yt2"><path d="M1.8 5.2L-4.8-5.2L-5.7-4.6L.8 5.9Z" fill="#a8703f"/><path d="M-8.4-3.6L-3-7L-2.2-5.8L-7.4-2.6Z" fill="#c9cde6"/><path d="M-3-7L-.8-6.6L-2.2-5.8Z" fill="#8d8fae"/></g></g>',
    faena: '<path d="M-10.4 11L-8.8 4.6L-8 4.8L-9.4 11Z" fill="#d9b27a"/>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,10%,60%,100%{transform:none}30%{transform:rotate(4deg)}44%{transform:rotate(-7deg)}}.zm{animation-name:zm;transform-origin:1px 5.4px}@keyframes zm{0%,10%,70%,100%{transform:none}30%{transform:rotate(38deg)}44%{transform:rotate(-34deg)}52%{transform:rotate(-24deg)}}',
  },
]
const SALIDA = 1660
// Apacheta de piedras y carpa: están siempre; los ayudantes trabajan en ellas.
const APACHETA = apretar('<g transform="translate(1388 836)"><path d="M-44 6Q-16-4 17-2Q10 6-44 6Z" fill="#0b0a1e" fill-opacity=".5"/><path d="M-17 1L-18-5L-9-9L10-8.6L17-4L15 2ZM-12-8L-13-13L-5-16.6L9-15.6L12-11.6L10-8ZM-9-15.4L-9.6-20L-2-23L9-21.4L9.6-17L6-15ZM-5-22L-6-26L0-28.6L6.4-26.6L5.6-22ZM-2.6-28L-2-32L2.4-33.4L4.6-30L3-27.6Z" fill="#312e58"/><path d="M4-4L17-4L15 2L3 1.6ZM3-12L12-11.6L10-8L2-8ZM3-18.6L9.6-17L6-15L2-15.4ZM1.6-25L6.4-26.6L5.6-22L1-22ZM1.6-31L4.6-30L3-27.6L1-28Z" fill="#5c5989"/><path d="M-18-5L-9-9L10-8.6L17-4L4-3.6ZM-13-13L-5-16.6L9-15.6L12-11.6L3-11.4ZM-9.6-20L-2-23L9-21.4L9.6-17L3-18ZM-6-26L0-28.6L6.4-26.6L1.6-24.6ZM-2-32L2.4-33.4L4.6-30L1.6-30.6Z" fill="#a19ec6"/></g>')
const CARPA = apretar('<g transform="translate(1557 847)"><path d="M-78 10Q-40-2 26-1Q10 9-78 10Z" fill="#0b0a1e" fill-opacity=".5"/><path d="M-30 1C-27-15-14-27 2-28C18-27 31-15 34 0Z" fill="#8a5a3a"/><path d="M2-28C18-27 31-15 34 0L14 1C15-12 10-22 2-28Z" fill="#c98a4c"/><path d="M-30 1C-27-15-14-27 2-28C-8-20-13-10-13 1Z" fill="#5f3b36"/><path d="M-11 1C-10-9-6-18 1-24C8-17 11-8 11 1Z" fill="#3b2433"/><path d="M1-24C2-16 1-7-1 1H-11C-10-9-6-18 1-24Z" fill="#744a3a"/><path d="M-28-6L-45 1.6L-44.6 2.2L-27-4.6ZM32-8L46 .6L45.6 1.2L32.6-6Z" fill="#d6daee" fill-opacity=".6"/></g>')
const CHISPAS_K = [[-32, -10], [-22, -26], [-6, -34], [10, -30], [22, -16]] as const
const CINTA = '<path d="M2 1h13v.7H2z" fill="#262436"/>'
const FRONTAL = (encendido: boolean) => `${encendido ? '<circle cx="8.5" cy="1.1" r="3.2" fill="url(#frontal)"/>' : ''}<path d="M7.7.3h1.6v1.6H7.7z" fill="${encendido ? '#ffe2a8' : '#6a6458'}"/>`

function escenaClawd(s: Estado, ahoraMs: number, ev: string | null, reglas: string[], compas: Compas) {
  reglas.push(CLAWD_CSS)
  const evento = (html: string) => {
    if (ev === 'cometa' || ev === 'envio') {
      const chispas = `<g transform="translate(0 -38)">${CHISPAS_K.map(([x, y]) => `<g class="kxs ${compas.en('kxs', 0.2)}" style="--x:${x}px;--y:${y}px"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>`
      return `<g class="kxh ${compas.en('kxh')}">${html}</g>${chispas}`
    }
    if (ev === 'rayo') {
      const polvo = [-34, -24, -40].map((x, i) => `<g transform="translate(${x} ${-2 - i * 3})"><ellipse class="kxp ${compas.en('kxp', 0.42 + i * 0.06)}" style="--x:${-6 - i * 5}px" rx="${7 + i * 2}" ry="${4 + i}" fill="#dfe3f2"/></g>`).join('')
      return `<g class="kxr ${compas.en('kxr')}">${html}</g>${polvo}`
    }
    return html
  }

  let principal: string
  const tarea = enTarea(s)
  const vuelta = !tarea && s.tareaMs > 0 ? paseo('kv', TAREA.lugar(faseAlParar(s, D_TAREA)), CASA, s.tareaMs, ahoraMs) : null
  if (tarea) {
    reglas.push(TAREA.css, CSS_RESPIRA)
    reglas.push(`.kt,.kto,.ktq,.ktm{animation-delay:${retrasoTarea(s, ahoraMs)}}`)
    const cuerpo = `<g class="ktq"><use href="#k1"/></g><g class="ktm"><use class="kw1" href="#k1"/><use class="kw2" href="#k2" opacity="0"/></g><g class="kr" style="transform-origin:8.5px 10px"><use href="#kb"/>${CINTA}<g class="kto"><use href="#ko"/>${FRONTAL(true)}</g></g>`
    principal = `<g transform="translate(${CASA[0]} ${CASA[1]})"><g class="kt">${escala(U, sombra())}${evento(escala(U, cuerpo))}</g></g>`
  } else if (vuelta?.vivo) {
    reglas.push(vuelta.css)
    const mira = TAREA.lugar(faseAlParar(s, D_TAREA))[0] < CASA[0] ? 1 : -1
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, sprite({ anda: vuelta.restante, mira }) + CINTA + `<g transform="translate(${mira} 0)">${FRONTAL(true)}</g>`))}`, 'kv')
  } else {
    const ojos = s.inactivo ? 'cerrados' : 'abiertos'
    if (enCurso(s.inactivoMs, ahoraMs, 900)) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const cuerpo = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/>${CINTA}<g transform="translate(1 0)"><use href="#k${ojos === 'cerrados' ? 'c' : 'o'}"/>${FRONTAL(!s.inactivo)}</g></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? cuerpo : `<g class="kr" style="transform-origin:8.5px 10px">${cuerpo}</g>`
    const globo = s.espera ? `<g transform="translate(9 -7)"><path d="M0 0h7v3H3v1H2V3H0z" fill="#e6e9f6" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#2c2a50"/></g>` : ''
    const patas = s.inactivo && !enCurso(s.inactivoMs, ahoraMs, 900) ? '' : '<use href="#k1"/>'
    principal = figura(CASA, `${escala(U, sombra())}${evento(escala(U, `${patas}${respira}${globo}${s.inactivo ? `<g transform="translate(-8 0)">${zetas(-((ahoraMs - s.inactivoMs) / 1000))}</g>` : ''}`))}`)
  }

  return principal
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
  const compas = unCompas(s, ahoraMs, CSS_TROPIEZO + CSS_FIESTA + CSS_EVENTOS)

  const c = unidadC(s.contexto)
  const cA = unidadC(antesC)
  const luz = luzDe(s.limite)
  const luzA = luzDe(antesL)

  // Mantos encajados: cada nivel contiene al anterior, así basta con encender el siguiente encima.
  const manto = (id: string, { nieve, niveles, tosca }: { nieve: string[]; niveles: number[]; tosca?: string[] }, color: string, gruesa = false) => {
    const base = (v: number) => niveles.reduce((m, q, i) => (Math.abs(q - v) < Math.abs(niveles[m]! - v) ? i : m), 0)
    const [b0, b1] = [Math.min(base(c), base(cA)), Math.max(base(c), base(cA))]
    // Al pasar, los niveles intermedios usan el trazo tosco, que son los impares.
    const medios = tosca ? [...new Set([1, 2].map(k => (b0 + ((b1 - b0) * k) / 3) | 1))].filter(k => k > b0 && k < b1) : []
    const usa = [b0, ...(ev ? [] : medios), ...(b1 > b0 ? [b1] : [])]
    const peso = (k: number, v: number) => (k === 0 ? 1 : Math.min(1, Math.max(0, (v - niveles[usa[k - 1]!]!) / (niveles[usa[k]!]! - niveles[usa[k - 1]!]!))))
    const capas = usa.flatMap((nivel, k) => {
      const [w, wA] = [peso(k, c), peso(k, cA)]
      if (w < 0.02 && wA < 0.02) return []
      if (w !== wA) reglas.push(muestra(`x${id}${k}`, p => `opacity:${redondo(peso(k, mezcla(cA, c, p)))}`, 8))
      const de = `class="x${id}${k}" opacity="${redondo(w)}"`
      const d = medios.includes(nivel) ? tosca![nivel >> 1] : nieve[nivel]
      const nieva = `<g ${de} fill="${color}"><path${gruesa ? ` id="lb${k}" filter="url(#ng)"` : ''} d="${d}"/></g>`
      return [[gruesa ? `<g ${de}><use href="#lb${k}" filter="url(#ns)"/></g>` : '', nieva] as const]
    }).reverse()
    // Las sombras van todas debajo: la de un manto chico no debe marcarse sobre el grande.
    return capas.map(q => q[0]).join('') + capas.map(q => q[1]).join('')
  }
  const conLuna = (w: number) => (0.25 + 0.75 * w).toFixed(4)
  const lunaBaja = (w: number) => (0.4 * (1 - w)).toFixed(3)
  if (luzA !== luz) reglas.push(pasoL('xn', `opacity:${lunaBaja(luzA)}`))
  const menguante = (i: number) => `<use class="xn" href="#s${i}" fill="#101656" opacity="${lunaBaja(luz)}"/>`
  const lejana = `<use href="#s0" fill="url(#gl)"/><g clip-path="url(#m0)">${manto('l', LEJANA, '#a9acd8')}<path d="${LEJANA.sombra[0]}" fill="#1a1742" fill-opacity=".34"/></g>${menguante(0)}`
  const macizo = `<use href="#s1" fill="url(#gm)"/><g clip-path="url(#m1)"><path d="${MACIZO.estratos}" fill="#1b1842" fill-opacity=".5"/>${manto('g', MACIZO, '#e6eaf8')}<path d="${MACIZO.sombra[1]}" fill="#17185e" fill-opacity=".46"/><path d="${MACIZO.sombra[0]}" fill="#0d0c3a" fill-opacity=".38"/><g class="xh" opacity="${conLuna(luz)}"><path d="${MACIZO.luz[0]}" fill="#f6eee6" fill-opacity=".22"/></g></g>${menguante(1)}`
  const rampa = (a: number, b: number) => (v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
  const cubre = (id: string, f: (v: number) => number) => {
    const [w, wA] = [f(c), f(cA)]
    if (w !== wA) reglas.push(muestra(id, p => `opacity:${redondo(f(mezcla(cA, c, p)))}`, 6))
    return w || wA ? `class="${id}" opacity="${redondo(w)}"` : ''
  }
  const enNieve = (atributos: string, html: string) => atributos && `<g ${atributos}>${html}</g>`
  const nMedia = cubre('xa2', rampa(0.3, 1))
  const nArbol = cubre('xa1', rampa(0.12, 0.6))
  const loma = `<use href="#s2" fill="url(#gc)"/><g clip-path="url(#m2)"><path d="${SUELO.sombra}" fill="#0c0b22" fill-opacity=".42"/><path d="${SUELO.luz}" fill="#8f8cc0" fill-opacity=".13"/>${enNieve(cubre('xr4', rampa(0.5, 1)), '<use href="#s2" fill="#8286b8" fill-opacity=".5"/>')}${manto('s', SUELO, '#a9afd6', true)}<path d="${CAMINOS}" fill="#6a6492" fill-opacity=".5"/>${enNieve(cubre('xr3', rampa(0.25, 0.6)), `<g stroke="#2b2a5c" stroke-opacity=".5" stroke-linecap="round">${HUELLAS}</g>`)}<rect y="860" width="1600" height="150" fill="url(#hondo)"/></g>${menguante(2)}`
  const matorral = (cerca: boolean) => COIRON.filter(q => (q.y > 846) === cerca).map(q => `<use href="#${q.id}" x="${q.x}" y="${q.y}"/>`).join('')
  const rocas = `<path d="${SOMBRAS_ROCA}" fill="#0b0a1e" fill-opacity=".5"/>${ROCAS.map(roca).join('')}${enNieve(cubre('xr1', rampa(0.1, 0.45)), `<g fill="#dfe3f4">${ROCAS.map(q => `<use href="#rn${q.m}" transform="translate(${q.x} ${q.y})scale(${redondea(q.e * 50) / 100})"/>`).join('')}</g>`)}`
  const montones = enNieve(cubre('xr2', rampa(0.5, 0.95)), `<path d="${MONTONES}" fill="#a4a9d2"/>`)

  const NC = COPOS.length
  const co = unionItems(NC, c, cA, c !== cA)
  if (co.total > co.desde) reglas.push(co.sale ? pasoC('xfo', 'opacity:1') : pasoC('xfi', 'opacity:0'))
  const nevada = (a: number, b: number) => COPOS.slice(a, b).map(q => `<path class="co" d="${q.d}" stroke-width="${q.w}" style="--dx:${q.dx}px;${fase(q.dur, 1, q.t)}"/>`).join('')
  const cambian = co.total > co.desde ? `<g class="${co.sale ? 'xfo" opacity="0' : 'xfi'}">${nevada(co.desde, co.total)}</g>` : ''
  const coposHtml = `<g stroke="#fff" stroke-linecap="round" stroke-opacity=".85">${nevada(0, co.desde)}${cambian}</g>`

  const estrellas = `<g stroke="#fff" stroke-linecap="round">${ESTRELLAS.map(e => `<path class="e" d="${e.p}" stroke-width="${e.w}" style="${fase(e.dur, 2, e.d)}"/>`).join('')}</g>`

  const fugaz = (x: number, y: number, desfase: number) => `<g class="fz ${compas.en('fz', desfase)}"><path d="M${x} ${y}l150-78" stroke="url(#fzg)" stroke-width="2.6" stroke-linecap="round"/></g>`
  const estela = ev === 'fugaz' ? fugaz(1150, 130, 0.2) : ev === 'cometa' ? fugaz(1150, 120, 0.1) + fugaz(900, 200, 0.6) + fugaz(1350, 250, 1.1) : ''
  const alud = ev === 'rayo'
    ? ESTELA.map((q, i) => { const t = (PASAN[i]! * 2.6) / 100 + 0.12; return `<g transform="translate(${q.x} ${q.y})"><g class="ae ${compas.en('ae', t, DURA_ALUD - t)}"><path d="${q.d}" fill="#bcc2e8" filter="url(#polvo)"/></g></g>` }).join('') +
      `<path class="ag ${compas.en('ag')}" d="M322 352L331 347L338 351L347 344L356 350L364 361L360 353L348 341L338 348L331 344Z" fill="#23215a"/><g fill="#eef1fb">${['M333 350L345 346L349 354L339 360Z', 'M346 346L357 352L354 361L347 356Z', 'M336 361L346 358L348 367L340 369Z'].map((d, i) => `<path class="se ${compas.en('se', i * 0.07)}" style="transform-origin:${[341, 352, 342][i]}px ${[353, 354, 364][i]}px" d="${d}"/>`).join('')}</g>` +
      [0.24, 0].map((t, i) => `<g class="af ${compas.en('af', t)}"><use href="#nb"${i ? '' : ' transform="rotate(150)scale(.8-.8)"'}/></g>`).join('') +
      [[402, 690, -44, -16], [462, 712, 48, -20]].map(([x, y, a, b], i) => `<g transform="translate(${x} ${y})"><g class="ap ${compas.en('ap', 1.55 + i * 0.05, 1.25)}" style="--x:${a}px;--y:${b}px"><use href="#nb"${i === 1 ? ' transform="scale(-1 1)"' : ''}/></g></g>`).join('')
    : ''
  const penachos =
    ev === 'compacta'
      ? PENACHOS.map(([p, e, t], i) => `<g transform="translate(${p[0]} ${p[1]})scale(${e})"><g class="pe ${compas.en('pe', t)}">${i ? '<use href="#pch"/>' : `<g id="pch">${PENACHO}</g>`}</g><g stroke="#eef1fa" stroke-width="2.2" stroke-linecap="round">${GRANOS.map(g => `<path class="pg ${compas.en('pg', t + g.t)}" d="${g.d}" style="--x:${g.gx}px;--y:${g.gy}px"/>`).join('')}</g></g>`).join('')
      : ''
  const bengala =
    ev === 'envio'
      ? `<g class="hu" style="transform-origin:${FX}px ${FY}px;animation-delay:${retraso()}"><g transform="translate(${FX} ${FY})" fill="url(#hm)">${HUMO}</g></g><g class="bg" style="animation-delay:${retraso()}"><circle cx="${FX}" cy="${FY}" r="190" fill="url(#bgl)"/><circle clip-path="url(#m1)" cx="${FX}" cy="${FY + 40}" r="130" fill="url(#bgn)"/></g>${[PORTADOR, ANDINISTA].map((a, i) => `<g class="cu${i}" style="animation-delay:${retraso()}">${a}</g>`).join('')}<g class="bg" style="animation-delay:${retraso()}"><circle cx="${FX}" cy="${FY}" r="5" fill="url(#bgc)"/><circle cx="${FX}" cy="${FY}" r="1.3" fill="#fff"/></g>`
      : ''

  const opVentana = (v: number) => (0.1 + 0.9 * v).toFixed(4)
  if (luzA !== luz) reglas.push(pasoL('xl', `opacity:${opVentana(luzA)}`))
  if (hayTrabajo) reglas.push(pasoT('xt', `opacity:${w0.toFixed(3)}`))
  const cristal = (d: string) => `<path d="${d}" fill="#ffc26a"/>`
  const suelos = (x: number) => `<ellipse cx="${x - 5}" cy="15" rx="34" ry="11" fill="url(#charco)"/>`
  const luces = `<g class="xl" opacity="${opVentana(luz)}">${suelos(-28)}<circle cx="-28" cy="-22" r="30" fill="url(#tibia)"/><circle cy="-54" r="20" fill="url(#tibia)" opacity=".7"/>${cristal(ventanas.limite)}</g><g class="xt" opacity="${w1}">${suelos(28)}<circle cx="28" cy="-22" r="30" fill="url(#tibia)"/>${cristal(ventanas.trabajo)}</g>`
  const techo = NIEVE_TECHO.map((d, i) => enNieve(cubre(`xt${i}`, [rampa(0.03, 0.2), rampa(0.5, 0.78), rampa(0.5, 0.78)][i]!), `<path d="${d}" fill="${['#c9cee9', '#a9b0d8', '#eceffa'][i]}"/>`)).join('')
  const zocalo = enNieve(cubre('xt3', rampa(0.52, 0.7)), '<path d="M-60 5C-54-4-46-7-36-5C-28-9-22-3-17 1L-13 5C-26 9-48 9-60 5ZM15 4C22-3 32-6 42-4C60-9 82-15 104-15C112-13 118-9 122-5C100 1 60 8 30 8Z" fill="#c9cee9"/>')
  const refugio = `<g transform="translate(${HX} ${HY})">${REFUGIO_ATRAS}${REFUGIO}${HUECOS}${luces}${CRUCES}${techo}${CHIMENEA}<path d="M-1-43h2v5h-2Z" fill="#17101f"/><path d="M-3.4-38.4H3.4L2.4-31.6H-2.4Z" fill="#2b2136"/><path d="M-1.8-37.4H1.8L1.4-32.6H-1.4Z" fill="#8d6b52"/>${zocalo}</g>`

  // Tests: el farol del refugio destella dos veces en verde si pasan o en rojo si fallan.
  const colorBaliza = ev === 'aprueba' ? '#7dffb0' : ev === 'reprueba' ? '#ff5a48' : null
  if (colorBaliza) reglas.push('.rz{opacity:0;animation:rz 2.4s ease-in-out 1 both}@keyframes rz{0%{opacity:0}9%,17%{opacity:1}29%{opacity:0}40%,50%{opacity:1}70%,100%{opacity:0}}')
  const baliza = colorBaliza
    ? `<g transform="translate(${HX} ${HY})"><g class="rz" style="animation-delay:${retraso()}"><ellipse cy="16" rx="62" ry="12" fill="url(#rzg)" opacity=".7"/><circle cy="-35" r="46" fill="url(#rzg)"/><path d="M-1.8-37.4H1.8L1.4-32.6H-1.4Z" fill="${colorBaliza}"/></g></g>`
    : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${HX} ${HY - 35})`, 95, `<ellipse cy="50" rx="86" ry="14" fill="url(#leg)"/><path d="M-1.8-2.4H1.8L1.4 2.4H-1.4Z" fill="#fff0cc"/>`)
  const andinistas =
    s.trabajando || hayTrabajo
      ? `<g class="xt" opacity="${w1}">${ANDINISTAS.map(({ d, en }) => `<g class="an" transform="translate(${en[0]} ${en[1]})" style="${fase(90, 1, d * 90)}"><use href="#ad"/></g>`).join('')}</g><defs><g id="ad"><circle r="8" fill="url(#frontal)"/><path d="M-1.6 3.6L-1.2-1.4Q0-2.8 1.2-1.4L1.6 3.6Z" fill="#1a1636"/><circle cy="-2.2" r="1.5" fill="#ffe9bd"/></g></defs>`
      : ''

  const velo = (espera: boolean, calma: boolean) => [espera ? 0.35 : calma ? 0.55 : 1, espera ? 0 : calma ? 0.3 : 1]
  const veloAhora = velo(s.espera, s.inactivo)
  const veloAntes = velo(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  const pasoVelo = pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)
  veloAhora.forEach((o, i) => o !== veloAntes[i] && reglas.push(pasoVelo(`xq${i}`, `opacity:${veloAntes[i]}`)))
  const conVelo = (i: number, html: string) => (veloAhora[i] === 1 && veloAntes[i] === 1 ? html : `<g class="xq${i}" opacity="${veloAhora[i]}">${html}</g>`)
  if (s.espera) reglas.push('.an{animation-play-state:paused}')
  const fiesta = ev === 'cometa' || ev === 'envio'
  const clawd = s.clawd ? cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, UA, fiesta ? retraso() : '') + escenaClawd(s, ahoraMs, ev, reglas, compas) : ''
  if (s.clawd && fiesta) reglas.push(CSS_FIESTA)
  if (s.clawd && ev === 'rayo') reglas.push(CSS_TROPIEZO)

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valorTexto = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="224" y="${y + 33}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="224" y="${y + 33}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const fila = (y: number, etiqueta: string, valor: string) =>
    `<path d="${y ? 'M2 53L246 52L248 74L244 100L70 101L1 99L-2 76Z' : 'M-1 2L120 0L247 1L245 25L248 47L1 49L1 27Z'}" fill="url(#madera)"/><path d="${y ? 'M2 53L246 52L246.4 55L2 56Z' : 'M-1 2L120 0L247 1L247 4L120 3L-.6 5Z'}" fill="#a87a4e" fill-opacity=".7"/><path d="${y ? 'M1 99L70 101L244 100L245 95.6L70 97L.4 95.4Z' : 'M1 49L248 47L247 43L1 45Z'}" fill="#1f110a" fill-opacity=".45"/>` +
    `<path d="M6 ${y + 14}C70 ${y + 10} 150 ${y + 18} 240 ${y + 13}M4 ${y + 35}C90 ${y + 39} 160 ${y + 31} 243 ${y + 37}M60 ${y + 24}C100 ${y + 21} 120 ${y + 27} 150 ${y + 24}" stroke="#2a190d" stroke-opacity=".3" stroke-width="1.1" fill="none"/>` +
    `<path d="M62 ${y + 9}h3v3h-3ZM181 ${y + 9}h3v3h-3ZM62 ${y + 38}h3v3h-3ZM181 ${y + 38}h3v3h-3Z" fill="#1f110a"/>` +
    `<text x="22" y="${y + 31}" class="et">${etiqueta}</text>${valor}`
  const opNieve = (v: number) => Math.min(1, Math.max(0, (v - 0.08) * 400)).toFixed(3)
  const nN = cA === c ? 0 : Math.ceil(Math.abs(c - cA) * 4)
  if (nN) reglas.push(fundidoFijo('xd', nN, transcurrido(s.contextoMs, ahoraMs)))
  const capa = (v: number, k: number) => +opNieve(v) ? `<path${nN ? ` class="xd${k}" opacity="${+(k === nN)}"` : ''} d="${nieveDe(v)}" fill-opacity="${(0.92 * +opNieve(v)).toFixed(3)}"/>` : ''
  const nieveLetrero = `<g${nN ? ' class="xd" style="isolation:isolate"' : ''} fill="#e3e6f1">${Array.from({ length: nN + 1 }, (_, k) => capa(nN ? mezcla(cA, c, k / nN) : c, k)).join('')}</g>`
  const letrero = `<g class="ind">
<path d="M-70 178Q20 154 60 156Q190 150 262 166Q330 178 360 200H-70Z" fill="#100e22" fill-opacity=".55"/>
<path d="M57 90H70V176H57ZM176 90H189V174H176Z" fill="#3a2414"/><path d="M66 90h4v86h-4ZM185 90h4v84h-4Z" fill="#6b4529"/><path d="M57 100h13v5H57ZM176 100h13v5h-13Z" fill="#160b06" fill-opacity=".6"/>
${fila(0, etq.contexto, valorTexto(0, s.contexto, s.contextoTxt, 0, fundeC))}${fila(52, etq.limite, valorTexto(52, s.limite, s.limiteTxt, 1, fundeL))}
${nieveLetrero}<path d="${MONTICULO}" fill="url(#gmo)"/>${enNieve(cubre('xt4', rampa(0.12, 0.7)), `<path d="${MONTICULO_NIEVE}" fill="#aeb4d9"/>`)}<use href="#r3" transform="translate(98 176)scale(.42)"/><use href="#c10" x="50" y="174"/><use href="#c11" x="76" y="177"/><use href="#c11" x="171" y="172"/><use href="#c10" x="196" y="175"/><use href="#c20" x="18" y="188"/><use href="#c21" x="232" y="190"/>
</g>`

  const nF = luzA === luz ? 0 : Math.ceil(Math.abs(luz - luzA) * 12)
  if (nF) reglas.push(fundidoFijo('xm', nF, transcurrido(s.limiteMs, ahoraMs)))
  if (luzA !== luz) reglas.push(pasoL('xh', `opacity:${(0.25 + 0.75 * luzA).toFixed(4)}`))
  const opAurora = (w: number) => (0.16 + 0.14 * w) / 0.3
  if (hayTrabajo) reglas.push(pasoT('xa', `opacity:${opAurora(w0).toFixed(4)}`))

  return acortar(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (fiesta ? DEFS_FIESTA : '') : ''}
<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a16"/><stop offset=".5" stop-color="#121834"/><stop offset=".72" stop-color="#2b2550"/><stop offset=".9" stop-color="#4a3058"/><stop offset="1" stop-color="#5a3552"/></linearGradient>
<linearGradient id="gl" x1="0" y1="500" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4b477a"/><stop offset="1" stop-color="#403b6c"/></linearGradient>
<linearGradient id="gm" x1="0" y1="300" x2="0" y2="800" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4a4678"/><stop offset="1" stop-color="#322f5c"/></linearGradient>
<linearGradient id="gb" x1="0" y1="735" x2="0" y2="860" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2f2c55"/><stop offset="1" stop-color="#3a3664"/></linearGradient>
<linearGradient id="gc" x1="0" y1="765" x2="0" y2="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#37335c"/><stop offset=".35" stop-color="#2a2748"/><stop offset="1" stop-color="#1a1830"/></linearGradient>
<linearGradient id="gbn" x1="0" y1="735" x2="0" y2="860" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a6abd6"/><stop offset="1" stop-color="#6f6fa6"/></linearGradient>
<linearGradient id="gmo" x1="0" y1="164" x2="0" y2="192" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2f2b4e"/><stop offset="1" stop-color="#1c1a34"/></linearGradient>
<linearGradient id="hondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0b1c" stop-opacity="0"/><stop offset="1" stop-color="#0c0b1c" stop-opacity=".5"/></linearGradient>
<radialGradient id="charco"><stop offset="0" stop-color="#ffc06a" stop-opacity=".55"/><stop offset=".5" stop-color="#ffc06a" stop-opacity=".22"/><stop offset="1" stop-color="#ffc06a" stop-opacity="0"/></radialGradient>
<linearGradient id="bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4076" stop-opacity="0"/><stop offset="1" stop-color="#4a4076" stop-opacity=".8"/></linearGradient>
<linearGradient id="bm" x1="0" y1="560" x2="0" y2="830" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3f3a6c" stop-opacity="0"/><stop offset=".6" stop-color="#3f3a6c" stop-opacity=".55"/><stop offset="1" stop-color="#443e70" stop-opacity=".95"/></linearGradient>
<radialGradient id="jiron"><stop offset="0" stop-color="#4a4878" stop-opacity=".4"/><stop offset="1" stop-color="#4a4878" stop-opacity="0"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#f6ecd2" stop-opacity=".62"/><stop offset=".15" stop-color="#f1e4c6" stop-opacity=".4"/><stop offset=".3" stop-color="#d9cdb8" stop-opacity=".17"/><stop offset=".55" stop-color="#b0acb0" stop-opacity=".05"/><stop offset="1" stop-color="#9a9aae" stop-opacity="0"/></radialGradient>
${colorBaliza ? `<radialGradient id="rzg"><stop offset="0" stop-color="${colorBaliza}" stop-opacity=".75"/><stop offset=".25" stop-color="${colorBaliza}" stop-opacity=".22"/><stop offset="1" stop-color="${colorBaliza}" stop-opacity="0"/></radialGradient>` : ''}<radialGradient id="tibia"><stop offset="0" stop-color="#ffc870" stop-opacity=".6"/><stop offset="1" stop-color="#ffc870" stop-opacity="0"/></radialGradient>
<radialGradient id="frontal"><stop offset="0" stop-color="#ffd59a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></radialGradient>
${Array.from({ length: nF + 1 }, (_, k) => `<mask id="fase${k}"><path d="${faseLunar(1330, 170, 44, nF ? mezcla(luzA, luz, k / nF) : luz)}" fill="#fff" filter="url(#terminador)"/></mask>`).join('')}
${defsLuna('#f3ead2', '#e3d8ba')}${DEF_LUNA}
<filter id="fau" filterUnits="userSpaceOnUse" x="-300" y="60" width="2200" height="480"><feGaussianBlur stdDeviation="30 26"/></filter><filter id="terminador" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="2.6"/></filter>
<linearGradient id="au" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5fd3b0" stop-opacity="0"/><stop offset=".5" stop-color="#5fd3b0" stop-opacity=".3"/><stop offset="1" stop-color="#8b7ae6" stop-opacity="0"/></linearGradient>
<linearGradient id="fzg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e472b"/><stop offset="1" stop-color="#4f311c"/></linearGradient>
${ev === 'rayo' ? '<filter id="polvo" x="-.4" y="-.3" width="1.8" height="1.6"><feGaussianBlur stdDeviation="3.4"/></filter><filter id="nubes" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="2.1"/></filter>' + NUBE : ''}<filter id="bruma" x="-.3" y="-1" width="1.6" height="3"><feGaussianBlur stdDeviation="7"/></filter><filter id="velo" x="-.3" y="-1" width="1.6" height="3"><feGaussianBlur stdDeviation="3.5"/></filter>
<linearGradient id="pn" x1="0" y1="0" x2="-280" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#eef1fa" stop-opacity=".95"/><stop offset=".3" stop-color="#e2e6f4" stop-opacity=".6"/><stop offset="1" stop-color="#d6daee" stop-opacity="0"/></linearGradient>
<radialGradient id="hm" cx="0" cy="0" r="125" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd2dc" stop-opacity=".8"/><stop offset=".3" stop-color="#d6a9bd" stop-opacity=".5"/><stop offset="1" stop-color="#8d86a6" stop-opacity="0"/></radialGradient>
<radialGradient id="bgl"><stop offset="0" stop-color="#ff6b86" stop-opacity=".55"/><stop offset=".08" stop-color="#ff4d6d" stop-opacity=".3"/><stop offset=".3" stop-color="#e8406a" stop-opacity=".1"/><stop offset="1" stop-color="#e8406a" stop-opacity="0"/></radialGradient>
<radialGradient id="bgn"><stop offset="0" stop-color="#ff9ab0" stop-opacity=".45"/><stop offset=".45" stop-color="#ff8fa6" stop-opacity=".15"/><stop offset="1" stop-color="#ff8fa6" stop-opacity="0"/></radialGradient>
<filter id="ng" filterUnits="userSpaceOnUse" x="-20" y="750" width="1640" height="270" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".018 .05" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="17" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".8 .5" result="n"/><feGaussianBlur stdDeviation="9 3.5"/><feOffset dx="5" dy="-3.5"/><feComposite in="n" operator="out"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .32 0 0 0 0 .56 0 0 0 .9 0"/><feComposite in2="n" operator="atop"/></filter><filter id="ns" filterUnits="userSpaceOnUse" x="-20" y="750" width="1640" height="270"><feOffset dx="-3" dy="5"/><feGaussianBlur stdDeviation="6 3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 .01 0 0 0 .7 0"/></filter><radialGradient id="bgc"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#ffd0da" stop-opacity=".95"/><stop offset=".6" stop-color="#ff5c7a" stop-opacity=".5"/><stop offset="1" stop-color="#ff3d63" stop-opacity="0"/></radialGradient>
${[LEJANA, MACIZO, SUELO].map((k, i) => `<path id="s${i}" d="${k.silueta}"/><clipPath id="m${i}"><use href="#s${i}"/></clipPath>`).join('')}${DEFS_MATAS}${DEFS_ROCAS}${DEFS_ARAUCARIAS}${COPITAS.map((d, i) => `<path id="b${i}" d="${d}"/>`).join('')}
</defs><style>
.e{animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.au{animation:au 40s ease-in-out infinite alternate}@keyframes au{from{transform:translateX(-140px)}to{transform:translateX(140px)}}
.jr{animation:jr 60s ease-in-out infinite alternate}@keyframes jr{from{transform:translateX(-90px)}to{transform:translateX(90px)}}
.co{animation-name:co;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes co{to{transform:translate(var(--dx),1350px)}}
.an{animation-name:an;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes an{${KF_SENDA}}
${ev === 'envio' ? CSS_ENVIO : ''}
.et{font-family:'Segoe UI',system-ui,sans-serif;font-size:14px;letter-spacing:1.5px;fill:#e6cfa6}.va{font-family:'Segoe UI',system-ui,sans-serif;font-size:24px;font-weight:700;fill:#fff3da;text-anchor:end}
${compas.css((CSS_EVENTO[ev ?? ''] ?? '') + reglas.join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#cielo)"/>
${conVelo(0, `<g class="xa" opacity="${opAurora(w1).toFixed(4)}"><g class="au" style="${fase(80, K_AURORA, 0, 2)}"><path d="M-200 300C200 200 600 360 1000 250S1600 220 1800 300L1800 380C1400 320 1000 420 600 360S0 330-200 380Z" fill="url(#au)" filter="url(#fau)"/></g></g>`)}
${estrellas}${estela}
<circle class="xh" cx="1330" cy="170" r="300" fill="url(#halo)" opacity="${(0.25 + 0.75 * luz).toFixed(4)}"/><g transform="translate(1330 170)"><circle r="44" fill="#141829" fill-opacity=".62"/><use href="#lu" opacity=".08"/></g>${nF ? `<g class="xm" style="isolation:isolate">` : ''}${Array.from({ length: nF + 1 }, (_, k) => `<g mask="url(#fase${k})"><g${nF ? ` class="xm${k}" opacity="${+(k === nF)}"` : ''}><use href="#lu" x="1330" y="170"/></g></g>`).join('')}${nF ? '</g>' : ''}
${lejana}<rect y="560" width="1600" height="180" fill="url(#bl)"/>
${macizo}${andinistas}${alud}${penachos}${bengala}<rect y="560" width="1600" height="300" fill="url(#bm)"/>
<g class="jr" style="${fase(120, 1, 0, 2)}" opacity=".8"><ellipse cx="500" cy="742" rx="260" ry="20" fill="url(#jiron)"/><ellipse cx="850" cy="744" rx="230" ry="18" fill="url(#jiron)"/><ellipse cx="1150" cy="728" rx="230" ry="17" fill="url(#jiron)"/></g>
<g fill="url(#gb)"><path id="md" d="${LOMA_MEDIA}"/></g>${enNieve(nMedia, `<use href="#md" fill="url(#gbn)" fill-opacity=".72"/>`)}<g fill="#1d1b3a">${BOSQUE}</g>
${loma}${SOMBRAS_ATRAS}${ATRAS.map(a => arbol(a, nArbol && `${nArbol} fill="#dfe3f4"`)).join('')}${matorral(false)}${refugio}${baliza}${llamada}${rocas}${SOMBRAS_DELANTE}${DELANTE.map(a => arbol(a, nArbol && `${nArbol} fill="#dfe3f4"`)).join('')}${APACHETA}${CARPA}${matorral(true)}${montones}${clawd}${conVelo(1, coposHtml)}${letrero}
</svg>`)
}
