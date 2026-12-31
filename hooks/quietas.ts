// La app vuelve a dibujar el SVG entero en cada cuadro. Chrome guarda como textura lo que va dentro de un <pattern>:
// aquí cada tramo de hermanos que no se animan pasa a ser uno.
type Nodo = { tag: string; attrs: string; ini: number; abre: number; fin: number; padre: Nodo | null; hijos: Nodo[] }
type Matriz = [number, number, number, number, number, number]
type Caja = [number, number, number, number]
type Simple = { tag?: string; id?: string; clases: string[]; contiene: string[]; empieza: string[]; conClase: boolean }
type Regla = { partes: Simple[]; gira: boolean }
type Tramo = { nodos: Nodo[]; caja: Caja; m: Matriz; costo: number }

// Medido: cada patrón tiene un costo fijo en la GPU que solo se paga con tramos así de cargados o con un desenfoque.
const MIN_DIBUJOS = 60
const COSTO_FILTRO = 12
const AREA_TOTAL = 2.8e6
const AREA_MAX = 1.7e6
// Skia encoge las teselas de más de 2048x2048 px: las grandes van partidas, salvo en ventanas donde caben enteras.
const AREA_TESELA = 1.1e6
const CABE_ENTERA = '@media (min-width:1800px) and (max-width:2100px)'
// A 1600, 1920 y 2560 px de ancho, 20 unidades son píxeles enteros: la textura no se remuestrea.
const GRILLA = 20
const LARGO_MAX = 122_000
// Lo que suma cada patrón, entero o partido; pasado LARGO_COMODO entran solo los mejores tramos que quepan.
const LARGO_COMODO = 118_500
const LARGO_PATRON = [270, 830] as const

const I: Matriz = [1, 0, 0, 1, 0, 0]
const DIBUJA = new Set(['path', 'circle', 'ellipse', 'rect', 'line'])
const APARTE = new Set(['defs', 'filter', 'mask', 'clipPath', 'pattern', 'linearGradient', 'radialGradient', 'symbol', 'style', 'title', 'desc'])
const PINTURA = /^(?:fill|stroke|opacity|color|font(?:-\w+)*|letter-spacing|text-anchor|isolation|--[\w-]+)$/
const GIRA = /scale|rotate|skew|matrix/

const atributo = (n: Nodo, nombre: string) => {
  const i = n.attrs.indexOf(` ${nombre}="`)
  return i < 0 ? undefined : n.attrs.slice(i + nombre.length + 3, n.attrs.indexOf('"', i + nombre.length + 3))
}
const numero = (n: Nodo, nombre: string, falta = 0) => Number(atributo(n, nombre) ?? falta)
const numeros = (t: string) => (t.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number)
const por = (a: Matriz, b: Matriz): Matriz => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]
const inversa = ([a, b, c, d, e, f]: Matriz): Matriz | null => {
  const k = a * d - b * c
  return Math.abs(k) < 1e-6 ? null : [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]
}
const une = (a: Caja | null, b: Caja | null): Caja | null => (a && b ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : (a ?? b))
const lleva = (m: Matriz, [x0, y0, x1, y1]: Caja): Caja => {
  const xs = [x0, x1].flatMap(x => [y0, y1].map(y => m[0] * x + m[2] * y + m[4]))
  const ys = [x0, x1].flatMap(x => [y0, y1].map(y => m[1] * x + m[3] * y + m[5]))
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

function matriz(t: string | undefined): Matriz {
  let m = I
  if (/%|rad|turn|calc|var/.test(t ?? '')) throw new Error(`transform ${t}`)
  for (const [, f, args] of (t ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a = 0, b, c, d = 0, e = 0, g = 0] = numeros(args!)
    const r = (a * Math.PI) / 180
    if (f === 'translate') m = por(m, [1, 0, 0, 1, a, b ?? 0])
    else if (f === 'translateX') m = por(m, [1, 0, 0, 1, a, 0])
    else if (f === 'translateY') m = por(m, [1, 0, 0, 1, 0, a])
    else if (f === 'scaleX') m = por(m, [a, 0, 0, 1, 0, 0])
    else if (f === 'scaleY') m = por(m, [1, 0, 0, a, 0, 0])
    else if (f === 'scale') m = por(m, [a, 0, 0, b ?? a, 0, 0])
    else if (f === 'skewX') m = por(m, [1, 0, Math.tan(r), 1, 0, 0])
    else if (f === 'skewY') m = por(m, [1, Math.tan(r), 0, 1, 0, 0])
    else if (f === 'matrix') m = por(m, [a, b ?? 0, c ?? 0, d, e, g])
    else if (f === 'rotate') m = por(por(por(m, [1, 0, 0, 1, b ?? 0, c ?? 0]), [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]), [1, 0, 0, 1, -(b ?? 0), -(c ?? 0)])
    else throw new Error(`transform ${f}`)
  }
  return m
}

const estilo = (n: Nodo, prop: string) => new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(atributo(n, 'style') ?? '')?.[1]
// El transform de `style` reemplaza al del atributo, y el origen vale para los dos.
function propia(n: Nodo): Matriz {
  const m = matriz(estilo(n, 'transform') ?? atributo(n, 'transform'))
  const origen = estilo(n, 'transform-origin') ?? atributo(n, 'transform-origin')
  if (origen === undefined) return m
  if (!/^(?:-?[\d.]+(?:px)?\s*){2}$/.test(origen)) throw new Error(`transform-origin ${origen}`)
  const [x = 0, y = 0] = numeros(origen)
  return por(por([1, 0, 0, 1, x, y], m), [1, 0, 0, 1, -x, -y])
}

const LARGO: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, q: 4, t: 2, s: 4, a: 7 }
const trazos = new Map<string, Caja | null>()
// Contorno por exceso: la curva nunca sale de sus puntos de control.
function cajaTrazo(d: string): Caja | null {
  const previa = trazos.get(d)
  if (previa !== undefined) return previa
  let [x, y, ix, iy, px, py] = [0, 0, 0, 0, 0, 0]
  const c: Caja = [Infinity, Infinity, -Infinity, -Infinity]
  const pon = (a: number, b: number, r = 0) => {
    if (a - r < c[0]) c[0] = a - r
    if (b - r < c[1]) c[1] = b - r
    if (a + r > c[2]) c[2] = a + r
    if (b + r > c[3]) c[3] = b + r
  }
  for (const [, cmd, resto] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const k = cmd!.toLowerCase()
    if (k === 'z') {
      ;[x, y, px, py] = [ix, iy, ix, iy]
      continue
    }
    const rel = cmd === k
    // Las banderas de un arco pueden ir pegadas: 0 01 5 5.
    const ns = k === 'a' ? [...resto!.matchAll(/(-?[\d.]+)[\s,]*(-?[\d.]+)[\s,]*(-?[\d.]+)[\s,]*([01])[\s,]*([01])[\s,]*(-?(?:\d+\.?\d*|\.\d+))[\s,]*(-?(?:\d+\.?\d*|\.\d+))/g)].flatMap(q => q.slice(1).map(Number)) : numeros(resto!)
    const n = LARGO[k]
    if (n === undefined || ns.length % n !== 0) throw new Error(`d ${cmd}`)
    for (let i = 0; i < ns.length; i += n) {
      const [ox, oy] = rel ? [x, y] : [0, 0]
      let [cx, cy] = [x, y]
      if (k === 'h') x = ox + ns[i]!
      else if (k === 'v') y = oy + ns[i]!
      else if (k === 'a') {
        const r = 2 * Math.max(Math.abs(ns[i]!), Math.abs(ns[i + 1]!))
        pon(x, y, r)
        ;[x, y] = [ox + ns[i + 5]!, oy + ns[i + 6]!]
        pon(x, y, r)
      } else {
        if (k === 's' || k === 't') pon((cx = 2 * x - px), (cy = 2 * y - py))
        for (let j = 0; j < n - 2; j += 2) pon((cx = ox + ns[i + j]!), (cy = oy + ns[i + j + 1]!))
        ;[x, y] = [ox + ns[i + n - 2]!, oy + ns[i + n - 1]!]
        if (k === 'm' && i === 0) [ix, iy] = [x, y]
      }
      ;[px, py] = 'csqt'.includes(k) ? [cx, cy] : [x, y]
      pon(x, y)
    }
  }
  const caja = c[0] <= c[2] ? c : null
  if (trazos.size > 20_000) trazos.clear()
  trazos.set(d, caja)
  return caja
}

function simple(t: string): Simple {
  const s: Simple = { clases: [], contiene: [], empieza: [], conClase: false }
  const resto = t.replace(/\[class([*^]?)(?:="?([^"\]]*)"?)?\]|([.#]?)([\w-]+)|\*/g, (todo, op, v, tipo, nombre) => {
    if (op === '*') s.contiene.push(v)
    else if (op === '^') s.empieza.push(v)
    else if (todo.startsWith('[')) s.conClase = true
    else if (tipo === '.') s.clases.push(nombre)
    else if (tipo === '#') s.id = nombre
    else if (nombre) s.tag = nombre
    return ''
  })
  if (resto !== '') throw new Error(`selector ${t}`)
  return s
}

const cumple = (n: Nodo, s: Simple) => {
  const c = atributo(n, 'class') ?? ''
  if (s.tag !== undefined && s.tag !== n.tag) return false
  if (s.id !== undefined && s.id !== atributo(n, 'id')) return false
  if ((s.conClase || s.contiene.length + s.empieza.length + s.clases.length > 0) && c === '') return false
  return s.clases.every(k => ` ${c} `.includes(` ${k} `)) && s.contiene.every(k => c.includes(k)) && s.empieza.every(k => c.startsWith(k))
}

// Reglas que mueven, funden o transforman; las que solo pintan no importan.
function reglasVivas(css: string): { reglas: Regla[]; giran: Set<string> } {
  const giran = new Set<string>()
  const reglas: Regla[] = []
  const lee = (texto: string, siempre: boolean) => {
    for (const [, sel, cuerpo] of texto.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const pares = cuerpo!.split(';').map(d => d.split(':').map(x => x.trim())).filter(d => d[0])
      const vivos = pares.filter(([p, v]) => !PINTURA.test(p!) && !(p === 'animation' && v!.startsWith('none')))
      const hijos = sel!.includes('>')
      if (vivos.length === 0 && !(siempre && pares.length > 0 && !/^\s*\*/.test(sel!)) && !hijos) continue
      const gira = pares.some(([p, v]) => p === 'transform' || (p!.startsWith('animation') && v!.split(/[\s,]+/).some(k => giran.has(k))))
      for (const s of sel!.split(',')) reglas.push({ partes: s.replace(/>/g, ' ').trim().split(/\s+(?![^[]*\])/).map(simple), gira })
    }
  }
  const medias: string[] = []
  const sueltas = css
    .replace(/@keyframes\s*([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, (_, nombre, cuerpo) => {
      if (GIRA.test(cuerpo)) giran.add(nombre)
      return ''
    })
    .replace(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, (_, cuerpo) => (medias.push(cuerpo), ''))
  if (sueltas.includes('@')) throw new Error('regla @')
  lee(sueltas, false)
  for (const m of medias) lee(m, true)
  return { reglas, giran }
}

function arbol(svg: string, desde: number): Nodo {
  const raiz: Nodo = { tag: 'svg', attrs: '', ini: desde, abre: desde, fin: svg.length, padre: null, hijos: [] }
  let n = raiz
  const re = /<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g
  re.lastIndex = desde
  for (let m = re.exec(svg); m; m = re.exec(svg)) {
    if (m[1]) {
      if (n.tag !== m[2]) throw new Error(`cierre ${m[2]}`)
      n.fin = re.lastIndex
      if (n.padre === null) return n
      n = n.padre
      continue
    }
    const hijo: Nodo = { tag: m[2]!, attrs: m[3]!, ini: m.index, abre: re.lastIndex, fin: re.lastIndex, padre: n, hijos: [] }
    n.hijos.push(hijo)
    if (!m[4]) n = hijo
  }
  throw new Error('sin cierre')
}

export function guardarQuietas(svg: string): string {
  try {
    const salida = envolver(svg)
    return salida.length > LARGO_MAX ? svg : salida
  } catch {
    // Algo que este lector no conoce: la escena original siempre es válida.
    return svg
  }
}

export function envolver(svg: string): string {
  const { reglas, giran } = reglasVivas([...svg.matchAll(/<style>([^<]*)<\/style>/g)].map(m => m[1]).join(''))
  const raiz = arbol(svg, svg.indexOf('>') + 1)
  const ids = new Map<string, Nodo>()
  const registra = (n: Nodo) => {
    const id = atributo(n, 'id')
    if (id !== undefined) ids.set(id, n)
    n.hijos.forEach(registra)
  }
  registra(raiz)

  const porUltima = reglas.map(r => ({ ...r, ultima: r.partes.at(-1)! }))
  const cubre = (n: Nodo, partes: Simple[]) => {
    let p = n.padre
    for (let i = partes.length - 2; i >= 0; i--) {
      while (p && !cumple(p, partes[i]!)) p = p.padre
      if (!p) return false
      p = p.padre
    }
    return true
  }
  const vivas = new Map<Nodo, 0 | 1 | 2>()
  // 0: quieto. 1: se mueve o se funde. 2: además gira o escala, y su textura se rehace en cada cuadro.
  const vida = (n: Nodo): 0 | 1 | 2 => {
    const previa = vivas.get(n)
    if (previa !== undefined) return previa
    let v: 0 | 1 | 2 = n.tag === 'text' ? 1 : 0
    for (const r of porUltima) if (v < 2 && (v === 0 || r.gira) && cumple(n, r.ultima) && cubre(n, r.partes)) v = r.gira ? 2 : 1
    for (const d of atributo(n, 'style')?.split(';') ?? []) {
      const p = d.split(':')[0]!.trim()
      if (p === '' || p === 'transform' || p === 'transform-origin' || PINTURA.test(p)) continue
      v = d.split(/[\s,:]+/).some(k => giran.has(k)) ? 2 : v === 0 ? 1 : v
    }
    vivas.set(n, v)
    return v
  }
  const citas = (n: Nodo) => {
    const r = [...n.attrs.matchAll(/url\(#([^)]+)\)/g)].map(m => m[1]!)
    const h = atributo(n, 'href')
    return h === undefined ? r : [...r, h.slice(1)]
  }
  // Una cita sin destino no dibuja nada, igual que en el navegador.
  const citado = (n: Nodo) => ids.get((atributo(n, 'href') ?? '#').slice(1))
  const conVida = new Map<Nodo, boolean>()
  const vivo = (n: Nodo): boolean => {
    const previo = conVida.get(n)
    if (previo !== undefined) return previo
    conVida.set(n, false)
    const v = vida(n) > 0 || n.hijos.some(vivo) || citas(n).some(id => ids.has(id) && vivo(ids.get(id)!))
    conVida.set(n, v)
    return v
  }
  const costos = new Map<Nodo, number>()
  const costo = (n: Nodo): number => {
    const previo = costos.get(n)
    if (previo !== undefined) return previo
    let c = DIBUJA.has(n.tag) ? 1 : 0
    const destino = n.tag === 'use' ? citado(n) : undefined
    if (destino) c += costo(destino)
    if (n.attrs.includes(' filter="') || n.attrs.includes(' mask="')) c += COSTO_FILTRO
    for (const h of n.hijos) if (!APARTE.has(h.tag)) c += costo(h)
    costos.set(n, c)
    return c
  }

  const desenfoca = (n: Nodo): boolean => {
    if (n.attrs.includes(' filter="')) return true
    const destino = n.tag === 'use' ? citado(n) : undefined
    return (destino !== undefined && desenfoca(destino)) || n.hijos.some(h => !APARTE.has(h.tag) && desenfoca(h))
  }

  // En el sistema del padre. `grueso` es el stroke-width heredado; el margen cubre las puntas en inglete.
  const caja = (n: Nodo, grueso: number, trazado: boolean): Caja | null => {
    if (APARTE.has(n.tag)) return null
    const g = numero(n, 'stroke-width', grueso)
    const s = atributo(n, 'stroke')
    const t = s === undefined ? trazado : s !== 'none'
    let c: Caja | null = null
    if (n.tag === 'path') c = cajaTrazo(atributo(n, 'd') ?? '')
    else if (n.tag === 'circle' || n.tag === 'ellipse') {
      const [x, y, r] = [numero(n, 'cx'), numero(n, 'cy'), numero(n, 'r')]
      const [rx, ry] = n.tag === 'circle' ? [r, r] : [numero(n, 'rx', numero(n, 'ry')), numero(n, 'ry', numero(n, 'rx'))]
      c = [x - rx, y - ry, x + rx, y + ry]
    } else if (n.tag === 'rect') c = [numero(n, 'x'), numero(n, 'y'), numero(n, 'x') + numero(n, 'width'), numero(n, 'y') + numero(n, 'height')]
    else if (n.tag === 'line') c = [Math.min(numero(n, 'x1'), numero(n, 'x2')), Math.min(numero(n, 'y1'), numero(n, 'y2')), Math.max(numero(n, 'x1'), numero(n, 'x2')), Math.max(numero(n, 'y1'), numero(n, 'y2'))]
    else if (n.tag === 'use') {
      const destino = citado(n)
      const b = destino ? caja(destino, g, t) : null
      c = b && lleva([1, 0, 0, 1, numero(n, 'x'), numero(n, 'y')], b)
    } else if (n.tag === 'g') for (const h of n.hijos) c = une(c, caja(h, g, t))
    else throw new Error(`etiqueta ${n.tag}`)
    if (c === null) return null
    if (c.some(v => !Number.isFinite(v))) throw new Error(`caja de ${n.tag}`)
    if (t && DIBUJA.has(n.tag)) c = [c[0] - 2 * g, c[1] - 2 * g, c[2] + 2 * g, c[3] + 2 * g]
    const f = /url\(#([^)]+)\)/.exec(atributo(n, 'filter') ?? '')?.[1]
    const filtro = f === undefined ? undefined : ids.get(f)
    if (filtro) {
      const v = (a: string, falta: number) => {
        const x = atributo(filtro, a)
        return x === undefined ? falta : x.endsWith('%') ? Number(x.slice(0, -1)) / 100 : Number(x)
      }
      const [x, y, w, h] = [v('x', -0.1), v('y', -0.1), v('width', 1.2), v('height', 1.2)]
      const [cw, ch] = [c[2] - c[0], c[3] - c[1]]
      c = atributo(filtro, 'filterUnits') === 'userSpaceOnUse' ? [x, y, x + w, y + h] : [c[0] + Math.min(x, 0) * cw, c[1] + Math.min(y, 0) * ch, c[0] + Math.max(x + w, 1) * cw, c[1] + Math.max(y + h, 1) * ch]
    }
    return lleva(propia(n), c)
  }

  const heredado = (n: Nodo | null, a: string): string | undefined => (n === null ? undefined : (atributo(n, a) ?? heredado(n.padre, a)))
  const tramos: Tramo[] = []
  const recorre = (n: Nodo, m: Matriz, fijo: boolean) => {
    let nodos: Nodo[] = []
    const cierra = () => {
      const total = nodos.reduce((a, h) => a + (APARTE.has(h.tag) ? 0 : costo(h)), 0)
      if ((total >= MIN_DIBUJOS || nodos.some(h => !APARTE.has(h.tag) && desenfoca(h))) && inversa(m) !== null) {
        const grueso = Number(heredado(n, 'stroke-width') ?? 1)
        const trazado = (heredado(n, 'stroke') ?? 'none') !== 'none'
        const local = nodos.reduce<Caja | null>((a, h) => une(a, caja(h, grueso, trazado)), null)
        let c = local && lleva(m, local)
        if (c && fijo) c = [Math.max(c[0], 0), Math.max(c[1], 0), Math.min(c[2], 1600), Math.min(c[3], 1000)]
        if (c) c = [Math.floor(c[0] / GRILLA) * GRILLA, Math.floor(c[1] / GRILLA) * GRILLA, Math.ceil(c[2] / GRILLA) * GRILLA, Math.ceil(c[3] / GRILLA) * GRILLA]
        if (c && c[2] > c[0] && c[3] > c[1]) tramos.push({ nodos, caja: c, m, costo: total })
      }
      nodos = []
    }
    for (const h of n.hijos) {
      if (h.tag !== 'style' && !vivo(h)) {
        nodos.push(h)
        continue
      }
      cierra()
      if (h.tag !== 'g' || vida(h) === 2 || (atributo(h, 'class') ?? '').split(' ').includes('ind')) continue
      recorre(h, vida(h) === 0 ? por(m, propia(h)) : m, fijo && vida(h) === 0)
    }
    cierra()
  }
  recorre(raiz, I, true)

  const area = ({ caja: c }: Tramo) => (c[2] - c[0]) * (c[3] - c[1])
  let libre = AREA_TOTAL
  let caben = LARGO_COMODO - svg.length
  const suma = (t: Tramo) => LARGO_PATRON[area(t) > AREA_TESELA ? 1 : 0]
  const elegidos = tramos
    .sort((a, b) => b.costo / (area(b) + 2e4) - a.costo / (area(a) + 2e4))
    .filter(t => area(t) <= AREA_MAX && area(t) <= libre && suma(t) <= caben && (libre -= area(t)) >= 0 && (caben -= suma(t)) >= 0)
    .sort((a, b) => a.nodos[0]!.ini - b.nodos[0]!.ini)

  let salida = ''
  const partidos: number[] = []
  let pos = 0
  elegidos.forEach(({ nodos, caja: c, m }, i) => {
    const [ini, fin] = [nodos[0]!.ini, nodos.at(-1)!.fin]
    const cuerpo = svg.slice(ini, fin)
    const red = (v: number) => String(+v.toFixed(5))
    const quieto = m.every((v, k) => Math.abs(v - I[k]!) < 1e-9)
    // La tesela va en unidades de la escena aunque el grupo esté trasladado o girado: así cae en píxeles enteros.
    const vuelta = quieto ? '' : `matrix(${inversa(m)!.map(red).join(' ')})`
    const suelta = nodos[0]!.padre === raiz ? '' : ' fill-opacity="1" stroke="none"'
    const tesela = (k: string, dentro: string, x0: number, x1: number, r0: number, r1: number) => {
      const lado = `x="${x0}" y="${c[1]}" width="${x1 - x0 - 0.01}" height="${c[3] - c[1] - 0.01}"`
      return (
        `<pattern id="${k}" patternUnits="userSpaceOnUse" ${lado} viewBox="${x0} ${c[1]} ${x1 - x0 - 0.01} ${c[3] - c[1] - 0.01}">${dentro}</pattern>` +
        `<rect x="${r0}" y="${c[1]}" width="${r1 - r0}" height="${c[3] - c[1]}" fill="url(#${k})"${suelta}${quieto ? '' : ` transform="${vuelta}"`}${r0 === c[0] && r1 === c[2] ? '' : ' shape-rendering="crispEdges"'}/>`
      )
    }
    const dentro = quieto ? cuerpo : `<g transform="matrix(${m.map(red).join(' ')})">${cuerpo}</g>`
    let html = tesela(`qt${i}`, dentro, c[0], c[2], c[0], c[2])
    if ((c[2] - c[0]) * (c[3] - c[1]) > AREA_TESELA) {
      partidos.push(i)
      const medio = Math.round((c[0] + c[2]) / 2 / GRILLA) * GRILLA
      const copia = `<use href="#qg${i}"/>`
      html =
        `<g id="qe${i}">${tesela(`qt${i}`, `<g id="qg${i}">${dentro}</g>`, c[0], c[2], c[0], c[2])}</g>` +
        `<g id="qm${i}">${tesela(`qu${i}`, copia, c[0], medio + GRILLA, c[0], medio)}${tesela(`qv${i}`, copia, medio - GRILLA, c[2], medio, c[2])}</g>`
    }
    salida += svg.slice(pos, ini) + html
    pos = fin
  })
  salida += svg.slice(pos)
  if (partidos.length === 0) return salida
  const lista = (k: string) => partidos.map(i => `#${k}${i}`).join()
  return salida.replace('</style>', `${lista('qe')}{display:none}${CABE_ENTERA}{${lista('qe')}{display:inline}${lista('qm')}{display:none}}</style>`)
}
