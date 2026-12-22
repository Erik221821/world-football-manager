// Uso: node testes/rodar.js   (opcional: os mesmos testes existem na tela "Testes" do jogo)
for (const f of ['motor', 'dados', 'mundo-divisoes', 'mundo', 'talento', 'mundo-tecnicos', 'selecoes', 'selecoes-mundo', 'penaltis', 'config-competicoes', 'carreira', 'copas', 'vida', 'trofeus', 'elenco', 'gestao', 'identidade', 'marcas', 'instituicao', 'vestiario', 'datafifa', 'legado', 'treinadores', 'diretoria', 'premios', 'jogador', 'empresario', 'comissao', 'craque', 'vida-jogador', 'leilao', 'goleiro', 'futsal', 'futsal-nomes', 'futsal-liga', 'mundo-aberto', 'arcade', 'auxiliar-jogo', 'arcade-rede', 'vaia', 'rede-dados', 'reprodutor', 'coreografia', 'narrador', 'calibragem', 'testes', 'cofre', 'testes-saves']) require('../js/' + f + '.js');
const r = globalThis.WFM.Testes.rodar(t => console.log(`${t.ok ? 'OK   ' : 'FALHA'} ${t.id}  ${t.nome}\n        ${t.msg} (${t.ms} ms)`));
const ruins = r.filter(t => !t.ok).length;
console.log(`\n${r.length - ruins} de ${r.length} testes passaram.`);
process.exit(ruins ? 1 : 0);
