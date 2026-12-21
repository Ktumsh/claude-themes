import { buffer, clamp, dt, exp, floor, fract, length, max, min, picture, pointers, px, res, shader, sin, smoothstep, time, values, vec2, vec4, type Buffer } from 'claude-code/shader'

const v = values({ nivel: [0, 1], luz: [0, 1] })

// 1 bajo el agua y 0 sobre los manómetros. Sigue el recorte `slice` del SVG de 1600x1000 y el nivel de oceano.ts.
const agua = (x: number, y: number) => {
  const alto = res.y * px
  const k = max((res.x * px) / 1600, alto / 1000)
  const ye = 500 + (alto / 2 - y) / k
  const w = 700 - 280 * v.nivel
  const manometros = max(smoothstep(320, 370, x / k), smoothstep(225, 270, y / k))
  return smoothstep(w + 6, w + 46, ye) * (1 - 0.85 * smoothstep(900, 950, ye)) * manometros
}

// La luz sube despacio y se apaga en cerca de un segundo.
const rastro: Buffer = buffer({ scale: 0.5, float: 16 }, p => {
  let luz = rastro.sample(vec2(p.uv.x, p.uv.y - (9 * dt) / (res.y * px))).x * exp(-2.6 * dt)
  for (const q of pointers) {
    const dx = q.at.x - q.was.x
    const dy = q.at.y - q.was.y
    const t = clamp(((p.point.x - q.was.x) * dx + (p.point.y - q.was.y) * dy) / max(dx * dx + dy * dy, 0.01), 0, 1)
    const d = length(vec2(p.point.x - q.was.x - dx * t, p.point.y - q.was.y - dy * t))
    const paso = smoothstep(40, 520, length(vec2(dx, dy)) / max(dt, 0.004))
    luz = max(luz, exp((-d * d) / 420) * paso * (1 - 0.65 * q.over))
  }
  return vec4(luz, 0, 0, 1)
})

const azar = (x: number, y: number, k: number) => fract(sin(x * 12.9898 + y * 78.233 + k) * 43758.5453)

const motas = (x: number, y: number, celda: number, k: number, luz: number) => {
  const cx = floor(x / celda)
  const cy = floor(y / celda)
  const a = azar(cx, cy, k)
  const b = azar(cx, cy, k + 1.7)
  const c = fract(a * 37.7 + b * 11.3)
  const r = 0.55 + 1.15 * c * c
  const d = length(vec2(x - (cx + 0.2 + 0.6 * a) * celda, y - (cy + 0.2 + 0.6 * b) * celda))
  const enciende = smoothstep(0.08, 0.5, luz - 0.6 * fract(a * 19.1 + b * 53.9))
  const pulso = 0.8 + 0.2 * sin(time * 2 + 6.28 * c)
  return enciende * pulso * (smoothstep(r + 0.7, r - 0.5, d) + 0.22 * exp((-d * d) / (r * r * 7)))
}

const plancton = picture(p => {
  const mar = agua(p.point.x, p.point.y) * v.luz
  let luz = rastro.sample(p.uv).x
  for (const q of pointers) {
    const d = length(vec2(p.point.x - q.at.x, p.point.y - q.at.y))
    const t = min(q.age, 1)
    const borde = d - 24 - 150 * t * (2 - t)
    luz = max(luz, q.down * (1 - q.over) * (1 - t) * exp((-borde * borde) / 260))
  }
  const m = min(motas(p.point.x, p.point.y, 11, 0, luz) + motas(p.point.x + 4, p.point.y + 7, 17, 9, luz), 1) * mar
  const bruma = 0.13 * luz * mar
  return vec4(0.7 * m + 0.2 * bruma, 0.98 * m + 0.85 * bruma, 0.92 * m + 0.78 * bruma, min(m + bruma, 1))
})

export default shader({ fps: 30, passes: [rastro, plancton] })
