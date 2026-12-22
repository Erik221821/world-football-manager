/* GESTÃO: moral do técnico, clima, patrocínios, jornal da cidade, greve da torcida e aposentadorias.
   Completa a Carreira; sem tela. Marcas e jornais são inventados. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA, KC = raiz.WFM.COMPETICOES, NV = D.NIVEL_DIV;
const antes = {}; for (const k of ['avaliarJogo', 'campeao', 'encerrar', 'demitir', 'assumir', 'assumirSelecao', 'querVir', 'oferecer', 'financas', 'antesDoJogo', 'vidaDaData', 'publico', 'limparVida', 'escandalo', 'config', 'transferir', 'novaTemporada']) antes[k] = K[k];
const embaralhar = (v, rng) => { v = v.slice(); for (let i = v.length - 1; i > 0; i--) { const k = rng.int(i + 1); [v[i], v[k]] = [v[k], v[i]]; } return v; };
const ar = n => Math.round(n * 10) / 10;
const MARCAS = { camisa: ['Banco Pitanga', 'Seguros Muralha', 'Café da Várzea', 'Guaraná do Craque', 'Mercado Boa Praça', 'Tintas Cor da Vila', 'Rede Vaga-lume', 'Móveis Jatobá', 'Viação Estrela do Vale', 'Biscoitos Dona Zefa'], estadio: ['Construtora Arco Forte', 'Cimento Rochedo', 'Energia Girassol', 'Banco Pitanga', 'Rede Vaga-lume', 'Chuteiras Raio', 'Seguros Muralha', 'Água Serra Clara'] };
const JORNAIS = ['Gazeta da Praça', 'Folha do Bairro', 'Tribuna do Torcedor', 'Correio da Arquibancada', 'Jornal da Esquina', 'Diário do Gramado'];
// país: [temperatura média, variação entre verão e inverno, 1 = hemisfério sul]
const CLIMA = { Brasil: [24, 4, 1], Argentina: [18, 7, 1], Uruguai: [17, 6, 1], Paraguai: [23, 6, 1], Chile: [15, 6, 1], Peru: [19, 4, 1], Bolívia: [13, 4, 1], Equador: [17, 2, 1], Colômbia: [19, 2, 0], Venezuela: [26, 2, 0], Inglaterra: [11, 8, 0], Espanha: [16, 9, 0], Itália: [15, 9, 0], Alemanha: [9, 10, 0], França: [12, 8, 0], Portugal: [16, 7, 0], 'Arábia Saudita': [27, 9, 0], 'Estados Unidos': [15, 11, 0], EUA: [15, 11, 0], Holanda: [10, 8, 0], Turquia: [15, 10, 0], México: [20, 4, 0] };
const PESO_TITULO = { cm: 18, mdc: 15, lib: 13, ucl: 14, sula: 9, uel: 9, inter: 9, copa: 9, conc: 8, afc: 8, mundial: 12 };
/* Jornal: o que o jogador diz. ef = [elenco, diretoria, torcida, moral do técnico] */
const TEMAS = {
  elogio: { bom: 1, peso: (C, h, t, j) => j.moral >= 76 && j.semJogar !== 1 ? 2 : 0, tit: (h) => `${h.nome} mudou o nosso time`, txt: 'Ele explica o jogo com calma e todo mundo corre pelo outro. O grupo está fechado.', ef: [3, 2, 3, 1.2] },
  defesa: { bom: 1, peso: (C, h, t, j) => h.conf < 48 && j.moral >= 62 ? 4 : 0, tit: () => 'Estamos fechados com o técnico', txt: 'Quem entra em campo somos nós. A culpa não é só dele, e vamos responder jogando.', ef: [3, 5, 3, 1] },
  promessa: { bom: 1, peso: (C, h, t, j) => j.moral >= 66 ? 1 : 0, tit: () => 'Podem cobrar: vamos brigar em cima', txt: 'Este elenco tem qualidade para terminar o ano sorrindo. A torcida pode acreditar.', ef: [3, 0, 5, 0] },
  torcida: { bom: 1, peso: () => .8, tit: () => 'Esta torcida joga com a gente', txt: 'Quando a arquibancada canta, a perna não pesa. Quero ver o estádio cheio no próximo jogo.', ef: [1, 0, 5, 0] },
  rival: { bom: 1, peso: (C, h, t) => t.rival && K.time(C, t.rival) ? .8 : 0, tit: (h, t, C) => `Contra o ${K.time(C, t.rival).nome} é outro campeonato`, txt: 'Todo mundo aqui sabe o que esse jogo vale. Ninguém vai tirar o pé.', ef: [2, -1, 5, 0] },
  critica: { peso: (C, h, t, j) => j.moral < 55 || j.semJogar >= 4 ? 4 : 0, tit: () => 'Não entendo as escolhas do técnico', txt: 'Trabalho todo dia e não recebo explicação. Alguém precisa conversar com o grupo.', ef: [-4, -3, -3, -1.6] },
  reforco: { peso: (C, h) => h.conf < 70 ? 1 : .3, tit: () => 'Precisamos de reforços', txt: 'O elenco é curto para tantos jogos. Se a diretoria quer brigar, tem de investir.', ef: [-1, -3, 2, 0] },
  estrutura: { peso: (C, h, t) => t.infra.ct <= 2 ? 1 : 0, tit: () => 'Falta estrutura para treinar melhor', txt: 'O campo de treino atrapalha e a recuperação é lenta. Merecemos condições melhores.', ef: [1, -4, 0, 0] },
  saida: { peso: (C, h, t, j) => M.geral(j) >= K.nivel(t) + 4 ? 1.2 : 0, tit: () => 'Sonho em jogar em um clube maior', txt: 'Sou feliz aqui, mas todo jogador tem um sonho. Se chegar uma proposta, vou ouvir.', ef: [-2, -1, -5, 0] }
};
Object.assign(D.CLIMAS, { vento: '💨 Vento forte', neve: '❄️ Neve' });
Object.assign(K, {
  // ---------- moral do técnico: abre portas em clubes, seleções e com os craques ----------
  MORAL_INICIAL: 15,
  NIVEIS_MORAL: [[0, 'Desconhecido'], [20, 'Promessa'], [38, 'Respeitado'], [56, 'Renomado'], [74, 'Estrela'], [90, 'Lenda']],
  tituloMoral(v) { return this.NIVEIS_MORAL.filter(x => v >= x[0]).pop()[1]; },
  exige(t) { const n = this.nivel(t); return M.clamp(Math.round(t.selecao ? (n - 67) * 4.2 : (n - 60) * 3.3), 0, 95); },
  exigeJ(j) { const g = M.geral(j); return g < 78 ? 0 : M.clamp(Math.round((g - 68) * 3.6), 0, 92); },
  moral(C, h) { if (h.rep === undefined) h.rep = h.clube ? Math.max(this.MORAL_INICIAL, this.exige(this.time(C, h.clube))) : this.MORAL_INICIAL; return h.rep; }, // carreiras antigas começam com a moral do clube em que estão
  moralizar(C, h, v) { // ganhar sempre no mesmo lugar ensina cada vez menos: para subir, é preciso desafio maior
    const r = this.moral(C, h), t = h.clube && this.time(C, h.clube); if (v < 0) v *= M.clamp(r / 22, .2, 1); if (v > 0 && t) v *= M.clamp(1 - (r - this.exige(t) - 18) / 30, .15, 1); h.rep = M.clamp(ar(r + v), 0, 100);
  },
  aceita(C, h, id) { return this.exige(this.time(C, id)) <= this.moral(C, h); },
  pedirEmprego(C, h, id) {
    const t = this.time(C, id); if (!C.fim) return 'Os clubes trocam de técnico no fim da temporada.'; if (!t || t.selecao || this.semLiga(t) || this.humano(C, id)) return 'Este clube não está disponível.';
    if (!this.aceita(C, h, id)) return `O ${t.nome} quer um técnico com moral ${this.exige(t)}. A sua é ${Math.round(this.moral(C, h))}.`; this.assumir(C, h, id); return null;
  },
  avaliarJogo(C, h, jogo, L) {
    const eu = this.time(C, jogo[L.toLowerCase()]), ele = this.time(C, jogo[L === 'CASA' ? 'fora' : 'casa']), r = jogo.res, s = r.vencedor ? (r.vencedor === L ? 1 : -1) : 0, d = M.clamp(this.nivel(eu) - this.nivel(ele) + (L === 'CASA' ? 1.5 : -1.5), -8, 8); if (!C.soCopa) this.moral(C, h);
    antes.avaliarJogo.call(this, C, h, jogo, L); if (C.soCopa || KC[jogo.comp].amistoso || !h.clube) return;
    this.moralizar(C, h, (s > 0 ? .42 + Math.max(0, -d) * .09 : s === 0 ? -d * .03 : -.3 - Math.max(0, d) * .05) * (eu.selecao ? 2 : 1));
    if (s > 0 && !eu.selecao) for (const k of ['camisa', 'estadio']) { const p = this.contrato(C, eu, k); if (p && p.vitoria) this.lancar(eu, k === 'camisa' ? 'Patrocínio da camisa' : 'Nome do estádio', p.vitoria); }
  },
  campeao(C, comp, id) {
    antes.campeao.call(this, C, comp, id); const h = this.humano(C, id); if (!h) return; const d = this.DIV.indexOf(comp);
    (h.festas = h.festas || []).push({ comp, id, ano: this.ano(C) }); if (!C.soCopa) this.moralizar(C, h, d >= 0 ? 4 + Math.max(0, NV[d] - 56) * .3 : PESO_TITULO[comp] || 6);
  },
  escandalo(C, h, v) { this.moralizar(C, h, -14); return antes.escandalo.call(this, C, h, v); },
  demitir(C, h, motivo) {
    this.moralizar(C, h, -7); const sai = h.clube; antes.demitir.call(this, C, h, motivo); h.greve = h.jornal = null; h.festas = h.festas || [];
    const r = this.rng(C, 'empregos', h.nome, C.data), limite = h.rep + 5, serve = t => !this.semLiga(t) && !this.humano(C, t.id) && t.id !== sai && this.exige(t) <= limite, of = h.ofertas.filter(id => serve(this.time(C, id)));
    const v = C.times.filter(t => serve(t) && !of.includes(t.id)).sort((a, b) => this.nivel(b) - this.nivel(a)); h.ofertas = of.concat(embaralhar(v.slice(0, 14), r).map(t => t.id)).slice(0, 3);
    if (h.ofertas.length < 3) h.ofertas = h.ofertas.concat(C.times.filter(t => !this.semLiga(t) && !this.humano(C, t.id) && t.id !== sai && !h.ofertas.includes(t.id)).sort((a, b) => this.nivel(a) - this.nivel(b)).slice(0, 3).map(t => t.id)).slice(0, 3);
  },
  assumir(C, h, id) { this.moral(C, h); const ok = antes.assumir.call(this, C, h, id); if (ok) { h.greve = h.jornal = h.promessaRef = null; h.posse = id; } return ok; },
  assumirSelecao(C, h, id) { const t = this.time(C, id); if (!t || !t.selecao || this.exige(t) > this.moral(C, h)) return false; const ok = antes.assumirSelecao.call(this, C, h, id); if (ok) h.posse = id; return ok; },
  selecoesAbertas(C, h) { return this.podeEscolherSelecao(C, h) ? C.selecoes.filter(t => !this.humano(C, t.id) && this.aceita(C, h, t.id)) : []; },
  querVir(C, j, de, para) { const h = this.humano(C, para.id); return (!h || this.exigeJ(j) <= this.moral(C, h)) && antes.querVir.call(this, C, j, de, para); },
  oferecer(C, h, id, valor) {
    const x = this.indice(C).get(id), t = this.time(C, h.clube); if (x && !x.base && x.t !== t && this.exigeJ(x.j) > this.moral(C, h)) return { ok: false, msg: `${x.j.nome} quer trabalhar com um técnico de mais nome: pede moral ${this.exigeJ(x.j)} e a sua é ${Math.round(this.moral(C, h))}.` };
    return antes.oferecer.call(this, C, h, id, valor);
  },
  // ---------- clima ----------
  clima(C, jogo) {
    const t = this.time(C, jogo.casa), rng = M.criarRng(M.hash(C.seed, jogo.id, 'tempo')), copa = t.selecao || KC[jogo.comp] && KC[jogo.comp].neutro, [m, v, sul] = copa ? [25, 2, 1] : CLIMA[t.pais || (D.LIGAS[t.div] || {}).pais] || [17, 7, 0];
    const mes = M.clamp(C.data / Math.max(1, (C.calendario || []).length), 0, 1) * 11 + .5; let temp = m + Math.cos(mes / 12 * Math.PI * 2) * v * (sul ? 1 : -1) + rng.entre(-4.5, 4.5), c = rng.peso(['sol', 'nublado', 'chuva', 'noite', 'vento'], k => ({ sol: 3, nublado: 2.3, chuva: 1.6, noite: 3, vento: .8 })[k]);
    if (c === 'noite') temp -= 3; if (c === 'chuva') temp -= 2; temp = Math.round(temp); if (temp <= 2 && (c === 'chuva' || c === 'nublado')) c = 'neve'; if (temp >= 31 && c !== 'chuva' && c !== 'noite') c = 'calor'; return { clima: c, temp };
  },
  efeitoClima: (c, temp) => ({ chuva: 'Bola rápida: mais erros de passe.', neve: 'Campo pesado: mais erros e mais cansaço.', calor: 'O time cansa mais cedo. Guarde trocas para o fim.', vento: 'Passes e lançamentos saem menos precisos.' })[c] || (temp <= 6 ? 'Frio, mas sem atrapalhar o jogo.' : 'Boas condições para jogar.'),
  config(C, jogo, op) {
    const c = antes.config.call(this, C, jogo, op); Object.assign(c, this.clima(C, jogo));
    for (const l of ['casa', 'fora']) { const t = this.time(C, jogo[l]); if (!t.selecao) c[l].time.patro = this.patrosDe(C, t); } return c;
  },
  // ---------- patrocínios ----------
  contrato: (C, t, k) => t.patro && t.patro[k] && t.patro[k].ano === C.temporada ? t.patro[k] : null,
  patrosDe(C, t) { const r = {}; for (const k of ['camisa', 'estadio']) { const p = this.contrato(C, t, k); r[k] = p ? p.marca : this.humano(C, t.id) ? null : MARCAS[k][M.hash(t.id, k) % MARCAS[k].length]; } return r; },
  ofertasPatro(C, h, k) { // três contratos por temporada: fixo, por vitória ou pela meta
    const t = this.time(C, h.clube), rng = this.rng(C, 'patro', k, t.id), base = E.patrocinio[t.div] * this.porte(t) * (k === 'camisa' ? .46 : .22) * (.75 + this.fe(h) / 300 + this.moral(C, h) / 400), v = embaralhar(MARCAS[k], rng), jogos = (C.ligas[t.div] || []).length || 38, f = x => Math.max(1, Math.round(x));
    return [{ tipo: 'fixo', marca: v[0], fixo: f(base), vitoria: 0, meta: 0, txt: 'Valor garantido, sem depender de resultado.' }, { tipo: 'vitoria', marca: v[1], fixo: f(base * .5), vitoria: f(base * .78 / (jogos * .45)), meta: 0, txt: 'Garante menos, mas paga por cada vitória.' }, { tipo: 'meta', marca: v[2], fixo: f(base * .45), vitoria: 0, meta: f(base * 1), txt: 'Garante menos, mas paga bem se a meta for cumprida.' }];
  },
  assinarPatro(C, h, k, i) { const t = this.time(C, h.clube), o = this.ofertasPatro(C, h, k)[i]; if (!o || this.contrato(C, t, k)) return null; t.patro = t.patro || {}; t.patro[k] = { marca: o.marca, fixo: o.fixo, vitoria: o.vitoria, meta: o.meta, ano: C.temporada }; this.noticia(C, '🤝', k === 'camisa' ? `${o.marca} é a nova marca na camisa do ${t.nome}.` : `${o.marca} dá nome ao estádio do ${t.nome} nesta temporada.`, 'clube'); return o; },
  nomeEstadio(C, t) { const p = this.contrato(C, t, 'estadio'); return t.estadio + (p ? ` (${p.marca})` : ''); },
  financas(C) { antes.financas.call(this, C); const n = C.calendario.length; C.humanos.forEach(h => { if (!h.clube) return; const t = this.time(C, h.clube); for (const k of ['camisa', 'estadio']) { const p = this.contrato(C, t, k); if (p) this.lancar(t, k === 'camisa' ? 'Patrocínio da camisa' : 'Nome do estádio', p.fixo / n); } }); },
  // ---------- jornal da cidade: entrevistas dos jogadores ----------
  jornalDe: t => JORNAIS[M.hash(t.id, 'jornal') % JORNAIS.length],
  publicarJornal(C, h, rng) {
    const t = this.time(C, h.clube), op = []; t.jogadores.forEach(j => { if (!j.lesao) for (const k in TEMAS) { const p = TEMAS[k].peso(C, h, t, j); if (p > 0) op.push({ k, j, p: p * (1 + Math.max(0, M.geral(j) - this.nivel(t) + 4) * .12) }); } }); if (!op.length) return;
    const x = rng.peso(op, o => o.p), T = TEMAS[x.k], [m, c, f, r] = T.ef; this.animar(t, m); this.confianca(h, c); this.torcer(h, f); this.moralizar(C, h, r);
    h.jornal = { k: x.k, j: x.j.id, nome: x.j.nome, veiculo: this.jornalDe(t), tit: T.tit(h, t, C), txt: T.txt, ef: T.ef, bom: !!T.bom, vence: C.data + 3 }; this.noticia(C, '🗞️', `${x.j.nome}, do ${t.nome}: “${h.jornal.tit}”. Entrevista publicada no ${h.jornal.veiculo}.`, 'entrevista');
  },
  reacoesJornal: j => j.bom ? ['Agradecer em público', 'Pedir foco no campo'] : ['Conversar em particular', 'Multar o jogador', 'Deixar para lá'],
  responderJornal(C, h, i) {
    const x = h.jornal; h.jornal = null; if (!x || !h.clube) return ''; const t = this.time(C, h.clube), j = t.jogadores.find(p => p.id === x.j), rng = this.rng(C, 'reacao', x.j, C.data), mex = v => { if (j) j.moral = M.clamp(j.moral + v, 20, 100); };
    if (x.bom) { if (i === 0) { mex(6); this.animar(t, 1); this.torcer(h, 1); return `${x.nome} e o elenco gostaram do gesto.`; } mex(-2); this.confianca(h, 2); return 'A diretoria aprovou a postura séria.'; }
    if (i === 0) { if (rng.chance(.68)) { mex(14); this.animar(t, 2); return `${x.nome} pediu desculpas e o clima melhorou.`; } mex(-3); return `A conversa não resolveu. ${x.nome} continua incomodado.`; }
    if (i === 1) { mex(-16); this.animar(t, -2); this.confianca(h, 4); this.lancar(t, 'Multas do elenco', Math.max(1, this.salario(j || t.jogadores[0]) * .02)); return `${x.nome} foi multado. A diretoria apoiou, o vestiário nem tanto.`; }
    return 'O assunto morreu sozinho.';
  },
  // ---------- greve da torcida ----------
  comecarGreve(C, h, motivo) { const t = this.time(C, h.clube); h.greve = { motivo, ate: C.data + 6, falou: false }; this.noticia(C, '🚫', `A torcida do ${t.nome} entra em greve ${motivo === 'ingresso' ? 'contra o preço do ingresso' : 'por causa dos resultados'} e promete deixar o estádio vazio.`, 'clube'); },
  fimGreve(C, h, v, txt) { h.greve = null; h.greveEm = C.temporada * 1000 + C.data; this.torcer(h, v); this.noticia(C, '🎉', `Acabou a greve: a torcida do ${this.time(C, h.clube).nome} volta ao estádio.`, 'clube'); return txt; },
  opcoesGreve(C, h) { const t = this.time(C, h.clube), v = []; if (!h.greve.falou) v.push(['falar', 'Reunir os líderes da torcida']); v.push(t.ingresso > -1 ? ['ingresso', 'Baixar o ingresso para popular'] : ['treino', 'Abrir o treino para a torcida']); if (this.janela(C) && !h.promessaRef) v.push(['reforco', 'Prometer um reforço']); v.push(['nada', 'Ignorar']); return v; },
  responderGreve(C, h, k) {
    if (!h.greve || !h.clube) return ''; const t = this.time(C, h.clube), rng = this.rng(C, 'greve', C.data, k);
    if (k === 'falar') { h.greve.falou = true; if (rng.chance(.3 + this.fe(h) / 160 + this.moral(C, h) / 260)) return this.fimGreve(C, h, 10, 'A conversa foi boa: a greve acabou.'); this.torcer(h, 2); return 'Eles ouviram, mas a greve continua.'; }
    if (k === 'ingresso') { t.ingresso = -1; return this.fimGreve(C, h, 13, 'Ingresso popular: a torcida volta ao estádio.'); }
    if (k === 'treino') { h.greve.ate = Math.min(h.greve.ate, C.data + 1); this.torcer(h, 6); return 'O treino aberto acalmou os ânimos. A greve está perto do fim.'; }
    if (k === 'reforco') { h.promessaRef = C.data + 7; return this.fimGreve(C, h, 8, 'Promessa feita: contrate alguém nas próximas 7 datas.'); }
    this.torcer(h, -4); h.greve.visto = C.data; return 'A torcida se sentiu ignorada.';
  },
  publico(C, jogo) { const r = antes.publico.call(this, C, jogo), h = this.humano(C, jogo.casa); if (!h || !h.greve || jogo.casa !== h.clube) return r; return { pessoas: Math.round(r.pessoas * .22), taxa: r.taxa * .22, renda: Math.round(r.renda * .22) }; },
  transferir(C, id, para, valor) { const r = antes.transferir.call(this, C, id, para, valor), h = para && this.humano(C, para); if (h && h.promessaRef) { h.promessaRef = null; this.torcer(h, 5); this.noticia(C, '🎉', `Promessa cumprida: a torcida do ${this.time(C, para).nome} ganhou o reforço que pediu.`, 'clube'); } return r; },
  // ---------- a cada data ----------
  antesDoJogo(C) {
    antes.antesDoJogo.call(this, C); if (C.data >= C.calendario.length) return;
    C.humanos.forEach(h => { if (!h.clube) return; const rng = this.rng(C, 'jornaleiro', h.nome, C.data); if (!h.jornal && C.data > (C.nPre || 0) && rng.chance(.2)) this.publicarJornal(C, h, rng); if (C.data >= (C.nPre || 0) + 2) for (const k of ['camisa', 'estadio']) if (!this.contrato(C, this.time(C, h.clube), k)) this.assinarPatro(C, h, k, 0); }); // sem escolha, a diretoria fecha o contrato fixo
  },
  vidaDaData(C, c) {
    antes.vidaDaData.call(this, C, c); const rng = this.rng(C, 'arquibancada', C.data);
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube), fe = this.fe(h); if (h.jornal && h.jornal.vence <= C.data) h.jornal = null;
      if (h.promessaRef && h.promessaRef <= C.data) { h.promessaRef = null; this.torcer(h, -14); this.noticia(C, '😡', `A torcida do ${t.nome} cobra: o reforço prometido não chegou.`, 'clube'); }
      if (h.greve) { this.confianca(h, -.7); if (h.greve.ate <= C.data || fe >= 50) this.fimGreve(C, h, 6, ''); }
      else if (h.jogos >= 4 && C.temporada * 1000 + C.data - (h.greveEm || -99) > 9) { if (t.ingresso === 1 && fe < 48 && rng.chance(.16)) this.comecarGreve(C, h, 'ingresso'); else if (fe < 32 && rng.chance(.3) || h.seq <= -5 && fe < 50 && rng.chance(.3)) this.comecarGreve(C, h, 'resultados'); }
    });
    if (rng.chance(.35)) { const v = C.times.filter(t => (t.div === 0 || NV[t.div] >= 76) && !this.semLiga(t) && !this.humano(C, t.id)), t = rng.item(v.length ? v : C.times), j = t.jogadores.slice().sort((a, b) => M.geral(b) - M.geral(a))[rng.int(6)], k = rng.item(['promessa', 'torcida', 'reforco', 'saida']); if (j && !this.humano(C, t.id)) this.noticia(C, '🗞️', `${j.nome}, do ${t.nome}: “${TEMAS[k].tit()}”.`, 'entrevista'); }
  },
  limparVida(C) { antes.limparVida.call(this, C); C.humanos.forEach(h => { h.greve = h.jornal = h.promessaRef = null; }); },
  // ---------- fim da temporada: moral, convites e aposentadorias ----------
  encerrar(C) {
    const eram = C.humanos.map(h => h.clube); antes.encerrar.call(this, C); this.aposentar(C);
    C.humanos.forEach((h, i) => {
      if (!h.clube || h.clube !== eram[i]) return; const t = this.time(C, h.clube), pos = C.ordem[t.div].indexOf(t.id) + 1, m = C.mov.find(x => x.id === t.id), ok = pos <= h.meta.pos;
      for (const k of ['camisa', 'estadio']) { const p = this.contrato(C, t, k); if (p && p.meta && ok) this.lancar(t, k === 'camisa' ? 'Patrocínio da camisa' : 'Nome do estádio', p.meta); }
      if (h.jogos >= 10) this.moralizar(C, h, (ok ? 5 : -Math.min(8, (pos - h.meta.pos) * .9)) + (m ? (m.para < m.de ? 9 : -8) : 0));
      h.convites = []; if (h.conf >= 58) { const nv = this.nivel(t), v = C.times.filter(x => !this.semLiga(x) && !this.humano(C, x.id) && x.id !== t.id && this.nivel(x) > nv + .5 && this.aceita(C, h, x.id)).sort((a, b) => this.nivel(b) - this.nivel(a)).slice(0, 12); h.convites = embaralhar(v, this.rng(C, 'convites', h.nome)).slice(0, 3).map(x => x.id); }
    });
  },
  aposentar(C) { // decide quem para; os clubes só trocam os elencos na virada
    const rng = this.rng(C, 'aposentadoria'), v = []; C.times.forEach(t => t.jogadores.forEach(j => { const i = j.idade + 1; if (i >= 39 || i >= 35 && rng.chance(Math.max(.05, .35 + (i - 35) * .04 - Math.max(0, M.geral(j) - 72) * .018))) v.push({ j, t, meu: !!this.humano(C, t.id) }); }));
    C.aposentam = v.map(x => x.j.id); v.sort((a, b) => b.meu - a.meu || M.geral(b.j) - M.geral(a.j)); const meus = v.filter(x => x.meu).length;
    C.despedidas = v.slice(0, Math.max(12, meus + 8)).map(({ j, t, meu }) => ({ nome: j.nome, idade: j.idade, pos: j.pos, g: M.geral(j), clube: t.nome, id: t.id, pele: j.pele || 0, cabelo: j.cabelo || 0, meu })); C.totalDespedidas = v.length;
    const astro = C.despedidas.filter(x => !x.meu)[0]; if (astro) this.noticia(C, '👋', `${astro.nome}, do ${astro.clube}, anuncia a aposentadoria aos ${astro.idade} anos.`, 'geral');
  },
  novaTemporada(C) { const r = antes.novaTemporada.call(this, C); C.aposentam = null; C.despedidas = []; return r; }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
