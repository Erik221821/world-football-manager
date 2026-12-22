/* Regras de cada campeonato (seção 5.4) e números da economia. Edite aqui, sem mexer no resto do código. */
(function (raiz) {
'use strict';
const oficial = raiz.WFM.Dados.LIGAS.length > 4; // com js/mundo.js, as competições têm os nomes de verdade
const MATA = { tipo: 'mata-mata', prorrogacao: true, penaltis: true, serie: 5, maxSubs: 5, amarelosSuspensao: 3 }, OITAVAS = ['Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];
const KC = raiz.WFM.COMPETICOES = {
  liga: { nome: 'Campeonato Nacional', tipo: 'pontos', desempate: false, vitoria: 3, empate: 1, maxSubs: 5, amarelosSuspensao: 3, sobem: 4, descem: 4 },
  // copa: prorrogação de 2 tempos de 15 minutos. Ida e volta (das oitavas à semifinal) e gol fora são escolhidos ao criar a carreira
  pre: { ...MATA, nome: 'Pré-temporada', curto: 'Pré-temporada', amistoso: true, fases: ['amistoso'], premio: [0, 0], amarelosSuspensao: 99 },
  copa: { ...MATA, nome: oficial ? 'Copa do Brasil' : 'Copa Nacional', doisJogos: [3, 4, 5], fases: ['1ª fase', '2ª fase', '3ª fase', ...OITAVAS], premio: [250, 12000] },
  mundial: { ...MATA, nome: 'Mundial de Clubes', fases: ['1ª fase', ...OITAVAS], premio: [4000, 60000] } // formato das carreiras antigas
};
/* Competições que só existem com as ligas do mundo.
   vagas: { posição da liga em D.LIGAS: quantos clubes }; depois: os clubes vêm logo abaixo dos que foram para a outra copa;
   grupos: quantos grupos de 4; tabelao: todos em uma tabela só; doisJogos: fases em ida e volta (a volta só existe se estiver no calendário); premio: [por fase, título] em milhares */
if (oficial) Object.assign(KC, {
  lib: { ...MATA, nome: 'CONMEBOL Libertadores', curto: 'Libertadores', fases: ['Fase de grupos', ...OITAVAS], grupos: 8, doisJogos: [1, 2, 3], vagas: { 0: 7, 10: 6 }, premio: [5000, 120000], zona: 'lib' },
  sula: { ...MATA, nome: 'CONMEBOL Sul-Americana', curto: 'Sul-Americana', fases: ['Fase de grupos', ...OITAVAS], grupos: 8, doisJogos: [1, 2, 3], vagas: { 0: 6, 10: 6 }, depois: 'lib', premio: [2000, 35000], zona: 'sula' },
  ucl: { ...MATA, nome: 'UEFA Champions League', curto: 'Champions', fases: ['Fase de liga', 'Playoffs', ...OITAVAS], tabelao: true, doisJogos: [1, 2, 3, 4], vagas: { 4: 6, 5: 5, 6: 4, 7: 4, 8: 4, 9: 2, 13: 2, 14: 1 }, premio: [40000, 150000], zona: 'lib' },
  uel: { ...MATA, nome: 'UEFA Europa League', curto: 'Europa League', fases: ['Fase de liga', 'Playoffs', ...OITAVAS], tabelao: true, doisJogos: [1, 2, 3, 4], vagas: { 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2, 13: 2, 14: 2 }, depois: 'ucl', premio: [9000, 45000], zona: 'sula' },
  conc: { ...MATA, nome: 'Concacaf Champions Cup', curto: 'Concachampions', fases: OITAVAS, doisJogos: [0, 1, 2], vagas: { 12: 8, 15: 8 }, premio: [2500, 25000], zona: 'lib' },
  afc: { ...MATA, nome: 'AFC Champions League Elite', curto: 'Champions da Ásia', fases: OITAVAS, doisJogos: [0], vagas: { 11: 5 }, premio: [5000, 50000], zona: 'lib' },
  inter: { ...MATA, nome: 'Copa Intercontinental da FIFA', curto: 'Intercontinental', fases: ['Semifinal', 'Final'], neutro: true, premio: [8000, 30000] },
  mdc: { ...MATA, nome: 'Mundial de Clubes da FIFA', curto: 'Mundial de Clubes', fases: ['Fase de grupos', ...OITAVAS], grupos: 8, neutro: true, premio: [15000, 200000] },
  cm: { ...MATA, nome: 'Copa do Mundo da FIFA', curto: 'Copa do Mundo', fases: ['Fase de grupos', '16 avos de final', ...OITAVAS], grupos: 12, neutro: true, premio: [0, 0], selecao: true }
}, Object.fromEntries([['fac', 'FA Cup', 4], ['rey', 'Copa del Rey', 5], ['cit', 'Coppa Italia', 6], ['dfb', 'DFB-Pokal', 7], ['cfr', 'Coupe de France', 8], ['tpt', 'Taça de Portugal', 9], ['car', 'Copa Argentina', 10], ['ksc', 'Copa do Rei Saudita', 11], ['uso', 'U.S. Open Cup', 12], ['knv', 'KNVB Beker', 13], ['tkp', 'Türkiye Kupası', 14]]
  .map(([id, nome, div]) => [id, { ...MATA, nome, curto: nome, nacional: div, doisJogos: [2, 3], fases: ['Fase preliminar', ...OITAVAS], premio: [1500, 20000] }])));
/* Seleções: só jogam entre si, nas datas FIFA e nos torneios do meio do ano (js/datafifa.js).
   vagasCopa: quantas vão à Copa do Mundo; conf: confederação; nacoes: grupos e, no começo do ano seguinte, semifinais e final */
if (oficial) Object.assign(KC, Object.fromEntries([['elcon', 'América do Sul', 'CONMEBOL', 6, 1], ['eleur', 'Europa', 'UEFA', 16, 6], ['elafr', 'África', 'CAF', 10, 4], ['elasi', 'Ásia', 'AFC', 9, 4], ['elcnc', 'Concacaf', 'CONCACAF', 6, 3], ['eloce', 'Oceania', 'OFC', 1, 1]]
  .map(([id, nome, conf, vagasCopa, grupos]) => [id, { ...MATA, nome: 'Eliminatórias da Copa: ' + nome, curto: 'Eliminatórias', fases: ['Classificação'], grupos, conf, vagasCopa, eliminatoria: true, selecao: true, premio: [0, 0] }])), {
  cam: { ...MATA, nome: 'CONMEBOL Copa América', curto: 'Copa América', fases: ['Fase de grupos', ...OITAVAS.slice(1)], grupos: 4, neutro: true, selecao: true, premio: [0, 0] },
  eur: { ...MATA, nome: 'UEFA Eurocopa', curto: 'Eurocopa', fases: ['Fase de grupos', ...OITAVAS], grupos: 6, neutro: true, selecao: true, premio: [0, 0] },
  can: { ...MATA, nome: 'Copa Africana de Nações', curto: 'Copa Africana', fases: ['Fase de grupos', ...OITAVAS.slice(1)], grupos: 4, neutro: true, selecao: true, premio: [0, 0] },
  asi: { ...MATA, nome: 'Copa da Ásia', curto: 'Copa da Ásia', fases: ['Fase de grupos', ...OITAVAS.slice(1)], grupos: 4, neutro: true, selecao: true, premio: [0, 0] },
  ouro: { ...MATA, nome: 'Copa Ouro da Concacaf', curto: 'Copa Ouro', fases: ['Fase de grupos', ...OITAVAS.slice(1)], grupos: 3, neutro: true, selecao: true, premio: [0, 0] },
  nlu: { ...MATA, nome: 'UEFA Liga das Nações', curto: 'Liga das Nações', fases: ['Fase de grupos', 'Semifinal', 'Final'], grupos: 6, nacoes: true, selecao: true, premio: [0, 0] },
  nlc: { ...MATA, nome: 'Liga das Nações da Concacaf', curto: 'Liga das Nações', fases: ['Fase de grupos', 'Semifinal', 'Final'], grupos: 3, nacoes: true, selecao: true, premio: [0, 0] },
  fifa: { ...MATA, nome: 'Data FIFA', curto: 'Amistosos', fases: ['Amistoso'], grupos: 1, amistoso: true, selecao: true, premio: [0, 0], amarelosSuspensao: 99 }
});
// Depois de quais rodadas da liga cada fase da copa é jogada (duas rodadas = ida e volta)
raiz.WFM.CALENDARIO = {
  completa: { unico: [[2], [6], [11], [16], [22], [28], [35]], idaVolta: [[2], [6], [11], [15, 18], [21, 24], [28, 31], [35]], nacionais: [[6], [11], [15, 18], [28, 31], [35]],
    // rodada da liga: datas das copas continentais. E = Champions e Europa League, S = Libertadores e Sul-Americana, X = Concacaf e Ásia; depois vêm a fase e a rodada (ou o jogo de ida e volta)
    continentais: { 1: 'E00', 3: 'E01 S00', 5: 'E02 S01 X00', 7: 'E03 S02 X01', 9: 'E04 S03', 12: 'E05 S04 X10', 14: 'E06 S05 X11', 17: 'E07', 20: 'E10', 21: 'E11', 23: 'E20 S10 X20', 25: 'E21 S11 X21', 26: 'E30 S20', 27: 'E31 S21', 29: 'E40 S30', 30: 'E41 S31', 33: 'E50 S40 X30', 36: 'I00', 37: 'I10' }, pausa: 19, rodadasTabelao: 8 },
  curta: { unico: [[1], [3], [5], [8], [11], [14], [17]], idaVolta: [[1], [3], [5], [6, 7], [9, 11], [13, 15], [17]], nacionais: [[3], [5], [9, 11], [13, 15], [17]],
    continentais: { 1: 'E00 S00', 2: 'E01', 4: 'E02 S01', 6: 'E03 S02 X00', 7: 'X01', 8: 'E10', 9: 'E11', 10: 'E20 S10 X10', 11: 'E21 S11 X11', 12: 'E30 S20 X20', 13: 'E31 S21 X21', 14: 'E40 S30', 15: 'E41 S31', 16: 'E50 S40 X30', 17: 'I00', 18: 'I10' }, pausa: 9, rodadasTabelao: 4 }
};
// Copa do Mundo nas temporadas 1, 5, 9... (2026, 2030, 2034) e Mundial de Clubes nas temporadas pares
raiz.WFM.ANOS = { primeiro: 2026, copaDoMundo: t => t % 4 === 1, mundialDeClubes: t => t % 2 === 0 };
// Dinheiro em milhares de reais. Cada lista é [Série A, B, C, D, Inglaterra, Espanha, Itália, Alemanha, França, Portugal, Argentina, Arábia, EUA, Holanda, Turquia, México, outros países]
raiz.WFM.ECONOMIA = {
  caixaInicial: [30000, 9000, 3200, 1500, 160000, 130000, 110000, 110000, 90000, 45000, 25000, 120000, 50000, 45000, 45000, 40000, 25000], tv: [60000, 15000, 5000, 1800, 330000, 260000, 220000, 210000, 160000, 65000, 45000, 170000, 70000, 65000, 80000, 70000, 40000], patrocinio: [14000, 4000, 1400, 600, 90000, 75000, 60000, 60000, 45000, 18000, 11000, 60000, 25000, 18000, 22000, 20000, 11000], ingresso: [.050, .035, .025, .020, .160, .120, .110, .110, .090, .060, .035, .070, .080, .080, .060, .050, .050], torcida: [33000, 13500, 6200, 3000, 46000, 42000, 38000, 42000, 32000, 20000, 30000, 18000, 24000, 22000, 24000, 27000, 22000],
  custoFixo: .35,         // parte da cota de TV gasta com a operação do clube
  salario: .2,            // folha da temporada em relação ao valor de mercado
  premioTitulo: [25000, 7000, 2500, 1200, 120000, 90000, 80000, 80000, 60000, 25000, 15000, 60000, 25000, 25000, 30000, 25000, 0], premioAcesso: [0, 4000, 1500, 700],
  obras: { gramado: [200, 600, 2000, 6000], conforto: [500, 1500, 5000, 15000], ct: [400, 1200, 4000, 12000], base: [400, 1200, 4000, 12000] }, // custo para subir do nível 1 ao 5
  assento: .4, elencoMin: 18, elencoMax: 32
};
const X = raiz.WFM.MUNDO_EXTRA, E = raiz.WFM.ECONOMIA; if (X && raiz.WFM.Dados.LIGAS.length > 17) for (const k in X.ECONOMIA) { while (E[k].length < 17) E[k].push(0); E[k].push(...X.ECONOMIA[k]); } // dinheiro das segundas divisões
if (typeof module !== 'undefined' && module.exports) module.exports = raiz.WFM.COMPETICOES;
})(typeof window !== 'undefined' ? window : globalThis);
