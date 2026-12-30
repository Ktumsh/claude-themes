# Claude Themes

Living animated backdrops for the Claude Code desktop app. Twenty-three illustrated scenes sit behind the conversation and react to your session: how full the context window is, how much of your 5-hour limit you have used, whether Claude is working, and six events (end of turn, git commit, git push, a new PR or a merge, compaction, tool error, and tests passing or failing). Every scene has its own metaphor for each signal and a small themed readout in the bottom-left corner. Each theme also styles your messages and tool rows, and has its own ambience and cues: press the speaker in the session's title bar to hear them (Claude Code 2.1.330 or newer).

<table>
<tr><td align="center"><a href="docs/screenshots/cordillera.jpg"><img src="docs/screenshots/cordillera.jpg" width="420" alt="Mountains"></a><br><b>Mountains</b> (<code>cordillera</code>)</td><td align="center"><a href="docs/screenshots/atacama.jpg"><img src="docs/screenshots/atacama.jpg" width="420" alt="Atacama"></a><br><b>Atacama</b> (<code>atacama</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/aurora.jpg"><img src="docs/screenshots/aurora.jpg" width="420" alt="Aurora"></a><br><b>Aurora</b> (<code>aurora</code>)</td><td align="center"><a href="docs/screenshots/galaxia.jpg"><img src="docs/screenshots/galaxia.jpg" width="420" alt="Galaxy"></a><br><b>Galaxy</b> (<code>galaxia</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/oceano.jpg"><img src="docs/screenshots/oceano.jpg" width="420" alt="Ocean"></a><br><b>Ocean</b> (<code>oceano</code>)</td><td align="center"><a href="docs/screenshots/neon.jpg"><img src="docs/screenshots/neon.jpg" width="420" alt="Neon"></a><br><b>Neon</b> (<code>neon</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/volcan.jpg"><img src="docs/screenshots/volcan.jpg" width="420" alt="Volcano"></a><br><b>Volcano</b> (<code>volcan</code>)</td><td align="center"><a href="docs/screenshots/tormenta.jpg"><img src="docs/screenshots/tormenta.jpg" width="420" alt="Storm"></a><br><b>Storm</b> (<code>tormenta</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/nevada.jpg"><img src="docs/screenshots/nevada.jpg" width="420" alt="Snowfall"></a><br><b>Snowfall</b> (<code>nevada</code>)</td><td align="center"><a href="docs/screenshots/bosque.jpg"><img src="docs/screenshots/bosque.jpg" width="420" alt="Forest"></a><br><b>Forest</b> (<code>bosque</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/faro.jpg"><img src="docs/screenshots/faro.jpg" width="420" alt="Lighthouse"></a><br><b>Lighthouse</b> (<code>faro</code>)</td><td align="center"><a href="docs/screenshots/luna.jpg"><img src="docs/screenshots/luna.jpg" width="420" alt="Moonlit Clouds"></a><br><b>Moonlit Clouds</b> (<code>luna</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/ocaso.jpg"><img src="docs/screenshots/ocaso.jpg" width="420" alt="Dusk Dunes"></a><br><b>Dusk Dunes</b> (<code>ocaso</code>)</td><td align="center"><a href="docs/screenshots/lavanda.jpg"><img src="docs/screenshots/lavanda.jpg" width="420" alt="Lavender"></a><br><b>Lavender</b> (<code>lavanda</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/cerezos.jpg"><img src="docs/screenshots/cerezos.jpg" width="420" alt="Cherry Blossoms"></a><br><b>Cherry Blossoms</b> (<code>cerezos</code>)</td><td align="center"><a href="docs/screenshots/servidores.jpg"><img src="docs/screenshots/servidores.jpg" width="420" alt="Server Room"></a><br><b>Server Room</b> (<code>servidores</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/acuarela.jpg"><img src="docs/screenshots/acuarela.jpg" width="420" alt="Watercolor"></a><br><b>Watercolor</b> (<code>acuarela</code>)</td><td align="center"><a href="docs/screenshots/reloj.jpg"><img src="docs/screenshots/reloj.jpg" width="420" alt="Clock Tower"></a><br><b>Clock Tower</b> (<code>reloj</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/abisal.jpg"><img src="docs/screenshots/abisal.jpg" width="420" alt="Abyss"></a><br><b>Abyss</b> (<code>abisal</code>)</td><td align="center"><a href="docs/screenshots/biblioteca.jpg"><img src="docs/screenshots/biblioteca.jpg" width="420" alt="Library"></a><br><b>Library</b> (<code>biblioteca</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/fragua.jpg"><img src="docs/screenshots/fragua.jpg" width="420" alt="Forge"></a><br><b>Forge</b> (<code>fragua</code>)</td><td align="center"><a href="docs/screenshots/invernadero.jpg"><img src="docs/screenshots/invernadero.jpg" width="420" alt="Greenhouse"></a><br><b>Greenhouse</b> (<code>invernadero</code>)</td></tr>
<tr><td align="center"><a href="docs/screenshots/astillero.jpg"><img src="docs/screenshots/astillero.jpg" width="420" alt="Shipyard"></a><br><b>Shipyard</b> (<code>astillero</code>)</td></tr>
</table>

## What reacts to what

Each scene answers the same signals in its own way. Events last under three seconds: the end of a turn is subtle, a commit and a push or PR are celebrations, compaction is a release, a tool error is an alert, and a test run ends with a small signal light: green if the tests pass, red if they fail.

Two more states change the whole scene: while Claude waits for your permission or your answer the scene pauses and one of its lamps breathes in amber, and after a few minutes without turns it calms down. Clawd, Claude Code's pixel crab, lives in every scene: it does the scene's own task while Claude works, celebrates commits, pushes and PRs, stumbles on a tool error, stops and looks at the chat while it waits for you, and falls asleep when idle. Each running subagent brings a small helper Clawd (up to three) that walks in from the edge of the scene and leaves the same way.

The sky also follows your computer's clock: from 05:30 to 08:00 a pink glow rises behind the horizon, strongest at 06:45, and from 18:00 to 20:30 an orange one, strongest at 19:15. It stays night; only the sky near the horizon warms up. Galaxy, Servers, Dusk dunes, Abyss, Library, Forge and Greenhouse keep their own light.

| Theme | Context | 5-hour limit | Claude is working | End of turn | Commit | Push or PR | Compaction | Tool error | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Mountains** (`cordillera`) | The snow creeps down the gullies of the peaks and covers the ground, the trees and the hut | The moon wanes and the hut window dims | Climbers' headlamps head up the ridge and a second window lights | A shooting star | Three shooting stars | The climbers reach the summit and light a flare | The wind tears plumes of snow off the summits | A slab of snow gives way below the summit and an avalanche runs down the couloir in a cloud of powder | The lantern over the hut door flashes green (red if they fail) |
| **Atacama** (`atacama`) | The salt-flat lagoon grows | The moon rises behind the volcano and the Milky Way fades | The observatory dome opens and fires its laser | A satellite flares as it crosses | A fireball streaks across the sky | The dome opens, a beam rises and the dish antenna transmits | The lagoon evaporates and leaves glittering salt | An earthquake raises dust and cuts the observatory's power | A beacon on the control room flashes green (red if they fail) |
| **Aurora** (`aurora`) | The curtains grow and new ones unfold | The cabin loses its light and smoke | The curtains ripple faster and brighten | A pulse of light runs along the curtain | The curtains break up: their rays stretch and flare | An auroral corona bursts above the cabin | The curtains gather into a single arc that fades | A red aurora flares above the green | The cabin door lantern lights green (blinks red if they fail) |
| **Galaxy** (`galaxia`) | The spiral arms grow outward | The nebula fades | The core shoots jets | A star is born on a pillar of the nebula | A supernova in an arm | A probe leaves the telescope and vanishes into the galaxy | The arms wind into the core and open again | A red shockwave runs along the arms and shakes the telescope | The lamp on the telescope antenna flashes green (red if they fail) |
| **Ocean** (`oceano`) | The water rises over a shipwreck | The light of the wreck buoy and the plankton fade | Clawd lowers a lantern into the water and fish gather around it, currents speed up, more bubbles | A dolphin leaps | A pod of dolphins leaps | A whale blows and lifts its tail | The water drops and the wreck drips | A shark cuts the surface | The boat's running light flashes green (red if they fail) |
| **Neon** (`neon`) | The windows light up | The neon tubes flicker and die one by one | More traffic and heavier rain | A train leaves the station | Fireworks | A blimp with an LED sign comes out of the clouds | The office windows go dark floor by floor | Lightning strikes a mast and the block blacks out | A rail signal on the viaduct shows green (blinks red if they fail) |
| **Volcano** (`volcan`) | Lava runs down the slopes and glows in the lake | Ash covers the sky and the lakeside town goes dark | The crater spatters lava, the smoke climbs faster and more embers rise | Lava bombs land on the slopes | A lava fountain | A vapor ring rises from the crater | The lava cools from its fronts and steams | The ground shakes, bombs fly, lightning in the ash and a blackout in town | The alert board lights its green lamp (the red one blinks if they fail) |
| **Storm** (`tormenta`) | The storm rolls in and covers the sky; rain, puddles and lightning inside the clouds grow | Clouds close over the moon and the farmhouse windows dim | The rain slants, the tree leans and the barn and attic light up | Heat lightning inside the clouds | The clouds part and moonbeams fall on the tree | A pale moonbow forms over the farm | The storm front drifts off toward the horizon | Lightning strikes the farm windmill and the power goes out | The barn floodlight flashes green (red if they fail) |
| **Snowfall** (`nevada`) | Snow loads the firs, deepens on the ground and caps the sign | The campfire burns down to embers | The wind bends the snowfall and blows snow off the peaks | An owl glides between the firs | A fox runs and leaps over a drift | A horse-drawn sleigh with lanterns crosses the valley | A gust sweeps loose snow along the ground | A load of snow slides off a branch and bursts on the ground | The lantern on the sign lights green (blinks red if they fail) |
| **Forest** (`bosque`) | The fog thickens | The fireflies fade | The fireflies glow brighter | A bat flies by | A swarm of fireflies rises | A doe crosses the clearing | The fog lifts and clears between the trunks | A red-eyed animal peers over the ferns | A trail camera on a trunk blinks its light green (red if they fail) |
| **Lighthouse** (`faro`) | The swell builds and spray climbs the rocks | The beam shortens and dims | The beam turns faster and the keeper's house lights up | A gull crosses on the wind | A flare goes up from the cliff | A fishing boat sets out and the lamp flashes three times | The sea calms and light opens over the horizon | The beam flickers red and a wave slams into the cliff | The beacon on the reef turns green (blinks red if they fail) |
| **Moonlit Clouds** (`luna`) | The moon climbs and turns from amber to silver | The water lilies close | The clouds race and the lake ripples | A fish leaps | A halo rings the moon and meteors fall | A rowboat with a lantern crosses the lake | A breeze clears the clouds and the lake turns to a mirror | A dark cloud swallows the moon and the lake turns red | A buoy light on the lake flashes green (red if they fail) |
| **Dusk Dunes** (`ocaso`) | The sun sets behind the dunes, the sky turns red and the shadows lengthen | The oasis pool shrinks and its palms dry out | The wind lifts sand off the crests and the palms sway | Egrets take off from the palms into the dusk | A green flash and a fan of rays at the sun | A camel caravan crosses the crest | A golden light sweeps over the dune crests | A dust storm rolls in and swallows the oasis | The lantern by the pool lights green (blinks red if they fail) |
| **Lavender** (`lavanda`) | The lavender rows bloom spike by spike, from green buds to purple, and the foreground clumps grow | The drying bunches in the distillery come down one by one | The fire flares under the copper still, steam rises toward the moon and wind crosses the field | A moth flutters up to the farmhouse window | A flock of swallows crosses a warm glow behind the mountains | Hot-air balloons rise beside the mountain | Pollen rises across the field and the rows go back to bud | A gust shakes the rows, the field goes dark and the distillery lantern swings and flickers | The lantern under the distillery eave flashes green (red if they fail) |
| **Cherry Blossoms** (`cerezos`) | The cherry trees bloom from bare buds to full canopies, the groves across the lake follow, and petals gather under them and along the banks | The paper lanterns go out one by one | The breeze sheds more petals and the stone lantern lights up | A small whirl of petals lifts off the ground | Sky lanterns rise from the bank and the bridge, behind the trees | Floating paper lanterns come out from under the bridge and drift down the river | Both trees shed a shower of petals onto the grass and the water | A gust drives streams of petals across the scene, the moon dims and the lanterns swing and blow out | The stone lantern's window glows green (blinks red if they fail) |
| **Server Room** (`servidores`) | The racks and the round computing core fill with lit servers from the bottom up | The light bars over the racks go out one by one | Light climbs the core, data leaves through its cables and Clawd types at the console | A pulse of light runs along the fiber from one rack to another | A green wave runs down both rows of racks and climbs the core | Data shoots up the cables, floor lights switch on in sequence and the exit door opens | Racks and core power down from top to bottom and boot again | A red beacon flashes and its rack turns red | The console ends the run with a green bar and a check (red with a cross if they fail) |
| **Watercolor** (`acuarela`) | The watercolor on the easel fills in, from a pencil sketch under the first sky wash to the finished painting | The blue hour turns to night and the village windows light up | The easel lantern lights up the meadow and moths circle it | A drop runs down the wet sheet into the tray | Fireworks rise from the village pier and reflect on the lake | Two herons take off from the reeds and fly over the lake | The sheet comes off, the wind carries it away and a new one begins | A gust tips the water jar, spills it and bends the reeds | The light at the end of the pier and its reflection turn green (flash red if they fail) |
| **Clock Tower** (`reloj`) | The gear train is completed wheel by wheel, up to the last pinion | The weight that drives the clock comes down its cable, past one mark per hour, and is wound up again at the reset | The pendulum and the wheels go faster, the lanterns burn brighter and Clawd oils the train | A glint crosses the brass: the pendulum, the great wheel and the bell | The bell swings and rings, and dust falls from the beam | A carrier pigeon flies off with a letter and comes back without it | The wheels shake off their dust in a golden cloud | A wrench falls into the gears and jams them in a shower of sparks | The lantern under the bell flashes green (red if they fail) |
| **Abyss** (`abisal`) | The submersible dives from clear water, past carved ledges and glowing jellyfish, to a rusting steel wreck and hydrothermal vents at the bottom of the trench | The battery runs down: its five cells go out, one per hour, and the spotlights and the cabin dim | A second spotlight comes on and sweeps the water, the plankton glows and Clawd works the controls | A luminous squid jets off into the dark | The plankton lights up in a wave that spreads from the submersible | The red messenger buoy lets go and rises to the surface | The ballast drops onto the ledge below and the submersible rises among bubbles | The hull springs a leak: the cabin turns red, the lights fail and Clawd tumbles | The lamp on the mast flashes green (red if they fail) |
| **Library** (`biblioteca`) | Books leave the shelves and pile up on the stool, the floor and the desk | An hour candle burns down past five marks, one per hour, and goes out at 100% | The flame and the wall lamp burn brighter, the quill writes and Clawd walks the open book | The flame bends and lets out a wisp of smoke | The letters of the open book rise in gold | A capsule with a letter shoots up the pneumatic tube | The books fly from the piles back to their shelves | The pile on the stool topples to the floor | The glass pilot light on the tube station flashes green (red if they fail) |
| **Forge** (`fragua`) | A red-hot bar becomes a blade with a point, then gets its fuller, guard and grip, and ends up polished | The charcoal burns down through five layers, one per hour, to embers, the coal in the crate of the readout sinks with it, and at 100% only ash and moonlight are left | Clawd hammers the piece in bursts of sparks while the bellows blow on the fire | The bellows give one puff and three sparks rise | One big blow sends a shower of sparks across the workshop | The sled leaves with the wrapped swords over the hill and another one arrives | The sword is quenched in the tub, steam fills the gate and a new bar comes down on the chain | The blade cracks and splinters fly until the heat welds it again | The lantern on the post by the sled flashes green (red if they fail) |
| **Greenhouse** (`invernadero`) | The plants grow from sprouts in pots to a jungle that touches the glass roof, with ivy climbing the iron ribs | The watering tank drains past five marks, one per hour, and refills from the copper pipe at the reset | The grow lights burn brighter and Clawd waters the succulents with the can on its head | A drop falls from the tap | The night flower opens and lets out golden pollen | The roof window opens and a luna moth flies out towards the moon | Clawd prunes: the leaves fall and only the sprouts are left | A pot falls off the bench and breaks, and the lights flicker | The humidity sensor lights up green (red if they fail) |
| **Shipyard** (`astillero`) | A wooden ship is built on the slipway: keel, ribs, planks, red paint, masts and sails | Five bundles of planks are used up, one per hour, and new ones come down at the reset | The lantern burns brighter and Clawd paints the hull from the scaffold | The cat on the wall takes a short walk | The bottle swings and breaks against the bow | Signal flags climb the crane | The ship slides into the sea and sails away, and the next keel is left on the slipway | The crane drops its load behind the wall and the cat jumps | The lantern on the scaffold flashes green (the one by the bow flashes red if they fail) |

The readout shows CONTEXT and 5H LIMIT as percentages (or a dash when there is no data) and cross-fades the numbers when they change. They refresh after every tool call, at the end of each turn, once a minute and after a compaction, always from the last response this session received; when the 5-hour window resets, 5H LIMIT goes back to 0% on its own. Values move with smooth transitions; nothing jumps.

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

- Click the 🎨 button at the bottom of the app, or type `/theme` (or `/tema`) with no name, for a quick picker above the prompt. It stays open while you try themes: one row of six framed scenes, ‹ › to page through them, and Random to jump to another. Settings opens a side panel with every theme and the settings.
- Or type `/theme <name>` (`/tema <name>` also works), for example `/theme ocean`. Spanish ids and English names both work.
- Each new session starts with the theme set under Settings (random by default). A choice you make applies to the current session.
- `Original` goes back to the app's own look.

### Settings

In the Settings tab of the side panel (🎨, then Settings). They apply right away and are kept across sessions.

| Setting | Values | Default |
| --- | --- | --- |
| Start theme | Random, Last used, or the current theme fixed | Random |
| In Random, on each card | In or out of Random: Random only picks the themes marked, and never the one from your previous session | All in |
| Glass | None, Light, Normal, Strong: how much the conversation panel frosts the scene | None |
| Chat band | None, Light, Strong: darkens the scene behind the conversation, without blurring it, so it reads better | Light |
| Motion | On, Off: Off keeps the scene still, still reacting to your session | On |
| Events | On, Off: the end-of-turn, commit, push or PR, compaction, tool-error and test effects | On |
| Readout | On, Off: the CONTEXT and 5H LIMIT readout | On |
| Clawd | On, Off: Clawd and one helper per running subagent in the scene | On |
| Time of day | On, Off: the dawn and dusk glow on the sky | On |
| Idle after | 5, 10, 20 min without turns before the scene calms down and Clawd falls asleep | 10 min |

The plugin also has a `language` option: `auto` (follows Claude Code's language, then your system), `en` or `es`. It changes the interface texts and the labels of the readout.

## Requirements

The Claude Code desktop app. The backdrops are drawn by the desktop app; other surfaces do not show them.

## Contributing

Ideas, bug reports and new themes are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for how to run the mod, the rules a theme must follow and the tools that check them.

## License

[MIT](LICENSE)

---

# Claude Themes (español)

Fondos animados vivos para la app de escritorio de Claude Code. Veintitrés escenas ilustradas quedan detrás de la conversación y reaccionan a tu sesión: cuánto se ha llenado la ventana de contexto, cuánto de tu límite de 5 horas llevas usado, si Claude está trabajando y seis eventos (fin de turno, commit de git, push de git, un PR nuevo o un merge, compactación, error de una herramienta, y tests que pasan o fallan). Cada escena tiene su propia metáfora para cada señal y un pequeño indicador con el estilo del tema en la esquina inferior izquierda. Cada tema además da estilo a tus mensajes y a las filas de herramientas, y trae su propio ambiente y avisos sonoros: presiona el altavoz de la barra de título de la sesión para oírlos (Claude Code 2.1.330 o superior).

La galería, con una captura por tema, está arriba, en la versión en inglés.

## Qué reacciona a qué

Cada escena responde a las mismas señales a su manera. Los eventos duran menos de tres segundos: el fin de turno es sutil, el commit y el push o PR son celebraciones, la compactación es un alivio el error de una herramienta es una alerta y una corrida de tests termina con una pequeña luz de señal: verde si pasan, roja si fallan.

Hay dos estados más que cambian toda la escena: mientras Claude espera tu permiso o tu respuesta, la escena hace una pausa y una de sus luces late en ámbar, y tras unos minutos sin turnos se calma. Clawd, el cangrejo en píxeles de Claude Code, vive en cada escena: hace la tarea propia de la escena mientras Claude trabaja, celebra los commits, push y PR, tropieza con un error de herramienta, se detiene y mira el chat cuando te espera y se duerme cuando no hay actividad. Cada subagente en marcha trae un Clawd chico que ayuda (hasta tres), que entra por el borde de la escena y sale por el mismo lugar.

El cielo también sigue el reloj del equipo: de 05:30 a 08:00 sube un resplandor rosado detrás del horizonte, más intenso a las 06:45, y de 18:00 a 20:30 uno naranja, más intenso a las 19:15. Sigue siendo de noche: solo se entibia el cielo junto al horizonte. Galaxia, Servidores, Dunas al ocaso, Abisal, Biblioteca, Fragua e Invernadero mantienen su propia luz.

| Tema | Contexto | Límite de 5 h | Claude trabaja | Fin de turno | Commit | Push o PR | Compactación | Error | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Cordillera** (`cordillera`) | La nieve baja por las canaletas y cubre el suelo, los árboles y el refugio | La luna mengua y se apaga la ventana del refugio | Suben las linternas de los andinistas y se enciende otra ventana | Una estrella fugaz | Tres estrellas fugaces | Los andinistas llegan a la cumbre y encienden una bengala | El viento arranca penachos de nieve de las cumbres | Cede una placa de nieve bajo la cumbre y un alud baja por la canaleta entre polvo | El farol sobre la puerta del refugio destella en verde (en rojo si fallan) |
| **Atacama** (`atacama`) | La laguna del salar crece | La luna sale tras el volcán y la Vía Láctea se apaga | La cúpula del observatorio se abre y enciende su láser | Un satélite destella al cruzar | Un bólido cruza el cielo | La cúpula se abre, sube un haz y la antena transmite | La laguna se evapora y deja la sal brillando | Un temblor levanta polvo y corta la luz del observatorio | Una baliza sobre la sala de control destella en verde (en rojo si fallan) |
| **Aurora** (`aurora`) | Las cortinas crecen y se despliegan otras | La cabaña pierde luz y humo | Las cortinas ondean más rápido y brillan más | Un pulso de luz recorre la cortina | Las cortinas se desatan: estiran sus rayos y se encienden | Una corona auroral estalla sobre la cabaña | Las cortinas se juntan en un solo arco que se desvanece | Una aurora roja se enciende sobre la verde | El farol de la puerta de la cabaña se enciende en verde (parpadea en rojo si fallan) |
| **Galaxia** (`galaxia`) | Los brazos espirales crecen | La nebulosa se apaga | El núcleo lanza chorros | Nace una estrella en un pilar de la nebulosa | Una supernova en un brazo | Una sonda sale del telescopio y se pierde en la galaxia | Los brazos se enrollan en el núcleo y vuelven a abrirse | Una onda de choque roja recorre los brazos y sacude el telescopio | La lámpara de la antena del telescopio destella en verde (en rojo si fallan) |
| **Océano** (`oceano`) | El agua cubre un barco naufragado | La luz de la boya del naufragio y el plancton se apagan | Clawd baja un farol al agua y los peces lo rodean, corrientes más rápidas, más burbujas | Un delfín salta | Salta una manada de delfines | Una ballena resopla y levanta la cola | El agua baja y el naufragio escurre | Un tiburón corta la superficie | La luz de navegación del bote destella en verde (en rojo si fallan) |
| **Neón** (`neon`) | Las ventanas se encienden | Los tubos de neón parpadean y mueren uno a uno | Más tráfico y lluvia más intensa | Un tren sale de la estación | Fuegos artificiales | Un dirigible con un letrero LED sale de las nubes | Las ventanas de las oficinas se apagan piso por piso | Un rayo cae en un mástil y el barrio se apaga | Una señal del viaducto se pone en verde (parpadea en rojo si fallan) |
| **Volcán** (`volcan`) | La lava baja por las laderas y brilla en el lago | La ceniza cubre el cielo y el pueblo del lago se apaga | El cráter salpica lava, el humo sube más rápido y saltan más brasas | Bombas de lava caen en las laderas | Una fuente de lava | Un anillo de vapor sube desde el cráter | La lava se enfría desde sus frentes y humea | Tiembla, vuelan bombas, cae un rayo en la ceniza y el pueblo se queda sin luz | El semáforo de alerta enciende su luz verde (parpadea la roja si fallan) |
| **Tormenta** (`tormenta`) | La tormenta avanza y cubre el cielo; crecen la lluvia, los charcos y los relámpagos dentro de las nubes | Las nubes tapan la luna y se apagan las ventanas de la granja | La lluvia se inclina, el árbol se vence y se encienden el granero y el altillo | Relámpagos dentro de las nubes | Las nubes se abren y caen haces de luna sobre el árbol | Un pálido arcoíris lunar se forma sobre la granja | El frente de tormenta se aleja hacia el horizonte | Un rayo cae en el molino y la granja se queda sin luz | El foco del granero destella en verde (en rojo si fallan) |
| **Nevada** (`nevada`) | La nieve carga los abetos, crece en el suelo y cubre el letrero | La fogata se consume hasta las brasas | El viento inclina la nevada y levanta nieve de las cumbres | Un búho planea entre los abetos | Un zorro corre y salta un ventisquero | Un trineo tirado por caballos y con faroles cruza el valle | Una ráfaga barre la nieve suelta por el suelo | Una carga de nieve resbala de una rama y estalla en el suelo | El farol del letrero se enciende en verde (parpadea en rojo si fallan) |
| **Bosque** (`bosque`) | La niebla se espesa | Las luciérnagas se apagan | Las luciérnagas brillan más | Pasa un murciélago | Un enjambre de luciérnagas se eleva | Una cierva cruza el claro | La niebla se levanta y se despeja entre los troncos | Un animal de ojos rojos asoma entre los helechos | El piloto de una cámara trampa en un tronco destella en verde (en rojo si fallan) |
| **Faro** (`faro`) | El oleaje crece y la espuma trepa por las rocas | El haz se acorta y se apaga | El haz gira más rápido y se enciende la casa del farero | Una gaviota cruza con el viento | Sube una bengala desde el acantilado | Un pesquero zarpa y la lámpara destella tres veces | El mar se calma y se abre un claro en el horizonte | El haz parpadea en rojo y una ola golpea el acantilado | La baliza del roquerío se pone en verde (parpadea en rojo si fallan) |
| **Luna entre nubes** (`luna`) | La luna sube y pasa de ámbar a plata | Las ninfeas se cierran | Las nubes corren y el lago se ondula | Salta un pez | Un halo rodea la luna y caen meteoros | Un bote de remos con un farol cruza el lago | Una brisa despeja las nubes y el lago queda como un espejo | Una nube oscura se traga la luna y el lago se tiñe de rojo | La boya luminosa del lago destella en verde (en rojo si fallan) |
| **Dunas al ocaso** (`ocaso`) | El sol se pone tras las dunas, el cielo enrojece y las sombras se alargan | El estanque del oasis se encoge y sus palmeras se secan | El viento levanta arena de las crestas y las palmeras se mecen | Unas garzas levantan vuelo desde las palmeras | Un destello verde y un abanico de rayos en el sol | Una caravana de camellos cruza la cresta | Una luz dorada recorre las crestas de las dunas | Una tormenta de polvo avanza y envuelve el oasis | El farol junto al estanque se enciende en verde (parpadea en rojo si fallan) |
| **Lavanda** (`lavanda`) | Las hileras florecen espiga por espiga, de botón verde a morado, y las matas del frente crecen | Los ramos que se secan en la destilería se descuelgan uno a uno | El fuego se aviva bajo el alambique de cobre, sube vapor hacia la luna y el viento cruza el campo | Una polilla revolotea hasta la ventana de la casa | Una bandada de golondrinas cruza un resplandor cálido tras los montes | Globos aerostáticos se elevan junto a la montaña | Se levanta polen por el campo y las hileras vuelven a botón | Una ráfaga sacude las hileras, el campo se oscurece y el farol de la destilería se balancea y parpadea | El farol del alero de la destilería destella en verde (en rojo si fallan) |
| **Cerezos** (`cerezos`) | Los cerezos florecen de yemas desnudas a copas llenas, los bosquetes de la otra orilla los siguen, y los pétalos se juntan debajo y en las orillas | Los faroles de papel se apagan uno a uno | La brisa suelta más pétalos y se enciende el farol de piedra | Un remolino de pétalos se levanta del suelo | Suben farolillos al cielo desde la orilla y el puente, por detrás de los árboles | Farolitos de papel flotantes salen de debajo del puente y se van río abajo | Los dos árboles sueltan una lluvia de pétalos sobre el pasto y el agua | Una racha cruza la escena con corrientes de pétalos, la luna se atenúa y los faroles se sacuden y se apagan | La ventana de la linterna de piedra brilla en verde (parpadea en rojo si fallan) |
| **Sala de servidores** (`servidores`) | Los racks y el núcleo cilíndrico se llenan de servidores encendidos de abajo hacia arriba | Las barras de luz sobre los racks se apagan una a una | La luz sube por el núcleo, los datos salen por sus cables y Clawd teclea en la consola | Un pulso de luz recorre la fibra de un rack a otro | Una ola verde recorre las dos filas de racks y sube por el núcleo | Los datos suben por los cables, las luces del piso se encienden en secuencia y se abre la puerta de salida | Racks y núcleo se apagan de arriba abajo y vuelven a arrancar | Destella una baliza roja y su rack se enciende en rojo | La terminal termina la corrida con una franja verde y un visto (roja con una equis si fallan) |
| **Acuarela** (`acuarela`) | La acuarela del caballete avanza, del dibujo a lápiz bajo la primera aguada a la pintura terminada | La hora azul se vuelve noche y se encienden las ventanas del pueblo | El farol del caballete ilumina el prado y lo rondan polillas | Una gota baja por la hoja mojada hasta la bandeja | Suben fuegos artificiales desde el muelle y se reflejan en el lago | Dos garzas salen de los juncos y vuelan sobre el lago | La hoja se despega, se la lleva el viento y empieza otra | Una ráfaga inclina el frasco de agua, lo derrama y dobla los juncos | El farol del muelle y su reflejo se tiñen de verde (destellan en rojo si fallan) |
| **Torre del reloj** (`reloj`) | El tren de engranajes se completa rueda por rueda, hasta el último piñón | La pesa que mueve el reloj baja por su cable, con una marca por hora, y se vuelve a subir al reiniciarse el límite | El péndulo y las ruedas van más rápido, los faroles alumbran más y Clawd aceita el tren | Un destello recorre el bronce: el péndulo, la rueda grande y la campana | La campana se balancea y suena, y cae polvo de la viga | Una paloma mensajera sale con una carta y vuelve sin ella | Las ruedas se sacuden el polvo en una nube dorada | Una llave cae entre los engranajes y los traba entre chispas | El farol bajo la campana destella en verde (en rojo si fallan) |
| **Abisal** (`abisal`) | El batiscafo baja del agua clara, entre repisas de roca y medusas luminosas, hasta un naufragio de acero oxidado y fumarolas en el fondo de la fosa | La batería se agota: sus cinco celdas se apagan, una por hora, y los focos y la cabina pierden luz | Se enciende un segundo foco que barre el agua, brilla el plancton y Clawd maneja los controles | Un calamar luminoso sale disparado hacia la oscuridad | El plancton se enciende en una ola que parte del batiscafo | La boya mensajera roja se suelta y sube a la superficie | El lastre cae sobre la repisa de abajo y el batiscafo sube entre burbujas | El casco tiene una fuga: la cabina se tiñe de rojo, fallan las luces y Clawd se cae | La luz del mástil destella en verde (en rojo si fallan) |
| **Biblioteca** (`biblioteca`) | Los libros salen de los estantes y se apilan en el taburete, el piso y el escritorio | Una vela horaria se consume por cinco tramos, uno por hora, y se apaga al 100 % | La llama y el aplique alumbran más, la pluma escribe y Clawd recorre el libro abierto | La llama se inclina y suelta un hilo de humo | Las letras del libro abierto se elevan en oro | Una cápsula con una carta sube por el tubo neumático | Los libros vuelan de las pilas a sus estantes | La pila del taburete se derrumba al piso | El piloto de vidrio de la estación del tubo destella en verde (en rojo si fallan) |
| **Fragua** (`fragua`) | Una barra al rojo se vuelve hoja con punta, recibe vaceo, guarda y empuñadura, y termina pulida | El carbón se consume por cinco capas, una por hora, hasta las brasas, el cajón del letrero se vacía a la par, y al 100 % solo quedan ceniza y luz de luna | Clawd martilla la pieza entre chispas mientras el fuelle sopla el fuego | El fuelle da un soplo y suben tres chispas | Un gran golpe lanza una lluvia de chispas por el taller | El trineo parte con las espadas envueltas tras la loma y llega otro | La espada se templa en la tina, el vapor llena el portón y baja una barra nueva por la cadena | La hoja se agrieta y saltan esquirlas hasta que el calor la suelda | El farol del poste junto al trineo destella en verde (en rojo si fallan) |
| **Invernadero** (`invernadero`) | Las plantas crecen de brotes en maceteros a una selva que toca el techo de vidrio, con hiedra que sube por las costillas de hierro | El estanque de riego baja por cinco marcas, una por hora, y se llena otra vez por la tubería de cobre al reiniciarse el límite | Las luces de cultivo alumbran más y Clawd riega las suculentas con la regadera en la cabeza | Cae una gota de la llave | La flor nocturna se abre y suelta polen dorado | Se abre la ventana del techo y una polilla luna sale volando hacia la luna | Clawd poda: caen las hojas y quedan solo los brotes | Un macetero cae de la mesa y se rompe, y las luces parpadean | El sensor de humedad se enciende en verde (en rojo si fallan) |
| **Astillero** (`astillero`) | Un barco de madera se arma en la grada: quilla, cuadernas, tablones, pintura roja, mástiles y velas | Cinco atados de tablones se gastan, uno por hora, y llegan otros al reiniciarse el límite | El farol alumbra más y Clawd pinta el casco desde el andamio | El gato del muro da un paseo corto | La botella se balancea y se rompe contra la proa | Las banderas de señales suben por la grúa | El barco baja al mar y se aleja, y en la grada queda la quilla del siguiente | A la grúa se le cae la carga tras el muro y el gato salta | El farol del andamio destella en verde (el de la proa, en rojo si fallan) |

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

- Haz clic en el botón 🎨 al pie de la app, o escribe `/tema` (o `/theme`) sin nombre, para abrir un selector rápido sobre el cuadro de texto. Queda abierto mientras pruebas temas: una fila de seis escenas enmarcadas, ‹ › para pasar de página y Al azar para saltar a otro. Ajustes abre un panel lateral con todos los temas y los ajustes.
- O escribe `/tema <nombre>` (también funciona `/theme <nombre>`), por ejemplo `/tema oceano`. Sirven tanto los ids en español como los nombres en inglés.
- Cada sesión nueva empieza con el tema que indiques en Ajustes (al azar por defecto). Lo que elijas vale para la sesión actual.
- `Original` vuelve al aspecto propio de la app.

### Ajustes

En la pestaña Ajustes del panel lateral (🎨 y luego Ajustes). Se aplican al instante y se mantienen entre sesiones.

| Ajuste | Valores | Por defecto |
| --- | --- | --- |
| Tema al iniciar | Al azar, El último, o el tema actual fijo | Al azar |
| En el azar, en cada tarjeta | Dentro o fuera del azar: Al azar solo elige entre los temas marcados, y nunca el de tu sesión anterior | Todos dentro |
| Vidrio | Sin, Ligero, Normal, Fuerte: cuánto empaña la escena el panel de la conversación | Sin |
| Banda del chat | Sin, Ligero, Fuerte: oscurece la escena detrás de la conversación, sin desenfocarla, para leer mejor | Ligero |
| Animaciones | Sí, No: con No la escena queda quieta, pero sigue reaccionando a tu sesión | Sí |
| Eventos | Sí, No: los efectos de fin de turno, commit, push o PR, compactación, error de herramienta y tests | Sí |
| Indicador | Sí, No: el indicador de CONTEXTO y LÍMITE 5 H | Sí |
| Clawd | Sí, No: Clawd y un ayudante por cada subagente en marcha | Sí |
| Hora del día | Sí, No: el resplandor del amanecer y del atardecer en el cielo | Sí |
| Inactivo tras | 5, 10, 20 min sin turnos antes de que la escena se calme y Clawd se duerma | 10 min |

El plugin también tiene la opción `language`: `auto` (sigue el idioma de Claude Code y luego el del sistema), `en` o `es`. Cambia los textos de la interfaz y las etiquetas del indicador.

## Requisitos

La app de escritorio de Claude Code. Los fondos los dibuja la app de escritorio; otras superficies no los muestran.

## Contribuir

Ideas, reportes de errores y temas nuevos son bienvenidos. Lee [CONTRIBUTING.md](CONTRIBUTING.md) (con un resumen en español al final) para ver cómo correr el mod, las reglas que debe cumplir un tema y las herramientas que las verifican.

## Licencia

[MIT](LICENSE)
