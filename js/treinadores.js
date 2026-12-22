/* TREINADORES: todo clube e toda seleção tem um técnico com nome. Os do computador podem ser demitidos, trocados ou tirados
   por um clube maior durante a temporada. O técnico da pessoa pode se candidatar às vagas abertas. Completa a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM, NV = D.NIVEL_DIV, NOMES = raiz.WFM.TECNICOS || { ligas: {}, livres: [] };
const antes = {}; for (const k of ['novaTemporada', 'vidaDaData', 'assumir', 'demitir', 'pedirEmprego', 'encerrar']) antes[k] = K[k];
const ESTILOS = ['Ofensivo', 'Posse de bola', 'Contra-ataque', 'Retranqueiro', 'Pressão alta', 'Equilibrado', 'Disciplinador', 'Paizão do grupo'];
const FORMAS = { Ofensivo: ['4-3-3', '4-2-4', '3-4-3'], 'Posse de bola': ['4-3-3', '4-2-3-1', '4-3-2-1'], 'Contra-ataque': ['4-4-2', '4-2-3-1', '3-5-2'], Retranqueiro: ['5-3-2', '5-4-1', '4-5-1'], 'Pressão alta': ['4-2-3-1', '4-3-3', '3-4-2-1'] };
const IDO = new Map(); // nome do clube no arquivo de nomes
D.TIMES.forEach(t => { const l = NOMES.ligas[(D.LIGAS[t.div] || {}).id]; if (l && l[t.nome]) IDO.set(t.id, l[t.nome]); });
const inventa = (id, pais, seed) => D.criarJogador('x', 'MEI', 50, 45, M.criarRng(M.hash(seed, id, 'tecnico')), pais || 'Brasil').nome;
const paisDe = t => t.pais || (D.LIGAS[t.div] || {}).pais || 'Brasil';
const estilo = n => ESTILOS[M.hash(n, 'estilo') % ESTILOS.length];

Object.assign(K, {
  qualTec(t) { return M.clamp(Math.round((this.nivel(t) - 54) / 7.5), 1, 5); },
  garantirTecs(C) { // carreiras antigas também ganham os técnicos
    if (C.soCopa) return; C.tecLivres = C.tecLivres || NOMES.livres.map(x => ({ ...x })); C.danca = C.danca || [];
    const dono = t => { const d = D.TIMES.find(x => x.id === t.id); return !t.criado && d && d.nome === t.nome ? IDO.get(t.id) : null; };
    C.times.forEach(t => { if (!t.tec) t.tec = { n: dono(t) || inventa(t.id, t.pais || (D.LIGAS[t.div] || {}).pais, C.seed), q: this.qualTec(t), d: C.temporada, p: paisDe(t) }; });
  },
  estiloTec: x => estilo(x.n),
  tecnico(C, id) { // o nome de quem comanda: o da pessoa, o do clube ou o da seleção
    const h = this.humano(C, id); if (h && !h.atleta) return h.nome; const t = this.time(C, id); if (!t) return 'Técnico';
    if (t.selecao) return (C.tecSel && C.tecSel[id]) || (NOMES.ligas.SEL || {})[t.nome] || inventa(id, t.nome, C.seed); if (C.soCopa) return inventa(id, t.pais, C.seed); if (!t.tec) this.garantirTecs(C); return t.tec.n;
  },
  fichaTec(C, id) { const t = this.time(C, id), h = this.humano(C, id); if (h && !h.atleta || !t || t.selecao || C.soCopa) return null; if (!t.tec) this.garantirTecs(C); return { ...t.tec, estilo: estilo(t.tec.n) }; },
  contratarTec(C, t, x, frase) { // x = { n, q }
    C.tecLivres = C.tecLivres.filter(y => y.n !== x.n); const sai = t.tec; t.tec = { n: x.n, q: x.q, d: C.temporada, em: C.data, p: x.p || paisDe(t) }; const f = FORMAS[estilo(x.n)]; if (!this.humano(C, t.id)) { C.taticas[t.id].formacao = f ? f.slice().sort((a, b) => this.rende(t, b) - this.rende(t, a))[0] : C.taticas[t.id].formacao; t.jogadores.forEach(j => j.moral = Math.min(95, j.moral + 8)); } // chegada de técnico anima o grupo
    C.danca.unshift({ t: C.temporada, d: C.data, clube: t.id, sai: sai && !sai.int ? sai.n : t.saiu || null, entra: x.n, motivo: frase }); delete t.saiu; C.danca.length = Math.min(60, C.danca.length);
    if (t.div === 0 || NV[t.div] >= 74 || this.perto(C, t)) this.noticia(C, '🧢', `${x.n} é o novo técnico do ${t.nome}. Estilo: ${estilo(x.n).toLowerCase()}.`, this.perto(C, t) ? 'jogos' : 'geral', 'Dança dos técnicos');
  },
  perto: (C, t) => C.humanos.some(h => h.clube && K.time(C, h.clube).div === t.div),
  demitirTec(C, t, motivo) { // quem sai fica livre; um interino segura o time por uma ou duas datas
    const sai = t.tec, r = this.rng(C, 'interino', t.id, C.data); if (!sai.int) { t.saiu = sai.n; C.tecLivres.push({ n: sai.n, q: sai.q, p: sai.p || paisDe(t) }); if (C.tecLivres.length > 90) C.tecLivres.shift(); } t.tec = { n: inventa(t.id + C.temporada + '.' + C.data, t.pais || (D.LIGAS[t.div] || {}).pais, C.seed), q: Math.max(1, sai.q - 1), int: C.data + 2 + r.int(2), d: C.temporada };
    if (t.div === 0 || NV[t.div] >= 74 || this.perto(C, t)) this.noticia(C, '🚪', `${sai.n} não é mais técnico do ${t.nome}. ${motivo} ${t.tec.n} comanda o time como interino.`, this.perto(C, t) ? 'jogos' : 'geral', 'Dança dos técnicos');
    C.plantoes = (C.plantoes || []).concat({ k: 'tec', clube: t.id, nome: sai.n, motivo, n: this.nivel(t) }).slice(-12);
  },
  escolherTec(C, t, rng) { // livre do mesmo tamanho ou técnico de um clube menor
    const q = this.qualTec(t), v = C.tecLivres.filter(x => Math.abs(x.q - q) <= 1 && x.n !== t.saiu && (x.p === paisDe(t) || q >= 3)); if (rng.chance(.28) && q >= 2) { const o = C.times.filter(x => !this.semLiga(x) && !this.humano(C, x.id) && x !== t && x.tec && !x.tec.int && (x.tec.d < C.temporada || C.data > 14) && this.nivel(x) < this.nivel(t) - 2 && this.nivel(x) > this.nivel(t) - 9 && ((x.pais || '') === (t.pais || ''))); if (o.length) { const de = rng.item(o), tc = { n: de.tec.n, q: Math.min(5, de.tec.q + 1), p: de.tec.p }; this.demitirTec(C, de, `Ele aceitou a proposta do ${t.nome}.`); C.tecLivres = C.tecLivres.filter(x => x.n !== tc.n); return tc; } }
    return v.length && (v.length > 2 || rng.chance(.5)) ? rng.peso(v, x => (4 - Math.abs(x.q - q) * 2) * (x.p === paisDe(t) ? 4 : 1)) : { n: inventa(t.id + 'novo' + C.temporada + '.' + C.data, t.pais || (D.LIGAS[t.div] || {}).pais, C.seed), q };
  },
  dancaDosTecnicos(C, c) {
    this.garantirTecs(C); const rng = this.rng(C, 'danca', C.data);
    C.times.forEach(t => { if (t.tec.int && !this.humano(C, t.id) && (t.tec.int <= C.data || t.tec.d < C.temporada)) this.contratarTec(C, t, this.escolherTec(C, t, rng), 'contratado'); });
    if (c.comp !== 'liga' || c.i < 4) return; const total = C.ligas[0].length;
    for (const d of this.comJogos(C)) { // no máximo uma demissão por liga a cada rodada
      const tab = this.tabela(C, d), ord = tab.map(l => l.id).sort((a, b) => this.nivel(this.time(C, b)) - this.nivel(this.time(C, a)) || (a < b ? -1 : 1)), v = [];
      tab.forEach((l, i) => { const t = this.time(C, l.id); if (this.humano(C, t.id) || t.tec.int || t.tec.d === C.temporada && C.data - (t.tec.em || -99) < 12 && t.tec.em !== undefined) return; const f = l.forma.slice(-5), mau = f.filter(x => x === 'D').length - f.filter(x => x === 'V').length, p = (i - ord.indexOf(l.id)) * .012 + mau * .018 + (i >= tab.length - 4 ? .03 : 0); if (p > .05) v.push({ t, p: Math.min(.28, p), i, mau, f }); });
      const x = v.length && rng.item(v.sort((a, b) => b.p - a.p).slice(0, 4)); if (x && rng.chance(x.p) && c.i < total - 2) this.demitirTec(C, x.t, x.mau >= 3 ? `São ${x.f.filter(y => y === 'D').length} derrotas nos últimos ${x.f.length} jogos.` : `O time está em ${x.i + 1}º lugar e a diretoria esperava mais.`);
    }
  },
  vagasTec(C, h) { // clubes sem técnico fixo agora
    if (C.fim || C.soCopa) return []; this.garantirTecs(C); return C.times.filter(t => t.tec.int && !this.humano(C, t.id) && !this.semLiga(t) && t.id !== h.clube).map(t => ({ t, ok: this.aceita(C, h, t.id), exige: this.exige(t), pos: this.tabela(C, t.div).findIndex(l => l.id === t.id) + 1 })).sort((a, b) => b.ok - a.ok || this.nivel(b.t) - this.nivel(a.t));
  },
  pedirEmprego(C, h, id) { // no meio da temporada só vale para vaga aberta
    const t = this.time(C, id); if (C.fim || !t || t.selecao || !t.tec || !t.tec.int) return antes.pedirEmprego.call(this, C, h, id); if (this.semLiga(t) || this.humano(C, id)) return 'Este clube não está disponível.';
    if (!this.aceita(C, h, id)) return `O ${t.nome} quer um técnico com moral ${this.exige(t)}. A sua é ${Math.round(this.moral(C, h))}.`; if (h.trocou === C.temporada) return 'Você já trocou de clube nesta temporada. Espere a próxima.';
    h.trocou = C.temporada; this.assumir(C, h, id); return null;
  },
  assumir(C, h, id) {
    this.garantirTecs(C); const velho = h.clube && this.time(C, h.clube), t = this.time(C, id), ok = antes.assumir.call(this, C, h, id); if (!ok || h.atleta) return ok; if (t.tec && !t.tec.int) C.tecLivres.push({ n: t.tec.n, q: t.tec.q });
    if (velho && !this.humano(C, velho.id)) { velho.tec = { n: h.nome, q: this.qualTec(velho), int: C.data + 1, d: C.temporada }; velho.saiu = h.nome; } return ok;
  },
  demitir(C, h, motivo) { // a vaga do técnico demitido é preenchida pelo computador
    const id = h.clube; antes.demitir.call(this, C, h, motivo); if (!id || h.atleta) return; const t = this.time(C, id); this.garantirTecs(C); const r = this.rng(C, 'substituto', id, C.data), x = this.escolherTec(C, t, r); t.saiu = h.nome; t.tec = { n: h.nome, q: 1, int: 0, d: C.temporada }; this.contratarTec(C, t, x, 'contratado'); h.demissao = { ...h.demissao, id, novo: x.n };
  },
  vidaDaData(C, c) { antes.vidaDaData.call(this, C, c); if (!C.soCopa) this.dancaDosTecnicos(C, c); },
  encerrar(C) { // fim de ano: quem foi muito mal troca de técnico
    antes.encerrar.call(this, C); this.garantirTecs(C); const rng = this.rng(C, 'danca final'); this.comJogos(C).forEach(d => { const o = C.ordem[d], ult = o.slice(-4); ult.forEach(id => { const t = this.time(C, id); if (!this.humano(C, id) && !t.tec.int && rng.chance(.45)) this.demitirTec(C, t, 'A campanha terminou lá embaixo.'); }); });
  },
  novaTemporada(C) { const r = antes.novaTemporada.call(this, C); if (!C.soCopa) { this.garantirTecs(C); const rng = this.rng(C, 'danca nova'); C.times.forEach(t => { if (t.tec.int && !this.humano(C, t.id)) this.contratarTec(C, t, this.escolherTec(C, t, rng), 'contratado'); }); C.plantoes = []; } return r; }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
