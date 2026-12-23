/* METAS DO TÉCNICO POR PARTIDA (carreira de jogador): antes de cada jogo o técnico pede três coisas
   ("2 finalizações no gol", "70% de passes certos", "1 assistência", "nota 7 ou mais"...). Depois do jogo
   o resultado aparece com a recompensa em experiência, ânimo e confiança do técnico.
   window.MetasPartida = { gerar(jogador, partida), conferir(estatisticasDoJogador, metas), estatisticas(partida, id) }.
   Os campos novos ficam em C.eu.atl e nascem sozinhos em saves antigos. Sem tela. */
(function (raiz) {
'use strict';
const W = raiz.WFM, { Motor: M, Carreira: K } = W, lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10, vg = v => String(v).replace('.', ',');
const antes = {}; for (const k of ['depoisDoJogoEu', 'xpEu']) antes[k] = K[k];
const pl = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
/* cada tipo de meta: o que mede, o texto, o ícone e para quais posições faz sentido (peso por posição) */
const TIPOS = {
  noAlvo: { ico: '🎯', nome: 'Finalizações no gol', txt: n => `${pl(n, 'finalização', 'finalizações')} no gol`, v: s => s.noAlvo, pos: { ATA: 5, MEI: 2, LAT: 0, ZAG: 0, GOL: 0 }, base: { ATA: 2, MEI: 1 } },
  gols: { ico: '⚽', nome: 'Gols', txt: n => `Fazer ${pl(n, 'gol', 'gols')}`, v: s => s.gols, pos: { ATA: 3, MEI: 1, LAT: 0, ZAG: 0, GOL: 0 }, base: { ATA: 1, MEI: 1 } },
  assist: { ico: '👟', nome: 'Assistências', txt: n => `Dar ${pl(n, 'assistência', 'assistências')}`, v: s => s.assist, pos: { ATA: 2, MEI: 4, LAT: 2, ZAG: 0, GOL: 0 }, base: { ATA: 1, MEI: 1, LAT: 1 } },
  passes: { ico: '📐', nome: 'Passes certos', txt: n => `${n}% de passes certos (mínimo de 5 passes)`, v: s => s.passesTot >= 5 ? s.pctPasse : 0, pos: { ATA: 1, MEI: 5, LAT: 3, ZAG: 4, GOL: 1 }, base: { ATA: 65, MEI: 75, LAT: 70, ZAG: 78, GOL: 60 }, pct: 1 },
  desarmes: { ico: '🛡️', nome: 'Desarmes', txt: n => `${pl(n, 'desarme', 'desarmes')}`, v: s => s.desarmes, pos: { ATA: 0, MEI: 2, LAT: 4, ZAG: 5, GOL: 0 }, base: { MEI: 1, LAT: 2, ZAG: 2 } },
  dribles: { ico: '🪄', nome: 'Dribles certos', txt: n => `${pl(n, 'drible certo', 'dribles certos')}`, v: s => s.dribles, pos: { ATA: 3, MEI: 2, LAT: 2, ZAG: 0, GOL: 0 }, base: { ATA: 2, MEI: 1, LAT: 1 } },
  defesas: { ico: '🧤', nome: 'Defesas', txt: n => `${pl(n, 'defesa', 'defesas')}`, v: s => s.defesas, pos: { GOL: 5 }, base: { GOL: 3 } },
  limpo: { ico: '🟨', nome: 'Sem cartão', txt: () => 'Terminar o jogo sem cartão', v: s => s.cartoes ? 0 : 1, pos: { ATA: 0, MEI: 1, LAT: 2, ZAG: 3, GOL: 1 }, base: { MEI: 1, LAT: 1, ZAG: 1, GOL: 1 }, sim: 1 },
  nota: { ico: '⭐', nome: 'Nota', txt: n => `Nota ${vg(n)} ou mais`, v: s => s.nota, pos: {}, base: {} }
};
const PREMIO = { xp: 22, moral: 3, conf: 1.2 }, TODAS = { xp: 35, moral: 2, conf: 1.5 };
/* jogador = { id, pos, attr? }, partida = { id, status: 'titular'|'banco', forca: diferença de nível (positivo = rival mais forte) } */
function gerar(jogador, partida) {
  jogador = jogador || {}; partida = partida || {}; const pos = TIPOS.passes.base[jogador.pos] !== undefined ? jogador.pos : 'MEI', banco = partida.status === 'banco', dif = +partida.forca || 0;
  const r = M.criarRng(M.hash(String(partida.id || 'jogo'), String(jogador.id || 'eu'), 'metasP')), pool = Object.keys(TIPOS).filter(k => k !== 'nota' && (TIPOS[k].pos[pos] || 0) > 0), out = [];
  while (out.length < 2 && pool.length) { // sorteio com peso da posição
    const tot = pool.reduce((s, k) => s + TIPOS[k].pos[pos], 0); let x = r.entre(0, tot), i = 0; for (; i < pool.length - 1; i++) { x -= TIPOS[pool[i]].pos[pos]; if (x <= 0) break; } out.push(pool.splice(i, 1)[0]);
  }
  const metas = out.map(k => { const T = TIPOS[k]; let n = T.base[pos] || 1; if (T.pct) n = lim(n - (banco ? 10 : 0) - Math.max(0, dif) * 1.5 + Math.min(0, -dif) * .5 + r.int(3) * 2, 50, 90); else if (!T.sim) { if (banco) n = Math.max(1, n - 1); else if (dif < -6 && r.chance(.5)) n++; } return { k, n: Math.round(n), ico: T.ico, txt: T.txt(Math.round(n)) }; });
  const nt = r1(lim((banco ? 6.6 : 7) - (dif > 6 ? .3 : 0) + (dif < -6 ? .2 : 0), 6.3, 7.4)); metas.push({ k: 'nota', n: nt, ico: TIPOS.nota.ico, txt: TIPOS.nota.txt(nt) });
  return metas;
}
/* tira os números de um jogador de uma partida do motor ou do arcade */
function estatisticas(partida, id, nota) {
  const s = { jogou: false, nota: 0, gols: 0, assist: 0, chutes: 0, noAlvo: 0, passes: 0, passesErrados: 0, passesTot: 0, pctPasse: 0, desarmes: 0, dribles: 0, defesas: 0, cartoes: 0 };
  if (!partida || !partida.eventos) return s; const R = M.resumo(partida), q = R.jogadores[id]; if (!q) return s;
  const ev = partida.eventos; s.jogou = !partida.estado || !!partida.estado[id]; s.nota = r1(nota !== undefined ? nota : partida.notas && partida.notas[id] !== undefined ? partida.notas[id] : q.nota); s.gols = q.gols || 0; s.assist = q.assist || 0; s.chutes = q.chutes || 0; s.desarmes = q.desarmes || 0; s.defesas = q.defesas || 0; s.cartoes = (q.amarelo || 0) + (q.vermelho || 0);
  let certos = 0, errados = 0;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i]; if (e.autor !== id) continue;
    if ((e.tipo === 'FINALIZACAO' || e.tipo === 'PENALTI') && (e.resultado === 'GOL' || e.resultado === 'DEFENDIDO')) s.noAlvo++;
    else if (e.tipo === 'DRIBLE' && e.resultado === 'CERTO') s.dribles++;
    else if (e.tipo === 'PASSE_ERRADO' || (e.tipo === 'PASSE' || e.tipo === 'CRUZAMENTO') && e.resultado === 'ERRADO') errados++; // o arcade pode avisar o passe errado
    else if (e.tipo === 'PASSE' || e.tipo === 'CRUZAMENTO') { certos++; const n = ev[i + 1]; if (n && n.time && n.time !== e.time && (n.tipo === 'DESARME' || n.tipo === 'CORTE')) { certos--; errados++; } } // a bola foi parar no rival
  }
  s.passes = Math.max(0, certos); s.passesErrados = errados; s.passesTot = s.passes + errados; s.pctPasse = s.passesTot ? Math.round(s.passes / s.passesTot * 100) : 0; return s;
}
/* confere as metas com os números do jogo; devolve cada meta com o valor e o prêmio somado */
function conferir(st, metas) {
  st = st || {}; metas = metas || ultimas || []; const v = metas.map(m => { const T = TIPOS[m.k], x = T ? +T.v(st) || 0 : 0; return { ...m, v: T && T.pct ? x : r1(x), ok: !!st.jogou && x >= m.n }; }), n = v.filter(m => m.ok).length, todas = n === v.length && n > 0;
  const premio = { xp: n * PREMIO.xp + (todas ? TODAS.xp : 0), moral: n * PREMIO.moral + (todas ? TODAS.moral : 0) - (st.jogou && !n ? 3 : 0), conf: r1(n * PREMIO.conf + (todas ? TODAS.conf : 0) - (st.jogou && !n ? 1.5 : 0)) };
  return { metas: v, cumpridas: n, total: v.length, todas, jogou: !!st.jogou, premio };
}
let ultimas = null;
const MP = { TIPOS, gerar(j, p) { return ultimas = gerar(j, p); }, conferir, estatisticas, PREMIO, TODAS };

// ---------- encaixe na carreira de jogador ----------
function atl(e) { if (!e) return null; const a = e.atl = e.atl || {}; if (typeof a.xpTot !== 'number') a.xpTot = Math.round((e.carreira ? e.carreira.jogos : 0) * 35 + (e.temporadas ? e.temporadas.length : 0) * 300); a.mpHist = a.mpHist || []; return a; }
Object.assign(K, {
  atlEu: atl,
  metasPartidaEu(C, jogo) { // as metas do técnico para o meu próximo jogo (guarda para valer igual depois)
    if (!C.eu || !jogo) return null; const a = atl(C.eu), s = this.statusEu(C, jogo); if (!s || s.s === 'fora') return null; if (a.mp && a.mp.jogo === jogo.id) return a.mp;
    const ri = this.time(C, s.L === 'CASA' ? jogo.fora : jogo.casa), forca = ri ? Math.round(this.nivel(ri) - this.nivel(s.t)) : 0;
    a.mp = { jogo: jogo.id, s: s.s, metas: gerar({ id: s.j.id, pos: s.j.pos }, { id: jogo.id, status: s.s, forca }) }; return a.mp;
  },
  depoisDoJogoEu(C, jogo, partida, x, fora) {
    const e = C.eu, a = atl(e), tinha = a.mp && a.mp.jogo === jogo.id ? a.mp : null, r = antes.depoisDoJogoEu.call(this, C, jogo, partida, x, fora), u = e.ult; if (!u || u.jogo !== jogo.id) return r;
    const metas = tinha ? tinha.metas : gerar({ id: x.j.id, pos: x.j.pos }, { id: jogo.id, status: 'titular', forca: 0 }), st = estatisticas(partida, x.j.id, u.jogou ? u.nota : undefined); if (!u.jogou) st.jogou = false; else st.nota = u.nota;
    const res = conferir(st, metas), j = this.eu(C); a.mp = null;
    if (res.jogou) { if (res.premio.xp) this.xpEu(C, res.premio.xp); e.conf = r1(lim(e.conf + res.premio.conf, 0, 100)); if (j) j.moral = Math.round(lim(j.moral + res.premio.moral, 20, 100)); }
    u.mp = { n: res.cumpridas, t: res.total, ok: res.metas.map(m => [m.ico, m.txt, m.v, m.ok ? 1 : 0, m.k]), p: res.premio, j: res.jogou ? 1 : 0, pct: st.pctPasse, pt: st.passesTot };
    a.mpHist = [res.jogou ? res.cumpridas : -1].concat(a.mpHist).slice(0, 20); return r;
  },
  xpEu(C, v) { const r = antes.xpEu.call(this, C, v); if (v > 0 && C.eu) atl(C.eu).xpTot = r1(atl(C.eu).xpTot + v); return r; }
});
W.MetasPartida = MP; if (typeof window !== 'undefined') window.MetasPartida = MP; else raiz.MetasPartida = MP;
if (typeof module !== 'undefined' && module.exports) module.exports = MP;
})(typeof window !== 'undefined' ? window : globalThis);
