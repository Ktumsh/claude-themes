## What changes

<!-- New theme, fix to a theme, tooling or docs. Which theme ids. -->

## Checklist

- [ ] `npm run typecheck` passes
- [ ] `npm run scan` passes
- [ ] `npm run loops` passes (any new entry in `tools/loops-allow.json` is justified in a line)
- [ ] Contact sheet attached (`npm run sheet -- <id>`): 5 %, 45 %, 90 %, working, no data, the 3 events, 1200x1000 and 2400x900
- [ ] Transition checked (`npm run sheet -- <id> --transition`): context 10 to 80 and limit 20 to 90 are smooth and nothing floats or leaves its place
- [ ] Performance measured (`npm run perf -- <id>:medio <id>:trabajando`) with the main thread at 10 ms/s or less (layer count and area are informational)
- [ ] Texts added in Spanish and English (`hooks/textos.ts`), theme registered in `hooks/temas.ts`
- [ ] Existing files keep their line endings; no `@property`, no animated `--custom` properties

## Screenshots / contact sheets

<!-- Drag the images here. -->
