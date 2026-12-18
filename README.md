<p align="center">
  <img src="docs/fluxo.gif" alt="A spec-plan conduz uma entrevista em sete etapas e entrega a especificação e o plano de construção do app" width="100%">
</p>

# spec-plan

**Da ideia ao plano de construção, só conversando.** Feito para quem não programa.

Você digita `/spec-plan` no Claude Code e responde algumas perguntas. Para você, é uma entrevista. Por baixo, a spec-plan passa por sete etapas, reúne uma mesa redonda de especialistas em design para decidir como cada tela fica, pesquisa as melhores ferramentas para o seu app e entrega tudo documentado: o que o app faz, para quem, quais telas tem, como cada uma fica, o que guarda, como vai ser construído e em que ordem.

## Instalar

No Claude Code, cole:

```
/plugin install spec-plan --marketplace osamuelsublate/spec-plan
```

Precisa do Claude Code atualizado. Pelo terminal, o equivalente é:

```bash
claude plugin install spec-plan --marketplace osamuelsublate/spec-plan
```

## Usar

1. Crie uma pasta vazia para o seu app e abra o Claude Code nela.
2. Digite `/spec-plan`.
3. Responda com suas palavras. Quando houver opções, é só clicar. Se fechar no meio, digite `/spec-plan` de novo: ela continua de onde parou.

Enquanto a entrevista anda, uma faixa acima da caixa de mensagem mostra a etapa atual, um aviso aparece a cada etapa concluída e o painel **Seu app** vai se preenchendo com o nome do app, as etapas e as telas decididas pela mesa. Depois, durante a construção, a faixa e o painel seguem o plano: a faixa mostra a fase e a onda em construção, o painel lista as fases com as ondas da fase atual, e um aviso aparece quando uma onda fica pronta para você testar e quando uma fase termina. Fechou o painel? Digite `/seu-app`. Isso aparece no terminal e no app desktop (em sessão local; sessões WSL e SSH do app não carregam plugins).

## As sete etapas

| | Etapa | O que descobre | Grava em |
|---|---|---|---|
| 1 | O que o app faz | para quem é, o que falha hoje, funções essenciais, o que fica de fora | `spec/visao.md` |
| 2 | Quem usa | tipos de pessoa, o que cada uma vê e faz, como entra | `spec/usuarios.md` |
| 3 | Telas e ações | telas, ações, avisos, o que o app não deixa acontecer | `spec/telas.md` |
| 4 | Como o app fica | entende como o app é usado e que sensação deve passar; depois uma mesa de especialistas em design discute e decide navegação, telas, textos, cores e fontes | `spec/visual.md` |
| 5 | O que o app guarda | as coisas que o app acompanha e o que anota de cada uma | `spec/dados.md` |
| 6 | Arquitetura | pesquisa na internet e escolhe as ferramentas, sempre dentro da cerca | `spec/arquitetura.md` |
| 7 | Plano de construção | divide o app em fases e ondas pequenas, cada uma testável no navegador | `plan/` |

As etapas 1 a 5 são conversa. Na etapa 4, depois de algumas perguntas, a mesa trabalha sozinha: seis papéis (produto, usabilidade, celular, visual, acessibilidade e textos) propõem, debatem e fecham cada ponto, e você aprova o resultado. As etapas 6 e 7 rodam sozinhas, e no final você só aprova o plano.

## O que fica pronto

```
seu-app/
├── CLAUDE.md            regras para o Claude durante a construção
├── spec/                como o app deve funcionar
│   ├── visao.md
│   ├── usuarios.md
│   ├── telas.md
│   ├── visual.md        a interface decidida pela mesa de design
│   ├── dados.md
│   └── arquitetura.md
└── plan/                em que ordem construir
    ├── indice.md        onde estamos
    ├── mapa.md          o produto inteiro numa página
    ├── cobertura.md     prova de que nada ficou de fora
    └── fase1_esqueleto.md, fase2_..., ...
```

## A cerca

A pesquisa da etapa 6 escolhe ferramentas, mas nunca sai destas regras:

- O app roda no seu computador, aberto no navegador. Você não instala nada: o Claude cuida disso.
- Backend em Python com FastAPI. Frontend em React com Vite, que funciona no celular e no computador.
- Banco de dados num arquivo só: SQLite ou TinyDB. Sem Docker, sem servidor de banco, sem nenhum serviço rodando à parte.
- Nenhuma conta ou chave de serviço externo. Única exceção: IA, pela API do Claude.
- Só bibliotecas gratuitas, de código aberto, maduras e bem documentadas.

## O método

O plano aplica técnicas conhecidas de divisão de trabalho, adaptadas para um agente que constrói e uma pessoa que aprova:

- **Story mapping** (Jeff Patton): atividades do usuário na horizontal, funcionalidades sob cada atividade em ordem de essencialidade, cortes horizontais viram entregas.
- **Walking skeleton** (Alistair Cockburn): a primeira entrega é a versão mais fina possível de ponta a ponta, que prova a arquitetura antes de qualquer funcionalidade.
- **Fatias verticais e INVEST**: cada onda atravessa frontend, backend e dados, entrega algo visível e é independente, valiosa, pequena e testável.
- **Padrões de divisão** (Humanizing Work): quando uma onda é grande demais, ela é dividida por passo do fluxo, por operação, por variação de regra, por variação de dado, por simples e complexo, ou isolando o esforço maior.
- **Grafo de dependências e escopo por módulo** (Kiro, spec-kit): cada onda declara do que depende e quais pastas pode tocar.

## Atualizar

Quando sair uma versão nova: no Claude Code, digite `/plugin`, abra **Installed**, escolha **spec-plan** e clique em **Update now**. Pelo terminal:

```bash
claude plugin update spec-plan@spec-plan
```
