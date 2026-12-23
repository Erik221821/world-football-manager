/* APOSENTADORIA DO ATLETA: acompanha o físico (velocidade, fôlego e força) e a idade, avisa quando o corpo começa a cair,
   deixa anunciar a última temporada (turnê de despedida, com homenagens), monta o jogo de despedida e, depois da
   cerimônia, leva para a vida nova: técnico (o que o jogo já tinha), comentarista de TV ou embaixador do clube.
   Campos novos em C.eu.atl.apo; nascem sozinhos em saves antigos. Sem tela. */
(function (raiz) {
'use strict';
const W = raiz.WFM, { Motor: M, Dados: D, Carreira: K } = W, lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10;
const antes = {}; for (const k of ['novaTemporada', 'devePendurar', 'depoisDoJogoEu', 'avancar']) antes[k] = K[k];
const fisico = j => j ? Math.round((j.attr.vel + j.attr.res + j.attr.for) / 3) : 0;
function apo(e) { const a = K.atlEu(e), p = a.apo = a.apo || {}; if (typeof p.pico !== 'number') p.pico = 0; if (p.anunciou === undefined) p.anunciou = null; return p; }
const PAPEIS = {
  tecnico: { ico: '🧢', nome: 'Técnico', txt: 'Continua no futebol, à beira do campo, neste mesmo mundo.' },
  comentarista: { ico: '🎙️', nome: 'Comentarista de TV', txt: 'Analisa os jogos na TV. A fama continua, sem treino nem lesão.' },
  embaixador: { ico: '🤝', nome: 'Embaixador do clube', txt: 'Representa o clube no mundo todo e ajuda a base.' }
};
Object.assign(K, {
  PAPEIS_APOS: PAPEIS, fisicoEu: C => fisico(K.eu(C)),
  aposentadoriaEu(C) { // como está o corpo e o que o jogo recomenda
    const e = C.eu, j = this.eu(C); if (!e || !j) return null; const p = apo(e), f = fisico(j); if (f > p.pico) p.pico = f; const queda = Math.max(0, p.pico - f), s = this.numeros(j), id = j.idade;
    let n = 0; if (id >= 31 || queda >= 4) n = 1; if (id >= 35 || queda >= 9 && id >= 32 || id >= 33 && s.jogos >= 8 && s.nota < 6.3) n = 2;
    const txt = n === 2 ? 'O corpo está pedindo descanso. Muitos jogadores param nesta fase, e com festa.' : n === 1 ? 'O físico começou a cair. Ainda dá para jogar bem, mas vale pensar no futuro.' : 'Você está no auge. Aposentadoria ainda é assunto para muito longe.';
    return { idade: id, fis: f, pico: p.pico, queda, nivel: n, txt, pode: this.podePendurar(C), anunciou: p.anunciou, ultima: p.anunciou !== null && p.anunciou >= C.temporada, papel: p.papel || null, jogo: p.jogo || null, aviso: p.aviso || null };
  },
  anunciarAposentadoriaEu(C) {
    const e = C.eu, p = apo(e), j = this.eu(C); if (!this.podePendurar(C)) return C.eus && C.eus.length > 1 ? 'Com amigos na mesma carreira, ninguém se aposenta para não sumir do mundo dos outros.' : 'Só a partir dos 30 anos.';
    if (p.anunciou !== null) return 'Você já anunciou.'; if (C.fim) return 'A temporada acabou: a despedida é agora, no fim do ano.';
    p.anunciou = C.temporada; e.torcida = r1(lim(e.torcida + 8, 0, 100)); e.fama = r1(lim(e.fama + 3, 0, 100)); j.moral = Math.max(j.moral, 85);
    this.noticia(C, '👋', `${j.nome} anuncia que esta é a sua última temporada. Começa a turnê de despedida.`, 'clube', 'Despedida'); return null;
  },
  desistirAposentadoriaEu(C) { const p = apo(C.eu); if (p.anunciou === null || C.fim) return false; p.anunciou = null; C.eu.torcida = r1(lim(C.eu.torcida - 4, 0, 100)); this.noticia(C, '🔄', `${this.eu(C).nome} volta atrás e decide continuar jogando.`, 'clube'); return true; },
  devePendurar(C) { return antes.devePendurar.call(this, C) || !!(C.eu && apo(C.eu).anunciou !== null && apo(C.eu).anunciou <= C.temporada && this.podePendurar(C)); },
  depoisDoJogoEu(C, jogo, partida, x, fora) { // na turnê de despedida, cada estádio aplaude
    const r = antes.depoisDoJogoEu.call(this, C, jogo, partida, x, fora), e = C.eu, p = e && apo(e); if (p && p.anunciou === C.temporada && e.ult && e.ult.jogou) { e.torcida = r1(lim(e.torcida + .6, 0, 100)); e.ult.homenagem = 1; } return r;
  },
  novaTemporada(C) { // ao virar o ano, avisa se o físico caiu
    const r = antes.novaTemporada.call(this, C); if (C.eu) this.cadaEu(C, e => { const a = this.aposentadoriaEu(C); if (a && a.nivel >= 1 && (!a.aviso || a.aviso.ano !== C.temporada)) apo(e).aviso = { ano: C.temporada, n: a.nivel, txt: a.txt, visto: 0 }; }); return r;
  },
  // ---------- jogo de despedida ----------
  despedidaCfg(C, seed) { // o seu clube contra "Amigos de você": craques de outros clubes que jogaram com você ou contra você
    const j = this.eu(C), t = this.meuClube(C), f = '4-3-3', r = M.criarRng(M.hash(C.seed, 'despedida', seed || 0)), meu = JSON.parse(JSON.stringify(t)); meu.jogadores = meu.jogadores.filter(x => !x.lesao && !x.suspenso || x.id === j.id).map(x => ({ ...x, cond: 100, lesao: 0, suspenso: 0 }));
    const nossos = new Set(t.jogadores.map(x => x.id)), cand = C.times.filter(x => x !== t && !x.selecao && x.jogadores.length).flatMap(x => x.jogadores).filter(x => !nossos.has(x.id) && !x.eu).sort((a, b) => M.geral(b) - M.geral(a)).slice(150, 700), pos = M.FORMACOES[f].map(q => q[0]).concat(['GOL', 'ZAG', 'MEI', 'ATA', 'LAT', 'MEI']), am = [];
    for (const p of pos) { const v = cand.filter(x => x.pos === p && !am.includes(x)); if (v.length) am.push(v[r.int(Math.min(12, v.length))]); }
    const amigos = { id: 'amigos_eu', nome: `Amigos de ${j.nome}`, sigla: 'AMG', cor: '#f2b705', cor2: '#12263a', capacidade: t.capacidade || 30000, jogadores: am.map(x => ({ ...JSON.parse(JSON.stringify(x)), cond: 100, lesao: 0, suspenso: 0 })) };
    const tit = M.escalar(meu, f); if (!tit.includes(j.id)) { const q = M.FORMACOES[f].findIndex(x => x[0] === j.pos); tit[q >= 0 ? q : 10] = j.id; }
    const cfg = { seed: M.hash(C.seed, 'jogoDespedida', seed || 0), casa: { time: meu, formacao: f, titulares: tit, ia: false }, fora: { time: amigos, formacao: f, titulares: M.escalar(amigos, f), ia: true }, clima: 'noite', arbitro: (D.ARBITROS || [])[0] || { nome: 'Árbitro', rigor: .2, pen: .3 }, publico: 1, semSurpresas: true, var: false, comp: 'amistoso', visita: .5, apoioFora: .5, importancia: .2, quente: 0, temp: 22, tv: { f: 4, cameras: 11, canais: ['TV Grande Área'] }, regras: { desempate: false, maxSubs: 9 }, meuLado: 'CASA', eu: { L: 'CASA', id: j.id, s: 'titular' } };
    return cfg;
  },
  fimDespedida(C, p) { // guarda o placar e os gols do jogo de despedida
    const j = this.eu(C), q = apo(C.eu), g = (p.eventos || []).filter(e => e.tipo === 'GOL' && e.autor === j.id).length; q.jogo = { pl: [p.placar.CASA, p.placar.FORA], gols: g };
    C.eu.fama = r1(lim(C.eu.fama + 1 + g, 0, 100)); this.noticia(C, '🎉', `Jogo de despedida de ${j.nome}: ${p.placar.CASA} x ${p.placar.FORA}${g ? `, com ${g} gol${g > 1 ? 's' : ''} dele` : ''}. Estádio lotado.`, 'clube', 'Despedida'); return q.jogo;
  },
  // ---------- vida nova ----------
  pendurarEu(C, papel) { // técnico usa o virarTecnico que já existia; os outros encerram a carreira com honra
    if (!PAPEIS[papel]) return null; if (!this.podePendurar(C)) return null; const e = C.eu, j = this.eu(C), t = this.meuClube(C), R = this.resumoCarreira(C), p = apo(e);
    const reg = { nome: j.nome, papel, clube: t.nome, ano: this.ano(C), idade: j.idade, jogos: R.jogos, gols: R.gols, assist: R.assist, titulos: R.titulos.length, premios: R.premios.length, nivel: R.nivel, pico: R.pico, despedida: p.jogo || null };
    if (papel === 'tecnico') { const h = this.virarTecnico(C); return { reg, h }; }
    p.papel = papel; p.fim = reg; if (!(t.lendas || []).some(l => l.nome === j.nome)) (t.lendas = t.lendas || []).unshift({ nome: j.nome, pos: j.pos, num: j.num, jogos: R.jogos, gols: R.gols, ano: this.ano(C), modo: 'placa', pele: j.pele, cabelo: j.cabelo });
    this.noticia(C, PAPEIS[papel].ico, papel === 'comentarista' ? `${j.nome} pendura as chuteiras e estreia como comentarista de TV.` : `${j.nome} pendura as chuteiras e vira embaixador do ${t.nome}.`, 'geral', 'Aposentadoria'); return { reg };
  },
  aposentadoEu(C) { return !!(C && C.eu && C.eu.atl && C.eu.atl.apo && C.eu.atl.apo.papel); }
});
})(typeof window !== 'undefined' ? window : globalThis);
