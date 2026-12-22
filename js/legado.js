/* LEGADO: jogador que não quer sair do clube e vai se aposentar nele, homenagem na despedida e a opinião do auxiliar em cada renovação.
   Completa a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, KC = raiz.WFM.COMPETICOES;
const antes = {}; for (const k of ['querVir', 'transferir', 'pedeRenovar', 'encerrar', 'aposentar', 'novaTemporada', 'antesDoJogo', 'numerar', 'dispensar', 'limparVida', 'assumir']) antes[k] = K[k];
const mexe = (j, v) => { j.moral = M.clamp(Math.round(j.moral + v), 20, 100); };
K.FALAS.raiz = { ico: '❤️', ops: ['Prometer que ele se aposenta aqui', 'Agradecer o carinho', 'Dizer que futebol muda rápido'], cria: (C, t) => `Professor, não quero jogar em nenhum outro lugar. Quero encerrar a carreira com a camisa do ${t.nome}.`,
  faz: [(C, h, t, j) => { mexe(j, 14); K.torcer(h, 5); j.fim = Math.max(K.contratoDe(C, j), C.temporada + 1); return `${j.nome} se emocionou. O contrato dele vai até ${K.anoContrato(C, j)} e a torcida adorou.`; }, (C, h, t, j) => { mexe(j, 6); K.torcer(h, 2); return `${j.nome} sorriu: “Aqui é a minha casa.”`; }, (C, h, t, j) => { mexe(j, -10); K.torcer(h, -3); return `${j.nome} ficou triste, mas não pensa em sair.`; }] };
Object.assign(K, {
  // ---------- quem ficou com a cara do clube ----------
  fiel: (j, t) => !!(j && j.fiel && (!t || j.fiel === t.id)),
  marcarFieis(C) { // começa com alguns veteranos; a cada ano, mais alguém cria raiz
    const primeira = !C.raizes; C.raizes = C.temporada; const r = this.rng(C, 'raizes'), P = primeira ? .2 : .07;
    C.times.forEach(t => { const hum = this.humano(C, t.id), nv = this.nivel(t); t.jogadores.forEach(j => { if (j.fiel && j.fiel !== t.id) delete j.fiel; if (j.fiel || j.idade < (primeira ? 30 : 29) || !r.chance(P + (M.geral(j) >= nv + 1 ? .08 : 0) + (j.hist && j.hist[2] >= 3 ? .2 : 0))) return; j.fiel = t.id; if (hum && !primeira) this.noticia(C, '❤️', `${j.nome}, ${j.idade} anos, avisa: “Quero me aposentar no ${t.nome}.”`, 'clube'); }); });
  },
  recusaSair(t, j) { return this.fiel(j, t) ? `${j.nome} não quer sair: “Vou me aposentar no ${t.nome}.”` : ''; },
  querVir(C, j, de, para) { return !(de && j.fiel === de.id && para && para.id !== de.id) && antes.querVir.call(this, C, j, de, para); },
  transferir(C, id, para, valor) { const x = this.indice(C).get(id), j = x && x.j; if (j) { delete j.fiel; delete j.hist; } return antes.transferir.call(this, C, id, para, valor); },
  dispensar(C, t, j) { const f = this.fiel(j, t), e = antes.dispensar.call(this, C, t, j), h = this.humano(C, t.id); if (!e && f && h) { this.torcer(h, -10); this.noticia(C, '💔', `A torcida do ${t.nome} não perdoa: ${j.nome} queria se aposentar no clube e foi dispensado.`, 'clube'); } return e; },
  pedeRenovar(C, t, j) { const p = antes.pedeRenovar.call(this, C, t, j); if (!this.fiel(j, t)) return p; const k = .88; return { ...p, anos: Math.max(1, Math.min(2, p.anos)), sal: Math.round(p.sal * k * 100) / 100, salario: Math.round(p.salario * k), luvas: Math.max(1, Math.round(p.luvas * .4)), quer: true, fiel: true }; },
  // ---------- o auxiliar opina em cada renovação ----------
  opiniaoRenovar(C, t, j) { // v: sim, menos ou nao
    const g = M.geral(j), nv = this.nivel(t), p = this.pedeRenovar(C, t, j), igual = t.jogadores.filter(x => x.pos === j.pos && !x.semAcordo), lugar = igual.filter(x => x !== j && M.geral(x) > g).length + 1, min = { GOL: 2, ZAG: 4, LAT: 3, MEI: 5, ATA: 4 }[j.pos], tit = { GOL: 1, ZAG: 2, LAT: 2, MEI: 4, ATA: 3 }[j.pos], base = t.base.filter(b => b.pos === j.pos && M.geral(b) >= g - 8 && b.pot >= g + 3).sort((a, b) => b.pot - a.pot)[0], media = this.folha(t) / Math.max(1, t.jogadores.length), caro = p.salario > media * 2.2 && g < nv + 4, R = (v, txt) => ({ v, txt });
    if (!p.quer) return R('nao', j.moral < 45 ? 'Hoje ele não assina. Converse com ele, melhore o humor e tente de novo.' : 'Ele quer um clube maior. Se aparecer oferta, é melhor vender agora do que perder de graça.');
    if (p.luvas > t.caixa) return R('menos', 'Eu queria que ficasse, mas o caixa não cobre. Tente por menos ou venda alguém antes.');
    if (this.fiel(j, t)) return g >= nv - 7 ? R('sim', 'Ele ama o clube, pede pouco e quer parar aqui. A torcida vai agradecer.') : R('menos', 'Já não rende como antes, mas é a cara do clube. Um ano barato e uma bela despedida.');
    if (j.idade <= 23 && j.pot >= g + 4) return R('sim', `Tem ${j.idade} anos e pode crescer até uns ${Math.round(j.pot / 2) * 2}. Contrato longo, sem pensar duas vezes.`);
    if (igual.length <= min && j.idade < 34) return R('sim', `Só temos ${igual.length} na posição. Sem ele, precisamos contratar.`);
    if (lugar <= tit && j.idade <= 31) return caro ? R('menos', 'É titular, mas o salário pesa na folha. Ofereça um pouco menos.') : R('sim', 'É titular e está em boa idade. Trocar por outro sai mais caro.');
    if (lugar <= tit) return j.idade >= 35 ? R('menos', `Ainda é titular, mas tem ${j.idade} anos e cai de rendimento. Só por menos.`) : R('sim', 'Segue titular e ajuda os mais novos. Um contrato curto resolve.');
    if (base) return R('nao', `Na base temos ${base.nome}, que pode passar dele. Deixe sair e abra a vaga.`);
    if (g < nv - 6 || j.idade >= 33) return R('nao', `${j.idade >= 33 ? `Tem ${j.idade} anos e` : 'Ele'} é só a ${lugar}ª opção da posição. O salário rende mais em outro jogador.`);
    return caro ? R('menos', 'É bom reserva, mas pede salário de titular. Ofereça menos.') : R('menos', 'É um reserva útil. Vale renovar, se ele aceitar um pouco menos.');
  },
  // ---------- homenagem a quem se aposenta no clube ----------
  golsDe(C, id) { let n = 0; for (const k in C.artilharia) if (!this.ehSelecao || !this.ehSelecao(k)) n += C.artilharia[k][id] || 0; return n; },
  encerrar(C) {
    C.humanos.forEach(h => { if (h.clube) this.time(C, h.clube).jogadores.forEach(j => { const a = j.hist || [0, 0, 0]; j.hist = [a[0] + j.jogos, a[1] + this.golsDe(C, j.id), a[2] + 1]; }); }); antes.encerrar.call(this, C);
  },
  aposentar(C) {
    antes.aposentar.call(this, C); const param = new Set(C.aposentam), fora = [];
    C.times.forEach(t => {
      const h = this.humano(C, t.id), v = t.jogadores.filter(j => param.has(j.id)); if (!h) { v.forEach(j => { if (this.fiel(j, t) && M.geral(j) >= 70) fora.push({ j, t }); }); return; }
      for (const j of v) { const a = j.hist || [j.jogos, 0, 1], g = M.geral(j), idolo = this.fiel(j, t) || a[0] >= 70 || g >= this.nivel(t) + 4; (h.homenagens = h.homenagens || []).push({ id: j.id, time: t.id, nome: j.nome, pos: j.pos, idade: j.idade, g, num: j.num || 10, pele: j.pele || 0, cabelo: j.cabelo || 0, jogos: a[0], gols: a[1], anos: a[2], fiel: this.fiel(j, t) ? 1 : 0, idolo: idolo ? 1 : 0, ano: this.ano(C) }); this.noticia(C, '👏', `${j.nome} se aposenta no ${t.nome}. O clube prepara uma homenagem.`, 'clube'); }
      if (h.homenagens) h.homenagens = h.homenagens.sort((a, b) => b.idolo - a.idolo || b.g - a.g).slice(0, 4);
    });
    fora.sort((a, b) => M.geral(b.j) - M.geral(a.j)).slice(0, 3).forEach(({ j, t }) => this.noticia(C, '👏', `O ${t.nome} homenageia ${j.nome}, que se aposenta no clube aos ${j.idade} anos. Teve volta olímpica e camisa emoldurada.`, 'geral', 'Homenagem'));
  },
  opcoesHomenagem(C, h, x) { const t = this.time(C, x.time), custo = Math.max(20, Math.round(Math.max(0, t.caixa) * .004)); return [['volta', 'Volta olímpica com a torcida', 'De graça. Torcida e elenco aplaudem.'], ['placa', `Placa no estádio (${this.dinheiro(custo)})`, 'Fica na sala de troféus para sempre.', custo]].concat(x.idolo && x.num !== 1 && !(t.camisas || []).includes(x.num) && (t.camisas || []).length < 5 ? [['camisa', `Aposentar a camisa ${x.num}`, 'Ninguém mais usa este número. A torcida vai à loucura.']] : []); },
  homenagear(C, h, modo) {
    const x = h.homenagens && h.homenagens.shift(); if (!x) return ''; const t = this.time(C, x.time), o = this.opcoesHomenagem(C, h, x).find(y => y[0] === modo) || ['volta'], k = x.idolo ? 1 : .5; (t.lendas = t.lendas || []).unshift({ nome: x.nome, pos: x.pos, num: x.num, jogos: x.jogos, gols: x.gols, ano: x.ano, modo: o[0], pele: x.pele, cabelo: x.cabelo }); t.lendas.length = Math.min(20, t.lendas.length);
    if (o[0] === 'placa') this.lancar(t, 'Homenagens', -o[3]); if (o[0] === 'camisa') (t.camisas = t.camisas || []).push(x.num); this.torcer(h, { volta: 3, placa: 5, camisa: 9 }[o[0]] * k); this.animar(t, 3 * k);
    const txt = { volta: `${x.nome} dá a volta olímpica e se despede da torcida do ${t.nome}.`, placa: `${x.nome} ganha uma placa no estádio do ${t.nome}.`, camisa: `O ${t.nome} aposenta a camisa ${x.num} em homenagem a ${x.nome}.` }[o[0]]; this.noticia(C, '👏', txt, 'clube', 'Homenagem'); return txt;
  },
  numerar(t, j) { antes.numerar.call(this, t, j); const c = t.camisas; if (!c || !c.includes(j.num)) return; const us = new Set(t.jogadores.filter(x => x !== j).map(x => x.num).concat(c)); let n = 2; while (us.has(n)) n++; j.num = n; },
  puxarRaiz(C, h) { if (!h.clube || h.conversa || h.raiz === C.temporada || C.data < 8) return; const t = this.time(C, h.clube), v = t.jogadores.filter(j => this.fiel(j, t)).sort((a, b) => M.geral(b) - M.geral(a)); if (!v.length || !this.rng(C, 'raiz', h.nome, C.data).chance(.12)) return; h.raiz = C.temporada; h.conversa = { tipo: 'raiz', j: v[0].id, x: null, txt: K.FALAS.raiz.cria(C, t, v[0]), vence: C.data + 4 }; },
  novaTemporada(C) { C.humanos.forEach(h => { while (h.homenagens && h.homenagens.length) this.homenagear(C, h, 'volta'); }); const r = antes.novaTemporada.call(this, C); this.marcarFieis(C); return r; },
  antesDoJogo(C) { if (!C.raizes) this.marcarFieis(C); const r = antes.antesDoJogo.call(this, C); C.humanos.forEach(h => this.puxarRaiz(C, h)); return r; },
  assumir(C, h, id) { const ok = antes.assumir.call(this, C, h, id); if (ok) h.homenagens = []; return ok; }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
