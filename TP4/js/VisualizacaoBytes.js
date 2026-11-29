class VisualizacaoBytes {
  static ROTULOS = {
    cabecalho: "Cabeçalho (último ID)",
    lapide: "Lápide",
    tamanho: "Tamanho do registro",
    id: "ID",
    nome: "Nome",
    descricao: "Descrição",
    preco: "Preço",
    estoque: "Estoque",
    dataCadastro: "Data de cadastro",
    livre: "Espaço livre",
  };

  static TIPOS_CAMPO = {
    cabecalho: "int (4 bytes)",
    lapide: "byte (1 byte)",
    tamanho: "short (2 bytes)",
    id: "int (4 bytes)",
    nome: "string (2 bytes de tamanho + UTF-8)",
    descricao: "string (2 bytes de tamanho + UTF-8)",
    preco: "float (4 bytes)",
    estoque: "int (4 bytes)",
    dataCadastro: "date (int de 4 bytes: dias desde 01/01/1970)",
    livre: "bytes sem uso dentro do registro",
  };

  static BYTES_POR_LINHA = 16;

  static mapear(tamanhoArquivo, tamanhoCabecalho, registros) {
    const mapa = new Array(tamanhoArquivo);
    const marcar = (inicio, fim, info) => {
      for (let i = inicio; i < fim && i < tamanhoArquivo; i++) {
        mapa[i] = { ...info, inicioCampo: inicio, fimCampo: fim, prefixo: info.texto === true && i < inicio + 2 };
      }
    };

    marcar(0, tamanhoCabecalho, { tipo: "cabecalho", registro: -1, ativo: true });

    registros.forEach((r, n) => {
      const base = { registro: n, ativo: r.ativo };
      marcar(r.inicio, r.inicio + 1, { ...base, tipo: "lapide" });
      marcar(r.inicio + 1, r.inicioDados, { ...base, tipo: "tamanho" });
      let fimCampos = r.inicioDados;
      for (const c of r.campos) {
        const texto = c.nome === "nome" || c.nome === "descricao";
        marcar(c.inicio, c.inicio + c.tamanho, { ...base, tipo: c.nome, texto });
        fimCampos = c.inicio + c.tamanho;
      }
      if (fimCampos < r.fim) {
        marcar(fimCampos, r.fim, { ...base, tipo: "livre" });
      }
    });

    return mapa;
  }

  static alterados(antes, depois) {
    const indices = new Set();
    if (!antes || depois.length < antes.length) {
      return indices;
    }
    for (let i = 0; i < depois.length; i++) {
      if (i >= antes.length || antes[i] !== depois[i]) {
        indices.add(i);
      }
    }
    return indices;
  }

  static formatar(valor, formato) {
    const semSinal = valor & 0xff;
    if (formato === "dec") {
      return String(valor);
    }
    if (formato === "char") {
      return semSinal >= 32 && semSinal < 127 ? String.fromCharCode(semSinal) : "·";
    }
    return semSinal.toString(16).toUpperCase().padStart(2, "0");
  }

  constructor(container, inspetor, aoSelecionarRegistro) {
    this.container = container;
    this.inspetor = inspetor;
    this.aoSelecionarRegistro = aoSelecionarRegistro;
    this.modo = "registros";
    this.formato = "hex";
    this.celulas = [];
    this.mapa = [];
    this.bytes = new Int8Array(0);
    this.registros = [];
    this.destacados = new Set();
    this.focoAtual = null;

    this.container.addEventListener("mouseover", (e) => {
      const celula = e.target.closest(".byte");
      if (celula) {
        this.focar(Number(celula.dataset.i));
      }
    });
    this.container.addEventListener("mouseleave", () => this.desfocar());
    this.container.addEventListener("click", (e) => {
      const celula = e.target.closest(".byte");
      const cabecalho = e.target.closest(".registro-titulo");
      if (celula) {
        this.focar(Number(celula.dataset.i), true);
      } else if (cabecalho && this.aoSelecionarRegistro) {
        this.aoSelecionarRegistro(Number(cabecalho.dataset.registro));
      }
    });
  }

  desenhar(bytes, registros, tamanhoCabecalho, antes) {
    this.bytes = bytes;
    this.registros = registros;
    this.mapa = VisualizacaoBytes.mapear(bytes.length, tamanhoCabecalho, registros);
    const alterados = VisualizacaoBytes.alterados(antes, bytes);
    this.focoAtual = null;
    this.celulas = new Array(bytes.length);
    this.container.replaceChildren();
    this.container.classList.toggle("modo-continuo", this.modo === "continuo");

    if (this.modo === "continuo") {
      this.desenharContinuo(alterados);
    } else {
      this.desenharPorRegistro(tamanhoCabecalho, alterados);
    }
    this.aplicarDestaque();
    this.limparInspetor();
  }

  desenharPorRegistro(tamanhoCabecalho, alterados) {
    const blocoCabecalho = this.criarBloco("Cabeçalho", `bytes 0 a ${tamanhoCabecalho - 1}`, "cabecalho", null);
    const linhaCabecalho = blocoCabecalho.querySelector(".linha-bytes");
    for (let i = 0; i < tamanhoCabecalho && i < this.bytes.length; i++) {
      linhaCabecalho.appendChild(this.criarCelula(i, alterados));
    }
    this.container.appendChild(blocoCabecalho);

    if (this.registros.length === 0) {
      const vazio = document.createElement("p");
      vazio.className = "vazio";
      vazio.textContent = "Nenhum registro ainda. Inclua um produto para ver os bytes aparecerem aqui.";
      this.container.appendChild(vazio);
      return;
    }

    this.registros.forEach((r, n) => {
      const situacao = r.ativo ? "ativo" : "excluído";
      const titulo = `Registro ${n + 1} · ID ${r.produto.id} · ${situacao}`;
      const detalhe = `bytes ${r.inicio} a ${r.fim - 1} · ${r.fim - r.inicio} bytes`;
      const bloco = this.criarBloco(titulo, detalhe, r.ativo ? "ativo" : "excluido", n);
      const linha = bloco.querySelector(".linha-bytes");
      for (let i = r.inicio; i < r.fim; i++) {
        linha.appendChild(this.criarCelula(i, alterados));
      }
      this.container.appendChild(bloco);
    });
  }

  desenharContinuo(alterados) {
    const porLinha = VisualizacaoBytes.BYTES_POR_LINHA;
    for (let inicio = 0; inicio < this.bytes.length; inicio += porLinha) {
      const linha = document.createElement("div");
      linha.className = "linha-continua";
      const deslocamento = document.createElement("span");
      deslocamento.className = "deslocamento";
      deslocamento.textContent = String(inicio).padStart(5, "0");
      linha.appendChild(deslocamento);
      const grupo = document.createElement("div");
      grupo.className = "linha-bytes";
      for (let i = inicio; i < Math.min(inicio + porLinha, this.bytes.length); i++) {
        grupo.appendChild(this.criarCelula(i, alterados));
      }
      linha.appendChild(grupo);
      this.container.appendChild(linha);
    }
  }

  criarBloco(titulo, detalhe, situacao, registro) {
    const bloco = document.createElement("section");
    bloco.className = `bloco-registro situacao-${situacao}`;
    if (registro !== null) {
      bloco.dataset.registro = registro;
    }
    const cabecalho = document.createElement(registro !== null ? "button" : "div");
    cabecalho.className = "registro-titulo";
    if (registro !== null) {
      cabecalho.type = "button";
      cabecalho.dataset.registro = registro;
      cabecalho.title = "Clique para carregar este produto no formulário";
    }
    const forte = document.createElement("strong");
    forte.textContent = titulo;
    const pequeno = document.createElement("span");
    pequeno.textContent = detalhe;
    cabecalho.append(forte, pequeno);
    const linha = document.createElement("div");
    linha.className = "linha-bytes";
    bloco.append(cabecalho, linha);
    return bloco;
  }

  criarCelula(i, alterados) {
    const info = this.mapa[i] || { tipo: "livre", registro: -1, ativo: true, inicioCampo: i, fimCampo: i + 1 };
    const celula = document.createElement("span");
    celula.className = `byte t-${info.tipo}`;
    if (info.tipo === "lapide") {
      celula.classList.add(info.ativo ? "lapide-ativa" : "lapide-excluida");
    }
    if (info.prefixo) {
      celula.classList.add("prefixo");
    }
    if (!info.ativo) {
      celula.classList.add("excluido");
    }
    if (alterados.has(i)) {
      celula.classList.add("alterado");
    }
    if (info.inicioCampo === i && info.tipo !== "lapide") {
      celula.classList.add("inicio-campo");
    }
    celula.dataset.i = i;
    celula.textContent = VisualizacaoBytes.formatar(this.bytes[i], this.formato);
    celula.title = `byte ${i} · ${VisualizacaoBytes.ROTULOS[info.tipo]}`;
    this.celulas[i] = celula;
    return celula;
  }

  focar(i, fixar) {
    const info = this.mapa[i];
    if (!info) {
      return;
    }
    if (this.fixado && !fixar) {
      return;
    }
    if (fixar) {
      this.fixado = this.fixado === i ? null : i;
    }
    this.desfocar(true);
    for (let k = info.inicioCampo; k < info.fimCampo; k++) {
      this.celulas[k]?.classList.add("foco");
    }
    this.celulas[i]?.classList.add("foco-byte");
    this.focoAtual = i;
    this.mostrarInspetor(i, info);
  }

  desfocar(forcar) {
    if (this.fixado != null && !forcar) {
      return;
    }
    for (const c of this.container.querySelectorAll(".foco, .foco-byte")) {
      c.classList.remove("foco", "foco-byte");
    }
  }

  destacarRegistros(indices) {
    this.destacados = new Set(indices);
    this.aplicarDestaque();
  }

  aplicarDestaque() {
    for (const bloco of this.container.querySelectorAll(".bloco-registro")) {
      bloco.classList.toggle("destacado", this.destacados.has(Number(bloco.dataset.registro)));
    }
    for (let i = 0; i < this.celulas.length; i++) {
      const info = this.mapa[i];
      this.celulas[i]?.classList.toggle("destacado", !!info && this.destacados.has(info.registro));
    }
  }

  rolarPara(indiceRegistro) {
    const r = this.registros[indiceRegistro];
    const alvo = r && this.celulas[r.inicio];
    if (alvo) {
      alvo.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  valorDoCampo(info) {
    if (info.tipo === "cabecalho") {
      return `último ID = ${ByteStream.readInt(this.bytes, 0)}`;
    }
    const r = this.registros[info.registro];
    if (!r) {
      return "";
    }
    switch (info.tipo) {
      case "lapide": {
        const v = this.bytes[r.inicio];
        return `${v} = '${String.fromCharCode(v)}' → ${r.ativo ? "registro ativo" : "registro excluído"}`;
      }
      case "tamanho":
        return `${r.tamanho} bytes de dados após este campo`;
      case "livre":
        return `${info.fimCampo - info.inicioCampo} byte(s) que sobraram de uma alteração no mesmo lugar`;
      case "preco":
        return `R$ ${r.produto.preco.toFixed(2)}`;
      case "nome":
      case "descricao": {
        const tamanho = info.fimCampo - info.inicioCampo - 2;
        return `"${r.produto[info.tipo]}" (prefixo de 2 bytes = ${tamanho} bytes de texto)`;
      }
      default:
        return String(r.produto[info.tipo]);
    }
  }

  mostrarInspetor(i, info) {
    if (!this.inspetor) {
      return;
    }
    const v = this.bytes[i];
    const semSinal = v & 0xff;
    const r = this.registros[info.registro];
    const linhas = [
      ["Posição", `byte ${i}`],
      ["Valor", `hex ${VisualizacaoBytes.formatar(v, "hex")} · dec ${v} · bin ${semSinal.toString(2).padStart(8, "0")} · char ${VisualizacaoBytes.formatar(v, "char")}`],
      ["Campo", `${VisualizacaoBytes.ROTULOS[info.tipo]}${info.prefixo ? " (prefixo de tamanho)" : ""}`],
      ["Tipo", VisualizacaoBytes.TIPOS_CAMPO[info.tipo]],
      ["Bytes do campo", `${info.inicioCampo} a ${info.fimCampo - 1}`],
      ["Valor do campo", this.valorDoCampo(info)],
    ];
    if (r) {
      linhas.splice(3, 0, ["Registro", `${info.registro + 1} (ID ${r.produto.id}, ${r.ativo ? "ativo" : "excluído"})`]);
    }
    this.inspetor.replaceChildren();
    const lista = document.createElement("dl");
    for (const [rotulo, valor] of linhas) {
      const dt = document.createElement("dt");
      dt.textContent = rotulo;
      const dd = document.createElement("dd");
      dd.textContent = valor;
      lista.append(dt, dd);
    }
    this.inspetor.appendChild(lista);
    this.inspetor.classList.add("ativo");
  }

  limparInspetor() {
    this.fixado = null;
    if (!this.inspetor) {
      return;
    }
    this.inspetor.classList.remove("ativo");
    this.inspetor.textContent = "Passe o mouse sobre um byte (ou clique para fixar) para ver a que registro e campo ele pertence.";
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = VisualizacaoBytes;
}
