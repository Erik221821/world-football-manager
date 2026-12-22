/* VIDA DO ELENCO: evolução a cada jogo, opiniões dos jogadores, pedidos da torcida, pré-temporada, mais opções do auxiliar e sala de troféus.
   Completa a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA, KC = raiz.WFM.COMPETICOES, NV = D.NIVEL_DIV;
const antes = { registrar: K.registrar, antesDoJogo: K.antesDoJogo, vidaDaData: K.vidaDaData, transferir: K.transferir, promover: K.promover, campeao: K.campeao };
const LADOS = { GOL: { centro: 'no gol' }, ZAG: { esq: 'zagueiro pela esquerda', dir: 'zagueiro pela direita' }, LAT: { esq: 'lateral esquerdo', dir: 'lateral direito' }, MEI: { centro: 'meia por dentro', esq: 'meia pela esquerda', dir: 'meia pela direita' }, ATA: { centro: 'centroavante', esq: 'ponta esquerda', dir: 'ponta direita' } };
const CONHECIDOS = { esq: ['Vinícius Júnior', 'Vini Jr.', 'Rafael Leão', 'Raphinha', 'Kvaratskhelia', 'Khvicha Kvaratskhelia', 'Luis Díaz', 'Cody Gakpo', 'Neymar', 'Everton Cebolinha', 'Samuel Lino', 'Nico Williams', 'Gabriel Martinelli', 'Son Heung-min', 'Alphonso Davies', 'Nuno Mendes', 'Theo Hernández', 'Alejandro Balde', 'Alex Sandro', 'Guilherme Arana', 'Joaquín Piquerez', 'Douglas Santos'], dir: ['Lamine Yamal', 'Mohamed Salah', 'Bukayo Saka', 'Michael Olise', 'Rodrygo', 'Estêvão', 'Lionel Messi', 'Ángel Di María', 'Luiz Henrique', 'Achraf Hakimi', 'Trent Alexander-Arnold', 'Reece James', 'Danilo', 'Varela', 'Giay'], centro: ['Erling Haaland', 'Kylian Mbappé', 'Harry Kane', 'Robert Lewandowski', 'Pedro', 'Endrick', 'Vitor Roque', 'Cristiano Ronaldo', 'Hulk', 'Lautaro Martínez', 'Julián Álvarez', 'Viktor Gyökeres', 'Yuri Alberto', 'Germán Cano', 'Alexander Isak', 'Arrascaeta', 'Jude Bellingham'] };
const FAMA = {}; for (const l in CONHECIDOS) CONHECIDOS[l].forEach(n => FAMA[n] = l);
const ESTILOS = [['velocidade', 'vel'], ['toque de bola', 'pas'], ['drible e ousadia', 'dri'], ['força física', 'for'], ['raça e marcação', 'des'], ['fôlego para pressionar', 'res']];
const nota = (j, p) => M.geral({ pos: p, attr: j.attr }), lista = v => v.length > 1 ? v.slice(0, -1).join(', ') + ' e ' + v[v.length - 1] : v[0] || '';
const ORDEM = ['cm', 'eur', 'cam', 'can', 'asi', 'ouro', 'nlu', 'nlc', 'mdc', 'inter', 'lib', 'ucl', 'A', 'ING', 'ESP', 'ITA', 'ALE', 'FRA', 'POR', 'ARG', 'HOL', 'TUR', 'MEX', 'EUA', 'SAU', 'copa', 'sula', 'uel', 'conc', 'afc', 'cwc', 'rec', 'sup', 'fac', 'rey', 'cit', 'dfb', 'cfr', 'tpt', 'car', 'knv', 'tkp', 'uso', 'ksc', 'efl', 'B', 'C', 'D', 'ne', 'est'];
const NOMES = { inter: 'Mundial Interclubes / Intercontinental', cwc: 'Recopa Europeia', rec: 'Recopa Sul-Americana', sup: 'Supercopa da UEFA', efl: 'Copa da Liga Inglesa', ne: 'Copa do Nordeste', est: 'Campeonato Estadual', EUA: 'MLS Cup' };
/* Conversas: [resposta curta, o que acontece] */
const FALAS = {
  sair: { ico: '🧳', ops: ['Pôr você à venda', 'Convencer a ficar', 'Dizer que não sai'], cria: (C, t, j) => j.semJogar >= 5 ? 'Professor, quase não entro em campo. Quero ser colocado na lista de transferência.' : j.moral < 46 ? 'Não estou feliz aqui. Prefiro procurar outro clube.' : 'Tive um ótimo momento aqui, mas sonho com uma liga maior. Me coloca na lista de transferência?',
    faz: [(C, h, t, j) => { j.venda = Math.max(1, Math.round(K.valor(j) * 1.1)); moral(j, 10); return `${j.nome} agradeceu. Ele está à venda por ${K.dinheiro(j.venda)}.`; }, (C, h, t, j, rng) => { if (rng.chance(.35 + j.moral / 220)) { moral(j, 14); return `${j.nome} se convenceu e vai ficar.`; } moral(j, -8); return `${j.nome} não se convenceu, mas vai cumprir o contrato.`; }, (C, h, t, j) => { moral(j, -16); return `${j.nome} saiu irritado da conversa.`; }] },
  posicao: { ico: '🔁', ops: ['Treinar na nova posição', 'Preciso de você onde está'], cria: (C, t, j, x) => `Acho que rendo mais como ${D.POS_NOME[x].toLowerCase()}. Posso mudar de posição?`,
    faz: [(C, h, t, j, rng, x) => { K.iniciarTreino(j, x); moral(j, 8); return `${j.nome} começou a treinar como ${D.POS_NOME[x].toLowerCase()}. Leva ${j.treino.falta} datas.`; }, (C, h, t, j) => { moral(j, -4); return `${j.nome} entendeu, mas queria tentar.`; }] },
  jogar: { ico: '⏱️', ops: ['Prometer uma chance', 'Pedir mais empenho no treino', 'Pôr você à venda'], cria: () => 'Treino bem todo dia e não jogo. Quero mais minutos em campo.',
    faz: [(C, h, t, j) => { j.promessa = C.data + 5; moral(j, 9); return `Promessa feita: ${j.nome} espera jogar nas próximas 5 datas.`; }, (C, h, t, j, rng) => { if (rng.chance(.5)) { j.xp = (j.xp || 0) + 30; return `${j.nome} aceitou o desafio e está treinando mais forte.`; } moral(j, -5); return `${j.nome} não gostou da resposta.`; }, (C, h, t, j) => { j.venda = Math.max(1, Math.round(K.valor(j) * 1.05)); return `${j.nome} está à venda por ${K.dinheiro(j.venda)}.`; }] },
  lado: { ico: '🙋', ops: ['Vou te colocar lá', 'O time precisa de você aí'], cria: (C, t, j) => `Prefiro jogar de ${LADOS[j.pos][K.prefere(j)]}. É onde eu rendo mais.`,
    faz: [(C, h, t, j) => { const ok = K.porNoLado(C, t, j); moral(j, ok ? 8 : 3); return ok ? `Pronto: ${j.nome} foi para o lado que prefere.` : `Esta formação não tem esse lugar. Troque a formação para atender ${j.nome}.`; }, (C, h, t, j) => { moral(j, -3); return `${j.nome} aceitou jogar pelo time.`; }] }
};
const moral = (j, v) => { j.moral = M.clamp(Math.round(j.moral + v), 20, 100); };
Object.assign(K, {
  LADOS, FALAS,
  // ---------- onde cada um prefere jogar ----------
  prefere(j) { const op = Object.keys(LADOS[j.pos]), f = FAMA[j.nome]; return f && op.includes(f) ? f : op[M.hash(j.id, 'lado') % op.length]; },
  ladoDoLugar: s => s[0] === 'GOL' ? 'centro' : s[0] === 'LAT' || s[0] === 'ZAG' ? (s[2] === 34 ? null : s[2] < 34 ? 'esq' : 'dir') : s[2] < 24 ? 'esq' : s[2] > 44 ? 'dir' : 'centro',
  gosta(j, s) { if (s[0] !== j.pos) return false; const l = this.ladoDoLugar(s); return l === null || l === this.prefere(j); },
  titularesDe(C, t) { const c = C.taticas[t.id], ok = c.titulares && c.titulares.every(id => { const j = t.jogadores.find(x => x.id === id); return j && M.disponivel(j); }); return ok ? c.titulares : M.escalar(t, c.formacao); },
  porNoLado(C, t, j) { const c = C.taticas[t.id], S = M.FORMACOES[c.formacao], v = this.titularesDe(C, t).slice(), a = v.indexOf(j.id), b = S.findIndex(s => this.gosta(j, s)); if (b < 0) return false; if (a >= 0) v[a] = v[b]; v[b] = j.id; c.titulares = v; return true; },
  // ---------- evolução jogando ----------
  registrar(C, jogo, partida, disputa) {
    const novo = !jogo.res, r = antes.registrar.call(this, C, jogo, partida, disputa); if (!novo) return r;
    for (const L of ['CASA', 'FORA']) {
      const id = jogo[L.toLowerCase()], h = this.humano(C, id), t = this.time(C, id); if (!h || t.selecao) continue;
      const R = M.resumo(partida).jogadores, q = partida.quadros && partida.quadros[0] && partida.quadros[0][L]; if (q) q.forEach(p => { const j = t.jogadores.find(x => x.id === p.id); if (j && p.slot) moral(j, this.gosta(j, p.slot) ? 1 : p.slot[0] !== j.pos ? -2 : 0); });
      for (const j of t.jogadores) { if (!partida.estado[j.id]) { if (!j.lesao && !j.suspenso) j.semJogar = (j.semJogar || 0) + 1; continue; } j.semJogar = 0; if (j.promessa) { delete j.promessa; moral(j, 5); } this.ganharXp(C, h, j, R[j.id] ? R[j.id].nota : 6.3, t); }
      if (jogo.comp === 'pre') this.lancar(t, 'Amistosos', E.tv[t.div] * this.porte(t) * ({ gigante: .012, parelho: .006, leve: .003 })[h.estiloPre || 'parelho']);
    } return r;
  },
  xpDoJogo(C, j, nt, t) { // quanto mais novo e melhor a atuação, mais ele aprende
    const g = M.geral(j), f = M.clamp(50 / Math.max(1, C.calendario.length), .7, 1.9), i = j.idade, ct = .9 + t.infra.ct * .06;
    if (g < j.pot && i <= 29) return Math.max(1, (i <= 19 ? 9 : i <= 21 ? 8 : i <= 23 ? 6.5 : i <= 25 ? 5 : 2.5) * (1 + (nt - 6.4) * .45) * ct * f);
    return nt >= 7.3 && i <= 31 && (j.extra || 0) < 2 ? 4 * f : 0; // fase iluminada: passa do potencial
  },
  ganharXp(C, h, j, nt, t) { j.xp = Math.round(((j.xp || 0) + this.xpDoJogo(C, j, nt, t)) * 10) / 10; while (j.xp >= 100) { j.xp = Math.round((j.xp - 100) * 10) / 10; this.subirNivel(C, h, j); } },
  subirNivel(C, h, j) {
    const g = M.geral(j); if (g >= j.pot) { if ((j.extra || 0) >= 2 || j.pot >= 95) return; j.extra = (j.extra || 0) + 1; j.pot++; }
    for (const a of D.PRINCIPAIS[j.pos]) j.attr[a] = Math.min(95, j.attr[a] + 1); const n = M.geral(j); if (n <= g) return;
    h.evol = [{ j: j.id, nome: j.nome, de: g, para: n }].concat(h.evol || []).slice(0, 12); if (j.idade <= 20 || n % 5 === 0) this.noticia(C, '📈', `${j.nome}, ${j.idade} anos, evoluiu: agora tem geral ${n}.`, 'clube');
  },
  // ---------- mudança de posição ----------
  iniciarTreino(j, p) { j.treino = { p, falta: j.idade <= 23 ? 4 : 6 }; },
  pedirTreino(C, t, j, p) { // o técnico pede, o jogador responde
    if (j.pos === 'GOL' || p === 'GOL' || p === j.pos) return { ok: false, msg: `${j.nome}: “Não me vejo nessa posição.”` }; if (j.treino) return { ok: false, msg: `${j.nome} já está treinando outra posição.` };
    const dif = nota(j, p) - M.geral(j); if (dif < -9 || dif < -5 && j.moral < 65) { moral(j, -2); return { ok: false, msg: `${j.nome}: “Professor, eu não ia render ali. Prefiro ficar onde estou.”` }; }
    this.iniciarTreino(j, p); return { ok: true, msg: `${j.nome}: “${dif >= -2 ? 'Boa ideia, gosto de jogar ali!' : 'Nunca joguei ali, mas topo tentar.'}” Leva ${j.treino.falta} datas.` };
  },
  fimDoTreino(C, t, j) { const g = M.geral(j), p = j.treino.p, de = j.pos; delete j.treino; j.pos = p; for (let i = 0; i < 12 && M.geral(j) < g - 2; i++) for (const a of D.PRINCIPAIS[p]) j.attr[a] = Math.min(95, j.attr[a] + 1); j.pot = Math.max(j.pot, M.geral(j)); moral(j, 4); this.noticia(C, '🔁', `${j.nome} (${t.nome}) deixa de ser ${D.POS_NOME[de].toLowerCase()} e agora joga como ${D.POS_NOME[p].toLowerCase()}. Geral: ${M.geral(j)}.`, 'clube'); },
  // ---------- opiniões dos jogadores ----------
  conversaDe(C, h) { const c = h.conversa; if (!c || !h.clube) return null; const j = this.time(C, h.clube).jogadores.find(x => x.id === c.j); if (!j || !FALAS[c.tipo]) { h.conversa = null; return null; } return { ...c, jogador: j, ...FALAS[c.tipo] }; },
  puxarConversa(C, h, rng) {
    const t = this.time(C, h.clube), nv = this.nivel(t), op = [], agora = C.temporada * 1000 + C.data, livre = j => !j.lesao && agora - (j.falou || -99) > 14, tit = this.titularesDe(C, t), S = M.FORMACOES[C.taticas[t.id].formacao], add = (tipo, j, peso, x) => op.push({ tipo, j, peso, x });
    for (const j of t.jogadores) {
      if (!livre(j)) continue; const g = M.geral(j);
      if (!j.venda && this.podeSair(t, j) && (j.semJogar >= 5 && g >= nv - 4 && j.idade > 23 || j.moral < 46)) add('sair', j, 3); else if (!j.venda && g >= nv + 6 && NV[t.div] < 80) add('sair', j, .5);
      if (j.semJogar >= 4 && j.idade <= 23 && g >= nv - 9) add('jogar', j, 3);
      if (j.pos !== 'GOL' && !j.treino) for (const p of ['ZAG', 'LAT', 'MEI', 'ATA']) if (p !== j.pos && nota(j, p) >= g - 1) add('posicao', j, .6, p);
      const k = tit.indexOf(j.id); if (k >= 0 && S[k] && S[k][0] === j.pos && !this.gosta(j, S[k]) && S.some(s => this.gosta(j, s))) add('lado', j, .7);
    }
    if (!op.length) return; const c = rng.peso(op, x => x.peso), j = c.j; j.falou = agora; h.conversa = { tipo: c.tipo, j: j.id, x: c.x || null, txt: FALAS[c.tipo].cria(C, t, j, c.x), vence: C.data + 3 };
  },
  responderConversa(C, h, i) { const c = this.conversaDe(C, h); h.conversa = null; if (!c || !c.faz[i]) return null; return c.faz[i](C, h, this.time(C, h.clube), c.jogador, this.rng(C, 'conversa', c.j, C.data), c.x); },
  // ---------- pedidos da torcida ----------
  pedirReforco(C, h, rng) {
    const t = this.time(C, h.clube), nv = this.nivel(t), b = t.base.filter(j => j.idade >= 20 && M.geral(j) >= nv - 14 && this.autoriza(C, t, j).ok).sort((a, b) => b.pot - a.pot)[0];
    if (b && rng.chance(this.janela(C) ? .25 : .7)) { h.pedido = { tipo: 'subir', j: b.id, nome: b.nome, vence: C.data + 6 }; this.noticia(C, '📣', `A torcida do ${t.nome} pede uma chance para ${b.nome}, de ${b.idade} anos, da base.`, 'clube'); return; }
    if (!this.janela(C) || t.jogadores.length >= E.elencoMax) return; const pais = t.pais || D.LIGAS[t.div].pais, v = [];
    for (const c of C.times) if (c !== t && !this.humano(C, c.id)) for (const j of c.jogadores) { const g = M.geral(j); if (g < nv + 1 || j.idade > 34 || !this.querVir(C, j, c, t)) continue; const p = this.pedido(C, j, c); if (p <= t.caixa * 1.05) v.push({ j, c, n: g + ((c.pais || D.LIGAS[c.div].pais) === pais ? 2 : 0) + (j.idade >= 30 ? 1 : 0) }); }
    if (!v.length) return; const topo = v.sort((a, b) => b.n - a.n).slice(0, 30), x = rng.item(topo.slice(0, 8)), usadas = new Set([x.j.pos]), outros = []; for (const y of topo) if (outros.length < 2 && !usadas.has(y.j.pos)) { usadas.add(y.j.pos); outros.push(y); } const lista = [x, ...outros].map(y => ({ id: y.j.id, nome: y.j.nome, clube: y.c.nome })); // até três sugestões, cada uma de uma posição
    h.pedido = { tipo: 'contratar', j: x.j.id, nome: x.j.nome, clube: x.c.nome, lista, vence: C.data + 6 }; this.noticia(C, '📣', `A torcida do ${t.nome} faz campanha nas redes: quer ${x.j.nome}, do ${x.c.nome}.`, 'clube');
  },
  conferirPedido(C, h) { const p = h.pedido; if (!p || !h.clube) return; const t = this.time(C, h.clube); const veio = t.jogadores.find(j => j.id === p.j || (p.lista || []).some(x => x.id === j.id)); if (veio) { h.pedido = null; p.nome = veio.nome; this.torcer(h, p.tipo === 'contratar' ? 11 : 6); this.noticia(C, '🎉', p.tipo === 'contratar' ? `Pedido atendido! A torcida do ${t.nome} comemora a chegada de ${p.nome}.` : `A torcida comemora: ${p.nome} agora é do time principal do ${t.nome}.`, 'clube'); } else if (!this.jogador(C, p.j)) h.pedido = null; },
  negarPedido(C, h) { const p = h.pedido; h.pedido = null; if (p) this.torcer(h, -2); return p ? 'A torcida ficou um pouco decepcionada.' : ''; },
  transferir(C, id, para, valor) { const x = this.indice(C).get(id), j = x && x.j, r = antes.transferir.call(this, C, id, para, valor); if (j) { delete j.treino; delete j.promessa; delete j.semJogar; const h = para && this.humano(C, para); if (h) { j.xp = j.xp || 0; j.g0 = M.geral(j); } } C.humanos.forEach(h => this.conferirPedido(C, h)); return r; },
  promover(C, t, j) { const e = antes.promover.call(this, C, t, j); if (!e) { j.g0 = M.geral(j); C.humanos.forEach(h => this.conferirPedido(C, h)); } return e; },
  // ---------- o que muda a cada data ----------
  vidaDaData(C, c) {
    antes.vidaDaData.call(this, C, c);
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube); if (h.conversa && h.conversa.vence <= C.data) { const c2 = this.conversaDe(C, h); if (c2) moral(c2.jogador, -5); h.conversa = null; }
      if (h.pedido && h.pedido.vence <= C.data) { this.torcer(h, -2); h.pedido = null; }
      t.jogadores.forEach(j => { if (j.treino && --j.treino.falta <= 0) this.fimDoTreino(C, t, j); if (j.promessa && j.promessa <= C.data) { delete j.promessa; moral(j, -18); this.noticia(C, '😠', `${j.nome} reclama: o técnico prometeu uma chance e não cumpriu.`, 'clube'); } });
    });
  },
  antesDoJogo(C) {
    if (C.pre && C.data === C.nPre && !C.preFim) this.fimDaPre(C); antes.antesDoJogo.call(this, C); if (C.data >= C.calendario.length) return;
    C.humanos.forEach(h => { if (!h.clube) return; const rng = this.rng(C, 'opiniao', h.nome, C.data); if (!this.conversaDe(C, h) && rng.chance(.3)) this.puxarConversa(C, h, rng); if (!h.pedido && rng.chance(this.janela(C) ? .3 : .04)) this.pedirReforco(C, h, rng); if (h.auto) this.auxiliarEscala(C, h); });
  },
  // ---------- pré-temporada ----------
  FOCOS: { fisico: ['Físico', 'Mais fôlego para o ano todo'], ataque: ['Ataque', 'Meias e atacantes evoluem'], defesa: ['Defesa', 'Goleiros, zagueiros e laterais evoluem'], jovens: ['Jovens', 'Quem tem até 21 anos evolui mais'], grupo: ['União', 'O elenco começa com a moral alta'] },
  GIROS: { leve: ['Jogos leves', 'Adversários mais fracos. Bom para dar ritmo'], parelho: ['Do mesmo nível', 'Testes de verdade'], gigante: ['Contra gigantes', 'Times mais fortes e cachê maior'] },
  montarPre(C) {
    C.pre = null; C.nPre = 0; C.preFim = false; const hs = C.humanos.filter(h => h.clube); C.humanos.forEach(h => { h.conversa = h.pedido = null; h.evol = []; h.preOk = false; h.foco = null; h.estiloPre = 'parelho'; if (h.clube) this.time(C, h.clube).jogadores.forEach(j => { j.g0 = M.geral(j); delete j.semJogar; delete j.extra; delete j.promessa; }); }); if (!hs.length) return;
    C.nPre = C.curta ? 2 : 3; C.artilharia.pre = {}; C.pre = [{ nome: 'Amistosos', grupos: [{ nome: 'Amistosos', ids: [] }], rodadas: Array.from({ length: C.nPre }, () => []) }];
    C.calendario = Array.from({ length: C.nPre }, (_, r) => ({ comp: 'meio', partes: [{ comp: 'pre', i: 0, rodada: r }] })).concat(C.calendario); hs.forEach(h => this.sortearAmistosos(C, h, 'parelho'));
  },
  sortearAmistosos(C, h, estilo) {
    const t = this.time(C, h.clube), nv = this.nivel(t), rng = this.rng(C, 'amistosos', h.nome, estilo), k = C.humanos.indexOf(h), [a, b] = { leve: [-13, -4], parelho: [-3, 3], gigante: [4, 16] }[estilo], usados = new Set(); h.estiloPre = estilo;
    C.pre[0].rodadas.forEach((r, i) => { const x = r.findIndex(j => j.dono === k); if (x >= 0) { if (r[x].res) return; r.splice(x, 1); } const ocup = new Set(r.flatMap(j => [j.casa, j.fora])), v = C.times.filter(c => !this.humano(C, c.id) && !ocup.has(c.id) && !usados.has(c.id)), d = c => { const q = this.nivel(c) - nv; return q < a ? a - q : q > b ? q - b : 0; }, m = v.map(c => ({ c, d: d(c) })).sort((p, q) => p.d - q.d), n = m.filter(p => p.d <= Math.max(.5, m[0].d + 1)), adv = rng.item(n).c, casa = i % 2 === 0; usados.add(adv.id); r.push({ id: `T${C.temporada}P${i + 1}-${k + 1}`, comp: 'pre', fase: 0, grupo: 0, rodada: i + 1, dono: k, casa: casa ? t.id : adv.id, fora: casa ? adv.id : t.id, res: null }); });
  },
  escolherPre(C, h, foco, giro) { if (!this.FOCOS[foco] || !this.GIROS[giro] || !C.pre) return false; h.foco = foco; h.preOk = true; if (giro !== h.estiloPre) this.sortearAmistosos(C, h, giro); return true; },
  fimDaPre(C) {
    C.preFim = true; C.humanos.forEach(h => { if (!h.clube) return; const t = this.time(C, h.clube), f = h.foco || 'fisico', quem = { ataque: j => j.pos === 'ATA' || j.pos === 'MEI', defesa: j => j.pos !== 'ATA' && j.pos !== 'MEI', jovens: j => j.idade <= 21 }[f];
      t.jogadores.forEach(j => { j.suspenso = 0; j.amarelos = 0; j.cond = 100; if (f === 'fisico') j.attr.res = Math.min(90, j.attr.res + (j.attr.res < 80 ? 2 : 1)); else if (f === 'grupo') moral(j, 12); else if (quem(j) && M.geral(j) < j.pot) { j.xp = (j.xp || 0) + (f === 'jovens' ? 55 : 35); while (j.xp >= 100) { j.xp -= 100; this.subirNivel(C, h, j); } } });
      this.noticia(C, '🏋️', `Fim da pré-temporada do ${t.nome}. Foco do trabalho: ${this.FOCOS[f][0].toLowerCase()}. Agora começa para valer.`, 'clube'); });
  },
  // ---------- auxiliar ----------
  rende(t, f) { const x = M.forcaTime(t, f), n = k => M.FORMACOES[f].filter(s => k.includes(s[0])).length; return (x.ataque * (1 + .035 * (n(['ATA']) - 2)) + x.meio * (1 + .035 * (n(['MEI']) - 4)) + x.defesa * (1 + .04 * (n(['ZAG', 'LAT']) - 4)) + x.goleiro * .5) / 3.5; },
  estilo: t => ESTILOS[M.hash(t.id, 'estilo') % ESTILOS.length],
  TIPOS_AUX: { agora: ['Para jogar já', 'Melhoram o time titular hoje'], jovens: ['Jovens', 'Até 21 anos e com muito para crescer'], cara: ['A cara do time', 'Combinam com o estilo e o nível do clube'], barato: ['Bons e baratos', 'Custam pouco ou estão sem clube'], torcida: ['Pedidos da torcida', 'Nomes que a arquibancada quer ver no clube'] },
  opcoesAux(C, h, tipo, pag, pos) { // até 6 nomes por vez; pag mostra os seguintes
    const t = this.time(C, h.clube), nv = this.nivel(t), aberta = this.janela(C), cheio = t.jogadores.length >= E.elencoMax, pais = t.pais || D.LIGAS[t.div].pais, [est, at] = this.estilo(t), teto = (E.tv[t.div] + E.patrocinio[t.div]) * .14, v = [];
    const usa = { GOL: 1, ZAG: 2, LAT: 2, MEI: 3, ATA: 2 }, pior = {}, falta = {}; for (const p in usa) { const g = t.jogadores.filter(j => j.pos === p).map(M.geral).sort((a, b) => b - a); pior[p] = g[usa[p] - 1] || 30; falta[p] = nv - pior[p]; }
    const ver = (j, c) => {
      if (pos && j.pos !== pos) return; const g = M.geral(j), i = j.idade; let n, por = [];
      if (tipo === 'agora') { if (g < pior[j.pos] + 1 || i > 33) return; n = g * 2 - i * .25 + falta[j.pos]; por.push(`Tem ${g}. O titular mais fraco da posição tem ${pior[j.pos]}.`); }
      else if (tipo === 'jovens') { if (i > 21 || j.pot < nv + 1 || j.pot - g < 3) return; n = j.pot * 1.5 + g * .7 - i; por.push(`${i} anos, hoje tem ${g} e pode chegar perto de ${j.pot >= 88 ? 'virar craque' : j.pot}.`); if (g >= pior[j.pos]) por.push('Já dá para ser titular.'); }
      else if (tipo === 'cara') { if (Math.abs(g - nv) > 5 || i > 31) return; const r = []; n = 8 - Math.abs(g - nv - 1); if (j.pos !== 'GOL' && j.attr[at] >= g + 3) { n += 5 + (j.attr[at] - g) * .2; r.push(`tem ${est}, que é o estilo do clube`); } if (c && (c.pais || D.LIGAS[c.div].pais) === pais) { n += 3; r.push('já conhece o futebol daqui'); } if (falta[j.pos] > 1) { n += 2; r.push('joga em uma posição que precisa de gente'); } if (i <= 25) { n += 2; r.push(`é novo, ${i} anos`); } if (r.length < 2) return; const s = lista(r.slice(0, 3)); por.push(s[0].toUpperCase() + s.slice(1) + '.'); }
      else if (tipo === 'torcida') { if (g < nv + 1 || i > 35 || !c) return; const casa = (c.pais || D.LIGAS[c.div].pais) === pais, canta = M.hash(C.seed, C.temporada, j.id, t.id, 'canto') % 10; n = g * 1.3 + canta * 1.1 + (casa ? 4 : 0) + (j.pos === 'ATA' ? 3 : 0); por.push(canta >= 7 ? 'A arquibancada já canta o nome dele.' : casa ? 'A torcida conhece bem e aprova.' : 'Virou assunto nas redes da torcida.', `Tem ${g}.`); }
      else { if (g < nv - 4 || i > 34) return; n = g * 1.2 - i * .3; por.push(c ? `Tem ${g} e custa pouco.` : `Tem ${g} e está sem clube: pode vir a qualquer hora.`); }
      if (c && this.humano(C, c.id) || !this.querVir(C, j, c, t)) return; const preco = c ? this.pedido(C, j, c) : this.pedido(C, j, null); if (preco > t.caixa || this.salario(j) > teto) return; if (tipo === 'barato') { if (preco > Math.max(60, t.caixa * .12)) return; n -= preco / Math.max(1, t.caixa) * 20; } else n -= preco / Math.max(1, t.caixa) * 5; v.push({ id: j.id, preco, txt: por.join(' '), n });
    };
    if (!cheio) { C.livres.forEach(j => ver(j, null)); if (aberta) C.times.forEach(c => { if (c !== t) c.jogadores.forEach(j => ver(j, c)); }); }
    v.sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1)); const ini = (pag || 0) * 6; return { itens: v.slice(ini, ini + 6), total: v.length, mais: v.length > ini + 6, aberta, cheio, estilo: est };
  },
  cansados(C, t) { return this.titularesDe(C, t).map(id => t.jogadores.find(j => j.id === id)).filter(j => j && j.pos !== 'GOL' && j.cond < 74); },
  poupar(C, t) { // tira os cansados e põe o melhor reserva descansado da posição
    const c = C.taticas[t.id], v = this.titularesDe(C, t).slice(), fora = this.cansados(C, t), S = M.FORMACOES[c.formacao]; let n = 0;
    fora.forEach(j => { const i = v.indexOf(j.id), r = t.jogadores.filter(x => !v.includes(x.id) && M.disponivel(x) && x.cond >= 80 && M.compat(x, S[i][0]) >= .9).sort((a, b) => M.geral(b) * M.compat(b, S[i][0]) - M.geral(a) * M.compat(a, S[i][0]))[0]; if (r) { v[i] = r.id; n++; } }); if (n) c.titulares = v; return n;
  },
  auxiliarEscala(C, h) { const j = this.proximoJogo(C, h), t = this.time(C, h.clube); if (!j) return; const A = this.auxiliar(C, h, this.time(C, j.casa === t.id ? j.fora : j.casa)), c = C.taticas[t.id]; c.formacao = A.formacao; c.titulares = null; Object.assign(c.tatica, A.tatica); this.poupar(C, t); },
  // ---------- sala de troféus ----------
  campeao(C, comp, id) { this.tacas(C); antes.campeao.call(this, C, comp, id); const x = C.tacas[id] = C.tacas[id] || {}; (x[comp] = x[comp] || []).push(this.ano(C)); },
  tacas(C) { if (!C.tacas) { C.tacas = {}; C.campeoes.forEach(c => { const x = C.tacas[c.id] = C.tacas[c.id] || {}; (x[c.comp] = x[c.comp] || []).push(raiz.WFM.ANOS.primeiro + c.temporada - 1); }); } return C.tacas; },
  trofeus(C, t) { // história real do clube + o que foi ganho nesta carreira
    const real = t.criado || !D.TITULOS ? {} : D.TITULOS[t.id] || {}, novo = this.tacas(C)[t.id] || {};
    return [...new Set(Object.keys(real).concat(Object.keys(novo)))].map(k => { const a = typeof real[k] === 'string' ? real[k].split(' ').map(Number) : [], n = (typeof real[k] === 'number' ? real[k] : a.length); return { comp: k, nome: NOMES[k] || this.nomeComp(k), anos: a, novos: (novo[k] || []).slice().sort(), total: n + (novo[k] || []).length }; }).filter(x => x.total).sort((a, b) => (ORDEM.indexOf(a.comp) + 99) % 99 - (ORDEM.indexOf(b.comp) + 99) % 99);
  }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
