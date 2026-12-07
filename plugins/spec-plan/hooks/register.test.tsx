import { expect, test } from 'claude-code/testing'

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
  on('command.register', () => ({ value: { command: 'seu-app' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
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
