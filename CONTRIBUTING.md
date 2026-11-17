# Contributing

Thanks for helping. This repository is a Claude Code mod: seventeen animated SVG backdrops for the desktop app that react to your session. The code, identifiers and some comments are in Spanish; everything you write for contributors can be in English or Spanish.

A Spanish summary is at the end.

## Run the mod while you develop

You need Node 24 or newer and the Claude Code desktop app.

```sh
npm install
claude --plugin-dir /path/to/claude-themes
```

Or link the folder into your skills directory so the app loads it on every start (Windows junction shown; use `ln -s` on macOS and Linux):

```powershell
New-Item -ItemType Junction -Path "$HOME\.claude\skills\themes" -Target "C:\path\to\claude-themes"
```

Then pick your theme with `/theme <id>` (or `/tema <id>`) or the palette button at the bottom of the app. After editing a file, run `/reload-plugins`.

Do not rename or remove anything under `hooks/` or `types/` casually: the app loads the mod straight from this folder.

## Anatomy

```
.claude-plugin/plugin.json      manifest (name, version, userConfig.language, types)
.claude-plugin/marketplace.json makes the repository installable
hooks/hooks.json                points to register.ts
hooks/register.ts               engine hooks: state, commands, panel, backdrop render
hooks/comun.ts                  State type, normalizing, transitions, phase clock, events, helpers
hooks/temas.ts                  registry TEMAS: scene + palette + backdrop look per theme
hooks/textos.ts                 names, descriptions and UI strings in Spanish and English
hooks/miniaturas.ts             MINIATURAS: the small static picture of each theme in the gallery
hooks/<id>.ts                   one theme: (s: Estado, ahoraMs: number) => string
types/index.d.ts                Estado, Evento, Idioma
tools/                          verification tools (below)
```

A theme is a pure function that returns a complete SVG string. `register.ts` calls it every time the backdrop redraws with the current `Estado` and the clock, so the output depends only on its two arguments.

`Estado` (see `types/index.d.ts`) holds:

| Field | Meaning |
| --- | --- |
| `contexto`, `limite` | Context window and 5-hour limit, 0 to 100, or `null` when unknown |
| `contextoAntes`, `limiteAntes`, `contextoMs`, `limiteMs` | Previous value and the moment the value changed, to draw the transition |
| `trabajando`, `trabajoMs`, `trabajoAntes`, `trabajadoMs`, `desdeMs` | Whether Claude is working and the clock for the intensity ramp |
| `evento`, `eventoMs` | `fugaz` (end of turn), `cometa` (git commit) or `rayo` (tool error), and when it started |
| `idioma` | `es` or `en`, for the indicator labels |

Helpers from `hooks/comun.ts` you are expected to use:

| Helper | Use |
| --- | --- |
| `azar(seed)` | Deterministic random numbers. Build random data at module level, never inside the function |
| `unidad`, `mostrado`, `pct` | Value as 0..1, the value shown mid-transition, text for the indicator (`—` when null) |
| `pasada`, `pasadas`, `muestreada` | One-shot transition rules: the final value is static, an animation supplies the starting point |
| `unionItems` | Elements that appear or disappear during a transition fade in or out |
| `intensidad`, `relojFase` | Working intensity and continuous loop phase that speeds up by a factor `k` without phase jumps |
| `eventoVigente`, `retrasoEvento` | Event active now and its negative animation delay, so a redraw does not restart it |
| `esquina` | Pins the indicator to the bottom-left corner of what the app actually shows |
| `etiquetas`, `TEXTO_MS` | Localized indicator labels and the cross-fade duration of its numbers |

`hooks/oceano.ts` is the reference theme. Copy its finish, its way of handling transitions, phases and events, and its indicator. `hooks/cordillera.ts` is the other approved reference.

## Add a theme

1. Create `hooks/<id>.ts` exporting a function with the same name as the file. The id is lowercase ASCII. Start from `oceano.ts`.
2. Register it in `hooks/temas.ts` with `tema('<id>', <fn>, palette)`. The palette has four dark surfaces (darkest first), three text colors (primary, secondary, muted), an accent and a tint. The app's own UI is recolored from it, so keep the text readable on every surface.
3. Add the id to the `Id` union in `hooks/textos.ts` and write the entry in both `TEXTOS.es.temas` and `TEXTOS.en.temas`: a name and one sentence saying what reacts to what. If the English name differs from the id, add it to `ALIAS`.
4. Add its gallery picture to `MINIATURAS` in `hooks/miniaturas.ts`: a static 300x110 SVG with the scene's main element, about 2 to 6 KB, ids prefixed with the theme id. Without it the card shows no picture.
5. Run the checks below, attach the contact sheet, and open the pull request.

Keep each theme in its own file. Do not edit `comun.ts`, `register.ts` or another theme in a theme pull request; if you need a helper, define it in your own file and propose the shared version separately.

## Rules a theme must follow

### The signals

Every signal needs its own metaphor inside the scene. Generic layers shared between themes are not accepted.

- **Context (0 to 100 %)**: the main metaphor, always visible, with a clear difference between 5 %, 45 % and 90 %.
- **5-hour limit (0 to 100 %)**: a resource that is spent.
- **Working**: the scene speeds up (`relojFase` with a factor `k`) and a still screenshot also changes (more elements, more light).
- **Events**, one pass of 2.8 s or less: `fugaz` (end of turn) is frequent, so keep it subtle; `cometa` (commit) is a celebration; `rayo` (tool error) is an alert.
- **Indicator**: CONTEXT and 5H LIMIT in the style of the theme, drawn in one group with `class="ind"` (the Readout setting hides it) and pinned with `esquina('ind', <height>)`, using `pct()`, showing `—` for null and cross-fading the numbers when they change.

### Hard technical rules

- Never use `@property`, and never animate a custom property (`--x`) in `@keyframes`. In the desktop app that freezes every animation. A static `--dx` in an inline `style` is fine.
- The root `<svg>` carries only `xmlns`, `viewBox="0 0 1600 1000"` and `preserveAspectRatio="xMidYMid slice"`. No `class` or `style`.
- Conservative CSS: `transform`, `opacity`, `stroke-dashoffset`, `d: path()` (only when both paths have identical structure), SVG filters, masks and normal clip paths. No `offset-path` and nothing exotic: the app draws the scene as an image and one unusual feature froze all of it once.
- Animate only `transform` and `opacity`. They run on the compositor and cost the main thread nothing. Anything else repaints.
- A CSS rule with `transform` overrides the `transform` attribute of the same element. Combine with nested groups.
- A rule such as `circle{fill:...}` hits every circle. Use classes.
- Include `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`. Because attributes hold the final values, the scene is still correct with animations off.
- The SVG is under 110 000 characters, ideally under 60 000.
- Random data comes from `azar(<your own seed>)` at module level, never inside the function.

### Loops, transitions, events

- **Loops have no jump.** Use `relojFase(s, ahoraMs)` for continuous phase; never `t % dur`. A loop that moves something must end where it began (a translation of exactly one pattern period, a full 360 degrees, or `alternate`), or be fully invisible at both ends (opacity 0, or off screen). If a jump is the effect (a blinking light), add the entry to `tools/loops-allow.json` with a one-line reason.
- **Transitions** of context and limit use the helpers of `comun.ts`. Static attributes hold the final value and a one-pass animation supplies the starting point, so a redraw in the middle of a transition does not restart it. Things that appear or disappear fade (`unionItems`).
- **Events** use `eventoVigente` and `retrasoEvento`, so a redraw does not restart them.

### Visual rules and lessons

- **Nothing floats.** Buildings, signs, viaducts, cabins and trees rest on something, and keep resting during transitions: if the ground rises, what stands on it rises with it. Check every contact point at 1:1.
- **No regular patterns.** Ridges, trees, clouds or pillars of equal size and spacing look generated. Vary size, height, spacing and lean, with one dominant shape and a few secondary ones.
- **Natural shapes, not geometric ones.** A volcano is not a triangle with a grid. Smoke and clouds are not clusters of perfect circles. Lava and water are not tubes of uniform thickness with cut ends. Compare with real photographs and stylize from them.
- **Physical coherence of events.** A train does not appear or vanish in mid air: it comes from something or leaves the screen. Every event has an origin and a destination.
- **Dark palette** with enough contrast between layers: the far background cannot be confused with the sky.
- **No straight artificial bands** (rectangles of light, hard-edged stripes). Blur and use organic shapes.
- **Keep the important things away from the horizontal center** (the chat column covers about 760 px) and from the bottom center (the input box).
- **The app crops the scene** (`xMidYMid slice`). At 2400x900 only y of about 200 to 800 is visible; at 1200x1000 only x of about 200 to 1400. Whatever reacts must be visible inside those zones.
- **Flat vector illustration with layers**, like Ocean and Mountains. Original art only: no brands or logos.
- Look at the result at real size with a critical illustrator's eye before you open the pull request.

### Performance budget

Measured with `npm run perf`, at 1920x1080 in an iframe like the app. The criterion that fails is the main thread: **10 ms per second or less**, because that is what freezes the app. Layer count (over 40) and layer area (8 screens or more) are printed as informational warnings and are not a requirement.

The numbers vary with the machine; compare against a known theme on the same machine. Fewer, larger animated groups beat thousands of small ones, and blur filters on big areas are the usual culprit.

### Code style

Comments are rare: none by default, and one short line only when the code cannot explain itself (a non-obvious workaround, an engine limit). Long reasoning goes in the commit message or the pull request. Existing files keep their line endings (the `hooks/*.ts` files use CRLF); new files use LF.

## Verify

All tools live in `tools/` and use Chrome or Edge through `puppeteer-core`. They find the browser on Windows, macOS and Linux; set `CHROME_PATH` to use another executable.

| Command | What it does |
| --- | --- |
| `npm run typecheck` | `tsc` over `hooks/*.ts` with the Claude Code types in `tools/types/` |
| `npm test` | `claude plugin test .`: the `hooks/*.test.ts` files (settings panel, start theme) |
| `npm run scan` | No browser. For every theme and state (null, low, mid, high, working, each event, transitions, old state shape): no `@property`, no `--` in `@keyframes`, clean root `<svg>`, no `NaN` or `undefined`, under 110 000 characters, valid XML, reduced-motion rule, texts in both languages. `npm run scan -- oceano` checks one theme |
| `npm run render -- <id\|all> --states medio,rayo --sizes all --times 0,1000 --guides` | PNG renders into `out/`. States: `nulo bajo medio alto trabajando fugaz cometa rayo transicion`. `--sizes all` adds 1910x960, 1200x1000 and 2400x900. `--guides` draws the chat column and the input box |
| `npm run sheet -- <id>` | Contact sheet `out/sheet-<id>.png`: 5/45/90 %, working, no data, the three events, 1200x1000, 2400x900 |
| `npm run sheet -- <id> --transition` | Six frames of context 10 to 80 and limit 20 to 90 |
| `npm run loops` | Finds infinite animations that jump when the cycle restarts. Exit 1 unless the animation is listed in `tools/loops-allow.json` |
| `npm run perf -- <id>:medio <id>:trabajando` | Thread cost per second, layers and layer area. Fails only if the main thread is over 10 ms/s; layers and area only warn. Add `--no-fail` to only print |

Look at every capture at real size, or at 1:1 crops, never at a small mosaic. Fix what looks wrong: contrast, overlaps with the indicator, cuts at the edges, things under the chat column. Freeze the events at two or three times and confirm they show. Check the transition frames: smooth, and nothing out of place in the first frames (for example, particles outside their zone).

CI runs `typecheck`, `scan`, `loops` and the plugin tests on every push and pull request. `render`, `sheet` and `perf` are for you and for the screenshots you attach.

## The pull request

Fill in the template. A theme pull request includes:

- `typecheck`, `test`, `scan` and `loops` passing.
- The contact sheet (5 %, 45 %, 90 %, working, no data, the three events, 1200x1000 and 2400x900) and the transition sheet.
- The `perf` measurement with the main thread at 10 ms/s or less.
- Texts in Spanish and English, and the theme registered in `temas.ts`.
- If you want it in the README gallery, run `npm run render -- <id> --states medio --scale 0.75 --format jpeg --quality 90 --out docs/screenshots --plain`.

## Releases

Every version is an annotated tag `vX.Y.Z` on `main` with a GitHub Release of the same name, and the version in `package.json` and `.claude-plugin/plugin.json` matches it. Release notes are always bilingual: an `## English` section first and an `## Español` section after it, with the same content in both.

---

## Resumen en español

Este repositorio es un mod de Claude Code con diecisiete fondos SVG animados que reaccionan al contexto, al límite de 5 horas, a cuando Claude trabaja y a tres eventos (fin de turno, commit y error).

- **Desarrollo:** `npm install` y luego `claude --plugin-dir <repo>`, o un junction/enlace en `~/.claude/skills/themes`. Usa `/tema <id>` para probar y `/reload-plugins` tras editar.
- **Un tema nuevo:** `hooks/<id>.ts` con `(s: Estado, ahoraMs) => string`, registro en `hooks/temas.ts` (paleta de 4 superficies, 3 textos, acento y tinte) textos en `hooks/textos.ts` (español e inglés) y su miniatura en `hooks/miniaturas.ts`. Parte de `oceano.ts`.
- **Reglas duras:** sin `@property` ni animar `--x` en `@keyframes`; raíz `<svg>` solo con `xmlns`, `viewBox` y `preserveAspectRatio`; CSS conservador; solo `transform` y `opacity` animados; bucles sin salto (`relojFase`, nunca `t % dur`); transiciones y eventos con los helpers de `comun.ts`; azar a nivel de módulo con `azar()`; SVG de menos de 110 000 caracteres; `prefers-reduced-motion`.
- **Reglas visuales:** nada flota, nada de patrones regulares, formas naturales, eventos con origen y destino físicos, paleta oscura, lo importante lejos del centro y del borde inferior, escena recortada por la app.
- **Presupuesto:** hilo principal 10 ms/s o menos; capas y área son solo advertencias informativas.
- **Verificar:** `npm run typecheck`, `npm test`, `npm run scan`, `npm run loops`, `npm run sheet -- <id>` (y `--transition`), `npm run perf -- <id>:medio <id>:trabajando`. Mira las capturas a tamaño real.
- **PR:** usa la plantilla; adjunta la hoja de contacto, la transición y la medición de rendimiento.
- **Releases:** cada versión es un tag anotado `vX.Y.Z` en `main` con su GitHub Release, y la versión de `package.json` y `.claude-plugin/plugin.json` coincide. Las notas van siempre en inglés y español: primero `## English`, luego `## Español`, con el mismo contenido.
