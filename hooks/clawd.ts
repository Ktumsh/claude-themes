import { enCurso, transcurrido, type Estado } from './comun.ts'

export type P = [number, number]

// Geometría del Clawd oficial (el SVG "Clawd stirs a steaming pot" de Claude Code): cuerpo 13x8, brazos de 2 celdas, patas de 1x2.
const COLOR = '#d77757'
const OSCURO = '#141414'

export const CLAWD_DEFS =
  `<path id="kb" d="M2 0h13v4h2v2h-2v2H2V6H0V4h2z" fill="${COLOR}"/>` +
  `<path id="k1" d="M2 8h1v2H2zm2 0h1v2H4zm8 0h1v2h-1zm2 0h1v2h-1z" fill="${COLOR}"/>` +
  `<path id="k2" d="M3 8h1v2H3zm2 0h1v2H5zm6 0h1v2h-1zm2 0h1v2h-1z" fill="${COLOR}"/>` +
  `<path id="ko" d="M4 2h1v2H4zm8 0h1v2h-1z" fill="${OSCURO}"/>` +
  `<path id="kt" d="M-1 0h11v2H-1z" fill="#5e3a20"/><ellipse id="ksh" cx="8.5" cy="10" rx="9" ry="1.3" fill="#060a1673"/>`
export const DEFS_SUENO = `<path id="kc" d="M4 3.4h1v.6H4zm8 0h1v.6h-1z" fill="${OSCURO}"/><path id="kz" d="M0 0h3v1H2v1H1v1h2v1H0V3h1V2h1V1H0z" fill="#f2f6ff"/>`
export const DEFS_FIESTA = `<path id="ks" d="M1 0h1v1h1v1H2v1H1V2H0V1h1z" fill="#ffd27a"/>`

export const CLAWD_CSS = `.kw1,.kw2{animation:kw .5s steps(1) infinite}.kw2{animation-delay:-.25s}@keyframes kw{0%{opacity:1}50%{opacity:0}}`
export const CSS_RESPIRA = `.kr{animation:kr 3.2s ease-in-out infinite alternate}@keyframes kr{to{transform:scale(1.02,.96)}}`
export const CSS_SUENO = `.kzz{animation:kzz 3s linear infinite}@keyframes kzz{0%{opacity:0;transform:translate(0,0)}25%{opacity:.85}100%{opacity:0;transform:translate(5px,-12px)}}`
export const CSS_ESPERA = `.kb3{animation:kb3 1.4s ease-in-out infinite alternate}@keyframes kb3{from{opacity:.35}to{opacity:1}}`

export type Ojos = 'abiertos' | 'cerrados'

const patasQuietas = '<use href="#k1"/>'
const patasAndando = (vueltas = 'infinite') =>
  `<use class="kw1" href="#k1" style="animation-iteration-count:${vueltas}"/><use class="kw2" href="#k2" opacity="0" style="animation-iteration-count:${vueltas}"/>`

// Sprite de 17x10 celdas con los pies en (8.5, 10): `mira` corre los ojos una celda (negativo = izquierda).
export function sprite({ ojos = 'abiertos', mira = 0, anda = false as boolean | number, sentado = false, carga = false } = {}) {
  const patas = sentado ? '' : anda === false ? patasQuietas : patasAndando(anda === true ? 'infinite' : String(Math.max(1, Math.ceil(anda / 0.5))))
  const ojo = `<use href="#${ojos === 'cerrados' ? 'kc' : 'ko'}"${mira ? ` x="${mira}"` : ''}/>`
  const tronco = `<use href="#kt" x="4" y="-2"/>`
  return `${patas}<g${sentado ? ' transform="translate(0 1)"' : ''}><use href="#kb"/>${ojo}${carga ? tronco : ''}</g>`
}

export const sombra = () => '<use href="#ksh"/>'

export const zetas = (desfase = 0) =>
  [0, 1].map(i => `<g transform="translate(${14 + i * 2} ${-4 - i * 3})"><g class="kzz" style="animation-delay:${(desfase - i * 1.5).toFixed(2)}s"><use href="#kz" class="kz" transform="scale(${1.4 + i * 0.3})"/></g></g>`).join('')

// Recorrido en bucle con paradas: [fracción del ciclo, x, y, mira]. Keyframes de posición, mirada y patas (solo pisan al desplazarse).
export function recorrido(nombre: string, puntos: [number, number, number, number][], dur: number) {
  const [x0, y0] = [puntos[0]![1], puntos[0]![2]]
  const pos = puntos.map(([t, x, y]) => `${+(t * 100).toFixed(1)}%{transform:translate(${x - x0}px,${y - y0}px)}`).join('')
  const ojos = puntos
    .filter((p, i) => i === 0 || p[3] !== puntos[i - 1]![3])
    .map(([t, , , m]) => `${+(t * 100).toFixed(1)}%{transform:translateX(${String(m).replace('0.', '.')}px)}`)
    .join('')
  const anda = puntos
    .map(([t, x, y], i) => [t, i + 1 < puntos.length && (puntos[i + 1]![1] !== x || puntos[i + 1]![2] !== y) ? 1 : 0] as const)
    .filter((p, i, a) => i === 0 || p[1] !== a[i - 1]![1])
  const patas = (v: (a: number) => number) => anda.map(([t, a]) => `${+(t * 100).toFixed(1)}%{opacity:${v(a)}}`).join('')
  const lugar = (f: number): P => {
    const k = puntos.findIndex(p => p[0] > f)
    const b = puntos[k < 0 ? puntos.length - 1 : k]!
    const a = puntos[k <= 0 ? 0 : k - 1]!
    const u = b[0] === a[0] ? 0 : (f - a[0]) / (b[0] - a[0])
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
  }
  const css =
    `.${nombre}{animation:${nombre} ${dur}s linear infinite}@keyframes ${nombre}{${pos}}` +
    `.${nombre}o{animation:${nombre}o ${dur}s steps(1) infinite}@keyframes ${nombre}o{${ojos}}` +
    `.${nombre}q,.${nombre}m{animation:${nombre}q ${dur}s steps(1) infinite}.${nombre}m{animation-name:${nombre}m}@keyframes ${nombre}q{${patas(a => 1 - a)}}@keyframes ${nombre}m{${patas(a => a)}}`
  return { css, lugar }
}

// Fase del bucle de tarea: anclada a cuando empezó, para que arranque siempre desde el lugar de reposo.
export const retrasoTarea = (s: Estado, ahoraMs: number) => `-${+(transcurrido(s.tareaMs, ahoraMs) / 1000).toFixed(2)}s`
export const faseAlParar = (s: Estado, dur: number) => (((s.tareaMs - s.tareaAntes) / 1000 / dur) % 1 + 1) % 1

export const VELOCIDAD = 70

// Retardo anclado al reloj: un bucle de `ciclo` s queda en la misma fase aunque la escena se redibuje.
export const enFase = (ahoraMs: number, ciclo: number, extra = 0) => `-${((ahoraMs / 1000 + extra) % ciclo).toFixed(2)}s`
const CICLOS: [string, number, number?][] = [['kw1', 0.5], ['kw2', 0.5, 0.25], ['kr', 6.4], ['kb3', 2.8], ['kro', 2.6], ['kp', 2.6]]
export const fasesClawd = (ahoraMs: number) => CICLOS.map(([c, ciclo, extra]) => `svg .${c}{animation-delay:${enFase(ahoraMs, ciclo, extra)}}`).join('')

export const CHISPAS_K = [[-26, -18], [-12, -30], [6, -34], [22, -24], [30, -8]] as const
export const CSS_AYUDA = `.kay{animation:kay 1.6s ease-in-out infinite}@keyframes kay{0%,100%{transform:none}18%{transform:scale(1.06,.9)}40%{transform:translateY(-7px) rotate(-6deg) scale(.97,1.04)}58%{transform:translateY(-1px) rotate(-8deg)}72%{transform:scale(1.05,.92)}86%{transform:translateY(-2px)}}`
export const GLOBO = `<g transform="translate(-6 -6)"><path d="M0 0h7v3H5v1H4V3H0z" fill="#e9eefb" fill-opacity=".9"/><path d="M1 1h1v1H1zm2 0h1v1H3zm2 0h1v1H5z" class="kb3" fill="#3a4466"/></g>`

export const CSS_TROPIEZO =
  `.kxr{animation:kxr 2.6s 1 both}@keyframes kxr{0%{transform:none}8%{transform:rotate(-14deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}20%{transform:translate(-16px,0) rotate(-82deg)}62%{transform:translate(-16px,0) rotate(-82deg);animation-timing-function:ease-out}76%{transform:translate(-6px,-8px) rotate(-18deg)}88%,100%{transform:none}}` +
  `.kxp{opacity:0;animation:kxp 1.4s ease-out 1 both}@keyframes kxp{0%{opacity:0;transform:scale(.3)}12%{opacity:.9}100%{opacity:0;transform:translate(var(--x),-14px) scale(1.4)}}`
export const CSS_FIESTA =
  `.kxh{animation:kxh 1.8s 1 both}@keyframes kxh{0%,32%,64%{transform:translateY(0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}16%,48%,80%{transform:translateY(-16px);animation-timing-function:cubic-bezier(.6,0,.8,.3)}96%,100%{transform:none}}` +
  `.kxs{opacity:0;animation:kxs .9s ease-out 1 both}@keyframes kxs{0%{opacity:0;transform:translate(0,0) scale(.4)}25%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1)}}`

export const escala = (u: number, html: string) => `<g transform="scale(${u})translate(-8.5-10)">${html}</g>`
export const figura = ([x, y]: P, dentro: string, clase = '') => `<g${clase ? ` class="${clase}"` : ''} style="transform:translate(${x}px,${y}px)">${dentro}</g>`

// Un caminante de una sola pasada entre dos puntos: estático en el destino, la animación pone el origen.
export function paseo(nombre: string, desde: P, hasta: P, desdeMs: number, ahoraMs: number, retardo = 0) {
  const dur = Math.max(0.3, Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]) / VELOCIDAD)
  const t = transcurrido(desdeMs, ahoraMs) / 1000 - retardo
  const vivo = enCurso(desdeMs, ahoraMs, (dur + retardo) * 1000)
  const css = vivo
    ? `.${nombre}{animation:${nombre} ${dur.toFixed(2)}s linear ${(-t).toFixed(3)}s 1 both}@keyframes ${nombre}{from{transform:translate(${desde[0].toFixed(1)}px,${desde[1].toFixed(1)}px)}to{transform:translate(${hasta[0]}px,${hasta[1]}px)}}`
    : ''
  return { vivo, css, restante: Math.max(0, dur - t), dur }
}
