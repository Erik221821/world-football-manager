/* Disputa de pênaltis (seção 5): regras de alternância, fim antecipado e morte súbita. Sem tela. */
(function (raiz) {
'use strict';
const M = raiz.WFM.Motor;
class Disputa {
  // cfg = { seed, CASA: [{j,cond,moral}], FORA: [...], goleiros: {CASA,FORA}, serie }
  constructor(cfg) {
    this.cfg = cfg; this.serie = cfg.serie || 5; this.hist = []; this.escolhas = [];
    this.placar = { CASA: 0, FORA: 0 }; this.n = { CASA: 0, FORA: 0 };
    this.primeiro = M.criarRng(M.hash(cfg.seed, 'moeda'))() < .5 ? 'CASA' : 'FORA';
    this.vencedor = null;
    this.ordem = {};
    const qtd = Math.min(cfg.CASA.length, cfg.FORA.length); // com expulsos, os dois times usam o mesmo número
    for (const L of ['CASA', 'FORA']) {
      const g = cfg.goleiros[L], nota = p => p === g ? -1 : -(p.nervo || 0) * 6 + p.j.attr.fin + p.j.attr.fri + (p.j.pers === 'Frio' ? 8 : p.j.pers === 'Nervoso' ? -8 : 0);
      this.ordem[L] = cfg[L].slice().sort((a, b) => nota(b) - nota(a)).slice(0, qtd);
    }
  }
  static daPartida(partida, serie) {
    const c = partida.cfg, q = partida.quadros[partida.quadros.length - 1], peso = Math.max(c.importancia || 0, (c.regras || {}).decisivo ? 1 : .6), cfg = { seed: M.hash(c.seed, 'penaltis'), serie, goleiros: {} };
    for (const L of ['CASA', 'FORA']) {
      const time = c[L === 'CASA' ? 'casa' : 'fora'].time;
      cfg[L] = partida.emCampoFim[L].map(id => { const j = time.jogadores.find(j => j.id === id); return { j, cond: partida.estado[id].cond, moral: partida.estado[id].moral, nervo: Math.max(j.nervo || 0, M.nervosismo(j, peso, M.hash(c.seed, 'marca'))) }; }); // quanto maior o jogo, mais gente treme
      const g = q[L].find(p => p.slot[0] === 'GOL');
      cfg.goleiros[L] = cfg[L].find(p => g && p.j.id === g.id) || cfg[L][0];
    }
    return new Disputa(cfg);
  }
  proximo() {
    if (this.vencedor) return null;
    const seg = this.primeiro === 'CASA' ? 'FORA' : 'CASA', time = this.n[this.primeiro] <= this.n[seg] ? this.primeiro : seg, rival = time === 'CASA' ? 'FORA' : 'CASA';
    const i = this.n[time], subita = i >= this.serie;
    // pode acabar nesta cobrança (convertendo ou errando)?
    const decisiva = subita || [1, 0].some(g => this.fim({ ...this.placar, [time]: this.placar[time] + g }, { ...this.n, [time]: i + 1 }));
    return { time, rival, numero: i + 1, subita, decisiva, pressao: decisiva ? 1 : Math.min(.8, .25 + i * .12), cobrador: this.ordem[time][i % this.ordem[time].length], goleiro: this.cfg.goleiros[rival] };
  }
  fim(pl, n) { // devolve o vencedor, se a disputa já estiver decidida
    const s = this.serie;
    if (n.CASA <= s && n.FORA <= s) {
      if (pl.CASA > pl.FORA + (s - n.FORA)) return 'CASA';
      if (pl.FORA > pl.CASA + (s - n.CASA)) return 'FORA';
      return null;
    }
    return n.CASA === n.FORA && pl.CASA !== pl.FORA ? (pl.CASA > pl.FORA ? 'CASA' : 'FORA') : null;
  }
  ia() { const r = M.criarRng(M.hash(this.cfg.seed, 'ia', this.hist.length)), p = this.proximo(); return { esc: M.escolhaCobradorIA(r, p.cobrador.j), def: M.escolhaGoleiroIA(r, p.cobrador.j) }; }
  cobrar(esc, def) {
    const p = this.proximo(); if (!p) return null;
    const r = M.cobrarPenalti(M.criarRng(M.hash(this.cfg.seed, 'cobranca', this.hist.length)), p.cobrador, p.goleiro, esc, def, p.pressao);
    this.n[p.time]++; if (r.resultado === 'GOL') this.placar[p.time]++;
    this.escolhas.push([esc, def]);
    const h = Object.assign({ time: p.time, numero: p.numero, decisiva: p.decisiva, cobrador: p.cobrador.j.id, nervo: p.cobrador.nervo || 0, goleiro: p.goleiro.j.id, placar: { ...this.placar } }, r);
    this.hist.push(h); this.vencedor = this.fim(this.placar, this.n);
    return h;
  }
  simularAteFim() { while (!this.vencedor) { const e = this.ia(); this.cobrar(e.esc, e.def); } return this; }
  repetir(escolhas) { for (const [e, d] of escolhas) this.cobrar(e, d); return this; }
}
raiz.WFM.Disputa = Disputa;
if (typeof module !== 'undefined' && module.exports) module.exports = Disputa;
})(typeof window !== 'undefined' ? window : globalThis);
