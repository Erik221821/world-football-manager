/* VIDA DO TÉCNICO: torcida, entrevistas, boatos e notícias, proposta para vender a partida e olheiros. Completa a Carreira; sem tela.
   Tudo aqui é ficção: intermediários, veículos de imprensa e olheiros não existem. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA, KC = raiz.WFM.COMPETICOES, NV = D.NIVEL_DIV;
const VEICULOS = ['Rádio Arquibancada', 'Canal da Bola', 'Jornal do Estádio', 'Podcast Segunda Bola', 'TV Grande Área', 'Portal Apito Final'];
const COMPRA = [([j, b, t, v, p]) => `${b} contrata ${j} (${p})${t ? `, que estava no ${t}` : ', que estava sem clube'}${v ? `. Negócio de ${v}` : ''}.`, ([j, b, t, v, , i]) => `É oficial: ${j}, ${i} anos, é o novo reforço do ${b}${t ? `. Ele deixa o ${t}${v ? ` por ${v}` : ''}` : ''}.`, ([j, b, t, v, p]) => t ? `${t} e ${b} fecham acordo: o ${p} ${j} muda de clube${v ? ` por ${v}` : ''}.` : `${j} (${p}) estava livre e assina com o ${b}.`, ([j, b, t, v]) => `${j} veste a camisa do ${b}${t ? ` e se despede do ${t}` : ''}${v ? `. Valor: ${v}` : ''}.`];
const BOATO = [(j, t, b) => `Boato: o ${b} monitora ${j}, do ${t}.`, (j, t, b) => `Nos bastidores, o ${b} prepara uma oferta por ${j}, do ${t}.`, (j, t, b) => `Empresário de ${j} (${t}) foi visto conversando com a diretoria do ${b}.`];
const BT = raiz.WFM.Textos || { lista: (k, r) => r, um: (C, k, r) => r, alt: (k, r) => r, dia: () => 0 }; // variações das frases: lib/textos-dados.js
if (BT.B) for (const s of BT.B.boato) BOATO.push((j, t, b) => BT.troca(s, { j, t, b }));
/* Perguntas: [resposta curta, moral do elenco, diretoria, torcida, frase que sai no jornal] */
const P = {
  vitoria: [['Boa vitória hoje. A que você credita o resultado?', [['Ao grupo, que trabalhou demais', 5, 0, 2, 'O mérito é todo dos jogadores.'], ['Ao nosso planejamento', 0, 3, 1, 'Nada foi por acaso, estudamos muito o adversário.'], ['Podemos jogar bem mais', -2, 2, 3, 'Vencemos, mas esta camisa pede mais futebol.']]],
    ['A torcida já sonha alto. Dá para sonhar junto?', [['Pés no chão', 1, 2, -1, 'Um jogo de cada vez.'], ['Vamos brigar em cima, sim', 4, -1, 5, 'Pode sonhar, torcedor. Estamos prontos.'], ['Agradecer o apoio', 2, 0, 4, 'A arquibancada jogou com a gente hoje.']]]],
  derrota: [['O que faltou hoje?', [['Assumir a culpa', 5, -2, 2, 'A responsabilidade é minha, não dos atletas.'], ['Cobrar os jogadores', -6, 2, 3, 'Alguns precisam entender o peso desta camisa.'], ['Reclamar da arbitragem', 2, -3, 2, 'Fomos prejudicados e todo mundo viu.']]],
    ['A pressão aumentou. Você teme pelo cargo?', [['Tenho a confiança da diretoria', 0, -1, 0, 'Meu trabalho aqui está só começando.'], ['Vou virar esse jogo', 3, 1, 3, 'Quem me conhece sabe que eu não desisto.'], ['Encerrar a entrevista', -2, -2, -3, 'Próxima pergunta, por favor. Aliás, acabou.']]]],
  empate: [['Ponto ganho ou dois perdidos?', [['Ponto ganho', 2, 0, -2, 'Em jogo difícil, somar também conta.'], ['Dois perdidos', -1, 1, 3, 'Tínhamos que ter vencido.'], ['Elogiar a entrega do time', 4, 0, 0, 'Ninguém pode reclamar da luta deste grupo.']]]],
  classico: [['Tem clássico chegando. O que o torcedor pode esperar?', [['Prometer a vitória', 4, -1, 7, 'Pode vir para o estádio: vamos ganhar.'], ['Respeitar o rival', 1, 2, 0, 'Clássico se ganha com respeito e trabalho.', 'calma'], ['Provocar o adversário', 5, -3, 6, 'Eles é que precisam se preocupar com a gente.', 'prov']]]],
  decisao: [['É jogo de mata-mata. Como está o elenco?', [['Focado e tranquilo', 4, 1, 1, 'Treinamos para isso a temporada inteira.'], ['Somos favoritos', 2, 1, 4, 'Temos time para passar, e vamos passar.'], ['O favorito é o outro lado', -1, -1, -2, 'A obrigação é deles.']]]],
  mercado: [['A janela está aberta. Vem reforço por aí?', [['Vamos buscar nomes fortes', 0, -2, 6, 'A torcida vai gostar do que está por vir.'], ['Confio neste elenco', 6, 1, -2, 'Meu time é este e eu confio nele.'], ['Olhar primeiro para a base', 2, 3, 2, 'Tem garoto bom aqui dentro pedindo passagem.']]]],
  crise: [['A torcida protestou no treino. Qual é o recado?', [['Pedir paciência', 0, 0, 2, 'Entendo a revolta. Vamos responder em campo.'], ['Pedir desculpas', 0, -1, 7, 'O torcedor tem toda a razão de cobrar.'], ['Defender o grupo da crítica', 7, 0, -5, 'Quem não ajuda, que pelo menos não atrapalhe.']]]],
  invicto: [['O time está embalado. Qual é o segredo?', [['União do elenco', 5, 0, 1, 'Aqui dentro um corre pelo outro.'], ['Elogiar a diretoria', 0, 5, 0, 'O clube nos dá tudo para trabalhar.'], ['Não existe segredo, só treino', 2, 1, 2, 'A semana de trabalho explica o domingo.']]]]
};
/* mais perguntas, com quatro respostas (entram no fim para não mudar as entrevistas já marcadas) */
P.vitoria.push(['Qual jogador merece destaque hoje?', [['Elogiar o garoto da base', 4, 1, 3, 'O menino jogou como gente grande. Tem futuro.'], ['Elogiar o goleiro', 3, 0, 1, 'Ganhamos lá atrás. O goleiro fechou o gol.'], ['Não destacar ninguém', 2, 1, 0, 'Destaque é o grupo. Todo mundo correu.']]]);
P.derrota.push(['O torcedor pede a sua saída. Vai entregar o cargo?', [['Jamais', 3, 0, -1, 'Eu não fujo de briga. Vou ficar e mudar isso.'], ['O cargo é da diretoria', 0, 3, 0, 'Quem decide é a diretoria. Eu sigo trabalhando.'], ['Pedir um voto de confiança', 2, 1, 3, 'Me deem mais alguns jogos. Vocês vão ver outro time.']]]);
P.empate.push(['O time cansou no segundo tempo?', [['Sim, vamos ajustar o físico', -1, 2, 1, 'O preparo físico vai ser cobrado nesta semana.'], ['Não, foi o calendário', 2, -1, 0, 'Jogamos três vezes em sete dias. Ninguém aguenta.'], ['O adversário fechou tudo', 1, 0, 0, 'Eles vieram para não perder. É difícil furar.']]]);
P.classico.push(['O rival diz que vocês são fregueses. Responde?', [['Ignorar a provocação', 2, 2, -1, 'Não respondo provocação. Respondo em campo.'], ['Lembrar a última vitória', 4, 0, 5, 'Freguês? Que eu me lembre, o último clássico foi nosso.'], ['Mandar um recado duro', 5, -3, 7, 'Domingo eles vão entender quem manda nesta cidade.', 'prov']]]);
P.classico.push(['Uma derrota no clássico derruba técnico. Pesa?', [['Clássico é igual aos outros', 1, 1, -3, 'São três pontos, como em qualquer rodada.', 'calma'], ['Pesa, e eu gosto', 4, 0, 4, 'Quem não gosta de pressão que vá pescar.'], ['Quem tem de tremer é o outro', 4, -2, 6, 'Pergunte isso para o técnico deles. Eu durmo bem.', 'prov']]],
  ['Dá para falar em goleada?', [['De jeito nenhum', 1, 2, -1, 'Quem fala em goleada antes ouve goleada depois.', 'calma'], ['Um a zero serve', 2, 1, 1, 'Meio a zero, se existisse, eu assinava.'], ['Dá, sim', 5, -3, 7, 'Tragam papel. Pode faltar espaço no caderno.', 'prov']]],
  ['As duas torcidas trocaram farpas a semana inteira. Você leu?', [['Não tenho rede social', 1, 1, 0, 'Meu telefone só recebe ligação e bronca da minha mãe.', 'calma'], ['Li, e ri muito', 2, 0, 5, 'Os nossos são mais engraçados. Isso já é meio ponto.'], ['Mostrei tudo ao elenco', 5, -1, 3, 'Está tudo impresso no vestiário. Com letra grande.']]]);
/* a arbitragem de vídeo e o técnico que virou desafeto (rivalidade.js diz quando) */
P.arbitragem = [['O lance do vídeo ainda está rendendo. O que você achou?', [['Prefiro falar de futebol', 2, 2, -1, 'O juiz erra, eu erro, vocês da imprensa também. Segue o jogo.'], ['Queremos ouvir o áudio', 1, 0, 3, 'Se está tudo certo, é só soltar o som.'], ['Foi um absurdo', 2, -3, 5, 'Precisam limpar a tela. Ou os óculos.', 'juiz']]],
  ['Você é a favor do vídeo no futebol?', [['A favor, com pressa', 0, 2, 1, 'Sou a favor. Só não precisa durar uma novela.'], ['Contra', 1, -1, 3, 'Gol tem que ser gritado na hora, não depois do intervalo comercial.'], ['Depende do dia', 2, 0, 2, 'Quando ajuda a gente, é moderno. Quando não, é um atraso.']]]];
P.desafeto = [['Você e o técnico do outro lado não se falam. Vai ter aperto de mão?', [['Claro que vai', 1, 3, -1, 'Aperto de mão é educação. O resto é futebol.', 'calma'], ['Só se ele estender primeiro', 2, 0, 3, 'A minha mão está aqui. A dele costuma estar no bolso.'], ['Vou estar olhando o placar', 4, -2, 5, 'Não vai dar tempo. Vou estar comemorando.', 'prov']]]];
P.decisao.push(['Já treinou pênaltis?', [['Treinamos todo dia', 3, 1, 1, 'Cada jogador bateu cinquenta pênaltis nesta semana.'], ['Pênalti é sorte', -2, -1, -1, 'Pênalti é loteria. Não adianta treinar.'], ['Vamos ganhar antes', 2, 0, 3, 'Não vai precisar. Resolvemos no tempo normal.']]]);
P.mercado.push(['Vai vender algum titular nesta janela?', [['Ninguém sai', 5, -2, 4, 'Os titulares ficam. Este grupo vai até o fim.'], ['Se a proposta for boa', -3, 4, -3, 'Futebol é negócio. Proposta boa a gente ouve.'], ['Quem quiser sair, sai', -5, 0, -1, 'Não seguro ninguém à força.']]]);
P.crise.push(['Os jogadores ainda escutam você?', [['O grupo está fechado comigo', 5, 0, 0, 'O vestiário está comigo. Isso eu garanto.'], ['Vou cobrar mais', -4, 2, 3, 'A partir de hoje a cobrança vai ser outra.'], ['Vou mudar o time', -2, 1, 4, 'Quem não estiver bem vai para o banco.']]]);
P.invicto.push(['Dá para ser campeão?', [['Pés no chão', 2, 2, 0, 'Falta muito. Um jogo de cada vez.'], ['Sim, somos favoritos', 3, 0, 6, 'Somos candidatos, sim. E não temos medo de dizer.'], ['Ainda falta reforço', -3, -2, 2, 'Com mais dois reforços, ninguém segura a gente.']]]);
Object.assign(K, {
  frase(C, tipo, id) { const n = M.hash(C.seed, id, C.data), velha = COMPRA[n % COMPRA.length]; return a => { const [j, b, t, v, p, i] = a; return !t && v ? velha(a) : BT.alt(t ? v ? 'compra.valor' : 'compra.clube' : 'compra.livre', velha(a), { j, b, t, v, p, i }, n % 9973); }; },
  // ---------- torcida ----------
  fe: h => h.torcida === undefined ? 60 : h.torcida,
  torcer(h, v) { h.torcida = M.clamp(Math.round((this.fe(h) + v) * 10) / 10, 0, 100); },
  animar(t, v) { t.jogadores.forEach(j => j.moral = M.clamp(Math.round(j.moral + v), 20, 100)); },
  limparVida(C) { C.punicoes = {}; C.boatos = []; C.humanos.forEach(h => { h.selecao = null; h.entrevista = h.suborno = h.vendido = null; h.torcida = M.clamp(this.fe(h), 35, 85); h.segredo = Math.max(0, (h.segredo || 0) - 1); h.olheiros = h.olheiros || []; h.relatorios = h.relatorios || []; }); },
  depoisDoJogo(C, h, jogo, L, s, ele) {
    const t = this.time(C, h.clube), r = jogo.res, dif = Math.abs(r.placar.CASA - r.placar.FORA), cl = this.ehClassico ? this.ehClassico(C, t, ele) : t.rival === ele.id, rng = this.rng(C, 'vida', h.nome, jogo.id);
    this.torcer(h, (s > 0 ? 2.2 : s === 0 ? (NV[ele.div] > NV[t.div] ? .5 : -.6) : -2.2) * (cl ? 2.2 : 1) + (dif >= 3 ? s * 1.5 : 0));
    if (h.vendido && h.vendido.jogo === jogo.id) return this.acertoDeContas(C, h, t, ele, s, rng);
    h.seq = s > 0 ? Math.max(1, (h.seq || 0) + 1) : s < 0 ? Math.min(-1, (h.seq || 0) - 1) : 0;
    if (rng.chance(cl || jogo.comp !== 'liga' ? .55 : .38)) this.chamarImprensa(C, h, h.seq <= -3 ? 'crise' : h.seq >= 4 ? 'invicto' : s > 0 ? 'vitoria' : s < 0 ? 'derrota' : 'empate', rng);
  },
  antesDoJogo(C) { // o que aparece para o técnico antes da próxima data
    if (C.data >= C.calendario.length) return; const js = this.jogosDaData(C);
    C.humanos.forEach(h => {
      if (!h.clube) return; const j = js.find(x => x.casa === h.clube || x.fora === h.clube), rng = this.rng(C, 'antes', h.nome, C.data); if (!j) { if (!h.entrevista && this.janela(C) && rng.chance(.12)) this.chamarImprensa(C, h, 'mercado', rng); return; } const t = this.time(C, h.clube), r = this.time(C, j.casa === t.id ? j.fora : j.casa);
      if (!h.entrevista) { if ((this.ehClassico ? this.ehClassico(C, t, r) : t.rival === r.id) && rng.chance(.8)) this.chamarImprensa(C, h, 'classico', rng); else if (h.pol && rng.chance(.5)) this.chamarImprensa(C, h, 'arbitragem', rng); else if (r.tec && h.tecRiv && (h.tecRiv[r.tec.n] || {}).n >= 35 && rng.chance(.7)) this.chamarImprensa(C, h, 'desafeto', rng); else if (j.comp !== 'liga' && !j.rodada && rng.chance(.4)) this.chamarImprensa(C, h, 'decisao', rng); else if (this.janela(C) && rng.chance(.1)) this.chamarImprensa(C, h, 'mercado', rng); }
      if (!h.suborno && !h.vendido && h.jogos >= 3 && rng.chance(.045)) this.proporVenda(C, h, rng);
    });
  },
  // ---------- entrevistas: a pessoa pode falar ou recusar ----------
  chamarImprensa(C, h, tema, rng) { const [p, r] = rng.item(P[tema]); h.entrevista = { tema, veiculo: rng.item(VEICULOS), p, r: r.map(x => x[0]), i: P[tema].findIndex(x => x[0] === p), vence: C.data + 2 }; h.entrevista.p = BT.um(C, `entrevista.tecnico.${tema}.${h.entrevista.i}`, p); }, // só a pergunta muda de palavras; as respostas e os efeitos são os mesmos
  responderImprensa(C, h, i) { // i = número da resposta, ou null para recusar
    const x = h.entrevista; if (!x || !P[x.tema] || !P[x.tema][x.i]) { h.entrevista = null; return null; } h.entrevista = null; const t = this.time(C, h.clube);
    if (i === null) { h.calado = (h.calado || 0) + 1; const pesa = h.calado >= 3; if (pesa) this.torcer(h, -2); this.noticia(C, '🎙️', BT.um(C, pesa ? 'jornal.caladoSempre' : 'jornal.calado', pesa ? `${h.nome} recusa mais uma entrevista e a torcida do ${t.nome} estranha o silêncio.` : `${h.nome}, do ${t.nome}, prefere não falar com a imprensa.`, { h: h.nome, t: t.nome }), 'entrevista'); return { moral: 0, conf: 0, torcida: pesa ? -2 : 0, frase: pesa ? 'A torcida estranhou o silêncio repetido.' : 'Sem problema: a imprensa entendeu.' }; }
    h.calado = 0; const [, moral, conf, torcida, frase, tom] = P[x.tema][x.i][1][i]; if (tom && this.provocouNaImprensa) this.provocouNaImprensa(C, h, tom); this.animar(t, moral); this.confianca(h, conf); this.torcer(h, torcida); this.noticia(C, '🎙️', `${h.nome} (${t.nome}) | ${x.veiculo}: “${frase}”`, 'entrevista'); return { moral, conf, torcida, frase };
  },
  // ---------- vender a partida ----------
  proximoJogo(C, h) { return this.jogosDaData(C).find(j => !j.res && (j.casa === h.clube || j.fora === h.clube)); },
  proporVenda(C, h, rng, procurou) {
    const j = this.proximoJogo(C, h); if (!j) return 'Você não tem jogo nesta data.'; if (KC[j.comp].amistoso) return 'Ninguém paga por um amistoso. Espere um jogo oficial.'; if (h.vendido) return 'Esta partida já está vendida.'; if (h.suborno) return 'Já existe uma proposta na mesa.'; if (C.emAndamento && C.emAndamento.jogo === j.id) return 'A partida já começou.';
    const t = this.time(C, h.clube), r = this.time(C, j.casa === t.id ? j.fora : j.casa), fav = M.clamp((this.nivel(t) - this.nivel(r)) / 10, -.4, .8), v = E.tv[t.div] * this.porte(t) * .055 * (1 + fav) * rng.entre(.8, 1.4) * (procurou ? .8 : 1);
    h.suborno = { jogo: j.id, adv: r.nome, valor: Math.max(20, Math.round(v / 10) * 10), vence: C.data, procurou: !!procurou }; return null;
  },
  procurarVenda(C, h) { return this.proporVenda(C, h, this.rng(C, 'procurar', h.nome, C.data), true); },
  risco: (h, extra) => M.clamp(.22 + .12 * (h.vendas || 0) + (extra || 0), .1, .85),
  responderVenda(C, h, acao) { // aceitar | recusar | denunciar
    const s = h.suborno; if (!s) return 'A proposta não vale mais.'; h.suborno = null; const t = this.time(C, h.clube);
    if (acao === 'recusar') return 'Você recusou. Ninguém ficou sabendo da conversa.';
    if (acao === 'denunciar') { if (s.procurou) return 'Você mesmo procurou o intermediário. Melhor só recusar.'; this.torcer(h, 8); this.confianca(h, 5); this.noticia(C, '⚖️', `${h.nome}, do ${t.nome}, denuncia uma tentativa de manipulação de resultado e é elogiado.`, 'clube'); return 'Denúncia feita. Torcida e diretoria gostaram da sua atitude.'; }
    h.vendido = { ...s, sinal: Math.round(s.valor * .3) }; this.lancar(t, 'Dinheiro sem origem', h.vendido.sinal); return `Combinado: o time precisa perder. ${this.dinheiro(h.vendido.sinal)} já entraram no caixa.`;
  },
  acertoDeContas(C, h, t, ele, s, rng) {
    const v = h.vendido, fav = this.nivel(t) - this.nivel(ele) > 3 ? .15 : 0; h.vendido = null; h.vendas = (h.vendas || 0) + 1; const risco = this.risco(h, fav + (v.procurou ? .08 : 0) + (s < 0 ? 0 : -.08) - .12);
    if (s < 0) { this.lancar(t, 'Dinheiro sem origem', v.valor - v.sinal); h.acerto = `O ${ele.nome} venceu como combinado. O resto do dinheiro (${this.dinheiro(v.valor - v.sinal)}) entrou no caixa.`; }
    else { this.lancar(t, 'Dinheiro sem origem', -v.sinal * 2); h.acerto = `O time não perdeu. O intermediário exigiu o sinal de volta em dobro (${this.dinheiro(v.sinal * 2)}).`; }
    if (rng.chance(risco)) this.escandalo(C, h, v.valor); else h.segredo = (h.segredo || 0) + 1;
  },
  escandalo(C, h, valor) { // a torcida descobriu
    const t = this.time(C, h.clube), multa = Math.round(valor * 2), reincide = (h.escandalos || 0) > 0; h.escandalos = (h.escandalos || 0) + 1; h.segredo = 0; h.suborno = null; this.torcer(h, -50); this.confianca(h, -35); this.animar(t, -18); this.lancar(t, 'Multa da justiça desportiva', -multa); C.punicoes = C.punicoes || {}; C.punicoes[t.id] = (C.punicoes[t.id] || 0) + 6;
    this.noticia(C, '🚨', `Escândalo no ${t.nome}: a torcida descobriu que ${h.nome} vendeu uma partida. Multa de ${this.dinheiro(multa)} e perda de 6 pontos na liga.`, 'clube'); h.acerto = `${h.acerto ? h.acerto + ' ' : ''}🚨 Descobriram tudo! Multa de ${this.dinheiro(multa)}, 6 pontos a menos na liga e protesto da torcida.`;
    if (reincide) this.demitir(C, h, 'Foi a segunda partida vendida que veio a público.');
  },
  // ---------- notícias e boatos ----------
  boatos(C, rng) {
    C.boatos = (C.boatos || []).filter(b => { if (b.quando > C.data) return true; const j = this.jogador(C, b.j), a = this.clubeDe(C, b.j), p = this.time(C, b.para); if (j && a && a.id === b.de && !this.humano(C, a.id) && !this.humano(C, p.id) && rng.chance(.5)) this.transferir(C, j.id, p.id, this.pedido(C, j, a)); else if (j && a && a.id === b.de && rng.chance(.4)) this.noticia(C, '🗞️', BT.um(C, 'jornal.fica', `${j.nome} fica: o ${a.nome} recusa a investida do ${p.nome}.`, { j: j.nome, t: a.nome, b: p.nome }), 'mercado'); return false; });
    const divs = [0, 0, 4, 5, 6, 7, 8, 11].filter(d => C.ligas[d]).concat(C.humanos.filter(h => h.clube).map(h => this.time(C, h.clube).div));
    for (let i = 0; i < 2; i++) { const dv = rng.item(divs), b = rng.item(C.times.filter(t => t.div === dv)), v = C.times.filter(t => t !== b && !this.semLiga(t) && !this.humano(C, t.id) && Math.abs(NV[t.div] - NV[b.div]) <= 7), a = v[rng.int(v.length)]; if (!a || this.humano(C, b.id)) continue; const q = a.jogadores.filter(j => Math.abs(M.geral(j) - this.nivel(b)) < 6).sort((x, y) => M.geral(y) - M.geral(x)).slice(0, 4), j = q[rng.int(Math.max(1, q.length))]; if (!j || C.boatos.some(x => x.j === j.id)) continue; C.boatos.push({ j: j.id, de: a.id, para: b.id, quando: C.data + 1 + rng.int(3) }); this.noticia(C, '👂', rng.item(BOATO)(j.nome, a.nome, b.nome), 'mercado'); }
  },
  vidaDaData(C, c) {
    const rng = this.rng(C, 'jornal', C.data); C.humanos.forEach(h => { if (h.clube && h.segredo && rng.chance(.012 * h.segredo)) this.escandalo(C, h, E.tv[this.time(C, h.clube).div] * .04); if (h.entrevista && h.entrevista.vence <= C.data) h.entrevista = null; if (h.suborno && h.suborno.vence <= C.data) h.suborno = null; this.andarOlheiros(C, h, rng); if (h.clube && this.fe(h) < 25) { this.confianca(h, -1); if (rng.chance(.25)) this.noticia(C, '📣', BT.um(C, 'jornal.protesto', `Torcida do ${this.time(C, h.clube).nome} protesta contra ${h.nome}.`, { t: this.time(C, h.clube).nome, h: h.nome }), 'clube'); } });
    if (c.comp !== 'liga') { this.partes(c).forEach(p => { const js = this.jogosDaParte(C, p); if (KC[p.comp].nacional || KC[p.comp].amistoso || !js.length) return; const z = js.filter(j => j.res && j.res.vencedor && this.nivel(this.time(C, j.res.vencedor === 'CASA' ? j.fora : j.casa)) - this.nivel(this.time(C, j.res.vencedor === 'CASA' ? j.casa : j.fora)) >= 5)[0]; if (z) { const g = this.time(C, z.res.vencedor === 'CASA' ? z.casa : z.fora), q = this.time(C, g.id === z.casa ? z.fora : z.casa); this.noticia(C, '😱', BT.um(C, 'jornal.zebra', `Zebra na ${this.curtoComp(p.comp)}: ${g.nome} derruba ${q.nome} (${z.res.placar.CASA} x ${z.res.placar.FORA}).`, { c: this.curtoComp(p.comp), g: g.nome, q: q.nome, x: z.res.placar.CASA, y: z.res.placar.FORA }), 'jogos', this.curtoComp(p.comp)); } }); return; }
    const meus = C.humanos.filter(h => h.clube).map(h => this.time(C, h.clube).div), outras = [4, 5, 6, 7, 8, 10].filter(d => C.ligas[d]), divs = [...new Set([0, ...meus, rng.item(outras.length ? outras : [0])])];
    C.lideres = C.lideres || {};
    for (const d of divs) {
      const js = (C.ligas[d][c.i] || []).filter(j => j.res && !this.humano(C, j.casa) && !this.humano(C, j.fora)), tab = this.tabela(C, d), n = id => this.time(C, id).nome, liga = this.nomeDiv(d);
      if (c.i >= 3 && tab[0].id !== C.lideres[d]) { C.lideres[d] = tab[0].id; this.noticia(C, '🔝', BT.um(C, 'jornal.ponta', `${tab[0].nome} assume a ponta: ${liga}, com ${tab[0].p} pontos.`, { t: tab[0].nome, l: liga, n: tab[0].p }, BT.dia(C) + d), 'jogos'); }
      const g = js.slice().sort((a, b) => Math.abs(b.res.placar.CASA - b.res.placar.FORA) - Math.abs(a.res.placar.CASA - a.res.placar.FORA))[0], cl = js.find(j => this.ehClassico ? this.ehClassico(C, this.time(C, j.casa), this.time(C, j.fora)) : this.time(C, j.casa).rival === j.fora), j = g && Math.abs(g.res.placar.CASA - g.res.placar.FORA) >= 4 ? g : cl || js[rng.int(Math.max(1, js.length))];
      if (j) { const { CASA: x, FORA: y } = j.res.placar; this.noticia(C, j === cl ? '⚔️' : '📰', `${liga}: ${n(j.casa)} ${x} x ${y} ${n(j.fora)}${Math.abs(x - y) >= 4 ? BT.um(C, 'jornal.goleada', ', goleada da rodada', null, BT.dia(C) + d) : j === cl ? BT.um(C, 'jornal.classico', ', no clássico da rodada', null, BT.dia(C) + d) : ''}.`, 'jogos'); }
      for (const l of tab) { const u = l.forma.slice(-5).join(''); if (c.i % 3 === 0 && !this.humano(C, l.id) && (u === 'DDDDD' || u === 'VVVVV') && l.forma[l.forma.length - 6] !== u[0]) { this.noticia(C, u[0] === 'V' ? '🔥' : '📉', BT.um(C, u[0] === 'V' ? 'jornal.embala' : 'jornal.crise', u[0] === 'V' ? `${l.nome} embala: cinco vitórias seguidas.` : `Crise no ${l.nome}: cinco derrotas seguidas e protesto no centro de treinamento.`, { t: l.nome }, BT.dia(C) + d), 'jogos'); break; } }
      if (c.i && c.i % 6 === 0) { const a = this.artilheiros(C, this.DIV[d])[0]; if (a && a.clube) this.noticia(C, '⚽', BT.um(C, 'jornal.artilheiro', `${a.nome} (${n(a.clube)}) lidera a artilharia com ${a.gols} gols: ${liga}.`, { j: a.nome, t: n(a.clube), g: a.gols, l: liga }, BT.dia(C) + d), 'jogos'); }
    }
  },
  // ---------- olheiros ----------
  LUGARES: C => [['livres', 'Jogadores sem clube'], ['joias', 'Garotos escondidos pelo mundo']].concat(K.comJogos(C).map(i => [String(i), K.nomeDiv(i)])),
  custoOlheiro: (t, nivel) => Math.max(8, Math.round(E.tv[t.div] * .0035 * Math.pow(nivel, 1.5) / 5) * 5),
  candidatosOlheiro(C, h) { const r = this.rng(C, 'olheiros', h.nome, h.trocaOlheiro || 0); return [1, 2, 3, 4].map(i => ({ nome: D.criarJogador('x', 'MEI', 50, 40, r, 'Brasil').nome, nivel: Math.min(5, i + r.int(2)) })); },
  contratarOlheiro(C, h, i) { const t = this.time(C, h.clube), x = this.candidatosOlheiro(C, h)[i], c = this.custoOlheiro(t, x.nivel); h.olheiros = h.olheiros || []; if (h.olheiros.length >= 3) return 'O limite é de 3 olheiros.'; if (t.caixa < c) return 'O caixa não cobre este contrato.'; this.lancar(t, 'Olheiros', -c); h.olheiros.push({ id: C.prox++, nome: x.nome, nivel: x.nivel, missao: null }); h.trocaOlheiro = (h.trocaOlheiro || 0) + 1; return null; },
  dispensarOlheiro(h, id) { h.olheiros = h.olheiros.filter(o => o.id !== id); },
  mandarOlheiro(C, h, id, lugar, pos, idade) { const t = this.time(C, h.clube), o = h.olheiros.find(x => x.id === id), c = Math.round(this.custoOlheiro(t, o.nivel) * .15); if (o.missao) return 'Este olheiro já está viajando.'; if (C.fim) return 'A temporada acabou. Espere a próxima.'; if (t.caixa < c) return 'O caixa não cobre a viagem.'; this.lancar(t, 'Olheiros', -c); o.missao = { lugar, pos: D.POS_NOME[pos] ? pos : '', idade: M.clamp(+idade || 40, 16, 40), falta: lugar === 'joias' ? 5 : 3 }; return null; },
  andarOlheiros(C, h, rng) { if (h.clube) (h.olheiros || []).forEach(o => { if (o.missao && --o.missao.falta <= 0) { this.relatorio(C, h, o, rng); o.missao = null; } }); },
  relatorio(C, h, o, rng) {
    const t = this.time(C, h.clube), m = o.missao, erro = 5 - o.nivel, nv = this.nivel(t), itens = [], lugar = (this.LUGARES(C).find(l => l[0] === m.lugar) || ['', ''])[1];
    if (m.lugar === 'joias') { const n = rng.chance(.35 + o.nivel * .12) ? (o.nivel >= 4 && rng.chance(.4) ? 2 : 1) : 0; for (let i = 0; i < n; i++) { const j = D.criarJogador(this.novoId(C), m.pos || rng.item(['ZAG', 'LAT', 'MEI', 'MEI', 'ATA', 'ATA', 'GOL']), Math.round(Math.min(nv - 6, 45 + nv * .2)), 16 + rng.int(3), rng, rng.item(['Brasil', 'Brasil', 'Argentina', 'Colômbia', 'Senegal', 'França', 'Portugal'])); j.pot = Math.round(M.clamp(nv - 1 + o.nivel * 1.2 + rng.int(8), 64, 92)); j.joia = true; C.livres.push(j); itens.push(j); } this.mudou(C); }
    else { let v = m.lugar === 'livres' ? C.livres.map(j => ({ j, c: null })) : C.times.filter(c => c.div === +m.lugar && c !== t).flatMap(c => c.jogadores.map(j => ({ j, c }))); v = v.filter(({ j, c }) => (!m.pos || j.pos === m.pos) && j.idade <= m.idade && this.querVir(C, j, c, t) && this.valor(j) <= Math.max(t.caixa, E.tv[t.div] * .1) * 1.2 && !(c && this.humano(C, c.id))); itens.push(...v.map(({ j }) => ({ j, n: M.geral(j) + Math.max(0, j.pot - M.geral(j)) * .7 - Math.max(0, j.idade - 28) * .8 + rng.entre(-1, 1) * (2 + erro * 2) })).sort((a, b) => b.n - a.n).slice(0, 2 + Math.ceil(o.nivel / 2)).map(x => x.j)); }
    h.relatorios = h.relatorios || []; h.relatorios.unshift({ quando: C.temporada + '.' + (C.data + 1), nome: o.nome, lugar, itens: itens.map(j => { const p = M.clamp(Math.round(j.pot + rng.entre(-erro, erro)), M.geral(j), 96); return { id: j.id, a: Math.max(M.geral(j), p - erro - 1), b: Math.min(97, p + erro + 1) }; }) }); h.relatorios.length = Math.min(8, h.relatorios.length);
    this.noticia(C, '🔭', itens.length ? `O olheiro ${o.nome} voltou com ${itens.length} ${itens.length > 1 ? 'nomes' : 'nome'} para o ${t.nome} (${lugar}).` : `O olheiro ${o.nome} voltou sem novidades (${lugar}).`, 'clube');
  }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
