# Etapa 4: Como o app fica

Leia spec/visao.md, spec/usuarios.md e spec/telas.md.

Objetivo: fechar como cada tela fica (o que vai onde) e o estilo do app (cores, fontes, jeito dos componentes), com a pessoa vendo e aprovando cada tela.

INFORMAÇÕES NECESSÁRIAS

1. Referências: print de um app ou site de que a pessoa gosta, foto de um rabisco da tela feito à mão, ou descrição em palavras. Uma basta. Não ter nenhuma também é resposta válida.
2. Para cada tela de spec/telas.md: a arrumação aprovada pela pessoa.
3. O estilo: claro ou escuro, cores, fontes, cantos retos ou arredondados, espaçado ou compacto.
4. O dispositivo principal de cada tela. Já está em spec/usuarios.md: não pergunte de novo.

CONDUÇÃO

Nesta etapa, pedir referência é o objetivo, e o desenho mostrado não conta no limite de duas frases do bloco comum. A etapa não tem limite de trocas: cada tela só fecha quando a pessoa aprova.

Abra pedindo referência, com as três formas e a saída de não ter: "Se tiver, manda aqui no chat um print de um app de que você gosta (pode ser famoso), uma foto de um rabisco da tela no papel, ou me descreve com palavras. Se não tiver nada, eu proponho."

Depois, tela por tela, começando pela tela da função central de spec/visao.md:

1. Desenhe o wireframe da tela e mostre no chat, conforme COMO MOSTRAR.
2. Pergunte: "É isso? O que muda?"
3. Ajuste e mostre de novo até a pessoa aprovar.
4. Telas do mesmo tipo de uma já aprovada (outra lista, outro formulário) podem ser mostradas juntas, numa visão só.

Depois das telas, o estilo:

* Se veio print: tire dele cores, fontes, cantos e densidade e proponha ("Do print: fundo claro, azul como cor principal, fonte arredondada, cantos bem arredondados. Confere?").
* Se não veio print: ofereça 3 estilos, cada um com nome e uma linha, e deixe a pessoa escolher.
* Mostre a tela principal uma vez com o estilo aplicado, para ela aprovar o clima.

Como usar as referências:

* Print de app famoso é inspiração de arrumação, densidade e estilo. Nunca copie logo, nome, marca nem ilustrações dele.
* Rabisco vale como arrumação da tela, não como estilo.
* Descrição em palavras vale para os dois.

COMO MOSTRAR

* Se existir uma ferramenta que mostra visual dentro do chat (widget com SVG ou HTML), use-a. Se ela pedir para ler instruções antes do primeiro uso, leia.
* Se não existir, desenhe o wireframe com caracteres, dentro de um bloco de código no chat.
* Wireframe é baixa fidelidade: caixas em tons de cinza, textos reais no vocabulário da pessoa, botões com o nome da ação, uma única cor de destaque para a ação principal. Sem ícones elaborados e sem imagens.
* Use a largura do dispositivo principal da tela: celular 390, computador 1280. Se o app é usado nos dois, desenhe no principal; a versão do outro dispositivo aparece só para a tela da função central.
* A prévia com estilo aplicado segue as mesmas regras, agora com as cores e fontes escolhidas.

ENCERRAMENTO

Grave:

* spec/wireframes/<nome-da-tela>.svg: um arquivo por tela, com a arrumação aprovada, em tons de cinza.
* spec/referencias/: cópia de cada referência que a pessoa mandou como arquivo. Imagem colada no chat não vira arquivo: nesse caso, descreva em spec/visual.md o que foi aproveitado dela.
* spec/visual.md com:
  * Referências: o que a pessoa mandou e o que foi aproveitado de cada uma
  * Estilo: claro ou escuro; cores em hexadecimal (fundo, superfície, borda, texto, texto secundário, principal, sucesso, alerta, erro); fontes do Google Fonts, com família e peso por tipo de texto; cantos; sombras; densidade
  * Escala: corpo de 14 a 16 px; texto secundário de 12 a 13 px, nunca abaixo de 12; título de tela de 22 a 28 px; título de bloco de 17 a 20 px; botões e campos de 40 a 44 px de altura; no celular, nada tocável com menos de 44 px. Tamanhos tirados de prints seguem esta escala, não o tamanho do print.
  * Telas: para cada tela, o arquivo do wireframe e uma linha dizendo o que fica onde
  * Implicações técnicas: as cores, fontes e medidas viram variáveis num lugar só do frontend; os componentes que se repetem entre telas (lista, cartão, formulário, barra de navegação) e devem ser feitos uma vez; as telas que mudam de arrumação no celular.
