/* REGRAS DOS VEÍCULOS DO MUNDO ABERTO (sem tela, roda no node): veículos de serviço, saúde, roubo, oficina, desmanche, rampas,
   onde ficam a marina, os helipontos e os carros especiais, e a direção de helicóptero, avião, barco e paraquedas.
   Medidas do mundo aberto: 1,34 unidade = 1 metro; km/h = velocidade * 3,6 / 1,34. */
(function (raiz) {
'use strict';
const WF = raiz.WFM = raiz.WFM || {}, MA = WF.MundoAberto, M = WF.Motor; if (!MA || !M) return;
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), hyp = Math.hypot, PI = Math.PI, mix = (a, b, k) => a + (b - a) * k;

// ---------- veículos que não estão à venda (k = preço em relação à base da loja, usado no desmanche e nos documentos) ----------
const SERVICO = {
  taxi: { nome: 'Táxi', ico: '🚕', vmax: 34, acc: 9.5, giro: 1.6, k: .3, cor: '#f5c211' },
  van: { nome: 'Van de entregas', ico: '🚐', vmax: 30, acc: 7.5, giro: 1.35, k: .4, cor: '#eef0f2' },
  kombi: { nome: 'Kombinha', ico: '🚐', vmax: 24, acc: 6, giro: 1.4, k: .25, cor: '#4fa8a0' },
  caminhao: { nome: 'Caminhão', ico: '🚚', vmax: 25, acc: 5, giro: 1, k: .8, cor: '#2f6fb8', grande: 1 },
  lixo: { nome: 'Caminhão de lixo', ico: '🚛', vmax: 21, acc: 4.5, giro: 1, k: .7, cor: '#2f8a4a', grande: 1 },
  ambulancia: { nome: 'Ambulância', ico: '🚑', vmax: 38, acc: 10, giro: 1.4, k: .6, cor: '#f7f7f5', sir: 1 },
  bombeiro: { nome: 'Carro de bombeiros', ico: '🚒', vmax: 31, acc: 6.5, giro: 1.05, k: 1, cor: '#c81e1e', sir: 1, grande: 1 },
  buggy: { nome: 'Buggy', ico: '🏖️', vmax: 33, acc: 12, giro: 2, k: .2, cor: '#ff8a1f' },
  quadriciclo: { nome: 'Quadriciclo', ico: '🛞', vmax: 28, acc: 12, giro: 2.2, k: .12, cor: '#d8231e' },
  bicicleta: { nome: 'Bicicleta', ico: '🚲', vmax: 14, acc: 6, giro: 2.7, moto: 1, k: .008, cor: '#1f8fd0', bici: 1 },
  kart: { nome: 'Kart', ico: '🏎️', vmax: 34, acc: 16, giro: 2.7, k: .08, cor: '#1f5fd1' },
  trator: { nome: 'Trator', ico: '🚜', vmax: 13, acc: 5, giro: 1.5, k: .5, cor: '#2f9a3a', grande: 1 },
  golfe: { nome: 'Carrinho de golfe', ico: '⛳', vmax: 13, acc: 6, giro: 1.9, k: .06, cor: '#f4f1ea' },
  barco: { nome: 'Lancha', ico: '🚤', vmax: 36, acc: 9, giro: 1.15, k: 1.4, cor: '#f4f6f8', barco: 1, naoAfoga: 1 },
  jetski: { nome: 'Jet ski', ico: '🌊', vmax: 38, acc: 15, giro: 1.9, k: .2, cor: '#ff5a1f', barco: 1, naoAfoga: 1 },
  helicoptero: { nome: 'Helicóptero', ico: '🚁', vmax: 42, acc: 10, giro: 1.4, k: 6, cor: '#d8302a', aereo: 1, naoAfoga: 1 },
  aviao: { nome: 'Avião pequeno', ico: '🛩️', vmax: 56, acc: 13, giro: .85, k: 5, cor: '#f4f6f8', aereo: 1, naoAfoga: 1 },
  paraquedas: { nome: 'Paraquedas', ico: '🪂', vmax: 11, acc: 1, giro: 1, k: 0, cor: '#e8302a', aereo: 1, naoAfoga: 1 }
};
MA.SERVICO = Object.assign(MA.SERVICO || {}, SERVICO); // onibus e viatura quem acrescenta é a tela
const dados = t => MA.VEICULOS[t] || MA.SERVICO[t] || {}, FORA_DA_RUA = v => !!(v.barco || v.aereo);

// ---------- saúde ----------
const estagio = s => s === undefined || s > 45 ? 'bom' : s > 18 ? 'fumaca' : s > 0 ? 'fogo' : 'fim';
/* v.saude 0 a 100. Devolve { fogo, furou, fim } com o que mudou nesta pancada */
function danificar(v, pts, r) {
  if (v.queimado || !(pts > 0)) return {}; const a = estagio(v.saude); v.saude = lim((v.saude === undefined ? 100 : v.saude) - pts * (v.blind ? .4 : 1), 0, 100); const b = estagio(v.saude), o = {};
  if (b === 'fumaca' && a === 'bom') o.fumaca = 1; if ((b === 'fogo' || b === 'fim') && a !== 'fogo' && a !== 'fim') o.fogo = 1; if (b === 'fim' && pts < 90) v.saude = Math.max(v.saude, 7); // batida nunca explode na hora: sempre dá tempo de sair
  if (b === 'fim' && pts >= 90) o.fim = 1; if (!v.pneu && !v.blind && !FORA_DA_RUA(v) && pts > 16 && r && r() < .2) { v.pneu = 1; o.furou = 1; } return o;
}
const QUEIMA = 2.2; // pontos por segundo com o motor pegando fogo: de 18 até 0 dá uns 8 segundos
// ---------- oficina ----------
const PRECO = { conserto: .03, pintar: .006, nitro: .05, blind: .12, som: .02, placa: .015, papel: .3 };
const precoDe = (oque, v, base) => { const k = Math.max(.02, dados(v.tipo).k || .1), n = { conserto: Math.max(.05, (100 - (v.saude === undefined ? 100 : v.saude)) / 100 + (v.pneu ? .15 : 0)) * PRECO.conserto * (.5 + k), papel: PRECO.papel * k, blind: PRECO.blind * (.4 + k * .6) }[oque] || PRECO[oque]; return Math.max(.001, Math.round(n * base * 1000) / 1000); };
const PEDIDOS = ['popular', 'sedan', 'suv', 'picape', 'moto', 'scooter', 'trilha', 'classico', 'conversivel', 'taxi', 'van', 'kombi', 'esportivo', 'superbike', 'caminhao'];
function pedidos(seed, dia) { const r = M.criarRng(M.hash(seed || 7, 'desmanche', dia)), l = PEDIDOS.slice(), o = []; for (let k = 0; k < 4; k++) o.push(l.splice(r.int(l.length), 1)[0]); return o; } // o que o desmanche quer hoje
function valorRoubado(v, base, pedido) { return Math.max(.001, Math.round((dados(v.tipo).k || .05) ** .75 * .11 * (pedido ? 2.2 : 1) * (.35 + .65 * (v.saude === undefined ? 100 : v.saude) / 100) * base * 1000) / 1000); }
// ---------- roubo ----------
const FALAS = {
  corre: ['"Leva! Leva! Só não arranha!"', '"Socorro! Meu carro!"', '"Ainda faltam 47 parcelas!"', '"Tem um pastel no banco de trás! Devolve o pastel!"', '"Eu nem fiz seguro!"'],
  policia: ['"Alô, polícia? Um jogador de futebol levou meu carro!"', '"Já estou ligando, viu? Já estou ligando!"', '"Decorei a placa! É a minha!"'],
  briga: ['"Desce daí agora! Esse carro é da minha sogra!"', '"Ah, não vai levar mesmo!"', '"Volta aqui, craque de araque!"']
};
function motorista(r, tipo) { const x = r(), m = tipo === 'viatura' ? 'policia' : x < .5 ? 'corre' : x < .78 ? 'policia' : 'briga'; return { modo: m, fala: tipo === 'viatura' ? '"Ei! Essa viatura é do Estado!"' : tipo === 'onibus' ? '"Calma, passageiro! O ponto final é ali na frente!"' : FALAS[m][Math.floor(r() * FALAS[m].length)] }; }
/* fechadura: um risco vai e volta e é preciso parar na faixa verde. pos(t) de 0 a 1 */
const fechadura = (r, tipo) => ({ meio: .3 + r() * .45, larg: { esportivo: .15, hiper: .12, viatura: .15, helicoptero: .16, aviao: .18 }[tipo] || .24 }), posF = t => { const q = (t / .85) % 2; return q < 1 ? q : 2 - q; }, abriu = (f, t) => Math.abs(posF(t) - f.meio) <= f.larg / 2;
const semChave = t => ['bicicleta', 'kart', 'golfe', 'quadriciclo', 'jetski', 'trator', 'buggy'].includes(t);

// ---------- rampas e saltos ----------
const RL = 9, RW = 5.4, RH = 2.7;
function naRampa(CD, x, z) { for (const q of CD.rampas || []) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > RL || Math.abs(dz) > RL) continue; const c = Math.cos(q.h), s = Math.sin(q.h), l = dx * c + dz * s, a = -dx * s + dz * c; if (Math.abs(l) <= RL / 2 && Math.abs(a) <= RW / 2) return { q, y: (l / RL + .5) * RH }; } return null; }
/* sobe a rampa, voa e pousa. v.ar = altura acima do chão, v.voa = 1 no ar. Devolve null ou { pousou, m (metros), t, queda, q } */
function saltar(CD, v, dt) {
  if (!CD.rampas && !v.voa) return null; const R = naRampa(CD, v.x, v.z);
  if (v.voa) { v.vyA -= 15 * dt; v.ar += v.vyA * dt; v.tAr += dt; const p = R ? R.y : 0; if (v.ar > p) return null; const o = { pousou: 1, m: hyp(v.x - v.x0A, v.z - v.z0A) / 1.34, t: v.tAr, queda: -v.vyA, q: v.qA }; v.voa = 0; v.ar = p; v.vyA = 0; v.naR = R ? 1 : 0; return o; }
  if (R) { if (R.y - (v.ar || 0) > .95) { v.x -= Math.cos(v.h) * v.vel * dt * 1.5; v.z -= Math.sin(v.h) * v.vel * dt * 1.5; v.vel *= -.25; return null; } const s = Math.cos(v.h - R.q.h) * RH / RL; v.ar = R.y; v.incR = s; v.vyA = v.vel * s; v.naR = 1; v.qA = R.q; return null; } // de lado ou por trás a rampa é uma parede
  if (v.naR) { v.naR = 0; if (v.vyA > 2 && v.ar > .4) { v.voa = 1; v.tAr = 0; v.x0A = v.x; v.z0A = v.z; } else v.ar = 0; v.incR = 0; } return null;
}
const premioSalto = (m, recorde, base) => m < 9 ? 0 : Math.round((m > recorde ? .004 : .001) * Math.min(4, m / 14) * base * 1000) / 1000;

// ---------- lugares próprios ----------
const naAgua = (CD, x) => !!CD.praia && x > CD.FIM + 96;
function pistaLivre(CD, x, z, h, de, ate, raio) { for (let k = de; k <= ate; k += 4) { const px = x + Math.cos(h) * k, pz = z + Math.sin(h) * k; if (naAgua(CD, px) || MA.alturaMorro(CD, px, pz) > .15 || MA.bate(CD, px, pz, raio)) return false; } return true; }
function acharRampas(CD, seed) { // em volta da cidade: areia, gramados e o pátio do aeroporto, com espaço para embalar e para cair
  const r = M.criarRng(M.hash(seed || 7, CD.pid, 'rampas')), o = [], V = CD.veic, F = CD.FIM; for (let k = 0; k < 2600 && o.length < 9; k++) { const lado = r.int(4), a = r.entre(-F - 40, F + 40), d = F + r.entre(16, 88), x = lado === 0 ? d : lado === 1 ? -d : a, z = lado === 2 ? d : lado === 3 ? -d : a, h = r.int(4) * PI / 2;
    if (o.some(q => hyp(q.x - x, q.z - z) < 120) || MA.noAsfalto(CD, x, z, 9) || CD.lugares.some(l => hyp(l.bx - x, l.bz - z) < 22) || (CD.festas || []).some(l => hyp(l.x - x, l.z - z) < 34) || V.helis.some(l => hyp(l.x - x, l.z - z) < 24) || V.marina && hyp(V.marina.x0 - x, V.marina.z - z) < 40 || Math.abs(x - V.pista.x) < 20 && z > V.pista.z - 30) continue;
    if (CD.campinho && hyp(CD.campinho.x - x, CD.campinho.z - z) < 34 || !pistaLivre(CD, x, z, h, -44, 88, 2.6)) continue; o.push({ x, z, h, i: o.length }); } return o; }
const TOPO_MARCO = { cristo: [7, 8], estatua: [7, 24], obelisco: [3, 49], relogio: [6, 65], catedral: [11, 57], coliseu: [18, 18], portao: [16, 26], torre: [9, 79], belem: [11, 29], pagode: [6, 42], piramide: [17, 29], moinho: [8, 30] };
/* altura do que existe em (x, z): prédios, casas, estádio, marco, torre do aeroporto. 0 = nada em pé ali */
function indiceAltura(CD) {
  const G = new Map(), T = 32, por = (x0, x1, z0, z1, h) => { for (let a = Math.floor((x0 - 4) / T); a <= Math.floor((x1 + 4) / T); a++) for (let b = Math.floor((z0 - 4) / T); b <= Math.floor((z1 + 4) / T); b++) { const k = a * 1000 + b, l = G.get(k); if (l) l.push([x0, x1, z0, z1, h]); else G.set(k, [[x0, x1, z0, z1, h]]); } }, cx = (x, z, m, h) => por(x - m, x + m, z - m, z + m, h);
  for (const p of CD.predios) por(p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2, p.h + (p.telhado ? 4 : 1.5)); for (const b of CD.barracos || []) por(b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2, b.y + b.and * b.h + .5);
  if (CD.estadio) { const e = CD.estadio; cx(e.x, e.z, e.r + 3, 17); for (const a of [-1, 1]) for (const b of [-1, 1]) cx(e.x + a * (e.r + 4), e.z + b * (e.r + 4), 2.6, 33); } if (CD.praca) { const t = TOPO_MARCO[CD.marco] || [7, 25]; cx(CD.praca.x, CD.praca.z, t[0], t[1]); }
  if (CD.morro && CD.marco === 'cristo') cx(CD.morro.x, CD.morro.z, 9, CD.morro.h + 34); const ax = CD.INI - 95; por(ax - 15, ax + 15, -35, 35, 12.5); cx(ax + 6, 48, 5.5, 39.5); por(CD.INI - 150, CD.INI - 110, -60, -20, 9);
  return (x, z, raio) => { let h = 0; for (const q of G.get(Math.floor(x / T) * 1000 + Math.floor(z / T)) || []) if (x > q[0] - raio && x < q[1] + raio && z > q[2] - raio && z < q[3] + raio && q[4] > h) h = q[4]; return h; };
}
function acharVaga(CD, x, z, raio, usados) { for (let d = 0; d < 60; d += 3) for (let a = 0; a < (d ? 10 : 1); a++) { const px = x + Math.cos(a * PI / 5) * d, pz = z + Math.sin(a * PI / 5) * d; if (naAgua(CD, px + raio) || MA.alturaMorro(CD, px, pz) > .15 || MA.bate(CD, px, pz, raio) || MA.noAsfalto(CD, px, pz, raio) || CD.lugares.some(l => hyp(l.bx - px, l.bz - pz) < 5 + raio) || usados.some(u => hyp(u.x - px, u.z - pz) < raio + u.r + 1) || (CD.festas || []).some(f => f.tipo !== 'balada' && hyp(f.x - px, f.z - pz) < 26)) continue; return [px, pz]; } return null; }
/* chamado uma vez por cidade, logo depois de gerar: põe em CD.veic tudo o que é dos veículos (e CD.pisos, o píer onde se anda) */
function preparar(CD, seed) {
  if (CD.veic) return CD; const F = CD.FIM, I = CD.INI, V = CD.veic = { helis: [], pista: { x: I - 136, z: -8, h: PI / 2 }, marina: null, oficinas: [], desmanche: null, parados: [] }; CD.pisos = CD.pisos || [];
  V.helis.push({ x: I - 56, z: 62, r: 7 }, { x: F + 56, z: -122, r: 7 }); if (CD.praia) { const z = -262; V.marina = { x0: F + 74, x1: F + 142, z, larg: 5.2, y: .95 }; CD.pisos.push({ x0: V.marina.x0, x1: V.marina.x1, z0: z - 2.6, z1: z + 2.6, y: .95 }); }
  // oficinas e desmanche ocupam lojinhas que já existem, bem separadas
  const lj = CD.predios.filter(b => b.terreo === 'loja' && b.nome && !(b.frente > 1) && Math.abs(b.x) < F), ponto = b => { const s = b.frente === 0 ? 1 : -1; return { x: b.x, z: b.z + s * b.d / 2, bx: b.x, bz: b.z + s * (b.d / 2 + 5.3), s, w: b.w }; }, longe = (b, m) => V.oficinas.concat(V.desmanche || []).every(o => hyp(o.x - b.x, o.z - b.z) > m) && !CD.lugares.some(l => hyp(l.bx - ponto(b).bx, l.bz - ponto(b).bz) < 14);
  const vira = (b, nome, cor) => { b.nome = nome; b.corLoja = cor; return ponto(b); }; let c = lj.filter(b => longe(b, 0)).sort((a, b) => a.x - b.x)[0]; if (c) V.desmanche = vira(c, 'FERRO-VELHO DO NILO', '#5a3a20');
  for (const [x, z] of [[-190, 190], [120, -120], [-160, -240]]) { c = lj.filter(b => longe(b, 90)).sort((a, b) => hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z))[0]; if (c) V.oficinas.push(vira(c, 'OFICINA DO BETO', '#3a4a5a')); }
  // os que ficam parados em lugares próprios: [tipo, onde, giro, folga]
  const L = t => CD.lugares.find(l => l.tipo === t) || { bx: 0, bz: 0 }, us = V.helis.map(q => ({ x: q.x, z: q.z, r: 9 })).concat([{ x: V.pista.x, z: V.pista.z, r: 12 }, { x: I - 20, z: 0, r: 4 }]), ac = L('academia'), vz = L('varzea'), ct = L('ct'), pr = CD.praca || { x: 0, z: 0 };
  const lista = [['taxi', I - 26, 20, PI / 2, 3], ['taxi', I - 26, -20, PI / 2, 3], ['ambulancia', ac.bx + 16, ac.bz - .6, 0, 1.5], ['bombeiro', ct.bx + 19, ct.bz - .6, PI, 1.7], ['trator', vz.bx - 21, vz.bz - 8, .4, 2.4], ['caminhao', I - 62, -84, 0, 5], ['van', I - 40, 92, 0, 3.6], ['kombi', L('campinho').bx - 25, L('campinho').bz + 2, .3, 3], ['kart', I - 70, -58, PI / 2, 1.6], ['kart', I - 66, -58, PI / 2, 1.6], ['kart', I - 62, -58, PI / 2, 1.6], ['buggy', F + 40, -66, 1.2, 2.4], ['buggy', F + 34, 214, -.5, 2.4], ['quadriciclo', F + 44, -160, .8, 1.8], ['quadriciclo', F + 50, 300, 2, 1.8], ['quadriciclo', L('comunidade').bx - 30, F + 26, 0, 1.8], ['golfe', F + 30, 120, .2, 2], ['golfe', F + 34, 126, .2, 2], ['bicicleta', pr.x + 9, pr.z + 23, .3, .8], ['bicicleta', pr.x + 11, pr.z + 23, .3, .8], ['bicicleta', F + 20, -20, 1.4, .8], ['bicicleta', F + 20, 160, 1.5, .8], ['bicicleta', ac.bx - 9, ac.bz - 4.4, 1.6, .8], ['bicicleta', vz.bx + 9, vz.bz - 4.4, 1.6, .8]];
  for (const [tipo, x, z, h, raio] of lista) { const p = raio < 2 && Math.abs(x) < F ? MA.bate(CD, x, z, raio) ? acharVaga(CD, x, z, raio, us) : [x, z] : acharVaga(CD, x, z, raio, us); if (!p) continue; us.push({ x: p[0], z: p[1], r: raio }); V.parados.push({ tipo, x: p[0], z: p[1], h }); }
  CD.rampas = acharRampas(CD, seed); return CD;
}
if (!MA.gerar.comVeiculos) { const g0 = MA.gerar; MA.gerar = function (pid, seed) { return preparar(g0.apply(this, arguments), seed); }; MA.gerar.comVeiculos = 1; }

// ---------- céu e mar: v = o veículo; k = comandos de -1 a 1; A = { chao(x, z), topo(x, z, raio), agua(x, z) } ----------
const TETO = 165, BORDA = 1150, vira2 = (v, k, dt) => { v.ster += (k - v.ster) * Math.min(1, dt * 3.4); };
function borda(v, dt) { let o = 0; const cx = Math.abs(v.x) > BORDA, cz = Math.abs(v.z) > BORDA; if (cx || cz) { const h = Math.atan2(-v.z, -v.x), d = Math.atan2(Math.sin(h - v.h), Math.cos(h - v.h)); v.h += lim(d, -1, 1) * Math.min(1, dt * 1.8); o = 1; } v.x = lim(v.x, -BORDA - 22, BORDA + 22); v.z = lim(v.z, -BORDA - 22, BORDA + 22); return o; }
/* helicóptero: fr = frente e trás, vira, sobe. Devolve { bate: km/h, pousou, borda } quando acontece */
function voarHeli(v, k, dt, A) {
  const o = {}, solo0 = v.solo !== 0; v.rotor = lim((v.rotor || 0) + (solo0 && !k.sobe ? (v.ligado ? .35 - (v.rotor || 0) : -.3) : .55) * dt, 0, 1); vira2(v, k.vira, dt); const forca = v.rotor > .85 ? 1 : 0, livre = !solo0;
  v.vy = v.vy || 0; v.vy += ((forca ? k.sobe * (k.sobe > 0 ? 11 : 9.5) : solo0 ? 0 : -14) - v.vy) * Math.min(1, dt * 2.3); if (v.alt > TETO - 12 && v.vy > 0) v.vy *= lim((TETO - v.alt) / 12, 0, 1);
  const quer = livre ? k.fr * (k.fr > 0 ? v.vmax : 15) : 0; v.vel += (quer - v.vel) * Math.min(1, dt * (livre ? .85 : 5)); if (livre) v.h += v.ster * v.giro * dt; o.borda = borda(v, dt);
  const nx = v.x + Math.cos(v.h) * v.vel * dt, nz = v.z + Math.sin(v.h) * v.vel * dt; let alt = v.alt + v.vy * dt, t = A.topo(nx, nz, 2.6);
  if (t > alt + .7) { o.bate = Math.abs(v.vel) * 3.6 / 1.34; v.vel *= -.3; t = A.topo(v.x, v.z, 2.6); if (t > alt + .7) t = 0; } else { v.x = nx; v.z = nz; } // encostou numa parede: volta
  const agua = A.agua(v.x, v.z), piso = Math.max(A.chao(v.x, v.z), t, agua ? 1.6 : 0); if (alt <= piso) { if (v.vy < -8.6 && !agua) o.bate = Math.max(o.bate || 0, -v.vy * 5); if (livre && !agua) { o.pousou = 1; v.telhado = t > 1 ? 1 : 0; } alt = piso; v.vy = Math.max(0, v.vy); v.solo = agua ? 0 : 1; } else if (alt > piso + .25) v.solo = 0; v.alt = alt;
  const pz = livre ? -lim((quer - v.vel) * .012 + v.vel * .0045, -.3, .3) : 0; v.rz += (pz - v.rz) * Math.min(1, dt * 3); v.rx += ((livre ? v.ster * .26 * Math.min(1, .35 + Math.abs(v.vel) / 26) : 0) - v.rx) * Math.min(1, dt * 3); return o;
}
/* avião: ac = motor, vira, sobe. Precisa de velocidade para sair do chão; devagar demais no ar ele cai de bico */
function voarAviao(v, k, dt, A) {
  const o = {}; v.vy = v.vy || 0; vira2(v, k.vira, dt); const solo = v.solo !== 0; v.gas = lim((v.gas || 0) + (k.ac > 0 ? .9 : k.ac < 0 ? -.8 : 0) * dt, 0, 1); v.rotor = lim(.25 + v.gas, 0, 1) * (v.ligado ? 1 : 0);
  if (solo) { v.vel += (v.gas * v.acc - (k.ac < 0 ? 15 : 1.6)) * dt; v.vel = lim(v.vel, 0, v.vmax); v.h += v.ster * 1.1 * dt * lim(v.vel / 8, 0, 1); if (v.vel > 19 && k.sobe > 0 || v.vel > 31) { v.solo = 0; v.vy = 4; } else v.vy = 0; }
  else { const quer = 21 + v.gas * (v.vmax - 21); v.vel += (quer - v.vel) * Math.min(1, dt * .55) - v.vy * .12 * dt; const est = v.vel < 17.5; v.vy += ((est ? -11 : k.sobe * (k.sobe > 0 ? 10 : 12)) - v.vy) * Math.min(1, dt * 1.7); if (v.alt > TETO - 14 && v.vy > 0) v.vy *= lim((TETO - v.alt) / 14, 0, 1); v.h += v.ster * v.giro * dt; o.estol = est; o.borda = borda(v, dt); }
  const nx = v.x + Math.cos(v.h) * v.vel * dt, nz = v.z + Math.sin(v.h) * v.vel * dt, alt = v.alt + v.vy * dt, t = A.topo(nx, nz, solo ? 1.6 : 3); if (t > alt + .4) { o.bate = v.vel * 3.6 / 1.34; if (solo) { v.vel *= -.2; v.gas = 0; } else o.caiu = v.vel > 9; return o; } v.x = nx; v.z = nz; v.alt = alt;
  const agua = A.agua(v.x, v.z), piso = Math.max(A.chao(v.x, v.z), agua ? .3 : 0, t); if (v.solo) { const sobe = piso - v.alt; v.alt = piso; if (sobe > .35 && v.vel > 14 || agua) o.caiu = 1; } else if (v.alt <= piso) { if (agua || v.vy < -7.5 || piso - A.chao(v.x + Math.cos(v.h) * -6, v.z + Math.sin(v.h) * -6) > 1.6 || t > 1) o.caiu = 1; else { o.pousou = 1; v.solo = 1; v.gas = Math.min(v.gas, .15); } o.queda = -v.vy; v.alt = piso; v.vy = 0; }
  v.rx += ((v.solo ? 0 : v.ster * .75) - v.rx) * Math.min(1, dt * 3.2); v.rz += ((v.solo ? 0 : lim(v.vy * .032, -.42, .36)) - v.rz) * Math.min(1, dt * 3); return o;
}
/* lancha e jet ski: só andam onde há água funda; o píer é parede */
function navegar(v, k, dt, A) {
  const o = {}, jet = v.tipo === 'jetski', fundo = jet ? .5 : .8; vira2(v, k.vira, dt); v.t = (v.t || 0) + dt; if (k.ac > 0) v.vel += v.acc * k.ac * dt * (1 - Math.max(0, v.vel) / (v.vmax * 1.05)); else if (k.ac < 0) v.vel += (v.vel > 0 ? 15 : 6) * k.ac * dt; v.vel = lim(v.vel * Math.exp(-(k.ac > 0 ? .08 : .55) * dt), -6, v.vmax * (v.nit > 0 ? 1.3 : 1)); v.h += v.ster * v.giro * dt * lim(v.vel / 9, -1, 1);
  const L = jet ? 1.5 : 3.6, c = Math.cos(v.h), s = Math.sin(v.h), nx = v.x + c * v.vel * dt, nz = v.z + s * v.vel * dt, ruim = (x, z) => { for (const q of [-L, 0, L]) { const a = A.agua(x + c * q, z + s * q); if (!a || a.prof < fundo) return true; } return false; };
  if (ruim(nx, nz)) { if (Math.abs(v.vel) > 5) o.bate = Math.abs(v.vel) * 3.6 / 1.34; if (ruim(v.x, v.z)) { v.x += dt * 4; v.vel *= .9; } else v.vel *= -.3; } else { v.x = nx; v.z = nz; } o.borda = borda(v, dt); v.dentroAgua = !ruim(v.x, v.z);
  const f = Math.min(1, Math.abs(v.vel) / v.vmax), onda = Math.sin(v.t * 1.7 + v.x * .12) * .07 + Math.sin(v.t * 2.9 + v.z * .17) * .04; v.alt = .25 - v.cal + onda + f * .16 + Math.abs(Math.sin(v.t * 7)) * f * .09; v.rz += ((k.ac > 0 ? .1 : .02) * (.4 + f) + onda * .35 - v.rz) * Math.min(1, dt * 3.5); v.rx += (v.ster * (jet ? .5 : .24) * Math.min(1, f * 1.6) + Math.sin(v.t * 1.3) * .025 - v.rx) * Math.min(1, dt * 4); return o;
}
/* paraquedas: plana devagar, vira com A e D, S freia. Em cima de um telhado ele escorrega até a rua */
function planar(v, k, dt, A) {
  const o = {}; vira2(v, k.vira, dt); v.tP = (v.tP || 0) + dt; const aberto = v.tP > .9; v.vy = v.vy || 0; v.vy += ((aberto ? k.ac < 0 ? -3.4 : -5.2 : -22) - v.vy) * Math.min(1, dt * (aberto ? 3 : 1.2)); v.vel += ((k.ac < 0 ? 5 : 11) - v.vel) * Math.min(1, dt * 1.2); v.h += v.ster * 1.25 * dt; o.borda = borda(v, dt);
  const nx = v.x + Math.cos(v.h) * v.vel * dt, nz = v.z + Math.sin(v.h) * v.vel * dt; let alt = v.alt + v.vy * dt; const t = A.topo(nx, nz, 1), t0 = A.topo(v.x, v.z, 1); if (t > v.alt + 1.2) { v.h += PI * .6; v.vel *= .3; } else { v.x = nx; v.z = nz; }
  const tt = Math.max(A.topo(v.x, v.z, 1), 0); if (tt > 0 && alt < tt + .2) { alt = tt + .2; v.vel = Math.max(v.vel, 7); } void t0; const chao = Math.max(A.chao(v.x, v.z), A.agua(v.x, v.z) ? .25 : 0); if (alt <= chao + .05) { alt = chao; o.pousou = 1; } v.alt = alt; v.rx += (v.ster * .3 - v.rx) * Math.min(1, dt * 3); v.rz = 0; v.abre = lim((v.tP - .6) / .6, 0, 1); return o;
}

// ---------- rádio do carro ----------
/* 16 passos por compasso; ac = acordes [distância da tônica, tipo]; mel = graus da escala ('.' = pausa). Tudo criado para o jogo */
const RADIO = [
  { nome: 'Rádio Resenha 98', ico: '🥁', estilo: 'samba de mesa', bpm: 100, tom: 57, modo: 'M', ac: [[0, 'M'], [9, 'm'], [2, 'm'], [7, 'M']], k: 'x.....x.x.....x.', c: '..x..x..x..x..x.', h: 'xxxxxxxxxxxxxxxx', b: 'x...x.x.x...x.x.', tim: 'corda', mel: ['5.6.5.3...2.3...', '5.6.8.6...5.....', '4.5.4.2...1.2...', '3...2.7...1.....'],
    loc: ['"Resenha 98! Aqui o churrasco só acaba quando o vizinho reclama."', '"Alô, torcida! Trânsito parado na Avenida Central: alguém largou um ônibus atravessado."', '"Patrocínio: Pastel do Zeca. Se cair no chão, o Zeca assopra."', '"Você sabia? Oito em cada dez técnicos dizem que o jogo é jogado."'] },
  { nome: 'Onda Noturna FM', ico: '🌃', estilo: 'eletrônica de estrada', bpm: 112, tom: 50, modo: 'm', ac: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], k: 'x...x...x...x...', c: '....x.......x...', h: '..x...x...x...x.', b: 'x.xxx.xxx.xxx.xx', tim: 'neon', mel: ['1...5...4.3.1...', '6...5...3.......', '3...5...8.7.5...', '7...5...4.2.....'],
    loc: ['"Onda Noturna. Janela aberta, farol aceso e nenhuma multa. Pelo menos é o plano."', '"Se você está ouvindo isto dentro de um carro que não é seu: boa noite, craque."', '"Previsão do tempo: noite. Depois, dia."', '"Dedico a próxima para quem perdeu pênalti e foi dirigir para esquecer."'] },
  { nome: 'Rádio Garagem', ico: '🎸', estilo: 'rock de ensaio', bpm: 138, tom: 52, modo: 'm', ac: [[0, 'm'], [3, 'M'], [10, 'M'], [5, 'M']], k: 'x..x..x.x..x..x.', c: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: 'xxxxxxxxxxxxxxxx', tim: 'guita', mel: ['1.1.3.4...3.1...', '5.5.4.3...1.....', '8.7.5.4.5...3...', '4...3...1.......'],
    loc: ['"Garagem! O baterista chegou atrasado, então ele toca mais rápido."', '"Vende-se guitarra. Tem cinco cordas, mas a sexta era exagero."', '"Mecânico Beto avisa: barulho no motor se resolve aumentando o volume."', '"Pediram música calma. Erraram de rádio."'] },
  { nome: 'Pancadão da Laje', ico: '🔊', estilo: 'batida de festa', bpm: 130, tom: 45, modo: 'm', ac: [[0, 'm'], [0, 'm'], [8, 'M'], [10, 'M']], k: 'x..x..x...x.x...', c: '...x..x....x..x.', h: '..x...x...x...x.', b: 'x..x..x...x.x...', tim: 'apito', mel: ['1.1...3.1...5...', '1.1...3.4.3.1...', '6.6...5.3...1...', '7...5...4...3.1.'],
    loc: ['"Pancadão da Laje! Se o copo está tremendo na mesa, está no volume certo."', '"Um salve para a dona Neide, que pediu para abaixar. Não vai dar, dona Neide."', '"Hoje tem festa na laje. Amanhã tem reunião de condomínio."', '"Craque da cidade foi visto dirigindo. Rezem pelos cones."'] }
];
WF.VeiculosRegras = { SERVICO, dados, FORA_DA_RUA, estagio, danificar, QUEIMA, precoDe, pedidos, valorRoubado, motorista, fechadura, posF, abriu, semChave, RL, RW, RH, naRampa, saltar, premioSalto, indiceAltura, acharVaga, preparar, TETO, voarHeli, voarAviao, navegar, planar, RADIO };
if (typeof module !== 'undefined' && module.exports) module.exports = WF.VeiculosRegras;
})(typeof window !== 'undefined' ? window : globalThis);
