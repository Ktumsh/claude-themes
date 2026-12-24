import type { Idioma } from './comun.ts'

type Par = { nombre: string; descripcion: string }

type Id = 'cordillera' | 'atacama' | 'aurora' | 'galaxia' | 'oceano' | 'neon' | 'volcan' | 'tormenta' | 'nevada' | 'bosque' | 'faro' | 'luna' | 'ocaso' | 'lavanda' | 'cerezos' | 'acuarela' | 'servidores' | 'reloj' | 'abisal' | 'biblioteca' | 'fragua' | 'invernadero' | 'astillero'

type Campo = 'tema' | 'vidrio' | 'banda' | 'animaciones' | 'eventos' | 'indicador' | 'clawd' | 'hora' | 'inactivo'

type Textos = {
  comando: string
  comandoDescripcion: string
  pista: string
  panel: string
  usar: string
  enUso: string
  enAzar: string
  fueraAzar: string
  original: Par
  sesion: (nombre: string) => string
  noExiste: (id: string) => string
  ajustes: string
  campos: Record<Campo, string>
  ayudas: Record<Campo, string>
  selector: string
  cerrar: string
  sinDibujo: (nombre: string, motivo: string) => string
  valores: Record<'random' | 'last' | 'este' | 'fijo' | 'off' | 'light' | 'normal' | 'strong' | 'si' | 'no', string>
  temas: Record<Id, Par>
}

export const TEXTOS: Record<Idioma, Textos> = {
  es: {
    comando: 'tema',
    comandoDescripcion: 'Cambia el tema de la app',
    pista: '[nombre]',
    panel: 'Elige un tema',
    usar: 'Usar',
    enUso: '✓ En uso',
    enAzar: 'En el azar',
    fueraAzar: 'Fuera del azar',
    original: { nombre: 'Original', descripcion: 'El look propio de la app, sin fondo' },
    sesion: nombre => `Tema: ${nombre} (solo en esta sesión).`,
    noExiste: id => `No existe el tema "${id}".`,
    ajustes: 'Ajustes',
    selector: 'Temas',
    cerrar: 'Cerrar',
    sinDibujo: (nombre, motivo) => `${nombre}: esta ventana no dibuja fondos (${motivo}).`,
    campos: { tema: 'Tema al iniciar', vidrio: 'Vidrio', banda: 'Banda del chat', animaciones: 'Animaciones', eventos: 'Eventos', indicador: 'Indicador', clawd: 'Clawd', hora: 'Hora del día', inactivo: 'Inactivo tras' },
    ayudas: { tema: 'Qué tema se abre en cada sesión nueva. "En el azar", en cada tarjeta, lo saca del azar, y otro clic lo devuelve', vidrio: 'Cuánto empaña la escena el panel de la conversación', banda: 'Oscurece la escena detrás de la conversación, sin desenfocarla, para leer mejor', animaciones: 'Con No la escena queda quieta, pero sigue reaccionando', eventos: 'Efectos al terminar un turno, hacer commit, push o PR, compactar, fallar una herramienta o correr tests', indicador: 'CONTEXTO y LÍMITE 5 H en la esquina', clawd: 'El cangrejo de Claude trabaja en la escena, con un ayudante por cada subagente', hora: 'Tiñe el cielo de rosa al amanecer (05:30 a 08:00) y de naranja al atardecer (18:00 a 20:30), según la hora del equipo', inactivo: 'Minutos sin turnos para que la escena se calme y Clawd se duerma' },
    valores: { random: 'Al azar', last: 'El último', este: 'Este', fijo: 'Fijo', off: 'Sin', light: 'Ligero', normal: 'Normal', strong: 'Fuerte', si: 'Sí', no: 'No' },
    temas: {
      cordillera: { nombre: 'Cordillera', descripcion: 'La nieve baja por la cordillera con el contexto, la luna y la ventana del refugio se apagan con tu límite y suben andinistas cuando trabajas' },
      atacama: { nombre: 'Atacama', descripcion: 'La laguna del salar crece con el contexto, la luna sale tras el volcán y apaga la Vía Láctea con tu límite, y el observatorio abre su cúpula y enciende el láser cuando trabajas' },
      aurora: { nombre: 'Aurora', descripcion: 'Las cortinas de la aurora crecen y se pliegan con el contexto, y la cabaña se queda sin luz ni humo según tu límite' },
      galaxia: { nombre: 'Galaxia', descripcion: 'Los brazos de la espiral crecen y se definen con el contexto, la nebulosa se apaga con tu límite y el núcleo lanza chorros cuando trabajas' },
      oceano: { nombre: 'Océano', descripcion: 'El agua cubre un naufragio con el contexto, la boya y el plancton se apagan con tu límite y un farol sumergido atrae a los peces cuando trabajas' },
      neon: { nombre: 'Neón', descripcion: 'Las ventanas se encienden con el contexto y los tubos de neón fallan uno a uno con tu límite' },
      volcan: { nombre: 'Volcán', descripcion: 'La lava baja con el contexto; la ceniza cubre el cielo y el pueblo se apaga según tu límite' },
      tormenta: { nombre: 'Tormenta', descripcion: 'La tormenta avanza con el contexto hasta cubrir el cielo y la lluvia inunda el camino, las nubes tapan la luna y se apagan las ventanas de la granja con tu límite, y la lluvia se inclina cuando Claude trabaja' },
      nevada: { nombre: 'Nevada', descripcion: 'La nieve carga los abetos, cubre el suelo y el letrero con el contexto, la fogata se consume con tu límite y el viento levanta nieve de las cumbres cuando Claude trabaja' },
      bosque: { nombre: 'Bosque', descripcion: 'La niebla se espesa con el contexto, las luciérnagas se apagan con tu límite y brillan más cuando trabajas' },
      faro: { nombre: 'Faro', descripcion: 'El oleaje crece con el contexto y la espuma trepa por las rocas, el haz del faro se acorta y se apaga con tu límite, y gira más rápido con la casa del farero encendida cuando Claude trabaja' },
      luna: { nombre: 'Luna entre nubes', descripcion: 'La luna sube y se vuelve plateada con el contexto, las ninfeas del lago se cierran con tu límite y las nubes corren y el agua se ondula cuando trabajas' },
      ocaso: { nombre: 'Dunas al ocaso', descripcion: 'El sol se hunde tras las dunas y las sombras se alargan con el contexto, el oasis se seca con tu límite y el viento levanta arena de las crestas cuando Claude trabaja' },
      lavanda: { nombre: 'Lavanda', descripcion: 'Las hileras de lavanda florecen con el contexto, los ramos que se secan en el galpón se descuelgan uno a uno con tu límite y ráfagas de viento recorren el campo cuando Claude trabaja' },
      cerezos: { nombre: 'Cerezos', descripcion: 'Los cerezos florecen con el contexto, los faroles de papel se apagan uno a uno con tu límite, y la brisa suelta más pétalos y se enciende el farol de piedra cuando Claude trabaja' },
      acuarela: { nombre: 'Acuarela', descripcion: 'La acuarela del caballete avanza con el contexto, la hora azul se vuelve noche y se encienden las ventanas del pueblo con tu límite, y el farol del caballete se enciende cuando Claude trabaja' },
      servidores: { nombre: 'Sala de servidores', descripcion: 'Los racks y el núcleo se llenan de servidores con el contexto, las barras de luz se apagan una a una con tu límite, y la luz sube por el núcleo mientras Clawd teclea cuando Claude trabaja' },
      reloj: { nombre: 'Torre del reloj', descripcion: 'El tren de engranajes se completa con el contexto, la pesa que mueve el reloj baja con tu límite, y el péndulo y las ruedas van más rápido cuando Claude trabaja' },
      abisal: { nombre: 'Abisal', descripcion: 'El batiscafo baja con el contexto, del agua clara al fondo de la fosa, sus focos y su batería se agotan con tu límite, y Clawd maneja el brazo y barre con los focos cuando Claude trabaja' },
      biblioteca: { nombre: 'Biblioteca', descripcion: 'Los libros salen de los estantes y se apilan con el contexto, una vela con una marca por hora se consume con tu límite, y Clawd recorre el libro abierto mientras la pluma escribe cuando Claude trabaja' },
      fragua: { nombre: 'Fragua', descripcion: 'La espada avanza con el contexto, de barra al rojo a hoja pulida, el carbón se consume hora a hora con tu límite, y Clawd martilla entre chispas mientras sopla el fuelle cuando Claude trabaja' },
      invernadero: { nombre: 'Invernadero', descripcion: 'Las plantas crecen con el contexto, de brotes en maceteros a una selva que toca el techo de vidrio, el estanque de riego se vacía hora a hora con tu límite, y Clawd riega bajo las luces de cultivo cuando Claude trabaja' },
      astillero: { nombre: 'Astillero', descripcion: 'Un barco de madera se arma con el contexto, de la quilla a las velas, el acopio de tablones se gasta hora a hora con tu límite, y Clawd pinta desde el andamio a la luz del farol cuando Claude trabaja' },
    },
  },
  en: {
    comando: 'theme',
    comandoDescripcion: "Change the app's theme",
    pista: '[name]',
    panel: 'Choose a theme',
    usar: 'Use',
    enUso: '✓ In use',
    enAzar: 'In Random',
    fueraAzar: 'Not in Random',
    original: { nombre: 'Original', descripcion: "The app's own look, no backdrop" },
    sesion: nombre => `Theme: ${nombre} (this session only).`,
    noExiste: id => `No such theme "${id}".`,
    ajustes: 'Settings',
    selector: 'Themes',
    cerrar: 'Close',
    sinDibujo: (nombre, motivo) => `${nombre}: this window doesn't draw backdrops (${motivo}).`,
    campos: { tema: 'Start theme', vidrio: 'Glass', banda: 'Chat band', animaciones: 'Motion', eventos: 'Events', indicador: 'Readout', clawd: 'Clawd', hora: 'Time of day', inactivo: 'Idle after' },
    ayudas: { tema: 'Which theme opens in each new session. "In Random" on each card takes it out, another click brings it back', vidrio: "How much the conversation panel frosts the scene", banda: 'Darkens the scene behind the conversation, without blurring it, so it reads better', animaciones: 'Off keeps the scene still, still reacting to your session', eventos: 'Effects on turn end, commits, pushes and PRs, compaction, tool errors and test runs', indicador: 'CONTEXT and 5H LIMIT in the corner', clawd: "Claude's crab works in the scene, with a helper for each subagent", hora: "Tints the sky pink at dawn (05:30 to 08:00) and orange at dusk (18:00 to 20:30), by your computer's clock", inactivo: 'Minutes without turns before the scene calms down and Clawd falls asleep' },
    valores: { random: 'Random', last: 'Last used', este: 'This one', fijo: 'Fixed', off: 'None', light: 'Light', normal: 'Normal', strong: 'Strong', si: 'On', no: 'Off' },
    temas: {
      cordillera: { nombre: 'Mountains', descripcion: 'The snow creeps down the peaks with your context, the moon and the hut window fade with your limit and climbers head up when Claude works' },
      atacama: { nombre: 'Atacama', descripcion: 'The salt-flat lagoon grows with your context, the moon rises behind the volcano and fades the Milky Way with your limit, and the observatory opens its dome and fires its laser when you work' },
      aurora: { nombre: 'Aurora', descripcion: 'The aurora curtains grow and fold with your context, and the cabin loses its light and smoke as your limit fills' },
      galaxia: { nombre: 'Galaxy', descripcion: 'The spiral arms grow and sharpen with your context, the nebula fades with your limit and the core shoots jets when you work' },
      oceano: { nombre: 'Ocean', descripcion: 'The water rises over a shipwreck with your context, the buoy light and the plankton fade as your limit fills and a sunken lantern draws the fish when you work' },
      neon: { nombre: 'Neon', descripcion: 'The windows light up with your context and the neon tubes fail one by one as your limit fills' },
      volcan: { nombre: 'Volcano', descripcion: 'The lava runs down with your context; ash covers the sky and the town goes dark as your limit fills' },
      tormenta: { nombre: 'Storm', descripcion: 'The storm rolls in with your context until it covers the sky and the rain floods the track, clouds close over the moon and the farmhouse windows dim as your limit fills, and the rain slants while Claude works' },
      nevada: { nombre: 'Snowfall', descripcion: 'Snow weighs down the firs and covers the ground and the sign with your context, the campfire burns down as your limit fills and the wind blows snow off the peaks when Claude works' },
      bosque: { nombre: 'Forest', descripcion: 'The fog thickens with your context, the fireflies fade with your limit and glow brighter when you work' },
      faro: { nombre: 'Lighthouse', descripcion: "The swell builds with your context and spray climbs the rocks, the lighthouse beam shortens and dims as your limit fills, and it turns faster with the keeper's house lit while Claude works" },
      luna: { nombre: 'Moonlit Clouds', descripcion: 'The moon climbs and turns silver with your context, the water lilies close as your limit fills, and the clouds race and the lake ripples when you work' },
      ocaso: { nombre: 'Dusk Dunes', descripcion: 'The sun sinks behind the dunes and the shadows stretch with your context, the oasis dries up as your limit fills and the wind lifts sand off the crests when Claude works' },
      lavanda: { nombre: 'Lavender', descripcion: 'The lavender rows bloom with your context, the bunches drying in the barn come down one by one as your limit fills, and gusts of wind roll across the field while Claude works' },
      cerezos: { nombre: 'Cherry Blossoms', descripcion: 'The cherry trees bloom with your context, the paper lanterns go out one by one as your limit fills, and the breeze sheds more petals and the stone lantern lights up while Claude works' },
      acuarela: { nombre: 'Watercolor', descripcion: 'The watercolor on the easel fills in with your context, the blue hour turns to night and the village windows light up as your limit fills, and the easel lantern lights up while Claude works' },
      servidores: { nombre: 'Server Room', descripcion: 'The racks and the core fill with servers as your context grows, the light bars go out one by one as your limit fills, and light climbs the core while Clawd types when Claude works' },
      reloj: { nombre: 'Clock Tower', descripcion: 'The gear train is completed as your context grows, the weight that drives the clock comes down as your limit fills, and the pendulum and the wheels go faster while Claude works' },
      abisal: { nombre: 'Abyss', descripcion: 'The submersible dives as your context grows, from clear water to the bottom of the trench, its spotlights and battery run down as your limit fills, and Clawd works the arm and sweeps the lights while Claude works' },
      biblioteca: { nombre: 'Library', descripcion: 'Books leave the shelves and pile up as your context grows, a candle with one mark per hour burns down as your limit fills, and Clawd walks the open book while the quill writes when Claude works' },
      fragua: { nombre: 'Forge', descripcion: 'The sword takes shape as your context grows, from red-hot bar to polished blade, the charcoal burns down hour by hour as your limit fills, and Clawd hammers out sparks while the bellows blow when Claude works' },
      invernadero: { nombre: 'Greenhouse', descripcion: 'The plants grow with your context, from sprouts in pots to a jungle that touches the glass roof, the watering tank drains hour by hour as your limit fills, and Clawd waters under the grow lights when Claude works' },
      astillero: { nombre: 'Shipyard', descripcion: 'A wooden ship is built as your context grows, from keel to sails, the stack of planks is used up hour by hour as your limit fills, and Clawd paints from the scaffold by lantern light when Claude works' },
    },
  },
}

export const ALIAS: Record<string, string> = {
  ocean: 'oceano',
  volcano: 'volcan',
  storm: 'tormenta',
  snowfall: 'nevada',
  forest: 'bosque',
  galaxy: 'galaxia',
  mountains: 'cordillera',
  lighthouse: 'faro',
  moon: 'luna',
  'moonlit-clouds': 'luna',
  dusk: 'ocaso',
  'dusk-dunes': 'ocaso',
  lavender: 'lavanda',
  'cherry-blossoms': 'cerezos',
  watercolor: 'acuarela',
  'server-room': 'servidores',
  'clock-tower': 'reloj',
  abyss: 'abisal',
  library: 'biblioteca',
  forge: 'fragua',
  greenhouse: 'invernadero',
  shipyard: 'astillero',
}

export const textoTema = (i: Idioma, id: string): Par | undefined =>
  id === 'original' ? TEXTOS[i].original : (TEXTOS[i].temas as Record<string, Par | undefined>)[id]
