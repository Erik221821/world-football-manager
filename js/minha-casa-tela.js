/* MINHA CASA, entrevista em 3D e conversa do intervalo: as telas da carreira de jogador que usam js/casa3d.js.
   Regras em js/minha-casa.js e js/lances.js. Sem 3D, tudo continua funcionando só com texto. */
(function (W) {
'use strict';
const WF = W.WFM, K = WF.Carreira, V = WF.Visual, U = () => WF.UI, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), $ = (s, p) => (p || document).querySelector(s), $$ = (s, p) => [...(p || document).querySelectorAll(s)], din = v => K.dinheiro(v);
let cena = null, vez = 0;

function tacasDe(C) { // os títulos guardam só o nome; aqui voltam a ser a taça certa
  const de = {}; K.DIV.forEach((c, i) => { de[K.nomeDiv(i)] = c; }); for (const c of K.listaComps ? K.listaComps(C) : []) de[K.nomeComp(c)] = c; return (C.eu.temporadas || []).flatMap(x => x.tit || []).map(n => de[n] || n);
}
function casa(el) {
  const C = U().C, e = C.eu, j = K.eu(C), t = K.meuClube(C) || K.time(C, e.clube), c = K.casaEu(C), mora = K.ondeMoraEu(C), tacas = tacasDe(C), eu = ++vez, NV = ['Vazio', 'Simples', 'Bom', 'Luxo'];
  const lista = () => { const q = K.confortoEu(C), f = K.efeitoCasa(C); $('.casa3-num', el).innerHTML = `<div class="numero"><b>${q}%</b><span>conforto</span></div><div class="numero"><b>+${f.cond}</b><span>fôlego por data</span></div><div class="numero"><b>${f.moral || '-'}</b><span>ânimo mínimo</span></div><div class="numero"><b>${din(e.din)}</b><span>dinheiro livre</span></div>`;
    $('.casa3-lista', el).innerHTML = Object.entries(K.MOVEIS_EU).map(([k, x]) => { const n = c.m[k] || 0, p = n < 3 ? K.precoMovel(C, k, n + 1) : 0, prox = x[3][n]; return `<article class="${n ? 'tem' : ''}"><i aria-hidden="true">${x[0]}</i><div><b>${esc(n ? x[3][n - 1][0] : x[1])}</b><small>${n ? NV[n] : 'Você ainda não tem'} · ajuda no ${x[2] === 'Fôlego' ? 'fôlego' : 'ânimo'}</small><span class="casa3-nv" aria-label="nível ${n} de 3">${[1, 2, 3].map(i => `<u class="${i <= n ? 'on' : ''}"></u>`).join('')}</span></div>${prox ? `<button type="button" class="btn mini ${e.din >= p ? 'ouro' : ''}" data-mv="${k}" ${e.din >= p ? '' : 'disabled'}><span>${esc(prox[0])}</span><b>${din(p)}</b></button>` : '<span class="tag ouro">Completo</span>'}</article>`; }).join('');
    $$('[data-mv]', el).forEach(b => b.onclick = () => { const k = b.dataset.mv, m = K.comprarMovel(C, k); if (m) return U().avisar(m); U().salvar(); lista(); const x = K.MOVEIS_EU[k]; if (cena && cena.vivo) { cena.novo(k, c.m[k]); const r = $('.casa3', el).getBoundingClientRect(); if (r.top < 0) $('.casa3', el).scrollIntoView({ behavior: 'smooth', block: 'center' }); } U().avisar(`${x[0]} ${x[3][c.m[k] - 1][0]}: já está na sua casa.`); });
  };
  const amostra = (k, L) => L.map((x, i) => `<button type="button" data-tinta="${k}:${i}" aria-pressed="${c[k] === i}" title="${x[0]}" aria-label="${x[0]}" style="background:${x[1] || t.cor}"></button>`).join('');
  el.innerHTML = `<section class="casa3" style="--c1:${esc(t.cor)};--c2:${esc(t.cor2)}"><div class="casa3-3d"></div><header><small>Minha casa</small><b>${esc(mora.nome)}</b><span>${tacas.length ? `${tacas.length} taça${tacas.length > 1 ? 's' : ''} na estante` : 'A estante espera a primeira taça'}</span></header><div class="casa3-cores"><p>Parede ${amostra('cor', K.PAREDES_EU)}</p><p>Piso ${amostra('piso', K.PISOS_EU)}</p></div></section>
  <section class="painel"><div class="numeros casa3-num"></div><p class="pq fraco">Uma casa confortável descansa você entre os jogos. ${mora.k ? '' : 'Para ter uma sala maior e outra vista da janela, compre uma casa em <button type="button" class="nome" data-ir="loja">Compras</button>.'}</p></section>
  <section class="painel"><h2>🛋️ Móveis</h2><div class="casa3-lista"></div></section>`; lista();
  $$('[data-tinta]', el).forEach(b => b.onclick = () => { const [k, i] = b.dataset.tinta.split(':'); K.pintarCasa(C, k, +i); U().salvar(); $$(`[data-tinta^="${k}:"]`, el).forEach(x => x.setAttribute('aria-pressed', x === b)); poe(); }); $$('[data-ir]', el).forEach(b => b.onclick = () => WF.TelaJogador.hub(b.dataset.ir));
  const poe = () => { const cx = $('.casa3-3d', el); if (eu !== vez || !cx || !cx.isConnected) return; cena = WF.Casa3D ? WF.Casa3D.montar(cx, { j, t, casa: { ...c, m: { ...c.m } }, mora, tacas: tacas.slice(0, 7), opcoes: U().op }) : null; $('.casa3', el).classList.toggle('sem3d', !cena); }; WF.Carregador ? WF.Carregador.quando().then(() => setTimeout(poe, 40)) : poe();
}

// ---------- entrevista na beira do campo ----------
function entrevista(volta) { // devolve false quando não dá para abrir em 3D: a tela antiga assume
  const C = U().C, q = K.entrevistaEu(C); if (!WF.Entrevista3D || !q || document.querySelector('.assina')) return false; const t = K.time(C, C.eu.clube) || K.meuClube(C); if (!t) return false;
  const marca = t.patro && t.patro.camisa, fim = i => { if (i < 0) { C.eu.entrevista = C.eu.ult.jogo; U().salvar(); } else { const h = K.responderEntrevistaEu(C, i); U().salvar(); U().avisar('📰 ' + h); } if (volta) volta(); }; WF.Entrevista3D.abrir({ j: K.eu(C), t, q, marca, opcoes: U().op, fim }); return true;
}
// ---------- conversa do intervalo: chamada pela partida (js/arcade-tela.js) ----------
function intervalo(o) { // { J, id, cfg, pai, opcoes, fim }
  const c = WF.Intervalo && WF.Intervalo.conversa(o.J, o.id), T = o.J.travas[o.id]; if (!c || T.falou || !WF.Vestiario3D) return false; const L = T.L, t = o.cfg[L.toLowerCase()].time, a = o.J.P.get(o.id), C = U().C, tec = C && K.tecnico ? K.tecnico(C, t.id) : ''; T.falouJa = 1;
  WF.Vestiario3D.abrir({ j: a.j, t, tec: tec || 'Técnico', placar: `${o.cfg.casa.time.sigla} ${o.J.placar.CASA} x ${o.J.placar.FORA} ${o.cfg.fora.time.sigla}`, colegas: o.J.T[L].campo.filter(x => x !== a && x.slot[0] !== 'GOL').slice(0, 3).map(x => x.j), conversa: c, opcoes: o.opcoes, pai: o.pai, responder: k => WF.Intervalo.responder(o.J, o.id, k), fim: o.fim }); return true;
}
WF.CasaTela = { abas: { casa }, entrevista, intervalo, tacasDe };
})(window);
