/* TELA DO MERCADO: selo da janela, busca com filtros, placar do mercado, minhas negociações e empréstimos,
   a mesa de negociação em etapas (clube → jogador → assinatura) e o quadro MERCADO DA BOLA na TV.
   As regras ficam em mercado.js; aqui só tem tela. Usa as ferramentas de WFM.UI. */
(function (W) {
'use strict';
const WF = W.WFM, { Motor: M, Dados: D, Carreira: K, Visual: V } = WF, U = () => WF.UI;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const $ = (s, p) => (p || document).querySelector(s), $$ = (s, p) => [...(p || document).querySelectorAll(s)];
const dias = n => `${n} dia${n === 1 ? '' : 's'}`, fn = j => K.funcao ? K.funcao(j) : D.POS_NOME[j.pos];
const ban = (j, c) => WF.FUT ? `<span class="mk-band" title="${esc(WF.FUT.nac(j, c))}">${WF.FUT.bandeira(WF.FUT.nac(j, c))}</span>` : '';

// ---------- selo da janela (painel do técnico e do jogador) ----------
function selo(C, grande) {
  const s = K.textoJanela && K.textoJanela(C); if (!s) return '';
  return `<div class="jan-selo jan-${s.cls}${grande ? ' grande' : ''}" role="status"><i aria-hidden="true">${s.ico}</i><b>${esc(s.titulo)}</b><span>${esc(s.sub)}</span></div>`;
}

// ---------- valores fáceis de mudar no toque e no controle: − e + ao lado do campo e botões rápidos ----------
const passoN = (i, d) => WF.Pad && WF.Pad.num ? WF.Pad.num.proximo(i.value, d, { min: i.min, step: i.step, escala: i.dataset.escala || i.placeholder }) : String(Math.max(+i.min || 0, (+i.value || 0) + d));
const numCtl = (id2, attrs, escala, rot) => `<span class="num-ctl"><button type="button" class="btn mini" data-passo="-1" data-alvo="${id2}" aria-label="Diminuir ${esc(rot)}">−</button><input type="number" id="${id2}" ${attrs} inputmode="numeric" data-escala="${Math.round(escala) || ''}"><button type="button" class="btn mini" data-passo="1" data-alvo="${id2}" aria-label="Aumentar ${esc(rot)}">+</button></span>`;
const rap = (rot, mapa) => `<button type="button" class="btn mini" data-rapido='${esc(JSON.stringify(mapa))}'>${rot}</button>`; // mapa: { campo: valor } ou { campo: '+10%' }
function ligarNum(raiz) {
  const muda = (i, v) => { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); };
  $$('[data-passo]', raiz).forEach(b => b.onclick = ev => { ev.preventDefault(); const i = $('#' + b.dataset.alvo, raiz); if (i) muda(i, passoN(i, +b.dataset.passo)); });
  $$('[data-rapido]', raiz).forEach(b => b.onclick = ev => { ev.preventDefault(); const m = JSON.parse(b.dataset.rapido); for (const k in m) { const i = $('#' + k, raiz); if (!i) continue; const x = String(m[k]), p = /^([+-]\d+)%$/.exec(x); muda(i, p ? Math.max(+i.min || 0, Math.round((+i.value || 0) * (1 + +p[1] / 100))) : x); } });
}

// ---------- mesa de negociação ----------
function voltar(m) { const u = U(), a = u.abaAtual; u.modal.hidden = true; if (u.C.eu) return; u.hub(a === 'painel' ? undefined : a); if (m) u.avisar(m); }
function fechou(r) {
  const u = U(); u.salvar(); u.modal.hidden = true; const vai = () => voltar(r.emprestimo ? `${r.j.nome} chegou emprestado.` : `${r.j.nome} é do ${r.t.nome}!`);
  if (!r.emprestimo && WF.Extra && WF.Extra.TV) WF.Extra.TV.contratou(r.j, r.t, r.de, r.valor, vai); else vai();
}
function ofertaSimples(h, id) { // o jogador é de outro técnico: vai a proposta comum, que ele responde
  const u = U(), C = u.C, j = K.jogador(C, id);
  u.perguntar(`Proposta por ${j.nome}`, `<p>Ele joga no time de outro técnico. Mande um valor; ele responde nas próximas datas.</p><label class="campo">Valor (R$ mil)${numCtl('ofh', `min="1" value="${K.valor(j)}"`, K.valor(j), 'valor')}</label><div class="neg-rapido">${rap('Valor de mercado', { ofh: K.valor(j) })}${rap('−10%', { ofh: '-10%' })}${rap('+10%', { ofh: '+10%' })}</div>`, [['Cancelar', () => {}], ['Enviar', () => { const r = K.oferecer(C, h, id, +$('#ofh', u.modal).value || 0); u.salvar(); u.avisar(r.msg); }, 'ouro']]); ligarNum(u.modal);
}
function negociar(h, id, tipo, aviso) {
  const u = U(), C = u.C, n = K.abrirNegociacao(C, h, id, tipo); if (n.erro === 'humano') return ofertaSimples(h, id); if (n.erro) return u.avisar(n.erro);
  const j = K.jogador(C, id), c = n.de && K.time(C, n.de), t = K.time(C, n.para), passo = n.etapa === 'clube' ? 1 : 2, pac = passo === 1 ? n.pac : n.pacJ, g = M.geral(j), resta = Math.max(1, n.vence - C.data + 1);
  const cab = `<ol class="neg-passos" aria-label="Etapas"><li class="${passo === 1 ? 'on' : 'ok'}">${c ? `1. Clube (${esc(c.nome)})` : '1. Sem clube'}</li><li class="${passo === 2 ? 'on' : ''}">2. ${n.tipo === 'emprestimo' ? 'Empréstimo' : 'Contrato do jogador'}</li><li>3. Assinatura</li></ol>`;
  const info = `<div class="neg-topo"><div class="neg-carta">${u.carta(j, c)}</div><div class="neg-dados"><p class="neg-nome">${ban(j, c)} <b>${esc(j.nome)}</b></p><p>${esc(fn(j))} · ${+j.idade} anos · geral <b>${g}</b> · potencial ${Math.max(g, j.pot - 3)}–${Math.min(99, j.pot + 3)}</p><p>Valor de mercado: <b>${K.dinheiro(K.valor(j))}</b>${c && passo === 1 && n.tipo !== 'emprestimo' ? ` · o clube pede cerca de <b>${K.dinheiro(K.pedido(C, j, c))}</b>` : ''}${c ? ` · contrato até ${WF.ANOS ? WF.ANOS.primeiro + K.fimDe(C, j) - 1 : ''}` : ' · sem clube'}</p><div class="neg-pac"><span>Paciência ${passo === 1 && c ? 'do ' + esc(c.nome) : 'de ' + esc(j.nome)}</span><i><i class="${pac < 40 ? 'b' : pac < 70 ? 'm' : ''}" style="width:${Math.max(3, pac)}%"></i></i><b>${K.pacTxt(pac)}</b></div><p class="neg-prazo">⌛ Prazo para fechar: <b>${dias(resta)}</b> · Seu caixa: <b>${K.dinheiro(t.caixa)}</b></p></div></div>`;
  const chat = `<div class="neg-chat" aria-live="polite">${n.msgs.slice(-5).map(([q, s]) => `<p class="bal ${q === 'voce' ? 'eu' : ''}"><small>${q === 'voce' ? 'Você' : q === 'ele' ? esc(j.nome) : esc(c ? c.nome : j.nome)}</small>${esc(s)}</p>`).join('')}</div>${aviso ? `<p class="neg-aviso">${esc(aviso)}</p>` : ''}`;
  const num = (id2, rot, v, dica, escala) => `<label class="campo">${rot}${numCtl(id2, `min="0" value="${Math.round(v)}"`, escala || v, rot)}<small class="fraco">${dica || ''}</small></label>`, sel = (id2, rot, ops, v) => `<label class="campo">${rot}<select id="${id2}">${ops.map(([k, x]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
  let form, botoes, ler;
  if (passo === 1 && n.tipo === 'emprestimo') {
    const o = n.contra || { taxa: Math.round(K.valor(j) * .06), salario: 100, opcao: Math.round(K.valor(j) * 1.1) };
    form = `<h3 class="neg-h">Sua proposta de empréstimo (até o fim da temporada)</h3><div class="neg-rapido">${rap('−10% na taxa', { et: '-10%' })}${rap('+10% na taxa', { et: '+10%' })}${rap('Sem opção de compra', { eo: 0 })}</div><div class="neg-form">${num('et', 'Taxa de empréstimo (R$ mil)', o.taxa, 'Paga agora ao clube.', K.valor(j) * .06)}${sel('es', 'Quanto do salário você paga', [[50, '50%'], [75, '75%'], [100, '100% (tudo)']], o.salario)}${num('eo', 'Opção de compra (R$ mil, 0 = sem)', o.opcao, 'Se quiser, compra ele depois por esse valor.', K.valor(j))}</div>`;
    ler = () => ({ taxa: +$('#et', u.modal).value, salario: +$('#es', u.modal).value, opcao: +$('#eo', u.modal).value }); botoes = r => r.res;
  } else if (passo === 1) {
    const o = n.contra || { valor: Math.round(K.pedido(C, j, c)), parcelas: 1, troca: '', revenda: 0 }, meus = t.jogadores.filter(x => K.podeSair(t, x)).sort((a, b) => M.geral(b) - M.geral(a));
    const ped = Math.round(K.pedido(C, j, c));
    form = `<h3 class="neg-h">Sua proposta ao ${esc(c.nome)}</h3><div class="neg-rapido">${rap(`Oferecer o pedido (${K.dinheiro(ped)})`, { nv: ped })}${rap('−10%', { nv: '-10%' })}${rap('+10%', { nv: '+10%' })}${rap('Valor de mercado', { nv: Math.round(K.valor(j)) })}</div><div class="neg-form">${num('nv', 'Valor (R$ mil)', o.valor, `<output id="nvs">${K.dinheiro(o.valor)}</output>`, ped)}${sel('np', 'Pagamento', [[1, 'À vista'], [2, 'Em 2 parcelas (1 por ano)'], [3, 'Em 3 parcelas'], [4, 'Em 4 parcelas']], o.parcelas)}${sel('nt', 'Jogador na troca', [['', 'Ninguém']].concat(meus.map(x => [x.id, `${x.nome} (${x.pos}, ${M.geral(x)}, vale ${K.dinheiro(K.valor(x))})`])), o.troca || '')}${sel('nr', 'Cláusula de revenda (eles ganham % se você vender)', [[0, 'Nenhuma'], [5, '5%'], [10, '10%'], [15, '15%'], [20, '20%'], [30, '30%']], o.revenda)}</div>`;
    ler = () => ({ valor: +$('#nv', u.modal).value, parcelas: +$('#np', u.modal).value, troca: $('#nt', u.modal).value || null, revenda: +$('#nr', u.modal).value });
  } else {
    const P = K.pedidoJogador(C, n), o = n.contraJ || P, PA = K.PAPEIS;
    form = `<div class="neg-pede"><b>${esc(j.nome)} espera:</b> ${K.dinheiro(P.sal)} por temporada · luvas ${K.dinheiro(P.luvas)}${P.bonus ? ` · ${K.dinheiro(P.bonus)} por gol` : ''} · ${P.anos} ano${P.anos > 1 ? 's' : ''} · papel de <b>${esc(PA[P.papel][1].toLowerCase())}</b></div><h3 class="neg-h">Seu contrato para ${esc(j.nome)}</h3><div class="neg-rapido">${rap('Oferecer o que ele pede', { js: Math.round(P.sal), jl: Math.round(P.luvas), jb: Math.round(P.bonus || 0), ja: P.anos, jp: P.papel })}${rap('−10% no salário', { js: '-10%' })}${rap('+10% no salário', { js: '+10%' })}</div><div class="neg-form">${num('js', 'Salário por temporada (R$ mil)', o.sal, `hoje ganha ${K.dinheiro(K.salario(j))}`, P.sal)}${num('jl', 'Luvas para assinar (R$ mil)', o.luvas, '', P.luvas || P.sal)}${num('jb', 'Bônus por gol (R$ mil)', o.bonus, '', P.bonus || P.sal / 10)}${sel('ja', 'Duração', [1, 2, 3, 4, 5].map(a => [a, `${a} temporada${a > 1 ? 's' : ''}`]), o.anos)}${num('jm', 'Multa rescisória (R$ mil, 0 = sem)', o.multa, 'Multa baixa: outro clube pode pagar e levar.', K.valor(j) * 2)}${sel('jp', 'Papel no elenco', Object.entries(PA).map(([k, x]) => [k, `${x[0]} ${x[1]}`]), o.papel)}</div>`;
    ler = () => ({ sal: +$('#js', u.modal).value, luvas: +$('#jl', u.modal).value, bonus: +$('#jb', u.modal).value, anos: +$('#ja', u.modal).value, multa: +$('#jm', u.modal).value, papel: $('#jp', u.modal).value });
  }
  const enviar = o => { const r = passo === 1 ? K.proporClube(C, h, id, o) : K.proporJogador(C, h, id, o); u.salvar(); if (r.fechou) { fechou(r); return; } if (r.res === 'encerrada') { voltar(r.msg); return; } negociar(h, id, tipo, r.res === 'erro' ? r.msg : ''); return false; };
  const contra = passo === 1 ? n.contra : n.contraJ, bts = [['Fechar', () => voltar()], ['Desistir', () => { K.cancelarNegociacao(C, id); u.salvar(); voltar(`Negociação por ${j.nome} cancelada.`); }]];
  if (contra) bts.push([passo === 1 ? 'Aceitar a contraproposta' : 'Dar o que ele pede', () => enviar(passo === 1 ? contra : { ...contra }), 'verde']);
  bts.push(['Enviar proposta', () => enviar(ler()), 'ouro']);
  u.perguntar(`${n.tipo === 'emprestimo' ? 'Empréstimo de' : 'Negociação:'} ${j.nome}`, `<div class="neg2">${cab}${info}${chat}${form}</div>`, bts);
  ligarNum(u.modal); const ch = $('.neg-chat', u.modal); if (ch) ch.scrollTop = ch.scrollHeight; const nv = $('#nv', u.modal); if (nv) nv.oninput = () => { $('#nvs', u.modal).textContent = K.dinheiro(+nv.value || 0); };
}

// ---------- vender: contraproposta ----------
function contraVenda(h, pid) {
  const u = U(), C = u.C, p = C.propostas.find(x => x.id === pid); if (!p) return; const j = K.jogador(C, p.jogador), b = K.time(C, p.para), resta = Math.max(1, p.vence - C.data);
  u.perguntar(`Contraproposta: ${j.nome}`, `<p>O <b>${esc(b.nome)}</b> oferece <b>${K.dinheiro(p.valor)}</b>. Valor de mercado: ${K.dinheiro(K.valor(j))}. Responda em até <b>${dias(resta)}</b>.</p>${p.pac !== undefined ? `<p class="fraco pq">Paciência deles: ${K.pacTxt(p.pac)}.</p>` : ''}<label class="campo">Quanto você quer (R$ mil)${numCtl('cvv', `min="1" value="${Math.round(p.valor * 1.2)}"`, p.valor, 'valor')}</label><div class="neg-rapido">${rap('+10% sobre a oferta', { cvv: Math.round(p.valor * 1.1) })}${rap('+20% sobre a oferta', { cvv: Math.round(p.valor * 1.2) })}${rap('+35% sobre a oferta', { cvv: Math.round(p.valor * 1.35) })}${rap('Valor de mercado', { cvv: Math.round(K.valor(j)) })}</div>`, [['Cancelar', () => {}], ['Pedir esse valor', () => { const r = K.contraVenda(C, h, pid, +$('#cvv', u.modal).value); u.salvar(); voltar(r.msg); }, 'ouro']]); ligarNum(u.modal);
}

// ---------- abas do mercado ----------
let BF = { pos: '', idadeMin: '', idadeMax: '', precoMax: '', geralMin: '', potMin: '', nac: '', livres: false, fimContrato: false, vem: true, ordem: 'geral', pag: 0 };
function busca(el, h) {
  const u = U(), C = u.C, t = K.time(C, h.clube), aberta = K.janela(C), nacs = K.nacoesDoMercado(C);
  const ip = (k, rot, w, ph) => `<label class="campo">${rot}<input type="number" data-b="${k}" value="${esc(BF[k])}" style="width:${w}rem" ${ph ? `placeholder="${ph}"` : ''}></label>`;
  el.innerHTML = `<section class="painel"><h2>🔎 Procurar jogadores</h2><p class="fraco pq" style="margin-top:0">Todos os clubes do mundo e os jogadores livres. ${aberta ? 'A janela está aberta: dá para comprar de qualquer clube.' : 'Janela fechada: compre só jogadores <b>livres</b> ou peça <b>empréstimo</b>.'}</p>
  <div class="acoes filtros mk-filtros"><label class="campo">Posição<select data-b="pos"><option value="">Todas</option>${Object.entries(D.POS_NOME).map(([k, x]) => `<option value="${k}" ${BF.pos === k ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${ip('idadeMin', 'Idade de', 4.2, '16')}${ip('idadeMax', 'até', 4.2, '40')}${ip('geralMin', 'Geral mínimo', 5)}${ip('potMin', 'Potencial mínimo', 5)}${ip('precoMax', 'Preço até (R$ mil)', 7, Math.max(0, t.caixa))}
  <label class="campo">Nacionalidade<select data-b="nac"><option value="">Todas</option>${nacs.map(x => `<option ${BF.nac === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label><label class="campo">Ordem<select data-b="ordem">${[['geral', 'Melhor geral'], ['pot', 'Maior potencial'], ['preco', 'Mais barato'], ['idade', 'Mais novo']].map(([k, x]) => `<option value="${k}" ${BF.ordem === k ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
  <div class="acoes mk-marcas"><label class="campo caixa"><input type="checkbox" data-b="livres" ${BF.livres ? 'checked' : ''}>Só livres</label><label class="campo caixa"><input type="checkbox" data-b="fimContrato" ${BF.fimContrato ? 'checked' : ''}>Fim de contrato (mais barato)</label><label class="campo caixa"><input type="checkbox" data-b="vem" ${BF.vem ? 'checked' : ''}>Só quem aceita vir</label><button class="btn mini" data-ir-olheiros>🔭 Olheiros: achar jovens</button></div><div id="mkres" class="rolar"></div></section>`;
  const lista = () => {
    const r = K.buscarJogadores(C, h, { ...BF, precoMax: BF.precoMax === '' ? undefined : BF.precoMax }), res = $('#mkres', el);
    res.innerHTML = r.total ? `<table class="mk-tab"><thead><tr><th>Jogador</th><th>Pos.</th><th class="n">Idade</th><th class="n">Geral</th><th class="n">Potencial</th><th>Clube</th><th class="n">Preço</th><th></th></tr></thead><tbody>${r.itens.map(x => `<tr><td>${ban(x.j, x.c)} <button class="nome" data-ver="${x.j.id}">${esc(x.j.nome)}</button>${x.pot - x.g >= 8 && x.j.idade <= 21 ? ' <small class="tag ouro" style="margin:0">Joia</small>' : ''}${x.c && x.fim <= C.temporada ? ' <small class="tag" style="margin:0">Fim de contrato</small>' : ''}</td><td>${esc(x.j.pos)}</td><td class="n">${+x.j.idade}</td><td class="n"><b>${x.g}</b></td><td class="n">${Math.max(x.g, x.pot - 3)}–${Math.min(99, x.pot + 3)}</td><td>${x.c ? `${esc(x.c.nome)}` : '<b class="pos">Livre</b>'}</td><td class="n">${K.dinheiro(x.preco)}</td><td><span class="acoes" style="flex-wrap:nowrap">${x.c && !aberta ? '' : `<button class="btn mini ouro" data-neg="${x.j.id}">${x.c ? 'Comprar' : 'Contratar'}</button>`}${x.c ? `<button class="btn mini" data-emp="${x.j.id}">Emprestar</button>` : ''}</span></td></tr>`).join('')}</tbody></table><p class="acoes mk-pag"><button class="btn mini" data-pg="-1" ${r.pag ? '' : 'disabled'}>◀ Anterior</button><span>Página ${r.pag + 1} de ${r.paginas} · ${r.total} jogador${r.total > 1 ? 'es' : ''}</span><button class="btn mini" data-pg="1" ${r.pag + 1 < r.paginas ? '' : 'disabled'}>Próxima ▶</button></p>` : '<p class="fraco">Ninguém com esses filtros. Afrouxe algum deles.</p>';
    $$('[data-pg]', res).forEach(b => b.onclick = () => { BF.pag = r.pag + +b.dataset.pg; lista(); res.scrollIntoView({ block: 'start' }); });
  };
  $$('[data-b]', el).forEach(i => { const k = i.dataset.b; const mud = () => { BF[k] = i.type === 'checkbox' ? i.checked : i.value; BF.pag = 0; lista(); }; if (i.type === 'checkbox' || i.tagName === 'SELECT') i.onchange = mud; else i.oninput = mud; });
  el.onclick = e => { const a = e.target.closest('[data-ver]'), n = e.target.closest('[data-neg]'), m = e.target.closest('[data-emp]'), o = e.target.closest('[data-ir-olheiros]'); if (a) u.ficha(K.jogador(C, a.dataset.ver)); if (n) negociar(h, n.dataset.neg, 'compra'); if (m) negociar(h, m.dataset.emp, 'emprestimo'); if (o) u.hub('olheiros'); };
  lista();
}
const linhaNeg = (C, x) => { const p = K.time(C, x.para), d = x.de ? K.time(C, x.de) : null; return `<li>${d ? V.escudo(d, 22) : '<span class="mk-livre">livre</span>'}<i aria-hidden="true">➜</i>${p ? V.escudo(p, 22) : ''}<span><b>${esc(x.nome)}</b><small>${esc(p ? p.nome : '')} · ${esc(x.pos)} · geral ${+x.g}</small></span><strong>${x.valor ? K.dinheiro(x.valor) : 'De graça'}</strong></li>`; };
function placar(el, h) {
  const u = U(), C = u.C, hoje = K.placarDoDia(C), top = K.maioresNegocios(C, 8), gast = K.gastosDaTemporada(C).slice(0, 6), tot = K.placarMercado(C);
  el.innerHTML = `<div class="grade g2"><section class="painel"><h2>📊 Placar do mercado: hoje</h2>${hoje.length ? `<ul class="mk-placar">${hoje.slice(0, 14).map(x => linhaNeg(C, x)).join('')}</ul>` : '<p class="fraco">Nenhum negócio nesta data. Os clubes se mexem quando a janela está aberta.</p>'}<p class="acoes"><button class="btn ouro" id="mktv">📺 Ver o Mercado da Bola na TV</button></p></section>
  <section class="painel"><h2>💰 Maiores negócios da temporada</h2>${top.length ? `<ul class="mk-placar">${top.map(x => linhaNeg(C, x)).join('')}</ul>` : '<p class="fraco">Ainda nenhum.</p>'}<p class="fraco pq">${tot.length} transferências nesta temporada.</p></section>
  <section class="painel"><h2>🏦 Quem mais gastou</h2>${gast.length ? `<ol class="mk-gastos">${gast.map(x => { const c = K.time(C, x.id); return c ? `<li>${V.escudo(c, 22)}<span>${esc(c.nome)}</span><b>${K.dinheiro(x.gasto)}</b><small>${x.n} reforço${x.n > 1 ? 's' : ''}</small></li>` : ''; }).join('')}</ol>` : '<p class="fraco">Ainda nenhum.</p>'}</section></div>`;
  $('#mktv', el).onclick = () => tv(false, () => u.hub('mercado'));
}
function minhas(el, h) {
  const u = U(), C = u.C, ns = K.negsAtivas(C, h), em = K.emprestados(C, h), pc = (C.parcelas || []).filter(p => p.pag === h.clube);
  el.innerHTML = `<div class="grade g2"><section class="painel"><h2>🤝 Negociações em andamento</h2>${ns.length ? `<ul class="mk-negs">${ns.map(n => { const j = K.jogador(C, n.id); return j ? `<li><b>${esc(j.nome)}</b><span>${n.tipo === 'emprestimo' ? 'Empréstimo' : n.etapa === 'clube' ? '1. Conversa com o clube' : '2. Contrato com o jogador'} · prazo ${dias(Math.max(1, n.vence - C.data + 1))}</span><button class="btn mini ouro" data-volta="${n.id}" data-t="${n.tipo}">Continuar</button></li>` : ''; }).join('')}</ul>` : '<p class="fraco">Nenhuma. Use a busca para começar uma.</p>'}</section>
  <section class="painel"><h2>🔄 Emprestados para você</h2>${em.length ? `<ul class="mk-negs">${em.map(j => { const d = K.time(C, j.emprestimo.de); return `<li><b>${esc(j.nome)}</b><span>do ${esc(d ? d.nome : '?')} até o fim da temporada${j.emprestimo.opcao ? ` · opção de compra: ${K.dinheiro(j.emprestimo.opcao)}` : ''}</span>${j.emprestimo.opcao ? `<button class="btn mini ouro" data-opc="${j.id}">Comprar agora</button>` : ''}</li>`; }).join('')}</ul>` : '<p class="fraco">Ninguém emprestado. Na busca, use “Emprestar”.</p>'}${pc.length ? `<h3>💳 Parcelas a pagar</h3><ul class="lista-simples">${pc.map(p => `<li>${esc(p.nome)}: ${K.dinheiro(p.valor)} no começo de ${WF.ANOS ? WF.ANOS.primeiro + p.t - 1 : p.t}</li>`).join('')}</ul>` : ''}</section></div>`;
  $$('[data-volta]', el).forEach(b => b.onclick = () => negociar(h, b.dataset.volta, b.dataset.t));
  $$('[data-opc]', el).forEach(b => b.onclick = () => { const e = K.exercerOpcao(C, h, b.dataset.opc); u.salvar(); u.hub('mercado'); u.avisar(e || 'Opção de compra usada. Ele é seu!'); });
}

// ---------- TV: Mercado da Bola ----------
function tv(fecha, fim) {
  const u = U(), C = u.C, t = C.eu ? K.meuClube(C) : u.meu(), v = (K.placarDoDia(C).length ? K.placarDoDia(C) : K.maioresNegocios(C, 6)).slice().sort((a, b) => b.valor - a.valor);
  if (!WF.TV || !WF.TV.mercado) return fim && fim();
  WF.TV.mercado({ time: t, fecha, titulo: fecha ? 'Dia do fechamento' : `Contratações de ${K.nomeData(C, Math.max(0, C.data - 1))}`, lista: v.map(x => { const p = K.time(C, x.para), d = x.de && K.time(C, x.de); return { nome: x.nome, para: p ? p.nome : '', escudo: p ? V.escudo(p, 40) : '', valorTxt: x.valor ? K.dinheiro(x.valor) : 'De graça', sub: `${d ? 'do ' + d.nome : 'estava livre'} ➜ ${p ? p.nome : ''}` }; }), letreiro: u.letreiro ? u.letreiro('Mercado da bola') : ['Mercado da bola'], aoFim: fim });
}
function conferirTV() { // chamado ao voltar ao painel: mostra o quadro da TV uma vez no dia do fechamento e na abertura da janela
  const u = U(), C = u.C; if (!C || !C.tvMercado || C.tvMercado.visto || !u.op.plantao) return false; if (document.querySelector('.intro,.assina,.dfifa,.cid-obra') || !u.modal.hidden) return false;
  const f = C.tvMercado; f.visto = 1; u.salvar(); tv(!!f.fecha, () => WF.Ligacoes && WF.Ligacoes.conferir()); return true;
}

WF.MercadoTela = { selo, negociar, contraVenda, tv, conferirTV, abas: { busca, placar, negs: minhas } };
})(window);
