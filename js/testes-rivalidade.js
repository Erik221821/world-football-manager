/* TESTES DAS RIVALIDADES: clube x clube, semana de clássico, técnico x técnico, rival pessoal, polêmica do vídeo, chapéu, assuntos e saves.
   Quase todos montam o jogo na mão, sem simular a temporada, para rodar depressa. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, K = WF.Carreira, M = WF.Motor, X = WF.TextosRivais, T = WF.Testes; if (!T || !K.rivalidade) return;
const ok = (c, msg) => { if (!c) throw new Error(msg); }, salva = C => K.expandir(JSON.parse(JSON.stringify(K.compactar(C))));
const tec = (seed, clube) => K.nova({ seed: seed || 11, curta: true, humanos: [{ nome: 'Tec Teste', clube: clube || 'porto' }] });
const atl = seed => K.novaJogador({ nome: 'Zé Teste', pos: 'ATA', estilo: 'matador', pe: 'D', num: 9, pele: 1, cabelo: 1, selecao: 'sel_bra', clube: 'porto', idade: 21, seed: seed || 12, curta: true });
const partida = (jogo, gols, mais) => { const ev = gols.map(([time, minuto, autor, penalti]) => ({ tipo: 'GOL', time, minuto, autor, penalti: !!penalti })).concat(mais || []), p = M.simular(jogo.cfg, []); return Object.assign(Object.create(Object.getPrototypeOf(p)), p, { eventos: ev }); };
function anota(C, jogo, a, b, mais, min) { // põe o resultado e só passa pela regra da rivalidade
  const cfg = K.config(C, jogo), g = []; for (let i = 0; i < a; i++) g.push(['CASA', min || 20 + i, cfg.casa.time.jogadores[9].id]); for (let i = 0; i < b; i++) g.push(['FORA', min || 21 + i, cfg.fora.time.jogadores[9].id]);
  jogo.res = { placar: { CASA: a, FORA: b }, vencedor: a > b ? 'CASA' : b > a ? 'FORA' : null }; K.anotarConfronto(C, jogo, partida({ cfg }, g, mais)); return jogo;
}
const jogoLiga = (C, id, pred) => C.ligas[K.time(C, id).div].flat().find(j => (j.casa === id || j.fora === id) && !j.res && (!pred || pred(j)));
function ateClassico(C, id) { const r = K.time(C, id).rival; for (let d = C.data; d < C.calendario.length; d++) { const j = K.jogosDaData(C, d).find(x => !x.res && [x.casa, x.fora].includes(id) && [x.casa, x.fora].includes(r)); if (j) { C.data = d; return j; } } return null; }

T.LISTA.push(
  ['RV1', 'Rivalidade entre clubes: cresce, vira clássico, guarda a história e tem limite', () => {
    const C = tec(21), t = K.time(C, 'porto'), tr = K.time(C, t.rival), j0 = jogoLiga(C, 'porto', j => ![j.casa, j.fora].includes(t.rival)), o = K.time(C, j0.casa === 'porto' ? j0.fora : j0.casa);
    ok(K.rivalidade(C, t, tr) >= 60 && K.ehClassico(C, t, tr) && K.rivalidade(C, t, o) === 0 && !K.ehClassico(C, t, o), 'começo errado'); const peso0 = K.pesoRivalidade(C, t, o);
    anota(C, j0, 4, 0, [{ tipo: 'CONFUSAO', minuto: 50 }]); const n1 = K.rivalidade(C, t, o); ok(n1 > 8 && n1 < 30, 'goleada com confusão deveria criar implicância: ' + n1);
    const P = C.riv.p[Object.keys(C.riv.p).find(k => k.includes(o.id))]; P.n = 48; const j1 = { ...j0, id: j0.id + 'v', res: null }; ok(!K.config(C, j1).regras.classico, 'clássico cedo demais'); const pub0 = K.publico(C, j1).pessoas;
    anota(C, j1, 1, 0, [], 89); ok(K.ehClassico(C, t, o) && C.noticias.some(n => n.q === 'Nasce um clássico'), 'não virou clássico'); ok(K.pesoRivalidade(C, t, o) > peso0 + .3, 'clássico novo não pesa');
    j1.res = null; const c = K.config(C, j1); ok(c.regras.classico && c.quente >= .95 && c.rivalidade.n >= 50, 'a partida não sabe do clássico'); ok(K.publico(C, j1).pessoas >= pub0, 'clássico com menos gente');
    const R = K.retrospecto(C, 'porto', o.id), Q = K.retrospecto(C, o.id, 'porto'); ok(R.v + R.d === 2 && R.v === Q.d && R.gp === Q.gc && R.u.length === 2 && R.mem.length >= 2, 'retrospecto não bate dos dois lados');
    const n2 = P.n; P.n = 90; for (let i = 0; i < 9; i++) anota(C, { ...j1, res: null }, 5, 0); ok(P.n <= 100 && P.mem.length <= 8 && P.u.length <= 10, 'passou do limite'); return `0 → ${n1} com goleada → ${n2} com gol aos 89: virou clássico; tradicional começa em ${K.RIVALIDADE.TRAD}`;
  }],
  ['RV2', 'Semana de clássico: três escolhas, aposta, ingresso e a conta depois do jogo', () => {
    const C = tec(22), h = C.humanos[0], j = ateClassico(C, 'porto'); ok(j, 'sem clássico no calendário'); const S = K.semanaRival(C, h); ok(S && S.tipo === 'classico' && S.red.length >= 3 && S === K.semanaRival(C, h), 'semana não abriu');
    const ops = K.opcoesSemana(C, h).map(o => o.k); ok(['prov', 'cob', 'ap'].every(k => ops.includes(k)) && ops.includes('ing') === (j.casa === 'porto'), 'faltou escolha: ' + ops);
    const L = j.casa === 'porto' ? 'casa' : 'fora', O = L === 'casa' ? 'fora' : 'casa', forma = (c, l) => c[l].time.jogadores.reduce((s, x) => s + (x.forma === undefined ? 50 : x.forma), 0), nervo = c => c[L].time.jogadores.reduce((s, x) => s + (x.nervo || 0), 0), c0 = K.config(C, j), t0 = K.fe(h);
    ok(K.responderSemana(C, h, 'prov', 0) && K.responderSemana(C, h, 'prov', 0) === null, 'respondeu duas vezes'); const c1 = K.config(C, j); ok(forma(c1, O) > forma(c0, O) && K.fe(h) > t0, 'provocar deveria animar o outro lado e a torcida');
    K.responderSemana(C, h, 'cob', 1); ok(nervo(K.config(C, j)) <= nervo(c1), 'treino fechado não acalmou'); K.responderSemana(C, h, 'ap', 0);
    if (S.casa) { const r0 = K.publico(C, j); K.responderSemana(C, h, 'ing', 2); const r1 = K.publico(C, j); ok(r1.renda > r0.renda && r1.pessoas <= r0.pessoas, 'preço de clássico não mexeu na renda'); }
    ok(K.opcoesSemana(C, h).length === 0, 'sobrou escolha'); const f1 = K.fe(h); anota(C, j, j.casa === 'porto' ? 0 : 2, j.casa === 'porto' ? 2 : 0); ok(h.pos && h.pos.s === -1 && h.pos.li.length >= 2 && K.fe(h) < f1, 'a derrota não cobrou a provocação'); ok(C.riv.mom && C.riv.mom.jogo === j.id && K.momentoRival(C).venc !== 'porto', 'sem gancho para a cena');
    for (const k of ['apostas', 'apostasEu']) ok(X[k].every(a => a.split('|').length === 3), k + ' sem as 3 partes'); return `escolhas: ${ops.join(', ')}; ${h.pos.li.length} cobranças no dia seguinte`;
  }],
  ['RV3', 'Técnicos: mágoa de quem tomou o seu lugar, provocação e memória pelo nome', () => {
    const C = tec(23), h = C.humanos[0]; h.conf = 0; K.demitir(C, h, 'teste'); const novo = h.demissao && h.demissao.novo; ok(novo && h.tecRiv[novo].n >= 30, 'o substituto não virou desafeto'); ok(K.desafetos(C, h)[0].nome === novo, 'desafeto fora da lista');
    const b = C.times.find(x => x.div === 1 && x.tec && !x.tec.int), nome = b.tec.n; K.assumir(C, h, b.id); ok(h.clube === b.id && h.tecRiv[nome] && h.tecRiv[nome].n > 0, 'quem perdeu o cargo não ligou'); for (let i = 0; i < 30; i++) K.mexeTec(C, h, 'Fulano ' + i, i); ok(Object.keys(h.tecRiv).length <= 14, 'lista de técnicos sem limite'); K.mexeTec(C, h, 'Fulano 29', -300); ok(h.tecRiv['Fulano 29'].n === -60, 'respeito sem piso'); return `${novo} assumiu a vaga e virou ${K.nivelTec(h.tecRiv[novo] ? h.tecRiv[novo].n : 32).nome.toLowerCase()}`;
  }],
  ['RV4', 'Rival pessoal: o mesmo por anos, evolui junto, disputa gols e se despede', () => {
    const C = atl(24), e = C.eu; K.rivalEu(C) || K.escolherRival(C); const A = K.arqEu(C); ok(A && A.id && K.RIVALIDADE.JEITOS[A.j], 'sem rival'); const p = K.jogador(C, A.id), j = K.eu(C); K.escolherRival(C); ok(K.arqEu(C) === A && e.extra.rival.id === A.id, 'trocou de rival sem motivo');
    for (const a in j.attr) j.attr[a] = Math.min(97, j.attr[a] + 9); const g0 = M.geral(p); K.evoluir(C, .1, 'fim'); ok(M.geral(p) > g0 && M.geral(p) <= Math.max(g0, M.geral(j)) + 3, `rival parado: ${g0} → ${M.geral(p)}`); const g1 = M.geral(p);
    K.mexeArq(C, 500, -500); ok(A.n <= 100 && A.tom === -60, 'sem limite'); p.lesao = 6; K.diaDoArq(C); const v = K.eventoArq(C); ok(v && v.ops.length === 3, 'lesão sem evento'); const tom = A.tom; ok(K.responderArq(C, 0) && A.tom > tom && !K.eventoArq(C), 'resposta não valeu');
    const t = K.meuClube(C), longe = C.times.find(x => x.div === t.div + 1); if (K.janela(C)) { K.transferir(C, p.id, longe.id, 0); for (const a in p.attr) p.attr[a] = 88; A.apr = null; const x = K.aproximarArq(C, A); ok(x && x.div === t.div && K.clubeDe(C, p.id) === x && !K.aproximarArq(C, A), 'rival ficou longe'); }
    p.idade = 39; K.escolherRival(C); const B = K.arqEu(C); ok(B && B.id !== A.id && e.arqs[0].nome === A.nome, 'aposentado continua rival'); const D2 = salva(C); ok(K.validar(D2) && K.arqEu(D2).id === B.id && D2.eu.arqs.length === 1, 'save perdeu o rival'); return `${A.nome} foi de ${g0} a ${g1}; depois veio ${B.nome}`;
  }],
  ['RV5', 'Polêmica do vídeo: contra e a favor, com resposta, multa e juiz mais duro', () => {
    const C = tec(25), h = C.humanos[0], j = jogoLiga(C, 'porto'), L = j.casa === 'porto' ? 'CASA' : 'FORA', anulado = time => [{ tipo: 'VAR', resultado: 'ANULADO', lance: 'GOL', time, minuto: 80 }]; anota(C, j, 1, 1, anulado(L)); ok(h.pol && h.pol.k === 'contra' && !/\{/.test(h.pol.txt), 'sem polêmica');
    const cx = K.time(C, 'porto').caixa; K.responderPolemica(C, h, 1); ok(!h.pol && K.time(C, 'porto').caixa < cx && h.juiz, 'esbravejar sem multa'); const j2 = jogoLiga(C, 'porto'), r1 = K.config(C, j2).arbitro.rigor; h.juiz = null; const r0 = K.config(C, j2).arbitro.rigor; ok(r1 > r0 || r0 >= 1, 'juiz não ficou mais duro'); ok(WF.Dados.ARBITROS.every(a => a.rigor <= 1), 'mexeu na lista de juízes');
    anota(C, j2, 0, 0, anulado(j2.casa === 'porto' ? 'CASA' : 'FORA')); ok(!h.pol, 'polêmica todo jogo cansa'); C.riv.pol = -99; const j3 = jogoLiga(C, 'porto'); anota(C, j3, 0, 0, anulado(j3.casa === 'porto' ? 'FORA' : 'CASA')); ok(h.pol && h.pol.k === 'favor' && K.responderPolemica(C, h, 0).txt, 'a favor não abriu'); return `rigor do juiz seguinte: ${r0} → ${Math.round(r1 * 100) / 100}`;
  }],
  ['RV6', 'Chapéu na janela: cobrir, deixar ou blefar, sem travar o jogo', () => {
    const r = [0, 1, 2].map(i => { const C = tec(26 + i), h = C.humanos[0]; let n = 0; while (!h.chapeu && n++ < 400) { h.chJ = null; C.seed++; K.verChapeu(C, h); } const x = K.chapeuDe(C, h); ok(x, 'nenhum chapéu na janela'); const t = K.time(C, 'porto'); t.caixa = x.v * 3; while (t.jogadores.length >= WF.ECONOMIA.elencoMax) t.jogadores.pop(); K.responderChapeu(C, h, i); ok(!h.chapeu, 'chapéu preso'); const c = K.clubeDe(C, x.j); ok(i === 0 ? c === t && t.caixa < x.v * 3 : c === x.b, 'jogador no clube errado'); ok(K.retrospecto(C, 'porto', x.b.id).mem.some(m => m.ico === '🎩'), 'ninguém guardou'); return x.jog.nome; });
    const C = tec(30), h = C.humanos[0]; h.chapeu = { j: 'nao_existe', para: 'x', v: 1, vence: 0, txt: '' }; K.verChapeu(C, h); ok(!h.chapeu, 'chapéu inválido ficou'); return r.join(', ');
  }],
  ['RV7', 'Assuntos do momento: somem, uma postagem por data e textos sem repetir', () => {
    const C = atl(27), e = C.eu; for (let i = 0; i < 20; i++) K.assunto(C, 'a' + i, '#Tag' + i, 'txt', 10 + i); ok(C.riv.ass.length <= 14 && K.assuntosDoMomento(C).length === 5, 'lista sem limite'); const a = K.assuntosDoMomento(C)[0]; ok(K.entrarNoAssunto(C, e, a.k, 'serio').txt && !K.entrarNoAssunto(C, e, a.k, 'meme'), 'postou duas vezes'); C.data += 5; ok(!K.assuntosDoMomento(C).length, 'assunto velho não saiu'); C.data -= 5;
    const us = new Set(); let rep = 0; for (let i = 0; i < 6; i++) { const D = tec(40), h = D.humanos[0], j = ateClassico(D, 'porto'); D.riv = C.riv; h.sem = null; j.id += i; const S = K.semanaRival(D, h); for (const x of S.red) { if (us.has(x[1])) rep++; us.add(x[1]); ok(!/\{|undefined/.test(x[1]), 'marcador solto: ' + x[1]); } } ok(rep <= us.size / 3, `repetiu ${rep} de ${us.size}`);
    let n = 0; for (const k in X) { ok(new Set(X[k]).size === X[k].length, 'frase repetida em ' + k); n += X[k].length; } return `${n} frases; ${us.size} diferentes em 6 clássicos, ${rep} repetida(s)`;
  }],
  ['RV8', 'Save antigo sem rivalidade abre, joga e salva nos dois modos', () => {
    const r = [tec(28), atl(29)].map(C => { delete C.riv; for (const H of C.humanos.concat(C.eu || [])) for (const k of ['sem', 'pos', 'pol', 'tecRiv', 'chapeu', 'juiz', 'arq', 'arqs', 'exs', 'assD']) delete H[k]; let D = salva(C); ok(K.validar(D) && !D.riv, 'não abriu'); const H = D.eu || D.humanos[0], id = H.clube; ok(K.rivaisDoClube(D, id).length === 1 && K.assuntosDoMomento(D).length === 0, 'tela sem dados quebrou'); const er = [], ce = console.error; console.error = (...a) => { if (/rivalidade/.test(a[0])) er.push(String(a[1])); }; try { for (let i = 0; i < 5; i++) { K.avancar(D); K.opcoesSemana(D, H); } } finally { console.error = ce; } ok(!er.length, er[0]); ok(D.riv && Object.keys(D.riv.p).length, 'não começou a contar'); D = salva(D); ok(K.validar(D) && Object.keys(D.riv.p).length, 'não salvou'); return JSON.stringify(D.riv).length; }); return `${r.join(' e ')} letras no save`;
  }]
);
})(typeof window !== 'undefined' ? window : globalThis);
