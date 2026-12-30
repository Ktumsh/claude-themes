import { RELIEVE_LUNAR } from './luna-relieve.ts'
import type { Estado, Evento, Idioma } from '../types/index.d.ts'
export type { Estado, Evento, Idioma }
export type Escena = (s: Estado, ahoraMs: number) => string

export const ESTADO_INICIAL: Estado = {
  contexto: null,
  limite: null,
  trabajando: false,
  evento: null,
  contextoAntes: null,
  limiteAntes: null,
  contextoMs: 0,
  limiteMs: 0,
  contextoTxt: null,
  limiteTxt: null,
  trabajadoMs: 0,
  desdeMs: null,
  trabajoMs: 0,
  trabajoAntes: 0,
  eventoMs: 0,
  idioma: 'en',
  espera: false,
  esperaMs: 0,
  inactivo: false,
  inactivoMs: 0,
  ayudantes: 0,
  ayudantesAntes: 0,
  ayudantesMs: 0,
  tareaMs: 0,
  tareaAntes: 0,
  clawd: true,
}

export const normalizar = (leido: Partial<Estado> | undefined): Estado => ({ ...ESTADO_INICIAL, ...leido })

export const etiquetas = (s: Estado) => (s.idioma === 'es' ? { contexto: 'CONTEXTO', limite: 'LÍMITE 5 H' } : { contexto: 'CONTEXT', limite: '5H LIMIT' })

export const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v)}%`)
export const unidad = (v: number | null, siNulo: number) => Math.min(1, Math.max(0, (v ?? siNulo) / 100))

export const TRANS_MS = 3500
export const TEXTO_MS = 600
export const EVENTO_MS = 3000
const RAFAGA_MS = 300
const CURVA = [0.4, 0, 0.2, 1] as const
export const CSS_CURVA = `cubic-bezier(${CURVA.join(',')})`

const bez = (t: number, a: number, b: number) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3

// Misma cubic-bezier que CSS: se resuelve x(t) = x por bisección.
export function ease(x: number) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  let lo = 0
  let hi = 1
  for (let i = 0; i < 48; i++) {
    const t = (lo + hi) / 2
    if (bez(t, CURVA[0], CURVA[2]) < x) lo = t
    else hi = t
  }
  return bez((lo + hi) / 2, CURVA[1], CURVA[3])
}

export const mezcla = (a: number, b: number, p: number) => a + (b - a) * p
export const progreso = (desdeMs: number, ahoraMs: number) => ease((ahoraMs - desdeMs) / TRANS_MS)
export const transcurrido = (desdeMs: number, ahoraMs: number) => Math.max(0, ahoraMs - desdeMs)
export const enCurso = (desdeMs: number, ahoraMs: number, dur = TRANS_MS) => ahoraMs - desdeMs < dur

const SI_NULO = { contexto: 3, limite: 0 }

export function mostrado(s: Estado, ahoraMs: number, clave: keyof typeof SI_NULO): number | null {
  const destino = s[clave]
  if (destino === null) return null
  const origen = (clave === 'contexto' ? s.contextoAntes : s.limiteAntes) ?? SI_NULO[clave]
  return mezcla(origen, destino, progreso(clave === 'contexto' ? s.contextoMs : s.limiteMs, ahoraMs))
}

// Unión entre el conjunto anterior y el nuevo de n elementos: [desde, total) cambian; si `sale`, se apagan en vez de encenderse.
export function unionItems(n: number, v: number, antes: number, anima: boolean) {
  const fin = Math.round(v * n)
  const ini = anima ? Math.round(antes * n) : fin
  return { desde: Math.min(fin, ini), total: Math.max(fin, ini), sale: ini > fin }
}

export const msTrabajados = (s: Estado, ahoraMs: number) => s.trabajadoMs + (s.desdeMs === null ? 0 : Math.max(0, ahoraMs - s.desdeMs))
export const intensidad = (s: Estado, ahoraMs: number) => mezcla(s.trabajoAntes, s.trabajando ? 1 : 0, progreso(s.trabajoMs, ahoraMs))

export type Cambios = { contexto?: number | null; limite?: number | null; trabajando?: boolean; evento?: Evento | null; idioma?: Idioma; espera?: boolean; inactivo?: boolean; ayudantes?: number }

export const enTarea = (s: Pick<Estado, 'trabajando' | 'espera'>) => s.trabajando && !s.espera

// Etiqueta dominante en pantalla al interrumpir: el fundido del texto dura TEXTO_MS y a la mitad domina el valor nuevo.
const etiqueta = (s: Estado, ahoraMs: number, clave: 'contexto' | 'limite') =>
  ahoraMs - (clave === 'contexto' ? s.contextoMs : s.limiteMs) >= TEXTO_MS / 2 ? s[clave] : clave === 'contexto' ? s.contextoTxt : s.limiteTxt

export function siguiente(s: Estado, ahoraMs: number, c: Cambios): Estado {
  const n = { ...s }
  if (c.contexto !== undefined && c.contexto !== s.contexto) {
    n.contextoAntes = mostrado(s, ahoraMs, 'contexto')
    n.contextoTxt = etiqueta(s, ahoraMs, 'contexto')
    n.contextoMs = ahoraMs
    n.contexto = c.contexto
  }
  if (c.limite !== undefined && c.limite !== s.limite) {
    n.limiteAntes = mostrado(s, ahoraMs, 'limite')
    n.limiteTxt = etiqueta(s, ahoraMs, 'limite')
    n.limiteMs = ahoraMs
    n.limite = c.limite
  }
  if (c.trabajando !== undefined && c.trabajando !== s.trabajando) {
    n.trabajoAntes = intensidad(s, ahoraMs)
    n.trabajoMs = ahoraMs
    n.trabajadoMs = msTrabajados(s, ahoraMs)
    n.desdeMs = c.trabajando ? ahoraMs : null
    n.trabajando = c.trabajando
  }
  if (c.evento !== undefined) {
    n.evento = c.evento
    if (c.evento !== null) n.eventoMs = ahoraMs
  }
  if (c.idioma !== undefined) n.idioma = c.idioma
  if (c.espera !== undefined && c.espera !== s.espera) {
    n.espera = c.espera
    n.esperaMs = ahoraMs
  }
  if (c.inactivo !== undefined && c.inactivo !== s.inactivo) {
    n.inactivo = c.inactivo
    n.inactivoMs = ahoraMs
  }
  if (c.ayudantes !== undefined && c.ayudantes !== s.ayudantes) {
    // Varios subagentes que parten o terminan juntos son una sola entrada o salida escalonada.
    const rafaga = ahoraMs - s.ayudantesMs < RAFAGA_MS && Math.sign(c.ayudantes - s.ayudantes) === Math.sign(s.ayudantes - s.ayudantesAntes)
    if (!rafaga) {
      n.ayudantesAntes = s.ayudantes
      n.ayudantesMs = ahoraMs
    }
    n.ayudantes = c.ayudantes
  }
  if (enTarea(n) !== enTarea(s)) {
    n.tareaAntes = s.tareaMs
    n.tareaMs = ahoraMs
  }
  return n
}

// Regla de una sola pasada: el retraso negativo ya descuenta lo transcurrido y `both` fija el estado final.
export function pasada(desdeMs: number, ahoraMs: number, dur = TRANS_MS, curva = CSS_CURVA) {
  const t = transcurrido(desdeMs, ahoraMs)
  return (nombre: string, desde: string, hasta = '') =>
    t >= dur ? '' : `.${nombre}{animation:${nombre} ${dur}ms ${curva} -${Math.round(t)}ms 1 both}@keyframes ${nombre}{from{${desde}}${hasta === '' ? '' : `to{${hasta}}`}}`
}

// Varias propiedades animadas en un mismo elemento (cada una con su reloj): [desdeMs, declaración inicial].
export function pasadas(ahoraMs: number, clase: string, items: [number, string][]) {
  const vivos = items.filter(([d]) => transcurrido(d, ahoraMs) < TRANS_MS)
  if (vivos.length === 0) return ''
  const anim = vivos.map(([d], i) => `${clase}${i} ${TRANS_MS}ms ${CSS_CURVA} -${Math.round(transcurrido(d, ahoraMs))}ms 1 both`).join(',')
  return `.${clase}{animation:${anim}}` + vivos.map(([, desde], i) => `@keyframes ${clase}${i}{from{${desde}}}`).join('')
}

export const AMBAR = '#ffa836'
const ESPERA_MS = 1200

// Claude te espera: una luz propia de la escena late en ámbar hasta que respondes. El origen de `detalle` es la lámpara.
export function luzEspera(s: Estado, ahoraMs: number, reglas: string[], transform: string, radio: number, detalle: string) {
  const cambia = enCurso(s.esperaMs, ahoraMs, ESPERA_MS)
  if (!s.espera && !cambia) return ''
  reglas.push('.lea{animation:lea 1.6s ease-in-out infinite alternate}@keyframes lea{from{opacity:.3}to{opacity:1}}')
  if (cambia) reglas.push(pasada(s.esperaMs, ahoraMs, ESPERA_MS)('leb', `opacity:${s.espera ? 0 : 1}`))
  const paradas = [[0, 0.85], [0.07, 0.55], [0.18, 0.28], [0.38, 0.11], [0.66, 0.03], [1, 0]]
  return (
    `<g class="leb" opacity="${+s.espera}"><radialGradient id="leg">${paradas.map(([o, a]) => `<stop offset="${o}" stop-color="${AMBAR}" stop-opacity="${a}"/>`).join('')}</radialGradient>` +
    `<g class="lea" transform="${transform}" style="animation-delay:-${((ahoraMs / 1000) % 3.2).toFixed(2)}s"><circle r="${radio}" fill="url(#leg)"/>${detalle}</g></g>`
  )
}

// Para valores no lineales: la curva se muestrea en JS y CSS interpola en línea recta entre muestras.
export function muestreada(desdeMs: number, ahoraMs: number) {
  const t = transcurrido(desdeMs, ahoraMs)
  return (nombre: string, valor: (p: number) => string, n = 10) =>
    t >= TRANS_MS
      ? ''
      : `.${nombre}{animation:${nombre} ${TRANS_MS}ms linear -${Math.round(t)}ms 1 both}@keyframes ${nombre}{${Array.from({ length: n + 1 }, (_, i) => `${+((i * 100) / n).toFixed(2)}%{${valor(ease(i / n))}}`).join('')}}`
}

// Inversa de `ease`: la fracción de TRANS_MS en que la transición llega a p.
export const tiempoDe = (p: number) => {
  let [lo, hi] = [0, 1]
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2
    if (ease(m) < p) lo = m
    else hi = m
  }
  return (lo + hi) / 2
}

// Animar una máscara o un `d` repinta la escena en cada cuadro: n+1 copias fijas en fundido cruzado con plus-lighter.
// El grupo `.clase` lleva isolation:isolate y la copia k, `.claseK`, pesa 1 cuando la curva va en k/n.
export function fundidoFijo(clase: string, n: number, t: number) {
  const picos = Array.from({ length: n + 1 }, (_, k) => +(tiempoDe(k / n) * 100).toFixed(2))
  return fundidoPicos(clase, picos, `${TRANS_MS}ms linear -${Math.round(t)}ms 1 both`)
}

// La copia .<clase>k llega a 1 en picos[k] (%) y se funde con sus vecinas; las copias van dentro de .<clase>, aislado.
export function fundidoPicos(clase: string, picos: number[], animacion: string) {
  const n = picos.length - 1
  let css = `.${clase}>*{mix-blend-mode:plus-lighter}`
  picos.forEach((p, k) => {
    const pts = new Map([[0, +(k === 0)], [100, +(k === n)]])
    if (k > 0) pts.set(picos[k - 1]!, 0)
    if (k < n) pts.set(picos[k + 1]!, 0)
    pts.set(p, 1)
    css += `.${clase} .${clase}${k}{animation:${clase}${k} ${animacion}}@keyframes ${clase}${k}{${[...pts].sort((a, b) => a[0] - b[0]).map(([q, v]) => `${q}%{opacity:${v}}`).join('')}}`
  })
  return css
}

// Bucle de duración D (ciclo completo, `ciclos` = 2 si alterna) que trabajando va k veces más rápido, sin saltos de fase.
export function relojFase(s: Estado, ahoraMs: number) {
  const ms = msTrabajados(s, ahoraMs)
  return (D: number, k = 1, extra = 0, ciclos = 1) => {
    const v = ahoraMs / 1000 + extra + ((k - 1) * ms) / 1000
    const fr = (((v / D) % 1) + 1) % 1
    const ciclo = D / (s.trabajando ? k : 1)
    return `animation-duration:${+(ciclo / ciclos).toFixed(4)}s;animation-delay:-${+(fr * ciclo).toFixed(4)}s`
  }
}

export const retrasoEvento = (s: Estado, ahoraMs: number) => (desfase = 0) => `${(desfase - (ahoraMs - s.eventoMs) / 1000).toFixed(3)}s`
// Todo lo finito de un evento arranca y termina junto: cada animación que acaba por su cuenta repinta la escena.
// en('go', 0.4) da la clase que reproduce .go de la fuente con ese desfase; css() cambia en la hoja las originales por ellas.
const COMPAS_S = 3.3
export function unCompas(s: Estado, ahoraMs: number, fuente: string) {
  const inicio = retrasoEvento(s, ahoraMs)()
  const reglas = new Map<string, string>()
  const usadas = new Map<string, string>()
  const en = (nombre: string, desfase = 0, dura?: number) => {
    const ini = Math.round(desfase * 100)
    const id = `${nombre}_${ini}${dura === undefined ? '' : `_${Math.round(dura * 100)}`}`
    if (reglas.has(id)) return id
    const corta = fuente.match(new RegExp(`animation:${nombre} ([\\d.]+)s ?(.*?) ?1 (?:both|forwards)`))
    const curva = corta?.[2] || 'ease'
    const cuadros = fuente.match(new RegExp(`@keyframes ${nombre}\\{((?:[^{}]*\\{[^{}]*\\})+)\\}`))?.[1]
    const seg = dura ?? Number(corta?.[1])
    if (cuadros === undefined || !(desfase >= 0 && desfase + seg <= COMPAS_S + 1e-9)) throw new Error(`unCompas: ${id}`)
    const pasos = cuadros.replace(/([^{}]+)\{/g, (_, cortes: string) => {
      const pct = cortes.split(',').flatMap(c => {
        const p = c === 'from' ? 0 : c === 'to' ? 100 : parseFloat(c)
        const x = +((ini + seg * p) / COMPAS_S).toFixed(2)
        return p === 0 && x > 0 ? [0, x] : p === 100 && x < 100 ? [x, 100] : [x]
      })
      return `${pct.map(x => `${x}%`).join()}{`
    })
    usadas.set(nombre, `[class*=" ${nombre}_"]{animation:${COMPAS_S}s ${curva} ${inicio} 1 both}`)
    reglas.set(id, `.${id}{animation-name:${id}}@keyframes ${id}{${pasos}}`)
    return id
  }
  const css = (hoja: string) => {
    for (const n of usadas.keys()) hoja = hoja.replace(new RegExp(`animation:${n} [^;}]*;?|@keyframes ${n}\\{(?:[^{}]*\\{[^{}]*\\})+\\}`, 'g'), '')
    return hoja + [...usadas.values(), ...reglas.values()].join('')
  }
  return { en, css }
}
export type Compas = ReturnType<typeof unCompas>

export const eventoVigente = (s: Estado, ahoraMs: number) => (s.evento !== null && ahoraMs - s.eventoMs < EVENTO_MS ? s.evento : null)

export function azar(semilla: number) {
  let s = semilla
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  const n = (a: number, b: number) => +(a + r() * (b - a)).toFixed(1)
  return { r, n }
}

// Oscurece la columna del chat (760 px de pantalla caben en x 420–1180 a todo tamaño) con bordes que se desvanecen.
export function banda(color: string, nivel: number, refuerzo = 0) {
  if (nivel <= 0) return ''
  const opacidad = nivel + refuerzo
  const paso = (o: number, k: number) => `<stop offset="${o}" stop-color="${color}" stop-opacity="${(opacidad * k).toFixed(3)}"/>`
  const pasos = [[0, 0], [0.05, 0.12], [0.1, 0.45], [0.16, 0.85], [0.2, 1], [0.8, 1], [0.84, 0.85], [0.9, 0.45], [0.95, 0.12], [1, 0]] as const
  return `<defs><linearGradient id="banda-chat">${pasos.map(([o, k]) => paso(o, k)).join('')}</linearGradient></defs><rect x="240" y="-20" width="1120" height="1040" fill="url(#banda-chat)"/>`
}

const VENTANAS = [
  { desde: 330, pico: 405, hasta: 480, color: '#ff9878' },
  { desde: 1080, pico: 1155, hasta: 1230, color: '#e8643c' },
] as const

export function luzDelDia(minuto: number): { color: string; k: number } | null {
  for (const v of VENTANAS) {
    if (minuto <= v.desde || minuto >= v.hasta) continue
    const x = minuto < v.pico ? (minuto - v.desde) / (v.pico - v.desde) : (v.hasta - minuto) / (v.hasta - v.pico)
    return { color: v.color, k: x * x * (3 - 2 * x) }
  }
  return null
}

// Va justo después del rectángulo del cielo: montes, agua y tierra lo tapan.
export function conTinte(svg: string, minuto: number, horizonte: number, maximo = 0.3) {
  const luz = luzDelDia(minuto)
  if (luz === null || luz.k <= 0) return svg
  const o = maximo * luz.k
  const y = horizonte * 1000
  const paso = (pos: number, k: number) => `<stop offset="${(pos / 1000).toFixed(3)}" stop-color="${luz.color}" stop-opacity="${(o * k).toFixed(3)}"/>`
  const pasos = [[0, 0], [y * 0.4, 0.15], [y * 0.7, 0.6], [y * 0.9, 0.95], [y, 1], [1000, 1]] as const
  const capa = `<defs><linearGradient id="tinte-hora" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000">${pasos.map(([p, k]) => paso(p, k)).join('')}</linearGradient></defs><rect x="-400" y="-50" width="2400" height="1100" fill="url(#tinte-hora)"/>`
  return svg.replace(/(<\/style>\s*<rect\b[^>]*\/>)/, `$1${capa}`)
}

// La app recorta la escena (xMidYMid slice): estas reglas dejan `clase` en la esquina inferior izquierda visible.
export function esquina(clase: string, alto: number) {
  const pos = (a: number) => {
    const izq = a < 1.6 ? 800 - 500 * a : 0
    const abajo = a > 1.6 ? 500 + 800 / a : 1000
    return `transform:translate(${(izq + 28).toFixed(0)}px,${(abajo - alto).toFixed(0)}px)`
  }
  const cortes = [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.5]
  return `.${clase}{${pos(0.7)}}` + cortes.map((a, i) => `@media (min-aspect-ratio:${Math.round(a * 100)}/100){.${clase}{${pos(a >= 1.6 ? (cortes[i + 1] ?? 4) : a)}}}`).join('')
}

// Luna vista desde el sur; `defsLuna` va en los <defs> de la escena. Bajo 40 px las manchas tenues no se distinguen.
export const defsLuna = (claro: string, borde: string) =>
  `<radialGradient id="lunag"><stop offset=".7" stop-color="${claro}"/><stop offset="1" stop-color="${borde}"/></radialGradient><filter id="mares" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation=".9"/></filter>`
export function relieveLunar(r: number, mar: string) {
  const { tierra, mares, hondo, rayos, menores, mayores } = RELIEVE_LUNAR
  return `<g transform="scale(${+(r / 60).toFixed(3)})" fill="${mar}" filter="url(#mares)">${r < 40 ? '' : `<path d="${tierra}" opacity=".12"/>`}<path d="${mares}" opacity=".46"/><path d="${hondo}" opacity=".26"/><g stroke="#fff" stroke-linecap="round"><path d="${rayos}" opacity=".5"/><path d="${menores}" stroke-width="3"/><path d="${mayores}" stroke-width="5.4"/></g></g>`
}
// Lado iluminado: por fuera pasa el limbo, por dentro sigue el terminador de polo a polo. `k` es la fracción iluminada.
export const faseLunar = (x: number, y: number, r: number, k: number) => `M${x} ${y - r - 9}A${r + 9} ${r + 9} 0 0 1 ${x} ${y + r + 9}V${y + r}A${+Math.abs(r - 2 * r * k).toFixed(1)} ${r} 0 0 ${k < 0.5 ? 0 : 1} ${x} ${y - r}Z`
export const discoLunar = (r: number, mar: string) => `<circle r="${r}" fill="url(#lunag)"/>${relieveLunar(r, mar)}`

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
    ns.forEach((n, i) => (t += (i === 0 && !pega) || n[0] === '-' ? n : ` ${n}`))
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
        if (C === 'H' && !abs && a[0] === 0) pon('h', ['0'])
        else if (dx || dy) dy === 0 ? pon('h', [num(dx)]) : dx === 0 ? pon('v', [num(dy)]) : pon('l', [num(dx), num(dy)])
      } else if (C === 'A') pon('a', [...a.slice(0, 5).map(v => num(v)), num(dx), num(dy)])
      else pon(C.toLowerCase(), [...a.slice(0, k - 2).map((v, j) => num((j % 2 ? Y(v) - ry : X(v) - rx))), num(dx), num(dy)])
      ;[x, y] = [nx, ny]
      ;[rx, ry] = [rx + dx, ry + dy]
      if (C === 'M' && i === 0) [ix, iy, rix, riy] = [x, y, rx, ry]
    }
  }
  return out.replace(/^m/, 'M')
}
export const compacto = (d: string) => relativo(d, 1)
// El mismo dibujo con menos texto: alfa dentro del color, sin valores por defecto ni ceros de más y paradas iguales juntas.
export function acortar(svg: string) {
  const alfa = (a: string) => Math.round(Math.min(1, Number(a)) * 255).toString(16).padStart(2, '0')
  let corto = svg
    .replace(/(stop-color|fill|stroke)="(#[0-9a-f]{6})" (?:stop|fill|stroke)-opacity="([\d.]+)"/g, (_, k, c, a) => `${k}="${c}${alfa(a)}"`)
    .replace(/ (?:opacity="1"|(?:offset|x1|y1|y2)="0")(?=[ />])/g, '')
    .replace(/(animation-(?:duration|delay):-?\d*\.\d\d)\d+s/g, '$1s')
    .replace(/ 1 both/g, ' both')
    .replace(/>\n</g, '><')
    .replace(/(\.\d*?[1-9])0+(?!\d)|(?<=\d)\.0+(?![\d.])/g, '$1')
    .replace(/(translate[XY]?\()([^()]*)/g, (_, f, v: string) => f + v.replace(/(^|[,\s])-?0px/g, '$10'))
  for (let antes = ''; antes !== corto; ) corto = (antes = corto).replace(/([\d.%,]+%)\{([^{}]*)\}([\d.%,]+%)\{\2\}/g, '$1,$3{$2}')
  return corto
}
export const apretar = (html: string, dec = 1) => html.replace(/ d="([^"]+)"/g, (_, d: string) => ` d="${relativo(d, dec)}"`).replace(/(?<=[("\s])0\.(?=\d)/g, '.')
