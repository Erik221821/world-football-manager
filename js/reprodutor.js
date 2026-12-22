/* REPRODUTOR: relógio que percorre o log. Não desenha nada e não decide nada.
   Os modos (2d, 3d, melhores, direto) só mudam como o relógio anda. */
(function (raiz) {
'use strict';
const M = raiz.WFM.Motor;
class Reprodutor {
  constructor(cfg, comandos, op) {
    op = op || {};
    this.cfg = cfg; this.minutosReais = op.minutosReais || 8; this.duracaoMM = op.duracaoMM || 'medio';
    this.modo = op.modo || '2d'; this.vel = 1; this.pausado = false; this.tl = 0; this.maxTl = 0; this.aoEvento = null;
    this.aoChance = null; this.querChance = null; this.vistas = {}; // lance de ouro: a tela pode parar o relógio antes do chute
    this.carregar(comandos || []);
  }
  carregar(comandos) {
    this.partida = M.simular(this.cfg, comandos);
    this.gols = this.partida.eventos.filter(e => e.tipo === 'GOL');
    this.lentos = [];
    for (const e of this.partida.eventos) {
      if (e.tipo === 'FINALIZACAO' || e.tipo === 'PENALTI') this.lentos.push([e.tl - 1.5, e.tl + e.dur + 1, .45]);
      if (e.tipo === 'CONFUSAO') this.lentos.push([e.tl, e.tl + e.dur, .2]);
      if (e.tipo === 'VAR') this.lentos.push([e.tl, e.tl + Math.max(3, e.dur), .16]);
      if (e.tipo === 'GOL') this.lentos.push([e.tl, e.tl + 8, .16]);
    }
    this.chances = this.partida.eventos.filter(e => e.tipo === 'PENALTI' || (e.tipo === 'FINALIZACAO' && !e.cabeca && !e.falta && e.xg >= .12));
    this.montarClipes();
  }
  montarClipes() {
    this.lances = M.melhoresMomentos(this.partida, this.duracaoMM); this.clipes = [];
    for (const e of this.lances) {
      const c = [Math.max(0, e.tl - 26), Math.min(this.partida.duracao, e.tl + (e.tipo === 'GOL' ? 8 : 5))], u = this.clipes[this.clipes.length - 1];
      if (u && c[0] <= u[1] + 3) u[1] = Math.max(u[1], c[1]); else this.clipes.push(c);
    }
  }
  get fim() { return this.tl >= this.partida.duracao; }
  get minuto() { return this.partida.minutos[Math.min(this.partida.minutos.length - 1, Math.floor(this.tl / 60))]; }
  get duracaoVisivel() { // não entrega antes da hora que vai haver prorrogação
    const m = this.partida.minutos; return m[Math.min(m.length - 1, Math.floor(this.maxTl / 60))].periodo > 2 ? this.partida.duracao : m.filter(x => x.periodo <= 2).length * 60;
  }
  get aoVivo() { return this.tl >= this.maxTl - .01; }
  get ritmo() { // segundos de jogo por segundo real
    let f = 1; for (const l of this.lentos) if (this.tl >= l[0] && this.tl <= l[1]) f = Math.min(f, l[2]);
    return (this.modo === 'melhores' ? 2.9 * Math.max(f, .4) : 90 / this.minutosReais * f) * this.vel;
  }
  relogio() { const m = this.minuto, s = Math.floor(this.tl % 60); return m.acrescimo ? `${m.minuto}+${m.acrescimo}` : `${String(m.minuto - 1).padStart(2, '0')}:${String(s).padStart(2, '0')}`; }
  placar() { const p = { CASA: 0, FORA: 0 }; for (const g of this.gols) if (g.tl <= this.tl) p[g.time]++; return p; }
  resumo() { return M.resumo(this.partida, this.fim ? undefined : this.tl); }
  avancar(dt) {
    if (this.pausado || this.fim) return;
    if (this.modo === 'direto') return this.pular();
    let alvo = this.tl + dt * this.ritmo;
    if (this.modo === 'melhores') {
      const c = this.clipes.find(c => alvo <= c[1]);
      if (!c) alvo = this.partida.duracao; else if (alvo < c[0]) alvo = c[0];
    }
    if (this.aoChance && this.aoVivo) {
      const e = this.chances.find(e => !this.vistas[e.id] && e.tl > this.tl && e.tl - 1 <= alvo && this.querChance(e));
      if (e) { this.vistas[e.id] = true; this.mover(Math.max(this.tl, Math.min(alvo, e.tl - .5))); this.pausado = true; return this.aoChance(e); }
    }
    this.mover(alvo);
  }
  mover(alvo) {
    const de = this.tl, novo = this.replay || this.tl >= this.maxTl - .01;
    this.tl = Math.min(alvo, this.partida.duracao);
    if (this.tl > this.maxTl) this.maxTl = this.tl;
    if (novo && this.aoEvento) for (const e of this.partida.eventos) if (e.tl > de && e.tl <= this.tl) this.aoEvento(e); // se o intervalo recuar o relógio, o resto fica para depois
  }
  pular() { this.tl = this.maxTl = this.partida.duracao; }
  irPara(tl) { this.tl = M.clamp(tl, 0, this.maxTl); } // replay: só do que já foi visto
  trocarModo(m) { this.modo = m; if (m === 'direto') this.pular(); }
  // Comandos valem a partir do próximo minuto; o passado é idêntico porque o motor é determinístico
  comandar(lista) {
    const m = Math.floor(this.maxTl / 60) + 1;
    this.carregar(this.partida.comandos.concat(lista.map(c => Object.assign({ m }, c))));
    return m < this.partida.minutos.length;
  }
}
raiz.WFM.Reprodutor = Reprodutor;
if (typeof module !== 'undefined' && module.exports) module.exports = Reprodutor;
})(typeof window !== 'undefined' ? window : globalThis);
