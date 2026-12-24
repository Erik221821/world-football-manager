/* TESTES DA ESCALAÇÃO LIVRE E DOS BASTIDORES: posições exatas, funções, habilidades, arrastar no campo, palpite do auxiliar,
   espiões, especulações, garotos raros e começo da Data FIFA. Entram na mesma lista de testes.js. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, K = WF.Carreira, M = WF.Motor, D = WF.Dados, T = WF.Testes; if (!T || !K.palpite || !K.ESPIOES) return;
const ok = (c, msg) => { if (!c) throw new Error(msg); };
const nova = s => { const C = K.nova({ seed: s, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }); return { C, h: C.humanos[0], t: K.time(C, 'porto') }; };
const volta = C => K.expandir(JSON.parse(JSON.stringify(K.compactar(C))));
T.LISTA.push(
  ['EL1', 'Posições exatas, funções e habilidades de cada jogador', () => {
    const { C } = nova(5), js = C.times.flatMap(t => t.jogadores), n = {}, h = {}, f = {}; let extra = 0, ouro = 0; for (const j of js) {
      const p = M.posicoesDe(j), F = M.funcoesDe(j), H = M.habilidadesDe(j); ok(p.length >= 1 && p.length <= 4 && new Set(p).size === p.length && p.every(x => M.POSICOES[x]), 'posição errada em ' + j.nome); ok(F.length && F.every(x => x.em.some(q => p.includes(q))), 'função fora da posição em ' + j.nome + ' ' + p); ok(H.length <= 5 && H.every(x => (x.de === 'GOL') === (j.pos === 'GOL')), 'habilidade trocada em ' + j.nome);
      if (p.length > 1) extra++; p.forEach(x => n[x] = (n[x] || 0) + 1); H.forEach(x => { h[x.k] = (h[x.k] || 0) + 1; if (x.ouro) ouro++; }); F.filter(x => x.n === 2).forEach(x => f[x.k] = (f[x.k] || 0) + 1);
    } ok(Object.keys(M.POSICOES).every(x => n[x] > 20), 'posição que ninguém tem: ' + JSON.stringify(n)); ok(Object.keys(M.HABILIDADES).every(x => h[x] > 10), 'habilidade que ninguém tem: ' + JSON.stringify(h)); ok(Object.keys(M.FUNCOES).every(x => f[x] > 5), 'função ideal que ninguém tem: ' + JSON.stringify(f)); ok(ouro > 5 && ouro < js.length * .2, 'habilidades douradas: ' + ouro);
    return `${js.length} jogadores, ${Math.round(extra / js.length * 100)}% com mais de uma posição, ${ouro} habilidades douradas`;
  }],
  ['EL2', 'Arrastar no campo: o desenho livre vale na partida, no save e recusa o impossível', () => {
    for (const k of Object.keys(M.FORMACOES)) for (const s of M.FORMACOES[k]) ok(s[0] === 'GOL' || M.zona(s[1], s[2]) === s[0], `${k}: a vaga ${s} mudaria de posição sozinha`);
    let f = '4-3-3', r = K.moverVaga(f, 5, 58, 34); ok(r.f && M.FORMACOES[r.f][5][1] === 58 && M.nomeFormacao(r.f) === '4-3-3 livre', 'não moveu: ' + JSON.stringify(r)); r = K.moverVaga(r.f, 2, 40, 24); ok(M.FORMACOES[r.f][2][0] === 'MEI' && M.nomeFormacao(r.f) === '3-4-3 livre', 'zagueiro adiantado não virou meio: ' + r.f);
    ok(K.moverVaga(f, 0, 30, 30).erro, 'o goleiro saiu do gol'); ok(K.moverVaga(f, 5, 47, 19).erro, 'dois no mesmo lugar'); let g = f; for (const [i, y] of [[1, 5], [2, 24], [3, 44]]) { const q = K.moverVaga(g, i, 52, y); if (q.erro) { ok(i === 3, 'recusou cedo'); break; } g = q.f; ok(i < 3, 'aceitou time sem defesa'); }
    const p = K.darFuncao(r.f, 5, 'l'); ok(p !== r.f && M.FORMACOES[p][5][3] === 'l', 'função não ficou'); ok(K.darFuncao(p, 5, '') === r.f, 'não tirou a função'); ok(K.darFuncao(p, 5, 'p') === p, 'aceitou pivô no meio-campo'); for (const ruim of ['4-3-3~', '4-3-3~1:9', 'x~1:4520-', '4-3-3~1:4520->', 'constructor~1:4520-']) ok(!M.FORMACOES[ruim], 'aceitou ' + ruim); ok(M.montarLivre(p, M.FORMACOES['4-3-3']) === '4-3-3', 'não voltou ao desenho original');
    const { C, t } = nova(6), c = C.taticas.porto; c.formacao = p; c.titulares = M.escalar(t, p); ok(c.titulares.length === 11, 'não escalou onze'); const V = volta(C); ok(V.taticas.porto.formacao === p && K.validar(V), 'o save perdeu o desenho'); ok(K.auxiliar(C, C.humanos[0], C.times[1]).formacao, 'o auxiliar se perdeu');
    const riv = C.times.find(x => x !== t), jogo = (sd, x) => M.simular({ seed: sd, casa: { time: t, formacao: x, titulares: c.titulares, ia: false }, fora: { time: riv, formacao: riv.formacao, ia: true }, regras: {} }, []); ok(JSON.stringify(jogo(3, p).eventos) === JSON.stringify(jogo(3, p).eventos), 'a repetição saiu diferente');
    const mata = K.darFuncao('4-3-3', 9, 's'), falso = K.darFuncao('4-3-3', 9, 'r'), nove = c.titulares[9], chutes = x => { let n = 0; for (let sd = 1; sd <= 40; sd++) n += jogo(sd, x).eventos.filter(e => e.tipo === 'FINALIZACAO' && e.autor === nove).length; return n; }, a = chutes(mata), b = chutes(falso); ok(a > b * 1.15, `a função não muda o jogo: ${a} chutes como matador e ${b} como falso 9`);
    return `${M.nomeFormacao(p)}, ${p.length} letras no save; o camisa 9 chuta ${a} vezes como matador e ${b} como falso 9`;
  }],
  ['EL3', 'Palpite do auxiliar: quem entra no lugar e onde cada um rende mais', () => {
    let trocas = 0, n = 0; for (const s of [7, 8, 9]) { const { t } = nova(s); for (const f of ['4-3-3', '3-5-2']) { const ids = M.escalar(t, f); for (const j of t.jogadores) { const p = K.palpite(t, f, ids, j.id); ok(p && p.frase && p.melhor && M.posicoesDe(j).includes(p.melhor.p), 'sem palpite para ' + j.nome); ok(p.trocas.every(x => !ids.includes(x.j.id) && (x.j.pos === 'GOL') === (p.vaga[0] === 'GOL')), 'troca impossível'); n++; if (p.trocas.length) trocas++; } } }
    const { t } = nova(7), ids = M.escalar(t, '4-3-3'), v = t.jogadores.filter(j => ids.includes(j.id) && j.pos === 'MEI')[0], banco = t.jogadores.filter(j => !ids.includes(j.id) && j.pos === 'MEI')[0]; v.cond = 20; for (const a in banco.attr) banco.attr[a] = 90; const p = K.palpite(t, '4-3-3', ids, v.id); ok(p.trocas[0].j === banco && p.trocas[0].ganho > 5 && p.frase.includes(banco.nome.split(' ').pop()), 'não viu o reserva muito melhor: ' + p.frase);
    return `${n} palpites, ${trocas} com reserva sugerido`;
  }],
  ['BD1', 'Espiões: relatório, risco, limite e preparo em campo', () => {
    const { C, h, t } = nova(21); t.caixa = 1e7; const rv = K.proximosRivais(C, h, 5); ok(rv.length >= 3 && rv.every(x => x.t !== t), 'sem próximos rivais'); let pego = 0, certo = 0; for (let i = 0; i < 60; i++) { const cx = t.caixa, r = K.mandarEspiao(C, h, rv[i % 3].t.id, ['torcida', 'treino', 'infiltrado'][i % 3], true); ok(t.caixa < cx, 'não custou nada'); r.ok ? certo++ : pego++; } ok(pego > 1 && certo > 35, `pegos ${pego}, certos ${certo}`);
    let d; for (let i = 0; i < 20 && !(d && d.nivel === 3); i++) d = K.mandarEspiao(C, h, rv[0].t.id, 'infiltrado', true).dossie; ok(d.onze.length === 11 && M.FORMACOES[d.f] && d.penalti && K.dossie(C, h, rv[0].t.id) === d, 'relatório incompleto'); const cfg = K.config(C, rv[0].jogo, {}), meu = cfg[rv[0].jogo.casa === 'porto' ? 'casa' : 'fora'].time.jogadores; ok(meu.every((j, i) => j.forma >= (t.jogadores[i].forma === undefined ? 50 : t.jogadores[i].forma) + 18), 'o time não entrou preparado');
    ok(K.mandarEspiao(C, h, rv[1].t.id, 'torcida').ok && K.mandarEspiao(C, h, rv[2].t.id, 'torcida').ok && !K.mandarEspiao(C, h, C.times.find(x => x !== t && !rv.some(q => q.t === x)).id, 'torcida').ok, 'limite de dois'); K.avancar(C); ok(!h.espias.length, 'o espião não voltou'); ok(K.validar(volta(C)), 'save inválido'); t.caixa = 0; ok(!K.mandarEspiao(C, h, rv[1].t.id, 'torcida', true).ok, 'foi sem dinheiro');
    return `${certo} relatórios, ${pego} flagrados`;
  }],
  ['BD2', 'Especulações: nascem, esquentam, têm resposta e acabam', () => {
    let sai = 0, vem = 0, prop = 0; for (const s of [31, 32]) { const { C, h, t } = nova(s); for (let i = 0; i < 24 && !C.fim; i++) { for (const x of C.espec || []) { ok(x.q >= 0 && x.q <= 95, 'chance fora da escala'); if (x.tipo === 'sai' && !x.resp) { const q = x.q; K.responderBoato(C, h, x.id, i % 2 ? 'negar' : 'valorizar'); ok(i % 2 ? x.q <= q : x.q >= q, 'a resposta não mudou nada'); } if (x.tipo === 'vem') { const j = K.jogador(C, x.j); ok(!j || K.querVir(C, j, K.clubeDe(C, x.j), t), 'ele não aceita conversar'); } } const l = K.especulacoes(C, h); ok(l.every(x => x.jog && x.b), 'especulação sem jogador'); K.avancar(C); } sai += C.noticias.filter(n => /^Especulação: o|Rádio local|empresário dele/.test(n.txt)).length; vem += C.noticias.filter(n => /sonha em jogar|curtiu fotos|aceitaria uma conversa/.test(n.txt)).length; prop += C.noticias.filter(n => /boato era verdade/.test(n.txt)).length; ok((C.espec || []).length <= 8, 'boatos demais'); }
    ok(sai > 2 && vem > 2, `poucas: ${sai} e ${vem}`); return `${sai} sobre saídas, ${vem} sobre chegadas, ${prop} viraram proposta`;
  }],
  ['BD3', 'Base: de vez em quando nasce um garoto muito bom', () => {
    const pots = [], q = [0, 0, 0]; for (let s = 1; s <= 24; s++) { const { C, t } = nova(100 + s); for (const j of t.base) { ok(j.pot <= 96 && M.geral(j) <= 88, 'garoto acima do limite'); q[j.raro || 0]++; if (j.raro === 2) { pots.push(j.pot); ok(j.pot >= 88, 'fenômeno sem potencial'); } } ok(K.validar(volta(C)), 'save inválido'); }
    ok(q[1] >= 4 && q[1] <= 22 && q[2] >= 1 && q[2] <= 10, 'raridade errada: ' + q); return `24 bases: ${q[1]} promessas e ${q[2]} fenômenos (potencial ${pots.join(', ')})`;
  }],
  ['BD4', 'Data FIFA: a cena aparece uma vez no começo de cada parada', () => {
    const { C, h } = nova(51); let n = 0, ch = 0; for (let i = 0; i < 60 && !C.fim; i++) { const x = K.comecoDataFifa(C, h); if (x) { n++; ch += x.chamados.length; ok(C.calendario[C.data].fifa && x.jogos.length && x.jogos.every(j => j.a.selecao && j.b.selecao) && x.datas >= 1, 'dados errados'); ok(x.chamados.every(y => y.sel.selecao && K.clubeDe(C, y.j.id).id === h.clube), 'convocado de outro clube'); K.viuDataFifa(C, h); ok(!K.comecoDataFifa(C, h), 'apareceu duas vezes'); } K.avancar(C); } ok(n >= 2, 'só ' + n); return `${n} paradas na temporada, ${ch} convocados do clube`;
  }]
);
})(typeof window !== 'undefined' ? window : globalThis);
