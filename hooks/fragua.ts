import { AMBAR, apretar, azar, enCurso, enTarea, esquina, etiquetas, eventoVigente, fundidoFijo, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, cuadrilla, DEFS_FIESTA, DEFS_SUENO, escala, figura, GLOBO, type P, paseo, sombra, sprite, type Tarea, zetas } from './clawd.ts'

const { r: rnd, n: ent } = azar(11930417)
const f1 = (v: number) => +v.toFixed(1)
const o3 = (v: number) => +v.toFixed(3)
type Parada = [number, string, number?]
const paradas = (ps: Parada[]) => ps.map(([o, c, a]) => `<stop offset="${o3(o)}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${o3(a)}"`}/>`).join('')
const lin = (id: string, attrs: string, ps: Parada[]) => `<linearGradient id="${id}" ${attrs}>${paradas(ps)}</linearGradient>`
const radial = (id: string, ps: Parada[], attrs = '') => `<radialGradient id="${id}" ${attrs}>${paradas(ps)}</radialGradient>`
const VERT = 'x1="0" y1="0" x2="0" y2="1"'
const USO = 'gradientUnits="userSpaceOnUse"'
// Quita los fotogramas iguales a sus dos vecinos: no cambian la animación.
const sinRepetir = (css: string) => css.replace(/(\{[^{}]+\})(?:[\d.]+%\1)+(?=[\d.]+%\1)/g, '$1')
const suave = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const tinte = (a: string, b: string, t: number) => `#${[1, 3, 5].map(i => Math.round(mezcla(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')}`
const poli = (p: P[]) => {
  let [a, b] = [0, 0]
  return `${p
    .map(([x, y], i) => {
      const [u, v] = [f1(x), f1(y)]
      const d = i ? `${i === 1 ? 'l' : ' '}${f1(u - a)} ${f1(v - b)}` : `M${u} ${v}`
      ;[a, b] = [u, v]
      return d
    })
    .join('')}z`
}
const entero = ([x, y]: P): P => [Math.round(x), Math.round(y)]
const caja = (x: number, y: number, w: number, h: number) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}z`
const traza = (d: string, fill: string, o?: number) => (d ? `<path d="${d}" fill="${fill}"${o === undefined ? '' : ` fill-opacity="${o3(o)}"`}/>` : '')

// Sillares por hiladas irregulares; `lados` da los bordes de cada hilada.
const PIEDRA = ['#1f2a3f', '#263348', '#1a2437', '#2c3950']
function sillares(y0: number, y1: number, alto: number, ancho: number, lados: (y: number) => P, tonos = PIEDRA) {
  const d = tonos.map(() => '')
  let luz = ''
  for (let y = y0; y < y1 - 6; ) {
    let h = Math.round(alto * (0.78 + rnd() * 0.5))
    if (y1 - y - h < alto * 0.6) h = y1 - y
    const [[a0, b0], [a1, b1]] = [lados(y), lados(y + h)]
    for (let u = 0; u < 1; ) {
      let v = u + (ancho * (0.6 + rnd() * 0.9)) / (b0 - a0)
      if (1 - v < (ancho * 0.45) / (b0 - a0)) v = 1
      const x = (k: number, abajo: boolean) => (abajo ? mezcla(a1, b1, k) : mezcla(a0, b0, k))
      const j = () => rnd() * 2.6
      const q: P[] = [[x(u, false) + 1 + j(), y + 1 + j()], [x(v, false) - 1 - j(), y + 1 + j()], [x(v, true) - 1 - j(), y + h - 1 - j()], [x(u, true) + 1 + j(), y + h - 1 - j()]]
      d[Math.floor(rnd() * tonos.length)] += poli(q.map(entero))
      if (rnd() < 0.55) luz += poli([q[0]!, q[1]!, [q[1]![0] - 3, q[1]![1] + 2], [q[0]![0] + 2, q[0]![1] + 2.4]].map(v => entero(v as P)))
      u = v
    }
    y += h
  }
  return d.map((t, i) => traza(t, tonos[i]!)).join('') + traza(luz, '#8fa9d0', 0.16)
}

// Paisaje tras el portón.
const [PX0, PX1, PY0, UMBRAL] = [872, 1566, 168, 694]
const LUNA: P = [1494, 262]
function cresta(x0: number, x1: number, y: (x: number) => number, paso: number, aspereza: number): P[] {
  const p: P[] = []
  for (let x = x0; x <= x1; x += paso * (0.6 + rnd() * 0.8)) p.push([x, y(x) + (rnd() - 0.5) * aspereza])
  return [...p, [x1, y(x1)]]
}
const area = (p: P[], fondo: number) => poli([...p, [p.at(-1)![0], fondo], [p[0]![0], fondo]])

const MONTES = (() => {
  const cumbres: P[] = [[860, 452], [905, 418], [948, 396], [985, 352], [1012, 338], [1046, 372], [1088, 398], [1118, 384], [1146, 360], [1174, 342], [1204, 368], [1254, 394], [1304, 408], [1344, 384], [1380, 398], [1428, 424], [1480, 410], [1530, 430], [1580, 422]]
  const linea: P[] = cumbres.flatMap(([x, y], i) => {
    const s = cumbres[i + 1]
    return s ? [[x, y], [mezcla(x, s[0], 0.36), mezcla(y, s[1], 0.36) + ent(-5, 3)], [mezcla(x, s[0], 0.7), mezcla(y, s[1], 0.7) + ent(-3, 6)]] as P[] : [[x, y]] as P[]
  })
  // Caras en sombra: cada cumbre baja por la izquierda, lejos de la luna.
  const sombra = ([[1012, 338, 120], [1174, 342, 124], [1344, 384, 70], [1480, 410, 50], [905, 418, 50], [1118, 384, 54]] as [number, number, number][])
    .map(([x, y, h]) => `M${x} ${y}l6 ${f1(h * 0.24)}l-9 ${f1(h * 0.16)}l12 ${f1(h * 0.24)}l-7 ${f1(h * 0.18)}l9 ${f1(h * 0.18)}l-${f1(h * 0.95)} 0l${f1(h * 0.2)} ${f1(-h * 0.3)}l${f1(h * 0.16)} ${f1(-h * 0.08)}l${f1(h * 0.13)} ${f1(-h * 0.26)}z`)
    .join('')
  return `<path d="${area(linea, 540)}" fill="url(#monte)"/><path d="${sombra}" fill="url(#umbria)"/>`
})()

// Curva suave por puntos (Catmull-Rom).
const fluida = (p: P[], sigue = false) =>
  p
    .map(([x, y], i) => {
      if (!i) return `${sigue ? 'L' : 'M'}${f1(x)} ${f1(y)}`
      const [a, b, d] = [p[Math.max(0, i - 2)]!, p[i - 1]!, p[Math.min(p.length - 1, i + 1)]!]
      return `C${f1(b[0] + (x - a[0]) / 6)} ${f1(b[1] + (y - a[1]) / 6)} ${f1(x - (d[0] - b[0]) / 6)} ${f1(y - (d[1] - b[1]) / 6)} ${f1(x)} ${f1(y)}`
    })
    .join('')

// Lomas: la altura de cada una es una función, para que pinos, postes y huellas se apoyen en ella.
const L1 = (x: number) => 500 + 5 * Math.sin(x / 71) + 4 * Math.sin(x / 31 + 1)
const L2 = (x: number) => 546 + 9 * Math.sin(x / 97 + 2.2) + 3 * Math.sin(x / 37)
const L3 = (x: number) => 590 + 7 * Math.sin(x / 118 + 0.6) + 3 * Math.sin(x / 43 + 2)
const L4 = (x: number) => 652 + 7 * Math.sin(x / 88 + 3.4) + 3 * Math.sin(x / 39)
const tramo = (y: (x: number) => number, x0 = PX0 - 10, x1 = PX1 + 10, n = 18) => Array.from({ length: n + 1 }, (_, i): P => [mezcla(x0, x1, i / n), y(mezcla(x0, x1, i / n))])
const loma = (y: (x: number) => number) => `${fluida(tramo(y))}V720H${PX0 - 10}Z`
// Montículo del mismo tono que el suelo: entierra la base de lo que está plantado.
const monticulo = (x: number, y: number, w: number, h: number) => `M${f1(x - w)} ${f1(y + 5)}C${f1(x - w * 0.6)} ${f1(y + 3)} ${f1(x - w * 0.55)} ${f1(y - h * 0.7)} ${f1(x - w * 0.15)} ${f1(y - h)}C${f1(x + w * 0.2)} ${f1(y - h * 1.15)} ${f1(x + w * 0.5)} ${f1(y - h * 0.5)} ${f1(x + w * 0.62)} ${f1(y - h * 0.1)}C${f1(x + w * 0.75)} ${f1(y + 2)} ${f1(x + w * 0.9)} ${f1(y + 4)} ${f1(x + w)} ${f1(y + 5)}L${f1(x)} ${f1(y + 12)}Z`

// Bosque lejano: siluetas de pisos desiguales, casi perdidas en la bruma.
const silueta = (x: number, y: number, h: number) => {
  const lado = (s: number) => {
    const p: P[] = []
    for (let v = 0.12 + rnd() * 0.06; v < 0.97; v += 0.13 + rnd() * 0.09) {
      const a = h * (0.03 + 0.2 * v) * (0.7 + rnd() * 0.5)
      p.push([x + s * a, y - h * (1 - v) + a * 0.35], [x + s * a * 0.62, y - h * (1 - v) + a * 0.2])
    }
    return p
  }
  return poli([[x, y - h], ...lado(1), [x + h * 0.05, y + 2], [x - h * 0.05, y + 2], ...lado(-1).reverse()])
}
const LEJOS_X: P[] = [[884, 52], [901, 70], [917, 46], [958, 60], [973, 40], [1040, 34], [1056, 50], [1068, 38], [1112, 30], [1146, 46], [1158, 34], [1206, 40], [1219, 55], [1234, 33], [1246, 26], [1330, 36], [1342, 56], [1357, 42], [1412, 34], [1424, 50], [1452, 61], [1466, 44], [1476, 30], [1536, 66], [1552, 50]]
const LEJOS = `<path d="${LEJOS_X.map(([x, h]) => silueta(x, L1(x) + 8, h)).join('')}" fill="#1b2f54"/><path d="${LEJOS_X.map(([x, h]) => monticulo(x, L1(x) + 8, h * 0.42, 3)).join('')}" fill="url(#campo)"/>`

// Pino cercano, piso a piso: falda festoneada y almohada de nieve con borde grumoso. Base en (0, 0), alto 200.
function pino(id: string, semilla: number, n: number) {
  const { r } = azar(semilla)
  const pisos: string[] = []
  let y = -200
  for (let i = 0; i < n; i++) {
    const u = (i + 0.7) / n
    const [al, ar] = [0, 1].map(() => (6 + 52 * u ** 0.9) * (0.8 + r() * 0.38)) as [number, number]
    const alto = (200 / n) * (1.25 + 0.5 * u) * (0.9 + r() * 0.25)
    const [cx, y0] = [(r() - 0.5) * 4, y]
    const [yl, yr] = [y0 + alto * (0.84 + r() * 0.16), y0 + alto * (0.84 + r() * 0.16)]
    const borde = (xa: number, ya: number, xb: number, yb: number, lobulos: number, cae: number) => {
      let d = ''
      let [px, py] = [xa, ya]
      for (let k = 1; k <= lobulos; k++) {
        const t = k === lobulos ? 1 : (k + (r() - 0.5) * 0.5) / lobulos
        const [qx, qy] = [mezcla(xa, xb, t), mezcla(ya, yb, t) + (k === lobulos ? 0 : Math.sin(t * Math.PI) * cae)]
        const g = Math.abs(qx - px)
        d += `C${f1(mezcla(px, qx, 0.1))} ${f1(py + g * (0.42 + r() * 0.2))} ${f1(mezcla(px, qx, 0.75))} ${f1(qy + g * (0.4 + r() * 0.2))} ${f1(qx)} ${f1(qy)}`
        ;[px, py] = [qx, qy]
      }
      return d
    }
    const arriba = (x: number, yy: number) => `C${f1(cx + (x - cx) * 0.22)} ${f1(y0 + (yy - y0) * 0.5)} ${f1(cx + (x - cx) * 0.6)} ${f1(yy - (yy - y0) * 0.16)} ${f1(x)} ${f1(yy)}`
    const falda = `M${f1(cx)} ${f1(y0)}${arriba(cx + ar, yr)}${borde(cx + ar, yr, cx - al, yl, 4 + Math.round(u * 3), alto * 0.16)}C${f1(cx - al * 0.6)} ${f1(yl - (yl - y0) * 0.16)} ${f1(cx - al * 0.22)} ${f1(y0 + (yl - y0) * 0.5)} ${f1(cx)} ${f1(y0)}Z`
    const almohada = (x: number, yy: number, k: number, hondo: number) => {
      const [tx, ty] = [cx + (x - cx) * k, y0 + (yy - y0) * k ** 0.62]
      return `M${f1(cx)} ${f1(y0)}C${f1(cx + (tx - cx) * 0.22)} ${f1(y0 + (ty - y0) * 0.44)} ${f1(cx + (tx - cx) * 0.6)} ${f1(ty - (ty - y0) * 0.2)} ${f1(tx)} ${f1(ty - 1.5)}${borde(tx, ty - 1.5, cx - (x - cx) * 0.1, mezcla(y0, ty, hondo), 3, alto * 0.05)}Z`
    }
    const nieveD = i === n - 3 ? '' : traza(almohada(cx + ar, yr, 0.8 + r() * 0.16, 0.62 + r() * 0.12), 'currentColor', i % 2 ? 0.86 : 1)
    const nieveI = r() < 0.6 ? traza(almohada(cx - al, yl, 0.62 + r() * 0.26, 0.5 + r() * 0.12), '#5272a4') : ''
    pisos.push(traza(falda, i % 2 ? '#0d1a33' : '#111f3b') + nieveI + nieveD)
    y += (200 / n) * (0.72 + r() * 0.22)
  }
  return `<g id="${id}"><path d="M-6-24H6L8 6H-8Z" fill="#0a1428"/>${pisos.reverse().join('')}</g>`
}
const PINOS = pino('p1', 7717, 8) + pino('p2', 90533, 7)
const CERCA_X: [string, number, number, number][] = [['p2', 898, 0.72, 0.8], ['p1', 936, 1.02, 1.1], ['p2', 1012, 0.58, 0.66], ['p2', 1508, 0.5, 0.6], ['p1', 1550, 0.92, 1.04]]
const CERCA =
  CERCA_X.map(([id, x, a, b]) => `<use href="#${id}" color="${x < 1200 ? '#5a79a9' : '#a6c2ea'}" transform="translate(${x} ${f1(L3(x) + 6)}) scale(${a} ${f1(b * 1.06)})"/>`).join('') +
  `<path d="${CERCA_X.map(([, x, a]) => monticulo(x + 3, L3(x) + 6, a * 72, 7 * a + 3)).join('')}" fill="url(#campo3)"/>`
// Sombras de luna: bajan hacia el observador y se pierden.
const SOMBRAS = `<path d="${CERCA_X.map(([, x, a]) => {
  const [y, w, h] = [L3(x) + 1, a * 46, a * 80]
  return `M${f1(x - w * 0.8)} ${f1(y)}C${f1(x - w * 1.5)} ${f1(y + h * 0.35)} ${f1(x - w * 2)} ${f1(y + h * 0.7)} ${f1(x - w * 2.9)} ${f1(y + h)}C${f1(x - w * 1.6)} ${f1(y + h * 0.86)} ${f1(x)} ${f1(y + h * 0.5)} ${f1(x + w * 0.9)} ${f1(y)}Z`
}).join('')}" fill="url(#sombraPino)"/>`
const ESTRELLAS = Array.from({ length: 34 }, () => `M${ent(PX0 + 10, PX1 - 130)} ${ent(182, 340)}h0`)

// Trineo cargado con las hojas ya terminadas, envueltas en lona y atadas.
const [TX, TY] = [1480, 611]
const TRINEO_LOCAL =
  `<path d="M-92 6C-60-2 40-4 84 0C70 10-30 15-92 6Z" fill="#1c3155" fill-opacity=".55"/>` +
  `<path d="M-50-8H56M-44-24l3 17M-4-24l2 17M38-24l-1 17" fill="none" stroke="#1a2338" stroke-width="4.4" stroke-linecap="round"/><path d="M58-6C24-6-20-6-50-6C-74-6-88-16-88-30C-88-40-79-44-73-39C-68-34-72-27-78-29" fill="none" stroke="#1f2a42" stroke-width="4.4" stroke-linecap="round"/>` +
  `<path d="M-46-24l3 24M-4-24l2 24M40-24l-2 24" stroke="#33415f" stroke-width="5" stroke-linecap="round"/>` +
  `<path d="M70 0C30 1-20 1-52 0C-78 0-93-12-93-28C-93-41-82-45-75-39C-69-33-74-25-81-28" fill="none" stroke="#51658c" stroke-width="5" stroke-linecap="round"/><path d="M68-2C30-1-20-1-52-2C-74-2-88-12-90-26" fill="none" stroke="#a9c1e6" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>` +
  `<path d="M52-40l28-6M53-33l31-1" stroke="#6f4150" stroke-width="5" stroke-linecap="round"/><path d="M61-51l3 15M67-42l1 17" stroke="#8ea6cb" stroke-width="3.4" stroke-linecap="round"/><path d="M79-46a4 4 0 1 1 8 0a4 4 0 1 1-8 0zM83-34a4 4 0 1 1 8 0a4 4 0 1 1-8 0z" fill="#a9c1e6"/>` +
  `<path d="M-60-26C-66-36-60-48-46-50C-38-54-32-52-26-48C-14-55 4-56 14-48C24-53 38-52 46-47C58-46 62-36 57-26Z" fill="#4d5f82"/><path d="M-58-38C-54-46-50-49-46-50C-38-54-32-52-26-48C-14-55 4-56 14-48C24-53 38-52 46-47C52-46 56-42 57-38C50-42 44-41 38-40C28-44 22-43 15-39C2-45-12-45-25-39C-34-44-46-43-58-38Z" fill="#a9bfdf"/>` +
  `<path d="M-22-37C-14-34-6-35 0-31C-8-31-16-32-22-37ZM20-36C28-33 36-34 42-31C34-29 26-31 20-36ZM-54-34C-48-31-42-32-36-29C-44-28-50-29-54-34Z" fill="#2f3d5a"/><path d="M-29-26C-31-34-30-42-27-49h4C-26-42-27-34-25-26ZM11-26C10-34 11-42 13-49h4C14-42 14-34 15-26Z" fill="#1f2a42"/>` +
  `<path d="M-74-27H66l5 7H-70Z" fill="#33415f"/><path d="M-74-27H66l1.6 2.4H-72.6Z" fill="#8aa5cf"/>`
const TRINEO = `<g transform="translate(${TX} ${TY}) scale(.86)">${TRINEO_LOCAL}</g>`

// Huellas de los patines: nacen en el trineo, se afinan y se pierden tras la loma.
const huella = (eje: P[], ancho: (k: number) => number) => {
  const m = eje.length - 1
  const normal = eje.map(([x, y], i): P => {
    const [a, b] = [eje[Math.max(0, i - 1)]!, eje[Math.min(m, i + 1)]!]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [x + (-(b[1] - a[1]) / l) * ancho(i / m), y + ((b[0] - a[0]) / l) * ancho(i / m)]
  })
  return `${fluida(eje)}${fluida([...normal].reverse(), true)}Z`
}
const CIMA_X = 1118
const RUTA = (dy: number, dx: number): P[] => {
  const fin = L3(CIMA_X + dx)
  return [[1600, TY + 5 + dy], [1520, TY + 1 + dy], [1444, TY + dy], [1398, TY + 3 + dy], [1356, TY + 6 + dy], [1310, TY + 7 + dy * 0.9], [1256, TY + 2 + dy * 0.75], [1206, TY - 6 + dy * 0.55], [1162, mezcla(TY - 9, fin, 0.5) + dy * 0.3], [CIMA_X + dx, fin]]
}
const SURCOS = [RUTA(0, 0), RUTA(-7, 9)].map(e => huella(e, k => mezcla(4.6, 0.5, k ** 0.8))).join('')
const LABIOS = [RUTA(-0.4, 0), RUTA(-7.4, 9)].map(e => huella(e, k => mezcla(-1.7, -0.2, k))).join('')

// Farol de señales del camino: después se enciende en verde o rojo.
const SENAL: P = [1374, 470]
const PIE_POSTE = L3(1392) + 20
const POSTE =
  `<path d="M1388 ${f1(PIE_POSTE)}C1360 ${f1(PIE_POSTE + 8)} 1320 ${f1(PIE_POSTE + 20)} 1276 ${f1(PIE_POSTE + 34)}C1326 ${f1(PIE_POSTE + 24)} 1370 ${f1(PIE_POSTE + 12)} 1397 ${f1(PIE_POSTE + 2)}Z" fill="url(#sombraPino)"/><path d="M1389 440h7l2 ${f1(PIE_POSTE - 438)}h-10z" fill="#141d32"/><path d="M1394 440h2l2 ${f1(PIE_POSTE - 438)}h-2z" fill="#8aa5cf" fill-opacity=".5"/><path d="M1364 446h26v5h-26zM1378 462l11-13 4 3-12 13z" fill="#141d32"/><path d="M1364 446C1368 442 1378 443 1386 444L1386 447H1364ZM1385 441C1386 433 1398 432 1400 441Z" fill="#b7cdea"/>` +
  `<path d="${monticulo(1393, PIE_POSTE + 1, 22, 7)}" fill="url(#campo3)"/><g transform="translate(${SENAL.join(' ')})"><path d="M-2-19h4v7h-4zM-7-13H7l3 5v18l-3 4H-7l-3-4V-8Z" fill="#101829"/><circle r="7.4" fill="#4b5c7e"/><circle r="5.6" fill="#1a2438"/><path d="M-3.4-1.4A3.8 3.8 0 0 1 .4-4" fill="none" stroke="#e4f0ff" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round"/></g>`

const VALLE = `${fluida(tramo(L4))}V612H${PX0 - 10}Z`
const AFUERA = [
  `<g clip-path="url(#vano)"><rect x="${PX0}" y="${PY0}" width="${PX1 - PX0}" height="380" fill="url(#noche)"/>${[0, 1].map(k => `<path class="tw${k ? ' tx' : ''}" d="${ESTRELLAS.filter((_, i) => i % 2 === k).join('')}" stroke="#d5e4ff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>`).join('')}` +
  `<circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="330" fill="url(#haloLuna)"/><circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="33" fill="url(#disco)"/><path d="M1478 250c6-8 17-6 19 0c2 6-6 7-6 13c-1 7-10 6-13 1c-3-4-4-9 0-14zM1503 272c5-4 12-1 11 4c-1 6-9 8-13 4c-2-3-1-6 2-8zM1505 243c4-1 8 2 7 6c-3 3-9 0-7-6z" fill="#9db4d6" fill-opacity=".42"/>` +
  `<path d="M1240 300C1290 288 1330 292 1372 284C1430 274 1500 288 1580 280V292C1510 300 1450 292 1400 300C1340 308 1290 302 1240 300Z" fill="url(#nube)"/><path d="M900 262C960 250 1010 258 1060 246C1120 236 1180 248 1230 244C1180 262 1120 256 1070 266C1010 276 950 266 900 262Z" fill="#8fb0e0" fill-opacity=".08"/>` +
  `${MONTES}<path d="${loma(L1)}" fill="url(#campo)"/>${LEJOS}<rect x="${PX0}" y="400" width="${PX1 - PX0}" height="150" fill="url(#neblina)"/><path d="${loma(L2)}" fill="url(#campo2)"/>`,
  `<path d="${loma(L3)}" fill="url(#campo3)"/><path d="${VALLE}" fill="url(#hondonada)"/>${CERCA}${SOMBRAS}<path d="${SURCOS}" fill="url(#surco)"/><path d="${LABIOS}" fill="url(#labio)"/>${POSTE}`,
]

// Obra: muro, portón y vigas.
const MADERA = ['#222b3f', '#2a344a', '#1d2536']
const MURO = `<rect x="-20" y="-20" width="1640" height="730" fill="#0f1727"/>${sillares(90, 700, 33, 62, () => [398, 846])}${sillares(90, 700, 33, 58, () => [-30, 106])}`
const veta = (x0: number, x1: number, y0: number, y1: number, n: number) =>
  Array.from({ length: n }, () => {
    const [x, y, w] = [ent(x0, x1 - 90), ent(y0, y1), ent(60, 190)]
    return `M${x} ${y}q${f1(w / 2)} ${ent(-3, 3)} ${Math.min(w, x1 - x)} 0q${f1(-w / 2)} ${ent(1, 5)} ${-Math.min(w, x1 - x)} 0z`
  }).join('')
const PORTON =
  `<path d="${caja(838, 160, 36, 540)}" fill="url(#poste)"/><path d="${caja(1564, 160, 60, 540)}" fill="url(#poste)"/><path d="M810 118H1620V170H810Z" fill="url(#viga)"/><path d="${veta(816, 1600, 128, 162, 16)}" fill="#0d1424" fill-opacity=".6"/>` +
  `<path d="M874 170H940C912 186 890 210 874 246ZM1564 170H1500C1528 186 1548 210 1564 246Z" fill="#1c2538"/><path d="M1500 170C1528 186 1548 210 1564 246V238C1550 208 1532 186 1508 170Z" fill="#7f9bc8" fill-opacity=".4"/>` +
  `<path d="M874 246V700h4V240z" fill="#7f9bc8" fill-opacity=".5"/><path d="M874 168H1564v3H874z" fill="#7f9bc8" fill-opacity=".28"/>`
// Hoja del portón, abierta contra el muro.
const HOJA = (() => {
  let t = ['', '', '']
  let y = 0
  for (let x = 634; x < 830; x += 33) t[y++ % 3] += caja(x, 206, 31.6, 486)
  return (
    `<path d="M622 200h222v494H622z" fill="#04070f" fill-opacity=".45"/>${t.map((d, i) => traza(d, MADERA[i]!)).join('')}<path d="M632 236h198v28H632zM632 622h198v28H632z" fill="#2d384f"/><path d="M640 622L804 264h24L664 622Z" fill="#29334a"/>` +
    `<path d="M632 236h198v2H632zM632 622h198v2H632z" fill="#7f9bc8" fill-opacity=".3"/><path d="M610 184h264v9H610z" fill="#3b4966"/><path d="M664 184h12v36h-12zM784 184h12v36h-12z" fill="#46546f"/><circle cx="670" cy="183" r="9" fill="#5a6a89"/><circle cx="790" cy="183" r="9" fill="#5a6a89"/>`
  )
})()
// Herramientas colgadas de una barra: tenazas, martillo, lima y herraduras.
const tenaza = (x: number, y: number, h: number, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-8 0C-7 ${h * 0.4} 4 ${h * 0.55} 3 ${h * 0.7}M8 0C7 ${h * 0.4}-4 ${h * 0.55}-3 ${h * 0.7}M3 ${h * 0.7}C12 ${h * 0.8} 9 ${h * 0.93} 2 ${h}M-3 ${h * 0.7}C-12 ${h * 0.8}-9 ${h * 0.93}-2 ${h}" fill="none" stroke="#46546f" stroke-width="4.6" stroke-linecap="round"/><circle cy="${h * 0.66}" r="4.4" fill="#6b7d9f"/></g>`
const martillo = (x: number, y: number, h: number) => `<path d="M${x - 3} ${y}h6l1.6 ${h}h-9.2z" fill="#39455f"/><path d="M${x - 17} ${y - 3}l4-5h20l12 6v8l-12 5h-20l-4-4z" fill="#5a6a89"/><path d="M${x - 17} ${y - 3}l4-5h20l12 6z" fill="#8297bb"/>`
const herradura = (x: number, y: number, a: number) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M-9 17C-20 2-15-15 0-15S20 2 9 17" fill="none" stroke="#51607e" stroke-width="6.5"/>`
const BARRA_MURO =
  `<path d="M430 330h176v6H430z" fill="#0a101c"/><path d="M430 329h176v2H430z" fill="#5f7398"/><path d="M440 322h8v22h-8zM588 322h8v22h-8z" fill="#33405a"/>${tenaza(468, 334, 122, 2)}${martillo(510, 342, 86)}${tenaza(546, 334, 104, -2)}<path d="M572 334h9l-2 74-3 14-3-14z" fill="#4b5a78"/>`

// Piso de lajas con fuga en el horizonte.
const PISO = (() => {
  const filas = [694, 712, 737, 772, 820, 886, 1010]
  const tonos = ['', '', '']
  filas.slice(1).forEach((y1, i) => {
    const y0 = filas[i]!
    const [k0, k1] = [(y0 - 430) / 264, (y1 - 430) / 264]
    for (let u = -800 / k1 - 60; u < 800 / k1 + 60; ) {
      const v = u + 62 + rnd() * 60
      const j = rnd() * 6
      tonos[Math.floor(rnd() * 3)] += poli([[800 + u * k0 + 1, y0 + 1], [800 + v * k0 - 1, y0 + 1], [800 + (v + j) * k1 - 1.6, y1 - 1.6], [800 + (u + j) * k1 + 1.6, y1 - 1.6]])
      u = v
    }
  })
  return `<rect x="-20" y="692" width="1640" height="330" fill="#0a101c"/>${tonos.map((d, i) => traza(d, ['#172033', '#1b263b', '#141c2d'][i]!)).join('')}`
})()
const LUZ_PISO = `<rect x="600" y="692" width="1020" height="330" fill="url(#claro)"/><path d="M864 684C900 684 940 688 980 688C1060 686 1130 694 1200 689C1290 684 1380 693 1450 688C1500 686 1540 688 1572 692C1572 704 1530 708 1480 706C1430 716 1370 706 1310 712C1240 720 1190 706 1120 713C1050 720 990 708 940 714C900 716 868 712 864 700Z" fill="url(#ventisca)"/>`
const VIGA_CERCA = `<path d="M-20-20H1620V112H-20Z" fill="url(#vigaCerca)"/><path d="${veta(0, 1600, 20, 104, 26)}" fill="#04070e" fill-opacity=".55"/><path d="M-20 109H1620v3H-20z" fill="#5f7aa8" fill-opacity=".28"/>`

// Hogar de piedra: campana, jambas y mesa.
const [HX0, HX1, MESA, BOCA] = [104, 398, 602, 366]
const FUEGO: P = [251, 560]
const HOGAR = (() => {
  const lados = (y: number): P => (y < 330 ? [mezcla(164, 88, suave(60, 330, y)), mezcla(338, 412, suave(60, 330, y))] : [84, 416])
  const ladrillos = Array.from({ length: 11 }, (_, i) => {
    const y = MESA - 22 - i * 21.4
    let d = ''
    for (let x = 136 - (i % 2) * 21; x < 368; x += 42) d += `M${Math.max(134, x + 1)} ${f1(y + 10.7)}h${Math.min(40, 368 - x - 1, x + 41 - 134)}`
    return d
  })
  return {
    fondo: `<path d="${caja(130, 340, 242, MESA - 340)}" fill="#0a0e18"/><path d="${ladrillos.filter((_, i) => i % 3 !== 1).join('')}" stroke="#1d2434" stroke-width="19.4"/><path d="${ladrillos.filter((_, i) => i % 3 === 1).join('')}" stroke="#232b3d" stroke-width="19.4"/>`,
    frente:
      `<path d="M160 60H342L418 334V366H82V334Z" fill="#0d1422"/>${sillares(60, 330, 31, 54, lados)}<path d="M74 332H426V368H74Z" fill="url(#dintel)"/><path d="${veta(80, 420, 340, 362, 8)}" fill="#0a101c" fill-opacity=".6"/><path d="M74 332H426v2.6H74z" fill="#8fa9d0" fill-opacity=".35"/>` +
      `<path d="${caja(100, 368, 34, 236)}${caja(368, 368, 34, 236)}" fill="#0d1422"/>${sillares(368, 602, 38, 40, () => [101, 134])}${sillares(368, 602, 38, 40, () => [368, 401])}`,
    mesa:
      `<path d="M66 640H436L444 884H58Z" fill="#0b111e"/>${sillares(642, 884, 42, 72, y => [mezcla(68, 60, (y - 642) / 242), mezcla(434, 442, (y - 642) / 242)])}` +
      `<path d="M196 884V788A56 52 0 0 1 308 788V884Z" fill="#2f3c55"/><path d="M206 884V790A46 43 0 0 1 298 790V884Z" fill="#070b14"/><path d="M210 884c2-16 14-20 24-18c4-12 22-12 28-2c12-4 26 4 30 20z" fill="#151d2e"/><path d="M222 868l12-14 13 4-3 13zM256 866l8-11 14 6 1 12z" fill="#222c42"/>` +
      `<path d="M88 604H414L446 624H56Z" fill="#2b374f"/><path d="M56 624H446V644H56Z" fill="#222d43"/><path d="M56 624H446v2.4H56z" fill="#8fa9d0" fill-opacity=".32"/>`,
  }
})()

// Carbón: cinco capas, una por hora; las de arriba se consumen primero y por los bordes.
type Trozo = { cuerpo: string; cara: string; filo: string; canto: number }
const CAPAS = (() => {
  const anchos = [222, 194, 160, 120, 74]
  return anchos.map((w, k) => {
    const n = Math.round(w / 17)
    return Array.from({ length: n }, (_, i): Trozo => {
      const u = (i + 0.5) / n - 0.5
      const [cx, cy]: P = [FUEGO[0] + u * w + ent(-6, 6), MESA - 8 - k * 20 - (0.25 - u * u) * 26 + (k ? ent(-6, 6) : ent(-4, 2))]
      const [rx, ry] = [ent(11, 20), ent(10, 17)]
      const p = Array.from({ length: 7 }, (_, j): P => {
        const a = (j / 7) * 6.283 + rnd() * 0.5 + 3.6
        return [cx + Math.cos(a) * rx * (0.8 + rnd() * 0.3), cy + Math.sin(a) * ry * (0.8 + rnd() * 0.3)]
      })
      const c: P = [cx + ent(-4, 4), cy + ent(-3, 1)]
      return { cuerpo: poli(p), cara: poli([p[0]!, p[1]!, p[2]!, c]), filo: poli([p[4]!, p[5]!, [mezcla(p[5]![0], c[0], 0.2), mezcla(p[5]![1], c[1], 0.2)], [mezcla(p[4]![0], c[0], 0.3), mezcla(p[4]![1], c[1], 0.3)]]), canto: Math.abs(u) + rnd() * 0.12 }
    }).sort((a, b) => a.canto - b.canto)
  })
})()
const viveza = (l: number) => (l >= 1 ? 0 : 0.06 + 0.94 * (1 - l) ** 0.8)
function carbon(l: number) {
  const queda = (1 - l) * 5
  const q = viveza(l)
  const [alto, ancho] = [mezcla(15, 104, Math.min(1, queda / 5)), mezcla(84, 122, Math.min(1, queda / 2))]
  const [x, b] = [FUEGO[0], MESA + 5]
  const ceniza = `<path d="M${x - 122} ${b}C${x - 104} ${b - 13} ${x - 74} ${b - 11} ${x - 50} ${b - 19}C${x - 20} ${b - 25} ${x + 24} ${b - 24} ${x + 52} ${b - 17}C${x + 80} ${b - 13} ${x + 104} ${b - 12} ${x + 122} ${b}Z" fill="#465066" fill-opacity="${o3(1 - 0.85 * q)}"/><path d="M${x - 96} ${b - 9}C${x - 70} ${b - 12} ${x - 60} ${b - 17} ${x - 44} ${b - 19}C${x - 16} ${b - 24} ${x + 18} ${b - 23} ${x + 46} ${b - 18}C${x + 20} ${b - 16} ${x - 50} ${b - 12} ${x - 96} ${b - 9}Z" fill="${tinte('#8492ad', '#9a6048', q)}" fill-opacity=".7"/>`
  const montana = q ? `<path d="M${f1(x - ancho * 0.94)} ${b - 6}C${f1(x - ancho * 0.7)} ${f1(b - alto * 0.5)} ${f1(x - ancho * 0.42)} ${f1(b - alto * 0.96)} ${x} ${f1(b - alto)}C${f1(x + ancho * 0.42)} ${f1(b - alto * 0.96)} ${f1(x + ancho * 0.7)} ${f1(b - alto * 0.5)} ${f1(x + ancho * 0.94)} ${b - 6}Z" fill="url(#ascua)" fill-opacity="${o3(0.45 + 0.55 * q)}"/>` : ''
  let html = ''
  for (let k = 4; k >= 0; k--) {
    const n = Math.min(1, Math.max(0, queda - k))
    const vivos = CAPAS[k]!.slice(0, Math.ceil(CAPAS[k]!.length * (k ? n : 0.45 + 0.55 * n)))
    if (!n && !(k === 0)) continue
    for (const m of [1, 0]) {
      const une = (c: 'cuerpo' | 'cara' | 'filo') => vivos.filter((t, i) => i % 2 === m && (c !== 'filo' || k > 0 || t.canto > 0.1)).map(t => t[c]).join('')
      html += traza(une('cuerpo'), tinte('#1b202d', '#14131b', q)) + traza(une('cara'), tinte('#4d5970', '#3b3440', q)) + (q ? traza(une('filo'), tinte('#b5301c', '#ff8a30', Math.min(1, q * 1.25)), (0.5 + 0.5 * q) * (k ? 1 : 0.7)) : '')
    }
  }
  return ceniza + montana + html
}
// Llama dibujada en tres tonos; el origen es la cima del carbón.
const LLAMAS = [
  `<path d="M-84 20C-98-12-74-28-80-60C-62-46-58-34-56-20C-48-46-60-70-44-104C-36-84-26-78-26-58C-14-84-26-112-4-152C-4-124 18-112 16-78C26-88 26-102 24-118C44-92 46-68 42-42C52-50 54-60 54-72C72-46 88-14 78 20Z" fill="url(#llamaA)"/>`,
  `<path d="M-62 22C-70-4-56-14-58-34C-46-24-44-14-42-4C-34-28-42-44-32-68C-24-50-14-44-14-26C-4-48-12-72 0-100C4-76 16-66 12-36C20-44 22-54 22-64C34-44 36-22 32-6C40-12 44-20 45-28C58-8 64 8 56 22Z" fill="url(#llamaB)"/>`,
  `<path d="M-40 24C-46 6-36-2-34-16C-26-6-22 0-18 4C-14-16-10-36-4-54C2-34 8-20 8 0C14-6 17-14 18-24C28-8 28 2 28 8C32 4 36 0 37-4C44 8 44 16 38 24Z" fill="#fff0b4"/>`,
]

// Fuelle de cuero sobre su caballete, con la tobera hacia el carbón.
const FUELLE = (() => {
  let pliegues = ''
  for (let i = 0; i < 6; i++) {
    const a = i / 6
    pliegues += `M-44 ${f1(520 + a * 44)}C0 ${f1(516 + a * 50)} 44 ${f1(530 + a * 30)} 74 ${f1(556 + a * 7)}l1 2.6C44 ${f1(535 + a * 30)} 0 ${f1(522 + a * 50)}-44 ${f1(526 + a * 44)}z`
  }
  return [
    `<path d="M-14 584h14l-6 300h-14zM34 580h13l8 304h-14z" fill="#1e273b"/><path d="M-20 730h72v11H-20z" fill="#253049"/><path d="M40 580h3l8 304h-3z" fill="#8fa9d0" fill-opacity=".25"/>`,
    `<path d="M-44 512C6 504 52 526 78 554V568C50 580 4 584-44 580Z" fill="#33291f"/><path d="M-44 512C6 504 52 526 78 554V568C50 580 4 584-44 580Z" fill="#2a3348" fill-opacity=".55"/><path d="${pliegues}" fill="#0b0f19" fill-opacity=".75"/>`,
    `<path d="M-44 494C10 488 58 516 84 550L80 560C52 530 8 506-44 510Z" fill="#35425e"/><path d="M-44 494C10 488 58 516 84 550L83 553C56 520 10 493-44 498Z" fill="#8fa9d0" fill-opacity=".45"/>`,
    `<path d="M-44 576C8 580 52 576 82 564L86 574C54 590 8 594-44 590Z" fill="#2b3650"/><path d="M74 548L92 554L138 578V590L92 578L74 574Z" fill="#4a5976"/><path d="M74 548L92 554L138 578V581L92 558L74 552Z" fill="#a3bade" fill-opacity=".6"/>`,
    `<path d="M12 500l5-92h7l-4 95z" fill="#2b3650"/><path d="M-40 402L112 413.4v8L-40 412z" fill="#313e59"/><path d="M-40 402L112 413.4v2L-40 405z" fill="#8fa9d0" fill-opacity=".5"/>`,
    `<path d="M96 400h20v26H96z" fill="#141c2d"/><circle cx="106" cy="413" r="5.5" fill="#7387aa"/>`,
  ]
})()

// Yunque sobre tronco; el plano superior se ve desde la altura del ojo.
const CARA = 632
const YUNQUE = (() => {
  const silueta = `M1212 640H1428V660C1404 662 1384 670 1374 684C1364 700 1366 722 1378 734C1392 744 1412 744 1414 752V766H1222V752C1226 744 1246 744 1258 734C1272 720 1272 700 1262 686C1250 672 1232 668 1212 666Z`
  return (
    `<path d="M1206 902C1130 906 1040 926 1000 940C1080 954 1260 948 1420 916Z" fill="url(#sombraYunque)"/>` +
    `<path d="M1218 762C1214 790 1221 812 1213 838C1209 862 1198 880 1186 894C1200 906 1228 902 1244 910C1290 918 1350 918 1386 910C1408 904 1434 906 1448 894C1434 880 1424 864 1421 840C1413 812 1421 790 1416 762Z" fill="url(#tronco)"/>` +
    `<path transform="translate(6 1)" d="M1234 776C1232 806 1240 826 1230 852C1226 872 1220 886 1212 896C1228 884 1236 868 1238 850C1246 822 1238 800 1240 777ZM1300 784C1294 806 1304 822 1300 842L1306 868C1302 886 1306 900 1304 912C1312 896 1310 880 1313 866L1306 842C1310 820 1302 806 1306 785ZM1378 779C1376 806 1386 826 1382 846C1384 868 1392 884 1400 900C1398 880 1392 864 1390 846C1394 824 1384 806 1386 777Z" fill="#8fa9d0" fill-opacity=".12"/><path d="M1234 776C1232 806 1240 826 1230 852C1226 872 1220 886 1212 896C1228 884 1236 868 1238 850C1246 822 1238 800 1240 777ZM1262 780C1266 812 1256 838 1262 866C1264 884 1258 898 1254 908C1266 896 1272 880 1269 862C1264 838 1272 812 1268 781ZM1300 784C1294 806 1304 822 1300 842L1306 868C1302 886 1306 900 1304 912C1312 896 1310 880 1313 866L1306 842C1310 820 1302 806 1306 785ZM1342 783C1346 812 1338 830 1343 856C1346 876 1342 894 1346 910C1354 894 1352 874 1350 854C1346 830 1354 810 1348 782ZM1378 779C1376 806 1386 826 1382 846C1384 868 1392 884 1400 900C1398 880 1392 864 1390 846C1394 824 1384 806 1386 777Z" fill="#090e19" fill-opacity=".62"/>` +
    `<path d="M1216 762A101 14 0 0 1 1418 762A101 14 0 0 1 1216 762Z" fill="#4b5975"/><path d="M1224 763A93 11 0 0 1 1410 763A93 11 0 0 1 1224 763ZM1230 764A87 9.4 0 0 0 1404 764A87 9.4 0 0 0 1230 764Z" fill="#2a354d" fill-rule="evenodd"/>` +
    `<path d="M1212 796q104 20 209 0l0 16q-104 20-208 0z" fill="#3b4863"/><path d="M1212 796q104 20 209 0v2.6q-104 20-209 0z" fill="#9cb3d8" fill-opacity=".5"/><path d="M1226 805a2.4 2.4 0 1 1 5 0a2.4 2.4 0 1 1-5 0zM1398 806a2.4 2.4 0 1 1 5 0a2.4 2.4 0 1 1-5 0z" fill="#9cb3d8"/>` +
    `<path d="${silueta}" fill="url(#hierro)"/><path d="M1212 666C1190 664 1166 656 1146 640C1166 640 1196 642 1212 640Z" fill="url(#hierro)"/><path d="${silueta}" fill="url(#canto)"/>` +
    `<path d="M1146 640C1160 632 1186 626 1212 626V641C1190 642 1166 641 1146 640Z" fill="url(#cuernoAlto)"/><path d="M1212 640L1222 621H1420L1428 640Z" fill="url(#cara)"/><path d="M1242 632C1232 632 1218 634 1206 640L1222 639C1234 637 1242 635 1246 632Z" fill="#111a2c" fill-opacity=".5"/><path d="M1212 640H1428v2.4H1212z" fill="#c7d9f4" fill-opacity=".75"/><path d="M1402 625l8-1 2 6-8 1z" fill="#0b111d"/><path d="M1222 752H1414V754.4H1222z" fill="#9cb3d8" fill-opacity=".4"/>`
  )
})()

const [TINA, TINA_FRENTE] = (() => {
  const [cx, y0, y1, r0, r1] = [1506, 716, 888, 80, 70]
  const duelas = Array.from({ length: 11 }, (_, i) => {
    const a = -1.45 + (i * 2.9) / 10
    const [u, v] = [Math.sin(a), Math.cos(a)]
    return `M${f1(cx + u * r0)} ${f1(y0 + v * 15)}L${f1(cx + u * r1)} ${f1(y1 + v * 12)}`
  }).join('')
  const aro = (y: number, h: number) => {
    const r = mezcla(r0, r1, (y - y0) / (y1 - y0)) + 1.5
    return `M${f1(cx - r)} ${y}q${f1(r)} 29 ${f1(2 * r)} 0v${h}q${f1(-r)} 29 ${f1(-2 * r)} 0z`
  }
  const brillo = `M${cx + 6} ${y0 + 4}q18-3 34 1q-16 3-34-1zM${cx - 12} ${y0 + 9}q20-3 44 0q-22 4-44 0z`
  const cuerpo = (borde: string) => `<path d="M${cx - r0} ${y0}L${cx - r1} ${y1}q${r1} 26 ${2 * r1} 0L${cx + r0} ${y0}${borde}Z" fill="url(#cuba)"/><path d="${duelas}" stroke="#080d18" stroke-opacity=".6" stroke-width="2"/><path d="${aro(752, 12)}${aro(842, 12)}" fill="#46546f"/><path d="${aro(752, 2.4)}${aro(842, 2.4)}" fill="#a9c1e6" fill-opacity=".5"/>`
  return [
    `<path d="M1434 890C1380 896 1320 908 1290 918C1370 926 1500 922 1580 898Z" fill="#03060d" fill-opacity=".55"/>${cuerpo('')}<ellipse cx="${cx}" cy="${y0}" rx="${r0}" ry="17" fill="#4a5976"/><ellipse cx="${cx}" cy="${y0 + 1}" rx="${r0 - 8}" ry="13" fill="#0a1120"/>` +
    `<path d="M${cx - 70} ${y0 + 5}C${cx - 40} ${y0 - 2} ${cx + 40} ${y0 - 2} ${cx + 70} ${y0 + 5}C${cx + 50} ${y0 + 17} ${cx - 50} ${y0 + 17} ${cx - 70} ${y0 + 5}Z" fill="url(#agua)"/><path d="${brillo}" fill="#dbe9ff" fill-opacity=".7"/>`,
    `<path d="M${cx - r0 + 8} ${y0 + 1}A${r0 - 8} 13 0 0 0 ${cx + r0 - 8} ${y0 + 1}Z" fill="url(#agua)"/><path d="${brillo}" fill="#dbe9ff" fill-opacity=".7"/>${cuerpo(`A${r0} 17 0 0 1 ${cx - r0} ${y0}`)}<path d="M${cx - r0} ${y0}A${r0} 17 0 0 0 ${cx + r0} ${y0}L${cx + r0 - 8} ${y0 + 1}A${r0 - 8} 13 0 0 1 ${cx - r0 + 8} ${y0 + 1}Z" fill="#4a5976"/>`,
  ].map(h => apretar(h)) as [string, string]
})()

// Farol colgado de la viga: apagado; después late en ámbar cuando Claude espera.
const FAROL: P = [1214, 300]
const FAROL_SVG = `<path d="M${FAROL[0] - 1.6} 110h3.2V252h-3.2z" fill="#0b111d"/><g transform="translate(${FAROL[0]} ${FAROL[1]})"><path d="M-9-40A9 9 0 0 1 9-40" fill="none" stroke="#33405a" stroke-width="3.4"/><path d="M-5-46h10v5h-10zM-17-25L-7-39H7L17-25Z" fill="#2b3750"/><path d="M7-39L17-25H11L3-39Z" fill="#8aa5cf" fill-opacity=".6"/><path d="M-14-25H14L17 25H-17Z" fill="#41557c"/><path d="M-10-21H-3L-6 21H-13Z" fill="#a9c6f2" fill-opacity=".45"/><path d="M-3 25V8h6v17z" fill="#c9d3e4"/><path d="M-.8 8V2h1.6v6z" fill="#10182a"/><path d="M-19-27H19v4H-19zM-20 25H20V33H-20zM-16-24h3L-15 26h-3zM13-24h3L18 26h-3z" fill="#1c2539"/><path d="M13-24h3L18 26h-1.4z" fill="#8aa5cf" fill-opacity=".7"/></g>`

// Espada: origen en la punta, el eje sube; se dibuja para cualquier contexto entre 0 y 1.
const GIRO = 21
const APOYO: P = [1240, 631]
const seno = (g: number) => Math.sin((g * Math.PI) / 180)
const coseno = (g: number) => Math.cos((g * Math.PI) / 180)
function medidas(c: number) {
  const punta = suave(0.12, 0.42, c)
  const espiga = suave(0.22, 0.46, c)
  const B = f1(mezcla(246, 322, suave(0, 0.5, c)))
  const T = f1(mezcla(0, 96, espiga))
  const w = f1(mezcla(26, 22.5, suave(0, 0.5, c)))
  const cabo = f1(mezcla(w, 0.6, punta))
  const e = f1(mezcla(w, 8, espiga))
  const pomo = suave(0.71, 0.77, c)
  const largo = f1(B + mezcla(T, 104, pomo))
  const pie: P = [f1(APOYO[0] - cabo * coseno(GIRO) * punta), f1(APOYO[1] - cabo * seno(GIRO))]
  const cima: P = [f1(pie[0] + largo * seno(GIRO)), f1(pie[1] - largo * coseno(GIRO))]
  return { punta, B, T, w, cabo, e, largo, mordaza: f1(mezcla(e + 2, 19, pomo)), pie, cima, calor: 1 - suave(0.56, 0.72, c) }
}
const argolla = ([x, y]: P, g = GIRO): P => [f1(x + 74 * seno(g)), f1(y - 74 * coseno(g))]
const contornoHoja = ({ punta, B, w, cabo }: ReturnType<typeof medidas>) => {
  const [wp, p] = [f1(mezcla(w, 14.5, punta)), f1(mezcla(3, 88, punta))]
  return `M${-w} ${-B}L${-wp} ${-p}C${f1(-wp * 0.88)} ${f1(-p * 0.6)} ${f1(mezcla(-w, -wp * 0.4, punta))} ${f1(-p * 0.24)} ${-cabo} 0H${cabo}C${f1(mezcla(w, wp * 0.4, punta))} ${f1(-p * 0.24)} ${f1(wp * 0.88)} ${f1(-p * 0.6)} ${wp} ${-p}L${w} ${-B}Z`
}

function espada(c: number, k: number, conFuego: (html: string) => string) {
  const g = medidas(c)
  const { punta, B, T, w, cabo, e, calor } = g
  const filo = suave(0.34, 0.66, c)
  const vaceo = suave(0.5, 0.64, c)
  const pulido = suave(0.6, 0.92, c)
  const [wp, p] = [f1(mezcla(w, 14.5, punta)), f1(mezcla(3, 88, punta))]
  const contorno = contornoHoja(g)
  const hombro = T ? `M${-e} ${f1(-B - T)}H${e}L${f1(e * 1.15)} ${-B - 6}Q${f1(e * 1.2)} ${-B} ${w} ${f1(-B + 1)}H${-w}Q${f1(-e * 1.2)} ${-B} ${f1(-e * 1.15)} ${-B - 6}Z` : ''
  const eje = f1(mezcla(w * 0.42, 0, filo))
  // Cara derecha en sombra: lateral de la barra que se vuelve bisel.
  const cara = `M${eje} ${-B}V${f1(-p * 0.8)}L${f1(mezcla(cabo, 0, filo))} 0H${cabo}C${f1(mezcla(w, wp * 0.4, punta))} ${f1(-p * 0.24)} ${f1(wp * 0.88)} ${f1(-p * 0.6)} ${wp} ${-p}L${w} ${-B}Z`
  const claro = tinte(tinte('#4b566c', '#6d7e9b', filo), '#c3d6ef', pulido)
  const oscuro = tinte(tinte('#2c3548', '#424f69', filo), '#5b7196', pulido)
  const vL = f1(B * 0.62 * vaceo)
  const surco = vaceo > 0.02 ? `<path d="M-5.6 ${-B}H5.6L4.4 ${f1(-B + vL)}Q0 ${f1(-B + vL + 13)}-4.4 ${f1(-B + vL)}Z" fill="${tinte('#28324a', '#3d5275', pulido)}"/><path d="M5.6 ${-B}L4.4 ${f1(-B + vL)}Q2 ${f1(-B + vL + 11)} 0 ${f1(-B + vL + 8)}Q2.6 ${f1(-B + vL)} 3 ${-B}Z" fill="#e6f0ff" fill-opacity="${o3(0.25 + 0.6 * pulido)}"/>` : ''
  const cascarilla = c < 0.62 ? `<path d="M-14 ${f1(-B * 0.86)}l7-5 5 4-6 6zM4 ${f1(-B * 0.7)}l6-3 3 7-7 2zM-17 ${f1(-B * 0.55)}l4-4 5 6-6 5zM-3 ${f1(-B * 0.93)}l8 2-3 6-7-3zM-9 ${f1(-B * 0.38)}l6-3 2 5-5 3zM8 ${f1(-B * 0.46)}l5-4 1 9-5 1z" fill="#0b0f18" fill-opacity="${o3(0.34 * (1 - suave(0.4, 0.62, c)))}"/>` : ''
  const brilla = pulido > 0 ? `<path d="M${f1(-w)} ${-B}L${-wp} ${-p}C${f1(-wp * 0.88)} ${f1(-p * 0.6)} ${f1(-wp * 0.4)} ${f1(-p * 0.24)} 0 0C${f1(-wp * 0.3)} ${f1(-p * 0.28)} ${f1(-wp * 0.76)} ${f1(-p * 0.64)} ${f1(-wp + 2.6)} ${-p}L${f1(-w + 3)} ${-B}Z" fill="#fff" fill-opacity="${o3(pulido * 0.85)}"/><path d="M${f1(-w + 3)} ${f1(-B * 0.8)}L-6 ${f1(-B * 0.88)}V${f1(-B * 0.74)}L${f1(-w + 4)} ${f1(-B * 0.66)}ZM${f1(-w + 4)} ${f1(-B * 0.62)}L-6 ${f1(-B * 0.7)}V${f1(-B * 0.67)}L${f1(-w + 4)} ${f1(-B * 0.59)}Z" fill="#fff" fill-opacity="${o3(pulido * 0.5)}"/>` : ''
  const reflejo = pulido > 0.02 ? conFuego(`<path d="M${f1(-mezcla(wp, w, (B * 0.86 - p) / (B - p)))} ${f1(-B * 0.86)}L${-wp} ${-p}C${f1(-wp * 0.88)} ${f1(-p * 0.6)} ${f1(-wp * 0.4)} ${f1(-p * 0.24)} 0 0L-3 ${f1(-B * 0.24)}Z" fill="url(#reflejo)" fill-opacity="${o3(pulido * 0.62)}"/>`) : ''
  const rojo = calor > 0.01 ? `<use href="#hj${k}" fill="url(#calorHoja${k})" fill-opacity="${o3(calor)}"/><path d="${cara}" fill="#8e1d0c" fill-opacity="${o3(0.34 * calor)}"/>` : ''
  const cruz = c >= 0.62 ? `<use href="#cruz" y="${-B}"/>` : ''
  const mango = c >= 0.68 ? `<use href="#mango" y="${-B - 8}"/>` : ''
  const bola = c >= 0.74 ? `<use href="#pomo" y="${-B - 96}"/>` : ''
  const av = suave(0.05, 0.5, c)
  const frio = (a: string, b: string) => tinte(a, b, suave(0.44, 0.62, c))
  const defs =
    lin(`acero${k}`, `${USO} x1="${-w}" y1="0" x2="${w}" y2="0"`, [[0, claro], [0.5, tinte(claro, oscuro, 0.25)], [1, claro]]) +
    (rojo && lin(`calorHoja${k}`, `${USO} x1="0" y1="0" x2="0" y2="${f1(-B - T)}"`, [[0, frio('#ffeaa8', '#d8431a')], [mezcla(0.3, 0.12, av), frio('#ffc04e', '#c23516')], [mezcla(0.6, 0.32, av), frio('#ff7a22', '#8f2716')], [mezcla(0.86, 0.54, av), frio('#cf3a18', '#5a2024'), mezcla(1, 0.75, av)], [mezcla(1, 0.8, av), '#5a1d20', mezcla(0.9, 0, suave(0.05, 0.4, c))]]))
  const html = `<g fill="url(#acero${k})"><g id="hj${k}">${hombro && `<path d="${hombro}"/>`}<path d="${contorno}"/></g></g><path d="${cara}" fill="${oscuro}"/>${surco}${reflejo}${brilla}${rojo}${cascarilla}${mango}${cruz}${bola}`
  return { ...g, defs, html: apretar(html) }
}
const DEFS_ESPADA =
  `<g id="cruz"><path d="M-62 6C-66-3-58-10-50-7C-32-3-16-9 0-9S32-3 50-7C58-10 66-3 62 6C58 13 50 10 44 6C28 2 14 9 0 12C-14 9-28 2-44 6C-50 10-58 13-62 6Z" fill="url(#guarda)"/><path d="M-60-2C-56-8-52-7-50-7C-32-3-16-9 0-9S32-3 50-7C54-8 58-6 60-2C40 1 20-4 0-5S-40 1-60-2Z" fill="#f1f6ff" fill-opacity=".75"/><path d="M0-6L7 1L0 9L-7 1Z" fill="#2f5fa8"/><path d="M0-6L7 1H-7Z" fill="#8fc0ff"/></g>` +
  `<g id="mango"><path d="M-9 0C-12-24-11-50-8-76H8C11-50 12-24 9 0Z" fill="url(#cuero)"/><path d="${[[8, 9.8], [20, 10.6], [32, 10.9], [44, 10.6], [56, 9.9], [67, 8.8]].map(([y, a]) => `M${-a!} ${-y!}L${a} ${-y! - 6}v3L${-a!} ${-y! + 3}z`).join('')}" fill="#b9c9e2" fill-opacity=".7"/></g>` +
  `<g id="pomo"><path d="M-8 14L-11 6A17 17 0 1 1 11 6L8 14Z" fill="url(#guarda)"/><circle cy="-7" r="8.4" fill="#24324e"/><circle cy="-7" r="6" fill="#2f5fa8"/><path d="M-4-9A5 5 0 0 1 2-12" fill="none" stroke="#cfe4ff" stroke-width="2" stroke-linecap="round"/></g>`

// La tenaza de carga abraza el extremo superior y cuelga de la cadena; los brazos se abren con `m`.
const brazos = (m: number) =>
  `<path d="M${-m} 16C${f1(-m - 11)} 2 ${f1(-m - 7)}-14 0-28C8-38 9-46 1-60" fill="none" stroke="#2a354c" stroke-width="7.5" stroke-linecap="round"/><path d="M${m} 16C${f1(m + 11)} 2 ${f1(m + 7)}-14 0-28C-8-38-9-46-1-60" fill="none" stroke="#46546f" stroke-width="7.5" stroke-linecap="round"/><path d="M${m + 2} 14C${f1(m + 11)} 1 ${f1(m + 7)}-15 3-28" fill="none" stroke="#a9c1e6" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/><path d="M${f1(-m - 4)} 10h7v11h-7zM${f1(m - 3)} 10h7v11h-7z" fill="#1c2539"/>`
const REMACHE = '<circle cy="-28" r="6" fill="#8297bb"/><circle cy="-67" r="8" fill="none" stroke="#5a6a89" stroke-width="4.4"/>'
const CADENA = `<path d="M0-470V0" stroke="#51607e" stroke-width="3.4"/><g fill="none" stroke="#6f82a6" stroke-width="3"><path id="es" d="${Array.from({ length: 9 }, (_, i) => `M-5 ${-5 - i * 17}v-7a5 5 0 0 1 10 0v7a5 5 0 0 1-10 0z`).join('')}"/><use href="#es" y="-153"/><use href="#es" y="-306"/></g>`
const ROLDANA = '<path d="M-22 104h44l-5 18h-34z" fill="#26314a"/><circle cy="114" r="12" fill="#46546f"/><circle cy="114" r="4" fill="#111827"/>'
const enPx = ([x, y]: P) => `transform:translate(${f1(x)}px,${f1(y)}px)`

// Guion de una sola pasada: [segundo, declaración].
const D_EV = 2.8
const guion = (clase: string, pasos: [number, string][], dur = D_EV) =>
  `.${clase}{animation:${clase} ${dur.toFixed(2)}s linear 1 both}@keyframes ${clase}{${pasos.map(([seg, d], i) => `${i === 0 && seg > 0 ? '0%,' : ''}${f1(Math.min(100, (seg / dur) * 100))}%${i === pasos.length - 1 && seg < dur ? ',100%' : ''}{${d}}`).join('')}}`

// Golpe de martillo: ángulo según la fase del ciclo; pega en GOLPE_EN.
const D_GOLPE = 1.1
const GOLPE_EN = 0.36
const REPOSO_MAZO = -9
const angulo = (f: number) =>
  f < 0.2 ? mezcla(REPOSO_MAZO, 24, suave(0, 0.2, f)) : f < GOLPE_EN ? mezcla(24, -72, ((f - 0.2) / 0.16) ** 2) : f < 0.44 ? mezcla(-72, -58, suave(GOLPE_EN, 0.44, f)) : mezcla(-58, REPOSO_MAZO, suave(0.44, 0.78, f))
const FASES_MAZO = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, GOLPE_EN, 0.4, 0.44, 0.52, 0.61, 0.7, 0.78, 1]
const D_FUELLE = 2.2
const FASES_FUELLE = Array.from({ length: 13 }, (_, i) => i / 12)
const soplo = (f: number) => (1 - Math.cos(2 * Math.PI * f)) / 2

const MAZO = `<path d="M-3-40h6l1 46h-8z" fill="#56627c"/><path d="M1-40h2l1 46h-3z" fill="#a9c1e6" fill-opacity=".5"/><path d="M-20-54h36l5 5v10l-5 5h-36z" fill="#5a6a89"/><path d="M-20-54h36l5 5h-41z" fill="#b3c8e8"/><path d="M-20-54h6v20h-6z" fill="#3b4863"/>`
const U = 3.9
const REPOSO: P = [1356, 633]
const PUESTO: P = [1336, 633]
const MANO: P = [-32, -21]
const IMPACTO: P = [1256, 616]

// Chispas: trazos cortos que nacen en el punto del golpe y se abren en abanico.
const { r: rnd2, n: ent2 } = azar(60217)
const abanico = (n: number, r0: number, r1: number, l0: number, l1: number, a0 = -172, a1 = -8) =>
  Array.from({ length: n }, () => {
    const [a, r, l] = [((a0 + (a1 - a0) * rnd2()) * Math.PI) / 180, mezcla(r0, r1, Math.sqrt(rnd2())), ent2(l0, l1)]
    return `M${f1(Math.cos(a) * r)} ${f1(Math.sin(a) * r)}l${f1(Math.cos(a) * l)} ${f1(Math.sin(a) * l)}`
  }).join('')
const trazos = (d: string, color: string, ancho: number) => apretar(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round"/>`)
const CHISPAS = trazos(abanico(9, 26, 74, 5, 12), '#ffd27a', 2.6) + trazos(abanico(7, 18, 50, 4, 9), '#fff3cf', 2.2)
const LLUVIA = [trazos(abanico(26, 70, 210, 9, 20), '#ffc65a', 3.6) + trazos(abanico(12, 40, 150, 7, 15), '#fff4d2', 3.2), trazos(abanico(28, 100, 300, 9, 22), '#ff9a34', 3.4) + trazos(abanico(8, 90, 240, 8, 14), '#ffe39a', 3), trazos(abanico(24, 60, 260, 5, 11, -200, 20), '#ff7a22', 3)]
const PAVESAS = [0, 1].map(() => trazos(Array.from({ length: 6 }, () => `M${ent2(-62, 62)} ${ent2(-46, 10)}h0`).join(''), '#ffb14a', 3.2))

// Vapor: masas que se deshacen hacia el borde, con volutas que solo se marcan por arriba.
const nube = (rx: number, ry: number, n: number) => {
  const p = Array.from({ length: n }, (_, i): P => {
    const a = ((i + (rnd2() - 0.5) * 0.7) / n) * 6.283
    const k = 0.82 + rnd2() * 0.34
    return [Math.cos(a) * rx * k, Math.sin(a) * ry * k]
  })
  return `M${p[0]!.map(f1).join(' ')}${p.map((_, i) => {
    const [a, b] = [p[i]!, p[(i + 1) % n]!]
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]) * (0.54 + rnd2() * 0.34)
    return `A${f1(r)} ${f1(r)} 0 0 1 ${f1(b[0])} ${f1(b[1])}`
  }).join('')}Z`
}
const VAPORES = [[176, 118, 9], [150, 128, 8], [196, 124, 10]].map(([a, b, n]) => `<ellipse rx="${a! * 1.25}" ry="${b! * 1.25}" fill="url(#vapor)"/><path d="${nube(a! * 0.74, b! * 0.7, n!)}${nube(a! * 0.42, b! * 0.42, n! - 2)}" fill="url(#voluta)"/>`)
// [nube, segundo en que sale, x e y finales, escala final]
const [SUBE, BAJA] = ['animation-timing-function:cubic-bezier(.2,.7,.4,1)', 'animation-timing-function:cubic-bezier(.6,0,.8,.3)']
const BOCANADAS: [number, number, number, number, number][] = [[0, 0.72, 1470, 600, 1.1], [1, 0.84, 1330, 520, 1.45], [2, 0.92, 1420, 400, 1.6], [0, 1.02, 1270, 640, 1.4], [1, 1.1, 1330, 270, 1.6], [2, 1.0, 1530, 480, 1.3]]
const TINA_BOCA: P = [1506, 712]

const DEFS_EVENTO: Record<string, string> = {
  compacta: radial('vapor', [[0, '#c4d6f1', 0.94], [0.4, '#aec4e7', 0.76], [0.72, '#98b1da', 0.28], [1, '#98b1da', 0]]) + lin('voluta', VERT, [[0, '#eff6ff', 0.62], [0.35, '#d6e4fb', 0.26], [0.75, '#d6e4fb', 0]]) + lin('templar', `${USO} x1="0" y1="0" x2="0" y2="-330"`, [[0, '#ffb04a'], [0.4, '#f2601c'], [1, '#b32a14', 0.5]]),
  rayo: radial('alerta', [[0, '#ff6a4a', 0.85], [0.2, '#ff4a38', 0.4], [0.55, '#ff3a30', 0.12], [1, '#ff3a30', 0]]),
}
const SENALES = {
  aprueba: ['#7dffa0', '0%,100%{opacity:0}10%,42%{opacity:1}56%{opacity:.35}68%,86%{opacity:1}'],
  reprueba: ['#ff5648', '0%,22%,44%,100%{opacity:0}6%,18%,28%,40%,52%,84%{opacity:1}'],
} as const

// El trineo recorre sus huellas, se hunde tras la loma y llega otro desde la derecha.
const EJE = [[TX, TY] as P, ...RUTA(0, 0).filter(([x]) => x < 1450)]
const TRAMOS = EJE.slice(1).map((b, i) => Math.hypot(b[0] - EJE[i]![0], b[1] - EJE[i]![1]))
const enRuta = (u: number): P => {
  let d = u * TRAMOS.reduce((a, b) => a + b, 0)
  let i = 0
  while (i < TRAMOS.length - 1 && d > TRAMOS[i]!) d -= TRAMOS[i++]!
  const k = Math.min(1, d / TRAMOS[i]!)
  return [mezcla(EJE[i]![0], EJE[i + 1]![0], k), mezcla(EJE[i]![1], EJE[i + 1]![1], k)]
}
const ESCALA_CIMA = 0.34
const CSS_TRINEO =
  guion('ta', [
    ...Array.from({ length: 13 }, (_, i): [number, string] => {
      const u = (i / 12) ** 1.55
      const [x, y] = enRuta(u)
      return [0.25 + (1.35 * i) / 12, `opacity:1;transform:translate(${f1(x)}px,${f1(y + 5 * u)}px) scale(${o3(mezcla(0.86, ESCALA_CIMA, u ** 0.8))})`]
    }),
    [1.61, 'opacity:0'],
  ]) +
  guion('tb2', [[1.59, `opacity:0;transform:translate(${CIMA_X}px,${f1(EJE.at(-1)![1] + 5)}px) scale(${ESCALA_CIMA})`], [1.6, 'opacity:1'], [1.95, `opacity:1;transform:translate(${CIMA_X - 34}px,${f1(EJE.at(-1)![1] + 34)}px) scale(${ESCALA_CIMA - 0.03})`]]) +
  guion('tn', [[1.8, 'transform:translate(210px,8px);animation-timing-function:cubic-bezier(.15,.7,.35,1)'], [2.75, 'transform:none']]) +
  guion('tp', [[0.25, 'opacity:0'], [0.6, 'opacity:.8'], [1.3, 'opacity:.7'], [1.6, 'opacity:0']])
const ESTELA = '<path d="M60 4C78-10 88-4 96-14C104-20 116-12 112-4C126-8 134 2 122 6C104 10 78 8 60 4Z" fill="#dce9ff" fill-opacity=".8"/>'

const DEFS =
  `<clipPath id="vano"><path d="M${PX0} ${PY0}H${PX1}V${UMBRAL + 14}H${PX0}Z"/></clipPath><clipPath id="boca"><path d="M134 366H368V620H134Z"/></clipPath>` +
  lin('noche', VERT, [[0, '#0d1a34'], [0.45, '#1a3059'], [0.85, '#33547f']]) +
  radial('haloLuna', [[0, '#cfe2ff', 0.75], [0.1, '#a9c8f6', 0.44], [0.24, '#7fa6e0', 0.22], [0.55, '#5f88c8', 0.08], [1, '#5f88c8', 0]]) +
  radial('disco', [[0, '#ffffff'], [0.7, '#eaf2ff'], [1, '#cfdef6']]) +
  lin('monte', `${USO} x1="860" y1="360" x2="1580" y2="420"`, [[0, '#2a4168'], [0.45, '#40608f'], [1, '#6484b4']]) +
  lin('umbria', `${USO} x1="0" y1="335" x2="0" y2="448"`, [[0, '#1c3054', 0.75], [0.5, '#1c3054', 0.5], [1, '#1c3054', 0]]) +
  lin('neblina', VERT, [[0, '#6b8fc4', 0], [0.75, '#7fa2d4', 0.3], [1, '#7fa2d4', 0]]) +
  lin('campo', `${USO} x1="872" y1="0" x2="1566" y2="0"`, [[0, '#2a4169'], [0.45, '#3c5a8a'], [1, '#6f92c4']]) +
  lin('campo2', `${USO} x1="872" y1="0" x2="1566" y2="40"`, [[0, '#2c446d'], [0.45, '#48699b'], [1, '#86a7d6']]) +
  lin('campo3', `${USO} x1="872" y1="600" x2="1566" y2="640"`, [[0, '#304a76'], [0.42, '#4d70a5'], [0.75, '#86a8d8'], [1, '#a3c0e8']]) +
  lin('hondonada', `${USO} x1="0" y1="618" x2="0" y2="658"`, [[0, '#1d3560', 0], [1, '#1d3560', 0.34]]) +
  lin('sombraPino', `${USO} x1="0" y1="585" x2="0" y2="664"`, [[0, '#182b4e', 0], [0.2, '#182b4e', 0.52], [0.45, '#182b4e', 0.32], [1, '#182b4e', 0]]) +
  lin('surco', `${USO} x1="1440" y1="0" x2="${CIMA_X}" y2="0"`, [[0, '#1b2f52', 0.72], [0.6, '#1b2f52', 0.5], [1, '#1b2f52', 0.3]]) +
  lin('labio', `${USO} x1="1440" y1="0" x2="${CIMA_X}" y2="0"`, [[0, '#dce9ff', 0.8], [1, '#dce9ff', 0.1]]) +
  lin('nube', `${USO} x1="1240" y1="0" x2="1580" y2="0"`, [[0, '#a9c4ec', 0], [0.5, '#a9c4ec', 0.13], [1, '#a9c4ec', 0.2]]) +
  PINOS +
  lin('poste', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#151d2e'], [0.6, '#263046'], [1, '#35425e']]) +
  lin('viga', VERT, [[0, '#2a344b'], [0.5, '#212a3e'], [1, '#121928']]) +
  lin('vigaCerca', VERT, [[0, '#0a0f1b'], [0.6, '#141c2d'], [1, '#1f2940']]) +
  lin('dintel', VERT, [[0, '#33405b'], [1, '#182134']]) +
  radial('claro', [[0, '#8fb3ea', 0.42], [0.5, '#6d93d0', 0.16], [1, '#6d93d0', 0]], `${USO} cx="0" cy="0" r="1" gradientTransform="translate(1240 690) skewX(-24) scale(470 250)"`) +
  lin('ventisca', `${USO} x1="868" y1="0" x2="1572" y2="0"`, [[0, '#2f4873'], [0.45, '#5577ab'], [1, '#a9c5ec']]) +
  lin('hierro', `${USO} x1="0" y1="640" x2="0" y2="766"`, [[0, '#4d5d7c'], [0.35, '#333f58'], [1, '#1d2639']]) +
  lin('canto', `${USO} x1="1300" y1="0" x2="1428" y2="0"`, [[0, '#a9c1e6', 0], [1, '#a9c1e6', 0.42]]) +
  lin('cuernoAlto', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#4f6080'], [1, '#7387aa']]) +
  lin('cara', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#7387aa'], [1, '#a3bade']]) +
  lin('tronco', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#141b2b'], [0.35, '#28324a'], [0.75, '#232d43'], [1, '#3d4c6b']]) +
  lin('cuba', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#151d2f'], [0.4, '#2b3750'], [0.8, '#27324a'], [1, '#3b4a69']]) +
  lin('agua', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#1c3357'], [0.6, '#46699f'], [1, '#6f94ca']]) +
  lin('guarda', VERT, [[0, '#c4d4ec'], [0.5, '#7f93b6'], [1, '#43516d']]) +
  lin('cuero', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#6b2f3a'], [0.5, '#4a1f2b'], [1, '#2a121b']]) +
  lin('reflejo', `${USO} x1="-20" y1="0" x2="2" y2="0"`, [[0, '#ff9a48', 0.95], [1, '#ff7a22', 0]]) +
  radial('ascua', [[0, '#ffd777'], [0.45, '#ff8a2a'], [1, '#b22c12']], 'cx=".5" cy=".75" r=".7"') +
  lin('llamaA', `${USO} x1="0" y1="20" x2="0" y2="-150"`, [[0, '#ff8424'], [0.5, '#f2541b', 0.95], [1, '#c42f16', 0.55]]) +
  lin('llamaB', `${USO} x1="0" y1="22" x2="0" y2="-100"`, [[0, '#ffd15c'], [1, '#ff8a26']]) +
  radial('calor', [[0, '#ff9a3c', 0.85], [0.14, '#ff7f22', 0.52], [0.34, '#f0641a', 0.27], [0.62, '#cf4a12', 0.1], [1, '#cf4a12', 0]]) +
  lin('lumbreI', 'x1="1" y1="0" x2="0" y2="0"', [[0, '#ff8a30', 0.62], [0.35, '#f0641a', 0.28], [1, '#cf4a12', 0]]) +
  lin('lumbreD', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#ff8a30', 0.62], [0.35, '#f0641a', 0.28], [1, '#cf4a12', 0]]) +
  radial('lumbreA', [[0, '#ffa04a', 0.8], [0.4, '#f0641a', 0.4], [1, '#cf4a12', 0]], `${USO} cx="0" cy="0" r="1" gradientTransform="translate(251 370) scale(168 36)"`) +
  radial('lumbreF', [[0, '#ff9a3c', 0.6], [0.5, '#f0641a', 0.3], [1, '#cf4a12', 0.06]], 'cx=".5" cy=".8" r=".85"') +
  lin('lumbreM', 'x1="0" y1="0" x2="1" y2="0"', [[0, '#f0641a', 0], [0.22, '#ff8a30', 0.55], [0.5, '#ffb060', 0.8], [0.78, '#ff8a30', 0.55], [1, '#f0641a', 0]]) +
  lin('sombraYunque', `${USO} x1="1240" y1="0" x2="1010" y2="0"`, [[0, '#03060d', 0.62], [1, '#03060d', 0]]) +
  lin('techo', VERT, [[0, '#050a15', 0.8], [0.4, '#050a15', 0.22], [0.75, '#050a15', 0.08], [1, '#050a15', 0.4]]) +
  lin('chapa', VERT, [[0, '#2c384f'], [1, '#18202f']]) +
  lin('pie', VERT, [[0, '#050912', 0], [1, '#050912', 0.72]])

const [FONDO_A, FONDO_B, FONDO_C] = [
  `${MURO}<rect x="-20" y="90" width="900" height="620" fill="url(#techo)"/>${AFUERA[0]}`,
  AFUERA[1]!,
  `</g>${PISO}${LUZ_PISO}${HOJA}${PORTON}${BARRA_MURO}${herradura(36, 226, 6)}${herradura(34, 292, -8)}${tenaza(74, 206, 120, 1)}${HOGAR.fondo}${HOGAR.frente}${HOGAR.mesa}`,
].map(h => apretar(h)) as [string, string, string]
const [TRINEO_FIJO, TRINEO_FIJO_LOCAL] = [TRINEO, TRINEO_LOCAL].map(h => apretar(h)) as [string, string]
// Aristas de la obra que miran al fuego.
const LUMBRE = `<path d="M100 372H134V602H100z" fill="url(#lumbreI)"/><path d="M368 372H402V602H368z" fill="url(#lumbreD)"/><path d="M80 334H420V368H80z" fill="url(#lumbreA)"/><path d="M134 368H368V602H134z" fill="url(#lumbreF)"/><path d="M88 604H414L446 624H56Z" fill="url(#lumbreM)"/><path d="M56 624H446V627H56z" fill="url(#lumbreM)"/>`
const [FUELLE_PIE, FUELLE_CUERO, FUELLE_TAPA, FUELLE_BASE, FUELLE_PALANCA, FUELLE_SOPORTE] = FUELLE.map(h => apretar(h)) as [string, string, string, string, string, string]
const VIGA_FIJA = apretar(VIGA_CERCA)
const FIJO_CERCA = apretar(TINA + YUNQUE)
const DEFS_FIJOS = apretar(DEFS + DEFS_ESPADA)
const TROZOS = [0, 1, 2, 3, 4].map(i => `<path transform="translate(${f1(16 + i * 29.6)} 92)" d="M2 9L0 4L6 0L15 1L23 0L26 5L23 11L12 12Z"`)
const ESQUINA = esquina('ind', 144)

// Ayudantes: llegan por la nieve desde detrás del poste; uno aviva un brasero, otro palea nieve y otro afila una espada.
const LLAMA_A = '<path d="M-14.5 3.8C-15.4 1-13-.5-13-3C-11.8-2-11.7-5-11-6.8C-9.4-4.6-10.2-2.6-9.2-1.4C-9-2-8.7-2.4-8.5-2.8C-7.3-.6-7.6 2-8.4 3.8z" fill="#ff7a22"/><path d="M-13 3.8C-13.4 1.6-11.6 .8-11.4-1.6C-10 0-9.3 2-10 3.8z" fill="#ffd15c"/>'
const TAREAS: Tarea[] = [
  {
    sitio: [1477, 684],
    ciclo: 3.2,
    cabeza: [20, -10.5],
    carga: '<use href="#yq0"/>',
    faena: `<circle class="yg yb0" cx="-11.5" cy="2" r="19" fill="url(#calor)" opacity=".35"/><g id="yq0"><path d="M-14 7L-15.2 10.5H-14.1L-12.8 7zM-9 7L-7.8 10.5H-8.9L-10.2 7z" fill="#1a2337"/><path d="M-15.3 4C-14.6 2.6-13.6 3-12.8 2.3C-12 1.5-11 2.3-10.3 2.2C-9.4 2.1-8.6 2.9-7.7 4z" fill="#ff8a2a"/><path d="M-14.2 4L-13.6 3L-12.7 4zM-11.7 4L-10.9 2.7L-10 4z" fill="#3a1a18"/><path d="M-15.7 3.7H-7.3L-8.7 7.5H-14.3z" fill="#28334b"/><path d="M-16 3.5H-7V4.5H-16z" fill="#7387aa"/></g><g class="yf yb0" opacity="0">${LLAMA_A}</g>`,
    mano: '<g class="ya yb0"><g id="yt0" transform="translate(.8 5)rotate(68)"><path d="M1-.5H-3V.5H1z" fill="#6d4a33"/><path d="M-2.6-.8C-4.2-3.8-8.6-4-9.6-1.8C-10-.8-10 .8-9.6 1.8C-8.6 4-4.2 3.8-2.6 .8z" fill="#ecc985"/><path d="M-3.2 0H-9.5M-3.8-1L-8.7-2.2M-3.8 1L-8.7 2.2" fill="none" stroke="#a87b3e" stroke-width=".6"/></g></g>',
    efecto: '<g class="yn yb0" opacity="0"><path d="M-13.5-6h0M-10-8.5h0M-8-5h0M-12-11h0" fill="none" stroke="#ffd777" stroke-width="1.1" stroke-linecap="round"/></g>',
    css: '.yc0{animation-name:yc0;transform-origin:8.5px 10px}@keyframes yc0{0%,8%,28%,48%,72%,100%{transform:none}18%,38%,58%{transform:rotate(-8deg)}}.ya{animation-name:ya;transform-origin:.8px 5px}@keyframes ya{0%,8%,28%,48%,72%,100%{transform:none}18%,38%,58%{transform:rotate(-42deg)}}.yf{animation-name:yf;transform-origin:-11.5px 3.8px}@keyframes yf{0%,14%,100%{opacity:0;transform:scale(.5,.1)}22%{opacity:1;transform:scale(.8,.5)}30%{transform:scale(.75,.4)}42%{transform:scale(.95,.85)}50%{transform:scale(.9,.7)}62%{transform:scale(1.05,1.12)}72%{transform:scale(1,1)}80%{transform:scale(1,1.08)}92%{opacity:1;transform:scale(.8,.45)}}.yg{animation-name:yg}@keyframes yg{0%,14%,100%{opacity:.35}42%{opacity:.7}62%,80%{opacity:1}}.yn{animation-name:yn}@keyframes yn{0%,40%{opacity:0;transform:translateY(7px)}58%{opacity:1}84%,100%{opacity:0;transform:translateY(-9px)}}',
  },
  {
    sitio: [1543, 684],
    ciclo: 2.8,
    mano: '<g class="yp yb1"><g id="yt1" transform="translate(.8 5)rotate(-21)"><path d="M1-.5H-6V.5H1z" fill="#5b4030"/><path d="M-5.5-2.2H-10.5L-12.2 0L-10.5 2.2H-5.5z" fill="#33425f"/><path d="M-10.5-2.2L-12.2 0L-10.5 2.2L-10 1.7L-11.2 0L-10-1.7z" fill="#a3bade"/></g><path class="yv yb1" opacity="0" transform="translate(.8 5)rotate(-21)" d="M-12 0C-12.5-2.6-10.8-4.8-8.8-4.3C-7-5-5-3-5.4 0z" fill="#f4f9ff"/></g>',
    efecto: '<path class="yw yb1" opacity="0" d="M6-9.5C5.5-11.5 7.5-13 9.3-12C11-13 12.8-11.3 12-9.5C11.5-8 7-8 6-9.5zM3.5-7.5h1.5v1.5H3.5zM13-13h1.3v1.3H13z" fill="#f4f9ff"/>',
    css: '.yc1{animation-name:yc1;transform-origin:8.5px 10px}@keyframes yc1{0%,8%,90%,100%{transform:none}22%{transform:translate(-1.6px,0) rotate(-9deg)}36%{transform:rotate(-3deg)}50%,60%{transform:rotate(11deg)}}.yp{animation-name:yp;transform-origin:.8px 5px}@keyframes yp{0%,10%,88%,100%{transform:none}22%{transform:translate(-1px,.5px) rotate(-3deg)}36%{transform:rotate(24deg);animation-timing-function:ease-in}50%{transform:rotate(112deg);animation-timing-function:ease-out}60%{transform:rotate(118deg)}}.yv{animation-name:yv}@keyframes yv{0%,17%,49%,100%{opacity:0}23%,48%{opacity:1}}.yw{animation-name:yw;animation-timing-function:linear}@keyframes yw{0%,47%{opacity:0;transform:translate(-6px,3px)}49%{opacity:1;transform:translate(-5px,2px);animation-timing-function:ease-out}60%{opacity:1;transform:translate(3px,-3px);animation-timing-function:ease-in}78%{opacity:1;transform:translate(7px,18px) scale(1,.8)}86%,100%{opacity:0;transform:translate(7px,19px) scale(1.4,.3)}}',
  },
  {
    sitio: [1506, 647],
    ciclo: 2.4,
    cabeza: [16, -10.6],
    carga: '<use href="#yq2"/>',
    faena: '<g id="yq2"><path d="M-11.5 10.4L-8.3 3.5H-6.7L-3.5 10.4H-5L-7.5 5L-10 10.4z" fill="#4a3427"/><circle cx="-7.5" cy="3.8" r="4.6" fill="#8f98a8"/><circle cx="-7.5" cy="3.8" r="3.5" fill="#aab4c4"/><circle cx="-7.5" cy="3.8" r="1" fill="#2b3750"/></g><path class="yr yb2" opacity="0" d="M-7.5 .3V2.8M-7.5 4.8V7.3M-11 3.8H-8.5M-6.5 3.8H-4" fill="none" stroke="#66718a" stroke-width=".9"/>',
    mano: '<g id="yt2" transform="translate(.8 5)rotate(36)"><path d="M2-.6H-1.6V.6H2z" fill="#6b2f3a"/><path d="M-1.5-2H-2.6V2H-1.5z" fill="#e2b04e"/><path d="M-2.6-1H-12L-13.8 0L-12 1H-2.6z" fill="#e4eeff"/><path d="M-2.6 0H-13.8L-12 1H-2.6z" fill="#93a9cf"/></g>',
    efecto: '<g class="yj yb2" opacity="0"><path d="M-8-2.2L-10-3.4M-9.5-1L-12.2-1.2M-7-3.2L-8-5.6M-10 .6L-12.6 1.6M-12.5-3.2L-14-4" fill="none" stroke="#ffd777" stroke-width=".9" stroke-linecap="round"/></g>',
    css: '.yc2{animation-name:yc2;transform-origin:8.5px 10px}@keyframes yc2{0%,10%,92%,100%{transform:none}24%,56%{transform:translateX(-1.5px) rotate(-6deg)}40%,72%{transform:translateX(.5px)}}.yr{animation-name:yr;transform-origin:-7.5px 3.8px}@keyframes yr{0%{opacity:0;transform:none}8%{opacity:1}92%{opacity:1}100%{opacity:0;transform:rotate(-720deg)}}.yj{animation-name:yj;transform-origin:-5px 0}@keyframes yj{0%,16%,40%,48%,72%,100%{opacity:0;transform:scale(.4)}26%,58%{opacity:1;transform:none}36%,68%{opacity:.6;transform:scale(1.3)}}',
  },
]
const SALIDA = 1612
for (const q of TAREAS) for (const k of ['faena', 'mano', 'efecto'] as const) if (q[k]) q[k] = apretar(q[k])

export function fragua(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const ret = `animation-delay:${retraso()}`
  const reglas: string[] = []
  const defsPieza: string[] = []
  const antesC = enCurso(s.contextoMs, ahoraMs) ? s.contextoAntes : s.contexto
  const antesL = enCurso(s.limiteMs, ahoraMs) ? s.limiteAntes : s.limite
  const [c, cA] = [unidad(s.contexto, 3), unidad(antesC, 3)]
  const [l, lA] = [unidad(s.limite, 0), unidad(antesL, 0)]

  // Valores que siguen al contexto o al límite: el atributo guarda el final y la animación pone el recorrido.
  const sigue = (desdeMs: number, a: number, b: number) => {
    const regla = muestreada(desdeMs, ahoraMs)
    return (clase: string, valor: (v: number) => string) => {
      const pasos = Array.from({ length: 11 }, (_, i) => valor(mezcla(a, b, i / 10)))
      if (a !== b && new Set(pasos).size > 1) reglas.push(regla(clase, p => valor(mezcla(a, b, p))))
      return `class="${clase}" style="${valor(b)}"`
    }
  }
  const enL = sigue(s.limiteMs, lA, l)
  const enC = sigue(s.contextoMs, cA, c)

  // Movimientos de la tarea: arrancan con ella, y al parar vuelven al reposo desde donde iban.
  const t = transcurrido(s.tareaMs, ahoraMs) / 1000
  const tarea = enTarea(s)
  const LLEGA = 0.4
  const faseDe = (ms: number, D: number, ini: number) => (((ms - s.tareaMs) / 1000 - ini) / D) % 1
  const conTarea = (clase: string, D: number, fases: number[], valor: (f: number) => string, ini: number, quieto = valor(0)) => {
    if (tarea) reglas.push(`.${clase}{animation:${clase} ${D}s linear ${(ini - t).toFixed(2)}s infinite}@keyframes ${clase}{${fases.map(f => `${f1(f * 100)}%{${valor(f)}}`).join('')}}`)
    else if (t < 0.7 && s.tareaMs > 0) {
      const f = ((s.tareaMs - s.tareaAntes) / 1000 - ini) / D
      reglas.push(pasada(s.tareaMs, ahoraMs, 700)(clase, valor(f > 0 ? f % 1 : 0)))
    }
    return `class="${clase}" style="${quieto}"`
  }
  // Un evento interrumpe el martilleo y termina justo cuando el ciclo vuelve a empezar.
  const pausa = (() => {
    if (!tarea) return 2.6
    const f = faseDe(s.eventoMs, D_GOLPE, LLEGA)
    const falta = f < 0 ? -f * D_GOLPE : (1 - f) * D_GOLPE
    return falta + D_GOLPE * Math.max(0, Math.ceil((1.9 - falta) / D_GOLPE))
  })()
  const interrumpe = ev === 'cometa' || ev === 'envio' || ev === 'rayo' || ev === 'compacta'

  const calma = (espera: boolean, quieto: boolean) => (espera ? 0.6 : quieto ? 0.5 : 1)
  const luzA = calma(s.espera, s.inactivo)
  const luz0 = calma(enCurso(s.esperaMs, ahoraMs, 1500) ? !s.espera : s.espera, enCurso(s.inactivoMs, ahoraMs, 1500) ? !s.inactivo : s.inactivo)
  if (luzA !== luz0) reglas.push(pasada(Math.max(s.esperaMs, s.inactivoMs), ahoraMs, 1500)('xq', `opacity:${luz0}`))
  const conCalma = (html: string) => (luzA === 1 && luz0 === 1 ? html : `<g class="xq" opacity="${luzA}">${html}</g>`)
  const [w0, w1] = [s.trabajoAntes, s.trabajando ? 1 : 0]
  const hayTrabajo = enCurso(s.trabajoMs, ahoraMs) && w0 !== w1
  if (hayTrabajo) reglas.push(pasada(s.trabajoMs, ahoraMs)('xt', `opacity:${o3(w0)}`))
  const alTrabajar = (html: string) => (s.trabajando || hayTrabajo ? `<g class="xt" opacity="${w1}">${html}</g>` : '')
  const bucle = (clase: string, D: number, k: number, extra: number, html: string) => `<g class="${clase}" style="${fase(D, k, extra, 2)}">${html}</g>`

  // Fuego
  const arde = viveza(l) > 0 || viveza(lA) > 0
  const cima = (v: number) => MESA - 4 - (1 - v) * 84
  const talla = (v: number) => mezcla(0.3, 1.02, Math.max(0, (viveza(v) - 0.2) / 0.8))
  const conFuego = (html: string) => `<g ${enL('rq', v => `opacity:${o3(viveza(v))}`)}>${html}</g>`
  const circulo = (r: number, o: number, y = 0) => `<circle cx="${FUEGO[0]}" cy="${y}" r="${r}" fill="url(#calor)" fill-opacity="${o}"/>`
  const sobreBrasas = (html: string) => `<g ${enL('sb', v => `transform:translateY(${f1(cima(v))}px)`)}>${html}</g>`
  const aviva = (html: string) => (ev === 'fugaz' ? `<g class="fz" style="${ret}">${html}</g>` : html)
  const resplandor = arde ? conCalma(conFuego(bucle('lu', 2.7, 1.6, 0, `${sobreBrasas(circulo(430, 0.68, 10))}${circulo(300, 0.3, 640)}${alTrabajar(sobreBrasas(circulo(560, 0.4, 10)))}`))) : ''
  const capasLlama = LLAMAS.map((h, i) => bucle(`l${i}`, [1.9, 1.3, 0.9][i]!, 1.7, i * 0.4, h)).join('')
  const llama = arde
    ? `<g clip-path="url(#boca)">${conFuego(sobreBrasas(circulo(210, 0.7, 20)))}<g ${enL('ll', v => `opacity:${o3(suave(0.15, 0.2, viveza(v)))};transform:translate(${FUEGO[0]}px,${f1(cima(v) + 30 * talla(v))}px) scale(${o3(talla(v) * 1.2)},${o3(talla(v) * 1.08)})`)}><g ${conTarea('lw', D_FUELLE, FASES_FUELLE, f => `transform:scale(${o3(1 - 0.04 * soplo(f))},${o3(1 + 0.12 * soplo(f))})`, 0.5)}>${aviva(capasLlama)}</g></g>${alTrabajar(`<g transform="translate(${FUEGO[0]} 0)">${conFuego(sobreBrasas(PAVESAS.map((h, i) => `<g class="pv" style="${fase(2.6, 1, i * 1.3)}">${h}</g>`).join('')))}</g>`)}</g>`
    : ''
  const nCarbon = lA === l ? 0 : Math.min(2, Math.ceil(Math.abs(l - lA) / 0.3))
  if (nCarbon) reglas.push(fundidoFijo('cb', nCarbon, transcurrido(s.limiteMs, ahoraMs)))
  const copias = nCarbon ? `<g class="cb" style="isolation:isolate">${Array.from({ length: nCarbon + 1 }, (_, i) => `<g class="cb${i}"${i < nCarbon ? ' opacity="0"' : ''}>${apretar(carbon(mezcla(lA, l, i / nCarbon)))}</g>`).join('')}</g>` : apretar(carbon(l))
  // Las copias del fundido repiten casi todos los trazos: van una sola vez en defs.
  const trozosC: string[] = []
  const brasas = copias.replace(/<path d="([^"]{50,})"/g, (m, d: string) => {
    if (copias.split(d).length < 3) return m
    if (!trozosC.includes(d)) trozosC.push(d)
    return `<use href="#qc${trozosC.indexOf(d)}"`
  })
  defsPieza.push(...trozosC.map((d, i) => `<path id="qc${i}" d="${d}"/>`))
  const sopla = (clase: string, valor: (a: number) => string, html: string) => {
    const dentro = `<g ${conTarea(clase, D_FUELLE, FASES_FUELLE, f => valor(soplo(f)), 0)}>${html}</g>`
    if (ev !== 'fugaz') return dentro
    reglas.push(guion(`${clase}f`, [[0, `${valor(0)};animation-timing-function:ease-in-out`], [0.5, `${valor(1)};animation-timing-function:ease-in-out`], [1, valor(0)]]))
    return `<g class="${clase}f" style="${ret}">${dentro}</g>`
  }
  const fuelle =
    FUELLE_PIE + sopla('fc', a => `transform:scaleY(${o3(1 + 0.13 * a)})`, FUELLE_CUERO) + sopla('ft', a => `transform:rotate(${f1(5.5 * a)}deg)`, FUELLE_TAPA) + FUELLE_BASE + sopla('fp', a => `transform:rotate(${f1(4.2 * a)}deg)`, FUELLE_PALANCA) + FUELLE_SOPORTE
  const suspiro =
    ev === 'fugaz'
      ? arde
        ? `<g transform="translate(${FUEGO[0]} ${f1(cima(l))})">${[0, 1, 2].map(i => `<g class="sc${i}" style="${ret}"><path d="M0 0h0" stroke="${['#ffd27a', '#ffb14a', '#fff0b4'][i]}" stroke-width="${[5, 4.4, 4][i]}" stroke-linecap="round"/></g>`).join('')}</g>`
        : `<g transform="translate(${FUEGO[0]} 590)"><g class="cz" style="${ret}"><path d="M-50 6C-46-10-30-8-26-20C-20-30-4-24 2-32C14-40 26-28 24-18C40-18 48-4 44 6Z" fill="#8492ad" fill-opacity=".5"/></g></g>`
      : ''

  // Pieza: en una subida pasa por copias intermedias que comparten el largo del momento; al vaciarse se cambia entera.
  const templa = ev === 'compacta'
  const sube = c > cA
  const nPieza = c === cA || templa ? 0 : sube ? Math.min(4, Math.ceil((c - cA) / 0.18)) : 1
  const desdeC = transcurrido(s.contextoMs, ahoraMs)
  const final = espada(c, 0, conFuego)
  defsPieza.push(final.defs)
  const plantada = (g: { pie: P }, html: string) => `<g transform="translate(${g.pie.join(' ')}) rotate(${GIRO})">${html}</g>`
  let hoja = plantada(final, final.html)
  if (nPieza) {
    reglas.push(fundidoFijo('pz', nPieza, desdeC))
    const copias = Array.from({ length: nPieza + 1 }, (_, i) => {
      const g = i === nPieza ? final : espada(mezcla(cA, c, i / nPieza), i + 1, conFuego)
      if (g !== final) defsPieza.push(g.defs)
      const estira = sube ? enC(`py${i}`, v => `transform:scaleY(${o3(medidas(v).largo / g.largo)})`) : ''
      return `<g class="pz${i}"${i < nPieza ? ' opacity="0"' : ''}>${plantada(g, `<g ${estira}>${g.html}</g>`)}</g>`
    })
    hoja = `<g class="pz" style="isolation:isolate">${copias.join('')}</g>`
  }
  const enPieza = (clase: string, valor: (v: number) => string) => (templa ? `style="${valor(c)}"` : enC(clase, valor))
  const abre = (v: number) => `transform:scaleX(${o3((medidas(v).mordaza + 9) / (final.mordaza + 9))})`
  const garra = (m: number, dentro = '') => `<g ${dentro}>${brazos(m)}</g>${REMACHE}`
  let tenazas = `<g ${enPieza('gt', v => enPx(medidas(v).cima))}><g transform="rotate(${GIRO})">${garra(final.mordaza, enPieza('gm', abre))}</g></g>`
  let cadena = `<g ${enPieza('gc', v => enPx(argolla(medidas(v).cima)))}>${CADENA}</g>`
  let roldana = `<g ${enPieza('gr', v => `transform:translateX(${argolla(medidas(v).cima)[0]}px)`)}>${ROLDANA}</g>`
  const calorEn = (v: number) => o3(medidas(v).calor)
  const conCalor = (html: string) => (final.calor > 0 || medidas(cA).calor > 0 ? conCalma(`<g ${enPieza('gq', v => `opacity:${calorEn(v)}`)}>${html}</g>`) : '')
  const punto = (r: number, o: number, y: number) => `<circle cx="1240" cy="${y}" r="${r}" fill="url(#calor)" fill-opacity="${o}"/>`
  let luzHoja = conCalor(punto(250, 0.6, 606))
  let luzPunta = conCalor(punto(110, 0.5, 620))

  let temple = ''
  let vapor = ''
  if (templa) {
    const vieja = c === cA ? final : espada(cA, 1, conFuego)
    if (vieja !== final) defsPieza.push(vieja.defs)
    const arriba = 692 - vieja.largo
    const pose = (x: number) => {
      const [alza, viaje, baja, giro] = [suave(0.08, 0.34, x), suave(0.22, 0.68, x), suave(0.68, 0.94, x), GIRO * (1 - suave(0.14, 0.58, x))]
      const cimaX: P = [f1(mezcla(vieja.cima[0], TINA_BOCA[0], viaje)), f1(mezcla(vieja.cima[1] - 26 * alza, arriba, viaje) + 158 * baja)]
      return { cimaX, giro: f1(giro), anillo: argolla(cimaX, giro) }
    }
    const instantes = [0, 0.08, 0.15, 0.22, 0.29, 0.36, 0.43, 0.5, 0.57, 0.64, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95]
    const viaja = (clase: string, valor: (q: ReturnType<typeof pose>) => string) => reglas.push(guion(clase, [...instantes.map((x): [number, string] => [x, `opacity:1;${valor(pose(x))}`]), [1.3, 'opacity:1'], [1.5, `opacity:0;${valor(pose(1))}`]]))
    viaja('vh', p => `${enPx(p.cimaX)} rotate(${p.giro}deg)`)
    viaja('vc', p => enPx(p.anillo))
    viaja('vr', p => `transform:translateX(${p.anillo[0]}px)`)
    const ALTA = 'opacity:0;transform:translateY(-70px)'
    reglas.push(guion('nv', [[1.5, `${ALTA};animation-timing-function:cubic-bezier(.3,0,.3,1)`], [1.7, 'opacity:1'], [2.3, 'opacity:1;transform:none']]), guion('nr', [[1.5, 'opacity:0'], [1.7, 'opacity:1']]))
    reglas.push(guion('rh', [[0.02, 'opacity:0'], [0.3, 'opacity:.96'], [0.84, 'opacity:.96'], [0.98, 'opacity:0']]))
    const nueva = (html: string) => `<g class="nv" style="${ret}">${html}</g>`
    const rubor = `<path class="rh" style="${ret}" d="${contornoHoja(vieja)}" fill="url(#templar)"/>`
    temple = `<g class="vh" style="${ret}"><g transform="translate(0 ${vieja.largo})">${vieja === final ? final.html : vieja.html}${rubor}</g>${garra(vieja.mordaza)}</g>${TINA_FRENTE}`
    cadena = `<g class="vc" style="${ret}">${CADENA}</g>${nueva(cadena)}`
    roldana = `<g class="vr" style="${ret}">${ROLDANA}</g><g class="nr" style="${ret}">${roldana}</g>`
    hoja = nueva(hoja)
    tenazas = nueva(tenazas)
    if (vieja.calor > 0) reglas.push(guion('vq', [[0, 'opacity:1'], [0.4, 'opacity:0']]))
    const apaga = (html: string) => (vieja.calor > 0 ? `<g class="vq" style="${ret}"><g opacity="${o3(vieja.calor)}">${html}</g></g>` : '')
    luzHoja = `${apaga(punto(250, 0.6, 606))}<g class="nr" style="${ret}">${final.calor > 0 ? luzHoja : ''}</g>`
    luzPunta = `${apaga(punto(110, 0.5, 620))}<g class="nr" style="${ret}">${final.calor > 0 ? luzPunta : ''}</g>`
    BOCANADAS.forEach(([, ini, x, y, k], i) => {
      const lugar = (u: number, m: number) => `transform:translate(${f1(mezcla(TINA_BOCA[0], x, u))}px,${f1(mezcla(TINA_BOCA[1], y, u))}px) scale(${o3(k * m)})`
      reglas.push(guion(`vp${i}`, [[ini, `opacity:0;${lugar(0, 0.12)};animation-timing-function:cubic-bezier(.15,.6,.4,1)`], [ini + 0.5, `opacity:.95;${lugar(0.86, 0.86)}`], [1.75, `opacity:.9;${lugar(1, 1)}`], [2.75, `opacity:0;${lugar(1.12, 1.22)}`]]))
    })
    vapor = BOCANADAS.map(([v], i) => `<g class="vp${i}" style="${ret}">${VAPORES[v]}</g>`).join('')
  }

  // Error: la hoja se agrieta, saltan esquirlas y el calor vuelve a soldarla.
  const quiebra = ev === 'rayo'
  let grieta = ''
  if (quiebra) {
    const h = f1(final.B * 0.4)
    const a = mezcla(f1(mezcla(final.w, 14.5, final.punta)), final.w, 0.32)
    const zig = (k: number) => `M${f1(-a)} ${-h - 4}L${f1(-a * 0.45)} ${-h + 7}L${f1(-a * 0.1)} ${-h - 9}L${f1(a * 0.4)} ${-h + 5}L${f1(a)} ${-h - 12}L${f1(a)} ${f1(-h - 12 + k * 1.3)}L${f1(a * 0.42)} ${f1(-h + 5 + k * 1.6)}L${f1(-a * 0.08)} ${f1(-h - 9 + k * 1.9)}L${f1(-a * 0.43)} ${f1(-h + 7 + k * 1.6)}L${f1(-a)} ${f1(-h - 4 + k)}Z`
    const ramas = `M${f1(-a * 0.1)} ${-h - 7}L${f1(-a * 0.36)} ${-h - 34}L${f1(a * 0.02)} ${-h - 58}L${f1(-a * 0.2)} ${-h - 86}L${f1(a * 0.16)} ${-h - 57}L${f1(-a * 0.16)} ${-h - 34}L${f1(a * 0.14)} ${-h - 5}ZM${f1(a * 0.34)} ${-h + 6}L${f1(a * 0.5)} ${-h + 30}L${f1(a * 0.12)} ${-h + 52}L${f1(a * 0.3)} ${-h + 78}L${f1(-a * 0.06)} ${-h + 51}L${f1(a * 0.28)} ${-h + 29}L${f1(a * 0.12)} ${-h + 8}Z`
    const raja = zig(4.6) + ramas
    grieta = plantada(final, `<g class="gf" style="${ret}"><use href="#rj" transform="translate(1.6 1.8)" fill="#eaf2ff" fill-opacity=".85"/><g fill="#05070d">${apretar(`<path id="rj" d="${raja}"/>`)}</g><use class="gs" style="${ret}" href="#rj" fill="#ffb04a"/></g>`)
    const [gx, gy] = [f1(final.pie[0] + h * seno(GIRO)), f1(final.pie[1] - h * coseno(GIRO))]
    grieta += `<g transform="translate(${gx} ${gy})"><circle class="al" style="${ret}" r="230" fill="url(#alerta)"/>${['M-7-3L5-7L2 6Z', 'M-5 4L-2-8L7 1Z', 'M-4-4L5-2L-1 5Z'].map((d, i) => `<path class="eq${i}" style="${ret}" d="${d}" fill="#c3d6ef"/>`).join('')}<g class="cs" style="${ret}">${CHISPAS}</g></g>`
    reglas.push(
      guion('gf', [[0.12, 'opacity:0'], [0.16, 'opacity:1'], [2.3, 'opacity:1'], [2.75, 'opacity:0']]),
      guion('gs', [[1.6, 'opacity:0'], [2.1, 'opacity:1']]),
      guion('al', [[0.12, 'opacity:0'], [0.2, 'opacity:1'], [0.55, 'opacity:.25'], [0.8, 'opacity:.85'], [1.2, 'opacity:.2'], [1.45, 'opacity:.6'], [2.2, 'opacity:0']]),
      guion('cs', [[0.12, 'opacity:0;transform:scale(.1);animation-timing-function:cubic-bezier(.1,.7,.4,1)'], [0.17, 'opacity:1'], [0.7, 'opacity:0;transform:translateY(24px) scale(1.6)']]),
      ...([[-74, -58, 60, 190], [58, -74, 96, 120], [-34, -40, -18, 128]] as const).map(([x, y, , abajo], i) => guion(`eq${i}`, [[0.12, 'opacity:0;transform:scale(.6)'], [0.16, 'opacity:1;animation-timing-function:cubic-bezier(.2,.7,.6,1)'], [0.42, `transform:translate(${x}px,${y}px) rotate(${200 + i * 90}deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)`], [0.95 + i * 0.08, `opacity:1;transform:translate(${f1(x * 1.7)}px,${abajo}px) rotate(${420 + i * 130}deg)`], [1.25 + i * 0.08, `opacity:0;transform:translate(${f1(x * 1.75)}px,${abajo}px) rotate(${420 + i * 130}deg)`]])),
      '.tb{transform-origin:1240px 631px}' + guion('tb', [[0.12, 'transform:none'], [0.17, 'transform:rotate(-.7deg)'], [0.24, 'transform:rotate(.6deg)'], [0.31, 'transform:rotate(-.45deg)'], [0.38, 'transform:rotate(.3deg)'], [0.46, 'transform:rotate(-.15deg)'], [0.55, 'transform:none']]),
    )
  }
  const tiembla = (html: string) => (quiebra ? `<g class="tb" style="${ret}">${html}</g>` : html)

  const manda = ev === 'envio'
  if (manda) reglas.push(CSS_TRINEO)
  const trineo = manda ? `<g class="tn" style="${ret}"><g transform="translate(${TX} ${TY}) scale(.86)"><use href="#tl"/></g></g><g class="ta" style="${ret}"><g id="tl">${TRINEO_FIJO_LOCAL}</g><g class="tp" style="${ret}">${ESTELA}</g></g>` : TRINEO_FIJO
  const trasLoma = manda ? `<g class="tb2" style="${ret}"><use href="#tl"/></g>` : ''

  // Clawd martilla, y su martillo gira en la mano.
  const celebra = ev === 'cometa' || manda
  const anguloEv = tarea && interrumpe ? (faseDe(s.eventoMs, D_GOLPE, LLEGA) < 0 ? REPOSO_MAZO : angulo(faseDe(s.eventoMs, D_GOLPE, LLEGA))) : REPOSO_MAZO
  const giroMazo = (g: number) => `transform:rotate(${f1(g)}deg)`
  const guionMazo: Record<string, [number, string][]> = {
    cometa: [[0, giroMazo(anguloEv)], [0.2, `${giroMazo(34)};animation-timing-function:cubic-bezier(.6,0,1,.7)`], [GOLPE_EN, giroMazo(-72)], [0.5, `${giroMazo(-52)};animation-timing-function:ease-in-out`], [0.85, giroMazo(18)], [1.5, `${giroMazo(18)};animation-timing-function:ease-in-out`], [1.85, giroMazo(REPOSO_MAZO)]],
    envio: [[0, `${giroMazo(anguloEv)};animation-timing-function:ease-in-out`], [0.3, giroMazo(24)], [0.55, giroMazo(2)], [0.8, giroMazo(24)], [1.05, giroMazo(2)], [1.3, `${giroMazo(20)};animation-timing-function:ease-in-out`], [1.8, giroMazo(REPOSO_MAZO)]],
    rayo: [[0, `${giroMazo(anguloEv)};animation-timing-function:ease-in`], [0.3, giroMazo(-96)], [0.38, giroMazo(-90)], [0.46, giroMazo(-95)], [1.35, `${giroMazo(-95)};animation-timing-function:ease-in-out`], [1.85, giroMazo(REPOSO_MAZO)]],
    compacta: [[0, `${giroMazo(anguloEv)};animation-timing-function:ease-in-out`], [0.35, giroMazo(-95)], [1.5, `${giroMazo(-95)};animation-timing-function:ease-in-out`], [1.85, giroMazo(REPOSO_MAZO)]],
  }
  let clawd = ''
  let chispas = ''
  if (s.clawd) {
    reglas.push(CLAWD_CSS)
    const camina = s.tareaMs > 0 ? paseo('kv', tarea ? REPOSO : PUESTO, tarea ? PUESTO : REPOSO, s.tareaMs, ahoraMs) : null
    if (camina?.vivo) reglas.push(camina.css)
    const acuesta = enCurso(s.inactivoMs, ahoraMs, 900)
    if (acuesta) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('ksi', `transform:translate(0px,${s.inactivo ? 0 : 1}px)`))
    const torso = `<g class="ksi" transform="translate(0 ${s.inactivo ? 1 : 0})"><use href="#kb"/><use href="#k${s.inactivo ? 'c' : 'o'}" x="${s.espera ? 0 : -1}"/></g>`
    reglas.push(s.inactivo ? CSS_SUENO : s.espera ? CSS_ESPERA : CSS_RESPIRA)
    const respira = s.inactivo || s.espera ? torso : `<g class="kr" style="transform-origin:8.5px 10px">${torso}</g>`
    const patas = camina?.vivo ? sprite({ mira: -1, anda: camina.restante }).split('<g')[0]! : s.inactivo && !acuesta ? '' : '<use href="#k1"/>'
    const cuerpo = escala(U, patas + respira + (s.espera ? `<g transform="translate(15 0)">${GLOBO}</g>` : '') + (s.inactivo ? zetas(-((ahoraMs - s.inactivoMs) / 1000)) : ''))
    const dormido = giroMazo(s.inactivo ? -95 : REPOSO_MAZO)
    if (acuesta) reglas.push(pasada(s.inactivoMs, ahoraMs, 900)('mz', giroMazo(s.inactivo ? REPOSO_MAZO : -95)))
    let mano = conTarea('mz', D_GOLPE, FASES_MAZO, f => giroMazo(angulo(f)), LLEGA, dormido)
    if (interrumpe) {
      // Un solo guion con dos ciclos al final: dos animaciones sobre el mismo transform van al hilo principal.
      const ciclos = tarea ? [0, 1].flatMap(n => FASES_MAZO.slice(n).map((f): [number, string] => [pausa + (n + f) * D_GOLPE, giroMazo(angulo(f))])) : []
      reglas.push(guion('me', [...guionMazo[ev!]!, ...ciclos], tarea ? pausa + 2 * D_GOLPE : D_EV))
      mano = `class="me" style="${ret}"`
    }
    const mazo = `<g transform="translate(${MANO.join(' ')})"><g ${mano}>${MAZO}</g></g>`
    const salta = (html: string) => (celebra ? `<g class="kh" style="${ret}">${html}</g>` : html)
    const cae = quiebra ? `<g class="kc" style="${ret}">${cuerpo}</g>` : cuerpo
    const estrellas = manda ? `<g transform="translate(0 -30)">${CHISPAS_K.map(([x, y]) => `<g class="kxs" style="--x:${x}px;--y:${y}px;animation-delay:${retraso(0.3)}"><use href="#ks" transform="scale(2)"/></g>`).join('')}</g>` : ''
    if (celebra) reglas.push(CSS_FIESTA.slice(CSS_FIESTA.indexOf('.kxs{')), guion('kh', ev === 'cometa' ? [[0.55, `transform:none;${SUBE}`], [0.76, `transform:translateY(-17px);${BAJA}`], [0.97, `transform:none;${SUBE}`], [1.18, `transform:translateY(-17px);${BAJA}`], [1.39, 'transform:none']] : [[0.25, `transform:none;${SUBE}`], [0.46, `transform:translateY(-17px);${BAJA}`], [0.67, `transform:none;${SUBE}`], [0.88, `transform:translateY(-17px);${BAJA}`], [1.09, 'transform:none']]))
    if (quiebra) reglas.push(guion('ks0', [[0.14, 'opacity:1;transform:none'], [0.34, 'transform:translateX(6px) scaleX(.7)'], [1.3, 'transform:translateX(6px) scaleX(.7)'], [1.65, 'transform:none']]), guion('kc', [[0.12, 'transform:none'], [0.22, 'transform:rotate(14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)'], [0.4, 'transform:translate(8px,-32px) rotate(90deg)'], [0.47, 'transform:translate(9px,-36px) rotate(86deg)'], [0.54, 'transform:translate(9px,-32px) rotate(90deg)'], [1.3, 'transform:translate(9px,-32px) rotate(90deg);animation-timing-function:ease-out'], [1.52, 'transform:translate(4px,-14px) rotate(20deg)'], [1.7, 'transform:none']]))
    clawd = figura(tarea ? PUESTO : REPOSO, `${escala(U, quiebra ? `<g class="ks0" style="${ret};transform-origin:8.5px 10px">${sombra()}</g>` : sombra())}${salta(cae + mazo)}${estrellas}`, camina?.vivo ? 'kv' : '')
    if (tarea) {
      const en = (seg: number) => f1((GOLPE_EN + seg / D_GOLPE) * 100)
      const demora = `${(LLEGA - t).toFixed(2)}s`
      reglas.push(
        `.ch{opacity:0;animation:ch ${D_GOLPE}s linear ${demora} infinite}@keyframes ch{0%,${en(-0.01)}%{opacity:0;transform:scale(.12)}${en(0)}%{opacity:1;transform:scale(.25);animation-timing-function:cubic-bezier(.1,.7,.4,1)}${en(0.2)}%{opacity:1;transform:translateY(4px) scale(1)}${en(0.42)}%,100%{opacity:0;transform:translateY(30px) scale(1.2)}}` +
          `.cl{opacity:0;animation:cl ${D_GOLPE}s linear ${demora} infinite}@keyframes cl{0%,${en(-0.02)}%{opacity:0}${en(0)}%{opacity:1}${en(0.35)}%,100%{opacity:0}}`,
      )
      if (interrumpe) reglas.push(guion('cw', [[0, 'opacity:0'], [pausa - 0.01, 'opacity:0'], [pausa, 'opacity:1']], pausa))
      chispas = `<g transform="translate(${IMPACTO.join(' ')})"${interrumpe ? ` class="cw" style="${ret}"` : ''}><circle class="cl" r="150" fill="url(#calor)"/><g class="ch">${CHISPAS}</g></g>`
      if (interrumpe) chispas = `<g class="cw" style="${ret}">${chispas.replace(/ class="cw" style="[^"]*"/, '')}</g>`
    }
  }
  if (ev === 'cometa') {
    reglas.push(
      guion('cf', [[GOLPE_EN - 0.02, 'opacity:0'], [GOLPE_EN + 0.04, 'opacity:1'], [0.8, 'opacity:.55'], [1.9, 'opacity:0']]),
      ...[0.62, 0.95, 1.35].flatMap((d, i) => [
        guion(`cg${i}`, [[GOLPE_EN, 'transform:none;animation-timing-function:cubic-bezier(.5,0,1,.8)'], [GOLPE_EN + d * 1.5, `transform:translateY(${[120, 170, 210][i]}px)`]]),
        guion(`ci${i}`, [[GOLPE_EN - 0.01, 'opacity:0;transform:scale(.05)'], [GOLPE_EN, 'opacity:1;transform:scale(.08);animation-timing-function:cubic-bezier(.08,.75,.35,1)'], [GOLPE_EN + d, `opacity:1;transform:scale(${[0.95, 1.05, 1][i]})`], [GOLPE_EN + d * 1.5, `opacity:0;transform:scale(${[1.05, 1.16, 1.1][i]})`]]),
      ]),
    )
    chispas += `<g transform="translate(${IMPACTO.join(' ')})"><circle class="cf" style="${ret}" r="520" fill="url(#calor)"/>${LLUVIA.map((h, i) => `<g class="cg${i}" style="${ret}"><g class="ci${i}" style="${ret}">${h}</g></g>`).join('')}</g>`
  }
  if (ev === 'fugaz')
    reglas.push(
      guion('fz', [[0.3, 'transform:none;animation-timing-function:ease-in-out'], [0.75, 'transform:scale(.94,1.2);animation-timing-function:ease-in-out'], [1.15, 'transform:scale(1.03,.95);animation-timing-function:ease-in-out'], [1.6, 'transform:none']]),
      arde
        ? ([[-26, -168, 0.5], [18, -196, 0.62], [40, -150, 0.8]] as const).map(([x, y, ini], i) => guion(`sc${i}`, [[ini, 'opacity:0;transform:translateY(-20px);animation-timing-function:cubic-bezier(.2,.6,.5,1)'], [ini + 0.12, 'opacity:1'], [ini + 0.8, `opacity:.9;transform:translate(${x}px,${f1(y * 0.72)}px)`], [ini + 1.5, `opacity:0;transform:translate(${f1(x * 0.4)}px,${y}px)`]])).join('')
        : guion('cz', [[0.4, 'opacity:0;transform:scale(.4)'], [0.8, 'opacity:.8'], [2.2, 'opacity:0;transform:translateY(-70px) scale(1.5)']]),
    )

  const senal = ev === 'aprueba' || ev === 'reprueba' ? SENALES[ev] : null
  if (senal) reglas.push(`.se{opacity:0;animation:se 2.6s ease-out 1 both}@keyframes se{${senal[1]}}`)
  const luzSenal = senal ? `<g transform="translate(${SENAL.join(' ')})"><g class="se" style="${ret}"><circle r="150" fill="url(#senal)"/><path d="M-60 138C-20 128 40 128 86 136C60 148-20 150-60 138Z" fill="${senal[0]}" fill-opacity=".22"/><circle r="6.4" fill="${senal[0]}"/><circle cx="-1.6" cy="-1.6" r="2.6" fill="#fff" fill-opacity=".9"/></g></g>` : ''
  const llamada = luzEspera(s, ahoraMs, reglas, `translate(${FAROL.join(' ')})`, 330, `<circle r="120" fill="url(#leg)" fill-opacity=".8"/><path d="M-13-23H13L16 25H-16Z" fill="${AMBAR}" fill-opacity=".92"/><path d="M0 8C-7 2-4-7 0-16C4-7 7 2 0 8Z" fill="#fff3d0"/><path d="M-3 25V8h6v17z" fill="#fff0cc"/>`)
  const farol = `<g class="fv" style="transform-origin:${FAROL[0]}px 110px;${fase(7, 1, 2, 2)}">${FAROL_SVG}${llamada}</g>`

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  const textoC = pasada(s.contextoMs, ahoraMs, TEXTO_MS, 'linear')
  const textoL = pasada(s.limiteMs, ahoraMs, TEXTO_MS, 'linear')
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const cifra = (y: number, i: 0 | 1, etiqueta: string, v: number | null, previo: number | null, funde: boolean) =>
    `<text x="16" y="${y}" class="et">${etiqueta}</text><text x="160" y="${y + 1}" class="va${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text x="160" y="${y + 1}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const avance = (v: number) => `transform:translateX(${f1(14 + 130 * v - 144)}px)`
  const trozo = (i: number) => (v: number) => {
    const g = v * 5 - (4 - i)
    return `opacity:${g > 0.98 ? 0 : o3(Math.min(1, 1 - Math.max(0, g)) * 0.85 + 0.15)}`
  }
  const HOJA_IND = 'M16 54h10v-4h4v4h122l8 3-8 3H30v4h-4v-4H16z'
  const indicador =
    `<g class="ind"><rect x="4" y="6" width="176" height="116" rx="6" fill="#02050b" fill-opacity=".5"/><rect width="176" height="116" rx="6" fill="#51617f"/><rect x="2" y="2" width="172" height="112" rx="4.5" fill="url(#chapa)"/><path d="M7 9a2 2 0 1 1 4 0a2 2 0 1 1-4 0zM165 9a2 2 0 1 1 4 0a2 2 0 1 1-4 0zM7 107a2 2 0 1 1 4 0a2 2 0 1 1-4 0zM165 107a2 2 0 1 1 4 0a2 2 0 1 1-4 0z" fill="#8ea6cb"/>` +
    `${cifra(32, 0, etq.contexto, s.contexto, s.contextoTxt, fundeC)}<path d="${HOJA_IND}" fill="#0a101c"/><g clip-path="url(#hojaInd)"><g ${enC('ba', avance)}><path d="M16 48h144v18H16z" fill="#ff8f3a"/><path ${enC('bf', v => `opacity:${o3(suave(0.4, 0.75, v))}`)} d="M16 48h144v18H16z" fill="#c9daf3"/></g></g>` +
    `${cifra(83, 1, etq.limite, s.limite, s.limiteTxt, fundeL)}${TROZOS.map((p, i) => `${p} fill="#0a101c"/>${p} fill="#ff8f3a" ${enL(`tz${i}`, trozo(i))}/>`).join('')}</g>`

  const ayuda = s.clawd ? cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, 2.3, ev === 'cometa' || ev === 'envio' ? retraso() : '') : ''
  const defs =
    DEFS_FIJOS + defsPieza.join('') + `<clipPath id="hojaInd"><path d="${HOJA_IND}"/></clipPath>` +
    (s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (celebra ? DEFS_FIESTA : '') : '') +
    (DEFS_EVENTO[ev ?? ''] ?? '') +
    (senal ? radial('senal', [[0, senal[0], 0.75], [0.1, senal[0], 0.42], [0.36, senal[0], 0.13], [1, senal[0], 0]]) : '')

  const cuerpo = `${FONDO_A}${trasLoma}${FONDO_B}${trineo}${luzSenal}${ayuda}${FONDO_C}<g ${enL('rq', v => `opacity:${o3(viveza(v))}`)}>${LUMBRE}</g>${fuelle}${resplandor}${llama}${brasas}${suspiro}
${cadena}${VIGA_FIJA}${roldana}${FIJO_CERCA}${luzHoja}${tiembla(hoja + grieta + tenazas)}${clawd}${temple}${luzPunta}${chispas}${vapor}${farol}
<rect x="-20" y="760" width="1640" height="260" fill="url(#pie)"/>${indicador}`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs><style>
.lu{animation:lu ease-in-out infinite alternate}@keyframes lu{0%{opacity:.86}35%{opacity:.98}60%{opacity:.9}100%{opacity:1}}
.l0,.l1,.l2{transform-origin:0 20px}.l0{animation:l0 ease-in-out infinite alternate}@keyframes l0{0%{transform:none}30%{transform:scale(.96,1.05) skewX(2deg)}62%{transform:scale(1.03,.95) skewX(-2deg)}100%{transform:scale(.98,1.03) skewX(1deg)}}
.l1{animation:l1 ease-in-out infinite alternate}@keyframes l1{0%{transform:none}40%{transform:scale(1.05,.9) skewX(-3deg)}100%{transform:scale(.94,1.1) skewX(3deg)}}
.l2{animation:l2 ease-in-out infinite alternate}@keyframes l2{0%{transform:none}50%{transform:scale(.9,1.2)}100%{transform:scale(1.08,.86)}}
.lw,.fz{transform-origin:0 20px}.fc,.fcf{transform-origin:0 582px}.ft,.ftf{transform-origin:84px 554px}.fp,.fpf{transform-origin:106px 413px}
.pv{opacity:0;animation:pv linear infinite}@keyframes pv{0%{opacity:0;transform:none}15%{opacity:1}60%{opacity:.8;transform:translate(12px,-96px)}100%{opacity:0;transform:translate(-8px,-178px)}}
.fv{animation:fv ease-in-out infinite alternate}@keyframes fv{from{transform:rotate(-.9deg)}to{transform:rotate(.9deg)}}
.tw{animation:tw ease-in-out infinite alternate;${fase(4.2, 1, 0, 2)}}.tx{${fase(4.2, 1, 2.1, 2)}}@keyframes tw{from{opacity:.35}to{opacity:1}}
.et{font:600 11px 'Trebuchet MS','Segoe UI',sans-serif;letter-spacing:1.3px;fill:#b3c3dc}.va{font:700 20px 'Trebuchet MS','Segoe UI',sans-serif;fill:#f3f7ff;text-anchor:end}
${sinRepetir([...new Set(reglas)].join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>${cuerpo}</svg>`
}
