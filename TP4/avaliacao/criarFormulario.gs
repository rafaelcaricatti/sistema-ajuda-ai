const LINK_PAGINA = "https://htmlpreview.github.io/?https://github.com/rafaelcaricatti/sistema-ajuda-ai/blob/main/TP4/index.html";

const TAREFAS = [
  "Cadastre um produto chamado Fone de ouvido, com descrição \"Bluetooth, cor preta\", preço R$ 129,90, estoque 15 e data de cadastro 05/11/2025.",
  "Clique em \"Incluir exemplos\" para acrescentar mais três produtos ao arquivo.",
  "Na visualização do vetor de bytes, descubra em quais bytes está o registro do Fone de ouvido e qual é o valor da sua lápide.",
  "Passe o mouse sobre os bytes do campo preço do Fone de ouvido e verifique quantos bytes esse campo ocupa.",
  "Consulte o produto de ID 3 e verifique sua data de cadastro.",
  "Consulte os produtos cujo nome contém \"ca\".",
  "Altere o estoque do Fone de ouvido para 20. Observe se o registro permaneceu no mesmo lugar do arquivo.",
  "Altere a descrição da Caneta para \"Esferográfica azul, ponta fina 0.7 mm, corpo transparente\". Observe o que aconteceu com o registro antigo e onde foi parar o novo.",
  "Exclua o produto Caderno e observe o que mudou no vetor de bytes.",
  "Clique em \"Compactar (exclusão física)\" e compare o tamanho do arquivo antes e depois.",
  "Recarregue a página (F5) e verifique se os produtos continuam lá.",
];

const AFIRMACOES = [
  "A1. A visualização me ajudou a entender como os registros de um produto são armazenados em bytes dentro de um arquivo.",
  "A2. As cores dos bytes deixam claro onde começa e termina cada registro e cada campo.",
  "A3. Ficou claro para mim a diferença entre exclusão lógica (lápide) e exclusão física (compactação).",
  "A4. Ficou claro para mim por que uma alteração às vezes acontece no mesmo lugar e às vezes move o registro para o fim do arquivo.",
  "A5. Eu recomendaria esta visualização para colegas que estão estudando AEDs III.",
  "A6. As funções principais (incluir, consultar, alterar e excluir) são fáceis de encontrar e usar.",
  "A7. As mensagens exibidas pelo sistema (de sucesso ou erro) são claras e úteis.",
  "A8. A aplicação é intuitiva, mesmo para quem a usa pela primeira vez.",
  "A9. Consegui realizar todas as tarefas do roteiro sem precisar pedir ajuda.",
  "A10. De modo geral, estou satisfeito(a) com a experiência de uso da aplicação.",
];

function criarFormulario() {
  const form = FormApp.create("TP4 AEDs III – Avaliação da visualização do CRUD em bytes");
  form.setDescription(
    "Avaliação de utilidade e usabilidade de uma página que mostra, byte a byte, como um CRUD de produtos é armazenado em arquivo. " +
    "Leva cerca de 10 minutos. Não é preciso se identificar."
  );
  form.setProgressBar(true);
  form.setCollectEmail(false);

  form.addMultipleChoiceItem()
    .setTitle("Você está cursando ou já cursou Algoritmos e Estruturas de Dados III?")
    .setChoiceValues(["Sim, estou cursando", "Sim, já cursei", "Não"])
    .setRequired(true);

  form.addPageBreakItem()
    .setTitle("Roteiro de tarefas")
    .setHelpText(
      "Abra a página em outra aba: " + LINK_PAGINA + "\n\n" +
      "Faça as tarefas abaixo, na ordem, sem pedir ajuda. Depois volte aqui e continue.\n\n" +
      TAREFAS.map((t, i) => (i + 1) + ". " + t).join("\n")
    );

  form.addCheckboxItem()
    .setTitle("Quais tarefas você conseguiu concluir?")
    .setChoiceValues(TAREFAS.map((t, i) => "Tarefa " + (i + 1)))
    .setRequired(false);

  form.addPageBreakItem()
    .setTitle("Sua opinião")
    .setHelpText("Indique o quanto você concorda com cada afirmação: 1 = Discordo totalmente, 5 = Concordo totalmente.");

  for (const afirmacao of AFIRMACOES) {
    form.addScaleItem()
      .setTitle(afirmacao)
      .setBounds(1, 5)
      .setLabels("Discordo totalmente", "Concordo totalmente")
      .setRequired(true);
  }

  form.addParagraphTextItem().setTitle("O que mais ajudou você a entender o armazenamento em arquivo?");
  form.addParagraphTextItem().setTitle("O que foi confuso ou difícil de usar?");
  form.addParagraphTextItem().setTitle("Que melhoria você sugeriria?");

  Logger.log("Link para os alunos: " + form.getPublishedUrl());
  Logger.log("Link para editar: " + form.getEditUrl());
}
