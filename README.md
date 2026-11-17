# Claude Themes

Living animated backdrops for the Claude Code desktop app. Ten illustrated scenes sit behind the conversation and react to your session: how full the context window is, how much of your 5-hour limit you have used, whether Claude is working, and three events (end of turn, git commit, tool error). Every scene has its own metaphor for each signal and a small themed readout in the bottom-left corner.

<table>
<tr><td align="center"><a href="docs/screenshots/cordillera.jpg"><img src="docs/screenshots/cordillera.jpg" width="420" alt="Mountains"></a><br><b>Mountains</b> (<code>cordillera</code>)</td><td align="center"><a href="docs/screenshots/atacama.jpg"><img src="docs/screenshots/atacama.jpg" width="420" alt="Atacama"></a><br><b>Atacama</b> (<code>atacama</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/aurora.jpg"><img src="docs/screenshots/aurora.jpg" width="420" alt="Aurora"></a><br><b>Aurora</b> (<code>aurora</code>)</td><td align="center"><a href="docs/screenshots/galaxia.jpg"><img src="docs/screenshots/galaxia.jpg" width="420" alt="Galaxy"></a><br><b>Galaxy</b> (<code>galaxia</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/oceano.jpg"><img src="docs/screenshots/oceano.jpg" width="420" alt="Ocean"></a><br><b>Ocean</b> (<code>oceano</code>)</td><td align="center"><a href="docs/screenshots/neon.jpg"><img src="docs/screenshots/neon.jpg" width="420" alt="Neon"></a><br><b>Neon</b> (<code>neon</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/volcan.jpg"><img src="docs/screenshots/volcan.jpg" width="420" alt="Volcano"></a><br><b>Volcano</b> (<code>volcan</code>)</td><td align="center"><a href="docs/screenshots/tormenta.jpg"><img src="docs/screenshots/tormenta.jpg" width="420" alt="Storm"></a><br><b>Storm</b> (<code>tormenta</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/nevada.jpg"><img src="docs/screenshots/nevada.jpg" width="420" alt="Snowfall"></a><br><b>Snowfall</b> (<code>nevada</code>)</td><td align="center"><a href="docs/screenshots/bosque.jpg"><img src="docs/screenshots/bosque.jpg" width="420" alt="Forest"></a><br><b>Forest</b> (<code>bosque</code>)</td></tr>
</table>

## What reacts to what

Each scene answers the same signals in its own way. Events last under three seconds: the end of a turn is subtle, a commit is a celebration, a tool error is an alert.

| Theme | Context | 5-hour limit | Claude is working | End of turn | Commit | Tool error |
| --- | --- | --- | --- | --- | --- | --- |
| **Mountains** (`cordillera`) | The snow creeps down the peaks | The moon wanes and the hut window dims | Climbers' headlamps head up the ridge and a second window lights | A shooting star | Three shooting stars | A serac breaks off the summit and an avalanche runs down the couloir |
| **Atacama** (`atacama`) | The salt-flat lagoon grows | The Milky Way fades | The observatory fires its laser | A satellite flares as it crosses | A fireball streaks across the sky | An earthquake shakes the salt flat |
| **Aurora** (`aurora`) | The curtains grow and new ones unfold | The cabin loses its light and smoke | The curtains ripple faster and brighten | A pulse of light runs along the curtain | The curtains break up: their rays stretch and flare | A red aurora flares above the green |
| **Galaxy** (`galaxia`) | The spiral arms grow outward | The nebula fades | The core shoots jets | A star is born in the nebula | A supernova in an arm | A red shockwave from the core |
| **Ocean** (`oceano`) | The water rises up the cliff | The buoy light and the plankton fade | The lighthouse beam sweeps, currents speed up, more fish and bubbles | A dolphin leaps | A pod of dolphins leaps | A shark's fin cuts the surface |
| **Neon** (`neon`) | The windows light up | The neon tubes flicker and die one by one | More traffic and heavier rain | A train leaves the station | Fireworks | Lightning strikes a mast and the block blacks out |
| **Volcano** (`volcan`) | Lava runs down the slopes and glows in the lake | Ash covers the sky and the lakeside town goes dark | The crater spatters lava and more embers rise | Lava bombs land on the slopes | A lava fountain | The ground shakes, bombs fly, lightning in the ash and a blackout in town |
| **Storm** (`tormenta`) | The clouds thicken and sink; rain, gusts and lightning inside the clouds grow | The moonlit gap closes and the farmhouse window dims | The rain slants and a second window lights up | Heat lightning inside the clouds | The clouds part and moonbeams fall | Lightning strikes the farm windmill and the power goes out |
| **Snowfall** (`nevada`) | Snow loads the firs, deepens on the ground and caps the sign | The campfire burns down to embers | The wind bends the snowfall and blows snow off the peaks | An owl glides between the firs | A fox runs and leaps over a drift | A load of snow slides off a branch and bursts on the ground |
| **Forest** (`bosque`) | The fog thickens | The fireflies fade | The fireflies glow brighter | A bat flies by | A swarm of fireflies rises | Red eyes open in the dark |

The readout shows CONTEXT and 5H LIMIT as percentages (or a dash when there is no data) and cross-fades the numbers when they change. Values move with smooth transitions; nothing jumps.

## Install

In a terminal session of Claude Code:

```
/plugin install themes --marketplace Ktumsh/claude-themes
```

From a shell:

```sh
claude plugin install themes --marketplace Ktumsh/claude-themes
```

Answer `y` to add the marketplace, then pick a scope. In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `Ktumsh/claude-themes`, then Add plugin.

## Use

- Click the 🎨 button at the bottom of the app to open the theme gallery.
- Or type `/theme <name>` (`/tema <name>` also works), for example `/theme ocean`. Spanish ids and English names both work.
- Each new session starts with the theme set under Settings (random by default). A choice you make applies to the current session.
- `Original` goes back to the app's own look.

### Settings

At the bottom of the 🎨 panel. They apply right away and are kept across sessions.

| Setting | Values | Default |
| --- | --- | --- |
| Start theme | Random, Last used, or the current theme fixed | Random |
| Glass | None, Light, Normal, Strong: how much the conversation panel frosts the scene | Light |
| Motion | On, Off: Off keeps the scene still, still reacting to your session | On |
| Events | On, Off: the end-of-turn, commit and tool-error effects | On |
| Readout | On, Off: the CONTEXT and 5H LIMIT readout | On |

The plugin also has a `language` option: `auto` (follows Claude Code's language, then your system), `en` or `es`. It changes the interface texts and the labels of the readout.

## Requirements

The Claude Code desktop app. The backdrops are drawn by the desktop app; other surfaces do not show them.

## Contributing

Ideas, bug reports and new themes are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for how to run the mod, the rules a theme must follow and the tools that check them.

## License

[MIT](LICENSE)

---

# Claude Themes (español)

Fondos animados vivos para la app de escritorio de Claude Code. Diez escenas ilustradas quedan detrás de la conversación y reaccionan a tu sesión: cuánto se ha llenado la ventana de contexto, cuánto de tu límite de 5 horas llevas usado, si Claude está trabajando y tres eventos (fin de turno, commit de git y error de una herramienta). Cada escena tiene su propia metáfora para cada señal y un pequeño indicador con el estilo del tema en la esquina inferior izquierda.

La galería, con una captura por tema, está arriba, en la versión en inglés.

## Qué reacciona a qué

Cada escena responde a las mismas señales a su manera. Los eventos duran menos de tres segundos: el fin de turno es sutil, el commit es una celebración y el error es una alerta.

| Tema | Contexto | Límite de 5 h | Claude trabaja | Fin de turno | Commit | Error |
| --- | --- | --- | --- | --- | --- | --- |
| **Cordillera** (`cordillera`) | La nieve baja por las montañas | La luna mengua y se apaga la ventana del refugio | Suben las linternas de los andinistas y se enciende otra ventana | Una estrella fugaz | Tres estrellas fugaces | Se desprende un serac de la cumbre y un alud baja por la canaleta |
| **Atacama** (`atacama`) | La laguna del salar crece | La Vía Láctea se apaga | El observatorio enciende su láser | Un satélite destella al cruzar | Un bólido cruza el cielo | Un temblor sacude el salar |
| **Aurora** (`aurora`) | Las cortinas crecen y se despliegan otras | La cabaña pierde luz y humo | Las cortinas ondean más rápido y brillan más | Un pulso de luz recorre la cortina | Las cortinas se desatan: estiran sus rayos y se encienden | Una aurora roja se enciende sobre la verde |
| **Galaxia** (`galaxia`) | Los brazos espirales crecen | La nebulosa se apaga | El núcleo lanza chorros | Nace una estrella en la nebulosa | Una supernova en un brazo | Una onda de choque roja desde el núcleo |
| **Océano** (`oceano`) | El agua sube por el acantilado | La luz de la boya y el plancton se apagan | El haz del faro barre, corrientes más rápidas, más peces y burbujas | Un delfín salta | Salta una manada de delfines | La aleta de un tiburón corta la superficie |
| **Neón** (`neon`) | Las ventanas se encienden | Los tubos de neón parpadean y mueren uno a uno | Más tráfico y lluvia más intensa | Un tren sale de la estación | Fuegos artificiales | Un rayo cae en un mástil y el barrio se apaga |
| **Volcán** (`volcan`) | La lava baja por las laderas y brilla en el lago | La ceniza cubre el cielo y el pueblo del lago se apaga | El cráter salpica lava y suben más brasas | Bombas de lava caen en las laderas | Una fuente de lava | Tiembla, vuelan bombas, cae un rayo en la ceniza y el pueblo se queda sin luz |
| **Tormenta** (`tormenta`) | Las nubes se espesan y bajan; crecen la lluvia, las ráfagas y los relámpagos dentro de las nubes | El claro de luna se cierra y la ventana de la granja se apaga | La lluvia se inclina y se enciende otra ventana | Relámpagos dentro de las nubes | Las nubes se abren y caen haces de luna | Un rayo cae en el molino y la granja se queda sin luz |
| **Nevada** (`nevada`) | La nieve carga los abetos, crece en el suelo y cubre el letrero | La fogata se consume hasta las brasas | El viento inclina la nevada y levanta nieve de las cumbres | Un búho planea entre los abetos | Un zorro corre y salta un ventisquero | Una carga de nieve resbala de una rama y estalla en el suelo |
| **Bosque** (`bosque`) | La niebla se espesa | Las luciérnagas se apagan | Las luciérnagas brillan más | Pasa un murciélago | Un enjambre de luciérnagas se eleva | Se abren unos ojos rojos en la oscuridad |

El indicador muestra CONTEXTO y LÍMITE 5 H en porcentaje (o un guion si no hay datos) y hace un fundido cruzado de los números al cambiar. Los valores se mueven con transiciones suaves; nada da saltos.

## Instalación

En una sesión de terminal de Claude Code:

```
/plugin install themes --marketplace Ktumsh/claude-themes
```

Desde una shell:

```sh
claude plugin install themes --marketplace Ktumsh/claude-themes
```

Responde `y` para agregar el marketplace y elige un alcance. En la app de escritorio, donde `/plugin` no funciona: haz clic en + junto al cuadro de texto, luego Plugins, Add marketplace con `Ktumsh/claude-themes` y después Add plugin.

## Uso

- Haz clic en el botón 🎨 al pie de la app para abrir la galería de temas.
- O escribe `/tema <nombre>` (también funciona `/theme <nombre>`), por ejemplo `/tema oceano`. Sirven tanto los ids en español como los nombres en inglés.
- Cada sesión nueva empieza con el tema que indiques en Ajustes (al azar por defecto). Lo que elijas vale para la sesión actual.
- `Original` vuelve al aspecto propio de la app.

### Ajustes

Al final del panel 🎨. Se aplican al instante y se mantienen entre sesiones.

| Ajuste | Valores | Por defecto |
| --- | --- | --- |
| Tema al iniciar | Al azar, El último, o el tema actual fijo | Al azar |
| Vidrio | Sin, Ligero, Normal, Fuerte: cuánto empaña la escena el panel de la conversación | Ligero |
| Animaciones | Sí, No: con No la escena queda quieta, pero sigue reaccionando a tu sesión | Sí |
| Eventos | Sí, No: los efectos de fin de turno, commit y error de herramienta | Sí |
| Indicador | Sí, No: el indicador de CONTEXTO y LÍMITE 5 H | Sí |

El plugin también tiene la opción `language`: `auto` (sigue el idioma de Claude Code y luego el del sistema), `en` o `es`. Cambia los textos de la interfaz y las etiquetas del indicador.

## Requisitos

La app de escritorio de Claude Code. Los fondos los dibuja la app de escritorio; otras superficies no los muestran.

## Contribuir

Ideas, reportes de errores y temas nuevos son bienvenidos. Lee [CONTRIBUTING.md](CONTRIBUTING.md) (con un resumen en español al final) para ver cómo correr el mod, las reglas que debe cumplir un tema y las herramientas que las verifican.

## Licencia

[MIT](LICENSE)
