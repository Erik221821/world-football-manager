/* SÓ OS MEUS LANCES (carreira de jogador): a partida corre sozinha e devolve o comando quando a jogada chega no jogador da pessoa.
   É a mesma partida de verdade (js/arcade.js): placar, notas e estatísticas saem do mesmo lugar.
   Aqui também ficam as regras da conversa do intervalo. Sem tela nenhuma: roda também nos testes. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, M = WF.Motor, K = WF.Carreira, OUTRO = { CASA: 'FORA', FORA: 'CASA' }, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const CORRE = 16, FESTA = 1.5, PASSO = .05; // velocidade entre os lances e na comemoração de um gol
const TXT = { bola: ['A BOLA É SUA!', 'Parta para cima'], ataque: ['O TIME ATACA!', 'Peça a bola ou apareça na área'], defesa: ['PERIGO!', 'Ajude a roubar a bola'], gol: ['SEGURA, GOLEIRO!', 'Eles vêm para cima'], PENALTI: ['PÊNALTI PARA VOCÊ!', 'Respire e escolha o canto'], FALTA: ['A FALTA É SUA!', 'Capriche na cobrança'], ESCANTEIO: ['ESCANTEIO!', 'Hora de decidir na área'], voce: ['VOCÊ ASSUMIU!', 'O jogo é seu'] };

class Lances {
  constructor(J, id) { Object.assign(this, { J, id, hum: J.hum, modo: 'corre', tipo: null, n: 0, t: 0, perdeu: 0, calma: 2.5, sobra: 0, lento: 0, total: 0 }); J.hum = {}; }
  get eu() { return this.J.P.get(this.id) || null; }
  get corre() { return this.modo === 'corre'; }
  get festa() { const f = this.J.fase; return f === 'gol' || f === 'var'; }
  gatilho() { // a jogada chegou nele?
    const J = this.J, a = this.eu; if (!a) return null; const L = a.lado, u = J.u(L, a.x), pos = a.slot[0], q = J.com, gk = pos === 'GOL', tras = pos === 'ZAG' || pos === 'LAT';
    if (J.fase === 'parada' && J.pd) { const p = J.pd; if (p.time === L && p.quem === a && (p.tipo === 'PENALTI' || p.tipo === 'FALTA' && J.u(L, J.bola.x) > 62 || p.tipo === 'ESCANTEIO')) return p.tipo; if (p.time === L && p.tipo === 'ESCANTEIO' && !gk && u > 80 && this.calma <= 0) return 'ESCANTEIO'; return null; }
    if (J.fase !== 'jogo' || !q || this.calma > 0) return null;
    if (q === a) return !gk && u > (tras ? 50 : pos === 'ATA' ? 58 : 54) ? 'bola' : null;
    if (q.lado === L) return !gk && !tras && J.u(L, q.x) > 74 && u > 68 && dist(q, a) < 24 ? 'ataque' : null;
    const p = J.u(q.lado, q.x); if (gk) return p > 80 && Math.abs(q.y - 34) < 20 ? 'gol' : null; return (tras ? p > 70 && dist(q, a) < 11 : (pos === 'VOL' || pos === 'MEI') && p > 58 && dist(q, a) < 7) ? 'defesa' : null;
  }
  comecar(tipo) { this.modo = 'meu'; this.tipo = tipo; this.n++; this.t = this.perdeu = this.longe = 0; this.lento = 1; this.J.hum = this.hum; }
  largar(calma) { this.modo = 'corre'; this.tipo = null; this.sobra = 0; this.calma = calma === undefined ? 7 : calma; this.J.hum = {}; }
  acabou(dt) { // a jogada dele terminou?
    const J = this.J, a = this.eu; if (!a) return true; const L = a.lado, q = J.com;
    if (this.festa) return false; if (J.fase === 'parada') { const p = J.pd; return !(p && p.time === L && (p.quem === a && p.tipo !== 'SAIDA' || J.u(L, J.bola.x) > 66 && ['ESCANTEIO', 'FALTA', 'PENALTI'].includes(p.tipo) && this.longe < 6)); }
    if (J.fase !== 'jogo') return true; if (J.chute) { this.perdeu = 0; return false; } this.t += dt; const def = this.tipo === 'defesa' || this.tipo === 'gol';
    if (def) { if (q === a && a.slot[0] !== 'GOL') { this.tipo = 'bola'; this.perdeu = 0; return false; } const longe = q && q.lado !== L && J.u(q.lado, q.x) < 52; this.perdeu = q && q.lado === L || longe ? this.perdeu + dt : 0; return this.perdeu > 1.1 || this.t > 24; }
    const saiu = q && (q.lado !== L || q !== a && J.u(L, q.x) < 46); this.perdeu = saiu ? this.perdeu + dt : q ? 0 : this.perdeu; this.longe = q === a ? 0 : this.longe + dt; return this.perdeu > 1.5 || this.longe > 6 || this.t > 40 && q !== a;
  }
  /* dt em segundos de verdade. Devolve 'comeca', 'termina' ou nada. "cada" roda depois de cada passinho; se devolver true, o quadro para ali. */
  passo(dt, ctr, cada) {
    const J = this.J; if (J.fase === 'fim' || J.fase === 'intervalo') return null; const para = () => cada && cada() || J.fase === 'fim' || J.fase === 'intervalo';
    if (this.corre) {
      if (this.festa) { const n = Math.max(1, Math.ceil(dt * 62)), p = dt * FESTA / n; for (let i = 0; i < n; i++) { J.atualizar(p, {}); if (para()) break; } return null; }
      this.sobra = Math.min(.8, this.sobra + dt * CORRE * (this.eu ? 1 : 2)); while (this.sobra >= PASSO) { this.sobra -= PASSO; this.calma -= PASSO; J.atualizar(PASSO, {}); if (para() || this.festa) { this.sobra = 0; break; } const g = this.gatilho(); if (g) { this.comecar(g); return 'comeca'; } } return null;
    }
    const f = this.lento > 0 ? .28 : 1; this.lento -= dt; this.total += dt; const n = Math.max(1, Math.ceil(dt * 62)), p = dt * f / n; for (let i = 0; i < n; i++) { J.atualizar(p, ctr || {}); if (para()) return null; if (this.acabou(p)) { this.largar(); return 'termina'; } } return null;
  }
  assumir() { if (!this.corre || !this.eu || this.festa) return false; this.comecar('voce'); return true; }
  soltar() { this.J.hum = this.hum; } // devolve o motor como estava
}
Lances.TXT = TXT; WF.Lances = Lances;

// ---------- intervalo: o técnico fala do jogo da pessoa, e ela responde ----------
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
WF.Intervalo = {
  /* o que o técnico viu no primeiro tempo e o que dá para responder. cond e moral valem no segundo tempo; o resto só depois do fim do jogo */
  conversa(J, id) {
    const T = J.travas[id], a = J.P.get(id); if (!T || !a) return null; const L = T.L, d = J.placar[L] - J.placar[OUTRO[L]], n = T.nt.v, gols = J.eventos.filter(e => e.tipo === 'GOL' && e.autor === id).length, cansado = a.cond < 62, frente = ['ATA', 'PNT', 'MEI'].includes(a.slot[0]);
    const humor = gols >= 2 || n >= 7.4 ? 'feliz' : n < 5.9 || d <= -2 ? 'bravo' : 'normal';
    const jogo = d > 0 ? 'Estamos na frente, mas não acabou.' : d < 0 ? 'Estamos atrás. Dá para virar.' : 'Tudo igual. Quem quiser mais, leva.';
    const teu = gols >= 2 ? `${gols} gols no primeiro tempo! Continue assim que hoje a noite é sua.` : gols ? 'Belo gol. Agora quero ver você de novo dentro da área.' : n >= 7 ? 'Você está jogando muito. O time procura você o tempo todo.' : n < 5.9 ? 'Você está sumido. Preciso de mais, e preciso agora.' : cansado ? 'Estou vendo você cansar. Consegue continuar?' : frente ? 'Falta caprichar na última bola. A chance vai aparecer.' : 'Boa pegada. Não deixe espaço nas suas costas.';
    const ops = [
      { k: 'grupo', ico: '🤝', nome: '“Vamos juntos, professor.”', txt: 'O técnico gosta. O time todo volta mais ligado.' },
      { k: 'promessa', ico: '🔥', nome: frente ? '“Deixa comigo: vou marcar.”' : '“Hoje ninguém passa por mim.”', txt: frente ? 'Marque ou dê o passe para o gol no 2º tempo e ganhe moral com todos. Se falhar, a promessa pesa.' : 'Não sofra gol no 2º tempo e ganhe moral com todos. Se falhar, a promessa pesa.' },
      { k: 'folego', ico: '💧', nome: '“Só preciso respirar.”', txt: 'Você descansa e volta com mais fôlego.' }
    ];
    if (humor === 'bravo') ops.push({ k: 'discute', ico: '😤', nome: '“A culpa não é só minha.”', txt: 'Você volta com raiva e mais força, mas o técnico não esquece.' });
    return { humor, jogo, teu, ops, d, nota: n, gols };
  },
  responder(J, id, k) { // vale na hora para o corpo; a confiança só muda quando a partida termina
    const T = J.travas[id], a = J.P.get(id); if (!T || !a || T.falou) return null; T.falou = { k, conta: this.conta(J, id) }; const time = J.T[T.L].campo, mexe = (x, c) => { x.cond = lim(x.cond + c, 0, 100); };
    if (k === 'grupo') time.forEach(x => mexe(x, 4)); else if (k === 'promessa') mexe(a, 5); else if (k === 'folego') mexe(a, 14); else mexe(a, 8);
    return { grupo: 'O vestiário inteiro bate palmas. Todo mundo volta ligado.', promessa: 'O técnico aponta para você: “Vou cobrar!”', folego: 'Água, gelo e silêncio. As pernas agradecem.', discute: 'O vestiário fica mudo. Agora é provar em campo.' }[k] || '';
  },
  conta(J, id) { const L = J.travas[id].L; return { fez: J.eventos.filter(e => e.tipo === 'GOL' && (e.autor === id || e.assistencia === id)).length, levou: J.placar[OUTRO[L]] }; },
  final(J, id) { // o que a conversa rendeu, no fim do jogo
    const T = J.travas[id], f = T && T.falou; if (!f) return null; const c = this.conta(J, id), a = J.P.get(id) || J.cfg[T.L.toLowerCase()].time.jogadores.find(j => j.id === id), frente = ['ATA', 'PNT', 'MEI'].includes(a.slot ? a.slot[0] : a.pos);
    if (f.k === 'grupo') return { conf: .8, txt: '🤝 O técnico gostou da sua conversa no intervalo.' }; if (f.k === 'discute') return T.nt.v >= 7 ? { conf: -.5, torcida: .5, txt: '😤 Você discutiu no intervalo, mas respondeu em campo.' } : { conf: -2.5, txt: '😤 O técnico não esqueceu a discussão do intervalo.' };
    if (f.k !== 'promessa') return null; const ok = frente ? c.fez > f.conta.fez : c.levou === f.conta.levou; return ok ? { conf: 2, torcida: 1.5, txt: '🔥 Promessa cumprida! O vestiário e a torcida vibraram.' } : { conf: -1.2, torcida: -.6, txt: '🔥 A promessa do intervalo não saiu do papel.' };
  }
};
if (K) K.efeitoIntervalo = function (C, r) { const e = C.eu; if (!e || !r) return null; for (const k of ['conf', 'torcida']) if (r[k]) e[k] = Math.round(lim((e[k] || 0) + r[k], 0, 100) * 10) / 10; return r.txt; };
if (typeof module !== 'undefined' && module.exports) module.exports = { Lances };
})(typeof window !== 'undefined' ? window : globalThis);
