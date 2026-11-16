import { azar, enCurso, esquina, etiquetas, eventoVigente, mezcla, pasada, pct, relojFase, retrasoEvento, TEXTO_MS, unidad, unionItems, type Estado } from './comun.ts'

const { r, n } = azar(67)

type Segmento = { x0: number; w: number; p: number; v0: number; v1: number; pk: number; inc: number; ese: boolean }
type Duna = [w: number, p: number, pk: number, v: number, ese?: boolean]

function campo(x0: number, v0: number, lista: Duna[]) {
  const segs: Segmento[] = []
  let x = x0
  let v = v0
  lista.forEach(([w, p, pk, v1, ese = false], i) => {
    segs.push({ x0: x, w, p, v0: v, v1, pk, inc: 0.12 + ((i * 37) % 7) * 0.06, ese })
    x += w
    v = v1
  })
  const seg = (px: number) => segs.find(q => px >= q.x0 && px < q.x0 + q.w) ?? segs[segs.length - 1]!
  const H = (px: number) => {
    const g = seg(px)
    const u = (px - g.x0) / g.w
    return u < g.p ? g.v0 + (g.pk - g.v0) * Math.sin(((u / g.p) * Math.PI) / 2) : g.v1 + (g.pk - g.v1) * (1 - (u - g.p) / (1 - g.p)) ** 1.6
  }
  return { H, seg }
}

const LOMA_X = 1230
const lejana = campo(-560, 262, [[520, 0.62, 350, 270], [360, 0.7, 330, 250], [560, 0.6, 372, 268, true], [280, 0.66, 335, 258], [400, 0.6, 358, 262], [300, 0.7, 330, 275], [420, 0.64, 355, 265]])
const media = campo(-540, 225, [[380, 0.6, 300, 215], [260, 0.7, 285, 235], [520, 0.66, 328, 225, true], [180, 0.6, 270, 240], [300, 0.58, 295, 218], [150, 0.7, 262, 232], [420, 0.64, 318, 222], [200, 0.6, 275, 236], [440, 0.62, 305, 230]])
const cercana = campo(-560, 175, [[330, 0.65, 255, 172], [210, 0.6, 225, 160], [460, 0.62, 270, 185], [150, 0.7, 215, 170], [270, 0.55, 240, 150, true], [120, 0.68, 205, 168], [600, 0.72, 292, 190], [190, 0.6, 225, 165], [380, 0.65, 255, 180]])
const CAPAS = [
  { H: (x: number) => mezcla(lejana.H(x), 385, Math.exp(-(((x - LOMA_X) / 150) ** 2))), seg: lejana.seg, b: 0.45, kx: 0.35, base: ['#3b2d56', '#140d22'], luz: '#6f5a96', sombra: '#130c21', rim: '#a58bd0', ro: 0.4 },
  { H: media.H, seg: media.seg, b: 0.55, kx: 0.4, base: ['#52344c', '#170d19'], luz: '#a8727f', sombra: '#1a0e1c', rim: '#e3a597', ro: 0.45 },
  { H: cercana.H, seg: cercana.seg, b: 0.65, kx: 0.45, base: ['#654433', '#1a0f13'], luz: '#bf9068', sombra: '#21131a', rim: '#f2c590', ro: 0.5 },
]

const PASO = 12
const XS = Array.from({ length: 217 }, (_, i) => -500 + i * PASO)
const f1 = (v: number) => v.toFixed(1)

function dibujar(H: (x: number) => number, seg: (x: number) => Segmento, rizos: boolean, suave: boolean) {
  const h = XS.map(H)
  const N = h.length
  const ext = [0]
  for (let k = 1; k < N - 1; k++) {
    const [a, b, c] = [h[k - 1]!, h[k]!, h[k + 1]!]
    if ((b >= a && b > c) || (b <= a && b < c)) ext.push(k)
  }
  ext.push(N - 1)
  const pt = (k: number, dy = 0, dx = 0) => `${f1(XS[k]! + dx)} ${f1(1000 - h[k]! + dy)}`
  let luz = '', sombra = '', rz = ''
  for (let e = 0; e < ext.length - 1; e++) {
    const a = ext[e]!, b = ext[e + 1]!
    const rel = Math.abs(h[b]! - h[a]!)
    if (rel < 14 || b - a < 3) continue
    const t = (k: number) => (k - a) / (b - a)
    const sube = h[b]! > h[a]!
    const pico = sube ? b : a
    const g = seg(XS[pico]!)
    const blando = suave && Math.abs(XS[pico]! - LOMA_X) < 240
    const D = rel * 0.92
    const borde = (inv: boolean) => {
      const m = g.ese ? 8 : 2
      const q = Array.from({ length: m + 1 }, (_, i) => {
        const u = i / m
        return `${f1(XS[pico]! + D * u * g.inc + (g.ese ? D * 0.12 * Math.sin(u * Math.PI * 2) : 0))} ${f1(1000 - h[pico]! + D * u)}`
      })
      return (inv ? q.reverse() : q).map(v => `L${v}`).join('')
    }
    if (sube) {
      let d = `M${pt(a)}`
      if (blando) {
        const c = Math.min(b + 10, N - 1)
        for (let k = a + 1; k <= c; k++) d += `L${pt(k)}`
        for (let k = c; k >= a; k -= 2) d += `L${pt(k, rel * 0.9 * (k <= b ? t(k) ** 1.2 : (1 - (k - b) / (c - b)) ** 1.2))}`
      } else {
        for (let k = a + 1; k <= b; k++) d += `L${pt(k)}`
        d += borde(false)
        for (let k = b - 2; k >= a; k -= 2) d += `L${pt(k, D * t(k) ** 1.2)}`
      }
      luz += `<path d="${d}Z"/>`
      if (rizos && rel > 30)
        for (const f of [0.22, 0.45, 0.68]) {
          let q = ''
          for (let k = a + 2; k < b - 1; k += 2) q += `${q ? 'L' : 'M'}${pt(k, rel * 0.9 * f * t(k) ** 1.2)}`
          rz += `<path d="${q}"/>`
        }
    } else {
      let d = `M${pt(a)}`
      for (let k = a + 1; k <= b; k++) d += `L${pt(k)}`
      if (blando) {
        for (let k = b; k > a; k -= 2) {
          const x = Math.min(1, (k - a) / 9)
          d += `L${pt(k, rel * 0.95 * (1 - t(k)) ** 1.8 * x * x * (3 - 2 * x))}`
        }
      } else {
        for (let k = b; k > a + 1; k -= 2) d += `L${pt(k, D * (1 - t(k)) ** 1.8)}`
        d += borde(true)
      }
      sombra += `<path d="${d}Z"/>`
    }
  }
  let base = 'M-500 1100'
  for (let k = 0; k < N; k++) base += `L${pt(k)}`
  return { base: `${base}L2100 1100Z`, luz, sombra, rz }
}
const CARAS = CAPAS.map((c, i) => dibujar(c.H, c.seg, i > 0, i === 0))
const HOBS = Math.max(...Array.from({ length: 21 }, (_, k) => CAPAS[0]!.H(LOMA_X - 40 + k * 4)))
const HMED = Array.from({ length: 160 }, (_, k) => CAPAS[1]!.H(k * 10)).reduce((a, b) => a + b, 0) / 160

const sy = (i: number, c: number) => 1 + CAPAS[i]!.b * c
const sx = (i: number, c: number) => 1 + CAPAS[i]!.kx * c
const xCresta = (i: number, xb: number, c: number) => LOMA_X + (xb - LOMA_X) * sx(i, c)
const yCresta = (i: number, xb: number, c: number) => 1000 - CAPAS[i]!.H(xb) * sy(i, c)

const CIELO = Array.from({ length: 48 }, (_, i) => ({ x: n(0, 1600), y: n(8, 640), r: n(0.5, 1.7), c: i % 3, w: r() < 0.3, d: n(0, 9) }))
const i3 = () => Math.floor(r() * 3)

type P = [number, number]
const EJE: P[] = [[150, 680], [420, 530], [740, 375], [1040, 240], [1330, 115], [1550, 15]]
const LONGS = EJE.slice(1).map((p, i) => Math.hypot(p[0] - EJE[i]![0], p[1] - EJE[i]![1]))
const LARGO = LONGS.reduce((a, b) => a + b, 0)
function eje(t: number) {
  let d = Math.min(Math.max(t, 0), 1) * LARGO
  let i = 0
  while (i < LONGS.length - 1 && d > LONGS[i]!) d -= LONGS[i++]!
  const [p, q] = [EJE[i]!, EJE[i + 1]!]
  const f = d / LONGS[i]!
  const a = Math.atan2(q[1] - p[1], q[0] - p[0])
  return { x: p[0] + (q[0] - p[0]) * f, y: p[1] + (q[1] - p[1]) * f, a, g: (a * 180) / Math.PI }
}
const anchoB = (t: number) => 38 + 150 * Math.exp(-(((t - 0.1) / 0.3) ** 2))
const sobreEje = (t: number, off: number) => {
  const p = eje(t)
  return { x: p.x - Math.sin(p.a) * off, y: p.y + Math.cos(p.a) * off, g: p.g }
}
const elip = (t: number, off: number, rx: number, ry: number, rot: number, fill: string, op: number) => {
  const p = sobreEje(t, off)
  return `<ellipse cx="${p.x.toFixed(0)}" cy="${p.y.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" transform="rotate(${(p.g + rot).toFixed(0)} ${p.x.toFixed(0)} ${p.y.toFixed(0)})" fill="${fill}" fill-opacity="${op.toFixed(2)}"/>`
}
const tRand = () => -0.03 + r() * 1.06
const NUBES = Array.from({ length: 24 }, () => {
  const t = tRand(), w = anchoB(t)
  const col = t < 0.35 && r() < 0.6 ? '#ffd9b0' : r() < 0.5 ? '#cdbfff' : '#e3d6ff'
  return elip(t, (r() - 0.5) * w * 0.8, (60 + r() * 150) * (0.7 + w / 200), w * (0.28 + r() * 0.35), (r() - 0.5) * 14, col, (0.05 + r() * 0.11) * (t < 0.3 ? 1.7 : 1))
}).join('')
const BULBO = [0.06, 0.12, 0.18, 0.25].map((t, i) => elip(t, (i - 1.5) * 18, 120 + r() * 70, 50 + r() * 30, (r() - 0.5) * 10, i % 2 ? '#ffe0bd' : '#ffcf9a', 0.2 + r() * 0.1)).join('')
const FLECOS = Array.from({ length: 20 }, () => {
  const t = tRand(), w = anchoB(t)
  return elip(t, (r() < 0.5 ? -1 : 1) * w * (0.7 + r() * 0.7), 18 + r() * 32, 7 + r() * 9, (r() - 0.5) * 70, '#d8cbff', 0.04 + r() * 0.05)
}).join('')
const GRIETA =
  Array.from({ length: 11 }, (_, i) => {
    const t = 0.05 + i * 0.085 + (r() - 0.5) * 0.04, w = anchoB(t)
    return elip(t, (r() - 0.5) * w * 0.3, 40 + r() * 90, (4 + r() * 11) * (w / 100 + 0.5), (r() - 0.5) * 16, '#07040e', 0.38 + r() * 0.16)
  }).join('') +
  elip(0.1, 10, 80, 20, 8, '#07040e', 0.45) +
  elip(0.2, -14, 70, 17, -6, '#07040e', 0.42)
const BANDA = Array.from({ length: 80 }, () => {
  const t = tRand(), w = anchoB(t)
  const off = (r() + r() + r() - 1.5) * w * 0.9
  const p = sobreEje(t, off)
  return { x: +p.x.toFixed(1), y: +p.y.toFixed(1), k: Math.abs(off) / w + r() * 0.2, r: n(0.4, 1.3), c: i3(), w: r() < 0.35, d: n(0, 9) }
}).sort((a, b) => a.k - b.k)

const q0 = (v: number) => +v.toFixed(0)
const ONDAS = Array.from({ length: 20 }, (_, i) => {
  const x = i % 2 ? n(1170, 1580) : n(10, 420)
  const y = n(850, 985), L = n(110, 300), c = n(-14, 14)
  return `<path d="M${q0(x)} ${q0(y)}C${q0(x + L * 0.3)} ${q0(y + c)} ${q0(x + L * 0.7)} ${q0(y - c * 1.2)} ${q0(x + L)} ${q0(y + n(-6, 6))}" stroke-opacity="${n(0.09, 0.2).toFixed(2)}" stroke-width="${n(0.8, 1.5)}"/>`
}).join('')
const PIEDRAS = Array.from({ length: 11 }, (_, i) => {
  const x = i % 3 === 0 ? n(330, 430) : i % 3 === 1 ? n(20, 60) : n(1190, 1580)
  const y = n(865, 990), rx = n(3.5, 9)
  return `<ellipse cx="${x}" cy="${q0(y + rx * 0.4)}" rx="${(rx * 1.3).toFixed(1)}" ry="${(rx * 0.35).toFixed(1)}" fill="#0c0608" fill-opacity=".5"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${(rx * 0.62).toFixed(1)}" fill="#1b1013"/><ellipse cx="${(x - rx * 0.25).toFixed(1)}" cy="${(y - rx * 0.2).toFixed(1)}" rx="${(rx * 0.55).toFixed(1)}" ry="${(rx * 0.3).toFixed(1)}" fill="#4a3236" fill-opacity=".7"/>`
}).join('')
const FONDO = `<ellipse cx="300" cy="905" rx="330" ry="95" fill="url(#ar)"/><ellipse cx="1360" cy="915" rx="400" ry="105" fill="url(#ar)"/><g fill="none" stroke="#e0b48a" stroke-linecap="round">${ONDAS}</g>${PIEDRAS}`

const POLVO = Array.from({ length: 44 }, () => ({ capa: i3(), x: n(150, 1450), r: n(1.5, 3.4), dx: n(60, 200), dy: n(-90, -20), dur: n(5, 10), d: n(0, 10) }))
const VIENTOS = Array.from({ length: 14 }, (_, i) => ({ capa: i % 3, x: n(60, 1540), e: n(0.7, 1.3), dx: n(140, 260), dy: n(-60, -20), dur: n(4, 7), d: n(0, 7) }))
const BORDES = Array.from({ length: 22 }, () => {
  const lado = Math.floor(r() * 4)
  const x = lado === 2 ? n(2, 12) : lado === 3 ? n(240, 250) : n(4, 248)
  const y = lado === 0 ? n(2, 12) : lado === 1 ? n(88, 98) : n(4, 96)
  const c = ['#9a4a22', '#5a2410', '#c4682c'][i3()]!
  return `<ellipse cx="${x}" cy="${y}" rx="${n(3, 10)}" ry="${n(2, 6)}" transform="rotate(${n(-40, 40)} ${x} ${y})" fill="${c}" fill-opacity="${n(0.35, 0.7)}"/>`
}).join('')
const DESTENIDO = Array.from({ length: 12 }, () => {
  const x = n(20, 232), y = n(14, 86)
  return `<ellipse cx="${x}" cy="${y}" rx="${n(8, 26)}" ry="${n(4, 12)}" transform="rotate(${n(-30, 30)} ${x} ${y})" fill="${r() < 0.6 ? '#8fb5ac' : '#8a4a28'}" fill-opacity="${n(0.1, 0.24)}"/>`
}).join('')
const RAYAS = Array.from({ length: 9 }, () => ({ x: n(10, 236), y: n(8, 92), dx: n(6, 22), dy: n(-4, 4) }))

const K_VIENTO = 2.4
const ESQUINA = esquina('ind', 176)

const unidadL = (v: number | null) => unidad(v, 0)
const nivelBanda = (l: number) => 1 - 0.92 * l
const posObs = (c: number): [number, number] => [xCresta(0, LOMA_X, c), 1000 - HOBS * sy(0, c) + 3 + 8 * c]
const sueloAnexo = (c: number) => Math.min(...[1128, 1150, 1173].map(x => 1000 - CAPAS[0]!.H(LOMA_X + (x - LOMA_X) / sx(0, c)) * sy(0, c))) + 3 + 8 * c
const relAnexo = (c: number) => (sueloAnexo(c) - posObs(c)[1]) / 1.5

function mancha(rx: number, ry: number) {
  const k = 8
  const p = Array.from({ length: k }, (_, i) => {
    const a = (i / k) * Math.PI * 2, f = 0.72 + r() * 0.5
    return [Math.cos(a) * rx * f, Math.sin(a) * ry * f] as P
  })
  const m = (i: number): P => [(p[i % k]![0] + p[(i + 1) % k]![0]) / 2, (p[i % k]![1] + p[(i + 1) % k]![1]) / 2]
  const s = (q: P) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`
  let d = `M${s(m(0))}`
  for (let i = 1; i <= k; i++) d += `Q${s(p[i % k]!)} ${s(m(i))}`
  return `${d}Z`
}

const DIABLO = (() => {
  const nube = (cx: number, cy: number, rx: number, ry: number, col: string, op: number, blur: string) =>
    `<g class="bl" style="animation-duration:${(0.9 + r() * 0.8).toFixed(2)}s;animation-delay:-${(r() * 1.5).toFixed(2)}s"><path d="${mancha(rx, ry)}" transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})" fill="${col}" fill-opacity="${op.toFixed(2)}" filter="url(#${blur})"/></g>`
  let cuerpo = ''
  for (let k = 0; k < 15; k++) {
    const h = k * 26, u = h / 380
    cuerpo += nube(Math.sin(k * 0.8) * 16 * (0.4 + u), -h, 18 + 70 * u ** 1.05, 18 + 14 * u + r() * 8, u < 0.35 ? '#e8b684' : u < 0.7 ? '#cf9770' : '#aa7468', (0.62 - 0.28 * u) * (0.6 + r() * 0.6), k % 2 ? 'f6' : 'f4')
  }
  for (let k = 0; k < 12; k++) {
    const u = 0.15 + r() * 0.85
    cuerpo += nube((r() < 0.5 ? -1 : 1) * (16 + 70 * u) * (0.8 + r() * 0.5), -u * 380, 14 + r() * 24, 8 + r() * 12, '#c58b6a', 0.16 + r() * 0.12, 'f6')
  }
  const granos = Array.from({ length: 16 }, () => `<circle cx="${n(-70, 70)}" cy="${n(-70, 0)}" r="${n(1, 2.6)}" fill="#f0cfa0" fill-opacity="${n(0.4, 0.8)}"/>`).join('')
  return `<ellipse cx="0" cy="4" rx="120" ry="22" fill="#ff7a4a" fill-opacity=".22" filter="url(#f6)"/><g transform="rotate(5)">${cuerpo}</g><ellipse cx="0" cy="2" rx="86" ry="15" fill="#e8b684" fill-opacity=".6" filter="url(#f6)"/>${granos}`
})()

const ET_FONT = "'Arial Narrow','Segoe UI',system-ui,sans-serif"

export function atacama(s: Estado, ahoraMs: number): string {
  const etq = etiquetas(s)
  const fase = relojFase(s, ahoraMs)
  const retraso = retrasoEvento(s, ahoraMs)
  const ev = eventoVigente(s, ahoraMs)
  const pasoC = pasada(s.contextoMs, ahoraMs)
  const pasoL = pasada(s.limiteMs, ahoraMs)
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

  const c = unidad(s.contexto, 3)
  const cA = unidad(antesC, 3)
  const mueveC = c !== cA
  const l = unidadL(s.limite)
  const lA = unidadL(antesL)
  const mueveL = l !== lA

  const cielo = CIELO.map(e => `<circle class="${e.w ? 'ew' : 'e'}" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase([5, 7, 9][e.c]!, K_VIENTO, e.d)}"/>`).join('')

  const vB = nivelBanda(l)
  if (mueveL) reglas.push(pasoL('xv', `opacity:${nivelBanda(lA).toFixed(4)}`))
  const NB = BANDA.length
  const bs = unionItems(NB, 1 - l, 1 - lA, mueveL)
  if (bs.total > bs.desde) reglas.push(bs.sale ? pasoL('bfo', 'opacity:1') : pasoL('bfi', 'opacity:0'))
  const bandaEstrellas = BANDA.slice(0, bs.total)
    .map((e, i) => {
      const html = `<circle class="${e.w ? 'ew' : 'e'}" cx="${e.x}" cy="${e.y}" r="${e.r}" style="${fase([5, 7, 9][e.c]!, K_VIENTO, e.d)}"/>`
      return i < bs.desde ? html : bs.sale ? `<g class="bfo" opacity="0">${html}</g>` : `<g class="bfi">${html}</g>`
    })
    .join('')

  const NP = POLVO.length
  const pl = unionItems(NP, c, cA, mueveC)
  if (pl.total > pl.desde) reglas.push(pl.sale ? pasoC('pfo', 'opacity:1') : pasoC('pfi', 'opacity:0'))
  const polvoCapa = ['', '', '']
  POLVO.slice(0, pl.total).forEach((p, i) => {
    const x1 = xCresta(p.capa, p.x, c), y1 = yCresta(p.capa, p.x, c)
    let html = `<circle class="po" cx="${x1.toFixed(1)}" cy="${(y1 - 2).toFixed(1)}" r="${p.r}" style="--dx:${p.dx}px;--dy:${p.dy}px;${fase(p.dur, K_VIENTO, p.d)}"/>`
    if (mueveC) {
      reglas.push(pasoC(`xq${i}`, `transform:translate(${(xCresta(p.capa, p.x, cA) - x1).toFixed(2)}px,${(yCresta(p.capa, p.x, cA) - y1).toFixed(2)}px)`))
      html = `<g class="xq${i}">${html}</g>`
    }
    if (i >= pl.desde) html = pl.sale ? `<g class="pfo" opacity="0">${html}</g>` : `<g class="pfi">${html}</g>`
    polvoCapa[p.capa] += html
  })

  const extras = s.trabajando || hayTrabajo
  const conFundido = (clase: string, html: string) => (hayTrabajo ? `<g class="${clase}" opacity="${w1}">${html}</g>` : html)
  if (hayTrabajo) reglas.push(pasoT('xs', `opacity:${w0.toFixed(3)}`), pasoT('xl', `opacity:${w0.toFixed(3)}`))
  const vientoCapa = ['', '', '']
  if (extras)
    VIENTOS.forEach((v, i) => {
      const x1 = xCresta(v.capa, v.x, c), y1 = yCresta(v.capa, v.x, c)
      let html = `<g transform="translate(${x1.toFixed(1)} ${(y1 - 3).toFixed(1)})"><g class="ws" style="--dx:${v.dx}px;--dy:${v.dy}px;${fase(v.dur, 1.6, v.d)}"><path transform="scale(${v.e})" filter="url(#fw)" d="M0 2C26-6 62-6 100-18C142-30 188-30 236-48C196-22 150-8 104-2C62 4 26 8 0 2Z" fill="url(#vi)"/></g></g>`
      if (mueveC) {
        reglas.push(pasoC(`xw${i}`, `transform:translate(${(xCresta(v.capa, v.x, cA) - x1).toFixed(2)}px,${(yCresta(v.capa, v.x, cA) - y1).toFixed(2)}px)`))
        html = `<g class="xw${i}">${html}</g>`
      }
      vientoCapa[v.capa] += html
    })

  const capaHtml = (i: number) => {
    const sxF = sx(i, c).toFixed(4), syF = sy(i, c).toFixed(4)
    if (mueveC) reglas.push(pasoC(`xd${i}`, `transform:scale(${sx(i, cA).toFixed(4)},${sy(i, cA).toFixed(4)})`))
    const k = CAPAS[i]!, cr = CARAS[i]!
    const dunas = `<g${mueveC ? ` class="xd${i}"` : ''} style="transform-origin:${LOMA_X}px 1000px;transform:scale(${sxF},${syF})"><path d="${cr.base}" fill="url(#b${i})" stroke="${k.rim}" stroke-opacity="${k.ro}" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><g fill="url(#l${i})">${cr.luz}</g><g fill="url(#s${i})">${cr.sombra}</g><g class="rz" stroke="${k.rim}">${cr.rz}</g></g>`
    return dunas + polvoCapa[i] + (extras ? conFundido('xs', vientoCapa[i]!) : '')
  }

  const capas = [0, 1, 2].map(capaHtml)
  const [ox, oy] = posObs(c)
  if (mueveC) {
    const [oxA, oyA] = posObs(cA)
    reglas.push(pasoC('xob', `transform:translate(${(oxA - ox).toFixed(2)}px,${(oyA - oy).toFixed(2)}px)`))
  }
  const laser = extras
    ? conFundido(
        'xl',
        `<g transform="translate(-5.8 -57.4) rotate(-12)"><g class="lz" style="${fase(10, 1, 0, 2)}"><path d="M-5 0L5 0L26-780L-26-780Z" fill="url(#haz)" fill-opacity=".6" filter="url(#fl)"/><path d="M-1 0L1 0L3.2-780L-3.2-780Z" fill="url(#haz)" fill-opacity=".9"/><g class="lp" style="${fase(2.6, 1, 0, 2)}"><circle r="13" fill="url(#lzg)"/></g></g></g>`,
      )
    : ''
  const rel = relAnexo(c)
  if (mueveC) reglas.push(pasoC('xan', `transform:translateY(${(relAnexo(cA) - rel).toFixed(2)}px)`))
  const anexo = `<g${mueveC ? ' class="xan"' : ''}><g transform="translate(0 ${rel.toFixed(2)})"><path d="M-68 40V-17H-38V40Z" fill="#1b1126" stroke="#7a6490" stroke-opacity=".5"/><rect x="-71" y="-21" width="36" height="4" fill="#241a31" stroke="#7a6490" stroke-opacity=".45" stroke-width=".8"/><rect x="-60" y="-11" width="5" height="9" fill="#e0a77a" fill-opacity=".8"/><path d="M-30-17V-33" stroke="#1b1126" stroke-width="1.6"/><path d="M-36-33H-24" stroke="#1b1126" stroke-width="1.4"/></g></g>`
  const observatorio = `<g${mueveC ? ' class="xob"' : ''}><g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)}) scale(1.5)">${laser}${anexo}<rect x="-27" y="-30" width="54" height="60" fill="url(#cil)"/><path d="M-27-30V20" stroke="#9a86b4" stroke-opacity=".5" stroke-width="1.2"/><rect x="4" y="-17" width="7" height="12" fill="#e0a77a" fill-opacity=".85"/><rect x="-29" y="-33" width="58" height="4" rx="1.5" fill="#cfc6dc"/><path d="M-27-30A27 27 0 0 1 27-30Z" fill="url(#cu)"/><path d="M-26-32A26 26 0 0 1 -8-55.6" stroke="#fff" stroke-opacity=".8" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M-4-58L4-58L5-36L-5-36Z" fill="#0f0a16" transform="rotate(-12 0 -30)"/></g></g>`

  const ret = `style="animation-delay:${retraso()}"`
  const yDiablo = 1000 - HMED * sy(1, c) + 6
  const evSky =
    ev === 'fugaz'
      ? `<g transform="translate(1400 300)"><g class="sa" ${ret}><g class="sf" ${ret}><circle r="16" fill="url(#hs)"/><path d="M-22 0H22M0-22V22" stroke="#fff4d6" stroke-opacity=".7" stroke-width="1.2"/><circle r="2.4" fill="#fffbe8"/></g></g></g>`
      : ev === 'cometa'
        ? `<g transform="translate(1500 110)"><g class="cm" ${ret}><g transform="rotate(-11)"><path d="M0-20C170-46 380-56 600-28C390-4 170 6 0 20Z" fill="url(#cd)" filter="url(#f7)"/><path d="M0-6C220-10 450-7 700 2C450 7 220 9 0 6Z" fill="url(#ci)" filter="url(#f3)"/></g><circle r="46" fill="url(#co)"/><circle r="4.5" fill="#fff"/></g></g>`
        : ''
  const evDiablo = ev === 'rayo' ? `<g transform="translate(0 ${yDiablo.toFixed(1)})"><g class="dd" ${ret}>${DIABLO}</g></g>` : ''

  const fundeC = enCurso(s.contextoMs, ahoraMs, TEXTO_MS) && pct(s.contexto) !== pct(s.contextoTxt)
  const fundeL = enCurso(s.limiteMs, ahoraMs, TEXTO_MS) && pct(s.limite) !== pct(s.limiteTxt)
  if (fundeC) reglas.push(textoC('xi0', 'opacity:0'), textoC('xo0', 'opacity:1'))
  if (fundeL) reglas.push(textoL('xi1', 'opacity:0'), textoL('xo1', 'opacity:1'))
  const valor = (y: number, v: number | null, previo: number | null, i: number, cruce: boolean) =>
    `<text x="226" y="${y}" class="va${cruce ? ` xi${i}` : ''}">${pct(v)}</text>${cruce ? `<text x="226" y="${y}" class="va xo${i}" opacity="0">${pct(previo)}</text>` : ''}`
  const rayas = RAYAS.map(a => `M${a.x} ${a.y}l${a.dx} ${a.dy}`).join('')
  const remache = (x: number, y: number) =>
    `<circle cx="${x}" cy="${y}" r="3.6" fill="#9aa2a6" stroke="#5a2a14" stroke-width="1.4"/><circle cx="${x - 1}" cy="${y - 1}" r="1.3" fill="#e4e8ea"/><path d="M${x} ${y + 4}v8" stroke="#7a3a1c" stroke-opacity=".6" stroke-width="1.8"/>`
  const abrazadera = (y: number) => `<rect x="107" y="${y}" width="24" height="9" rx="2" fill="#4f565c" stroke="#2a2e32"/><circle cx="112" cy="${y + 4.5}" r="1.8" fill="#aab0b4"/><circle cx="126" cy="${y + 4.5}" r="1.8" fill="#aab0b4"/>`
  const indicador = `<g class="ind"><rect x="111" y="8" width="16" height="168" fill="url(#zn)"/>${abrazadera(104)}${abrazadera(130)}<path d="M113 150v26M124 156v20" stroke="#7a3a1c" stroke-opacity=".35" stroke-width="3"/><path d="M40 176C70 166 100 168 118 170C140 168 180 166 200 176Z" fill="#2a1a2c"/><g transform="rotate(-1.2 126 50)"><rect x="2" y="2" width="248" height="96" rx="7" fill="url(#es)" stroke="#4a2a18" stroke-width="3"/><g clip-path="url(#pl)">${DESTENIDO}${BORDES}</g><path d="${rayas}" stroke="#d8e6e0" stroke-opacity=".2" stroke-width="1.2" fill="none"/><rect x="15" y="15" width="222" height="70" rx="4" fill="none" stroke="#f1e8cf" stroke-opacity=".7" stroke-width="2"/><path d="M20 50C80 48 160 52 232 50" stroke="#f1e8cf" stroke-opacity=".35" stroke-width="1.5" fill="none"/>${remache(8, 8)}${remache(244, 8)}${remache(8, 90)}${remache(244, 90)}<text x="26" y="37" class="et">${etq.contexto}</text>${valor(40, s.contexto, s.contextoTxt, 0, fundeC)}<text x="26" y="72" class="et">${etq.limite}</text>${valor(75, s.limite, s.limiteTxt, 1, fundeL)}</g></g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="ci0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03040b"/><stop offset=".33" stop-color="#0a0d22"/><stop offset=".67" stop-color="#1b1530"/><stop offset="1" stop-color="#3b2536"/></linearGradient>
${CAPAS.map((k, i) => `<linearGradient id="b${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.base[0]}"/><stop offset=".45" stop-color="${k.base[1]}"/></linearGradient><linearGradient id="l${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.luz}" stop-opacity=".95"/><stop offset="1" stop-color="${k.luz}" stop-opacity="0"/></linearGradient><linearGradient id="s${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.sombra}" stop-opacity=".95"/><stop offset="1" stop-color="${k.sombra}" stop-opacity=".1"/></linearGradient>`).join('')}
<radialGradient id="ar"><stop offset="0" stop-color="#d9a878" stop-opacity=".17"/><stop offset="1" stop-color="#d9a878" stop-opacity="0"/></radialGradient>
<radialGradient id="cu" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#d9d2e8"/><stop offset="1" stop-color="#8f86a8"/></radialGradient><linearGradient id="cil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#34274a"/><stop offset=".5" stop-color="#1b1126"/><stop offset="1" stop-color="#120b1b"/></linearGradient>
<linearGradient id="haz" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffc27a"/><stop offset=".3" stop-color="#ff9f55" stop-opacity=".7"/><stop offset="1" stop-color="#ff8844" stop-opacity="0"/></linearGradient>
<radialGradient id="lzg"><stop offset="0" stop-color="#ffb066" stop-opacity=".9"/><stop offset="1" stop-color="#ff8844" stop-opacity="0"/></radialGradient>
<linearGradient id="vi" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f0c79a" stop-opacity=".8"/><stop offset=".6" stop-color="#e8bd8c" stop-opacity=".35"/><stop offset="1" stop-color="#e8bd8c" stop-opacity="0"/></linearGradient>
<radialGradient id="hs"><stop offset="0" stop-color="#fff2c8" stop-opacity=".9"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></radialGradient>
<radialGradient id="co"><stop offset="0" stop-color="#eafff4"/><stop offset=".25" stop-color="#9dffcf" stop-opacity=".85"/><stop offset=".6" stop-color="#4fd9a0" stop-opacity=".35"/><stop offset="1" stop-color="#4fd9a0" stop-opacity="0"/></radialGradient>
<linearGradient id="cd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8ffe9" stop-opacity=".6"/><stop offset=".5" stop-color="#b8f0d8" stop-opacity=".25"/><stop offset="1" stop-color="#b8f0d8" stop-opacity="0"/></linearGradient>
<linearGradient id="ci" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7fffd0" stop-opacity=".7"/><stop offset="1" stop-color="#7fd0ff" stop-opacity="0"/></linearGradient>
<linearGradient id="es" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#436f70"/><stop offset="1" stop-color="#2b4d50"/></linearGradient><clipPath id="pl"><rect x="2" y="2" width="248" height="96" rx="7"/></clipPath>
<linearGradient id="zn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d848a"/><stop offset=".4" stop-color="#d3d8db"/><stop offset="1" stop-color="#6f777e"/></linearGradient>
<filter id="fb" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1800" height="900"><feGaussianBlur stdDeviation="18"/></filter>
<filter id="fn" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1800" height="900"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="fd" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1800" height="900"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="fl" x="-400%" y="-5%" width="900%" height="110%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="fw" x="-10%" y="-60%" width="130%" height="220%"><feGaussianBlur stdDeviation="2.5"/></filter>
<filter id="f3" x="-10%" y="-200%" width="130%" height="500%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="f4" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="f6" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="f7" x="-10%" y="-80%" width="130%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
</defs><style>
.e,.ew{animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite}.e{fill:#fff}.ew{fill:#ffdcb8}@keyframes tw{0%,100%{opacity:.2}50%{opacity:1}}
.po,.ws{animation-timing-function:linear;animation-iteration-count:infinite}.po{fill:#e8c397;opacity:.5;animation-name:po}.ws{opacity:.5;animation-name:ws}
@keyframes po{0%{opacity:0;transform:translate(0,0)}15%{opacity:.75}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
@keyframes ws{0%{opacity:0;transform:translate(0,0)}25%{opacity:.8}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.lz,.lp{animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}.lz{animation-name:lz}.lp{animation-name:lp}
@keyframes lz{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}@keyframes lp{from{opacity:.7}to{opacity:1}}
.sa{opacity:0;animation:sa 2.6s linear 1 both}@keyframes sa{0%{opacity:0;transform:translate(0,0)}30%{opacity:.4}50%{opacity:1}70%{opacity:.4}100%{opacity:0;transform:translate(-270px,-90px)}}
.sf{animation:sf 2.6s ease-in-out 1 both}@keyframes sf{0%,100%{transform:scale(.35)}50%{transform:scale(1.4)}}
.cm{opacity:0;animation:cm 2.8s linear 1 both}@keyframes cm{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}88%{opacity:1}100%{opacity:0;transform:translate(-1190px,230px)}}
.dd{opacity:0;animation:dd 2.7s linear 1 both}@keyframes dd{0%{opacity:0;transform:translateX(-170px)}8%{opacity:1}92%{opacity:1}100%{opacity:0;transform:translateX(1780px)}}
.bl{animation-name:bl;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes bl{from{transform:translateX(-9px)}to{transform:translateX(9px)}}
.rz{fill:none;stroke-opacity:.22;stroke-width:.9;stroke-dasharray:10 6 22 8}.rz path{vector-effect:non-scaling-stroke}
.et{font:700 13px ${ET_FONT};letter-spacing:1.6px;fill:#efe6cf}.va{font:800 22px ${ET_FONT};fill:#fbf3dc;text-anchor:end}
${reglas.join('')}
${ESQUINA}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="1600" height="1000" fill="url(#ci0)"/>${cielo}
<g class="xv" opacity="${vB.toFixed(4)}"><g filter="url(#fb)">${NUBES}</g><g filter="url(#fn)">${BULBO}${FLECOS}</g><g filter="url(#fd)">${GRIETA}</g></g>
<g>${bandaEstrellas}</g>
${evSky}${observatorio}
${capas[0]}${capas[1]}${evDiablo}${capas[2]}${FONDO}
${indicador}
</svg>`
}
