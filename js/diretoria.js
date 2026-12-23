/* DIRETORIA E AUXILIAR: reunião com o presidente, metas principais e secundárias, dinheiro extra conforme os resultados,
   prioridade de contratação e opinião do auxiliar em cada venda. Completa a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA, KC = raiz.WFM.COMPETICOES, NV = D.NIVEL_DIV;
const antes = {}; for (const k of ['definirMeta', 'novaTemporada', 'assumir', 'demitir', 'encerrar', 'vidaDaData']) antes[k] = K[k];
const BT = raiz.WFM.Textos || { lista: (k, r) => r, um: (C, k, r) => r }; // variações das frases: lib/textos-dados.js
const redondo = v => { const p = v >= 10000 ? 500 : v >= 1000 ? 50 : 10; return Math.max(p, Math.round(v / p) * p); };
const PLANO = { GOL: 2, ZAG: 4, LAT: 4, MEI: 7, ATA: 5 }, TIT = { GOL: 1, ZAG: 2, LAT: 2, MEI: 3, ATA: 3 }, SING = { GOL: 'goleiro', ZAG: 'zagueiro', LAT: 'lateral', MEI: 'meia', ATA: 'atacante' };
const jogosDe = (C, id, f) => { const r = []; for (const l of C.ligas) for (const d of l) for (const j of d) if (j.res && (j.casa === id || j.fora === id)) r.push(j); if (f) return r.filter(f); return r; };
const ganhou = (j, id) => j.res.vencedor === (j.casa === id ? 'CASA' : 'FORA');
const copasDo = (C, t) => (C.comps || ['copa']).filter(k => KC[k] && !KC[k].selecao && !KC[k].amistoso && C[k] && C[k].some(f => f.grupos ? f.grupos.some(g => g.ids.includes(t.id)) : f.conf.some(x => x.a === t.id || x.b === t.id) || (f.espera || []).includes(t.id)) || k === 'copa' && (C.copaEspera || []).includes(t.id));
const faseDe = (C, k, id) => { let n = -1; (C[k] || []).forEach((f, i) => { if (f.grupos ? f.grupos.some(g => g.ids.includes(id)) : f.conf.some(x => x.a === id || x.b === id)) n = i; }); return n; };

/* Metas secundárias: cria (texto e alvo) e mede (valor atual). menos = quanto menor, melhor */
const METAS = {
  copa: { ico: '🏆', mede: (C, h, t, m) => { const n = faseDe(C, m.comp, t.id), f = C[m.comp] && C[m.comp][n], camp = f && !f.grupos && n === KC[m.comp].fases.length - 1 && f.conf.some(x => x.vencedor === t.id); return camp ? 99 : n; }, diz: (C, m, v) => v >= 99 ? 'campeão!' : v < 0 ? 'ainda não entrou' : `está na fase: ${KC[m.comp].fases[v]}` },
  base: { ico: '🌱', mede: (C, h, t) => t.jogadores.filter(j => j.idade <= 21 && j.jogos >= 8).length, diz: (C, m, v) => `${v} de ${m.alvo}` },
  caixa: { ico: '💰', fim: 1, mede: (C, h, t) => t.caixa, diz: (C, m, v) => `hoje: ${K.dinheiro(v)}` },
  folha: { ico: '📉', menos: 1, fim: 1, mede: (C, h, t) => K.folha(t), diz: (C, m, v) => `hoje: ${K.dinheiro(v)}` },
  classico: { ico: '⚔️', mede: (C, h, t) => jogosDe(C, t.id, j => [j.casa, j.fora].includes(t.rival) && ganhou(j, t.id)).length, diz: (C, m, v) => v ? 'ganho!' : 'ainda não ganhou' },
  gols: { ico: '⚽', mede: (C, h, t) => jogosDe(C, t.id).reduce((s, j) => s + j.res.placar[j.casa === t.id ? 'CASA' : 'FORA'], 0), diz: (C, m, v) => `${v} de ${m.alvo}` },
  defesa: { ico: '🧱', menos: 1, fim: 1, mede: (C, h, t) => jogosDe(C, t.id).reduce((s, j) => s + j.res.placar[j.casa === t.id ? 'FORA' : 'CASA'], 0), diz: (C, m, v) => `${v} até agora, limite ${m.alvo}` },
  casa: { ico: '🏟️', mede: (C, h, t) => jogosDe(C, t.id, j => j.casa === t.id && ganhou(j, t.id)).length, diz: (C, m, v) => `${v} de ${m.alvo}` },
  torcida: { ico: '📣', fim: 1, mede: (C, h) => Math.round(K.fe(h)), diz: (C, m, v) => `hoje: ${v} de 100` },
  venda: { ico: '🤝', mede: (C, h, t) => (t.fin && t.fin.Vendas) || 0, diz: (C, m, v) => `${K.dinheiro(v)} até agora` }
};

Object.assign(K, {
  presidente(C, t) { return D.criarJogador('x', 'MEI', 50, 60, M.criarRng(M.hash(C.seed, t.id, 'presidente')), t.pais || (D.LIGAS[t.div] || {}).pais || 'Brasil').nome; },
  // ---------- metas ----------
  criarMetas(C, h) {
    const t = this.time(C, h.clube); if (!t || !h.meta) return; const r = this.rng(C, 'metas', t.id, C.data), ord = C.times.filter(x => x.div === t.div).sort((a, b) => this.nivel(b) - this.nivel(a)), e = ord.indexOf(t) + 1, n = (C.ligas[t.div] || []).length || 38, meio = C.data > C.calendario.length * .35, v = [];
    v.push({ k: 'liga', p: 1, ico: '📊', txt: `${this.nomeDiv(t.div)}: ${h.meta.txt}` });
    const copas = copasDo(C, t), cont = copas.find(k => !KC[k].nacional && k !== 'copa'), nac = copas.find(k => k === 'copa' || KC[k].nacional), alvoCopa = k => { const F = KC[k].fases.length, agora = Math.max(0, faseDe(C, k, t.id)), forte = this.nivel(t) >= 80 || t.div < 4 && e <= 5; return M.clamp(agora + (forte ? 2 : 1) + (e <= 3 ? 1 : 0), 1, F - 1); };
    if (!meio) for (const [k, p] of [[cont, 1], [nac, cont ? 0 : 1]]) if (k) { const a = alvoCopa(k); v.push({ k: 'copa', p, ico: '🏆', comp: k, alvo: a, txt: `${this.curtoComp(k)}: ${(f => /^(Oitavas|Quartas|Playoffs)/.test(f) ? 'chegar ' + (f[0] === 'P' ? 'aos ' : 'às ') : /^Fase/.test(f) ? 'jogar a ' : 'chegar à ')(KC[k].fases[a])}${KC[k].fases[a][0].toLowerCase()}${KC[k].fases[a].slice(1)}` }); }
    const op = [['base', 3, () => ({ alvo: 2, txt: 'Usar 2 garotos de até 21 anos em pelo menos 8 jogos cada' })], ['caixa', 2, () => { const a = redondo(Math.max(t.caixa * .6, E.caixaInicial[t.div] * this.porte(t) * .5)); return { alvo: a, txt: `Terminar o ano com ${this.dinheiro(a)} ou mais no caixa` }; }], ['folha', 1.5, () => { const a = redondo(this.folha(t) * 1.15); return { alvo: a, txt: `Manter a folha de salários até ${this.dinheiro(a)}` }; }],
      ['gols', 1.5, () => { const a = Math.round((e <= 6 ? 1.6 : e <= 13 ? 1.3 : 1.05) * (meio ? n - this.jogou(C, t) : n)) + (meio ? METAS.gols.mede(C, h, t) : 0); return { alvo: a, txt: `Marcar ${a} gols na liga` }; }], ['defesa', 1.5, () => { const a = Math.round((e <= 6 ? 1 : e <= 13 ? 1.25 : 1.5) * n); return { alvo: a, txt: `Sofrer no máximo ${a} gols na liga` }; }], ['casa', 1.5, () => { const a = Math.max(2, Math.round((e <= 6 ? .6 : e <= 13 ? .45 : .35) * n / 2)); return { alvo: a, txt: `Vencer ${a} jogos da liga em casa` }; }],
      ['torcida', 1.5, () => ({ alvo: 65, txt: 'Terminar o ano com a torcida do nosso lado (65 de 100)' })]];
    if (t.rival && (this.time(C, t.rival) || {}).div === t.div) op.push(['classico', 4, () => ({ alvo: 1, txt: `Vencer o clássico contra o ${this.time(C, t.rival).nome}` })]); if (NV[t.div] <= 72) op.push(['venda', 2, () => { const a = redondo(E.tv[t.div] * this.porte(t) * .12); return { alvo: a, txt: `Vender jogadores e trazer ${this.dinheiro(a)}` }; }]);
    const pool = op.filter(x => !(meio && ['defesa', 'casa', 'base'].includes(x[0]))); for (let i = 0; i < 3 && pool.length; i++) { const x = r.peso(pool, y => y[1]); pool.splice(pool.indexOf(x), 1); v.push({ k: x[0], p: 0, ico: METAS[x[0]].ico, ...x[2]() }); }
    h.metas = v; h.reuniao = { clube: t.id, ano: C.temporada, visto: 0, quem: this.presidente(C, t), e };
  },
  jogou: (C, t) => jogosDe(C, t.id).length,
  medirMeta(C, h, m) { // { ok, diz, pct }
    const t = this.time(C, h.clube); if (!t) return { ok: false, diz: '', pct: 0 };
    if (m.k === 'liga') { const tab = this.tabela(C, t.div), p = tab.findIndex(l => l.id === t.id) + 1, jogou = tab[0] && tab[0].j > 0; return { ok: jogou && p <= h.meta.pos, diz: jogou ? `hoje: ${p}º lugar` : 'a liga ainda não começou', pct: jogou ? M.clamp(1 - (p - h.meta.pos) / 10, 0, 1) : 0 }; }
    const x = METAS[m.k]; if (!x) return { ok: false, diz: '', pct: 0 }; const v = x.mede(C, h, t, m), ok = x.menos ? v <= m.alvo : v >= m.alvo; return { ok, diz: x.diz(C, m, v), pct: x.menos ? (ok ? 1 : M.clamp(m.alvo / Math.max(1, v), 0, 1)) : M.clamp(Math.max(0, v) / Math.max(1, m.alvo), 0, 1), fim: !!x.fim };
  },
  metasDe(C, h) { if (!h.clube) return []; if (!h.metas) this.criarMetas(C, h); return (h.metas || []).map(m => ({ ...m, ...this.medirMeta(C, h, m) })); },
  falaPresidente(C, h) {
    const t = this.time(C, h.clube), e = (h.reuniao || {}).e || 10, r = this.rng(C, 'fala presidente', t.id), v = e <= 3 ? ['Aqui só se fala em título. A torcida espera isso e eu também.', 'Montamos um elenco para ganhar. Quero ver a taça na nossa sala.'] : e <= 9 ? ['Queremos brigar lá em cima, sem loucura nas contas.', 'O clube cresceu. Está na hora de incomodar os grandes.'] : e <= 15 ? ['Preciso de um ano tranquilo, com o clube em ordem.', 'Sem susto: some pontos cedo e o resto vem.'] : ['Nossa briga é para não cair. Todo ponto vale ouro.', 'Ninguém acredita na gente lá fora. Prove que estão errados.']; return r.item(BT.lista('presidente.' + (e <= 3 ? 'titulo' : e <= 9 ? 'alto' : e <= 15 ? 'meio' : 'baixo'), v));
  },
  definirMeta(C, h) { antes.definirMeta.call(this, C, h); h.metas = null; h.ajuda = null; },
  novaTemporada(C) { const r = antes.novaTemporada.call(this, C); C.humanos.forEach(h => { h.balanco = null; if (h.clube) { this.criarMetas(C, h); if (h.bonus) { this.aporte(C, h, h.bonus, 'Prêmio pela última temporada'); h.bonus = 0; } } }); return r; },
  assumir(C, h, id) { const ok = antes.assumir.call(this, C, h, id); if (ok && !C.fim && C.calendario) this.criarMetas(C, h); return ok; },
  demitir(C, h, motivo) { antes.demitir.call(this, C, h, motivo); h.metas = h.reuniao = h.bonus = h.ajuda = null; },
  // ---------- dinheiro da diretoria ----------
  aporte(C, h, v, motivo) { const t = this.time(C, h.clube); v = redondo(v); this.lancar(t, 'Aporte da diretoria', v); h.aporte = { v, motivo, d: C.data }; this.noticia(C, '💰', BT.um(C, 'diretoria.aporte', `A diretoria do ${t.nome} põe ${this.dinheiro(v)} no caixa. Motivo: ${motivo.toLowerCase()}.`, { t: t.nome, v: this.dinheiro(v), m: motivo.toLowerCase() }), 'clube', 'Diretoria'); },
  cota(C, h) { const t = this.time(C, h.clube); return E.tv[t.div] * this.porte(t) * .16; },
  pedirDinheiro(C, h, motivo) { // um pedido por janela; quem está bem na fita ouve sim
    const t = this.time(C, h.clube), m = Math.floor(C.calendario.length / 2), ja = C.data < m ? 1 : 2; if (h.ajuda === ja) return { ok: false, msg: 'A diretoria já respondeu nesta parte da temporada. Tente de novo na próxima janela.' }; h.ajuda = ja;
    const v = this.metasDe(C, h), bem = v.filter(x => x.ok).length / Math.max(1, v.length), ch = M.clamp((h.conf - 35) / 75 + bem * .25 + (motivo === 'obra' ? .1 : 0) - (t.caixa > E.caixaInicial[t.div] * this.porte(t) * 2 ? .3 : 0), .04, .92);
    if (this.rng(C, 'pedir dinheiro', t.id, C.data).chance(ch)) { const x = this.cota(C, h) * (.7 + h.conf / 130); this.aporte(C, h, x, motivo === 'obra' ? 'Investir no clube' : motivo === 'contas' ? 'Fechar as contas' : 'Contratar reforços'); this.confianca(h, -3); return { ok: true, v: redondo(x), msg: BT.um(C, 'diretoria.liberou', `O presidente liberou ${this.dinheiro(redondo(x))}. Ele espera ver resultado.`, { v: this.dinheiro(redondo(x)) }) }; }
    this.confianca(h, -2); return { ok: false, msg: h.conf < 50 ? BT.um(C, 'diretoria.negouRuim', 'O presidente foi direto: “Primeiro os resultados, depois a gente fala de dinheiro.”') : BT.um(C, 'diretoria.negou', 'O presidente disse que o momento pede cautela. Desta vez, não.') };
  },
  vidaDaData(C, c) {
    antes.vidaDaData.call(this, C, c); if (C.soCopa) return; const meio = Math.floor(C.calendario.length / 2) - 1; if (C.data !== meio) return;
    C.humanos.forEach(h => { if (!h.clube || h.jogos < 6) return; const t = this.time(C, h.clube), m = this.metasDe(C, h), liga = m.find(x => x.k === 'liga'), bons = m.filter(x => x.ok).length; if (liga && liga.ok && h.conf >= 58) this.aporte(C, h, this.cota(C, h) * (.8 + bons * .18), 'A boa campanha no primeiro turno'); else if (liga && !liga.ok && h.conf < 45) { const corte = redondo(this.cota(C, h) * .35); if (t.caixa > corte * 3) { this.lancar(t, 'Corte da diretoria', -corte); this.noticia(C, '✂️', BT.um(C, 'diretoria.corte', `Resultados abaixo da meta: a diretoria do ${t.nome} corta ${this.dinheiro(corte)} da verba do futebol.`, { t: t.nome, v: this.dinheiro(corte) }), 'clube', 'Diretoria'); } } });
  },
  encerrar(C) { // a prestação de contas é feita antes de mudar qualquer coisa
    const contas = new Map(); C.humanos.forEach(h => { if (h.clube) contas.set(h, { clube: h.clube, v: this.metasDe(C, h), jogos: h.jogos }); }); antes.encerrar.call(this, C);
    for (const [h, x] of contas) { h.balanco = x.v.map(m => ({ ico: m.ico, txt: m.txt, p: m.p, ok: m.ok, diz: m.diz })); if (h.clube !== x.clube || x.jogos < 10) continue; let b = 0; x.v.forEach(m => { if (m.k === 'liga') { if (m.ok) b += 1; return; } this.confianca(h, m.ok ? (m.p ? 8 : 4) : m.p ? -5 : -1); if (m.ok) { b += m.p ? .7 : .3; this.moralizar(C, h, m.p ? 2 : .8); } }); if (b) h.bonus = this.cota(C, h) * b; const n = x.v.filter(m => m.ok).length; this.noticia(C, n * 2 >= x.v.length ? '👏' : '📋', BT.um(C, 'diretoria.balanco', `Balanço da diretoria do ${this.time(C, h.clube).nome}: ${n} de ${x.v.length} metas cumpridas.`, { t: this.time(C, h.clube).nome, n, x: x.v.length }) + (b ? ' Haverá dinheiro extra para o ano que vem.' : ''), 'clube', 'Diretoria'); }
  },
  // ---------- auxiliar: o que contratar primeiro ----------
  prioridades(C, h) {
    const t = this.time(C, h.clube), nv = this.nivel(t), fim = new Set(this.vencendo(C, h).map(j => j.id)), v = Object.keys(PLANO).map(p => {
      const g = t.jogadores.filter(j => j.pos === p), ex = t.jogadores.filter(j => j.pos !== p && M.outrasPos(j).includes(p)), o = g.slice().sort((a, b) => M.geral(b) - M.geral(a)), top = o.slice(0, TIT[p]), med = top.length ? top.reduce((s, j) => s + M.geral(j), 0) / top.length : 40, velhos = top.filter(j => j.idade >= 33).length, saem = top.filter(j => fim.has(j.id)).length, fora = top.filter(j => j.lesao > 3).length, por = []; let n = 0;
      if (g.length < PLANO[p]) { const f = PLANO[p] - g.length; n += f * 13 - Math.min(f, ex.length) * 4; por.push(g.length < PLANO[p] - 1 ? `só temos ${g.length} para a função` : 'falta um reserva'); } if (med < nv - 1) { n += (nv - med) * 7; por.push(`os titulares têm média ${Math.round(med)} e o time joga perto de ${Math.round(nv)}`); } if (velhos) { n += velhos * 9; por.push(velhos > 1 ? `${velhos} titulares passaram dos 33 anos` : `${top.find(j => j.idade >= 33).nome} já tem ${top.find(j => j.idade >= 33).idade} anos`); } if (saem) { n += saem * 12; por.push(saem > 1 ? `${saem} titulares ficam sem contrato no fim do ano` : 'um titular fica sem contrato no fim do ano'); } if (fora) { n += fora * 8; por.push('há titular machucado por várias partidas'); }
      const lados = p === 'LAT' ? ['esq', 'dir'].filter(l => !o.slice(0, 3).some(j => this.prefere(j) === l)) : []; if (lados.length) { n += 12; por.push(`ninguém rende na lateral ${lados[0] === 'esq' ? 'esquerda' : 'direita'}`); }
      return { p, n, por, med: Math.round(med), qtd: g.length, nome: lados.length ? `lateral ${lados[0] === 'esq' ? 'esquerdo' : 'direito'}` : SING[p] };
    }).sort((a, b) => b.n - a.n); v.forEach(x => x.nivel = x.n >= 26 ? 'urgente' : x.n >= 12 ? 'importante' : 'tranquilo');
    const cx = t.caixa, ref = E.caixaInicial[t.div] * this.porte(t), folga = (E.tv[t.div] + E.patrocinio[t.div]) * this.porte(t) - this.folha(t), cond = cx < 0 ? 'vermelho' : cx < ref * .3 ? 'curto' : cx < ref * 1.3 ? 'normal' : 'cheio', teto = redondo(Math.max(0, cx * (v[0].n >= 26 ? .6 : .4)));
    const conselho = cond === 'vermelho' ? 'Estamos no vermelho: primeiro venda alguém, depois contrate. Só jogador sem clube cabe agora.' : cond === 'curto' ? 'O dinheiro é curto: prefira jogador sem clube, em fim de contrato ou garoto da base.' : cond === 'normal' ? `Dá para contratar com calma. Eu não passaria de ${this.dinheiro(teto)} em um jogador só.` : `O caixa está forte. Dá para buscar um titular de até ${this.dinheiro(teto)}.`;
    return { lista: v, principal: v[0], cond, teto, folga, conselho, aberta: this.janela(C), nivel: Math.round(nv), cheio: t.jogadores.length >= E.elencoMax };
  },
  opiniaoCompra(C, h, id, preco) { // a contratação combina com o que o time precisa?
    const j = this.jogador(C, id), t = this.time(C, h.clube); if (!j || !t) return null; const P = this.prioridades(C, h), k = P.lista.findIndex(x => x.p === j.pos), x = P.lista[k], g = M.geral(j), pior = t.jogadores.filter(y => y.pos === j.pos).map(M.geral).sort((a, b) => b - a)[TIT[j.pos] - 1] || 30;
    if (preco > t.caixa * .8) return { v: 'nao', txt: `Custa quase tudo que temos (${this.dinheiro(t.caixa)}). Eu não faria.` }; if (g >= pior + 2 && k <= 1) return { v: 'sim', txt: `É o que precisamos: ${x.nome} é prioridade (${x.nivel}) e ele chega para ser titular.` }; if (g >= pior + 2) return { v: 'sim', txt: `Entra no time titular. Mas a nossa maior necessidade é ${P.principal.nome}.` };
    if (j.idade <= 21 && j.pot >= P.nivel + 3) return { v: 'talvez', txt: 'Hoje é reserva, mas tem muito para crescer. Bom investimento se o preço for justo.' }; if (k === 0) return { v: 'talvez', txt: `Ajuda a completar a posição, mas não é melhor que os titulares (${pior}).` }; return { v: 'nao', txt: `Seria reserva. Eu guardaria o dinheiro para contratar ${P.principal.nome}.` };
  },
  opiniaoVenda(C, t, j, valor, comprador) { // v: vende, segura ou pede (mais)
    const g = M.geral(j), nv = this.nivel(t), vale = this.valor(j), r = (valor || vale) / Math.max(1, vale), igual = t.jogadores.filter(x => x.pos === j.pos), lugar = igual.filter(x => x !== j && M.geral(x) > g).length + 1, tit = lugar <= TIT[j.pos], falta = igual.length <= PLANO[j.pos] - 1, rival = comprador && (t.rival === comprador.id || comprador.rival === t.id), fim = j.fim !== undefined && j.fim <= C.temporada, R = (v, txt) => ({ v, txt }), com = valor ? ` A oferta é ${r >= 1.3 ? 'muito boa' : r >= 1 ? 'justa' : 'baixa'}: ele vale ${this.dinheiro(vale)}.` : ` Ele vale ${this.dinheiro(vale)}.`;
    if (!this.podeSair(t, j)) return R('segura', 'Não dá: o elenco ficaria sem gente para jogar.'); if (this.fiel && this.fiel(j, t)) return R('segura', 'Ele quer se aposentar aqui e a torcida ama esse jogador. Eu não mexeria.');
    if (rival && r < 1.8) return R('segura', `Para o rival, só por uma fortuna. A torcida não vai perdoar.${com}`); if (t.caixa < 0 && r >= .95) return R('vende', `Estamos no vermelho e esse dinheiro salva as contas.${com}`);
    if (j.idade <= 22 && j.pot >= g + 5 && r < 1.7) return R('segura', `Tem ${j.idade} anos e ainda vai valorizar muito. Segure mais um pouco.${com}`); if (tit && g >= nv + 3 && r < 1.45) return R(r >= 1.1 ? 'pede' : 'segura', `É um dos melhores do time. Só sai por um valor muito acima do normal.${com}`);
    if (fim) return R('vende', `O contrato acaba no fim do ano: se não vender agora, sai de graça.${com}`); if (tit && falta) return R('segura', `É titular e não temos substituto. Contrate outro antes.${com}`);
    if (j.idade >= 31 && r >= .9) return R('vende', `Com ${j.idade} anos, o valor dele só cai daqui para a frente.${com}`); if (!tit && r >= .95) return R('vende', `É a ${lugar}ª opção da posição e o dinheiro ajuda em outro setor.${com}`); if (r >= 1.35) return R('vende', `Essa chance não aparece todo dia. Com esse dinheiro, eu trago outro do mesmo nível.${com}`);
    return valor ? R('pede', `Dá para negociar. Peça mais antes de fechar.${com}`) : R(tit ? 'segura' : 'pede', `${tit ? 'É titular. Só venda com proposta boa.' : 'Pode sair, se o preço for bom.'}${com}`);
  }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
