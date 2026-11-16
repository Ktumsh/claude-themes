export type Evento = 'fugaz' | 'cometa' | 'rayo'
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

declare module 'claude-code' {
  interface PluginState {
    themes: { actual: string; sesion: Estado }
  }
}
