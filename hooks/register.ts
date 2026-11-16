import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import { ESTADO_INICIAL, EVENTO_MS, normalizar, siguiente, type Cambios, type Evento, type Idioma } from './comun.ts'
import { TEMAS } from './temas.ts'
import { ALIAS, TEXTOS, textoTema } from './textos.ts'

const ORIGINAL = 'original'
const PANEL = 'themes'

const actual = atom({ plugin: 'themes', key: 'actual' } as const, ORIGINAL)
const sesion = atom({ plugin: 'themes', key: 'sesion' } as const, ESTADO_INICIAL)

const leer = async ($: EngineInterface) => normalizar(await read($, sesion))

async function cambiar($: EngineInterface, c: Cambios) {
  const ahora = await $.clock.now()
  await update($, sesion, s => {
    const antes = normalizar(s)
    const nuevo = siguiente(antes, ahora, c)
    return JSON.stringify(nuevo) === JSON.stringify(antes) ? s : nuevo
  })
}

async function medida($: EngineInterface): Promise<Cambios> {
  const u = await $.session.usage()
  return {
    contexto: u.context.percent ?? undefined,
    limite: u.rateLimits.find(l => l.kind === 'five_hour')?.percentUsed ?? undefined,
  }
}

let apagarEvento: Timer | undefined
function programarApagado($: EngineInterface) {
  apagarEvento?.cancel()
  apagarEvento = $.clock.after(EVENTO_MS, () => void cambiar($, { evento: null }))
}

async function lanzar($: EngineInterface, evento: Evento) {
  await cambiar($, { evento })
  programarApagado($)
}

// ponytail: miniatura liviana; con las 13 escenas completas el panel no se dibujaba
const miniatura = (fondo: string, acento: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 110" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05060c"/><stop offset="1" stop-color="${fondo}"/></linearGradient><radialGradient id="h" cx=".5" cy="1" r=".8"><stop offset="0" stop-color="${acento}" stop-opacity=".55"/><stop offset="1" stop-color="${acento}" stop-opacity="0"/></radialGradient></defs><rect width="300" height="110" fill="url(#f)"/><rect width="300" height="110" fill="url(#h)"/><circle cx="40" cy="20" r="1.2" fill="#fff"/><circle cx="120" cy="34" r="1" fill="#fff"/><circle cx="210" cy="16" r="1.4" fill="#fff"/><circle cx="260" cy="40" r="1" fill="#fff"/><path d="M0 92L50 70L95 84L150 58L205 80L250 66L300 82V110H0Z" fill="#000" fill-opacity=".55"/></svg>`

const abrirPanel = ($: EngineInterface, i: Idioma) => $.ui.open({ id: PANEL, title: TEXTOS[i].panel, focus: true, closeOnEscape: true })

async function idiomaEfectivo($: EngineInterface, opcion: unknown): Promise<Idioma> {
  try {
    if (opcion === 'en' || opcion === 'es') return opcion
    const ajuste = await $.settings.read({ key: 'language' })
    if (typeof ajuste === 'string' && ajuste.trim() !== '') return /(^|[^a-z])(es|spa|español)/i.test(ajuste) ? 'es' : 'en'
    return Intl.DateTimeFormat().resolvedOptions().locale.startsWith('es') ? 'es' : 'en'
  } catch {
    return 'en'
  }
}

async function aplicar($: EngineInterface, id: string, i: Idioma): Promise<string> {
  if (id === ORIGINAL) {
    await $.theme.clear()
  } else {
    const tema = TEMAS[id]
    if (tema === undefined) return TEXTOS[i].noExiste(id)
    const unpainted = tema.problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.toast(unpainted)
    await $.theme.set(tema.look)
  }
  await $.store.set(`s:${await $.session.id()}`, { tema: id, t: await $.clock.now() })
  await update($, actual, () => id)
  return TEXTOS[i].sesion(textoTema(i, id)?.nombre ?? TEXTOS[i].original.nombre)
}

let idiomaCache: Promise<Idioma> | undefined
const idioma = ($: EngineInterface, opcion: unknown) => (idiomaCache ??= idiomaEfectivo($, opcion))

const DIAS_GUARDADOS = 60

async function temaDeLaSesion($: EngineInterface): Promise<string> {
  const previo = (await $.store.get(`s:${await $.session.id()}`)) as { tema?: unknown } | undefined
  const tema = String(previo?.tema ?? '')
  if (TEMAS[tema] !== undefined || tema === ORIGINAL) return tema
  const ids = Object.keys(TEMAS)
  return ids[Math.floor(Math.random() * ids.length)] ?? ORIGINAL
}

async function podar($: EngineInterface) {
  const limite = (await $.clock.now()) - DIAS_GUARDADOS * 86_400_000
  for (const clave of await $.store.keys()) {
    if (clave === 'tema' || clave === 'rotacion' || clave.startsWith('debug:')) await $.store.delete(clave)
    else if (clave.startsWith('s:')) {
      const v = (await $.store.get(clave)) as { t?: unknown } | undefined
      if (typeof v?.t !== 'number' || v.t < limite) await $.store.delete(clave)
    }
  }
}

export const register: Register = (on, options) => {
  on('session.start', async ($, e, next) => {
    const i = await idioma($, options.language)
    const t = TEXTOS[i]
    await $.command.register({ name: t.comando, description: t.comandoDescripcion, argumentHint: t.pista })
    await aplicar($, await temaDeLaSesion($), i)
    await podar($)
    await cambiar($, { ...(await medida($)), idioma: i })
    $.clock.every(60_000, async () => void (await cambiar($, await medida($))))
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    await cambiar($, { trabajando: true })
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    await cambiar($, { ...(await medida($)), trabajando: false, evento: 'fugaz' })
    programarApagado($)
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const res = await next(e)
    if (res.isError) await lanzar($, 'rayo')
    else if (e.tool === 'Bash' && /\bgit\s+commit\b/.test(e.command)) await lanzar($, 'cometa')
    return res
  })

  for (const command of ['tema', 'theme']) {
    on('command.run', { command }, async ($, e) => {
      const i = await idioma($, options.language)
      const arg = e.args.trim().toLowerCase()
      if (arg === '') {
        await abrirPanel($, i)
        return {}
      }
      return { text: await aplicar($, ALIAS[arg] ?? arg, i) }
    })
  }

  on('ui.render', { component: 'SessionMode' }, async ($, e, next) => {
    if (e.surface !== 'desktop') return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const id = await read($, actual)
    const i = await idioma($, options.language)
    return Box({
      flexDirection: 'row',
      gap: 1,
      children: [
        ...(e.props.modes.length > 0 ? [Text({ dimColor: true, children: [e.props.modes.join(' & ')] })] : []),
        Button({ key: 'abrir', label: `🎨 ${textoTema(i, id)?.nombre ?? TEXTOS[i].original.nombre}`, plain: true, dimColor: true, onPress: () => void abrirPanel($, i) }),
      ],
    })
  })

  on('ui.render', { component: 'Pane', requestId: PANEL }, async ($, e) => {
    const el = $.ui.resolve(e)
    const { Box, Button, Text } = el
    const Svg = 'Svg' in el ? el.Svg : undefined
    const id = await read($, actual)
    const i = await idioma($, options.language)
    const t = TEXTOS[i]

    const tarjeta = (n: string, nombre: string, descripcion: string, fondo: string | null, acento: string) => {
      const enUso = n === id
      return Box({
        key: `t-${n}`,
        flexDirection: 'column',
        width: '48%',
        borderStyle: 'round',
        borderColor: enUso ? acento : '#ffffff22',
        hover: { borderColor: acento, backgroundColor: '#ffffff0d' },
        children: [
          ...(Svg && fondo ? [Svg({ source: miniatura(fondo, acento), alt: descripcion, width: 260, height: 90 })] : []),
          Box({
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingX: 1,
            paddingTop: 'xs',
            children: [
              Button({ key: `nom-${n}`, label: nombre, plain: true, onPress: () => {} }),
              enUso
                ? Text({ color: acento, children: [t.enUso] })
                : Button({ key: `usar-${n}`, label: t.usar, variant: 'secondary', onPress: () => {} }),
            ],
          }),
          Box({ paddingX: 1, paddingBottom: 'xs', children: [Text({ dimColor: true, wrap: 'truncate-end', children: [descripcion] })] }),
        ],
      })
    }

    const galeria = Box({
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 'sm',
      children: [
        ...Object.entries(TEMAS).map(([n, m]) => tarjeta(n, textoTema(i, n)?.nombre ?? n, textoTema(i, n)?.descripcion ?? '', m.muestra[0], m.muestra[1])),
        tarjeta(ORIGINAL, t.original.nombre, t.original.descripcion, null, '#8fb4ff'),
      ],
    })

    return galeria
  })

  on('ui.press', async ($, e, next) => {
    const m = /^(?:usar|nom)-(.+)$/.exec(e.element)
    if (e.plugin !== $.plugin.name || m?.[1] === undefined) return next(e)
    await aplicar($, m[1], await idioma($, options.language))
    await $.ui.close({ id: PANEL })
    return { element: e.element }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const tema = TEMAS[e.props.scene]
    if (e.props.plugin !== $.plugin.name || tema === undefined) return next(e)
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const { Svg } = $.ui.resolve(e)
    const i = await idioma($, options.language)
    const source = tema.escena({ ...(await leer($)), idioma: i }, await $.clock.now())
    return Svg({ source, alt: textoTema(i, e.props.scene)?.descripcion ?? '', isInteractive: true })
  })
}
