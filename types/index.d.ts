export type Evento = 'fugaz' | 'cometa' | 'rayo' | 'compacta' | 'envio'
export type Idioma = 'es' | 'en'

export type Estado = {
  contexto: number | null
  limite: number | null
  trabajando: boolean
  evento: Evento | null
  contextoAntes: number | null
  limiteAntes: number | null
  contextoMs: number
  limiteMs: number
  contextoTxt: number | null
  limiteTxt: number | null
  trabajadoMs: number
  desdeMs: number | null
  trabajoMs: number
  trabajoAntes: number
  eventoMs: number
  idioma: Idioma
}

export type Vidrio = 'off' | 'light' | 'normal' | 'strong'

export type Banda = 'off' | 'light' | 'strong'

export type Ajustes = {
  tema: string
  vidrio: Vidrio
  banda: Banda
  animaciones: boolean
  eventos: boolean
  indicador: boolean
  excluidos: string[]
}

declare module 'claude-code' {
  interface PluginState {
    themes: { actual: string; sesion: Estado; ajustes: Ajustes; eligiendo: boolean }
  }
}
