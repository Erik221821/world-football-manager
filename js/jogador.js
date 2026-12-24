/* CARREIRA DE JOGADOR: você é um atleta. Confiança do técnico, treino, evolução, propostas, seleção, dinheiro, patrocínio, vida fora de campo e aposentadoria.
   Usa o mesmo mundo da carreira de técnico, só que sem nenhum técnico humano: C.eu guarda a sua vida. Sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA, KC = raiz.WFM.COMPETICOES, NV = D.NIVEL_DIV, EU = 'eu_1';
const antes = {}; for (const k of ['config', 'registrar', 'simularJogo', 'avancar', 'antesDoJogo', 'transferir', 'aposentar', 'novaTemporada', 'encerrar', 'evoluir', 'validar', 'expandir']) antes[k] = K[k];
/* Com amigos, C.eus guarda um atleta por pessoa e C.eu aponta para o deste aparelho (C.qual). Sozinho, só existe C.eu. */
const ID = C => C.eu.id || EU, euDe = (C, id) => (C.eus || (C.eu ? [C.eu] : [])).find(e => (e.id || EU) === id), ex = C => C.eu.id && C.eu.id !== EU ? [C.eu.id] : [];
function comEu(C, i, f) { if (!C.eus) return f(C.eu, 0); const q = C.qual; C.qual = i; try { return f(C.eu, i); } finally { C.qual = q; } }
function cada(C, f) { if (!C.eus) { if (C.eu) f(C.eu, 0); } else for (let i = 0; i < C.eus.length; i++) comEu(C, i, f); }
const lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10, vg = v => String(v).replace('.', ',');
/* estilo: o que começa melhor e o que começa pior */
const ESTILOS = {
  driblador: { nome: 'Driblador', ico: '🪄', txt: 'Parte para cima e quebra a marcação.', mais: { dri: 9, vel: 5 }, menos: { for: 6, des: 4 }, fs: 4, pos: ['ATA', 'MEI', 'LAT'] },
  matador: { nome: 'Matador', ico: '🎯', txt: 'Vive de gol e não perdoa na área.', mais: { fin: 8, fri: 7, cab: 4 }, menos: { pas: 6, des: 5 }, fs: 2, pos: ['ATA'] },
  velocista: { nome: 'Velocista', ico: '⚡', txt: 'Ganha de todos na corrida.', mais: { vel: 11, res: 4 }, menos: { for: 5, vis: 5 }, fs: 3, pos: ['ATA', 'LAT', 'MEI'] },
  maestro: { nome: 'Maestro', ico: '🎼', txt: 'Enxerga o passe antes de todo mundo.', mais: { pas: 7, vis: 8 }, menos: { vel: 5, cab: 5 }, fs: 3, pos: ['MEI', 'ZAG', 'ATA'] },
  motor: { nome: 'Motorzinho', ico: '🫁', txt: 'Marca, corre e aparece no ataque.', mais: { res: 10, des: 5 }, menos: { fin: 5, dri: 3 }, fs: 2, pos: ['MEI', 'LAT'] },
  xerife: { nome: 'Xerife', ico: '🛡️', txt: 'Forte no desarme e dono da área.', mais: { des: 6, for: 7, cab: 5 }, menos: { dri: 6, vel: 4 }, fs: 1, pos: ['ZAG', 'LAT', 'MEI'] }
};
/* treinos: até um por data; cada um melhora um grupo de qualidades */
const TREINOS = {
  finalizacao: { nome: 'Finalização', ico: '🎯', a: ['fin', 'fri', 'cab'], cansa: 5 }, drible: { nome: 'Drible', ico: '🪄', a: ['dri', 'vel'], cansa: 5 }, passe: { nome: 'Passe', ico: '📐', a: ['pas', 'vis', 'cru'], cansa: 3 },
  fisico: { nome: 'Físico', ico: '🏋️', a: ['vel', 'for', 'res'], cansa: 8 }, defesa: { nome: 'Marcação', ico: '🛡️', a: ['des', 'pos', 'cab'], cansa: 5 }, descanso: { nome: 'Descansar', ico: '😴', a: [], cansa: -14 }
};
const COMPRAS = {
  personal: { nome: 'Personal trainer', ico: '🏋️', k: .5, txt: 'O treino rende mais.' }, nutri: { nome: 'Nutricionista', ico: '🥗', k: .7, txt: 'Você se recupera mais rápido.' }, psico: { nome: 'Psicólogo esportivo', ico: '🧠', k: .9, txt: 'A forma não cai tanto depois de um jogo ruim.' },
  imagem: { nome: 'Assessoria de imagem', ico: '📸', k: 1.8, txt: 'A fama cresce mais rápido.' }, carro: { nome: 'Carro dos sonhos', ico: '🚗', k: 2.6, txt: 'Todo mundo comenta. Um pouco de fama.', fama: 4 },
  casa: { nome: 'Casa para a família', ico: '🏡', k: 4, txt: 'Moral sempre alta.' }, instituto: { nome: 'Projeto social no bairro', ico: '❤️', k: 6, txt: 'A torcida passa a ter orgulho de você.', fama: 10, torcida: 15 }
};
const MARCAS = ['Raio Sports', 'Veloz', 'Titã', 'Onça Preta', 'Norte Sul', 'Pulso'];
/* vida fora de campo: [botão, resultado, efeitos]. Com chance, o segundo resultado pode acontecer */
const EVENTOS = {
  festa: { ico: '🎉', txt: 'Um amigo faz aniversário na véspera do treino e chama você para a festa.', ops: [['Ir e curtir', 'A noite foi ótima, mas você chegou cansado.', { moral: 8, cond: -14, conf: -2 }], ['Passar rápido e voltar cedo', 'Todo mundo ficou feliz.', { moral: 4, cond: -3 }], ['Ficar em casa', 'O técnico soube e gostou.', { conf: 3 }]] },
  criancas: { ico: '🧒', txt: 'Uma escola do bairro pede uma visita sua.', ops: [['Visitar a escola', 'As fotos correram a cidade.', { torcida: 6, fama: 2, cond: -3 }], ['Mandar camisas autografadas', 'A escola agradeceu.', { torcida: 2 }]] },
  critica: { ico: '🎙️', txt: 'Um comentarista disse que você não tem nível para o time.', ops: [['Responder nas redes', 'Virou briga na internet.', { fama: 4, conf: -4, torcida: 2 }], ['Responder em campo', 'Você guardou para o próximo jogo.', { forma: 6 }], ['Ignorar', 'O assunto morreu.', {}]] },
  extra: { ico: '🌙', txt: 'O preparador oferece um treino extra depois que todos vão embora.', ops: [['Topar', 'Cansou, mas valeu.', { xp: 55, cond: -10, conf: 3 }], ['Hoje não', 'Você foi descansar.', { cond: 4 }]] },
  companheiro: { ico: '😠', txt: 'Um companheiro reclamou que você não passa a bola.', ops: [['Pedir desculpas', 'O clima melhorou.', { conf: 2, moral: 2 }], ['Dizer que vai continuar arriscando', 'O vestiário ficou dividido.', { conf: -4, forma: 4 }]] },
  jovem: { ico: '🌱', txt: 'Um garoto da base pede dicas para você.', ops: [['Treinar com ele', 'Você virou exemplo no clube.', { conf: 2, torcida: 3, cond: -3 }], ['Dizer que está sem tempo', 'Ele entendeu.', {}]] },
  comercial: { ico: '📺', txt: 'Querem você em um comercial de TV na folga.', ops: [['Gravar', 'O comercial fez sucesso.', { din: .25, fama: 5, cond: -6 }], ['Recusar e descansar', 'Você voltou inteiro.', { cond: 8 }]] },
  dor: { ico: '🩹', txt: 'Você sente um incômodo na coxa antes do treino.', ops: [['Avisar o médico', 'Cuidou a tempo.', { cond: 6 }], ['Treinar assim mesmo', 'Deu tudo certo, e o técnico viu o esforço.', { conf: 4, xp: 20 }, .55, 'A dor piorou. Você para por um jogo.', { lesao: 1 }]] },
  ingresso: { ico: '🎟️', txt: 'Torcedores que viajam para todo jogo pedem ajuda com ingressos.', ops: [['Pagar os ingressos', 'Seu nome foi cantado na arquibancada.', { din: -.03, torcida: 8 }], ['Tirar fotos com eles', 'Eles gostaram.', { torcida: 3 }]] },
  familia: { ico: '🏠', txt: 'Sua família está com saudade e quer uma visita.', ops: [['Passar a folga com eles', 'Fez bem para a cabeça.', { moral: 10, cond: 2 }], ['Trazer todos para o próximo jogo', 'Eles vão estar na arquibancada.', { moral: 6, forma: 3, din: -.01 }]] },
  cabelo: { ico: '💇', txt: 'O barbeiro sugere um corte diferente antes do jogo na TV.', ops: [['Mudar o visual', 'Metade da torcida copiou.', { fama: 3, visual: 1 }], ['Manter como está', 'Sem mudanças.', {}]] },
  lideranca: { ico: '🗣️', txt: 'O time perdeu a confiança e o vestiário está calado.', ops: [['Falar com o grupo', 'O grupo comprou a ideia.', { conf: 5, moral: 4 }, .65, 'Ninguém deu muita atenção.', { moral: -3 }], ['Deixar para o capitão', 'O capitão resolveu.', {}]] },
  podcast: { ico: '🎧', txt: 'Um podcast famoso quer ouvir a sua história.', ops: [['Contar tudo', 'O episódio viralizou.', { fama: 6, torcida: 2 }], ['Falar só de futebol', 'Conversa tranquila.', { fama: 2, conf: 1 }]] },
  tecnico: { ico: '📋', txt: 'O técnico pergunta se você aceita jogar mais recuado para ajudar.', ops: [['Aceitar pelo time', 'Ele não vai esquecer.', { conf: 7 }], ['Pedir para ficar na sua posição', 'Ele respeitou, mas não gostou.', { conf: -3, forma: 3 }]] }
};
function efeito(C, e) {
  const eu = C.eu, j = K.eu(C); if (!j) return; const soma = (o, k, v, a) => { o[k] = r1(lim(o[k] + v, a, 100)); };
  if (e.conf) soma(eu, 'conf', e.conf, 0); if (e.torcida) soma(eu, 'torcida', e.torcida, 0); if (e.fama) soma(eu, 'fama', e.fama * (eu.compras.imagem ? 1.3 : 1) * (e.fama > 0 ? Math.max(.1, .8 - eu.fama / 110) : 1), 0);
  if (e.moral) soma(j, 'moral', e.moral, 20); if (e.cond) soma(j, 'cond', e.cond, 30); if (e.forma) soma(j, 'forma', e.forma, 0);
  if (e.xp) K.xpEu(C, e.xp); if (e.lesao) j.lesao = Math.max(j.lesao || 0, e.lesao); if (e.visual) j.cabelo = ((j.cabelo || 0) + 1) % 4; if (e.din) eu.din = Math.round(eu.din + e.din * eu.contrato.sal);
}

Object.assign(K, {
  ESTILOS_EU: ESTILOS, TREINOS_EU: TREINOS, COMPRAS_EU: COMPRAS, EVENTOS_EU: EVENTOS,
  // ---------- começo ----------
  // ---------- vários atletas no mesmo mundo ----------
  comEu, cadaEu: cada, idEu: ID,
  vestirEus(C, i) { // liga C.eu ao atleta deste aparelho, sem entrar no save
    Object.defineProperty(C, 'qual', { value: Math.max(0, Math.min(C.eus.length - 1, i || 0)), writable: true, enumerable: false, configurable: true });
    Object.defineProperty(C, 'eu', { get() { return this.eus && this.eus[this.qual]; }, set(v) { this.eus[this.qual] = v; }, enumerable: false, configurable: true }); return C;
  },
  abrirEus(C) { if (C.eus) return C; const e = C.eu; delete C.eu; e.id = e.id || EU; C.eus = [e]; return this.vestirEus(C, 0); },
  expandir(o) { const C = antes.expandir.call(this, o); return C && Array.isArray(C.eus) && C.eus.length ? this.vestirEus(C, 0) : C; },
  entrarJogador(C, o) { // amigo que chega com a carreira andando; devolve o número dele ou o motivo do não
    const t = this.time(C, o.clube); if (!t || t.selecao || this.semLiga && this.semLiga(t) || this.reserva(t) || this.exige(t) > 30) return 'Este clube ainda não aceita quem está começando.'; if (C.eus.length >= 8) return 'Já são oito jogadores nesta carreira.'; if (C.fim) return 'A temporada acabou. Entre quando a próxima começar.';
    const n = 1 + Math.max(...C.eus.map(e => +(e.id || EU).split('_')[1])), q = C.qual; this.nascerEu(C, o, 'eu_' + n); C.qual = q; this.mudou(C); return C.eus.length - 1;
  },
  clubesParaComecar(C) { const v = (C ? C.times : D.criarTimes(2026)).filter(t => t.jogadores.length).map(t => ({ ...t, nv: Math.round(this.nivel(t)) })); return v.filter(t => !D.LIGAS[t.div].convidados && !this.reserva(t) && this.exige(t) <= 30); }, // os grandes só abrem a porta para quem já tem moral
  novaJogador(o) { // o = { nome, pos, estilo, pe, num, pele, cabelo, selecao, clube, idade, seed, curta }
    const C = this.nova({ nome: 'Carreira de ' + o.nome, seed: o.seed, curta: o.curta, idaVolta: true, humanos: [] }); this.nascerEu(C, o, EU); return C;
  },
  nascerEu(C, o, id) { // cria o atleta e coloca no clube
    const t = this.time(C, o.clube), es = ESTILOS[o.estilo] || ESTILOS.driblador, rng = this.rng(C, 'eu', ...(id === EU ? [] : [id])), g = Math.round(lim(this.nivel(t) - 3, 50, 69));
    const pais = (D.SELECOES || []).find(s => s.id === o.selecao), j = D.criarJogador(id, o.pos, g, o.idade || 18, rng, pais ? pais.nome : 'Brasil');
    Object.assign(j, { nome: o.nome, num: 0, pele: o.pele || 0, cabelo: o.cabelo || 0, pers: 'Decisivo', pe: o.pe === 'E' ? 'E' : 'D', fs: es.fs, pr: 2, eu: 1, cond: 100, moral: 80, forma: 55, suspenso: 0, lesao: 0, amarelos: 0, notas: [], jogos: 0 });
    for (const a in es.mais) j.attr[a] = lim(j.attr[a] + es.mais[a], 12, 84); for (const a in es.menos) j.attr[a] = Math.max(25, j.attr[a] - es.menos[a]);
    for (let k = 0; M.geral(j) !== g && k < 40; k++) { const d = Math.sign(g - M.geral(j)), v = D.PRINCIPAIS[j.pos].filter(a => d > 0 ? !(a in es.menos) : !(a in es.mais)); for (const a of v.length ? v : D.PRINCIPAIS[j.pos]) j.attr[a] = lim(j.attr[a] + d, 20, 92); } j.pot = 97;
    const dono = t.jogadores.find(x => x.num === +o.num); if (dono && !dono.eu) dono.num = 0; j.num = dono && dono.eu ? 0 : +o.num || 0; t.jogadores.push(j); if (!j.num) this.numerar(t, j); if (dono && !dono.eu) this.numerar(t, dono);
    const p = t.jogadores.filter(x => x !== j && !x.eu && x.pos === j.pos).sort((a, b) => M.geral(a) - M.geral(b))[0]; if (p && t.jogadores.length > 27) { t.jogadores.splice(t.jogadores.indexOf(p), 1); C.livres.push(p); }
    const novo = { clube: t.id, div: t.div, estilo: o.estilo, conf: 42, torcida: 35, fama: 2, din: 20, xp: 0, pts: 4, prog: {}, foco: { ATA: 'finalizacao', MEI: 'passe', LAT: 'fisico', ZAG: 'defesa' }[o.pos], treinou: -1, contrato: { sal: 0, fim: C.temporada + 2 }, compras: {}, patro: null, propostas: [], metas: [], temporadas: [], carreira: { jogos: 0, gols: 0, assist: 0, mvp: 0 }, sel: { id: pais ? pais.id : null, j: null, jogos: 0, gols: 0 }, evento: null, ult: null, hist: [], estreia: 0, pediu: -9 };
    if (C.eus) { novo.id = id; C.eus.push(novo); C.qual = C.eus.length - 1; } else C.eu = novo;
    C.eu.contrato.sal = this.salarioEu(C, j, t); this.mudou(C); this.metasEu(C); this.noticia(C, '🌟', `${j.nome}, ${j.idade} anos, assina o primeiro contrato profissional com o ${t.nome}. Vai vestir a ${j.num}.`, 'clube', 'Novo talento'); return novo;
  },
  eu(C) { return C.eu ? this.jogador(C, ID(C)) : null; },
  meuClube(C) { return C.eu ? this.time(C, C.eu.clube) : null; },
  salarioEu(C, j, t) { return Math.max(12, Math.round(this.salario(j) * (1 + C.eu.fama / 160) * (1 + this.agente(C).nego) * lim(.6 + NV[t.div] / 160, .8, 1.2))); },
  // ---------- o técnico escolhe ----------
  euNoJogo(C, jogo) { // em qual time eu estou neste jogo?
    if (!C.eu || !jogo) return null;
    for (const [L, id] of [['CASA', jogo.casa], ['FORA', jogo.fora]]) {
      const t = this.time(C, id); if (!t) continue; if (t.id === C.eu.clube) { const j = this.eu(C); if (j) return { L, t, j }; }
      if (t.selecao && C.eu.sel.j && t.id === C.eu.sel.id) { const j = t.jogadores.find(x => x.id === C.eu.sel.j); if (j) return { L, t, j, sel: true }; }
    } return null;
  },
  statusEu(C, jogo) { // titular, banco ou fora, com a explicação
    const x = this.euNoJogo(C, jogo); if (!x) return null; const { t, j } = x, e = C.eu, R = (s, txt) => ({ s, txt, ...x });
    if (j.lesao > 0) return R('fora', `Machucado: volta em ${j.lesao} ${j.lesao > 1 ? 'jogos' : 'jogo'}.`); if (j.suspenso > 0) return R('fora', 'Suspenso nesta partida.'); if (j.cond < 42) return R('fora', 'Você está exausto. O técnico vai poupar.');
    const c = C.taticas[t.id], vagas = M.FORMACOES[c.formacao].filter(s => s[0] === j.pos).length, n = y => M.geral(y) * (.75 + .25 * y.cond / 100), eu = n(j) + (e.conf - 48) * .17 + (j.forma - 50) * .06 + (x.sel ? 1.5 : 0), r = M.criarRng(M.hash(C.seed, jogo.id, 'escala'));
    const lugar = t.jogadores.filter(y => y !== j && y.pos === j.pos && M.disponivel(y)).map(y => n(y) + r.entre(-1.2, 1.2)).filter(v => v > eu).length;
    if (vagas && lugar < vagas) return R('titular', lugar === 0 ? 'Você é peça certa no time.' : 'O técnico confia em você para começar.');
    if (lugar < vagas + 3 || e.conf >= 30 || x.sel) return R('banco', vagas ? 'Você começa no banco e deve entrar no segundo tempo.' : `O time joga no ${M.nomeFormacao(c.formacao)}, sem a sua posição. Você fica no banco.`);
    return R('fora', 'O técnico deixou você fora da lista. Treine e ganhe confiança.');
  },
  config(C, jogo, op) {
    const cfg = antes.config.call(this, C, jogo, op), S = []; if (!C.eu) return cfg; cada(C, (e, i) => { const s = this.statusEu(C, jogo); if (s) S.push({ ...s, i }); }); if (!S.length) return cfg;
    for (const L of ['CASA', 'FORA']) {
    const eles = S.filter(s => s.L === L), l = cfg[L.toLowerCase()], f = l.formacao, ids = new Set(eles.map(s => s.j.id)), usados = new Set(); if (!eles.length) continue; l.ia = true;
    const sem = { ...l.time, jogadores: l.time.jogadores.filter(j => !ids.has(j.id)) }, tit = M.escalar(sem, f); for (const s of eles) if (s.s === 'fora') l.time.jogadores = l.time.jogadores.filter(j => j.id !== s.j.id);
    for (const s of eles) if (s.s === 'titular') { // entro no lugar do pior da minha posição, de preferência do lado que eu gosto
      const J = x => l.time.jogadores.find(j => j.id === x), v = M.FORMACOES[f].map((q, i) => ({ q, i })).filter(x => x.q[0] === s.j.pos && !usados.has(x.i)).sort((a, b) => M.geral(J(tit[a.i])) - M.geral(J(tit[b.i])));
      if (v.length) { const i = (v.slice(0, 2).find(x => this.gosta(s.j, x.q)) || v[0]).i; tit[i] = s.j.id; usados.add(i); } else s.s = 'banco'; // dois amigos para uma vaga só
    }
    l.titulares = tit; }
    const joga = S.filter(s => s.s !== 'fora').map(s => ({ L: s.L, id: s.j.id, s: s.s, i: s.i })), eu = joga.find(x => x.i === (C.qual || 0)); if (eu) cfg.eu = { L: eu.L, id: eu.id, s: eu.s }; if (C.eus) cfg.eus = joga; return cfg;
  },
  comandosEu(C, jogo, cfg) { // quando começo no banco, entro no segundo tempo
    const todos = cfg.eus || (cfg.eu ? [cfg.eu] : []), nossos = new Set(todos.map(x => x.id)); return todos.filter(x => x.s === 'banco').flatMap(eu => this.entradaEu(jogo, cfg, eu, nossos));
  },
  entradaEu(jogo, cfg, eu, nossos) {
    const l = cfg[eu.L.toLowerCase()], J = id => l.time.jogadores.find(x => x.id === id), j = J(eu.id), m = 61 + M.hash(jogo.id, 'entra', ...(eu.i ? [eu.id] : [])) % 13;
    const v = l.titulares.filter(id => J(id).pos === j.pos).concat(l.titulares.filter(id => ['MEI', 'ATA'].includes(J(id).pos) && J(id).pos !== j.pos)).filter(id => !nossos.has(id));
    return v.slice(0, 5).map((sai, i) => ({ m: m + i, lado: eu.L, tipo: 'SUB', sai, entra: j.id }));
  },
  simularJogo(C, jogo, op) {
    let tem = false; cada(C, () => { if (this.euNoJogo(C, jogo)) tem = true; }); if (!tem) return antes.simularJogo.call(this, C, jogo, op);
    const cfg = this.config(C, jogo, op), p = M.simular(cfg, this.comandosEu(C, jogo, cfg)), d = p.precisaPenaltis ? raiz.WFM.Disputa.daPartida(p, cfg.regras.serie).simularAteFim() : null; this.registrar(C, jogo, p, d); return p;
  },
  // ---------- depois do jogo ----------
  registrar(C, jogo, partida, disputa) {
    const X = []; if (!jogo.res) cada(C, (e, i) => { const x = this.euNoJogo(C, jogo); if (x) X.push([i, x, x.j.lesao > 0 || x.j.suspenso > 0]); });
    const r = antes.registrar.call(this, C, jogo, partida, disputa); for (const [i, x, fora] of X) comEu(C, i, () => this.depoisDoJogoEu(C, jogo, partida, x, fora)); return r;
  },
  depoisDoJogoEu(C, jogo, partida, x, fora) {
    const e = C.eu, j = x.j, meu = this.eu(C), R = M.resumo(partida), q = partida.estado[j.id] ? R.jogadores[j.id] || { nota: 6.2, gols: 0 } : null, conta = f => partida.eventos.filter(f).length, ads = conta(v => v.tipo === 'GOL' && v.assistencia === j.id);
    const venc = jogo.res.vencedor === x.L ? 1 : jogo.res.vencedor ? -1 : 0, peso = KC[jogo.comp] && KC[jogo.comp].amistoso ? .5 : 1;
    const u = e.ult = { jogo: jogo.id, nome: this.nomeJogo(C, jogo), casa: jogo.casa, fora: jogo.fora, pl: [jogo.res.placar.CASA, jogo.res.placar.FORA], jogou: !!q, nota: q ? r1(q.nota) : 0, gols: q ? q.gols || 0 : 0, assist: ads, dribles: conta(v => v.tipo === 'DRIBLE' && v.autor === j.id), sel: x.sel ? 1 : 0, mvp: 0 };
    const guarda = () => { e.hist = [u].concat(e.hist).slice(0, 12); };
    if (!q) { if (!fora) e.conf = r1(lim(e.conf + .6, 0, 100)); return guarda(); }
    u.mvp = Object.entries(R.jogadores).every(([id, v]) => id === j.id || v.nota <= q.nota) ? 1 : 0; const n = q.nota - 6.4;
    e.conf = r1(lim(e.conf + (n * 4.2 + u.gols * 1.6 + ads) * peso + (q.vermelho ? -6 : 0), 0, 100)); e.torcida = r1(lim(e.torcida + (n * 2.6 + u.gols * 2.2 + ads * 1.2 + venc * .5) * peso, 0, 100));
    const palco = x.sel ? 1.5 : lim((NV[x.t.div] - 52) / 24, .25, 1.4); e.fama = r1(lim(e.fama + (u.gols * .4 + ads * .22 + u.mvp * .35 + Math.max(0, n) * .22) * palco * peso * (e.compras.imagem ? 1.4 : 1) * (1 - e.fama / 115), 0, 100));
    this.xpEu(C, (14 + Math.max(0, n + 1) * 17 + u.gols * 9 + ads * 7) * peso * this.ritmoEu(C));
    if (x.sel) { e.sel.jogos++; e.sel.gols += u.gols; if (meu) { meu.cond = Math.min(meu.cond, j.cond); if (j.lesao > 0) meu.lesao = Math.max(meu.lesao || 0, j.lesao); } }
    if (meu && q.nota < 6 && e.compras.psico) meu.forma = Math.max(meu.forma, 42); const c = e.carreira, gAntes = c.gols; c.jogos++; c.gols += u.gols; c.assist += ads; c.mvp += u.mvp;
    const passou = [50, 100, 200, 300, 500, 800].find(m => c.gols >= m && gAntes < m);
    if (!e.estreia) { e.estreia = 1; e.marco = { ico: '👕', tit: 'Estreia como profissional', txt: `Seu primeiro jogo foi pelo ${x.t.nome}.` }; }
    else if (u.gols && !gAntes) e.marco = { ico: '⚽', tit: 'Primeiro gol da carreira', txt: `Contra o ${this.time(C, x.L === 'CASA' ? jogo.fora : jogo.casa).nome}. Você nunca vai esquecer.` };
    else if (passou) e.marco = { ico: '🏅', tit: `${passou} gols na carreira`, txt: 'Uma marca para poucos.' };
    if (u.gols >= 3) this.noticia(C, '🎩', `Noite de ${j.nome}: ${u.gols} gols em um jogo só.`, 'clube', u.nome); else if (u.mvp) this.noticia(C, '⭐', `${j.nome} é o melhor em campo, com nota ${vg(u.nota)}.`, 'clube', u.nome); return guarda();
  },
  // ---------- evolução ----------
  ritmoEu: C => lim(48 / C.calendario.length, .9, 1.9), // temporada curta evolui no mesmo passo da longa
  xpEu(C, v) { const e = C.eu; e.xp += v; while (e.xp >= 100) { e.xp -= 100; e.pts++; } e.xp = r1(e.xp); },
  custoAttr: v => v < 62 ? 1 : v < 70 ? 2 : v < 77 ? 3 : v < 83 ? 5 : v < 88 ? 7 : v < 93 ? 10 : 14,
  custoEstrela: n => n >= 5 ? null : 4 + n * 3,
  gastarPonto(C, a) { // a = atributo, 'fs' (finta) ou 'pr' (perna ruim)
    const e = C.eu, j = this.eu(C), est = a === 'fs' ? M.finta(j) : a === 'pr' ? M.pernaRuim(j) : 0; if (!est && (!D.ATTR_NOME[a] || !(a in j.attr))) return 'Qualidade desconhecida.';
    if (!est && j.attr[a] >= 97) return 'Já está no máximo.'; const c = est ? this.custoEstrela(est) : this.custoAttr(j.attr[a]); if (c === null) return 'Você já tem cinco estrelas.'; if (e.pts < c) return `Faltam pontos: custa ${c}.`; e.pts -= c; if (est) j[a] = est + 1; else j.attr[a]++; return null;
  },
  treinarEu(C, k) { // um treino por data
    const e = C.eu, j = this.eu(C), T = TREINOS[k], d = C.temporada * 1000 + C.data; if (!T || !j) return { ok: false, msg: 'Treino desconhecido.' }; if (e.treinou === d) return { ok: false, msg: 'Você já treinou nesta data. Jogue e volte depois.' };
    if (j.lesao > 0 && k !== 'descanso') return { ok: false, msg: 'Machucado não treina. Descanse.' }; if (T.cansa > 0 && j.cond < 45) return { ok: false, msg: 'Você está cansado demais. Descanse hoje.' };
    e.treinou = d; e.foco = k; j.cond = Math.round(lim(j.cond - T.cansa * (e.compras.nutri && T.cansa > 0 ? .6 : 1), 30, 100)); if (k === 'descanso') return { ok: true, msg: 'Corpo descansado. Seu fôlego voltou.' };
    const r = this.rng(C, 'treinoEu', C.data, ...ex(C)), nota = r.entre(.7, 1.35), idade = j.idade <= 21 ? 1.2 : j.idade <= 27 ? 1 : j.idade <= 31 ? .75 : .45, sobe = []; e.conf = r1(lim(e.conf + (nota - .9) * 2.2, 0, 100));
    T.a.forEach((a, i) => { const v = j.attr[a]; let p = (e.prog[a] || 0) + 34 * nota * idade * (e.compras.personal ? 1.3 : 1) * (i ? .8 : 1.25) / this.custoAttr(v) * this.ritmoEu(C); if (p >= 100 && v < 97) { p -= 100; j.attr[a]++; sobe.push(D.ATTR_NOME[a]); } e.prog[a] = r1(Math.min(p, 99)); });
    return { ok: true, nota, sobe, msg: sobe.length ? `${sobe.join(' e ')} subiu!` : nota > 1.15 ? 'Ótimo treino. O técnico gostou.' : nota > .9 ? 'Bom treino.' : 'Treino fraco hoje.' };
  },
  pedirChance(C) {
    const e = C.eu; if (C.data - e.pediu < 5 && C.data >= e.pediu) return 'O técnico já ouviu você. Espere alguns jogos.'; e.pediu = C.data;
    if (this.eu(C).forma >= 55 || this.rng(C, 'chance', C.data, ...ex(C)).chance(.45)) { e.conf = lim(e.conf + 8, 0, 100); return '“Gostei da atitude. Vou olhar para você com carinho.”'; } e.conf = lim(e.conf - 3, 0, 100); return '“Mostre no treino antes de pedir.”';
  },
  // ---------- dinheiro ----------
  precoCompra: (C, k) => Math.round(COMPRAS[k].k * Math.max(60, E.salario * K.valorBase(66))),
  comprarEu(C, k) { const e = C.eu, x = COMPRAS[k]; if (!x) return 'Compra desconhecida.'; const p = this.precoCompra(C, k); if (e.compras[k]) return 'Você já tem.'; if (e.din < p) return `Faltam ${this.dinheiro(p - e.din)}.`; e.din -= p; e.compras[k] = 1; efeito(C, { fama: x.fama, torcida: x.torcida }); return null; },
  ofertasPatroEu(C) {
    const e = C.eu, j = this.eu(C), n = e.fama >= 60 ? 3 : e.fama >= 30 ? 2 : e.fama >= 10 ? 1 : 0; if (!n || e.patro && e.patro.fim >= C.temporada) return []; const r = this.rng(C, 'patroEu', ...ex(C));
    return Array.from({ length: n }, (_, i) => ({ marca: MARCAS[(M.hash(C.seed, C.temporada, 'marca') + i) % MARCAS.length], v: Math.round(this.salario(j) * e.fama / 100 * r.entre(.5, 1) + 15), anos: 1 + r.int(3) }));
  },
  assinarPatroEu(C, i) { const o = this.ofertasPatroEu(C)[i]; if (!o) return false; C.eu.patro = { marca: o.marca, v: o.v, fim: C.temporada + o.anos - 1 }; C.eu.din += o.v; this.noticia(C, '🤝', `${this.eu(C).nome} é o novo rosto da ${o.marca}.`, 'clube'); return true; },
  // ---------- metas da temporada ----------
  metasEu(C) {
    const j = this.eu(C), liga = C.ligas[this.meuClube(C).div].length, part = Math.round(liga * .75), g = { ATA: .54, MEI: .32, LAT: .16, ZAG: .1 }[j.pos], f = lim((M.geral(j) - this.nivel(this.meuClube(C)) + 10) / 10, .5, 1.6), n = j.pos === 'ZAG' ? Math.max(3, Math.round(part * .28)) : Math.max(2, Math.round(part * g * f));
    C.eu.metas = [{ k: 'jogos', n: part, txt: `Fazer ${part} jogos`, p: 1 }, { k: j.pos === 'ZAG' ? 'zero' : 'ga', n, txt: j.pos === 'ZAG' ? `${n} jogos sem sofrer gol` : `${n} gols ou assistências`, p: 0 }, { k: 'nota', n: 6.8, txt: 'Terminar com nota média 6,8', p: 0 }];
  },
  andamentoEu(C) { const s = this.numeros(this.eu(C) || {}); return C.eu.metas.map(m => { const v = m.k === 'jogos' ? s.jogos : m.k === 'ga' ? s.gols + s.assist : m.k === 'zero' ? s.zero : s.nota; return { ...m, v, pct: lim(Math.round(v / m.n * 100), 0, 100), ok: v >= m.n && (m.k !== 'nota' || s.jogos >= 5) }; }); },
  // ---------- propostas ----------
  gerarPropostas(C, forca) { // forca: 0 normal, 1 pediu para sair, 2 ficou sem contrato
    const e = C.eu, j = this.eu(C), t = this.meuClube(C), g = M.geral(j), r = this.rng(C, 'propEu', C.data, forca || 0, ...ex(C)), alvo = g + lim(e.fama / 18, 0, 4) + (j.forma - 50) * .04, v = C.times.filter(x => x !== t && !D.LIGAS[x.div].convidados && Math.abs(this.nivel(x) - alvo - 1) <= (forca ? 6 : 4) && (forca || NV[x.div] >= NV[t.div] - 2)); if (!v.length) return;
    for (let i = Math.min(3 - e.propostas.length, forca ? 3 : 1); i > 0; i--) {
      const b = r.item(v); if (e.propostas.some(p => p.clube === b.id)) continue; const dif = g - this.nivel(b), sal = Math.round(this.salarioEu(C, j, b) * r.entre(.95, 1.3));
      e.propostas.push({ clube: b.id, sal, anos: 2 + r.int(3), papel: dif >= 0 ? 'Titular' : dif >= -3 ? 'Disputa por vaga' : 'Aposta para o futuro', luvas: Math.round(sal * r.entre(.15, .4)), vence: C.data + 6, pediu: 0 }); this.noticia(C, '✈️', `${b.nome} faz proposta por ${j.nome}.`, 'mercado');
    }
  },
  podeSairEu(C) { return this.janela(C) || C.fim || !!C.eu.semClube; },
  pedirMais(C, i) {
    const p = C.eu.propostas[i]; if (!p) return 'Proposta vencida.'; if (p.pediu) return 'Eles já deram a última palavra.'; p.pediu = 1; const r = this.rng(C, 'mais', p.clube, C.data, ...ex(C));
    if (r.chance(.4 + C.eu.fama / 250 + this.agente(C).nego)) { p.sal = Math.round(p.sal * 1.15); return `Aceitaram! Agora são ${this.dinheiro(p.sal)} por ano.`; } if (r.chance(.25)) { C.eu.propostas.splice(i, 1); return 'Eles não gostaram e retiraram a proposta.'; } return 'Eles mantêm a primeira oferta.';
  },
  aceitarEu(C, i) { // muda de clube
    const e = C.eu, p = e.propostas[i], j = this.eu(C); if (!p || !this.podeSairEu(C)) return null; const de = this.meuClube(C), para = this.time(C, p.clube), v = e.semClube ? 0 : this.valor(j), rival = de.rival === para.id;
    e.clube = p.clube; e.div = para.div; e.mudando = 1; this.transferir(C, ID(C), p.clube, v); delete e.mudando; e.semClube = false; e.contrato = { sal: p.sal, fim: C.temporada + p.anos - (C.fim ? 0 : 1) }; e.din += p.luvas; e.conf = p.papel === 'Titular' ? 60 : p.papel === 'Disputa por vaga' ? 48 : 38; e.torcida = rival ? 25 : 45; e.propostas = []; e.apresenta = { clube: para.id, de: de.id, v, rival: rival ? 1 : 0 }; j.moral = 85;
    this.noticia(C, '🖊️', rival ? `${j.nome} troca o ${de.nome} pelo rival ${para.nome} e revolta a torcida.` : `${j.nome} é o novo reforço do ${para.nome}.`, 'clube', 'Mercado'); this.mudou(C); this.metasEu(C); return para;
  },
  propostaRenovar(C) { const j = this.eu(C), t = this.meuClube(C), e = C.eu; return { sal: Math.round(this.salarioEu(C, j, t) * (.95 + e.conf / 500)), anos: j.idade >= 33 ? 1 : 3, quer: e.conf >= 30 || M.geral(j) >= this.nivel(t) }; },
  renovarEu(C) { const p = this.propostaRenovar(C), e = C.eu; if (!p.quer) return 'O clube não quer renovar agora. Melhore sua relação com o técnico.'; e.contrato = { sal: p.sal, fim: C.temporada + p.anos }; e.semClube = false; e.torcida = lim(e.torcida + 5, 0, 100); this.noticia(C, '📝', `${this.eu(C).nome} renova com o ${this.meuClube(C).nome}.`, 'clube'); return null; },
  pedirSaida(C) { const e = C.eu; if (e.pediuSair === C.temporada) return 'Seu empresário já está procurando clube.'; if (!this.janela(C)) return 'Só dá para sair com a janela de transferências aberta.'; e.pediuSair = C.temporada; e.conf = lim(e.conf - 8, 0, 100); e.torcida = lim(e.torcida - 8, 0, 100); this.gerarPropostas(C, 1); return e.propostas.length ? null : 'Nenhum clube apareceu ainda.'; },
  // ---------- seleção ----------
  convocarEu(C) { // minha vaga na seleção: entro no lugar do pior da posição e minha ficha lá acompanha a do clube
    const e = C.eu, S = e.sel, t = S.id && C.selecoes && C.selecoes.find(x => x.id === S.id), j = this.eu(C); if (!t || !j) { S.j = null; return; } let c = S.j && t.jogadores.find(x => x.id === S.j && x.eu);
    if (!c) {
      S.j = null; const p = t.jogadores.filter(x => x.pos === j.pos && !x.eu).sort((a, b) => M.geral(a) - M.geral(b))[0]; if (!p || j.lesao > 1 || M.geral(j) + (j.forma - 50) * .05 + Math.min(2, e.fama / 30) < Math.max(M.geral(p), t.forca - 9)) return;
      c = { id: p.id, num: p.num }; t.jogadores[t.jogadores.indexOf(p)] = c; S.j = p.id; e.convoc = { sel: t.id, ano: this.ano(C) }; e.fama = r1(lim(e.fama + 5, 0, 100)); this.noticia(C, '🌍', `${j.nome} é convocado para a seleção: ${t.nome}!`, 'clube', 'Convocação');
    }
    const { id, num, notas, jogos, st } = c; Object.assign(c, JSON.parse(JSON.stringify(j)), { id, num, origem: ID(C), eu: 1, notas: notas || [], jogos: jogos || 0 }); if (st) c.st = st; else delete c.st; this.mudou(C);
  },
  // ---------- vida ----------
  responderEvento(C, i) { const e = C.eu, x = e.evento && EVENTOS[e.evento], o = x && x.ops[i]; if (!o) return ''; e.evento = null; const ruim = o[3] !== undefined && !this.rng(C, 'vidaEu', C.data, ...ex(C)).chance(o[3]); efeito(C, ruim ? o[5] : o[2]); return ruim ? o[4] : o[1]; },
  efeitosTxt(e) { const N = { conf: 'técnico', torcida: 'torcida', fama: 'fama', moral: 'moral', cond: 'fôlego', forma: 'forma', xp: 'experiência', din: 'dinheiro' }; return Object.entries(e).filter(([k]) => N[k]).map(([k, v]) => `${N[k]} ${v > 0 ? '▲' : '▼'}`).join(' · '); },
  // ---------- encaixe no mundo ----------
  avancar(C, op) {
    if (!C.eu) return antes.avancar.call(this, C, op); const n = C.calendario.length; cada(C, e => { const j = this.eu(C); if (e.treinou !== C.temporada * 1000 + C.data) this.treinarEu(C, j.lesao || j.cond < 62 ? 'descanso' : e.foco === 'descanso' ? 'fisico' : e.foco); // o preparador cuida quando você não escolhe
    j.fiel = e.clube; }); const r = antes.avancar.call(this, C, op); cada(C, e => { const k = this.eu(C); delete k.fiel; if (e.compras.nutri) k.cond = Math.min(100, k.cond + 4); if (e.compras.casa) k.moral = Math.max(k.moral, 75);
    e.din += Math.round(e.contrato.sal * (1 - this.agente(C).com) / n); e.propostas = e.propostas.filter(p => p.vence > C.data || C.fim); }); return r;
  },
  antesDoJogo(C) {
    const r = antes.antesDoJogo.call(this, C); if (!C.eu || C.fim) return r; cada(C, e => { const rng = this.rng(C, 'diaEu', C.data, ...ex(C)); this.convocarEu(C);
    if (this.janela(C) && e.propostas.length < 3 && rng.chance((.05 + e.fama / 400 + Math.max(0, M.geral(this.eu(C)) - this.nivel(this.meuClube(C))) * .03) * this.agente(C).cont)) this.gerarPropostas(C);
    if (!e.evento && rng.chance(.2)) e.evento = e.ultEv = rng.item(Object.keys(EVENTOS).filter(k => k !== e.ultEv)); }); return r;
  },
  transferir(C, id, para, valor) { // ninguém vende você sem você querer
    if (!C.eu) return antes.transferir.call(this, C, id, para, valor); const dono = euDe(C, id); if (dono && !dono.mudando) return; const r = antes.transferir.call(this, C, id, para, valor); this.segurarEu(C); return r;
  },
  segurarEu(C) { cada(C, () => this.segurarUm(C)); },
  segurarUm(C) {
    const EU = ID(C), t = this.time(C, C.eu.clube), tira = v => { const i = v.findIndex(j => j.id === EU); return i >= 0 ? v.splice(i, 1)[0] : null; }; if (t.jogadores.some(j => j.id === EU)) return;
    let j = tira(C.livres); for (const x of C.times) if (!j) j = tira(x.jogadores); if (j) t.jogadores.push(j); this.mudou(C);
  },
  evoluir(C, f, chave) { const v = []; cada(C, () => { const j = this.eu(C); if (j) v.push([j, { ...j.attr }]); }); const r = antes.evoluir.call(this, C, f, chave); for (const [j, a] of v) { j.attr = a; j.pot = 97; } return r; }, // quem evolui você é você
  aposentar(C) { antes.aposentar.call(this, C); if (!C.eu) return; C.aposentam = C.aposentam.filter(id => !euDe(C, id)); cada(C, () => { const n = this.eu(C).nome; C.despedidas = C.despedidas.filter(x => x.nome !== n); }); },
  encerrar(C) {
    const r = antes.encerrar.call(this, C); cada(C, () => this.encerrarEu(C)); return r;
  },
  encerrarEu(C) {
    const e = C.eu, j = this.eu(C), t = this.meuClube(C), s = this.numeros(j), n = this.andamentoEu(C).filter(m => m.ok).length;
    const tit = C.campeoes.filter(c => c.temporada === C.temporada && (c.id === t.id && s.jogos >= 5 || e.sel.j && c.id === e.sel.id)).map(c => { const d = this.DIV.indexOf(c.comp); return d >= 0 ? this.nomeDiv(d) : this.nomeComp(c.comp); }), pr = this.premiosDe(C, ID(C)).filter(p => p.ano === this.ano(C));
    e.temporadas = [{ ano: this.ano(C), clube: t.nome, id: t.id, idade: j.idade, g: M.geral(j), ...s, pos: ((C.ordem || [])[t.div] || []).indexOf(t.id) + 1, liga: this.nomeDiv(t.div), tit, pr: pr.map(p => p.ico + ' ' + p.nome), metas: n }].concat(e.temporadas).slice(0, 25);
    e.conf = r1(lim(e.conf + (n - 1) * 5, 0, 100)); e.fama = r1(lim(e.fama + tit.length * 3 + pr.length * 4 + (n - 1), 0, 100)); this.xpEu(C, n * 100 + tit.length * 80 + pr.length * 60); e.din += Math.round(e.contrato.sal * (n * .05 + tit.length * .1));
    e.semClube = e.contrato.fim <= C.temporada; this.gerarPropostas(C, e.semClube ? 2 : 0); e.resumo = true;
  },
  podePendurar: C => K.eu(C).idade >= 30 && !(C.eus && C.eus.length > 1), devePendurar: C => K.eu(C).idade >= 40 && !(C.eus && C.eus.length > 1), // com amigos, ninguém some do mundo dos outros
  resolverContrato(C) { const e = C.eu; if (!e.semClube) return; if (this.propostaRenovar(C).quer) return void this.renovarEu(C); if (!e.propostas.length) this.gerarPropostas(C, 2); if (e.propostas.length) this.aceitarEu(C, 0); else { e.contrato = { sal: this.salarioEu(C, this.eu(C), this.meuClube(C)), fim: C.temporada + 1 }; e.semClube = false; } },
  novaTemporada(C) {
    if (!C.eu) return antes.novaTemporada.call(this, C); const G = []; cada(C, () => { this.resolverContrato(C); const j = this.eu(C); G.push({ attr: { ...j.attr }, idade: j.idade + 1, pos: j.pos }); }); const r = antes.novaTemporada.call(this, C); this.segurarEu(C); cada(C, (e, i) => { const { attr, idade, pos } = G[i], k = this.eu(C), t = this.meuClube(C); Object.assign(k, { attr, pot: 97, idade, pos }); delete k.fiel; delete k.fim; delete k.sal;
    if (idade >= 32) { const q = idade >= 36 ? 3 : idade >= 34 ? 2 : 1; for (const a of ['vel', 'res', 'for']) attr[a] = Math.max(35, attr[a] - q); if (idade >= 35) for (const a of ['dri', 'des']) attr[a] = Math.max(35, attr[a] - 1); this.noticia(C, '⏳', `Aos ${idade} anos, ${k.nome} sente o peso da idade no físico.`, 'clube'); }
    Object.assign(e, { div: t.div, resumo: false, propostas: [], pediu: -9, hist: [], convoc: null }); e.sel.j = null; this.metasEu(C); this.convocarEu(C); this.mudou(C); }); return r;
  },
  resumoCarreira(C) { // a história toda, para a despedida
    const e = C.eu, j = this.eu(C), T = e.temporadas, tit = T.flatMap(x => x.tit), pr = T.flatMap(x => x.pr), pico = Math.max(M.geral(j), ...T.map(x => x.g)), p = e.carreira.gols * (j.pos === 'ATA' ? 1 : 1.6) + e.carreira.assist + tit.length * 18 + pr.length * 22 + pico * 1.5;
    return { ...e.carreira, anos: T.length, titulos: tit, premios: pr, pico, clubes: [...new Set(T.map(x => x.clube).reverse())], sel: { ...e.sel }, nivel: p > 900 ? 'Lenda do futebol mundial' : p > 600 ? 'Craque histórico' : p > 380 ? 'Ídolo de uma geração' : p > 220 ? 'Jogador respeitado' : 'Profissional dedicado' };
  },
  virarTecnico(C) { // pendura a chuteira e começa a vida de técnico no mesmo mundo
    const j = this.eu(C), t = this.meuClube(C), R = this.resumoCarreira(C), rep = lim(Math.round(10 + R.pico * .35 + R.premios.length * 3 + R.titulos.length * 2), 15, 70), h = { nome: j.nome, clube: null, conf: 60, jogos: 0, meta: null, ofertas: null, convites: [], historico: [{ temporada: C.temporada, clube: t.nome, txt: `Encerrou a carreira de jogador: ${R.jogos} jogos e ${R.gols} gols.` }], torcida: 60, rep };
    t.jogadores.splice(t.jogadores.indexOf(j), 1); t.jogadores.push(this.reposicao(C, t, j.pos, this.nivel(t) - 2, this.rng(C, 'lugarEu'))); (t.lendas = t.lendas || []).unshift({ nome: j.nome, pos: j.pos, num: j.num, jogos: R.jogos, gols: R.gols, ano: this.ano(C), modo: 'placa', pele: j.pele, cabelo: j.cabelo });
    const EU = ID(C); if (C.eus) delete C.eus; delete C.eu; delete C.qual; (C.selecoes || []).forEach(s => s.jogadores.forEach(x => { delete x.eu; if (x.origem === EU) delete x.origem; })); this.mudou(C); C.humanos.push(h);
    const r = this.rng(C, 'primeiro emprego'), alvo = 48 + rep * .28, perto = C.times.filter(x => !D.LIGAS[x.div].convidados && !this.reserva(x)).sort((a, b) => Math.abs(this.nivel(a) - alvo) - Math.abs(this.nivel(b) - alvo)).slice(0, 20), of = []; while (of.length < 3) of.push(perto.splice(r.int(perto.length), 1)[0].id); if (this.nivel(t) <= alvo + 8 && !of.includes(t.id)) of[2] = t.id;
    h.ofertas = of; h.demissao = null; this.noticia(C, '📋', `${j.nome} pendura as chuteiras e vira técnico.`, 'geral'); return h;
  },
  validar(o) {
    if (!antes.validar.call(this, o)) return false; if (o.eus && !(Array.isArray(o.eus) && o.eus.length > 0 && o.eus.length <= 8 && new Set(o.eus.map(e => e && e.id)).size === o.eus.length)) return false;
    return (o.eus || (o.eu ? [o.eu] : [])).every(e => this.validarEu(o, e));
  },
  validarEu(o, e) {
    const EU = e.id || 'eu_1'; return o.times.some(t => t.id === e.clube && t.jogadores.some(j => j.id === EU)) && ['conf', 'torcida', 'fama', 'din', 'pts', 'xp'].every(k => typeof e[k] === 'number' && isFinite(e[k])) && !!e.contrato && Array.isArray(e.propostas) && (!e.evento || !!EVENTOS[e.evento]);
  }
});
const fA = M.finta, pA = M.pernaRuim; M.finta = j => j.fs ? j.fs : fA(j); M.pernaRuim = j => j.pr ? j.pr : pA(j); // as suas estrelas são as que você treinou
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
