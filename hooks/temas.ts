import type { ThemeSetArgs } from 'claude-code'

import type { Escena } from './comun.ts'
import { cordillera } from './cordillera.ts'
import { neon } from './neon.ts'
import { nevada } from './nevada.ts'
import { atacama } from './atacama.ts'
import { aurora } from './aurora.ts'
import { bosque } from './bosque.ts'
import { galaxia } from './galaxia.ts'
import { oceano } from './oceano.ts'
import { tormenta } from './tormenta.ts'
import { volcan } from './volcan.ts'
import { makeColors } from './make-colors.js'
import { TEXTOS } from './textos.ts'

type Paleta = {
  superficies: [string, string, string, string]
  textos: [string, string, string]
  acento: string
  tinte: string
}

export type Tema = {
  muestra: [string, string]
  escena: Escena
  look: ThemeSetArgs
  problems: string[]
}

const tema = (id: keyof typeof TEXTOS.en.temas, escena: Tema['escena'], p: Paleta): [string, Tema] => {
  const [s0, s1, s2, s3] = p.superficies
  const [t0, t1, t2] = p.textos
  const { theme, problems } = makeColors({
    label: TEXTOS.en.temas[id].nombre,
    only: 'dark',
    roles: { accent: p.acento, danger: '#e07a6b', success: '#7fc29b', warning: '#e3b36a', pro: '#b49be6' },
    dark: {
      gray: {
        anchors: {
          'surface-0': s0, 'surface-1': s1, 'surface-2': s2, 'surface-3': s3,
          'text-primary': t0, 'text-secondary': t1, 'text-muted': t2,
        },
      },
    },
  })
  return [
    id,
    {
      muestra: [p.tinte, p.acento],
      escena,
      look: {
        colors: theme,
        backdrop: { scene: id, glass: { blur: 12, tint: p.tinte, opacity: 0.45 } },
        overrideColorScheme: 'dark',
      },
      problems,
    },
  ]
}

export const TEMAS: Record<string, Tema> = Object.fromEntries([
  tema('cordillera', cordillera, {
    superficies: ['#0f1424', '#151b2e', '#1b2238', '#212942'], textos: ['#eef1f8', '#c3cadb', '#9aa3ba'], acento: '#7aa7e8', tinte: '#0f1424',
  }),
  tema('atacama', atacama, {
    superficies: ['#120f1a', '#1a1522', '#211b2b', '#282134'], textos: ['#f2ecf3', '#cfc4d4', '#a597ab'], acento: '#e0a77a', tinte: '#120f1a',
  }),
  tema('aurora', aurora, {
    superficies: ['#07141c', '#0c1c26', '#112430', '#162c3a'], textos: ['#eaf7f4', '#bfdcd6', '#8fb3ac'], acento: '#5fe0b0', tinte: '#07141c',
  }),
  tema('galaxia', galaxia, {
    superficies: ['#0e0a1c', '#151027', '#1c1632', '#231c3d'], textos: ['#f1ecfb', '#cbc1e3', '#a094bd'], acento: '#b48cff', tinte: '#0e0a1c',
  }),
  tema('oceano', oceano, {
    superficies: ['#061624', '#0a1e30', '#0f263b', '#142e46'], textos: ['#e8f4fb', '#bcd5e4', '#8aa9bd'], acento: '#4fb8f0', tinte: '#061624',
  }),
  tema('neon', neon, {
    superficies: ['#110a1c', '#180f26', '#1f1530', '#271b3b'], textos: ['#f7eefb', '#d8c6e2', '#ab97b8'], acento: '#ff4fb4', tinte: '#110a1c',
  }),
  tema('volcan', volcan, {
    superficies: ['#160c0b', '#1f1210', '#281815', '#311e1a'], textos: ['#fbeee9', '#e2c8c0', '#b89990'], acento: '#ff7a3d', tinte: '#160c0b',
  }),
  tema('tormenta', tormenta, {
    superficies: ['#0c1017', '#121720', '#181e29', '#1e2532'], textos: ['#edf1f7', '#c6cedb', '#98a2b3'], acento: '#8fb4ff', tinte: '#0c1017',
  }),
  tema('nevada', nevada, {
    superficies: ['#0d1422', '#131b2c', '#192236', '#1f2a40'], textos: ['#eef3fb', '#c7d1e2', '#99a5bb'], acento: '#9cc4ff', tinte: '#0d1422',
  }),
  tema('bosque', bosque, {
    superficies: ['#0f1712', '#152019', '#1b2820', '#213027'], textos: ['#e9f1ea', '#c0d0c3', '#94a898'], acento: '#8cc78a', tinte: '#0f1712',
  }),
])
