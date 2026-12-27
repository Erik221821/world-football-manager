/* PARTIDA NA HORA ENTRE QUEM ESTÁ NA SALA, sem precisar de carreira: desafio com um toque, revanche, todos no mesmo jogo e os jogos da
   Copa entre amigos jogados de verdade. A conexão e o jogo em vários aparelhos são de rede.js (WFM.Rede.api.avulsa); aqui ficam os convites,
   a tela do fim e a revanche. O placar de cada dupla fica guardado em cada aparelho (amigos.js). */
(function (W) {
'use strict';
const WF = W.WFM, A = WF.Amigos, T = () => WF.AmigosTela, U = () => WF.UI, N = () => WF.Rede && WF.Rede.api, CA = () => WF.CopaAmigos, RC = () => WF.RedeCopa;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), $ = s => document.querySelector(s), novo = () => 'x' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), sorte = () => Math.floor(Math.random() * 4294967295), EQ = v => A.EQ[v] ? v : 'livre';
let pedido = null, fim = null, chamado = null; // pedido = convite que mandei; fim = última partida na tela; chamado = convite que recebi
const outros = () => { const a = N(); return a ? a.gente.filter(g => g.id !== a.eu) : []; }, meuTime = () => { const t = A.op().ta; return CA().time(t) ? t : CA().clubes(12)[0].id; }, outroTime = t => CA().clubes(12).find(c => c.id !== t).id;
const nome = () => N().nome, unico = (n, m) => A.id(n) === A.id(m) ? m + ' 2' : m; // duas pessoas com o mesmo nome na sala

// ---------- painel da sala ----------
function painel() {
  const a = N(), v = outros(), op = A.op(); if (!v.length) return a.mestre ? '<section class="wf-painel am-sala"><h2 class="wf-titulo"><small>Jogar agora</small>Falta o seu amigo</h2><p>Mande o link ou o código. Quando ele entrar, dá para desafiar com um toque, sem criar carreira.</p></section>' : '';
  return `<section class="wf-painel brilho am-sala" id="x1Painel"><h2 class="wf-titulo"><small>Jogar agora</small>Desafie com um toque</h2><div class="am-lados um"><div>${T().campoTime('a', meuTime())}</div></div>${T().campoEq(op.eq)}<ul class="wf-lista">${v.map(g => { const c = A.confronto(nome(), g.nome); return `<li><i>⚽</i><span><b>${esc(g.nome)}</b><small>${c.j ? `${c.va} x ${c.vb} no geral` : 'Primeiro duelo'}</small></span><button class="btn ${v.length === 1 ? 'ouro' : ''}" data-x1="${esc(g.id)}">Desafiar</button></li>`; }).join('')}</ul>${v.length > 1 ? '<button class="btn" id="x1Todos">👥 Todos na mesma partida</button>' : ''}<p class="fraco am-peq">Um contra um, cada um no seu aparelho. Empate vai para os pênaltis.</p></section>`;
}
function ligar() {
  recados(); const p = $('#x1Painel'); if (!p) return; T().ligaTimes(p, () => A.guardaOp({ ta: $('#x1Painel [data-t=a]').value })); T().ligaEq(p, (k, v) => A.guardaOp({ eq: v })); p.querySelectorAll('[data-x1]').forEach(b => { b.onclick = () => desafiar(b.dataset.x1); }); const t = $('#x1Todos'); if (t) t.onclick = todos;
}

// ---------- convite ----------
function manda(de, x) { pedido = { ...x, de, t: Date.now() }; N().envia(de, { t: 'x1', ...x }); clearTimeout(manda.t); manda.t = setTimeout(() => { if (pedido && pedido.id === x.id) { N().envia(de, { t: 'x1sai', id: x.id }); pedido = null; U().avisar('O convite não foi respondido.'); sala(); } }, 45000); }
function sala() { const C = N().carreira; if (N().emJogo) return; if (C && WF.Rede.estado.est[N().eu] && WF.Rede.estado.est[N().eu].h !== null) U().hub(); else WF.Rede.tela(); }
const espera = (t, s, cancela) => { U().tela(U().cabecalho('⚽ Partida na sala', 'Cancelar') + `<main class="pagina am"><section class="wf-painel brilho am-vez"><h2 class="wf-titulo"><small>No vestiário</small>${esc(t)}</h2><p>${s}</p><div id="x1Lista"></div></section></main>`); U().aoVoltar(cancela); };
function livre() { const a = N(); if (a.emJogo || a.girando) { U().avisar('Espere a partida ou a rodada de agora acabar.'); return false; } return true; }
function desafiar(de) { if (!livre()) return; const x = { id: novo(), ta: meuTime(), eq: EQ(A.op().eq), nome: nome(), chave: N().chave }; espera(N().nomeDe(de), 'Convite enviado. O jogo abre sozinho quando a resposta chegar.', cancelar); manda(de, x); }
function cancelar() { if (pedido) { N().envia(pedido.de, { t: 'x1sai', id: pedido.id }); pedido = null; } N().largaAvulsa(); sala(); }
function chegouConvite(de, o) {
  const a = N(), rev = fim && o.rev && fim.id === o.rev; if (a.emJogo || a.girando || chamado && chamado.id !== o.id) return a.envia(de, { t: 'x1nao', id: o.id });
  if (rev && pedido && pedido.rev === o.rev) { if (a.eu < de) { const p = pedido; pedido = null; comecar(de, p, p.tb); } return; } // os dois pediram revanche ao mesmo tempo
  chamado = { id: o.id, de, o }; if (rev) { fim.outro = o; const av = $('#amFimAviso'), b = $('[data-fim="0"]'); if (av) { av.innerHTML = `<p class="wf-aviso ouro"><b>${esc(a.nomeDe(de))}</b> quer a revanche!</p>`; if (b) { b.textContent = '✅ Aceitar a revanche'; b.classList.add('am-chama'); } return; } }
  const t = U(), meu = o.tb && CA().time(o.tb) ? o.tb : meuTime(), quem = `<b>${esc(a.nomeDe(de))}</b>`, tit = CA().time(o.ta); if (!tit) { chamado = null; return; }
  const txt = o.copa ? `<p>${quem} quer jogar agora o jogo de vocês na Copa.</p>` : o.todos ? `<p>${quem} chamou todo mundo para a mesma partida.</p>` : `<p>${quem} vem de <b>${esc(tit.nome)}</b>.${o.eq !== 'livre' && A.EQ[o.eq] ? ` Equilíbrio: ${esc(A.EQ[o.eq][0].toLowerCase())}.` : ''}</p>${T().placarHtml(A.confronto(a.nome, a.nomeDe(de)))}${T().campoTime('x', meu === o.ta ? outroTime(o.ta) : meu)}`;
  t.perguntar('⚽ Você foi desafiado!', `<div class="am-convite">${txt}</div>`, [['Agora não', () => { chamado = null; a.envia(de, { t: 'x1nao', id: o.id }); }], ['Aceitar', () => { const s = $('.am-convite [data-t]'), tb = s ? s.value : null; if (tb && tb === o.ta) { t.avisar('Este time já é do seu amigo. Escolha outro.'); return false; } if (tb) A.guardaOp({ ta: tb }); aceitar(de, o, tb); }, 'ouro']]); const cx = $('.am-convite'); if (cx) T().ligaTimes(cx);
}
function aceitar(de, o, tb) { chamado = null; const a = N(); if (o.todos) a.vou(de, o.id); else a.envia(de, { t: 'x1ok', id: o.id, tb, chave: a.chave }); espera(a.nomeDe(de), 'Preparando o estádio. A partida abre sozinha.', () => { a.envia(de, { t: 'x1sai', id: o.id }); sala(); }); }

// ---------- a bola rola: o aparelho de quem convidou joga de verdade ----------
function comecar(de, x, tb, ch) {
  const a = N(), cp = x.copa, na = a.nome, nb = unico(na, a.nomeDe(de)); let cfg, meta, eu = 'CASA'; if (cp) { const K = RC().copa.chave, y = K.fases[cp.f][cp.i]; cfg = CA().cfg(K, cp.f, cp.i); cfg.casa.ia = cfg.fora.ia = false; eu = y.a.k === a.chave ? 'CASA' : 'FORA'; meta = { tipo: 'copa', id: x.id, f: cp.f, i: cp.i }; }
  else { tb = CA().time(tb) && tb !== x.ta ? tb : outroTime(x.ta); const c = A.confronto(na, nb); cfg = A.cfgPartida({ ta: x.ta, tb, seed: sorte(), eq: x.eq, conf: c }); meta = { tipo: 'x1', id: x.id, a: na, b: nb, ta: x.ta, tb, eq: x.eq, reforco: cfg.reforco }; }
  const ok = a.avulsa({ id: x.id, cfg, eu, titulo: cp ? 'Copa entre amigos' : 'Entre amigos', lado: { [de]: eu === 'CASA' ? 'FORA' : 'CASA' }, chaves: { [de]: ch || a.chaveDe(de) }, meta, aoFim: (p, v) => acabou(meta, p, v[0] || de, eu, v.length > 0), aoSair: () => { U().avisar('Partida encerrada. Ela não conta no placar.'); cp ? RC().abrir() : sala(); } }); if (!ok) { a.envia(de, { t: 'x1sai', id: x.id }); return sala(); } a.partida.vao.add(de); a.apita();
}
function todos() {
  if (!livre()) return; const a = N(), v = outros(), id = novo(), ta = meuTime(), tb = outroTime(ta), lado = {}, eq = EQ(A.op().eq), foi = new Set(); v.forEach((g, i) => { lado[g.id] = i % 2 ? 'CASA' : 'FORA'; }); const cfg = A.cfgPartida({ ta, tb, seed: sorte(), eq: eq === 'livre' ? 'livre' : 'igual' }), nomes = L => [L === 'CASA' ? a.nome : null].concat(v.filter(g => lado[g.id] === L).map(g => g.nome)).filter(Boolean).join(' e '), meta = { tipo: 'todos', id, a: nomes('CASA'), b: nomes('FORA'), ta, tb };
  const pinta = () => { const l = $('#x1Lista'); if (!l) return; l.innerHTML = `<ul class="wf-lista"><li class="eu"><i>✅</i><span><b>${esc(a.nome)} (você)</b><small>${esc(CA().time(ta).nome)}</small></span></li>${v.map(g => `<li><i>${foi.has(g.id) ? '✅' : '⏳'}</i><span><b>${esc(g.nome)}</b><small>${esc(CA().time(lado[g.id] === 'CASA' ? ta : tb).nome)}</small></span></li>`).join('')}</ul><button class="btn ouro" id="x1Vai" ${foi.size ? '' : 'disabled'}>Começar a partida</button>`; const b = $('#x1Vai'); if (b) b.onclick = () => { pedido = null; a.apita(); }; };
  a.avulsa({ id, cfg, titulo: 'Todos na mesma partida', lado, chaves: Object.fromEntries(v.map(g => [g.id, a.chaveDe(g.id)])), meta, chegou: d => { foi.add(d); pinta(); }, aoFim: p => acabou(meta, p, null, 'CASA', true), aoSair: sala }); espera('Todos em campo', 'Quem aceitar aparece aqui. Quem chegar depois ainda entra.', cancelar); pinta(); v.forEach(g => a.envia(g.id, { t: 'x1', id, todos: 1, ta, nome: a.nome }));
}

// ---------- fim: conta no placar dos dois aparelhos, pênaltis de verdade no empate e revanche ----------
function acabou(m, p, de, meuL, presente) {
  const a = N(), pl = [p.placar.CASA, p.placar.FORA]; if (m.tipo === 'copa') { if (a.partida) return; if (RC().meuResultado && meuL && presente !== undefined) RC().meuResultado(m, pl); return RC().abrir(); }
  const mostra = pen => { const r = { tipo: 'partida', a: m.a, b: m.b, ga: pl[0], gb: pl[1], pen, ta: m.ta, tb: m.tb, reforco: m.reforco }; r.v = A.vencedor(r); const x1 = m.tipo === 'x1'; if (x1 && presente !== false) A.registrar({ ...r, id: m.id }); else if (x1) U().avisar('Seu amigo não estava no fim. O jogo não conta no placar.'); fim = x1 ? { id: m.id, m, de, meuL } : null;
    T().fimDe({ ...r, voltar: () => { fim = null; sala(); }, voltarTxt: 'Sala', sub: x1 ? 'Um contra um' : 'Todos em campo', botoes: x1 ? [['🔁 Revanche', revanche, 'ouro'], ['Voltar à sala', () => { fim = null; sala(); }]] : [['Voltar à sala', sala, 'ouro']] }); };
  if (pl[0] !== pl[1] || m.tipo !== 'x1' || presente === false || !RC()) return mostra(null); RC().disputar({ id: 'pen|' + m.id, p, meuL, outroDev: de, nomes: { CASA: m.a, FORA: m.b }, fim: q => mostra(q) });
}
function revanche(b) {
  const a = N(), f = fim; if (!f) return; const de = a.ligado(f.de) ? f.de : (a.gente.find(g => A.id(g.nome) === A.id(f.meuL === 'CASA' ? f.m.b : f.m.a)) || {}).id; if (!de || de === a.eu) return U().avisar('Seu amigo saiu da sala.'); if (f.outro) { const o = f.outro; f.outro = null; return aceitar(chamado ? chamado.de : de, o, o.tb); } if (!livre()) return;
  b.disabled = true; b.textContent = 'Esperando a resposta...'; const meu = f.meuL === 'CASA' ? f.m.ta : f.m.tb, dele = f.meuL === 'CASA' ? f.m.tb : f.m.ta; manda(de, { id: novo(), rev: f.id, ta: meu, tb: dele, eq: EQ(f.m.eq), nome: a.nome, chave: a.chave });
}
function copa(f, i, x) { // o jogo da Copa entre dois amigos, jogado agora
  const a = N(), k = x.a.k === a.chave ? x.b.k : x.a.k, de = a.devDe(k); if (!de) return U().avisar('Seu adversário não está na sala.'); if (!livre()) return; espera(a.nomeDe(de), 'Chamando para o jogo da Copa.', cancelar); manda(de, { id: novo(), copa: { f, i }, ta: x.a.time, tb: x.b.time, nome: a.nome, chave: a.chave });
}
function recados() {
  const a = N(); if (!a || recados.ja) return; recados.ja = 1; WF.Rede.aoFimX1 = (m, p, de, k) => acabou(m, p, de, String(k).slice(0, 4));
  a.ouvir('x1', (de, o) => { if (o.id) chegouConvite(de, o); });
  a.ouvir('x1ok', (de, o) => { const p = pedido; if (!p || p.id !== o.id || p.de !== de) return a.envia(de, { t: 'x1sai', id: o.id }); pedido = null; comecar(de, p, o.tb || p.tb, o.chave); });
  a.ouvir('x1nao', (de, o) => { if (!pedido || pedido.id !== o.id) return; const r = pedido.rev; pedido = null; U().avisar(`${a.nomeDe(de)} não pode agora.`); if (r) { const b = $('[data-fim="0"]'); if (b) { b.disabled = false; b.textContent = '🔁 Revanche'; } } else sala(); });
  a.ouvir('x1sai', (de, o) => { if (chamado && chamado.id === o.id) { chamado = null; U().modal.hidden = true; const av = $('#amFimAviso'); if (av) av.innerHTML = ''; if (fim) fim.outro = null; U().avisar(`${a.nomeDe(de)} cancelou o convite.`); } else if ($('.am-vez') && !a.emJogo && !pedido) { U().avisar(`${a.nomeDe(de)} cancelou.`); sala(); } });
}
WF.RedeX1 = { painel, ligar, desafiar, todos, copa, recados };
})(window);
