import type { Idioma } from './comun.ts'

type Par = { nombre: string; descripcion: string }

type Id = 'cordillera' | 'atacama' | 'aurora' | 'galaxia' | 'oceano' | 'neon' | 'volcan' | 'tormenta' | 'nevada' | 'bosque' | 'faro' | 'digital' | 'luna' | 'ocaso' | 'cerezos' | 'lavanda' | 'acuarela'

type Textos = {
  comando: string
  comandoDescripcion: string
  pista: string
  panel: string
  usar: string
  enUso: string
  original: Par
  sesion: (nombre: string) => string
  noExiste: (id: string) => string
  ajustes: string
  campos: Record<'tema' | 'vidrio' | 'animaciones' | 'eventos' | 'indicador', string>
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
    original: { nombre: 'Original', descripcion: 'El look propio de la app, sin fondo' },
    sesion: nombre => `Tema: ${nombre} (solo en esta sesión).`,
    noExiste: id => `No existe el tema "${id}".`,
    ajustes: 'Ajustes',
    campos: { tema: 'Tema al iniciar', vidrio: 'Vidrio', animaciones: 'Animaciones', eventos: 'Eventos', indicador: 'Indicador' },
    valores: { random: 'Al azar', last: 'El último', este: 'Este', fijo: 'Fijo', off: 'Sin', light: 'Ligero', normal: 'Normal', strong: 'Fuerte', si: 'Sí', no: 'No' },
    temas: {
      cordillera: { nombre: 'Cordillera', descripcion: 'La nieve baja por la cordillera con el contexto, la luna y la ventana del refugio se apagan con tu límite y suben andinistas cuando trabajas' },
      atacama: { nombre: 'Atacama', descripcion: 'La laguna del salar crece con el contexto, la Vía Láctea se apaga con tu límite y el observatorio enciende su láser cuando trabajas' },
      aurora: { nombre: 'Aurora', descripcion: 'Las cortinas de la aurora crecen y se pliegan con el contexto, y la cabaña se queda sin luz ni humo según tu límite' },
      galaxia: { nombre: 'Galaxia', descripcion: 'Los brazos de la espiral crecen y se definen con el contexto, la nebulosa se apaga con tu límite y el núcleo lanza chorros cuando trabajas' },
      oceano: { nombre: 'Océano', descripcion: 'El agua sube con el contexto, la boya y el plancton se apagan con tu límite y el faro barre el mar cuando trabajas' },
      neon: { nombre: 'Neón', descripcion: 'Las ventanas se encienden con el contexto y los tubos de neón fallan uno a uno con tu límite' },
      volcan: { nombre: 'Volcán', descripcion: 'La lava baja con el contexto; la ceniza cubre el cielo y el pueblo se apaga según tu límite' },
      tormenta: { nombre: 'Tormenta', descripcion: 'La tormenta arrecia con el contexto, la lluvia se inclina y la granja enciende otra luz cuando trabajas, y el claro de luna y su ventana se apagan con tu límite' },
      nevada: { nombre: 'Nevada', descripcion: 'La nieve carga los abetos, cubre el suelo y el letrero con el contexto, la fogata se consume con tu límite y el viento levanta nieve de las cumbres cuando Claude trabaja' },
      bosque: { nombre: 'Bosque', descripcion: 'La niebla se espesa con el contexto, las luciérnagas se apagan con tu límite y brillan más cuando trabajas' },
      faro: { nombre: 'Faro', descripcion: 'El oleaje crece con el contexto y la espuma trepa por las rocas, el haz del faro se acorta y se apaga con tu límite, y gira más rápido con la casa del farero encendida cuando Claude trabaja' },
      digital: { nombre: 'Lluvia digital', descripcion: 'La lluvia de caracteres cubre más pantalla con el contexto, el fósforo pierde brillo y deja columnas grises congeladas según tu límite, y la lluvia se acelera y enciende más cabezas cuando trabajas' },
      luna: { nombre: 'Luna entre nubes', descripcion: 'La luna sube y se vuelve plateada con el contexto, las ninfeas del lago se cierran con tu límite y las nubes corren y el agua se ondula cuando trabajas' },
      ocaso: { nombre: 'Dunas al ocaso', descripcion: 'El sol se hunde tras las dunas y las sombras se alargan con el contexto, el oasis se seca con tu límite y el viento levanta arena de las crestas cuando Claude trabaja' },
      cerezos: { nombre: 'Cerezos', descripcion: 'Los cerezos florecen con el contexto, los faroles de papel se apagan uno a uno con tu límite y la brisa suelta más pétalos cuando Claude trabaja' },
      lavanda: { nombre: 'Lavanda', descripcion: 'Las hileras de lavanda florecen con el contexto, los ramos que se secan en el galpón se descuelgan uno a uno con tu límite y ráfagas de viento recorren el campo cuando Claude trabaja' },
      acuarela: { nombre: 'Acuarela', descripcion: 'Las manchas de pigmento se expanden y se funden con el contexto, la paleta se seca y la pintura nueva pierde color con tu límite, y el papel se moja y caen más gotas cuando Claude trabaja' },
    },
  },
  en: {
    comando: 'theme',
    comandoDescripcion: "Change the app's theme",
    pista: '[name]',
    panel: 'Choose a theme',
    usar: 'Use',
    enUso: '✓ In use',
    original: { nombre: 'Original', descripcion: "The app's own look, no backdrop" },
    sesion: nombre => `Theme: ${nombre} (this session only).`,
    noExiste: id => `No such theme "${id}".`,
    ajustes: 'Settings',
    campos: { tema: 'Start theme', vidrio: 'Glass', animaciones: 'Motion', eventos: 'Events', indicador: 'Readout' },
    valores: { random: 'Random', last: 'Last used', este: 'This one', fijo: 'Fixed', off: 'None', light: 'Light', normal: 'Normal', strong: 'Strong', si: 'On', no: 'Off' },
    temas: {
      cordillera: { nombre: 'Mountains', descripcion: 'The snow creeps down the peaks with your context, the moon and the hut window fade with your limit and climbers head up when Claude works' },
      atacama: { nombre: 'Atacama', descripcion: 'The salt-flat lagoon grows with your context, the Milky Way fades with your limit and the observatory fires its laser when you work' },
      aurora: { nombre: 'Aurora', descripcion: 'The aurora curtains grow and fold with your context, and the cabin loses its light and smoke as your limit fills' },
      galaxia: { nombre: 'Galaxy', descripcion: 'The spiral arms grow and sharpen with your context, the nebula fades with your limit and the core shoots jets when you work' },
      oceano: { nombre: 'Ocean', descripcion: 'The water rises with your context, the buoy light and the plankton fade as your limit fills and the lighthouse sweeps the sea when you work' },
      neon: { nombre: 'Neon', descripcion: 'The windows light up with your context and the neon tubes fail one by one as your limit fills' },
      volcan: { nombre: 'Volcano', descripcion: 'The lava runs down with your context; ash covers the sky and the town goes dark as your limit fills' },
      tormenta: { nombre: 'Storm', descripcion: 'The storm builds with your context, the rain slants and the farmhouse lights another window while you work, and the moonlit gap and its window fade as your limit fills' },
      nevada: { nombre: 'Snowfall', descripcion: 'Snow weighs down the firs and covers the ground and the sign with your context, the campfire burns down as your limit fills and the wind blows snow off the peaks when Claude works' },
      bosque: { nombre: 'Forest', descripcion: 'The fog thickens with your context, the fireflies fade with your limit and glow brighter when you work' },
      faro: { nombre: 'Lighthouse', descripcion: "The swell builds with your context and spray climbs the rocks, the lighthouse beam shortens and dims as your limit fills, and it turns faster with the keeper's house lit while Claude works" },
      digital: { nombre: 'Digital Rain', descripcion: 'The glyph rain fills more of the screen with your context, the phosphor dims and leaves frozen grey columns as your limit runs down, and the rain speeds up with more glowing heads when you work' },
      luna: { nombre: 'Moonlit Clouds', descripcion: 'The moon climbs and turns silver with your context, the water lilies close as your limit fills, and the clouds race and the lake ripples when you work' },
      ocaso: { nombre: 'Dusk Dunes', descripcion: 'The sun sinks behind the dunes and the shadows stretch with your context, the oasis dries up as your limit fills and the wind lifts sand off the crests when Claude works' },
      cerezos: { nombre: 'Cherry Blossoms', descripcion: 'The cherry trees bloom with your context, the paper lanterns go out one by one with your limit and the breeze sheds more petals while Claude works' },
      lavanda: { nombre: 'Lavender', descripcion: 'The lavender rows bloom with your context, the bunches drying in the barn come down one by one as your limit fills, and gusts of wind roll across the field while Claude works' },
      acuarela: { nombre: 'Watercolor', descripcion: 'The pigment blooms spread and merge with your context, the palette dries up and new paint loses its color as your limit fills, and the paper gets wetter with more drops when Claude works' },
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
  'digital-rain': 'digital',
  moon: 'luna',
  'moonlit-clouds': 'luna',
  dusk: 'ocaso',
  'dusk-dunes': 'ocaso',
  'cherry-blossoms': 'cerezos',
  lavender: 'lavanda',
  watercolor: 'acuarela',
}

export const textoTema = (i: Idioma, id: string): Par | undefined =>
  id === 'original' ? TEXTOS[i].original : (TEXTOS[i].temas as Record<string, Par | undefined>)[id]
