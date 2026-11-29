class PersistenciaLocal {

  constructor(chave = "tp4-arquivo-produtos") {
    this.chave = chave;
  }

  salvar(bytes) {
    if (!(bytes instanceof Int8Array)) {
      throw new TypeError(
        "Os dados devem ser um Int8Array."
      );
    }

    const vetor = Array.from(bytes);

    localStorage.setItem(
      this.chave,
      JSON.stringify(vetor)
    );
  }

  carregar() {
    const dados = localStorage.getItem(this.chave);

    if (dados === null) {
      return null;
    }

    const vetor = JSON.parse(dados);

    if (!Array.isArray(vetor)) {
      throw new Error(
        "Os dados armazenados não representam um vetor de bytes."
      );
    }

    for (const valor of vetor) {
      if (
        !Number.isInteger(valor) ||
        valor < -128 ||
        valor > 127
      ) {
        throw new Error(
          "O LocalStorage contém um valor inválido."
        );
      }
    }

    return Int8Array.from(vetor);
  }

  existe() {
    return localStorage.getItem(this.chave) !== null;
  }

  limpar() {
    localStorage.removeItem(this.chave);
  }
}