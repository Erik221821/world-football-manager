/* Carreira: Séries A a D, copa, mercado, base, estádio, finanças, diretoria e saves. Sem tela.
   Tudo é sorteado com a semente da carreira: o mesmo save segue sempre o mesmo caminho. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Disputa } = raiz.WFM, E = raiz.WFM.ECONOMIA, KC = raiz.WFM.COMPETICOES;
const IDX = new WeakMap(); // índice jogador -> clube, refeito sempre que alguém muda de time
const clubeBasico = { gramado: 1, conforto: 1, ct: 1, base: 1 };
const soma = v => v.reduce((a, b) => a + b, 0);
const arred = v => { const p = v >= 10000 ? 500 : v >= 1000 ? 50 : v >= 100 ? 10 : 5; return Math.max(5, Math.round(v / p) * p); };
const embaralhar = (v, rng) => { v = v.slice(); for (let i = v.length - 1; i > 0; i--) { const k = rng.int(i + 1); [v[i], v[k]] = [v[k], v[i]]; } return v; };

function rodadasLiga(ids, rng, curta) { // método do círculo
  const v = embaralhar(ids, rng), n = v.length, turno = [];
  for (let r = 0; r < n - 1; r++) {
    const j = [];
    for (let i = 0; i < n / 2; i++) { const a = v[i], b = v[n - 1 - i]; j.push((i === 0 ? r % 2 : i % 2) ? [b, a] : [a, b]); }
    turno.push(j); v.splice(1, 0, v.pop());
  }
  return curta ? turno : turno.concat(turno.map(r => r.map(([a, b]) => [b, a])));
}

const CAMPOS = ['id', 'num', 'nome', 'pos', 'pers', 'idade', 'tend', 'moral', 'cond', 'forma', 'pele', 'cabelo', 'suspenso', 'lesao', 'amarelos', 'notas', 'jogos', 'pot'];
const NV = D.NIVEL_DIV; // nível médio de cada liga
const TI = new WeakMap(); // índice de clubes por id
const K = {
  DIV: D.DIVISOES, LIGAS: D.LIGAS, rodadasLiga,
  nomeDiv: d => D.LIGAS[d] ? D.LIGAS[d].nome : 'Série ' + D.DIVISOES[d],
  divs: C => D.DIVISOES.slice(0, 1 + Math.max(-1, ...C.times.map(t => D.LIGAS[t.div].convidados ? -1 : t.div))), // carreiras antigas têm só as quatro séries do Brasil; clubes convidados não têm liga
  comJogos: C => C.ligas.map((l, i) => l.length ? i : -1).filter(i => i >= 0), // ligas com campeonato nesta carreira
  reserva: t => /^Jong |\bB$|\bII$/.test(t.nome) && !t.criado, // time reserva não sobe para a liga do time principal
  sobeDe: (C, d) => { const l = D.LIGAS[d]; return l && l.sobe !== undefined && C.ligas[l.sobe] && C.ligas[l.sobe].length ? { para: l.sobe, n: l.sobem } : null; },
  desceDe: (C, d) => { const l = D.LIGAS[d]; return l && l.desce !== undefined && C.ligas[l.desce] && C.ligas[l.desce].length ? { para: l.desce, n: l.caem } : null; },
  // ---------- criação ----------
  nova(o) { // o = { nome, seed, humanos:[{nome, clube, novo?}], idaVolta, golFora, curta }
    const C = { tipo: 'wfm-carreira', versao: 2, nome: o.nome || 'Minha carreira', seed: o.seed >>> 0, temporada: 0, curta: !!o.curta, copaCfg: { idaVolta: o.idaVolta !== false, golFora: !!o.golFora },
      humanos: o.humanos.map(h => ({ nome: h.nome, clube: h.clube, conf: 60, jogos: 0, meta: null, ofertas: null, convites: [], historico: [] })),
      times: D.criarTimes(2026), taticas: {}, livres: [], propostas: [], negociacoes: {}, noticias: [], conquistas: [], campeoes: [], recordes: {}, emAndamento: null, prox: 1 };
    C.times.forEach(t => { this.prepararTime(t); C.taticas[t.id] = this.taticaPadrao(t); });
    o.humanos.forEach(h => { if (h.novo) this.fundar(C, h.clube, h.novo); });
    return this.novaTemporada(C);
  },
  prepararTime(t) {
      const d = t.div, n = d > 16 ? 3 : d > 3 ? 4 : 4 - d; Object.assign(t, { rel: Math.round(this.nivel(t) - D.NIVEL_DIV[d]), caixa: E.caixaInicial[d], infra: { gramado: n, conforto: n, ct: n, base: n }, obras: [], ingresso: 0, base: [], fin: {}, torcida: Math.round(E.torcida[d] * (.8 + (t.capacidade % 7) * .07)) });
      t.caixa = arred(t.caixa * this.porte(t));
  },
  taticaPadrao: t => ({ formacao: t.formacao, titulares: null, tatica: { ...M.TATICA_PADRAO } }),
  fundar(C, id, n) { // clube criado pelo jogador ocupa uma vaga da Série D
    const t = this.time(C, id); Object.assign(t, { nome: n.nome, sigla: n.sigla, cor: n.cor, cor2: n.cor2, estadio: n.estadio, criado: true, infra: { ...clubeBasico }, capacidade: 3000 });
    const r = M.criarRng(M.hash(C.seed, id, 'fundar')); t.jogadores.forEach(j => { if (j.idade > 30) j.idade -= 8; j.nome = D.criarJogador('x', j.pos, 50, 20, r, 'Brasil').nome; }); // clube novo, gente nova
  },
  time(C, id) { let m = TI.get(C.times); if (!m || m.size !== C.times.length) TI.set(C.times, m = new Map(C.times.map(t => [t.id, t]))); return m.get(id) || (C.selecoes ? C.selecoes.find(t => t.id === id) : undefined); },
  indice(C) { let m = IDX.get(C); if (!m) { m = new Map(); C.times.forEach(t => { t.jogadores.forEach(j => m.set(j.id, { j, t })); t.base.forEach(j => m.set(j.id, { j, t, base: true })); }); C.livres.forEach(j => m.set(j.id, { j, t: null })); (C.selecoes || []).forEach(t => t.jogadores.forEach(j => m.set(j.id, { j, t, base: true }))); IDX.set(C, m); } return m; },
  mudou: C => IDX.delete(C),
  jogador(C, id) { const x = this.indice(C).get(id); return x ? x.j : null; },
  clubeDe(C, id) { const x = this.indice(C).get(id); return x ? x.t : null; },
  nomeJ(C, id) { const j = this.jogador(C, id); return j ? j.nome : 'Ex-jogador'; },
  humano: (C, id) => id ? C.humanos.find(h => h.clube === id || h.selecao === id) : undefined,
  nivel: t => { const v = t.jogadores.map(M.geral).sort((a, b) => b - a).slice(0, 14); return soma(v) / Math.max(1, v.length); },
  novoId(C) { return 'novo_' + C.prox++; },
  rng(C, ...x) { return M.criarRng(M.hash(C.seed, C.temporada, ...x)); },

  // ---------- temporada ----------
  novaTemporada(C) {
    C.temporada++; C.data = 0; C.fim = false;
    const rng = this.rng(C, 'temporada');
    if (C.mov) { C.mov.forEach(m => { this.time(C, m.id).div = m.para; }); C.mov = null; C.selecoes = C.cm = null; this.virada(C, rng); } this.completarMundo(C); this.limparVida(C);
    C.humanos.forEach(h => h.sub = { v: 0, e: 0, d: 0, gp: 0, gc: 0, ult: [] });
    C.times.forEach(t => { t.base.forEach(j => j.gb = 0); t.fin = {}; if (!this.humano(C, t.id)) { t.caixa = E.caixaInicial[t.div]; t.obras = []; } t.jogadores.forEach(j => Object.assign(j, { cond: 100, moral: 70, forma: 50, suspenso: 0, lesao: 0, amarelos: 0, notas: [], jogos: 0 })); });
    const joias = (C.livres || []).filter(j => j.joia && ++j.idade <= 21); C.livres = Array.from({ length: 48 }, (_, i) => D.criarJogador(this.novoId(C), ['GOL', 'ZAG', 'LAT', 'MEI', 'MEI', 'ATA'][i % 6], 50 + rng.int(i % 4 ? 22 : 29), 19 + rng.int(17), rng)).concat(joias); C.propostas = []; C.negociacoes = {}; this.mudou(C);
    C.ligas = this.divs(C).map((d, k) => D.LIGAS[k].convidados ? [] : rodadasLiga(C.times.filter(t => t.div === k).map(t => t.id), rng, C.curta).map((r, i) => r.map(([casa, fora], n) => ({ id: `T${C.temporada}${d}${i + 1}-${n + 1}`, comp: 'liga', div: k, rodada: i + 1, casa, fora, res: null }))));
    // copa: os 32 de menor força disputam a 1ª fase; os outros 48 entram na 2ª
    const ordem = C.times.filter(t => t.div < 4).sort((a, b) => b.div - a.div || this.nivel(a) - this.nivel(b) || (a.id < b.id ? -1 : 1)).map(t => t.id);
    C.calendario = null; C.copa = []; C.copaEspera = ordem.slice(32); this.criarFase(C, embaralhar(ordem.slice(0, 32), rng));
    C.mundial = C.classif = C.pre = C.calendario = null; this.montarCopas(C, rng); this.montarCalendario(C); C.vencedores = null;
    C.artilharia = {}; this.divs(C).concat(this.listaComps(C)).forEach(d => C.artilharia[d] = {}); this.montarPre(C);
    C.humanos.forEach(h => { if (h.clube) { this.definirMeta(C, h); this.safra(C, this.time(C, h.clube), rng); } });
    this.noticia(C, '📅', `Começa a temporada ${this.ano(C)}: ${C.times.length} clubes, ${C.ligas.length} ligas e ${this.listaComps(C).length} copas${C.cm ? '. É ano de Copa do Mundo!' : C.mdc ? '. É ano de Mundial de Clubes!' : '.'} A janela de transferências está aberta.`, 'geral');
    return C;
  },
  virada(C, rng) { // idade, aposentadorias, evolução e renovação dos elencos
    this.evoluir(C, .5, 'fim'); const param = C.aposentam ? new Set(C.aposentam) : null; // quem anunciou a aposentadoria no fim da temporada
    C.times.forEach(t => {
      const hum = this.humano(C, t.id), alvo = D.NIVEL_DIV[t.div] + M.clamp(t.rel || 0, -9, 9);
      t.jogadores.forEach(j => j.idade++); t.base.forEach(j => j.idade++);
      const saem = t.jogadores.filter(j => param ? param.has(j.id) : j.idade >= 39 || (j.idade >= 35 && rng.chance(.35)));
      saem.forEach(j => { t.jogadores.splice(t.jogadores.indexOf(j), 1); if (hum) this.noticia(C, '👋', `${j.nome} se aposenta aos ${j.idade} anos.`); else t.jogadores.push(this.reposicao(C, t, j.pos, alvo - 2, rng)); });
      t.base.filter(j => j.idade > 20).forEach(j => { t.base.splice(t.base.indexOf(j), 1); if (hum) { if (t.jogadores.length < E.elencoMax && this.autoriza(C, t, j).ok) { this.numerar(t, j); t.jogadores.push(j); if (this.apresentar) this.apresentar(C, { j: j.id, t: t.id, base: 1 }); this.noticia(C, '🌱', `${j.nome} passou da idade da base e subiu, com a autorização do auxiliar.`); } else { C.livres.push(j); this.noticia(C, '👋', `${j.nome} passou da idade da base e foi liberado: o auxiliar não autorizou a subida.`); } } });
      if (hum) this.completar(C, t, rng);
      else { // clubes do computador se reforçam até o nível da série em que estão
        const dif = M.clamp((alvo - this.nivel(t)) * .6, -3, 3), n = Math.round(dif);
        if (n) t.jogadores.forEach(j => { for (const a of D.PRINCIPAIS[j.pos]) j.attr[a] = M.clamp(j.attr[a] + n, 12, 95); j.pot = Math.max(j.pot, M.geral(j)); });
      }
    }); this.mudou(C);
  },
  evoluir(C, f, chave) {
    const rng = this.rng(C, 'evolucao', chave), total = C.calendario ? C.calendario.length : 40;
    const muda = (j, v) => { const pts = Math.floor(Math.abs(v)) + (rng.chance(Math.abs(v) % 1) ? 1 : 0); if (pts) for (const a of D.PRINCIPAIS[j.pos]) j.attr[a] = M.clamp(j.attr[a] + Math.sign(v) * pts, 12, 95); };
    const meus = new Set(C.humanos.map(h => h.clube)); C.times.forEach(t => {
      const ct = 1 + (t.infra.ct - 1) * .12;
      for (const j of t.jogadores) {
        const g = M.geral(j), joga = (.5 + Math.min(1, j.jogos / (total * .5)) * .8) ; // nos times dos técnicos, quem cresce cresce a cada data e a cada jogo (evolucao.js): aqui só cai quem já passou da idade
        if (j.idade <= 25 && g < j.pot && !meus.has(t.id)) muda(j, Math.min(j.pot - g, (1.2 + rng() * 3) * joga * ct * f)); else if (j.idade >= 31) muda(j, -(.4 + rng() * 1.6 + Math.max(0, j.idade - 33) * .5) * f / ct * (meus.has(t.id) && j.plano && j.plano.k === 'corpo' ? .45 : 1));
      }
      if (!meus.has(t.id)) for (const j of t.base) { const g = M.geral(j); if (g < j.pot) muda(j, Math.min(j.pot - g, (1.5 + rng() * 3) * (1 + t.infra.base * .1) * f)); }
    });
  },
  reposicao(C, t, pos, nivel, rng) { const j = D.criarJogador(this.novoId(C), pos, Math.round(nivel + rng.entre(-2, 2)), 19 + rng.int(8), rng, t.pais); this.numerar(t, j); return j; },
  numerar(t, j) { const us = new Set(t.jogadores.map(x => x.num)); if (!j.num || us.has(j.num)) { let n = 2; while (us.has(n)) n++; j.num = n; } },
  completar(C, t, rng) { // elenco nunca fica sem condições de jogar
    const min = { GOL: 2, ZAG: 4, LAT: 3, MEI: 5, ATA: 3 };
    for (const p in min) while (t.jogadores.filter(j => j.pos === p).length < min[p]) { const j = this.reposicao(C, t, p, D.NIVEL_DIV[t.div] - 6, rng); t.jogadores.push(j); this.noticia(C, '🌱', `${j.nome} (${p}) sobe às pressas para completar o elenco do ${t.nome}.`); }
    while (t.jogadores.length < E.elencoMin) t.jogadores.push(this.reposicao(C, t, 'MEI', D.NIVEL_DIV[t.div] - 6, rng));
  },
  garoto(C, t, rng) { // um garoto comum da base; promessa, joia e geracional saem de safra.js
    const j = D.criarJogador(this.novoId(C), t.base.some(j => j.pos === 'GOL') ? rng.item(['GOL', 'ZAG', 'ZAG', 'LAT', 'LAT', 'MEI', 'MEI', 'MEI', 'ATA', 'ATA']) : 'GOL', Math.round(Math.min(this.nivel(t) - 16, 40 + (this.nivel(t) - 16) * .28)) + t.infra.base + rng.int(6), 15 + rng.int(5), rng, t.pais); j.gb = 0; j.attr = this.maturar(j);
    j.pot = Math.min(93, M.geral(j) + 5 + rng.int(8 + t.infra.base * 4)); return j;
  },
  safra(C, t, rng) { // garotos novos na base; tetoSafra: limite da virada de temporada (safra.js)
    const n = 3 + t.infra.base + (t.base.length ? 0 : 5); for (let i = 0; i < n && t.base.length < (this.tetoSafra || 18); i++) t.base.push(this.garoto(C, t, rng)); this.mudou(C);
  },
  autoriza: () => ({ ok: true, txt: '' }), // a regra de verdade está em vestiario.js
  maturar(j) { if (j.idade >= 18) for (const a of D.PRINCIPAIS[j.pos]) j.attr[a] = Math.min(92, j.attr[a] + Math.round((j.idade - 17) * 1.5)); return j.attr; }, // quem é mais velho na base está mais pronto
  criarFase(C, ids, comp) {
    comp = comp || 'copa'; const T = C[comp], f = T.length, nome = KC[comp].fases[f], pernas = (KC[comp].doisJogos || []).includes(f) && (!C.calendario || C.calendario.some(c => c.comp !== 'liga' && this.partes(c).some(p => p.comp === comp && p.i === f && p.perna === 1))) ? 2 : 1, conf = []; // só há volta se o calendário tiver a data
    for (let i = 0; i < ids.length; i += 2) {
      let a = ids[i], b = ids[i + 1]; if (NV[this.time(C, a).div] > NV[this.time(C, b).div]) [a, b] = [b, a]; // o menor joga em casa
      const jogos = []; for (let p = 0; p < pernas; p++) jogos.push({ id: `T${C.temporada}${comp === 'copa' ? 'K' : comp === 'mundial' ? 'M' : comp + 'f'}${f + 1}-${i / 2 + 1}-${p + 1}`, comp, fase: f, perna: p, pernas, conf: i / 2, casa: p ? b : a, fora: p ? a : b, res: null });
      conf.push({ a, b, jogos, vencedor: null });
    }
    T.push({ nome, conf });
  },

  // ---------- calendário e jogos ----------
  jogosDaData(C, d, div) {
    const c = C.calendario[d === undefined ? C.data : d]; if (!c) return [];
    if (c.comp === 'liga') return div === undefined ? C.ligas.flatMap(l => l[c.i] || []) : C.ligas[div][c.i] || [];
    return this.partes(c).flatMap(p => this.jogosDaParte(C, p));
  },
  nomeData(C, d) {
    const c = C.calendario[d === undefined ? C.data : d]; if (!c) return 'Fim de temporada';
    if (c.comp === 'liga') return `Rodada ${c.i + 1}`; if (this.partes(c)[0].comp === 'pre') return `Pré-temporada, amistoso ${this.partes(c)[0].rodada + 1}`; const ps = this.partes(c), eu = this.jogosDaData(C, d).find(j => C.humanos.some(h => [j.casa, j.fora].some(x => x && (x === h.clube || x === h.selecao)))); if (eu) return this.nomeJogo(C, eu);
    if (ps.length === 1) { const p = ps[0]; return `${KC[p.comp].nome}, ${KC[p.comp].fases[p.i]}${p.rodada !== undefined ? `, rodada ${p.rodada + 1}` : ''}`; }
    return ps.some(p => p.comp === 'copa') ? 'Copas nacionais' : KC[ps[0].comp].nacional ? 'Copas de outros países' : 'Copas continentais';
  },
  nomeJogo(C, j) { if (j.comp === 'pre') return `Pré-temporada, amistoso ${j.rodada}`; if (j.comp === 'liga') return `${this.nomeDiv(j.div)}, rodada ${j.rodada}`; const f = C[j.comp] && C[j.comp][j.fase]; return `${KC[j.comp].nome}, ${j.rodada ? `${f && f.grupos.length > 1 ? f.grupos[j.grupo].nome.replace('Grupo', 'grupo') : KC[j.comp].fases[0]}, rodada ${j.rodada}` : KC[j.comp].fases[j.fase] + (j.pernas === 2 ? (j.perna ? ' (volta)' : ' (ida)') : '')}`; },
  publico(C, jogo) {
    const t = this.time(C, jogo.casa), v = this.time(C, jogo.fora), rng = M.criarRng(M.hash(C.seed, jogo.id, 'publico')); if (t.selecao) { const taxa = .86 + rng() * .14; return { pessoas: Math.round(t.capacidade * taxa), taxa, renda: 0 }; } const hu = this.humano(C, t.id), preco = [.72, 1, 1.4][t.ingresso + 1], procura = [1.25, 1, .7][t.ingresso + 1];
    const forma = t.jogadores.slice(0, 11).reduce((s, j) => s + j.moral, 0) / 11;
    let p = t.torcida * procura * (.7 + forma / 230) * (1 + t.infra.conforto * .05) * (.85 + rng() * .3); if (t.rival === v.id) p *= 1.35; if (NV[v.div] > NV[t.div]) p *= 1.3; if (jogo.comp !== 'liga') p *= 1 + jogo.fase * .06; if (hu) p *= .82 + this.fe(hu) / 330;
    const pessoas = Math.round(Math.min(t.capacidade, p)); return { pessoas, taxa: pessoas / t.capacidade, renda: Math.round(pessoas * E.ingresso[t.div] * preco * (1 + (t.infra.conforto - 1) * .06)) };
  },
  config(C, jogo, op) {
    const R = KC[jogo.comp], copa = jogo.comp !== 'liga', rng = M.criarRng(M.hash(C.seed, jogo.id, 'ambiente')), casa = this.time(C, jogo.casa), pub = this.publico(C, jogo);
    const enxuto = t => ({ id: t.id, nome: t.nome, sigla: t.sigla, cor: t.cor, cor2: t.cor2, capacidade: t.capacidade, jogadores: t.jogadores });
    const lado = id => { const t = C.taticas[id], h = this.humano(C, id), L = JSON.parse(JSON.stringify({ time: enxuto(this.time(C, id)), formacao: t.formacao, titulares: h ? t.titulares : null, tatica: h ? t.tatica : undefined, ia: !h })); if (h && h.vendido && h.vendido.jogo === jogo.id) L.time.jogadores.forEach(j => { for (const a in j.attr) j.attr[a] = Math.round(j.attr[a] * .84); }); return L; }; // partida vendida: o time entra sem vontade
    const regras = { maxSubs: R.maxSubs, desempate: false, classico: casa.rival === jogo.fora };
    if (R.neutro) regras.neutro = true;
    if (copa && !jogo.rodada) {
      const conf = C[jogo.comp][jogo.fase].conf[jogo.conf], fin = jogo.fase === R.fases.length - 1, ultimo = jogo.perna === jogo.pernas - 1;
      Object.assign(regras, { desempate: ultimo, prorrogacao: R.prorrogacao, penaltis: R.penaltis, serie: R.serie, decisivo: fin, neutro: fin || !!R.neutro });
      if (ultimo && jogo.pernas === 2) { const i = conf.jogos[0].res; regras.agregado = { CASA: i.placar.FORA, FORA: i.placar.CASA }; regras.golFora = jogo.comp === 'copa' && C.copaCfg.golFora; }
    }
    return { seed: M.hash(C.seed, jogo.id), casa: lado(jogo.casa), fora: lado(jogo.fora), regras, clima: D.sortearClima(rng), arbitro: rng.item(D.ARBITROS), gramado: casa.infra.gramado, publico: pub.taxa, semSurpresas: !!(op && op.semSurpresas) };
  },
  registrar(C, jogo, partida, disputa) {
    if (jogo.res) return jogo.res;
    const R = M.resumo(partida), venc = disputa ? disputa.vencedor : partida.vencedor, art = C.artilharia[jogo.comp === 'liga' ? this.DIV[jogo.div] : jogo.comp], hum = this.humano(C, jogo.casa) || this.humano(C, jogo.fora);
    jogo.res = { placar: { ...partida.placar }, pen: disputa ? { ...disputa.placar } : null, vencedor: venc };
    if (hum && !this.time(C, jogo.casa).selecao) { const pub = this.publico(C, jogo); jogo.res.publico = pub.pessoas; if (this.humano(C, jogo.casa)) this.lancar(this.time(C, jogo.casa), 'Bilheteria', pub.renda); }
    for (const L of ['CASA', 'FORA']) {
      const t = this.time(C, jogo[L.toLowerCase()]), saldo = (partida.placar.CASA - partida.placar.FORA) * (L === 'CASA' ? 1 : -1);
      for (const j of t.jogadores) {
        if (j.suspenso > 0) j.suspenso--; if (j.lesao > 0) j.lesao--;
        const e = partida.estado[j.id], r = R.jogadores[j.id];
        if (e) { j.cond = e.cond; j.moral = M.clamp(Math.round(e.moral * .7 + 70 * .3 + Math.sign(saldo) * 4), 20, 100); j.jogos++; } else j.moral = M.clamp(j.moral - 1, 40, 100);
        if (r) {
          j.notas = j.notas.concat(r.nota).slice(-5); j.forma = Math.round(M.clamp(50 + (soma(j.notas) / j.notas.length - 6.4) * 22, 0, 100));
          if (r.gols) art[j.id] = (art[j.id] || 0) + r.gols;
          if (r.vermelho) j.suspenso = 1; else if (r.amarelo && ++j.amarelos >= KC[jogo.comp].amarelosSuspensao) { j.amarelos = 0; j.suspenso = 1; }
        }
      }
    }
    for (const e of partida.eventos) if (e.tipo === 'LESAO' && e.jogos) { const j = this.jogador(C, e.autor); if (j) { j.lesao = e.jogos; if (M.geral(j) >= 82 && e.jogos > 2 || hum) this.noticia(C, '🩹', `${j.nome} (${(this.clubeDe(C, j.id) || {}).nome}) se machuca e para por ${e.jogos} ${e.jogos > 1 ? 'jogos' : 'jogo'}.`, 'jogos'); } }
    if (jogo.comp !== 'liga' && !jogo.rodada && jogo.perna === jogo.pernas - 1) C[jogo.comp][jogo.fase].conf[jogo.conf].vencedor = venc === 'CASA' ? jogo.casa : jogo.fora;
    for (const L of ['CASA', 'FORA']) { const h = this.humano(C, jogo[L.toLowerCase()]); if (h) this.avaliarJogo(C, h, jogo, L); }
    if (hum || (jogo.comp !== 'liga' && !KC[jogo.comp].nacional && jogo.fase === KC[jogo.comp].fases.length - 1)) this.manchete(C, jogo, R, partida, disputa);
    return jogo.res;
  },
  simularJogo(C, jogo, op) {
    const p = M.simular(this.config(C, jogo, op), []), d = p.precisaPenaltis ? Disputa.daPartida(p, p.cfg.regras.serie).simularAteFim() : null;
    this.registrar(C, jogo, p, d); return p;
  },
  simularRapido(C, jogo) { // ligas menores de fora, longe dos técnicos: placar por força, sem lance a lance
    const rng = M.criarRng(M.hash(C.seed, jogo.id, 'rapido')), a = this.time(C, jogo.casa), b = this.time(C, jogo.fora), d = this.nivel(a) - this.nivel(b) + 2, gols = l => { let n = 0, p = Math.exp(-l), s = p, u = rng(); while (u > s && n < 8) { n++; p *= l / n; s += p; } return n; }, x = gols(M.clamp(1.3 + d * .085, .3, 4)), y = gols(M.clamp(1.3 - d * .085, .3, 4)), art = C.artilharia[this.DIV[jogo.div]];
    jogo.res = { placar: { CASA: x, FORA: y }, pen: null, vencedor: x > y ? 'CASA' : y > x ? 'FORA' : null };
    [[a, x, x - y], [b, y, y - x]].forEach(([t, g, s]) => { const v = t.jogadores.filter(j => !j.lesao && !j.suspenso).sort((p, q) => M.geral(q) - M.geral(p)).slice(0, 14); v.forEach(j => { j.jogos++; j.moral = M.clamp(j.moral + Math.sign(s) * 2, 40, 95); }); t.jogadores.forEach(j => { if (j.lesao > 0) j.lesao--; if (j.suspenso > 0) j.suspenso--; }); for (let i = 0; i < g; i++) { const j = rng.peso(v, j => ({ GOL: .002, ZAG: .5, LAT: .5, MEI: 2, ATA: 5.5 })[j.pos] * Math.pow(M.geral(j) / 60, 6)); art[j.id] = (art[j.id] || 0) + 1; } });
    return jogo.res;
  },
  jogarDaData(C, j, op) { if (j.res) return; if (j.comp === 'liga' && j.div > 16 && !(C.eus || (C.eu ? [C.eu] : [])).some(e => e.div === j.div) && !C.humanos.some(h => h.clube && this.time(C, h.clube).div === j.div)) this.simularRapido(C, j); else this.simularJogo(C, j, op); },
  avancarFatiado(C, op, fim) { // o mesmo que avancar, mas simula os jogos do dia em pedaços para a tela não travar
    const c = C.calendario[C.data]; if (!c || C.fim) return fim(this.avancar(C, op));
    const v = this.jogosDaData(C).filter(j => !j.res); let i = 0;
    const passo = () => { const t = performance.now(); while (i < v.length && performance.now() - t < 12) this.jogarDaData(C, v[i++], op); if (i < v.length) return setTimeout(passo, 0); fim(this.avancar(C, op)); };
    passo();
  },
  avancar(C, op) { // simula o que falta na data e passa para a próxima
    const c = C.calendario[C.data]; if (!c || C.fim) return null;
    this.jogosDaData(C).forEach(j => this.jogarDaData(C, j, op));
    if (c.comp !== 'liga') { this.partes(c).forEach(p => this.fecharParte(C, p)); this.intercontinental(C); }
    if (!C.soCopa) { if (c.comp === 'liga') C.humanos.forEach(h => this.jogoDaBase(C, h)); this.financas(C); this.mercadoDaData(C); this.conferirDiretoria(C); this.vidaDaData(C, c); }
    C.times.concat(C.selecoes || []).forEach(t => t.jogadores.forEach(j => j.cond = Math.min(100, Math.round(j.cond + 11 + j.attr.res * .08 + t.infra.ct))));
    C.data++; C.emAndamento = null; if (C.soCopa) { if (C.data >= C.calendario.length) C.fim = true; return C.data - 1; } this.antesDoJogo(C);
    if (C.data === Math.floor(C.calendario.length / 2)) { this.evoluir(C, .5, 'meio'); C.humanos.forEach(h => h.clube && this.safra(C, this.time(C, h.clube), this.rng(C, 'safra', h.clube))); this.noticia(C, '🔄', 'Abre a janela de transferências do meio da temporada.'); }
    if (C.data >= C.calendario.length) this.encerrar(C);
    return C.data - 1;
  },
  jogoDaBase(C, h) { // campeonato sub-20: um jogo por rodada, simulado de forma resumida
    if (!h.clube || !h.sub) return; const t = this.time(C, h.clube), rng = this.rng(C, 'sub20', h.clube, C.data), b = t.base.slice().sort((a, b) => M.geral(b) - M.geral(a)).slice(0, 11); if (!b.length) return;
    const eu = soma(b.map(M.geral)) / b.length - (11 - b.length) * 1.5, ele = Math.max(this.nivel(t) - 11, eu - 3.5) + rng.entre(-4, 4), gols = l => { let n = 0, p = Math.exp(-l), a = p, u = rng(); while (u > a && n < 7) { n++; p *= l / n; a += p; } return n; };
    const gp = gols(M.clamp(1.4 + (eu - ele) * .09, .3, 3.6)), gc = gols(M.clamp(1.4 - (eu - ele) * .09, .3, 3.6)), s = h.sub, adv = rng.item(C.times.filter(x => x.div === t.div && x !== t)).nome, quem = [];
    for (let i = 0; i < gp; i++) { const j = rng.peso(b, x => ({ GOL: .01, ZAG: .6, LAT: .6, MEI: 2, ATA: 5 })[x.pos] * Math.pow(M.geral(x), 3)); j.gb = (j.gb || 0) + 1; quem.push(j.nome); }
    s[gp > gc ? 'v' : gp === gc ? 'e' : 'd']++; s.gp += gp; s.gc += gc; s.ult.unshift({ adv, gp, gc, quem }); s.ult.length = Math.min(5, s.ult.length);
  },
  encerrar(C) {
    C.fim = true; C.mov = []; const tabs = this.divs(C).map((_, d) => this.tabela(C, d));
    tabs.forEach((t, d) => {
      if (!t.length) return; const sobe = this.sobeDe(C, d), cai = this.desceDe(C, d);
      this.campeao(C, this.DIV[d], t[0].id);
      if (sobe) t.filter(l => !this.reserva(this.time(C, l.id))).slice(0, sobe.n).forEach(l => { C.mov.push({ id: l.id, de: d, para: sobe.para }); if (this.humano(C, l.id)) this.lancar(this.time(C, l.id), 'Premiações', E.premioAcesso[d]); });
      if (cai) t.slice(-cai.n).forEach(l => C.mov.push({ id: l.id, de: d, para: cai.para }));
    });
    C.ordem = tabs.map(t => t.map(l => l.id));
    if (C.comps) for (const i of [0, 1, 2, 4, 5, 6, 7]) C.mov.filter(m => m.para === i && m.de > i).length && this.noticia(C, '🚀', `Sobem para ${this.aLiga(i)}: ${C.mov.filter(m => m.para === i && m.de > i).map(m => this.time(C, m.id).nome).join(', ')}.`, 'geral');
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube), pos = tabs[t.div].findIndex(l => l.id === t.id) + 1, m = C.mov.find(x => x.id === t.id), ok = pos <= h.meta.pos;
      h.historico.unshift({ temporada: C.temporada, clube: t.nome, txt: `${pos}º lugar, ${this.nomeDiv(t.div)}${m ? (m.para < m.de ? ', subiu' : ', caiu') : ''}` });
      const chegouAgora = h.jogos < 10; // quem assumiu há pouco não responde pela campanha do antecessor
      this.confianca(h, chegouAgora ? (ok ? 10 : 0) : (ok ? 15 : -Math.min(30, (pos - h.meta.pos) * 4)) + (m ? (m.para < m.de ? 25 : -30) : 0) + (pos === 1 ? 15 : 0));
      if (m) { this.noticia(C, m.para < m.de ? '🚀' : '📉', `${t.nome} ${m.para < m.de ? 'sobe' : 'cai'} para ${this.aLiga(m.para)}.`); if (m.para < m.de) this.conquista(C, '🚀', `${h.nome} subiu com o ${t.nome} para ${this.aLiga(m.para)} (temporada ${C.temporada})`); }
      if (h.conf <= 15 && !chegouAgora) this.demitir(C, h, ok ? 'O clube decidiu mudar.' : `O time terminou em ${pos}º e a meta era ${h.meta.txt}.`);
      else if (h.conf >= 75) { const r = this.rng(C, 'convites', h.nome), v = C.times.filter(x => !this.semLiga(x) && !this.humano(C, x.id) && x.id !== t.id && ((NV[x.div] > NV[t.div] && NV[x.div] - NV[t.div] <= 9) || (x.div === t.div && (x.rel || 0) > (t.rel || 0)))); h.convites = embaralhar(v, r).slice(0, 3).map(x => x.id); }
    });
  },

  // ---------- diretoria ----------
  definirMeta(C, h) {
    const t = this.time(C, h.clube), ord = C.times.filter(x => x.div === t.div).sort((a, b) => this.nivel(b) - this.nivel(a) || (a.id < b.id ? -1 : 1)), e = ord.indexOf(t) + 1, sobe = this.sobeDe(C, t.div), cai = this.desceDe(C, t.div), seguro = ord.length - (cai ? cai.n : 4);
    h.meta = e <= 3 ? { pos: sobe ? sobe.n : 4, txt: sobe ? `conseguir o acesso (até ${sobe.n}º)` : 'brigar pelo título (até 4º)' } : e <= 9 ? { pos: 9, txt: 'ficar na parte de cima (até 9º)' } : e <= 15 ? { pos: 13, txt: 'campanha segura (até 13º)' } : { pos: seguro, txt: !cai ? `não ficar entre os últimos (até ${seguro}º)` : `evitar o rebaixamento (até ${seguro}º)` };
    h.jogos = 0; h.convites = []; h.aviso = false; h.conf = M.clamp(h.conf, 50, 85);
  },
  confianca(h, v) { h.conf = M.clamp(Math.round((h.conf + v) * 10) / 10, 0, 100); },
  avaliarJogo(C, h, jogo, L) {
    const eu = this.time(C, jogo[L.toLowerCase()]), ele = this.time(C, jogo[L === 'CASA' ? 'fora' : 'casa']), d = M.clamp(this.nivel(eu) - this.nivel(ele) + (L === 'CASA' ? 1.5 : -1.5), -8, 8), r = jogo.res, s = r.vencedor ? (r.vencedor === L ? 1 : -1) : 0, liga = jogo.comp === 'liga' ? 1 : .6;
    if (eu.selecao) return; if (KC[jogo.comp].amistoso) { this.torcer(h, s); this.animar(eu, s * 2); return; } this.depoisDoJogo(C, h, jogo, L, s, ele); h.jogos++; this.confianca(h, (s > 0 ? 4.5 - d * .35 : s === 0 ? -d * .35 : -Math.max(1.8, 4 + d * .4)) * liga); // ganhar do mais forte vale mais; perder do mais fraco pesa mais
  },
  conferirDiretoria(C) {
    const c = C.calendario[C.data];
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube);
      if (c.comp === 'liga' && c.i >= 4) { const pos = this.tabela(C, t.div).findIndex(l => l.id === t.id) + 1; this.confianca(h, pos <= h.meta.pos ? .8 : -Math.min(2.5, (pos - h.meta.pos) * .35)); }
      if (t.caixa < 0) { this.confianca(h, -1.5); if (!t.devendo) this.noticia(C, '💸', `O caixa do ${t.nome} está no vermelho. A diretoria cobra solução.`); } t.devendo = t.caixa < 0;
      if (h.jogos >= 6 && h.conf <= 10) return this.demitir(C, h, t.caixa < 0 ? 'Resultados ruins e contas no vermelho.' : 'A diretoria perdeu a confiança depois da sequência de resultados.');
      if (h.conf <= 28 && !h.aviso) { h.aviso = true; this.noticia(C, '⚠️', `Ultimato no ${t.nome}: ${h.nome} precisa de resultados já.`); } else if (h.conf > 40) h.aviso = false;
    });
  },
  demitir(C, h, motivo) {
    const t = this.time(C, h.clube), r = this.rng(C, 'ofertas', h.nome, C.data); this.noticia(C, '🚪', `${h.nome} não é mais técnico do ${t.nome}. ${motivo}`);
    h.historico.unshift({ temporada: C.temporada, clube: t.nome, txt: 'Demitido. ' + motivo }); h.demissao = { clube: t.nome, motivo };
    h.entrevista = h.suborno = h.vendido = null; h.torcida = 55; const livre = x => !this.semLiga(x) && !this.humano(C, x.id) && x.id !== t.id, abaixo = x => { const q = NV[t.div] - NV[x.div]; return x.div !== t.div && (NV[t.div] <= 56 ? q === 0 : q >= 2 && q <= 8); }; h.clube = null;
    const a = embaralhar(C.times.filter(x => livre(x) && abaixo(x)), r).slice(0, 2), b = embaralhar(C.times.filter(x => livre(x) && x.div === t.div && !a.includes(x)).sort((p, q) => this.nivel(p) - this.nivel(q)).slice(0, 6), r).slice(0, 3 - a.length);
    h.ofertas = a.concat(b).map(x => x.id); this.devolver(C, t);
  },
  devolver(C, t) { C.taticas[t.id] = this.taticaPadrao(t); t.base = []; t.jogadores.forEach(j => delete j.venda); C.propostas = C.propostas.filter(p => p.de !== t.id && p.para !== t.id); this.mudou(C); },
  assumir(C, h, id) { // emprego novo, por demissão ou convite
    if (this.humano(C, id)) return false; if (h.clube) this.devolver(C, this.time(C, h.clube)); const t = this.time(C, id);
    h.clube = id; h.ofertas = null; h.convites = []; h.demissao = null; h.conf = 60; h.torcida = 55; h.entrevista = h.suborno = h.vendido = h.conversa = h.pedido = null; t.caixa = Math.max(t.caixa, E.caixaInicial[t.div]); this.definirMeta(C, h); h.conf = 60;
    if (!C.fim) this.safra(C, t, this.rng(C, 'safra', id, C.data)); C.taticas[id] = this.taticaPadrao(t); this.noticia(C, '🤝', `${h.nome} assume o comando do ${t.nome}.`); return true;
  },

  // ---------- dinheiro e obras ----------
  porte: t => M.clamp(1 + (t.rel || 0) * .11, .2, 1.9), // clube grande recebe mais de TV e patrocínio
  lancar(t, cat, v) { v = Math.round(v); t.caixa += v; t.fin[cat] = (t.fin[cat] || 0) + v; },
  folha: t => Math.round(soma(t.jogadores.map(j => K.salario(j)))),
  salario(j) { return Math.max(4, this.valorBase(M.geral(j)) * E.salario); }, // por temporada
  valorBase(g) { let v = 150; for (let i = 55; i < g; i++) v *= 1.21; for (let i = g; i < 55; i++) v /= 1.21; return v; },
  valor(j) { const g = M.geral(j), i = j.idade, f = i <= 21 ? 1.35 : i <= 27 ? 1.1 : i <= 30 ? .9 : i <= 33 ? .5 : .2; return arred(this.valorBase(g) * f * (i < 24 ? 1 + Math.max(0, j.pot - g) * .05 : 1)); },
  financas(C) {
    const n = C.calendario.length;
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube), d = t.div, pt = this.porte(t);
      this.lancar(t, 'Cota de TV', E.tv[d] * pt / n); this.lancar(t, 'Patrocínio', E.patrocinio[d] * pt * .5 * (.7 + h.conf / 200) / n); this.lancar(t, 'Salários', -this.folha(t) / n); this.lancar(t, 'Operação do clube', -E.tv[d] * pt * E.custoFixo / n); this.lancar(t, 'Manutenção', -soma(Object.values(t.infra)) * E.tv[d] * pt * .004 / n);
      t.obras = t.obras.filter(o => { if (--o.falta > 0) return true; if (o.tipo === 'lugares') t.capacidade += o.qtd; else t.infra[o.tipo]++; this.noticia(C, '🏗️', `Obra concluída no ${t.nome}: ${this.nomeObra(o)}.`); return false; });
    });
  },
  nomeObra: o => o.tipo === 'lugares' ? `${o.qtd} lugares novos` : ({ gramado: 'gramado melhor', conforto: 'estádio mais confortável', ct: 'centro de treinamento ampliado', base: 'categorias de base reforçadas' })[o.tipo],
  custoObra: (t, tipo, qtd) => tipo === 'lugares' ? Math.round(qtd * E.assento) : t.infra[tipo] >= 5 ? null : E.obras[tipo][t.infra[tipo] - 1],
  investir(C, t, tipo, qtd) {
    const custo = this.custoObra(t, tipo, qtd); if (custo === null) return 'Já está no nível máximo.'; if (t.obras.some(o => o.tipo === tipo)) return 'Esta obra já está em andamento.'; if (t.caixa < custo) return 'O caixa não cobre esta obra.';
    this.lancar(t, 'Obras', -custo); t.obras.push({ tipo, qtd, falta: tipo === 'lugares' ? (qtd > 3000 ? 8 : 5) : 2 + t.infra[tipo] }); return null;
  },

  // ---------- mercado ----------
  janela(C) { const m = Math.floor(C.calendario.length / 2), n = (C.curta ? 5 : 10) + (C.data < m ? C.nPre || 0 : 0); return !C.fim && (C.data < n || (C.data >= m && C.data < m + n)); },
  pedido(C, j, t) { // preço pedido pelo clube vendedor
    if (!t) return arred(this.valor(j) * .25); if (j.venda) return j.venda; const top = t.jogadores.filter(x => M.geral(x) > M.geral(j)).length < 3, r = M.criarRng(M.hash(C.seed, C.temporada, j.id, 'preco'));
    return arred(this.valor(j) * (1.12 + (top ? .3 : 0) + r() * .18));
  },
  querVir(C, j, de, para) { // o jogador aceita ir para este clube?
    if (j.idade >= 33) return M.geral(j) <= this.nivel(para) + 12; // veterano aceita descer, mas não qualquer descida
    if (de && NV[de.div] - NV[para.div] >= 12) return false; return M.geral(j) <= this.nivel(para) + 9;
  },
  podeSair(t, j) { return t.jogadores.length > E.elencoMin && !(j.pos === 'GOL' && t.jogadores.filter(x => x.pos === 'GOL').length <= 1); },
  oferecer(C, h, id, valor) { // devolve { ok, msg, contra }
    const para = this.time(C, h.clube), x = this.indice(C).get(id); if (!x || x.base || x.t === para) return { ok: false, msg: 'Jogador indisponível.' }; const { j, t } = x; valor = Math.round(valor);
    if (!(valor > 0)) return { ok: false, msg: 'Informe um valor.' }; if (!this.janela(C) && t) return { ok: false, msg: 'A janela de transferências está fechada.' }; if (para.jogadores.length >= E.elencoMax) return { ok: false, msg: `O elenco já tem ${E.elencoMax} jogadores.` }; if (valor > para.caixa) return { ok: false, msg: 'O caixa do clube não cobre este valor.' };
    if (!this.querVir(C, j, t, para)) return { ok: false, msg: `${j.nome} não quer jogar no ${para.nome} agora.` };
    const n = C.negociacoes[id], chave = C.temporada + '.' + C.data + h.nome; if (n && n.d === chave && n.n >= 3) return { ok: false, msg: 'O clube encerrou a conversa. Tente de novo na próxima data.' };
    if (t && this.humano(C, t.id)) { C.propostas = C.propostas.filter(p => !(p.jogador === id && p.para === para.id)); C.propostas.push({ id: C.prox++, jogador: id, de: t.id, para: para.id, valor, vence: C.data + 4 }); return { ok: true, pendente: true, msg: `Proposta enviada a ${this.humano(C, t.id).nome}.` }; }
    const pede = this.pedido(C, j, t); C.negociacoes[id] = { d: chave, n: n && n.d === chave ? n.n + 1 : 1 };
    if (valor >= pede * .97) { this.transferir(C, id, para.id, valor); return { ok: true, msg: `${j.nome} é do ${para.nome}!` }; }
    if (valor >= pede * .8) return { ok: false, contra: pede, msg: `${t ? 'O ' + t.nome : j.nome} aceita conversar, mas pede mais.` };
    return { ok: false, msg: 'Oferta recusada. O clube quer bem mais por este jogador.' };
  },
  transferir(C, id, para, valor) { // para = null dispensa o jogador
    const { j, t } = this.indice(C).get(id), b = para && this.time(C, para); delete j.venda;
    if (t) { t.jogadores.splice(t.jogadores.indexOf(j), 1); if (valor) this.lancar(t, 'Vendas', valor); const c = C.taticas[t.id]; if (c.titulares && c.titulares.includes(id)) c.titulares = null; for (const k of ['penalti', 'falta', 'escanteio']) if (c.tatica[k] === id) c.tatica[k] = null; if (!this.humano(C, t.id)) t.jogadores.push(this.reposicao(C, t, j.pos, this.nivel(t) - 2, this.rng(C, 'rep', id, C.data))); }
    else C.livres.splice(C.livres.indexOf(j), 1);
    if (b) { this.numerar(b, j); b.jogadores.push(j); if (valor) this.lancar(b, 'Contratações', -valor); j.moral = 78; j.notas = []; if (!this.humano(C, b.id) && b.jogadores.length > 26) { const p = b.jogadores.filter(x => x !== j && x.pos === j.pos).sort((x, y) => M.geral(x) - M.geral(y))[0]; if (p) { b.jogadores.splice(b.jogadores.indexOf(p), 1); delete p.venda; C.livres.push(p); } } } else C.livres.push(j);
    C.propostas = C.propostas.filter(p => p.jogador !== id); this.mudou(C);
    const gente = t && this.humano(C, t.id) || b && this.humano(C, b.id); if (b && (gente || M.geral(j) >= 78 || b.div < 2 || t && t.div === 0 || C.humanos.some(h => h.clube && this.time(C, h.clube).div === b.div))) this.noticia(C, gente ? '✍️' : '🔁', this.frase(C, 'compra', id)([j.nome, b.nome, t ? t.nome : null, valor ? this.dinheiro(valor) : null, D.POS_NOME[j.pos].toLowerCase(), j.idade]), 'mercado');
  },
  mercadoDaData(C) {
    C.propostas = C.propostas.filter(p => p.vence > C.data); if (!this.janela(C)) return; const rng = this.rng(C, 'mercado', C.data);
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube), topo = t.jogadores.map(M.geral).sort((a, b) => b - a)[5];
      t.jogadores.forEach(j => {
        if (j.fiel) return; const p = j.venda ? .4 : M.geral(j) >= topo ? .05 : .006; if (!rng.chance(p) || C.propostas.some(x => x.jogador === j.id)) return;
        const c = C.times.filter(x => !this.humano(C, x.id) && NV[x.div] >= NV[t.div] - (j.venda ? 7 : 1) && Math.abs(this.nivel(x) - M.geral(j)) < 10); if (!c.length) return; const b = rng.item(c), base = this.valor(j);
        const valor = arred(j.venda ? Math.min(j.venda, base * rng.entre(.85, 1.35)) : base * rng.entre(1.05, 1.6)); C.propostas.push({ id: C.prox++, jogador: j.id, de: t.id, para: b.id, valor, vence: C.data + 4 }); this.noticia(C, '📨', `O ${b.nome} oferece ${this.dinheiro(valor)} por ${j.nome}.`);
      });
    });
    this.boatos(C, rng); for (let i = 0, feitos = 0; i < (C.ligas.length > 4 ? 60 : 12) && feitos < (C.ligas.length > 4 ? 7 : 2); i++) { // negócios entre clubes do computador
      const b = rng.item(C.times), a = rng.item(C.times); if (a === b || Math.abs(NV[a.div] - NV[b.div]) > 10 || this.humano(C, a.id) || this.humano(C, b.id) || NV[a.div] > NV[b.div] + 5) continue;
      const j = rng.item(a.jogadores), g = M.geral(j); if (!j.fiel && g >= this.nivel(b) - 2 && g <= this.nivel(b) + 7) { this.transferir(C, j.id, b.id, this.pedido(C, j, a)); feitos++; }
    }
  },
  responder(C, pid, acao) { // aceitar | recusar | pedir (tenta 15% a mais)
    const p = C.propostas.find(x => x.id === pid); if (!p) return 'Esta proposta já não vale.'; const t = this.time(C, p.de), b = this.time(C, p.para), j = this.jogador(C, p.jogador), tira = () => { C.propostas = C.propostas.filter(x => x !== p); };
    if (acao === 'recusar') { tira(); return 'Proposta recusada.'; }
    if (acao === 'pedir') { if (p.pediu) return 'Eles já chegaram ao limite.'; if (this.humano(C, p.para)) return 'Combine o valor direto com o outro técnico.'; if (this.rng(C, 'pedir', pid).chance(.55)) { p.valor = arred(p.valor * 1.15); p.pediu = true; return `Subiram para ${this.dinheiro(p.valor)}.`; } tira(); return 'Eles desistiram do negócio.'; }
    if (!this.podeSair(t, j)) return 'O elenco ficaria pequeno demais. Contrate antes de vender.'; if (this.humano(C, b.id)) { if (b.caixa < p.valor) return 'O comprador não tem mais esse dinheiro.'; if (b.jogadores.length >= E.elencoMax) return 'O elenco do comprador está cheio.'; }
    this.transferir(C, j.id, b.id, p.valor); return `${j.nome} vendido por ${this.dinheiro(p.valor)}.`;
  },
  dispensar(C, t, j) { if (!this.podeSair(t, j)) return 'O elenco ficaria pequeno demais.'; const multa = Math.round(this.salario(j) * .3); if (t.caixa < multa) return 'O caixa não cobre a multa.'; this.lancar(t, 'Rescisões', -multa); this.transferir(C, j.id, null, 0); return null; },
  promover(C, t, j) { if (t.jogadores.length >= E.elencoMax) return 'O elenco está cheio.'; t.base.splice(t.base.indexOf(j), 1); this.numerar(t, j); t.jogadores.push(j); this.mudou(C); this.noticia(C, '🌱', `${j.nome}, ${j.idade} anos, sobe da base para o time principal do ${t.nome}.`); return null; },
  dinheiro(v) { const s = v < 0 ? '-' : '', a = Math.abs(v); return s + (a >= 1000 ? `R$ ${(a / 1000).toFixed(a >= 100000 ? 0 : 1).replace('.', ',').replace(',0', '')} mi` : `R$ ${Math.round(a)} mil`); },

  antiga: C => D.TIMES.length > 80 && C.times.length === 80 && !C.conhecidos,
  conhecidos(C) { // troca os nomes de uma carreira feita antes dos times conhecidos; forças e resultados não mudam
    C.times.forEach(t => {
      const d = D.TIMES.find(x => x.id === t.id); if (!d || t.criado) return; for (const k of ['nome', 'sigla', 'cor', 'cor2', 'estadio', 'pais', 'rival']) if (d[k]) t[k] = d[k];
      for (const p in d.elenco || {}) t.jogadores.filter(j => j.pos === p).sort((a, b) => M.geral(b) - M.geral(a)).forEach((j, i) => { if (d.elenco[p][i]) j.nome = d.elenco[p][i].nome; });
    }); C.conhecidos = true;
  },
  // ---------- auxiliar técnico ----------
  auxiliar(C, h, rival, id) { // id: quando o time não é o clube (seleção)
    const t = this.time(C, id || h.clube), conf = C.taticas[t.id], media = f => this.rende(t, f);
    const fs = [...new Set(Object.keys(M.FORMACOES).concat(conf.formacao))].map(f => ({ f, n: media(f) })).sort((a, b) => b.n - a.n || (a.f === conf.formacao ? -1 : 1)), melhor = fs[0], agora = fs.find(x => x.f === conf.formacao), troca = melhor.n - agora.n >= .4;
    const dif = rival ? this.nivel(t) - this.nivel(rival) : 0, tatica = dif <= -4 ? { mentalidade: -1, pressao: -1, ritmo: 0, linha: -1 } : dif >= 4 ? { mentalidade: 1, pressao: 1, ritmo: 1, linha: 1 } : { mentalidade: 0, pressao: 0, ritmo: 0, linha: 0 };
    const plano = !rival ? null : dif <= -4 ? `O ${rival.nome} é mais forte. Melhor jogar fechado e sair no contra-ataque.` : dif >= 4 ? `Somos melhores que o ${rival.nome}. Dá para pressionar e atacar desde o começo.` : `Jogo equilibrado contra o ${rival.nome}. Eu começaria sem arriscar demais.`;
    const usa = { GOL: 1, ZAG: 2, LAT: 2, MEI: 3, ATA: 2 }, setor = Object.keys(usa).map(p => { const v = t.jogadores.filter(j => j.pos === p).map(M.geral).sort((a, b) => b - a), top = v.slice(0, usa[p]); while (top.length < usa[p]) top.push(30); return { p, n: soma(top) / usa[p], pior: top[usa[p] - 1], banco: v[usa[p]] || 30 }; }).sort((a, b) => a.n - b.n);
    const aberta = this.janela(C), limite = t.caixa * .8, nomes = C.livres.map(j => ({ j, c: null })); if (aberta) C.times.forEach(c => { if (c !== t) c.jogadores.forEach(j => nomes.push({ j, c })); });
    const contratar = t.selecao || t.jogadores.length >= E.elencoMax ? [] : setor.slice(0, 3).flatMap((s, i) => nomes.filter(({ j, c }) => j.pos === s.p && j.idade <= 33 && M.geral(j) >= s.pior + 2 && !(c && this.humano(C, c.id)) && this.querVir(C, j, c, t)).map(({ j, c }) => ({ j, c, preco: c ? this.valor(j) : this.pedido(C, j, null), g: M.geral(j) })).filter(x => x.preco * (x.c ? 1.25 : 1) <= limite && this.salario(x.j) <= (E.tv[t.div] + E.patrocinio[t.div]) * .12)
      .sort((a, b) => (b.g * 2 + Math.max(0, b.j.pot - b.g) * .5 - b.j.idade * .25 - b.preco / Math.max(1, limite) * 4) - (a.g * 2 + Math.max(0, a.j.pot - a.g) * .5 - a.j.idade * .25 - a.preco / Math.max(1, limite) * 4)).slice(0, i ? 1 : 2).map(x => ({ id: x.j.id, preco: x.preco, txt: `${D.POS_NOME[s.p]} é ${i ? 'uma posição que pode melhorar' : 'nossa posição mais fraca'}: ele tem ${x.g} e o pior titular tem ${s.pior}.` })));
    const subir = t.base.filter(j => this.autoriza(C, t, j).ok).map(j => { const s = setor.find(x => x.p === j.pos), g = M.geral(j); return { j, g, s, n: g >= s.pior ? 3 : g >= s.banco ? 2 : j.idade >= 18 && j.pot >= this.nivel(t) + 3 && g >= s.banco - 5 ? 1 : 0 }; }).filter(x => x.n).sort((a, b) => b.n - a.n || b.j.pot - a.j.pot).slice(0, 3).map(x => ({ id: x.j.id, txt: x.n === 3 ? `Já tem nível de titular (${x.g}).` : x.n === 2 ? `Com ${x.g}, já ajuda no banco e tem potencial para crescer.` : `Ainda está em ${x.g}, mas evolui mais rápido jogando com os profissionais.` }));
    const tit = new Set(M.escalar(t, melhor.f)), vender = t.selecao ? [] : t.jogadores.filter(j => !tit.has(j.id) && j.idade >= 30 && !j.venda && this.podeSair(t, j)).sort((a, b) => this.salario(b) - this.salario(a)).slice(0, 2).map(j => ({ id: j.id, txt: `Reserva com ${j.idade} anos e salário de ${this.dinheiro(this.salario(j))}. Perde valor a cada temporada.` }));
    return { formacao: melhor.f, troca, ganho: melhor.n - agora.n, txtFormacao: troca ? `Com este elenco, o ${M.nomeFormacao(melhor.f)} rende mais que o ${M.nomeFormacao(conf.formacao)} (força média ${melhor.n.toFixed(1).replace('.', ',')} contra ${agora.n.toFixed(1).replace('.', ',')}).` : `O ${M.nomeFormacao(conf.formacao)} já é uma boa escolha para este elenco.`, tatica, plano, contratar, subir, vender, aberta };
  },

  // ---------- tabelas e histórico ----------
  campeao(C, comp, id) {
    const art = this.artilheiros(C, comp)[0], t = this.time(C, id), nome = this.nomeComp(comp), d = this.DIV.indexOf(comp), h = this.humano(C, id);
    C.campeoes.unshift({ temporada: C.temporada, comp, id, nome: t.nome, artilheiro: art ? `${art.nome} (${art.gols})` : '-' }); if (C.campeoes.length > 180) C.campeoes.length = 180;
    if (!KC[comp] || !KC[comp].nacional || h) this.noticia(C, '🏆', `${t.nome} é campeão: ${nome}!`, 'geral');
    if (h) { this.lancar(t, 'Premiações', d < 0 ? KC[comp].premio[1] : E.premioTitulo[d]); this.confianca(h, 20); this.torcer(h, 18); this.conquista(C, '🏆', `${h.nome} foi campeão (${nome}) com o ${t.nome} (temporada ${C.temporada})`); }
  },
  nomeComp: c => KC[c] ? KC[c].nome : K.nomeDiv(D.DIVISOES.indexOf(c)),
  tabela(C, div) { if (!C.ligas[div] || !C.ligas[div].length) return []; return this.tabelar(C, C.ligas[div][0].flatMap(g => [g.casa, g.fora]), C.ligas[div].flat(), C.punicoes); },
  tabelar(C, ids, jogos, punidos) {
    const T = {}; ids.forEach(id => { T[id] = { id, nome: this.time(C, id).nome, p: -(punidos && punidos[id] || 0), j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, sg: 0, forma: [] }; });
    for (const g of jogos) if (g.res) {
      const a = T[g.casa], b = T[g.fora], x = g.res.placar.CASA, y = g.res.placar.FORA;
      a.j++; b.j++; a.gp += x; a.gc += y; b.gp += y; b.gc += x;
      if (x === y) { a.e++; b.e++; a.p += KC.liga.empate; b.p += KC.liga.empate; a.forma.push('E'); b.forma.push('E'); }
      else { const [v, p] = x > y ? [a, b] : [b, a]; v.v++; v.p += KC.liga.vitoria; p.d++; v.forma.push('V'); p.forma.push('D'); }
    }
    return Object.values(T).map(l => (l.sg = l.gp - l.gc, l)).sort((a, b) => b.p - a.p || b.v - a.v || b.sg - a.sg || b.gp - a.gp || (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : a.id < b.id ? -1 : 1));
  },
  artilheiros(C, comp) { return Object.entries(C.artilharia[comp] || {}).map(([id, gols]) => { const t = this.clubeDe(C, id); return { id, gols, nome: this.nomeJ(C, id), clube: t ? t.id : null }; }).sort((a, b) => b.gols - a.gols || (a.id < b.id ? -1 : 1)); },
  aLiga: d => (/^Brasileirão/.test(K.nomeDiv(d)) ? 'o ' : 'a ') + K.nomeDiv(d),
  noticia(C, ico, txt, cat, q) { C.noticias.unshift({ ico, txt, cat: cat || 'clube', d: C.temporada + '.' + (C.data + 1), q: q || (C.fim || C.calendario && C.data >= C.calendario.length ? 'Fim da temporada' : C.calendario && C.data ? this.nomeData(C) : 'Pré-temporada') }); C.noticias.length = Math.min(C.noticias.length, 220); }, // cat: clube (do técnico), mercado, jogos, entrevista, geral
  conquista(C, ico, txt) { if (!C.conquistas.some(c => c.txt === txt)) C.conquistas.unshift({ ico, txt, d: C.temporada + '.' + (C.data + 1) }); },
  manchete(C, jogo, R, partida, disputa) {
    const r = jogo.res, a = this.time(C, jogo.casa), b = this.time(C, jogo.fora), x = r.placar.CASA, y = r.placar.FORA, pl = `${a.nome} ${x} x ${y} ${b.nome}`, dif = Math.abs(x - y), L = r.vencedor, ganhou = L === 'CASA' ? a : b, perdeu = ganhou === a ? b : a;
    const hum = this.humano(C, a.id) || this.humano(C, b.id), hat = Object.values(R.jogadores).find(j => j.gols >= 3), ult = R.gols[R.gols.length - 1], virada = L && partida.eventos.some(e => e.tipo === 'GOL' && e.time === L && e.virou), tarde = ult && ult.acrescimo > 0 && ult.periodo === 2 && dif <= 1, verm = R.CASA.vermelhos + R.FORA.vermelhos, anulado = partida.eventos.some(e => e.tipo === 'VAR' && e.resultado === 'ANULADO' && e.lance === 'GOL');
    const perdia2 = L && partida.eventos.some(e => e.tipo === 'GOL' && (L === 'CASA' ? e.placar[1] - e.placar[0] : e.placar[0] - e.placar[1]) >= 2);
    let t, ico = '📰';
    if (disputa) t = `Nos pênaltis (${disputa.placar.CASA} a ${disputa.placar.FORA}), ${ganhou.nome} elimina ${perdeu.nome} depois de um jogo dramático.`;
    else if (hat) { t = `Noite de ${this.nomeJ(C, hat.id)}: ${hat.gols} gols em ${pl}.`; ico = '🎩'; }
    else if (virada && perdia2) { t = `Virada histórica! ${ganhou.nome} estava dois gols atrás e venceu: ${pl}.`; ico = '🔥'; }
    else if (tarde) { t = `Drama nos acréscimos: ${this.nomeJ(C, ult.autor)} marca no fim. ${pl}.`; ico = '⏱️'; }
    else if (dif >= 4) t = `Goleada: ${ganhou.nome} atropela ${perdeu.nome}. ${pl}.`;
    else if (anulado && dif <= 1) { t = `Gol anulado pelo VAR esquenta a polêmica em ${pl}.`; ico = '📺'; }
    else if (verm) { t = `Jogo quente, com ${verm > 1 ? verm + ' expulsões' : 'uma expulsão'}: ${pl}.`; ico = '🟥'; }
    else t = x === y ? `${a.nome} e ${b.nome} ficam no empate: ${x} x ${y}.` : `${ganhou.nome} ${dif > 1 ? 'vence com autoridade' : 'vence jogo apertado'}: ${pl}.`;
    this.noticia(C, ico, t, hum ? 'clube' : 'jogos', this.nomeJogo(C, jogo)); C.ultimaManchete = { ico, txt: t }; if (!hum) return;
    const hg = L && this.humano(C, ganhou.id);
    if (hg && perdia2) this.conquista(C, '🔥', `${hg.nome}: virada depois de estar perdendo por dois gols`); if (hg && dif >= 4) this.conquista(C, '💥', `${hg.nome}: goleada de quatro gols ou mais`); if (hg && !ganhou.selecao && NV[perdeu.div] > NV[ganhou.div]) this.conquista(C, '⚔️', `${hg.nome}: zebra contra time de liga mais forte`);
    if (hat) { const t2 = this.clubeDe(C, hat.id), h = t2 && this.humano(C, t2.id); if (h) this.conquista(C, '🎩', `${h.nome}: três gols de ${this.nomeJ(C, hat.id)} no mesmo jogo`); }
    if (hg && disputa) { const u = disputa.hist[disputa.hist.length - 1]; this.conquista(C, u.resultado === 'DEFENDIDO' ? '🧤' : '🎯', `${hg.nome}: ${u.resultado === 'DEFENDIDO' ? 'defendeu o pênalti decisivo' : 'venceu uma disputa de pênaltis'}`); }
    const rec = C.recordes; if (!rec.goleada || dif > rec.goleada.n) rec.goleada = { n: dif, txt: pl }; if (!rec.gols || x + y > rec.gols.n) rec.gols = { n: x + y, txt: pl };
  },

  // ---------- saves ----------
  compactar(C) { // no navegador, cada jogador vira uma lista curta: o save fica com menos da metade do tamanho
    const A = Object.keys(D.ATTR_NOME), curtos = new Set(CAMPOS), p = j => { let x = 0; for (const k in j) if (k !== 'attr' && !curtos.has(k)) (x = x || {})[k] = j[k]; const t = j.attr; return [CAMPOS.map(k => j[k] === undefined ? null : j[k]), A.map(a => t[a]), x]; }; // (sem apagar campo por campo: ficou várias vezes mais rápido)
    const ix = new Map(C.times.map((t, i) => [t.id, i])), jg = g => g.res ? [ix.get(g.casa), ix.get(g.fora), g.res.placar.CASA, g.res.placar.FORA, g.res.publico || 0] : [ix.get(g.casa), ix.get(g.fora)];
    return { ...C, ligas: C.ligas.map(l => l.map(r => r.map(jg))), ligasCurtas: 1, selecoes: C.selecoes ? C.selecoes.map(t => ({ ...t, jogadores: t.jogadores.map(p) })) : null, compacto: 1, times: C.times.map(t => ({ ...t, jogadores: t.jogadores.map(p), base: t.base.map(p) })), livres: C.livres.map(p) };
  },
  expandir(o) {
    if (!o || !o.compacto) return o; const A = Object.keys(D.ATTR_NOME), u = ([c, a, x]) => { const j = {}; CAMPOS.forEach((k, i) => { if (c[i] !== null) j[k] = c[i]; }); j.attr = {}; A.forEach((k, i) => j.attr[k] = a[i]); return x ? Object.assign(j, x) : j; };
    const C = { ...o, selecoes: o.selecoes ? o.selecoes.map(t => ({ ...t, jogadores: t.jogadores.map(u) })) : null, times: o.times.map(t => ({ ...t, jogadores: t.jogadores.map(u), base: t.base.map(u) })), livres: o.livres.map(u) };
    if (o.ligasCurtas) C.ligas = o.ligas.map((l, div) => l.map((r, i) => r.map(([a, b, x, y, pub], n) => { const g = { id: `T${o.temporada}${D.DIVISOES[div]}${i + 1}-${n + 1}`, comp: 'liga', div, rodada: i + 1, casa: o.times[a].id, fora: o.times[b].id, res: null }; if (x !== undefined) { g.res = { placar: { CASA: x, FORA: y }, pen: null, vencedor: x > y ? 'CASA' : x < y ? 'FORA' : null }; if (pub) g.res.publico = pub; } return g; })));
    delete C.compacto; delete C.ligasCurtas; return C;
  },
  validar(o) {
    const ids = new Set(D.TIMES.map(t => t.id)), num = v => typeof v === 'number' && isFinite(v), hex = /^#[0-9a-f]{6}$/i, jog = j => /^[a-z]+_\d+$/.test(j.id) && D.POS_NOME[j.pos] && num(j.num) && num(j.pot) && num(j.idade) && Object.keys(D.ATTR_NOME).every(a => num(j.attr[a]));
    const limpo = v => typeof v === 'string' ? !/[<>"]/.test(v) : v && typeof v === 'object' ? Object.entries(v).every(([k, x]) => limpo(k) && limpo(x)) : true;
    if (o && o.tipo === 'wfm-copa') try { const ss = new Set((D.SELECOES || []).map(s => s.id)), js = j => /^sel_[a-z]+_\d+$/.test(j.id) && D.POS_NOME[j.pos] && Object.keys(D.ATTR_NOME).every(a => num(j.attr[a])); return ss.size > 0 && o.versao === 2 && o.soCopa === true && o.times.length === 0 && o.selecoes.length === 48 && o.selecoes.every(t => ss.has(t.id) && hex.test(t.cor) && hex.test(t.cor2) && M.FORMACOES[t.formacao] && t.jogadores.every(js)) && o.cm.length > 0 && [8, 12].includes(o.calendario.length) && o.humanos.every(h => ss.has(h.clube)) && limpo(o); } catch (e) { return false; }
    try { return (!o.selecoes || o.selecoes.every(t => hex.test(t.cor) && hex.test(t.cor2))) && o.tipo === 'wfm-carreira' && o.versao === 2 && o.times.length >= 80 && new Set(o.times.map(t => t.id)).size === o.times.length && o.times.every(t => ids.has(t.id) && hex.test(t.cor) && hex.test(t.cor2) && M.FORMACOES[t.formacao] && num(t.caixa) && Number.isInteger(t.div) && t.div >= 0 && t.div < D.DIVISOES.length && t.jogadores.every(jog) && t.base.every(jog)) && o.livres.every(jog) && o.ligas.length >= 4 && o.copa.length > 0 && o.calendario.length > 0 && !!o.taticas && o.humanos.every(h => h.clube === null || ids.has(h.clube)) && limpo(o); } catch (e) { return false; }
  },
  converter(v1) { // carreira da primeira versão: mantém técnicos, clubes, nomes, cores e conquistas
    const C = this.nova({ nome: v1.nome, seed: v1.seed, humanos: v1.humanos.map(h => ({ nome: h.nome, clube: h.clube })), idaVolta: v1.copaCfg && v1.copaCfg.idaVolta, golFora: v1.copaCfg && v1.copaCfg.golFora });
    v1.times.forEach(a => { const t = this.time(C, a.id); if (!t) return; for (const k of ['nome', 'sigla', 'cor', 'cor2', 'estadio']) t[k] = a[k]; a.jogadores.forEach(x => { const j = t.jogadores.find(y => y.id === x.id); if (j) { j.nome = x.nome; j.num = x.num; } }); });
    C.conquistas = v1.conquistas || []; this.noticia(C, '📦', 'Carreira trazida da versão anterior: técnicos, clubes e conquistas mantidos.'); return C;
  }
};
raiz.WFM.Carreira = K;
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
