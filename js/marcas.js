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
/* Emissoras conhecidas, só o nome em texto, por liga ou copa. Mesma regra das marcas: uso pessoal. A primeira da lista chega primeiro. */
(function (raiz) {
'use strict';
const BR = ['Premiere', 'Globo', 'SporTV', 'CazéTV'], MUNDO = ['CazéTV', 'Globo', 'DAZN', 'SporTV'];
raiz.WFM.EMISSORAS = {
  A: BR, B: ['SporTV', 'Premiere', 'RedeTV!', 'ESPN'], C: ['DAZN', 'Nosso Futebol', 'TV Brasil', 'SporTV'], D: ['Metrópoles', 'TV Brasil', 'SporTV', 'CazéTV'], copa: ['Prime Video', 'Globo', 'SporTV', 'Premiere'],
  ING: ['Sky Sports', 'TNT Sports', 'ESPN', 'BBC'], ESP: ['Movistar+', 'DAZN', 'ESPN', 'Gol Play'], ITA: ['DAZN', 'Sky Sport', 'ESPN', 'RAI'], ALE: ['Sky', 'DAZN', 'ZDF', 'ARD'], FRA: ['Ligue 1+', 'beIN Sports', 'TF1', 'CazéTV'], POR: ['Sport TV', 'BTV', 'RTP', 'SIC'],
  ARG: ['ESPN', 'TNT Sports', 'TyC Sports', 'TV Pública'], SAU: ['SSC', 'beIN Sports', 'DAZN', 'Thmanyah'], EUA: ['Apple TV', 'FOX Sports', 'ESPN', 'Univision'], HOL: ['ESPN', 'NOS', 'Ziggo', 'RTL'], TUR: ['beIN Sports', 'TRT Spor', 'A Spor', 'ATV'], MEX: ['TUDN', 'FOX Sports', 'ESPN', 'TV Azteca'],
  lib: ['ESPN', 'Globo', 'Paramount+', 'SporTV'], sula: ['ESPN', 'SBT', 'Paramount+', 'SporTV'], ucl: ['TNT Sports', 'SBT', 'HBO Max', 'CBS Sports'], uel: ['CazéTV', 'TNT Sports', 'Sky Sport', 'CBS Sports'], mdc: MUNDO, mundial: MUNDO, inter: MUNDO, cm: ['Globo', 'CazéTV', 'SporTV', 'SBT'],
  elcon: ['Globo', 'SporTV', 'GE TV', 'CazéTV'], eleur: ['ESPN', 'SporTV', 'Sky Sports', 'RAI'], cam: ['Globo', 'SporTV', 'TyC Sports', 'TUDN'], eur: ['Globo', 'SporTV', 'CazéTV', 'BBC'], fifa: ['Globo', 'SporTV', 'ESPN', 'CazéTV'], nlu: ['ESPN', 'SporTV', 'Sky Sports', 'TVE'],
  outros: ['ESPN', 'DAZN', 'beIN Sports', 'FOX Sports']
};
})(typeof window !== 'undefined' ? window : globalThis);
