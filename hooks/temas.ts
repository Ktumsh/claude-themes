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
import { faro } from './faro.ts'
import { luna } from './luna.ts'
import { ocaso } from './ocaso.ts'
import { lavanda } from './lavanda.ts'
import { cerezos } from './cerezos.ts'
import { acuarela } from './acuarela.ts'
import { servidores } from './servidores.ts'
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
  panel: string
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
      panel: s1,
      escena,
      look: {
        colors: theme,
        backdrop: { scene: id },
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
    superficies: ['#150e12', '#1d1418', '#251a1e', '#2e2024'], textos: ['#f6ece8', '#dbc8c2', '#b19b95'], acento: '#e0a77a', tinte: '#150e12',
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
  tema('faro', faro, {
    superficies: ['#08121c', '#0d1925', '#13212f', '#192939'], textos: ['#edf3f8', '#c3d1dd', '#93a6b6'], acento: '#f2c46b', tinte: '#08121c',
  }),
  tema('luna', luna, {
    superficies: ['#0b1020', '#10172a', '#161e34', '#1c263f'], textos: ['#eef1fa', '#c6cde0', '#97a0b8'], acento: '#c9d6ff', tinte: '#0b1020',
  }),
  tema('ocaso', ocaso, {
    superficies: ['#170c14', '#20121b', '#291823', '#321e2b'], textos: ['#fbeef0', '#e0c7cc', '#b4979e'], acento: '#ff9a5c', tinte: '#170c14',
  }),
  tema('lavanda', lavanda, {
    superficies: ['#100c1a', '#171223', '#1e182d', '#251e37'], textos: ['#f1ecfa', '#cdc3e0', '#a196b8'], acento: '#a98bf0', tinte: '#100c1a',
  }),
  tema('cerezos', cerezos, {
    superficies: ['#140c14', '#1c121c', '#241824', '#2c1e2d'], textos: ['#fbeef3', '#e0c6d2', '#b497a6'], acento: '#ff8fb8', tinte: '#140c14',
  }),
  tema('acuarela', acuarela, {
    superficies: ['#0c0f26', '#131838', '#1a2046', '#222856'], textos: ['#eef0fa', '#cdcbe2', '#a09bbc'], acento: '#f6ae8a', tinte: '#0c0f26',
  }),
  tema('servidores', servidores, {
    superficies: ['#060d10', '#0b1519', '#101d22', '#15262c'], textos: ['#e4f3f0', '#b3cfca', '#81a19c'], acento: '#5dff9b', tinte: '#060d10',
  }),
])
