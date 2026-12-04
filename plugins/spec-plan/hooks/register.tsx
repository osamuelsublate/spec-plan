import { atom, read, update } from 'claude-code'
import type { EngineInterface as Engine, Register } from 'claude-code'

import type { Progresso } from '../types'

// As 7 etapas e o arquivo que cada uma grava quando termina.
const ETAPAS = [
  { nome: 'O que o app faz', arquivo: 'spec/visao.md' },
  { nome: 'Quem usa', arquivo: 'spec/usuarios.md' },
  { nome: 'Telas e ações', arquivo: 'spec/telas.md' },
  { nome: 'Como o app fica', arquivo: 'spec/visual.md' },
  { nome: 'O que o app guarda', arquivo: 'spec/dados.md' },
  { nome: 'Arquitetura', arquivo: 'spec/arquitetura.md' },
  { nome: 'Plano de construção', arquivo: 'plan/indice.md' },
] as const

const PAINEL = 'spec-plan'
const TITULO = 'Seu app'

// Mude o shape quando os campos de Progresso mudarem.
const progresso = atom({ plugin: 'spec-plan', key: 'progresso' } as const, null, {
  shape: 'progresso-1',
})
// Ligado quando o /spec-plan roda ou quando a pasta tem uma entrevista pela metade.
const ativo = atom({ plugin: 'spec-plan', key: 'ativo' } as const, false)

async function existe($: Engine, caminho: string): Promise<boolean> {
  try {
    return await $.fs.exists(caminho)
  } catch {
    return false
  }
}

async function ler($: Engine, caminho: string): Promise<string | null> {
  try {
    return await $.fs.read(caminho)
  } catch {
    return null
  }
}

function limpar(texto: string): string {
  return texto.replace(/[*_`#>]/g, '').replace(/^[\s:\-–—]+/, '').trim()
}

export function nomeDoApp(visao: string | null): string | null {
  if (!visao) return null
  const linhas = visao.split('\n')
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i] ?? ''
    if (!/nome provis[óo]rio/i.test(linha)) continue
    const resto = limpar(linha.replace(/^.*?nome provis[óo]rio/i, ''))
    if (resto) return resto
    for (let j = i + 1; j < linhas.length; j++) {
      const proxima = limpar(linhas[j] ?? '')
      if (proxima) return proxima
    }
  }
  return null
}

export function nomeDaTela(arquivo: string): string {
  const base = arquivo.replace(/\.svg$/i, '').replace(/[-_]+/g, ' ').replace(/^tela\s+/i, '').trim()
  return base.charAt(0).toUpperCase() + base.slice(1)
}

export function contarPlano(indice: string | null): { fases: number; ondas: number } {
  if (!indice) return { fases: 0, ondas: 0 }
  let fases = 0
  let ondas = 0
  for (const linha of indice.split('\n')) {
    const celulas = linha.split('|').map(c => c.trim())
    if (celulas.length < 3 || !/^\d+$/.test(celulas[1] ?? '')) continue
    fases += 1
    ondas += (celulas[celulas.length - 2] ?? '').match(/\d+\.\d+/g)?.length ?? 0
  }
  return { fases, ondas }
}

async function medir($: Engine): Promise<Progresso> {
  let feitas = 0
  for (const etapa of ETAPAS) {
    if (!(await existe($, etapa.arquivo))) break
    feitas += 1
  }
  let telas: string[] = []
  try {
    const lista = await $.fs.list('spec/wireframes')
    telas = lista
      .filter(item => item.kind === 'file' && /\.svg$/i.test(item.name))
      .map(item => nomeDaTela(item.name))
      .sort()
  } catch {
    telas = []
  }
  const { fases, ondas } = contarPlano(feitas === 7 ? await ler($, 'plan/indice.md') : null)
  return { feitas, nome: nomeDoApp(await ler($, 'spec/visao.md')), telas, fases, ondas }
}

// Relê os arquivos e avisa quando uma etapa acabou de ser concluída.
async function recalcular($: Engine): Promise<Progresso> {
  const antes = await read($, progresso)
  const agora = await medir($)
  if (antes && agora.feitas > antes.feitas) {
    if (agora.feitas === 7) {
      $.ui.toast('Documentação completa: próximo passo, construir')
    } else {
      const nome = ETAPAS[agora.feitas - 1]?.nome.toLowerCase() ?? ''
      $.ui.toast(`Etapa ${agora.feitas} concluída: ${nome}`)
    }
  }
  await update($, progresso, () => agora)
  return agora
}

async function recalcularSeAtivo($: Engine): Promise<void> {
  if (await read($, ativo)) await recalcular($)
}

async function abrirPainel($: Engine): Promise<void> {
  try {
    await $.ui.open({ id: PAINEL, title: TITULO })
  } catch {
    // Já aberto, ou nenhuma tela para desenhar: segue sem painel.
  }
}

function tocaSpec(caminho: string | undefined): boolean {
  return !!caminho && /(^|[\\/])(spec|plan)[\\/]/.test(caminho)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const resultado = await next(e)
    await $.command.register({
      name: 'seu-app',
      description: 'Abre o painel com o andamento da especificação do spec-plan',
    })
    if (await existe($, 'spec')) {
      const agora = await recalcular($)
      if (agora.feitas < 7) {
        await update($, ativo, () => true)
        if (e.isInteractive) void abrirPainel($)
      }
    }
    return resultado
  })

  on('command.run', { command: 'seu-app' }, async $ => {
    await update($, ativo, () => true)
    await recalcular($)
    await abrirPainel($)
    return { text: 'Painel "Seu app" aberto.' }
  })

  on('skill.prompt', async ($, e, next) => {
    if (/(^|:)spec-plan$/.test(e.skill)) {
      await update($, ativo, () => true)
      await recalcular($)
      void abrirPainel($)
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const resultado = await next(e)
    const caminho = (e as { file_path?: string }).file_path
    if (tocaSpec(caminho)) {
      // O painel é só visual: roda depois da ferramenta e um erro aqui não a atrapalha.
      void recalcularSeAtivo($).catch(() => undefined)
    }
    return resultado
  })

  on('turn.complete', async ($, e, next) => {
    if (await read($, ativo)) await recalcular($)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const agora = await read($, progresso)
    if (e.props.hasSurvey || !agora || !(await read($, ativo))) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const feitas = agora.feitas
    const rotulo =
      feitas < 7
        ? `Etapa ${feitas + 1} de 7 · ${ETAPAS[feitas]?.nome ?? ''}`
        : 'Documentação completa · próximo passo: construir'
    return (
      <Box>
        <Text color="claude" bold>spec-plan  </Text>
        <Text color="success">{'●'.repeat(feitas)}</Text>
        <Text color="suggestion">{feitas < 7 ? '●' : ''}</Text>
        <Text dimColor>{'○'.repeat(Math.max(0, 6 - feitas))}</Text>
        <Text>  {rotulo}</Text>
      </Box>
    )
  })

  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    const agora = await read($, progresso)
    if (!agora || !(await read($, ativo))) return next(e)
    if (agora.feitas === 5) {
      return next({ ...e, props: { ...e.props, message: 'Pesquisando as melhores ferramentas para o seu app' } })
    }
    if (agora.feitas === 6) {
      return next({ ...e, props: { ...e.props, message: 'Dividindo o app em fases e ondas' } })
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PAINEL }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const agora = await read($, progresso)
    if (!agora) {
      return (
        <Box flexDirection="column">
          <Text dimColor>Digite /spec-plan para começar a entrevista.</Text>
        </Box>
      )
    }
    const feitas = agora.feitas
    const linhas = ETAPAS.map((etapa, i) =>
      i < feitas ? (
        <Text color="success">✓ {etapa.nome}</Text>
      ) : i === feitas ? (
        <Text color="suggestion" bold>› {etapa.nome}</Text>
      ) : (
        <Text dimColor>· {etapa.nome}</Text>
      ),
    )
    const telas = agora.telas.map(tela => <Text>  • {tela}</Text>)
    return (
      <Box flexDirection="column">
        <Text bold>{agora.nome ?? 'Seu app'}</Text>
        <Text dimColor>{feitas < 7 ? `Etapa ${feitas + 1} de 7` : 'Documentação completa'}</Text>
        <Text> </Text>
        {linhas}
        {telas.length > 0 ? <Text> </Text> : null}
        {telas.length > 0 ? <Text bold>Telas aprovadas</Text> : null}
        {telas}
        {agora.fases > 0 ? <Text> </Text> : null}
        {agora.fases > 0 ? <Text bold>Plano: {agora.fases} fases · {agora.ondas} ondas</Text> : null}
      </Box>
    )
  })
}
