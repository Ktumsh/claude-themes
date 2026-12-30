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
import { reloj } from './reloj.ts'
import { abisal } from './abisal.ts'
import { biblioteca } from './biblioteca.ts'
import { fragua } from './fragua.ts'
import { invernadero } from './invernadero.ts'
import { astillero } from './astillero.ts'
import { makeColors } from './make-colors.js'
import { TEXTOS } from './textos.ts'

type Paleta = {
  superficies: [string, string, string, string]
  textos: [string, string, string]
  acento: string
  tinte: string
  letra?: 'serif' | 'mono'
  horizonte?: number
  // Opacidad extra de la banda del chat en escenas claras detrás del texto.
  refuerzo?: number
  sonido?: { escala: [string, string, string, string]; ambiente: NonNullable<ThemeSound['ambience']>; volumen?: number }
}

const suave = ({ layers, reverb }: NonNullable<ThemeSound['ambience']>, volumen = 0.5): NonNullable<ThemeSound['ambience']> => ({
  layers: layers.map(l => ({
    ...l,
    gain: (l.gain ?? 0.5) * volumen,
    ...(l.tremolo === undefined ? {} : { tremolo: l.tremolo.hz > 1 ? l.tremolo : { hz: Math.min(l.tremolo.hz, 0.12), depth: Math.min(l.tremolo.depth, 0.3) } }),
  })),
  ...(reverb === undefined ? {} : { reverb }),
})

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
  horizonte?: number
  refuerzo?: number
}

// Los de serie más claros: sobre su propio fondo no llegan a 4,5:1 en estas superficies.
const GIT = { removed: '#ff98ac', merged: '#c5aaff', closed: '#ff9b96', conflicting: '#fba160', draft: '#b9b9b9' }

const tema = (id: keyof typeof TEXTOS.en.temas, escena: Tema['escena'], p: Paleta): [string, Tema] => {
  const [s0, s1, s2, s3] = p.superficies
  const [t0, t1, t2] = p.textos
  const { theme, problems } = makeColors({
    label: TEXTOS.en.temas[id].nombre,
    only: 'dark',
    roles: { accent: { seed: p.acento, fillShade: 400 }, danger: { seed: '#e07a6b', fillShade: 400 }, success: '#7fc29b', warning: '#e3b36a', pro: '#b49be6' },
    // Cualquier otro tema de código pinta los paneles con su propio fondo en vez del de la escena.
    codeTheme: { dark: 'claude-dark' },
    dark: {
      git: GIT,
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
        ...(p.sonido === undefined ? {} : { sound: { ambience: suave(p.sonido.ambiente, p.sonido.volumen), cues: avisos(p.sonido.escala) } }),
      },
      problems,
      ...(p.horizonte === undefined ? {} : { horizonte: p.horizonte }),
      ...(p.refuerzo === undefined ? {} : { refuerzo: p.refuerzo }),
    },
  ]
}

export const TEMAS: Record<string, Tema> = Object.fromEntries([
  tema('cordillera', cordillera, {
    horizonte: 0.5,
    refuerzo: 0.25,
    superficies: ['#0f1424', '#151b2e', '#1b2238', '#212942'], textos: ['#eef1f8', '#c3cadb', '#9aa3ba'], acento: '#7aa7e8', tinte: '#0f1424',
    sonido: {
      escala: ['E5', 'G#5', 'B5', 'E6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.12, filter: { type: 'bandpass', hz: 380, to: 760 }, tremolo: { hz: 0.07, depth: 0.5 } },
          { wave: 'brown', drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 200 } },
          { wave: 'sine', notes: ['E6', 'D6'], scatter: 0.04, gain: 0.04, attack: 0.02, release: 0.8, glide: -7 },
        ],
        reverb: 0.3,
      },
    },
  }),
  tema('atacama', atacama, {
    horizonte: 0.62,
    superficies: ['#120d17', '#1a1321', '#221a2b', '#2b2135'], textos: ['#f7ecf0', '#dcc8d1', '#b29dab'], acento: '#e8a47e', tinte: '#120d17',
    sonido: {
      escala: ['D5', 'E5', 'A5', 'D6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'bandpass', hz: 450, to: 900 }, tremolo: { hz: 0.05, depth: 0.6 } },
          { wave: 'brown', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 150 } },
          { wave: 'sine', notes: ['B4', 'D5'], scatter: 0.03, gain: 0.05, attack: 1.4, release: 2.2, glide: 2 },
        ],
      },
    },
  }),
  tema('aurora', aurora, {
    horizonte: 0.58, refuerzo: 0.25,
    superficies: ['#07141c', '#0c1c26', '#112430', '#162c3a'], textos: ['#eaf7f4', '#bfdcd6', '#8fb3ac'], acento: '#5fe0b0', tinte: '#07141c',
    sonido: {
      escala: ['A5', 'C#6', 'E6', 'B6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.06, filter: { type: 'lowpass', hz: 500, to: 800 }, tremolo: { hz: 0.05, depth: 0.3 } },
          { wave: 'bell', notes: ['E6', 'F#6', 'B6'], scatter: 0.06, gain: 0.04, release: 2.5 },
        ],
        reverb: 0.35,
      },
    },
  }),
  tema('galaxia', galaxia, {
    refuerzo: 0.2,
    superficies: ['#0e0a1c', '#151027', '#1c1632', '#231c3d'], textos: ['#f1ecfb', '#cbc1e3', '#a094bd'], acento: '#b48cff', tinte: '#0e0a1c',
    sonido: {
      escala: ['C5', 'G5', 'D6', 'G6'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.06, filter: { type: 'lowpass', hz: 120 } },
          { wave: 'bell', notes: ['G6', 'A6', 'D7'], scatter: 0.05, gain: 0.035, release: 3 },
        ],
        reverb: 0.4,
      },
    },
  }),
  tema('oceano', oceano, {
    horizonte: 0.48,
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
    horizonte: 0.65,
    superficies: ['#110a1c', '#180f26', '#1f1530', '#271b3b'], textos: ['#f7eefb', '#d8c6e2', '#ab97b8'], acento: '#ff4fb4', tinte: '#110a1c',
    letra: 'mono',
    sonido: {
      escala: ['F#5', 'A5', 'C#6', 'E6'],
      ambiente: {
        layers: [
          { wave: 'crackle', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 1400 } },
          { wave: 'pink', drone: true, gain: 0.06, filter: { type: 'bandpass', hz: 1200, to: 1800 } },
          { wave: 'brown', drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 220 } },
          { wave: 'pink', scatter: 0.06, gain: 0.1, attack: 1.2, release: 1.6, filter: { type: 'bandpass', hz: 700, to: 2200 } },
          { wave: 'sine', notes: ['A5', 'C6', 'E6'], scatter: 0.12, gain: 0.03, attack: 0.005, release: 0.3, glide: -5 },
        ],
        reverb: 0.2,
      },
    },
  }),
  tema('volcan', volcan, {
    horizonte: 0.62,
    superficies: ['#160c0b', '#1f1210', '#281815', '#311e1a'], textos: ['#fbeee9', '#e2c8c0', '#b89990'], acento: '#ff7a3d', tinte: '#160c0b',
    sonido: {
      escala: ['D5', 'F5', 'A5', 'D6'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.3, filter: { type: 'lowpass', hz: 140, to: 220 } },
          { wave: 'crackle', drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 900 } },
          { wave: 'brown', scatter: 0.04, gain: 0.35, attack: 0.4, release: 3.2, filter: { type: 'lowpass', hz: 120 } },
        ],
      },
    },
  }),
  tema('tormenta', tormenta, {
    horizonte: 0.7, refuerzo: 0.2,
    superficies: ['#0b0d1e', '#111429', '#171b35', '#1e2342'], textos: ['#eeeff8', '#cccee2', '#9a9dba'], acento: '#a3b1ff', tinte: '#0b0d1e',
    sonido: {
      escala: ['A4', 'C5', 'E5', 'A5'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.13, filter: { type: 'lowpass', hz: 1800 } },
          { wave: 'crackle', drone: true, gain: 0.06, filter: { type: 'lowpass', hz: 2000 } },
          { wave: 'pink', drone: true, gain: 0.14, filter: { type: 'bandpass', hz: 250, to: 800 }, tremolo: { hz: 0.1, depth: 0.3 } },
          { wave: 'brown', scatter: 0.04, gain: 0.4, attack: 0.3, release: 3.2, filter: { type: 'lowpass', hz: 200, to: 50 } },
          { wave: 'brown', scatter: 0.02, gain: 0.5, attack: 0.03, release: 3, filter: { type: 'lowpass', hz: 700, to: 50 } },
        ],
      },
    },
  }),
  tema('nevada', nevada, {
    horizonte: 0.6,
    refuerzo: 0.2,
    superficies: ['#0d1422', '#131b2c', '#192236', '#1f2a40'], textos: ['#eef3fb', '#c7d1e2', '#99a5bb'], acento: '#9cc4ff', tinte: '#0d1422',
    sonido: {
      escala: ['B5', 'D#6', 'F#6', 'B6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 450, to: 900 }, tremolo: { hz: 0.06, depth: 0.6 } },
          { wave: 'bell', notes: ['B6', 'E7'], scatter: 0.04, gain: 0.025, release: 2 },
        ],
        reverb: 0.3,
      },
    },
  }),
  tema('bosque', bosque, {
    horizonte: 0.55,
    refuerzo: 0.25,
    superficies: ['#0f1712', '#152019', '#1b2820', '#213027'], textos: ['#e9f1ea', '#c0d0c3', '#94a898'], acento: '#8cc78a', tinte: '#0f1712',
    letra: 'serif',
    sonido: {
      escala: ['G5', 'B5', 'D6', 'G6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 800, to: 1400 }, tremolo: { hz: 0.11, depth: 0.4 } },
          { wave: 'sine', notes: ['E6', 'G6', 'A6', 'C7'], scatter: 0.15, gain: 0.06, attack: 0.01, release: 0.14, glide: 5, pan: -0.4 },
          { wave: 'sine', notes: ['D6', 'F#6', 'B6'], scatter: 0.1, gain: 0.05, attack: 0.01, release: 0.18, glide: -4, pan: 0.5 },
        ],
        reverb: 0.15,
      },
    },
  }),
  tema('faro', faro, {
    horizonte: 0.5, refuerzo: 0.2,
    superficies: ['#0a1413', '#101d1b', '#172724', '#1e322e'], textos: ['#eef4f0', '#c6d5cd', '#96aaa1'], acento: '#f2c46b', tinte: '#0a1413',
    sonido: {
      escala: ['C5', 'E5', 'G5', 'C6'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.2, filter: { type: 'lowpass', hz: 280, to: 560 } },
          { wave: 'pink', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 500, to: 1000 }, tremolo: { hz: 0.06, depth: 0.5 } },
          { wave: 'triangle', notes: ['A2'], scatter: 0.02, gain: 0.1, attack: 0.8, release: 2.2, filter: { type: 'lowpass', hz: 300 } },
        ],
        reverb: 0.2,
      },
    },
  }),
  tema('luna', luna, {
    horizonte: 0.55,
    superficies: ['#0b1020', '#10172a', '#161e34', '#1c263f'], textos: ['#eef1fa', '#c6cde0', '#97a0b8'], acento: '#c9d6ff', tinte: '#0b1020',
    letra: 'serif',
    sonido: {
      escala: ['E5', 'G5', 'B5', 'E6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 500 } },
          { wave: 'sine', notes: ['E4'], scatter: 0.02, gain: 0.04, attack: 0.05, release: 0.5, glide: -2 },
        ],
        reverb: 0.2,
      },
    },
  }),
  tema('ocaso', ocaso, {
    superficies: ['#170c14', '#20121b', '#291823', '#321e2b'], textos: ['#fbeef0', '#e0c7cc', '#b4979e'], acento: '#ff9a5c', tinte: '#170c14', refuerzo: 0.2,
    sonido: {
      escala: ['F5', 'A5', 'C6', 'F6'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.12, filter: { type: 'lowpass', hz: 500 }, tremolo: { hz: 0.07, depth: 0.5 } },
          { wave: 'bell', notes: ['C6', 'F6'], scatter: 0.04, gain: 0.03, release: 2 },
        ],
        reverb: 0.25,
      },
    },
  }),
  tema('lavanda', lavanda, {
    horizonte: 0.5,
    superficies: ['#100c1a', '#171223', '#1e182d', '#251e37'], textos: ['#f1ecfa', '#cdc3e0', '#a196b8'], acento: '#a98bf0', tinte: '#100c1a',
    letra: 'serif',
    sonido: {
      escala: ['A5', 'C#6', 'E6', 'A6'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.08, filter: { type: 'bandpass', hz: 420, to: 840 }, tremolo: { hz: 0.1, depth: 0.4 } },
          { wave: 'sine', notes: ['A6', 'C7'], scatter: 0.08, gain: 0.04, attack: 0.01, release: 0.12, glide: 4 },
        ],
      },
    },
  }),
  tema('cerezos', cerezos, {
    horizonte: 0.47, refuerzo: 0.1,
    superficies: ['#140c14', '#1c121c', '#241824', '#2c1e2d'], textos: ['#fbeef3', '#e0c6d2', '#b497a6'], acento: '#ff8fb8', tinte: '#140c14',
    letra: 'serif',
    sonido: {
      escala: ['D5', 'E5', 'A5', 'B5'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'lowpass', hz: 900 }, tremolo: { hz: 0.08, depth: 0.4 } },
          { wave: 'bell', notes: ['D5', 'E5', 'G5', 'A5', 'B5'], scatter: 0.07, gain: 0.04, release: 1.8 },
        ],
        reverb: 0.3,
      },
    },
  }),
  tema('acuarela', acuarela, {
    horizonte: 0.47, refuerzo: 0.2,
    superficies: ['#0c0f26', '#131838', '#1a2046', '#222856'], textos: ['#eef0fa', '#cdcbe2', '#a09bbc'], acento: '#f6ae8a', tinte: '#0c0f26',
    letra: 'serif',
    sonido: {
      escala: ['C5', 'E5', 'G5', 'A5'],
      ambiente: {
        layers: [
          { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 600 } },
          { wave: 'sine', notes: ['C6', 'E6', 'G6', 'A6'], scatter: 0.2, gain: 0.04, attack: 0.005, release: 0.2, glide: 7 },
        ],
        reverb: 0.3,
      },
    },
  }),
  tema('servidores', servidores, {
    refuerzo: 0.2,
    superficies: ['#060d10', '#0b1519', '#101d22', '#15262c'], textos: ['#e4f3f0', '#b3cfca', '#81a19c'], acento: '#5dff9b', tinte: '#060d10',
    letra: 'mono',
    sonido: {
      escala: ['A5', 'C6', 'E6', 'A6'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 200 }, tremolo: { hz: 18, depth: 0.2 } },
          { wave: 'sine', notes: [50, 100], drone: true, gain: 0.03 },
          { wave: 'brown', drone: true, gain: 0.035, filter: { type: 'bandpass', hz: 320 } },
        ],
        reverb: 0.08,
      },
    },
  }),
  tema('reloj', reloj, {
    horizonte: 0.68,
    refuerzo: 0.1,
    superficies: ['#120b07', '#1d130c', '#291b11', '#372517'], textos: ['#f8ecd6', '#dcc6a4', '#b09874'], acento: '#e8ad52', tinte: '#120b07',
    letra: 'serif',
    sonido: {
      escala: ['D4', 'G4', 'B4', 'D5'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.1, filter: { type: 'bandpass', hz: 260 }, tremolo: { hz: 1.25, depth: 0.45 } },
          { wave: 'brown', drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 160 } },
          { wave: 'bell', notes: ['G3', 'D4'], scatter: 0.02, gain: 0.05, release: 3.6 },
        ],
        reverb: 0.35,
      },
    },
  }),
  tema('abisal', abisal, {
    refuerzo: 0.12,
    superficies: ['#04121d', '#081b29', '#0c2434', '#112e41'], textos: ['#e6f5fa', '#b9d3de', '#87a6b5'], acento: '#5fdcec', tinte: '#04121d',
    sonido: {
      escala: ['E4', 'G4', 'B4', 'E5'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.34, filter: { type: 'lowpass', hz: 130, to: 210 } },
          { wave: 'brown', drone: true, gain: 0.09, filter: { type: 'bandpass', hz: 320 }, tremolo: { hz: 0.05, depth: 0.3 } },
          { wave: 'sine', notes: ['E6'], scatter: 0.045, gain: 0.035, attack: 0.02, release: 3.4 },
        ],
        reverb: 0.7,
      },
    },
  }),
  tema('biblioteca', biblioteca, {
    letra: 'serif',
    refuerzo: 0.15,
    superficies: ['#06140f', '#0b1f18', '#112b21', '#18382c'], textos: ['#f3ecd6', '#cdd3ba', '#98a78e'], acento: '#e0b35c', tinte: '#06140f',
    sonido: {
      escala: ['G3', 'B3', 'D4', 'G4'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.3, filter: { type: 'lowpass', hz: 260 }, tremolo: { hz: 0.06, depth: 0.2 } },
          { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 900, to: 1300 }, tremolo: { hz: 0.09, depth: 0.3 } },
          { wave: 'pink', scatter: 0.05, gain: 0.05, attack: 0.5, release: 0.9, filter: { type: 'bandpass', hz: 2200, to: 3400 } },
        ],
        reverb: 0.5,
      },
    },
  }),
  tema('fragua', fragua, {
    refuerzo: 0.2,
    superficies: ['#080e1b', '#0e1626', '#152033', '#1d2a42'], textos: ['#eff4fd', '#c3d0e6', '#92a3c0'], acento: '#ff9d4d', tinte: '#080e1b',
    sonido: {
      escala: ['D4', 'A4', 'D5', 'F#5'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.26, filter: { type: 'lowpass', hz: 190, to: 340 }, tremolo: { hz: 0.22, depth: 0.25 } },
          { wave: 'pink', drone: true, gain: 0.035, filter: { type: 'bandpass', hz: 480, to: 760 }, tremolo: { hz: 0.45, depth: 0.55 } },
          { wave: 'bell', notes: ['A5', 'D6'], scatter: 0.03, gain: 0.025, attack: 0.004, release: 1.7 },
        ],
        reverb: 0.35,
      },
    },
  }),
  tema('invernadero', invernadero, {
    refuerzo: 0.2,
    superficies: ['#071412', '#0c1f1c', '#122b27', '#193a34'], textos: ['#ecf8f1', '#bfd8cd', '#8caa9e'], acento: '#f07cc4', tinte: '#071412',
    sonido: {
      escala: ['C4', 'E4', 'A4', 'C5'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.24, filter: { type: 'lowpass', hz: 210 }, tremolo: { hz: 0.07, depth: 0.2 } },
          { wave: 'pink', drone: true, gain: 0.035, filter: { type: 'bandpass', hz: 1500, to: 2100 }, tremolo: { hz: 0.1, depth: 0.3 } },
          { wave: 'sine', notes: ['A5', 'E6'], scatter: 0.05, gain: 0.03, attack: 0.004, release: 0.5 },
        ],
        reverb: 0.55,
      },
    },
  }),
  tema('astillero', astillero, {
    horizonte: 0.69,
    refuerzo: 0.2,
    superficies: ['#06161c', '#0a2029', '#0f2b35', '#153843'], textos: ['#edf6f3', '#b9d0c9', '#88a5a0'], acento: '#f0745c', tinte: '#06161c',
    sonido: {
      escala: ['D4', 'G4', 'B4', 'D5'],
      ambiente: {
        layers: [
          { wave: 'brown', drone: true, gain: 0.26, filter: { type: 'lowpass', hz: 240, to: 380 }, tremolo: { hz: 0.08, depth: 0.3 } },
          { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 620, to: 980 }, tremolo: { hz: 0.11, depth: 0.3 } },
          { wave: 'triangle', notes: ['D2', 'E2'], scatter: 0.025, gain: 0.09, attack: 0.25, release: 1.6, filter: { type: 'lowpass', hz: 260 } },
        ],
        reverb: 0.4,
      },
    },
  }),
])
