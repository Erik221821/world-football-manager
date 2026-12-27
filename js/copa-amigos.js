/* COPA ENTRE AMIGOS (regras, sem tela e sem conexão): mini-torneio mata-mata entre quem está na sala de amigos.
   Cada pessoa escolhe um clube grande; as vagas que sobram viram times do computador. Os jogos são simulados com a
   mesma semente em todos os aparelhos (o resultado é igual em todos). Empate vai para os pênaltis, cobrados de verdade
   pelos dois amigos (rede.js troca as escolhas). Também guarda o ranking entre amigos neste aparelho. */
(function (raiz) {
'use strict';
const W = raiz.WFM, { Motor: M, Dados: D, Carreira: K } = W;
let TIMES = null; const times = () => TIMES || (TIMES = D.criarTimes(2026));
const forca = t => K && K.nivel ? K.nivel(t) : t.jogadores.reduce((s, j) => s + M.geral(j), 0) / Math.max(1, t.jogadores.length);
function clubes(n) { // os clubes mais fortes do mundo, para escolher
  return times().filter(t => t.jogadores.length >= 16 && !t.selecao && !(D.LIGAS[t.div] || {}).convidados).map(t => ({ t, f: forca(t) })).sort((a, b) => b.f - a.f).slice(0, n || 32).map(x => ({ id: x.t.id, nome: x.t.nome, nv: Math.round(x.f) }));
}
const time = id => times().find(t => t.id === id) || null;
/* monta a chave: inscritos = [{ k: chave, nome, time }], completa até 4 ou 8 com o computador */
function nova(inscritos, seed) {
  const r = M.criarRng(seed >>> 0), v = inscritos.slice(), tam = v.length <= 4 ? 4 : 8, usados = new Set(v.map(x => x.time)), cpu = clubes(32).filter(c => !usados.has(c.id));
  for (let i = v.length - 1; i > 0; i--) { const k = r.int(i + 1); [v[i], v[k]] = [v[k], v[i]]; }
  const lugares = v.map(x => ({ k: x.k, nome: x.nome, time: x.time })); while (lugares.length < tam) { const c = cpu.splice(r.int(Math.min(12, cpu.length)), 1)[0]; lugares.push({ k: null, nome: 'Computador', time: c.id }); }
  const ordem = []; for (let i = 0; i < tam / 2; i++) ordem.push(lugares[i], lugares[tam - 1 - i]); // humanos espalhados: não se pegam todos logo de cara
  const fase = []; for (let i = 0; i < tam; i += 2) fase.push({ a: ordem[i], b: ordem[i + 1], res: null });
  return { seed: seed >>> 0, fases: [fase], fim: false, campeao: null };
}
const NOMES = { 1: 'Final', 2: 'Semifinal', 4: 'Quartas de final' }, nomeFase = n => NOMES[n] || 'Oitavas';
function cfg(copa, f, i) { // o jogo i da fase f: igual em todos os aparelhos
  const x = copa.fases[f][i], A = time(x.a.time), B = time(x.b.time), fm = t => t.formacao && M.FORMACOES[t.formacao] ? t.formacao : '4-3-3', lado = (t, ia) => JSON.parse(JSON.stringify({ time: t, formacao: fm(t), titulares: M.escalar(t, fm(t)), ia }));
  return { seed: M.hash(copa.seed, 'copaAmigos', f, i), casa: lado(A, true), fora: lado(B, true), clima: 'noite', arbitro: (D.ARBITROS || [])[M.hash(copa.seed, f, i) % Math.max(1, (D.ARBITROS || []).length)] || { nome: 'Árbitro', rigor: .3, pen: .3 }, publico: .95, semSurpresas: true, var: true, comp: 'amistoso', visita: .5, apoioFora: .5, importancia: .7 + f * .1, quente: .4, temp: 22, tv: { f: 4, cameras: 11, canais: ['TV Grande Área'] }, regras: { desempate: true, maxSubs: 5, serie: 5, decisivo: true } };
}
function jogar(copa, f, i) { const c = cfg(copa, f, i), p = M.simular(c, []); return { p, cfg: c }; }
function disputa(p) { return W.Disputa ? W.Disputa.daPartida(p, p.cfg.regras.serie || 5) : null; }
/* simula a fase atual. Devolve a lista de jogos que precisam de pênaltis entre humanos (o resto se resolve aqui) */
function rodar(copa, penHumano, pula) { // pula(x) = jogo entre dois amigos que vai ser jogado de verdade
  const f = copa.fases.length - 1, fase = copa.fases[f], pend = [];
  fase.forEach((x, i) => { if (x.res) return; delete x.vivo; if (pula && x.a.k && x.b.k && pula(x)) { x.vivo = 1; return; } const { p } = jogar(copa, f, i); x.res = { pl: [p.placar.CASA, p.placar.FORA], gols: p.eventos.filter(e => e.tipo === 'GOL').map(e => [e.time === 'CASA' ? 0 : 1, Math.floor((e.tl || 0) / 60)]) };
    if (!p.precisaPenaltis) x.res.v = p.placar.CASA > p.placar.FORA ? 0 : 1;
    else if (penHumano && (x.a.k || x.b.k)) { x.res.pen = { pend: 1 }; pend.push(i); }
    else { const d = disputa(p).simularAteFim(); x.res.pen = { pl: [d.placar.CASA, d.placar.FORA] }; x.res.v = d.vencedor === 'CASA' ? 0 : 1; } });
  return pend;
}
function resultado(copa, f, i, pl) { // placar de uma partida jogada de verdade; empate vai para os pênaltis dos dois
  const x = copa.fases[f] && copa.fases[f][i]; if (!x || x.res || !x.vivo) return false; const n = v => Math.max(0, Math.min(99, Math.round(+v) || 0)); x.res = { pl: [n(pl[0]), n(pl[1])], gols: [], real: 1 }; delete x.vivo; if (x.res.pl[0] === x.res.pl[1]) x.res.pen = { pend: 1 }; else x.res.v = x.res.pl[0] > x.res.pl[1] ? 0 : 1; return true;
}
function penaltis(copa, f, i, pl) { const x = copa.fases[f][i]; x.res.pen = { pl }; x.res.v = pl[0] > pl[1] ? 0 : 1; }
function avancar(copa) { // todos decididos: monta a próxima fase ou acaba
  const f = copa.fases.length - 1, fase = copa.fases[f]; if (copa.fim || fase.some(x => !x.res || x.res.v === undefined)) return false; const vivos = fase.map(x => x.res.v ? x.b : x.a);
  if (vivos.length === 1) { copa.fim = true; copa.campeao = vivos[0]; return true; } const nf = []; for (let i = 0; i < vivos.length; i += 2) nf.push({ a: vivos[i], b: vivos[i + 1], res: null }); copa.fases.push(nf); return true;
}
// ---------- ranking entre amigos, guardado neste aparelho ----------
let mem = null; // sem localStorage (testes no node), fica só na memória
const CH = 'wfm_ranking_amigos', ler = () => { let o = null; try { o = JSON.parse(raiz.localStorage.getItem(CH)); } catch (e) { o = mem ? JSON.parse(mem) : null; } return o && o.t ? o : { t: {}, vistos: [] }; };
const gravar = o => { mem = JSON.stringify(o); try { raiz.localStorage.setItem(CH, mem); } catch (e) { /* sem espaço: fica na memória */ } };
function anotar(chave, a, b, ga, gb, extra) { // a e b = nomes; anota só uma vez por chave
  const o = ler(); if (o.vistos.includes(chave)) return false; o.vistos = [chave].concat(o.vistos).slice(0, 300); const L = n => o.t[n] = o.t[n] || { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, copas: 0, pen: 0 };
  if (extra && extra.prova) { if (extra.venceu) { const x = L(extra.venceu), k = extra.pen ? 'pen' : 'des'; x[k] = (x[k] || 0) + 1; } gravar(o); return true; } // prova rápida (pênaltis, faltas...): vale 1 ponto para quem vence e não conta como jogo
  for (const [n, gp, gc] of [[a, ga, gb], [b, gb, ga]]) { if (!n) continue; const x = L(n); x.j++; x.gp += gp; x.gc += gc; if (gp > gc) x.v++; else if (gp < gc) x.d++; else x.e++; }
  if (extra && extra.pen && extra.venceu) L(extra.venceu).pen++; gravar(o); return true;
}
function campeao(chave, nome) { const o = ler(); if (o.vistos.includes(chave)) return false; o.vistos = [chave].concat(o.vistos).slice(0, 300); (o.t[nome] = o.t[nome] || { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, copas: 0, pen: 0 }).copas++; gravar(o); return true; }
function ranking() { const o = ler(); return Object.entries(o.t).map(([nome, x]) => ({ nome, ...x, des: x.des || 0, pts: x.copas * 10 + x.v * 3 + x.e + x.pen + (x.des || 0) })).sort((a, b) => b.pts - a.pts || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp); }
function zerarRanking() { gravar({ t: {}, vistos: [] }); }
W.CopaAmigos = { clubes, time, nova, cfg, jogar, disputa, rodar, resultado, penaltis, avancar, nomeFase, anotar, campeao, ranking, zerarRanking };
if (typeof module !== 'undefined' && module.exports) module.exports = W.CopaAmigos;
})(typeof window !== 'undefined' ? window : globalThis);
