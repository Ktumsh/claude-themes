export type Evento = 'fugaz' | 'cometa' | 'rayo' | 'compacta' | 'envio' | 'aprueba' | 'reprueba'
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
  espera: boolean
  esperaMs: number
  inactivo: boolean
  inactivoMs: number
  ayudantes: number
  ayudantesAntes: number
  ayudantesMs: number
  tareaMs: number
  tareaAntes: number
  clawd: boolean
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
  clawd: boolean
  hora: boolean
  inactivo: number
  excluidos: string[]
}

declare module 'claude-code' {
  interface PluginState {
    themes: { actual: string; sesion: Estado; ajustes: Ajustes; eligiendo: boolean; pagina: number; hora: number }
  }
}
