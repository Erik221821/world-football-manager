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
/* Emissoras por liga ou copa. São INVENTADAS para o jogo (o jogo é público na internet: nada de nome de emissora real).
   Logotipo, cores, vinhetas e bordões de cada uma ficam em transmissao.js. A primeira da lista chega primeiro. */
(function (raiz) {
'use strict';
const GA = 'TV Grande Área', AR = 'Arena Esportes', RP = 'Resenha Play', PR = 'Prisma+', P1 = 'Pitch One', TS = 'Turbo Sports', BR_ = 'Bola na Rede', RA = 'Rádio Arquibancada TV';
const BR = [PR, GA, AR, RP], MUNDO = [GA, RP, P1, AR], FORA = [P1, TS, PR, AR];
raiz.WFM.EMISSORAS = {
  A: BR, B: [AR, TS, BR_, RP], C: [BR_, RA, AR, RP], D: [RA, RP, BR_, GA], copa: [PR, GA, AR, TS],
  ING: FORA, ESP: [P1, PR, TS, AR], ITA: [PR, P1, AR, TS], ALE: [P1, TS, AR, PR], FRA: [P1, PR, RP, AR], POR: [AR, P1, GA, BR_],
  ARG: [TS, P1, AR, GA], SAU: [P1, TS, PR, AR], EUA: [P1, PR, TS, RP], HOL: [P1, AR, TS, BR_], TUR: [P1, TS, AR, PR], MEX: [TS, P1, AR, GA],
  lib: [TS, GA, PR, AR], sula: [TS, GA, RP, AR], ucl: [PR, TS, P1, RP], uel: [RP, TS, P1, AR], mdc: MUNDO, mundial: MUNDO, inter: MUNDO, cm: [GA, RP, AR, BR_],
  elcon: [GA, AR, BR_, RP], eleur: [P1, AR, TS, GA], cam: [GA, AR, TS, P1], eur: [GA, AR, RP, P1], fifa: [GA, AR, P1, RP], nlu: [P1, AR, TS, GA],
  outros: [P1, TS, AR, BR_]
};
})(typeof window !== 'undefined' ? window : globalThis);
