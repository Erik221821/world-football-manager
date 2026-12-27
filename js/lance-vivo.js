/* LANCE VIVO (regras puras da partida no controle, sem tela): como cada gramado segura a bola, a trave de verdade, o ponto certo do chute,
   o embalo do time que pressiona, os acréscimos e a tensão do fim de jogo. Usado por arcade.js (motor) e arcade-tela.js (tela).
   Nada aqui sorteia por conta própria: quem chama passa o sorteio da partida, para o jogo sair igual em todos os aparelhos. */
(function (raiz) {
'use strict';
const lim = (v, a, b) => v < a ? a : v > b ? b : v, OUTRO = { CASA: 'FORA', FORA: 'CASA' };
// atr: quanto a grama freia a bola rolando · qz: altura que sobra no quique · qh: velocidade que sobra no quique · torto: desvio do quique · luva: goleiro que não segura
const GRAMA = { normal: { atr: .62, qz: .48, qh: .78, torto: 0, luva: 0 }, chuva: { atr: .5, qz: .4, qh: .9, torto: 0, luva: .14 }, neve: { atr: .86, qz: .32, qh: .64, torto: .5, luva: .06 }, terra: { atr: .72, qz: .55, qh: .74, torto: 1.3, luva: 0 } };
const POSTE = 3.72, TRAVESSAO = 2.5, RAIO = .17; // centro da trave a partir do meio do gol, altura do centro do travessão, e raio da trave somado ao da bola
const PONTOS = { PASSE: 4, CRUZAMENTO: 7, DRIBLE: 11, DESARME: 13, CORTE: 6, ESCANTEIO: 14, DEFESA: 8, GOL: 30 }, CHUTE = { DEFENDIDO: 26, TRAVE: 30, FORA: 14, BLOQUEADO: 14 };
const EMBALO = { dura: 12, vel: 1.02, passe: 1.08, drible: 1.06, chute: 1.02, defesa: 1.05, folego: 1.35 }; // empurrão pequeno: dá para sentir, não decide o jogo sozinho
const JANELA = { facil: .15, normal: .125, dificil: .1, craque: .085, lenda: .07 };

class Embalo { // a barra de cada time enche com o que ele faz de bom e esvazia sozinha; cheia, o time joga embalado por uns segundos
  constructor() { this.v = { CASA: 0, FORA: 0 }; this.de = null; this.resta = 0; }
  evento(e, perde) { // perde = time que está atrás no fim do jogo: a torcida empurra
    const L = e && e.time; if (!L || !this.v || this.v[L] === undefined || e.tipo === 'EMBALO') return;
    let p = e.tipo === 'FINALIZACAO' ? CHUTE[e.resultado] || 0 : e.tipo === 'DRIBLE' && e.resultado !== 'CERTO' ? 0 : PONTOS[e.tipo] || 0; if (!p) return;
    if (e.tipo === 'PASSE' && e.pos_fim && (L === 'CASA' ? e.pos_fim[0] : 105 - e.pos_fim[0]) < 45) p *= .35; // tocar a bola atrás não empolga ninguém
    if (perde === L) p *= 1.4; const O = OUTRO[L]; if (this.de !== L) this.v[L] = lim(this.v[L] + p, 0, 100); if (this.de !== O) this.v[O] = Math.max(0, this.v[O] - p * .4); else this.resta -= p * .06;
    if (e.tipo === 'GOL') { this.v[O] = 0; if (this.de === O) this.resta = 0; }
  }
  passo(dt) { // devolve o time que acabou de embalar, se houve
    if (this.de) { this.resta -= dt; this.v[this.de] = lim(this.resta / EMBALO.dura, 0, 1) * 100; if (this.resta <= 0) { this.v[this.de] = 10; this.de = null; } return null; }
    for (const L of ['CASA', 'FORA']) { if (this.v[L] >= 100) return this.ligar(L); this.v[L] = Math.max(0, this.v[L] - dt); } return null;
  }
  ligar(L) { this.de = L; this.resta = EMBALO.dura; this.v[L] = 100; this.v[OUTRO[L]] *= .5; return L; }
  fator(L, k) { return this.de === L ? EMBALO[k] || 1 : 1; }
}

const LanceVivo = {
  GRAMA, POSTE, TRAVESSAO, RAIO, EMBALO, JANELA, Embalo,
  grama: clima => GRAMA[clima] || GRAMA.normal,
  /* a bola cruza a linha do gol em y (distância do meio, com sinal) e z, com velocidade v = {vx (para dentro do gol é positivo), vy, vz}.
     Devolve null (não tocou na trave) ou { vx, vy, vz, entra, onde }: para onde ela sai depois de bater no ferro redondo. */
  trave(y, z, v) {
    const lado = y < 0 ? -1 : 1, oy = (Math.abs(y) - POSTE) / RAIO, oz = (z - TRAVESSAO) / RAIO; let n, onde, o;
    if (Math.abs(oy) < 1 && z < TRAVESSAO) { o = oy; const c = Math.sqrt(1 - o * o); n = [-c, o * lado, 0]; onde = 'poste'; }
    else if (Math.abs(oz) < 1 && Math.abs(y) < POSTE) { o = oz; const c = Math.sqrt(1 - o * o); n = [-c, 0, o]; onde = 'travessao'; } else return null;
    const vn = v.vx * n[0] + v.vy * n[1] + v.vz * n[2]; if (vn >= 0) return null; const k = 1.58 * vn, r = { vx: v.vx - k * n[0], vy: v.vy - k * n[1], vz: v.vz - k * n[2], onde };
    r.entra = o < 0 && r.vx > 1; if (Math.abs(r.vx) < 2) r.vx = r.entra ? 2 : -2.5; r.fora = o >= 0 && r.vx > 0; return r;
  },
  idealChute: d => lim(.2 + d * .0225, .32, .86), // força certa para a distância do gol: de perto, um toque curto; de longe, segure mais
  janela: dif => JANELA[dif] || JANELA.normal,
  acrescimos(eventos, periodo, sorte) { // tempo perdido com gols, trocas, cartões, confusão e VAR, como no futebol de hoje
    let s = periodo === 1 ? .7 : 1.9; for (const e of eventos) if (e.periodo === periodo) s += { GOL: .5, SUBSTITUICAO: .2, CARTAO: .25, CONFUSAO: 1, PENALTI: .5 }[e.tipo] || (e.tipo === 'VAR' && e.resultado === 'REVISAO' ? 1 : 0);
    return Math.round(lim(s + (sorte || 0) * .9, 1, periodo === 1 ? 3 : 7));
  },
  /* de 0 (jogo comum) a 1 (última bola de uma final). s = { periodo, min, dif (diferença no placar, já com o jogo de ida), decisivo, penalti, ultimo } */
  tensao(s) {
    if (s.ultimo && s.dif <= 1) return 1; const m = (s.periodo - 1) * 45 + s.min, perto = s.dif === 0 ? 1 : s.dif === 1 ? .9 : s.dif === 2 ? .3 : 0, fim = s.periodo >= 2 ? lim((m - 76) / 14, 0, 1) : 0;
    return lim(fim * perto * (s.decisivo ? 1 : .85) + (s.penalti ? .3 + .25 * fim * perto + (s.decisivo ? .15 : 0) : 0) + (s.decisivo && s.periodo >= 2 ? .1 * perto : 0), 0, 1);
  }
};
raiz.WFM = raiz.WFM || {}; raiz.WFM.LanceVivo = LanceVivo;
if (typeof module !== 'undefined' && module.exports) module.exports = LanceVivo;
})(typeof window !== 'undefined' ? window : globalThis);
