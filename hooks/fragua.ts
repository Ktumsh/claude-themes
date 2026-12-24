import { AMBAR, apretar, azar, defsLuna, discoLunar, enCurso, enTarea, esquina, etiquetas, eventoVigente, fundidoFijo, luzEspera, mezcla, muestreada, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, transcurrido, unidad, type Estado } from './comun.ts'
import { CHISPAS_K, CLAWD_CSS, CLAWD_DEFS, CSS_ESPERA, CSS_FIESTA, CSS_RESPIRA, CSS_SUENO, cuadrilla, DEFS_FIESTA, DEFS_SUENO, escala, figura, GLOBO, type P, paseo, sombra, sprite, type Tarea, zetas } from './clawd.ts'
import { BOSQUE, CAJON, CARBON, HOGAR as PIEDRAS_H, LLAMAS, MADERAS, MURO as PIEDRAS_M, NIEVE, PICEAS, SIERRA, TINA as CUBO, TRONCO, VAPOR, VELOS, YUNQUE as HIERRO } from './fragua-relieve.ts'

const { r: rnd, n: ent } = azar(11930417)
const f1 = (v: number) => +v.toFixed(1)
const o3 = (v: number) => +v.toFixed(3)
type Parada = [number, string, number?]
const paradas = (ps: Parada[]) => ps.map(([o, c, a]) => `<stop offset="${o3(o)}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${o3(a)}"`}/>`).join('')
const lin = (id: string, attrs: string, ps: Parada[]) => `<linearGradient id="${id}"${attrs && ` ${attrs}`}>${paradas(ps)}</linearGradient>`
const radial = (id: string, ps: Parada[], attrs = '') => `<radialGradient id="${id}" ${attrs}>${paradas(ps)}</radialGradient>`
const VERT = 'x2="0" y2="1"'
const USO = 'gradientUnits="userSpaceOnUse"'
// Quita los fotogramas iguales a sus dos vecinos: no cambian la animación.
const sinRepetir = (css: string) => css.replace(/(\{[^{}]+\})(?:[\d.]+%\1)+(?=[\d.]+%\1)/g, '$1')
// Menos texto con el mismo dibujo: el alfa va dentro del color y las puntas redondas se heredan de la raíz.
const aligera = (html: string) =>
  html
    .replace(/(fill|stroke|stop-color)="(#[0-9a-f]{6})" (?:fill|stroke|stop)-opacity="([\d.]+)"/g, (_, k: string, c: string, a: string) => `${k}="${c}${Math.round(+a * 255).toString(16).padStart(2, '0')}"`)
    .replace(/ stroke-linecap="round"| offset="0"/g, '')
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

// Un sólido modelado: silueta oscura y encima cada escalón de luz.
const solido = (o: Record<string, string>, colores: string[]) => `${traza(o.masa!, colores[0]!)}${colores.slice(1).map((c, i) => traza(o[`t${i}`]!, c)).join('')}`
const sillares = (o: Record<string, string>) => `${['#1c2639', '#242f45', '#182134', '#2b374e'].map((c, i) => traza(o[`t${i}`]!, c)).join('')}${traza(o.sombra!, '#05080f', 0.42)}${traza(o.luz!, '#8fa9d0', 0.2)}`

// Paisaje tras el portón.
const [PX0, PX1, PY0, UMBRAL] = [872, 1566, 168, 694]
const LUNA: P = [1494, 262]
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

// Píceas cargadas de nieve, con la base enterrada en su montículo.
const PINOS = (['A', 'B'] as const).map((k, i) => `<g id="p${i + 1}"><g fill="#091326"><path id="mp${i + 1}" d="${PICEAS[`masa${k}`]}"/></g>${traza(PICEAS[`verde${k}`], '#172948')}${traza(PICEAS[`nieve${k}`], 'currentColor')}${traza(PICEAS[`luz${k}`], '#dbe8ff')}</g>`).join('')
const CERCA_X: [string, number, number, number][] = [['p2', 896, 0.92, 1.1], ['p1', 937, 1, 1.04], ['p2', 1008, -0.86, 0.9], ['p2', 1513, -0.72, 0.78], ['p1', 1556, -0.92, 0.96]]
const CERCA =
  CERCA_X.map(([id, x, a, b]) => `<use href="#${id}" color="${x < 1200 ? '#6885b6' : '#8fb0de'}" transform="translate(${x} ${f1(L3(x) + 4)}) scale(${a} ${b})"/>`).join('') +
  `<path d="${CERCA_X.map(([id, x, a]) => monticulo(x + 3, L3(x) + 9, Math.abs(a) * (id === 'p1' ? 92 : 62), id === 'p1' ? 12 : 9)).join('')}" fill="url(#campo3)"/>`
// Sombra de luna: la misma silueta tendida hacia el observador.
const SOMBRAS = `<g fill="#182b4e" fill-opacity=".25">${CERCA_X.map(([id, x, a, b]) => `<use href="#m${id}" transform="matrix(${f1(a * 0.9)} .04 ${f1(0.7 * b)} ${o3(-0.4 * b)} ${x} ${f1(L3(x) + 4)})"/>`).join('')}</g>`
const ESTRELLAS = Array.from({ length: 34 }, () => `M${ent(PX0 + 10, PX1 - 130)} ${ent(182, 340)}h0`)

// Trineo cargado con las hojas ya terminadas, envueltas en lona y atadas.
const [TX, TY] = [1480, 611]
const TRINEO_LOCAL =
  `<path d="M-92 6C-60-2 40-4 84 0C70 10-30 15-92 6Z" fill="#1c3155" fill-opacity=".55"/>` +
  `<path d="M-50-8H56M-44-24l3 17M-4-24l2 17M38-24l-1 17" fill="none" stroke="#1a2338" stroke-width="4.4" stroke-linecap="round"/><path d="M58-6C24-6-20-6-50-6C-74-6-88-16-88-30C-88-40-79-44-73-39C-68-34-72-27-78-29" fill="none" stroke="#1f2a42" stroke-width="4.4" stroke-linecap="round"/>` +
  `<path d="M-46-24l3 24M-4-24l2 24M40-24l-2 24" stroke="#33415f" stroke-width="5" stroke-linecap="round"/>` +
  `<path d="M70 0C30 1-20 1-52 0C-78 0-93-12-93-28C-93-41-82-45-75-39C-69-33-74-25-81-28" fill="none" stroke="#51658c" stroke-width="5" stroke-linecap="round"/><path d="M68-2C30-1-20-1-52-2C-74-2-88-12-90-26" fill="none" stroke="#a9c1e6" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>` +
  `<path d="M50-41L72-45.5M50-32L74-33" stroke="#5b3a3d" stroke-width="4.2"/><path d="M56-42l1 0M62-43.5l1 0M58-32.3h1M65-32.6h1" stroke="#a98878" stroke-width="4"/><path d="M51-49.5l3.6 15M53.5-40l.8 15.5" stroke="#9db3d6" stroke-width="3" stroke-linecap="round"/><path d="M72-48.5l6 .4 1.5 3.6-4 3.4-3.5-1zM74-36.4l5.6.6 1.6 3-2.6 3.4-4.6-.4z" fill="#8ea6cb"/>` +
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
  return [[1600, TY + 5 + dy], [1444, TY + dy], [1356, TY + 6 + dy], [1310, TY + 7 + dy * 0.9], [1206, TY - 6 + dy * 0.55], [CIMA_X + dx, fin]]
}
const SURCOS = [RUTA(0, 0), RUTA(-7, 9)].map(e => huella(e, k => mezcla(4.6, 0.5, k ** 0.8))).join('')
const LABIOS = [RUTA(-0.4, 0), RUTA(-7.4, 9)].map(e => huella(e, k => mezcla(-1.7, -0.2, k))).join('')

// Farol de señales del camino: después se enciende en verde o rojo.
const SENAL: P = [1374, 470]
const PIE_POSTE = L3(1392) + 20
const POSTE =
  `<path d="M1388 ${f1(PIE_POSTE)}C1360 ${f1(PIE_POSTE + 8)} 1320 ${f1(PIE_POSTE + 20)} 1276 ${f1(PIE_POSTE + 34)}C1326 ${f1(PIE_POSTE + 24)} 1370 ${f1(PIE_POSTE + 12)} 1397 ${f1(PIE_POSTE + 2)}Z" fill="url(#sombraPino)"/><path d="M1388 443h10l1.5 ${f1(PIE_POSTE - 440)}h-13z" fill="#1c2740"/><path d="M1394 443h4l1.5 ${f1(PIE_POSTE - 440)}h-5.5z" fill="#5d769f"/><path d="M1362 448h30v5h-30zM1391 464C1380 464 1377 458 1376 453h4C1381 458 1385 460 1391 460z" fill="#1c2740"/>` +
  `<path d="M1361 449C1362 444 1367 445 1371 443.5C1377 442 1383 444 1388 443.5V449ZM1386 444C1385 438 1389 435 1393.5 435.4C1398 435.6 1401 439 1400 444C1396 446 1390 446 1386 444Z" fill="#c3d6f2"/><path d="${monticulo(1393, PIE_POSTE + 1, 22, 7)}" fill="url(#campo3)"/>` +
  `<g transform="translate(${SENAL.join(' ')})"><path d="M-1.5-18h3v7h-3zM-8-12L-5-15H5L8-12V-9L10-7V9L6 13H-6L-10 9V-7L-8-9Z" fill="#151e33"/><path d="M5-15L8-12V-9L10-7V9L6 13H3V-15Z" fill="#46597d"/><path d="M-9-7C-8-12 8-12 9-7L6-6C4-9-4-9-6-6Z" fill="#0a101c"/><circle r="6.6" fill="#5a6e94"/><circle r="5.4" fill="#18233a"/><path d="M-3.4-1.4A3.8 3.8 0 0 1 .4-4" fill="none" stroke="#e4f0ff" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round"/></g>`

const VALLE = `${fluida(tramo(L4))}V612H${PX0 - 10}Z`
const AFUERA = [
  `<g clip-path="url(#vano)"><rect x="${PX0}" y="${PY0}" width="${PX1 - PX0}" height="380" fill="url(#noche)"/>${[0, 1].map(k => `<path class="tw${k ? ' tx' : ''}" d="${ESTRELLAS.filter((_, i) => i % 2 === k).join('')}" stroke="#d5e4ff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>`).join('')}` +
  `<circle cx="${LUNA[0]}" cy="${LUNA[1]}" r="330" fill="url(#haloLuna)"/><g transform="translate(${LUNA.join(' ')})">${discoLunar(33, '#58709a')}</g>${traza(VELOS.a, '#a9c4ec', 0.1)}${traza(VELOS.b, '#cfe0fb', 0.12)}` +
  `<g><use href="#sm" fill="url(#monte)"/><g clip-path="url(#sierra)">${traza(SIERRA.sombra, '#2b4570')}${traza(SIERRA.luz, '#a5c1ea')}${traza(SIERRA.roca, '#1d3359', 0.62)}</g></g>` +
  `<rect x="${PX0}" y="400" width="${PX1 - PX0}" height="116" fill="url(#neblina)"/>${traza(BOSQUE.lejos, '#2f4c7b')}<path d="${loma(L1)}" fill="url(#campo)"/>${traza(BOSQUE.cerca, '#1f355e')}<rect x="${PX0}" y="458" width="${PX1 - PX0}" height="100" fill="url(#neblina)"/><path d="${loma(L2)}" fill="url(#campo2)"/><use href="#nv"/>`,
  `<path id="l3" d="${loma(L3)}" fill="url(#campo3)"/><use href="#nv" clip-path="url(#cerca3)"/><path d="${VALLE}" fill="url(#hondonada)"/>${SOMBRAS}${CERCA}<path d="${SURCOS}" fill="url(#surco)"/><path d="${LABIOS}" fill="url(#labio)"/>${POSTE}`,
]

// Obra: muro, portón y vigas.
const MURO = `<rect x="-20" y="-20" width="1640" height="730" fill="#0d1421"/>${sillares(PIEDRAS_M)}`
const grieta = (x: number, y: number, h: number, w = 1.6) => `M${x} ${y}l${w} ${f1(h * 0.3)} ${f1(-w * 0.6)} ${f1(h * 0.34)} ${f1(w * 0.8)} ${f1(h * 0.36)} ${f1(-w * 1.5)} ${f1(-h * 0.35)} ${f1(w * 0.5)} ${f1(-h * 0.33)}z`
const PORTON =
  `<path d="${caja(838, 166, 36, 520)}" fill="url(#poste)"/><path d="${caja(1564, 166, 60, 520)}" fill="url(#poste)"/><path d="${grieta(849, 262, 150)}${grieta(858, 470, 120)}${grieta(846, 560, 96)}${grieta(1578, 300, 170)}${grieta(1590, 210, 120)}" fill="#0a101c" fill-opacity=".7"/>` +
  `<path d="M874 246V686l-4-3V250zM1564 252V686h3V248z" fill="#9db8e2" fill-opacity=".5"/><path d="M826 684l5-5h48l7 5v22H826zM1552 686l6-6h66v28h-72z" fill="#222c42"/><path d="M826 684l5-5h48l7 5zM1552 686l6-6h66v6z" fill="#5a6e94"/>` +
  `<path d="M810 118H1620V170H810Z" fill="url(#viga)"/><use href="#vg" transform="translate(810 118) scale(.55 .55)"/><path d="M874 170H944C914 184 890 210 874 252ZM1564 170H1494C1524 184 1548 210 1564 252Z" fill="#1a2335"/><path d="M944 170C914 184 890 210 874 252C884 212 906 184 944 170Z" fill="#9db8e2" fill-opacity=".55"/><path d="M874 167H1564v3H874z" fill="url(#filoViga)"/>`
// Hojas del portón, corridas una tras otra contra el muro; el riel sigue sobre el vano.
const HOJA = (() => {
  const t = ['', '', '']
  const juntas: number[] = []
  let y = 0
  for (let x = 572; x < 834; x += 33.4) {
    t[y++ % 3] += caja(x, 162 + (y % 3), 32, 530 - ((y * 5) % 4))
    juntas.push(x)
  }
  const clavos = juntas.map(x => [187, 433, 665].map(v => `M${Math.round(x + 16)} ${v}h0`).join('')).join('')
  return (
    `<path d="M536 158h312v544H536z" fill="#04070f" fill-opacity=".5"/><path d="M552 170h30v520h-30z" fill="#171f30"/><path d="M566 170h2v520h-2z" fill="#0a101c"/>${t.map((d, i) => traza(d, ['#232c40', '#2a3449', '#1f2839'][i]!)).join('')}<use href="#tb" transform="translate(838 162) rotate(90) scale(2.8 1.51)" opacity=".5"/>` +
    `<path d="M592 646L794 208h26L618 646Z" fill="#070b14" fill-opacity=".5"/><path d="M588 644L790 206h26L614 644Z" fill="#2f3a51"/><path d="M588 644L790 206h3L591 644Z" fill="#8fa9d0" fill-opacity=".3"/><path d="M572 174h266v28H572zM572 420h266v26H572zM572 652h266v28H572z" fill="#303c54"/><path d="M572 202h266v4H572zM572 446h266v4H572zM572 680h266v4H572z" fill="#05080f" fill-opacity=".5"/><path d="M572 174h266v2H572zM572 420h266v2H572zM572 652h266v2H572z" fill="#8fa9d0" fill-opacity=".28"/>` +
    `<path d="${clavos}" stroke="#7b8eb1" stroke-width="3" stroke-linecap="round"/><path d="M592 500c-9 0-9 44 0 44M590 494h7v9h-7zM590 541h7v9h-7z" fill="none" stroke="#66789b" stroke-width="4" stroke-linecap="round"/>`
  )
})()
const RIEL = `<path d="M540 134H1620v9H540z" fill="#37445f"/><path d="M540 134H1620v2H540z" fill="#8fa9d0" fill-opacity=".45"/><path d="M548 128h8v20h-8zM700 128h8v20h-8zM880 128h8v20h-8zM1120 128h8v20h-8zM1380 128h8v20h-8z" fill="#1c2539"/>${[562, 622, 778].map(x => `<path d="M${x - 6} 136h12v52h-12z" fill="#46546f"/><path d="M${x - 6} 136h3v52h-3z" fill="#8fa9d0" fill-opacity=".4"/><circle cx="${x}" cy="133" r="9.5" fill="#55668a"/><circle cx="${x}" cy="133" r="3" fill="#1c2539"/><path d="M${x} 158h0M${x} 178h0" stroke="#9db3d6" stroke-width="3.4" stroke-linecap="round"/>`).join('')}`
// Herramientas colgadas: las tenazas descansan el perno en la barra y dejan caer los mangos.
const tenaza = (x: number, y: number, h: number, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a})" fill="none" stroke-linecap="round"><path d="M-3 2C-11-5-10-18-2-25M-2 2C5 ${f1(h * 0.3)}-9 ${f1(h * 0.5)}-6 ${h}" stroke="#3d4a65" stroke-width="4.6"/><path d="M3 2C11-5 10-18 2-25M2 2C-5 ${f1(h * 0.3)} 9 ${f1(h * 0.5)} 6 ${h - 5}" stroke="#55668a" stroke-width="4.6"/><path d="M5-1C10-7 9-16 3-22M3 ${f1(h * 0.42)}C6 ${f1(h * 0.6)} 7 ${f1(h * 0.8)} 7 ${h - 6}" stroke="#a9c1e6" stroke-opacity=".5" stroke-width="1.4"/><circle cy="3" r="4.4" fill="#7387aa"/></g>`
const martillo = (x: number, y: number, h: number) => `<path d="M${x - 3} ${y}h6l1.6 ${h}q-4.6 4-9.2 0z" fill="#4a3a35"/><path d="M${x + 1} ${y}h2l1.6 ${h}h-2z" fill="#8a7468" fill-opacity=".5"/><path d="M${x - 17} ${y - 3}l4-5h20l12 6v8l-12 5h-20l-4-4z" fill="#4c5b79"/><path d="M${x - 17} ${y - 3}l4-5h20l12 6z" fill="#8297bb"/>`
const herradura = (x: number, y: number, a: number) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-12 18C-22 2-17-18 0-18S22 2 12 18L5 16C12 3 9-10 0-10S-12 3-5 16Z" fill="#4c5b79"/><path d="M-12 18C-22 2-17-18 0-18C-14-15-18 2-10 17.4Z" fill="#a9c1e6" fill-opacity=".4"/><path d="M-13 5h0M-13-3h0M-9-11h0M13 5h0M13-3h0M9-11h0" stroke="#0d1422" stroke-width="2.6" stroke-linecap="round"/></g>`
const BARRA_MURO =
  `<path d="M428 344h122v5H428z" fill="#05080f" fill-opacity=".6"/><path d="M426 337h124v6H426z" fill="#46546f"/><path d="M426 337h124v2H426z" fill="#8fa9d0" fill-opacity=".5"/><path d="M432 330h8v20h-8zM536 330h8v20h-8z" fill="#2b3750"/>${tenaza(456, 339, 118, 2)}${martillo(490, 346, 84)}${tenaza(520, 339, 98, -2)}`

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
  return `<rect x="-20" y="692" width="1640" height="330" fill="#0a101c"/>${tonos.map(d => apretar(` d="${d}"`, 0).slice(4, -1)).map((d, i) => traza(d, ['#172033', '#1b263b', '#141c2d'][i]!)).join('')}`
})()
// La luna entra por el vano y se tiende hacia la izquierda; la ventisca deja nieve en el umbral.
const LUZ_PISO = `<path d="M884 704H1556L1330 1010H560Z" fill="url(#claro)" filter="url(#penumbra)"/><path d="M858 708C900 716 930 722 968 720C1010 718 1040 728 1088 725C1140 722 1170 712 1216 715C1290 720 1330 726 1392 720C1440 716 1500 722 1576 712V700H858Z" fill="#05080f" fill-opacity=".5"/><path d="M858 700C866 692 884 688 900 688H1572V706C1540 712 1510 708 1476 713C1440 718 1412 712 1380 716C1330 722 1290 711 1240 710C1200 709 1168 712 1136 718C1100 724 1066 721 1034 716C1000 711 972 716 940 714C910 713 876 712 858 700Z" fill="url(#campo3)"/>`
const VIGA_CERCA = `<path d="M-20-20H1620V108L1180 111 700 109-20 112Z" fill="url(#vigaCerca)"/><use href="#vg" transform="translate(-20 15)"/><path d="M700 109L1180 111 1620 108V105L1180 108 700 106Z" fill="url(#filoViga)"/><path d="M1268 104H1620v9H1268z" fill="#2c3851"/><path d="M1268 104H1620v2H1268z" fill="#8fa9d0" fill-opacity=".4"/><path d="M1282 92h10v24h-10zM1452 92h10v24h-10z" fill="#1c2539"/>`

// Hogar de piedra: campana, jambas, cámara de ladrillo con fondo propio y mesa.
const MESA = 602
const FUEGO: P = [251, 560]
const HOGAR = (() => {
  const [bx, bw] = [158, 186]
  const ladrillos = ['', '']
  for (let i = 0; i < 11; i++) {
    const y = MESA - 26 - i * 18.4
    for (let x = bx + 14 - (i % 2) * 18; x < bx + bw; x += 36) {
      const a = Math.max(bx, x + 0.8)
      ladrillos[(i * 3 + Math.round(x / 36)) % 4 ? 0 : 1] += `M${f1(a)} ${f1(y + 9.2)}H${f1(Math.min(bx + bw, x + 35.2))}`
    }
  }
  // Paredes laterales en fuga: cada junta corre hacia el fondo.
  const lado = (x0: number, x1: number) => Array.from({ length: 11 }, (_, i) => [373 + i * 21, 388 + i * 18.4] as const).map(([a, b], i) => `M${x0} ${a}L${x1} ${Math.round(b)}${i % 2 ? '' : `M${mezcla(x0, x1, 0.5)} ${Math.round((a + b) / 2)}v20`}`).join('')
  const dovelas = Array.from({ length: 9 }, (_, i) => {
    const [a, b] = [i, i + 1].map(k => Math.PI * (1 + k / 9)) as [number, number]
    const q = (r: number, t: number, d: number): P => [252 + Math.cos(t + d) * r, 790 + Math.sin(t + d) * r * 0.94]
    return poli([q(47, a, 0.03), q(64 + (i === 4 ? 6 : (i * 7) % 4), a, 0.02), q(64 + (i === 4 ? 6 : (i * 7) % 4), b, -0.02), q(47, b, -0.03)].map(entero))
  })
  const jambas = [0, 1, 2].map(i => `M189 ${792 + i * 31}h15v29h-${15 + (i % 2) * 5}zM300 ${792 + i * 31}h${15 + ((i + 1) % 2) * 5}v29h-${15 + ((i + 1) % 2) * 5}z`).join('')
  return {
    fondo:
      `<path d="M134 366H368V604H134Z" fill="#080b13"/><path d="${ladrillos[0]}" stroke="#1b2232" stroke-width="17" stroke-linecap="butt"/><path d="${ladrillos[1]}" stroke="#242c3e" stroke-width="17" stroke-linecap="butt"/><path d="M134 366L158 384V584L134 604ZM368 366L344 384V584L368 604Z" fill="#141a28"/><path d="${lado(134, 158)}${lado(368, 344)}" fill="none" stroke="#070a12" stroke-width="1.8"/><path d="M134 366H368L344 386H158Z" fill="#04060b"/><path d="M134 366H368V560H134Z" fill="url(#hollin)"/>`,
    frente:
      `<path d="M160 60H342L418 334V366H82V334Z" fill="#0b111d"/><path d="${caja(100, 368, 34, 236)}${caja(368, 368, 34, 236)}" fill="#0b111d"/><path d="M66 640H436L444 884H58Z" fill="#0a0f1a"/>${sillares(PIEDRAS_H)}` +
      `<path d="M70 368H430V378H70z" fill="#04060b" fill-opacity=".6"/><path d="M72 333L428 331 430 366 426 369 74 368 70 365Z" fill="url(#viga)"/><use href="#vg" transform="translate(74 334) scale(.215 .34)" opacity=".8"/><path d="M72 333L428 331V333.6L72 335.6Z" fill="#8fa9d0" fill-opacity=".4"/><path d="M96 330h15v41h-15zM390 330h15v41h-15z" fill="#38455f"/><path d="M96 330h3v41h-3zM390 330h3v41h-3z" fill="#8fa9d0" fill-opacity=".45"/><path d="M103.5 340h0M103.5 361h0M397.5 340h0M397.5 361h0" stroke="#9db3d6" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M52 882H450C456 888 452 894 440 895L300 897 180 895 60 896C48 894 46 888 52 882Z" fill="#03060d" fill-opacity=".55"/><path d="M204 884V790A48 45 0 0 1 300 790V884Z" fill="#080b13"/>${traza(dovelas.filter((_, i) => i % 2 === 0).join('') + jambas, '#2b374e')}${traza(dovelas.filter((_, i) => i % 2).join(''), '#222c41')}` +
      `<path d="M206 884C208 866 220 868 232 862C240 852 256 850 268 858C280 860 296 868 298 884Z" fill="#1b2333"/><path d="M222 868C234 858 244 860 252 854C262 854 272 862 282 868C262 864 244 864 222 868Z" fill="#465066" fill-opacity=".7"/>` +
      `<path d="M88 604H414L446 624H56Z" fill="#2b374f"/><path d="M56 624H446L444 643 380 646 300 642 200 646 120 643 58 645Z" fill="#202a3f"/><path d="M56 624H446v2.4H56z" fill="#8fa9d0" fill-opacity=".3"/><path d="M182 604l-14 20 2 21 2-21 13-20zM330 604l10 20-2 20 5-20-10-20z" fill="#0a0f1a" fill-opacity=".8"/>`,
  }
})()

// Carbón: cinco capas, una por hora; las de arriba se consumen primero y por los bordes.
const CAPAS = [CARBON.c0, CARBON.c1, CARBON.c2, CARBON.c3, CARBON.c4].map(c => c.split('|').map(t => t.split('_') as [string, string, string]))
const viveza = (l: number) => (l >= 1 ? 0 : 0.06 + 0.94 * (1 - l) ** 0.8)
const CENIZA = apretar(`<path d="M129 607C147 594 177 596 201 588C231 582 275 583 303 590C331 594 355 595 373 607Z" fill="#465066"/><path d="M155 598C181 595 191 590 207 588C235 583 269 584 297 589C271 591 201 595 155 598Z" fill="#8492ad" fill-opacity=".7"/>`)

// Llama simulada en tres cuadros que se funden; el origen es la cima del carbón.
const CUADROS = ([0, 1, 2] as const).map(k => (['r', 'n', 'b'] as const).map((t, i) => `<path d="${LLAMAS[`${t}${k}`]}" fill="url(#llama${'ABC'[i]})"/>`).join(''))

// Fuelle de cuero sobre su caballete, con la tobera hacia el carbón.
const FUELLE = (() => {
  let [hondo, lomo] = ['', '']
  for (let i = 0; i < 5; i++) {
    const a = i / 5
    const borde = (d: number, g: number) => `M-44 ${f1(520 + a * 50 + d)}C0 ${f1(517 + a * 54 + d)} 44 ${f1(531 + a * 32 + d)} 76 ${f1(556 + a * 8 + d * 0.3)}l0 ${f1(g * 0.4)}C44 ${f1(531 + a * 32 + d + g)} 0 ${f1(517 + a * 54 + d + g)}-44 ${f1(520 + a * 50 + d + g)}z`
    hondo += borde(0, 4.6)
    lomo += borde(5.4, 2.4)
  }
  const tachas = Array.from({ length: 11 }, (_, i) => {
    const u = i / 10
    return `M${f1(mezcla(-40, 76, u))} ${f1(505 + 6 * u + 44 * u ** 2)}h0`
  }).join('')
  return [
    `<path d="M-14 584h14l-6 300h-14zM34 580h13l8 304h-14z" fill="#1e2536"/><path d="M-20 730h72v11H-20z" fill="#262f44"/><path d="M-20 730h72v2.4H-20zM40 580h3l8 304h-3zM-4 584h3l-6 300h-3z" fill="#8fa9d0" fill-opacity=".26"/>`,
    `<path d="M-44 512C6 504 52 526 78 554V568C50 580 4 584-44 580Z" fill="#4a332c"/><path d="${lomo}" fill="#a87c62" fill-opacity=".45"/><path d="${hondo}" fill="#150d0d" fill-opacity=".85"/>`,
    `<path d="M-44 492C10 486 60 514 86 550L81 561C52 531 8 507-44 511Z" fill="#3c3a48"/><path d="M-44 492C10 486 60 514 86 550L84.5 553C57 519 10 491-44 497Z" fill="#a9bbd8" fill-opacity=".5"/><path d="${tachas}" stroke="#c7a572" stroke-width="3.4" stroke-linecap="round"/>`,
    `<path d="M-44 576C8 580 52 576 82 564L86 574C54 590 8 594-44 590Z" fill="#302e3c"/><path d="M-44 576C8 580 52 576 82 564L82.7 566C52 578.5 8 582.5-44 578.5Z" fill="#a9bbd8" fill-opacity=".25"/><path d="M72 547L94 553 95 579 72 575Z" fill="#38455f"/><path d="M94 555L136 577 140 577V592H136L95 577Z" fill="#46546f"/><path d="M94 555L136 577H140V580H135L94 559ZM72 547L94 553V556L72 551Z" fill="#b9cdec" fill-opacity=".55"/><path d="M84 549.5h5l1 28-5-1z" fill="#1c2539"/>`,
    `<path d="M12 500l5-92h7l-4 95z" fill="#2b3650"/><path d="M-40 402L112 413.4v8L-40 412z" fill="#3a3340"/><path d="M-40 402L112 413.4v2L-40 405z" fill="#8fa9d0" fill-opacity=".5"/><path d="M13 406h12v12H13z" fill="#4c5b79"/>`,
    `<path d="M94 398h22v30H94z" fill="#141c2d"/><path d="M94 398h22v2.4H94z" fill="#8fa9d0" fill-opacity=".4"/><circle cx="106" cy="413" r="5.5" fill="#7387aa"/><path d="M99 403h0M111 403h0M99 423h0M111 423h0" stroke="#5a6a89" stroke-width="3" stroke-linecap="round"/>`,
  ]
})()

// Yunque sobre su tronco y tina de temple, modelados con tools/fragua.mjs.
const YUNQUE =
  `<path d="M1206 902C1130 906 1040 926 1000 940C1080 954 1260 948 1420 916Z" fill="url(#sombraYunque)"/>${solido(TRONCO, ['#0b101b', '#161e2e', '#212b3f', '#34415c'])}<g transform="scale(.5)">${solido(HIERRO, ['#101726', '#1c263a', '#2b3851', '#4a5b7b', '#93abd0'])}</g>` +
  `<path d="M1242 632C1232 632 1218 634 1206 640L1222 639C1234 637 1242 635 1246 632Z" fill="#111a2c" fill-opacity=".5"/><path d="M1214 638.4C1290 640 1360 638 1426 639.4V641C1360 640 1290 641.6 1214 640.4Z" fill="#e6f0ff" fill-opacity=".8"/>`
const TINA_AGUA = (() => {
  const [cx, y] = [1506, 716]
  return `<path d="M${cx - 70} ${y + 7}C${cx - 46} ${y - 4} ${cx + 44} ${y - 4} ${cx + 70} ${y + 7}C${cx + 50} ${y + 18} ${cx - 50} ${y + 18} ${cx - 70} ${y + 7}Z" fill="url(#agua)"/><path d="M${cx + 2} ${y + 5}q20-4 40 .6q-18 3.4-40-.6zM${cx - 16} ${y + 10}q24-3 52 0q-26 4.4-52 0zM${cx + 20} ${y + 1.6}q10-1.6 20 0q-10 2-20 0z" fill="#e6f0ff" fill-opacity=".72"/>`
})()
const CUERPO_TINA = solido(CUBO, ['#0a101b', '#172031', '#243048', '#364562', '#6b81a9'])
const TINA = apretar(`<path d="M1434 890C1380 896 1320 908 1290 918C1370 926 1500 922 1580 898Z" fill="#03060d" fill-opacity=".55"/><g id="tn">${CUERPO_TINA}</g><g clip-path="url(#boca2)">${TINA_AGUA}</g>`)
// La mitad de adelante tapa la hoja mientras se templa.
const TINA_FRENTE = apretar(`<g clip-path="url(#frenteTina)">${TINA_AGUA}<use href="#tn"/></g>`)

// Farol colgado de la viga: apagado; después late en ámbar cuando Claude espera.
const FAROL: P = [1214, 300]
const FAROL_SVG = `<path d="M${FAROL[0] - 5} 108h10v5h-10z" fill="#33405a"/><path d="M${FAROL[0]} 112V254" stroke="#0b111d" stroke-width="3"/><g transform="translate(${FAROL[0]} ${FAROL[1]})"><path d="M-9-40A9 9 0 0 1 9-40" fill="none" stroke="#33405a" stroke-width="3.4"/><path d="M-5-46h10v5h-10zM-17-25L-7-39H7L17-25Z" fill="#2b3750"/><path d="M7-39L17-25H11L3-39Z" fill="#8aa5cf" fill-opacity=".6"/><path d="M-14-25H14L17 25H-17Z" fill="#41557c"/><path d="M-10-21H-3L-6 21H-13Z" fill="#a9c6f2" fill-opacity=".45"/><path d="M-3 25V8h6v17z" fill="#c9d3e4"/><path d="M-.8 8V2h1.6v6z" fill="#10182a"/><path d="M-19-27H19v4H-19zM-20 25H20V33H-20zM-16-24h3L-15 26h-3zM13-24h3L18 26h-3z" fill="#1c2539"/><path d="M13-24h3L18 26h-1.4z" fill="#8aa5cf" fill-opacity=".7"/></g>`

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
  const cascarilla = c < 0.62 ? `<path d="M${f1(-w * 0.9)} ${f1(-B * 0.94)}l6 2 2 8-3 11-4 1zM${f1(w * 0.3)} ${f1(-B * 0.9)}l5-5 2 6-3 5 1 12-4 5-2-9zM-14 ${f1(-B * 0.74)}l4-5 2 6-1 9 2 7-4 6-2-9zM-3 ${f1(-B * 0.83)}l3 1 0 8-2 6-2-6zM9 ${f1(-B * 0.62)}l3-2 1 12-4 7-1-8zM-8 ${f1(-B * 0.57)}l3-1 1 8-3 6z" fill="#160d10" fill-opacity="${o3(0.32 * (1 - suave(0.4, 0.62, c)))}"/>` : ''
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
const CADENA = `<g id="es" fill="none"><path d="${Array.from({ length: 9 }, (_, i) => `M0 ${-1 - i * 18}v-9`).join('')}" stroke="#46546f" stroke-width="3.8" stroke-linecap="round"/><path d="${Array.from({ length: 9 }, (_, i) => `M-4.6 ${-11 - i * 18}v-5a4.6 4.6 0 0 1 9.2 0v5a4.6 4.6 0 0 1-9.2 0z`).join('')}" stroke="#7f93b6" stroke-width="2.8"/></g><use href="#es" y="-162"/><use href="#es" y="-324"/>`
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
const FASES_FUELLE = [0, 0.5, 1]
const SUAVE = 'animation-timing-function:ease-in-out'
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
const trazos = (d: string, color: string, ancho: number) => apretar(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round"/>`, 0)
const CHISPAS = trazos(abanico(9, 26, 74, 5, 12), '#ffd27a', 2.6) + trazos(abanico(7, 18, 50, 4, 9), '#fff3cf', 2.2)
const LLUVIA = [trazos(abanico(26, 70, 210, 9, 20), '#ffc65a', 3.6) + trazos(abanico(12, 40, 150, 7, 15), '#fff4d2', 3.2), trazos(abanico(28, 100, 300, 9, 22), '#ff9a34', 3.4) + trazos(abanico(8, 90, 240, 8, 14), '#ffe39a', 3), trazos(abanico(24, 60, 260, 5, 11, -200, 20), '#ff7a22', 3)]
const PAVESAS = [0, 1].map(() => trazos(Array.from({ length: 6 }, () => `M${ent2(-62, 62)} ${ent2(-46, 10)}h0`).join(''), '#ffb14a', 3.2))

// Vapor: halo sin borde y, encima, los bultos simulados con su lado de luna.
const VAPORES = [0, 1].map(k => `<g id="vz${k}"><ellipse rx="196" ry="160" fill="url(#vapor)"/><g filter="url(#difuso)">${traza(VAPOR[`a${k as 0 | 1}`], '#c4d6f1', 0.34)}${traza(VAPOR[`b${k as 0 | 1}`], '#cfdff7', 0.36)}${traza(VAPOR[`l${k as 0 | 1}`], '#f8fbff', 0.62)}</g></g>`).join('')
// [nube, segundo en que sale, x e y finales, escala final]
const [SUBE, BAJA] = ['animation-timing-function:cubic-bezier(.2,.7,.4,1)', 'animation-timing-function:cubic-bezier(.6,0,.8,.3)']
const BOCANADAS: [number, number, number, number, number][] = [[0, 0.72, 1470, 600, 1.1], [1, 0.84, 1330, 520, 1.4], [0, 0.92, 1424, 400, 1.55], [1, 1.02, 1270, 636, 1.25], [0, 1.1, 1330, 280, 1.5], [1, 1.0, 1530, 480, 1.25]]
const TINA_BOCA: P = [1506, 712]

const DEFS_EVENTO: Record<string, string> = {
  compacta: VAPORES + '<filter id="difuso" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="7" color-interpolation-filters="sRGB"/></filter>' + radial('vapor', [[0, '#a9c0e4', 0.8], [0.45, '#9db6de', 0.6], [0.75, '#94aed8', 0.2], [1, '#94aed8', 0]]) + lin('templar', `${USO} x1="0" y1="0" x2="0" y2="-330"`, [[0, '#ffb04a'], [0.4, '#f2601c'], [1, '#b32a14', 0.5]]),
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
  `<clipPath id="vano"><path d="M${PX0} ${PY0}H${PX1}V${UMBRAL + 14}H${PX0}Z"/></clipPath><clipPath id="boca"><path d="M134 368H368V603H134Z"/></clipPath><clipPath id="sierra"><path id="sm" d="${SIERRA.masa}"/></clipPath><clipPath id="cerca3"><use href="#l3"/></clipPath><clipPath id="boca2"><path d="M1433 717A73 13.5 0 0 1 1579 717A73 13.5 0 0 1 1433 717Z"/></clipPath><clipPath id="frenteTina"><path d="M1420 717H1433A73 13.5 0 0 0 1579 717H1592V920H1420Z"/></clipPath><filter id="penumbra" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="14" color-interpolation-filters="sRGB"/></filter>` +
  `<g id="nv">${traza(NIEVE.sombra, '#2f4d7e', 0.32)}${traza(NIEVE.luz, '#b4cdf2', 0.17)}${traza(NIEVE.brillo, '#dce9ff', 0.15)}</g><g id="vg">${traza(MADERAS.vigaClara, '#3a4763', 0.6)}${traza(MADERAS.vigaOscura, '#090e19', 0.65)}</g><g id="tb">${traza(MADERAS.tablaClara, '#8297bb', 0.2)}${traza(MADERAS.tablaOscura, '#05070d', 0.6)}</g>` +
  lin('noche', VERT, [[0, '#0d1a34'], [0.45, '#1a3059'], [0.85, '#33547f']]) +
  radial('haloLuna', [[0, '#cfe2ff', 0.75], [0.1, '#a9c8f6', 0.44], [0.24, '#7fa6e0', 0.22], [0.55, '#5f88c8', 0.08], [1, '#5f88c8', 0]]) +
  defsLuna('#e8f0fc', '#cbdaf0') +
  lin('monte', '', [[0, '#3a5785'], [0.4, '#4f73a8'], [1, '#5f83b8']]) +
  lin('neblina', VERT, [[0, '#6b8fc4', 0], [0.72, '#6f93c8', 0.5], [1, '#7fa2d4', 0]]) +
  lin('campo', '', [[0, '#2a4169'], [0.45, '#3c5a8a'], [1, '#6f92c4']]) +
  lin('campo2', '', [[0, '#2c446d'], [0.45, '#48699b'], [1, '#86a7d6']]) +
  lin('campo3', `${USO} x1="872" y1="600" x2="1566" y2="640"`, [[0, '#304a76'], [0.42, '#4d70a5'], [0.75, '#86a8d8'], [1, '#a3c0e8']]) +
  lin('hondonada', `${USO} x1="0" y1="618" x2="0" y2="658"`, [[0, '#1d3560', 0], [1, '#1d3560', 0.34]]) +
  lin('sombraPino', `${USO} x1="0" y1="585" x2="0" y2="664"`, [[0, '#182b4e', 0], [0.2, '#182b4e', 0.52], [0.45, '#182b4e', 0.32], [1, '#182b4e', 0]]) +
  lin('surco', 'x1="1" x2="0"', [[0, '#1b2f52', 0.72], [0.6, '#1b2f52', 0.5], [1, '#1b2f52', 0.3]]) +
  lin('labio', 'x1="1" x2="0"', [[0, '#dce9ff', 0.8], [1, '#dce9ff', 0.1]]) +
  PINOS +
  lin('poste', '', [[0, '#151d2e'], [0.6, '#263046'], [1, '#35425e']]) +
  lin('viga', VERT, [[0, '#2a344b'], [0.5, '#212a3e'], [1, '#121928']]) +
  lin('vigaCerca', VERT, [[0, '#0a0f1b'], [0.6, '#141c2d'], [1, '#1f2940']]) +
  lin('claro', `${USO} x1="0" y1="704" x2="0" y2="1000"`, [[0, '#8fb3ea', 0.4], [0.35, '#7da3de', 0.2], [1, '#6d93d0', 0]]) +
  lin('filoViga', '', [[0, '#9db8e2', 0], [0.5, '#9db8e2', 0.42], [1, '#9db8e2', 0.6]]) +
  lin('hollin', VERT, [[0, '#030509', 0.92], [0.4, '#04060b', 0.5], [1, '#04060b', 0]]) +
  lin('agua', '', [[0, '#1c3357'], [0.6, '#46699f'], [1, '#6f94ca']]) +
  lin('guarda', VERT, [[0, '#c4d4ec'], [0.5, '#7f93b6'], [1, '#43516d']]) +
  lin('cuero', '', [[0, '#6b2f3a'], [0.5, '#4a1f2b'], [1, '#2a121b']]) +
  lin('reflejo', `${USO} x1="-20" y1="0" x2="2" y2="0"`, [[0, '#ff9a48', 0.95], [1, '#ff7a22', 0]]) +
  radial('ascua', [[0, '#ffbc50'], [0.45, '#ff7a22'], [1, '#a32a12']], 'cx=".5" cy=".75" r=".7"') +
  lin('llamaA', `${USO} x1="0" y1="10" x2="0" y2="-170"`, [[0, '#f2541b'], [0.55, '#dd3f16', 0.92], [1, '#b32a14', 0.5]]) +
  lin('llamaB', `${USO} x1="0" y1="20" x2="0" y2="-140"`, [[0, '#ff9a34'], [0.6, '#ff7a22'], [1, '#f2541b']]) +
  lin('llamaC', `${USO} x1="0" y1="10" x2="0" y2="-90"`, [[0, '#fff0b4'], [1, '#ffb441']]) +
  radial('filoBrasa', [[0, '#ffe09a'], [0.35, '#ff9a34'], [0.75, '#e0481a'], [1, '#9c2413']], `${USO} cx="251" cy="584" r="118"`) +
  radial('brasaV', [[0, '#ff7a22', 0.72], [0.45, '#ee4d18', 0.44], [1, '#d8421a', 0]]) +
  radial('filoF', [[0, '#ffb868'], [0.35, '#ff8a30', 0.85], [0.7, '#e8601c', 0.42], [1, '#cf4a12', 0]], `${USO} cx="251" cy="545" r="345"`) +
  radial('charco', [[0, '#ff9a3c', 0.42], [0.5, '#e8601c', 0.18], [1, '#cf4a12', 0]], `${USO} cx="0" cy="0" r="1" gradientTransform="translate(290 900) scale(470 120)"`) +
  lin('lumbreY2', '', [[0, '#ff8a30', 0.4], [0.4, '#f0641a', 0.2], [1, '#cf4a12', 0.03]]) +
  radial('calor', [[0, '#ff9a3c', 0.85], [0.14, '#ff7f22', 0.52], [0.34, '#f0641a', 0.27], [0.62, '#cf4a12', 0.1], [1, '#cf4a12', 0]]) +
  lin('lumbreI', 'x1="1" x2="0"', [[0, '#ff8a30', 0.62], [0.35, '#f0641a', 0.28], [1, '#cf4a12', 0]]) +
  lin('lumbreD', '', [[0, '#ff8a30', 0.62], [0.35, '#f0641a', 0.28], [1, '#cf4a12', 0]]) +
  radial('lumbreA', [[0, '#ffa04a', 0.8], [0.4, '#f0641a', 0.4], [1, '#cf4a12', 0]], `${USO} cx="0" cy="0" r="1" gradientTransform="translate(251 370) scale(168 36)"`) +
  radial('lumbreF', [[0, '#ff9a3c', 0.6], [0.5, '#f0641a', 0.3], [1, '#cf4a12', 0.06]], 'cx=".5" cy=".8" r=".85"') +
  lin('lumbreM', '', [[0, '#f0641a', 0], [0.22, '#ff8a30', 0.55], [0.5, '#ffb060', 0.8], [0.78, '#ff8a30', 0.55], [1, '#f0641a', 0]]) +
  lin('sombraYunque', 'x1="1" x2="0"', [[0, '#03060d', 0.62], [1, '#03060d', 0]]) +
  lin('techo', VERT, [[0, '#050a15', 0.8], [0.4, '#050a15', 0.22], [0.75, '#050a15', 0.08], [1, '#050a15', 0.4]]) +
  lin('tablon', '', [[0, '#33272a'], [0.6, '#43312e'], [1, '#523a31']]) +
  lin('calorInd', '', [[0, '#d8431a'], [0.6, '#ff8a2a'], [1, '#ffd98a']]) +
  radial('filoCajon', [[0, '#ffb060'], [0.6, '#f0641a', 0.8], [1, '#cf4a12', 0.3]], `${USO} cx="150" cy="-40" r="150"`) +
  lin('pie', VERT, [[0, '#050912', 0], [1, '#050912', 0.72]])

const [FONDO_A, FONDO_B, FONDO_C, FONDO_D] = [
  `${MURO}<rect x="-20" y="90" width="900" height="620" fill="url(#techo)"/>${AFUERA[0]}`,
  AFUERA[1]!,
  `</g>${PISO}${LUZ_PISO}${HOJA}${PORTON}${RIEL}`,
  `${BARRA_MURO}<path d="M8 196h76v5H8z" fill="#46546f"/><path d="M8 196h76v1.8H8z" fill="#8fa9d0" fill-opacity=".5"/>${herradura(28, 218, 5)}${herradura(26, 268, -7)}${tenaza(66, 198, 112, 1)}${HOGAR.fondo}${HOGAR.frente}`,
].map(h => apretar(h)) as [string, string, string, string]
const [TRINEO_FIJO, TRINEO_FIJO_LOCAL] = [TRINEO, TRINEO_LOCAL].map(h => apretar(h)) as [string, string]
// Aristas de la obra que miran al fuego.
const LUMBRE = apretar(`<path d="M134 366H368V604H134Z" fill="url(#lumbreF)"/><path d="M134 366L158 384V584L134 604Z" fill="url(#lumbreI)"/><path d="M368 366L344 384V584L368 604Z" fill="url(#lumbreD)"/><path d="M72 333L428 331 430 366 426 369 74 368 70 365Z" fill="url(#lumbreA)"/><path d="M88 604H414L446 624H56Z" fill="url(#lumbreM)"/><path d="M56 624H446V627H56z" fill="url(#lumbreM)"/><path d="${PIEDRAS_H.fuego}" fill="url(#filoF)" fill-opacity=".72"/><rect x="-20" y="778" width="800" height="244" fill="url(#charco)"/>`)
const LUMBRE_MURO = apretar(`<path d="${PIEDRAS_M.fuego}" fill="url(#filoF)" fill-opacity=".62"/><path d="M572 174h3v506h-3zM552 170h2v520h-2z" fill="#e8601c" fill-opacity=".3"/>`)
// El fuego alcanza el lado izquierdo de lo que está junto al portón.
const LUMBRE_CERCA = apretar(`<g fill="url(#lumbreY2)"><path d="${TRONCO.fuego}${CUBO.fuego}"/><path transform="scale(.5)" d="${HIERRO.fuego}"/></g><path d="M94 555L136 577H140V592H136L95 577ZM72 547L94 553 95 579 72 575Z" fill="url(#filoF)" fill-opacity=".34"/><path d="M40 508C62 520 76 536 86 550L81 561C70 549 58 538 40 527Z" fill="url(#filoF)" fill-opacity=".35"/>`)
const [FUELLE_PIE, FUELLE_CUERO, FUELLE_TAPA, FUELLE_BASE, FUELLE_PALANCA, FUELLE_SOPORTE] = FUELLE.map(h => apretar(h)) as [string, string, string, string, string, string]
const VIGA_FIJA = apretar(VIGA_CERCA)
const FIJO_CERCA = apretar(TINA + YUNQUE)
const DEFS_FIJOS = apretar(DEFS + DEFS_ESPADA)
// Letrero: cajón de carbón herrado. Lo que queda del límite es la altura del carbón; la espada clavada al frente se templa con el contexto.
const HOJA_IND = 'M46 79.5L142 80.5 156 83.5 142 86.5 46 87.5z'
const [CAJON_FONDO, CAJON_CARBON, CAJON_FRENTE] = [
  `<path d="M-12 214C-10 196 4 190 20 190H170C196 188 214 196 222 214Z" fill="#03060d" fill-opacity=".6"/><path d="M10 26H166L174 48H2Z" fill="#0a0c13"/><path d="M10 26H166L167.5 31H8.5Z" fill="#33272a"/><path d="M10 26H166L166.5 27.6H9.5Z" fill="#8fa9d0" fill-opacity=".35"/><path d="M136 44L163-13l5 2.4L142 46z" fill="#4a3730"/><path d="M137.5 44L164.5-12.3l1.6.8L139 45z" fill="#a08474" fill-opacity=".5"/><path d="M158-15c2-6 14-1 12 5l-4.5-1.8c1-2-3-3.6-3.6-1.8z" fill="#4c5b79"/>`,
  `<g transform="translate(0 40)"><g fill="#15141c"><path id="cjc" d="${CAJON.cuerpo}"/></g><path d="${CAJON.cara}" fill="#434a5e"/><path d="${CAJON.filo}" fill="#2a2c3a"/></g>`,
  `<path d="M2 44L174 43 175 92 1 93Z" fill="url(#tablon)"/><path d="M1 95L175 94 175 143 2 142Z" fill="url(#tablon)"/><path d="M2 145L174 146 175 216H1Z" fill="url(#tablon)"/><use href="#tb" transform="translate(0 42) scale(1 .92)"/><path d="M1 92.4L175 91.4V95L1 95.6ZM2 141.6L175 142.6V146.4L2 145.4Z" fill="#05060a" fill-opacity=".85"/><path d="M2 146L174 146.8V148.2L2 147.4ZM1 95.8L175 95V96.4L1 97.2Z" fill="#c9a68e" fill-opacity=".22"/>` +
  `<path d="M-1 40L177 39 178 48 90 49.5-2 49Z" fill="#46546f"/><path d="M-1 40L177 39V41L-1 42.2Z" fill="#a9c1e6" fill-opacity=".6"/><path d="M-2 40H11L12 96 10.5 216H-2ZM165 39H178V216H166L164.5 120Z" fill="#3a4761"/><path d="M-2 40H.6V216H-2ZM165 39H167.4L167 120 168.4 216H166L164.5 120Z" fill="#a9c1e6" fill-opacity=".45"/><path d="M4.5 56h0M4.5 108h0M4.5 160h0M172 56h0M172 108h0M172 160h0" stroke="#a9c1e6" stroke-width="5" stroke-linecap="round"/><path d="M4 55h0M4 107h0M4 159h0M171.5 55h0M171.5 107h0M171.5 159h0" stroke="#eaf2ff" stroke-width="1.6" stroke-linecap="round"/>` +
  `<path d="M20 86.5h8l1.5-1.2h12.5v4.6h-12.5L28 88.7h-8a3 3 0 0 1-3-3 3 3 0 0 1 3-3zM40 77h4.4l1.6 3.8v6.4L44.4 91H40l1-4V81z" fill="#05060a" fill-opacity=".6" transform="translate(1 2)"/><path d="M46 81.5L142 82.5 156 85.5 142 88.5 46 89.5z" fill="#05060a" fill-opacity=".6"/><circle cx="20.5" cy="83.5" r="3.8" fill="#8ea6cb"/><path d="M23.5 81.4H41V85.6H23.5z" fill="#6b2f3a"/><path d="M27 81.4l2 4.2M31.5 81.4l2 4.2M36 81.4l2 4.2" stroke="#c9b4a4" stroke-width="1"/><path d="M40.5 74.5C43 73.5 45.5 74.5 45.8 76.5L46.2 83.5 45.8 90.5C45.5 92.5 43 93.5 40.5 92.5L42 83.5Z" fill="#b9cbe6"/><path d="${HOJA_IND}" fill="#1c2436"/><path d="M46 83.5H150" stroke="#05080f" stroke-opacity=".6" stroke-width="1.4"/>`,
].map(h => apretar(h)) as [string, string, string]
const ESQUINA = esquina('ind', 152)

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
    const [regla, recta] = [muestreada(desdeMs, ahoraMs), pasada(desdeMs, ahoraMs)]
    return (clase: string, valor: (v: number) => string, lineal = false) => {
      const pasos = Array.from({ length: 11 }, (_, i) => valor(mezcla(a, b, i / 10)))
      if (a !== b && new Set(pasos).size > 1) reglas.push(lineal ? recta(clase, valor(a)) : regla(clase, p => valor(mezcla(a, b, p)), 8))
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
  const talla = (v: number) => mezcla(0.3, 1.02, Math.max(0, (viveza(v) - 0.2) / 0.8) ** 0.6)
  const conFuego = (html: string) => `<g ${enL('rq', v => `opacity:${o3(viveza(v))}`)}>${html}</g>`
  const circulo = (r: number, o: number, y = 0) => `<circle cx="${FUEGO[0]}" cy="${y}" r="${r}" fill="url(#calor)" fill-opacity="${o}"/>`
  const sobreBrasas = (html: string) => `<g ${enL('sb', v => `transform:translateY(${f1(cima(v))}px)`, true)}>${html}</g>`
  const aviva = (html: string) => (ev === 'fugaz' ? `<g class="fz" style="${ret}">${html}</g>` : html)
  const resplandor = arde ? conCalma(conFuego(bucle('lu', 2.7, 1.6, 0, `${sobreBrasas(circulo(430, 0.68, 10))}${circulo(300, 0.3, 640)}${alTrabajar(sobreBrasas(circulo(560, 0.4, 10)))}`))) : ''
  const capasLlama = bucle('l0', 1.9, 1.7, 0, CUADROS.map((h, i) => `<g class="fk"${i ? ' opacity="0"' : ''} style="${fase(1.35, 1.7, i * 0.45)}">${h}</g>`).join(''))
  const llama = arde
    ? `<g clip-path="url(#boca)">${conFuego(sobreBrasas(circulo(210, 0.7, 20)))}<g ${enL('ll', v => `opacity:${o3(suave(0.15, 0.2, viveza(v)))};transform:translate(${FUEGO[0]}px,${f1(cima(v) + 30 * talla(v))}px) scale(${o3(talla(v) * 1.2)},${o3(talla(v) * 1.08)})`)}><g ${conTarea('lw', D_FUELLE, FASES_FUELLE, f => `transform:scale(${o3(1 + 0.05 * soplo(f))},${o3(1 + 0.24 * soplo(f))});${SUAVE}`, 0.5)}>${aviva(capasLlama)}</g></g>${alTrabajar(`<g transform="translate(${FUEGO[0]} 0)">${conFuego(sobreBrasas(PAVESAS.map((h, i) => `<g class="pv" style="${fase(2.6, 1, i * 1.3)}">${h}</g>`).join('')))}</g>`)}</g>`
    : ''
  // Carbón: los trozos que comparten los dos valores van fijos; el resto aparece o se consume.
  const vivos = (k: number, queda: number) => {
    const n = Math.min(1, Math.max(0, queda - k))
    return k && !n ? 0 : Math.ceil(CAPAS[k]!.length * (k ? n : 0.45 + 0.55 * n))
  }
  const [q0, q1] = [5 * (1 - Math.max(l, lA)), 5 * (1 - Math.min(l, lA))]
  const junta = (t: [string, string, string][]) => {
    const [cuerpo, cara, filo] = [0, 1, 2].map(i => t.map(v => v[i]).join('')) as [string, string, string]
    return `${traza(cuerpo, '#19151c')}${traza(cara, '#565160')}${arde ? conFuego(traza(filo, 'url(#filoBrasa)')) : ''}`
  }
  const lecho = (v: number) => `scale(${o3(mezcla(0.69, 1, Math.min(1, (1 - v) / 0.4)))},${o3(mezcla(0.15, 1, 1 - v))})`
  const enLecho = (clase: string, html: string) => (arde ? `<g transform="translate(${FUEGO[0]} ${MESA + 1})"><g ${enL(clase, v => `opacity:${o3(0.25 + 0.75 * viveza(v))};transform:${lecho(v)}`)}>${html}</g></g>` : '')
  const brasas =
    `<g ${enL('cz0', v => `opacity:${o3(1 - 0.85 * viveza(v))}`)}>${CENIZA}</g>${enLecho('lh', '<path d="M-108 0C-84-40-54-76 0-82C54-76 84-40 108 0Z" fill="url(#ascua)"/>')}` +
    [4, 3, 2, 1, 0].map(k => {
      const [n0, n1] = [vivos(k, q0), vivos(k, q1)]
      const [a, b] = [Math.max(k, q0), Math.min(k + 1, q1)]
      // Al consumirse se hunde tras la capa de abajo y se apaga al final.
      const hunde = (v: number) => {
        const u = suave(a, b, 5 * (1 - v))
        return `opacity:${o3(suave(0, 0.45, u))};transform:translateY(${f1(20 * (1 - u))}px)`
      }
      const suelto = n1 > n0 ? `<g ${enL(`ck${k}`, hunde)}>${junta(CAPAS[k]!.slice(n0, n1))}</g>` : ''
      return suelto + (n0 ? junta(CAPAS[k]!.slice(0, n0)) : '')
    }).join('') +
    enLecho('lh', '<ellipse cy="-36" rx="84" ry="52" fill="url(#brasaV)"/>')
  const sopla = (clase: string, valor: (a: number) => string, html: string) => {
    const dentro = `<g ${conTarea(clase, D_FUELLE, FASES_FUELLE, f => `${valor(soplo(f))};${SUAVE}`, 0)}>${html}</g>`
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
  const nPieza = c === cA || templa ? 0 : sube ? Math.min(3, Math.ceil((c - cA) / 0.2)) : 1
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
    vapor = BOCANADAS.map(([v], i) => `<g class="vp${i}" style="${ret}"><use href="#vz${v}"${i % 4 > 1 ? ' transform="scale(-1 1)"' : ''}/></g>`).join('')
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
    `<text x="21" y="${y - 1}" class="et">${etiqueta}</text><text x="160" y="${y}" class="va${funde ? ` xi${i}` : ''}">${pct(v)}</text>${funde ? `<text x="160" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const avance = (v: number) => `transform:translateX(${f1(-112 * (1 - v))}px)`
  const indicador =
    `<g class="ind">${CAJON_FONDO}<g ${enL('tz', v => `transform:translateY(${f1(37 * v)}px)`, true)}>${CAJON_CARBON}${conFuego('<use href="#cjc" y="40" fill="url(#filoCajon)" fill-opacity=".15"/>')}</g>${CAJON_FRENTE}` +
    `${cifra(69, 0, etq.contexto, s.contexto, s.contextoTxt, fundeC)}<g clip-path="url(#hojaInd)"><g ${enC('ba', avance, true)}><path d="M44 74H158V92H44z" fill="url(#calorInd)"/><path ${enC('bf', v => `opacity:${o3(suave(0.4, 0.75, v))}`)} d="M44 74H158V92H44z" fill="#dfeaff"/></g></g>${cifra(121, 1, etq.limite, s.limite, s.limiteTxt, fundeL)}</g>`

  const ayuda = s.clawd ? cuadrilla(s, ahoraMs, reglas, TAREAS, SALIDA, 2.3, ev === 'cometa' || ev === 'envio' ? retraso() : '') : ''
  const defs =
    DEFS_FIJOS + defsPieza.join('') + `<clipPath id="hojaInd"><path d="${HOJA_IND}"/></clipPath>` +
    (s.clawd ? CLAWD_DEFS + (s.inactivo ? DEFS_SUENO : '') + (celebra ? DEFS_FIESTA : '') : '') +
    (DEFS_EVENTO[ev ?? ''] ?? '') +
    (senal ? radial('senal', [[0, senal[0], 0.75], [0.1, senal[0], 0.42], [0.36, senal[0], 0.13], [1, senal[0], 0]]) : '')

  const cuerpo = `${FONDO_A}${trasLoma}${FONDO_B}${trineo}${luzSenal}${ayuda}${FONDO_C}${conFuego(LUMBRE_MURO)}${FONDO_D}<g ${enL('rq', v => `opacity:${o3(viveza(v))}`)}>${LUMBRE}</g>${fuelle}${resplandor}${llama}${brasas}${suspiro}
${cadena}${VIGA_FIJA}${roldana}${FIJO_CERCA}${conFuego(LUMBRE_CERCA)}${luzHoja}${tiembla(hoja + grieta + tenazas)}${clawd}${temple}${luzPunta}${chispas}${vapor}${farol}
<rect x="-20" y="760" width="1640" height="260" fill="url(#pie)"/>${indicador}`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${aligera(defs)}</defs><style>
.lu{animation:lu ease-in-out infinite alternate}@keyframes lu{0%{opacity:.86}35%{opacity:.98}60%{opacity:.9}100%{opacity:1}}
.l0{transform-origin:0 20px;animation:l0 ease-in-out infinite alternate}@keyframes l0{0%{transform:none}30%{transform:scale(.96,1.05) skewX(2deg)}62%{transform:scale(1.03,.95) skewX(-2deg)}100%{transform:scale(.98,1.03) skewX(1deg)}}
.fk{animation-name:fk;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes fk{0%{opacity:0;transform:translateY(5px) scaleY(.93)}22%,46%{opacity:1}68%{opacity:0;transform:translateY(-6px) scaleY(1.07)}100%{opacity:0;transform:translateY(5px) scaleY(.93)}}
.lw,.fz{transform-origin:0 20px}.fc,.fcf{transform-origin:0 582px}.ft,.ftf{transform-origin:84px 554px}.fp,.fpf{transform-origin:106px 413px}
.pv{opacity:0;animation:pv linear infinite}@keyframes pv{0%{opacity:0;transform:none}15%{opacity:1}60%{opacity:.8;transform:translate(12px,-96px)}100%{opacity:0;transform:translate(-8px,-178px)}}
.fv{animation:fv ease-in-out infinite alternate}@keyframes fv{from{transform:rotate(-.9deg)}to{transform:rotate(.9deg)}}
.tw{animation:tw ease-in-out infinite alternate;${fase(4.2, 1, 0, 2)}}.tx{${fase(4.2, 1, 2.1, 2)}}@keyframes tw{from{opacity:.35}to{opacity:1}}
.et,.va{font:700 10.5px 'Trebuchet MS','Segoe UI',sans-serif;letter-spacing:1.1px;fill:#e2d6c6;stroke:#1a100e;stroke-width:1.3px;stroke-linejoin:round;paint-order:stroke}.va{font-size:21px;letter-spacing:0;fill:#eef3fc;stroke-width:1.8px;text-anchor:end}
${sinRepetir([...new Set(reglas)].join(''))}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style><g stroke-linecap="round">${aligera(cuerpo)}</g></svg>`
}
