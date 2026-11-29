class InterfaceProdutos {
  static EXEMPLOS = [
    { nome: "Caneta", descricao: "Esferográfica azul", preco: 2.5, estoque: 100, dataCadastro: "10/02/2025" },
    { nome: "Caderno", descricao: "200 folhas, capa dura", preco: 25.9, estoque: 30, dataCadastro: "15/03/2025" },
    { nome: "Mochila", descricao: "Notebook até 15 polegadas", preco: 189.0, estoque: 8, dataCadastro: "02/06/2025" },
  ];

  constructor(documento) {
    this.doc = documento;
    this.el = (id) => documento.getElementById(id);
    this.persistencia = new PersistenciaLocal();
    this.idEmEdicao = null;
    this.filtro = null;
    this.historico = [];
    this.arquivo = this.abrirArquivo();
    this.visualizacao = new VisualizacaoBytes(this.el("bytes"), this.el("inspetor"), (n) => this.selecionarRegistro(n));
    this.ligarEventos();
    this.limparFormulario();
    this.atualizar(null);
  }

  abrirArquivo() {
    try {
      const arquivo = new ArquivoProdutos(this.persistencia.carregar());
      InterfaceProdutos.validar(arquivo);
      return arquivo;
    } catch (erro) {
      this.persistencia.limpar();
      this.registrarHistorico("O conteúdo salvo no LocalStorage era inválido e foi descartado.", "erro");
      return new ArquivoProdutos();
    }
  }

  static validar(arquivo) {
    const bytes = arquivo.getBytes();
    let posicao = ArquivoProdutos.TAM_CABECALHO;
    while (posicao < bytes.length) {
      const tamanho = ByteStream.readShort(bytes, posicao + 1);
      if (tamanho <= 0 || posicao + 3 + tamanho > bytes.length) {
        throw new Error("Vetor de bytes corrompido");
      }
      posicao += 3 + tamanho;
    }
    arquivo.listarRegistros();
  }

  ligarEventos() {
    this.el("form-produto").addEventListener("submit", (e) => {
      e.preventDefault();
      this.idEmEdicao === null ? this.incluir() : this.alterar();
    });
    this.el("btn-cancelar").addEventListener("click", () => this.sairDaEdicao());
    this.el("form-busca").addEventListener("submit", (e) => {
      e.preventDefault();
      this.buscar(this.el("campo-busca").value.trim());
    });
    this.el("btn-limpar-busca").addEventListener("click", () => this.limparBusca());
    this.el("btn-exemplos").addEventListener("click", () => this.incluirExemplos());
    this.el("btn-compactar").addEventListener("click", () => this.compactar());
    this.el("btn-apagar").addEventListener("click", () => this.apagarArquivo());
    this.el("sel-modo").addEventListener("change", (e) => {
      this.visualizacao.modo = e.target.value;
      this.redesenhar();
    });
    this.el("sel-formato").addEventListener("change", (e) => {
      this.visualizacao.formato = e.target.value;
      this.redesenhar();
    });
    this.el("tabela-produtos").addEventListener("click", (e) => {
      const botao = e.target.closest("button[data-acao]");
      if (!botao) {
        return;
      }
      const id = Number(botao.dataset.id);
      if (botao.dataset.acao === "editar") {
        this.entrarEmEdicao(id);
      } else if (botao.dataset.acao === "excluir") {
        this.excluir(id);
      } else if (botao.dataset.acao === "ver") {
        this.mostrarBytesDe(id);
      }
    });
  }

  lerFormulario() {
    const nome = this.el("nome").value.trim();
    const descricao = this.el("descricao").value.trim();
    const preco = Number(this.el("preco").value.replace(",", "."));
    const estoqueTexto = this.el("estoque").value.trim();
    const estoque = Number(estoqueTexto);
    const data = this.el("data").value;

    const erros = [];
    if (!nome) erros.push("informe o nome");
    if (this.el("preco").value.trim() === "" || !Number.isFinite(preco) || preco < 0) erros.push("informe um preço válido (≥ 0)");
    if (estoqueTexto === "" || !Number.isInteger(estoque) || estoque < 0) erros.push("informe um estoque inteiro (≥ 0)");
    if (!data) erros.push("informe a data de cadastro");
    if (erros.length > 0) {
      this.mensagem("Não foi possível salvar: " + erros.join(", ") + ".", "erro");
      return null;
    }

    const [ano, mes, dia] = data.split("-");
    return { nome, descricao, preco, estoque, dataCadastro: `${dia}/${mes}/${ano}` };
  }

  preencherFormulario(produto) {
    this.el("nome").value = produto.nome;
    this.el("descricao").value = produto.descricao;
    this.el("preco").value = produto.preco.toFixed(2);
    this.el("estoque").value = produto.estoque;
    const [dia, mes, ano] = produto.dataCadastro.split("/");
    this.el("data").value = `${ano}-${mes}-${dia}`;
  }

  limparFormulario() {
    this.el("form-produto").reset();
    this.el("data").value = InterfaceProdutos.hojeISO();
  }

  static hojeISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  executar(operacao) {
    const antes = this.arquivo.getBytes();
    const resultado = operacao();
    this.persistencia.salvar(this.arquivo.getBytes());
    this.atualizar(antes);
    return resultado;
  }

  incluir() {
    const produto = this.lerFormulario();
    if (!produto) {
      return;
    }
    const id = this.executar(() => this.arquivo.create(produto));
    const r = this.arquivo.localizar(id);
    this.limparFormulario();
    this.mensagem(
      `Produto "${produto.nome}" incluído com ID ${id}. Um registro de ${r.fim - r.inicio} bytes foi anexado ao fim do arquivo (bytes ${r.inicio} a ${r.fim - 1}) e o cabeçalho passou a guardar o último ID = ${id}.`,
      "sucesso"
    );
    this.focarRegistroPorId(id);
  }

  alterar() {
    const produto = this.lerFormulario();
    if (!produto) {
      return;
    }
    const id = this.idEmEdicao;
    const antigo = this.arquivo.localizar(id);
    if (!antigo) {
      this.mensagem(`O produto ${id} não existe mais no arquivo.`, "erro");
      this.sairDaEdicao();
      return;
    }
    const espacoAntigo = antigo.tamanho;
    const inicioAntigo = antigo.inicio;
    this.executar(() => this.arquivo.update(id, produto));
    const novo = this.arquivo.localizar(id);
    const tamanhoNovo = ArquivoProdutos.serializar(id, produto).length;

    let texto;
    if (novo.inicio === inicioAntigo) {
      const sobra = espacoAntigo - tamanhoNovo;
      texto = `Produto ${id} alterado no mesmo lugar: os novos dados (${tamanhoNovo} bytes) couberam no espaço de ${espacoAntigo} bytes do registro antigo (bytes ${novo.inicio} a ${novo.fim - 1}).`;
      if (sobra > 0) {
        texto += ` Sobraram ${sobra} byte(s) livres no fim do registro.`;
      }
    } else {
      texto = `Produto ${id} alterado: os novos dados (${tamanhoNovo} bytes) não couberam nos ${espacoAntigo} bytes do registro antigo. A lápide do byte ${inicioAntigo} foi marcada com '*' e um novo registro foi anexado ao fim (bytes ${novo.inicio} a ${novo.fim - 1}).`;
    }
    this.sairDaEdicao(true);
    this.mensagem(texto, "sucesso");
    this.focarRegistroPorId(id);
  }

  excluir(id) {
    const registro = this.arquivo.localizar(id);
    if (!registro) {
      this.mensagem(`Produto ${id} não encontrado.`, "erro");
      return;
    }
    const nome = registro.produto.nome;
    const inicio = registro.inicio;
    this.executar(() => this.arquivo.delete(id));
    if (this.idEmEdicao === id) {
      this.sairDaEdicao(true);
    }
    this.mensagem(
      `Produto ${id} ("${nome}") excluído logicamente: a lápide no byte ${inicio} mudou de ' ' (32) para '*' (42). Os bytes continuam no arquivo até a compactação.`,
      "sucesso"
    );
    const indice = this.arquivo.listarRegistros().findIndex((r) => r.inicio === inicio);
    this.visualizacao.destacarRegistros([indice]);
  }

  compactar() {
    const excluidos = this.arquivo.listarRegistros().filter((r) => !r.ativo).length;
    const removidos = this.executar(() => this.arquivo.compactar());
    if (removidos === 0) {
      this.mensagem("Não havia registros excluídos: o arquivo já está compacto.", "info");
    } else {
      this.mensagem(
        `Exclusão física concluída: ${excluidos} registro(s) com lápide '*' foram removidos e o arquivo diminuiu ${removidos} bytes. Os registros ativos foram copiados em sequência logo após o cabeçalho.`,
        "sucesso"
      );
    }
  }

  apagarArquivo() {
    if (!confirm("Apagar todo o arquivo de produtos? Essa ação não pode ser desfeita.")) {
      return;
    }
    this.arquivo = new ArquivoProdutos();
    this.persistencia.limpar();
    this.sairDaEdicao(true);
    this.filtro = null;
    this.el("campo-busca").value = "";
    this.atualizar(null);
    this.mensagem("Arquivo apagado. O vetor voltou a ter só os 4 bytes do cabeçalho.", "info");
  }

  incluirExemplos() {
    const ids = this.executar(() => InterfaceProdutos.EXEMPLOS.map((p) => this.arquivo.create(p)));
    this.mensagem(`${ids.length} produtos de exemplo incluídos (IDs ${ids.join(", ")}).`, "sucesso");
  }

  buscar(texto) {
    if (!texto) {
      this.mensagem("Digite um ID ou parte do nome para buscar.", "erro");
      return;
    }
    let encontrados;
    if (/^\d+$/.test(texto)) {
      const produto = this.arquivo.read(Number(texto));
      encontrados = produto ? [produto] : [];
      this.filtro = { tipo: "id", texto };
    } else {
      encontrados = this.arquivo.buscarPorNome(texto);
      this.filtro = { tipo: "nome", texto };
    }
    this.renderizarTabela();
    this.el("btn-limpar-busca").hidden = false;

    if (encontrados.length === 0) {
      this.visualizacao.destacarRegistros([]);
      this.mensagem(
        this.filtro.tipo === "id"
          ? `Nenhum produto ativo com ID ${texto}. O arquivo foi percorrido registro a registro e nenhum tinha esse ID com lápide ativa.`
          : `Nenhum produto ativo cujo nome contenha "${texto}".`,
        "erro"
      );
      return;
    }

    const indices = this.indicesDosIds(encontrados.map((p) => p.id));
    this.visualizacao.destacarRegistros(indices);
    this.visualizacao.rolarPara(indices[0]);
    if (encontrados.length === 1) {
      const p = encontrados[0];
      const r = this.arquivo.localizar(p.id);
      this.mensagem(
        `Encontrado: ID ${p.id} · ${p.nome} · ${p.descricao || "(sem descrição)"} · R$ ${p.preco.toFixed(2)} · estoque ${p.estoque} · cadastrado em ${p.dataCadastro}. Registro nos bytes ${r.inicio} a ${r.fim - 1}.`,
        "sucesso"
      );
    } else {
      this.mensagem(`${encontrados.length} produtos encontrados com "${texto}" no nome. Eles estão destacados na visualização.`, "sucesso");
    }
  }

  limparBusca() {
    this.filtro = null;
    this.el("campo-busca").value = "";
    this.el("btn-limpar-busca").hidden = true;
    this.visualizacao.destacarRegistros([]);
    this.renderizarTabela();
  }

  entrarEmEdicao(id) {
    const produto = this.arquivo.read(id);
    if (!produto) {
      this.mensagem(`Produto ${id} não encontrado.`, "erro");
      return;
    }
    this.idEmEdicao = id;
    this.preencherFormulario(produto);
    this.el("titulo-form").textContent = `Alterar produto #${id}`;
    this.el("btn-salvar").textContent = "Salvar alteração";
    this.el("btn-cancelar").hidden = false;
    this.el("painel-form").classList.add("editando");
    this.el("nome").focus();
    this.focarRegistroPorId(id);
    this.mensagem(`Editando o produto ${id}. Altere os campos e clique em "Salvar alteração".`, "info");
  }

  sairDaEdicao(silencioso) {
    this.idEmEdicao = null;
    this.limparFormulario();
    this.el("titulo-form").textContent = "Incluir produto";
    this.el("btn-salvar").textContent = "Incluir";
    this.el("btn-cancelar").hidden = true;
    this.el("painel-form").classList.remove("editando");
    if (!silencioso) {
      this.visualizacao.destacarRegistros([]);
      this.mensagem("Edição cancelada.", "info");
    }
  }

  selecionarRegistro(indice) {
    const r = this.arquivo.listarRegistros()[indice];
    if (!r) {
      return;
    }
    if (!r.ativo) {
      this.visualizacao.destacarRegistros([indice]);
      this.mensagem(`Este registro (ID ${r.produto.id}) está excluído: sua lápide é '*', então ele é ignorado nas consultas.`, "info");
      return;
    }
    this.entrarEmEdicao(r.produto.id);
  }

  mostrarBytesDe(id) {
    const r = this.arquivo.localizar(id);
    if (!r) {
      return;
    }
    this.focarRegistroPorId(id);
    this.mensagem(`O produto ${id} ocupa os bytes ${r.inicio} a ${r.fim - 1}: 1 de lápide, 2 de tamanho e ${r.tamanho} de dados.`, "info");
  }

  focarRegistroPorId(id) {
    const indices = this.indicesDosIds([id]);
    this.visualizacao.destacarRegistros(indices);
    if (indices.length > 0) {
      this.visualizacao.rolarPara(indices[0]);
    }
  }

  indicesDosIds(ids) {
    const alvo = new Set(ids);
    const indices = [];
    this.arquivo.listarRegistros().forEach((r, n) => {
      if (r.ativo && alvo.has(r.produto.id)) {
        indices.push(n);
      }
    });
    return indices;
  }

  atualizar(antes) {
    this.redesenhar(antes);
    this.renderizarTabela();
    this.renderizarEstatisticas();
    this.renderizarHistorico();
  }

  redesenhar(antes) {
    this.visualizacao.desenhar(this.arquivo.getBytes(), this.arquivo.listarRegistros(), ArquivoProdutos.TAM_CABECALHO, antes ?? null);
  }

  renderizarTabela() {
    const corpo = this.el("tabela-produtos").querySelector("tbody");
    corpo.replaceChildren();
    let registros = this.arquivo.listarRegistros().filter((r) => r.ativo);
    if (this.filtro?.tipo === "id") {
      registros = registros.filter((r) => r.produto.id === Number(this.filtro.texto));
    } else if (this.filtro?.tipo === "nome") {
      const alvo = this.filtro.texto.toLowerCase();
      registros = registros.filter((r) => r.produto.nome.toLowerCase().includes(alvo));
    }

    this.el("legenda-tabela").textContent = this.filtro
      ? `Resultado da busca por ${this.filtro.tipo === "id" ? "ID" : "nome"} "${this.filtro.texto}"`
      : "Produtos ativos lidos do vetor de bytes";

    if (registros.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 7;
      td.className = "vazio";
      td.textContent = this.filtro ? "Nenhum produto encontrado." : "Nenhum produto cadastrado.";
      tr.appendChild(td);
      corpo.appendChild(tr);
      return;
    }

    for (const r of registros) {
      const p = r.produto;
      const tr = document.createElement("tr");
      if (p.id === this.idEmEdicao) {
        tr.className = "em-edicao";
      }
      const celulas = [
        p.id,
        p.nome,
        `R$ ${p.preco.toFixed(2)}`,
        p.estoque,
        p.dataCadastro,
        `${r.inicio}–${r.fim - 1}`,
      ];
      celulas.forEach((valor, k) => {
        const td = document.createElement("td");
        td.textContent = valor;
        if (k === 1 && p.descricao) {
          td.title = p.descricao;
        }
        tr.appendChild(td);
      });
      const acoes = document.createElement("td");
      acoes.className = "acoes";
      for (const [acao, rotulo] of [["ver", "Bytes"], ["editar", "Alterar"], ["excluir", "Excluir"]]) {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.dataset.acao = acao;
        botao.dataset.id = p.id;
        botao.textContent = rotulo;
        botao.className = acao === "excluir" ? "perigo pequeno" : "secundario pequeno";
        botao.setAttribute("aria-label", `${rotulo} produto ${p.id} (${p.nome})`);
        acoes.appendChild(botao);
      }
      tr.appendChild(acoes);
      corpo.appendChild(tr);
    }
  }

  renderizarEstatisticas() {
    const registros = this.arquivo.listarRegistros();
    const ativos = registros.filter((r) => r.ativo);
    const excluidos = registros.filter((r) => !r.ativo);
    const bytesExcluidos = excluidos.reduce((s, r) => s + r.fim - r.inicio, 0);
    const bytesLivres = ativos.reduce((s, r) => {
      const ultimo = r.campos[r.campos.length - 1];
      return s + (r.fim - (ultimo.inicio + ultimo.tamanho));
    }, 0);
    const valores = [
      ["Tamanho do arquivo", `${this.arquivo.getBytes().length} bytes`],
      ["Último ID", this.arquivo.ultimoId()],
      ["Registros ativos", ativos.length],
      ["Registros excluídos", excluidos.length],
      ["Bytes desperdiçados", `${bytesExcluidos + bytesLivres} bytes`],
    ];
    const alvo = this.el("estatisticas");
    alvo.replaceChildren();
    for (const [rotulo, valor] of valores) {
      const div = document.createElement("div");
      const span = document.createElement("span");
      span.textContent = rotulo;
      const strong = document.createElement("strong");
      strong.textContent = valor;
      div.append(span, strong);
      alvo.appendChild(div);
    }
    this.el("btn-compactar").disabled = excluidos.length === 0;
  }

  mensagem(texto, tipo) {
    const alvo = this.el("mensagem");
    alvo.textContent = texto;
    alvo.className = `mensagem ${tipo}`;
    this.registrarHistorico(texto, tipo);
    this.renderizarHistorico();
  }

  registrarHistorico(texto, tipo) {
    const hora = new Date().toLocaleTimeString("pt-BR");
    this.historico.unshift({ hora, texto, tipo });
    this.historico = this.historico.slice(0, 30);
  }

  renderizarHistorico() {
    const lista = this.el("historico");
    if (!lista) {
      return;
    }
    lista.replaceChildren();
    for (const item of this.historico) {
      const li = document.createElement("li");
      li.className = item.tipo;
      const hora = document.createElement("time");
      hora.textContent = item.hora;
      li.append(hora, document.createTextNode(" " + item.texto));
      lista.appendChild(li);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  window.interfaceProdutos = new InterfaceProdutos(document);
});
