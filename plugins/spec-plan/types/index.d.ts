export type Progresso = {
  /** Quantas etapas, da primeira em diante, já gravaram o seu arquivo (0 a 7). */
  feitas: number
  /** Nome provisório do app, tirado de spec/visao.md. */
  nome: string | null
  /** Telas decididas pela mesa de design ("### " em "## Telas" de spec/visual.md). */
  telas: string[]
  /** Fases e ondas contadas em plan/indice.md. */
  fases: number
  ondas: number
}

declare module 'claude-code' {
  interface PluginState {
    'spec-plan': { progresso: Shaped<Progresso | null>; ativo: boolean; ajudante: boolean }
  }
}
