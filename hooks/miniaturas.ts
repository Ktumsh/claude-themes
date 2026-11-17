import { azar } from './comun.ts'

type Parada = [number, string, number?]

const paradas = (p: Parada[]) => p.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')

// ponytail: cada miniatura cabe en ~2 KB; el panel no dibuja las escenas completas
function lienzo(id: string, cielo: Parada[], dibujo: (d: (n: string) => string, u: (n: string) => string) => [string, string]) {
  const d = (n: string) => `${id}-${n}`
  const u = (n: string) => `url(#${d(n)})`
  const [defs, cuerpo] = dibujo(d, u)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 110" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${d('cielo')}" x1="0" y1="0" x2="0" y2="1">${paradas(cielo)}</linearGradient>${defs}</defs><rect width="300" height="110" fill="${u('cielo')}"/>${cuerpo}</svg>`
}

const lg = (id: string, p: Parada[], horizontal = false) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">${paradas(p)}</linearGradient>`
const rg = (id: string, color: string, a = 1) => `<radialGradient id="${id}">${paradas([[0, color, a], [1, color, 0]])}</radialGradient>`
const halo = (u: string, cx: number, cy: number, rx: number, ry = rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${u}"/>`

function estrellas(semilla: number, n: number, yMax: number, a = 0.8) {
  const { n: entre } = azar(semilla)
  return Array.from({ length: n }, () => `<circle cx="${entre(4, 296)}" cy="${entre(3, yMax)}" r="${entre(0.35, 0.9)}" fill="#fff" fill-opacity="${(a * entre(0.4, 1)).toFixed(2)}"/>`).join('')
}

function abeto(semilla: number, x: number, base: number, h: number, color: string, nieve: string) {
  const { n } = azar(semilla)
  const f1 = (v: number) => v.toFixed(1)
  let ramas = ''
  let copos = ''
  for (let k = 0; k < 5; k++) {
    const f = k / 5
    const y = base - h * (0.12 + f * 0.78) + n(-0.8, 0.8)
    const ancho = h * 0.3 * (1 - f) + n(0.4, 1.4)
    const izq = ancho * n(0.75, 1.1)
    const der = ancho * n(0.75, 1.1)
    const caida = h * 0.08 * (1 - f * 0.5)
    const alto = h * 0.2
    ramas += `M${x} ${f1(y - alto)}Q${f1(x + der * 0.5)} ${f1(y - alto * 0.4)} ${f1(x + der)} ${f1(y + caida * 0.4)}Q${f1(x + der * 0.5)} ${f1(y - caida * 0.3)} ${x} ${f1(y + caida * 0.2)}Q${f1(x - izq * 0.5)} ${f1(y - caida * 0.2)} ${f1(x - izq)} ${f1(y + caida * 0.5)}Q${f1(x - izq * 0.5)} ${f1(y - alto * 0.4)} ${x} ${f1(y - alto)}Z`
    if (n(0, 1) > 0.3) {
      const lado = n(0, 1) > 0.5 ? 1 : -1
      const ext = (lado > 0 ? der : izq) * n(0.45, 0.8)
      copos += `<path d="M${x} ${f1(y - alto * 0.85)}Q${f1(x + lado * ext * 0.6)} ${f1(y - alto * 0.55)} ${f1(x + lado * ext)} ${f1(y - alto * 0.05)}Q${f1(x + lado * ext * 0.5)} ${f1(y - alto * 0.3)} ${x} ${f1(y - alto * 0.5)}Z" fill="${nieve}" fill-opacity="${n(0.7, 0.95)}"/>`
    }
  }
  return `<rect x="${f1(x - 0.6)}" y="${f1(base - h * 0.14)}" width="1.2" height="${f1(h * 0.14 + 1)}" fill="${color}"/><path d="${ramas}" fill="${color}"/>${copos}`
}

export const MINIATURAS: Record<string, string> = {
  cordillera: lienzo('cordillera', [[0, '#060a16'], [1, '#1f2c4c']], (d, u) => [
    rg(d('luna'), '#dfe8ff', 0.45) + lg(d('nieve'), [[0, '#f2f6ff'], [0.45, '#d4def0', 0.85], [1, '#8a9cc0', 0]]) + lg(d('bruma'), [[0, '#2c3b5e', 0], [1, '#0a0f1e', 0.75]]),
    estrellas(11, 26, 50) + halo(u('luna'), 238, 22, 30) + '<circle cx="238" cy="22" r="5" fill="#eef2ff"/>' +
      '<path d="M0 72L36 54L66 64L104 42L146 60L188 46L226 62L268 44L300 56V110H0Z" fill="#2b3a5c"/>' +
      '<path d="M54 110L138 26Q143 23 148 28L164 44L178 36Q182 34 186 38L262 110Z" fill="#141c32"/>' +
      `<path d="M138 26Q143 23 148 28L164 44L178 36Q182 34 186 38L200 54Q186 50 176 54Q166 48 156 56Q146 50 136 54Q130 48 120 54Z" fill="${u('nieve')}"/>` +
      `<rect y="56" width="300" height="54" fill="${u('bruma')}"/>` + '<path d="M0 98Q70 86 130 95T300 92V110H0Z" fill="#060912"/>' +
      '<circle cx="214" cy="93" r="5" fill="#ffcf7a" fill-opacity=".18"/><rect x="212.8" y="92" width="2.4" height="2" fill="#ffd58a"/>',
  ]),

  atacama: lienzo('atacama', [[0, '#050409'], [0.75, '#20141c'], [1, '#3a2228']], (d, u) => [
    rg(d('via'), '#f3dccb', 0.32) + rg(d('nucleo'), '#ffe9d2', 0.3) + lg(d('salar'), [[0, '#3c2a2c'], [1, '#140d10']]) +
      lg(d('laguna'), [[0, '#5a4660', 0.8], [1, '#2a1c28', 0.2]]) + lg(d('laser'), [[0, '#ffb070', 0], [1, '#ffb070', 0.75]]),
    estrellas(23, 50, 70) + `<g transform="rotate(-24 150 40)">${halo(u('via'), 150, 40, 150, 16)}${halo(u('nucleo'), 165, 40, 60, 6)}</g>` +
      '<path d="M0 79L24 68L44 74L78 60L104 72L132 66L160 76L196 70L300 77V110H0Z" fill="#26171c"/>' +
      `<rect y="78" width="300" height="32" fill="${u('salar')}"/><ellipse cx="160" cy="88" rx="76" ry="5" fill="${u('laguna')}"/>` +
      '<path d="M206 79Q236 64 270 79Z" fill="#100a0c"/><path d="M231 70a7 7 0 0 1 14 0Z" fill="#0b0608"/>' +
      `<path d="M237.5 64L196 0H199.4L238.5 64Z" fill="${u('laser')}"/>`,
  ]),

  aurora: lienzo('aurora', [[0, '#02070c'], [1, '#0d2431']], (d, u) => [
    lg(d('cortina'), [[0, '#7f6cff', 0], [0.3, '#5fe0b0', 0.5], [0.75, '#5fe0b0', 0.22], [1, '#5fe0b0', 0]]) +
      lg(d('loma'), [[0, '#b7cad6'], [1, '#4b6474']]) + rg(d('luz'), '#ffcf7a', 0.4) + lg(d('borde'), [[0, '#fff', 0], [0.2, '#fff'], [0.8, '#fff'], [1, '#fff', 0]], true) +
      `<mask id="${d('m')}"><rect width="300" height="110" fill="${u('borde')}"/></mask>`,
    estrellas(5, 30, 60) +
      `<g mask="${u('m')}"><path d="M0 14C70 26 110 6 160 20S240 8 300 18V62C240 52 200 70 156 58S70 60 0 52Z" fill="${u('cortina')}"/>` +
      `<path d="M40 4C100 14 150 0 230 10V46C160 40 120 52 40 42Z" fill="${u('cortina')}" opacity=".7"/></g>` +
      `<path d="M0 82Q70 62 150 78T300 70V110H0Z" fill="${u('loma')}"/>` + '<path d="M0 96Q90 86 180 96T300 92V110H0Z" fill="#0a161d"/>' +
      halo(u('luz'), 206, 86, 12) + '<path d="M198 92V85L206 79L214 85V92Z" fill="#071016"/><rect x="204.6" y="86" width="2.8" height="2.4" fill="#ffd58a"/>',
  ]),

  galaxia: lienzo('galaxia', [[0, '#03020a'], [1, '#140d28']], (d, u) => [
    rg(d('disco'), '#8a6cd8', 0.4) + rg(d('brazo'), '#c7b2ff', 0.5) + rg(d('nucleo'), '#fff1dc', 1) + rg(d('nebulosa'), '#ff7ab6', 0.3),
    estrellas(41, 60, 106) + halo(u('nebulosa'), 56, 82, 46, 22) +
      `<g transform="rotate(-18 150 54)">${halo(u('disco'), 150, 54, 128, 28)}${halo(u('brazo'), 150, 54, 74, 14)}` +
      '<path d="M150 54C186 34 244 38 262 58C238 48 196 46 150 58Z" fill="#b48cff" fill-opacity=".28"/>' +
      '<path d="M150 54C114 74 56 70 38 50C62 60 104 62 150 50Z" fill="#b48cff" fill-opacity=".28"/>' +
      `${halo(u('nucleo'), 150, 54, 16, 9)}</g>`,
  ]),

  oceano: lienzo('oceano', [[0, '#040b16'], [1, '#14344e']], (d, u) => [
    lg(d('mar'), [[0, '#0e2e48'], [1, '#030c16']]) + lg(d('haz'), [[0, '#fff2c4', 0.4], [1, '#fff2c4', 0]], true) + rg(d('boya'), '#ff6b5a', 0.6) + rg(d('plancton'), '#4fb8f0', 0.7),
    estrellas(7, 22, 60) + `<rect y="72" width="300" height="38" fill="${u('mar')}"/>` + '<rect y="72" width="300" height=".8" fill="#6f9fc4" fill-opacity=".35"/>' +
      `<path d="M28 31L300 14V44Z" fill="${u('haz')}"/>` +
      '<path d="M0 52L18 46L40 50L56 62L70 110H0Z" fill="#050a10"/><path d="M23 47.5L25 32H31L33 47.5Z" fill="#101c28"/>' +
      '<rect x="24.5" y="28.5" width="7" height="3.5" fill="#1a2836"/><circle cx="28" cy="30.4" r="1.6" fill="#fff4cc"/>' +
      halo(u('boya'), 214, 80, 6) + '<circle cx="214" cy="80" r=".9" fill="#ff8a7a"/>' +
      [[120, 94], [138, 99], [160, 92], [182, 101], [204, 96], [96, 100]].map(([x, y]) => halo(u('plancton'), x!, y!, 2.6)).join(''),
  ]),

  neon: lienzo('neon', [[0, '#07040e'], [1, '#2c1238']], (d, u) => {
    const { n } = azar(9)
    const atras = [[0, 40], [22, 30], [48, 46], [70, 22], [100, 36], [126, 18], [150, 34], [178, 26], [206, 42], [230, 20], [258, 34], [280, 28]]
    const frente = [[0, 62, 30], [34, 50, 26], [64, 66, 22], [92, 44, 30], [128, 58, 24], [158, 40, 28], [192, 60, 22], [220, 48, 30], [256, 64, 24], [282, 54, 18]]
    let ventanas = ''
    for (const [x, y, w] of frente) for (let vy = y! + 5; vy < 96; vy += 7) for (let vx = x! + 3; vx < x! + w! - 3; vx += 6)
      if (n(0, 1) > 0.72) ventanas += `<rect x="${vx}" y="${vy}" width="2" height="2.6" fill="${n(0, 1) > 0.8 ? '#ff7ac8' : '#ffd8a8'}" fill-opacity="${n(0.4, 0.9)}"/>`
    return [
      rg(d('rosa'), '#ff4fb4', 0.6) + rg(d('cian'), '#4fe0ff', 0.55) + lg(d('calle'), [[0, '#ff4fb4', 0.25], [1, '#0a0510', 0]]),
      atras.map(([x, y]) => `<rect x="${x}" y="${y! + 14}" width="26" height="${96 - y!}" fill="#1c1030"/>`).join('') +
        frente.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w! - 2}" height="${100 - y!}" fill="#0b0613"/>`).join('') + ventanas +
        halo(u('rosa'), 107, 52, 20, 8) + '<rect x="96" y="51" width="22" height="2.2" rx="1.1" fill="#ff7ac8"/>' +
        halo(u('cian'), 234, 56, 16, 7) + '<rect x="226" y="55" width="16" height="2" rx="1" fill="#8ff0ff"/>' +
        `<rect y="98" width="300" height="12" fill="${u('calle')}"/>`,
    ]
  }),

  volcan: lienzo('volcan', [[0, '#080505'], [0.7, '#2a0f0c'], [1, '#4a1a10']], (d, u) => [
    rg(d('crater'), '#ff7a3d', 0.75) + rg(d('ceniza'), '#1e1414', 0.95) + lg(d('lava'), [[0, '#ffc070'], [1, '#ff4a1a', 0.35]]) + rg(d('pueblo'), '#ffb46a', 0.5),
    estrellas(3, 14, 30, 0.5) + halo(u('ceniza'), 150, 22, 70, 22) + halo(u('ceniza'), 120, 14, 50, 14) + halo(u('ceniza'), 186, 12, 46, 12) +
      halo(u('crater'), 150, 42, 44, 20) + '<path d="M14 110L128 44Q150 40 172 44L286 110Z" fill="#150b0a"/>' +
      `<path d="M145 43Q136 60 122 80Q114 94 106 110H111Q120 94 128 80Q144 60 151 43Z" fill="${u('lava')}"/>` +
      `<path d="M156 43Q168 58 180 72Q188 82 194 92Q190 84 176 74Q162 60 153 43Z" fill="${u('lava')}" opacity=".8"/>` +
      '<path d="M0 100Q150 94 300 100V110H0Z" fill="#0a0505"/>' + [[40, 101], [52, 100], [244, 100], [258, 101], [270, 100]].map(([x, y]) => halo(u('pueblo'), x!, y!, 3)).join(''),
  ]),

  tormenta: lienzo('tormenta', [[0, '#05070c'], [1, '#1d2533']], (d, u) => {
    const { n } = azar(17)
    const lluvia = Array.from({ length: 40 }, () => {
      const x = n(0, 310)
      const y = n(20, 90)
      return `<path d="M${x} ${y}l-3 12h.6l3-12Z" fill="#9fb4d6" fill-opacity="${n(0.12, 0.3)}"/>`
    }).join('')
    return [
      lg(d('nube'), [[0, '#090c12'], [0.7, '#1a2130'], [1, '#232c3e']]) + rg(d('fulgor'), '#b7c8ff', 0.45) + rg(d('ventana'), '#ffcf7a', 0.45),
      `<path d="M0 0H300V30Q286 40 266 34Q246 44 222 36Q198 48 172 38Q148 50 120 40Q96 48 72 38Q46 46 24 36Q10 42 0 36Z" fill="${u('nube')}"/>` + halo(u('fulgor'), 110, 24, 56, 20) + lluvia +
        '<path d="M206 36L198 58H205L196 84L214 54H206L214 36Z" fill="#eef3ff"/>' + halo(u('fulgor'), 205, 60, 22, 30) +
        '<path d="M0 86Q100 78 200 86T300 84V110H0Z" fill="#090c11"/>' +
        '<path d="M52 86V78L62 72L72 78V86Z" fill="#06080c"/>' + halo(u('ventana'), 62, 81, 7) + '<rect x="60.6" y="80" width="2.8" height="2.4" fill="#ffd58a"/>' +
        '<path d="M240 86L242.5 62H245.5L248 86Z" fill="#06080c"/><g transform="translate(244 62)" fill="#06080c">' +
        [0, 90, 180, 270].map(a => `<rect x="-.8" y="-14" width="1.6" height="14" transform="rotate(${a + 20})"/>`).join('') + '</g>',
    ]
  }),

  nevada: lienzo('nevada', [[0, '#090f1e'], [1, '#22304c']], (d, u) => [
    lg(d('suelo'), [[0, '#e4ecf8'], [1, '#8c9eba']]) + rg(d('fuego'), '#ffa04a', 0.6) + lg(d('cumbre'), [[0, '#c9d6ea'], [1, '#3c4e70']]),
    estrellas(29, 24, 40) + `<path d="M0 66L50 38L84 52L128 30L176 54L222 36L268 54L300 46V110H0Z" fill="${u('cumbre')}"/>` +
      '<path d="M0 74Q80 62 160 72T300 66V110H0Z" fill="#33445f"/>' +
      `<path d="M0 88Q80 78 160 86T300 82V110H0Z" fill="${u('suelo')}"/>` +
      [[30, 86, 30], [52, 89, 22], [244, 85, 34], [268, 87, 26], [222, 89, 18], [88, 87, 14]].map(([x, b, h], k) => abeto(k + 3, x!, b!, h!, '#0c1a22', '#dfe8f4')).join('') +
      halo(u('fuego'), 150, 94, 18, 10) + '<path d="M147 96Q150 86 153 96Z" fill="#ffc46a"/>' +
      estrellas(31, 18, 100, 0.6),
  ]),

  bosque: lienzo('bosque', [[0, '#040806'], [1, '#10201a']], (d, u) => {
    const { n } = azar(13)
    return [
      lg(d('niebla'), [[0, '#a9c4b0', 0], [0.5, '#a9c4b0', 0.22], [1, '#a9c4b0', 0]]) + rg(d('luciernaga'), '#d8ff7a', 0.75),
      '<path d="M0 64Q12 46 24 58Q36 40 50 56Q62 42 76 58Q90 44 104 60Q118 40 134 58Q148 46 162 60Q176 42 192 58Q206 44 220 60Q236 40 252 58Q266 46 280 58Q290 48 300 56V110H0Z" fill="#11221a"/>' +
        `<rect y="48" width="300" height="40" fill="${u('niebla')}"/>` +
        [[18, 6], [64, 4], [112, 7], [198, 5], [246, 8], [284, 4]].map(([x, w]) => `<rect x="${x}" y="0" width="${w}" height="110" fill="#050907"/>`).join('') +
        '<path d="M0 96Q80 88 150 96T300 94V110H0Z" fill="#040705"/>' +
        Array.from({ length: 10 }, () => halo(u('luciernaga'), n(30, 280), n(40, 96), 2.8)).join(''),
    ]
  }),

  faro: lienzo('faro', [[0, '#040b14'], [1, '#183048']], (d, u) => [
    lg(d('mar'), [[0, '#0d2436'], [1, '#040c14']]) + lg(d('haz'), [[0, '#f2c46b', 0], [1, '#f2c46b', 0.42]], true) + rg(d('lampara'), '#ffe2a0', 0.8) + rg(d('espuma'), '#e6f0f8', 0.35),
    estrellas(19, 24, 50) + `<rect y="74" width="300" height="36" fill="${u('mar')}"/>` + `<path d="M0 22V54L241 39Z" fill="${u('haz')}"/>` +
      '<path d="M190 110L204 82L222 76L240 79L262 70L300 76V110Z" fill="#05090e"/>' + halo(u('espuma'), 200, 84, 22, 6) +
      '<path d="M236 74L238.5 42H243.5L246 74Z" fill="#c9d1da"/><path d="M236.9 63H245.1L245.6 69H236.4Z" fill="#a34a40"/><path d="M237.7 52H244.3L244.6 57H237.4Z" fill="#a34a40"/>' +
      '<rect x="237" y="36" width="8" height="6" fill="#1a2430"/><path d="M236 36L241 31L246 36Z" fill="#1a2430"/>' + halo(u('lampara'), 241, 39, 9) +
      '<path d="M252 76V70L258 66L264 70V76Z" fill="#0c141c"/><rect x="256.8" y="71" width="2.4" height="2" fill="#ffd58a"/>',
  ]),

  luna: lienzo('luna', [[0, '#050916'], [1, '#1b2644']], (d, u) => [
    rg(d('halo'), '#d8e2ff', 0.3) + rg(d('luna'), '#fbf8ee', 1) + lg(d('nube'), [[0, '#46507a', 0.9], [1, '#1c2440', 0]]) + lg(d('lago'), [[0, '#121c36'], [1, '#05080f']]),
    estrellas(37, 30, 70) + halo(u('halo'), 150, 32, 52) + '<circle cx="150" cy="32" r="12" fill="#f2efe4"/>' +
      `<path d="M60 50Q72 40 88 44Q100 34 118 40Q134 32 150 42Q166 38 176 48Q170 54 60 54Z" fill="${u('nube')}"/>` +
      `<path d="M180 26Q192 18 206 22Q218 14 234 20Q250 18 258 28Q240 32 180 30Z" fill="${u('nube')}"/>` +
      `<rect y="76" width="300" height="34" fill="${u('lago')}"/>` + [[78, 9], [82, 7], [86, 8], [90, 5], [95, 6], [100, 3.5], [105, 4], [110, 2]].map(([y, w]) => `<rect x="${150 - w!}" y="${y}" width="${2 * w!}" height=".8" rx=".4" fill="#f4f2ea" fill-opacity="${(0.55 - (y! - 78) * 0.012).toFixed(2)}"/>`).join('') +
      '<path d="M0 76Q30 70 60 75T120 76H0Z" fill="#070b16"/><path d="M200 76Q240 68 300 72V76Z" fill="#070b16"/>' +
      [[90, 92], [104, 98], [210, 94], [226, 100]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="1.2" fill="#2c4a3a"/><ellipse cx="${x}" cy="${y! - 0.8}" rx="1.4" ry="1" fill="#f0b8d0"/>`).join(''),
  ]),

  ocaso: lienzo('ocaso', [[0, '#2a1030'], [0.55, '#b4462e'], [1, '#ffb070']], (d, u) => [
    rg(d('sol'), '#ffd59a', 0.7),
    halo(u('sol'), 170, 66, 50, 30) + '<circle cx="170" cy="66" r="15" fill="#ffe0aa"/>' +
      '<path d="M0 72Q90 54 170 70T300 62V110H0Z" fill="#8a3a22"/>' + '<path d="M0 86Q120 64 220 84T300 80V110H0Z" fill="#521e18"/>' +
      '<path d="M0 98Q60 88 140 96T300 94V110H0Z" fill="#220c0e"/>' +
      '<path d="M58 92Q60 80 66 70H67.4Q62 80 60.6 92Z" fill="#220c0e"/><g transform="translate(66.6 70)" fill="#220c0e">' +
      [-150, -110, -60, -20, 20].map(a => `<path d="M0 0Q6 -2 11 2Q6 0 0 1Z" transform="rotate(${a})"/>`).join('') + '</g>',
  ]),

  lavanda: lienzo('lavanda', [[0, '#1a1230'], [0.6, '#6e4a80'], [1, '#e8a07a']], (d, u) => {
    const surcos = Array.from({ length: 19 }, (_, k) => {
      const i = k - 9
      const x0 = 150 + i * 6
      const xb = 150 + i * 42
      return `<path d="M${x0 - 1.6} 60L${x0 + 1.6} 60L${xb + 14} 110L${xb - 14} 110Z" fill="${u('surco')}"/>`
    }).join('')
    return [
      lg(d('campo'), [[0, '#2e2040'], [1, '#120a1a']]) + lg(d('surco'), [[0, '#9a7ad0', 0.35], [1, '#7a52c4', 0.9]]) + lg(d('luz'), [[0, '#e8a07a', 0.35], [1, '#b48cf0', 0]]),
      `<rect y="60" width="300" height="50" fill="${u('campo')}"/>` + surcos + `<rect y="60" width="300" height="20" fill="${u('luz')}"/>` +
        '<path d="M206 60V52L214 47L222 52V60Z" fill="#1c1428"/><path d="M224 60V50L234 44L244 50V60Z" fill="#1c1428"/><rect x="211.8" y="53" width="2.4" height="2" fill="#ffd58a"/>' +
        '<circle cx="86" cy="54" r="4.5" fill="#1c1428"/><circle cx="92" cy="52" r="5.5" fill="#1c1428"/><circle cx="97" cy="55.5" r="4" fill="#1c1428"/><rect x="91" y="56" width="1.4" height="4" fill="#1c1428"/>',
    ]
  }),

  cerezos: lienzo('cerezos', [[0, '#120914'], [1, '#3c2036']], (d, u) => {
    const { n } = azar(21)
    const copa = (cx: number, cy: number, r: number) =>
      `<path d="M${cx - r} ${cy + r * 0.3}Q${cx - r * 1.05} ${cy - r * 0.5} ${cx - r * 0.4} ${cy - r * 0.6}Q${cx} ${cy - r * 0.95} ${cx + r * 0.5} ${cy - r * 0.6}Q${cx + r * 1.1} ${cy - r * 0.3} ${cx + r} ${cy + r * 0.3}Q${cx} ${cy + r * 0.55} ${cx - r} ${cy + r * 0.3}Z" fill="#8a3a62" fill-opacity=".85"/>` +
      Array.from({ length: 26 }, () => `<circle cx="${n(cx - r, cx + r)}" cy="${n(cy - r * 0.45, cy + r * 0.35)}" r="${n(r * 0.16, r * 0.3)}" fill="${n(0, 1) > 0.45 ? '#f7a6c6' : '#b8507e'}" fill-opacity="${n(0.45, 0.8)}"/>`).join('')
    return [
      lg(d('rio'), [[0, '#2c1a32'], [1, '#0e0810']]) + rg(d('farol'), '#ffc27a', 0.6),
      estrellas(43, 16, 40, 0.5) + `<rect y="82" width="300" height="28" fill="${u('rio')}"/>` +
        '<path d="M0 82Q40 76 80 80T120 82H0Z" fill="#160c16"/><path d="M180 82Q240 74 300 80V82Z" fill="#160c16"/>' +
        '<path d="M40 82Q42 60 36 44H39Q46 60 44 82Z" fill="#1a0e16"/><path d="M262 82Q258 58 266 40H269Q262 58 266 82Z" fill="#1a0e16"/>' +
        copa(40, 36, 30) + copa(262, 32, 32) +
        '<path d="M110 84Q150 58 190 84H185Q150 64 115 84Z" fill="#5a1a28"/>' +
        [[96, 70], [128, 64], [172, 64], [204, 70]].map(([x, y]) => halo(u('farol'), x!, y!, 5) + `<ellipse cx="${x}" cy="${y}" rx="1.4" ry="1.8" fill="#ffd090"/>`).join('') +
        Array.from({ length: 14 }, () => `<ellipse cx="${n(60, 240)}" cy="${n(86, 106)}" rx="1.1" ry=".6" fill="#ffb0cc" fill-opacity=".7"/>`).join(''),
    ]
  }),

  acuarela: lienzo('acuarela', [[0, '#0c0f2a'], [0.7, '#2a2a5a'], [1, '#6a4a6a']], (d, u) => [
    rg(d('mancha'), '#f6ae8a', 0.35) + rg(d('azul'), '#6a7ad0', 0.35) + lg(d('lago'), [[0, '#2a2e5e'], [1, '#0a0c20']]) + rg(d('farol'), '#ffc27a', 0.55) + lg(d('lamina'), [[0, '#f6ae8a'], [0.5, '#a088c0'], [1, '#3a3a78']]),
    halo(u('mancha'), 90, 60, 90, 22) + halo(u('azul'), 210, 24, 90, 24) + halo(u('mancha'), 250, 58, 40, 10) +
      '<path d="M0 72Q60 64 120 70T220 68T300 70V74H0Z" fill="#1a1a3c"/>' + `<rect y="74" width="300" height="36" fill="${u('lago')}"/>` +
      [[40, 70], [52, 69], [64, 70], [150, 70], [162, 69]].map(([x, y]) => `<rect x="${x}" y="${y! - 3}" width="7" height="${y! - 63}" fill="#14142e"/><rect x="${x! + 2.5}" y="${y! - 1.6}" width="2" height="1.6" fill="#ffd090"/>`).join('') +
      '<path d="M230 110L240 52H243L236 110Z" fill="#120e1a"/><path d="M272 110L256 52H259L276 110Z" fill="#120e1a"/>' +
      `<rect x="232" y="44" width="36" height="28" fill="#e9e1d4"/><rect x="235" y="47" width="30" height="22" fill="${u('lamina')}"/>` +
      halo(u('farol'), 222, 64, 14) + '<rect x="220.5" y="62" width="3" height="4" rx="1" fill="#ffd090"/>',
  ]),

  servidores: lienzo('servidores', [[0, '#02070a'], [1, '#0a161a']], (d, u) => {
    const { n } = azar(33)
    let leds = ''
    for (let x = 18; x < 290; x += 46) for (let y = 30; y < 88; y += 5) {
      if (n(0, 1) > 0.35) leds += `<rect x="${x + n(3, 26)}" y="${y}" width="1.6" height="1.2" fill="${n(0, 1) > 0.85 ? '#ffb84a' : '#5dff9b'}" fill-opacity="${n(0.5, 1)}"/>`
    }
    return [
      lg(d('techo'), [[0, '#cfeee6', 0.35], [1, '#cfeee6', 0]]) + lg(d('piso'), [[0, '#0e1c20'], [1, '#03080a']]) + rg(d('brillo'), '#5dff9b', 0.18),
      [40, 130, 220].map(x => `<rect x="${x}" y="6" width="40" height="2" fill="#dff8f0" fill-opacity=".8"/><path d="M${x} 8H${x + 40}L${x + 60} 40H${x - 20}Z" fill="${u('techo')}"/>`).join('') +
        `<rect y="92" width="300" height="18" fill="${u('piso')}"/>` +
        Array.from({ length: 6 }, (_, k) => `<rect x="${16 + k * 46}" y="24" width="38" height="70" rx="1" fill="#0b1418"/><rect x="${18 + k * 46}" y="27" width="34" height="64" fill="#060c0f"/>`).join('') +
        leds + halo(u('brillo'), 150, 100, 140, 8),
    ]
  }),
}
