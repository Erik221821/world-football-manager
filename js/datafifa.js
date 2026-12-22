/* DATA FIFA: seleções jogam só contra seleções. Janelas em toda temporada, eliminatórias da Copa, Copa América, Eurocopa,
   Copa Africana, Copa da Ásia, Copa Ouro, Ligas das Nações, ranking e o cargo de técnico de seleção. Completa a Carreira; sem tela.
   O ciclo tem quatro anos: Copa do Mundo, copas de África, Ásia e Copa Ouro, Copa América e Eurocopa, fim das eliminatórias. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, KC = raiz.WFM.COMPETICOES; if (!D.SELECOES || !D.SELECOES_MAIS || !KC.elcon) return;
const antes = {}; for (const k of ['limparVida', 'montarCopas', 'montarCalendario', 'fecharParte', 'registrar', 'avaliarJogo', 'podeEscolherSelecao', 'assumirSelecao', 'podeConvocar', 'convocar', 'vidaDaData', 'encerrar', 'novaTemporada', 'importancia', 'demitir', 'nomeData']) antes[k] = K[k];
const TODAS = D.SELECOES.concat(D.SELECOES_MAIS), VAGAS = { UEFA: 16, CAF: 10, AFC: 9, CONCACAF: 6, CONMEBOL: 6, OFC: 1 }, ELIM = ['elcon', 'eleur', 'elafr', 'elasi', 'elcnc', 'eloce'];
const JANELAS = { completa: [4, 13, 24, 29, 34], curta: [2, 5, 10, 13, 16] }; // depois de quais rodadas da liga os clubes param
const embaralhar = (v, rng) => { v = v.slice(); for (let i = v.length - 1; i > 0; i--) { const k = rng.int(i + 1); [v[i], v[k]] = [v[k], v[i]]; } return v; };
let plano = null;
Object.assign(K, {
  TODAS_SELECOES: TODAS, ELIMINATORIAS: ELIM,
  ehSelecao: comp => !!(KC[comp] && KC[comp].selecao),
  compsSelecao(C) { return this.listaComps(C).filter(k => this.ehSelecao(k) && C[k]); },
  pontosFifa(C, id) { const r = C.sel && C.sel.rank; return r && r[id] || 1000 + Math.round((((TODAS.find(s => s.id === id) || {}).forca || 65) - 60) * 28); },
  rankingFifa(C) { return (C.selecoes || []).map(t => ({ t, p: this.pontosFifa(C, t.id) })).sort((a, b) => b.p - a.p || (a.t.id < b.t.id ? -1 : 1)); },
  daConf(C, conf) { return TODAS.filter(s => D.CONF[s.id] === conf).map(s => s.id).sort((a, b) => this.pontosFifa(C, b) - this.pontosFifa(C, a) || (a < b ? -1 : 1)); },
  montarCopas(C, rng) {
    const f = (C.temporada - 1) % 4, guarda = {}; for (const k of f === 1 ? ['nlu', 'nlc'] : f === 2 ? ['elcon'] : f === 3 ? ['elcon', 'nlu', ...ELIM.slice(1)] : []) if (C[k] && C[k].length) guarda[k] = C[k]; // campanhas que atravessam o ano
    antes.montarCopas.call(this, C, rng); for (const k in KC) if (KC[k].selecao && k !== 'cm') C[k] = guarda[k] || null; plano = null; if (C.comps) this.montarSelecoes(C, f);
  },
  grupos(C, comp, G, unico, nomes) { // turno único ou ida e volta, com grupos já definidos
    const rng = this.rng(C, 'grupos', comp), turnos = G.map(g => this.rodadasLiga(g, rng, unico)), n = Math.max(...turnos.map(t => t.length)), rodadas = Array.from({ length: n }, (_, r) => G.flatMap((g, k) => (turnos[k][r] || []).map(([casa, fora], i) => ({ id: `T${C.temporada}${comp}g${k + 1}r${r + 1}-${i + 1}`, comp, fase: 0, grupo: k, rodada: r + 1, casa, fora, res: null }))));
    C[comp] = [{ nome: KC[comp].fases[0], grupos: G.map((g, i) => ({ nome: nomes ? nomes[i] : G.length > 1 ? 'Grupo ' + String.fromCharCode(65 + i) : 'Classificação', ids: g })), rodadas }];
  },
  potes(ids, n, rng) { const G = Array.from({ length: n }, () => []); for (let p = 0; p * n < ids.length; p++) embaralhar(ids.slice(p * n, p * n + n), rng).forEach((id, i) => G[i].push(id)); return G; },
  montarSelecoes(C, f) {
    const S = C.sel = C.sel || { rank: {}, vagas: {} }, rng = this.rng(C, 'selecoes'), curta = !!C.curta, conf = k => this.daConf(C, k), N = curta ? 5 : 10, datas = Array.from({ length: N }, () => []), pausa = [], de = s => curta ? s >> 1 : s;
    if (!C.selecoes) this.convocarTodas(C);
    const poe = (comp, ini, fim) => { const R = C[comp][0].rodadas; let r = R.findIndex(x => x.some(j => !j.res)); if (r < 0) return; for (let d = de(ini); d <= (fim === undefined ? 99 : de(fim)) && r < R.length; d++, r++) { if (!datas[d]) datas[d] = []; datas[d].push({ comp, i: 0, rodada: r }); } };
    const torneio = (comp, ids, n) => { C[comp] = []; this.faseGrupos(C, comp, ids, rng); this.datasDeTorneio(C, comp).forEach((p, d) => (pausa[d] = pausa[d] || []).push(p)); }, finais = k => { if (C[k] && C[k].length > 1) [1, 2].forEach(i => datas[i - 1].push({ comp: k, i, perna: 0 })); };
    const liga = (comp, G, nomes) => this.grupos(C, comp, G, curta, nomes);
    if (f === 0 || f === 2) { const u = conf('UEFA'), G = [0, 1, 2].flatMap(l => this.potes(u.slice(l * 8, l * 8 + 8), 2, rng)); liga('nlu', G, ['A', 'B', 'C'].flatMap(l => [1, 2].map(n => `Liga ${l}, grupo ${n}`))); poe('nlu', 4, 9); }
    if (f === 0) { liga('nlc', this.potes(conf('CONCACAF'), 3, rng)); poe('nlc', 4, 9); }
    if (f === 1) { finais('nlu'); finais('nlc'); torneio('ouro', conf('CONCACAF')); torneio('can', conf('CAF')); torneio('asi', conf('AFC')); }
    if (f === 2) { torneio('eur', conf('UEFA')); torneio('cam', conf('CONMEBOL').concat(conf('CONCACAF').slice(0, 6))); }
    if (f === 3) finais('nlu');
    if (f > 0) { if (!C.elcon) this.grupos(C, 'elcon', [conf('CONMEBOL')], curta || f > 1); if (f === 3) poe('elcon', 0); else poe('elcon', 4, 9); if (f === 1) S.vagas = {}; }
    const elim = (k, c, n) => { if (!C[k]) this.grupos(C, k, this.potes(conf(c), n, rng), curta); }, el = (k, i) => { if (C[k][0].rodadas.some(r => r.some(j => !j.res))) poe(k, i); };
    if (f === 2 || f === 3) { elim('elafr', 'CAF', 4); elim('elcnc', 'CONCACAF', 3); if (f === 2) { poe('elafr', 4, 9); poe('elcnc', 4, 9); } else { el('elafr', 2); el('elcnc', 2); } }
    if (f === 3) { elim('eleur', 'UEFA', 6); elim('elasi', 'AFC', 4); elim('eloce', 'OFC', 1); poe('eleur', curta ? 4 : 2); poe('elasi', 2); poe('eloce', 2); }
    // quem está de folga faz amistoso na data FIFA
    const ids = TODAS.map(s => s.id), amis = datas.map((ps, d) => {
      const ocup = new Set(ps.flatMap(p => p.i ? C[p.comp][1].conf.flatMap(x => [x.a, x.b]) : C[p.comp][0].rodadas[p.rodada].flatMap(j => [j.casa, j.fora]))), v = ids.filter(x => !ocup.has(x)).sort((a, b) => this.pontosFifa(C, b) - this.pontosFifa(C, a) + (rng() - .5) * 240), js = [];
      while (v.length > 1) { const a = v.shift(); let k = v.slice(0, 8).findIndex(b => D.CONF[b] !== D.CONF[a]); if (k < 0) k = 0; const b = v.splice(k, 1)[0], vira = rng.chance(.5); js.push({ id: `T${C.temporada}fifaa${d + 1}-${js.length + 1}`, comp: 'fifa', fase: 0, grupo: 0, rodada: d + 1, casa: vira ? b : a, fora: vira ? a : b, res: null }); } return js;
    });
    C.fifa = [{ nome: 'Amistosos', grupos: [{ nome: 'Amistosos', ids }], rodadas: amis }]; amis.forEach((js, d) => { if (js.length) datas[d].push({ comp: 'fifa', i: 0, rodada: d }); });
    for (const k in KC) if (KC[k].selecao && C[k] && !C.comps.includes(k)) C.comps.push(k); plano = { de: C, datas, pausa };
  },
  montarCalendario(C) { // encaixa as janelas entre as rodadas da liga
    antes.montarCalendario.call(this, C); if (!plano || plano.de !== C) return; const J = JANELAS[C.curta ? 'curta' : 'completa'], n = C.curta ? 1 : 2, cal = raiz.WFM.CALENDARIO[C.curta ? 'curta' : 'completa'], r = [], mete = v => v.forEach(partes => { if (partes && partes.length) r.push({ comp: 'meio', fifa: 1, partes }); });
    for (const c of C.calendario) { r.push(c); if (c.comp !== 'liga') continue; const k = J.indexOf(c.i + 1); if (k >= 0) mete(plano.datas.slice(k * n, k * n + n).concat(k === J.length - 1 ? plano.datas.slice(J.length * n) : [])); if (c.i + 1 === cal.pausa) mete(plano.pausa); }
    C.calendario = r; plano = null;
  },
  nomeData(C, d) {
    const c = C.calendario[d === undefined ? C.data : d]; if (!c || !c.fifa) return antes.nomeData.call(this, C, d); const js = this.jogosDaData(C, d), eu = js.find(j => C.humanos.some(h => h.selecao && (j.casa === h.selecao || j.fora === h.selecao))); if (eu) return this.nomeJogo(C, eu);
    const v = [...new Set(c.partes.filter(p => p.comp !== 'fifa').map(p => ELIM.includes(p.comp) ? 'Eliminatórias da Copa' : KC[p.comp].curto))]; return c.partes.some(p => p.comp === 'fifa') || v.some(x => x === 'Eliminatórias da Copa') ? 'Data FIFA' + (v.length ? ': ' + v.slice(0, 2).join(' e ') : ': amistosos de seleções') : v.join(', ');
  },
  // ---------- quando uma fase termina ----------
  fecharParte(C, p) {
    const R = KC[p.comp], T = C[p.comp], f = T && T[p.i]; if (!R.selecao || p.comp === 'cm' || !f) return antes.fecharParte.call(this, C, p); if (R.amistoso || f.fechada) return; if (!f.rodadas) return antes.fecharParte.call(this, C, p); if (!R.eliminatoria && !R.nacoes) return antes.fecharParte.call(this, C, p);
    if (T[1] || !f.rodadas.every(r => r.every(j => j.res))) return; const forca = (a, b) => b.p - a.p || b.sg - a.sg || b.gp - a.gp || (a.id < b.id ? -1 : 1), tabs = f.grupos.map((_, g) => this.tabelaGrupo(C, p.comp, g)); f.fechada = true;
    if (R.eliminatoria) {
      const v = []; for (let k = 0; v.length < R.vagasCopa; k++) v.push(...tabs.map(t => t[k]).filter(Boolean).sort(forca).map(l => l.id)); v.length = R.vagasCopa; C.sel.vagas[R.conf] = v; f.vagas = v;
      const ano = raiz.WFM.ANOS.primeiro + C.temporada, nomes = v.map(id => this.time(C, id).nome); this.noticia(C, '🌍', `Classificados para a Copa do Mundo (${D.CONF_NOME[R.conf]}): ${nomes.slice(0, -1).join(', ')}${nomes.length > 1 ? ' e ' : ''}${nomes[nomes.length - 1]}.`, 'geral', 'Copa de ' + (ano + 3 - (C.temporada - 1) % 4));
      C.humanos.forEach(h => { if (!h.selecao || D.CONF[h.selecao] !== R.conf) return; const ok = v.includes(h.selecao), t = this.time(C, h.selecao); this.notaSelecao(h, ok ? 25 : -60); if (ok) this.moralizar(C, h, 7); this.noticia(C, ok ? '🎉' : '💔', ok ? `${t.nome} está na Copa do Mundo! O país comemora nas ruas.` : `${t.nome} está fora da Copa do Mundo. O país cobra explicações.`, 'geral'); }); return;
    }
    const l = tabs.slice(0, p.comp === 'nlu' ? 2 : 3), v = p.comp === 'nlu' ? [l[0][0].id, l[1][1].id, l[1][0].id, l[0][1].id] : (o => [o[0].id, o[3].id, o[1].id, o[2].id])(l.map(t => t[0]).sort(forca).concat(l.map(t => t[1]).sort(forca)[0])); this.criarFase(C, v, p.comp);
    this.noticia(C, '🏅', `Semifinais da ${R.curto}: ${v.map(id => this.time(C, id).nome).join(', ')}. Os jogos são no começo do ano que vem.`, 'geral');
  },
  vagasDaCopa(C) { const S = C.sel || { vagas: {} }, v = []; for (const c in VAGAS) v.push(...(S.vagas[c] || []).concat(this.daConf(C, c).filter(id => !(S.vagas[c] || []).includes(id))).slice(0, VAGAS[c])); return v; },
  // ---------- o que o jogo de seleção muda ----------
  registrar(C, jogo, partida, disputa) {
    if (jogo.res || !this.ehSelecao(jogo.comp)) return antes.registrar.call(this, C, jogo, partida, disputa); const r = antes.registrar.call(this, C, jogo, partida, disputa); if (C.soCopa || !C.sel) return r;
    const RJ = M.resumo(partida).jogadores, R = KC[jogo.comp], a = this.pontosFifa(C, jogo.casa), b = this.pontosFifa(C, jogo.fora), k = R.amistoso ? 8 : jogo.comp === 'cm' ? 50 : R.neutro ? 35 : 22, e = 1 / (1 + Math.pow(10, (b - a - (R.neutro ? 0 : 60)) / 600)), s = r.vencedor === 'CASA' ? 1 : r.vencedor ? 0 : .5, d = Math.round(k * (s - e)); C.sel.rank[jogo.casa] = a + d; C.sel.rank[jogo.fora] = b - d;
    for (const L of ['CASA', 'FORA']) for (const j of this.time(C, jogo[L.toLowerCase()]).jogadores) { // o convocado volta ao clube mais cansado, feliz ou machucado
      const st = partida.estado[j.id]; if (!j.origem || !st) continue; const x = this.indice(C).get(j.origem); if (!x || !x.t || x.t.selecao) continue; const o = x.j, hum = this.humano(C, x.t.id); o.cond = Math.max(55, o.cond - 7); const n = (RJ[j.id] || {}).gols || 0;
      if (n) { o.moral = Math.min(100, o.moral + 3); if (hum) this.noticia(C, '🌍', `${o.nome}, do ${x.t.nome}, marca ${n > 1 ? n + ' gols' : 'um gol'} pela seleção (${this.time(C, jogo[L.toLowerCase()]).nome}).`, 'clube'); } if (j.lesao > 2 && !o.lesao) { o.lesao = Math.min(3, j.lesao); if (hum) this.noticia(C, '🩹', `${o.nome} volta machucado da seleção e desfalca o ${x.t.nome}.`, 'clube'); }
    }
    return r;
  },
  // ---------- técnico da seleção: um segundo emprego, com cobrança própria ----------
  notaSelecao(h, v) { h.cs = M.clamp(Math.round((h.cs === undefined ? 60 : h.cs) + v), 0, 100); },
  avaliarJogo(C, h, jogo, L) {
    antes.avaliarJogo.call(this, C, h, jogo, L); const id = jogo[L.toLowerCase()]; if (C.soCopa || id !== h.selecao) return; const a = this.time(C, id), b = this.time(C, jogo[L === 'CASA' ? 'fora' : 'casa']), d = M.clamp(this.nivel(a) - this.nivel(b), -8, 8), r = jogo.res, s = r.vencedor ? (r.vencedor === L ? 1 : -1) : 0, k = KC[jogo.comp].amistoso ? .5 : 1; this.notaSelecao(h, k * (s > 0 ? 6 - d * .4 : s ? -6 - d * .5 : -d * .4));
  },
  proximaJanela(C, h) { // a data FIFA que vem, se estiver perto: { ini, chave, comp }
    if (C.soCopa || !h.selecao || C.fim) return null; const tem = d => this.jogosDaData(C, d).find(j => j.casa === h.selecao || j.fora === h.selecao), cal = C.calendario; for (let d = C.data; d < Math.min(cal.length, C.data + 2); d++) { if (!cal[d].fifa && !(cal[d].partes || []).some(p => p.comp === 'cm')) continue; const j = tem(d); if (!j) continue; if (d === C.data && d > 0 && (cal[d - 1].fifa || (cal[d - 1].partes || []).some(p => p.comp === 'cm'))) return null; return { ini: d, chave: C.temporada * 1000 + d, comp: j.comp }; } return null;
  },
  podeConvocar(C, h) { if (C.soCopa || !C.sel) return antes.podeConvocar.call(this, C, h); const w = this.proximaJanela(C, h); return !!(w && h.convocou !== w.chave); },
  convocar(C, h, ficam, chegam) { const w = C.soCopa ? null : this.proximaJanela(C, h), e = antes.convocar.call(this, C, h, ficam, chegam); if (!e && w) h.convocou = w.chave; return e; },
  destinoConvocacao(C, h) { const w = this.proximaJanela(C, h); if (!w) return 'a Copa do Mundo'; const R = KC[w.comp]; return w.comp === 'cm' ? 'a Copa do Mundo' : R.amistoso ? 'os amistosos da data FIFA' : R.eliminatoria ? 'as Eliminatórias da Copa' : 'a ' + R.curto; },
  podeEscolherSelecao(C, h) { if (C.soCopa || !C.sel) return antes.podeEscolherSelecao.call(this, C, h); const c = C.calendario[C.data]; return !!(C.selecoes && !h.selecao && h.clube && !C.fim && C.calendario.slice(C.data).some(x => x.fifa || (x.partes || []).some(p => p.comp === 'cm')) && !(C.data && c && c.partes && c.partes.some(p => KC[p.comp].selecao && (p.i || p.rodada) && KC[p.comp].neutro))); },
  convitesSelecao(C, h) { // só aparece no painel quando a data FIFA está chegando; na tela do técnico, sempre
    if (C.soCopa || !C.sel || h.semSel === C.temporada || !this.podeEscolherSelecao(C, h)) return []; if (!C.calendario.slice(C.data, C.data + 2).some(x => x.fifa || (x.partes || []).some(p => p.comp === 'cm'))) return []; return this.selecoesAbertas(C, h);
  },
  assumirSelecao(C, h, id) { const ok = antes.assumirSelecao.call(this, C, h, id); if (ok) { h.cs = 60; h.convocou = false; } return ok; },
  largarSelecao(C, h, motivo) { const t = h.selecao && this.time(C, h.selecao); if (!t) return; h.selecao = null; h.semSel = C.temporada; this.noticia(C, motivo ? '🚪' : '👋', motivo ? `${h.nome} não é mais o técnico da seleção: ${t.nome}. ${motivo}` : `${h.nome} deixa a seleção: ${t.nome}.`, 'geral'); if (motivo) { this.moralizar(C, h, -5); h.fimSel = { id: t.id, txt: motivo }; } },
  vidaDaData(C, c) { antes.vidaDaData.call(this, C, c); C.humanos.forEach(h => { if (!h.selecao || C.soCopa || h.cs === undefined || h.cs > 12) return; const prox = C.calendario[C.data + 1]; if (prox && (prox.partes || []).some(p => KC[p.comp].selecao && KC[p.comp].neutro)) return; this.largarSelecao(C, h, 'A federação não gostou dos resultados.'); }); },
  limparVida(C) { const v = C.humanos.map(h => h.selecao); antes.limparVida.call(this, C); if (!C.soCopa && C.sel) C.humanos.forEach((h, i) => { h.selecao = h.clube && v[i] && (h.cs === undefined || h.cs > 12) ? v[i] : null; }); },
  demitir(C, h, motivo) { const s = h.selecao; antes.demitir.call(this, C, h, motivo); if (s && C.sel && !C.soCopa) h.selecao = s; },
  importancia(C, jogo) { const v = antes.importancia.call(this, C, jogo), R = KC[jogo.comp]; if (!R.eliminatoria) return v; const n = C[jogo.comp][0].rodadas.length; return jogo.rodada >= n - 1 ? .7 : jogo.rodada >= n / 2 ? .5 : .3; }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
