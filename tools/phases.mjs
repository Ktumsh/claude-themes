// node tools/phases.mjs [theme...]  Finds infinite animations that restart when the backdrop redraws.
// Renders each state twice, 1.234 s apart (with the phase rules register.ts adds), and checks every infinite animation moved on by that much.
// Exit 1 on any failure.
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { escena, estados, lanzar, pagina, resolverTemas, ROOT, T0 } from './lib.mjs'

const { fasesClawd } = await import(pathToFileURL(join(ROOT, 'hooks', 'clawd.ts')).href)

const DT = 1234
const ids = await resolverTemas(process.argv.slice(2))
const todos = await estados()
const nombres = ['medio', 'trabajando', 'espera', 'inactivo', 'ayudantes']

const fases = () =>
  document.getAnimations().filter(a => a.effect.getTiming().iterations === Infinity).map(a => {
    const t = a.effect.getTiming()
    const ciclo = t.duration * (t.direction.startsWith('alternate') ? 2 : 1)
    const el = a.effect.target
    const ruta = []
    for (let n = el; n && n.parentElement; n = n.parentElement) ruta.unshift([...n.parentElement.children].indexOf(n))
    return { clave: `${ruta.join('.')}|${a.animationName}`, nombre: a.animationName, clase: el.getAttribute('class'), fase: ((-t.delay % ciclo) + ciclo) % ciclo, ciclo }
  })

const browser = await lanzar()
let malos = 0
try {
  const p = await browser.newPage()
  for (const id of ids) {
    const fn = await escena(id)
    const vistos = new Set()
    for (const n of nombres) {
      const medir = async t => {
        await p.setContent(pagina(fn(todos[n], t).replace('</style>', `${fasesClawd(t)}</style>`)), { waitUntil: 'load' })
        return new Map((await p.evaluate(fases)).map(f => [f.clave, f]))
      }
      const a = await medir(T0 + 30_000)
      const b = await medir(T0 + 30_000 + DT)
      for (const [k, fa] of a) {
        const fb = b.get(k)
        if (!fb || vistos.has(`${fa.nombre}|${fa.clase}`)) continue
        const esperado = DT % fa.ciclo
        const real = (((fb.fase - fa.fase) % fa.ciclo) + fa.ciclo) % fa.ciclo
        const error = Math.min(Math.abs(real - esperado), fa.ciclo - Math.abs(real - esperado))
        if (esperado > 20 && fa.ciclo - esperado > 20 && error > 40) {
          vistos.add(`${fa.nombre}|${fa.clase}`)
          malos++
          console.log(`RESTART ${id}|${fa.nombre} (.${fa.clase}) in ${n}: moved ${real.toFixed(0)} ms of ${fa.ciclo.toFixed(0)}, expected ${esperado.toFixed(0)}`)
        }
      }
    }
  }
} finally {
  await browser.close()
}
console.log(malos === 0 ? 'OK: every infinite animation keeps its phase across redraws' : `${malos} animation(s) restart when the backdrop redraws`)
process.exit(malos === 0 ? 0 : 1)
