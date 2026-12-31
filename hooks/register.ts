import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeResult, Timer } from 'claude-code'

import type { Ajustes, Banda, Vidrio } from '../types/index.d.ts'
import { fasesClawd } from './clawd.ts'
import { banda, conTinte, ESTADO_INICIAL, luzDelDia, EVENTO_MS, normalizar, siguiente, type Cambios, type Evento, type Idioma } from './comun.ts'
import { MINIATURAS, TARJETAS } from './miniaturas.ts'
import { guardarQuietas } from './quietas.ts'
import { TEMAS } from './temas.ts'
import { ALIAS, TEXTOS, textoTema } from './textos.ts'

const ORIGINAL = 'original'
const PANEL = 'themes'
// Un panel por pestaña: al cambiar el contenido de uno solo, la app devuelve el scroll a la posición anterior.
const PANEL_AJUSTES = 'themes-ajustes'

const actual = atom({ plugin: 'themes', key: 'actual' } as const, ORIGINAL)
const sesion = atom({ plugin: 'themes', key: 'sesion' } as const, ESTADO_INICIAL)
const hora = atom({ plugin: 'themes', key: 'hora' } as const, -1)

const minutoLocal = (ms: number) => {
  const d = new Date(ms)
  return d.getHours() * 60 + d.getMinutes()
}

// Fuera del amanecer y el atardecer el valor no cambia, así que no hay redibujo.
async function marcarHora($: EngineInterface) {
  const m = minutoLocal(await $.clock.now())
  const franja = luzDelDia(m) === null ? -1 : Math.floor(m / 5)
  await update($, hora, h => (h === franja ? h : franja))
}

const eligiendo = atom({ plugin: 'themes', key: 'eligiendo' } as const, false)
const pagina = atom({ plugin: 'themes', key: 'pagina' } as const, 0)
const POR_PAGINA = 6
const idsSelector = () => [ORIGINAL, ...Object.keys(TEMAS)]
const MINIATURA_ORIGINAL = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 180"><defs><linearGradient id="o" x2="0" y2="1"><stop offset="0" stop-color="#34322f"/><stop offset="1" stop-color="#1d1c1a"/></linearGradient></defs><rect width="520" height="180" fill="url(#o)"/><rect x="214" y="52" width="92" height="76" rx="8" fill="none" stroke="#8a8782" stroke-width="3"/><path d="M214 72h92" stroke="#8a8782" stroke-width="3"/></svg>'
const TARJETA_ORIGINAL = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 140"><defs><linearGradient id="o" x2="0" y2="1"><stop offset="0" stop-color="#34322f"/><stop offset="1" stop-color="#1d1c1a"/></linearGradient></defs><rect width="224" height="140" fill="url(#o)"/><rect x="62" y="38" width="100" height="64" rx="8" fill="none" stroke="#8a8782" stroke-width="3"/><path d="M62 56h100" stroke="#8a8782" stroke-width="3"/></svg>'

const leer = async ($: EngineInterface) => normalizar(await read($, sesion))

const VIDRIOS: Record<Vidrio, { blur: number; opacity: number }> = {
  off: { blur: 0, opacity: 0 },
  light: { blur: 12, opacity: 0.45 },
  normal: { blur: 18, opacity: 0.6 },
  strong: { blur: 28, opacity: 0.7 },
}

const BANDAS: Record<Banda, number> = { off: 0, light: 0.4, strong: 0.6 }

const MINUTOS = [5, 10, 20] as const

const AJUSTES: Ajustes = { tema: 'random', vidrio: 'off', banda: 'light', animaciones: true, eventos: true, indicador: true, clawd: true, hora: true, inactivo: 10, excluidos: [] }
const ajustes = atom({ plugin: 'themes', key: 'ajustes' } as const, AJUSTES)
let config = AJUSTES
type Campo = Exclude<keyof Ajustes, 'excluidos'>

function normalizarAjustes(v: unknown): Ajustes {
  const o = (typeof v === 'object' && v !== null ? v : {}) as Partial<Ajustes>
  return {
    tema: typeof o.tema === 'string' ? o.tema : AJUSTES.tema,
    vidrio: o.vidrio !== undefined && o.vidrio in VIDRIOS ? o.vidrio : AJUSTES.vidrio,
    banda: o.banda !== undefined && o.banda in BANDAS ? o.banda : AJUSTES.banda,
    animaciones: o.animaciones !== false,
    eventos: o.eventos !== false,
    indicador: o.indicador !== false,
    clawd: o.clawd !== false,
    hora: o.hora !== false,
    inactivo: (MINUTOS as readonly number[]).includes(Number(o.inactivo)) ? Number(o.inactivo) : AJUSTES.inactivo,
    excluidos: Array.isArray(o.excluidos) ? o.excluidos.filter(n => TEMAS[n] !== undefined) : [],
  }
}

async function guardarAjustes($: EngineInterface, cambio: Partial<Ajustes>) {
  config = normalizarAjustes({ ...config, ...cambio })
  await $.store.set('ajustes', config)
  await update($, ajustes, () => config)
}

async function cambiar($: EngineInterface, c: Cambios) {
  if (!config.eventos && c.evento) c = { ...c, evento: undefined }
  const ahora = await $.clock.now()
  await update($, sesion, s => {
    const antes = normalizar(s)
    const nuevo = siguiente(antes, ahora, c)
    return JSON.stringify(nuevo) === JSON.stringify(antes) ? s : nuevo
  })
}

async function medida($: EngineInterface): Promise<Cambios> {
  const u = await $.session.usage()
  const l = u.rateLimits.find(l => l.kind === 'five_hour')
  // El dato es el de la última respuesta: si la ventana ya se reinició, dejó de valer.
  const vencido = l?.resetsAt !== undefined && Date.parse(l.resetsAt) <= (await $.clock.now())
  // Entero, como se muestra: un decimal no justifica redibujar la escena.
  return { contexto: u.context.percent ?? undefined, limite: vencido ? 0 : l && Math.round(l.percentUsed) }
}

let apagarEvento: Timer | undefined
function programarApagado($: EngineInterface) {
  apagarEvento?.cancel()
  apagarEvento = $.clock.after(EVENTO_MS, () => void cambiar($, { evento: null }))
}

const PRUEBAS = /\b(?:(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?test\b|(?:go|cargo|dotnet|mvn|mvnw|gradle|gradlew)\s+test\b|claude\s+plugin\s+test\b)|(?<![\w./-])(?:vitest|jest|pytest)(?![\w.-])/

async function lanzar($: EngineInterface, evento: Evento, extra: Cambios = {}) {
  await cambiar($, { ...extra, evento })
  programarApagado($)
}

// `session.compact` responde antes de que la conversación cambie; el evento y la medida esperan a que se asiente.
const ASENTAR_MS = 1500

// Recién compactada no hay porcentaje hasta la próxima respuesta; se estima como /context.
async function trasCompactar($: EngineInterface) {
  const m = await medida($)
  if (m.contexto === undefined) {
    const c = await $.session.usage({ breakdown: 'summary' }).then(u => u.context, () => undefined)
    if (c?.breakdown !== undefined) m.contexto = Math.round((c.breakdown.totalTokens / c.window) * 100)
  }
  await lanzar($, 'compacta', m)
}

let dormir: Timer | undefined
function programarInactivo($: EngineInterface) {
  dormir?.cancel()
  dormir = $.clock.after(config.inactivo * 60_000, () => void cambiar($, { inactivo: true }))
}

const esperas = new Set<string>()
const pedidas = new Set<string>()
const activos = new Set<string>()
let enTurno = false

// Clawd trabaja con el turno principal; cada subagente vivo es un ayudante.
async function contar($: EngineInterface, extra: Cambios = {}) {
  const trabajando = enTurno
  const antes = (await leer($)).trabajando
  await cambiar($, { ...extra, ayudantes: Math.min(3, activos.size), trabajando, ...(trabajando ? { inactivo: false } : {}) })
  if (trabajando) dormir?.cancel()
  else if (antes) programarInactivo($)
}
const VIVOS: readonly string[] = ['pending', 'running', 'waiting']

async function reconciliar($: EngineInterface) {
  try {
    const lista = await $.agent.list()
    activos.clear()
    for (const a of lista) if (VIVOS.includes(a.status)) activos.add(a.id)
    await contar($)
  } catch {}
}

// Tras recargar el plugin la memoria parte vacía: la actividad de un agente que no conocemos la recupera.
let reconciliadoMs = -Infinity
async function notar($: EngineInterface, agentId: string | undefined) {
  if (agentId === undefined) {
    if (!enTurno) {
      enTurno = true
      await contar($)
    }
    return
  }
  if (activos.has(agentId)) return
  const ahora = await $.clock.now()
  if (ahora - reconciliadoMs < 10_000) return
  reconciliadoMs = ahora
  await reconciliar($)
}

async function abrirPanel($: EngineInterface, i: Idioma, id = PANEL, focus = true) {
  const base = { id, title: id === PANEL ? TEXTOS[i].panel : TEXTOS[i].ajustes, closeOnEscape: true, ...(focus ? { focus } : {}) } as const
  const fondo = TEMAS[await read($, actual)]?.panel
  if (fondo === undefined) return $.ui.open(base)
  try {
    return await $.ui.open({ ...base, backgroundColor: fondo })
  } catch (err) {
    $.ui.log(`themes: ui.open con backgroundColor rechazado: ${String(err)}`, { to: 'debug' })
    return $.ui.open(base)
  }
}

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

async function aplicar($: EngineInterface, id: string, i: Idioma, avisar = false): Promise<string> {
  let motivo: string | undefined
  if (id === ORIGINAL) {
    await $.theme.clear()
  } else {
    const tema = TEMAS[id]
    if (tema === undefined) return TEXTOS[i].noExiste(id)
    const unpainted = tema.problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.toast(unpainted)
    const look = { ...tema.look, backdrop: { scene: id, glass: { ...VIDRIOS[config.vidrio], tint: tema.muestra[0] } } }
    const { sound: _sonido, ...sinSonido } = look
    const { style: _estilo, ...base } = sinSonido
    let set: ThemeResult | undefined
    for (const intento of [look, sinSonido, base]) {
      try {
        set = await $.theme.set(intento)
        break
      } catch (err) {
        if (intento === base) throw err
        $.ui.log(`themes: ${id} rechazado (${'sound' in intento ? 'sonido' : 'estilo'}): ${String(err)}`, { to: 'debug' })
      }
    }
    if (set !== undefined && !set.isDrawn) motivo = set.reason
  }
  if (avisar) $.ui.status(motivo === undefined ? undefined : TEXTOS[i].sinDibujo(textoTema(i, id)?.nombre ?? id, motivo))
  await $.store.set(`s:${await $.session.id()}`, { tema: id, t: await $.clock.now() })
  await $.store.set('ultimo', id)
  await update($, actual, () => id)
  for (const p of await $.ui.panes()) if (p.id === PANEL || p.id === PANEL_AJUSTES) await abrirPanel($, i, p.id, false).catch(() => undefined)
  const nombre = textoTema(i, id)?.nombre ?? TEXTOS[i].original.nombre
  return avisar && motivo !== undefined ? TEXTOS[i].sinDibujo(nombre, motivo) : TEXTOS[i].sesion(nombre)
}

let idiomaCache: Promise<Idioma> | undefined
const idioma = ($: EngineInterface, opcion: unknown) => (idiomaCache ??= idiomaEfectivo($, opcion))

const DIAS_GUARDADOS = 60

async function temaDeLaSesion($: EngineInterface): Promise<string> {
  const previo = (await $.store.get(`s:${await $.session.id()}`)) as { tema?: unknown } | undefined
  const tema = String(previo?.tema ?? '')
  if (TEMAS[tema] !== undefined || tema === ORIGINAL) return tema
  const elegido = config.tema === 'last' ? String((await $.store.get('ultimo')) ?? '') : config.tema
  if (TEMAS[elegido] !== undefined || elegido === ORIGINAL) return elegido
  return alAzar(await $.store.get('ultimo'))
}

function alAzar(ultimo: unknown): string {
  const todos = Object.keys(TEMAS)
  const permitidos = todos.filter(n => !config.excluidos.includes(n))
  const sinRepetir = permitidos.filter(n => n !== ultimo)
  const ids = sinRepetir.length > 0 ? sinRepetir : permitidos.length > 0 ? permitidos : todos
  return ids[Math.floor(Math.random() * ids.length)] ?? ORIGINAL
}

async function abrirSelector($: EngineInterface) {
  const k = idsSelector().indexOf(await read($, actual))
  await update($, pagina, () => Math.max(0, Math.floor(k / POR_PAGINA)))
  await update($, eligiendo, () => true)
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
    config = normalizarAjustes(await $.store.get('ajustes'))
    await update($, ajustes, () => config)
    await aplicar($, await temaDeLaSesion($), i)
    await podar($)
    await cambiar($, { ...(await medida($)), idioma: i })
    programarInactivo($)
    // El estado guardado no dice si el turno principal sigue: su próxima actividad lo vuelve a marcar.
    enTurno = false
    await reconciliar($)
    await marcarHora($)
    $.clock.every(60_000, async () => {
      await marcarHora($)
      await cambiar($, await medida($))
      await reconciliar($)
    })
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    await update($, eligiendo, () => false)
    esperas.clear()
    pedidas.clear()
    enTurno = true
    await contar($, { espera: false })
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    await notar($, e.agentId)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId !== undefined) {
      if (activos.delete(e.agentId)) await contar($)
      return next(e)
    }
    esperas.clear()
    pedidas.clear()
    enTurno = false
    await contar($, { ...(await medida($)), espera: false, evento: 'fugaz' })
    programarApagado($)
    return next(e)
  })

  on('tool.check', async ($, e, next) => {
    const res = await next(e)
    if (e.tool_use_id !== undefined && e.approver === 'person' && res.decision === 'ask') pedidas.add(e.tool_use_id)
    return res
  })

  // Un ask solo es espera cuando el diálogo llega a mostrarse: el modo auto y las reglas resuelven muchos antes.
  // PermissionRequest no sirve: un plugin de decisión que va antes lo salta con next.to.
  on('classic.Notification', async ($, e, next) => {
    if (e.notification_type === 'permission_prompt') {
      for (const id of pedidas) esperas.add(id)
      pedidas.clear()
      if (esperas.size > 0) await cambiar($, { espera: true })
    }
    return next(e)
  })

  on('agent.spawn', async ($, e, next) => {
    const res = await next(e)
    if (res.agentId !== undefined && e.workflow === undefined) {
      activos.add(res.agentId)
      await contar($)
    }
    return res
  })

  on('tool.call', async ($, e, next) => {
    const id = e.tool_use_id ?? ''
    await notar($, e.agentId)
    if (e.tool === 'AskUserQuestion') {
      esperas.add(id)
      await cambiar($, { espera: true })
    }
    let res: Awaited<ReturnType<typeof next>>
    try {
      res = await next(e)
    } finally {
      pedidas.delete(id)
      if (esperas.delete(id)) await cambiar($, { espera: esperas.size > 0 })
    }
    if (e.tool === 'Agent' && !res.isError) {
      const r = res.result as { status?: string; agentId?: string } | undefined
      if (r?.status === 'completed' && r.agentId !== undefined && activos.delete(r.agentId)) await contar($)
    }
    if (e.agentId !== undefined) return res
    const comando = e.tool === 'Bash' || e.tool === 'PowerShell' ? e.command : ''
    const shell = res.isError ? '' : comando
    const m = await medida($).catch((): Cambios => ({}))
    if (PRUEBAS.test(comando)) await lanzar($, res.isError ? 'reprueba' : 'aprueba', m)
    else if (res.isError) await lanzar($, 'rayo', m)
    else if (/\bgit\s+push\b|\bgh\s+pr\s+(?:create|merge)\b/.test(shell)) await lanzar($, 'envio', m)
    else if (/\bgit\s+commit\b/.test(shell)) await lanzar($, 'cometa', m)
    else await cambiar($, m)
    return res
  })

  on('session.compact', async ($, e, next) => {
    const res = await next(e)
    if (e.agentId === undefined && e.trigger !== 'precompute' && res.skip === undefined) $.clock.after(ASENTAR_MS, () => void trasCompactar($))
    return res
  })

  for (const command of ['tema', 'theme']) {
    on('command.run', { command }, async ($, e) => {
      const i = await idioma($, options.language)
      const arg = e.args.trim().toLowerCase().replace(/\s+/g, '-')
      if (arg === '') {
        await abrirSelector($)
        return {}
      }
      return { text: await aplicar($, ALIAS[arg] ?? arg, i, true) }
    })
  }

  on('ui.render', { component: 'SessionMode' }, async ($, e, next) => {
    if (e.surface !== 'desktop') return next(e)
    const { Box, Button } = $.ui.resolve(e)
    const id = await read($, actual)
    const i = await idioma($, options.language)
    const nombre = `🎨 ${textoTema(i, id)?.nombre ?? TEXTOS[i].original.nombre}`
    return Box({
      flexDirection: 'row',
      gap: 1,
      children: [
        await next(e),
        // La app fija aquí el alto del botón a una línea y descarta sus hijos.
        Button({ key: 'abrir', label: nombre, onPress: () => {} }),
      ],
    })
  })

  for (const requestId of [PANEL, PANEL_AJUSTES]) on('ui.render', { component: 'Pane', requestId }, async ($, e) => {
    const el = $.ui.resolve(e)
    const { Box, Button, Text } = el
    const Svg = 'Svg' in el ? el.Svg : undefined
    const id = await read($, actual)
    const i = await idioma($, options.language)
    const t = TEXTOS[i]

    const aj = normalizarAjustes(await read($, ajustes))
    const [oscuro, acentoTema] = TEMAS[id]?.muestra ?? ['#1d1c1a', '#d8d3ca']
    const chip = (key: string, etiqueta: string, activo: boolean) =>
      Button({
        key,
        label: activo ? `${etiqueta} ✓` : etiqueta,
        plain: true,
        onPress: () => {},
        children: [Box({ borderStyle: 'round', borderColor: activo ? acentoTema : '#ffffff24', backgroundColor: activo ? acentoTema : '#ffffff12', paddingX: 'sm', paddingY: 'xs', children: [Text({ ...(activo ? { color: oscuro, weight: 'semibold' as const } : {}), children: [etiqueta] })] })],
      })
    const tarjeta = (n: string, nombre: string, descripcion: string, acento: string) => {
      const enUso = n === id
      const miniatura = n === ORIGINAL ? MINIATURA_ORIGINAL : MINIATURAS[n]
      const fuera = aj.excluidos.includes(n)
      return Box({
        key: `t-${n}`,
        flexDirection: 'column',
        width: '48%',
        gap: 'xs',
        padding: 'sm',
        borderStyle: 'round',
        borderColor: enUso ? acento : '#ffffff1a',
        hover: { borderColor: acento, backgroundColor: '#ffffff0a' },
        children: [
          Button({
            key: `usar-${n}`,
            label: enUso ? `${nombre} ${t.enUso}` : `${t.usar} ${nombre}`,
            plain: true,
            onPress: () => {},
            children: [Box({ flexDirection: 'column', gap: 'xs', children: [...(Svg && miniatura ? [Svg({ source: miniatura, alt: descripcion })] : [])] })],
          }),
          Box({
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 2,
            children: [
              Text({ weight: 'semibold', ...(enUso ? { color: acento } : {}), wrap: 'truncate-end', children: [`${nombre}${enUso ? ' ✓' : ''}`] }),
              ...(TEMAS[n] === undefined ? [] : [Button({ key: `azar-${n}`, label: fuera ? t.fueraAzar : t.enAzar, plain: true, dimColor: true, onPress: () => {} })]),
            ],
          }),
        ],
      })
    }

    const galeria = Box({
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 'sm',
      children: [
        ...Object.entries(TEMAS).map(([n, m]) => tarjeta(n, textoTema(i, n)?.nombre ?? n, textoTema(i, n)?.descripcion ?? '', m.muestra[1])),
        tarjeta(ORIGINAL, t.original.nombre, t.original.descripcion, '#8fb4ff'),
      ],
    })

    const opcion = (campo: Campo, valor: string | boolean | number, etiqueta: string) => chip(`aj-${campo}-${valor}`, etiqueta, aj[campo] === valor)
    const fila = (campo: Campo, botones: ReturnType<typeof opcion>[]) =>
      Box({
        key: `f-${campo}`,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 'md',
        paddingX: 1,
        paddingY: 'xs',
        hover: { backgroundColor: '#ffffff08' },
        children: [
          Box({ flexDirection: 'column', flexShrink: 1, children: [Text({ children: [t.campos[campo]] }), Text({ dimColor: true, size: 'footnote', children: [t.ayudas[campo]] })] }),
          Box({ flexDirection: 'row', flexShrink: 0, gap: 'xs', children: botones }),
        ],
      })
    const siNo = (campo: 'animaciones' | 'eventos' | 'indicador' | 'clawd' | 'hora') => fila(campo, [opcion(campo, true, t.valores.si), opcion(campo, false, t.valores.no)])
    const fijo = TEMAS[aj.tema] !== undefined || aj.tema === ORIGINAL
    const temaFijo = fijo && aj.tema !== id ? `${t.valores.fijo}: ${textoTema(i, aj.tema)?.nombre ?? t.original.nombre}` : t.valores.este
    const panelAjustes = Box({
      key: 'ajustes',
      flexDirection: 'column',
      gap: 'xs',
      paddingTop: 'sm',
      children: [
        Box({
          key: 'ajustes-lista',
          flexDirection: 'column',
          gap: 'xs',
          paddingY: 'xs',
          borderStyle: 'round',
          borderColor: '#ffffff22',
          children: [
            fila('tema', [opcion('tema', 'random', t.valores.random), opcion('tema', 'last', t.valores.last), chip(`aj-tema-${id}`, temaFijo, fijo)]),
            fila('vidrio', (['off', 'light', 'normal', 'strong'] as const).map(v => opcion('vidrio', v, t.valores[v]))),
            fila('banda', (['off', 'light', 'strong'] as const).map(v => opcion('banda', v, t.valores[v]))),
            siNo('animaciones'),
            siNo('eventos'),
            siNo('indicador'),
            siNo('clawd'),
            siNo('hora'),
            fila('inactivo', MINUTOS.map(m => opcion('inactivo', m, `${m} min`))),
          ],
        }),
      ],
    })

    const enAjustes = requestId === PANEL_AJUSTES
    const pestanas = Box({ flexDirection: 'row', gap: 'xs', children: [chip('pes-galeria', t.selector, !enAjustes), chip('pes-ajustes', t.ajustes, enAjustes)] })
    const fondo = TEMAS[id]?.panel
    return Box({ key: 'fondo', flexDirection: 'column', gap: 'sm', minHeight: '100%', ...(fondo === undefined ? {} : { backgroundColor: fondo, padding: 'sm' }), children: [pestanas, enAjustes ? panelAjustes : galeria] })
  })

  on('ui.press', async ($, e, next) => {
    if (e.plugin !== $.plugin.name) return next(e)
    const a = /^aj-(tema|vidrio|banda|animaciones|eventos|indicador|clawd|hora|inactivo)-(.+)$/.exec(e.element)
    if (a?.[1] !== undefined && a[2] !== undefined) {
      const campo = a[1] as Campo
      const valor = campo === 'tema' || campo === 'vidrio' || campo === 'banda' ? a[2] : campo === 'inactivo' ? Number(a[2]) : a[2] === 'true'
      await guardarAjustes($, { [campo]: valor })
      if (campo === 'inactivo' && !(await leer($)).trabajando) programarInactivo($)
      const id = await read($, actual)
      if (campo === 'vidrio' && TEMAS[id] !== undefined) await aplicar($, id, await idioma($, options.language))
      return { element: e.element }
    }
    const z = /^azar-(.+)$/.exec(e.element)?.[1]
    if (z !== undefined) {
      await guardarAjustes($, { excluidos: config.excluidos.includes(z) ? config.excluidos.filter(n => n !== z) : [...config.excluidos, z] })
      return { element: e.element }
    }
    if (e.element === 'sel-ant' || e.element === 'sel-sig') {
      const paginas = Math.ceil(idsSelector().length / POR_PAGINA)
      await update($, pagina, p => (p + (e.element === 'sel-sig' ? 1 : paginas - 1)) % paginas)
      return { element: e.element }
    }
    if (e.element === 'abrir') {
      if (await read($, eligiendo)) await update($, eligiendo, () => false)
      else await abrirSelector($)
      return { element: e.element }
    }
    if (e.element === 'pes-galeria' || e.element === 'pes-ajustes') {
      const [abre, cierra] = e.element === 'pes-ajustes' ? [PANEL_AJUSTES, PANEL] : [PANEL, PANEL_AJUSTES]
      await abrirPanel($, await idioma($, options.language), abre)
      await $.ui.close({ id: cierra })
      return { element: e.element }
    }
    if (e.element === 'sel-azar') {
      await aplicar($, alAzar(await read($, actual)), await idioma($, options.language), true)
      await abrirSelector($)
      return { element: e.element }
    }
    if (e.element === 'sel-cerrar' || e.element === 'sel-ajustes') {
      await update($, eligiendo, () => false)
      if (e.element === 'sel-ajustes') await abrirPanel($, await idioma($, options.language), PANEL_AJUSTES)
      return { element: e.element }
    }
    const s = /^sel-(.+)$/.exec(e.element)?.[1]
    if (s !== undefined) {
      await aplicar($, s, await idioma($, options.language), true)
      return { element: e.element }
    }
    const m = /^usar-(.+)$/.exec(e.element)
    if (m?.[1] === undefined) return next(e)
    await aplicar($, m[1], await idioma($, options.language), true)
    return { element: e.element }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !(await read($, eligiendo))) return next(e)
    const el = $.ui.resolve(e)
    const { Box, Button, Text } = el
    const Svg = 'Svg' in el ? el.Svg : undefined
    const id = await read($, actual)
    const i = await idioma($, options.language)
    const t = TEXTOS[i]
    const ids = idsSelector()
    const paginas = Math.ceil(ids.length / POR_PAGINA)
    const p = Math.min(await read($, pagina), paginas - 1)
    const visibles = ids.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA)
    const tarjeta = (n: string) => {
      const nombre = textoTema(i, n)?.nombre ?? n
      const enUso = n === id
      const acento = TEMAS[n]?.muestra[1] ?? '#c9c4bc'
      const imagen = n === ORIGINAL ? TARJETA_ORIGINAL : TARJETAS[n]
      return Box({
        key: `c-${n}`,
        flexDirection: 'column',
        width: '16%',
        gap: 'xs',
        borderStyle: 'round',
        borderColor: enUso ? acento : '#ffffff1f',
        hover: { borderColor: acento },
        padding: 'xs',
        children: [
          Button({
            key: `sel-${n}`,
            label: `${nombre}${enUso ? ' ✓' : ''}`,
            plain: true,
            onPress: () => {},
            children: [
              Box({
                flexDirection: 'column',
                gap: 'xs',
                children: [
                  ...(Svg && imagen ? [Svg({ source: imagen, alt: nombre })] : []),
                  Text({ ...(enUso ? { color: acento } : {}), wrap: 'truncate-end', children: [`${nombre}${enUso ? ' ✓' : ''}`] }),
                ],
              }),
            ],
          }),
        ],
      })
    }
    return Box({
      flexDirection: 'column',
      gap: 'sm',
      paddingX: 'sm',
      paddingY: 'xs',
      borderStyle: 'round',
      children: [
        Box({
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          children: [
            Text({ weight: 'semibold', children: [t.selector] }),
            Box({
              flexDirection: 'row',
              gap: 'xs',
              alignItems: 'center',
              children: [
                Button({ key: 'sel-azar', label: t.valores.random, plain: true, dimColor: true, onPress: () => {} }),
                Button({ key: 'sel-ant', label: '‹', plain: true, dimColor: true, onPress: () => {} }),
                Text({ dimColor: true, children: [`${p + 1}/${paginas}`] }),
                Button({ key: 'sel-sig', label: '›', plain: true, dimColor: true, onPress: () => {} }),
                Button({ key: 'sel-ajustes', label: t.ajustes, plain: true, dimColor: true, onPress: () => {} }),
                Button({ key: 'sel-cerrar', label: t.cerrar, role: 'dismiss', onPress: () => {} }),
              ],
            }),
          ],
        }),
        Box({ flexDirection: 'row', flexWrap: 'nowrap', gap: 'xs', children: visibles.map(tarjeta) }),
      ],
    })
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const tema = TEMAS[e.props.scene]
    if (e.props.plugin !== $.plugin.name || tema === undefined) return next(e)
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const { Svg } = $.ui.resolve(e)
    const i = await idioma($, options.language)
    const aj = normalizarAjustes(await read($, ajustes))
    const ahora = await $.clock.now()
    await read($, hora)
    const reglas = (aj.animaciones ? '' : '*{animation:none!important}') + (aj.indicador ? '' : '.ind{display:none}') + (aj.clawd ? fasesClawd(ahora) : '')
    const capa = e.surface === 'desktop' ? banda(tema.muestra[0], BANDAS[aj.banda], tema.refuerzo) : ''
    const dibujo = tema.escena({ ...(await leer($)), idioma: i, clawd: aj.clawd }, ahora).replace('</style>', `${reglas}</style>`)
    const svg = aj.hora && tema.horizonte !== undefined ? conTinte(dibujo, minutoLocal(ahora), tema.horizonte) : dibujo
    const source = capa === '' ? svg : svg.replace(/<\/svg>\s*$/, `${capa}</svg>`)
    // En el móvil el patrón puede salir borroso: solo se usa en el Chromium de la app de escritorio.
    return Svg({ source: e.surface === 'desktop' ? guardarQuietas(source) : source, alt: textoTema(i, e.props.scene)?.descripcion ?? '', isInteractive: true })
  })
}
