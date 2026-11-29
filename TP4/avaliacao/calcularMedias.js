const fs = require("node:fs");
const path = require("node:path");

const AFIRMACOES = {
  A1: ["Utilidade", "Entender o armazenamento em bytes"],
  A2: ["Utilidade", "Cores identificam registros e campos"],
  A3: ["Utilidade", "Exclusão lógica x física"],
  A4: ["Utilidade", "Alteração no lugar x no fim"],
  A5: ["Utilidade", "Recomendaria a colegas"],
  A6: ["Usabilidade", "Facilidade de uso das funções"],
  A7: ["Usabilidade", "Clareza das mensagens"],
  A8: ["Usabilidade", "Intuitividade"],
  A9: ["Usabilidade", "Tarefas feitas sem ajuda"],
  A10: ["Usabilidade", "Satisfação geral"],
};

function lerRespostas(arquivo) {
  const linhas = fs.readFileSync(arquivo, "utf8").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const cabecalho = linhas[0].split(",").map((c) => c.trim());
  return linhas.slice(1).map((linha, n) => {
    const valores = linha.split(",").map((v) => v.trim());
    const resposta = {};
    cabecalho.forEach((coluna, i) => {
      if (coluna in AFIRMACOES) {
        const nota = Number(valores[i]);
        if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
          throw new Error(`Linha ${n + 2}, coluna ${coluna}: nota inválida "${valores[i]}" (use 1 a 5)`);
        }
        resposta[coluna] = nota;
      }
    });
    return resposta;
  });
}

function media(valores) {
  return valores.reduce((s, v) => s + v, 0) / valores.length;
}

function desvio(valores) {
  const m = media(valores);
  return Math.sqrt(valores.reduce((s, v) => s + (v - m) ** 2, 0) / valores.length);
}

const virgula = (n) => n.toFixed(1).replace(".", ",");

function main() {
  const arquivo = process.argv[2] || path.join(__dirname, "respostas.csv");
  const respostas = lerRespostas(arquivo);
  if (respostas.length === 0) {
    console.log(`Nenhuma resposta em ${arquivo}. Preencha uma linha por participante.`);
    return;
  }

  console.log(`Participantes: ${respostas.length}\n`);
  console.log("| Item | Dimensão | Afirmação resumida | Média | Desvio padrão |");
  console.log("|---|---|---|---|---|");
  const porDimensao = {};
  for (const [item, [dimensao, resumo]] of Object.entries(AFIRMACOES)) {
    const notas = respostas.map((r) => r[item]).filter((v) => v !== undefined);
    if (notas.length === 0) {
      continue;
    }
    (porDimensao[dimensao] ??= []).push(...notas);
    console.log(`| ${item} | ${dimensao} | ${resumo} | ${virgula(media(notas))} | ${virgula(desvio(notas))} |`);
  }

  console.log("");
  for (const [dimensao, notas] of Object.entries(porDimensao)) {
    console.log(`Média geral de ${dimensao.toLowerCase()}: ${virgula(media(notas))}`);
  }
}

main();
