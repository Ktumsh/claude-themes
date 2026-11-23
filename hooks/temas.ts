import type { ThemeCue, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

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
  letra?: 'serif' | 'mono'
  sonido?: { escala: [string, string, string, string]; ambiente: NonNullable<ThemeSound['ambience']> }
}

const octavaAbajo = (nota: string) => nota.replace(/\d$/, d => String(Number(d) - 1))

const avisos = ([a, b, c, d]: [string, string, string, string]): NonNullable<ThemeSound['cues']> => {
  const campana = (notes: string[], gain: number, step?: number): ThemeCue => ({
    layers: [{ wave: 'bell', notes, gain, release: 1.2, ...(step === undefined ? {} : { step }) }],
    reverb: 0.25,
  })
  return {
    send: { layers: [{ wave: 'sine', notes: [c], gain: 0.12, attack: 0.01, release: 0.3 }] },
    done: campana([a, b, c], 0.22, 0.09),
    ask: campana([b, d], 0.2, 0.12),
    error: { layers: [{ wave: 'triangle', notes: [octavaAbajo(b), octavaAbajo(a)], step: 0.16, gain: 0.18, release: 0.5, filter: { type: 'lowpass', hz: 1400 } }] },
    compact: { layers: [{ wave: 'pink', gain: 0.12, attack: 0.25, release: 0.7, filter: { type: 'bandpass', hz: 500, to: 2200 } }] },
    click: campana([a, b, c, d], 0.14),
  }
}

const hex = (c: string) => c as `#${string}`

const estilo = (p: Paleta): ThemeStyle => {
  const [, s1, s2, s3] = p.superficies.map(hex) as [unknown, `#${string}`, `#${string}`, `#${string}`]
  const [t0, t1] = p.textos.map(hex) as [`#${string}`, `#${string}`]
  return {
    ...(p.letra === undefined ? {} : { Heading: { fontFamily: [p.letra] } }),
    UserMessage: {
      color: t0,
      backgroundColor: s2,
      fill: { gradient: { stops: [s3, s2], angle: 160 } },
      radius: 18,
      paddingX: 16,
      paddingY: 12,
      shadow: { y: 8, blur: 24, color: hex(`${p.tinte}b3`) },
    },
    ToolUse: { color: t1, backgroundColor: hex(`${s1}eb`), radius: 10, paddingX: 10, paddingY: 4 },
  }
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
        style: estilo(p),
        ...(p.sonido === undefined ? {} : { sound: { ambience: p.sonido.ambiente, cues: avisos(p.sonido.escala) } }),
      },
      problems,
    },
  ]
}

export const TEMAS: Record<string, Tema> = Object.fromEntries([
  tema('cordillera', cordillera, {
    superficies: ['#0f1424', '#151b2e', '#1b2238', '#212942'], textos: ['#eef1f8', '#c3cadb', '#9aa3ba'], acento: '#7aa7e8', tinte: '#0f1424',
    sonido: {
      escala: ['E5', 'G#5', 'B5', 'E6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 600, to: 1200 }, tremolo: { hz: 0.07, depth: 0.5 } },
          { wave: 'brown', drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 200 } },
          { wave: 'sine', notes: ['E6', 'D6'], scatter: 0.04, gain: 0.04, attack: 0.02, release: 0.8, glide: -7 },
        ],
        reverb: 0.3,
      },
    },
  }),
  tema('atacama', atacama, {
    superficies: ['#150e12', '#1d1418', '#251a1e', '#2e2024'], textos: ['#f6ece8', '#dbc8c2', '#b19b95'], acento: '#e0a77a', tinte: '#150e12',
    sonido: {
      escala: ['D5', 'E5', 'A5', 'D6'],
      ambiente: {
        layers: [
          { wave: 'white', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 1500, to: 3000 }, tremolo: { hz: 0.05, depth: 0.6 } },
          { wave: 'brown', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 150 } },
          { wave: 'crackle', scatter: 0.3, gain: 0.03, release: 0.1, filter: { type: 'bandpass', hz: 3000 } },
        ],
      },
    },
  }),
  tema('aurora', aurora, {
    superficies: ['#07141c', '#0c1c26', '#112430', '#162c3a'], textos: ['#eaf7f4', '#bfdcd6', '#8fb3ac'], acento: '#5fe0b0', tinte: '#07141c',
    sonido: {
      escala: ['A5', 'C#6', 'E6', 'B6'],
      ambiente: {
        layers: [
          { wave: 'sine', notes: ['A3', 'E4', 'B4'], drone: true, gain: 0.07, filter: { type: 'lowpass', hz: 900, to: 1600 } },
          { wave: 'triangle', notes: ['C#5'], drone: true, gain: 0.03, tremolo: { hz: 0.2, depth: 0.5 } },
          { wave: 'bell', notes: ['E6', 'F#6', 'B6'], scatter: 0.06, gain: 0.04, release: 2.5 },
        ],
        reverb: 0.35,
      },
    },
  }),
  tema('galaxia', galaxia, {
    superficies: ['#0e0a1c', '#151027', '#1c1632', '#231c3d'], textos: ['#f1ecfb', '#cbc1e3', '#a094bd'], acento: '#b48cff', tinte: '#0e0a1c',
    sonido: {
      escala: ['C5', 'G5', 'D6', 'G6'],
      ambiente: {
        layers: [
          { wave: 'sine', notes: ['C3', 'G3'], drone: true, gain: 0.08, tremolo: { hz: 0.05, depth: 0.3 } },
          { wave: 'brown', drone: true, gain: 0.06, filter: { type: 'lowpass', hz: 120 } },
          { wave: 'bell', notes: ['G6', 'A6', 'D7'], scatter: 0.05, gain: 0.035, release: 3 },
        ],
        reverb: 0.4,
      },
    },
  }),
  tema('oceano', oceano, {
    superficies: ['#061624', '#0a1e30', '#0f263b', '#142e46'], textos: ['#e8f4fb', '#bcd5e4', '#8aa9bd'], acento: '#4fb8f0', tinte: '#061624',
    letra: 'serif',
    sonido: {
      escala: ['D5', 'F#5', 'A5', 'D6'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.32, filter: { type: 'lowpass', hz: 420, to: 900 } },
          { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 1600 }, tremolo: { hz: 0.09, depth: 0.6 } },
          { wave: 'bell', notes: ['A4', 'D5'], scatter: 0.03, gain: 0.05, release: 3 },
        ],
        reverb: 0.2,
      },
    },
  }),
  tema('neon', neon, {
    superficies: ['#110a1c', '#180f26', '#1f1530', '#271b3b'], textos: ['#f7eefb', '#d8c6e2', '#ab97b8'], acento: '#ff4fb4', tinte: '#110a1c',
    letra: 'mono',
    sonido: {
      escala: ['F#5', 'A5', 'C#6', 'E6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.14, filter: { type: 'lowpass', hz: 2000 } },
          { wave: 'crackle', scatter: 4, gain: 0.05, release: 0.05, filter: { type: 'highpass', hz: 2000 } },
          { wave: 'saw', notes: ['A1'], drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 160 }, tremolo: { hz: 0.3, depth: 0.2 } },
        ],
      },
    },
  }),
  tema('volcan', volcan, {
    superficies: ['#160c0b', '#1f1210', '#281815', '#311e1a'], textos: ['#fbeee9', '#e2c8c0', '#b89990'], acento: '#ff7a3d', tinte: '#160c0b',
    sonido: {
      escala: ['D5', 'F5', 'A5', 'D6'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.3, filter: { type: 'lowpass', hz: 140, to: 220 } },
          { wave: 'crackle', scatter: 3, gain: 0.07, release: 0.06, filter: { type: 'lowpass', hz: 3000 } },
          { wave: 'brown', scatter: 0.04, gain: 0.35, attack: 0.4, release: 3.5, filter: { type: 'lowpass', hz: 120 } },
        ],
      },
    },
  }),
  tema('tormenta', tormenta, {
    superficies: ['#0c1017', '#121720', '#181e29', '#1e2532'], textos: ['#edf1f7', '#c6cedb', '#98a2b3'], acento: '#8fb4ff', tinte: '#0c1017',
    sonido: {
      escala: ['A4', 'C5', 'E5', 'A5'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.22, filter: { type: 'lowpass', hz: 2600 } },
          { wave: 'crackle', scatter: 6, gain: 0.08, release: 0.05, filter: { type: 'highpass', hz: 1800 } },
          { wave: 'brown', drone: true, gain: 0.14, filter: { type: 'lowpass', hz: 260 } },
          { wave: 'brown', scatter: 0.03, gain: 0.45, attack: 0.25, release: 4, filter: { type: 'lowpass', hz: 180, to: 60 } },
        ],
      },
    },
  }),
  tema('nevada', nevada, {
    superficies: ['#0d1422', '#131b2c', '#192236', '#1f2a40'], textos: ['#eef3fb', '#c7d1e2', '#99a5bb'], acento: '#9cc4ff', tinte: '#0d1422',
    sonido: {
      escala: ['B5', 'D#6', 'F#6', 'B6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 900, to: 1800 }, tremolo: { hz: 0.06, depth: 0.6 } },
          { wave: 'bell', notes: ['B6', 'E7'], scatter: 0.04, gain: 0.025, release: 2 },
        ],
        reverb: 0.3,
      },
    },
  }),
  tema('bosque', bosque, {
    superficies: ['#0f1712', '#152019', '#1b2820', '#213027'], textos: ['#e9f1ea', '#c0d0c3', '#94a898'], acento: '#8cc78a', tinte: '#0f1712',
    letra: 'serif',
    sonido: {
      escala: ['G5', 'B5', 'D6', 'G6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 800, to: 1400 }, tremolo: { hz: 0.11, depth: 0.4 } },
          { wave: 'sine', notes: ['E6', 'G6', 'A6', 'C7'], scatter: 0.35, gain: 0.06, attack: 0.01, release: 0.14, glide: 5, pan: -0.4 },
          { wave: 'sine', notes: ['D6', 'F#6', 'B6'], scatter: 0.2, gain: 0.05, attack: 0.01, release: 0.18, glide: -4, pan: 0.5 },
          { wave: 'crackle', scatter: 0.4, gain: 0.04, release: 0.08, filter: { type: 'bandpass', hz: 2500 } },
        ],
        reverb: 0.15,
      },
    },
  }),
  tema('faro', faro, {
    superficies: ['#08121c', '#0d1925', '#13212f', '#192939'], textos: ['#edf3f8', '#c3d1dd', '#93a6b6'], acento: '#f2c46b', tinte: '#08121c',
    sonido: {
      escala: ['C5', 'E5', 'G5', 'C6'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.28, filter: { type: 'lowpass', hz: 420, to: 850 } },
          { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 1400 }, tremolo: { hz: 0.08, depth: 0.6 } },
          { wave: 'saw', notes: ['A2'], scatter: 0.015, gain: 0.12, attack: 0.6, release: 2.5, filter: { type: 'lowpass', hz: 400 } },
        ],
        reverb: 0.2,
      },
    },
  }),
  tema('luna', luna, {
    superficies: ['#0b1020', '#10172a', '#161e34', '#1c263f'], textos: ['#eef1fa', '#c6cde0', '#97a0b8'], acento: '#c9d6ff', tinte: '#0b1020',
    letra: 'serif',
    sonido: {
      escala: ['E5', 'G5', 'B5', 'E6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 500 } },
          { wave: 'sine', notes: ['C7', 'D7'], scatter: 2, gain: 0.015, attack: 0.005, release: 0.04, tremolo: { hz: 30, depth: 0.8 } },
          { wave: 'sine', notes: ['E4'], scatter: 0.02, gain: 0.04, attack: 0.05, release: 0.5, glide: -2 },
        ],
        reverb: 0.2,
      },
    },
  }),
  tema('ocaso', ocaso, {
    superficies: ['#170c14', '#20121b', '#291823', '#321e2b'], textos: ['#fbeef0', '#e0c7cc', '#b4979e'], acento: '#ff9a5c', tinte: '#170c14',
    sonido: {
      escala: ['F5', 'A5', 'C6', 'F6'],
      ambiente: {
        layers: [
          { wave: 'triangle', notes: ['F3', 'C4', 'A4'], drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 700, to: 1100 } },
          { wave: 'brown', drone: true, gain: 0.12, filter: { type: 'lowpass', hz: 500 }, tremolo: { hz: 0.07, depth: 0.5 } },
          { wave: 'bell', notes: ['C6', 'F6'], scatter: 0.04, gain: 0.03, release: 2 },
        ],
        reverb: 0.25,
      },
    },
  }),
  tema('lavanda', lavanda, {
    superficies: ['#100c1a', '#171223', '#1e182d', '#251e37'], textos: ['#f1ecfa', '#cdc3e0', '#a196b8'], acento: '#a98bf0', tinte: '#100c1a',
    letra: 'serif',
    sonido: {
      escala: ['A5', 'C#6', 'E6', 'A6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'bandpass', hz: 700, to: 1300 }, tremolo: { hz: 0.1, depth: 0.4 } },
          { wave: 'saw', notes: ['A3', 'B3'], scatter: 0.15, gain: 0.03, attack: 0.3, release: 1.2, glide: 1, filter: { type: 'lowpass', hz: 600 } },
          { wave: 'sine', notes: ['A6', 'C7'], scatter: 0.2, gain: 0.04, attack: 0.01, release: 0.12, glide: 4 },
        ],
      },
    },
  }),
  tema('cerezos', cerezos, {
    superficies: ['#140c14', '#1c121c', '#241824', '#2c1e2d'], textos: ['#fbeef3', '#e0c6d2', '#b497a6'], acento: '#ff8fb8', tinte: '#140c14',
    letra: 'serif',
    sonido: {
      escala: ['D5', 'E5', 'A5', 'B5'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'lowpass', hz: 900 }, tremolo: { hz: 0.08, depth: 0.4 } },
          { wave: 'bell', notes: ['D5', 'E5', 'G5', 'A5', 'B5'], scatter: 0.12, gain: 0.04, release: 1.8 },
        ],
        reverb: 0.3,
      },
    },
  }),
  tema('acuarela', acuarela, {
    superficies: ['#0c0f26', '#131838', '#1a2046', '#222856'], textos: ['#eef0fa', '#cdcbe2', '#a09bbc'], acento: '#f6ae8a', tinte: '#0c0f26',
    letra: 'serif',
    sonido: {
      escala: ['C5', 'E5', 'G5', 'A5'],
      ambiente: {
        layers: [
          { wave: 'sine', notes: ['C4', 'G4'], drone: true, gain: 0.04, filter: { type: 'lowpass', hz: 800 } },
          { wave: 'sine', notes: ['C6', 'E6', 'G6', 'A6'], scatter: 0.5, gain: 0.04, attack: 0.005, release: 0.2, glide: 7 },
        ],
        reverb: 0.3,
      },
    },
  }),
  tema('servidores', servidores, {
    superficies: ['#060d10', '#0b1519', '#101d22', '#15262c'], textos: ['#e4f3f0', '#b3cfca', '#81a19c'], acento: '#5dff9b', tinte: '#060d10',
    letra: 'mono',
    sonido: {
      escala: ['A5', 'C6', 'E6', 'A6'],
      ambiente: {
        layers: [
          { wave: 'sine', notes: [60, 120], drone: true, gain: 0.05 },
          { wave: 'white', drone: true, gain: 0.06, filter: { type: 'lowpass', hz: 1200 } },
          { wave: 'crackle', scatter: 1.5, gain: 0.03, release: 0.05, filter: { type: 'bandpass', hz: 4000 } },
          { wave: 'square', notes: ['A6'], scatter: 0.02, gain: 0.015, release: 0.08, filter: { type: 'lowpass', hz: 3000 } },
        ],
      },
    },
  }),
])
