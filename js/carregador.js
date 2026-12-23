/* CARREGADOR: o 3D (Three.js, bonecos, animações, texturas, modelos, mundo aberto, futsal) pesa mais da metade do jogo.
   Para o menu abrir rápido, esses arquivos ficam no index.html como <script type="text/x-depois"> (o navegador não lê)
   e entram aqui, um depois do outro e na mesma ordem, logo depois que o resto do jogo carregou. Funciona também abrindo
   o index.html direto do computador (file://): é só um <script src> criado na hora, sem fetch.
   Se a pessoa tocar num botão antes do 3D terminar de chegar, o toque espera um instante e acontece quando ele chega.
   Para pôr um arquivo novo que depende do 3D: no index.html, junto dos outros, com type="text/x-depois". */
(function (raiz) {
'use strict';
const d = raiz.document, WF = raiz.WFM = raiz.WFM || {};
const lista = [...d.querySelectorAll('script[type="text/x-depois"]')].map(s => s.getAttribute('src')).filter(Boolean);
let pronto = !lista.length, avisoEl = null, pendente = null;
const ok = [];
const promessa = new Promise(fim => { if (pronto) return fim(); ok.push(fim); });

function terminou() {
  pronto = true; WF.Carregador.pronto = true; d.documentElement.classList.remove('carregando-3d');
  d.removeEventListener('click', segurar, true); if (avisoEl) avisoEl.remove();
  ok.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } });
  // o menu inicial que já estava na tela foi montado sem o 3D (falta o botão do mundo aberto): monta de novo
  try { const U = WF.UI; if (!pendente && U && U.inicio && d.querySelector('#app main.inicio') && !d.querySelector('#app [data-a="mundo"]') && WF.MundoAberto && WF.MundoAberto.menu) U.inicio(); } catch (e) { /* fica como está */ }
  if (pendente) { const el = pendente; pendente = null; if (el.isConnected) el.click(); }
}
function segurar(e) { // toque em botão antes do 3D chegar: espera e repete o toque
  if (pronto || !e.isTrusted) return; const el = e.target && e.target.closest && e.target.closest('button,a,[data-a],[data-h],[data-go],[role=button]'); if (!el || el.closest('.bt-tela-cheia')) return;
  e.preventDefault(); e.stopImmediatePropagation(); pendente = el;
  if (!avisoEl) { avisoEl = d.createElement('div'); avisoEl.className = 'carregando-3d-aviso'; avisoEl.setAttribute('role', 'status'); avisoEl.textContent = 'Preparando o estádio…'; avisoEl.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;background:rgba(0,0,0,.78);color:#fff;padding:8px 16px;border-radius:20px;font:600 14px system-ui,sans-serif;pointer-events:none'; d.body.appendChild(avisoEl); }
}
function carregarTodos() { // async = false: chegam ao mesmo tempo e rodam na ordem da lista
  let falta = lista.length; const um = () => { if (--falta === 0) terminou(); };
  for (const src of lista) { const s = d.createElement('script'); s.src = src; s.async = false; s.onload = um; s.onerror = () => { console.warn('Não carregou:', src); um(); }; d.head.appendChild(s); }
}

WF.Carregador = { pronto, quando: () => promessa, lista };
if (!pronto) { d.documentElement.classList.add('carregando-3d'); d.addEventListener('click', segurar, true);
  // começa quando o menu já apareceu (o app.js monta a primeira tela depois de ler escudos e saves), para não atrasá-lo
  const app = d.getElementById('app'); let foi = false; const vai = () => { if (foi) return; foi = true; ob.disconnect(); clearTimeout(rel); setTimeout(carregarTodos, 30); };
  const ob = new MutationObserver(() => { if (app.children.length) raiz.requestAnimationFrame(vai); }), rel = setTimeout(vai, 900);
  if (app) { ob.observe(app, { childList: true }); if (app.children.length) vai(); } else vai(); }
})(window);
