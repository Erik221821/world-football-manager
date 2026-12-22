/* COPAS: fases de grupos, tabelão, mata-mata, vagas por país, Copa do Mundo e seleções. Completa a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, E = raiz.WFM.ECONOMIA, KC = raiz.WFM.COMPETICOES, ANOS = raiz.WFM.ANOS;
const embaralhar = (v, rng) => { v = v.slice(); for (let i = v.length - 1; i > 0; i--) { const k = rng.int(i + 1); [v[i], v[k]] = [v[k], v[i]]; } return v; };
const CONTINENTAIS = ['lib', 'sula', 'ucl', 'uel', 'conc', 'afc'], NACIONAIS = Object.keys(KC).filter(k => KC[k].nacional), PARES = { E: ['ucl', 'uel'], S: ['lib', 'sula'], X: ['conc', 'afc'], I: ['inter'] };
const cont = {}; D.TIMES.forEach(t => { if (t.cont) cont[t.id] = t.cont; });
Object.assign(K, {
  ano: C => ANOS.primeiro + C.temporada - 1,
  curtoComp: c => KC[c] ? KC[c].curto || KC[c].nome : K.nomeDiv(D.DIVISOES.indexOf(c)),
  semLiga: t => !!(D.LIGAS[t.div] && D.LIGAS[t.div].convidados),
  listaComps: C => C.comps || ['copa'].concat(C.mundial ? ['mundial'] : []), // copas da temporada atual
  partes: c => c.partes || [c],
  jogosDaParte(C, p) { const f = C[p.comp] && C[p.comp][p.i]; return !f ? [] : f.rodadas ? f.rodadas[p.rodada] || [] : f.conf.map(x => x.jogos[p.perna || 0]).filter(Boolean); },

  // ---------- começo da temporada ----------
  completarMundo(C) { // carreiras de antes das ligas novas ganham os clubes que faltam na virada da temporada
    if (C.times.length <= 80 || C.times.length === D.TIMES.length) return; const tem = new Set(C.times.map(t => t.id));
    D.TIMES.filter(d => !tem.has(d.id)).forEach(d => { const t = D.criarTime(d, 2026); this.prepararTime(t); C.times.push(t); C.taticas[t.id] = this.taticaPadrao(t); }); this.mudou(C);
  },
  ordemDaLiga(C, d) { return C.ordem && C.ordem[d] ? C.ordem[d] : C.times.filter(t => t.div === d).sort((a, b) => this.nivel(b) - this.nivel(a) || (a.id < b.id ? -1 : 1)).map(t => t.id); },
  montarCopas(C, rng) {
    C.comps = ['copa']; if (C.times.length !== D.TIMES.length || !KC.lib) { C.comps = null; return; } const usados = {}, ult = C.vencedores || {};
    const campeoesDaLiga = d => { const pais = D.LIGAS[d].pais, nac = NACIONAIS.find(k => KC[k].nacional === d) || (d === 0 ? 'copa' : null); return [nac, ...CONTINENTAIS].map(k => ult[k]).filter(id => id && (t => D.LIGAS[t.div].pais === pais && !this.semLiga(t))(this.time(C, id))); };
    for (const k of CONTINENTAIS) {
      const R = KC[k], ids = [];
      for (const d in R.vagas) { const fora = R.depois ? usados[R.depois] : new Set(), garantidos = R.depois ? [] : [...new Set(campeoesDaLiga(+d))]; ids.push(...[...new Set(this.ordemDaLiga(C, +d).filter(x => !garantidos.includes(x)).slice(0, Math.max(0, R.vagas[d] - garantidos.length + (R.depois ? 14 : 0))).concat(garantidos))].filter(x => !fora.has(x)).slice(0, R.vagas[d])); }
      ids.push(...C.times.filter(t => cont[t.id] === k).map(t => t.id)); usados[k] = new Set(ids); C[k] = []; C.comps.push(k);
      if (R.grupos) this.faseGrupos(C, k, ids, rng); else if (R.tabelao) this.faseTabelao(C, k, ids, rng); else this.criarFase(C, this.cabecas(C, ids, rng), k);
    }
    for (const k of NACIONAIS) { const dn = KC[k].nacional, fica = this.ordemDaLiga(C, dn).filter(id => this.time(C, id).div === dn), ids = fica.concat(C.times.filter(t => t.div === dn && !fica.includes(t.id)).map(t => t.id)), n = (ids.length - 16) * 2; C[k] = []; C.comps.push(k); this.criarFase(C, embaralhar(ids.slice(-n), rng), k); C[k][0].espera = ids.slice(0, ids.length - n); }
    C.inter = []; C.comps.push('inter'); C.mdc = C.cm = C.selecoes = null;
    if (ANOS.mundialDeClubes(C.temporada)) {
      C.mdc = []; C.comps.push('mdc'); const g = CONTINENTAIS.map(k => ult[k]).filter(Boolean), ids = []; D.VAGAS_MUNDIAL.forEach((n, d) => { if (n) { const o = this.ordemDaLiga(C, d), q = g.filter(id => this.time(C, id).div === d).slice(0, n); ids.push(...q, ...o.filter(x => !q.includes(x)).slice(0, n - q.length)); } });
      this.faseGrupos(C, 'mdc', ids.concat(C.times.filter(t => cont[t.id] === 'mun').map(t => t.id)).slice(0, 32), rng);
    }
    if (ANOS.copaDoMundo(C.temporada) && D.SELECOES) { this.criarSelecoes(C, rng); C.comps.push('cm'); }
  },
  montarCalendario(C) {
    const cal = raiz.WFM.CALENDARIO[C.curta ? 'curta' : 'completa'], copa = cal[C.copaCfg.idaVolta ? 'idaVolta' : 'unico']; C.calendario = []; const poe = partes => { if (partes.length) C.calendario.push({ comp: 'meio', partes }); };
    for (let r = 1; r <= C.ligas[0].length; r++) {
      C.calendario.push({ comp: 'liga', i: r - 1 });
      if (C.comps && r === cal.pausa) for (const k of ['cm', 'mdc']) if (C[k]) this.datasDeTorneio(C, k).forEach(p => poe([p]));
      if (C.comps) poe((cal.continentais[r] || '').split(' ').filter(Boolean).flatMap(x => PARES[x[0]].map(comp => { const i = +x[1], g = i === 0 && (KC[comp].grupos || KC[comp].tabelao); return g ? { comp, i, rodada: +x[2] } : { comp, i, perna: +x[2] }; })));
      const n = []; copa.forEach((f, fase) => f.forEach((x, perna) => { if (x === r) n.push({ comp: 'copa', i: fase, perna }); })); if (C.comps) cal.nacionais.forEach((f, fase) => f.forEach((x, perna) => { if (x === r) NACIONAIS.forEach(comp => n.push({ comp, i: fase, perna })); })); poe(n);
    }
  },
  datasDeTorneio: (C, k) => [0, 1, 2].map(rodada => ({ comp: k, i: 0, rodada })).concat(KC[k].fases.slice(1).map((_, i) => ({ comp: k, i: i + 1, perna: 0 }))),

  // ---------- fases ----------
  cabecas(C, ids, rng) { const v = ids.slice().sort((a, b) => this.nivel(this.time(C, b)) - this.nivel(this.time(C, a))), n = v.length / 2, f = embaralhar(v.slice(n), rng); return v.slice(0, n).flatMap((x, i) => [x, f[i]]); }, // fortes contra os de menor nível
  faseGrupos(C, comp, ids, rng, prontos) {
    const n = KC[comp].grupos, pais = id => { const t = this.time(C, id); return t.selecao ? comp === 'cm' && D.CONF ? D.CONF[id] : id : t.pais || D.LIGAS[t.div].pais; }, G = prontos || Array.from({ length: n }, () => []);
    if (!prontos) { const v = ids.slice().sort((a, b) => this.nivel(this.time(C, b)) - this.nivel(this.time(C, a)) || (a < b ? -1 : 1)); for (let p = 0; p < 4; p++) for (const id of embaralhar(v.slice(p * n, p * n + n), rng)) { const livres = G.filter(g => g.length === p); livres.map(g => [g, g.filter(x => pais(x) === pais(id)).length]).sort((a, b) => a[1] - b[1])[0][0].push(id); } }
    const turnos = G.map(g => K.rodadasLiga(g, rng, C.curta || KC[comp].neutro)), rodadas = turnos[0].map((_, r) => G.flatMap((g, k) => turnos[k][r].map(([casa, fora], i) => ({ id: `T${C.temporada}${comp}g${k + 1}r${r + 1}-${i + 1}`, comp, fase: 0, grupo: k, rodada: r + 1, casa, fora, res: null }))));
    C[comp].push({ nome: KC[comp].fases[0], grupos: G.map((g, i) => ({ nome: 'Grupo ' + String.fromCharCode(65 + i), ids: g })), rodadas });
  },
  faseTabelao(C, comp, ids, rng) { // todos na mesma tabela, com adversários sorteados e sem repetir
    const N = raiz.WFM.CALENDARIO[C.curta ? 'curta' : 'completa'].rodadasTabelao, pais = {}, ja = {}, casa = {}; ids.forEach(id => { pais[id] = this.time(C, id).pais || D.LIGAS[this.time(C, id).div].pais; ja[id] = new Set(); casa[id] = 0; }); const rodadas = [];
    for (let r = 0; r < N; r++) {
      let melhor = null; for (let t = 0; t < 60 && (!melhor || melhor.ruim); t++) { const v = embaralhar(ids, rng), pares = []; let ruim = 0; while (v.length) { const a = v.shift(); let k = v.findIndex(b => !ja[a].has(b) && pais[a] !== pais[b]); if (k < 0) { ruim++; k = v.findIndex(b => !ja[a].has(b)); if (k < 0) { ruim += 10; k = 0; } } pares.push([a, v.splice(k, 1)[0]]); } if (!melhor || ruim < melhor.ruim) melhor = { pares, ruim }; }
      rodadas.push(melhor.pares.map(([a, b], i) => { ja[a].add(b); ja[b].add(a); if (casa[a] > casa[b]) [a, b] = [b, a]; casa[a]++; return { id: `T${C.temporada}${comp}l${r + 1}-${i + 1}`, comp, fase: 0, grupo: 0, rodada: r + 1, casa: a, fora: b, res: null }; }));
    }
    C[comp].push({ nome: KC[comp].fases[0], grupos: [{ nome: 'Classificação', ids }], rodadas });
  },
  tabelaGrupo(C, comp, g) { const f = C[comp][0]; return this.tabelar(C, f.grupos[g].ids, f.rodadas.flat().filter(j => j.grupo === g)); },
  fecharParte(C, p) { // quando a fase termina, sorteia a próxima ou entrega a taça
    if (KC[p.comp].amistoso) return;
    const T = C[p.comp], f = T && T[p.i], R = KC[p.comp]; if (!f || T[p.i + 1] || f.fechada) return; const rng = this.rng(C, 'sorteio' + (p.comp === 'copa' ? '' : p.comp), p.i), pr = R.premio || [0, 0]; let v;
    if (f.rodadas) {
      if (!f.rodadas.every(r => r.every(j => j.res))) return; const tabs = f.grupos.map((_, g) => this.tabelaGrupo(C, p.comp, g));
      if (R.tabelao) { const o = tabs[0].map(l => l.id); f.diretos = o.slice(0, 8); v = []; for (let i = 8; i < 16; i++) v.push(o[i], o[31 - i]); }
      else { const n = tabs.length, T3 = 2 ** Math.ceil(Math.log2(2 * n)) - 2 * n, um = embaralhar(tabs.map((t, g) => ({ ...t[0], g })), rng), dois = tabs.map((t, g) => ({ ...t[1], g })), par = (a, b) => { const s = b.slice(), r = []; for (const x of a) { let k = s.findIndex(y => y.g !== x.g); if (k < 0) k = 0; r.push(x.id, s.splice(k, 1)[0].id); } return r; }, forca = (a, b) => b.p - a.p || b.sg - a.sg || b.gp - a.gp || (a.id < b.id ? -1 : 1);
        if (T3) { const tres = tabs.map((t, g) => ({ ...t[2], g })).sort(forca).slice(0, T3), d = dois.sort(forca); v = par(um, embaralhar(tres, rng).concat(d.slice(T3))); const s = d.slice(0, T3); v = v.concat(par(s.slice(0, T3 / 2), s.slice(T3 / 2).reverse())); } else { v = par(um, embaralhar(dois, rng)); } }
    } else {
      if (!f.conf.every(x => x.vencedor)) return; v = f.conf.map(x => x.vencedor); v.forEach(id => { if (this.humano(C, id) && !this.time(C, id).selecao) this.lancar(this.time(C, id), 'Premiações', pr[0] * (p.i + 1)); });
      if (p.comp === 'copa' && p.i === 0) v = v.concat(C.copaEspera); if (f.espera) v = v.concat(f.espera);
      if (v.length === 1) { f.fechada = true; this.campeao(C, p.comp, v[0]); (C.vencedores = C.vencedores || {})[p.comp] = v[0]; return; }
      if (R.tabelao && p.i === 1) { const d = T[0].diretos; v = d.flatMap((id, i) => [id, v[7 - i]]); } else if (!(p.comp === 'cm')) v = embaralhar(v, rng);
    }
    this.criarFase(C, v, p.comp);
    C.humanos.forEach(h => { const id = [h.clube, h.selecao].find(x => x && v.includes(x)), j = id && T[p.i + 1].conf.find(x => x.a === id || x.b === id); if (j) this.noticia(C, '🎟️', `${this.time(C, id).nome} pega ${this.time(C, j.a === id ? j.b : j.a).nome} na próxima fase (${R.fases[p.i + 1]}) da ${this.curtoComp(p.comp)}.`, 'jogos'); });
  },
  intercontinental(C) { // os quatro campeões continentais da temporada
    if (!C.inter || C.inter.length || !C.comps) return; const v = ['lib', 'ucl', 'conc', 'afc'].map(k => { const f = C[k][C[k].length - 1]; return C[k].length === KC[k].fases.length && f.conf[0].vencedor; }); if (v.every(Boolean)) this.criarFase(C, [v[0], v[3], v[1], v[2]], 'inter');
  },

  // ---------- seleções ----------
  convocarTodas(C) {
    const passou = C.temporada - 1, porNome = new Map(); C.times.forEach(t => { if (!t.criado) t.jogadores.forEach(j => { if (!porNome.has(j.nome)) porNome.set(j.nome, []); porNome.get(j.nome).push({ j, t }); }); });
    C.selecoes = (C.soCopa ? D.SELECOES : this.TODAS_SELECOES || D.SELECOES).map(s => {
      const r = M.criarRng(M.hash(C.seed, s.id, C.temporada)), casa = (D.CASA_SELECAO || {})[s.id] || [`Estádio Nacional (${s.nome})`, 30000], t = { id: s.id, nome: s.nome, sigla: s.sigla, cor: s.cor, cor2: s.cor2, estadio: C.soCopa ? 'Estádio da Copa do Mundo' : casa[0], capacidade: C.soCopa ? 80000 : casa[1], pais: s.nome, selecao: true, forca: s.forca, formacao: r.item(['4-3-3', '4-2-3-1', '4-4-2', '4-3-3']), rival: s.id === 'sel_bra' ? 'sel_arg' : s.id === 'sel_arg' ? 'sel_bra' : null, infra: { gramado: 5, conforto: 5, ct: 5, base: 5 }, base: [], obras: [], fin: {}, caixa: 0, ingresso: 0, rel: 0, jogadores: [] };
      s.convocados.forEach((c, i) => {
        const id = `${s.id}_${String(i + 1).padStart(2, '0')}`, idade = c.idade + passou, ach = (porNome.get(c.nome) || []).filter(x => (Math.abs(x.j.idade - idade) <= 4 || (Math.abs(x.j.idade - idade) <= 10 && Math.abs(M.geral(x.j) - s.forca) <= 6)) && (c.pos === 'GOL') === (x.j.pos === 'GOL') && M.geral(x.j) >= s.forca - 15).sort((a, b) => Math.abs(a.j.idade - idade) - Math.abs(b.j.idade - idade))[0]; let j;
        if (ach) { j = JSON.parse(JSON.stringify(ach.j)); j.origem = ach.j.id; if (this.humano(C, ach.t.id)) this.noticia(C, '🌍', `${j.nome}, do ${ach.t.nome}, está na lista da seleção: ${s.nome}.`, 'clube'); }
        else { const novo = idade > 37 && passou; j = D.criarJogador(id, c.pos, s.forca - 5 + (c.nome40 && !novo ? 4 : 0) + r.int(3), novo ? 22 + r.int(5) : idade, r, s.nome); if (!novo && c.nome) j.nome = c.nome; }
        Object.assign(j, { id, num: i + 1, cond: 100, moral: 78, forma: 50, suspenso: 0, lesao: 0, amarelos: 0, notas: [], jogos: 0 }); delete j.venda; t.jogadores.push(j);
      });
      const z = t.jogadores.filter(j => j.pos === 'ZAG').sort((a, b) => (a.origem ? 1 : 0) - (b.origem ? 1 : 0) || M.geral(a) - M.geral(b)); while (t.jogadores.filter(j => j.pos === 'LAT').length < 3 && z.length > 4) z.shift().pos = 'LAT'; // a lista da FIFA não separa zagueiro de lateral
      C.taticas[t.id] = this.taticaPadrao(t); return t;
    }); this.mudou(C);
  },
  criarSelecoes(C, rng) {
    this.convocarTodas(C); C.cm = []; const G = C.temporada === 1 ? Array.from({ length: 12 }, (_, g) => D.SELECOES.filter(s => s.grupo === g).map(s => s.id)) : null; this.faseGrupos(C, 'cm', C.sel && this.vagasDaCopa ? this.vagasDaCopa(C) : D.SELECOES.map(s => s.id), rng, G); // em 2026 valem os grupos de verdade
  },
  podeEscolherSelecao: (C, h) => !!(C.cm && !h.selecao && !C.cm[0].rodadas[0].some(j => j.res)),
  assumirSelecao(C, h, id) { if (!this.podeEscolherSelecao(C, h) || this.humano(C, id)) return false; h.selecao = id; this.noticia(C, '🌍', `${h.nome} é o novo técnico da seleção: ${this.time(C, id).nome}.`, 'geral'); return true; },
  novaCopa(o) { // Copa do Mundo avulsa, fora da carreira
    const C = { tipo: 'wfm-copa', versao: 2, soCopa: true, nome: 'Copa do Mundo', seed: o.seed >>> 0, temporada: 1, data: 0, fim: false, curta: true, copaCfg: {}, humanos: o.humanos.map(h => ({ nome: h.nome, clube: null, conf: 60, torcida: 60, jogos: 0, meta: null, convites: [], historico: [] })), times: D.criarTimes(2026), taticas: {}, livres: [], propostas: [], negociacoes: {}, noticias: [], conquistas: [], campeoes: [], recordes: {}, emAndamento: null, prox: 1, ligas: [], comps: ['cm'], artilharia: { cm: {} }, copa: [] };
    this.criarSelecoes(C, this.rng(C, 'copa')); C.times = []; C.humanos.forEach((h, i) => h.clube = h.selecao = o.humanos[i].selecao); this.mudou(C); C.calendario = this.datasDeTorneio(C, 'cm').map(p => ({ comp: 'meio', partes: [p] })); return C;
  }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
