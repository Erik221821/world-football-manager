/* TEMA: movimento dos menus (o desenho fica em css/tema.css, com a lista das classes prontas).
   Transição na troca de tela, números que sobem (data-sobe), marca do toque e o cartão de recompensa.
   Só observa o que as telas já fazem: nenhuma precisa chamar nada. Quem pede menos movimento no aparelho não vê animação. */
(function (W) {
'use strict';
const d = W.document; if (!d) return;
const mq = W.matchMedia ? W.matchMedia('(prefers-reduced-motion:reduce)') : { matches: false }, reduzido = () => !!mq.matches;

// ---------- números que sobem ----------
const alvoDe = el => { const m = /-?\d+(?:[.,]\d+)?/.exec(el.dataset.sobe || ''); return m ? { v: +m[0].replace(',', '.'), casas: (m[0].split(/[.,]/)[1] || '').length } : null; };
function sobe(el) { // o texto final já está escrito: se algo falhar no meio, volta para ele
  if (el.wfSubiu) return; el.wfSubiu = 1; const a = alvoDe(el); if (!a || reduzido()) return;
  const fim = el.textContent, de = +(el.dataset.de || 0), sufixo = fim.replace(/^[\s\d.,-]+/, ''), t0 = W.performance.now(), dura = Math.min(1100, 450 + Math.abs(a.v - de) * 9);
  const passo = t => { if (!el.isConnected) return; const k = Math.max(0, Math.min(1, (t - t0) / dura)), q = 1 - Math.pow(1 - k, 3); if (k >= 1) { el.textContent = fim; return; } el.textContent = (de + (a.v - de) * q).toFixed(a.casas).replace('.', ',') + sufixo; W.requestAnimationFrame(passo); };
  W.requestAnimationFrame(passo);
}
const animar = raiz => { if (raiz) raiz.querySelectorAll('[data-sobe]').forEach(sobe); };

// ---------- conquista nova da carreira de jogador vira cartão de recompensa ----------
const vistas = new WeakMap();
function conferir() {
  try { const WF = W.WFM, C = WF.UI && WF.UI.C, K = WF.Carreira; if (!C || !C.eu || !K.conquistasEu || d.querySelector('.arcade')) return;
    const feitas = K.conquistasEu(C).filter(q => q.ano), v = vistas.get(C); vistas.set(C, new Set(feitas.map(q => q.id))); if (!v) return; // ao abrir a carreira só anota
    feitas.filter(q => !v.has(q.id)).slice(0, 3).forEach(q => premio({ ico: q.ico, selo: 'Conquista da carreira', titulo: q.nome, texto: `+${q.premio} impulso${q.premio > 1 ? 's' : ''} para as partidas`, raro: q.premio > 2 ? 'lenda' : q.premio > 1 ? 'elite' : 'ouro' }));
  } catch (e) { /* sem conquistas nesta carreira */ }
}

// ---------- troca de tela ----------
let antes = '', abriu = 0;
function trocou(app) { // a mesma tela redesenhada (comprar, trocar jogador) não pisca
  conferir();
  if (!abriu && app.querySelector('main.inicio')) { abriu = 1; if (!reduzido()) d.documentElement.classList.add('wf-abre'); setTimeout(() => d.documentElement.classList.remove('wf-abre'), 1100); } else if (abriu === 1) { abriu = 2; d.documentElement.classList.remove('wf-abre'); } // a entrada do menu passa só uma vez
  const m = app.querySelector('main'); if (!m) { antes = ''; animar(app); return; }
  const aba = [...app.querySelectorAll('.topo [aria-selected=true]')].map(x => x.textContent).join('|'), t = app.querySelector('.topo strong'), agora = m.className + '|' + (t ? t.textContent : '') + '|' + aba;
  if (agora !== antes) animar(app); else app.querySelectorAll('[data-sobe]').forEach(el => { if (el.dataset.de) sobe(el); else el.wfSubiu = 1; }); // redesenhou a mesma tela: só sobe o que diz de onde veio (data-de)
  if (agora !== antes && !reduzido() && m.animate) m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  antes = agora;
}

// ---------- marca do toque: um só elemento, reaproveitado; fica fora da partida e do mundo aberto ----------
let marca = null; const SERVE = 'button,.btn,select,summary,label.campo.caixa,[role=button],[role=tab]', FORA = '.arcade:not(:has(.arc-menu:not([hidden]))),.ma,.ma-tela,canvas';
function tocou(e) {
  if (reduzido() || !e.target.closest || !e.target.closest(SERVE) || e.target.closest(FORA)) return;
  if (!marca) { marca = d.createElement('div'); marca.className = 'wf-toque'; marca.setAttribute('aria-hidden', 'true'); d.body.appendChild(marca); }
  if (!marca.animate) return; marca.style.left = e.clientX + 'px'; marca.style.top = e.clientY + 'px';
  marca.animate([{ opacity: .55, transform: 'translate(-50%,-50%) scale(.2)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 380, easing: 'ease-out' });
}

// ---------- recompensa ----------
const fila = []; let naTela = false;
function premio(o) { if (!o || !o.titulo) return; fila.push(o); if (!naTela) proximo(); }
function proximo() {
  const o = fila.shift(); if (!o) { naTela = false; return; } naTela = true;
  const b = d.createElement('button'); b.type = 'button'; b.className = 'wf-premio ' + (/^(bronze|prata|ouro|elite|lenda)$/.test(o.raro || '') ? o.raro : 'ouro'); b.setAttribute('role', 'status'); b.tabIndex = -1;
  for (const [tag, txt] of [['i', o.ico || '🏅'], ['small', o.selo || 'Recompensa'], ['b', o.titulo], ['span', o.texto || '']]) { const x = d.createElement(tag); x.textContent = txt; b.appendChild(x); }
  let saiu = false; const sair = () => { if (saiu) return; saiu = true; b.classList.remove('on'); setTimeout(() => { b.remove(); proximo(); }, reduzido() ? 0 : 320); };
  b.onclick = sair; d.body.appendChild(b); void b.offsetWidth; b.classList.add('on'); setTimeout(sair, o.tempo || 3400);
}

const liga = () => {
  const app = d.getElementById('app'), modal = d.getElementById('modal'); if (!app || !W.MutationObserver) return;
  new W.MutationObserver(() => trocou(app)).observe(app, { childList: true }); if (modal) new W.MutationObserver(() => animar(modal)).observe(modal, { childList: true });
  d.addEventListener('pointerdown', tocou, { passive: true }); d.addEventListener('touchstart', () => {}, { passive: true }); // no iPhone, :active só responde com um ouvinte de toque
};
W.WFM = W.WFM || {}; W.WFM.Tema = { animar, premio, reduzido };
liga();
})(window);
