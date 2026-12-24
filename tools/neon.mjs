// node tools/neon.mjs  Rebuilds hooks/neon-relieve.ts: the harbor city of Neon, built as boxes in one-point perspective,
// with its windows, the clouds lit from below and the ripples of the water. Takes about 5 s.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compacto } from '../hooks/comun.ts'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'
import { fbm, mulberry, ruido, suave } from './terreno.mjs'

// ---------- Camera ----------

const VX = 800, VY = 700
const f1 = v => Math.round(v * 10) / 10
// A point of the front plane (scale `s` px/m) pushed `d` meters away from the camera.
const hondo = (s, d) => 1 / (1 + (d * s) / 1000)
const empuja = ([x, y], r) => [VX + (x - VX) * r, VY + (y - VY) * r]
const poli = pts => 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z'
const rec = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}z`
const mezcla = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [u, v] = [p(a), p(b)]; return '#' + u.map((q, i) => Math.round(q + (v[i] - q) * k).toString(16).padStart(2, '0')).join('') }

// ---------- Building kit ----------

const VENT = []
const ID = new Int16Array(1600 * 1000).fill(-1)
function pinta(pts, id) {
  const ys = pts.map(p => p[1]), y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(999, Math.ceil(Math.max(...ys)))
  for (let y = y0; y <= y1; y++) {
    const c = [], yy = y + 0.5
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if ((p[1] <= yy) !== (q[1] <= yy)) c.push(p[0] + ((yy - p[1]) / (q[1] - p[1])) * (q[0] - p[0])) })
    c.sort((a, b) => a - b)
    for (let i = 0; i + 1 < c.length; i += 2) for (let x = Math.max(0, Math.round(c[i])); x < Math.min(1600, Math.round(c[i + 1])); x++) ID[y * 1600 + x] = id
  }
}

// Vertices of a subpath made by `poli` or `rec`.
function vertices(d) {
  const q = []; let x = 0, y = 0
  for (const [, c, n] of d.matchAll(/([MLhv])([^a-zA-Z]*)/g)) { const [a, b] = n.trim().split(' ').map(Number); if (c === 'h') x += a; else if (c === 'v') y += a; else [x, y] = [a, b]; q.push([x, y]) }
  return q
}
// Whole pixels for anything that is not a thin line: shorter and crisper.
function redondo(d) {
  if (/[qQaV]/.test(d)) return d
  const q = vertices(d), lado = k => Math.max(...q.map(p => p[k])) - Math.min(...q.map(p => p[k]))
  return Math.min(lado(0), lado(1)) < 3 ? d : poli(q.map(p => p.map(Math.round)))
}
// Bounding boxes of the subpaths of an element, grown by its stroke.
function cajas({ d, attr }) {
  const m = +(attr.match(/stroke-width="([\d.]+)"/)?.[1] ?? 0) / 2
  return d.split('M').slice(1).map(t => {
    let x = 0, y = 0; const xs = [], ys = [], pon = (a, b) => { xs.push(a); ys.push(b) }
    for (const [, c, n] of ('M' + t).matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const v = (n.match(/-?[\d.]+/g) ?? []).map(Number)
      if (c === 'h') x += v[0]; else if (c === 'v') y += v[0]; else if (c === 'V') y = v[0]
      else if (c === 'q') { pon(x + v[0], y + v[1]); x += v[2]; y += v[3] } else if (c === 'M' || c === 'L') [x, y] = v
      else if (c !== 'z' && c !== 'Z') throw new Error('cajas: ' + c)
      pon(x, y)
    }
    return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m]
  })
}
// Joins every element with an earlier one of the same look when nothing drawn in between touches it: same picture, fewer paths.
function junta(lista) {
  const out = []
  for (const e of lista) {
    const c = cajas(e); let k = out.length - 1
    for (; k >= 0 && out[k].attr !== e.attr; k--) if (out[k].c.some(a => c.some(b => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]))) { k = -1; break }
    if (k >= 0) { out[k].d += e.d; out[k].c.push(...c) } else out.push({ ...e, c })
  }
  return out.map(({ d, attr }) => `<path d="${compacto(d)}" ${attr}/>`).join('')
}
// Whether any part of a four-sided subpath survives in the id buffer.
function asoma(d, id) {
  const q = vertices(d)
  if (q.length < 4) return true
  const [A, B, C, D] = q, L = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], largo = (a, b) => Math.min(90, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4) + 1)
  const n = largo(A, B), m = largo(A, D)
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const u = 0.04 + (0.92 * i) / n, p = L(L(A, B, u), L(D, C, u), 0.04 + (0.92 * j) / m), X = Math.floor(p[0]), Y = Math.floor(p[1])
    if (X >= 0 && X < 1600 && Y >= 0 && Y < 1000 && ID[Y * 1600 + X] === id) return true
  }
  return false
}

// One building: faces go into ordered layers, and paths of one layer and color are merged.
class Edificio {
  constructor({ id, s, lado, tono, capa, sem }) {
    Object.assign(this, { id, s, lado, c: tono, capa, r: mulberry(sem), m: new Map(), rejas: [] })
  }
  pon(nivel, color, d, op, fijo = false) {
    const k = `${String(nivel).padStart(2, '0')}|${color}|${op ?? ''}`
    this.m.set(k, [...(this.m.get(k) ?? []), ...d.split('M').slice(1).map(t => ['M' + t, fijo])])
  }
  // Merged paths in layer order; layers from 90 up go over the lit windows.
  html() {
    for (const q of this.rejas) this.trazaReja(q)
    const l = [...this.m].map(([k, l]) => [k.split('|'), l.filter(([d, fijo]) => fijo || asoma(d, this.id)).map(([d]) => redondo(d)).join('')]).filter(([, d]) => d).sort((a, b) => a[0][0] - b[0][0])
    const pon = q => q.map(([[, c, op], d]) => ({ d, attr: `${c.includes('=') ? c : `fill="${c}"`}${op ? ` fill-opacity="${op}"` : ''}` }))
    return [pon(l.filter(([k]) => +k[0] < 90)), pon(l.filter(([k]) => +k[0] >= 90))]
  }
  ve(x, y) { const X = Math.round(x), Y = Math.round(y); return X >= 0 && X < 1600 && Y >= 0 && Y < 704 && ID[Y * 1600 + X] === this.id }
  // Dark panes: dashed rows on the front, strips cut by mullions on the side. Only the stretch that can be seen.
  trazaReja({ tipo, b, panos, ...q }) {
    if (!this.capa) return // the haze swallows the dark panes of the farthest row
    if (tipo === 'f') {
      let d = ''
      panos[0].xs.forEach((_, i) => {
        let ini = null, fin = null
        const cierra = () => { if (ini !== null) d += `M${f1(x0)} ${f1(ini)}V${f1(fin + q.h)}`; ini = null }
        const x0 = panos.map(f => f.xs[i]).find(x => x !== null)
        for (const { y, xs } of panos) { const x = xs[i]; if (x !== null && [-1, 1].some(k => [0.1, 0.9].some(v => this.ve(x + (k * q.w) / 2.4, y + q.h * v)))) { ini ??= y; fin = y } else cierra() }
        cierra()
      })
      if (d) this.pon(q.nivel, `stroke="${this.c.vidrio}" stroke-width="${f1(q.w)}" stroke-dasharray="${f1(q.h)} ${f1(q.gy - f1(q.h))}"`, d, undefined, true)
      return
    }
    if (this.capa < 3) {
      for (let i = 0; i < panos[0].length; i++) {
        const z = q.d0 + (i + 0.5) * q.g, r = hondo(this.s, b.u + z), v = panos.map(f => f.j).filter(j => [0.1, 0.9].some(k => { const p = this.lat(b, z, q.y0(j) + q.h * k); return this.ve(p[0], p[1]) }))
        if (!v.length) continue
        const [A, B] = [this.lat(b, z - (q.k * q.g) / 2, 0), this.lat(b, z + (q.k * q.g) / 2, 0)], [m, n] = [this.lat(b, z, q.y0(v[0])), this.lat(b, z, q.y0(v.at(-1)) + q.h)], paso = (q.y0(1) - q.y0(0)) * r
        this.pon(q.nivel, `stroke="${this.c.vidrioL}" stroke-width="${f1(Math.abs(B[0] - A[0]))}" stroke-dasharray="${f1(q.h * r)} ${f1(paso - f1(q.h * r))}"`, `M${f1(m[0])} ${f1(m[1])}V${f1(n[1])}`, undefined, true)
      }
      return
    }
    let d = '', top = 1e9, bajo = 0, i0 = 99, i1 = -1
    for (const fila of panos) {
      const v = fila.map(i => i !== null && [0.1, 0.5, 0.9].some(k => { const p = this.lat(b, q.d0 + (i + 0.5) * q.g, q.y0(fila.j) + q.h * k); return this.ve(p[0], p[1]) }) ? i : null).filter(i => i !== null)
      if (!v.length) continue
      const [a, z] = [Math.min(...v), Math.max(...v)]; i0 = Math.min(i0, a); i1 = Math.max(i1, z); top = Math.min(top, q.y0(fila.j)); bajo = Math.max(bajo, q.y0(fila.j) + q.h)
      d += this.cara(b, q.d0 + (a + (1 - q.k) / 2) * q.g, q.d0 + (z + (1 + q.k) / 2) * q.g, q.y0(fila.j), q.y0(fila.j) + q.h)
    }
    if (!d) return
    this.pon(q.nivel, this.c.vidrioL, d, undefined, true)
    for (let i = i0; i < i1; i++) { const z = q.d0 + (i + 1) * q.g, m = ((1 - q.k) / 2) * q.g, A = this.lat(b, z - m, top - 1), B = this.lat(b, z + m, top - 1), C = this.lat(b, z, bajo + 1); this.pon(q.nivel + 1, `stroke="${this.c.costado}" stroke-width="${f1(Math.abs(B[0] - A[0]))}"`, `M${f1((A[0] + B[0]) / 2)} ${f1(Math.min(A[1], B[1]))}V${f1(C[1])}`, undefined, true) }
  }
  // Box from its front face in px; `u` moves it back and `D` is its depth, in meters.
  caja({ x0, x1, y0, y1 = 706, u = 0, D, nivel = 10, frente = this.c.frente, costado = this.c.costado, borde = true, solo = false }) {
    const { s, lado } = this, a = hondo(s, u), b = hondo(s, u + D), xe = lado === 'd' ? x1 : x0
    const F = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => empuja(p, a))
    const C = [empuja([xe, y0], a), empuja([xe, y0], b), empuja([xe, y1], b), empuja([xe, y1], a)]
    if (!solo) { pinta(C, this.id); pinta(F, this.id) }
    this.pon(nivel, costado, poli(C)); this.pon(nivel + 1, frente, poli(F))
    if (borde && this.c.filo) { const [p, q] = [F[0], F[1]]; this.pon(nivel + 2, this.c.filo, rec(p[0], p[1], q[0] - p[0], this.capa === 3 ? 1.8 : 1)) }
    return { x0, x1, y0, y1, u, D, a }
  }
  // The same strip repeated on every floor, as one dashed vertical stroke per column.
  franjas(nivel, color, xs, w, y, n, paso, h, op) {
    this.pon(nivel, `stroke="${color}" stroke-width="${w}" stroke-dasharray="${h} ${f1(paso - h)}"${op ? ` stroke-opacity="${op}"` : ''}`, xs.map(x => `M${f1(x + w / 2)} ${f1(y)}V${f1(y + (n - 1) * paso + h)}`).join(''), undefined, true)
  }
  // Ledge around the front and the visible side: lit lip, body and the shadow it throws.
  cornisa(b, y, h, sale = 2.5, nivel = 30) {
    const { lado, c } = this, a = b.a, xl = b.x0 - (lado === 'i' ? sale : 1), xr = b.x1 + (lado === 'd' ? sale : 1)
    const [p, q] = [empuja([xl, y], a), empuja([xr, y], a)], xe = lado === 'd' ? xr : xl, L = [[xe, y], [xe, y + h]].map(k => empuja(k, a)), M = [[xe, y + h], [xe, y]].map(k => empuja(k, hondo(this.s, b.u + b.D)))
    this.pon(nivel, c.cornisa, rec(p[0], p[1], q[0] - p[0], h * a)); this.pon(nivel, c.cornisaL, poli([...L, ...M]))
    this.pon(nivel + 1, c.filo, rec(p[0], p[1], q[0] - p[0], 1.2)); this.pon(nivel - 1, c.sombra, rec(p[0] + 1, p[1] + h * a, q[0] - p[0] - 2, 3), 0.55)
  }
  // Point of the side wall: `d` meters behind the front, at front-plane height y.
  lat(b, d, y) { return empuja([this.lado === 'd' ? b.x1 : b.x0, y], hondo(this.s, b.u + d)) }
  cara(b, d0, d1, y0, y1) { return poli([this.lat(b, d0, y0), this.lat(b, d1, y0), this.lat(b, d1, y1), this.lat(b, d0, y1)]) }

  ventana(tipo, geo, color, t, prob = 1) { VENT.push({ id: this.id, l: this.capa, tipo, ...geo, c: color, t, prob }) }

  // Windows on the front. Lit panes go to VENT, dark ones into the wall.
  rejaF(b, { cols, filas, y, gy, w, h, x0 = b.x0, x1 = b.x1, hueco = () => false, prob = 1, pal, tramo = 2, cruz = true, nivel = 40, espejo = this.capa === 3 ? 0.06 : 0.025, visillo = 0.16 }) {
    if (b.a !== 1) { [x0, y] = empuja([x0, y], b.a); x1 = VX + (x1 - VX) * b.a; [gy, w, h] = [gy * b.a, w * b.a, h * b.a] }
    const g = (x1 - x0) / cols, sesgo = this.r(), panos = []
    for (let j = 0; j < filas; j++) {
      const yy = y + j * gy, xs = []
      let i = 0
      while (i < cols) {
        const n = 1 + Math.floor(this.r() * tramo), col = pal[Math.floor(this.r() * pal.length)], t = sesgo * 0.25 + this.r() * 0.75, vive = this.r() < prob
        for (let k = i; k < Math.min(cols, i + n); k++) {
          const cx = x0 + (k + 0.5) * g, no = hueco(cx, yy, w, h)
          xs.push(no ? null : cx)
          if (no) continue
          if (this.r() < espejo) this.pon(nivel + 1, this.c.vidrio2, rec(cx - w / 2, yy, w, h))
          if (this.capa === 3 && this.r() < visillo) this.pon(91, this.c.marco, rec(cx - w / 2, yy, w, h * (0.25 + 0.3 * this.r())), 0.5)
          if (vive) this.ventana('f', { x: cx, y: yy, w, h }, col, t + this.r() * 0.02)
        }
        i += n
      }
      panos.push({ y: yy, xs })
    }
    this.rejas.push({ tipo: 'f', b, panos, gy, w, h, nivel })
    if (cruz) {
      let d = ''
      for (let k = 0; k < cols; k++) for (let j = 0, i = 0; j <= filas; j++) if (j === filas || panos[j].xs[k] === null) { if (j > i) d += `M${f1(x0 + (k + 0.5) * g)} ${f1(y + i * gy)}V${f1(y + (j - 1) * gy + h)}`; i = j + 1 }
      this.pon(92, `stroke="${this.c.marco}" stroke-width="1.2" stroke-dasharray="${f1(h)} ${f1(gy - f1(h))}"`, d, undefined, true)
    }
  }
  // Windows on the side wall, as quads that shrink toward the vanishing point.
  rejaL(b, { cols, filas, y, gy, h, k = 0.55, d0 = 1.5, d1 = b.D - 1.5, prob = 1, pal, nivel = 40, hueco = () => false }) {
    const g = (d1 - d0) / cols, panos = []
    for (let j = 0; j < filas; j++) {
      const fila = Array.from({ length: cols }, (_, i) => (hueco(i, j) ? null : i)); fila.j = j; panos.push(fila)
      for (const i of fila) {
        if (i === null || this.r() >= prob) continue
        const a = d0 + (i + (1 - k) / 2) * g, yy = y + j * gy, p = this.lat(b, a + (k * g) / 2, yy + h / 2), q = this.lat(b, a, yy), z = this.lat(b, a + k * g, yy)
        this.ventana('l', { d: this.capa === 3 ? this.cara(b, a, a + k * g, yy, yy + h) : null, x: p[0], y: p[1], w: Math.max(1.4, Math.abs(z[0] - q[0])), h: h * hondo(this.s, b.u + a) }, pal[Math.floor(this.r() * pal.length)], this.r())
      }
    }
    this.rejas.push({ tipo: 'l', b, panos, g, h, k, d0, nivel, y0: j => y + j * gy })
  }
  tanque(x, y, w, h, u = 3) {
    const a = hondo(this.s, u), q = (px, py) => empuja([px, py], a), n = 60, L = [0.5, 0.18, -0.2]
    for (const k of [0.06, 0.34, 0.62, 0.9]) { const [p, z] = [q(x + w * k, y - h * 0.5), q(x + w * k, y)]; this.pon(n, this.c.antena, rec(p[0], p[1], 1.8, z[1] - p[1]), undefined, true) }
    const [c, d] = [q(x, y - h * 1.35), q(x + w, y - h * 0.5)], W = d[0] - c[0], H = d[1] - c[1], izq = this.lado === 'i'
    pinta([[c[0], c[1]], [d[0], c[1]], d, [c[0], d[1]]], this.id)
    this.pon(n + 1, this.c.cornisa, rec(c[0], c[1], W, H))
    this.pon(n + 2, this.c.costadoP, rec(izq ? c[0] : c[0] + W * 0.62, c[1], W * 0.38, H)); this.pon(n + 2, this.c.filo, rec(izq ? c[0] : c[0] + W * 0.86, c[1], W * 0.14, H))
    this.pon(n + 3, this.c.sombra, rec(c[0], c[1] + H * 0.28, W, 1.2) + rec(c[0], c[1] + H * 0.72, W, 1.2), 0.6)
    this.pon(n + 3, this.c.cornisaL, `M${f1(c[0] - 2)} ${f1(c[1])}L${f1(c[0] + W * 0.5)} ${f1(c[1] - H * 0.42)}L${f1(c[0] + W + 2)} ${f1(c[1])}z`)
    this.pon(n + 4, this.c.cornisa, izq ? `M${f1(c[0] + W * 0.36)} ${f1(c[1])}L${f1(c[0] + W * 0.5)} ${f1(c[1] - H * 0.42)}L${f1(c[0] + W + 2)} ${f1(c[1])}z` : `M${f1(c[0] - 2)} ${f1(c[1])}L${f1(c[0] + W * 0.5)} ${f1(c[1] - H * 0.42)}L${f1(c[0] + W * 0.64)} ${f1(c[1])}z`)
  }
  // Air handlers: a box with a lit side and a fan grille.
  clima(x, y, w, h, u = 2) {
    const a = hondo(this.s, u), p = empuja([x, y - h], a), W = w * a, H = h * a, izq = this.lado === 'i', e = W * 0.22
    pinta([[p[0], p[1]], [p[0] + W, p[1]], [p[0] + W, p[1] + H], [p[0], p[1] + H]], this.id)
    this.pon(56, this.c.cornisa, rec(p[0], p[1], W, H + 1)); this.pon(57, this.c.costadoP, rec(izq ? p[0] : p[0] + W - e, p[1], e, H + 1)); this.pon(57, this.c.filo, rec(p[0], p[1], W, 1.1))
    this.pon(58, this.c.sombra, rec(p[0] + (izq ? e + 2 : 2), p[1] + H * 0.3, W - e - 4, H * 0.45), 0.7)
  }
  antena(x, y, h, u = 6, cruces = 3) {
    const a = hondo(this.s, u), p = empuja([x, y], a), H = h * a
    let d = rec(p[0] - 1.2, p[1] - H * 0.55, 2.4, H * 0.55) + rec(p[0] - 0.6, p[1] - H, 1.2, H * 0.5)
    for (let i = 0; i < cruces; i++) { const k = 0.4 + i * 0.17, w = 11 - i * 3; d += rec(p[0] - w / 2, p[1] - H * k, w, 1.2) }
    this.pon(55, this.c.antena, d, undefined, true)
    return [f1(p[0]), f1(p[1] - H)]
  }
  baranda(b, y, h = 6) {
    const a = b.a, p = empuja([b.x0 + 2, y - h], a), q = empuja([b.x1 - 2, y], a)
    let d = rec(p[0], p[1], q[0] - p[0], 0.9)
    for (let x = p[0]; x < q[0]; x += 12) d += rec(x, p[1], 0.9, h)
    this.pon(54, this.c.antena, d, undefined, true)
  }
}

// ---------- Palette ----------

// Near faces look at us and stay dark; side walls look at the canal and take the glow of the city.
const CERCA = { frente: 'url(#nf)', costado: 'url(#nl)', costadoP: '#4a2560', filo: '#54306e', cornisa: '#2a1840', cornisaL: '#5a2d6c', sombra: '#07030d', vidrio: '#0b0616', vidrioL: '#170b28', vidrio2: '#33204f', marco: '#1a0f2b', fierro: '#1c112d', antena: '#2c1a44' }
const medio = k => { const h = c => mezcla(c, '#7d2c80', k); return { frente: h('#1d1036'), costado: h('#43205e'), costadoP: h('#55296e'), filo: h('#4d2b68'), cornisa: h('#2b1846'), cornisaL: h('#5a2d6c'), sombra: h('#0d0618'), vidrio: h('#140a26'), vidrioL: h('#2a1442'), vidrio2: h('#44285f'), marco: h('#1d1036'), fierro: h('#1c112d'), antena: h('#2c1a44') } }

// Street floor: a lit shop window under its awning.
const TOLDO = { m: ['#7a2560', '#4a1a48'], c: ['#1f5a78', '#17405c'], a: ['#7a4a2c', '#54301f'] }
function local(e, x, w, y, { toldo, puerta = 0, c = 0, t = 0.01 }) {
  e.pon(44, CERCA.vidrio, rec(x, y, w, 704 - y))
  e.ventana('f', { x: x + w / 2, y: y + 5, w: w - 4, h: 696 - y }, c, t)
  let d = rec(x, 693, w, 2) + rec(x - 1, y, 2, 704 - y) + rec(x + w - 1, y, 2, 704 - y)
  for (let k = 1; k < 4; k++) d += rec(x + (w * k) / 4 - 0.5, y, 1, 24)
  // Shelves and a counter read as goods against the light.
  for (let q = x + 5; q < x + w - 6; q += 8 + 6 * e.r()) { const h = 3 + 7 * e.r(); d += rec(q, 693 - h, 3 + 3 * e.r(), h) }
  e.pon(93, '#2a1230', d)
  if (puerta) e.pon(94, '#1a0d26', rec(x + w * puerta, y + 6, 9, 704 - y - 6))
  const [a, b] = TOLDO[toldo], n = Math.round(w / 8), g = (w + 8) / n
  e.pon(95, a, poli([[x, y - 5], [x + w, y - 5], [x + w + 4, y + 5], [x - 4, y + 5]]))
  e.pon(96, b, Array.from({ length: Math.floor(n / 2) }, (_, i) => { const u = (2 * i + 1) / n, v = (2 * i + 2) / n; return poli([[x + w * u, y - 5], [x + w * v, y - 5], [x - 4 + (w + 8) * v, y + 5], [x - 4 + (w + 8) * u, y + 5]]) }).join('') )
  e.pon(97, '#0b0614', rec(x - 4, y + 5, w + 8, 1.4), 0.6)
}

// ---------- City ----------

const CASA = [0, 0, 1, 2, 2, 1, 1, 0, 2, 0, 1, 5], OFI = [3, 3, 2, 4, 3, 2, 4, 3, 6], MIX = [0, 2, 3, 0, 1, 2, 0, 1, 2, 3, 6, 5]
let nid = 0
const TODOS = []
const edif = o => { const e = new Edificio({ id: nid++, sem: 100 + nid * 7, ...o }); TODOS.push(e); return e }
const ROJAS = [], MURO = {}
const HTML = { lejos: '', medio: [[], [], []], cerca: [], sobre: [] }

// Middle rows along the canal: [scale, canal edge, outer edge, top, depth, haze, setback].
const HILERA = [
  { s: 0.95, lado: 'd', x: 716, w: 60, top: 560, D: 90, k: 0.86, n: 0 },
  { s: 0.95, lado: 'i', x: 884, w: 70, top: 536, D: 90, k: 0.86, n: 0 },
  { s: 1.3, lado: 'd', x: 688, w: 70, top: 470, D: 70, k: 0.74, n: 0, torre: 0.5 },
  { s: 1.35, lado: 'i', x: 905, w: 64, top: 596, D: 70, k: 0.74, n: 0 },
  { s: 1.75, lado: 'd', x: 650, w: 80, top: 588, D: 60, k: 0.6, n: 1 },
  { s: 1.8, lado: 'i', x: 940, w: 84, top: 432, D: 52, k: 0.6, n: 1, torre: 0.62 },
  { s: 2.3, lado: 'd', x: 603, w: 90, top: 416, D: 46, k: 0.46, n: 1, torre: 0.6 },
  { s: 2.3, lado: 'i', x: 979, w: 92, top: 558, D: 46, k: 0.46, n: 1 },
  { s: 2.9, lado: 'd', x: 552, w: 104, top: 540, D: 40, k: 0.32, n: 2 },
  { s: 2.9, lado: 'i', x: 1026, w: 104, top: 352, D: 38, k: 0.32, n: 2, torre: 0.66 },
  { s: 4, lado: 'd', x: 172, w: 116, top: 262, D: 30, k: 0.14, n: 2 },
  { s: 4, lado: 'i', x: 1378, w: 90, top: 330, D: 30, k: 0.14, n: 2 },
  { s: 3.5, lado: 'd', x: 500, w: 112, top: 216, D: 34, k: 0.2, n: 2, torre: 0.7 },
  { s: 3.6, lado: 'i', x: 1081, w: 110, top: 498, D: 34, k: 0.2, n: 2 },
]
for (const h of HILERA) {
  const c = medio(h.k), e = edif({ s: h.s, lado: h.lado, tono: c, capa: h.n }), k = h.s / 3.5, der = h.lado === 'd'
  const x0 = der ? h.x - h.w : h.x, x1 = x0 + h.w, y1 = 700 + 2 * h.s
  const cuerpos = [e.caja({ x0, x1, y0: h.top, y1, D: h.D })]
  if (h.torre) {
    const m = (h.w * (1 - h.torre)) / 2, alto = (700 - h.top) * 0.16
    cuerpos.unshift(e.caja({ x0: x0 + m, x1: x1 - m, y0: h.top - alto, y1: h.top, u: h.D * 0.12, D: h.D * 0.7, nivel: 5 }))
    const p = e.antena((x0 + x1) / 2, h.top - alto, 70 * k + 22, h.D * 0.4)
    if (h.n) ROJAS.push(p)
  } else if (h.n) { e.clima(x0 + h.w * 0.2, h.top, 22 * k + 6, 12 * k + 3); e.clima(x0 + h.w * 0.62, h.top, 16 * k + 5, 9 * k + 3); if (h.n === 2) e.tanque(x0 + h.w * 0.42, h.top, 17 * k + 3, 20 * k + 3) }
  const gy = f1(Math.max(9, 24 * k)), alto = 7.5 * k + 2
  for (const b of cuerpos) {
    const filas = Math.floor((Math.min(b.y1, 690) - b.y0 - 6) / gy)
    if (filas < 1) continue
    e.rejaF(b, { cols: Math.max(3, Math.round((b.x1 - b.x0) / (14 * k + 5))), filas, y: b.y0 + gy * 0.45, gy, w: f1(4.6 * k + 1.6), h: f1(alto), prob: h.n ? 0.46 : 0.4, pal: MIX, cruz: false })
    e.rejaL(b, { cols: h.n + 1, filas, y: b.y0 + gy * 0.45, gy, h: alto, prob: h.n ? 0.42 : 0.3, pal: OFI, d0: b.D * 0.06, d1: b.D * 0.94 })
  }
  e.donde = h.n
}

// Near left: a block of flats.
{
  const e = edif({ s: 5, lado: 'd', tono: CERCA, capa: 3 }), b = e.caja({ x0: -70, x1: 84, y0: 322, D: 25 })
  e.caja({ x0: 6, x1: 60, y0: 290, y1: 322, u: 5, D: 12, nivel: 5 }); e.tanque(-34, 322, 32, 30, 6); e.clima(64, 322, 16, 11); e.antena(50, 290, 58, 9)
  const Y = 338, G = 26, N = 13
  e.rejaF(b, { cols: 6, filas: N, y: Y, gy: G, w: 12, h: 15, prob: 0.8, pal: CASA, tramo: 2, x0: -66, x1: 80 })
  const X = [-62, 36], y = Y + 15
  e.franjas(94, CERCA.sombra, X, 45, y + 5, N, G, 4, 0.55); e.franjas(95, '#2d1a45', X, 42, y - 5, N, G, 10); e.franjas(96, CERCA.filo, X, 42, y - 5.5, N, G, 1.4); e.franjas(96, '#4a2560', X.map(x => x + 39), 3, y - 4, N, G, 9)
  e.franjas(97, CERCA.sombra, X.flatMap(x => [5, 10, 15, 20, 25, 30].map(k => x + k)), 1, y - 2.5, N, G, 6, 0.5)
  for (let j = 0; j < N; j++) if (e.r() < 0.6) { const x = e.r() < 0.5 ? -12 : 14, q = y + j * G; e.pon(93, CERCA.cornisa, rec(x, q + 1, 10, 6)); e.pon(94, CERCA.filo, rec(x, q + 1, 10, 1)); e.pon(94, CERCA.sombra, rec(x + 2, q + 3, 5, 3), 0.8) }
  local(e, -52, 48, 678, { toldo: 'c', c: 2, t: 0.004, puerta: 0.7 }); local(e, 14, 58, 678, { toldo: 'm', c: 0, t: 0.012 })
  // Side wall: pipes, ducts and a few bathroom windows.
  e.rejaL(b, { cols: 5, filas: N, y: Y, gy: G, h: 10, prob: 0.55, pal: CASA, k: 0.42, d0: 3, d1: 23, hueco: (i, j) => i === 1 || i === 3 || (i === 4 && j % 2) })
  for (const [d, w] of [[7.6, 0.5], [15.2, 0.8], [16.6, 0.35]]) { e.pon(60, '#250f3a', e.cara(b, d + w, d + w + 0.55, 330, 700), 0.8); e.pon(61, '#6a3780', e.cara(b, d, d + w, 330, 700)) }
  MURO.t0 = e.cara(b, 0, 25, 322, 706)
  for (const y of [420, 526, 610]) e.pon(62, '#532a68', e.cara(b, 7.3, 8.5, y, y + 6) + e.cara(b, 14.9, 17.2, y + 14, y + 19))
}

// The tower of the two signs: piers, setbacks and a crown.
{
  const e = edif({ s: 5, lado: 'd', tono: CERCA, capa: 3 }), b = e.caja({ x0: 180, x1: 372, y0: 274, D: 25 })
  const c1 = e.caja({ x0: 200, x1: 352, y0: 236, y1: 274, u: 3, D: 19, nivel: 7 }), c2 = e.caja({ x0: 226, x1: 326, y0: 206, y1: 236, u: 6, D: 13, nivel: 4 }), c3 = e.caja({ x0: 252, x1: 300, y0: 188, y1: 206, u: 8, D: 9, nivel: 1 })
  ROJAS.push(e.antena(276, 188, 66, 12, 3))
  const libre = (x, y, w, h) => y + h > 292 && y < 548 && x > 206 && x < 346
  e.rejaF(b, { cols: 8, filas: 14, y: 290, gy: 26, w: 10, h: 16, prob: 0.8, pal: MIX, tramo: 2, hueco: libre })
  e.rejaF(c1, { cols: 6, filas: 1, y: 246, gy: 26, w: 9, h: 16, prob: 0.8, pal: MIX }); e.rejaF(c2, { cols: 4, filas: 1, y: 214, gy: 20, w: 8, h: 13, prob: 0.8, pal: MIX })
  for (let i = 0; i <= 4; i++) { const x = 180 + i * 48 - (i === 4 ? 7 : i ? 3.5 : 0), w = 7; e.pon(50, '#26153c', rec(x, 278, w, 376)); e.pon(51, CERCA.filo, rec(x + w - 1.6, 278, 1.6, 376)); e.pon(49, CERCA.sombra, rec(x - 3, 278, 3, 376), 0.45) }
  for (let i = 0; i <= 4; i++) e.pon(50, '#63327a', e.cara(b, i * 6.05, i * 6.05 + 0.75, 278, 706))
  e.rejaL(b, { cols: 4, filas: 14, y: 290, gy: 26, h: 16, prob: 0.7, pal: MIX, k: 0.6, d0: 0.8, d1: 24.6 })
  for (const [q, y] of [[b, 274], [c1, 236], [c2, 206], [c3, 188]]) e.cornisa(q, y - 2, 6, 4, 70)
  e.cornisa(b, 654, 6, 4, 70)
  local(e, 189, 35, 672, { toldo: 'a', c: 0, t: 0.002 }); local(e, 237, 82, 672, { toldo: 'c', c: 3, t: 0.008, puerta: 0.46 }); local(e, 332, 33, 672, { toldo: 'a', c: 1, t: 0.014 })
}

// The noodle tower: brick, big windows, a fire stair on the canal side and a cluttered roof.
{
  const e = edif({ s: 5, lado: 'i', tono: CERCA, capa: 3 }), b = e.caja({ x0: 1190, x1: 1400, y0: 262, D: 25 })
  const c = e.caja({ x0: 1236, x1: 1338, y0: 226, y1: 262, u: 6, D: 11, nivel: 4 })
  e.tanque(1352, 262, 34, 34, 4); e.clima(1204, 262, 22, 14)
  const punta = e.antena(1292, 226, 74, 11, 3); ROJAS.push(punta); HTML.punta = punta
  const libre = (x, y, w, h) => y + h > 286 && y < 476 && Math.hypot(x - 1295, Math.max(0, Math.abs(y + h / 2 - 380) - h / 2)) < 104
  e.rejaF(b, { cols: 9, filas: 14, y: 280, gy: 26, w: 12, h: 16, prob: 0.8, pal: CASA, tramo: 2, hueco: libre })
  e.rejaF(c, { cols: 5, filas: 1, y: 236, gy: 26, w: 10, h: 14, prob: 0.8, pal: CASA })
  e.franjas(48, '#26153c', [1194], 202, 296, 14, 26, 2.4); e.franjas(49, CERCA.filo, [1194], 202, 296, 14, 26, 0.9, 0.7)
  for (const x of [1190, 1258, 1326, 1392]) { e.pon(50, '#26153c', rec(x, 266, 8, 388)); e.pon(51, CERCA.filo, rec(x, 266, 1.6, 388)); e.pon(49, CERCA.sombra, rec(x + 8, 266, 3, 388), 0.45) }
  e.rejaL(b, { cols: 3, filas: 14, y: 280, gy: 26, h: 15, prob: 0.7, pal: CASA, k: 0.5, d0: 12, d1: 24 })
  // Fire stair: landings and flights that alternate.
  for (let j = 0; j < 14; j++) {
    const y = 298 + j * 26, [p, q] = j % 2 ? [2, 9.5] : [9.5, 2]
    e.pon(64, '#7a4190', e.cara(b, 1.4, 10.6, y, y + 1.6))
    if (j < 13) { const A = e.lat(b, p, y), B = e.lat(b, q, y + 26); e.pon(63, '#1c0f2e', poli([A, [A[0], A[1] + 3.4], [B[0], B[1] + 3.4], B])) }
  }
  e.pon(65, '#7a4190', [1.4, 6, 10.4].map(d => e.cara(b, d, d + 0.3, 291, 640)).join(''))
  for (const [q, y] of [[b, 262], [c, 226]]) e.cornisa(q, y - 2, 7, 4, 70)
  e.cornisa(b, 654, 6, 4, 70)
  local(e, 1201, 54, 672, { toldo: 'm', c: 0, t: 0.001, puerta: 0.72 }); local(e, 1269, 54, 672, { toldo: 'm', c: 2, t: 0.006 }); local(e, 1337, 52, 672, { toldo: 'c', c: 0, t: 0.011, puerta: 0.1 })
}

// Glass tower on the right edge.
{
  const e = edif({ s: 5, lado: 'i', tono: CERCA, capa: 3 }), b = e.caja({ x0: 1492, x1: 1700, y0: 196, D: 25 })
  e.caja({ x0: 1530, x1: 1660, y0: 170, y1: 196, u: 5, D: 13, nivel: 5 }); e.clima(1502, 196, 20, 12); ROJAS.push(e.antena(1560, 170, 74, 9, 2))
  e.rejaF(b, { cols: 14, filas: 18, y: 212, gy: 25, w: 12, h: 14, prob: 0.8, pal: OFI, tramo: 4, x0: 1500, x1: 1700, cruz: false, visillo: 0.1 })
  e.rejaL(b, { cols: 6, filas: 18, y: 212, gy: 25, h: 14, prob: 0.6, pal: OFI, k: 0.86, d0: 1, d1: 24.4 })
  e.franjas(50, '#26153c', [1492], 110, 204, 20, 25, 4); e.franjas(51, CERCA.filo, [1492], 110, 204, 20, 25, 1, 0.8)
  local(e, 1510, 84, 676, { toldo: 'c', c: 3, t: 0.003 })
  MURO.t3 = e.cara(b, 0, 25, 196, 706)
  e.pon(52, '#2f1a49', rec(1492, 196, 7, 510)); e.pon(53, CERCA.filo, rec(1492, 196, 1.8, 510))
  e.cornisa(b, 194, 7, 3, 70)
}

// Hazy skyline that closes the canal.
{
  const r = mulberry(31), hz = [['#6b2873', 1500], ['#5c2369', 900]]
  hz.forEach(([col], k) => {
    let d = ''
    for (let x = 430 + k * 40; x < 1180 - k * 40; ) {
      const w = 16 + r() * 34, c = 1 - Math.abs(x + w / 2 - 800) / 420, top = 640 - (k ? 40 : 90) * r() - (r() < 0.25 ? 80 * r() + 30 : 0) * (k ? 0.6 : 1) - 20 * c
      d += rec(x, top, w, 712 - top)
      if (r() < 0.4) d += rec(x + w * 0.25, top - 10 - 10 * r(), w * 0.5, 22)
      if (r() < 0.22) d += rec(x + w * 0.5 - 0.6, top - 40, 1.2, 42)
      x += w * (0.72 + r() * 0.3)
    }
    HTML.lejos += `<path d="${compacto(d.replace(/[\d.]+/g, n => String(Math.round(n))))}" fill="${col}"/>`
  })
}

// ---------- Quays ----------

// Front walls of the harbor and, inside the canal, the walls that run to the vanishing point with their lamps.
const MALECON = (() => {
  const r1 = 0.16, L = (x, y, k) => empuja([x, y], k)
  const canal = [374, 1188].map(x => poli([[x, 706], L(x, 706, r1), L(x, 717, r1), [x, 717]])).join('')
  const filo = [374, 1188].map(x => poli([[x, 706], L(x, 706, r1), L(x, 707.4, r1), [x, 707.4]])).join('')
  const faros = [374, 1188].map(x => [0.96, 0.86, 0.77, 0.68, 0.6, 0.52, 0.45, 0.38, 0.31, 0.25].map(k => { const p = L(x, 692, k); return [f1(p[0]), f1(p[1]), k] })).flat()
  let gente = ''
  for (const [x, p] of [[104, 1], [148, 0], [171, 1], [208, 0], [322, 1], [1214, 1], [1262, 0], [1330, 1], [1407, 0], [1452, 1], [1475, 1], [1580, 0]]) gente += `M${x} 706v-6q0-2.4 1.8-2.4t1.8 2.4v6zM${x + 0.6} 695.6a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1-2.4 0z` + (p ? `M${x - 3.4} 694q5.2-6.4 10.4 0z` : '')
  return { canal, filo, frente: rec(-10, 706, 384, 11) + rec(1188, 706, 422, 11), borde: rec(-10, 706, 384, 1.5) + rec(1188, 706, 422, 1.5), gente, faros }
})()

// ---------- Windows that can be seen ----------

// Opaque things drawn later: the elevated road and the sign boards.
const arco = Array.from({ length: 21 }, (_, i) => [i * 80, 604 - 14 * (1 - ((i * 80 - 800) / 800) ** 2)])
const TAPAS = [[...arco, ...arco.map(([x, y]) => [x, y + 27]).reverse()], [[216, 296], [336, 296], [336, 376], [216, 376]], [[220, 400], [332, 400], [332, 534], [220, 534]], Array.from({ length: 24 }, (_, i) => [1295 + 80 * Math.cos(i * 0.2618), 380 + 80 * Math.sin(i * 0.2618)])]
TAPAS.forEach(t => pinta(t, 999))
for (const e of TODOS) { const [a, z] = e.html(); if (e.donde === undefined) { HTML.cerca.push(...a); HTML.sobre.push(...z) } else HTML.medio[e.donde].push(...a, ...z) }
const antesDe = HTML.cerca.length + HTML.sobre.length + HTML.medio.flat().length
HTML.medio = HTML.medio.map(junta); HTML.cerca = junta(HTML.cerca); HTML.sobre = junta(HTML.sobre)
console.log('paths', antesDe, '->', [HTML.cerca, HTML.sobre, ...HTML.medio].map(h => h.split('<path').length - 1).join(' '))
const visibles = VENT.filter(v => {
  const X = Math.round(v.x), Y0 = Math.round(v.y), alto = v.tipo === 'f' ? v.h : v.h / 2
  const pts = v.tipo === 'f' ? [[X - v.w / 2 + 1, Y0 + 1], [X + v.w / 2 - 1, Y0 + 1], [X - v.w / 2 + 1, Y0 + alto - 1], [X + v.w / 2 - 1, Y0 + alto - 1]] : [[X - 1, Y0], [X + 1, Y0], [X, Y0 - alto + 1], [X, Y0 + alto - 1]]
  return pts.some(p => ID[Math.round(p[1]) * 1600 + Math.round(p[0])] === v.id) && pts.every(([x, y]) => x >= 0 && x < 1600 && y < 704 && [v.id, 999].includes(ID[Math.round(y) * 1600 + Math.round(x)]))
})
visibles.sort((a, b) => a.t - b.t)
console.log('windows', VENT.length, 'visible', visibles.length, 'near', visibles.filter(v => v.l === 3).length)

// ---------- Clouds ----------

// A low ceiling in perspective; the city lights its bulges from below.
function nubes() {
  const [n1, n2, n3, n4] = [1, 2, 3, 4].map(k => ruido(81 + k)), paso = 4, X0 = -40, W = 422, H = 122
  const f = new Float32Array(W * H), hor = 640
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = X0 + i * paso, y = -20 + j * paso, z = 620 / (hor - y + 40), u = ((x - 800) * z) / 330 + 0.3 * z, w = z * 2.9
    const a = fbm(n1, u * 0.8 + 3, w, 3), b = fbm(n2, u * 0.8 + 9, w, 3)
    f[j * W + i] = fbm(n3, u * 0.75 + 0.8 * a, w * 0.9 + 0.8 * b, 5, 0.52) + 0.12 * n4(x / 300, y / 90) - 0.5 * suave((y - 270) / 170)
  }
  const o = [...f].sort((a, b) => a - b), cu = p => o[Math.floor(o.length * p)]
  const l = (p, s, area, tol) => aTrazo(contornos(tres(f, W, H), W, H, cu(p), s), { X0, Y0: -20, paso, esc: 1, curva: true, tol: () => tol, areaMin: () => area })
  return { cuerpo: l(0.42, -1, 2200, 4.4), media: l(0.68, -1, 1700, 4.2), clara: l(0.87, -1, 1000, 3.6) }
}

// ---------- Water ----------

const PILAS = [30, 236, 452, 668, 930, 1146, 1372, 1580]
// Dark troughs that cut the reflections into ripples: tapered, denser and thinner toward the horizon. The tile repeats
// sideways every ANCHO px and its pieces overlap the next copy.
const ANCHO = 420
function rizo(sem, llena, y0, y1, largo) {
  const r = mulberry(sem); let d = ''
  for (let y = y0; y < y1; ) {
    const s = (y - 700) / 100, paso = 3 + 4.2 * s + 1.3 * s * s, h = paso * (0.34 + 0.16 * r()) * (llena < 0.2 ? 0.55 : 1)
    for (let x = r() * 60; x < ANCHO; ) {
      const w = largo * (16 + 62 * s) * (0.45 + 1.1 * r()), q = y + (r() - 0.5) * paso * 0.9, k = 0.3 + 0.4 * r()
      d += `M${Math.round(x)} ${f1(q)}q${Math.round(w * k)} ${f1(-h * (0.7 + 0.6 * r()))} ${Math.round(w)} ${f1((r() - 0.5) * h * 0.6)}q${-Math.round(w * (1 - k))} ${f1(h * (0.8 + 0.5 * r()))} ${-Math.round(w)} 0z`
      x += w / llena * (0.7 + 0.6 * r())
    }
    y += paso
  }
  return d
}
// Reflection of a pier: a dark column whose edges sway.
const sombraPila = (() => {
  const r = mulberry(6), l = [], q = []
  for (let y = 722; y <= 826; y += 7) { const a = 1.5 + ((y - 700) / 100) * 5; l.push([-13 + a * (r() - 0.6), y]); q.unshift([13 + a * (r() - 0.4), y]) }
  return 'M' + [...l, ...q].map((p, i, t) => { const n = t[(i + 1) % t.length]; return (i ? '' : `${f1((p[0] + n[0]) / 2)} ${f1((p[1] + n[1]) / 2)}`) + `Q${f1(n[0])} ${f1(n[1])} ${f1((n[0] + t[(i + 2) % t.length][0]) / 2)} ${f1((n[1] + t[(i + 2) % t.length][1]) / 2)}` }).join('') + 'z'
})()
const AGUA = { valles: compacto(rizo(5, 0.44, 740, 1004, 1)), crestas: compacto(rizo(9, 0.1, 750, 985, 0.6)), pila: compacto(sombraPila) }

const NUBES = nubes()

// ---------- Module ----------

// [color, layer, stroke width or 0 for a quad, path from its first point, x, y, how far down the path ends]
const ANCHOS = [2, 3, 5]
const datos = visibles.map(v => {
  const cen = v.tipo === 'l' && !v.d, ancha = v.w > 13
  if (v.d) { const [, x, y, p] = compacto(v.d.replace(/[\d.]+/g, n => String(Math.round(n)))).match(/^M(\S+?)[ ]?(-?[\d.]+)([a-z].*)$/); return [v.c, v.l, 0, p, +x, +y, 0] }
  if (ancha) return [v.c, v.l, 0, `h${Math.round(v.w)}v${Math.round(v.h)}h-${Math.round(v.w)}z`, Math.round(v.x - v.w / 2), Math.round(v.y), 0]
  return [v.c, v.l, v.l < 3 ? (cen && v.l ? ANCHOS[v.l - 1] : ANCHOS[v.l]) : v.w < 11 ? 10 : 12, `v${Math.round(v.h)}`, Math.round(v.x), Math.round(cen ? v.y - v.h / 2 : v.y), Math.round(v.h)]
})
const modulo = {
  LEJOS: HTML.lejos, MURO, MALECON: Object.fromEntries(Object.entries(MALECON).map(([k, v]) => [k, typeof v === 'string' ? compacto(v) : v])), MEDIO: HTML.medio, CERCA: HTML.cerca, SOBRE: HTML.sobre, NUBES, AGUA, ROJAS, PUNTA: HTML.punta, PILAS,
}
if (process.argv[2]) for (const e of TODOS) console.log(e.id, e.s, e.capa, e.html().join('').length, [...e.m].map(([k, l]) => [k.slice(0, 40), l.map(q => q[0]).join('').length]).sort((a, b) => b[1] - a[1]).slice(0, 5).join(' ; '))
console.log(Object.entries(modulo).map(([k, v]) => `${k} ${JSON.stringify(v).length}`).join(' | '), '| VENTANAS', JSON.stringify(datos).length)
const texto = Object.entries(modulo).map(([k, v]) => `export const ${k} = ${JSON.stringify(v, null, 2)}\n`).join('')
writeFileSync(join(ROOT, 'hooks', 'neon-relieve.ts'), `// Generado por tools/neon.mjs; no editar a mano.\n${texto}export const VENTANAS: [number, number, number, string, number, number, number][] = [\n${datos.map(v => `  ${JSON.stringify(v)},\n`).join('')}]\n`.replaceAll('\n', '\r\n'))
