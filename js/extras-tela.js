/* TELAS NOVAS DA CARREIRA DE JOGADOR: Armário (acessórios e impulsos), Conquistas e rival, e os avisos do Início
   (tratamento de lesão, noite de gala e decisões do empresário). As regras ficam em acessorios.js, impulsos.js,
   vida-extras.js e empresario.js; aqui só tem tela. O hub (jogador-tela.js) chama WFM.ExtrasTela. */
(function (W) {
'use strict';
const WF = W.WFM, { Motor: M, Carreira: K } = WF, U = () => WF.UI, T = () => WF.TelaJogador, AC = () => W.Acessorios, IM = () => W.Impulsos;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const $$ = (s, p) => [...(p || document.getElementById('app')).querySelectorAll(s)];
const din = v => K.dinheiro(v), vg = n => String(n).replace('.', ',');
const de = (aba, msg) => { U().salvar(); const y = window.scrollY; T().hub(aba); window.scrollTo(0, y); if (msg) U().avisar(msg); };
const cor = c => `<i class="ac-cor" style="background:${esc(c)}" aria-hidden="true"></i>`;

// ---------- armário: acessórios e impulsos ----------
function armario(el) {
  const C = U().C, e = C.eu, A = AC(), I = IM(); if (!A || !I) { el.innerHTML = '<p class="fraco">Armário indisponível.</p>'; return; }
  const usa = {}; A.equipados(C).forEach(x => { usa[x.tipo] = x.id; }); const b = A.base();
  const slot = ([tipo, [ico, nome]]) => { const x = usa[tipo] && A.item(usa[tipo]); return `<div class="ac-slot ${x ? 'cheio' : ''}">${x ? LT.figura(x.id, ico) : `<span aria-hidden="true">${ico}</span>`}<small>${esc(nome)}</small>${x ? `<b>${cor(x.cor)} ${esc(x.nome)}</b><small class="pos">${esc(A.bonusTxt(x))}</small>${LT.conservacao(x.id)}<button class="btn mini" data-tirar="${tipo}">Tirar</button>` : '<b class="fraco">Vazio</b>'}</div>`; };
  const LT = WF.LojaTela, card = x => LT.cartao(x.id); if (A.juntarLoja) A.juntarLoja(C);
  const imp = x => { const n = I.qtd(x.id), p = I.preco(x.id, b); return `<div class="${n ? 'tem' : ''}"><span aria-hidden="true">${x.icone}</span><b>${esc(x.nome)}</b><small>${esc(x.desc)}</small><small class="pos">${esc(I.efeitoTxt(x.id))}</small><i class="tag ${n ? 'certo' : ''}">Você tem ${n}</i><button class="btn mini ${e.din >= p ? 'ouro' : ''}" data-imp="${x.id}" ${e.din >= p ? '' : 'disabled'}>Comprar ${din(p)}</button></div>`; };
  el.innerHTML = `<section class="painel"><h2>🧥 O que você está usando</h2><p class="pq fraco">Um de cada tipo. Equipado, o acessório dá um bônus pequeno na qualidade. Fama, torcida e seguidores entram na primeira vez que você usa.</p><div class="ac-slots">${Object.entries(A.TIPOS).map(slot).join('')}</div></section>
  <section class="painel"><h2>🛍️ Acessórios</h2><p class="pq fraco">Também vendem nas lojas do mundo aberto (esportes, joalheria, relojoaria e grife).</p>${Object.entries(A.TIPOS).map(([tipo, [ico, nome]]) => `<h3 class="ac-tit">${ico} ${esc(nome)}</h3><div class="vts">${A.catalogo.filter(x => x.tipo === tipo && (tipo !== 'chuteira' || A.tem(x.id, C))).map(card).join('') || '<p class="fraco">Nenhuma ainda.</p>'}</div>${tipo === 'chuteira' ? '<p><button type="button" class="btn mini ouro" data-irloja>👟 Ver todas as chuteiras na loja</button></p>' : ''}`).join('')}</section>
  <section class="painel"><h2>⚡ Impulsos para as partidas <span class="tag ouro">${I.total()} guardados</span></h2><p class="pq fraco">1. Compre aqui ou ganhe cumprindo desafios, metas e conquistas. 2. Na partida, toque no impulso para usar. 3. Ele ajuda por alguns minutos de jogo e acaba.</p><div class="compras">${I.catalogo.map(imp).join('')}</div></section>`;
  $$('[data-tirar]', el).forEach(bt => bt.onclick = () => { A.desequipar(bt.dataset.tirar, C); de('armario', 'Acessório guardado no armário.'); });
  LT.ligar(el, () => de('armario')); const il = el.querySelector('[data-irloja]'); if (il) il.onclick = () => { LT.ver('chuteira'); WF.TelaJogador.hub('loja'); };
  $$('[data-imp]', el).forEach(bt => bt.onclick = () => { const id = bt.dataset.imp, p = I.preco(id, A.base()); if (e.din < p) return U().avisar(`Faltam ${din(p - e.din)}.`); e.din -= p; I.dar(id, 1); de('armario', `${I.item(id).icone} ${I.item(id).nome}: agora você tem ${I.qtd(id)}.`); });
}

// ---------- conquistas e rival ----------
function conquistas(el) {
  const C = U().C, x = K.extraEu(C), rv = K.rivalEu(C), cq = K.conquistasEu(C), feitas = cq.filter(q => q.ano).length;
  const linha = (n, a, b, maior) => { const m = maior === false ? a < b : a > b, p = maior === false ? b < a : b > a; return `<tr><td class="n ${m ? 'pos' : ''}"><b>${a}</b></td><th>${n}</th><td class="n ${p ? 'neg' : ''}"><b>${b}</b></td></tr>`; };
  el.innerHTML = `<section class="painel"><h2>⚔️ Seu rival na temporada</h2>${rv ? `<p class="pq">A imprensa compara você com <b>${esc(rv.nome)}</b>${rv.clube ? `, do ${esc(rv.clube.nome)}` : ''}. Quem terminar na frente ganha fama e torcida. Quando os times se enfrentam, vale o duelo particular.</p>
    <table class="vj-tab ac-duelo"><thead><tr><th class="n">Você</th><th></th><th class="n">${esc(rv.nome.split(' ').pop())}</th></tr></thead><tbody>${linha('Gols', rv.eu.gols, rv.ele.gols)}${linha('Assistências', rv.eu.assist, rv.ele.assist)}${linha('Nota média', vg(rv.eu.nota || 0), vg(rv.ele.nota || 0))}${linha('Jogos', rv.eu.jogos, rv.ele.jogos)}</tbody></table>
    <p class="pq">Duelos diretos: <b>${rv.d[0]}</b> vitórias · <b>${rv.d[1]}</b> empates · <b>${rv.d[2]}</b> derrotas</p><p class="${rv.frente >= 0 ? 'pos' : 'neg'}"><b>${rv.frente >= 0 ? '😎 Você está na frente.' : '😬 Ele está na frente. Hora de reagir!'}</b></p>` : '<p class="fraco">O rival da temporada aparece na próxima data.</p>'}</section>
  <section class="painel"><h2>🏅 Conquistas da carreira <span class="tag ouro">${feitas} de ${cq.length}</span></h2><p class="pq fraco">Cada conquista dá impulsos de presente para usar nas partidas.</p><div class="ac-conq">${cq.map(q => `<div class="${q.ano ? 'feita' : 'trava'}"><span aria-hidden="true">${q.ano ? q.ico : '🔒'}</span><b>${esc(q.nome)}</b><small>${esc(q.txt)}</small><small>${q.ano ? `✔ ${q.ano}` : `🎁 ${q.premio} impulso${q.premio > 1 ? 's' : ''}`}</small></div>`).join('')}</div></section>
  ${x.rivHist.length ? `<section class="painel"><h2>📜 Rivais de outros anos</h2><div class="rolar"><table class="lista vj-tab"><thead><tr><th>Ano</th><th>Rival</th><th class="n">Você (gols/assist.)</th><th class="n">Ele</th><th>Resultado</th></tr></thead><tbody>${x.rivHist.map(h => `<tr><td>${h.ano}</td><td>${esc(h.nome)}</td><td class="n">${h.eu[0]} / ${h.eu[1]}</td><td class="n">${h.ele[0]} / ${h.ele[1]}</td><td class="${h.ven ? 'pos' : 'neg'}">${h.ven ? '🏆 Você venceu' : '😤 Ele venceu'}</td></tr>`).join('')}</tbody></table></div></section>` : ''}`;
}

// ---------- no Início: lesão, gala e empresário ----------
function blocos(C) {
  const v = [], tr = K.tratamentoEu && K.tratamentoEu(C), g = K.galaEu && K.galaEu(C), ag = K.agenteEvento && K.agenteEvento(C);
  if (g) v.push(`<section class="painel recado ac-gala"><h2>🏆 Noite de gala ${g.ano}</h2><p>Você subiu ao palco para receber: <b>${g.pr.map(esc).join(', ')}</b>. O teatro está lotado e o microfone é seu. O que você vai dizer?</p><div class="vj-ops">${K.DISCURSOS_GALA.map((d, i) => `<button type="button" class="vj-op" data-gala="${i}"><b>${esc(d[0])}</b><span>“${esc(d[1])}”</span></button>`).join('')}</div></section>`);
  if (tr) v.push(`<section class="painel recado"><h2>🩹 Você está machucado</h2><p>Pelo tratamento normal, você volta em <b>${tr.jogos} jogos</b>. Escolha como tratar:</p><div class="vj-ops">${tr.ops.map(o => `<button type="button" class="vj-op" data-trat="${o.k}"><b>${o.ico} ${esc(o.nome)}${o.v ? ` · ${din(o.v)}` : ' · grátis'}</b><span>${esc(o.txt)}</span><small>${o.k === 'infiltra' ? 'Joga já · 40% de chance de piorar' : `Volta em ${o.volta} jogo${o.volta > 1 ? 's' : ''}`}</small></button>`).join('')}</div></section>`);
  if (ag) v.push(cartaoAgente(ag));
  const D = WF.Desgaste, cd = D ? D.cuidar(C).slice(0, 3) : []; if (cd.length && WF.LojaTela) v.push(`<section class="painel"><h2>🔧 Está acabando</h2><p class="pq fraco">Gasto, ajuda menos. Em 0% para de ajudar até você consertar ou trocar.</p><div class="dg-lista">${cd.map(id => { const i = D.info(id); return `<div><b>${i.ico} ${esc(i.nome)}</b>${WF.LojaTela.conservacao(id)}</div>`; }).join('')}</div></section>`);
  return v.join('');
}
const cartaoAgente = ag => `<section class="painel recado"><h2>${ag.ico} ${esc(ag.tit)}</h2><p>${esc(ag.txt)}</p><div class="vj-ops">${ag.ops.map((o, i) => `<button type="button" class="vj-op" data-agev="${i}"><b>${esc(o[0])}</b><span>${esc(o[1])}</span></button>`).join('')}</div></section>`;
function ligar(el, aba) {
  const C = U().C;
  $$('[data-gala]', el).forEach(bt => bt.onclick = () => de(aba, K.discursoGala(C, +bt.dataset.gala)));
  $$('[data-trat]', el).forEach(bt => bt.onclick = () => de(aba, K.tratarEu(C, bt.dataset.trat)));
  if (WF.LojaTela) WF.LojaTela.ligarCuidados(el, () => de(aba));
  $$('[data-agev]', el).forEach(bt => bt.onclick = () => de(aba, K.responderAgente(C, +bt.dataset.agev)));
}
function depois(aba, el) {
  const C = U().C; if (!C || !C.eu || !el || C.fim && aba !== 'inicio') return;
  if (aba === 'inicio') { const h = blocos(C); if (h) { const h3 = el.querySelector('.hub3d'); (h3 || el).insertAdjacentHTML(h3 ? 'afterend' : 'afterbegin', `<div class="ac-blocos">${h}</div>`); ligar(h3 ? h3.nextElementSibling : el.firstElementChild, 'inicio'); } }
  if (WF.Desgaste) { const v = WF.Desgaste.avisos(C); if (v.length) { U().salvar(); v.forEach((t, i) => setTimeout(() => { if (U().C === C) U().avisar(t); }, 400 + i * 3400)); } } // novidade na loja e coisa no fim, uma frase de cada vez
}
function alerta(C) { try { return (K.tratamentoEu(C) ? 1 : 0) + (K.galaEu(C) ? 1 : 0); } catch (e) { return 0; } }

WF.ExtrasTela = { abas: { armario, conquistas }, depois, alerta, cartaoAgente, ligar };
})(window);
