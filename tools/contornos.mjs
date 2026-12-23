// Marching squares over a height or tone field, simplified into compact SVG outlines. Used by relieve.mjs and luna.mjs.

export const tres = (f, W, H) => { const o = f.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = y * W + x; o[c] = (4 * f[c] + 2 * (f[c - 1] + f[c + 1] + f[c - W] + f[c + W]) + f[c - W - 1] + f[c - W + 1] + f[c + W - 1] + f[c + W + 1]) / 16 } return o }
// Loops where f < nivel (signo 1) or f > nivel (signo -1), closed at the edge of the field.
export function contornos(f, W, H, nivel, signo) {
  const g = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1e3 : signo * (nivel - f[y * W + x]))
  const seg = new Map(), pon = (a, b) => { seg.has(a) ? seg.get(a).push(b) : seg.set(a, [b]) }
  const pt = new Map()
  const cruce = (x0, y0, x1, y1, a, b) => { const k = x0 === x1 ? `v${x0},${Math.min(y0, y1)}` : `h${Math.min(x0, x1)},${y0}`; if (!pt.has(k)) { const t = a <= -1e3 || b <= -1e3 ? (a <= -1e3 ? 1 : 0) : a / (a - b); pt.set(k, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]) } return k }
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const a = g(x, y), b = g(x + 1, y), c = g(x + 1, y + 1), d = g(x, y + 1)
    const m = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0)
    if (m === 0 || m === 15) continue
    const T = () => cruce(x, y, x + 1, y, a, b), R = () => cruce(x + 1, y, x + 1, y + 1, b, c), B = () => cruce(x, y + 1, x + 1, y + 1, d, c), I = () => cruce(x, y, x, y + 1, a, d)
    // the inside stays on the right
    const casos = { 1: [[I, T]], 2: [[T, R]], 3: [[I, R]], 4: [[R, B]], 5: [[I, T], [R, B]], 6: [[T, B]], 7: [[I, B]], 8: [[B, I]], 9: [[B, T]], 10: [[T, R], [B, I]], 11: [[B, R]], 12: [[R, I]], 13: [[R, T]], 14: [[T, I]] }
    for (const [p, q] of casos[m]) pon(p(), q())
  }
  const lazos = []
  for (const [ini] of seg) {
    while (seg.get(ini)?.length) {
      const l = []; let k = ini
      while (seg.get(k)?.length) { l.push(pt.get(k)); k = seg.get(k).pop() }
      if (l.length > 2) lazos.push(l)
    }
  }
  return lazos
}
const areaDe = l => { let s = 0; for (let i = 0; i < l.length; i++) { const [a, b] = l[i], [c, d] = l[(i + 1) % l.length]; s += a * d - c * b } return s / 2 }
function dp(l, tol) {
  const n = l.length, vivo = new Uint8Array(n); let a = 0, b = 0, md = -1
  for (let i = 0; i < n; i++) { const d = Math.hypot(l[i][0] - l[0][0], l[i][1] - l[0][1]); if (d > md) { md = d; b = i } }
  vivo[a] = vivo[b] = 1
  const pila = [[a, b], [b, n]]
  while (pila.length) {
    const [i, j] = pila.pop(), p = l[i], q = l[j % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-9
    let m = -1, mk = tol(p)
    for (let k = i + 1; k < j; k++) { const d = Math.abs((q[0] - p[0]) * (p[1] - l[k][1]) - (p[0] - l[k][0]) * (q[1] - p[1])) / L; if (d > mk) { mk = d; m = k } }
    if (m > 0) { vivo[m] = 1; pila.push([i, m], [m, j]) }
  }
  return l.filter((_, i) => vivo[i])
}
const num = v => (v < 0 ? '' : ' ') + v
const pega = d => d.replace(/([a-z]) /g, '$1')
// Closed curve through the midpoints: with `t` each control mirrors the previous one, so it costs the same as a straight line.
function curvo(l, esc) {
  const red = ([x, y]) => [Math.round(x * esc), Math.round(y * esc)]
  const medio = (a, b) => [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]
  let p = medio(red(l[0]), red(l[1]))
  let c = [2 * p[0] - red(l[0])[0], 2 * p[1] - red(l[0])[1]]
  let d = `q${num(c[0] - p[0])}${num(c[1] - p[1])}`
  const ini = p
  for (let i = 1; i <= l.length; i++) {
    const m = medio(c, red(l[(i + 1) % l.length]))
    d += (i === 2 ? 't' : '') + num(m[0] - p[0]) + num(m[1] - p[1])
    c = [2 * m[0] - c[0], 2 * m[1] - c[1]]
    p = m
  }
  return `M${ini[0]} ${ini[1]}${pega(d)}z`
}
// `tol` and `areaMin` are functions of the point, in px.
export function aTrazo(lazos, { X0, Y0, paso, tol, areaMin, esc = 1, curva = false }) {
  let d = ''
  for (const l0 of lazos) {
    const l1 = l0.map(([x, y]) => [X0 + x * paso, Y0 + y * paso])
    const centro = [0, 1].map(k => l1.reduce((a, p) => a + p[k], 0) / l1.length)
    if (Math.abs(areaDe(l1)) < areaMin(centro)) continue
    const l = dp(l1, tol)
    if (l.length < 3) continue
    if (curva && l.length > 4) {
      d += curvo(l, esc)
      continue
    }
    let [px, py] = l[0].map(v => Math.round(v * esc))
    d += `M${px} ${py}`
    let t = 'l'
    for (const q of l.slice(1)) {
      const [x, y] = q.map(v => Math.round(v * esc))
      if (x === px && y === py) continue
      t += num(x - px) + num(y - py)
      ;[px, py] = [x, y]
    }
    d += pega(t) + 'z'
  }
  return d
}
