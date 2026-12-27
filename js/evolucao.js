/* EVOLUÇÃO DOS JOGADORES: ganhos pequenos e frequentes, ligados ao que a pessoa faz (minutos, nota, treino, foco, comissão e estrutura). Sem tela.
   - técnico: cada 100 de experiência (j.xp) continua valendo um ponto de geral, mas agora chega em pedaços: uma qualidade sobe de cada vez.
     j.plano = { k: foco, i: carga } é o plano individual; h.apostas = até três jovens em que o técnico aposta (j.aposta = jogos feitos assim).
   - jogador: treino e jogo rendem mais, e os pontos guardados podem ser gastos de uma vez (gastarMelhor) ou sozinhos (e.autoPts).
   - h.evoNovo / e.evoNovo: o que subiu e ainda não foi mostrado; h.mesEvo / e.mesEvo: o resumo do mês.
   Os times do computador continuam na regra antiga (carreira.js, evoluir): nada aqui mexe com eles. Todo campo novo é opcional. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM; if (!K) return;
const antes = {}; for (const k of ['vidaDaData', 'xpDoJogo', 'novaTemporada', 'avancar', 'transferir', 'treinarEu']) antes[k] = K[k];
const lim = M.clamp, r1 = v => Math.round(v * 10) / 10;
const PESO = { ATA: { fin: 3, dri: 1, vel: 1, pos: 1 }, MEI: { pas: 2, vis: 2, res: 1, des: 1 }, ZAG: { des: 2, pos: 2, for: 1, vel: 1 }, LAT: { des: 2, pos: 2, for: 1, vel: 1 }, GOL: { ref: 2, pos: 1, aer: 1 } }; // o que conta no geral (motor.js, SETOR)
const PLANOS = {
  auto: { ico: '⚖️', nome: 'Equilibrado', txt: 'Cresce em tudo o que a posição pede.', a: null },
  ata: { ico: '🎯', nome: 'Finalização', txt: 'Finalização, frieza e cabeceio.', a: ['fin', 'fri', 'cab'] },
  dri: { ico: '🪄', nome: 'Drible e arrancada', txt: 'Drible e velocidade.', a: ['dri', 'vel'] },
  pas: { ico: '📐', nome: 'Passe e visão', txt: 'Passe, visão de jogo e cruzamento.', a: ['pas', 'vis', 'cru'] },
  def: { ico: '🛡️', nome: 'Marcação', txt: 'Desarme, posicionamento e cabeceio.', a: ['des', 'pos', 'cab'] },
  fis: { ico: '🏋️', nome: 'Físico', txt: 'Velocidade, força e resistência.', a: ['vel', 'for', 'res'] },
  gol: { ico: '🧤', nome: 'Goleiro completo', txt: 'Reflexo, jogo aéreo e pênaltis.', a: ['ref', 'aer', 'pen'] },
  corpo: { ico: '🧊', nome: 'Cuidar do corpo', txt: 'Para veteranos: quase não cresce, mas cai bem menos com a idade.', a: null }
};
const CARGAS = { '-1': { nome: 'Leve', txt: 'Aprende menos e descansa mais.', xp: .7, cond: 2 }, 0: { nome: 'Normal', txt: 'O padrão.', xp: 1, cond: 0 }, 1: { nome: 'Forte', txt: 'Aprende mais e cansa mais.', xp: 1.3, cond: -4 } };
const APOSTAS = 3, IDADE_APOSTA = 21, MARCOS = [6, 15, 28], ALEM = 6; // ALEM: quanto alguém pode passar do potencial na vida toda, jogando muito
const cru = j => { const p = PESO[j.pos]; let s = 0, n = 0; for (const a in p) { s += j.attr[a] * p[a]; n += p[a]; } return s / n; };
const passo = j => 100 / D.PRINCIPAIS[j.pos].length, planoDe = j => PLANOS[j.plano && j.plano.k] ? j.plano.k : 'auto', cargaDe = j => CARGAS[j.plano && j.plano.i] ? +j.plano.i : 0;
const pedaco = (x, p) => Math.floor((x + .06) / p); // em que pedaço do ponto a experiência está (a folga cobre o arredondamento)
const podeAlem = j => (j.extra || 0) < (j.idade <= 21 ? 4 : j.idade <= 24 ? 3 : 2) && (j.alem || 0) < ALEM + (j.idade <= 24 ? 2 : 0); // por temporada e na vida: jogar bem revela mais do que se esperava
const ritmo = C => 88 / Math.max(1, C.calendario.length); // temporada curta evolui no mesmo passo da longa
const guarda = (o, x) => { const v = o.evoNovo = o.evoNovo || [], y = v.find(z => z.j === x.j); if (y) { y.para = x.para; y.d = x.d; } else v.push(x); if (v.length > 12) v.splice(0, v.length - 12); };
const mesDe = C => Math.max(4, Math.round(C.calendario.length / 11));

Object.assign(K, {
  PLANOS_EVO: PLANOS, CARGAS_EVO: CARGAS, APOSTAS_MAX: APOSTAS,
  // ---------- plano individual ----------
  planoDe, cargaDe,
  planosPara: j => Object.keys(PLANOS).filter(k => j.pos === 'GOL' ? ['auto', 'gol', 'corpo'].includes(k) && (k !== 'corpo' || j.idade >= 30) : k !== 'gol' && (k !== 'corpo' || j.idade >= 30)),
  definirPlano(j, k, i) { if (!this.planosPara(j).includes(k) || !CARGAS[i]) return false; if (k === 'auto' && !+i) delete j.plano; else j.plano = { k, i: +i }; return true; },
  sugerirPlano(j) { // o que a comissão faria: trabalhar o que mais pesa na posição e está atrás do resto
    if (j.idade >= 31) return 'corpo'; if (j.pos === 'GOL') return 'gol'; const g = M.geral(j), p = PESO[j.pos]; let m = 'auto', n = 1.2; for (const k of j.pos === 'ATA' ? ['ata', 'dri', 'fis'] : ['ata', 'dri', 'pas', 'def', 'fis']) { const v = PLANOS[k].a.filter(a => p[a]); if (!v.length) continue; const f = v.reduce((s, a) => s + (g - j.attr[a]) * p[a], 0) / v.length; if (f > n) { n = f; m = k; } } return m;
  },
  // ---------- quanto falta ----------
  progressoEvo(j) { // de 0 a 99: quanto do caminho até o próximo ponto de geral já foi feito
    const r = cru(j) - (M.geral(j) - .5), p = PESO[j.pos]; let n = 0; for (const a in p) n += p[a]; const a = this.proximaQualidade(j), x = (j.xp || 0) % 100, f = Math.max(0, x / passo(j) - pedaco(x, passo(j))) * (p[a] || 0) / n; return Math.round(lim((r + f) * 100, 0, 99));
  },
  cresce: j => M.geral(j) < j.pot && j.idade <= 29, // ainda tem espaço pelo potencial
  proximaQualidade(j) { // uma vez o foco, uma vez o que a posição pede
    const P = D.PRINCIPAIS[j.pos], F = PLANOS[planoDe(j)].a, n = j.xn || 0, teto = Math.min(95, M.geral(j) + 14), acha = (v, i) => { for (let k = 0; k < v.length; k++) { const a = v[(i + k) % v.length]; if (j.attr[a] < teto) return a; } return null; };
    return (F && n % 2 === 0 && acha(F, n >> 1)) || acha(P, F ? n >> 1 : n) || P[n % P.length];
  },
  // ---------- experiência vira qualidade ----------
  xpDoJogo(C, j, nt, t) { // o jogo é o que mais ensina; quem já é craque cresce mais devagar
    const g = M.geral(j); if (g >= j.pot) return j.idade <= 31 && nt >= 6.6 && podeAlem(j) ? (3.5 + (nt - 6.6) * 7) * lim(ritmo(C), .8, 2.2) * (j.idade <= 24 ? 1.6 : 1) * (g >= 85 ? .5 : g >= 80 ? .75 : 1) : 0;
    return antes.xpDoJogo.call(this, C, j, nt, t) * (j.idade <= 21 ? 2.7 : 2.2) * (g >= 85 ? .6 : g >= 80 ? .8 : 1) * CARGAS[cargaDe(j)].xp * (j.aposta !== undefined ? 1.3 : 1) * (planoDe(j) === 'corpo' ? .4 : 1);
  },
  ganharXp(C, h, j, nt, t, min) { return this.somarXp(C, h, j, this.xpDoJogo(C, j, nt, t) * (min === undefined ? 1 : min), true); }, // min: 1 começou jogando, .55 entrou depois
  xpDoTreino(C, t, j, base) { // o que um dia de trabalho ensina
    if (!base && !this.cresce(j)) return 0; const i = j.idade, id = i <= 19 ? 2.5 : i <= 21 ? 2.1 : i <= 23 ? 1.7 : i <= 25 ? 1.2 : .7, e = k => this.estrelaDe ? this.estrelaDe(t, k) : 0, g = M.geral(j);
    const casa = base ? 2.2 * (.9 + t.infra.base * .1) : .86 + t.infra.ct * .07; return id * casa * (1 + (i <= 23 ? .09 * e('des') : 0) + (j.pos === 'GOL' ? .2 * e('gol') : 0)) * (.8 + j.moral / 350) * (g >= 85 ? .6 : g >= 80 ? .8 : 1) * CARGAS[cargaDe(j)].xp * (j.aposta !== undefined ? 1.3 : 1) * (planoDe(j) === 'corpo' ? .4 : 1) * ritmo(C);
  },
  somarXp(C, h, j, v, jogo) { // devolve quantas qualidades subiram
    if (!(v > 0)) return 0; const g0 = M.geral(j), p = passo(j); let x = j.xp || 0, n = 0; if (x >= 100) x %= 100;
    let alvo = r1(x + v); for (let borda = (pedaco(x, p) + 1) * p; alvo + .06 >= borda; borda += p) {
      const a = this.proximaQualidade(j); if (j.attr[a] >= 95) { j.xn = (j.xn || 0) + 1; continue; } j.attr[a]++; const g2 = M.geral(j);
      if (g2 > j.pot) { if (jogo && podeAlem(j) && j.pot < 95) { j.pot = g2; j.extra = (j.extra || 0) + 1; j.alem = (j.alem || 0) + 1; } else { j.attr[a]--; alvo = r1(borda - .1); break; } } // chegou ao teto: espera uma grande fase
      j.xn = ((j.xn || 0) + 1) % 420; n++; j.ga = (j.ga || 0) + 1; j.ul = [a].concat(j.ul || []).slice(0, 4);
    }
    j.xp = r1(alvo % 100); const g = M.geral(j); if (g > g0) this.subiuGeral(C, h, j, g0, g); return n;
  },
  subirNivel(C, h, j) { return this.somarXp(C, h, j, 100); }, // um ponto inteiro de uma vez
  subiuGeral(C, h, j, de, para) {
    h.evol = [{ j: j.id, nome: j.nome, de, para }].concat(h.evol || []).slice(0, 12); const t = h.clube && this.time(C, h.clube), base = !!t && t.base.includes(j); if (!base || para >= 60 && para % 3 === 0) guarda(h, { j: j.id, nome: j.nome, de, para, d: C.data, ...(base ? { b: 1 } : {}) });
    if (Math.floor(para / 5) > Math.floor(de / 5) && !base) this.noticia(C, '📈', `${j.nome}, ${j.idade} anos, não para de crescer: agora tem geral ${para}.`, 'clube');
    if (j.aposta !== undefined && t && !j.vingou && para >= Math.round(this.nivel(t))) { j.vingou = 1; if (this.torcer) this.torcer(h, 8); this.confianca(h, 5); this.noticia(C, '🌟', `A aposta deu certo: ${j.nome}, ${j.idade} anos, já joga no nível do time principal do ${t.nome}. Torcida e diretoria aplaudem ${h.nome}.`, 'clube', 'Aposta certeira'); this.conquista(C, '🌟', `${h.nome} apostou em ${j.nome} e revelou um titular`); (h.evoNovo.find(x => x.j === j.id) || {}).v = 1; }
  },
  // ---------- apostar em jovem ----------
  apostasDe(C, h) { const t = h && h.clube && this.time(C, h.clube); return t ? t.jogadores.filter(j => j.aposta !== undefined) : []; },
  podeApostar(C, h, j) { const v = this.apostasDe(C, h); return j.aposta !== undefined ? '' : j.idade > IDADE_APOSTA ? `Só dá para apostar em quem tem até ${IDADE_APOSTA} anos.` : v.length >= APOSTAS ? `Você já tem ${APOSTAS} apostas. Tire uma para escolher outra.` : ''; },
  apostar(C, h, j) { // liga e desliga; devolve a mensagem
    if (j.aposta !== undefined) { delete j.aposta; delete j.apS; j.moral = lim(j.moral - 6, 20, 100); return `${j.nome} deixou de ser uma aposta sua e ficou chateado.`; } const e = this.podeApostar(C, h, j); if (e) return e;
    j.aposta = 0; j.moral = lim(j.moral + 8, 20, 100); return `Você apostou em ${j.nome}! Ele aprende 30% mais rápido. Ponha para jogar: com ${MARCOS.join(', ')} jogos, o potencial dele sobe.`;
  },
  proximoMarco: j => MARCOS.find(m => m > (j.aposta || 0)) || null,
  jogoDaAposta(C, h, j, jogou) { // chamada depois de cada partida (elenco.js)
    if (j.aposta === undefined) return; if (!jogou) { if (j.lesao > 0 || j.suspenso > 0) return; j.apS = (j.apS || 0) + 1; if (j.apS % 7 === 0) { j.moral = lim(j.moral - 6, 20, 100); this.noticia(C, '⏱️', `${j.nome} era a grande aposta de ${h.nome}, mas não joga há ${j.apS} partidas. O garoto está frustrado.`, 'clube'); } return; }
    delete j.apS; j.aposta++; if (!MARCOS.includes(j.aposta) || j.pot >= 94) return; j.pot++; if (this.torcer) this.torcer(h, 2); this.confianca(h, 1); this.noticia(C, '💚', `${j.nome} faz ${j.aposta} jogos como aposta de ${h.nome} e o teto dele aumentou. A torcida gosta de ver garoto em campo.`, 'clube', 'Aposta no futuro');
  },
  // ---------- cada data: treino e resumo do mês ----------
  vidaDaData(C, c) {
    antes.vidaDaData.call(this, C, c); if (C.soCopa) return;
    C.humanos.forEach(h => { if (!h.clube) return; const t = this.time(C, h.clube); if (h.evoT !== t.id) { h.evoT = t.id; h.evoNovo = []; t.jogadores.forEach(j => { delete j.gm; delete j.ga; }); }
      for (const [v, base] of [[t.jogadores, false], [t.base, true]]) for (const j of v) { if (base && j.g0 === undefined) j.g0 = M.geral(j); if (j.gm === undefined) { j.gm = M.geral(j); j.ga = 0; } if (j.lesao > 0) continue; const k = CARGAS[cargaDe(j)]; if (k.cond && !base) j.cond = lim(j.cond + k.cond, 30, 100); this.somarXp(C, h, j, this.xpDoTreino(C, t, j, base)); }
      if ((C.data + 1) % mesDe(C) === 0) this.fecharMes(C, h, t);
    });
  },
  fecharMes(C, h, t) {
    const v = t.jogadores.concat(t.base).filter(j => j.gm !== undefined).map(j => ({ j: j.id, nome: j.nome, i: j.idade, de: j.gm, para: M.geral(j), q: j.ga || 0, ...(t.base.includes(j) ? { b: 1 } : {}) })), sobe = v.filter(x => x.para > x.de || x.q > 0 && x.para === x.de).sort((a, b) => (b.para - b.de) - (a.para - a.de) || (a.b || 0) - (b.b || 0) || b.q - a.q || b.para - a.para), cai = v.filter(x => x.para < x.de).sort((a, b) => (a.para - a.de) - (b.para - b.de));
    t.jogadores.concat(t.base).forEach(j => { j.gm = M.geral(j); j.ga = 0; }); const n = Math.round((C.data + 1) / mesDe(C)); h.mesEvo = { n, t: C.temporada, clube: t.id, pontos: sobe.reduce((s, x) => s + x.para - x.de, 0), quem: sobe.filter(x => x.para > x.de).length, qual: v.reduce((s, x) => s + x.q, 0), sobe: sobe.slice(0, 8), cai: cai.slice(0, 4), ver: 1 };
  },
  novaTemporada(C) {
    const r = antes.novaTemporada.call(this, C), limpa = j => { delete j.gm; delete j.ga; if (j.aposta !== undefined && j.idade > IDADE_APOSTA + 2) { delete j.aposta; delete j.apS; } if (planoDe(j) === 'corpo' && j.idade < 30) delete j.plano; };
    C.humanos.forEach(h => { h.mesEvo = null; h.evoNovo = []; const t = h.clube && this.time(C, h.clube); if (t) { t.jogadores.forEach(limpa); t.base.forEach(j => { limpa(j); j.g0 = M.geral(j); }); } }); if (C.eu) this.cadaEu(C, e => { e.mesEvo = null; e.mesBase = null; }); return r;
  },
  transferir(C, id, para, valor) { const x = this.indice(C).get(id), j = x && x.j, r = antes.transferir.call(this, C, id, para, valor); if (j && this.clubeDe(C, id) !== x.t) for (const k of ['aposta', 'apS', 'vingou', 'plano', 'gm', 'ga', 'ul']) delete j[k]; return r; },
  // ---------- modo jogador ----------
  ganhoEu(C) { const j = C.eu && this.eu(C), g = j ? M.geral(j) : 99; return this.ritmoEu(C) * (g < 72 ? 1.45 : g < 79 ? 1.25 : 1.1); }, // quem está começando cresce mais depressa; no topo, cada ponto é suado
  melhorGasto(C) { // onde um ponto rende mais no geral; null quando não dá para comprar nada que pese na posição
    const e = C.eu, j = this.eu(C), p = PESO[j.pos], v = Object.keys(p).filter(a => j.attr[a] < 97).map(a => ({ a, c: this.custoAttr(j.attr[a]) })).sort((x, y) => p[y.a] / y.c - p[x.a] / x.c || j.attr[x.a] - j.attr[y.a])[0]; return v && e.pts >= v.c ? v.a : null;
  },
  gastarMelhor(C) { // gasta tudo no que mais ajuda a posição; devolve { attr: quanto subiu }
    const o = {}; for (let k = 0; k < 300; k++) { const a = this.melhorGasto(C); if (!a || this.gastarPonto(C, a)) break; o[a] = (o[a] || 0) + 1; } return o;
  },
  geralEu(C) { const j = this.eu(C), e = C.eu, r = cru(j) - (M.geral(j) - .5), p = PESO[j.pos]; let n = 0, f = 0; for (const a in p) { n += p[a]; f += p[a] * (e.prog[a] || 0) / 100; } return Math.round(lim((r + f / n) * 100, 0, 99)); },
  treinarEu(C, k) { const j = this.eu(C), g = j && M.geral(j), a = j && { ...j.attr }, p = C.eu && { ...C.eu.prog }, r = antes.treinarEu.call(this, C, k); if (r && r.ok && r.nota) { r.barras = this.TREINOS_EU[k].a.map(x => ({ a: x, nome: D.ATTR_NOME[x], de: a[x], para: j.attr[x], p0: Math.round(p[x] || 0), p1: Math.round(C.eu.prog[x] || 0) })); if (M.geral(j) > g) r.geral = M.geral(j); } return r; },
  avancar(C, op) {
    if (!C.eu) return antes.avancar.call(this, C, op); this.cadaEu(C, e => { if (!e.mesBase) this.abrirMesEu(C, e); this.baseAnoEu(C, e); }); const G = new Map(); this.cadaEu(C, e => G.set(e, e.gVisto === undefined ? M.geral(this.eu(C)) : e.gVisto));
    const r = antes.avancar.call(this, C, op); this.cadaEu(C, e => { const j = this.eu(C); if (!j) return; if (e.autoPts) this.gastarMelhor(C); const g = M.geral(j), g0 = G.get(e); if (g > g0) guarda(e, { j: j.id, nome: j.nome, de: g0, para: g, d: C.data }); e.gVisto = g; this.baseAnoEu(C, e); if (!C.fim && C.data % mesDe(C) === 0) this.fecharMesEu(C, e, j); }); return r;
  },
  baseAnoEu(C, e) { const j = this.eu(C); if (j && (!e.g0a || e.g0a.t !== C.temporada)) e.g0a = { t: C.temporada, g: M.geral(j) }; },
  abrirMesEu(C, e) { const j = this.eu(C); if (j) e.mesBase = { g: M.geral(j), attr: { ...j.attr }, jogos: e.carreira.jogos, gols: e.carreira.gols, ass: e.carreira.assist }; },
  fecharMesEu(C, e, j) {
    const b = e.mesBase; if (b) { const nt = (e.hist || []).filter(u => u.jogou).slice(0, Math.max(0, e.carreira.jogos - b.jogos)); e.mesEvo = { n: Math.round(C.data / mesDe(C)), t: C.temporada, de: b.g, para: M.geral(j), q: Object.keys(b.attr).map(a => [a, b.attr[a], j.attr[a]]).filter(x => x[2] !== x[1]).sort((x, y) => (y[2] - y[1]) - (x[2] - x[1])), jogos: e.carreira.jogos - b.jogos, gols: e.carreira.gols - b.gols, ass: e.carreira.assist - b.ass, nota: nt.length ? r1(nt.reduce((s, u) => s + u.nota, 0) / nt.length) : 0, ver: 1 }; } this.abrirMesEu(C, e);
  },
  // ---------- para a tela ----------
  novidadesEvo(o) { const v = o && o.evoNovo || []; if (o) o.evoNovo = []; return v; }
});
raiz.WFM.Evolucao = { PLANOS, CARGAS, MARCOS, APOSTAS, ALEM, PESO, cru, mesDe };
if (typeof module !== 'undefined' && module.exports) module.exports = raiz.WFM.Evolucao;
})(typeof window !== 'undefined' ? window : globalThis);
