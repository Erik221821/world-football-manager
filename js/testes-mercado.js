/* TESTES DO MERCADO: janela com datas e dia do fechamento, negociação em etapas, empréstimo, contraproposta de venda,
   ligação do clube (técnico e jogador) e conselhos da comissão. Entram na mesma lista de testes.js. */
(function (raiz) {
'use strict';
const WF = raiz.WFM, K = WF.Carreira, M = WF.Motor, T = WF.Testes; if (!T || !K.infoJanela) return;
const ok = (c, msg) => { if (!c) throw new Error(msg); };
const nova = s => { const C = K.nova({ seed: s, curta: true, humanos: [{ nome: 'Teste', clube: 'porto' }] }); return { C, h: C.humanos[0], t: K.time(C, 'porto') }; };
const salvaVolta = C => K.expandir(JSON.parse(JSON.stringify(K.compactar(C))));
const alvo = (C, h, f, tipo) => K.buscarJogadores(C, h, { vem: 1, por: 600, ...f }).itens.find(x => x.c && !K.abrirNegociacao(C, h, x.j.id, tipo || 'compra').erro);
T.LISTA.push(
  ['MC1', 'Janela: aberta, dia do fechamento, fechada e placar do mercado', () => {
    const { C, h } = nova(41), s0 = K.textoJanela(C); ok(s0.i.aberta && /ABERTA/.test(s0.titulo) && s0.i.falta > 0, 'a temporada não começa com a janela aberta');
    const ult = s0.i.ate; C.data = ult; const s1 = K.textoJanela(C); ok(s1.i.ultimo && /fechamento/.test(s1.titulo), 'último dia não é o dia do fechamento');
    const antes = K.placarMercado(C).length; K.mercadoDaData(C); const hoje = K.placarMercado(C, C.data); ok(hoje.length > 0 && K.placarMercado(C).length > antes, 'os clubes não negociaram no fechamento');
    ok(C.noticias.some(n => /Dia do fechamento/.test(n.txt)) && C.tvMercado && C.tvMercado.fecha, 'sem notícia ou TV do fechamento');
    C.data = ult + 1; const s2 = K.textoJanela(C); ok(!s2.i.aberta && /FECHADA/.test(s2.titulo) && s2.i.falta > 0, 'janela não fechou');
    const fora = K.buscarJogadores(C, h, { por: 50 }).itens.find(x => x.c); ok(/fechada/.test(K.abrirNegociacao(C, h, fora.j.id, 'compra').erro || ''), 'comprou com a janela fechada');
    const livre = K.buscarJogadores(C, h, { livres: 1, vem: 1, por: 50 }).itens[0]; ok(livre && !K.abrirNegociacao(C, h, livre.j.id).erro, 'livre não pôde ser contratado com a janela fechada');
    ok(C.livres.length >= 100, 'poucos jogadores livres'); ok(K.validar(salvaVolta(C)), 'save inválido');
    return `${s0.sub}; fechamento com ${hoje.length} negócios; ${s2.sub}`;
  }],
  ['MC2', 'Negociação em etapas: clube, jogador, parcelas, revenda, empréstimo e contraproposta de venda', () => {
    const { C, h, t } = nova(43); t.caixa = 2e6; const x = alvo(C, h, { geralMin: 66 }); ok(x, 'nenhum alvo'); const id = x.j.id, n = C.negs[id];
    const r1 = K.proporClube(C, h, id, { valor: Math.round(x.preco * .75), parcelas: 1 }); ok(['contra', 'recusa'].includes(r1.res) && n.pac < 100, 'oferta baixa não baixou a paciência: ' + r1.res);
    const r2 = K.proporClube(C, h, id, { valor: x.preco, parcelas: 2, revenda: 10 }); ok(r2.res === 'aceita' && n.etapa === 'jogador', 'clube não aceitou o preço pedido: ' + r2.msg);
    const P = K.pedidoJogador(C, n); ok(P.sal > 0 && K.PAPEIS[P.papel], 'pedido do jogador vazio');
    const r3 = K.proporJogador(C, h, id, { ...P, sal: Math.round(P.sal * .6), papel: 'reserva' }); ok(r3.res !== 'aceita', 'aceitou salário baixo como reserva');
    const r4 = K.proporJogador(C, h, id, r3.contra || P); ok(r4.fechou && K.clubeDe(C, id) === t, 'contrato não fechou: ' + r4.msg);
    ok(x.j.papel && x.j.sal > 0 && x.j.revenda && x.j.revenda.pct === 10 && (C.parcelas || []).length === 1, 'contrato sem papel, salário, revenda ou parcela');
    const e = alvo(C, h, { idadeMax: 22, geralMin: 55 }, 'emprestimo'); ok(e, 'ninguém para empréstimo'); const de = e.c;
    const r5 = K.proporClube(C, h, e.j.id, { taxa: Math.round(K.valor(e.j) * .2), salario: 100, opcao: Math.round(K.valor(e.j) * 1.2) }); ok(r5.fechou && e.j.emprestimo && K.clubeDe(C, e.j.id) === t, 'empréstimo não fechou: ' + r5.msg);
    const L = salvaVolta(C); ok(K.validar(L) && K.jogador(L, e.j.id).emprestimo, 'save perdeu o empréstimo');
    K.devolverEmprestimos(C); ok(K.clubeDe(C, e.j.id) === de && !e.j.emprestimo, 'empréstimo não terminou');
    const v = t.jogadores.filter(j => j.id !== id && K.podeSair(t, j)).sort((a, b) => M.geral(b) - M.geral(a))[3], b = C.times.find(c => c !== t && !K.humano(C, c.id) && c.div === t.div);
    C.propostas.push({ id: 9001, jogador: v.id, de: t.id, para: b.id, valor: K.valor(v), vence: C.data + 4 }); const r6 = K.contraVenda(C, h, 9001, K.valor(v) * 9); ok(r6.res === 'recusa' || r6.res === 'contra', 'aceitou valor absurdo');
    const r7 = K.contraVenda(C, h, 9001, K.valor(v)); ok(r7.res === 'aceita' && K.clubeDe(C, v.id) === b, 'contraproposta justa não vendeu: ' + r7.msg);
    return `${x.j.nome}: ${r1.res} → aceito; jogador ${r3.res} → fechou (${x.j.papel}); empréstimo de ${e.j.nome} foi e voltou; venda de ${v.nome} por contraproposta`;
  }],
  ['MC3', 'Ligação do clube: técnico indica jogadores e o clube cumpre na janela; jogador muda de clube pelo telefone', () => {
    const { C, h, t } = nova(47), b = C.times.filter(x => x !== t && x.div === t.div && !K.humano(C, x.id)).sort((p, q) => K.nivel(p) - K.nivel(q))[0];
    C.ligacao = { tipo: 'tecnico', h: h.nome, clube: b.id, t: C.temporada, vence: C.data + 3 }; ok(K.ligacaoPendente(C), 'ligação sumiu');
    const ind = K.indicaveis(C, C.ligacao); ok(ind.length >= 3, 'poucos nomes para indicar'); const ids = ind.slice(-3).map(x => x.id), av = K.avaliarIndicacao(C, C.ligacao, ids); ok(av.aceitos.length + av.fora.length === 3, 'avaliação perdeu nomes');
    const r = K.responderLigacao(C, true, ids); ok(r.ok && h.clube === b.id && !C.ligacao, 'não assumiu o clube: ' + r.msg); ok(!av.aceitos.length || C.promessas.length === 1, 'promessa não registrada');
    K.cumprirPromessas(C); ok(!(C.promessas || []).length, 'promessa ficou pendente'); const feitas = av.aceitos.filter(x => K.clubeDe(C, x.id) === b).length; ok(C.noticias.some(n => /Promessa cumprida|não conseguiu/.test(n.txt)) || !av.aceitos.length, 'sem notícia da promessa');
    const J = K.novaJogador({ nome: 'Teste Fone', pos: 'ATA', estilo: 'finalizador', pe: 'D', num: 9, pele: 1, cabelo: 1, selecao: 'sel_bra', clube: K.clubesParaComecar()[0].id, idade: 22, seed: 49, curta: true });
    for (let i = 0; i < 6 && !J.eu.propostas.length; i++) K.gerarPropostas(J, 2); ok(J.eu.propostas.length, 'nenhuma proposta ao jogador'); const novo = J.eu.propostas[0].clube;
    J.ligacao = { tipo: 'jogador', clube: novo, t: J.temporada, vence: J.data + 3 }; const ij = K.indicaveis(J, J.ligacao); const rj = K.responderLigacao(J, true, ij.slice(0, 1).map(x => x.id)); ok(rj.ok && J.eu.clube === novo, 'jogador não mudou de clube: ' + rj.msg);
    return `técnico foi para o ${b.nome}, ${av.aceitos.length} aceitos e ${feitas} contratados; jogador foi para o ${K.time(J, novo).nome}`;
  }],
  ['MC4', 'Conselhos da comissão com "Aplicar" e conselho do intervalo', () => {
    const { C, h, t } = nova(53), jogo = K.jogosDaData(C).find(j => j.casa === t.id || j.fora === t.id); t.jogadores[3].moral = 30; t.jogadores[5].cond = 50;
    const v = K.conselhosComissao(C, h, jogo); ok(v.length >= 2 && v.every(c => c.acao && c.botao && c.txt), 'conselhos sem ação');
    let n = 0; v.forEach(c => { const r = K.aplicarConselho(C, h, c); ok(r.msg || r.abrir, 'conselho não aplicou: ' + c.id); n++; });
    const i = K.conselhoIntervalo({ meus: 0, deles: 1, posse: 40, fin: 3, finDeles: 9, noAlvo: 1, tatica: { mentalidade: 0, pressao: 0, ritmo: 0, linha: 0 } }); ok(i.length && i[0].dados.mentalidade === 1, 'intervalo perdendo não manda atacar');
    return `${n} conselhos aplicados (${v.map(c => c.id).join(', ')}); intervalo: ${i.length} sugestões`;
  }]
);
})(typeof window !== 'undefined' ? window : globalThis);
