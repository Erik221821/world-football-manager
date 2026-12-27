/* LIGAÇÕES: um clube interessado telefona (técnico ou jogador), apresenta o projeto e aceita montar o time em volta de você
   com até 3 jogadores que você indicar. Se você aceitar, o clube tenta contratá-los na próxima janela e o resultado sai nas notícias.
   API: K.ligacaoPendente, K.indicaveis, K.avaliarIndicacao, K.responderLigacao (regras, também no Node) e WFM.Ligacoes (tela).
   Quem liga é sempre "o presidente do clube": nenhuma pessoa real. Campos novos do save (C.ligacao, C.promessas) são opcionais. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, { Motor: M, Dados: D, Carreira: K } = WF, E = WF.ECONOMIA, NV = D.NIVEL_DIV;
const antes = {}; for (const k of ['gerarPropostas', 'vidaDaData', 'mercadoDaData', 'encerrar']) antes[k] = K[k];
const BT = WF.Textos || { um: (C, k, r) => r }; // variações das frases: lib/textos-dados.js
const arred = v => { const p = v >= 10000 ? 500 : v >= 1000 ? 50 : 10; return Math.max(10, Math.round(v / p) * p); };

Object.assign(K, {
  ligacaoPendente(C) { const l = C && C.ligacao; if (!l) return null; if (l.t !== C.temporada || (!C.fim && l.vence < C.data)) { C.ligacao = null; return null; } return l; },
  // carreira de jogador: parte das propostas chega por telefone
  gerarPropostas(C, forca) {
    const e = C.eu, n0 = e ? e.propostas.length : 0, r = antes.gerarPropostas.call(this, C, forca); if (!e || e.propostas.length <= n0 || this.ligacaoPendente(C) || !this.podeSairEu(C)) return r;
    if (this.rng(C, 'ligacaoEu', C.data, forca || 0, e.propostas.length).chance(forca ? .6 : .45)) { const p = e.propostas[e.propostas.length - 1]; C.ligacao = { tipo: 'jogador', clube: p.clube, t: C.temporada, vence: C.data + 3 }; }
    return r;
  },
  // carreira de técnico: um clube maior liga durante a janela ou no fim da temporada
  vidaDaData(C, c) {
    const r = antes.vidaDaData ? antes.vidaDaData.call(this, C, c) : undefined; if (C.eu || C.soCopa || this.ligacaoPendente(C) || !this.janela(C)) return r;
    C.humanos.forEach(h => {
      if (C.ligacao || !h.clube || h.conf < 55) return; const rng = this.rng(C, 'ligacao', h.nome, C.data); if (!rng.chance(.05)) return; const t = this.time(C, h.clube);
      const v = C.times.filter(x => x !== t && !x.selecao && !this.humano(C, x.id) && !(this.semLiga && this.semLiga(x)) && (NV[x.div] > NV[t.div] || (x.div === t.div && this.nivel(x) > this.nivel(t) + 2)) && NV[x.div] - NV[t.div] <= 10 && (!this.aceita || this.aceita(C, h, x.id)));
      if (v.length) C.ligacao = { tipo: 'tecnico', h: h.nome, clube: rng.item(v.sort((a, b) => this.nivel(a) - this.nivel(b)).slice(0, 6)).id, t: C.temporada, vence: C.data + 3 };
    });
    return r;
  },
  encerrar(C) {
    const r = antes.encerrar.call(this, C); if (C.eu || this.ligacaoPendente(C)) return r;
    const h = C.humanos.find(x => x.clube && x.convites && x.convites.length); if (h) C.ligacao = { tipo: 'tecnico', h: h.nome, clube: h.convites[0], t: C.temporada, vence: C.data + 3, fim: 1 };
    return r;
  },
  donoLigacao(C, l) { return l.tipo === 'jogador' ? null : C.humanos.find(h => h.nome === l.h) || null; },
  propostaDaLigacao(C, l) { // o que o clube oferece, em palavras
    const b = this.time(C, l.clube); if (l.tipo === 'jogador') { const p = (C.eu.propostas || []).find(x => x.clube === l.clube); return p ? { ...p, txt: `${this.dinheiro(p.sal)} por temporada, ${p.anos} temporadas, luvas de ${this.dinheiro(p.luvas)} e papel de ${String(p.papel).toLowerCase()}` } : null; }
    return { txt: `assumir o ${b.nome} ${l.fim ? 'na próxima temporada' : 'agora mesmo'}, com caixa de ${this.dinheiro(Math.max(b.caixa, E.caixaInicial[b.div]))}` };
  },
  orcamentoLigacao(C, l) { const b = this.time(C, l.clube); return arred(Math.max(Math.max(b.caixa, E.caixaInicial[b.div]) * .55, this.valorBase(this.nivel(b)) * 2.5)); },
  indicaveis(C, l) { // até 12 nomes que cabem no projeto, começando pelos companheiros de hoje
    const b = this.time(C, l.clube), nb = this.nivel(b), meu = l.tipo === 'jogador' ? this.meuClube(C) : this.time(C, (this.donoLigacao(C, l) || {}).clube), eu = C.eu ? this.eu(C) : null, por = {}, v = [];
    const ok = (j, c) => j !== eu && !j.eu && j.idade <= 32 && !(c && c !== meu && this.humano(C, c.id)) && M.geral(j) >= nb - 2 && M.geral(j) <= nb + 8;
    if (meu && l.tipo === 'jogador') meu.jogadores.filter(j => ok(j, meu)).sort((x, y) => M.geral(y) - M.geral(x)).slice(0, 3).forEach(j => v.push({ j, c: meu, comp: 1 }));
    const todos = []; C.times.forEach(c => { if (c !== b && c !== meu && !c.selecao) c.jogadores.forEach(j => { if (ok(j, c)) todos.push({ j, c }); }); });
    const orc = this.orcamentoLigacao(C, l); todos.forEach(x => { x.p = this.pedido(C, x.j, x.c); x.cabe = x.p <= orc * .6 ? 1 : 0; }); todos.sort((x, y) => y.cabe - x.cabe || M.geral(y.j) - M.geral(x.j)).forEach(x => { if (v.length < 12 && (por[x.j.pos] = (por[x.j.pos] || 0) + 1) <= 3) v.push(x); });
    return v.map(x => ({ id: x.j.id, nome: x.j.nome, pos: x.j.pos, g: M.geral(x.j), idade: x.j.idade, clube: x.c ? x.c.nome : 'Livre', comp: !!x.comp, preco: this.pedido(C, x.j, x.c) }));
  },
  avaliarIndicacao(C, l, ids) { // o clube aceita os nomes que cabem no orçamento, na ordem pedida
    const orc = this.orcamentoLigacao(C, l), lista = this.indicaveis(C, l); let soma = 0; const aceitos = [], fora = [];
    (ids || []).slice(0, 3).forEach(id => { const x = lista.find(y => y.id === id) || (j => j && { id, nome: j.nome, preco: this.pedido(C, j, this.clubeDe(C, id)) })(this.jogador(C, id)); if (!x) return; if (soma + x.preco <= orc) { soma += x.preco; aceitos.push(x); } else fora.push(x); });
    return { orc, soma, aceitos, fora };
  },
  responderLigacao(C, aceitar, ids) { // devolve { ok, msg, clube }
    const l = this.ligacaoPendente(C); if (!l) return { ok: false, msg: 'A ligação caiu.' }; const b = this.time(C, l.clube); C.ligacao = null;
    if (!aceitar) { this.noticia(C, '📵', BT.um(C, 'ligacao.recusou', `Você recusou o convite do ${b.nome} por telefone.`, { b: b.nome }), 'clube'); return { ok: true, msg: `Você recusou o ${b.nome}.` }; }
    const av = this.avaliarIndicacao(C, l, ids);
    if (l.tipo === 'jogador') { const i = C.eu.propostas.findIndex(p => p.clube === l.clube); if (i < 0) return { ok: false, msg: 'A proposta já não vale.' }; if (!this.aceitarEu(C, i)) return { ok: false, msg: 'A janela está fechada: não deu para assinar.' }; }
    else { const h = this.donoLigacao(C, l); if (!h || !this.assumir(C, h, l.clube)) return { ok: false, msg: 'Não deu para assumir o clube.' }; }
    if (av.aceitos.length) { (C.promessas = C.promessas || []).push({ clube: l.clube, ids: av.aceitos.map(x => x.id), t: C.temporada, quem: l.tipo }); this.noticia(C, '📞', `Acordo por telefone: o ${b.nome} promete buscar ${av.aceitos.map(x => x.nome).join(', ')} na próxima janela.`, 'clube'); }
    return { ok: true, clube: b, aceitos: av.aceitos, msg: `Combinado com o ${b.nome}!` };
  },
  cumprirPromessas(C) { // na janela: o clube vai atrás de quem você indicou
    if (!C.promessas || !C.promessas.length) return; const rng = this.rng(C, 'promessas', C.data);
    C.promessas = C.promessas.filter(p => {
      const b = this.time(C, p.clube); if (!b) return false;
      p.ids.forEach(id => {
        const x = this.indice(C).get(id), j = x && x.j; if (!j) return; const nome = j.nome;
        if (x.t === b) return this.noticia(C, '✅', `${nome} já é do ${b.nome}: promessa cumprida.`, 'clube');
        const de = x.t, valor = this.pedido(C, j, de), dono = de && this.humano(C, de.id);
        const falha = j.eu || /^eu_/.test(id) || x.base || dono || (de && NV[de.div] - NV[b.div] > 8 && de.jogadores.filter(y => M.geral(y) > M.geral(j)).length < 3) || (this.humano(C, b.id) && b.jogadores.length >= E.elencoMax) || (de && !this.podeSair(de, j)) || !rng.chance(.85);
        if (falha) return this.noticia(C, '❌', `O ${b.nome} tentou, mas não conseguiu tirar ${nome} ${de ? 'do ' + de.nome : 'do mercado'}.`, 'clube');
        this.transferir(C, id, b.id, de ? valor : 0); if (this.humano(C, b.id) && de) this.lancar(b, 'Aporte da diretoria', valor);
        this.noticia(C, '✍️', `Promessa cumprida: o ${b.nome} contrata ${nome}${de ? ` por ${this.dinheiro(valor)}` : ''}, indicação ${p.quem === 'jogador' ? 'do seu craque' : 'do técnico'}.`, 'clube');
      });
      return false;
    });
  },
  mercadoDaData(C) { const r = antes.mercadoDaData.call(this, C); if (this.janela(C) && !C.soCopa) this.cumprirPromessas(C); return r; }
});

// ---------------- tela (só no navegador) ----------------
if (typeof document === 'undefined') return;
const U = () => WF.UI, esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let toque = null, somCtx = null;
function tocar(on) {
  clearInterval(toque); toque = null; if (somCtx) { try { somCtx.close(); } catch (e) { } somCtx = null; } if (!on || !U().op.som) return; let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const bip = () => { const t = ctx.currentTime; [0, .22].forEach(d => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = d ? 480 : 440; o.type = 'sine'; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.08, t + d + .03); g.gain.exponentialRampToValueAtTime(.0001, t + d + .2); o.connect(g).connect(ctx.destination); o.start(t + d); o.stop(t + d + .22); }); };
  bip(); toque = setInterval(bip, 1600); somCtx = ctx;
}
function chamada(l) {
  const u = U(), C = u.C, b = K.time(C, l.clube), p = K.propostaDaLigacao(C, l); if (!b || !p) { C.ligacao = null; return; }
  const el = document.createElement('div'); el.className = 'intro lig-tela'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `Chamada do ${b.nome}`); el.style.setProperty('--c1', b.cor); el.style.setProperty('--c2', b.cor2);
  el.innerHTML = `<div class="lig-fone"><p class="lig-chama"><span aria-hidden="true">📞</span> Chamada recebida</p><div class="lig-esc">${WF.Visual.escudo(b, 110)}</div><h2>${esc(b.nome)}</h2><p class="lig-quem">Presidente do clube · ${esc(K.nomeDiv(b.div))}</p><div class="lig-conversa" hidden aria-live="polite"></div><div class="lig-esc-op"></div><div class="lig-bts"><button class="lig-nao" type="button">✖ Recusar</button><button class="lig-sim" type="button">📞 Atender</button></div></div>`;
  document.body.appendChild(el); tocar(true); el.querySelector('.lig-sim').focus({ preventScroll: true });
  const conv = el.querySelector('.lig-conversa'), ops = el.querySelector('.lig-esc-op'), sair = depois => { tocar(false); el.remove(); u.salvar(); depois ? depois() : u.hub(); };
  const fala = (quem, txt) => { const q = document.createElement('p'); q.className = 'bal ' + (quem === 'eu' ? 'eu' : ''); q.innerHTML = `<small>${quem === 'eu' ? 'Você' : 'Presidente do ' + esc(b.nome)}</small>${esc(txt)}`; conv.appendChild(q); conv.scrollTop = conv.scrollHeight; };
  const escolhas = v => { ops.innerHTML = v.map(([t], i) => `<button type="button" class="btn ${i ? '' : 'ouro'}" data-e="${i}">${esc(t)}</button>`).join(''); ops.querySelectorAll('[data-e]').forEach(x => x.onclick = () => { fala('eu', v[+x.dataset.e][0]); ops.innerHTML = ''; setTimeout(v[+x.dataset.e][1], 450); }); };
  const recusar = () => { K.responderLigacao(C, false); fala('ele', BT.um(C, 'ligacao.recusa', 'Uma pena. A porta continua aberta.')); escolhas([['Desligar', () => sair()]]); };
  const fechar = ids => { const de = C.eu ? K.meuClube(C) : null, val = C.eu ? (C.eu.semClube ? 0 : K.valor(K.eu(C))) : 0, r = K.responderLigacao(C, true, ids); fala('ele', r.ok ? `${r.msg} ${r.aceitos && r.aceitos.length ? BT.um(C, 'ligacao.janela', 'Pode deixar: vamos atrás dos seus nomes na janela.') : BT.um(C, 'ligacao.bemvindo', 'Seja bem-vindo!')}` : r.msg);
    escolhas([['Desligar', () => sair(() => { if (!r.ok) return u.hub(); if (C.eu) { const a = C.eu.apresenta; C.eu.apresenta = null; u.salvar(); WF.TelaJogador.chegada(C, r.clube, de, val, a && a.rival); } else u.hub(); })]]); };
  const indicar = () => {
    const v = K.indicaveis(C, l), sel = new Set(); fala('ele', BT.um(C, 'ligacao.indique', 'Me diga até 3 nomes. Se couber no orçamento, a gente traz.'));
    ops.innerHTML = `<div class="lig-lista">${v.map(x => `<label class="lig-j"><input type="checkbox" value="${esc(x.id)}"><b>${esc(x.nome)}</b><span>${esc(x.pos)} · geral ${x.g} · ${x.idade} anos · ${esc(x.clube)}${x.comp ? ' · seu companheiro' : ''}</span><i>${K.dinheiro(x.preco)}</i></label>`).join('')}</div><button type="button" class="btn ouro" id="ligok" disabled>Essa é a minha condição</button>`;
    const bt = ops.querySelector('#ligok'); ops.querySelectorAll('input').forEach(i => i.onchange = () => { if (i.checked) { if (sel.size >= 3) { i.checked = false; return u.avisar('No máximo 3 jogadores.'); } sel.add(i.value); } else sel.delete(i.value); bt.disabled = !sel.size; bt.textContent = sel.size ? `Essa é a minha condição (${sel.size})` : 'Essa é a minha condição'; });
    bt.onclick = () => { const ids = [...sel], av = K.avaliarIndicacao(C, l, ids); fala('eu', `Eu quero ${av.aceitos.concat(av.fora).map(x => x.nome).join(', ')} no time.`); ops.innerHTML = '';
      setTimeout(() => { fala('ele', av.fora.length ? (av.aceitos.length ? `Dá para trazer ${av.aceitos.map(x => x.nome).join(' e ')}. ${av.fora.map(x => x.nome).join(' e ')} passa${av.fora.length > 1 ? 'm' : ''} do nosso orçamento de ${K.dinheiro(av.orc)}.` : `Nenhum deles cabe no orçamento de ${K.dinheiro(av.orc)}. Mas a proposta continua de pé.`) : `Fechado! Vamos atrás de ${av.aceitos.map(x => x.nome).join(', ')} na janela.`); escolhas([['Aceitar a proposta', () => fechar(ids)], ['Recusar', recusar]]); }, 600); };
  };
  el.querySelector('.lig-nao').onclick = () => { tocar(false); K.responderLigacao(C, false); sair(); };
  el.querySelector('.lig-sim').onclick = () => {
    tocar(false); el.classList.add('atendeu'); el.querySelector('.lig-bts').remove(); conv.hidden = false; el.querySelector('.lig-chama').textContent = '🟢 Em ligação';
    const nome = l.tipo === 'jogador' ? K.eu(C).nome : (K.donoLigacao(C, l) || {}).nome;
    fala('ele', BT.um(C, 'ligacao.alo', `Alô, ${nome}? Aqui é o presidente do ${b.nome}. Tem um minuto?`, { n: nome, b: b.nome }));
    escolhas([['Pode falar', () => { fala('ele', `Queremos você: ${p.txt}.`); setTimeout(() => { fala('ele', BT.um(C, 'ligacao.mais', 'E mais: vamos montar o time em volta de você. Pode indicar quem quer ao seu lado.')); escolhas([['Quero indicar jogadores', indicar], ['Aceito do jeito que está', () => fechar([])], ['Não, obrigado', recusar]]); }, 700); }], ['Agora não', recusar]]);
  };
}
let espera = 0;
function conferir() { // chamado no fim do painel (técnico e jogador); se houver outra tela aberta, tenta de novo daqui a pouco
  clearTimeout(espera); const u = U(), C = u && u.C; if (!C || C.soCopa || (WF.Rede && WF.Rede.ativa)) return;
  const l = K.ligacaoPendente(C), meu = l && (l.tipo === 'jogador' ? !!C.eu : !C.eu && u.H().nome === l.h), tv = C.tvMercado && !C.tvMercado.visto && u.op.plantao;
  if (!(meu && l.tocou !== C.data + '.' + C.temporada) && !tv) return;
  if (!document.querySelector('#app .topo .abas') || document.querySelector('.intro,.assina,.dfifa,.cid-obra') || !u.modal.hidden) { espera = setTimeout(conferir, 1500); return; }
  if (WF.MercadoTela && WF.MercadoTela.conferirTV()) return;
  if (!meu) return; l.tocou = C.data + '.' + C.temporada; u.salvar(); chamada(l);
}
WF.Ligacoes = { conferir, chamada };
})(typeof window !== 'undefined' ? window : globalThis);
