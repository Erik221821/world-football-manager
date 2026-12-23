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
  ia() {
    const r = M.criarRng(M.hash(this.cfg.seed, 'ia', this.hist.length)), p = this.proximo(), esc = M.escolhaCobradorIA(r, p.cobrador.j), def = M.escolhaGoleiroIA(r, p.cobrador.j), x = M.criarRng(M.hash(this.cfg.seed, 'ia-tipo', this.hist.length)), j = p.cobrador.j;
    esc.tipo = (j.attr.fri || 0) > 74 && x() < .04 ? 'cavadinha' : esc.forca >= 78 ? 'forte' : 'colocado'; esc.paradinha = x() < .08; esc.ia = true; if (esc.tipo === 'cavadinha') esc.zona = 1;
    return { esc, def };
  }
  cobrar(esc, def) {
    const p = this.proximo(); if (!p) return null;
    esc = Disputa.normalizar(esc); def = Object.assign({}, def);
    const x = M.criarRng(M.hash(this.cfg.seed, 'extra', this.hist.length)), mom = def.momento === undefined || def.momento === null ? null : +def.momento;
    if (esc.ia && mom !== null && mom < -.45 && esc.tipo !== 'cavadinha' && def.lado !== 1 && x() < .55) { esc = Object.assign({}, esc, { zona: (esc.zona < 3 ? 0 : 3) + (def.lado === 0 ? 2 : 0), mira: null, trocou: true }); } // goleiro saiu cedo demais: o cobrador viu e trocou de canto
    let r;
    if (esc.tipo === 'cavadinha') { // cavadinha: no meio, por cima; humilha quem pula e é presa fácil de quem fica
      const nervo = p.cobrador.nervo || 0, a = x(), b = x(), fica = def.lado === 1;
      let resultado = a < .05 + nervo * .1 + p.pressao * .04 ? 'FORA' : fica ? (b < (def.esperar ? .72 : .88) ? 'DEFENDIDO' : 'GOL') : def.esperar && b < .3 ? 'DEFENDIDO' : 'GOL';
      r = { resultado, acertou: fica, zona: 1, forca: esc.forca, lado: fica ? 1 : def.lado, porCima: resultado === 'FORA' };
    } else {
      r = M.cobrarPenalti(M.criarRng(M.hash(this.cfg.seed, 'cobranca', this.hist.length)), p.cobrador, p.goleiro, esc, def, p.pressao);
      const alto = esc.zona < 3;
      if (esc.forca > 90 && r.resultado !== 'FORA' && x() < (esc.forca - 90) * .035 * (alto ? 1.4 : 1)) { r.resultado = 'FORA'; r.porCima = true; } // forte demais: sobe
      if (esc.mira) { const borda = Math.max(0, Math.abs(esc.mira.x) - .82) / .18 + Math.max(0, esc.mira.y - .85) / .15, a = x(), b = x(); // no ângulo: difícil de pegar, fácil de errar
        if (borda > 0 && r.resultado !== 'FORA' && a < .1 * Math.min(2, borda)) r.resultado = b < .4 ? 'TRAVE' : 'FORA';
        else if (borda > 0 && r.resultado === 'DEFENDIDO' && b < .35 * Math.min(1, borda)) r.resultado = 'GOL'; }
      if (esc.paradinha) { const a = x(); if (r.resultado === 'DEFENDIDO' && !def.esperar && a < .3) r.resultado = 'GOL'; else if (r.resultado === 'GOL' && a > .96) r.resultado = 'FORA'; } // paradinha: tira o goleiro, mas às vezes erra o passo
      if (mom !== null) { const a = x(); // goleiro humano: o tempo do pulo conta
        if (r.acertou && r.resultado === 'GOL' && mom >= -.32 && mom <= .06 && a < .14) r.resultado = 'DEFENDIDO';
        else if (mom > .1 && r.resultado === 'DEFENDIDO' && esc.zona % 3 !== 1 && a < Math.min(.7, (mom - .1) * 3.5)) { r.resultado = 'GOL'; r.tarde = true; } }
    }
    Object.assign(r, { tipo: esc.tipo, paradinha: !!esc.paradinha, mira: esc.mira || null, momento: mom, trocou: !!esc.trocou, zona: esc.zona });
    this.n[p.time]++; if (r.resultado === 'GOL') this.placar[p.time]++;
    this.escolhas.push([esc, def]);
    const h = Object.assign({ time: p.time, numero: p.numero, decisiva: p.decisiva, cobrador: p.cobrador.j.id, nervo: p.cobrador.nervo || 0, goleiro: p.goleiro.j.id, placar: { ...this.placar } }, r);
    this.hist.push(h); this.vencedor = this.fim(this.placar, this.n);
    return h;
  }
  // mira: x de -1 (canto esquerdo de quem bate) a 1 (direito), y de 0 (rente ao chão) a 1 (travessão)
  static zonaDaMira(x, y) { return (x < -1 / 3 ? 0 : x > 1 / 3 ? 2 : 1) + (y > .5 ? 0 : 3); }
  static normalizar(e) { // aceita a escolha antiga ({zona, forca, timing}) e a nova ({mira, forca, tipo, paradinha, timing})
    e = Object.assign({ forca: 65, timing: null }, e); e.tipo = Disputa.FAIXA[e.tipo] ? e.tipo : 'colocado'; e.forca = Math.max(0, Math.min(100, +e.forca || 0));
    if (e.mira) { e.mira = { x: Math.max(-1, Math.min(1, +e.mira.x || 0)), y: Math.max(0, Math.min(1, +e.mira.y || 0)) }; e.zona = Disputa.zonaDaMira(e.mira.x, e.mira.y); }
    if (e.tipo === 'cavadinha') { e.zona = 1; e.mira = null; } if (!(e.zona >= 0 && e.zona < 6)) e.zona = 4; e.paradinha = !!e.paradinha; return e;
  }
  static qualidade(tipo, forca) { const f = Disputa.FAIXA[tipo] || Disputa.FAIXA.colocado, meio = (f[0] + f[1]) / 2, meia = (f[1] - f[0]) / 2; return Math.max(0, Math.min(1, 1 - Math.max(0, Math.abs(forca - meio) - meia * .35) / (meia * 1.6))); } // 1 = soltou no meio da faixa verde
  simularAteFim() { while (!this.vencedor) { const e = this.ia(); this.cobrar(e.esc, e.def); } return this; }
  repetir(escolhas) { for (const [e, d] of escolhas) this.cobrar(e, d); return this; }
}
Disputa.FAIXA = { colocado: [55, 76], forte: [72, 90], cavadinha: [24, 44] }; // faixa verde da barra de força de cada chute
raiz.WFM.Disputa = Disputa;
if (typeof module !== 'undefined' && module.exports) module.exports = Disputa;
})(typeof window !== 'undefined' ? window : globalThis);
