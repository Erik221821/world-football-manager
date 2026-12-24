/* CIDADES LIGADAS: as outras quatro cidades de cada país (litoral, serra, interior e industrial), as estradas com túnel entre elas,
   os bairros e o GPS que acha o caminho pelas ruas. Sem tela: o desenho fica em mundo-cidades3d.js e a cidade em mundo-aberto.js (gerar(pid, seed, cid)). */
(function (raiz) {
'use strict';
const WF = raiz.WFM, M = WF.Motor, MA = () => WF.MundoAberto, hyp = Math.hypot;
// cid 1 a 4 de cada país; a cidade 0 é a principal (a de PAISES). Todos os nomes são inventados
const NOMES = {
  br: ['Praia do Coqueiral', 'Serra Clarinha', 'Campo da Espiga', 'Vila Parafuso'], ar: ['Costa del Farol', 'Villa Nubecita', 'Pampa Girasol', 'Ciudad Tornillo'], en: ['Saltgull Bay', 'Mistwick Hills', 'Greenbarley', 'Gearchester'],
  es: ['Cala Gaviotín', 'Sierra Nubosa', 'Villatrigal', 'Puerto Tuerca'], it: ['Porto Limoncino', 'Monte Nuvoletta', 'Campo Girasole', 'Città Bullone'], de: ['Möwenstrand', 'Nebelbergen', 'Kornfelden', 'Schraubenstadt'],
  fr: ['Port-Mouette', 'Mont-Brumeux', 'Champ-Lavandin', 'Ville-Boulon'], pt: ['Praia do Gaivotão', 'Serra do Nevoeirinho', 'Vila Espigueiro', 'Porto Parafuso'], jp: ['Kamomehama', 'Kirinomine', 'Inahomura', 'Hagurumachi'],
  us: ['Seagull Shores', 'Foggy Pines', 'Corn Prairie', 'Bolt City'], mx: ['Playa Gaviotas', 'Sierra Neblinosa', 'Maizales del Sol', 'Ciudad Engrane'], nl: ['Meeuwenduin', 'Mistheuvel', 'Tulpendorp', 'Tandwielstad']
};
const TIPOS = [
  { tipo: 'principal', ico: '🏙️', nome: 'Capital do futebol', txt: 'Seu clube, sua casa e o centro grande', n: 13, coms: 14 },
  { tipo: 'litoral', ico: '🏖️', nome: 'Litoral', txt: 'Praia comprida, quiosques e roda-gigante', n: 9, coms: 2, zona: [.22, 1], hotel: 'Pousada Pé na Areia', P: { praia: 1, morro: 0, plano: 0, arvore: 'palmeira', marco: 'roda', alt: [9, 34], telha: .25, canais: 0, nevoa: 0, areia: '#f0dfae', mar: '#1fa3bd', ceu: ['#2f93e8', '#c9efff'], predio: ['#ffffff', '#bfe6ee', '#ffe3b0', '#ffc9b5', '#d2f0dc', '#f4f0e4'] },
    lojas: ['esporte', 'joias', 'grife', 'eletro', 'motos', 'imovel'], comercio: { centro: [['PRANCHA & CIA', '#1f8fb5', 'placa'], ['SORVETE DA ONDA', '#e86f8a', 'mesa'], ['PEIXARIA MARÉ BOA', '#2a6fa8', 'caixa'], ['BIQUÍNI E BERMUDA', '#ff7a4a'], ['CAFÉ DO CAIS', '#6b4a2a', 'mesa'], ['HOTEL CONCHINHA', '#22607c']], popular: [['ÁGUA DE COCO DO TIÃO', '#2a8c3c', 'mesa'], ['ISCAS E ANZÓIS', '#3a4a5a', 'caixa'], ['PASTEL DA BEIRA', '#e0a01e', 'mesa'], ['BICICLETARIA PEDAL', '#c23f5a'], ['MERCADINHO MARESIA', '#1f7a8c', 'caixa']] } },
  { tipo: 'serra', ico: '⛰️', nome: 'Serra', txt: 'Ladeiras, pinheiros, neblina e chocolate quente', n: 9, coms: 3, zona: [.24, .8], hotel: 'Chalé da Neblina', P: { praia: 0, morro: 1, plano: 0, arvore: 'pinheiro', marco: 'igreja', alt: [7, 15], telha: 1, canais: 0, nevoa: 1, grama: '#4d7f45', montanha: '#476a50', ceu: ['#86a9c8', '#e3ecf2'], predio: ['#f3ead8', '#e6cfae', '#c98f64', '#f7f4ec', '#b9c8b0', '#d8b48a'] },
    lojas: ['relogio', 'grife', 'esporte', 'imovel', 'motos', 'joias'], comercio: { centro: [['CHOCOLATE QUENTINHO', '#5a2f1c', 'mesa'], ['MALHAS DA SERRA', '#8a3a4a', 'placa'], ['FONDUE DO VALE', '#a8632a', 'mesa'], ['LAREIRA E LENHA', '#4a3a2a', 'caixa'], ['QUEIJOS DO ALTO', '#c99a2a', 'caixa'], ['HOTEL PINHÃO', '#2f5a3a']], popular: [['PADARIA FUMAÇA BOA', '#b5523b'], ['GORROS DA VOVÓ', '#7a4a9a'], ['FLORICULTURA ORVALHO', '#3a7f4a', 'placa'], ['EMPÓRIO DA LADEIRA', '#6b4a2a', 'caixa']] } },
  { tipo: 'interior', ico: '🌽', nome: 'Interior', txt: 'Fazendas, plantações, bois e pracinha', n: 9, coms: 1, zona: [.02, .52], hotel: 'Hotel Fazenda Boa Prosa', P: { praia: 0, morro: 0, plano: 1, arvore: 'copa', marco: 'caixa', alt: [5, 11], telha: .8, canais: 0, nevoa: 0, grama: '#86a344', ceu: ['#4a9fea', '#e6f4ff'], predio: ['#f6efe0', '#f2d9a0', '#cfe0c0', '#f0c4a0', '#dfe6ea'] },
    lojas: ['motos', 'esporte', 'imovel', 'eletro'], comercio: { centro: [['SELARIA BOI BOM', '#6b3f2a', 'placa'], ['ARMAZÉM DO MILHO', '#c99a1e', 'caixa'], ['RAÇÃO & CIA', '#2a7a3c', 'caixa'], ['PAMONHARIA DA PRAÇA', '#e0a01e', 'mesa'], ['BOTAS E CHAPÉUS', '#7a4a20']], popular: [['VENDA DO SEU NICO', '#8a5a2a', 'caixa'], ['DOCES DA TIA LOLA', '#c23f8a', 'mesa'], ['CONSERTA TRATOR', '#3a4a5a', 'cone'], ['QUITANDA DA ROÇA', '#2a8c3c', 'caixa']] } },
  { tipo: 'industrial', ico: '🏭', nome: 'Cidade industrial', txt: 'Galpões, chaminés, tijolo e muito trabalho', n: 11, coms: 5, zona: [.02, .74], hotel: 'Hotel Turno da Noite', P: { praia: 0, morro: 0, plano: 0, arvore: 'copa', marco: 'engrenagem', alt: [9, 27], telha: .05, canais: 0, nevoa: 0, grama: '#6f8450', montanha: '#6a7568', ceu: ['#7f97aa', '#dcdcd4'], predio: ['#a65a42', '#8f4c38', '#a9adb0', '#c7c2b6', '#7b838a', '#b8785a'] },
    lojas: ['motos', 'eletro', 'esporte', 'relogio', 'imovel', 'motos', 'esporte', 'eletro'], comercio: { centro: [['FERRAGENS TUDO TORTO', '#b5523b', 'caixa'], ['UNIFORMES BATENTE', '#1f5fb0', 'placa'], ['MARMITARIA MEIO-DIA', '#e0701e', 'mesa'], ['PARAFUSO CENTRAL', '#4a5560', 'caixa'], ['TINTAS ARCO-ÍRIS', '#8a3fb5']], popular: [['LANCHES DO TURNO', '#e0301e', 'mesa'], ['BORRACHARIA GRAXA', '#23262c', 'cone'], ['SOLDA DO TONINHO', '#3a4a5a', 'cone'], ['MERCADO OPERÁRIO', '#2a6f9a', 'caixa']] } }
];
const QTD = TIPOS.length, NOMES_COM = ['Morro da Pipa Azul', 'Vila do Sossego', 'Ladeira do Violão', 'Alto do Cruzeirinho', 'Vila Canarinho', 'Morro da Laranjeira', 'Vila Sabiá', 'Beco do Tambor', 'Morro do Vento Bom', 'Vila dos Três Ipês'];
function info(pid, cid) { // tudo o que muda de uma cidade para outra
  const A = MA(), B = A.PAISES[pid] || A.PAISES.br, id = Math.max(0, Math.min(QTD - 1, cid | 0)), K = TIPOS[id], nome = id ? (NOMES[pid] || NOMES.br)[id - 1] : B.cidade;
  return { cid: id, tipo: K.tipo, ico: K.ico, nome, txt: K.txt, tipoNome: K.nome, n: K.n, coms: K.coms, zona: K.zona, lojas: K.lojas, comercio: K.comercio, hotel: K.hotel, P: id ? Object.assign({}, B, K.P, { cidade: nome }) : B };
}
const lista = pid => TIPOS.map((k, i) => { const q = info(pid, i); return { id: i, cid: i, nome: q.nome, tipo: q.tipo, tipoNome: q.tipoNome, ico: q.ico, txt: q.txt, ligadas: vizinhas(i) }; });
// as cinco cidades formam um anel: a saída oeste leva à próxima, a saída norte leva à anterior
const destino = (cid, via) => via === 'oeste' ? (cid + 1) % QTD : (cid + QTD - 1) % QTD, vizinhas = cid => [destino(cid, 'oeste'), destino(cid, 'norte')], outraVia = via => via === 'oeste' ? 'norte' : 'oeste';

// ---------- estradas: saem da via expressa e entram no túnel. s = metros desde a via; l = para o lado direito de quem sai da cidade ----------
const S = { placa: 24, posto: 170, trem: 305, pedagio: 340, boca: 385, chega: 424, sai: 430, fim: 470 };
function estradas(C) {
  const X1 = C.INI - 185, Z0 = C.INI - 58, faz = (id, x0, z0, dx, dz) => { const pts = [], lat = s => s < 50 || s > 290 ? 0 : 17 * (1 - Math.cos((s - 50) / 240 * Math.PI * 2)); let h = Math.atan2(dz, dx);
    for (let s = 0; s <= S.fim + 4; s += 6) { const l = lat(s), l2 = lat(s + 1), hh = h + Math.atan2(l2 - l, 1); pts.push([x0 + dx * s - dz * l, z0 + dz * s + dx * l, hh]); } const para = destino(C.cid, id);
    return { id, para, nome: info(C.pid, para).nome, ico: TIPOS[para].ico, pts, len: (pts.length - 1) * 6, larg: 15, passo: 6, dx, dz, x0, z0 }; };
  return [faz('oeste', X1, 108, -1, 0), faz('norte', -180, Z0, 0, -1)];
}
function acessos(C) { // ligação asfaltada entre a rua da cidade e a via expressa, bem na direção de cada estrada
  return C.estradas.map(e => { const pts = [], d = (e.dx ? C.INI - e.x0 : C.INI - e.z0) + 8, h = Math.atan2(e.dz, e.dx); for (let s = 0; s <= d; s += Math.min(6, Math.max(.01, d - s))) { pts.push([e.x0 - e.dx * (d - s), e.z0 - e.dz * (d - s), h]); if (s === d) break; } return { id: e.id, pts, larg: 14, passo: 6, x0: e.x0 - e.dx * d, z0: e.z0 - e.dz * d, x1: e.x0, z1: e.z0 }; }); }
function ponto(e, s, l) { const p = MA().noRodo(e, s); return [p[0] - Math.sin(p[2]) * (l || 0), p[1] + Math.cos(p[2]) * (l || 0), p[2]]; }
function naEstrada(e, x, z) { // onde (x, z) fica na estrada: { s, l }; a estrada quase não vira, então basta a projeção no eixo
  const s = (x - e.x0) * e.dx + (z - e.z0) * e.dz; if (s < -4 || s > S.fim + 6) return null; const p = MA().noRodo(e, Math.max(0, s)); return { s, l: -(x - p[0]) * Math.sin(p[2]) + (z - p[1]) * Math.cos(p[2]) }; }
function murosEstrada(C, e) { // túnel, pedágio, posto e pilares do viaduto (nesses trechos a estrada é reta e alinhada com os eixos)
  const cx = (s0, s1, l0, l1) => { const a = ponto(e, s0, l0), b = ponto(e, s1, l1), m = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]; C.muros.push(m); return m; };
  cx(S.boca, S.fim, 8.4, 62); cx(S.boca, S.fim, -62, -8.4); { const a = ponto(e, S.fim, -62), b = ponto(e, S.fim, 62), x = 110; C.muros.push([Math.min(a[0], b[0], a[0] + e.dx * x), Math.max(a[0], b[0], a[0] + e.dx * x), Math.min(a[1], b[1], a[1] + e.dz * x), Math.max(a[1], b[1], a[1] + e.dz * x)]); } for (const l of [0, 9.4, -9.4]) cx(S.pedagio - 4, S.pedagio + 4, l - .7, l + .7); for (const l of [-86, -60, -36, -11.5, 11.5, 36, 60, 86]) cx(S.trem - 1.2, S.trem + 1.2, l - 1.2, l + 1.2);
  const sp = e.id === 'norte' ? -1 : 1, [px, pz] = ponto(e, S.posto, sp * 34); e.posto = { x: px, z: pz, lado: sp }; C.muros.push([px - 6, px + 6, pz - 6, pz + 6]); for (const k of [-6, 6]) { const [bx, bz] = ponto(e, S.posto + k, sp * 19); C.muros.push([bx - .8, bx + .8, bz - .8, bz + .8]); }
}
const chegada = (C, via) => { const e = C.estradas.find(q => q.id === via) || C.estradas[0], p = ponto(e, S.chega, -3.5); return { x: p[0], z: p[1], h: Math.atan2(-e.dz, -e.dx), via: e.id }; }; // sai do túnel na mão certa, virado para a cidade

// ---------- bairros ----------
function bairro(C, x, z) {
  for (const c of C.comunidades || []) if (hyp(x - c.x, z - c.z) < c.r + 6) return c.nome;
  for (const e of C.estradas || []) { const q = naEstrada(e, x, z); if (q && Math.abs(q.l) < 45 && q.s > 12) return 'Estrada para ' + e.nome; }
  if (x > C.FIM && C.praia && Math.abs(z) < C.FIM) return z < C.INI + 150 && C.porto ? 'Porto' : 'Praia'; if (Math.abs(x) > C.FIM || Math.abs(z) > C.FIM) return x < C.INI && Math.abs(z) < 70 ? 'Aeroporto' : 'Arredores';
  for (const b of C.bairros || []) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return b.nome; return C.nome;
}

// ---------- GPS: o caminho mais curto pelas ruas, pela via expressa, pelas estradas e pelas ruas de terra ----------
function malha(C) {
  if (C._malha) return C._malha; const N = C.N, X = [], nos = [], liga = [], no = (x, z) => { nos.push([x, z]); liga.push([]); return nos.length - 1; }, arco = (a, b, k) => { const d = hyp(nos[a][0] - nos[b][0], nos[a][1] - nos[b][1]) * (k || 1); liga[a].push([b, d]); liga[b].push([a, d]); };
  for (let i = 0; i <= N; i++) X.push(C.INI + i * C.CELL + C.RUA / 2); for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) no(X[i], X[j]); for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { if (i < N) arco(i * (N + 1) + j, (i + 1) * (N + 1) + j); if (j < N) arco(i * (N + 1) + j, i * (N + 1) + j + 1); }
  const G = C._malha = { X, nos, liga, N, fora: [] }, pegar = (x, z) => { const a = noGrade(G, x, z), k = no(a[0], a[1]); for (const c of a[2]) arco(k, c); return k; };
  const corrente = (pts, passo, k) => { const ids = []; for (let i = 0; i < pts.length; i += passo) ids.push(no(pts[i][0], pts[i][1])); const u = pts[pts.length - 1]; if ((pts.length - 1) % passo) ids.push(no(u[0], u[1])); for (let i = 1; i < ids.length; i++) arco(ids[i - 1], ids[i], k); G.fora.push(...ids); return ids; };
  const via = corrente(C.rodovia.pts, 5, .8); arco(via[0], N * (N + 1)); arco(via[via.length - 1], N * (N + 1) + N); // as duas pontas ficam na última avenida
  const maisPerto = (ids, x, z) => ids.reduce((m, k) => hyp(nos[k][0] - x, nos[k][1] - z) < hyp(nos[m][0] - x, nos[m][1] - z) ? k : m, ids[0]);
  for (const e of C.estradas || []) { const ids = corrente(e.pts, 5, .8); arco(maisPerto(via, e.x0, e.z0), ids[0]); }
  for (const a of C.acessos || []) { const ids = corrente([[a.x0, a.z0], [a.x1, a.z1]], 1); arco(ids[0], pegar(a.x0, a.z0)); arco(ids[1], maisPerto(via, a.x1, a.z1)); }
  const asfalto = G.fora.slice(), terra = []; for (const r of C.ruasTerra || []) { const n = Math.max(1, Math.ceil(hyp(r[2] - r[0], r[3] - r[1]) / 30)), pts = []; for (let i = 0; i <= n; i++) pts.push([r[0] + (r[2] - r[0]) * i / n, r[1] + (r[3] - r[1]) * i / n]); terra.push(corrente(pts, 1, 1.5)); }
  terra.forEach((ids, q) => { for (const p of [ids[0], ids[ids.length - 1]]) { const [x, z] = nos[p]; if (Math.max(Math.abs(x), Math.abs(z)) < C.FIM + 9) { arco(p, pegar(x, z)); continue; } let feito = 0; terra.forEach((o, w) => { if (w === q || feito) return; const m = maisPerto(o, x, z); if (hyp(nos[m][0] - x, nos[m][1] - z) < 22) { arco(p, m); feito = 1; } }); if (!feito) { const m = maisPerto(asfalto, x, z); if (hyp(nos[m][0] - x, nos[m][1] - z) < 30) arco(p, m); } } });
  return G;
}
function noGrade(G, x, z) { // ponto da rua mais perto e as esquinas dos dois lados dele
  const X = G.X, N = G.N, u = X[N], lim = v => Math.max(X[0], Math.min(u, v)), qx = lim(x), qz = lim(z), i = Math.round((qx - X[0]) / 72), j = Math.round((qz - X[0]) / 72), id = (a, b) => a * (N + 1) + b;
  if (Math.abs(qx - X[i]) < Math.abs(qz - X[j])) { const b = Math.min(N - 1, Math.floor((qz - X[0]) / 72)); return [X[i], qz, [id(i, b), id(i, b + 1)]]; } const a = Math.min(N - 1, Math.floor((qx - X[0]) / 72)); return [qx, X[j], [id(a, j), id(a + 1, j)]]; }
function rota(C, de, para, dir) { // de e para = { x, z }; dir = para onde o carro aponta (evita mandar dar meia-volta). Devolve [[x, z], ...]
  const G = malha(C), n = G.nos.length, pontas = p => { const g = noGrade(G, p.x, p.z), d = hyp(g[0] - p.x, g[1] - p.z); let m = -1, md = d; for (const k of G.fora) { const q = hyp(G.nos[k][0] - p.x, G.nos[k][1] - p.z); if (q < md) { md = q; m = k; } } return m >= 0 ? { x: G.nos[m][0], z: G.nos[m][1], ks: [m, ...G.liga[m].map(q => q[0])], extra: md, m } : { x: g[0], z: g[1], ks: g[2], extra: d }; };
  const a = pontas(de), b = pontas(para), dist = new Float64Array(n).fill(1e9), pai = new Int32Array(n).fill(-1), feito = new Uint8Array(n), fim = {}; for (const k of b.ks) fim[k] = hyp(G.nos[k][0] - b.x, G.nos[k][1] - b.z);
  for (const k of a.ks) { const dx = G.nos[k][0] - a.x, dz = G.nos[k][1] - a.z, d = hyp(dx, dz); dist[k] = d + (dir !== undefined && d > 6 && dx * Math.cos(dir) + dz * Math.sin(dir) < -.3 * d ? 70 : 0); }
  if (a.m === undefined && b.m === undefined && (a.x === b.x || a.z === b.z) && a.ks[0] === b.ks[0] && a.ks[1] === b.ks[1]) return [[de.x, de.z], [a.x, a.z], [b.x, b.z], [para.x, para.z]];
  let melhor = 1e9, ult = -1; for (;;) { let u = -1, m = 1e9; for (let k = 0; k < n; k++) if (!feito[k] && dist[k] < m) { m = dist[k]; u = k; } if (u < 0 || m >= melhor) break; feito[u] = 1; if (fim[u] !== undefined && m + fim[u] < melhor) { melhor = m + fim[u]; ult = u; }
    const p = pai[u] >= 0 ? G.nos[pai[u]] : [a.x, a.z], q = G.nos[u], ux = q[0] - p[0], uz = q[1] - p[1], ul = hyp(ux, uz) || 1; for (const [v, d] of G.liga[u]) { if (feito[v]) continue; const w = G.nos[v], vx = w[0] - q[0], vz = w[1] - q[1], co = (ux * vx + uz * vz) / ul / (hyp(vx, vz) || 1), t = m + d + (co < .7 ? 14 : 0); if (t < dist[v]) { dist[v] = t; pai[v] = u; } } }
  const o = [[para.x, para.z], [b.x, b.z]]; for (let k = ult; k >= 0; k = pai[k]) o.push(G.nos[k]); o.push([a.x, a.z], [de.x, de.z]); o.reverse(); return o.filter((p, i) => !i || hyp(p[0] - o[i - 1][0], p[1] - o[i - 1][1]) > .5);
}
function comprimento(r) { let d = 0; for (let i = 1; i < r.length; i++) d += hyp(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); return d; }
/* gasta a rota conforme você anda: corta os trechos vencidos. Devolve a distância até a linha (longe demais = pedir rota nova) */
function andar(r, x, z) { let bi = 0, bd = 1e9, bp = null; for (let i = 0; i < Math.min(r.length - 1, 8); i++) { const [ax, az] = r[i], [cx, cz] = r[i + 1], dx = cx - ax, dz = cz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * k, pz = az + dz * k, d = hyp(px - x, pz - z); if (d < bd - .01) { bd = d; bi = i; bp = [px, pz]; } } if (bp) { r.splice(0, bi); r[0] = bp; } return bd; }

// ---------- viagem ----------
const PASSAGEM = { onibus: { ico: '🚌', nome: 'Ônibus', k: .004, h: 2 }, taxi: { ico: '🚕', nome: 'Táxi', k: .012, h: 1.2 }, aviao: { ico: '✈️', nome: 'Avião', k: .03, h: .8 } };
const passagem = (base, de, para, como) => { const d = Math.abs(de - para), saltos = Math.min(d, QTD - d); return Math.max(.001, Math.round(base * PASSAGEM[como].k * (.6 + saltos * .4) * 1000) / 1000); };
function levar(v) { return v ? { tipo: v.tipo, cor: v.cor || null, moto: v.moto ? 1 : 0, meu: v.meu ? 1 : 0, roubado: v.roubado ? 1 : 0, vel: Math.max(8, Math.round((v.v || 0) * 10) / 10), dano: v.dano || 0 } : null; } // o que vai junto na viagem, para o save
WF.MundoCidades = { NOMES, TIPOS, QTD, NOMES_COM, S, PASSAGEM, info, lista, destino, vizinhas, outraVia, estradas, acessos, ponto, naEstrada, murosEstrada, chegada, bairro, malha, rota, andar, comprimento, passagem, levar };
})(typeof window !== 'undefined' ? window : globalThis);
