/* TESTES DOS RECURSOS NOVOS: impulsos, acessórios, empresários e a carreira com rival, lesão, conquistas e gala.
   Entram na mesma lista de testes.js (tela "Testes" e node testes/rodar.js). */
(function (raiz) {
'use strict';
const WF = raiz.WFM, K = WF.Carreira, M = WF.Motor, T = WF.Testes; if (!T) return;
const ok = (c, msg) => { if (!c) throw new Error(msg); };
const jogador = (seed, pos) => K.novaJogador({ nome: 'Teste Extra', pos: pos || 'ATA', estilo: 'finalizador', pe: 'D', num: 9, pele: 1, cabelo: 1, selecao: 'sel_bra', clube: K.clubesParaComecar()[0].id, idade: 20, seed: seed || 21, curta: true });
T.LISTA.push(
  ['AC1', 'Impulsos: catálogo, estoque, gastar e dar', () => {
    const I = raiz.Impulsos; ok(I && I === WF.Impulsos, 'window.Impulsos não existe'); I._zerar(true);
    ok(I.catalogo.length >= 6, 'catálogo pequeno'); for (const x of I.catalogo) { ok(x.id && x.nome && x.icone && x.desc, 'item sem nome/ícone: ' + x.id); ok(x.dur >= 60 && x.dur <= 300, 'duração fora de 60–300: ' + x.id); ok(I.SEIS.every(k => typeof x.mods[k] === 'number'), 'mods sem as seis chaves: ' + x.id); const sobe = I.SEIS.filter(k => x.mods[k] !== 1); ok(sobe.length && sobe.every(k => x.mods[k] >= 1.05 && x.mods[k] <= 1.25), 'multiplicador fora de 1.05–1.25: ' + x.id); ok(x.qtd === undefined, 'catálogo com qtd'); }
    ok(I.disponiveis().length === 0 && I.gastar('energetico') === null, 'estoque vazio deveria negar');
    I.dar('energetico', 2); I.dar('ginga'); const d = I.disponiveis(); ok(d.length === 2 && d.find(x => x.id === 'energetico').qtd === 2, 'dar não somou');
    const g = I.gastar('energetico'); ok(g && g.id === 'energetico' && g.qtd === undefined && g.mods.folego > 1, 'gastar não devolveu o item'); ok(I.qtd('energetico') === 1, 'gastar não tirou 1');
    I.gastar('energetico'); ok(!I.disponiveis().some(x => x.id === 'energetico'), 'item zerado continua disponível'); ok(I.dar('nao_existe', 3) === 0, 'deu item que não existe');
    I._zerar(); const p = I.inventario(); ok(Object.keys(I.PRESENTE).every(k => p[k] === I.PRESENTE[k]), 'sem presente de boas-vindas');
    return `${I.catalogo.length} impulsos, estoque, gastar/dar e presente de boas-vindas ok`;
  }],
  ['AC2', 'Acessórios: comprar, equipar com bônus, trocar, tirar e save', () => {
    const A = raiz.Acessorios; ok(A, 'window.Acessorios não existe'); const C = jogador(22), e = C.eu, j = K.eu(C); e.din = 1e6; e.fama = 40; /* com fama a loja já abriu (js/desgaste.js) */
    const f0 = j.attr.fin, d0 = j.attr.dri, fama0 = e.fama;
    ok(A.comprar('ac_ch_trovao', C) === null && A.tem('ac_ch_trovao', C), 'não comprou'); ok(j.attr.fin === Math.min(99, f0 + 1), 'bônus de finalização não entrou');
    ok(A.equipados(C).length === 1 && A.equipados(C)[0].tipo === 'chuteira' && /^#/.test(A.equipados(C)[0].cor), 'equipados() errado');
    A.comprar('ac_ch_noite', C); ok(j.attr.fin === f0 && j.attr.dri === Math.min(99, d0 + 1), 'trocar de chuteira não trocou o bônus');
    A.comprar('ac_cord_ouro', C); ok(e.fama > fama0 && A.equipados(C).length === 2, 'cordão sem fama'); const fama1 = e.fama; A.desequipar('cordao', C); A.equipar('ac_cord_ouro', C); ok(e.fama === fama1, 'fama entrou duas vezes');
    A.desequipar('chuteira', C); ok(j.attr.dri === d0 && A.equipados(C).length === 1, 'tirar não devolveu a qualidade');
    ok(A.comprar('ac_ch_noite', C) === 'Você já tem.', 'comprou duas vezes'); e.din = 0; ok(/Faltam/.test(A.comprar('ac_ch_lava', C)), 'comprou sem dinheiro');
    A.equipar('ac_ch_noite', C); const jogo = K.jogosDaData(C).find(x => K.euNoJogo(C, x)); if (jogo) { const cfg = K.config(C, jogo, {}), lado = ['casa', 'fora'].map(l => cfg[l].time.jogadores.find(p => p.id === j.id)).find(Boolean); ok(!lado || lado.chut === A.item('ac_ch_noite').cor, 'a chuteira não vai para o campo'); }
    const L = K.expandir(JSON.parse(JSON.stringify(K.compactar(C)))); ok(K.validar(L) && L.eu.acess.usa.chuteira === 'ac_ch_noite', 'save não guardou o armário');
    const velho = jogador(23); delete velho.eu.acess; ok(K.validar(velho) && A.equipados(velho).length === 0, 'save antigo sem armário quebrou');
    return `${A.catalogo.length} acessórios em ${Object.keys(A.TIPOS).length} tipos; bônus entra e sai certo; fama só uma vez; save ok`;
  }],
  ['AC3', 'Empresários: perfis, multa para trocar, ligações, renovação e escândalo', () => {
    const C = jogador(24), e = C.eu, AG = K.AGENTES_EU; ok(Object.keys(AG).length >= 9, 'poucos empresários');
    for (const a of Object.values(AG)) ok(a.nome && typeof a.com === 'number' && typeof a.rep === 'number' && typeof a.multa === 'number' && a.prop > 0, 'empresário sem perfil: ' + a.nome);
    ok(['brasil', 'europa', 'arabia'].every(f => Object.values(AG).some(a => a.foco === f)) && Object.values(AG).some(a => a.patro >= .3), 'faltam especialistas');
    e.rep = 100; e.din = 0; ok(K.trocarAgente(C, 'ingrid') === null && e.ag === 'ingrid' && e.agC, 'não contratou');
    const multa = K.multaAgente(C); ok(multa > 0, 'contrato sem multa'); ok(/multa/.test(K.trocarAgente(C, 'zeca')) && e.ag === 'ingrid', 'trocou sem pagar multa');
    e.din = multa + 10; ok(K.trocarAgente(C, 'zeca') === null && e.ag === 'zeca' && e.din === 10, 'multa não cobrada');
    e.agEv = { tipo: 'escandalo', ag: 'zeca', txt: 'teste' }; ok(K.agenteEvento(C).ops.length === 2, 'escândalo sem opções'); K.responderAgente(C, 1); ok(e.ag === 'familia' && !e.agEv, 'demitir não voltou para a família');
    K.trocarAgente(C, 'chicao'); e.agEv = { tipo: 'renova', ag: 'chicao', com: .07, anos: 2 }; K.responderAgente(C, 0); ok(K.agente(C).com === .07 && e.agC.fim >= C.temporada, 'renovação não mudou a comissão');
    let lig = 0; for (let i = 0; i < 25 && !C.fim; i++) { K.avancar(C); lig = (e.agMsgs || []).length; } ok(K.validar(C), 'carreira inválida depois das ligações');
    return `${Object.keys(AG).length} empresários; multa ${K.dinheiro(multa)}; escândalo, renovação e ${lig} ligações ok`;
  }],
  ['AC4', 'Carreira: rival, duelos, lesão com tratamento, conquistas, gala e impulsos de prêmio', () => {
    const I = raiz.Impulsos; I._zerar(true); const C = jogador(25), e = C.eu, j = K.eu(C); ok(I.total() >= 2, 'sem impulsos de presente na carreira nova');
    let n = 0; while (!C.fim && n++ < 400) K.avancar(C);
    const rv = K.extraEu(C).rivHist[0] || null, cq = K.conquistasEu(C).filter(q => q.ano); ok(cq.some(q => q.id === 'estreia'), 'conquista de estreia não saiu'); ok(rv || K.extraEu(C).semRival, 'nenhum rival na temporada');
    ok(I.total() > 2, 'conquistas não deram impulso');
    K.extraEu(C).gala = { ano: 2026, pr: ['🌟 Teste'] }; const g = K.discursoGala(C, 0); ok(g && !K.galaEu(C), 'discurso da gala falhou');
    j.lesao = 6; K.extraEu(C).trat = 0; const t = K.tratamentoEu(C); ok(t && t.ops.length === 3, 'sem opções de tratamento'); e.din = 1e5; K.tratarEu(C, 'clinica'); ok(j.lesao > 0 && j.lesao < 6 && !K.tratamentoEu(C), 'clínica não encurtou');
    j.lesao = 3; K.extraEu(C).trat = 0; K.tratarEu(C, 'infiltra'); ok(j.lesao === 0 && K.extraEu(C).risco === 1, 'infiltração sem risco');
    const L = K.expandir(JSON.parse(JSON.stringify(K.compactar(C)))); ok(K.validar(L) && L.eu.extra && L.eu.extra.conq.estreia, 'save sem as conquistas');
    return `${cq.length} conquistas; rival ${rv ? rv.nome + (rv.ven ? ' (vencido)' : ' (perdeu)') : 'não achado'}; ${I.total()} impulsos; gala e tratamentos ok`;
  }],
  ['PAD1', 'Controle nos menus: passos dos números (proposta, salário, filtros)', () => {
    const N = WF.Pad && WF.Pad.num; ok(N && N.passo && N.proximo, 'WFM.Pad.num não existe');
    ok(N.passo(30) === 1 && N.passo(100) === 5 && N.passo(12000) === 500 && N.passo(650) === 50, 'passos fora do esperado: ' + [N.passo(30), N.passo(100), N.passo(12000), N.passo(650)]);
    ok(N.proximo('12345', 1, {}) === '12500' && N.proximo('12345', -1, {}) === '12000', 'não arredondou para o passo');
    ok(N.proximo('', 1, { ref: 16 }) === '16' && N.proximo('', 1, { min: 0 }) === '0', 'campo vazio não começou na dica');
    ok(N.proximo('0', -1, { min: 0 }) === '0' && N.proximo('99', 1, { max: 99 }) === '99', 'passou do mínimo/máximo');
    ok(N.proximo('1000', 1, { mult: 10 }) === '1500', 'passo grande (L2/R2) errado');
    ok(+N.proximo('0', 1, { escala: 5000 }) === 200, 'campo zerado não usou a escala');
    ok(N.proximo('0.5', 1, { step: '0.1' }) === '0.6', 'passo com casa decimal');
    let v = '530', n = 0; while (+v < 1100 && n < 60) { v = N.proximo(v, 1, {}); n++; } ok(n <= 18, 'subir de 530 a 1100 pede ' + n + ' toques');
    return 'passos de 5% arredondados; vazio começa na dica; limites e passo grande ok';
  }]
);
})(typeof window !== 'undefined' ? window : globalThis);
