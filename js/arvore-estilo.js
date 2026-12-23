/* ÁRVORE DE ESTILO (carreira de jogador): a cada nível que o atleta sobe ganha 1 ponto de estilo. Os pontos abrem
   habilidades em ramos (Finalizador, Armador, Velocista, Driblador, Muralha, Líder e Goleiro). Cada habilidade dá bônus
   nas qualidades que já existem (finalização, passe, velocidade...). Dentro de um ramo, uma habilidade abre a próxima.
   O nível vem da experiência somada na carreira (C.eu.atl.xpTot). Sem tela. */
(function (raiz) {
'use strict';
const W = raiz.WFM, { Motor: M, Dados: D, Carreira: K } = W, lim = (v, a, b) => M.clamp(v, a, b), r1 = v => Math.round(v * 10) / 10;
const XP_NIVEL = 400;
/* b = bônus nas qualidades; ef = efeito de uma vez (confiança, torcida, fama, ânimo); fs = estrela de finta; so = posição exigida */
const RAMOS = {
  finalizador: { nome: 'Finalizador', ico: '🎯', txt: 'Vive de gol: chute, frieza e cabeçada.', hab: [
    { id: 'fin1', nome: 'Pé calibrado', ico: '🦶', b: { fin: 2 }, c: 1 }, { id: 'fin2', nome: 'Sangue frio', ico: '🧊', b: { fri: 2, fin: 1 }, c: 2 }, { id: 'fin3', nome: 'Matador da área', ico: '🔥', b: { fin: 3, cab: 2 }, c: 3 }] },
  armador: { nome: 'Armador', ico: '📐', txt: 'Enxerga o passe antes de todo mundo.', hab: [
    { id: 'arm1', nome: 'Passe na medida', ico: '🎯', b: { pas: 2 }, c: 1 }, { id: 'arm2', nome: 'Visão de jogo', ico: '👀', b: { vis: 2, pas: 1 }, c: 2 }, { id: 'arm3', nome: 'Maestro', ico: '🎼', b: { pas: 2, vis: 2, cru: 1 }, c: 3 }] },
  velocista: { nome: 'Velocista', ico: '⚡', txt: 'Ganha de todos na corrida.', hab: [
    { id: 'vel1', nome: 'Arranque', ico: '💨', b: { vel: 2 }, c: 1 }, { id: 'vel2', nome: 'Pulmão de aço', ico: '🫁', b: { res: 3 }, c: 2 }, { id: 'vel3', nome: 'Foguete', ico: '🚀', b: { vel: 3, res: 1 }, c: 3 }] },
  driblador: { nome: 'Driblador', ico: '🪄', txt: 'Bola no pé e marcador no chão.', hab: [
    { id: 'dri1', nome: 'Ginga', ico: '💃', b: { dri: 2 }, c: 1 }, { id: 'dri2', nome: 'Corte seco', ico: '↪️', b: { dri: 2, vel: 1 }, c: 2 }, { id: 'dri3', nome: 'Rei do drible', ico: '👑', b: { dri: 2 }, fs: 1, c: 3 }] },
  muralha: { nome: 'Muralha', ico: '🧱', txt: 'Ninguém passa: desarme, posição e força.', hab: [
    { id: 'mur1', nome: 'Carrinho limpo', ico: '🦵', b: { des: 2 }, c: 1 }, { id: 'mur2', nome: 'Leitura de jogo', ico: '🧠', b: { pos: 2, des: 1 }, c: 2 }, { id: 'mur3', nome: 'Paredão', ico: '🛡️', b: { for: 2, cab: 2, des: 1 }, c: 3 }] },
  lider: { nome: 'Líder', ico: '©️', txt: 'Puxa o grupo e o técnico escuta.', hab: [
    { id: 'lid1', nome: 'Voz do vestiário', ico: '🗣️', b: { vis: 1 }, ef: { conf: 5, moral: 8 }, c: 1 }, { id: 'lid2', nome: 'Exemplo no treino', ico: '🏋️', b: { res: 1, pos: 1 }, ef: { conf: 6, torcida: 4 }, c: 2 }, { id: 'lid3', nome: 'Capitão nato', ico: '🎖️', b: { fri: 2, vis: 1 }, ef: { conf: 8, torcida: 6, fama: 3 }, c: 3 }] },
  goleiro: { nome: 'Goleiro', ico: '🧤', txt: 'Só para quem joga no gol.', so: 'GOL', hab: [
    { id: 'gol1', nome: 'Reflexo de gato', ico: '🐱', b: { ref: 2 }, c: 1 }, { id: 'gol2', nome: 'Dono da área', ico: '✋', b: { aer: 2, pos: 1 }, c: 2 }, { id: 'gol3', nome: 'Pegador de pênalti', ico: '🥅', b: { pen: 3, ref: 1 }, c: 3 }] }
};
const HAB = {}; for (const [r, x] of Object.entries(RAMOS)) x.hab.forEach((h, i) => { HAB[h.id] = { ...h, ramo: r, i }; });
function arv(e) { const a = K.atlEu(e); a.hab = a.hab || {}; if (typeof a.peBonus !== 'number') a.peBonus = 0; return a; }
const nivelDe = xp => 1 + Math.floor(Math.max(0, xp) / XP_NIVEL);
Object.assign(K, {
  RAMOS_ESTILO: RAMOS, HAB_ESTILO: HAB, XP_NIVEL_ESTILO: XP_NIVEL,
  nivelEu(C) { const a = arv(C.eu), n = nivelDe(a.xpTot); return { nivel: n, xp: a.xpTot, pct: Math.round(a.xpTot % XP_NIVEL / XP_NIVEL * 100), falta: Math.ceil(XP_NIVEL - a.xpTot % XP_NIVEL) }; },
  pontosEstiloEu(C) { const a = arv(C.eu), gasto = Object.keys(a.hab).reduce((s, k) => s + (HAB[k] ? HAB[k].c : 0), 0); return Math.max(0, nivelDe(a.xpTot) - 1 + a.peBonus - gasto); },
  estadoHab(C, id) { // 'tem' | 'pode' | 'caro' | 'antes' (falta a anterior) | 'pos' (não é da sua posição)
    const h = HAB[id], a = arv(C.eu), j = this.eu(C); if (!h || !j) return null; if (a.hab[id]) return 'tem'; const r = RAMOS[h.ramo];
    if (r.so && j.pos !== r.so) return 'pos'; if (h.i > 0 && !a.hab[r.hab[h.i - 1].id]) return 'antes'; return this.pontosEstiloEu(C) >= h.c ? 'pode' : 'caro';
  },
  arvoreEu(C) { const N = this.nivelEu(C), p = this.pontosEstiloEu(C); return { ...N, pontos: p, ramos: Object.entries(RAMOS).map(([k, r]) => ({ k, ...r, hab: r.hab.map(h => ({ ...h, est: this.estadoHab(C, h.id) })), feitas: r.hab.filter(h => arv(C.eu).hab[h.id]).length })) }; },
  bonusTxt(h) { return Object.entries(h.b || {}).map(([a, v]) => `+${v} ${D.ATTR_NOME[a] || a}`).concat(h.fs ? ['+1 estrela de finta'] : []).concat(Object.entries(h.ef || {}).map(([k, v]) => `${{ conf: 'técnico', torcida: 'torcida', fama: 'fama', moral: 'ânimo' }[k]} +${v}`)).join(' · '); },
  aprenderEu(C, id) { // devolve null quando deu certo, ou o motivo
    const h = HAB[id], st = this.estadoHab(C, id); if (!h || !st) return 'Habilidade desconhecida.'; if (st === 'tem') return 'Você já tem.'; if (st === 'pos') return `Só para quem joga de ${D.POS_NOME[RAMOS[h.ramo].so] || 'goleiro'}.`;
    if (st === 'antes') return `Primeiro abra "${RAMOS[h.ramo].hab[h.i - 1].nome}".`; if (st === 'caro') return `Faltam pontos de estilo: custa ${h.c}.`;
    const e = C.eu, j = this.eu(C), a = arv(e); a.hab[id] = this.ano(C);
    for (const [k, v] of Object.entries(h.b || {})) if (k in j.attr) j.attr[k] = lim(j.attr[k] + v, 1, 99);
    if (h.fs) j.fs = Math.min(5, M.finta(j) + h.fs); const f = h.ef || {}; if (f.conf) e.conf = r1(lim(e.conf + f.conf, 0, 100)); if (f.torcida) e.torcida = r1(lim(e.torcida + f.torcida, 0, 100)); if (f.fama) e.fama = r1(lim(e.fama + f.fama, 0, 100)); if (f.moral) j.moral = Math.round(lim(j.moral + f.moral, 20, 100));
    const t = this.meuClube(C); if (t) this.noticia(C, h.ico, `${j.nome} mostra uma nova arma: ${h.nome.toLowerCase()}.`, 'clube', 'Estilo'); return null;
  }
});
if (typeof module !== 'undefined' && module.exports) module.exports = RAMOS;
})(typeof window !== 'undefined' ? window : globalThis);
