/* DESGASTE E LIBERAÇÃO DA LOJA (carreira de jogador): o que você compra gasta com o uso, e a loja abre aos poucos.
   É a única fonte destas regras; as telas só perguntam. Sem tela, roda no node.
   Guarda em C.eu.desg = { e: { id: estado }, lib: { id: 1 }, av: [avisos] }. Quem não está em "e" tem 100% (saves antigos começam assim).
   C nulo, ou carreira sem jogador (mundo aberto avulso, técnico): tudo liberado e sempre 100%.
   Ids: os da loja (K.LOJA), os dos acessórios, mv_<móvel>, qt_<item do quintal> e, no mundo aberto, v_<veículo> e os itens das lojas da cidade. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, K = WF.Carreira, lim = (v, a, b) => Math.min(b, Math.max(a, v)), r1 = v => Math.round(v * 10) / 10, tem1 = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
const AC = () => WF.Acessorios, MA = () => WF.MundoAberto, LOJA = () => (K && K.LOJA) || {};

/* ---------- quanto cada tipo de coisa aguenta ----------
   dur = quantas temporadas até chegar no mínimo; jogo = gasta por partida jogada (o resto gasta por data);
   cons = preço do conserto completo em relação ao preço; venda = quanto vale usado, novinho; min = nunca passa disso */
const GASTO = {
  chuteira: { dur: .42, jogo: 1, cons: .25, venda: .5, verbo: 'Reformar' }, luvas: { dur: .6, jogo: 1, cons: .25, venda: .5 }, munhequeira: { dur: .8, jogo: 1, cons: .3, venda: .5 }, fita: { dur: .8, jogo: 1, cons: .3, venda: .5 }, caneleira: { dur: 1.2, jogo: 1, cons: .3, venda: .5 }, faixa: { dur: 1.5, jogo: 1, cons: .3, venda: .5 },
  garagem: { dur: 2, cons: .1, venda: .6, km: .1, verbo: 'Revisar' }, roupa: { dur: 3, cons: .2, venda: .5 }, oculos: { dur: 3, cons: .2, venda: .5 }, estilo: { dur: 3, cons: .2, venda: .6 }, tecnologia: { dur: 2.5, cons: .15, venda: .6 }, relogio: { dur: 8, cons: .06, venda: .6 }, joia: { dur: 14, cons: .05, venda: .6, verbo: 'Polir' }, luxo: { dur: 3, cons: .05, venda: .6, verbo: 'Revisar' }, animal: { dur: 4, cons: .04, venda: .6, verbo: 'Cuidar' }, arte: { dur: 20, cons: .03, venda: .6, verbo: 'Restaurar' },
  casa: { dur: 5, cons: .02, venda: .6, min: 40, verbo: 'Fazer manutenção' }, movel: { dur: 4, cons: .15, venda: 0 }, quintal: { dur: 3, cons: .12, venda: 0, verbo: 'Cuidar' }
};
const ESPECIAL = { cordao: 'joia', es_relogio: 'relogio', es_corrente: 'joia', lx_cavalo: 'animal', lx_arte: 'arte', lx_ilha: 'casa', ac_rel_smart: 'tecnologia' }, DA_CIDADE = { g: 'roupa', e: 'roupa', j: 'joia', el: 'tecnologia', r: 'relogio', i: 'casa' };

/* ---------- o que precisa para cada item abrir na loja ----------
   Abre com a fama OU jogando num clube do porte pedido. O degrau sai do preço; a lista EXIGE troca os que fogem da regra. */
const DEGRAUS = [[.12, 0, 0], [.2, 5, 1], [.4, 12, 1], [.75, 22, 1], [1.3, 32, 2], [2.2, 42, 2], [4, 55, 2], [8, 68, 3], [20, 80, 3], [1e9, 90, 3]]; // [até este preço, fama, porte do clube]
const EXIGE = {
  te_gelo: [0, 0], te_relogio: [0, 0], jo_alianca: [0, 0], ca_apto: [5, 1], ca_terrea: [8, 1], ca_pais: [10, 1], ca_l: [18, 1], ca_sobrado: [22, 1], ca_praia: [25, 1], ca_cobertura: [35, 2], ca_patio: [35, 2], ca_fazenda: [35, 2], ca_mansao: [50, 2], ca_campeao: [65, 3],
  ac_ch_galaxia: [65, 3], ac_ch_titan: [65, 3], ac_ch_lenda: [85, 3], ac_lv_aranha: [40, 2]
};
const PORTES = [['pequeno', 0], ['médio', 71], ['grande', 75.5], ['gigante', 80]]; // porte do clube: 3/4 da força do elenco e 1/4 do nível da divisão

// ---------- o que é cada item ----------
function info(id) { // { tipo, nome, ico, k, classe } ou null
  id = String(id || ''); const a = AC() && AC().item(id); if (a && a.id === id) return { onde: 'acess', nome: a.nome, ico: a.ico, k: a.k, x: a, classe: ESPECIAL[id] || ESPECIAL[a.tipo] || a.tipo };
  if (tem1(LOJA(), id)) { const x = LOJA()[id]; return { onde: 'loja', nome: x.nome, ico: x.ico, k: x.k, x, classe: ESPECIAL[id] || x.cat }; }
  const p = id.slice(0, 3), r = id.slice(3); if (p === 'mv_' && K && tem1(K.MOVEIS_EU, r)) { const m = K.MOVEIS_EU[r]; return { onde: 'movel', nome: m[1], ico: m[0], k: 0, x: m, classe: 'movel' }; } if (p === 'qt_' && K && tem1(K.QUINTAL_EU, r)) { const q = K.QUINTAL_EU[r]; return { onde: 'quintal', nome: q[1], ico: q[0], k: 0, x: q, classe: 'quintal' }; }
  const m = MA(); if (!m) return null; if (id.startsWith('v_')) { const v = tem1(m.VEICULOS, id.slice(2)) && m.VEICULOS[id.slice(2)]; return v ? { onde: 'veic', nome: v.nome, ico: v.ico, k: v.k, x: v, classe: 'garagem' } : null; }
  const c = m.ITEM && m.ITEM(id); return c && !c.imp && !c.acess && !c.veic ? { onde: 'cidade', nome: c.nome, ico: c.ico, k: c.k, x: c, classe: DA_CIDADE[id.split('_')[0]] || 'estilo' } : null;
}
const regra = i => (i && GASTO[i.classe]) || null, eDe = C => C && C.eu || null;
const caderno = C => { const e = eDe(C); if (!e) return null; const d = e.desg = e.desg && typeof e.desg === 'object' ? e.desg : {}; for (const k of ['e', 'lib']) if (!d[k] || typeof d[k] !== 'object') d[k] = {}; if (!Array.isArray(d.av)) d.av = []; return d; };
function possui(C, id) {
  const e = eDe(C), i = e && info(id); if (!i) return false; if (i.onde === 'acess') return !!(e.acess && e.acess.tem && e.acess.tem[id] || e.loja && e.loja[id]); if (i.onde === 'loja') return !!(e.loja && e.loja[id]); if (i.onde === 'movel') return !!(e.casa && e.casa.m && e.casa.m[id.slice(3)]); if (i.onde === 'quintal') return !!(e.casa && e.casa.q && e.casa.q[id.slice(3)]);
  const m = e.mundo || {}; return i.onde === 'veic' ? !!(m.garagem || []).includes(id.slice(2)) : !!(m.compras && m.compras[id]);
}
const gasta = id => { const i = info(id); return !!regra(i); };
function estado(C, id) { const d = eDe(C) && eDe(C).desg, v = d && d.e && tem1(d.e, id) ? +d.e[id] : 100; return isFinite(v) ? lim(v, 0, 100) : 100; }
function fator(C, id) { const s = estado(C, id); return s >= 50 ? 1 : s <= 0 ? 0 : .5 + s / 100; } // cheio até 50%, cai até a metade, e em 0% para
const datas = C => Math.max(12, C.calendario && C.calendario.length || 57);
const pontosDe = (n, f) => f > 0 ? Math.max(1, Math.round(n * f)) : 0; // qualidade que o acessório ainda dá
function perda(C, id) { // quanto cai por partida (chuteira e cia.) ou por data (o resto)
  const i = info(id), g = regra(i); if (!g) return 0; const forte = i.classe === 'chuteira' && i.k >= .2 ? 1.3 : 1; return (100 - (g.min || 0)) / (g.dur * forte * datas(C)); // chuteira cara é mais bem feita
}
function mexe(C, id, novo) { // grava o estado, refaz o bônus de quem está equipado e avisa ao passar de 25% e de 0
  const d = caderno(C); if (!d) return 100; const v0 = estado(C, id), v = lim(Math.round(novo * 100) / 100, 0, 100), f0 = fator(C, id); if (v >= 100) delete d.e[id]; else d.e[id] = v;
  const A = AC(); if (fator(C, id) !== f0 && A && A.refazer) A.refazer(id, C); for (const [n, t] of [[0, 'fim'], [25, 'fraco']]) if (v0 > n && v <= n && ajuda(id)) { d.av = d.av.filter(x => x.id !== id).concat([{ t, id }]).slice(-12); break; } return v;
}
const ajuda = id => { const i = info(id); if (!i) return false; if (i.onde === 'acess') return Object.keys(i.x.at).length > 0; return i.onde === 'movel' || i.onde === 'quintal' || i.onde === 'loja' && !!(i.x.moral || i.x.cond || i.x.cura || i.x.xp); }; // tem bônus que continua valendo enquanto você tem
function usar(C, id, qtd) { // qtd: partidas (chuteira e cia.), quilômetros (carro e moto) ou datas (o resto). Devolve o estado novo
  const i = info(id), g = regra(i); if (!g || !eDe(C) || !possui(C, id)) return estado(C, id); const q = qtd === undefined ? 1 : +qtd; if (!(q > 0)) return estado(C, id); const s = estado(C, id); return mexe(C, id, Math.max(Math.min(s, g.min || 0), s - (g.km ? g.km : perda(C, id)) * q));
}
const novo = (C, id) => { if (eDe(C)) mexe(C, id, 100); }; // comprou de novo: volta a 100%

// ---------- dinheiro ----------
const baseL = () => AC() ? AC().base() : 244;
function preco(C, id) { // quanto custa novo, hoje
  const i = info(id); if (!i) return 0; if (i.onde === 'acess') return AC().preco(id, baseL()); if (i.onde === 'loja') return K.precoLoja(C, id); if (i.onde === 'movel') { const n = C && C.eu && C.eu.casa && C.eu.casa.m && C.eu.casa.m[id.slice(3)] || 1; return K.precoMovel(C, id.slice(3), n); } if (i.onde === 'quintal') return K.precoQuintal(C, id.slice(3)); return Math.max(.001, Math.round(i.k * baseL() * 1000) / 1000);
}
const cheio = (v, p) => p >= 4 ? Math.max(1, Math.round(v)) : Math.max(.001, Math.round(v * 1000) / 1000); // as coisinhas da cidade custam menos de mil reais
function precoConserto(C, id) { const s = estado(C, id), g = regra(info(id)); if (!g || s >= 99.5) return 0; const p = preco(C, id); return cheio(p * g.cons * (100 - s) / 100, p); }
function precoUsado(C, id) { const i = info(id), g = regra(i); if (!g || !g.venda) return 0; const p = preco(C, id), s = estado(C, id) / 100, v = i.onde === 'acess' || i.onde === 'veic' || i.onde === 'cidade' ? .5 : g.venda; return cheio(p * v * (i.classe === 'casa' ? .85 + .15 * s : .35 + .65 * s), p); }
function consertar(C, id) { // devolve o erro em texto, ou null quando deu certo
  const e = eDe(C); if (!e) return 'Só na carreira de jogador.'; if (!info(id)) return 'Item desconhecido.'; if (!possui(C, id)) return 'Você não tem este item.'; const p = precoConserto(C, id); if (!p) return 'Está novinho, não precisa.'; if (e.din < p) return `Faltam ${K.dinheiro(p - e.din)}.`; e.din = Math.round((e.din - p) * 1000) / 1000; mexe(C, id, 100); return null;
}
function vender(C, id) { // tira da coleção e devolve quanto você recebeu (0 = não deu)
  const e = eDe(C), i = info(id); if (!e || !i || !possui(C, id)) return 0; const v = precoUsado(C, id); if (!v) return 0;
  if (i.onde === 'acess') { if (AC().usando(id, C)) AC().desequipar(id, C); if (e.acess && e.acess.tem) delete e.acess.tem[id]; if (e.usa && e.usa.chuteira === id) delete e.usa.chuteira; if (e.loja) delete e.loja[id]; }
  else if (i.onde === 'loja') delete e.loja[id]; else { const m = e.mundo, q = id.slice(2); if (i.onde === 'veic') m.garagem = m.garagem.filter(x => x !== q); if (m.compras) delete m.compras[id]; if (m.vestir === id) m.vestir = null; if (m.joia === id) m.joia = null; }
  const d = caderno(C); delete d.e[id]; d.av = d.av.filter(x => x.id !== id); e.din = Math.round((e.din + v) * 1000) / 1000; return v;
}

// ---------- o tempo passa ----------
function meus(C) { // tudo o que é seu e gasta
  const e = eDe(C); if (!e) return []; const v = new Set(); for (const k in e.acess && e.acess.tem || {}) v.add(k); for (const k in e.loja || {}) v.add(k); if (e.casa) { for (const k in e.casa.m || {}) v.add('mv_' + k); for (const k in e.casa.q || {}) v.add('qt_' + k); } if (e.mundo) { for (const k of e.mundo.garagem || []) v.add('v_' + k); for (const k in e.mundo.compras || {}) if (!k.startsWith('v_')) v.add(k); } return [...v].filter(id => gasta(id) && possui(C, id));
}
function emUso(C) { const e = eDe(C); if (!e) return []; const u = Object.values(e.acess && e.acess.usa || {}); if (!(e.acess && e.acess.usa && e.acess.usa.chuteira) && e.usa && e.usa.chuteira) u.push(e.usa.chuteira); return u; }
function aposPartida(C) { for (const id of emUso(C)) { const g = regra(info(id)); if (g && g.jogo) mexe(C, id, estado(C, id) - perda(C, id)); } } // só gasta o que entrou em campo
function passarSemana(C) { // uma data do calendário
  if (!eDe(C)) return; const u = emUso(C); for (const id of meus(C)) { const i = info(id), g = regra(i); if (g.jogo || i.onde === 'acess' && !u.includes(id)) continue; const s = estado(C, id); mexe(C, id, Math.max(Math.min(s, g.min || 0), s - perda(C, id))); } // acessório guardado não gasta
  guardaNovas(C);
}
function cuidar(C) { return meus(C).filter(id => { const g = regra(info(id)); if (!ajuda(id) || g.min || estado(C, id) > 25) return false; const i = info(id); return i.onde !== 'acess' || AC().usando(id, C); }).sort((a, b) => estado(C, a) - estado(C, b)); } // o que está quase acabando e faz falta

// ---------- liberação ----------
function requisito(id) { const i = info(id); if (!i || i.onde === 'movel' || i.onde === 'quintal' || ['visual', 'comemora'].includes(i.classe)) return { fama: 0, clube: 0 }; if (tem1(EXIGE, id)) return { fama: EXIGE[id][0], clube: EXIGE[id][1] }; const p = i.onde === 'acess' ? i.k * 2 : i.k, d = DEGRAUS.find(x => p <= x[0] + 1e-9); return { fama: d[1], clube: d[2] }; } // acessório é mais barato que carro: conta em dobro
function pontosClube(C) { const e = eDe(C), t = e && !e.semClube && K.time && K.time(C, e.clube); if (!t || !t.jogadores || !t.jogadores.length) return 0; return K.nivel(t) * .75 + (WF.Dados.NIVEL_DIV[t.div] || 50) * .25; }
function porte(C) { const p = pontosClube(C); let n = 0; PORTES.forEach((x, i) => { if (p >= x[1]) n = i; }); return { n, nome: PORTES[n][0], pontos: r1(p) }; }
function avalia(C, id, pc) { const q = requisito(id), e = eDe(C); if (!e || !q.fama) return { ok: true, falta: '', prog: 1 }; const alvo = PORTES[q.clube][1], ok = e.fama >= q.fama || pc >= alvo, prog = ok ? 1 : lim(Math.max(e.fama / q.fama, (pc - 50) / (alvo - 50) * .95), 0, .99); return { ok, falta: ok ? '' : `Libera com fama ${q.fama} ou jogando num clube ${PORTES[q.clube][0]}`, prog }; }
function liberado(C, id) { // { ok, falta, prog 0 a 1 }. O que é seu e o que já abriu não tranca de novo
  const e = eDe(C); if (!e) return { ok: true, falta: '', prog: 1 }; if (e.desg && e.desg.lib && e.desg.lib[id] || possui(C, id)) return { ok: true, falta: '', prog: 1 }; return avalia(C, id, pontosClube(C));
}
const daLoja = () => [...new Set([...Object.keys(LOJA()), ...(AC() ? AC().catalogo.map(x => x.id) : [])])].filter(id => requisito(id).fama > 0);
function guardaNovas(C) { // anota o que abriu agora; na primeira vez só fotografa como está, sem avisar
  const d = caderno(C); if (!d) return; const pc = pontosClube(C), primeira = !d.ini; d.ini = 1; const m = MA(), cid = m && m.LOJAS ? [...Object.keys(m.LOJAS).flatMap(t => m.itensLoja(t)).filter(x => !x.imp && !x.acess && !x.veic).map(x => x.id), ...Object.keys(m.VEICULOS).filter(k => !m.VEICULOS[k].loja).map(k => 'v_' + k)] : [], L = daLoja();
  for (const id of L.concat(cid)) if (!d.lib[id] && requisito(id).fama && avalia(C, id, pc).ok) { d.lib[id] = 1; if (!primeira && L.includes(id) && !possui(C, id)) d.av.push({ t: 'novo', id }); } const nv = d.av.filter(x => x.t === 'novo'); if (nv.length > 40) d.av = d.av.filter(x => x.t !== 'novo').concat(nv.slice(-40));
}
function novidades(C) { const d = caderno(C); if (!d) return []; guardaNovas(C); const v = d.av.filter(x => x.t === 'novo'); d.av = d.av.filter(x => x.t !== 'novo'); return v.map(x => ({ id: x.id, ...info(x.id) })).filter(x => x.nome).map(({ id, nome, ico, k }) => ({ id, nome, ico, k })); } // cada item sai daqui uma vez só
const lista3 = v => v.slice(0, 2).map(x => x.nome).join(v.length > 2 ? ', ' : ' e ') + (v.length > 2 ? ` e mais ${v.length - 2}` : '');
function avisos(C) { // as frases que a tela deve mostrar agora (cada uma aparece uma vez)
  const d = caderno(C); if (!d) return []; const o = [], nv = novidades(C).sort((a, b) => b.k - a.k); if (nv.length) o.push(`🛍️ Novidade na loja: ${lista3(nv)} ${nv.length > 1 ? 'foram liberados' : 'foi liberado'}.`);
  for (const x of d.av.splice(0)) { const i = info(x.id); if (i && possui(C, x.id)) o.push(x.t === 'fim' ? `${i.ico} ${i.nome}: acabou. Conserte ou troque para voltar a dar bônus.` : `${i.ico} ${i.nome}: quase no fim (${Math.round(estado(C, x.id))}%). Vale consertar.`); } return o;
}
function situacao(C, id) { // para a barrinha: { v, cor: 'bom' | 'medio' | 'ruim', txt }
  const v = estado(C, id), a = ajuda(id), i = info(id), at = a && i.onde === 'acess' ? Object.values(i.x.at) : null, f0 = fator(C, id), soma = L => L.reduce((s, n) => s + n, 0), f = at && f0 > 0 ? soma(at.map(n => pontosDe(n, f0))) / soma(at) : f0; return { // no acessório vale o que sobra em pontos inteiros
    v: v > 0 && v < 1 ? 1 : Math.round(v), cor: v >= 50 ? 'bom' : v > 25 ? 'medio' : 'ruim', txt: !a ? (v >= 90 ? 'Como novo' : v >= 50 ? 'Bem conservado' : v > 0 ? 'Gasto' : 'Acabado') : f >= 1 ? (v > 25 ? 'Bônus cheio' : 'No fim, ainda ajuda') : f > 0 ? `Bônus em ${Math.round(f * 100)}%` : 'Sem bônus: conserte', verbo: (regra(info(id)) || {}).verbo || 'Consertar' };
}

const Desgaste = { pontosDe, GASTO, PORTES, info, gasta, ajuda, possui, estado, situacao, usar, fator, novo, preco, precoConserto, precoUsado, consertar, vender, meus, cuidar, passarSemana, aposPartida, perda, requisito, liberado, porte, novidades, avisos };
WF.Desgaste = raiz.Desgaste = Desgaste;

// ---------- ligação com a carreira ----------
if (K && K.avancar && K.LOJA) {
  const antes = { avancar: K.avancar, depois: K.depoisDoJogoEu, comprar: K.comprarLoja, vender: K.venderBem, validar: K.validarEu };
  K.avancar = function (C, op) { const r = antes.avancar.call(this, C, op); if (C.eu) this.cadaEu(C, () => passarSemana(C)); return r; };
  K.depoisDoJogoEu = function (C, ...r) { const x = antes.depois.call(this, C, ...r); if (C.eu && C.eu.ult && C.eu.ult.jogou) aposPartida(C); return x; };
  K.comprarLoja = function (C, k) { const l = tem1(LOJA(), k) ? liberado(C, k) : { ok: true }; if (!l.ok) return `🔒 ${l.falta}.`; const r = antes.comprar.call(this, C, k); if (!r) novo(C, k); return r; };
  K.venderBem = function (C, k) { const i = tem1(LOJA(), k) && LOJA()[k]; return i && this.BENS_CAT.includes(i.cat) && vender(C, k) || null; };
  K.validarEu = function (o, e) { return antes.validar.call(this, o, e) && (e.desg === undefined || !!e.desg && typeof e.desg === 'object'); };
}
if (typeof module !== 'undefined' && module.exports) module.exports = Desgaste;
})(typeof window !== 'undefined' ? window : globalThis);
