import { expect, test } from 'claude-code/testing'
import { envolver, guardarQuietas } from './quietas.ts'

const quietas = '<path d="M10 10h80v80z" fill="#fff"/>'.repeat(70)
const movil = '<circle class="a" cx="300" cy="300" r="9"/>'
const escena = (cuerpo: string, css = '.a{animation:a 2s linear infinite}@keyframes a{to{transform:translate(9px)}}') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>${css}</style>${cuerpo}</svg>`
const guardado = (svg: string) => [...svg.matchAll(/<pattern id="q[^>]*>([^]*?)<\/pattern>/g)].map(m => m[1]).join('')

test('guarda un tramo quieto y deja fuera lo que se mueve', () => {
  const q = envolver(escena(quietas + movil + quietas))
  expect(q.match(/<pattern id="qt/g)?.length).toBe(2)
  expect(guardado(q)).not.toContain('class="a"')
  expect(q).toContain('viewBox="0 0 99.99 99.99"')
})

test('no guarda tramos chicos, grupos que giran ni citas a algo animado', () => {
  const pocas = escena('<path d="M10 10h80v80z"/>' + movil)
  expect(envolver(pocas)).toBe(pocas)
  const gira = escena(`<g class="a">${quietas}</g>`, '.a{animation:a 2s linear infinite}@keyframes a{to{transform:rotate(9deg)}}')
  expect(envolver(gira)).toBe(gira)
  const cita = envolver(escena(`<defs><g id="x">${movil}</g></defs>${quietas}<use href="#x"/>`))
  expect(guardado(cita)).not.toContain('href="#x"')
})

test('una clase escrita con espacio en el selector también cuenta como animada', () => {
  const q = envolver(escena(quietas + '<g class="z go_40"><path d="M0 0h9"/></g>', '[class*=" go_"]{animation:3s linear 1 both}'))
  expect(guardado(q)).not.toContain('go_40')
})

test('ante algo que no sabe leer devuelve la escena tal cual', () => {
  const rara = escena(quietas, '.a:hover{animation:a 2s}')
  expect(guardarQuietas(rara)).toBe(rara)
})

test('un transform fijo escrito en style no cuenta como movimiento y ubica el tramo', () => {
  const q = envolver(escena(`<g class="b" style="transform-origin:0px 0px;transform:translateY(200px)">${quietas}${movil}</g>`))
  expect(q.match(/<pattern id="qt/g)?.length).toBe(1)
  expect(q).toContain('viewBox="0 200 99.99 99.99"')
})

test('un desenfoque basta para guardar un tramo chico', () => {
  const nube = '<g filter="url(#f)"><path d="M10 10h80v80z"/></g>'
  const q = envolver(escena(`<filter id="f"><feGaussianBlur stdDeviation="3"/></filter>${movil}${nube}${movil}`))
  expect(guardado(q)).toContain('filter="url(#f)"')
})
