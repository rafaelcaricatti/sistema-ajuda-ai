# Avaliação com usuários – TP4

Material usado na avaliação de **utilidade** e **usabilidade** da visualização do CRUD de produtos em bytes. O público-alvo são alunos da Ciência da Computação que estejam cursando ou já tenham cursado AEDs III (mínimo de 10 participantes).

## Como aplicar

1. Abra a página (`index.html`) em uma aba anônima ou clique em **Apagar arquivo** antes de cada participante, para que todos comecem com o arquivo vazio.
2. Entregue apenas o roteiro de tarefas abaixo. Não explique a interface: a ideia é medir se ela é compreensível sem treinamento.
3. Observe sem interferir e anote dúvidas, erros e o tempo aproximado de cada tarefa.
4. Ao terminar, peça ao participante que responda o questionário (ex.: Google Forms) com a escala Likert de 1 a 5.
5. Registre as respostas em `respostas.csv` (uma linha por participante) e rode `node avaliacao/calcularMedias.js` para gerar a tabela de médias do relatório.

## Roteiro de tarefas

1. Cadastre um produto chamado **Fone de ouvido**, com descrição **Bluetooth, cor preta**, preço **R$ 129,90**, estoque **15** e data de cadastro **05/11/2025**.
2. Clique em **Incluir exemplos** para acrescentar mais três produtos ao arquivo.
3. Na visualização do vetor de bytes, descubra **em quais bytes** está o registro do Fone de ouvido e **qual é o valor da sua lápide**.
4. Passe o mouse sobre os bytes do campo **preço** do Fone de ouvido e verifique quantos bytes esse campo ocupa.
5. Consulte o produto de **ID 3** e verifique sua data de cadastro.
6. Consulte os produtos cujo nome contém **"ca"**.
7. Altere o estoque do Fone de ouvido para **20**. Observe se o registro permaneceu no mesmo lugar do arquivo.
8. Altere a descrição da **Caneta** para **Esferográfica azul, ponta fina 0.7 mm, corpo transparente**. Observe o que aconteceu com o registro antigo e onde foi parar o novo.
9. Exclua o produto **Caderno** e observe o que mudou no vetor de bytes.
10. Clique em **Compactar (exclusão física)** e compare o tamanho do arquivo antes e depois.
11. Recarregue a página (F5) e verifique se os produtos continuam lá.

## Questionário (escala Likert)

Alternativas para cada afirmação: **1** Discordo totalmente · **2** Discordo · **3** Neutro · **4** Concordo · **5** Concordo totalmente.

### Utilidade

| Item | Afirmação |
|---|---|
| A1 | A visualização me ajudou a entender como os registros de um produto são armazenados em bytes dentro de um arquivo. |
| A2 | As cores dos bytes deixam claro onde começa e termina cada registro e cada campo. |
| A3 | Ficou claro para mim a diferença entre exclusão lógica (lápide) e exclusão física (compactação). |
| A4 | Ficou claro para mim por que uma alteração às vezes acontece no mesmo lugar e às vezes move o registro para o fim do arquivo. |
| A5 | Eu recomendaria esta visualização para colegas que estão estudando AEDs III. |

### Usabilidade

| Item | Afirmação |
|---|---|
| A6 | As funções principais (incluir, consultar, alterar e excluir) são fáceis de encontrar e usar. |
| A7 | As mensagens exibidas pelo sistema (de sucesso ou erro) são claras e úteis. |
| A8 | A aplicação é intuitiva, mesmo para quem a usa pela primeira vez. |
| A9 | Consegui realizar todas as tarefas do roteiro sem precisar pedir ajuda. |
| A10 | De modo geral, estou satisfeito(a) com a experiência de uso da aplicação. |

### Perguntas abertas (opcionais)

- O que mais ajudou você a entender o armazenamento em arquivo?
- O que foi confuso ou difícil de usar?
- Que melhoria você sugeriria?
