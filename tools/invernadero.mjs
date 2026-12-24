// Writes hooks/invernadero-relieve.ts: the trees of the garden behind the Greenhouse glass, painted leaf by leaf and flattened to two tones.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aTrazo, contornos, tres } from './contornos.mjs'
import { ROOT } from './lib.mjs'

const PASO = 0.4
const LUZ = [0.5, -0.72, 0.48]
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647

function pintar({ w, h, sem, matas, hoja, dens, tronco, cono }) {
  const r = azar(sem)
  const [W, H, X0, Y0] = [Math.round(w / PASO), Math.round(h / PASO), -w / 2, -h]
  const [masa, tono, z] = [new Float32Array(W * H), new Float32Array(W * H), new Float32Array(W * H).fill(-1e9)]
  const pon = (x, y, zc, a, b, g, t) => {
    const [c, s] = [Math.cos(g), Math.sin(g)]
    for (let j = Math.floor((y - a - Y0) / PASO); j <= (y + a - Y0) / PASO; j++) for (let i = Math.floor((x - a - X0) / PASO); i <= (x + a - X0) / PASO; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue
      const [dx, dy] = [X0 + i * PASO - x, Y0 + j * PASO - y]
      const [u, v] = [(dx * c + dy * s) / a, (-dx * s + dy * c) / b]
      const k = j * W + i
      if (u * u + v * v > 1 || zc < z[k]) continue
      ;[masa[k], tono[k], z[k]] = [1, t, zc]
    }
  }
  if (tronco) for (let y = -tronco[1]; y <= 0; y += 0.5) pon(0, y, -50, tronco[0] * (0.7 + 0.5 * (1 + y / tronco[1]) ** 3), tronco[0], 0, 0)
  if (cono) for (let y = -cono[1]; y <= -2; y += 0.5) pon(0, y, -50, cono[0] * (-y < 30 ? 1 : (cono[1] + y) / (cono[1] - 30)) + 0.6, 0.8, 0, 0)
  for (const [x, y, R, z0 = 0] of matas) for (let n = Math.round((dens * R * R) / (hoja * hoja)); n--; ) {
    const [a, q] = [r() * Math.PI * 2, Math.sqrt(r())]
    const [nx, ny] = [q * Math.cos(a), q * Math.sin(a)]
    const nz = Math.sqrt(1 - q * q)
    const l = nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]
    pon(x + nx * R, y + ny * R * 0.8, z0 + nz * R, hoja * (0.7 + r() * 0.6), hoja * 0.42, a + (r() - 0.5) * 1.6, l + (r() - 0.5) * 0.35)
  }
  return { W, H, X0, Y0, masa, tono }
}
const trazos = (l, { tol, area, corte }) => {
  const g = f => tres(f, l.W, l.H)
  const op = { X0: l.X0, Y0: l.Y0, paso: PASO, tol: () => tol, areaMin: () => area }
  const claro = l.tono.map((v, i) => (l.masa[i] ? v : -1))
  return { masa: aTrazo(contornos(g(l.masa), l.W, l.H, 0.5, -1), op), luz: aTrazo(contornos(g(claro), l.W, l.H, corte, -1), { ...op, areaMin: () => area * 0.8 }) }
}

const ROBLE = trazos(pintar({ w: 140, h: 124, sem: 77, hoja: 5.2, dens: 9, tronco: [4.5, 40], matas: [[-40, -48, 21], [-20, -74, 25, 4], [12, -92, 23, 2], [38, -70, 24, 6], [48, -44, 17, 4], [4, -58, 28, 12], [-26, -42, 18, 10], [24, -38, 17, 12], [-52, -34, 12], [58, -58, 11]] }), { tol: 1.5, area: 26, corte: 0.64 })
const CIPRES = trazos(pintar({ w: 40, h: 132, sem: 9, hoja: 4.2, dens: 9, cono: [7, 130], matas: Array.from({ length: 14 }, (_, i) => [(((i * 37) % 5) - 2) * (1 - i / 14), -8 - i * 7.6, 11.5 - Math.abs(i - 3) * 0.82, i % 3]) }), { tol: 1.15, area: 13, corte: 0.7 })

const obj = o => `{\n${Object.entries(o).map(([k, v]) => `  ${k}: '${v}',`).join('\n')}\n}`
const salida = `// Generado por tools/invernadero.mjs; no editar a mano.\nexport const ROBLE = ${obj(ROBLE)}\nexport const CIPRES = ${obj(CIPRES)}\n`
writeFileSync(join(ROOT, 'hooks/invernadero-relieve.ts'), salida)
for (const [k, o] of Object.entries({ ROBLE, CIPRES })) console.log(k, o.masa.length, o.luz.length)
