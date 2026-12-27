/* TESTES DO ATLETA E DA SALA: metas do técnico por partida, árvore de estilo, aposentadoria, rede social e a Copa entre amigos.
   Entram na mesma lista de testes.js (tela "Testes" e node testes/rodar.js). */
(function (raiz) {
'use strict';
const WF = raiz.WFM, K = WF.Carreira, M = WF.Motor, T = WF.Testes; if (!T) return;
const ok = (c, msg) => { if (!c) throw new Error(msg); };
const jogador = (seed, pos, idade) => K.novaJogador({ nome: 'Teste Atleta', pos: pos || 'ATA', estilo: 'matador', pe: 'D', num: 9, pele: 1, cabelo: 1, selecao: 'sel_bra', clube: K.clubesParaComecar()[0].id, idade: idade || 20, seed: seed || 31, curta: true });
const salva = C => K.expandir(JSON.parse(JSON.stringify(K.compactar(C))));
T.LISTA.push(
  ['AT1', 'Metas do técnico por partida: gerar, conferir, prêmio e save', () => {
    const MP = raiz.MetasPartida; ok(MP && MP === WF.MetasPartida, 'window.MetasPartida não existe');
    const a = MP.gerar({ id: 'x', pos: 'ATA' }, { id: 'j1', status: 'titular' }), b = MP.gerar({ id: 'x', pos: 'ATA' }, { id: 'j1', status: 'titular' }); ok(JSON.stringify(a) === JSON.stringify(b) && a.length === 3 && a.some(m => m.k === 'nota'), 'metas não são iguais para o mesmo jogo');
    ok(MP.gerar({ id: 'z', pos: 'ZAG' }, { id: 'j2' }).every(m => !['gols', 'noAlvo'].includes(m.k)), 'zagueiro com meta de atacante');
    const tudo = { jogou: true, nota: 9, gols: 3, assist: 2, noAlvo: 5, passes: 20, passesTot: 20, pctPasse: 100, desarmes: 5, dribles: 5, defesas: 5, cartoes: 0 }, r = MP.conferir(tudo, a); ok(r.todas && r.cumpridas === 3 && r.premio.xp > 3 * MP.PREMIO.xp, 'todas cumpridas sem bônus');
    const nada = MP.conferir({ jogou: true, nota: 5 }, a); ok(nada.cumpridas === 0 && nada.premio.conf < 0, 'nenhuma cumprida sem castigo'); ok(MP.conferir({ jogou: false }, a).premio.xp === 0, 'quem não jogou ganhou prêmio');
    const C = jogador(32), e = C.eu; let n = 0, mp = 0, fez = 0; while (!C.fim && n++ < 300) { const jg = K.jogosDaData(C).find(x => !x.res && K.euNoJogo(C, x)); if (jg && K.metasPartidaEu(C, jg)) mp++; const u0 = e.ult; K.avancar(C); if (e.ult && e.ult !== u0 && e.ult.mp && e.ult.mp.j) fez += e.ult.mp.n; }
    ok(mp > 3 && e.atl.mpHist.length > 3, 'metas não foram conferidas'); ok(K.validar(salva(C)) && salva(C).eu.atl.xpTot > 0, 'save sem os campos novos');
    const velho = jogador(33); delete velho.eu.atl; ok(K.validar(velho) && K.nivelEu(velho).nivel >= 1, 'save antigo quebrou');    return `${mp} jogos com metas; ${fez} metas cumpridas na temporada`;
  }],
  ['AT2', 'Árvore de estilo: nível, pontos, cadeado, bônus nas qualidades e goleiro', () => {
    const C = jogador(34), j = K.eu(C), a = K.atlEu(C.eu); a.xpTot = 0; ok(K.pontosEstiloEu(C) === 0 && /Faltam pontos/.test(K.aprenderEu(C, 'fin1')), 'aprendeu sem ponto');
    a.xpTot = K.XP_NIVEL_ESTILO * 6; ok(K.nivelEu(C).nivel === 7 && K.pontosEstiloEu(C) === 6, 'nível errado');
    ok(/Primeiro/.test(K.aprenderEu(C, 'fin2')), 'pulou o cadeado'); const f0 = j.attr.fin; ok(K.aprenderEu(C, 'fin1') === null && j.attr.fin === Math.min(99, f0 + 2), 'bônus não entrou');
    ok(K.aprenderEu(C, 'fin1') === 'Você já tem.', 'aprendeu duas vezes'); ok(K.aprenderEu(C, 'fin2') === null && K.pontosEstiloEu(C) === 3, 'pontos não descontaram');
    ok(/goleiro|Goleiro/.test(K.aprenderEu(C, 'gol1')), 'linha aprendeu habilidade de goleiro'); const c0 = C.eu.conf; K.aprenderEu(C, 'lid1'); ok(C.eu.conf > c0 || C.eu.conf === 100, 'líder sem efeito');
    const L = salva(C); ok(K.validar(L) && L.eu.atl.hab.fin2 && K.arvoreEu(L).ramos.length === 7, 'save sem a árvore');
    return `${Object.keys(K.HAB_ESTILO).length} habilidades em ${Object.keys(K.RAMOS_ESTILO).length} ramos; cadeado, pontos e save ok`;
  }],
  ['AT3', 'Aposentadoria: aviso do físico, anúncio, jogo de despedida e vida nova', () => {
    const C = jogador(35, 'MEI', 20), j = K.eu(C); ok(/30 anos/.test(K.anunciarAposentadoriaEu(C)), 'jovem anunciou');
    j.idade = 34; const A = K.aposentadoriaEu(C); ok(A.nivel >= 1 && A.pode, 'sem aviso aos 34'); j.attr.vel -= 12; j.attr.res -= 12; ok(K.aposentadoriaEu(C).queda >= 8, 'queda do físico não medida');
    ok(K.anunciarAposentadoriaEu(C) === null && K.aposentadoriaEu(C).ultima, 'não anunciou'); ok(K.anunciarAposentadoriaEu(C) === 'Você já anunciou.', 'anunciou duas vezes');
    const cfg = K.despedidaCfg(C, 1); ok(cfg.casa.titulares.includes(j.id) && cfg.fora.time.jogadores.length >= 11, 'jogo de despedida sem você ou sem amigos'); const p = M.simular(cfg, []), g = K.fimDespedida(C, p); ok(g && g.pl.length === 2, 'despedida sem placar');
    let n = 0; while (!C.fim && n++ < 400) K.avancar(C); ok(C.fim && K.devePendurar(C), 'anúncio não obriga a despedida no fim do ano');
    const x = K.pendurarEu(C, 'comentarista'); ok(x && K.aposentadoEu(C) && x.reg.papel === 'comentarista' && K.meuClube(C).lendas.some(l => l.nome === j.nome), 'comentarista não encerrou');
    ok(K.validar(salva(C)) && K.aposentadoEu(salva(C)), 'save do aposentado quebrou');
    const C2 = jogador(36, 'ATA', 20); K.eu(C2).idade = 33; const h = K.pendurarEu(C2, 'tecnico'); ok(h && h.h && !C2.eu && C2.humanos.length === 1, 'virar técnico falhou');
    return `aviso nível ${A.nivel}; despedida ${g.pl[0]} x ${g.pl[1]}; comentarista e técnico ok`;
  }],
  ['AT4', 'Rede social: post depois do jogo, comentários, resposta e manchete no feed', () => {
    const C = jogador(37), e = C.eu; let n = 0; while (!C.fim && n++ < 120 && K.redeSocialEu(C).posts.filter(p => p.tipo === 'jogo').length < 4) K.avancar(C);
    const S = K.redeSocialEu(C), posts = S.posts.filter(p => p.tipo === 'jogo'); ok(posts.length >= 2 && posts.every(p => p.coms.length >= 1 && p.txt), 'sem posts com comentários');
    const p = K.postRede(C, { tipo: 'jogo', ico: '⚽', txt: 'teste', coms: [], pede: 'rival', nova: 1 }), s0 = e.seg || 0, f0 = e.fama; ok(K.pendenteRede(C) === p, 'comentário pendente não achado');
    ok(K.responderRede(C, p.id, 0) && p.resp === 0 && (e.seg > s0) && e.fama >= f0 && p.coms.some(c => c.eu), 'resposta sem efeito'); ok(K.responderRede(C, p.id, 1) === null, 'respondeu duas vezes');
    if (K.fofoca) { const q = S.posts.length; K.fofoca(C, '📰', 'Teste', 'Manchete de teste', 1); ok(S.posts.length === Math.min(25, q + 1) && S.posts[0].tipo === 'fofoca', 'manchete não foi para o feed'); }
    ok(K.validar(salva(C)) && salva(C).eu.atl.rs.posts.length === S.posts.length, 'save sem a rede social');
    return `${posts.length} posts de jogo; resposta mexeu em seguidores (${s0} → ${e.seg})`;
  }],
  ['AT5', 'Copa entre amigos: chave, jogos iguais em todo aparelho, pênaltis e ranking', () => {
    const CA = WF.CopaAmigos; ok(CA, 'sem CopaAmigos'); const cl = CA.clubes(24); ok(cl.length === 24 && cl[0].nv >= cl[23].nv, 'lista de clubes errada');
    const ins = [{ k: 'ka', nome: 'Ana', time: cl[0].id }, { k: 'kb', nome: 'Beto', time: cl[1].id }, { k: 'kc', nome: 'Caio', time: cl[2].id }], c1 = CA.nova(ins, 99), c2 = CA.nova(ins, 99);
    ok(JSON.stringify(c1) === JSON.stringify(c2) && c1.fases[0].length === 2 && c1.fases[0].flatMap(x => [x.a, x.b]).filter(x => x.k).length === 3, 'chave diferente ou sem os três');
    const j1 = CA.jogar(c1, 0, 0).p, j2 = CA.jogar(c2, 0, 0).p; ok(j1.placar.CASA === j2.placar.CASA && j1.placar.FORA === j2.placar.FORA, 'o mesmo jogo deu placar diferente');
    let voltas = 0; while (!c1.fim && voltas++ < 5) { const pend = CA.rodar(c1, true), f = c1.fases.length - 1; for (const i of pend) { const d = CA.disputa(CA.jogar(c1, f, i).p); ok(d && d.proximo(), 'sem disputa de pênaltis'); while (!d.vencedor) { const ia = d.ia(); d.cobrar(ia.esc, ia.def); } CA.penaltis(c1, f, i, [d.placar.CASA, d.placar.FORA]); } CA.avancar(c1); }
    ok(c1.fim && c1.campeao && c1.fases.length === 2, 'a Copa não terminou');
    let r0 = null; try { r0 = raiz.localStorage.getItem('wfm_ranking_amigos'); } catch (e) { /* node */ } // guarda o ranking de verdade de quem abre a tela de testes
    CA.zerarRanking(); ok(CA.anotar('t|1', 'Ana', 'Beto', 2, 1) && !CA.anotar('t|1', 'Ana', 'Beto', 2, 1), 'jogo contado duas vezes'); CA.anotar('t|2', 'Beto', 'Ana', 1, 1, { pen: 1, venceu: 'Beto' }); CA.campeao('t|c', 'Ana');
    const R = CA.ranking(); ok(R[0].nome === 'Ana' && R[0].pts === 14 && R[1].pts === 2, 'pontos do ranking errados: ' + JSON.stringify(R)); CA.zerarRanking(); try { if (r0) raiz.localStorage.setItem('wfm_ranking_amigos', r0); } catch (e) { /* node */ }
    return `campeão: ${c1.campeao.k ? c1.campeao.nome : 'computador'} (${CA.time(c1.campeao.time).nome}); ranking ok`;
  }]
);
})(typeof window !== 'undefined' ? window : globalThis);
