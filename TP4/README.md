# TP4 – Visualização do CRUD de Produtos em Bytes

Trabalho Prático 4 da disciplina **Algoritmos e Estruturas de Dados III** (PUC Minas) – projeto extensionista.

## Participantes

- **Rafael Caricatti**
- **Renan Vieira**
- **Savio Faria**
- **Letícia Gonçalves Farias**

## Descrição do sistema

O sistema é uma página web, feita apenas com **HTML, CSS e JavaScript**, que permite incluir, consultar, alterar e excluir **produtos** e, ao mesmo tempo, **ver o arquivo que guarda esses produtos byte a byte**. O objetivo é ajudar os futuros alunos de AEDs III a entender como registros de tamanho variável, lápides e exclusões lógicas/físicas funcionam dentro de um arquivo.

Seguindo o enunciado, **não há vetor de objetos como armazenamento**. O único dado guardado é um vetor de bytes (`Int8Array`) que representa o conteúdo real de um arquivo. Todas as operações (inclusão, consulta, alteração e exclusão) leem e escrevem diretamente nesse vetor, usando a biblioteca de conversões `ByteStream` disponibilizada pelo professor. Depois de cada operação, o vetor é salvo no navegador pela API **LocalStorage** (como um array de inteiros entre -128 e 127), então os dados continuam disponíveis quando a página é recarregada.

Para executar, basta abrir o arquivo `index.html` em qualquer navegador moderno. Não há dependências nem servidor.

### Formato do arquivo

O vetor segue o mesmo modelo da classe `Arquivo` usada em Java na disciplina:

```
[cabeçalho: int ultimoId (4 bytes)]
[registro: byte lápide | short tamanho | dados] [registro ...] ...

dados = int id | string nome | string descricao | float preco | int estoque | date dataCadastro
```

| Campo | Tipo | Bytes |
|---|---|---|
| Lápide | byte | 1 (`' '` = 32 ativo, `'*'` = 42 excluído) |
| Tamanho | short | 2 (quantidade de bytes dos dados) |
| ID | int | 4 |
| Nome | string | 2 de tamanho + bytes UTF-8 |
| Descrição | string | 2 de tamanho + bytes UTF-8 |
| Preço | float | 4 |
| Estoque | int | 4 |
| Data de cadastro | date | 4 (dias desde 01/01/1970) |

Todos os números são big-endian, como no `DataOutputStream` do Java.

## Telas

**Inclusão** – o registro novo é anexado ao fim do vetor; os bytes que mudaram (inclusive o último ID no cabeçalho) ficam contornados em laranja.

![Inclusão](docs/img/01-inclusao.png)

**Consulta** – a busca por ID ou por nome destaca o registro encontrado. Ao passar o mouse sobre um byte, o inspetor mostra a posição, o valor em hexadecimal/decimal/binário/caractere, o campo, o tipo e o valor decodificado do campo.

![Consulta](docs/img/02-consulta.png)

**Alteração** – quando os novos dados não cabem no espaço antigo, o registro antigo recebe a lápide `*` (vermelha, com os bytes hachurados) e o novo vai para o fim do arquivo.

![Alteração](docs/img/03-alteracao.png)

**Exclusão lógica** – só a lápide muda; os bytes do registro continuam no arquivo.

![Exclusão](docs/img/04-exclusao.png)

**Exclusão física (compactação) e visão contínua** – depois de compactar, os registros excluídos somem do vetor. A visão contínua mostra o arquivo como num editor hexadecimal, 16 bytes por linha, aqui exibidos como caracteres.

![Visão contínua](docs/img/05-continuo.png)

A página também funciona em telas de celular:

![Celular](docs/img/06-mobile.png)

## Funcionalidades

- **Incluir** produto (nome, descrição, preço, estoque, data de cadastro), com validação dos campos.
- **Consultar** por ID (número) ou por parte do nome (texto) em um único campo de busca.
- **Alterar** um produto pelo botão *Alterar* da tabela ou clicando no título do registro na visualização.
- **Excluir** (exclusão lógica por lápide).
- **Compactar** o arquivo (exclusão física dos registros com lápide `*`).
- **Incluir exemplos** (três produtos prontos) e **Apagar arquivo**.
- **Persistência** no LocalStorage a cada operação.

### Visualização dos bytes

- Cada campo tem uma cor própria (legenda na página). A lápide é **verde** quando o registro está ativo e **vermelha** quando foi excluído.
- Nos campos de texto, os 2 bytes do prefixo de tamanho aparecem **sublinhados**.
- Registros excluídos ficam esmaecidos e hachurados; o título do registro aparece riscado.
- Bytes que sobraram dentro de um registro após uma alteração no mesmo lugar aparecem como **espaço livre** (listrado cinza).
- Os bytes alterados pela última operação ficam com contorno laranja e uma pequena animação.
- Ao passar o mouse sobre um byte, todos os bytes do mesmo campo são contornados e o **inspetor** explica aquele byte. Clicar fixa o inspetor.
- Duas visões: **por registro** (um bloco por registro com suas posições inicial e final) e **contínua** (16 bytes por linha com o deslocamento).
- Três formatos de exibição: **hexadecimal**, **decimal** e **caractere**.
- Painel de estatísticas: tamanho do arquivo, último ID, registros ativos e excluídos e bytes desperdiçados.
- Cada operação gera uma mensagem explicando o que aconteceu no nível dos bytes (ex.: *"a lápide no byte 110 mudou de ' ' (32) para '*' (42)"*), registrada também no **histórico de operações**.

## Operações especiais

- **Alteração no lugar ou no fim:** se os novos dados couberem no espaço do registro antigo, eles são reescritos no mesmo lugar, e os bytes que sobram ficam como espaço livre (o campo *tamanho* não muda). Se não couberem, o registro antigo é marcado com lápide e um novo registro é anexado ao fim do arquivo, mantendo o mesmo ID. A mensagem da interface informa qual dos dois casos ocorreu.
- **Exclusão lógica x física:** excluir só troca a lápide de `' '` para `'*'`. A compactação reconstrói o vetor copiando apenas os registros ativos, em sequência, logo após o cabeçalho. O último ID do cabeçalho é preservado, então os IDs nunca são reaproveitados.
- **Localização de registros e campos:** `ArquivoProdutos.listarRegistros()` percorre o vetor a partir do byte 4 usando o campo *tamanho* de cada registro e devolve a posição de cada registro e de cada campo. A visualização usa essas posições para colorir os bytes.
- **Detecção de bytes alterados:** antes de cada operação a interface guarda uma cópia do vetor e, depois, compara byte a byte para destacar o que mudou.
- **Validação ao carregar:** se o conteúdo do LocalStorage estiver corrompido, ele é descartado e a página começa com um arquivo vazio, sem travar.

## Classes e arquivos

| Arquivo | Classe | Responsabilidade |
|---|---|---|
| `js/ByteStream.js` | `ByteStream` | Biblioteca de conversões do professor (tipos primitivos ↔ bytes). |
| `js/ArquivoProdutos.js` | `ArquivoProdutos` | CRUD sobre o vetor de bytes: `create`, `read`, `readAll`, `buscarPorNome`, `update`, `delete`, `compactar`, `localizar`, `listarRegistros`, serialização e desserialização. |
| `js/localstorage.js` | `PersistenciaLocal` | Salva e carrega o vetor de bytes no LocalStorage, validando que só há inteiros de -128 a 127. |
| `js/VisualizacaoBytes.js` | `VisualizacaoBytes` | Desenha o vetor de bytes, mapeia cada byte para seu registro e campo, colore, destaca bytes alterados e alimenta o inspetor. |
| `js/InterfaceProdutos.js` | `InterfaceProdutos` | Integra as partes: formulários, busca, tabela, botões, mensagens, estatísticas e histórico. Cada operação é executada no `ArquivoProdutos`, salva pela `PersistenciaLocal` e redesenhada pela `VisualizacaoBytes`. |
| `index.html` | – | Estrutura da página. |
| `css/estilo.css` | – | Estilos e cores dos campos. |

### Testes

| Arquivo | Como rodar | O que testa |
|---|---|---|
| `testes/testeArquivoProdutos.js` | `node testes/testeArquivoProdutos.js` | As quatro operações do CRUD no vetor de bytes, a compactação e a reabertura a partir dos bytes salvos. |
| `testes/testeVisualizacao.js` | `node testes/testeVisualizacao.js` | Que todo byte do vetor é associado a um registro e campo, as posições do cabeçalho/lápide/tamanho, o prefixo das strings, o espaço livre, os registros excluídos, a detecção de bytes alterados e a formatação. |
| `testes/testePersistenciaLocal.html` | abrir no navegador | Gravação e leitura do vetor no LocalStorage, garantindo que só inteiros são armazenados. |

O Node.js é usado apenas para rodar os testes; a aplicação em si não depende dele.

## Avaliação com usuários

O roteiro de tarefas e o questionário estão em [`avaliacao/roteiro.md`](avaliacao/roteiro.md). O roteiro tem 11 tarefas que passam por todas as operações (inclusão, consulta por ID e por nome, alteração no lugar, alteração que move o registro, exclusão lógica, compactação e persistência). O questionário tem 10 afirmações na escala Likert de 1 a 5: A1–A5 avaliam a **utilidade** (compreensão de como os dados são armazenados em arquivo) e A6–A10 avaliam a **usabilidade** (facilidade de uso sem treinamento).

O questionário foi aplicado pelo Google Forms (criado pelo script [`avaliacao/criarFormulario.gs`](avaliacao/criarFormulario.gs)). As notas de cada participante foram transcritas para [`avaliacao/respostas.csv`](avaliacao/respostas.csv). O comando `node avaliacao/calcularMedias.js` gera a tabela de médias abaixo.

### Resultados

Participantes: **10** alunos de AEDs III (8 cursando a disciplina e 2 que já a cursaram).

Todos os participantes disseram ter concluído **todas as 11 tarefas** do roteiro.

| Item | Dimensão | Afirmação resumida | Média | Desvio padrão |
|---|---|---|---|---|
| A1 | Utilidade | Entender o armazenamento em bytes | 4,7 | 0,5 |
| A2 | Utilidade | Cores identificam registros e campos | 4,7 | 0,5 |
| A3 | Utilidade | Exclusão lógica x física | 4,6 | 0,5 |
| A4 | Utilidade | Alteração no lugar x no fim | 4,6 | 0,5 |
| A5 | Utilidade | Recomendaria a colegas | 4,8 | 0,4 |
| A6 | Usabilidade | Facilidade de uso das funções | 4,4 | 0,7 |
| A7 | Usabilidade | Clareza das mensagens | 4,7 | 0,5 |
| A8 | Usabilidade | Intuitividade | 4,6 | 0,5 |
| A9 | Usabilidade | Tarefas feitas sem ajuda | 4,7 | 0,5 |
| A10 | Usabilidade | Satisfação geral | 4,6 | 0,5 |

Média geral de utilidade: **4,7** · Média geral de usabilidade: **4,6**

### Análise

**Pontos fortes.** Todas as afirmações ficaram com média de 4,4 ou mais, e nenhuma resposta ficou abaixo de 3. A afirmação com nota mais alta foi a recomendação a colegas (A5, 4,8), o que indica que a visualização cumpre o objetivo de apoiar o estudo de AEDs III. Nas respostas abertas, os participantes destacaram três recursos: as **cores por campo**, o **inspetor** que aparece ao passar o mouse (posição, campo, tipo e valor do byte) e as **mensagens de cada operação**, que dizem exatamente quais bytes mudaram (por exemplo, a lápide passando de `' '` para `'*'` e o aviso de que a alteração coube no mesmo lugar ou foi para o fim do arquivo). Esses comentários batem com as notas altas de A2 (cores) e A7 (mensagens).

**Dificuldades observadas.** A menor média foi a de facilidade de uso das funções (A6, 4,4, com o maior desvio padrão). Os comentários explicam o motivo: em telas menores e no celular, os botões **Alterar** e **Excluir** da tabela de produtos ficam escondidos e só aparecem quando se rola a tabela para o lado. Também foram citados:
- a página tem **muita informação** ao mesmo tempo;
- o título "Registro 5 · ID 2" mistura a **posição do registro** no arquivo com o **ID do produto**, o que confundiu um participante;
- o preço aparece com ponto (R$ 129.90) em vez de vírgula.

**Melhorias recomendadas.**
1. Manter a coluna de ações da tabela sempre visível, sem rolagem lateral.
2. Separar a página em seções ou abas (formulário, tabela, visualização) para reduzir a poluição visual.
3. Deixar claro que o número do registro é a posição no arquivo e não o ID.
4. Mostrar o preço no formato brasileiro (R$ 129,90).
5. Oferecer um modo escuro.
6. Salvar o histórico de operações no LocalStorage, junto com o vetor de bytes.
7. No roteiro, pedir que o participante clique em **Apagar arquivo** antes de começar, para que os IDs das tarefas sejam os esperados.

## Vídeo de demonstração

_(https://youtu.be/JtE11fGQ5Pk)_

## Checklist

| Pergunta | Resposta |
|---|---|
| A página web com a visualização interativa do CRUD de produtos foi criada? | **Sim.** `index.html` permite incluir, consultar, alterar e excluir produtos, mostrando o vetor de bytes do arquivo com cores por registro e por campo. |
| Há um vídeo de até 5 minutos demonstrando o uso da visualização? | _(preencher)_ |
| O trabalho foi criado apenas com HTML, CSS e JS? | **Sim.** Nenhum framework ou biblioteca externa além da `ByteStream` do professor. O Node.js é usado apenas para rodar os testes. |
| O relatório do trabalho foi entregue no APC? | _(preencher)_ |
| O trabalho está completo e funcionando sem erros de execução? | **Sim.** As operações foram testadas no navegador sem erros no console, e os testes automatizados passam. |
| O trabalho é original e não a cópia de um trabalho de outro grupo? | **Sim.** |
