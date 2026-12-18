import { atom, read, update } from 'claude-code'
import type { EngineInterface as Engine, Register } from 'claude-code'

import type { Fase, Onda, Progresso } from '../types'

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
  shape: 'progresso-3',
})
// Ligado quando o /spec-plan roda ou quando a pasta tem uma entrevista pela metade.
const ativo = atom({ plugin: 'spec-plan', key: 'ativo' } as const, false)
// Ligado enquanto um ajudante (mesa de design, pesquisa, plano) trabalha.
const ajudante = atom({ plugin: 'spec-plan', key: 'ajudante' } as const, false)

// Caminho a partir da raiz do projeto. O Claude roda "cd backend" para testar,
// e o diretório da sessão vai junto; a raiz não muda com cd.
async function naRaiz($: Engine, caminho: string): Promise<string> {
  try {
    const raiz = await $.session.root()
    return `${raiz.replace(/[\\/]+$/, '')}/${caminho}`
  } catch {
    return caminho
  }
}

async function existe($: Engine, caminho: string): Promise<boolean> {
  try {
    return await $.fs.exists(await naRaiz($, caminho))
  } catch {
    return false
  }
}

async function ler($: Engine, caminho: string): Promise<string | null> {
  try {
    return await $.fs.read(await naRaiz($, caminho))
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

// Telas decididas pela mesa: cada "### " dentro de "## Telas" em spec/visual.md.
export function telasDoVisual(visual: string | null): string[] {
  if (!visual) return []
  const telas: string[] = []
  let dentro = false
  for (const linha of visual.split('\n')) {
    if (/^##\s/.test(linha)) dentro = /^##\s+telas\b/i.test(linha)
    else if (dentro && /^###\s/.test(linha)) {
      const nome = limpar(linha.replace(/^###\s+/, '').replace(/^tela\s*(de|:)?\s*/i, ''))
      if (nome) telas.push(nome.charAt(0).toUpperCase() + nome.slice(1))
    }
  }
  return telas
}

function celulas(linha: string): string[] {
  const partes = linha.split('|').map(c => c.trim())
  if (linha.trim().startsWith('|')) partes.shift()
  if (linha.trim().endsWith('|')) partes.pop()
  return partes
}

function ehConcluida(status: string): boolean {
  return /conclu[ií]d/i.test(status) && !/n[ãa]o\s+conclu/i.test(status)
}

function compararOndas(a: string, b: string): number {
  const [a1 = 0, a2 = 0] = a.split('.').map(Number)
  const [b1 = 0, b2 = 0] = b.split('.').map(Number)
  return a1 - b1 || a2 - b2
}

type LinhaDaFase = { numero: number; nome: string; concluida: boolean; ondas: string[] }

// A tabela "## Fases" e o "Última onda concluída" de plan/indice.md.
export function lerIndice(indice: string | null): { fases: LinhaDaFase[]; ultima: string | null } {
  const fases: LinhaDaFase[] = []
  let ultima: string | null = null
  for (const linha of (indice ?? '').split('\n')) {
    const marca = /[úu]ltima onda conclu[ií]da\s*:?\s*\**\s*(\d+\.\d+)/i.exec(linha)
    if (marca) ultima = marca[1] ?? null
    if (!linha.includes('|')) continue
    const c = celulas(linha)
    if (c.length < 3 || !/^\d+$/.test(c[0] ?? '')) continue
    fases.push({
      numero: Number(c[0]),
      nome: limpar(c[1] ?? ''),
      concluida: c.length >= 5 && ehConcluida(c[c.length - 2] ?? ''),
      ondas: (c[c.length - 1] ?? '').match(/\d+\.\d+/g) ?? [],
    })
  }
  return { fases, ultima }
}

type FaseDoArquivo = { numero: number | null; nome: string | null; ondas: Onda[] }

// Um plan/faseN_nome.md: o título "# Fase N: nome" e, em cada "## Onda N.M: nome",
// o "Status:", a "Entrega:" e os passos de "Teste da pessoa:".
export function lerFase(texto: string | null): FaseDoArquivo {
  const fase: FaseDoArquivo = { numero: null, nome: null, ondas: [] }
  let atual: Onda | null = null
  let temStatus = false
  let noTeste = false
  for (const linha of (texto ?? '').split('\n')) {
    const titulo = /^#\s+fase\s+(\d+)\s*[:\-–—]?\s*(.*)$/i.exec(linha)
    if (titulo) {
      fase.numero = Number(titulo[1])
      fase.nome = limpar(titulo[2] ?? '') || null
      continue
    }
    const onda = /^##\s+onda\s+(\d+\.\d+)\s*[:\-–—]?\s*(.*)$/i.exec(linha)
    if (onda) {
      atual = { id: onda[1] ?? '', nome: limpar(onda[2] ?? '') || null, concluida: false, entrega: null, teste: [] }
      fase.ondas.push(atual)
      temStatus = false
      noTeste = false
      continue
    }
    if (/^##\s/.test(linha)) {
      atual = null
      continue
    }
    if (!atual) continue
    const passo = /^\s*\d+[.)]\s+(.*)$/.exec(linha)
    if (noTeste && passo) {
      const texto = limpar(passo[1] ?? '')
      if (texto) atual.teste.push(texto)
      continue
    }
    if (noTeste && linha.trim()) noTeste = false
    const campo = /^[\s*_]*([a-zà-ú ]+?)[\s*_]*:[\s*_]*(.*)$/i.exec(linha)
    if (!campo) continue
    const nomeCampo = (campo[1] ?? '').trim().toLowerCase()
    const valor = limpar(campo[2] ?? '')
    if (nomeCampo === 'status' && !temStatus) {
      atual.concluida = ehConcluida(valor)
      temStatus = true
    } else if (nomeCampo === 'entrega' && valor) {
      atual.entrega = valor
    } else if (nomeCampo === 'teste da pessoa') {
      noTeste = true
    }
  }
  return fase
}

// Junta o índice e os arquivos de fase. O índice manda na ordem e no nome das fases;
// os arquivos de fase, no nome e no status de cada onda.
export function montarFases(indice: string | null, arquivos: (string | null)[]): Fase[] {
  const { fases: linhas, ultima } = lerIndice(indice)
  const dosArquivos = arquivos.map(lerFase)
  const ondas = new Map<string, Onda>()
  for (const arquivo of dosArquivos) for (const onda of arquivo.ondas) ondas.set(onda.id, onda)

  for (const arquivo of dosArquivos) {
    if (arquivo.numero !== null && !linhas.some(l => l.numero === arquivo.numero)) {
      linhas.push({ numero: arquivo.numero, nome: arquivo.nome ?? '', concluida: false, ondas: [] })
    }
  }
  linhas.sort((a, b) => a.numero - b.numero)

  const fases: Fase[] = linhas.map(linha => {
    const ids = new Set(linha.ondas)
    for (const id of ondas.keys()) if (id.split('.')[0] === String(linha.numero)) ids.add(id)
    const nome = linha.nome || dosArquivos.find(a => a.numero === linha.numero)?.nome || ''
    return {
      numero: linha.numero,
      nome,
      concluida: linha.concluida,
      ondas: [...ids].sort(compararOndas).map(id => ({
        id,
        nome: ondas.get(id)?.nome ?? null,
        concluida: linha.concluida || !!ondas.get(id)?.concluida,
        entrega: ondas.get(id)?.entrega ?? null,
        teste: ondas.get(id)?.teste ?? [],
      })),
    }
  })

  // Tudo até a "Última onda concluída" do índice, na ordem, está concluído.
  const todas = fases.flatMap(f => f.ondas)
  const ate = ultima ? todas.findIndex(o => o.id === ultima) : -1
  for (let i = 0; i <= ate; i++) {
    const onda = todas[i]
    if (onda) onda.concluida = true
  }
  for (const fase of fases) {
    if (fase.ondas.length > 0 && fase.ondas.every(o => o.concluida)) fase.concluida = true
  }
  return fases
}

// A primeira fase não concluída e a primeira onda não concluída dela; null quando tudo está pronto.
export function emConstrucao(fases: Fase[]): { fase: Fase; onda: Onda | null } | null {
  for (const fase of fases) {
    if (!fase.concluida) return { fase, onda: fase.ondas.find(o => !o.concluida) ?? null }
  }
  return null
}

function appPronto(agora: Progresso): boolean {
  return agora.feitas === 7 && agora.fases.length > 0 && emConstrucao(agora.fases) === null
}

async function lerPlano($: Engine): Promise<Fase[]> {
  const indice = await ler($, 'plan/indice.md')
  let nomes: string[] = []
  try {
    nomes = (await $.fs.list(await naRaiz($, 'plan')))
      .filter(e => e.kind === 'file' && /^fase\d+.*\.md$/i.test(e.name))
      .map(e => e.name)
  } catch {
    // Sem pasta plan/ legível: fica só com o índice.
  }
  const arquivos: (string | null)[] = []
  for (const nome of nomes) arquivos.push(await ler($, `plan/${nome}`))
  return montarFases(indice, arquivos)
}

async function medir($: Engine): Promise<Progresso> {
  let feitas = 0
  for (const etapa of ETAPAS) {
    if (!(await existe($, etapa.arquivo))) break
    feitas += 1
  }
  const telas = feitas >= 4 ? telasDoVisual(await ler($, 'spec/visual.md')) : []
  const fases = feitas === 7 ? await lerPlano($) : []
  return { feitas, nome: nomeDoApp(await ler($, 'spec/visao.md')), telas, fases }
}

function ondasConcluidas(fases: Fase[]): Set<string> {
  return new Set(fases.flatMap(f => f.ondas.filter(o => o.concluida).map(o => o.id)))
}

// O aviso de quando a construção andou entre duas leituras, ou null.
export function avisoDaConstrucao(antes: Fase[], agora: Fase[]): string | null {
  const jaEram = ondasConcluidas(antes)
  const novas = agora.flatMap(f => f.ondas).filter(o => o.concluida && !jaEram.has(o.id))
  if (novas.length === 0) return null
  if (emConstrucao(agora) === null) return 'Todas as ondas concluídas: o app está pronto'
  const fase = agora.find(f => f.concluida && !antes.find(a => a.numero === f.numero)?.concluida)
  if (fase) return `Fase ${fase.numero} concluída: ${fase.nome}`
  const onda = novas[novas.length - 1]
  if (!onda) return null
  return `Onda ${onda.id} pronta para você testar${onda.nome ? `: ${onda.nome}` : ''}. O passo a passo está no painel`
}

// Relê os arquivos e avisa quando uma etapa, onda ou fase acabou de ser concluída.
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
  } else if (antes && antes.feitas === 7 && agora.feitas === 7) {
    const aviso = avisoDaConstrucao(antes.fases, agora.fases)
    if (aviso) {
      $.ui.toast(aviso)
      // O passo a passo do teste está no painel.
      void abrirPainel($)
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
      description: 'Abre o painel com o andamento do app: entrevista, fases e ondas',
    })
    if (await existe($, 'spec')) {
      const agora = await recalcular($)
      // Segue acompanhando durante a construção, e só sossega quando o app está pronto.
      if (!appPronto(agora)) {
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
    if (e.tool === 'Agent' && (await read($, ativo))) {
      await update($, ajudante, () => true)
      try {
        return await next(e)
      } finally {
        await update($, ajudante, () => false).catch(() => undefined)
      }
    }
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
    if (feitas < 7 || agora.fases.length === 0) {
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
    }
    // Construção: uma bolinha por fase.
    const total = agora.fases.length
    const prontas = agora.fases.filter(f => f.concluida).length
    const atual = emConstrucao(agora.fases)
    const rotulo = !atual
      ? 'App pronto · todas as ondas concluídas'
      : atual.onda
        ? `Fase ${atual.fase.numero} de ${total} · Onda ${atual.onda.id}${atual.onda.nome ? ` · ${atual.onda.nome}` : ''}`
        : `Fase ${atual.fase.numero} de ${total} · ${atual.fase.nome}`
    return (
      <Box>
        <Text color="claude" bold>spec-plan  </Text>
        <Text color="success">{'●'.repeat(prontas)}</Text>
        <Text color="suggestion">{atual ? '●' : ''}</Text>
        <Text dimColor>{'○'.repeat(Math.max(0, total - prontas - (atual ? 1 : 0)))}</Text>
        <Text>  {rotulo}</Text>
      </Box>
    )
  })

  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    const agora = await read($, progresso)
    if (!agora || !(await read($, ativo)) || !(await read($, ajudante))) return next(e)
    if (agora.feitas === 3) {
      return next({ ...e, props: { ...e.props, message: 'A mesa de design está discutindo como o seu app fica' } })
    }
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
    const construindo = feitas === 7 && agora.fases.length > 0
    const atual = emConstrucao(agora.fases)
    const todas = agora.fases.flatMap(f => f.ondas)
    const prontas = todas.filter(o => o.concluida).length

    const subtitulo =
      feitas < 7
        ? `Etapa ${feitas + 1} de 7`
        : !construindo
          ? 'Documentação completa'
          : atual
            ? `Construindo · ${prontas} de ${todas.length} ondas prontas`
            : 'App pronto · todas as ondas concluídas'

    const etapas = construindo
      ? [<Text color="success">✓ Documentação completa</Text>]
      : ETAPAS.map((etapa, i) =>
          i < feitas ? (
            <Text color="success">✓ {etapa.nome}</Text>
          ) : i === feitas ? (
            <Text color="suggestion" bold>› {etapa.nome}</Text>
          ) : (
            <Text dimColor>· {etapa.nome}</Text>
          ),
        )

    const construcao = agora.fases.flatMap(fase => {
      const titulo = `Fase ${fase.numero}${fase.nome ? ` · ${fase.nome}` : ''}`
      if (fase.concluida) return [<Text color="success">✓ {titulo}</Text>]
      if (fase !== atual?.fase) return [<Text dimColor>· {titulo}</Text>]
      return [
        <Text color="suggestion" bold>› {titulo}</Text>,
        ...fase.ondas.map(onda => {
          const texto = `${onda.id}${onda.nome ? ` ${onda.nome}` : ''}`
          return onda.concluida ? (
            <Text color="success">    ✓ {texto}</Text>
          ) : onda === atual.onda ? (
            <Text color="suggestion">    › {texto}</Text>
          ) : (
            <Text dimColor>    · {texto}</Text>
          )
        }),
      ]
    })

    // A última onda concluída é a que espera o teste da pessoa.
    const paraTestar = construindo ? todas.filter(o => o.concluida).pop() : undefined
    const teste = paraTestar
      ? [
          <Text> </Text>,
          <Text bold color="claude">Para testar: onda {paraTestar.id}{paraTestar.nome ? ` · ${paraTestar.nome}` : ''}</Text>,
          ...(paraTestar.entrega ? [<Text>O que ficou pronto: {paraTestar.entrega}</Text>] : []),
          ...paraTestar.teste.map((passo, i) => <Text>  {i + 1}. {passo}</Text>),
        ]
      : []

    const telas = agora.telas.map(tela => <Text>  • {tela}</Text>)
    return (
      <Box flexDirection="column">
        <Text bold>{agora.nome ?? 'Seu app'}</Text>
        <Text dimColor>{subtitulo}</Text>
        <Text> </Text>
        {etapas}
        {construindo ? <Text> </Text> : null}
        {construindo ? <Text bold>Construção</Text> : null}
        {construindo ? construcao : null}
        {teste}
        {telas.length > 0 ? <Text> </Text> : null}
        {telas.length > 0 ? <Text bold>Telas decididas pela mesa</Text> : null}
        {telas}
      </Box>
    )
  })
}
