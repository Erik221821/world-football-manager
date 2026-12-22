/* LEILÃO DE JOGADORES: na janela, alguns clubes colocam jogadores em leilão. Os clubes do computador dão lances até o limite
   de cada um; a pessoa entra na disputa lance a lance. Também dá para leiloar um jogador seu. Sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA, lim = (v, a, b) => M.clamp(v, a, b);
const antes = { avancar: K.avancar };
const passo = v => Math.max(5, Math.round(v * .05 / 5) * 5); // lance mínimo: 5% do lance atual

Object.assign(K, {
  leiloes(C) { C.leiloes = (C.leiloes || []).filter(l => { const x = this.indice(C).get(l.jogador); return x && (x.t ? x.t.id : null) === l.de && l.fim >= C.data && !C.fim; }); return C.leiloes; },
  gerarLeiloes(C) { // até 3 jogadores em leilão por data de janela
    if (!this.janela(C) || C.fim || C.soCopa) return; const v = this.leiloes(C); if (v.length >= 3) return; const r = this.rng(C, 'leilao', C.data), h = C.humanos[0], meuT = h && this.time(C, h.clube), base = meuT ? this.nivel(meuT) : 70;
    const cand = []; C.times.forEach(t => { if (this.humano(C, t.id) || t.selecao || t.jogadores.length < 18) return; t.jogadores.forEach(j => { const g = M.geral(j); if (g >= base - 6 && g <= base + 9 && j.idade < 33 && !v.some(l => l.jogador === j.id) && (!meuT || this.querVir(C, j, t, meuT))) cand.push([j, t]); }); });
    for (let i = v.length; i < 3 && cand.length; i++) { const [j, t] = cand.splice(r.int(cand.length), 1)[0], val = this.valor(j); v.push({ id: (C.prox = (C.prox || 1) + 1), jogador: j.id, de: t.id, min: Math.max(5, Math.round(val * r.entre(.6, .8) / 5) * 5), fim: C.data + 2 + r.int(3) }); }
  },
  avancar(C, op) { const r = antes.avancar.call(this, C, op); if (!C.eu) try { this.gerarLeiloes(C); } catch (e) { /* sem leilão nesta data */ } return r; },
  interessados(C, j, de, semId, chave) { // clubes do computador com dinheiro e vaga, e o limite de cada um
    const r = this.rng(C, 'lances', j.id, chave || ''), val = this.valor(j), g = M.geral(j);
    return C.times.filter(t => t.id !== de && t.id !== semId && !this.humano(C, t.id) && !t.selecao && t.jogadores.length < E.elencoMax && (t.caixa || 0) > val * .5 && Math.abs(this.nivel(t) - g) < 9)
      .map(t => ({ id: t.id, max: Math.round(Math.min(t.caixa * .7, val * r.entre(.75, 1.45)) / 5) * 5, fora: false })).filter(x => x.max > 0).sort(() => r() - .5).slice(0, 2 + r.int(3));
  },
  abrirLeilao(C, h, lid) {
    const l = this.leiloes(C).find(x => x.id === lid); if (!l) return { erro: 'Este leilão já terminou.' }; const x = this.indice(C).get(l.jogador), j = x.j, para = this.time(C, h.clube);
    if (!this.querVir(C, j, x.t, para)) return { erro: `${j.nome} não quer jogar no ${para.nome}.` }; if (this.exigeJ && this.exigeJ(j) > this.moral(C, h)) return { erro: `${j.nome} só aceita um técnico com moral ${this.exigeJ(j)}.` };
    if (para.jogadores.length >= E.elencoMax) return { erro: `O elenco já tem ${E.elencoMax} jogadores.` }; if (para.caixa < l.min) return { erro: 'O caixa não cobre nem o lance mínimo.' };
    return { lid, jogador: j.id, de: l.de, lance: l.min, lider: null, rivais: this.interessados(C, j, l.de, h.clube, lid), log: [`Leilão aberto. Lance mínimo: ${this.dinheiro(l.min)}.`], fim: false, rodada: 0 };
  },
  lanceRivais(C, st) { // os clubes do computador respondem: quem ainda pode cobrir o lance, cobre
    const v = st.rivais.filter(x => !x.fora && x.id !== st.lider), nv = st.lance + (st.lider ? passo(st.lance) : 0), r = this.rng(C, 'lanceR', st.jogador, st.rodada);
    v.forEach(x => { if (x.max < nv) { x.fora = true; st.log.unshift(`${this.time(C, x.id).nome} desistiu.`); } }); const vivos = v.filter(x => !x.fora); if (!vivos.length) return false;
    const q = vivos[r.int(vivos.length)], sobe = Math.min(q.max, nv + (r() < .35 ? passo(nv) : 0)); st.lance = sobe; st.lider = q.id; st.log.unshift(`${this.time(C, q.id).nome} dá ${this.dinheiro(sobe)}.`); return true;
  },
  lanceLeilao(C, h, st, mais) { // mais = quanto a pessoa sobe além do lance mínimo
    if (st.fim) return st; const para = this.time(C, h.clube), v = st.lider ? st.lance + passo(st.lance) + (mais || 0) : st.lance + (mais || 0);
    if (v > para.caixa) { st.log.unshift('O seu caixa não cobre este lance.'); return st; } st.lance = v; st.lider = h.clube; st.rodada++; st.log.unshift(`Você dá ${this.dinheiro(v)}.`);
    if (!this.lanceRivais(C, st)) return this.fecharLeilao(C, h, st); return st;
  },
  passarLeilao(C, h, st) { // a pessoa não cobre: os outros brigam entre si até sobrar um
    st.rodada++; if (st.lider === h.clube) return this.fecharLeilao(C, h, st); if (!st.lider && !this.lanceRivais(C, st)) { st.fim = true; st.log.unshift('Ninguém deu lance. O jogador fica no clube.'); return st; }
    for (let i = 0; i < 40 && this.lanceRivais(C, st); i++) st.rodada++; return this.fecharLeilao(C, h, st);
  },
  fecharLeilao(C, h, st) {
    st.fim = true; C.leiloes = (C.leiloes || []).filter(l => l.id !== st.lid); const x = this.indice(C).get(st.jogador); if (!x || !st.lider) return st; const j = x.j, de = x.t;
    if (st.lider === h.clube) { if (this.time(C, h.clube).caixa < st.lance) { st.log.unshift('O caixa não cobre o lance. Leilão cancelado.'); st.lider = null; return st; } this.transferir(C, j.id, h.clube, st.lance); st.ganhei = true; st.log.unshift(`🔨 Vendido! ${j.nome} é seu por ${this.dinheiro(st.lance)}.`); this.noticia(C, '🔨', `${this.time(C, h.clube).nome} vence o leilão e leva ${j.nome} por ${this.dinheiro(st.lance)}.`, 'clube', 'Leilão'); }
    else { const t = this.time(C, st.lider); this.transferir(C, j.id, t.id, st.lance); st.log.unshift(`🔨 Vendido para o ${t.nome} por ${this.dinheiro(st.lance)}.`); this.noticia(C, '🔨', `${t.nome} leva ${j.nome} em leilão por ${this.dinheiro(st.lance)}${de ? `, que saiu do ${de.nome}` : ''}.`, 'geral', 'Leilão'); }
    return st;
  },
  leiloarMeu(C, h, id, min) { // o seu jogador vai a leilão: os clubes disputam e o maior lance leva
    const t = this.time(C, h.clube), x = this.indice(C).get(id); if (!x || x.t !== t) return { erro: 'Jogador indisponível.' }; if (!this.janela(C)) return { erro: 'A janela está fechada.' }; const j = x.j, nega = this.recusaSair && this.recusaSair(t, j); if (nega) return { erro: nega };
    if (t.jogadores.length <= E.elencoMin) return { erro: `O elenco precisa de pelo menos ${E.elencoMin} jogadores.` }; min = Math.max(1, Math.round(min || this.valor(j) * .7));
    const st = { jogador: id, de: t.id, lance: min, lider: null, rivais: this.interessados(C, j, t.id, null, 'meu' + C.data), log: [`Leilão de ${j.nome}. Lance mínimo: ${this.dinheiro(min)}.`], rodada: 0 };
    for (let i = 0; i < 60 && this.lanceRivais(C, st); i++) st.rodada++; if (!st.lider) return { erro: 'Nenhum clube deu o lance mínimo.', log: st.log };
    this.transferir(C, id, st.lider, st.lance); const b = this.time(C, st.lider); this.noticia(C, '🔨', `${j.nome} é leiloado pelo ${t.nome} e vai para o ${b.nome} por ${this.dinheiro(st.lance)}.`, 'clube', 'Leilão'); return { ok: true, valor: st.lance, para: b.nome, log: st.log };
  }
});
})(typeof window !== 'undefined' ? window : globalThis);
