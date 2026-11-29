const assert = require("node:assert");
const ArquivoProdutos = require("../js/ArquivoProdutos.js");
const VisualizacaoBytes = require("../js/VisualizacaoBytes.js");

const caneta = { nome: "Caneta", descricao: "Azul", preco: 2.5, estoque: 100, dataCadastro: "10/02/2025" };
const caderno = { nome: "Caderno", descricao: "200 folhas", preco: 25.9, estoque: 30, dataCadastro: "15/03/2025" };

function mapaDe(arq) {
  return VisualizacaoBytes.mapear(arq.getBytes().length, ArquivoProdutos.TAM_CABECALHO, arq.listarRegistros());
}

const testes = {
  "todo byte do vetor recebe um registro e um campo"() {
    const arq = new ArquivoProdutos();
    arq.create(caneta);
    arq.create(caderno);
    arq.update(1, { ...caneta, nome: "Lápis" });
    arq.update(2, { ...caderno, descricao: "200 folhas, capa dura, espiral" });
    arq.delete(1);

    const mapa = mapaDe(arq);
    assert.strictEqual(mapa.length, arq.getBytes().length);
    mapa.forEach((info, i) => assert.ok(info, `byte ${i} sem classificação`));
  },

  "cabeçalho, lápide e tamanho ficam nas posições certas"() {
    const arq = new ArquivoProdutos();
    arq.create(caneta);
    const mapa = mapaDe(arq);

    assert.deepStrictEqual(mapa.slice(0, 4).map((m) => m.tipo), ["cabecalho", "cabecalho", "cabecalho", "cabecalho"]);
    assert.strictEqual(mapa[4].tipo, "lapide");
    assert.strictEqual(mapa[5].tipo, "tamanho");
    assert.strictEqual(mapa[6].tipo, "tamanho");
    assert.deepStrictEqual(mapa.slice(7, 11).map((m) => m.tipo), ["id", "id", "id", "id"]);
  },

  "campos de texto marcam os 2 bytes de prefixo"() {
    const arq = new ArquivoProdutos();
    arq.create(caneta);
    const mapa = mapaDe(arq);
    const nome = mapa.map((m, i) => ({ ...m, i })).filter((m) => m.tipo === "nome");

    assert.strictEqual(nome.length, 2 + "Caneta".length);
    assert.deepStrictEqual(nome.map((m) => m.prefixo), [true, true, false, false, false, false, false, false]);
    assert.ok(nome.every((m) => m.inicioCampo === nome[0].i && m.fimCampo === nome[0].i + nome.length));
  },

  "alteração menor deixa bytes livres no fim do registro"() {
    const arq = new ArquivoProdutos();
    arq.create(caneta);
    arq.update(1, { ...caneta, nome: "Giz" });
    const mapa = mapaDe(arq);
    const livres = mapa.filter((m) => m.tipo === "livre");

    assert.strictEqual(livres.length, "Caneta".length - "Giz".length);
    assert.strictEqual(mapa[mapa.length - 1].tipo, "livre");
  },

  "registro excluído fica marcado como inativo"() {
    const arq = new ArquivoProdutos();
    arq.create(caneta);
    arq.create(caderno);
    arq.delete(1);
    const mapa = mapaDe(arq);
    const [r1, r2] = arq.listarRegistros();

    for (let i = r1.inicio; i < r1.fim; i++) assert.strictEqual(mapa[i].ativo, false);
    for (let i = r2.inicio; i < r2.fim; i++) assert.strictEqual(mapa[i].ativo, true);
  },

  "detecta os bytes alterados entre duas versões do vetor"() {
    const arq = new ArquivoProdutos();
    arq.create(caneta);
    const antes = arq.getBytes();
    const inicio = arq.localizar(1).inicio;
    arq.delete(1);

    assert.deepStrictEqual([...VisualizacaoBytes.alterados(antes, arq.getBytes())], [inicio]);

    const antesInclusao = arq.getBytes();
    arq.create(caderno);
    const alterados = VisualizacaoBytes.alterados(antesInclusao, arq.getBytes());
    assert.ok(alterados.has(3), "cabeçalho com novo último id");
    assert.ok(alterados.has(arq.getBytes().length - 1), "bytes anexados");

    const antesCompactar = arq.getBytes();
    arq.compactar();
    assert.strictEqual(VisualizacaoBytes.alterados(antesCompactar, arq.getBytes()).size, 0, "vetor encolheu");
    assert.strictEqual(VisualizacaoBytes.alterados(null, arq.getBytes()).size, 0);
  },

  "formata bytes em hexadecimal, decimal e caractere"() {
    assert.strictEqual(VisualizacaoBytes.formatar(-1, "hex"), "FF");
    assert.strictEqual(VisualizacaoBytes.formatar(10, "hex"), "0A");
    assert.strictEqual(VisualizacaoBytes.formatar(-86, "dec"), "-86");
    assert.strictEqual(VisualizacaoBytes.formatar(67, "char"), "C");
    assert.strictEqual(VisualizacaoBytes.formatar(0, "char"), "·");
  },
};

let falhas = 0;
for (const [nome, teste] of Object.entries(testes)) {
  try {
    teste();
    console.log("ok   - " + nome);
  } catch (erro) {
    falhas++;
    console.log("FALHA - " + nome + "\n       " + erro.message);
  }
}
console.log(falhas === 0 ? "\nTodos os testes passaram" : `\n${falhas} teste(s) falharam`);
process.exitCode = falhas === 0 ? 0 : 1;
