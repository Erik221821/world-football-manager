/* MARCAS DOS PATROCÍNIOS: todas INVENTADAS para o jogo (o jogo é público na internet: nada de nome de empresa real).
   A faixa vai de 1 (clube pequeno) a 5 (gigante mundial); clube e seleção só atraem marcas da sua faixa.
   Nomes com até 16 letras, para caberem na camisa. Contrato de save antigo com marca fora desta lista troca sozinho (instituicao.js). */
(function (raiz) {
'use strict';
raiz.WFM.MARCAS = {
  camisa: {
    5: ['Aero Escanteio', 'Aéreas Voleio', 'Banco Camisa Dez', 'Cartão Craque', 'Som da Galera', 'Fone Drible', 'Refri Golaço', 'Motor Arrancada', 'Eletro Replay', 'Nuvem Artilheira'],
    4: ['Banco Meio-Campo', 'Banco Tabelinha', 'Loja Contragolpe', 'Fone Cobertura', 'Fone Passe Longo', 'Auto Ponteiro', 'Compra Num Toque', 'Conta Goleada', 'Picape Zagueiro', 'Frete Rapidinho'],
    3: ['Casas da Torcida', 'Bola Cheia Lojas', 'Atacado Apito', 'Lojas Trivela', 'Guaraná Bicuda', 'Fone Bandeirinha', 'Pílula do Fôlego', 'Carnes Boi Bom', 'Massas Nonna Gol', 'Bolos Intervalo'],
    2: ['Crédito Várzea', 'Coop Gramado', 'Saúde Titular', 'Leite Vaca Boa', 'Farma Massagista', 'Tubos Chapéu', 'Chinelo Moleque', 'Refri do Bairro', 'Queijo Caneta', 'Sabão Jogo Limpo'],
    1: ['Banco Pitanga', 'Seguros Muralha', 'Café da Várzea', 'Guaraná do Craque', 'Mercado Boa Praça', 'Tintas Cor da Vila', 'Rede Vaga-lume', 'Móveis Jatobá', 'Viação Estrela do Vale', 'Biscoitos Dona Zefa']
  },
  estadio: {
    5: ['Seguro Travessão', 'Aero Escanteio', 'Som da Galera', 'Aéreas Voleio', 'Motor Arrancada'], 4: ['Loja Contragolpe', 'Banco Tabelinha', 'Banco Meio-Campo', 'Fone Cobertura', 'Fone Passe Longo'],
    3: ['Obras Alambrado', 'Pílula do Fôlego', 'Casas da Torcida', 'Atacado Apito', 'Fone Bandeirinha'], 2: ['Crédito Várzea', 'Coop Gramado', 'Saúde Titular', 'Tubos Chapéu', 'Lojas Trivela'],
    1: ['Construtora Arco Forte', 'Cimento Rochedo', 'Energia Girassol', 'Banco Pitanga', 'Rede Vaga-lume', 'Chuteiras Raio', 'Seguros Muralha', 'Água Serra Clara']
  },
  selecao: {
    5: ['Raio Sports', 'Titã', 'Refri Golaço', 'Cartão Craque', 'Banco Camisa Dez', 'Aero Escanteio'], 4: ['Onça Preta', 'Banco Meio-Campo', 'Fone Cobertura', 'Guaraná Bicuda', 'Eletro Replay', 'Aéreas Voleio'],
    3: ['Onça Preta', 'Refri do Bairro', 'Fone Passe Longo', 'Auto Ponteiro', 'Picape Zagueiro'], 2: ['Norte Sul', 'Pulso', 'Refri do Bairro', 'Picape Zagueiro'], 1: ['Pulso', 'Norte Sul', 'Veloz']
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
/* Emissoras por liga ou copa, como na vida real: cada campeonato tem o seu pacote de canais (aberta, cabo, streaming...).
   São TODAS INVENTADAS para o jogo (o jogo é público na internet: nada de nome, logotipo ou vinheta de emissora real).
   Logotipo, cores, idioma, vinhetas e bordões de cada uma ficam em transmissao.js. No automático, cada jogo sorteia um canal
   do pacote; clássico e final vão para o canal premium do pacote, se houver. */
(function (raiz) {
'use strict';
const GA = 'TV Grande Área', AR = 'Arena Esportes', RP = 'Resenha Play', PR = 'Prisma+', P1 = 'Pitch One', TS = 'Turbo Sports', BR_ = 'Bola na Rede', RA = 'Rádio Arquibancada TV',
  TE = 'TV Terrão', PL = 'Planeta Bola', CO = 'Cóndor Deportes', JA = 'Jaguar Fútbol', RB = 'Redbrick Sports', TL = 'Touchline+', GR = 'La Grada TV', CU = 'Curva Uno', FL = 'Flutlicht Sport', BA = 'Ballon Rond TV', BC = 'Bancada TV', TR = 'Tribün Spor';
const MUNDO = [PL, RP, PR];
raiz.WFM.EMISSORAS = {
  // Brasil: aberta e streamer dividem a Série A; o premium fica com os jogos grandes
  A: [GA, RP, PR, AR], B: [AR, RP, BR_], C: [BR_, RA, TE], D: [TE, RA], copa: [PR, GA, TS],
  // ligas de fora: canais do próprio país, falando a língua de lá
  ING: [TL, RB, P1], CHP: [RB, P1], fac: [RB, TL],
  ESP: [GR, PR, P1], SEG: [GR], rey: [GR, P1],
  ITA: [CU, PR, P1], SBI: [CU], cit: [CU],
  ALE: [FL, P1, TL], ZWE: [FL], dfb: [FL, P1],
  FRA: [BA, P1], LDX: [BA], cfr: [BA],
  POR: [BC, AR], PSE: [BC], tpt: [BC, AR],
  ARG: [CO, TS], PNA: [CO], car: [CO],
  SAU: [P1, TL, TS], ksc: [P1],
  EUA: [TL, JA, P1], uso: [TL, JA],
  MEX: [JA, TS],
  HOL: [P1, TL], EER: [P1], knv: [P1],
  TUR: [TR, P1], BIR: [TR], tkp: [TR],
  // copas continentais e mundiais
  lib: [PR, GA, CO, TS], sula: [TS, RP, CO], ucl: [PR, TL, P1], uel: [TL, RP, TS], conc: [JA, TL], afc: [P1, TS],
  mdc: MUNDO, mundial: MUNDO, inter: MUNDO, cm: [GA, PL, RP],
  // seleções
  elcon: [GA, AR, CO], eleur: [P1, TL], elafr: [P1, PL], elasi: [P1], elcnc: [JA, TL], eloce: [P1],
  cam: [GA, PL, CO], eur: [PL, P1, TL], can: [P1, PL], asi: [P1, PL], ouro: [JA, TL], nlu: [P1, TL], nlc: [JA, P1], fifa: [GA, PL, AR],
  pre: [RP, BR_], amistoso: [RP, GA, AR], CNV: [P1, TS], outros: [P1, TS, AR]
};
})(typeof window !== 'undefined' ? window : globalThis);
