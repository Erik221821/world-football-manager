/* GRITO DA TORCIDA: o nome do jogador sobe da arquibancada depois de gol, defesa, drible, falha e troca. Só texto e canto, nada muda no jogo. */
(function (W) {
'use strict';
const WF = W.WFM, M = WF.Motor, V = WF.Visual;
const F = {
  gol: ['É {N}! É {N}!', 'Olê, olê, olê, olá! {N}! {N}!', 'Uh, é {N}! Uh, é {N}!', '{N} é matador! {N} é matador!', 'Ão, ão, ão, {N} é seleção!'], defesa: ['Não passa nada! {N}! {N}!', 'Paredão! {N}! {N}!', 'Melhor do mundo! {N}!'], drible: ['Olé! Olé! {N}!', 'Vai, {N}! Pra cima deles!', 'Que isso, {N}!'],
  entra: ['{N}! {N}! {N}!', 'Agora vai! {N}! {N}!'], falha: ['Acorda, {N}!', 'Presta atenção, {N}!', 'Capricha, {N}!'], confusao: ['Uh! Uh! Uh!', 'Respeita o nosso time!', 'Fora, juiz! Fora, juiz!'], penalti: ['Vai, {N}! Vai, {N}!', 'Eu acredito! {N}!'], vaia: ['Uuuuh! {N}! Uuuuh!']
};
// palco = onde aparece; quem = { nome, id }, time = dono da torcida que grita
function Grito(palco) {
  let el = null, ate = 0, n = 0; return (tipo, nome, time, forca) => {
    const agora = performance.now(); if (agora < ate && tipo !== 'gol') return false; ate = agora + 5200; if (el) el.remove(); const v = F[tipo] || F.entra, N = String(nome || '').split(' ').filter(x => !/^(Jr\.?|Júnior|Filho|Neto)$/.test(x)).pop().toUpperCase(), eu = el = document.createElement('div');
    eu.className = 'grito ' + tipo + (time && time.lado === 'FORA' ? ' dir' : ''); eu.style.setProperty('--g1', time ? time.cor : '#fff'); eu.style.setProperty('--gt', time ? V.contraste(time.cor) : '#10202f'); eu.textContent = '📣 ' + v[n++ % v.length].split('{N}').join(N); palco.appendChild(eu); setTimeout(() => eu.remove(), 4400);
    if (WF.Som.ligado() && WF.Musica && tipo !== 'falha' && tipo !== 'vaia') setTimeout(() => { if (eu.isConnected) WF.Musica.canto(M.hash(N, 'grito'), forca || .9); }, tipo === 'gol' ? 1500 : 250); return true;
  };
}
WF.Grito = Grito;
})(window);
