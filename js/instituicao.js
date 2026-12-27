/* INSTITUIÇÃO: novas áreas do clube, torcida organizada, ingresso da torcida visitante, várzea, peneira, filhos de jogadores,
   companheiro que convence reforço, marcas conhecidas e convocação da seleção. Completa a Carreira; sem tela. */
(function (raiz) {
'use strict';
const { Motor: M, Dados: D, Carreira: K, Identidade: I } = raiz.WFM, E = raiz.WFM.ECONOMIA, NV = D.NIVEL_DIV, MARCAS = raiz.WFM.MARCAS || null;
const antes = {}; for (const k of ['custoObra', 'nomeObra', 'financas', 'registrar', 'vidaDaData', 'antesDoJogo', 'publico', 'config', 'ofertasPatro', 'contrato', 'patrosDe', 'querVir', 'oferecer', 'pedido', 'safra', 'limparVida', 'assumir', 'assumirSelecao', 'demitir']) antes[k] = K[k];
const ultimo = n => n.replace(/ (Filho|Júnior|Neto)$/, '').split(' ').pop(), nvl = (t, k) => t.infra[k] || 1, arr = v => Math.max(1, Math.round(v));
const AREAS = { medico: ['Departamento médico', 'Lesões duram menos e o time se recupera mais rápido'], observa: ['Centro de observação', 'Mais talento na várzea e nas peneiras, com notas mais certas'], loja: ['Loja e marketing', 'Vende camisa e lembrança em toda data'], socio: ['Sócio-torcedor', 'Renda fixa e mais gente no estádio'], museu: ['Museu do clube', 'Visitas pagas: rende mais com a sala de troféus cheia'], imprensa: ['Sala de imprensa', 'Patrocinadores pagam mais pelo espaço'] };
const NOME_OBRA = { medico: 'departamento médico ampliado', observa: 'centro de observação ampliado', loja: 'loja do clube ampliada', socio: 'plano de sócio-torcedor ampliado', museu: 'museu do clube ampliado', imprensa: 'sala de imprensa ampliada' };
const CUSTO = { medico: [350, 1000, 3200, 9500], observa: [250, 800, 2600, 8000], loja: [300, 900, 3000, 9000], socio: [300, 900, 3000, 9000], museu: [200, 700, 2400, 7000], imprensa: [250, 800, 2600, 8000] };
Object.assign(E.obras, CUSTO);
const TIMES_VARZEA = ['Unidos da Vila Nova Esperança', 'Estrela do Morro', 'Real Madruga', 'Beira-Rio da Várzea', 'Ajax da Esquina', 'Juventude do Campinho', 'Amigos do Barranco', 'Poeirão', 'Sete de Setembro da Vila', 'Catado do Seu Zé', 'Leões do Terrão', 'Onze da Laje'];
const TRABALHO = ['pedreiro', 'entregador', 'ajudante de padaria', 'estudante', 'mecânico', 'vendedor', 'motorista', 'pintor', 'feirante', 'porteiro', 'barbeiro', 'frentista'];
const NOTA = ['fraco', 'razoável', 'bom', 'muito bom', 'fora de série'];
Object.assign(K, {
  AREAS, nivelArea: nvl, NOTA,
  custoObra(t, tipo, qtd) { if (AREAS[tipo] && !t.infra[tipo]) t.infra[tipo] = 1; return antes.custoObra.call(this, t, tipo, qtd); },
  nomeObra: o => NOME_OBRA[o.tipo] || antes.nomeObra(o),
  rendaArea(C, h, t, k) { // por temporada
    const base = Math.max(130, E.tv[t.div] * this.porte(t) * .014) * (nvl(t, k) - 1), f = .55 + this.fe(h) / 110; if (k === 'museu') return Math.round(base * .5 * (1 + Math.min(1.5, (this.trofeus ? this.trofeus(C, t).reduce((s, x) => s + x.total, 0) : 0) / 25))); return k === 'loja' || k === 'socio' ? Math.round(base * f) : 0;
  },
  financas(C) { antes.financas.call(this, C); const n = C.calendario.length; C.humanos.forEach(h => { if (!h.clube) return; const t = this.time(C, h.clube); for (const [k, nome] of [['loja', 'Loja do clube'], ['socio', 'Sócio-torcedor'], ['museu', 'Museu']]) { const v = this.rendaArea(C, h, t, k); if (v) this.lancar(t, nome, v / n); } }); },
  registrar(C, jogo, partida, disputa) {
    const hs = [jogo.casa, jogo.fora].map(id => this.humano(C, id) && !jogo.res && this.time(C, id)).filter(t => t && !t.selecao && nvl(t, 'medico') > 1), tinha = new Map(hs.flatMap(t => t.jogadores.map(j => [j.id, j.lesao || 0]))), r = antes.registrar.call(this, C, jogo, partida, disputa);
    hs.forEach(t => t.jogadores.forEach(j => { if (j.lesao > 1 && j.lesao > (tinha.get(j.id) || 0)) j.lesao = Math.max(1, Math.round(j.lesao * (1 - .11 * (nvl(t, 'medico') - 1)))); })); return r;
  },
  // ---------- torcida organizada ----------
  organizada(h) { return h.org || (h.org = { humor: 60, ult: -99 }); },
  custoOrg(t, k) { return arr(Math.max({ mosaico: 12, onibus: 9, treino: 2 }[k], E.tv[t.div] * this.porte(t) * { mosaico: .0012, onibus: .0008, treino: .0001 }[k])); },
  ACOES_ORG: { mosaico: ['Bancar mosaico e bandeirão', 'O próximo jogo em casa vira festa: mais público e mais barulho'], onibus: ['Pagar ônibus para o jogo fora', 'Mais gente sua no próximo jogo fora de casa'], treino: ['Abrir o treino', 'Conversa olho no olho com os líderes'] },
  apoiarOrg(C, h, k) {
    const t = this.time(C, h.clube), o = this.organizada(h), agora = C.temporada * 1000 + C.data, c = this.custoOrg(t, k); if (C.fim) return 'A temporada acabou. Espere a próxima.'; if (agora - o.ult < 4) return `Espere mais ${4 - (agora - o.ult)} data${4 - (agora - o.ult) > 1 ? 's' : ''} para a próxima ação.`; if (t.caixa < c) return 'O caixa não cobre esta ação.';
    this.lancar(t, 'Torcida organizada', -c); o.ult = agora; const g = { mosaico: [9, 3], onibus: [7, 2], treino: [10, 4] }[k]; o.humor = M.clamp(o.humor + g[0], 0, 100); this.torcer(h, g[1]); if (k === 'mosaico') o.mosaico = true; if (k === 'onibus') o.onibus = true; return null;
  },
  pedirOrg(C, h, rng) { const t = this.time(C, h.clube), op = ['onibus', 'mosaico']; if (t.ingresso > -1) op.push('preco'); h.pedidoOrg = { k: rng.item(op), vence: C.data + 4 }; },
  textoOrg(C, h) { const t = this.time(C, h.clube), n = I.organizadas(t)[0], k = h.pedidoOrg.k, c = this.custoOrg(t, k === 'preco' ? 'treino' : k); return { nome: n, txt: { onibus: `Técnico, a torcida ${n} quer ir em peso ao próximo jogo fora. O clube ajuda com os ônibus?`, mosaico: `A torcida ${n} montou um mosaico para o próximo jogo em casa. Falta dinheiro para o material. Fecha com a gente?`, preco: `O povo não consegue pagar o ingresso. A torcida ${n} pede preço popular.` }[k], ok: k === 'preco' ? 'Baixar o ingresso para popular' : `Ajudar: ${this.dinheiro(c)}` }; },
  responderOrg(C, h, ok) {
    const p = h.pedidoOrg, t = this.time(C, h.clube), o = this.organizada(h); h.pedidoOrg = null; if (!p) return ''; if (!ok) { o.humor = M.clamp(o.humor - 9, 0, 100); this.torcer(h, -2); return 'A organizada saiu contrariada.'; }
    if (p.k === 'preco') t.ingresso = -1; else { const c = this.custoOrg(t, p.k); if (t.caixa < c) { h.pedidoOrg = p; return 'O caixa não cobre esta ajuda.'; } this.lancar(t, 'Torcida organizada', -c); o[p.k] = true; } o.humor = M.clamp(o.humor + 12, 0, 100); this.torcer(h, 4); return 'A organizada agradece. O apoio vem da arquibancada.';
  },
  // ---------- ingresso e torcida visitante ----------
  precoBase: t => E.ingresso[t.div] * 1000,
  precoVisita(C, t, v) { // múltiplo do ingresso normal; clube do computador decide sozinho e devolve na mesma moeda
    if (this.humano(C, t.id)) return t.visitaPreco || 1; const r = M.criarRng(M.hash(C.seed, C.temporada, t.id, 'visitante')), p = .75 + r() * .85, hv = this.humano(C, v.id); return hv && v.visitaPreco ? (p + v.visitaPreco) / 2 : p;
  },
  visitantes(C, jogo) {
    const t = this.time(C, jogo.casa), v = this.time(C, jogo.fora); if (t.selecao || !v) return null; const k = this.precoVisita(C, t, v), hv = this.humano(C, v.id), o = hv && this.organizada(hv), r = M.criarRng(M.hash(C.seed, jogo.id, 'viagem')), cota = Math.round(t.capacidade * .1), longe = (t.pais || D.LIGAS[t.div].pais) !== (v.pais || D.LIGAS[v.div].pais);
    const quer = (v.torcida || E.torcida[v.div]) * .15 * (t.rival === v.id ? 1.6 : 1) * (longe ? .5 : 1) * (hv ? .6 + this.fe(hv) / 160 : 1) * (o && o.onibus ? 1.7 : 1) * (.8 + r() * .4) * M.clamp(1.6 - .6 * k, .06, 1.3), pessoas = Math.round(Math.min(cota, quer));
    return { pessoas, cota, mult: k, preco: Math.max(5, Math.round(this.precoBase(t) * k / 5) * 5), renda: Math.round(pessoas * E.ingresso[t.div] * k), fracao: pessoas / Math.max(1, cota) };
  },
  definirVisita(C, h, reais) { const t = this.time(C, h.clube), b = this.precoBase(t); t.visitaPreco = M.clamp((+reais || b) / b, .2, 4); if (t.visitaPreco > 2.2 && h.reclama !== C.data) { h.reclama = C.data; this.noticia(C, '🎟️', `Torcidas rivais reclamam do ingresso de visitante no estádio do ${t.nome}. Vem troco no jogo fora.`, 'clube'); } return Math.round(t.visitaPreco * b); },
  publico(C, jogo) {
    const r = antes.publico.call(this, C, jogo), t = this.time(C, jogo.casa), h = this.humano(C, jogo.casa); if (t.selecao) return r; const vis = this.visitantes(C, jogo), o = h && h.org; let k = 1; if (o) k *= .96 + o.humor / 1500 + (o.mosaico ? .06 : 0); if (h) k *= 1 + .025 * (nvl(t, 'socio') - 1);
    const meus = Math.min(t.capacidade - vis.pessoas, r.pessoas * k), pessoas = Math.round(meus + vis.pessoas), media = r.pessoas ? r.renda / r.pessoas : 0; return { pessoas, taxa: pessoas / t.capacidade, renda: Math.round(meus * media) + vis.renda, visita: vis };
  },
  config(C, jogo, op) {
    const c = antes.config.call(this, C, jogo, op), p = this.publico(C, jogo); c.var = !op || op.var !== false; c.comp = jogo.comp; c.div = jogo.div; c.visita = p.visita ? M.clamp(p.visita.fracao, .05, 1) : .9;
    for (const l of ['casa', 'fora']) { const t = this.time(C, jogo[l]), x = c[l].time, m = I.mascote(t), h = this.humano(C, t.id); Object.assign(x, { selecao: !!t.selecao, mascote: m, organizada: I.organizadas(t)[0], bandeirao: I.bandeirao(t), canto: I.canto(t) }); if (t.selecao) x.patro = { estadio: this.marcaSelecao(t) }; if (l === 'casa' && h && h.org && h.org.mosaico && !t.selecao) c.mosaico = true; } if (p.visita) c.apoioFora = c.visita; return c;
  },
  // ---------- marcas ----------
  faixaMarca(t) { const n = this.nivel(t); return t.selecao ? (n >= 84 ? 5 : n >= 79 ? 4 : n >= 75 ? 3 : n >= 71 ? 2 : 1) : n >= 79 ? 5 : n >= 73 ? 4 : n >= 67 ? 3 : n >= 60 ? 2 : 1; },
  marcaSelecao(t) { const v = MARCAS && MARCAS.selecao[this.faixaMarca(t)]; return v && v.length ? v[M.hash(t.id, 'marca') % v.length] : 'Banco Pitanga'; },
  marcasDe(t, k) { const f = this.faixaMarca(t); return MARCAS ? MARCAS[k][f].slice() : []; },
  contrato(C, t, k) { // save antigo: a marca que saiu do jogo dá lugar a outra da mesma faixa, com os mesmos valores
    const p = antes.contrato.call(this, C, t, k); if (p && MARCAS && !Object.values(MARCAS[k]).some(v => v.includes(p.marca))) { const v = this.marcasDe(t, k); p.marca = v[M.hash(t.id, k) % v.length]; } return p;
  },
  ofertasPatro(C, h, k) {
    const o = antes.ofertasPatro.call(this, C, h, k), t = this.time(C, h.clube), v = this.marcasDe(t, k), r = this.rng(C, 'marca', k, t.id), q = 1 + .05 * (nvl(t, 'imprensa') - 1); for (const x of o) { if (v.length) x.marca = v.splice(r.int(v.length), 1)[0]; for (const c of ['fixo', 'vitoria', 'meta']) x[c] = Math.round(x[c] * q); } return o;
  },
  patrosDe(C, t) { const r = antes.patrosDe.call(this, C, t); if (!this.humano(C, t.id)) for (const k of ['camisa', 'estadio']) { const v = this.marcasDe(t, k); if (v.length) r[k] = v[M.hash(t.id, k) % v.length]; } return r; },
  // ---------- companheiro que convence ----------
  apoiado: (C, h, id) => !!(h.apoio && h.apoio[id] >= C.temporada * 1000 + C.data),
  embaixador(C, h, id) { // quem do elenco tem mais peso para ligar
    const t = this.time(C, h.clube), a = this.jogador(C, id), de = this.clubeDe(C, id); if (!a || t.jogadores.some(j => j.id === id)) return null; const v = t.jogadores.map(j => ({ j, p: M.geral(j) + (j.moral - 60) * .15 + (j.pos === a.pos ? -2 : 1) + (Math.abs(j.idade - a.idade) < 4 ? 2 : 0) + (de && j.veio === de.id ? 8 : 0) + (j.pers === 'Líder' ? 4 : 0) })).sort((x, y) => y.p - x.p)[0]; if (!v) return null;
    return { j: v.j, chance: M.clamp(.3 + (M.geral(v.j) - M.geral(a)) * .022 + (v.j.moral - 65) * .006 + (this.nivel(t) - this.nivel(de || t)) * .01, .08, .85) };
  },
  convencer(C, h, id) {
    const e = this.embaixador(C, h, id), a = this.jogador(C, id), agora = C.temporada * 1000 + C.data; if (!e) return { ok: false, msg: 'Ninguém do elenco pode ligar agora.' }; h.ligou = h.ligou || {}; if (h.ligou[id] !== undefined && agora - h.ligou[id] < 5) return { ok: false, msg: `${a.nome} já recebeu uma ligação. Espere umas datas.` }; h.ligou[id] = agora;
    if (this.rng(C, 'ligacao', id, C.data).chance(e.chance)) { (h.apoio = h.apoio || {})[id] = agora + 8; return { ok: true, j: e.j, msg: `${e.j.nome} ligou e ${a.nome} gostou da ideia. Ele aceita conversar, e por um preço melhor.` }; } return { ok: false, j: e.j, msg: `${e.j.nome} ligou, mas ${a.nome} não se animou.` };
  },
  querVir(C, j, de, para) { if (antes.querVir.call(this, C, j, de, para)) return true; const h = this.humano(C, para.id); return !!(h && this.apoiado(C, h, j.id)) && this.exigeJ(j) - 18 <= this.moral(C, h) && !(de && NV[de.div] - NV[para.div] >= 18) && M.geral(j) <= this.nivel(para) + 15; },
  pedido(C, j, t) { const v = antes.pedido.call(this, C, j, t); return this._liga === j.id ? arr(v * .9) : v; },
  oferecer(C, h, id, valor) { const ap = this.apoiado(C, h, id), rep = this.moral(C, h); if (ap) { h.rep = rep + 18; this._liga = id; } try { return antes.oferecer.call(this, C, h, id, valor); } finally { if (ap) { h.rep = rep; this._liga = null; } } },
  proporChamado(C, h, rng) { // um jogador seu oferece para trazer um amigo
    const t = this.time(C, h.clube), nv = this.nivel(t), v = C.times.filter(x => x !== t && !this.humano(C, x.id) && Math.abs(NV[x.div] - NV[t.div]) < 13).flatMap(x => x.jogadores.filter(j => M.geral(j) >= nv && M.geral(j) <= nv + 10 && j.idade < 33 && this.valor(j) <= Math.max(50, t.caixa * .9)).map(j => ({ j, x }))); if (!v.length) return; const a = rng.item(v), e = this.embaixador(C, h, a.j.id); if (!e) return;
    h.chama = { de: e.j.id, nome: e.j.nome, j: a.j.id, alvo: a.j.nome, clube: a.x.nome, vence: C.data + 4 };
  },
  aceitarChamado(C, h) { const c = h.chama; h.chama = null; if (!c || !this.jogador(C, c.j)) return null; (h.apoio = h.apoio || {})[c.j] = C.temporada * 1000 + C.data + 8; const j = this.jogador(C, c.de); if (j) j.moral = Math.min(100, j.moral + 5); return c.j; },
  // ---------- várzea ----------
  custoVarzea(t) { return arr(Math.max(6, E.tv[t.div] * .0004)); }, custoPeneira(t) { return arr(Math.max(20, E.tv[t.div] * .0016)); },
  irVarzea(C, h) {
    const t = this.time(C, h.clube), c = this.custoVarzea(t), agora = C.temporada * 1000 + C.data; if (C.fim) return 'A temporada acabou. Espere a próxima.'; if (h.varzea && h.varzea.d === agora) return 'Os campos de várzea já foram visitados nesta data.'; if (t.caixa < c) return 'O caixa não cobre a viagem.'; this.lancar(t, 'Várzea e peneiras', -c);
    const r = this.rng(C, 'varzea', h.nome, C.data), ob = nvl(t, 'observa'), nv = this.nivel(t), a = r.int(TIMES_VARZEA.length), b = (a + 1 + r.int(TIMES_VARZEA.length - 1)) % TIMES_VARZEA.length;
    const lista = Array.from({ length: 5 }, (_, i) => { const j = D.criarJogador(this.novoId(C), r.item(['GOL', 'ZAG', 'ZAG', 'LAT', 'MEI', 'MEI', 'ATA', 'ATA']), Math.round(M.clamp(nv - 21 + r.int(13), 34, 74)), 17 + r.int(10), r, t.pais), joia = r.chance(.08 + ob * .05); j.pot = Math.round(M.clamp(M.geral(j) + 2 + r.int(joia ? 6 : 9) + (joia ? 12 + ob : 0), M.geral(j), Math.min(93, nv + 11))); j.num = 7 + i; return { j, time: TIMES_VARZEA[i % 2 ? a : b], faz: r.item(TRABALHO), visto: false }; });
    h.varzea = { d: agora, a: TIMES_VARZEA[a], b: TIMES_VARZEA[b], gols: [r.int(5), r.int(5)], olhadas: 2 + Math.ceil(ob / 2), lista }; return null;
  },
  observarVarzea(h, i) { const v = h.varzea, x = v && v.lista[i]; if (!x || x.visto || v.olhadas <= 0) return false; v.olhadas--; x.visto = true; return true; },
  leitura(C, h, j) { const ob = nvl(this.time(C, h.clube), 'observa'), e = 6 - ob, r = M.criarRng(M.hash(j.id, 'leitura')), p = Math.round(j.pot + r.entre(-e, e)); return [Math.max(M.geral(j), p - e), Math.min(96, Math.max(M.geral(j) + 1, p + e))]; },
  precoAmador(j) { return arr(this.valor(j) * .12); },
  assinarAmador(C, h, i) { const v = h.varzea, x = v && v.lista[i], t = this.time(C, h.clube); if (!x) return 'Este jogador não está mais disponível.'; const c = this.precoAmador(x.j); if (t.caixa < c) return 'O caixa não cobre o contrato.'; const e = this.receber(C, t, x.j, 'varzea'); if (e) return e; this.lancar(t, 'Várzea e peneiras', -c); v.lista.splice(i, 1); this.noticia(C, '🌾', `${x.j.nome} trocou o ${x.time} pelo ${t.nome}: foi descoberto na várzea.`, 'clube'); return null; },
  receber(C, t, j, origem) { const base = j.idade <= 20; if (base ? t.base.length >= 22 : t.jogadores.length >= E.elencoMax) return base ? 'A base já tem 22 garotos.' : `O elenco já tem ${E.elencoMax} jogadores.`; j.vem = origem; j.gb = 0; if (base) t.base.push(j); else { j.num = 0; this.numerar(t, j); t.jogadores.push(j); } this.mudou(C); return null; },
  // ---------- peneira ----------
  abrirPeneira(C, h) {
    const t = this.time(C, h.clube), c = this.custoPeneira(t), agora = C.temporada * 1000 + C.data; if (C.fim) return 'A temporada acabou. Espere a próxima.'; if (h.peneira && h.peneira.lista) return 'Já há uma peneira aberta.'; if (h.peneira && agora - h.peneira.d < 8) return `A próxima peneira abre em ${8 - (agora - h.peneira.d)} data${8 - (agora - h.peneira.d) > 1 ? 's' : ''}.`; if (t.caixa < c) return 'O caixa não cobre a peneira.'; this.lancar(t, 'Várzea e peneiras', -c);
    const r = this.rng(C, 'peneira', h.nome, C.data), ob = nvl(t, 'observa'), nv = this.nivel(t), erro = (6 - ob) * .22;
    h.peneira = { d: agora, inscritos: 180 + r.int(900), etapa: 1, lista: ['GOL', 'ZAG', 'ZAG', 'LAT', 'LAT', 'MEI', 'MEI', 'MEI', 'ATA', 'ATA', 'ATA', 'GOL'].map((pos, i) => { const j = D.criarJogador(this.novoId(C), pos, Math.round(M.clamp(nv * .32 + 22 + r.int(9), 34, 62)), 16 + r.int(3), r, t.pais), dom = r(); j.num = i + 1; j.attr = this.maturar(j); j.pot = Math.round(M.clamp(M.geral(j) + 4 + dom * dom * (22 + ob * 3), M.geral(j) + 2, Math.min(93, nv + 12))); const q = (j.pot - M.geral(j)) / 34, e = () => M.clamp(Math.round(q * 4.6 + r.entre(-1, 1) * (.5 + erro)), 0, 4); return { j, n: [e(), e(), e()] }; }) }; return null;
  },
  etapaPeneira(h) { if (h.peneira && h.peneira.lista && h.peneira.etapa < 3) h.peneira.etapa++; },
  fecharPeneira(C, h, ids) { const p = h.peneira, t = this.time(C, h.clube); if (!p || !p.lista) return { n: 0 }; let n = 0, erro = null; const quem = []; for (const x of p.lista) if (ids.includes(x.j.id) && n < 3) { const e = this.receber(C, t, x.j, 'peneira'); if (e) erro = e; else { n++; quem.push(x.j.nome); } } h.peneira = { d: p.d }; if (n) this.noticia(C, '📋', `Peneira do ${t.nome}: ${quem.join(', ').replace(/, ([^,]*)$/, ' e $1')} ${n > 1 ? 'passaram' : 'passou'} entre ${p.inscritos} inscritos.`, 'clube'); return { n, erro, quem }; },
  // ---------- filhos de jogadores ----------
  safra(C, t, rng) {
    antes.safra.call(this, C, t, rng); const h = this.humano(C, t.id); if (!h || t.base.length >= 21) return; const r = this.rng(C, 'herdeiro', t.id, C.data); if (!r.chance(.5)) return; const pais = (h.idolos || []).concat(t.jogadores.filter(j => j.idade >= 34).map(j => ({ nome: j.nome, pos: j.pos, g: M.geral(j) }))).filter(p => !t.base.some(b => b.pai === p.nome) && !t.jogadores.some(b => b.pai === p.nome)); if (!pais.length) return; const p = r.item(pais);
    const j = D.criarJogador(this.novoId(C), r.chance(.6) ? p.pos : r.item(['ZAG', 'LAT', 'MEI', 'ATA']), Math.round(M.clamp(this.nivel(t) * .34 + 22 + r.int(8), 34, 62)), 16 + r.int(2), r, t.pais); j.nome = `${j.nome.split(' ')[0]} ${ultimo(p.nome)}${r.chance(.4) ? ' Filho' : ''}`; j.pai = p.nome; j.gb = 0; j.pot = Math.round(M.clamp(p.g - 8 + r.int(16), M.geral(j) + 4, 93)); t.base.push(j); this.mudou(C); this.noticia(C, '👨‍👦', `${j.nome}, filho de ${p.nome}, chega à base do ${t.nome}. Tem ${j.idade} anos e joga como ${D.POS_NOME[j.pos].toLowerCase()}.`, 'clube');
  },
  // ---------- seleção ----------
  reservasDe(t) { // fora do Brasil, o jogo não sabe quem nasceu no país: a lista de espera tem nomes inventados
    const m = this._reservas || (this._reservas = new Map()); if (!m.has(t.id)) { const r = M.criarRng(M.hash(t.id, 'reservas')), nv = this.nivel(t); m.set(t.id, ['GOL', 'ZAG', 'ZAG', 'LAT', 'LAT', 'MEI', 'MEI', 'MEI', 'ATA', 'ATA'].map((p, i) => D.criarJogador(`${t.id}_r${i}`, p, Math.round(nv - 5 + r.int(6)), 20 + r.int(10), r, t.nome))); } return m.get(t.id);
  },
  clubesDaCopa(C) { return C.soCopa ? this._fora || (this._fora = D.criarTimes(2026)) : C.times || []; }, // na Copa avulsa não há clubes em jogo: eles só servem de lista
  podeConvocar: (C, h) => !!(h.selecao && C.cm && !h.convocou && !C.cm[0].rodadas[0].some(j => j.res)),
  candidatos(C, h) { // quem joga no país da seleção e não foi chamado por nenhuma
    const t = this.time(C, h.selecao), na = new Set(C.selecoes.flatMap(s => s.jogadores.map(j => j.nome))), min = this.nivel(t) - 9, fora = D.ESTRANGEIROS || new Set(); if (t.nome !== 'Brasil') return this.reservasDe(t).map(j => ({ j, clube: 'Lista de espera' })); return this.clubesDaCopa(C).filter(x => (x.pais || (D.LIGAS[x.div] || {}).pais) === t.nome).flatMap(x => x.jogadores.filter(j => !na.has(j.nome) && !fora.has(j.nome) && M.geral(j) >= min && !j.lesao).map(j => ({ j, clube: x.nome }))).sort((a, b) => M.geral(b.j) - M.geral(a.j)).slice(0, 24);
  },
  convocar(C, h, ficam, chegam) { // ficam: ids da lista atual; chegam: ids de jogadores de clubes
    const t = this.time(C, h.selecao), n = t.jogadores.length, A = t.jogadores.filter(j => ficam.includes(j.id)), saem = t.jogadores.filter(j => !ficam.includes(j.id)), todosFora = C.soCopa ? new Map(this.clubesDaCopa(C).flatMap(x => x.jogadores.map(j => [j.id, j]))) : null, novos = chegam.map(id => (todosFora ? todosFora.get(id) : this.jogador(C, id)) || this.reservasDe(t).find(j => j.id === id)).filter(Boolean); if (A.length + novos.length !== n) return `A lista precisa ter ${n} nomes. Agora tem ${A.length + novos.length}.`; const todos = A.concat(novos), q = p => todos.filter(j => j.pos === p).length; if (q('GOL') < 2) return 'Chame pelo menos 2 goleiros.'; if (q('ZAG') < 3 || q('LAT') < 2 || q('MEI') < 4 || q('ATA') < 2) return 'Falta gente em alguma posição: chame 3 zagueiros, 2 laterais, 4 meias e 2 atacantes, no mínimo.';
    novos.forEach((o, i) => { const s = saem[i], j = JSON.parse(JSON.stringify(o)); Object.assign(j, { id: s.id, num: s.num, origem: o.id, cond: 100, moral: 82, forma: 50, suspenso: 0, lesao: 0, amarelos: 0, notas: [], jogos: 0 }); delete j.venda; t.jogadores[t.jogadores.indexOf(s)] = j; }); h.convocou = true; C.taticas[t.id] = this.taticaPadrao(t); this.mudou(C); this.noticia(C, '📺', `${h.nome} anuncia a convocação: ${t.nome} tem ${n} nomes para ${this.destinoConvocacao ? this.destinoConvocacao(C, h) : 'a Copa do Mundo'}.`, 'geral'); return null;
  },
  assumirSelecao(C, h, id) { const ok = antes.assumirSelecao.call(this, C, h, id); if (ok) h.convocou = false; return ok; },
  // ---------- ritmo da temporada ----------
  antesDoJogo(C) {
    antes.antesDoJogo.call(this, C); if (C.data >= C.calendario.length) return; C.humanos.forEach(h => { if (!h.clube) return; const r = this.rng(C, 'vestiario', h.nome, C.data); if (!h.chama && this.janela(C) && C.data > (C.nPre || 0) && r.chance(.16)) this.proporChamado(C, h, r); if (!h.pedidoOrg && !h.greve && C.data > (C.nPre || 0) + 2 && r.chance(.1)) this.pedirOrg(C, h, r); });
  },
  vidaDaData(C, c) {
    const js = this.jogosDaData(C, C.data); antes.vidaDaData.call(this, C, c);
    C.humanos.forEach(h => {
      if (!h.clube) return; const t = this.time(C, h.clube), o = this.organizada(h), fe = this.fe(h), m = nvl(t, 'medico'); o.humor = M.clamp(o.humor + (fe - o.humor) * .06, 0, 100); if (o.mosaico && js.some(j => j.casa === t.id && j.res)) o.mosaico = false; if (o.onibus && js.some(j => j.fora === t.id && j.res)) o.onibus = false; if (m > 1) t.jogadores.forEach(j => { j.cond = Math.min(100, j.cond + (m - 1)); });
      if (h.chama && (h.chama.vence <= C.data || !this.jogador(C, h.chama.j))) h.chama = null; if (h.pedidoOrg && h.pedidoOrg.vence <= C.data) { h.pedidoOrg = null; o.humor = Math.max(0, o.humor - 4); }
    });
  },
  guardarIdolos(C) { C.humanos.forEach(h => { if (h.clube) h.idolos = (h.idolos || []).concat((C.despedidas || []).filter(x => x.id === h.clube).map(x => ({ nome: x.nome, pos: x.pos, g: x.g }))).slice(-8); }); },
  limparVida(C) { antes.limparVida.call(this, C); this.guardarIdolos(C); C.humanos.forEach(h => { h.chama = h.pedidoOrg = h.varzea = null; h.convocou = false; h.apoio = {}; h.ligou = {}; if (h.peneira) h.peneira = null; }); },
  assumir(C, h, id) { const ok = antes.assumir.call(this, C, h, id); if (ok) Object.assign(h, { org: null, chama: null, pedidoOrg: null, varzea: null, peneira: null, apoio: {}, ligou: {}, idolos: [] }); return ok; },
  demitir(C, h, motivo) { antes.demitir.call(this, C, h, motivo); Object.assign(h, { chama: null, pedidoOrg: null, varzea: null, peneira: null }); }
});
if (typeof module !== 'undefined' && module.exports) module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
