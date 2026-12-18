import { expect, test } from 'claude-code/testing'

import { montarFases } from './register'

const VISAO = '# Visão\n\n**Nome provisório:** Estoque Fácil\n\nApp de estoque.\n'
const VISUAL =
  '# Visual\n\n## Navegação\n\nBarra embaixo.\n\n## Telas\n\n### Tela: Produtos\n\nLista.\n\n' +
  '### Entrada de estoque\n\nFormulário.\n\n## Componentes\n\n### Botões\n\nPrincipal.\n'

// Uma pasta de projeto de mentira: caminho relativo -> conteúdo.
// O engine resolve os caminhos para absolutos, então compara pelo final.
function chave(arquivos: Record<string, string>, caminho: string): string | undefined {
  return Object.keys(arquivos).find(k => caminho === k || caminho.endsWith('/' + k))
}

function pasta(on: any, arquivos: Record<string, string>) {
  on('fs.exists', (_: unknown, e: { path: string }) => ({
    value: e.path === 'spec' || e.path.endsWith('/spec') || chave(arquivos, e.path) !== undefined,
  }))
  on('fs.read', (_: unknown, e: { path: string }) => {
    const k = chave(arquivos, e.path)
    if (k === undefined) throw new Error('ENOENT')
    return { value: arquivos[k] }
  })
  on('fs.list', (_: unknown, e: { path: string }) => {
    const pastaPedida = e.path.replace(/\/+$/, '').split('/').pop()
    return {
      value: Object.keys(arquivos)
        .filter(k => k.split('/').slice(0, -1).join('/') === pastaPedida)
        .map(k => ({ name: k.split('/').pop(), kind: 'file', size: 1, mtimeMs: 0 })),
    }
  })
  on('command.register', () => ({ value: { command: 'seu-app' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
}

// Os arquivos como o plano os grava (etapas/7-plano.md).
const INDICE =
  '# Plano de construção: Estoque Fácil\n\n## Onde estamos\nFase ativa: 1\nOnda ativa: 1.2\n' +
  'Última onda concluída: 1.1\nAtualizado em: hoje\n\n## Fases\n' +
  '| Fase | Nome | O que a pessoa consegue fazer ao final | Status | Ondas |\n' +
  '|---|---|---|---|---|\n' +
  '| 1 | Esqueleto | Entrar e cadastrar produto | em andamento | 1.1, 1.2 |\n' +
  '| 2 | Movimento | Dar entrada e saída | pendente | 2.1, 2.2 |\n'
const FASE1 =
  '# Fase 1: Esqueleto\n\nObjetivo: x\n\n## Onda 1.1: Login\nStatus: concluída\nObjetivo: x\n' +
  'Entrega: Você entra no app com a sua conta.\nTeste da pessoa:\n1. Abra o app\n2. Entre com a conta de teste\n' +
  '3. Deve aparecer a Biblioteca vazia\n4. Tente uma senha errada, deve aparecer "Senha incorreta"\n\n' +
  '## Onda 1.2: Mandar formato\nStatus: pendente\nObjetivo: y\n'
const FASE2 =
  '# Fase 2: Movimento\n\n## Onda 2.1: Entrada de estoque\nStatus: pendente\n\n## Onda 2.2: Saída\nStatus: pendente\n'
const DOCUMENTADO = {
  'spec/visao.md': VISAO,
  'spec/usuarios.md': 'x',
  'spec/telas.md': 'x',
  'spec/visual.md': VISUAL,
  'spec/dados.md': 'x',
  'spec/arquitetura.md': 'x',
  'plan/indice.md': INDICE,
  'plan/fase1_esqueleto.md': FASE1,
  'plan/fase2_movimento.md': FASE2,
  'plan/mapa.md': 'x',
}

const FAIXA = { plugin: 'spec-plan', component: 'AbovePrompt', props: { hasSurvey: false } } as const
const PAINEL = {
  plugin: 'spec-plan',
  component: 'Pane',
  requestId: 'spec-plan',
  props: { title: 'Seu app', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

test('a faixa mostra a etapa atual de uma entrevista pela metade', async ($, on) => {
  pasta(on, { 'spec/visao.md': VISAO, 'spec/usuarios.md': 'x', 'spec/telas.md': 'x' })
  await $.session.start({ cwd: '/app', surface: 'terminal', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...FAIXA, surface } as any)
    const rotulo = await ui.find({ type: 'Text', text: /Etapa 4 de 7/ })
    expect(rotulo?.text).toBe('  Etapa 4 de 7 · Como o app fica')
    await ui.unmount()
  }
})

test('o painel mostra o nome do app e as telas decididas pela mesa', async ($, on) => {
  pasta(
    on,
    { 'spec/visao.md': VISAO, 'spec/usuarios.md': 'x', 'spec/telas.md': 'x', 'spec/visual.md': VISUAL },
  )
  await $.session.start({ cwd: '/app', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PAINEL, surface: 'desktop' } as any)
  expect((await ui.find({ type: 'Text', text: /Estoque/ }))?.text).toBe('Estoque Fácil')
  expect((await ui.find({ type: 'Text', text: /Produtos/ }))?.text).toBe('  • Produtos')
  expect((await ui.find({ type: 'Text', text: /Entrada/ }))?.text).toBe('  • Entrada de estoque')
  expect(await ui.find({ type: 'Text', text: /Botões/ })).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: /Etapa 5 de 7/ }))?.text).toBe('Etapa 5 de 7')
  await ui.unmount()
})

test('sem /spec-plan e sem spec/, a faixa fica quieta', async ($, on) => {
  on('fs.exists', () => ({ value: false }))
  on('command.register', () => ({ value: { command: 'seu-app' } }))
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  await $.session.start({ cwd: '/outro', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({ ...FAIXA, surface: 'terminal' } as any)
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('avisa quando uma etapa termina', async ($, on) => {
  const arquivos: Record<string, string> = { 'spec/visao.md': VISAO }
  pasta(on, arquivos)
  const avisos: string[] = []
  on('ui.toast', (_: unknown, e: { text: string }) => {
    avisos.push(e.text)
    return { value: undefined }
  })
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', () => ({ text: 'ok' }))
  await $.session.start({ cwd: '/app', surface: 'terminal', isInteractive: true })

  arquivos['spec/usuarios.md'] = 'x'
  await $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' } as any)

  expect(avisos).toContain('Etapa 2 concluída: quem usa')
})

test('o texto da espera muda só enquanto a mesa de design trabalha', async ($, on) => {
  pasta(on, { 'spec/visao.md': VISAO, 'spec/usuarios.md': 'x', 'spec/telas.md': 'x' })
  const ESPERA = { plugin: 'spec-plan', component: 'Spinner', surface: 'terminal', props: { message: 'Pensando' } }
  let durante: string | undefined
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>{e.props.message}</Text>
  })
  on('tool.call', async () => {
    const ui = await $.ui.mount(ESPERA as any)
    durante = (await ui.find({ type: 'Text' }))?.text
    await ui.unmount()
    return { result: {} }
  })
  await $.session.start({ cwd: '/app', surface: 'terminal', isInteractive: true })

  const antes = await $.ui.mount(ESPERA as any)
  expect((await antes.find({ type: 'Text' }))?.text).toBe('Pensando')
  await antes.unmount()

  await $.tool.call({ tool: 'Agent', input: { description: 'mesa', prompt: 'x' } } as any)
  expect(durante).toBe('A mesa de design está discutindo como o seu app fica')

  const depois = await $.ui.mount(ESPERA as any)
  expect((await depois.find({ type: 'Text' }))?.text).toBe('Pensando')
  await depois.unmount()
})

test('lê fases e ondas do índice e dos arquivos de fase', async () => {
  const fases = montarFases(INDICE, [FASE1, FASE2])
  expect(fases.map(f => `${f.numero} ${f.nome} ${f.concluida}`)).toEqual(['1 Esqueleto false', '2 Movimento false'])
  expect(fases[0]?.ondas).toEqual([
    {
      id: '1.1',
      nome: 'Login',
      concluida: true,
      entrega: 'Você entra no app com a sua conta.',
      teste: [
        'Abra o app',
        'Entre com a conta de teste',
        'Deve aparecer a Biblioteca vazia',
        'Tente uma senha errada, deve aparecer "Senha incorreta"',
      ],
    },
    { id: '1.2', nome: 'Mandar formato', concluida: false, entrega: null, teste: [] },
  ])
  // Só o índice, sem arquivos de fase: a "Última onda concluída" basta.
  const soIndice = montarFases(INDICE, [])
  expect(soIndice[0]?.ondas.map(o => o.concluida)).toEqual([true, false])
  // A fase com todas as ondas concluídas conta como concluída.
  const fechada = montarFases(INDICE, [FASE1.replace('Status: pendente', 'Status: concluída'), FASE2])
  expect(fechada[0]?.concluida).toBe(true)
})

test('com a documentação pronta, uma sessão nova mostra a fase e a onda em construção', async ($, on) => {
  pasta(on, { ...DOCUMENTADO })
  await $.session.start({ cwd: '/app', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...FAIXA, surface } as any)
    const rotulo = await ui.find({ type: 'Text', text: /Fase/ })
    expect(rotulo?.text).toBe('  Fase 1 de 2 · Onda 1.2 · Mandar formato')
    await ui.unmount()
  }
})

test('o painel lista as fases e as ondas da fase em andamento', async ($, on) => {
  pasta(on, { ...DOCUMENTADO })
  await $.session.start({ cwd: '/app', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PAINEL, surface: 'desktop' } as any)
  expect((await ui.find({ type: 'Text', text: /Construindo/ }))?.text).toBe('Construindo · 1 de 4 ondas prontas')
  expect((await ui.find({ type: 'Text', text: /Fase 1/ }))?.text).toBe('› Fase 1 · Esqueleto')
  expect((await ui.find({ type: 'Text', text: /1\.1/ }))?.text).toBe('    ✓ 1.1 Login')
  expect((await ui.find({ type: 'Text', text: /1\.2/ }))?.text).toBe('    › 1.2 Mandar formato')
  expect((await ui.find({ type: 'Text', text: /Fase 2/ }))?.text).toBe('· Fase 2 · Movimento')
  // As ondas das fases seguintes ficam recolhidas.
  expect(await ui.find({ type: 'Text', text: /2\.1/ })).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: /Documentação/ }))?.text).toBe('✓ Documentação completa')
  await ui.unmount()
})

test('avisa quando uma onda e quando uma fase ficam prontas', async ($, on) => {
  const arquivos: Record<string, string> = { ...DOCUMENTADO }
  pasta(on, arquivos)
  const avisos: string[] = []
  on('ui.toast', (_: unknown, e: { text: string }) => {
    avisos.push(e.text)
    return { value: undefined }
  })
  on('turn.complete', () => ({ text: 'ok' }))
  const fim = { answer: 'ok', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as any
  await $.session.start({ cwd: '/app', surface: 'terminal', isInteractive: true })

  arquivos['plan/fase1_esqueleto.md'] = FASE1.replace('Status: pendente', 'Status: concluída')
  await $.turn.complete(fim)
  expect(avisos).toEqual(['Fase 1 concluída: Esqueleto'])

  arquivos['plan/fase2_movimento.md'] = FASE2.replace('Status: pendente', 'Status: concluída')
  await $.turn.complete(fim)
  expect(avisos[1]).toBe('Onda 2.1 pronta para você testar: Entrada de estoque. O passo a passo está no painel')

  arquivos['plan/fase2_movimento.md'] = FASE2.replaceAll('Status: pendente', 'Status: concluída')
  await $.turn.complete(fim)
  expect(avisos[2]).toBe('Todas as ondas concluídas: o app está pronto')
})

test('o painel mostra o que ficou pronto e o passo a passo do teste da última onda', async ($, on) => {
  pasta(on, { ...DOCUMENTADO })
  await $.session.start({ cwd: '/app', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PAINEL, surface } as any)
    expect((await ui.find({ type: 'Text', text: /Para testar/ }))?.text).toBe('Para testar: onda 1.1 · Login')
    expect((await ui.find({ type: 'Text', text: /ficou pronto/ }))?.text).toBe(
      'O que ficou pronto: Você entra no app com a sua conta.',
    )
    expect((await ui.find({ type: 'Text', text: /senha errada/ }))?.text).toBe(
      '  4. Tente uma senha errada, deve aparecer "Senha incorreta"',
    )
    await ui.unmount()
  }
})

test('depois de um cd para o backend, a faixa continua na construção', async ($, on) => {
  // Só responde pelos caminhos dentro de /app; em /app/backend não há spec/.
  const arquivos: Record<string, string> = { ...DOCUMENTADO }
  const dentro = (caminho: string) => {
    const relativo = caminho.startsWith('/app/') ? caminho.slice('/app/'.length) : null
    return relativo !== null && relativo in arquivos ? relativo : undefined
  }
  on('session.root', () => ({ value: '/app' }))
  on('session.cwd', () => ({ value: '/app/backend' }))
  on('fs.exists', (_: unknown, e: { path: string }) => ({ value: e.path === '/app/spec' || dentro(e.path) !== undefined }))
  on('fs.read', (_: unknown, e: { path: string }) => {
    const k = dentro(e.path)
    const texto = k === undefined ? undefined : arquivos[k]
    if (texto === undefined) throw new Error('ENOENT')
    return { value: texto }
  })
  on('fs.list', (_: unknown, e: { path: string }) => ({
    value:
      e.path === '/app/plan'
        ? Object.keys(arquivos)
            .filter(k => k.startsWith('plan/'))
            .map(k => ({ name: k.slice(5), kind: 'file' as const, isLink: false, size: 1, mtimeMs: 0 }))
        : [],
  }))
  on('command.register', () => ({ value: { command: 'seu-app' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: 'ok' }))
  await $.session.start({ cwd: '/app', surface: 'desktop', isInteractive: true })
  await $.turn.complete({ answer: 'ok', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' } as any)

  const ui = await $.ui.mount({ ...FAIXA, surface: 'desktop' } as any)
  expect((await ui.find({ type: 'Text', text: /Fase/ }))?.text).toBe('  Fase 1 de 2 · Onda 1.2 · Mandar formato')
  await ui.unmount()
})
