/* REVELAÇÕES DA BASE E APRESENTAÇÕES
   - o garoto muito bom sobe antes dos 20 anos (a conta está em autoriza, em vestiario.js);
   - o auxiliar pode subir por conta própria quem já está pronto (dá para desligar na tela da base);
   - quem está pronto e não ganha chance fica insatisfeito: avisa, reclama e outro clube pode levar;
   - toda chegada (compra, sem clube, empréstimo, leilão, base) entra na fila C.apresentar, e a tela mostra a assinatura e as fotos (js/assinatura.js). */
(function (raiz) {
'use strict';
const WF = raiz.WFM, K = WF.Carreira, M = WF.Motor; if (!K) return;
const antes = {}; for (const k of ['transferir', 'promover', 'vidaDaData', 'devolverEmprestimos']) antes[k] = K[k];
const TRISTE = 45, SAI = 34; // moral: abaixo disto ele reclama; abaixo do segundo número, outro clube já pode levar
const mexe = (j, v) => { j.moral = M.clamp(Math.round((j.moral === undefined ? 70 : j.moral) + v), 20, 100); };
let calado = 0;

Object.assign(K, {
  BASE_TRISTE: TRISTE, BASE_SAI: SAI,
  apresentar(C, x) { // x = { j, t, de, valor, base, aux, emp }: guarda só ids, para caber no save
    if (C.eu || calado) return; C.apresentar = (C.apresentar || []).filter(y => y.j !== x.j).concat(x).slice(-4);
  },
  proximaApresentacao(C, clube) { // tira da fila a primeira do clube; quem já saiu do time não aparece
    const v = C.apresentar || []; for (let i = 0; i < v.length; i++) { const x = v[i]; if (x.t !== clube) continue; v.splice(i--, 1); const t = this.time(C, clube), j = t && t.jogadores.find(y => y.id === x.j); if (j) return { ...x, j, t, de: x.de ? this.time(C, x.de) : null }; } return null;
  },
  jaApresentou(C, id) { if (C && C.apresentar) C.apresentar = C.apresentar.filter(x => x.j !== id); },
  transferir(C, id, para, valor) {
    const x = this.indice(C).get(id), de = x && x.t ? x.t.id : null, r = antes.transferir.call(this, C, id, para, valor);
    if (x && para && this.humano(C, para) && this.time(C, para).jogadores.includes(x.j)) this.apresentar(C, { j: id, t: para, de, valor: valor || 0 }); return r;
  },
  devolverEmprestimos(C) { calado++; try { return antes.devolverEmprestimos.apply(this, arguments); } finally { calado--; } }, // voltou do empréstimo: já era do clube
  promover(C, t, j, aux) { const e = antes.promover.call(this, C, t, j); if (!e) { delete j.pedeVez; delete j.papoBase; if (this.humano(C, t.id)) this.apresentar(C, { j: j.id, t: t.id, base: 1, aux: aux ? 1 : 0 }); } return e; },
  // ---------- o que o garoto sente ----------
  humorBase(C, t, j) { // para a tela: '' quando está tudo bem
    const m = j.moral === undefined ? 70 : j.moral; return m < SAI ? 'sai' : m < TRISTE ? 'triste' : '';
  },
  conversarBase(C, t, j) { // pedir paciência: acalma, mas não para sempre
    const agora = C.temporada * 1000 + C.data; if (agora - (j.papoBase || -99) < 6) return 'Vocês conversaram há pouco. Agora ele quer ver acontecer.'; j.papoBase = agora; mexe(j, 14); return `${j.nome} ouviu você e ficou mais calmo. Mas ele quer uma chance logo.`;
  },
  sairDaBase(C, t, j, b, valor) { // outro clube leva: paga a formação
    t.base.splice(t.base.indexOf(j), 1); C.livres.push(j); this.mudou(C); if (valor) this.lancar(t, 'Vendas', valor); this.transferir(C, j.id, b.id, valor); for (const k of ['pedeVez', 'papoBase']) delete j[k];
    this.noticia(C, '💔', `${j.nome}, ${j.idade} anos, cansou de esperar uma chance no ${t.nome} e vai jogar no ${b.nome}${valor ? ` por ${this.dinheiro(valor)}` : ''}.`, 'clube', 'Perdemos a joia');
  },
  baseDaData(C, h) { // chamado uma vez por data
    const t = this.time(C, h.clube); if (!t || !t.base || !t.base.length) return; const rng = this.rng(C, 'revelacoes', t.id, C.data), nv = this.nivel(t);
    const prontos = t.base.filter(j => j.idade >= 16 && this.autoriza(C, t, j).ok);
    for (const j of prontos) { // já joga o bastante para subir: a paciência diminui a cada data
      mexe(j, -(M.geral(j) >= nv - 5 ? 2 : 1) - (rng() < .3 ? 1 : 0)); const m = j.moral;
      if (m < TRISTE && !j.pedeVez) { j.pedeVez = 1; this.noticia(C, '😠', `${j.nome}, ${j.idade} anos, está insatisfeito na base do ${t.nome}. Ele quer subir para o time principal, e outros clubes já perguntam por ele.`, 'clube'); }
      else if (m >= TRISTE + 12) delete j.pedeVez;
    }
    const triste = prontos.filter(j => j.moral < SAI && j.pedeVez).sort((a, b) => a.moral - b.moral)[0];
    if (triste && rng.chance(.3)) { const g = M.geral(triste), v = C.times.filter(b => b !== t && !this.humano(C, b.id) && this.nivel(b) <= g + 14 && this.nivel(b) >= g - 4 && b.jogadores.length < 27); if (v.length) return this.sairDaBase(C, t, triste, rng.item(v), Math.max(1, Math.round(this.valor(triste) * .6))); }
    if (h.subirAuto === false || t.jogadores.length >= WF.ECONOMIA.elencoMax - 2) return;
    const sobe = prontos.filter(j => { const g = M.geral(j); return g >= nv - 5 || j.pot >= nv + 5 && g >= nv - 9; }).sort((a, b) => M.geral(b) + b.pot * .5 - M.geral(a) - a.pot * .5)[0]; // só quem é bom de verdade
    if (sobe && rng.chance(.28) && !this.promover(C, t, sobe, true)) { mexe(sobe, 10); this.noticia(C, '🧠', `O auxiliar subiu ${sobe.nome}, de ${sobe.idade} anos, para o time principal do ${t.nome}: “Ele está pronto.”`, 'clube'); }
  },
  vidaDaData(C, c) { antes.vidaDaData.call(this, C, c); if (C.eu || C.soCopa) return; C.humanos.forEach(h => { if (h.clube) this.baseDaData(C, h); }); }
});
})(typeof window !== 'undefined' ? window : globalThis);
