/* MAIS CARREIRA DE JOGADOR (ideias da pesquisa sobre modos carreira): rival pessoal da temporada com duelos,
   lesão com escolha de tratamento, conquistas da carreira e a noite de gala com discurso quando você ganha prêmio.
   Também dá impulsos (impulsos.js) de prêmio: desafios e metas cumpridos, conquistas, gala e presente no começo.
   Campos novos ficam em C.eu.extra e nascem sozinhos em saves antigos. Tudo é ficção. Sem tela. */
(function (raiz) {
'use strict';
const W = raiz.WFM, { Motor: M, Dados: D, Carreira: K } = W, lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10;
const IMP = () => raiz.Impulsos || W.Impulsos;
const antes = {}; for (const k of ['avancar', 'depoisDoJogoEu', 'encerrar', 'premiarEu', 'nascerEu', 'validarEu']) antes[k] = K[k];
const ex = C => C.eu && C.eu.id && C.eu.id !== 'eu_1' ? [C.eu.id] : [];
function prep(e) { if (!e) return null; const x = e.extra = e.extra || {}; x.conq = x.conq || {}; x.rivHist = x.rivHist || []; if (typeof x.mvp !== 'number') x.mvp = 0; if (typeof x.rivV !== 'number') x.rivV = 0; return x; }
const base = () => { const E = W.ECONOMIA; return E && K.valorBase ? Math.max(60, E.salario * K.valorBase(66)) : 100; };
const aviso = (C, txt) => { if (K.vidaEu) { const v = K.vidaEu(C); (v.avisos = v.avisos || []).push(txt); } };
function ganhaImpulso(C, motivo, r, n) { // dá um impulso e avisa
  const I = IMP(); if (!I) return null; const id = I.sortear(r ? r.entre(0, 1) : Math.random()), it = I.item(id); I.dar(id, n || 1); if (C && C.eu) aviso(C, `⚡ Você ganhou ${n > 1 ? n + 'x ' : ''}${it.icone} ${it.nome} (${motivo}). Use na partida.`); return id;
}
function mexe(C, o) { // efeitos simples: conf, torcida, fama, img, moral
  const e = C.eu, j = K.eu(C); if (o.conf) e.conf = r1(lim(e.conf + o.conf, 0, 100)); if (o.torcida) e.torcida = r1(lim(e.torcida + o.torcida, 0, 100)); if (o.fama) e.fama = r1(lim(e.fama + (o.fama > 0 ? o.fama * Math.max(.2, 1 - e.fama / 130) : o.fama), 0, 100));
  if (o.img && K.vidaEu) { const v = K.vidaEu(C); v.img = r1(lim(v.img + o.img, 0, 100)); } if (o.moral && j) j.moral = lim(Math.round(j.moral + o.moral), 20, 100); if (o.din) e.din = Math.round(e.din + o.din);
}
const efeitoTxt = o => { const N = { conf: 'Técnico', torcida: 'Torcida', fama: 'Fama', img: 'Imagem', moral: 'Ânimo' }; return Object.entries(o).filter(([k]) => N[k]).map(([k, v]) => `${N[k]} ${v > 0 ? '▲' : '▼'}${Math.abs(v)}`).join(' · '); };
const clubeDe = (C, id) => C.times.find(t => t.jogadores.some(p => p.id === id)) || null;

/* ---------- conquistas da carreira ---------- */
const CONQ = [
  ['estreia', '👕', 'Estreia', 'Jogar a primeira partida profissional', (C, e) => e.carreira.jogos >= 1],
  ['gol1', '⚽', 'O primeiro a gente nunca esquece', 'Marcar o primeiro gol', (C, e) => e.carreira.gols >= 1],
  ['hat', '🎩', 'Hat-trick', 'Fazer 3 gols num jogo', (C, e, x) => !!x.hat],
  ['gols50', '🔥', 'Artilheiro', 'Chegar a 50 gols na carreira', (C, e) => e.carreira.gols >= 50],
  ['gols100', '💯', 'Cem gols', 'Chegar a 100 gols na carreira', (C, e) => e.carreira.gols >= 100, 2],
  ['gols250', '👑', 'Rei do gol', 'Chegar a 250 gols na carreira', (C, e) => e.carreira.gols >= 250, 3],
  ['assist50', '🎁', 'Garçom', 'Dar 50 assistências na carreira', (C, e) => e.carreira.assist >= 50],
  ['jogos100', '💪', 'Cem jogos', 'Jogar 100 partidas', (C, e) => e.carreira.jogos >= 100],
  ['jogos300', '🏛️', 'Veterano', 'Jogar 300 partidas', (C, e) => e.carreira.jogos >= 300, 2],
  ['mvp10', '🏅', 'Dono do jogo', 'Ser o melhor em campo 10 vezes', (C, e, x) => x.mvp >= 10],
  ['titulo1', '🏆', 'Campeão', 'Ganhar o primeiro título', (C, e) => e.temporadas.some(t => t.tit && t.tit.length)],
  ['titulos5', '🏆', 'Colecionador de taças', 'Ganhar 5 títulos', (C, e) => e.temporadas.reduce((s, t) => s + (t.tit ? t.tit.length : 0), 0) >= 5, 2],
  ['premio1', '🌟', 'Premiado', 'Ganhar um prêmio individual', (C, e) => e.temporadas.some(t => t.pr && t.pr.length)],
  ['selecao', '🌍', 'Camisa do país', 'Jogar pela seleção', (C, e) => !!(e.sel && e.sel.jogos >= 1)],
  ['capitao', '©️', 'Capitão', 'Usar a braçadeira de capitão', (C, e) => !!e.cap],
  ['rival', '⚔️', 'Rival vencido', 'Terminar a temporada na frente do seu rival', (C, e, x) => x.rivV >= 1],
  ['volta', '🦵', 'Volta por cima', 'Voltar de uma lesão de 5 jogos ou mais', (C, e, x) => !!x.voltou],
  ['milhao', '📱', 'Um milhão', 'Chegar a 1 milhão de seguidores', C => !!(K.seguidoresEu && K.seguidoresEu(C) >= 1e6)],
  ['fama80', '✨', 'Superestrela', 'Chegar a fama 80', (C, e) => e.fama >= 80, 2],
  ['rico', '💰', 'Primeiro milhão', 'Juntar R$ 1 milhão', (C, e) => e.din >= 1000],
  ['geral85', '⭐', 'Classe mundial', 'Chegar a geral 85', (C, e, x, j) => !!j && M.geral(j) >= 85, 2]
];
/* ---------- lesão: três jeitos de tratar ---------- */
const TRAT = [
  { k: 'fisio', ico: '🩺', nome: 'Fisioterapia do clube', txt: 'Grátis e sem risco. Volta no tempo normal.', ef: { conf: 1 } },
  { k: 'clinica', ico: '🏥', nome: 'Clínica particular', txt: 'Você paga, mas volta quase na metade do tempo.', preco: .035 },
  { k: 'infiltra', ico: '💉', nome: 'Voltar já (infiltração)', txt: 'Joga no próximo jogo, mas pode piorar e ficar mais tempo fora.', risco: .4 }
];
/* ---------- discursos da gala ---------- */
const GALA = [
  ['👪 Agradecer à família', 'Esse prêmio é da minha mãe, que fez de tudo para eu ter uma chuteira.', { torcida: 3, img: 3, fama: 1 }],
  ['🏟️ Dedicar à torcida', 'Torcida, isso aqui é de vocês. Obrigado por cantar o meu nome.', { torcida: 6, fama: 1 }],
  ['🤝 Dividir com o elenco', 'Ninguém ganha nada sozinho. Esse prêmio é do grupo inteiro.', { conf: 5, moral: 6, img: 1 }],
  ['😎 Provocar o rival', 'Teve gente que duvidou. Esse prêmio é a minha resposta.', { fama: 4, img: -3, torcida: 1 }]
];

Object.assign(K, {
  CONQUISTAS_EU: CONQ, TRATAMENTOS_EU: TRAT, DISCURSOS_GALA: GALA,
  extraEu(C) { return prep(C.eu); },
  // ---------- rival pessoal ----------
  escolherRival(C) {
    const e = C.eu, x = prep(e), j = this.eu(C), t = this.meuClube(C); if (!j || !t) return null; const g = M.geral(j), r = this.rng(C, 'rivalEu', ...ex(C));
    let v = []; for (const c of C.times) { if (c === t || c.selecao || c.div !== t.div) continue; for (const p of c.jogadores) if (p.pos === j.pos && !p.eu && Math.abs(M.geral(p) - g) <= 6) v.push([p, c, Math.abs(M.geral(p) - g) + Math.abs((p.idade || 25) - j.idade) * .35]); }
    if (!v.length) for (const c of C.times) { if (c === t || c.selecao || D.LIGAS[c.div] && D.LIGAS[c.div].convidados) continue; for (const p of c.jogadores) if (p.pos === j.pos && !p.eu && Math.abs(M.geral(p) - g) <= 4) v.push([p, c, Math.abs(M.geral(p) - g) + 3]); }
    if (!v.length) { x.rival = null; x.semRival = C.temporada; return null; } v.sort((a, b) => a[2] - b[2]); const [p, c] = v[Math.min(v.length - 1, r.int(Math.min(3, v.length)))];
    x.rival = { id: p.id, nome: p.nome, t: C.temporada, d: [0, 0, 0] }; this.noticia(C, '⚔️', `A imprensa elegeu ${p.nome}, do ${c.nome}, como o grande rival de ${j.nome} nesta temporada.`, 'clube', 'Rivalidade'); return x.rival;
  },
  rivalEu(C) { // o rival desta temporada com os números lado a lado
    const x = prep(C.eu), j = this.eu(C); if (!j) return null; if (!x.rival || x.rival.t !== C.temporada || !this.jogador(C, x.rival.id)) { if (C.fim || x.semRival === C.temporada) return null; this.escolherRival(C); } if (!x.rival) return null;
    const p = this.jogador(C, x.rival.id), c = clubeDe(C, p.id), a = this.numeros(j), b = this.numeros(p), pts = s => s.gols * 3 + s.assist * 2 + (s.jogos ? s.nota : 0) * 2;
    return { ...x.rival, p, clube: c, eu: a, ele: b, frente: pts(a) - pts(b) };
  },
  // ---------- tratamento de lesão ----------
  tratamentoEu(C) { const x = prep(C.eu), j = this.eu(C); if (!j) return null; if (!j.lesao) { if (x.trat) x.trat = 0; return null; } if (x.trat || j.lesao < 2) return null; const b = base();
    return { jogos: j.lesao, ops: TRAT.map(o => ({ ...o, v: o.preco ? Math.max(1, Math.round(b * o.preco * (1 + j.lesao / 4))) : 0, volta: o.k === 'clinica' ? Math.max(1, Math.round(j.lesao * .55)) : o.k === 'infiltra' ? 0 : j.lesao })) };
  },
  tratarEu(C, k) {
    const e = C.eu, x = prep(e), j = this.eu(C), q = this.tratamentoEu(C), o = q && q.ops.find(y => y.k === k); if (!o) return 'Nada para tratar agora.'; if (o.v && e.din < o.v) return `Faltam ${this.dinheiro(o.v - e.din)} para a clínica.`;
    if (j.lesao >= 5) x.grave = 1; e.din -= o.v || 0; x.trat = 1;
    if (k === 'fisio') { mexe(C, o.ef); return '🩺 Você seguiu a fisioterapia do clube. O técnico gostou da paciência.'; }
    if (k === 'clinica') { j.lesao = o.volta; return `🏥 Tratamento na clínica particular: volta em ${o.volta} jogo${o.volta > 1 ? 's' : ''}.`; }
    j.lesao = 0; x.risco = 1; x.trat = 0; return '💉 Infiltração feita. Você pode jogar já, mas a lesão pode voltar.';
  },
  // ---------- conquistas ----------
  conquistasEu(C) { const e = C.eu, x = prep(e); return CONQ.map(([id, ico, nome, txt, , n]) => ({ id, ico, nome, txt, premio: n || 1, ano: x.conq[id] || 0 })); },
  conferirConquistas(C) {
    const e = C.eu, x = prep(e), j = this.eu(C), novas = []; if (!e.carreira) return novas;
    for (const [id, ico, nome, , f, n] of CONQ) { if (x.conq[id]) continue; let ok = false; try { ok = f(C, e, x, j); } catch (er) { ok = false; } if (!ok) continue;
      x.conq[id] = this.ano(C); novas.push(id); const r = this.rng(C, 'conqImp', id, ...ex(C)); aviso(C, `${ico} Conquista da carreira: ${nome}!`); ganhaImpulso(C, `conquista “${nome}”`, r, n || 1);
      this.noticia(C, ico, `${j ? j.nome : 'Você'} desbloqueia a conquista “${nome}”.`, 'clube', 'Conquista'); }
    return novas;
  },
  // ---------- gala ----------
  galaEu(C) { const x = prep(C.eu); return x.gala || null; },
  discursoGala(C, i) {
    const x = prep(C.eu), g = x.gala, d = GALA[i]; if (!g || !d) return null; x.gala = null; mexe(C, d[2]); const j = this.eu(C), rv = x.rivHist[0];
    const fala = i === 3 && rv ? `${d[1]} Um recado para o ${rv.nome}.` : d[1]; this.noticia(C, '🎤', `Na noite de gala, ${j.nome} discursa: “${fala}”`, 'clube', 'Gala'); if (this.fofoca && i === 3) this.fofoca(C, '🎤', 'Discurso polêmico', `${j.nome} provocou na gala.`, 0, 1);
    ganhaImpulso(C, 'noite de gala', this.rng(C, 'galaImp', g.ano, ...ex(C))); return `🎤 “${fala}” ${efeitoTxt(d[2])}`;
  },
  // ---------- encaixe ----------
  nascerEu(C, o, id) { const e = antes.nascerEu.call(this, C, o, id); prep(e); const I = IMP(); if (I) { I.dar('energetico', 1); I.dar('ginga', 1); } return e; },
  avancar(C, op) {
    const r = antes.avancar.call(this, C, op); if (C.eu) this.cadaEu(C, e => { try { const x = prep(e), j = this.eu(C); if (!j) return; if (!j.lesao && x.trat) x.trat = 0; if (!j.lesao && x.grave) { x.grave = 0; x.voltou = 1; } if (!C.fim) this.rivalEu(C); this.conferirConquistas(C); } catch (er) { if (typeof console !== 'undefined') console.error('extras:', er); } });
    return r;
  },
  depoisDoJogoEu(C, jogo, partida, xx, fora) {
    const r = antes.depoisDoJogoEu.call(this, C, jogo, partida, xx, fora), e = C.eu, x = prep(e), u = e.ult || {}, j = this.eu(C); if (!j) return r;
    try {
      if (u.gols >= 3) x.hat = 1; if (u.mvp) x.mvp++;
      if (x.risco && u.jogou) { x.risco = 0; if (this.rng(C, 'recaida', jogo.id, ...ex(C)).chance(TRAT[2].risco)) { j.lesao = Math.max(j.lesao || 0, 4); x.trat = 1; x.grave = 1; this.noticia(C, '🩹', `A lesão de ${j.nome} voltou depois da infiltração. Ele fica fora por algumas semanas.`, 'clube'); aviso(C, '🩹 A infiltração não segurou: a lesão voltou e você fica 4 jogos fora.'); } }
      const rv = x.rival; if (rv && rv.t === C.temporada && u.jogou && !u.sel) { const c = clubeDe(C, rv.id); if (c && (jogo.casa === c.id || jogo.fora === c.id)) { const R = M.resumo(partida).jogadores[rv.id];
        if (R) { const a = u.nota + u.gols * .6 + (u.assist || 0) * .4, b = R.nota + (R.gols || 0) * .6, d = a - b > .3 ? 0 : b - a > .3 ? 2 : 1; rv.d[d]++;
          if (d === 0) { mexe(C, { fama: 1, torcida: 1.5 }); aviso(C, `⚔️ Você venceu o duelo contra ${rv.nome} (nota ${u.nota} x ${r1(R.nota)}).`); if (this.fofoca) this.fofoca(C, '⚔️', 'Duelo vencido', `${j.nome} ganhou o duelo particular contra ${rv.nome}.`, 1); }
          else if (d === 2) { mexe(C, { fama: -.5 }); aviso(C, `⚔️ ${rv.nome} levou a melhor no duelo (nota ${r1(R.nota)} x ${u.nota}).`); } else aviso(C, `⚔️ Duelo equilibrado contra ${rv.nome}.`); } } }
      this.conferirConquistas(C);
    } catch (er) { if (typeof console !== 'undefined') console.error('extras jogo:', er); }
    return r;
  },
  encerrar(C) {
    const r = antes.encerrar.call(this, C);
    if (!C.eu) { const I = IMP(); if (I && C.humanos && C.humanos.length) { const id = I.sortear(this.rng(C, 'impTec').entre(0, 1)), it = I.item(id); I.dar(id, 1); this.noticia(C, it.icone, `A diretoria manda um impulso de presente para o técnico: ${it.nome}. Use na partida.`, 'clube'); } return r; }
    this.cadaEu(C, e => { try { const x = prep(e), rv = x.rival, j = this.eu(C), s = e.temporadas[0];
      if (rv && rv.t === C.temporada) { const p = this.jogador(C, rv.id); if (p && j) { const a = this.numeros(j), b = this.numeros(p), pts = q => q.gols * 3 + q.assist * 2 + (q.jogos ? q.nota : 0) * 2, ven = pts(a) >= pts(b);
        x.rivHist.unshift({ ano: this.ano(C), nome: rv.nome, eu: [a.gols, a.assist, a.nota], ele: [b.gols, b.assist, b.nota], d: rv.d.slice(), ven: ven ? 1 : 0 }); x.rivHist = x.rivHist.slice(0, 10);
        if (ven) { x.rivV++; mexe(C, { fama: 3, torcida: 2 }); aviso(C, `⚔️ Você terminou a temporada na frente de ${rv.nome}! Fama e torcida sobem.`); } else { mexe(C, { fama: -1 }); aviso(C, `⚔️ ${rv.nome} terminou a temporada na sua frente. Ano que vem tem revanche.`); } } x.rival = null; }
      if (s && s.pr && s.pr.length && s.ano === this.ano(C)) x.gala = { ano: s.ano, pr: s.pr.slice() };
      this.conferirConquistas(C); } catch (er) { if (typeof console !== 'undefined') console.error('extras fim:', er); } });
    return r;
  },
  premiarEu(C, x, bom) {
    const r = antes.premiarEu.call(this, C, x, bom); if (bom && C.eu) { const rg = this.rng(C, 'premImp', x.id || 0, ...ex(C)), ch = x.tipo === 'temp' ? 1 : x.tipo === 'semana' ? .35 : .5; if (rg.chance(ch)) ganhaImpulso(C, x.pr ? 'meta cumprida' : 'desafio cumprido', rg); } return r;
  },
  validarEu(o, e) { if (!antes.validarEu.call(this, o, e)) return false; return e.extra === undefined || (typeof e.extra === 'object' && !!e.extra); }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
