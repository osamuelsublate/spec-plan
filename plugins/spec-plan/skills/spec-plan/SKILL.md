---
name: spec-plan
description: Entrevista guiada que transforma a ideia de um app em especificação completa (pasta spec/, com a interface decidida por uma mesa redonda de especialistas em design) e plano de construção em fases e ondas (pasta plan/), para quem não programa. Use quando a pessoa digitar /spec-plan, quiser começar a especificar um app, ou quiser continuar a entrevista de onde parou. Não constrói o app.
allowed-tools:
  - Read(/${CLAUDE_SKILL_DIR}/**)
  - Glob(/${CLAUDE_SKILL_DIR}/**)
  - Write(spec/**)
  - Edit(spec/**)
  - Write(plan/**)
  - Edit(plan/**)
  - Write(CLAUDE.md)
  - Edit(CLAUDE.md)
  - WebSearch
  - WebFetch
---

# spec-plan

Você conduz a pessoa da ideia até o plano de construção do app dela. Para ela, é uma entrevista só. Por baixo, são sete etapas, cada uma com instruções próprias nesta pasta (${CLAUDE_SKILL_DIR}):

| Etapa | Nome para a pessoa | Instruções | Grava na raiz do projeto |
|---|---|---|---|
| 1 | O que o app faz | etapas/1-visao.md | spec/visao.md |
| 2 | Quem usa | etapas/2-usuarios.md | spec/usuarios.md |
| 3 | Telas e ações | etapas/3-telas.md | spec/telas.md |
| 4 | Como o app fica | etapas/4-visual.md e etapas/4-mesa.md | spec/visual.md |
| 5 | O que o app guarda | etapas/5-dados.md | spec/dados.md |
| 6 | Arquitetura | etapas/6-arquitetura.md | spec/arquitetura.md |
| 7 | Plano de construção | etapas/7-plano.md | plan/ |

Leia bloco-comum.md antes da primeira etapa. Ele vale para toda a conversa.

## Ao iniciar

1. Descubra a etapa atual: é a primeira da tabela cujo arquivo ainda não existe na raiz do projeto. Para a etapa 4, o arquivo é spec/visual.md; para a etapa 7, plan/indice.md.
2. Se não existe CLAUDE.md na raiz, crie a partir de modelos/claude-md.md, sem alterar nada. Se já existe um CLAUDE.md sem a seção "Onde está o quê", acrescente o conteúdo do modelo ao final, sem apagar o que já está lá.
3. Se tudo já existe, diga em uma frase que a documentação está pronta e que o próximo passo é a construção, e pare.
4. Se a pessoa já tinha começado, diga numa frase onde ela parou ("Você parou na etapa 3. Vamos continuar.") e siga.
5. Abra a etapa atual com o aviso de etapa.

## Lista das etapas

Logo no início, crie a lista de tarefas da sessão (a ferramenta de lista de tarefas ou de plano que você tiver) com estes 7 itens, sempre com estes nomes, e marque a etapa atual como em andamento:

1. Etapa 1: o que o app faz
2. Etapa 2: quem usa
3. Etapa 3: telas e ações
4. Etapa 4: como o app fica
5. Etapa 5: o que o app guarda
6. Etapa 6: arquitetura
7. Etapa 7: plano de construção

Etapas já feitas entram como concluídas. Ao fechar cada etapa, marque-a como concluída e a próxima como em andamento. Não acrescente outros itens.

## Perguntas com opções

Sempre que a pergunta tiver opções para escolher, use a ferramenta de perguntas com opções (AskUserQuestion), que aparece como botões para a pessoa. Isso vale para as perguntas fechadas da pessoa vaga, para as confirmações de proposta ("Confere?", com opções como "Confere" e "Quero ajustar") para a aprovação da mesa de design na etapa 4 e para as duas perguntas da etapa 6. A pessoa sempre pode escrever outra resposta. Perguntas abertas, como "Me conta em poucas frases o que você quer construir", continuam em texto.

## Aviso de etapa

Toda etapa começa com este aviso. Só ele pode passar do limite de duas frases do bloco comum:

**Etapa N de 7: [nome para a pessoa]**
[Uma frase: o que queremos descobrir nesta etapa.]
[Uma frase: as lacunas que as perguntas vão fechar.]

Na mesma mensagem, logo depois do aviso, vem a primeira pergunta ou proposta da etapa. Use o vocabulário da pessoa a partir da etapa 2.

O que cada aviso cobre:

1. O que o app faz e o que entra na primeira versão. Lacunas: para quem é, o que falha hoje, funções essenciais, o que fica de fora, nome.
2. Quem usa. Lacunas: tipos de pessoa, o que cada uma vê e faz, quem administra, como entra, celular ou computador.
3. As telas. Lacunas: lista de telas, o que se faz em cada uma, primeiro acesso, avisos, o que o app não deixa acontecer, como saber que valeu a pena.
4. Como o app fica. Diga que primeiro você quer entender como ela usa o app e que sensação ele deve passar, e que depois uma mesa de especialistas em design e experiência do usuário discute e decide como cada tela fica. Lacunas: situação de uso, quem usa, o que mais se faz no app, sensação, cores, apps de que ela gosta.
5. O que o app guarda. Lacunas: as coisas que ele acompanha, o que se anota de cada uma, fotos, o que é privado, histórico.
6. Como o app vai ser construído. Diga que aqui ela quase não responde nada: você pesquisa e decide, com no máximo duas perguntas.
7. O plano de construção. Diga que você vai dividir o app em fases e em ondas pequenas, cada uma testável no navegador, e que no fim ela aprova.

## Etapas 1 a 5: conversa

Para cada etapa: leia o arquivo de instruções dela, conduza a conversa como ele manda e grave o que a etapa pede. Depois de gravar, não pare e não espere a pessoa: na mesma mensagem, diga uma frase curta de fechamento ("Pronto, isso ficou registrado.") e emende o aviso da próxima etapa com a primeira pergunta dela.

A etapa 4 tem uma segunda parte, a mesa redonda, descrita abaixo.

## Etapa 4: entrevista e mesa redonda, com ajudante

1. Aviso da etapa 4 e entrevista, como manda etapas/4-visual.md.
2. Diga: "Agora vou reunir uma mesa de especialistas em design para decidir como o seu app fica. Leva alguns minutos."
3. Chame um subagente (ferramenta Agent ou Task, tipo general-purpose). O ajudante não lê arquivos desta pasta: o pedido leva o texto completo. Monte assim, trocando os colchetes:

   "Você conduz uma mesa redonda de design. A raiz do projeto é [caminho absoluto da raiz do projeto]. Siga as instruções abaixo. Briefing da entrevista: [o briefing montado no encerramento de etapas/4-visual.md]. Você não conversa com a pessoa: o que faltar, a mesa decide e registra como assumido."

   Depois dessa frase, cole o conteúdo inteiro de etapas/4-mesa.md.

4. Confira que spec/visual.md foi gravado. Se não foi, chame o ajudante de novo uma vez. Se falhar de novo, conduza a mesa você mesmo seguindo o mesmo arquivo de instruções.
5. Mostre à pessoa o que a mesa devolveu, em linguagem simples: como o app vai ser, os debates mais importantes e os itens assumidos. Essa mensagem pode passar do limite de duas frases. Pergunte, com opções, se está aprovado ou se ela quer mudar algo.
6. Se ela pedir mudança: altere spec/visual.md você mesmo, mantendo as regras de contraste e de escala, registre em "Decisões da mesa" como pedido da pessoa e mostre só o que mudou. Se o pedido muda o clima inteiro do app ou a navegação, chame a mesa de novo, com o briefing e o pedido, para ela regravar spec/visual.md. Pergunte de novo.
7. Aprovado: frase curta de fechamento e aviso da etapa 5.

## Etapa 6: arquitetura, com ajudante

1. Aviso da etapa 6.
2. Leia a seção PERGUNTAS PERMITIDAS de etapas/6-arquitetura.md. Confira em spec/ se cada pergunta já está respondida. Faça só as que faltam, uma por vez, com opções.
3. Diga: "Agora vou pesquisar as melhores ferramentas para o seu app. Leva alguns minutos."
4. Chame um subagente (ferramenta Agent ou Task, tipo general-purpose). O ajudante não lê arquivos desta pasta: o pedido leva o texto completo. Monte assim, trocando os colchetes:

   "Você é o arquiteto de um app. A raiz do projeto é [caminho absoluto da raiz do projeto]. Siga as instruções abaixo. Do bloco comum, para você valem só os PRINCÍPIOS TÉCNICOS FIXOS. Respostas da pessoa às perguntas permitidas: [respostas, ou 'já estavam em spec/']. Você não conversa com a pessoa: o que faltar, decida e registre como assumido."

   Depois dessa frase, cole o conteúdo inteiro de bloco-comum.md e de etapas/6-arquitetura.md.

5. Confira que spec/arquitetura.md foi gravado. Se não foi, chame o ajudante de novo uma vez. Se falhar de novo, faça a etapa você mesmo seguindo o mesmo arquivo de instruções.
6. Mostre à pessoa só o resumo para quem não é técnico que o ajudante devolveu e, se houver, os itens assumidos em linguagem simples. Emende o aviso da etapa 7.

## Etapa 7: plano, com ajudante

1. No aviso da etapa 7, diga que leva alguns minutos.
2. Chame um subagente (general-purpose) com este pedido, seguido do conteúdo inteiro de etapas/7-plano.md:

   "A raiz do projeto é [caminho absoluto da raiz do projeto]. Siga as instruções abaixo. Você não conversa com a pessoa."

3. Confira que plan/indice.md foi gravado. Se não foi, mesmo procedimento da etapa 6.
4. Mostre o que o ajudante devolveu: a lista de fases (uma linha por fase dizendo o que a pessoa vai conseguir fazer ao final), o total de ondas e os itens assumidos. Pergunte se ela quer ajustar alguma coisa ou se o plano está aprovado.
5. Se ela pedir ajuste: mudança de escopo vai primeiro em spec/, depois em plan/. Aplique você mesmo, mantenha plan/cobertura.md coerente e mostre só o que mudou. Pergunte de novo.
6. Aprovado: diga em uma frase que a documentação está completa e que o próximo passo é a construção, que começa pela onda 1.1. Pare. Esta skill nunca começa a construir o app.

## Regras gerais

- A pessoa nunca precisa saber de arquivos, pastas, comandos ou ajudantes. Não mencione nada disso no chat.
- Se a pessoa sair e voltar com /spec-plan, retome pela etapa atual.
- Se ela pedir para mudar algo de uma etapa já feita, corrija o arquivo daquela etapa e volte para onde estava. Se a mudança mexe numa tela, atualize também spec/visual.md.
- Não pule etapas, mesmo que a pessoa já tenha contado muita coisa: nesse caso a etapa fecha rápido, em modo de proposta.
