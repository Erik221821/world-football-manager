/* TELA CHEIA: no primeiro toque, clique ou tecla o jogo ocupa a tela inteira (sem barra do navegador) e fica assim ao
   trocar de tela. No celular, durante a partida (e nas cenas 3D), tenta deitar a tela em paisagem; se o aparelho não
   deixar, segue normal. Um botão discreto no canto liga e desliga; a escolha fica guardada.
   No app Android a tela cheia é do próprio app (MainActivity); aqui só se pede a paisagem pelo plugin WFMTela (TelaPlugin.java). */
(function (raiz) {
'use strict';
if (!raiz.document) return;
const WF = raiz.WFM = raiz.WFM || {}, d = document, html = d.documentElement, CHAVE = 'wfm_telacheia';
const nativo = !!(raiz.Capacitor && raiz.Capacitor.isNativePlatform && raiz.Capacitor.isNativePlatform());
const instalado = () => !!(raiz.matchMedia && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches));
const celular = () => !!(raiz.matchMedia && matchMedia('(pointer: coarse)').matches);
const pode = () => !nativo && !!(html.requestFullscreen || html.webkitRequestFullscreen);
const cheia = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
const querer = () => { try { return localStorage.getItem(CHAVE) !== '0'; } catch (e) { return true; } };
const guardar = v => { try { localStorage.setItem(CHAVE, v ? '1' : '0'); } catch (e) { /* sem espaço: só não lembra */ } };
let emJogo = 0, botao = null, jaPediu = false;

function entrar() {
  if (!pode() || cheia()) return Promise.resolve();
  try {
    const p = html.requestFullscreen ? html.requestFullscreen({ navigationUI: 'hide' }) : html.webkitRequestFullscreen();
    return (p && p.then ? p : Promise.resolve()).then(deitar, () => {});
  } catch (e) { return Promise.resolve(); }
}
function sair() { try { const p = d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen && d.webkitExitFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* já saiu */ } }
function deitar() { // paisagem só no celular e só com uma cena de jogo aberta
  const quer = emJogo > 0 && celular();
  if (nativo) { try { const P = raiz.Capacitor.Plugins && raiz.Capacitor.Plugins.WFMTela, p = P && P.orientacao({ modo: quer ? 'paisagem' : 'livre' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* app antigo, sem a ponte */ } return; }
  const o = raiz.screen && screen.orientation; if (!o) return;
  try { if (quer && cheia()) { const p = o.lock('landscape'); if (p && p.catch) p.catch(() => {}); } else if (o.unlock) o.unlock(); } catch (e) { /* o aparelho não deixa: segue normal */ }
}
// primeiro gesto da pessoa: entra em tela cheia (no celular volta a entrar se o aparelho tirar, por exemplo no gesto de voltar)
function gesto() {
  if (!querer() || instalado() || cheia()) return;
  if (jaPediu && !celular()) return; // no computador só na primeira vez: quem apertou Esc quis sair
  jaPediu = true; entrar();
}
raiz.addEventListener('pointerdown', gesto, true); raiz.addEventListener('keydown', e => { if (!e.repeat) gesto(); }, true);

function desenharBotao() {
  if (!pode() || !d.body) return; if (!botao) {
    botao = d.createElement('button'); botao.type = 'button'; botao.className = 'bt-tela-cheia';
    botao.addEventListener('click', e => { e.stopPropagation(); if (cheia()) { guardar(false); sair(); } else { guardar(true); entrar(); } });
    d.body.appendChild(botao);
  }
  const c = cheia(); botao.textContent = c ? '🗗' : '⛶'; botao.title = c ? 'Sair da tela cheia' : 'Tela cheia'; botao.setAttribute('aria-label', botao.title); botao.hidden = emJogo > 0;
}
d.addEventListener('fullscreenchange', () => { desenharBotao(); deitar(); }); d.addEventListener('webkitfullscreenchange', desenharBotao);
if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', desenharBotao); else desenharBotao();
{ const s = d.createElement('style'); s.textContent = '.bt-tela-cheia{position:fixed;left:6px;bottom:6px;z-index:9000;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:rgba(0,0,0,.28);color:#fff;font-size:16px;line-height:30px;opacity:.38;cursor:pointer}.bt-tela-cheia:hover,.bt-tela-cheia:focus-visible{opacity:1}.bt-tela-cheia[hidden]{display:none}'; (d.head || html).appendChild(s); }

WF.TelaCheia = {
  entrar, sair, ativa: cheia, pode,
  jogo(liga) { emJogo = Math.max(0, emJogo + (liga ? 1 : -1)); deitar(); desenharBotao(); } // chamado pelo 3D ao abrir e fechar uma cena
};
})(typeof window !== 'undefined' ? window : globalThis);
