/* SAFRA DA BASE: toda virada de temporada chega uma turma nova na base do clube da pessoa, e cada garoto tem uma raridade.
   - 0 comum, 1 promessa, 2 joia, 3 craque geracional (j.raro). A base melhor (t.infra.base, 1 a 5) traz mais garotos e mais talento.
   - joia só aparece na virada e na primeira turma; geracional só na virada, nunca duas vezes em menos de 5 temporadas no mesmo clube.
   - a base não cresce sem limite: antes da turma nova, os garotos comuns de menor potencial são liberados.
   - modo jogador: o clube também tem base; quem se destaca sobe e vira companheiro ou concorrente.
   - outros clubes: em vez de guardar uma base para cada um (pesaria no save), poucos talentos por ano entram direto no elenco.
   O que chegou fica em h.safra (técnico) ou C.eu.safra (jogador) = { ano, t, ids, foi, sobe, ver }; a cena está em js/safra-tela.js. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K } = raiz.WFM; if (!K) return;
const antes = {}; for (const k of ['safra', 'novaTemporada']) antes[k] = K[k];
const NIVEIS = [
  { k: 'comum', nome: 'Garoto da base', ico: '🌱', cor: '#9fb3c4' },
  { k: 'promessa', nome: 'Promessa', ico: '✨', cor: '#5fd08a', pot: [82, 6], sobe: [4, 5] },
  { k: 'joia', nome: 'Joia rara', ico: '💎', cor: '#58b8ff', pot: [88, 4], sobe: [6, 5] },
  { k: 'geracional', nome: 'Craque geracional', ico: '🌟', cor: '#ffce4a', pot: [92, 5], sobe: [10, 6] }
];
const TETO = 20, TETO_EU = 12, COMUM = 81, FILHO = 87, DESCANSO = 5; // potencial máximo de um garoto comum e de um filho de jogador
const nivelBase = t => M.clamp((t.infra && t.infra.base) || 1, 1, 5), chances = nb => ({ promessa: .35 + nb * .09, outra: nb * .07, joia: .08 + nb * .035, geracional: .03 + nb * .014 });
const de = j => Math.max(j.raro || 0, j.pot >= 88 ? 2 : j.pot >= 82 ? 1 : 0); // save antigo: quem não tem o selo é lido pelo potencial
function lapidar(j, n, r) { // o garoto comum vira promessa, joia ou geracional
  const x = NIVEIS[n], pot = x.pot[0] + r.int(x.pot[1]); for (let k = x.sobe[0] + r.int(x.sobe[1]); k > 0 && M.geral(j) < pot - 6; k--) for (const a of D.PRINCIPAIS[j.pos]) j.attr[a] = Math.min(86, j.attr[a] + 1); j.pot = pot; j.raro = n;
}
function talentos(C, t, novos, quando) { // quando: 'virada', 'meio' ou 'primeira' (clube que ainda não tinha base)
  const r = K.rng(C, 'raros', t.id, C.data), c = chances(nivelBase(t)); for (const j of novos) { j.pot = Math.max(M.geral(j), Math.min(j.pot, j.pai ? FILHO : COMUM)); if (de(j)) j.raro = de(j); }
  const fila = novos.filter(j => !j.pai && j.idade <= 18 && (j.pos !== 'GOL' || r.chance(.3))).sort((a, b) => b.pot - a.pot), vira = n => { const j = fila.shift(); if (j) lapidar(j, n, r); return j; };
  if (quando === 'virada' && r.chance(c.geracional) && !(C.temporada - t.geracao < DESCANSO) && vira(3)) t.geracao = C.temporada;
  if (quando !== 'meio' && r.chance(c.joia)) vira(2); if (r.chance(c.promessa * (quando === 'meio' ? .5 : 1))) vira(1); if (quando === 'virada' && r.chance(c.outra)) vira(1);
}
function abrirVaga(C, t, teto, min) { // libera os comuns de menor potencial; quem tem selo, é filho de jogador ou já pode subir fica
  const foi = []; while (t.base.length > teto - min) { const j = t.base.filter(x => !de(x) && !x.pai && !K.autoriza(C, t, x).ok).sort((a, b) => a.pot - b.pot || (a.id < b.id ? -1 : 1))[0]; if (!j) break; t.base.splice(t.base.indexOf(j), 1); for (const k of ['pedeVez', 'papoBase']) delete j[k]; C.livres.push(j); foi.push(j.nome); } return foi;
}
const plural = (n, a, b) => `${n} ${n > 1 ? b : a}`;
function noticias(C, t, novos, foi, meu) {
  for (const j of novos) { const n = de(j); if (!n || j.pai) continue; const pos = D.POS_NOME[j.pos].toLowerCase(), quem = `${j.nome}, ${j.idade} anos, ${pos}`;
    K.noticia(C, NIVEIS[n].ico, n === 3 ? `Craque geracional na base do ${t.nome}: ${quem}. Os olheiros dizem que um talento assim aparece uma vez a cada dez anos.` : n === 2 ? `Joia rara na base do ${t.nome}: ${quem}, impressiona todo mundo no primeiro treino.` : `${quem}, é uma promessa da nova turma da base do ${t.nome}.`, 'clube', NIVEIS[n].nome); }
  if (foi) K.noticia(C, '🌱', `Nova safra na base do ${t.nome}: ${plural(novos.length, 'garoto chegou', 'garotos chegaram')}${foi.length ? ` e ${plural(foi.length, 'foi liberado', 'foram liberados')} para abrir vaga` : ''}.${meu ? ' Um deles pode ser seu companheiro em breve.' : ''}`, 'clube');
}
let virando = false;
const selo = (C, t, novos, foi, sobe) => ({ ano: C.temporada, t: t.id, ids: novos.map(j => j.id), foi: foi.slice(0, 12), sobe: sobe || [], ver: 1 });

// ---------- modo jogador ----------
function subirNoClube(C, t) { // quem se destacou na base entra no elenco no lugar do reserva mais fraco da posição
  const nv = K.nivel(t), sobe = []; for (const j of t.base.slice().sort((a, b) => M.geral(b) - M.geral(a) || (a.id < b.id ? -1 : 1))) {
    const g = M.geral(j); if (sobe.length >= (de(j) >= 2 ? 2 : 1) || !(j.idade >= 18 && g >= nv - 8 || j.idade >= 16 && de(j) >= 2 && g >= nv - 13)) continue; const sai = t.jogadores.filter(x => x.pos === j.pos && !x.eu && !x.emprestimo).sort((a, b) => M.geral(a) - M.geral(b))[0]; if (!sai || M.geral(sai) > g + 2 && de(j) < 2) continue;
    t.jogadores.splice(t.jogadores.indexOf(sai), 1); C.livres.push(sai); t.base.splice(t.base.indexOf(j), 1); j.num = 0; K.numerar(t, j); t.jogadores.push(j); sobe.push(j.id);
    const eu = K.eu(C), rival = eu && K.meuClube(C) === t && eu.pos === j.pos; K.noticia(C, rival ? '⚔️' : '🌱', `${j.nome}, ${j.idade} anos, sobe da base para o elenco do ${t.nome}${rival ? '. Ele joga na sua posição e quer o seu lugar.' : '. É seu novo companheiro de time.'}`, 'clube');
  } K.mudou(C); return sobe;
}
function safraEu(C) {
  const feitos = new Map(); K.cadaEu(C, e => {
    const t = K.meuClube(C); if (!t || !t.infra) return; let x = feitos.get(t.id);
    if (!x) { const nb = nivelBase(t), n = 3 + Math.ceil(nb / 2), sobe = subirNoClube(C, t), foi = abrirVaga(C, t, TETO_EU, n), rng = K.rng(C, 'safra', t.id), novos = []; for (let i = 0; i < n && (t.base.length < TETO_EU || !i); i++) { const j = K.garoto(C, t, rng); t.base.push(j); novos.push(j); } talentos(C, t, novos, 'virada'); K.mudou(C); noticias(C, t, novos, foi, true); feitos.set(t.id, x = { novos, foi, sobe }); }
    e.safra = selo(C, t, x.novos, x.foi, x.sobe);
  });
}
// ---------- o resto do mundo ----------
function safraDoMundo(C) { // custo fixo por ano, seja qual for o número de clubes
  const r = K.rng(C, 'safra-mundo'), meus = new Set((C.eus || (C.eu ? [C.eu] : [])).map(e => e.clube)), ts = C.times.filter(t => !t.selecao && t.infra && t.jogadores.length >= 18 && !K.humano(C, t.id) && !meus.has(t.id)); if (!ts.length) return;
  const nasce = n => {
    const t = r.peso(ts, x => nivelBase(x)), pos = r.item(['GOL', 'ZAG', 'ZAG', 'LAT', 'LAT', 'MEI', 'MEI', 'MEI', 'ATA', 'ATA']), nv = K.nivel(t), sai = t.jogadores.filter(x => x.pos === pos && !x.emprestimo && !x.fiel).sort((a, b) => M.geral(a) - M.geral(b))[0]; if (!sai || t.jogadores.filter(x => x.raro).length > 3) return;
    const j = D.criarJogador(K.novoId(C), pos, Math.round(Math.min(nv - 12, 44 + nv * .22)) + r.int(5), 16 + r.int(3), r, t.pais); lapidar(j, n, r); t.jogadores.splice(t.jogadores.indexOf(sai), 1); C.livres.push(sai); K.numerar(t, j); t.jogadores.push(j);
    if (n === 3) K.noticia(C, '🌟', `Craque geracional surge no ${t.nome}: ${j.nome}, ${j.idade} anos, ${D.POS_NOME[j.pos].toLowerCase()}. O mundo inteiro já está de olho nele.`, 'geral', 'Craque geracional');
  };
  for (let i = 0; i < 12; i++) nasce(1); for (let i = 0; i < 3; i++) nasce(2); if (r.chance(.3)) nasce(3); K.mudou(C);
}

Object.assign(K, {
  safra(C, t, rng) {
    const hum = this.humano(C, t.id), virada = virando && !!hum, vazia = !t.base.length, foi = virada ? abrirVaga(C, t, TETO, 3 + Math.ceil(nivelBase(t) / 2)) : null, tinha = new Set(t.base.map(j => j.id));
    if (virada) this.tetoSafra = Math.max(TETO, Math.min(24, t.base.length + 1)); try { antes.safra.call(this, C, t, rng); } finally { delete this.tetoSafra; }
    const novos = t.base.filter(j => !tinha.has(j.id)); if (!novos.length) return; talentos(C, t, novos, virada ? 'virada' : vazia ? 'primeira' : 'meio'); if (hum) noticias(C, t, novos, foi); if (virada) hum.safra = selo(C, t, novos, foi);
  },
  novaTemporada(C) {
    const virou = C.temporada >= 1 && !C.soCopa, ant = virando; virando = virou; let r; try { r = antes.novaTemporada.call(this, C); } finally { virando = ant; } if (!virou) return r;
    if (C.eu) safraEu(C); const eus = new Set((C.eus || (C.eu ? [C.eu] : [])).map(e => e.clube)); for (const t of C.times) if (t.base.length && !eus.has(t.id) && !this.humano(C, t.id)) { t.base = []; this.mudou(C); } // clube que ninguém mais comanda não guarda base
    safraDoMundo(C); return r;
  },
  // ---------- para a tela ----------
  safraDe(C, h) { // { reg, t, lista: [{ j, n }], foi, sobe } da última virada, ou null; quem já saiu da base e do elenco não aparece
    const x = C && !C.soCopa && (C.eu || h || {}).safra, dono = C && (C.eu ? C.eu.clube : h && h.clube); if (!x || !Array.isArray(x.ids) || x.t !== dono) return null; const t = this.time(C, x.t); if (!t) return null; const acha = id => t.base.find(j => j.id === id) || t.jogadores.find(j => j.id === id);
    const lista = x.ids.map(acha).filter(Boolean).map(j => ({ j, n: de(j) })).sort((a, b) => b.n - a.n || b.j.pot - a.j.pot || (a.j.id < b.j.id ? -1 : 1)); return lista.length ? { reg: x, t, lista, foi: x.foi || [], sobe: (x.sobe || []).map(acha).filter(Boolean) } : null;
  },
  safraPendente(C, h) { const s = this.safraDe(C, h); return s && s.reg.ver && s.reg.ano === C.temporada ? s : null; },
  viuSafra(C, h) { const x = (C.eu || h || {}).safra; if (x) x.ver = 0; }
});
raiz.WFM.Safra = { NIVEIS, TETO, TETO_EU, de, chances };
if (typeof module !== 'undefined' && module.exports) module.exports = raiz.WFM.Safra;
})(typeof window !== 'undefined' ? window : globalThis);
