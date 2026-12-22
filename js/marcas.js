/* MARCAS CONHECIDAS (uso pessoal): só o nome em texto, sem logotipo. Nenhuma delas patrocina ou aprova este jogo.
   Para publicar ou vender o jogo é preciso ter licença. Apagando este arquivo, entram as marcas inventadas.
   A faixa vai de 1 (clube pequeno) a 5 (gigante mundial); clube e seleção só atraem marcas da sua faixa. */
(function (raiz) {
'use strict';
raiz.WFM.MARCAS_REAIS = {
  camisa: {
    5: ['Emirates', 'Qatar Airways', 'Etihad', 'Spotify', 'Mastercard', 'Visa', 'Samsung', 'Coca-Cola', 'Jeep', 'T-Mobile'],
    4: ['Itaú', 'Santander', 'Banco do Brasil', 'Mercado Livre', 'Vivo', 'Claro', 'Amazon', 'Nubank', 'Toyota', 'Chevrolet'],
    3: ['Magazine Luiza', 'Casas Bahia', 'Assaí', 'Havan', 'Guaraná Antarctica', 'TIM', 'Cimed', 'Sadia', 'Perdigão', 'Bauducco'],
    2: ['Sicredi', 'Sicoob', 'Unimed', 'Piracanjuba', 'Ultrafarma', 'Tigre', 'Havaianas', 'Dolly', 'Itambé', 'Ypê'],
    1: []
  },
  estadio: {
    5: ['Allianz', 'Emirates', 'Spotify', 'Etihad', 'Mercedes-Benz'], 4: ['Mercado Livre', 'Santander', 'Itaú', 'Vivo', 'Claro'],
    3: ['MRV', 'Neo Química', 'Magazine Luiza', 'Assaí', 'TIM'], 2: ['Sicredi', 'Sicoob', 'Unimed', 'Tigre', 'Havan'], 1: []
  },
  selecao: {
    5: ['Nike', 'Adidas', 'Coca-Cola', 'Visa', 'Mastercard', 'Emirates'], 4: ['Puma', 'Itaú', 'Vivo', 'Guaraná Antarctica', 'Samsung', 'Qatar Airways'],
    3: ['Puma', 'Pepsi', 'Claro', 'Toyota', 'Hyundai'], 2: ['Kappa', 'Umbro', 'Pepsi', 'Hyundai'], 1: ['Umbro', 'Kappa', 'Joma']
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
