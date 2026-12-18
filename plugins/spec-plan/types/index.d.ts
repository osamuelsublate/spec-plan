export type Onda = {
  /** Número da onda, como "1.2". */
  id: string
  /** Nome da onda, tirado de "## Onda 1.2: nome" no arquivo da fase. */
  nome: string | null
  concluida: boolean
  /** O que existe no app ao final da onda (a linha "Entrega:"). */
  entrega: string | null
  /** Os passos numerados de "Teste da pessoa:". */
  teste: string[]
}

export type Fase = {
  numero: number
  nome: string
  concluida: boolean
  ondas: Onda[]
}

export type Progresso = {
  /** Quantas etapas, da primeira em diante, já gravaram o seu arquivo (0 a 7). */
  feitas: number
  /** Nome provisório do app, tirado de spec/visao.md. */
  nome: string | null
  /** Telas decididas pela mesa de design ("### " em "## Telas" de spec/visual.md). */
  telas: string[]
  /** Fases e ondas de plan/indice.md e plan/faseN_*.md, com o que já foi concluído. */
  fases: Fase[]
}

declare module 'claude-code' {
  interface PluginState {
    'spec-plan': { progresso: Shaped<Progresso | null>; ativo: boolean; ajudante: boolean }
  }
}
