/* CRAQUE: mais vida na carreira de jogador e mais personalidade nos técnicos.
   Loja, presentes dos patrocinadores, propagandas, entrevistas, capitão que dá dicas ao técnico, estilo de cada técnico,
   pedido para sair do jogo e o começo na várzea (nas duas carreiras). Sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA, lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10;
const antes = {}; for (const k of ['config', 'depoisDoJogoEu', 'avancar', 'treinarEu', 'aceitarEu']) antes[k] = K[k];

/* ---------- estilo de cada técnico: como o time joga e o que ele gosta de ver no treino ---------- */
const ESTILO_TEC = {
  'Ofensivo': { ico: '⚔️', txt: 'Quer o time no ataque o jogo todo.', tat: { mentalidade: 1, pressao: .3, ritmo: .5, linha: .4 }, treino: 'finalizacao', dica: 'atacar', fala: 'Gol se faz atacando. Vamos para cima!' },
  'Posse de bola': { ico: '🎯', txt: 'Toca a bola com calma até achar o espaço.', tat: { mentalidade: 0, pressao: .3, ritmo: -.6, linha: .3 }, treino: 'passe', dica: 'posse', fala: 'A bola é nossa. Quem tem a bola não sofre.' },
  'Contra-ataque': { ico: '⚡', txt: 'Espera o rival errar e sai em velocidade.', tat: { mentalidade: -.5, pressao: -.3, ritmo: .8, linha: -.5 }, treino: 'fisico', dica: 'contra', fala: 'Deixa eles virem. O espaço vai aparecer.' },
  'Retranqueiro': { ico: '🧱', txt: 'Primeiro não tomar gol. Depois a gente vê.', tat: { mentalidade: -1, pressao: -.4, ritmo: -.3, linha: -.8 }, treino: 'defesa', dica: 'segurar', fala: 'Time que não toma gol não perde.' },
  'Pressão alta': { ico: '🔥', txt: 'Marca lá em cima e sufoca a saída de bola.', tat: { mentalidade: .5, pressao: 1, ritmo: .6, linha: .8 }, treino: 'fisico', dica: 'pressionar', fala: 'Roubou lá na frente, é meio gol.' },
  'Equilibrado': { ico: '⚖️', txt: 'Muda o plano conforme o adversário.', tat: { mentalidade: 0, pressao: 0, ritmo: 0, linha: 0 }, treino: 'passe', dica: null, fala: 'Cada jogo tem a sua história.' },
  'Disciplinador': { ico: '📏', txt: 'Cobra horário, treino forte e obediência tática.', tat: { mentalidade: 0, pressao: .4, ritmo: 0, linha: -.2 }, treino: 'defesa', dica: null, rigido: 1, fala: 'Quem não treina não joga.' },
  'Paizão do grupo': { ico: '🤗', txt: 'Protege os jogadores e escuta o elenco.', tat: { mentalidade: .3, pressao: 0, ritmo: .2, linha: 0 }, treino: 'drible', dica: null, ouve: 1, fala: 'Vocês são uma família. Joguem felizes.' }
};
/* ---------- dicas do capitão para o técnico, antes do jogo ---------- */
const DICAS = {
  atacar: { nome: 'Ir para cima desde o começo', ico: '⚔️', tat: { mentalidade: 1, linha: .4 } },
  pressionar: { nome: 'Marcar a saída de bola deles', ico: '🔥', tat: { pressao: 1, ritmo: .4 } },
  posse: { nome: 'Ficar com a bola e cansar o rival', ico: '🎯', tat: { ritmo: -.7, mentalidade: 0 } },
  contra: { nome: 'Esperar e sair no contra-ataque', ico: '⚡', tat: { mentalidade: -.5, ritmo: .8, linha: -.4 } },
  segurar: { nome: 'Fechar a defesa e não tomar gol', ico: '🧱', tat: { mentalidade: -1, linha: -.6 } }
};
/* ---------- loja da carreira de jogador ---------- */
const LOJA = {
  ch_laranja: { cat: 'chuteira', nome: 'Chuteira Fogo', ico: '👟', k: .06, cor: '#ff5a36', txt: 'Laranja forte. Aparece em campo.' },
  ch_gelo: { cat: 'chuteira', nome: 'Chuteira Gelo', ico: '👟', k: .06, cor: '#2fc4ff', txt: 'Azul claro. Aparece em campo.' },
  ch_limao: { cat: 'chuteira', nome: 'Chuteira Limão', ico: '👟', k: .06, cor: '#d4f23c', txt: 'Verde-limão. Aparece em campo.' },
  ch_rosa: { cat: 'chuteira', nome: 'Chuteira Choque', ico: '👟', k: .06, cor: '#ff4fa0', txt: 'Rosa choque. Aparece em campo.' },
  ch_branca: { cat: 'chuteira', nome: 'Chuteira Clássica', ico: '👟', k: .05, cor: '#f3f4f6', txt: 'Branca, do jeito antigo.' },
  ch_preta: { cat: 'chuteira', nome: 'Chuteira Raiz', ico: '👟', k: .03, cor: '#15181d', txt: 'Preta. Sem firula.' },
  ch_ouro: { cat: 'chuteira', nome: 'Chuteira de Ouro', ico: '🥇', k: .5, cor: '#e8b923', txt: 'Dourada. Só para quem pode.', fama: 2 },
  cb_0: { cat: 'visual', nome: 'Cabelo preto', ico: '💇', k: .01, cabelo: 0, txt: 'Muda a cor do cabelo.' },
  cb_1: { cat: 'visual', nome: 'Cabelo castanho', ico: '💇', k: .01, cabelo: 1, txt: 'Muda a cor do cabelo.' },
  cb_2: { cat: 'visual', nome: 'Cabelo ruivo', ico: '💇', k: .015, cabelo: 2, txt: 'Muda a cor do cabelo.', fama: .5 },
  cb_3: { cat: 'visual', nome: 'Cabelo loiro', ico: '💇', k: .015, cabelo: 3, txt: 'Muda a cor do cabelo.', fama: .5 },
  co_aviao: { cat: 'comemora', nome: 'Aviãozinho', ico: '✈️', k: .02, txt: 'Braços abertos correndo para a torcida.' },
  co_danca: { cat: 'comemora', nome: 'Dancinha', ico: '🕺', k: .03, txt: 'A torcida dança junto.', torcida: 1 },
  co_coracao: { cat: 'comemora', nome: 'Coração para a torcida', ico: '🫶', k: .02, txt: 'A torcida adora.', torcida: 2 },
  co_silencio: { cat: 'comemora', nome: 'Pedir silêncio', ico: '🤫', k: .03, txt: 'Fora de casa, irrita o rival.', fama: 1 },
  co_mortal: { cat: 'comemora', nome: 'Mortal para trás', ico: '🤸', k: .06, txt: 'Só para quem tem coragem.', fama: 2 },
  es_fone: { cat: 'estilo', nome: 'Fone de ouvido top', ico: '🎧', k: .05, txt: 'Concentração antes do jogo. A moral não cai tanto.', moral: 60 },
  es_relogio: { cat: 'estilo', nome: 'Relógio de luxo', ico: '⌚', k: .35, txt: 'Todo mundo repara.', fama: 3 },
  es_grife: { cat: 'estilo', nome: 'Roupas de grife', ico: '🧥', k: .2, txt: 'Chegada ao estádio com estilo.', fama: 2 },
  es_corrente: { cat: 'estilo', nome: 'Corrente de ouro', ico: '📿', k: .25, txt: 'Brilha nas fotos.', fama: 2 },
  te_video: { cat: 'tecnologia', nome: 'Videogame novo', ico: '🎮', k: .04, txt: 'Diversão na concentração. Moral nunca abaixo de 65.', moral: 65 },
  te_gelo: { cat: 'tecnologia', nome: 'Banheira de gelo', ico: '🧊', k: .3, txt: 'Recupera o fôlego mais rápido.', cond: 3 },
  te_relogio: { cat: 'tecnologia', nome: 'Relógio de treino', ico: '⌚', k: .18, txt: 'Mede tudo. Cada treino rende um pouco mais.', xp: 4 },
  te_camara: { cat: 'tecnologia', nome: 'Câmara hiperbárica', ico: '🫧', k: 1.2, txt: 'Volta mais rápido de lesão.', cura: 1 },
  ga_moto: { cat: 'garagem', nome: 'Moto', ico: '🏍️', k: .07, txt: 'Fura o trânsito da cidade. Use no mundo aberto.', moral: 50 },
  ga_popular: { cat: 'garagem', nome: 'Carro popular', ico: '🚙', k: .12, txt: 'O primeiro carro a gente nunca esquece.', moral: 55 },
  ga_suv: { cat: 'garagem', nome: 'SUV', ico: '🚘', k: .9, txt: 'Espaço para a família toda.', fama: 2, moral: 62 },
  ga_esportivo: { cat: 'garagem', nome: 'Esportivo italiano', ico: '🏎️', k: 3, txt: 'Aparece nos jornais. Cuidado com a fama de baladeiro.', fama: 5, conf: -2 },
  ca_apto: { cat: 'casa', nome: 'Apartamento perto do CT', ico: '🏢', k: .8, txt: 'Menos trânsito, mais descanso.', cond: 1 },
  ca_mansao: { cat: 'casa', nome: 'Mansão com piscina', ico: '🏝️', k: 5, txt: 'A família toda feliz.', moral: 72, fama: 3 },
  ca_pais: { cat: 'casa', nome: 'Casa para os seus pais', ico: '🏠', k: 1.5, txt: 'O melhor presente da vida. A torcida se emociona.', torcida: 6, moral: 70 }
};
const CATS = { chuteira: ['👟', 'Chuteiras'], visual: ['💇', 'Visual'], comemora: ['🎉', 'Comemorações'], estilo: ['🧥', 'Estilo'], tecnologia: ['🎮', 'Tecnologia'], garagem: ['🚗', 'Garagem'], casa: ['🏡', 'Casa'] };
const USA = { chuteira: 1, visual: 1, comemora: 1 }; // escolhe um para usar
/* ---------- propagandas ---------- */
const PROPS = {
  redes: { nome: 'Post patrocinado nas redes', ico: '📱', din: .015, fama: .8, cond: 0, seg: 1, txt: 'Rápido e sem cansar.' },
  foto: { nome: 'Ensaio de fotos', ico: '📸', din: .035, fama: 1.4, cond: -3, txt: 'Uma tarde de estúdio.', fama0: 8 },
  evento: { nome: 'Evento da marca', ico: '🎤', din: .05, fama: 1.8, torcida: 1, cond: -4, txt: 'Fotos com fãs e entrevista.', patro: 1 },
  tv: { nome: 'Comercial de TV', ico: '📺', din: .1, fama: 3.2, cond: -7, txt: 'Um dia inteiro de gravação.', fama0: 25 },
  games: { nome: 'Capa de jogo de videogame', ico: '🎮', din: .3, fama: 6, cond: -5, txt: 'Seu rosto em todas as lojas.', fama0: 70 }
};
const VZ = [['Unidos da Vila', 'UNV', '#1f6fd1', '#ffffff'], ['Estrela do Morro', 'EDM', '#d23c30', '#f2b705'], ['Juventude do Bairro', 'JUV', '#178a52', '#ffffff'], ['Real Várzea', 'RVZ', '#6a3fb5', '#f2f2f2'],
  ['Ponte do Rio', 'PDR', '#0d2238', '#4cc0ff'], ['Flor do Campo', 'FLC', '#e05a9a', '#ffffff'], ['Laje FC', 'LAJ', '#3a3a3a', '#f2b705'], ['Leões do Jardim', 'LDJ', '#e3861d', '#1d1d1d'], ['Beco United', 'BEC', '#8b1f2b', '#ffffff'], ['Represa EC', 'REP', '#2a8c8c', '#ffffff']];
const VZ_APITO = ['Seu Zé do Apito', 'Tonhão', 'Dona Cida', 'Professor Baiano', 'Neném da Feira'];

function prep(e) { if (!e) return e; e.loja = e.loja || {}; e.usa = e.usa || {}; e.presentes = e.presentes || []; if (e.seg === undefined) e.seg = 0; if (e.jogosClube === undefined) e.jogosClube = Math.min(30, e.carreira ? e.carreira.jogos : 0); return e; }
const soma = (o, k, v, a, b) => { o[k] = r1(lim((o[k] || 0) + v, a === undefined ? 0 : a, b === undefined ? 100 : b)); };
function efeitoLoja(C, x) { const e = C.eu, j = K.eu(C); if (x.fama) soma(e, 'fama', x.fama * (1 - e.fama / 140)); if (x.torcida) soma(e, 'torcida', x.torcida); if (x.conf) soma(e, 'conf', x.conf); if (x.cabelo !== undefined && j) j.cabelo = x.cabelo; }
const base = () => Math.max(60, E.salario * K.valorBase(66)), uso = (C, k) => raiz.WFM.Desgaste ? raiz.WFM.Desgaste.fator(C, k) : 1; // uso = quanto do bônus sobra pelo estado do item (js/desgaste.js)

Object.assign(K, {
  ESTILO_TEC, DICAS_CAP: DICAS, LOJA, CATS_LOJA: CATS, PROPS,
  // ---------- técnicos ----------
  estiloDe(C, id) { const f = this.fichaTec ? this.fichaTec(C, id) : null; if (!f || !f.estilo) return null; return { nome: f.estilo, tec: f.n, ...(ESTILO_TEC[f.estilo] || ESTILO_TEC.Equilibrado) }; },
  config(C, jogo, op) {
    const cfg = antes.config.call(this, C, jogo, op);
    for (const L of ['casa', 'fora']) { const l = cfg[L]; if (!l || !l.ia || !l.time || l.time.selecao || l.tatica) continue; const s = this.estiloDe(C, l.time.id); if (s) l.tatica = Object.fromEntries(Object.entries(s.tat).map(([k, v]) => [k, r1(v * .6)])); }
    if (C.eu) this.cadaEu(C, e => { prep(e); const j = this.eu(C); if (!j) return; for (const L of ['casa', 'fora']) { const l = cfg[L], x = l.time.jogadores.find(p => p.id === j.id); if (!x) continue;
      if (e.usa.chuteira && LOJA[e.usa.chuteira]) x.chut = LOJA[e.usa.chuteira].cor; if (e.usa.comemora && LOJA[e.usa.comemora]) (cfg.comemora = cfg.comemora || {})[j.id] = LOJA[e.usa.comemora].nome;
      const d = e.dica; if (d && d.jogo === jogo.id && d.ok && e.cap && l.time.id === e.cap.clube) { l.tatica = { ...(l.tatica || {}) }; for (const [k, v] of Object.entries(DICAS[d.k].tat)) l.tatica[k] = lim(r1((l.tatica[k] || 0) * .4 + v), -1, 1); cfg.dicaCap = d.k; } } });
    return cfg;
  },
  treinarEu(C, k) {
    const r = antes.treinarEu.call(this, C, k); if (!r || !r.ok || !C.eu) return r; const e = prep(C.eu), s = this.estiloDe(C, e.clube);
    if (s && k === s.treino) { soma(e, 'conf', s.rigido ? 1.1 : .8); r.msg += ` ${s.tec} gostou: é o treino que ele mais valoriza.`; } else if (s && s.rigido && k === 'descanso' && (this.eu(C) || {}).cond > 75) { soma(e, 'conf', -.6); r.msg += ` ${s.tec} achou que você descansou sem precisar.`; }
    if (k !== 'descanso') for (const i in e.loja) if (LOJA[i] && LOJA[i].xp) { const g = Math.round(LOJA[i].xp * uso(C, i)); if (g) this.xpEu(C, g); } return r;
  },
  // ---------- capitão ----------
  capitaoEu(C) { // confere a braçadeira: ganha com confiança, torcida e tempo de clube; perde se a confiança cair
    const e = prep(C.eu), j = this.eu(C); if (!j) return null; if (e.cap && (e.cap.clube !== e.clube || e.semClube)) e.cap = null;
    if (e.cap && e.conf < 45) { e.cap = null; this.noticia(C, '©️', `${j.nome} perde a braçadeira de capitão do ${this.meuClube(C).nome}.`, 'clube'); return 'perdeu'; }
    if (!e.cap && !e.semClube && e.conf >= 74 && e.torcida >= 50 && e.jogosClube >= 10 && j.idade >= 21) { e.cap = { clube: e.clube, desde: C.temporada }; this.noticia(C, '©️', `${j.nome} é o novo capitão do ${this.meuClube(C).nome}.`, 'clube', 'Vestiário'); return 'novo'; }
    return null;
  },
  ehCapitao(C) { const e = prep(C.eu); return !!(e && e.cap && e.cap.clube === e.clube); },
  falta(C) { const e = prep(C.eu), j = this.eu(C), f = []; if (e.conf < 74) f.push(`confiança do técnico ${Math.round(e.conf)} de 74`); if (e.torcida < 50) f.push(`torcida ${Math.round(e.torcida)} de 50`); if (e.jogosClube < 10) f.push(`${e.jogosClube} de 10 jogos no clube`); if (j && j.idade < 21) f.push('21 anos'); return f; },
  dicaCapitao(C, jogo, k) {
    const e = prep(C.eu), x = DICAS[k]; if (!x) return { ok: false, fala: 'Dica desconhecida.' }; if (!this.ehCapitao(C)) return { ok: false, fala: 'Só o capitão conversa com o técnico antes do jogo.' };
    if (e.dica && e.dica.jogo === jogo.id) return { ok: !!e.dica.ok, fala: e.dica.fala, ja: 1 };
    const s = this.estiloDe(C, e.clube) || { ...ESTILO_TEC.Equilibrado, tec: this.tecnico(C, e.clube) }, r = this.rng(C, 'dicaCap', jogo.id, k, ...(e.id && e.id !== 'eu_1' ? [e.id] : []));
    const p = lim(.3 + e.conf / 220 + (s.ouve ? .25 : 0) - (s.rigido ? .2 : 0) + (s.dica === k ? .3 : 0) - (s.dica && s.dica !== k && (k === 'segurar') !== (s.dica === 'segurar') ? .12 : 0), .1, .95), ok = r.chance(p);
    const fala = ok ? `${s.tec}: “Boa ideia, capitão. Vamos ${x.nome.toLowerCase()}.”` : `${s.tec}: “Eu entendo, mas o plano é outro. ${s.fala}”`;
    e.dica = { jogo: jogo.id, k, ok: ok ? 1 : 0, fala }; if (!ok && s.rigido) soma(e, 'conf', -.5); return { ok, fala };
  },
  // ---------- depois do jogo ----------
  depoisDoJogoEu(C, jogo, partida, x, fora) {
    const r = antes.depoisDoJogoEu.call(this, C, jogo, partida, x, fora), e = prep(C.eu), u = e.ult || {}, venc = jogo.res.vencedor === x.L ? 1 : jogo.res.vencedor ? -1 : 0;
    if (u.jogou && !x.sel) e.jogosClube++;
    if (e.dica && e.dica.jogo === jogo.id && e.dica.ok) { soma(e, 'conf', venc > 0 ? 3 : venc < 0 ? -2 : .5); u.dica = venc > 0 ? 1 : venc < 0 ? -1 : 0; if (venc > 0) this.noticia(C, '©️', `A ideia do capitão ${this.eu(C).nome} deu certo, e o ${this.meuClube(C).nome} venceu.`, 'clube'); }
    if (partida.pediuSair && partida.pediuSair[this.eu(C).id] !== undefined) { const c = partida.pediuSair[this.eu(C).id], cans = c < 55; soma(e, 'conf', cans ? 0 : -2.5); if (!cans) soma(e, 'torcida', -1); u.saiu = cans ? 1 : -1; }
    const gols = u.gols || 0; if (gols && e.usa.comemora && LOJA[e.usa.comemora]) { const t = LOJA[e.usa.comemora]; soma(e, 'torcida', .3 * gols + (t.torcida || 0) * .1); soma(e, 'fama', .1 * gols); }
    e.seg = Math.max(0, Math.round(e.seg + (gols * 900 + (u.nota >= 7.5 ? 1500 : 0)) * (1 + e.fama / 25)));
    this.capitaoEu(C); return r;
  },
  aceitarEu(C, i) { const e = prep(C.eu), r = antes.aceitarEu.call(this, C, i); if (r) { e.jogosClube = 0; e.cap = null; } return r; },
  // ---------- loja ----------
  precoLoja(C, k) { return Math.max(1, Math.round(LOJA[k].k * base())); },
  comprarLoja(C, k) {
    const e = prep(C.eu), x = LOJA[k]; if (!x) return 'Item desconhecido.'; if (e.loja[k] && x.cat !== 'visual') return 'Você já tem.'; const p = this.precoLoja(C, k); if (e.din < p) return `Faltam ${this.dinheiro(p - e.din)}.`;
    e.din -= p; e.loja[k] = 1; efeitoLoja(C, x); if (USA[x.cat]) e.usa[x.cat] = k; if (x.fama >= 3) this.noticia(C, x.ico, `${this.eu(C).nome} aparece com ${x.nome.toLowerCase()} e vira assunto na cidade.`, 'clube'); return null;
  },
  usarLoja(C, k) { const e = prep(C.eu), x = LOJA[k]; if (!x || !e.loja[k] || !USA[x.cat]) return false; e.usa[x.cat] = k; if (x.cabelo !== undefined) efeitoLoja(C, { cabelo: x.cabelo }); return true; },
  // ---------- patrocínio: dinheiro, presentes e propagandas ----------
  presenteEu(C) { // a marca manda um presente de vez em quando
    const e = prep(C.eu); if (!e.patro || e.patro.fim < C.temporada) return null; const r = this.rng(C, 'presente', C.data, ...(e.id && e.id !== 'eu_1' ? [e.id] : []));
    if (!r.chance(.08 + e.fama / 900)) return null; const v = Object.keys(LOJA).filter(k => !e.loja[k] && ['chuteira', 'estilo', 'tecnologia'].includes(LOJA[k].cat) && LOJA[k].k <= .4 + e.fama / 60); if (!v.length) return null;
    const k = r.item(v), x = LOJA[k]; e.loja[k] = 1; efeitoLoja(C, x); e.presentes.unshift({ k, marca: e.patro.marca, t: C.temporada, d: C.data }); e.presentes = e.presentes.slice(0, 10); e.novoPresente = k;
    this.noticia(C, '🎁', `A ${e.patro.marca} manda ${x.nome.toLowerCase()} para ${this.eu(C).nome}.`, 'clube'); return k;
  },
  propagandasEu(C) { const e = prep(C.eu), sal = Math.max(20, e.contrato ? e.contrato.sal : 20), tem = !!(e.patro && e.patro.fim >= C.temporada); return Object.entries(PROPS).map(([k, x]) => ({ k, ...x, v: Math.round(sal * x.din * (1 + e.fama / 40)), pode: e.fama >= (x.fama0 || 0) && (!x.patro || tem), motivo: e.fama < (x.fama0 || 0) ? `Precisa de fama ${x.fama0}` : x.patro && !tem ? 'Precisa de um patrocinador' : '' })); },
  fazerPropaganda(C, k) {
    const e = prep(C.eu), j = this.eu(C), p = this.propagandasEu(C).find(x => x.k === k), d = C.temporada * 1000 + C.data; if (!p) return { ok: false, msg: 'Propaganda desconhecida.' }; if (!p.pode) return { ok: false, msg: p.motivo };
    if (e.propD === d) return { ok: false, msg: 'Uma propaganda por data. Jogue e volte depois.' }; if (j.cond + p.cond < 40) return { ok: false, msg: 'Você está cansado demais para gravar.' };
    e.propD = d; e.propN = (e.propN || 0) + 1; e.din += p.v; soma(e, 'fama', p.fama * (1 - e.fama / 130)); if (p.torcida) soma(e, 'torcida', p.torcida); if (p.cond) soma(j, 'cond', p.cond, 30); e.seg = Math.round(e.seg + 400 * p.fama * (1 + e.fama / 20));
    const s = this.estiloDe(C, e.clube); let msg = `${p.ico} ${p.nome}: +${this.dinheiro(p.v)}.`; if ((s && s.rigido && e.propN >= 2) || e.propN >= 3.5) { soma(e, 'conf', -1); msg += ' O técnico reclamou: “Menos propaganda e mais treino.”'; } return { ok: true, msg };
  },
  // ---------- entrevista depois do jogo ----------
  entrevistaEu(C) {
    const e = prep(C.eu), u = e.ult; if (!u || e.entrevista === u.jogo) return null; const ganhou = (u.casa === e.clube ? u.pl[0] - u.pl[1] : u.pl[1] - u.pl[0]), r = this.rng(C, 'entrevista', u.jogo);
    const p = !u.jogou ? 'Você ficou fora hoje. Está chateado com o técnico?' : u.gols >= 2 ? `${u.gols} gols hoje! Dá para falar em seleção?` : u.gols ? 'Você marcou. O que passou pela cabeça na hora do gol?' : u.nota >= 7.5 ? 'Grande atuação. Você é o melhor do time hoje?' : ganhou < 0 ? 'Derrota dura. O que faltou?' : u.nota < 6 ? 'Não foi o seu melhor dia. A crítica incomoda?' : r.item(['Como está o clima no vestiário?', 'O que esperar do próximo jogo?']);
    return { p, ops: [['🙏 Humilde', 'O mérito é do grupo. Eu só faço a minha parte.', { conf: 1.5, torcida: .5 }], ['😎 Confiante', !u.jogou ? 'Quando eu entrar, vou mostrar.' : 'Eu sei do meu valor e quero mais.', { fama: 1, torcida: 1, conf: -.3 }], ['🔥 Polêmico', !u.jogou ? 'Eu merecia jogar. Todo mundo viu.' : ganhou < 0 ? 'Tem gente aqui que não está correndo.' : 'Quem duvidou de mim que engula.', { fama: 2.5, conf: -3, torcida: ganhou < 0 ? 2 : -.5 }]] };
  },
  responderEntrevistaEu(C, i) {
    const e = prep(C.eu), q = this.entrevistaEu(C), o = q && q.ops[i]; if (!o) return null; e.entrevista = e.ult.jogo; const x = o[2];
    if (x.conf) soma(e, 'conf', x.conf); if (x.torcida) soma(e, 'torcida', x.torcida); if (x.fama) soma(e, 'fama', x.fama * (1 - e.fama / 130)); e.seg = Math.round(e.seg + 300 * (x.fama || .3) * (1 + e.fama / 20));
    const h = `${this.eu(C).nome}: “${o[1]}”`; this.noticia(C, '🎙️', h, 'clube', 'Entrevista'); return h;
  },
  seguidoresEu(C) { const e = prep(C.eu); return Math.round(800 + e.fama * e.fama * 900 + e.torcida * 400 + e.seg); },
  avancar(C, op) { const r = antes.avancar.call(this, C, op); if (C.eu) this.cadaEu(C, e => { prep(e); const j = this.eu(C); if (!j) return; const L = e.loja;
    for (const k in L) { const x = LOJA[k], f = x ? uso(C, k) : 0; if (!f) continue; if (x.moral) j.moral = Math.max(j.moral, Math.round(45 + (x.moral - 45) * f)); if (x.cond) j.cond = Math.min(100, r1(j.cond + x.cond * f)); if (x.cura && j.lesao > 1 && this.rng(C, 'cura', C.data).chance(.35 * f)) j.lesao--; }
    this.presenteEu(C); if (e.propN) e.propN = Math.max(0, e.propN - .25); }); return r; },

  // ---------- várzea: o começo das duas carreiras ----------
  varzeaNova(C, quem, op) {
    const r = M.criarRng(M.hash(C.seed, 'varzea', quem)), v = VZ.slice(), meu = op && op.time ? op.time : v[0];
    for (let i = v.length - 1; i > 0; i--) { const k = r.int(i + 1); [v[i], v[k]] = [v[k], v[i]]; } C.varzea = { quem, seed: r.int(1e9), time: meu, rivais: v.filter(x => x[0] !== meu[0]).slice(0, 3), jogo: 0, res: [], notas: [], gols: 0, fim: false }; return C.varzea;
  },
  varzeaTime(C, w, i) { // o elenco de um time da várzea; o 0 é o seu
    const V = C.varzea, t = i ? V.rivais[i - 1] : V.time, r = M.criarRng(M.hash(V.seed, 'elenco', i)), nv = i ? 44 + i * 3 : 47, F = M.FORMACOES['4-4-2'].map(q => q[0]), pos = F.concat(['GOL', 'ZAG', 'LAT', 'MEI', 'MEI', 'ATA']);
    const js = pos.map((p, n) => { const j = D.criarJogador(`vz${i}_${n}`, p, nv + r.int(7) - 3, 18 + r.int(18), r, 'Brasil'); j.num = n + 1; return j; });
    return { id: 'vz_' + i, nome: t[0], sigla: t[1], cor: t[2], cor2: t[3], capacidade: 400, jogadores: js };
  },
  varzeaCfg(C) {
    const V = C.varzea, i = V.jogo + 1, a = this.varzeaTime(C, 0, 0), b = this.varzeaTime(C, 0, i), casa = i !== 2, f = '4-4-2', lado = (t, ia) => ({ time: t, formacao: f, titulares: null, ia }), cfg = { seed: M.hash(V.seed, 'jogo', i), regras: { maxSubs: 5, desempate: false, classico: i === 3 }, clima: 'terra', arbitro: { nome: VZ_APITO[M.hash(V.seed, i) % VZ_APITO.length], rigor: .35, pen: .4, estilo: 'Deixa o jogo correr' }, gramado: 1, publico: .55, semSurpresas: false, temp: 29, var: false, comp: 'pre', visita: .3, apoioFora: .3, importancia: i === 3 ? .4 : .15, quente: 0, tv: { f: 0, cameras: 1, canais: [] }, varzea: true };
    if (V.quem === 'eu') { const j = JSON.parse(JSON.stringify(this.eu(C))); Object.assign(j, { cond: 100, lesao: 0, suspenso: 0, moral: 80 }); const k = a.jogadores.findIndex(x => x.pos === j.pos); a.jogadores[k] = j; const tit = M.escalar(a, f); if (!tit.includes(j.id)) { const q = M.FORMACOES[f].findIndex(x => x[0] === j.pos); tit[q >= 0 ? q : 10] = j.id; } a.titulares = tit; }
    const A = lado(a, V.quem === 'eu'), B = lado(b, true); if (a.titulares) A.titulares = a.titulares, delete a.titulares; cfg.casa = casa ? A : B; cfg.fora = casa ? B : A; cfg.meuLado = casa ? 'CASA' : 'FORA'; if (V.quem === 'eu') cfg.eu = { L: cfg.meuLado, id: this.eu(C).id, s: 'titular' }; return cfg;
  },
  varzeaFim(C, p) { // guarda o jogo; no terceiro, os olheiros dão o veredito
    const V = C.varzea, cfg = p.cfg, L = cfg.meuLado, O = L === 'CASA' ? 'FORA' : 'CASA', g = p.placar[L], s = p.placar[O]; V.res.push([g, s]); V.jogo++;
    if (V.quem === 'eu') { const id = this.eu(C).id, R = M.resumo(p), q = R.jogadores[id] || {}, n = p.notas && p.notas[id] !== undefined ? p.notas[id] : q.nota || 6; V.notas.push(r1(n)); V.gols += p.eventos.filter(e => e.tipo === 'GOL' && e.autor === id).length; }
    if (V.jogo < 3) return null; return this.varzeaVeredito(C);
  },
  ofertasVarzea(C) { // depois da várzea, os clubes escolhem você: quanto melhor foi, maiores os clubes que ligam
    const V = C.varzea, e = C.eu; if (!V || V.quem !== 'eu' || !e) return []; if (V.ofertas) return V.ofertas; const j = this.eu(C), b = V.bonus || 0, lim2 = 8 + b * 1.9, r = M.criarRng(M.hash(V.seed, 'ofertas'));
    const sel = (D.SELECOES || []).find(s => s.id === (e.sel && e.sel.id)), pais = sel ? sel.nome : 'Brasil', ok = t => t.jogadores.length && !t.selecao && !D.LIGAS[t.div].convidados && !this.reserva(t) && this.exige(t) <= lim2;
    let v = C.times.filter(t => ok(t) && D.LIGAS[t.div].pais === pais); if (v.length < 3) v = C.times.filter(t => ok(t) && D.LIGAS[t.div].pais === 'Brasil'); if (v.length < 3) v = C.times.filter(ok);
    v.sort((a, b2) => this.nivel(b2) - this.nivel(a)); const topo = v.slice(0, Math.max(4, Math.round(v.length * (b >= 10 ? .25 : b >= 5 ? .5 : 1)))), n = b >= 10 ? 4 : b >= 4 ? 3 : 2, out = [];
    for (let k = 0; k < 60 && out.length < n && topo.length; k++) { const t = r.item(topo); if (out.some(o => o.clube === t.id) || t.id === e.clube && out.length) continue; const dif = M.geral(j) - this.nivel(t), sal = Math.round(this.salarioEu(C, j, t) * r.entre(.95, 1.2)); out.push({ clube: t.id, sal, anos: 2 + r.int(2), papel: dif >= 0 ? 'Titular' : dif >= -3 ? 'Disputa por vaga' : 'Aposta para o futuro', luvas: Math.round(sal * r.entre(.1, .3)), vence: C.data + 30, pediu: 0, olheiro: r.item(['viu os seus gols', 'gostou da sua raça', 'anotou a sua nota', 'ficou de olho no clássico', 'falou com o seu treinador da várzea']) }); }
    out.sort((a, b2) => this.nivel(this.time(C, b2.clube)) - this.nivel(this.time(C, a.clube))); return V.ofertas = out;
  },
  escolherVarzea(C, i) { // assina com o clube escolhido entre os que fizeram proposta
    const V = C.varzea, e = C.eu, p = V && V.ofertas && V.ofertas[i]; if (!p) return null; if (p.clube === e.clube) { e.contrato = { sal: p.sal, fim: C.temporada + p.anos - 1 }; e.din += p.luvas; V.escolheu = p.clube; this.metasEu(C); return this.meuClube(C); }
    e.propostas = [p]; e.semClube = true; const t = this.aceitarEu(C, 0); e.apresenta = null; e.semClube = false; if (t) { V.escolheu = t.id; e.jogosClube = 0; } return t;
  },
  varzeaVeredito(C, pulou) {
    const V = C.varzea, vit = V.res.filter(([a, b]) => a > b).length, emp = V.res.filter(([a, b]) => a === b).length, saldo = V.res.reduce((s, [a, b]) => s + a - b, 0), media = V.notas.length ? V.notas.reduce((s, x) => s + x, 0) / V.notas.length : 6;
    const pts = pulou ? 0 : vit * 3 + emp, campeao = !pulou && pts >= 7; let bonus = 0, txt;
    if (V.quem === 'eu') { const e = prep(C.eu); bonus = pulou ? 0 : Math.round(lim((media - 6) * 6 + vit * 2 + V.gols * 1.2 + (campeao ? 3 : 0), 0, 18)); e.rep = Math.max(this.moralEu(C), 12 + bonus); soma(e, 'fama', bonus * .3); soma(e, 'conf', bonus * .6); this.xpEu(C, 30 + bonus * 6);
      if (!pulou && !V.livre && media >= 6.8 && this.gerarPropostas) { try { this.gerarPropostas(C); } catch (x) { /* sem propostas agora */ } }
      txt = pulou ? 'Você pulou a várzea.' : bonus >= 10 ? 'Os olheiros saíram impressionados. Clubes já ligaram para o seu empresário.' : bonus >= 5 ? 'Os olheiros anotaram o seu nome.' : 'Os olheiros esperavam mais. Vai ter que mostrar no clube.';
      if (!pulou) this.noticia(C, '🏟️', `${this.eu(C).nome} deixa a várzea com média ${String(r1(media)).replace('.', ',')} e ${V.gols} gol${V.gols === 1 ? '' : 's'}.`, 'clube', 'Várzea'); }
    else { const h = C.humanos[0]; bonus = pulou ? 0 : Math.round(lim(vit * 3 + emp + saldo * .5 + (campeao ? 3 : 0), vit ? 2 : 0, 14)); h.rep = Math.min(100, (h.rep === undefined ? this.MORAL_INICIAL : h.rep) + bonus);
      txt = pulou ? 'Você pulou a várzea.' : bonus >= 9 ? 'O bairro inteiro fala do novo professor. Os clubes ouviram falar.' : bonus >= 4 ? 'Trabalho bem feito. Sua moral subiu.' : 'Foi difícil, mas valeu a experiência.';
      if (!pulou) this.noticia(C, '🏟️', `${h.nome} começa a carreira depois de ${vit} vitória${vit === 1 ? '' : 's'} na várzea com o ${V.time[0]}.`, 'clube', 'Várzea'); }
    V.fim = true; V.bonus = bonus; V.campeao = campeao ? 1 : 0; V.media = r1(media); V.txt = txt; return { bonus, campeao, media: r1(media), vit, emp, txt };
  }
});
raiz.WFM.CRAQUE = { LOJA, CATS, PROPS, DICAS, ESTILO_TEC, VZ };
})(typeof window !== 'undefined' ? window : globalThis);
